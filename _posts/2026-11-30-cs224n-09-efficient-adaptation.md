---
title: "효율적 적응 — 거대한 모델을 조금만 건드려서 내 과제에 맞추기"
subtitle: "CS224N 9강 · 제로샷·퓨샷 프롬프팅, 생각의 사슬, 가지치기와 복권 가설, LoRA, 프롬프트 튜닝, 어댑터"
date: 2026-11-30 00:09:00 +0900
categories: [lectures, llm-training]
tags: [Prompting, Chain-of-Thought, PEFT, LoRA, QLoRA, Prompt Tuning, Adapters, Lottery Ticket]
summary: "GPT, GPT-2, GPT-3로 커지며 나타난 제로샷·퓨샷 학습과 생각의 사슬 프롬프팅, 그리고 프롬프팅의 한계에서 출발해, 파라미터 일부만 학습하는 PEFT를 파라미터(가지치기, LoRA), 입력(프리픽스·프롬프트 튜닝), 함수(어댑터)의 세 관점으로 정리합니다."
series: "Stanford CS224N 딥러닝 자연어 처리"
lecture_no: 9
lecture_date: "2026-02-03 (화)"
part: "3부 · LLM 만들기와 길들이기"
deck: true
---

<aside class="source-box"><p class="source-h">이 글은</p><p>Stanford CS224N 9강을 공부하며 한국어로 정리한 비공식 노트입니다. 원본 슬라이드와 영상은 아래에 그대로 띄워 두었고, 이 글은 그 내용을 풀어 쓴 해설입니다. 본문 그림은 원본 슬라이드 페이지를 옮겨 온 것으로, 캡션에 쪽수와 출처를 적었습니다.</p><table><tr><th>강의</th><td>Stanford <a href="https://web.stanford.edu/class/cs224n/" rel="noopener">CS224N: Natural Language Processing with Deep Learning</a> (2026 겨울) · Diyi Yang</td></tr><tr><th>회차</th><td>9강 · Efficient Adaptation (Prompting + PEFT) · 2026-02-03 (화) · 5주차</td></tr><tr><th>원본 슬라이드</th><td><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture09-peft.pdf" rel="noopener">PDF 열기</a></td></tr><tr><th>강의 영상</th><td><a href="https://youtu.be/UVX7SYGCKkA" rel="noopener">YouTube에서 보기</a> · <span class="muted">2026 겨울 학기 영상은 수강생에게만 공개되어, 같은 주제를 다룬 공개 영상(2024 봄 12강 · Efficient Training (Shikhar Murty))으로 대신합니다.</span></td></tr></table></aside>

<div class="tldr" markdown="1">
TL;DR

- 모델이 커지면서 **새 능력이 나타났습니다.** GPT-2는 예시 없이 과제를 푸는 **제로샷**, GPT-3는 문맥 속 예시로 배우는 **퓨샷(인컨텍스트) 학습**. 퓨샷 학습은 **규모가 키운 창발적 성질**입니다.
- 여러 단계 추론이 필요한 문제는 **생각의 사슬(CoT)** 프롬프팅으로 풉니다. 예시 없이 **"Let's think step by step"** 한 줄만 붙여도 크게 오릅니다.
- 하지만 프롬프팅은 매번 프롬프트를 처리해야 하고, 파인튜닝보다 대체로 못하며, **문구와 예시 순서에 민감**하고, **무작위 레이블로도** 통할 만큼 무엇을 배우는지 불분명합니다.
- 그래서 **PEFT**(매개변수 효율적 파인튜닝)로 파라미터의 일부만 학습합니다. 큰 모델은 파라미터가 넘쳐서, 일부만 바꿔도 전체 파인튜닝과 비슷한 성능이 나옵니다.
- 세 관점: **파라미터**(가지치기, **LoRA**: 가중치 변화를 저랭크 행렬 BA로), **입력**(프리픽스 튜닝, 프롬프트 튜닝: 학습되는 가상 토큰), **함수**(어댑터: 층 사이에 작은 병목 신경망). LoRA는 **랭크 1로도** RL에서 전체 파인튜닝과 맞먹었습니다.
</div>

## 원본 슬라이드와 영상

Stanford가 공개한 2026 겨울 학기 원본 슬라이드입니다. 영상은 2026 학기 것이 공개되지 않아, 효율적 학습을 다룬 2024 봄 학기 12강(Shikhar Murty)을 걸어 두었습니다. 다루는 범위가 다르니 참고용으로 보세요.

<div class="orig-block"><div class="orig-pdf-wrap"><iframe class="orig-pdf" data-src="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture09-peft.pdf#view=FitH" title="CS224N 9강 원본 슬라이드"></iframe><button class="orig-load" type="button">원본 슬라이드 펼치기<small>PDF 5MB · Stanford 서버에서 불러옵니다</small></button></div><p class="orig-cap">원본 슬라이드 · Stanford CS224N · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture09-peft.pdf" rel="noopener">새 탭에서 열기</a></p></div>

<div class="orig-block"><div class="orig-video"><iframe src="https://www.youtube-nocookie.com/embed/UVX7SYGCKkA" loading="lazy" title="CS224N 2024 봄 12강 · Efficient Training (Shikhar Murty)" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen></iframe></div><p class="orig-cap">공개 강의 영상 · 2024 봄 12강 · Efficient Training (Shikhar Murty) · <a href="https://youtu.be/UVX7SYGCKkA" rel="noopener">YouTube에서 보기</a> (2026 겨울 강의와 내용·순서가 다를 수 있습니다)</p></div>

강의 앞부분 12쪽은 8강의 DPO, GRPO, 선호 데이터의 출처를 마무리합니다. 그 내용은 [8강 노트](/lectures/llm-training/2026/11/30/cs224n-08-post-training.html)에 정리했습니다.

## 1. 규모가 만든 능력 — 제로샷과 퓨샷

GPT 계열이 커지는 과정을 다시 봅니다.

| 모델 | 파라미터 | 데이터 | 새로 보인 것 |
|---|---|---|---|
| GPT (2018) | 1억 1,700만 | BooksCorpus 4.6GB | 언어 모델 사전 학습이 다운스트림 과제에 효과적 |
| GPT-2 (2019) | **15억** | WebText **40GB** (추천 3개 이상 받은 Reddit 링크) | **제로샷 학습** |
| GPT-3 (2020) | **1,750억** | **600GB 이상** | **퓨샷(인컨텍스트) 학습** |

GPT-2의 WebText가 재밌습니다. Reddit에서 **추천을 3개 이상 받은 링크**만 긁었습니다. 사람이 괜찮다고 본 글이라는 대충의 품질 대리 지표입니다.

### 제로샷 — 과제를 시퀀스 예측 문제로 바꾸기

GPT-2의 핵심 창발 능력은 **제로샷 학습**입니다. 예시도, 기울기 업데이트도 없이 여러 과제를 풉니다. 요령은 과제를 **올바른 시퀀스 예측 문제로 지정**하는 것입니다.

- **질의응답**: "Passage: Tom Brady… Q: Where was Tom Brady born? A:"까지 넣고 이어 쓰게 합니다.
- **위노그라드 스키마**: "The cat couldn't fit into the hat because **it** was too big." it은 고양이일까 모자일까? "…because the cat was too big"과 "…because the hat was too big"의 **확률을 비교**하면 됩니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture09-peft.pdf#page=16" target="_blank" rel="noopener"><img src="/assets/img/cs224n/09/p016.jpg" alt="GPT-2의 제로샷 요약: 기사 뒤에 &quot;TL;DR:&quot;을 붙이면 요약을 이어 쓴다 (원본 슬라이드 p.16)" loading="lazy"></a><figcaption>GPT-2의 제로샷 요약: 기사 뒤에 "TL;DR:"을 붙이면 요약을 이어 쓴다 · 출처: Stanford CS224N 9강 슬라이드 p.16 (Diyi Yang) · 원 그림: Radford et al. (2019) · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture09-peft.pdf#page=16" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
과제를 어떻게 지정하느냐에 창의력을 발휘하면 재미있는 일이 생깁니다. 뉴스 기사 뒤에 **"TL;DR:"**("너무 길어서 안 읽음", 인터넷에서 요약 앞에 붙이는 말)을 붙이면 GPT-2가 요약을 씁니다. 28만 7천 개 예시로 지도 학습한 2018년 최고 모델에는 못 미치지만, 요약을 한 번도 따로 배우지 않았다는 걸 생각하면 놀랍습니다. 이것이 "프롬프팅"의 시작입니다.

### 퓨샷 — 예시를 앞에 붙이기

GPT-3는 한 걸음 더 갑니다. 과제의 **예시를 몇 개 앞에 붙이기만** 하면 과제를 수행합니다. 7강의 "thanks → merci" 예가 그것입니다. 기울기 업데이트가 없다는 걸 강조해 **인컨텍스트 학습**이라고도 부릅니다. 예시 없이 지시만 주면 제로샷, 하나 주면 원샷, 여러 개 주면 퓨샷입니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture09-peft.pdf#page=22" target="_blank" rel="noopener"><img src="/assets/img/cs224n/09/p022.jpg" alt="퓨샷 학습은 모델 규모의 창발적 성질이다: 단어 철자 맞추기 과제(100-shot) (원본 슬라이드 p.22)" loading="lazy"></a><figcaption>퓨샷 학습은 모델 규모의 창발적 성질이다: 단어 철자 맞추기 과제(100-shot) · 출처: Stanford CS224N 9강 슬라이드 p.22 (Diyi Yang) · 원 그림: Brown et al. (2020) · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture09-peft.pdf#page=22" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
이 능력은 **규모에서 나타납니다.** 글자를 뒤섞은 단어를 원래대로 되돌리는 합성 과제에서, 1억~10억 파라미터 모델은 거의 못 합니다. 그런데 130억을 넘어 1,750억으로 가면 정확도가 가파르게 오릅니다. 특히 "a.p!p/l!e → apple" 같은 **무작위 문자 삽입**은 67억에서 약 11%였다가 1,750억에서 약 **67%**로 뜁니다. 반면 "elppa → apple" 같은 **거꾸로 쓴 단어**는 가장 큰 모델에서도 거의 0%입니다. 모든 능력이 규모와 함께 오는 건 아닙니다. 14강(토큰화)을 보면 왜 거꾸로 쓰기가 유독 어려운지 짐작이 갑니다.

## 2. 프롬프팅 — 그리고 생각의 사슬

전통적인 파인튜닝은 예시마다 기울기를 계산해 가중치를 바꿉니다. 제로샷·퓨샷 프롬프팅은 가중치를 그대로 두고 **입력만** 바꿉니다.

그런데 프롬프팅만으로는 너무 어려운 과제가 있습니다. 특히 **여러 단계의 추론**이 필요한 과제입니다(사람에게도 어렵습니다).

19583 + 29534 = 49117
98394 + 49384 = 147778
29382 + 12347 = 41729
93847 + 39299 = ?

예시를 아무리 보여 줘도 모델은 다섯 자리 덧셈을 한 번에 맞히기 어렵습니다. 해법은? **프롬프트를 바꾸는 것**입니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture09-peft.pdf#page=25" target="_blank" rel="noopener"><img src="/assets/img/cs224n/09/p025.jpg" alt="생각의 사슬 프롬프팅: 예시에 답만이 아니라 풀이 과정을 넣으면 모델도 풀이를 쓰고 정답을 낸다 (원본 슬라이드 p.25)" loading="lazy"></a><figcaption>생각의 사슬 프롬프팅: 예시에 답만이 아니라 풀이 과정을 넣으면 모델도 풀이를 쓰고 정답을 낸다 · 출처: Stanford CS224N 9강 슬라이드 p.25 (Diyi Yang) · 원 그림: Wei et al. (2022) · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture09-peft.pdf#page=25" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
**생각의 사슬(Chain-of-Thought, CoT)** 프롬프팅(Wei et al., 2022)은 예시에 답만 쓰지 않고 **풀이 과정**을 함께 씁니다. "Roger는 테니스공 5개를 갖고 있다. 공 3개가 든 캔을 2개 더 샀다. 이제 몇 개인가? A: Roger는 처음에 5개. 3개짜리 2캔은 6개. 5 + 6 = 11. 답은 11." 그러면 모델도 새 문제에서 풀이를 먼저 쓰고 답을 냅니다. 중학교 수학 문장제(GSM8K)에서 CoT의 이득은 모델이 충분히 클 때만 나타납니다. CoT 역시 **규모의 창발적 성질**입니다.

### 예시 없이도 — "차근차근 생각해 보자"

그렇다면 풀이 예시가 꼭 필요할까요? **그냥 모델에게 차근차근 생각하라고** 하면 안 될까요?

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture09-peft.pdf#page=28" target="_blank" rel="noopener"><img src="/assets/img/cs224n/09/p028.jpg" alt="제로샷 생각의 사슬: 답 앞에 &quot;Let's think step by step.&quot;만 붙인다 (원본 슬라이드 p.28)" loading="lazy"></a><figcaption>제로샷 생각의 사슬: 답 앞에 "Let's think step by step."만 붙인다 · 출처: Stanford CS224N 9강 슬라이드 p.28 (Diyi Yang) · 원 그림: Kojima et al. (2022) · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture09-peft.pdf#page=28" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
**제로샷 CoT**(Kojima et al., 2022)는 답 칸 앞에 한 문장만 붙입니다. **"A: Let's think step by step."** "저글러가 공 16개를 저글링한다. 절반은 골프공이고, 골프공의 절반은 파란색이다. 파란 골프공은 몇 개?" 그러면 모델이 "공은 모두 16개. 절반이 골프공이니 8개. 골프공의 절반이 파란색이니 4개"라고 풀어 갑니다. 결과는 일반 제로샷을 **크게 앞섭니다.** 다만 손으로 쓴 풀이 예시를 넣는 수동 CoT가 여전히 더 낫습니다. 나중에는 **언어 모델이 직접 설계한** 프롬프트("Let's work this out in a step by step way to be sure we have the right answer.")가 사람이 만든 문구보다 나은 결과를 내기도 했습니다(Zhou et al., 2022). 12강(추론)에서 이 흐름을 깊게 따라갑니다.

### 프롬프트 엔지니어링이라는 새 흑마술

프롬프팅은 민감하고 일관성이 없습니다. 분류나 객관식 과제에서 예시의 레이블을 **무작위로 바꿔도** 성능이 크게 떨어지지 않는다는 연구(Min et al., 2022)가 있고, 같은 질문을 조금만 바꿔도 출력이 흔들립니다(Moore et al., 2024). 슬라이드는 이 "새로운 흑마술"의 사례를 모읍니다. Google 코드 헤더를 붙이면 더 "전문적인" 코드가 나온다거나, 추론을 시키면 오히려 편향과 유해성이 늘어난다는 연구("On Second Thought, Let's Not Think Step by Step!", Shaikh et al., 2023), 그리고 탈옥(jailbreak) 프롬프트.

정리하면 프롬프트 기반 학습의 단점은 넷입니다.

1. **비효율**: 예측할 때마다 프롬프트를 다시 처리해야 합니다.
2. **성능**: 대체로 파인튜닝보다 못합니다(Brown et al., 2020).
3. **민감성**: 프롬프트 문구(Webson & Pavlick, 2022), 예시 순서(Zhao et al., 2021; Lu et al., 2022) 등에 민감합니다.
4. **불명확성**: 모델이 프롬프트에서 무엇을 배우는지 분명하지 않습니다. **무작위 레이블도 통합니다.**

그렇다면 다시 파인튜닝으로 돌아가야 할까요? 거대한 모델 전체를요?

## 3. 전체 파인튜닝에서 PEFT로

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture09-peft.pdf#page=35" target="_blank" rel="noopener"><img src="/assets/img/cs224n/09/p035.jpg" alt="전체 파인튜닝은 모든 파라미터를, PEFT는 일부만 업데이트한다 (원본 슬라이드 p.35)" loading="lazy"></a><figcaption>전체 파인튜닝은 모든 파라미터를, PEFT는 일부만 업데이트한다 · 출처: Stanford CS224N 9강 슬라이드 p.35 (Diyi Yang) · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture09-peft.pdf#page=35" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
**전체 파인튜닝**은 모델의 모든 파라미터를 업데이트합니다. **매개변수 효율적 파인튜닝(Parameter-Efficient Fine-Tuning, PEFT)**은 **작은 부분집합만** 업데이트합니다. 왜 일부만 바꿀까요?

1. 큰 모델의 모든 파라미터를 파인튜닝하는 건 **비현실적**입니다.
2. 최신 모델은 **엄청나게 과매개변수화**되어 있습니다. 파라미터가 필요 이상으로 많습니다.

그래서 PEFT로도 **전체 파인튜닝과 맞먹는 성능**이 나옵니다.

효율의 문제는 비용만이 아닙니다. 지금 AI 연구는 효율보다 **정확도**를 겨냥하는 논문이 압도적으로 많고(Green AI), LLM 학습과 파인튜닝에는 **숨은 환경 비용**이 있습니다. 비용이 오를수록 AI 개발은 자금이 넉넉한 조직, 특히 산업계로 **집중**됩니다. 슬라이드는 Stanford의 강화 학습 수업(CS234) 사례를 인용합니다. 200명 넘는 학생이 과제로 알고리즘을 구현했는데, 성능이 같은 두 알고리즘 중 하나가 전력을 훨씬 많이 썼습니다. 모두가 효율적인 쪽을 썼다면 **880킬로와트시**, 미국 가정 한 곳의 한 달 전력 사용량쯤을 아낄 수 있었다고 합니다.

PEFT는 세 관점으로 정리할 수 있습니다(Ruder, Pfeiffer, Vulić의 EMNLP 2022 튜토리얼). **파라미터**, **입력**, **함수**.

## 4. 파라미터 관점 (1) — 희소한 부분 신경망

파라미터에 거는 흔한 가정이 **희소성(sparsity)**이고, 가장 흔한 방법이 **가지치기(pruning)**입니다. 가지치기는 모델의 각 연결을 남길지 지울지 정하는 **이진 마스크**를 씌워 부분 신경망을 만드는 일입니다. 가장 흔한 기준은 **가중치의 크기**(Han et al., 2017)로, 크기가 작은 가중치를 지웁니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture09-peft.pdf#page=41" target="_blank" rel="noopener"><img src="/assets/img/cs224n/09/p041.jpg" alt="가지치기: 가장 작은 가중치를 지우고 남은 것을 다시 학습한다. 한 번에 하거나 여러 번 반복한다 (원본 슬라이드 p.41)" loading="lazy"></a><figcaption>가지치기: 가장 작은 가중치를 지우고 남은 것을 다시 학습한다. 한 번에 하거나 여러 번 반복한다 · 출처: Stanford CS224N 9강 슬라이드 p.41 (Diyi Yang) · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture09-peft.pdf#page=41" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
가장 작은 가중치 일부를 지우고, 남은 가중치를 다시 학습합니다. 한 번에 끝내는 one-shot 가지치기보다 **여러 번 반복**하는 쪽이 더 흔합니다(Frankle & Carbin, 2019).

가지치기는 기존 모델에 과제별 벡터 φ를 더하는 것으로도 볼 수 있습니다. **Diff pruning**(Guo et al., 2021)은 업데이트된 θ+φ가 아니라 **차이 φ의 크기**를 기준으로 가지를 칩니다. 과제마다 작은 차이 벡터만 저장하면 됩니다.

### 복권 가설

**복권 가설(Lottery Ticket Hypothesis)**(Frankle & Carbin, 2019)은 이렇게 말합니다. 무작위로 초기화된 밀집 신경망 안에는 **"당첨 복권"인 부분 신경망**이 들어 있어서, 그것만 따로 학습시켜도 비슷한 반복 횟수 안에 원래 신경망과 비슷한 정확도에 도달한다. 이후 RL과 NLP(Yu et al., 2020), 더 큰 비전 모델(Frankle et al., 2020)에서도 확인됐고, BERT 같은 사전 학습 모델에서도 당첨 복권이 발견됐습니다. 희소도는 SQuAD에서 **40%**부터 QQP와 WNLI에서 **90%**까지. 마스크 언어 모델 같은 일반적인 과제로 찾은 부분 신경망이 가장 잘 전이됐습니다.

## 5. 파라미터 관점 (2) — LoRA

전체 파인튜닝을 다시 보겠습니다. 사전 학습된 언어 모델 P_φ(y|x)를 요약이나 질의응답에 맞추려면, 파라미터 φ₀를 φ₀ + Δφ로 업데이트합니다. 문제는 **과제마다 Δφ가 원래 모델만큼 크다**는 것입니다. GPT-3라면 과제 하나당 1,750억 개. 과제마다 독립된 모델을 저장하고 배포하기가 비싸고 어렵습니다.

**LoRA(Low-Rank Adaptation)**(Hu et al., 2021)의 핵심 아이디어는 이렇습니다. 과제별 변화량 Δφ를 **훨씬 작은 파라미터 집합 Θ로 표현**하자.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture09-peft.pdf#page=48" target="_blank" rel="noopener"><img src="/assets/img/cs224n/09/p048.jpg" alt="LoRA: 사전 학습 가중치 W₀는 고정하고, 변화량을 저랭크 행렬 B(d×r)와 A(r×k)의 곱으로 학습한다 (원본 슬라이드 p.48)" loading="lazy"></a><figcaption>LoRA: 사전 학습 가중치 W₀는 고정하고, 변화량을 저랭크 행렬 B(d×r)와 A(r×k)의 곱으로 학습한다 · 출처: Stanford CS224N 9강 슬라이드 p.48 (Diyi Yang) · 원 그림: Hu et al. (2021) · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture09-peft.pdf#page=48" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
근거는 관찰 하나입니다. 적응하는 동안 가중치 변화는 **낮은 "내재적 랭크"**를 갖는다(Aghajanyan et al., 2020). 그래서 사전 학습된 가중치 행렬 W₀(d×k)의 업데이트를 저랭크 분해로 제한합니다.

W₀ + ΔW = W₀ + αBA, B ∈ ℝ^(d×r), A ∈ ℝ^(r×k), r ≪ min(d, k)

**A와 B만 학습**하고 W₀는 고정합니다. α는 사전 학습된 "지식"과 과제별 "지식" 사이의 균형을 조절합니다.

얼마나 줄어들까요(해설용 추산)? d = k = 4,096인 행렬 하나를 전체 파인튜닝하면 약 **1,680만 개**를 학습합니다. r = 8인 LoRA라면 B가 4,096×8, A가 8×4,096으로 합쳐 약 **6만 5천 개**, 0.4%입니다. 과제마다 이 작은 행렬 쌍만 저장하면 됩니다.

LoRA의 성질 몇 가지:

- 학습할 파라미터 수를 늘리면(r을 키우면) LoRA는 **원래 모델 학습으로 수렴**합니다.
- **추론 지연이 추가되지 않습니다.** 학습이 끝나면 BA를 W₀에 더해 버리면 되니까요. 다른 과제로 바꿀 때는 BA를 빼고 B′A′를 더합니다.
- 보통 **셀프 어텐션 모듈의 가중치 행렬**에 적용합니다.

GPT-3 1,750억 규모로 키워도 LoRA는 세 데이터셋 모두에서 **파인튜닝 기준선과 같거나 더 나았고**, 확장성과 과제 성능도 좋았습니다.

### QLoRA, 그리고 랭크 1

**QLoRA**(Dettmers et al., 2023)는 한 걸음 더 갑니다. 트랜스포머 모델을 **4비트 정밀도로 양자화**하고, 메모리를 다루는 페이지드 옵티마이저를 씁니다. 정규 분포를 따르는 가중치에 정보 이론적으로 최적인 새 자료형 **4비트 NormalFloat(NF4)**를 도입했습니다. 덕분에 큰 모델을 소비자용 GPU 하나에서 파인튜닝할 수 있게 됐습니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture09-peft.pdf#page=54" target="_blank" rel="noopener"><img src="/assets/img/cs224n/09/p054.jpg" alt="LoRA는 RL에서 랭크 1로도 전체 파인튜닝과 맞먹는다 (원본 슬라이드 p.54)" loading="lazy"></a><figcaption>LoRA는 RL에서 랭크 1로도 전체 파인튜닝과 맞먹는다 · 출처: Stanford CS224N 9강 슬라이드 p.54 (Diyi Yang) · 원 그림: Thinking Machines Lab 블로그 "LoRA Without Regret" · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture09-peft.pdf#page=54" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
가장 최근 결과는 놀랍습니다. Thinking Machines의 분석에 따르면 **강화 학습에서는 LoRA 랭크 1로도 전체 파인튜닝과 맞먹습니다.** Llama-3.1-8B로 GSM과 MATH 데이터셋에 RL을 했을 때, 랭크 1·16·256 LoRA 모두 **전체 파인튜닝과 같은 최고 성능**에 도달했고, 게다가 **좋은 성능을 내는 학습률 범위가 더 넓었습니다.** Qwen3-8B로 DeepMath를 학습한 곡선에서도 랭크 8·32·128이 전체 파인튜닝과 거의 겹칩니다. 왜 그럴까요? RL은 에피소드마다 보상 하나라는 아주 적은 정보만 주니, 그 정보를 담는 데 큰 용량이 필요 없다는 해석이 가능합니다(해설). 이 블로그를 쓴 John Schulman은 이번 학기 18강의 초청 연사이기도 합니다(슬라이드 미공개).

## 6. 입력 관점 — 프리픽스 튜닝과 프롬프트 튜닝

이번에는 파라미터가 아니라 **입력**을 바꿉니다. 사전 학습된 모델은 그대로 얼려 두고, 입력 앞에 **학습 가능한 벡터**를 붙입니다.

**프리픽스 튜닝(Prefix-Tuning)**(Li & Liang, 2021)은 사전 학습 파라미터를 모두 고정하고, 앞에 **연속적인 과제별 벡터의 시퀀스**를 붙입니다. 모델은 이걸 진짜 단어처럼 처리하니 **"가상 토큰"**이라고 부릅니다. 장점은 추론 때 **배치 안의 각 예시가 서로 다른 튜닝 모델**을 쓸 수 있다는 것입니다. 프리픽스만 바꾸면 되니까요.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture09-peft.pdf#page=57" target="_blank" rel="noopener"><img src="/assets/img/cs224n/09/p057.jpg" alt="프롬프트 튜닝: 고정된 언어 모델 앞에 &quot;소프트 프롬프트&quot;를 붙이고 그 임베딩만 학습한다 (원본 슬라이드 p.57)" loading="lazy"></a><figcaption>프롬프트 튜닝: 고정된 언어 모델 앞에 "소프트 프롬프트"를 붙이고 그 임베딩만 학습한다 · 출처: Stanford CS224N 9강 슬라이드 p.57 (Diyi Yang) · 원 그림: Lester et al. (2021) · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture09-peft.pdf#page=57" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
**프롬프트 튜닝(Prompt-Tuning)**(Lester et al., 2021)은 더 단순합니다. 입력 앞에 가상 토큰을 붙이고 **그 토큰들의 임베딩만** 학습합니다. 사람이 쓰는 단어 프롬프트가 "하드 프롬프트"라면 이건 **"소프트 프롬프트"**입니다. 어떤 단어에도 대응하지 않는 벡터라서, 사람이 쓸 수 있는 어떤 프롬프트보다도 정밀하게 최적화될 수 있습니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture09-peft.pdf#page=58" target="_blank" rel="noopener"><img src="/assets/img/cs224n/09/p058.jpg" alt="프롬프트 튜닝은 규모가 커야만 잘 통한다: 모델이 커질수록 전체 모델 튜닝과 품질이 같아진다 (원본 슬라이드 p.58)" loading="lazy"></a><figcaption>프롬프트 튜닝은 규모가 커야만 잘 통한다: 모델이 커질수록 전체 모델 튜닝과 품질이 같아진다 · 출처: Stanford CS224N 9강 슬라이드 p.58 (Diyi Yang) · 원 그림: Lester et al. (2021) · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture09-peft.pdf#page=58" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
다만 조건이 있습니다. **프롬프트 튜닝은 규모가 커야 잘 통합니다.** 작은 모델에서는 전체 모델 튜닝에 한참 못 미치지만, 모델이 커질수록 격차가 줄어 약 100억 파라미터 근처에서 **전체 튜닝과 품질이 같아집니다.** 전체 모델 튜닝은 과제마다 모델 사본이 따로 필요하지만, 프롬프트 튜닝은 모델 하나에 작은 프롬프트만 바꿔 끼우면 됩니다.

## 7. 함수 관점 — 어댑터

세 번째 관점은 모델의 함수에 **새 과제별 함수를 합성**하는 것입니다. 여러 과제의 모듈을 조합하는 다중 과제 학습에서 많이 씁니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture09-peft.pdf#page=61" target="_blank" rel="noopener"><img src="/assets/img/cs224n/09/p061.jpg" alt="어댑터: 트랜스포머 층에 작은 병목 신경망을 끼워 넣고 그것만 학습한다 (원본 슬라이드 p.61)" loading="lazy"></a><figcaption>어댑터: 트랜스포머 층에 작은 병목 신경망을 끼워 넣고 그것만 학습한다 · 출처: Stanford CS224N 9강 슬라이드 p.61 (Diyi Yang) · 원 그림: Houlsby et al. (2019) · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture09-peft.pdf#page=61" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
**어댑터(Adapter)**(Houlsby et al., 2019)는 사전 학습 모델의 층 사이에 새 함수 f_φ를 끼워 넣습니다. 구조는 간단한 병목입니다.

f_φ(x) = W_U(σ(W_D x))

d차원을 k차원으로 줄이는 **다운 프로젝션** W_D, 비선형 함수 σ, 다시 d차원으로 늘리는 **업 프로젝션** W_U. 보통 멀티헤드 어텐션 뒤나 피드포워드 층 뒤(또는 둘 다)에 넣고, 잔차 연결로 감쌉니다.

GLUE의 아홉 과제에서 어댑터 기반 튜닝은 **학습 파라미터를 두 자릿수(100배) 적게** 쓰면서 전체 파인튜닝과 비슷한 성능을 냈습니다.

어댑터는 과제뿐 아니라 **언어나 방언**에도 쓸 수 있습니다. 마스크 언어 모델로 영어용 어댑터와 케추아어용 어댑터를 따로 학습하면, 각 언어에 맞는 변환을 배웁니다. 과제 지식과 언어 지식이 비슷한 방식으로 담기는 셈입니다. 표준 미국 영어로 학습된 LLM을 다른 영어 방언에 맞추는 **방언 어댑터**(Held et al., 2023; Liu et al., 2023)도 있습니다. 과제 어댑터와 방언 어댑터를 조합하면 됩니다.

## 8. 하나로 보기, 그리고 비교

He 등(2022)은 LoRA, 프리픽스 튜닝, 어댑터가 **비슷한 함수 형태**로 표현된다는 걸 보였습니다. 모두 결국 **모델의 은닉 표현 h를 조금 고치는 것**입니다. 희소성, 구조, 저랭크 근사, 크기 조정 같은 성질을 섞어서 조합할 수도 있습니다.

성능을 비교하면 대체로 이렇습니다.

| 방법 | 관점 | 경향 |
|---|---|---|
| 프롬프트 튜닝 | 입력 | **용량이 작아 다른 방법보다 뒤짐**(특히 작은 모델) |
| LoRA | 파라미터 | 적은 파라미터로 강한 성능, 추론 지연 없음 |
| 어댑터 | 함수 | **성능은 더 좋지만 파라미터가 더 많이 듦** |

그 밖에 큰 모델(교사)의 지식을 작은 모델(학생)에 옮기는 **지식 증류(knowledge distillation)**, 긴 프롬프트를 몇 개의 토큰으로 압축하는 Gist 토큰, 가중치 대신 표현을 직접 개입해 바꾸는 ReFT 같은 방법도 있습니다.

## 9. 정리

> **핵심:** 거대한 모델을 내 과제에 맞추는 방법은 두 갈래입니다. **입력만 바꾸거나**(프롬프팅), **파라미터의 아주 작은 일부만 바꾸거나**(PEFT). 큰 모델은 파라미터가 넘치기 때문에 둘 다 놀랍도록 잘 통합니다.

- **제로샷·퓨샷·CoT**는 규모에서 나타난 능력입니다. "Let's think step by step" 한 줄의 위력.
- **프롬프팅의 단점**: 비효율, 성능, 민감성, 불명확성.
- **PEFT의 세 관점**: 파라미터(가지치기, 복권 가설, **LoRA/QLoRA**), 입력(프리픽스·**프롬프트 튜닝**), 함수(**어댑터**).
- LoRA는 **추론 지연 없이** 과제를 갈아 끼울 수 있고, RL에서는 **랭크 1**로도 충분했습니다.

이제 모델은 지시를 따르고, 우리 과제에 맞출 수도 있습니다. 그런데 이 모델이 모르는 것, 학습 이후에 생긴 것, 우리 회사 내부 문서에 있는 것은 어떻게 할까요? 계산기나 검색 엔진 같은 도구를 쓰게 할 수는 없을까요? 10강에서 RAG와 에이전트로 넘어갑니다.

## 셀프 체크

답을 먼저 떠올려 보고 펼쳐 보세요.

<details class="qa"><summary><span class="qn">Q1</span>GPT-2가 위노그라드 스키마를 제로샷으로 푸는 방법은?</summary><div class="qa-a"><p>대명사를 각 후보로 바꾼 두 문장("…because the cat was too big"과 "…because the hat was too big")의 확률을 비교해 더 높은 쪽을 고릅니다.</p></div></details>

<details class="qa"><summary><span class="qn">Q2</span>제로샷 CoT는 무엇을 하나요? 수동 CoT와 비교하면?</summary><div class="qa-a"><p>답 앞에 "Let's think step by step."만 붙여 모델이 풀이를 먼저 쓰게 합니다. 일반 제로샷보다 크게 낫지만, 풀이 예시를 직접 넣는 수동 CoT가 여전히 더 낫습니다.</p></div></details>

<details class="qa"><summary><span class="qn">Q3</span>프롬프트 기반 학습의 네 가지 단점은?</summary><div class="qa-a"><p>매번 프롬프트를 처리해야 하는 비효율, 파인튜닝보다 낮은 성능, 문구와 예시 순서에 대한 민감성, 무작위 레이블로도 통할 만큼 무엇을 배우는지 불명확함.</p></div></details>

<details class="qa"><summary><span class="qn">Q4</span>LoRA가 추론 지연을 추가하지 않는 이유는?</summary><div class="qa-a"><p>학습이 끝나면 저랭크 곱 BA를 원래 가중치 W₀에 더해 하나의 행렬로 합칠 수 있어, 추론 때 추가 연산이 없습니다. 과제를 바꿀 때는 BA를 빼고 다른 B′A′를 더합니다.</p></div></details>

<details class="qa"><summary><span class="qn">Q5</span>d = k = 4,096, r = 16인 LoRA의 학습 파라미터 수는 전체의 몇 %인가요?</summary><div class="qa-a"><p>B(4,096×16)와 A(16×4,096)를 합쳐 131,072개로, 전체 16,777,216개의 약 0.78%입니다.</p></div></details>

<details class="qa"><summary><span class="qn">Q6</span>프롬프트 튜닝의 약점과, 그 약점이 줄어드는 조건은?</summary><div class="qa-a"><p>학습할 수 있는 용량이 작아 작은 모델에서는 전체 튜닝에 크게 못 미칩니다. 모델이 커질수록 격차가 줄어 약 100억 파라미터 근처에서 전체 튜닝과 비슷해집니다.</p></div></details>

## 참고문헌

1. Radford et al. (2019), *Language Models are Unsupervised Multitask Learners* (GPT-2); Brown et al. (2020), *Language Models are Few-Shot Learners*, NeurIPS.
2. Wei et al. (2022), *Chain-of-Thought Prompting Elicits Reasoning in Large Language Models*, NeurIPS; Kojima et al. (2022), *Large Language Models are Zero-Shot Reasoners*, NeurIPS.
3. Min et al. (2022), *Rethinking the Role of Demonstrations: What Makes In-Context Learning Work?*, EMNLP.
4. Frankle & Carbin (2019), *The Lottery Ticket Hypothesis*, ICLR.
5. Hu et al. (2021), *LoRA: Low-Rank Adaptation of Large Language Models*, ICLR 2022; Dettmers et al. (2023), *QLoRA*, NeurIPS.
6. Thinking Machines Lab (2025), *LoRA Without Regret*. <https://thinkingmachines.ai/blog/lora/>
7. Li & Liang (2021), *Prefix-Tuning*, ACL; Lester, Al-Rfou & Constant (2021), *The Power of Scale for Parameter-Efficient Prompt Tuning*, EMNLP.
8. Houlsby et al. (2019), *Parameter-Efficient Transfer Learning for NLP*, ICML; He et al. (2022), *Towards a Unified View of Parameter-Efficient Transfer Learning*, ICLR.
9. Diyi Yang (2026). *CS224N: Natural Language Processing with Deep Learning*, Lecture 9: Efficient Adaptation, Stanford University. <https://web.stanford.edu/class/cs224n/>

<p class="small muted">이 글은 공개된 강의 슬라이드를 바탕으로 공부하며 다시 쓴 비공식 노트입니다. 본문 그림은 원 슬라이드 페이지를 옮겨 왔고, 캡션에 슬라이드 쪽수와 원 그림의 출처를 적었습니다. 해설자가 덧붙인 예시는 본문에 그렇게 표시했습니다.</p>
