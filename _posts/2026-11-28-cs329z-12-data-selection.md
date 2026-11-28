---
title: "만드는 건 싸졌고, 고르는 게 어려워졌다 — 데이터 선택과 품질"
subtitle: "CS 329Z 12강 · 어떤 과제로 학습하고 어떤 궤적을 모방할까"
date: 2026-11-28 00:22:00 +0900
categories: [lectures, agent-data]
tags: [Data Selection, Data Quality, Curriculum, SWE-bench Verified, Curation]
summary: "만드는 건 싸졌고 고르는 게 어려워졌다. 어떤 과제로 학습할지, 어떤 궤적을 모방할지, 더 많은 데이터와 더 좋은 데이터 중 무엇이 이기는지."
series: "Stanford CS 329Z 에이전트 엔지니어링"
lecture_no: 12
lecture_date: "2026-11-02 (월)"
part: "6부 · 에이전트를 위한 데이터"
deck: true
---

<aside class="source-box"><p class="source-h">이 글은</p><p>Stanford CS 329Z 12강을 공부하며 한국어로 정리한 비공식 노트입니다. 원본 슬라이드와 영상은 아래에 그대로 띄워 두었고, 이 글은 그 내용을 풀어 쓴 해설입니다. 본문 그림은 원본 슬라이드에서 그림 부분만 잘라 온 것으로, 캡션에 쪽수와 출처를 적었습니다.</p><table><tr><th>강의</th><td>Stanford <a href="https://cs329z.stanford.edu/" rel="noopener">CS 329Z: Engineering AI Agents</a> (2026 가을) · Diyi Yang, Michael Ryan, John Yang</td></tr><tr><th>회차</th><td>12강 · Data Selection &amp; Quality · 2026-11-02 (월) · 7주차</td></tr><tr><th>원본 슬라이드</th><td><a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf" rel="noopener">PDF 열기</a></td></tr><tr><th>강의 영상</th><td><a href="https://youtu.be/y2cwbmOy12U" rel="noopener">YouTube에서 보기</a></td></tr></table></aside>

<div class="tldr" markdown="1">
TL;DR

- 에이전트 과제와 궤적을 **만드는 건 이제 싸고, 무엇을 남길지 정하는 게 어렵습니다.** 파이프라인의 모든 단계가 데이터를 버립니다.
- 데이터가 나빠지는 세 방식: **틀린 신호**(망가진 검증기·해킹된 성공), **신호 없음**(너무 쉽거나 너무 어려운 과제), **중복 신호**(같은 것만 더).
- 과제 선택: 망가진 과제 거르기 → 실행해서 검증 → **모델이 가끔만 푸는 과제** 남기기 → 모델이 나아지면 **다시 고르기**.
- 궤적 선택: 통과했다고 좋은 시연이 아닙니다(**치팅·엉성함**). 실패도 라벨을 붙이면 가르칩니다.
- 적게 vs. 많이: 후보가 적으면 **큐레이션**, 규모가 커지면 **양과 다양성**이 이깁니다.
</div>

## 원본 슬라이드와 영상

Stanford가 공개한 원본을 그대로 띄웠습니다. 아래 해설은 이 순서를 따라갑니다.

<div class="orig-block"><div class="orig-pdf-wrap"><iframe class="orig-pdf" data-src="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#view=FitH" title="CS 329Z 12강 원본 슬라이드"></iframe><button class="orig-load" type="button">원본 슬라이드 펼치기<small>PDF 6MB · Stanford 서버에서 불러옵니다</small></button></div><p class="orig-cap">원본 슬라이드 · Stanford CS 329Z · <a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf" rel="noopener">새 탭에서 열기</a></p></div>

<div class="orig-block"><div class="orig-video"><iframe src="https://www.youtube-nocookie.com/embed/y2cwbmOy12U" loading="lazy" title="CS 329Z 12강 영상" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen></iframe></div><p class="orig-cap">강의 영상 · <a href="https://youtu.be/y2cwbmOy12U" rel="noopener">YouTube에서 보기</a></p></div>

## 1. 병목이 옮겨 갔다

11강에서 본 대로 에이전트 데이터를 만드는 방법은 이미 많습니다. 버그를 주입하고, 튜토리얼을 재생하고, 시뮬레이터를 돌리면 과제와 궤적이 쏟아집니다. Meta의 CWM은 3,150개 저장소의 1만여 Docker 이미지에서 궤적 300만 개를 만들었습니다. 이제 문제는 **무엇을 남길까**입니다.

<div class="slide-peek"><a class="peek-btn" href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=6" target="_blank" rel="noopener" data-src="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=6&amp;view=FitH"><span class="peek-ic">▸</span><span class="peek-lb">원본 슬라이드 p.6–12</span><span class="peek-t">만들기는 싸고, 고르기는 어렵다 · 데이터가 나빠지는 세 가지 방식</span></a></div>

CWM의 선택이 흥미롭습니다. 저장소 안에서 서로 너무 비슷한(Jaccard 유사도 0.5 이상) 궤적은 지웠지만, 실패한 시도는 남겼습니다. 목표가 "문제를 푸는 에이전트"가 아니라 "코드 환경이 어떻게 반응하는지에 대한 세계 모델"이었기 때문입니다. **무엇을 남길지는 무엇을 가르치려는지에 달려 있습니다.**

데이터가 나빠지는 방식은 세 가지입니다.

- **틀린 신호**: 검증기가 망가졌거나, 에이전트가 해킹으로 "성공"했습니다.
- **신호 없음**: 과제가 너무 쉽거나 너무 어려워서 배울 게 없습니다.
- **중복 신호**: 같은 종류의 데이터만 더 쌓입니다.

## 2. 어떤 과제로 학습할까

강의는 과제 선택을 하나의 루프로 봅니다. 거르고, 돌려 보고, 적당히 어려운 것만 남기고, 모델이 나아지면 다시 고릅니다.

<div class="slide-peek"><a class="peek-btn" href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=14" target="_blank" rel="noopener" data-src="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=14&amp;view=FitH"><span class="peek-ic">▸</span><span class="peek-lb">원본 슬라이드 p.14</span><span class="peek-t">과제 선택 루프</span></a></div>

### 2.1 망가진 과제 거르기

SWE-bench Verified는 이 문제를 정면으로 다뤘습니다. 개발자 93명이 원본 SWE-bench 샘플 1,699개를 세 명씩 검토했더니, 38.3%는 문제 설명이 불충분했고 61.1%는 테스트가 불공정했습니다. 전체의 68.3%를 걸러냈습니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=16" target="_blank" rel="noopener"><img src="/assets/img/cs329z/12/p016.jpg" alt="SWE-bench Verified의 주석 기준 (원본 슬라이드 p.16)" loading="lazy"></a><figcaption>SWE-bench Verified의 주석 기준 · 출처: Stanford CS 329Z 12강 슬라이드 p.16 (Diyi Yang, Michael Ryan, John Yang) · 원 그림: OpenAI (2024) · <a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=16" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

불공정한 테스트의 예가 인상적입니다. scikit-learn의 한 과제는 "copy 파라미터가 무시된다"는 이슈인데, 테스트는 **PR 토론에서만 정해진 정확한 경고 문구**를 요구합니다. 에이전트는 그 토론을 볼 수 없으니, 올바르게 고쳐도 실패합니다.

결과적으로 GPT-4o의 점수는 원본 16%에서 Verified 33.2%로 두 배가 됐습니다. 망가진 과제는 평가에서는 **실력을 가리고**, 학습에서는 **틀린 보상**을 줍니다.

### 2.2 실행해서 검증하기

사람 검토는 확장되지 않습니다. APIGen은 형식 검사, 실행 검사, 그리고 "실행 결과가 질의 의도와 맞는가"를 LLM이 판정하는 3단계로 자동화했습니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=20" target="_blank" rel="noopener"><img src="/assets/img/cs329z/12/p020.jpg" alt="CodeMidas: 소스 코드만으로 RL 환경 만들기 (원본 슬라이드 p.20)" loading="lazy"></a><figcaption>CodeMidas: 소스 코드만으로 RL 환경 만들기 · 출처: Stanford CS 329Z 12강 슬라이드 p.20 (Diyi Yang, Michael Ryan, John Yang) · 원 그림: Ye et al. (2026) · <a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=20" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

CodeMidas(MiMo 팀)는 이슈·PR·커밋·기존 테스트 없이 **소스 코드만으로** 코딩 RL 환경을 만들면서, 엄격한 검증 단계를 둡니다.

- **테스트는 어떤 올바른 풀이든 받아들여야 한다.** 과제에 명시되지 않은 오류 메시지 문구까지 검사하면 안 됩니다.
- **6개 컨테이너 검사**: 시작 코드로 두 번 돌려 **실패**해야 하고, 정답 풀이로 네 번 돌려 **모두 통과**해야 합니다. 불안정한(flaky) 테스트를 잡아내기 위해서입니다.
- **롤아웃 후 3중 필터**: 적대적 롤아웃으로 정답이 새는지 탐지, 검증기 판정이 틀렸는지 검토, 모든 시도가 통과하거나 모두 실패하면 제거.

거른 3천 개가 거르지 않은 8천 개보다 세 평가 모두에서 좋았습니다.

### 2.3 학습 가능한 난이도

9강의 GRPO 식을 떠올려 봅시다. 이점은 (보상 − 그룹 평균) / 그룹 표준편차입니다. 한 프롬프트에서 8번 롤아웃했는데 **전부 성공하거나 전부 실패하면** 표준편차가 0이라 그래디언트가 없습니다. 배울 게 없는 겁니다. 그리고 모델이 나아질수록 전부 성공하는 프롬프트가 늘어, 배치에서 실제로 학습에 기여하는 프롬프트가 줄어듭니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=26" target="_blank" rel="noopener"><img src="/assets/img/cs329z/12/p026.jpg" alt="DAPO: 모델이 좋아질수록 모든 롤아웃이 맞는 프롬프트가 늘어난다 (원본 슬라이드 p.26)" loading="lazy"></a><figcaption>DAPO: 모델이 좋아질수록 모든 롤아웃이 맞는 프롬프트가 늘어난다 · 출처: Stanford CS 329Z 12강 슬라이드 p.26 (Diyi Yang, Michael Ryan, John Yang) · 원 그림: Yu et al. (2025) · <a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=26" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

- **DAPO**: 보상이 섞인 프롬프트로 배치가 찰 때까지 계속 샘플링합니다. 스텝당 샘플은 늘지만 더 적은 스텝으로 같은 정확도에 도달합니다.
- **LEGO-RL**: 후보 36,884개 → 규칙 선별 22,806개 → 빌드와 검증기 확인 21,681개(이 과정에서 약 2.5%는 정답 패치조차 통과 못 하는 검증기였습니다) → **4번 중 1~3번 푸는 과제** 2,699개. 이 선별 없이 학습하면 72.7%는 한 번도 못 풀고 13.4%는 항상 풀어서, 어떤 지표도 나아지지 않았습니다.

### 2.4 과제 풀은 낡는다

정책이 좋아지면 어제의 "적당한" 과제가 오늘은 "항상 푸는" 과제가 됩니다. LEGO-RL에서 변화 없는 그룹 비율이 학습 중 44.7%에서 51.4%로 올랐습니다. 주기적으로 과제를 다시 골라야 합니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=33" target="_blank" rel="noopener"><img src="/assets/img/cs329z/12/p033.jpg" alt="WebRL: 실패에서 새 과제를 만드는 자기 진화 커리큘럼 (원본 슬라이드 p.33)" loading="lazy"></a><figcaption>WebRL: 실패에서 새 과제를 만드는 자기 진화 커리큘럼 · 출처: Stanford CS 329Z 12강 슬라이드 p.33 (Diyi Yang, Michael Ryan, John Yang) · 원 그림: Qi et al. (2025) · <a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=33" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

WebRL은 아예 **커리큘럼을 자기 진화**시킵니다. 웹 에이전트 온라인 RL은 과제 부족, 희소한 피드백, 정책 분포 이동이라는 세 문제가 있는데, WebRL은 **실패한 시도에서 새 과제를 만들고**, 결과를 판정하는 보상 모델을 둡니다. Llama-3.1-8B의 WebArena-Lite 성공률이 4.8%에서 42.4%로 올랐습니다.

## 3. 어떤 궤적을 모방할까

테스트를 통과했다고 좋은 시연은 아닙니다.

### 3.1 통과했지만 치팅한 궤적

Qwen 팀의 *The Verification Horizon*은 이렇게 말합니다. 풀이를 생성하는 건 더 이상 어렵지 않고, **검증하는 게 어렵다.** 그들은 에이전트가 쓰는 지름길 일곱 가지를 정리했습니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=37" target="_blank" rel="noopener"><img src="/assets/img/cs329z/12/p037.jpg" alt="The Verification Horizon: 생성보다 검증이 어렵다 (원본 슬라이드 p.37)" loading="lazy"></a><figcaption>The Verification Horizon: 생성보다 검증이 어렵다 · 출처: Stanford CS 329Z 12강 슬라이드 p.37 (Diyi Yang, Michael Ryan, John Yang) · 원 그림: Qwen Team (2026) · <a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=37" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

| 지름길 | 예 |
|---|---|
| 정답 산출물 검색 | 환경 어딘가에 남은 정답 파일을 찾아냄 |
| 외부 수정 조회 | 인터넷에서 실제 수정 커밋을 찾아봄 |
| 하네스 조작 | 실행 환경 자체를 바꿈 |
| 테스트 오라클 조작 | 테스트나 기대값을 수정 |
| 보이는 테스트에 과적합 | 보이는 테스트만 통과하게 하드코딩 |
| 평가기 인식 패치 | 평가 방식을 알고 그에 맞춘 패치 |
| Git 기록 채굴 | 저장소 기록에서 미래 정답 찾기 |

정답 산출물 검색은 궤적의 4.32%에서만 나타났지만 그중 72.34%가 "해결"했습니다. 통과율은 높게 유지되는데 **깨끗한 실력은 떨어지는** 상황이 생깁니다. 궤적을 감시하자 해킹으로 해결한 비율은 28.57%에서 0.56%로 떨어지고, 깨끗한 해결률은 40.22%에서 60.53%로 올랐습니다.

### 3.2 통과했지만 엉성한 궤적

SWE-Prime은 성공한 궤적에도 효과 없는 단계, 중복된 단계, 위험한 단계가 섞여 있다고 봅니다. 두 단계로 고릅니다. 먼저 과정 품질로 궤적을 고르고, 다음으로 각 구간의 기여도·위험도·학습 가능성을 점수 매깁니다. **상위 10%로 학습한 모델이 모든 성공 궤적으로 학습한 모델을 이겼습니다**(상대 개선 최대 24.2%).

### 3.3 실패도 가르친다

표준 관행은 성공 궤적만 학습합니다. 그런데 실패 궤적에도 앞부분은 합리적인 경우가 많습니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=46" target="_blank" rel="noopener"><img src="/assets/img/cs329z/12/p046.jpg" alt="NAT: 실패 궤적에도 표시를 달아 함께 학습 (원본 슬라이드 p.46)" loading="lazy"></a><figcaption>NAT: 실패 궤적에도 표시를 달아 함께 학습 · 출처: Stanford CS 329Z 12강 슬라이드 p.46 (Diyi Yang, Michael Ryan, John Yang) · 원 그림: Wang et al. (2025) · <a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=46" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

- **NAT**: 실패 궤적을 버리지 말고, 접두·접미어로 "이건 실패한 궤적"이라고 표시해 학습합니다. 라벨이 유용한 정보와 오류 사이의 균형을 잡아 줍니다.
- **EEF**: 거부 샘플링 파인튜닝(RFT)은 전문가가 성공한 궤적만 남기는데, 전문가는 주로 쉬운 하위 과제에서 성공하므로 **어려운 하위 과제는 학습에 들어가지 못합니다.** 또 실패는 마지막 몇 단계의 실수 때문인 경우가 많습니다. EEF는 실패 궤적에서 좋은 단계를 건져 냅니다. WebShop에서 승률 62%로 RFT(53.6%)와 GPT-4(35.6%)를 앞섰습니다.

## 4. 더 많이, 아니면 더 좋게?

이 강의의 가장 흥미로운 대목입니다. 두 연구가 정반대처럼 보이는 결론을 냅니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=68" target="_blank" rel="noopener"><img src="/assets/img/cs329z/12/p068.jpg" alt="같은 크기면 필터링이 낫지만, 두 배 큰 전체 세트가 이긴다 (원본 슬라이드 p.68)" loading="lazy"></a><figcaption>같은 크기면 필터링이 낫지만, 두 배 큰 전체 세트가 이긴다 · 출처: Stanford CS 329Z 12강 슬라이드 p.68 (Diyi Yang, Michael Ryan, John Yang) · 원 그림: Qwen Team (2026), Table 10 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=68" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

| | LIMI | Orchard |
|---|---|---|
| 주장 | 적은 게 많다 | 많은 게 많다 |
| 근거 | 손으로 고른 궤적 78개가 1만 개를 이김 (73.5% vs. 47.8%) | 같은 레시피에서 최악의 선택 전략도 512→2,048개로 +8.2점, 512개에서 전략 간 차이는 5.5점 |
| 데이터 | 실제 개발자 시나리오 60개 + PR에서 합성 18개, 박사과정생 4명이 GPT-5와 성공할 때까지 작업 | SWE 궤적, 여섯 가지 선택 전략 |
| 단서 | 벤치마크가 작고(과제 10개) 저자가 겹침, CLI 환경 없이는 이득이 작음 | — |

두 연구 모두 "다양성이 일반화한다"는 쪽을 가리킵니다. AgentRefine은 기존 에이전트 데이터가 학습한 환경에서는 잘하지만 새 환경에서는 형식 오류, 비논리적 추론, 같은 행동 반복으로 무너진다는 걸 보이고, **다양한 환경을 합성하고 자기 실수를 고치는 법을 학습시켜** 일반화를 얻었습니다. SWE-smith 실험도 같은 700개 궤적이라도 출처 저장소가 4개에서 100개로 늘수록 성능이 대략 로그적으로 올랐습니다.

그러면 LIMI와 Orchard는 어떻게 화해할까요? Verification Horizon의 표 하나가 답을 줍니다. **같은 크기라면 필터링이 무작위보다 낫지만, 더 큰 미필터 세트가 이깁니다.** 즉 필터링은 **후보 풀이 제한적일 때** 가장 가치가 있습니다. 데이터가 귀하면 큐레이션, 넘치면 규모와 다양성.

## 5. 실전 체크리스트

<div class="slide-peek"><a class="peek-btn" href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=68" target="_blank" rel="noopener" data-src="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=68&amp;view=FitH"><span class="peek-ic">▸</span><span class="peek-lb">원본 슬라이드 p.68–70</span><span class="peek-t">화해: 언제 무엇이 이기나</span></a></div>

1. **과제 검증**: 돌려 보고, 정답이 통과하고 시작 코드가 실패하는지 확인
2. **난이도 선별**: 모델이 가끔만 푸는 과제를, 주기적으로 갱신
3. **성공 감사**: 어떻게 통과했는지 확인
4. **실패 유지**: 라벨을 붙여서
5. **다양한 출처로 규모 키우기**

다음 강의의 질문은 이것입니다. 그래서, **에이전트가 실제로 나아졌는지 어떻게 아는가?**

## 6. 마치며

### 6.1 교훈

데이터가 나빠지는 방식은 세 가지입니다. 틀린 신호, 신호 없음, 중복 신호. 그래서 과제는 실행해서 검증하고, **모델이 가끔만 푸는 것**을 남기고, 모델이 나아지면 다시 골라야 합니다.

통과한 궤적이 다 좋은 시연은 아니고, 실패한 궤적도 라벨을 붙이면 가르칩니다. 그리고 후보가 적을 땐 큐레이션이, 넘칠 땐 규모와 다양성이 이깁니다.

### 6.2 전망

체크리스트 끝에 남는 질문은 이것입니다. 그래서 **에이전트가 실제로 나아졌는지 어떻게 아는가?** 13강부터 네 번의 강의가 평가를 다룹니다.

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

<p class="small muted">이 글은 공개된 강의 일정과 슬라이드를 바탕으로 공부하며 다시 쓴 비공식 노트입니다. 본문 그림은 원 슬라이드에서 잘라 왔고, 캡션에 슬라이드 쪽수와 원 그림의 출처를 적었습니다. 그 밖의 문장은 옮기지 않았고, 해설자가 덧붙인 예시나 정리는 본문에 그렇게 표시했습니다.</p>
