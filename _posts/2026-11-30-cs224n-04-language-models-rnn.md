---
title: "언어 모델과 RNN — \"다음 말 맞히기\"를 기계에게 가르치다"
subtitle: "CS224N 4강 · n-gram에서 순환 신경망, 그리고 번역 기계까지"
date: 2026-11-30 00:04:00 +0900
last_modified_at: 2026-12-29
categories: [lectures, nlp-foundations]
tags: [Language Modeling, n-gram, RNN, Perplexity, Vanishing Gradient, Seq2seq, Machine Translation]
series: "Stanford CS224N 딥러닝 자연어 처리"
lecture_no: 4
lecture_date: "2026-01-15 (목)"
part: "1부 · 기초: 단어 벡터에서 RNN까지"
deck: true
summary: "LLM의 뿌리는 \"다음 낱말 맞히기\"입니다. 세어서 맞히던 n-gram이 어디서 막혔고, 읽으면서 기억하는 순환 신경망(RNN)이 무엇을 풀었으며, 왜 먼 옛일을 잊는지, 그리고 번역으로 어떻게 세상을 놀라게 했는지 봅니다."
lesson: true
read_min: 24
---

<aside class="source-box"><p class="source-h">이 글은</p><p>Stanford CS224N 4강을 처음 배우는 사람의 눈높이로 다시 쓴 비공식 노트입니다. <a class="term" href="#c-llm">이렇게 표시된 용어</a>를 누르면 자세한 설명이 열리고, 닫으면 읽던 자리로 돌아옵니다. 옆에 붙인 쪽수를 누르면 원본 슬라이드가 열립니다.</p><table><tr><th>강의</th><td>Stanford <a href="https://web.stanford.edu/class/cs224n/" rel="noopener">CS224N: Natural Language Processing with Deep Learning</a> (2026 겨울) · 4강 Language Models and Recurrent Neural Networks</td></tr><tr><th>원본</th><td><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture04-rnnlm.pdf" rel="noopener">4강 슬라이드 PDF</a></td></tr><tr><th>영상</th><td><a href="https://youtu.be/fyc0Jzr74y4" rel="noopener">비슷한 내용의 공개 영상</a> · 2026 겨울 학기 영상은 수강생에게만 공개됩니다. 링크는 RNN을 다룬 2024 봄 5강입니다.</td></tr></table></aside>

<div class="tldr" markdown="1">
먼저 결론만

- **언어 모델**(language model)은 지금까지의 말을 보고 다음 낱말의 확률을 내는 기계입니다. 챗GPT도 언어 모델입니다.
- 옛 방법은 앞 낱말 몇 개를 보고 **횟수를 셌습니다**. 못 본 말 앞에서 막히고, 먼 앞의 말을 버렸습니다.
- **RNN**은 한 낱말씩 읽으며 기억을 고쳐 씁니다. 아무리 긴 글도 같은 크기로 읽지만, 실제로는 **먼 옛일을 잊습니다.**
- 읽는 RNN과 쓰는 RNN을 이은 번역기가 2년 만에 옛 방법을 밀어냈습니다. 그러나 문장 전체를 한 칸에 욱여넣는 **병목**(bottleneck)이 남았습니다.
</div>

강의 계획표의 첫 줄에는 이런 메모가 붙어 있습니다. "이것이 이 수업에서 **가장 중요한 개념**이다! 오늘날 NLP의 대부분이 여기서 나온다." <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture04-rnnlm.pdf#page=2">p.2</a> 그 개념이 다음 낱말 맞히기입니다.

## 1. 언어 모델: 다음 낱말 맞히기

### 1.1 무엇을 하는 기계인가

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">"the students opened their ___"는 "학생들이 자기 ___을 폈다"입니다. 책일 수도, 노트북일 수도 있습니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture04-rnnlm.pdf#page=3" target="_blank" rel="noopener"><img src="/assets/img/cs224n/04/slides/p003.jpg" width="1280" height="721" alt="빈칸에 들어갈 말을 떠올려 보세요" loading="lazy"><i style="left:62.4%;top:28%">1</i><i style="left:2.2%;top:46%">2</i><i style="left:2.2%;top:83%">3</i></a><figcaption><p class="fx-o">앞말을 보고 <b>다음 낱말 후보마다 확률을 매기는</b> 것이 언어 모델입니다.</p><p class="fx-q">위쪽 빈칸에서 뻗은 화살표부터 보세요.</p><ol class="fx-s"><li><b>빈칸의 후보</b> 책, 노트북, 시험지, 그리고 마음(open their minds)까지 됩니다.</li><li><b>같은 말을 식으로</b> "지금까지의 낱말 x가 이럴 때, 다음 낱말이 무엇일 확률"입니다.</li><li><b>이름</b> 이 일을 하는 기계를 언어 모델이라고 부릅니다.</li></ol><dl class="fx-w"><div><dt>given a sequence of words</dt><dd>낱말의 줄이 주어졌을 때</dd></div><div><dt>probability distribution</dt><dd>후보마다의 확률</dd></div><div><dt>vocabulary</dt><dd>아는 낱말 전부</dd></div></dl><p class="fx-g"><b>그래서</b> 답은 하나가 아니라 <b>확률의 목록</b>입니다. 그래서 LLM에게 같은 질문을 해도 답이 조금씩 다를 수 있습니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture04-rnnlm.pdf#page=3" target="_blank" rel="noopener">4강 슬라이드 p.3</a></p></figcaption></figure>

이 일을 하는 기계를 <a class="term" href="#c-langmodel">언어 모델</a>이라고 합니다. 이미 날마다 쓰고 있습니다. 휴대폰 자판이 다음 낱말을 추천하고, 검색창이 문장을 마저 채워 주고, 챗GPT가 대답합니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture04-rnnlm.pdf#page=5">p.5~6</a>

다음 낱말의 확률을 차례로 곱하면 **문장 전체가 얼마나 그럴듯한지**도 나옵니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture04-rnnlm.pdf#page=4">p.4</a> 그래서 받아쓰기, 맞춤법 고치기, 번역에서 "어느 쪽이 더 말이 되나"를 가리는 부품으로 오래 쓰였습니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture04-rnnlm.pdf#page=7">p.7</a>

### 1.2 고작 다음 낱말인데?

충분히 잘 맞히려면 생각보다 많은 것을 알아야 합니다. 강의의 빈칸들을 풀어 보세요. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture04-rnnlm.pdf#page=8">p.8</a>

<figure class="pic">
<div class="cols">
<div class="box c-mem"><span class="bt">상식</span>"스탠퍼드 대학은 캘리포니아주 ___에 있다"</div>
<div class="box c-llm"><span class="bt">문법</span>"나는 포크를 식탁 ___ 내려놓았다" (슬라이드는 영어의 관사 자리를 묻습니다)</div>
<div class="box c-plan"><span class="bt">감정</span>"두 시간 동안 건진 것이라고는 팝콘과 음료뿐이었다. 그 영화는 ___"</div>
<div class="box c-tool"><span class="bt">계산</span>"1, 1, 2, 3, 5, 8, 13, 21, ___"</div>
</div>
<figcaption>답을 맞히려면 지리, 문법, 비꼬는 말투, 규칙 찾기가 필요합니다.</figcaption>
</figure>

그래서 **다음 낱말 맞히기 하나를 끝까지 잘하게 하면** 나머지가 따라옵니다. 지금 NLP의 거의 모든 일이 언어 모델 위에 다시 지어졌습니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture04-rnnlm.pdf#page=7">p.7</a>

## 2. 세어서 맞히기: n-gram

### 2.1 앞의 몇 낱말만 보기

딥러닝(deep learning) 전의 답은 <a class="term" href="#c-ngram">n-gram</a>이었습니다. 낱말 n개짜리 토막이 글에 몇 번 나왔는지 셉니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture04-rnnlm.pdf#page=9">p.9</a> 앞의 말을 모두 보면 좋겠지만, 똑같은 긴 문장은 두 번 나오지 않습니다. 그래서 **바로 앞 몇 낱말만 중요하다**고 치고 나머지는 버립니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture04-rnnlm.pdf#page=10">p.10</a>

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">"시험 감독이 시계를 누르자, 학생들이 자기 ___을 폈다"라는 글입니다. 네 낱말 토막만 세는 기계는 바로 앞 세 낱말만 봅니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture04-rnnlm.pdf#page=11" target="_blank" rel="noopener"><img src="/assets/img/cs224n/04/slides/p011.jpg" width="1280" height="721" alt="네 낱말 토막으로 세는 예입니다" loading="lazy"><i style="left:6.4%;top:27%">1</i><i style="left:64.4%;top:39%">2</i><i style="left:2.2%;top:60%">3</i><i style="left:2.2%;top:71%">4</i><i style="left:2.2%;top:85%">5</i></a><figcaption><p class="fx-o">앞 세 낱말 뒤에 무엇이 몇 번 왔는지 세면 확률이 되지만, <b>중요한 앞말을 버렸습니다.</b></p><p class="fx-q">맨 위 문장에서 지워진 부분부터 보세요.</p><ol class="fx-s"><li><b>버린 말</b> "감독이 시계를 누르자"가 지워졌습니다.</li><li><b>남긴 말</b> "학생들이 자기 ~을 폈다"의 세 낱말만 봅니다.</li><li><b>세기</b> 이 세 낱말이 1,000번 나왔습니다.</li><li><b>책</b> 뒤에 책이 온 것이 400번이니 40%입니다.</li><li><b>시험지</b> 시험지는 100번이니 10%입니다.</li></ol><dl class="fx-w"><div><dt>4-gram</dt><dd>네 낱말 토막</dd></div><div><dt>condition on this</dt><dd>이것만 보고</dd></div><div><dt>discard</dt><dd>버리다</dd></div><div><dt>corpus</dt><dd>모아 둔 글</dd></div><div><dt>proctor</dt><dd>시험 감독</dd></div></dl><p class="fx-g"><b>그래서</b> 감독이 시계를 눌렀다면 답은 <b>시험지</b>입니다. 그 말을 버렸기 때문에 책을 고릅니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture04-rnnlm.pdf#page=11" target="_blank" rel="noopener">4강 슬라이드 p.11</a></p></figcaption></figure>

### 2.2 글도 쓸 수 있다

확률이 있으니 글도 지을 수 있습니다. 확률대로 하나 뽑고, 뽑은 낱말을 붙이고, 다시 다음을 뽑습니다.

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">앞서 "today the" 뒤에 price를, 그 뒤에 of를 뽑았습니다. 이제 "오늘 ~의 값은" 다음을 정할 차례입니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture04-rnnlm.pdf#page=17" target="_blank" rel="noopener"><img src="/assets/img/cs224n/04/slides/p017.jpg" width="1280" height="721" alt="세 낱말씩 보며 경제 뉴스를 지어내는 중입니다" loading="lazy"><i style="left:10.4%;top:40%">1</i><i style="left:35.4%;top:53%">2</i><i style="left:26.4%;top:78%">3</i></a><figcaption><p class="fx-o">바로 앞 두 낱말로 확률표를 꺼내 <b>주사위 굴리듯 하나를 뽑습니다.</b></p><p class="fx-q">위 문장에서 아래 표로 내려갑니다.</p><ol class="fx-s"><li><b>보는 말</b> "price of" 두 낱말만 봅니다. today는 이미 잊었습니다.</li><li><b>확률표 꺼내기</b> 이 두 낱말 뒤에 왔던 말과 비율입니다.</li><li><b>뽑기</b> 여기서는 1.8%짜리 gold가 뽑혔습니다. 가장 높은 것만 고르지 않습니다.</li></ol><dl class="fx-w"><div><dt>condition on this</dt><dd>이것을 보고</dd></div><div><dt>get probability distribution</dt><dd>확률 목록을 얻음</dd></div><div><dt>sample</dt><dd>확률대로 뽑기</dd></div></dl><p class="fx-g"><b>그래서</b> LLM이 글을 쓰는 방식도 똑같습니다. <b>확률을 내고, 뽑고, 붙이고, 되풀이</b>합니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture04-rnnlm.pdf#page=17" target="_blank" rel="noopener">4강 슬라이드 p.17</a></p></figcaption></figure>

이렇게 이어 쓴 글이 슬라이드에 있습니다. "오늘 금값은 톤당, 한편 구두 골과 신발 산업의 생산이, 은행이 개입한 직후…"라는 식입니다. 놀랍게도 문법은 그럴듯한데 **앞뒤가 맞지 않습니다.** 세 낱말 넘어서는 기억하지 못하기 때문입니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture04-rnnlm.pdf#page=18">p.18</a>

### 2.3 막힌 곳

<figure class="pic">
<div class="cols">
<div class="box c-bad"><span class="bt">못 본 말은 0%</span>"학생들이 자기 고양이를 폈다"가 글에 없었다면 확률이 0입니다. 앞 토막 자체가 없으면 아예 계산을 못 합니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture04-rnnlm.pdf#page=12">p.12</a></div>
<div class="box c-bad"><span class="bt">표가 너무 크다</span>본 토막을 모두 적어 둬야 합니다. 낱말을 하나 더 볼수록 표가 폭발합니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture04-rnnlm.pdf#page=13">p.13</a></div>
</div>
<figcaption>그래서 다섯 낱말보다 길게 보기 어려웠습니다.</figcaption>
</figure>

급한 대로 모든 횟수에 조금씩 더하거나, 긴 토막이 없으면 짧은 토막으로 물러서는 땜질을 했습니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture04-rnnlm.pdf#page=12">p.12</a> 하지만 길게 보고 싶을수록 처음 보는 토막이 많아지는 **막다른 길**이었습니다.

## 3. 신경망으로 맞히기

### 3.1 벤지오의 첫걸음

2000년 무렵 요슈아 벤지오(Yoshua Bengio)는 세는 대신 신경망(neural network)에게 배우게 했습니다. 3강의 땅 이름 신경망과 거의 같습니다. 달라진 것은 마지막에 "예, 아니오" 대신 **낱말마다의 확률**을 내는 것뿐입니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture04-rnnlm.pdf#page=19">p.19~21</a>

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">"the students opened their" 네 낱말을 숫자로 바꿔 옆으로 이은 뒤 신경망에 넣습니다. 나오는 것은 낱말마다의 확률입니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture04-rnnlm.pdf#page=22" target="_blank" rel="noopener"><img src="/assets/img/cs224n/04/slides/p022.jpg" width="1280" height="721" alt="네 낱말을 이어 붙여 다음을 맞힙니다" loading="lazy"><i style="left:52.4%;top:85%">1</i><i style="left:58.4%;top:54%">2</i><i style="left:62.4%;top:31%">3</i><i style="left:2.2%;top:22%">4</i><i style="left:2.2%;top:44%">5</i></a><figcaption><p class="fx-o">횟수표가 사라져 <b>못 본 말도 짐작</b>하지만, 볼 수 있는 낱말은 여전히 네 개뿐입니다.</p><p class="fx-q">오른쪽 그림을 아래에서 위로 본 다음, 왼쪽 글을 읽으세요.</p><ol class="fx-s"><li><b>넣는 낱말</b> 낱말마다 숫자 목록으로 바꿉니다.</li><li><b>중간 층</b> 곱하고 더하고 구부립니다. 3강의 신경망 그대로입니다.</li><li><b>나오는 것</b> a부터 zoo까지 낱말마다 막대가 하나씩입니다. books와 laptops가 높습니다.</li><li><b>좋아진 점</b> 표를 저장할 필요도, 0%가 될 일도 없습니다.</li><li><b>남은 문제</b> 창이 좁고, 넓히면 숫자가 늘어납니다. 그리고 첫째 칸에서 배운 것을 둘째 칸에서 <b>다시 배워야</b> 합니다.</li></ol><dl class="fx-w"><div><dt>fixed window</dt><dd>정해진 칸 수</dd></div><div><dt>sparsity</dt><dd>못 본 것이 너무 많음</dd></div><div><dt>symmetry</dt><dd>어느 자리든 똑같이 다룸</dd></div><div><dt>any length input</dt><dd>길이에 상관없는 입력</dd></div></dl><p class="fx-g"><b>그래서</b> 자리마다 다른 숫자를 쓰는 대신 <b>같은 숫자를 돌려 쓰면</b> 어떨까요? 그것이 RNN입니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture04-rnnlm.pdf#page=22" target="_blank" rel="noopener">4강 슬라이드 p.22</a></p></figcaption></figure>

못 본 말이 더는 0이 아닌 까닭은 2강에 있습니다. "강아지"와 "고양이"의 숫자가 비슷하니, 하나를 보고 배운 것이 다른 하나에도 통합니다.

남은 문제는 **창의 크기**입니다. 네 칸짜리 기계는 다섯 번째 낱말을 볼 수 없습니다. 칸을 늘리면 배울 숫자도 늘어납니다. 필요한 것은 "**길이에 상관없이** 읽는 신경망"입니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture04-rnnlm.pdf#page=22">p.22</a>

### 3.2 RNN: 읽으면서 기억을 고쳐 쓰기

우리는 책을 읽을 때 앞의 모든 문장을 눈앞에 펼쳐 두지 않습니다. 읽어 가며 머릿속의 줄거리를 조금씩 고칩니다. <a class="term" href="#c-rnn">순환 신경망(RNN)</a>이 바로 그렇게 합니다.

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">낱말이 x, 기억이 h, 짐작한 답이 y입니다. 숫자 (1), (2), (3)은 몇 번째 낱말인지입니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture04-rnnlm.pdf#page=23" target="_blank" rel="noopener"><img src="/assets/img/cs224n/04/slides/p023.jpg" width="1280" height="721" alt="같은 상자가 옆으로 이어집니다" loading="lazy"><i style="left:30.4%;top:72%">1</i><i style="left:29.4%;top:50%">2</i><i style="left:42.4%;top:47%">3</i><i style="left:29.4%;top:28%">4</i></a><figcaption><p class="fx-o">낱말이 몇 개든 <b>똑같은 W</b>를 되풀이해 쓰며 기억을 다음 칸으로 넘깁니다.</p><p class="fx-q">왼쪽에서 오른쪽으로 갑니다. 분홍 네모 안이 되풀이되는 한 칸입니다.</p><ol class="fx-s"><li><b>들어오는 낱말</b> 한 칸에 하나씩 읽습니다.</li><li><b>기억</b> 앞 칸의 기억과 새 낱말을 섞어 새로 만듭니다.</li><li><b>넘겨주기</b> 화살표마다 붙은 W가 <b>모두 같은 숫자</b>입니다.</li><li><b>답</b> 필요하면 칸마다 답을 냅니다. 안 내도 됩니다.</li></ol><dl class="fx-w"><div><dt>hidden states</dt><dd>숨은 상태, 곧 기억</dd></div><div><dt>input sequence</dt><dd>읽을 낱말들</dd></div><div><dt>outputs (optional)</dt><dd>필요할 때만 내는 답</dd></div><div><dt>Core idea</dt><dd>핵심 생각</dd></div><div><dt>repeatedly</dt><dd>되풀이해서</dd></div></dl><p class="fx-g"><b>그래서</b> 옆으로 길게 펴서 그렸을 뿐, 실제로는 <b>상자 하나를 여러 번</b> 쓰는 것입니다. 그래서 글이 길어져도 모델은 커지지 않습니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture04-rnnlm.pdf#page=23" target="_blank" rel="noopener">4강 슬라이드 p.23</a></p></figcaption></figure>

<figure class="pic">
<div class="eq"><div class="box c-mem"><b>지금까지의 기억</b><small>앞 칸에서 옴</small></div><i>+</i><div class="box"><b>새 낱말</b><small>지금 읽은 것</small></div><i>→</i><div class="box c-llm"><b>새 기억</b><small>다음 칸으로 넘김</small></div></div>
<figcaption>이 계산 하나를 낱말마다 되풀이합니다. 새 기억에서 다음 낱말의 확률도 뽑습니다.</figcaption>
</figure>

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">같은 문장 "the students opened their"을 이번에는 한 낱말씩 읽습니다. 네 번째까지 읽은 뒤 다섯 번째를 맞힙니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture04-rnnlm.pdf#page=25" target="_blank" rel="noopener"><img src="/assets/img/cs224n/04/slides/p025.jpg" width="1280" height="721" alt="다음 낱말을 맞히는 RNN입니다" loading="lazy"><i style="left:43.4%;top:85%">1</i><i style="left:36.4%;top:47%">2</i><i style="left:68.4%;top:12%">3</i><i style="left:2.2%;top:19%">4</i><i style="left:2.2%;top:70%">5</i></a><figcaption><p class="fx-o">마지막 기억 한 칸에 <b>앞의 네 낱말이 모두 배어</b> 있고, 거기서 다음 낱말을 뽑습니다.</p><p class="fx-q">오른쪽 그림에서 맨 아래 낱말부터 올라갔다가 오른쪽으로 갑니다.</p><ol class="fx-s"><li><b>낱말 읽기</b> 하나씩 숫자 목록으로 바꿉니다.</li><li><b>기억 잇기</b> 처음의 빈 기억에서 시작해 옆으로 넘깁니다.</li><li><b>답 뽑기</b> 마지막 기억에서 낱말마다의 확률이 나옵니다.</li><li><b>좋은 점</b> 길이에 상관없고, 길어져도 모델이 커지지 않습니다.</li><li><b>나쁜 점</b> 앞 칸이 끝나야 다음 칸을 하니 느리고, 먼 앞의 일을 떠올리기 어렵습니다.</li></ol><dl class="fx-w"><div><dt>Advantages</dt><dd>좋은 점</dd></div><div><dt>Disadvantages</dt><dd>나쁜 점</dd></div><div><dt>in theory</dt><dd>이론으로는</dd></div><div><dt>many steps back</dt><dd>여러 칸 앞</dd></div><div><dt>timestep</dt><dd>한 칸</dd></div></dl><p class="fx-g"><b>그래서</b> 두 가지 나쁜 점, <b>느림</b>과 <b>잊음</b>을 기억해 두세요. 트랜스포머가 바로 이 둘을 노립니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture04-rnnlm.pdf#page=25" target="_blank" rel="noopener">4강 슬라이드 p.25</a></p></figcaption></figure>

## 4. RNN 가르치고 써 보기

### 4.1 정답지는 글 자체

많은 글을 넣고, 자리마다 다음 낱말을 맞히게 합니다.

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">글에 "the students opened their exams"라고 적혀 있습니다. the까지 읽고 students를, students까지 읽고 opened를 맞혀야 합니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture04-rnnlm.pdf#page=31" target="_blank" rel="noopener"><img src="/assets/img/cs224n/04/slides/p031.jpg" width="1280" height="721" alt="자리마다 채점해 모두 더합니다" loading="lazy"><i style="left:19.4%;top:95%">1</i><i style="left:11.4%;top:32%">2</i><i style="left:15.4%;top:16%">3</i><i style="left:68.4%;top:9%">4</i></a><figcaption><p class="fx-o">한 문장에서 낱말 수만큼 <b>시험을 여러 번</b> 치르고, 틀린 정도를 모두 더합니다.</p><p class="fx-q">한 칸을 아래에서 위로 본 뒤 옆 칸으로 갑니다.</p><ol class="fx-s"><li><b>진짜 글</b> 정답이 글 안에 있습니다.</li><li><b>짐작</b> 칸마다 다음 낱말의 확률을 냅니다.</li><li><b>채점</b> 정답 낱말에 준 확률이 낮을수록 점수(손실)가 큽니다.</li><li><b>"Teacher forcing"</b> 앞에서 틀렸더라도 다음 칸에는 <b>진짜 정답</b>을 넣어 줍니다. 선생님이 옆에서 바로잡아 주는 셈입니다.</li></ol><dl class="fx-w"><div><dt>Loss</dt><dd>틀린 정도</dd></div><div><dt>Predicted prob dists</dt><dd>짐작한 확률들</dd></div><div><dt>Corpus</dt><dd>모아 둔 글</dd></div><div><dt>Teacher forcing</dt><dd>정답을 넣어 주며 가르치기</dd></div></dl><p class="fx-g"><b>그래서</b> 사람이 정답을 달 필요가 없으니 <b>인터넷의 글이 모두 교재</b>가 됩니다. LLM도 이렇게 배웁니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture04-rnnlm.pdf#page=31" target="_blank" rel="noopener">4강 슬라이드 p.31</a></p></figcaption></figure>

점수가 나오면 3강의 <a class="term" href="#c-backprop">역전파</a>(backpropagation)로 고칩니다. 다만 같은 숫자 W가 칸마다 쓰였으니, **모든 칸에서 온 기울기(gradient)를 더합니다.** 3강에서 "두 갈래로 나갔으면 더한다"던 규칙 그대로입니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture04-rnnlm.pdf#page=33">p.33~35</a> 시간을 거슬러 간다고 해서 "시간을 거스르는 역전파"라고 부릅니다. 글이 길면 비싸서 보통 20칸쯤에서 끊습니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture04-rnnlm.pdf#page=35">p.35</a>

### 4.2 글을 지어내기

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">이번에는 정답을 넣어 줄 글이 없습니다. "&lt;s&gt;"는 시작 신호, "&lt;/s&gt;"는 끝 신호입니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture04-rnnlm.pdf#page=36" target="_blank" rel="noopener"><img src="/assets/img/cs224n/04/slides/p036.jpg" width="1280" height="721" alt="뽑은 낱말이 다음 칸의 입력이 됩니다" loading="lazy"><i style="left:22.4%;top:93%">1</i><i style="left:22.4%;top:26%">2</i><i style="left:32.4%;top:93%">3</i><i style="left:73.4%;top:26%">4</i></a><figcaption><p class="fx-o"><b>방금 뽑은 낱말을 다음 칸에 넣으며</b> 문장을 이어 갑니다.</p><p class="fx-q">왼쪽 아래에서 시작해, 위로 올라가 뽑고, 그 낱말이 다음 칸 아래로 내려오는 것을 따라가세요.</p><ol class="fx-s"><li><b>시작 신호</b> 아무 말도 없이 시작합니다.</li><li><b>첫 낱말</b> my를 뽑았습니다. 이것이 둘째 칸 아래로 갑니다.</li><li><b>둘째 칸</b> my를 읽고 favorite을 뽑습니다.</li><li><b>끝 신호</b> "내가 좋아하는 계절은 봄이다"를 쓰고 스스로 멈췄습니다.</li></ol><dl class="fx-w"><div><dt>sample</dt><dd>확률대로 뽑기</dd></div><div><dt>Generating roll outs</dt><dd>끝까지 이어서 지어내기</dd></div><div><dt>favorite season</dt><dd>좋아하는 계절</dd></div></dl><p class="fx-g"><b>그래서</b> LLM이 글자를 하나씩 흘리듯 내보내는 까닭이 이것입니다. <b>앞 낱말이 정해져야</b> 다음을 정할 수 있습니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture04-rnnlm.pdf#page=36" target="_blank" rel="noopener">4강 슬라이드 p.36</a></p></figcaption></figure>

어떤 글로 가르쳤느냐에 따라 말투가 달라집니다. 요리법으로 가르친 RNN은 이런 것을 내놓았습니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture04-rnnlm.pdf#page=38">p.38</a>

<figure class="pic">
<div class="trace">
<div class="c-env"><i>제목</i><span>초콜릿 랜치 바비큐</span></div>
<div class="c-env"><i>재료</i><span>다진 파르메산 치즈 2큰술, 코코넛 밀크 1컵, 푼 달걀 3개</span></div>
<div class="c-env"><i>만드는 법</i><span>파스타를 덩어리 층 위에 하나씩 올린다. 섞은 것을 중간 온도의 오븐에 넣고 굳을 때까지 뭉근히 끓인다.</span></div>
</div>
<figcaption>요리책 말투는 완벽하지만 먹고 싶지는 않습니다. 말투와 뜻은 다른 문제입니다.</figcaption>
</figure>

### 4.3 얼마나 잘 맞히나: 퍼플렉시티

언어 모델의 성적은 <a class="term" href="#c-perplexity">퍼플렉시티</a>(perplexity)로 잽니다. "다음 낱말을 두고 **몇 개 가운데서 헷갈리나**"라고 읽으면 됩니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture04-rnnlm.pdf#page=39">p.39</a> 낮을수록 좋습니다.

<figure class="pic">
<p class="lab">퍼플렉시티의 뜻 (해설용 예시)</p>
<div class="bars">
<div><span>퍼플렉시티 100</span><span class="tr"><span style="width:100.0%"></span></span><span class="v">100개 중 헷갈림</span></div>
<div><span>퍼플렉시티 20</span><span class="tr"><span style="width:20.0%"></span></span><span class="v">20개 중 헷갈림</span></div>
<div class="hot"><span>퍼플렉시티 1</span><span class="tr"><span style="width:1.0%"></span></span><span class="v">늘 정확히 맞힘</span></div>
</div>
<figcaption>2강의 손실을 지수로 되돌린 값이라, 손실을 줄이면 퍼플렉시티도 줄어듭니다.</figcaption>
</figure>

## 5. RNN이 막힌 곳: 먼 옛일을 잊는다

### 5.1 표를 사러 간 이야기

빈칸에 무엇이 들어갈까요? <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture04-rnnlm.pdf#page=47">p.47</a>

> 그녀가 **표**를 인쇄하려는데 프린터에 토너가 없었다. 문구점에 가서 토너를 샀다. 아주 비쌌다. 토너를 프린터에 넣고 나서야 그녀는 마침내 ___를 인쇄했다.

우리는 쉽게 "표"라고 합니다. RNN에게는 어렵습니다. 배울 때 "저 앞의 '표'를 기억했어야 했다"는 신호가 **수십 칸을 거슬러** 가야 하는데, 가는 길에 사라지기 때문입니다.

### 5.2 신호가 작아지는 까닭

칸을 하나 거스를 때마다 같은 숫자를 한 번씩 곱합니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture04-rnnlm.pdf#page=41">p.41~45</a> 그 숫자가 1보다 조금만 작아도 이렇게 됩니다(해설용 예시).

<figure class="pic">
<p class="lab">칸마다 0.8배일 때 남는 신호</p>
<div class="bars">
<div class="hot"><span>1칸 앞</span><span class="tr"><span style="width:80.0%"></span></span><span class="v">80%</span></div>
<div><span>5칸 앞</span><span class="tr"><span style="width:33.0%"></span></span><span class="v">33%</span></div>
<div><span>10칸 앞</span><span class="tr"><span style="width:11.0%"></span></span><span class="v">11%</span></div>
<div><span>20칸 앞</span><span class="tr"><span style="width:1.0%"></span></span><span class="v">1%</span></div>
</div>
</figure>

이것을 <a class="term" href="#c-vanishgrad">기울기 소실</a>(vanishing gradient)이라고 합니다.

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">칸 네 개가 차례로 이어진 신경망입니다. 뒤쪽 칸에서 틀린 것을 알게 되면, 그 소식이 앞쪽 칸으로 거슬러 갑니다. 가까운 2번 칸의 소식과 먼 4번 칸의 소식이 1번 칸에 얼마나 닿는지 봅니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture04-rnnlm.pdf#page=46" target="_blank" rel="noopener"><img src="/assets/img/cs224n/04/slides/p046.jpg" width="1280" height="721" alt="가까운 신호와 먼 신호를 견줘 보세요" loading="lazy"><i style="left:66.4%;top:12%">1</i><i style="left:42.4%;top:51%">2</i><i style="left:34.4%;top:12%">3</i><i style="left:2.2%;top:78%">4</i></a><figcaption><p class="fx-o">멀리서 온 신호는 <b>가늘어져</b>, 가까운 신호에 묻힙니다.</p><p class="fx-q">신호는 왼쪽으로 거슬러 가고, 화살표의 굵기가 신호의 세기입니다. 화살표를 오른쪽에서 왼쪽으로 따라가며 굵기를 보세요.</p><ol class="fx-s"><li><b>먼 곳의 채점</b> 4번 칸에서 온 파란 신호입니다. 처음에는 굵습니다.</li><li><b>가는 동안</b> 한 칸 거스를 때마다 가늘어집니다.</li><li><b>가까운 곳의 채점</b> 2번 칸에서 온 주황 신호는 바로 옆이라 아직 굵습니다.</li><li><b>아래 글</b> 그래서 가까운 일만 배우고 먼 일은 배우지 못합니다.</li></ol><dl class="fx-w"><div><dt>Gradient signal</dt><dd>기울기 신호, 고치라는 신호</dd></div><div><dt>from far away</dt><dd>멀리서 온</dd></div><div><dt>from close-by</dt><dd>가까이서 온</dd></div><div><dt>near effects</dt><dd>가까운 영향</dd></div><div><dt>long-term effects</dt><dd>먼 영향</dd></div></dl><p class="fx-g"><b>그래서</b> 이야기 끝의 빈칸이 "표"였다는 신호가 <b>이야기 첫머리까지 닿지 못합니다.</b></p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture04-rnnlm.pdf#page=46" target="_blank" rel="noopener">4강 슬라이드 p.46</a></p></figcaption></figure>

반대로 1보다 크면 신호가 터집니다. 한 걸음이 너무 커져 엉뚱한 곳으로 날아갑니다. 슬라이드의 표현으로는 "언덕을 오르는 줄 알았는데 갑자기 아이오와에 와 있는" 셈입니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture04-rnnlm.pdf#page=48">p.48</a> 이쪽은 쉽게 고칩니다. 신호가 정한 크기를 넘으면 **방향은 두고 크기만 줄입니다.** <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture04-rnnlm.pdf#page=49">p.49</a>

### 5.3 어떻게 풀었나

근본 까닭은 기억을 칸마다 **통째로 고쳐 쓰는** 데 있습니다. 그래서 두 가지 길이 나왔습니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture04-rnnlm.pdf#page=50">p.50</a>

<figure class="pic">
<div class="cols">
<div class="box c-mem"><span class="bt">지우지 말고 더하기</span>따로 둔 기억장에 필요한 것만 더하고 지웁니다. 1997년에 나온 <a class="term" href="#c-lstm">LSTM</a>입니다.</div>
<div class="box c-llm"><span class="bt">지름길 놓기</span>몇 칸을 건너 바로 이어 주는 길을 만듭니다. 어텐션(attention)과 잔차 연결(residual connection)이 이쪽입니다. 5강의 주인공입니다.</div>
</div>
</figure>

## 6. 번역: 첫 번째 큰 승리

### 6.1 읽는 RNN과 쓰는 RNN

RNN 두 개를 이으면 번역기가 됩니다. <a class="term" href="#c-encdec">인코더-디코더</a>(encoder-decoder), 또는 시퀀스 투 시퀀스(seq2seq)라고 합니다.

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">프랑스어 "il m'a entarté"는 "그가 내 얼굴에 파이를 던졌다"입니다. 영어로는 한 낱말로 못 옮기고 "he hit me with a pie"로 풀어 써야 합니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture04-rnnlm.pdf#page=53" target="_blank" rel="noopener"><img src="/assets/img/cs224n/04/slides/p053.jpg" width="1280" height="721" alt="프랑스어를 영어로 옮깁니다" loading="lazy"><i style="left:15.4%;top:69%">1</i><i style="left:33.4%;top:37%">2</i><i style="left:43.4%;top:69%">3</i><i style="left:45.4%;top:23%">4</i><i style="left:58.4%;top:48%">5</i></a><figcaption><p class="fx-o">왼쪽 RNN이 <b>끝까지 읽어 한 칸에 담고</b>, 오른쪽 RNN이 거기서 새 문장을 씁니다.</p><p class="fx-q">왼쪽 아래에서 시작해 오른쪽 위로 끝납니다.</p><ol class="fx-s"><li><b>원래 문장</b> 프랑스어를 한 낱말씩 읽습니다.</li><li><b>주황 네모</b> 다 읽은 순간의 기억입니다. 문장 전체의 뜻이 담겼습니다.</li><li><b>쓰기 시작</b> 이 기억을 이어받아 시작 신호부터 씁니다.</li><li><b>만든 낱말</b> 확률이 가장 높은 것을 고릅니다.</li><li><b>분홍 점선</b> 쓴 낱말이 다음 칸으로 들어갑니다.</li></ol><dl class="fx-w"><div><dt>Encoder RNN</dt><dd>읽는 RNN</dd></div><div><dt>Decoder RNN</dt><dd>쓰는 RNN</dd></div><div><dt>Source sentence</dt><dd>원래 문장</dd></div><div><dt>Target sentence</dt><dd>만들 문장</dd></div><div><dt>argmax</dt><dd>가장 큰 것을 고르기</dd></div><div><dt>conditioned on</dt><dd>~을 조건으로</dd></div></dl><p class="fx-g"><b>그래서</b> 네 낱말이 일곱 낱말이 됐습니다. <b>낱말끼리 짝짓지 않고</b> 뜻을 통해 옮기니 길이가 달라도 됩니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture04-rnnlm.pdf#page=53" target="_blank" rel="noopener">4강 슬라이드 p.53</a></p></figcaption></figure>

쓰는 쪽은 그냥 언어 모델입니다. 다만 "이 프랑스어 문장이 주어졌을 때"라는 **조건이 붙은 언어 모델**입니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture04-rnnlm.pdf#page=55">p.55</a> 가르칠 때는 두 나라 말로 된 같은 글을 많이 모아, 읽는 쪽 끝에서 쓰는 쪽 끝까지 **통째로 한꺼번에** 역전파합니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture04-rnnlm.pdf#page=56">p.56</a> 층도 여러 겹 쌓습니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture04-rnnlm.pdf#page=57">p.57</a>

이 틀은 번역에만 쓰이지 않습니다. 글을 받아 글을 내는 일이면 다 됩니다. 요약, 대화, 말로 부탁한 프로그램 짜기까지요. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture04-rnnlm.pdf#page=54">p.54</a>

### 6.2 2년 만에 뒤집히다

2014년 첫 논문이 나왔고, 2016년에 구글 번역이 이 방식으로 바꿨으며, 2018년에는 모두가 썼습니다. 수백 명이 여러 해 다듬은 통계 번역기를, 작은 팀이 몇 달 동안 가르친 신경망이 넘어섰습니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture04-rnnlm.pdf#page=52">p.52</a>

### 6.3 마지막 한 조각이 모자랐다

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">같은 번역기를 다시 봅니다. 읽은 내용이 쓰는 쪽으로 건너가는 길이 어디인지 찾아보세요.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture04-rnnlm.pdf#page=58" target="_blank" rel="noopener"><img src="/assets/img/cs224n/04/slides/p058.jpg" width="1280" height="721" alt="이 구조의 약점은 어디일까요" loading="lazy"><i style="left:18.4%;top:68%">1</i><i style="left:16.4%;top:15%">2</i><i style="left:42.4%;top:68%">3</i></a><figcaption><p class="fx-o">문장이 아무리 길어도 건너가는 길은 <b>주황 네모 한 칸뿐</b>입니다.</p><p class="fx-q">왼쪽 네 칸과 오른쪽 일곱 칸 사이를 보세요.</p><ol class="fx-s"><li><b>읽는 쪽</b> 낱말마다 기억이 있지만 마지막 것만 넘깁니다.</li><li><b>주황 네모</b> 여기에 모든 뜻을 욱여넣습니다.</li><li><b>쓰는 쪽</b> 원래 문장을 다시 볼 수 없습니다. 이 한 칸이 가진 전부입니다.</li></ol><dl class="fx-w"><div><dt>bottleneck</dt><dd>병목, 병의 좁은 목</dd></div><div><dt>Encoding of the source sentence</dt><dd>원래 문장을 담은 숫자</dd></div><div><dt>Problems with this architecture?</dt><dd>이 구조의 문제는?</dd></div></dl><p class="fx-g"><b>그래서</b> 책 한 권을 읽고 <b>쪽지 한 장만 들고</b> 독후감을 쓰는 것과 같습니다. 책을 펴 놓고 쓰면 안 될까요?</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture04-rnnlm.pdf#page=58" target="_blank" rel="noopener">4강 슬라이드 p.58</a></p></figcaption></figure>

> **핵심:** 다음 낱말을 맞히는 기계는 횟수표에서 신경망으로, 짧은 창에서 이어지는 기억으로 옮겨 왔습니다. 남은 숙제는 **먼 앞을 곧바로 들여다보는 법**입니다.

## 7. 마무리: 배운 내용과 용어 QnA

### 7.1 한눈에 다시 보기

<ul class="timeline">
  <li class="era"><span class="when">1990년대</span><span class="era-name">n-gram</span><span class="why">앞 낱말 몇 개를 보고 세기<br><b>막힌 곳:</b> 못 본 말은 0%, 멀리 못 봄</span></li>
  <li class="era"><span class="when">2000</span><span class="era-name">신경망 언어 모델</span><span class="why">비슷한 낱말끼리 배운 것을 나눔<br><b>막힌 곳:</b> 볼 수 있는 칸 수가 정해져 있음</span></li>
  <li class="era"><span class="when">2010년 무렵</span><span class="era-name">RNN 언어 모델</span><span class="why">길이에 상관없이 기억을 이어 감<br><b>막힌 곳:</b> 먼 신호가 사라지고, 한 낱말씩이라 느림</span></li>
  <li class="era"><span class="when">2014</span><span class="era-name">인코더-디코더</span><span class="why">문장을 읽고 새 문장을 씀<br><b>막힌 곳:</b> 문장 전체를 한 칸에 담는 병목</span></li>
</ul>

### 7.2 배운 내용 QnA

답을 먼저 떠올려 보고 펼쳐 보세요.

<details class="qa"><summary><span class="qn">Q1</span>n-gram은 왜 앞의 낱말을 더 많이 보지 못했나요?</summary><div class="qa-a"><p>길게 볼수록 글에서 한 번도 못 본 토막이 늘고, 적어 둘 표도 폭발하듯 커지기 때문입니다.</p></div></details>
<details class="qa"><summary><span class="qn">Q2</span>RNN은 글이 길어져도 왜 커지지 않나요?</summary><div class="qa-a"><p>낱말마다 같은 숫자(W)를 되풀이해 쓰기 때문입니다. 읽는 횟수만 늘어납니다.</p></div></details>
<details class="qa"><summary><span class="qn">Q3</span>기울기 소실은 무엇을 못 하게 하나요?</summary><div class="qa-a"><p>먼 앞의 낱말이 지금 답에 중요하다는 것을 배우지 못하게 합니다. 신호가 거슬러 가는 동안 거의 0이 됩니다.</p></div></details>
<details class="qa"><summary><span class="qn">Q4</span>번역기의 쓰는 쪽은 보통 언어 모델과 무엇이 다른가요?</summary><div class="qa-a"><p>원래 문장을 읽은 기억을 조건으로 받아 시작한다는 것만 다릅니다.</p></div></details>

### 7.3 용어 QnA

본문에서 누르면 열리던 설명을 모았습니다. 한 줄로 답해 본 뒤 펼쳐 보세요.

{% include concepts/langmodel.html %}
{% include concepts/ngram.html %}
{% include concepts/rnn.html %}
{% include concepts/perplexity.html %}
{% include concepts/vanishgrad.html %}
{% include concepts/lstm.html %}
{% include concepts/encdec.html %}
{% include concepts/backprop.html %}
{% include concepts/llm.html %}
{% include concepts/transformer.html %}
{% include concepts/loss.html %}
{% include concepts/activation.html %}
{% include concepts/residual.html %}
{% include concepts/attention.html %}
{% include concepts/hallucination.html %}
{% include concepts/kvcache.html %}
{% include concepts/linattn.html %}
{% include concepts/rag.html %}
{% include concepts/react.html %}
{% include concepts/cot.html %}

5강에서 병목이 풀립니다. 쓰는 동안 **원문의 어느 낱말이든 바로 돌아보게** 하자는 생각, 어텐션입니다. 그리고 한 걸음 더 나아가 RNN을 아예 버립니다.

## 참고문헌

1. Diyi Yang (2026). *Language Models and Recurrent Neural Networks*, CS224N Lecture 4, Stanford University.
2. Bengio et al. (2003). *A Neural Probabilistic Language Model*. JMLR.
3. Pascanu, Mikolov, Bengio (2013). *On the difficulty of training recurrent neural networks*. ICML.
4. Sutskever, Vinyals, Le (2014). *Sequence to Sequence Learning with Neural Networks*. arXiv:1409.3215
5. Hochreiter, Schmidhuber (1997). *Long Short-Term Memory*. Neural Computation.
