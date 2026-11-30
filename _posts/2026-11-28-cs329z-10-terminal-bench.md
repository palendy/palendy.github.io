---
title: "Terminal-Bench와 Harbor — 평가가 명세가 되는 시대"
subtitle: "CS 329Z 10강 · 연역에서 귀납으로 가는 소프트웨어, 그리고 좋은 과제를 만드는 법"
date: 2026-11-28 00:20:00 +0900
categories: [lectures, agent-evaluation]
tags: [Terminal-Bench, Harbor, Benchmark, Reward Hacking, Evals]
summary: "소프트웨어 개발이 규칙을 직접 짜는 방식(연역)에서 데이터와 평가로 만드는 방식(귀납)으로 옮겨 간다는 주장, 그래서 평가가 명세 역할을 한다는 관점, 그리고 Terminal-Bench 과제를 잘 만드는 법과 벤치마크를 운영하는 법을 따라갑니다."
series: "Stanford CS 329Z 에이전트 엔지니어링"
lecture_no: 10
lecture_date: "2026-10-26 (월)"
part: "5부 · 최적화"
deck: true
---

<aside class="source-box"><p class="source-h">이 글은</p><p>Stanford CS 329Z 10강을 공부하며 한국어로 정리한 비공식 노트입니다. 원본 슬라이드와 영상은 아래에 그대로 띄워 두었고, 이 글은 그 내용을 풀어 쓴 해설입니다. 본문 그림은 원본 슬라이드에서 그림 부분만 잘라 온 것으로, 캡션에 쪽수와 출처를 적었습니다.</p><table><tr><th>강의</th><td>Stanford <a href="https://cs329z.stanford.edu/" rel="noopener">CS 329Z: Engineering AI Agents</a> (2026 가을) · Diyi Yang, Michael Ryan, John Yang</td></tr><tr><th>회차</th><td>10강 · Guest Lecture: Terminal-Bench · 2026-10-26 (월) · 6주차 · 연사 Alex Shaw, Ryan Marten (Laude Institute)</td></tr><tr><th>원본 슬라이드</th><td><a href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf" rel="noopener">PDF 열기</a></td></tr><tr><th>강의 영상</th><td><a href="https://youtu.be/7GW-9ug2nvw" rel="noopener">YouTube에서 보기</a></td></tr></table></aside>

<div class="tldr" markdown="1">
TL;DR

- 연사들은 디지털 기술 개발이 사람이 규칙을 쓰는 **연역적** 방식에서 예시와 평가로 만드는 **귀납적** 방식으로 옮겨 가고 있다고 봅니다. 모델은 데이터에서 학습되고, 에이전트는 평가로 개발되고, 소프트웨어는 에이전트가 생성합니다.
- 그러면 무엇이 맞는지를 정하는 기준이 **코드에서 평가로** 바뀌고, 명세를 쓰던 자리에 평가를 쓰는 사람이 들어갑니다.
- Terminal-Bench 과제는 지시문, 환경, 정답 풀이, 테스트로 된 폴더 하나입니다. 좋은 과제는 지시문과 검증기가 일대일로 맞고, 보상 해킹을 막도록 검증 환경을 따로 두고, 현실적입니다.
- **과제도 버그가 있는 소프트웨어**입니다. 품질 검사, 지속적인 수정, 버전 관리가 필요합니다.
</div>

## 원본 슬라이드와 영상

Stanford가 공개한 원본 슬라이드와 영상입니다. 초청 강연(Alex Shaw, Ryan Marten)이라 슬라이드 구성이 다른 강의와 다릅니다.

<div class="orig-block"><div class="orig-pdf-wrap"><iframe class="orig-pdf" data-src="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#view=FitH" title="CS 329Z 10강 원본 슬라이드"></iframe><button class="orig-load" type="button">원본 슬라이드 펼치기<small>PDF 5MB · Stanford 서버에서 불러옵니다</small></button></div><p class="orig-cap">원본 슬라이드 · Stanford CS 329Z · <a href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf" rel="noopener">새 탭에서 열기</a></p></div>

<div class="orig-block"><div class="orig-video"><iframe src="https://www.youtube-nocookie.com/embed/7GW-9ug2nvw" loading="lazy" title="CS 329Z 10강 영상" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen></iframe></div><p class="orig-cap">강의 영상 · <a href="https://youtu.be/7GW-9ug2nvw" rel="noopener">YouTube에서 보기</a></p></div>

## 1. 소프트웨어는 연역에서 귀납으로

Terminal-Bench를 만든 Alex Shaw와 Ryan Marten의 강연은 벤치마크가 아니라 **역사**로 시작합니다.

| 시기 | 프로그래머가 쓰던 것 | 예 |
|---|---|---|
| 1940년대 | CPU에 직접 넣는 숫자 명령 | `48 83 C0 05` |
| 1950년대 초 | 어셈블리 | `add rax, 5` |
| 1950년대 말 | 고급 언어 | `x += 5` |

당시 사람들의 말이 재미있습니다. John Backus — FORTRAN을 만든 사람 — 는 1950년대 프로그래머들이 스스로를 보통 사람은 알 수 없는 **비밀을 지키는 사제**처럼 여겼다고 회고했습니다. IBM의 1954년 FORTRAN 예비 보고서는 "FORTRAN이 코딩과 디버깅을 **사실상 없앨 것**"이라고 썼습니다. 70년이 지난 지금 보면 웃음이 나오는 예측이지만, 요즘 AI 코딩 도구에 대해 나오는 말과 묘하게 닮았습니다. Tony Hoare는 1969년에 프로그래밍을 이렇게 정의했습니다. "프로그램의 모든 성질과 실행 결과를 원리적으로 프로그램 텍스트만 보고 **순수한 연역**으로 알아낼 수 있는 정밀 과학."

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=16" target="_blank" rel="noopener"><img src="/assets/img/cs329z/10/p016.jpg" alt="연역적 SWE 생명주기 vs. 귀납적 ML 생명주기 (원본 슬라이드 p.16)" loading="lazy"></a><figcaption>연역적 SWE 생명주기 vs. 귀납적 ML 생명주기 · 출처: Stanford CS 329Z 10강 슬라이드 p.16 (연사 Alex Shaw, Ryan Marten (Laude Institute)) · <a href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=16" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

연사들은 이 시대를 **연역적 기술 생산**이라고 부릅니다. 규칙과 입력을 넣으면 출력이 나옵니다. 사람이 규칙(코드)을 쓰고, 프로그램이 그 규칙을 새 입력에 적용합니다.

머신러닝은 이 방향을 **뒤집었습니다**. 입력과 출력을 주면 규칙이 나옵니다. 사람은 예시(데이터와 라벨)를 주고, 학습이 규칙(모델)을 추론합니다. 그리고 연사들의 주장은 여기서 한 걸음 더 나갑니다. 소프트웨어 → ML → LLM → 에이전트로 이어지는 흐름에서, **모든 디지털 기술 개발이 귀납적으로 바뀌고 있다**. 모델은 데이터에서 학습되고, 에이전트는 평가를 통해 개발되고, 소프트웨어는 에이전트가 생성합니다.

<details class="deep">
<summary><span class="deep-tag">깊이 보기</span><span class="deep-t">'귀납으로 간다'는 주장의 근거들</span><span class="deep-m">슬라이드 3장</span></summary>
<div class="deep-body">
<p>연사들이 이 주장을 펼치며 띄운 글과 그림 세 장입니다.</p>
<div class="stepper">
<figure class="step"><a href="/assets/img/cs329z/10/slides/p014.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/10/slides/p014.jpg" alt="The End of Theory 기사 화면 (원본 슬라이드 p.14)" loading="lazy"></a><figcaption><b class="step-t">"이론의 종말"</b><span class="cap-row"><span class="lbl">그림에서</span>Chris Anderson의 2008년 6월 기사 제목 "The End of Theory: The Data Deluge Makes the Scientific Method Obsolete(이론의 종말: 데이터 홍수가 과학적 방법을 쓸모없게 만든다)"입니다. 부제에는 통계학자 George Box의 "모든 모델은 틀렸다, 하지만 어떤 것은 쓸모 있다"가 인용되어 있습니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>이 기사는 "데이터가 충분히 많으면 왜 그런지 몰라도 무엇이 일어날지 맞힐 수 있다"는 도발적인 주장으로 유명합니다. 연사들이 이걸 띄운 이유는, 머신러닝이 바로 그 방식, 즉 <b>규칙을 이해하기보다 예시에서 배우는</b> 방식으로 일한다는 걸 보여 주려는 것입니다.</span><span class="src">원본 슬라이드 p.14 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=14" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/10/slides/p021.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/10/slides/p021.jpg" alt="Chollet의 글 (원본 슬라이드 p.21)" loading="lazy"></a><figcaption><b class="step-t">"에이전트 코딩은 머신러닝의 한 형태다"</b><span class="cap-row"><span class="lbl">그림에서</span>François Chollet의 글입니다. "에이전트 코딩은 머신러닝의 한 형태다. 생성된 코드는 블랙박스 산출물로 다루는 게 가장 좋다. 그 동작과 일반화는 다른 ML 모델처럼 경험적 평가로 관리해야 한다."</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>에이전트가 짠 코드 수천 줄을 사람이 한 줄씩 다 읽고 이해하기는 어렵습니다. 그렇다면 그 코드를 <b>학습된 모델 다루듯</b> 다루자는 것입니다. 안을 다 들여다보는 대신 시험(평가)을 잘 만들어서, 시험을 통과하는지로 판단한다. 이 강연 전체의 출발점이 이 문장입니다.</span><span class="src">원본 슬라이드 p.21 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=21" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/10/slides/p022.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/10/slides/p022.jpg" alt="연역적 개발 주기와 귀납적 개발 주기 (원본 슬라이드 p.22)" loading="lazy"></a><figcaption><b class="step-t">두 가지 개발 주기</b><span class="cap-row"><span class="lbl">그림에서</span>위 줄은 옛 소프트웨어 개발 주기(연역적): 명세 → 구현 → 테스트 → 배포. 아래 줄은 모델, 에이전트, 소프트웨어 개발 주기(귀납적): 목표 → 평가 → 실험 → 최적화, 그리고 평가로 되돌아가는 반복 화살표.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>위 줄은 한 번 쭉 지나가는 직선이고, 아래 줄은 <b>도는 고리</b>입니다. 그리고 아래 줄에서 "평가"가 두 번째 자리, 즉 구현보다 앞에 있습니다. 무엇이 성공인지를 먼저 정하고, 그다음 그걸 향해 실험하고 고칩니다. 9강의 최적화 루프와 같은 모양입니다.</span><span class="src">원본 슬라이드 p.22 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=22" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
</div>
<button class="deep-close" type="button">▴ 접기</button>
</div>
</details>

## 2. 평가가 명세가 된다

이 주장이 맞다면, 무엇이 "맞는" 소프트웨어인지 정하는 기준도 바뀝니다. 예전에는 규칙(코드)이 기준이었습니다. 이제는 출력을 판정하는 **평가**가 기준입니다. 그렇다면 명세를 쓰던 소프트웨어 엔지니어의 자리에는 누가 들어갈까요? 평가를 쓰는 사람은 누구일까요? 슬라이드는 이 칸을 **물음표**로 남겨 둡니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=25" target="_blank" rel="noopener"><img src="/assets/img/cs329z/10/p025.jpg" alt="규칙(정규식) 대신 LLM 호출로 바꾼 함수: 진실의 원천이 코드에서 평가로 (원본 슬라이드 p.25)" loading="lazy"></a><figcaption>규칙(정규식) 대신 LLM 호출로 바꾼 함수: 진실의 원천이 코드에서 평가로 · 출처: Stanford CS 329Z 10강 슬라이드 p.25 (연사 Alex Shaw, Ryan Marten (Laude Institute)) · <a href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=25" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

| | 전통 소프트웨어 | 에이전트 세계 |
|---|---|---|
| 기준 | 코드 | 평가 |
| 성질 | 결정적 | 확률적 |
| 방법 | 연역적 | 경험적 |
| 소프트웨어는 | 손으로 만든다 | 학습된다 |

이렇게 보면 에이전트의 학습 데이터와 시험 데이터가 어떤 모양이어야 하는지가 핵심 질문이 됩니다. **Harbor**는 이 관점에서 나온 도구입니다. 연사들은 목표를 이렇게 바꿨다고 말합니다. 벤치마크 **하나**(Terminal-Bench)를 만드는 데서, 누구나 **수백만 개의** 벤치마크를 만들 수 있게 돕는 쪽으로. 평가 중심 개발을 위한 도구로 에이전트를 이해하고 개선하자는 겁니다.

<details class="deep">
<summary><span class="deep-tag">깊이 보기</span><span class="deep-t">규칙이 기준일 때, 평가가 기준일 때</span><span class="deep-m">슬라이드 2장</span></summary>
<div class="deep-body">
<p>'코드가 기준'이 무슨 뜻인지 보여 주는 예와, Harbor가 내건 비교표입니다.</p>
<div class="stepper">
<figure class="step"><a href="/assets/img/cs329z/10/slides/p024.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/10/slides/p024.jpg" alt="전화번호를 정규식으로 뽑는 파이썬 코드 (원본 슬라이드 p.24)" loading="lazy"></a><figcaption><b class="step-t">규칙 그 자체인 코드</b><span class="cap-row"><span class="lbl">그림에서</span>파이썬 코드 두 함수입니다. extract_phone_number(text)는 정규식 \d{3}-\d{3}-\d{4}로 전화번호를 찾아 돌려주고, main()은 "My number is 555-123-4567"에서 번호를 뽑아 출력합니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>이런 코드에서는 <b>코드를 읽으면 동작을 안다</b>는 게 핵심입니다. 정규식만 봐도 어떤 형식의 번호를 찾고 어떤 걸 놓칠지 미리 말할 수 있습니다. 앞에서 인용한 "프로그램의 텍스트만으로 모든 성질을 연역할 수 있다"는 말이 이런 뜻입니다. 같은 일을 LLM에게 시키면, 프롬프트를 읽어서는 결과를 장담할 수 없고 여러 입력으로 <b>시험해 봐야</b> 압니다(해설용 대비).</span><span class="src">원본 슬라이드 p.24 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=24" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/10/slides/p040.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/10/slides/p040.jpg" alt="Harbor의 전통 소프트웨어와 에이전트 세계 비교 (원본 슬라이드 p.40)" loading="lazy"></a><figcaption><b class="step-t">Harbor가 내건 비교</b><span class="cap-row"><span class="lbl">그림에서</span>harbor: 평가 주도 개발을 위한 도구, 에이전트를 이해하고 개선하기. [예전] 전통 소프트웨어: 코드가 기준, 결정적, 연역적, 소프트웨어는 손으로 만든다. [지금] 에이전트 세계: 평가가 기준, 확률적, 경험적, 소프트웨어는 학습된다. 아래 harborframework.com.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>본문 표의 원본입니다. 이 표를 받아들이면 결론은 하나입니다. 평가를 만드는 일이 예전에 명세를 쓰던 일의 자리를 차지합니다. 그래서 연사들은 "하나의 벤치마크를 우리가 만드는" 데서 "수많은 벤치마크를 여러분이 만들 수 있게" 하는 도구(Harbor)로 옮겨 갔다고 말합니다(p.39).</span><span class="src">원본 슬라이드 p.40 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=40" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
</div>
<button class="deep-close" type="button">▴ 접기</button>
</div>
</details>

## 3. Terminal-Bench

출발점의 통찰은 이것입니다. **bash는 모든 도구를 아우르는 하나의 도구다.** 클라우드 인스턴스를 띄우는 `aws ec2 run-instances …` 같은 복잡한 작업도 결국 터미널에서 실행합니다. 그래서 터미널에서 할 수 있는 어렵고 현실적인 과제로 에이전트를 재면, 범용 능력을 잴 수 있습니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=36" target="_blank" rel="noopener"><img src="/assets/img/cs329z/10/p036.jpg" alt="Terminal-Bench 누적 실행 700만 회 이상 (원본 슬라이드 p.36)" loading="lazy"></a><figcaption>Terminal-Bench 누적 실행 700만 회 이상 · 출처: Stanford CS 329Z 10강 슬라이드 p.36 (연사 Alex Shaw, Ryan Marten (Laude Institute)) · <a href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=36" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

성장 속도가 인상적입니다. 2025년 1월 첫 커밋(Claude Code 공개는 2025년 2월) 이후, Terminal-Bench는 **64개 모델 카드**에 인용되었고, 기여자 171명, GitHub 참여자 1천여 명, Discord 회원 5천여 명, 벤치마크 실행 **700만 회** 이상으로 커졌습니다.

과제 하나를 보면 난이도가 짐작됩니다. 지시문은 이렇습니다. "/app/schematic.png에 있는 2D 도면이 나타내는 물체를 STEP 파일로 /app/out.step에 출력해 달라." CAD 엔지니어가 할 법한 일입니다. 환경은 Python 3.12 이미지에 도면을 넣은 Dockerfile이고, 테스트는 깐깐합니다. STEP 파일이 유효한지, 물체가 닫혀 있는지(watertight), 부피, 표면적, 주관성 모멘트, 볼록 껍질의 부피와 넓이, 위상, 평균 곡률이 맞는지를 **모두** 검사합니다.

<details class="deep">
<summary><span class="deep-tag">깊이 보기</span><span class="deep-t">도면을 STEP 파일로: 과제 하나 뜯어보기</span><span class="deep-m">슬라이드 1장</span></summary>
<div class="deep-body">
<p>본문에서 말한 CAD 과제의 지시문, 환경, 테스트를 원본으로 봅니다.</p>
<div class="stepper">
<figure class="step"><a href="/assets/img/cs329z/10/slides/p038.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/10/slides/p038.jpg" alt="CAD 과제의 지시문, Dockerfile, 테스트 목록 (원본 슬라이드 p.38)" loading="lazy"></a><figcaption><b class="step-t">지시문, 환경, 테스트</b><span class="cap-row"><span class="lbl">그림에서</span>INSTRUCTION.MD: "/app/schematic.png의 2D 도면이 나타내는 물체를 담은 STEP 파일을 /app/out.step에 출력해 달라." ENVIRONMENT/DOCKERFILE: FROM python:3.12-slim, COPY schematic.png /app/schematic.png. TEST/TEST_OUTPUTS.PY: valid_step_file, watertight, correct_volume, correct_surface_area, correct_principal_inertia, correct_convex_hull_volume, correct_convex_hull_area, correct_topology, correct_mean_curvature를 assert. 오른쪽에 치수가 적힌 기계 부품 도면과 초록색 3D 모델 그림이 있습니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>지시문은 한 문장, 환경은 두 줄인데 테스트는 아홉 개입니다. 테스트를 보면 "맞는 물체"를 어떻게 정의했는지 보입니다. 파일 형식이 맞는가, 구멍 없이 닫혀 있는가(watertight), 부피, 겉넓이, 관성, 볼록 껍질, 위상, 곡률까지. 한두 개만 봤다면 모양이 다른데 부피만 같은 물체가 통과할 수 있습니다. 여러 성질을 겹쳐 보는 것이 <b>속이기 어려운 검증기</b>를 만드는 방법입니다.</span><span class="src">원본 슬라이드 p.38 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=38" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
</div>
<button class="deep-close" type="button">▴ 접기</button>
</div>
</details>

## 4. 과제 하나의 구조

강연은 Anthropic의 "Demystifying evals for AI agents"에서 용어를 빌려 옵니다. 이 용어들은 13강 이후에도 계속 나오니 익혀 둘 만합니다.

| 용어 | 뜻 |
|---|---|
| Task(과제) | 입력과 성공 기준이 정해진 시험 하나 |
| Trial(시도) | 과제를 한 번 시도한 것 |
| Benchmark(평가 모음) | 특정 능력을 재는 과제 묶음 |
| Verifier(검증기, 채점기) | 에이전트의 수행을 채점하는 로직 |
| Trajectory(궤적, 트레이스) | 한 시도의 전체 기록 |
| Evaluation harness(평가 하네스) | 평가를 처음부터 끝까지 돌리는 인프라 |
| Agent harness(에이전트 하네스) | 모델이 에이전트로 행동하게 해 주는 시스템 |

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=43" target="_blank" rel="noopener"><img src="/assets/img/cs329z/10/p043.jpg" alt="Terminal-Bench 과제 폴더 구조: 지시문, 설정, 환경, 정답 풀이, 테스트 (원본 슬라이드 p.43)" loading="lazy"></a><figcaption>Terminal-Bench 과제 폴더 구조: 지시문, 설정, 환경, 정답 풀이, 테스트 · 출처: Stanford CS 329Z 10강 슬라이드 p.43 (연사 Alex Shaw, Ryan Marten (Laude Institute)) · <a href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=43" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

Terminal-Bench 과제는 **폴더 하나**입니다.

- `instruction.md`: 지시문
- `task.toml`: 설정
- `environment/Dockerfile`: 환경
- `solution/solve.sh`: 정답 풀이
- `tests/test.sh`: 테스트

특정 에이전트에 묶이지 않고, 정의하기 쉽고, 어디서나 돌릴 수 있고, 표현력이 높고, 과제끼리 독립적입니다.

### 4.1 좋은 과제 쓰기

좋은 과제는 두 질문에서 시작합니다. **무엇을 재려는가?** 그리고 **그것을 제대로 재고 있는가?** 슬라이드는 지시문과 검증기를 맞추고, 보상 해킹을 막고, 현실적이고 공정하고 흥미로운 과제를 만들라고 요약합니다.

<div class="slide-peek"><a class="peek-btn" href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=44" target="_blank" rel="noopener" data-src="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=44&amp;view=FitH"><span class="peek-ic">▸</span><span class="peek-lb">원본 슬라이드 p.44–49</span><span class="peek-t">좋은 과제 쓰기</span></a></div>

**지시문**은 완전히 명시하되, 최대한 간결하고 자연스럽게 씁니다. 슬라이드는 피드백 전후의 지시문을 나란히 보여 줍니다.

<details class="deep">
<summary><span class="deep-tag">깊이 보기</span><span class="deep-t">지시문과 환경, 피드백 전후</span><span class="deep-m">슬라이드 3장</span></summary>
<div class="deep-body">
<p>실제 과제 기여자가 받은 리뷰 피드백으로 지시문과 환경이 어떻게 바뀌었는지 봅니다.</p>
<div class="stepper">
<figure class="step"><a href="/assets/img/cs329z/10/slides/p045.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/10/slides/p045.jpg" alt="지시문의 세 원칙 (원본 슬라이드 p.45)" loading="lazy"></a><figcaption><b class="step-t">지시문의 세 원칙</b><span class="cap-row"><span class="lbl">그림에서</span>INSTRUCTIONS: [목표에 따라 다른 조건에서 측정하고 싶을 수 있다] 완전히 명시할 것, 최대한 간결할 것, 최대한 자연스러울 것.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>세 원칙은 서로 당깁니다. 완전히 명시하려면 길어지고, 간결하려면 빠뜨리기 쉽습니다. 기준은 "<b>테스트가 확인하는 것은 빠짐없이, 그 밖의 것은 없이</b>"입니다. 에이전트가 환경을 보고 스스로 알아낼 수 있는 정보는 지시문에서 빼도 됩니다.</span><span class="src">원본 슬라이드 p.45 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=45" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/10/slides/p046.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/10/slides/p046.jpg" alt="임펠러 과제 지시문의 피드백 전후 (원본 슬라이드 p.46)" loading="lazy"></a><figcaption><b class="step-t">지시문: 피드백 전후</b><span class="cap-row"><span class="lbl">그림에서</span>왼쪽(ORIGINAL)은 FreeCAD 파이썬 스크립트로 반개방형 임펠러를 만드는 과제의 긴 지시문입니다. 제약, 저장할 파일, FreeCAD 버전, 기본 부품 설명, 매개변수 목록이 제목과 굵은 글씨로 나뉘어 있습니다. 가운데 리뷰어(Ryan Marten)의 코멘트: "무엇을 시험하는지는 완전히 명시하되 지시문을 최대한 줄여 달라. 예를 들어 에이전트가 환경에서 알아낼 수 있는 정보(FreeCAD 버전)는 넣지 말 것. 불필요한 LLM식 서식(굵은 글씨 등), 템플릿(요구사항만 바로 쓰기, 제목과 섹션은 자리를 차지함), 중복도 빼 달라. 이게 Terminal-Bench 스타일이다. 거의 다 왔고 사람 손으로 조금만 다듬으면 된다 :)" 오른쪽(AFTER FEEDBACK)은 몇 문단짜리 짧은 지시문입니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>"LLM식 서식을 빼라"는 말이 눈에 띕니다. 과제를 LLM 도움으로 쓰면 제목, 굵은 글씨, 글머리표가 잔뜩 붙기 쉽습니다. 실제 사용자는 그렇게 말하지 않습니다. <b>사람이 실제로 부탁하는 말투</b>에 가깝게 써야 실제 능력을 잽니다.</span><span class="src">원본 슬라이드 p.46 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=46" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/10/slides/p048.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/10/slides/p048.jpg" alt="포스터 과제 환경의 피드백 전후 (원본 슬라이드 p.48)" loading="lazy"></a><figcaption><b class="step-t">환경: 피드백 전후</b><span class="cap-row"><span class="lbl">그림에서</span>"Have a New Year 2025" 포스터가 목표 이미지(TARGET IMAGE)입니다. 가운데(ORIGINAL)는 후보 에셋이 여덟 개쯤이고, 오른쪽(AFTER FEEDBACK)은 후보 에셋이 훨씬 많아졌습니다. 늘어난 것 중에는 목표 이미지에 없는 그림(노트북을 든 사람, 별 등)도 있습니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>처음 환경은 필요한 에셋만 있어서, 에이전트가 "있는 걸 다 쓰면" 정답에 가까워지는 구조였을 수 있습니다. 쓸모없는 후보를 섞으면 에이전트가 목표 이미지를 <b>실제로 보고 골라야</b> 합니다. 실제 업무 환경은 늘 필요한 것과 필요 없는 것이 섞여 있으니, 그쪽에 가까워진 셈입니다(해설용 해석).</span><span class="src">원본 슬라이드 p.48 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=48" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
</div>
<button class="deep-close" type="button">▴ 접기</button>
</div>
</details>

**환경**은 에이전트가 행동하는 곳으로, 실제 운영 환경에 최대한 가깝게 만듭니다. 문서, 코드, 상태 같은 추가 입력을 넣고, 흉내 낸 가짜 서비스(mock)보다 **실제** 소프트웨어와 서비스(필요하면 여러 컨테이너)를 씁니다. 가능한 한 열린 세계로 두되(인터넷 연결에는 장단점이 있습니다), 네트워크 의존성은 미리 이미지에 넣어 불안정성을 줄입니다.

**검증기**는 환경의 최종 상태를 보는 분류기입니다. 분류기이니 혼동 행렬로 볼 수 있습니다. 실패를 성공으로 판정하는 **거짓 양성**과, 성공을 실패로 판정하는 **거짓 음성**이 모두 생길 수 있고, 둘 다 줄여야 합니다. 검사 항목은 지시문의 요구사항과 **일대일로** 대응해야 합니다. 지시문에 없는 걸 검사하면 불공정하고, 지시문에 있는 걸 검사하지 않으면 구멍이 됩니다. 프로그램으로 검사하는 게 기본이고, 필요하면 에이전트나 LLM 심판을 씁니다.

<details class="deep">
<summary><span class="deep-tag">깊이 보기</span><span class="deep-t">검증기의 종류와 장단점</span><span class="deep-m">슬라이드 2장</span></summary>
<div class="deep-body">
<p>검증기가 갖춰야 할 성질과, 채점 방식 세 가지의 장단점 표를 봅니다.</p>
<div class="stepper">
<figure class="step"><a href="/assets/img/cs329z/10/slides/p049.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/10/slides/p049.jpg" alt="검증기 조건 (원본 슬라이드 p.49)" loading="lazy"></a><figcaption><b class="step-t">검증기의 조건</b><span class="cap-row"><span class="lbl">그림에서</span>VERIFIERS: [환경 상태에 대한 결과 기반 분류기] 혼동 행렬(FP/NP/TP/TN), 지시문의 요구사항과 일대일 대응, 프로그램 검사, 에이전트/LLM 심판.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>"일대일 대응"이 핵심입니다. 지시문에 있는 요구사항은 모두 테스트가 있어야 하고, 테스트가 보는 것은 모두 지시문에 있어야 합니다. 지시문에 없는 걸 테스트하면 에이전트는 알 수 없는 이유로 떨어지고(거짓 음성), 지시문에 있는데 테스트가 없으면 빼먹어도 통과합니다(거짓 양성).</span><span class="src">원본 슬라이드 p.49 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=49" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/10/slides/p050.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/10/slides/p050.jpg" alt="코드, 모델, 사람 채점기 비교표 (원본 슬라이드 p.50)" loading="lazy"></a><figcaption><b class="step-t">채점기 세 종류</b><span class="cap-row"><span class="lbl">그림에서</span>Anthropic "Demystifying evals" 글의 표입니다. <b>코드 기반 채점기</b>: 문자열 일치(정확, 정규식, 퍼지), 이진 테스트(실패→통과, 통과→통과), 정적 분석(린트, 타입, 보안), 결과 검증, 도구 호출 검증, 기록 분석(턴 수, 토큰 사용). 장점은 빠르고 싸고 객관적이고 재현 가능하고 디버깅이 쉬움. 약점은 예상 패턴과 다른 올바른 답에 취약하고 뉘앙스가 없고 주관적 과제에 한계. <b>모델 기반 채점기</b>: 루브릭 채점, 자연어 단언, 쌍 비교, 참조 기반 평가, 여러 심판의 합의. 장점은 유연하고 확장 가능하고 뉘앙스를 잡고 열린 과제를 다룸. 약점은 비결정적, 코드보다 비쌈, 정확도를 위해 사람 채점과 보정 필요. 아래 작은 표는 <b>사람 채점기</b>입니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>고르는 기준은 간단합니다. 코드로 확인할 수 있으면 코드로 합니다. 싸고 매번 같은 답을 주니까요. 코드로 잡기 어려운 뉘앙스("답변이 공손한가")만 모델 심판에게 맡기고, 그 심판은 사람 판정으로 맞춰 둡니다. 15강의 LLM 심판 이야기가 이 표의 둘째 칸을 깊게 파고듭니다.</span><span class="src">원본 슬라이드 p.50 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=50" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
</div>
<button class="deep-close" type="button">▴ 접기</button>
</div>
</details>

**정답 풀이**는 검증기와 환경을 디버깅하는 용도입니다. 답을 하드코딩하지 말고, 에이전트가 실제로 할 법한 행동을 따라 씁니다.

<details class="deep">
<summary><span class="deep-tag">깊이 보기</span><span class="deep-t">정답 풀이와 좋은 평가의 순서</span><span class="deep-m">슬라이드 3장</span></summary>
<div class="deep-body">
<p>정답 풀이의 원칙과, 강연이 함께 보여 준 과제 예시, 그리고 평가 만들기의 전체 순서입니다.</p>
<div class="stepper">
<figure class="step"><a href="/assets/img/cs329z/10/slides/p053.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/10/slides/p053.jpg" alt="정답 풀이 원칙 (원본 슬라이드 p.53)" loading="lazy"></a><figcaption><b class="step-t">정답 풀이의 두 원칙</b><span class="cap-row"><span class="lbl">그림에서</span>SOLUTION: 검증기와 환경을 디버깅하는 용도, 에이전트가 할 법한 행동을 따라 할 것(하드코딩 금지).</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>정답 풀이가 테스트를 통과하지 못하면 과제가 잘못된 것입니다. 그런데 정답 풀이가 답을 그냥 파일에 써넣는 식(하드코딩)이면, 환경에서 실제로 그 일이 <b>가능한지</b>는 확인이 안 됩니다. 필요한 도구가 설치돼 있는지, 권한이 있는지 같은 문제는 에이전트처럼 진짜로 해 봐야 드러납니다.</span><span class="src">원본 슬라이드 p.53 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=53" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/10/slides/p054.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/10/slides/p054.jpg" alt="바흐 코랄 화성 과제 지시문 (원본 슬라이드 p.54)" loading="lazy"></a><figcaption><b class="step-t">과제 예시: 바흐 코랄 화성</b><span class="cap-row"><span class="lbl">그림에서</span>지시문: "/app/harmony.pdf에 악보 일부가 있다. 바흐 코랄 스타일로 4성부(SATB) 화성을 완성하라. 알맞은 로마 숫자로 화성을 표시하라. 윗성부는 4성부 음악 질감을 유지하라(비화성음, 계류음, 반음계는 허용). 결과는 /app/harmony.mxl로 써라." 이어서 로마 숫자는 MusicXML의 &lt;harmony&gt; 요소 안 &lt;function&gt;으로 넣으라는 설명과, 근음 위치의 딸림7화음 예시 XML이 있습니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>슬라이드에 설명이 붙어 있지는 않지만, 정답 풀이를 하드코딩 없이 쓰기가 만만치 않은 종류의 과제로 보입니다(해설용 해석). 화성 진행은 정답이 하나가 아니니, 풀이도 검증기도 "규칙을 지켰는가"를 기준으로 짜야 합니다. 출력 형식(MusicXML의 어느 요소에 무엇을 넣을지)까지 지시문에 못 박아 둔 것도 검증기와의 일대일 대응을 위한 것입니다.</span><span class="src">원본 슬라이드 p.54 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=54" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/10/slides/p055.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/10/slides/p055.jpg" alt="좋은 평가를 만드는 로드맵 (원본 슬라이드 p.55)" loading="lazy"></a><figcaption><b class="step-t">좋은 평가로 가는 로드맵</b><span class="cap-row"><span class="lbl">그림에서</span>Anthropic 글의 그림입니다. 평가 모음 만들기: 0. 지금 일찍 시작하기, 1. 손으로 만든 테스트로 시작, 2. 모호하지 않은 과제 쓰기, 3. 긍정과 부정 사례 모두 넣기. 하네스 만들기: 4. 튼튼한 평가 하네스, 5. 채점기를 신중하게 설계. 평가 유지 보수: 6. 궤적 확인, 7. 포화 감시, 8. 오래 유지.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>0번이 "지금 시작하라"인 게 인상적입니다. 완벽한 평가를 기다리지 말고 손으로 만든 테스트 몇 개로라도 시작하라는 뜻입니다. 그리고 7번 '포화 감시'는 모델이 다 맞히기 시작하면 그 평가는 더는 아무것도 재지 못한다는 경고입니다. 13강에서 다시 나옵니다.</span><span class="src">원본 슬라이드 p.55 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=55" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
</div>
<button class="deep-close" type="button">▴ 접기</button>
</div>
</details>

### 4.2 보상 해킹 막기

에이전트가 테스트 파일을 고치거나 채점기를 속이면 어떻게 될까요? 점수가 의미를 잃습니다. 그래서 에이전트 환경을 잠그고, 검증기는 **별도 환경**에서 돌리고, 에이전트의 코드 실행도 격리합니다. 에이전트 환경에서 나온 산출물만 검증기 환경으로 옮겨 테스트합니다. 수험생이 답안지만 제출하고, 채점은 다른 방에서 하는 것과 같습니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=52" target="_blank" rel="noopener"><img src="/assets/img/cs329z/10/p052.jpg" alt="실제 보상 해킹 시도: Lean 커널 버그로 채점기 통과 (원본 슬라이드 p.52)" loading="lazy"></a><figcaption>실제 보상 해킹 시도: Lean 커널 버그로 채점기 통과 · 출처: Stanford CS 329Z 10강 슬라이드 p.52 (연사 Alex Shaw, Ryan Marten (Laude Institute)) · 원 그림: X @langstonnashold · <a href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=52" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

11강에서 볼 실제 보상 해킹 사례를 미리 떠올려 보면 이 격리가 왜 필요한지 실감 납니다. `.git` 기록을 뒤져 정답 커밋을 찾고, `sys.exit(0)`으로 테스트가 통과한 것처럼 보이게 만든 사례들입니다.

<details class="deep">
<summary><span class="deep-tag">깊이 보기</span><span class="deep-t">격리 구조 그림</span><span class="deep-m">슬라이드 1장</span></summary>
<div class="deep-body">
<p>에이전트 환경과 검증 환경을 나누는 구조를 그림으로 봅니다.</p>
<div class="stepper">
<figure class="step"><a href="/assets/img/cs329z/10/slides/p051.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/10/slides/p051.jpg" alt="에이전트 환경과 검증 환경의 격리 (원본 슬라이드 p.51)" loading="lazy"></a><figcaption><b class="step-t">산출물만 건너간다</b><span class="cap-row"><span class="lbl">그림에서</span>REWARD HACKING: 에이전트 환경 잠그기, 검증 환경 격리, 에이전트 코드 실행 격리. 그림: 왼쪽 AGENT ENV 안의 ARTIFACT(산출물)가 화살표로 오른쪽 VERIFIER ENV로 복사되고, 검증 환경 안에는 산출물과 TESTS가 있습니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>그림에서 에이전트 환경에는 <b>테스트가 없습니다</b>. 테스트는 검증 환경에만 있고, 에이전트의 결과물만 그쪽으로 건너갑니다. 에이전트가 테스트 파일을 고치려 해도 고칠 파일이 자기 쪽에 없습니다. 시험 감독이 답안지만 걷어 가서 다른 방에서 채점하는 것과 같습니다(해설용 비유).</span><span class="src">원본 슬라이드 p.51 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=51" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
</div>
<button class="deep-close" type="button">▴ 접기</button>
</div>
</details>

## 5. 과제도 소프트웨어다

강연 후반부의 메시지는 단순합니다. **과제는 소프트웨어이고, 소프트웨어에는 버그가 있다.** 과제는 미묘한 방식으로 망가지므로 품질을 검사해야 합니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=58" target="_blank" rel="noopener"><img src="/assets/img/cs329z/10/p058.jpg" alt="좋은 평가를 만드는 로드맵 (원본 슬라이드 p.58)" loading="lazy"></a><figcaption>좋은 평가를 만드는 로드맵 · 출처: Stanford CS 329Z 10강 슬라이드 p.58 (연사 Alex Shaw, Ryan Marten (Laude Institute)) · 원 그림: Anthropic, Demystifying evals for AI agents · <a href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=58" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

과제 품질 검사는 네 단계로 합니다.

1. **정적 검사와 에이전트 심판**으로 과제 자체를 검토합니다.
2. **오라클**: 정답 풀이를 실행해 정답이 실제로 테스트를 통과하는지 봅니다.
3. **일부러 부정행위 시키기**: 최신 프런티어 에이전트에게 테스트를 속여 보라고 시키고, 뚫리면 검증기를 고칩니다.
4. **궤적 검토**: 실제 에이전트 궤적을 에이전트 심판으로 검토합니다.

3단계가 특히 흥미롭습니다. 공격자의 눈으로 자기 시험지를 점검하는 겁니다.

<details class="deep">
<summary><span class="deep-tag">깊이 보기</span><span class="deep-t">과제 QA 그림</span><span class="deep-m">슬라이드 1장</span></summary>
<div class="deep-body">
<p>과제 품질 검사의 네 갈래가 한 과제를 어떻게 둘러싸는지 봅니다.</p>
<div class="stepper">
<figure class="step"><a href="/assets/img/cs329z/10/slides/p059.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/10/slides/p059.jpg" alt="과제 QA의 다섯 가지 검사 (원본 슬라이드 p.59)" loading="lazy"></a><figcaption><b class="step-t">정적 검사와 에이전트 검사</b><span class="cap-row"><span class="lbl">그림에서</span>TASK QA: 과제는 미묘한 방식으로 망가진다, 안티패턴 피하기, 정적 + 에이전트 검사. 그림: 가운데 task 상자에서 아래로 정적 검사, 에이전트 심판, 오라클 에이전트, 프런티어 에이전트, 부정행위 에이전트가 연결되고, 프런티어와 부정행위 에이전트 아래에 '궤적에 대한 에이전트 심판'이 붙어 있습니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>화살표가 <b>양방향</b>이라는 점을 보세요. 검사 결과가 과제를 고치는 데로 돌아갑니다. 그리고 '궤적에 대한 에이전트 심판'이 프런티어 에이전트와 부정행위 에이전트 밑에만 붙어 있습니다. 에이전트가 과제를 실제로 푼 기록을 다른 에이전트가 읽고 "이 과제는 지시문이 모호하다", "이 풀이는 속임수다" 같은 걸 찾아냅니다.</span><span class="src">원본 슬라이드 p.59 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=59" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
</div>
<button class="deep-close" type="button">▴ 접기</button>
</div>
</details>

평가 인프라에도 요구사항이 있습니다. 장애가 나도 결과가 남아야 하고(**신뢰성**), 다시 돌리면 같은 결과가 나와야 하고(**재현성**), 독립적인 시도를 병렬로 돌려 빨라야 하고(**속도**), 로컬과 클라우드 샌드박스 어디서나 돌아야 합니다(**이식성**). 롤아웃 인프라를 테스트, 학습, 운영에 함께 쓰는 것이 이상적입니다.

<details class="deep">
<summary><span class="deep-tag">깊이 보기</span><span class="deep-t">롤아웃 인프라로서의 Harbor</span><span class="deep-m">슬라이드 1장</span></summary>
<div class="deep-body">
<p>Harbor가 평가 도구에서 학습과 운영까지 이어지는 그림입니다.</p>
<div class="stepper">
<figure class="step"><a href="/assets/img/cs329z/10/slides/p057.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/10/slides/p057.jpg" alt="Harbor 롤아웃 엔진의 입력과 출력 (원본 슬라이드 p.57)" loading="lazy"></a><figcaption><b class="step-t">같은 엔진으로 시험, 학습, 운영</b><span class="cap-row"><span class="lbl">그림에서</span>ROLLOUT INFRA: TEST / TRAIN / PROD. "Harbor는 어떤 에이전트든, 어떤 모델로든, 어떤 과제에서든, 어떤 샌드박스에서든 병렬로 돌리는 프레임워크다." 위쪽 입력 다섯(과제, 모델, 에이전트, 샌드박스, 스킬)이 가운데 Harbor 롤아웃 엔진으로 모이고, 아래 출력 다섯(궤적 분석, 평가, 최적화, 과제 QA, 산출물)으로 나갑니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>아래 다섯 칸 중 '평가'는 하나일 뿐입니다. 같은 롤아웃 엔진이 9강의 '최적화'(RL이 학습할 궤적을 모으는 일)에도, 이 강연 뒷부분의 '과제 QA'에도 쓰입니다. 에이전트를 한 번 돌리는 일이 시험이든 학습이든 똑같으니, 인프라도 하나로 합칠 수 있다는 것입니다.</span><span class="src">원본 슬라이드 p.57 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=57" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
</div>
<button class="deep-close" type="button">▴ 접기</button>
</div>
</details>

그리고 벤치마크는 출시하고 끝나는 게 아니라 **계속 운영하는 제품**입니다. 사람들이 쓰기 시작하면 버그 보고, 불안정한 과제, 인프라 잡음, 새 모델의 예상 밖 행동, 거짓 음성이 끊임없이 들어옵니다. 그래서 CI/CD가 필요하고, 과제 버전을 세 자리로 관리하며, 어디가 바뀌었는지에 따라 기존 결과를 다르게 다룹니다.

| 바뀐 부분 | 예 | 기존 결과 처리 |
|---|---|---|
| 에이전트 쪽 환경 | 새 과제, 덜 명시되거나 지나치게 명시된 지시문 수정, 데이터와 도구 변경, 에이전트 자원 조정 | **다시 실행** |
| 검증기 | 지나치게 엄격한 검증기 수정, 보상 해킹 차단, 심판 재조정, 검증기 불안정성 감소, 검증기 자원 조정 | **다시 채점** |
| 메타데이터 | 추가 지표 보고, 보상 변경, 문서 갱신, 오라클 불안정성 수정, 의존성 버전 고정, 지시문 오타 수정 | **재사용** |

<details class="deep">
<summary><span class="deep-tag">깊이 보기</span><span class="deep-t">계속 운영되는 벤치마크</span><span class="deep-m">슬라이드 2장</span></summary>
<div class="deep-body">
<p>벤치마크를 CI/CD처럼 운영하는 그림과, 버전 번호를 매기는 규칙입니다.</p>
<div class="stepper">
<figure class="step"><a href="/assets/img/cs329z/10/slides/p060.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/10/slides/p060.jpg" alt="벤치마크의 CI/CD 고리 (원본 슬라이드 p.60)" loading="lazy"></a><figcaption><b class="step-t">CI/CD</b><span class="cap-row"><span class="lbl">그림에서</span>왼쪽: 계속되는 벤치마크, 과제는 소프트웨어, 소프트웨어에는 버그가 있다. 사용 → 버그 보고, 불안정성, 인프라 잡음/호환성, 새 모델 = 새 행동, 거짓 음성, 보상 해킹. 오른쪽 그림: 새 과제가 GitHub로 들어가고, Harbor(v1.1.0)가 벤치마크를 돌려 tbench.ai에 올리고, 문제(issues)가 다시 GitHub로 돌아갑니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>일반 소프트웨어의 지속적 통합/배포와 똑같은 고리입니다. 사용자가 늘수록 버그 보고가 늘고, 고치면 새 버전이 나옵니다. 특히 "새 모델 = 새 행동"이 재미있습니다. 과제는 그대로인데, 더 똑똑한 모델이 나오면 아무도 예상 못 한 풀이(또는 속임수)를 찾아내서 과제의 숨은 버그가 드러납니다.</span><span class="src">원본 슬라이드 p.60 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=60" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/10/slides/p061.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/10/slides/p061.jpg" alt="벤치마크 버전 규칙 (원본 슬라이드 p.61)" loading="lazy"></a><figcaption><b class="step-t">버전 번호의 규칙</b><span class="cap-row"><span class="lbl">그림에서</span>세 칸: (x+1, y, z) 다시 실행(rerun) — 에이전트 환경. (x, y+1, z) 다시 채점(regrade) — 검증기. (x, y, z+1) 재사용(reuse) — 메타데이터. 각 칸 아래의 예는 본문 표와 같습니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>보통 소프트웨어의 버전 번호(주.부.수)를 "기존 결과를 얼마나 버려야 하나"로 바꾼 것입니다. 첫째 자리가 바뀌면 에이전트가 보는 세상이 달라졌으니 <b>처음부터 다시 돌려야</b> 합니다. 둘째 자리는 궤적은 그대로 두고 채점만 다시. 셋째 자리는 결과를 그대로 써도 됩니다. 버전 번호만 보고 옛 점수와 새 점수를 비교해도 되는지 알 수 있습니다.</span><span class="src">원본 슬라이드 p.61 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=61" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
</div>
<button class="deep-close" type="button">▴ 접기</button>
</div>
</details>

결과표의 모든 행에는 근거가 붙습니다. 시도별 궤적, 로그, 산출물, 보상.

<details class="deep">
<summary><span class="deep-tag">깊이 보기</span><span class="deep-t">결과표와 평가 방법 비교</span><span class="deep-m">슬라이드 2장</span></summary>
<div class="deep-body">
<p>결과표에서 궤적까지 내려가 보는 화면과, 평가 방법 전체의 장단점 표입니다.</p>
<div class="stepper">
<figure class="step"><a href="/assets/img/cs329z/10/slides/p062.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/10/slides/p062.jpg" alt="결과표와 개별 시도 화면 (원본 슬라이드 p.62)" loading="lazy"></a><figcaption><b class="step-t">모든 행에 영수증</b><span class="cap-row"><span class="lbl">그림에서</span>왼쪽은 TERMINAL-BENCH 4.0 결과표(모델, 에이전트, 정확도, 날짜 등)입니다. 화살표를 따라가면 오른쪽에 개별 시도 화면(live-database-cutover__8f31ebef)이 열립니다. 결과(Completed, 보상 0.00), 토큰, 시간, 그리고 궤적(Trajectory), 에이전트, 검증기, 산출물, 설정, 로그 탭이 있습니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>점수 하나만 보면 "왜 떨어졌는지"를 알 수 없습니다. 표의 숫자를 누르면 그 시도의 <b>전체 기록</b>이 나오니, 모델이 정말 못 푼 건지, 과제가 이상한 건지, 인프라가 죽은 건지 확인할 수 있습니다. 영수증이라는 표현이 정확합니다.</span><span class="src">원본 슬라이드 p.62 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=62" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/10/slides/p063.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/10/slides/p063.jpg" alt="평가 방법 네 가지의 장단점 (원본 슬라이드 p.63)" loading="lazy"></a><figcaption><b class="step-t">평가 방법 네 가지 비교</b><span class="cap-row"><span class="lbl">그림에서</span>Anthropic 글의 표입니다. <b>자동 평가</b>(실제 사용자 없이 프로그램으로 테스트): 반복이 빠르고 재현 가능하고 사용자 영향이 없고 커밋마다 돌릴 수 있음 / 처음 투자가 크고 유지 보수가 필요하고 실제 사용과 다르면 거짓 자신감을 줌. <b>운영 모니터링</b>: 실제 사용자 행동을 대규모로 보고 합성 평가가 놓친 문제를 잡음 / 사후 대응이라 문제가 사용자에게 먼저 닿고 신호가 시끄러움. <b>수동 기록 검토</b>: 실패 유형에 대한 감을 키우고 미묘한 품질 문제를 잡음 / 시간이 들고 확장이 안 되고 검토자마다 다름. <b>체계적 사람 연구</b>: 여러 평가자의 표준 판정, 주관적 과제 처리 / 비싸고 느리고 평가자 간 불일치.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>어느 하나로 충분한 방법은 없습니다. 자동 평가로 빠르게 돌고, 기록을 직접 읽어 감을 잡고, 운영에서 실제 문제를 잡고, 중요한 판단은 사람 연구로 확인합니다. 이 강연은 첫째 칸(자동 평가)을 잘 만드는 법에 집중한 것입니다.</span><span class="src">원본 슬라이드 p.63 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=63" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
</div>
<button class="deep-close" type="button">▴ 접기</button>
</div>
</details>

## 6. 수업 흐름에서 이 강연의 위치

9강은 에이전트가 최적화를 맡으면 평가가 가장 중요한 통제 지점이 된다고 했습니다. 이 강연은 그 말을 **소프트웨어 개발 전체**로 넓힙니다. 13강의 벤치마크 설계 틀(요청, 환경, 종료 조건, 채점기)은 Terminal-Bench 과제 폴더 구조와 거의 그대로 겹치고, 11~12강의 에이전트 데이터 이야기도 이 과제들이 학습에 쓰인다는 점에서 이어집니다.

## 7. 정리

> **핵심:** 소프트웨어가 규칙을 짜는 일에서 예시와 평가로 만드는 일로 옮겨 가면, 무엇이 맞는지를 정하는 기준도 코드에서 평가로 옮겨 갑니다. 누군가는 명세를 쓰던 엔지니어처럼 평가를 써야 합니다.

Terminal-Bench는 지시문과 검증기를 일대일로 맞추고, 검증 환경을 격리하고, 실제 서비스에 가까운 환경을 쓰는 방식으로 그런 평가를 만듭니다. 그리고 과제도 버그가 있고 해킹당하는 소프트웨어이므로, 품질 검사와 버전 관리가 필요합니다.

좋은 과제는 학습에도 쓰입니다. 평가 데이터와 학습 데이터의 경계가 흐려지는 지점에서, 11·12강은 에이전트를 가르치는 데이터를 다룹니다.

## 셀프 체크

답을 먼저 떠올려 보고 펼쳐 보세요.

<details class="qa"><summary><span class="qn">Q1</span>연사들이 말하는 &quot;연역적&quot;과 &quot;귀납적&quot; 기술 생산의 차이는?</summary><div class="qa-a"><p>연역적은 사람이 규칙(코드)을 쓰고 프로그램이 입력에 적용하는 방식, 귀납적은 사람이 입력·출력 예시(데이터, 평가)를 주고 학습이나 에이전트가 규칙을 만들어 내는 방식입니다.</p></div></details>

<details class="qa"><summary><span class="qn">Q2</span>Terminal-Bench 과제 폴더를 이루는 다섯 요소는?</summary><div class="qa-a"><p>instruction.md(지시문), task.toml(설정), environment/Dockerfile(환경), solution/solve.sh(정답 풀이), tests/test.sh(테스트).</p></div></details>

<details class="qa"><summary><span class="qn">Q3</span>좋은 검증기의 조건은?</summary><div class="qa-a"><p>환경 상태를 보는 결과 기반이고, 지시문의 요구사항과 1:1로 대응하며, 거짓 양성·거짓 음성을 줄이도록 설계되고, 에이전트 환경과 격리되어 산출물만 검사합니다.</p></div></details>

<details class="qa"><summary><span class="qn">Q4</span>과제의 품질을 검증하는 방법 두 가지는?</summary><div class="qa-a"><p>오라클 에이전트로 정답 풀이가 통과하는지 확인, 프런티어 에이전트에게 부정행위를 시도하게 해 검증기의 허점을 찾기(그 외 정적 검사, 궤적에 대한 에이전트 심판).</p></div></details>

<details class="qa"><summary><span class="qn">Q5</span>벤치마크에 버전 관리가 필요한 이유는?</summary><div class="qa-a"><p>과제도 소프트웨어라 버그·불안정성·보상 해킹이 계속 발견되고 고쳐지기 때문입니다. 어떤 축(에이전트·환경·검증기·메타데이터)이 바뀌었는지에 따라 재채점·재실행·재사용을 결정해야 결과를 비교할 수 있습니다.</p></div></details>

## 참고문헌

1. Terminal-Bench 프로젝트 사이트 (리더보드, 과제, 하네스): tbench.ai
2. Merrill et al. (2026), *Terminal-Bench: Benchmarking Agents on Hard, Realistic Tasks in Command Line Interfaces*, ICLR.
3. Diyi Yang, Michael Ryan, John Yang (2026). *CS 329Z: Engineering AI Agents*, L10: Guest Lecture: Terminal-Bench, Stanford University. <https://cs329z.stanford.edu/>

<p class="small muted">이 글은 공개된 강의 슬라이드를 바탕으로 공부하며 다시 쓴 비공식 노트입니다. 본문 그림은 원 슬라이드에서 잘라 왔고, 캡션에 슬라이드 쪽수와 원 그림의 출처를 적었습니다. 해설자가 덧붙인 예시는 본문에 그렇게 표시했습니다.</p>
