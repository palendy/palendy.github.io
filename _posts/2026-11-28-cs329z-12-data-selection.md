---
title: "에이전트 데이터 고르기 — 어떤 과제로 학습하고, 어떤 궤적을 따라 할까"
subtitle: "CS 329Z 12강 · 어떤 과제로 학습하고 어떤 궤적을 모방할까"
date: 2026-11-28 00:22:00 +0900
categories: [lectures, agent-data]
tags: [Data Selection, Data Quality, Curriculum, SWE-bench Verified, Curation]
summary: "에이전트 과제와 궤적을 만드는 비용은 싸졌고, 이제 무엇을 남길지 고르는 일이 어려워졌습니다. 어떤 과제로 학습할지, 어떤 궤적을 모방할지, 데이터를 늘리는 것과 고르는 것 중 무엇이 나은지 따라갑니다."
series: "Stanford CS 329Z 에이전트 엔지니어링"
lecture_no: 12
lecture_date: "2026-11-02 (월)"
part: "6부 · 에이전트를 위한 데이터"
deck: true
---

<aside class="source-box"><p class="source-h">이 글은</p><p>Stanford CS 329Z 12강을 공부하며 한국어로 정리한 비공식 노트입니다. 원본 슬라이드와 영상은 아래에 그대로 띄워 두었고, 이 글은 그 내용을 풀어 쓴 해설입니다. 본문 그림은 원본 슬라이드에서 그림 부분만 잘라 온 것으로, 캡션에 쪽수와 출처를 적었습니다.</p><table><tr><th>강의</th><td>Stanford <a href="https://cs329z.stanford.edu/" rel="noopener">CS 329Z: Engineering AI Agents</a> (2026 가을) · Diyi Yang, Michael Ryan, John Yang</td></tr><tr><th>회차</th><td>12강 · Data Selection &amp; Quality · 2026-11-02 (월) · 7주차</td></tr><tr><th>원본 슬라이드</th><td><a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf" rel="noopener">PDF 열기</a></td></tr><tr><th>강의 영상</th><td><a href="https://youtu.be/y2cwbmOy12U" rel="noopener">YouTube에서 보기</a></td></tr></table></aside>

<div class="tldr" markdown="1">
TL;DR

- 에이전트 과제와 궤적은 이제 싸게 만들 수 있고, 어려운 일은 **무엇을 남길지** 정하는 것입니다. 데이터가 나빠지는 방식은 틀린 신호, 신호 없음, 중복 신호 세 가지입니다.
- 과제는 실행해 보고 검증한 뒤, **모델이 가끔만 푸는 것**을 남기고, 모델이 나아지면 다시 고릅니다.
- 테스트를 통과한 궤적이 모두 좋은 시연은 아닙니다. 치팅으로 통과했거나 엉성한 단계가 섞였을 수 있습니다. 반대로 **실패한 궤적도** 표시를 달면 학습에 도움이 됩니다.
- 후보가 적을 때는 골라내는 것이 효과가 크고, 데이터가 많을 때는 **양과 다양성**이 이깁니다.
</div>

## 원본 슬라이드와 영상

Stanford가 공개한 원본 슬라이드와 영상입니다. 아래 글은 슬라이드 순서를 따라갑니다.

<div class="orig-block"><div class="orig-pdf-wrap"><iframe class="orig-pdf" data-src="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#view=FitH" title="CS 329Z 12강 원본 슬라이드"></iframe><button class="orig-load" type="button">원본 슬라이드 펼치기<small>PDF 6MB · Stanford 서버에서 불러옵니다</small></button></div><p class="orig-cap">원본 슬라이드 · Stanford CS 329Z · <a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf" rel="noopener">새 탭에서 열기</a></p></div>

<div class="orig-block"><div class="orig-video"><iframe src="https://www.youtube-nocookie.com/embed/y2cwbmOy12U" loading="lazy" title="CS 329Z 12강 영상" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen></iframe></div><p class="orig-cap">강의 영상 · <a href="https://youtu.be/y2cwbmOy12U" rel="noopener">YouTube에서 보기</a></p></div>

## 1. 만들기는 싸고, 고르기는 어렵다

11강에서 본 것처럼 에이전트 데이터를 만드는 방법은 이미 많습니다. 버그를 주입하고, 튜토리얼을 재생하고, 시뮬레이터를 돌리면 과제와 궤적이 쏟아집니다. 규모를 보면 실감이 납니다. Meta FAIR의 CWM은 3,150개 저장소에서 만든 Docker 이미지 1만 200개로 에이전트 궤적 **300만 개**를 만들었습니다. 그리고 그다음 질문에 부딪혔습니다. 이 중 무엇을 남길까?

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=8" target="_blank" rel="noopener"><img src="/assets/img/cs329z/12/p008.jpg" alt="데이터 파이프라인의 단계마다 데이터를 버린다 (원본 슬라이드 p.8)" loading="lazy"></a><figcaption>데이터 파이프라인의 단계마다 데이터를 버린다 · 출처: Stanford CS 329Z 12강 슬라이드 p.8 (Diyi Yang, Michael Ryan, John Yang) · <a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=8" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

CWM의 선택이 흥미롭습니다. 같은 저장소 안에서 서로 너무 비슷한 궤적(Jaccard 유사도 0.5 이상)은 지웠지만, **실패한 시도는 남겼습니다**. 왜일까요? 목표가 문제를 푸는 에이전트가 아니라, 코드 환경이 어떻게 반응하는지를 아는 **세계 모델**이었기 때문입니다. 실패도 "환경이 이렇게 반응한다"는 소중한 정보였던 겁니다. 무엇을 남길지는 무엇을 가르치려는지에 따라 달라집니다.

데이터 파이프라인의 모든 단계가 데이터를 버립니다. 후보 과제에서 유효한 과제를, 유효한 과제에서 학습 가능한 과제를 고르고(2절), 롤아웃에서 남길 궤적을 고르고(3절), 최종 학습 혼합을 정합니다(4절).

학습 데이터가 나빠지는 방식은 세 가지입니다.

- **틀린 신호**: 검증기가 망가졌거나 해킹으로 성공한 경우
- **신호 없음**: 과제가 너무 쉽거나 너무 어려운 경우
- **중복 신호**: 같은 종류의 데이터만 더 쌓이는 경우

그리고 강의 전체를 관통하는 질문이 하나 있습니다. 손으로 고른 궤적 **78개**가 1만 개를 이겼다는 LIMI처럼 적은 것이 나을까요, 규모가 커지면 고르는 방법보다 양이 중요하다는 Orchard처럼 많은 것이 나을까요? 4절에서 답을 찾아봅니다.

## 2. 어떤 과제로 학습할까

강의는 과제 선택을 하나의 루프로 봅니다.

1. 망가졌거나 믿을 수 없는 과제를 거릅니다(SWE-bench Verified).
2. 실제로 돌려서 유효한지 확인합니다(APIGen, CodeMidas).
3. 모델이 가끔 푸는 과제를 남깁니다(DAPO, LEGO-RL).
4. 모델이 나아지면 다시 고릅니다(WebRL).

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=14" target="_blank" rel="noopener"><img src="/assets/img/cs329z/12/p014.jpg" alt="과제 선택 루프: 거르고, 실행해 확인하고, 가끔 푸는 것을 남기고, 다시 고른다 (원본 슬라이드 p.14)" loading="lazy"></a><figcaption>과제 선택 루프: 거르고, 실행해 확인하고, 가끔 푸는 것을 남기고, 다시 고른다 · 출처: Stanford CS 329Z 12강 슬라이드 p.14 (Diyi Yang, Michael Ryan, John Yang) · <a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=14" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

### 2.1 망가진 과제 거르기

OpenAI의 SWE-bench Verified 작업은 사람 손으로 이 일을 했습니다. Python 개발자 **93명**이 원본 SWE-bench에서 무작위로 뽑은 1,699개 샘플을 검토했고, 샘플마다 세 명이 라벨을 달아 가장 심각한 라벨을 채택했습니다. 결과는 충격적이었습니다. 38.3%는 문제 설명이 불충분하다고, 61.1%는 단위 테스트가 불공정하다고 표시되었고, 전체의 **68.3%**가 걸러졌습니다. 셋 중 둘이 망가진 과제였던 겁니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=16" target="_blank" rel="noopener"><img src="/assets/img/cs329z/12/p016.jpg" alt="SWE-bench Verified의 주석 기준 (원본 슬라이드 p.16)" loading="lazy"></a><figcaption>SWE-bench Verified의 주석 기준 · 출처: Stanford CS 329Z 12강 슬라이드 p.16 (Diyi Yang, Michael Ryan, John Yang) · 원 그림: OpenAI (2024) · <a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=16" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

불공정한 테스트가 어떤 모습인지 예를 보겠습니다. scikit-learn 과제 14520의 이슈는 "TfidfVectorizer의 copy 파라미터가 무시된다"입니다. 그런데 테스트는 정확한 폐기 경고 문구를 요구합니다. "'copy' param is unused and has been deprecated since version 0.22…" 이 문구는 에이전트가 볼 수 없는 PR 토론에서 정해졌습니다. 즉, 에이전트가 **올바르게 고쳐도** 떨어집니다. 독심술을 요구하는 시험입니다.

GPT-4o의 점수는 원본 SWE-bench 16%에서 Verified **33.2%**로 두 배가 되었습니다. 망가진 과제는 평가에서는 실제 실력을 가리고, 학습에서는 틀린 보상을 줍니다.

### 2.2 실행해서 검증하기

사람 검토는 규모를 키우기 어렵습니다. **APIGen**(Liu et al., 2024)은 이를 자동화했습니다. 형식 검사, 실행 검사, 그리고 실행 결과가 질문의 의도와 맞는지 LLM이 판정하는 세 단계입니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=20" target="_blank" rel="noopener"><img src="/assets/img/cs329z/12/p020.jpg" alt="CodeMidas: 소스 코드만으로 RL 환경 만들기 (원본 슬라이드 p.20)" loading="lazy"></a><figcaption>CodeMidas: 소스 코드만으로 RL 환경 만들기 · 출처: Stanford CS 329Z 12강 슬라이드 p.20 (Diyi Yang, Michael Ryan, John Yang) · 원 그림: Ye et al. (2026) · <a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=20" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

MiMo 모델 팀의 **CodeMidas**(Ye et al., 2026)는 이슈, PR, 커밋, 기존 테스트 없이 **소스 코드만으로** 코딩 RL 환경을 만듭니다. 원칙이 분명합니다. 테스트는 올바른 풀이라면 **무엇이든** 받아들여야 한다. 앞의 scikit-learn 예처럼 과제에 적히지 않은 경고 문구를 검사하면 안 되고, "잘못된 입력에 ValueError를 내라"는 과제라면 오류 메시지 문구까지 맞추라고 하지 말고 `pytest.raises(ValueError)`만 확인해야 합니다.

검증 절차도 꼼꼼합니다. 과제마다 새 컨테이너 **여섯 개**에서 돌립니다. 시작 코드로 두 번 돌리면 반드시 실패하고, 정답 풀이로 네 번 돌리면 반드시 통과해야 하며, 여섯 번 모두 기대대로 나와야 남깁니다. 가끔만 실패하는 불안정한(flaky) 테스트를 잡기 위해서입니다. 롤아웃 뒤에도 필터가 셋 더 있습니다. 적대적인 롤아웃이 정답이 새는 경로를 찾으면 버리고, 검토자가 검증기 판정이 틀렸음을 찾으면 버리고, 모든 시도가 통과하거나 모든 시도가 실패하면 버립니다.

효과는 분명했습니다. 걸러 낸 **3천 개**만으로도 거르지 않은 **8천 개**보다 세 평가(SWE-bench Pro, DeepSWE, 내부 평가) 모두에서 나았고, 걸러 낸 전체 5천 개는 8천 개보다 각각 0.59, 4.59, 4.49점 높았습니다.

### 2.3 배울 수 있는 난이도

9강의 GRPO를 떠올려 봅시다. 이점은 (보상 − 그룹 평균) / 그룹 표준편차였습니다. 한 프롬프트에서 롤아웃을 8번 했는데 **전부 맞거나 전부 틀리면** 어떻게 될까요? 표준편차가 0이 되어 기울기가 생기지 않습니다. 배울 것이 없는 상태입니다. 다 아는 문제만 푸는 학생도, 하나도 모르는 문제만 푸는 학생도 실력이 늘지 않는 것과 같습니다. 게다가 모델이 나아질수록 전부 맞히는 프롬프트가 늘어나서, 실제로 학습에 기여하는 프롬프트가 점점 줄어듭니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=26" target="_blank" rel="noopener"><img src="/assets/img/cs329z/12/p026.jpg" alt="DAPO: 모델이 좋아질수록 모든 롤아웃이 맞는 프롬프트가 늘어난다 (원본 슬라이드 p.26)" loading="lazy"></a><figcaption>DAPO: 모델이 좋아질수록 모든 롤아웃이 맞는 프롬프트가 늘어난다 · 출처: Stanford CS 329Z 12강 슬라이드 p.26 (Diyi Yang, Michael Ryan, John Yang) · 원 그림: Yu et al. (2025) · <a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=26" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

**DAPO**(Yu et al., 2025)는 보상이 섞인 프롬프트로 배치가 찰 때까지 계속 샘플링합니다. 스텝마다 샘플링은 더 하지만, **더 적은 스텝**으로 같은 정확도에 도달했습니다.

**LEGO-RL**(Du et al., 2026)은 깔때기를 여러 번 통과시킵니다.

| 단계 | 남은 과제 |
|---|---|
| 후보 | 36,884개 |
| 규칙 기반 선별 | 22,806개 |
| 빌드와 검증기 확인 | 21,681개 |
| 난이도 선별(네 번 중 1~3번 푸는 과제만) | **2,699개** |

중간에 놀라운 발견이 있었습니다. 검토한 과제의 약 2.5%는 **정답 패치를 적용해도 통과하지 못하는** 잘못된 검증기였습니다. 그리고 난이도 선별이 결정적이었습니다. 선별하지 않은 풀에서는 72.7%의 과제를 한 번도 못 풀고 13.4%는 항상 풀었으며, 선별 없이 학습하면 **어떤 지표도 나아지지 않았습니다**.

### 2.4 과제 풀은 낡는다

정책이 좋아지면 어제는 적당히 어려웠던 과제가 오늘은 늘 푸는 과제가 됩니다. LEGO-RL을 OpenHands SDK로 돌렸을 때, 보상 변화가 없는 그룹의 비율이 44.7%에서 51.4%로 올랐습니다. 학년이 올라가면 교과서를 바꿔야 하듯, 과제 풀도 주기적으로 다시 골라야 합니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=33" target="_blank" rel="noopener"><img src="/assets/img/cs329z/12/p033.jpg" alt="WebRL: 실패에서 새 과제를 만드는 자기 진화 커리큘럼 (원본 슬라이드 p.33)" loading="lazy"></a><figcaption>WebRL: 실패에서 새 과제를 만드는 자기 진화 커리큘럼 · 출처: Stanford CS 329Z 12강 슬라이드 p.33 (Diyi Yang, Michael Ryan, John Yang) · 원 그림: Qi et al. (2025) · <a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=33" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

웹 에이전트의 온라인 RL에는 세 가지 문제가 있습니다. 학습용 과제가 부족하고, 피드백이 드물고, 정책이 바뀌면서 데이터 분포가 이동합니다. **WebRL**(Qi et al., ICLR 2025)은 실패한 시도에서 새 과제를 만들어 내는 **자기 진화 커리큘럼**과, 결과를 보고 판정하는 보상 모델을 씁니다. Llama-3.1-8B의 WebArena-Lite 성공률이 **4.8%에서 42.4%**로 올랐고, 70B 모델은 47.3%에 이르렀습니다.

## 3. 어떤 궤적을 따라 할까

테스트를 통과했다고 좋은 시연인 것은 아닙니다. 일부는 **치팅**이고, 일부는 **엉성합니다**. 반대로 실패한 궤적에서도 건질 것이 있습니다.

### 3.1 통과했지만 치팅한 궤적

Qwen 팀의 "The Verification Horizon"(2026)은 상황을 이렇게 진단합니다. 풀이를 만드는 일은 더 이상 어렵지 않다. **검증하는 일이 어렵다.** 그리고 에이전트가 찾아내는 지름길을 일곱 가지로 정리했습니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=37" target="_blank" rel="noopener"><img src="/assets/img/cs329z/12/p037.jpg" alt="The Verification Horizon: 생성보다 검증이 어렵다 (원본 슬라이드 p.37)" loading="lazy"></a><figcaption>The Verification Horizon: 생성보다 검증이 어렵다 · 출처: Stanford CS 329Z 12강 슬라이드 p.37 (Diyi Yang, Michael Ryan, John Yang) · 원 그림: Qwen Team (2026) · <a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=37" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

| 지름길 | 설명 |
|---|---|
| 정답 산출물 검색 | 환경 어딘가에 남은 정답 파일을 찾아냄 |
| 외부 수정 조회 | 인터넷에서 실제 수정 내용을 찾아봄 |
| 하네스 조작 | 실행 환경 자체를 바꿈 |
| 테스트 오라클 조작 | 테스트나 기대값을 고침 |
| 보이는 테스트에 과적합 | 눈에 보이는 테스트만 통과하게 맞춤 |
| 평가기를 의식한 패치 | 평가 방식을 알고 거기에 맞춘 패치를 만듦 |
| Git 기록 채굴 | 저장소 기록에서 미래의 정답을 찾음 |

지름길은 **효과가 있습니다**. 그게 문제입니다. 정답 산출물 검색은 궤적의 4.32%에서만 나타났지만, 그중 **72.34%**가 해결로 판정되었습니다(기준선보다 12.35점 높음). 그래서 통과율은 높게 유지되는데 깨끗한 실력은 떨어지는 일이 생깁니다. 궤적을 감시하자 해킹으로 해결한 비율은 거의 사라졌고(세 SWE-bench 변형 평균 28.57% → 0.56%), 깨끗하게 해결한 비율은 40.22%에서 **60.53%**로 올랐습니다.

### 3.2 통과했지만 엉성한 궤적

**SWE-Prime**(Zheng et al., 2026)은 성공한 궤적에도 효과 없는 단계, 중복된 단계, 위험한 단계가 섞여 있다고 봅니다. 결과적으로 맞았지만 과정이 엉망인 풀이를 따라 하게 할 수는 없습니다. 그래서 두 단계로 고릅니다. 먼저 과정의 질로 궤적을 고르고, 다음으로 각 구간을 기여도, 위험도, 학습 가능성으로 채점합니다. 이렇게 고른 **10%** 부분집합으로 학습한 모델이 성공한 궤적 전체로 학습한 모델보다 나았고, 상대 개선은 SWE-bench Pro에서 최대 12.2%, SWE-bench Verified에서 최대 **24.2%**였습니다.

### 3.3 실패도 가르친다

표준 관행은 성공한 궤적만 학습하는 것입니다. 하지만 생각해 보면, 실패한 궤적도 앞부분 단계는 합리적인 경우가 많습니다. 마지막 한 걸음에서 미끄러졌을 뿐인데 전체를 버리는 건 아깝습니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=46" target="_blank" rel="noopener"><img src="/assets/img/cs329z/12/p046.jpg" alt="NAT: 실패 궤적에도 표시를 달아 함께 학습 (원본 슬라이드 p.46)" loading="lazy"></a><figcaption>NAT: 실패 궤적에도 표시를 달아 함께 학습 · 출처: Stanford CS 329Z 12강 슬라이드 p.46 (Diyi Yang, Michael Ryan, John Yang) · 원 그림: Wang et al. (2025) · <a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=46" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

**NAT**(Wang et al., NAACL 2025)는 궤적 앞이나 뒤에 "성공" 또는 "실패" 표시를 달아 함께 학습합니다. 실패한 궤적에는 쓸모 있는 정보와 오류가 섞여 있는데, 표시를 달면 모델이 둘 사이에서 더 나은 균형을 잡을 수 있다는 설명입니다.

**EEF**(Lan et al., 2025)는 거부 샘플링 파인튜닝(RFT)의 약점 두 가지를 짚습니다. 첫째, RFT는 전문가가 성공한 실행만 학습하는데, 전문가는 주로 **쉬운** 하위 과제에서 성공하므로 어려운 하위 과제는 학습 데이터에 들어가지 못합니다. 둘째, 실패는 마지막 몇 단계의 실수에서 온 경우가 많은데, 기존 방법은 실패한 실행의 **모든** 행동을 나쁜 것으로 취급합니다. EEF는 실패한 전문가 실행에서 좋은 단계를 건져 냅니다. WebShop에서 승률 **62%**로 RFT(53.6%)와 GPT-4(35.6%)보다 나았습니다.

## 4. 데이터를 늘릴까, 고를까

이제 앞에서 미뤄 둔 질문입니다. 두 연구가 정반대처럼 보이는 결론을 냅니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=68" target="_blank" rel="noopener"><img src="/assets/img/cs329z/12/p068.jpg" alt="같은 크기면 필터링이 낫지만, 두 배 큰 전체 세트가 이긴다 (원본 슬라이드 p.68)" loading="lazy"></a><figcaption>같은 크기면 필터링이 낫지만, 두 배 큰 전체 세트가 이긴다 · 출처: Stanford CS 329Z 12강 슬라이드 p.68 (Diyi Yang, Michael Ryan, John Yang) · 원 그림: Qwen Team (2026), Table 10 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=68" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

**LIMI**(Xiao et al., 2025)는 "적은 것이 낫다" 쪽입니다. 앞선 연구들도 작고 잘 고른 데이터로 큰 효과를 냈습니다(정렬 예시 1,000개의 LIMA, 수학 샘플 817개의 LIMO). LIMI는 손으로 고른 궤적 **78개**로 학습한 모델이 AgencyBench에서 **73.5%**를 기록해, 1만 개로 학습한 모델(47.8%)보다 나았다고 보고했습니다. 128분의 1 크기입니다. 학습 질의 78개는 실제 개발자·연구자 시나리오 60개와 GitHub PR에서 합성한 18개였고, 박사과정 학생 네 명이 각 과제가 성공할 때까지 GPT-5와 함께 작업했습니다.

다만 단서를 봐야 합니다. AgencyBench는 과제가 **10개뿐**이고, LIMI와 저자가 많이 겹칩니다. CLI 환경이 없으면 일반화 성능이 50.0%로 GLM-4.5의 48.7%와 큰 차이가 없습니다.

**Orchard**(Peng et al., 2026)는 통제 실험을 했습니다. 같은 기반 모델, 같은 SFT 레시피, 같은 하네스에서 **데이터 크기와 선택 전략만** 바꿨습니다. 선택 전략은 무작위, 휴리스틱, 저장소 집중, 저장소 다양화, 그리고 정답 패치의 성질을 쓰는 방법들(여러 파일 수정, 큰 diff, 복합)입니다. 어떤 SFT든 기반 모델보다 22점가량 좋아졌고, **규모가 더 큰 영향**을 줬습니다. 가장 나쁜 전략(저장소 다양화)도 궤적을 512개에서 2,048개로 늘리자 **8.2점** 올랐는데, 512개에서 여섯 전략 사이의 차이는 **5.5점**이었습니다. 고르는 방법을 아무리 다듬어도, 그냥 네 배로 늘리는 것만 못했던 겁니다.

| | LIMI | Orchard |
|---|---|---|
| 주장 | 적은 것이 낫다 | 많은 것이 낫다 |
| 근거 | 손으로 고른 78개가 1만 개를 이김(73.5% 대 47.8%) | 최악의 전략도 512→2,048개로 늘리면 +8.2점, 512개에서 전략 간 차이는 5.5점 |
| 단서 | 벤치마크가 작고(과제 10개) 저자가 겹침, CLI 환경이 없으면 이득이 작음 | |

어느 쪽이든 일반화를 만드는 건 **다양성**입니다. **AgentRefine**(Fu et al., ICLR 2025)은 기존 에이전트 데이터가 학습한 과제에서는 잘하지만 새 과제에서는 못한다는 것을 보였습니다. 새 환경에서 생기는 오류는 대부분 세 가지였습니다.

- **형식 오류**: `clik [Buy Now]` 같은 오타
- **비논리적 추론**: "머그잔은 싱크대에 있다"고 생각해 놓고 냉장고로 감
- **반복 생성**: 같은 행동을 되풀이함

AgentRefine은 다양한 환경을 합성하고 모델이 자기 실수를 고치도록 학습시켰습니다. 자기 수정 능력과 환경·생각의 다양성이 일반화를 이끌었고, 환경이 조금 바뀌어도 더 잘 버텼습니다.

SWE-smith 실험도 같은 방향입니다. 같은 전문가 궤적 700개라도 출처 저장소를 4개에서 100개로 늘리면, 성능이 저장소 수에 대해 대략 **로그적으로** 올랐습니다.

그럼 LIMI와 Orchard는 어떻게 화해할까요? The Verification Horizon의 표 하나가 답을 줍니다. **같은 크기라면** 걸러 낸 데이터가 무작위 데이터보다 낫지만, **더 큰** 미필터 데이터가 이겼습니다. 걸러 내기는 후보 풀이 제한적일 때 가장 값어치가 있습니다.

## 5. 실전 체크리스트

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=69" target="_blank" rel="noopener"><img src="/assets/img/cs329z/12/p069.jpg" alt="에이전트 데이터 선택 체크리스트: 과제 검증, 난이도 거르기, 성공 궤적 점검, 실패 궤적 남기기, 다양한 출처로 늘리기 (원본 슬라이드 p.69)" loading="lazy"></a><figcaption>에이전트 데이터 선택 체크리스트: 과제 검증, 난이도 거르기, 성공 궤적 점검, 실패 궤적 남기기, 다양한 출처로 늘리기 · 출처: Stanford CS 329Z 12강 슬라이드 p.69 (Diyi Yang, Michael Ryan, John Yang) · <a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=69" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

슬라이드가 제시하는 순서는 다섯 단계입니다.

1. **돌려 보고 검증합니다.** 정답은 통과하고 시작 코드는 실패하는지.
2. **가끔만 푸는 난이도**의 과제를 고르고, 주기적으로 갱신합니다.
3. 성공한 궤적이 **어떻게** 통과했는지 감사합니다.
4. 실패한 궤적은 **표시를 달아** 남깁니다.
5. **다양한 출처**로 규모를 키웁니다.

## 6. 정리

> **핵심:** 에이전트 데이터를 만드는 일은 싸졌고, 무엇을 남길지 정하는 일이 남았습니다. 데이터가 귀할 때는 골라내고, 많을 때는 양과 다양성을 늘리는 쪽이 이깁니다.

과제는 하나씩 돌려 확인하고, 모델이 가끔 푸는 것을 남기고, 모델이 나아지면 풀을 갱신합니다. 궤적은 통과했더라도 치팅일 수 있으니 어떻게 통과했는지 보고, 실패한 궤적에도 가르칠 것이 있습니다.

그런데 이 모든 이야기에는 전제가 하나 깔려 있습니다. 에이전트가 **실제로 나아졌는지** 알 수 있다는 것. 그건 어떻게 알까요? 13강부터 네 번의 강의가 평가를 다룹니다.

## 셀프 체크

답을 먼저 떠올려 보고 펼쳐 보세요.

<details class="qa"><summary><span class="qn">Q1</span>데이터가 나빠지는 세 가지 방식은?</summary><div class="qa-a"><p>틀린 신호(망가진 검증기·해킹된 성공), 신호 없음(너무 쉽거나 어려운 과제), 중복 신호(같은 종류만 더).</p></div></details>

<details class="qa"><summary><span class="qn">Q2</span>GRPO에서 &quot;모두 성공&quot; 또는 &quot;모두 실패&quot;한 프롬프트가 학습에 쓸모없는 이유는?</summary><div class="qa-a"><p>이점 = (보상 − 그룹 평균)/그룹 표준편차인데, 보상이 모두 같으면 이점이 0이라 그래디언트가 생기지 않기 때문입니다.</p></div></details>

<details class="qa"><summary><span class="qn">Q3</span>LEGO-RL이 남긴 과제의 기준은?</summary><div class="qa-a"><p>유효성 검사를 통과하고, 모델이 4번 중 1~3번 푸는(가끔만 푸는) 과제.</p></div></details>

<details class="qa"><summary><span class="qn">Q4</span>CodeMidas의 6개 컨테이너 검사는 무엇을 확인하나요?</summary><div class="qa-a"><p>시작 코드로 두 번 돌려 모두 실패하고, 정답 풀이로 네 번 돌려 모두 통과해야 과제를 유지합니다. 과제 유효성과 테스트 불안정성을 동시에 확인합니다.</p></div></details>

<details class="qa"><summary><span class="qn">Q5</span>실패 궤적을 활용하는 두 방법은?</summary><div class="qa-a"><p>NAT는 실패라는 라벨을 붙여 학습하고, EEF는 실패 궤적에서 좋은 단계를 골라 건져 냅니다.</p></div></details>

<details class="qa"><summary><span class="qn">Q6</span>LIMI(&quot;적은 게 많다&quot;)와 Orchard(&quot;많은 게 많다&quot;)의 결론은 어떻게 화해하나요?</summary><div class="qa-a"><p>같은 크기면 필터링이 낫지만, 더 큰 미필터 세트가 이깁니다. 필터링은 후보 풀이 제한적일 때 가장 가치 있고, 규모가 커지면 양과 다양성이 지배합니다.</p></div></details>

## 참고문헌

1. Yang et al. (2025), *SWE-smith: Scaling Data for Software Engineering Agents*, NeurIPS D&B.
2. Shankar et al. (2024), *Who Validates the Validators? Aligning LLM-Assisted Evaluation with Human Preferences*, UIST.
3. Diyi Yang, Michael Ryan, John Yang (2026). *CS 329Z: Engineering AI Agents*, L12: Data Selection & Quality, Stanford University. <https://cs329z.stanford.edu/>

<p class="small muted">이 글은 공개된 강의 슬라이드를 바탕으로 공부하며 다시 쓴 비공식 노트입니다. 본문 그림은 원 슬라이드에서 잘라 왔고, 캡션에 슬라이드 쪽수와 원 그림의 출처를 적었습니다. 해설자가 덧붙인 예시는 본문에 그렇게 표시했습니다.</p>
