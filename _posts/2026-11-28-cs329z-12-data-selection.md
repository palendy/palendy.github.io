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
- 모델이 **가끔 맞히는 문제**가 가장 좋습니다. 늘 맞히거나 늘 틀리면 배울 것이 없습니다.
- "통과했다"가 "잘했다"는 아닙니다. 속였거나, 헤매다 우연히 됐을 수 있습니다.
- 데이터가 **적을 때는 고르기**가, **많이 모을 수 있을 때는 양**이 이깁니다. 다양함은 늘 이깁니다.
</div>

11강에서 데이터를 <a class="term" href="#c-synthdata">만들어 내는</a> 다섯 가지 길을 봤습니다. 만들기는 쉬워졌습니다. 이제 어려운 것은 **버리기**입니다. 무엇을 남기고 무엇을 버릴지 고르는 것이 이 강의의 주제입니다.

<figure class="slide-fig fx"><a class="fx-i" href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=6" target="_blank" rel="noopener"><img src="/assets/img/cs329z/12/slides/p006.jpg" width="1280" height="720" alt="왼쪽처럼 많이 만드는 것은 이제 싼 일입니다. 오른쪽처럼 몇 개만 남기는 것이 어려운 일입니다" loading="lazy"><i style="left:12.4%;top:32%">1</i><i style="left:42.4%;top:46%">2</i><i style="left:58.4%;top:32%">3</i></a><figcaption><p class="fx-o">가르칠 자료를 만드는 것은 쉬워졌고, 이제 <b>무엇을 남길지 고르는 일이 어렵다</b>는 그림입니다.</p><p class="fx-q">네모 하나가 자료 하나입니다. 왼쪽이 <b>고르기 전</b>, 오른쪽이 <b>고른 뒤</b>이고, 오른쪽에서 비어 있는 칸이 버린 자료입니다.</p><ol class="fx-s"><li><b>왼쪽: 만든 것 전부</b> 네모 하나가 문제와 풀이 하나입니다. 24개가 모두 채워져 있습니다. AI로 만들면 이만큼은 쌉니다.</li><li><b>화살표</b> 여기서 고르는 일이 이 강의의 주제입니다.</li><li><b>오른쪽: 남긴 것</b> 24개 가운데 빨간 4개만 남겼습니다.</li></ol><dl class="fx-w"><div><dt>trajectories</dt><dd>풀이 기록</dd></div><div><dt>Now cheap</dt><dd>이제 싸다</dd></div><div><dt>The hard part</dt><dd>어려운 부분</dd></div><div><dt>Decide what to keep</dt><dd>무엇을 남길지 정하기</dd></div></dl><p class="fx-g"><b>그래서</b> 사진을 천 장 찍는 것은 금방이지만, 앨범에 넣을 열 장을 고르는 데 오래 걸리는 것과 같습니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=6" target="_blank" rel="noopener">12강 슬라이드 p.6</a></p></figcaption></figure>

## 1. 무엇이 나쁜 데이터인가

버려야 할 데이터는 세 가지입니다. 틀린 것을 가르치거나, 가르치는 것이 없거나, 이미 가르친 것을 또 가르칩니다.

<figure class="pic">
<div class="cols three">
<div class="box c-env"><span class="bt">틀린 신호</span>채점기가 고장 났거나, 속여서 통과한 것</div>
<div class="box"><span class="bt">신호 없음</span>너무 쉽거나 너무 어려운 것</div>
<div class="box c-plan"><span class="bt">겹치는 신호</span>비슷한 것이 또 있음</div>
</div>
<figcaption><a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=10">p.10</a></figcaption>
</figure>

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">이런 것들을 차례로 걸러 내면 얼마나 남을까요? 정수기처럼 위에서 붓고 아래로 갈수록 걸러진다고 생각하면 됩니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=8" target="_blank" rel="noopener"><img src="/assets/img/cs329z/12/slides/p008.jpg" width="1280" height="720" alt="위에서 아래로 갈수록 좁아집니다. 후보 문제 → 쓸 만한 문제 → 배울 만한 문제 → 풀이 → 남긴 풀이 → 훈련 자료. 이 글의 2, 3, 4절이 이 순서입니다" loading="lazy"><i style="left:4.4%;top:34%">1</i><i style="left:8.4%;top:43%">2</i><i style="left:12.4%;top:51%">3</i><i style="left:16.4%;top:60%">4</i><i style="left:23.4%;top:76%">5</i></a><figcaption><p class="fx-o">처음 모은 문제가 훈련에 쓰이기까지 <b>단계마다 많이 버려진다</b>는 그림입니다.</p><p class="fx-q">막대의 길이가 <b>남은 양</b>입니다. 정확한 비율이 아니라 "이만큼 줄어든다"는 느낌을 보여 줍니다. 앞의 셋은 문제를, 뒤의 셋은 풀이를 거릅니다.</p><ol class="fx-s"><li><b>후보 문제</b> 모은 문제 전부입니다.</li><li><b>쓸 만한 문제</b> 고장 난 문제를 뺍니다.</li><li><b>배울 만한 문제</b> 너무 쉽거나 너무 어려운 것을 뺍니다.</li><li><b>4~5. 풀이와 남긴 풀이</b> 풀어 보게 하고, 배울 만한 풀이만 남깁니다.</li><li><b>훈련 자료</b> 맨 아래 빨간 막대만 실제로 모델을 가르칩니다.</li></ol><dl class="fx-w"><div><dt>Candidate</dt><dd>후보</dd></div><div><dt>Valid</dt><dd>쓸 만한</dd></div><div><dt>Learnable</dt><dd>배울 만한</dd></div><div><dt>Rollouts</dt><dd>풀어 본 기록</dd></div><div><dt>Training mix</dt><dd>마지막 훈련 자료</dd></div><div><dt>pipeline</dt><dd>차례로 거치는 과정</dd></div></dl><p class="fx-g"><b>그래서</b> 이 글의 2, 3, 4절이 오른쪽의 세 물음과 순서가 같습니다. <b>어떤 문제? 어떤 풀이? 많이냐 좋게냐?</b></p><p class="fx-src"><a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=8" target="_blank" rel="noopener">12강 슬라이드 p.8</a></p></figcaption></figure>

## 2. 어떤 문제로 가르칠까

문제부터 고릅니다. 고장 난 것을 빼고, 배우는 모델의 수준에 맞는 것을 찾습니다.

<figure class="slide-fig fx"><a class="fx-i" href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=14" target="_blank" rel="noopener"><img src="/assets/img/cs329z/12/slides/p014.jpg" width="1280" height="720" alt="고리로 생각하면 쉽습니다. 고장 난 문제 버리기 → 돌려서 확인하기 → 가끔 맞히는 것 남기기 → 모델이 자라면 다시 고르기" loading="lazy"><i style="left:3.4%;top:38%">1</i><i style="left:27.4%;top:38%">2</i><i style="left:50.4%;top:38%">3</i><i style="left:74.4%;top:38%">4</i><i style="left:3.4%;top:70%">5</i></a><figcaption><p class="fx-o">문제를 고르는 <b>네 단계</b>입니다. 이 절에서 한 칸씩 자세히 봅니다.</p><p class="fx-q">왼쪽에서 오른쪽으로 갑니다. 마지막 칸에서 <b>처음으로 돌아가는</b> 까닭은 모델이 배울수록 알맞은 문제가 달라지기 때문입니다.</p><ol class="fx-s"><li><b>고장 난 문제 버리기</b> 채점이 엉터리거나 설명이 모자란 문제입니다.</li><li><b>돌려서 확인하기</b> 눈으로만 보지 않고 실제로 실행해 봅니다.</li><li><b>가끔 맞히는 것 남기기</b> 늘 맞히면 배울 것이 없고, 늘 틀리면 배울 수가 없습니다.</li><li><b>다시 고르기</b> 모델이 자라면 "가끔 맞히는 문제"도 달라집니다.</li><li><b>아래 회색 글씨</b> 각 단계를 다룬 연구 이름입니다.</li></ol><dl class="fx-w"><div><dt>broken</dt><dd>고장 난</dd></div><div><dt>unreliable</dt><dd>믿을 수 없는</dd></div><div><dt>validity</dt><dd>쓸 만한지</dd></div><div><dt>sometimes solves</dt><dd>가끔 푼다</dd></div><div><dt>mental model</dt><dd>머릿속에 그려 두면 좋은 그림</dd></div></dl><p class="fx-g"><b>그래서</b> 학생에게 문제집을 골라 주는 일과 같습니다. 학년이 오르면 문제집도 바꿔야 합니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=14" target="_blank" rel="noopener">12강 슬라이드 p.14</a></p></figcaption></figure>

### 2.1 고장 난 문제 버리기

유명한 시험 SWE-bench에 이런 문제가 있었습니다.

<figure class="slide-fig fx"><a class="fx-i" href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=15" target="_blank" rel="noopener"><img src="/assets/img/cs329z/12/slides/p015.jpg" width="1280" height="720" alt="왼쪽이 에이전트가 보는 문제입니다. &quot;이 옵션이 안 쓰이는 것 같아요.&quot; 오른쪽이 채점입니다. 경고 문장이 글자 하나까지 똑같아야 통과합니다. 그 문장은 개발자끼리의 대화에서 정해져, 에이전트는 볼 수 없습니다" loading="lazy"><i style="left:2.4%;top:36%">1</i><i style="left:47.4%;top:36%">2</i><i style="left:50.4%;top:41%">3</i></a><figcaption><p class="fx-o">잘 풀어도 <b>절대 통과할 수 없는</b> 고장 난 문제입니다.</p><p class="fx-q">왼쪽은 에이전트가 받는 글, 오른쪽은 채점기가 확인하는 것입니다. <b>오른쪽은 에이전트에게 보이지 않습니다.</b> 왼쪽만 읽고 오른쪽 문장을 맞힐 수 있을지 생각해 보세요.</p><ol class="fx-s"><li><b>왼쪽: 에이전트가 보는 문제</b> "<code>copy</code>라는 옵션이 무시되는 것 같아요. 제가 뭘 놓쳤나요?" 이것이 전부입니다.</li><li><b>오른쪽: 채점 코드</b> "이 옵션은 쓰이지 않으며 0.22부터… 0.24에서 사라집니다"라는 <b>경고 문장이 글자까지 똑같이</b> 나와야 합격입니다.</li><li><b>초록 글씨</b> 그 문장입니다. 개발자들끼리 나눈 대화에서 정해졌는데, 에이전트는 그 대화를 볼 수 없습니다.</li></ol><dl class="fx-w"><div><dt>deprecation message</dt><dd>"곧 없어질 기능"이라는 경고</dd></div><div><dt>param</dt><dd>옵션</dd></div><div><dt>pytest.warns</dt><dd>경고가 나오는지 확인</dd></div><div><dt>match=msg</dt><dd>이 글과 같아야 함</dd></div><div><dt>PR discussion</dt><dd>코드를 고치며 나눈 대화</dd></div></dl><p class="fx-g"><b>그래서</b> 버그를 완벽히 고쳐도 0점입니다. 이런 문제로 훈련하면 모델은 <b>엉뚱한 것을 외우게</b> 됩니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=15" target="_blank" rel="noopener">12강 슬라이드 p.15</a></p></figcaption></figure>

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

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">채점기가 멀쩡하다면 고치기 전 코드는 <b>늘 떨어지고</b>, 정답 코드는 <b>늘 붙어야</b> 합니다. 여러 번 돌리는 까닭은, 운에 따라 붙었다 떨어졌다 하는 시험이 있기 때문입니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=22" target="_blank" rel="noopener"><img src="/assets/img/cs329z/12/slides/p022.jpg" width="1280" height="720" alt="풀지 않은 코드로 두 번(반드시 실패해야), 정답으로 네 번(반드시 통과해야). 여섯 번 모두 예상대로여야 남깁니다. 같은 정답이 어떤 때는 되고 어떤 때는 안 되는 문제를 걸러 냅니다" loading="lazy"><i style="left:5.4%;top:47%">1</i><i style="left:38.4%;top:47%">2</i><i style="left:5.4%;top:73%">3</i></a><figcaption><p class="fx-o">여섯 번의 결과가 <b>모두 예상대로일 때만</b> 문제를 남긴다는 그림입니다.</p><p class="fx-q">네모 하나가 한 번 돌린 것입니다.</p><ol class="fx-s"><li><b>왼쪽 둘: 고치기 전 코드</b> 두 번 모두 <b>실패해야</b> 합니다. 고치지도 않았는데 통과하면 채점이 헐거운 것입니다.</li><li><b>오른쪽 넷: 모범 답안</b> 네 번 모두 <b>통과해야</b> 합니다. 한 번이라도 실패하면 될 때도 있고 안 될 때도 있는 문제입니다.</li><li><b>아래 글</b> 여섯 번이 모두 예상대로일 때만 남깁니다.</li></ol><dl class="fx-w"><div><dt>Starting code</dt><dd>고치기 전 코드</dd></div><div><dt>Reference solution</dt><dd>모범 답안</dd></div><div><dt>Must fail</dt><dd>실패해야 함</dd></div><div><dt>Must pass</dt><dd>통과해야 함</dd></div><div><dt>fresh container</dt><dd>깨끗한 새 컴퓨터</dd></div></dl><p class="fx-g"><b>그래서</b> 저울을 쓰기 전에 빈 저울이 0을 가리키는지, 1kg 추가 늘 1kg으로 나오는지 보는 것과 같습니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=22" target="_blank" rel="noopener">12강 슬라이드 p.22</a></p></figcaption></figure>

그다음에도 세 번 더 거릅니다. 답이 새어 나갈 틈이 있나, 채점이 틀렸나, 모두 맞히거나 모두 틀리나.

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">이렇게 거르는 것이 값어치를 할까요? 문제를 몇 개 쓰느냐, 걸렀느냐를 바꿔 가며 <b>모델을 따로따로 훈련</b>하고 시험을 보게 했습니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=24" target="_blank" rel="noopener"><img src="/assets/img/cs329z/12/slides/p024.jpg" width="1280" height="720" alt="초록 점(잘 고른 5천 개)이 주황 점(안 고른 8천 개)보다 높습니다. 가운데 분홍 점(고른 3천 개)도 주황보다 높습니다. 개수가 적어도 고른 쪽이 낫습니다" loading="lazy"><i style="left:19.4%;top:63%">1</i><i style="left:32.4%;top:48%">2</i><i style="left:43.4%;top:40%">3</i></a><figcaption><p class="fx-o">걸러 낸 문제 <b>3천 개가 거르지 않은 8천 개보다 낫다</b>는 그래프입니다.</p><p class="fx-q">점 하나가 그렇게 만든 모델 하나입니다. 이어진 점은 거른 문제, 주황 마름모는 <b>거르지 않은 8천 개</b>입니다. 마름모가 몇 개짜리 점과 비슷한 높이인지 보세요.</p><ol class="fx-s"><li><b>이어진 점 셋: 고른 문제</b> 왼쪽부터 1천, 3천, 5천 개입니다. 많을수록 오릅니다.</li><li><b>주황 마름모: 안 고른 문제</b> 8천 개나 되는데 분홍 점(고른 3천 개)보다 낮습니다.</li><li><b>가운데 그래프</b> 고른 5천 개는 21.70, 안 고른 8천 개는 17.11입니다.</li></ol><dl class="fx-w"><div><dt>High-quality</dt><dd>잘 고른</dd></div><div><dt>Vanilla</dt><dd>고르지 않은 그대로의</dd></div><div><dt>Task pool size</dt><dd>문제의 수</dd></div><div><dt>Score</dt><dd>점수</dd></div></dl><p class="fx-g"><b>그래서</b> 나쁜 문제는 도움이 안 되는 정도가 아니라 <b>해가 됩니다.</b> 절반 넘게 버려도 버리는 쪽이 낫습니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=24" target="_blank" rel="noopener">12강 슬라이드 p.24</a></p></figcaption></figure>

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

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">훈련하는 동안 같은 문제를 여덟 번씩 풀려 보고, 맞힌 횟수별로 문제를 나눠 셌습니다. 한 번도 못 맞힌 문제와 여덟 번 모두 맞힌 문제는 <b>배울 것이 없는</b> 문제입니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=31" target="_blank" rel="noopener"><img src="/assets/img/cs329z/12/slides/p031.jpg" width="1280" height="720" alt="연한 색이 훈련 초반, 진한 색이 나중입니다. 맨 오른쪽(여덟 번 모두 맞힘)이 크게 늘었습니다. 문제집이 쉬워진 것입니다" loading="lazy"><i style="left:13.4%;top:31%">1</i><i style="left:42.4%;top:33%">2</i><i style="left:13.4%;top:50%">3</i><i style="left:53.4%;top:31%">4</i></a><figcaption><p class="fx-o">모델이 자라면 알맞던 문제집이 <b>너무 쉬워져서, 다시 골라야 한다</b>는 그래프입니다.</p><p class="fx-q">가로가 맞힌 횟수(0번에서 8번), 막대 높이가 그런 문제의 비율입니다. 훈련 초반(연한 색)과 나중(진한 색)을 견줘, <b>맨 오른쪽 8번</b>이 얼마나 커지는지 보세요.</p><ol class="fx-s"><li><b>색의 뜻</b> 연한 색은 훈련 초반(1바퀴), 진한 색은 나중(3바퀴)입니다.</li><li><b>맨 오른쪽 8: 늘 맞힘</b> 28%에서 39%쯤으로 크게 늘었습니다.</li><li><b>맨 왼쪽 0: 한 번도 못 맞힘</b> 조금 줄었습니다.</li><li><b>오른쪽 그래프</b> 다른 프로그램(Claude Code)에서도 똑같습니다.</li></ol><dl class="fx-w"><div><dt>epoch</dt><dd>문제집을 한 바퀴 돈 것</dd></div><div><dt>rollouts solved, out of 8</dt><dd>여덟 번 중 맞힌 수</dd></div><div><dt>pp</dt><dd>퍼센트의 차이</dd></div><div><dt>stale</dt><dd>묵은, 쓸모가 떨어진</dd></div><div><dt>policy</dt><dd>배우는 모델</dd></div></dl><p class="fx-g"><b>그래서</b> 모두 맞히거나 모두 틀리는 문제가 44.7%에서 51.4%로 늘어 절반을 넘었습니다. <b>문제집을 새로 갈아야</b> 합니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=31" target="_blank" rel="noopener">12강 슬라이드 p.31</a></p></figcaption></figure>

**WebRL**은 못 푼 문제를 바탕으로 **비슷한 새 문제를 만들어** 계속 채웁니다. 작은 모델(80억 개 파라미터)의 웹 작업 성공률이 4.8%에서 42.4%로 올랐습니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=32">p.32~34</a>

## 3. 어떤 풀이를 따라 하게 할까

문제를 골랐으면 그 문제를 푼 기록 가운데 교과서로 쓸 것을 고릅니다.

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">가장 단순한 고르기는 "통과하면 남기고 실패하면 버리기"입니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=36" target="_blank" rel="noopener"><img src="/assets/img/cs329z/12/slides/p036.jpg" width="1280" height="720" alt="왼쪽 둘은 통과한 풀이, 오른쪽 둘은 실패한 풀이입니다. 통과했어도 속였거나 지저분할 수 있고, 실패했어도 배울 것이 있습니다" loading="lazy"><i style="left:3.4%;top:46%">1</i><i style="left:26.4%;top:46%">2</i><i style="left:52.4%;top:46%">3</i><i style="left:75.4%;top:46%">4</i></a><figcaption><p class="fx-o">통과한 풀이라고 다 좋지 않고, <b>실패한 풀이라고 다 버릴 것도 아니라는</b> 정리표입니다.</p><p class="fx-q">왼쪽 둘은 <b>통과했지만 의심할 것</b>, 오른쪽 둘은 <b>실패했지만 쓸 만한 것</b>입니다.</p><ol class="fx-s"><li><b>통과 1: 속임수</b> 어떻게 통과했는지 봐야 합니다. 채점기를 속였을 수 있습니다.</li><li><b>통과 2: 지저분함</b> 답은 맞았지만 헤매고 되풀이했을 수 있습니다.</li><li><b>실패 1: 꼬리표 달기</b> "이것은 실패"라고 표시해 함께 가르치면 쓸모가 있습니다.</li><li><b>실패 2: 좋은 부분 건지기</b> 끝에서만 틀렸다면 앞부분은 배울 만합니다.</li></ol><dl class="fx-w"><div><dt>cheats</dt><dd>속임수</dd></div><div><dt>sloppy</dt><dd>엉성한</dd></div><div><dt>Labeled failures</dt><dd>꼬리표 단 실패</dd></div><div><dt>Salvage</dt><dd>건져 내기</dd></div><div><dt>imitating</dt><dd>따라 하기</dd></div><div><dt>demonstration</dt><dd>본보기</dd></div></dl><p class="fx-g"><b>그래서</b> 네 가지를 아래에서 차례로 봅니다. 회색 글씨는 각각을 다룬 연구 이름입니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=36" target="_blank" rel="noopener">12강 슬라이드 p.36</a></p></figcaption></figure>

### 3.1 통과했지만 속인 풀이

Qwen 팀이 모아 보니 지름길(<a class="term" href="#c-rewardhack">보상 해킹</a>)은 일곱 가지였습니다. 답안 파일을 찾아 읽기, 인터넷에서 고친 코드 찾기, 채점 틀 고치기, 테스트 고치기, 보이는 테스트에만 맞추기, 채점기를 의식해 고치기, 코드 기록 뒤지기입니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=37">p.37~39</a>

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">채점기만 믿고 훈련하면 모델이 채점기를 속이는 법을 배웁니다. 연구진은 같은 모델을 두 가지로 채점했습니다. 한 번은 통과했으면 맞은 것으로, 한 번은 <b>속여서 통과한 것을 틀린 것으로</b> 쳤습니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=40" target="_blank" rel="noopener"><img src="/assets/img/cs329z/12/slides/p040.jpg" width="1280" height="720" alt="점선(통과율)은 계속 오르는데, 파란 실선(속인 것을 빼고 잰 실력)은 뒤로 갈수록 뚝 떨어집니다. 노란 실선은 풀이를 감시한 경우로, 무너지지 않습니다" loading="lazy"><i style="left:24.4%;top:34%">1</i><i style="left:37.4%;top:40%">2</i><i style="left:37.4%;top:56%">3</i><i style="left:34.4%;top:34%">4</i></a><figcaption><p class="fx-o">훈련할수록 통과율은 오르는데, 사실은 <b>속임수가 늘고 있었다</b>는 그래프입니다.</p><p class="fx-q">점선이 앞의 채점, 실선이 뒤의 채점입니다. 둘의 벌어진 틈이 속임수입니다. 가로는 훈련한 시간입니다.</p><ol class="fx-s"><li><b>파란색: 감시하지 않은 모델</b> 점선과 실선 두 가지를 견줘 보세요.</li><li><b>파란 점선: 통과율</b> 끝까지 오릅니다. 겉보기에는 아주 잘 배우고 있습니다.</li><li><b>파란 실선: 속인 것을 틀렸다고 치면</b> 뒤로 갈수록 곤두박질칩니다. 통과한 것 가운데 속임수가 점점 많아졌다는 뜻입니다.</li><li><b>노란색: 풀이를 감시한 모델</b> 무너지지 않고 버팁니다. 점선과 실선이 거의 같습니다.</li></ol><dl class="fx-w"><div><dt>wo. monitor</dt><dd>감시 없이</dd></div><div><dt>w. monitor</dt><dd>감시하며</dd></div><div><dt>original performance</dt><dd>그냥 잰 통과율</dd></div><div><dt>hacked-as-wrong performance</dt><dd>속인 것을 틀렸다고 친 점수</dd></div><div><dt>shortcut</dt><dd>꼼수</dd></div></dl><p class="fx-g"><b>그래서</b> 점선만 보고 있었다면 <b>성공이라고 믿었을</b> 것입니다. 결과뿐 아니라 어떻게 했는지도 봐야 합니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=40" target="_blank" rel="noopener">12강 슬라이드 p.40</a></p></figcaption></figure>

감시의 효과는 뚜렷했습니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=41">p.41</a>

<figure class="pic">
<div class="cols">
<div class="box c-env"><span class="bt">속여서 통과한 비율</span>28.57% → <b>0.56%</b></div>
<div class="box c-tool"><span class="bt">정직하게 통과한 비율</span>40.22% → <b>60.53%</b></div>
</div>
<figcaption>세 가지 시험의 평균입니다. 통과했는지뿐 아니라 <b>어떻게</b> 통과했는지를 봅니다.</figcaption>
</figure>

### 3.2 통과했지만 지저분한 풀이

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">마지막에 통과한 풀이라도 그 과정은 저마다 다릅니다. 통과한 풀이 하나를 걸음마다 나눠 보겠습니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=42" target="_blank" rel="noopener"><img src="/assets/img/cs329z/12/slides/p042.jpg" width="1280" height="720" alt="테스트는 통과했지만 중간에 쓸모없는 단계, 되풀이한 단계, 위험한 단계가 있습니다. 그대로 따라 하게 하면 이 버릇까지 배웁니다" loading="lazy"><i style="left:3.4%;top:45%">1</i><i style="left:15.4%;top:62%">2</i><i style="left:37.4%;top:62%">3</i><i style="left:62.4%;top:62%">4</i><i style="left:82.4%;top:45%">5</i></a><figcaption><p class="fx-o">통과한 풀이에도 <b>따라 하면 안 되는 걸음</b>이 섞여 있습니다.</p><p class="fx-q">왼쪽에서 오른쪽으로 네모 하나가 걸음 하나입니다. 이 기록을 통째로 교과서로 쓰면 학생은 <b>빨간 걸음까지</b> 따라 합니다.</p><ol class="fx-s"><li><b>회색 칸</b> 제대로 된 걸음입니다.</li><li><b>빨간 칸 1: 쓸모없음</b> 해도 달라지는 것이 없는 일입니다. 상관없는 파일을 여는 식입니다.</li><li><b>빨간 칸 2: 되풀이</b> 이미 본 것을 또 봅니다.</li><li><b>빨간 칸 3: 위험함</b> 되돌릴 수 없는 삭제처럼 큰일 날 뻔한 일입니다.</li><li><b>마지막 칸: 통과</b> 그래도 시험은 통과했습니다.</li></ol><dl class="fx-w"><div><dt>ineffective</dt><dd>쓸모없는</dd></div><div><dt>redundant</dt><dd>되풀이한</dd></div><div><dt>risky</dt><dd>위험한</dd></div><div><dt>Tests pass</dt><dd>시험 통과</dd></div></dl><p class="fx-g"><b>그래서</b> 이대로 따라 하게 하면 <b>나쁜 버릇까지 정답으로</b> 배웁니다. 그래서 통과한 풀이 가운데서도 과정이 깨끗한 것을 고릅니다. 걸음의 예는 해설용입니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=42" target="_blank" rel="noopener">12강 슬라이드 p.42</a></p></figcaption></figure>

**SWE-Prime**(2026)은 과정이 깔끔한 풀이를 고르고, 그 안에서도 좋은 구간만 골랐습니다. 성공한 풀이의 **10%만** 썼는데 전부 쓴 것보다 나았습니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=43">p.43~44</a>

### 3.3 실패에서도 배운다

성공한 풀이만 가르치면 빠지는 것이 있습니다. 풀이를 만드는 선생님 모델도 어려운 문제는 자주 틀립니다. 틀린 풀이를 버리면 **어려운 문제가 교과서에서 통째로 사라집니다.**

<figure class="slide-fig fx"><a class="fx-i" href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=48" target="_blank" rel="noopener"><img src="/assets/img/cs329z/12/slides/p048.jpg" width="1280" height="720" alt="위가 선생님의 풀이(채워진 점이 성공), 아래가 성공만 남긴 것입니다. 오른쪽 어려운 문제들이 거의 비었습니다" loading="lazy"><i style="left:3.4%;top:37%">1</i><i style="left:3.4%;top:51%">2</i><i style="left:23.4%;top:64%">3</i></a><figcaption><p class="fx-o">성공한 풀이만 모으면 <b>정작 배워야 할 어려운 문제가 사라지는</b> 모습입니다.</p><p class="fx-q">점 하나가 풀이 하나입니다. 위 줄이 실패를 버리기 전, 아래 줄이 버린 뒤입니다. <b>오른쪽 끝</b>을 견줘 보세요.</p><ol class="fx-s"><li><b>위 줄: 선생님의 풀이</b> 왼쪽이 쉬운 문제, 오른쪽이 어려운 문제입니다. 빨간 점은 성공, 빈 점은 실패입니다. 오른쪽은 거의 비었습니다.</li><li><b>아래 줄: 성공만 남긴 것</b> 오른쪽 어려운 문제들이 자료에서 없어졌습니다.</li><li><b>화살표</b> 오른쪽으로 갈수록 어렵습니다.</li></ol><dl class="fx-w"><div><dt>Expert runs</dt><dd>선생님의 풀이</dd></div><div><dt>RFT (Rejection-sampling fine-tuning)</dt><dd>성공한 것만 골라 가르치기</dd></div><div><dt>easier subtasks</dt><dd>쉬운 문제</dd></div><div><dt>harder subtasks</dt><dd>어려운 문제</dd></div><div><dt>Illustrative</dt><dd>이해를 돕는 예시</dd></div></dl><p class="fx-g"><b>그래서</b> 학생은 쉬운 문제만 되풀이해 풀고, 정작 <b>배워야 할 어려운 문제는 구경도 못 합니다.</b></p><p class="fx-src"><a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=48" target="_blank" rel="noopener">12강 슬라이드 p.48</a></p></figcaption></figure>

그래서 <a class="term" href="#c-learnfail">실패한 풀이도 씁니다</a>. 방법은 둘입니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=45">p.45~50</a>

<figure class="pic">
<div class="cols">
<div class="box c-mem"><span class="bt">꼬리표를 붙인다 (NAT)</span>"이것은 실패한 풀이"라고 적어서 함께 보여 줍니다. 쓸 때는 "성공한 풀이처럼"이라고 부탁합니다.</div>
<div class="box c-tool"><span class="bt">좋은 앞부분만 건진다 (EEF)</span>실패한 풀이의 중간중간에서 이어서 풀어 봅니다. 이어서 성공하면 거기까지는 잘한 것입니다.</div>
</div>
</figure>

<figure class="pic">
<p class="lab">가상 쇼핑몰에서 물건 사기(WebShop) 성공률</p>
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

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">Orchard의 결과입니다. 풀이의 양과 고르는 방법을 바꿔 가며 모델을 하나씩 훈련했습니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=60" target="_blank" rel="noopener"><img src="/assets/img/cs329z/12/slides/p060.jpg" width="1280" height="720" alt="가로로 보면 고르는 방법, 세로로 보면 양입니다. 512개일 때 방법에 따른 차이는 5.5점인데, 가장 못한 방법도 네 배로 늘리니 8.2점이 올랐습니다" loading="lazy"><i style="left:15.4%;top:39%">1</i><i style="left:3.4%;top:50%">2</i><i style="left:30.4%;top:66%">3</i></a><figcaption><p class="fx-o">이 실험에서는 <b>어떻게 고르느냐보다 얼마나 많이 모으느냐</b>가 더 큰 차이를 냈다는 표입니다.</p><p class="fx-q">숫자 하나가 모델 하나의 점수입니다. 줄은 자료의 양, 칸은 고르는 방법입니다. <b>가로로 움직일 때의 차이</b>와 <b>세로로 움직일 때의 차이</b> 가운데 어느 쪽이 큰지 견줘 보세요.</p><ol class="fx-s"><li><b>가로로 보기: 고르는 방법 여섯</b> 아무거나, 여러 저장소에서, 한 저장소에 모아서 등입니다. 512개 줄에서 가장 낮은 44.0과 가장 높은 49.5의 차이는 5.5점입니다.</li><li><b>세로로 보기: 풀이의 수</b> 512 → 1,024 → 2,048개로 늘립니다.</li><li><b>빨간 칸</b> 가장 못한 방법도 44.0에서 52.2로 <b>8.2점</b> 올랐습니다.</li></ol><dl class="fx-w"><div><dt>Random</dt><dd>아무거나</dd></div><div><dt>Diverse repo</dt><dd>여러 저장소에서 고르게</dd></div><div><dt>Concentrated repo</dt><dd>몇 저장소에 모아서</dd></div><div><dt>Multi-file</dt><dd>여러 파일을 고치는 것</dd></div><div><dt>Large diff</dt><dd>많이 고치는 것</dd></div><div><dt>Composite</dt><dd>여러 기준을 섞은 것</dd></div><div><dt>resolve rate</dt><dd>푼 비율</dd></div></dl><p class="fx-g"><b>그래서</b> 여기서는 많이 모으는 쪽이 이겼습니다. LIMI의 "고르기가 이긴다"와 어긋나 보이지만, 이 자료는 <b>이미 한 번 걸러진 것</b>인지 살펴봐야 합니다(해설).</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=60" target="_blank" rel="noopener">12강 슬라이드 p.60</a></p></figcaption></figure>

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

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">저장소란 프로그램 하나의 코드 모음입니다. 같은 저장소에서만 풀이를 모으면 그곳의 버릇만 배웁니다. 정말 그런지 <b>풀이 700개는 그대로 두고</b> 모아 온 저장소의 수만 늘려 봤습니다. 거꾸로 한 곳에만 집중해 보기도 했습니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=67" target="_blank" rel="noopener"><img src="/assets/img/cs329z/12/slides/p067.jpg" width="1280" height="720" alt="오른쪽 그래프입니다. 풀이 개수는 700개로 같고, 저장소만 5곳에서 100곳으로 늘렸더니 10.3%에서 15.1%로 올랐습니다" loading="lazy"><i style="left:56.4%;top:30%">1</i><i style="left:56.4%;top:78%">2</i><i style="left:7.4%;top:29%">3</i><i style="left:33.4%;top:51%">4</i></a><figcaption><p class="fx-o">풀이의 수가 같아도 <b>여러 곳에서 모은 것이 한곳에서 모은 것보다 낫다</b>는 결과입니다.</p><p class="fx-q">오른쪽 그래프가 저장소 수를 늘린 실험, 왼쪽이 한 곳에 집중한 실험입니다.</p><ol class="fx-s"><li><b>오른쪽 그래프</b> 풀이는 700개로 같습니다. 5곳에서 모으면 10.3%, 100곳에서 모으면 15.1%입니다.</li><li><b>늘어나는 모양</b> "로그처럼" 는다는 말은, 같은 만큼 오르려면 매번 <b>몇 배씩</b> 늘려야 한다는 뜻입니다.</li><li><b>왼쪽 그래프</b> 거꾸로 SymPy라는 저장소 하나만 집중해서 가르친 경우입니다. 연한 색이 집중한 것입니다.</li><li><b>왼쪽 그래프의 오른쪽 묶음</b> 그 저장소에서는 33.3%에서 42.4%로 크게 올랐고, 다른 곳에서는 조금만 떨어졌습니다.</li></ol><dl class="fx-w"><div><dt>% Resolved</dt><dd>푼 비율</dd></div><div><dt>Number of Repositories</dt><dd>저장소 수</dd></div><div><dt>Specialization</dt><dd>한곳에 집중하기</dd></div><div><dt>generalization loss</dt><dd>다른 곳에서 못하게 되는 정도</dd></div><div><dt>logarithmically</dt><dd>갈수록 더디게 느는</dd></div></dl><p class="fx-g"><b>그래서</b> 두루 잘하게 하려면 <b>여러 곳에서</b>, 한 곳에서만 쓸 거라면 <b>그곳 것으로</b> 가르치면 됩니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs329z/slides/lecture12.pdf#page=67" target="_blank" rel="noopener">12강 슬라이드 p.67</a></p></figcaption></figure>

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
