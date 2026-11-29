---
title: "아래층을 알아야 위층에서 일한다 — 빌더가 알아야 할 만큼의 LLM"
subtitle: "CS 329Z 2강 · 디코딩, 어텐션, 학습 파이프라인, KV 캐시, 컨텍스트"
date: 2026-11-28 00:12:00 +0900
categories: [lectures, agent-foundations]
tags: [LLM, Transformer, KV Cache, Context Engineering, RLVR]
summary: "에이전트를 만드는 사람이 알아야 할 만큼의 LLM 내부: 디코딩, 어텐션과 선형 어텐션, 학습 파이프라인, 추론 비용, 구조화 출력, 컨텍스트 엔지니어링."
series: "Stanford CS 329Z 에이전트 엔지니어링"
lecture_no: 2
lecture_date: "2026-09-28 (월)"
part: "1부 · 기초와 지형도"
deck: true
---

<aside class="source-box"><p class="source-h">이 글은</p><p>Stanford CS 329Z 2강을 공부하며 한국어로 정리한 비공식 노트입니다. 원본 슬라이드와 영상은 아래에 그대로 띄워 두었고, 이 글은 그 내용을 풀어 쓴 해설입니다. 본문 그림은 원본 슬라이드에서 그림 부분만 잘라 온 것으로, 캡션에 쪽수와 출처를 적었습니다.</p><table><tr><th>강의</th><td>Stanford <a href="https://cs329z.stanford.edu/" rel="noopener">CS 329Z: Engineering AI Agents</a> (2026 가을) · Diyi Yang, Michael Ryan, John Yang</td></tr><tr><th>회차</th><td>2강 · LLMs for Builders · 2026-09-28 (월) · 2주차</td></tr><tr><th>원본 슬라이드</th><td><a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf" rel="noopener">PDF 열기</a></td></tr><tr><th>강의 영상</th><td><a href="https://youtu.be/Vr1NzH8bT44" rel="noopener">YouTube에서 보기</a></td></tr></table></aside>

<div class="tldr" markdown="1">
TL;DR

- LLM은 **다음 토큰의 확률분포**입니다. 무엇을 뽑느냐(디코딩)에 따라 같은 모델도 다르게 행동합니다.
- 풀 어텐션은 O(n²)이지만 모든 과거 토큰을 다시 봅니다. **선형 어텐션**은 O(n)·고정 메모리지만 긴 컨텍스트에 약합니다. 요즘 모델은 둘을 섞습니다.
- 학습은 사전학습 → 중간학습(midtraining) → 사후학습(SFT, RLHF, **RLVR**) → 에이전트 특화 학습으로 이어집니다.
- 추론은 **prefill(병렬, 계산 집약)**과 **decode(순차, 메모리 집약)**로 나뉘고, KV 캐시를 깨지 않는 것이 비용의 핵심입니다.
- 컨텍스트는 많을수록 좋은 게 아닙니다(**context rot**). 도구는 적게, 기록은 뒤에 덧붙이고, 압축(compaction)은 신중하게.
</div>

## 원본 슬라이드와 영상

Stanford가 공개한 원본을 그대로 띄웠습니다. 아래 해설은 이 순서를 따라갑니다.

<div class="orig-block"><div class="orig-pdf-wrap"><iframe class="orig-pdf" data-src="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#view=FitH" title="CS 329Z 2강 원본 슬라이드"></iframe><button class="orig-load" type="button">원본 슬라이드 펼치기<small>PDF 17MB · Stanford 서버에서 불러옵니다</small></button></div><p class="orig-cap">원본 슬라이드 · Stanford CS 329Z · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf" rel="noopener">새 탭에서 열기</a></p></div>

<p class="orig-cap">강의 영상은 다른 사이트에 넣는 것이 막혀 있어 링크로만 둡니다 · <a href="https://youtu.be/Vr1NzH8bT44" rel="noopener">YouTube에서 보기</a></p>

## 1. 맨 위층에서 일하려면 아래층을 알아야 한다

LLM 스택을 층으로 그리면 맨 아래에 GPU 커널과 분산 학습, 그 위에 아키텍처·사전학습·스케일링 법칙, 그 위에 사후학습·파인튜닝·증류, 맨 위에 RAG·에이전트·멀티 에이전트·평가가 있습니다. CS329Z는 맨 위층을 다룹니다. 그런데 2강은 일부러 한 번 아래로 내려갑니다.

<div class="slide-peek"><a class="peek-btn" href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=2" target="_blank" rel="noopener" data-src="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=2&amp;view=FitH"><span class="peek-ic">▸</span><span class="peek-lb">원본 슬라이드 p.2–4</span><span class="peek-t">왜 에이전트 수업에서 모델 내부를 보나</span></a></div>

이유는 단순합니다. **모델의 설계 결정이 곧 에이전트의 제약 조건**이기 때문입니다. 어텐션이 O(n²)이라는 사실은 "긴 대화 기록을 그대로 두면 비싸다"로, KV 캐시라는 구현은 "컨텍스트 앞부분을 고치면 캐시가 깨진다"로, RLVR이라는 학습법은 "검증 가능한 과제에서 특히 강하다"로 이어집니다.

## 2. 언어 모델은 분포다

언어 모델은 토큰 시퀀스에 확률을 매기는 함수입니다. 문장의 확률은 각 토큰이 앞 토큰들 다음에 나올 조건부 확률을 모두 곱한 값이고, 실제 계산에서는 아주 작은 수가 되므로 로그를 취해 더합니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=11" target="_blank" rel="noopener"><img src="/assets/img/cs329z/02/p011.jpg" alt="판별 모델 vs. 생성 모델: 생성 모델은 데이터의 분포를 배운다 (원본 슬라이드 p.11)" loading="lazy"></a><figcaption>판별 모델 vs. 생성 모델: 생성 모델은 데이터의 분포를 배운다 · 출처: Stanford CS 329Z 2강 슬라이드 p.11 (Diyi Yang, Michael Ryan, John Yang) · 원 그림: Akanksha Malhotra (Medium) · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=11" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

강의의 "지식 점검" 질문이 재미있습니다. "LM은 생성 모델일까, 판별 모델일까?" 다음 토큰을 분류하는 것처럼 보여서 헷갈리지만, LM은 **데이터의 분포 자체를 모델링**하므로 생성 모델입니다. 그래서 샘플링이 가능합니다.

샘플링 방법은 에이전트 설계와 직결됩니다. 코드나 수학처럼 정답이 좁은 과제는 temperature를 낮추고, 창작이나 아이디어 생성은 높입니다. 그리고 뒤에서 볼 **반복 샘플링**과 Self-Consistency는 "분포에서 여러 번 뽑을 수 있다"는 성질을 이용하는 기법입니다.

## 3. 트랜스포머를 한 장으로

강의는 "여기서 놓치면 나머지가 다 어려워진다"며 어텐션 층을 한 단계씩 쌓아 올립니다. 핵심만 따라가면 이렇습니다.

<div class="slide-peek"><a class="peek-btn" href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=28" target="_blank" rel="noopener" data-src="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=28&amp;view=FitH"><span class="peek-ic">▸</span><span class="peek-lb">원본 슬라이드 p.28–40</span><span class="peek-t">디코더 전용 트랜스포머 한 바퀴</span></a></div>

```text
x = 임베딩(토큰) + 위치 임베딩
for 블록 in 1..N:
    h = LayerNorm(x)
    Q, K, V = h·W_Q, h·W_K, h·W_V          # 헤드마다 따로
    A = softmax(Q·Kᵀ / √d_k + 인과마스크)   # 미래 토큰은 -∞
    x = x + concat(A·V)·W_O                 # 잔차 연결
    x = x + FFN(LayerNorm(x))
p(다음 토큰) = softmax(LMHead(LayerNorm(x)))
```

트랜스포머가 RNN을 이긴 이유는 "더 똑똑해서"라기보다 **학습 때 순차 연산이 O(1)**이어서 GPU로 병렬화하기 좋았기 때문입니다. 대가는 시퀀스 길이에 대한 O(n²) 비용입니다.

### 3.1 선형 어텐션: softmax를 빼면 생기는 일

softmax를 빼면 식 전체가 선형이 되어 곱셈 순서를 바꿀 수 있습니다. (QKᵀ)V 대신 Q(KᵀV)를 계산하면, KᵀV를 토큰이 들어올 때마다 고정 크기 행렬 S에 누적하는 **순환 구조**가 됩니다. 사실상 RNN으로 돌아간 셈이죠. 여기에 "덜 중요한 기억을 지우는" 업데이트 규칙을 넣은 것이 DeltaNet 같은 최신 변형입니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=61" target="_blank" rel="noopener"><img src="/assets/img/cs329z/02/p061.jpg" alt="어텐션 vs. 순환: 층당 계산량과 순차 연산 수 (원본 슬라이드 p.61)" loading="lazy"></a><figcaption>어텐션 vs. 순환: 층당 계산량과 순차 연산 수 · 출처: Stanford CS 329Z 2강 슬라이드 p.61 (Diyi Yang, Michael Ryan, John Yang) · 원 그림: Vaswani et al. (2017), Attention Is All You Need · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=61" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

| | 풀 softmax 어텐션 | 선형 어텐션 |
|---|---|---|
| 길이에 대한 계산 | O(n²) | O(n) |
| 과거 참조 방식 | 모든 과거 토큰을 직접 봄 | 압축된 상태 하나를 봄 |
| 추론 메모리 | KV 캐시가 길이에 비례 | 상수 |
| 긴 컨텍스트 검색 | 강함 | 약함 (RULER 결과) |

그래서 최신 모델들은 둘을 **층 단위로 섞습니다**. 몇 층마다 한 번 전체를 다시 보는 풀(또는 잠재) 어텐션을 두고, 나머지는 선형으로 처리합니다.

참고로 컨텍스트 길이 제한은 트랜스포머 구조 자체가 강제하는 게 아닙니다. 위치 임베딩을 **학습 때 본 길이까지만** 제대로 쓸 줄 알기 때문에 생기는 실질적 제한입니다.

**에이전트 빌더에게 주는 의미**: 에이전트는 극도로 긴 컨텍스트를 다룹니다. 어떤 아키텍처의 모델인지에 따라 긴 기록을 얼마나 잘 쓰는지, 얼마나 싸게 돌아가는지가 달라지고, 하네스는 그 강약점에 맞춰 설계해야 합니다.

## 4. 학습: 네 단계로 보는 파이프라인

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=104" target="_blank" rel="noopener"><img src="/assets/img/cs329z/02/p104.jpg" alt="사전학습 데이터 파이프라인의 예: Nemotron-CC-Math (원본 슬라이드 p.104)" loading="lazy"></a><figcaption>사전학습 데이터 파이프라인의 예: Nemotron-CC-Math · 출처: Stanford CS 329Z 2강 슬라이드 p.104 (Diyi Yang, Michael Ryan, John Yang) · 원 그림: Nemotron-CC-Math (arXiv:2508.15096) · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=104" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

| 단계 | 하는 일 | 에이전트 관점의 함의 |
|---|---|---|
| 사전학습 | 웹 규모 데이터로 다음 토큰 예측(교차 엔트로피) | 데이터 정제(추출→중복 제거→언어 식별→필터)와 **혼합 비율**이 능력을 정함 |
| 중간학습 | 목표 도메인 비중을 늘린 데이터로 추가 학습 | "파인튜닝 데이터를 사전학습에 섞는 편이 낫다"는 결과도 있음 |
| 사후학습 | 지시 튜닝 → RLHF → **RLVR** | 사람 선호는 불안정하고 아첨을 유도. 검증 가능한 보상(테스트, 증명, 정답, 시스템 상태)은 수학·코드에 강력 |
| 에이전트 학습 | 에이전트 궤적으로 학습 | SWE-smith처럼 과제와 환경을 대량 합성 |

RLVR에서 강의가 강조하는 한 줄은 **"검증기 설계에 주의하라"**입니다. 검증기에 구멍이 있으면 모델은 그 구멍을 찾아냅니다(보상 해킹). 이 주제는 9강(최적화)과 17강(안전)에서 다시 나옵니다.

## 5. 추론: 비용이 어디서 나오는가

추론은 두 국면입니다. **Prefill**은 프롬프트 전체를 한 번에 처리하므로 계산량이 크지만 병렬화가 잘 됩니다. **Decode**는 토큰을 하나씩 만들며, 매번 지금까지의 K·V를 메모리에서 읽어야 하므로 메모리 대역폭이 병목입니다. Roofline 모델로 보면 prefill은 계산 한계 쪽, decode는 메모리 한계 쪽에 놓입니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=123" target="_blank" rel="noopener"><img src="/assets/img/cs329z/02/p123.jpg" alt="Prefill과 Decode: 프롬프트는 한 번에, 출력은 한 토큰씩 (원본 슬라이드 p.123)" loading="lazy"></a><figcaption>Prefill과 Decode: 프롬프트는 한 번에, 출력은 한 토큰씩 · 출처: Stanford CS 329Z 2강 슬라이드 p.123 (Diyi Yang, Michael Ryan, John Yang) · 원 그림: Hugging Face 블로그 (tngtech) · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=123" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

KV 캐시는 이미 계산한 K·V를 저장해 두는 장치입니다. 에이전트 설계에서 이게 왜 중요할까요? 컨텍스트 **중간**을 수정하면 그 뒤 모든 토큰의 위치와 어텐션 값이 바뀌어 캐시가 무효화됩니다. 그래서 강의의 실전 팁이 "**새 정보는 뒤에 덧붙여라**"입니다. 시스템 프롬프트에 매번 현재 시각을 넣는 식의 설계가 비용을 크게 늘리는 이유입니다.

Speculative decoding은 작은 초안 모델이 여러 토큰을 먼저 제안하고, 큰 모델이 한 번의 forward로 검증하는 방식입니다. 출력이 예측 가능한 도메인(코드 등)일수록 이득이 큽니다.

### 5.1 테스트 시간 스케일링

학습을 더 하지 않고 **추론에 계산을 더 써서** 성능을 올리는 방법들입니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=147" target="_blank" rel="noopener"><img src="/assets/img/cs329z/02/p147.jpg" alt="검증기가 없을 때: Self-Consistency (원본 슬라이드 p.147)" loading="lazy"></a><figcaption>검증기가 없을 때: Self-Consistency · 출처: Stanford CS 329Z 2강 슬라이드 p.147 (Diyi Yang, Michael Ryan, John Yang) · 원 그림: Wang et al. (2022), arXiv:2203.11171 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=147" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

- **추론(reasoning) 모델**: 25% 인상 후 25% 할인 문제처럼, "잠깐, 기준 금액이 다르잖아"라며 스스로 검산하는 긴 사고를 합니다.
- **노력 수준 조절**: 시스템 프롬프트에 `Reasoning: low/medium/high`를 넣거나(GPT-OSS), 길이 패널티 계수를 조절하거나, 예산을 넘기면 −1 보상을 주거나(Kimi K3), 노력 수준별 교사 모델에서 증류합니다.
- **반복 샘플링**(Large Language Monkeys): 검증기가 있으면 여러 번 뽑아 하나만 맞아도 되므로, 샘플 수에 따라 문제 해결 비율이 꾸준히 오릅니다.
- **검증기가 없으면** Self-Consistency로 다수결을 씁니다.

## 6. 에이전트를 위한 LLM: 구조화 I/O와 컨텍스트

### 6.1 부품 사이의 계약

복합 AI 시스템에서 LLM 출력은 다른 부품의 입력이 됩니다. 그러니 형식이 깨지면 시스템 전체가 멈춥니다. 방법은 강도 순으로 이렇습니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=155" target="_blank" rel="noopener"><img src="/assets/img/cs329z/02/p155.jpg" alt="DSPy Signature: 필드와 타입으로 출력 형식을 선언 (원본 슬라이드 p.155)" loading="lazy"></a><figcaption>DSPy Signature: 필드와 타입으로 출력 형식을 선언 · 출처: Stanford CS 329Z 2강 슬라이드 p.155 (Diyi Yang, Michael Ryan, John Yang) · 원 그림: dspy.ai · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=155" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

1. **프롬프트로 요청** — DSPy Signature처럼 필드와 타입을 선언하면 프레임워크가 형식 지시문을 만들어 줍니다.
2. **제약 디코딩** — 문법이나 유한 상태 기계(FSM)로 허용되지 않는 토큰을 아예 막습니다(SGLang 등).
3. **모델 자체를 묶기** — 임베딩 위에 작은 분류 헤드를 붙여 선택지 중 하나만 내게 합니다.

도구 호출도 결국 구조화 출력의 한 형태입니다.

### 6.2 컨텍스트 엔지니어링

에이전트의 컨텍스트에는 시스템 프롬프트, 대화 기록, 메모리, 도구 결과, 첨부 파일이 쌓입니다. "그냥 다 넣으면 안 되나?" 안 됩니다. OOLONG 벤치마크가 보여 주듯 컨텍스트가 길어질수록 추론과 집계 능력이 떨어지는 **context rot**이 있습니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=161" target="_blank" rel="noopener"><img src="/assets/img/cs329z/02/p161.jpg" alt="프롬프트 엔지니어링 vs. 컨텍스트 엔지니어링 (원본 슬라이드 p.161)" loading="lazy"></a><figcaption>프롬프트 엔지니어링 vs. 컨텍스트 엔지니어링 · 출처: Stanford CS 329Z 2강 슬라이드 p.161 (Diyi Yang, Michael Ryan, John Yang) · 원 그림: Anthropic, Effective context engineering for AI agents · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=161" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

강의는 정답 대신 실전 원칙을 줍니다.

- **군더더기를 줄여라.** 코딩 에이전트 Pi는 도구가 read, write, edit, bash 네 개뿐입니다.
- **검색으로 필요한 것만 꺼내라.** 다음 강의(RAG)의 주제입니다.
- **뒤에 덧붙여라.** KV 캐시를 깨지 않습니다.
- **선택은 평가로 확인하라.** 감으로 정하지 말고 벤치마크를 돌립니다.
- **압축은 트레이드오프다.** 너무 많이 남기면 곧 또 압축해야 하고, 너무 많이 버리면 과제에 필요한 맥락을 잃습니다.

반대 철학도 소개됩니다. **Recursive LM**은 긴 입력을 컨텍스트에 넣지 않고 변수로 들고 있다가, 모델이 코드로 쪼개 자기 자신을 재귀 호출하게 합니다. 컨텍스트를 "넣는 것"이 아니라 "탐색하는 것"으로 바꾼 셈이죠.

## 7. 마치며

### 7.1 교훈

- 디코딩은 같은 모델의 성격을 바꿉니다. 과제에 맞춰 고르세요.
- 아키텍처(풀/선형/혼합)는 긴 컨텍스트 성능과 비용을 정합니다.
- 학습 단계(특히 RLVR)는 모델이 무엇을 잘하는지 알려 줍니다.
- 추론 비용은 KV 캐시가 좌우하고, 이는 컨텍스트 설계 규칙(뒤에 덧붙이기)으로 이어집니다.
- 컨텍스트는 희소한 자원입니다.

### 7.2 전망

이 강의에서 건진 가장 실용적인 규칙은 "뒤에 덧붙여라"입니다. KV 캐시라는 아래층의 사정이, 에이전트의 컨텍스트를 어떻게 쌓을지라는 위층의 설계를 결정합니다.

다음 질문은 자연스럽습니다. 컨텍스트가 희소하다면, **무엇을 넣을지는 누가 고를까요?** 3강의 RAG가 그 첫 번째 답입니다.

## 셀프 체크

답을 먼저 떠올려 보고 펼쳐 보세요.

<details class="qa"><summary><span class="qn">Q1</span>LM이 생성 모델인 이유와, 그 성질을 활용하는 에이전트 기법 하나는?</summary><div class="qa-a"><p>토큰 시퀀스의 분포 자체를 모델링하므로 샘플링할 수 있습니다. 이를 활용하는 기법: 반복 샘플링(검증기와 함께), Self-Consistency(다수결).</p></div></details>

<details class="qa"><summary><span class="qn">Q2</span>선형 어텐션이 빠른데도 최신 모델이 풀 어텐션 층을 남겨 두는 이유는?</summary><div class="qa-a"><p>선형 어텐션은 과거를 고정 크기 상태로 압축하므로 긴 컨텍스트에서 특정 정보를 정확히 찾아오는 능력이 약합니다. 몇 층의 풀 어텐션이 이를 보완합니다.</p></div></details>

<details class="qa"><summary><span class="qn">Q3</span>Prefill과 decode의 병목은 각각 무엇인가요?</summary><div class="qa-a"><p>Prefill은 계산(병렬 처리 가능), decode는 메모리 대역폭(토큰마다 KV 캐시를 읽음)입니다.</p></div></details>

<details class="qa"><summary><span class="qn">Q4</span>&quot;컨텍스트에는 새 정보를 뒤에 덧붙여라&quot;는 팁의 근거는?</summary><div class="qa-a"><p>앞부분을 바꾸면 그 뒤 모든 토큰의 KV 캐시가 무효화되어 다시 계산해야 하므로 비용과 지연이 늘어납니다.</p></div></details>

<details class="qa"><summary><span class="qn">Q5</span>RLVR의 &quot;검증 가능한 보상&quot; 예를 세 가지 들고, 주의할 점을 말해 보세요.</summary><div class="qa-a"><p>단위 테스트, Lean 증명, 정답 일치, 시스템 상태 확인 등. 검증기에 허점이 있으면 모델이 그 허점을 공략(보상 해킹)하므로 검증기 설계가 중요합니다.</p></div></details>


## 참고문헌

1. Vaswani et al. (2017), *Attention Is All You Need*, NeurIPS.
2. Katharopoulos et al. (2020), *Transformers are RNNs: Fast Autoregressive Transformers with Linear Attention*, ICML.
3. Rajasekaran et al. (2025), *Effective Context Engineering for AI Agents*, Anthropic.
4. Diyi Yang, Michael Ryan, John Yang (2026). *CS 329Z: Engineering AI Agents*, L02: LLMs for Builders, Stanford University. <https://cs329z.stanford.edu/>

<p class="small muted">이 글은 공개된 강의 일정과 슬라이드를 바탕으로 공부하며 다시 쓴 비공식 노트입니다. 본문 그림은 원 슬라이드에서 잘라 왔고, 캡션에 슬라이드 쪽수와 원 그림의 출처를 적었습니다. 그 밖의 문장은 옮기지 않았고, 해설자가 덧붙인 예시나 정리는 본문에 그렇게 표시했습니다.</p>
