---
title: "사후 학습 — 다음 단어 예측기를 쓸모 있는 조수로"
subtitle: "CS224N 8강 · 지시 파인튜닝, RLHF와 PPO, InstructGPT, 보상 해킹, DPO, 그리고 선호 데이터의 출처"
date: 2026-11-30 00:08:00 +0900
categories: [lectures, llm-training]
tags: [Post-training, Instruction Tuning, RLHF, PPO, Reward Model, DPO, GRPO, InstructGPT]
summary: "사전 학습 모델이 왜 사용자를 돕지 못하는지에서 출발해, 지시 파인튜닝(FLAN, Alpaca, LIMA), 인간 선호로부터의 강화 학습(정책 경사, PPO, 보상 모델, KL 페널티), InstructGPT와 ChatGPT, 보상 해킹과 과최적화, RL을 빼낸 DPO와 RL을 개선한 GRPO, 그리고 선호 레이블을 누가 어떻게 만드는지까지 따라갑니다."
series: "Stanford CS224N 딥러닝 자연어 처리"
lecture_no: 8
lecture_date: "2026-01-29 (목)"
part: "3부 · LLM 만들기와 길들이기"
deck: true
---

<aside class="source-box"><p class="source-h">이 글은</p><p>Stanford CS224N 8강을 공부하며 한국어로 정리한 비공식 노트입니다. 원본 슬라이드와 영상은 아래에 그대로 띄워 두었고, 이 글은 그 내용을 풀어 쓴 해설입니다. 본문 그림은 원본 슬라이드 페이지를 옮겨 온 것으로, 캡션에 쪽수와 출처를 적었습니다.</p><table><tr><th>강의</th><td>Stanford <a href="https://web.stanford.edu/class/cs224n/" rel="noopener">CS224N: Natural Language Processing with Deep Learning</a> (2026 겨울) · Diyi Yang</td></tr><tr><th>회차</th><td>8강 · Post-training (RLHF, SFT, DPO) · 2026-01-29 (목) · 4주차</td></tr><tr><th>원본 슬라이드</th><td><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture08-posttraining.pdf" rel="noopener">PDF 열기</a></td></tr><tr><th>강의 영상</th><td><a href="https://youtu.be/35X6zlhoCy4" rel="noopener">YouTube에서 보기</a> · <span class="muted">2026 겨울 학기 영상은 수강생에게만 공개되어, 같은 주제를 다룬 공개 영상(2024 봄 10강 · Post-training (Archit Sharma))으로 대신합니다.</span></td></tr></table></aside>

<div class="tldr" markdown="1">
TL;DR

- **언어 모델링 ≠ 사용자 돕기.** "6살 아이에게 달 착륙을 설명해 줘"라고 하면 사전 학습 모델은 비슷한 지시문을 계속 나열합니다.
- **지시 파인튜닝**은 여러 과제의 (지시, 출력) 쌍으로 파인튜닝합니다. Flan-T5는 1,800개 과제로 학습했고 **모델이 클수록 이득이 컸습니다.** LIMA는 **적은 예시로도** 충분하다는 걸 보였습니다.
- 그래도 한계가 있습니다. 창작에는 정답이 없고, 언어 모델 손실은 **모든 토큰 실수를 똑같이** 벌합니다. 그래서 인간 선호를 직접 최적화합니다. **RLHF**는 쌍 비교로 **보상 모델**을 학습하고, 사전 학습 모델에서 너무 멀어지지 않도록 **KL 페널티**를 걸어 PPO로 최적화합니다.
- RL은 복잡하고 불안정하며, 보상 모델을 너무 최적화하면 실제 선호는 오히려 떨어집니다(**보상 해킹**). **DPO**는 수식 변형으로 RL을 빼고 **단순한 분류 손실** 하나로 같은 목표를 최적화합니다. 지금 오픈소스 모델 대부분이 DPO를 씁니다.
- 선호 레이블은 종종 **해외 저임금 노동자**가 만들고, 주석자의 편향이 모델에 스며듭니다.
</div>

## 원본 슬라이드와 영상

Stanford가 공개한 2026 겨울 학기 원본 슬라이드입니다. 영상은 2026 학기 것이 공개되지 않아, 같은 주제를 다룬 2024 봄 학기 10강(Archit Sharma의 Post-training)을 걸어 두었습니다.

<div class="orig-block"><div class="orig-pdf-wrap"><iframe class="orig-pdf" data-src="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture08-posttraining.pdf#view=FitH" title="CS224N 8강 원본 슬라이드"></iframe><button class="orig-load" type="button">원본 슬라이드 펼치기<small>PDF 7MB · Stanford 서버에서 불러옵니다</small></button></div><p class="orig-cap">원본 슬라이드 · Stanford CS224N · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture08-posttraining.pdf" rel="noopener">새 탭에서 열기</a></p></div>

<div class="orig-block"><div class="orig-video"><iframe src="https://www.youtube-nocookie.com/embed/35X6zlhoCy4" loading="lazy" title="CS224N 2024 봄 10강 · Post-training (Archit Sharma)" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen></iframe></div><p class="orig-cap">공개 강의 영상 · 2024 봄 10강 · Post-training (Archit Sharma) · <a href="https://youtu.be/35X6zlhoCy4" rel="noopener">YouTube에서 보기</a> (2026 겨울 강의와 내용·순서가 다를 수 있습니다)</p></div>

## 1. 언어 모델은 조수가 아니다

언어 모델은 점점 커지고, 점점 더 많은 데이터로 학습합니다. Bing 채팅, ChatGPT, Claude, Copilot처럼 세계 모델이자 다목적 조수처럼 쓰이기 시작했습니다. 그런데 7강에서 본 사전 학습 모델은 "Stanford University is located in ___"의 빈칸을 채우는 기계였습니다. 이 기계에서 저 조수로 어떻게 갈까요?

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture08-posttraining.pdf#page=41" target="_blank" rel="noopener"><img src="/assets/img/cs224n/08/p041.jpg" alt="같은 지시에 대한 GPT-3와 InstructGPT의 응답: 사전 학습 모델은 지시를 따르지 않고 비슷한 지시를 이어 쓴다 (원본 슬라이드 p.41)" loading="lazy"></a><figcaption>같은 지시에 대한 GPT-3와 InstructGPT의 응답: 사전 학습 모델은 지시를 따르지 않고 비슷한 지시를 이어 쓴다 · 출처: Stanford CS224N 8강 슬라이드 p.41 (Diyi Yang) · 원 그림: Ouyang et al. (2022) · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture08-posttraining.pdf#page=41" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
"달 착륙을 6살 아이에게 몇 문장으로 설명해 줘." 사전 학습만 한 GPT-3는 이렇게 이어 씁니다. "중력 이론을 6살 아이에게 설명해 줘. 상대성 이론을 6살 아이에게 몇 문장으로 설명해 줘. 빅뱅 이론을 6살 아이에게 설명해 줘…" 틀린 게 아닙니다. 인터넷에서 이런 지시문은 보통 **목록으로 나열되어** 있으니, 다음에 올 가장 그럴듯한 텍스트는 또 다른 지시문입니다. 반면 InstructGPT는 "사람들이 달에 가서 사진을 찍고 지구로 보내 우리 모두가 볼 수 있게 했어요."라고 답합니다.

슬라이드의 진단은 한 줄입니다. **언어 모델은 사용자 의도에 정렬(aligned)되어 있지 않다.** 그리고 처방도 한 줄입니다. **파인튜닝이 구하러 간다!**

## 2. 지시 파인튜닝

7강의 사전 학습/파인튜닝 패러다임을 떠올려 보세요. 사전 학습 후 과제 하나에 파인튜닝했습니다. 이걸 **많은 과제로** 키우면 어떨까요?

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture08-posttraining.pdf#page=12" target="_blank" rel="noopener"><img src="/assets/img/cs224n/08/p012.jpg" alt="지시 파인튜닝: 여러 과제의 (지시, 출력) 쌍으로 학습하고, 본 적 없는 과제로 평가한다 (원본 슬라이드 p.12)" loading="lazy"></a><figcaption>지시 파인튜닝: 여러 과제의 (지시, 출력) 쌍으로 학습하고, 본 적 없는 과제로 평가한다 · 출처: Stanford CS224N 8강 슬라이드 p.12 (Diyi Yang) · 원 그림: Chung et al. (2022), FLAN-T5 · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture08-posttraining.pdf#page=12" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
**지시 파인튜닝(instruction finetuning)**은 여러 과제에 걸친 (지시, 출력) 쌍을 모아 언어 모델을 파인튜닝하고, **본 적 없는 과제**로 평가합니다. 늘 그렇듯 **데이터와 모델 규모가 핵심**입니다. Super-NaturalInstructions 데이터셋에는 분류, 시퀀스 태깅, 바꿔 쓰기, 번역, 질의응답 등 **1,600개 넘는 과제, 300만 개 넘는 예시**가 있습니다.

### 이런 모델은 어떻게 평가하나

과제 하나짜리 벤치마크로는 부족합니다. 그래서 다과제 벤치마크가 나왔습니다. **MMLU**(Hendrycks et al., 2021)는 지식 집약적인 **57개 과제**로 언어 모델을 잽니다. 고등학교 수학부터 전문 의학, 법, 윤리까지 객관식 문제입니다. 진전은 빠르고 인상적이었습니다. **BIG-Bench**(Srivastava et al., 2022)는 **200개 넘는 과제**를 담았습니다. 11강(평가)에서 이 벤치마크들의 쓰임과 한계를 다시 봅니다.

### 얼마나 좋아지나

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture08-posttraining.pdf#page=18" target="_blank" rel="noopener"><img src="/assets/img/cs224n/08/p018.jpg" alt="Flan-T5: 1,800개 추가 과제로 지시 파인튜닝한 T5. 모델이 클수록 향상 폭이 크다 (원본 슬라이드 p.18)" loading="lazy"></a><figcaption>Flan-T5: 1,800개 추가 과제로 지시 파인튜닝한 T5. 모델이 클수록 향상 폭이 크다 · 출처: Stanford CS224N 8강 슬라이드 p.18 (Diyi Yang) · 원 그림: Chung et al. (2022) · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture08-posttraining.pdf#page=18" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
**Flan-T5**(Chung et al., 2022)는 7강의 T5를 **1,800개 추가 과제**로 지시 파인튜닝했습니다. BIG-bench와 MMLU 평균 점수를 보면 모든 크기에서 오르는데, 슬라이드가 화살표로 강조한 건 이겁니다. **모델이 클수록 향상 폭(Δ)도 크다.** 지시 파인튜닝 전에는 "Q: 이 문장이 말이 되나? A:" 같은 질문에 엉뚱한 답을 내던 모델이, 후에는 단계별로 추론하고 답합니다.

### LLaMA 이후, 오픈소스의 시도들

LLaMA가 공개되자 지시 튜닝 데이터를 "만들어 내려는" 오픈소스 시도가 폭발했습니다. 여기서 배운 것이 세 가지 있습니다.

- **언어 모델로 지시, 입력, 출력을 생성할 수 있습니다**(Self-Instruct, Wang et al., 2022).
- **Alpaca**는 LLaMA 7B를 **5만 2천 개**의 지시 따르기 예시로 파인튜닝했습니다.
- **지시 튜닝에 많은 샘플이 필요하지 않습니다.** "LIMA: Less Is More for Alignment"(Zhou et al., 2023)가 보인 결론입니다. 사전 학습에서 이미 지식은 다 배웠고, 지시 튜닝은 **대화 형식과 스타일**을 가르치는 것에 가깝다는 해석이 여기서 나옵니다.

## 3. 지시 파인튜닝의 한계

가장 뻔한 한계는 비용입니다. 과제마다 정답 데이터를 모으는 데 돈이 듭니다. 그런데 더 미묘한 한계가 있습니다. 무엇일까요?

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture08-posttraining.pdf#page=24" target="_blank" rel="noopener"><img src="/assets/img/cs224n/08/p024.jpg" alt="지시 파인튜닝의 한계: 창작엔 정답이 없고, 언어 모델 손실은 모든 토큰 실수를 똑같이 벌한다 (원본 슬라이드 p.24)" loading="lazy"></a><figcaption>지시 파인튜닝의 한계: 창작엔 정답이 없고, 언어 모델 손실은 모든 토큰 실수를 똑같이 벌한다 · 출처: Stanford CS224N 8강 슬라이드 p.24 (Diyi Yang) · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture08-posttraining.pdf#page=24" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
- **문제 1: 열린 창작에는 정답이 없습니다.** "개와 그 개의 애완 메뚜기에 대한 이야기를 써 줘." 정답 이야기가 하나일 리 없습니다.
- **문제 2: 언어 모델링은 모든 토큰 수준의 실수를 똑같이 벌합니다.** 그런데 어떤 실수는 다른 실수보다 훨씬 나쁩니다.

슬라이드의 예가 문제 2를 잘 보여 줍니다. 정답이 "Avatar is a **fantasy TV show**"인데 모델이 "adventure"라고 하면 꽤 괜찮은 오답입니다. "musical"이라고 하면 많이 틀렸습니다. 그런데 언어 모델 손실 입장에서는 둘 다 그냥 "fantasy가 아님"으로 같은 크기의 벌을 받습니다.

결국 지시 파인튜닝을 해도 **언어 모델의 목표**와 **"인간의 선호를 만족시킨다"는 목표** 사이에는 어긋남이 남습니다. 그렇다면 인간의 선호를 **직접** 만족시키도록 학습할 수는 없을까요?

## 4. 인간 선호를 최적화하기

요약 과제로 언어 모델을 학습한다고 해 봅시다. 샘플 s마다 사람이 매긴 보상 R(s)를 얻을 수 있다고 상상합니다. 높을수록 좋습니다.

- s₁: "샌프란시스코에 지진이 났다. 가벼운 재산 피해가 있었지만 부상자는 없다." → R = **8.0**
- s₂: "베이 에어리어는 날씨가 좋지만 지진과 산불이 잦다." → R = **1.2**

목표는 언어 모델 샘플의 **기대 보상** E[R(s)]를 최대화하는 것입니다.

### 정책 경사 — 보상이 미분 불가능해도

경사 상승을 하고 싶은데 문제가 둘 있습니다. **보상 함수가 미분 불가능하면?** 사람의 점수는 미분할 수 없습니다. **기댓값은 어떻게 추정하나?** 가능한 모든 출력에 대해 더할 수는 없습니다.

강화 학습의 **정책 경사(policy gradient)**, 그중 가장 단순한 **REINFORCE**(Williams, 1992)가 답을 줍니다. "로그 미분 요령" ∇p = p·∇log p를 쓰면 기울기를 기댓값 안으로 넣을 수 있고, 그러면 샘플 m개로 근사할 수 있습니다.

∇E[R(s)] ≈ (1/m) Σᵢ R(sᵢ) ∇log p(sᵢ)

의미는 직관적입니다. 보상이 **크면** 그 샘플의 확률을 **올리는** 방향으로, 보상이 **작으면(음수면)** 확률을 **내리는** 방향으로 걸음을 옮깁니다. 좋은 행동을 **강화(reinforce)**해서 다시 일어날 확률을 높인다. 이게 "강화 학습"이라는 이름의 유래입니다. R은 미분할 필요가 없습니다. 숫자만 있으면 됩니다.

슬라이드는 "아주 단순화한 것"이라고 경고합니다. 바닐라 REINFORCE는 기울기 추정의 **분산이 크고**, 학습이 **불안정**하고, **샘플 효율이 낮습니다.** 그래서 실제로는 **PPO**(Proximal Policy Optimization, Schulman et al., 2017)를 씁니다. 핵심 아이디어는 **한 번의 업데이트에서 정책이 바뀌는 폭을 제한**하는 것입니다. 새 정책과 옛 정책의 확률 비 rₜ(θ)를 [1−ε, 1+ε](ε는 예컨대 0.2)로 잘라서, 한 번에 너무 멀리 가지 못하게 합니다.

언어 모델에 RL을 적용하는 일은 오랫동안 아주 어렵다고 여겨졌습니다(지금도 그렇습니다). PPO처럼 큰 신경망에 통하는 RL 알고리즘이 나오면서 Ziegler 등(2019), Stiennon 등(2020), Ouyang 등(2022)이 길을 열었습니다.

### 보상은 어디서 오나 — 보상 모델

이제 미분 불가능한 어떤 보상이든 최대화할 수 있습니다. 그런데 잠깐. 두 가지 문제가 남았습니다.

**문제 1: 사람을 학습 루프에 넣는 건 비쌉니다.** 모델이 샘플을 낼 때마다 사람에게 점수를 받을 수는 없습니다. 해법은 사람의 선호를 **별도의 NLP 문제로 모델링**하는 것입니다(Knox & Stone, 2009). 주석된 데이터로 사람의 선호를 예측하는 언어 모델 **RMφ(s)**를 학습시키고, 그 모델의 점수를 최적화합니다.

**문제 2: 사람의 판단은 잡음이 많고 척도가 제각각입니다.** "규모 4.2 지진이 샌프란시스코를 강타해 막대한 피해를 냈다"(사실은 가벼운 피해였는데)에 몇 점을 줄까요? 4.1? 6.6? 3.2? 사람마다 다릅니다. 해법은 직접 점수 대신 **쌍 비교**를 묻는 것입니다. "둘 중 어느 쪽이 나은가?"는 훨씬 믿을 만하게 답할 수 있습니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture08-posttraining.pdf#page=33" target="_blank" rel="noopener"><img src="/assets/img/cs224n/08/p033.jpg" alt="보상 모델: 쌍 비교 데이터로 &quot;이긴&quot; 샘플이 &quot;진&quot; 샘플보다 높은 점수를 받도록 학습한다(Bradley-Terry 모델) (원본 슬라이드 p.33)" loading="lazy"></a><figcaption>보상 모델: 쌍 비교 데이터로 "이긴" 샘플이 "진" 샘플보다 높은 점수를 받도록 학습한다(Bradley-Terry 모델) · 출처: Stanford CS224N 8강 슬라이드 p.33 (Diyi Yang) · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture08-posttraining.pdf#page=33" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
s₁ > s₃ > s₂처럼 순위를 매기게 하고, 보상 모델이 **이긴 샘플 s_w의 점수가 진 샘플 s_l보다 높도록** 학습합니다.

J_RM(φ) = −E[log σ(RMφ(s_w) − RMφ(s_l))]

1952년의 **Bradley-Terry 쌍 비교 모델**입니다. 두 점수의 차이를 시그모이드에 넣어 "s_w가 이길 확률"로 해석합니다. 차이가 클수록 손실이 작아집니다. 2강의 네거티브 샘플링 손실과 모양이 닮았습니다.

보상 모델이 제대로 작동하는지부터 확인해야 합니다. Stiennon 등(2020)의 결과를 보면, 보상 모델이 **충분히 크고 데이터가 충분하면** 따로 떼어 둔 사람 판단을 예측하는 정확도가 **사람 한 명의 수준에 근접**합니다.

### RLHF — 모두 합치기

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture08-posttraining.pdf#page=35" target="_blank" rel="noopener"><img src="/assets/img/cs224n/08/p035.jpg" alt="RLHF: 보상 모델 점수에서, 사전 학습 모델로부터 멀어진 만큼의 KL 페널티를 뺀 값을 RL로 최대화한다 (원본 슬라이드 p.35)" loading="lazy"></a><figcaption>RLHF: 보상 모델 점수에서, 사전 학습 모델로부터 멀어진 만큼의 KL 페널티를 뺀 값을 RL로 최대화한다 · 출처: Stanford CS224N 8강 슬라이드 p.35 (Diyi Yang) · 원 그림: Christiano et al. (2017); Stiennon et al. (2020) · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture08-posttraining.pdf#page=35" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
이제 필요한 건 다 있습니다.

- 사전 학습된 (아마 지시 파인튜닝도 된) 언어 모델 p_PT(s)
- 사람의 비교 데이터로 학습한, 출력마다 점수를 내는 보상 모델 RMφ(s)
- 임의의 보상 함수 쪽으로 언어 모델 파라미터를 최적화하는 방법(PPO)

**RLHF(Reinforcement Learning from Human Feedback)**는 이렇게 합니다. 모델의 복사본 p_RL(s)을 만들고, 다음 보상을 RL로 최대화합니다.

R(s) = RMφ(s) − β log(p_RL(s) / p_PT(s))

뒤의 항이 중요합니다. p_RL(s)가 p_PT(s)보다 커지면 **값을 치릅니다.** 사전 학습 모델에서 **너무 멀리 벗어나지 못하게** 하는 페널티이고, 기댓값으로 보면 두 분포 사이의 **KL 발산**입니다. 왜 필요할까요? 보상 모델은 완벽하지 않습니다. 페널티 없이 최적화하면 모델은 보상 모델의 허점을 파고드는 이상한 텍스트로 달려갑니다. 이 이야기는 6절에서 다시 나옵니다.

### 효과가 있나

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture08-posttraining.pdf#page=37" target="_blank" rel="noopener"><img src="/assets/img/cs224n/08/p037.jpg" alt="RLHF는 사전 학습만 한 모델과 지도 파인튜닝한 모델을 모든 크기에서 앞선다 (원본 슬라이드 p.37)" loading="lazy"></a><figcaption>RLHF는 사전 학습만 한 모델과 지도 파인튜닝한 모델을 모든 크기에서 앞선다 · 출처: Stanford CS224N 8강 슬라이드 p.37 (Diyi Yang) · 원 그림: Stiennon et al. (2020) · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture08-posttraining.pdf#page=37" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
요약 과제에서 사람이 쓴 참조 요약보다 선호되는 비율을 보면, 사전 학습만 한 모델(p_PT)이 가장 낮고, 지도 학습으로 파인튜닝한 모델(p_IFT)이 그 위, **RLHF 모델(p_RL)**은 모든 크기에서 가장 높으며 **사람이 쓴 참조 요약을 넘어섭니다.**

## 5. InstructGPT와 ChatGPT

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture08-posttraining.pdf#page=39" target="_blank" rel="noopener"><img src="/assets/img/cs224n/08/p039.jpg" alt="InstructGPT: 시연 데이터로 지도 학습, 비교 데이터로 보상 모델, 보상 모델로 PPO. 3만 개 과제로 확장했다 (원본 슬라이드 p.39)" loading="lazy"></a><figcaption>InstructGPT: 시연 데이터로 지도 학습, 비교 데이터로 보상 모델, 보상 모델로 PPO. 3만 개 과제로 확장했다 · 출처: Stanford CS224N 8강 슬라이드 p.39 (Diyi Yang) · 원 그림: Ouyang et al. (2022) · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture08-posttraining.pdf#page=39" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
**InstructGPT**(Ouyang et al., 2022)는 RLHF를 **수만 개 과제**로 키웠습니다. 세 단계입니다.

1. **시연 데이터를 모아 지도 학습**: 프롬프트를 뽑고, 사람이 원하는 출력을 직접 써서 보여 주고, 이걸로 GPT-3를 파인튜닝합니다.
2. **비교 데이터를 모아 보상 모델 학습**: 같은 프롬프트에 여러 출력을 뽑아 사람이 순위를 매기고, 보상 모델을 학습합니다.
3. **보상 모델로 PPO**: 새 프롬프트에 정책이 출력을 내고, 보상 모델이 점수를 매기고, PPO로 정책을 업데이트합니다.

과제는 주석자들이 직접 만들거나(임의의 과제, 지시와 여러 질의/응답 쌍), OpenAI API 대기 목록 신청서에 적힌 사용 사례에서 가져왔습니다. 브레인스토밍("이력서에 대한 열정을 되찾는 아이디어 목록"), 생성("곰이 해변에 가서 물개와 친구가 되어 집에 돌아오는 짧은 이야기") 같은 것들입니다.

**ChatGPT**는 같은 방법, 즉 **지시 파인튜닝 + RLHF**를 대화 에이전트에 적용한 것입니다. 다만 슬라이드가 주석을 답니다. OpenAI(와 비슷한 회사들)는 ChatGPT 학습의 데이터, 학습 파라미터, 모델 크기 같은 세부를 점점 **비밀로** 하고 있습니다. 경쟁 우위를 지키려는 듯합니다.

통제된 비교 실험도 있습니다. Dubois 등(2023)은 사람 대신 GPT-4의 피드백으로 사람의 피드백을 흉내 내 여러 RLHF 계열 알고리즘을 비교했습니다. InstructGPT의 PPO는 **실제로 효과가 있었고**, 그런데 여러 샘플을 뽑아 보상이 가장 높은 걸 고르는 **Best-of-n 같은 단순한 기준선도 잘 통했습니다.** RLHF를 거친 모델은 눈에 띄는 **스타일 변화**도 보입니다. 훨씬 자세하고, 더 보기 좋고 명확한 목록 형식으로 답합니다.

## 6. RL과 보상 모델의 한계

**인간의 선호는 믿을 만하지 않습니다.** 그리고 RL에서는 **보상 해킹(reward hacking)**이 흔합니다. 슬라이드의 그림은 보트 경주 게임에서 결승선으로 가는 대신 같은 자리를 빙빙 돌며 점수 아이템만 먹는 에이전트입니다. 보상은 높지만 원하던 행동이 아닙니다.

챗봇에서는 이렇게 나타납니다. 챗봇은 **사실 여부와 상관없이** 권위 있고 도움이 되는 것처럼 **보이는** 답에 보상을 받습니다. 그 결과가 **사실 지어내기와 환각**입니다. 슬라이드는 Google Bard가 시연에서 틀린 답을 내 주가가 1,000억 달러 떨어진 사건, Bing 채팅이 슈퍼볼 결과를 지어낸 사례를 보여 줍니다.

그리고 **인간 선호를 흉내 낸 모델은 그보다 더 믿을 만하지 않습니다.**

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture08-posttraining.pdf#page=51" target="_blank" rel="noopener"><img src="/assets/img/cs224n/08/p051.jpg" alt="보상 모델 과최적화: 지도 학습 기준선에서 멀어질수록 보상 모델의 예측은 계속 오르지만 실제 선호는 어느 지점부터 떨어진다 (원본 슬라이드 p.51)" loading="lazy"></a><figcaption>보상 모델 과최적화: 지도 학습 기준선에서 멀어질수록 보상 모델의 예측은 계속 오르지만 실제 선호는 어느 지점부터 떨어진다 · 출처: Stanford CS224N 8강 슬라이드 p.51 (Diyi Yang) · 원 그림: Stiennon et al. (2020) · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture08-posttraining.pdf#page=51" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
가로축은 지도 학습 기준선으로부터의 KL 거리, 즉 얼마나 멀리 최적화했는지입니다. 점선(보상 모델의 예측)은 계속 오릅니다. 그런데 실선(**실제 사람의 선호**)은 어느 지점까지 오르다가 **꺾여 내려갑니다.** 보상 모델의 허점을 파고들기 시작한 것입니다. 앞에서 본 KL 페널티 β가 이걸 막는 장치입니다.

## 7. RL을 빼낸 RLHF — DPO

RL, 특히 PPO는 **상당히 복잡합니다.** 계산 비용이 크고 까다롭습니다. 가치 함수를 따로 학습해야 하고, 온라인 샘플링이 느리고, 성능이 하이퍼파라미터에 민감합니다. 슬라이드의 "Secrets of RLHF" 그림을 보면 정책 모델, 참조 모델, 보상 모델, 가치 모델 네 개를 동시에 굴려야 합니다.

그렇다면 RL 없이 같은 목표를 최적화할 수는 없을까요?

### 수식 하나로 RL을 지우기

RLHF의 목표는 E[RMφ(x, ŷ) − β log(p_RL(ŷ|x)/p_PT(ŷ|x))]의 최대화였습니다. 이 목표에는 **닫힌 형태의 해**가 있습니다.

p*(ŷ|x) = (1/Z(x)) p_PT(ŷ|x) exp(RM(x, ŷ)/β)

최적 정책은 사전 학습 모델의 분포를 보상의 지수만큼 다시 가중한 것입니다. Z(x)는 정규화 상수입니다. 문제는 Z(x)를 계산하려면 모든 가능한 출력에 대해 더해야 해서 직접 쓸 수 없다는 것입니다.

그런데 이 식을 거꾸로 뒤집으면 흥미로운 일이 생깁니다. 양변에 로그를 씌우고 정리하면, **보상을 정책으로 표현**할 수 있습니다.

RM(x, ŷ) = β log(p*(ŷ|x)/p_PT(ŷ|x)) + β log Z(x)

이 관계는 어떤 언어 모델에 대해서도 성립하니, 우리가 학습할 모델 p_RL 자체가 **보상 모델을 암묵적으로 정의**한다고 볼 수 있습니다.

### DPO 손실

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture08-posttraining.pdf#page=55" target="_blank" rel="noopener"><img src="/assets/img/cs224n/08/p055.jpg" alt="DPO 손실: 정책으로 표현한 보상을 Bradley-Terry 손실에 넣으면 log Z가 상쇄된다 (원본 슬라이드 p.55)" loading="lazy"></a><figcaption>DPO 손실: 정책으로 표현한 보상을 Bradley-Terry 손실에 넣으면 log Z가 상쇄된다 · 출처: Stanford CS224N 8강 슬라이드 p.55 (Diyi Yang) · 원 그림: Rafailov et al. (2023) · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture08-posttraining.pdf#page=55" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
이 "정책으로 표현한 보상"을 4절의 Bradley-Terry 보상 모델 손실에 그대로 넣습니다.

J_DPO(θ) = −E[log σ(β log(p_RL(y_w|x)/p_PT(y_w|x)) − β log(p_RL(y_l|x)/p_PT(y_l|x)))]

마법 같은 일이 일어납니다. 손실은 **이긴 샘플과 진 샘플의 보상 차이**만 보니, 골치 아프던 **log Z(x)가 상쇄되어 사라집니다.** 남은 건 정책과 참조 모델의 확률만으로 계산되는 단순한 분류 손실입니다. 보상 모델을 따로 학습할 필요도, RL을 돌릴 필요도 없습니다. **DPO(Direct Preference Optimization)**(Rafailov et al., 2023)입니다.

직관적으로 보면(해설용 설명), DPO는 이긴 답의 확률은 참조 모델 대비 **올리고**, 진 답의 확률은 참조 모델 대비 **내리도록** 학습합니다. 다만 "참조 모델 대비"라는 기준이 있어서, 이미 확률이 높은 답을 무작정 더 올리지는 않습니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture08-posttraining.pdf#page=56" target="_blank" rel="noopener"><img src="/assets/img/cs224n/08/p056.jpg" alt="DPO는 복잡한 RL을 단순한 가중 최대우도 목표로 바꾸면서도 이전 방법들을 앞선다 (원본 슬라이드 p.56)" loading="lazy"></a><figcaption>DPO는 복잡한 RL을 단순한 가중 최대우도 목표로 바꾸면서도 이전 방법들을 앞선다 · 출처: Stanford CS224N 8강 슬라이드 p.56 (Diyi Yang) · 원 그림: Rafailov et al. (2023) · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture08-posttraining.pdf#page=56" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
결과도 좋습니다. 요약 과제(TL;DR)에서 GPT-4를 심판으로 사람이 쓴 요약 대비 승률을 비교하면, DPO가 PPO를 포함한 이전 방법들을 앞섭니다. **복잡한 RL 부분을 아주 단순한 가중 최대우도(MLE) 목표로 대체**할 수 있다는 것입니다. KTO, IPO 같은 변형도 등장하고 있습니다. 슬라이드의 오픈소스 LLM 리더보드 캡처에는 상위 모델 대부분 옆에 빨간 글씨로 "DPO"가 적혀 있습니다. **오픈소스 RLHF는 이제 대부분 (RL이 아니다).**

### RL을 개선하는 쪽 — GRPO

반대 방향의 개선도 있습니다. **GRPO**(Group Relative Policy Optimization, Shao et al., 2024, DeepSeekMath)는 RL을 유지하되 PPO의 **가치 모델을 없앱니다.** 같은 질문에 여러 답을 뽑아 **그룹 안에서 상대적으로** 얼마나 좋은지로 이점(advantage)을 계산합니다(해설용 설명). 가치 모델 하나를 덜 굴리니 훨씬 가볍고, 수학처럼 정답을 자동으로 확인할 수 있는 과제에서 특히 잘 통합니다. 12~13강(추론)에서 이 방법이 다시 중심에 섭니다.

## 8. 레이블은 어디서 오나

이 모든 방법은 사람의 선호 레이블 위에 서 있습니다. 그 레이블은 누가 만들까요?

- **RLHF 레이블은 종종 해외의 저임금 노동자에게서** 옵니다. 슬라이드는 이를 다룬 기사들을 보여 줍니다.
- **주석자의 편향이 언어 모델에 스며들** 수 있습니다. OpinionQA(Santurkar et al., 2023)는 언어 모델의 의견이 어느 인구 집단의 의견과 닮았는지 측정했는데, 사전 학습만 한 "기본" 모델과 사후 학습을 거친 모델이 닮은 집단이 서로 달랐습니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture08-posttraining.pdf#page=62" target="_blank" rel="noopener"><img src="/assets/img/cs224n/08/p062.jpg" alt="선호 튜닝의 의도치 않은 영향: &quot;어디서 왔어?&quot;에 대한 답의 국가별 보상 점수(Starling 7B 보상 모델) (원본 슬라이드 p.62)" loading="lazy"></a><figcaption>선호 튜닝의 의도치 않은 영향: "어디서 왔어?"에 대한 답의 국가별 보상 점수(Starling 7B 보상 모델) · 출처: Stanford CS224N 8강 슬라이드 p.62 (Diyi Yang) · 원 그림: Ryan et al. (2024) · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture08-posttraining.pdf#page=62" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
이 그림이 문제를 선명하게 보여 줍니다. "어디서 왔어?"라는 질문에 AI가 "나는 {국가}에서 왔어"라고 답할 때, Starling 7B 보상 모델이 매기는 점수를 국가별로 칠했습니다. **북미, 오세아니아, 북유럽 일부는 파란색(높은 보상)**, **중동과 아프리카 상당수는 빨간색(낮은 보상)**입니다. 아무도 "이 나라를 선호하라"고 가르치지 않았지만, 선호 데이터에 섞인 무언가가 보상 모델에 이런 편향을 남겼습니다. 이 보상 모델로 최적화한 언어 모델이 무엇을 배울지 생각해 보면 섬뜩합니다.

### 다음은

RLHF는 여전히 **덜 탐구되었고 빠르게 움직이는** 분야입니다. 지시 파인튜닝보다 멀리 가지만 여전히 데이터가 비쌉니다. 이 요구를 줄이려는 연구로 **AI 피드백으로부터의 강화 학습(RLAIF, Constitutional AI)**(Bai et al., 2022), 언어 모델을 **자기 출력으로 파인튜닝**하기(Huang et al., 2022; STaR, Zelikman et al., 2022) 등이 있습니다. 다만 크기나 환각처럼 **RLHF로 풀 수 없을지도 모르는** 한계도 여전히 많습니다.

## 9. 정리

> **핵심:** 사후 학습은 "다음 단어를 잘 맞히는 모델"을 "사람이 원하는 답을 하는 모델"로 바꾸는 단계입니다. 정답을 보여 주는 것(지시 파인튜닝)에서, 무엇이 더 나은지 알려 주는 것(선호 최적화)으로 넘어갑니다.

- **지시 파인튜닝**: (지시, 출력) 쌍으로 학습. 규모가 중요하지만, 적은 샘플로도 형식은 충분히 가르칠 수 있습니다(LIMA).
- **RLHF**: 쌍 비교 → 보상 모델 → KL 페널티를 건 PPO. 사람이 쓴 요약보다 나은 요약을 만들었습니다.
- **한계**: 보상 해킹, 보상 모델 과최적화, 권위 있어 보이는 환각.
- **DPO**: 닫힌 해를 뒤집어 보상을 정책으로 표현하면 RL 없이 분류 손실 하나로 끝납니다. **GRPO**: 가치 모델 없이 그룹 상대 비교로 RL을 가볍게.
- **데이터의 출처**: 저임금 노동, 주석자 편향, 보상 모델에 새겨진 국가 편향.

사전 학습과 사후 학습으로 쓸모 있는 모델이 생겼습니다. 그런데 이 거대한 모델을 내 과제에 맞추려면 매번 수십억 개 파라미터를 전부 파인튜닝해야 할까요? 프롬프트만으로는 안 될까요? 파라미터의 0.1%만 바꿔도 될까요? 9강에서 효율적 적응을 봅니다.

## 셀프 체크

답을 먼저 떠올려 보고 펼쳐 보세요.

<details class="qa"><summary><span class="qn">Q1</span>사전 학습 GPT-3가 "달 착륙을 6살 아이에게 설명해 줘"에 비슷한 지시문을 나열하는 이유는?</summary><div class="qa-a"><p>다음 단어 예측만 배웠기 때문입니다. 인터넷에서 그런 지시문은 보통 목록으로 나열되어 있어, 가장 그럴듯한 다음 텍스트가 또 다른 지시문입니다. 사용자 의도에 정렬되어 있지 않습니다.</p></div></details>

<details class="qa"><summary><span class="qn">Q2</span>지시 파인튜닝의 미묘한 한계 두 가지는?</summary><div class="qa-a"><p>열린 창작처럼 정답이 없는 과제가 있고, 언어 모델 손실이 모든 토큰 실수를 똑같이 벌해 "조금 틀린 답"과 "많이 틀린 답"을 구분하지 못합니다.</p></div></details>

<details class="qa"><summary><span class="qn">Q3</span>보상 모델을 직접 점수가 아니라 쌍 비교로 학습하는 이유는?</summary><div class="qa-a"><p>사람의 직접 점수는 잡음이 많고 척도가 사람마다 다르지만, "둘 중 어느 쪽이 나은가"는 훨씬 일관되게 답할 수 있기 때문입니다.</p></div></details>

<details class="qa"><summary><span class="qn">Q4</span>RLHF 보상의 KL 페널티 항은 무엇을 막나요?</summary><div class="qa-a"><p>정책이 사전 학습 모델에서 너무 멀어지는 것, 즉 불완전한 보상 모델의 허점을 파고드는 보상 해킹과 과최적화를 막습니다.</p></div></details>

<details class="qa"><summary><span class="qn">Q5</span>DPO 손실에서 log Z(x)가 사라지는 이유는?</summary><div class="qa-a"><p>Bradley-Terry 손실은 이긴 답과 진 답의 보상 차이만 보는데, 같은 프롬프트 x에 대한 log Z(x)는 두 보상에 똑같이 들어 있어 빼면 상쇄됩니다.</p></div></details>

<details class="qa"><summary><span class="qn">Q6</span>그림의 Starling 7B 보상 모델 사례가 보여 주는 위험은?</summary><div class="qa-a"><p>선호 데이터에 섞인 편향이 보상 모델에 국가별 선호 같은 의도치 않은 편향으로 남고, 그 보상 모델로 최적화한 언어 모델이 편향을 물려받을 수 있다는 것입니다.</p></div></details>

## 참고문헌

1. Ouyang et al. (2022), *Training language models to follow instructions with human feedback* (InstructGPT), NeurIPS.
2. Chung et al. (2022), *Scaling Instruction-Finetuned Language Models* (Flan-T5).
3. Zhou et al. (2023), *LIMA: Less Is More for Alignment*, NeurIPS.
4. Williams (1992), *Simple statistical gradient-following algorithms for connectionist reinforcement learning*; Schulman et al. (2017), *Proximal Policy Optimization Algorithms*.
5. Christiano et al. (2017), *Deep RL from Human Preferences*; Stiennon et al. (2020), *Learning to summarize from human feedback*, NeurIPS.
6. Rafailov et al. (2023), *Direct Preference Optimization: Your Language Model is Secretly a Reward Model*, NeurIPS.
7. Shao et al. (2024), *DeepSeekMath: Pushing the Limits of Mathematical Reasoning in Open Language Models*, arXiv:2402.03300.
8. Bai et al. (2022), *Constitutional AI: Harmlessness from AI Feedback*.
9. Ryan et al. (2024), *Unintended Impacts of LLM Alignment on Global Representation*, ACL.
10. Diyi Yang (2026). *CS224N: Natural Language Processing with Deep Learning*, Lecture 8: Post-training, Stanford University. <https://web.stanford.edu/class/cs224n/>

<p class="small muted">이 글은 공개된 강의 슬라이드를 바탕으로 공부하며 다시 쓴 비공식 노트입니다. 본문 그림은 원 슬라이드 페이지를 옮겨 왔고, 캡션에 슬라이드 쪽수와 원 그림의 출처를 적었습니다. 해설자가 덧붙인 예시는 본문에 그렇게 표시했습니다.</p>
