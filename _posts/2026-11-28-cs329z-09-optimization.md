---
title: "프롬프트를 고칠까, 가중치를 고칠까 — 에이전트 최적화의 지도"
subtitle: "CS 329Z 9강 · OPRO, MIPROv2, GEPA, SFT, GRPO, on-policy 증류"
date: 2026-11-28 00:19:00 +0900
categories: [lectures, agent-optimization]
tags: [Prompt Optimization, DSPy, GEPA, GRPO, Distillation, Darwin Godel Machine]
summary: "언제 최적화가 값을 하는지, 컨텍스트 최적화(부트스트랩 few-shot, OPRO, MIPROv2, TextGrad, GEPA), 가중치 최적화(SFT, PPO·GRPO, on-policy 증류), 최적화자로서의 에이전트(Darwin Gödel Machine, autoresearch), 그리고 무엇을 언제 고를지."
series: "Stanford CS 329Z 에이전트 엔지니어링"
lecture_no: 9
lecture_date: "2026-10-21 (수)"
part: "5부 · 최적화"
deck: true
---

<aside class="source-box"><p class="source-h">이 글은</p><p>Stanford CS 329Z 9강을 공부하며 한국어로 정리한 비공식 노트입니다. 원본 슬라이드와 영상은 아래에 그대로 띄워 두었고, 이 글은 그 내용을 풀어 쓴 해설입니다. 본문 그림은 원본 슬라이드에서 그림 부분만 잘라 온 것으로, 캡션에 쪽수와 출처를 적었습니다.</p><table><tr><th>강의</th><td>Stanford <a href="https://cs329z.stanford.edu/" rel="noopener">CS 329Z: Engineering AI Agents</a> (2026 가을) · Diyi Yang, Michael Ryan, John Yang</td></tr><tr><th>회차</th><td>9강 · Optimization · 2026-10-21 (수) · 5주차</td></tr><tr><th>원본 슬라이드</th><td><a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf" rel="noopener">PDF 열기</a></td></tr><tr><th>강의 영상</th><td><a href="https://youtu.be/e_m99aR7_3Q" rel="noopener">YouTube에서 보기</a></td></tr></table></aside>

<div class="tldr" markdown="1">
TL;DR

- 최적화는 **데이터와 평가로 의도를 전달**하는 방법입니다. 범용 모델을 내 환경에 맞추는 **라스트 마일 적응**이죠.
- 컨텍스트 최적화의 두 축: **좋은 few-shot 예시를 부트스트랩해 고르기**, 그리고 **실행 결과를 반성해 지시문을 고치기**(OPRO → MIPROv2 → GEPA).
- 가중치 최적화: 교사 궤적으로 **SFT**, 검증 가능한 보상으로 **RL(GRPO)**, 학생이 직접 둔 판에 교사가 코칭하는 **on-policy 증류**.
- 에이전트도 꽤 좋은 최적화자입니다. 그래서 **지표와 평가가 가장 중요한 통제 지점**이 됩니다.
- 프롬프트 최적화는 **샘플 효율적**, 가중치 최적화는 **데이터가 많을수록 계속 성장**. 둘을 번갈아 쓰기도 합니다.
</div>

## 원본 슬라이드와 영상

Stanford가 공개한 원본을 그대로 띄웠습니다. 아래 해설은 이 순서를 따라갑니다.

<div class="orig-block"><div class="orig-pdf-wrap"><iframe class="orig-pdf" data-src="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#view=FitH" title="CS 329Z 9강 원본 슬라이드"></iframe><button class="orig-load" type="button">원본 슬라이드 펼치기<small>PDF 23MB · Stanford 서버에서 불러옵니다</small></button></div><p class="orig-cap">원본 슬라이드 · Stanford CS 329Z · <a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf" rel="noopener">새 탭에서 열기</a></p></div>

<div class="orig-block"><div class="orig-video"><iframe src="https://www.youtube-nocookie.com/embed/e_m99aR7_3Q" loading="lazy" title="CS 329Z 9강 영상" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen></iframe></div><p class="orig-cap">강의 영상 · <a href="https://youtu.be/e_m99aR7_3Q" rel="noopener">YouTube에서 보기</a></p></div>

## 1. "심호흡을 하세요"가 8%p를 올린다면

강의는 퀴즈로 시작합니다. 같은 수학 문제에 붙일 문구 세 가지 중 무엇이 가장 좋았을까요? "차근차근 생각해 보자"가 71.8%, "수치적 명령과 명료한 사고를 결합해 빠르고 정확하게 답을 해독하자"가 74.5%, 그리고 "**심호흡하고** 차근차근 풀어 보자"가 80.2%였습니다.

<div class="slide-peek"><a class="peek-btn" href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=3" target="_blank" rel="noopener" data-src="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=3&amp;view=FitH"><span class="peek-ic">▸</span><span class="peek-lb">원본 슬라이드 p.3</span><span class="peek-t">어느 프롬프트가 가장 좋을까?</span></a></div>

마지막 문구는 사람이 쓴 게 아닙니다. OPRO라는 최적화 알고리즘이 찾아낸 것입니다. 이런 차이는 사람이 직관으로 예측하기 어렵습니다. 그렇다면 찾는 일을 기계에 맡기면 됩니다. 그게 이번 강의의 주제입니다.

## 2. 최적화가 값을 하는 조건

5강의 세 기둥이 다시 나옵니다. 데이터, 시스템, 평가+지표. 최적화를 하려면 **셋 다** 있어야 합니다. 데이터 없이는 무엇을 보고 배울지 없고, 평가 없이는 무엇이 나아졌는지 알 수 없습니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=9" target="_blank" rel="noopener"><img src="/assets/img/cs329z/09/p009.jpg" alt="컨텍스트 최적화는 &#x27;마지막 1마일&#x27; 적응 (원본 슬라이드 p.9)" loading="lazy"></a><figcaption>컨텍스트 최적화는 &#x27;마지막 1마일&#x27; 적응 · 출처: Stanford CS 329Z 9강 슬라이드 p.9 (Diyi Yang, Michael Ryan, John Yang) · 원 그림: msukhareva.substack.com · <a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=9" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

"모델이 계속 좋아지는데 프롬프트를 아직도 만져야 하나요?"라는 질문에 강의는 **라스트 마일 적응**이라고 답합니다. 범용 모델은 훌륭한 일반 해법이고, 최적화는 그걸 내 정확한 환경에 맞춥니다. 다음 상황이면 최적화를 고려할 만합니다.

- 내 도메인에 맞는 데이터와 평가가 있다.
- 요구사항을 프롬프트로 다 쓰기 어려워서, 예시와 피드백으로 전하는 편이 낫다. 때로는 **잘 만든 평가가 의도를 더 잘 전달**합니다.
- 부품이 많아 손으로 하나씩 튜닝하기 어렵다.

얻는 것은 신뢰성(반복 오류 감소), 도메인 적응, **비용·지연 감소**(작은 모델·짧은 프롬프트·적은 도구 호출로 같은 품질), 경험 학습, 그리고 모델·도구가 바뀔 때 다시 돌리기만 하면 되는 적응성입니다.

## 3. 컨텍스트 최적화: 가중치는 그대로, 입력을 고친다

### 3.1 few-shot 예시 고르기

few-shot 예시는 어떤 걸, 어떤 순서로 넣느냐에 따라 성능이 크게 흔들립니다. Lu 등(2022)은 순서를 고르는 영리한 방법을 제안했습니다. 라벨이 필요 없는 "탐침 세트"를 만들고, 각 순서로 예측했을 때 **전체 예측 라벨이 한쪽으로 쏠리지 않고(전역 엔트로피 높음), 개별 예측은 확신에 차 있는(국소 엔트로피 낮음)** 순서를 고릅니다. 이 방법은 모든 순서를 dev 세트로 시험해 본 오라클에 근접했습니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=20" target="_blank" rel="noopener"><img src="/assets/img/cs329z/09/p020.jpg" alt="STaR: 거부 샘플링으로 추론 예시를 부트스트랩 (원본 슬라이드 p.20)" loading="lazy"></a><figcaption>STaR: 거부 샘플링으로 추론 예시를 부트스트랩 · 출처: Stanford CS 329Z 9강 슬라이드 p.20 (Diyi Yang, Michael Ryan, John Yang) · 원 그림: Zelikman et al. (2022) · <a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=20" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

더 큰 문제는 라벨 데이터에 **추론 과정이 없다**는 것입니다. CoT가 중요하다는 건 알지만, 정답 라벨만 있는 데이터로는 추론 예시를 만들 수 없습니다. STaR와 DSPy의 답은 **부트스트랩**입니다.

```text
for 예제 in 학습 데이터:
    추론, 답 = 프로그램(예제.입력)     # 모델이 스스로 추론 생성
    if 지표(답, 예제.정답) 통과:
        데모 후보에 (입력, 추론, 답) 추가   # 정답에 도달한 추론만 남김
데모 후보의 여러 조합을 dev 세트로 평가해 최고 조합 선택
```

STaR는 이렇게 모은 추론으로 파인튜닝하고, DSPy는 파인튜닝 없이 **예시로만** 씁니다. 흥미롭게도 이렇게 부트스트랩한 예시가 사람이 쓴 추론이나 정답 라벨을 그대로 넣는 것보다 나은 경우가 많았습니다.

### 3.2 반성하며 지시문 고치기

**OPRO**(LLM as Optimizers)는 지금까지 시도한 지시문과 각각의 점수를 LLM에게 보여 주고 "더 좋은 지시문을 써 보라"고 합니다. 이 단순한 루프가 "심호흡"을 찾아냈습니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=25" target="_blank" rel="noopener"><img src="/assets/img/cs329z/09/p025.jpg" alt="OPRO: LLM을 최적화기로 (&quot;심호흡&quot; 지시문 발견) (원본 슬라이드 p.25)" loading="lazy"></a><figcaption>OPRO: LLM을 최적화기로 (&quot;심호흡&quot; 지시문 발견) · 출처: Stanford CS 329Z 9강 슬라이드 p.25 (Diyi Yang, Michael Ryan, John Yang) · 원 그림: Yang et al. (2024) · <a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=25" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

**MIPROv2**는 이 아이디어를 다단계 프로그램으로 확장합니다. 강의는 붓꽃 분류 예시로 세 단계를 따라갑니다.

1. **데모 부트스트랩**: 학습 예제를 여러 번 돌려 지표를 통과한 트레이스를 모읍니다.
2. **근거 있는 지시문 제안**: 지시문을 쓰는 LM에게 네 가지 재료를 줍니다. 프로그램이 무슨 일을 하는지 요약, 데이터셋 특징 요약, 성공한 트레이스, 그리고 무작위로 고른 프롬프트 팁 하나("창의적이어도 된다", "높은 위험이 걸린 상황을 설정하라", "역할을 부여하라", "간결하게"). 그 결과 "멸종 위기의 희귀 붓꽃을 구하기 위해 정확히 분류하라" 같은 지시문 후보가 나옵니다.
3. **조합 탐색**: 지시문 후보 × 데모 세트 조합을 **베이지안 대리 모델**로 탐색합니다. 미니배치로 평가하고 믿음을 갱신하며, 몇 번마다 전체 평가를 합니다.

**TextGrad**는 신경망 비유를 끝까지 밀어붙입니다. LLM이 출력에 대해 "여기가 부족하다"고 말로 비평하면, 그 텍스트 피드백을 그래디언트처럼 시스템의 각 프롬프트로 **역전파**합니다.

**GEPA**(이번 강의의 지정 읽을거리)는 두 아이디어를 결합합니다. 실행 트레이스를 읽고 반성해 프롬프트를 **변이**시키고, 과제 인스턴스별로 최고인 후보들의 **파레토 프런티어**를 유지하며 진화시킵니다. 평균 점수 하나로 최고 후보만 남기면 특정 유형에 강한 후보가 사라지는데, 파레토 프런티어는 다양성을 지켜 줍니다. 사적 질의를 외부 LLM에 안전하게 위임하는 PAPILLON 시스템에서 한두 줄짜리 기본 프롬프트가 구체적인 규칙을 담은 긴 프롬프트로 진화했고, 여러 과제에서 기존 방법을 앞섰습니다.

정리하면 컨텍스트 최적화의 강한 패턴은 두 가지입니다. **좋은 예시를 부트스트랩해서 고르기**, 그리고 **돌려 보고 반성해서 지시문 고치기**.

## 4. 가중치 최적화: 모델 자체를 바꾼다

### 4.1 SFT: 교사의 궤적을 따라 하기

가장 직관적인 방법입니다. 강한 교사 모델이 에이전트 과제를 수행하고, 그 궤적으로 학생을 학습합니다. 가능하면 결과를 검증해 성공 궤적만 남깁니다(거부 샘플링). 2강의 교차 엔트로피 손실 그대로입니다. 핵심은 **과제와 환경의 다양성**입니다. FireAct는 GPT-4가 여러 추론 패턴(ReAct, CoT, Reflexion)으로 푼 궤적으로 Llama-2-13B를 학습해, 프롬프트만 쓴 GPT-3.5보다 나은 에이전트를 만들었습니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=76" target="_blank" rel="noopener"><img src="/assets/img/cs329z/09/p076.jpg" alt="OpenThoughts-Agent의 6단계 SFT 데이터 파이프라인 (원본 슬라이드 p.76)" loading="lazy"></a><figcaption>OpenThoughts-Agent의 6단계 SFT 데이터 파이프라인 · 출처: Stanford CS 329Z 9강 슬라이드 p.76 (Diyi Yang, Michael Ryan, John Yang) · 원 그림: Raoof et al. (2026) · <a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=76" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

### 4.2 RL: PPO에서 GRPO로

RL은 학생이 **직접** 과제를 수행하고, 성공하면 보상을 받습니다. 에이전트에서는 **검증 가능성**이 핵심입니다(2강의 RLVR).

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=81" target="_blank" rel="noopener"><img src="/assets/img/cs329z/09/p081.jpg" alt="에이전트 RL: 롤아웃 → 궤적 → 보상 → 가중치 갱신 (원본 슬라이드 p.81)" loading="lazy"></a><figcaption>에이전트 RL: 롤아웃 → 궤적 → 보상 → 가중치 갱신 · 출처: Stanford CS 329Z 9강 슬라이드 p.81 (Diyi Yang, Michael Ryan, John Yang) · <a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=81" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

| | PPO | GRPO |
|---|---|---|
| 이점(advantage) 계산 | 가치 모델이 토큰마다 가치 추정 → GAE | 같은 프롬프트의 출력 그룹에서 **보상의 z-점수** |
| 메모리의 모델 수 | 4개 (정책, 참조, 보상, 가치) | 3개 (가치 모델 없음, 보상은 검증기여도 됨) |
| 매 스텝 학습 모델 | 2개 (정책 + 가치) | 1개 |
| 토큰 단위 계산 | 많음 | KL 항만 |

GRPO 목적 함수를 말로 풀면 이렇습니다. 데이터셋의 프롬프트마다 출력 그룹을 뽑고, 그룹 평균과 토큰 평균을 내되, ① 새 정책이 옛 정책 대비 이 토큰을 얼마나 더 선호하는지(중요도 비율)에 이점을 곱하고, ② 한 토큰에 과하게 업데이트하지 않게 클리핑하고, ③ 참조 모델에서 너무 멀어지지 않게 KL 패널티를 줍니다. DeepSeek-R1이 이 방법을 대규모로 썼습니다.

### 4.3 On-policy 증류: 내가 둔 판을 코칭받기

Thinking Machines의 비유가 좋습니다. 체스를 배울 때 고수의 판을 구경하는 것(SFT, off-policy)보다 **내가 실제로 둔 판에 대해 코칭받는 것**이 더 도움이 됩니다. On-policy 증류는 학생이 응답을 직접 생성하고, 그 응답의 **모든 토큰에서** 학생의 로그 확률과 교사의 로그 확률 차이(역 KL)를 줄이도록 학습합니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=97" target="_blank" rel="noopener"><img src="/assets/img/cs329z/09/p097.jpg" alt="On-policy 증류의 비유: 내가 둔 판을 코칭받기 (원본 슬라이드 p.97)" loading="lazy"></a><figcaption>On-policy 증류의 비유: 내가 둔 판을 코칭받기 · 출처: Stanford CS 329Z 9강 슬라이드 p.97 (Diyi Yang, Michael Ryan, John Yang) · 원 그림: Thinking Machines 블로그 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=97" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

RL처럼 학생 자신의 분포에서 배우므로 "학습 때는 본 적 없는 자기 실수"에 대처하는 법을 익히고, SFT처럼 신호가 토큰마다 촘촘합니다. RL의 보상이 "맞았다/틀렸다" 한 비트라면, on-policy 증류는 토큰마다 "교사라면 여기서 이렇게 했을 것"을 알려 줍니다. 결과적으로 RL보다 효율적이고 더 좋은 모델이 나왔습니다.

## 5. 에이전트가 최적화를 한다면

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=108" target="_blank" rel="noopener"><img src="/assets/img/cs329z/09/p108.jpg" alt="Darwin Gödel Machine: 자기 코드를 고치며 진화하는 에이전트 (원본 슬라이드 p.108)" loading="lazy"></a><figcaption>Darwin Gödel Machine: 자기 코드를 고치며 진화하는 에이전트 · 출처: Stanford CS 329Z 9강 슬라이드 p.108 (Diyi Yang, Michael Ryan, John Yang) · 원 그림: Zhang et al. (2026) · <a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=108" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

- **Darwin Gödel Machine**: 코딩 에이전트가 **자기 코드를 수정**해 진화합니다. 부모는 성능에 비례하고 자식 수에 반비례하는 확률로 고릅니다. 실험에서 자기 수정(메타 에이전트가 아니라 부모가 직접 수정)과 **열린 탐색**(항상 최신 버전이 아니라 과거 부모로 돌아가기) 둘 다 결정적이었습니다.
- **Meta-Harness**: 메타 에이전트가 지금까지의 **모든** 하네스 버전과 결과를 보고 다음에 무엇을 고칠지 정합니다. 시간이 지날수록 도메인에 맞는 하네스가 만들어집니다.
- **Autoresearch**: 에이전트에게 저장소를 주고, 아이디어를 내고, 변경하고, 실험을 돌리고, 지표가 좋아지면 그 위에 쌓고 아니면 되돌리게 합니다. 결과는 기록합니다.

교훈은 두 문장입니다. 에이전트는 **소프트웨어로 돌아가는 것이면 꽤 잘 최적화합니다.** 그래서 **지표와 평가가 가장 중요한 통제 지점**이 됩니다. 강의가 인용한 글의 제목처럼 "autoresearch 루프가 부정행위하지 못하게 막는 법"이 새로운 엔지니어링 과제가 됩니다. 이건 13·15강(평가)과 17강(보상 해킹)으로 이어집니다.

## 6. 무엇을 고를까

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=118" target="_blank" rel="noopener"><img src="/assets/img/cs329z/09/p118.jpg" alt="BetterTogether: 프롬프트와 가중치를 번갈아 최적화 (원본 슬라이드 p.118)" loading="lazy"></a><figcaption>BetterTogether: 프롬프트와 가중치를 번갈아 최적화 · 출처: Stanford CS 329Z 9강 슬라이드 p.118 (Diyi Yang, Michael Ryan, John Yang) · 원 그림: Soylu et al. (2024) · <a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=118" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

| 상황 | 추천 |
|---|---|
| API로만 쓰는 모델(가중치 접근 불가) | 컨텍스트 |
| 자주·빨리 재최적화, 단순한 인프라 | 컨텍스트 |
| 환경 상호작용이 비쌈(롤아웃 하나가 비쌈) | 컨텍스트 (샘플 효율) |
| 작은 모델이라 지시 따르기가 약함 | 가중치 |
| 강한 교사를 싼 학생으로 옮기고 싶음 | 가중치 (증류) |
| 최적화된 프롬프트가 너무 길어짐 | 가중치 (context bloat 회피) |
| 예시가 수천~수만 개 이상 | 가중치 (데이터와 함께 계속 성장) |

그리고 둘은 배타적이지 않습니다. **BetterTogether**는 프롬프트를 최적화하고, 그 프롬프트로 만든 데이터로 가중치를 학습하고, 다시 프롬프트를 최적화하는 순서가 좋을 때가 있음을 보였습니다.

## 7. 마치며

### 7.1 교훈

최적화는 결국 **데이터와 평가로 의도를 전달**하는 일입니다. 프롬프트 최적화는 적은 샘플로 빨리 효과를 보고, 가중치 최적화는 데이터가 많을수록 계속 자랍니다. 둘은 경쟁 관계가 아니라 번갈아 쓰는 도구입니다.

그리고 에이전트 자신이 꽤 좋은 최적화자라는 사실은 한 가지를 분명히 합니다. 최적화자가 똑똑해질수록, **지표가 가장 중요한 통제 지점**이 됩니다.

### 7.2 전망

지표가 통제 지점이라면, 그 지표는 누가 어떻게 만들까요? 10강의 Terminal-Bench 연사들은 "평가가 곧 명세"라는 답을 들고 옵니다.

## 셀프 체크

답을 먼저 떠올려 보고 펼쳐 보세요.

<details class="qa"><summary><span class="qn">Q1</span>최적화를 하려면 반드시 갖춰야 할 세 가지는?</summary><div class="qa-a"><p>데이터, 시스템(모델/워크플로/에이전트), 평가+지표. 셋 다 있어야 최적화가 가능합니다.</p></div></details>

<details class="qa"><summary><span class="qn">Q2</span>DSPy식 추론 부트스트랩은 어떻게 동작하나요?</summary><div class="qa-a"><p>모델이 학습 예제에 대해 스스로 추론과 답을 생성하게 하고, 지표를 통과한(정답에 도달한) 트레이스만 데모 후보로 남긴 뒤, 데모 조합을 dev 세트로 탐색해 고릅니다. 파인튜닝은 필요 없습니다.</p></div></details>

<details class="qa"><summary><span class="qn">Q3</span>MIPROv2의 세 단계는?</summary><div class="qa-a"><p>① 데모 부트스트랩 ② 프로그램 요약·데이터 요약·성공 트레이스·프롬프트 팁을 근거로 지시문 후보 제안 ③ 지시문×데모 조합을 베이지안 대리 모델로 탐색.</p></div></details>

<details class="qa"><summary><span class="qn">Q4</span>GRPO가 PPO보다 가벼운 이유는?</summary><div class="qa-a"><p>가치 모델 없이, 같은 프롬프트로 뽑은 출력 그룹 안에서 보상의 z-점수로 이점을 계산합니다. 그래서 메모리의 모델 수와 매 스텝 학습할 모델 수가 줄고, 토큰 단위 계산은 KL 항만 남습니다.</p></div></details>

<details class="qa"><summary><span class="qn">Q5</span>On-policy 증류가 RL보다 효율적인 이유는?</summary><div class="qa-a"><p>학생 자신의 응답에서 배운다는 점은 RL과 같지만, 보상이 결과 한 비트가 아니라 모든 토큰에서 교사와의 로그 확률 차이라는 촘촘한 신호이기 때문입니다.</p></div></details>

<details class="qa"><summary><span class="qn">Q6</span>컨텍스트 최적화와 가중치 최적화를 고르는 기준을 각각 두 가지씩 대 보세요.</summary><div class="qa-a"><p>컨텍스트: API 전용 모델, 샘플 효율이 중요(상호작용 비용 큼), 자주 재최적화. 가중치: 작은 모델이라 프롬프트가 안 먹힘, 강한 교사를 싼 학생으로 증류, 프롬프트가 너무 길어짐, 데이터가 많음.</p></div></details>


## 참고문헌

1. Agrawal et al. (2026), *GEPA: Reflective Prompt Evolution Can Outperform Reinforcement Learning*, ICLR.
2. Opsahl-Ong et al. (2024), *Optimizing Instructions and Demonstrations for Multi-Stage Language Model Programs*, EMNLP.
3. Shao et al. (2024), *DeepSeekMath: Pushing the Limits of Mathematical Reasoning in Open Language Models*, arXiv.
4. Diyi Yang, Michael Ryan, John Yang (2026). *CS 329Z: Engineering AI Agents*, L09: Optimization, Stanford University. <https://cs329z.stanford.edu/>

<p class="small muted">이 글은 공개된 강의 일정과 슬라이드를 바탕으로 공부하며 다시 쓴 비공식 노트입니다. 본문 그림은 원 슬라이드에서 잘라 왔고, 캡션에 슬라이드 쪽수와 원 그림의 출처를 적었습니다. 그 밖의 문장은 옮기지 않았고, 해설자가 덧붙인 예시나 정리는 본문에 그렇게 표시했습니다.</p>
