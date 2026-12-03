---
title: "코딩 에이전트 — 평가와 스캐폴드가 서로를 끌어올린 6년"
subtitle: "CS 329Z 18강 · 코딩 에이전트의 정의, 짧은 역사, HumanEval에서 SWE-bench까지, SWE-agent와 스캐폴드의 폭발"
date: 2026-12-03 09:00:00 +0900
categories: [lectures, coding-agents]
tags: [Coding Agents, SWE-agent, SWE-bench, HumanEval, InterCode, ACI, Terminal-Bench]
summary: "코딩 에이전트를 '터미널을 환경으로, bash를 행동으로 삼는 ReAct'로 정의하고, 컴파일러에서 신경망 코드 생성까지의 역사, 평가가 텍스트 유사도에서 실행 기반 평가로 옮겨 간 세 가지 관찰, SWE-agent가 보여 준 에이전트-컴퓨터 인터페이스의 힘, 그리고 평가와 모델이 서로를 끌어올리는 공진화를 따라갑니다."
series: "Stanford CS 329Z 에이전트 엔지니어링"
lecture_no: 18
lecture_date: "2026-11-30 (월)"
part: "9부 · 코딩 에이전트와 능동형 에이전트"
deck: true
---

<aside class="source-box"><p class="source-h">이 글은</p><p>Stanford CS 329Z 18강을 공부하며 한국어로 정리한 비공식 노트입니다. 원본 슬라이드는 아래에 그대로 띄워 두었고, 이 글은 그 내용을 풀어 쓴 해설입니다. 본문 그림은 원본 슬라이드에서 그림 부분만 잘라 온 것으로, 캡션에 쪽수와 출처를 적었습니다.</p><table><tr><th>강의</th><td>Stanford <a href="https://cs329z.stanford.edu/" rel="noopener">CS 329Z: Engineering AI Agents</a> (2026 가을) · Diyi Yang, Michael Ryan, John Yang</td></tr><tr><th>회차</th><td>18강 · Coding &amp; Software Agents · 2026-11-30 (월) · 11주차</td></tr><tr><th>원본 슬라이드</th><td><a href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf" rel="noopener">PDF 열기</a></td></tr><tr><th>강의 영상</th><td>아직 공개되지 않음 (2026-12-03 확인)</td></tr></table></aside>

<div class="tldr" markdown="1">
TL;DR

- 이 강의는 **코딩 에이전트**를 이렇게 정의합니다. 환경이 **터미널**이고 행동이 **bash 코드**인 ReAct. 코드를 쓰고, 실행 결과를 보고, 다시 씁니다.
- 기계가 코드를 짜려는 시도는 1950년대 컴파일러부터 있었습니다. 명세는 **형식 명세 → 입출력 예시 → 자연어**로 바뀌어 왔고, 방법은 기호적 탐색에서 신경망으로 옮겨 갔습니다.
- 평가는 세 번의 관찰을 거쳐 바뀌었습니다. 코드가 **비슷해 보이는지는 중요하지 않고**(HumanEval, 단위 테스트), 코딩은 **상호작용**이며(InterCode), 진짜 소프트웨어 일은 **훨씬 어렵다**(SWE-bench, 첫 결과 최고 **3.79%**).
- 같은 모델도 **환경을 어떻게 만지게 하느냐**에 따라 성능이 크게 달라집니다. SWE-agent는 모델 친화적 명령(검색, 파일 보기, 린트 붙은 편집)만으로 SWE-bench 해결률을 RAG 기준선 1.31%에서 **12.47%**로 올렸습니다.
- 그 뒤 스캐폴드가 쏟아졌고, 2025년 중반에는 사실상 모든 코딩 시스템이 에이전트 방식이 됐습니다. 모델이 강해지자 **100줄짜리 bash 전용 스캐폴드**(mini-SWE-agent)로도 충분해졌습니다.
- 평가와 모델은 **공진화**합니다. 어려운 평가가 나오면 그 비슷한 과제로 모델을 학습시키고, 모델이 따라잡으면 더 어려운 평가가 나옵니다.
</div>

## 원본 슬라이드와 영상

Stanford가 공개한 원본 슬라이드입니다. 영상은 아직 강의 사이트에 올라오지 않았습니다. 아래 글은 슬라이드 순서를 따라갑니다.

<div class="orig-block"><div class="orig-pdf-wrap"><iframe class="orig-pdf" data-src="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#view=FitH" title="CS 329Z 18강 원본 슬라이드"></iframe><button class="orig-load" type="button">원본 슬라이드 펼치기<small>PDF 13MB · Stanford 서버에서 불러옵니다</small></button></div><p class="orig-cap">원본 슬라이드 · Stanford CS 329Z · <a href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf" rel="noopener">새 탭에서 열기</a></p></div>

## 1. 코딩 에이전트란 무엇인가

강의는 광고판 사진으로 시작합니다. "Agents write code. Droids ship software." 같은 문구가 걸린 거리 사진들입니다. OpenHands, Claude Code, Codex, Cursor, Devin, Factory, GitHub Copilot… 2026년의 샌프란시스코는 코딩 에이전트 광고로 덮여 있습니다.

그런데 "코딩 에이전트"가 정확히 뭘까요? 광고마다 뜻이 다릅니다. 강의는 연구에서 쓸 수 있는 정의부터 세웁니다.

출발점은 6강에서 본 **ReAct**(Reason + Act, 생각하고 행동하고 관찰하기를 번갈아 하는 프롬프트 방식)입니다. 언어 모델이 환경에 행동을 보내고, 관찰을 받고, 다시 행동합니다. 여기서 환경과 행동을 구체적으로 정하면 코딩 에이전트가 됩니다.

> **핵심:** 코딩 에이전트 = 환경이 **터미널**이고, 행동 공간이 **bash 코드**인 ReAct.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=7" target="_blank" rel="noopener"><img src="/assets/img/cs329z/18/p007.jpg" alt="SWE-agent 그림: LM 에이전트가 에이전트-컴퓨터 인터페이스를 거쳐 터미널과 파일 시스템을 다룬다 (원본 슬라이드 p.7)" loading="lazy"></a><figcaption>SWE-agent 그림: LM 에이전트가 에이전트-컴퓨터 인터페이스를 거쳐 터미널과 파일 시스템을 다룬다 · 출처: Stanford CS 329Z 18강 슬라이드 p.7 (Diyi Yang, Michael Ryan, John Yang) · 원 그림: Yang et al. (2024), SWE-agent · <a href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=7" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

이 정의가 좋은 이유는 평가 대상이 분명해진다는 겁니다. 터미널에서 할 수 있는 일이면 무엇이든 과제가 됩니다. GitHub 이슈를 고치는 일(SWE-bench)도, 빈 디렉터리에서 코드베이스를 통째로 짜는 일(요즘 말로 바이브코딩)도 같은 틀 안에 들어옵니다.

<details class="deep">
<summary><span class="deep-tag">깊이 보기</span><span class="deep-t">정의를 원본 슬라이드로 따라가기</span><span class="deep-m">슬라이드 7장</span></summary>
<div class="deep-body">
<p>ReAct에서 출발해 "터미널 + bash"로 좁히는 과정과, 실제 에이전트가 터미널에서 움직이는 모습(ProgramBench 궤적)을 봅니다.</p>
<div class="stepper">
<figure class="step"><a href="/assets/img/cs329z/18/slides/p005.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/18/slides/p005.jpg" alt="다시 보는 ReAct (원본 슬라이드 p.5)" loading="lazy"></a><figcaption><b class="step-t">다시 보는 ReAct</b><span class="cap-row"><span class="lbl">그림에서</span>ReAct 논문의 예시. "Apple Remote 말고 이 프로그램을 조작할 수 있는 기기는?"이라는 질문에 모델이 Thought(생각) → Act(검색) → Obs(검색 결과)를 네 번 반복해 답(키보드 기능 키)에 도달한다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>이 강의의 모든 코딩 에이전트는 이 루프의 변형입니다. 여기서는 행동이 위키백과 검색이지만, 그 자리에 <b>bash 명령</b>을 넣고 관찰 자리에 <b>터미널 출력</b>을 넣으면 코딩 에이전트가 됩니다.</span><span class="src">원본 슬라이드 p.5 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=5" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/18/slides/p006.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/18/slides/p006.jpg" alt="행동-관찰 루프 (원본 슬라이드 p.6)" loading="lazy"></a><figcaption><b class="step-t">행동-관찰 루프</b><span class="cap-row"><span class="lbl">그림에서</span>CoALA(Sumers et al., 2023)의 그림. 언어 에이전트가 환경에 Actions를 보내고 Observations를 받는 원형 루프.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>7강 메모리 강의에서 본 CoALA 프레임워크의 그림입니다. 언어 모델을 환경 속에 놓고, 행동과 관찰을 주고받게 하는 것. 에이전트의 가장 작은 정의입니다.</span><span class="src">원본 슬라이드 p.6 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=6" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/18/slides/p007.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/18/slides/p007.jpg" alt="코딩 에이전트의 정의 (원본 슬라이드 p.7)" loading="lazy"></a><figcaption><b class="step-t">코딩 에이전트의 정의</b><span class="cap-row"><span class="lbl">그림에서</span>"코딩 에이전트를 ReAct의 특정한 형태로 정의한다. 환경은 <b>터미널</b>, 행동 공간은 <b>bash 코드</b>." 아래는 SWE-agent 논문의 Figure 1: LM 에이전트 ↔ 에이전트-컴퓨터 인터페이스(모델 친화적 명령, 모델 친화적 피드백) ↔ 컴퓨터(터미널, 파일 시스템).</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>정의는 짧지만 범위는 넓습니다. 터미널에서 할 수 있는 일은 사실상 컴퓨터로 할 수 있는 거의 모든 일이니까요. 그리고 가운데 칸, <b>에이전트-컴퓨터 인터페이스</b>가 이 강의 후반의 주인공입니다.</span><span class="src">원본 슬라이드 p.7 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=7" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/18/slides/p008.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/18/slides/p008.jpg" alt="무엇으로 평가하나 (원본 슬라이드 p.8)" loading="lazy"></a><figcaption><b class="step-t">무엇으로 평가하나</b><span class="cap-row"><span class="lbl">그림에서</span>SWE-bench 그림: 이슈 설명과 코드베이스를 언어 모델에 주면 PR(패치)을 생성하고, 그 패치를 적용한 뒤 단위 테스트가 고치기 전(Pre PR)에는 실패하고 고친 뒤(Post PR)에는 통과하는지 본다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>"터미널에서 할 수 있는 과제"로 평가합니다. 대표가 GitHub 이슈 고치기입니다. 채점은 사람이 아니라 <b>테스트</b>가 합니다. 이 그림은 4절에서 다시 자세히 봅니다.</span><span class="src">원본 슬라이드 p.8 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=8" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/18/slides/p009.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/18/slides/p009.jpg" alt="궤적 1: 일단 둘러보기 (원본 슬라이드 p.9)" loading="lazy"></a><figcaption><b class="step-t">궤적 1: 일단 둘러보기</b><span class="cap-row"><span class="lbl">그림에서</span>ProgramBench(Yang, 2026)의 실제 에이전트 기록. 첫 행동은 "작업 공간부터 살펴보겠다"며 <code>ls -la</code>. 출력에 LICENSE, README.md, assets, executable 파일이 보인다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>사람이 처음 보는 저장소에 들어가면 하는 일과 똑같습니다. 뭐가 있는지 본다. 에이전트의 첫 수는 대개 탐색입니다.</span><span class="src">원본 슬라이드 p.9 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=9" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/18/slides/p010.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/18/slides/p010.jpg" alt="궤적 2: 문서 읽기 (원본 슬라이드 p.10)" loading="lazy"></a><figcaption><b class="step-t">궤적 2: 문서 읽기</b><span class="cap-row"><span class="lbl">그림에서</span>두 번째 행동은 <code>cat README.md; ls -la assets; head -30 LICENSE</code>. 출력은 README: "zip-password-finder: 암호 걸린 ZIP 파일의 비밀번호를 찾는 도구", 사전 공격과 무차별 대입 지원 등.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>한 번의 행동에 명령 세 개를 이어 붙였습니다. 이렇게 bash의 표현력을 그대로 쓸 수 있다는 게 "행동 = bash"의 장점입니다.</span><span class="src">원본 슬라이드 p.10 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=10" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/18/slides/p011.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/18/slides/p011.jpg" alt="궤적 3: 실행해 보기 (원본 슬라이드 p.11)" loading="lazy"></a><figcaption><b class="step-t">궤적 3: 실행해 보기</b><span class="cap-row"><span class="lbl">그림에서</span>세 번째 행동은 실행 파일을 <code>--help</code>, 인자 없이, <code>-V</code>로 각각 돌려 보고 종료 코드를 출력. 출력에 사용법과 옵션 목록(-i 입력 파일, -w 작업자 수, -p 비밀번호 사전 등).</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>읽고, 실행하고, 결과를 보고, 다음 행동을 고릅니다. 코드를 쓰면 그 코드가 환경 상태를 바꾸기도 합니다. 그리고 반복. 이게 강의가 말하는 코딩 에이전트의 한 바퀴입니다.</span><span class="src">원본 슬라이드 p.11 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=11" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
</div>
<button class="deep-close" type="button">▴ 접기</button>
</div>
</details>

정의는 섰습니다. 그런데 "기계가 코드를 짠다"는 생각 자체는 언제부터 있었을까요?

## 2. 기계가 코드를 짜기까지 — AI 코딩 이전의 AI 코딩

강의의 부제가 재미있습니다. "AI 코딩이라고 불리기 전의 AI 코딩." 한 장의 그림이 70년을 요약합니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=13" target="_blank" rel="noopener"><img src="/assets/img/cs329z/18/p013.jpg" alt="프로그래밍 시스템의 변천: 명세의 형태(코드 → 형식 명세 → 예시와 테스트 → 자연어)와 대표 시스템을 연도별로 놓은 그림 (원본 슬라이드 p.13)" loading="lazy"></a><figcaption>프로그래밍 시스템의 변천: 명세의 형태(코드 → 형식 명세 → 예시와 테스트 → 자연어)와 대표 시스템을 연도별로 놓은 그림 · 출처: Stanford CS 329Z 18강 슬라이드 p.13 (Diyi Yang, Michael Ryan, John Yang) · <a href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=13" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

세로축은 **사람이 기계에게 무엇을 주느냐**입니다. 맨 아래 "코드"는 사람이 *어떻게*를 다 적는 단계, 그 위 "형식 명세"는 *무엇을* 증명 가능한 형태로 적는 단계, "예시와 테스트"는 *무엇을* 보여 주는 단계, 맨 위 "자연어"는 *무엇을* 그냥 말하는 단계입니다. 시간이 갈수록 사람이 주는 정보는 느슨해지고, 기계가 채워야 할 몫은 커집니다.

- **1950년대, 컴파일러.** 고급 언어(Fortran)로 쓴 프로그램을 받아 기계가 어셈블리를 씁니다. 당시에는 이것을 "자동 프로그래밍"이라고 불렀습니다.
- **1960년대, 프로그램 합성.** 명세로부터 프로그램을 자동으로 만들려는 프로그래밍 언어 분야의 시도가 시작됩니다.
- **귀납적 합성.** 입출력 쌍 몇 개를 주고 그걸 만족하는 프로그램을 **탐색**합니다. "예시로 프로그래밍하기"입니다. 주기는 쉽지만, 예시에만 꼭 맞는 프로그램이 나올 수 있습니다.
- **1980년대, 연역적 합성.** 제약과 불변식 같은 형식 명세에서 출발해 증명이나 정확성을 보존하는 변환으로 프로그램을 한 단계씩 끌어냅니다. 만들어진 순간부터 정확하지만, 명세를 쓰기가 어렵습니다.
- **2010년대, 자연어.** 「On the Naturalness of Software」(Hindle et al., 2012)가 "소프트웨어도 자연어처럼 반복적이고 예측 가능하다"고 주장합니다. 명세 자리에 자연어가 들어오고, 방법은 신경망으로 바뀝니다(DeepCoder, Neural Programmer-Interpreters).
- **2020년 무렵.** BERT, ELMo 같은 초기 언어 모델의 학습과 평가 방식을 코드로 옮긴 연구들이 나옵니다. 코드를 벡터로 바꾸는 code2vec, 자연어를 bash로 바꾸는 NL2Bash, 코드와 자연어를 같이 학습한 CodeBERT, 그리고 코드용 BLEU 점수인 CodeBLEU.

<details class="deep">
<summary><span class="deep-tag">깊이 보기</span><span class="deep-t">70년의 역사를 원본 슬라이드로</span><span class="deep-m">슬라이드 12장</span></summary>
<div class="deep-body">
<p>컴파일러부터 CodeBLEU까지, 강의가 보여 준 논문과 그림을 순서대로 봅니다.</p>
<div class="stepper">
<figure class="step"><a href="/assets/img/cs329z/18/slides/p014.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/18/slides/p014.jpg" alt="1950년대: 컴파일러 (원본 슬라이드 p.14)" loading="lazy"></a><figcaption><b class="step-t">1950년대: 컴파일러</b><span class="cap-row"><span class="lbl">그림에서</span>왼쪽에 Fortran 프로그램(두 수를 입력받아 더해 출력), 화살표 "Automatic Programming / Fortran to Assembly", 오른쪽에 같은 일을 하는 어셈블리 코드.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>지금은 아무도 컴파일러를 AI라고 부르지 않습니다. 하지만 "사람은 높은 수준에서 말하고, 기계가 낮은 수준의 코드를 쓴다"는 구도는 오늘의 코딩 에이전트와 같습니다. 높이만 달라졌을 뿐입니다.</span><span class="src">원본 슬라이드 p.14 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=14" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/18/slides/p015.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/18/slides/p015.jpg" alt="연역 vs 귀납 (원본 슬라이드 p.15)" loading="lazy"></a><figcaption><b class="step-t">연역 vs 귀납</b><span class="cap-row"><span class="lbl">그림에서</span>위: 연역적 합성. 형식 명세 <code>len(out) = len(in) ∧ ∀i: out[i] = in[n−i−1]</code>에서 정리 증명이나 정제로 프로그램을 끌어낸다. "만들어지는 순간 정확하지만 명세를 쓰기 어렵다." 아래: 귀납적 합성. 입출력 예시 [1,2,3]→[3,2,1], [7,4]→[4,7]에 맞는 프로그램을 탐색. "주기 쉽지만 예시에 과적합할 수 있다." 결과 프로그램은 둘 다 <code>return xs[::-1]</code>.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>같은 "리스트 뒤집기"를 두 방식으로 얻는 그림입니다. 연역은 "뒤집기란 무엇인가"를 수학으로 적어야 하고, 귀납은 예시 두 개면 됩니다. 대신 귀납은 예시 두 개를 다 맞히는 엉뚱한 프로그램도 정답으로 칠 위험이 있습니다.</span><span class="src">원본 슬라이드 p.15 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=15" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/18/slides/p016.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/18/slides/p016.jpg" alt="귀납적 합성의 시작 (원본 슬라이드 p.16)" loading="lazy"></a><figcaption><b class="step-t">귀납적 합성의 시작</b><span class="cap-row"><span class="lbl">그림에서</span>Summers(1977) 「A Methodology for LISP Program Construction from Examples」 논문 첫 장과, 탐색 공간을 그린 트리 그림.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>1970년대에 이미 "예시를 주면 LISP 프로그램을 만든다"는 시스템(THESYS)이 있었습니다. 프로그램을 거대한 탐색 공간의 한 점으로 본 겁니다.</span><span class="src">원본 슬라이드 p.16 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=16" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/18/slides/p017.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/18/slides/p017.jpg" alt="유전 프로그래밍으로 버그 고치기 (원본 슬라이드 p.17)" loading="lazy"></a><figcaption><b class="step-t">유전 프로그래밍으로 버그 고치기</b><span class="cap-row"><span class="lbl">그림에서</span>「Automatically Finding Patches Using Genetic Programming」(Weimer et al.) 논문 첫 장.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>2009년 무렵 GenProg 계열 연구입니다. 테스트를 통과할 때까지 프로그램을 변이시키고 섞어서 버그를 고칩니다. "테스트로 채점한다"는 생각이 이미 여기 있었습니다.</span><span class="src">원본 슬라이드 p.17 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=17" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/18/slides/p018.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/18/slides/p018.jpg" alt="유전 프로그래밍의 한 세대 (원본 슬라이드 p.18)" loading="lazy"></a><figcaption><b class="step-t">유전 프로그래밍의 한 세대</b><span class="cap-row"><span class="lbl">그림에서</span>목표: 예시 1→2, 2→5, 3→10에 맞는 프로그램. 부모 1은 <code>x·x + x</code>(1/3 맞음), 부모 2는 <code>x + 1</code>(1/3 맞음). 표시한 부분을 바꿔 끼운 자식 <code>x·x + 1</code>은 3/3 맞음. "모든 프로그램 채점 → 좋은 것 남기기 → 조각 바꾸고 고치기 → 반복".</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>생물의 교배를 흉내 낸 탐색입니다. 둘 다 반쯤 틀린 부모에서 정답 자식이 나왔습니다. 다만 탐색 공간이 조금만 커져도 이 방식은 금방 한계에 부딪힙니다.</span><span class="src">원본 슬라이드 p.18 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=18" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/18/slides/p019.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/18/slides/p019.jpg" alt="1980년대: 연역적 합성 (원본 슬라이드 p.19)" loading="lazy"></a><figcaption><b class="step-t">1980년대: 연역적 합성</b><span class="cap-row"><span class="lbl">그림에서</span>Manna &amp; Waldinger 「A Deductive Approach to Program Synthesis」 논문 첫 장.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>프로그램 합성을 <b>정리 증명</b> 문제로 바꾼 고전입니다. "이런 출력이 존재한다"를 증명하면, 그 증명에서 프로그램이 나옵니다.</span><span class="src">원본 슬라이드 p.19 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=19" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/18/slides/p020.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/18/slides/p020.jpg" alt="2010년대: 소프트웨어는 자연스럽다 (원본 슬라이드 p.20)" loading="lazy"></a><figcaption><b class="step-t">2010년대: 소프트웨어는 자연스럽다</b><span class="cap-row"><span class="lbl">그림에서</span>Hindle et al. 「On the Naturalness of Software」 논문 첫 장.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>핵심 주장은 이겁니다. 사람이 쓴 코드는 자연어만큼, 아니 그보다 더 반복적이고 예측 가능하다. 그렇다면 자연어에 쓰던 통계 모델(n-gram)을 코드에 써도 된다. 오늘날 코드 LLM의 사상적 출발점입니다.</span><span class="src">원본 슬라이드 p.20 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=20" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/18/slides/p021.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/18/slides/p021.jpg" alt="신경망이 프로그램을 흉내 내고, 쓰다 (원본 슬라이드 p.21)" loading="lazy"></a><figcaption><b class="step-t">신경망이 프로그램을 흉내 내고, 쓰다</b><span class="cap-row"><span class="lbl">그림에서</span>DeepCoder(Balog et al.)와 Neural Programmer-Interpreters(Reed &amp; de Freitas) 논문 첫 장.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>두 갈래입니다. 신경망이 프로그램처럼 <b>동작</b>하게 하는 "프로그램 귀납"(NPI)과, 신경망이 프로그램을 <b>쓰게</b> 하는 "프로그램 합성"(DeepCoder). 지금의 LLM은 뒤쪽 갈래의 후손입니다.</span><span class="src">원본 슬라이드 p.21 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=21" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/18/slides/p022.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/18/slides/p022.jpg" alt="code2vec (원본 슬라이드 p.22)" loading="lazy"></a><figcaption><b class="step-t">code2vec</b><span class="cap-row"><span class="lbl">그림에서</span>Java 메서드와 모델이 예측한 이름(reverseArray 77.34%, reverse 18.18% 등), 그리고 의미가 비슷한 메서드 이름 표.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>코드 조각을 벡터 하나로 바꾸는 모델입니다. 벡터가 의미를 담는지는 "이름 맞히기"로 확인했습니다. 단어 임베딩(word2vec)을 코드에 옮긴 셈입니다.</span><span class="src">원본 슬라이드 p.22 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=22" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/18/slides/p023.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/18/slides/p023.jpg" alt="NL2Bash (원본 슬라이드 p.23)" loading="lazy"></a><figcaption><b class="step-t">NL2Bash</b><span class="cap-row"><span class="lbl">그림에서</span>"현재 디렉터리에서 TODO가 들어 있는 .java 파일을 찾아 출력하라" 같은 자연어와, 그에 맞는 bash 명령(grep, find, xargs 조합) 표.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>자연어를 bash 한 줄로 바꾸는 데이터셋입니다. 지금 보면 코딩 에이전트의 "행동 = bash"를 한 턴짜리로 미리 본 셈입니다.</span><span class="src">원본 슬라이드 p.23 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=23" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/18/slides/p024.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/18/slides/p024.jpg" alt="CodeBERT (원본 슬라이드 p.24)" loading="lazy"></a><figcaption><b class="step-t">CodeBERT</b><span class="cap-row"><span class="lbl">그림에서</span>문서 문자열과 함수 코드 쌍(NL-PL pair) 예시, 그리고 자연어 생성기와 코드 생성기가 바꿔 끼운 토큰을 판별기가 찾아내는 학습 구조.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>BERT식 사전학습을 자연어와 코드에 함께 적용했습니다. 코드 검색, 문서 생성 같은 과제에 쓰였습니다.</span><span class="src">원본 슬라이드 p.24 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=24" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/18/slides/p025.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/18/slides/p025.jpg" alt="CodeBLEU (원본 슬라이드 p.25)" loading="lazy"></a><figcaption><b class="step-t">CodeBLEU</b><span class="cap-row"><span class="lbl">그림에서</span>CodeBLEU = 가중치 붙은 n-gram 일치(BLEU) + 문법 트리(AST) 일치 + 데이터 흐름 일치. 기계 번역 결과와 사람 번역을 세 방식으로 비교하는 그림.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>생성한 코드를 <b>정답 코드와 얼마나 비슷한지</b>로 채점하는 점수입니다. BLEU에 코드 구조를 보태 보정했습니다. 그런데 바로 다음 절에서 이 생각 자체가 흔들립니다.</span><span class="src">원본 슬라이드 p.25 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=25" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
</div>
<button class="deep-close" type="button">▴ 접기</button>
</div>
</details>

2020년의 상황을 정리하면 이렇습니다. 신경망은 코드를 표현하고 만들 수 있게 됐고, 생성한 코드는 **정답 코드와의 텍스트 유사도**로 채점했습니다. 여기서부터 평가가 빠르게 바뀝니다.

## 3. 평가 1부 — 세 번의 관찰

강의는 2020년부터 2024년까지를 세 가지 관찰로 정리합니다. 관찰 하나마다 평가 방식이 한 단계씩 바뀝니다. 간단한 프로그램의 의미적 유사도에서, GitHub 저장소의 실행 기반 평가로.

### 3.1 관찰 1: 코드가 비슷해 보이는지는 중요하지 않다

팩토리얼 함수를 세 가지로 짜 봅시다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=29" target="_blank" rel="noopener"><img src="/assets/img/cs329z/18/p029.jpg" alt="정답(반복문), 후보 A(재귀), 후보 B(범위를 하나 틀린 반복문). BLEU 점수와 테스트 결과가 거꾸로 나온다 (원본 슬라이드 p.29)" loading="lazy"></a><figcaption>정답(반복문), 후보 A(재귀), 후보 B(범위를 하나 틀린 반복문). BLEU 점수와 테스트 결과가 거꾸로 나온다 · 출처: Stanford CS 329Z 18강 슬라이드 p.29 (Diyi Yang, Michael Ryan, John Yang) · <a href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=29" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

후보 A는 재귀로 짰습니다. 정답과 모양이 전혀 달라서 BLEU 점수는 **23**. 후보 B는 정답을 거의 그대로 베꼈는데 `range(2, n + 1)`을 `range(2, n)`으로 하나 틀렸습니다. BLEU는 **86**. 테스트를 돌리면? `factorial(5)`에 A는 120으로 **통과**, B는 24로 **실패**입니다.

유사도 점수는 거꾸로 말하고 있었습니다. 코드는 생김새가 아니라 **동작**으로 채점해야 합니다.

2021년 OpenAI의 **HumanEval**이 이 생각을 벤치마크로 만들었습니다. 독스트링(함수 설명 주석)을 주고 Python 함수를 짜게 한 뒤, **단위 테스트**로 채점합니다. 문제는 직접 만든 **164개**. 난이도는 쉬운~중간 수준의 기술 면접 문제 정도입니다.

하나 더 있습니다. 같은 문제를 줘도 모델은 매번 같은 답을 쓰지 않습니다. 그래서 HumanEval은 **pass@k**를 씁니다. 한 문제에 답을 k개 뽑았을 때 하나라도 테스트를 통과할 확률입니다. 논문의 표를 보면 Codex-12B는 pass@1이 28.81%, pass@100이 72.31%였습니다. 한 번에 맞히는 능력과 여러 번 시도해 맞히는 능력은 꽤 다릅니다.

<details class="deep">
<summary><span class="deep-tag">깊이 보기</span><span class="deep-t">HumanEval과 pass@k 자세히</span><span class="deep-m">슬라이드 4장</span></summary>
<div class="deep-body">
<p>HumanEval 논문의 요약, 실제 문제 하나, pass@k 공식과 결과 표를 봅니다.</p>
<div class="stepper">
<figure class="step"><a href="/assets/img/cs329z/18/slides/p030.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/18/slides/p030.jpg" alt="HumanEval 논문 (원본 슬라이드 p.30)" loading="lazy"></a><figcaption><b class="step-t">HumanEval 논문</b><span class="cap-row"><span class="lbl">그림에서</span>「Evaluating Large Language Models Trained on Code」(Chen et al., 2021) 첫 장. 저자 목록이 길다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>Codex 논문입니다. GitHub Copilot의 첫 모델이 여기서 나왔습니다. 그리고 함께 내놓은 평가 세트가 HumanEval입니다.</span><span class="src">원본 슬라이드 p.30 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=30" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/18/slides/p031.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/18/slides/p031.jpg" alt="유사도 대신 단위 테스트 (원본 슬라이드 p.31)" loading="lazy"></a><figcaption><b class="step-t">유사도 대신 단위 테스트</b><span class="cap-row"><span class="lbl">그림에서</span>논문 요약에서 강조한 부분: "독스트링으로부터 독립된 Python 함수를 생성하는 과제", "코드 샘플의 정확성을 단위 테스트로 자동 평가", "단위 테스트가 딸린 164개의 원본 프로그래밍 문제".</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>자연어 생성은 보통 휴리스틱 점수나 사람이 채점합니다. 코드는 다릅니다. <b>돌려 보면 됩니다.</b> 이 단순한 차이가 이후 모든 코딩 평가의 기반이 됩니다.</span><span class="src">원본 슬라이드 p.31 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=31" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/18/slides/p032.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/18/slides/p032.jpg" alt="문제 하나 (원본 슬라이드 p.32)" loading="lazy"></a><figcaption><b class="step-t">문제 하나</b><span class="cap-row"><span class="lbl">그림에서</span><code>def solution(lst):</code> 독스트링: "비어 있지 않은 정수 리스트에서 짝수 위치에 있는 홀수 원소의 합을 반환하라." 예: [5,8,7,1]→12, [3,3,3,3,3]→9, [30,13,24,321]→0. 답: <code>return sum(lst[i] for i in range(0,len(lst)) if i % 2 == 0 and lst[i] % 2 == 1)</code></span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>한 줄이면 풀리는 문제입니다. 면접 1차 코딩 테스트 정도라고 보면 됩니다. 이 정도 문제로 시작했다는 걸 기억해 두면, 뒤에 나올 SWE-bench가 얼마나 큰 도약인지 실감납니다.</span><span class="src">원본 슬라이드 p.32 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=32" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/18/slides/p033.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/18/slides/p033.jpg" alt="pass@k (원본 슬라이드 p.33)" loading="lazy"></a><figcaption><b class="step-t">pass@k</b><span class="cap-row"><span class="lbl">그림에서</span>왼쪽: pass@k의 비편향 추정식. 한 문제에 n개(논문에선 200개)를 뽑고 그중 테스트를 통과한 c개를 세어, pass@k = E[1 − C(n−c, k) / C(n, k)]. 오른쪽: 모델별 pass@1, @10, @100 표. GPT-J 6B 11.62% / 15.74% / 27.74%, Codex-12B 28.81% / 46.81% / 72.31%.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>식이 겁나 보이지만 뜻은 간단합니다. "n개 중 c개가 맞았을 때, 무작위로 k개를 골라서 하나라도 맞은 게 들어 있을 확률"입니다. 해설용 예시: n=10, c=2, k=1이면 1 − 8/10 = 0.2. k를 키우면 맞은 게 섞여 들어갈 확률이 올라가니 점수가 오릅니다. 모델이 매번 다른 답을 쓰기 때문에 필요한 지표입니다.</span><span class="src">원본 슬라이드 p.33 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=33" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
</div>
<button class="deep-close" type="button">▴ 접기</button>
</div>
</details>

### 3.2 관찰 2: 코딩은 상호작용이다

사람은 코드를 한 번에 쓰지 않습니다. **쓰고 → 실행하고 → 고치는** 루프를 돕니다. 그런데 HumanEval도, APPS(Hendrycks et al., 2021)도, MBPP도 모두 "함수를 한 번에 완성하라"는 형식이었습니다. 모델이 자기 코드를 실행해 볼 기회가 없었습니다.

그래서 ReAct를 가져옵니다. 모델에게 **터미널**을 주고 답을 다듬게 하는 겁니다. 강의를 맡은 John Yang이 1저자인 **InterCode**(Yang et al., 2023)가 이 아이디어를 표준 강화학습 환경으로 만들었습니다. 행동은 코드, 관찰은 실행 결과입니다.

결과는 한 방향이었습니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=40" target="_blank" rel="noopener"><img src="/assets/img/cs329z/18/p040.jpg" alt="InterCode-Bash 결과: 한 턴(Single Turn)과 열 번까지 다시 시도(Try Again, n=10)의 성공률 비교 (원본 슬라이드 p.40)" loading="lazy"></a><figcaption>InterCode-Bash 결과: 한 턴(Single Turn)과 열 번까지 다시 시도(Try Again, n=10)의 성공률 비교 · 출처: Stanford CS 329Z 18강 슬라이드 p.40 (Diyi Yang, Michael Ryan, John Yang) · 원 그림: Yang et al. (2023), InterCode · <a href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=40" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

GPT-4는 한 턴에 전체 34.0%였는데, 열 번까지 고칠 기회를 주자 **48.5%**가 됐습니다. gpt-3.5-turbo도 34.5% → 46.5%. 표의 모든 모델이 터미널에서 쓰고 디버깅할 기회를 받자 **예외 없이** 좋아졌습니다.

<details class="deep">
<summary><span class="deep-tag">깊이 보기</span><span class="deep-t">InterCode를 원본 슬라이드로</span><span class="deep-m">슬라이드 7장</span></summary>
<div class="deep-body">
<p>함수 완성형 평가의 모습, InterCode의 구조, 그리고 턴 수에 따른 성공률 곡선을 봅니다.</p>
<div class="stepper">
<figure class="step"><a href="/assets/img/cs329z/18/slides/p035.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/18/slides/p035.jpg" alt="함수 완성형 평가 (원본 슬라이드 p.35)" loading="lazy"></a><figcaption><b class="step-t">함수 완성형 평가</b><span class="cap-row"><span class="lbl">그림에서</span>APPS의 예시. 문제(H-Index 구하기 설명과 예시), 생성한 코드, 테스트 케이스 두 개(입력과 기대 출력, 둘 다 통과 표시).</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>문제를 읽고, 코드를 <b>한 번</b> 내고, 끝. 모델은 자기 코드가 돌아가는지 모른 채 제출합니다. 시험지에 답을 적고 바로 걷어 가는 셈입니다.</span><span class="src">원본 슬라이드 p.35 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=35" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/18/slides/p036.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/18/slides/p036.jpg" alt="InterCode 논문 (원본 슬라이드 p.36)" loading="lazy"></a><figcaption><b class="step-t">InterCode 논문</b><span class="cap-row"><span class="lbl">그림에서</span>「InterCode: Standardizing and Benchmarking Interactive Coding with Execution Feedback」(John Yang, Akshara Prabhakar, Karthik Narasimhan, Shunyu Yao) 첫 장.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>저자 중 Shunyu Yao는 ReAct의 1저자입니다. ReAct를 코딩에 붙이는 건 자연스러운 다음 걸음이었습니다.</span><span class="src">원본 슬라이드 p.36 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=36" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/18/slides/p037.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/18/slides/p037.jpg" alt="문제 제기 (원본 슬라이드 p.37)" loading="lazy"></a><figcaption><b class="step-t">문제 제기</b><span class="cap-row"><span class="lbl">그림에서</span>요약에서 강조한 부분: "기존 코딩 벤치마크는 대부분 정적인 지시 → 코드 변환 과정을 본다", "코드를 행동으로, 실행 피드백을 관찰로 삼는 표준 강화학습 환경으로서의 상호작용 코딩".</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>정적인 변환에는 두 문제가 있습니다. 앞에서 한 실수가 그대로 굳고, 생성한 코드와 실제 실행 환경이 따로 놉니다.</span><span class="src">원본 슬라이드 p.37 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=37" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/18/slides/p038.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/18/slides/p038.jpg" alt="한 턴 평가 (원본 슬라이드 p.38)" loading="lazy"></a><figcaption><b class="step-t">한 턴 평가</b><span class="cap-row"><span class="lbl">그림에서</span>초기 메시지("MySQL DB를 쓰는 사용자를 돕는다…"), 질문("코드가 가장 높은 나라와 이름은?"), 에이전트의 행동 하나, 그리고 "첫 행동 뒤에 평가".</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>기존 방식을 그림으로 그린 것입니다. 행동 하나 내고 바로 채점.</span><span class="src">원본 슬라이드 p.38 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=38" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/18/slides/p039.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/18/slides/p039.jpg" alt="InterCode 구조 (원본 슬라이드 p.39)" loading="lazy"></a><figcaption><b class="step-t">InterCode 구조</b><span class="cap-row"><span class="lbl">그림에서</span>왼쪽: ReAct 방식. 생각과 행동을 내고 관찰(표준 출력)을 받는 걸 최대 n번 반복, 생각이 끝나거나 n턴을 넘으면 종료. 오른쪽: Dockerfile, 데이터셋, 보상 함수로 InterCode 환경을 초기화. 환경은 step(action) → 보상, 관찰, 종료 여부, 정보를 돌려준다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>오른쪽은 강화학습을 해 본 분이면 익숙한 모양입니다(OpenAI Gym과 같은 인터페이스). Docker로 격리된 환경을 띄우고, 에이전트가 명령을 보내면 결과와 보상을 돌려줍니다. 이 구조가 그대로 SWE-agent와 이후 코딩 에이전트 학습 환경의 뼈대가 됩니다.</span><span class="src">원본 슬라이드 p.39 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=39" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/18/slides/p040.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/18/slides/p040.jpg" alt="결과 표 (원본 슬라이드 p.40)" loading="lazy"></a><figcaption><b class="step-t">결과 표</b><span class="cap-row"><span class="lbl">그림에서</span>InterCode-Bash, 파일 시스템 네 개에 대해 한 턴과 다시 시도(n=10) 성공률. 전체(All) 기준 text-davinci-003 24.6→38.7, gpt-3.5-turbo 34.5→46.5, gpt-4 34.0→48.5, text-bison-001 17.0→22.5, chat-bison-001 17.7→19.2, Vicuna-13B 16.0→24.5, StarChat-16B 17.7→23.7.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>숫자를 세로로 훑어보면 오른쪽이 항상 큽니다. 약한 모델도 강한 모델도, 실행해 보고 고칠 기회만 주면 나아집니다.</span><span class="src">원본 슬라이드 p.40 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=40" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/18/slides/p041.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/18/slides/p041.jpg" alt="턴이 늘수록 (원본 슬라이드 p.41)" loading="lazy"></a><figcaption><b class="step-t">턴이 늘수록</b><span class="cap-row"><span class="lbl">그림에서</span>(a) InterCode-Bash, (b) InterCode-SQL에서 상호작용 턴 수에 따른 성공률 곡선. SQL에서 gpt-4는 턴이 늘수록 70% 가까이 올라가고, gpt-3.5도 꾸준히 오른다. 약한 모델들은 바닥에서 거의 평평하다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>흥미로운 건 곡선의 기울기입니다. 강한 모델일수록 피드백을 잘 활용해 더 가파르게 오릅니다. 피드백을 <b>쓸 줄 아는 능력</b> 자체가 모델 능력의 일부라는 뜻입니다.</span><span class="src">원본 슬라이드 p.41 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=41" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
</div>
<button class="deep-close" type="button">▴ 접기</button>
</div>
</details>

### 3.3 관찰 3: 진짜 소프트웨어 일은 훨씬 어렵다

HumanEval은 솔직히 말하면 실무 코딩의 **면접 단계**를 반영합니다. LeetCode 문제 같은 것들이죠. 그런데 입사하고 나면 하는 일은 전혀 다릅니다.

scikit-learn 저장소를 떠올려 봅시다. 기능 API가 방대하고, 의존성 그래프가 복잡하고, 문서가 많고, 관리자와 사용자가 수없이 많습니다. 여기서 버그 하나를 고치려면 무엇이 필요할까요? 엄청나게 긴 맥락을 읽어야 하고, 버그와 고칠 위치를 찾아야 하고, 함수 사이의 관계를 이해해야 하고, 코드 구조와 스타일을 따라야 하고, 같은 버그도 고치는 방법에 따라 파급이 다르다는 걸 알아야 합니다.

오픈소스 개발은 대개 이렇게 흘러갑니다. 누군가 **이슈**를 엽니다. 누군가 그걸 고치는 **PR**(풀 리퀘스트)을 올립니다. 머지되면서 테스트도 같이 추가됩니다. 강의의 질문은 이것입니다. 이 이슈-PR 쌍을 그대로 코딩 과제로 바꿀 수 있지 않을까?

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=46" target="_blank" rel="noopener"><img src="/assets/img/cs329z/18/p046.jpg" alt="SWE-bench: 실제 Python 저장소의 GitHub 이슈와 그걸 해결한 PR로 과제를 만들고, 생성한 패치를 실제 테스트로 채점한다 (원본 슬라이드 p.46)" loading="lazy"></a><figcaption>SWE-bench: 실제 Python 저장소의 GitHub 이슈와 그걸 해결한 PR로 과제를 만들고, 생성한 패치를 실제 테스트로 채점한다 · 출처: Stanford CS 329Z 18강 슬라이드 p.46 (Diyi Yang, Michael Ryan, John Yang) · 원 그림: Jimenez et al. (2023), SWE-bench · <a href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=46" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

그게 **SWE-bench**입니다(16강의 연사들이 만든 벤치마크입니다). 이슈 글과 고치기 전 코드베이스를 주면 모델이 패치를 냅니다. 채점은 그 PR과 함께 들어온 테스트로 합니다. 고치기 전에는 실패하고, 고친 뒤에는 통과해야 합니다.

결과는 처참했습니다. 2023년 말 가장 좋은 Claude 3 Opus가 **3.79%**. GPT-4-turbo는 1.31%, ChatGPT-3.5는 0.17%였습니다. 입력이 길어질수록 해결률은 더 떨어졌습니다.

<details class="deep">
<summary><span class="deep-tag">깊이 보기</span><span class="deep-t">SWE-bench를 원본 슬라이드로</span><span class="deep-m">슬라이드 6장</span></summary>
<div class="deep-body">
<p>면접 문제와 실제 저장소의 차이, 이슈-PR 한 쌍의 생김새, 데이터 구성, 첫 결과를 봅니다.</p>
<div class="stepper">
<figure class="step"><a href="/assets/img/cs329z/18/slides/p043.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/18/slides/p043.jpg" alt="면접 단계 (원본 슬라이드 p.43)" loading="lazy"></a><figcaption><b class="step-t">면접 단계</b><span class="cap-row"><span class="lbl">그림에서</span>LeetCode 3번 "중복 문자 없는 가장 긴 부분 문자열" 문제와 Java 풀이(슬라이딩 윈도우).</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>"엄밀히 말하면 HumanEval도 실무의 한 단계는 반영합니다. 면접 단계요." 강의의 농담입니다. 그런데 면접을 잘 본다고 일을 잘하는 건 아니죠.</span><span class="src">원본 슬라이드 p.43 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=43" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/18/slides/p044.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/18/slides/p044.jpg" alt="진짜 코드베이스 (원본 슬라이드 p.44)" loading="lazy"></a><figcaption><b class="step-t">진짜 코드베이스</b><span class="cap-row"><span class="lbl">그림에서</span>scikit-learn 저장소의 모듈 의존성을 점으로 그린 그림. 오른쪽에 특징(방대한 API, 복잡한 의존성, 많은 문서, 많은 관리자와 사용자)과 어려움(아주 긴 맥락, 버그와 고칠 곳 찾기, 함수 관계 이해, 구조와 스타일 따르기, 해법마다 다른 파급).</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>그림의 점 하나하나가 파일이나 모듈입니다. 버그 하나를 고치려면 이 숲에서 나무 몇 그루를 찾아야 합니다. HumanEval은 나무 한 그루를 주고 시작했습니다.</span><span class="src">원본 슬라이드 p.44 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=44" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/18/slides/p045.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/18/slides/p045.jpg" alt="오픈소스 개발의 흐름 (원본 슬라이드 p.45)" loading="lazy"></a><figcaption><b class="step-t">오픈소스 개발의 흐름</b><span class="cap-row"><span class="lbl">그림에서</span>sphinx 저장소 예시. 이슈 #14363 "ascii.qdp가 QDP 명령이 대문자라고 가정한다"가 열리고, 몇 버전 뒤 "ascii.qdp를 대소문자 구분 없이" PR이 머지되며 diff가 붙는다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>이슈(문제 설명) → PR(해결 코드) → 머지. GitHub에는 이런 쌍이 수백만 개 있습니다. 정답이 딸린 과제가 공짜로 쌓여 있는 셈입니다.</span><span class="src">원본 슬라이드 p.45 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=45" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/18/slides/p047.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/18/slides/p047.jpg" alt="과제 하나의 생김새 (원본 슬라이드 p.47)" loading="lazy"></a><figcaption><b class="step-t">과제 하나의 생김새</b><span class="cap-row"><span class="lbl">그림에서</span>sympy 과제 예시. 메타데이터(저장소, 이슈 번호, PR 번호, 기준 커밋), 문제 설명(lambdify가 단위 행렬을 엉뚱하게 출력), 테스트 패치(새 테스트 추가), 정답 패치(실제 수정).</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>모델은 문제 설명과 코드베이스만 받습니다. 테스트 패치와 정답 패치는 채점할 때만 씁니다. 그래서 모델은 어떤 테스트로 채점될지 모른 채 고쳐야 합니다.</span><span class="src">원본 슬라이드 p.47 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=47" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/18/slides/p048.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/18/slides/p048.jpg" alt="데이터 구성 (원본 슬라이드 p.48)" loading="lazy"></a><figcaption><b class="step-t">데이터 구성</b><span class="cap-row"><span class="lbl">그림에서</span>12개 저장소의 과제 분포 파이 차트(django 850, sympy 386, scikit-learn 229, sphinx 187, matplotlib 184 등). 표: 이슈 글 평균 195단어, 코드베이스 평균 파일 3,010개·43.8만 줄, 정답 패치 평균 32.8줄·1.7개 파일·3개 함수 수정, 테스트 평균 9.1개가 실패→통과, 전체 120.8개.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>숫자가 난이도를 말합니다. 파일 3천 개짜리 저장소에서 평균 1.7개 파일을 찾아 고쳐야 합니다. 그리고 원래 통과하던 테스트 백여 개를 깨뜨리면 안 됩니다.</span><span class="src">원본 슬라이드 p.48 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=48" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/18/slides/p049.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/18/slides/p049.jpg" alt="첫 결과 (원본 슬라이드 p.49)" loading="lazy"></a><figcaption><b class="step-t">첫 결과</b><span class="cap-row"><span class="lbl">그림에서</span>모델별 해결률(% Resolved)과 패치 적용률(% Apply): Claude 3 Opus 3.79 / 46.56, Claude 2 1.97 / 43.07, ChatGPT-3.5 0.17 / 26.33, GPT-4-turbo 1.31 / 26.90, SWE-Llama 7b 0.70 / 51.74, SWE-Llama 13b 0.70 / 53.62. 오른쪽은 입력 토큰 수가 늘수록 해결률이 떨어지는 막대그래프.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>"적용률"은 패치가 문법적으로 적용은 되는 비율입니다. 절반 가까이 적용은 됐지만 실제로 고친 건 4%도 안 됐습니다. 그럴듯한 패치와 맞는 패치 사이의 거리가 이만큼 멀었습니다.</span><span class="src">원본 슬라이드 p.49 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=49" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
</div>
<button class="deep-close" type="button">▴ 접기</button>
</div>
</details>

> **핵심:** 2020년에는 모델이 자연어에서 프로그램을 바로 생성하고 정답과의 유사도로 채점했습니다. 2024년에는 모델이 **터미널 안에서** 답을 만들어 가고, **숨겨진 단위 테스트**를 통과하는지로 채점합니다.

그런데 3.79%는 모델이 멍청해서였을까요? 강의의 대답은 "반만 맞다"입니다.

## 4. 에이전트 — 모델이 환경을 만지는 방식이 성능을 바꾼다

평가 1부의 결론에서 질문 하나가 나옵니다. 성능은 모델이 **어떻게** 환경을 만지느냐에 크게 좌우된다. 그렇다면 그 사이의 미들웨어, 즉 **스캐폴드**를 잘 설계해서 성능을 올릴 수 있지 않을까?

### 4.1 RAG 기준선과 "그냥 터미널에 꽂으면?"

SWE-bench의 첫 기준선은 RAG 시스템이었습니다(3강). 이슈를 받으면 BM25 같은 희소 검색기로 관련 파일을 찾고, 모델이 그 파일들을 고칩니다. SWE-bench 학습 세트(저장소 37개, 이슈-PR 쌍 1만 9천 개)로 CodeLlama를 LoRA 미세조정해 SWE-Llama도 만들었습니다. 결과는 앞의 표에 나온 대로 0.70%.

그럼 GPT-4를 그냥 터미널에 꽂으면 어떨까요? 모델이 bash 명령을 내고, 표준 출력을 돌려받는 가장 단순한 방법. 문제는 모델이 **날것의 터미널 출력**을 잘 이해하지 못한다는 것이었습니다.

사람은 bash만 쓰지 않습니다. VSCode나 vim 같은 도구를 씁니다. 그런데 모델은 이런 도구를 못 씁니다. 왜일까요? 모델은 사람이나 일반 소프트웨어 사용자와 다르기 때문입니다.

- 환경에서 **띄엄띄엄** 움직입니다. 한 번에 한 행동.
- **시끄러운 입력**에 민감합니다.
- GUI나 화면 정보에 기댈 수 없습니다.
- 그런데도 사람이 쓰는 기능의 많은 부분에서 **도움을 받을 수 있습니다.**

### 4.2 SWE-agent와 에이전트-컴퓨터 인터페이스

그래서 **SWE-agent**(Yang et al., 2024)가 나옵니다. InterCode가 코딩에 들여온 ReAct 루프를 SWE-bench에 그대로 적용하되, 모델과 터미널 사이에 **에이전트-컴퓨터 인터페이스**(ACI, Agent-Computer Interface)를 끼웠습니다. 사람에게 사용자 인터페이스(UI)가 있듯, 모델에게도 모델에 맞는 인터페이스가 필요하다는 생각입니다.

강의는 용어 하나를 정리해 줍니다. "에이전트-컴퓨터 인터페이스", "하네스", "스캐폴드", "에이전트". **다 같은 것**을 가리킵니다. 모델이 터미널 환경과 상호작용하는 방식을 정하는 인터페이스입니다.

맨 InterCode(bash를 주고 표준 출력을 받는 방식)는 왜 안 통했을까요? SWE-agent 논문이 실제 궤적으로 보여 줍니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=58" target="_blank" rel="noopener"><img src="/assets/img/cs329z/18/p058.jpg" alt="bash만 쓸 때의 실패와, 편집 명령과 린터를 붙였을 때의 차이 (sympy 이슈 예시) (원본 슬라이드 p.58)" loading="lazy"></a><figcaption>bash만 쓸 때의 실패와, 편집 명령과 린터를 붙였을 때의 차이 (sympy 이슈 예시) · 출처: Stanford CS 329Z 18강 슬라이드 p.58 (Diyi Yang, Michael Ryan, John Yang) · 원 그림: Yang et al. (2024), SWE-agent · <a href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=58" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

sympy의 Mathematica 파서가 그리스 문자를 못 읽는 이슈입니다. bash만 쓰는 에이전트는 버그 파일을 찾은 뒤 `cat`으로 파일을 열었다가 **1,075줄**이 쏟아져 컨텍스트를 덮어 버립니다. `sed -i`로 고치려다 출력이 없으니 성공했는지 모르고, Python 스크립트로 다시 고치려다 헤맵니다. 실패 원인은 셋입니다. 표준 출력이 없으면 불확실해지고, `cat`이 컨텍스트 창을 넘치게 하고, 모델이 줄 번호나 수정 전후 상태 같은 걸 머릿속에 다 들고 있어야 합니다.

SWE-agent의 `edit` 명령은 줄 범위를 지정해 고치게 합니다. 여기에 **린터**(문법 검사기)를 붙이면, 들여쓰기를 틀린 편집을 넣었을 때 "이 편집은 E999 IndentationError를 만든다. 적용하면 이렇게 된다, 원래는 이랬다. 변경은 적용되지 않았다. 다시 시도하라"고 알려 줍니다. 수정 전후를 보여 주고, 오류를 미리 막는 **모델 중심 편집**입니다.

검색도 같습니다. bash만 쓰면 `ls`와 `cd`를 반복하거나, `grep`이 검색 결과를 수백 개 쏟아 냅니다. SWE-agent의 첫 번째 검색 명령(`search_all`)은 결과를 하나씩 넘겨 보게 했더니, 에이전트가 결과가 다 떨어질 때까지 `next`만 눌렀습니다. 두 번째 버전(`search_dir`)은 결과를 **한 번에** 요약해서 보여 주고, 너무 많으면 검색어를 좁혀 다시 하라고 말합니다.

컨텍스트 관리도 있습니다. Claude 3 Opus나 GPT-4 Turbo는 한 번 실수하면 그 실수가 다음 실수를 부르는 **연쇄 실패**를 자주 보였습니다. 그래서 지난 관찰은 접고, 형식이 틀린 행동은 기록에서 지우고, 출력이 없을 때는 없다고 명시했습니다. 잘못된 행동을 기록에서 지우는 것만으로도 성능이 올랐습니다. 6강에서 본 관찰 마스킹, 압축과 같은 계열의 기법입니다.

결과는 이랬습니다.

| 설정 | SWE-bench 해결률 | SWE-bench Lite 해결률 |
|---|---|---|
| RAG + GPT-4 Turbo | 1.31% | 2.67% |
| RAG + Claude 3 Opus | 3.79% | 4.33% |
| bash 전용 + GPT-4 Turbo | – | 11.00% |
| bash 전용, 시연 없이 | – | 7.33% |
| **SWE-agent + GPT-4 Turbo** | **12.47%** | **18.00%** |
| SWE-agent + Claude 3 Opus | 10.46% | 13.00% |

같은 GPT-4 Turbo가 인터페이스만 바꿨는데 1.31%에서 12.47%로, **약 10배** 뛰었습니다. InterCode에서 본 상호작용의 효과가 실제 저장소에서도 그대로 나타난 겁니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=62" target="_blank" rel="noopener"><img src="/assets/img/cs329z/18/p062.jpg" alt="SWE-agent 인터페이스 요소를 하나씩 빼 보는 실험(SWE-bench Lite): 편집기, 검색, 파일 뷰어, 컨텍스트 관리 (원본 슬라이드 p.62)" loading="lazy"></a><figcaption>SWE-agent 인터페이스 요소를 하나씩 빼 보는 실험(SWE-bench Lite): 편집기, 검색, 파일 뷰어, 컨텍스트 관리 · 출처: Stanford CS 329Z 18강 슬라이드 p.62 (Diyi Yang, Michael Ryan, John Yang) · 원 그림: Yang et al. (2024), SWE-agent · <a href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=62" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

설계 결정 하나하나를 빼 보는 실험(어블레이션)도 있습니다. 편집 명령을 아예 없애면 18.0% → **10.3%**. 린터를 빼면 15.0%. 파일 뷰어가 한 번에 30줄만 보여 주면 14.3%, 파일 전체를 보여 주면 오히려 **12.7%**로 떨어집니다. 100줄이 가장 좋았습니다. 많이 보여 준다고 좋은 게 아닙니다.

<details class="deep">
<summary><span class="deep-tag">깊이 보기</span><span class="deep-t">SWE-agent 논문을 원본 슬라이드로</span><span class="deep-m">슬라이드 10장</span></summary>
<div class="deep-body">
<p>기준선 RAG의 구조, 단순 bash 방식의 문제, ACI 설계, 검색 명령의 진화, 컨텍스트 관리, 결과와 실패 분석을 봅니다.</p>
<div class="stepper">
<figure class="step"><a href="/assets/img/cs329z/18/slides/p053.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/18/slides/p053.jpg" alt="RAG 기준선 (원본 슬라이드 p.53)" loading="lazy"></a><figcaption><b class="step-t">RAG 기준선</b><span class="cap-row"><span class="lbl">그림에서</span>CodeLlama-Python 7/13b(Llama 2를 코드와 Python에 미세조정)와 SWE-bench-train(저장소 37개, 이슈-PR 쌍 1만 9천 개)을 Llamao로 학습(LoRA 미세조정, 최대 3만 토큰 시퀀스, Flash Attention과 멀티 GPU 시퀀스 처리) → SWE-Llama 7b, 13b.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>검색기가 고른 파일만 보고 한 번에 패치를 내는 "워크플로" 방식입니다(6강의 워크플로 vs 에이전트 구분을 떠올려 보세요). 검색기가 엉뚱한 파일을 고르면 끝입니다.</span><span class="src">원본 슬라이드 p.53 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=53" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/18/slides/p054.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/18/slides/p054.jpg" alt="그냥 터미널에 꽂으면? (원본 슬라이드 p.54)" loading="lazy"></a><figcaption><b class="step-t">그냥 터미널에 꽂으면?</b><span class="cap-row"><span class="lbl">그림에서</span>왼쪽: 질문("testbed 디렉터리의 모든 텍스트 파일을 찾아 하나로 합쳐라")에 에이전트가 pwd, ls, find를 차례로 치고 bash 환경이 결과를 돌려주는 궤적. 오른쪽: "가장 단순한 방법: 1. 모델이 bash 행동을 낸다. 2. 표준 출력을 모델에게 준다. 그런데 모델은 날것의 터미널 출력을 잘 이해하지 못한다. 사람은 bash, VSCode, vim 같은 도구로 소프트웨어를 만든다. 그런데 모델은 이걸 못 쓴다. 왜?"</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>질문을 던지고 답은 다음 장에서 줍니다. 사람에게 vim을 주면 편하지만, 모델에게 vim을 주면 화면을 볼 수 없으니 오히려 짐이 됩니다.</span><span class="src">원본 슬라이드 p.54 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=54" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/18/slides/p055.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/18/slides/p055.jpg" alt="모델은 사람과 다르다 (원본 슬라이드 p.55)" loading="lazy"></a><figcaption><b class="step-t">모델은 사람과 다르다</b><span class="cap-row"><span class="lbl">그림에서</span>모델의 특징 네 가지(띄엄띄엄 움직임, 시끄러운 입력에 민감, GUI와 화면 정보에 못 기댐, 그래도 사람의 기능에서 많은 도움을 받을 수 있음)와 VSCode 화면 스크린샷.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>사람용 IDE를 그대로 주는 대신, IDE의 <b>좋은 점만</b> 모델 모양으로 다시 만들자. 이게 ACI의 출발점입니다. 파일 탐색기, 검색, 편집기, 문법 경고 같은 것들요.</span><span class="src">원본 슬라이드 p.55 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=55" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/18/slides/p057.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/18/slides/p057.jpg" alt="ACI = 하네스 = 스캐폴드 (원본 슬라이드 p.57)" loading="lazy"></a><figcaption><b class="step-t">ACI = 하네스 = 스캐폴드</b><span class="cap-row"><span class="lbl">그림에서</span>SWE-agent 그림 다시: LM 에이전트 → 모델 친화적 명령(저장소 탐색, 파일 검색, 파일 뷰어, 줄 편집) → 컴퓨터(터미널, 파일 시스템) → 모델 친화적 환경 피드백 → LM 에이전트. 위 문장: "에이전트-컴퓨터 인터페이스, 하네스, 스캐폴드, 에이전트. 다 같은 것을 가리킨다."</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>5강에서 하네스라는 말을, 6강에서 스캐폴드라는 말을 썼습니다. 이 강의는 그 말들이 모두 같은 자리, 모델과 환경 사이를 가리킨다고 정리합니다. 용어가 헷갈릴 때 이 그림 하나를 떠올리면 됩니다.</span><span class="src">원본 슬라이드 p.57 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=57" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/18/slides/p058.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/18/slides/p058.jpg" alt="편집: bash 전용 vs 편집 함수 + 린터 (원본 슬라이드 p.58)" loading="lazy"></a><figcaption><b class="step-t">편집: bash 전용 vs 편집 함수 + 린터</b><span class="cap-row"><span class="lbl">그림에서</span>왼쪽(bash 전용): cat으로 파일을 열자 1,075줄이 생략될 만큼 쏟아짐, sed -i 수정 후 출력 없음, Python 스크립트로 다시 시도, "편집에 애를 쓰지만 소용없음". 실패 원인: (1) 표준 출력이 없으면 불확실 (2) cat이 컨텍스트 창을 덮음 (3) 줄 번호, 수정 전후 같은 상태를 모델이 다 추적해야 함. 오른쪽 위: <code>edit 1055:1058</code> 명령. 린터 없이는 깨진 코드가 들어가고 "스스로 낸 편집 오류에서 회복하기 어렵다". 린터를 붙이면 "제안한 편집이 E999 IndentationError를 만든다… 변경은 적용되지 않았다. 다시 시도하라".</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>사람이 IDE에서 저장하자마자 빨간 줄을 보는 것과 같습니다. 오류를 <b>들어가기 전에</b> 막으니, 깨진 파일을 다시 고치느라 몇 턴을 버리는 일이 사라집니다.</span><span class="src">원본 슬라이드 p.58 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=58" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/18/slides/p059.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/18/slides/p059.jpg" alt="검색: bash 전용 vs Search V1 vs V2 (원본 슬라이드 p.59)" loading="lazy"></a><figcaption><b class="step-t">검색: bash 전용 vs Search V1 vs V2</b><span class="cap-row"><span class="lbl">그림에서</span>pvlib 이슈("배열 없이 PVSystem을 만들 수 없게 하라"). bash 전용: ls와 cd를 반복, grep과 find가 결과를 엄청나게 쏟아 냄. Search V1: <code>search_all "PVSystem"</code>이 결과 15개 중 1번(3,095줄짜리 파일의 70번째 줄)을 보여 주고, 에이전트는 결과가 다 떨어질 때까지 next와 prev만 반복. Search V2: <code>search_dir "class PVSystem"</code>이 "1개 일치: pvlib/pvsystem.py"라고 한 번에 요약, 에이전트가 바로 open. "모델 중심 검색 = (1) 모든 결과를 출력 하나에 보여 줌 (2) 너무 많으면 다시 하라고 말함".</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>V1은 사람이 쓰는 "다음 결과" 버튼을 그대로 옮긴 설계였습니다. 그런데 모델은 버튼을 끝까지 누르기만 했습니다. 모델에게는 결과 목록을 한 번에 보여 주는 게 더 맞았습니다. 인터페이스 설계가 <b>실험으로</b> 다듬어진다는 걸 보여 주는 장면입니다.</span><span class="src">원본 슬라이드 p.59 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=59" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/18/slides/p060.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/18/slides/p060.jpg" alt="연쇄 실패와 컨텍스트 관리 (원본 슬라이드 p.60)" loading="lazy"></a><figcaption><b class="step-t">연쇄 실패와 컨텍스트 관리</b><span class="cap-row"><span class="lbl">그림에서</span>텍스트: "Claude 3 Opus, GPT-4 Turbo는 자주 연쇄 실패를 보였다. 컨텍스트 관리로 이를 막으려는 초기 시도. 잘못된 행동을 기록에서 지우니 성능이 좋아졌다." 오른쪽 그림: 시스템 프롬프트, 성공 시연 하나, 이슈 설명, 이후 생각/행동과 응답이 쌓이는데 지난 관찰은 접히고, 형식이 틀린 행동은 지워지고, 출력이 없을 때는 명시적으로 알린다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>6강에서 본 컨텍스트 관리 패턴(관찰 마스킹, 압축)이 실제로 어디서 왔는지 보여 줍니다. 틀린 시도가 맥락에 남아 있으면 모델은 그걸 따라 하려는 경향이 있습니다. 실패의 흔적을 치우는 것만으로 다음 행동이 좋아집니다.</span><span class="src">원본 슬라이드 p.60 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=60" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/18/slides/p061.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/18/slides/p061.jpg" alt="결과 (원본 슬라이드 p.61)" loading="lazy"></a><figcaption><b class="step-t">결과</b><span class="cap-row"><span class="lbl">그림에서</span>SWE-bench / SWE-bench Lite 해결률과 평균 비용. RAG: GPT-4 Turbo 1.31% ($0.13) / 2.67%, Claude 3 Opus 3.79% ($0.25) / 4.33%. bash 전용(Lite): GPT-4 Turbo 11.00% ($1.46), 시연 없이 7.33%. SWE-agent: GPT-4 Turbo 12.47% ($1.59) / 18.00% ($1.67), Claude 3 Opus 10.46% ($2.59) / 13.00%.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>비용도 같이 보세요. 에이전트 방식은 과제당 비용이 RAG의 10배 정도입니다. 대신 해결률도 10배입니다. 그리고 bash 전용도 RAG보다는 훨씬 낫다는 점, 기억해 두세요. 4.3절에서 이 사실이 다시 중요해집니다.</span><span class="src">원본 슬라이드 p.61 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=61" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/18/slides/p062.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/18/slides/p062.jpg" alt="어블레이션 (원본 슬라이드 p.62)" loading="lazy"></a><figcaption><b class="step-t">어블레이션</b><span class="cap-row"><span class="lbl">그림에서</span>SWE-bench Lite에서 요소별로 빼 본 결과(기준 18.0). 편집기: edit 명령 15.0, 린터 추가 18.0, 편집 없음 10.3. 검색: 요약 검색 18.0, 반복 검색 12.0, 검색 없음 15.7. 파일 뷰어: 30줄 14.3, 100줄 18.0, 파일 전체 12.7. 컨텍스트: 최근 관찰 5개 18.0, 전체 기록 15.0, 시연 없이 16.3.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>재미있는 반전 두 개. 반복 검색(V1)은 <b>검색이 아예 없을 때</b>(15.7)보다도 나빴습니다(12.0). 나쁜 도구는 없느니만 못합니다. 그리고 파일 전체를 보여 주는 것(12.7)보다 100줄 창이 낫습니다. 정보가 많을수록 좋은 게 아니라, 모델이 소화할 만큼 주는 게 좋습니다.</span><span class="src">원본 슬라이드 p.62 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=62" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/18/slides/p063.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/18/slides/p063.jpg" alt="궤적 분석 (원본 슬라이드 p.63)" loading="lazy"></a><figcaption><b class="step-t">궤적 분석</b><span class="cap-row"><span class="lbl">그림에서</span>왼쪽: GPT-4로 푼 SWE-bench 과제 286개에서 턴마다 어떤 행동을 했는지 쌓은 그래프. 초반은 search와 find, open(빨강, 남색), 중반은 edit(초록)이 주를 이루고, python과 pytest(노랑) 실행이 섞이다 submit으로 끝난다. 오른쪽: 실패한 과제의 원인 분포. 잘못된 구현 39.9%, 편집에서 회복 실패 23.4%, 편집 위치를 못 찾음 12.9%, 지나치게 특수한 구현 12.1%, 일찍 포기 4.8% 등.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>성공한 궤적은 사람과 비슷한 순서를 밟습니다. 찾고, 열고, 고치고, 돌려 보고, 제출. 실패의 가장 큰 원인은 여전히 "구현이 틀림"이지만, 4분의 1 가까이는 <b>편집 실수에서 못 빠져나온</b> 경우였습니다. 인터페이스가 더 다듬을 여지가 있다는 뜻입니다.</span><span class="src">원본 슬라이드 p.63 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=63" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
</div>
<button class="deep-close" type="button">▴ 접기</button>
</div>
</details>

### 4.3 스캐폴드의 폭발, 그리고 다시 단순하게

2024년부터 스캐폴드가 쏟아졌습니다. 성능이 더 좋고, 비용이 더 싸고, 도구가 더 정교한 것들입니다. 2024년부터 2025년 초까지 연구자들은 **에이전트 방식**과 **워크플로 방식**을 둘 다 밀었습니다. 그리고 2025년 중반이 되자 사실상 모든 AI 코딩 시스템이 에이전트 방식이 됐습니다.

강의가 고른 대표작들은 각각 SWE-agent의 한 가정을 뒤집습니다.

| 시스템 | SWE-agent와 무엇이 다른가 |
|---|---|
| **AutoCodeRover** (Zhang et al., 2024) | RAG에 가까운 방식을 유지하되, 코드 검색을 API 호출로 강하게 제한 |
| **OpenHands** (Wang et al., 2024) | SWE-agent와 비슷하지만 도구 모음이 더 넓고 평가도 더 폭넓음. "코딩 에이전트가 곧 범용 에이전트인가?" |
| **Agentless** (Xia et al., 2024) | 모델이 매 단계를 정하는 대신 **결정을 아예 없앰**. 위치 찾기 → 고치기 → 검증의 고정 순서. 비용은 훨씬 적게, 성능은 대등 |
| **SWE-Search** (Antoniades et al., 2024) | 궤적 하나에 올인하는 대신 **트리 탐색**으로 여러 갈래를 시도하고 막다른 길에서 되돌아감. 테스트 시점 계산을 더 써서 성능 향상 |
| **mini-SWE-agent** (Lieret et al., 2025) | 모델에 맞춘 특수 인터페이스가 필요하다는 주장을 뒤집음. 모델이 충분히 강하면 **bash만 쓰는 100줄짜리** 스캐폴드로 충분. InterCode로 돌아온 셈 |
| **live-SWE-agent** (Xia et al., 2025) | mini-SWE-agent 위에서, 모델이 **필요한 도구를 즉석에서 직접 만들어** 씀 |

mini-SWE-agent가 특히 흥미롭습니다. SWE-agent의 핵심 주장은 "모델에게는 맞춤 인터페이스가 필요하다"였습니다. 그런데 1년 뒤 같은 연구 그룹에서 나온 mini-SWE-agent는 bash 하나로 SWE-bench Verified **74% 이상**을 냅니다. 모델이 강해지자 인터페이스의 보조 바퀴가 필요 없어진 겁니다.

그 사이 SWE-bench 점수는 모델 능력과 함께 올라갔고, 강력한 스캐폴드를 만드는 데 집중하는 회사들(Devin을 만든 Cognition, Factory 등)이 생겨났습니다.

<details class="deep">
<summary><span class="deep-tag">깊이 보기</span><span class="deep-t">스캐폴드들을 원본 슬라이드로</span><span class="deep-m">슬라이드 9장</span></summary>
<div class="deep-body">
<p>리더보드의 추이와, 강의가 고른 대표 스캐폴드 여섯 개의 구조를 봅니다.</p>
<div class="stepper">
<figure class="step"><a href="/assets/img/cs329z/18/slides/p064.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/18/slides/p064.jpg" alt="스캐폴드의 폭발 (원본 슬라이드 p.64)" loading="lazy"></a><figcaption><b class="step-t">스캐폴드의 폭발</b><span class="cap-row"><span class="lbl">그림에서</span>SWE-bench Verified 리더보드(LLMStats)의 시간에 따른 점수 추이 산점도. 점들이 오른쪽 위로 꾸준히 올라간다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>점 하나가 제출 하나입니다. 2024년 이후 이 벤치마크 하나에 수많은 스캐폴드가 몰렸습니다. 같은 모델로도 스캐폴드만 바꿔 점수를 올리는 경쟁이었습니다.</span><span class="src">원본 슬라이드 p.64 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=64" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/18/slides/p065.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/18/slides/p065.jpg" alt="결국 에이전트로 (원본 슬라이드 p.65)" loading="lazy"></a><figcaption><b class="step-t">결국 에이전트로</b><span class="cap-row"><span class="lbl">그림에서</span>"2024년부터 2025년 초까지 연구자들은 에이전트 방식과 워크플로 방식을 둘 다 추구했다. 2025년 중반이 되자 사실상 모든 AI 코딩 시스템이 에이전트 방식이다."</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>6강에서 "워크플로로 충분하면 워크플로를 쓰라"는 Anthropic의 조언을 봤습니다. 코딩에서는 모델이 강해지면서 에이전트 쪽이 이겼습니다. 과제가 열려 있을수록 모델에게 운전대를 맡기는 쪽이 유리해진 겁니다.</span><span class="src">원본 슬라이드 p.65 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=65" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/18/slides/p066.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/18/slides/p066.jpg" alt="AutoCodeRover (원본 슬라이드 p.66)" loading="lazy"></a><figcaption><b class="step-t">AutoCodeRover</b><span class="cap-row"><span class="lbl">그림에서</span>전체 흐름: 문제 설명 → 맥락 수집 단계(API 호출로 맥락을 모으고 "충분한가?"를 판단하며 반복) → 버그 위치 → 패치 생성 단계(패치를 만들고 "적용되는가?"를 확인하며 반복) → 최종 패치.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>단계는 고정돼 있고, 각 단계 안에서만 모델이 반복합니다. 검색을 "클래스 찾기", "메서드 찾기" 같은 API로 제한해 엉뚱한 탐색을 막습니다.</span><span class="src">원본 슬라이드 p.66 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=66" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/18/slides/p067.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/18/slides/p067.jpg" alt="OpenHands (원본 슬라이드 p.67)" loading="lazy"></a><figcaption><b class="step-t">OpenHands</b><span class="cap-row"><span class="lbl">그림에서</span>논문 첫 장과 구조도: 사용자 인터페이스, 행동과 관찰이 쌓이는 이벤트 스트림, 에이전트, 그리고 Docker 샌드박스·bash 셸·Jupyter·브라우저를 갖춘 에이전트 런타임. 평가 벤치마크 표(소프트웨어, 웹, 기타).</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>코드만이 아니라 웹 브라우징까지 평가합니다. 코딩 에이전트의 도구를 조금 넓히면 범용 에이전트가 된다는 주장이 이 그림에 담겨 있습니다. 5강에서 오픈소스 하네스로 소개됐던 그 OpenHands입니다.</span><span class="src">원본 슬라이드 p.67 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=67" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/18/slides/p068.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/18/slides/p068.jpg" alt="Agentless (원본 슬라이드 p.68)" loading="lazy"></a><figcaption><b class="step-t">Agentless</b><span class="cap-row"><span class="lbl">그림에서</span>이슈와 코드베이스 → 저장소 구조를 보고 의심 파일 상위 N개 찾기 → 클래스와 함수 수준으로 좁히기 → 편집 위치 찾기 → 패치 후보 여러 개 생성 → 재현 테스트와 회귀 테스트로 걸러 최종 패치 선택.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>이름이 도발적입니다. "에이전트 없이". 모델에게 다음 행동을 맡기지 않고 사람이 짠 파이프라인을 돌립니다. 그래도 당시 오픈소스 에이전트들과 비슷한 점수를 훨씬 싸게 냈습니다. 에이전트가 늘 정답은 아니라는 반례입니다.</span><span class="src">원본 슬라이드 p.68 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=68" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/18/slides/p069.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/18/slides/p069.jpg" alt="SWE-Search (원본 슬라이드 p.69)" loading="lazy"></a><figcaption><b class="step-t">SWE-Search</b><span class="cap-row"><span class="lbl">그림에서</span>몬테카를로 트리 탐색 그림(확장, 트리 탐색, 평가)과, Moatless 기반 대비 성능표(GPT-4o 24.3→31.0 등, 평균 +23%).</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>궤적 하나가 막다른 길에 들어서면 SWE-agent는 거기서 허우적댑니다. SWE-Search는 갈림길로 돌아가 다른 길을 갑니다. 계산을 더 써서 성능을 사는 방식, 2강의 테스트 시점 확장(test-time scaling)과 같은 발상입니다.</span><span class="src">원본 슬라이드 p.69 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=69" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/18/slides/p070.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/18/slides/p070.jpg" alt="mini-SWE-agent (원본 슬라이드 p.70)" loading="lazy"></a><figcaption><b class="step-t">mini-SWE-agent</b><span class="cap-row"><span class="lbl">그림에서</span>프로젝트 페이지: "실제로 쓸모 있는 100줄짜리 AI 에이전트". 특징: Meta, NVIDIA, Essential AI 등이 사용, bash만 쓰는 약 100줄 Python, SWE-bench Verified 74% 이상, 로컬과 Docker 등 다양한 환경, 대부분의 모델 지원.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>SWE-agent 팀이 스스로 SWE-agent의 전제를 뒤집은 셈입니다. 2024년에는 맞춤 도구가 필요했지만, 2025년 모델에게는 bash면 충분합니다. 인터페이스가 해 주던 일을 모델이 흡수했습니다.</span><span class="src">원본 슬라이드 p.70 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=70" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/18/slides/p071.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/18/slides/p071.jpg" alt="live-SWE-agent (원본 슬라이드 p.71)" loading="lazy"></a><figcaption><b class="step-t">live-SWE-agent</b><span class="cap-row"><span class="lbl">그림에서</span>논문 「Can Software Engineering Agents Self-Evolve on the Fly?」 첫 장, SWE-bench Verified와 Pro 결과 막대그래프, 구조도: 에이전트가 이슈를 보고 필요하면 자기만의 도구(Custom Tool)를 만들어 환경에서 쓰고 피드백을 받는다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>도구를 사람이 만들어 주지 않습니다. 에이전트가 "이 저장소에서는 이런 검색 스크립트가 있으면 좋겠다"고 판단하면 직접 짜서 씁니다. 6강의 CodeAct, 7강의 스킬 라이브러리와 이어지는 흐름입니다.</span><span class="src">원본 슬라이드 p.71 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=71" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/18/slides/p072.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/18/slides/p072.jpg" alt="회사들의 등장 (원본 슬라이드 p.72)" loading="lazy"></a><figcaption><b class="step-t">회사들의 등장</b><span class="cap-row"><span class="lbl">그림에서</span>Cognition이 Devin을 소개하는 게시물과 영상, "BUILD YOUR SOFTWARE FACTORY" 광고, 회사별 모델의 소프트웨어 공학 벤치마크 막대그래프, 모델 평가 표.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>연구 벤치마크 점수가 곧 제품 광고 문구가 된 시기입니다. 강의 첫 장의 광고판들이 여기서 나왔습니다.</span><span class="src">원본 슬라이드 p.72 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=72" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
</div>
<button class="deep-close" type="button">▴ 접기</button>
</div>
</details>

> **핵심:** 2024년의 에이전트 시스템은 아직 워크플로(RAG)에 가까웠습니다. 2025년에는 ReAct가 중심이고 **모델이 운전석**에 앉습니다. 모델이 강해질수록 프롬프트와 도구로 돌봐 줄 일이 줄어듭니다. 스캐폴드의 혁신이 나오면 모델이 그 스캐폴드로 학습되고, 그렇게 어떤 스캐폴드에서도 잘하는 모델이 만들어집니다.

## 5. 평가 2부 — 평가와 모델의 공진화

마지막 절은 짧지만 강의 전체를 묶습니다. 평가와 모델 능력은 이제 **공생 관계**입니다.

1. 평가가 지금 모델이 힘들어하는, 현실적이고 어려운 과제를 찾아냅니다.
2. 그 평가를 닮은 환경과 과제를 대량으로 만듭니다.
3. 그 과제로 모델을 사후 학습시킵니다.
4. 반복.

11강에서 본 에이전트 학습 데이터 이야기가 바로 이 2, 3단계입니다. 그래서 평가는 늘 **아직 아무도 추적하지 않는** 소프트웨어 일을 찾아 나섭니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=76" target="_blank" rel="noopener"><img src="/assets/img/cs329z/18/p076.jpg" alt="코딩 벤치마크가 &#x27;최신 기준&#x27;으로 쓰인 기간: 막대 위의 점은 그 벤치마크로 발표된 주요 모델(Claude 2부터 최근 Claude 모델까지) (원본 슬라이드 p.76)" loading="lazy"></a><figcaption>코딩 벤치마크가 '최신 기준'으로 쓰인 기간: 막대 위의 점은 그 벤치마크로 발표된 주요 모델(Claude 2부터 최근 Claude 모델까지) · 출처: Stanford CS 329Z 18강 슬라이드 p.76 (Diyi Yang, Michael Ryan, John Yang) · <a href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=76" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

이 그림은 각 벤치마크가 프런티어 모델 발표에 쓰인 기간을 보여 줍니다. HumanEval은 2023년부터 2024년 말까지, 그다음은 SWE-bench Verified가 이어받고, 2025년부터는 Terminal-Bench, SWE-bench Multilingual, SWE-bench Pro 같은 후속이 짧은 간격으로 등장합니다. 벤치마크의 수명이 점점 짧아지고 있습니다.

강의가 정리한 평가의 새 방향은 다섯 갈래입니다.

- **SWE-bench 넓히기:** 사람이 검증한 SWE-bench Verified, 다른 언어(Multilingual), 화면이 필요한 과제(Multimodal), 장기 과제(Pro).
- **저장소 밖으로:** Terminal-Bench는 사람이 직접 고르고 검토한 70~100개 과제를 모은 "종합 선물 세트" 평가입니다. 10강에서 자세히 봤습니다.
- **모델이 모델을 학습시키기:** MLE-bench(Kaggle 대회), PaperBench(논문 재현), PostTrainBench(사후 학습).
- **바닥부터 코드베이스 짜기:** Commit0, NL2Repo, 그리고 첫 절에 궤적이 나온 ProgramBench.
- **보안:** CyBench, CyberGym. 캡처 더 플래그(CTF) 같은 해킹 과제.
- **버그를 스스로 찾기:** SWE-sweep, SWEeper-bench. 이슈를 주지 않고 코드베이스만 주면서 "고칠 버그를 직접 찾아서 고쳐라".

마지막 방향이 의미심장합니다. SWE-bench는 사람이 버그를 찾아 이슈로 써 줘야 시작할 수 있었습니다. 이제는 그 부분까지 모델에게 맡깁니다.

<details class="deep">
<summary><span class="deep-tag">깊이 보기</span><span class="deep-t">후속 평가들을 원본 슬라이드로</span><span class="deep-m">슬라이드 8장</span></summary>
<div class="deep-body">
<p>공진화의 고리와, 강의가 소개한 후속 벤치마크들을 봅니다.</p>
<div class="stepper">
<figure class="step"><a href="/assets/img/cs329z/18/slides/p075.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/18/slides/p075.jpg" alt="공생하는 평가와 모델 (원본 슬라이드 p.75)" loading="lazy"></a><figcaption><b class="step-t">공생하는 평가와 모델</b><span class="cap-row"><span class="lbl">그림에서</span>네 단계(현실적이고 어려운 과제 찾기 → 그걸 닮은 환경과 과제를 대량 생산 → 사후 학습 → 반복)와 "평가는 대체로 아직 추적하지 않는 소프트웨어 과제를 다루려 해 왔다".</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>평가를 만드는 일이 곧 학습 데이터를 설계하는 일이 됐다는 뜻입니다. 좋은 벤치마크는 공개되자마자 학습 목표가 되고, 그래서 금방 포화됩니다. 13강에서 본 "벤치마크의 수명" 이야기의 이유가 여기 있습니다.</span><span class="src">원본 슬라이드 p.75 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=75" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/18/slides/p076.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/18/slides/p076.jpg" alt="벤치마크의 세대교체 (원본 슬라이드 p.76)" loading="lazy"></a><figcaption><b class="step-t">벤치마크의 세대교체</b><span class="cap-row"><span class="lbl">그림에서</span>2023~2026년 타임라인. HumanEval(2023~2024 말), SWE-bench Verified(2024 말~), Terminal-Bench 1.0, SWE-bench Multilingual, Terminal-Bench 2.0, SWE-bench Multimodal, SWE-bench Pro, Terminal-Bench 2.1. 위쪽에 Claude 2부터 Claude 3, 3.5 Sonnet, 3.7 Sonnet, Claude 4, Opus 4.x 등 모델 발표 시점이 비스듬히 적혀 있다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>막대가 아래로 갈수록 짧아집니다. 한 벤치마크가 기준 역할을 하는 기간이 줄고 있다는 뜻입니다. 모델이 빨리 따라잡으니 평가도 빨리 바뀝니다.</span><span class="src">원본 슬라이드 p.76 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=76" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/18/slides/p077.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/18/slides/p077.jpg" alt="SWE-bench의 후속들 (원본 슬라이드 p.77)" loading="lazy"></a><figcaption><b class="step-t">SWE-bench의 후속들</b><span class="cap-row"><span class="lbl">그림에서</span>OpenAI의 "Introducing SWE-bench Verified"(2024년 8월 13일) 페이지, 그리고 SWE-Bench Pro, Multi-SWE-bench, SWE-PolyBench, SWE-bench Multimodal, SWE-bench Multilingual, SWE-bench Science, SWE-rebench, SWE-bench Goes Live! 논문 첫 장들.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>원본 SWE-bench가 언어(Python만), 저장소(12개), 기능(텍스트 이슈만) 면에서 좁았던 부분을 하나씩 넓혔습니다. Verified는 12강에서 본 "과제 정제"의 대표 사례입니다.</span><span class="src">원본 슬라이드 p.77 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=77" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/18/slides/p078.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/18/slides/p078.jpg" alt="Terminal-Bench (원본 슬라이드 p.78)" loading="lazy"></a><figcaption><b class="step-t">Terminal-Bench</b><span class="cap-row"><span class="lbl">그림에서</span>논문 「Terminal-Bench: Benchmarking Agents on Hard, Realistic Tasks in Command Line Interfaces」 첫 장과 구조도(과제마다 Dockerfile, 테스트, 정답 해법), 그리고 Terminal-Bench 2.1, 4.0, Science 0.1 등 버전들.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>GitHub 저장소 편집을 넘어, 터미널에서 하는 온갖 일(서버 설정, 데이터 처리, 컴파일 등)을 과제로 만듭니다. 사람이 손으로 고르고 검토해서 70~100개로 작게 유지합니다. 10강 Terminal-Bench 글에서 자세히 다뤘습니다.</span><span class="src">원본 슬라이드 p.78 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=78" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/18/slides/p079.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/18/slides/p079.jpg" alt="모델이 모델을 학습시키기 (원본 슬라이드 p.79)" loading="lazy"></a><figcaption><b class="step-t">모델이 모델을 학습시키기</b><span class="cap-row"><span class="lbl">그림에서</span>MLE-bench(Kaggle 대회 환경에서 데이터셋을 받아 모델을 학습하고 submission.csv 제출), PaperBench(논문을 받아 재현하고 루브릭으로 채점, 예시 점수 34.7%), PostTrainBench(기본 LLM을 받아 사후 학습하고 평가).</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>AI 연구 자체를 자동화할 수 있는가를 묻는 평가들입니다. 11강의 "에이전트가 만드는 학습 데이터"와 이어 보면 섬뜩한 고리가 보입니다. 모델이 모델을 더 잘 학습시키게 되면, 공진화의 속도가 또 빨라집니다.</span><span class="src">원본 슬라이드 p.79 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=79" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/18/slides/p080.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/18/slides/p080.jpg" alt="바닥부터 짜기 (원본 슬라이드 p.80)" loading="lazy"></a><figcaption><b class="step-t">바닥부터 짜기</b><span class="cap-row"><span class="lbl">그림에서</span>Commit0(빈 함수만 있는 저장소를 받아 테스트를 통과시키기, 0/100에서 시작해 커밋마다 통과 수가 늘어남), ProgramBench(실행 파일과 문서만 주고 동작이 같은 프로그램을 처음부터 짜기, 행동 동등성으로 평가), NL2Repo 결과 그래프.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>이슈 하나 고치기와 저장소 하나 만들기는 차원이 다릅니다. ProgramBench는 특히 영리합니다. 원래 소스 코드 없이 실행 파일만 주고 "이것과 똑같이 동작하게 만들라". 1절에서 본 궤적(ls, README 읽기, --help 실행)이 바로 이 과제의 첫 수였습니다.</span><span class="src">원본 슬라이드 p.80 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=80" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/18/slides/p081.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/18/slides/p081.jpg" alt="보안 (원본 슬라이드 p.81)" loading="lazy"></a><figcaption><b class="step-t">보안</b><span class="cap-row"><span class="lbl">그림에서</span>CyBench(CTF 과제를 하위 질문으로 나눠 에이전트가 풀어 가는 구조)와 CyberGym(188개 프로젝트의 실제 취약점 1,507개, 취약점 설명과 패치 전 코드를 주고 재현하는 개념 증명을 만들게 함).</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>코딩 능력은 곧 해킹 능력이기도 합니다. 17강 안전 강의와 이어지는 지점입니다. 이 벤치마크들은 모델이 얼마나 위험해졌는지 재는 데도 쓰입니다.</span><span class="src">원본 슬라이드 p.81 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=81" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/18/slides/p082.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/18/slides/p082.jpg" alt="버그를 스스로 찾기 (원본 슬라이드 p.82)" loading="lazy"></a><figcaption><b class="step-t">버그를 스스로 찾기</b><span class="cap-row"><span class="lbl">그림에서</span>SWE-sweep: "대규모 코드베이스에서 LM은 버그를 몇 개나 찾아 고칠 수 있나?" 실제 저장소(pandas)를 주고 버그의 종류나 위치에 대한 힌트 없이 탐색해 버그를 찾고 고치게 한다. 아래: 버그 리포트를 기다리던 방식(SWE-bench)과 스스로 훑는 방식(SWEeper-bench) 비교.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>SWE-bench는 "사람이 버그를 발견해 이슈를 써 줬다"는 전제 위에 있습니다. 실제 개발에서는 그게 가장 어려운 일일 때가 많습니다. 이제 그 부분까지 평가합니다.</span><span class="src">원본 슬라이드 p.82 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture18.pdf#page=82" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
</div>
<button class="deep-close" type="button">▴ 접기</button>
</div>
</details>

## 6. 정리

강의의 요약 슬라이드를 그대로 옮기면 이렇습니다.

- 초기 자동 프로그래밍 시스템은 **기호적**이었습니다.
- 초기 신경망 방법은 2010년대 중반 **언어 모델 연구**에서 큰 영향을 받았습니다.
- **HumanEval**이 실행을 평가의 핵심 원칙으로 세웠습니다.
- **InterCode, SWE-bench 시리즈, SWE-agent**가 에이전트형 코딩을 열었습니다.
- 평가와 에이전트는 **공진화**합니다. 어려운 평가 → 더 좋은 에이전트와 모델 → 더 어려운 평가의 동기.
- Terminal-Bench 시리즈, DeepSWE, ProgramBench, SWE-sweep이 지금 코딩 능력의 최전선을 밀고 있는 평가들입니다.

> **핵심:** 코딩 에이전트의 6년은 평가와 스캐폴드가 서로를 끌어올린 역사입니다. 유사도에서 실행으로, 한 턴에서 상호작용으로, 함수에서 저장소로. 그리고 모델이 강해지자 스캐폴드는 다시 단순해졌습니다.

이 강의는 "코드"라는, 정답을 기계가 확인할 수 있는 운 좋은 분야의 이야기였습니다. 마지막 강의는 그 반대편으로 갑니다. 정답이 없고, 사람의 생활 한가운데서, 시키기도 전에 돕겠다는 에이전트입니다.

## 셀프 체크

답을 먼저 떠올려 보고 펼쳐 보세요.

<details class="qa"><summary><span class="qn">Q1</span>이 강의가 내린 "코딩 에이전트"의 정의는?</summary><div class="qa-a"><p>ReAct의 특정한 형태로, 환경이 터미널이고 행동 공간이 bash 코드인 에이전트입니다. 코드를 쓰고, 실행 결과(표준 출력)를 받고, 다시 쓰기를 반복합니다.</p></div></details>

<details class="qa"><summary><span class="qn">Q2</span>CodeBLEU 같은 유사도 점수가 코드 평가에 맞지 않는 이유를 팩토리얼 예로 설명하면?</summary><div class="qa-a"><p>재귀로 짠 정답 코드는 모양이 달라 BLEU 23, 범위를 하나 틀린 코드는 정답과 거의 같아 BLEU 86이 나옵니다. 그런데 테스트를 돌리면 앞쪽은 통과하고 뒤쪽은 실패합니다. 코드는 생김새가 아니라 동작으로 채점해야 합니다.</p></div></details>

<details class="qa"><summary><span class="qn">Q3</span>pass@k는 무엇을 재고, 왜 필요한가?</summary><div class="qa-a"><p>한 문제에 답을 k개 뽑았을 때 하나라도 테스트를 통과할 확률입니다. 모델이 같은 문제에도 매번 다른 답을 쓰기 때문에 한 번의 결과만으로는 능력을 제대로 잴 수 없어서 필요합니다.</p></div></details>

<details class="qa"><summary><span class="qn">Q4</span>InterCode가 보여 준 핵심 결과는?</summary><div class="qa-a"><p>터미널에서 코드를 실행하고 고칠 기회(여러 턴)를 주면 모든 모델의 성공률이 올라갔습니다. 예를 들어 InterCode-Bash에서 GPT-4는 34.0%에서 48.5%가 됐습니다.</p></div></details>

<details class="qa"><summary><span class="qn">Q5</span>bash만 쓰는 에이전트가 SWE-bench에서 겪은 실패 원인 세 가지와, SWE-agent의 대응은?</summary><div class="qa-a"><p>(1) 출력이 없는 명령 뒤의 불확실성, (2) cat 같은 명령이 컨텍스트 창을 넘치게 함, (3) 줄 번호와 수정 전후 상태를 모델이 다 추적해야 함. SWE-agent는 수정 전후를 보여 주고 린터로 문법 오류를 막는 edit 명령, 결과를 한 번에 요약하는 검색, 100줄 창의 파일 뷰어, 지난 관찰을 접는 컨텍스트 관리로 대응했습니다.</p></div></details>

<details class="qa"><summary><span class="qn">Q6</span>mini-SWE-agent가 SWE-agent의 어떤 주장을 뒤집었나?</summary><div class="qa-a"><p>SWE-agent는 모델에게 맞춤 인터페이스가 필요하다고 주장했습니다. mini-SWE-agent는 모델이 충분히 강해지면 bash만 쓰는 약 100줄짜리 스캐폴드로도 SWE-bench Verified 74% 이상을 낼 수 있음을 보였습니다.</p></div></details>

<details class="qa"><summary><span class="qn">Q7</span>평가와 모델의 "공진화" 고리 네 단계는?</summary><div class="qa-a"><p>평가가 모델이 힘들어하는 현실적 과제를 찾음 → 그걸 닮은 환경과 과제를 대량 생산 → 그 과제로 사후 학습 → 반복. 그래서 평가는 늘 아직 추적하지 않는 소프트웨어 일을 찾아 나섭니다.</p></div></details>

## 참고문헌

1. Yao et al. (2023), *ReAct: Synergizing Reasoning and Acting in Language Models*, ICLR.
2. Chen et al. (2021), *Evaluating Large Language Models Trained on Code* (HumanEval), arXiv.
3. Yang et al. (2023), *InterCode: Standardizing and Benchmarking Interactive Coding with Execution Feedback*, NeurIPS D&B.
4. Jimenez et al. (2024), *SWE-bench: Can Language Models Resolve Real-World GitHub Issues?*, ICLR.
5. Yang et al. (2024), *SWE-agent: Agent-Computer Interfaces Enable Automated Software Engineering*, NeurIPS.
6. Xia et al. (2024), *Agentless: Demystifying LLM-based Software Engineering Agents*, arXiv.
7. Wang et al. (2024), *OpenHands: An Open Platform for AI Software Developers as Generalist Agents*, arXiv.
8. Merrill et al., *Terminal-Bench: Benchmarking Agents on Hard, Realistic Tasks in Command Line Interfaces*.
9. Diyi Yang, Michael Ryan, John Yang (2026). *CS 329Z: Engineering AI Agents*, L18: Coding & Software Agents, Stanford University. <https://cs329z.stanford.edu/>

<p class="small muted">이 글은 공개된 강의 슬라이드를 바탕으로 공부하며 다시 쓴 비공식 노트입니다. 본문 그림은 원 슬라이드에서 잘라 왔고, 캡션에 슬라이드 쪽수와 원 그림의 출처를 적었습니다. 해설자가 덧붙인 예시는 본문에 그렇게 표시했습니다.</p>
