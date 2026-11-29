---
title: "에이전트 빌더가 알아야 할 만큼의 LLM"
subtitle: "CS 329Z 2강 · 디코딩, 어텐션, 학습 파이프라인, KV 캐시, 컨텍스트"
date: 2026-11-28 00:12:00 +0900
categories: [lectures, agent-foundations]
tags: [LLM, Transformer, KV Cache, Context Engineering, RLVR]
summary: "에이전트를 만드는 사람에게 필요한 만큼만 LLM의 속을 들여다봅니다. 샘플링, 어텐션과 선형 어텐션, 사전학습에서 RLVR까지의 학습 단계, KV 캐시와 추론 비용, 구조화 출력, 컨텍스트 엔지니어링을 다룹니다."
series: "Stanford CS 329Z 에이전트 엔지니어링"
lecture_no: 2
lecture_date: "2026-09-28 (월)"
part: "1부 · 기초와 지형도"
deck: true
---

<aside class="source-box"><p class="source-h">이 글은</p><p>Stanford CS 329Z 2강을 공부하며 한국어로 정리한 비공식 노트입니다. 원본 슬라이드와 영상은 아래에 그대로 띄워 두었고, 이 글은 그 내용을 풀어 쓴 해설입니다. 본문 그림은 원본 슬라이드에서 그림 부분만 잘라 온 것으로, 캡션에 쪽수와 출처를 적었습니다.</p><table><tr><th>강의</th><td>Stanford <a href="https://cs329z.stanford.edu/" rel="noopener">CS 329Z: Engineering AI Agents</a> (2026 가을) · Diyi Yang, Michael Ryan, John Yang</td></tr><tr><th>회차</th><td>2강 · LLMs for Builders · 2026-09-28 (월) · 2주차</td></tr><tr><th>원본 슬라이드</th><td><a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf" rel="noopener">PDF 열기</a></td></tr><tr><th>강의 영상</th><td><a href="https://youtu.be/Vr1NzH8bT44" rel="noopener">YouTube에서 보기</a></td></tr></table></aside>

<div class="tldr" markdown="1">
TL;DR

- 언어 모델은 다음 토큰의 **확률분포**를 내놓습니다. 그 분포에서 어떻게 뽑느냐(디코딩)에 따라 같은 모델도 다르게 행동합니다.
- 풀 어텐션은 길이 n에 대해 O(n²) 비용이 들지만 과거 토큰을 모두 다시 봅니다. 선형 어텐션은 O(n)에 메모리가 일정한 대신, 긴 컨텍스트에서 정보를 정확히 찾아오는 데 약합니다. 최신 모델은 둘을 섞습니다.
- 학습은 사전학습, 중간학습, 사후학습(지시 튜닝, RLHF, RLVR), 에이전트 특화 학습 순으로 진행됩니다.
- 추론은 프롬프트를 한 번에 처리하는 prefill과 토큰을 하나씩 만드는 decode로 나뉩니다. **KV 캐시를 깨뜨리지 않게** 컨텍스트를 쌓아야 비용이 줄어듭니다.
- 컨텍스트는 많이 넣을수록 좋은 게 아닙니다. 길어질수록 성능이 떨어지는 context rot 때문에, 도구는 적게, 새 정보는 뒤에, 압축은 신중하게.
</div>

## 원본 슬라이드와 영상

Stanford가 공개한 원본 슬라이드와 영상입니다. 아래 글은 슬라이드 순서를 따라갑니다.

<div class="orig-block"><div class="orig-pdf-wrap"><iframe class="orig-pdf" data-src="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#view=FitH" title="CS 329Z 2강 원본 슬라이드"></iframe><button class="orig-load" type="button">원본 슬라이드 펼치기<small>PDF 17MB · Stanford 서버에서 불러옵니다</small></button></div><p class="orig-cap">원본 슬라이드 · Stanford CS 329Z · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf" rel="noopener">새 탭에서 열기</a></p></div>

<p class="orig-cap">강의 영상은 다른 사이트에 넣는 것이 막혀 있어 링크로만 둡니다 · <a href="https://youtu.be/Vr1NzH8bT44" rel="noopener">YouTube에서 보기</a></p>

## 1. 에이전트 수업에서 왜 모델 내부를 보나

LLM 기술을 층으로 쌓아 보면 이렇습니다. 맨 아래에 GPU 커널, 분산 학습, 토크나이저가 있고, 그 위에 아키텍처, 사전학습, 스케일링 법칙이 있습니다(CS 336의 영역). 그 위에 사후학습, RLHF와 DPO, LoRA, 증류, in-context learning이 있고(CS 224N), 맨 꼭대기에 RAG, 에이전트, 멀티 에이전트, 메모리, 평가가 있습니다. CS 329Z가 일하는 곳은 맨 위층입니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=2" target="_blank" rel="noopener"><img src="/assets/img/cs329z/02/p002.jpg" alt="LLM 스택: 응용, 적응, 엔지니어링 층과 각 층을 다루는 수업 (원본 슬라이드 p.2)" loading="lazy"></a><figcaption>LLM 스택: 응용, 적응, 엔지니어링 층과 각 층을 다루는 수업 · 출처: Stanford CS 329Z 2강 슬라이드 p.2 (Diyi Yang, Michael Ryan, John Yang) · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=2" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

그런데도 2강은 아래층을 한 번 훑고 지나갑니다. 이유가 있습니다. 아래층의 설계 결정이 위층에 **제약**을 만들기 때문입니다. 몇 가지 예를 들면 이렇습니다.

- 어텐션 비용이 길이의 제곱에 비례합니다. → 긴 대화 기록을 그대로 들고 다니면 비쌉니다.
- KV 캐시라는 구현 방식이 있습니다. → 컨텍스트 앞부분을 고치면 비용이 크게 늘어납니다.
- RLVR로 학습한 모델이 많습니다. → 정답을 자동으로 확인할 수 있는 과제에 특히 강합니다.

강의의 학습 목표도 이 두 가지입니다. 최신 LLM을 학습하고 실행할 때 내리는 핵심 설계 결정을 이해하는 것, 그리고 그 결정이 애플리케이션 쪽에 어떤 제약을 만드는지 연결하는 것.

## 2. 언어 모델은 확률분포다

언어 모델은 토큰 시퀀스에 확률을 매기는 함수입니다. 문장 전체의 확률은 각 토큰이 앞 토큰들 다음에 나올 조건부 확률을 차례로 곱한 값입니다. 슬라이드의 예를 보겠습니다. "The"가 나올 확률 0.0377, 그 다음 "class"가 0.0001, 그 다음 "was"가 0.0344… 이렇게 다 곱하면 "The class was about agents"의 확률은 **1.2×10⁻¹⁷**입니다. 이렇게 작은 수를 계속 곱하면 컴퓨터가 정확히 표현하지 못하므로, 실제로는 로그를 취해 더합니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=11" target="_blank" rel="noopener"><img src="/assets/img/cs329z/02/p011.jpg" alt="판별 모델 vs. 생성 모델: 생성 모델은 데이터의 분포를 배운다 (원본 슬라이드 p.11)" loading="lazy"></a><figcaption>판별 모델 vs. 생성 모델: 생성 모델은 데이터의 분포를 배운다 · 출처: Stanford CS 329Z 2강 슬라이드 p.11 (Diyi Yang, Michael Ryan, John Yang) · 원 그림: Akanksha Malhotra (Medium) · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=11" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

여기서 강의가 퀴즈를 하나 냅니다. 이런 언어 모델은 생성 모델일까요, 판별 모델일까요? 판별 모델은 로지스틱 회귀나 SVM처럼 클래스를 가르는 **경계**를 배우고, 생성 모델은 나이브 베이즈나 확산 모델처럼 데이터가 어떻게 **분포**하는지를 배웁니다. 다음 토큰 고르기가 분류처럼 보여서 헷갈리지만, 언어 모델은 토큰 시퀀스의 분포 자체를 모델링하므로 생성 모델입니다. 그리고 생성 모델이기 때문에 분포에서 샘플을 뽑을 수 있습니다.

### 2.1 샘플링

"The class was about" 다음 토큰의 확률은 대략 이렇습니다. "to" 0.3171, "as" 0.0491, "the" 0.036, "two" 0.0147, "how" 0.0124. "to"를 고르면 그 다음은 "be" 0.1501, "begin" 0.0855, "go" 0.0627로 이어집니다. 매번 1등만 고를 필요는 없습니다. 고르는 방법, 즉 디코딩 전략은 여럿입니다.

| 방법 | 하는 일 |
|---|---|
| 그리디(greedy) | 매번 확률이 가장 높은 토큰을 고릅니다 |
| Top-k | 확률 상위 k개 안에서만 뽑습니다 |
| Nucleus(top-p) | 확률을 높은 순으로 더해 p가 될 때까지의 토큰 안에서 뽑습니다 |
| Temperature | 확률을 온도 T로 나눈 뒤 다시 정규화합니다. T가 낮으면 상위 토큰에 몰리고, 높으면 고르게 퍼집니다 |
| 빔 서치 | 후보 문장 여러 개를 동시에 이어 가며 전체 확률이 높은 것을 남깁니다. 시간과 메모리가 더 듭니다 |

정답은 과제와 예산에 따라 다릅니다. 수학이나 코드는 답이 좁으니 temperature를 낮추고, 창작은 다양성이 필요하니 높입니다. 뒤에서 볼 반복 샘플링과 Self-Consistency도 "같은 분포에서 여러 번 뽑을 수 있다"는 이 성질 위에 서 있습니다.

## 3. 트랜스포머 한 바퀴

언어 모델 구조는 n-gram 모델(2010년대 이전), 첫 신경망 언어 모델(2003), 순환 신경망(RNN) 언어 모델(2010), LSTM(1997년 발명, 2014년부터 널리 쓰임)을 거쳐 2017년 트랜스포머("Attention Is All You Need")에 도착했습니다. 지금 LLM은 대부분 트랜스포머의 디코더 부분만 쓰는 **디코더 전용** 구조입니다.

<div class="slide-peek"><a class="peek-btn" href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=28" target="_blank" rel="noopener" data-src="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=28&amp;view=FitH"><span class="peek-ic">▸</span><span class="peek-lb">원본 슬라이드 p.28–40</span><span class="peek-t">디코더 전용 트랜스포머 한 바퀴</span></a></div>

강의는 "여기서 놓치면 나머지가 다 어려워진다"며 어텐션 층을 한 단계씩 쌓아 올립니다. 순서를 의사코드로 옮기면 다음과 같습니다.

```text
x = 임베딩(토큰) + 위치 임베딩
for 블록 in 1..N:
    h = LayerNorm(x)
    Q, K, V = h·W_Q, h·W_K, h·W_V          # 헤드마다 따로
    A = softmax(Q·Kᵀ / √d_k + 인과 마스크)  # 미래 토큰 자리는 -∞
    x = x + concat(A·V)·W_O                 # 잔차 연결
    x = x + FFN(LayerNorm(x))
p(다음 토큰) = softmax(LMHead(LayerNorm(x)))
```

말로 풀어 보겠습니다. 각 토큰을 벡터로 바꾸고(임베딩) 위치 정보를 더합니다. 어텐션 층에서는 토큰마다 세 가지 벡터를 만듭니다. 질문 역할의 **Q**(query), 색인 역할의 **K**(key), 내용 역할의 **V**(value). 도서관에 비유하면, Q는 "이런 책을 찾는다"는 검색어, K는 각 책의 색인 카드, V는 책의 내용입니다(해설용 비유). Q와 K의 내적으로 "이 토큰이 앞의 어느 토큰을 얼마나 참고할지"를 계산하고, 그 비율대로 V를 섞습니다. 인과 마스크는 아직 나오지 않은 미래 토큰을 못 보게 가리는 장치입니다. 이 계산을 여러 벌(멀티 헤드) 따로 해서 이어 붙이고, W_O로 원래 차원에 되돌린 다음 입력에 더합니다(잔차 연결). 피드포워드 층을 지나면 블록 하나가 끝나고, 이 블록을 N번 쌓은 뒤 마지막에 어휘 전체에 대한 확률을 냅니다.

트랜스포머가 RNN을 밀어낸 이유는 하나로 요약됩니다. 학습 때 **순차 연산 수가 O(1)**이라는 것. RNN은 앞 토큰 계산이 끝나야 다음 토큰을 계산할 수 있지만, 트랜스포머는 모든 위치를 한꺼번에 계산하므로 GPU 병렬 학습에 딱 맞습니다. 원 논문의 표에서도 트랜스포머가 더 좋은 성능을 더 적은 학습 비용으로 냈습니다. 대가는 시퀀스 길이 n에 대해 O(n²)인 비용입니다. 컨텍스트가 두 배 길어지면 어텐션 계산은 네 배가 됩니다.

### 3.1 선형 어텐션

그렇다면 이 제곱 비용을 피할 방법은 없을까요? softmax를 빼면 어텐션 식 전체가 선형이 되어 곱셈 순서를 바꿀 수 있습니다. (QKᵀ)V 대신 Q(KᵀV)를 계산하는 겁니다. 그러면 KᵀV 부분을 토큰이 하나 들어올 때마다 고정 크기 행렬 S에 더해 가는 방식으로 바꿀 수 있습니다. S₁, S₂, S₃처럼 상태를 갱신하며 나아가니, 결국 RNN과 같은 순환 구조가 됩니다. 여기에 덜 중요한 기억을 지우는 갱신 규칙을 넣은 것이 DeltaNet 같은 최근 변형입니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=61" target="_blank" rel="noopener"><img src="/assets/img/cs329z/02/p061.jpg" alt="어텐션 vs. 순환: 층당 계산량과 순차 연산 수 (원본 슬라이드 p.61)" loading="lazy"></a><figcaption>어텐션 vs. 순환: 층당 계산량과 순차 연산 수 · 출처: Stanford CS 329Z 2강 슬라이드 p.61 (Diyi Yang, Michael Ryan, John Yang) · 원 그림: Vaswani et al. (2017), Attention Is All You Need · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=61" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

선형 어텐션은 훨씬 빠르고 메모리를 적게 씁니다("Transformers are RNNs" 논문). 문제는 RULER 벤치마크에서 드러납니다. 긴 컨텍스트에서 **특정 정보를 정확히 찾아오는 능력**이 떨어집니다. 과거 전체를 고정 크기 상태 하나에 눌러 담았으니 당연한 결과입니다.

| | 풀 softmax 어텐션 | 선형 어텐션 |
|---|---|---|
| 길이에 따른 계산량 | O(n²) | O(n) |
| 과거를 보는 방식 | 모든 과거 토큰을 직접 참조 | 압축된 상태 하나를 참조 |
| 추론 메모리 | KV 캐시가 길이에 비례해 커짐 | 일정 |
| 긴 컨텍스트 | 강함 | 약함 |

그래서 실제 모델은 둘을 섞습니다. 슬라이드의 예인 Kimi K3는 몇 층마다 전체를 다시 보는 멀티 헤드(잠재) 어텐션 층을 두고, 나머지는 선형 어텐션 층으로 채웁니다.

컨텍스트 길이 제한도 짚고 넘어갑니다. 트랜스포머든 선형 어텐션이든 구조 자체가 길이를 막지는 않습니다. 다만 모델은 위치 임베딩 쓰는 법을 학습 때 본 길이까지만 배우기 때문에, 실제 한계는 **학습 때 쓴 컨텍스트 길이**입니다.

에이전트 쪽에서 이게 왜 중요할까요? 에이전트는 아주 긴 컨텍스트를 다루고, 추론 효율이 곧 설계 조건이 됩니다. 모델 구조를 알면 용도에 맞는 모델을 고를 수 있고, 그 모델의 강점과 약점에 맞춰 하네스(모델을 감싸 도구, 메모리, 실행 흐름을 붙이는 코드)와 스캐폴드를 짤 수 있습니다.

## 4. 학습

### 4.1 손실 함수

학습 데이터에 "The class was about how agents work…"라는 문장이 있다고 합시다. "The class was about" 다음에 모델이 정답 "how"에 준 확률이 0.0124라면, 이 위치의 손실은 -log(0.0124)입니다(슬라이드는 상용로그로 1.907을 적었습니다). 정답에 높은 확률을 줄수록 손실이 작아집니다. 어휘 전체로 보면, 정답 자리만 1이고 나머지는 0인 분포와 모델 분포 사이의 교차 엔트로피(cross entropy)를 줄이는 일입니다.

### 4.2 사전학습

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=104" target="_blank" rel="noopener"><img src="/assets/img/cs329z/02/p104.jpg" alt="사전학습 데이터 파이프라인의 예: Nemotron-CC-Math (원본 슬라이드 p.104)" loading="lazy"></a><figcaption>사전학습 데이터 파이프라인의 예: Nemotron-CC-Math · 출처: Stanford CS 329Z 2강 슬라이드 p.104 (Diyi Yang, Michael Ryan, John Yang) · 원 그림: Nemotron-CC-Math (arXiv:2508.15096) · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=104" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

사전학습은 웹 규모 데이터로 다음 토큰 예측을 배우는 단계입니다. 데이터는 HTML에서 텍스트를 뽑고, 규칙 기반 필터, 언어 식별, 중복 제거, 품질 필터를 거쳐 만듭니다(DataComp-LM의 파이프라인). 슬라이드에 실린 DCLM 원시 데이터 예시를 보면 이 작업이 왜 필요한지 바로 이해됩니다. 애니메이션 포럼 글, 요리 학교 기사, Fortran 함수 설명서가 한 페이지에 뒤섞여 있습니다. 어떤 데이터를 어떤 비율로 섞을지(데이터 혼합, Olmix)도 모델 능력을 좌우합니다. 수학 데이터만 따로 정제한 Nemotron-CC-Math(**1,330억 토큰**), 여러 출처를 섞은 The Pile이 예입니다.

### 4.3 중간학습과 사후학습

중간학습(midtraining)은 사전학습 후반에 수학이나 코드처럼 목표 도메인의 비중을 높여 학습을 이어 가는 단계입니다. 슬라이드에 소개된 "The Finetuner's Fallacy" 연구는 파인튜닝용 데이터를 나중에 따로 쓰기보다 **사전학습 단계에 섞는 편이 낫다**는 결과를 보여 줍니다.

사후학습은 지시 튜닝(instruction finetuning — 지시와 모범 답 쌍으로 학습해 지시를 따르게 만드는 단계)에서 시작해, 사람이 두 답 중 나은 쪽을 고른 선호 데이터로 학습하는 RLHF로 이어집니다. 그런데 사람 피드백에는 문제가 있습니다. 강의는 네 가지를 꼽습니다.

- 평가자가 늘 믿을 만하지 않습니다.
- 사람마다 선호가 다릅니다.
- 사람이 좋아하는 답을 쫓다 보면, 모델이 **아첨하거나 권위 있게 들리는** 답을 내도록 최적화됩니다.
- 데이터를 비윤리적으로 모으는 경우도 있습니다.

그래서 등장한 것이 RLVR(Reinforcement Learning with Verifiable Rewards)입니다. 사람 판단 대신 **자동으로 확인할 수 있는 보상**을 씁니다. 단위 테스트 통과, Lean 증명 검증, 정답과 정확히 일치, 시스템 상태 확인 같은 것들입니다. 수학과 코드에서 특히 효과가 큽니다. 슬라이드가 붙인 경고는 하나입니다. 검증기를 신중하게 설계하라. 검증기에 구멍이 있으면 모델은 문제를 푸는 대신 **그 구멍을 찾아냅니다**(보상 해킹). 이 주제는 9강과 17강에서 다시 나옵니다.

### 4.4 에이전트 특화 학습

마지막 단계는 에이전트로 일한 기록(궤적)으로 학습하는 것입니다. 슬라이드의 예인 SWE-smith는 실제 저장소에 버그를 자동으로 심어 소프트웨어 엔지니어링 과제와 실행 환경을 대량으로 만들고, 그 과제를 푼 궤적으로 모델을 학습시킵니다. 11강에서 자세히 다룹니다.

## 5. 추론: 비용은 어디서 나오나

모델을 실제로 돌릴 때 비용은 어디서 나올까요? 추론은 두 국면으로 나뉩니다.

- **Prefill**: 프롬프트 전체를 한 번에 처리합니다. 계산량은 많지만 모든 위치를 병렬로 계산할 수 있습니다.
- **Decode**: 답을 한 토큰씩 만듭니다. 토큰 하나를 만들 때마다 지금까지 쌓인 K와 V를 메모리에서 읽어 와야 해서, **메모리 대역폭**이 병목이 됩니다.

GPU 성능을 계산 한계와 메모리 대역폭 한계로 나눠 보는 루프라인(roofline) 모델로 그리면, prefill은 계산 한계 쪽에, decode는 메모리 한계 쪽에 놓입니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=123" target="_blank" rel="noopener"><img src="/assets/img/cs329z/02/p123.jpg" alt="Prefill과 Decode: 프롬프트는 한 번에, 출력은 한 토큰씩 (원본 슬라이드 p.123)" loading="lazy"></a><figcaption>Prefill과 Decode: 프롬프트는 한 번에, 출력은 한 토큰씩 · 출처: Stanford CS 329Z 2강 슬라이드 p.123 (Diyi Yang, Michael Ryan, John Yang) · 원 그림: Hugging Face 블로그 (tngtech) · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=123" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

KV 캐시는 이미 계산한 토큰의 K와 V를 저장해 두는 장치입니다. 새 토큰을 만들 때 앞 토큰을 다시 계산하지 않고 캐시에서 꺼내 씁니다. 에이전트 설계자에게 이게 중요한 이유는 하나입니다. 컨텍스트 **중간**을 고치면 그 뒤 모든 토큰의 위치와 어텐션 값이 바뀌어 캐시를 통째로 버려야 합니다. 슬라이드는 대화 중간에 "Actually" 한 단어를 끼워 넣었을 뿐인데 그 뒤 모든 위치 임베딩이 바뀌어 캐시가 무효가 되는 그림을 보여 줍니다. 그래서 실전 팁이 나옵니다. **새 정보는 뒤에 덧붙여라**(6.2절).

추측 디코딩(speculative decoding)은 작은 초안 모델이 토큰 여러 개를 먼저 제안하고, 큰 모델이 한 번의 계산으로 검증해 맞는 데까지 받아들이는 방식입니다. "Once upon a time there"처럼 다음 말이 뻔한 구간에서는 여러 토큰을 한 번에 확정할 수 있습니다. 코드처럼 예측하기 쉬운 도메인일수록 이득이 큽니다.

### 5.1 추론 시간 스케일링

모델을 더 학습시키지 않고, 추론할 때 계산을 더 써서 성능을 올리는 방법들입니다. 출발점은 답 전에 생각 과정을 쓰게 하는 Chain-of-Thought 프롬프팅입니다.

추론(reasoning) 모델은 이 습관을 학습으로 키운 모델입니다. 슬라이드의 문제를 보겠습니다. "80달러짜리 재킷 가격을 25% 올렸다가, 새 가격에서 25% 할인하면 최종 가격은?" 일반 LLM은 "25% 올리고 25% 내리면 그대로니까 80달러"라고 답하기 쉽습니다. 추론 모델은 계산하다가 스스로 멈춥니다. "잠깐, 상쇄되려면 같은 금액이 기준이어야 하는데 할인은 오른 가격에 적용된다." 그리고 80 + 20 = 100, 100 − 25 = **75달러**라는 답을 냅니다.

생각을 얼마나 길게 할지(노력 수준)를 조절하는 방법도 제각각입니다.

| 모델 | 방법 |
|---|---|
| GPT-OSS | 시스템 프롬프트에 `Reasoning: low/medium/high`를 적습니다 |
| Thinking Machines Inkling | 답 길이에 주는 벌점 계수 λ를 노력 수준에 따라 바꿉니다 |
| Moonshot Kimi K3 | 맞으면 1, 틀리면 0, 틀린 데다 예산까지 넘기면 −1을 보상으로 줍니다 |
| 증류 방식 | 노력 수준별로 따로 학습한 교사 모델 여러 개를 학생 모델 하나로 증류합니다 |

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=147" target="_blank" rel="noopener"><img src="/assets/img/cs329z/02/p147.jpg" alt="검증기가 없을 때: Self-Consistency (원본 슬라이드 p.147)" loading="lazy"></a><figcaption>검증기가 없을 때: Self-Consistency · 출처: Stanford CS 329Z 2강 슬라이드 p.147 (Diyi Yang, Michael Ryan, John Yang) · 원 그림: Wang et al. (2022), arXiv:2203.11171 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=147" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

반복 샘플링(Large Language Monkeys 연구)은 답을 여러 번 뽑는 단순한 방법입니다. 정답을 확인할 검증기가 있으면 여러 샘플 중 **하나만 맞아도** 되므로, 샘플 수를 늘릴수록 푼 문제 비율이 꾸준히 올라갑니다. 검증기가 없으면 Self-Consistency처럼 가장 많이 나온 답을 고릅니다.

## 6. 에이전트를 위한 LLM

### 6.1 구조화된 입출력

복합 AI 시스템에서는 LLM의 출력이 다른 부품의 입력이 됩니다. 부품끼리 어떤 형식으로 주고받을지 약속이 있어야 하고, 형식이 한 번 깨지면 시스템 전체가 멈춥니다. 강의는 형식을 지키게 하는 방법 세 가지를 소개합니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=155" target="_blank" rel="noopener"><img src="/assets/img/cs329z/02/p155.jpg" alt="DSPy Signature: 필드와 타입으로 출력 형식을 선언 (원본 슬라이드 p.155)" loading="lazy"></a><figcaption>DSPy Signature: 필드와 타입으로 출력 형식을 선언 · 출처: Stanford CS 329Z 2강 슬라이드 p.155 (Diyi Yang, Michael Ryan, John Yang) · 원 그림: dspy.ai · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=155" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

**첫째, 제약 디코딩.** 정해진 문법에 맞지 않는 토큰은 아예 생성하지 못하게 막습니다. SGLang은 유한 상태 기계(FSM)로 이 작업을 효율적으로 합니다.

**둘째, 프롬프트로 형식 정하기.** DSPy Signature가 대표적입니다. 개발자가 입력 필드 `message`와 출력 필드 `name`, `email`(문자열 또는 None), `intent`(meeting, intro, follow-up 중 하나)를 타입과 함께 선언하면, DSPy가 각 필드를 `[[ ## name ## ]]` 같은 표시로 구분하라는 시스템 프롬프트를 만들어 줍니다. "I'm Sarah(sarah@acme.co). Meet Thursday?"라는 메시지가 들어오면, 모델은 이름, 이메일, 의도를 정해진 칸에 채워 답합니다.

**셋째, 모델 자체를 제한하기.** 임베딩 위에 작은 분류 헤드를 붙여 정해진 선택지 중 하나만 내게 합니다. 요즘 "System One 모델"이라 부르는 것도 선택지를 바꿀 수 있는 분류기에 가깝습니다. Toolformer 같은 도구 호출도 넓게 보면 구조화 출력의 한 형태입니다.

### 6.2 컨텍스트 엔지니어링

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=161" target="_blank" rel="noopener"><img src="/assets/img/cs329z/02/p161.jpg" alt="프롬프트 엔지니어링 vs. 컨텍스트 엔지니어링 (원본 슬라이드 p.161)" loading="lazy"></a><figcaption>프롬프트 엔지니어링 vs. 컨텍스트 엔지니어링 · 출처: Stanford CS 329Z 2강 슬라이드 p.161 (Diyi Yang, Michael Ryan, John Yang) · 원 그림: Anthropic, Effective context engineering for AI agents · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=161" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

에이전트의 컨텍스트에는 시스템 프롬프트, 대화 기록, 메모리, 도구 호출 결과, 첨부 파일이 계속 쌓입니다. 그냥 전부 넣으면 안 될까요? OOLONG 벤치마크가 답합니다. 컨텍스트가 길어질수록 긴 입력 안에서 추론하고 정보를 모으는 능력이 **떨어집니다**. 이 현상을 context rot이라고 부릅니다. 컨텍스트 창은 클수록 좋은 저장 공간이 아니라, 채울수록 성능이 떨어지는 자원인 셈입니다.

컨텍스트를 짜는 정답은 없고, 숙제 1에서 직접 실험해 보게 됩니다. 강의의 실전 팁은 다섯 가지입니다.

- **군더더기를 줄입니다.** 코딩 에이전트 Pi는 도구가 read, write, edit, bash 네 개뿐입니다.
- **검색으로 고릅니다.** 가장 관련 있는 메모리나 파일만 꺼내 넣습니다. 다음 강의(RAG)의 주제입니다.
- **새 정보는 뒤에 붙입니다.** KV 캐시를 지키기 위해서입니다.
- **바꿀 때는 측정합니다.** 컨텍스트 구성을 바꿀 때마다 벤치마크나 평가를 돌립니다.
- **압축(compaction)은 신중하게.** 압축할 때쯤이면 컨텍스트가 이미 매우 깁니다. 너무 많이 남기면 곧 또 압축해야 하고, 너무 많이 버리면 과제에 필요한 맥락을 잃습니다.

전혀 다른 접근도 하나 소개됩니다. Recursive Language Model(RLM)은 긴 입력을 컨텍스트에 넣지 않고 **변수로** 들고 있습니다. 모델이 코드를 써서 필요한 부분을 쪼개 보고, 자기 자신을 다시 호출합니다. 무엇을 넣을지 사람이 정하는 대신 모델이 직접 입력을 탐색하는 방식입니다.

## 7. 정리

2강은 다섯 덩어리로 정리됩니다.

1. 언어 모델은 토큰 시퀀스의 확률분포이고, 디코딩 방법이 행동을 바꿉니다.
2. 아키텍처(풀 어텐션, 선형 어텐션, 둘의 혼합)가 긴 컨텍스트 성능과 비용을 정합니다.
3. 학습 단계, 특히 RLVR을 보면 모델이 어떤 과제에 강한지 알 수 있습니다.
4. 추론 비용은 KV 캐시가 좌우하고, 여기서 "새 정보는 뒤에"라는 설계 규칙이 나옵니다.
5. 컨텍스트는 길수록 성능이 떨어지는 자원이라, 무엇을 넣을지 골라야 합니다.

그렇다면 무엇을 넣을지는 어떻게 고를까요? 첫 번째 답이 검색이고, 3강의 RAG가 이어서 다룹니다.

## 셀프 체크

답을 먼저 떠올려 보고 펼쳐 보세요.

<details class="qa"><summary><span class="qn">Q1</span>언어 모델이 생성 모델인 이유와, 그 성질을 활용하는 에이전트 기법 하나는?</summary><div class="qa-a"><p>토큰 시퀀스의 분포 자체를 모델링하므로 샘플을 뽑을 수 있습니다. 이 성질을 쓰는 기법으로 반복 샘플링(검증기와 함께)과 Self-Consistency(다수결)가 있습니다.</p></div></details>

<details class="qa"><summary><span class="qn">Q2</span>선형 어텐션이 빠른데도 최신 모델이 풀 어텐션 층을 남겨 두는 이유는?</summary><div class="qa-a"><p>선형 어텐션은 과거를 고정 크기 상태로 압축하므로 긴 컨텍스트에서 특정 정보를 정확히 찾아오는 능력이 약합니다. 몇 층의 풀 어텐션이 이 약점을 메웁니다.</p></div></details>

<details class="qa"><summary><span class="qn">Q3</span>Prefill과 decode의 병목은 각각 무엇인가요?</summary><div class="qa-a"><p>Prefill은 계산량(병렬 처리는 가능), decode는 메모리 대역폭(토큰마다 KV 캐시를 읽어야 함)입니다.</p></div></details>

<details class="qa"><summary><span class="qn">Q4</span>"컨텍스트에는 새 정보를 뒤에 덧붙여라"는 팁의 근거는?</summary><div class="qa-a"><p>앞부분을 바꾸면 그 뒤 모든 토큰의 KV 캐시가 무효가 되어 다시 계산해야 하므로 비용과 지연이 늘어납니다.</p></div></details>

<details class="qa"><summary><span class="qn">Q5</span>RLVR의 "검증 가능한 보상" 예를 세 가지 들고, 주의할 점을 말해 보세요.</summary><div class="qa-a"><p>단위 테스트, Lean 증명, 정답 일치, 시스템 상태 확인 등이 있습니다. 검증기에 허점이 있으면 모델이 그 허점을 노리므로(보상 해킹) 검증기를 신중하게 설계해야 합니다.</p></div></details>


## 참고문헌

1. Vaswani et al. (2017), *Attention Is All You Need*, NeurIPS.
2. Katharopoulos et al. (2020), *Transformers are RNNs: Fast Autoregressive Transformers with Linear Attention*, ICML.
3. Brown et al. (2024), *Large Language Monkeys: Scaling Inference Compute with Repeated Sampling*, arXiv:2407.21787.
4. Rajasekaran et al. (2025), *Effective Context Engineering for AI Agents*, Anthropic.
5. Diyi Yang, Michael Ryan, John Yang (2026). *CS 329Z: Engineering AI Agents*, L02: LLMs for Builders, Stanford University. <https://cs329z.stanford.edu/>

<p class="small muted">이 글은 공개된 강의 슬라이드를 바탕으로 공부하며 다시 쓴 비공식 노트입니다. 본문 그림은 원 슬라이드에서 잘라 왔고, 캡션에 슬라이드 쪽수와 원 그림의 출처를 적었습니다. 해설자가 덧붙인 예시는 본문에 그렇게 표시했습니다.</p>
