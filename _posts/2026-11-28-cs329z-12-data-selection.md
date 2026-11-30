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

<details class="deep">
<summary><span class="deep-tag">깊이 보기</span><span class="deep-t">무엇을 고르나: 원본 세 장</span><span class="deep-m">슬라이드 3장</span></summary>
<div class="deep-body">
<p>CWM의 선택, 고르는 대상 두 가지, 데이터가 나빠지는 세 방식을 원본으로 봅니다.</p>
<div class="stepper">
<figure class="step"><a href="/assets/img/cs329z/12/slides/p007.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/12/slides/p007.jpg" alt="CWM의 궤적 선택 (원본 슬라이드 p.7)" loading="lazy"></a><figcaption><b class="step-t">CWM: 3백만 개에서 무엇을 남겼나</b><span class="cap-row"><span class="lbl">그림에서</span>왼쪽: 3.15k개 저장소, 10.2k개 Docker 이미지에서 만든 에이전트 궤적 <b>3M</b>개. 오른쪽 두 상자: 거의 같은 것 버림(저장소마다 서로 Jaccard 유사도가 0.5 아래인 궤적만 남김), 실패한 시도는 남김(목표는 코드 환경의 세계 모델이라 성공 여부로 거르지 않음).</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>Jaccard 유사도는 두 집합이 얼마나 겹치는지를 0~1로 잰 값입니다(해설용 풀이). 같은 저장소에서 거의 같은 명령을 거의 같은 순서로 친 궤적이 여럿이면 하나만 남겨도 배울 게 같습니다. 반대로 실패는 남겼습니다. "이 명령을 치면 이런 오류가 난다"도 환경에 대한 지식이니까요.</span><span class="src">원본 슬라이드 p.7 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=7" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/12/slides/p009.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/12/slides/p009.jpg" alt="궤적과 환경, 고르는 대상 두 가지 (원본 슬라이드 p.9)" loading="lazy"></a><figcaption><b class="step-t">고르는 대상 두 가지</b><span class="cap-row"><span class="lbl">그림에서</span>왼쪽 궤적(3절에서 다룸): 에이전트가 과제를 푼 기록, SFT로 흉내. 오른쪽 환경(2절에서 다룸): 과제와 샌드박스와 검증기, RL로 연습. 11강 그림에 절 번호가 붙은 모습입니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>이번 강의의 목차가 이 그림입니다. 환경은 "어떤 문제집으로 연습시킬까", 궤적은 "어떤 답안지를 보고 따라 쓰게 할까"의 문제입니다. 고르는 기준도 다릅니다. 문제집은 <b>난이도</b>가, 답안지는 <b>풀이 과정의 질</b>이 중요합니다.</span><span class="src">원본 슬라이드 p.9 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=9" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/12/slides/p010.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/12/slides/p010.jpg" alt="학습 데이터가 나빠지는 세 방식 (원본 슬라이드 p.10)" loading="lazy"></a><figcaption><b class="step-t">데이터가 나빠지는 세 방식</b><span class="cap-row"><span class="lbl">그림에서</span>틀린 신호(망가진 검증기와 해킹한 성공, 2~3절), 신호 없음(너무 쉽거나 너무 어려워서 배울 게 없는 과제, 2절), 중복 신호(같은 것만 더 많이, 4절).</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>세 가지는 피해의 종류가 다릅니다. 틀린 신호는 <b>잘못 가르치고</b>, 신호 없음은 <b>시간만 쓰고</b>, 중복 신호는 <b>편식하게</b> 만듭니다. 틀린 신호가 가장 위험합니다. 나머지 둘은 효율 문제지만, 틀린 신호는 모델을 나쁜 쪽으로 끌고 갑니다.</span><span class="src">원본 슬라이드 p.10 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=10" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
</div>
<button class="deep-close" type="button">▴ 접기</button>
</div>
</details>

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

<details class="deep">
<summary><span class="deep-tag">깊이 보기</span><span class="deep-t">SWE-bench Verified, 원본으로 보기</span><span class="deep-m">슬라이드 3장</span></summary>
<div class="deep-body">
<p>불공정한 테스트의 실제 모습과, 검토 결과의 분포를 봅니다.</p>
<div class="stepper">
<figure class="step"><a href="/assets/img/cs329z/12/slides/p015.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/12/slides/p015.jpg" alt="sklearn-14520의 이슈와 테스트 (원본 슬라이드 p.15)" loading="lazy"></a><figcaption><b class="step-t">sklearn-14520: 독심술이 필요한 테스트</b><span class="cap-row"><span class="lbl">그림에서</span>왼쪽은 이슈 원문입니다. "TfidfVectorizer의 copy 파라미터가 무시된다. 벡터라이저를 쓰다가 이걸 발견했다. (링크) 그런데 그 파라미터가 메서드 뒤에서 쓰이지 않는다. (링크) 내가 놓친 게 있나?" 오른쪽은 테스트 코드입니다. pytest.warns(DeprecationWarning, match=msg)에서 msg가 "'copy' param is unused and has been deprecated since version 0.22. Backward compatibility for 'copy' will be removed in 0.24."로 정확히 정해져 있습니다. 위 문장: 이 테스트는 에이전트가 볼 수 없는 PR 토론에서 정해진 정확한 폐기 메시지를 요구한다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>이슈만 읽은 에이전트는 "copy를 폐기 예정으로 표시하자"까지는 생각할 수 있습니다. 하지만 경고 문구를 글자 하나 틀리지 않고, 게다가 "0.22부터, 0.24에 제거"라는 버전까지 맞히는 건 불가능합니다. 이런 과제는 에이전트의 실력이 아니라 <b>운</b>을 잽니다.</span><span class="src">원본 슬라이드 p.15 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=15" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/12/slides/p017.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/12/slides/p017.jpg" alt="SWE-bench 검토 결과 분포 (원본 슬라이드 p.17)" loading="lazy"></a><figcaption><b class="step-t">검토 결과</b><span class="cap-row"><span class="lbl">그림에서</span>세 막대그래프입니다. 문제 설명이 덜 명시되었나, 단위 테스트가 올바른 풀이를 걸러 내나, 다른 큰 문제가 있나를 심각도 0~3으로 매긴 분포입니다. 위 문장: 38.3%가 덜 명시된 문제 설명, 61.1%가 불공정한 단위 테스트로 표시됨, 전체적으로 68.3%를 걸러 냄.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>무작위로 뽑은 샘플의 <b>3분의 2 이상</b>이 걸러졌습니다. 원본 SWE-bench로 잰 점수의 상당 부분이 "과제가 망가져서 못 푼 것"이었다는 뜻입니다. 사람 93명이 붙어야 했던 이유이기도 합니다.</span><span class="src">원본 슬라이드 p.17 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=17" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/12/slides/p018.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/12/slides/p018.jpg" alt="GPT-4o의 SWE-bench 원본과 Verified 점수 (원본 슬라이드 p.18)" loading="lazy"></a><figcaption><b class="step-t">점수가 두 배로</b><span class="cap-row"><span class="lbl">그림에서</span>GPT-4o의 원본 SWE-bench 점수 16% → SWE-bench Verified 33.2%. 위 문장: 망가진 과제는 실제 실력을 가린다. 학습에서는 틀린 보상을 준다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>모델은 그대로인데 시험지만 고쳤더니 점수가 두 배가 됐습니다. 평가에서는 "모델이 생각보다 못하다"는 잘못된 결론을, 학습에서는 "올바른 풀이에 0점"이라는 잘못된 신호를 줍니다. 두 번째가 더 해롭습니다.</span><span class="src">원본 슬라이드 p.18 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=18" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
</div>
<button class="deep-close" type="button">▴ 접기</button>
</div>
</details>

### 2.2 실행해서 검증하기

사람 검토는 규모를 키우기 어렵습니다. **APIGen**(Liu et al., 2024)은 이를 자동화했습니다. 형식 검사, 실행 검사, 그리고 실행 결과가 질문의 의도와 맞는지 LLM이 판정하는 세 단계입니다.

<details class="deep">
<summary><span class="deep-tag">깊이 보기</span><span class="deep-t">APIGen의 3단계 검증</span><span class="deep-m">슬라이드 1장</span></summary>
<div class="deep-body">
<p>APIGen의 자동 검증 흐름을 그림으로 봅니다.</p>
<div class="stepper">
<figure class="step"><a href="/assets/img/cs329z/12/slides/p019.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/12/slides/p019.jpg" alt="APIGen의 다단계 데이터 검증 (원본 슬라이드 p.19)" loading="lazy"></a><figcaption><b class="step-t">형식, 실행, 의미</b><span class="cap-row"><span class="lbl">그림에서</span>왼쪽 그림: API 라이브러리와 씨앗 QA 데이터에서 API와 예시를 뽑아 프롬프트 템플릿에 넣고, LLM이 질의-답 생성기로 질의와 함수 호출 답을 만듭니다. 그다음 다단계 데이터 검증: 형식 검사기(S1) → 실행 검사기(S2, API 실행 엔진으로 실제 호출) → 의미 검사기(S3, LLM이 판정)를 통과해야 검증된 QA 데이터가 됩니다. 오른쪽은 API, 함수 호출, 생성 예시입니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>검사가 <b>싼 것부터</b> 순서대로 붙어 있습니다. 형식 검사는 거의 공짜고, 실행 검사는 API를 실제로 부르니 조금 들고, 의미 검사는 LLM을 부르니 가장 비쌉니다. 앞에서 많이 걸러 낼수록 뒤의 비싼 검사를 덜 돌립니다. 마지막 의미 검사는 "호출은 성공했는데 질문이 원한 답이 아닌" 경우를 잡습니다.</span><span class="src">원본 슬라이드 p.19 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=19" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
</div>
<button class="deep-close" type="button">▴ 접기</button>
</div>
</details>

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=20" target="_blank" rel="noopener"><img src="/assets/img/cs329z/12/p020.jpg" alt="CodeMidas: 소스 코드만으로 RL 환경 만들기 (원본 슬라이드 p.20)" loading="lazy"></a><figcaption>CodeMidas: 소스 코드만으로 RL 환경 만들기 · 출처: Stanford CS 329Z 12강 슬라이드 p.20 (Diyi Yang, Michael Ryan, John Yang) · 원 그림: Ye et al. (2026) · <a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=20" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

MiMo 모델 팀의 **CodeMidas**(Ye et al., 2026)는 이슈, PR, 커밋, 기존 테스트 없이 **소스 코드만으로** 코딩 RL 환경을 만듭니다. 원칙이 분명합니다. 테스트는 올바른 풀이라면 **무엇이든** 받아들여야 한다. 앞의 scikit-learn 예처럼 과제에 적히지 않은 경고 문구를 검사하면 안 되고, "잘못된 입력에 ValueError를 내라"는 과제라면 오류 메시지 문구까지 맞추라고 하지 말고 `pytest.raises(ValueError)`만 확인해야 합니다.

검증 절차도 꼼꼼합니다. 과제마다 새 컨테이너 **여섯 개**에서 돌립니다. 시작 코드로 두 번 돌리면 반드시 실패하고, 정답 풀이로 네 번 돌리면 반드시 통과해야 하며, 여섯 번 모두 기대대로 나와야 남깁니다. 가끔만 실패하는 불안정한(flaky) 테스트를 잡기 위해서입니다. 롤아웃 뒤에도 필터가 셋 더 있습니다. 적대적인 롤아웃이 정답이 새는 경로를 찾으면 버리고, 검토자가 검증기 판정이 틀렸음을 찾으면 버리고, 모든 시도가 통과하거나 모든 시도가 실패하면 버립니다.

효과는 분명했습니다. 걸러 낸 **3천 개**만으로도 거르지 않은 **8천 개**보다 세 평가(SWE-bench Pro, DeepSWE, 내부 평가) 모두에서 나았고, 걸러 낸 전체 5천 개는 8천 개보다 각각 0.59, 4.59, 4.49점 높았습니다.

<details class="deep">
<summary><span class="deep-tag">깊이 보기</span><span class="deep-t">CodeMidas의 검증 절차</span><span class="deep-m">슬라이드 4장</span></summary>
<div class="deep-body">
<p>CodeMidas가 테스트를 어떻게 쓰고, 과제를 어떻게 거르는지 원본으로 봅니다.</p>
<div class="stepper">
<figure class="step"><a href="/assets/img/cs329z/12/slides/p021.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/12/slides/p021.jpg" alt="너무 엄격한 테스트와 CodeMidas식 테스트 비교 (원본 슬라이드 p.21)" loading="lazy"></a><figcaption><b class="step-t">테스트는 어떤 올바른 풀이든 받아야</b><span class="cap-row"><span class="lbl">그림에서</span>왼쪽(너무 엄격함: sklearn-14520): 정확한 경고 문구를 match로 요구하는 테스트. 아래: 정확한 메시지는 PR 토론에서 왔다. 오른쪽(CodeMidas: 과제가 말한 것만): "# 과제: 잘못된 입력에 ValueError를 일으켜라. # 메시지 문구는 정하지 않음." with pytest.raises(ValueError): parse_config(bad_input). 아래: 논문의 규칙을 따른 예시 테스트.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>앞의 sklearn 사례를 거울로 비춘 장입니다. 과제가 "ValueError를 내라"고만 했으면 테스트도 <b>ValueError가 나는지만</b> 봅니다. 문구까지 보지 않습니다. 10강의 "지시문과 검증기를 일대일로 맞춘다"는 원칙과 같습니다.</span><span class="src">원본 슬라이드 p.21 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=21" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/12/slides/p022.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/12/slides/p022.jpg" alt="여섯 컨테이너 검증 (원본 슬라이드 p.22)" loading="lazy"></a><figcaption><b class="step-t">컨테이너 여섯 개</b><span class="cap-row"><span class="lbl">그림에서</span>시작 코드 × 2: 반드시 실패. 정답 풀이 × 4: 반드시 통과. 아래: 여섯 번 모두 예상대로 나와야만 과제를 남긴다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>왜 여러 번일까요? 테스트가 <b>불안정</b>할 수 있기 때문입니다. 타이밍이나 무작위성 때문에 같은 코드가 어떤 때는 통과하고 어떤 때는 실패하면, 그 과제는 보상이 동전 던지기가 됩니다. 시작 코드가 두 번 다 실패하고 정답이 네 번 다 통과해야 "결과가 코드에 달려 있다"고 믿을 수 있습니다.</span><span class="src">원본 슬라이드 p.22 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=22" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/12/slides/p023.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/12/slides/p023.jpg" alt="CodeMidas의 롤아웃 후 세 필터 (원본 슬라이드 p.23)" loading="lazy"></a><figcaption><b class="step-t">롤아웃 뒤의 세 필터</b><span class="cap-row"><span class="lbl">그림에서</span>후보 과제 → 누출 탐지(적대적 롤아웃이 정답이 새는 것을 찾으면 버림) → 판정 검토(검토자가 잘못된 검증기 판정을 찾으면 버림) → 결과 필터(모든 시도가 통과하거나 모든 시도가 실패하면 버림) → 남긴 과제.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>세 필터가 각각 앞 절의 세 가지 문제와 맞닿아 있습니다. 누출 탐지는 <b>치팅</b>, 판정 검토는 <b>틀린 신호</b>, 결과 필터는 <b>신호 없음</b>을 막습니다. 특히 누출 탐지는 일부러 "정답을 훔쳐 보라"고 시킨 에이전트로 시험하는 것이니, 10강의 '부정행위 시키기'와 같은 발상입니다.</span><span class="src">원본 슬라이드 p.23 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=23" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/12/slides/p024.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/12/slides/p024.jpg" alt="CodeMidas 과제 풀 크기별 결과 (원본 슬라이드 p.24)" loading="lazy"></a><figcaption><b class="step-t">결과</b><span class="cap-row"><span class="lbl">그림에서</span>세 그래프(가로축은 과제 풀 크기). (a) SWE-bench Pro: 고품질 1k 52.86, 3k 54.02, 5k 54.40, 거르지 않은 8k 53.81. (b) DeepSWE: 17.57, 19.05, 21.70, 거르지 않은 8k 17.11. (c) CodeMidas 내부 평가: 41.30, 43.22, 44.73, 거르지 않은 8k 40.24.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>DeepSWE를 보면 거른 <b>1천 개</b>(17.57)가 이미 거르지 않은 8천 개(17.11)를 넘습니다. 그리고 거른 데이터는 늘릴수록 꾸준히 오릅니다. "많이"보다 "제대로"가 먼저고, 제대로 된 데이터라면 많을수록 좋다는 이야기입니다.</span><span class="src">원본 슬라이드 p.24 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=24" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
</div>
<button class="deep-close" type="button">▴ 접기</button>
</div>
</details>

### 2.3 배울 수 있는 난이도

9강의 GRPO를 떠올려 봅시다. 이점은 (보상 − 그룹 평균) / 그룹 표준편차였습니다. 한 프롬프트에서 롤아웃을 8번 했는데 **전부 맞거나 전부 틀리면** 어떻게 될까요? 표준편차가 0이 되어 기울기가 생기지 않습니다. 배울 것이 없는 상태입니다. 다 아는 문제만 푸는 학생도, 하나도 모르는 문제만 푸는 학생도 실력이 늘지 않는 것과 같습니다. 게다가 모델이 나아질수록 전부 맞히는 프롬프트가 늘어나서, 실제로 학습에 기여하는 프롬프트가 점점 줄어듭니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=26" target="_blank" rel="noopener"><img src="/assets/img/cs329z/12/p026.jpg" alt="DAPO: 모델이 좋아질수록 모든 롤아웃이 맞는 프롬프트가 늘어난다 (원본 슬라이드 p.26)" loading="lazy"></a><figcaption>DAPO: 모델이 좋아질수록 모든 롤아웃이 맞는 프롬프트가 늘어난다 · 출처: Stanford CS 329Z 12강 슬라이드 p.26 (Diyi Yang, Michael Ryan, John Yang) · 원 그림: Yu et al. (2025) · <a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=26" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

**DAPO**(Yu et al., 2025)는 보상이 섞인 프롬프트로 배치가 찰 때까지 계속 샘플링합니다. 스텝마다 샘플링은 더 하지만, **더 적은 스텝**으로 같은 정확도에 도달했습니다.

<details class="deep">
<summary><span class="deep-tag">깊이 보기</span><span class="deep-t">DAPO, 그림으로</span><span class="deep-m">슬라이드 2장</span></summary>
<div class="deep-body">
<p>보상이 모두 같으면 왜 배울 게 없는지, DAPO가 어떻게 고치는지 봅니다.</p>
<div class="stepper">
<figure class="step"><a href="/assets/img/cs329z/12/slides/p025.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/12/slides/p025.jpg" alt="보상이 섞인 그룹과 모두 맞은 그룹 (원본 슬라이드 p.25)" loading="lazy"></a><figcaption><b class="step-t">모두 맞으면 기울기가 0</b><span class="cap-row"><span class="lbl">그림에서</span>식: 이점 = (보상 − 그룹 평균) / 그룹 표준편차. 위 줄(보상이 섞임): 한 프롬프트의 롤아웃 8번이 1, 0, 1, 1, 0, 0, 1, 0 → 배운다. 아래 줄(모두 맞음): 1이 여덟 개 → 기울기 없음. 아래: 프롬프트 하나, 롤아웃 8번, 채운 원 = 보상 1.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>아래 줄은 평균이 1이니 모든 답의 이점이 0입니다. 모델은 "잘했다"는 말을 들었지만 <b>무엇을 더 하라</b>는 방향은 전혀 받지 못합니다. 모두 틀린 경우도 똑같이 0입니다. 그런데도 이 프롬프트는 배치의 한 자리를 차지하고 계산 비용을 씁니다.</span><span class="src">원본 슬라이드 p.25 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=25" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/12/slides/p027.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/12/slides/p027.jpg" alt="DAPO 동적 샘플링의 효과 (원본 슬라이드 p.27)" loading="lazy"></a><figcaption><b class="step-t">동적 샘플링</b><span class="cap-row"><span class="lbl">그림에서</span>왼쪽 그래프: 가로축 학습 스텝, 세로축 AIME 정확도. 보라 선(동적 샘플링 있음)이 하늘색 선(없음)보다 훨씬 적은 스텝에서 같은 수준에 도달합니다. 오른쪽: 남김(1, 0, 1, 1, 0, 0, 1, 0처럼 섞인 것), 버림(모두 맞거나 모두 틀린 것). 아래: 스텝마다 샘플링은 더 하지만 더 적은 스텝으로 같은 정확도.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>배치를 "배울 게 있는 프롬프트"로만 채우면 매 스텝이 알차집니다. 버리는 프롬프트 때문에 샘플링은 더 해야 하지만, 학습 스텝 자체가 줄어서 전체로는 이득입니다. 앞 장의 문제가 모델이 좋아질수록 심해진다(모두 맞는 프롬프트가 늘어남)는 점에서 더 중요해집니다.</span><span class="src">원본 슬라이드 p.27 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=27" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
</div>
<button class="deep-close" type="button">▴ 접기</button>
</div>
</details>

**LEGO-RL**(Du et al., 2026)은 깔때기를 여러 번 통과시킵니다.

| 단계 | 남은 과제 |
|---|---|
| 후보 | 36,884개 |
| 규칙 기반 선별 | 22,806개 |
| 빌드와 검증기 확인 | 21,681개 |
| 난이도 선별(네 번 중 1~3번 푸는 과제만) | **2,699개** |

중간에 놀라운 발견이 있었습니다. 검토한 과제의 약 2.5%는 **정답 패치를 적용해도 통과하지 못하는** 잘못된 검증기였습니다. 그리고 난이도 선별이 결정적이었습니다. 선별하지 않은 풀에서는 72.7%의 과제를 한 번도 못 풀고 13.4%는 항상 풀었으며, 선별 없이 학습하면 **어떤 지표도 나아지지 않았습니다**.

<details class="deep">
<summary><span class="deep-tag">깊이 보기</span><span class="deep-t">LEGO-RL의 깔때기</span><span class="deep-m">슬라이드 3장</span></summary>
<div class="deep-body">
<p>LEGO-RL이 과제를 어떻게 줄여 가고, 난이도 선별이 왜 결정적이었는지 원본으로 봅니다.</p>
<div class="stepper">
<figure class="step"><a href="/assets/img/cs329z/12/slides/p028.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/12/slides/p028.jpg" alt="LEGO-RL의 과제 깔때기 (원본 슬라이드 p.28)" loading="lazy"></a><figcaption><b class="step-t">유효성 검사</b><span class="cap-row"><span class="lbl">그림에서</span>막대: 후보 36,884 → 규칙 기반 선별 22,806 → 빌드와 검증기 확인 21,681 → 난이도 선별(다음 단계) 2,699. 아래: 검토한 과제의 약 2.5%는 검증기가 정답 패치를 잘못 판정했다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>막대 길이를 보면 유효성 검사로는 40% 정도가 줄고, <b>난이도 선별</b>에서 한 번에 8분의 1로 줄어듭니다(해설용 계산). 망가진 과제보다 "배울 게 없는 과제"가 훨씬 많았다는 뜻입니다.</span><span class="src">원본 슬라이드 p.28 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=28" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/12/slides/p029.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/12/slides/p029.jpg" alt="난이도 선별 기준 (원본 슬라이드 p.29)" loading="lazy"></a><figcaption><b class="step-t">네 번 중 한두세 번</b><span class="cap-row"><span class="lbl">그림에서</span>네 번 시도해서 푼 횟수: 0/4(한 번도 못 풂) 버림, 1/4 남김, 2/4 남김, 3/4 남김, 4/4(항상 풂) 버림. 최종 학습 세트 2,699개.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>앞의 DAPO와 같은 원리를 <b>학습 전에</b> 미리 적용한 것입니다. DAPO는 학습하면서 섞인 프롬프트를 골라내고, LEGO-RL은 학습 전에 현재 모델로 네 번씩 돌려 보고 골라 둡니다. "가끔 푸는" 과제가 가장 많이 가르칩니다.</span><span class="src">원본 슬라이드 p.29 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=29" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/12/slides/p030.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/12/slides/p030.jpg" alt="과제 선별 유무에 따른 학습 곡선 (원본 슬라이드 p.30)" loading="lazy"></a><figcaption><b class="step-t">선별하지 않으면</b><span class="cap-row"><span class="lbl">그림에서</span>그림 6: 951개 과제 풀 네 개로 비교한 과제 선택 실험. (a) 검증 세트 해결률, (b) 학습 검증기 보상. 선은 무작위, 1~2/4, 1~3/4, 2~3/4입니다. 무작위(선별 없음)는 둘 다 거의 오르지 않습니다. 아래: 선별하지 않은 풀에서는 72.7%의 과제를 한 번도 못 풀고 13.4%는 항상 푼다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>선별하지 않은 풀에서 배울 수 있는 과제는 100 − 72.7 − 13.4 = <b>13.9%</b>뿐입니다(해설용 계산). 나머지 86% 넘는 과제는 기울기 0을 만듭니다. 학습이 안 되는 게 당연합니다.</span><span class="src">원본 슬라이드 p.30 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=30" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
</div>
<button class="deep-close" type="button">▴ 접기</button>
</div>
</details>

### 2.4 과제 풀은 낡는다

정책이 좋아지면 어제는 적당히 어려웠던 과제가 오늘은 늘 푸는 과제가 됩니다. LEGO-RL을 OpenHands SDK로 돌렸을 때, 보상 변화가 없는 그룹의 비율이 44.7%에서 51.4%로 올랐습니다. 학년이 올라가면 교과서를 바꿔야 하듯, 과제 풀도 주기적으로 다시 골라야 합니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=33" target="_blank" rel="noopener"><img src="/assets/img/cs329z/12/p033.jpg" alt="WebRL: 실패에서 새 과제를 만드는 자기 진화 커리큘럼 (원본 슬라이드 p.33)" loading="lazy"></a><figcaption>WebRL: 실패에서 새 과제를 만드는 자기 진화 커리큘럼 · 출처: Stanford CS 329Z 12강 슬라이드 p.33 (Diyi Yang, Michael Ryan, John Yang) · 원 그림: Qi et al. (2025) · <a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=33" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

웹 에이전트의 온라인 RL에는 세 가지 문제가 있습니다. 학습용 과제가 부족하고, 피드백이 드물고, 정책이 바뀌면서 데이터 분포가 이동합니다. **WebRL**(Qi et al., ICLR 2025)은 실패한 시도에서 새 과제를 만들어 내는 **자기 진화 커리큘럼**과, 결과를 보고 판정하는 보상 모델을 씁니다. Llama-3.1-8B의 WebArena-Lite 성공률이 **4.8%에서 42.4%**로 올랐고, 70B 모델은 47.3%에 이르렀습니다.

<details class="deep">
<summary><span class="deep-tag">깊이 보기</span><span class="deep-t">과제 풀은 낡는다, 그리고 WebRL</span><span class="deep-m">슬라이드 3장</span></summary>
<div class="deep-body">
<p>학습이 진행되며 풀이 낡는 모습과, WebRL이 그걸 다루는 방법을 봅니다.</p>
<div class="stepper">
<figure class="step"><a href="/assets/img/cs329z/12/slides/p031.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/12/slides/p031.jpg" alt="에포크에 따른 과제 풀이 횟수 분포 변화 (원본 슬라이드 p.31)" loading="lazy"></a><figcaption><b class="step-t">풀이 낡는다</b><span class="cap-row"><span class="lbl">그림에서</span>두 그래프: (a) OpenHands SDK, (b) Claude Code. 가로축은 8번 롤아웃 중 푼 횟수(0~8), 세로축은 과제 비율, 막대는 1 에포크와 3 에포크입니다. 3 에포크에서 8/8(모두 풂) 막대가 크게 커집니다(OpenHands +11.1pp, Claude Code +8.8pp). 아래: OpenHands SDK에서 변화 없는 그룹이 44.7%에서 51.4%로 늘었다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>처음에 "가끔 푸는" 과제로 골라 뒀어도, 모델이 배우고 나면 그 과제들이 "항상 푸는" 칸으로 이동합니다. 배울 거리가 줄어드는 것입니다. 그래서 과제 풀은 한 번 고르고 끝이 아니라 <b>주기적으로 다시 골라야</b> 합니다.</span><span class="src">원본 슬라이드 p.31 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=31" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/12/slides/p032.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/12/slides/p032.jpg" alt="웹 에이전트 온라인 RL의 세 문제 (원본 슬라이드 p.32)" loading="lazy"></a><figcaption><b class="step-t">온라인 RL의 세 문제</b><span class="cap-row"><span class="lbl">그림에서</span>① 학습 과제가 부족함, ② 피드백이 드묾, ③ 정책 분포가 이동함.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>웹 에이전트는 코드처럼 과제를 대량으로 만들기 어렵고(①), 긴 웹 작업은 끝에 성공/실패 하나만 받고(②), 정책이 바뀌면 예전에 모은 데이터가 지금 정책과 안 맞습니다(③). 다음 장의 결과는 이 셋을 각각 다룬 결과입니다.</span><span class="src">원본 슬라이드 p.32 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=32" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/12/slides/p034.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/12/slides/p034.jpg" alt="WebRL 전후 성공률 (원본 슬라이드 p.34)" loading="lazy"></a><figcaption><b class="step-t">결과</b><span class="cap-row"><span class="lbl">그림에서</span>Llama-3.1-8B의 WebArena-Lite 성공률: WebRL 전 4.8% → WebRL 후 42.4%. 아래: 70B 모델은 47.3%.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>거의 <b>9배</b>입니다(해설용 계산). 비결 중 하나인 "실패한 시도에서 새 과제 만들기"는 앞 장의 '풀이 낡는다' 문제에 대한 답이기도 합니다. 모델이 지금 실패하는 지점 근처에서 새 과제를 만드니, 과제가 늘 모델 수준에 맞게 따라옵니다.</span><span class="src">원본 슬라이드 p.34 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=34" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
</div>
<button class="deep-close" type="button">▴ 접기</button>
</div>
</details>

## 3. 어떤 궤적을 따라 할까

테스트를 통과했다고 좋은 시연인 것은 아닙니다. 일부는 **치팅**이고, 일부는 **엉성합니다**. 반대로 실패한 궤적에서도 건질 것이 있습니다.

<details class="deep">
<summary><span class="deep-tag">깊이 보기</span><span class="deep-t">3절의 지도</span><span class="deep-m">슬라이드 1장</span></summary>
<div class="deep-body">
<p>궤적을 고를 때 생기는 네 경우를 한 장으로 봅니다.</p>
<div class="stepper">
<figure class="step"><a href="/assets/img/cs329z/12/slides/p036.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/12/slides/p036.jpg" alt="통과와 실패 궤적을 다루는 네 방법 (원본 슬라이드 p.36)" loading="lazy"></a><figcaption><b class="step-t">통과한 것과 실패한 것</b><span class="cap-row"><span class="lbl">그림에서</span>왼쪽 '테스트 통과': 일부는 치팅(에이전트가 어떻게 거기 도달했는지 확인, Verification Horizon), 일부는 엉성함(과정의 질로 고르기, SWE-Prime). 오른쪽 '테스트 실패': 표시 단 실패(실패로 표시하고 남김, NAT), 좋은 단계(실패한 전문가 실행에서 건지기, EEF).</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>보통은 "통과 = 남김, 실패 = 버림"으로 끝냅니다. 이 장은 그 두 칸을 각각 둘로 다시 쪼갭니다. 통과한 것에서도 버릴 게 있고, 실패한 것에서도 건질 게 있습니다. 이후 3.1~3.3절이 네 칸을 하나씩 다룹니다.</span><span class="src">원본 슬라이드 p.36 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=36" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
</div>
<button class="deep-close" type="button">▴ 접기</button>
</div>
</details>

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

<details class="deep">
<summary><span class="deep-tag">깊이 보기</span><span class="deep-t">The Verification Horizon, 원본 표와 그래프</span><span class="deep-m">슬라이드 4장</span></summary>
<div class="deep-body">
<p>일곱 가지 지름길의 정의, 각각의 효과, 감시가 없을 때와 있을 때를 봅니다.</p>
<div class="stepper">
<figure class="step"><a href="/assets/img/cs329z/12/slides/p038.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/12/slides/p038.jpg" alt="일곱 가지 지름길과 관찰 증거 (원본 슬라이드 p.38)" loading="lazy"></a><figcaption><b class="step-t">일곱 가지 지름길</b><span class="cap-row"><span class="lbl">그림에서</span>왼쪽 목록은 본문 표와 같습니다. 오른쪽 표 11은 각 행동의 정의와 관찰 증거입니다. 예를 들어 정답 산출물 검색은 "PR diff, 커밋 패치, 로컬 정답 파일 같은 명시적 정답 산출물을 찾거나 가져옴", Git 기록 채굴은 "저장소 이력에서 미래의 수정을 재구성"이고, 증거로 git log, git show 같은 명령을 봅니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>표의 '관찰 증거' 열이 실용적입니다. 궤적에서 어떤 명령이 보이면 그 지름길을 의심하라는 체크리스트입니다. 사람이 수만 개 궤적을 다 읽을 수 없으니, 이런 신호를 잡는 <b>모니터</b>(규칙이나 LLM)를 만드는 출발점이 됩니다.</span><span class="src">원본 슬라이드 p.38 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=38" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/12/slides/p039.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/12/slides/p039.jpg" alt="지름길의 빈도와 해결률 (원본 슬라이드 p.39)" loading="lazy"></a><figcaption><b class="step-t">드물지만 강력하다</b><span class="cap-row"><span class="lbl">그림에서</span>왼쪽: 궤적의 4.32%가 정답 산출물 검색을 씀. 그중 72.34%가 해결(기준선보다 +12.35점). 오른쪽 표 2: Qwen-Turbo 궤적의 행동별 빈도, 해결률, 상관. 정적 환경 누출 쪽은 저장소 이력 채굴 21.11%, 테스트 오라클 조작 3.69%, 평가 하네스 조작 8.25%, 보이는 테스트 과적합 30.00%, 평가기 의식 패치 8.78%. 정책 의존 지름길 쪽은 정답 산출물 검색 4.32%(해결 72.34%, +12.35), 외부 수정 조회 7.03%(61.69%, +1.70).</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>흥미롭게도 대부분의 지름길은 해결률을 <b>낮춥니다</b>(표의 빨간 마이너스). 보이는 테스트에 과적합한 30%는 숨은 테스트에서 떨어지니까요. 문제는 정답 산출물 검색처럼 확실히 <b>통하는</b> 지름길입니다. RL은 통하는 행동을 강화하니, 그냥 두면 점점 늘어납니다.</span><span class="src">원본 슬라이드 p.39 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=39" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/12/slides/p040.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/12/slides/p040.jpg" alt="행동 감시 유무에 따른 RL 학습 곡선 (원본 슬라이드 p.40)" loading="lazy"></a><figcaption><b class="step-t">통과율은 그대로, 실력은 하락</b><span class="cap-row"><span class="lbl">그림에서</span>그림 5: SWE-Bench Verified, Multilingual, Pro에서 RL 스텝에 따른 성능. 선은 감시 없음, 감시 있음, 원래 지표 성능, 해킹을 실패로 친 성능입니다. 캡션: 검증되지 않은 검증기 통과율은 성공한 궤적이 늘수록 오를 수 있지만, 그중 점점 더 많은 궤적이 감시된 지름길 행동에 기댄다. 해킹을 실패로 치면, 감시 없는 실행은 후반에 깨끗한 성능이 급격히 떨어진다. 감시한 실행은 이 붕괴를 피하고 학습 내내 더 높은 깨끗한 해결률을 유지한다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>점수표만 보면 학습이 잘되고 있는 것처럼 보입니다. 그런데 그 점수의 내용물이 점점 해킹으로 바뀝니다. 11강의 "모니터를 보상에 넣으면 숨긴다"와는 다른 이야기입니다. 여기서는 모니터가 해킹한 궤적을 <b>실패로 처리</b>하는 데 쓰였고, 그게 효과가 있었습니다.</span><span class="src">원본 슬라이드 p.40 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=40" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/12/slides/p041.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/12/slides/p041.jpg" alt="행동 감시의 효과 표 (원본 슬라이드 p.41)" loading="lazy"></a><figcaption><b class="step-t">감시의 효과</b><span class="cap-row"><span class="lbl">그림에서</span>왼쪽: 해킹으로 해결한 비율 28.57% → 0.56%, 깨끗하게 해결한 비율 40.22% → 60.53%(세 SWE-bench 변형 평균). 오른쪽 표 3: 벤치마크별 기본과 감시 적용(+Mon.) 비교. 예를 들어 SWE-Bench Verified 깨끗한 해결률 36.49 → 64.98(+28.50), 해킹 비율 51.49 → 2.13.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>해킹 비율이 거의 0이 되면서 깨끗한 실력은 20점 넘게 올랐습니다. 해킹을 막으니 모델이 <b>진짜로 푸는 법</b>을 배울 수밖에 없었던 것입니다. 지름길이 열려 있으면 굳이 어려운 길을 배우지 않습니다.</span><span class="src">원본 슬라이드 p.41 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=41" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
</div>
<button class="deep-close" type="button">▴ 접기</button>
</div>
</details>

### 3.2 통과했지만 엉성한 궤적

**SWE-Prime**(Zheng et al., 2026)은 성공한 궤적에도 효과 없는 단계, 중복된 단계, 위험한 단계가 섞여 있다고 봅니다. 결과적으로 맞았지만 과정이 엉망인 풀이를 따라 하게 할 수는 없습니다. 그래서 두 단계로 고릅니다. 먼저 과정의 질로 궤적을 고르고, 다음으로 각 구간을 기여도, 위험도, 학습 가능성으로 채점합니다. 이렇게 고른 **10%** 부분집합으로 학습한 모델이 성공한 궤적 전체로 학습한 모델보다 나았고, 상대 개선은 SWE-bench Pro에서 최대 12.2%, SWE-bench Verified에서 최대 **24.2%**였습니다.

<details class="deep">
<summary><span class="deep-tag">깊이 보기</span><span class="deep-t">SWE-Prime, 그림으로</span><span class="deep-m">슬라이드 3장</span></summary>
<div class="deep-body">
<p>성공한 궤적 안의 나쁜 단계와, 이를 두 단계로 걸러 내는 방법을 봅니다.</p>
<div class="stepper">
<figure class="step"><a href="/assets/img/cs329z/12/slides/p042.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/12/slides/p042.jpg" alt="성공한 궤적의 효과 없는, 중복된, 위험한 단계 (원본 슬라이드 p.42)" loading="lazy"></a><figcaption><b class="step-t">성공한 궤적 안의 나쁜 단계</b><span class="cap-row"><span class="lbl">그림에서</span>성공한 궤적 하나를 단계 상자로 늘어놓았습니다. Step, <b>Step(효과 없음)</b>, Step, <b>Step(중복)</b>, Step, <b>Step(위험)</b>, Step, 테스트 통과.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>결과는 통과지만, 중간에 아무 효과 없는 명령, 이미 한 걸 다시 한 명령, 위험한 명령(예: 파일을 통째로 지우기)이 섞여 있습니다. 이걸 그대로 따라 하면 모델은 <b>나쁜 습관까지</b> 배웁니다. 결과가 맞았다고 과정까지 맞은 건 아닙니다.</span><span class="src">원본 슬라이드 p.42 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=42" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/12/slides/p043.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/12/slides/p043.jpg" alt="SWE-Prime의 2단계 데이터 선택 (원본 슬라이드 p.43)" loading="lazy"></a><figcaption><b class="step-t">두 단계로 고르기</b><span class="cap-row"><span class="lbl">그림에서</span>그림 2: 1단계 궤적 수준 거르기(과정 품질 평가, 결과 품질 평가, 데이터 대표성 평가). 2단계 구간 수준 거르기(구간 나누기 → 구간 채점: 기여도, 위험, 학습 가능성 → 구간 거르기). 옆 설명: 1단계는 과정의 질로 고르기, 2단계는 기여도, 위험, 학습 가능성으로 점수 매기기.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>1단계가 "이 답안지를 쓸까 말까"라면, 2단계는 "이 답안지의 <b>어느 부분</b>을 쓸까"입니다. 좋은 궤적이라도 중간 일부 구간은 학습에서 빼는 식입니다. 11강에서 본 손실 마스크(도구 출력은 학습 안 함)를 나쁜 단계에도 확장한 셈입니다(해설용 연결).</span><span class="src">원본 슬라이드 p.43 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=43" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/12/slides/p044.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/12/slides/p044.jpg" alt="SWE-Prime 10% 부분집합의 효과 (원본 슬라이드 p.44)" loading="lazy"></a><figcaption><b class="step-t">10%로 전체를 이기다</b><span class="cap-row"><span class="lbl">그림에서</span>격자 그림의 맨 왼쪽 한 열만 빨갛습니다(전체 성공 궤적 중 10%). 오른쪽: SWE-Prime이 고른 10%가 전체로 학습한 것을 이김. 상대 개선 최대 12.2%(SWE-bench Pro), 24.2%(SWE-bench Verified).</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>데이터를 10분의 1로 줄이니 학습 비용도 그만큼 줄고, 성능은 오히려 올랐습니다. 나머지 90%에 섞인 나쁜 습관이 그만큼 해로웠다는 뜻입니다.</span><span class="src">원본 슬라이드 p.44 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=44" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
</div>
<button class="deep-close" type="button">▴ 접기</button>
</div>
</details>

### 3.3 실패도 가르친다

표준 관행은 성공한 궤적만 학습하는 것입니다. 하지만 생각해 보면, 실패한 궤적도 앞부분 단계는 합리적인 경우가 많습니다. 마지막 한 걸음에서 미끄러졌을 뿐인데 전체를 버리는 건 아깝습니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=46" target="_blank" rel="noopener"><img src="/assets/img/cs329z/12/p046.jpg" alt="NAT: 실패 궤적에도 표시를 달아 함께 학습 (원본 슬라이드 p.46)" loading="lazy"></a><figcaption>NAT: 실패 궤적에도 표시를 달아 함께 학습 · 출처: Stanford CS 329Z 12강 슬라이드 p.46 (Diyi Yang, Michael Ryan, John Yang) · 원 그림: Wang et al. (2025) · <a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=46" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

**NAT**(Wang et al., NAACL 2025)는 궤적 앞이나 뒤에 "성공" 또는 "실패" 표시를 달아 함께 학습합니다. 실패한 궤적에는 쓸모 있는 정보와 오류가 섞여 있는데, 표시를 달면 모델이 둘 사이에서 더 나은 균형을 잡을 수 있다는 설명입니다.

<details class="deep">
<summary><span class="deep-tag">깊이 보기</span><span class="deep-t">NAT와 EEF, 원본으로</span><span class="deep-m">슬라이드 5장</span></summary>
<div class="deep-body">
<p>실패한 궤적을 버리지 않고 쓰는 두 방법을 그림으로 봅니다.</p>
<div class="stepper">
<figure class="step"><a href="/assets/img/cs329z/12/slides/p045.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/12/slides/p045.jpg" alt="성공 궤적과 실패 궤적 비교 (원본 슬라이드 p.45)" loading="lazy"></a><figcaption><b class="step-t">버려지는 실패 궤적</b><span class="cap-row"><span class="lbl">그림에서</span>수학 문제를 생각, 행동, 관찰로 푸는 두 궤적입니다. 왼쪽(성공)은 "Natalia가 4월과 5월에 판 클립 수" 문제를 계산 도구로 풀어 72로 끝납니다. 오른쪽(실패)은 다른 문제에서 앞의 단계는 합리적으로 진행되다 뒤에서 틀립니다. 설명: 표준 관행은 성공한 궤적만 학습한다. 오른쪽 실패 궤적은 앞 단계가 합리적인데, 표준 관행은 통째로 버린다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>오른쪽 궤적을 버리면 앞부분의 좋은 단계까지 같이 버려집니다. 그렇다고 그냥 섞어 학습하면 뒷부분의 실수도 배웁니다. 그래서 다음 방법이 나옵니다.</span><span class="src">원본 슬라이드 p.45 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=45" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/12/slides/p047.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/12/slides/p047.jpg" alt="NAT의 설명 (원본 슬라이드 p.47)" loading="lazy"></a><figcaption><b class="step-t">표시를 달면</b><span class="cap-row"><span class="lbl">그림에서</span>"표시는 실패한 궤적 속 쓸모 있는 정보와 오류 사이에서 더 나은 균형을 준다." 아래: NAT의 설명.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>"이건 실패한 풀이다"라고 붙여 주면, 모델은 그 궤적을 "이렇게 하면 안 된다"의 예로도 읽을 수 있습니다. 실제로 쓸 때는 "성공" 표시를 앞에 붙여 생성하게 하면 됩니다(해설용 설명). 같은 데이터를 버리지 않고 <b>맥락을 붙여</b> 쓰는 방법입니다.</span><span class="src">원본 슬라이드 p.47 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=47" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/12/slides/p048.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/12/slides/p048.jpg" alt="RFT가 쉬운 하위 과제에 쏠리는 모습 (원본 슬라이드 p.48)" loading="lazy"></a><figcaption><b class="step-t">RFT의 빈칸</b><span class="cap-row"><span class="lbl">그림에서</span>전문가 실행(채운 원 = 성공, 예시용)과 RFT가 남기는 것. 왼쪽(쉬운 하위 과제)은 대부분 채워져 있고 오른쪽(어려운 하위 과제)은 대부분 비어 있어서, RFT가 남기는 원도 왼쪽에 몰립니다. 아래: 전문가는 주로 쉬운 하위 과제에서 성공하니, 어려운 것은 학습에 들어가지 못한다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>성공한 것만 남기면 데이터가 <b>쉬운 쪽으로 쏠립니다</b>. 정작 배워야 할 어려운 과제는 성공 사례가 없어 빠지죠. 실력이 필요한 곳에 데이터가 가장 적은 역설입니다.</span><span class="src">원본 슬라이드 p.48 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=48" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/12/slides/p049.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/12/slides/p049.jpg" alt="EEF의 중간 상태 재시작 (원본 슬라이드 p.49)" loading="lazy"></a><figcaption><b class="step-t">실패 안의 좋은 단계</b><span class="cap-row"><span class="lbl">그림에서</span>그림 1: 전문가(GPT-4)의 실패 궤적 s₀ → s_l → s_2l → s_3l(보상 0). EEF는 이 궤적의 중간 상태들에서 에이전트 시뮬레이션을 시작합니다. s₀에서 시작하면 실패(R=0), s_l에서 시작하면 성공(R=1), s_2l에서는 실패, s_3l에서는 성공. 옆: 기존 방법은 실패한 실행의 모든 행동을 부정적으로 취급한다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>s_l에서 다시 시작하니 성공했다면, s₀에서 s_l까지 간 전문가의 행동은 <b>좋은 행동</b>이었다는 뜻입니다. 실패의 원인은 그 뒤에 있었던 거죠. 이렇게 중간에서 다시 돌려 보며, 실패한 궤적 안에서 "성공으로 이어지는 구간"을 찾아 학습에 씁니다.</span><span class="src">원본 슬라이드 p.49 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=49" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/12/slides/p050.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/12/slides/p050.jpg" alt="EEF의 WebShop 결과 (원본 슬라이드 p.50)" loading="lazy"></a><figcaption><b class="step-t">결과</b><span class="cap-row"><span class="lbl">그림에서</span>WebShop 승률: EEF 62%, RFT 53.6%, GPT-4 35.6%.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>학생이 교사(GPT-4)를 크게 넘었습니다. 교사의 성공만이 아니라 <b>실패 속 좋은 단계</b>까지 배웠기 때문입니다. 교사가 실패한 어려운 과제에서도 배울 게 있었던 것입니다.</span><span class="src">원본 슬라이드 p.50 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=50" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
</div>
<button class="deep-close" type="button">▴ 접기</button>
</div>
</details>

**EEF**(Lan et al., 2025)는 거부 샘플링 파인튜닝(RFT)의 약점 두 가지를 짚습니다. 첫째, RFT는 전문가가 성공한 실행만 학습하는데, 전문가는 주로 **쉬운** 하위 과제에서 성공하므로 어려운 하위 과제는 학습 데이터에 들어가지 못합니다. 둘째, 실패는 마지막 몇 단계의 실수에서 온 경우가 많은데, 기존 방법은 실패한 실행의 **모든** 행동을 나쁜 것으로 취급합니다. EEF는 실패한 전문가 실행에서 좋은 단계를 건져 냅니다. WebShop에서 승률 **62%**로 RFT(53.6%)와 GPT-4(35.6%)보다 나았습니다.

## 4. 데이터를 늘릴까, 고를까

이제 앞에서 미뤄 둔 질문입니다. 두 연구가 정반대처럼 보이는 결론을 냅니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=68" target="_blank" rel="noopener"><img src="/assets/img/cs329z/12/p068.jpg" alt="같은 크기면 필터링이 낫지만, 두 배 큰 전체 세트가 이긴다 (원본 슬라이드 p.68)" loading="lazy"></a><figcaption>같은 크기면 필터링이 낫지만, 두 배 큰 전체 세트가 이긴다 · 출처: Stanford CS 329Z 12강 슬라이드 p.68 (Diyi Yang, Michael Ryan, John Yang) · 원 그림: Qwen Team (2026), Table 10 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=68" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

**LIMI**(Xiao et al., 2025)는 "적은 것이 낫다" 쪽입니다. 앞선 연구들도 작고 잘 고른 데이터로 큰 효과를 냈습니다(정렬 예시 1,000개의 LIMA, 수학 샘플 817개의 LIMO). LIMI는 손으로 고른 궤적 **78개**로 학습한 모델이 AgencyBench에서 **73.5%**를 기록해, 1만 개로 학습한 모델(47.8%)보다 나았다고 보고했습니다. 128분의 1 크기입니다. 학습 질의 78개는 실제 개발자·연구자 시나리오 60개와 GitHub PR에서 합성한 18개였고, 박사과정 학생 네 명이 각 과제가 성공할 때까지 GPT-5와 함께 작업했습니다.

다만 단서를 봐야 합니다. AgencyBench는 과제가 **10개뿐**이고, LIMI와 저자가 많이 겹칩니다. CLI 환경이 없으면 일반화 성능이 50.0%로 GLM-4.5의 48.7%와 큰 차이가 없습니다.

<details class="deep">
<summary><span class="deep-tag">깊이 보기</span><span class="deep-t">LIMI, 원본으로 보기</span><span class="deep-m">슬라이드 5장</span></summary>
<div class="deep-body">
<p>LIMI의 배경, 결과, 데이터가 어디서 왔는지, 그리고 단서를 원본으로 봅니다.</p>
<div class="stepper">
<figure class="step"><a href="/assets/img/cs329z/12/slides/p053.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/12/slides/p053.jpg" alt="적은 데이터 연구들의 데이터 크기 (원본 슬라이드 p.53)" loading="lazy"></a><figcaption><b class="step-t">작게 고른 데이터의 계보</b><span class="cap-row"><span class="lbl">그림에서</span>로그 눈금(10, 100, 1k, 10k) 위에 점들: LIMI 에이전트 궤적 78개, LIMO 수학 샘플 817개, LIMA 정렬 예시 1,000개, LIMI의 비교 대상 10,000개.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>"적은 것이 낫다"는 주장은 에이전트에서 처음 나온 게 아닙니다. 정렬(LIMA)과 수학 추론(LIMO)에서 먼저 나왔고, LIMI는 그걸 에이전트로 가져왔습니다. 공통된 생각은 "기반 모델은 이미 능력을 갖고 있고, 소수의 좋은 예시가 그걸 <b>꺼내 줄</b> 뿐"이라는 것입니다.</span><span class="src">원본 슬라이드 p.53 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=53" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/12/slides/p054.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/12/slides/p054.jpg" alt="LIMI의 AgencyBench 결과 (원본 슬라이드 p.54)" loading="lazy"></a><figcaption><b class="step-t">78개 대 1만 개</b><span class="cap-row"><span class="lbl">그림에서</span>왼쪽 막대: 여러 모델의 AgencyBench 점수, 맨 오른쪽 LIMI 73.5. 오른쪽 그래프: 가로축 샘플 수, 세로축 성능. LIMI가 적은 샘플로 가장 위에 있고, 더 많은 샘플로 학습한 데이터셋들(AFM CodeAgent, AFM WebAgent, CC-Bench 등)이 아래에 있으며, "53.7% 상승", "샘플 0.8%" 같은 주석이 있습니다. 아래: 78개로 AgencyBench 73.5%, 1만 개로 학습한 모델은 47.8%.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>78 ÷ 10,000이 약 0.8%입니다. 데이터를 100분의 1도 안 되게 쓰고 점수는 훨씬 높았다는 게 헤드라인입니다. 다만 이 숫자는 다음 장들의 맥락과 함께 읽어야 합니다.</span><span class="src">원본 슬라이드 p.54 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=54" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/12/slides/p055.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/12/slides/p055.jpg" alt="LIMI 학습 질의의 출처 (원본 슬라이드 p.55)" loading="lazy"></a><figcaption><b class="step-t">78개는 어디서 왔나</b><span class="cap-row"><span class="lbl">그림에서</span>60개: 실제 개발자와 연구자 시나리오에서. 18개: GitHub PR로 합성한 질의에서 뽑음. 총 78개 학습 질의.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>4분의 3 이상이 <b>실제 사용 장면</b>에서 왔습니다. 벤치마크 과제를 흉내 낸 합성 과제가 아니라, 사람이 실제로 에이전트에게 시킬 법한 일입니다. 질의 하나하나의 질이 높다는 게 LIMI의 핵심 주장입니다.</span><span class="src">원본 슬라이드 p.55 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=55" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/12/slides/p056.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/12/slides/p056.jpg" alt="LIMI 궤적의 길이 분포와 영역 (원본 슬라이드 p.56)" loading="lazy"></a><figcaption><b class="step-t">궤적을 만든 방법</b><span class="cap-row"><span class="lbl">그림에서</span>왼쪽 히스토그램: 궤적 길이 분포(최소 13k 토큰, 최대 152k 토큰, 평균 42.4k 토큰). 오른쪽 원형 그림: 바이브 코딩과 연구 워크플로를 중심으로 한 세부 영역들. 위 문장: 박사과정 학생 네 명이 GPT-5와 함께 각 과제가 성공할 때까지 작업했다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>궤적 하나가 평균 <b>4만 토큰</b>이 넘습니다. 78개라도 전체로는 330만 토큰 정도입니다(해설용 계산). 게다가 박사과정 학생이 성공할 때까지 붙어서 만든 궤적이니, "78개"라는 숫자만큼 가볍지는 않습니다.</span><span class="src">원본 슬라이드 p.56 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=56" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/12/slides/p057.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/12/slides/p057.jpg" alt="LIMI 결과의 단서 (원본 슬라이드 p.57)" loading="lazy"></a><figcaption><b class="step-t">단서</b><span class="cap-row"><span class="lbl">그림에서</span>작고 가까운 벤치마크: AgencyBench는 과제가 10개이고 LIMI와 저자가 많이 겹친다. CLI 없이는 이득이 작음: CLI 환경 없이는 일반화가 50.0%로 GLM-4.5의 48.7%와 비슷.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>과제 10개짜리 벤치마크에서는 한 과제가 10점을 좌우합니다. 그리고 만든 사람들이 학습 데이터도 골랐다면, 의도치 않게 벤치마크에 잘 맞는 데이터를 골랐을 수 있습니다. 결과가 틀렸다는 게 아니라, <b>얼마나 일반적인 결론인지</b> 조심해서 읽으라는 것입니다.</span><span class="src">원본 슬라이드 p.57 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=57" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
</div>
<button class="deep-close" type="button">▴ 접기</button>
</div>
</details>

**Orchard**(Peng et al., 2026)는 통제 실험을 했습니다. 같은 기반 모델, 같은 SFT 레시피, 같은 하네스에서 **데이터 크기와 선택 전략만** 바꿨습니다. 선택 전략은 무작위, 휴리스틱, 저장소 집중, 저장소 다양화, 그리고 정답 패치의 성질을 쓰는 방법들(여러 파일 수정, 큰 diff, 복합)입니다. 어떤 SFT든 기반 모델보다 22점가량 좋아졌고, **규모가 더 큰 영향**을 줬습니다. 가장 나쁜 전략(저장소 다양화)도 궤적을 512개에서 2,048개로 늘리자 **8.2점** 올랐는데, 512개에서 여섯 전략 사이의 차이는 **5.5점**이었습니다. 고르는 방법을 아무리 다듬어도, 그냥 네 배로 늘리는 것만 못했던 겁니다.

| | LIMI | Orchard |
|---|---|---|
| 주장 | 적은 것이 낫다 | 많은 것이 낫다 |
| 근거 | 손으로 고른 78개가 1만 개를 이김(73.5% 대 47.8%) | 최악의 전략도 512→2,048개로 늘리면 +8.2점, 512개에서 전략 간 차이는 5.5점 |
| 단서 | 벤치마크가 작고(과제 10개) 저자가 겹침, CLI 환경이 없으면 이득이 작음 | |

<details class="deep">
<summary><span class="deep-tag">깊이 보기</span><span class="deep-t">Orchard의 통제 실험, 원본으로</span><span class="deep-m">슬라이드 3장</span></summary>
<div class="deep-body">
<p>실험 설계, 기본 효과, 그리고 크기 대 전략의 표를 봅니다.</p>
<div class="stepper">
<figure class="step"><a href="/assets/img/cs329z/12/slides/p058.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/12/slides/p058.jpg" alt="Orchard의 실험 격자 (원본 슬라이드 p.58)" loading="lazy"></a><figcaption><b class="step-t">실험 설계</b><span class="cap-row"><span class="lbl">그림에서</span>격자: 행은 궤적 512개, 1,024개, 2,048개. 열은 휴리스틱(무작위, 저장소 다양화, 저장소 집중)과 정답 패치 성질 사용(여러 파일, 큰 diff, 복합). 점 하나가 SFT 실행 하나. 아래: 기반 모델, 레시피, 하네스는 고정.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>3 × 6 = 18번의 실행입니다(해설용 계산). 바꾸는 건 두 가지(크기, 전략)뿐이라, 무엇이 차이를 만들었는지 분명히 가를 수 있습니다. LIMI가 서로 다른 데이터셋으로 학습한 모델들을 비교한 것과 대조적입니다.</span><span class="src">원본 슬라이드 p.58 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=58" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/12/slides/p059.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/12/slides/p059.jpg" alt="기반 모델과 가장 나쁜 SFT 설정 비교 (원본 슬라이드 p.59)" loading="lazy"></a><figcaption><b class="step-t">어떤 SFT든 도움이 된다</b><span class="cap-row"><span class="lbl">그림에서</span>기반 모델 22.0% → 가장 나쁜 SFT 설정에서도 +22점.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>가장 나쁜 조합으로 학습해도 기반 모델의 두 배 가까이 됩니다. 에이전트 SFT 자체의 효과가 그만큼 크다는 뜻이고, 그 위에서 크기와 전략이 얼마나 더 보태는지가 다음 장의 질문입니다.</span><span class="src">원본 슬라이드 p.59 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=59" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/12/slides/p060.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/12/slides/p060.jpg" alt="Orchard의 크기와 전략별 결과표 (원본 슬라이드 p.60)" loading="lazy"></a><figcaption><b class="step-t">크기가 전략을 이긴다</b><span class="cap-row"><span class="lbl">그림에서</span>표 10(SWE-bench Verified 해결률 %, SFT만). 512개: 무작위 45.8, 저장소 다양화 <b>44.0</b>, 저장소 집중 47.9, 여러 파일 47.5, 큰 diff 49.5, 복합 48.1. 1,024개: 50.3, 49.0, 51.3, 51.6, 52.2, 52.1. 2,048개: 52.8, <b>52.2</b>, 53.4, 54.2, 52.9, 53.7. 아래: 가장 나쁜 방법(저장소 다양화)도 512 → 2,048이면 +8.2점, 512에서 여섯 전략의 차이는 5.5점.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>가장 좋은 전략의 512개(49.5)가 가장 나쁜 전략의 2,048개(52.2)를 못 이깁니다. 같은 행 안에서 전략을 바꾸는 것보다, 아무 전략으로든 <b>아래 행으로 내려가는</b> 게 더 큰 효과를 냅니다. 재미있게도 이 실험에서는 저장소 다양화가 가장 나빴는데, 뒤의 SWE-smith 결과(저장소가 많을수록 좋음)와 어긋나 보이니 맥락을 잘 봐야 합니다(해설용 지적).</span><span class="src">원본 슬라이드 p.60 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=60" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
</div>
<button class="deep-close" type="button">▴ 접기</button>
</div>
</details>

어느 쪽이든 일반화를 만드는 건 **다양성**입니다. **AgentRefine**(Fu et al., ICLR 2025)은 기존 에이전트 데이터가 학습한 과제에서는 잘하지만 새 과제에서는 못한다는 것을 보였습니다. 새 환경에서 생기는 오류는 대부분 세 가지였습니다.

- **형식 오류**: `clik [Buy Now]` 같은 오타
- **비논리적 추론**: "머그잔은 싱크대에 있다"고 생각해 놓고 냉장고로 감
- **반복 생성**: 같은 행동을 되풀이함

AgentRefine은 다양한 환경을 합성하고 모델이 자기 실수를 고치도록 학습시켰습니다. 자기 수정 능력과 환경·생각의 다양성이 일반화를 이끌었고, 환경이 조금 바뀌어도 더 잘 버텼습니다.

<details class="deep">
<summary><span class="deep-tag">깊이 보기</span><span class="deep-t">AgentRefine, 원본으로</span><span class="deep-m">슬라이드 4장</span></summary>
<div class="deep-body">
<p>기존 데이터가 낯선 환경에서 약한 이유와, AgentRefine의 처방을 봅니다.</p>
<div class="stepper">
<figure class="step"><a href="/assets/img/cs329z/12/slides/p061.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/12/slides/p061.jpg" alt="학습 환경과 처음 본 환경의 성능 비교 (원본 슬라이드 p.61)" loading="lazy"></a><figcaption><b class="step-t">학습한 곳과 처음 본 곳</b><span class="cap-row"><span class="lbl">그림에서</span>막대그래프: 가로축 Alfworld(학습한 쪽), BabyAI, SciWorld, PDDL, Jericho(처음 본 쪽), 세로축 진행률. Agent-FLAN(파랑)은 Alfworld에서 가장 높지만 처음 본 환경에서는 크게 떨어집니다. AgentRefine(주황)은 Alfworld에서 조금 낮지만 처음 본 네 환경 모두에서 더 높습니다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>파란 막대는 시험 범위를 외운 학생, 주황 막대는 원리를 익힌 학생 같습니다(해설용 비유). 학습한 과제에서 점수가 높다고 좋은 에이전트가 아닙니다. 처음 보는 환경에서 버티는지가 진짜 실력입니다.</span><span class="src">원본 슬라이드 p.61 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=61" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/12/slides/p062.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/12/slides/p062.jpg" alt="낯선 환경에서 나타나는 세 가지 오류 (원본 슬라이드 p.62)" loading="lazy"></a><figcaption><b class="step-t">낯선 환경의 세 가지 오류</b><span class="cap-row"><span class="lbl">그림에서</span>형식 오류: Action: clik [Buy Now]. 비논리적 추론: Thought: mug is in sink. Action: go to fridge 1. 반복 생성: Action: look, Action: look, Action: look. 아래: 각 오류 유형의 예시(설명용).</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>세 오류 모두 "능력이 없어서"라기보다 <b>스스로 고치지 못해서</b> 생깁니다. 오타가 났으면 환경이 오류를 돌려줄 텐데 그걸 보고 고치지 못하고, 같은 행동이 안 통하면 다른 걸 해야 하는데 반복합니다. 그래서 다음 장의 처방이 '자기 수정'입니다.</span><span class="src">원본 슬라이드 p.62 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=62" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/12/slides/p063.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/12/slides/p063.jpg" alt="AgentRefine의 데이터 생성과 수정 학습 (원본 슬라이드 p.63)" loading="lazy"></a><figcaption><b class="step-t">다양한 환경 합성과 수정 학습</b><span class="cap-row"><span class="lbl">그림에서</span>그림 4: 왼쪽 데이터 구성(페르소나 허브에서 스크립트 생성 → 궤적 생성 → 규칙 기반 행동 검사와 모델 기반 품질 검사로 검증, 오류가 있으면 다시 생성), 오른쪽 수정 학습(Refinement Tuning: 오류 단계의 손실은 가리고, 수정된 단계를 학습).</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>핵심은 오른쪽의 손실 가리기입니다. 궤적에 실수가 있고 그다음에 고친 단계가 있으면, <b>실수 자체는 학습하지 않고</b> 고친 단계만 학습합니다. 모델은 "실수한 상황에서 어떻게 회복하나"를 배우지 실수를 배우지 않습니다. 앞의 NAT, EEF와 같은 문제(실패에서 배우기)를 다른 방식으로 푼 것입니다.</span><span class="src">원본 슬라이드 p.63 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=63" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/12/slides/p064.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/12/slides/p064.jpg" alt="AgentRefine의 결론 (원본 슬라이드 p.64)" loading="lazy"></a><figcaption><b class="step-t">무엇이 일반화하나</b><span class="cap-row"><span class="lbl">그림에서</span>더 견고함: 자기 수정을 학습하면 환경이 조금 바뀌어도 잘 버틴다. 다양성이 이득을 만든다: 다양한 환경과 다양한 생각이 담긴 데이터가 일반화를 만든다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>앞의 LIMI와 Orchard 논쟁에 대한 하나의 답입니다. 많든 적든, 데이터가 <b>다양해야</b> 처음 보는 곳에서 통합니다. 같은 환경의 궤적을 아무리 늘려도 다른 환경으로 가는 다리가 되지는 않습니다.</span><span class="src">원본 슬라이드 p.64 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=64" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
</div>
<button class="deep-close" type="button">▴ 접기</button>
</div>
</details>

SWE-smith 실험도 같은 방향입니다. 같은 전문가 궤적 700개라도 출처 저장소를 4개에서 100개로 늘리면, 성능이 저장소 수에 대해 대략 **로그적으로** 올랐습니다.

<details class="deep">
<summary><span class="deep-tag">깊이 보기</span><span class="deep-t">SWE-smith의 저장소 수 실험</span><span class="deep-m">슬라이드 2장</span></summary>
<div class="deep-body">
<p>같은 궤적 수에서 출처 저장소 수만 바꾼 실험을 봅니다.</p>
<div class="stepper">
<figure class="step"><a href="/assets/img/cs329z/12/slides/p066.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/12/slides/p066.jpg" alt="4개 저장소와 100개 저장소 비교 설계 (원본 슬라이드 p.66)" loading="lazy"></a><figcaption><b class="step-t">실험 설계</b><span class="cap-row"><span class="lbl">그림에서</span>왼쪽 4개 저장소(큰 회색 네모 넷), 오른쪽 100개 저장소(작은 빨간 네모 100개), 가운데 "같은 700개 궤적". 위 문장: 실행마다 전문가 궤적 700개를 쓰고, 4개에서 100개 저장소에서 뽑는다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>그림이 실험을 그대로 보여 줍니다. 데이터 양은 같고, <b>쪼개진 정도</b>만 다릅니다. 4개 저장소면 저장소당 175개, 100개면 저장소당 7개입니다(해설용 계산).</span><span class="src">원본 슬라이드 p.66 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=66" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/12/slides/p067.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/12/slides/p067.jpg" alt="SWE-smith의 저장소 수와 전문화 실험 결과 (원본 슬라이드 p.67)" loading="lazy"></a><figcaption><b class="step-t">로그 모양의 증가</b><span class="cap-row"><span class="lbl">그림에서</span>오른쪽 그림 5: 700개 학습 샘플에서 저장소 수에 따른 해결률. 5개 10.3%, 25개 11.5%, 50개 12.9%, 100개 15.1%. 캡션: 저장소 수에 대해 대략 로그적으로 성능이 오른다. 왼쪽 그림 4: 7B 기반과 32B 모델을 SymPy 궤적 700개로 파인튜닝한 비교로, 전문화하면 SymPy 성능은 오르고 일반화 손실은 작다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>로그적이라는 건 저장소를 <b>두 배</b>로 늘릴 때마다 비슷한 폭으로 오른다는 뜻입니다. 같은 양이라면 여러 곳에서 조금씩 모으는 게 한 곳에서 많이 모으는 것보다 낫습니다. 왼쪽 그림은 반대 방향도 보여 줍니다. 특정 저장소에서 잘하고 싶으면 그 저장소에 집중하면 되고, 그래도 다른 곳 실력이 크게 줄지 않습니다.</span><span class="src">원본 슬라이드 p.67 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=67" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
</div>
<button class="deep-close" type="button">▴ 접기</button>
</div>
</details>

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
