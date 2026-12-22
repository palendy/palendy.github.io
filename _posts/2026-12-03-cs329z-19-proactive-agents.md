---
title: "먼저 다가오는 에이전트 — 언제 말을 걸고, 언제 가만히 있을까"
subtitle: "CS 329Z 19강 · 늘 깨어 있는 고리, 나를 아는 모델, 다음 행동 맞히기, 끼어들 때 정하기"
date: 2026-12-03 09:10:00 +0900
last_modified_at: 2026-12-22
categories: [lectures, personal-agents]
tags: [Proactive Agents, Personal Agents, GUM, Next Action Prediction, Mixed-Initiative, Privacy]
series: "Stanford CS 329Z 에이전트 엔지니어링"
lecture_no: 19
lecture_date: "2026-12-02 (수)"
part: "9부 · 코딩 에이전트와 능동형 에이전트"
deck: true
summary: "지금까지의 에이전트는 시켜야 움직였습니다. 마지막 강의는 시키기 전에 돕는 에이전트입니다. 도울 내용보다 어려운 것은 끼어들 때를 아는 것이고, 많이 알수록 잘 돕지만 그만큼 많이 드러납니다."
lesson: true
read_min: 23
---

<aside class="source-box"><p class="source-h">이 글은</p><p>Stanford CS 329Z 19강을 처음 배우는 사람의 눈높이로 다시 쓴 비공식 노트입니다. <a class="term" href="#c-llm">이렇게 표시된 용어</a>를 누르면 자세한 설명이 열리고, 닫으면 읽던 자리로 돌아옵니다. 옆에 붙인 쪽수를 누르면 원본 슬라이드가 열립니다.</p><table><tr><th>강의</th><td>Stanford <a href="https://cs329z.stanford.edu/" rel="noopener">CS 329Z: Engineering AI Agents</a> (2026 가을) · 19강 Proactive Agents</td></tr><tr><th>원본</th><td><a href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf" rel="noopener">19강 슬라이드 PDF</a></td></tr></table></aside>

<div class="tldr" markdown="1">
먼저 결론만

- 시켜야 움직이는 에이전트에서 **먼저 알아차리고 돕는 에이전트**로 옮겨 가고 있습니다.
- 이런 에이전트는 네 단계를 되풀이합니다. **보고, 나를 이해하고, 다음에 할 일을 맞히고, 도울지 정합니다.**
- 가장 어려운 것은 무엇을 도울지가 아니라 **언제 말을 걸지**입니다.
- 많이 알면 잘 돕고, 많이 알면 위험합니다. 나뿐 아니라 **내 화면에 비친 남**도 함께 드러납니다.
</div>

## 1. 왜 지금인가

지금까지의 에이전트는 시켜야 움직였습니다. 이번 강의는 시키지 않아도 먼저 나서는 에이전트입니다. 둘이 어떻게 다른지부터 봅니다.

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">존에게서 "10월 9일 3시에 스타벅스에서 만나자"는 메일이 왔습니다. 이 약속을 일정에 넣는 일을 두 에이전트가 어떻게 하는지 견줘 보겠습니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=7" target="_blank" rel="noopener"><img src="/assets/img/cs329z/19/slides/p007.jpg" width="1280" height="721" alt="John에게 만나자는 메일이 왔습니다. 왼쪽은 사용자가 &quot;일정 잡아 줘&quot;라고 해야 움직이고, 오른쪽은 에이전트가 먼저 &quot;일정에 넣을까요?&quot;라고 묻습니다" loading="lazy"><i style="left:18.4%;top:28%">1</i><i style="left:5.4%;top:48%">2</i><i style="left:45.4%;top:45%">3</i><i style="left:54.4%;top:67%">4</i></a><figcaption><p class="fx-o">하는 일은 같지만 <b>누가 먼저 말을 꺼내는지</b>가 다릅니다.</p><p class="fx-q">왼쪽과 오른쪽 모두 위에서 아래로 읽습니다. 메일이 온 다음 <b>첫마디를 누가 하는지</b> 보세요.</p><ol class="fx-s"><li><b>메일이 옴</b> 존이 "10월 9일 3시에 스타벅스에서 만나자"고 합니다. 여기까지는 둘 다 같습니다.</li><li><b>왼쪽: 시키면 하는 에이전트</b> 사용자가 먼저 "일정 좀 잡아 줘"라고 말합니다. 그제야 "네, 넣겠습니다" 합니다.</li><li><b>오른쪽: 먼저 나서는 에이전트</b> 에이전트가 메일을 보고 먼저 묻습니다. "일정 잡는 것을 도와드릴까요?"</li><li><b>사용자는 허락만 함</b> "응, 잡아 줘!" 한마디면 됩니다.</li></ol><dl class="fx-w"><div><dt>Reactive</dt><dd>시켜야 움직이는</dd></div><div><dt>Proactive</dt><dd>먼저 나서는</dd></div><div><dt>Environment Observation</dt><dd>주변에서 본 것</dd></div><div><dt>after receiving instruction</dt><dd>지시를 받은 뒤</dd></div><div><dt>Self-initiating</dt><dd>스스로 시작하는</dd></div></dl><p class="fx-g"><b>그래서</b> 일을 하는 능력은 같습니다. 달라진 것은 <b>시작하는 사람</b>입니다. 그래서 "언제 말을 걸까"라는 새 문제가 생깁니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=7" target="_blank" rel="noopener">19강 슬라이드 p.7</a></p></figcaption></figure>

<figure class="pic">
<div class="cols">
<div class="box"><span class="bt">시켜야 움직임</span>지시를 기다림<br>하나하나 다 말해야 함<br>나를 잘 모름</div>
<div class="box c-hot"><span class="bt">먼저 움직임</span>필요를 미리 알아챔<br>말하지 않은 것을 채움<br>나를 점점 더 잘 앎</div>
</div>
<figcaption><a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=6">p.6</a></figcaption>
</figure>

2026년 한 해에만 OpenClaw, Perplexity, Google, Apple, OpenAI, Anthropic 등이 이런 개인 에이전트를 잇달아 내놓았습니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=4">p.4</a>

<figure class="pic">
<div class="cols three">
<div class="box c-llm"><span class="bt">뜻을 잘 읽음</span>모델이 좋아짐</div>
<div class="box c-plan"><span class="bt">긴 일이 됨</span>여러 시간</div>
<div class="box"><span class="bt">싸짐</span>뒤에서 늘 돌려도 됨</div>
<div class="box c-tool"><span class="bt">닿을 곳이 생김</span><a class="term" href="#c-mcp">MCP</a>로 메일과 일정</div>
<div class="box c-mem"><span class="bt">기억이 이어짐</span>어제 일을 앎</div>
</div>
<figcaption>다섯 가지가 함께 갖춰졌습니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=5">p.5</a></figcaption>
</figure>

### 1.1 생각은 오래됐다

<ul class="timeline">
  <li class="era"><span class="when">1970년</span><span class="era-name">좋은 조절기 정리</span><span class="why">무언가를 잘 다루려면 그것의 모형을 품고 있어야 한다</span></li>
  <li class="era"><span class="when">1979년</span><span class="era-name">사용자 모형</span><span class="why">컴퓨터가 쓰는 사람을 짐작해 맞추기<br><b>막힌 곳:</b> 손으로 쓴 규칙뿐</span></li>
  <li class="era"><span class="when">1993년</span><span class="era-name">인터페이스 에이전트</span><span class="why">내 일정 처리를 보고 배워, 자신 있으면 제안<br><b>막힌 곳:</b> 한 프로그램 안에서만</span></li>
  <li class="era"><span class="when">1997년</span><span class="era-name">클리피</span><span class="why">"편지를 쓰시나 봐요?"<br><b>막힌 곳:</b> 틀린 때에 끼어들어 미움받음</span></li>
  <li class="era"><span class="when">1999년</span><span class="era-name">섞어 주도하기</span><span class="why">끼어들 때를 <b>이득과 손해로 계산</b><br><b>막힌 곳:</b> 사람을 아는 자료가 모자람</span></li>
</ul>

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">위에서 본 1993년의 인터페이스 에이전트가 실제로 어떻게 생겼는지 보겠습니다. 회의 일정을 대신 관리해 주는 프로그램입니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=11" target="_blank" rel="noopener"><img src="/assets/img/cs329z/19/slides/p011.jpg" width="1280" height="721" alt="1993년의 일정 도우미입니다. 오른쪽 위의 얼굴이 도우미입니다. 자신이 있으면 &quot;이렇게 하실 거죠?&quot;라고 묻습니다. 30년 전에 이미 있던 생각입니다" loading="lazy"><i style="left:4.4%;top:19%">1</i><i style="left:36.4%;top:19%">2</i><i style="left:58.4%;top:21%">3</i><i style="left:78.4%;top:32%">4</i></a><figcaption><p class="fx-o">지켜보며 배우다가, <b>얼마나 자신 있는지와 함께</b> 제안하는 도우미입니다.</p><p class="fx-q">왼쪽은 지켜보는 때, 오른쪽은 회의 초대가 왔을 때의 화면입니다.</p><ol class="fx-s"><li><b>왼쪽: 평소</b> 달력을 쓰는 모습을 도우미가 말없이 지켜보며 외웁니다.</li><li><b>오른쪽 위의 얼굴</b> 도우미의 표정입니다. 지금은 지켜보는 중입니다.</li><li><b>오른쪽: 초대가 옴</b> 캘빈이 1시간 반짜리 회의에 초대했습니다.</li><li><b>도우미의 제안</b> "수락하실 것 같아요"라는 짐작과 함께 <b>얼마나 자신 있는지</b> 숫자로 보여 줍니다.</li></ol><dl class="fx-w"><div><dt>Interface agents</dt><dd>화면에서 돕는 도우미</dd></div><div><dt>Invitation</dt><dd>초대</dd></div><div><dt>accept</dt><dd>수락</dd></div><div><dt>confidence</dt><dd>자신 있는 정도</dd></div><div><dt>suggest or act</dt><dd>제안하거나 대신 하기</dd></div></dl><p class="fx-g"><b>그래서</b> 자신이 없으면 가만히 있고, 조금 있으면 제안하고, 아주 있으면 대신 합니다. <b>자신감에 따라 나서는 정도를 바꾸는</b> 생각은 지금도 그대로 씁니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=11" target="_blank" rel="noopener">19강 슬라이드 p.11</a></p></figcaption></figure>

## 2. 네 단계 고리

<figure class="pic">
<div class="flow">
<div class="st c-llm"><b>보기</b>화면, 메일, 일정</div>
<div class="st c-mem"><b>이해하기</b>좋아하는 것, 버릇</div>
<div class="st c-plan"><b>맞히기</b>다음에 할 일</div>
<div class="st hot"><b>돕기</b>도울지, 언제, 어떻게</div>
</div>
<figcaption>도운 뒤의 반응을 보고 처음으로 돌아갑니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=15">p.15</a></figcaption>
</figure>

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">이 고리를 에이전트의 구조로 그리면 어떻게 될까요? 1강에서 본 에이전트에 무엇을 더해야 하는지 보겠습니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=16" target="_blank" rel="noopener"><img src="/assets/img/cs329z/19/slides/p016.jpg" width="1280" height="721" alt="1강의 에이전트에 주황색 세 칸이 더해졌습니다. 깨우는 것(Trigger), 끼어들지 정하는 문(Interrupt gate), 반응을 배우는 것(Feedback)입니다" loading="lazy"><i style="left:3.4%;top:24%">1</i><i style="left:3.4%;top:53%">2</i><i style="left:3.4%;top:83%">3</i><i style="left:3.4%;top:38%">4</i></a><figcaption><p class="fx-o">늘 보던 에이전트에 <b>깨우는 것, 끼어들지 정하는 문, 반응에서 배우기</b>가 더해졌습니다.</p><p class="fx-q">주황색 세 칸이 새로 더한 것입니다. 나머지는 이미 아는 칸이니 주황색부터 보세요.</p><ol class="fx-s"><li><b>새 칸 1: 깨우는 것</b> 새 메일이나 정해 둔 시각이 에이전트를 깨웁니다. 사람이 말을 걸지 않아도 시작됩니다.</li><li><b>새 칸 2: 끼어들지 정하는 문</b> 도울 거리를 찾았어도 <b>지금 말할까, 참을까</b>를 정합니다.</li><li><b>새 칸 3: 반응에서 배우기</b> 제안을 받아들였는지 물리쳤는지를 기억에 적어 다음에 씁니다.</li><li><b>이미 알던 칸들</b> 화면과 일정을 보고, 버릇을 기억하고, 다음 제안을 짐작하고, 도구를 씁니다.</li></ol><dl class="fx-w"><div><dt>Trigger</dt><dd>깨우는 것</dd></div><div><dt>Interrupt gate</dt><dd>끼어들지 정하는 문</dd></div><div><dt>Feedback</dt><dd>반응</dd></div><div><dt>Environment</dt><dd>보는 것</dd></div><div><dt>Memory</dt><dd>기억</dd></div><div><dt>Planning & Reasoning</dt><dd>계획과 생각</dd></div><div><dt>daily briefs</dt><dd>하루 요약</dd></div></dl><p class="fx-g"><b>그래서</b> 가장 중요한 칸은 가운데 <b>문</b>입니다. 이것이 없으면 쉴 새 없이 말을 거는 귀찮은 도우미가 됩니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=16" target="_blank" rel="noopener">19강 슬라이드 p.16</a></p></figcaption></figure>

## 3. 보기: 늘 깨어 있는 고리

"늘 깨어 있다"는 모델이 24시간 돈다는 뜻이 아닙니다. 모델은 부를 때마다 돈이 들기 때문입니다.

<figure class="slide-fig fx"><a class="fx-i" href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=19" target="_blank" rel="noopener"><img src="/assets/img/cs329z/19/slides/p019.jpg" width="1280" height="721" alt="회색은 자는 시간(돈이 안 듭니다), 주황은 잠깐 깬 시간입니다. 일이 생기면 깨어나 기억을 읽고, 일하고, 적어 두고, 다시 잡니다" loading="lazy"><i style="left:18.4%;top:43%">1</i><i style="left:31.4%;top:32%">2</i><i style="left:3.4%;top:60%">3</i><i style="left:3.4%;top:84%">4</i></a><figcaption><p class="fx-o">늘 켜져 있는 것 같지만 사실 <b>대부분 자고 있고</b>, 소식이 올 때만 잠깐 깨어납니다.</p><p class="fx-q">위의 긴 띠가 시간입니다. 색이 바뀌는 곳이 깨어나는 때이고, 그 짧은 순간을 아래에 크게 펼쳐 놓았습니다.</p><ol class="fx-s"><li><b>회색: 자는 시간</b> 모델을 부르지 않으니 돈이 들지 않습니다.</li><li><b>주황: 깨우는 신호</b> 새 메일 같은 소식이 도착합니다.</li><li><b>아래: 깨어 있는 짧은 시간</b> 네 걸음입니다. 소식이 옴, 새 대화를 엶, 에이전트가 일함, 결과를 적음.</li><li><b>맨 아래: 저장해 둔 것</b> 깰 때 읽고 잘 때 적습니다. 그래서 앞에 한 일을 이어 갑니다.</li></ol><dl class="fx-w"><div><dt>Always-On</dt><dd>늘 켜진</dd></div><div><dt>webhook</dt><dd>새 소식을 알려 주는 신호</dd></div><div><dt>Asleep, no tokens spent</dt><dd>자는 중, 비용 없음</dd></div><div><dt>Run</dt><dd>한 번 깨어 일하기</dd></div><div><dt>Stored state</dt><dd>저장해 둔 것</dd></div><div><dt>Carries over between runs</dt><dd>다음번까지 이어짐</dd></div></dl><p class="fx-g"><b>그래서</b> 밤새 깨어 있는 경비원이 아니라, <b>초인종이 울리면 일어나 수첩부터 읽는</b> 경비원입니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=19" target="_blank" rel="noopener">19강 슬라이드 p.19</a></p></figcaption></figure>

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">자다가 깨서 일하고 다시 자려면 부품이 몇 개 필요합니다. 소식을 쌓아 둘 곳, 깨워 줄 알람, 기억을 적어 둘 곳입니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=20" target="_blank" rel="noopener"><img src="/assets/img/cs329z/19/slides/p020.jpg" width="1280" height="721" alt="왼쪽에서 알람이나 새 소식이 들어와 가운데에서 한 번 일합니다. 도구를 쓸 때마다 권한을 확인하고, 오른쪽으로 답을 보내거나 아무 말도 하지 않습니다" loading="lazy"><i style="left:6.4%;top:58%">1</i><i style="left:6.4%;top:40%">2</i><i style="left:26.4%;top:58%">3</i><i style="left:23.4%;top:76%">4</i><i style="left:51.4%;top:58%">5</i><i style="left:28.4%;top:90%">6</i></a><figcaption><p class="fx-o">소식이 들어와 일하고 답이 나가며, 그 반응이 <b>다시 소식이 되어</b> 돌아옵니다.</p><p class="fx-q">왼쪽에서 들어와 오른쪽으로 나갑니다. 번호를 따라간 뒤 맨 아래의 긴 화살표를 보세요.</p><ol class="fx-s"><li><b>소식함</b> 새 소식이 모두 이곳에 쌓입니다.</li><li><b>알람</b> 정한 시각이 되면 소식함에 한 줄을 넣습니다. "내일 다시 확인" 같은 일입니다.</li><li><b>한 번 일하기</b> 소식을 꺼내 일합니다. 필요하면 알람을 새로 맞춥니다.</li><li><b>기억과 권한</b> 배운 것을 읽고 씁니다. 도구를 쓸 때마다 <b>해도 되는 일인지</b> 확인합니다.</li><li><b>보낼 함</b> 사용자에게 보내거나, <b>아무 말도 하지 않습니다.</b></li><li><b>맨 아래 긴 화살표</b> 사용자의 대답이 다시 소식함으로 들어가 고리가 이어집니다.</li></ol><dl class="fx-w"><div><dt>Timers</dt><dd>알람</dd></div><div><dt>Event inbox</dt><dd>소식함</dd></div><div><dt>A run</dt><dd>한 번 일하기</dd></div><div><dt>Outbox</dt><dd>보낼 함</dd></div><div><dt>Permissions</dt><dd>권한</dd></div><div><dt>Sets a follow-up</dt><dd>다음 할 일 맞추기</dd></div><div><dt>says nothing</dt><dd>말하지 않음</dd></div></dl><p class="fx-g"><b>그래서</b> 1강의 고리는 일이 끝나면 멈췄습니다. 여기서는 한 번 한 번은 짧지만 <b>고리는 끝나지 않습니다.</b></p><p class="fx-src"><a href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=20" target="_blank" rel="noopener">19강 슬라이드 p.20</a></p></figcaption></figure>

| | OpenClaw | Anthropic | GUM |
|---|---|---|---|
| 깨우는 것 | 메시지, 예약 | 일어난 일, 타이머 | 화면에서 하는 일 |
| 기억 | 글 파일 | 기억 파일 | 나에 대한 짐작 + 자신 있는 정도 |
| 하는 일 | 스킬, MCP | 허락된 도구 | 제안 |

<a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=22">p.22</a>

## 4. 이해하기: 나를 아는 모델

<a class="term" href="#c-gum">GUM</a>(2025)은 화면을 보고 나에 대한 **짐작**을 쌓습니다. 짐작마다 얼마나 자신 있는지 점수를 붙입니다.

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">어떤 교수의 화면을 지켜본다고 해 봅시다. 메시지, 쓰고 있는 논문, 학교 홈페이지가 차례로 지나갑니다. GUM은 여기서 이 사람에 대한 짐작을 만들고, 도울 거리를 찾습니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=24" target="_blank" rel="noopener"><img src="/assets/img/cs329z/19/slides/p024.jpg" width="1280" height="721" alt="위에서 화면을 봅니다. 가운데가 짐작입니다. &quot;발표 자료를 미루고 있다 0.6&quot;, &quot;스탠퍼드 교수다 1.0&quot;. 이것을 엮어 아래에서 &quot;학생에게 보낼 메시지를 써 뒀어요&quot;라고 제안합니다" loading="lazy"><i style="left:2.2%;top:11%">1</i><i style="left:2.2%;top:54%">2</i><i style="left:38.4%;top:83%">3</i></a><figcaption><p class="fx-o"><b>본 것</b>에서 <b>짐작</b>이 나오고, 짐작 여럿이 모여 <b>제안</b>이 됩니다.</p><p class="fx-q">위에서 아래로 봅니다. 가운데 짐작에 붙은 숫자는 자신 있는 정도이고, 1에 가까울수록 확신합니다.</p><ol class="fx-s"><li><b>위: 본 것</b> "발표 자료 어디 있어요?"라는 메시지, 쓰고 있는 논문, 학교 홈페이지입니다.</li><li><b>가운데: 짐작과 자신감</b> "발표 자료를 미루고 있다 0.6", "스탠퍼드 교수다 1.0". 숫자가 1에 가까울수록 확신합니다.</li><li><b>아래: 제안</b> "학생 오마르에게 보낼 메시지를 써 뒀어요. 보내면 발표 자료를 마무리해 줄 거예요."</li></ol><dl class="fx-w"><div><dt>Observations</dt><dd>본 것</dd></div><div><dt>Propositions</dt><dd>짐작한 문장</dd></div><div><dt>Confidence</dt><dd>자신 있는 정도</dd></div><div><dt>Suggestions</dt><dd>제안</dd></div><div><dt>Procrastinated</dt><dd>미뤘다</dd></div><div><dt>multimodal</dt><dd>글과 그림이 섞인</dd></div><div><dt>GUM</dt><dd>사용자를 이해한 내용의 모음</dd></div></dl><p class="fx-g"><b>그래서</b> 짐작 셋을 <b>엮어야</b> 이 제안이 나옵니다. 자료를 미뤘고, 교수이고, 학생과 함께 일한다는 것을 모두 알아야 합니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=24" target="_blank" rel="noopener">19강 슬라이드 p.24</a></p></figcaption></figure>

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">짐작은 한 번 하고 끝이 아닙니다. 새로운 것을 볼 때마다 예전 짐작이 맞았는지 다시 따집니다. 그 과정입니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=25" target="_blank" rel="noopener"><img src="/assets/img/cs329z/19/slides/p025.jpg" width="1280" height="721" alt="새 짐작이 생기면 비슷한 것을 찾아 고치거나 합칩니다. 은행 잔고 같은 화면은 처음부터 빼 버립니다(빨간 ✕). 7강의 기억 관리와 같습니다" loading="lazy"><i style="left:4.4%;top:21%">1</i><i style="left:5.4%;top:56%">2</i><i style="left:30.4%;top:44%">3</i><i style="left:56.4%;top:44%">4</i></a><figcaption><p class="fx-o">짐작을 <b>쌓기만 하지 않고, 새로 본 것에 맞춰 고칩니다.</b></p><p class="fx-q">번호대로 네 걸음입니다. 마지막 걸음에서 숫자가 어떻게 바뀌는지 보세요.</p><ol class="fx-s"><li><b>보고 거르기</b> 화면을 글로 옮깁니다. 은행 잔고처럼 사사로운 화면은 처음부터 <b>버립니다</b>(빨간 ✕).</li><li><b>짐작하기</b> "발표 자료를 미루고 있다 0.7"</li><li><b>비슷한 것 찾기</b> 전에 해 둔 짐작 가운데 관련 있는 것을 꺼냅니다.</li><li><b>고치기</b> 새로 본 것에 맞춰 자신감을 바꿉니다. 0.5였던 것이 0.7로 오르고, 0.8은 0.4로 떨어졌습니다. 겹치는 것은 하나로 합칩니다.</li></ol><dl class="fx-w"><div><dt>Observe and Audit</dt><dd>보고 거르기</dd></div><div><dt>Propose</dt><dd>짐작하기</dd></div><div><dt>Retrieve</dt><dd>찾기</dd></div><div><dt>Revise</dt><dd>고치기</dd></div><div><dt>contextual integrity</dt><dd>정보가 원래 자리에 맞게 흐르는지 보는 기준</dd></div><div><dt>Duplicate merged</dt><dd>겹쳐서 합침</dd></div></dl><p class="fx-g"><b>그래서</b> 7강의 기억 관리와 같습니다. 쌓기만 하지 않고 <b>고치고 합쳐야</b> 쓸모가 있습니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=25" target="_blank" rel="noopener">19강 슬라이드 p.25</a></p></figcaption></figure>

얼마나 맞을까요? 18명의 메일 3,600통으로 해 보니 짐작의 **76.2%가 맞았습니다.** 그리고 자기 점수보다 실제로 더 많이 맞는, 조심스러운 편이었습니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=28">p.28</a>

제안이 쓸모 있었다는 답은 46%였습니다. 반 가까이 쓸모 있지만, 반 넘게는 그렇지 않았다는 뜻이기도 합니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=29">p.29</a>

## 5. 맞히기: 다음에 무엇을 할까

문장의 다음 단어를 맞히며 언어를 배웠듯, **다음 행동**을 맞히며 사람을 배웁니다.

<figure class="pic">
<div class="cols">
<div class="box c-llm"><span class="bt">언어 모델</span>"비가 와서 ___" → 우산<small>정답은 뒤에 나오는 글</small></div>
<div class="box c-mem"><span class="bt"><a class="term" href="#c-nap">다음 행동 예측</a></span>메일 확인 → 심사평 읽기 → ___<small>정답은 <b>조금 뒤의 나</b></small></div>
</div>
</figure>

그래서 따로 채점할 사람이 없어도 됩니다. **기다리면 정답이 나옵니다.** <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=32">p.32~36</a>

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">메일을 열고 논문 심사평을 읽은 사람이 다음에 무엇을 할까요? LongNAP은 이런 문제를 화면 기록에서 스스로 만들어 풀며 배웁니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=35" target="_blank" rel="noopener"><img src="/assets/img/cs329z/19/slides/p035.jpg" width="1280" height="721" alt="왼쪽에서 메일을 보고 심사평을 읽었습니다. 과거의 버릇을 떠올려 &quot;공저자에게 연락하고 실험을 볼 것&quot;이라고 짐작합니다. 오른쪽 후보들은 실제로 한 일과 비교해 점수를 받습니다" loading="lazy"><i style="left:2.4%;top:23%">1</i><i style="left:37.4%;top:42%">2</i><i style="left:64.4%;top:23%">3</i><i style="left:64.4%;top:38%">4</i></a><figcaption><p class="fx-o">지난 일을 보고 다음을 짐작한 뒤, <b>실제로 한 일과 견줘</b> 점수를 받습니다.</p><p class="fx-q">왼쪽이 과거, 오른쪽이 앞날입니다. 번호대로 보고, 마지막에 짐작마다 점수가 어떻게 다른지 보세요.</p><ol class="fx-s"><li><b>지난 일</b> 메일을 열고 논문 심사평을 읽었습니다. 아침저녁으로 메일을 보고, 심사평은 늘 함께 쓴 사람들과 나누는 버릇도 압니다.</li><li><b>생각</b> "버릇대로라면 공저자들에게 연락해 일을 나누고, 어떤 실험이 끝났는지 볼 것이다."</li><li><b>실제로 한 일</b> 실험 기록을 열고, 함께 일하는 사람들에게 메시지를 보냈습니다. 이것이 <b>정답</b>입니다.</li><li><b>짐작들의 점수</b> 후보 1 "지도교수에게 메시지"는 정답과 비슷해 0.81점, "컴퓨터를 끈다"는 0.34점, "유튜브를 본다"는 0점입니다.</li></ol><dl class="fx-w"><div><dt>Past Context</dt><dd>지난 일</dd></div><div><dt>Future Actions</dt><dd>앞으로 할 일</dd></div><div><dt>Reasoning</dt><dd>생각</dd></div><div><dt>Candidate</dt><dd>후보</dd></div><div><dt>reward</dt><dd>점수</dd></div><div><dt>WandB</dt><dd>실험 기록을 보는 사이트</dd></div><div><dt>collaborators</dt><dd>함께 일하는 사람들</dd></div></dl><p class="fx-g"><b>그래서</b> 따로 정답을 만들 필요가 없습니다. <b>조금 기다리면</b> 사용자가 실제로 한 일이 정답이 됩니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=35" target="_blank" rel="noopener">19강 슬라이드 p.35</a></p></figcaption></figure>

1,800시간의 화면 사용, 190만 장의 화면으로 배웠고, 비교한 방법보다 **39.4%** 나았습니다. 버릇이 뚜렷한 사람일수록 잘 맞았습니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=34">p.34</a> <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=37">p.37</a>

## 6. 돕기: 끼어들까, 말까

### 6.1 이득과 손해

도울 거리를 찾았어도 지금 말할지는 따로 정해야 합니다. 말을 걸거나 참거나, 그것이 맞았거나 틀렸거나, 모두 네 가지 경우가 있습니다.

<figure class="pic">
<div class="cols">
<div class="box c-tool"><span class="bt">맞는 제안을 함</span>도움이 됨 (이득)</div>
<div class="box c-bad"><span class="bt">틀린 제안을 함</span>방해됨 (손해)</div>
<div class="box c-env"><span class="bt">필요했는데 말 안 함</span>놓침 (손해)</div>
<div class="box"><span class="bt">필요 없어서 말 안 함</span>아무 일 없음</div>
</div>
</figure>

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">이제 언제 말을 걸지 정해 봅시다. 말을 걸었을 때 <b>기대되는 이득</b>과 참았을 때 <b>기대되는 손해</b>를 견주면 됩니다. 이것을 식으로 쓰면 어려워 보이지만 뜻은 하나입니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=27" target="_blank" rel="noopener"><img src="/assets/img/cs329z/19/slides/p027.jpg" width="1280" height="721" alt="오른쪽 위가 그 유명한 클리피입니다. 식은 어려워 보이지만 뜻은 하나입니다. 말 걸 때 기대되는 이득이 가만있을 때보다 크면 말을 건다" loading="lazy"><i style="left:8.4%;top:30%">1</i><i style="left:17.4%;top:58%">2</i><i style="left:38.4%;top:58%">3</i><i style="left:65.4%;top:58%">4</i><i style="left:38.4%;top:82%">5</i><i style="left:78.4%;top:18%">6</i></a><figcaption><p class="fx-o">"말할 때 얻는 것이 참을 때보다 크면 말한다"를 적은 식입니다.</p><p class="fx-q">맨 윗줄이 전체 규칙이고, 아래는 거기에 들어가는 값의 풀이입니다. 식은 읽지 않아도 되니 <b>색깔별로 무엇을 뜻하는지</b>만 보세요.</p><ol class="fx-s"><li><b>맨 윗줄: 규칙</b> 왼쪽이 '말을 걸었을 때', 오른쪽이 '참았을 때' 기대되는 값입니다.</li><li><b>노랑: 도움이 될 확률</b> 이 제안이 쓸모 있을 자신감입니다.</li><li><b>초록: 도움이 됐을 때 얻는 것</b> 덜어 준 수고입니다.</li><li><b>빨강: 쓸데없이 말 건 손해</b> 집중을 깨뜨린 값입니다.</li><li><b>아래 빨강: 참아서 놓친 손해</b> 꼭 필요한 말을 하지 않은 값입니다.</li><li><b>오른쪽 위: 클리피</b> 옛 워드 프로그램의 도우미입니다. 이 계산 없이 아무 때나 끼어들어 미움을 샀습니다.</li></ol><dl class="fx-w"><div><dt>E[U]</dt><dd>기대되는 이득</dd></div><div><dt>interrupt</dt><dd>끼어들기</dd></div><div><dt>¬</dt><dd>아니다, 여기서는 '참기'</dd></div><div><dt>P</dt><dd>확률</dd></div><div><dt>B</dt><dd>이득</dd></div><div><dt>C</dt><dd>손해</dd></div><div><dt>false positive</dt><dd>쓸데없는 제안</dd></div><div><dt>false negative</dt><dd>놓친 제안</dd></div></dl><p class="fx-g"><b>그래서</b> 숫자를 넣어 보겠습니다(해설용). 도움이 될 확률 0.3, 이득 10, 방해 손해 5, 놓친 손해 2라고 합시다. 말하면 0.3×10 − 0.7×5 = <b>−0.5</b>, 참으면 −0.3×2 = <b>−0.6</b>입니다. 아슬아슬하게 말하는 쪽이 낫습니다. 회의 중이라 방해 손해가 6이 되면 참는 쪽이 낫습니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=27" target="_blank" rel="noopener">19강 슬라이드 p.27</a></p></figcaption></figure>

이 규칙을 정리하면 **얼마나 자신 있을 때부터 말할지**가 나옵니다. 문턱은 방해 손해를 셋의 합으로 나눈 값입니다(해설용 숫자). 이득 5, 방해 3, 놓침 1이라면 **3 ÷ (5+3+1) = 33%** 넘게 자신 있을 때 말을 겁니다. 회의 중이라 방해가 12로 커지면 문턱은 **67%**로 올라갑니다.

<figure class="pic">
<svg viewBox="0 0 440 180" role="img" aria-label="보통 때는 33퍼센트부터, 회의 중에는 67퍼센트부터 말을 건다"><text x="20" y="42">보통 때</text><rect x="110" y="24" width="99" height="28" rx="6" fill="#dfe5f0"/><rect x="209" y="24" width="201" height="28" rx="6" fill="#1f5eff"/><text class="s" x="159" y="43" text-anchor="middle">가만히</text><text x="310" y="43" text-anchor="middle" style="fill:#fff">말 걸기</text><text x="20" y="102">회의 중</text><rect x="110" y="84" width="201" height="28" rx="6" fill="#dfe5f0"/><rect x="311" y="84" width="99" height="28" rx="6" fill="#1f5eff"/><text class="s" x="210" y="103" text-anchor="middle">가만히</text><text x="360" y="103" text-anchor="middle" style="fill:#fff">말 걸기</text><path class="ln" d="M110 135 H410"/><text class="s" x="110" y="153" text-anchor="middle">0%</text><text class="s" x="209" y="153" text-anchor="middle">33%</text><text class="s" x="311" y="153" text-anchor="middle">67%</text><text class="s" x="410" y="153" text-anchor="middle">100%</text><text class="s" x="260" y="174" text-anchor="middle">쓸모 있을 거라는 자신</text></svg>
</figure>

### 6.2 어떻게 채점하나

<figure class="pic">
<div class="cols">
<div class="box c-hot"><span class="bt">때</span>언제 말 걸고 언제 조용할까</div>
<div class="box c-llm"><span class="bt">내용</span>무엇을 제안할까</div>
<div class="box c-env"><span class="bt">선</span>무엇은 말하면 안 되나</div>
<div class="box c-tool"><span class="bt">결과</span>일이 끝났나, 마음에 들었나</div>
</div>
<figcaption><a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=40">p.40</a></figcaption>
</figure>

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">이 가운데 "때"를 잰 결과입니다. 모델들에게 여러 상황을 보여 주고 <b>지금 도와야 하는지</b> 맞히게 했습니다. 필요할 때 나섰는지와, 필요 없을 때 참았는지를 따로 셌습니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=43" target="_blank" rel="noopener"><img src="/assets/img/cs329z/19/slides/p043.jpg" width="1280" height="721" alt="False-Alarm이 필요 없는데 말 건 비율입니다. 가장 좋은 모델도 약 50%입니다. Recall이 100%에 가까운 것은 필요할 때 다 말했다는 뜻이지만, 아무 때나 말했기 때문이기도 합니다" loading="lazy"><i style="left:30.4%;top:27%">1</i><i style="left:41.4%;top:27%">2</i><i style="left:68.4%;top:27%">3</i><i style="left:4.4%;top:65%">4</i></a><figcaption><p class="fx-o">모델들은 필요한 때를 거의 놓치지 않지만, <b>필요 없을 때도 자꾸 나섭니다.</b></p><p class="fx-q">한 줄이 모델 하나입니다. 칸 이름 옆의 화살표가 ↑면 높을수록, ↓면 낮을수록 좋습니다.</p><ol class="fx-s"><li><b>Recall: 필요할 때 나섰나</b> 대부분 98%가 넘습니다. 거의 놓치지 않습니다.</li><li><b>Precision: 나섰을 때 필요했나</b> 50%가 안 됩니다. 두 번에 한 번은 쓸데없는 말입니다.</li><li><b>False-Alarm: 헛나선 비율</b> 가장 나은 모델도 약 50%입니다.</li><li><b>이름에 Proactive가 붙은 줄</b> 나설 때를 따로 가르친 모델입니다. 작은 모델인데도 종합 점수(F1)가 66%로 가장 높습니다.</li></ol><dl class="fx-w"><div><dt>Recall</dt><dd>놓치지 않은 비율</dd></div><div><dt>Precision</dt><dd>헛짚지 않은 비율</dd></div><div><dt>Accuracy</dt><dd>맞힌 비율</dd></div><div><dt>False-Alarm</dt><dd>헛나섬</dd></div><div><dt>F1-Score</dt><dd>앞의 둘을 합친 점수</dd></div><div><dt>Proprietary</dt><dd>회사가 공개하지 않은</dd></div><div><dt>Open-source</dt><dd>공개된</dd></div></dl><p class="fx-g"><b>그래서</b> 화재경보기에 견주면, 불은 다 알리지만 <b>토스트를 구워도 울립니다.</b> 필요할 때 나서는 것보다 <b>참는 것</b>이 훨씬 어렵습니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=43" target="_blank" rel="noopener">19강 슬라이드 p.43</a></p></figcaption></figure>

모델들은 말을 **너무 많이** 겁니다. 도와주려는 마음이 앞서는 것입니다.

### 6.3 사례: 코코

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">코코는 논문 쓰기 같은 일을 곁에서 돕는 에이전트입니다. 늘 지켜보려면 싸고 작아야 하고, 일을 잘하려면 크고 똑똑해야 합니다. 그래서 <b>둘로 나눴습니다.</b></p></div><a class="fx-i" href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=47" target="_blank" rel="noopener"><img src="/assets/img/cs329z/19/slides/p047.jpg" width="1280" height="721" alt="에이전트를 둘로 나눴습니다. 가운데 지켜보는 쪽은 내 컴퓨터에서 늘 돌며 &quot;지금 도울까?&quot;만 정합니다. 오른쪽 일하는 쪽은 부를 때만 깨어납니다" loading="lazy"><i style="left:5.4%;top:37%">1</i><i style="left:27.4%;top:37%">2</i><i style="left:57.4%;top:47%">3</i><i style="left:63.4%;top:37%">4</i><i style="left:44.4%;top:77%">5</i></a><figcaption><p class="fx-o"><b>지켜보는 작은 에이전트</b>가 필요할 때만 <b>일하는 큰 에이전트</b>를 부릅니다.</p><p class="fx-q">사용자가 하는 일에서 시작해 번호대로 갑니다.</p><ol class="fx-s"><li><b>보라: 사용자가 하는 일</b> 여러 앱, 여러 탭, 여러 활동에 걸쳐 있습니다.</li><li><b>초록: 지켜보는 에이전트</b> <b>내 컴퓨터 안에서</b> 늘 돕니다. "무엇을 보았나, 무엇을 하려나, 왜 지금인가, 도울까(예/아니오)"만 적는 작은 모델입니다.</li><li><b>깨우기</b> '예'일 때만 오른쪽을 부릅니다.</li><li><b>파랑: 일하는 에이전트</b> 크고 똑똑한 쪽이 실제로 일합니다. 그림에서는 논문 문장의 초안을 썼습니다.</li><li><b>반응</b> 받아들임, 무시, 고쳐 씀을 지켜보는 쪽이 배웁니다.</li></ol><dl class="fx-w"><div><dt>On-device</dt><dd>내 기기 안에서</dd></div><div><dt>Observer Agent</dt><dd>지켜보는 에이전트</dd></div><div><dt>Execution Agent</dt><dd>일하는 에이전트</dd></div><div><dt>Trigger</dt><dd>깨우기</dd></div><div><dt>on demand</dt><dd>부를 때만</dd></div><div><dt>Accept / Ignore / Modify</dt><dd>받아들임 / 무시 / 고침</dd></div></dl><p class="fx-g"><b>그래서</b> 늘 도는 쪽은 싸고 작아야 하고, 화면 내용은 밖으로 나가지 않아야 합니다. 나누면 <b>비용과 사생활</b>을 함께 챙깁니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=47" target="_blank" rel="noopener">19강 슬라이드 p.47</a></p></figcaption></figure>

지켜보는 쪽은 두 가지로 배웁니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=48">p.48~49</a>

<figure class="pic">
<div class="cols">
<div class="box c-tool"><span class="bt">내 반응</span>눌렀나, 닫았나, 고쳐 썼나, 내가 먼저 불렀나</div>
<div class="box c-plan"><span class="bt">일하는 모습</span>같은 일을 되풀이하나, 막혔나<small>"PDF 12개에서 합계를 손으로 옮기고 계시네요"</small></div>
</div>
</figure>

<figure class="pic">
<p class="lab">끼어들 때를 맞힌 점수 (10명, 1주일)</p>
<div class="bars">
<div><span>처음</span><span class="tr"><span style="width:19.9%"></span></span><span class="v">0.199</span></div>
<div class="hot"><span>나에게 맞춘 뒤</span><span class="tr"><span style="width:51.5%"></span></span><span class="v">0.515</span></div>
</div>
<figcaption>2.59배 좋아졌습니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=50">p.50</a></figcaption>
</figure>

## 7. 많이 알수록 위험하다

지금까지는 나를 잘 알수록 잘 도왔습니다. 그만큼 조심할 것도 늘어납니다.

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">화면과 메일을 다 보는 에이전트는 나를 잘 돕지만, 알아서는 안 될 것도 알게 됩니다. 어떤 선을 넘기 쉬운지 다섯 가지로 정리했습니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=53" target="_blank" rel="noopener"><img src="/assets/img/cs329z/19/slides/p053.jpg" width="1280" height="721" alt="오른쪽은 한 에이전트가 먼저 보낸 메시지입니다. &quot;아버지 없이 맞는 첫 추수감사절이지요.&quot; 다정한 말일까요, 선을 넘은 말일까요?" loading="lazy"><i style="left:2.4%;top:26%">1</i><i style="left:2.4%;top:37%">2</i><i style="left:2.4%;top:48%">3</i><i style="left:2.4%;top:59%">4</i><i style="left:2.4%;top:70%">5</i><i style="left:49.4%;top:27%">6</i></a><figcaption><p class="fx-o">정보를 <b>어떻게 얻고, 짐작하고, 꺼내 말하는지</b>마다 넘기 쉬운 선이 있습니다.</p><p class="fx-q">왼쪽의 다섯 가지를 먼저 읽고, 오른쪽의 실제 메시지를 보세요. 받는 사람이라면 어떤 느낌일지 생각해 봅니다.</p><ol class="fx-s"><li><b>자리에 맞지 않는 정보</b> 의사에게 한 말이 회사로 가면 안 되듯, 정보에는 어울리는 자리가 있습니다.</li><li><b>늘 지켜봄</b> 화면, 메시지, 일정, 위치를 모두 봅니다.</li><li><b>곁에 있던 사람들</b> 나는 허락했어도 내게 메일을 보낸 사람은 허락한 적이 없습니다.</li><li><b>민감한 짐작</b> 말하지 않은 건강이나 돈 사정을 알아맞힙니다.</li><li><b>묻지 않았는데 말함</b> 엉뚱한 사람 앞에서 꺼낼 수 있습니다.</li><li><b>오른쪽: 실제 메시지</b> "추수감사절 전날이네요. 내일은 아버지 없이 맞는 첫 명절이지요. 필요하면 여기 있을게요."</li></ol><dl class="fx-w"><div><dt>Contextual privacy</dt><dd>자리에 맞는 정보 흐름</dd></div><div><dt>Always-on observation</dt><dd>늘 지켜봄</dd></div><div><dt>Bystander data</dt><dd>곁에 있던 사람의 정보</dd></div><div><dt>Sensitive inference</dt><dd>민감한 짐작</dd></div><div><dt>Unprompted disclosure</dt><dd>묻지 않은 말</dd></div><div><dt>Prompt injection</dt><dd>지시를 몰래 끼워 넣는 공격</dd></div></dl><p class="fx-g"><b>그래서</b> 다정한 말일까요, 선을 넘은 말일까요? <b>정답은 사람마다 다릅니다.</b> 그래서 어디까지 보고 말할지 사용자가 정할 수 있어야 합니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=53" target="_blank" rel="noopener">19강 슬라이드 p.53</a></p></figcaption></figure>

| 걱정 | 줄이는 방법 |
|---|---|
| 맥락에 안 맞게 흘러감 | <a class="term" href="#c-ctxintegrity">맥락에 맞는지</a> 확인 |
| 늘 지켜봄 | 꼭 필요한 것만, 내 기기 안에서 |
| **남의 정보**도 찍힘 | 다른 사람 부분은 가리기 |
| 건강, 돈을 짐작함 | 허락한 주제만 |
| 묻지도 않았는데 말해 버림 | 내보내기 전에 확인 |
| 메일 속 나쁜 지시 | 낯선 글은 가두기(<a class="term" href="#c-injection">인젝션</a>) |

<a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=53">p.53~54</a>

내 컴퓨터 안에서만 돌리는 것도 가능해졌습니다. 책상 위 장비에서 답까지 7.5초, 실제로 쓸 만한 빠르기입니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=55">p.55~56</a>

<figure class="pic">
<div class="cols">
<div class="box"><span class="bt">언제 말 걸어야 하나</span>도움이 됐는지는 어떻게 아나</div>
<div class="box"><span class="bt">무엇을 잊어야 하나</span>결코 쓰면 안 되는 것은</div>
<div class="box c-env"><span class="bt"><b>누구의 에이전트인가</b></span>회사는 내가 더 오래 쓰고 더 사기를 바랄 수 있다</div>
<div class="box c-env"><span class="bt">옆 사람은</span>내 화면에 찍힌 사람은 허락한 적이 없다</div>
</div>
<figcaption>강의가 남긴 질문입니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=58">p.58</a></figcaption>
</figure>

> **핵심:** 좋은 비서는 많이 말하는 비서가 아니라, **말할 때를 아는** 비서입니다.

## 8. 마무리: 배운 내용과 용어 QnA

### 8.1 한눈에 다시 보기

<figure class="pic">
<div class="cols">
<div class="box c-llm"><span class="bt">보기</span>자다가 일이 생기면 잠깐 깸</div>
<div class="box c-mem"><span class="bt">이해하기</span>짐작과 자신 있는 정도</div>
<div class="box c-plan"><span class="bt">맞히기</span>기다리면 정답이 나오는 공부</div>
<div class="box c-hot"><span class="bt">돕기</span>이득이 방해보다 클 때만</div>
<div class="box c-env"><span class="bt">사생활</span>많이 알수록 돕고, 많이 드러남</div>
</div>
</figure>

### 8.2 배운 내용 QnA

답을 먼저 떠올려 보고 펼쳐 보세요.

<details class="qa"><summary><span class="qn">Q1</span>늘 깨어 있는 에이전트는 왜 하루 종일 돈이 들지 않나요?</summary><div class="qa-a"><p>평소에는 자고, 알람이나 새 소식이 있을 때만 잠깐 깨어나 일하고 기억을 적은 뒤 다시 자기 때문입니다.</p></div></details>
<details class="qa"><summary><span class="qn">Q2</span>짐작에 자신 있는 정도를 함께 적으면 무엇이 좋은가요?</summary><div class="qa-a"><p>확실한 짐작으로만 제안하고, 새 증거가 나오면 올리거나 내릴 수 있습니다. 끼어들지 정하는 계산에도 쓰입니다.</p></div></details>
<details class="qa"><summary><span class="qn">Q3</span>다음 행동 예측은 왜 사람이 정답을 달지 않아도 되나요?</summary><div class="qa-a"><p>조금 기다리면 사용자가 실제로 한 행동이 정답이 되기 때문입니다.</p></div></details>
<details class="qa"><summary><span class="qn">Q4</span>회의 중에는 왜 문턱을 높여야 하나요?</summary><div class="qa-a"><p>방해의 손해가 커지기 때문입니다. 같은 자신감이라도 말 걸 때의 기대 이득이 작아집니다.</p></div></details>
<details class="qa"><summary><span class="qn">Q5</span>내가 허락했어도 남는 사생활 문제는?</summary><div class="qa-a"><p>내 메일과 화면에 함께 나오는 다른 사람은 허락한 적이 없습니다.</p></div></details>

### 8.3 용어 QnA

본문에서 누르면 열리던 설명을 모았습니다. 한 줄로 답해 본 뒤 펼쳐 보세요.

{% include concepts/gum.html %}
{% include concepts/nap.html %}
{% include concepts/ctxintegrity.html %}
{% include concepts/injection.html %}
{% include concepts/mcp.html %}
{% include concepts/llm.html %}
{% include concepts/context.html %}
{% include concepts/toolcall.html %}
{% include concepts/hallucination.html %}
{% include concepts/rag.html %}
{% include concepts/react.html %}
{% include concepts/cot.html %}

이것으로 CS 329Z의 열아홉 강의가 끝났습니다. 처음부터 다시 훑고 싶다면 [전체 안내](/lectures/agent-foundations/2026/11/28/cs329z-00-overview.html)에서 지도를 보세요.

## 참고문헌

1. Diyi Yang (2026). *CS 329Z: Engineering AI Agents*, L19: Proactive Agents, Stanford University. <https://cs329z.stanford.edu/>
2. Horvitz (1999), *Principles of Mixed-Initiative User Interfaces*, CHI
3. Maes & Kozierok (1993), *Learning Interface Agents*, AAAI
4. Lu et al. (2024), *Proactive Agent*. arXiv:2410.12361
5. Shaikh et al. (2025), *Creating General User Models from Computer Use*. arXiv:2505.10831
6. Shaikh et al. (2026), *Learning Next Action Predictors from Human-Computer Interaction*, COLM
7. Shao et al. (2026), *Deep Personalization: Continuous Context Observation for Local Proactive Agents*. <https://nvlabs.github.io/deep-personalization/>
