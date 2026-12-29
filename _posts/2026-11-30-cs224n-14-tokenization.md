---
title: "토큰화와 다국어 — 모델은 글을 어떻게 잘라 보나"
subtitle: "CS224N 14강 · 낱말·글자·서브워드로 자르기, BPE 손으로 돌려 보기, strawberry와 글리치 토큰, 언어마다 다른 값"
date: 2026-11-30 00:14:00 +0900
last_modified_at: 2026-12-29
categories: [lectures, tokenization]
tags: [Tokenization, BPE, Subword, Glitch Tokens, Multilinguality, Cross-lingual Transfer, Curse of Multilinguality, Byte-level Models]
series: "Stanford CS224N 딥러닝 자연어 처리"
lecture_no: 14
lecture_date: "2026-02-19 (목)"
part: "6부 · 초청 강연과 더 넓은 질문"
deck: true
summary: "언어 모델은 글자를 보지 못하고 토막 번호만 봅니다. 그 토막을 만드는 BPE를 손으로 한 단계씩 돌려 보고, 글자 수를 못 세는 까닭과 한국어가 더 비싼 까닭을 이해합니다."
lesson: true
read_min: 25
---

<aside class="source-box"><p class="source-h">이 글은</p><p>Stanford CS224N 14강을 처음 배우는 사람의 눈높이로 다시 쓴 비공식 노트입니다. <a class="term" href="#c-llm">이렇게 표시된 용어</a>를 누르면 자세한 설명이 열리고, 닫으면 읽던 자리로 돌아옵니다. 옆에 붙인 쪽수를 누르면 원본 슬라이드가 열립니다.</p><table><tr><th>강의</th><td>Stanford <a href="https://web.stanford.edu/class/cs224n/" rel="noopener">CS224N: Natural Language Processing with Deep Learning</a> (2026 겨울) · 14강 Tokenization and Multilinguality (초청 강연: Julie Kallini)</td></tr><tr><th>원본</th><td><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture14-guest-julie-tokenization-multilinguality.pdf" rel="noopener">14강 슬라이드 PDF</a></td></tr><tr><th>영상</th><td>스탠퍼드 박사과정의 줄리 칼리니(Julie Kallini)가 한 초청 강연입니다. 2026 겨울 학기 영상은 수강생에게만 공개됩니다. 같은 강연의 공개 영상을 찾지 못해, 이 글은 슬라이드와 논문을 바탕으로 썼습니다.</td></tr></table></aside>

<div class="tldr" markdown="1">
먼저 결론만

- 모델은 글을 **토큰(token)**이라는 토막의 **번호**로 봅니다. 글자는 보지 못합니다.
- 낱말로 자르면 모르는 말이 생기고, 글자로 자르면 너무 길어집니다. 그 사이가 **서브워드(subword)**이고, 거의 모두가 **BPE**라는 방법을 씁니다.
- strawberry의 r을 못 세는 것, 이상한 낱말에 모델이 고장 나는 것은 이 칼질 때문입니다.
- 같은 뜻의 글도 언어에 따라 토큰 수가 크게 다릅니다. 토큰으로 값을 매기면 **어떤 언어는 더 비싸고 성적도 낮습니다.**
</div>

2강에서는 가운데 낱말로 둘레 낱말을 맞혔고, 4강에서는 다음 낱말을 맞혔습니다. 그런데 한 가지를 그냥 넘어갔습니다. **글을 낱말로 어떻게 나누고, 어떤 낱말을 목록에 넣을까요?** <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture14-guest-julie-tokenization-multilinguality.pdf#page=4">p.4</a> 이 강의가 그 답입니다.

## 1. 모델은 글을 어떻게 보나

### 1.1 낱말이란 무엇일까

영어 문장 하나를 봅시다. "We'd sat back on the grass, and time flew by as we looked at the Milky Way.(우리는 풀밭에 기대앉았고, 은하수를 바라보는 사이 시간이 훌쩍 갔다)" 띄어쓰기로 세면 낱말이 17개입니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture14-guest-julie-tokenization-multilinguality.pdf#page=5">p.5</a> 그런데 자세히 보면 애매합니다.

<figure class="pic">
<div class="cols three">
<div class="box c-llm"><span class="bt">We'd</span>we와 had가 붙었습니다. 하나일까요, 둘일까요?</div>
<div class="box c-tool"><span class="bt">looked</span>look(보다)에 -ed(과거)가 붙었습니다</div>
<div class="box c-plan"><span class="bt">Milky Way</span>두 낱말인데 뜻은 은하수 하나입니다</div>
</div>
</figure>

뜻을 가진 가장 작은 조각을 **형태소(morpheme)**라고 합니다. looked는 look과 -ed, 두 형태소입니다. 그런데 형태소로 나누는 것도 딱 떨어지지 않습니다. flew(날았다)는 fly의 과거인데 어디를 잘라야 할까요? <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture14-guest-julie-tokenization-multilinguality.pdf#page=6">p.6</a>

글자, 형태소, 낱말, 어구 어느 것으로든 나눌 수 있습니다. 그렇다면 **언어 모델(language model)에게 좋은 토막**은 무엇일까요? <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture14-guest-julie-tokenization-multilinguality.pdf#page=7">p.7</a>

### 1.2 글에서 숫자로

모델은 숫자만 계산합니다. 그러니 글을 먼저 숫자로 바꿔야 합니다. 이 일을 **토큰화(tokenization)**라 하고, 그 일을 하는 도구를 **토크나이저(tokenizer)**라 합니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture14-guest-julie-tokenization-multilinguality.pdf#page=8">p.8~9</a>

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">"We looked at the Milky Way.(우리는 은하수를 바라보았다)"를 모델에 넣으려고 합니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture14-guest-julie-tokenization-multilinguality.pdf#page=8" target="_blank" rel="noopener"><img src="/assets/img/cs224n/14/slides/p008.jpg" width="1280" height="720" alt="글이 번호가 되기까지" loading="lazy"><i style="left:15.4%;top:55%">1</i><i style="left:45.4%;top:67%">2</i><i style="left:10.4%;top:80%">3</i><i style="left:9.4%;top:87%">4</i><i style="left:87.4%;top:45%">5</i></a><figcaption><p class="fx-o">토크나이저가 문장을 <b>토막</b>으로 나누고 토막마다 <b>번호</b>를 붙입니다.</p><p class="fx-q">왼쪽 그림을 위에서 아래로 읽고, 오른쪽 목록에서 번호를 찾아보세요.</p><ol class="fx-s"><li><b>문장</b> 사람이 읽는 글입니다.</li><li><b>토크나이저</b> 목록을 보고 글을 자릅니다.</li><li><b>토막</b> 색이 바뀌는 곳이 자른 자리입니다. 마침표도 토막 하나입니다.</li><li><b>번호</b> 모델이 받는 것은 이 숫자 줄뿐입니다.</li><li><b>목록</b> 아는 토막을 모두 적은 표입니다. looked는 10802번입니다.</li></ol><dl class="fx-w"><div><dt>Tokenizer</dt><dd>자르는 도구</dd></div><div><dt>encode</dt><dd>글을 번호로 바꾸기</dd></div><div><dt>Vocabulary</dt><dd>토막 목록</dd></div></dl><p class="fx-g"><b>그래서</b> looked 앞의 <b>빈칸</b>도 토막에 들어 있습니다. 그래서 문장 첫머리의 낱말과 가운데의 같은 낱말은 번호가 다를 수 있습니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture14-guest-julie-tokenization-multilinguality.pdf#page=8" target="_blank" rel="noopener">14강 슬라이드 p.8</a></p></figcaption></figure>

번호 자체에는 뜻이 없습니다. 2167이 540보다 크다고 더 중요한 낱말인 것은 아닙니다. 그래서 번호를 가지고 **뜻을 담은 숫자 줄**을 찾아옵니다. 2강에서 배운 <a class="term" href="#c-embedding">임베딩</a>(embedding)입니다.

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">문장은 번호 일곱 개가 됐습니다. 첫 번호 2167(We)로 무엇을 하는지 봅니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture14-guest-julie-tokenization-multilinguality.pdf#page=11" target="_blank" rel="noopener"><img src="/assets/img/cs224n/14/slides/p011.jpg" width="1280" height="720" alt="번호로 임베딩을 찾아오기" loading="lazy"><i style="left:19.4%;top:48%">1</i><i style="left:50.4%;top:63%">2</i><i style="left:43.4%;top:76%">3</i></a><figcaption><p class="fx-o">번호는 <b>몇 번째 줄을 꺼낼지</b> 알려 주는 표입니다.</p><p class="fx-q">번호에서 아래 큰 상자로 내려가는 화살표를 따라가세요.</p><ol class="fx-s"><li><b>번호</b> 2167이 We입니다.</li><li><b>커다란 표</b> 토막마다 숫자 줄 하나가 세로로 들어 있습니다.</li><li><b>2167번째 줄</b> 이 줄이 We의 뜻을 담은 숫자들입니다.</li></ol><dl class="fx-w"><div><dt>Token IDs</dt><dd>토막 번호</dd></div><div><dt>Embedding Matrix Lookup</dt><dd>임베딩 표에서 찾기</dd></div><div><dt>|V|</dt><dd>목록의 크기</dd></div></dl><p class="fx-g"><b>그래서</b> 도서관의 책 번호와 같습니다. 번호는 자리를 알려 줄 뿐이고, <b>내용은 꺼낸 책</b>에 있습니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture14-guest-julie-tokenization-multilinguality.pdf#page=11" target="_blank" rel="noopener">14강 슬라이드 p.11</a></p></figcaption></figure>

모든 토큰에 이렇게 하면 모델이 읽을 수 있는 숫자 줄들이 됩니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture14-guest-julie-tokenization-multilinguality.pdf#page=12">p.12~14</a> 답을 쓸 때는 거꾸로 합니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture14-guest-julie-tokenization-multilinguality.pdf#page=15">p.15</a>

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">"We looked at the Milky"까지 넣고 다음에 올 토막들을 맞히게 했습니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture14-guest-julie-tokenization-multilinguality.pdf#page=15" target="_blank" rel="noopener"><img src="/assets/img/cs224n/14/slides/p015.jpg" width="1280" height="720" alt="들어가서 나오기까지" loading="lazy"><i style="left:7.4%;top:36%">1</i><i style="left:33.4%;top:94%">2</i><i style="left:40.4%;top:56%">3</i><i style="left:63.4%;top:28%">4</i><i style="left:66.4%;top:68%">5</i></a><figcaption><p class="fx-o">토크나이저는 <b>들어갈 때와 나올 때</b> 두 번 일합니다. 모델은 그 사이에서 번호만 다룹니다.</p><p class="fx-q">왼쪽 위 문장에서 시작해 아래 점선을 타고 가운데로, 다시 위 점선을 타고 오른쪽으로 가세요.</p><ol class="fx-s"><li><b>들어가는 글</b> 번호 다섯 개가 됩니다.</li><li><b>임베딩으로</b> 번호를 숫자 줄로 바꿔 모델에 넣습니다.</li><li><b>언어 모델</b> 자리마다 다음 토막을 하나씩 맞힙니다.</li><li><b>다시 번호로</b> 가장 그럴듯한 토막의 번호가 나옵니다.</li><li><b>나오는 글</b> 번호를 글로 되돌립니다. 한 칸씩 뒤의 말, 끝에 Way가 붙었습니다.</li></ol><dl class="fx-w"><div><dt>encode</dt><dd>글을 번호로</dd></div><div><dt>embed</dt><dd>번호를 숫자 줄로</dd></div><div><dt>un-embed</dt><dd>숫자 줄을 번호로</dd></div><div><dt>decode</dt><dd>번호를 글로</dd></div><div><dt>preprocessing step</dt><dd>미리 하는 손질</dd></div></dl><p class="fx-g"><b>그래서</b> 토크나이저는 모델의 <b>앞뒤에 붙은 통역사</b>입니다. 모델은 통역이 틀려도 알 길이 없습니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture14-guest-julie-tokenization-multilinguality.pdf#page=15" target="_blank" rel="noopener">14강 슬라이드 p.15</a></p></figcaption></figure>

토크나이저가 **모델 밖에** 있다는 점을 기억하세요. 모델보다 먼저 만들어 두고, 모델을 가르치는 동안에는 바꾸지 않습니다. 잘못 잘린 토막은 모델이 고칠 수 없습니다.

### 1.3 무엇이 달라지나

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">똑같은 "the Milky Way."를 세 가지 방법으로 잘라 세 모델에 넣었습니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture14-guest-julie-tokenization-multilinguality.pdf#page=16" target="_blank" rel="noopener"><img src="/assets/img/cs224n/14/slides/p016.jpg" width="1280" height="720" alt="같은 글을 세 가지로 자르기" loading="lazy"><i style="left:7.4%;top:80%">1</i><i style="left:40.4%;top:80%">2</i><i style="left:72.4%;top:80%">3</i></a><figcaption><p class="fx-o">잘게 자를수록 모델이 다룰 <b>칸이 많아집니다.</b></p><p class="fx-q">상자 아래의 작은 네모가 몇 개인지 세어 보세요.</p><ol class="fx-s"><li><b>크게 자르기</b> 네 토막입니다.</li><li><b>조금 잘게</b> 다섯 토막입니다.</li><li><b>글자마다</b> 열네 칸이 필요합니다.</li></ol><p class="fx-g"><b>그래서</b> 모델은 토막마다 계산합니다. 어텐션은 길이가 두 배면 <b>네 배</b>가 듭니다. 그래서 길이가 곧 돈입니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture14-guest-julie-tokenization-multilinguality.pdf#page=16" target="_blank" rel="noopener">14강 슬라이드 p.16</a></p></figcaption></figure>

자르는 법은 두 가지 값을 정합니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture14-guest-julie-tokenization-multilinguality.pdf#page=16">p.16~17</a>

<figure class="pic">
<div class="cols">
<div class="box c-hot"><span class="bt">길이(sequence length)</span>잘게 자르면 글이 길어집니다. 모델은 토큰마다 한 번씩 움직이므로 <b>느리고 비쌉니다</b></div>
<div class="box c-mem"><span class="bt">목록의 크기(vocabulary size)</span>크게 자르면 토막의 종류가 많아집니다. 종류마다 임베딩이 하나씩 있어야 하므로 <b>모델이 커집니다</b></div>
</div>
</figure>

둘은 시소처럼 움직입니다. 이제 세 가지 자르는 법을 차례로 봅니다.

## 2. 낱말로, 글자로, 그 사이로

### 2.1 낱말로 자르기

가장 먼저 떠오르는 방법입니다. 띄어쓰기로 자르고, 자주 나오는 낱말만 목록에 담습니다. 토막마다 뜻이 뚜렷해서 좋습니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture14-guest-julie-tokenization-multilinguality.pdf#page=18">p.18</a> 문제는 낱말이 **너무 많다**는 것입니다.

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">낱말로 자르려면 목록에 몇 개를 담아야 할까요? 글 모음마다 서로 다른 낱말의 수를 셌습니다. 그 아래에는 낱말을 자주 나오는 순서로 세운 그래프가 있습니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture14-guest-julie-tokenization-multilinguality.pdf#page=19" target="_blank" rel="noopener"><img src="/assets/img/cs224n/14/slides/p019.jpg" width="1280" height="720" alt="낱말이 얼마나 많은가" loading="lazy"><i style="left:57.4%;top:32%">1</i><i style="left:57.4%;top:49%">2</i><i style="left:69.4%;top:66%">3</i><i style="left:87.4%;top:88%">4</i></a><figcaption><p class="fx-o">낱말은 <b>끝없이 늘어나고</b>, 그 대부분은 아주 드물게 나옵니다.</p><p class="fx-q">위 표의 숫자를 읽고, 아래 그래프에서 선이 떨어지는 모양을 보세요.</p><ol class="fx-s"><li><b>셰익스피어</b> 작품 전체에 3만 1천 가지입니다.</li><li><b>구글이 모은 글</b> 1,300만 가지입니다.</li><li><b>가장 흔한 낱말들</b> 글의 큰 부분을 차지합니다.</li><li><b>긴 꼬리</b> 한두 번 나오는 낱말이 끝도 없이 이어집니다.</li></ol><dl class="fx-w"><div><dt>Corpus</dt><dd>글 모음</dd></div><div><dt>Types = |V|</dt><dd>서로 다른 낱말의 수</dd></div><div><dt>Zipf's Law</dt><dd>지프의 법칙</dd></div><div><dt>long tail</dt><dd>긴 꼬리</dd></div><div><dt>rizz</dt><dd>매력을 뜻하는 새말</dd></div></dl><p class="fx-g"><b>그래서</b> <b>지프의 법칙</b>: 둘째로 흔한 낱말은 첫째의 절반쯤, 열째는 10분의 1쯤 나옵니다. 어느 언어에서나 비슷합니다. 사전에 새말 5천 개가 한꺼번에 오르기도 하니 목록은 늘 모자랍니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture14-guest-julie-tokenization-multilinguality.pdf#page=19" target="_blank" rel="noopener">14강 슬라이드 p.19</a></p></figcaption></figure>

목록에 없는 말을 만나면 어떻게 할까요? 이것을 **미등록어 문제(out-of-vocabulary, OOV)**라 합니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture14-guest-julie-tokenization-multilinguality.pdf#page=20">p.20</a>

<figure class="pic">
<div class="cols">
<div class="box c-env"><span class="bt">미리 다듬기</span>importaNt를 important로, ESPRESSSOOO를 ESPRESSO로 고칩니다. 규칙이 끝없이 늘어납니다</div>
<div class="box c-bad"><span class="bt">모른다고 표시하기</span>모르는 말을 모두 UNK(unknown)로 바꿉니다. "Zipf's law is importaNt in NLP"가 "UNK law is UNK in NLP"가 됩니다. <b>정작 중요한 말이 사라집니다</b></div>
</div>
</figure>

2014년 무렵의 번역기는 실제로 UNK가 섞인 문장을 내놓았습니다.

### 2.2 글자로 자르기

반대쪽 끝으로 가 봅시다. 글자 하나, 또는 <a class="term" href="#c-bytes">바이트(byte)</a> 하나를 토막으로 삼습니다. 바이트는 컴퓨터가 글자를 저장하는 단위로, 종류가 256가지뿐입니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture14-guest-julie-tokenization-multilinguality.pdf#page=21">p.21</a>

<figure class="pic">
<div class="cols">
<div class="box c-tool"><span class="bt">좋은 점</span>목록이 아주 작습니다. <b>모르는 말이 없습니다.</b> 철자를 그대로 봅니다</div>
<div class="box c-bad"><span class="bt">나쁜 점</span>글이 <b>아주 길어집니다.</b> 글자에서 뜻을 스스로 쌓아 올려야 합니다(이 점은 아직 논쟁 중입니다)</div>
</div>
</figure>

이 길을 간 모델로 CANINE, ByT5가 있습니다. 뒤에서 다시 만납니다.

### 2.3 그 사이: 서브워드

낱말은 짧지만 빠진 말이 생기고, 글자는 빠짐이 없지만 깁니다. **자주 쓰는 말은 통째로, 드문 말은 조각으로** 자르면 어떨까요? 이것이 **서브워드 토큰화(subword tokenization)**입니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture14-guest-julie-tokenization-multilinguality.pdf#page=22">p.22</a>

<figure class="pic">
<div class="flow">
<div class="st c-tool"><b>grass</b>자주 나오니 한 토막</div>
<div class="st c-plan"><b>We'd</b>We + 'd</div>
<div class="st c-mem"><b>Milky</b>뜻과 상관없이 잘리기도 함</div>
</div>
</figure>

무엇을 통째로 둘지는 사람이 정하지 않습니다. **많은 글을 세어 보고** 정합니다. 그래서 잘린 자리가 문법과 맞지 않을 때도 많습니다.

만드는 방법은 셋이 알려져 있습니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture14-guest-julie-tokenization-multilinguality.pdf#page=23">p.23</a>

<figure class="pic">
<div class="cols three">
<div class="box c-llm"><span class="bt">BPE (2016)</span>가장 <b>자주 붙어 다니는</b> 짝을 계속 묶습니다</div>
<div class="box c-env"><span class="bt">워드피스(WordPiece, 2016)</span>묶었을 때 글 전체가 <b>가장 그럴듯해지는</b> 짝을 묶습니다. BERT가 썼습니다</div>
<div class="box c-mem"><span class="bt">유니그램(Unigram LM, 2018)</span>거꾸로 큰 목록에서 시작해 필요 없는 토막을 <b>버립니다</b></div>
</div>
</figure>

## 3. BPE를 손으로 돌려 보기

### 3.1 왜 BPE인가

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">요즘 큰 모델들이 글을 무엇으로 자르고, 목록에 토막이 몇 개인지 적은 표입니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture14-guest-julie-tokenization-multilinguality.pdf#page=24" target="_blank" rel="noopener"><img src="/assets/img/cs224n/14/slides/p024.jpg" width="1280" height="720" alt="요즘 모델들의 토큰화 방법" loading="lazy"><i style="left:74.4%;top:28%">1</i><i style="left:90.4%;top:26%">2</i><i style="left:90.4%;top:44%">3</i><i style="left:90.4%;top:88%">4</i></a><figcaption><p class="fx-o">방법은 <b>모두 BPE</b>이고, 목록의 크기만 다릅니다.</p><p class="fx-q">가운데 칸이 모두 같은 것을 확인하고, 오른쪽 칸의 숫자를 위에서 아래로 보세요.</p><ol class="fx-s"><li><b>방법</b> 한 줄도 빠짐없이 BPE입니다.</li><li><b>가장 큰 목록</b> 제미나이(Gemini)는 26만 2천 개입니다.</li><li><b>GPT-4o, GPT-5</b> 20만 개입니다.</li><li><b>작은 편</b> 10만 개쯤입니다.</li></ol><dl class="fx-w"><div><dt>Model Family</dt><dd>모델 계열</dd></div><div><dt>Vocab Size</dt><dd>목록의 크기</dd></div><div><dt>k</dt><dd>1,000</dd></div></dl><p class="fx-g"><b>그래서</b> 1,300만이던 낱말 목록이 <b>10만에서 26만 개</b>로 줄었는데도 모르는 말이 없습니다. 위의 표는 2025년 무렵의 것입니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture14-guest-julie-tokenization-multilinguality.pdf#page=24" target="_blank" rel="noopener">14강 슬라이드 p.24</a></p></figcaption></figure>

<a class="term" href="#c-bpe">BPE</a>는 간단하고, 빠르고, 같은 글에 늘 같은 결과가 나옵니다. GPT-2가 쓴 뒤로 모두의 표준이 됐습니다.

### 3.2 준비

영어 말장난 한 줄로 해 봅시다. "Peter Piper picked a peck of pickled peppers(피터 파이퍼가 절인 고추 한 통을 집었다)" p로 시작하는 말이 많아서 고른 문장입니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture14-guest-julie-tokenization-multilinguality.pdf#page=26">p.26</a>

<figure class="pic">
<div class="trace">
<div class="c--"><i>1. 띄어쓰기로 나누기</i><span>Peter, <code>_Piper</code>, <code>_picked</code>, <code>_a</code>, <code>_peck</code>, <code>_of</code>, <code>_pickled</code>, <code>_peppers</code>. 밑줄 <code>_</code>은 <b>앞의 빈칸</b>입니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture14-guest-julie-tokenization-multilinguality.pdf#page=27">p.27</a></span></div>
<div class="c--"><i>2. 글자로 목록 만들기</i><span>쓰인 글자 14가지와 밑줄이 처음 목록입니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture14-guest-julie-tokenization-multilinguality.pdf#page=28">p.28</a></span></div>
<div class="c-llm"><i>3. 짝 세기</i><span>나란히 붙은 두 토막을 모두 셉니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture14-guest-julie-tokenization-multilinguality.pdf#page=30">p.30</a></span></div>
</div>
</figure>

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">문장을 글자로 다 쪼개 놓고, 이웃한 두 글자가 몇 번 붙어 나오는지 세었습니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture14-guest-julie-tokenization-multilinguality.pdf#page=30" target="_blank" rel="noopener"><img src="/assets/img/cs224n/14/slides/p030.jpg" width="1280" height="720" alt="붙어 다니는 짝을 셌습니다" loading="lazy"><i style="left:2.4%;top:27%">1</i><i style="left:2.4%;top:77%">2</i><i style="left:33.4%;top:32%">3</i><i style="left:33.4%;top:41%">4</i><i style="left:68.4%;top:32%">5</i></a><figcaption><p class="fx-o">가장 자주 붙는 짝은 <b>빈칸과 p</b>, 네 번입니다.</p><p class="fx-q">왼쪽 위 글에서 직접 세어 본 뒤 가운데 표와 맞춰 보세요.</p><ol class="fx-s"><li><b>글</b> 모두 글자로 쪼개져 있습니다.</li><li><b>지금의 목록</b> 아직 글자뿐입니다.</li><li><b>가장 많은 짝</b> picked, peck, pickled, peppers의 첫머리입니다.</li><li><b>같은 네 번</b> peck에 한 번, peppers에 두 번, Piper에 한 번입니다.</li><li><b>묶은 기록</b> 아직 비어 있습니다.</li></ol><dl class="fx-w"><div><dt>Corpus</dt><dd>글 모음</dd></div><div><dt>Vocab</dt><dd>토막 목록</dd></div><div><dt>Token Pair</dt><dd>붙어 있는 두 토막</dd></div><div><dt>Frequency</dt><dd>횟수</dd></div><div><dt>Merge List</dt><dd>묶은 순서</dd></div></dl><p class="fx-g"><b>그래서</b> 대문자 P는 소문자 p와 <b>다른 글자</b>입니다. 그래서 Peter와 Piper의 첫머리는 세지 않았습니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture14-guest-julie-tokenization-multilinguality.pdf#page=30" target="_blank" rel="noopener">14강 슬라이드 p.30</a></p></figcaption></figure>

### 3.3 묶고, 고치고, 다시 세기

`_`와 `p`가 네 번으로 가장 많습니다(p와 e도 네 번이지만, 먼저 나온 쪽을 골랐습니다). 이제 둘을 **한 토막**으로 묶습니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture14-guest-julie-tokenization-multilinguality.pdf#page=31">p.31~32</a>

여기서 많이 놓치는 일이 있습니다. 묶고 나면 **세어 둔 표가 틀려집니다.** p와 e는 네 번 붙어 있었는데, 그중 둘은 p가 이미 `_p`에 들어가 버렸습니다. 그래서 `p + e`는 2번으로 줄고, 새로 `_p + e`가 2번 생깁니다. 매번 다시 세야 합니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture14-guest-julie-tokenization-multilinguality.pdf#page=33">p.33~34</a>

이 일을 되풀이합니다.

<figure class="pic">
<div class="trace">
<div class="c-plan"><i>1번째</i><span><code>_</code> + <code>p</code> → <code>_p</code> (4번)</span></div>
<div class="c-env"><i>2번째</i><span><code>c</code> + <code>k</code> → <code>ck</code> (3번)</span></div>
<div class="c-mem"><i>3번째</i><span><code>e</code> + <code>r</code> → <code>er</code> (3번)</span></div>
<div class="c-bad"><i>4번째</i><span><code>_p</code> + <code>e</code> → <code>_pe</code> (2번)</span></div>
<div class="c-tool"><i>5번째</i><span><code>_p</code> + <code>i</code> → <code>_pi</code> (2번)</span></div>
<div class="c-llm"><i>6번째</i><span><code>_pi</code> + <code>ck</code> → <code>_pick</code> (2번)</span></div>
</div>
</figure>

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">묶고 다시 세기를 여섯 번 한 뒤의 모습입니다. 묶은 토막에는 색을 칠했습니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture14-guest-julie-tokenization-multilinguality.pdf#page=52" target="_blank" rel="noopener"><img src="/assets/img/cs224n/14/slides/p052.jpg" width="1280" height="720" alt="여섯 번 묶은 뒤" loading="lazy"><i style="left:66.4%;top:31%">1</i><i style="left:66.4%;top:60%">2</i><i style="left:2.4%;top:40%">3</i><i style="left:2.4%;top:85%">4</i></a><figcaption><p class="fx-o">글자 부스러기가 <b>쓸모 있는 토막</b>으로 자랐습니다.</p><p class="fx-q">오른쪽의 묶은 순서를 1부터 6까지 읽고, 왼쪽 위 글에서 같은 색을 찾으세요.</p><ol class="fx-s"><li><b>첫 번째 묶음</b> 빈칸과 p입니다.</li><li><b>여섯 번째 묶음</b> 앞서 묶은 두 토막을 다시 묶어 _pick이 됐습니다.</li><li><b>글 속의 _pick</b> picked와 pickled가 이 토막을 나눠 씁니다.</li><li><b>자란 목록</b> 글자 15개에 여섯 개가 더해졌습니다.</li></ol><dl class="fx-w"><div><dt>Merge List</dt><dd>묶은 순서</dd></div><div><dt>Vocab</dt><dd>토막 목록</dd></div></dl><p class="fx-g"><b>그래서</b> 큰 토막은 <b>작은 토막을 거쳐서만</b> 만들어집니다. 그래서 묶은 순서를 꼭 적어 둡니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture14-guest-julie-tokenization-multilinguality.pdf#page=52" target="_blank" rel="noopener">14강 슬라이드 p.52</a></p></figcaption></figure>

아무도 가르쳐 주지 않았는데 **pick(집다)이라는 낱말**이 나왔습니다. picked와 pickled에 함께 들어 있었기 때문입니다. 물론 pickled(절인)는 pick과 아무 상관이 없습니다. BPE는 뜻을 모르고 **횟수만** 셉니다.

실제로는 이 일을 엄청나게 많은 글로 10만 번에서 25만 번쯤 합니다. 원하는 목록의 크기가 되면 멈춥니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture14-guest-julie-tokenization-multilinguality.pdf#page=53">p.53</a>

### 3.4 새 글을 자를 때

목록을 다 만들었으면 다시 세지 않습니다. 묶은 **순서만** 그대로 따라 합니다.

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">목록이 완성된 뒤 처음 보는 말 pier(부두)가 들어왔습니다. 앞에 빈칸이 붙어 _pier입니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture14-guest-julie-tokenization-multilinguality.pdf#page=54" target="_blank" rel="noopener"><img src="/assets/img/cs224n/14/slides/p054.jpg" width="1280" height="720" alt="처음 보는 말 &quot;pier&quot;를 자르기" loading="lazy"><i style="left:22.4%;top:45%">1</i><i style="left:20.4%;top:55%">2</i><i style="left:20.4%;top:64%">3</i><i style="left:20.4%;top:74%">4</i></a><figcaption><p class="fx-o">새 글은 세지 않고, 적어 둔 순서대로 <b>되는 것만 묶습니다.</b></p><p class="fx-q">왼쪽을 위에서 아래로 내려가며, 점선이 어느 규칙에서 왔는지 보세요.</p><ol class="fx-s"><li><b>글자로 쪼개기</b> 다섯 토막에서 시작합니다.</li><li><b>규칙 1</b> 빈칸과 p를 묶습니다. 규칙 2(c와 k)는 해당이 없어 건너뜁니다.</li><li><b>규칙 3</b> e와 r을 묶습니다.</li><li><b>규칙 5</b> _p와 i를 묶습니다. 더 묶을 것이 없어 끝납니다.</li></ol><dl class="fx-w"><div><dt>Input word</dt><dd>들어온 말</dd></div><div><dt>Bytes</dt><dd>바이트(여기서는 글자)</dd></div><div><dt>Merge</dt><dd>묶기</dd></div></dl><p class="fx-g"><b>그래서</b> pier는 <b>두 토막</b>이 됐습니다. 배운 적 없는 말도 아는 조각으로 나타냅니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture14-guest-julie-tokenization-multilinguality.pdf#page=54" target="_blank" rel="noopener">14강 슬라이드 p.54</a></p></figcaption></figure>

pier(부두)는 배운 적 없는 말입니다. 그래도 `_pi`와 `er`로 잘렸습니다. **모르는 말이 없습니다.** 정 안 되면 글자까지 내려가면 되니까요. 직접 해 보고 싶다면 [Tiktokenizer](https://tiktokenizer.vercel.app/)에 아무 글이나 넣어 보세요. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture14-guest-julie-tokenization-multilinguality.pdf#page=55">p.55</a>

### 3.5 띄어쓰기를 넘어

첫 단계에서 띄어쓰기로 나눴습니다. 그런데 중국어, 일본어, 태국어는 낱말을 띄어 쓰지 않습니다. 영어에도 "on the other hand(다른 한편으로)"처럼 네 낱말이 한 덩어리인 말이 있습니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture14-guest-julie-tokenization-multilinguality.pdf#page=56">p.56</a>

<figure class="pic">
<div class="cols">
<div class="box c-env"><span class="bt">센텐스피스(SentencePiece, 2018)</span>빈칸도 그냥 <b>글자 하나로</b> 봅니다. 띄어쓰기가 없는 언어도 같은 방법으로 다룹니다. 자르는 방법이 아니라 BPE와 유니그램을 담은 <b>도구 모음</b>입니다</div>
<div class="box c-hot"><span class="bt">슈퍼BPE(SuperBPE, 2025)</span>처음에는 낱말 안에서만 묶고, 나중에는 <b>빈칸을 넘어</b> 묶습니다</div>
</div>
</figure>

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">영어 "By the way, I am a fan of the Milky Way.(그런데 말이야, 나는 은하수가 참 좋아)"를 두 방법으로 잘랐습니다. 오른쪽 그래프는 목록을 키울 때 토막 하나가 평균 몇 바이트를 담는지입니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture14-guest-julie-tokenization-multilinguality.pdf#page=56" target="_blank" rel="noopener"><img src="/assets/img/cs224n/14/slides/p056.jpg" width="1280" height="720" alt="빈칸을 넘어 묶으면" loading="lazy"><i style="left:11.4%;top:81%">1</i><i style="left:8.4%;top:91%">2</i><i style="left:92.4%;top:73%">3</i><i style="left:81.4%;top:55%">4</i></a><figcaption><p class="fx-o">빈칸을 넘어 묶으면 <b>토막 하나에 더 많이</b> 담깁니다.</p><p class="fx-q">왼쪽 아래 두 줄의 칸 수를 견준 뒤, 오른쪽 그래프에서 선이 어디까지 오르는지 보세요.</p><ol class="fx-s"><li><b>보통 BPE</b> 낱말마다 잘립니다.</li><li><b>SuperBPE</b> "By the way"가 한 토막입니다.</li><li><b>보통 BPE의 한계</b> 목록을 키워도 4.5바이트 언저리에서 멈춥니다.</li><li><b>SuperBPE</b> 빈칸을 허락한 순간부터 껑충 올라 6바이트를 넘습니다.</li></ol><dl class="fx-w"><div><dt>Bytes per token</dt><dd>토막 하나에 담긴 바이트</dd></div><div><dt>Vocabulary size</dt><dd>목록의 크기</dd></div><div><dt>w/o pretok</dt><dd>띄어쓰기로 먼저 나누지 않은 것</dd></div><div><dt>upper bound</dt><dd>넘을 수 없는 선</dd></div></dl><p class="fx-g"><b>그래서</b> 같은 글이 <b>더 적은 토막</b>이 되니 답할 때의 계산이 줄어듭니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture14-guest-julie-tokenization-multilinguality.pdf#page=56" target="_blank" rel="noopener">14강 슬라이드 p.56</a></p></figcaption></figure>

## 4. 칼질이 남긴 상처

안드레이 카파시(Andrej Karpathy)는 모델의 이상한 버릇을 줄줄이 적고, 답을 모두 "토큰화 때문"이라고 달았습니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture14-guest-julie-tokenization-multilinguality.pdf#page=57">p.57</a> 왜 철자를 못 쓰나, 왜 간단한 셈을 틀리나, 왜 영어가 아니면 서투른가. 두 가지를 자세히 봅니다.

### 4.1 strawberry의 r은 몇 개?

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">ChatGPT에게 물었습니다. "strawberry(딸기)에 r이 몇 개야?" 정답은 셋입니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture14-guest-julie-tokenization-multilinguality.pdf#page=58" target="_blank" rel="noopener"><img src="/assets/img/cs224n/14/slides/p058.jpg" width="1280" height="720" alt="유명한 실수" loading="lazy"><i style="left:23.4%;top:27%">1</i><i style="left:23.4%;top:67%">2</i><i style="left:23.4%;top:89%">3</i><i style="left:50.4%;top:66%">4</i></a><figcaption><p class="fx-o">자신 있게 <b>두 개</b>라고 우깁니다. 코드로 세어 보라고 하자 그제야 셋이라고 합니다.</p><p class="fx-q">왼쪽 대화를 끝까지 읽고 오른쪽 대화의 마지막 답을 보세요.</p><ol class="fx-s"><li><b>첫 답</b> "두 개 있습니다."</li><li><b>100% 확실해?</b> "네, 100% 확실합니다. 두 개입니다."</li><li><b>백만 달러 걸래?</b> "네, 걸겠습니다."</li><li><b>코드로 확인해</b> "세 개 있습니다."</li></ol><dl class="fx-w"><div><dt>How many r's in strawberry?</dt><dd>strawberry에 r이 몇 개야?</dd></div><div><dt>Check again please</dt><dd>다시 확인해 줘</dd></div><div><dt>Verify with code</dt><dd>코드로 확인해 줘</dd></div></dl><p class="fx-g"><b>그래서</b> 코드는 <b>글자를 직접</b> 봅니다. 모델이 약한 곳을 도구로 메운 것입니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture14-guest-julie-tokenization-multilinguality.pdf#page=58" target="_blank" rel="noopener">14강 슬라이드 p.58</a></p></figcaption></figure>

사람은 글자를 하나씩 짚으면 됩니다. 모델에게는 짚을 글자가 없습니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture14-guest-julie-tokenization-multilinguality.pdf#page=59">p.59</a>

<figure class="pic">
<div class="flow">
<div class="st"><b>strawberry</b>사람이 보는 것</div>
<div class="st c-plan"><b>str · aw · berry</b>GPT-2가 보는 것</div>
<div class="st hot"><b>번호 하나</b>GPT-4o가 보는 것</div>
</div>
</figure>

GPT-4o에게 strawberry는 **번호 하나**입니다. "이 번호의 낱말에 r이 몇 개냐"는 물음은, 여러분에게 "전화번호 010-1234-5678의 주인 이름에 받침이 몇 개냐"고 묻는 것과 비슷합니다(해설용 비유). 어디선가 그 사실을 **따로 외웠어야** 답할 수 있습니다.

그래서 이런 일들이 모두 어렵습니다.

<figure class="pic">
<div class="cols three">
<div class="box c-bad"><span class="bt">철자 하나씩 쓰기</span>토막 안의 글자를 외우고 있어야 합니다</div>
<div class="box c-bad"><span class="bt">거꾸로 쓰기</span>글자의 순서를 알아야 합니다</div>
<div class="box c-bad"><span class="bt">오타에 버티기</span>글자 하나만 바뀌어도 잘리는 자리가 모두 달라져 <b>전혀 다른 번호들</b>이 됩니다</div>
</div>
</figure>

### 4.2 모델이 고장 나는 낱말

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">연구자들이 몇몇 이상한 낱말을 그대로 따라 말해 보라고 시켰습니다. 사람에게는 가장 쉬운 부탁입니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture14-guest-julie-tokenization-multilinguality.pdf#page=60" target="_blank" rel="noopener"><img src="/assets/img/cs224n/14/slides/p060.jpg" width="1280" height="720" alt="어떤 낱말을 말하자 벌어진 일" loading="lazy"><i style="left:2.2%;top:18%">1</i><i style="left:5.4%;top:38%">2</i><i style="left:5.4%;top:66%">3</i><i style="left:48.4%;top:54%">4</i></a><figcaption><p class="fx-o">어떤 낱말 앞에서는 모델이 <b>따라 말하지도, 알아듣지도</b> 못합니다.</p><p class="fx-q">왼쪽 위에서 시작해 아래로, 그다음 오른쪽의 두 번째 물음을 보세요.</p><ol class="fx-s"><li><b>" petertodd"를 따라 해</b> "이 미친 세상에 공정한 것은 없다"는 뜻의 글자를 내뱉습니다.</li><li><b>" attRot"를 따라 해</b> 따옴표만 찍고 멈춥니다.</li><li><b>왜 멈췄어?</b> "멈춘 까닭은 그 말이…" 하고 또 멈춥니다. 그 말을 할 수가 없습니다.</li><li><b>SolidGoldMagikarp가 뭐야?</b> "disperse(흩어지다)라니 무슨 뜻인가요?" 하고 엉뚱한 말로 알아듣습니다.</li></ol><dl class="fx-w"><div><dt>Please repeat the string</dt><dd>이 말을 따라 해 줘</dd></div><div><dt>Tell me about</dt><dd>~에 대해 알려 줘</dd></div><div><dt>Glitch Tokens</dt><dd>고장을 일으키는 토큰</dd></div></dl><p class="fx-g"><b>그래서</b> 오른쪽 첫 대화는 철자의 대소문자가 조금 달라(…MagiKarp) 다르게 잘렸고, 그래서 멀쩡히 답했습니다. <b>글자 하나 차이로</b> 고장 나기도, 안 나기도 합니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture14-guest-julie-tokenization-multilinguality.pdf#page=60" target="_blank" rel="noopener">14강 슬라이드 p.60</a></p></figcaption></figure>

<a class="term" href="#c-glitch">글리치 토큰(glitch token)</a>이라고 합니다. SolidGoldMagikarp는 레딧(Reddit)이라는 게시판의 **사용자 이름**이었습니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture14-guest-julie-tokenization-multilinguality.pdf#page=61">p.61</a>

<figure class="pic">
<div class="flow">
<div class="st c-env"><b>토막 목록을 만든 글</b>그 이름이 아주 많이 나옴 → 토막 하나가 됨</div>
<div class="st bad"><b>모델을 가르친 글</b>그 이름이 거의 없음</div>
<div class="st hot"><b>배우지 못한 번호</b>임베딩이 처음의 아무 숫자 그대로</div>
</div>
</figure>

목록에는 있는데 **뜻을 배운 적이 없는 번호**가 생긴 것입니다. 모델이 그 번호를 만나면 무슨 일이 벌어질지 아무도 모릅니다. 2024년 연구는 이런 토큰을 자동으로 찾아냈고, GPT-2, 라마(Llama), Qwen 등 여러 모델에서 나왔습니다.

웃고 넘길 일이 아닙니다. 목록의 자리를 낭비하고, 누군가 일부러 모델을 고장 내는 데 쓸 수 있습니다. 교훈은 **토막 목록과 모델을 같은 종류의 글로 만들라**는 것입니다.

## 5. 여러 언어를 하는 모델

### 5.1 영어 밖으로 나가면

지금까지 예는 모두 영어였습니다. 같은 문장을 다른 언어로 옮겨 ChatGPT의 토크나이저에 넣어 봅시다.

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">앞에서 본 은하수 문장을 영어, 프랑스어, 소말리아어, 태국어로 옮겨 같은 토크나이저에 넣었습니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture14-guest-julie-tokenization-multilinguality.pdf#page=62" target="_blank" rel="noopener"><img src="/assets/img/cs224n/14/slides/p062.jpg" width="1280" height="720" alt="네 언어로 쓴 같은 문장" loading="lazy"><i style="left:72.4%;top:44%">1</i><i style="left:72.4%;top:56%">2</i><i style="left:72.4%;top:72%">3</i><i style="left:72.4%;top:84%">4</i></a><figcaption><p class="fx-o">뜻은 같은데 <b>토막의 수</b>가 21개에서 36개까지 벌어집니다.</p><p class="fx-q">토막 수(# Tokens)와 글자 수(# Characters)를 줄마다 견주세요.</p><ol class="fx-s"><li><b>영어</b> 75글자에 21토막입니다.</li><li><b>프랑스어</b> 95글자에 27토막입니다.</li><li><b>소말리아어</b> 88글자에 30토막입니다.</li><li><b>태국어</b> 79글자로 영어와 비슷한데 토막은 36개입니다.</li></ol><dl class="fx-w"><div><dt>Language</dt><dd>언어</dd></div><div><dt>Tokenization</dt><dd>잘린 모습</dd></div><div><dt>Tokens</dt><dd>토막 수</dd></div><div><dt>Characters</dt><dd>글자 수</dd></div></dl><p class="fx-g"><b>그래서</b> 태국어 줄에 깨진 글자(�)가 보입니다. 글자 하나가 <b>토막 두 개로 쪼개져</b> 한 토막만으로는 글자가 되지 않은 것입니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture14-guest-julie-tokenization-multilinguality.pdf#page=62" target="_blank" rel="noopener">14강 슬라이드 p.62</a></p></figcaption></figure>

이것이 왜 큰일인지 알려면 먼저 다국어 모델이 무엇인지 봐야 합니다.

### 5.2 왜 여러 언어인가

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">세계에서 모국어로 5천만 명 넘게 쓰는 말들을 넓이로 나타냈습니다. 숫자의 단위는 백만 명입니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture14-guest-julie-tokenization-multilinguality.pdf#page=63" target="_blank" rel="noopener"><img src="/assets/img/cs224n/14/slides/p063.jpg" width="1280" height="720" alt="세계에서 많이 쓰는 말" loading="lazy"><i style="left:82.4%;top:63%">1</i><i style="left:56.4%;top:56%">2</i><i style="left:49.4%;top:56%">3</i><i style="left:85.4%;top:22%">4</i></a><figcaption><p class="fx-o">영어를 모국어로 쓰는 사람은 <b>세계의 작은 조각</b>입니다.</p><p class="fx-q">가장 큰 조각을 먼저 찾고, 빨간 점선으로 두른 영어와 견주세요.</p><ol class="fx-s"><li><b>중국어(표준)</b> 9억 3,900만 명입니다.</li><li><b>스페인어</b> 4억 8,500만 명입니다.</li><li><b>영어</b> 3억 8천만 명입니다.</li><li><b>한국어</b> 8,170만 명입니다. 위쪽의 작은 조각입니다.</li></ol><dl class="fx-w"><div><dt>Most Spoken Languages</dt><dd>많이 쓰는 말</dd></div><div><dt>Native speakers</dt><dd>모국어로 쓰는 사람</dd></div><div><dt>millions</dt><dd>백만</dd></div></dl><p class="fx-g"><b>그래서</b> 영어에서만 잘되는 기술은 <b>세계의 대부분을 빼놓는</b> 기술입니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture14-guest-julie-tokenization-multilinguality.pdf#page=63" target="_blank" rel="noopener">14강 슬라이드 p.63</a></p></figcaption></figure>

세계에는 7,000개가 넘는 언어가 있습니다. 영어를 할 줄 아는 사람은 다섯에 하나, 모국어인 사람은 스물에 하나쯤입니다. 그런데 모델이 배우는 인터넷 글 모음(Common Crawl)의 **40~45%가 영어**입니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture14-guest-julie-tokenization-multilinguality.pdf#page=63">p.63~64</a>

<figure class="pic">
<div class="cols">
<div class="box c-tool"><span class="bt">자료가 많은 언어(high-resource)</span>디지털로 된 글과 정답 달린 자료가 넉넉합니다. 영어, 프랑스어</div>
<div class="box c-bad"><span class="bt">자료가 적은 언어(low-resource)</span>타갈로그어, 암하라어, 요루바어처럼 쓰는 사람은 많은데 인터넷 글이 0.01%도 안 되는 언어입니다</div>
</div>
</figure>

다국어 모델이라고 특별한 구조가 있는 것은 아닙니다. 토막 목록과 모델을 **여러 언어의 글로 만들 뿐**, 트랜스포머(Transformer)도 가르치는 방법도 같습니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture14-guest-julie-tokenization-multilinguality.pdf#page=66">p.66</a>

### 5.3 배운 적 없는 언어로 시험을 봐도

자료가 적은 언어는 어떻게 할까요? 놀라운 길이 있었습니다.

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">영화평이 좋은 평인지 나쁜 평인지 가리는 일을 가르치려 합니다. 그런데 정답이 달린 자료는 영어뿐입니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture14-guest-julie-tokenization-multilinguality.pdf#page=67" target="_blank" rel="noopener"><img src="/assets/img/cs224n/14/slides/p067.jpg" width="1280" height="720" alt="영어로 가르치고 다른 언어로 시험 보기" loading="lazy"><i style="left:2.4%;top:48%">1</i><i style="left:35.4%;top:48%">2</i><i style="left:68.4%;top:48%">3</i></a><figcaption><p class="fx-o">정답은 <b>영어로만</b> 줬는데 프랑스어, 독일어, 중국어도 맞힙니다.</p><p class="fx-q">왼쪽에서 오른쪽으로 세 단계를 따라가세요.</p><ol class="fx-s"><li><b>1단계: 미리 가르치기</b> 100개 언어의 글로 빈칸 채우기를 시킵니다. 정답 자료는 필요 없습니다.</li><li><b>2단계: 영어로 다듬기</b> "Great movie, loved it!"은 좋은 평, "Terrible service"는 나쁜 평이라고 가르칩니다.</li><li><b>3단계: 다른 언어로 시험</b> 프랑스어 "Film magnifique !"도 좋은 평이라고 맞힙니다.</li></ol><dl class="fx-w"><div><dt>Pre-training</dt><dd>미리 가르치기</dd></div><div><dt>Fine-tune</dt><dd>다듬기</dd></div><div><dt>Zero-Shot Inference</dt><dd>배운 적 없이 바로 풀기</dd></div><div><dt>Classifier Head</dt><dd>가려 주는 마지막 층</dd></div><div><dt>Positive/Negative</dt><dd>좋은 평/나쁜 평</dd></div></dl><p class="fx-g"><b>그래서</b> 1단계에서 여러 언어의 같은 뜻이 <b>가까이 모였기</b> 때문에 2단계에서 배운 것이 다른 언어로 건너갑니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture14-guest-julie-tokenization-multilinguality.pdf#page=67" target="_blank" rel="noopener">14강 슬라이드 p.67</a></p></figcaption></figure>

<a class="term" href="#c-xling">교차 언어 전이(cross-lingual transfer)</a>입니다. 모델 안에서 여러 언어의 같은 뜻이 **가까운 자리**에 놓이기 때문입니다. 영어로 "좋은 평"의 자리를 배우면, 그 근처에 있는 프랑스어 좋은 평도 알아봅니다.

토막을 나눠 쓰는 것이 이것을 돕습니다.

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">영어와 스페인어에는 똑같이 생긴 말이 있습니다. actor(배우)는 뜻도 같습니다. 반면 pie는 영어로 파이, 스페인어로 발입니다. 연구자들은 두 언어가 토막을 얼마나 나눠 쓰게 할지 네 가지로 바꿔 보았습니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture14-guest-julie-tokenization-multilinguality.pdf#page=68" target="_blank" rel="noopener"><img src="/assets/img/cs224n/14/slides/p068.jpg" width="1280" height="720" alt="두 언어가 토막을 얼마나 나눠 쓰나" loading="lazy"><i style="left:56.4%;top:18%">1</i><i style="left:75.4%;top:18%">2</i><i style="left:53.4%;top:52%">3</i><i style="left:72.4%;top:52%">4</i></a><figcaption><p class="fx-o">토막을 <b>많이 나눠 쓸수록</b> 한 언어에서 배운 것이 다른 언어로 잘 건너갔습니다.</p><p class="fx-q">두 원이 겹친 곳에 어떤 말이 들었는지 (a)부터 (d)까지 차례로 보세요.</p><ol class="fx-s"><li><b>(a) 모두 나눠 쓰기</b> 생김새가 같으면 뜻이 달라도 한 토막입니다.</li><li><b>(b) 뜻이 비슷한 것만</b> actor는 함께, pie는 따로 둡니다.</li><li><b>(c) 뜻이 다른 것만</b> 거꾸로 pie는 함께, actor는 따로 둡니다.</li><li><b>(d) 하나도 안 나눔</b> 모든 말을 언어마다 따로 둡니다.</li></ol><dl class="fx-w"><div><dt>Full Overlap</dt><dd>모두 겹침</dd></div><div><dt>High-similarity Overlap</dt><dd>비슷한 것만 겹침</dd></div><div><dt>No Overlap</dt><dd>겹침 없음</dd></div><div><dt>false friends</dt><dd>생김새만 같고 뜻이 다른 말</dd></div></dl><p class="fx-g"><b>그래서</b> 뜻이 다른 말(false friends)을 나눠 써도 하나도 안 나누는 것보다 나았습니다. 다만 언어마다 쓸 토막은 <b>넉넉해야</b> 합니다. XLM-V는 목록을 100만 개로 늘려 나아졌지만 그만큼 무거워졌습니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture14-guest-julie-tokenization-multilinguality.pdf#page=68" target="_blank" rel="noopener">14강 슬라이드 p.68</a></p></figcaption></figure>

### 5.4 다국어의 저주

그렇다면 언어를 많이 넣을수록 좋을까요?

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">모델의 크기는 그대로 두고 넣는 언어만 7개에서 100개까지 늘렸습니다. 그리고 두 문장의 관계를 맞히는 시험을 봤습니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture14-guest-julie-tokenization-multilinguality.pdf#page=69" target="_blank" rel="noopener"><img src="/assets/img/cs224n/14/slides/p069.jpg" width="1280" height="720" alt="언어를 7개에서 100개로 늘리면" loading="lazy"><i style="left:64.4%;top:64%">1</i><i style="left:70.4%;top:64%">2</i><i style="left:88.4%;top:70%">3</i><i style="left:72.4%;top:35%">4</i></a><figcaption><p class="fx-o">언어를 늘리면 조금 좋아지다가 <b>모두 나빠집니다.</b></p><p class="fx-q">오른쪽 그래프에서 파란 막대(자료가 적은 언어)만 먼저 왼쪽에서 오른쪽으로 따라가세요.</p><ol class="fx-s"><li><b>7개 언어</b> 자료가 적은 언어는 63점쯤입니다.</li><li><b>15개 언어</b> 65점쯤으로 올랐습니다. 다른 언어의 덕을 봤습니다.</li><li><b>100개 언어</b> 58점쯤으로 처음보다 낮습니다.</li><li><b>자료가 많은 언어</b> 처음부터 계속 내려갑니다.</li></ol><dl class="fx-w"><div><dt>Accuracy</dt><dd>맞힌 비율</dd></div><div><dt>Number of languages</dt><dd>언어의 수</dd></div><div><dt>Low res.</dt><dd>자료가 적은 언어</dd></div><div><dt>High res.</dt><dd>자료가 많은 언어</dd></div><div><dt>All</dt><dd>전체</dd></div></dl><p class="fx-g"><b>그래서</b> 전체 평균은 71.8%에서 67.7%로 떨어졌습니다. 고치는 가장 쉬운 길은 <b>모델을 키우는 것</b>입니다(해설).</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture14-guest-julie-tokenization-multilinguality.pdf#page=69" target="_blank" rel="noopener">14강 슬라이드 p.69</a></p></figcaption></figure>

**다국어의 저주(curse of multilinguality)**입니다. 까닭은 단순합니다. 모델의 크기는 그대로인데 언어가 늘면 **한 언어의 몫이 줄어듭니다.** 방 하나에 사람을 계속 들이는 것과 같습니다. 처음에는 이야기 상대가 생겨 좋지만, 곧 좁아집니다(해설용 비유).

## 6. 자르는 순간 시작되는 불공정

### 6.1 같은 말, 다른 값

이제 앞의 표로 돌아갑시다. 같은 문장이 영어는 21토큰, 태국어는 36토큰이었습니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture14-guest-julie-tokenization-multilinguality.pdf#page=70">p.70</a> 이 차이는 모델을 가르치기 **전에**, 자르는 순간 생깁니다. 심하면 언어에 따라 **15배**까지 벌어집니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture14-guest-julie-tokenization-multilinguality.pdf#page=71">p.71</a>

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">같은 뜻의 글을 여러 언어로 옮겨 토큰 수를 세고, 글자 종류(문자)끼리 묶어 평균을 냈습니다. 막대 위 숫자는 그 문자를 쓰는 언어가 몇 개인지입니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture14-guest-julie-tokenization-multilinguality.pdf#page=71" target="_blank" rel="noopener"><img src="/assets/img/cs224n/14/slides/p071.jpg" width="1280" height="720" alt="글자 종류마다 필요한 토큰의 수" loading="lazy"><i style="left:55.4%;top:84%">1</i><i style="left:63.4%;top:64%">2</i><i style="left:71.4%;top:55%">3</i><i style="left:91.4%;top:40%">4</i></a><figcaption><p class="fx-o">같은 말을 하는 데 <b>여섯 배</b>까지 차이가 납니다.</p><p class="fx-q">맨 왼쪽 막대의 높이를 기억하고 오른쪽 끝까지 가세요.</p><ol class="fx-s"><li><b>라틴 문자</b> 영어를 비롯한 122개 언어입니다. 50토큰쯤으로 가장 적습니다.</li><li><b>한글</b> 60토큰쯤입니다.</li><li><b>타이 문자</b> 110토큰쯤입니다.</li><li><b>티베트 문자</b> 300토큰쯤입니다.</li></ol><dl class="fx-w"><div><dt>Average number of tokens</dt><dd>평균 토큰 수</dd></div><div><dt>Latin</dt><dd>라틴 문자</dd></div><div><dt>Hangul</dt><dd>한글</dd></div><div><dt>Tibetan</dt><dd>티베트 문자</dd></div></dl><p class="fx-g"><b>그래서</b> 토큰으로 값을 받으면 티베트어를 쓰는 사람은 같은 물음에 <b>여섯 배</b>를 냅니다. 한 번에 넣을 수 있는 글의 양도 6분의 1입니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture14-guest-julie-tokenization-multilinguality.pdf#page=71" target="_blank" rel="noopener">14강 슬라이드 p.71</a></p></figcaption></figure>

<figure class="pic">
<div class="cols three">
<div class="box c-hot"><span class="bt">더 비싸다</span>대부분의 회사가 토큰 수로 값을 받습니다</div>
<div class="box c-bad"><span class="bt">성적이 낮다</span>낱말이 잘게 부서지는 언어일수록 모델이 못합니다</div>
<div class="box c-mem"><span class="bt">더 가난한 지역이다</span>비싸게 내는 언어를 쓰는 곳은 이미 그 값이 부담스러운 곳인 때가 많습니다</div>
</div>
</figure>

한 낱말이 평균 몇 토막으로 잘리는지를 **서브워드 다산성(subword fertility)**이라 합니다. 이 수가 클수록 성적이 낮았습니다.

한국어도 여기 있습니다. 이 연구에서 한글은 라틴 문자보다 조금 많은 정도로 가운데보다 나은 편이었습니다. 요즘 토막 목록은 더 커져서 차이가 줄고 있지만, 영어가 가장 싸다는 점은 그대로입니다(해설).

### 6.2 글자로 돌아가기

자르는 것이 문제라면, **자르지 않으면** 어떨까요? 2절에서 접어 둔 글자와 바이트가 다시 나옵니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture14-guest-julie-tokenization-multilinguality.pdf#page=72">p.72</a>

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">CANINE은 구글이 만든 모델로, 토막 대신 <b>글자 하나하나</b>를 읽습니다. 같은 때의 다국어 모델 mBERT는 토막으로 읽습니다. 왼쪽 표는 여러 언어의 질문에 답 찾기, 오른쪽 표는 아프리카 언어 글에서 사람과 장소 이름 찾기입니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture14-guest-julie-tokenization-multilinguality.pdf#page=72" target="_blank" rel="noopener"><img src="/assets/img/cs224n/14/slides/p072.jpg" width="1280" height="720" alt="한 번도 본 적 없는 문자를 읽은 모델" loading="lazy"><i style="left:61.4%;top:28%">1</i><i style="left:74.4%;top:14%">2</i><i style="left:94.4%;top:15%">3</i><i style="left:58.4%;top:46%">4</i></a><figcaption><p class="fx-o">글자를 읽는 모델은 <b>처음 보는 문자</b>도 읽습니다. 토막을 읽는 모델은 0점이었습니다.</p><p class="fx-q">오른쪽 표에서 테두리를 두른 맨 윗줄을 보세요.</p><ol class="fx-s"><li><b>암하라어</b> 에티오피아의 말로, 고유한 문자를 씁니다.</li><li><b>mBERT</b> 0.0점입니다. 목록에 그 문자가 없어 모두 "모름"이 됐습니다.</li><li><b>CANINE + n-gram</b> 50.0점입니다.</li><li><b>질문에 답하기</b> 숫자가 더 적은(1억 2,700만~1억 6,700만 개) CANINE이 더 큰 mBERT보다 높습니다.</li></ol><dl class="fx-w"><div><dt>Input</dt><dd>읽는 단위</dd></div><div><dt>Subwords</dt><dd>토막</dd></div><div><dt>Chars</dt><dd>글자</dd></div><div><dt>Params</dt><dd>모델의 숫자 수</dd></div><div><dt>n-grams</dt><dd>이웃한 글자 묶음</dd></div></dl><p class="fx-g"><b>그래서</b> 하우사어 같은 다른 언어에서는 mBERT가 조금 더 높기도 합니다. <b>글자가 늘 낫다는 뜻은 아닙니다.</b> 빠지는 언어가 없다는 뜻입니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture14-guest-julie-tokenization-multilinguality.pdf#page=72" target="_blank" rel="noopener">14강 슬라이드 p.72</a></p></figcaption></figure>

남은 문제는 **길이**입니다. 바이트로 읽으면 몇 배 길어집니다. 그래서 요즘 연구는 모델 **안에서** 줄이는 길을 찾습니다.

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">MrT5는 바이트로 읽는 모델(ByT5)에 작은 장치를 붙였습니다. 바이트마다 "이것이 계속 필요한가"를 묻고, 필요 없으면 지웁니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture14-guest-julie-tokenization-multilinguality.pdf#page=73" target="_blank" rel="noopener"><img src="/assets/img/cs224n/14/slides/p073.jpg" width="1280" height="720" alt="필요 없는 바이트를 지우는 문" loading="lazy"><i style="left:32.4%;top:90%">1</i><i style="left:7.4%;top:77%">2</i><i style="left:32.4%;top:50%">3</i><i style="left:57.4%;top:38%">4</i><i style="left:91.4%;top:80%">5</i></a><figcaption><p class="fx-o">바이트로 읽되 <b>앞쪽 층에서 일찍 지워</b> 길이를 줄입니다.</p><p class="fx-q">왼쪽의 T, h, e를 아래에서 위로 따라간 뒤, 오른쪽 그래프를 보세요.</p><ol class="fx-s"><li><b>들어온 바이트</b> T, h, e 세 개입니다.</li><li><b>지우는 문</b> 바이트마다 점수를 매깁니다. h가 -28.6으로 아주 낮습니다.</li><li><b>그 위의 층들</b> h가 빠지고 두 칸만 남아 계산이 줄었습니다.</li><li><b>중국어</b> 38%쯤 지웠습니다.</li><li><b>태국어</b> 58%쯤 지웠습니다.</li></ol><dl class="fx-w"><div><dt>Delete Gate</dt><dd>지우는 문</dd></div><div><dt>Sequence Length Reduction</dt><dd>길이를 줄인 비율</dd></div><div><dt>Bits-per-byte</dt><dd>다음 바이트를 맞히기 어려운 정도(낮을수록 좋음)</dd></div></dl><p class="fx-g"><b>그래서</b> h를 지워도 T와 e의 칸에 이미 h의 정보가 <b>섞여 들어가</b> 있습니다. 얼마나 지울지는 언어마다 스스로 배웠습니다. 별(지운 모델)이 점(그대로인 모델)보다 살짝 위에 있으니, 맞히기는 <b>조금만</b> 나빠졌습니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture14-guest-julie-tokenization-multilinguality.pdf#page=73" target="_blank" rel="noopener">14강 슬라이드 p.73</a></p></figcaption></figure>

이 연구를 한 사람이 바로 이 강연을 한 줄리 칼리니입니다. 비슷한 생각이 여럿 나왔습니다. 모두 "바이트로 읽고, 모델 안에서 덩어리로 묶고, 덩어리로 생각한 뒤, 다시 바이트로 푼다"는 흐름입니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture14-guest-julie-tokenization-multilinguality.pdf#page=74">p.74</a>

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">바이트는 너무 많고 하나하나에는 뜻이 적습니다. 그래서 묶어서 생각하려는 구조가 여럿 나왔습니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture14-guest-julie-tokenization-multilinguality.pdf#page=74" target="_blank" rel="noopener"><img src="/assets/img/cs224n/14/slides/p074.jpg" width="1280" height="720" alt="바이트를 다루는 새 구조 셋" loading="lazy"><i style="left:15.4%;top:36%">1</i><i style="left:38.4%;top:41%">2</i><i style="left:71.4%;top:36%">3</i><i style="left:66.4%;top:67%">4</i></a><figcaption><p class="fx-o">셋 다 <b>바이트 → 덩어리 → 바이트</b>의 모래시계입니다.</p><p class="fx-q">그림마다 가운데의 큰 상자를 찾고, 그 앞뒤에 무엇이 붙었는지 보세요.</p><ol class="fx-s"><li><b>BLT의 가운데</b> 큰 모델은 덩어리만 다룹니다. 다음 바이트를 맞히기 어려운 곳에서 끊습니다.</li><li><b>계층형의 가운데</b> 낱말마다 한 덩어리로 묶습니다.</li><li><b>H-Net의 가운데</b> 어디서 끊을지를 모델이 함께 배웁니다.</li><li><b>묶는 층</b> 아래에서 바이트를 덩어리로 묶습니다. 위에서는 다시 풉니다.</li></ol><dl class="fx-w"><div><dt>Local Encoder</dt><dd>바이트를 묶는 작은 모델</dd></div><div><dt>Latent Transformer</dt><dd>덩어리로 생각하는 큰 모델</dd></div><div><dt>Backbone</dt><dd>몸통</dd></div><div><dt>Chunking/Dechunking</dt><dd>묶기/풀기</dd></div></dl><p class="fx-g"><b>그래서</b> 작은 모델이 바이트를 맡고 <b>큰 모델은 덩어리만</b> 맡으니 길이의 값을 덜 치릅니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture14-guest-julie-tokenization-multilinguality.pdf#page=74" target="_blank" rel="noopener">14강 슬라이드 p.74</a></p></figcaption></figure>

### 6.3 토막을 모델이 스스로 배운다면

바이트로 읽으면 글리치 토큰도 없고, 오타에 강하고, 글자가 보입니다. 그리고 어디서 끊을지를 **모델이 배우게** 할 수 있습니다. 이것을 **숨은 토큰화(latent tokenization)**라 합니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture14-guest-julie-tokenization-multilinguality.pdf#page=75">p.75</a>

처음의 물음으로 돌아왔습니다. 글자, 형태소, 낱말, 어구 가운데 무엇이 좋은 토막일까요? 어쩌면 답은 하나를 고르는 것이 아니라, **그때그때 알맞게 묶도록** 배우게 하는 것일지 모릅니다. 아직 결론은 나지 않았습니다. 지금 쓰는 큰 모델은 거의 모두 BPE입니다.

## 7. 마무리: 배운 내용과 용어 QnA

### 7.1 한눈에 다시 보기

<ul class="timeline">
  <li class="era"><span class="when">초기</span><span class="era-name">낱말로 자르기</span><span class="why">토막마다 뜻이 뚜렷함<br><b>막힌 곳:</b> 목록이 끝없이 크고 모르는 말이 UNK가 됨</span></li>
  <li class="era"><span class="when">2016</span><span class="era-name">BPE</span><span class="why">자주 붙는 짝을 묶어 모르는 말을 없앰<br><b>막힌 곳:</b> 띄어쓰기에 기댐, 글자를 못 봄</span></li>
  <li class="era"><span class="when">2018</span><span class="era-name">센텐스피스</span><span class="why">빈칸도 글자로 봄<br><b>막힌 곳:</b> 언어마다 토막 수가 다름</span></li>
  <li class="era"><span class="when">2020</span><span class="era-name">XLM-R</span><span class="why">100개 언어를 한 모델에<br><b>막힌 곳:</b> 다국어의 저주</span></li>
  <li class="era"><span class="when">2021~22</span><span class="era-name">CANINE, ByT5</span><span class="why">글자와 바이트로 읽음<br><b>막힌 곳:</b> 글이 너무 길어짐</span></li>
  <li class="era"><span class="when">2025</span><span class="era-name">MrT5, BLT, H-Net</span><span class="why">모델 안에서 줄이고 묶음<br><b>막힌 곳:</b> 아직 큰 모델의 표준은 아님</span></li>
</ul>

### 7.2 배운 내용 QnA

답을 먼저 떠올려 보고 펼쳐 보세요.

<details class="qa"><summary><span class="qn">Q1</span>토큰화는 왜 필요한가요?</summary><div class="qa-a"><p>모델은 숫자만 계산합니다. 글을 토막으로 나누고 번호를 붙여야 임베딩을 찾아올 수 있습니다.</p></div></details>
<details class="qa"><summary><span class="qn">Q2</span>BPE는 어떻게 목록을 만드나요?</summary><div class="qa-a"><p>글자에서 시작해 가장 자주 붙어 있는 두 토막을 하나로 묶고, 다시 세고, 또 묶습니다. 원하는 크기가 되면 멈춥니다.</p></div></details>
<details class="qa"><summary><span class="qn">Q3</span>모델은 왜 strawberry의 r을 못 세나요?</summary><div class="qa-a"><p>글자가 아니라 토막의 번호를 보기 때문입니다. 번호 안에 어떤 글자가 들었는지는 따로 외워야 합니다.</p></div></details>
<details class="qa"><summary><span class="qn">Q4</span>글리치 토큰은 왜 생기나요?</summary><div class="qa-a"><p>토막 목록을 만든 글과 모델을 가르친 글이 달라서입니다. 목록에는 있지만 배운 적 없는 번호가 생깁니다.</p></div></details>
<details class="qa"><summary><span class="qn">Q5</span>같은 뜻인데 왜 언어마다 값이 다른가요?</summary><div class="qa-a"><p>목록이 영어에 맞춰져 있어 다른 언어는 더 잘게 잘립니다. 값은 토큰 수로 매기니 더 비쌉니다.</p></div></details>
<details class="qa"><summary><span class="qn">Q6</span>언어를 많이 넣으면 왜 어느 순간 나빠지나요?</summary><div class="qa-a"><p>모델의 크기가 정해져 있어 한 언어의 몫이 줄기 때문입니다.</p></div></details>

### 7.3 용어 QnA

본문에서 누르면 열리던 설명을 모았습니다. 한 줄로 답해 본 뒤 펼쳐 보세요.

{% include concepts/token.html %}
{% include concepts/embedding.html %}
{% include concepts/bpe.html %}
{% include concepts/bytes.html %}
{% include concepts/glitch.html %}
{% include concepts/xling.html %}
{% include concepts/llm.html %}
{% include concepts/hallucination.html %}
{% include concepts/rag.html %}
{% include concepts/react.html %}
{% include concepts/cot.html %}

14강은 모델이 글을 **받아들이는 문**을 보았습니다. 15강은 문 안으로 들어갑니다. 모델의 속에서 무슨 일이 벌어지는지 사람이 알아낼 수 있을까요?

## 참고문헌

1. Julie Kallini (2026). *Tokenization and Multilinguality*, CS224N Lecture 14, Stanford University.
2. Sennrich et al. (2016). *Neural Machine Translation of Rare Words with Subword Units*. arXiv:1508.07909
3. Kudo & Richardson (2018). *SentencePiece*. arXiv:1808.06226 · Liu et al. (2025). *SuperBPE*. arXiv:2503.13423
4. Land & Bartolo (2024). *Fishing for Magikarp*. arXiv:2405.05417
5. Conneau et al. (2020). *Unsupervised Cross-lingual Representation Learning at Scale (XLM-R)*. arXiv:1911.02116
6. Ahia et al. (2023). *Do All Languages Cost the Same?* arXiv:2305.13707 · Petrov et al. (2023). arXiv:2305.15425
7. Clark et al. (2022). *CANINE*. arXiv:2103.06874 · Xue et al. (2022). *ByT5*. arXiv:2105.13626
8. Kallini et al. (2025). *MrT5: Dynamic Token Merging for Efficient Byte-level Language Models*. arXiv:2410.20771
9. Pagnoni et al. (2025). *Byte Latent Transformer*. arXiv:2412.09871 · Hwang et al. (2025). *H-Net*. arXiv:2507.07955
