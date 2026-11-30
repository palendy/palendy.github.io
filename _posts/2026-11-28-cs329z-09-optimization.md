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

Lu 등(2022)은 순서를 고르는 방법을 제안했습니다. 여러 순서를 시도하면서, 정답 라벨이 없는 탐침 세트(probing set)에서 예측이 어떻게 바뀌는지 봅니다. 고르는 기준은 두 가지입니다. 탐침 세트 전체로 보면 예측이 **한쪽으로 쏠리지 않고**(전역 엔트로피가 높고), 문장 하나하나에 대해서도 **지나치게 확신하지 않는**(국소 엔트로피가 높은) 순서. 논문은 두 기준 모두 엔트로피가 가장 높은 순서를 고릅니다. 이렇게 고른 순서는 모든 순서를 dev 세트에서 시험해 가장 좋은 것을 찾는 방법(오라클)에 가까운 정확도를 냈습니다.

<details class="deep">
<summary><span class="deep-tag">깊이 보기</span><span class="deep-t">예시 순서 고르기, 그림으로 따라가기</span><span class="deep-m">슬라이드 4장</span></summary>
<div class="deep-body">
<p>라벨 없는 탐침 세트로 '좋은 순서'를 어떻게 알아보는지, 엔트로피 두 개를 그림으로 봅니다.</p>
<div class="stepper">
<figure class="step"><a href="/assets/img/cs329z/09/slides/p015.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/09/slides/p015.jpg" alt="Lu 등의 탐침 세트 생성 과정 (원본 슬라이드 p.15)" loading="lazy"></a><figcaption><b class="step-t">탐침 세트 만들기</b><span class="cap-row"><span class="lbl">그림에서</span>왼쪽에서 학습 예제 4개(Train 1~4)를 여러 순서로 섞어 프롬프트를 만들고, 언어 모델(PLM)에게 이어서 쓰게 합니다(Generation 1 … N). 모델이 만들어 낸 "리뷰: …, 감정: …" 문장들을 모은 것이 오른쪽 탐침 세트입니다. 아래 문장: 학습 세트로 여러 순서를 시도하고, 그 순서가 탐침 세트의 라벨을 어떻게 바꾸는지 잰다. 탐침 세트의 정답 라벨은 버린다. 맨 아래에 GlobalE와 LocalE 식이 있습니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>포인트는 <b>정답 없이도</b> 순서를 평가한다는 것입니다. 모델이 직접 지어낸 문장들을 시험지로 쓰고, 그 시험지에 대해 모델이 어떤 라벨을 내는지만 봅니다. 별도의 dev 세트를 만들 필요가 없으니, 예시가 몇 개밖에 없는 few-shot 상황에 딱 맞습니다.</span><span class="src">원본 슬라이드 p.15 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=15" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/09/slides/p016.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/09/slides/p016.jpg" alt="전역 엔트로피 높음과 낮음 비교 (원본 슬라이드 p.16)" loading="lazy"></a><figcaption><b class="step-t">전역 엔트로피: 예측이 골고루 나오나</b><span class="cap-row"><span class="lbl">그림에서</span>왼쪽(전역 엔트로피 높음)에서 네 문장의 예측은 0, 1, 0, 1로 고르게 섞입니다. 오른쪽(전역 엔트로피 낮음)에서는 네 문장 모두 0입니다. 예시 문장은 "엔딩이 모두에게 혹평받았다", "여러 엔딩이 있다", "끝까지 앉아 있기 꽤 힘들다", "좋은 영화"입니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>"좋은 영화"까지 부정(0)으로 찍는 오른쪽은 문장을 보지 않고 <b>한쪽 답만 내는</b> 상태입니다. 어떤 순서는 모델을 이렇게 망가뜨립니다. 예를 들어 마지막 예시가 부정이면 다음 답도 부정으로 쏠리기 쉽습니다(해설용 예). 탐침 세트 전체에서 라벨이 고르게 나오는 순서가 이런 쏠림이 적은 순서입니다.</span><span class="src">원본 슬라이드 p.16 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=16" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/09/slides/p017.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/09/slides/p017.jpg" alt="국소 엔트로피 높음과 낮음 비교 (원본 슬라이드 p.17)" loading="lazy"></a><figcaption><b class="step-t">국소 엔트로피: 한 문장에 대해 얼마나 확신하나</b><span class="cap-row"><span class="lbl">그림에서</span>한 문장("엔딩이 모두에게 혹평받았다")에 대한 0과 1의 로그 확률 막대입니다. 왼쪽(국소 엔트로피 높음)은 두 막대가 비슷하고, 오른쪽(국소 엔트로피 낮음)은 0 쪽 막대만 큽니다. 아래: 탐침 세트 전체에서 평균을 냄.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>논문은 이 값도 <b>높은</b> 순서를 고릅니다. 모든 문장에 대해 한쪽으로 극단적으로 확신하는 순서는 모델이 제대로 행동하지 않는다는 신호로 본 것입니다. 두 엔트로피 모두 "모델이 한쪽으로 쏠렸나"를 다른 각도에서 재는 셈입니다.</span><span class="src">원본 슬라이드 p.17 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=17" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/09/slides/p018.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/09/slides/p018.jpg" alt="Lu 등의 실험 결과표 (원본 슬라이드 p.18)" loading="lazy"></a><figcaption><b class="step-t">결과</b><span class="cap-row"><span class="lbl">그림에서</span>SST-2부터 CB까지 11개 데이터셋에서 GPT-3 2.7B와 175B의 정확도입니다. 2.7B에서 예를 들면 SST-2는 기본 78.0, LocalE 81.0, GlobalE 80.2, 오라클 89.8이고, DBPedia는 기본 81.1, GlobalE 81.2, 오라클 85.4입니다. 175B의 SST-2는 기본 93.9, GlobalE 93.9, 오라클 94.7입니다. 아래 문장: 탐침 세트로 엔트로피를 재는 방법이 오라클 순서 정확도에 다가간다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>여기서 "기본"은 순서를 무작위로 골랐을 때의 평균입니다(해설용 풀이). 작은 모델(2.7B)일수록 엔트로피로 고른 효과가 큽니다. 큰 모델(175B)은 원래도 순서에 덜 흔들려서 고를 여지가 적습니다. 모델이 클수록 프롬프트 요령의 효과가 줄어드는 흔한 패턴과 같습니다.</span><span class="src">원본 슬라이드 p.18 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=18" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
</div>
<button class="deep-close" type="button">▴ 접기</button>
</div>
</details>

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

<details class="deep">
<summary><span class="deep-tag">깊이 보기</span><span class="deep-t">추론 부트스트랩: STaR와 DSPy</span><span class="deep-m">슬라이드 3장</span></summary>
<div class="deep-body">
<p>정답만 있는 데이터에서 추론 예시를 '캐내는' 방법을 원본 그림으로 봅니다.</p>
<div class="stepper">
<figure class="step"><a href="/assets/img/cs329z/09/slides/p019.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/09/slides/p019.jpg" alt="표준 프롬프팅과 CoT 프롬프팅 비교 (원본 슬라이드 p.19)" loading="lazy"></a><figcaption><b class="step-t">왜 추론 예시가 필요한가</b><span class="cap-row"><span class="lbl">그림에서</span>Chain-of-Thought 논문의 그림입니다. 왼쪽 표준 프롬프팅은 예시로 "테니스공 문제, 답은 11"만 보여 주고, 모델은 식당 사과 문제에 "답은 27"이라고 틀립니다(빨간 X). 오른쪽은 예시에 "로저는 공 5개로 시작했다. 2캔 × 3개 = 6개. 5 + 6 = 11" 같은 풀이를 붙였고, 모델도 "23 − 20 = 3, 3 + 6 = 9"로 풀어 맞힙니다. 위 문장: CoT가 중요하다는 건 알지만, few-shot용 라벨 예시에는 대개 추론이 없다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>가지고 있는 데이터는 보통 왼쪽 모양입니다. 문제와 정답만 있죠. 오른쪽 같은 풀이를 사람이 일일이 써 넣으려면 비쌉니다. 그래서 모델이 <b>스스로 풀이를 쓰게</b> 하고, 정답에 도달한 풀이만 골라 쓰자는 것이 다음 장들의 생각입니다.</span><span class="src">원본 슬라이드 p.19 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=19" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/09/slides/p021.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/09/slides/p021.jpg" alt="DSPy의 부트스트랩: 보관과 폐기 (원본 슬라이드 p.21)" loading="lazy"></a><figcaption><b class="step-t">DSPy: 파인튜닝 없이 거절 샘플링만</b><span class="cap-row"><span class="lbl">그림에서</span>위 줄은 입력 → 모델 → 추론과 출력 → 지표가 좋아서 <b>보관(Keep)</b>, 아래 줄은 지표가 나빠서 <b>폐기(Discard)</b>입니다. 오른쪽: 보관한 것들의 조합을 dev 세트에서 시험해 가장 좋은 few-shot 예시를 찾는다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>"거절 샘플링"이라는 말이 어려워 보이지만 뜻은 단순합니다. 여러 번 풀게 하고, 틀린 풀이는 버리는 겁니다. STaR는 남긴 풀이로 모델을 다시 학습시켰지만, DSPy는 그걸 <b>프롬프트의 예시로만</b> 씁니다. 가중치를 건드리지 않으니 API로만 쓰는 모델에도 됩니다.</span><span class="src">원본 슬라이드 p.21 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=21" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/09/slides/p022.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/09/slides/p022.jpg" alt="DSPy 부트스트랩 무작위 탐색과 GSM8K 결과 (원본 슬라이드 p.22)" loading="lazy"></a><figcaption><b class="step-t">얼마나 좋아지나</b><span class="cap-row"><span class="lbl">그림에서</span>왼쪽은 ① 모듈마다 데모를 부트스트랩하고 ② 데모 조합을 무작위 탐색하는 그림(조합마다 32%, 16%, 54% 같은 점수)입니다. 오른쪽 표는 GSM8K 수학 문제 결과입니다. GPT-3.5 vanilla 프로그램의 dev 점수는 예시 없음 24.0, fewshot 33.1, bootstrap 44.0, bootstrap×2 64.7입니다. CoT 프로그램은 예시 없음 50.0, fewshot 63.0, <b>사람이 쓴 CoT 예시(+human_CoT) 78.6</b>, bootstrap 80.3입니다. 아래 문장: 추론과 출력을 부트스트랩하고 학습 세트에서 무작위 탐색하는 편이, 사람이 쓴 추론이나 정답 라벨을 주는 것보다 나을 수 있다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>가장 눈에 띄는 줄은 CoT의 마지막 두 줄입니다. <b>사람이 정성껏 쓴 풀이 예시(78.6)보다 모델이 스스로 캐낸 풀이(80.3)가</b> 조금 더 나았습니다. 사람에게 자연스러운 풀이와 모델에게 도움이 되는 풀이가 꼭 같지는 않다는 뜻입니다.</span><span class="src">원본 슬라이드 p.22 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=22" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
</div>
<button class="deep-close" type="button">▴ 접기</button>
</div>
</details>

### 3.2 반성으로 지시문 고치기

**OPRO**(Large Language Models as Optimizers, Yang et al., 2024)는 놀랄 만큼 단순합니다. 지금까지 시도한 지시문과 각각의 점수를 LLM에게 보여 주고 새 지시문을 쓰게 합니다. 이걸 반복합니다. 이 단순한 루프가 "심호흡을 하고" 같은 전략을 찾아냈습니다.

<details class="deep">
<summary><span class="deep-tag">깊이 보기</span><span class="deep-t">OPRO의 메타 프롬프트</span><span class="deep-m">슬라이드 1장</span></summary>
<div class="deep-body">
<p>OPRO가 LLM에게 실제로 무엇을 보여 주는지 봅니다.</p>
<div class="stepper">
<figure class="step"><a href="/assets/img/cs329z/09/slides/p024.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/09/slides/p024.jpg" alt="OPRO의 최적화 흐름과 메타 프롬프트 예시 (원본 슬라이드 p.24)" loading="lazy"></a><figcaption><b class="step-t">메타 프롬프트의 구성</b><span class="cap-row"><span class="lbl">그림에서</span>왼쪽 흐름: 목적 함수 평가기가 생성된 해법에 점수를 매기고, 점수와 해법 쌍이 메타 프롬프트에 들어가고, 최적화기 LLM이 새 해법을 만들고, 끝나면 최고 해법들을 돌려줍니다. 오른쪽 예시 메타 프롬프트: "아래는 몇 가지 텍스트와 그 점수다. 점수가 낮은 것부터 높은 것 순으로 정렬되어 있다." 그 아래 "Let's figure it out!"(점수 61), "Let's solve the problem."(63) 같은 지시문과 점수, 이어서 과제 예시(입력 Q와 출력), 마지막으로 "지금까지와 다르고 점수가 더 높은 새 텍스트를 써라".</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>두 가지 장치가 눈에 띕니다. 하나는 <b>점수 오름차순 정렬</b>입니다. 가장 좋은 지시문이 맨 끝, 즉 새로 쓸 자리 바로 앞에 놓이니 LLM이 "좋아지는 방향"을 읽기 쉽습니다. 다른 하나는 <b>과제 예시</b>를 함께 보여 주는 것입니다. 무엇을 푸는 지시문인지 알아야 그럴듯한 다음 후보를 낼 수 있으니까요.</span><span class="src">원본 슬라이드 p.24 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=24" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
</div>
<button class="deep-close" type="button">▴ 접기</button>
</div>
</details>

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=25" target="_blank" rel="noopener"><img src="/assets/img/cs329z/09/p025.jpg" alt="OPRO: LLM을 최적화기로 (&quot;심호흡&quot; 지시문 발견) (원본 슬라이드 p.25)" loading="lazy"></a><figcaption>OPRO: LLM을 최적화기로 (&quot;심호흡&quot; 지시문 발견) · 출처: Stanford CS 329Z 9강 슬라이드 p.25 (Diyi Yang, Michael Ryan, John Yang) · 원 그림: Yang et al. (2024) · <a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=25" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

**MIPROv2**(Opsahl-Ong et al., 2024)는 이 생각을 여러 단계로 된 프로그램으로 넓혔습니다. 강의는 붓꽃 분류 프로그램 `classify_iris(꽃잎 길이, 꽃잎 너비, 꽃받침 길이, 꽃받침 너비)`로 세 단계를 따라갑니다.

**1단계, 예시 부트스트랩.** 학습 예제로 프로그램을 여러 번 돌려 점수가 높은 실행 기록만 남깁니다. 예를 들어 꽃잎 길이 1.4cm, 너비 0.2cm를 보고 "꽃잎이 짧고 좁으니 setosa일 가능성이 높다"고 추론해 맞힌 기록이 예시 후보가 됩니다.

<details class="deep">
<summary><span class="deep-tag">깊이 보기</span><span class="deep-t">MIPROv2 1단계 그림</span><span class="deep-m">슬라이드 2장</span></summary>
<div class="deep-body">
<p>붓꽃 분류 프로그램에서 예시를 어떻게 모으는지 원본으로 봅니다.</p>
<div class="stepper">
<figure class="step"><a href="/assets/img/cs329z/09/slides/p033.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/09/slides/p033.jpg" alt="MIPROv2의 예시 부트스트랩 (원본 슬라이드 p.33)" loading="lazy"></a><figcaption><b class="step-t">점수가 높은 실행만 남긴다</b><span class="cap-row"><span class="lbl">그림에서</span>학습 입력이 LM 프로그램 classify_iris(ptl_len, ptl_wid, sep_len, sep_wid)로 들어가고, 프로그램 안의 LLM이 종을 예측합니다. 출력(종 예측의 근거와 답)이 지표를 통과하면 초록 체크와 함께 보관합니다. 아래 문장: 출력이 지표에서 높은 점수를 받으면 그 실행 기록을 남긴다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>앞의 DSPy 그림과 같은 방식을 붓꽃 문제에 적용한 것입니다. 프로그램 겉모양은 평범한 파이썬 함수지만, 안쪽에서는 LLM이 꽃잎과 꽃받침 치수를 보고 판단합니다. 그 판단 과정이 맞았던 실행만 예시 후보가 됩니다.</span><span class="src">원본 슬라이드 p.33 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=33" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/09/slides/p034.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/09/slides/p034.jpg" alt="부트스트랩된 붓꽃 예시 하나 (원본 슬라이드 p.34)" loading="lazy"></a><figcaption><b class="step-t">남은 실행 기록의 모양</b><span class="cap-row"><span class="lbl">그림에서</span>petal_length "1.4", petal_width "0.2", sepal_length "4.6", sepal_width "3.2"에 대해 근거(rationale)는 "차근차근 생각해 보자. 꽃잎 길이 1.4cm는 다른 종보다 비교적 짧다. 너비 0.2cm도 비교적 좁다. 꽃받침 길이 4.6cm는 비교적 길고, 너비 3.2cm는 비교적 넓다. 이 특징들로 보아 setosa일 가능성이 높다", 답은 "setosa"입니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>이것이 그대로 프롬프트에 들어가는 few-shot 예시 한 개입니다. 입력, 추론, 답이 다 갖춰져 있습니다. 사람은 꽃 치수만 줬을 뿐인데, 추론 부분은 모델이 썼고 정답과 맞았기 때문에 살아남았습니다.</span><span class="src">원본 슬라이드 p.34 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=34" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
</div>
<button class="deep-close" type="button">▴ 접기</button>
</div>
</details>

**2단계, 근거 있는 지시문 제안.** 지시문을 쓰는 LM에게 네 가지 재료를 줍니다.

- 프로그램이 하는 일의 요약: "꽃잎과 꽃받침 치수로 붓꽃을 세 종 중 하나로 분류한다"
- 데이터셋 특징의 요약: "세 종은 꽃잎 길이와 너비 분포가 뚜렷이 다르고 꽃받침 치수는 덜 그렇다"
- 성공한 실행 기록
- 무작위로 고른 프롬프트 팁 하나: "창의적이어도 된다", "LM이 반드시 풀어야 하는 위기 상황을 넣어라", "과제에 맞는 역할을 줘라", "지시를 분명하고 간결하게"

그 결과 이런 지시문 후보가 나옵니다. "**멸종 위기에 처한 희귀 붓꽃을 구하기 위해** 꽃잎과 꽃받침 치수로 종을 예측하라." 위기 상황 팁이 뽑힌 경우입니다.

<details class="deep">
<summary><span class="deep-tag">깊이 보기</span><span class="deep-t">MIPROv2 2단계: 지시문 제안의 재료</span><span class="deep-m">슬라이드 6장</span></summary>
<div class="deep-body">
<p>지시문을 쓰는 LM에게 넘기는 네 가지 재료를 하나씩 보고, 그 결과로 나온 후보들을 봅니다.</p>
<div class="stepper">
<figure class="step"><a href="/assets/img/cs329z/09/slides/p038.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/09/slides/p038.jpg" alt="프로그램 요약 예시 (원본 슬라이드 p.38)" loading="lazy"></a><figcaption><b class="step-t">재료 1: 프로그램 요약</b><span class="cap-row"><span class="lbl">그림에서</span>classify_iris 코드 아래에 요약문: "이 프로그램이 풀려는 과제는 꽃잎과 꽃받침 치수로 붓꽃을 세 종(setosa, versicolor, virginica) 중 하나로 분류하는 것이다. 언어 모델이 주어진 치수를 추론해 종을 예측한다."</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>지시문을 쓰는 LM은 프로그램 코드를 직접 보지 않고 이 <b>요약</b>을 봅니다. 사람이 동료에게 "이 함수는 이런 일을 해"라고 한 줄로 설명해 주는 것과 같습니다.</span><span class="src">원본 슬라이드 p.38 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=38" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/09/slides/p040.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/09/slides/p040.jpg" alt="데이터 요약 예시 (원본 슬라이드 p.40)" loading="lazy"></a><figcaption><b class="step-t">재료 2: 데이터 요약</b><span class="cap-row"><span class="lbl">그림에서</span>데이터 표 일부(5.1, 3.5, 1.4, 0.2 → Iris-setosa / 6.3, 2.3, 4.4, 1.3 → Iris-versicolor) 아래에 요약문: "데이터셋에는 setosa, versicolor, virginica 세 클래스가 있는 것으로 보인다. 각 클래스는 꽃잎 길이와 너비 분포가 뚜렷이 다르다. 반면 꽃받침 길이와 너비는 덜 뚜렷하다. 또 species 변수는 목표 변수와 중복이라 추가 정보를 많이 주지 않는다." 끝에 "이게 맞나? 더 좋게 할 수 있나?"가 붙어 있습니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>이 요약은 LM이 데이터를 보고 쓴 것입니다. "꽃잎이 결정적이고 꽃받침은 덜 중요하다"는 관찰이 지시문에 들어가면, 실행할 때 모델이 어디를 봐야 할지 알게 됩니다. 끝의 질문은 LM이 요약을 스스로 다듬게 하려는 장치로 보입니다(해설용 해석).</span><span class="src">원본 슬라이드 p.40 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=40" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/09/slides/p043.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/09/slides/p043.jpg" alt="성공한 실행 기록 예시 (원본 슬라이드 p.43)" loading="lazy"></a><figcaption><b class="step-t">재료 3: 성공한 실행 기록</b><span class="cap-row"><span class="lbl">그림에서</span>classify_iris(5.1, 1.8, 5.9, 3.0) → "virginica"(초록 엄지)의 기록입니다. 근거: 꽃잎 길이 5.1과 너비 1.8이 setosa보다 길고 넓으니 versicolor나 virginica일 가능성이 높다. 꽃받침 길이 5.9와 너비 3.0은 virginica에 조금 더 가깝다. 답은 virginica.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>1단계에서 모은 예시가 여기서 한 번 더 쓰입니다. 이번에는 프롬프트에 넣을 예시가 아니라, 지시문을 쓰는 LM에게 "이렇게 풀면 맞더라"를 보여 주는 <b>참고 자료</b>입니다.</span><span class="src">원본 슬라이드 p.43 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=43" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/09/slides/p044.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/09/slides/p044.jpg" alt="MIPROv2의 프롬프트 팁 (원본 슬라이드 p.44)" loading="lazy"></a><figcaption><b class="step-t">재료 4: 프롬프트 팁</b><span class="cap-row"><span class="lbl">그림에서</span>팁 후보 넷: "창의적이어도 된다", "LM이 반드시 풀어야 하는 위기 상황을 지시문에 넣어라!", "과제에 맞는 역할을 줘라(예: '너는 …다')", "지시는 분명하고 간결하게". 위 문장: 한 번에 하나만 보여 준다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>한 번에 <b>하나만</b> 무작위로 준다는 것이 요점입니다. 팁이 바뀔 때마다 다른 성격의 지시문이 나오니, 후보가 자연스럽게 다양해집니다. 어떤 팁이 이 과제에 맞는지는 3단계 탐색이 가려 줍니다.</span><span class="src">원본 슬라이드 p.44 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=44" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/09/slides/p045.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/09/slides/p045.jpg" alt="네 가지 재료로 지시문을 만드는 흐름 (원본 슬라이드 p.45)" loading="lazy"></a><figcaption><b class="step-t">네 재료를 한데 모으기</b><span class="cap-row"><span class="lbl">그림에서</span>프로그램 요약, 데이터 요약, 성공한 실행 기록, 팁이 화살표로 가운데 LLM에 모이고, LLM이 지시문(Instructions)을 냅니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>"근거 있는(grounded) 지시문 제안"이라는 이름의 뜻이 이 그림입니다. 아무 재료 없이 "좋은 지시문을 써 줘"라고 하는 대신, 프로그램, 데이터, 성공 사례라는 <b>근거</b>를 깔고 쓰게 합니다.</span><span class="src">원본 슬라이드 p.45 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=45" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/09/slides/p047.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/09/slides/p047.jpg" alt="MIPROv2가 제안한 지시문 후보 셋 (원본 슬라이드 p.47)" loading="lazy"></a><figcaption><b class="step-t">나온 지시문 후보들</b><span class="cap-row"><span class="lbl">그림에서</span>후보 셋: "주어진 꽃잎 길이, 꽃잎 너비, 꽃받침 길이, 꽃받침 너비(cm)로, 심각한 멸종 위기종을 구할 수 있도록 붓꽃 종을 정확히 예측하라." "주어진 치수(cm)로 붓꽃의 종(setosa, versicolor, virginica)을 예측하라. 주어진 측정값에 근거해 예측의 단계별 추론을 제시하라." "희귀한 붓꽃 종이 멸종 위기에 놓인 심각한 상황에서, 꽃잎과 꽃받침 치수로 종을 예측해 멸종으로부터 구하라."</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>첫째와 셋째는 '위기 상황' 팁이, 둘째는 '분명하고 간결하게' 쪽 팁이 뽑혔을 때의 모습으로 보입니다(해설용 해석). 이렇게 성격이 다른 후보가 여러 개 생기고, 어느 쪽이 실제로 점수가 좋은지는 다음 단계에서 정합니다.</span><span class="src">원본 슬라이드 p.47 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=47" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
</div>
<button class="deep-close" type="button">▴ 접기</button>
</div>
</details>

**3단계, 조합 탐색.** 지시문 후보와 예시 세트의 조합을 베이지안 대리 모델로 탐색합니다. 지금까지의 믿음에 따라 조합을 뽑아 돌려 보고, 결과로 믿음을 갱신하고, 몇 번마다 전체 평가를 합니다.

<details class="deep">
<summary><span class="deep-tag">깊이 보기</span><span class="deep-t">MIPROv2 3단계: 조합을 고르는 루프</span><span class="deep-m">슬라이드 6장</span></summary>
<div class="deep-body">
<p>지시문 후보와 예시 세트를 어떻게 조합해 보고 믿음을 고쳐 가는지, 한 바퀴를 따라갑니다.</p>
<div class="stepper">
<figure class="step"><a href="/assets/img/cs329z/09/slides/p049.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/09/slides/p049.jpg" alt="지시문과 예시 세트에 대한 믿음 (원본 슬라이드 p.49)" loading="lazy"></a><figcaption><b class="step-t">믿음에 따라 조합 뽑기</b><span class="cap-row"><span class="lbl">그림에서</span>왼쪽에 지시문 1~N, 오른쪽에 예시 세트 1~N이 있고, 가운데 선이 각 후보에 대한 '믿음(Beliefs)'입니다. 초록 부분은 좋다는 믿음, 빨강은 나쁘다는 믿음입니다. 아래: 믿음에 따라 프로그램의 매개변수를 뽑는다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>처음에는 아무것도 모르니 모든 후보의 믿음이 비슷합니다. 이 믿음을 담는 모델이 본문에서 말한 <b>베이지안 대리 모델</b>입니다. 모든 조합을 다 돌려 보면 너무 비싸니, 유망해 보이는 조합부터 골라 시험합니다.</span><span class="src">원본 슬라이드 p.49 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=49" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/09/slides/p052.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/09/slides/p052.jpg" alt="뽑힌 조합을 프로그램에 넣기 (원본 슬라이드 p.52)" loading="lazy"></a><figcaption><b class="step-t">프로그램에 끼워 넣기</b><span class="cap-row"><span class="lbl">그림에서</span>이번에 뽑힌 것은 지시문 1과 예시 세트 2입니다. 이 둘을 classify_iris 프로그램 안의 LLM 자리에 끼워 넣습니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>프로그램의 코드는 그대로이고, 안에 들어가는 <b>프롬프트만</b> 바뀝니다. 최적화가 건드리는 것은 지시문과 예시, 이 두 칸뿐입니다.</span><span class="src">원본 슬라이드 p.52 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=52" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/09/slides/p055.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/09/slides/p055.jpg" alt="미니배치 평가 (원본 슬라이드 p.55)" loading="lazy"></a><figcaption><b class="step-t">미니배치로 돌려 보기</b><span class="cap-row"><span class="lbl">그림에서</span>학습 데이터에서 뽑은 미니배치를 고친 프로그램에 넣고 지표로 점수를 냅니다. 앞 장 설명: 몇 번에 한 번은 전체 평가도 한다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>매번 학습 데이터 전체로 평가하면 느리니, 일부만 떼어 빠르게 시험합니다. 대신 미니배치 점수는 운이 섞이니, 가끔 전체로 확인해 줍니다.</span><span class="src">원본 슬라이드 p.55 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=55" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/09/slides/p056.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/09/slides/p056.jpg" alt="미니배치 결과로 믿음 갱신 (원본 슬라이드 p.56)" loading="lazy"></a><figcaption><b class="step-t">믿음 고치기</b><span class="cap-row"><span class="lbl">그림에서</span>미니배치 결과(초록 엄지)를 보고, 이번에 쓴 지시문 1과 예시 세트 2의 믿음 막대에서 초록 부분이 늘어납니다. 아래: 미니배치 결과로 믿음을 갱신한다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>결과가 좋으면 "이 지시문, 이 예시 세트는 쓸 만하다"는 믿음이 커지고, 다음에 뽑힐 확률도 올라갑니다. 결과가 나쁘면 반대입니다.</span><span class="src">원본 슬라이드 p.56 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=56" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/09/slides/p062.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/09/slides/p062.jpg" alt="여러 번 반복한 뒤의 믿음 (원본 슬라이드 p.62)" loading="lazy"></a><figcaption><b class="step-t">반복</b><span class="cap-row"><span class="lbl">그림에서</span>여러 바퀴가 지난 뒤의 모습입니다. 지시문마다, 예시 세트마다 초록과 빨강의 비율이 달라졌습니다. 아래: num_batches번 반복하고, 몇 번에 한 번은 전체 평가.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>이 루프는 "돌려 보고, 믿음을 고치고, 다시 뽑기"의 반복입니다. 좋은 후보에 시도가 몰리면서도, 덜 시험한 후보에도 가끔 기회가 갑니다(해설용 설명). 적은 평가 횟수로 좋은 조합에 다가가려는 장치입니다.</span><span class="src">원본 슬라이드 p.62 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=62" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/09/slides/p063.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/09/slides/p063.jpg" alt="MIPROv2로 최적화된 모듈 (원본 슬라이드 p.63)" loading="lazy"></a><figcaption><b class="step-t">최적화된 모듈</b><span class="cap-row"><span class="lbl">그림에서</span>위는 처음 지시문 "꽃잎과 꽃받침 치수(cm)로 붓꽃 종을 예측하라.", 화살표 아래는 최적화 결과입니다. "희귀한 붓꽃 종이 멸종 직전인 심각한 상황에서, 꽃잎과 꽃받침 치수로 종을 예측해 멸종으로부터 구하라." 그 뒤에 예시(꽃잎 길이 1.5, 너비 0.1, 꽃받침 길이 5.2, 너비 4.1 → 근거 … → setosa)가 붙어 있습니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>결국 뽑힌 것은 '위기 상황' 지시문과 부트스트랩한 예시의 조합입니다. 사람이라면 붓꽃 분류에 멸종 위기 이야기를 넣지 않았을 겁니다. 하지만 이 모델과 이 데이터에서는 그게 점수가 좋았습니다. "심호흡을 하라"와 같은 종류의 발견입니다.</span><span class="src">원본 슬라이드 p.63 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=63" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
</div>
<button class="deep-close" type="button">▴ 접기</button>
</div>
</details>

**TextGrad**(Yuksekgonul et al., 2024)는 신경망 학습에서 비유를 빌립니다. LLM이 출력에서 고칠 점을 말로 비평하면, 그 텍스트 피드백을 **기울기처럼** 시스템 안의 각 프롬프트로 거꾸로 전파합니다.

<details class="deep">
<summary><span class="deep-tag">깊이 보기</span><span class="deep-t">TextGrad 그림과 예시</span><span class="deep-m">슬라이드 1장</span></summary>
<div class="deep-body">
<p>텍스트 피드백이 '기울기'처럼 거꾸로 흐르는 모습을 봅니다.</p>
<div class="stepper">
<figure class="step"><a href="/assets/img/cs329z/09/slides/p064.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/09/slides/p064.jpg" alt="TextGrad의 텍스트 기울기 전파와 최적화 예시 (원본 슬라이드 p.64)" loading="lazy"></a><figcaption><b class="step-t">말로 된 기울기</b><span class="cap-row"><span class="lbl">그림에서</span>왼쪽은 프롬프트, 질의, 도구 프롬프트가 LLM, 검색 엔진, 도구 호출기를 거쳐 중간 출력, 최종 출력, 손실로 가는 계산 그래프입니다. 위쪽 보라색 화살표가 거꾸로 흐르며 ∂Loss/∂Prompt = "이 프롬프트는 …를 고치면 나아진다", ∂Loss/∂Response = "이 응답은 …를 고치면 나아진다" 같은 말을 달고 있습니다. 오른쪽 예: 처음 프롬프트 "추론 문제에 답하라. 차근차근 생각하라. 마지막 줄은 'Answer: $VALUE' 형식"(정확도 <b>77.8%</b>)이, 최적화 후 "항목과 수량을 '- 항목: 수량' 형식으로 나열하고, 목록에서 값을 더해 간결하게 요약하라, 각 항목이 질문 맥락과 관련 있는지 확인하고 오류나 모호함을 다시 점검하라" 같은 긴 지시문(정확도 <b>91.9%</b>)이 됩니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>신경망에서는 손실을 숫자 기울기로 거꾸로 보내 각 가중치를 조금씩 고칩니다. TextGrad는 숫자 대신 <b>말</b>을 거꾸로 보냅니다. "최종 답이 틀렸다" → "그 단계의 응답이 수량을 빠뜨렸다" → "그러니 프롬프트에 항목을 나열하라고 써라". 여러 부품이 이어진 시스템에서 어느 부품의 프롬프트를 고쳐야 하는지까지 짚어 준다는 것이 장점입니다.</span><span class="src">원본 슬라이드 p.64 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=64" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
</div>
<button class="deep-close" type="button">▴ 접기</button>
</div>
</details>

**GEPA**(Genetic-Pareto Prompt Evolution, Agrawal et al., 2026)는 실행 기록을 읽고 반성해서 프롬프트를 변형하고, 진화시킵니다. 요점은 "파레토"에 있습니다. 평균 점수 하나로 최고 후보만 남기면, 특정 유형의 문제에 유독 강한 후보가 사라집니다. GEPA는 과제 사례별로 가장 잘하는 후보들의 **파레토 프런티어**를 유지해서 그런 후보도 살려 둡니다. 다양성이 곧 다음 세대의 재료가 되는 겁니다.

슬라이드의 예는 PAPILLON(Siyan et al., 2025)입니다. 사용자의 사적인 질문을, 사적 정보가 새지 않게 바꿔 강력한 외부 LLM에 맡기는 시스템입니다. "사적인 사용자 질문이 주어지면 외부 LLM에 보낼 프라이버시 보호 요청을 만들어라" 같은 **한두 줄짜리** 기본 프롬프트가, GEPA를 거치며 구체적인 규칙을 담은 긴 프롬프트로 바뀌었고, 여러 과제에서 기존 방법보다 나았습니다.

<details class="deep">
<summary><span class="deep-tag">깊이 보기</span><span class="deep-t">GEPA와 PAPILLON, 원본으로 보기</span><span class="deep-m">슬라이드 4장</span></summary>
<div class="deep-body">
<p>GEPA의 전체 흐름, PAPILLON 시스템, 프롬프트가 진화한 계보, 그리고 결과표를 봅니다.</p>
<div class="stepper">
<figure class="step"><a href="/assets/img/cs329z/09/slides/p065.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/09/slides/p065.jpg" alt="GEPA의 전체 흐름 (원본 슬라이드 p.65)" loading="lazy"></a><figcaption><b class="step-t">GEPA의 루프</b><span class="cap-row"><span class="lbl">그림에서</span>왼쪽에서 후보 풀(Candidate Pool)을 만들고, 과제별 점수표(Scores Matrix: 후보 × 과제 사례, 초록 체크와 빨간 X)를 채웁니다. 가운데에서 파레토 기반으로 후보를 걸러(Pareto-based Candidate Filtering) 변형할 후보 하나를 뽑거나 합칠 후보 둘을 뽑습니다. 오른쪽에서 반성적 프롬프트 변형(실행 기록을 읽고 반성해 새 프롬프트 제안) 또는 시스템 인식 병합(Merge)으로 새 후보를 만들고, 미니배치에서 나아졌으면 전체 평가 후 풀에 넣고, 아니면 버립니다. 예산이 남아 있는 동안 반복합니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>점수표가 핵심입니다. 평균만 보면 후보 A가 최고여도, 사례 3번만은 후보 B만 맞힐 수 있습니다. GEPA는 이런 B를 버리지 않고 <b>"어느 사례에서든 최고인 후보"</b>들을 모두 살려 둡니다. 그래야 나중에 A와 B의 장점을 합칠 기회가 생깁니다.</span><span class="src">원본 슬라이드 p.65 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=65" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/09/slides/p066.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/09/slides/p066.jpg" alt="PAPILLON 파이프라인과 기본 프롬프트 (원본 슬라이드 p.66)" loading="lazy"></a><figcaption><b class="step-t">PAPILLON 시스템</b><span class="cap-row"><span class="lbl">그림에서</span>사용자 질의가 ① 프롬프트 생성기로 들어가 새 '프라이버시 보존 질의'가 되고, ② API 기반 LLM에게 보내집니다. LLM 응답과 원래 질의를 ③ 정보 취합기가 합쳐 최종 출력을 냅니다. 오른쪽은 GEPA 논문의 기본 프롬프트입니다(PAPILLON 논문의 기본 프롬프트가 아님). ① "사적인 사용자 질의가 주어지면, 강력한 외부 LLM에 보낼 프라이버시 보호 요청을 만들어라. LLM은 사용자의 사적 정보를 알지 못한 채 도울 수 있다." ③ "사용자 질의에 답하라. 참고로, 관련 있을 수 있는 강력한 외부 LLM에 보낸 요청과 그 응답을 찾았다."</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>강한 모델은 외부에 있고, 사용자의 개인 정보는 밖으로 보내고 싶지 않습니다. 그래서 안쪽의 작은 모델이 질문을 <b>익명화</b>해서 내보내고, 돌아온 답을 다시 원래 질문에 맞춰 붙입니다. 이 두 칸의 프롬프트를 GEPA가 최적화합니다.</span><span class="src">원본 슬라이드 p.66 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=66" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/09/slides/p067.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/09/slides/p067.jpg" alt="GEPA로 진화한 PAPILLON 프롬프트 계보 (원본 슬라이드 p.67)" loading="lazy"></a><figcaption><b class="step-t">프롬프트의 진화 계보</b><span class="cap-row"><span class="lbl">그림에서</span>트리의 노드는 후보 번호와 점수입니다. 0번 기본 지시문(82.26)에서 2번(90.99)으로, 다시 4번(94.44), 5번(94.67), 마지막 11번(<b>97.6</b>, 파란색)으로 이어지는 빨간 경로가 있습니다. 각 단계에서 추가된 내용: 2번 "프라이버시 전략과 과제 이해 확장", 4번 "구조화된 출력과 도메인 모범 사례"(추론과 요청을 분리, 이름과 코드를 명시적으로 금지), 5번 "자세하고 투명한 변환 근거", 11번 "엄격하고 철저한 프로토콜"(PII를 단계적으로 엄격하게 추상화, 부분 가림 금지, 누출 0 허용).</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>한 번에 좋아지지 않았습니다. 82점에서 98점 가까이 가는 동안 매 세대마다 조금씩 규칙이 붙었습니다. 빨간 경로 밖의 노드들(85.74, 87.76, 91.7 등)은 막다른 가지입니다. 그런데 이 가지들이 남아 있었기에 다른 방향도 시험해 볼 수 있었습니다.</span><span class="src">원본 슬라이드 p.67 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=67" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/09/slides/p068.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/09/slides/p068.jpg" alt="GEPA 결과표 (원본 슬라이드 p.68)" loading="lazy"></a><figcaption><b class="step-t">결과표</b><span class="cap-row"><span class="lbl">그림에서</span>GPT-4.1 Mini로 여섯 과제(HotpotQA, IFBench, Hover, PUPA, AIME-2025, LiveBench-Math)를 비교했습니다. 종합 점수는 기본 53.03, Trace 56.30(+3.27), MIPROv2-No-Demos 57.14(+4.11), MIPROv2 58.67(+5.64), TextGrad 59.14(+6.11), GEPA 65.22(+12.19), <b>GEPA+Merge 66.36(+13.33)</b>입니다. 아래 줄: Qwen3-8B로 최적화한 프롬프트를 GPT-4.1-Mini에서 평가한 GEPA-Qwen-Opt는 62.03(+9.00).</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>두 가지를 읽을 수 있습니다. 첫째, 같은 예산에서 GEPA가 MIPROv2나 TextGrad보다 큰 폭으로 앞섰습니다. 둘째, 마지막 줄이 흥미롭습니다. <b>작은 모델(Qwen3-8B)로 찾은 프롬프트</b>를 다른 모델에 옮겨 써도 +9.00이 유지됐습니다. 싼 모델로 최적화하고 비싼 모델에서 쓰는 길이 열려 있다는 뜻입니다.</span><span class="src">원본 슬라이드 p.68 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=68" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
</div>
<button class="deep-close" type="button">▴ 접기</button>
</div>
</details>

> **핵심:** 컨텍스트 최적화에서 잘 통하는 방법은 두 가지입니다. 추론과 출력을 부트스트랩해 쓸모 있는 few-shot 예시를 찾는 것, 그리고 과제를 돌려 보고 반성해 프롬프트를 고치는 것. 파레토 프런티어를 따라 진화시키는 것도 도움이 됩니다.

## 4. 가중치 최적화

### 4.1 SFT

지도 파인튜닝(SFT)은 2강의 교차 엔트로피 손실을 그대로 씁니다. 에이전트에 적용하면 이렇습니다. 강한 교사 모델이 에이전트 과제를 수행하고, 그 기록으로 학생 모델을 학습합니다. 가능하면 출력을 검증해 **성공한 기록만** 남깁니다(거부 샘플링). 학생은 과제를 수행하는 법을 배우고, 과제와 환경이 다양할수록 좋습니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=76" target="_blank" rel="noopener"><img src="/assets/img/cs329z/09/p076.jpg" alt="OpenThoughts-Agent의 6단계 SFT 데이터 파이프라인 (원본 슬라이드 p.76)" loading="lazy"></a><figcaption>OpenThoughts-Agent의 6단계 SFT 데이터 파이프라인 · 출처: Stanford CS 329Z 9강 슬라이드 p.76 (Diyi Yang, Michael Ryan, John Yang) · 원 그림: Raoof et al. (2026) · <a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=76" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

**OpenThoughts-Agent**(Raoof et al., 2026)는 여섯 단계 파이프라인으로 SFT 데이터를 만들었고, 강한 교사의 기록으로 파인튜닝하는 것이 도움이 된다는 것을 보였습니다. 11~12강에서 자세히 다룹니다. **FireAct**(Chen et al., 2023)는 GPT-4가 ReAct, CoT, Reflexion 같은 여러 방식으로 푼 기록으로 Llama-2-13B를 파인튜닝하고, 추론할 때 어떤 방식으로 생각할지 모델이 고르게 했습니다. 결과는 프롬프트만 쓴 GPT-3.5보다 나은 에이전트였습니다.

<details class="deep">
<summary><span class="deep-tag">깊이 보기</span><span class="deep-t">에이전트 SFT, 원본으로 보기</span><span class="deep-m">슬라이드 5장</span></summary>
<div class="deep-body">
<p>에이전트 SFT 데이터가 어떻게 생겼는지, 그리고 OpenThoughts-Agent와 FireAct의 결과를 봅니다.</p>
<div class="stepper">
<figure class="step"><a href="/assets/img/cs329z/09/slides/p074.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/09/slides/p074.jpg" alt="에이전트 SFT 흐름 (원본 슬라이드 p.74)" loading="lazy"></a><figcaption><b class="step-t">교사가 풀고, 학생이 배운다</b><span class="cap-row"><span class="lbl">그림에서</span>오른쪽 그림: 교사(Teacher) → 실행(Roll out) → 성공한 궤적 → 파인튜닝 → 학생(Student). 왼쪽 설명: 교사를 에이전트 과제에 실행, 교사가 완료한 과제로 학생 모델을 사후 학습, 과제와 환경의 다양성에 집중, 학생은 과제 수행법을 배움.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>"성공한" 궤적만 쓴다는 점이 앞의 부트스트랩과 같습니다. 차이는 그걸 프롬프트 예시로 쓰느냐, <b>가중치에 새기느냐</b>입니다. 그리고 다양성이 강조됩니다. 한 종류 과제만 배우면 그 과제만 잘하는 학생이 됩니다.</span><span class="src">원본 슬라이드 p.74 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=74" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/09/slides/p075.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/09/slides/p075.jpg" alt="OpenThoughts-Agent 학습 데이터 예시 (원본 슬라이드 p.75)" loading="lazy"></a><figcaption><b class="step-t">학습 데이터 한 개의 모양</b><span class="cap-row"><span class="lbl">그림에서</span>OpenThoughts-Agent의 예시 과제(task_1097): "현재 디렉터리와 하위 디렉터리에서 .example.com으로 끝나는 파일을 (대소문자 무시) 모두 찾되 beta 하위 디렉터리는 빼고, 명령의 stdout과 stderr을 /output/command_capture.txt에 저장하라." 에이전트가 find 명령을 쓰고, 터미널 출력을 보고, cat으로 결과 파일을 확인하고, 마지막에 task_complete: true를 냅니다. 옆 설명: 교사가 과제를 수행하게 하고 그 출력으로 학습한다. 출력을 어떤 식으로든 검증해서 거절 샘플링으로 학습할 수도 있다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>사용자 지시 → 에이전트 명령 → 터미널 결과 → 에이전트 확인 → 완료. 이 한 묶음이 학습 데이터 한 개입니다. 학생은 이걸 보며 <b>명령을 치고, 결과를 보고, 확인하는</b> 습관 자체를 배웁니다.</span><span class="src">원본 슬라이드 p.75 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=75" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/09/slides/p077.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/09/slides/p077.jpg" alt="OpenThoughts-Agent 데이터 규모별 결과 (원본 슬라이드 p.77)" loading="lazy"></a><figcaption><b class="step-t">데이터를 늘리면</b><span class="cap-row"><span class="lbl">그림에서</span>SWE-Bench Verified(100), Terminal-Bench 2.0, 전체 평균 세 그래프입니다. 가로축은 데이터셋 크기(316부터 100K까지 로그 눈금), 세로축은 정확도입니다. 빨간 선 OT-Agent Qwen3-32B가 데이터가 늘수록 꾸준히 오르고, 다른 데이터셋으로 학습한 선들과 기본 모델(점선)보다 대체로 위에 있습니다. 캡션: OpenThoughts-Agent-SFT 데이터셋은 큰 데이터 규모에서 Terminal-Bench 2.0과 SWE-Bench Verified 100개 부분집합에서 최고 성능을 낸다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>가로축이 로그 눈금이라는 점을 보세요. 데이터를 <b>열 배</b> 늘릴 때마다 비슷한 폭으로 오릅니다. 데이터를 많이 먹을수록 계속 좋아진다는 뜻이고, 6절에서 "가중치 최적화는 데이터가 많을수록 계속 좋아진다"고 한 근거입니다.</span><span class="src">원본 슬라이드 p.77 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=77" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/09/slides/p078.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/09/slides/p078.jpg" alt="FireAct의 파인튜닝과 추론 구조 (원본 슬라이드 p.78)" loading="lazy"></a><figcaption><b class="step-t">FireAct의 설계</b><span class="cap-row"><span class="lbl">그림에서</span>(a) 파인튜닝: HotpotQA, StrategyQA, MMLU 같은 여러 과제 질문 × CoT, ReAct, Reflexion 같은 여러 방법의 프롬프트로 GPT-4가 도구를 써서 궤적을 만들고, 맞은 궤적만 ReAct 형식으로 바꿔 Llama-2를 파인튜닝합니다. (b) 추론: 학습된 모델이 질문(예: 3 + 4 × 5 − 2)을 받으면 어떤 방법으로 풀지 스스로 고릅니다(그림에서는 간단한 질문이라 바로 답하는 쪽).</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>한 가지 방식만 가르치지 않고 <b>여러 풀이 방식</b>을 섞어 가르친 것이 핵심입니다. 그러면 학생이 쉬운 질문에는 짧게, 어려운 질문에는 길게 생각하는 법을 데이터에서 배웁니다.</span><span class="src">원본 슬라이드 p.78 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=78" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/09/slides/p079.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/09/slides/p079.jpg" alt="FireAct 결과표 (원본 슬라이드 p.79)" loading="lazy"></a><figcaption><b class="step-t">FireAct 결과</b><span class="cap-row"><span class="lbl">그림에서</span>표 1(프롬프트만): GPT-4는 IO 37.2, CoT 45.0, ReAct 42.0. GPT-3.5는 IO 22.4, CoT 28.0, ReAct 31.4. 표 2(ReAct 프롬프트 → FireAct 파인튜닝): Llama-2-7B 14.8 → 26.2, <b>Llama-2-13B 21.2 → 34.4</b>, CodeLlama-7B 17.4 → 27.8, CodeLlama-13B 20.8 → 29.0, CodeLlama-34B 22.2 → 27.8, GPT-3.5 31.4 → 39.2. 아래 문장: GPT-4 궤적으로 Llama2-13B를 파인튜닝하면 프롬프트만 쓴 GPT-3.5보다 나은 에이전트가 된다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>34.4(파인튜닝한 13B)와 31.4(프롬프트만 쓴 GPT-3.5)를 비교하면 됩니다. 훨씬 작은 공개 모델이 교사의 궤적을 배워서 더 큰 상용 모델을 넘었습니다. 6절 표의 "강한 교사가 있고 더 싼 모델을 원함 → 가중치"가 바로 이 상황입니다.</span><span class="src">원본 슬라이드 p.79 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=79" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
</div>
<button class="deep-close" type="button">▴ 접기</button>
</div>
</details>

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

<details class="deep">
<summary><span class="deep-tag">깊이 보기</span><span class="deep-t">PPO와 GRPO, 그림으로 한 단계씩</span><span class="deep-m">슬라이드 8장</span></summary>
<div class="deep-body">
<p>RL 환경 예시부터 PPO 그림, GRPO 그림, 목적 함수의 각 항, 그리고 실제 비교까지 원본으로 따라갑니다.</p>
<div class="stepper">
<figure class="step"><a href="/assets/img/cs329z/09/slides/p082.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/09/slides/p082.jpg" alt="에이전트 RL 환경 예시 (원본 슬라이드 p.82)" loading="lazy"></a><figcaption><b class="step-t">RL 환경 한 개의 모양</b><span class="cap-row"><span class="lbl">그림에서</span>앞의 SFT 예시와 같은 과제지만, 이번에는 학생이 직접 풉니다. 마지막에 검증기(VERIFIER)가 cmp로 기대 출력과 실제 출력을 비교하고("참조 출력과 정확히 일치"), 터미널 보상 1을 줍니다. 옆 설명: 외부 보상이 과제를 성공적으로 끝냈는지 검증, 한 그룹 안에서 여러 번 돌리고 여러 그룹을 모아 배치를 만든다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>SFT 때와 차이는 두 가지입니다. 푸는 사람이 <b>학생 자신</b>이고, 교사의 답 대신 <b>검증기의 0 또는 1</b>이 학습 신호입니다. "여러 번 돌려 그룹을 만든다"는 문장은 뒤에 나올 GRPO를 위한 준비입니다.</span><span class="src">원본 슬라이드 p.82 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=82" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/09/slides/p084.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/09/slides/p084.jpg" alt="PPO의 구성 요소 (원본 슬라이드 p.84)" loading="lazy"></a><figcaption><b class="step-t">PPO의 부품</b><span class="cap-row"><span class="lbl">그림에서</span>q가 정책 모델을 거쳐 출력 o가 되고, 참조 모델과 보상 모델과 가치 모델이 o를 받습니다. 빨간 주석: 출력 생성, 출력 전체에 보상 하나, 토큰마다 KL, 토큰별 보상, 토큰마다 가치, 토큰별 가치, 그리고 GAE(일반화된 이점 추정): 이 토큰이 다른 가능한 토큰에 비해 얼마나 쓸모 있었나.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>보상은 답 전체에 하나뿐인데, 학습은 토큰마다 해야 합니다. 그래서 "이 토큰 시점에서 앞으로 얼마나 잘될 것 같나"를 예측하는 <b>가치 모델</b>을 따로 두고, 실제 결과와의 차이로 각 토큰의 공과를 나눕니다. 이 계산이 GAE입니다.</span><span class="src">원본 슬라이드 p.84 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=84" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/09/slides/p087.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/09/slides/p087.jpg" alt="PPO의 비용 (원본 슬라이드 p.87)" loading="lazy"></a><figcaption><b class="step-t">PPO가 비싼 이유 세 가지</b><span class="cap-row"><span class="lbl">그림에서</span>① 메모리에 올릴 모델이 네 개(정책, 참조, 보상, 가치). ② 매 스텝 학습할 모델이 두 개(정책, 가치). ③ 토큰 단위의 (비싼) 계산이 여러 개.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>가치 모델은 보통 정책 모델만큼 큽니다. 즉 큰 모델 하나를 더 올리고 학습까지 시켜야 합니다(해설용 설명). 에이전트처럼 출력이 긴 과제에서는 토큰 단위 계산 부담도 커집니다.</span><span class="src">원본 슬라이드 p.87 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=87" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/09/slides/p088.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/09/slides/p088.jpg" alt="GRPO의 구성 요소 (원본 슬라이드 p.88)" loading="lazy"></a><figcaption><b class="step-t">GRPO의 부품</b><span class="cap-row"><span class="lbl">그림에서</span>q에서 정책 모델이 출력 o₁…o_G 한 그룹을 만들고, 보상 모델이 출력마다 보상 r₁…r_G를 줍니다. 그룹 계산(Group Computation)이 이점 A₁…A_G를 내고, 참조 모델은 토큰 단위 KL에만 쓰입니다. 가치 모델 자리가 없습니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>가치 모델이 하던 "기준선" 역할을 <b>같은 문제에 대한 다른 답들</b>이 대신합니다. 이 답이 잘한 건지 알려면, 같은 문제를 여러 번 풀어 본 평균과 비교하면 되니까요.</span><span class="src">원본 슬라이드 p.88 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=88" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/09/slides/p091.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/09/slides/p091.jpg" alt="GRPO의 비용 (원본 슬라이드 p.91)" loading="lazy"></a><figcaption><b class="step-t">GRPO가 가벼운 이유 세 가지</b><span class="cap-row"><span class="lbl">그림에서</span>① 메모리에 올릴 모델이 세 개, 그리고 '보상 모델'이 꼭 모델일 필요는 없음. ② 매 스텝 학습할 모델이 하나. ③ 토큰 단위는 KL뿐이고 나머지는 모두 시퀀스 단위.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>②번이 특히 큽니다. 가치 모델을 학습시키지 않아도 됩니다. ①번의 "보상 모델이 모델일 필요 없음"은 앞의 RL 환경 예시처럼 <b>검증기</b>(cmp로 출력 비교)를 쓸 수 있다는 뜻입니다. 에이전트 과제는 이런 검증기가 있는 경우가 많아서 GRPO와 잘 맞습니다.</span><span class="src">원본 슬라이드 p.91 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=91" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/09/slides/p092.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/09/slides/p092.jpg" alt="GRPO 이점 계산식 (원본 슬라이드 p.92)" loading="lazy"></a><figcaption><b class="step-t">이점 계산</b><span class="cap-row"><span class="lbl">그림에서</span>식: Â = (Rᵢ − mean(R₁…R_G)) / std(R₁…R_G). 빨간 글씨: 출력 보상마다 z-점수를 계산하라!</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>예를 들어 같은 과제를 4번 풀어 보상이 1, 0, 0, 1이면, 평균 0.5, 표준편차 0.5라서 맞힌 답의 이점은 +1, 틀린 답은 −1입니다(해설용 계산). 모두 맞히거나 모두 틀리면 표준편차가 0이라 배울 신호가 없습니다. 그래서 너무 쉽지도 어렵지도 않은 과제가 중요해집니다.</span><span class="src">원본 슬라이드 p.92 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=92" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/09/slides/p093.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/09/slides/p093.jpg" alt="GRPO 목적 함수 주석 (원본 슬라이드 p.93)" loading="lazy"></a><figcaption><b class="step-t">목적 함수의 각 항</b><span class="cap-row"><span class="lbl">그림에서</span>GRPO 목적 함수에 색깔별 주석이 붙어 있습니다. 빨강: 데이터셋에서 뽑은 프롬프트와, 그 프롬프트로 샘플링한 출력 그룹에 대한 기댓값. 파랑: 그룹 평균. 초록: 응답 안의 토큰 평균. 보라: 새 정책이 옛 정책에 비해 이 토큰을 얼마나 중요하게 보나. 주황: 이점. 회색: 한 토큰에 대해 지나치게 업데이트하지 마라(clip). 청록: 참조 모델에서 너무 멀어지지 마라(KL).</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>길어 보여도 뼈대는 "(새 정책이 이 토큰을 얼마나 더 좋아하게 됐나) × (이 답이 평균보다 얼마나 잘했나)"입니다. 나머지는 안전장치입니다. clip은 한 번에 너무 크게 바뀌지 않게, KL은 원래 모델의 말투와 지식에서 너무 멀어지지 않게 붙잡습니다.</span><span class="src">원본 슬라이드 p.93 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=93" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/09/slides/p095.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/09/slides/p095.jpg" alt="MATH 과제에서 GRPO와 PPO 비교 (원본 슬라이드 p.95)" loading="lazy"></a><figcaption><b class="step-t">실제 비교</b><span class="cap-row"><span class="lbl">그림에서</span>MATH 과제에서 학습 스텝(가로축)에 따른 정확도(세로축)입니다. 초록 GRPO가 대부분 구간에서 가장 위에 있고(끝에서 0.55 안팎), PPO(λ=1.0)가 그 아래, PPO(λ=0.95)가 가장 아래(0.50 안팎)입니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>가치 모델을 버렸는데도 성능이 떨어지지 않고 오히려 나았습니다. 더 싸고 더 좋으니, 추론 모델 학습에서 GRPO 계열이 널리 쓰이게 된 이유가 보입니다. PPO는 λ 같은 하이퍼파라미터에도 결과가 꽤 흔들린다는 점도 그래프에서 읽힙니다.</span><span class="src">원본 슬라이드 p.95 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=95" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
</div>
<button class="deep-close" type="button">▴ 접기</button>
</div>
</details>

### 4.3 On-policy 증류

Thinking Machines의 블로그는 체스로 설명합니다. 고수가 둔 판을 구경하는 것보다, **내가 실제로 둔 판**에 대해 고수의 코칭을 받는 편이 더 도움이 됩니다. On-policy 증류가 바로 그겁니다. 학생이 직접 응답을 생성하고, 그 응답의 토큰마다 학생의 로그 확률에서 교사의 로그 확률을 뺀 값(역 KL)을 줄이도록 학습합니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=97" target="_blank" rel="noopener"><img src="/assets/img/cs329z/09/p097.jpg" alt="On-policy 증류의 비유: 내가 둔 판을 코칭받기 (원본 슬라이드 p.97)" loading="lazy"></a><figcaption>On-policy 증류의 비유: 내가 둔 판을 코칭받기 · 출처: Stanford CS 329Z 9강 슬라이드 p.97 (Diyi Yang, Michael Ryan, John Yang) · 원 그림: Thinking Machines 블로그 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=97" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

| | 누가 만든 데이터로 배우나 | 신호의 밀도 |
|---|---|---|
| SFT | 교사가 만든 기록(off-policy) | 토큰마다 촘촘함 |
| RL | 학생이 만든 기록(on-policy) | 과제 하나에 보상 하나로 드묾 |
| On-policy 증류 | 학생이 만든 기록(on-policy) | 토큰마다 촘촘함 |

<details class="deep">
<summary><span class="deep-tag">깊이 보기</span><span class="deep-t">On-policy 증류, 원본으로 보기</span><span class="deep-m">슬라이드 6장</span></summary>
<div class="deep-body">
<p>SFT, RL, on-policy 증류가 각각 어떤 신호를 주는지 그림으로 보고, 손실 식과 실제 결과까지 봅니다.</p>
<div class="stepper">
<figure class="step"><a href="/assets/img/cs329z/09/slides/p098.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/09/slides/p098.jpg" alt="SFT, RL, on-policy 증류의 신호 비교 (원본 슬라이드 p.98)" loading="lazy"></a><figcaption><b class="step-t">같은 문제, 세 가지 신호</b><span class="cap-row"><span class="lbl">그림에서</span>프롬프트 "5 + (2 × 3)은?"에 대해 세 줄입니다. SFT: 교사의 풀이(2 × 3 equals 6, add 5 to get 11)의 토큰마다 학생의 조건부 확률(20%, 80%, 95% …)이 표시됩니다. RL: 학생의 풀이(5 + 2 is 7, and 7 × 3 is 21)가 통째로 빨간 막대 하나, 보상 0입니다. On-policy 증류: 같은 학생 풀이의 토큰마다 교사의 확률이 표시되어, "2"(2%)와 "is"(15%) 같은 틀린 지점이 진한 빨강입니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>학생은 연산 순서를 틀려서 21이라는 오답을 냈습니다. RL은 "틀렸어"만 알려 줍니다. 어디서 틀렸는지 모릅니다. SFT는 교사의 풀이를 보여 주지만, 학생이 <b>실제로 저지른 실수</b>에 대해서는 말이 없습니다. On-policy 증류는 학생의 풀이 위에서 "여기서 2를 더하면 안 됐어"를 <b>토큰 단위로</b> 짚어 줍니다.</span><span class="src">원본 슬라이드 p.98 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=98" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/09/slides/p099.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/09/slides/p099.jpg" alt="SFT, RL, on-policy 증류 비교표 (원본 슬라이드 p.99)" loading="lazy"></a><figcaption><b class="step-t">한 장 요약</b><span class="cap-row"><span class="lbl">그림에서</span>표: 지도 파인튜닝은 off-policy, 신호 dense. 강화학습은 on-policy, 신호 sparse. On-policy 증류는 on-policy, 신호 dense.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>본문 표와 같은 내용입니다. 두 칸에서 '좋은 쪽'만 골라 가진 것이 on-policy 증류입니다. 자기 분포에서 배우고(RL의 장점), 신호가 촘촘합니다(SFT의 장점).</span><span class="src">원본 슬라이드 p.99 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=99" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/09/slides/p100.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/09/slides/p100.jpg" alt="on-policy 증류 손실 식 (원본 슬라이드 p.100)" loading="lazy"></a><figcaption><b class="step-t">손실 함수</b><span class="cap-row"><span class="lbl">그림에서</span>KL(π_θ ‖ π_teacher) = E_{x∼π_θ}[log π_θ(x_{t+1} | x_{1..t}) − log π_teacher(x_{t+1} | x_{1..t})]. 빨강: 정책(학생)에서 샘플링한 응답에 대한 기댓값. 파랑: 토큰마다 학생 로그 확률에서 교사 로그 확률을 뺀 값.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>식을 말로 하면 이렇습니다. 학생이 직접 쓴 답을 놓고, 토큰마다 "학생은 이 토큰을 이만큼 확신했는데, 교사는 얼마나 확신하나"를 비교합니다. 교사가 보기에 이상한 토큰일수록 이 값이 커지고, 학생은 그걸 줄이는 쪽으로 배웁니다. 보상 모델도 검증기도 필요 없고, <b>교사 모델의 확률</b>만 있으면 됩니다.</span><span class="src">원본 슬라이드 p.100 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=100" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/09/slides/p101.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/09/slides/p101.jpg" alt="on-policy 증류 토큰별 신호 예시 (원본 슬라이드 p.101)" loading="lazy"></a><figcaption><b class="step-t">실제 예시</b><span class="cap-row"><span class="lbl">그림에서</span>얼음 조각을 프라이팬에 넣는 수학 문제의 학생 풀이입니다. "Step 3: 세 번째 분이 끝날 때 팬에 있는 얼음 조각 수" 같은 단계와 "Final Answer"까지, 교사가 동의하지 않는 토큰이 빨간 배경으로 칠해져 있습니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>빨간 칠이 풀이 전체에 고르게 있지 않고 <b>특정 지점</b>에 몰려 있다는 것이 요점입니다. 대부분의 토큰은 교사도 동의하고, 몇몇 갈림길에서만 학생이 어긋납니다. 그 갈림길에 학습 신호가 집중됩니다.</span><span class="src">원본 슬라이드 p.101 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=101" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/09/slides/p102.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/09/slides/p102.jpg" alt="Qwen3 사후 학습 파이프라인 (원본 슬라이드 p.102)" loading="lazy"></a><figcaption><b class="step-t">실제 모델: Qwen3</b><span class="cap-row"><span class="lbl">그림에서</span>Qwen3 사후 학습 파이프라인입니다. 대표(Flagship) 모델은 기본 모델 → 1단계 긴 CoT 콜드 스타트 → 2단계 추론 RL → 3단계 사고 모드 융합 → 4단계 일반 RL을 거쳐 Qwen3-235B-A22B와 Qwen3-32B가 됩니다. 경량(Lightweight) 모델은 기본 모델에서 '강한 모델 → 약한 모델 증류'를 거쳐 Qwen3-30B-A3B와 14B/8B/4B/1.7B/0.6B가 됩니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>큰 모델은 비싼 4단계를 다 밟지만, 작은 모델들은 그 큰 모델을 <b>교사로</b> 삼아 증류로 한 번에 만듭니다. 6절 표의 "강한 교사가 있고 더 싼 모델을 원함"을 실제 회사가 그대로 한 사례입니다.</span><span class="src">원본 슬라이드 p.102 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=102" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/09/slides/p103.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/09/slides/p103.jpg" alt="on-policy 증류와 RL 비교 결과 (원본 슬라이드 p.103)" loading="lazy"></a><figcaption><b class="step-t">결과</b><span class="cap-row"><span class="lbl">그림에서</span>Qwen3 기술 보고서의 표입니다. Off-policy 증류: AIME'24 55.0%, GPQA-Diamond 55.6%, GPU 시간 보고 없음. 여기에 강화학습 추가: 67.6%, 61.3%, <b>17,920</b> GPU 시간. 대신 on-policy 증류 추가: <b>74.4%, 63.3%, 1,800</b> GPU 시간. 아래 문장: on-policy 증류가 RL보다 효율적이었고 더 좋은 모델을 만들었다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>GPU 시간이 17,920 대 1,800이니 약 <b>10분의 1</b>입니다(해설용 계산). 그런데 점수는 오히려 더 높습니다. 신호가 촘촘하니 같은 양을 배우는 데 시도가 훨씬 적게 듭니다. 강한 교사가 있다면 RL보다 먼저 고려할 만한 이유입니다.</span><span class="src">원본 슬라이드 p.103 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=103" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
</div>
<button class="deep-close" type="button">▴ 접기</button>
</div>
</details>

표를 보면 장점이 바로 보입니다. RL처럼 **자기 분포에서** 배우므로 자기가 실제로 저지르는 실수에서 회복하는 법을 익히고, SFT처럼 **토큰마다** 신호를 받습니다. RL의 보상이 "맞았다/틀렸다" 정도의 정보라면, on-policy 증류는 토큰마다 "교사라면 여기서 이렇게 했을 것"을 알려 줍니다. 슬라이드에 따르면 RL보다 효율적이었고 더 좋은 모델을 만들었습니다.

## 5. 에이전트가 최적화를 맡으면

여기서 질문을 하나 던져 봅시다. 최적화하는 일 자체를 에이전트에게 맡기면 어떨까요?

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=108" target="_blank" rel="noopener"><img src="/assets/img/cs329z/09/p108.jpg" alt="Darwin Gödel Machine: 자기 코드를 고치며 진화하는 에이전트 (원본 슬라이드 p.108)" loading="lazy"></a><figcaption>Darwin Gödel Machine: 자기 코드를 고치며 진화하는 에이전트 · 출처: Stanford CS 329Z 9강 슬라이드 p.108 (Diyi Yang, Michael Ryan, John Yang) · 원 그림: Zhang et al. (2026) · <a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=108" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

**Darwin Gödel Machine**(Zhang et al., 2026)에서는 코딩 에이전트가 **자기 코드를** 고치며 진화합니다. 다음에 스스로를 고칠 부모를 고를 때, 성능이 좋을수록 그리고 이미 낳은 자식이 적을수록 높은 확률을 줍니다. 실험에서 두 가지가 결정적이었습니다. 별도의 메타 에이전트가 아니라 **부모 자신이** 자기를 고치는 것, 그리고 늘 최신 버전 위에 쌓지 않고 **과거의 부모로 돌아가기도** 하는 열린 탐색입니다.

<details class="deep">
<summary><span class="deep-tag">깊이 보기</span><span class="deep-t">Darwin Gödel Machine 그림과 결과</span><span class="deep-m">슬라이드 2장</span></summary>
<div class="deep-body">
<p>DGM의 진화 루프와, 두 요소를 빼 봤을 때의 결과를 봅니다.</p>
<div class="stepper">
<figure class="step"><a href="/assets/img/cs329z/09/slides/p107.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/09/slides/p107.jpg" alt="Darwin Gödel Machine의 진화 루프 (원본 슬라이드 p.107)" loading="lazy"></a><figcaption><b class="step-t">진화 루프</b><span class="cap-row"><span class="lbl">그림에서</span>왼쪽 아카이브에 에이전트들이 가계도처럼 쌓여 있습니다. 부모를 고르고(select), 자기 수정(Self-modify: 코딩 에이전트가 자기 저장소와 자기 개선 지시를 받아 기능을 고친 코드 diff를 냄), 벤치마크에서 평가(Evaluate on benchmark: 새 코딩 에이전트가 GitHub 저장소와 이슈를 받아 문제를 푸는 diff를 냄)한 뒤, 아카이브에 추가(add)합니다. 아래: 부모는 성능에 비례하고 자식 수에 반비례하게 고른다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>"자식 수에 반비례"가 재미있는 부분입니다. 이미 자식을 많이 낳은 부모는 덜 뽑힙니다. 그래야 한 계통만 파고들지 않고, 덜 탐색된 가지에도 기회가 갑니다. 생물 진화에 빗대 '다윈'이라는 이름이 붙었습니다.</span><span class="src">원본 슬라이드 p.107 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=107" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/09/slides/p109.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/09/slides/p109.jpg" alt="DGM의 요소 제거 실험 결과 (원본 슬라이드 p.109)" loading="lazy"></a><figcaption><b class="step-t">무엇이 결정적이었나</b><span class="cap-row"><span class="lbl">그림에서</span>왼쪽은 SWE-bench, 오른쪽은 Polyglot에서 반복(가로축 0~80)에 따른 최고 에이전트의 점수입니다. SWE-bench에서 DGM(파랑)은 약 0.20에서 <b>0.50</b>까지 오르고, 자기 개선 없는 버전(초록)은 약 0.39, 열린 탐색 없는 버전(노랑)은 약 0.23에 머뭅니다. 빨간 점선은 검증된 오픈소스 최고 수준입니다. Polyglot에서는 DGM이 약 0.38, 자기 개선 없음 약 0.28, 열린 탐색 없음 약 0.18이고, 점선은 대표 에이전트 기준선(Aider)입니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>두 요소 중 하나만 빼도 크게 떨어집니다. 특히 열린 탐색이 없으면(늘 최신 버전 위에만 쌓으면) 거의 늘지 않습니다. 한 번 나쁜 방향으로 고치면 거기서 빠져나오지 못하기 때문입니다. <b>되돌아갈 수 있는 아카이브</b>가 진화의 안전망 역할을 합니다.</span><span class="src">원본 슬라이드 p.109 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=109" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
</div>
<button class="deep-close" type="button">▴ 접기</button>
</div>
</details>

**Meta-Harness**는 메타 에이전트에게 지금까지의 모든 하네스 버전과 결과를 보여 주고 다음에 무엇을 고칠지 정하게 합니다. 시간이 갈수록 특정 도메인 문제에 맞는 하네스가 만들어집니다.

<details class="deep">
<summary><span class="deep-tag">깊이 보기</span><span class="deep-t">Meta-Harness 그림과 결과</span><span class="deep-m">슬라이드 2장</span></summary>
<div class="deep-body">
<p>메타 에이전트가 무엇을 보고 하네스를 고치는지, 그리고 결과를 봅니다.</p>
<div class="stepper">
<figure class="step"><a href="/assets/img/cs329z/09/slides/p110.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/09/slides/p110.jpg" alt="Meta-Harness의 루프 (원본 슬라이드 p.110)" loading="lazy"></a><figcaption><b class="step-t">모든 경험을 파일 시스템에</b><span class="cap-row"><span class="lbl">그림에서</span>① 모든 경험이 담긴 파일 시스템을 보고 메타 에이전트가 하네스 코드를 제안하고, ② 하네스 + LLM으로 과제를 풀어 평가하고, ③ 모든 로그를 파일 시스템에 저장합니다. 저장되는 것은 제안된 코드, 추론 기록, 평가 점수입니다. 아래: 메타 에이전트가 이전의 <b>모든</b> 경험을 보고 다음에 무엇을 고칠지 정한다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>앞의 OPRO는 "지시문과 점수"만 보여 줬습니다. Meta-Harness는 코드, 실행 기록, 점수를 <b>전부 파일로</b> 남기고, 메타 에이전트가 필요한 것을 직접 찾아 읽게 합니다. 요약하면 정보가 빠지니, 원본을 다 두고 에이전트가 알아서 뒤지게 한 것입니다.</span><span class="src">원본 슬라이드 p.110 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=110" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/09/slides/p111.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/09/slides/p111.jpg" alt="Meta-Harness 결과 (원본 슬라이드 p.111)" loading="lazy"></a><figcaption><b class="step-t">결과</b><span class="cap-row"><span class="lbl">그림에서</span>왼쪽은 하네스 평가 횟수에 따른 최고 성능입니다. Meta-Harness(빨강)가 10번 안쪽에서 빠르게 55% 안팎까지 오르고, TTT-Discover, OpenEvolve, ACE는 40%대에 머뭅니다. 오른쪽은 TerminalBench-2 통과율입니다. <b>Meta-Harness 37.6</b>, 사람이 만든 하네스는 Goose 35.5, Terminus-KIRA 33.7, Mini-SWE-Agent 29.8, Terminus-2 28.3, Claude Code 27.5.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>사람이 공들여 만든 유명 하네스들보다 자동으로 찾은 하네스가 높았습니다. 앞 강의들에서 본 "하네스가 성능을 좌우한다"는 이야기의 연장입니다. 이제는 그 하네스를 짜는 일도 에이전트가 할 수 있게 된 셈입니다.</span><span class="src">원본 슬라이드 p.111 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=111" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
</div>
<button class="deep-close" type="button">▴ 접기</button>
</div>
</details>

**Autoresearch**(Karpathy)는 에이전트에게 저장소를 주고 아이디어를 내서 변경을 만들게 합니다. 실험을 돌려 지표가 좋아지면 그 위에 쌓고, 아니면 되돌립니다. 결과는 기록으로 남깁니다.

<details class="deep">
<summary><span class="deep-tag">깊이 보기</span><span class="deep-t">Autoresearch 루프와 프롬프트</span><span class="deep-m">슬라이드 3장</span></summary>
<div class="deep-body">
<p>Autoresearch의 루프, 실제 프롬프트, 그리고 진행 그래프를 봅니다.</p>
<div class="stepper">
<figure class="step"><a href="/assets/img/cs329z/09/slides/p113.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/09/slides/p113.jpg" alt="Autoresearch 루프 (원본 슬라이드 p.113)" loading="lazy"></a><figcaption><b class="step-t">루프 그림</b><span class="cap-row"><span class="lbl">그림에서</span>컨텍스트 읽기 → 변경 제안 → 커밋하고 학습 → 지표가 좋아졌나? 예이면 유지(변경 보관), 아니면 되돌리기(git reset) → 결과를 results.tsv에 기록 → 반복. 출처는 Cerebras 블로그 "autoresearch 루프가 부정행위를 못 하게 막는 법"입니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>연구자가 하는 일 그대로입니다. 아이디어를 내고, 실험하고, 좋으면 남기고 아니면 버리고, 노트에 적습니다. 다른 점은 이 루프를 <b>밤새 쉬지 않고</b> 돈다는 것입니다.</span><span class="src">원본 슬라이드 p.113 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=113" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/09/slides/p114.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/09/slides/p114.jpg" alt="Autoresearch 프롬프트의 실험 루프 (원본 슬라이드 p.114)" loading="lazy"></a><figcaption><b class="step-t">실제 프롬프트</b><span class="cap-row"><span class="lbl">그림에서</span>"실험 루프" 섹션입니다. 실험은 전용 브랜치에서 돈다. 영원히 반복: git 상태 확인, 실험 아이디어로 train.py 직접 수정, git commit, 실험 실행(uv run train.py &gt; run.log 2&gt;&amp;1, 출력을 컨텍스트에 흘려 넣지 말 것), 결과 읽기(grep으로 val_bpb), 결과가 비어 있으면 충돌한 것이니 로그 끝을 읽고 고쳐 보되 안 되면 포기, 결과를 tsv에 기록(커밋하지 말 것), val_bpb가 나아졌으면 브랜치를 전진, 같거나 나쁘면 git reset으로 되돌림. 끝에: "너는 완전히 자율적인 연구자로서 이것저것 시도한다. 되면 남기고, 안 되면 버린다."</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>작은 규칙들이 눈에 띕니다. 실험 출력을 <b>파일로 보내라</b>(컨텍스트가 넘치지 않게), 결과 표는 <b>커밋하지 마라</b>(되돌려도 기록은 남게). 이런 규칙이 앞의 "좋은 스웜은 좋은 환경에서 나온다"는 8강의 교훈과 같은 이야기입니다.</span><span class="src">원본 슬라이드 p.114 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=114" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/09/slides/p115.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/09/slides/p115.jpg" alt="Autoresearch 진행 그래프 (원본 슬라이드 p.115)" loading="lazy"></a><figcaption><b class="step-t">진행 그래프</b><span class="cap-row"><span class="lbl">그림에서</span>제목: Autoresearch 진행, 실험 83회, 유지한 개선 15회. 가로축은 실험 번호, 세로축은 검증 BPB(낮을수록 좋음)이고, 초록 계단선(지금까지 최고)이 약 0.998에서 약 0.977까지 내려갑니다. 유지된 점마다 짧은 설명이 붙어 있습니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>83번 시도해 15번만 남았습니다. 나머지 68번은 되돌렸습니다(해설용 계산). 대부분의 아이디어는 실패하고, 계단은 드문드문 내려갑니다. 사람 연구와 똑같은 모양입니다. 그리고 이 계단은 지표가 정직할 때만 의미가 있습니다. 그래서 다음 문단의 '부정행위' 이야기가 나옵니다.</span><span class="src">원본 슬라이드 p.115 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=115" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
</div>
<button class="deep-close" type="button">▴ 접기</button>
</div>
</details>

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

<details class="deep">
<summary><span class="deep-tag">깊이 보기</span><span class="deep-t">6절의 근거가 된 두 그래프</span><span class="deep-m">슬라이드 2장</span></summary>
<div class="deep-body">
<p>"프롬프트는 샘플 효율, 가중치는 규모"라는 결론의 근거 그래프 두 장입니다.</p>
<div class="stepper">
<figure class="step"><a href="/assets/img/cs329z/09/slides/p119.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/09/slides/p119.jpg" alt="GEPA와 GRPO의 롤아웃 수 대비 성능 (원본 슬라이드 p.119)" loading="lazy"></a><figcaption><b class="step-t">프롬프트 최적화의 샘플 효율</b><span class="cap-row"><span class="lbl">그림에서</span>GEPA 논문의 그래프입니다. (a) HotpotQA, Qwen3 8B: GEPA는 수천 번 안쪽의 롤아웃으로 60점대에 오르고, GRPO는 2만 4천 번 가까이 롤아웃해도 50점대 초반에 머뭅니다. (b) IFBench, Qwen3 8B도 비슷한 모양입니다. 아래 문장: 프롬프트 최적화가 RL보다 훨씬 샘플 효율적이다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>가로축이 롤아웃(실행) 횟수입니다. 에이전트 과제에서 롤아웃 한 번은 환경을 띄우고 여러 단계를 돌리는 일이라 비쌉니다. 그래서 <b>적은 롤아웃으로 오르는</b> 쪽이 실무에서 큰 장점이 됩니다.</span><span class="src">원본 슬라이드 p.119 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=119" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/09/slides/p120.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/09/slides/p120.jpg" alt="OpenThoughts-Agent 데이터 규모별 성능 (원본 슬라이드 p.120)" loading="lazy"></a><figcaption><b class="step-t">가중치 최적화의 규모</b><span class="cap-row"><span class="lbl">그림에서</span>OpenThoughts-Agent의 데이터 규모별 그래프(앞의 SFT 절에서 본 것과 같은 그래프)입니다. 아래 문장: 가중치 최적화는 데이터를 더 많이 먹지만, 수천, 수만 개의 예시로 효과적으로 계속 성장할 수 있다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>두 그래프를 나란히 놓으면 결론이 나옵니다. 데이터가 적을 때는 프롬프트, 많을 때는 가중치. 그리고 BetterTogether처럼 <b>둘을 번갈아</b> 쓸 수도 있습니다.</span><span class="src">원본 슬라이드 p.120 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=120" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
</div>
<button class="deep-close" type="button">▴ 접기</button>
</div>
</details>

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
