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

- 시켜야 하는 에이전트에서 **먼저 알아차리고 돕는 에이전트**로 옮겨 가고 있습니다.
- 네 단계가 끝없이 돕니다. **보기 → 나를 이해하기 → 다음을 맞히기 → 도울지 정하기.**
- 가장 어려운 것은 무엇을 도울지가 아니라 **언제 말을 걸지**입니다.
- 많이 알면 잘 돕고, 많이 알면 위험합니다. 나뿐 아니라 **내 화면에 비친 남**도 함께 드러납니다.
</div>

## 1. 왜 지금인가

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=7" target="_blank" rel="noopener"><img src="/assets/img/cs329z/19/slides/p007.jpg" width="1280" height="721" alt="John에게 만나자는 메일이 왔습니다. 왼쪽은 사용자가 &quot;일정 잡아 줘&quot;라고 해야 움직이고, 오른쪽은 에이전트가 먼저 &quot;일정에 넣을까요?&quot;라고 묻습니다" loading="lazy"></a><figcaption>John에게 만나자는 메일이 왔습니다. 왼쪽은 사용자가 "일정 잡아 줘"라고 해야 움직이고, 오른쪽은 에이전트가 먼저 "일정에 넣을까요?"라고 묻습니다 · 19강 슬라이드 p.7</figcaption></figure>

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

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=11" target="_blank" rel="noopener"><img src="/assets/img/cs329z/19/slides/p011.jpg" width="1280" height="721" alt="1993년의 일정 도우미입니다. 오른쪽 위의 얼굴이 도우미입니다. 자신이 있으면 &quot;이렇게 하실 거죠?&quot;라고 묻습니다. 30년 전에 이미 있던 생각입니다" loading="lazy"></a><figcaption>1993년의 일정 도우미입니다. 오른쪽 위의 <b>얼굴</b>이 도우미입니다. 자신이 있으면 "이렇게 하실 거죠?"라고 묻습니다. 30년 전에 이미 있던 생각입니다 · 19강 슬라이드 p.11</figcaption></figure>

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

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=16" target="_blank" rel="noopener"><img src="/assets/img/cs329z/19/slides/p016.jpg" width="1280" height="721" alt="1강의 에이전트에 주황색 세 칸이 더해졌습니다. 깨우는 것(Trigger), 끼어들지 정하는 문(Interrupt gate), 반응을 배우는 것(Feedback)입니다" loading="lazy"></a><figcaption>1강의 에이전트에 주황색 세 칸이 더해졌습니다. <b>깨우는 것</b>(Trigger), <b>끼어들지 정하는 문</b>(Interrupt gate), <b>반응을 배우는 것</b>(Feedback)입니다 · 19강 슬라이드 p.16</figcaption></figure>

## 3. 보기: 늘 깨어 있는 고리

"늘 깨어 있다"는 모델이 24시간 돈다는 뜻이 아닙니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=19" target="_blank" rel="noopener"><img src="/assets/img/cs329z/19/slides/p019.jpg" width="1280" height="721" alt="회색은 자는 시간(돈이 안 듭니다), 주황은 잠깐 깬 시간입니다. 일이 생기면 깨어나 기억을 읽고, 일하고, 적어 두고, 다시 잡니다" loading="lazy"></a><figcaption>회색은 자는 시간(돈이 안 듭니다), 주황은 잠깐 깬 시간입니다. 일이 생기면 깨어나 기억을 읽고, 일하고, 적어 두고, 다시 잡니다 · 19강 슬라이드 p.19</figcaption></figure>

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=20" target="_blank" rel="noopener"><img src="/assets/img/cs329z/19/slides/p020.jpg" width="1280" height="721" alt="왼쪽에서 알람이나 새 소식이 들어와 가운데에서 한 번 일합니다. 도구를 쓸 때마다 권한을 확인하고, 오른쪽으로 답을 보내거나 아무 말도 하지 않습니다" loading="lazy"></a><figcaption>왼쪽에서 알람이나 새 소식이 들어와 가운데에서 한 번 일합니다. 도구를 쓸 때마다 권한을 확인하고, 오른쪽으로 답을 보내거나 <b>아무 말도 하지 않습니다</b> · 19강 슬라이드 p.20</figcaption></figure>

| | OpenClaw | Anthropic | GUM |
|---|---|---|---|
| 깨우는 것 | 메시지, 예약 | 일어난 일, 타이머 | 화면에서 하는 일 |
| 기억 | 글 파일 | 기억 파일 | 나에 대한 짐작 + 자신 있는 정도 |
| 하는 일 | 스킬, MCP | 허락된 도구 | 제안 |

<a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=22">p.22</a>

## 4. 이해하기: 나를 아는 모델

<a class="term" href="#c-gum">GUM</a>(2025)은 화면을 보고 나에 대한 **짐작**을 쌓습니다. 짐작마다 얼마나 자신 있는지 점수를 붙입니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=24" target="_blank" rel="noopener"><img src="/assets/img/cs329z/19/slides/p024.jpg" width="1280" height="721" alt="위에서 화면을 봅니다. 가운데가 짐작입니다. &quot;발표 자료를 미루고 있다 0.6&quot;, &quot;스탠퍼드 교수다 1.0&quot;. 이것을 엮어 아래에서 &quot;학생에게 보낼 메시지를 써 뒀어요&quot;라고 제안합니다" loading="lazy"></a><figcaption>위에서 화면을 봅니다. 가운데가 짐작입니다. "발표 자료를 미루고 있다 0.6", "스탠퍼드 교수다 1.0". 이것을 엮어 아래에서 "학생에게 보낼 메시지를 써 뒀어요"라고 제안합니다 · 19강 슬라이드 p.24</figcaption></figure>

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=25" target="_blank" rel="noopener"><img src="/assets/img/cs329z/19/slides/p025.jpg" width="1280" height="721" alt="새 짐작이 생기면 비슷한 것을 찾아 고치거나 합칩니다. 은행 잔고 같은 화면은 처음부터 빼 버립니다(빨간 ✕). 7강의 기억 관리와 같습니다" loading="lazy"></a><figcaption>새 짐작이 생기면 비슷한 것을 찾아 <b>고치거나 합칩니다.</b> 은행 잔고 같은 화면은 처음부터 빼 버립니다(빨간 ✕). 7강의 기억 관리와 같습니다 · 19강 슬라이드 p.25</figcaption></figure>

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

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=35" target="_blank" rel="noopener"><img src="/assets/img/cs329z/19/slides/p035.jpg" width="1280" height="721" alt="왼쪽에서 메일을 보고 심사평을 읽었습니다. 과거의 버릇을 떠올려 &quot;공저자에게 연락하고 실험을 볼 것&quot;이라고 짐작합니다. 오른쪽 후보들은 실제로 한 일과 비교해 점수를 받습니다" loading="lazy"></a><figcaption>왼쪽에서 메일을 보고 심사평을 읽었습니다. 과거의 버릇을 떠올려 "공저자에게 연락하고 실험을 볼 것"이라고 짐작합니다. 오른쪽 후보들은 실제로 한 일과 비교해 점수를 받습니다 · 19강 슬라이드 p.35</figcaption></figure>

1,800시간의 화면 사용, 190만 장의 화면으로 배웠고, 비교한 방법보다 **39.4%** 나았습니다. 버릇이 뚜렷한 사람일수록 잘 맞았습니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=34">p.34</a> <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=37">p.37</a>

## 6. 돕기: 끼어들까, 말까

### 6.1 이득과 손해

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=27" target="_blank" rel="noopener"><img src="/assets/img/cs329z/19/slides/p027.jpg" width="1280" height="721" alt="오른쪽 위가 그 유명한 클리피입니다. 식은 어려워 보이지만 뜻은 하나입니다. 말 걸 때 기대되는 이득이 가만있을 때보다 크면 말을 건다" loading="lazy"></a><figcaption>오른쪽 위가 그 유명한 클리피입니다. 식은 어려워 보이지만 뜻은 하나입니다. <b>말 걸 때 기대되는 이득이 가만있을 때보다 크면 말을 건다</b> · 19강 슬라이드 p.27</figcaption></figure>

<figure class="pic">
<div class="cols">
<div class="box c-tool"><span class="bt">맞는 제안을 함</span>도움이 됨 (이득)</div>
<div class="box c-bad"><span class="bt">틀린 제안을 함</span>방해됨 (손해)</div>
<div class="box c-env"><span class="bt">필요했는데 말 안 함</span>놓침 (손해)</div>
<div class="box"><span class="bt">필요 없어서 말 안 함</span>아무 일 없음</div>
</div>
</figure>

해설용으로 숫자를 넣어 보겠습니다. 이득 5, 방해 3, 놓침 1이라면 **3 ÷ (5+3+1) = 33%** 넘게 자신 있을 때 말을 겁니다. 회의 중이라 방해가 12로 커지면 문턱은 **67%**로 올라갑니다.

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

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=43" target="_blank" rel="noopener"><img src="/assets/img/cs329z/19/slides/p043.jpg" width="1280" height="721" alt="False-Alarm이 필요 없는데 말 건 비율입니다. 가장 좋은 모델도 약 50%입니다. Recall이 100%에 가까운 것은 필요할 때 다 말했다는 뜻이지만, 아무 때나 말했기 때문이기도 합니다" loading="lazy"></a><figcaption>False-Alarm이 <b>필요 없는데 말 건 비율</b>입니다. 가장 좋은 모델도 약 50%입니다. Recall이 100%에 가까운 것은 필요할 때 다 말했다는 뜻이지만, 아무 때나 말했기 때문이기도 합니다 · 19강 슬라이드 p.43</figcaption></figure>

모델들은 말을 **너무 많이** 겁니다. 도와주려는 마음이 앞서는 것입니다.

### 6.3 사례: 코코

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=47" target="_blank" rel="noopener"><img src="/assets/img/cs329z/19/slides/p047.jpg" width="1280" height="721" alt="에이전트를 둘로 나눴습니다. 가운데 지켜보는 쪽은 내 컴퓨터에서 늘 돌며 &quot;지금 도울까?&quot;만 정합니다. 오른쪽 일하는 쪽은 부를 때만 깨어납니다" loading="lazy"></a><figcaption>에이전트를 둘로 나눴습니다. 가운데 <b>지켜보는 쪽</b>은 내 컴퓨터에서 늘 돌며 "지금 도울까?"만 정합니다. 오른쪽 <b>일하는 쪽</b>은 부를 때만 깨어납니다 · 19강 슬라이드 p.47</figcaption></figure>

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

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=53" target="_blank" rel="noopener"><img src="/assets/img/cs329z/19/slides/p053.jpg" width="1280" height="721" alt="오른쪽은 한 에이전트가 먼저 보낸 메시지입니다. &quot;아버지 없이 맞는 첫 추수감사절이지요.&quot; 다정한 말일까요, 선을 넘은 말일까요?" loading="lazy"></a><figcaption>오른쪽은 한 에이전트가 먼저 보낸 메시지입니다. "아버지 없이 맞는 첫 추수감사절이지요." 다정한 말일까요, 선을 넘은 말일까요? · 19강 슬라이드 p.53</figcaption></figure>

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
