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

강의는 여기서 슬라이드 한 장을 통째로 경고에 씁니다. "**여기서 놓치면 나머지 강의가 전부 헷갈립니다.**" 그리고 "The class was about" 네 단어를 들고 어텐션 층을 30장 넘는 슬라이드에 걸쳐 한 조각씩 쌓아 올립니다. 순서를 의사코드로 옮기면 다음과 같습니다.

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

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=40" target="_blank" rel="noopener"><img src="/assets/img/cs329z/02/slides/p040.jpg" alt="어텐션 층 한 장 요약: Q, K, V → 점수표 → 마스크 → softmax → V 섞기 (원본 슬라이드 p.40)" loading="lazy"></a><figcaption>어텐션 층 한 장 요약: Q, K, V → 점수표 → 마스크 → softmax → V 섞기 · 출처: Stanford CS 329Z 2강 슬라이드 p.40 (Diyi Yang, Michael Ryan, John Yang) · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=40" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

한 문단으로 읽으면 그럴듯한데, 막상 "그래서 QKᵀ가 정확히 뭘 하는 건데?"라고 물으면 막히기 쉽습니다. 원본 강의는 이 부분을 그림 한 장씩 쌓아 가며 아주 천천히 설명합니다. 그 흐름을 아래에 그대로 옮겨 두었습니다.

<details class="deep">
<summary><span class="deep-tag">깊이 보기</span><span class="deep-t">어텐션 층을 슬라이드 16장으로 한 단계씩</span><span class="deep-m">원본 p.29–60 · ←/→ 키로 넘기기</span></summary>
<div class="deep-body">
<p>원본 슬라이드는 같은 그림에 조각을 하나씩 더해 가는 애니메이션입니다. 새 조각이 붙는 장면만 골라 16장으로 줄였습니다. 그림에서 <strong>무엇이 새로 생겼는지</strong>를 보고, 아래 설명을 읽는 순서로 넘기면 됩니다.</p>
<div class="stepper">
<figure class="step"><a href="/assets/img/cs329z/02/slides/p029.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p029.jpg" alt="토큰마다 임베딩 벡터를 꺼내는 단계 (원본 슬라이드 p.29)" loading="lazy"></a><figcaption><b>임베딩.</b> "The class was about" 네 토큰이 각각 벡터(점이 줄지어 선 막대)로 바뀝니다. 단어마다 커다란 표에서 한 줄씩 꺼내 오는 셈입니다. 이 단계의 벡터는 <strong>자기 단어만</strong> 압니다. 옆에 무슨 단어가 있는지는 모릅니다.<span class="src">원본 슬라이드 p.29 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=29" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/02/slides/p030.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p030.jpg" alt="임베딩에 위치 임베딩을 더하는 단계 (원본 슬라이드 p.30)" loading="lazy"></a><figcaption><b>위치 임베딩.</b> 왼쪽의 검은 막대가 위치 벡터이고, + 표시가 덧셈입니다. 왜 필요할까요? 뒤에 나올 어텐션은 순서를 모릅니다. "class was"와 "was class"가 똑같아 보입니다. 그래서 "나는 세 번째 자리"라는 정보를 벡터에 미리 더해 둡니다.<span class="src">원본 슬라이드 p.30 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=30" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/02/slides/p034.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p034.jpg" alt="토큰 벡터를 행렬로 모으고 LayerNorm을 적용 (원본 슬라이드 p.34)" loading="lazy"></a><figcaption><b>한곳으로 모으기.</b> 네 토큰 벡터가 화살표를 따라 행렬 하나로 모입니다(한 행이 토큰 하나). 지금까지 따로 놀던 토큰이 <strong>처음으로 서로를 보는</strong> 곳이 여기입니다. 강의가 바로 앞 p.32에서 "여기서 놓치면 나머지 강의가 전부 헷갈린다"고 못 박은 층이죠. 들어가기 전에 LayerNorm으로 각 벡터의 값 크기를 고르게 맞춥니다. 층이 깊어져도 숫자가 폭주하지 않게 하는 장치입니다.<span class="src">원본 슬라이드 p.34 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=34" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/02/slides/p035.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p035.jpg" alt="W_Q, W_K, W_V를 곱해 Q, K, V를 만드는 단계 (원본 슬라이드 p.35)" loading="lazy"></a><figcaption><b>Q, K, V 만들기.</b> 같은 입력에 서로 다른 가중치 행렬 W<sub>Q</sub>, W<sub>K</sub>, W<sub>V</sub>를 곱해 세 가지 벡터를 만듭니다. <strong>Q</strong>(query)는 "나는 이런 정보가 필요해", <strong>K</strong>(key)는 "나는 이런 정보를 갖고 있어", <strong>V</strong>(value)는 "실제로 건네줄 내용"입니다. 같은 단어라도 묻는 얼굴, 답하는 얼굴, 내주는 얼굴을 따로 갖는 셈입니다.<span class="src">원본 슬라이드 p.35 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=35" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/02/slides/p036.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p036.jpg" alt="Q와 K 전치를 곱해 점수표를 만드는 단계 (원본 슬라이드 p.36)" loading="lazy"></a><figcaption><b>QKᵀ: 점수표.</b> Q와 K(의 전치)를 곱하면 토큰×토큰 크기의 점수표가 나옵니다. i행 j열은 "i번째 토큰의 질문이 j번째 토큰의 색인과 얼마나 맞는가"(내적)입니다. 토큰 4개면 4×4=16칸, n개면 <strong>n²칸</strong>. 컨텍스트가 길수록 비싸지는 이유가 바로 이 표입니다.<span class="src">원본 슬라이드 p.36 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=36" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/02/slides/p037.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p037.jpg" alt="점수표의 미래 칸을 가리는 인과 마스크 (원본 슬라이드 p.37)" loading="lazy"></a><figcaption><b>인과 마스크.</b> 검은 칸이 대각선 위쪽, 즉 <strong>미래</strong> 자리입니다. 학습 때는 문장 전체를 한 번에 넣기 때문에, 가리지 않으면 "class" 자리에서 다음 단어 "was"를 미리 보고 맞히는 커닝이 됩니다. 그래서 그 칸을 −∞로 채웁니다. −∞는 다음 단계 softmax를 지나면 정확히 0이 됩니다.<span class="src">원본 슬라이드 p.37 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=37" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/02/slides/p038.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p038.jpg" alt="점수를 루트 d_k로 나누는 단계 (원본 슬라이드 p.38)" loading="lazy"></a><figcaption><b>√d<sub>k</sub>로 나누기.</b> 벡터 차원 d<sub>k</sub>가 커지면 내적 값도 커집니다(더하는 항이 많아지니까요). 점수가 너무 크면 softmax가 한 칸에 거의 1을 몰아주고 나머지를 0으로 만들어, 학습 신호(기울기)가 거의 사라집니다. 그래서 √d<sub>k</sub>로 나눠 크기를 눌러 줍니다. d<sub>k</sub>=64라면 8로 나누는 식입니다(해설용 예시).<span class="src">원본 슬라이드 p.38 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=38" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/02/slides/p039.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p039.jpg" alt="softmax로 어텐션 가중치를 만드는 단계 (원본 슬라이드 p.39)" loading="lazy"></a><figcaption><b>softmax.</b> 각 행을 0~1 사이, 합이 1인 비율로 바꿉니다. 이것이 <strong>어텐션 가중치</strong>입니다. 결과가 아래 삼각형 모양인 게 보이시나요? 미래 칸이 0이 된 흔적입니다. 첫 행 "The"는 볼 수 있는 게 자기 자신뿐이라 가중치가 1 하나입니다.<span class="src">원본 슬라이드 p.39 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=39" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/02/slides/p040.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p040.jpg" alt="가중치로 V를 섞어 출력을 만드는 단계 (원본 슬라이드 p.40)" loading="lazy"></a><figcaption><b>V 섞기.</b> 가중치대로 V를 섞습니다. "about" 자리의 출력은 The, class, was, about의 V를 각각의 가중치만큼 더한 벡터입니다. 왼쪽에 적힌 Attention(Q,K,V) = softmax(QKᵀ/√d<sub>k</sub>)V는 지금까지의 다섯 단계를 한 줄로 쓴 것입니다. 이 식이 눈에 안 들어왔다면, 바로 아래 "숫자로 계산해 보기"를 펼쳐 보세요.<span class="src">원본 슬라이드 p.40 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=40" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/02/slides/p041.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p041.jpg" alt="W_O로 모델 차원으로 투영하는 단계 (원본 슬라이드 p.41)" loading="lazy"></a><figcaption><b>W<sub>O</sub>로 되돌리기.</b> 섞은 결과에 W<sub>O</sub>를 곱해 원래 모델 차원으로 돌려놓습니다. 다음 층이 같은 크기의 입력을 받아야 블록을 계속 쌓을 수 있으니까요.<span class="src">원본 슬라이드 p.41 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=41" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/02/slides/p042.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p042.jpg" alt="입력을 출력에 더하는 잔차 연결 (원본 슬라이드 p.42)" loading="lazy"></a><figcaption><b>잔차 연결.</b> 왼쪽에서 크게 돌아 올라가는 화살표가 잔차 연결(residual connection)입니다. 어텐션 층을 건너뛰어 입력을 출력에 그대로 더합니다. 출력 = x + Attention(x). 층이 무엇을 배우든 원래 정보는 남고, 층이 수십 개로 깊어져도 학습 신호가 이 지름길로 흘러갑니다.<span class="src">원본 슬라이드 p.42 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=42" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/02/slides/p047.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p047.jpg" alt="멀티 헤드 어텐션: 여러 벌의 가중치, 출력 이어 붙이기, 큰 투영 행렬 (원본 슬라이드 p.47)" loading="lazy"></a><figcaption><b>멀티 헤드.</b> 지금까지의 계산을 여러 벌 동시에 합니다. ① W<sub>Q</sub>, W<sub>K</sub>, W<sub>V</sub>를 헤드 수만큼 따로 두고 ② 헤드별 출력을 옆으로 이어 붙인 뒤 ③ 더 큰 W<sub>O</sub>로 한 번에 투영합니다. 한 헤드는 "주어와 동사"를, 다른 헤드는 "바로 앞 단어"를 보는 식으로 <strong>서로 다른 관계를 동시에</strong> 잡을 수 있습니다(해설용 예시 — 각 헤드가 실제로 무엇을 보는지는 학습이 정합니다).<span class="src">원본 슬라이드 p.47 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=47" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/02/slides/p054.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p054.jpg" alt="LayerNorm, 피드포워드, 잔차 연결로 블록의 후반부를 만드는 단계 (원본 슬라이드 p.54)" loading="lazy"></a><figcaption><b>피드포워드 층.</b> 블록의 나머지 절반입니다. LayerNorm → 피드포워드(토큰마다 따로 적용되는 작은 2층 신경망) → 잔차 연결. 어텐션이 <strong>토큰 사이로 정보를 옮기는</strong> 층이라면, 피드포워드는 <strong>각 토큰 자리에서 그 정보를 가공하는</strong> 층입니다.<span class="src">원본 슬라이드 p.54 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=54" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/02/slides/p056.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p056.jpg" alt="트랜스포머 블록을 N번 쌓는 단계 (원본 슬라이드 p.56)" loading="lazy"></a><figcaption><b>블록을 N번.</b> 어텐션 + 피드포워드가 트랜스포머 블록 하나입니다. 같은 모양의 블록을 N번 쌓습니다. 층마다 가중치는 다르고, 위로 갈수록 각 토큰 벡터에 문맥이 더 많이 섞입니다.<span class="src">원본 슬라이드 p.56 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=56" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/02/slides/p059.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p059.jpg" alt="LM Head와 softmax로 다음 토큰 확률을 내는 단계 (원본 슬라이드 p.59)" loading="lazy"></a><figcaption><b>LM Head와 softmax.</b> 마지막 LayerNorm 뒤에 LM Head가 벡터를 어휘 크기(수만~수십만 차원)의 점수로 바꾸고, softmax가 그것을 확률로 바꿉니다. 2절에서 본 "다음 토큰 확률분포"가 나오는 곳이 여기입니다.<span class="src">원본 슬라이드 p.59 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=59" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/02/slides/p060.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p060.jpg" alt="모든 위치에서 동시에 다음 토큰 확률을 내는 모습 (원본 슬라이드 p.60)" loading="lazy"></a><figcaption><b>모든 자리에서 한꺼번에.</b> 네 자리 모두에서 동시에 다음 토큰 확률이 나옵니다. "The" 자리는 "class"를, "class" 자리는 "was"를 맞히는 식이죠. 마스크 덕분에 커닝 없이 문장 하나로 n개의 예측을 한 번에 채점합니다. 다음 문단의 "순차 연산 O(1)"이 바로 이 그림의 뜻입니다.<span class="src">원본 슬라이드 p.60 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=60" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
</div>
<button class="deep-close" type="button">▴ 접기</button>
</div>
</details>

<details class="deep">
<summary><span class="deep-tag">깊이 보기</span><span class="deep-t">숫자로 한 번 계산해 보기</span><span class="deep-m">해설용 예시 · 토큰 3개, d<sub>k</sub>=2</span></summary>
<div class="deep-body" markdown="1">

식은 눈으로 읽을 때보다 손으로 한 번 계산할 때 훨씬 잘 들어옵니다. 토큰 3개("The", "class", "was")에 벡터 크기가 2인 아주 작은 어텐션을 직접 돌려 보겠습니다. 숫자는 계산하기 쉽게 고른 **해설용 예시**입니다. 실제 모델은 이걸 수천 차원, 수천~수십만 토큰으로 합니다.

**0. 재료.** 각 토큰에 W<sub>Q</sub>, W<sub>K</sub>, W<sub>V</sub>를 곱해 이런 Q, K, V가 나왔다고 하겠습니다.

| 토큰 | Q (질문) | K (색인) | V (내용) |
|---|---|---|---|
| The | [1, 0] | [1, 0] | [1, 0] |
| class | [0, 2] | [0, 1] | [0, 1] |
| was | [2, 1] | [1, 1] | [0.5, 0.5] |

**1. 점수표 QKᵀ.** i행 j열 = (i번째 Q)·(j번째 K). 예를 들어 "was" 행의 "class" 칸은 [2,1]·[0,1] = 0×2+1×1 = **1**입니다.

| Q \ K | The | class | was |
|---|---|---|---|
| The | 1 | 0 | 1 |
| class | 0 | 2 | 2 |
| was | 2 | 1 | 3 |

**2. 마스크 + √d<sub>k</sub>로 나누기.** 대각선 위(미래)는 −∞, 나머지는 √2≈1.41로 나눕니다.

| | The | class | was |
|---|---|---|---|
| The | 0.71 | −∞ | −∞ |
| class | 0 | 1.41 | −∞ |
| was | 1.41 | 0.71 | 2.12 |

눈여겨볼 칸이 하나 있습니다. "class" 행의 "was" 칸은 원래 점수가 **2**로 꽤 높았습니다. 하지만 "class" 시점에는 "was"가 아직 나오지 않은 단어라 −∞로 지워졌습니다. 이게 커닝 방지입니다.

**3. 행마다 softmax.** 각 행을 e<sup>x</sup>로 바꾼 뒤 행의 합으로 나눕니다. "was" 행이면 e<sup>1.41</sup>≈4.11, e<sup>0.71</sup>≈2.03, e<sup>2.12</sup>≈8.34이고 합이 14.48이니, 4.11/14.48≈0.28 식으로 계산합니다.

| 어텐션 가중치 | The | class | was |
|---|---|---|---|
| The | **1.00** | 0 | 0 |
| class | 0.20 | **0.80** | 0 |
| was | 0.28 | 0.14 | **0.58** |

**4. 가중치로 V 섞기.** "was" 자리의 출력은 0.28×[1,0] + 0.14×[0,1] + 0.58×[0.5,0.5] = **[0.57, 0.43]**입니다. 같은 방식으로 "The"는 [1, 0], "class"는 [0.2, 0.8]이 나옵니다.

정리하면, "was"의 새 벡터는 자기 자신 58%, "The" 28%, "class" 14%를 섞은 결과입니다. 처음엔 자기 단어만 알던 벡터가 **앞 문맥을 품은 벡터**로 바뀌었습니다. 이걸 층마다, 헤드마다 반복하는 게 트랜스포머입니다.

> **핵심:** QKᵀ는 "누가 누구를 얼마나 볼지" 점수표, 마스크는 미래 가리기, √d<sub>k</sub>는 점수 크기 조절, softmax는 점수를 비율로, ×V는 그 비율대로 내용 섞기입니다.

어텐션이 왜 이런 모양이 되었는지(seq2seq의 병목, 셀프 어텐션의 세 장벽)부터 차근차근 보고 싶다면 [CS224N 5강 노트](/lectures/transformers/2026/11/30/cs224n-05-transformers.html)가 이어서 읽기 좋습니다.

<button class="deep-close" type="button">▴ 접기</button>
</div>
</details>

트랜스포머가 RNN을 밀어낸 이유는 하나로 요약됩니다. 학습 때 **순차 연산 수가 O(1)**이라는 것. RNN은 앞 토큰 계산이 끝나야 다음 토큰을 계산할 수 있지만, 트랜스포머는 위 그림 마지막 장처럼 모든 위치를 한꺼번에 계산하므로 GPU 병렬 학습에 딱 맞습니다. 원 논문의 표에서도 트랜스포머가 더 좋은 성능을 더 적은 학습 비용으로 냈습니다. 대가는 시퀀스 길이 n에 대해 O(n²)인 비용입니다. 컨텍스트가 두 배 길어지면 어텐션 계산은 네 배가 됩니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=61" target="_blank" rel="noopener"><img src="/assets/img/cs329z/02/p061.jpg" alt="어텐션 vs. 순환: 층당 계산량과 순차 연산 수 (원본 슬라이드 p.61)" loading="lazy"></a><figcaption>어텐션 vs. 순환: 층당 계산량과 순차 연산 수 · 출처: Stanford CS 329Z 2강 슬라이드 p.61 (Diyi Yang, Michael Ryan, John Yang) · 원 그림: Vaswani et al. (2017), Attention Is All You Need · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=61" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

### 3.1 선형 어텐션

그렇다면 이 제곱 비용을 피할 방법은 없을까요? softmax를 빼면 어텐션 식 전체가 선형이 되어 곱셈 순서를 바꿀 수 있습니다. (QKᵀ)V 대신 Q(KᵀV)를 계산하는 겁니다. 그러면 KᵀV 부분을 토큰이 하나 들어올 때마다 고정 크기 행렬 S에 더해 가는 방식으로 바꿀 수 있습니다. S₁, S₂, S₃처럼 상태를 갱신하며 나아가니, 결국 RNN과 같은 순환 구조가 됩니다. 여기에 덜 중요한 기억을 지우는 갱신 규칙을 넣은 것이 DeltaNet 같은 최근 변형입니다.

<details class="deep">
<summary><span class="deep-tag">깊이 보기</span><span class="deep-t">선형 어텐션을 슬라이드 8장으로 한 단계씩</span><span class="deep-m">원본 p.64–82</span></summary>
<div class="deep-body">
<p>위에서 본 어텐션 그림에서 출발해, softmax를 빼고, 곱하는 순서를 바꾸고, 토큰을 하나씩 흘려 보내는 과정입니다. 풀 어텐션 그림과 나란히 놓고 보면 <strong>n×n 점수표가 사라지고 작은 정사각형 S가 그 자리를 차지하는 것</strong>이 보입니다.</p>
<div class="stepper">
<figure class="step"><a href="/assets/img/cs329z/02/slides/p066.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p066.jpg" alt="softmax를 뺀 선형 어텐션 (원본 슬라이드 p.66)" loading="lazy"></a><figcaption><b>softmax를 뺀다.</b> 풀 어텐션 식에서 softmax를 지워 봅시다. 그러면 남는 건 Q, Kᵀ, V 세 행렬의 곱뿐입니다.<span class="src">원본 슬라이드 p.66 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=66" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/02/slides/p067.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p067.jpg" alt="K와 V를 먼저 곱하도록 결합 순서를 바꾸는 단계 (원본 슬라이드 p.67)" loading="lazy"></a><figcaption><b>곱하는 순서를 바꾼다.</b> 슬라이드의 말대로 "이제 전부 선형이니 결합 순서를 바꿀 수 있습니다." 행렬 곱은 (AB)C = A(BC)입니다. (QKᵀ)V는 n×n 점수표를 거치지만, Q(KᵀV)는 먼저 KᵀV를 계산하는데 이건 <strong>d×d 크기</strong>입니다. 길이 n과 상관이 없습니다. d=128이면 토큰이 1,000개든 100,000개든 128×128입니다(해설용 예시).<span class="src">원본 슬라이드 p.67 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=67" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/02/slides/p069.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p069.jpg" alt="첫 토큰으로 상태 S1을 만드는 단계 (원본 슬라이드 p.69)" loading="lazy"></a><figcaption><b>상태 S₁.</b> 첫 토큰 "The"의 kᵀv로 상태 S₁을 만듭니다(정사각형 점 행렬). 앞으로 과거 토큰들은 따로 보관되지 않고, 이 행렬 하나에 <strong>더해져서</strong> 들어갑니다.<span class="src">원본 슬라이드 p.69 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=69" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/02/slides/p071.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p071.jpg" alt="q와 상태 S를 곱해 출력을 만드는 단계 (원본 슬라이드 p.71)" loading="lazy"></a><figcaption><b>출력 = q × S.</b> 그 토큰의 출력은 q₁과 S₁의 곱입니다. 그다음은 풀 어텐션과 같습니다. W<sub>O</sub>로 투영하고 잔차 연결로 더합니다. 과거 토큰을 하나하나 다시 보는 단계가 사라졌다는 점이 핵심입니다.<span class="src">원본 슬라이드 p.71 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=71" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/02/slides/p073.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p073.jpg" alt="갱신 규칙: 상태에서 덜 중요한 기억을 지우는 단계 (원본 슬라이드 p.73)" loading="lazy"></a><figcaption><b>덜 중요한 기억 지우기.</b> 다음 토큰이 오기 전에 상태에서 덜 중요한 내용을 지웁니다. 이것이 갱신 규칙(update rule)입니다. 처음의 선형 어텐션은 더하기만 했는데, 더하기만 하면 오래된 정보가 고정 크기 행렬 안에 계속 겹쳐 쌓여 뒤죽박죽이 됩니다. DeltaNet 같은 최근 변형은 "무엇을 얼마나 지울지"를 학습합니다.<span class="src">원본 슬라이드 p.73 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=73" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/02/slides/p074.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p074.jpg" alt="상태를 다음 토큰으로 넘기는 단계 (원본 슬라이드 p.74)" loading="lazy"></a><figcaption><b>상태 넘기기.</b> 정리한 상태를 다음 토큰으로 넘깁니다. RNN이 은닉 상태를 넘기는 것과 똑같은 모양입니다.<span class="src">원본 슬라이드 p.74 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=74" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/02/slides/p078.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p078.jpg" alt="두 번째 토큰으로 S2를 만드는 단계 (원본 슬라이드 p.78)" loading="lazy"></a><figcaption><b>S₂.</b> 두 번째 토큰 "class"가 들어오면 넘겨받은 S₁에 class의 kᵀv를 더해 S₂를 만들고, 출력은 q₂ × S₂입니다. 토큰이 하나 늘어도 계산량은 <strong>한 토큰 분량만</strong> 늘어납니다.<span class="src">원본 슬라이드 p.78 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=78" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/02/slides/p082.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p082.jpg" alt="세 번째, 네 번째 토큰으로 상태를 계속 갱신하는 단계 (원본 슬라이드 p.82)" loading="lazy"></a><figcaption><b>S₃, S₄, …</b> "was", "about"도 같은 방식으로 지우고, 더하고, 넘깁니다. 토큰이 몇 개든 들고 다니는 건 S 하나뿐입니다. 그래서 전체 계산이 O(n), 추론 메모리는 <strong>일정</strong>합니다. 2020년 논문 제목이 "Transformers are RNNs"인 이유가 이 그림입니다.<span class="src">원본 슬라이드 p.82 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=82" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
</div>
<button class="deep-close" type="button">▴ 접기</button>
</div>
</details>

선형 어텐션은 훨씬 빠르고 메모리를 적게 씁니다("Transformers are RNNs" 논문). 문제는 RULER 벤치마크에서 드러납니다. 긴 컨텍스트에서 **특정 정보를 정확히 찾아오는 능력**이 떨어집니다. 과거 전체를 고정 크기 상태 하나에 눌러 담았으니 당연한 결과입니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=84" target="_blank" rel="noopener"><img src="/assets/img/cs329z/02/slides/p084.jpg" alt="긴 컨텍스트에서 정보 찾기(RULER): 트랜스포머 Llama2-7B와 순환형 RWKV, Mamba 비교 (원본 슬라이드 p.84)" loading="lazy"></a><figcaption>긴 컨텍스트에서 정보 찾기(RULER): 트랜스포머 Llama2-7B와 순환형 RWKV, Mamba 비교 · 출처: Stanford CS 329Z 2강 슬라이드 p.84 (Diyi Yang, Michael Ryan, John Yang) · 원 그림: Hsieh et al. (2024), RULER: What's the Real Context Size of Your Long-Context Language Models? · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=84" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

슬라이드의 그래프를 읽어 보면 차이가 꽤 큽니다. 긴 글 속에 숨긴 "마법의 숫자"를 찾아오는 과제에서, 길이 4K일 때 트랜스포머인 Llama2-7B는 **약 85%**, 순환형인 RWKV-v5-7B는 **약 50%**, Mamba-2.8B는 **20%를 밑돕니다**(그래프 눈금으로 읽은 대략값). 8K에서는 Llama2-7B까지 0 근처로 떨어지는데, 이건 구조 탓이 아니라 아래에서 말할 학습 길이 탓입니다.

| | 풀 softmax 어텐션 | 선형 어텐션 |
|---|---|---|
| 길이에 따른 계산량 | O(n²) | O(n) |
| 과거를 보는 방식 | 모든 과거 토큰을 직접 참조 | 압축된 상태 하나를 참조 |
| 추론 메모리 | KV 캐시가 길이에 비례해 커짐 | 일정 |
| 긴 컨텍스트 | 강함 | 약함 |

그래서 실제 모델은 둘을 섞습니다. 선형 어텐션(DeltaNet) 층 사이사이에 최근 몇 토큰만 보는 슬라이딩 윈도 어텐션(SWA)을 끼우거나, 몇 층마다 전체를 다시 보는 글로벌 어텐션 층을 한 번씩 둡니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=88" target="_blank" rel="noopener"><img src="/assets/img/cs329z/02/slides/p088.jpg" alt="섞어 쓰기: DeltaNet 층 사이에 슬라이딩 윈도 어텐션(왼쪽) 또는 글로벌 어텐션(오른쪽)을 끼운 구조 (원본 슬라이드 p.88)" loading="lazy"></a><figcaption>섞어 쓰기: DeltaNet 층 사이에 슬라이딩 윈도 어텐션(왼쪽) 또는 글로벌 어텐션(오른쪽)을 끼운 구조 · 출처: Stanford CS 329Z 2강 슬라이드 p.88 (Diyi Yang, Michael Ryan, John Yang) · 원 그림: Songlin Yang, DeltaNet Explained (Part III) · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=88" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

슬라이드에 실린 비교표를 옮기면 이렇습니다.

| 모델 | 위키 퍼플렉서티 ↓ | 상식 추론 평균 ↑ | 정보 찾기 평균 ↑ |
|---|---|---|---|
| DeltaNet | 28.24 | 42.1 | 22.7 |
| + 슬라이딩 윈도 어텐션 | 27.06 | 42.1 | 30.2 |
| + 글로벌 어텐션 | 27.51 | 42.1 | **32.7** |

흥미로운 건 상식 추론 점수가 **42.1로 꼼짝도 하지 않는다**는 점입니다. 달라지는 건 정보 찾기뿐입니다. 22.7에서 32.7로. 선형 어텐션의 약점이 정확히 어디에 있고, 어텐션 층 몇 개가 그걸 어떻게 메우는지 숫자로 보여 주는 표입니다. 슬라이드의 또 다른 예인 Kimi K3도 같은 전략입니다. 몇 층마다 전체를 다시 보는 멀티 헤드(잠재) 어텐션 층을 두고, 나머지는 선형 어텐션 층으로 채웁니다.

컨텍스트 길이 제한도 짚고 넘어갑니다. 트랜스포머든 선형 어텐션이든 구조 자체가 길이를 막지는 않습니다. 다만 모델은 위치 임베딩 쓰는 법을 학습 때 본 길이까지만 배우기 때문에, 실제 한계는 **학습 때 쓴 컨텍스트 길이**입니다. 위 RULER 그래프에서 Llama2-7B가 4K까지 버티다 8K에서 무너지는 것도 이 때문입니다. Llama2의 학습 컨텍스트가 4K였습니다.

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
