---
title: "어텐션과 트랜스포머 — 모든 낱말이 서로를 바로 본다"
subtitle: "CS224N 5강 · 병목을 푼 어텐션에서, 순환을 버린 트랜스포머까지"
date: 2026-11-30 00:05:00 +0900
last_modified_at: 2026-12-29
categories: [lectures, transformers]
tags: [Attention, Self-Attention, Transformer, Multi-Head Attention, Positional Encoding, LayerNorm]
series: "Stanford CS224N 딥러닝 자연어 처리"
lecture_no: 5
lecture_date: "2026-01-20 (화)"
part: "2부 · 트랜스포머와 기말 프로젝트"
deck: true
summary: "책 한 권을 쪽지 한 장으로 기억하던 번역기에게 \"책을 펴 놓고 보라\"고 한 것이 어텐션입니다. 여기서 한 걸음 더 나아가 RNN을 버리고 어텐션만 남긴 트랜스포머를, 부품 하나하나가 왜 필요한지 따라가며 조립합니다."
lesson: true
read_min: 28
---

<aside class="source-box"><p class="source-h">이 글은</p><p>Stanford CS224N 5강을 처음 배우는 사람의 눈높이로 다시 쓴 비공식 노트입니다. <a class="term" href="#c-llm">이렇게 표시된 용어</a>를 누르면 자세한 설명이 열리고, 닫으면 읽던 자리로 돌아옵니다. 옆에 붙인 쪽수를 누르면 원본 슬라이드가 열립니다.</p><table><tr><th>강의</th><td>Stanford <a href="https://web.stanford.edu/class/cs224n/" rel="noopener">CS224N: Natural Language Processing with Deep Learning</a> (2026 겨울) · 5강 Attention and Transformers</td></tr><tr><th>원본</th><td><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture05-transformers.pdf" rel="noopener">5강 슬라이드 PDF</a></td></tr><tr><th>영상</th><td><a href="https://youtu.be/LWMzyfvuehA" rel="noopener">비슷한 내용의 공개 영상</a> · 2026 겨울 학기 영상은 수강생에게만 공개됩니다. 링크는 같은 주제를 다룬 2023 겨울 8강입니다.</td></tr></table></aside>

<div class="tldr" markdown="1">
먼저 결론만

- **어텐션**(attention)은 지금 필요한 곳을 골라 보는 방법입니다. 관련 있는 만큼 비율을 매기고, 그 비율대로 섞어 옵니다.
- 처음에는 번역기의 병목(bottleneck)을 푸는 보조 장치였습니다. 2017년 **"이것만 있으면 RNN이 필요 없지 않나?"**라는 물음에서 트랜스포머(Transformer)가 나왔습니다.
- 어텐션만으로는 순서를 모르고, 구부리지 못하고, 미래를 훔쳐봅니다. 그래서 **위치 정보(positional encoding), 피드포워드(feed-forward), 가리개**(mask)를 더합니다.
- 깊게 쌓으려고 지름길(잔차 연결(residual connection))과 크기 맞추기(층 정규화(layer normalization))를 넣으면 완성입니다. 지금의 LLM이 이것을 수십 층 쌓은 것입니다.
</div>

4강은 두 가지 숙제를 남겼습니다. RNN은 **먼 앞을 잊고**, 번역기는 문장 전체를 **한 칸에 욱여넣습니다.** 이번 강의의 앞부분은 그 이야기를 한 번 더 짚고 시작합니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture05-transformers.pdf#page=3">p.3~21</a> 여기서는 바로 해법으로 가겠습니다.

## 1. 어텐션: 책을 펴 놓고 보자

### 1.1 첫 생각: 모두의 평균

마지막 한 칸만 넘기는 대신, 읽는 동안 생긴 **모든 칸의 기억을 평균** 내면 어떨까요? <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture05-transformers.pdf#page=23">p.23</a> 한 칸보다는 낫습니다. 하지만 "나는 그 영화를 아주 좋아했다"에서 "그"와 "좋아했다"를 똑같이 치는 것은 아깝습니다. **중요한 칸을 더 많이** 섞고 싶습니다. 이것이 <a class="term" href="#c-attention">어텐션</a>입니다.

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">사전에서 낱말을 찾는다고 해 봅시다. 찾는 말과 <b>똑같은</b> 이름표가 있으면 그 옆의 내용을 가져옵니다. 어텐션은 이것을 조금 느슨하게 바꾼 것입니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture05-transformers.pdf#page=24" target="_blank" rel="noopener"><img src="/assets/img/cs224n/05/slides/p024.jpg" width="1280" height="721" alt="오른쪽의 사전 찾기를 먼저 보세요" loading="lazy"><i style="left:54.4%;top:64%">1</i><i style="left:2.4%;top:64%">2</i><i style="left:11.4%;top:81%">3</i><i style="left:31.4%;top:66%">4</i></a><figcaption><p class="fx-o">하나만 고르는 대신, <b>비슷한 만큼 조금씩 모두</b> 가져와 섞습니다.</p><p class="fx-q">오른쪽을 먼저 보고 왼쪽을 보세요. q는 찾는 말, k는 이름표, v는 내용입니다.</p><ol class="fx-s"><li><b>오른쪽: 사전</b> d를 찾으니 이름표 d가 맞고, 내용 v4만 나옵니다.</li><li><b>왼쪽: 어텐션</b> q가 이름표 다섯 개와 모두 비슷함을 잽니다.</li><li><b>굵은 선</b> 선의 굵기가 비율입니다. k4가 가장 비슷해 가장 많이 가져옵니다.</li><li><b>섞기</b> 비율을 곱해 모두 더하면 답이 됩니다.</li></ol><dl class="fx-w"><div><dt>lookup table</dt><dd>찾아보는 표</dd></div><div><dt>softly</dt><dd>느슨하게, 0과 1 사이로</dd></div><div><dt>weighted sum</dt><dd>비율을 곱해 더하기</dd></div><div><dt>query, keys, values</dt><dd>질의, 키, 값</dd></div></dl><p class="fx-g"><b>그래서</b> "느슨하게" 바꾼 덕분에 <b>조금씩 고치며 배울 수</b> 있습니다. 하나만 딱 고르는 일에는 기울기가 없습니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture05-transformers.pdf#page=24" target="_blank" rel="noopener">5강 슬라이드 p.24</a></p></figcaption></figure>

세 낱말을 기억해 두세요. 이 글 끝까지 나옵니다.

<figure class="pic">
<div class="cols three">
<div class="box c-bad"><span class="bt">질의 (query)</span>"나는 지금 <b>무엇을 찾고 있나</b>"</div>
<div class="box c-plan"><span class="bt">키 (key)</span>"나는 <b>이런 것을 갖고 있다</b>"는 이름표</div>
<div class="box c-tool"><span class="bt">값 (value)</span>실제로 건네줄 <b>내용</b></div>
</div>
</figure>

### 1.2 번역기에 달아 보기

4강의 "그가 내 얼굴에 파이를 던졌다" 번역기입니다. 이제 쓰는 쪽이 한 낱말을 쓸 때마다 원문의 네 칸을 **모두** 돌아봅니다. 순서는 셋입니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture05-transformers.pdf#page=25">p.25~31</a>

<figure class="pic">
<div class="flow">
<div class="st c-llm"><b>1. 점수</b>지금 쓰는 칸과 원문의 칸마다 얼마나 관련 있나 (내적(dot product))</div>
<div class="st c-plan"><b>2. 비율</b>점수를 합이 1인 비율로 (<a class="term" href="#c-softmax">소프트맥스</a>(softmax))</div>
<div class="st c-tool"><b>3. 섞기</b>비율대로 원문의 기억을 섞어 옴</div>
</div>
</figure>

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">프랑스어 "il a m'entarté"를 다 읽고, 영어 문장의 첫 낱말을 쓰려고 합니다. 지금 쓰는 칸이 원문 네 칸과 각각 점수를 매겼습니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture05-transformers.pdf#page=30" target="_blank" rel="noopener"><img src="/assets/img/cs224n/05/slides/p030.jpg" width="1280" height="721" alt="첫 낱말을 쓰려는 순간입니다" loading="lazy"><i style="left:17.4%;top:85%">1</i><i style="left:12.4%;top:51%">2</i><i style="left:12.4%;top:36%">3</i><i style="left:23.4%;top:17%">4</i><i style="left:41.4%;top:84%">5</i></a><figcaption><p class="fx-o">원문 네 칸 가운데 <b>지금 필요한 칸을 가장 많이</b> 가져옵니다. 여기서는 il(그가)입니다.</p><p class="fx-q">맨 아래 네 낱말에서 시작해 위로 올라갑니다.</p><ol class="fx-s"><li><b>원문의 칸</b> 읽는 RNN이 낱말마다 남긴 기억입니다.</li><li><b>점수</b> 지금 쓰는 초록 칸과 하나씩 내적한 값입니다.</li><li><b>비율</b> 소프트맥스로 바꾼 막대입니다. il의 막대만 높이 솟았습니다.</li><li><b>섞은 결과</b> 비율대로 섞은 기억입니다. 거의 il의 뜻입니다.</li><li><b>쓰는 칸</b> 이 결과를 받아 "he"를 씁니다.</li></ol><dl class="fx-w"><div><dt>Attention scores</dt><dd>관련 점수</dd></div><div><dt>Attention distribution</dt><dd>합이 1인 비율</dd></div><div><dt>Attention output</dt><dd>섞어 온 결과</dd></div><div><dt>hidden states</dt><dd>칸마다의 기억</dd></div></dl><p class="fx-g"><b>그래서</b> 쪽지 한 장 대신 <b>책을 펴 놓고</b> 쓰는 모습입니다. 어느 줄을 볼지는 낱말마다 새로 정합니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture05-transformers.pdf#page=30" target="_blank" rel="noopener">5강 슬라이드 p.30</a></p></figcaption></figure>

가져온 것과 자기 기억을 합쳐 첫 낱말 "he"를 씁니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture05-transformers.pdf#page=31">p.31</a> 다음 낱말을 쓸 때는 처음부터 다시 돌아보고, 이번에는 다른 칸에 눈길을 줍니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture05-transformers.pdf#page=32">p.32~36</a>

### 1.3 한꺼번에 풀린 것들

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">어텐션을 붙인 번역기가 무엇이 좋아졌는지 모았습니다. 낱말을 쓸 때마다 <b>원문의 어디를 봤는지</b>도 칠해 두었습니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture05-transformers.pdf#page=37" target="_blank" rel="noopener"><img src="/assets/img/cs224n/05/slides/p037.jpg" width="1280" height="721" alt="오른쪽 아래 작은 표도 함께 보세요" loading="lazy"><i style="left:2.2%;top:38%">1</i><i style="left:2.2%;top:51%">2</i><i style="left:2.2%;top:63%">3</i><i style="left:75.4%;top:90%">4</i><i style="left:2.2%;top:84%">5</i></a><figcaption><p class="fx-o">성적이 오르고, 병목이 풀리고, <b>어디를 봤는지까지</b> 보입니다.</p><p class="fx-q">오른쪽 아래 표는 가로가 쓴 영어, 세로가 원문이고, 진할수록 많이 본 것입니다. 왼쪽 목록을 훑고, 오른쪽 아래 표를 읽으세요.</p><ol class="fx-s"><li><b>병목이 풀림</b> 원문을 바로 보니 한 칸에 욱여넣지 않아도 됩니다.</li><li><b>잊음이 덜함</b> 먼 칸까지 지름길이 생겨 신호가 바로 갑니다.</li><li><b>들여다볼 수 있음</b> he를 쓸 때는 il을 봤습니다.</li><li><b>표의 맨 아랫줄</b> "entarté(파이로 때렸다)" 한 낱말이 hit, with a pie에 걸쳐 진합니다.</li><li><b>작은 경고</b> 글 길이의 제곱만큼 계산이 듭니다.</li></ol><dl class="fx-w"><div><dt>alignment</dt><dd>두 말의 낱말 짝짓기</dd></div><div><dt>interpretability</dt><dd>속을 들여다볼 수 있음</dd></div><div><dt>quadratic cost</dt><dd>길이의 제곱으로 드는 비용</dd></div></dl><p class="fx-g"><b>그래서</b> 낱말끼리 짝지으라고 가르친 적이 없습니다. <b>번역을 잘하려다 보니</b> 저절로 배웠습니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture05-transformers.pdf#page=37" target="_blank" rel="noopener">5강 슬라이드 p.37</a></p></figcaption></figure>

그리고 강사는 괄호 안에 작은 경고를 답니다. 어텐션의 계산은 **글 길이의 제곱**으로 늘어납니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture05-transformers.pdf#page=37">p.37</a> 이 비용은 글 끝에서 다시 만납니다.

어텐션은 번역에만 쓰는 것이 아닙니다. "질의 하나와 값 여러 개가 있을 때, 질의에 맞춰 값을 섞어 오는 방법"이라면 무엇이든 어텐션입니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture05-transformers.pdf#page=38">p.38</a>

## 2. 순환을 버리자

### 2.1 대담한 물음

RNN이 하는 일은 결국 **앞의 정보를 지금 자리로 나르는 것**입니다. 그런데 어텐션도 그 일을 합니다. 더 멀리서, 더 정확하게요. 그렇다면 RNN은 왜 필요할까요? <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture05-transformers.pdf#page=39">p.39</a>

2017년 구글의 연구자들이 논문 제목으로 답했습니다. "Attention Is All You Need(필요한 것은 어텐션뿐)". <a class="term" href="#c-transformer">트랜스포머</a>의 시작입니다.

<figure class="pic">
<div class="cols">
<div class="box c-bad"><span class="bt">RNN</span>한 낱말씩 차례로 읽습니다. 백 번째 낱말은 아흔아홉 번을 기다립니다.</div>
<div class="box c-tool"><span class="bt">어텐션만</span>모든 낱말이 <b>동시에</b> 서로를 봅니다. 한꺼번에 계산하는 데 능한 GPU와 잘 맞습니다.</div>
</div>
</figure>

### 2.2 셀프 어텐션: 같은 글 안에서 서로 보기

번역기에서는 쓰는 문장이 원문을 봤습니다. 이것을 **크로스 어텐션**(cross-attention)이라고 합니다. 이제 필요한 것은 **같은 글의 낱말끼리** 보는 <a class="term" href="#c-selfattn">셀프 어텐션</a>(self-attention)입니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture05-transformers.pdf#page=40">p.40</a>

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">"I went to Stanford CS 224n and learned(나는 스탠퍼드 CS224n에 가서 배웠다)"라는 글입니다. 지금 learned가 앞의 낱말들을 돌아보고 있습니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture05-transformers.pdf#page=41" target="_blank" rel="noopener"><img src="/assets/img/cs224n/05/slides/p041.jpg" width="1280" height="721" alt="&quot;learned&quot;가 앞의 낱말들을 돌아봅니다" loading="lazy"><i style="left:68.4%;top:62%">1</i><i style="left:15.4%;top:69%">2</i><i style="left:44.4%;top:18%">3</i><i style="left:15.4%;top:48%">4</i></a><figcaption><p class="fx-o">learned의 질의가 낱말마다의 키와 맞춰지고, <b>막대 높이가 가져올 비율</b>입니다.</p><p class="fx-q">맨 아래 낱말과 그 위 막대를 짝지어 보세요.</p><ol class="fx-s"><li><b>묻는 쪽</b> learned 위에만 빨간 q가 있습니다. "나는 무엇을, 어디서 배웠지?"라고 묻는 셈입니다.</li><li><b>대답하는 쪽</b> 낱말마다 이름표 k와 내용 v를 갖고 있습니다.</li><li><b>높은 막대</b> CS와 자기 자신을 가장 많이 봅니다.</li><li><b>낮은 막대</b> I, to, and는 거의 보지 않습니다.</li></ol><dl class="fx-w"><div><dt>Hypothetical Example</dt><dd>꾸며 낸 예</dd></div><div><dt>attention weights</dt><dd>어텐션 비율</dd></div><div><dt>learned</dt><dd>배웠다</dd></div></dl><p class="fx-g"><b>그래서</b> 이 일을 learned만이 아니라 <b>모든 낱말이 동시에</b> 합니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture05-transformers.pdf#page=41" target="_blank" rel="noopener">5강 슬라이드 p.41</a></p></figcaption></figure>

실제 계산은 이렇습니다. 낱말마다 숫자 목록 하나가 있고, 여기에 배운 표 셋(Q, K, V)을 각각 곱해 **질의, 키, 값 세 벌**을 만듭니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture05-transformers.pdf#page=42">p.42</a> 낱말마다 묻는 사람이면서 대답하는 사람이 되는 셈입니다.

작은 예로 따라가 보겠습니다(해설용 예시). "그 요리사가 만든 **음식**"에서 "음식"이 앞을 봅니다.

<figure class="pic">
<p class="lab">"음식"의 질의와 맞춰 본 비율</p>
<div class="bars">
<div class="hot"><span>요리사</span><span class="tr"><span style="width:55.0%"></span></span><span class="v">55%</span></div>
<div><span>만든</span><span class="tr"><span style="width:35.0%"></span></span><span class="v">35%</span></div>
<div><span>그</span><span class="tr"><span style="width:10.0%"></span></span><span class="v">10%</span></div>
</div>
<figcaption>이 비율로 세 낱말의 값을 섞습니다. 그러면 "음식"의 숫자에 "요리사가 만든"이라는 뜻이 배어듭니다.</figcaption>
</figure>

2강의 단어 벡터(word vector)는 낱말마다 하나뿐이었습니다. 셀프 어텐션을 지나면 **문맥에 따라 달라지는 숫자**가 됩니다. "먹는 배"와 "타는 배"가 드디어 갈라집니다(해설).

## 3. 어텐션만으로는 모자란 세 가지

강의는 여기서 표 하나를 채워 갑니다. 왼쪽은 문제, 오른쪽은 해결입니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture05-transformers.pdf#page=43">p.43~51</a>

### 3.1 순서를 모른다 → 위치를 더한다

비율대로 섞기는 순서를 보지 않습니다. "개가 사람을 물었다"와 "사람이 개를 물었다"가 똑같아집니다(해설용 예시). 그래서 낱말의 숫자에 **"나는 몇 번째"라는 숫자**를 더해 줍니다. 이것이 <a class="term" href="#c-posenc">위치 정보</a>입니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture05-transformers.pdf#page=44">p.44</a>

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">자리마다 다른 숫자 목록을 만들어야 합니다. 1, 2, 3을 그대로 더하면 긴 글에서 숫자가 너무 커집니다. 그래서 빠르고 느린 <b>물결 여러 개</b>를 씁니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture05-transformers.pdf#page=45" target="_blank" rel="noopener"><img src="/assets/img/cs224n/05/slides/p045.jpg" width="1280" height="721" alt="자리마다 다른 무늬를 줍니다" loading="lazy"><i style="left:37.4%;top:28%">1</i><i style="left:45.4%;top:55%">2</i><i style="left:2.4%;top:64%">3</i><i style="left:2.4%;top:88%">4</i></a><figcaption><p class="fx-o">자리마다 물결들의 높이를 읽으면, <b>겹치지 않는 고유한 무늬</b>가 됩니다.</p><p class="fx-q">오른쪽 그림에서 세로로 한 줄을 그어 보세요. 그 줄이 한 자리의 숫자 목록입니다.</p><ol class="fx-s"><li><b>무늬</b> 가로가 몇 번째 낱말인지, 세로가 목록의 칸입니다. 색이 숫자의 크기입니다.</li><li><b>위와 아래</b> 위쪽 칸은 빠르게, 아래쪽 칸은 느리게 바뀝니다.</li><li><b>장점</b> 되풀이되는 물결이라 더 긴 글에도 통할 것 같았습니다.</li><li><b>단점</b> 배울 수 없고, 더 긴 글에는 실제로 잘 통하지 않았습니다.</li></ol><dl class="fx-w"><div><dt>sinusoidal</dt><dd>물결 모양의</dd></div><div><dt>Dimension</dt><dd>목록의 칸</dd></div><div><dt>Index in the sequence</dt><dd>몇 번째 낱말</dd></div><div><dt>extrapolate</dt><dd>배운 범위 밖으로 넓히기</dd></div></dl><p class="fx-g"><b>그래서</b> 시계와 비슷합니다. 초침은 빨리, 시침은 느리게 돌지만 <b>둘을 함께 보면</b> 시각이 하나로 정해집니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture05-transformers.pdf#page=45" target="_blank" rel="noopener">5강 슬라이드 p.45</a></p></figcaption></figure>

물결 대신 자리마다의 숫자를 **그냥 배우게** 할 수도 있습니다. 다만 배운 길이를 넘어서면 쓸 수 없습니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture05-transformers.pdf#page=46">p.46</a> 요즘은 "내가 몇 번째인가"보다 "**너와 나는 몇 칸 떨어졌나**"를 알려 주는 방법을 많이 씁니다(CS329Z 2강).

### 3.2 구부리지 않는다 → 작은 신경망을 붙인다

3강에서 구부리는 단계가 없으면 층을 쌓아도 소용없다고 했습니다. 어텐션은 값을 섞기만 할 뿐 구부리지 않습니다. 그래서 어텐션이 끝날 때마다 낱말 하나하나를 **작은 신경망**(neural network)에 통과시킵니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture05-transformers.pdf#page=47">p.47~48</a>

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">"The chef who … food"라는 문장이 아래에서 들어갑니다. 넓은 띠가 어텐션이고, 작은 네모 FF가 낱말마다 붙는 작은 신경망입니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture05-transformers.pdf#page=48" target="_blank" rel="noopener"><img src="/assets/img/cs224n/05/slides/p048.jpg" width="1280" height="721" alt="어텐션과 작은 신경망을 번갈아 쌓습니다" loading="lazy"><i style="left:45.4%;top:84%">1</i><i style="left:44.4%;top:70%">2</i><i style="left:43.4%;top:51%">3</i><i style="left:42.4%;top:36%">4</i></a><figcaption><p class="fx-o"><b>함께 보기(띠)와 혼자 생각하기(네모)</b>를 번갈아 쌓습니다.</p><p class="fx-q">아래에서 위로 올라갑니다.</p><ol class="fx-s"><li><b>낱말</b> 낱말마다 숫자 목록 하나입니다.</li><li><b>띠: 어텐션</b> 모든 낱말이 서로를 봅니다.</li><li><b>네모: 작은 신경망</b> 낱말마다 따로, 그러나 <b>같은 신경망</b>을 씁니다. 여기서 구부립니다.</li><li><b>다시 띠</b> 같은 짝을 또 쌓습니다.</li></ol><dl class="fx-w"><div><dt>feed-forward network (FF)</dt><dd>앞으로만 가는 작은 신경망</dd></div><div><dt>nonlinearities</dt><dd>구부리는 단계</dd></div><div><dt>re-averages</dt><dd>다시 섞기만 함</dd></div></dl><p class="fx-g"><b>그래서</b> 네모가 없으면 섞고 또 섞을 뿐이라, 몇 층을 쌓아도 <b>한 번 섞은 것과 크게 다르지 않습니다.</b></p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture05-transformers.pdf#page=48" target="_blank" rel="noopener">5강 슬라이드 p.48</a></p></figcaption></figure>

<figure class="pic">
<div class="cols">
<div class="box c-llm"><span class="bt">어텐션</span>낱말끼리 <b>이야기를 나누는</b> 시간</div>
<div class="box c-plan"><span class="bt">피드포워드</span>들은 것을 <b>혼자 곱씹는</b> 시간</div>
</div>
<figcaption>해설용 비유입니다.</figcaption>
</figure>

### 3.3 미래를 훔쳐본다 → 가린다

언어 모델(language model)은 다음 낱말을 맞히며 배웁니다. 그런데 모든 낱말이 서로를 보면 **정답이 뻔히 보입니다.** 시험지 뒷장에 답이 붙은 셈입니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture05-transformers.pdf#page=49">p.49</a>

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">"The chef who(그 요리사는, ~한)"라는 문장을 배우는 중입니다. 낱말마다 <b>어느 낱말을 봐도 되는지</b> 표로 나타냈습니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture05-transformers.pdf#page=50" target="_blank" rel="noopener"><img src="/assets/img/cs224n/05/slides/p050.jpg" width="1280" height="721" alt="가로줄 하나가 낱말 하나의 시야입니다" loading="lazy"><i style="left:58.4%;top:45%">1</i><i style="left:58.4%;top:56%">2</i><i style="left:58.4%;top:67%">3</i><i style="left:33.4%;top:85%">4</i></a><figcaption><p class="fx-o">회색 칸은 <b>아직 나오지 않은 낱말</b>이라 못 보게 막았습니다.</p><p class="fx-q">왼쪽 낱말이 위쪽 낱말을 보는 것입니다. 가로줄을 하나씩 읽으세요. 흰 칸만 볼 수 있습니다.</p><ol class="fx-s"><li><b>START 줄</b> 자기만 볼 수 있습니다.</li><li><b>The 줄</b> START와 The를 봅니다.</li><li><b>chef 줄</b> who는 못 봅니다. who가 <b>맞혀야 할 정답</b>이니까요.</li><li><b>왼쪽 아래 식</b> 막을 때는 점수를 음의 무한대로 놓습니다. 소프트맥스를 지나면 비율이 정확히 0이 됩니다.</li></ol><dl class="fx-w"><div><dt>Masking the future</dt><dd>미래 가리기</dd></div><div><dt>peek</dt><dd>훔쳐보기</dd></div><div><dt>parallelization</dt><dd>한꺼번에 계산하기</dd></div><div><dt>chef</dt><dd>요리사</dd></div></dl><p class="fx-g"><b>그래서</b> 계단 모양의 가리개 한 장으로 <b>문장 하나에서 문제 네 개</b>를 동시에 풉니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture05-transformers.pdf#page=50" target="_blank" rel="noopener">5강 슬라이드 p.50</a></p></figcaption></figure>

이렇게 가려 두면 한 문장의 모든 자리를 **한꺼번에** 채점할 수 있습니다. RNN처럼 차례를 기다릴 필요가 없습니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture05-transformers.pdf#page=50">p.50</a> 이것을 <a class="term" href="#c-causalmask">가리개(마스킹)</a>라고 합니다.

## 4. 트랜스포머 조립하기

### 4.1 여러 개의 눈

한 낱말을 볼 때도 까닭은 여럿입니다. "누가 배웠나"도 궁금하고 "무엇을 배웠나"도 궁금합니다. 눈이 하나면 둘을 섞어 어중간하게 봅니다. 그래서 어텐션을 **여러 벌** 둡니다. <a class="term" href="#c-multihead">멀티헤드 어텐션</a>(multi-head attention)입니다.

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">같은 문장, 같은 learned입니다. 이번에는 질의와 키를 두 벌 만들어 따로따로 보게 했습니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture05-transformers.pdf#page=55" target="_blank" rel="noopener"><img src="/assets/img/cs224n/05/slides/p055.jpg" width="1280" height="721" alt="같은 &quot;learned&quot;를 두 눈으로 봅니다" loading="lazy"><i style="left:9.4%;top:28%">1</i><i style="left:52.4%;top:28%">2</i></a><figcaption><p class="fx-o">눈 하나는 <b>이름</b>을, 다른 눈은 <b>문장의 짜임</b>을 봅니다.</p><p class="fx-q">왼쪽과 오른쪽 상자의 막대가 어디서 높은지 견줘 보세요.</p><ol class="fx-s"><li><b>첫 번째 눈</b> Stanford, CS, 224n이 높습니다. "어디서 배웠나"를 봅니다.</li><li><b>두 번째 눈</b> I, went, 그리고 자기 자신이 높습니다. "누가 무엇을 했나"를 봅니다.</li></ol><dl class="fx-w"><div><dt>Attention head</dt><dd>어텐션의 눈 하나</dd></div><div><dt>entities</dt><dd>이름 붙은 것들</dd></div><div><dt>syntactically relevant words</dt><dd>문장 짜임에서 관련 있는 낱말</dd></div></dl><p class="fx-g"><b>그래서</b> 꾸며 낸 예입니다. 실제로 무엇을 볼지는 <b>배우면서 정해지고</b>, 사람이 이름 붙이기 어려운 눈도 많습니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture05-transformers.pdf#page=55" target="_blank" rel="noopener">5강 슬라이드 p.55</a></p></figcaption></figure>

눈을 여덟 개로 늘려도 계산이 여덟 배가 되지는 않습니다. 낱말의 숫자 목록을 **여덟 토막으로 나눠** 한 토막씩 맡기기 때문입니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture05-transformers.pdf#page=57">p.57~58</a>

작은 손질이 하나 더 있습니다. 숫자 목록이 길면 내적이 너무 커져 소프트맥스가 한곳으로 쏠리고, 그러면 기울기(gradient)가 거의 사라집니다. 그래서 점수를 **길이의 제곱근으로 나눠** 달랩니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture05-transformers.pdf#page=59">p.59</a>

### 4.2 깊이 쌓기 위한 두 가지 요령

첫 번째는 <a class="term" href="#c-residual">잔차 연결</a>입니다.

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">층을 아주 많이 쌓으면 오히려 배우지 못하는 일이 있었습니다. 4강의 "신호가 사라지는" 문제입니다. 해법은 놀랄 만큼 단순합니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture05-transformers.pdf#page=61" target="_blank" rel="noopener"><img src="/assets/img/cs224n/05/slides/p061.jpg" width="1280" height="721" alt="층을 건너뛰는 지름길입니다" loading="lazy"><i style="left:6.4%;top:40%">1</i><i style="left:6.4%;top:64%">2</i><i style="left:2.4%;top:79%">3</i><i style="left:60.4%;top:60%">4</i></a><figcaption><p class="fx-o">층의 결과에 <b>들어온 것을 그대로 더해</b> 줍니다.</p><p class="fx-q">위 그림과 아래 그림의 차이를 찾아보세요.</p><ol class="fx-s"><li><b>예전</b> 들어온 것을 층이 통째로 바꿉니다.</li><li><b>지름길을 단 것</b> 아래로 돌아가는 선이 하나 생겼습니다. 층은 <b>바꿀 만큼만</b> 배우면 됩니다.</li><li><b>왜 좋은가</b> 더하기는 기울기를 그대로 넘깁니다. 지름길로 가면 신호가 줄지 않습니다.</li><li><b>오른쪽 산 그림</b> 손실의 땅 모양입니다. 지름길이 없으면 울퉁불퉁하고, 있으면 매끈한 그릇이라 내려가기 쉽습니다.</li></ol><dl class="fx-w"><div><dt>Residual connections</dt><dd>잔차 연결, 지름길</dd></div><div><dt>Layer</dt><dd>층</dd></div><div><dt>identity function</dt><dd>그대로 내보내는 함수</dd></div><div><dt>Loss landscape</dt><dd>손실의 땅 모양</dd></div></dl><p class="fx-g"><b>그래서</b> 글을 처음부터 새로 쓰지 말고, <b>원고에 빨간 펜으로 고칠 곳만</b> 적으라는 것과 같습니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture05-transformers.pdf#page=61" target="_blank" rel="noopener">5강 슬라이드 p.61</a></p></figcaption></figure>

두 번째는 <a class="term" href="#c-layernorm">층 정규화</a>입니다. 층을 지날 때마다 숫자의 크기가 들쭉날쭉해지니, 낱말마다 **평균 0, 퍼짐 1**로 맞춰 줍니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture05-transformers.pdf#page=62">p.62</a> 두 요령을 묶어 그림에서는 "Add & Norm"이라고 적습니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture05-transformers.pdf#page=60">p.60</a>

### 4.3 완성

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">지금까지 만든 부품이 모두 나옵니다. 언어 모델로 쓰는 트랜스포머 디코더입니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture05-transformers.pdf#page=63" target="_blank" rel="noopener"><img src="/assets/img/cs224n/05/slides/p063.jpg" width="1280" height="721" alt="아래에서 위로, 부품이 모두 모였습니다" loading="lazy"><i style="left:57.4%;top:90%">1</i><i style="left:57.4%;top:81%">2</i><i style="left:57.4%;top:62%">3</i><i style="left:57.4%;top:52%">4</i><i style="left:57.4%;top:41%">5</i><i style="left:49.4%;top:15%">6</i></a><figcaption><p class="fx-o">낱말이 아래로 들어가 <b>같은 묶음을 여러 번</b> 지나고, 위에서 다음 낱말의 확률이 나옵니다.</p><p class="fx-q">맨 아래에서 위로 올라갑니다.</p><ol class="fx-s"><li><b>낱말을 숫자로</b> 2강의 단어 벡터입니다.</li><li><b>위치 더하기</b> 몇 번째인지 알려 줍니다.</li><li><b>가린 멀티헤드 어텐션</b> 앞의 낱말만, 여러 눈으로 봅니다.</li><li><b>Add & Norm</b> 지름길을 더하고 크기를 맞춥니다.</li><li><b>피드포워드</b> 낱말마다 혼자 곱씹습니다.</li><li><b>맨 위</b> 낱말마다 점수를 내고 확률로 바꿉니다.</li></ol><dl class="fx-w"><div><dt>Masked</dt><dd>미래를 가린</dd></div><div><dt>Block</dt><dd>되풀이하는 한 묶음</dd></div><div><dt>Linear</dt><dd>곱하고 더하기</dd></div><div><dt>Probabilities</dt><dd>확률</dd></div><div><dt>Repeat for number of encoder blocks</dt><dd>묶음 수만큼 되풀이</dd></div></dl><p class="fx-g"><b>그래서</b> GPT, Llama, Claude처럼 글을 쓰는 LLM은 <b>이 그림을 크게 키운 것</b>이라고 보면 됩니다(해설).</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture05-transformers.pdf#page=63" target="_blank" rel="noopener">5강 슬라이드 p.63</a></p></figcaption></figure>

<figure class="pic">
<div class="eq"><div class="box c-mem"><b>낱말 + 위치</b></div><i>→</i><div class="box c-llm"><b>어텐션</b></div><i>→</i><div class="box c-plan"><b>피드포워드</b></div><i>→</i><div class="box c-tool"><b>확률</b></div></div>
<figcaption>가운데 두 개를 한 묶음(블록)으로 수십 번 되풀이합니다. GPT 같은 LLM이 바로 이 모양입니다.</figcaption>
</figure>

가리개를 없애 앞뒤를 모두 보게 하면 **인코더**(encoder)가 됩니다. 글을 새로 쓰지는 못하지만 이해하는 데 좋습니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture05-transformers.pdf#page=64">p.64</a> 둘을 이으면 번역에 맞는 **인코더-디코더**(encoder-decoder)가 됩니다.

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">번역할 때는 원문을 앞뒤로 다 읽어도 됩니다. 훔쳐볼 답이 아니니까요. 그래서 읽는 쪽에는 가리개가 없습니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture05-transformers.pdf#page=65" target="_blank" rel="noopener"><img src="/assets/img/cs224n/05/slides/p065.jpg" width="1280" height="721" alt="처음 나온 트랜스포머의 전체 모습입니다" loading="lazy"><i style="left:45.4%;top:93%">1</i><i style="left:64.4%;top:38%">2</i><i style="left:73.4%;top:93%">3</i><i style="left:88.4%;top:42%">4</i></a><figcaption><p class="fx-o">왼쪽이 <b>원문을 읽고</b>, 오른쪽이 그것을 <b>돌아보며 새 글을 씁니다.</b></p><p class="fx-q">왼쪽 탑을 아래에서 위로 본 뒤, 오른쪽으로 넘어가는 선을 따라가세요.</p><ol class="fx-s"><li><b>왼쪽: 읽는 탑</b> 가리개 없는 어텐션과 피드포워드입니다.</li><li><b>넘어가는 선</b> 읽은 결과가 오른쪽 탑의 가운데로 들어갑니다.</li><li><b>오른쪽: 쓰는 탑</b> 먼저 자기가 쓴 말을 가린 채 봅니다.</li><li><b>가운데 어텐션</b> 질의는 쓰는 쪽, 키와 값은 읽는 쪽에서 옵니다. 크로스 어텐션입니다.</li></ol><dl class="fx-w"><div><dt>bidirectional</dt><dd>앞뒤 양쪽으로</dd></div><div><dt>unidirectional</dt><dd>한쪽으로만</dd></div><div><dt>Encoder-Decoder</dt><dd>읽는 쪽과 쓰는 쪽</dd></div><div><dt>cross-attention</dt><dd>다른 글을 보는 어텐션</dd></div></dl><p class="fx-g"><b>그래서</b> 1.2절에서 RNN에 달았던 어텐션이 <b>그대로 남고</b>, RNN만 사라졌습니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture05-transformers.pdf#page=65" target="_blank" rel="noopener">5강 슬라이드 p.65</a></p></figcaption></figure>

## 5. 결과와 남은 물음

### 5.1 더 좋고, 더 싸다

2017년 논문의 번역 성적입니다. 영어를 독일어로 옮기는 시험에서 가장 좋았고, 가르치는 데 든 계산은 훨씬 적었습니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture05-transformers.pdf#page=67">p.67</a>

<figure class="pic">
<p class="lab">영어 → 독일어 번역 점수 (BLEU, 높을수록 좋음)</p>
<div class="bars">
<div><span>구글의 RNN 번역기</span><span class="tr"><span style="width:82.0%"></span></span><span class="v">24.6</span></div>
<div><span>합성곱 번역기</span><span class="tr"><span style="width:83.9%"></span></span><span class="v">25.16</span></div>
<div class="hot"><span>트랜스포머</span><span class="tr"><span style="width:94.7%"></span></span><span class="v">28.4</span></div>
</div>
<figcaption>앞의 두 숫자는 슬라이드의 표, 트랜스포머의 숫자는 원래 논문의 표에서 가져왔습니다.</figcaption>
</figure>

긴 글을 쓰는 일에서도 어텐션을 단 RNN을 앞질렀습니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture05-transformers.pdf#page=68">p.68</a>

### 5.2 제곱의 비용

모든 낱말이 서로를 보니, 글이 두 배면 계산은 **네 배**입니다.

<figure class="pic">
<div class="cols three">
<div class="box c-tool"><span class="bt">1,000 낱말</span>100만 번</div>
<div class="box c-plan"><span class="bt">1만 낱말</span>1억 번</div>
<div class="box c-bad"><span class="bt">5만 낱말</span>25억 번</div>
</div>
</figure>

수많은 연구가 이 비용을 줄이려고 했습니다. 그런데 강의의 결론은 뜻밖입니다. 큰 LLM은 **거의 모두 제곱짜리를 그대로** 씁니다. 모델이 커질수록 어텐션 밖의 계산이 더 큰 몫을 차지하고, 싸게 만든 방법은 크게 키우면 성적이 떨어지는 편이었기 때문입니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture05-transformers.pdf#page=69">p.69~70</a>

그러면 싼 어텐션은 쓸모없을까요? 아니면 제대로만 하면 훨씬 긴 글을 다루는 모델이 열릴까요? 강의는 물음으로 끝냅니다. 요즘은 두 방식을 섞은 모델이 나오고 있습니다(<a class="term" href="#c-linattn">선형 어텐션</a>).

> **핵심:** 어텐션은 "필요한 곳을 비율대로 섞어 오기"입니다. 트랜스포머는 여기에 **순서, 구부리기, 가리개**를 채우고, **지름길과 크기 맞추기**로 깊게 쌓은 것입니다.

## 6. 마무리: 배운 내용과 용어 QnA

### 6.1 한눈에 다시 보기

<figure class="pic">
<div class="cols">
<div class="box c-llm"><span class="bt">순서를 모른다</span>위치 정보를 더합니다</div>
<div class="box c-plan"><span class="bt">구부리지 않는다</span>낱말마다 작은 신경망을 통과시킵니다</div>
<div class="box c-bad"><span class="bt">미래를 본다</span>뒤쪽 점수를 음의 무한대로 가립니다</div>
<div class="box c-mem"><span class="bt">한 가지만 본다</span>눈을 여러 개 둡니다</div>
<div class="box c-tool"><span class="bt">깊으면 못 배운다</span>지름길을 놓고 크기를 맞춥니다</div>
</div>
</figure>

### 6.2 배운 내용 QnA

답을 먼저 떠올려 보고 펼쳐 보세요.

<details class="qa"><summary><span class="qn">Q1</span>질의, 키, 값은 각각 무엇인가요?</summary><div class="qa-a"><p>질의는 지금 찾는 것, 키는 저마다 단 이름표, 값은 건네줄 내용입니다. 질의와 키를 맞춰 비율을 정하고, 그 비율로 값을 섞습니다.</p></div></details>
<details class="qa"><summary><span class="qn">Q2</span>어텐션이 병목을 푼 까닭은요?</summary><div class="qa-a"><p>쓰는 쪽이 원문의 모든 칸을 그때그때 바로 볼 수 있어서, 한 칸에 모두 담을 필요가 없어졌습니다.</p></div></details>
<details class="qa"><summary><span class="qn">Q3</span>트랜스포머가 RNN보다 빨리 배우는 까닭은요?</summary><div class="qa-a"><p>앞 낱말이 끝나기를 기다리지 않습니다. 가리개 덕분에 문장의 모든 자리를 동시에 계산하고 채점합니다.</p></div></details>
<details class="qa"><summary><span class="qn">Q4</span>가리개가 없으면 무슨 일이 생기나요?</summary><div class="qa-a"><p>다음 낱말을 맞히는 문제에서 정답을 미리 보게 됩니다. 배울 때는 만점이지만, 실제로 쓸 때는 아무것도 못 합니다.</p></div></details>
<details class="qa"><summary><span class="qn">Q5</span>잔차 연결은 무엇을 해 주나요?</summary><div class="qa-a"><p>층을 건너뛰는 길을 놓아, 고치라는 신호가 작아지지 않고 앞쪽 층까지 닿게 합니다.</p></div></details>

### 6.3 용어 QnA

본문에서 누르면 열리던 설명을 모았습니다. 한 줄로 답해 본 뒤 펼쳐 보세요.

{% include concepts/attention.html %}
{% include concepts/transformer.html %}
{% include concepts/selfattn.html %}
{% include concepts/posenc.html %}
{% include concepts/causalmask.html %}
{% include concepts/multihead.html %}
{% include concepts/residual.html %}
{% include concepts/layernorm.html %}
{% include concepts/softmax.html %}
{% include concepts/linattn.html %}
{% include concepts/llm.html %}
{% include concepts/rnn.html %}
{% include concepts/kvcache.html %}
{% include concepts/dot.html %}
{% include concepts/vanishgrad.html %}
{% include concepts/decoding.html %}
{% include concepts/hallucination.html %}
{% include concepts/lstm.html %}
{% include concepts/embedding.html %}
{% include concepts/backprop.html %}
{% include concepts/activation.html %}
{% include concepts/rag.html %}
{% include concepts/react.html %}
{% include concepts/cot.html %}

여기까지가 신경망의 바닥입니다. 6강은 잠깐 숨을 고르며 **연구 프로젝트를 어떻게 하는지** 이야기하고, 7강에서 이 트랜스포머에게 인터넷을 읽힙니다.

## 참고문헌

1. Diyi Yang (2026). *Attention and Transformers*, CS224N Lecture 5, Stanford University.
2. Bahdanau, Cho, Bengio (2014). *Neural Machine Translation by Jointly Learning to Align and Translate*. arXiv:1409.0473
3. Vaswani et al. (2017). *Attention Is All You Need*. arXiv:1706.03762
4. He et al. (2016). *Deep Residual Learning for Image Recognition*. CVPR.
5. Ba, Kiros, Hinton (2016). *Layer Normalization*. arXiv:1607.06450
