---
title: "단어 벡터 — 단어의 의미를 숫자 몇백 개에 담는 법"
subtitle: "CS224N 2강 · word2vec, 네거티브 샘플링, GloVe, 그리고 단어 벡터 평가"
date: 2026-11-30 00:02:00 +0900
categories: [lectures, nlp-foundations]
tags: [Word Vectors, word2vec, Skip-gram, Negative Sampling, GloVe, Embeddings]
summary: "원-핫 벡터와 WordNet이 왜 단어 의미를 담지 못하는지에서 출발해, '주변 단어가 의미를 정한다'는 분포 가설로 word2vec을 유도하고, 소프트맥스와 경사 하강법, 네거티브 샘플링, 동시 출현 행렬과 GloVe, 단어 벡터 평가까지 따라갑니다."
series: "Stanford CS224N 딥러닝 자연어 처리"
lecture_no: 2
lecture_date: "2026-01-08 (목)"
part: "1부 · 기초: 단어 벡터에서 RNN까지"
deck: true
---

<aside class="source-box"><p class="source-h">이 글은</p><p>Stanford CS224N 2강을 공부하며 한국어로 정리한 비공식 노트입니다. 원본 슬라이드와 영상은 아래에 그대로 띄워 두었고, 이 글은 그 내용을 풀어 쓴 해설입니다. 본문 그림은 원본 슬라이드 페이지를 옮겨 온 것으로, 캡션에 쪽수와 출처를 적었습니다.</p><table><tr><th>강의</th><td>Stanford <a href="https://web.stanford.edu/class/cs224n/" rel="noopener">CS224N: Natural Language Processing with Deep Learning</a> (2026 겨울) · Diyi Yang</td></tr><tr><th>회차</th><td>2강 · Word Vectors · 2026-01-08 (목) · 1주차</td></tr><tr><th>원본 슬라이드</th><td><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture02-wordvecs.pdf" rel="noopener">PDF 열기</a></td></tr><tr><th>강의 영상</th><td><a href="https://youtu.be/nBor4jfWetQ" rel="noopener">YouTube에서 보기</a> · <span class="muted">2026 겨울 학기 영상은 수강생에게만 공개되어, 같은 주제를 다룬 공개 영상(2024 봄 2강 · Word Vectors and Language Models)으로 대신합니다.</span></td></tr></table></aside>

<div class="tldr" markdown="1">
TL;DR

- 단어를 원-핫 벡터로 표현하면 **모든 단어 쌍이 직교**합니다. motel과 hotel의 유사도가 0입니다. WordNet 같은 사전은 사람이 만들어야 하고 새 의미를 따라가지 못합니다.
- 해법은 **분포 가설**입니다. "단어는 어울리는 친구들을 보면 안다." 주변 단어를 잘 예측하도록 단어마다 **수백 차원의 밀집 벡터**를 학습합니다. 이것이 word2vec입니다.
- word2vec(skip-gram)은 중심 단어 벡터와 주변 단어 벡터의 **내적을 소프트맥스**에 넣어 확률을 만들고, 경사 하강법으로 벡터를 조금씩 고칩니다. 어휘 전체에 대한 합이 비싸서 실제로는 **네거티브 샘플링**을 씁니다.
- 동시 출현 횟수를 직접 세서 SVD로 줄이는 방법도 있습니다. GloVe는 두 흐름을 합쳐 **동시 출현 확률의 비율**을 벡터의 차이로 담습니다.
- 평가는 내재적(유추, 사람 판단과의 상관)과 외재적(개체명 인식 같은 실제 과제) 두 가지입니다.
</div>

## 원본 슬라이드와 영상

Stanford가 공개한 2026 겨울 학기 원본 슬라이드입니다. 영상은 2026 학기 것이 공개되지 않아, 같은 주제를 다룬 2024 봄 학기 2강을 걸어 두었습니다.

<div class="orig-block"><div class="orig-pdf-wrap"><iframe class="orig-pdf" data-src="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture02-wordvecs.pdf#view=FitH" title="CS224N 2강 원본 슬라이드"></iframe><button class="orig-load" type="button">원본 슬라이드 펼치기<small>PDF 3MB · Stanford 서버에서 불러옵니다</small></button></div><p class="orig-cap">원본 슬라이드 · Stanford CS224N · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture02-wordvecs.pdf" rel="noopener">새 탭에서 열기</a></p></div>

<div class="orig-block"><div class="orig-video"><iframe src="https://www.youtube-nocookie.com/embed/nBor4jfWetQ" loading="lazy" title="CS224N 2024 봄 2강 · Word Vectors and Language Models" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen></iframe></div><p class="orig-cap">공개 강의 영상 · 2024 봄 2강 · Word Vectors and Language Models · <a href="https://youtu.be/nBor4jfWetQ" rel="noopener">YouTube에서 보기</a> (2026 겨울 강의와 내용·순서가 다를 수 있습니다)</p></div>

## 1. 컴퓨터에게 "의미"란 무엇인가

웹스터 사전은 의미(meaning)를 "단어나 구가 나타내는 생각"이라고 정의합니다. 언어학의 가장 흔한 관점도 비슷합니다. 기호(signifier)와 그것이 가리키는 대상(signified)의 짝. "tree"라는 기호가 세상의 온갖 나무를 가리키는 식입니다. 이를 **지시 의미론(denotational semantics)**이라고 부릅니다.

그런데 이걸 컴퓨터에 어떻게 넣을까요?

예전 NLP의 답은 **WordNet**이었습니다. 동의어 집합(synset)과 상위어("~은 ~이다" 관계)를 사람이 정리한 거대한 시소러스입니다. panda를 찾으면 procyonid → carnivore → placental → mammal → … → entity로 이어지는 사슬이 나옵니다.

쓸모는 있지만 문제가 많습니다.

- **뉘앙스가 없습니다.** "proficient"가 "good"의 동의어로 올라 있는데, 맞는 건 특정 문맥에서뿐입니다.
- **새 의미를 놓칩니다.** wicked, badass, nifty, wizard, genius, ninja 같은 말의 새로운 쓰임은 사전에 늦게 들어갑니다. 따라잡는 게 불가능합니다.
- **주관적이고, 사람 손이 듭니다.**
- **단어 유사도를 정확히 계산할 수 없습니다.**

마지막 문제가 특히 아픕니다. 왜 그런지는 단어를 벡터로 바꿔 보면 바로 보입니다.

## 2. 원-핫 벡터는 왜 실패하나

전통적인 NLP는 단어를 **이산 기호**로 다뤘습니다. 어휘가 50만 개라면 50만 차원 벡터를 만들고, 그 단어 자리에만 1, 나머지는 0을 넣습니다. **원-핫 벡터(one-hot vector)**입니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture02-wordvecs.pdf#page=8" target="_blank" rel="noopener"><img src="/assets/img/cs224n/02/p008.jpg" alt="원-핫 벡터에서 motel과 hotel은 직교한다. 유사도라는 개념이 없다 (원본 슬라이드 p.8)" loading="lazy"></a><figcaption>원-핫 벡터에서 motel과 hotel은 직교한다. 유사도라는 개념이 없다 · 출처: Stanford CS224N 2강 슬라이드 p.8 (Diyi Yang) · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture02-wordvecs.pdf#page=8" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
사용자가 "Seattle motel"을 검색했습니다. "Seattle hotel"이 들어간 문서도 찾아 주면 좋겠습니다. 그런데 motel 벡터와 hotel 벡터의 내적은 **0**입니다. 1이 서로 다른 자리에 있으니까요. 원-핫 벡터에서는 **모든 단어가 모든 단어와 똑같이 다릅니다.** motel과 hotel의 거리나 motel과 banana의 거리나 같습니다.

WordNet의 동의어 목록에 기대 볼 수도 있지만, 앞서 본 대로 빠진 게 너무 많습니다. 강의가 내놓는 방향은 이렇습니다. **유사도를 벡터 자체에 담도록 학습하자.**

## 3. 분포 가설 — 단어는 친구를 보면 안다

1957년 언어학자 **J. R. Firth**는 이렇게 썼습니다. **"단어는 그 단어가 어울리는 친구들을 보면 안다(You shall know a word by the company it keeps)."** 슬라이드는 이 생각을 "현대 통계적 NLP의 가장 성공적인 아이디어 중 하나"라고 부릅니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture02-wordvecs.pdf#page=9" target="_blank" rel="noopener"><img src="/assets/img/cs224n/02/p009.jpg" alt="banking 주변에 나타나는 단어들이 banking의 의미를 나타낸다 (원본 슬라이드 p.9)" loading="lazy"></a><figcaption>banking 주변에 나타나는 단어들이 banking의 의미를 나타낸다 · 출처: Stanford CS224N 2강 슬라이드 p.9 (Diyi Yang) · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture02-wordvecs.pdf#page=9" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
banking이라는 단어가 나오는 문장들을 모아 봅니다.

- "…government debt problems turning into **banking** crises as happened in 2009…"
- "…saying that Europe needs unified **banking** regulation to replace the hodgepodge…"
- "…India has just given its **banking** system a shot in the arm…"

debt, crises, regulation, system. 이런 주변 단어들이 banking의 의미를 이룹니다. 고정된 크기의 창(window) 안에 들어오는 이웃 단어를 문맥이라고 부르고, 수많은 문맥을 모아 단어의 표현을 만듭니다. 이를 **분포 의미론(distributional semantics)**이라고 합니다.

목표는 이렇습니다. 단어마다 **밀집 벡터(dense vector)** 하나를 만들되, 비슷한 문맥에 나오는 단어끼리 벡터도 비슷하게(내적이 크게) 만듭니다. banking = [0.286, 0.792, −0.177, …], monetary = [0.413, 0.582, −0.007, …]처럼 모든 칸에 값이 차 있는 수백 차원 벡터입니다. 이런 벡터를 **단어 임베딩(word embedding)**이라고도 부릅니다. 의미가 한 칸이 아니라 여러 칸에 흩어져 있어서 **분산 표현(distributed representation)**이라고도 합니다.

그렇다면 이 벡터의 값은 누가 정할까요? 데이터가 정하게 합니다. 그 방법이 word2vec입니다.

## 4. word2vec — 주변 단어 맞히기 게임

**word2vec**(Mikolov et al., 2013)의 아이디어는 간단합니다.

1. 큰 말뭉치를 준비합니다. 결국 긴 단어 목록입니다.
2. 어휘의 모든 단어에 무작위 벡터를 하나씩 줍니다.
3. 텍스트의 각 위치 t를 지나가며, 그 자리의 **중심 단어 c**와 주변 **문맥 단어 o**를 봅니다.
4. c와 o의 벡터 유사도로 "c가 주어졌을 때 o가 나올 확률"을 계산합니다.
5. 이 확률이 커지도록 벡터를 계속 고칩니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture02-wordvecs.pdf#page=12" target="_blank" rel="noopener"><img src="/assets/img/cs224n/02/p012.jpg" alt="창 크기 2: 중심 단어 into가 주어졌을 때 주변 네 단어가 나올 확률을 계산한다 (원본 슬라이드 p.12)" loading="lazy"></a><figcaption>창 크기 2: 중심 단어 into가 주어졌을 때 주변 네 단어가 나올 확률을 계산한다 · 출처: Stanford CS224N 2강 슬라이드 p.12 (Diyi Yang) · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture02-wordvecs.pdf#page=12" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
"…problems turning **into** banking crises…"에서 중심 단어가 into이고 창 크기가 2라면, P(problems | into), P(turning | into), P(banking | into), P(crises | into)를 계산합니다. 그다음 창을 한 칸 옮겨 banking을 중심 단어로 삼고 다시 계산합니다. 말뭉치 끝까지 이걸 반복합니다. 이렇게 중심 단어로 주변 단어를 맞히는 방식을 **skip-gram**이라고 부릅니다.

### 목적 함수

모든 위치, 모든 주변 단어에 대해 확률을 곱한 것이 우도(likelihood) L(θ)입니다. θ는 학습할 모든 변수, 즉 모든 단어 벡터입니다. 곱은 다루기 불편하니 로그를 씌우고, 최소화 문제로 바꾸려고 음수를 붙이고, 위치 수 T로 나눕니다.

J(θ) = −(1/T) Σₜ Σⱼ log P(wₜ₊ⱼ | wₜ; θ)

이 J를 **목적 함수**(또는 손실 함수)라고 부릅니다. **J를 줄이는 것 = 주변 단어를 더 잘 맞히는 것**입니다.

### 확률은 어떻게 계산하나

여기서 작은 요령이 하나 있습니다. 단어마다 벡터를 **두 개** 둡니다. 중심 단어일 때 쓰는 v, 문맥 단어일 때 쓰는 u. 그러면 중심 단어 c가 주어졌을 때 문맥 단어 o가 나올 확률은 이렇게 씁니다.

P(o | c) = exp(uₒᵀv_c) / Σ_w exp(u_wᵀv_c)

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture02-wordvecs.pdf#page=17" target="_blank" rel="noopener"><img src="/assets/img/cs224n/02/p017.jpg" alt="word2vec의 예측 함수는 소프트맥스다: 내적으로 비교하고, 지수로 양수를 만들고, 어휘 전체로 정규화한다 (원본 슬라이드 p.17)" loading="lazy"></a><figcaption>word2vec의 예측 함수는 소프트맥스다: 내적으로 비교하고, 지수로 양수를 만들고, 어휘 전체로 정규화한다 · 출처: Stanford CS224N 2강 슬라이드 p.17 (Diyi Yang) · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture02-wordvecs.pdf#page=17" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
슬라이드는 이 식을 세 단계로 읽습니다.

1. **내적이 유사도를 잰다.** uₒᵀv_c가 클수록 두 단어가 비슷하다는 뜻이고, 확률도 커집니다.
2. **지수 함수가 무엇이든 양수로 만든다.** 내적은 음수일 수 있지만 확률은 음수일 수 없습니다.
3. **어휘 전체로 나눠 확률 분포를 만든다.** 모든 단어의 확률을 더하면 1이 됩니다.

이런 함수를 **소프트맥스(softmax)**라고 합니다. 가장 큰 값의 확률을 키운다는 점에서 "max"이고, 작은 값에도 확률을 조금은 남긴다는 점에서 "soft"입니다. 슬라이드는 한마디 덧붙입니다. 이름이 좀 이상하죠, 실제로 돌려주는 건 최댓값이 아니라 분포니까.

숫자 예를 하나 들어 보겠습니다(해설용 예시). 어휘가 세 단어뿐이고 내적이 각각 2, 1, 0이라면 exp를 씌워 7.39, 2.72, 1.00, 합이 11.11이니 확률은 **0.67, 0.24, 0.09**입니다. 내적 차이가 1씩인데 확률 차이는 그보다 큽니다. 이게 "max" 쪽 성질입니다.

## 5. 경사 하강법 — 손실을 조금씩 줄이기

모델의 파라미터는 모든 단어의 두 벡터입니다. d차원 벡터, V개 단어라면 θ는 **2dV 차원**의 긴 벡터 하나로 볼 수 있습니다. 이 값을 어떻게 고칠까요?

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture02-wordvecs.pdf#page=20" target="_blank" rel="noopener"><img src="/assets/img/cs224n/02/p020.jpg" alt="경사 하강법: 현재 위치에서 기울기의 반대 방향으로 조금씩 내려간다 (원본 슬라이드 p.20)" loading="lazy"></a><figcaption>경사 하강법: 현재 위치에서 기울기의 반대 방향으로 조금씩 내려간다 · 출처: Stanford CS224N 2강 슬라이드 p.20 (Diyi Yang) · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture02-wordvecs.pdf#page=20" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
**경사 하강법(gradient descent)**은 지금 위치에서 J의 기울기(gradient)를 구하고, 그 **반대 방향으로 조금** 움직이는 일을 반복합니다. 식으로는 θ_new = θ_old − α∇J(θ)이고, α는 한 번에 얼마나 움직일지 정하는 **학습률(learning rate)**입니다. 슬라이드 옆 주석이 재미있습니다. 우리 목적 함수는 그림처럼 매끈한 그릇 모양(볼록 함수)이 아닐 수 있지만, "살다 보면 대체로 괜찮더라 ☺".

문제는 J가 말뭉치 전체의 모든 창에 대한 합이라는 점입니다. 창이 수십억 개일 수 있습니다. 한 번 업데이트하려고 전체를 다 훑으면 영원히 기다려야 합니다. 그래서 **확률적 경사 하강법(SGD)**을 씁니다. 창 하나(또는 몇 개 묶음, 미니배치)를 뽑아 기울기를 구하고 바로 업데이트합니다. 기울기가 조금 부정확해도, 자주 움직이는 편이 훨씬 빨리 도착합니다.

학습이 끝나면 어떻게 될까요? 슬라이드의 2차원 투영 그림을 보면, word2vec은 **비슷한 단어를 공간에서 가까이** 모아 둡니다. 목적 함수는 "주변 단어 맞히기"였을 뿐인데, 부산물로 의미 공간이 생겨납니다.

## 6. 네거티브 샘플링 — 어휘 전체를 더하지 않기

word2vec 가족에는 변형이 몇 가지 있습니다.

| 구분 | 선택지 |
|---|---|
| 모델 | **Skip-gram**: 중심 단어로 주변 단어 예측 / **CBOW**: 주변 단어 묶음으로 중심 단어 예측 |
| 손실 | **나이브 소프트맥스**(단순하지만 비쌈) / 계층적 소프트맥스 / **네거티브 샘플링** |

벡터를 두 개 쓰는 이유도 여기서 나옵니다. 최적화가 쉬워서입니다. 학습이 끝나면 둘을 평균 내서 씁니다.

나이브 소프트맥스의 문제는 분모입니다. 확률 하나를 계산하려면 **어휘 전체(수십만 단어)에 대해 exp를 더해야** 합니다. 창 하나마다 이걸 하면 너무 느립니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture02-wordvecs.pdf#page=27" target="_blank" rel="noopener"><img src="/assets/img/cs224n/02/p027.jpg" alt="네거티브 샘플링: 진짜 쌍의 확률은 올리고, 무작위로 뽑은 k개 가짜 쌍의 확률은 내린다 (원본 슬라이드 p.27)" loading="lazy"></a><figcaption>네거티브 샘플링: 진짜 쌍의 확률은 올리고, 무작위로 뽑은 k개 가짜 쌍의 확률은 내린다 · 출처: Stanford CS224N 2강 슬라이드 p.27 (Diyi Yang) · 원 그림: Mikolov et al. (2013) · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture02-wordvecs.pdf#page=27" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
**네거티브 샘플링**은 문제를 바꿉니다. "어휘 중 어느 단어가 올까?"라는 수십만 지선다 대신, **"이 쌍은 진짜인가 가짜인가?"**라는 이진 분류를 여러 번 풉니다.

- 진짜 쌍: 중심 단어와 실제로 창 안에 나온 단어. 이 쌍의 확률 σ(uₒᵀv_c)를 **올립니다.**
- 가짜 쌍: 중심 단어와 무작위로 뽑은 k개 단어. 이 쌍들의 확률을 **내립니다.**

여기서 σ는 소프트맥스 대신 쓰는 **시그모이드(sigmoid)** 함수 1/(1+e⁻ˣ)로, 아무 실수나 0과 1 사이 확률로 바꿉니다. 슬라이드는 "곧 좋은 친구가 될 겁니다 ☺"라고 예고합니다. 3강 신경망에서 다시 만납니다.

가짜 단어를 뽑는 방법에도 요령이 있습니다. 단어 빈도 U(w)를 그대로 쓰지 않고 **3/4 제곱**한 분포에서 뽑습니다. 예를 들어(해설용 예시) 빈도가 0.9와 0.1인 두 단어라면, 3/4 제곱하면 0.92와 0.18이 되고 정규화하면 약 0.84와 0.16입니다. **드문 단어가 조금 더 자주 뽑히도록** 하는 장치입니다. the나 of 같은 단어만 가짜로 뽑히면 배울 게 별로 없으니까요.

부수 효과도 있습니다. 창 하나에서 바뀌는 벡터는 많아야 2m+1개의 실제 단어와 2km개의 가짜 단어뿐입니다. 기울기가 아주 **희소(sparse)**합니다. 그래서 실제 구현은 거대한 임베딩 행렬 전체가 아니라 해당 행만 업데이트합니다. 단어 벡터가 수백만 개인 분산 학습에서는 이게 큰 차이를 만듭니다.

## 7. 그냥 세면 안 될까? — 동시 출현 행렬

여기서 의문이 하나 생깁니다. word2vec은 말뭉치를 창 단위로 여러 번 훑으며 조금씩 배웁니다. **어떤 단어가 어떤 단어 근처에 몇 번 나왔는지 한꺼번에 세 두면** 더 간단하지 않을까요?

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture02-wordvecs.pdf#page=31" target="_blank" rel="noopener"><img src="/assets/img/cs224n/02/p031.jpg" alt="창 크기 1의 동시 출현 행렬: &quot;I like deep learning / I like NLP / I enjoy flying&quot; (원본 슬라이드 p.31)" loading="lazy"></a><figcaption>창 크기 1의 동시 출현 행렬: "I like deep learning / I like NLP / I enjoy flying" · 출처: Stanford CS224N 2강 슬라이드 p.31 (Diyi Yang) · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture02-wordvecs.pdf#page=31" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
말뭉치가 세 문장뿐이라고 해 봅시다. "I like deep learning", "I like NLP", "I enjoy flying". 창 크기 1로 이웃한 횟수를 세면 위와 같은 표가 나옵니다. I와 like는 2번, I와 enjoy는 1번. 이 행렬의 각 행을 단어 벡터로 쓸 수 있습니다.

창 대신 문서 단위로 셀 수도 있습니다. 그러면 같은 문서에 자주 나오는 단어끼리 묶여 "스포츠 용어"처럼 **주제**가 드러납니다. 이것이 잠재 의미 분석(LSA)의 출발점입니다. 창 단위로 세면 문법과 의미 정보가 더 잡힙니다.

문제는 크기입니다. 행렬은 어휘 크기의 제곱이고, 대부분 0입니다. 그래서 차원을 줄입니다. 고전적 방법은 **특이값 분해(SVD)**입니다. X를 UΣVᵀ로 분해하고, 가장 큰 특이값 k개만 남기면 X의 **최선의 랭크 k 근사**가 됩니다. 과제 1에서 직접 해 봅니다.

다만 원래 횟수에 SVD를 그대로 돌리면 잘 안 됩니다. the, he, has 같은 기능어가 너무 자주 나와서 문법 정보가 과하게 영향을 주기 때문입니다. 그래서 여러 요령을 씁니다. 횟수에 로그를 씌우거나, min(X, 100)으로 상한을 두거나, 기능어를 빼거나, 가까운 단어에 가중치를 더 주는 식입니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture02-wordvecs.pdf#page=35" target="_blank" rel="noopener"><img src="/assets/img/cs224n/02/p035.jpg" alt="크기를 조정한 동시 출현 벡터에서 드러나는 의미 패턴: 동사와 행위자 사이의 일정한 방향 (원본 슬라이드 p.35)" loading="lazy"></a><figcaption>크기를 조정한 동시 출현 벡터에서 드러나는 의미 패턴: 동사와 행위자 사이의 일정한 방향 · 출처: Stanford CS224N 2강 슬라이드 p.35 (Diyi Yang) · 원 그림: Rohde et al. (2005), COALS · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture02-wordvecs.pdf#page=35" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
그렇게 만든 벡터에서 흥미로운 구조가 나타납니다. Rohde 등(2005)의 COALS 모델에서 drive→driver, swim→swimmer, teach→teacher처럼 **동사에서 그 일을 하는 사람으로 가는 방향이 거의 일정합니다.** 의미 관계가 벡터 공간의 방향으로 나타나는 겁니다.

## 8. GloVe — 세기와 예측을 합치다

정리하면 두 흐름이 있었습니다. **세는 방법**(LSA, COALS)은 빠르고 통계를 효율적으로 쓰지만, 유추 같은 과제에서 약했습니다. **예측하는 방법**(word2vec)은 성능이 좋지만 말뭉치를 여러 번 훑어야 했습니다. **GloVe**(Pennington, Socher, Manning, EMNLP 2014)는 둘을 합칩니다.

GloVe가 던진 질문은 이겁니다. **동시 출현 확률의 비율을 벡터 공간의 선형 성분으로 담을 수 있을까?**

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture02-wordvecs.pdf#page=37" target="_blank" rel="noopener"><img src="/assets/img/cs224n/02/p037.jpg" alt="GloVe: 내적이 동시 출현 확률의 로그가 되도록, 그래서 벡터 차이가 확률의 비율을 나타내도록 학습한다 (원본 슬라이드 p.37)" loading="lazy"></a><figcaption>GloVe: 내적이 동시 출현 확률의 로그가 되도록, 그래서 벡터 차이가 확률의 비율을 나타내도록 학습한다 · 출처: Stanford CS224N 2강 슬라이드 p.37 (Diyi Yang) · 원 그림: Pennington, Socher & Manning (2014) · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture02-wordvecs.pdf#page=37" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
왜 비율일까요? ice(얼음)와 steam(증기)을 구분하는 건 무엇일까요(해설용으로 GloVe 논문의 예를 빌립니다). solid는 ice 근처에 훨씬 자주 나오고, gas는 steam 근처에 훨씬 자주 나옵니다. water는 둘 다와 자주, fashion은 둘 다와 드물게 나옵니다. 그래서 P(x|ice)/P(x|steam)을 보면 solid는 크고, gas는 작고, water와 fashion은 1에 가깝습니다. **의미의 차이는 확률 자체가 아니라 확률의 비율에 있습니다.**

GloVe는 이를 이렇게 담습니다. 두 단어 벡터의 내적이 동시 출현 확률의 로그가 되게 합니다(wᵢ · wⱼ = log P(i|j)). 그러면 벡터의 **차이**와의 내적이 확률의 **비율**의 로그가 됩니다. 손실은 모든 단어 쌍에 대해 (wᵢᵀw̃ⱼ + bᵢ + b̃ⱼ − log Xᵢⱼ)²를 더하되, f(Xᵢⱼ)로 가중치를 줍니다. 너무 자주 나오는 쌍이 손실을 지배하지 않도록 f는 일정 횟수 이상에서 평평해집니다.

장점은 슬라이드에 두 줄로 적혀 있습니다. **학습이 빠르고, 거대한 말뭉치로 확장됩니다.** 동시 출현 행렬을 한 번 세 두면 그다음부터는 행렬만 보고 학습하니까요.

## 9. 단어 벡터는 어떻게 평가하나

NLP 평가에는 두 갈래가 있습니다.

| | 내재적(intrinsic) 평가 | 외재적(extrinsic) 평가 |
|---|---|---|
| 무엇을 | 중간 과제 하나 | 실제 과제 |
| 장점 | 빠르고, 시스템을 이해하는 데 도움 | 진짜 쓸모를 보여 줌 |
| 단점 | 실제 과제와 상관이 있는지 불분명 | 오래 걸리고, 문제가 어느 부분에서 생겼는지 모름 |

외재적 평가의 판정 기준은 단순합니다. **다른 건 그대로 두고 그 부분 하나만 바꿨는데 정확도가 올랐다면, 이긴 겁니다.**

### 유추

가장 유명한 내재적 평가는 유추입니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture02-wordvecs.pdf#page=39" target="_blank" rel="noopener"><img src="/assets/img/cs224n/02/p039.jpg" alt="단어 벡터 유추: man:woman :: king:? 의 답을 벡터 덧셈과 코사인 거리로 찾는다 (원본 슬라이드 p.39)" loading="lazy"></a><figcaption>단어 벡터 유추: man:woman :: king:? 의 답을 벡터 덧셈과 코사인 거리로 찾는다 · 출처: Stanford CS224N 2강 슬라이드 p.39 (Diyi Yang) · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture02-wordvecs.pdf#page=39" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
"man이 woman이라면 king은?" 벡터로 계산하면 king − man + woman에 가장 가까운 단어를 찾으면 됩니다. 답이 queen이면 맞습니다. 의미 관계(성별, 수도)와 문법 관계(시제, 비교급)를 모두 이렇게 시험할 수 있습니다.

슬라이드는 두 가지 단서를 붙입니다. 첫째, 검색할 때 **입력 단어 자체는 후보에서 뺍니다(!).** 빼지 않으면 king − man + woman에 가장 가까운 단어가 그냥 king인 경우가 많습니다. 느낌표가 붙은 이유입니다. 둘째, 정보가 벡터 안에 있더라도 **선형이 아니면** 이 방법으로는 못 찾습니다.

### 사람 판단과의 상관

다른 방법은 사람이 매긴 유사도 점수와 비교하는 것입니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture02-wordvecs.pdf#page=41" target="_blank" rel="noopener"><img src="/assets/img/cs224n/02/p041.jpg" alt="WordSim353: 사람이 매긴 단어 쌍의 유사도(0–10)와 벡터 거리의 상관을 본다 (원본 슬라이드 p.41)" loading="lazy"></a><figcaption>WordSim353: 사람이 매긴 단어 쌍의 유사도(0–10)와 벡터 거리의 상관을 본다 · 출처: Stanford CS224N 2강 슬라이드 p.41 (Diyi Yang) · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture02-wordvecs.pdf#page=41" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
WordSim353 데이터셋에서 tiger–cat은 7.35, tiger–tiger는 10, professor–doctor는 6.62, stock–jaguar는 0.92입니다. 벡터의 코사인 유사도가 이 순서를 얼마나 잘 따라가는지 상관계수로 잽니다. 슬라이드의 비교표에서는 420억 토큰으로 학습한 GloVe가 WS353에서 75.9로 가장 높았습니다.

### 실제 과제

외재적 평가의 예는 **개체명 인식(NER)**입니다. "Chris Manning lives in Palo Alto."에서 Chris Manning은 사람, Palo Alto는 장소라고 표시하는 과제입니다. 좋은 단어 벡터를 입력으로 쓰면 NER 성능이 직접 오릅니다. 슬라이드의 표에서는 GloVe가 개발 세트 93.2, ACE 82.9로 비교 대상 중 가장 높은 축에 들었습니다.

## 10. 정리

> **핵심:** 단어의 의미는 사전이 아니라 **주변 단어의 분포**로 정의할 수 있고, 그 분포를 잘 예측하도록 학습한 **수백 차원의 실수 벡터**에 담을 수 있습니다.

- **원-핫 벡터**는 모든 단어를 똑같이 다르게 취급합니다. 유사도가 없습니다.
- **word2vec**은 중심 단어로 주변 단어를 맞히는 게임으로 벡터를 학습합니다. 확률은 내적과 소프트맥스로, 학습은 SGD로, 속도는 네거티브 샘플링으로 해결합니다.
- **동시 출현 행렬 + SVD**는 같은 정보를 세서 얻습니다. 기능어 보정이 필요합니다.
- **GloVe**는 둘을 합쳐 동시 출현 확률의 비율을 벡터 차이로 담습니다.
- **평가**는 유추와 사람 판단(내재적), 그리고 실제 과제(외재적)로 합니다.

그런데 아직 하나 남았습니다. 강의에서 "기울기를 구한다"고 쉽게 말했지만, 수백만 개의 파라미터에 대한 기울기를 실제로 어떻게 계산할까요? 단어 벡터 위에 여러 층을 쌓은 신경망이라면 더 복잡해질 텐데요. 3강에서 역전파로 답합니다.

## 셀프 체크

답을 먼저 떠올려 보고 펼쳐 보세요.

<details class="qa"><summary><span class="qn">Q1</span>원-핫 벡터로 motel과 hotel의 유사도를 잴 수 없는 이유는?</summary><div class="qa-a"><p>서로 다른 자리에만 1이 있어 내적이 항상 0입니다. 모든 단어 쌍이 직교해서 유사도라는 개념이 없습니다.</p></div></details>

<details class="qa"><summary><span class="qn">Q2</span>word2vec이 단어마다 벡터를 두 개(v, u) 두는 이유와, 학습 후 처리는?</summary><div class="qa-a"><p>중심 단어일 때와 문맥 단어일 때 벡터를 분리하면 최적화가 쉬워집니다. 학습이 끝나면 두 벡터를 평균 내서 씁니다.</p></div></details>

<details class="qa"><summary><span class="qn">Q3</span>소프트맥스의 세 단계를 말해 보세요.</summary><div class="qa-a"><p>내적으로 유사도를 재고, 지수로 양수를 만들고, 어휘 전체로 나눠 확률 분포로 정규화합니다.</p></div></details>

<details class="qa"><summary><span class="qn">Q4</span>네거티브 샘플링은 무엇을 무엇으로 바꾸나요? 가짜 단어는 어떤 분포에서 뽑나요?</summary><div class="qa-a"><p>어휘 전체에 대한 다지선다(비싼 소프트맥스)를, 진짜 쌍 하나와 가짜 쌍 k개에 대한 이진 분류(시그모이드)로 바꿉니다. 가짜 단어는 유니그램 빈도의 3/4 제곱 분포에서 뽑아 드문 단어가 더 자주 뽑히게 합니다.</p></div></details>

<details class="qa"><summary><span class="qn">Q5</span>GloVe는 왜 동시 출현 확률 자체가 아니라 비율에 주목하나요?</summary><div class="qa-a"><p>두 단어(ice, steam)를 가르는 의미 성분은 다른 단어(solid, gas)와의 확률 비율에서 크게 드러나고, 둘 다와 관련되거나 무관한 단어(water, fashion)는 비율이 1에 가깝기 때문입니다. 내적을 로그 확률로 맞추면 벡터 차이가 이 비율을 나타냅니다.</p></div></details>

<details class="qa"><summary><span class="qn">Q6</span>유추 평가에서 입력 단어를 후보에서 빼는 이유는?</summary><div class="qa-a"><p>빼지 않으면 king − man + woman에 가장 가까운 단어가 king 자신인 경우가 많아서입니다.</p></div></details>

## 참고문헌

1. Mikolov et al. (2013), *Efficient Estimation of Word Representations in Vector Space*, arXiv:1301.3781.
2. Mikolov et al. (2013), *Distributed Representations of Words and Phrases and their Compositionality*, NeurIPS.
3. Pennington, Socher & Manning (2014), *GloVe: Global Vectors for Word Representation*, EMNLP.
4. Rohde, Gonnerman & Plaut (2005), *An Improved Model of Semantic Similarity Based on Lexical Co-Occurrence*.
5. Diyi Yang (2026). *CS224N: Natural Language Processing with Deep Learning*, Lecture 2: Word Vectors, Stanford University. <https://web.stanford.edu/class/cs224n/>

<p class="small muted">이 글은 공개된 강의 슬라이드를 바탕으로 공부하며 다시 쓴 비공식 노트입니다. 본문 그림은 원 슬라이드 페이지를 옮겨 왔고, 캡션에 슬라이드 쪽수와 원 그림의 출처를 적었습니다. 해설자가 덧붙인 예시는 본문에 그렇게 표시했습니다.</p>
