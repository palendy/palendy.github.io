---
title: "설계 패턴 — 잘 만든 에이전트에서 되풀이되는 모양들"
subtitle: "CS 329Z 6강 · 워크플로 다섯 가지, 생각하고 행동하는 법, 컨텍스트를 돌보는 법"
date: 2026-11-28 00:16:00 +0900
last_modified_at: 2026-12-22
categories: [lectures, agent-design]
tags: [Design Patterns, ReAct, Reflexion, CodeAct, Context Management, Agent Harness]
series: "Stanford CS 329Z 에이전트 엔지니어링"
lecture_no: 6
lecture_date: "2026-10-12 (월)"
part: "3부 · 프레임워크와 에이전트 설계"
deck: true
summary: "건물에 자주 쓰는 구조가 있듯 에이전트에도 자주 쓰는 모양이 있습니다. 워크플로 다섯 가지, ReAct에서 CodeAct와 계획 먼저 세우기까지, 컨텍스트 관리 다섯 가지를 그림으로 익히고, 작은 하네스 Pi를 뜯어 봅니다."
lesson: true
read_min: 28
---

<aside class="source-box"><p class="source-h">이 글은</p><p>Stanford CS 329Z 6강을 처음 배우는 사람의 눈높이로 다시 쓴 비공식 노트입니다. <a class="term" href="#c-llm">이렇게 표시된 용어</a>를 누르면 자세한 설명이 열리고, 닫으면 읽던 자리로 돌아옵니다. 옆에 붙인 쪽수를 누르면 원본 슬라이드가 열립니다.</p><table><tr><th>강의</th><td>Stanford <a href="https://cs329z.stanford.edu/" rel="noopener">CS 329Z: Engineering AI Agents</a> (2026 가을) · 6강 Agent Design Patterns & Scaffolds</td></tr><tr><th>원본</th><td><a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf" rel="noopener">6강 슬라이드 PDF</a> · <a href="https://youtu.be/JC_pLC5EX_w" rel="noopener">강의 영상</a></td></tr></table></aside>

<div class="tldr" markdown="1">
먼저 결론만

- 워크플로에는 자주 쓰는 모양이 **다섯 가지** 있습니다. 실제 시스템은 이것들을 레고처럼 조립한 것입니다.
- 에이전트의 생각하는 방식은 **생각하고 행동하기 → 돌아보기 → 코드로 행동하기 → 계획 먼저 세우기**로 발전했습니다.
- 반성은 **바깥의 증거**(테스트, 검색 결과)가 있을 때 힘을 냅니다. 혼자 돌아보면 오히려 나빠진 실험도 있습니다.
- 모델에게 보여 줄 글(컨텍스트)을 관리하는 원칙은 둘입니다. **지금 필요한 것만 남기고, 하던 일은 끊기지 않게.**
</div>

5강이 "어떤 도구로 만드나"였다면, 6강은 "**어떤 모양으로** 만드나"입니다. 자주 쓰는 모양을 디자인 패턴이라고 합니다. 원래 건축에서 온 말로, 소프트웨어에서도 오래 써 왔습니다. 강의는 마틴 파울러의 말을 빌려 옵니다. **패턴은 반쯤 구운 빵**이라, 마무리는 늘 내 상황에 맞게 직접 해야 합니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=3">p.3~5</a>

## 1. 먼저 복습: 길을 누가 정하나

<a class="term" href="#c-wfagent">워크플로와 에이전트</a>를 나누는 기준은 흐름을 누가 쥐고 있느냐입니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=8">p.8~12</a>

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">5강의 달력 프로그램을 두 방식으로 짜 보겠습니다. 메일을 읽고 약속이 있으면 달력에 넣는 일입니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=11" target="_blank" rel="noopener"><img src="/assets/img/cs329z/06/slides/p011.jpg" width="1280" height="720" alt="5강의 달력 프로그램을 두 방식으로 그린 것입니다. 왼쪽은 길이 미리 정해져 있고, 오른쪽은 모델이 도구를 더 쓸지 끝낼지 그때그때 고릅니다" loading="lazy"><i style="left:19.4%;top:35%">1</i><i style="left:17.4%;top:58%">2</i><i style="left:23.4%;top:51%">3</i><i style="left:65.4%;top:48%">4</i><i style="left:74.4%;top:73%">5</i></a><figcaption><p class="fx-o">같은 일을 <b>정해진 길로 시키는 방식</b>과 <b>모델이 알아서 하게 하는 방식</b>으로 짜면 이렇게 다르다는 그림입니다.</p><p class="fx-q">왼쪽은 길을 <b>사람이 그렸고</b>, 오른쪽은 길이 비어 있어 <b>모델이 매번 고릅니다.</b> 네모와 화살표의 개수보다 이 차이를 보세요.</p><ol class="fx-s"><li><b>왼쪽: 일정 뽑기(extract)</b> 메일에서 일정을 뽑습니다. 여기서 길이 갈립니다.</li><li><b>왼쪽 바깥 점선</b> 일정이 없으면 곧장 끝으로 갑니다.</li><li><b>이모지 고르기 → 달력에 넣기</b> 일정이 있으면 이 두 단계를 <b>늘 이 순서로</b> 합니다.</li><li><b>오른쪽: 모델</b> 정해진 순서가 없습니다. 모델이 "이번엔 무엇을 할까"를 정합니다.</li><li><b>도구와 되돌아오는 화살표</b> 도구를 쓰고 다시 모델로 돌아옵니다. 다 됐다 싶으면 왼쪽 아래 끝으로 갑니다.</li></ol><dl class="fx-w"><div><dt>start</dt><dd>시작</dd></div><div><dt>end</dt><dd>끝</dd></div><div><dt>pick_emoji</dt><dd>그림 글자 고르기</dd></div><div><dt>add_to_calendar</dt><dd>달력에 넣기</dd></div></dl><p class="fx-g"><b>그래서</b> 할 일이 뻔하면 왼쪽이 싸고 믿을 만합니다. 메일마다 할 일이 다르면 오른쪽이 필요합니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=11" target="_blank" rel="noopener">6강 슬라이드 p.11</a></p></figcaption></figure>

<figure class="pic">
<div class="cols">
<div class="box c-plan"><span class="bt">워크플로</span>예측하기 쉽고, 고치기 쉽고, 다시 해도 같은 길로 갑니다.<small>예: 문의 분류 → 규정 찾기 → 답장 초안</small></div>
<div class="box c-llm"><span class="bt">에이전트</span>처음 보는 상황에 맞춰 움직입니다.<small>예: 도구를 써서 문제를 조사하고 해결</small></div>
</div>
</figure>

실제로는 둘을 섞어 씁니다.

## 2. 워크플로의 다섯 모양

Anthropic이 2024년 말에 정리한 다섯 가지입니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=14">p.14~15</a>

### 2.1 이어 하기 (Prompt Chaining)

<figure class="pic">
<div class="flow">
<div class="st c-llm"><b>1단계</b>개요 쓰기</div>
<div class="st"><b>검문소</b>괜찮은가?<br><small>아니면 멈춤</small></div>
<div class="st c-llm"><b>2단계</b>본문 쓰기</div>
<div class="st c-llm"><b>3단계</b>다듬기</div>
</div>
<figcaption>큰 일을 작은 단계로 나눕니다. 느려지는 대신 정확해집니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=16">p.16</a></figcaption>
</figure>

### 2.2 갈래 나누기 (Routing)

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">하나의 프롬프트로 모든 일을 처리하려 하면 지시가 길어지고 서로 엉킵니다. 그래서 앞에 접수처를 하나 둡니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=17" target="_blank" rel="noopener"><img src="/assets/img/cs329z/06/slides/p017.jpg" width="1280" height="720" alt="입구의 LLM이 종류를 가려 알맞은 곳으로 보냅니다. 쉬운 질문은 싼 모델에게 보내 돈과 시간을 아낄 수도 있습니다" loading="lazy"><i style="left:16.4%;top:29%">1</i><i style="left:31.4%;top:29%">2</i><i style="left:52.4%;top:15%">3</i><i style="left:75.4%;top:29%">4</i></a><figcaption><p class="fx-o">들어온 일을 먼저 <b>분류한 뒤, 맞는 담당 하나에게만</b> 보내는 방식입니다.</p><p class="fx-q"><b>실선은 이번에 간 길, 점선은 안 간 길</b>입니다. 셋 가운데 하나만 일합니다.</p><ol class="fx-s"><li><b>In: 들어온 일</b> 예를 들어 고객 문의입니다.</li><li><b>가운데: 접수처(Router)</b> LLM이 읽고 종류를 정합니다. "환불인가, 고장인가, 그냥 질문인가?"</li><li><b>담당 1·2·3</b> 저마다 다른 프롬프트나 다른 모델을 씁니다. 실선 하나는 이번에 고른 길, 점선은 이번에 <b>가지 않은</b> 길입니다.</li><li><b>Out: 답</b> 고른 담당의 답이 그대로 나갑니다.</li></ol><dl class="fx-w"><div><dt>Routing</dt><dd>길 정해 주기</dd></div><div><dt>Classify</dt><dd>종류 가리기</dd></div><div><dt>LLM Call</dt><dd>모델 한 번 부르기</dd></div><div><dt>weaker model</dt><dd>싸고 작은 모델</dd></div></dl><p class="fx-g"><b>그래서</b> 담당을 나누면 프롬프트를 짧고 분명하게 쓸 수 있습니다. 쉬운 질문은 싼 모델로 보내 돈도 아낍니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=17" target="_blank" rel="noopener">6강 슬라이드 p.17</a></p></figcaption></figure>

### 2.3 나란히 하기 (Parallelization)

<figure class="pic">
<div class="cols">
<div class="box c-tool"><span class="bt">나눠 맡기</span>서로 상관없는 일을 동시에.<small>한쪽은 질문에 답하고, 한쪽은 위험한 질문인지 검사</small></div>
<div class="box c-mem"><span class="bt">투표하기</span><b>같은 일</b>을 여러 번 시켜 결론을 모읍니다.<small>1강의 자기 일관성과 같은 생각</small></div>
</div>
</figure>
<a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=18">p.18</a>

### 2.4 지휘자와 일꾼 (Orchestrator-Workers)

"이 기능을 추가해 줘"처럼 무슨 일이 몇 개나 생길지 미리 알 수 없을 때는 <a class="term" href="#c-orchworker">지휘자와 일꾼</a> 모양을 씁니다. 지휘자는 팀장이라고 생각하면 됩니다.

<figure class="slide-fig fx"><a class="fx-i" href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=19" target="_blank" rel="noopener"><img src="/assets/img/cs329z/06/slides/p019.jpg" width="1280" height="720" alt="나란히 하기와 비슷해 보이지만 다릅니다. 일을 몇 개로, 어떻게 나눌지를 지휘자 LLM이 그 자리에서 정합니다. 그래서 화살표가 점선입니다" loading="lazy"><i style="left:20.4%;top:37%">1</i><i style="left:43.4%;top:24%">2</i><i style="left:64.4%;top:37%">3</i><i style="left:7.4%;top:58%">4</i></a><figcaption><p class="fx-o">팀장이 일을 보고 <b>몇 조각으로 나눌지 그때 정해</b>, 여럿에게 맡기고 합치는 방식입니다.</p><p class="fx-q">갈래 나누기의 접수처는 담당을 <b>하나 고르고</b>, 여기의 팀장은 일을 <b>여러 조각으로 쪼개 모두에게</b> 시킵니다. 그래서 끝에 결과를 합치는 칸이 있습니다.</p><ol class="fx-s"><li><b>Orchestrator: 팀장</b> 일을 보고 몇 조각으로 나눌지 정합니다.</li><li><b>LLM Call 1·2·3: 담당자들</b> 한 조각씩 맡습니다. 선이 모두 점선인 것은 <b>몇 명이 될지 미리 정해져 있지 않다</b>는 뜻입니다.</li><li><b>Synthesizer: 정리하는 사람</b> 담당자들의 결과를 모아 하나로 씁니다.</li><li><b>아래 글</b> "어떤 일이 몇 개 필요할지 미리 알기 어려울 때" 쓰라고 합니다.</li></ol><dl class="fx-w"><div><dt>dynamically</dt><dd>그때그때</dd></div><div><dt>delegates</dt><dd>맡긴다</dd></div><div><dt>subtasks</dt><dd>작은 일</dd></div><div><dt>Parallelization</dt><dd>미리 정한 대로 나란히 하기</dd></div></dl><p class="fx-g"><b>그래서</b> "이 기능을 추가해 줘"라고 하면 고칠 파일이 둘일지 열일지 열어 봐야 압니다. 이런 일에 맞습니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=19" target="_blank" rel="noopener">6강 슬라이드 p.19</a></p></figcaption></figure>


### 2.5 만들고 평가하기 (Evaluator-Optimizer)

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">한 모델에게 "쓰고 스스로 검토해"라고 하면 자기 글을 너그럽게 봅니다. 그래서 역할을 나눴습니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=20" target="_blank" rel="noopener"><img src="/assets/img/cs329z/06/slides/p020.jpg" width="1280" height="720" alt="한 LLM이 만들고 다른 LLM이 지적합니다. 통과할 때까지 돕니다" loading="lazy"><i style="left:30.4%;top:33%">1</i><i style="left:53.4%;top:33%">2</i><i style="left:41.4%;top:50%">3</i><i style="left:64.4%;top:37%">4</i></a><figcaption><p class="fx-o">쓰는 모델과 <b>흠을 잡는 모델</b>을 따로 두고, 통과할 때까지 고치게 하는 방식입니다.</p><p class="fx-q">화살표가 <b>둘 사이를 오가는 것</b>이 핵심입니다.</p><ol class="fx-s"><li><b>Generator: 쓰는 모델</b> 답을 하나 만들어 위쪽 화살표로 넘깁니다.</li><li><b>Evaluator: 따지는 모델</b> 기준에 맞는지 봅니다.</li><li><b>아래 화살표: 퇴짜</b> 안 되면 "여기를 이렇게 고쳐라"라는 지적과 함께 돌려보냅니다.</li><li><b>Accepted: 통과</b> 됐다 싶으면 밖으로 나갑니다.</li></ol><dl class="fx-w"><div><dt>Solution</dt><dd>만든 답</dd></div><div><dt>Rejected + Feedback</dt><dd>퇴짜와 지적</dd></div><div><dt>Accepted</dt><dd>통과</dd></div><div><dt>articulable</dt><dd>말로 설명할 수 있는</dd></div></dl><p class="fx-g"><b>그래서</b> 무엇이 문제인지 <b>말로 지적할 수 있어야</b> 하고, 쓰는 쪽이 그 지적으로 <b>나아질 수 있어야</b> 합니다. 아니면 돈만 쓰며 맴돕니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=20" target="_blank" rel="noopener">6강 슬라이드 p.20</a></p></figcaption></figure>

그래서 번역 다듬기처럼 "무엇이 나쁜지"를 LLM이 말로 짚을 수 있는 일에 어울립니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=20">p.20</a>

### 2.6 조립하면: STORM

STORM은 주제를 주면 위키백과 같은 글을 써 주는 시스템입니다(2024, 스탠퍼드). 강의는 여기에 패턴을 겹쳐 보여 줍니다.

<figure class="slide-fig fx"><a class="fx-i" href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=24" target="_blank" rel="noopener"><img src="/assets/img/cs329z/06/slides/p024.jpg" width="1280" height="720" alt="빨간 테두리가 패턴입니다. 자료 조사부터 개요까지는 이어 하기, 여러 관점의 작가가 전문가에게 묻고 답하는 부분은 지휘자와 일꾼, 묻고 답하며 다듬는 고리는 만들고 평가하기에 가깝습니다" loading="lazy"><i style="left:12.4%;top:31%">1</i><i style="left:42.4%;top:40%">2</i><i style="left:67.4%;top:40%">3</i><i style="left:10.4%;top:70%">4</i><i style="left:44.4%;top:81%">5</i></a><figcaption><p class="fx-o">복잡해 보이는 실제 시스템도 <b>앞에서 배운 단순한 모양들을 이어 붙인 것</b>이라는 그림입니다.</p><p class="fx-q">STORM을 다 이해할 필요는 없습니다. <b>빨간 테두리와 이름표</b>가 "이 부분은 앞에서 본 그 모양"이라고 짚어 줍니다. 그것만 찾아보세요.</p><ol class="fx-s"><li><b>①② 주제 조사와 관점 정하기</b> 주제에 관한 글을 훑고, 어떤 눈으로 물을지 정합니다. "역사가의 눈", "기술자의 눈" 같은 것입니다.</li><li><b>③ 묻기</b> 위키백과 작가 역할의 LLM이 읽고 질문합니다.</li><li><b>④⑤⑥ 답하기</b> 전문가 역할의 LLM이 질문을 나눠 검색하고, 추려서 답합니다. 둘이 묻고 답하기를 되풀이합니다. 관점마다 이런 대화가 하나씩 따로 있습니다.</li><li><b>⑦ 바로 써 본 개요</b> 한편으로 LLM이 아는 것만으로 목차 초안을 씁니다.</li><li><b>⑧ 다듬기</b> 모인 대화를 보고 초안을 고쳐 마지막 목차가 나옵니다.</li></ol><dl class="fx-w"><div><dt>Prompt Chaining</dt><dd>차례로 이어 하기</dd></div><div><dt>Parallelization</dt><dd>나란히 하기</dd></div><div><dt>Orchestrator-Workers</dt><dd>팀장과 담당자</dd></div><div><dt>Outline</dt><dd>목차</dd></div><div><dt>References</dt><dd>참고 자료</dd></div><div><dt>Perspective</dt><dd>관점</dd></div></dl><p class="fx-g"><b>그래서</b> 실제 시스템은 패턴 하나가 아니라 <b>여러 패턴을 끼워 맞춘</b> 것입니다. 복잡해 보여도 앞에서 본 조각들입니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=24" target="_blank" rel="noopener">6강 슬라이드 p.24</a></p></figcaption></figure>

개요를 다듬는 단계를 빼면 글의 짜임새 재현 점수(ROUGE-1)가 45.82에서 26.77로 떨어졌습니다. 단계 하나하나가 일을 하고 있다는 뜻입니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=25">p.25</a>

조립을 **자동으로** 찾기도 합니다. **Archon**은 만들기, 합치기, 지적하기, 순위 매기기 같은 블록을 이리저리 끼워 보며 점수가 가장 높은 구조를 찾습니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=26">p.26~28</a>

<figure class="slide-fig fx"><a class="fx-i" href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=28" target="_blank" rel="noopener"><img src="/assets/img/cs329z/06/slides/p028.jpg" width="1280" height="720" alt="Archon이 수학 문제용으로 찾아낸 구조입니다. 서로 다른 모델 네 개가 답을 내고, 지적하고, 순위를 매기고, 합치고, 검증합니다" loading="lazy"><i style="left:15.4%;top:31%">1</i><i style="left:27.4%;top:46%">2</i><i style="left:37.4%;top:46%">3</i><i style="left:49.4%;top:31%">4</i><i style="left:60.4%;top:46%">5</i></a><figcaption><p class="fx-o">Archon이 <b>수많은 조합을 시험해 찾아낸</b> 구조입니다.</p><p class="fx-q">왼쪽에서 오른쪽으로 갑니다. 사람이 까닭을 갖고 그린 모양이 아니라 점수가 가장 좋았던 조합이니, 왜 이런 모양인지는 따지지 않아도 됩니다.</p><ol class="fx-s"><li><b>Generator 넷: 답 만들기</b> 서로 다른 회사의 모델 넷이 각각 답을 5개씩 냅니다. 모두 20개입니다.</li><li><b>Critic: 지적하기</b> 답마다 잘된 점과 틀린 점을 적습니다.</li><li><b>Ranker: 순위 매기기</b> 좋은 순서로 세웁니다.</li><li><b>Fuser 넷: 합치기</b> 위쪽 답의 좋은 부분을 모아 새 답을 씁니다.</li><li><b>Verifier와 마지막 Fuser</b> 맞는지 확인하고 마지막 하나로 합칩니다.</li></ol><dl class="fx-w"><div><dt>Prompt</dt><dd>문제</dd></div><div><dt>Generator</dt><dd>만드는 모델</dd></div><div><dt>Critic</dt><dd>지적하는 모델</dd></div><div><dt>Ranker</dt><dd>순위 매기는 모델</dd></div><div><dt>Fuser</dt><dd>합치는 모델</dd></div><div><dt>Verifier</dt><dd>확인하는 모델</dd></div><div><dt>architecture search</dt><dd>좋은 조합을 자동으로 찾기</dd></div></dl><p class="fx-g"><b>그래서</b> 수학 문제 하나에 모델을 수십 번 부릅니다. 점수는 오르지만 그만큼 비싸고 느립니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=28" target="_blank" rel="noopener">6강 슬라이드 p.28</a></p></figcaption></figure>

## 3. 에이전트가 생각하고 행동하는 법

이번에는 길을 모델이 정하는 쪽입니다. 고리 하나로 시작해 어떻게 발전했는지 순서대로 봅니다.

<ul class="timeline">
  <li class="era"><span class="when">2022</span><span class="era-name">ReAct</span><span class="why">행동하기 전에 생각을 적는다<br><b>막힌 곳:</b> 틀리면 같은 실수를 되풀이함</span></li>
  <li class="era"><span class="when">2023</span><span class="era-name">Reflexion</span><span class="why">실패를 돌아본 글을 다음 시도에 넣는다<br><b>막힌 곳:</b> 도구를 하나씩 불러 느림</span></li>
  <li class="era"><span class="when">2024</span><span class="era-name">CodeAct</span><span class="why">행동을 코드로 쓴다. 반복문도 쓸 수 있다<br><b>막힌 곳:</b> 매번 관찰을 다 읽어 토큰이 많이 듦</span></li>
  <li class="era"><span class="when">2023~24</span><span class="era-name">ReWOO, LLMCompiler</span><span class="why">계획을 먼저 다 세우고 한꺼번에 실행한다<br><b>막힌 곳:</b> 계획이 틀리면 다시 세워야 함</span></li>
</ul>

### 3.1 ReAct: 생각하고 행동하기

1강에서 본 <a class="term" href="#c-react">ReAct</a>입니다. 생각을 한 줄 적고 행동하면, 행동만 할 때보다 나았습니다(HotpotQA 25.7 → 27.4). <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=33">p.33~36</a>

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">네 가지 푸는 방법(바로 답하기, 생각하기, 행동하기, 둘 다 하기)을 견줬습니다. 한 번은 <b>예시만 몇 개 보여 주고</b>, 한 번은 <b>그 방법을 따로 훈련시켰습니다.</b></p></div><a class="fx-i" href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=35" target="_blank" rel="noopener"><img src="/assets/img/cs329z/06/slides/p035.jpg" width="1280" height="720" alt="왼쪽이 예시만 보여 준 것, 오른쪽이 따로 훈련시킨 것입니다. 빨간 막대(ReAct)를 보세요. 작은 모델은 예시만으로는 제일 못했는데, 훈련시키니 제일 잘하게 됩니다" loading="lazy"><i style="left:21.4%;top:63%">1</i><i style="left:60.4%;top:40%">2</i><i style="left:73.4%;top:27%">3</i><i style="left:82.4%;top:70%">4</i></a><figcaption><p class="fx-o">생각하며 행동하기(ReAct)는 작은 모델에게는 어렵지만, <b>훈련시키면 가장 좋은 방법이 된다</b>는 그래프입니다.</p><p class="fx-q">왼쪽이 예시만 보여 준 것, 오른쪽이 훈련시킨 것입니다. 가로는 모델 크기이고, 오른쪽일수록 큽니다.</p><ol class="fx-s"><li><b>왼쪽 그래프, 작은 모델</b> 예시만 보여 주니 네 방법 가운데 ReAct가 <b>꼴찌</b>(약 5점)입니다. 생각과 행동을 섞어 쓰는 것이 작은 모델에게는 벅찼습니다.</li><li><b>오른쪽 그래프, 같은 작은 모델</b> 훈련시키니 <b>1등</b>(약 25점)이 됐습니다.</li><li><b>오른쪽 그래프, 중간 모델</b> 역시 1등(약 32점)이고, 왼쪽의 가장 큰 모델보다도 높습니다.</li><li><b>빈자리</b> 가장 큰 540b는 훈련한 결과가 없습니다.</li></ol><dl class="fx-w"><div><dt>learning = prompt</dt><dd>예시만 보여 주기</dd></div><div><dt>learning = finetune</dt><dd>따로 훈련하기</dd></div><div><dt>8b, 62b, 540b</dt><dd>모델의 크기</dd></div><div><dt>HotpotQA EM</dt><dd>질문 시험의 점수</dd></div><div><dt>Standard</dt><dd>바로 답하기</dd></div><div><dt>Act</dt><dd>행동만</dd></div></dl><p class="fx-g"><b>그래서</b> 요즘 모델이 에이전트 일을 잘하는 까닭입니다. 회사들이 출시 전에 <b>이런 훈련을 미리</b> 시킵니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=35" target="_blank" rel="noopener">6강 슬라이드 p.35</a></p></figcaption></figure>

오늘날 모델이 도구를 잘 쓰는 까닭도 만들 때부터 이렇게 훈련하기 때문입니다.

### 3.2 돌아보기: 증거가 있어야 한다

<a class="term" href="#c-reflexion">Reflexion</a>은 실패한 뒤 "무엇이 잘못됐는지"를 글로 적어 다음 시도에 넣습니다. 지난 기록만 다시 보여 주는 것보다, **돌아본 글을 함께 줄 때** 더 나아졌습니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=37">p.37~40</a>

그런데 "네 답을 다시 살펴봐"라고만 하면 어떨까요?

<figure class="pic">
<p class="lab">GPT-4 Turbo, CommonSenseQA 정답률</p>
<div class="bars">
<div><span>그냥 답하기</span><span class="tr"><span style="width:84.0%"></span></span><span class="v">84.0%</span></div>
<div class="hot"><span>혼자 다시 보기 1번</span><span class="tr"><span style="width:74.5%"></span></span><span class="v">74.5%</span></div>
</div>
<figcaption>맞은 답을 틀린 답으로 고치는 일이 생겼습니다(지시문 하나의 결과). <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=41">p.41</a></figcaption>
</figure>

**CRITIC**은 확인할 때 검색이나 계산기 같은 바깥 도구를 쓰게 했고, 그러자 되풀이할수록 나아졌습니다. 도구를 빼면 거의 나아지지 않았습니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=42">p.42</a>

> **핵심:** 돌아보기의 힘은 반성 자체가 아니라 **새로운 정보**에서 옵니다. 다만 이 실험들은 요즘의 추론 모델이 나오기 전 것입니다. 지금 모델은 생각하는 도중에 스스로 잘 고칩니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=41">p.41</a>

### 3.3 CodeAct: 행동을 코드로

"네 나라 중 어디서 휴대폰을 사는 게 가장 쌀까?"를 풀려면 환율, 세금, 가격, 배송비를 나라마다 찾아야 합니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=43">p.43~46</a>

<figure class="pic">
<div class="cols">
<div class="box c-env"><span class="bt">JSON으로 하나씩</span>환율 조회, 가격 조회, 세금 계산을 나라마다 따로 부릅니다. 부를 때마다 LLM이 한 번씩 돕니다.</div>
<div class="box c-tool"><span class="bt">코드로 한 번에</span><code>for 나라 in 나라들:</code> 안에 다 넣고, 끝에 <code>min()</code>으로 가장 싼 곳을 고릅니다. LLM은 한 번만 돕니다.</div>
</div>
</figure>

<figure class="slide-fig fx"><a class="fx-i" href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=45" target="_blank" rel="noopener"><img src="/assets/img/cs329z/06/slides/p045.jpg" width="1280" height="720" alt="초록 표시가 코드의 이점입니다. 반복문이 되고, 이미 있는 함수(min)를 그대로 씁니다" loading="lazy"><i style="left:4.4%;top:25%">1</i><i style="left:41.4%;top:30%">2</i><i style="left:61.4%;top:55%">3</i><i style="left:41.4%;top:70%">4</i><i style="left:3.4%;top:87%">5</i></a><figcaption><p class="fx-o">모델이 도구를 하나씩 부르는 대신 <b>코드 한 덩어리로</b> 여러 일을 한 번에 끝낸 모습입니다.</p><p class="fx-q">왼쪽 파란 상자가 부탁, 오른쪽이 모델이 쓴 작은 프로그램입니다. 이 프로그램을 한 번만 실행합니다.</p><ol class="fx-s"><li><b>파란 상자: 부탁</b> "스마트폰 CodeAct 1을 미국, 일본, 독일, 인도 가운데 어디서 사는 것이 가장 싼가?"</li><li><b><code>for</code> 줄: 되풀이</b> 나라 넷에 대해 환율, 세금, 가격, 배송비를 차례로 알아봅니다. 도구를 하나씩 불렀다면 <b>열 번도 넘게</b> 오가야 할 일입니다.</li><li><b><code>min(...)</code>: 가장 싼 것</b> 이미 있는 파이썬 기능을 그대로 씁니다. 모델이 숫자를 눈으로 견주지 않아도 됩니다.</li><li><b>결과</b> 한 번 실행하니 "일본, 904달러"가 나왔습니다.</li><li><b>맨 아래 노란 칸</b> 모델이 쓸 수 있다고 알려 준 함수 목록입니다.</li></ol><dl class="fx-w"><div><dt>Instruction</dt><dd>부탁</dd></div><div><dt>Think</dt><dd>생각</dd></div><div><dt>Action</dt><dd>행동</dd></div><div><dt>Environment</dt><dd>실행한 결과</dd></div><div><dt>Response</dt><dd>대답</dd></div><div><dt>Available APIs</dt><dd>쓸 수 있는 함수</dd></div></dl><p class="fx-g"><b>그래서</b> 되풀이, 견주기, 중간값 저장은 코드가 원래 잘하는 일입니다. 모델은 <b>계획을 코드로 적기만</b> 합니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=45" target="_blank" rel="noopener">6강 슬라이드 p.45</a></p></figcaption></figure>

모델 여덟 개 대부분에서 성공률이 높고 오간 횟수가 적었습니다. <a class="term" href="#c-codeact">CodeAct</a>가 말하는 것은 "코드는 행동을 적기에 좋은 모양"이라는 것입니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=46">p.46</a>

### 3.4 계획 먼저 세우기

ReAct는 도구를 부를 때마다 멈추고, 지금까지의 기록을 전부 다시 읽습니다. <a class="term" href="#c-planfirst">ReWOO와 LLMCompiler</a>는 **계획을 미리 다 적어 둡니다.** 결과 자리에는 `#E1`, `$1` 같은 빈칸을 씁니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=47">p.47~52</a>

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">두 사람의 국적이 같은지 묻는 질문을 두 방식으로 풀었습니다. 사람을 찾는 검색 둘은 서로 상관이 없습니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=51" target="_blank" rel="noopener"><img src="/assets/img/cs329z/06/slides/p051.jpg" width="1280" height="720" alt="&quot;두 사람은 국적이 같은가?&quot; 왼쪽 ReAct는 한 사람씩 찾습니다. 오른쪽은 두 사람을 찾는 일이 서로 상관없다는 것을 알고 동시에 찾습니다. 1.8배 빨라졌습니다" loading="lazy"><i style="left:12.4%;top:27%">1</i><i style="left:51.4%;top:27%">2</i><i style="left:41.4%;top:38%">3</i><i style="left:58.4%;top:70%">4</i></a><figcaption><p class="fx-o">검색 두 개를 <b>차례로 하는 대신 나란히 하면</b> 1.8배 빨리 끝난다는 그림입니다.</p><p class="fx-q">양쪽 모두 답은 똑같습니다. 다른 것은 <b>위에서 아래까지의 길이</b>, 곧 걸린 시간입니다. 검색 둘이 왼쪽은 이어져 있고 오른쪽은 겹쳐 있습니다.</p><ol class="fx-s"><li><b>왼쪽: ReAct</b> 데릭슨을 찾고 → 결과를 읽고 → 우드를 찾고 → 결과를 읽고 → 답합니다. LLM을 <b>세 번</b> 부르고 줄이 깁니다.</li><li><b>오른쪽: 계획부터</b> 두 사람을 찾는 일이 서로 상관없다는 것을 처음부터 압니다. <code>$1</code>과 <code>$2</code> 두 검색을 적습니다.</li><li><b>나란히 검색</b> 두 검색을 동시에 합니다.</li><li><b>1.8배</b> 줄이 짧아진 만큼 빨리 끝났습니다.</li></ol><dl class="fx-w"><div><dt>Thought</dt><dd>생각</dd></div><div><dt>Action</dt><dd>행동</dd></div><div><dt>Observation</dt><dd>본 결과</dd></div><div><dt>Parallel tool invocations</dt><dd>도구를 동시에 부르기</dd></div><div><dt>Appended to prompt</dt><dd>결과를 프롬프트에 붙임</dd></div><div><dt>Latency Speedup</dt><dd>빨라진 정도</dd></div></dl><p class="fx-g"><b>그래서</b> 다만 두 번째 할 일이 첫 번째 결과에 달려 있으면 나란히 할 수 없습니다. 그때는 ReAct처럼 하나씩 가야 합니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=51" target="_blank" rel="noopener">6강 슬라이드 p.51</a></p></figcaption></figure>

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">빨라지기만 한 것이 아닙니다. 계획을 먼저 세우는 ReWOO를 ReAct와 견줘, 쓴 토큰과 정확도를 함께 쟀습니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=49" target="_blank" rel="noopener"><img src="/assets/img/cs329z/06/slides/p049.jpg" width="1280" height="720" alt="가로가 쓴 토큰, 세로가 정확도입니다. 초록(ReAct)에서 보라(ReWOO)로 화살표를 따라가면 왼쪽 위, 곧 더 싸고 더 정확한 쪽입니다" loading="lazy"><i style="left:31.4%;top:77%">1</i><i style="left:22.4%;top:58%">2</i><i style="left:71.4%;top:47%">3</i><i style="left:51.4%;top:31%">4</i><i style="left:31.4%;top:55%">5</i></a><figcaption><p class="fx-o">한 걸음마다 생각하지 말고 <b>계획을 한 번에 다 세우면</b>, 더 싸고 더 정확하다는 그래프입니다.</p><p class="fx-q">점 하나가 푸는 방법 하나이고, 초록이 ReAct, 보라가 ReWOO입니다. 동그라미와 세모는 <b>서로 다른 문제 모음</b>이니 같은 모양끼리만 견주면 됩니다.</p><ol class="fx-s"><li><b>가로축: 쓴 토큰</b> 왼쪽일수록 쌉니다.</li><li><b>세로축: 정확도</b> 위쪽일수록 좋습니다. 그래서 <b>왼쪽 위</b>가 가장 좋은 자리입니다.</li><li><b>오른쪽 초록 동그라미 → 보라 동그라미</b> 공개된 문제입니다. 토큰이 약 3,600개에서 1,300개로 줄고 정확도는 조금 올랐습니다.</li><li><b>위쪽 초록 세모 → 보라 세모</b> 연구진이 고른 문제입니다. 역시 싸지고 정확해졌습니다.</li><li><b>왼쪽 아래 빨강과 파랑</b> 도구 없이 바로 답하거나 생각만 한 것입니다. 싸지만 덜 정확합니다.</li></ol><dl class="fx-w"><div><dt>Token consumption</dt><dd>쓴 토큰</dd></div><div><dt>Accuracy</dt><dd>정확도</dd></div><div><dt>Direct</dt><dd>바로 답하기</dd></div><div><dt>Benchmark</dt><dd>시험 문제</dd></div><div><dt>Curated</dt><dd>골라 모은</dd></div></dl><p class="fx-g"><b>그래서</b> ReAct는 한 걸음마다 지난 기록을 <b>모두 다시 읽습니다.</b> 계획을 한 번에 세우면 그 되풀이가 사라집니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=49" target="_blank" rel="noopener">6강 슬라이드 p.49</a></p></figcaption></figure>

요즘은 이 생각이 **도구 여러 개를 한 번에 부르는 기능**으로 모델 안에 들어와 있습니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=54">p.54</a>

## 4. 컨텍스트를 돌보는 법

에이전트가 오래 일하면 기록이 끝없이 쌓입니다. 2강에서 본 것처럼 컨텍스트가 길면 비싸고, 흐려집니다. 그래서 <a class="term" href="#c-ctxeng">컨텍스트 엔지니어링</a>이 필요합니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=55">p.55~59</a>

<figure class="pic">
<div class="cols">
<div class="box c-llm"><span class="bt">원칙 1. 지금 일에 집중</span>필요 없는 기록은 뺍니다. 전부 들고 있을 필요가 없습니다.</div>
<div class="box c-mem"><span class="bt">원칙 2. 이어지게</span>목표, 조건, 진행 상황은 꼭 남깁니다. 앞부분을 자주 바꾸면 <a class="term" href="#c-kvcache">KV 캐시</a>도 깨집니다.</div>
</div>
</figure>

### 4.1 다섯 가지 방법

<figure class="pic">
<div class="cols">
<div class="box"><span class="bt">모두 적어 두기 (<a class="term" href="#c-eventlog">이벤트 로그</a>)</span>일어난 일을 빠짐없이 바깥에 적고, LLM에 넣을 글은 그때그때 만듭니다.<small>원본은 고치지 않음 · <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=62">p.62~63</a></small></div>
<div class="box c-mem"><span class="bt">밖에 내려놓기 (메모리)</span>중요한 사실을 파일에 적고 대화에서는 지웁니다.<small>MemGPT, 7강 · <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=64">p.64</a></small></div>
<div class="box c-plan"><span class="bt">줄여 쓰기 (<a class="term" href="#c-compaction">압축</a>)</span>지난 일을 LLM이 요약해 바꿔 끼웁니다.<small>2강의 컴팩션 · <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=65">p.65</a></small></div>
<div class="box c-tool"><span class="bt">가리기 (관찰 마스킹)</span>오래된 도구 결과를 지우고 자리만 남깁니다.<small>LLM을 부르지 않음 · <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=66">p.66~68</a></small></div>
<div class="box c-env"><span class="bt">나눠 두기 (격리)</span>따로 떨어진 컨텍스트에서 일하고 결과만 받습니다.<small>보조 에이전트에게 맡기기 등 · <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=69">p.69~70</a></small></div>
</div>
</figure>

<figure class="slide-fig fx"><a class="fx-i" href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=65" target="_blank" rel="noopener"><img src="/assets/img/cs329z/06/slides/p065.jpg" width="1280" height="720" alt="왼쪽이 원래 기록, 오른쪽이 압축한 기록입니다. 앞의 두 번(T1, T2)이 분홍색 요약 하나로 바뀌고 최근 것은 그대로 남습니다" loading="lazy"><i style="left:15.4%;top:20%">1</i><i style="left:9.4%;top:42%">2</i><i style="left:26.4%;top:39%">3</i><i style="left:26.4%;top:49%">4</i></a><figcaption><p class="fx-o">기록이 너무 길어지면 <b>오래된 앞부분만 짧은 요약으로 바꾸자</b>는 그림입니다.</p><p class="fx-q">왼쪽과 오른쪽은 <b>같은 기록의 줄이기 전과 후</b>입니다. 위에서 아래로 시간이 흐릅니다.</p><ol class="fx-s"><li><b>회색: 규칙과 부탁</b> 시스템 프롬프트와 사용자의 부탁은 그대로 둡니다.</li><li><b>왼쪽의 T1, T2, T3</b> 생각 → 행동 → 결과가 한 묶음입니다. 결과(Observation) 칸이 가장 깁니다.</li><li><b>분홍 칸</b> 오래된 T1과 T2를 LLM이 짧게 요약했습니다.</li><li><b>그 아래 검은 칸</b> 가장 최근인 T3은 줄이지 않고 그대로 둡니다. 지금 하는 일이기 때문입니다.</li></ol><dl class="fx-w"><div><dt>Compaction</dt><dd>눌러 줄이기</dd></div><div><dt>Raw Agent</dt><dd>줄이지 않은 것</dd></div><div><dt>LLM-Summary</dt><dd>LLM이 요약한 것</dd></div><div><dt>Reasoning</dt><dd>생각</dd></div><div><dt>Observation</dt><dd>결과</dd></div></dl><p class="fx-g"><b>그래서</b> 긴 회의에서 앞부분은 회의록 한 장으로 보고 방금 한 말은 그대로 기억하는 것과 같습니다. 요약에서 빠진 것은 <b>영영 잊습니다.</b></p><p class="fx-src"><a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=65" target="_blank" rel="noopener">6강 슬라이드 p.65</a></p></figcaption></figure>

### 4.2 지우기만 해도 될까?

코딩 에이전트의 기록을 재 보니, 토큰의 대부분이 **도구가 돌려준 결과**였습니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=66">p.66</a>

<figure class="pic">
<p class="lab">에이전트 기록에서 차지하는 토큰</p>
<div class="bars">
<div class="hot"><span>관찰(도구 결과)</span><span class="tr"><span style="width:83.9%"></span></span><span class="v">83.9%</span></div>
<div><span>생각</span><span class="tr"><span style="width:9.6%"></span></span><span class="v">9.6%</span></div>
<div><span>행동</span><span class="tr"><span style="width:6.5%"></span></span><span class="v">6.5%</span></div>
</div>
</figure>

그래서 <a class="term" href="#c-obsmask">관찰 마스킹</a>이 통합니다. 오래된 결과를 "생략됨"으로 바꾸기만 하는 방법입니다.

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">요약은 LLM을 또 불러야 해서 돈이 듭니다. 가리기는 부르지 않습니다. 둘을 나란히 시험했습니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=68" target="_blank" rel="noopener"><img src="/assets/img/cs329z/06/slides/p068.jpg" width="1280" height="720" alt="왼쪽으로 갈수록 싸고 위로 갈수록 잘 풉니다. 파란 세모(가리기)와 분홍 네모(LLM 요약)가 검은 점(그대로)보다 훨씬 싼데, 성적은 비슷합니다. 단순한 가리기가 비싼 요약에 밀리지 않습니다" loading="lazy"><i style="left:36.4%;top:85%">1</i><i style="left:44.4%;top:85%">2</i><i style="left:61.4%;top:85%">3</i><i style="left:11.4%;top:46%">4</i></a><figcaption><p class="fx-o">공들여 요약하지 않고 <b>오래된 결과를 가리기만 해도</b> 거의 똑같이 잘한다는 그래프입니다.</p><p class="fx-q">그래프 셋은 <b>서로 다른 모델</b>의 결과이고, 읽는 법은 같습니다. 가로는 비용, 세로는 성적이라 왼쪽 위가 좋은 자리입니다.</p><ol class="fx-s"><li><b>검은 점: 그대로 두기</b> 가장 비쌉니다. 세 그래프 모두 가장 오른쪽에 있습니다.</li><li><b>파란 세모: 결과만 가리기</b> 오래된 도구 결과를 "생략됨" 한마디로 바꿉니다. LLM을 부르지 않습니다.</li><li><b>분홍 네모: LLM으로 요약하기</b> 오래된 기록을 짧은 요약으로 바꿉니다.</li><li><b>첫 그래프에서 견주기</b> 세모와 네모는 비용이 절반쯤인데 성적은 검은 점보다 낮지 않습니다.</li></ol><dl class="fx-w"><div><dt>Observation Masking</dt><dd>결과 가리기</dd></div><div><dt>Solve Rate</dt><dd>푼 비율</dd></div><div><dt>Instance Cost</dt><dd>문제 하나에 든 돈</dd></div><div><dt>Raw Agent</dt><dd>줄이지 않은 것</dd></div><div><dt>Thinking</dt><dd>생각을 켠 것</dd></div></dl><p class="fx-g"><b>그래서</b> 단순한 가리기가 공들인 요약과 맞먹습니다. <b>쉬운 방법부터</b> 해 볼 만합니다. 가운데 그래프처럼 성적이 조금 떨어지는 경우도 있으니 재 봐야 합니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=68" target="_blank" rel="noopener">6강 슬라이드 p.68</a></p></figcaption></figure>

### 4.3 필요할 때 펼치기

도구와 설명서를 처음부터 다 넣을 필요는 없습니다. **이름과 한 줄 설명만** 먼저 보여 주고, 쓸 때 본문을 읽게 합니다. 이것을 점진적 공개라고 하고, <a class="term" href="#c-skill">스킬 파일</a>이 대표적인 예입니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=70">p.70</a>

<figure class="pic">
<div class="flow">
<div class="st"><b>늘 보임</b>"pdf: PDF를 다루는 법"<br><small>한 줄</small></div>
<div class="st c-plan"><b>필요하면</b>스킬 본문 읽기<br><small>몇 쪽</small></div>
<div class="st c-tool"><b>더 필요하면</b>딸린 문서와 코드<br><small>얼마든지</small></div>
</div>
</figure>

이 방법들은 함께 쓸 수 있습니다. 크게 묶으면 네 가지입니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=71">p.71~74</a>

<figure class="slide-fig fx"><a class="fx-i" href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=73" target="_blank" rel="noopener"><img src="/assets/img/cs329z/06/slides/p073.jpg" width="1280" height="720" alt="쓰기(밖에 적기), 고르기(필요한 것만 가져오기), 줄이기, 나누기. 네모는 LLM의 컨텍스트입니다" loading="lazy"><i style="left:2.4%;top:25%">1</i><i style="left:26.4%;top:25%">2</i><i style="left:51.4%;top:25%">3</i><i style="left:77.4%;top:25%">4</i></a><figcaption><p class="fx-o">모델이 한 번에 볼 수 있는 글이 한정돼 있으니, <b>밖에 적고, 골라 넣고, 줄이고, 나누자</b>는 정리표입니다.</p><p class="fx-q">묶음 안의 작은 네모들은 모두 "모델이 보는 창"이고, 화살표는 글이 <b>창 밖으로 나가는지, 안으로 들어오는지</b>를 뜻합니다.</p><ol class="fx-s"><li><b>빨강: 밖에 적기</b> 창에 두지 않고 바깥에 씁니다. 오래 남길 기억, 이번 일에만 쓰는 메모장, 상태 파일이 있습니다.</li><li><b>파랑: 골라 가져오기</b> 바깥의 도구 목록, 메모, 기억, 지식에서 지금 필요한 것만 꺼냅니다. RAG가 여기 들어갑니다.</li><li><b>초록: 줄이기</b> 요약하거나, 쓸모없는 것을 가위로 자릅니다.</li><li><b>주황: 나누기</b> 여러 창에 갈라 둡니다. 상태나 막아 둔 공간에 넣거나, 다른 에이전트에게 맡깁니다.</li></ol><dl class="fx-w"><div><dt>Write</dt><dd>쓰기</dd></div><div><dt>Select</dt><dd>고르기</dd></div><div><dt>Compress</dt><dd>줄이기</dd></div><div><dt>Isolate</dt><dd>떼어 놓기</dd></div><div><dt>Scratchpad</dt><dd>메모장</dd></div><div><dt>Long-term memories</dt><dd>오래 남길 기억</dd></div><div><dt>Trim</dt><dd>잘라 내기</dd></div></dl><p class="fx-g"><b>그래서</b> 좁은 책상에서 일하는 법과 같습니다. 서랍에 넣고, 필요한 것만 꺼내고, 요약하고, 옆 책상과 나눕니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=73" target="_blank" rel="noopener">6강 슬라이드 p.73</a></p></figcaption></figure>

## 5. 실제로 뜯어 보기: Pi

Pi는 일부러 작게 만든 하네스입니다. "네 일을 Pi에 맞추지 말고, Pi를 네 일에 맞춰라"가 표어입니다. 지금까지 본 패턴이 어디에 들어 있는지 찾아보겠습니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=76">p.76~83</a>

<figure class="pic">
<div class="cols">
<div class="box c-llm"><span class="bt">생각하는 법</span>ReAct 고리. 도구는 JSON으로 부릅니다.<small><a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=80">p.80</a></small></div>
<div class="box c-tool"><span class="bt">도구</span>읽기, 쓰기, 고치기, bash 네 개뿐.<small><a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=79">p.79</a></small></div>
<div class="box c-mem"><span class="bt">컨텍스트</span>이벤트 로그 + 스킬 파일 + 압축.<small><a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=81">p.81</a></small></div>
<div class="box c-env"><span class="bt">안전</span>허락을 묻지 않습니다. 늘 자동으로 실행한다고 보고 조심해야 합니다.<small><a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=82">p.82</a></small></div>
</div>
</figure>

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">Pi는 대화를 어떻게 적어 둘까요? 보통의 대화 기록은 한 줄로만 이어져서, 틀린 이야기도 계속 남아 뒤의 답을 흐립니다. Pi는 기록이 나뭇가지처럼 갈라질 수 있게 했습니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=80" target="_blank" rel="noopener"><img src="/assets/img/cs329z/06/slides/p080.jpg" width="1280" height="720" alt="Pi의 기록은 한 줄이 아니라 나무 모양입니다. 잘못 들었다 싶으면 앞의 점으로 돌아가 다른 가지를 만듭니다" loading="lazy"><i style="left:12.4%;top:65%">1</i><i style="left:31.4%;top:62%">2</i><i style="left:41.4%;top:70%">3</i></a><figcaption><p class="fx-o">대화가 잘못된 길로 들었을 때, <b>앞의 한 지점으로 돌아가 새로 갈라질 수 있게</b> 기록하자는 그림입니다.</p><p class="fx-q">점 하나가 말 한마디이고 왼쪽에서 오른쪽으로 이어집니다. 모델은 <b>지금 있는 가지의 말만</b> 읽습니다.</p><ol class="fx-s"><li><b>가운데 줄</b> 왼쪽에서 시작해 차례로 이어진 원래 대화입니다.</li><li><b>세 번째 점에서 위로</b> 여기까지 돌아가서 다른 말을 했습니다. 새 가지가 생깁니다.</li><li><b>네 번째 점에서 아래로</b> 또 다른 가지입니다. 앞의 세 점은 함께 쓰고 그 뒤만 다릅니다.</li></ol><dl class="fx-w"><div><dt>Agent Loop</dt><dd>생각하고 행동하는 고리</dd></div><div><dt>tree</dt><dd>나무 모양</dd></div><div><dt>prior branch</dt><dd>앞의 가지</dd></div><div><dt>thread</dt><dd>이어지는 대화</dd></div></dl><p class="fx-g"><b>그래서</b> 게임에서 앞의 저장 지점으로 돌아가 다른 길을 가 보는 것입니다. 잘못 든 길의 내용이 창을 더럽히지 않습니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=80" target="_blank" rel="noopener">6강 슬라이드 p.80</a></p></figcaption></figure>

서브에이전트, 허락 창, 계획 모드, 할 일 목록이 **없습니다.** 필요한 사람이 확장으로 붙입니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture06.pdf#page=78">p.78</a>

## 6. 마무리: 배운 내용과 용어 QnA

### 6.1 한눈에 다시 보기

<figure class="pic">
<div class="cols">
<div class="box c-plan"><span class="bt">워크플로 다섯 모양</span>이어 하기, 갈래 나누기, 나란히 하기, 지휘자와 일꾼, 만들고 평가하기</div>
<div class="box c-llm"><span class="bt">생각하고 행동하기</span>ReAct로 시작해 돌아보기, 코드로 행동하기, 계획 먼저로 발전</div>
<div class="box c-tool"><span class="bt">돌아보기의 조건</span>테스트나 검색 같은 바깥 증거가 있어야 나아집니다.</div>
<div class="box c-mem"><span class="bt">컨텍스트 두 원칙</span>지금 일에 집중하게, 하던 일은 이어지게</div>
<div class="box"><span class="bt">Pi</span>최소한만 넣고 나머지는 붙여 쓰게 한 예</div>
</div>
</figure>

### 6.2 배운 내용 QnA

답을 먼저 떠올려 보고 펼쳐 보세요.

<details class="qa"><summary><span class="qn">Q1</span>나란히 하기와 지휘자-일꾼은 무엇이 다른가요?</summary><div class="qa-a"><p>나란히 하기는 일을 어떻게 나눌지 코드가 미리 정해 둡니다. 지휘자-일꾼은 LLM이 문제를 보고 그 자리에서 몇 개로 나눌지 정합니다.</p></div></details>
<details class="qa"><summary><span class="qn">Q2</span>"만들고 평가하기"는 언제 쓰면 안 되나요?</summary><div class="qa-a"><p>무엇이 나쁜지 말로 설명하기 어렵거나, LLM이 그 지적을 정확히 할 수 없을 때입니다. 지적이 틀리면 돌 때마다 나빠질 수 있습니다.</p></div></details>
<details class="qa"><summary><span class="qn">Q3</span>혼자 답을 다시 보게 하면 왜 나빠질 수 있나요?</summary><div class="qa-a"><p>새 정보가 없으니 맞은 답도 의심해 바꿔 버리기 때문입니다. 테스트 결과나 검색처럼 바깥 증거가 있어야 합니다. 추론 모델 이전의 결과라는 점도 함께 기억해 두세요.</p></div></details>
<details class="qa"><summary><span class="qn">Q4</span>코드로 행동하면 무엇이 좋아지나요?</summary><div class="qa-a"><p>반복문과 이미 있는 함수를 쓸 수 있어, 여러 번 부를 일을 한 번에 끝냅니다. LLM을 부르는 횟수가 줄어 빠르고, 대부분의 모델에서 성공률도 높았습니다.</p></div></details>
<details class="qa"><summary><span class="qn">Q5</span>오래된 도구 결과를 그냥 가려도 성적이 유지되는 이유는?</summary><div class="qa-a"><p>기록의 약 84%가 도구 결과인데, 오래된 결과는 대개 다시 볼 일이 없습니다. 필요하면 도구를 다시 부르면 됩니다.</p></div></details>

### 6.3 용어 QnA

본문에서 누르면 열리던 설명을 모았습니다. 한 줄로 답해 본 뒤 펼쳐 보세요.

{% include concepts/wfagent.html %}
{% include concepts/orchworker.html %}
{% include concepts/react.html %}
{% include concepts/reflexion.html %}
{% include concepts/codeact.html %}
{% include concepts/planfirst.html %}
{% include concepts/ctxeng.html %}
{% include concepts/obsmask.html %}
{% include concepts/compaction.html %}
{% include concepts/skill.html %}
{% include concepts/eventlog.html %}
{% include concepts/llm.html %}
{% include concepts/kvcache.html %}
{% include concepts/cot.html %}
{% include concepts/rag.html %}
{% include concepts/hallucination.html %}

다음 7강은 "밖에 내려놓기"를 깊이 봅니다. 대화가 끝나도 **기억하는** 에이전트는 어떻게 만들까요?

## 참고문헌

1. Diyi Yang, Michael Ryan, John Yang (2026). *CS 329Z: Engineering AI Agents*, L06: Agent Design Patterns and Scaffolds, Stanford University. <https://cs329z.stanford.edu/>
2. Anthropic (2024), *Building Effective Agents*. <https://www.anthropic.com/engineering/building-effective-agents>
3. Shao et al. (2024), *STORM*. arXiv:2402.14207
4. Saad-Falcon et al. (2024), *Archon*. arXiv:2409.15254
5. Yao et al. (2022), *ReAct*. arXiv:2210.03629
6. Shinn et al. (2023), *Reflexion*. arXiv:2303.11366
7. Huang et al. (2023), *Large Language Models Cannot Self-Correct Reasoning Yet*. arXiv:2310.01798
8. Gou et al. (2023), *CRITIC*. arXiv:2305.11738
9. Wang et al. (2024), *Executable Code Actions Elicit Better LLM Agents* (CodeAct). arXiv:2402.01030
10. Xu et al. (2023), *ReWOO*. arXiv:2305.18323
11. Kim et al. (2023), *LLMCompiler*. arXiv:2312.04511
12. Packer et al. (2023), *MemGPT*. arXiv:2310.08560
13. *The Complexity Trap* (2025), 관찰 마스킹. arXiv:2508.21433
