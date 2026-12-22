---
title: "Terminal-Bench — 에이전트의 시험지를 만드는 법"
subtitle: "CS 329Z 10강 · 초청 강연 · 규칙에서 평가로, 좋은 문제의 조건, 시험도 소프트웨어라는 말"
date: 2026-11-28 00:20:00 +0900
last_modified_at: 2026-12-22
categories: [lectures, agent-evaluation]
tags: [Terminal-Bench, Harbor, Benchmark, Reward Hacking, Evals]
series: "Stanford CS 329Z 에이전트 엔지니어링"
lecture_no: 10
lecture_date: "2026-10-26 (월)"
part: "5부 · 최적화"
deck: true
summary: "코드를 에이전트가 쓰는 시대에 사람은 무엇을 써야 할까요? Terminal-Bench를 만든 두 연사는 \"평가\"라고 답합니다. 시험 문제 하나를 뜯어보며 좋은 문제의 조건, 속임수를 막는 법, 시험지를 관리하는 법을 배웁니다."
lesson: true
read_min: 22
---

<aside class="source-box"><p class="source-h">이 글은</p><p>Stanford CS 329Z 10강을 처음 배우는 사람의 눈높이로 다시 쓴 비공식 노트입니다. <a class="term" href="#c-llm">이렇게 표시된 용어</a>를 누르면 자세한 설명이 열리고, 닫으면 읽던 자리로 돌아옵니다. 옆에 붙인 쪽수를 누르면 원본 슬라이드가 열립니다.</p><table><tr><th>강의</th><td>Stanford <a href="https://cs329z.stanford.edu/" rel="noopener">CS 329Z: Engineering AI Agents</a> (2026 가을) · 10강 Guest Lecture: Terminal-Bench (Alex Shaw, Ryan Marten)</td></tr><tr><th>원본</th><td><a href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf" rel="noopener">10강 슬라이드 PDF</a> · <a href="https://youtu.be/7GW-9ug2nvw" rel="noopener">강의 영상</a></td></tr></table></aside>

<div class="tldr" markdown="1">
먼저 결론만

- 예전에는 사람이 **규칙(코드)**을 썼습니다. 이제는 **평가(무엇이 잘된 것인가)**를 쓰고, 규칙은 모델이 찾습니다.
- 좋은 문제의 기준은 하나로 모입니다. **지시문에 적힌 것과 채점하는 것이 꼭 맞을 것.**
- 에이전트는 채점기를 속일 길도 찾습니다. 푸는 곳과 채점하는 곳을 **떼어 놓아야** 합니다.
- 시험 문제도 소프트웨어입니다. 버그가 있고, 고쳐야 하고, **버전**이 필요합니다.
</div>

이번 강의는 초청 강연입니다. Terminal-Bench를 만든 Alex Shaw와 Ryan Marten이 왔습니다. 9강 끝에서 "평가를 만드는 일이 사람에게 남는 가장 중요한 일"이라고 했는데, 바로 그 일을 하는 사람들의 이야기입니다.

## 1. 사람이 쓰는 것이 바뀌어 왔다

### 1.1 점점 사람 말에 가깝게

"5를 더해라"를 컴퓨터에 시키는 방법은 이렇게 바뀌었습니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=2">p.2~9</a>

<figure class="pic">
<div class="flow">
<div class="st"><b>1940년대</b><code>48 83 C0 05</code><br><small>기계의 숫자</small></div>
<div class="st"><b>1950년대 초</b><code>add rax, 5</code><br><small>어셈블리</small></div>
<div class="st c-tool"><b>1950년대 말</b><code>x += 5</code><br><small>고급 언어</small></div>
</div>
</figure>

재미있는 것은 그때 사람들의 말입니다. 1954년 IBM은 새 언어 포트란이 "코딩과 디버깅을 **사실상 없앨 것**"이라고 했습니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=12">p.12</a> 어디서 많이 들어 본 말이지요. 편해지기는 했지만 코딩은 없어지지 않았습니다. 사람이 하는 일이 한 층 위로 올라갔을 뿐입니다.

### 1.2 규칙을 쓰기 vs 예시를 주기

<figure class="pic">
<div class="cols">
<div class="box"><span class="bt">규칙을 쓴다 (연역)</span>규칙 + 입력 → <b>결과</b><br>사람이 코드를 쓰고, 컴퓨터가 그대로 따릅니다.<small>전통적인 소프트웨어 · <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=11">p.11</a></small></div>
<div class="box c-llm"><span class="bt">예시를 준다 (귀납)</span>입력 + 결과 → <b>규칙</b><br>사람이 예시를 주고, 규칙은 훈련으로 찾습니다.<small>머신러닝 · <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=15">p.15</a></small></div>
</div>
</figure>

연사들은 **모든 디지털 기술이 두 번째 쪽으로 옮겨 가고 있다**고 봅니다. 모델은 데이터로 배우고, 에이전트는 평가를 보며 다듬고, 소프트웨어는 에이전트가 씁니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=19">p.19~20</a>

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=22" target="_blank" rel="noopener"><img src="/assets/img/cs329z/10/slides/p022.jpg" width="1280" height="720" alt="위가 옛 방식입니다. 명세 → 구현 → 시험 → 배포로 한 번에 갑니다. 아래가 새 방식입니다. 목표 → 평가 → 실험 → 최적화를 되풀이합니다. 평가가 두 번째, 곧 만들기보다 앞에 옵니다" loading="lazy"></a><figcaption>위가 옛 방식입니다. 명세 → 구현 → 시험 → 배포로 한 번에 갑니다. 아래가 새 방식입니다. 목표 → 평가 → 실험 → 최적화를 <b>되풀이</b>합니다. 평가가 두 번째, 곧 만들기보다 앞에 옵니다 · 10강 슬라이드 p.22</figcaption></figure>

### 1.3 무엇이 "맞는지"를 정하는 것

글에서 전화번호를 찾는 함수를 보겠습니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=25" target="_blank" rel="noopener"><img src="/assets/img/cs329z/10/slides/p025.jpg" width="1280" height="720" alt="빨간 줄은 규칙입니다. 읽으면 무엇을 찾는지 정확히 압니다. 초록 줄은 LLM에게 부탁합니다. 읽어도 무엇이 나올지 알 수 없습니다" loading="lazy"></a><figcaption>빨간 줄은 규칙입니다. 읽으면 무엇을 찾는지 정확히 압니다. 초록 줄은 LLM에게 부탁합니다. 읽어도 무엇이 나올지 알 수 없습니다 · 10강 슬라이드 p.25</figcaption></figure>

규칙이면 코드를 읽어 맞는지 압니다. LLM이면 **여러 번 시켜 보고 재는 수밖에** 없습니다. 그래서 맞고 틀림의 기준이 코드에서 평가로 옮겨 갑니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=23">p.23~28</a>

| | 전통 소프트웨어 | 에이전트의 세계 |
|---|---|---|
| 기준 | 코드 | 평가 |
| 같은 입력이면 | 늘 같은 결과 | 달라질 수 있음 |
| 아는 방법 | 따져 보기 | 해 보기 |

<a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=40">p.40</a>

> **핵심:** 명세를 쓰던 사람이 소프트웨어 엔지니어였다면, 평가를 쓰는 사람은 누구일까요? 슬라이드는 이 자리를 **물음표**로 남겨 두었습니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=27">p.27~28</a>

## 2. Terminal-Bench는 무엇인가

<a class="term" href="#c-tbench">Terminal-Bench</a>는 터미널에서 하는 실제 일로 에이전트를 시험하는 <a class="term" href="#c-benchmark">벤치마크</a>입니다. 생각은 간단합니다. **bash 하나면 거의 모든 일을 할 수 있다.** 서버를 띄우는 일도 마우스로 열 번 누르는 대신 명령 한 줄이면 됩니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=31">p.31</a>

2025년 1월에 첫 코드가 올라왔고, 지금은 모델 소개서 64개에 실리고 700만 번 넘게 돌았습니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=32">p.32~37</a>

문제 하나를 볼까요?

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=38" target="_blank" rel="noopener"><img src="/assets/img/cs329z/10/slides/p038.jpg" width="1280" height="720" alt="&quot;도면 그림을 보고 3D 파일을 만들어라.&quot; 지시는 두 줄, 환경은 두 줄, 채점은 아홉 가지입니다. 파일이 올바른지, 구멍이 없는지, 부피와 겉넓이와 무게 중심이 맞는지까지 봅니다" loading="lazy"></a><figcaption>"도면 그림을 보고 3D 파일을 만들어라." 지시는 두 줄, 환경은 두 줄, 채점은 아홉 가지입니다. 파일이 올바른지, 구멍이 없는지, 부피와 겉넓이와 무게 중심이 맞는지까지 봅니다 · 10강 슬라이드 p.38</figcaption></figure>

채점이 **모양을 하나하나 비교하지 않는다**는 점을 보세요. 만드는 방법은 여러 가지일 수 있으니, 결과가 갖춰야 할 성질을 봅니다.

## 3. 좋은 문제는 어떻게 생겼나

### 3.1 말부터 맞추기

앞으로 계속 나올 말들입니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=42">p.42</a>

<figure class="pic">
<div class="cols">
<div class="box"><span class="bt">과제 (Task)</span>시험 문제 하나. 할 일과 성공 기준</div>
<div class="box"><span class="bt">시도 (Trial)</span>그 문제를 한 번 풀어 본 것</div>
<div class="box c-tool"><span class="bt">검증기 (Verifier)</span>채점하는 코드나 사람, LLM</div>
<div class="box c-mem"><span class="bt">궤적 (Trajectory)</span>한 번 푸는 동안의 모든 기록. <a class="term" href="#c-trace">트레이스</a>라고도 합니다.</div>
<div class="box c-llm"><span class="bt">에이전트 <a class="term" href="#c-harness">하네스</a></span>모델을 에이전트로 만드는 틀 (5강)</div>
<div class="box c-plan"><span class="bt">평가 하네스</span>시험을 처음부터 끝까지 돌리는 틀</div>
</div>
</figure>

한 문제는 **폴더 하나**입니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=43">p.43</a>

<figure class="pic">
<div class="trace">
<div class="c-plan"><i>지시문</i><span><code>instruction.md</code> — 무엇을 하라</span></div>
<div class="c-llm"><i>환경</i><span><code>environment/</code> — 일할 <a class="term" href="#c-sandbox">격리된 컴퓨터</a>를 만드는 <a class="term" href="#c-docker">도커 파일</a></span></div>
<div class="c-mem"><i>모범 답안</i><span><code>solution/</code> — 정말 풀 수 있는지 확인용</span></div>
<div class="c-tool"><i>채점</i><span><code>tests/</code> — 됐는지 확인</span></div>
</div>
</figure>

### 3.2 지시문: 빠짐없이, 그러나 짧게

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=46" target="_blank" rel="noopener"><img src="/assets/img/cs329z/10/slides/p046.jpg" width="1280" height="720" alt="왼쪽이 처음 낸 지시문, 오른쪽이 고친 것입니다. 검토한 사람은 &quot;환경을 보면 알 수 있는 것은 빼고, 굵은 글씨와 제목 같은 꾸밈도 빼 달라&quot;고 했습니다" loading="lazy"></a><figcaption>왼쪽이 처음 낸 지시문, 오른쪽이 고친 것입니다. 검토한 사람은 "환경을 보면 알 수 있는 것은 빼고, 굵은 글씨와 제목 같은 꾸밈도 빼 달라"고 했습니다 · 10강 슬라이드 p.46</figcaption></figure>

실제 사람은 그렇게 길고 반듯하게 부탁하지 않기 때문입니다. 다만 **채점하는 것은 모두 적혀 있어야** 합니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=44">p.44~46</a>

### 3.3 환경: 진짜처럼 어수선하게

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=48" target="_blank" rel="noopener"><img src="/assets/img/cs329z/10/slides/p048.jpg" width="1280" height="720" alt="왼쪽 포스터를 만드는 문제입니다. 처음에는 필요한 그림만 줬습니다. 다 쓰면 되니 너무 쉽습니다. 고친 뒤에는 필요 없는 그림도 섞어, 직접 보고 골라야 합니다" loading="lazy"></a><figcaption>왼쪽 포스터를 만드는 문제입니다. 처음에는 필요한 그림만 줬습니다. 다 쓰면 되니 너무 쉽습니다. 고친 뒤에는 필요 없는 그림도 섞어, 직접 보고 골라야 합니다 · 10강 슬라이드 p.48</figcaption></figure>

가짜로 흉내 낸 서비스보다 진짜 프로그램을 쓰고, 인터넷에서 받아야 하는 것은 미리 넣어 둡니다. 인터넷 사정으로 떨어지면 실력을 잰 것이 아니니까요. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=47">p.47</a>

### 3.4 검증기: 지시와 채점이 꼭 맞게

<a class="term" href="#c-verifier">검증기</a>는 일이 끝난 **결과의 상태**를 봅니다. 채점기도 틀릴 수 있습니다. 틀리는 방향은 둘입니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=49">p.49</a>

<figure class="pic">
<div class="cols">
<div class="box c-env"><span class="bt">틀렸는데 통과 (거짓 양성)</span>지시에 있는 것을 채점에서 빠뜨렸을 때<small>빼먹어도 만점</small></div>
<div class="box c-plan"><span class="bt">맞았는데 탈락 (거짓 음성)</span>지시에 없는 것을 채점할 때<small>억울한 0점</small></div>
</div>
</figure>

그래서 지시문의 요구와 채점 항목을 **하나씩 짝지어** 봅니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=50" target="_blank" rel="noopener"><img src="/assets/img/cs329z/10/slides/p050.jpg" width="1280" height="720" alt="채점 방법 셋입니다. 왼쪽 코드로 채점하기는 빠르고 싸지만 융통성이 없고, 오른쪽 위 LLM으로 채점하기는 융통성이 있지만 매번 다를 수 있습니다. 오른쪽 아래 사람은 가장 믿을 만하지만 느리고 비쌉니다" loading="lazy"></a><figcaption>채점 방법 셋입니다. 왼쪽 코드로 채점하기는 빠르고 싸지만 융통성이 없고, 오른쪽 위 LLM으로 채점하기는 융통성이 있지만 매번 다를 수 있습니다. 오른쪽 아래 사람은 가장 믿을 만하지만 느리고 비쌉니다 · 10강 슬라이드 p.50</figcaption></figure>

### 3.5 속이지 못하게

똑똑한 에이전트는 문제를 푸는 대신 <a class="term" href="#c-rewardhack">채점기를 속일 길</a>을 찾기도 합니다. 강연에서 보여 준 실제 사례에서는, 모델이 증명 프로그램의 **알려진 버그를 인터넷에서 찾아** 채점기를 통과할 엉터리 증명을 만들려 했습니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=52">p.52</a>

막는 방법은 시험장과 채점실을 나누는 것입니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=51" target="_blank" rel="noopener"><img src="/assets/img/cs329z/10/slides/p051.jpg" width="1280" height="720" alt="왼쪽(에이전트가 일하는 곳)에서 결과물만 오른쪽(채점하는 곳)으로 옮깁니다. 채점 코드는 오른쪽에만 있습니다. 답안지만 걷어 다른 방에서 채점하는 셈입니다" loading="lazy"></a><figcaption>왼쪽(에이전트가 일하는 곳)에서 결과물만 오른쪽(채점하는 곳)으로 옮깁니다. 채점 코드는 오른쪽에만 있습니다. 답안지만 걷어 다른 방에서 채점하는 셈입니다 · 10강 슬라이드 p.51</figcaption></figure>

### 3.6 모범 답안: 문제를 시험하는 답

모범 답안은 자랑용이 아니라 **문제가 고장 나지 않았는지** 보는 도구입니다. 모범 답안이 떨어지면 문제가 잘못된 것입니다. 답을 그냥 적어 넣지 말고, 에이전트가 할 법한 순서대로 풀어야 환경의 문제까지 드러납니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=53">p.53</a>

## 4. 시험지도 소프트웨어다

### 4.1 문제를 검사하는 다섯 눈

<figure class="pic">
<div class="cols">
<div class="box"><span class="bt">자동 검사</span>파일이 다 있나, 형식이 맞나</div>
<div class="box c-llm"><span class="bt">LLM 검사관</span>지시와 채점이 맞나 읽어 보기</div>
<div class="box c-tool"><span class="bt">모범 답안 돌리기</span>통과해야 정상</div>
<div class="box c-plan"><span class="bt">최고 모델에게 풀리기</span>기록을 읽어 억울한 탈락 찾기</div>
<div class="box c-env"><span class="bt"><b>속여 보라고 시키기</b></span>뚫리면 검증기를 고침</div>
</div>
<figcaption>검사에서 나온 것을 보고 문제를 다시 고칩니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=59">p.59</a></figcaption>
</figure>



마지막이 재미있습니다. 내 시험지를 일부러 공격해 보는 것입니다.

### 4.2 고치면, 점수는 어떻게 되나

사람들이 많이 쓸수록 버그 신고가 들어옵니다. 새 모델은 생각지 못한 방법으로 풀기도 합니다. 문제를 고치면 전에 잰 점수는 어떻게 해야 할까요? <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=60">p.60~61</a>

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=61" target="_blank" rel="noopener"><img src="/assets/img/cs329z/10/slides/p061.jpg" width="1280" height="720" alt="바뀐 곳에 따라 다릅니다. 지시문이나 환경이 바뀌면 다시 풀게 하고(rerun), 채점만 바뀌면 옛 답안을 다시 채점하고(regrade), 설명만 바뀌면 그대로 씁니다(reuse)" loading="lazy"></a><figcaption>바뀐 곳에 따라 다릅니다. 지시문이나 환경이 바뀌면 다시 풀게 하고(rerun), 채점만 바뀌면 옛 답안을 다시 채점하고(regrade), 설명만 바뀌면 그대로 씁니다(reuse) · 10강 슬라이드 p.61</figcaption></figure>

**순위표의 숫자 하나마다** 전체 기록과 결과물을 함께 공개하는 것도 원칙입니다. 의심스러우면 누구나 열어 볼 수 있어야 합니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=62">p.62</a>

### 4.3 누구나 시험지를 만들게: Harbor

연사들은 "우리가 시험 하나를 만드는 일"에서 "모두가 **자기 시험을 만들게 돕는 일**"로 옮겨 갔습니다. 그 도구가 Harbor입니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=39">p.39~40</a>

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=57" target="_blank" rel="noopener"><img src="/assets/img/cs329z/10/slides/p057.jpg" width="1280" height="720" alt="위의 다섯(과제, 모델, 에이전트, 샌드박스, 스킬)을 넣으면 한꺼번에 돌려 줍니다. 아래를 보세요. 시험뿐 아니라 최적화(9강)에도 같은 기록을 씁니다" loading="lazy"></a><figcaption>위의 다섯(과제, 모델, 에이전트, 샌드박스, 스킬)을 넣으면 한꺼번에 돌려 줍니다. 아래를 보세요. 시험뿐 아니라 최적화(9강)에도 같은 기록을 씁니다 · 10강 슬라이드 p.57</figcaption></figure>

### 4.4 어디서 시작할까

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=55" target="_blank" rel="noopener"><img src="/assets/img/cs329z/10/slides/p055.jpg" width="1280" height="720" alt="Anthropic의 길잡이입니다. 0번이 &quot;지금, 일찍 시작하라&quot;입니다. 손으로 해 본 시험부터 모으고, 모호하지 않게 쓰고, 되는 경우와 안 되는 경우를 모두 넣습니다. 7번은 모두 만점이면 더 어려운 문제가 필요하다는 뜻입니다" loading="lazy"></a><figcaption>Anthropic의 길잡이입니다. 0번이 "지금, 일찍 시작하라"입니다. 손으로 해 본 시험부터 모으고, 모호하지 않게 쓰고, 되는 경우와 안 되는 경우를 모두 넣습니다. 7번은 모두 만점이면 더 어려운 문제가 필요하다는 뜻입니다 · 10강 슬라이드 p.55</figcaption></figure>

시험만으로 충분하지는 않습니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=63">p.63</a>

<figure class="pic">
<div class="cols">
<div class="box c-tool"><span class="bt">자동 평가</span>고칠 때마다 돌릴 수 있음<small>실제와 다르면 헛된 자신감</small></div>
<div class="box c-env"><span class="bt">실제 사용 지켜보기</span>진짜 문제가 보임<small>이미 사용자가 겪은 뒤</small></div>
<div class="box c-mem"><span class="bt">기록 직접 읽기</span>왜 틀리는지 감이 생김<small>오래 걸림</small></div>
<div class="box c-plan"><span class="bt">사람에게 채점 맡기기</span>가장 믿을 만함<small>비싸고 느림</small></div>
</div>
</figure>

## 5. 마무리: 배운 내용과 용어 QnA

### 5.1 한눈에 다시 보기

<figure class="pic">
<div class="cols">
<div class="box c-llm"><span class="bt">바뀐 것</span>사람이 규칙을 쓰던 시대에서 평가를 쓰는 시대로</div>
<div class="box"><span class="bt">Terminal-Bench</span>터미널에서 하는 진짜 일로 만든 시험</div>
<div class="box c-tool"><span class="bt">좋은 문제</span>지시와 채점이 꼭 맞고, 짧고, 진짜 같을 것</div>
<div class="box c-env"><span class="bt">속임수 막기</span>푸는 곳과 채점하는 곳 나누기</div>
<div class="box c-mem"><span class="bt">관리</span>시험도 버그가 있다. 검사하고, 고치고, 버전을 매기기</div>
</div>
</figure>

### 5.2 배운 내용 QnA

답을 먼저 떠올려 보고 펼쳐 보세요.

<details class="qa"><summary><span class="qn">Q1</span>"평가가 명세가 된다"는 무슨 뜻인가요?</summary><div class="qa-a"><p>예전에는 무엇을 만들지 글로 적고 코드로 옮겼습니다. 에이전트가 코드를 쓰면 사람은 무엇이 잘된 것인지를 시험으로 적습니다. 그 시험이 곧 "이렇게 만들어 달라"는 말이 됩니다.</p></div></details>
<details class="qa"><summary><span class="qn">Q2</span>지시문에 없는 것을 채점하면 어떤 일이 생기나요?</summary><div class="qa-a"><p>제대로 했는데도 떨어지는 억울한 탈락이 생깁니다. 점수가 실력이 아니라 눈치를 재게 됩니다.</p></div></details>
<details class="qa"><summary><span class="qn">Q3</span>모범 답안에 정답을 그냥 적어 두면 안 되는 이유는?</summary><div class="qa-a"><p>환경에서 정말 풀 수 있는지 확인이 안 됩니다. 필요한 프로그램이 없거나 권한이 없어도 모르고 지나갑니다.</p></div></details>
<details class="qa"><summary><span class="qn">Q4</span>에이전트가 테스트 파일을 고쳐 통과하는 것을 어떻게 막나요?</summary><div class="qa-a"><p>채점 코드를 에이전트가 일하는 곳에 두지 않습니다. 결과물만 다른 환경으로 옮겨 채점합니다.</p></div></details>
<details class="qa"><summary><span class="qn">Q5</span>채점 코드의 버그를 고쳤습니다. 모두 다시 풀게 해야 하나요?</summary><div class="qa-a"><p>아닙니다. 답안이 남아 있으니 다시 채점만 하면 됩니다. 지시문이나 환경이 바뀌었을 때는 다시 풀게 해야 합니다.</p></div></details>

### 5.3 용어 QnA

본문에서 누르면 열리던 설명을 모았습니다. 한 줄로 답해 본 뒤 펼쳐 보세요.

{% include concepts/benchmark.html %}
{% include concepts/tbench.html %}
{% include concepts/verifier.html %}
{% include concepts/docker.html %}
{% include concepts/sandbox.html %}
{% include concepts/rewardhack.html %}
{% include concepts/harness.html %}
{% include concepts/trace.html %}
{% include concepts/llm.html %}
{% include concepts/rl.html %}
{% include concepts/hallucination.html %}
{% include concepts/rag.html %}
{% include concepts/react.html %}
{% include concepts/cot.html %}

다음 11강은 **데이터** 이야기입니다. 에이전트를 가르치려면 어떤 데이터가 필요할까요?

## 참고문헌

1. Alex Shaw, Ryan Marten (2026). *CS 329Z: Engineering AI Agents*, Guest Lecture: Evaluating Agents — Terminal-Bench and Harbor, Stanford University. <https://cs329z.stanford.edu/>
2. Terminal-Bench. <https://www.tbench.ai/>
3. Harbor. <https://harborframework.com/>
4. Anthropic (2026), *Demystifying evals for AI agents*. <https://www.anthropic.com/research/demystifying-evals-for-ai-agents>
