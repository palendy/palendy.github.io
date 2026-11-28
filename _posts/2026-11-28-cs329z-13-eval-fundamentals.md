---
title: "무엇이 나아졌는지 어떻게 아는가 — 벤치마크 설계의 기초"
subtitle: "CS 329Z 13강 · 과제 정의와 평가 프로토콜, 좋은 벤치마크의 일곱 가지 성질"
date: 2026-11-28 00:23:00 +0900
categories: [lectures, agent-evaluation]
tags: [Benchmark, Evals, Goodhart's Law, SWE-bench, tau-bench]
summary: "벤치마크란 무엇이고 왜 중요한가, 에이전트 벤치마크를 '과제 정의 + 평가 프로토콜'로 분해하기, 대표 벤치마크 12개, 좋은 벤치마크의 7가지 성질, 그리고 믿을 수 있는 점수의 4가지 조건."
series: "Stanford CS 329Z 에이전트 엔지니어링"
lecture_no: 13
lecture_date: "2026-11-04 (수)"
part: "7부 · 에이전트 평가"
deck: true
---

<aside class="source-box"><p class="source-h">이 글은</p><p>Stanford CS 329Z 13강을 공부하며 한국어로 정리한 비공식 노트입니다. 원본 슬라이드와 영상은 아래에 그대로 띄워 두었고, 이 글은 그 내용을 풀어 쓴 해설입니다. 본문 그림은 원본 슬라이드에서 그림 부분만 잘라 온 것으로, 캡션에 쪽수와 출처를 적었습니다.</p><table><tr><th>강의</th><td>Stanford <a href="https://cs329z.stanford.edu/" rel="noopener">CS 329Z: Engineering AI Agents</a> (2026 가을) · Diyi Yang, Michael Ryan, John Yang</td></tr><tr><th>회차</th><td>13강 · Evaluation Fundamentals &amp; Benchmark Design · 2026-11-04 (수) · 7주차</td></tr><tr><th>원본 슬라이드</th><td><a href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf" rel="noopener">PDF 열기</a></td></tr><tr><th>강의 영상</th><td><a href="https://youtu.be/_iVIugwpiUI" rel="noopener">YouTube에서 보기</a></td></tr></table></aside>

<div class="tldr" markdown="1">
TL;DR

- 지금까지 배운 설계·최적화·데이터가 **실제로 효과가 있는지** 알려 주는 게 벤치마크입니다.
- 에이전트 벤치마크 = **과제 정의**(문제 설명 · 환경 · 검증) + **평가 프로토콜**(시도 횟수, 종료 조건, 모델 설정, 하네스, 집계). 강의 소개의 '4-튜플'(요청, 환경, 종료 조건, 채점기)과 같은 그림입니다.
- 좋은 벤치마크: **도전적 · 자연스러움 · 변별력 · 돌리기 쉬움 · 검증하기 쉬움 · 해석 가능 · 내구성**. 서로 당기고, 모델과 함께 진화합니다.
- 믿을 수 있는 점수: **공정 · 재현 가능 · 투명 · 정직**.
- 굿하트의 법칙: 지표가 목표가 되면 좋은 지표이기를 멈춥니다.
</div>

## 원본 슬라이드와 영상

Stanford가 공개한 원본을 그대로 띄웠습니다. 아래 해설은 이 순서를 따라갑니다.

<div class="orig-block"><div class="orig-pdf-wrap"><iframe class="orig-pdf" data-src="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#view=FitH" title="CS 329Z 13강 원본 슬라이드"></iframe><button class="orig-load" type="button">원본 슬라이드 펼치기<small>PDF 13MB · Stanford 서버에서 불러옵니다</small></button></div><p class="orig-cap">원본 슬라이드 · Stanford CS 329Z · <a href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf" rel="noopener">새 탭에서 열기</a></p></div>

<div class="orig-block"><div class="orig-video"><iframe src="https://www.youtube-nocookie.com/embed/_iVIugwpiUI" loading="lazy" title="CS 329Z 13강 영상" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen></iframe></div><p class="orig-cap">강의 영상 · <a href="https://youtu.be/_iVIugwpiUI" rel="noopener">YouTube에서 보기</a></p></div>

## 1. 무엇이 나아졌는지 어떻게 아나

12강까지 우리는 에이전트를 만드는 법과 더 낫게 만드는 법을 배웠습니다. 그런데 근본적인 질문이 남아 있습니다. **이 모든 것이 실제로 효과가 있는지 어떻게 아는가?** 학습 손실이 더 내려가지 않을 때까지 학습할 수는 있지만, 그게 실제 과제를 잘한다는 뜻은 아닙니다. 그 간극을 메우는 게 벤치마크입니다.

<div class="slide-peek"><a class="peek-btn" href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=4" target="_blank" rel="noopener" data-src="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=4&amp;view=FitH"><span class="peek-ic">▸</span><span class="peek-lb">원본 슬라이드 p.4–6</span><span class="peek-t">그래서, 나아지고 있긴 한가?</span></a></div>

이번 강의와 다음 강의(15강)는 평가에 집중합니다. 이번엔 **무엇을 재는가**(벤치마크 설계), 다음엔 **어떻게 채점하는가**(LLM 심판과 인프라)입니다.

## 2. 벤치마크의 짧은 계보

초기 언어 모델 평가는 언어학자들이 오래 연구한 과제(감성 분석, 개체명 인식, 질의응답…)를 재활용했고, T5 이후로는 모두 `response = LM(prompt)` 형태로 통일됐습니다. 그리고 여러 과제를 묶은 대형 컬렉션(GLUE, SuperGLUE, MMLU, BIG-bench, HELM)이 나왔습니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=14" target="_blank" rel="noopener"><img src="/assets/img/cs329z/13/p014.jpg" alt="MMLU: 57개 분야의 객관식 지식 문제 (원본 슬라이드 p.14)" loading="lazy"></a><figcaption>MMLU: 57개 분야의 객관식 지식 문제 · 출처: Stanford CS 329Z 13강 슬라이드 p.14 (Diyi Yang, Michael Ryan, John Yang) · 원 그림: Hendrycks et al. (2020) · <a href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=14" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

모델이 강해지자 질문이 넓어졌습니다.

| 질문 | 유형 | 예 |
|---|---|---|
| 사람이 보는 시험을 잘 보나? | 시험형 | MMLU → MMLU-Pro → GPQA → Humanity's Last Exam |
| 열린 질문과 긴 대화를 잘하나? | 대화형 | AlpacaEval, Chatbot Arena (승률, Elo) |
| 안전하게 행동하나? | 안전형 | HarmBench, AIR-Bench |
| 환경과 여러 턴 상호작용하며 일을 해내나? | **에이전트형** | 이번 강의의 주제 |

벤치마크는 세 가지 역할을 합니다. **측정**(실험으로 개발하게 해 줌), **방향**(분야가 함께 풀 문제를 정함), **소통**("X에서 +5점"이 모두에게 같은 의미). 그리고 그림자도 있습니다. **굿하트의 법칙**입니다. 지표가 목표가 되면 좋은 지표이기를 멈춥니다. 에세이를 길이로 채점하면 좋은 에세이가 아니라 긴 에세이가 나옵니다. 11–12강의 보상 해킹 사례들은 모두 이 법칙의 변주였습니다.

## 3. 에이전트 벤치마크 해부

에이전트 벤치마크는 시스템에게 **환경에서 여러 단계에 걸쳐 행동해 과제를 이루게 하고, 이룬 것을 채점**합니다. 입력은 프롬프트가 아니라 과제와 환경이고, 상호작용은 응답 한 번이 아니라 여러 턴이며, 출력은 텍스트가 아니라 궤적과 바뀐 환경입니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=31" target="_blank" rel="noopener"><img src="/assets/img/cs329z/13/p031.jpg" alt="LM 벤치마크 vs. 에이전트 벤치마크 (원본 슬라이드 p.31)" loading="lazy"></a><figcaption>LM 벤치마크 vs. 에이전트 벤치마크 · 출처: Stanford CS 329Z 13강 슬라이드 p.31 (Diyi Yang, Michael Ryan, John Yang) · <a href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=31" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

강의는 벤치마크를 두 부분으로 나눕니다.

**과제 정의**(벤치마크 자체가 정하는 것)
- **문제 설명**: 에이전트에게 무엇을 시키나? 기대하는 결과물은?
- **환경**: 어디서 일하나? 처음에 어떤 자원이 주어지나?
- **검증**: 결과를 어떻게 채점하나?

**평가 프로토콜**(벤치마크와 별개로 에이전트를 어떻게 돌릴지)
- 과제당 몇 번 시도하나?
- 롤아웃은 언제 끝나나? 최대 턴·시간·연산 예산, 혹은 에이전트가 스스로 종료?
- 모델 설정(추론 노력, 온도)은?
- 하네스는 고정인가, 각자 가져오나? 어떤 도구와 인터넷 접근이 허용되나?
- 실행 결과를 어떻게 집계하나? 비용·턴·토큰도 보고하나?

강의 일정표에 적힌 **4-튜플**(요청, 환경, 종료 조건, 채점기)은 이 그림을 압축한 것입니다. 요청 = 문제 설명, 환경 = 환경, 종료 조건 = 프로토콜의 핵심, 채점기 = 검증. 10강 Terminal-Bench 과제 폴더(지시문, Dockerfile, 테스트)와 그대로 겹치죠.

## 4. 에이전트 벤치마크 지도

강의가 소개한 12개를 도메인별로 다시 묶으면 이렇습니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=42" target="_blank" rel="noopener"><img src="/assets/img/cs329z/13/p042.jpg" alt="SWE-bench: 실제 GitHub 이슈를 저장소의 단위 테스트로 채점 (원본 슬라이드 p.42)" loading="lazy"></a><figcaption>SWE-bench: 실제 GitHub 이슈를 저장소의 단위 테스트로 채점 · 출처: Stanford CS 329Z 13강 슬라이드 p.42 (Diyi Yang, Michael Ryan, John Yang) · 원 그림: Jimenez et al. (2023) · <a href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=42" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

| 도메인 | 벤치마크 | 눈여겨볼 설계 |
|---|---|---|
| 텍스트 게임 | TextWorld, ALFWorld | 절차 생성, 3D 시뮬레이터의 텍스트 미러 |
| 웹 | WebShop, WebArena, BrowseComp | 모의 사이트 → 실제 사이트 자체 호스팅 → 열린 웹. BrowseComp는 "찾기는 어렵고 검증은 쉬운" 설계 |
| 컴퓨터 사용 | OSWorld | 스크린샷 기반, 최종 시스템 상태 검사 |
| 코딩 | SWE-bench, Terminal-Bench, CodeClash | 저장소 자체 테스트 / 과제별 Docker / **지시 대신 목표**를 주고 토너먼트로 대결 |
| 사용자 상호작용 | τ-bench | LLM이 고객을 연기, 최종 DB 상태 비교 |
| 장기 운영 | VendingBench | 여러 날 사업 운영, 최종 순자산 |
| 연구 | AIRS-bench | 아이디어부터 실험까지, 사람 SOTA 대비 |

추세가 보입니다. 과제는 점점 **길어지고, 열려 있고, 목표 중심**이 됩니다. 그리고 채점은 "텍스트가 정답과 같은가"에서 "**환경의 최종 상태**가 목표를 만족하는가"로 옮겨 갔습니다.

## 5. 좋은 벤치마크의 일곱 가지 성질

강의는 좋은 벤치마크를 이렇게 정의합니다. **내 모델이 무엇을 할 수 있는지(없는지) 남에게 전달하는 수단**이고, 그래서 남이 최대한 쉽게 돌릴 수 있어야 합니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=56" target="_blank" rel="noopener"><img src="/assets/img/cs329z/13/p056.jpg" alt="좋은 벤치마크의 성질 ①: 변별력 (원본 슬라이드 p.56)" loading="lazy"></a><figcaption>좋은 벤치마크의 성질 ①: 변별력 · 출처: Stanford CS 329Z 13강 슬라이드 p.56 (Diyi Yang, Michael Ryan, John Yang) · <a href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=56" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

| 성질 | 의미 | 흔한 실패 |
|---|---|---|
| 도전적 | 능력 격차를 드러낼 만큼 어려움 | 출시하자마자 포화 |
| 자연스러움 | 사람들이 실제로 원하는 일 | 어렵기 위해 어려운 인공 과제 |
| 변별력 | 모델 간 미세한 차이를 드러냄 | 모두 비슷한 점수 |
| 돌리기 쉬움 | 스크립트 하나, 요구사항 명시, CLI로 설정 | 재현에 며칠 |
| 검증하기 쉬움 | 원활히 돌아가고, 쓸모 있는 지표 | 채점이 주관적이거나 느림 |
| 해석 가능 | 궤적을 분석해 실패 원인을 알 수 있음 | 점수만 나옴 |
| 내구성 | 오염·조작에 강함, 보상 해킹 불가 | 외워서 풀림 |

두 가지 단서가 붙습니다. 첫째, 이 성질들은 **서로 당깁니다.** "좋은 TV 드라마를 써라"는 도전적이고 자연스럽지만, 검증하기는 끔찍하게 어렵습니다. LM 심판은 길이와 자기 스타일을 편애하고, 실제 시청률은 마케팅에 오염되고 데이터 하나에 몇 달이 걸리고, 수상 여부는 주관적이고 희소합니다. 둘째, 벤치마크는 **살아 있는 소프트웨어**라서 모델과 함께 진화합니다. 제안 → 적응 → 포화 → 교체의 생애 주기를 거칩니다.

## 6. 믿을 수 있는 점수

좋은 벤치마크가 과제 정의의 문제라면, 믿을 수 있는 점수는 **프로토콜을 지키는** 문제입니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=64" target="_blank" rel="noopener"><img src="/assets/img/cs329z/13/p064.jpg" alt="믿을 수 있는 점수: 공정, 재현 가능, 투명, 정직 (원본 슬라이드 p.64)" loading="lazy"></a><figcaption>믿을 수 있는 점수: 공정, 재현 가능, 투명, 정직 · 출처: Stanford CS 329Z 13강 슬라이드 p.64 (Diyi Yang, Michael Ryan, John Yang) · <a href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=64" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

| 조건 | 해야 할 일 | 하지 말아야 할 일 |
|---|---|---|
| 공정 | 벤치마크의 스캐폴드·도구·예산·모델 설정·시도 횟수·인터넷 접근을 맞춤 | 다르게 돌리고 말 안 하기 |
| 재현 가능 | 모델 스냅샷, 하네스, 데이터셋, 이미지 버전을 고정·기록 | "최신 버전"으로 돌리기 |
| 투명 | 실행 수, 오차 막대, 비용, 설정, 제외 과제 보고 | 숫자 하나만 보고 |
| 정직 | 테스트 세트는 측정에만 | 테스트로 튜닝, 운 좋은 실행만 보고, 다른 시스템 배포 |

투명성의 예가 좋습니다. 70%와 67%를 나란히 보면 70%가 낫습니다. 그런데 3%p 차이가 오차 막대 안에 있고, 70% 쪽이 과제당 비용이 3배라면 판단이 달라집니다. 정직성의 예도 기억할 만합니다. 2015년 ImageNet 대회에서 한 팀은 테스트 세트에 너무 많이 제출해 실격됐습니다. 10번 돌려 놓고 가장 운 좋은 결과를 pass@1로 보고하는 것도 같은 종류의 부정직입니다.

결국 **하나의 평가로 모든 걸 말할 수는 없습니다.** 모델이 대략 얼마나 유능한지를 말하려면 여러 벤치마크를 함께 추적해야 합니다.

## 7. 마치며

### 7.1 교훈

에이전트 벤치마크는 문제 하나가 아니라 **과제 정의와 평가 프로토콜의 묶음**입니다. 같은 과제라도 시도 횟수, 하네스, 집계 방식이 다르면 다른 점수가 나옵니다.

좋은 벤치마크의 일곱 가지 성질은 서로 당깁니다. 도전적이면서 돌리기 쉽고, 자연스러우면서 검증하기 쉽기는 어렵습니다. 그리고 어떤 벤치마크도 굿하트의 법칙을 피해 가지 못합니다.

### 7.2 전망

채점에서 가장 어려운 부분은 정답이 하나가 아닐 때입니다. 그럴 땐 누가 채점할까요? 15강의 LLM 심판이 그 답입니다. 그 전에 14강에서는 Andrew Ng의 관점을 잠깐 들여다봅니다.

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

<p class="small muted">이 글은 공개된 강의 일정과 슬라이드를 바탕으로 공부하며 다시 쓴 비공식 노트입니다. 본문 그림은 원 슬라이드에서 잘라 왔고, 캡션에 슬라이드 쪽수와 원 그림의 출처를 적었습니다. 그 밖의 문장은 옮기지 않았고, 해설자가 덧붙인 예시나 정리는 본문에 그렇게 표시했습니다.</p>
