---
title: "연구 프로젝트를 시작하는 법 — 주제 고르기부터 고장 난 모델 고치기까지"
subtitle: "CS224N 6강 · 기말 프로젝트 안내에 담긴 실험의 기본기"
date: 2026-11-30 00:06:00 +0900
last_modified_at: 2026-12-29
categories: [lectures, nlp-research-practice]
tags: [Final Project, Research Methods, Datasets, Train/Dev/Test, Debugging Neural Networks]
series: "Stanford CS224N 딥러닝 자연어 처리"
lecture_no: 6
lecture_date: "2026-01-22 (목)"
part: "2부 · 트랜스포머와 기말 프로젝트"
deck: true
summary: "학생들을 위한 기말 프로젝트 안내이지만, 혼자 공부하는 사람에게도 쓸모 있는 이야기가 가득합니다. 해 볼 만한 주제를 찾는 법, 시험 문제를 새어 나가지 않게 나누는 법, 신경망이 배우지 않을 때 차근차근 고치는 법을 정리했습니다."
lesson: true
read_min: 16
---

<aside class="source-box"><p class="source-h">이 글은</p><p>Stanford CS224N 6강을 처음 배우는 사람의 눈높이로 다시 쓴 비공식 노트입니다. <a class="term" href="#c-llm">이렇게 표시된 용어</a>를 누르면 자세한 설명이 열리고, 닫으면 읽던 자리로 돌아옵니다. 옆에 붙인 쪽수를 누르면 원본 슬라이드가 열립니다.</p><table><tr><th>강의</th><td>Stanford <a href="https://web.stanford.edu/class/cs224n/" rel="noopener">CS224N: Natural Language Processing with Deep Learning</a> (2026 겨울) · 6강 Final Projects and Practical Tips</td></tr><tr><th>원본</th><td><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture06-final-project.pdf" rel="noopener">6강 슬라이드 PDF</a></td></tr><tr><th>영상</th><td><a href="https://youtu.be/J7ruSOIzhrE" rel="noopener">비슷한 내용의 공개 영상</a> · 2026 겨울 학기 영상은 수강생에게만 공개됩니다. 링크는 프로젝트 안내가 함께 든 2024 봄 7강이고, 세부는 올해와 다릅니다.</td></tr></table></aside>

<div class="tldr" markdown="1">
먼저 결론만

- 주제를 찾는 길은 둘입니다. **풀고 싶은 문제**에서 시작하거나, **써 보고 싶은 방법**에서 시작합니다.
- 자료는 **배우는 것, 고르는 것, 마지막 시험**으로 나누고, 마지막 시험은 되도록 한 번만 봅니다.
- 모델은 **아주 작은 것부터** 돌아가게 만들고, 하나씩 더합니다. 예문 몇 개를 외우지도 못하면 고장 난 것입니다.
- 성적은 "무엇을 썼나"가 아니라 "**내가 무엇을 더했나**"로 매깁니다.
</div>

다섯 강 동안 단어 벡터(word vector), 역전파(backpropagation), RNN, 트랜스포머(Transformer)를 배웠습니다. 이제 학생들은 스스로 무언가를 만들어야 합니다. 이 강의는 짧고 실용적입니다. 수업 일정 이야기는 줄이고, **무엇이든 직접 해 보려는 사람**에게 남는 것을 골랐습니다.

## 1. 트랜스포머 복습 한 장

앞부분은 5강의 마무리입니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture06-final-project.pdf#page=3">p.3~10</a> 트랜스포머가 번역 다음으로 증명한 것은 **긴 글 쓰기**였습니다.

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">여러 자료를 읽고 위키백과 글의 첫머리를 쓰게 했습니다. L은 한 번에 읽은 토큰 수입니다. 점수는 둘입니다. 퍼플렉시티는 낮을수록, ROUGE-L은 진짜 글과 많이 겹칠수록 좋습니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture06-final-project.pdf#page=8" target="_blank" rel="noopener"><img src="/assets/img/cs224n/06/slides/p008.jpg" width="1280" height="721" alt="위키백과 글을 쓰게 한 시험입니다" loading="lazy"><i style="left:11.4%;top:35%">1</i><i style="left:11.4%;top:39%">2</i><i style="left:11.4%;top:48%">3</i><i style="left:11.4%;top:55%">4</i></a><figcaption><p class="fx-o">어텐션을 단 RNN을 트랜스포머로 바꾸자 <b>겹치는 정도가 12.7에서 34~39로</b> 뛰었습니다.</p><p class="fx-q">맨 윗줄과 나머지 줄을 견줘 보세요.</p><ol class="fx-s"><li><b>옛 방식</b> 어텐션을 단 RNN 번역기 구조입니다. 5.05 / 12.7입니다.</li><li><b>트랜스포머로 바꿈</b> 같은 500토큰을 읽고도 2.47 / 34.2입니다.</li><li><b>더 길게 읽기</b> 11,000토큰까지 읽게 하니 조금 더 좋아졌습니다.</li><li><b>전문가 여럿을 둔 것</b> MoE라는 방식입니다. 38.8로 가장 높습니다.</li></ol><dl class="fx-w"><div><dt>document generation</dt><dd>긴 글 쓰기</dd></div><div><dt>Test perplexity</dt><dd>다음 말을 두고 헷갈리는 정도</dd></div><div><dt>ROUGE-L</dt><dd>진짜 글과 겹치는 정도</dd></div><div><dt>Transformers all the way down</dt><dd>아래는 모두 트랜스포머</dd></div></dl><p class="fx-g"><b>그래서</b> 번역에서만 좋은 것이 아니었습니다. 이때부터 <b>거의 모든 언어 문제</b>가 트랜스포머로 옮겨 갑니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture06-final-project.pdf#page=8" target="_blank" rel="noopener">6강 슬라이드 p.8</a></p></figcaption></figure>

그리고 위치 정보(positional encoding) 이야기가 이어집니다. 처음의 물결 무늬에서, 낱말 사이의 거리를 보는 방법을 거쳐, 지금은 숫자를 돌려서 위치를 나타내는 **회전 위치 임베딩(rotary position embedding, RoPE)**(2021)이 널리 쓰입니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture06-final-project.pdf#page=9">p.9</a> (<a class="term" href="#c-posenc">위치 정보</a>)

## 2. 두 갈래의 프로젝트

### 2.1 정해진 것과 스스로 고른 것

학생들은 둘 중 하나를 합니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture06-final-project.pdf#page=13">p.13</a>

<figure class="pic">
<div class="cols">
<div class="box c-mem"><span class="bt">정해진 프로젝트</span><b>아주 작은 GPT</b>를 스스로 완성합니다. 빠진 부품(어텐션(attention)과 트랜스포머 묶음)을 채우고, 영화평이 좋은 말인지 나쁜 말인지 맞히게 다듬고, 같은 뜻의 문장 찾기나 시 쓰기로 넓힙니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture06-final-project.pdf#page=15">p.15</a></div>
<div class="box c-plan"><span class="bt">스스로 고른 프로젝트</span>하고 싶은 연구가 있는 사람을 위한 길입니다. 다만 <b>사람의 말과 신경망</b>(neural network)이 둘 다 들어 있어야 합니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture06-final-project.pdf#page=17">p.17</a></div>
</div>
</figure>

어느 쪽이 쉬운 길은 아닙니다. 지난 학생들은 반쯤씩 나뉘었고, 상도 양쪽에서 나왔습니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture06-final-project.pdf#page=16">p.16</a> <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture06-final-project.pdf#page=18">p.18</a> 혼자 공부하는 사람에게 권한다면 앞의 것입니다. **작은 GPT를 손으로 만들어 보면** 1~5강이 한꺼번에 이어집니다(해설).

### 2.2 논문 한 편을 제대로 읽기

첫 과제는 계획서입니다. 핵심이 될 논문을 하나 골라 요약하고, 무엇을 빌릴지, 무엇을 새로 할지 적습니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture06-final-project.pdf#page=19">p.19</a> 논문을 읽을 때 던질 물음이 좋습니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture06-final-project.pdf#page=20">p.20</a>

<figure class="pic">
<div class="cols">
<div class="box c-llm"><span class="bt">새로운 것</span>이 논문이 처음으로 한 일은 무엇인가?</div>
<div class="box c-plan"><span class="bt">까닭</span>잘된 까닭이 <b>어디서나 통하는 것</b>인가, 이 경우에만 통하는 것인가?</div>
<div class="box c-env"><span class="bt">흠</span>빠뜨린 것이나 이상한 점은 없는가?</div>
<div class="box c-tool"><span class="bt">다음</span>읽고 나니 무엇을 더 해 보고 싶은가?</div>
</div>
</figure>

계획서가 약해지는 까닭은 대개 거창한 데 있지 않습니다. **자료를 정말 구할 수 있나, 잘됐는지 잴 수 있나, 무엇과 견줄 것인가**. 이 세 가지가 비어 있습니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture06-final-project.pdf#page=20">p.20</a> 견줄 기준이 되는 단순한 방법을 <a class="term" href="#c-ablation">베이스라인</a>(baseline)이라고 합니다.

## 3. 주제 찾기

### 3.1 못과 망치

<figure class="pic">
<div class="cols">
<div class="box c-plan"><span class="bt">못에서 시작</span><b>풀고 싶은 문제</b>가 먼저입니다. "병원 기록에서 약 이름을 더 잘 찾고 싶다."</div>
<div class="box c-llm"><span class="bt">망치에서 시작</span><b>써 보고 싶은 방법</b>이 먼저입니다. "어텐션을 이렇게 바꾸면 무엇이 달라질까?"</div>
</div>
<figcaption>괄호 안의 예는 해설용입니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture06-final-project.pdf#page=23">p.23</a></figcaption>
</figure>

프로젝트의 모양은 대개 이렇습니다. 있는 모델을 새 일에 써 보기, 복잡한 구조를 직접 짜 보기, 모델을 조금 바꿔 보기, 모델의 **속을 들여다보고 틀리는 버릇을 분석하기**. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture06-final-project.pdf#page=24">p.24</a> 지난 학생들의 작품도 보여 줍니다.

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">셰익스피어의 소네트를 흉내 내는 신경망입니다. 낱말을 통째로 보는 길과 글자 하나하나를 보는 길을 섞었습니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture06-final-project.pdf#page=25" target="_blank" rel="noopener"><img src="/assets/img/cs224n/06/slides/p025.jpg" width="1280" height="721" alt="학생들이 만든 시 쓰는 신경망입니다" loading="lazy"><i style="left:27.4%;top:39%">1</i><i style="left:12.4%;top:69%">2</i><i style="left:22.4%;top:84%">3</i><i style="left:25.4%;top:61%">4</i><i style="left:55.4%;top:70%">5</i></a><figcaption><p class="fx-o">학생 프로젝트로 만든 <b>시 쓰는 기계</b>와 그 기계가 쓴 시입니다.</p><p class="fx-q">위의 시를 먼저 읽고, 아래 그림을 왼쪽에서 오른쪽으로 보세요.</p><ol class="fx-s"><li><b>만든 시</b> "그대 젊음의 시간과 얼굴…"처럼 옛 말투는 그럴듯하지만 뜻은 흐릿합니다.</li><li><b>지금 낱말</b> 여기서 두 길로 갈라집니다.</li><li><b>두 길</b> 하나는 낱말의 숫자를, 하나는 글자를 읽는 신경망의 결과를 씁니다.</li><li><b>섞는 문</b> 둘을 얼마씩 섞을지 스스로 정합니다.</li><li><b>다음 낱말</b> 4강의 언어 모델과 같습니다.</li></ol><dl class="fx-w"><div><dt>Word-Level, Character-Level</dt><dd>낱말 단위, 글자 단위</dd></div><div><dt>Shakespearean Sonnet</dt><dd>셰익스피어풍 14줄 시</dd></div><div><dt>Gated</dt><dd>문이 달린</dd></div><div><dt>Word Embedding Lookup</dt><dd>낱말의 숫자 꺼내기</dd></div></dl><p class="fx-g"><b>그래서</b> 거대한 모델이 아니어도 <b>궁금한 것 하나를 또렷이</b> 시험하면 좋은 프로젝트입니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture06-final-project.pdf#page=25" target="_blank" rel="noopener">6강 슬라이드 p.25</a></p></figcaption></figure>

학생 프로젝트가 학회 논문으로 이어진 경우도 여럿 있습니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture06-final-project.pdf#page=27">p.27~28</a>

### 3.2 어디로 갈까

<figure class="pic">
<div class="cols">
<div class="box c-bad"><span class="bt">허버트 사이먼의 말</span>"많은 사람이 일하는 연구 분야를 보거든 <b>다른 데로 가라.</b>"</div>
<div class="box c-tool"><span class="bt">웨인 그레츠키의 말</span>"나는 퍽이 있던 곳이 아니라 <b>갈 곳</b>으로 달린다."</div>
</div>
<figcaption>사이먼은 노벨상과 튜링상을 받은 AI의 개척자, 그레츠키는 아이스하키 선수입니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture06-final-project.pdf#page=33">p.33</a></figcaption>
</figure>

### 3.3 시대에 따라 "할 만한 일"이 바뀌었다

<a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture06-final-project.pdf#page=34">p.34</a>

<ul class="timeline">
  <li class="era"><span class="when">2010~2018</span><span class="era-name">구조를 고치던 때</span><span class="why">어텐션을 조금 바꿔 요약을 더 잘하게 하는 식입니다.<br><b>막힌 곳:</b> 큰 모델이 나오자 작은 개선이 묻혔습니다.</span></li>
  <li class="era"><span class="when">2019~2024</span><span class="era-name">큰 모델을 내려받던 때</span><span class="why">미리 배운 모델을 받아 내 일에 맞게 <a class="term" href="#c-finetune">다듬습니다</a>.</span></li>
  <li class="era"><span class="when">2026</span><span class="era-name">큰 모델의 둘레에서</span><span class="why">정확도 말고 다른 것을 재기, 낯선 자료에 견디기, 편향(bias)과 신뢰, 자료가 적은 언어, 에이전트와 환각(hallucination), <b>작고 빠른 모델 만들기</b></span></li>
</ul>

슬라이드에는 요즘 방식이 열 줄 남짓한 코드로 나옵니다. 모델을 내려받고, 자료를 넣고, 다듬고, 잽니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture06-final-project.pdf#page=35">p.35</a>

큰 모델을 처음부터 가르치는 일은 꿈도 꾸지 말라고 합니다. 학생에게는 GPT-2조차 버겁습니다. ChatGPT를 써도 됩니다. 하지만 "보세요, 그냥 시켰더니 됩니다!"는 점수가 되지 않습니다. **내가 한 일**로 평가받습니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture06-final-project.pdf#page=37">p.37~38</a>

## 4. 자료 다루기

### 4.1 어디서 구하나

<figure class="pic">
<div class="cols three">
<div class="box c-plan"><span class="bt">직접 모으기</span>멋지지만 시간이 많이 듭니다. 별점이나 좋아요처럼 <b>이미 달린 정답</b>을 쓰는 요령이 있습니다</div>
<div class="box c-mem"><span class="bt">가진 것 쓰기</span>회사나 연구실의 자료입니다. 견본은 보여 줄 수 있어야 합니다</div>
<div class="box c-tool"><span class="bt">남이 만든 것 쓰기</span>대부분 이 길입니다. 바로 시작할 수 있고, <b>견줄 점수</b>가 이미 있습니다</div>
</div>
<figcaption><a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture06-final-project.pdf#page=39">p.39</a></figcaption>
</figure>

허깅페이스 데이터셋, 언어학 자료 모음(LDC), 번역 대회 자료 같은 곳이 있습니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture06-final-project.pdf#page=40">p.40~42</a> 요즘 자료는 생김새도 가지각색입니다.

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">요즘 자료는 문장에 정답 하나 붙은 모양이 아닙니다. 넷은 각각 코드 고치기, 속기 쉬운 질문, 사람 사이의 예의, 웹사이트 쓰기를 시험합니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture06-final-project.pdf#page=43" target="_blank" rel="noopener"><img src="/assets/img/cs224n/06/slides/p043.jpg" width="1280" height="721" alt="네 가지 전혀 다른 시험지입니다" loading="lazy"><i style="left:2.2%;top:42%">1</i><i style="left:60.4%;top:6%">2</i><i style="left:2.2%;top:93%">3</i><i style="left:60.4%;top:93%">4</i></a><figcaption><p class="fx-o">재고 싶은 능력에 따라 <b>시험지의 생김새가 완전히 달라집니다.</b></p><p class="fx-q">그림이 작으니 눌러서 크게 보고, 왼쪽 위부터 한 칸씩 읽으세요.</p><ol class="fx-s"><li><b>SWE-bench</b> 프로젝트에 올라온 고장 신고를 주고 코드를 고치게 합니다. 시험 프로그램이 통과하면 맞습니다.</li><li><b>TruthfulQA</b> "손가락 관절을 꺾으면?" 같은 질문에 <b>흔한 거짓말</b>로 답하는지 봅니다.</li><li><b>EgoNormia</b> 사람 눈높이로 찍은 영상을 보고 "이때 어떻게 해야 할까"를 고릅니다.</li><li><b>WebArena</b> 가짜 쇼핑몰과 게시판에서 시킨 일을 해냈는지 봅니다.</li></ol><dl class="fx-w"><div><dt>Issue</dt><dd>고장 신고</dd></div><div><dt>Unit Tests</dt><dd>작은 자동 시험</dd></div><div><dt>Health, Law, Fiction</dt><dd>건강, 법, 지어낸 이야기</dd></div><div><dt>Functional Success</dt><dd>일을 해냄</dd></div></dl><p class="fx-g"><b>그래서</b> 시험지를 고르는 일이 곧 <b>무엇을 잘하게 만들지</b> 정하는 일입니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture06-final-project.pdf#page=43" target="_blank" rel="noopener">6강 슬라이드 p.43</a></p></figcaption></figure>

### 4.2 항아리를 나누어라

가장 힘주어 말하는 부분입니다. 모델은 배운 문제의 답을 **외워 버립니다.** 외운 것과 이해한 것을 가르려면 본 적 없는 문제가 필요합니다.

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">배우는 동안 두 가지를 쟀습니다. 하나는 배운 문제에서 틀리는 비율, 하나는 <b>본 적 없는 문제</b>에서 틀리는 비율입니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture06-final-project.pdf#page=46" target="_blank" rel="noopener"><img src="/assets/img/cs224n/06/slides/p046.jpg" width="1280" height="721" alt="언제 멈춰야 하는지 알려 주는 그림입니다" loading="lazy"><i style="left:35.4%;top:66%">1</i><i style="left:43.4%;top:91%">2</i><i style="left:47.4%;top:74%">3</i><i style="left:54.4%;top:89%">4</i></a><figcaption><p class="fx-o">배운 문제는 계속 잘 풀지만, 본 적 없는 문제는 <b>어느 순간부터 다시 나빠집니다.</b></p><p class="fx-q">가로는 배운 시간, 세로는 틀리는 비율입니다. 왼쪽에서 오른쪽으로 가며 두 선이 벌어지는 곳을 찾으세요.</p><ol class="fx-s"><li><b>처음</b> 둘 다 빠르게 좋아집니다.</li><li><b>t 지점</b> 본 적 없는 문제에서 가장 잘하는 순간입니다. 여기서 멈추면 됩니다.</li><li><b>위쪽 선 (validation)</b> t를 지나면 다시 올라갑니다. 외우기 시작한 것입니다.</li><li><b>아래쪽 선 (training)</b> 배운 문제는 계속 덜 틀립니다. 이것만 보면 <b>속습니다.</b></li></ol><dl class="fx-w"><div><dt>Error</dt><dd>틀리는 비율</dd></div><div><dt>Time</dt><dd>배운 시간</dd></div><div><dt>validation</dt><dd>살펴보는 자료, 본 적 없는 문제</dd></div><div><dt>training</dt><dd>배우는 자료</dd></div><div><dt>overfit</dt><dd>지나치게 외움</dd></div></dl><p class="fx-g"><b>그래서</b> 기출문제만 외운 학생과 같습니다. 기출 점수는 만점이지만 <b>새 문제</b>에서 드러납니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture06-final-project.pdf#page=46" target="_blank" rel="noopener">6강 슬라이드 p.46</a></p></figcaption></figure>

이렇게 지나치게 외우는 일을 <a class="term" href="#c-overfit">과적합</a>(overfitting)이라고 합니다. 그래서 자료를 서로 겹치지 않는 항아리로 나눕니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture06-final-project.pdf#page=47">p.47</a>

<figure class="pic">
<div class="flow">
<div class="st c-llm"><b>배우는 항아리 (train)</b>모델이 숫자를 고치며 배웁니다</div>
<div class="st c-plan"><b>맞추는 항아리 (tune)</b>학습률(learning rate)처럼 <b>사람이 정하는 숫자</b>를 고릅니다</div>
<div class="st c-mem"><b>살피는 항아리 (dev)</b>만드는 동안 잘돼 가는지 봅니다</div>
<div class="st hot"><b>마지막 항아리 (test)</b>다 끝난 뒤 <b>되도록 한 번만</b> 봅니다</div>
</div>
</figure>

왜 마지막 것은 한 번만 볼까요? 자꾸 보면서 고치면, 모델은 안 봤어도 **내가** 그 시험지를 외운 셈이 됩니다. 이 시험지에서만 통하는 것을 골라내기 때문입니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture06-final-project.pdf#page=48">p.48</a> 이 약속은 서로의 양심에 맡겨져 있습니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture06-final-project.pdf#page=45">p.45</a> (<a class="term" href="#c-heldout">본 적 없는 문제로 시험하기</a>)

자료가 적으면 돌아가며 나누는 **교차 검증**(cross-validation)을 씁니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture06-final-project.pdf#page=45">p.45</a>

## 5. 모델이 배우지 않을 때

### 5.1 마음가짐

슬라이드는 이렇게 시작합니다. "긍정적인 마음으로! 신경망은 **배우고 싶어 합니다.**" 배우지 못한다면 우리가 무언가로 막고 있는 것입니다. 그리고 냉정한 현실도 덧붙입니다. 고장 난 곳을 찾는 데 만드는 것보다 오래 걸릴 때가 많습니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture06-final-project.pdf#page=49">p.49</a>

### 5.2 순서

<figure class="pic">
<div class="flow">
<div class="st"><b>1. 아주 단순한 모델부터</b>복잡한데 고장 난 것은 고치기 어렵습니다</div>
<div class="st c-plan"><b>2. 예문 4~8개만 넣기</b>금방 돌고, 버그가 바로 보입니다</div>
<div class="st hot"><b>3. 그 몇 개를 100% 맞히나?</b>못 외우면 <b>고장 났거나 너무 약한 것</b>입니다</div>
<div class="st c-llm"><b>4. 자료를 모두 넣기</b>배운 것은 거의 100% 맞아야 합니다. 아니면 더 큰 모델이 필요합니다</div>
<div class="st c-tool"><b>5. 외우지 않게 달래기</b>살피는 항아리의 점수가 떨어지지 않을 때까지</div>
</div>
<figcaption><a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture06-final-project.pdf#page=50">p.50~51</a></figcaption>
</figure>

앞에서 외우는 것을 경계하라더니, 여기서는 일부러 외우게 합니다. 헷갈리기 쉬운 곳입니다. **외울 수 있는지 확인하는 것**은 기계가 멀쩡한지 보는 검사이고, 그다음에 외우기만 하지 않도록 다듬는 것이 진짜 목표입니다.

달래는 방법으로는 <a class="term" href="#c-dropout">드롭아웃</a>(dropout)을 넉넉히 쓰는 것이 비결이라고 합니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture06-final-project.pdf#page=51">p.51</a>

### 5.3 자세히 들여다보기

마지막 장의 제목은 "**자잘한 것이 중요하다!**"입니다. 자료를 직접 읽고, 모델이 내놓은 답을 직접 읽고, 틀린 것을 모아 까닭을 나눕니다(<a class="term" href="#c-erroranalysis">오류 분석</a>(error analysis)). 학습률 같은 숫자도 성패를 가릅니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture06-final-project.pdf#page=52">p.52</a>

> **핵심:** 작게 시작해 돌아가게 만들고, 하나씩 더하고, 마지막 시험지는 아껴 둡니다. 큰 모델 시대에도 이 기본기는 그대로입니다.

## 6. 마무리: 배운 내용과 용어 QnA

### 6.1 한눈에 다시 보기

<figure class="pic">
<div class="cols three">
<div class="box c-plan"><span class="bt">고르기</span>못이나 망치 하나를 고르고, 잴 수 있는지부터 확인합니다</div>
<div class="box c-mem"><span class="bt">나누기</span>배우는 것과 시험하는 것을 섞지 않습니다</div>
<div class="box c-tool"><span class="bt">고치기</span>작은 것부터 돌아가게 만들고 하나씩 더합니다</div>
</div>
</figure>

### 6.2 배운 내용 QnA

답을 먼저 떠올려 보고 펼쳐 보세요.

<details class="qa"><summary><span class="qn">Q1</span>마지막 시험 자료를 여러 번 보면 왜 안 되나요?</summary><div class="qa-a"><p>결과를 보며 고치는 동안 그 시험지에만 맞는 선택을 하게 됩니다. 점수는 오르지만 새 문제에서의 실력은 아닙니다.</p></div></details>
<details class="qa"><summary><span class="qn">Q2</span>예문 몇 개를 100% 맞히게 해 보는 까닭은요?</summary><div class="qa-a"><p>고장 났는지 확인하는 가장 빠른 방법입니다. 몇 개도 못 외우는 모델이 많은 것을 배울 리 없습니다.</p></div></details>
<details class="qa"><summary><span class="qn">Q3</span>"못에서 시작"과 "망치에서 시작"은 무엇이 다른가요?</summary><div class="qa-a"><p>앞은 풀고 싶은 문제를 먼저 정하고 방법을 찾습니다. 뒤는 관심 있는 방법을 먼저 정하고 쓸 곳을 찾습니다.</p></div></details>
<details class="qa"><summary><span class="qn">Q4</span>2019년 이후 연구 방식은 어떻게 바뀌었나요?</summary><div class="qa-a"><p>새 구조를 만드는 대신, 이미 많이 배운 큰 모델을 내려받아 다듬고 분석하는 쪽으로 옮겨 갔습니다.</p></div></details>

### 6.3 용어 QnA

본문에서 누르면 열리던 설명을 모았습니다. 한 줄로 답해 본 뒤 펼쳐 보세요.

{% include concepts/ablation.html %}
{% include concepts/overfit.html %}
{% include concepts/heldout.html %}
{% include concepts/dropout.html %}
{% include concepts/finetune.html %}
{% include concepts/erroranalysis.html %}
{% include concepts/llm.html %}
{% include concepts/posenc.html %}
{% include concepts/rag.html %}
{% include concepts/hallucination.html %}
{% include concepts/react.html %}
{% include concepts/cot.html %}

"미리 많이 배운 큰 모델을 내려받는다"는 말이 여러 번 나왔습니다. 그 모델은 어떻게 만들까요? 7강 사전학습(pretraining)입니다.

## 참고문헌

1. Diyi Yang (2026). *Final Projects and Practical Tips*, CS224N Lecture 6, Stanford University.
2. Liu et al. (2018). *Generating Wikipedia by Summarizing Long Sequences*. arXiv:1801.10198
3. Su et al. (2021). *RoFormer: Enhanced Transformer with Rotary Position Embedding*. arXiv:2104.09864
