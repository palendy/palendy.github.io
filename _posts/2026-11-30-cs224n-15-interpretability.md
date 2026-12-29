---
title: "해석 가능성 — 모델의 속을 사람의 말로 옮기기"
subtitle: "CS224N 15강 (초청 강연: Been Kim) · 어디를 봤나, 어떤 개념을 썼나, 기계에게 배우기, 모델과 대화하며 이해하기"
date: 2026-11-30 00:15:00 +0900
last_modified_at: 2026-12-29
categories: [lectures, interpretability]
tags: [Interpretability, Been Kim, TCAV, AlphaZero, Neologism, Agentic Interpretability]
series: "Stanford CS224N 딥러닝 자연어 처리"
lecture_no: 15
lecture_date: "2026-02-24 (화)"
part: "6부 · 초청 강연과 더 넓은 질문"
deck: true
summary: "모델이 답은 맞히는데 왜 그 답인지는 말해 주지 않습니다. 그 속을 사람이 이해하려고 애쓴 십 년을 따라갑니다. 체스 최고수들이 기계에게 새 수를 배운 실험까지 봅니다."
lesson: true
read_min: 18
---

<aside class="source-box"><p class="source-h">이 글은</p><p><b>강의 자료가 공개되지 않은 회차입니다.</b> 구글 딥마인드(Google DeepMind)의 김빈(Been Kim) 연구자가 한 강연으로, 슬라이드도 영상도 열려 있지 않습니다. 이 글은 강의 일정표에 <b>함께 읽을 글로 올라온 강연자의 논문</b>과 강연자의 공개 인터뷰로 썼습니다. 강연에서 실제로 한 말이나 순서와는 다를 수 있습니다. <a class="term" href="#c-llm">이렇게 표시된 용어</a>를 누르면 자세한 설명이 열리고, 닫으면 읽던 자리로 돌아옵니다.</p><table><tr><th>강의</th><td>Stanford <a href="https://web.stanford.edu/class/cs224n/" rel="noopener">CS224N: Natural Language Processing with Deep Learning</a> (2026 겨울) · 15강 Interpretability (초청 강연: Been Kim)</td></tr><tr><th>원본</th><td>슬라이드와 영상 모두 공개되지 않음</td></tr></table></aside>

<div class="tldr" markdown="1">
먼저 결론만

- **해석 가능성(interpretability)**은 모델이 **왜 그렇게 답했는지**를 사람이 이해하게 하는 연구입니다.
- 처음에는 "어느 점을 봤나"를 그림으로 보여 줬지만 믿기 어려웠습니다. 그래서 **사람이 아는 개념**으로 묻는 방법이 나왔습니다.
- 방향을 뒤집을 수도 있습니다. 체스 최고수 네 명이 **기계만 알던 생각**을 배워 문제를 더 잘 풀었습니다.
- 요즘의 제안은 모델을 뜯어보는 것에 더해, **모델이 선생님처럼 대화로 가르치게** 하자는 것입니다.
</div>

2016년 바둑에서 알파고(AlphaGo)가 37번째 수를 두자, 해설하던 프로 기사들은 실수라고 했습니다. 그 수가 승부를 갈랐습니다. 기계는 무언가를 알고 있었는데 **사람에게 말해 주지 않았습니다.** 이 강의는 그 간격을 다룹니다.

## 1. 왜 속을 알아야 할까

### 1.1 맞혔다고 끝이 아니다

병원에서 쓰는 모델이 사진을 보고 암을 95% 맞힌다고 합시다. 그런데 알고 보니 암의 모양이 아니라 사진에 찍힌 **푸른 얼룩**을 보고 있었다면 어떨까요? 다른 병원의 사진에서는 틀릴 것입니다. 11강에서 본 <a class="term" href="#c-shortcut">지름길 배우기</a>입니다.

강연자 김빈은 AI를 **전기톱**에 비유했습니다. 전기톱의 부품을 다 알 필요는 없습니다. 하지만 어떻게 쥐어야 다치지 않는지는 알아야 합니다. 해석 가능성의 목표도 모든 것을 아는 것이 아니라 **안전하게 쓸 만큼** 아는 것입니다. 그리고 믿게 만들려는 것이 아니라, **믿으면 안 될 때를 찾아내려는** 것입니다.

### 1.2 왜 어려운가

<figure class="pic">
<div class="cols three">
<div class="box c-bad"><span class="bt">숫자가 너무 많다</span>80억 개의 숫자를 다 보여 줘도 <b>설명이 아닙니다</b></div>
<div class="box c-mem"><span class="bt">뜻이 흩어져 있다</span>개념 하나가 숫자 하나에 들어 있지 않고 여럿에 퍼져 있습니다</div>
<div class="box c-plan"><span class="bt">말이 다르다</span>모델이 쓰는 개념에 <b>사람의 낱말이 없을</b> 수도 있습니다</div>
</div>
</figure>

모델을 만든 사람도 속을 모릅니다. 사람이 규칙을 적어 넣은 것이 아니라 자료에서 스스로 배웠기 때문입니다. 이제 이 세 벽을 어떻게 넘으려 했는지 차례로 봅니다.

## 2. 어디를 봤나: 중요도 지도

### 2.1 가장 먼저 떠오른 방법

사진을 보고 "얼룩말"이라고 답한 모델에게 묻습니다. "**어느 점**을 보고 그렇게 답했니?" 점을 하나씩 조금 바꿔 보고, 답이 많이 흔들리는 점을 밝게 칠합니다. <a class="term" href="#c-saliency">중요도 지도(saliency map)</a>입니다.

<figure class="pic">
<div class="flow">
<div class="st"><b>사진</b>얼룩말</div>
<div class="st c-llm"><b>점마다 조금씩 바꿔 봄</b>답이 얼마나 흔들리나</div>
<div class="st c-plan"><b>많이 흔들린 점을 밝게</b>얼룩말 모양으로 빛남</div>
<div class="st bad"><b>정말 이것을 봤을까?</b>의심</div>
</div>
</figure>

### 2.2 막힌 곳: 모델이 바보여도 지도는 그럴듯했다

2018년 김빈과 동료들은 간단한 점검을 해 봤습니다. 모델의 숫자를 **아무 값으로 뒤섞어** 바보로 만든 뒤 지도를 다시 그렸습니다. 모델이 달라졌으니 지도도 완전히 달라져야 합니다. 그런데 몇몇 방법의 지도는 **거의 그대로**였습니다.

<figure class="pic">
<div class="cols">
<div class="box c-tool"><span class="bt">똑똑한 모델의 지도</span>얼룩말의 윤곽이 보입니다</div>
<div class="box c-bad"><span class="bt">뒤섞은 모델의 지도</span>여전히 얼룩말의 윤곽이 보입니다. 모델이 본 것이 아니라 <b>사진의 윤곽선</b>을 그린 것이었습니다</div>
</div>
</figure>

사람은 그럴듯한 그림을 보면 믿어 버립니다. 이 일로 **설명도 시험해 봐야 한다**는 생각이 자리 잡았습니다. 12강에서 모델이 적은 풀이가 실제 이유와 다를 수 있다고 한 것과 같은 이야기입니다.

## 3. 어떤 개념을 썼나: 사람의 말로 묻기

### 3.1 점이 아니라 개념

"512번째 점이 중요했습니다"는 의사에게 아무 도움이 안 됩니다. 의사는 "**샘이 엉겨 붙은 모양**을 봤나요?"라고 묻고 싶습니다. 2018년 김빈 팀의 <a class="term" href="#c-tcav">TCAV</a>(testing with concept activation vectors)는 이 물음에 답합니다.

사람이 할 일은 **개념을 예시로 보여 주는 것**뿐입니다. "줄무늬"가 무엇인지 식으로 적지 않고, 줄무늬 사진 스무 장쯤과 아무 사진을 줍니다.

<figure class="pic">
<svg viewBox="0 0 440 236" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="모델 속 공간에서 줄무늬 사진과 다른 사진을 가르고, 줄무늬 쪽으로 가는 화살표를 얻는다">
<defs><marker id="a15" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path class="ah" d="M0 0L10 5L0 10z"/></marker></defs>
<rect class="bx" x="6" y="26" width="428" height="178" rx="10"/>
<text class="h" x="220" y="17" text-anchor="middle">모델 속의 공간 (점 하나 = 사진 한 장)</text>
<g class="c-tool"><circle class="bx c-tool" cx="310" cy="70" r="9"/><circle class="bx c-tool" cx="345" cy="96" r="9"/><circle class="bx c-tool" cx="372" cy="62" r="9"/><circle class="bx c-tool" cx="392" cy="104" r="9"/><circle class="bx c-tool" cx="334" cy="52" r="9"/></g>
<g><circle class="bx c-mem" cx="60" cy="110" r="9"/><circle class="bx c-mem" cx="92" cy="154" r="9"/><circle class="bx c-mem" cx="132" cy="122" r="9"/><circle class="bx c-mem" cx="48" cy="164" r="9"/><circle class="bx c-mem" cx="146" cy="170" r="9"/></g>
<line class="ln" x1="196" y1="36" x2="262" y2="196" stroke-dasharray="5 5"/>
<line class="ln" x1="176" y1="140" x2="292" y2="92" marker-end="url(#a15)"/>
<text x="352" y="138" text-anchor="middle">줄무늬 사진</text><text x="98" y="92" text-anchor="middle">아무 사진</text>
<text class="h" x="342" y="176" text-anchor="middle">화살표 = "줄무늬" 방향</text>
<text class="s" x="220" y="225" text-anchor="middle">이 방향으로 조금 밀었을 때 "얼룩말" 점수가 오르면, 줄무늬를 쓴 것</text>
</svg>
<figcaption>5강에서 본 것처럼 모델 속에서 사진은 숫자 줄, 곧 공간의 한 점입니다(해설용 그림).</figcaption>
</figure>

순서는 이렇습니다.

<figure class="pic">
<div class="trace">
<div class="c-tool"><i>1. 예시</i><span>줄무늬 사진과 아무 사진을 모델에 넣고 속의 숫자를 꺼냅니다.</span></div>
<div class="c-llm"><i>2. 방향</i><span>둘을 가르는 선을 긋습니다. 선에 곧게 선 화살표가 <b>줄무늬 방향</b>입니다.</span></div>
<div class="c-plan"><i>3. 시험</i><span>얼룩말 사진을 그쪽으로 조금 밀어 봅니다. "얼룩말" 점수가 오르는 비율을 셉니다.</span></div>
<div class="c-mem"><i>4. 점검</i><span>아무렇게나 고른 방향과 견줍니다. 차이가 없으면 버립니다.</span></div>
</div>
</figure>

모델을 다시 가르칠 필요가 없고, **모델을 만들 때 생각하지 못한 물음**도 나중에 던질 수 있습니다. 병원 예로 돌아가면, "푸른색" 방향의 점수가 높게 나오면 모델이 얼룩을 보고 있다는 신호입니다.

### 3.2 다른 길: 부품을 뜯어보기

같은 시기에 다른 길도 자랐습니다. 신경망(neural network)을 기계처럼 뜯어, 어느 부품이 어떤 일을 하는지 회로도를 그립니다. <a class="term" href="#c-mechinterp">기계적 해석(mechanistic interpretability)</a>입니다.

<figure class="pic">
<div class="cols">
<div class="box c-tool"><span class="bt">개념으로 묻기</span>사람이 <b>물을 것을 정하고</b> 모델에게 확인합니다. 묻지 않은 것은 알 수 없습니다</div>
<div class="box c-llm"><span class="bt">부품을 뜯어보기</span>모델 안에서 <b>무엇이든 찾아냅니다.</b> 찾은 것에 사람이 이름을 붙이기 어려울 때가 많습니다</div>
</div>
</figure>

## 4. 뒤집기: 사람이 기계에게 배운다

### 4.1 기계만 아는 것

지금까지는 "모델이 **우리가 아는 것**을 썼나?"를 물었습니다. 그런데 어떤 일에서는 기계가 사람을 넘어섰습니다. 그렇다면 **우리가 모르는 것**을 알고 있지 않을까요?

<figure class="pic">
<svg viewBox="0 0 440 214" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="사람이 아는 것과 기계가 아는 것이 일부만 겹친다">
<circle class="bx c-llm" cx="162" cy="108" r="92" fill-opacity=".75"/><circle class="bx c-plan" cx="278" cy="108" r="92" fill-opacity=".75"/>
<text class="h" x="112" y="92" text-anchor="middle">사람만</text><text x="112" y="114" text-anchor="middle">아는 것</text>
<text class="h" x="220" y="92" text-anchor="middle">함께</text><text x="220" y="114" text-anchor="middle">아는 것</text>
<text class="h" x="328" y="92" text-anchor="middle">기계만</text><text x="328" y="114" text-anchor="middle">아는 것</text>
<text class="s" x="318" y="138" text-anchor="middle">알파고 37수</text><text class="s" x="220" y="138" text-anchor="middle">TCAV</text>
</svg>
<figcaption>3절의 방법은 가운데를 확인합니다. 4절은 오른쪽을 사람에게 가져오려 합니다(강연자가 여러 글에서 쓴 생각을 옮긴 해설용 그림).</figcaption>
</figure>

### 4.2 체스 최고수 네 명의 실험

알파제로(AlphaZero)는 체스 규칙만 알고 **자기 자신과** 두며 배운 모델입니다. 사람의 기보를 한 번도 보지 않았고, 사람보다 훨씬 셉니다. 김빈이 함께한 연구팀은 그 속에서 새 개념을 캐내 사람에게 가르쳤습니다. 2025년에 나온 연구입니다.

캐낸 것 가운데 쓸모없는 것이 훨씬 많습니다. 그래서 체를 두 번 쳤습니다.

<figure class="pic">
<div class="flow">
<div class="st c-llm"><b>개념 후보를 캠</b>잘 둔 길과 못 둔 길을 가르는 방향</div>
<div class="st c-plan"><b>가르칠 수 있나?</b>약한 모델에게 보여 주니 실력이 느는가 · 97.6%가 떨어짐</div>
<div class="st c-mem"><b>새로운가?</b>사람의 기보로는 잘 나타나지 않는가 · 남은 것의 27.1%가 떨어짐</div>
<div class="st hot"><b>사람에게</b></div>
</div>
</figure>

개념은 말이 아니라 **문제로** 가르쳤습니다. 이름이 없는 생각이기 때문입니다. 세계 챔피언이거나 챔피언이었던 네 사람이 이렇게 했습니다.

<figure class="pic">
<div class="trace">
<div class="c--"><i>1단계</i><span>문제를 그냥 풉니다.</span></div>
<div class="c-llm"><i>2단계</i><span>같은 문제에서 알파제로가 둔 수를 보며 익힙니다.</span></div>
<div class="c-tool"><i>3단계</i><span>같은 개념이 담긴 <b>처음 보는 문제</b>를 풉니다.</span></div>
</div>
</figure>

<figure class="pic">
<p class="lab">맞힌 비율이 얼마나 올랐나 (1단계 → 3단계, %포인트)</p>
<div class="bars">
<div class="hot"><span>첫째</span><span class="tr"><span style="width:84.0%"></span></span><span class="v">0/12 → 5/12</span></div>
<div><span>둘째</span><span class="tr"><span style="width:50.0%"></span></span><span class="v">4/12 → 7/12</span></div>
<div><span>셋째</span><span class="tr"><span style="width:32.0%"></span></span><span class="v">3/12 → 5/12</span></div>
<div><span>넷째</span><span class="tr"><span style="width:12.0%"></span></span><span class="v">6/16 → 7/15</span></div>
</div>
<figcaption>네 사람 모두 올랐습니다. 개념 13개 가운데 8개에서 나아졌고, 3개는 그대로, 2개는 떨어졌습니다. (Schut 외, 2025)</figcaption>
</figure>

사람들은 그 수를 "영리하다"면서도 "**자연스럽지 않다**"고 했습니다. 체스에서는 흔히 "이 말은 이 자리가 좋다"는 원칙을 따르는데, 알파제로는 상대의 약점을 일부러 끌어내려고 먼저 엉뚱해 보이는 자리에 뒀습니다.

네 명뿐이고 문제마다 어렵기도 달랐으니 **될 수 있다는 첫 증거**로 봐야 합니다. 그래도 뜻은 큽니다. 기계가 사람의 자리를 빼앗는 이야기만 있는 것이 아니라, **사람의 앎을 넓혀 주는** 이야기도 있다는 것입니다.

## 5. 말이 없으면 만들자

### 5.1 새 낱말

체스 최고수에게는 문제로 가르칠 수 있었습니다. 하지만 언어 모델(language model)이 쓰는 개념은 어떻게 할까요? 사람과 모델이 세상을 나누는 방식이 다르다면, 지금 있는 낱말로는 모자랍니다. 그래서 2025년의 제안은 **새 낱말을 만들자**는 것입니다. <a class="term" href="#c-neologism">신조어 학습(neologism learning)</a>입니다.

모델 전체는 그대로 얼려 두고, **토큰(token) 하나만** 새로 넣어 그 <a class="term" href="#c-embedding">임베딩</a>(embedding)만 배웁니다. 14강에서 본 토막 목록에 낱말을 하나 더하는 셈입니다.

<figure class="pic">
<div class="flow">
<div class="st c-mem"><b>원하는 답의 예</b>아주 짧은 답들</div>
<div class="st c-plan"><b>새 낱말 ~개념</b>이 숫자 줄 하나만 배움</div>
<div class="st c-tool"><b>"~개념 답을 해 줘"</b>모델이 짧게 답함</div>
</div>
</figure>

긴 글을 원하는 만큼 쓰게 하는 낱말, 답을 다양하게 하는 낱말을 이렇게 만들었습니다.

### 5.2 모델에게 뜻을 물어보기

재미있는 일은 그다음입니다. 모델에게 "그 낱말의 비슷한말이 뭐야?"라고 물었습니다. 짧은 답을 뜻하는 낱말에 구글의 젬마(Gemma)는 "**lack(부족함)**"이라고 답했습니다. 사람이 보기에는 엉뚱합니다.

그런데 "lack한 답을 해 줘"라고 티라미수 만드는 법을 물었더니, 정말로 "마스카르포네. 커피. 과자. 반복."처럼 **짧게** 답했습니다. 사람에게는 이상하지만 **모델에게는 통하는 말**이었던 것입니다. 이런 말을 연구자들은 **기계만의 비슷한말(machine-only synonym)**이라 부릅니다.

## 6. 모델과 대화하며 이해하기

### 6.1 뜯어보기에서 함께 이야기하기로

이제 모델은 말을 합니다. 그렇다면 말 못 하는 기계를 뜯어보듯 할 필요가 있을까요? 2025년 김빈 팀은 <a class="term" href="#c-agentinterp">에이전트형 해석(agentic interpretability)</a>을 내놓았습니다. 모델이 **스스로 나서서, 여러 번 주고받으며** 사람의 이해를 돕게 하자는 것입니다.

좋은 선생님을 떠올려 봅시다. 학생이 무엇을 아는지, 어디서 헷갈리는지 짐작하고 거기에 맞춰 말합니다. 학생도 선생님이 무엇을 말하려는지 짐작합니다.

<figure class="pic">
<svg viewBox="0 0 440 190" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="사람과 모델이 서로를 짐작하며 대화한다">
<defs><marker id="b15" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path class="ah" d="M0 0L10 5L0 10z"/></marker></defs>
<rect class="bx c-llm" x="8" y="44" width="150" height="100" rx="12"/><rect class="bx c-plan" x="282" y="44" width="150" height="100" rx="12"/>
<text class="h" x="83" y="74" text-anchor="middle">사람</text><text class="s" x="83" y="98" text-anchor="middle">"모델은 이렇게</text><text class="s" x="83" y="116" text-anchor="middle">생각하는구나"</text>
<text class="h" x="357" y="74" text-anchor="middle">모델</text><text class="s" x="357" y="98" text-anchor="middle">"이 사람은 여기서</text><text class="s" x="357" y="116" text-anchor="middle">헷갈리는구나"</text>
<line class="ln" x1="164" y1="78" x2="274" y2="78" marker-end="url(#b15)"/><line class="ln" x1="276" y1="112" x2="166" y2="112" marker-end="url(#b15)"/>
<text class="s" x="220" y="68" text-anchor="middle">묻는다</text><text class="s" x="220" y="132" text-anchor="middle">맞춰 설명한다</text>
<text class="s" x="220" y="176" text-anchor="middle">서로의 머릿속 그림(mental model)을 고쳐 가며 이해한다</text>
</svg>
</figure>

<figure class="pic">
<div class="cols">
<div class="box c-llm"><span class="bt">뜯어보는 해석(inspective)</span>지도, 점수, 회로도를 만듭니다. <b>빠짐없이</b> 살피는 데 좋습니다. 속일지도 모르는 모델을 검사할 때 필요합니다</div>
<div class="box c-plan"><span class="bt">대화하는 해석(agentic)</span>사람의 이해가 목표입니다. <b>배우는 과정</b>이 남습니다. 대신 빠뜨리는 것이 생길 수 있습니다</div>
</div>
</figure>

### 6.2 이런 일을 할 수 있다

논문이 그려 본 앞날입니다. 아직 만들어진 것은 아닙니다.

<figure class="pic">
<div class="cols three">
<div class="box c-tool"><span class="bt">나만의 체스 선생님</span>내 실력에 맞춰 문제를 내며 기계만의 개념을 가르칩니다</div>
<div class="box c-mem"><span class="bt">깨어 있는 채 받는 수술</span>연구자가 모델의 속을 건드리면 모델이 "지금 이런 게 달라졌어요"라고 말합니다</div>
<div class="box c-env"><span class="bt">심문</span>모델의 말과 속의 증거를 맞춰 봅니다. 긴 대화에서 거짓을 계속 맞추기는 어렵습니다</div>
</div>
</figure>

### 6.3 그래도 믿어도 될까

이 방법은 모델이 **도우려 한다**고 믿을 때만 통합니다. 속이려는 모델에게는 알맞지 않다고 논문도 밝힙니다. 16강의 아첨도 걱정거리입니다. 듣고 싶은 설명을 해 줄 수 있으니까요(해설).

잘됐는지 재기도 어렵습니다. 사람이 방법의 **한 부분**이라, 사람이 바뀌면 결과도 바뀝니다. 그래서 확인하는 길은 이렇습니다. 설명을 들은 사람이 **모델이 다음에 어떻게 할지 맞힐 수 있는가?** 또는 체스 점수처럼 **실제 실력이 늘었는가?**

> **핵심:** 해석 가능성의 물음은 "모델 속에 무엇이 있나"에서 "**사람이 무엇을 이해하게 됐나**"로 옮겨 가고 있습니다.

## 7. 마무리: 배운 내용과 용어 QnA

### 7.1 한눈에 다시 보기

<ul class="timeline">
  <li class="era"><span class="when">2013~</span><span class="era-name">중요도 지도</span><span class="why">어느 점을 봤는지 그림으로<br><b>막힌 곳:</b> 바보 모델에서도 그럴듯하게 나옴</span></li>
  <li class="era"><span class="when">2018</span><span class="era-name">TCAV</span><span class="why">사람이 아는 개념으로 물음<br><b>막힌 곳:</b> 물어본 것만 알 수 있음</span></li>
  <li class="era"><span class="when">2020~</span><span class="era-name">기계적 해석</span><span class="why">부품과 회로를 뜯어봄<br><b>막힌 곳:</b> 사람이 이름 붙이기 어려움</span></li>
  <li class="era"><span class="when">2025</span><span class="era-name">알파제로의 개념 가르치기</span><span class="why">기계만 알던 것을 사람에게<br><b>막힌 곳:</b> 체스처럼 답이 분명한 곳에서만 확인됨</span></li>
  <li class="era"><span class="when">2025</span><span class="era-name">신조어 학습</span><span class="why">없는 개념에 새 낱말을 붙임<br><b>막힌 곳:</b> 낱말의 뜻을 어떻게 믿을까</span></li>
  <li class="era"><span class="when">2025</span><span class="era-name">에이전트형 해석</span><span class="why">모델이 대화로 가르침<br><b>막힌 곳:</b> 속이는 모델에는 안 맞고 재기 어려움</span></li>
</ul>

### 7.2 배운 내용 QnA

답을 먼저 떠올려 보고 펼쳐 보세요.

<details class="qa"><summary><span class="qn">Q1</span>잘 맞히는 모델인데 왜 속을 알아야 하나요?</summary><div class="qa-a"><p>엉뚱한 단서로 맞히고 있을 수 있습니다. 그러면 상황이 조금만 달라져도 틀립니다.</p></div></details>
<details class="qa"><summary><span class="qn">Q2</span>중요도 지도는 왜 의심받게 됐나요?</summary><div class="qa-a"><p>모델의 숫자를 뒤섞어도 지도가 거의 그대로였습니다. 모델이 본 것이 아니라 사진의 윤곽을 그린 셈이었습니다.</p></div></details>
<details class="qa"><summary><span class="qn">Q3</span>TCAV는 개념을 어떻게 모델에게 알려 주나요?</summary><div class="qa-a"><p>그 개념이 담긴 사진 수십 장을 보여 줍니다. 아무 사진과 갈라지는 방향을 찾아 그것을 개념으로 씁니다.</p></div></details>
<details class="qa"><summary><span class="qn">Q4</span>체스 실험에서 무엇을 보였나요?</summary><div class="qa-a"><p>기계만 알던 개념을 문제로 가르치니 최고수 네 명이 모두 처음 보는 문제를 더 많이 맞혔습니다. 사람 수가 적어 첫 증거로 봐야 합니다.</p></div></details>
<details class="qa"><summary><span class="qn">Q5</span>에이전트형 해석이 뜯어보는 해석을 대신하나요?</summary><div class="qa-a"><p>아닙니다. 대화는 사람의 이해에 좋고, 뜯어보기는 빠짐없이 검사하는 데 좋습니다. 속일지 모르는 모델에는 뜯어보기가 필요합니다.</p></div></details>

### 7.3 용어 QnA

본문에서 누르면 열리던 설명을 모았습니다. 한 줄로 답해 본 뒤 펼쳐 보세요.

{% include concepts/shortcut.html %}
{% include concepts/saliency.html %}
{% include concepts/tcav.html %}
{% include concepts/mechinterp.html %}
{% include concepts/embedding.html %}
{% include concepts/neologism.html %}
{% include concepts/agentinterp.html %}
{% include concepts/llm.html %}
{% include concepts/backprop.html %}
{% include concepts/hallucination.html %}
{% include concepts/rag.html %}
{% include concepts/react.html %}
{% include concepts/cot.html %}

이제 모델의 속에서 밖으로 나갑니다. 16강은 이 모델들이 **사람과 사회에** 무슨 일을 하는지 봅니다.

## 참고문헌

1. Been Kim (2026). *Interpretability*, CS224N Lecture 15 (초청 강연), Stanford University. 자료 미공개.
2. Kim et al. (2018). *Interpretability Beyond Feature Attribution: TCAV*. arXiv:1711.11279
3. Adebayo et al. (2018). *Sanity Checks for Saliency Maps*. arXiv:1810.03292
4. Schut et al. (2025). *Bridging the human–AI knowledge gap through concept discovery and transfer in AlphaZero*. PNAS. [doi:10.1073/pnas.2406675122](https://doi.org/10.1073/pnas.2406675122)
5. Hewitt, Geirhos & Kim (2025). *We Can't Understand AI Using our Existing Vocabulary*. arXiv:2502.07586 · Hewitt et al. (2025). *Neologism Learning*. arXiv:2510.08506
6. Kim et al. (2025). *Because we have LLMs, we Can and Should Pursue Agentic Interpretability*. arXiv:2506.12152
7. Quanta Magazine (2019). [*A New Approach to Understanding How Machines Think*](https://www.quantamagazine.org/been-kim-is-building-a-translator-for-artificial-intelligence-20190110/) (김빈 인터뷰)
