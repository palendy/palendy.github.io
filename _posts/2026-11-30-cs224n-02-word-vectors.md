---
title: "단어 벡터 — 낱말의 뜻을 숫자 몇백 개에 담는 법"
subtitle: "CS224N 2강 · 이웃한 낱말만 보고 뜻을 배우는 word2vec과 GloVe"
date: 2026-11-30 00:02:00 +0900
last_modified_at: 2026-12-29
categories: [lectures, nlp-foundations]
tags: [Word Vectors, word2vec, Skip-gram, Negative Sampling, GloVe, Embeddings]
series: "Stanford CS224N 딥러닝 자연어 처리"
lecture_no: 2
lecture_date: "2026-01-08 (목)"
part: "1부 · 기초: 단어 벡터에서 RNN까지"
deck: true
summary: "컴퓨터에게 \"모텔\"과 \"호텔\"이 비슷하다는 것을 어떻게 알려 줄까요? 낱말의 뜻을 이웃 낱말에서 배워 숫자 목록에 담는 word2vec을 처음부터 따라가고, 세어서 만드는 GloVe와 잘 됐는지 재는 법까지 봅니다."
lesson: true
read_min: 24
---

<aside class="source-box"><p class="source-h">이 글은</p><p>Stanford CS224N 2강을 처음 배우는 사람의 눈높이로 다시 쓴 비공식 노트입니다. <a class="term" href="#c-llm">이렇게 표시된 용어</a>를 누르면 자세한 설명이 열리고, 닫으면 읽던 자리로 돌아옵니다. 옆에 붙인 쪽수를 누르면 원본 슬라이드가 열립니다.</p><table><tr><th>강의</th><td>Stanford <a href="https://web.stanford.edu/class/cs224n/" rel="noopener">CS224N: Natural Language Processing with Deep Learning</a> (2026 겨울) · 2강 Word Vectors</td></tr><tr><th>원본</th><td><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture02-wordvecs.pdf" rel="noopener">2강 슬라이드 PDF</a></td></tr><tr><th>영상</th><td><a href="https://youtu.be/nBor4jfWetQ" rel="noopener">비슷한 내용의 공개 영상</a> · 2026 겨울 학기 영상은 수강생에게만 공개됩니다. 링크는 비슷한 내용을 다룬 지난 학기 2강입니다.</td></tr></table></aside>

<div class="tldr" markdown="1">
먼저 결론만

- 컴퓨터는 낱말의 뜻을 모릅니다. 그래서 낱말마다 **숫자 수백 개로 된 목록**을 주고, 뜻이 비슷하면 숫자도 비슷하게 만듭니다. 이것이 단어 벡터(word vector)입니다.
- 숫자는 사람이 정하지 않습니다. 많은 글을 읽으며 **"이 낱말 옆에는 어떤 낱말이 올까?"** 맞히기를 하다 보면 저절로 정해집니다.
- 틀릴 때마다 숫자를 조금씩 고칩니다. 이 고치는 방법(**경사하강법**(gradient descent))은 LLM을 가르칠 때도 똑같이 씁니다.
- 그렇게 만든 숫자로 "왕 − 남자 + 여자 ≈ 여왕" 같은 계산이 됩니다.
</div>

1강에서 신경망(neural network)의 시대는 **낱말을 숫자로 바꾸는 일**에서 시작했다고 했습니다. 오늘은 그 숫자가 어디서 오는지 처음부터 끝까지 봅니다. 수식이 몇 개 나오지만, 하는 일은 모두 "비슷한 것끼리 가까이 두기"입니다.

## 1. 컴퓨터에게 뜻을 어떻게 알려 줄까

### 1.1 사전을 만들어 주기

우리에게 "나무"의 뜻은 머릿속에 떠오르는 나무들입니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture02-wordvecs.pdf#page=4">p.4</a> 컴퓨터에는 떠오를 것이 없습니다. 그래서 예전에는 **낱말끼리의 관계를 적은 사전**을 만들어 줬습니다. 가장 유명한 것이 워드넷(WordNet)입니다. 비슷한 말끼리 묶고, "판다는 곰의 한 종류"처럼 위아래 관계를 적었습니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture02-wordvecs.pdf#page=5">p.5</a>

막힌 곳은 셋입니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture02-wordvecs.pdf#page=6">p.6</a>

<figure class="pic">
<div class="cols three">
<div class="box c-env"><span class="bt">말맛이 없다</span>"능숙한"이 "좋은"의 비슷한 말로 적혀 있습니다. 하지만 "능숙한 날씨"라고는 하지 않습니다.</div>
<div class="box c-mem"><span class="bt">늘 늦다</span>"대박"의 새 쓰임처럼 말은 날마다 바뀌는데, 사람이 손으로 고쳐야 합니다.</div>
<div class="box c-plan"><span class="bt">얼마나 비슷한지 모른다</span>"비슷하다, 아니다"만 있고 <b>몇 점</b>만큼 비슷한지는 없습니다.</div>
</div>
</figure>

### 1.2 번호표 붙이기

통계의 시대에는 더 간단하게 했습니다. 낱말마다 자리를 하나씩 주고, 그 자리만 1로 켭니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture02-wordvecs.pdf#page=7">p.7</a>

<figure class="pic">
<svg viewBox="0 0 440 150" role="img" aria-label="모텔은 여덟째 칸만, 호텔은 다섯째 칸만 1이라 겹치는 칸이 없다"><text x="8" y="42">모텔</text><rect class="bx" x="56" y="20" width="30" height="34" rx="4"/><text x="71" y="42" text-anchor="middle" class="s">0</text><rect class="bx" x="90" y="20" width="30" height="34" rx="4"/><text x="105" y="42" text-anchor="middle" class="s">0</text><rect class="bx" x="124" y="20" width="30" height="34" rx="4"/><text x="139" y="42" text-anchor="middle" class="s">0</text><rect class="bx" x="158" y="20" width="30" height="34" rx="4"/><text x="173" y="42" text-anchor="middle" class="s">0</text><rect class="bx" x="192" y="20" width="30" height="34" rx="4"/><text x="207" y="42" text-anchor="middle" class="s">0</text><rect class="bx" x="226" y="20" width="30" height="34" rx="4"/><text x="241" y="42" text-anchor="middle" class="s">0</text><rect class="bx" x="260" y="20" width="30" height="34" rx="4"/><text x="275" y="42" text-anchor="middle" class="s">0</text><rect class="bx" x="294" y="20" width="30" height="34" rx="4" style="fill:#1f5eff;stroke:#1f5eff"/><text x="309" y="42" text-anchor="middle" style="fill:#fff">1</text><rect class="bx" x="328" y="20" width="30" height="34" rx="4"/><text x="343" y="42" text-anchor="middle" class="s">0</text><rect class="bx" x="362" y="20" width="30" height="34" rx="4"/><text x="377" y="42" text-anchor="middle" class="s">0</text><text x="402" y="42">…</text><text x="8" y="106">호텔</text><rect class="bx" x="56" y="84" width="30" height="34" rx="4"/><text x="71" y="106" text-anchor="middle" class="s">0</text><rect class="bx" x="90" y="84" width="30" height="34" rx="4"/><text x="105" y="106" text-anchor="middle" class="s">0</text><rect class="bx" x="124" y="84" width="30" height="34" rx="4"/><text x="139" y="106" text-anchor="middle" class="s">0</text><rect class="bx" x="158" y="84" width="30" height="34" rx="4"/><text x="173" y="106" text-anchor="middle" class="s">0</text><rect class="bx" x="192" y="84" width="30" height="34" rx="4" style="fill:#d96500;stroke:#d96500"/><text x="207" y="106" text-anchor="middle" style="fill:#fff">1</text><rect class="bx" x="226" y="84" width="30" height="34" rx="4"/><text x="241" y="106" text-anchor="middle" class="s">0</text><rect class="bx" x="260" y="84" width="30" height="34" rx="4"/><text x="275" y="106" text-anchor="middle" class="s">0</text><rect class="bx" x="294" y="84" width="30" height="34" rx="4"/><text x="309" y="106" text-anchor="middle" class="s">0</text><rect class="bx" x="328" y="84" width="30" height="34" rx="4"/><text x="343" y="106" text-anchor="middle" class="s">0</text><rect class="bx" x="362" y="84" width="30" height="34" rx="4"/><text x="377" y="106" text-anchor="middle" class="s">0</text><text x="402" y="106">…</text><text class="s" x="225" y="142" text-anchor="middle">둘 다 1인 칸이 하나도 없습니다</text></svg>
<figcaption>해설용 그림입니다. 진짜로는 칸이 아는 낱말 수만큼, 50만 개도 됩니다.</figcaption>
</figure>

이런 표시를 <a class="term" href="#c-onehot">원핫 벡터</a>(one-hot vector)라고 합니다. 문제는 **모든 낱말이 서로 똑같이 남남**이라는 것입니다. "시애틀 모텔"을 찾는 사람에게 "시애틀 호텔"을 보여 주고 싶어도, 컴퓨터 눈에 모텔과 호텔은 모텔과 바나나만큼 다릅니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture02-wordvecs.pdf#page=8">p.8</a>

필요한 것은 분명합니다. **비슷함이 숫자 안에 들어 있어야** 합니다.

## 2. 이웃을 보면 뜻을 안다

### 2.1 퍼스의 한마디

모르는 낱말 하나를 보겠습니다(해설용 예시).

- 식탁 위에 **텀블룩**이 놓여 있다.
- **텀블룩**에 물을 따라 마셨다.
- **텀블룩**을 떨어뜨려 깨뜨렸다.

텀블룩은 제가 지어낸 말입니다. 그런데 벌써 컵 비슷한 것이라고 짐작하셨을 겁니다. **뜻을 이웃 낱말에서 배운 것**입니다. 1957년 언어학자 퍼스는 이를 "낱말은 함께 다니는 친구를 보면 안다"라고 했습니다.

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">낱말 하나를 놓고, 실제 글에서 그 낱말이 나온 자리를 여럿 모아 봅니다. 앞뒤에 놓인 낱말들을 그 낱말의 <b>문맥</b>이라고 합니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture02-wordvecs.pdf#page=9" target="_blank" rel="noopener"><img src="/assets/img/cs224n/02/slides/p009.jpg" width="1280" height="721" alt="&quot;banking&quot;의 뜻은 어디에 있을까요" loading="lazy"><i style="left:9.4%;top:69%">1</i><i style="left:9.4%;top:74%">2</i><i style="left:9.4%;top:79%">3</i><i style="left:23.4%;top:93%">4</i></a><figcaption><p class="fx-o">한 낱말의 뜻을 <b>그 낱말 앞뒤에 온 낱말들</b>로 나타낸다는 그림입니다.</p><p class="fx-q">아래의 회색 상자에 신문 문장 세 개가 있습니다. 가운데 분홍 칸을 가려도 무슨 낱말일지 짐작해 보세요.</p><ol class="fx-s"><li><b>첫 문장</b> "정부의 빚 문제가 <b>은행</b> 위기로 번지며"입니다.</li><li><b>둘째 문장</b> "유럽에는 하나로 된 <b>은행</b> 규제가 필요하다"입니다.</li><li><b>셋째 문장</b> "인도가 <b>은행</b> 제도에 활력을 줬다"입니다.</li><li><b>양옆의 낱말</b> 빚, 위기, 규제, 제도. 이런 이웃들이 모여 banking을 설명합니다.</li></ol><dl class="fx-w"><div><dt>Distributional semantics</dt><dd>이웃에서 뜻을 찾는 생각</dd></div><div><dt>context</dt><dd>문맥, 앞뒤 낱말</dd></div><div><dt>window</dt><dd>앞뒤로 볼 범위</dd></div><div><dt>banking</dt><dd>은행업의</dd></div></dl><p class="fx-g"><b>그래서</b> 이웃을 모두 적어 둘 수는 없으니, 이 정보를 <b>숫자 목록 하나로 눌러 담는</b> 것이 다음 할 일입니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture02-wordvecs.pdf#page=9" target="_blank" rel="noopener">2강 슬라이드 p.9</a></p></figcaption></figure>

이 생각을 분포 의미론(distributional semantics)이라고 합니다. 매닝 교수와 강의진은 "현대 통계 언어 처리에서 가장 성공한 생각 가운데 하나"라고 소개합니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture02-wordvecs.pdf#page=9">p.9</a>

### 2.2 숫자 목록으로 담기

이제 목표를 정할 수 있습니다. 낱말마다 숫자 목록을 주되, **비슷한 이웃을 가진 낱말끼리 숫자가 비슷하게** 만듭니다. 이것이 <a class="term" href="#c-wordvec">단어 벡터</a>입니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture02-wordvecs.pdf#page=10">p.10</a>

<figure class="pic">
<div class="cols">
<div class="box c-llm"><span class="bt">banking (은행의)</span>0.286, 0.792, −0.177, −0.107, 0.109, −0.542, 0.349, 0.271</div>
<div class="box c-mem"><span class="bt">monetary (돈의)</span>0.413, 0.582, −0.007, 0.247, 0.216, −0.718, 0.147, 0.051</div>
</div>
<figcaption>슬라이드의 숫자입니다. 칸 하나하나에 "돈", "건물" 같은 이름은 없습니다. 모든 칸이 <b>함께</b> 뜻을 나타냅니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture02-wordvecs.pdf#page=10">p.10</a></figcaption>
</figure>

두 목록이 비슷한지는 <a class="term" href="#c-dot">내적</a>(dot product)으로 잽니다. 같은 자리끼리 곱해 모두 더하는 것입니다. 큰 자리에 함께 크고, 음수인 자리에 함께 음수면 점수가 커집니다.

남은 문제는 하나입니다. **이 숫자를 누가 정할까요?**

## 3. word2vec: 이웃 맞히기 놀이

### 3.1 놀이의 규칙

2013년 구글의 토마스 미콜로프(Tomas Mikolov) 팀은 아주 단순한 놀이로 답했습니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture02-wordvecs.pdf#page=11">p.11</a>

<figure class="pic">
<div class="flow">
<div class="st"><b>1. 아무 숫자나 준다</b>처음에는 낱말마다 뜻 없는 숫자</div>
<div class="st c-llm"><b>2. 글을 한 자리씩 지나간다</b>가운데 낱말 하나를 본다</div>
<div class="st c-plan"><b>3. 옆에 올 낱말을 맞힌다</b>숫자가 비슷할수록 "옆에 올 것 같다"</div>
<div class="st hot"><b>4. 틀린 만큼 고친다</b>진짜 이웃과 더 비슷하게</div>
<div class="st c-tool"><b>5. 수십억 번 되풀이한다</b>비슷한 낱말끼리 모인다</div>
</div>
</figure>

정답을 사람이 달아 줄 필요가 없습니다. **글 자체가 정답지**이기 때문입니다. 1강의 물음, "정답을 달지 않은 글에서 배울 수 없을까"가 여기서 풀립니다. LLM도 똑같은 덕을 봅니다.

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">"problems turning into banking crises(문제가 은행 위기로 번지며)"라는 글을 지나가고 있습니다. 지금 보는 낱말은 into입니다. 앞뒤로 <b>두 낱말씩</b> 보기로 정했습니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture02-wordvecs.pdf#page=12" target="_blank" rel="noopener"><img src="/assets/img/cs224n/02/slides/p012.jpg" width="1280" height="721" alt="한 자리에서 하는 일입니다" loading="lazy"><i style="left:45.4%;top:62%">1</i><i style="left:35.4%;top:40%">2</i><i style="left:23.4%;top:36%">3</i><i style="left:16.4%;top:66%">4</i></a><figcaption><p class="fx-o">가운데 낱말 하나를 보고 <b>양옆 네 낱말을 각각 맞혀 보는</b> 한 번의 놀이입니다.</p><p class="fx-q">가운데 빨간 칸에서 화살표 네 개가 나갑니다. 화살표마다 확률이 하나씩 붙어 있습니다.</p><ol class="fx-s"><li><b>가운데 낱말</b> 지금 자리(t)에 있는 into입니다.</li><li><b>바로 옆 둘</b> turning과 banking이 올 확률입니다. P(가|나)는 "나를 봤을 때 가일 확률"입니다.</li><li><b>한 칸 건너 둘</b> problems와 crises가 올 확률입니다.</li><li><b>아래 괄호</b> 앞뒤로 두 칸씩이 이번에 보는 범위(창)입니다. 더 먼 낱말은 무시합니다.</li></ol><dl class="fx-w"><div><dt>center word</dt><dd>가운데 낱말</dd></div><div><dt>outside context words</dt><dd>바깥의 이웃 낱말</dd></div><div><dt>window of size 2</dt><dd>앞뒤 두 칸까지</dd></div></dl><p class="fx-g"><b>그래서</b> 네 확률이 모두 높아지도록 into와 네 낱말의 숫자를 조금 고칩니다. 그리고 한 칸 옆으로 갑니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture02-wordvecs.pdf#page=12" target="_blank" rel="noopener">2강 슬라이드 p.12</a></p></figcaption></figure>

한 자리가 끝나면 가운데가 다음 낱말 banking으로 옮겨 갑니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture02-wordvecs.pdf#page=13">p.13</a>

### 3.2 얼마나 잘 맞혔는지 점수 매기기

모든 자리에서 진짜 이웃을 맞힌 확률을 곱하면 **전체 점수**가 됩니다. 이 점수가 높을수록 좋은 숫자입니다. 다만 1보다 작은 수를 수십억 번 곱하면 0에 가까워져 컴퓨터가 다루기 어렵습니다. 그래서 로그를 취해 **더하기**로 바꾸고, 앞에 마이너스를 붙여 **작을수록 좋은 점수**로 바꿉니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture02-wordvecs.pdf#page=14">p.14</a>

이렇게 "얼마나 틀렸나"를 숫자 하나로 나타낸 것을 <a class="term" href="#c-loss">손실</a>(loss)이라고 합니다. 이제 할 일은 하나입니다. **손실을 줄이자.**

### 3.3 비슷함을 확률로 바꾸기

"into 옆에 problems가 올 확률"은 어떻게 구할까요? 낱말마다 숫자 목록을 **두 벌** 줍니다. 가운데에 있을 때 쓰는 것(v)과 이웃일 때 쓰는 것(u)입니다. 계산이 쉬워지기 때문이고, 다 배운 뒤에는 둘을 평균해 하나로 씁니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture02-wordvecs.pdf#page=15">p.15</a> <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture02-wordvecs.pdf#page=25">p.25</a>

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">가운데 낱말 c와 후보 낱말 o가 있습니다. 두 낱말의 숫자 목록으로 "c 옆에 o가 올 확률"을 구하고 싶습니다. 확률이려면 <b>음수가 없어야</b> 하고 <b>모두 더해 1</b>이어야 합니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture02-wordvecs.pdf#page=17" target="_blank" rel="noopener"><img src="/assets/img/cs224n/02/slides/p017.jpg" width="1280" height="721" alt="비슷함이 확률이 되는 세 걸음입니다" loading="lazy"><i style="left:34.4%;top:14%">1</i><i style="left:2.2%;top:10%">2</i><i style="left:38.4%;top:35%">3</i><i style="left:26.4%;top:61%">4</i></a><figcaption><p class="fx-o">비슷함을 재고, 양수로 만들고, 전체로 나누면 <b>확률</b>이 됩니다.</p><p class="fx-q">맨 위의 분수를 봅니다. ①, ②, ③ 순서로 붙은 설명을 따라가세요.</p><ol class="fx-s"><li><b>① 비슷함을 잰다</b> 두 목록을 곱해 더합니다(내적). 비슷할수록 큰 수가 나옵니다.</li><li><b>② 양수로 만든다</b> exp는 어떤 수를 넣어도 양수를 돌려주고, 큰 수는 더 크게 키웁니다.</li><li><b>③ 전체로 나눈다</b> 아는 낱말 모두의 값을 더해 나눕니다. 그러면 합이 1이 됩니다.</li><li><b>아래의 식</b> 같은 일을 일반적으로 쓴 것입니다. 이름이 소프트맥스입니다.</li></ol><dl class="fx-w"><div><dt>Dot product</dt><dd>내적</dd></div><div><dt>Exponentiation</dt><dd>지수로 만들기</dd></div><div><dt>Normalize</dt><dd>합이 1이 되게 맞추기</dd></div><div><dt>vocabulary</dt><dd>아는 낱말 전부</dd></div><div><dt>probability distribution</dt><dd>합이 1인 확률들</dd></div></dl><p class="fx-g"><b>그래서</b> 가장 큰 것을 더 키워서 "맥스", 작은 것도 조금은 남겨서 "소프트"입니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture02-wordvecs.pdf#page=17" target="_blank" rel="noopener">2강 슬라이드 p.17</a></p></figcaption></figure>

이 "점수를 확률로 바꾸는 식"을 <a class="term" href="#c-softmax">소프트맥스</a>(softmax)라고 합니다. 이름을 기억해 두세요. LLM이 다음 토큰(token)을 고르는 마지막 단계도 바로 이것입니다.

숫자를 넣어 보겠습니다(해설용 예시). 후보가 셋뿐이고, 가운데 낱말과의 비슷함이 각각 2, 1, 0이라고 합시다.

<figure class="pic">
<p class="lab">소프트맥스를 지난 확률</p>
<div class="bars">
<div class="hot"><span>problems (점수 2)</span><span class="tr"><span style="width:67.0%"></span></span><span class="v">67%</span></div>
<div><span>crises (점수 1)</span><span class="tr"><span style="width:24.0%"></span></span><span class="v">24%</span></div>
<div><span>banana (점수 0)</span><span class="tr"><span style="width:9.0%"></span></span><span class="v">9%</span></div>
</div>
<figcaption>점수 차이가 확률에서는 더 크게 벌어지지만, 꼴찌도 0이 되지는 않습니다.</figcaption>
</figure>

## 4. 숫자는 어떻게 고치나

### 4.1 안개 낀 산에서 내려오기

손실은 산의 높이, 우리가 고를 수 있는 숫자들은 서 있는 자리라고 합시다. 안개 때문에 산 아래는 안 보입니다. 하지만 **발밑이 어느 쪽으로 기울었는지**는 압니다. 그쪽으로 한 걸음 내딛고, 다시 기울기(gradient)를 느끼고, 또 내딛습니다. 이것이 <a class="term" href="#c-graddesc">경사하강법</a>입니다.

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">안개 낀 산을 옆에서 잘라 본 모습이라고 생각하세요. 산의 높이가 얼마나 틀렸는지입니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture02-wordvecs.pdf#page=20" target="_blank" rel="noopener"><img src="/assets/img/cs224n/02/slides/p020.jpg" width="1280" height="721" alt="한 걸음씩 가장 낮은 곳으로 갑니다" loading="lazy"><i style="left:28.4%;top:53%">1</i><i style="left:44.4%;top:54%">2</i><i style="left:58.4%;top:73%">3</i><i style="left:78.4%;top:48%">4</i></a><figcaption><p class="fx-o">기울어진 쪽으로 <b>조금씩 내려가면</b> 가장 덜 틀리는 숫자에 닿습니다.</p><p class="fx-q">가로가 우리가 바꿀 수 있는 숫자, 세로가 얼마나 틀렸는지입니다. 왼쪽 위에서 시작해 점을 따라 오른쪽 아래로 내려갑니다.</p><ol class="fx-s"><li><b>시작</b> 아무 숫자에서나 출발합니다.</li><li><b>한 걸음</b> 지금 자리의 기울기를 보고 아래쪽으로 움직입니다. 가파르면 크게, 평평하면 작게 움직입니다.</li><li><b>바닥</b> 기울기가 0입니다. 더 내려갈 곳이 없습니다.</li><li><b>오른쪽 글</b> 진짜 손실은 이렇게 매끈한 그릇 모양이 아닙니다. 그래도 해 보면 대개 잘 됩니다.</li></ol><dl class="fx-w"><div><dt>Cost</dt><dd>틀린 정도</dd></div><div><dt>Learning step</dt><dd>한 걸음</dd></div><div><dt>Random initial value</dt><dd>아무렇게나 고른 시작점</dd></div><div><dt>Minimum</dt><dd>가장 낮은 곳</dd></div><div><dt>gradient</dt><dd>기울기</dd></div><div><dt>convex</dt><dd>그릇처럼 오목한</dd></div></dl><p class="fx-g"><b>그래서</b> 그림은 숫자가 하나일 때입니다. 실제로는 수백만 개의 숫자가 <b>동시에</b> 한 걸음씩 움직입니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture02-wordvecs.pdf#page=20" target="_blank" rel="noopener">2강 슬라이드 p.20</a></p></figcaption></figure>

한 걸음의 크기를 학습률(learning rate)이라고 합니다. 너무 작으면 하루 종일 걸리고, 너무 크면 골짜기를 건너뜁니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture02-wordvecs.pdf#page=21">p.21</a>

### 4.2 기울기를 풀어 보면

강의에서는 이 기울기를 칠판에서 직접 구합니다. 복잡해 보이지만 결과는 놀랄 만큼 단순합니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture02-wordvecs.pdf#page=19">p.19</a>

<figure class="pic">
<div class="eq"><div class="box c-llm"><b>고칠 방향</b><small>가운데 낱말을 옮길 쪽</small></div><i>=</i><div class="box c-tool"><b>진짜 이웃</b><small>글에 있던 낱말</small></div><i>−</i><div class="box c-plan"><b>예상한 이웃</b><small>확률만큼 섞은 평균</small></div></div>
<figcaption>슬라이드에 답은 없고, 해설로 덧붙인 결과입니다.</figcaption>
</figure>

**본 것에서 예상한 것을 뺍니다.** 예상이 딱 맞으면 차이가 0이라 고칠 것이 없습니다. 틀렸으면 진짜 이웃 쪽으로 당기고, 잘못 짚은 낱말에서는 밀어냅니다. 이 모양은 뒤에 나오는 신경망에서도 되풀이됩니다.

### 4.3 다 읽지 말고 조금씩

곧이곧대로 하면 글 전체, 수십억 자리를 다 본 뒤에야 한 걸음을 뗍니다. 그래서 **몇 자리만 뽑아 보고 바로** 고칩니다. 방향은 조금 삐뚤어도 걸음이 훨씬 잦아서 빨리 도착합니다. 이것을 확률적 경사하강법(SGD), 몇십 개씩 묶어 보는 것을 미니배치(mini-batch)라고 합니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture02-wordvecs.pdf#page=22">p.22</a> 오늘날의 LLM도 이 방식으로 배웁니다.

### 4.4 50만 개를 다 견줄 필요는 없다

막힌 곳이 하나 더 있습니다. 소프트맥스는 확률의 합을 1로 맞추려고 **아는 낱말 전부**와 비슷함을 계산합니다. 한 자리에서 50만 번입니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture02-wordvecs.pdf#page=26">p.26</a>

word2vec은 문제를 바꿉니다. "50만 개 가운데 무엇인가?" 대신 **"이 짝은 진짜인가, 가짜인가?"**를 묻습니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture02-wordvecs.pdf#page=26">p.26~27</a>

<figure class="pic">
<div class="cols">
<div class="box c-tool"><span class="bt">진짜 짝</span>into와 <b>banking</b>. 글에서 정말 옆에 있었습니다. 비슷하게 만듭니다.</div>
<div class="box c-bad"><span class="bt">가짜 짝 몇 개</span>into와 <b>바나나</b>, into와 <b>기린</b>. 아무렇게나 뽑았습니다. 멀어지게 만듭니다.</div>
</div>
</figure>

이것을 <a class="term" href="#c-negsample">네거티브 샘플링</a>(negative sampling)이라고 합니다. 50만 번이 몇 번으로 줄었습니다. 가짜는 자주 나오는 낱말에서 많이 뽑되, 드문 낱말도 조금 더 뽑히게 손봅니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture02-wordvecs.pdf#page=27">p.27</a>

### 4.5 그러자 낱말이 모였다

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">낱말마다 숫자가 수백 개라 그대로는 그릴 수 없습니다. 가까운 것은 가깝게 둔 채 종이 위로 눌러 편 지도입니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture02-wordvecs.pdf#page=24" target="_blank" rel="noopener"><img src="/assets/img/cs224n/02/slides/p024.jpg" width="1280" height="721" alt="다 배운 뒤 낱말들이 놓인 자리입니다" loading="lazy"><i style="left:10.4%;top:28%">1</i><i style="left:10.4%;top:62%">2</i><i style="left:25.4%;top:52%">3</i><i style="left:77.4%;top:70%">4</i></a><figcaption><p class="fx-o">시키지 않았는데도 <b>뜻이 비슷한 낱말끼리 모여</b> 있습니다.</p><p class="fx-q">가로세로에는 뜻이 없습니다. <b>누구 옆에 누가 있는지</b>만 보세요. 글자가 작으니 눌러서 크게 보면 좋습니다.</p><ol class="fx-s"><li><b>왼쪽 위</b> seven, eight, nine, zero. 숫자를 뜻하는 말입니다.</li><li><b>왼쪽 가운데</b> tuesday, christmas. 요일과 날입니다.</li><li><b>그 옆</b> 삼성(samsung)과 노키아(nokia)가 붙어 있습니다.</li><li><b>오른쪽</b> science, biology, physics. 학문 이름입니다.</li></ol><dl class="fx-w"><div><dt>objective function</dt><dd>줄이거나 키우려는 점수</dd></div><div><dt>space</dt><dd>숫자로 된 공간</dd></div></dl><p class="fx-g"><b>그래서</b> 이웃이 비슷한 낱말은 비슷한 답을 내야 하니, 숫자도 비슷해질 수밖에 없습니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture02-wordvecs.pdf#page=24" target="_blank" rel="noopener">2강 슬라이드 p.24</a></p></figcaption></figure>

아무도 "요일끼리 묶어라"라고 시키지 않았습니다. 이웃 맞히기만 했는데 뜻이 비슷한 것끼리 모였습니다.

## 5. 세면 되지 않나? 그리고 GloVe

### 5.1 처음부터 세는 방법

여기서 강의는 스스로 딴지를 겁니다. 글을 몇 번씩 되풀이해 읽지 말고, **누가 누구 옆에 몇 번 있었는지** 처음부터 표로 세어 두면 안 될까요? <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture02-wordvecs.pdf#page=30">p.30</a>

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">글이 딱 세 문장이라고 합시다. "나는 딥러닝을 좋아한다", "나는 NLP를 좋아한다", "나는 나는 것을 즐긴다". 낱말마다 <b>바로 옆에</b> 누가 몇 번 있었는지 셉니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture02-wordvecs.pdf#page=31" target="_blank" rel="noopener"><img src="/assets/img/cs224n/02/slides/p031.jpg" width="1280" height="721" alt="짧은 세 문장으로 만든 표입니다" loading="lazy"><i style="left:31.4%;top:48%">1</i><i style="left:31.4%;top:53%">2</i><i style="left:31.4%;top:59%">3</i><i style="left:2.2%;top:22%">4</i></a><figcaption><p class="fx-o">누가 누구 옆에 몇 번 있었는지 센 표이고, <b>한 줄이 곧 그 낱말의 벡터</b>입니다.</p><p class="fx-q">왼쪽에서 낱말을 하나 고르고 오른쪽으로 읽습니다.</p><ol class="fx-s"><li><b>I(나) 줄</b> like 칸이 2입니다. "I like"가 두 번 나왔기 때문입니다. enjoy 칸은 1입니다.</li><li><b>like 줄</b> deep과 NLP 옆에 한 번씩 있었습니다.</li><li><b>enjoy 줄</b> I와 flying 옆에 있었습니다.</li><li><b>왼쪽 위 글</b> 여기서는 한 칸 옆만 봤지만 보통 5~10칸을 봅니다.</li></ol><dl class="fx-w"><div><dt>co-occurrence</dt><dd>함께 나옴</dd></div><div><dt>counts</dt><dd>횟수</dd></div><div><dt>Symmetric</dt><dd>왼쪽인지 오른쪽인지 가리지 않음</dd></div><div><dt>corpus</dt><dd>모아 둔 글</dd></div></dl><p class="fx-g"><b>그래서</b> like와 enjoy는 둘 다 I 옆에 있어서 줄의 모양이 조금 닮았습니다. <b>세기만 해도</b> 비슷함이 보이기 시작합니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture02-wordvecs.pdf#page=31" target="_blank" rel="noopener">2강 슬라이드 p.31</a></p></figcaption></figure>

표의 한 줄이 곧 그 낱말의 숫자 목록이 됩니다. 실제로 이 길이 word2vec보다 먼저 있었습니다. 문제는 크기입니다. 낱말이 50만 개면 칸이 50만×50만이고 거의 다 0입니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture02-wordvecs.pdf#page=32">p.32</a>

그래서 표를 **중요한 줄기 몇백 개로 줄이는** 수학(<a class="term" href="#c-svd">SVD</a>)을 씁니다. 큰 사진을 알아볼 만큼만 남기고 줄이는 것과 비슷합니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture02-wordvecs.pdf#page=33">p.33</a> 다만 날것의 횟수로는 잘 안 됩니다. "the" 같은 낱말이 어디에나 너무 많아서입니다. 로그를 씌우거나 100번 넘으면 자르는 손질을 하면 훨씬 좋아집니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture02-wordvecs.pdf#page=34">p.34</a>

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">세어 만든 표를 손질하고 줄인 뒤, 낱말 몇 개를 지도에 놓았습니다. "운전하다"와 "운전사"처럼 <b>하는 일과 그 일을 하는 사람</b>을 함께 골랐습니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture02-wordvecs.pdf#page=35" target="_blank" rel="noopener"><img src="/assets/img/cs224n/02/slides/p035.jpg" width="1280" height="721" alt="손질한 표에서 뜻밖의 무늬가 나왔습니다" loading="lazy"><i style="left:38.4%;top:29%">1</i><i style="left:48.4%;top:46%">2</i><i style="left:56.4%;top:63%">3</i></a><figcaption><p class="fx-o">하는 일에서 하는 사람으로 가는 <b>방향이 거의 똑같습니다.</b></p><p class="fx-q">화살표 세 개의 길이와 기울기를 견줘 보세요.</p><ol class="fx-s"><li><b>운전하다 → 운전사</b> 오른쪽 위로 갑니다.</li><li><b>수영하다 → 수영 선수</b> 같은 쪽으로 비슷하게 갑니다.</li><li><b>가르치다 → 선생님</b> 역시 같은 쪽입니다.</li></ol><dl class="fx-w"><div><dt>DRIVE, SWIM, TEACH</dt><dd>운전하다, 수영하다, 가르치다</dd></div><div><dt>DRIVER, SWIMMER, TEACHER</dt><dd>운전사, 수영 선수, 선생님</dd></div><div><dt>semantic patterns</dt><dd>뜻의 무늬</dd></div></dl><p class="fx-g"><b>그래서</b> "~하는 사람"이라는 관계가 <b>화살표 하나</b>로 나타난 것입니다. 낱말의 자리뿐 아니라 자리의 차이에도 뜻이 있습니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture02-wordvecs.pdf#page=35" target="_blank" rel="noopener">2강 슬라이드 p.35</a></p></figcaption></figure>

### 5.2 둘의 좋은 점을 합치다

2014년 스탠퍼드의 GloVe는 이 무늬가 왜 생기는지 물었습니다. 답은 **횟수의 비율**이었습니다. 원래 논문의 예로 보면 이렇습니다.

<figure class="pic">
<div class="cols">
<div class="box c-mem"><span class="bt">"고체" 옆에는</span><b>얼음</b>이 자주, <b>증기</b>는 드물게 옵니다. 비율이 큽니다.</div>
<div class="box c-env"><span class="bt">"물" 옆에는</span>얼음도 증기도 자주 옵니다. 비율이 1쯤이라 둘을 가르지 못합니다.</div>
</div>
<figcaption>GloVe 논문의 예입니다. 뜻의 차이는 횟수가 아니라 비율에 있습니다.</figcaption>
</figure>

그래서 GloVe는 **두 벡터의 내적이 함께 나온 횟수의 로그와 같아지도록** 숫자를 맞춥니다. 그러면 벡터의 **뺄셈**이 비율을, 곧 뜻의 차이를 나타냅니다. 세어 둔 표를 쓰니 빠르고, 아주 큰 글에도 쓸 수 있습니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture02-wordvecs.pdf#page=36">p.36~37</a>

## 6. 잘 만들었는지 어떻게 아나

재는 방법은 두 갈래입니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture02-wordvecs.pdf#page=38">p.38</a>

<figure class="pic">
<div class="cols">
<div class="box c-plan"><span class="bt">안에서 재기</span>벡터만 놓고 작은 시험을 봅니다. <b>빠르지만</b>, 진짜 일에 도움이 되는지는 모릅니다.</div>
<div class="box c-tool"><span class="bt">밖에서 재기</span>진짜 일에 넣어 봅니다. <b>확실하지만</b> 오래 걸리고, 무엇 덕에 좋아졌는지 가리기 어렵습니다.</div>
</div>
</figure>

### 6.1 안에서 재기: 뜻으로 산수하기

"남자와 여자의 관계는, 왕과 누구의 관계와 같을까?" 숫자 목록이니 계산할 수 있습니다. **왕 − 남자 + 여자**를 구해 가장 가까운 낱말을 찾습니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture02-wordvecs.pdf#page=39">p.39</a>

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">남자와 여자처럼 짝을 이루는 낱말을 골라, GloVe가 준 자리에 놓고 짝끼리 점선으로 이었습니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture02-wordvecs.pdf#page=40" target="_blank" rel="noopener"><img src="/assets/img/cs224n/02/slides/p040.jpg" width="1280" height="721" alt="짝지은 낱말끼리 이은 선을 보세요" loading="lazy"><i style="left:31.4%;top:78%">1</i><i style="left:60.4%;top:76%">2</i><i style="left:27.4%;top:47%">3</i><i style="left:72.4%;top:31%">4</i></a><figcaption><p class="fx-o">남자 쪽에서 여자 쪽으로 가는 <b>점선들이 거의 나란합니다.</b></p><p class="fx-q">점선의 아래쪽 끝이 남자를, 위쪽 끝이 여자를 뜻하는 말입니다. 점선의 기울기만 보세요.</p><ol class="fx-s"><li><b>남자 – 여자</b> man에서 woman으로 올라갑니다.</li><li><b>왕 – 여왕</b> king에서 queen으로 올라갑니다. 기울기가 비슷합니다.</li><li><b>형제 – 자매</b> brother에서 sister로 갑니다.</li><li><b>공작 – 공작 부인</b> duke에서 duchess로 갑니다.</li></ol><dl class="fx-w"><div><dt>niece, nephew</dt><dd>조카딸, 조카</dd></div><div><dt>aunt, uncle</dt><dd>이모·고모, 삼촌</dd></div><div><dt>heir, heiress</dt><dd>상속인</dd></div><div><dt>emperor, empress</dt><dd>황제, 황후</dd></div></dl><p class="fx-g"><b>그래서</b> 그래서 왕의 자리에서 "남자에서 여자로 가는 화살표"만큼 움직이면 <b>여왕 근처</b>에 닿습니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture02-wordvecs.pdf#page=40" target="_blank" rel="noopener">2강 슬라이드 p.40</a></p></figcaption></figure>

매력적이지만 강의는 두 가지를 짚습니다. 답을 찾을 때 문제에 나온 낱말은 **빼고** 찾습니다. 빼지 않으면 "왕"이 그대로 답으로 나오기 쉽습니다. 그리고 관계가 곧은 선으로 들어 있지 않으면 이 시험은 알아채지 못합니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture02-wordvecs.pdf#page=39">p.39</a>

사람의 느낌과 견주는 방법도 있습니다. 사람들에게 두 낱말이 얼마나 비슷한지 10점 만점으로 매기게 하고, 벡터의 점수가 같은 순서로 오르내리는지 봅니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture02-wordvecs.pdf#page=41">p.41~42</a>

<figure class="pic">
<p class="lab">사람이 매긴 비슷함</p>
<div class="bars">
<div class="hot"><span>호랑이 · 고양이</span><span class="tr"><span style="width:73.5%"></span></span><span class="v">7.35</span></div>
<div><span>비행기 · 자동차</span><span class="tr"><span style="width:57.7%"></span></span><span class="v">5.77</span></div>
<div><span>주식 · 재규어</span><span class="tr"><span style="width:9.2%"></span></span><span class="v">0.92</span></div>
</div>
<figcaption>WordSim353이라는 자료의 일부입니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture02-wordvecs.pdf#page=41">p.41</a></figcaption>
</figure>

### 6.2 밖에서 재기: 사람 이름 찾기

"크리스 매닝은 팰로앨토에 산다"에서 사람 이름과 땅 이름을 찾는 일(<a class="term" href="#c-ner">개체명 인식</a>(named entity recognition, NER))에 넣어 봤습니다. 예전 방식의 특징만 쓰면 시험 점수가 85.4, GloVe 벡터를 더하면 88.3이었습니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture02-wordvecs.pdf#page=43">p.43</a> 벡터를 만든 방법과 전혀 다른 일에서도 도움이 된 것입니다.

> **핵심:** 낱말의 뜻을 사람이 적어 주지 않았습니다. **옆자리 맞히기를 시켰더니** 뜻이 숫자에 배어들었습니다. LLM은 이 놀이를 훨씬 크게, 훨씬 긴 문맥으로 하는 것입니다.

남은 약점도 있습니다. 낱말마다 목록이 **하나뿐**이라, 먹는 배와 타는 배가 같은 숫자를 갖습니다. 문맥에 따라 숫자가 바뀌는 길은 7강에서 나옵니다(해설).

## 7. 마무리: 배운 내용과 용어 QnA

### 7.1 한눈에 다시 보기

<figure class="pic">
<div class="flow">
<div class="st bad"><b>사전과 번호표</b>얼마나 비슷한지 모름</div>
<div class="st c-plan"><b>이웃이 뜻이다</b>1957년 퍼스</div>
<div class="st c-llm"><b>word2vec</b>이웃 맞히기로 숫자를 배움</div>
<div class="st c-mem"><b>GloVe</b>세어 둔 횟수의 비율을 뺄셈에 담음</div>
<div class="st c-tool"><b>재기</b>유추 문제, 사람 점수, 진짜 일</div>
</div>
</figure>

### 7.2 배운 내용 QnA

답을 먼저 떠올려 보고 펼쳐 보세요.

<details class="qa"><summary><span class="qn">Q1</span>번호표(원핫)로는 왜 "모텔"을 찾는 사람에게 "호텔"을 보여 줄 수 없나요?</summary><div class="qa-a"><p>낱말마다 켜진 칸이 달라서 겹치는 곳이 없습니다. 어떤 두 낱말을 견줘도 비슷함이 0입니다.</p></div></details>
<details class="qa"><summary><span class="qn">Q2</span>word2vec은 정답을 누가 달아 주나요?</summary><div class="qa-a"><p>아무도 달지 않습니다. 글에서 실제로 옆에 있던 낱말이 정답입니다.</p></div></details>
<details class="qa"><summary><span class="qn">Q3</span>숫자를 고치는 방향을 한마디로 하면요?</summary><div class="qa-a"><p>진짜 이웃에서 모델이 예상한 이웃의 평균을 뺀 쪽입니다. 예상이 맞으면 고칠 것이 없습니다.</p></div></details>
<details class="qa"><summary><span class="qn">Q4</span>네거티브 샘플링은 무엇을 아끼나요?</summary><div class="qa-a"><p>50만 낱말 모두와 견주는 계산입니다. 진짜 짝 하나와 가짜 짝 몇 개만 가려내면 됩니다.</p></div></details>
<details class="qa"><summary><span class="qn">Q5</span>GloVe가 본 "뜻의 차이"는 어디에 있나요?</summary><div class="qa-a"><p>함께 나온 횟수의 비율입니다. 로그를 쓰면 비율이 뺄셈이 되어 벡터의 차이로 나타납니다.</p></div></details>

### 7.3 용어 QnA

본문에서 누르면 열리던 설명을 모았습니다. 한 줄로 답해 본 뒤 펼쳐 보세요.

{% include concepts/onehot.html %}
{% include concepts/wordvec.html %}
{% include concepts/dot.html %}
{% include concepts/loss.html %}
{% include concepts/softmax.html %}
{% include concepts/graddesc.html %}
{% include concepts/negsample.html %}
{% include concepts/svd.html %}
{% include concepts/ner.html %}
{% include concepts/llm.html %}
{% include concepts/embedding.html %}
{% include concepts/attention.html %}
{% include concepts/decoding.html %}
{% include concepts/hallucination.html %}
{% include concepts/rag.html %}
{% include concepts/react.html %}
{% include concepts/cot.html %}

오늘은 낱말 하나를 숫자로 바꿨습니다. 3강에서는 그 숫자를 여러 층으로 쌓은 신경망에 넣고, 층이 깊어도 **어느 숫자를 얼마나 고칠지** 한 번에 구하는 법을 배웁니다.

## 참고문헌

1. Diyi Yang (2026). *Word Vectors*, CS224N Lecture 2, Stanford University.
2. Mikolov et al. (2013). *Efficient Estimation of Word Representations in Vector Space*. arXiv:1301.3781
3. Mikolov et al. (2013). *Distributed Representations of Words and Phrases and their Compositionality*. arXiv:1310.4546
4. Pennington, Socher, Manning (2014). *GloVe: Global Vectors for Word Representation*. EMNLP.
