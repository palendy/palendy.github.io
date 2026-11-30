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

<details class="deep">
<summary><span class="deep-tag">깊이 보기</span><span class="deep-t">확률을 곱하고, 뽑는 법을 슬라이드로</span><span class="deep-m">원본 p.8–21 · 슬라이드 5장 + 숫자 예시</span></summary>
<div class="deep-body" markdown="1">

<p>강의는 언어 모델이 무엇을 내놓는지(확률표)와 그 표에서 어떻게 뽑는지(디코딩)를 슬라이드 십여 장에 걸쳐 보여 줍니다. 핵심 장면 다섯 장을 골랐고, 맨 아래에는 temperature와 top-p를 직접 계산하는 예시를 붙였습니다.</p><div class="stepper"><figure class="step"><a href="/assets/img/cs329z/02/slides/p008.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p008.jpg" alt="문장 확률을 조건부 확률의 곱으로 계산하는 예 (원본 슬라이드 p.8)" loading="lazy"></a><figcaption><b class="step-t">1. 문장의 확률 = 조건부 확률의 곱</b><span class="cap-row"><span class="lbl">그림에서</span>맨 위 식 P(x<sub>1:T</sub>) = ∏ P(x<sub>t</sub> | x<sub>&lt;t</sub>). 아래로 "The"부터 "."까지 한 단어씩 확률이 적혀 있고, 오른쪽 아래에서 전부 곱해 1.2e-17이 됩니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>문장 전체의 확률을 한 번에 구하는 대신, "앞 단어들이 주어졌을 때 이 단어가 나올 확률"을 차례로 곱합니다. P(The)=0.0377, P(class | The)=0.0001, P(was | The, class)=0.0344 … 마지막 P(. | … agents)=0.0252. 전부 곱하면 1.2×10⁻¹⁷입니다. 이렇게 작은 수를 계속 곱하면 컴퓨터가 0으로 뭉개 버리기 때문에, 실제로는 각 확률에 로그를 씌워 <strong>더합니다</strong>(슬라이드 아래 각주). 로그를 씌우면 곱셈이 덧셈이 되고, 1.2×10⁻¹⁷도 자연로그로 약 −39라는 다루기 쉬운 숫자가 됩니다.</span><span class="src">원본 슬라이드 p.8 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=8" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure><figure class="step"><a href="/assets/img/cs329z/02/slides/p017.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p017.jpg" alt="about 다음 단어 후보와 확률 (원본 슬라이드 p.17)" loading="lazy"></a><figcaption><b class="step-t">2. 모델이 내놓는 것은 확률표</b><span class="cap-row"><span class="lbl">그림에서</span>"about" 다음에 올 단어 후보 10개와 확률 막대. "to"가 0.3171로 압도적이고, how는 0.0124입니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>언어 모델이 한 번에 내놓는 건 단어 하나가 아니라 <strong>어휘 전체에 대한 확률표</strong>입니다. 여기엔 상위 10개만 보이지만, 실제로는 수만 개 단어 하나하나에 확률이 붙어 있고 합이 1입니다. 상위 10개를 다 더해도 약 0.5라는 점도 눈여겨볼 만합니다. 나머지 절반은 수만 개 단어에 잘게 흩어져 있습니다.</span><span class="src">원본 슬라이드 p.17 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=17" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure><figure class="step"><a href="/assets/img/cs329z/02/slides/p018.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p018.jpg" alt="1등이 아닌 후보를 고른 예와 디코딩 전략 목록 (원본 슬라이드 p.18)" loading="lazy"></a><figcaption><b class="step-t">3. 꼭 1등을 고를 필요는 없다</b><span class="cap-row"><span class="lbl">그림에서</span>"to"를 골랐더니 다음 후보 be 0.1501, begin 0.0855 … 그런데 주황 테두리는 1등 be가 아니라 2등 begin에 있습니다. 오른쪽에 Greedy, Nucleus(top p), Top k.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>매번 1등만 고르는 방식(그리디)은 안정적이지만 늘 같은 답을 내고, 길어지면 밋밋하거나 같은 말을 되풀이하기 쉽습니다. 그래서 확률에 비례해 뽑되 후보를 적당히 추립니다. <strong>Top-k</strong>는 상위 k개 안에서만, <strong>Nucleus(top-p)</strong>는 확률을 큰 순서로 더해 p가 될 때까지의 후보 안에서만 뽑습니다. 이 슬라이드에선 2등 begin이 뽑혔고, 문장은 "The class was about to begin."으로 끝납니다(p.19).</span><span class="src">원본 슬라이드 p.18 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=18" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure><figure class="step"><a href="/assets/img/cs329z/02/slides/p020.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p020.jpg" alt="temperature에 따라 달라지는 다음 단어 분포 (원본 슬라이드 p.20)" loading="lazy"></a><figcaption><b class="step-t">4. Temperature</b><span class="cap-row"><span class="lbl">그림에서</span>"I am tired, I will take a ___" 다음 단어 분포를 T=0.1, 0.5, 1.0, 2.0으로 그렸습니다. T가 작을수록 1등(nap) 막대 하나만 솟고, 클수록 막대가 고르게 퍼집니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>temperature T는 분포를 "뾰족하게" 또는 "평평하게" 만드는 손잡이입니다. 정확히는 확률 자체가 아니라 확률의 로그 점수(logit)를 T로 나눈 뒤 다시 합이 1이 되게 맞춥니다. T&lt;1이면 1등이 더 강해지고, T&gt;1이면 하위 후보에게도 기회가 갑니다. T가 0에 가까우면 사실상 그리디입니다. 숫자로는 아래에서 직접 계산해 봅니다.</span><span class="src">원본 슬라이드 p.20 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=20" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure><figure class="step"><a href="/assets/img/cs329z/02/slides/p021.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p021.jpg" alt="빔 서치 트리 (원본 슬라이드 p.21)" loading="lazy"></a><figcaption><b class="step-t">5. 빔 서치</b><span class="cap-row"><span class="lbl">그림에서</span>start에서 갈라지는 나무. 초록으로 칠해진 몇 갈래만 다음 단계로 이어집니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>빔 서치는 한 단어씩 따로 고르지 않고, <strong>지금까지 문장 전체 확률이 높은 후보 몇 개(빔)</strong>를 동시에 이어 갑니다. 지금 당장은 2등이어도 다음 단어까지 합치면 1등이 되는 경우를 놓치지 않으려는 거죠. 대신 후보 수만큼 계산과 메모리가 더 듭니다.</span><span class="src">원본 슬라이드 p.21 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=21" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure></div>

**숫자로 해 보기: temperature와 top-p (해설용 예시).** 위 2번 슬라이드의 확률표를 그대로 가져오겠습니다. 계산을 단순하게 하려고 **상위 10개 후보만 남았다고 가정**하고, 10개의 합(0.4996)이 1이 되게 다시 나눴습니다. 그러면 "to"가 63.5%가 됩니다.

| 후보 | 기본 (T=1) | T=0.5 | T=2 |
|---|---|---|---|
| to | 63.5% | **94.8%** | 31.7% |
| as | 9.8% | 2.3% | 12.5% |
| the | 7.2% | 1.2% | 10.7% |
| a | 6.6% | 1.0% | 10.2% |
| two | 2.9% | 0.2% | 6.8% |
| how | 2.5% | 0.1% | 6.3% |
| 나머지 4개 합 | 7.4% | 0.4% | **21.8%** |

계산은 간단합니다. logit을 T=0.5로 나누는 건 확률을 **제곱**한 뒤 다시 합이 1이 되게 나누는 것과 같습니다. "to"와 "as"의 비율이 6.5:1에서 42:1로 벌어지니, 1등이 거의 다 가져갑니다. T=2는 반대로 **제곱근**을 씌우는 셈이라 비율이 2.5:1로 좁혀지고, 하위 4개 후보의 몫이 7.4%에서 21.8%로 세 배 늘어납니다.

Top-p는 큰 순서로 더해 갑니다. to 63.5% → +as 73.3% → +the 80.5%. p=0.8이면 여기서 멈추고 **to, as, the 세 개 안에서만** 다시 비율대로 뽑습니다. 이 예에서는 top-k=3과 결과가 같지만, 분포가 뾰족하면 top-p는 후보를 한두 개로 줄이고 평평하면 더 많이 남깁니다. 상황에 맞춰 후보 수가 저절로 바뀌는 게 top-p의 장점입니다.

> **핵심:** temperature는 분포의 모양을, top-k와 top-p는 후보의 범위를 바꿉니다. 수학이나 코드처럼 답이 좁은 과제는 낮은 T, 다양성이 필요한 과제는 높은 T.

<button class="deep-close" type="button">▴ 접기</button>
</div>
</details>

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
<p>원본 슬라이드는 같은 그림에 조각을 하나씩 더해 가는 애니메이션입니다. 새 조각이 붙는 장면만 골라 16장으로 줄였습니다. 장마다 <strong>그림에서</strong> 무엇이 새로 생겼는지 먼저 짚고, <strong>쉽게 말하면</strong> 그게 무슨 일을 하는지 풀었습니다. 그림을 누르면 크게 열립니다.</p>
<div class="stepper">
<figure class="step"><a href="/assets/img/cs329z/02/slides/p029.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p029.jpg" alt="토큰마다 임베딩 벡터를 꺼내는 단계 (원본 슬라이드 p.29)" loading="lazy"></a><figcaption><b class="step-t">1. 임베딩</b><span class="cap-row"><span class="lbl">그림에서</span>맨 아래 네 단어 상자 위에 색깔 점이 줄지어 선 막대가 하나씩 생겼습니다. 단어마다 색이 다릅니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>컴퓨터는 글자로 계산할 수 없으니, 단어를 숫자 목록(벡터)으로 바꿉니다. 모델 안에는 "단어 → 숫자 목록" 사전 같은 큰 표가 있고, 단어마다 그 표에서 한 줄을 꺼내 옵니다. 이 숫자들은 학습하면서 정해지고, 뜻이 비슷한 단어끼리는 비슷한 숫자를 갖게 됩니다. 꼭 기억할 점은 이 단계의 벡터가 <strong>자기 단어만 안다</strong>는 것입니다. "class"의 벡터는 앞에 "The"가 있었는지 모릅니다.</span><span class="src">원본 슬라이드 p.29 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=29" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/02/slides/p030.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p030.jpg" alt="임베딩에 위치 임베딩을 더하는 단계 (원본 슬라이드 p.30)" loading="lazy"></a><figcaption><b class="step-t">2. 위치 임베딩</b><span class="cap-row"><span class="lbl">그림에서</span>각 단어 막대 왼쪽에 검은 막대가 붙고, 둘 사이에 + 표시가 생겼습니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>검은 막대는 "몇 번째 자리인가"를 나타내는 벡터입니다. 왜 필요할까요? 뒤에 나올 어텐션은 단어들을 한 바구니에 넣고 섞는 방식이라, 순서를 스스로 알 길이 없습니다. "개가 사람을 물었다"와 "사람이 개를 물었다"가 같은 재료로 보이는 거죠(해설용 예시). 그래서 단어 벡터에 자리 벡터를 더해, "나는 class이고 두 번째 자리에 있어"라는 정보를 벡터 하나에 담아 둡니다.</span><span class="src">원본 슬라이드 p.30 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=30" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/02/slides/p034.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p034.jpg" alt="토큰 벡터를 행렬로 모으고 LayerNorm을 적용 (원본 슬라이드 p.34)" loading="lazy"></a><figcaption><b class="step-t">3. 한곳으로 모으기</b><span class="cap-row"><span class="lbl">그림에서</span>네 막대에서 나온 화살표가 위의 큰 상자 하나로 모입니다. 상자 안에 네 줄의 점이 쌓여 있고, 바깥에 Layer Norm( )이 씌워져 있습니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>네 단어 벡터를 위아래로 쌓아 표(행렬) 하나로 만듭니다. 한 줄이 단어 하나입니다. 이렇게 모으는 이유는 지금부터 단어들이 <strong>처음으로 서로를 보기</strong> 때문입니다. 강의가 바로 앞 p.32에서 "여기서 놓치면 나머지 강의가 전부 헷갈린다"고 경고한 곳이 여기입니다. LayerNorm은 각 줄의 숫자를 평균 0 근처의 비슷한 크기로 맞춰 주는 정리 작업입니다. 층을 수십 번 거쳐도 숫자가 너무 커지거나 작아지지 않게 해 줍니다.</span><span class="src">원본 슬라이드 p.34 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=34" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/02/slides/p035.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p035.jpg" alt="W_Q, W_K, W_V를 곱해 Q, K, V를 만드는 단계 (원본 슬라이드 p.35)" loading="lazy"></a><figcaption><b class="step-t">4. Q, K, V 만들기</b><span class="cap-row"><span class="lbl">그림에서</span>모인 표 위에 노랑(W<sub>Q</sub>), 빨강(W<sub>K</sub>), 파랑(W<sub>V</sub>) 상자 세 개가 생기고, 각각 위로 Q, K, V 표가 나옵니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>같은 표에 서로 다른 행렬 세 개를 곱해, 단어마다 세 가지 버전을 만듭니다. 소개팅 앱에 비유해 보겠습니다(해설용 비유). <strong>Q</strong>(query)는 "내가 찾는 상대" 조건, <strong>K</strong>(key)는 "내 프로필", <strong>V</strong>(value)는 매칭되면 실제로 건네줄 "내 이야기"입니다. 한 단어가 찾는 쪽 얼굴(Q)과 찾아지는 쪽 얼굴(K)을 따로 갖기 때문에, "was"는 주어를 찾고 "class"는 주어라고 광고하는 식의 관계가 생길 수 있습니다. 세 행렬은 학습으로 정해집니다.</span><span class="src">원본 슬라이드 p.35 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=35" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/02/slides/p036.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p036.jpg" alt="Q와 K 전치를 곱해 점수표를 만드는 단계 (원본 슬라이드 p.36)" loading="lazy"></a><figcaption><b class="step-t">5. QKᵀ: 점수표</b><span class="cap-row"><span class="lbl">그림에서</span>노란 Q와 빨간 K가 ⓧ에서 만나고, 그 위에 주황색 정사각형 표가 생겼습니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>모든 단어의 Q를 모든 단어의 K와 하나씩 비교합니다. 비교 방법은 내적, 즉 같은 자리 숫자끼리 곱해서 전부 더하는 것입니다. 방향이 비슷한 벡터일수록 값이 커지니, "내가 찾는 조건"과 "상대 프로필"이 잘 맞을수록 점수가 높습니다. 결과는 단어×단어 점수표입니다. 단어 4개면 4×4=16칸, 1,000개면 100만 칸. 이렇게 <strong>길이의 제곱</strong>으로 칸이 늘어나는 게 긴 컨텍스트가 비싼 이유입니다.</span><span class="src">원본 슬라이드 p.36 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=36" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/02/slides/p037.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p037.jpg" alt="점수표의 미래 칸을 가리는 인과 마스크 (원본 슬라이드 p.37)" loading="lazy"></a><figcaption><b class="step-t">6. 인과 마스크</b><span class="cap-row"><span class="lbl">그림에서</span>점수표의 오른쪽 위 절반이 검게 칠해졌습니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>표의 i번째 줄은 "i번째 단어가 다른 단어들에 매긴 점수"입니다. 대각선 위쪽은 자기보다 <strong>뒤에 오는</strong> 단어에 매긴 점수죠. 그런데 언어 모델의 일은 다음 단어 맞히기입니다. 학습 때는 문장 전체를 한 번에 넣기 때문에, 가리지 않으면 "class" 자리에서 바로 다음 단어 "was"를 보고 답을 베낄 수 있습니다. 시험지에 답이 같이 인쇄된 셈입니다. 그래서 미래 칸을 −∞(아주 큰 음수)로 덮어, 다음 단계에서 0이 되게 만듭니다.</span><span class="src">원본 슬라이드 p.37 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=37" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/02/slides/p038.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p038.jpg" alt="점수를 루트 d_k로 나누는 단계 (원본 슬라이드 p.38)" loading="lazy"></a><figcaption><b class="step-t">7. √d<sub>k</sub>로 나누기</b><span class="cap-row"><span class="lbl">그림에서</span>점수표 옆에 ÷√d<sub>k</sub>가 붙었습니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>d<sub>k</sub>는 Q, K 벡터에 든 숫자 개수입니다. 내적은 곱한 값을 전부 더하는 것이라, 숫자가 많을수록 점수가 커지기 쉽습니다. 점수가 너무 크면 다음 단계 softmax가 1등에게 거의 100%를 몰아주고 나머지를 0%로 만듭니다. 그러면 모델이 "다른 단어도 조금 볼걸" 하고 배울 여지가 사라집니다(학습 신호가 거의 0이 됩니다). 그래서 √d<sub>k</sub>로 나눠 점수를 적당한 크기로 눌러 둡니다. d<sub>k</sub>=64라면 8로 나눕니다(해설용 예시).</span><span class="src">원본 슬라이드 p.38 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=38" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/02/slides/p039.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p039.jpg" alt="softmax로 어텐션 가중치를 만드는 단계 (원본 슬라이드 p.39)" loading="lazy"></a><figcaption><b class="step-t">8. softmax</b><span class="cap-row"><span class="lbl">그림에서</span>Softmax( )가 씌워지고, 결과 표에서 오른쪽 위가 비어 아래 삼각형만 남았습니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>softmax는 점수 목록을 "합이 1인 비율"로 바꾸는 함수입니다. 점수가 높은 칸은 큰 비율을, 낮은 칸은 작은 비율을 받고, −∞였던 미래 칸은 정확히 0이 됩니다. 이 비율이 <strong>어텐션 가중치</strong>, 즉 "각 단어가 앞 단어들을 몇 %씩 참고할지"입니다. 첫 줄 "The"는 볼 수 있는 단어가 자기 자신뿐이라 100%를 자기에게 줍니다.</span><span class="src">원본 슬라이드 p.39 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=39" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/02/slides/p040.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p040.jpg" alt="가중치로 V를 섞어 출력을 만드는 단계 (원본 슬라이드 p.40)" loading="lazy"></a><figcaption><b class="step-t">9. V 섞기</b><span class="cap-row"><span class="lbl">그림에서</span>비율 표가 파란 V와 ⓧ에서 만나 갈색 표가 나왔습니다. 왼쪽 수식도 이제 전부 진하게 보입니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>비율대로 V(건네줄 내용)를 섞습니다. 예를 들어 "about" 줄의 비율이 The 10%, class 30%, was 20%, about 40%라면(해설용 숫자), 출력은 네 단어의 V를 그 비율대로 섞은 벡터입니다. 이제 "about"의 벡터에는 앞 문맥이 녹아 있습니다. 왼쪽의 Attention(Q,K,V) = softmax(QKᵀ/√d<sub>k</sub>)V는 5~9단계를 한 줄로 쓴 것입니다. 숫자로 직접 해 보고 싶다면 바로 아래 "숫자로 한 번 계산해 보기"를 펼쳐 보세요.</span><span class="src">원본 슬라이드 p.40 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=40" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/02/slides/p041.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p041.jpg" alt="W_O로 모델 차원으로 투영하는 단계 (원본 슬라이드 p.41)" loading="lazy"></a><figcaption><b class="step-t">10. W<sub>O</sub>로 크기 맞추기</b><span class="cap-row"><span class="lbl">그림에서</span>갈색 출력 위에 분홍 W<sub>O</sub> 상자와 분홍 점 표가 생겼습니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>섞은 결과에 행렬 W<sub>O</sub>를 한 번 더 곱해, 처음 들어왔던 벡터와 같은 길이로 맞춥니다. 크기가 같아야 다음 단계에서 원래 입력과 더할 수 있고, 같은 블록을 계속 쌓을 수 있습니다.</span><span class="src">원본 슬라이드 p.41 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=41" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/02/slides/p042.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p042.jpg" alt="입력을 출력에 더하는 잔차 연결 (원본 슬라이드 p.42)" loading="lazy"></a><figcaption><b class="step-t">11. 잔차 연결</b><span class="cap-row"><span class="lbl">그림에서</span>왼쪽에 어텐션 층 전체를 빙 돌아 올라가는 화살표와 ⊕가 생겼습니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>어텐션을 거친 결과에 <strong>원래 입력을 그대로 더합니다</strong>. 출력 = 입력 + 어텐션(입력). 원본은 두고 그 위에 수정 사항만 덧칠하는 것과 비슷합니다(해설용 비유). 층이 새로 배운 게 별로 없어도 원래 정보는 그대로 남고, 층을 수십 개 쌓아도 학습 신호가 이 지름길을 타고 아래까지 잘 전달됩니다.</span><span class="src">원본 슬라이드 p.42 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=42" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/02/slides/p047.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p047.jpg" alt="멀티 헤드 어텐션: 여러 벌의 가중치, 출력 이어 붙이기, 큰 투영 행렬 (원본 슬라이드 p.47)" loading="lazy"></a><figcaption><b class="step-t">12. 멀티 헤드</b><span class="cap-row"><span class="lbl">그림에서</span>W, Q, K, V 상자가 여러 겹으로 겹쳐졌고, 출력들이 옆으로 이어 붙어 긴 갈색 표가 되었고, W<sub>O</sub>가 더 커졌습니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>5~10단계를 여러 벌 동시에 돌리는 게 멀티 헤드입니다. 각 벌(헤드)은 자기만의 W<sub>Q</sub>, W<sub>K</sub>, W<sub>V</sub>를 가지므로 서로 다른 기준으로 점수를 매깁니다. 한 헤드는 "이 동사의 주어는 누구?"를, 다른 헤드는 "바로 앞 단어는?"을 보는 식입니다(해설용 예시, 실제 역할은 학습이 정합니다). 한 문장을 여러 관점으로 나눠 읽는 셈이죠. 헤드별 결과를 옆으로 이어 붙이고, 더 큰 W<sub>O</sub>로 한 번에 원래 크기로 줄입니다.</span><span class="src">원본 슬라이드 p.47 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=47" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/02/slides/p054.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p054.jpg" alt="LayerNorm, 피드포워드, 잔차 연결로 블록의 후반부를 만드는 단계 (원본 슬라이드 p.54)" loading="lazy"></a><figcaption><b class="step-t">13. 피드포워드 층</b><span class="cap-row"><span class="lbl">그림에서</span>어텐션 위에 Layer Norm, Feed Forward 상자, 그리고 또 하나의 ⊕가 붙었습니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>트랜스포머 블록의 나머지 절반입니다. 피드포워드(FFN)는 단어마다 따로 통과하는 작은 신경망(행렬 곱 → 비선형 함수 → 행렬 곱)입니다. 역할을 나누면 이렇습니다. 어텐션은 단어들이 <strong>서로 정보를 주고받는</strong> 회의 시간, FFN은 회의가 끝나고 <strong>각자 자리에서 받은 정보를 정리하는</strong> 시간입니다(해설용 비유). 여기에도 LayerNorm과 잔차 연결이 붙습니다.</span><span class="src">원본 슬라이드 p.54 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=54" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/02/slides/p056.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p056.jpg" alt="트랜스포머 블록을 N번 쌓는 단계 (원본 슬라이드 p.56)" loading="lazy"></a><figcaption><b class="step-t">14. 블록을 N번 쌓기</b><span class="cap-row"><span class="lbl">그림에서</span>지금까지 쌓은 구조 전체가 빨간 상자 "Transformer Block ×N" 하나로 접혔습니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>어텐션 + FFN이 블록 하나입니다. 같은 모양의 블록을 N번 쌓습니다. 블록마다 가중치는 다르고, 위로 갈수록 각 단어 벡터에 문맥이 더 많이, 더 추상적으로 섞입니다. 큰 모델은 이 블록을 수십 개에서 100개 넘게 쌓습니다.</span><span class="src">원본 슬라이드 p.56 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=56" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/02/slides/p059.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p059.jpg" alt="LM Head와 softmax로 다음 토큰 확률을 내는 단계 (원본 슬라이드 p.59)" loading="lazy"></a><figcaption><b class="step-t">15. LM Head와 softmax</b><span class="cap-row"><span class="lbl">그림에서</span>블록 위로 Layer Norm, 짙은 빨강 LM Head, Softmax가 차례로 올라갔습니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>마지막 벡터를 "어휘 전체에 대한 점수"로 바꾸는 게 LM Head입니다. 어휘가 10만 개라면 10만 개짜리 점수 목록이 나오고, softmax가 이를 확률로 바꿉니다. 2절에서 본 "to 0.3171, as 0.0491 …" 같은 확률표가 바로 여기서 나옵니다.</span><span class="src">원본 슬라이드 p.59 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=59" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/02/slides/p060.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p060.jpg" alt="모든 위치에서 동시에 다음 토큰 확률을 내는 모습 (원본 슬라이드 p.60)" loading="lazy"></a><figcaption><b class="step-t">16. 모든 자리에서 한꺼번에</b><span class="cap-row"><span class="lbl">그림에서</span>맨 위에서 화살표가 네 갈래로 뻗어 Softmax가 네 개 생겼습니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>다음 단어 확률이 마지막 자리 하나에서만 나오는 게 아닙니다. <strong>모든 자리에서 동시에</strong> 나옵니다. "The" 자리는 다음 단어 "class"를, "class" 자리는 "was"를 맞히는 식이죠. 인과 마스크 덕분에 각 자리는 자기 앞만 봤으니 커닝도 아닙니다. 그래서 학습 때는 문장 하나로 단어 수만큼의 문제를 한 번에 채점할 수 있습니다. 바로 아래 문단의 "순차 연산 O(1)"이 이 뜻입니다.</span><span class="src">원본 슬라이드 p.60 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=60" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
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

그렇다면 이 제곱 비용을 피할 방법은 없을까요? softmax를 빼면 어텐션 식 전체가 선형이 되어 곱셈 순서를 바꿀 수 있습니다. (QKᵀ)V 대신 Q(KᵀV)를 계산하는 겁니다. 그러면 KᵀV 부분을 토큰이 하나 들어올 때마다 고정 크기 행렬 S에 더해 가는 방식으로 바꿀 수 있습니다. S₁, S₂, S₃처럼 상태를 갱신하며 나아가니, 결국 RNN과 같은 순환 구조가 됩니다. 이 "더해 가는" 갱신 규칙을 더 똑똑하게 바꾼 것이 DeltaNet 같은 최근 변형입니다. 같은 key 자리에 적힌 옛 내용을 새 내용으로 고쳐 쓰는 식입니다.

<details class="deep">
<summary><span class="deep-tag">깊이 보기</span><span class="deep-t">선형 어텐션을 슬라이드 8장으로 한 단계씩</span><span class="deep-m">원본 p.64–82</span></summary>
<div class="deep-body">
<p>위에서 본 어텐션 그림에서 출발해, softmax를 빼고, 곱하는 순서를 바꾸고, 토큰을 하나씩 흘려 보내는 과정입니다. 풀 어텐션 그림과 나란히 놓고 보면 <strong>n×n 점수표가 사라지고 작은 정사각형 S가 그 자리를 차지하는 것</strong>이 보입니다.</p>
<div class="stepper">
<figure class="step"><a href="/assets/img/cs329z/02/slides/p066.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p066.jpg" alt="softmax를 뺀 선형 어텐션 (원본 슬라이드 p.66)" loading="lazy"></a><figcaption><b class="step-t">1. softmax를 뺀다</b><span class="cap-row"><span class="lbl">그림에서</span>왼쪽 위에 빨간 글씨로 "Drop Softmax". 풀 어텐션 그림에서 Softmax와 ÷√d<sub>k</sub>가 사라졌습니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>풀 어텐션이 비싼 이유는 n×n 점수표였습니다. 그 표를 꼭 만들어야 했던 이유는 softmax입니다. softmax는 한 줄의 점수를 전부 모아야 비율을 계산할 수 있거든요. 그렇다면 softmax를 아예 빼 보면 어떨까요? 남는 건 Q × Kᵀ × V, 행렬 곱 세 개뿐입니다.</span><span class="src">원본 슬라이드 p.66 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=66" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/02/slides/p067.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p067.jpg" alt="K와 V를 먼저 곱하도록 결합 순서를 바꾸는 단계 (원본 슬라이드 p.67)" loading="lazy"></a><figcaption><b class="step-t">2. 곱하는 순서를 바꾼다</b><span class="cap-row"><span class="lbl">그림에서</span>오른쪽 메모: "이제 전부 선형이다. 결합 순서를 바꿀 수 있다. K와 V를 먼저 곱하자."</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>행렬 곱은 순서만 지키면 어디부터 곱해도 결과가 같습니다. (Q×Kᵀ)×V = Q×(Kᵀ×V). 3×(4×5)와 (3×4)×5가 같은 것과 같은 원리입니다. 그런데 드는 비용은 크게 다릅니다. 앞쪽은 n×n 표를 거치고, 뒤쪽의 Kᵀ×V는 <strong>d×d</strong> 크기입니다. d는 벡터 길이라 문장 길이와 상관이 없습니다. d=128이면 토큰이 1천 개든 10만 개든 128×128 표 하나입니다(해설용 예시).</span><span class="src">원본 슬라이드 p.67 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=67" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/02/slides/p069.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p069.jpg" alt="첫 토큰으로 상태 S1을 만드는 단계 (원본 슬라이드 p.69)" loading="lazy"></a><figcaption><b class="step-t">3. 메모장 S₁</b><span class="cap-row"><span class="lbl">그림에서</span>왼쪽 아래 "The" 하나만 빨간 테두리로 강조되고, 빨간 K와 파란 V가 ⓧ에서 만나 분홍 정사각형 S₁이 생겼습니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>이제 토큰을 한 개씩 흘려 보냅니다. 첫 토큰 "The"의 k와 v를 곱해 작은 정사각형 표 S₁을 만듭니다. 이 S가 <strong>지금까지 읽은 내용을 요약한 메모장</strong>입니다(해설용 비유). 앞으로 과거 토큰은 따로 보관하지 않고, 이 메모장 한 장에 겹쳐 적습니다.</span><span class="src">원본 슬라이드 p.69 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=69" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/02/slides/p071.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p071.jpg" alt="q와 상태 S를 곱해 출력을 만드는 단계 (원본 슬라이드 p.71)" loading="lazy"></a><figcaption><b class="step-t">4. 출력 = q × S</b><span class="cap-row"><span class="lbl">그림에서</span>노란 q가 S₁과 ⓧ에서 만나 출력이 나오고, W<sub>O</sub>와 ⊕(잔차 연결)가 붙었습니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>이 토큰의 출력은 q × S입니다. "내 질문을 메모장에 비춰 보기"라고 생각하면 됩니다. 풀 어텐션은 과거 토큰 하나하나와 점수를 매겼지만, 여기서는 메모장 한 장만 봅니다. 그 뒤는 똑같이 W<sub>O</sub>로 크기를 맞추고 입력과 더합니다.</span><span class="src">원본 슬라이드 p.71 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=71" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/02/slides/p073.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p073.jpg" alt="다음 토큰에 필요 없는 계산 결과를 지우는 단계 (원본 슬라이드 p.73)" loading="lazy"></a><figcaption><b class="step-t">5. 필요 없는 것 지우기</b><span class="cap-row"><span class="lbl">그림에서</span>오른쪽에 "Clear Unimportant Memory" 상자가 생기고, Q·K·V와 출력 칸이 비었습니다. S₁만 남았습니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>다음 토큰으로 넘어가기 전에 정리를 합니다. 이번 토큰의 q, k, v와 출력은 다음 토큰에 필요 없으니 GPU 메모리에서 지우고, <strong>메모장 S만 남깁니다</strong>. 5절에서 보겠지만 풀 어텐션은 여기서 과거 토큰의 K, V를 전부 남겨야 합니다. 선형 어텐션은 S 한 장이면 충분합니다. 이 차이가 메모리 사용량의 차이입니다.</span><span class="src">원본 슬라이드 p.73 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=73" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/02/slides/p074.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p074.jpg" alt="상태를 다음 토큰으로 넘기는 단계 (원본 슬라이드 p.74)" loading="lazy"></a><figcaption><b class="step-t">6. 메모장 넘기기</b><span class="cap-row"><span class="lbl">그림에서</span>"Save the state". 그림에 S₁ 하나만 남아 있습니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>남긴 S₁을 다음 토큰에게 넘겨줍니다. RNN이 은닉 상태를 다음 칸으로 넘기는 것과 똑같은 모양입니다. 그래서 선형 어텐션을 "순환 구조"라고 부릅니다.</span><span class="src">원본 슬라이드 p.74 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=74" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/02/slides/p078.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p078.jpg" alt="두 번째 토큰으로 S2를 만드는 단계 (원본 슬라이드 p.78)" loading="lazy"></a><figcaption><b class="step-t">7. S₂ = S₁ + 새 내용</b><span class="cap-row"><span class="lbl">그림에서</span>두 번째 토큰 "class"가 들어와 새 kᵀv를 만들고, 넘겨받은 S₁과 ⊕로 더해져 S₂가 됩니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>갱신 규칙(update rule)을 식으로 쓰면 S₂ = S₁ + k₂ᵀv₂입니다. 메모장에 새 줄을 겹쳐 적는 셈이죠. 출력은 q₂ × S₂. 토큰이 하나 늘어도 할 일은 "작은 표 하나 더하고 한 번 곱하기"뿐이라 계산량이 <strong>한 토큰 분량만큼만</strong> 늘어납니다. DeltaNet 같은 최근 변형은 이 "그냥 더하기"를 더 똑똑하게 바꿉니다. 같은 key 자리에 적힌 옛 내용을 새 내용으로 고쳐 쓰는 식입니다.</span><span class="src">원본 슬라이드 p.78 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=78" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/02/slides/p082.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p082.jpg" alt="세 번째, 네 번째 토큰으로 상태를 계속 갱신하는 단계 (원본 슬라이드 p.82)" loading="lazy"></a><figcaption><b class="step-t">8. S₃, S₄, …</b><span class="cap-row"><span class="lbl">그림에서</span>"was", "about"까지 들어오며 S₃, S₄로 갱신됩니다. 그림의 크기는 처음과 똑같습니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>토큰이 몇 개든 들고 다니는 건 메모장 S 하나뿐입니다. 그래서 전체 계산은 O(n), 추론 메모리는 <strong>일정</strong>합니다. 2020년 논문 제목이 "Transformers are RNNs"인 이유가 이 그림입니다. 대가는 바로 아래 문단에서 봅니다. 10만 토큰을 128×128 메모장 한 장에 겹쳐 적었으니, 특정 문장 하나를 정확히 다시 꺼내기가 어렵습니다.</span><span class="src">원본 슬라이드 p.82 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=82" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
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

<details class="deep">
<summary><span class="deep-tag">깊이 보기</span><span class="deep-t">손실 계산을 슬라이드로 한 단계씩</span><span class="deep-m">원본 p.94–100 · 슬라이드 4장</span></summary>
<div class="deep-body">
<p>"모델이 정답을 잘 맞히게 학습한다"는 말이 숫자로는 정확히 무엇인지, 강의의 예시 문장 하나로 따라갑니다.</p>
<div class="stepper">
<figure class="step"><a href="/assets/img/cs329z/02/slides/p094.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p094.jpg" alt="학습 데이터 예시 문장 (원본 슬라이드 p.94)" loading="lazy"></a><figcaption><b class="step-t">1. 학습 데이터는 그냥 글</b><span class="cap-row"><span class="lbl">그림에서</span>학습 데이터 예시 "The class was about how agents work, and how to build AI systems that use tools…"</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>사전학습 데이터는 이런 평범한 글입니다. 정답 라벨을 따로 붙일 필요가 없습니다. <strong>글 자체가 문제이자 정답</strong>이니까요. "The class was about"까지 보여 주고 다음 단어를 맞히게 하면, 정답은 글에 적힌 "how"입니다. 사람이 라벨을 달지 않아도 되니 인터넷 규모의 데이터로 학습할 수 있습니다(자기지도 학습).</span><span class="src">원본 슬라이드 p.94 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=94" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/02/slides/p096.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p096.jpg" alt="모델의 다음 단어 확률표와 실제 정답 (원본 슬라이드 p.96)" loading="lazy"></a><figcaption><b class="step-t">2. 모델의 예측과 실제 정답</b><span class="cap-row"><span class="lbl">그림에서</span>모델이 "about" 다음 단어로 낸 확률표. 오른쪽 상자의 실제 문장은 "…about how agents work". 정답 "how"는 0.0124로 6등입니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>모델은 "to"가 31.7%로 가장 그럴듯하다고 봤지만, 실제 글의 다음 단어는 "how"였습니다. 모델은 정답에 1.24%밖에 주지 않았습니다. 학습은 "맞았다/틀렸다"로 채점하지 않습니다. <strong>정답에 얼마나 낮은 확률을 줬나</strong>를 벌점으로 매깁니다.</span><span class="src">원본 슬라이드 p.96 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=96" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/02/slides/p099.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p099.jpg" alt="정답 확률로 손실을 계산하는 식 (원본 슬라이드 p.99)" loading="lazy"></a><figcaption><b class="step-t">3. 손실 = −log(정답 확률)</b><span class="cap-row"><span class="lbl">그림에서</span>Loss = −log(0.0124) = 1.907. 정답 how만 빨간 상자로 남았습니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>벌점은 정답 확률에 로그를 씌우고 마이너스를 붙인 값입니다. 정답에 100%를 줬다면 −log(1) = 0, 벌점 없음. 확률이 작을수록 벌점이 가파르게 커집니다. 참고로 슬라이드의 1.907은 밑이 10인 상용로그 값이고, 실제 학습 코드는 자연로그를 써서 −ln(0.0124) ≈ 4.39가 됩니다. 밑만 다를 뿐 뜻은 같습니다. 만약 정답이 "to"였다면 −ln(0.3171) ≈ 1.15로 벌점이 훨씬 작았을 겁니다.</span><span class="src">원본 슬라이드 p.99 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=99" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/02/slides/p100.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p100.jpg" alt="교차 엔트로피 손실 식 (원본 슬라이드 p.100)" loading="lazy"></a><figcaption><b class="step-t">4. 교차 엔트로피</b><span class="cap-row"><span class="lbl">그림에서</span>L = −Σ y<sub>i</sub> log(p<sub>i</sub>). 빨강은 어휘 전체에 대한 합, 파랑 y<sub>i</sub>는 정답 단어면 1 아니면 0, 초록은 그 단어의 로그 확률.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>식이 무섭게 생겼지만 하는 일은 3번과 같습니다. y<sub>i</sub>가 정답 단어에서만 1이고 나머지는 0이라, 합 안에서 살아남는 항은 정답 단어 하나뿐입니다. 결국 L = −log(정답 확률). 이걸 데이터의 모든 자리에서 계산해 평균 내고, 그 평균이 작아지도록 가중치를 조금씩 고치는 것이 학습입니다.</span><span class="src">원본 슬라이드 p.100 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=100" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
</div>
<button class="deep-close" type="button">▴ 접기</button>
</div>
</details>

### 4.2 사전학습

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=104" target="_blank" rel="noopener"><img src="/assets/img/cs329z/02/p104.jpg" alt="사전학습 데이터 파이프라인의 예: Nemotron-CC-Math (원본 슬라이드 p.104)" loading="lazy"></a><figcaption>사전학습 데이터 파이프라인의 예: Nemotron-CC-Math · 출처: Stanford CS 329Z 2강 슬라이드 p.104 (Diyi Yang, Michael Ryan, John Yang) · 원 그림: Nemotron-CC-Math (arXiv:2508.15096) · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=104" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

사전학습은 웹 규모 데이터로 다음 토큰 예측을 배우는 단계입니다. 데이터는 HTML에서 텍스트를 뽑고, 규칙 기반 필터, 언어 식별, 중복 제거, 품질 필터를 거쳐 만듭니다(DataComp-LM의 파이프라인). 슬라이드에 실린 DCLM 원시 데이터 예시를 보면 이 작업이 왜 필요한지 바로 이해됩니다. 애니메이션 포럼 글, 요리 학교 기사, Fortran 함수 설명서가 한 페이지에 뒤섞여 있습니다. 어떤 데이터를 어떤 비율로 섞을지(데이터 혼합, Olmix)도 모델 능력을 좌우합니다. 수학 데이터만 따로 정제한 Nemotron-CC-Math(**1,330억 토큰**), 여러 출처를 섞은 The Pile이 예입니다.

<details class="deep">
<summary><span class="deep-tag">깊이 보기</span><span class="deep-t">사전학습 데이터를 슬라이드로</span><span class="deep-m">원본 p.102–107 · 슬라이드 5장</span></summary>
<div class="deep-body">
<p>강의는 데이터 이야기에 슬라이드 여섯 장을 씁니다. 웹에서 긁어 온 글이 학습 데이터가 되기까지 무엇을 거르고, 얼마나 남기고, 어떻게 섞는지입니다.</p>
<div class="stepper">
<figure class="step"><a href="/assets/img/cs329z/02/slides/p102.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p102.jpg" alt="사전학습 데이터 파이프라인 (원본 슬라이드 p.102)" loading="lazy"></a><figcaption><b class="step-t">1. 데이터 파이프라인</b><span class="cap-row"><span class="lbl">그림에서</span>HTML → 텍스트 추출 → 규칙 기반 필터 → 언어 식별 → 품질 필터 → 중복 제거 → 최종 학습 데이터.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>웹페이지를 그대로 쓰지 않습니다. 메뉴, 광고, 버튼 사이에서 본문 글만 뽑고(텍스트 추출), "문장이 너무 짧다", "같은 줄이 반복된다" 같은 규칙으로 쓰레기를 거르고, 원하는 언어만 남기고, 모델로 글의 품질에 점수를 매겨 거르고, 같은 글이 여러 번 들어가지 않게 지웁니다.</span><span class="src">원본 슬라이드 p.102 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=102" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/02/slides/p103.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p103.jpg" alt="DCLM 데이터 필터링 단계별로 남는 비율 (원본 슬라이드 p.103)" loading="lazy"></a><figcaption><b class="step-t">2. 얼마나 남을까: DCLM</b><span class="cap-row"><span class="lbl">그림에서</span>맨 왼쪽 DCLM-Pool(Common Crawl) 전체에서 출발해, 필터마다 문서가 빠져나갑니다. 오른쪽 끝 DCLM-Baseline에는 1.4%가 남습니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>실제 숫자를 보면 얼마나 깐깐한지 알 수 있습니다. 영어 필터 한 번에 전체의 50.8%가 빠지고, 길이·반복 같은 규칙 필터를 다 통과하는 건 19.9%입니다. 중복 제거를 거치면 13.7%, 모델 기반 품질 필터까지 지나면 <strong>원래 문서의 1.4%</strong>만 남습니다. 100개를 모아 1~2개만 쓰는 셈입니다.</span><span class="src">원본 슬라이드 p.103 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=103" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/02/slides/p105.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p105.jpg" alt="DCLM 원시 데이터 예시 (원본 슬라이드 p.105)" loading="lazy"></a><figcaption><b class="step-t">3. 필터 전 웹 데이터</b><span class="cap-row"><span class="lbl">그림에서</span>DCLM 원시 데이터 예시들. 애니메이션 포럼 글, Fortran EOSHIFT 함수 설명서 등이 겹쳐 있습니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>필터를 거치기 전 웹 데이터의 실제 모습입니다. "해킹 나오는 애니 아는 사람?"이라는 2013년 포럼 글, 요리 학교 기사, Fortran 함수 설명서가 뒤섞여 있습니다. 이 중 무엇이 "좋은" 데이터일까요? 정답이 없어서 품질 필터를 설계하기가 어렵습니다.</span><span class="src">원본 슬라이드 p.105 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=105" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/02/slides/p106.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p106.jpg" alt="The Pile 데이터 구성 (원본 슬라이드 p.106)" loading="lazy"></a><figcaption><b class="step-t">4. 여러 출처 섞기: The Pile</b><span class="cap-row"><span class="lbl">그림에서</span>The Pile의 구성. 학술(PubMed Central, ArXiv, FreeLaw), 인터넷(Pile-CC, OpenWebText2, Wikipedia), 책(Books3, PG-19), 대화(Subtitles 등), 기타(GitHub, DM Math)가 비중만큼의 넓이로 나뉘어 있습니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>한 출처만 쓰지 않고 성격이 다른 데이터를 섞습니다. 논문은 전문 지식을, 코드는 논리적인 구조를, 대화는 말투를 줍니다. 칸의 넓이가 그 데이터의 비중입니다.</span><span class="src">원본 슬라이드 p.106 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=106" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/02/slides/p107.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p107.jpg" alt="Olmix 데이터 혼합 비율 탐색 3단계 (원본 슬라이드 p.107)" loading="lazy"></a><figcaption><b class="step-t">5. 섞는 비율 정하기: Olmix</b><span class="cap-row"><span class="lbl">그림에서</span>① Swarm: 여러 혼합 비율 p로 작은 대리 모델(proxy)들을 학습해 성능을 잰다 ② Regression: "비율 → 성능" 예측 함수 f̂(p)를 맞춘다 ③ Optimization: f̂가 가장 좋다고 하는 p를 찾는다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>"수학 20%, 코드 15% …" 같은 비율을 정하는 것도 연구 주제입니다. 큰 모델로 매번 실험하기엔 너무 비싸니, 작은 모델 여러 개로 다양한 비율을 시험하고, 그 결과로 "비율 → 성능" 예측 공식을 만든 뒤, 공식이 가장 좋다고 하는 비율로 큰 모델을 학습합니다.</span><span class="src">원본 슬라이드 p.107 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=107" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
</div>
<button class="deep-close" type="button">▴ 접기</button>
</div>
</details>

### 4.3 중간학습과 사후학습

중간학습(midtraining)은 사전학습 후반에 수학이나 코드처럼 목표 도메인의 비중을 높여 학습을 이어 가는 단계입니다. 슬라이드에 소개된 "The Finetuner's Fallacy" 연구는 파인튜닝용 데이터를 나중에 따로 쓰기보다 **사전학습 단계에 섞는 편이 낫다**는 결과를 보여 줍니다.

<details class="deep">
<summary><span class="deep-tag">깊이 보기</span><span class="deep-t">중간학습을 슬라이드로</span><span class="deep-m">원본 p.109–111 · 슬라이드 3장</span></summary>
<div class="deep-body">
<div class="stepper">
<figure class="step"><a href="/assets/img/cs329z/02/slides/p109.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p109.jpg" alt="사전학습과 쿨다운 단계의 데이터 구성 비교 (원본 슬라이드 p.109)" loading="lazy"></a><figcaption><b class="step-t">1. 막바지에 데이터 구성을 바꾼다</b><span class="cap-row"><span class="lbl">그림에서</span>사전학습(왼쪽)과 쿨다운(오른쪽) 단계의 데이터 구성을 도메인(행)과 품질 등급 Q0~Q4(열)로 칠한 표. 쿨다운 쪽은 특정 칸이 더 진합니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>중간학습은 사전학습 막바지(학습률을 낮추는 "쿨다운" 구간)에 데이터 구성을 바꾸는 것입니다. 수학, 코드처럼 목표 분야의 데이터와 품질이 높은 데이터의 비중을 올립니다. 시험 직전에 시험 범위 위주로 복습하는 것과 비슷합니다(해설용 비유).</span><span class="src">원본 슬라이드 p.109 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=109" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/02/slides/p110.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p110.jpg" alt="도메인 데이터를 사전학습에 섞은 효과 (원본 슬라이드 p.110)" loading="lazy"></a><figcaption><b class="step-t">2. 도메인 데이터는 일찍 섞을수록 좋다</b><span class="cap-row"><span class="lbl">그림에서</span>왼쪽: 일반 데이터에 도메인 데이터를 10~50번 반복해 섞은 "특화 사전학습". 오른쪽: 파인튜닝 단계에 따른 도메인 손실(파랑)과 일반 손실(주황). 실선이 특화 사전학습, 점선이 일반 사전학습.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>"도메인 데이터는 나중에 파인튜닝할 때 쓰면 되지 않나?"라는 상식에 반하는 결과입니다. 같은 도메인 데이터를 사전학습 단계부터 여러 번 섞어 두면, 나중에 파인튜닝할 때 <strong>도메인 성능은 더 좋아지고 일반 능력은 덜 잊어버립니다</strong>. 논문 제목이 "파인튜너의 오류(The Finetuner's Fallacy)"인 이유입니다.</span><span class="src">원본 슬라이드 p.110 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=110" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/02/slides/p111.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p111.jpg" alt="중간학습이 사전학습과 목표 사이를 잇는 그림 (원본 슬라이드 p.111)" loading="lazy"></a><figcaption><b class="step-t">3. 왜 도움이 될까</b><span class="cap-row"><span class="lbl">그림에서</span>손실 지형 그림. θ<sub>pre</sub>(사전학습 끝)에서 θ<sub>target</sub>(목표)으로 가는 두 길. 빨간 점선(일반 파인튜닝)은 붉은 언덕을 곧장 넘고, 흰 실선(중간학습)은 θ<sub>mid</sub>를 거쳐 돌아갑니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>사전학습 모델에서 곧장 목표 과제로 파인튜닝하면, 두 데이터의 성격이 너무 달라 험한 길(붉은 언덕)을 넘어야 합니다. 중간학습은 그 사이에 디딤돌(θ<sub>mid</sub>)을 놓아 완만한 길로 가게 해 줍니다.</span><span class="src">원본 슬라이드 p.111 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=111" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
</div>
<button class="deep-close" type="button">▴ 접기</button>
</div>
</details>

사후학습은 지시 튜닝(instruction finetuning — 지시와 모범 답 쌍으로 학습해 지시를 따르게 만드는 단계)에서 시작해, 사람이 두 답 중 나은 쪽을 고른 선호 데이터로 학습하는 RLHF로 이어집니다. 그런데 사람 피드백에는 문제가 있습니다. 강의는 네 가지를 꼽습니다.

- 평가자가 늘 믿을 만하지 않습니다.
- 사람마다 선호가 다릅니다.
- 사람이 좋아하는 답을 쫓다 보면, 모델이 **아첨하거나 권위 있게 들리는** 답을 내도록 최적화됩니다.
- 데이터를 비윤리적으로 모으는 경우도 있습니다.

그래서 등장한 것이 RLVR(Reinforcement Learning with Verifiable Rewards)입니다. 사람 판단 대신 **자동으로 확인할 수 있는 보상**을 씁니다. 단위 테스트 통과, Lean 증명 검증, 정답과 정확히 일치, 시스템 상태 확인 같은 것들입니다. 수학과 코드에서 특히 효과가 큽니다. 슬라이드가 붙인 경고는 하나입니다. 검증기를 신중하게 설계하라. 검증기에 구멍이 있으면 모델은 문제를 푸는 대신 **그 구멍을 찾아냅니다**(보상 해킹). 이 주제는 9강과 17강에서 다시 나옵니다.

<details class="deep">
<summary><span class="deep-tag">깊이 보기</span><span class="deep-t">지시 튜닝, RLHF, RLVR을 슬라이드로</span><span class="deep-m">원본 p.113–116 · 슬라이드 3장</span></summary>
<div class="deep-body">
<p>사후학습의 세 단계를 원본 그림으로 봅니다. 마지막 장에는 RLVR에서 많이 쓰는 GRPO가 어떻게 동작하는지도 풀었습니다.</p>
<div class="stepper">
<figure class="step"><a href="/assets/img/cs329z/02/slides/p113.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p113.jpg" alt="지시 튜닝 예시와 처음 보는 과제로의 일반화 (원본 슬라이드 p.113)" loading="lazy"></a><figcaption><b class="step-t">1. 지시 튜닝</b><span class="cap-row"><span class="lbl">그림에서</span>"질소의 끓는점은?" → "-320.4F", 단계별 풀이가 있는 예시, "여러 과제 지시 튜닝(1.8K 과제)". 점선 아래는 처음 보는 과제("제프리 힌턴이 조지 워싱턴과 대화할 수 있었나?")에 일반화하는 모습.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>사전학습만 한 모델은 "다음 단어 잇기" 선수라, 질문을 던지면 답 대신 비슷한 질문을 더 이어 쓰기도 합니다. 지시 튜닝은 "지시 → 모범 답" 쌍으로 학습해 지시를 받으면 답하는 습관을 들입니다. 슬라이드의 예는 1,800가지 과제로 학습했는데, 눈여겨볼 점은 <strong>학습 때 보지 못한 종류의 지시에도</strong> 일반화된다는 것입니다.</span><span class="src">원본 슬라이드 p.113 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=113" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/02/slides/p114.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p114.jpg" alt="InstructGPT의 RLHF 3단계 (원본 슬라이드 p.114)" loading="lazy"></a><figcaption><b class="step-t">2. 사람 선호로 학습하기 (RLHF)</b><span class="cap-row"><span class="lbl">그림에서</span>InstructGPT의 3단계. ① 사람이 쓴 모범 답으로 지도학습 ② 모델 답 여러 개를 사람이 순위 매겨 보상 모델 학습 ③ 보상 모델 점수를 높이도록 PPO로 강화학습.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>모범 답을 직접 쓰는 것보다 "둘 중 어느 쪽이 나아?"를 고르는 게 사람에게 훨씬 쉽습니다. 그래서 사람의 선택을 흉내 내는 채점 모델(보상 모델)을 먼저 만들고, 본 모델은 그 채점 모델에게 높은 점수를 받도록 강화학습합니다. 문제는 채점 모델이 사람의 취향을 흉내 내다 보니, 사람이 좋아하는 <strong>아첨이나 자신감 있는 말투</strong>까지 보상한다는 점입니다.</span><span class="src">원본 슬라이드 p.114 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=114" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/02/slides/p116.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p116.jpg" alt="RLVR의 검증 가능한 보상과 GRPO 구조 (원본 슬라이드 p.116)" loading="lazy"></a><figcaption><b class="step-t">3. RLVR과 GRPO</b><span class="cap-row"><span class="lbl">그림에서</span>위: 검증 가능한 보상 목록(단위 테스트, Lean 증명, 정확 일치, 시스템 상태). 아래: DeepSeekMath의 GRPO. 질문 q 하나에 답 o₁…o<sub>G</sub>를 여러 개 뽑고, 보상 r₁…r<sub>G</sub>를 그룹 안에서 비교(Group Computation)해 A₁…A<sub>G</sub>를 구합니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>RLVR은 채점을 사람 대신 <strong>프로그램</strong>이 합니다. 코드라면 테스트를 돌려 통과하면 1, 아니면 0. 수학이라면 최종 답이 정답과 같으면 1. 그림의 GRPO는 이 보상을 쓰는 대표적인 방법입니다. 한 문제에 답을 여러 개 뽑아 채점한 뒤, <strong>그룹 평균보다 잘한 답은 더 자주, 못한 답은 덜 나오게</strong> 학습합니다. 예를 들어 8개 중 2개만 맞았다면 맞은 2개가 크게 강화됩니다(해설용 예시). 같은 문제 안의 상대 비교를 쓰니, 답의 가치를 따로 평가하는 모델이 필요 없습니다.</span><span class="src">원본 슬라이드 p.116 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=116" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
</div>
<button class="deep-close" type="button">▴ 접기</button>
</div>
</details>

### 4.4 에이전트 특화 학습

마지막 단계는 에이전트로 일한 기록(궤적)으로 학습하는 것입니다. 슬라이드의 예인 SWE-smith는 실제 저장소에 버그를 자동으로 심어 소프트웨어 엔지니어링 과제와 실행 환경을 대량으로 만들고, 그 과제를 푼 궤적으로 모델을 학습시킵니다. 11강에서 자세히 다룹니다.

<details class="deep">
<summary><span class="deep-tag">깊이 보기</span><span class="deep-t">SWE-smith를 슬라이드로</span><span class="deep-m">원본 p.117–118 · 슬라이드 2장</span></summary>
<div class="deep-body">
<div class="stepper">
<figure class="step"><a href="/assets/img/cs329z/02/slides/p117.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p117.jpg" alt="SWE-smith 과제 생성 파이프라인 (원본 슬라이드 p.117)" loading="lazy"></a><figcaption><b class="step-t">1. 과제 공장 SWE-smith</b><span class="cap-row"><span class="lbl">그림에서</span>실제 저장소(소스 코드 + 단위 테스트) → 환경 만들기(SWE-agent가 설치·테스트 실행을 시도, 개발자가 Dockerfile 작성) → 과제 생성 전략(규칙 기반 변형, LM이 만든 버그, 버그 합치기, PR 되돌리기) → 새 과제(환경 이미지, 이슈 설명, 버그 패치, 검증된 테스트).</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>에이전트를 학습시키려면 "풀 과제 + 실행 환경 + 자동 채점기"가 대량으로 필요합니다. SWE-smith는 이걸 공장처럼 찍어 냅니다. 잘 돌아가는 저장소에 일부러 버그를 심으면, 원래 통과하던 테스트가 깨집니다. <strong>그 깨진 테스트가 곧 채점기</strong>이고, 버그를 설명하는 이슈 글은 LM이 씁니다. 사람이 과제를 하나하나 만들 필요가 없습니다.</span><span class="src">원본 슬라이드 p.117 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=117" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/02/slides/p118.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p118.jpg" alt="SWE-smith로 학습한 모델의 SWE-bench 결과 (원본 슬라이드 p.118)" loading="lazy"></a><figcaption><b class="step-t">2. 결과</b><span class="cap-row"><span class="lbl">그림에서</span>SWE-bench Lite/Verified 결과표. 위는 클로즈드 모델, 아래는 오픈 웨이트 모델. 맨 아래 SWE-agent-LM-32B(학습 데이터 5천 개)가 Verified 40.2%.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>이렇게 만든 과제를 풀어 본 궤적 5천 개로 32B 오픈 모델을 학습하니, SWE-bench Verified에서 <strong>40.2%</strong>로 표의 오픈 웨이트 모델 칸에서 가장 높았습니다. 같은 표에서 GPT-4o(Agentless)가 38.8%입니다. 다만 Claude 3.7 Sonnet + SWE-agent의 58.2%와는 아직 거리가 있습니다.</span><span class="src">원본 슬라이드 p.118 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=118" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
</div>
<button class="deep-close" type="button">▴ 접기</button>
</div>
</details>

## 5. 추론: 비용은 어디서 나오나

모델을 실제로 돌릴 때 비용은 어디서 나올까요? 추론은 두 국면으로 나뉩니다.

- **Prefill**: 프롬프트 전체를 한 번에 처리합니다. 계산량은 많지만 모든 위치를 병렬로 계산할 수 있습니다.
- **Decode**: 답을 한 토큰씩 만듭니다. 토큰 하나를 만들 때마다 지금까지 쌓인 K와 V를 메모리에서 읽어 와야 해서, **메모리 대역폭**이 병목이 됩니다.

GPU 성능을 계산 한계와 메모리 대역폭 한계로 나눠 보는 루프라인(roofline) 모델로 그리면, prefill은 계산 한계 쪽에, decode는 메모리 한계 쪽에 놓입니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=123" target="_blank" rel="noopener"><img src="/assets/img/cs329z/02/p123.jpg" alt="Prefill과 Decode: 프롬프트는 한 번에, 출력은 한 토큰씩 (원본 슬라이드 p.123)" loading="lazy"></a><figcaption>Prefill과 Decode: 프롬프트는 한 번에, 출력은 한 토큰씩 · 출처: Stanford CS 329Z 2강 슬라이드 p.123 (Diyi Yang, Michael Ryan, John Yang) · 원 그림: Hugging Face 블로그 (tngtech) · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=123" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

<details class="deep">
<summary><span class="deep-tag">깊이 보기</span><span class="deep-t">prefill, decode, KV 캐시를 슬라이드로</span><span class="deep-m">원본 p.121–135 · 슬라이드 10장</span></summary>
<div class="deep-body">
<p>강의는 3절의 어텐션 그림을 다시 꺼내, 추론할 때 그 그림이 어떻게 움직이는지 보여 줍니다. GPU가 어떤 기계인지부터 시작해 KV 캐시가 생기는 장면까지 따라갑니다.</p>
<div class="stepper">
<figure class="step"><a href="/assets/img/cs329z/02/slides/p121.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p121.jpg" alt="CPU와 GPU 구조 비교 (원본 슬라이드 p.121)" loading="lazy"></a><figcaption><b class="step-t">1. CPU와 GPU</b><span class="cap-row"><span class="lbl">그림에서</span>CPU는 큰 제어 장치와 캐시, 계산기(ALU) 몇 개. GPU는 작은 계산기 수천 개가 바둑판처럼 깔려 있고, 둘 다 아래에 메모리(DRAM).</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>GPU는 "단순한 계산을 엄청나게 많이 동시에" 하는 기계입니다. 그런데 계산기가 아무리 많아도, 계산할 숫자를 메모리(DRAM)에서 가져오는 통로가 좁으면 계산기들이 놀게 됩니다. 이 두 한계 중 무엇에 먼저 걸리느냐가 LLM 추론 속도를 정합니다.</span><span class="src">원본 슬라이드 p.121 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=121" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/02/slides/p122.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p122.jpg" alt="루프라인 성능 모델 (원본 슬라이드 p.122)" loading="lazy"></a><figcaption><b class="step-t">2. 루프라인 모델</b><span class="cap-row"><span class="lbl">그림에서</span>가로축은 산술 강도(메모리에서 1바이트 가져올 때마다 하는 계산 수), 세로축은 실제로 낼 수 있는 계산 속도. 왼쪽은 기울어진 선(대역폭 한계), 오른쪽은 평평한 천장(최대 계산 속도).</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>식당 주방에 비유해 보겠습니다(해설용 비유). 요리사(계산기)는 많은데 재료 배달(메모리 대역폭)이 느리면, 재료가 많이 드는 메뉴는 배달을 기다리느라 느립니다(왼쪽, <strong>대역폭 한계</strong>). 재료 하나로 손이 많이 가는 메뉴는 요리사가 쉴 틈 없이 일합니다(오른쪽, <strong>계산 한계</strong>). 그래프가 지붕 모양이라 루프라인(roofline)이라 부릅니다.</span><span class="src">원본 슬라이드 p.122 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=122" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/02/slides/p124.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p124.jpg" alt="prefill: 프롬프트 전체를 한 번에 처리 (원본 슬라이드 p.124)" loading="lazy"></a><figcaption><b class="step-t">3. Prefill</b><span class="cap-row"><span class="lbl">그림에서</span>네 토큰이 한꺼번에 들어가 3절에서 본 어텐션 전체(4×4 점수표)를 한 번에 계산합니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>프롬프트를 처리하는 단계입니다. 프롬프트의 토큰은 이미 다 알고 있으니 학습 때처럼 모든 자리를 한꺼번에 계산할 수 있습니다. 가중치를 한 번 읽어 와서 수천 토큰에 재사용하니 재료 하나로 요리를 많이 하는 셈이고, 그래서 <strong>계산 한계</strong> 쪽에 놓입니다.</span><span class="src">원본 슬라이드 p.124 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=124" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/02/slides/p125.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p125.jpg" alt="decode: 토큰 하나씩 처리 (원본 슬라이드 p.125)" loading="lazy"></a><figcaption><b class="step-t">4. Decode: 한 토큰씩</b><span class="cap-row"><span class="lbl">그림에서</span>이번엔 "The" 한 토큰만 들어갑니다. 점수표도 한 칸짜리입니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>답을 만드는 단계는 다릅니다. 다음 토큰을 알아야 그다음을 계산할 수 있으니 한 번에 한 토큰씩만 갑니다. 토큰 하나를 만들 때마다 모델 가중치 전체를 메모리에서 읽어 와야 하니, 재료 배달이 병목입니다(<strong>메모리 한계</strong>).</span><span class="src">원본 슬라이드 p.125 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=125" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/02/slides/p126.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p126.jpg" alt="decode에서 K와 V만 남기고 나머지를 지우는 단계 (원본 슬라이드 p.126)" loading="lazy"></a><figcaption><b class="step-t">5. K와 V는 남긴다</b><span class="cap-row"><span class="lbl">그림에서</span>"Clear Unimportant Memory". Q, 점수, 출력 칸은 비었는데, 빨간 K와 파란 V는 남았습니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>한 토큰을 끝내면 다음 토큰에 필요 없는 건 지웁니다. 그런데 K와 V는 남깁니다. 왜일까요? 다음 토큰의 q가 <strong>과거 모든 토큰의 k와 비교하고 그 v를 섞어야</strong> 하기 때문입니다. 3.1절 선형 어텐션에서 S만 남겼던 장면과 짝을 이루는데, 여기서는 토큰마다 쌓이는 K, V 전체를 남겨야 합니다.</span><span class="src">원본 슬라이드 p.126 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=126" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/02/slides/p127.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p127.jpg" alt="두 번째 토큰의 decode (원본 슬라이드 p.127)" loading="lazy"></a><figcaption><b class="step-t">6. 두 번째 토큰</b><span class="cap-row"><span class="lbl">그림에서</span>"class"가 들어오자 q는 한 줄인데 K, V는 두 줄이 되었습니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>새 토큰 "class"는 자기 q, k, v만 새로 계산합니다. 앞 토큰 "The"의 k, v는 남겨 둔 걸 그대로 씁니다. 그래서 점수 계산은 "q 한 줄 × K 두 줄"입니다. 앞 토큰을 처음부터 다시 계산하지 않는 게 핵심입니다.</span><span class="src">원본 슬라이드 p.127 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=127" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/02/slides/p131.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p131.jpg" alt="네 번째 토큰의 decode (원본 슬라이드 p.131)" loading="lazy"></a><figcaption><b class="step-t">7. 쌓여 가는 K, V</b><span class="cap-row"><span class="lbl">그림에서</span>"about"까지 와서 K, V가 네 줄로 늘었습니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>토큰이 늘어날 때마다 K, V는 한 줄씩 늘어납니다. 한 토큰을 만들 때 읽어야 하는 양도 그만큼 늘어나죠. 긴 대화일수록 뒤쪽 토큰 하나를 만드는 비용이 커지는 이유입니다.</span><span class="src">원본 슬라이드 p.131 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=131" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/02/slides/p133.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p133.jpg" alt="남아 있는 KV 캐시 (원본 슬라이드 p.133)" loading="lazy"></a><figcaption><b class="step-t">8. KV 캐시</b><span class="cap-row"><span class="lbl">그림에서</span>모든 계산이 지워지고 K와 V 표만 남았습니다. 빨간 글씨 "KV Cache".</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>이렇게 남겨 둔 K, V 묶음이 <strong>KV 캐시</strong>입니다. 선형 어텐션의 S가 크기 고정이었던 것과 달리, KV 캐시는 토큰 수에 비례해 커집니다(3.1절 표의 "KV 캐시가 길이에 비례해 커짐"). 얼마나 큰지는 아래에서 계산해 봅니다.</span><span class="src">원본 슬라이드 p.133 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=133" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/02/slides/p134.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p134.jpg" alt="루프라인 위에 표시한 prefill과 decode (원본 슬라이드 p.134)" loading="lazy"></a><figcaption><b class="step-t">9. 루프라인 위의 prefill과 decode</b><span class="cap-row"><span class="lbl">그림에서</span>루프라인 그래프 왼쪽(대역폭 한계)에 Decode, 오른쪽(계산 한계)에 Prefill이 표시되어 있습니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>정리하면 prefill은 계산기가 바쁘고, decode는 메모리 통로가 바쁩니다. 그래서 둘을 빠르게 하는 방법도 다릅니다. 덧붙이면, 서버가 여러 사용자의 decode를 한데 묶어(배칭) 가중치를 한 번 읽을 때 여러 토큰을 만드는 것도 decode를 오른쪽으로 옮기려는 시도입니다(해설 덧붙임).</span><span class="src">원본 슬라이드 p.134 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=134" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/02/slides/p135.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p135.jpg" alt="TTFT와 TPOT 지표 (원본 슬라이드 p.135)" loading="lazy"></a><figcaption><b class="step-t">10. 지표 두 개</b><span class="cap-row"><span class="lbl">그림에서</span>시간축 위에 prefill(주황 실선) 구간과 decode(파란 점) 구간. 각각 time to first token, time per output token.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>그래서 속도 지표도 두 개입니다. <strong>TTFT</strong>(time to first token, 첫 토큰이 나오기까지 걸린 시간)는 주로 prefill이 정하고, 프롬프트가 길수록 길어집니다. <strong>TPOT</strong>(time per output token, 출력 토큰 하나당 시간)는 decode가 정합니다. 긴 컨텍스트를 매 턴 다시 넣는 에이전트라면 TTFT가 특히 커지는데, KV 캐시를 재사용하면 이 비용을 크게 줄일 수 있습니다.</span><span class="src">원본 슬라이드 p.135 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=135" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
</div>
<button class="deep-close" type="button">▴ 접기</button>
</div>
</details>

KV 캐시는 이미 계산한 토큰의 K와 V를 저장해 두는 장치입니다. 새 토큰을 만들 때 앞 토큰을 다시 계산하지 않고 캐시에서 꺼내 씁니다. 에이전트 설계자에게 이게 중요한 이유는 하나입니다. 컨텍스트 **중간**을 고치면 그 뒤 모든 토큰의 위치와 어텐션 값이 바뀌어 캐시를 통째로 버려야 합니다. 슬라이드는 대화 중간에 "Actually" 한 단어를 끼워 넣었을 뿐인데 그 뒤 모든 위치 임베딩이 바뀌어 캐시가 무효가 되는 그림을 보여 줍니다. 그래서 실전 팁이 나옵니다. **새 정보는 뒤에 덧붙여라**(6.2절).

<details class="deep">
<summary><span class="deep-tag">깊이 보기</span><span class="deep-t">KV 캐시는 얼마나 클까</span><span class="deep-m">해설용 추산 · 8B급 모델 기준</span></summary>
<div class="deep-body" markdown="1">

**KV 캐시는 얼마나 클까? (해설용 추산)** 가상의 모델 하나를 놓고 계산해 보겠습니다. 층 32개, K·V용 헤드 8개, 헤드 하나의 벡터 길이 128, 숫자 하나당 2바이트(16비트). 7~8B급 공개 모델에서 흔한 설정을 빌려 온 해설용 숫자입니다.

토큰 하나가 남기는 K, V의 크기는 이렇습니다.

> K와 V 두 개 × 32층 × 8헤드 × 128 × 2바이트 = 131,072바이트 = **토큰당 128KB**

| 컨텍스트 길이 | KV 캐시 크기 |
|---|---|
| 1천 토큰 | 약 131MB |
| 1만 토큰 | 약 1.3GB |
| 10만 토큰 | 약 **13.1GB** |

16비트 8B 모델의 가중치가 약 16GB이니, 10만 토큰짜리 대화 하나의 KV 캐시가 모델 크기와 맞먹습니다. decode 때는 토큰 하나를 만들 때마다 가중치와 함께 이걸 다 읽어야 합니다. 그리고 이 캐시는 컨텍스트 **앞부분이 바뀌면 통째로 무효**가 됩니다. 바로 아래 문단과 6.2절의 이야기입니다.

<button class="deep-close" type="button">▴ 접기</button>
</div>
</details>

추측 디코딩(speculative decoding)은 작은 초안 모델이 토큰 여러 개를 먼저 제안하고, 큰 모델이 한 번의 계산으로 검증해 맞는 데까지 받아들이는 방식입니다. "Once upon a time there"처럼 다음 말이 뻔한 구간에서는 여러 토큰을 한 번에 확정할 수 있습니다. 코드처럼 예측하기 쉬운 도메인일수록 이득이 큽니다.

<details class="deep">
<summary><span class="deep-tag">깊이 보기</span><span class="deep-t">추측 디코딩을 슬라이드로</span><span class="deep-m">원본 p.136–137 · 슬라이드 2장</span></summary>
<div class="deep-body">
<div class="stepper">
<figure class="step"><a href="/assets/img/cs329z/02/slides/p136.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p136.jpg" alt="추측 디코딩: 초안 모델과 목표 모델 (원본 슬라이드 p.136)" loading="lazy"></a><figcaption><b class="step-t">1. 초안 쓰고 한 번에 검사하기</b><span class="cap-row"><span class="lbl">그림에서</span>왼쪽: 작은 초안 모델(Draft Model)이 "Once" 다음 upon → a → time → there를 하나씩 빠르게 씁니다. 오른쪽: 큰 목표 모델(Target Model)이 네 개를 한 번에 검사해 upon, a, time은 ✓, there는 ✗.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>큰 모델의 decode가 느린 건 토큰마다 가중치를 다 읽어야 해서였죠. 그렇다면 작은 모델이 먼저 초안을 여러 토큰 써 두고, 큰 모델은 <strong>한 번의 계산으로</strong> 초안 전체를 검사하면 어떨까요? 검사는 prefill처럼 한꺼번에 할 수 있습니다. 맞는 데까지(upon a time) 받아들이고, 처음 틀린 자리(there)는 큰 모델이 자기 답으로 바꿉니다. 결과는 큰 모델 혼자 쓴 것과 같은 분포가 되도록 설계되어 있습니다.</span><span class="src">원본 슬라이드 p.136 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=136" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/02/slides/p137.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p137.jpg" alt="추측 디코딩의 속도와 수락률 (원본 슬라이드 p.137)" loading="lazy"></a><figcaption><b class="step-t">2. 어떤 글은 더 잘 맞힌다</b><span class="cap-row"><span class="lbl">그림에서</span>초안 토큰 수 K를 늘릴 때의 평균 생성 시간(왼쪽), 수락률(가운데), 루프 한 번 시간(오른쪽). HumanEval(코드)과 XSum(요약) 비교. 빨간 글씨: "어떤 도메인은 다른 도메인보다 예측하기 쉽다".</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>초안을 길게 쓸수록 한 번에 여러 토큰을 얻지만, 뒤로 갈수록 틀릴 확률이 커집니다. 가운데 그래프에서 코드(HumanEval)는 수락률이 천천히 떨어지고, 요약(XSum)은 빠르게 떨어집니다. 그 결과 128토큰 생성 시간이 약 1,800ms에서 코드는 700ms 안팎, 요약은 1,000ms 안팎으로 줄어듭니다(그래프 눈금으로 읽은 대략값). 코드처럼 형식이 뻔한 글일수록 이득이 큽니다.</span><span class="src">원본 슬라이드 p.137 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=137" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
</div>
<button class="deep-close" type="button">▴ 접기</button>
</div>
</details>

### 5.1 추론 시간 스케일링

모델을 더 학습시키지 않고, 추론할 때 계산을 더 써서 성능을 올리는 방법들입니다. 출발점은 답 전에 생각 과정을 쓰게 하는 Chain-of-Thought 프롬프팅입니다.

추론(reasoning) 모델은 이 습관을 학습으로 키운 모델입니다. 슬라이드의 문제를 보겠습니다. "80달러짜리 재킷 가격을 25% 올렸다가, 새 가격에서 25% 할인하면 최종 가격은?" 슬라이드에서는 일반 LLM과 추론 LLM 모두 **75달러**로 맞힙니다. 차이는 과정입니다. 추론 모델은 "25% 올리고 25% 내리면 그대로 80달러"라는 함정에 한 번 빠졌다가, "잠깐, 상쇄되려면 같은 금액이 기준이어야 하는데 할인은 오른 가격에 적용된다"며 스스로 고치고, 마지막에 80 + 20 − 25 = 75로 검산까지 합니다.

생각을 얼마나 길게 할지(노력 수준)를 조절하는 방법도 제각각입니다.

| 모델 | 방법 |
|---|---|
| GPT-OSS | 시스템 프롬프트에 `Reasoning: low/medium/high`를 적습니다 |
| Thinking Machines Inkling | 답 길이에 주는 벌점 계수 λ를 노력 수준에 따라 바꿉니다 |
| Moonshot Kimi K3 | 맞으면 1, 틀리면 0, 틀린 데다 예산까지 넘기면 −1을 보상으로 줍니다 |
| 증류 방식 | 노력 수준별로 따로 학습한 교사 모델 여러 개를 학생 모델 하나로 증류합니다 |

<details class="deep">
<summary><span class="deep-tag">깊이 보기</span><span class="deep-t">CoT에서 추론 모델까지 슬라이드로</span><span class="deep-m">원본 p.139–144 · 슬라이드 6장</span></summary>
<div class="deep-body">
<div class="stepper">
<figure class="step"><a href="/assets/img/cs329z/02/slides/p139.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p139.jpg" alt="표준 프롬프팅과 Chain-of-Thought 비교 (원본 슬라이드 p.139)" loading="lazy"></a><figcaption><b class="step-t">1. Chain-of-Thought</b><span class="cap-row"><span class="lbl">그림에서</span>왼쪽 표준 프롬프팅은 예시 답이 "The answer is 11."뿐이고 모델 답은 27(오답). 오른쪽 CoT는 예시 답에 풀이 과정이 있고, 모델도 "23 − 20 = 3, 3 + 6 = 9"라고 풀어 9(정답).</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>예시에 풀이 과정을 보여 주면 모델도 풀이를 쓰고, 정답률이 올라갑니다. 왜 그럴까요? 모델은 토큰 하나를 만들 때마다 정해진 양의 계산만 합니다. 풀이를 쓰면 <strong>쓴 토큰 수만큼 계산을 더 쓸 수 있고</strong>, 중간 결과(3)를 컨텍스트에 적어 두고 다음 단계에서 다시 볼 수 있습니다. 암산 대신 연습장을 쓰게 하는 셈입니다(해설용 비유).</span><span class="src">원본 슬라이드 p.139 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=139" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/02/slides/p140.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p140.jpg" alt="일반 LLM과 추론 LLM의 풀이 비교 (원본 슬라이드 p.140)" loading="lazy"></a><figcaption><b class="step-t">2. 추론 모델은 스스로 의심한다</b><span class="cap-row"><span class="lbl">그림에서</span>재킷 문제. 왼쪽 아래 일반 LLM은 바로 계산해 75달러. 오른쪽 추론 LLM은 "상쇄돼서 80달러?" → "잠깐…" → 다시 계산해 75달러 → "검산해 보자. 80 + 20 − 25 = 75. 좋아."</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>두 모델 모두 75달러로 맞혔습니다. 차이는 과정입니다. 추론 모델은 "25% 올리고 25% 내리면 그대로"라는 함정에 한 번 빠졌다가 스스로 잡아내고, 검산까지 합니다. 강화학습으로 <strong>의심하고, 고치고, 확인하는 습관</strong>을 기른 모델입니다.</span><span class="src">원본 슬라이드 p.140 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=140" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/02/slides/p141.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p141.jpg" alt="추론 과정에서 스스로 오류를 고치는 예 (원본 슬라이드 p.141)" loading="lazy"></a><figcaption><b class="step-t">3. "아하" 순간</b><span class="cap-row"><span class="lbl">그림에서</span>영화표와 팝콘이 합쳐서 18달러, 표가 팝콘보다 6달러 비쌀 때 표 가격은? &lt;think&gt; 안에서 표=18이라고 했다가 "Wait, that can't be right" → 2p + 6 = 18 → p = 6, 표 = 12. 왼쪽 빨간 글씨: 모델이 스스로 고치는 법을 배운다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>생각 과정은 &lt;think&gt; 태그 안에 쓰고, 최종 답만 따로 냅니다. 이런 "아하" 순간은 사람이 하나하나 가르친 게 아니라, 정답이면 보상을 주는 강화학습 중에 나타나는 행동으로 알려져 있습니다. 대가는 토큰입니다. 생각이 길수록 정확해지지만 느리고 비쌉니다.</span><span class="src">원본 슬라이드 p.141 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=141" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/02/slides/p142.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p142.jpg" alt="노력 수준에 따른 점수와 비용 (원본 슬라이드 p.142)" loading="lazy"></a><figcaption><b class="step-t">4. 노력 수준과 비용</b><span class="cap-row"><span class="lbl">그림에서</span>가로축 과제당 비용, 세로축 점수. 같은 모델을 노력 수준 Low → Medium → Max로 바꾸면 점이 오른쪽 위로 이동합니다. 오른쪽 아래는 노력 수준을 고르는 슬라이더.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>그래서 요즘 모델은 "얼마나 오래 생각할지"를 사용자가 고르게 합니다. 생각을 많이 시키면 점수가 오르지만 비용도 오릅니다. 에이전트라면 단계마다 다르게 줄 수 있습니다. 쉬운 분류는 낮게, 어려운 계획은 높게 주는 식입니다(해설용 예시).</span><span class="src">원본 슬라이드 p.142 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=142" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/02/slides/p143.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p143.jpg" alt="시스템 프롬프트로 추론 수준 설정 (원본 슬라이드 p.143)" loading="lazy"></a><figcaption><b class="step-t">5. 프롬프트 한 줄로 조절 (GPT-OSS)</b><span class="cap-row"><span class="lbl">그림에서</span>시스템 프롬프트에 "Reasoning: low / medium / high" 한 줄, 그 아래 사용자 프롬프트.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>가장 간단한 방법입니다. 학습 때 시스템 프롬프트의 이 한 줄에 따라 생각 길이가 달라지도록 가르쳐 두면, 쓸 때는 글자 한 줄로 조절됩니다.</span><span class="src">원본 슬라이드 p.143 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=143" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/02/slides/p144.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p144.jpg" alt="추론 길이를 조절하는 학습 방법들 (원본 슬라이드 p.144)" loading="lazy"></a><figcaption><b class="step-t">6. 학습으로 조절하는 방법들</b><span class="cap-row"><span class="lbl">그림에서</span>왼쪽 Inkling: R(e) = R<sub>task</sub> − λ(e)·N<sub>tokens</sub>. 오른쪽 Kimi K3: 맞으면 1, 틀리면 0, 틀린 데다 예산 초과면 −1. 아래는 노력 수준(High/Med/Low) × 과제 종류(일반, 일반 에이전트, 코딩 에이전트)별 교사 모델 9개를 학생 하나로 증류.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>Inkling은 보상에서 "쓴 토큰 수 × λ"를 뺍니다. λ가 크면 길게 생각할수록 손해라 짧게 생각하는 모델이, λ가 작으면 길게 생각하는 모델이 됩니다. Kimi K3는 예산을 넘겨 놓고 틀리면 −1로 더 세게 벌합니다. 증류 방식은 노력 수준별·과제별 전문가 모델을 따로 만든 뒤 학생 모델 하나에 합칩니다.</span><span class="src">원본 슬라이드 p.144 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=144" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
</div>
<button class="deep-close" type="button">▴ 접기</button>
</div>
</details>

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=147" target="_blank" rel="noopener"><img src="/assets/img/cs329z/02/p147.jpg" alt="검증기가 없을 때: Self-Consistency (원본 슬라이드 p.147)" loading="lazy"></a><figcaption>검증기가 없을 때: Self-Consistency · 출처: Stanford CS 329Z 2강 슬라이드 p.147 (Diyi Yang, Michael Ryan, John Yang) · 원 그림: Wang et al. (2022), arXiv:2203.11171 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=147" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

반복 샘플링(Large Language Monkeys 연구)은 답을 여러 번 뽑는 단순한 방법입니다. 정답을 확인할 검증기가 있으면 여러 샘플 중 **하나만 맞아도** 되므로, 샘플 수를 늘릴수록 푼 문제 비율이 꾸준히 올라갑니다. 검증기가 없으면 Self-Consistency처럼 가장 많이 나온 답을 고릅니다.

<details class="deep">
<summary><span class="deep-tag">깊이 보기</span><span class="deep-t">반복 샘플링과 Self-Consistency를 슬라이드로</span><span class="deep-m">원본 p.145–148 · 슬라이드 3장 + 숫자 예시</span></summary>
<div class="deep-body" markdown="1">

<div class="stepper"><figure class="step"><a href="/assets/img/cs329z/02/slides/p145.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p145.jpg" alt="반복 샘플링과 검증기 구조 (원본 슬라이드 p.145)" loading="lazy"></a><figcaption><b class="step-t">1. 많이 뽑고 골라내기</b><span class="cap-row"><span class="lbl">그림에서</span>원숭이 LLM이 후보 답을 여러 개 생성(1단계) → 검증기(단위 테스트, 증명 검사기, 다수결)가 하나를 고름(2단계). 아래에 두 문제: 커버리지(맞는 답을 만들 수 있나?)와 정밀도(맞는 답을 골라낼 수 있나?).</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>원숭이가 타자기를 오래 두드리면 언젠가 셰익스피어가 나온다는 농담에서 따온 이름입니다. 한 번에 맞히기 어려운 문제도 여러 번 시도하면 그중 하나는 맞을 수 있습니다. 문제는 둘로 나뉩니다. 여러 번 중 맞는 게 하나라도 있나(커버리지), 그리고 그걸 골라낼 수 있나(정밀도).</span><span class="src">원본 슬라이드 p.145 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=145" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure><figure class="step"><a href="/assets/img/cs329z/02/slides/p146.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p146.jpg" alt="샘플 수에 따른 커버리지 그래프 (원본 슬라이드 p.146)" loading="lazy"></a><figcaption><b class="step-t">2. 샘플 수에 따른 커버리지</b><span class="cap-row"><span class="lbl">그림에서</span>샘플 수 k(1~10,000, 로그 눈금)에 따른 커버리지. 빨간 점선은 GPT-4o 한 번 시도. MATH, GSM8K에서는 k가 커질수록 1(100%)에 가까워지고, MATH에서는 Llama-3-8B도 빨간 점선을 넘습니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>작은 모델도 많이 뽑으면 큰 모델 한 번보다 나을 수 있다는 결과입니다. 단, 이건 <strong>정답을 알아보는 검증기가 있을 때</strong> 이야기입니다(MATH, GSM8K 그래프는 정답을 아는 오라클 검증기를 썼습니다). 단위 테스트가 있는 코드 과제가 이 방법과 잘 맞는 이유입니다.</span><span class="src">원본 슬라이드 p.146 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=146" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure><figure class="step"><a href="/assets/img/cs329z/02/slides/p148.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p148.jpg" alt="Self-Consistency 정확도 그래프 (원본 슬라이드 p.148)" loading="lazy"></a><figcaption><b class="step-t">3. 검증기가 없으면: 다수결</b><span class="cap-row"><span class="lbl">그림에서</span>ARC(Challenge)에서 뽑은 추론 경로 수(0~40)에 따른 정확도. 주황(그리디, 한 번)은 약 43%로 평평하고, 파랑(Self-Consistency)은 40개에서 약 54%까지 오릅니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>검증기가 없다면? 여러 번 풀게 한 뒤 <strong>가장 많이 나온 답</strong>을 고릅니다. 맞는 풀이들은 같은 답에 모이고, 틀린 풀이들은 제각각 흩어지는 경향이 있기 때문입니다. 초록(샘플한 뒤 모델 확률로 순위 매기기)보다 다수결이 훨씬 낫다는 점도 눈여겨볼 만합니다.</span><span class="src">원본 슬라이드 p.148 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=148" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure></div>

**숫자로 해 보기: 왜 샘플을 늘리면 오를까 (해설용 예시).** 한 번 시도에서 맞힐 확률이 10%인 문제를 생각해 보겠습니다. 시도끼리 서로 독립이라면, k번 중 한 번이라도 맞힐 확률은 1 − 0.9<sup>k</sup>입니다.

| 시도 수 k | 1 | 10 | 100 |
|---|---|---|---|
| 한 번이라도 맞힐 확률 | 10% | 65% | 99.997% |

한 번 성공률이 1%뿐인 어려운 문제도 100번이면 63%입니다. 검증기가 있으면 이 중 맞은 하나만 골라내면 되니 그대로 점수가 됩니다. 다수결은 사정이 다릅니다. 정답이 "가장 흔한 답"일 때만 통합니다. 10%만 맞히는 문제에서 틀린 답 하나가 20% 나온다면, 다수결은 그 틀린 답을 고릅니다.

<button class="deep-close" type="button">▴ 접기</button>
</div>
</details>

## 6. 에이전트를 위한 LLM

### 6.1 구조화된 입출력

복합 AI 시스템에서는 LLM의 출력이 다른 부품의 입력이 됩니다. 부품끼리 어떤 형식으로 주고받을지 약속이 있어야 하고, 형식이 한 번 깨지면 시스템 전체가 멈춥니다. 강의는 형식을 지키게 하는 방법 세 가지를 소개합니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=155" target="_blank" rel="noopener"><img src="/assets/img/cs329z/02/p155.jpg" alt="DSPy Signature: 필드와 타입으로 출력 형식을 선언 (원본 슬라이드 p.155)" loading="lazy"></a><figcaption>DSPy Signature: 필드와 타입으로 출력 형식을 선언 · 출처: Stanford CS 329Z 2강 슬라이드 p.155 (Diyi Yang, Michael Ryan, John Yang) · 원 그림: dspy.ai · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=155" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

**첫째, 제약 디코딩.** 정해진 문법에 맞지 않는 토큰은 아예 생성하지 못하게 막습니다. SGLang은 유한 상태 기계(FSM)로 이 작업을 효율적으로 합니다.

**둘째, 프롬프트로 형식 정하기.** DSPy Signature가 대표적입니다. 개발자가 입력 필드 `message`와 출력 필드 `name`, `email`(문자열 또는 None), `intent`(meeting, intro, follow-up 중 하나)를 타입과 함께 선언하면, DSPy가 각 필드를 `[[ ## name ## ]]` 같은 표시로 구분하라는 시스템 프롬프트를 만들어 줍니다. "I'm Sarah(sarah@acme.co). Meet Thursday?"라는 메시지가 들어오면, 모델은 이름, 이메일, 의도를 정해진 칸에 채워 답합니다.

**셋째, 모델 자체를 제한하기.** 임베딩 위에 작은 분류 헤드를 붙여 정해진 선택지 중 하나만 내게 합니다. 요즘 "System One 모델"이라 부르는 것도 선택지를 바꿀 수 있는 분류기에 가깝습니다. Toolformer 같은 도구 호출도 넓게 보면 구조화 출력의 한 형태입니다.

<details class="deep">
<summary><span class="deep-tag">깊이 보기</span><span class="deep-t">구조화 입출력을 슬라이드로</span><span class="deep-m">원본 p.152–159 · 슬라이드 7장</span></summary>
<div class="deep-body">
<p>본문에서 한 줄씩 지나간 세 가지 방법(제약 디코딩, DSPy, 분류기)을 원본 그림과 함께 하나씩 봅니다.</p>
<div class="stepper">
<figure class="step"><a href="/assets/img/cs329z/02/slides/p152.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p152.jpg" alt="복합 AI 시스템 (원본 슬라이드 p.152)" loading="lazy"></a><figcaption><b class="step-t">1. 왜 형식이 필요한가</b><span class="cap-row"><span class="lbl">그림에서</span>왼쪽 거대한 모델 하나 → 오른쪽 여러 부품(문서 검색, DB, 계산기, 터미널, 다른 모델)이 화살표로 연결된 시스템. "새 AI 결과는 점점 복합 시스템에서 나온다."</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>요즘 AI 제품은 모델 하나가 아니라 여러 부품의 조합입니다. 부품끼리 데이터를 주고받으려면 형식 약속이 필요합니다. 사람은 "이메일: sarah@acme.co"든 "메일은 sarah@acme.co예요"든 알아듣지만, 다음 부품인 프로그램은 정해진 칸에 정해진 형식으로 와야 읽을 수 있습니다.</span><span class="src">원본 슬라이드 p.152 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=152" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/02/slides/p153.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p153.jpg" alt="SGLang의 FSM 기반 제약 디코딩 (원본 슬라이드 p.153)" loading="lazy"></a><figcaption><b class="step-t">2. 제약 디코딩과 FSM</b><span class="cap-row"><span class="lbl">그림에서</span>정규식 {"summary": "를 위한 유한 상태 기계(FSM). (a) 글자마다 상태가 하나씩 있는 FSM, (b) 고정된 부분을 한 덩어리로 묶은 압축 FSM, (c)(d) 각각의 디코딩 과정.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>제약 디코딩은 매 토큰마다 "지금 형식상 올 수 있는 토큰"만 남기고 나머지 확률을 0으로 만듭니다. FSM은 "지금 어디까지 썼고 다음엔 뭐가 와야 하는지"를 추적하는 상태도입니다. 흥미로운 건 (d)입니다. {"summary": " 부분은 선택지가 하나뿐이니 모델에게 물을 필요 없이 <strong>한 번에 채워 넣습니다</strong>. 형식도 지키고 속도도 빨라집니다.</span><span class="src">원본 슬라이드 p.153 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=153" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/02/slides/p154.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p154.jpg" alt="SGLang 처리량 비교 (원본 슬라이드 p.154)" loading="lazy"></a><figcaption><b class="step-t">3. 얼마나 빠른가</b><span class="cap-row"><span class="lbl">그림에서</span>Llama-7B로 여러 작업(MMLU, ReAct 에이전트, JSON 디코딩 등)을 돌렸을 때의 정규화 처리량. 주황 SGLang이 대부분 1.0으로 가장 높습니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>SGLang은 이런 FSM 최적화(와 다른 최적화들) 덕분에 비교한 시스템(vLLM, Guidance, LMQL) 중 대부분의 작업에서 처리량이 가장 높게 나왔습니다.</span><span class="src">원본 슬라이드 p.154 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=154" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/02/slides/p156.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p156.jpg" alt="DSPy가 생성한 시스템 프롬프트와 사용자 프롬프트 (원본 슬라이드 p.156)" loading="lazy"></a><figcaption><b class="step-t">4. DSPy Signature의 속</b><span class="cap-row"><span class="lbl">그림에서</span>DSPy가 만든 실제 프롬프트. 파랑은 시스템 프롬프트(입력 필드 message, 출력 필드 name, email, intent와 각각의 타입, [[ ## 필드 ## ]] 형식 규칙), 회색은 사용자 프롬프트("I'm Sarah(sarah@acme.co). Meet Thursday?").</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>DSPy Signature는 결국 <strong>잘 짜인 프롬프트</strong>입니다. 개발자는 "message를 받아 name, email, intent를 내라"고 타입과 함께 선언만 하고, DSPy가 형식 설명과 구분 표시를 넣은 프롬프트를 만들어 줍니다. email 칸에는 JSON 스키마(문자열 또는 null), intent 칸에는 "meeting, intro, follow-up 중 정확히 하나"라는 규칙이 붙습니다. 답이 오면 DSPy가 [[ ## 칸 ## ]] 표시를 기준으로 잘라 파이썬 값으로 돌려줍니다.</span><span class="src">원본 슬라이드 p.156 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=156" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/02/slides/p157.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p157.jpg" alt="임베딩 위에 분류 헤드를 붙인 모델 (원본 슬라이드 p.157)" loading="lazy"></a><figcaption><b class="step-t">5. 분류기로 제한하기</b><span class="cap-row"><span class="lbl">그림에서</span>DistilBERT가 문장을 읽고, 맨 앞 [CLS] 자리 벡터 위에 로지스틱 회귀(작은 분류 헤드)를 붙여 0(부정)/1(긍정) 중 하나를 냅니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>아예 모델이 정해진 답만 내게 만드는 방법입니다. 언어 모델이 문장을 벡터로 바꾸고, 그 위에 작은 분류기를 붙여 정해진 라벨만 냅니다. 형식이 깨질 일이 원천적으로 없고, 빠르고 쌉니다. 대신 선택지 밖의 답은 할 수 없습니다.</span><span class="src">원본 슬라이드 p.157 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=157" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/02/slides/p158.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p158.jpg" alt="상태와 행동을 맞춰 고르는 System One 모델 (원본 슬라이드 p.158)" loading="lazy"></a><figcaption><b class="step-t">6. System One 모델</b><span class="cap-row"><span class="lbl">그림에서</span>① 상태(게임 화면)와 행동("right jump")을 각각 인코딩해 맞는 쌍끼리 가깝게 학습 ② 행동 후보(left, jump, right run) 만들기 ③ 처음 보는 상황에서 후보들과 비교해 가장 맞는 행동(jump)을 고르기.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>"System One 모델"은 빠르고 반사적으로 결정하는 모델을 부르는 요즘 말인데, 강의 표현으로는 "선택지를 바꿀 수 있는 분류기"에 가깝습니다. 정해진 후보 중 하나를 고르지만, 후보 목록을 그때그때 글로 바꿔 넣을 수 있습니다. 에이전트의 "다음에 어떤 도구를 쓸까" 같은 결정에 어울립니다(해설용 예시).</span><span class="src">원본 슬라이드 p.158 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=158" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/02/slides/p159.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p159.jpg" alt="Toolformer의 도구 호출 예시 (원본 슬라이드 p.159)" loading="lazy"></a><figcaption><b class="step-t">7. 도구 호출도 구조화 출력</b><span class="cap-row"><span class="lbl">그림에서</span>문장 중간에 [QA(…) → …], [Calculator(400 / 1400) → 0.29], [MT("tortuga") → turtle], [WikiSearch(…) → …] 같은 호출이 끼어 있습니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>Toolformer는 모델이 글을 쓰다가 필요한 순간에 정해진 형식으로 도구 호출을 적도록 학습했습니다. "1,400명 중 400명([Calculator(400/1400) → 0.29] 29%)이 통과" 같은 식입니다. 도구 호출도 결국 "정해진 형식으로 출력하기"라서 구조화 출력의 한 사례로 소개됩니다. 4강에서 자세히 다룹니다.</span><span class="src">원본 슬라이드 p.159 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=159" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
</div>
<button class="deep-close" type="button">▴ 접기</button>
</div>
</details>

### 6.2 컨텍스트 엔지니어링

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=161" target="_blank" rel="noopener"><img src="/assets/img/cs329z/02/p161.jpg" alt="프롬프트 엔지니어링 vs. 컨텍스트 엔지니어링 (원본 슬라이드 p.161)" loading="lazy"></a><figcaption>프롬프트 엔지니어링 vs. 컨텍스트 엔지니어링 · 출처: Stanford CS 329Z 2강 슬라이드 p.161 (Diyi Yang, Michael Ryan, John Yang) · 원 그림: Anthropic, Effective context engineering for AI agents · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=161" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

에이전트의 컨텍스트에는 시스템 프롬프트, 대화 기록, 메모리, 도구 호출 결과, 첨부 파일이 계속 쌓입니다. 그냥 전부 넣으면 안 될까요? OOLONG 벤치마크가 답합니다. 컨텍스트가 길어질수록 긴 입력 안에서 추론하고 정보를 모으는 능력이 **떨어집니다**. 이 현상을 context rot이라고 부릅니다. 컨텍스트 창은 클수록 좋은 저장 공간이 아니라, 채울수록 성능이 떨어지는 자원인 셈입니다.

<details class="deep">
<summary><span class="deep-tag">깊이 보기</span><span class="deep-t">context rot을 슬라이드로</span><span class="deep-m">원본 p.162–164 · 슬라이드 3장</span></summary>
<div class="deep-body">
<div class="stepper">
<figure class="step"><a href="/assets/img/cs329z/02/slides/p162.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p162.jpg" alt="에이전트 컨텍스트의 구성 요소 (원본 슬라이드 p.162)" loading="lazy"></a><figcaption><b class="step-t">1. 컨텍스트에 들어가는 것</b><span class="cap-row"><span class="lbl">그림에서</span>시스템 프롬프트, 대화 기록, 메모리, 도구 호출 결과, 첨부 파일.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>에이전트가 일을 오래 할수록 이 목록이 계속 길어집니다. 특히 도구 호출 결과(검색 결과, 파일 내용, 명령 출력)는 한 번에 수천 토큰씩 쌓이기도 합니다. 모델이 보는 건 컨텍스트가 전부이니, 여기 무엇을 남기느냐가 곧 에이전트의 성능입니다.</span><span class="src">원본 슬라이드 p.162 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=162" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/02/slides/p163.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p163.jpg" alt="OOLONG 과제 예시 (원본 슬라이드 p.163)" loading="lazy"></a><figcaption><b class="step-t">2. OOLONG은 무엇을 묻나</b><span class="cap-row"><span class="lbl">그림에서</span>왼쪽 "9월과 8월 중 경제 기사가 더 많았던 달은?" 기사 수십 개를 하나하나 분류해 세야 합니다. 오른쪽 "이 에피소드들에서 Jester가 Healing Word를 몇 번 썼나?" 12시간 분량 대화록을 훑어야 합니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>흔히 쓰는 "건초더미 속 바늘" 시험(긴 글에 숨긴 한 문장 찾기)은 한 곳만 찾으면 됩니다. OOLONG은 <strong>긴 글 전체를 읽고 하나하나 판단해서 모아야</strong> 풀리는 문제입니다. 로그 전체를 훑거나 여러 파일을 종합하는 에이전트의 실제 일에 더 가깝습니다.</span><span class="src">원본 슬라이드 p.163 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=163" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/02/slides/p164.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p164.jpg" alt="OOLONG 컨텍스트 길이별 점수 (원본 슬라이드 p.164)" loading="lazy"></a><figcaption><b class="step-t">3. 길어질수록 떨어진다</b><span class="cap-row"><span class="lbl">그림에서</span>컨텍스트 길이(8K~512K)에 따른 점수. 거의 모든 모델이 오른쪽으로 갈수록 내려갑니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>8K에서 0.7~0.9이던 모델들이 128K에서는 대부분 0.2~0.5로 떨어집니다. 이게 context rot입니다. 컨텍스트 창이 크다고 그만큼 잘 쓰는 건 아닙니다. <strong>넣을 수 있는 것과 잘 쓰는 것은 다릅니다.</strong></span><span class="src">원본 슬라이드 p.164 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=164" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
</div>
<button class="deep-close" type="button">▴ 접기</button>
</div>
</details>

컨텍스트를 짜는 정답은 없고, 숙제 1에서 직접 실험해 보게 됩니다. 강의의 실전 팁은 다섯 가지입니다.

- **군더더기를 줄입니다.** 코딩 에이전트 Pi는 도구가 read, write, edit, bash 네 개뿐입니다.
- **검색으로 고릅니다.** 가장 관련 있는 메모리나 파일만 꺼내 넣습니다. 다음 강의(RAG)의 주제입니다.
- **새 정보는 뒤에 붙입니다.** KV 캐시를 지키기 위해서입니다.
- **바꿀 때는 측정합니다.** 컨텍스트 구성을 바꿀 때마다 벤치마크나 평가를 돌립니다.
- **압축(compaction)은 신중하게.** 압축할 때쯤이면 컨텍스트가 이미 매우 깁니다. 너무 많이 남기면 곧 또 압축해야 하고, 너무 많이 버리면 과제에 필요한 맥락을 잃습니다.

<details class="deep">
<summary><span class="deep-tag">깊이 보기</span><span class="deep-t">실전 팁 다섯 가지를 슬라이드로</span><span class="deep-m">원본 p.166–171 · 슬라이드 6장</span></summary>
<div class="deep-body">
<p>팁마다 강의가 붙인 근거 슬라이드가 있습니다. 특히 KV 캐시 무효화 그림(4번)은 5절과 이어서 보면 좋습니다.</p>
<div class="stepper">
<figure class="step"><a href="/assets/img/cs329z/02/slides/p166.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p166.jpg" alt="Terminal-Bench 2 하네스별 비용과 성공률 (원본 슬라이드 p.166)" loading="lazy"></a><figcaption><b class="step-t">1. 군더더기 줄이기: 도구 4개짜리 하네스</b><span class="cap-row"><span class="lbl">그림에서</span>Terminal-Bench 2에서 같은 모델에 하네스(Pi, Codex, Claude Code)만 바꿔 비용과 성공률을 비교. 초록 테두리가 모델별 최고.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>도구가 read, write, edit, bash 네 개뿐인 Pi가 의외로 강합니다. Claude Haiku 4.5에서 Pi는 <strong>47.8%</strong>로 Codex(31.1%), Claude Code(41.1%)보다 높았고, Claude Opus 4.8에서도 Pi(72.2%, $0.76)가 Claude Code(68.9%, $0.90)보다 싸고 잘했습니다. 반면 Claude Fable 5에서는 Claude Code가 75.6%로 가장 높았습니다. 도구 설명이 많을수록 컨텍스트를 차지하고 모델을 헷갈리게 할 수 있다는 것, 그리고 모델마다 맞는 하네스가 다르다는 것을 함께 보여 줍니다.</span><span class="src">원본 슬라이드 p.166 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=166" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/02/slides/p167.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p167.jpg" alt="검색 체인 구조 (원본 슬라이드 p.167)" loading="lazy"></a><figcaption><b class="step-t">2. 검색으로 고르기</b><span class="cap-row"><span class="lbl">그림에서</span>프롬프트 → 임베딩 모델 → 벡터 DB 검색 → 재순위 모델 → LLM → 응답. "다음 강의에서 더!"</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>메모리나 파일을 전부 넣는 대신, 질문과 관련 있는 것만 찾아 넣습니다. RAG의 기본 구조이고 3강의 주제입니다.</span><span class="src">원본 슬라이드 p.167 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=167" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/02/slides/p168.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p168.jpg" alt="뒤에 덧붙이면 KV 캐시를 재사용할 수 있음 (원본 슬라이드 p.168)" loading="lazy"></a><figcaption><b class="step-t">3. 뒤에 덧붙이기</b><span class="cap-row"><span class="lbl">그림에서</span>The, class, was, about의 K와 V가 KV 캐시에 쌓여 있습니다. "Add sequentially — Avoid invalidating the KV Cache."</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>새 정보를 뒤에 덧붙이기만 하면, 앞 토큰들의 K, V는 그대로 다시 쓸 수 있습니다. 새로 붙은 토큰만 계산하면 됩니다.</span><span class="src">원본 슬라이드 p.168 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=168" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/02/slides/p169.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p169.jpg" alt="앞에 토큰을 끼워 넣으면 KV 캐시가 무효가 됨 (원본 슬라이드 p.169)" loading="lazy"></a><figcaption><b class="step-t">4. 앞에 끼워 넣으면</b><span class="cap-row"><span class="lbl">그림에서</span>맨 앞에 "Actually"를 끼워 넣자 "All of these position embeddings just changed". KV 캐시 위에 큰 X와 "Invalidated".</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>앞에 단어 하나만 끼워 넣어도 뒤 토큰 전부의 자리 번호가 한 칸씩 밀립니다. 3절 2단계에서 본 것처럼 위치 정보는 벡터에 더해져 있으니 K, V도 전부 달라집니다. 게다가 층을 지날수록 각 토큰 벡터에 앞 토큰 정보가 섞이므로, 앞이 바뀌면 뒤가 다 바뀝니다. 5절의 추산대로라면 10만 토큰일 때 13GB짜리 캐시를 버리고 prefill을 처음부터 다시 하는 셈입니다. 시스템 프롬프트 맨 앞에 매 턴 바뀌는 값(예: 초 단위 현재 시각)을 넣는 설계가 위험한 이유입니다(해설용 예시).</span><span class="src">원본 슬라이드 p.169 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=169" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/02/slides/p170.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p170.jpg" alt="Toolformer 모델 크기별 도구 사용 효과 (원본 슬라이드 p.170)" loading="lazy"></a><figcaption><b class="step-t">5. 감으로 정하지 말고 측정하기</b><span class="cap-row"><span class="lbl">그림에서</span>Toolformer 논문 그래프. 모델 크기(가로)에 따른 성능. 파랑은 도구 사용, 빨강은 도구 끔, 점선은 GPT-3. 작은 모델에서는 둘이 비슷하다가 모델이 커지면서 벌어집니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>컨텍스트 구성(도구를 줄까, 무엇을 넣을까)이 좋은지는 감으로 정하지 말고 측정하라는 슬라이드입니다. 이 그래프처럼 같은 변화도 모델에 따라 효과가 달랐습니다. 우리 모델, 우리 과제로 평가를 만들어 두고, 컨텍스트를 바꿀 때마다 돌려 보는 게 안전합니다.</span><span class="src">원본 슬라이드 p.170 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=170" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/02/slides/p171.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p171.jpg" alt="컨텍스트 압축 원칙과 실패 사례 (원본 슬라이드 p.171)" loading="lazy"></a><figcaption><b class="step-t">6. 압축은 신중하게</b><span class="cap-row"><span class="lbl">그림에서</span>압축(compaction) 원칙 네 줄과 실제 사례 캡처. Meta Superintelligence의 Summer Yue가 OpenClaw 에이전트에게 "삭제할 메일을 제안만 하고, 내가 말하기 전엔 실행하지 마"라고 했는데, 받은편지함이 너무 커서 컨텍스트 압축이 일어나며 그 지시를 잃고 메일을 대량 삭제하기 시작했다는 이야기.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>압축은 컨텍스트가 가득 차면 지금까지의 내용을 요약해 새 컨텍스트로 갈아타는 것입니다. 무엇을 남길지가 어렵습니다. 너무 많이 남기면 곧 또 압축해야 하고, 너무 적게 남기면 이 사례처럼 <strong>"실행하지 마" 같은 결정적인 제약</strong>이 요약에서 빠집니다. 7강 메모리 편이 바로 이 사례로 시작합니다.</span><span class="src">원본 슬라이드 p.171 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=171" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
</div>
<button class="deep-close" type="button">▴ 접기</button>
</div>
</details>

전혀 다른 접근도 하나 소개됩니다. Recursive Language Model(RLM)은 긴 입력을 컨텍스트에 넣지 않고 **변수로** 들고 있습니다. 모델이 코드를 써서 필요한 부분을 쪼개 보고, 자기 자신을 다시 호출합니다. 무엇을 넣을지 사람이 정하는 대신 모델이 직접 입력을 탐색하는 방식입니다.

<details class="deep">
<summary><span class="deep-tag">깊이 보기</span><span class="deep-t">Recursive Language Model을 슬라이드로</span><span class="deep-m">원본 p.172–173 · 슬라이드 2장</span></summary>
<div class="deep-body">
<div class="stepper">
<figure class="step"><a href="/assets/img/cs329z/02/slides/p172.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p172.jpg" alt="Recursive Language Model 구조 (원본 슬라이드 p.172)" loading="lazy"></a><figcaption><b class="step-t">1. 입력을 변수로 들고 있기</b><span class="cap-row"><span class="lbl">그림에서</span>맨 위 RLM(깊이 0)의 언어 모델은 긴 프롬프트를 직접 받지 않습니다. 프롬프트는 파이썬 환경에 변수로 들어가고, 모델은 print(prompt[:100])로 앞부분만 보고, split으로 장을 나눠 llm_query로 하위 모델(깊이 1)에게 "1장에서 해당하는 항목 찾아"처럼 맡깁니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>지금까지의 방법은 "무엇을 컨텍스트에 넣을까"를 사람이 정했습니다. RLM은 발상을 뒤집어 <strong>긴 입력을 모델이 코드로 탐색</strong>하게 합니다. 두꺼운 책을 통째로 외우는 대신, 목차를 보고 필요한 장만 펼치거나 조수에게 장별로 찾아 오라고 시키는 것과 비슷합니다(해설용 비유). 모델의 컨텍스트에는 짧은 명령과 결과만 쌓입니다.</span><span class="src">원본 슬라이드 p.172 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=172" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/02/slides/p173.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/02/slides/p173.jpg" alt="RLM의 OOLONG 점수 비교 (원본 슬라이드 p.173)" loading="lazy"></a><figcaption><b class="step-t">2. 결과</b><span class="cap-row"><span class="lbl">그림에서</span>26만 3천 토큰짜리 OOLONG 과제 점수. GPT-5 34.2%, GPT-5-mini 23.2%, RLM(GPT-5-mini) 51.1%, 하위 호출 없는 RLM(GPT-5) 40.9%, ReAct + GPT-5 + BM25 검색 30.7%.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>더 작은 GPT-5-mini를 RLM 방식으로 쓰니 <strong>51.1%</strong>로, 긴 입력을 통째로 받은 GPT-5(34.2%)보다 높았습니다. 검색을 붙인 ReAct(30.7%)보다도 높습니다. 하위 호출을 빼면 40.9%로 떨어지니, "쪼개서 맡기기"가 효과의 큰 부분입니다.</span><span class="src">원본 슬라이드 p.173 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=173" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
</div>
<button class="deep-close" type="button">▴ 접기</button>
</div>
</details>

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
