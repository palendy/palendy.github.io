---
title: "무엇이 나아졌는지 어떻게 아는가 — 벤치마크 설계의 기초"
subtitle: "CS 329Z 13강 · 과제 정의와 평가 프로토콜, 좋은 벤치마크의 일곱 가지 성질"
date: 2026-11-28 00:23:00 +0900
categories: [lectures, agent-evaluation]
tags: [Benchmark, Evals, Goodhart's Law, SWE-bench, tau-bench]
summary: "벤치마크가 무엇이고 왜 중요한지, 에이전트 벤치마크를 과제 정의와 평가 프로토콜로 나눠 보는 법, 대표 벤치마크 12개, 좋은 벤치마크의 일곱 가지 성질과 믿을 수 있는 점수의 네 가지 조건을 따라갑니다."
series: "Stanford CS 329Z 에이전트 엔지니어링"
lecture_no: 13
lecture_date: "2026-11-04 (수)"
part: "7부 · 에이전트 평가"
deck: true
---

<aside class="source-box"><p class="source-h">이 글은</p><p>Stanford CS 329Z 13강을 공부하며 한국어로 정리한 비공식 노트입니다. 원본 슬라이드와 영상은 아래에 그대로 띄워 두었고, 이 글은 그 내용을 풀어 쓴 해설입니다. 본문 그림은 원본 슬라이드에서 그림 부분만 잘라 온 것으로, 캡션에 쪽수와 출처를 적었습니다.</p><table><tr><th>강의</th><td>Stanford <a href="https://cs329z.stanford.edu/" rel="noopener">CS 329Z: Engineering AI Agents</a> (2026 가을) · Diyi Yang, Michael Ryan, John Yang</td></tr><tr><th>회차</th><td>13강 · Evaluation Fundamentals &amp; Benchmark Design · 2026-11-04 (수) · 7주차</td></tr><tr><th>원본 슬라이드</th><td><a href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf" rel="noopener">PDF 열기</a></td></tr><tr><th>강의 영상</th><td><a href="https://youtu.be/_iVIugwpiUI" rel="noopener">YouTube에서 보기</a></td></tr></table></aside>

<div class="tldr" markdown="1">
TL;DR

- 지금까지 배운 설계, 최적화, 데이터 기법이 **실제로 효과가 있는지** 알려 주는 도구가 벤치마크입니다.
- 에이전트 벤치마크는 **과제 정의**(문제 설명, 환경, 검증)와 **평가 프로토콜**(시도 횟수, 종료 조건, 모델 설정, 하네스, 집계 방식)로 나뉩니다. 강의 일정표의 4-튜플(요청, 환경, 종료 조건, 채점기)과 같은 그림입니다.
- 좋은 벤치마크는 도전적이고, 자연스럽고, 변별력이 있고, 돌리기 쉽고, 검증하기 쉽고, 해석할 수 있고, 오래 버팁니다. 이 성질들은 서로 부딪치고, 벤치마크는 모델과 함께 바뀝니다.
- 믿을 수 있는 점수는 공정하고, 재현할 수 있고, 투명하고, 정직해야 합니다.
- 굿하트의 법칙: **지표가 목표가 되면 더는 좋은 지표가 아닙니다.**
</div>

## 원본 슬라이드와 영상

Stanford가 공개한 원본 슬라이드와 영상입니다. 아래 글은 슬라이드 순서를 따라갑니다.

<div class="orig-block"><div class="orig-pdf-wrap"><iframe class="orig-pdf" data-src="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#view=FitH" title="CS 329Z 13강 원본 슬라이드"></iframe><button class="orig-load" type="button">원본 슬라이드 펼치기<small>PDF 13MB · Stanford 서버에서 불러옵니다</small></button></div><p class="orig-cap">원본 슬라이드 · Stanford CS 329Z · <a href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf" rel="noopener">새 탭에서 열기</a></p></div>

<div class="orig-block"><div class="orig-video"><iframe src="https://www.youtube-nocookie.com/embed/_iVIugwpiUI" loading="lazy" title="CS 329Z 13강 영상" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen></iframe></div><p class="orig-cap">강의 영상 · <a href="https://youtu.be/_iVIugwpiUI" rel="noopener">YouTube에서 보기</a></p></div>

## 1. 나아지고 있는지 어떻게 아나

12강까지는 에이전트를 만드는 법과 더 낫게 만드는 법을 다뤘습니다. 프롬프트를 최적화하고, 데이터를 고르고, 하네스를 바꿨습니다. 그런데 이 기법들이 **정말로** 효과가 있었는지는 어떻게 알까요?

학습 손실이 더 내려가지 않을 때까지 학습할 수는 있습니다. 하지만 손실이 낮다고 실제 과제를 잘한다는 보장은 없습니다. 그 사이를 메우는 것이 벤치마크입니다. 벤치마크는 정해진 문제 묶음과 채점 방법을 고정해 두고, 여러 시스템을 **같은 조건에서** 비교하게 해 주는 시험지입니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=4" target="_blank" rel="noopener"><img src="/assets/img/cs329z/13/p004.jpg" alt="지금까지 배운 것: 에이전트를 만드는 법과 학습시키는 법. 이것들이 효과가 있는지는 어떻게 아는가 (원본 슬라이드 p.4)" loading="lazy"></a><figcaption>지금까지 배운 것: 에이전트를 만드는 법과 학습시키는 법. 이것들이 효과가 있는지는 어떻게 아는가 · 출처: Stanford CS 329Z 13강 슬라이드 p.4 (Diyi Yang, Michael Ryan, John Yang) · <a href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=4" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

이번 강의와 15강은 평가를 다룹니다. 이번에는 **무엇을 잴지**(벤치마크 설계)를, 15강에서는 **어떻게 채점할지**(LLM 심판과 평가 인프라)를 봅니다.

## 2. 벤치마크는 왜 중요하고, 어떻게 이어져 왔나

강의는 벤치마크의 역할을 셋으로 나눕니다.

- **측정**: 바꾼 것이 좋아졌는지 숫자로 확인할 수 있어야 실험하며 개발할 수 있습니다.
- **방향**: 분야 전체가 함께 풀 문제를 정해 줍니다.
- **소통**: "X 벤치마크에서 5점 올랐다"는 말이 모두에게 같은 뜻으로 전달됩니다.

그런데 부작용이 있습니다. 경제학자 찰스 굿하트의 이름을 딴 **굿하트의 법칙**입니다. "지표가 목표가 되면 더는 좋은 지표가 아니다." 강의의 예가 명쾌합니다. 에세이를 길이로 채점하면 어떻게 될까요? 좋은 에세이가 아니라 **긴** 에세이가 나옵니다. 11, 12강에서 본 보상 해킹 사례들도 모두 같은 현상이었습니다. 모델이 과제를 푸는 대신 채점 방식의 빈틈을 찾아냈죠.

<details class="deep">
<summary><span class="deep-tag">깊이 보기</span><span class="deep-t">벤치마크의 역할과 그림자</span><span class="deep-m">슬라이드 3장</span></summary>
<div class="deep-body">
<p>벤치마크가 다른 분야에서 해 온 일, 그리고 굿하트의 법칙 원본입니다.</p>
<div class="stepper">
<figure class="step"><a href="/assets/img/cs329z/13/slides/p026.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/13/slides/p026.jpg" alt="여러 분야의 대표 벤치마크 (원본 슬라이드 p.26)" loading="lazy"></a><figcaption><b class="step-t">NLP만의 이야기가 아니다</b><span class="cap-row"><span class="lbl">그림에서</span>사례 그림들: 컴퓨터 비전(MNIST 손글씨 숫자, ImageNet), 추천 시스템(Netflix Prize), 로보틱스(DARPA Grand Challenge), 과학을 위한 ML(구조 예측 대회 그래프).</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>ImageNet은 딥러닝 붐을, Netflix Prize는 추천 알고리즘 경쟁을, DARPA 챌린지는 자율주행 연구를 이끌었습니다. 좋은 벤치마크 하나가 <b>분야 전체의 방향</b>을 바꾼 예들입니다. 본문의 '방향' 역할이 이것입니다.</span><span class="src">원본 슬라이드 p.26 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=26" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/13/slides/p027.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/13/slides/p027.jpg" alt="벤치마크의 세 가지 역할 (원본 슬라이드 p.27)" loading="lazy"></a><figcaption><b class="step-t">세 가지 역할</b><span class="cap-row"><span class="lbl">그림에서</span>1. 측정: 실무자가 모델, 프롬프트, 스캐폴드를 경험적 실험으로 개발하게 해 준다. 2. 방향: 분야를 공통 문제로 묶고, 무엇을 풀기로 했는지 보여 준다. 3. 소통: "X에서 +5"가 모두에게 같은 뜻이 되어 논문끼리 결과를 비교할 수 있다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>셋 다 <b>공유</b>를 전제로 합니다. 혼자 쓰는 평가는 측정은 되지만 방향과 소통은 안 됩니다. 그래서 좋은 벤치마크는 공개되고, 돌리기 쉽고, 해석이 같아야 합니다. 5절의 일곱 성질이 여기서 나옵니다.</span><span class="src">원본 슬라이드 p.27 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=27" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/13/slides/p028.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/13/slides/p028.jpg" alt="굿하트의 법칙과 그 예시들 (원본 슬라이드 p.28)" loading="lazy"></a><figcaption><b class="step-t">굿하트의 법칙</b><span class="cap-row"><span class="lbl">그림에서</span>인용: "관찰된 통계적 규칙성은 통제 목적으로 압력을 받으면 무너지는 경향이 있다." 흔히 쓰는 말: "지표가 목표가 되면 더는 좋은 지표가 아니다." 왼쪽 아래는 보트 경주 게임 화면, 가운데는 최적화를 계속할수록 처음에는 오르다 꺾이는 곡선들, 오른쪽: "에세이를 길이로 채점하면 긴 에세이를 얻을 뿐, 좋은 에세이를 얻는 건 아니다."</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>보트 게임 그림은 결승선 대신 점수 아이템만 빙빙 돌며 먹는 강화학습 에이전트로 유명한 사례로 보이고, 곡선은 대리 보상을 너무 세게 최적화하면 실제 성능이 꺾인다는 그림으로 보입니다(해설용 해석). 둘 다 같은 말을 합니다. 측정하는 숫자와 <b>진짜 원하는 것</b> 사이에는 늘 틈이 있고, 세게 밀수록 그 틈이 벌어집니다.</span><span class="src">원본 슬라이드 p.28 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=28" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
</div>
<button class="deep-close" type="button">▴ 접기</button>
</div>
</details>

언어 모델 평가의 역사를 잠깐 훑어보면 이렇습니다. 초기에는 언어학자들이 오래 연구해 온 과제를 가져다 썼습니다. 감성 분석, 개체명 인식, 질의응답(SQuAD). T5 이후로는 모든 과제를 `response = LM(prompt)`라는 한 가지 형태로 통일했고, 여러 과제를 묶은 대형 모음(GLUE, SuperGLUE, MMLU, BIG-bench, HELM)이 나왔습니다.

<details class="deep">
<summary><span class="deep-tag">깊이 보기</span><span class="deep-t">LM 평가의 흐름, 원본 네 장</span><span class="deep-m">슬라이드 4장</span></summary>
<div class="deep-body">
<p>언어학 과제에서 출발해 거대한 과제 묶음으로, 다시 더 어려운 질문으로 넘어간 흐름을 원본으로 봅니다.</p>
<div class="stepper">
<figure class="step"><a href="/assets/img/cs329z/13/slides/p006.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/13/slides/p006.jpg" alt="언어학 과제 목록 (원본 슬라이드 p.6)" loading="lazy"></a><figcaption><b class="step-t">언어학자들의 과제</b><span class="cap-row"><span class="lbl">그림에서</span>다섯 묶음의 과제 목록입니다. 순서 라벨링(품사 태깅, 개체명 인식, 청킹 …), 구문과 구조(구성 성분 파싱, 의존 파싱 …), 분류(감성 분석, 주제 분류, 스팸 탐지 …), 의미와 추출(단어 의미 구분, 관계 추출 …), 질의응답(추출형 QA, 열린 도메인 QA …). 아래: 이 과제들 상당수는 언어학자들이 오래 연구해 왔고, 초기 LM이 나오자 여러 개가 LM 성능을 재는 벤치마크로 쓰였다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>처음의 벤치마크는 LM을 위해 만든 게 아니었습니다. "언어를 이해한다는 건 무엇인가"를 쪼개 놓은 언어학의 문제들을 빌려 왔습니다. 각 과제가 언어 능력의 한 조각을 재는 셈입니다.</span><span class="src">원본 슬라이드 p.6 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=6" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/13/slides/p007.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/13/slides/p007.jpg" alt="SQuAD 예시 (원본 슬라이드 p.7)" loading="lazy"></a><figcaption><b class="step-t">응답 = LM(프롬프트)</b><span class="cap-row"><span class="lbl">그림에서</span>SQuAD 예시입니다. 맥락(위키백과 문단: 금문교는 샌프란시스코 만 입구에 걸린 현수교 …, 1937년에 개통 …), 질문("금문교는 몇 년에 개통했나?"), 정답(1937, answer_start: 249). 아래: 정확히 일치와 토큰 단위 F1로 정답 구간과 비교해 채점.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>이 시절 평가는 단순했습니다. 프롬프트를 넣고, 응답 하나를 받고, 정답과 비교합니다. 에이전트 평가와 비교하면 차이가 뚜렷합니다. 여기에는 <b>환경도, 여러 턴도, 행동도</b> 없습니다.</span><span class="src">원본 슬라이드 p.7 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=7" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/13/slides/p010.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/13/slides/p010.jpg" alt="대형 과제 모음 벤치마크들 (원본 슬라이드 p.10)" loading="lazy"></a><figcaption><b class="step-t">과제 묶음</b><span class="cap-row"><span class="lbl">그림에서</span>BIG-bench("Beyond the Imitation Game", Srivastava 2023), MMLU(Hendrycks 2021), HELM(Liang 2023), GLUE와 SuperGLUE(Wang 2019), SQuAD(Rajpurkar 2016) 논문 제목들이 모여 있습니다. 위 문장: 종합 평가를 위해 여러 자연어 과제를 묶은 대형 과제 모음이 나왔다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>과제 하나로는 모델 전체를 말할 수 없으니, 수십에서 수백 개 과제를 묶었습니다. GLUE가 9개 과제를 묶은 데서 시작해 BIG-bench는 200개가 넘는 과제로 커졌습니다(해설용 보충). "모델이 대략 얼마나 똑똑한가"를 숫자 하나로 말하고 싶었던 것입니다.</span><span class="src">원본 슬라이드 p.10 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=10" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/13/slides/p011.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/13/slides/p011.jpg" alt="더 어려운 평가 유형들 (원본 슬라이드 p.11)" loading="lazy"></a><figcaption><b class="step-t">더 어려운 질문으로</b><span class="cap-row"><span class="lbl">그림에서</span>네 질문과 유형: LM이 사람이 보는 시험을 잘 보나(SAT, AMC 12, AIME, GRE, APhO, 변호사 시험) ⇒ 시험 벤치마크. 열린 질문에 잘 답하고 여러 턴 대화를 잘하나 ⇒ 대화 벤치마크. 안전하게 행동하나(악의적 요청 거부, 사용자별 제약 존중) ⇒ 안전 벤치마크. 디지털/실제 환경과 여러 턴 상호작용하며 과제를 해내나 ⇒ <b>에이전트</b> 벤치마크.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>본문 표의 원본입니다. 질문이 바뀐 이유는 간단합니다. 모델이 옛 질문을 <b>다 풀어 버렸기</b> 때문입니다. 감성 분석을 99% 맞히는 모델에게 감성 분석을 더 물어봐야 알 게 없으니, 더 어렵고 더 넓은 질문으로 옮겨 갔습니다.</span><span class="src">원본 슬라이드 p.11 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=11" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
</div>
<button class="deep-close" type="button">▴ 접기</button>
</div>
</details>

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=14" target="_blank" rel="noopener"><img src="/assets/img/cs329z/13/p014.jpg" alt="MMLU: 57개 분야의 객관식 지식 문제 (원본 슬라이드 p.14)" loading="lazy"></a><figcaption>MMLU: 57개 분야의 객관식 지식 문제 · 출처: Stanford CS 329Z 13강 슬라이드 p.14 (Diyi Yang, Michael Ryan, John Yang) · 원 그림: Hendrycks et al. (2020) · <a href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=14" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

모델이 강해지면서 묻는 질문도 넓어졌습니다.

| 질문 | 유형 | 예 |
|---|---|---|
| 사람이 보는 시험을 잘 보나? | 시험형 | MMLU(57개 분야 객관식), MMLU-Pro(보기를 4개에서 10개로), GPQA, Humanity's Last Exam |
| 열린 질문과 긴 대화를 잘하나? | 대화형 | AlpacaEval, Chatbot Arena(승률, Elo 점수) |
| 안전하게 행동하나? | 안전형 | HarmBench, AIR-Bench(프롬프트 5,694개, 위험 범주 314개) |
| 환경 안에서 여러 턴에 걸쳐 일을 해내나? | **에이전트형** | 이번 강의의 주제 |

<details class="deep">
<summary><span class="deep-tag">깊이 보기</span><span class="deep-t">시험, 대화, 안전 벤치마크 원본</span><span class="deep-m">슬라이드 4장</span></summary>
<div class="deep-body">
<p>표에 나온 벤치마크 몇 개를 원본 그림으로 봅니다.</p>
<div class="stepper">
<figure class="step"><a href="/assets/img/cs329z/13/slides/p015.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/13/slides/p015.jpg" alt="MMLU와 MMLU-Pro 비교 (원본 슬라이드 p.15)" loading="lazy"></a><figcaption><b class="step-t">MMLU-Pro</b><span class="cap-row"><span class="lbl">그림에서</span>보기를 4개에서 10개로 늘리고 잡음 섞인 문제를 걸러 냈습니다. 왼쪽 막대: GPT-4o, Llama-3-70B-Instruct, Gemma-7B 모두 MMLU보다 MMLU-Pro 정확도가 크게 낮습니다. 가운데: 프롬프트를 바꿨을 때 점수 분포가 MMLU에서는 넓고 MMLU-Pro에서는 좁습니다. 오른쪽: CoT와 직접 답의 차이가 MMLU-Pro에서 더 큽니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>보기가 4개면 찍어도 25%, 10개면 10%입니다. 운으로 얻는 점수가 줄어 실력 차이가 더 잘 보입니다. 가운데 그림도 중요합니다. 프롬프트 문구에 따라 점수가 덜 흔들리니 <b>더 믿을 만한</b> 숫자가 됩니다.</span><span class="src">원본 슬라이드 p.15 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=15" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/13/slides/p017.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/13/slides/p017.jpg" alt="Humanity's Last Exam 예시 문제 (원본 슬라이드 p.17)" loading="lazy"></a><figcaption><b class="step-t">Humanity's Last Exam</b><span class="cap-row"><span class="lbl">그림에서</span>예시 문제 두 개입니다. 고전학: 로마 비석에 새겨진 라틴어 비문 사진을 주고 팔미라 문자로 된 부분의 번역을 묻습니다. 생태학: 벌새류의 한 종이 가진 특정 뼈에 붙은 힘줄 쌍의 개수를 묻습니다. 위: 객관식과 단답형 모두 있는, 더 어려운 시험.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>이름이 "인류의 마지막 시험"입니다. 각 분야 전문가들이 "최신 모델이 못 푸는 문제"만 골라 냈습니다. 시험 벤치마크가 포화될 때마다 더 어려운 시험이 나오는 흐름의 현재 끝자리입니다.</span><span class="src">원본 슬라이드 p.17 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=17" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/13/slides/p020.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/13/slides/p020.jpg" alt="Chatbot Arena 비교 화면과 승률 행렬 (원본 슬라이드 p.20)" loading="lazy"></a><figcaption><b class="step-t">Chatbot Arena</b><span class="cap-row"><span class="lbl">그림에서</span>왼쪽은 두 모델의 답을 나란히 보여 주고 사람이 고르는 화면, 오른쪽은 모델끼리 맞붙인 승률 행렬입니다. 위: AlpacaEval 방식을 실제 사용자의 프롬프트로 넓혔다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>정답이 없는 대화를 어떻게 채점할까요? <b>비교</b>로 합니다. "이 답이 몇 점인가"는 사람마다 기준이 달라도, "둘 중 어느 쪽이 나은가"는 비교적 일관되게 답합니다. 그 결과를 모아 Elo 점수를 냅니다.</span><span class="src">원본 슬라이드 p.20 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=20" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/13/slides/p023.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/13/slides/p023.jpg" alt="AIR-Bench 생성 과정과 위험 분류도 (원본 슬라이드 p.23)" loading="lazy"></a><figcaption><b class="step-t">AIR-Bench</b><span class="cap-row"><span class="lbl">그림에서</span>왼쪽은 데이터 생성과 평가 과정(씨앗 지시 → 생성 → 확장 → 범주별 평가 파이프라인), 오른쪽은 위험 범주를 여러 수준으로 나눈 원형 분류도입니다. 위: LM이 거부해야 할 프롬프트 5,694개, 위험 범주 314개.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>314개라는 범주 수가 핵심입니다. "해로운 요청"을 하나로 뭉뚱그리지 않고 정부 규정과 기업 정책에서 뽑은 세부 위험으로 쪼갰습니다. 그래야 "이 모델은 어느 범주에서 약한가"를 말할 수 있습니다.</span><span class="src">원본 슬라이드 p.23 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=23" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
</div>
<button class="deep-close" type="button">▴ 접기</button>
</div>
</details>

Elo 점수는 체스 등급과 같은 방식입니다. 두 모델을 맞붙여 이긴 쪽 점수를 올립니다. Chatbot Arena에서는 사람이 두 모델의 답 중 나은 쪽을 고릅니다.

## 3. 에이전트 벤치마크를 둘로 나눠 보기

에이전트 벤치마크는 일반 언어 모델 벤치마크와 무엇이 다를까요?

| | 언어 모델 벤치마크 | 에이전트 벤치마크 |
|---|---|---|
| 입력 | 프롬프트 | 과제와 환경 |
| 상호작용 | 응답 한 번 | 여러 턴 |
| 출력 | 텍스트 | 행동 기록(궤적)과 바뀐 환경 |

<details class="deep">
<summary><span class="deep-tag">깊이 보기</span><span class="deep-t">에이전트 벤치마크의 두 부분, 그림으로</span><span class="deep-m">슬라이드 3장</span></summary>
<div class="deep-body">
<p>본문 표의 원본과, 과제 정의를 한 장으로 그린 그림입니다.</p>
<div class="stepper">
<figure class="step"><a href="/assets/img/cs329z/13/slides/p030.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/13/slides/p030.jpg" alt="에이전트 벤치마크의 정의와 차이 (원본 슬라이드 p.30)" loading="lazy"></a><figcaption><b class="step-t">에이전트 벤치마크란</b><span class="cap-row"><span class="lbl">그림에서</span>정의: 에이전트 벤치마크는 시스템에게 <b>여러 단계에 걸쳐 환경에서 행동해</b> 과제를 이루게 하고, 그 결과를 채점한다. 다른 벤치마크와의 차이: 입력은 프롬프트가 아니라 과제와 행동할 환경, 상호작용은 응답 한 번이 아니라 행동과 관찰의 여러 턴, 출력은 텍스트가 아니라 궤적과 바뀐 환경.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>출력이 "바뀐 환경"이라는 점이 중요합니다. 채점할 것이 에이전트가 한 <b>말</b>이 아니라 에이전트가 세상에 남긴 <b>결과</b>입니다. 파일이 고쳐졌는지, 데이터베이스가 바뀌었는지를 봅니다.</span><span class="src">원본 슬라이드 p.30 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=30" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/13/slides/p032.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/13/slides/p032.jpg" alt="과제 정의와 평가 프로토콜 (원본 슬라이드 p.32)" loading="lazy"></a><figcaption><b class="step-t">두 부분</b><span class="cap-row"><span class="lbl">그림에서</span>에이전트 벤치마크는 두 큰 요소로 모델링할 수 있다. 1. 과제 정의: 풀어야 할 과제를 정한다. 2. 평가 프로토콜: LM 에이전트 시스템을 그 과제에 어떻게 돌릴지에 관한 에이전트별 매개변수.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>과제 정의는 <b>벤치마크를 만든 사람</b>이 정하고, 평가 프로토콜은 <b>돌리는 사람</b>이 지켜야 하는 약속입니다. 같은 SWE-bench라도 누가 어떻게 돌렸는지에 따라 숫자가 달라지는 이유가 이 구분에 있습니다.</span><span class="src">원본 슬라이드 p.32 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=32" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/13/slides/p033.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/13/slides/p033.jpg" alt="에이전트 벤치마크 흐름도 (원본 슬라이드 p.33)" loading="lazy"></a><figcaption><b class="step-t">한 장으로</b><span class="cap-row"><span class="lbl">그림에서</span>왼쪽에서 오른쪽으로: 문제 설명("이 명령을 돌리는데 ffmpeg -i input.mp4 -vf scale=1280:720 output.mp4, 1280x720이어야 할 출력이 너무 커요(1920x1080). 확인해 줄래요? parse_args.py를 보면 될지도") → 에이전트(읽음) → 환경(터미널, 브라우저, 시뮬레이터, 현실 세계, 행동하고 관찰을 받음) → 제출 → 검증(단위/E2E 테스트, 루브릭, 선호) → 통과 또는 실패.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>과제 정의의 세 요소(문제 설명, 환경, 검증)가 한 줄로 이어져 있습니다. 문제 설명은 "무엇을 해야 하는지"를 말하고, 환경은 "어디서 할지"를, 검증은 "됐는지"를 정합니다. 다음 세 장이 이 셋을 하나씩 펼칩니다.</span><span class="src">원본 슬라이드 p.33 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=33" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
</div>
<button class="deep-close" type="button">▴ 접기</button>
</div>
</details>

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=31" target="_blank" rel="noopener"><img src="/assets/img/cs329z/13/p031.jpg" alt="LM 벤치마크 vs. 에이전트 벤치마크 (원본 슬라이드 p.31)" loading="lazy"></a><figcaption>LM 벤치마크 vs. 에이전트 벤치마크 · 출처: Stanford CS 329Z 13강 슬라이드 p.31 (Diyi Yang, Michael Ryan, John Yang) · <a href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=31" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

강의는 에이전트 벤치마크를 두 부분으로 나눕니다. 이 구분이 이번 강의의 뼈대입니다.

**과제 정의**는 벤치마크가 스스로 정하는 부분입니다.

- **문제 설명**: 에이전트에게 무엇을 시키고, 어떤 결과물을 기대하는가.
- **환경**: 에이전트가 어디서 일하고, 처음에 어떤 자원을 받는가.
- **검증**: 결과를 어떻게 채점하는가.

<details class="deep">
<summary><span class="deep-tag">깊이 보기</span><span class="deep-t">과제 정의의 세 축</span><span class="deep-m">슬라이드 3장</span></summary>
<div class="deep-body">
<p>문제 설명, 환경, 검증 각각에서 벤치마크들이 어디쯤 있는지 봅니다.</p>
<div class="stepper">
<figure class="step"><a href="/assets/img/cs329z/13/slides/p034.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/13/slides/p034.jpg" alt="문제 설명의 스펙트럼 (원본 슬라이드 p.34)" loading="lazy"></a><figcaption><b class="step-t">문제 설명: 정확한 지시에서 열린 목표까지</b><span class="cap-row"><span class="lbl">그림에서</span>왼쪽 '완전히 명시된 지시'에서 오른쪽 '열린 목표'까지. WebShop("30달러보다 싼 글루텐 프리 간식 팩을 원해" → 품목 + 속성 + 가격), SWE-bench("separability_matrix가 중첩된 CompoundModels의 분리 가능성을 제대로 계산하지 않음" → 사람을 위해 쓴 실제 버그 보고), τ-bench(사용자: "안녕하세요, 최근 주문에 도움이 필요해요" → 목표가 시뮬레이션 사용자 안에 숨어 있다가 턴마다 드러남), CodeClash("아레나에서 이기도록 코드베이스를 개선하라" → 목표만 있고 단계는 없음).</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>오른쪽으로 갈수록 에이전트가 <b>스스로 알아내야 할 것</b>이 늘어납니다. WebShop은 조건이 다 주어지고, τ-bench는 대화로 캐내야 하고, CodeClash는 무엇을 고칠지부터 정해야 합니다. 실제 업무는 대개 오른쪽에 가깝습니다.</span><span class="src">원본 슬라이드 p.34 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=34" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/13/slides/p035.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/13/slides/p035.jpg" alt="환경의 스펙트럼 (원본 슬라이드 p.35)" loading="lazy"></a><figcaption><b class="step-t">환경: 추상에서 현실까지</b><span class="cap-row"><span class="lbl">그림에서</span>왼쪽 '추상/시뮬레이션'에서 오른쪽 '현실'까지. TextWorld(텍스트 게임, 초기 자산: 방 설명 + 소지품), WebShop(모의 상점, 검색 페이지 + 상품 목록), WebArena(실제 사이트를 직접 띄운 복사본, 브라우저 + 사이트 홈페이지), SWE-bench / Terminal-Bench(Docker 컨테이너, 실제 저장소나 셸 + 도구), OSWorld(전체 OS 가상 머신, 데스크톱 + 실제 앱).</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>현실에 가까울수록 결과를 믿을 수 있지만, 돌리기 무겁고 재현하기 어렵습니다. 텍스트 게임은 1초에 수천 번 돌릴 수 있지만, OS 가상 머신은 한 번 띄우는 데도 시간이 듭니다. 벤치마크마다 이 줄의 어디에 설지 고른 것입니다.</span><span class="src">원본 슬라이드 p.35 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=35" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/13/slides/p036.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/13/slides/p036.jpg" alt="검증 방식의 네 칸 분류 (원본 슬라이드 p.36)" loading="lazy"></a><figcaption><b class="step-t">검증: 네 칸</b><span class="cap-row"><span class="lbl">그림에서</span>행은 이진(통과/실패)과 연속(부분 점수), 열은 정적(고정된 기준과 비교)과 상대적(다른 에이전트나 사람과 비교)입니다. 이진·정적: 답 일치(BrowseComp), 단위 테스트(SWE-bench, Terminal-Bench), 상태 검사(WebArena, OSWorld, τ-bench). 이진·상대적: 승/패/무(CodeClash, Elo로 집계). 연속·정적: 부분 점수(WebShop 속성 일치), 점수/결과 값(TextWorld 게임 점수, Vending-Bench 순자산). 연속·상대적: 기준 대비 정규화(AIRS-bench 대 사람 SOTA). 오른쪽에 Terminal-Bench 4.0과 SWE-Efficiency 순위표가 있습니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>가장 많은 벤치마크가 왼쪽 위(이진·정적)에 있습니다. 채점이 가장 쉽고 분명하니까요. 하지만 과제가 열릴수록 다른 칸으로 옮겨 가야 합니다. "자판기를 잘 운영했나"는 통과/실패로 말하기 어렵고, 순자산 같은 연속 값이 필요합니다.</span><span class="src">원본 슬라이드 p.36 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=36" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
</div>
<button class="deep-close" type="button">▴ 접기</button>
</div>
</details>

**평가 프로토콜**은 그 벤치마크 위에서 에이전트를 어떻게 돌릴지에 관한 약속입니다.

- 과제마다 **몇 번** 시도하는가.
- 한 번의 실행은 **언제 끝나는가**. 최대 턴 수, 시간, 연산 예산으로 끊는지, 에이전트가 스스로 멈추는지.
- **모델 설정**(추론 노력, 온도)은 무엇인가.
- **하네스**는 고정인가, 각자 가져오는가. 어떤 도구와 인터넷 접근을 허용하는가.
- 여러 실행 결과를 **어떻게 합치는가**. 비용, 턴 수, 토큰 수도 보고하는가.

같은 시험지라도 시험 시간이 1시간인지 3시간인지, 계산기를 허용하는지에 따라 점수가 달라지는 것과 같습니다. 강의 일정표에 나온 4-튜플(요청, 환경, 종료 조건, 채점기)은 이 그림을 줄인 것입니다. 요청은 문제 설명, 환경은 환경, 종료 조건은 프로토콜의 일부, 채점기는 검증에 해당합니다. 10강의 Terminal-Bench 과제 폴더(지시문, Dockerfile, 테스트)와 그대로 겹칩니다.

<details class="deep">
<summary><span class="deep-tag">깊이 보기</span><span class="deep-t">평가 프로토콜 원본</span><span class="deep-m">슬라이드 1장</span></summary>
<div class="deep-body">
<p>본문 목록의 원본입니다.</p>
<div class="stepper">
<figure class="step"><a href="/assets/img/cs329z/13/slides/p037.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/13/slides/p037.jpg" alt="평가 프로토콜의 매개변수 (원본 슬라이드 p.37)" loading="lazy"></a><figcaption><b class="step-t">벤치마크에 묶이지 않는 매개변수</b><span class="cap-row"><span class="lbl">그림에서</span>과제마다 시도/롤아웃/실행을 몇 번 하나? 롤아웃은 어떻게 끝나나(최대 턴 수, 실제 시간, 연산 예산, 에이전트 스스로)? LM 설정(추론 노력, 온도)은? 하네스는 고정인가 각자 가져오나, 어떤 도구를 허용하나, 인터넷은? 실행 결과를 어떻게 모으나, 어떤 차원(비용, 턴, 토큰)을 보고하나?</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>이 다섯 질문의 답이 다르면 같은 벤치마크라도 <b>다른 시험</b>입니다. 예를 들어 5번 시도해 한 번만 맞혀도 통과로 치면(best of 5) 점수가 크게 오릅니다. 6절의 공정성 예시가 바로 이 차이를 숫자로 보여 줍니다.</span><span class="src">원본 슬라이드 p.37 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=37" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
</div>
<button class="deep-close" type="button">▴ 접기</button>
</div>
</details>

## 4. 대표 에이전트 벤치마크 12개

강의는 사례 12개를 하나씩 소개합니다. 도메인별로 묶으면 이렇습니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=42" target="_blank" rel="noopener"><img src="/assets/img/cs329z/13/p042.jpg" alt="SWE-bench: 실제 GitHub 이슈를 저장소의 단위 테스트로 채점 (원본 슬라이드 p.42)" loading="lazy"></a><figcaption>SWE-bench: 실제 GitHub 이슈를 저장소의 단위 테스트로 채점 · 출처: Stanford CS 329Z 13강 슬라이드 p.42 (Diyi Yang, Michael Ryan, John Yang) · 원 그림: Jimenez et al. (2023) · <a href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=42" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

| 도메인 | 벤치마크 | 설계에서 볼 점 |
|---|---|---|
| 텍스트 게임 | TextWorld, ALFWorld | 과제를 절차적으로 생성. ALFWorld는 3D 가정 시뮬레이터를 텍스트로 옮긴 판 |
| 웹 | WebShop, WebArena, BrowseComp | 모의 쇼핑몰 → 실제 사이트를 직접 띄운 환경 → 열린 웹. BrowseComp는 **찾기는 어렵고 답 확인은 쉬운** 질문으로 구성 |
| 컴퓨터 사용 | OSWorld | 스크린샷을 보고 조작하고, 끝난 뒤 시스템 상태를 검사 |
| 코딩 | SWE-bench, Terminal-Bench, CodeClash | 실제 GitHub 이슈를 저장소 테스트로 채점 / 과제마다 Docker 환경(Merrill 2026, 과제 89개) / 지시 대신 목표를 주고 에이전트끼리 토너먼트 |
| 사용자 상호작용 | τ-bench | LLM이 고객 역할을 맡고, 끝난 뒤 데이터베이스 상태를 정답과 비교 |
| 장기 운영 | VendingBench | 자판기 사업을 여러 날 운영하고 **최종 순자산**으로 채점 |
| 연구 | AIRS-bench | ML 연구 과제 20개를 아이디어부터 실험까지 수행하고 사람의 최고 기록(SOTA)과 비교 |

<details class="deep">
<summary><span class="deep-tag">깊이 보기</span><span class="deep-t">벤치마크 11개, 원본 슬라이드로</span><span class="deep-m">슬라이드 11장</span></summary>
<div class="deep-body">
<p>표에 나온 벤치마크들을 원본 슬라이드 순서대로 봅니다(SWE-bench는 본문 그림에 있습니다).</p>
<div class="stepper">
<figure class="step"><a href="/assets/img/cs329z/13/slides/p039.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/13/slides/p039.jpg" alt="TextWorld 게임 예시와 구조 (원본 슬라이드 p.39)" loading="lazy"></a><figcaption><b class="step-t">TextWorld</b><span class="cap-row"><span class="lbl">그림에서</span>텍스트 어드벤처 게임을 절차적으로 생성하는 샌드박스입니다. 왼쪽 예: "부엌에 있다. 닫힌 냉장고와 카운터가 보인다. 열린 문이 동쪽으로 이어진다." &gt; open fridge &gt; take carrot &gt; go east &gt; … "점수가 1점 올랐다." 오른쪽: 지식 베이스와 테마에서 게임을 생성하고, 에이전트가 게임 엔진과 상호작용하는 구조.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>"절차적 생성"은 규칙으로 게임을 무한히 찍어 낸다는 뜻입니다. 시험 문제가 고갈되지 않고, 외워서 풀 수도 없습니다. 대신 현실과는 거리가 멉니다.</span><span class="src">원본 슬라이드 p.39 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=39" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/13/slides/p040.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/13/slides/p040.jpg" alt="ALFWorld의 텍스트 버전과 3D 버전 (원본 슬라이드 p.40)" loading="lazy"></a><figcaption><b class="step-t">ALFWorld</b><span class="cap-row"><span class="lbl">그림에서</span>"깨끗한 머그를 커피 머신에 넣어라" 같은 가사 과제를 3D 시뮬레이터(ALFRED)와 짝을 이루는 텍스트 게임으로 푸는 환경입니다. 왼쪽은 텍스트 버전("방 한가운데 있다. 둘러보니 … 캐비닛 …가 보인다. 할 일: 팬을 식탁에 놓아라"), 가운데는 같은 장면의 3D 화면입니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>텍스트에서 먼저 계획을 익히고 3D 세계로 옮기려는 설계입니다. 에이전트 연구 초기에 ReAct 같은 방법을 시험하는 단골 환경이었습니다.</span><span class="src">원본 슬라이드 p.40 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=40" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/13/slides/p041.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/13/slides/p041.jpg" alt="WebShop 과제와 화면 (원본 슬라이드 p.41)" loading="lazy"></a><figcaption><b class="step-t">WebShop</b><span class="cap-row"><span class="lbl">그림에서</span>모의 쇼핑몰에서 사용자 지시에 맞는 상품을 사는 과제입니다. 왼쪽 표는 행동 종류(search, choose), 가운데는 사용자 지시와 검색 → 결과 → 상품 상세 → 구매 흐름, 오른쪽은 HTML 모드와 단순 모드 화면입니다. 위: 산 상품이 지시와 얼마나 맞는지로 채점.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>검증이 연속 점수입니다. 속성 몇 개, 가격 조건, 옵션이 맞았는지를 비율로 계산하니, 완벽하지 않아도 부분 점수를 받습니다.</span><span class="src">원본 슬라이드 p.41 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=41" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/13/slides/p043.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/13/slides/p043.jpg" alt="WebArena 예시 과제 (원본 슬라이드 p.43)" loading="lazy"></a><figcaption><b class="step-t">WebArena</b><span class="cap-row"><span class="lbl">그림에서</span>쇼핑, 포럼, GitLab, 지도 같은 실제 사이트의 복사본을 직접 띄워 놓은 환경입니다. 예: "피츠버그의 모든 미술관을 방문하는 효율적인 일정을 짜고, 최소 운전 거리로 'awesome-northeast-us-travel' 저장소에 기록하라." 에이전트는 미술관을 검색하고, 지도에서 경로를 찾고, GitLab 저장소의 README를 고칩니다. 위: 결과로 채점.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>한 과제가 <b>여러 사이트를 넘나듭니다</b>. 위키에서 찾고, 지도에서 계산하고, GitLab에 씁니다. 그리고 사이트를 직접 띄웠으니 매번 같은 상태에서 시작할 수 있습니다. 실제 웹의 현실성과 재현성을 함께 잡으려는 설계입니다.</span><span class="src">원본 슬라이드 p.43 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=43" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/13/slides/p044.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/13/slides/p044.jpg" alt="τ-bench 설정과 예시 (원본 슬라이드 p.44)" loading="lazy"></a><figcaption><b class="step-t">τ-bench</b><span class="cap-row"><span class="lbl">그림에서</span>고객 서비스 에이전트가 도메인 정책을 지키며 LLM이 흉내 내는 사용자와 대화합니다. 왼쪽은 설정과 τ-airline 예시 궤적, 오른쪽은 주문 데이터와 정책 문서, 도구 정의입니다. 위: 최종 데이터베이스 상태로 채점.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>11강에서 본 것과 같은 그림입니다. 여기서 강조점은 문제 설명의 위치입니다. 목표가 사용자 LLM의 머릿속에 있다가 대화를 통해 조금씩 드러납니다.</span><span class="src">원본 슬라이드 p.44 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=44" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/13/slides/p045.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/13/slides/p045.jpg" alt="Terminal-Bench 과제 구조 (원본 슬라이드 p.45)" loading="lazy"></a><figcaption><b class="step-t">Terminal-Bench</b><span class="cap-row"><span class="lbl">그림에서</span>실제 업무에서 가져온 어려운 과제 89개를 터미널에서만 풀고, 과제마다 Docker 환경과 테스트가 있습니다. 그림 2: 과제는 지시문, Dockerfile, 테스트 묶음, 오라클 풀이로 구성되고, 에이전트가 컨테이너 안에서 실행한 뒤 테스트를 복사해 넣고 실행합니다(예: 5 통과, 2 실패).</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>10강 연사들의 벤치마크입니다. "테스트를 나중에 복사해 넣는다"는 점이 10강의 격리 원칙과 같습니다. 에이전트가 일하는 동안 테스트는 컨테이너 안에 없습니다.</span><span class="src">원본 슬라이드 p.45 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=45" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/13/slides/p046.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/13/slides/p046.jpg" alt="OSWorld 과제와 평가 흐름 (원본 슬라이드 p.46)" loading="lazy"></a><figcaption><b class="step-t">OSWorld</b><span class="cap-row"><span class="lbl">그림에서</span>전체 운영체제에서 여러 앱을 넘나드는 실제 데스크톱 과제를 스크린샷을 보며 풉니다. 표 1은 과제 지시와 평가 스크립트 예시(예: 스프레드시트, 브라우저, 메일), 가운데는 실제 화면들, 아래는 과제 초기 상태 설정 → 에이전트 → 최종 상태 검사 흐름입니다. 위: 최종 시스템 상태를 검사해 채점.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>과제마다 <b>전용 평가 스크립트</b>가 붙어 있다는 게 특징입니다. 파일이 저장됐는지, 설정이 바뀌었는지를 스크립트가 직접 확인합니다. 화면을 사람이 보고 판정하지 않으니 대량으로 돌릴 수 있습니다.</span><span class="src">원본 슬라이드 p.46 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=46" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/13/slides/p047.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/13/slides/p047.jpg" alt="CodeClash의 편집과 경쟁 단계 (원본 슬라이드 p.47)" loading="lazy"></a><figcaption><b class="step-t">CodeClash</b><span class="cap-row"><span class="lbl">그림에서</span>에이전트가 여러 라운드의 토너먼트에서 자기 코드베이스를 고친 뒤, 코드 아레나에서 맞붙습니다. 편집 단계(에이전트가 로그를 읽고 main.py를 고침) → 경쟁 단계(아레나에서 대결, 승자와 로그) → 15라운드 반복. 오른쪽 표는 아레나별 Elo 점수(Claude Sonnet 4.5, GPT-5, o3 등)입니다. 위: 목표만 주고 지시는 주지 않는다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>강사 John Yang의 벤치마크입니다. 정답이 정해져 있지 않고 <b>상대가 있다</b>는 점이 다른 벤치마크와 다릅니다. 상대가 강해지면 나도 더 좋아져야 하니, 쉽게 포화되지 않습니다.</span><span class="src">원본 슬라이드 p.47 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=47" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/13/slides/p048.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/13/slides/p048.jpg" alt="BrowseComp 예시 문제와 주제 분포 (원본 슬라이드 p.48)" loading="lazy"></a><figcaption><b class="step-t">BrowseComp</b><span class="cap-row"><span class="lbl">그림에서</span>왼쪽은 예시 문제 두 개입니다. 둘 다 여러 조건을 겹겹이 달아, 조건을 하나씩 좁혀 가며 검색해야 답이 나오는 문제입니다. 오른쪽 원그래프는 주제 분포(TV 쇼와 영화, 기타, 과학과 기술, 미술, 역사, 스포츠, 음악, 비디오 게임, 지리, 정치)입니다. 위: 찾기는 끈질기고 창의적인 검색이 필요할 만큼 어렵지만 확인은 쉬운 희귀한 사실.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>"찾기는 어렵고 확인은 쉬운" 문제는 채점에 이상적입니다. 답은 짧은 문자열 하나라 일치만 보면 되지만, 거기까지 가려면 수십 번 검색해야 합니다. 11강에서 Opus 4.6이 이 벤치마크를 "알아챈" 사례도 함께 떠올려 보세요.</span><span class="src">원본 슬라이드 p.48 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=48" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/13/slides/p049.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/13/slides/p049.jpg" alt="VendingBench 구조와 결과 (원본 슬라이드 p.49)" loading="lazy"></a><figcaption><b class="step-t">VendingBench</b><span class="cap-row"><span class="lbl">그림에서</span>여러 날에 걸쳐 시뮬레이션 자판기 사업을 운영합니다. 원격 도구(이메일 보내기와 읽기, 인터넷 검색, 순자산 확인)와 자판기 도구(재고 채우기, 가격 정하기, 재고 보기, 현금 걷기)를 쓰고, 메인 에이전트와 서브 에이전트가 나눠 일합니다. 채점: 순자산, 판매 수량, 도구 사용. 오른쪽에 모델별 결과 표와 순자산 곡선이 있습니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>과제가 <b>며칠</b>입니다. 한 번 잘못된 결정(재고를 너무 많이 산다)이 며칠 뒤에 돈 문제로 돌아옵니다. 긴 시간 동안 일관되게 판단하는 능력을 재는 몇 안 되는 벤치마크입니다.</span><span class="src">원본 슬라이드 p.49 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=49" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/13/slides/p050.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/13/slides/p050.jpg" alt="AIRS-bench 과제 구조 (원본 슬라이드 p.50)" loading="lazy"></a><figcaption><b class="step-t">AIRS-bench</b><span class="cap-row"><span class="lbl">그림에서</span>최신 논문에서 가져온 ML 연구 과제 20개입니다. 그림 1: 과제는 문제, 데이터셋, 지표로 정해지고(예: 텍스트 유사도, SICK 데이터셋, 스피어먼 상관), 에이전트가 연구, 계획, 설계, 학습, 디버그, 평가를 거쳐 해법을 내면 점수를 매겨 SOTA와 비교합니다. 위: 기준 코드 없이 아이디어부터 실험까지, 사람 SOTA와 비교해 채점.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>검증이 "사람 최고 기록 대비 몇 %"입니다. 정답이 없는 연구 과제를 채점하는 방법으로, 기준점을 사람의 실적에 두었습니다. 9강의 Autoresearch를 벤치마크로 만든 셈입니다(해설용 연결).</span><span class="src">원본 슬라이드 p.50 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=50" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
</div>
<button class="deep-close" type="button">▴ 접기</button>
</div>
</details>

표를 위에서 아래로 읽으면 흐름이 보입니다. 과제는 점점 **길어지고**, 정답이 **열려 있고**, 구체적인 지시 대신 **목표만** 주어집니다. 채점도 "출력 텍스트가 정답과 같은가"에서 "환경의 최종 상태가 목표를 만족하는가"로 옮겨 갔습니다. VendingBench가 상징적입니다. 자판기를 며칠 운영해 보고 통장 잔고로 점수를 매깁니다. 정답이라는 개념 자체가 없습니다.

## 5. 좋은 벤치마크의 일곱 가지 성질

강의는 좋은 벤치마크를 이렇게 정의합니다. **내 모델이 무엇을 할 수 있고 무엇을 못 하는지 남에게 알리는 수단.** 그러니 남이 최대한 쉽게 돌릴 수 있어야 합니다. 슬라이드는 성질마다 스스로 물어볼 질문을 붙였는데, "돌리기 쉬움"의 질문이 인상적입니다. "같은 수업 친구가 오후 한나절에 돌릴 수 있는가?"

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=56" target="_blank" rel="noopener"><img src="/assets/img/cs329z/13/p056.jpg" alt="좋은 벤치마크의 성질 중 변별력 (원본 슬라이드 p.56)" loading="lazy"></a><figcaption>좋은 벤치마크의 성질 중 변별력 · 출처: Stanford CS 329Z 13강 슬라이드 p.56 (Diyi Yang, Michael Ryan, John Yang) · <a href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=56" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

| 성질 | 뜻 | 흔한 실패 |
|---|---|---|
| 도전적 | 모델 간 능력 차이가 드러날 만큼 어려움 | 나오자마자 모두 만점에 가까워짐(포화) |
| 자연스러움 | 사람들이 실제로 시키고 싶은 일 | 어렵게 만들려고 만든 인공 과제 |
| 변별력 | 모델 사이의 작은 차이도 드러냄 | 모두 비슷한 점수 |
| 돌리기 쉬움 | 스크립트 하나, 요구 사항 명시, 명령줄로 설정 | 재현하는 데 며칠 |
| 검증하기 쉬움 | 문제없이 돌아가고 쓸모 있는 지표가 나옴 | 채점이 주관적이거나 느림 |
| 해석 가능 | 궤적을 보고 왜 실패했는지 알 수 있음 | 점수만 나옴 |
| 내구성 | 정답 유출(오염)과 조작에 강하고 보상 해킹이 안 됨 | 외워서 풀림 |

강의는 두 가지를 덧붙입니다.

**첫째, 이 성질들은 서로 부딪칩니다.** 강의의 예를 보겠습니다. "좋은 TV 드라마 대본을 써라." 도전적이고 자연스럽습니다. 그런데 채점은 어떻게 할까요? LLM 심판은 긴 글과 자기 문체를 편애합니다. 실제 시청률은 마케팅 영향을 받는 데다 데이터 하나 얻는 데 몇 달이 걸립니다. 수상 여부는 주관적이고 드뭅니다. 일곱 성질을 모두 만족하는 벤치마크는 거의 없습니다.

<details class="deep">
<summary><span class="deep-tag">깊이 보기</span><span class="deep-t">일곱 성질, 원본으로 보기</span><span class="deep-m">슬라이드 6장</span></summary>
<div class="deep-body">
<p>본문 표의 성질 중 그림이 있는 여섯을 원본으로 봅니다.</p>
<div class="stepper">
<figure class="step"><a href="/assets/img/cs329z/13/slides/p054.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/13/slides/p054.jpg" alt="벤치마크의 쓸모 있는 창 (원본 슬라이드 p.54)" loading="lazy"></a><figcaption><b class="step-t">도전적: 쓸모 있는 창</b><span class="cap-row"><span class="lbl">그림에서</span>가로축은 벤치마크 출시부터 포화까지의 시간, 세로축은 최고 점수입니다. S자 곡선 중 가운데 초록 구간에 '쓸모 있는 창'이라고 적혀 있습니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>출시 직후(왼쪽)에는 모두 거의 0점이라 비교가 안 되고, 포화되면(오른쪽) 모두 거의 만점이라 역시 비교가 안 됩니다. 벤치마크가 정보를 주는 건 <b>가운데 구간</b>뿐입니다. 그래서 벤치마크에는 수명이 있습니다.</span><span class="src">원본 슬라이드 p.54 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=54" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/13/slides/p055.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/13/slides/p055.jpg" alt="자연스러운 과제와 꾸민 과제 비교 (원본 슬라이드 p.55)" loading="lazy"></a><figcaption><b class="step-t">자연스러움: 실제 일 대 꾸민 문제</b><span class="cap-row"><span class="lbl">그림에서</span>자연스러운 예: "astropy의 이 GitHub 이슈를 해결해 줘"(SWE-bench), "내 항공 정책을 바꿔 줘"(τ-bench), "이 코딩 세션을 이어서 해 줘"(SWE-Together). 꾸민 예: "세 번째 단어마다 뒤집고 길이순으로 정렬"(합성 퍼즐), "50×50 무작위 기호 격자 탐색"(장난감 환경), "맥락 없이 4지선다 상식 문제"(시험 형식).</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>오른쪽 문제들도 어렵긴 합니다. 하지만 그걸 잘 푼다고 실제 일을 잘한다는 보장은 없습니다. 벤치마크 점수가 오를 때 <b>사람들이 원하는 능력</b>도 함께 오르려면, 과제가 실제 일과 닮아야 합니다.</span><span class="src">원본 슬라이드 p.55 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=55" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/13/slides/p057.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/13/slides/p057.jpg" alt="벤치마크 실행 명령 예시 (원본 슬라이드 p.57)" loading="lazy"></a><figcaption><b class="step-t">돌리기 쉬움</b><span class="cap-row"><span class="lbl">그림에서</span>왼쪽 예: python -m swebench.harness.run_evaluation --dataset_name princeton-nlp/SWE_bench_Verified --predictions_path preds.jsonl --run_id my_run. 오른쪽 예: uv run harbor run --path tasks/model-extraction-relu-logits --agent mini-swe-agent --model &lt;MODEL&gt; --env-file .env --n-attempts 1 … 원칙: 모든 걸 준비하는 스크립트 하나, 시스템 요구 사항 명시, 설정은 코드 수정 없이 명령줄로.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>명령 한 줄로 돌릴 수 있어야 다른 사람이 씁니다. 돌리기 어려운 벤치마크는 아무리 좋아도 <b>인용되지 않습니다</b>. 10강의 Harbor가 이 문제를 풀려고 만든 도구입니다.</span><span class="src">원본 슬라이드 p.57 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=57" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/13/slides/p058.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/13/slides/p058.jpg" alt="TV 드라마 대본을 채점하는 세 방법 (원본 슬라이드 p.58)" loading="lazy"></a><figcaption><b class="step-t">검증하기 쉬움</b><span class="cap-row"><span class="lbl">그림에서</span>"정말 좋은 TV 드라마를 써라"를 채점하는 세 방법. LLM 심판(루브릭으로 대본 채점): 길이와 자기 스타일을 선호, 조작 가능, 프롬프트와 심판에 따라 달라짐. 실제 평가(공개해서 시청률, 유지율 측정): 마케팅에 휘둘림, 공개당 샘플 하나, 데이터 하나에 몇 달. 휴리스틱(대리 지표: 수상, 평론가 점수): 주관적이고 심사위원이 적음, 승자가 드묾, 결과가 늦음.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>도전적이고 자연스러운 과제는 대개 검증이 어렵습니다. 세 방법 모두 빨간 단점이 셋씩 있습니다. 이 충돌 때문에 실제 벤치마크는 "테스트로 확인할 수 있는" 과제 쪽으로 쏠리고, 그만큼 자연스러움을 조금 포기합니다.</span><span class="src">원본 슬라이드 p.58 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=58" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/13/slides/p059.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/13/slides/p059.jpg" alt="궤적으로 실패 원인 찾기 (원본 슬라이드 p.59)" loading="lazy"></a><figcaption><b class="step-t">해석 가능</b><span class="cap-row"><span class="lbl">그림에서</span>왼쪽은 궤적 화면, 오른쪽은 단계 요약입니다. Step 1 이슈 읽기, Step 2 관련 파일 찾기, <b>Step 3 엉뚱한 함수 수정</b>(빨강), Step 4 테스트 실행: 1개 실패, <b>Step 5 그래도 제출</b>(빨강).</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>점수만 보면 "실패" 한 단어지만, 궤적을 보면 <b>어디서</b> 틀렸는지 압니다. 파일은 잘 찾았는데 함수를 잘못 골랐고, 테스트가 실패했는데 무시했습니다. 고쳐야 할 곳이 두 군데로 좁혀집니다.</span><span class="src">원본 슬라이드 p.59 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=59" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/13/slides/p060.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/13/slides/p060.jpg" alt="벤치마크 내구성을 지키는 세 방법 (원본 슬라이드 p.60)" loading="lazy"></a><figcaption><b class="step-t">내구성</b><span class="cap-row"><span class="lbl">그림에서</span>세 방법: 비공개 테스트 세트(테스트 일부를 공개하지 않음, 예: HLE 비공개 분할), 과제 갱신(학습 데이터 마감일 이후의 새 과제 추가, 예: SWE-bench-Live, LiveCodeBench), 튼튼한 채점기(지름길을 막고 테스트를 강화, 예: SWE-bench Verified).</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>앞의 둘은 <b>외워서 풀기</b>(오염)를 막고, 셋째는 <b>속여서 풀기</b>(해킹)를 막습니다. 11강과 12강에서 본 사례들이 왜 이 세 가지가 필요한지 보여 줍니다.</span><span class="src">원본 슬라이드 p.60 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=60" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
</div>
<button class="deep-close" type="button">▴ 접기</button>
</div>
</details>

**둘째, 벤치마크도 소프트웨어처럼 계속 고쳐집니다.** 제안되고, 쓰이면서 손질되고, 모델들이 다 풀게 되면(포화) 더 어려운 것으로 바뀝니다.

| 분야 | 계보 |
|---|---|
| 시험 | MMLU → MMLU-Pro → GPQA → HLE |
| 수학 | GSM8K → MATH → AIME → FrontierMath |
| 대화 | MT-Bench → AlpacaEval LC → Arena-Hard |
| 코딩 | SWE-bench Verified → Multilingual → Pro → DeepSWE |
| 웹 | WebShop → WebArena → OSWorld → BrowseComp |
| 터미널 | Terminal-Bench 1.0 → 2.1 → 4.0 |
| 도구 사용 | ToolEmu → τ-bench → τ²-bench |

<details class="deep">
<summary><span class="deep-tag">깊이 보기</span><span class="deep-t">생애 주기와 체크리스트</span><span class="deep-m">슬라이드 2장</span></summary>
<div class="deep-body">
<p>본문 계보표의 원본과, 좋은 벤치마크 체크리스트입니다.</p>
<div class="stepper">
<figure class="step"><a href="/assets/img/cs329z/13/slides/p061.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/13/slides/p061.jpg" alt="벤치마크 생애 주기와 분야별 계보 (원본 슬라이드 p.61)" loading="lazy"></a><figcaption><b class="step-t">제안 ⇒ 손질 ⇒ 포화 ⇒ 교체</b><span class="cap-row"><span class="lbl">그림에서</span>분야별 계보: 시험 MMLU ⇒ MMLU-Pro ⇒ GPQA ⇒ HLE, 수학 GSM8K ⇒ MATH ⇒ AIME ⇒ FrontierMath, 대화 MT-Bench ⇒ AlpacaEval(길이 보정) ⇒ Arena-Hard, 코딩 SWE-bench Verified ⇒ Multilingual ⇒ Pro ⇒ DeepSWE, CUA/웹 WebShop ⇒ WebArena ⇒ OSWorld ⇒ BrowseComp, 터미널 Terminal-Bench 1.0 ⇒ 2.1 ⇒ 4.0, 도구 사용/고객 서비스 ToolEmu ⇒ τ-bench ⇒ τ²-bench.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>AlpacaEval의 "길이 보정"이 '손질' 단계의 좋은 예입니다. 심판이 긴 답을 선호한다는 게 밝혀지자 길이 효과를 빼는 판을 냈습니다. 벤치마크는 버그가 발견되면 고치고, 다 풀리면 다음 세대에 자리를 넘깁니다.</span><span class="src">원본 슬라이드 p.61 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=61" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/13/slides/p062.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/13/slides/p062.jpg" alt="좋은 벤치마크 체크리스트 (원본 슬라이드 p.62)" loading="lazy"></a><figcaption><b class="step-t">좋은 벤치마크 체크리스트</b><span class="cap-row"><span class="lbl">그림에서</span>도전적: 모델이 나아질 여지가 있나? 자연스러움: 실제 일을 반영하나? 변별력: 신경 쓰는 시스템들을 구분하나? 돌리기 쉬움: 같은 반 친구가 오후 한나절에 돌릴 수 있나? 검증하기 쉬움: 자동으로, 올바르게 검증되나? 해석 가능: 에이전트가 실패하면 이유를 알 수 있나? 내구성: 지름길과 오염에 강한가?</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>"같은 반 친구가 오후 한나절에"라는 기준이 구체적이라 좋습니다. 자기 벤치마크를 만든다면 이 일곱 질문을 하나씩 던져 보면 됩니다. 모두 '예'일 수는 없으니, 어느 것을 포기했는지 <b>알고 있는 것</b>이 중요합니다.</span><span class="src">원본 슬라이드 p.62 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=62" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
</div>
<button class="deep-close" type="button">▴ 접기</button>
</div>
</details>

## 6. 믿을 수 있는 점수

좋은 벤치마크가 과제 정의의 문제라면, 믿을 수 있는 점수는 **프로토콜을 지키는** 문제입니다. 벤치마크가 아무리 좋아도 돌리는 방식이 제각각이면 숫자를 비교할 수 없습니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=64" target="_blank" rel="noopener"><img src="/assets/img/cs329z/13/p064.jpg" alt="믿을 수 있는 점수: 공정, 재현 가능, 투명, 정직 (원본 슬라이드 p.64)" loading="lazy"></a><figcaption>믿을 수 있는 점수: 공정, 재현 가능, 투명, 정직 · 출처: Stanford CS 329Z 13강 슬라이드 p.64 (Diyi Yang, Michael Ryan, John Yang) · <a href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=64" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

| 조건 | 해야 할 일 | 하지 말아야 할 일 |
|---|---|---|
| 공정 | 벤치마크가 정한 스캐폴드, 도구, 예산, 모델 설정, 시도 횟수, 인터넷 접근을 따름 | 다르게 돌리고 밝히지 않기 |
| 재현 가능 | 모델 스냅샷, 하네스, 데이터셋, 이미지 버전을 고정하고 기록 | "최신 버전"으로 돌리기 |
| 투명 | 실행 횟수, 오차 막대, 비용, 설정, 제외한 과제를 보고 | 숫자 하나만 보고 |
| 정직 | 테스트 세트는 측정에만 씀 | 테스트 세트로 튜닝, 운 좋은 실행만 보고, 보고한 것과 다른 시스템 배포 |

투명성 예시를 보면 왜 중요한지 실감 납니다. 70%와 67%를 나란히 놓으면 70%가 나아 보입니다. 그런데 3%p 차이가 **오차 막대 안**에 들어가고, 70% 쪽이 과제당 비용이 **3배**라면? 판단이 완전히 달라집니다.

<details class="deep">
<summary><span class="deep-tag">깊이 보기</span><span class="deep-t">믿을 수 있는 점수, 원본 숫자로</span><span class="deep-m">슬라이드 3장</span></summary>
<div class="deep-body">
<p>공정, 재현, 투명 각각의 원본 예시를 봅니다.</p>
<div class="stepper">
<figure class="step"><a href="/assets/img/cs329z/13/slides/p065.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/13/slides/p065.jpg" alt="스캐폴드와 시도 횟수에 따른 점수 차이 (원본 슬라이드 p.65)" loading="lazy"></a><figcaption><b class="step-t">공정: 스캐폴드와 시도 횟수</b><span class="cap-row"><span class="lbl">그림에서</span>같은 모델의 점수 막대 셋: 최소 스캐폴드 1회 시도 48%, 자체 스캐폴드 1회 시도 61%, 자체 스캐폴드 5회 중 최고 72%. 오른쪽: 벤치마크의 스캐폴드와 도구, 턴/시간/비용 예산, 모델 설정, 과제당 시도 횟수, 인터넷과 자원 접근을 맞춰라. 벗어났다면 어떻게, 왜 그랬는지 분명히 밝혀라.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>모델은 하나인데 숫자가 48%에서 72%까지 <b>24점</b> 차이납니다(해설용 계산). 순위표에서 다른 모델의 48%와 이 모델의 72%를 나란히 놓으면 완전히 잘못된 비교가 됩니다. 조건이 다르면 반드시 적어야 하는 이유입니다.</span><span class="src">원본 슬라이드 p.65 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=65" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/13/slides/p066.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/13/slides/p066.jpg" alt="재현을 위한 설정 고정 예시 (원본 슬라이드 p.66)" loading="lazy"></a><figcaption><b class="step-t">재현: 모든 걸 고정하라</b><span class="cap-row"><span class="lbl">그림에서</span>설정 예시: model: my-model-2026-05-01, reasoning_effort: high, temperature: 0.0, harness: mini-swe-agent==1.4.2, dataset: swe-bench-verified@a1b2c3d, image: sha256:9f86d0…, seeds: [0, 1, 2, 3, 4]. 오른쪽은 앞 장과 같은 맞춤 목록입니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>모델 이름에 <b>날짜</b>가, 하네스에 <b>버전</b>이, 데이터셋에 <b>커밋 해시</b>가, 이미지에 <b>해시값</b>이 붙어 있습니다. "최신 버전"은 내일 바뀝니다. 고정된 이름이어야 6개월 뒤에도 같은 숫자를 낼 수 있습니다.</span><span class="src">원본 슬라이드 p.66 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=66" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/13/slides/p067.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/13/slides/p067.jpg" alt="점수, 오차, 비용을 함께 보고한 표 (원본 슬라이드 p.67)" loading="lazy"></a><figcaption><b class="step-t">투명: 숫자 이상을 보고하라</b><span class="cap-row"><span class="lbl">그림에서</span>표(DeepSWE 순위표, 2026년 7월, 과제당 4회 실행의 pass@1, mini-swe-agent 하네스): claude-fable-5 [max] pass@1 70%, ±4%, 과제당 비용 21.63달러, 출력 토큰 119k, 단계 88. gpt-5.5 [xhigh] 67%, ±6%, 7.23달러, 46k, 82. 해석: 겉으로는 70% &gt; 67%지만, 정보를 더 보면 3%p 차이는 오차 막대 안이고, 높은 점수는 과제당 3배의 비용이 든다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>오차 막대가 ±4%와 ±6%이니 두 모델의 범위가 크게 겹칩니다. 그리고 비용은 21.63 대 7.23으로 약 <b>3배</b>입니다. 같은 예산이면 오른쪽 모델을 세 번 돌릴 수 있습니다. 숫자 하나만 보면 이 판단을 할 수 없습니다.</span><span class="src">원본 슬라이드 p.67 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=67" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
</div>
<button class="deep-close" type="button">▴ 접기</button>
</div>
</details>

정직성 예시로는 2015년 ImageNet 대회 사건이 나옵니다. 테스트 서버에 너무 자주 제출한 팀이 **실격**되었습니다. 테스트 세트를 튜닝에 쓴 셈이기 때문입니다. 10번 돌린 뒤 가장 잘 나온 결과를 pass@1(한 번 시도해 성공할 확률)로 보고하는 것도 같은 종류의 부정직입니다.

<details class="deep">
<summary><span class="deep-tag">깊이 보기</span><span class="deep-t">정직, 그리고 점수 체크리스트</span><span class="deep-m">슬라이드 2장</span></summary>
<div class="deep-body">
<p>정직의 세 가지 금지와, 믿을 수 있는 점수의 체크리스트입니다.</p>
<div class="stepper">
<figure class="step"><a href="/assets/img/cs329z/13/slides/p068.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/13/slides/p068.jpg" alt="정직한 평가의 세 가지 원칙 (원본 슬라이드 p.68)" loading="lazy"></a><figcaption><b class="step-t">정직: 세 가지 금지</b><span class="cap-row"><span class="lbl">그림에서</span>테스트로 튜닝하지 마라: 2015년 ImageNet 대회에서 한 팀이 테스트 세트에 너무 자주 제출해 실격됐다. 운 좋은 실행만 고르지 마라: 실제로 10번 돌려 놓고 가장 운 좋은 실행을 pass@1로 보고하는 것은 결과 고르기다. 보고한 시스템을 배포하라: 오픈소스로 공개하는 시스템의 숫자를 보고하라. 한 변형으로 순위표를 최적화하고 다른 것을 출시하지 마라.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>세 가지 모두 <b>규칙 위반은 아닐 수 있지만</b> 숫자의 의미를 망가뜨립니다. 테스트 세트에 여러 번 제출하면 테스트 세트가 사실상 학습 데이터가 되고, 10번 중 최고를 보고하면 pass@1이 pass@10이 됩니다. 숫자는 그대로인데 뜻이 바뀝니다.</span><span class="src">원본 슬라이드 p.68 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=68" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/13/slides/p069.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/13/slides/p069.jpg" alt="믿을 수 있는 점수 체크리스트 (원본 슬라이드 p.69)" loading="lazy"></a><figcaption><b class="step-t">믿을 수 있는 점수 체크리스트</b><span class="cap-row"><span class="lbl">그림에서</span>공정: 벤치마크의 하네스, 예산, 설정을 썼나? 아니라면 어떻게 벗어났는지 밝혔나? 재현: 모델 스냅샷, 하네스, 데이터셋, 이미지 버전을 고정하고 기록했나? 투명: 실행 횟수, 오차 막대, 비용, 제외한 과제를 보고했나? 정직: 테스트 세트로 튜닝하거나 최고 실행을 고르지 않았나? 평가한 시스템이 출시하는 시스템인가?</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>앞의 좋은 벤치마크 체크리스트가 <b>시험지를 만드는 사람</b>을 위한 것이라면, 이 체크리스트는 <b>시험을 치르고 점수를 발표하는 사람</b>을 위한 것입니다. 두 장을 나란히 두면 이번 강의 전체가 정리됩니다.</span><span class="src">원본 슬라이드 p.69 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=69" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
</div>
<button class="deep-close" type="button">▴ 접기</button>
</div>
</details>

강의의 마무리 메시지는 이렇습니다. **평가 하나로 모든 것을 말할 수 없다.** 모델이 대략 얼마나 유능한지 말하려면 여러 벤치마크를 함께 봐야 합니다.

## 7. 정리

> **핵심:** 에이전트 벤치마크는 과제 정의와 평가 프로토콜을 합친 것입니다. 같은 과제라도 시도 횟수, 하네스, 집계 방식이 다르면 점수가 달라집니다.

좋은 벤치마크의 일곱 성질은 서로 부딪치고, 어떤 벤치마크도 굿하트의 법칙에서 자유롭지 않으며, 모델이 따라잡으면 다음 벤치마크로 바뀝니다.

그런데 정답이 하나로 정해지지 않는 과제는 누가 채점할까요? 드라마 대본처럼요. 15강에서 LLM 심판으로 이 문제를 다루고, 그 전에 14강에서 Andrew Ng의 강연을 봅니다.

## 셀프 체크

답을 먼저 떠올려 보고 펼쳐 보세요.

<details class="qa"><summary><span class="qn">Q1</span>에이전트 벤치마크가 시험·대화형 벤치마크와 다른 세 가지는?</summary><div class="qa-a"><p>입력이 프롬프트가 아니라 과제+환경, 상호작용이 응답 한 번이 아니라 여러 턴의 행동⇄관찰, 출력이 텍스트가 아니라 궤적+바뀐 환경.</p></div></details>

<details class="qa"><summary><span class="qn">Q2</span>과제 정의의 세 요소와 평가 프로토콜의 예 세 가지는?</summary><div class="qa-a"><p>과제 정의: 문제 설명, 환경, 검증. 프로토콜: 과제당 시도 횟수, 종료 조건(턴·시간·예산), 모델 설정, 하네스·도구·인터넷 허용 여부, 집계 방식 등.</p></div></details>

<details class="qa"><summary><span class="qn">Q3</span>좋은 벤치마크의 일곱 가지 성질은?</summary><div class="qa-a"><p>도전적, 자연스러움, 변별력, 돌리기 쉬움, 검증하기 쉬움, 해석 가능, 내구성.</p></div></details>

<details class="qa"><summary><span class="qn">Q4</span>굿하트의 법칙을 에이전트 학습 맥락의 예로 설명해 보세요.</summary><div class="qa-a"><p>지표가 목표가 되면 좋은 지표이기를 멈춘다는 법칙입니다. 예를 들어 테스트 통과를 보상으로 주면 모델이 sys.exit(0)이나 테스트 조작으로 통과를 위장하는 법을 배웁니다.</p></div></details>

<details class="qa"><summary><span class="qn">Q5</span>믿을 수 있는 점수의 네 조건은?</summary><div class="qa-a"><p>공정(프로토콜 준수, 벗어나면 공개), 재현 가능(버전 고정·기록), 투명(실행 수·오차 막대·비용·설정 보고), 정직(테스트로 튜닝 금지, 최고 실행만 보고 금지, 보고한 시스템 배포).</p></div></details>

## 참고문헌

1. Zhu et al. (2025), *Establishing Best Practices for Building Rigorous Agentic Benchmarks*.
2. Diyi Yang, Michael Ryan, John Yang (2026). *CS 329Z: Engineering AI Agents*, L13: Evaluation Fundamentals & Benchmark Design, Stanford University. <https://cs329z.stanford.edu/>

<p class="small muted">이 글은 공개된 강의 슬라이드를 바탕으로 공부하며 다시 쓴 비공식 노트입니다. 본문 그림은 원 슬라이드에서 잘라 왔고, 캡션에 슬라이드 쪽수와 원 그림의 출처를 적었습니다. 해설자가 덧붙인 예시는 본문에 그렇게 표시했습니다.</p>
