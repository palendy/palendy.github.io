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

언어 모델 평가의 역사를 잠깐 훑어보면 이렇습니다. 초기에는 언어학자들이 오래 연구해 온 과제를 가져다 썼습니다. 감성 분석, 개체명 인식, 질의응답(SQuAD). T5 이후로는 모든 과제를 `response = LM(prompt)`라는 한 가지 형태로 통일했고, 여러 과제를 묶은 대형 모음(GLUE, SuperGLUE, MMLU, BIG-bench, HELM)이 나왔습니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=14" target="_blank" rel="noopener"><img src="/assets/img/cs329z/13/p014.jpg" alt="MMLU: 57개 분야의 객관식 지식 문제 (원본 슬라이드 p.14)" loading="lazy"></a><figcaption>MMLU: 57개 분야의 객관식 지식 문제 · 출처: Stanford CS 329Z 13강 슬라이드 p.14 (Diyi Yang, Michael Ryan, John Yang) · 원 그림: Hendrycks et al. (2020) · <a href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=14" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

모델이 강해지면서 묻는 질문도 넓어졌습니다.

| 질문 | 유형 | 예 |
|---|---|---|
| 사람이 보는 시험을 잘 보나? | 시험형 | MMLU(57개 분야 객관식), MMLU-Pro(보기를 4개에서 10개로), GPQA, Humanity's Last Exam |
| 열린 질문과 긴 대화를 잘하나? | 대화형 | AlpacaEval, Chatbot Arena(승률, Elo 점수) |
| 안전하게 행동하나? | 안전형 | HarmBench, AIR-Bench(프롬프트 5,694개, 위험 범주 314개) |
| 환경 안에서 여러 턴에 걸쳐 일을 해내나? | **에이전트형** | 이번 강의의 주제 |

Elo 점수는 체스 등급과 같은 방식입니다. 두 모델을 맞붙여 이긴 쪽 점수를 올립니다. Chatbot Arena에서는 사람이 두 모델의 답 중 나은 쪽을 고릅니다.

## 3. 에이전트 벤치마크를 둘로 나눠 보기

에이전트 벤치마크는 일반 언어 모델 벤치마크와 무엇이 다를까요?

| | 언어 모델 벤치마크 | 에이전트 벤치마크 |
|---|---|---|
| 입력 | 프롬프트 | 과제와 환경 |
| 상호작용 | 응답 한 번 | 여러 턴 |
| 출력 | 텍스트 | 행동 기록(궤적)과 바뀐 환경 |

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=31" target="_blank" rel="noopener"><img src="/assets/img/cs329z/13/p031.jpg" alt="LM 벤치마크 vs. 에이전트 벤치마크 (원본 슬라이드 p.31)" loading="lazy"></a><figcaption>LM 벤치마크 vs. 에이전트 벤치마크 · 출처: Stanford CS 329Z 13강 슬라이드 p.31 (Diyi Yang, Michael Ryan, John Yang) · <a href="https://web.stanford.edu/class/cs329z/slides/lecture13.pdf#page=31" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

강의는 에이전트 벤치마크를 두 부분으로 나눕니다. 이 구분이 이번 강의의 뼈대입니다.

**과제 정의**는 벤치마크가 스스로 정하는 부분입니다.

- **문제 설명**: 에이전트에게 무엇을 시키고, 어떤 결과물을 기대하는가.
- **환경**: 에이전트가 어디서 일하고, 처음에 어떤 자원을 받는가.
- **검증**: 결과를 어떻게 채점하는가.

**평가 프로토콜**은 그 벤치마크 위에서 에이전트를 어떻게 돌릴지에 관한 약속입니다.

- 과제마다 **몇 번** 시도하는가.
- 한 번의 실행은 **언제 끝나는가**. 최대 턴 수, 시간, 연산 예산으로 끊는지, 에이전트가 스스로 멈추는지.
- **모델 설정**(추론 노력, 온도)은 무엇인가.
- **하네스**는 고정인가, 각자 가져오는가. 어떤 도구와 인터넷 접근을 허용하는가.
- 여러 실행 결과를 **어떻게 합치는가**. 비용, 턴 수, 토큰 수도 보고하는가.

같은 시험지라도 시험 시간이 1시간인지 3시간인지, 계산기를 허용하는지에 따라 점수가 달라지는 것과 같습니다. 강의 일정표에 나온 4-튜플(요청, 환경, 종료 조건, 채점기)은 이 그림을 줄인 것입니다. 요청은 문제 설명, 환경은 환경, 종료 조건은 프로토콜의 일부, 채점기는 검증에 해당합니다. 10강의 Terminal-Bench 과제 폴더(지시문, Dockerfile, 테스트)와 그대로 겹칩니다.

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

정직성 예시로는 2015년 ImageNet 대회 사건이 나옵니다. 테스트 서버에 너무 자주 제출한 팀이 **실격**되었습니다. 테스트 세트를 튜닝에 쓴 셈이기 때문입니다. 10번 돌린 뒤 가장 잘 나온 결과를 pass@1(한 번 시도해 성공할 확률)로 보고하는 것도 같은 종류의 부정직입니다.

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
