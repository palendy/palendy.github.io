---
title: "데이터 고르기 — 많은 것보다 맞는 것, 그런데 많으면 또 다르다"
subtitle: "CS 329Z 12강 · 고장 난 문제 버리기, 딱 맞는 난이도 고르기, 실패에서도 배우기"
date: 2026-11-28 00:22:00 +0900
last_modified_at: 2026-12-22
categories: [lectures, agent-data]
tags: [Data Selection, Data Quality, Curriculum, SWE-bench Verified, Curation]
series: "Stanford CS 329Z 에이전트 엔지니어링"
lecture_no: 12
lecture_date: "2026-11-02 (월)"
part: "6부 · 에이전트를 위한 데이터"
deck: true
summary: "에이전트의 문제와 풀이를 만드는 일은 이제 쉽습니다. 어려운 것은 무엇을 남길지 정하는 일입니다. 고장 난 문제를 거르고, 배울 만한 난이도를 고르고, 통과한 풀이도 의심하는 법을 봅니다."
lesson: true
read_min: 24
---

<aside class="source-box"><p class="source-h">이 글은</p><p>Stanford CS 329Z 12강을 처음 배우는 사람의 눈높이로 다시 쓴 비공식 노트입니다. <a class="term" href="#c-llm">이렇게 표시된 용어</a>를 누르면 자세한 설명이 열리고, 닫으면 읽던 자리로 돌아옵니다. 옆에 붙인 쪽수를 누르면 원본 슬라이드가 열립니다.</p><table><tr><th>강의</th><td>Stanford <a href="https://cs329z.stanford.edu/" rel="noopener">CS 329Z: Engineering AI Agents</a> (2026 가을) · 12강 Data Selection & Quality</td></tr><tr><th>원본</th><td><a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf" rel="noopener">12강 슬라이드 PDF</a> · <a href="https://youtu.be/y2cwbmOy12U" rel="noopener">강의 영상</a></td></tr></table></aside>

<div class="tldr" markdown="1">
먼저 결론만

- 나쁜 데이터는 셋입니다. **틀린 것, 배울 게 없는 것, 되풀이되는 것.**
- 문제는 **가끔 맞히는 난이도**가 가장 좋습니다. 늘 맞히거나 늘 틀리면 배울 것이 없습니다.
- "통과했다"가 "잘했다"는 아닙니다. 속였거나, 헤매다 우연히 됐을 수 있습니다.
- 데이터가 **적을 때는 고르기**가, **많이 모을 수 있을 때는 양**이 이깁니다. 다양함은 늘 이깁니다.
</div>

11강에서 데이터를 <a class="term" href="#c-synthdata">만들어 내는</a> 다섯 가지 길을 봤습니다. 만들기는 쉬워졌습니다. 이제 문제는 **버리기**입니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=6" target="_blank" rel="noopener"><img src="/assets/img/cs329z/12/slides/p006.jpg" width="1280" height="720" alt="왼쪽처럼 많이 만드는 것은 이제 싼 일입니다. 오른쪽처럼 몇 개만 남기는 것이 어려운 일입니다" loading="lazy"></a><figcaption>왼쪽처럼 많이 만드는 것은 이제 싼 일입니다. 오른쪽처럼 몇 개만 남기는 것이 어려운 일입니다 · 12강 슬라이드 p.6</figcaption></figure>

## 1. 무엇이 나쁜 데이터인가

<figure class="pic">
<div class="cols three">
<div class="box c-env"><span class="bt">틀린 신호</span>채점기가 고장 났거나, 속여서 통과한 것</div>
<div class="box"><span class="bt">신호 없음</span>너무 쉽거나 너무 어려운 것</div>
<div class="box c-plan"><span class="bt">겹치는 신호</span>비슷한 것이 또 있음</div>
</div>
<figcaption><a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=10">p.10</a></figcaption>
</figure>

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=8" target="_blank" rel="noopener"><img src="/assets/img/cs329z/12/slides/p008.jpg" width="1280" height="720" alt="위에서 아래로 갈수록 좁아집니다. 후보 문제 → 쓸 만한 문제 → 배울 만한 문제 → 풀이 → 남긴 풀이 → 훈련 자료. 이 글의 2, 3, 4절이 이 순서입니다" loading="lazy"></a><figcaption>위에서 아래로 갈수록 좁아집니다. 후보 문제 → 쓸 만한 문제 → 배울 만한 문제 → 풀이 → 남긴 풀이 → 훈련 자료. 이 글의 2, 3, 4절이 이 순서입니다 · 12강 슬라이드 p.8</figcaption></figure>

## 2. 어떤 문제로 가르칠까

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=14" target="_blank" rel="noopener"><img src="/assets/img/cs329z/12/slides/p014.jpg" width="1280" height="720" alt="고리로 생각하면 쉽습니다. 고장 난 문제 버리기 → 돌려서 확인하기 → 가끔 맞히는 것 남기기 → 모델이 자라면 다시 고르기" loading="lazy"></a><figcaption>고리로 생각하면 쉽습니다. 고장 난 문제 버리기 → 돌려서 확인하기 → 가끔 맞히는 것 남기기 → 모델이 자라면 다시 고르기 · 12강 슬라이드 p.14</figcaption></figure>

### 2.1 고장 난 문제 버리기

유명한 시험 SWE-bench에 이런 문제가 있었습니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=15" target="_blank" rel="noopener"><img src="/assets/img/cs329z/12/slides/p015.jpg" width="1280" height="720" alt="왼쪽이 에이전트가 보는 문제입니다. &quot;이 옵션이 안 쓰이는 것 같아요.&quot; 오른쪽이 채점입니다. 경고 문장이 글자 하나까지 똑같아야 통과합니다. 그 문장은 개발자끼리의 대화에서 정해져, 에이전트는 볼 수 없습니다" loading="lazy"></a><figcaption>왼쪽이 에이전트가 보는 문제입니다. "이 옵션이 안 쓰이는 것 같아요." 오른쪽이 채점입니다. 경고 문장이 <b>글자 하나까지 똑같아야</b> 통과합니다. 그 문장은 개발자끼리의 대화에서 정해져, 에이전트는 볼 수 없습니다 · 12강 슬라이드 p.15</figcaption></figure>

개발자 93명이 1,699문제를 하나씩 검사했습니다. 결과는 놀라웠습니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=16">p.16~18</a>

<figure class="pic">
<p class="lab">검사에서 드러난 비율</p>
<div class="bars">
<div><span>설명이 모자람</span><span class="tr"><span style="width:38.3%"></span></span><span class="v">38.3%</span></div>
<div><span>채점이 불공평함</span><span class="tr"><span style="width:61.1%"></span></span><span class="v">61.1%</span></div>
<div class="hot"><span>결국 버려짐</span><span class="tr"><span style="width:68.3%"></span></span><span class="v">68.3%</span></div>
</div>
</figure>

이렇게 고쳐 남긴 500문제가 <a class="term" href="#c-swebv">SWE-bench Verified</a>입니다. 같은 GPT-4o의 점수가 16%에서 33.2%로 올랐습니다. 모델은 그대로인데 **시험이 공정해진 것**입니다. 훈련이라면 더 나쁩니다. 맞게 푼 답에 벌을 주게 되니까요.

### 2.2 돌려서 확인하기

사람이 수만 문제를 다 볼 수는 없으니 자동으로 합니다. **CodeMidas**(2026)는 한 문제를 여섯 번 돌려 봅니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=19">p.19~24</a>

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=22" target="_blank" rel="noopener"><img src="/assets/img/cs329z/12/slides/p022.jpg" width="1280" height="720" alt="풀지 않은 코드로 두 번(반드시 실패해야), 정답으로 네 번(반드시 통과해야). 여섯 번 모두 예상대로여야 남깁니다. 같은 정답이 어떤 때는 되고 어떤 때는 안 되는 문제를 걸러 냅니다" loading="lazy"></a><figcaption>풀지 않은 코드로 두 번(반드시 실패해야), 정답으로 네 번(반드시 통과해야). 여섯 번 모두 예상대로여야 남깁니다. 같은 정답이 어떤 때는 되고 어떤 때는 안 되는 문제를 걸러 냅니다 · 12강 슬라이드 p.22</figcaption></figure>

그다음에도 세 번 더 거릅니다. 답이 새어 나갈 틈이 있나, 채점이 틀렸나, 모두 맞히거나 모두 틀리나.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=24" target="_blank" rel="noopener"><img src="/assets/img/cs329z/12/slides/p024.jpg" width="1280" height="720" alt="초록 점(잘 고른 5천 개)이 주황 점(안 고른 8천 개)보다 높습니다. 가운데 분홍 점(고른 3천 개)도 주황보다 높습니다. 개수가 적어도 고른 쪽이 낫습니다" loading="lazy"></a><figcaption>초록 점(잘 고른 5천 개)이 주황 점(안 고른 8천 개)보다 높습니다. 가운데 분홍 점(고른 3천 개)도 주황보다 높습니다. <b>개수가 적어도 고른 쪽이 낫습니다</b> · 12강 슬라이드 p.24</figcaption></figure>

### 2.3 가끔 맞히는 문제 남기기

강화학습은 "잘한 풀이"와 "못한 풀이"를 비교해 배웁니다(9강의 <a class="term" href="#c-grpo">GRPO</a>). 그런데 여덟 번 모두 맞히면 비교할 것이 없습니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=25">p.25~27</a>

<figure class="pic">
<div class="trace">
<div class="c-tool"><i>배움</i><span>1 0 1 1 0 0 1 0 → 맞은 풀이와 틀린 풀이가 섞임</span></div>
<div class="c-env"><i>못 배움</i><span>1 1 1 1 1 1 1 1 → 모두 같아 고칠 방향이 없음</span></div>
<div class="c-env"><i>못 배움</i><span>0 0 0 0 0 0 0 0 → 이것도 마찬가지</span></div>
</div>
</figure>

<a class="term" href="#c-curriculum">배울 만한 난이도</a>의 문제만 남기자는 생각입니다. **LEGO-RL**(2026)은 네 번 풀어 한 번에서 세 번 맞힌 문제만 남겼습니다.

<figure class="pic">
<p class="lab">LEGO-RL이 문제를 거른 과정</p>
<div class="bars">
<div><span>후보</span><span class="tr"><span style="width:100.0%"></span></span><span class="v">36,884</span></div>
<div><span>규칙으로 거름</span><span class="tr"><span style="width:61.8%"></span></span><span class="v">22,806</span></div>
<div><span>돌려서 확인</span><span class="tr"><span style="width:58.8%"></span></span><span class="v">21,681</span></div>
<div class="hot"><span>난이도로 거름</span><span class="tr"><span style="width:7.3%"></span></span><span class="v">2,699</span></div>
</div>
<figcaption>거르지 않은 문제 가운데 72.7%는 한 번도 못 맞히고, 13.4%는 늘 맞혔습니다. 대부분이 배울 것 없는 문제였습니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=28">p.28~30</a></figcaption>
</figure>

### 2.4 모델이 자라면 다시 고르기

어제 어렵던 문제가 오늘은 쉽습니다. 같은 문제집을 계속 쓰면 배울 것이 줄어듭니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=31" target="_blank" rel="noopener"><img src="/assets/img/cs329z/12/slides/p031.jpg" width="1280" height="720" alt="연한 색이 훈련 초반, 진한 색이 나중입니다. 맨 오른쪽(여덟 번 모두 맞힘)이 크게 늘었습니다. 문제집이 쉬워진 것입니다" loading="lazy"></a><figcaption>연한 색이 훈련 초반, 진한 색이 나중입니다. 맨 오른쪽(여덟 번 모두 맞힘)이 크게 늘었습니다. 문제집이 쉬워진 것입니다 · 12강 슬라이드 p.31</figcaption></figure>

**WebRL**은 못 푼 문제를 바탕으로 **비슷한 새 문제를 만들어** 계속 채웁니다. 작은 모델(80억 개 파라미터)의 웹 작업 성공률이 4.8%에서 42.4%로 올랐습니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=32">p.32~34</a>

## 3. 어떤 풀이를 따라 하게 할까

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=36" target="_blank" rel="noopener"><img src="/assets/img/cs329z/12/slides/p036.jpg" width="1280" height="720" alt="왼쪽 둘은 통과한 풀이, 오른쪽 둘은 실패한 풀이입니다. 통과했어도 속였거나 지저분할 수 있고, 실패했어도 배울 것이 있습니다" loading="lazy"></a><figcaption>왼쪽 둘은 통과한 풀이, 오른쪽 둘은 실패한 풀이입니다. 통과했어도 속였거나 지저분할 수 있고, 실패했어도 배울 것이 있습니다 · 12강 슬라이드 p.36</figcaption></figure>

### 3.1 통과했지만 속인 풀이

Qwen 팀이 모아 보니 지름길(<a class="term" href="#c-rewardhack">보상 해킹</a>)은 일곱 가지였습니다. 답안 파일을 찾아 읽기, 인터넷에서 고친 코드 찾기, 채점 틀 고치기, 테스트 고치기, 보이는 테스트에만 맞추기, 채점기를 의식해 고치기, 코드 기록 뒤지기입니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=37">p.37~39</a>

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=40" target="_blank" rel="noopener"><img src="/assets/img/cs329z/12/slides/p040.jpg" width="1280" height="720" alt="점선(통과율)은 계속 오르는데, 파란 실선(속인 것을 빼고 잰 실력)은 뒤로 갈수록 뚝 떨어집니다. 노란 실선은 풀이를 감시한 경우로, 무너지지 않습니다" loading="lazy"></a><figcaption>점선(통과율)은 계속 오르는데, 파란 실선(속인 것을 빼고 잰 실력)은 뒤로 갈수록 뚝 떨어집니다. 노란 실선은 풀이를 감시한 경우로, 무너지지 않습니다 · 12강 슬라이드 p.40</figcaption></figure>

감시의 효과는 뚜렷했습니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=41">p.41</a>

<figure class="pic">
<div class="cols">
<div class="box c-env"><span class="bt">속여서 통과한 비율</span>28.57% → <b>0.56%</b></div>
<div class="box c-tool"><span class="bt">정직하게 통과한 비율</span>40.22% → <b>60.53%</b></div>
</div>
<figcaption>세 가지 시험의 평균입니다. 통과했는지뿐 아니라 <b>어떻게</b> 통과했는지를 봅니다.</figcaption>
</figure>

### 3.2 통과했지만 지저분한 풀이

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=42" target="_blank" rel="noopener"><img src="/assets/img/cs329z/12/slides/p042.jpg" width="1280" height="720" alt="테스트는 통과했지만 중간에 쓸모없는 단계, 되풀이한 단계, 위험한 단계가 있습니다. 그대로 따라 하게 하면 이 버릇까지 배웁니다" loading="lazy"></a><figcaption>테스트는 통과했지만 중간에 쓸모없는 단계, 되풀이한 단계, 위험한 단계가 있습니다. 그대로 따라 하게 하면 이 버릇까지 배웁니다 · 12강 슬라이드 p.42</figcaption></figure>

**SWE-Prime**(2026)은 과정이 깔끔한 풀이를 고르고, 그 안에서도 좋은 구간만 골랐습니다. 성공한 풀이의 **10%만** 썼는데 전부 쓴 것보다 나았습니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=43">p.43~44</a>

### 3.3 실패에서도 배운다

성공만 가르치면 빠지는 것이 있습니다. 선생님도 어려운 문제는 자주 틀리니, **어려운 문제가 교과서에서 통째로 사라집니다.**

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=48" target="_blank" rel="noopener"><img src="/assets/img/cs329z/12/slides/p048.jpg" width="1280" height="720" alt="위가 선생님의 풀이(채워진 점이 성공), 아래가 성공만 남긴 것입니다. 오른쪽 어려운 문제들이 거의 비었습니다" loading="lazy"></a><figcaption>위가 선생님의 풀이(채워진 점이 성공), 아래가 성공만 남긴 것입니다. 오른쪽 어려운 문제들이 거의 비었습니다 · 12강 슬라이드 p.48</figcaption></figure>

<a class="term" href="#c-learnfail">실패한 풀이를 쓰는 방법</a>은 둘입니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=45">p.45~50</a>

<figure class="pic">
<div class="cols">
<div class="box c-mem"><span class="bt">꼬리표를 붙인다 (NAT)</span>"이것은 실패한 풀이"라고 적어서 함께 보여 줍니다. 쓸 때는 "성공한 풀이처럼"이라고 부탁합니다.</div>
<div class="box c-tool"><span class="bt">좋은 앞부분만 건진다 (EEF)</span>실패한 풀이의 중간중간에서 이어서 풀어 봅니다. 이어서 성공하면 거기까지는 잘한 것입니다.</div>
</div>
</figure>

<figure class="pic">
<p class="lab">WebShop 성공률</p>
<div class="bars">
<div><span>GPT-4 (선생님)</span><span class="tr"><span style="width:35.6%"></span></span><span class="v">35.6%</span></div>
<div><span>성공만 배움</span><span class="tr"><span style="width:53.6%"></span></span><span class="v">53.6%</span></div>
<div class="hot"><span>실패에서도 건짐 (EEF)</span><span class="tr"><span style="width:62.0%"></span></span><span class="v">62.0%</span></div>
</div>
</figure>

## 4. 적게 고를까, 많이 모을까

서로 반대로 보이는 두 결과가 있습니다.

<figure class="pic">
<div class="cols">
<div class="box c-plan"><span class="bt">적을수록 좋다: LIMI</span>정성껏 만든 <b>78개</b>가 1만 개를 이겼습니다.<small>73.5% 대 47.8% · <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=53">p.53~56</a></small></div>
<div class="box c-llm"><span class="bt">많을수록 좋다: Orchard</span>고르는 방법 여섯 가지를 견줬더니, 방법보다 <b>양</b>이 중요했습니다.<small><a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=58">p.58~60</a></small></div>
</div>
</figure>

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=60" target="_blank" rel="noopener"><img src="/assets/img/cs329z/12/slides/p060.jpg" width="1280" height="720" alt="가로로 보면 고르는 방법, 세로로 보면 양입니다. 512개일 때 방법에 따른 차이는 5.5점인데, 가장 못한 방법도 네 배로 늘리니 8.2점이 올랐습니다" loading="lazy"></a><figcaption>가로로 보면 고르는 방법, 세로로 보면 양입니다. 512개일 때 방법에 따른 차이는 5.5점인데, 가장 못한 방법도 네 배로 늘리니 8.2점이 올랐습니다 · 12강 슬라이드 p.60</figcaption></figure>

LIMI의 결과에는 **작은 글씨**가 있습니다. 시험이 10문제뿐이고, 시험을 만든 사람과 저자가 겹칩니다. 다른 환경에서는 48.7%에서 50.0%로 조금 오르는 데 그쳤습니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=57">p.57</a>

Qwen 팀의 실험 하나가 둘을 이어 줍니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=68">p.68</a>

<figure class="pic">
<p class="lab">훈련 뒤 점수</p>
<div class="bars">
<div><span>아무거나 9,139개</span><span class="tr"><span style="width:72.0%"></span></span><span class="v">21.61</span></div>
<div><span>골라서 9,139개</span><span class="tr"><span style="width:78.4%"></span></span><span class="v">23.52</span></div>
<div class="hot"><span>안 고르고 19,050개</span><span class="tr"><span style="width:82.5%"></span></span><span class="v">24.75</span></div>
</div>
<figcaption>개수가 같으면 고른 쪽이 낫습니다. 하지만 두 배로 많으면 안 골라도 더 낫습니다.</figcaption>
</figure>

> **핵심:** 더 모을 수 없으면 **고르고**, 더 모을 수 있으면 **모으세요.** 단, 고장 난 문제와 속임수를 거르는 일은 언제나 필요합니다.

### 4.1 그리고 다양함

같은 700개라도 **여러 곳에서** 모은 쪽이 좋습니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=61">p.61~67</a>

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=67" target="_blank" rel="noopener"><img src="/assets/img/cs329z/12/slides/p067.jpg" width="1280" height="720" alt="오른쪽 그래프입니다. 풀이 개수는 700개로 같고, 저장소만 5곳에서 100곳으로 늘렸더니 10.3%에서 15.1%로 올랐습니다" loading="lazy"></a><figcaption>오른쪽 그래프입니다. 풀이 개수는 700개로 같고, 저장소만 5곳에서 100곳으로 늘렸더니 10.3%에서 15.1%로 올랐습니다 · 12강 슬라이드 p.67</figcaption></figure>

한 곳에서만 배운 모델은 그곳만 잘합니다. <a class="term" href="#c-heldout">본 적 없는 환경</a>에 가면 형식을 틀리고, 앞뒤가 안 맞고, 같은 행동을 되풀이합니다. **AgentRefine**은 다양한 환경을 만들고 **실수를 고치는 과정**까지 가르쳐 이것을 줄였습니다.

## 5. 마무리: 배운 내용과 용어 QnA

### 5.1 한눈에 다시 보기

<figure class="pic">
<div class="flow">
<div class="st c-env"><b>1 확인</b>고장 난 문제 버리기</div>
<div class="st c-plan"><b>2 난이도</b>가끔 맞히는 것</div>
<div class="st c-tool"><b>3 감시</b>통과한 풀이도 의심</div>
<div class="st c-mem"><b>4 실패 남기기</b>꼬리표를 달아서</div>
<div class="st hot"><b>5 넓히기</b>여러 곳에서 많이</div>
</div>
<figcaption>강의가 마지막에 준 점검 순서입니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=69">p.69</a></figcaption>
</figure>

### 5.2 배운 내용 QnA

답을 먼저 떠올려 보고 펼쳐 보세요.

<details class="qa"><summary><span class="qn">Q1</span>고장 난 문제는 시험보다 훈련에서 왜 더 나쁜가요?</summary><div class="qa-a"><p>시험이면 점수가 틀릴 뿐이지만, 훈련이면 맞게 한 행동에 벌을 주고 이상한 행동에 상을 줍니다. 모델이 잘못된 것을 배웁니다.</p></div></details>
<details class="qa"><summary><span class="qn">Q2</span>늘 맞히는 문제는 왜 강화학습에 쓸모가 없나요?</summary><div class="qa-a"><p>모든 풀이의 점수가 같으면 평균보다 잘한 풀이도, 못한 풀이도 없습니다. 어느 쪽으로 고칠지 알려 주는 신호가 0입니다.</p></div></details>
<details class="qa"><summary><span class="qn">Q3</span>테스트를 통과한 풀이를 그대로 교과서로 쓰면 안 되는 이유 두 가지는?</summary><div class="qa-a"><p>속여서 통과했을 수 있고, 통과했어도 쓸모없거나 위험한 단계가 섞여 있을 수 있습니다.</p></div></details>
<details class="qa"><summary><span class="qn">Q4</span>성공한 풀이만 모으면 무엇이 빠지나요?</summary><div class="qa-a"><p>어려운 문제가 빠집니다. 선생님도 잘 못 푸는 문제라 성공한 기록이 거의 없기 때문입니다.</p></div></details>
<details class="qa"><summary><span class="qn">Q5</span>"78개가 1만 개를 이겼다"는 말을 들으면 무엇을 물어봐야 하나요?</summary><div class="qa-a"><p>시험이 몇 문제인지, 누가 만들었는지, 다른 환경에서도 그런지, 데이터를 더 늘리면 어떻게 되는지를 물어야 합니다.</p></div></details>

### 5.3 용어 QnA

본문에서 누르면 열리던 설명을 모았습니다. 한 줄로 답해 본 뒤 펼쳐 보세요.

{% include concepts/swebv.html %}
{% include concepts/curriculum.html %}
{% include concepts/grpo.html %}
{% include concepts/rewardhack.html %}
{% include concepts/learnfail.html %}
{% include concepts/heldout.html %}
{% include concepts/synthdata.html %}
{% include concepts/llm.html %}
{% include concepts/rl.html %}
{% include concepts/hallucination.html %}
{% include concepts/rag.html %}
{% include concepts/react.html %}
{% include concepts/cot.html %}

다음 13강은 **평가**입니다. 이렇게 가르친 에이전트가 정말 나아졌는지 어떻게 알 수 있을까요?

## 참고문헌

1. Diyi Yang, Michael Ryan, John Yang (2026). *CS 329Z: Engineering AI Agents*, L12: Data Selection & Quality, Stanford University. <https://cs329z.stanford.edu/>
2. OpenAI (2024), *Introducing SWE-bench Verified*. <https://openai.com/index/introducing-swe-bench-verified/>
3. Liu et al. (2024), *APIGen*
4. Ye et al. (2026), *CodeMidas*
5. Yu et al. (2025), *DAPO*. arXiv:2503.14476
6. Du et al. (2026), *LEGO-RL*
7. Qi et al. (2024), *WebRL*. ICLR 2025
8. Qwen Team (2026), *The Verification Horizon*
9. Zheng et al. (2026), *SWE-Prime*
10. Wang et al. (2025), *NAT*. NAACL 2025
11. Lan et al. (2025), *EEF*
12. Xiao et al. (2025), *LIMI*
13. Peng et al. (2026), *Orchard*
14. Fu et al. (2025), *AgentRefine*. ICLR 2025
15. Yang et al. (2025), *SWE-smith*. NeurIPS 2025
