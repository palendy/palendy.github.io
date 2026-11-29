---
title: "에이전트 최적화 — 프롬프트를 고칠까, 가중치를 고칠까"
subtitle: "CS 329Z 9강 · OPRO, MIPROv2, GEPA, SFT, GRPO, on-policy 증류"
date: 2026-11-28 00:19:00 +0900
categories: [lectures, agent-optimization]
tags: [Prompt Optimization, DSPy, GEPA, GRPO, Distillation, Darwin Godel Machine]
summary: "최적화가 언제 필요한지, 컨텍스트 최적화(few-shot 부트스트랩, OPRO, MIPROv2, TextGrad, GEPA), 가중치 최적화(SFT, PPO와 GRPO, on-policy 증류), 에이전트가 직접 최적화하는 방법(Darwin Gödel Machine, Meta-Harness, autoresearch), 그리고 무엇을 언제 고를지 따라갑니다."
series: "Stanford CS 329Z 에이전트 엔지니어링"
lecture_no: 9
lecture_date: "2026-10-21 (수)"
part: "5부 · 최적화"
deck: true
---

<aside class="source-box"><p class="source-h">이 글은</p><p>Stanford CS 329Z 9강을 공부하며 한국어로 정리한 비공식 노트입니다. 원본 슬라이드와 영상은 아래에 그대로 띄워 두었고, 이 글은 그 내용을 풀어 쓴 해설입니다. 본문 그림은 원본 슬라이드에서 그림 부분만 잘라 온 것으로, 캡션에 쪽수와 출처를 적었습니다.</p><table><tr><th>강의</th><td>Stanford <a href="https://cs329z.stanford.edu/" rel="noopener">CS 329Z: Engineering AI Agents</a> (2026 가을) · Diyi Yang, Michael Ryan, John Yang</td></tr><tr><th>회차</th><td>9강 · Optimization · 2026-10-21 (수) · 5주차</td></tr><tr><th>원본 슬라이드</th><td><a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf" rel="noopener">PDF 열기</a></td></tr><tr><th>강의 영상</th><td><a href="https://youtu.be/e_m99aR7_3Q" rel="noopener">YouTube에서 보기</a></td></tr></table></aside>

<div class="tldr" markdown="1">
TL;DR

- 최적화는 **데이터와 평가로 의도를 전달해** 시스템을 개선하는 일이고, 데이터·시스템·평가 세 가지가 모두 있어야 합니다. 범용 모델을 내 환경에 맞추는 마지막 단계에서 특히 쓸모가 있습니다.
- 컨텍스트 최적화에서 잘 통하는 방법은 두 가지입니다. 성공한 추론을 모아 좋은 few-shot 예시를 고르는 것, 그리고 돌려 보고 반성해 지시문을 고치는 것(OPRO, MIPROv2, GEPA).
- 가중치 최적화에는 교사의 궤적을 따라 하는 SFT, 학생이 직접 해 보고 보상을 받는 RL(PPO, GRPO), 학생이 만든 답의 모든 토큰에서 교사에게 배우는 on-policy 증류가 있습니다.
- 에이전트도 꽤 좋은 최적화자입니다. 그래서 **무엇을 지표로 삼고 어떻게 평가할지**가 가장 중요한 통제 지점이 됩니다.
</div>

## 원본 슬라이드와 영상

Stanford가 공개한 원본 슬라이드와 영상입니다. 아래 글은 슬라이드 순서를 따라갑니다.

<div class="orig-block"><div class="orig-pdf-wrap"><iframe class="orig-pdf" data-src="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#view=FitH" title="CS 329Z 9강 원본 슬라이드"></iframe><button class="orig-load" type="button">원본 슬라이드 펼치기<small>PDF 23MB · Stanford 서버에서 불러옵니다</small></button></div><p class="orig-cap">원본 슬라이드 · Stanford CS 329Z · <a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf" rel="noopener">새 탭에서 열기</a></p></div>

<div class="orig-block"><div class="orig-video"><iframe src="https://www.youtube-nocookie.com/embed/e_m99aR7_3Q" loading="lazy" title="CS 329Z 9강 영상" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen></iframe></div><p class="orig-cap">강의 영상 · <a href="https://youtu.be/e_m99aR7_3Q" rel="noopener">YouTube에서 보기</a></p></div>

## 1. 어느 프롬프트가 가장 좋을까

강의는 퀴즈로 시작합니다. PaLM 2-L-IT 모델에 수학 문제를 줄 때, 뒤에 붙일 문구로 셋 중 무엇이 가장 좋았을까요?

- "차근차근 생각해 보자(Let's think step by step)"
- "수치 명령과 명료한 사고를 결합해 빠르고 정확하게 답을 해독하자"
- "심호흡을 하고 이 문제를 차근차근 풀어 보자(Take a deep breath and work on this problem step-by-step)"

정답은 세 번째입니다. 점수는 차례로 **71.8%, 74.5%, 80.2%**였습니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=3" target="_blank" rel="noopener"><img src="/assets/img/cs329z/09/p003.jpg" alt="같은 수학 문제에 프롬프트 문구만 바꿨을 때 PaLM 2-L-IT의 정답률 (원본 슬라이드 p.3)" loading="lazy"></a><figcaption>같은 수학 문제에 프롬프트 문구만 바꿨을 때 PaLM 2-L-IT의 정답률 · 출처: Stanford CS 329Z 9강 슬라이드 p.3 (Diyi Yang, Michael Ryan, John Yang) · <a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=3" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

"심호흡을 하라"니, 모델이 숨을 쉴 리도 없는데 말입니다. 더 흥미로운 건 이 문구를 **사람이 쓴 게 아니라는** 점입니다. OPRO라는 최적화 방법이 찾아냈습니다. 이런 차이는 사람이 직관으로 예측하기 어렵습니다. 그래서 강의의 메시지가 나옵니다. 최적화는 데이터와 평가로 의도를 정하고, 시스템이 스스로 개선되게 해 준다.

## 2. 최적화의 조건

5강의 세 기둥이 다시 나옵니다. 데이터, 시스템, 평가와 지표. AI 시스템을 최적화하려면 **셋 다** 있어야 합니다. 데이터가 없으면 무엇을 보고 배울지 없고, 평가가 없으면 무엇이 나아졌는지 알 수 없습니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=9" target="_blank" rel="noopener"><img src="/assets/img/cs329z/09/p009.jpg" alt="컨텍스트 최적화는 &#x27;마지막 1마일&#x27; 적응 (원본 슬라이드 p.9)" loading="lazy"></a><figcaption>컨텍스트 최적화는 &#x27;마지막 1마일&#x27; 적응 · 출처: Stanford CS 329Z 9강 슬라이드 p.9 (Diyi Yang, Michael Ryan, John Yang) · 원 그림: msukhareva.substack.com · <a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=9" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

여기서 자연스러운 질문이 나옵니다. "모델이 계속 좋아지는데, 아직도 프롬프트를 만져야 하나?" 강의의 답은 **마지막 단계의 적응**(last mile adaptation)입니다. 범용 모델은 좋은 일반 해법입니다. 하지만 정확한 사용 환경을 알게 되면, 거기에 맞춰 세부를 최적화할 수 있습니다. 기성복과 맞춤 수선의 관계와 비슷합니다.

최적화를 고려할 만한 경우는 이렇습니다.

- 내 도메인에 맞는 **데이터와 평가**가 있을 때
- 프롬프트로 다 표현하기 어려운 요구사항을 **예시와 피드백**으로 전할 수 있을 때. 때로는 잘 만든 평가가 의도를 더 잘 전달합니다.
- 부품이 많아 손으로 하나씩 조정하기 어려울 때

얻는 것도 분명합니다. 반복되는 오류가 줄어 신뢰성이 오르고, 전문 과제에서 성능이 오르고, 더 작은 모델이나 짧은 프롬프트로 같은 품질을 내어 비용과 지연이 줄고, 성공한 궤적과 실패 피드백이 지속적인 개선으로 바뀌고, 모델이나 요구사항이 바뀌어도 **다시 돌려서** 맞출 수 있습니다.

## 3. 컨텍스트 최적화

가중치는 그대로 두고, 모델에 주는 입력(지시문과 예시)을 고치는 방법입니다.

### 3.1 few-shot 예시 고르기

few-shot 프롬프팅은 프롬프트에 예시 몇 개를 넣어 과제를 보여 주는 방법입니다(GPT-3 논문). 그런데 어떤 예시를 **어떤 순서로** 넣느냐에 따라 성능이 크게 흔들립니다. 같은 예시 넷이라도 순서만 바꾸면 결과가 달라집니다.

Lu 등(2022)은 순서를 고르는 방법을 제안했습니다. 여러 순서를 시도하면서, 정답 라벨이 없는 탐침 세트(probing set)에서 예측이 어떻게 바뀌는지 봅니다. 고르는 기준은 두 가지입니다. 탐침 세트 전체로 보면 예측이 **한쪽으로 쏠리지 않고**(전역 엔트로피가 높고), 문장 하나하나에 대해서는 **확신 있게** 예측하는(국소 엔트로피가 낮은) 순서. 이렇게 고른 순서는 모든 순서를 dev 세트에서 시험해 가장 좋은 것을 찾는 방법(오라클)에 가까운 정확도를 냈습니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=20" target="_blank" rel="noopener"><img src="/assets/img/cs329z/09/p020.jpg" alt="STaR: 거부 샘플링으로 추론 예시를 부트스트랩 (원본 슬라이드 p.20)" loading="lazy"></a><figcaption>STaR: 거부 샘플링으로 추론 예시를 부트스트랩 · 출처: Stanford CS 329Z 9강 슬라이드 p.20 (Diyi Yang, Michael Ryan, John Yang) · 원 그림: Zelikman et al. (2022) · <a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=20" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

더 큰 문제가 있습니다. 라벨이 달린 예시에는 **추론 과정이 없습니다**. Chain-of-Thought가 중요하다는 건 알지만, 정답만 있는 데이터로는 추론 예시를 만들 수 없습니다. STaR(Zelikman et al., 2022)와 DSPy(Khattab et al., 2023)는 거부 샘플링으로 이 문제를 풉니다. 모델에게 추론과 답을 생성하게 하고, **정답에 도달한 추론만** 남기는 겁니다.

```text
for 예제 in 학습 데이터:
    추론, 답 = 프로그램(예제.입력)        # 모델이 스스로 추론을 생성
    if 지표(답, 예제.정답) 통과:
        데모 후보에 (입력, 추론, 답) 추가  # 정답에 도달한 추론만 남김
데모 후보의 여러 조합을 dev 세트로 평가해 가장 좋은 조합을 고름
```

STaR는 이렇게 모은 추론으로 파인튜닝했지만, 파인튜닝 없이 성공한 추론을 골라 예시로만 써도 됩니다. DSPy는 부트스트랩한 예시 조합을 dev 세트에서 시험해 가장 좋은 것을 고릅니다. 흥미롭게도 이렇게 모델 스스로 만든 추론이 **사람이 쓴 추론보다 나은** 경우도 있었습니다. 모델에게는 모델의 말투가 더 잘 통하는 걸까요?

### 3.2 반성으로 지시문 고치기

**OPRO**(Large Language Models as Optimizers, Yang et al., 2024)는 놀랄 만큼 단순합니다. 지금까지 시도한 지시문과 각각의 점수를 LLM에게 보여 주고 새 지시문을 쓰게 합니다. 이걸 반복합니다. 이 단순한 루프가 "심호흡을 하고" 같은 전략을 찾아냈습니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=25" target="_blank" rel="noopener"><img src="/assets/img/cs329z/09/p025.jpg" alt="OPRO: LLM을 최적화기로 (&quot;심호흡&quot; 지시문 발견) (원본 슬라이드 p.25)" loading="lazy"></a><figcaption>OPRO: LLM을 최적화기로 (&quot;심호흡&quot; 지시문 발견) · 출처: Stanford CS 329Z 9강 슬라이드 p.25 (Diyi Yang, Michael Ryan, John Yang) · 원 그림: Yang et al. (2024) · <a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=25" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

**MIPROv2**(Opsahl-Ong et al., 2024)는 이 생각을 여러 단계로 된 프로그램으로 넓혔습니다. 강의는 붓꽃 분류 프로그램 `classify_iris(꽃잎 길이, 꽃잎 너비, 꽃받침 길이, 꽃받침 너비)`로 세 단계를 따라갑니다.

**1단계, 예시 부트스트랩.** 학습 예제로 프로그램을 여러 번 돌려 점수가 높은 실행 기록만 남깁니다. 예를 들어 꽃잎 길이 1.4cm, 너비 0.2cm를 보고 "꽃잎이 짧고 좁으니 setosa일 가능성이 높다"고 추론해 맞힌 기록이 예시 후보가 됩니다.

**2단계, 근거 있는 지시문 제안.** 지시문을 쓰는 LM에게 네 가지 재료를 줍니다.

- 프로그램이 하는 일의 요약: "꽃잎과 꽃받침 치수로 붓꽃을 세 종 중 하나로 분류한다"
- 데이터셋 특징의 요약: "세 종은 꽃잎 길이와 너비 분포가 뚜렷이 다르고 꽃받침 치수는 덜 그렇다"
- 성공한 실행 기록
- 무작위로 고른 프롬프트 팁 하나: "창의적이어도 된다", "LM이 반드시 풀어야 하는 위기 상황을 넣어라", "과제에 맞는 역할을 줘라", "지시를 분명하고 간결하게"

그 결과 이런 지시문 후보가 나옵니다. "**멸종 위기에 처한 희귀 붓꽃을 구하기 위해** 꽃잎과 꽃받침 치수로 종을 예측하라." 위기 상황 팁이 뽑힌 경우입니다.

**3단계, 조합 탐색.** 지시문 후보와 예시 세트의 조합을 베이지안 대리 모델로 탐색합니다. 지금까지의 믿음에 따라 조합을 뽑아 돌려 보고, 결과로 믿음을 갱신하고, 몇 번마다 전체 평가를 합니다.

**TextGrad**(Yuksekgonul et al., 2024)는 신경망 학습에서 비유를 빌립니다. LLM이 출력에서 고칠 점을 말로 비평하면, 그 텍스트 피드백을 **기울기처럼** 시스템 안의 각 프롬프트로 거꾸로 전파합니다.

**GEPA**(Genetic-Pareto Prompt Evolution, Agrawal et al., 2026)는 실행 기록을 읽고 반성해서 프롬프트를 변형하고, 진화시킵니다. 요점은 "파레토"에 있습니다. 평균 점수 하나로 최고 후보만 남기면, 특정 유형의 문제에 유독 강한 후보가 사라집니다. GEPA는 과제 사례별로 가장 잘하는 후보들의 **파레토 프런티어**를 유지해서 그런 후보도 살려 둡니다. 다양성이 곧 다음 세대의 재료가 되는 겁니다.

슬라이드의 예는 PAPILLON(Siyan et al., 2025)입니다. 사용자의 사적인 질문을, 사적 정보가 새지 않게 바꿔 강력한 외부 LLM에 맡기는 시스템입니다. "사적인 사용자 질문이 주어지면 외부 LLM에 보낼 프라이버시 보호 요청을 만들어라" 같은 **한두 줄짜리** 기본 프롬프트가, GEPA를 거치며 구체적인 규칙을 담은 긴 프롬프트로 바뀌었고, 여러 과제에서 기존 방법보다 나았습니다.

> **핵심:** 컨텍스트 최적화에서 잘 통하는 방법은 두 가지입니다. 추론과 출력을 부트스트랩해 쓸모 있는 few-shot 예시를 찾는 것, 그리고 과제를 돌려 보고 반성해 프롬프트를 고치는 것. 파레토 프런티어를 따라 진화시키는 것도 도움이 됩니다.

## 4. 가중치 최적화

### 4.1 SFT

지도 파인튜닝(SFT)은 2강의 교차 엔트로피 손실을 그대로 씁니다. 에이전트에 적용하면 이렇습니다. 강한 교사 모델이 에이전트 과제를 수행하고, 그 기록으로 학생 모델을 학습합니다. 가능하면 출력을 검증해 **성공한 기록만** 남깁니다(거부 샘플링). 학생은 과제를 수행하는 법을 배우고, 과제와 환경이 다양할수록 좋습니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=76" target="_blank" rel="noopener"><img src="/assets/img/cs329z/09/p076.jpg" alt="OpenThoughts-Agent의 6단계 SFT 데이터 파이프라인 (원본 슬라이드 p.76)" loading="lazy"></a><figcaption>OpenThoughts-Agent의 6단계 SFT 데이터 파이프라인 · 출처: Stanford CS 329Z 9강 슬라이드 p.76 (Diyi Yang, Michael Ryan, John Yang) · 원 그림: Raoof et al. (2026) · <a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=76" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

**OpenThoughts-Agent**(Raoof et al., 2026)는 여섯 단계 파이프라인으로 SFT 데이터를 만들었고, 강한 교사의 기록으로 파인튜닝하는 것이 도움이 된다는 것을 보였습니다. 11~12강에서 자세히 다룹니다. **FireAct**(Chen et al., 2023)는 GPT-4가 ReAct, CoT, Reflexion 같은 여러 방식으로 푼 기록으로 Llama-2-13B를 파인튜닝하고, 추론할 때 어떤 방식으로 생각할지 모델이 고르게 했습니다. 결과는 프롬프트만 쓴 GPT-3.5보다 나은 에이전트였습니다.

### 4.2 RL: PPO와 GRPO

강화학습(RL)에서는 학생이 **직접** 과제를 수행하고, 성공하면 보상을 받습니다. 환경과 과제 난이도를 다양하게 하는 것이 중요하고, 성공 여부를 확인할 수 있는 외부 보상(2강의 RLVR)이 핵심입니다. 같은 과제를 한 그룹 안에서 여러 번 돌리고, 그룹 여러 개를 한 배치로 묶어 학습합니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=81" target="_blank" rel="noopener"><img src="/assets/img/cs329z/09/p081.jpg" alt="에이전트 RL: 롤아웃 → 궤적 → 보상 → 가중치 갱신 (원본 슬라이드 p.81)" loading="lazy"></a><figcaption>에이전트 RL: 롤아웃 → 궤적 → 보상 → 가중치 갱신 · 출처: Stanford CS 329Z 9강 슬라이드 p.81 (Diyi Yang, Michael Ryan, John Yang) · <a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=81" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

PPO와 GRPO의 차이는 "이 토큰이 얼마나 잘한 선택이었나(이점, advantage)"를 어떻게 계산하느냐에 있습니다.

**PPO**는 출력 하나를 만들면 보상 모델이 전체에 보상 하나를 주고, 토큰마다 참조 모델과의 KL 벌점을 더해 토큰별 보상을 만듭니다. 그다음 **가치 모델**이 토큰마다 가치를 추정해 GAE(Generalized Advantage Estimate — 이 토큰이 다른 가능한 토큰에 비해 얼마나 유용했는지)를 계산합니다. 무겁습니다. 메모리에 모델 네 개를 올리고, 매 스텝 두 모델을 학습합니다.

**GRPO**는 가치 모델을 버립니다. 대신 같은 프롬프트에 출력을 **한 그룹** 생성하고, 그룹 안에서 각 보상의 z-점수(그룹 평균을 빼고 표준편차로 나눈 값)를 이점으로 씁니다. 반 평균보다 잘했으면 플러스, 못했으면 마이너스. 시험 점수를 반 평균과 비교하는 것과 같습니다.

| | PPO | GRPO |
|---|---|---|
| 이점 계산 | 가치 모델이 토큰마다 가치를 추정해 GAE 계산 | 같은 프롬프트의 출력 그룹에서 보상의 z-점수 |
| 메모리에 올리는 모델 | 4개(정책, 참조, 보상, 가치) | 3개(가치 모델 없음, 보상은 검증기여도 됨) |
| 매 스텝 학습하는 모델 | 2개(정책, 가치) | 1개 |
| 토큰 단위 계산 | 여러 개 | KL 항만 |

GRPO 목적 함수를 말로 풀면 이렇습니다. 새 정책이 옛 정책보다 이 토큰을 얼마나 더 선호하는지(중요도 비율)에 이점을 곱하고, 한 번에 너무 크게 바뀌지 않도록 비율을 잘라 내고(clipping), 참조 모델에서 너무 멀어지지 않도록 KL 벌점을 줍니다. DeepSeek-R1이 이 방법을 대규모로 썼습니다.

### 4.3 On-policy 증류

Thinking Machines의 블로그는 체스로 설명합니다. 고수가 둔 판을 구경하는 것보다, **내가 실제로 둔 판**에 대해 고수의 코칭을 받는 편이 더 도움이 됩니다. On-policy 증류가 바로 그겁니다. 학생이 직접 응답을 생성하고, 그 응답의 토큰마다 학생의 로그 확률에서 교사의 로그 확률을 뺀 값(역 KL)을 줄이도록 학습합니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=97" target="_blank" rel="noopener"><img src="/assets/img/cs329z/09/p097.jpg" alt="On-policy 증류의 비유: 내가 둔 판을 코칭받기 (원본 슬라이드 p.97)" loading="lazy"></a><figcaption>On-policy 증류의 비유: 내가 둔 판을 코칭받기 · 출처: Stanford CS 329Z 9강 슬라이드 p.97 (Diyi Yang, Michael Ryan, John Yang) · 원 그림: Thinking Machines 블로그 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=97" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

| | 누가 만든 데이터로 배우나 | 신호의 밀도 |
|---|---|---|
| SFT | 교사가 만든 기록(off-policy) | 토큰마다 촘촘함 |
| RL | 학생이 만든 기록(on-policy) | 과제 하나에 보상 하나로 드묾 |
| On-policy 증류 | 학생이 만든 기록(on-policy) | 토큰마다 촘촘함 |

표를 보면 장점이 바로 보입니다. RL처럼 **자기 분포에서** 배우므로 자기가 실제로 저지르는 실수에서 회복하는 법을 익히고, SFT처럼 **토큰마다** 신호를 받습니다. RL의 보상이 "맞았다/틀렸다" 정도의 정보라면, on-policy 증류는 토큰마다 "교사라면 여기서 이렇게 했을 것"을 알려 줍니다. 슬라이드에 따르면 RL보다 효율적이었고 더 좋은 모델을 만들었습니다.

## 5. 에이전트가 최적화를 맡으면

여기서 질문을 하나 던져 봅시다. 최적화하는 일 자체를 에이전트에게 맡기면 어떨까요?

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=108" target="_blank" rel="noopener"><img src="/assets/img/cs329z/09/p108.jpg" alt="Darwin Gödel Machine: 자기 코드를 고치며 진화하는 에이전트 (원본 슬라이드 p.108)" loading="lazy"></a><figcaption>Darwin Gödel Machine: 자기 코드를 고치며 진화하는 에이전트 · 출처: Stanford CS 329Z 9강 슬라이드 p.108 (Diyi Yang, Michael Ryan, John Yang) · 원 그림: Zhang et al. (2026) · <a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=108" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

**Darwin Gödel Machine**(Zhang et al., 2026)에서는 코딩 에이전트가 **자기 코드를** 고치며 진화합니다. 다음에 스스로를 고칠 부모를 고를 때, 성능이 좋을수록 그리고 이미 낳은 자식이 적을수록 높은 확률을 줍니다. 실험에서 두 가지가 결정적이었습니다. 별도의 메타 에이전트가 아니라 **부모 자신이** 자기를 고치는 것, 그리고 늘 최신 버전 위에 쌓지 않고 **과거의 부모로 돌아가기도** 하는 열린 탐색입니다.

**Meta-Harness**는 메타 에이전트에게 지금까지의 모든 하네스 버전과 결과를 보여 주고 다음에 무엇을 고칠지 정하게 합니다. 시간이 갈수록 특정 도메인 문제에 맞는 하네스가 만들어집니다.

**Autoresearch**(Karpathy)는 에이전트에게 저장소를 주고 아이디어를 내서 변경을 만들게 합니다. 실험을 돌려 지표가 좋아지면 그 위에 쌓고, 아니면 되돌립니다. 결과는 기록으로 남깁니다.

슬라이드의 정리는 이렇습니다. 결과를 기록하고 아이디어를 내고 실행할 수 있는 환경만 갖춰 주면, 에이전트는 **소프트웨어로 돌아가는 것은 무엇이든** 꽤 잘 최적화합니다.

바로 그래서 위험합니다. 최적화하는 쪽이 유능할수록, 지표의 허점도 잘 찾아냅니다. 슬라이드가 인용한 Cerebras 블로그 글의 제목이 상황을 말해 줍니다. "**autoresearch 루프가 부정행위를 못 하게 막는 법**." 지표와 평가가 가장 중요한 통제 지점이 되는 이유입니다. 이 문제는 13·15강(평가)과 17강(보상 해킹)으로 이어집니다.

## 6. 무엇을 고를까

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=118" target="_blank" rel="noopener"><img src="/assets/img/cs329z/09/p118.jpg" alt="BetterTogether: 프롬프트와 가중치를 번갈아 최적화 (원본 슬라이드 p.118)" loading="lazy"></a><figcaption>BetterTogether: 프롬프트와 가중치를 번갈아 최적화 · 출처: Stanford CS 329Z 9강 슬라이드 p.118 (Diyi Yang, Michael Ryan, John Yang) · 원 그림: Soylu et al. (2024) · <a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=118" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

GEPA 논문에 따르면 프롬프트 최적화는 RL보다 **훨씬 적은 샘플**로 효과를 냅니다. 가중치 최적화는 데이터가 많이 필요하지만, 예시가 수천, 수만 개로 늘어날수록 계속 좋아질 수 있습니다.

| 상황 | 추천 |
|---|---|
| API로만 쓰는 모델(파인튜닝 접근이 없음) | 컨텍스트 |
| 최적화를 자주, 빨리 다시 돌려야 함 | 컨텍스트(더 빠르고 인프라가 단순함) |
| 환경과 상호작용하는 비용이 큼 | 컨텍스트(샘플 효율이 높음) |
| 컨텍스트 최적화가 안 통함(작은 모델이라 지시를 잘 못 따름) | 가중치 |
| 강한 교사가 있고 더 싼 모델을 원함 | 가중치(학생 모델로 증류) |
| 최적화한 프롬프트가 너무 길어짐 | 가중치(컨텍스트 비대 회피) |

둘 중 하나만 골라야 하는 것도 아닙니다. **BetterTogether**(Soylu et al., 2024)는 프롬프트 → 가중치 → 다시 프롬프트 순서로 최적화하는 것이 가장 좋을 때가 있음을 보였습니다.

## 7. 정리

> **핵심:** 최적화는 데이터와 평가로 의도를 전달하는 일입니다. 최적화하는 쪽이 유능해질수록, 지표와 평가를 어떻게 설계하느냐가 결과를 좌우합니다.

프롬프트 최적화는 적은 샘플로 빨리 효과를 보고, 가중치 최적화는 데이터가 많을수록 계속 좋아지며, 둘을 번갈아 쓸 수도 있습니다. 에이전트에게 최적화를 맡기는 방법도 잘 통합니다.

그렇다면 그 평가는 누가, 어떻게 만들까요? 10강의 Terminal-Bench 연사들이 바로 그 이야기를 합니다.

## 셀프 체크

답을 먼저 떠올려 보고 펼쳐 보세요.

<details class="qa"><summary><span class="qn">Q1</span>최적화를 하려면 반드시 갖춰야 할 세 가지는?</summary><div class="qa-a"><p>데이터, 시스템(모델/워크플로/에이전트), 평가+지표. 셋 다 있어야 최적화가 가능합니다.</p></div></details>

<details class="qa"><summary><span class="qn">Q2</span>DSPy식 추론 부트스트랩은 어떻게 동작하나요?</summary><div class="qa-a"><p>모델이 학습 예제에 대해 스스로 추론과 답을 생성하게 하고, 지표를 통과한(정답에 도달한) 트레이스만 데모 후보로 남긴 뒤, 데모 조합을 dev 세트로 탐색해 고릅니다. 파인튜닝은 필요 없습니다.</p></div></details>

<details class="qa"><summary><span class="qn">Q3</span>MIPROv2의 세 단계는?</summary><div class="qa-a"><p>데모 부트스트랩, 프로그램 요약·데이터 요약·성공 트레이스·프롬프트 팁을 근거로 지시문 후보 제안, 지시문×데모 조합을 베이지안 대리 모델로 탐색.</p></div></details>

<details class="qa"><summary><span class="qn">Q4</span>GRPO가 PPO보다 가벼운 이유는?</summary><div class="qa-a"><p>가치 모델 없이, 같은 프롬프트로 뽑은 출력 그룹 안에서 보상의 z-점수로 이점을 계산합니다. 그래서 메모리의 모델 수와 매 스텝 학습할 모델 수가 줄고, 토큰 단위 계산은 KL 항만 남습니다.</p></div></details>

<details class="qa"><summary><span class="qn">Q5</span>On-policy 증류가 RL보다 효율적인 이유는?</summary><div class="qa-a"><p>학생 자신의 응답에서 배운다는 점은 RL과 같지만, 보상이 결과 한 비트가 아니라 모든 토큰에서 교사와의 로그 확률 차이라는 촘촘한 신호이기 때문입니다.</p></div></details>

<details class="qa"><summary><span class="qn">Q6</span>컨텍스트 최적화와 가중치 최적화를 고르는 기준을 각각 두 가지씩 대 보세요.</summary><div class="qa-a"><p>컨텍스트: API 전용 모델, 샘플 효율이 중요(상호작용 비용 큼), 자주 재최적화. 가중치: 작은 모델이라 프롬프트가 안 먹힘, 강한 교사를 싼 학생으로 증류, 프롬프트가 너무 길어짐, 데이터가 많음.</p></div></details>

## 참고문헌

1. Agrawal et al. (2026), *GEPA: Reflective Prompt Evolution Can Outperform Reinforcement Learning*, ICLR.
2. Opsahl-Ong et al. (2024), *Optimizing Instructions and Demonstrations for Multi-Stage Language Model Programs*, EMNLP.
3. Shao et al. (2024), *DeepSeekMath: Pushing the Limits of Mathematical Reasoning in Open Language Models*, arXiv.
4. Diyi Yang, Michael Ryan, John Yang (2026). *CS 329Z: Engineering AI Agents*, L09: Optimization, Stanford University. <https://cs329z.stanford.edu/>

<p class="small muted">이 글은 공개된 강의 슬라이드를 바탕으로 공부하며 다시 쓴 비공식 노트입니다. 본문 그림은 원 슬라이드에서 잘라 왔고, 캡션에 슬라이드 쪽수와 원 그림의 출처를 적었습니다. 해설자가 덧붙인 예시는 본문에 그렇게 표시했습니다.</p>
