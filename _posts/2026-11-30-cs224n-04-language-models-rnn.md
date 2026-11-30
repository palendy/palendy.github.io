---
title: "언어 모델과 RNN — 다음 단어 맞히기가 이 강의의 가장 중요한 개념인 이유"
subtitle: "CS224N 4강 · n-gram, 고정 창 신경망, RNN, 기울기 소실과 폭발, seq2seq 번역"
date: 2026-11-30 00:04:00 +0900
categories: [lectures, nlp-foundations]
tags: [Language Modeling, n-gram, RNN, Perplexity, Vanishing Gradient, Seq2seq, Machine Translation]
summary: "다음 단어를 예측하는 과제, 언어 모델링을 정의하고 n-gram 모델의 희소성 문제에서 출발해 고정 창 신경망 언어 모델, RNN 언어 모델, 시간 역전파, 퍼플렉시티, 기울기 소실과 폭발, 그리고 seq2seq 기계 번역과 병목 문제까지 따라갑니다."
series: "Stanford CS224N 딥러닝 자연어 처리"
lecture_no: 4
lecture_date: "2026-01-15 (목)"
part: "1부 · 기초: 단어 벡터에서 RNN까지"
deck: true
---

<aside class="source-box"><p class="source-h">이 글은</p><p>Stanford CS224N 4강을 공부하며 한국어로 정리한 비공식 노트입니다. 원본 슬라이드와 영상은 아래에 그대로 띄워 두었고, 이 글은 그 내용을 풀어 쓴 해설입니다. 본문 그림은 원본 슬라이드 페이지를 옮겨 온 것으로, 캡션에 쪽수와 출처를 적었습니다.</p><table><tr><th>강의</th><td>Stanford <a href="https://web.stanford.edu/class/cs224n/" rel="noopener">CS224N: Natural Language Processing with Deep Learning</a> (2026 겨울) · Diyi Yang</td></tr><tr><th>회차</th><td>4강 · Language Models and RNNs · 2026-01-15 (목) · 2주차</td></tr><tr><th>원본 슬라이드</th><td><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture04-rnnlm.pdf" rel="noopener">PDF 열기</a></td></tr><tr><th>강의 영상</th><td><a href="https://youtu.be/fyc0Jzr74y4" rel="noopener">YouTube에서 보기</a> · <span class="muted">2026 겨울 학기 영상은 수강생에게만 공개되어, 같은 주제를 다룬 공개 영상(2024 봄 5강 · Recurrent Neural Networks)으로 대신합니다.</span></td></tr></table></aside>

<div class="tldr" markdown="1">
TL;DR

- **언어 모델링**은 앞 단어들이 주어졌을 때 다음 단어의 확률 분포를 계산하는 과제입니다. 슬라이드는 이걸 **"이 수업에서 가장 중요한 개념"**이라고 부릅니다. ChatGPT도 언어 모델입니다.
- **n-gram 모델**은 앞의 n−1 단어만 보고 횟수를 세서 확률을 냅니다. 본 적 없는 조합이면 확률이 0이 되는 **희소성 문제** 때문에 n을 5보다 크게 키우기 어렵습니다.
- **RNN**은 같은 가중치를 시간 단계마다 반복 적용해 **길이에 상관없는 입력**을 처리합니다. 학습은 단계마다 교차 엔트로피를 더하고, 시간을 거슬러 역전파합니다.
- 언어 모델의 표준 지표는 **퍼플렉시티**(교차 엔트로피의 지수)이고, 낮을수록 좋습니다.
- RNN은 **기울기 소실** 때문에 먼 과거를 배우기 어렵고, **기울기 폭발**은 클리핑으로 막습니다. 인코더-디코더(seq2seq) 번역은 원문 전체를 벡터 하나에 담는 **병목**이 마지막 숙제로 남습니다.
</div>

## 원본 슬라이드와 영상

Stanford가 공개한 2026 겨울 학기 원본 슬라이드입니다. 영상은 2026 학기 것이 공개되지 않아, 같은 주제를 다룬 2024 봄 학기 5강(RNN)을 걸어 두었습니다.

<div class="orig-block"><div class="orig-pdf-wrap"><iframe class="orig-pdf" data-src="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture04-rnnlm.pdf#view=FitH" title="CS224N 4강 원본 슬라이드"></iframe><button class="orig-load" type="button">원본 슬라이드 펼치기<small>PDF 3MB · Stanford 서버에서 불러옵니다</small></button></div><p class="orig-cap">원본 슬라이드 · Stanford CS224N · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture04-rnnlm.pdf" rel="noopener">새 탭에서 열기</a></p></div>

<div class="orig-block"><div class="orig-video"><iframe src="https://www.youtube-nocookie.com/embed/fyc0Jzr74y4" loading="lazy" title="CS224N 2024 봄 5강 · Recurrent Neural Networks" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen></iframe></div><p class="orig-cap">공개 강의 영상 · 2024 봄 5강 · Recurrent Neural Networks · <a href="https://youtu.be/fyc0Jzr74y4" rel="noopener">YouTube에서 보기</a> (2026 겨울 강의와 내용·순서가 다를 수 있습니다)</p></div>

## 1. 언어 모델링 — 빈칸 하나 채우기

"the students opened their ______"

빈칸에 무엇이 들어갈까요? books, laptops, exams, minds. 모두 그럴듯합니다. 이 빈칸을 채우는 일, 정확히 말하면 앞 단어 x⁽¹⁾, …, x⁽ᵗ⁾가 주어졌을 때 다음 단어 x⁽ᵗ⁺¹⁾의 **확률 분포**를 계산하는 일을 **언어 모델링(language modeling)**이라고 부릅니다. 이걸 하는 시스템이 **언어 모델(LM)**입니다.

같은 것을 다르게 볼 수도 있습니다. 언어 모델은 **텍스트 한 덩어리에 확률을 매기는** 시스템입니다. 문장의 확률은 첫 단어의 확률 × 첫 단어가 주어졌을 때 둘째 단어의 확률 × …로 쪼갤 수 있으니, 다음 단어 확률만 알면 텍스트 전체의 확률도 압니다.

슬라이드는 강의 계획 옆에 이렇게 적어 두었습니다. **"이 수업에서 가장 중요한 개념입니다! 현대 NLP의 대부분이 여기서 나옵니다."** 과장이 아닙니다. 휴대폰 자판의 다음 단어 추천, 검색창 자동 완성이 언어 모델이고, 음성 인식, 필기 인식, 철자 교정, 번역, 요약, 대화도 언어 모델 위에 서 있습니다. 슬라이드의 한 줄. **ChatGPT도 언어 모델입니다.**

### 다음 단어 예측으로 무엇을 할 수 있나

"충분히 강한(!) 언어 모델은 아주 많은 일을 할 수 있다"며 슬라이드가 드는 예가 흥미롭습니다. 빈칸 하나를 채우는 데 필요한 능력이 저마다 다릅니다.

| 문장 | 필요한 능력 |
|---|---|
| Stanford University is located in ___, California. | 상식 |
| I put ___ fork down on the table. | 문법 |
| The woman walked across the street, checking for traffic over ___ shoulder. | 상호참조(her) |
| I went to the ocean to see the fish, turtles, seals, and ___. | 어휘 의미, 주제 |
| …the value I got from the two hours watching it was the sum total of the popcorn and the drink. The movie was ___. | 감성 |
| Iroh went into the kitchen to make some tea. Standing next to Iroh, Zuko pondered his destiny. Zuko left the ___. | 추론(더 어려움) |
| 1, 1, 2, 3, 5, 8, 13, 21, ___ | 기초 산술 |

다음 단어를 정말 잘 맞히려면 결국 이 모든 걸 해야 합니다. 그래서 다음 단어 예측이라는 단순한 목표 하나로 학습한 모델이 온갖 능력을 갖게 되는 겁니다. 7강(사전 학습)의 출발점이 바로 이 관찰입니다.

## 2. n-gram 언어 모델 — 세어서 맞히기

딥러닝 이전에는 언어 모델을 어떻게 만들었을까요? **n-gram**을 셌습니다. n-gram은 연속한 단어 n개 묶음입니다. "the students opened their"에서 bigram은 "the students", "students opened", "opened their", trigram은 "the students opened", "students opened their"입니다.

핵심 가정은 **마르코프 가정**입니다. 다음 단어는 **바로 앞의 n−1개 단어에만** 의존한다. 그러면 확률은 횟수의 비로 구할 수 있습니다.

P(w | 앞 n−1 단어) = count(앞 n−1 단어 + w) / count(앞 n−1 단어)

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture04-rnnlm.pdf#page=11" target="_blank" rel="noopener"><img src="/assets/img/cs224n/04/p011.jpg" alt="4-gram 언어 모델: 앞의 세 단어만 보고 나머지는 버린다 (원본 슬라이드 p.11)" loading="lazy"></a><figcaption>4-gram 언어 모델: 앞의 세 단어만 보고 나머지는 버린다 · 출처: Stanford CS224N 4강 슬라이드 p.11 (Diyi Yang) · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture04-rnnlm.pdf#page=11" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
4-gram 모델로 "as the proctor started the clock, the students opened their ___"를 예측해 봅시다. 앞 세 단어 "students opened their"만 보고 나머지는 버립니다. 말뭉치에서 "students opened their"가 1,000번, "students opened their books"가 400번, "students opened their exams"가 100번 나왔다면 P(books | …) = **0.4**, P(exams | …) = **0.1**입니다.

그런데 슬라이드가 질문을 던집니다. **"proctor(시험 감독관)" 문맥을 버린 게 맞았을까요?** 감독관이 시계를 켰다면 정답은 exams일 가능성이 훨씬 큽니다. 4-gram은 이걸 볼 수 없습니다.

### 희소성과 저장 공간

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture04-rnnlm.pdf#page=12" target="_blank" rel="noopener"><img src="/assets/img/cs224n/04/p012.jpg" alt="n-gram의 두 가지 희소성 문제와 부분적 해법: 스무딩과 백오프 (원본 슬라이드 p.12)" loading="lazy"></a><figcaption>n-gram의 두 가지 희소성 문제와 부분적 해법: 스무딩과 백오프 · 출처: Stanford CS224N 4강 슬라이드 p.12 (Diyi Yang) · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture04-rnnlm.pdf#page=12" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
n-gram에는 두 가지 희소성 문제가 있습니다.

- **문제 1**: "students opened their w"가 말뭉치에 한 번도 없으면 w의 확률은 **0**입니다. 부분적 해법은 모든 단어 횟수에 작은 δ를 더하는 **스무딩(smoothing)**입니다.
- **문제 2**: "students opened their" 자체가 한 번도 없으면 **어떤 단어의 확률도 계산할 수 없습니다.** 부분적 해법은 "opened their"로 줄여서 보는 **백오프(backoff)**입니다.

n을 키우면 문맥을 더 보지만 희소성은 더 심해집니다. 그래서 **n은 보통 5를 넘기 어렵습니다.** 게다가 본 모든 n-gram의 횟수를 저장해야 하니, n이나 말뭉치가 커질수록 모델도 커집니다.

### n-gram으로 글 쓰기

언어 모델은 **글을 생성**할 수도 있습니다. "today the"를 넣고 다음 단어 분포에서 하나를 뽑고(company 0.153, bank, price, …), 뽑은 단어를 붙여 다시 다음 단어를 뽑는 일을 반복합니다. 로이터 경제 뉴스 170만 단어로 트라이그램 모델을 만들면 노트북에서 몇 초면 됩니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture04-rnnlm.pdf#page=18" target="_blank" rel="noopener"><img src="/assets/img/cs224n/04/p018.jpg" alt="트라이그램 모델이 생성한 텍스트: 놀랍게도 문법적이지만 일관성이 없다 (원본 슬라이드 p.18)" loading="lazy"></a><figcaption>트라이그램 모델이 생성한 텍스트: 놀랍게도 문법적이지만 일관성이 없다 · 출처: Stanford CS224N 4강 슬라이드 p.18 (Diyi Yang) · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture04-rnnlm.pdf#page=18" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
"today the price of gold per ton, while production of shoe lasts and shoe industry, the bank intervened just after it considered and rejected an imf demand to rebuild depleted european stocks, sept 30 end primary 76 cts a share."

슬라이드의 평가는 **"놀랍게도 문법적이다! …하지만 일관성이 없다."** 세 단어씩만 보면 국소적으로는 매끄럽지만 문장 전체로는 아무 말도 하지 않습니다. 더 긴 문맥을 봐야 하는데, n을 키우면 희소성과 모델 크기 문제가 커집니다. 막다른 길입니다.

## 3. 고정 창 신경망 언어 모델

3강의 NER 창 분류기를 떠올려 보세요. 단어 벡터 몇 개를 이어 붙여 신경망에 넣었습니다. 같은 걸 언어 모델에 쓰면 어떨까요?

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture04-rnnlm.pdf#page=22" target="_blank" rel="noopener"><img src="/assets/img/cs224n/04/p022.jpg" alt="고정 창 신경망 언어 모델: 희소성은 사라졌지만 창이 고정되어 있다 (원본 슬라이드 p.22)" loading="lazy"></a><figcaption>고정 창 신경망 언어 모델: 희소성은 사라졌지만 창이 고정되어 있다 · 출처: Stanford CS224N 4강 슬라이드 p.22 (Diyi Yang) · 원 그림: Bengio et al. (2000/2003) · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture04-rnnlm.pdf#page=22" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
"the students opened their"의 단어 벡터 네 개를 이어 붙이고, 은닉층을 거쳐, 소프트맥스로 어휘 전체에 대한 다음 단어 분포를 냅니다. Bengio 등(2000/2003)의 신경망 확률 언어 모델이 대략 이 구조입니다.

n-gram보다 나아진 점이 있습니다. **희소성 문제가 없습니다.** 본 적 없는 조합이라도 비슷한 단어 벡터 덕분에 그럴듯한 확률을 냅니다. 모든 n-gram을 저장할 필요도 없습니다.

남은 문제도 분명합니다.

- **창이 너무 작습니다.** 키우면 W도 커집니다. 그리고 창은 **절대 충분히 클 수 없습니다.**
- x⁽¹⁾과 x⁽²⁾는 W의 **완전히 다른 부분**과 곱해집니다. 같은 단어라도 창의 몇 번째 자리에 있느냐에 따라 다르게 처리됩니다. 입력을 다루는 방식에 대칭성이 없습니다.

필요한 건 **임의 길이의 입력을 처리하는 신경망 구조**입니다.

## 4. RNN — 같은 가중치를 계속 쓰기

**순환 신경망(Recurrent Neural Network, RNN)**의 핵심 아이디어는 한 줄입니다. **같은 가중치 W를 반복해서 적용한다.**

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture04-rnnlm.pdf#page=24" target="_blank" rel="noopener"><img src="/assets/img/cs224n/04/p024.jpg" alt="단순한 RNN 언어 모델: 은닉 상태가 지금까지 읽은 내용을 요약하며 한 단어씩 전진한다 (원본 슬라이드 p.24)" loading="lazy"></a><figcaption>단순한 RNN 언어 모델: 은닉 상태가 지금까지 읽은 내용을 요약하며 한 단어씩 전진한다 · 출처: Stanford CS224N 4강 슬라이드 p.24 (Diyi Yang) · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture04-rnnlm.pdf#page=24" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
단어를 하나 읽을 때마다 은닉 상태(hidden state)를 갱신합니다.

h⁽ᵗ⁾ = σ(W_h h⁽ᵗ⁻¹⁾ + W_e e⁽ᵗ⁾ + b₁)

이전 은닉 상태 h⁽ᵗ⁻¹⁾와 지금 단어의 임베딩 e⁽ᵗ⁾를 섞어 새 은닉 상태를 만듭니다. h⁽⁰⁾은 초기 은닉 상태입니다. 그리고 각 단계의 은닉 상태로 다음 단어 분포를 냅니다. ŷ⁽ᵗ⁾ = softmax(Uh⁽ᵗ⁾ + b₂). 은닉 상태는 **지금까지 읽은 내용의 요약**입니다. 입력이 아무리 길어져도 같은 W_h, W_e를 쓰니까 모델 크기는 그대로입니다.

| RNN의 장점 | RNN의 단점 |
|---|---|
| 임의 길이 입력 처리 | 순환 계산이라 **느림**(앞 단계가 끝나야 다음 단계 계산) |
| 이론적으로 먼 과거 정보도 사용 가능 | 실제로는 **먼 과거 정보에 접근하기 어려움** |
| 입력이 길어져도 모델 크기 불변 | |
| 모든 단계에 같은 가중치 → 대칭성 | |

단점 두 개를 기억해 두세요. 첫 번째는 5강에서 트랜스포머가 풀고, 두 번째는 이 강의 뒷부분에서 원인을 봅니다.

## 5. RNN 언어 모델 학습하기

학습 방법은 직관적입니다. 큰 말뭉치를 RNN에 넣고, **매 단계마다** 다음 단어의 분포를 예측하게 합니다. 단계 t의 손실은 예측 분포와 실제 다음 단어 사이의 교차 엔트로피, 즉 **실제 다음 단어의 음의 로그 확률**입니다. 이걸 모든 단계에 대해 평균 냅니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture04-rnnlm.pdf#page=31" target="_blank" rel="noopener"><img src="/assets/img/cs224n/04/p031.jpg" alt="RNN 언어 모델 학습: 단계마다 실제 다음 단어의 음의 로그 확률을 손실로 더한다(&quot;teacher forcing&quot;) (원본 슬라이드 p.31)" loading="lazy"></a><figcaption>RNN 언어 모델 학습: 단계마다 실제 다음 단어의 음의 로그 확률을 손실로 더한다("teacher forcing") · 출처: Stanford CS224N 4강 슬라이드 p.31 (Diyi Yang) · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture04-rnnlm.pdf#page=31" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
"the"를 넣으면 "students"의 음의 로그 확률이 J⁽¹⁾, "students"를 넣으면 "opened"의 음의 로그 확률이 J⁽²⁾, … 이렇게 더해 갑니다. 여기서 중요한 점이 있습니다. 다음 단계의 입력은 모델이 예측한 단어가 아니라 **말뭉치의 실제 단어**입니다. 모델이 "students" 대신 "cats"를 예측했더라도 다음 입력은 "students"입니다. 이를 **교사 강요(teacher forcing)**라고 부릅니다. 선생님이 정답을 계속 쥐여 주는 셈입니다.

말뭉치 전체의 손실과 기울기를 한 번에 계산하는 건 메모리상 불가능하니, 실제로는 문장(또는 문서) 묶음 단위로 손실을 구하고 업데이트하는 SGD를 씁니다.

### 시간을 거슬러 역전파하기

그런데 기울기를 구할 때 문제가 하나 있습니다. W_h는 **모든 단계에서 반복해 쓰입니다.** J⁽ᵗ⁾를 W_h로 미분하면 어떻게 될까요?

답은 3강에서 본 규칙 그대로입니다. 한 값이 여러 곳에서 쓰이면 기울기를 더합니다. **"반복된 가중치에 대한 기울기는, 그 가중치가 나타난 각 지점에 대한 기울기의 합이다."**

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture04-rnnlm.pdf#page=35" target="_blank" rel="noopener"><img src="/assets/img/cs224n/04/p035.jpg" alt="시간 역전파(BPTT): 단계를 거슬러 올라가며 기울기를 더한다. 실제로는 약 20단계에서 자른다 (원본 슬라이드 p.35)" loading="lazy"></a><figcaption>시간 역전파(BPTT): 단계를 거슬러 올라가며 기울기를 더한다. 실제로는 약 20단계에서 자른다 · 출처: Stanford CS224N 4강 슬라이드 p.35 (Diyi Yang) · 원 그림: Werbos (1988) · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture04-rnnlm.pdf#page=35" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
그래서 단계 t에서 0까지 거슬러 올라가며 각 단계의 기울기를 더해 갑니다. 이를 **시간 역전파(backpropagation through time, BPTT)**라고 부릅니다(Werbos, 1988). 실제 학습에서는 효율 때문에 보통 **약 20단계에서 잘라냅니다(truncated BPTT).**

### RNN으로 글 쓰기

RNN 언어 모델도 n-gram처럼 반복 샘플링으로 글을 씁니다. 뽑은 단어가 다음 단계의 입력이 됩니다. 슬라이드는 "재미 삼아" 해리 포터 소설과 요리 레시피로 학습한 RNN의 결과를 보여 줍니다. 그 문체를 꽤 그럴듯하게 흉내 내지만, 읽어 보면 여전히 말이 안 되는 대목이 많습니다.

## 6. 퍼플렉시티 — 언어 모델의 성적표

언어 모델이 얼마나 좋은지 어떻게 잴까요? 표준 지표는 **퍼플렉시티(perplexity)**입니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture04-rnnlm.pdf#page=39" target="_blank" rel="noopener"><img src="/assets/img/cs224n/04/p039.jpg" alt="퍼플렉시티 = 교차 엔트로피 손실의 지수. 낮을수록 좋다 (원본 슬라이드 p.39)" loading="lazy"></a><figcaption>퍼플렉시티 = 교차 엔트로피 손실의 지수. 낮을수록 좋다 · 출처: Stanford CS224N 4강 슬라이드 p.39 (Diyi Yang) · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture04-rnnlm.pdf#page=39" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
퍼플렉시티는 말뭉치의 역확률(언어 모델 기준)을 단어 수로 정규화한 값이고, 정리하면 **교차 엔트로피 손실 J(θ)의 지수 exp(J(θ))**와 같습니다. **낮을수록 좋습니다.**

직관은 이렇습니다(해설용 예시). 퍼플렉시티가 100이라면, 모델이 매 단계 **100개의 단어 중에서 고르는 것만큼 헷갈린다**는 뜻입니다. 매번 정답에 확률 1/100을 주는 모델의 교차 엔트로피는 log 100 ≈ 4.6이고, exp(4.6) = 100입니다. 정답에 1/10을 준다면 퍼플렉시티는 10. 같은 데이터에서 퍼플렉시티가 100에서 50으로 줄었다면, 모델의 "헷갈림"이 절반으로 준 셈입니다.

## 7. RNN의 문제 — 기울기 소실과 폭발

3강 마지막에 예고했던 문제가 여기서 나옵니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture04-rnnlm.pdf#page=45" target="_blank" rel="noopener"><img src="/assets/img/cs224n/04/p045.jpg" alt="기울기 소실: 연쇄 법칙으로 곱해지는 항들이 작으면 기울기가 거슬러 갈수록 점점 작아진다 (원본 슬라이드 p.45)" loading="lazy"></a><figcaption>기울기 소실: 연쇄 법칙으로 곱해지는 항들이 작으면 기울기가 거슬러 갈수록 점점 작아진다 · 출처: Stanford CS224N 4강 슬라이드 p.45 (Diyi Yang) · 원 그림: Pascanu et al. (2013) · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture04-rnnlm.pdf#page=45" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
J⁽⁴⁾를 h⁽¹⁾로 미분하려면 연쇄 법칙으로 ∂h⁽²⁾/∂h⁽¹⁾ × ∂h⁽³⁾/∂h⁽²⁾ × ∂h⁽⁴⁾/∂h⁽³⁾ × ∂J⁽⁴⁾/∂h⁽⁴⁾를 곱해야 합니다. **이 항들이 작으면 어떻게 될까요?** 곱할수록 0에 가까워집니다. 기울기 신호가 거슬러 올라갈수록 점점 약해지는 것, 이것이 **기울기 소실(vanishing gradient)**입니다.

숫자로 보면 실감이 납니다(해설용 예시). 단계마다 기울기가 0.5배로 줄어든다면, 10단계 뒤에는 0.5¹⁰ ≈ **0.001**, 20단계 뒤에는 약 **0.000001**입니다. 가까운 단어의 신호에 비해 먼 단어의 신호는 사실상 0입니다.

왜 문제일까요? 모델의 가중치가 **가까운 영향에 대해서만 업데이트되고, 먼 영향은 배우지 못하기** 때문입니다. 슬라이드의 예문이 이걸 잘 보여 줍니다.

> "When she tried to print her **tickets**, she found that the printer was out of toner. She went to the stationery store to buy more toner. It was very overpriced. After installing the toner into the printer, she finally printed her ________"

정답은 tickets입니다. 이 예문에서 배우려면 RNN은 7번째 단계의 "tickets"와 맨 끝의 빈칸 사이 의존 관계를 학습해야 합니다. 그런데 기울기가 그 먼 거리를 건너오지 못하면 이 관계를 배울 수 없고, 테스트 때도 비슷한 장거리 의존을 예측하지 못합니다.

### 기울기 폭발과 클리핑

반대로 항들이 크면 기울기가 **폭발(exploding gradient)**합니다. 기울기가 너무 크면 SGD 한 걸음이 너무 커져서 엉뚱하고 나쁜 파라미터로 튀어 버립니다. 슬라이드의 표현으로는 **"오를 언덕을 찾았다고 생각했는데, 갑자기 아이오와에 와 있다."** (아이오와는 평평한 주로 유명합니다.) 최악의 경우 신경망에 Inf나 NaN이 생겨 이전 체크포인트부터 다시 학습해야 합니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture04-rnnlm.pdf#page=49" target="_blank" rel="noopener"><img src="/assets/img/cs224n/04/p049.jpg" alt="기울기 클리핑: 기울기의 노름이 문턱값을 넘으면 크기만 줄인다 (원본 슬라이드 p.49)" loading="lazy"></a><figcaption>기울기 클리핑: 기울기의 노름이 문턱값을 넘으면 크기만 줄인다 · 출처: Stanford CS224N 4강 슬라이드 p.49 (Diyi Yang) · 원 그림: Pascanu et al. (2013) · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture04-rnnlm.pdf#page=49" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
해법은 간단합니다. **기울기 클리핑(gradient clipping)**. 기울기의 노름이 문턱값을 넘으면 방향은 그대로 두고 크기만 줄입니다. 같은 방향으로, 더 작은 걸음. 슬라이드의 평가는 이렇습니다. 클리핑을 잊지 않는 게 중요하지만, **기울기 폭발은 풀기 쉬운 문제**입니다.

### 소실은 어떻게 고치나

진짜 어려운 건 소실입니다. 근본 원인은 RNN이 **여러 단계에 걸쳐 정보를 보존하기 어렵다**는 데 있습니다. 바닐라 RNN에서 은닉 상태는 매 단계 **통째로 다시 쓰입니다.**

해법은 두 갈래입니다.

1. **별도의 기억 공간을 두고, 덮어쓰는 대신 더하기**: LSTM(Long Short-Term Memory)이 이 방식입니다.
2. **더 직접적이고 선형적인 통로 만들기**: 어텐션, 잔차 연결(residual connection) 등. 5강의 트랜스포머가 이 길을 갑니다.

## 8. 기계 번역 — 딥러닝 NLP의 첫 대성공

마지막 주제는 **기계 번역(MT)**입니다. 원어(source language)의 문장 x를 목표 언어(target language)의 문장 y로 옮기는 과제입니다. 1강의 역사 이야기를 기억하시나요? NLP는 번역에서 시작했습니다.

신경망 기계 번역(NMT)은 **2014년 주변부의 연구 시도에서 2016년 표준 방법**이 됐습니다. 2014년 첫 seq2seq 논문(Sutskever et al.)이 나왔고, 2016년 Google 번역이 통계 번역(SMT)에서 NMT로 갈아탔으며, 2018년에는 모두가 바꿨습니다. 슬라이드가 강조하는 대목은 이겁니다. **수백 명의 엔지니어가 수년간 만든 SMT 시스템을, 소수의 엔지니어가 몇 달 만에 학습시킨 NMT 시스템이 이겼습니다.**

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture04-rnnlm.pdf#page=53" target="_blank" rel="noopener"><img src="/assets/img/cs224n/04/p053.jpg" alt="seq2seq 모델: 인코더 RNN이 원문을 인코딩하고, 디코더 RNN이 그 인코딩을 조건으로 번역문을 생성한다 (원본 슬라이드 p.53)" loading="lazy"></a><figcaption>seq2seq 모델: 인코더 RNN이 원문을 인코딩하고, 디코더 RNN이 그 인코딩을 조건으로 번역문을 생성한다 · 출처: Stanford CS224N 4강 슬라이드 p.53 (Diyi Yang) · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture04-rnnlm.pdf#page=53" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
구조는 **두 개의 RNN**입니다.

- **인코더 RNN**이 원문("il m'a entarté")을 읽고 인코딩을 만듭니다. 이 인코딩이 디코더의 초기 은닉 상태가 됩니다.
- **디코더 RNN**은 그 인코딩을 조건으로 번역문("he hit me with a pie")을 한 단어씩 생성하는 언어 모델입니다. 테스트 때는 앞 단계 출력을 다음 입력으로 넣습니다.

그래서 seq2seq는 **조건부 언어 모델(conditional language model)**입니다. 디코더가 다음 단어를 예측하니 언어 모델이고, 원문 x를 조건으로 삼으니 조건부입니다. P(y|x) = P(y₁|x) P(y₂|y₁, x) … 를 직접 계산합니다. 학습은 큰 병렬 말뭉치로, 인코더와 디코더를 **하나의 시스템으로 끝에서 끝까지(end-to-end)** 역전파해서 합니다.

seq2seq는 번역에만 쓰이는 게 아닙니다. 요약(긴 텍스트 → 짧은 텍스트), 대화(이전 발화 → 다음 발화), 구문 분석(문장 → 트리를 나열한 시퀀스), 코드 생성(자연어 → 파이썬 코드)도 모두 seq2seq로 풀 수 있습니다.

### 마지막 조각 — 병목 문제

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture04-rnnlm.pdf#page=58" target="_blank" rel="noopener"><img src="/assets/img/cs224n/04/p058.jpg" alt="RNN seq2seq의 병목: 원문 문장의 모든 정보가 인코딩 벡터 하나에 담겨야 한다 (원본 슬라이드 p.58)" loading="lazy"></a><figcaption>RNN seq2seq의 병목: 원문 문장의 모든 정보가 인코딩 벡터 하나에 담겨야 한다 · 출처: Stanford CS224N 4강 슬라이드 p.58 (Diyi Yang) · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture04-rnnlm.pdf#page=58" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
이 구조에는 어떤 문제가 있을까요? 그림의 주황색 상자를 보세요. 원문 문장에 대한 **모든 정보가 이 벡터 하나를 통과해야** 합니다. 원문이 다섯 단어든 쉰 단어든, 디코더가 받는 건 인코더의 마지막 은닉 상태 하나뿐입니다. 이것이 **병목(bottleneck) 문제**입니다. 1강에서 Manning이 LSTM 번역 그림에 "Bottleneck"이라고 적어 둔 바로 그 지점입니다.

## 9. 정리

> **핵심:** 언어 모델링, 즉 다음 단어 예측은 현대 NLP 대부분의 뿌리입니다. RNN은 임의 길이 입력을 처리하게 해 줬지만, 기울기 소실과 병목이라는 두 숙제를 남겼습니다.

- **n-gram**: 세어서 예측. 희소성 때문에 문맥을 길게 볼 수 없습니다.
- **고정 창 신경망**: 희소성은 풀었지만 창이 고정되어 있습니다.
- **RNN**: 같은 가중치를 반복 적용해 길이 제약을 풀었습니다. 교사 강요와 BPTT로 학습하고, 퍼플렉시티로 평가합니다.
- **기울기 소실**은 먼 과거를 배우지 못하게 하고, **기울기 폭발**은 클리핑으로 막습니다.
- **seq2seq**는 두 RNN으로 번역을 풀었지만, 원문 전체를 벡터 하나에 담는 병목이 남았습니다.

디코더가 매 단계 원문 전체를 **직접 들여다볼** 수 있다면 어떨까요? 벡터 하나에 욱여넣지 않고, 지금 필요한 원문 단어에 집중할 수 있다면? 그리고 그 방식이 순환 없이도 가능하다면? 5강에서 어텐션과 트랜스포머로 답합니다.

## 셀프 체크

답을 먼저 떠올려 보고 펼쳐 보세요.

<details class="qa"><summary><span class="qn">Q1</span>언어 모델을 정의하는 두 가지 관점은?</summary><div class="qa-a"><p>앞 단어들이 주어졌을 때 다음 단어의 확률 분포를 계산하는 시스템, 그리고 텍스트 한 덩어리에 확률을 매기는 시스템. 연쇄 법칙으로 둘은 같습니다.</p></div></details>

<details class="qa"><summary><span class="qn">Q2</span>n-gram의 두 가지 희소성 문제와 각각의 부분적 해법은?</summary><div class="qa-a"><p>다음 단어 조합이 없으면 확률 0 → 스무딩. 앞 문맥 자체가 없으면 계산 불가 → 백오프(더 짧은 문맥 사용).</p></div></details>

<details class="qa"><summary><span class="qn">Q3</span>고정 창 신경망 언어 모델에서 "입력 처리의 대칭성이 없다"는 말의 뜻은?</summary><div class="qa-a"><p>창의 각 위치 단어가 W의 서로 다른 부분과 곱해져, 같은 단어라도 위치에 따라 완전히 다르게 처리됩니다. RNN은 모든 단계에 같은 가중치를 써서 이 문제를 풉니다.</p></div></details>

<details class="qa"><summary><span class="qn">Q4</span>교사 강요(teacher forcing)란?</summary><div class="qa-a"><p>학습 때 다음 단계의 입력으로 모델의 예측이 아니라 말뭉치의 실제 단어를 넣는 방식입니다.</p></div></details>

<details class="qa"><summary><span class="qn">Q5</span>매 단계 정답에 1/50의 확률을 주는 모델의 퍼플렉시티는?</summary><div class="qa-a"><p>교차 엔트로피가 log 50이므로 퍼플렉시티는 exp(log 50) = 50입니다.</p></div></details>

<details class="qa"><summary><span class="qn">Q6</span>기울기 폭발과 소실 중 어느 쪽이 더 풀기 어렵고, 각각의 대표 해법은?</summary><div class="qa-a"><p>소실이 더 어렵습니다. 폭발은 기울기 클리핑으로 쉽게 막고, 소실은 LSTM 같은 별도 기억 구조나 어텐션·잔차 연결 같은 직접 통로로 완화합니다.</p></div></details>

<details class="qa"><summary><span class="qn">Q7</span>seq2seq가 "조건부 언어 모델"인 이유는?</summary><div class="qa-a"><p>디코더가 목표 문장의 다음 단어를 예측하는 언어 모델이면서, 그 예측이 원문 문장 x에 조건화되어 있기 때문입니다.</p></div></details>

## 참고문헌

1. Bengio et al. (2003), *A Neural Probabilistic Language Model*, JMLR.
2. Werbos (1988), *Generalization of backpropagation with application to a recurrent gas market model*, Neural Networks 1.
3. Pascanu, Mikolov & Bengio (2013), *On the difficulty of training recurrent neural networks*, ICML.
4. Hochreiter & Schmidhuber (1997), *Long Short-Term Memory*, Neural Computation.
5. Sutskever, Vinyals & Le (2014), *Sequence to Sequence Learning with Neural Networks*, NeurIPS.
6. Diyi Yang (2026). *CS224N: Natural Language Processing with Deep Learning*, Lecture 4: Language Models and Recurrent Neural Networks, Stanford University. <https://web.stanford.edu/class/cs224n/>

<p class="small muted">이 글은 공개된 강의 슬라이드를 바탕으로 공부하며 다시 쓴 비공식 노트입니다. 본문 그림은 원 슬라이드 페이지를 옮겨 왔고, 캡션에 슬라이드 쪽수와 원 그림의 출처를 적었습니다. 해설자가 덧붙인 예시는 본문에 그렇게 표시했습니다.</p>
