---
title: "사전 학습 — 입력의 일부를 가리고 맞히게 하면 언어를 배운다"
subtitle: "CS224N 7강 · 서브워드, 인코더·인코더-디코더·디코더 사전 학습, BERT·T5·GPT, 인컨텍스트 학습과 스케일링 법칙"
date: 2026-11-30 00:07:00 +0900
categories: [lectures, llm-training]
tags: [Pretraining, BPE, BERT, T5, GPT, In-context Learning, Scaling Laws, Chinchilla]
summary: "서브워드 토큰화(BPE)에서 출발해, 단어 임베딩만 미리 학습하던 시절에서 모델 전체를 사전 학습하는 시대로 넘어간 이유를 보고, 인코더(BERT의 마스크 언어 모델), 인코더-디코더(T5의 스팬 손상), 디코더(GPT) 세 가지 사전 학습 방식과 GPT-3의 인컨텍스트 학습, 스케일링 법칙과 Chinchilla, 그리고 사전 학습이 가르치는 것과 가르치지 말았으면 하는 것까지 따라갑니다."
series: "Stanford CS224N 딥러닝 자연어 처리"
lecture_no: 7
lecture_date: "2026-01-27 (화)"
part: "3부 · LLM 만들기와 길들이기"
deck: true
---

<aside class="source-box"><p class="source-h">이 글은</p><p>Stanford CS224N 7강을 공부하며 한국어로 정리한 비공식 노트입니다. 원본 슬라이드와 영상은 아래에 그대로 띄워 두었고, 이 글은 그 내용을 풀어 쓴 해설입니다. 본문 그림은 원본 슬라이드 페이지를 옮겨 온 것으로, 캡션에 쪽수와 출처를 적었습니다.</p><table><tr><th>강의</th><td>Stanford <a href="https://web.stanford.edu/class/cs224n/" rel="noopener">CS224N: Natural Language Processing with Deep Learning</a> (2026 겨울) · Diyi Yang</td></tr><tr><th>회차</th><td>7강 · Pretraining (Scaling, Systems, Data) · 2026-01-27 (화) · 4주차</td></tr><tr><th>원본 슬라이드</th><td><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture07-pretraining.pdf" rel="noopener">PDF 열기</a></td></tr><tr><th>강의 영상</th><td><a href="https://youtu.be/DGfCRXuNA2w" rel="noopener">YouTube에서 보기</a> · <span class="muted">2026 겨울 학기 영상은 수강생에게만 공개되어, 같은 주제를 다룬 공개 영상(2023 겨울 9강 · Pretraining)으로 대신합니다.</span></td></tr></table></aside>

<div class="tldr" markdown="1">
TL;DR

- 사전 학습의 세 원칙: **대규모의 다양한 데이터**를 처리할 수 있게, **레이블 없는 데이터**로(레이블이 있으면 규모를 키울 수 없으니), **계산량을 의식하며** 키운다.
- 고정 어휘 대신 **BPE 같은 서브워드**로 쪼개면 오타나 신조어도 처리할 수 있습니다.
- 2017년 무렵엔 단어 임베딩만 미리 학습했습니다. 지금은 **모델의 (거의) 모든 파라미터를 사전 학습**합니다. 방법은 하나, **입력의 일부를 가리고 복원하게** 하는 것입니다.
- 구조에 따라 사전 학습 방식이 다릅니다. **인코더**는 마스크 언어 모델(BERT, 15% 예측), **인코더-디코더**는 스팬 손상(T5), **디코더**는 그냥 언어 모델(GPT). **가장 큰 모델들은 모두 디코더**입니다.
- GPT-3(1,750억 파라미터)는 기울기 업데이트 없이 **문맥 안의 예시만으로 과제를 배우는** 인컨텍스트 학습을 보였습니다. 그런데 Chinchilla(**700억 파라미터, 1.4조 토큰**)가 훨씬 큰 모델들을 이기면서, GPT-3는 **파라미터에 비해 데이터가 부족했다**는 게 드러났습니다.
</div>

## 원본 슬라이드와 영상

Stanford가 공개한 2026 겨울 학기 원본 슬라이드입니다. 영상은 2026 학기 것이 공개되지 않아, 같은 주제를 다룬 2023 겨울 학기 9강(Pretraining)을 걸어 두었습니다. 슬라이드 내용과 상당 부분 겹칩니다.

<div class="orig-block"><div class="orig-pdf-wrap"><iframe class="orig-pdf" data-src="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture07-pretraining.pdf#view=FitH" title="CS224N 7강 원본 슬라이드"></iframe><button class="orig-load" type="button">원본 슬라이드 펼치기<small>PDF 3MB · Stanford 서버에서 불러옵니다</small></button></div><p class="orig-cap">원본 슬라이드 · Stanford CS224N · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture07-pretraining.pdf" rel="noopener">새 탭에서 열기</a></p></div>

<div class="orig-block"><div class="orig-video"><iframe src="https://www.youtube-nocookie.com/embed/DGfCRXuNA2w" loading="lazy" title="CS224N 2023 겨울 9강 · Pretraining" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen></iframe></div><p class="orig-cap">공개 강의 영상 · 2023 겨울 9강 · Pretraining · <a href="https://youtu.be/DGfCRXuNA2w" rel="noopener">YouTube에서 보기</a> (2026 겨울 강의와 내용·순서가 다를 수 있습니다)</p></div>

## 1. 사전 학습 혁명

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture07-pretraining.pdf#page=3" target="_blank" rel="noopener"><img src="/assets/img/cs224n/07/p003.jpg" alt="사전 학습 혁명: 여러 벤치마크가 사람 수준에 도달하는 속도가 빨라졌고, SQuAD에서는 사전 학습 언어 모델이 큰 폭의 향상을 만들었다 (원본 슬라이드 p.3)" loading="lazy"></a><figcaption>사전 학습 혁명: 여러 벤치마크가 사람 수준에 도달하는 속도가 빨라졌고, SQuAD에서는 사전 학습 언어 모델이 큰 폭의 향상을 만들었다 · 출처: Stanford CS224N 7강 슬라이드 p.3 (Diyi Yang) · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture07-pretraining.pdf#page=3" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
위 그래프는 여러 벤치마크에서 모델 성능이 사람 수준(빨간 선, 0)에 도달하기까지 걸린 시간을 보여 줍니다. MNIST는 20년 가까이 걸렸습니다. SQuAD, GLUE, SuperGLUE는 **몇 년, 심지어 1~2년** 만에 사람을 따라잡았습니다. 아래 그래프는 SQuAD 리더보드입니다. 2018년 말 BERT가 나오면서 점수가 **한 계단 뛰어오릅니다.** 슬라이드의 문장 그대로, 사전 학습은 NLP 시스템의 성능에 크고 실질적인 영향을 줬습니다.

사전 학습의 핵심 아이디어는 세 줄입니다.

- 모델이 **대규모의 다양한 데이터셋**을 처리할 수 있게 한다.
- **레이블이 있는 데이터는 쓰지 않는다.** 그렇지 않으면 규모를 키울 수 없다.
- **계산량을 의식하며** 키운다.

## 2. 서브워드 — 단어보다 작은 단위로 쪼개기

사전 학습 이야기 전에 짚을 것이 하나 있습니다. 지금까지 우리는 **고정된 어휘**를 가정했습니다. 훈련 세트에서 수만 개 단어를 모아 어휘를 만들고, 테스트 때 처음 보는 단어는 모두 UNK(unknown) 하나로 보냈습니다.

그러면 이런 일이 생깁니다. hat, learn 같은 흔한 단어는 괜찮습니다. 그런데 "taaaaasty"(변형), "laern"(오타), "Transformerify"(신조어)는 모두 **똑같은 UNK**가 됩니다. 의미가 전부 사라집니다.

현대의 해법은 **단어의 부분(서브워드) 어휘**를 학습하는 것입니다. 가장 대표적인 방법이 **바이트 쌍 인코딩(Byte-Pair Encoding, BPE)**입니다(Sennrich et al., 2016).

1. 글자와 "단어 끝" 기호만으로 어휘를 시작합니다.
2. 말뭉치에서 가장 자주 붙어 나오는 두 단위 "a, b"를 찾아 "ab"를 새 서브워드로 추가합니다.
3. 그 쌍을 새 서브워드로 바꾸고, 원하는 어휘 크기가 될 때까지 반복합니다.

숫자 예를 들어 보겠습니다(해설용 예시). 말뭉치에 "low"가 5번, "lower"가 2번, "newest"가 6번, "widest"가 3번 나온다고 합시다. 처음엔 글자뿐입니다. 가장 흔한 인접 쌍은 "e s"(newest 6 + widest 3 = 9번, "s t"와 동률)이니 "es"를 만듭니다. 다음은 "es t"(9번)로 "est", 그다음 "l o"(7번)로 "lo"… 이렇게 합치다 보면 흔한 조각이 어휘가 됩니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture07-pretraining.pdf#page=7" target="_blank" rel="noopener"><img src="/assets/img/cs224n/07/p007.jpg" alt="서브워드 모델: 흔한 단어는 통째로, 드문 단어는 조각으로 쪼개진다 (원본 슬라이드 p.7)" loading="lazy"></a><figcaption>서브워드 모델: 흔한 단어는 통째로, 드문 단어는 조각으로 쪼개진다 · 출처: Stanford CS224N 7강 슬라이드 p.7 (Diyi Yang) · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture07-pretraining.pdf#page=7" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
결과적으로 흔한 단어(hat, learn)는 그대로 어휘에 들어가고, 드문 단어는 조각으로 쪼개집니다. taaaaasty → taa## aaa## sty, laern → la## ern##, Transformerify → Transformer## ify. 쪼개는 방식이 직관적일 때도 있고 아닐 때도 있습니다. 최악의 경우 글자 수만큼 쪼개지지만, 적어도 UNK는 사라집니다. 원래 기계 번역에서 쓰이던 방법이고, 사전 학습 모델에서는 비슷한 방법(WordPiece 등)을 씁니다. 14강에서 토큰화를 훨씬 깊게 다룹니다.

## 3. 단어 임베딩에서 모델 전체로

2강에서 Firth의 말을 인용했습니다. "단어는 그 친구들을 보면 안다." 그런데 Firth는 1935년에 이런 말도 했습니다. **"단어의 완전한 의미는 언제나 문맥에 달려 있으며, 완전한 문맥과 떨어진 의미 연구는 진지하게 받아들일 수 없다."**

"I **record** the **record**." 두 record는 뜻이 다릅니다(녹음하다, 음반). 그런데 word2vec은 record에 **벡터 하나**만 줍니다.

### 2017년 무렵: 단어 임베딩만 사전 학습

- word2vec이나 GloVe 같은 **사전 학습된 단어 임베딩**(문맥 없음)으로 시작합니다.
- 그 위에 LSTM이나 트랜스포머를 얹고, **과제를 학습하면서** 문맥을 반영하는 법을 배웁니다.

문제가 둘 있습니다. 질의응답 같은 다운스트림 과제의 학습 데이터가 **언어의 모든 문맥적 측면을 가르칠 만큼 충분해야** 합니다. 그리고 신경망 파라미터의 **대부분이 무작위로 초기화**됩니다. "movie"는 어떤 문장에 나오든 같은 임베딩을 받습니다.

### 지금: 모델 전체를 사전 학습

- NLP 신경망의 **모든(또는 거의 모든) 파라미터**를 사전 학습으로 초기화합니다.
- 사전 학습은 **입력의 일부를 가리고, 그 부분을 복원하도록** 모델을 학습시킵니다.

이 방법은 세 가지를 만드는 데 놀랍도록 효과적이었습니다. 강력한 **언어 표현**, 강력한 NLP 모델을 위한 **파라미터 초기값**, 그리고 샘플링할 수 있는 **언어의 확률 분포**.

입력을 복원하면서 무엇을 배울까요? 4강에서 본 빈칸 채우기 예시들이 그대로 다시 나옵니다. "Stanford University is located in ___, California"(상식), "I put ___ fork down"(문법), "checking for traffic over ___ shoulder"(상호참조), "The movie was ___"(감성), 피보나치 수열(산술). 빈칸을 잘 채우려면 이 모든 걸 배워야 합니다.

### 사전 학습 / 파인튜닝 패러다임

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture07-pretraining.pdf#page=19" target="_blank" rel="noopener"><img src="/assets/img/cs224n/07/p019.jpg" alt="사전 학습/파인튜닝 패러다임: 많은 텍스트로 일반적인 것을 배우고, 적은 레이블로 과제에 적응한다 (원본 슬라이드 p.19)" loading="lazy"></a><figcaption>사전 학습/파인튜닝 패러다임: 많은 텍스트로 일반적인 것을 배우고, 적은 레이블로 과제에 적응한다 · 출처: Stanford CS224N 7강 슬라이드 p.19 (Diyi Yang) · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture07-pretraining.pdf#page=19" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
가장 단순한 사전 학습은 언어 모델링입니다(Dai & Le, 2015). 대량의 텍스트로 신경망을 언어 모델로 학습시키고, 파라미터를 저장합니다.

1. **사전 학습**(언어 모델링): 많은 텍스트로 **일반적인 것**을 배웁니다.
2. **파인튜닝**(여러분의 과제): 레이블이 많지 않아도 **과제에 적응**합니다.

사전 학습은 좋은 **파라미터 초기값** 역할을 합니다. 무작위에서 출발하는 대신, 이미 언어를 꽤 아는 상태에서 출발합니다.

### 데이터는 어디서 오나

| 모델 | 학습 데이터 |
|---|---|
| BERT | BookCorpus, 영어 위키피디아 |
| GPT-1 | BookCorpus |
| GPT-3 | CommonCrawl, WebText, 영어 위키피디아, 두 개의 도서 DB("Books 1", "Books 2") |
| GPT-3.5 이후 | **비공개** |

BookCorpus가 뭘까요? 인터넷에서 전자책을 긁어 모은 것으로, **논란이 많습니다.** 슬라이드는 공정 이용(fair use)과 저작권 문제를 짚는 기사들을 함께 보여 줍니다. 강의 끝에서 이 이야기가 다시 나옵니다.

## 4. 세 가지 구조, 세 가지 사전 학습

5강에서 본 세 구조가 각기 다른 사전 학습 방식과 쓰임새로 이어집니다.

| 구조 | 특징 | 질문 |
|---|---|---|
| **디코더** | 지금까지 본 언어 모델. 생성하기 좋지만 미래 단어를 조건으로 쓸 수 없음 | — |
| **인코더** | 양방향 문맥. 미래를 볼 수 있음 | 강한 표현을 만들려면 어떻게 학습하나? |
| **인코더-디코더** | 둘의 장점을 합친 것? | 가장 좋은 사전 학습 방법은? |

### 인코더: BERT와 마스크 언어 모델

인코더는 양방향 문맥을 봅니다. 그러면 언어 모델링을 할 수 없습니다. 다음 단어를 맞히라고 하면 그냥 보고 베끼면 되니까요.

아이디어는 이렇습니다. 입력 단어 중 일부를 특수 토큰 **[MASK]**로 바꾸고, 그 단어를 맞히게 합니다. "[M] to the [M]" → went, store. 가려진 단어에 대해서만 손실을 계산합니다. 이를 **마스크 언어 모델(Masked LM)**이라고 부릅니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture07-pretraining.pdf#page=27" target="_blank" rel="noopener"><img src="/assets/img/cs224n/07/p027.jpg" alt="BERT의 마스크 언어 모델: 토큰의 15%를 골라 80%는 [MASK]로, 10%는 무작위 토큰으로, 10%는 그대로 두고 모두 예측한다 (원본 슬라이드 p.27)" loading="lazy"></a><figcaption>BERT의 마스크 언어 모델: 토큰의 15%를 골라 80%는 [MASK]로, 10%는 무작위 토큰으로, 10%는 그대로 두고 모두 예측한다 · 출처: Stanford CS224N 7강 슬라이드 p.27 (Diyi Yang) · 원 그림: Devlin et al. (2018) · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture07-pretraining.pdf#page=27" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
**BERT**(Devlin et al., 2018)는 이 목표로 사전 학습한 트랜스포머 인코더를 공개했습니다. 세부는 이렇습니다.

- (서브)워드 토큰의 **무작위 15%**를 예측합니다.
  - 그중 **80%**는 [MASK]로 바꿉니다.
  - **10%**는 무작위 토큰으로 바꿉니다.
  - **10%**는 그대로 둡니다(그래도 예측합니다).

왜 이렇게 복잡할까요? [MASK]만 쓰면 모델이 "[MASK]가 있는 자리만 신경 쓰면 된다"고 게을러질 수 있습니다. 그런데 파인튜닝 때는 [MASK]가 **한 번도 나오지 않습니다.** 무작위 대체와 그대로 두기를 섞으면, 모델은 어느 단어가 바뀌었을지 모르니 **모든 단어에 대해 강한 표현**을 만들어야 합니다.

BERT는 두 텍스트 덩어리를 받아 둘째가 첫째의 **다음 문장인지** 맞히는 과제도 함께 학습했습니다. 다만 이후 연구는 이 "다음 문장 예측"이 **필요 없다**고 주장했습니다.

| | BERT-base | BERT-large |
|---|---|---|
| 층 | 12 | 24 |
| 은닉 차원 | 768 | 1024 |
| 어텐션 헤드 | 12 | 16 |
| 파라미터 | **1억 1천만** | **3억 4천만** |

학습 데이터는 BooksCorpus 8억 단어와 영어 위키피디아 25억 단어. **TPU 64개로 4일** 걸렸습니다. 사전 학습은 GPU 하나로는 비현실적이지만, **파인튜닝은 GPU 하나로도 충분합니다.** "한 번 사전 학습하고, 여러 번 파인튜닝한다."

BERT는 엄청나게 인기를 끌었고, 파인튜닝만으로 바꿔 쓰기 판별(QQP, MRPC), 자연어 추론(QNLI, RTE), 감성 분석(SST-2), 문법성 판단(CoLA), 의미 유사도(STS-B) 등 광범위한 과제에서 최고 성능을 갈아치웠습니다.

### BERT의 한계와 개선

결과가 그렇게 좋다면 모든 걸 인코더로 하면 되지 않을까요? **생성이 필요하면** 안 됩니다. BERT 같은 인코더는 한 단어씩 생성하는 자기회귀(autoregressive) 방식으로 자연스럽게 이어지지 않습니다. "Iroh goes [MASK] tasty tea"의 빈칸은 채울 수 있지만, 문장을 처음부터 써 내려가지는 못합니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture07-pretraining.pdf#page=32" target="_blank" rel="noopener"><img src="/assets/img/cs224n/07/p032.jpg" alt="BERT의 확장: RoBERTa는 더 오래 학습하고 다음 문장 예측을 뺐고, SpanBERT는 연속된 구간을 가린다 (원본 슬라이드 p.32)" loading="lazy"></a><figcaption>BERT의 확장: RoBERTa는 더 오래 학습하고 다음 문장 예측을 뺐고, SpanBERT는 연속된 구간을 가린다 · 출처: Stanford CS224N 7강 슬라이드 p.32 (Diyi Yang) · 원 그림: Liu et al. (2019); Joshi et al. (2020) · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture07-pretraining.pdf#page=32" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
BERT 변형도 많습니다. 일반적으로 받아들여진 개선은 두 가지입니다.

- **RoBERTa**: 주로 **BERT를 더 오래 학습**하고 다음 문장 예측을 뺐습니다.
- **SpanBERT**: 단어를 흩어서 가리는 대신 **연속된 구간(span)**을 가립니다. "irr## esi## sti## bly"에서 한 조각만 가리면 나머지 조각으로 쉽게 맞히지만, 통째로 가리면 더 어렵고 더 쓸모 있는 과제가 됩니다.

RoBERTa 논문의 교훈은 슬라이드에 한 줄로 적혀 있습니다. **트랜스포머 인코더 구조는 그대로 두고 계산과 데이터만 늘려도 사전 학습이 좋아진다.** 이 교훈은 이 강의의 마지막 절, 스케일링 법칙으로 이어집니다.

### 인코더-디코더: T5와 스팬 손상

인코더-디코더는 어떻게 사전 학습할까요? 언어 모델링처럼 하되, 입력의 앞부분(접두사)은 인코더에 주고 예측하지 않는 방법이 있습니다. 인코더는 양방향 문맥의 이득을 보고, 디코더는 언어 모델링으로 전체 모델을 학습시킵니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture07-pretraining.pdf#page=36" target="_blank" rel="noopener"><img src="/assets/img/cs224n/07/p036.jpg" alt="T5의 스팬 손상: 길이가 다른 구간을 고유한 자리 표시자로 바꾸고, 지워진 구간을 디코딩한다 (원본 슬라이드 p.36)" loading="lazy"></a><figcaption>T5의 스팬 손상: 길이가 다른 구간을 고유한 자리 표시자로 바꾸고, 지워진 구간을 디코딩한다 · 출처: Stanford CS224N 7강 슬라이드 p.36 (Diyi Yang) · 원 그림: Raffel et al. (2018) · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture07-pretraining.pdf#page=36" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
그런데 Raffel 등(2018)이 찾은 가장 좋은 방법은 **스팬 손상(span corruption)**이었습니다. 그들의 모델이 **T5**입니다. "Thank you **for inviting** me to your party **last** week."에서 "for inviting"과 "last"를 지우고 각각 &lt;X&gt;, &lt;Y&gt;로 바꿉니다. 인코더에는 "Thank you &lt;X&gt; me to your party &lt;Y&gt; week."가 들어가고, 디코더는 "&lt;X&gt; for inviting &lt;Y&gt; last &lt;Z&gt;"를 생성합니다. 텍스트 전처리만으로 구현되고, 디코더 쪽에서는 여전히 언어 모델링처럼 보입니다.

Raffel 등은 자기 과제들에서 **인코더-디코더가 디코더보다**, **스팬 손상(잡음 제거)이 언어 모델링보다** 낫다는 걸 발견했습니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture07-pretraining.pdf#page=38" target="_blank" rel="noopener"><img src="/assets/img/cs224n/07/p038.jpg" alt="T5는 파인튜닝하면 파라미터에 저장된 지식만으로 다양한 질문에 답한다. 모델이 클수록 잘한다 (원본 슬라이드 p.38)" loading="lazy"></a><figcaption>T5는 파인튜닝하면 파라미터에 저장된 지식만으로 다양한 질문에 답한다. 모델이 클수록 잘한다 · 출처: Stanford CS224N 7강 슬라이드 p.38 (Diyi Yang) · 원 그림: Raffel et al. (2018) · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture07-pretraining.pdf#page=38" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
T5의 매혹적인 성질이 하나 있습니다. 파인튜닝하면 **외부 문서 없이 파라미터에 저장된 지식만으로** 넓은 범위의 질문에 답합니다. Natural Questions, WebQuestions, TriviaQA의 오픈 도메인 버전에서 2억 2천만 → 7억 7천만 → 30억 → 110억 파라미터로 커질수록 점수가 꾸준히 오릅니다. 모델이 일종의 지식 저장소가 된 셈입니다. 10강의 RAG는 이 "파라미터 속 지식"의 한계에서 출발합니다.

### 디코더: GPT

디코더 사전 학습은 이미 본 것입니다. 언어 모델로 학습합니다. 그런데 표의 디코더 칸에 한 줄이 추가됐습니다. **"가장 큰 사전 학습 모델은 모두 디코더다."**

디코더를 쓰는 방법은 두 가지입니다.

1. **분류기로**: 마지막 단어의 은닉 상태 위에 선형 분류기를 얹어 파인튜닝합니다. 이 선형 층은 사전 학습되지 않았으니 처음부터 배워야 합니다.
2. **생성기로**: 언어 모델 그대로 파인튜닝합니다. 출력이 사전 학습 때와 같은 어휘의 시퀀스인 대화(문맥 = 대화 이력), 요약(문맥 = 문서) 같은 과제에 잘 맞습니다. 이때는 출력 층까지 사전 학습된 상태입니다.

**GPT**(Radford et al., 2018)는 디코더 사전 학습의 첫 큰 성공이었습니다. 12층, 1억 1,700만 파라미터, 768차원 은닉 상태, 3072차원 피드포워드, BPE 4만 번 병합, 7,000권 넘는 책으로 이루어진 BooksCorpus로 학습했습니다. 책을 고른 이유는 긴 연속 텍스트에서 **먼 거리 의존**을 배우기 위해서였습니다. 재미있게도 원 논문에는 "GPT"라는 약어가 한 번도 나오지 않습니다. "Generative PreTraining"인지 "Generative Pretrained Transformer"인지 지금도 해석이 갈립니다.

자연어 추론처럼 문장 쌍을 다루는 과제는 입력을 이렇게 형식화했습니다.

[START] The man is in the doorway [DELIM] The person is near the door [EXTRACT]

[EXTRACT] 토큰의 표현에 선형 분류기를 얹어 "함의(entailment)"를 예측합니다. 이어서 15억 파라미터로 키우고 더 많은 데이터로 학습한 **GPT-2**는 꽤 그럴듯한 글을 써 내 화제가 됐습니다.

## 5. GPT-3와 인컨텍스트 학습

지금까지 사전 학습 모델과 상호작용하는 방법은 두 가지였습니다. (프롬프트를 주고) 분포에서 **샘플링**하거나, 과제에 **파인튜닝**하거나.

그런데 아주 큰 언어 모델은 세 번째 방법을 보였습니다. **기울기 업데이트 없이, 문맥 안에 넣어 준 예시만으로 일종의 학습을 하는 것.** GPT-3가 대표적인 예입니다. 가장 큰 T5가 110억 파라미터였는데, GPT-3는 **1,750억 파라미터**입니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture07-pretraining.pdf#page=47" target="_blank" rel="noopener"><img src="/assets/img/cs224n/07/p047.jpg" alt="인컨텍스트 학습: 문맥 안의 예시가 과제를 지정하고, 모델은 그 과제를 수행하는 것처럼 생성한다 (원본 슬라이드 p.47)" loading="lazy"></a><figcaption>인컨텍스트 학습: 문맥 안의 예시가 과제를 지정하고, 모델은 그 과제를 수행하는 것처럼 생성한다 · 출처: Stanford CS224N 7강 슬라이드 p.47 (Diyi Yang) · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture07-pretraining.pdf#page=47" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
트랜스포머 디코더 하나의 문맥에 이렇게 넣습니다.

```
thanks -> merci
hello -> bonjour
mint -> menthe
otter ->
```

그러면 모델이 "loutre"(프랑스어로 수달)를 생성합니다. 아무도 "영어를 프랑스어로 번역하라"고 하지 않았고, 가중치도 바뀌지 않았습니다. **문맥 속 예시가 과제를 지정**했고, 조건부 분포가 그 과제를 어느 정도 흉내 낸 겁니다. 이를 **인컨텍스트 학습(in-context learning)**이라고 부릅니다. 9강에서 프롬프팅으로 이어집니다.

## 6. 왜 키우나 — 스케일링 법칙

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture07-pretraining.pdf#page=49" target="_blank" rel="noopener"><img src="/assets/img/cs224n/07/p049.jpg" alt="스케일링 법칙: 계산, 데이터, 파라미터를 늘리면 손실이 예측 가능하게 줄어든다 (원본 슬라이드 p.49)" loading="lazy"></a><figcaption>스케일링 법칙: 계산, 데이터, 파라미터를 늘리면 손실이 예측 가능하게 줄어든다 · 출처: Stanford CS224N 7강 슬라이드 p.49 (Diyi Yang) · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture07-pretraining.pdf#page=49" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
왜 이렇게까지 모델을 키울까요? 경험적 관찰 때문입니다. **모델을 키우면 퍼플렉시티가 믿을 만하게 좋아집니다.** 계산량, 데이터셋 크기, 파라미터 수를 로그 축에 놓고 테스트 손실을 그리면 거의 **직선**이 나옵니다. 하나를 열 배 늘리면 손실이 일정 비율로 줄어든다는 뜻입니다.

이 예측 가능성은 쓸모가 큽니다. 모델 크기와 데이터의 트레이드오프를 정하는 데 쓰고, 층 수나 LSTM 대 트랜스포머 같은 **구조 결정을 작은 규모에서 미리** 내리는 데도 씁니다. 슬라이드의 그래프에서는 파라미터가 늘수록 트랜스포머가 LSTM보다 손실이 더 빨리 떨어집니다.

### 계산을 가장 잘 쓰는 법 — Chinchilla

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture07-pretraining.pdf#page=52" target="_blank" rel="noopener"><img src="/assets/img/cs224n/07/p052.jpg" alt="Chinchilla(700억 파라미터, 1.4조 토큰)가 훨씬 큰 모델들을 이겼다 (원본 슬라이드 p.52)" loading="lazy"></a><figcaption>Chinchilla(700억 파라미터, 1.4조 토큰)가 훨씬 큰 모델들을 이겼다 · 출처: Stanford CS224N 7강 슬라이드 p.52 (Diyi Yang) · 원 그림: Hoffmann et al. (2022) · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture07-pretraining.pdf#page=52" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
GPT-3는 1,750억 파라미터를 3,000억 토큰으로 학습했습니다. 큰 트랜스포머의 학습 비용은 대략 **파라미터 수 × 토큰 수**에 비례합니다. 그렇다면 OpenAI는 같은 계산으로 가장 좋은 모델을 얻는 파라미터와 토큰의 비율을 맞췄을까요? 슬라이드의 답은 짧습니다. **아니요.**

표를 보면 당시 큰 모델들(LaMDA 1,370억, GPT-3 1,750억, Jurassic 1,780억, Gopher 2,800억, MT-NLG 5,300억)은 모두 **1,680억~3,000억 토큰**으로 학습했습니다. 그런데 **Chinchilla는 700억 파라미터를 1.4조 토큰**으로 학습했고, 이 훨씬 작은 모델이 **훨씬 큰 다른 모델들보다 나았습니다.** 같은 계산이라면 모델을 키우는 것만큼 **데이터도 늘려야** 한다는 것입니다.

계산해 보면 실감이 납니다(해설용 추산). 비용을 파라미터 × 토큰으로 어림하면 GPT-3는 175B × 300B ≈ 5.3×10²², Chinchilla는 70B × 1.4T ≈ 9.8×10²²로 계산량은 두 배가 안 되는데, 파라미터는 2.5배 작습니다. 추론할 때는 작은 모델이 훨씬 싸니, 이 차이는 서비스 비용에서 더 크게 벌어집니다.

## 7. 사전 학습은 무엇을 가르치나

사전 학습 모델이 언어의 통계적 성질에 대해 아주 다양한 것을 배운다는 증거가 쌓이고 있습니다. 앞의 빈칸 예시로 돌아가면, 상식, 문법, 상호참조, 어휘 의미, 감성, 약간의 추론까지. 다만 슬라이드는 단서를 답니다. 피보나치 수열은 **"기초 산술은 좀 하지만 피보나치 수열 자체를 배우지는 않는다."**

그리고 배우지 말았으면 하는 것도 배웁니다.

- **편향**: 인종차별, 성차별, 온갖 나쁜 편향을 배우고 **증폭**할 수 있습니다.
- **저작권 자료 암기**: 때로는 저작권이 있는 글을 외워서 그대로 내놓습니다. 슬라이드는 관련 소송 기사들을 보여 줍니다.
- **학습 데이터 유출**: **멤버십 추론(membership inference)**으로 학습 데이터 일부를 복원할 수 있습니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture07-pretraining.pdf#page=56" target="_blank" rel="noopener"><img src="/assets/img/cs224n/07/p056.jpg" alt="멤버십 추론: 프롬프트로 학습 데이터 속 개인 정보를 끌어낼 수 있다 (원본 슬라이드 p.56)" loading="lazy"></a><figcaption>멤버십 추론: 프롬프트로 학습 데이터 속 개인 정보를 끌어낼 수 있다 · 출처: Stanford CS224N 7강 슬라이드 p.56 (Diyi Yang) · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture07-pretraining.pdf#page=56" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
그림은 GPT-2에 특정 접두사를 넣자 학습 데이터에 있던 실제 이름, 주소, 이메일 같은 정보가 그대로 나오는 사례입니다. 웹에서 긁어 온 학습 데이터에는 반쯤 사적인 정보도 섞여 있습니다. 16강(사회적 영향)에서 이 문제를 더 넓게 다룹니다.

## 8. 정리

> **핵심:** 사전 학습은 "입력의 일부를 가리고 복원하게 하라"는 단순한 목표를 **레이블 없는 거대한 데이터**에 적용한 것입니다. 무엇을 가리느냐가 구조마다 다를 뿐입니다.

- **서브워드(BPE)**로 UNK 문제를 풀었습니다.
- **인코더**(BERT): 15%를 가리고 맞힙니다. 표현은 강하지만 생성에는 맞지 않습니다.
- **인코더-디코더**(T5): 구간을 지우고 디코더가 복원합니다. 파라미터 속 지식으로 질문에 답합니다.
- **디코더**(GPT): 그냥 다음 단어 예측. 가장 큰 모델들은 모두 디코더이고, 충분히 크면 **인컨텍스트 학습**이 나타납니다.
- **스케일링 법칙**은 성능을 예측 가능하게 만들었고, **Chinchilla**는 데이터를 파라미터만큼 키워야 한다는 걸 보였습니다.

그런데 이렇게 사전 학습한 모델에게 "에세이를 써 줘"라고 하면 어떻게 될까요? 다음 단어 예측만 배운 모델은 지시를 따르는 법을 모릅니다. 에세이 대신 비슷한 질문 목록을 이어 쓸지도 모릅니다. 사전 학습 모델을 쓸모 있는 조수로 만드는 일, 8강의 사후 학습입니다.

## 셀프 체크

답을 먼저 떠올려 보고 펼쳐 보세요.

<details class="qa"><summary><span class="qn">Q1</span>BPE는 어떻게 어휘를 만드나요? 고정 어휘에 비해 무엇이 나은가요?</summary><div class="qa-a"><p>글자에서 시작해 가장 자주 붙어 나오는 쌍을 하나의 서브워드로 합치기를 원하는 어휘 크기까지 반복합니다. 오타·변형·신조어가 UNK 하나로 뭉개지지 않고 조각으로 표현됩니다.</p></div></details>

<details class="qa"><summary><span class="qn">Q2</span>2017년 방식(단어 임베딩만 사전 학습)의 두 가지 문제는?</summary><div class="qa-a"><p>다운스트림 과제 데이터가 언어의 모든 문맥적 측면을 가르칠 만큼 충분해야 하고, 네트워크 파라미터 대부분이 무작위로 초기화됩니다. 또 같은 단어는 문맥과 상관없이 같은 임베딩을 받습니다.</p></div></details>

<details class="qa"><summary><span class="qn">Q3</span>BERT가 가릴 토큰의 10%를 그대로 두고도 예측하게 하는 이유는?</summary><div class="qa-a"><p>파인튜닝 때는 [MASK]가 나오지 않으므로, 모델이 [MASK] 자리만 신경 쓰지 않고 모든 단어에 대해 강한 표현을 만들도록 하기 위해서입니다.</p></div></details>

<details class="qa"><summary><span class="qn">Q4</span>T5의 스팬 손상은 어떻게 작동하나요?</summary><div class="qa-a"><p>입력에서 길이가 다른 구간들을 지우고 고유한 자리 표시자로 바꾼 뒤, 디코더가 자리 표시자와 지워진 구간을 차례로 생성하게 합니다.</p></div></details>

<details class="qa"><summary><span class="qn">Q5</span>인컨텍스트 학습이란? 파인튜닝과 무엇이 다른가요?</summary><div class="qa-a"><p>문맥 안에 넣어 준 예시만으로 모델이 과제를 파악해 수행하는 것입니다. 파인튜닝과 달리 기울기 업데이트가 없어 가중치가 바뀌지 않습니다.</p></div></details>

<details class="qa"><summary><span class="qn">Q6</span>Chinchilla가 보인 것은?</summary><div class="qa-a"><p>당시 큰 모델들은 파라미터에 비해 데이터가 부족했습니다. 700억 파라미터를 1.4조 토큰으로 학습한 Chinchilla가 1,750억~5,300억 파라미터 모델들을 이겼습니다. 같은 계산이면 데이터도 모델 크기만큼 늘려야 합니다.</p></div></details>

## 참고문헌

1. Sennrich, Haddow & Birch (2016), *Neural Machine Translation of Rare Words with Subword Units*, ACL.
2. Dai & Le (2015), *Semi-supervised Sequence Learning*, NeurIPS.
3. Devlin et al. (2018), *BERT: Pre-training of Deep Bidirectional Transformers for Language Understanding*, NAACL 2019.
4. Liu et al. (2019), *RoBERTa: A Robustly Optimized BERT Pretraining Approach*; Joshi et al. (2020), *SpanBERT*, TACL.
5. Raffel et al. (2020), *Exploring the Limits of Transfer Learning with a Unified Text-to-Text Transformer* (T5), JMLR.
6. Radford et al. (2018), *Improving Language Understanding by Generative Pre-Training*; Brown et al. (2020), *Language Models are Few-Shot Learners*, NeurIPS.
7. Kaplan et al. (2020), *Scaling Laws for Neural Language Models*; Hoffmann et al. (2022), *Training Compute-Optimal Large Language Models*.
8. Diyi Yang (2026). *CS224N: Natural Language Processing with Deep Learning*, Lecture 7: Pretraining, Stanford University. <https://web.stanford.edu/class/cs224n/>

<p class="small muted">이 글은 공개된 강의 슬라이드를 바탕으로 공부하며 다시 쓴 비공식 노트입니다. 본문 그림은 원 슬라이드 페이지를 옮겨 왔고, 캡션에 슬라이드 쪽수와 원 그림의 출처를 적었습니다. 해설자가 덧붙인 예시는 본문에 그렇게 표시했습니다.</p>
