---
title: "사전학습 — 인터넷을 통째로 읽히면 무슨 일이 생기나"
subtitle: "CS224N 7강 · 빈칸 채우기 하나로 배운 BERT, T5, GPT, 그리고 GPT-3"
date: 2026-11-30 00:07:00 +0900
last_modified_at: 2026-12-29
categories: [lectures, llm-training]
tags: [Pretraining, BPE, BERT, T5, GPT, In-context Learning, Scaling Laws, Chinchilla]
series: "Stanford CS224N 딥러닝 자연어 처리"
lecture_no: 7
lecture_date: "2026-01-27 (화)"
part: "3부 · LLM 만들기와 길들이기"
deck: true
summary: "내 문제의 자료는 적지만 인터넷에는 글이 넘칩니다. 먼저 인터넷으로 말을 배우게 하고 그다음 내 일에 맞추자는 생각이 모든 것을 바꿨습니다. 글을 어떻게 자르고, 어디를 가리고, 왜 크게 키웠는지 차례로 봅니다."
lesson: true
read_min: 28
---

<aside class="source-box"><p class="source-h">이 글은</p><p>Stanford CS224N 7강을 처음 배우는 사람의 눈높이로 다시 쓴 비공식 노트입니다. <a class="term" href="#c-llm">이렇게 표시된 용어</a>를 누르면 자세한 설명이 열리고, 닫으면 읽던 자리로 돌아옵니다. 옆에 붙인 쪽수를 누르면 원본 슬라이드가 열립니다.</p><table><tr><th>강의</th><td>Stanford <a href="https://web.stanford.edu/class/cs224n/" rel="noopener">CS224N: Natural Language Processing with Deep Learning</a> (2026 겨울) · 7강 Pretraining</td></tr><tr><th>원본</th><td><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture07-pretraining.pdf" rel="noopener">7강 슬라이드 PDF</a></td></tr><tr><th>영상</th><td><a href="https://youtu.be/DGfCRXuNA2w" rel="noopener">비슷한 내용의 공개 영상</a> · 2026 겨울 학기 영상은 수강생에게만 공개됩니다. 링크는 같은 주제를 다룬 2023 겨울 9강으로 상당 부분 겹칩니다.</td></tr></table></aside>

<div class="tldr" markdown="1">
먼저 결론만

- **사전학습(pretraining)**은 정답을 달지 않은 많은 글에서 "가린 곳 맞히기"를 시켜 말을 먼저 배우게 하는 일입니다. 그다음 내 일에 맞게 조금만 다듬습니다.
- 어디를 가리느냐에 따라 셋으로 갈립니다. 가운데를 가리면 **BERT**, 토막을 가리면 **T5**, 뒤를 가리면 **GPT**입니다.
- 크게 키우니 뜻밖의 일이 생겼습니다. GPT-3은 다듬지 않아도 **예시 몇 개만 보고** 새 일을 해냈습니다.
- 얼마나 키우면 얼마나 좋아질지 미리 짐작할 수 있습니다. 이것을 스케일링 법칙(scaling laws)이라고 합니다.
</div>

5강에서 트랜스포머(Transformer)를 조립했습니다. 하지만 갓 만든 트랜스포머는 속의 숫자가 모두 아무 값이라 아무것도 모릅니다. 이번 강의는 여기에 **무엇을, 어떻게 먼저 읽힐까** 하는 이야기입니다.

## 1. 무엇이 바뀌었나

### 1.1 두 번 뛴 그래프

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">글씨 알아보기, 말소리 받아 적기, 사진 알아보기, 글 읽고 답하기 같은 시험이 있습니다. 시험마다 사람의 점수를 0으로 놓고, 기계가 <b>얼마나 모자란지</b>를 해마다 그렸습니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture07-pretraining.pdf#page=3" target="_blank" rel="noopener"><img src="/assets/img/cs224n/07/slides/p003.jpg" width="1280" height="721" alt="여러 시험에서 기계가 사람을 따라잡은 때입니다" loading="lazy"><i style="left:35.4%;top:16%">1</i><i style="left:31.4%;top:33%">2</i><i style="left:61.4%;top:28%">3</i><i style="left:35.4%;top:62%">4</i></a><figcaption><p class="fx-o">예전 시험은 따라잡는 데 스무 해가 걸렸지만, <b>2018년 뒤의 언어 시험은 한두 해</b> 만에 따라잡았습니다.</p><p class="fx-q">위 그림의 가로는 해, 세로는 사람과의 차이입니다. 빨간 가로선에 닿으면 사람만큼 하는 것입니다.</p><ol class="fx-s"><li><b>빨간 선</b> 사람의 점수입니다.</li><li><b>완만한 선</b> 1998년 무렵 시작한 글씨와 말소리 시험입니다. 천천히 올라갑니다.</li><li><b>가파른 선</b> 글 읽고 답하기(SQuAD)와 언어 종합 시험(GLUE)입니다. 거의 곧추섭니다.</li><li><b>아래 그림</b> 가운데 표시에서 미리 배운 언어 모델이 나온 뒤 점수가 껑충 뜁니다.</li></ol><dl class="fx-w"><div><dt>Normalized Distance from Human</dt><dd>사람과의 차이</dd></div><div><dt>Gains from pretrained language models</dt><dd>미리 배운 언어 모델 덕에 오른 점수</dd></div></dl><p class="fx-g"><b>그래서</b> 선이 가팔라진 때가 바로 <b>사전학습이 퍼진 때</b>입니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture07-pretraining.pdf#page=3" target="_blank" rel="noopener">7강 슬라이드 p.3</a></p></figcaption></figure>

비결은 세 가지로 요약됩니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture07-pretraining.pdf#page=4">p.4</a>

<figure class="pic">
<div class="cols three">
<div class="box c-llm"><span class="bt">크고 다양한 글을 삼킬 것</span>책, 뉴스, 백과사전, 코드</div>
<div class="box c-plan"><span class="bt">정답표를 쓰지 말 것</span>사람이 정답을 달면 양을 늘릴 수 없습니다</div>
<div class="box c-tool"><span class="bt">계산을 따져 가며 키울 것</span>어디에 돈을 쓸지 미리 재 봅니다</div>
</div>
</figure>

### 1.2 그 전에, 글을 어떻게 자르나

모델에 글을 넣으려면 잘라야 합니다. 낱말 단위로 자르면 곧 문제가 생깁니다. **처음 보는 낱말**입니다. "맛있어어어엉"이나 오타, 새로 만든 말은 모두 "모름(UNK)" 하나로 뭉개집니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture07-pretraining.pdf#page=5">p.5</a>

글자 단위로 자르면 모르는 것은 없어지지만 토막이 너무 많아집니다. 그래서 **가운데 길**을 택했습니다. 자주 붙어 다니는 글자끼리 묶어 갑니다. <a class="term" href="#c-bpe">바이트 페어 인코딩(BPE)</a>입니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture07-pretraining.pdf#page=6">p.6</a>

<figure class="pic">
<div class="flow">
<div class="st"><b>1. 글자에서 시작</b>h, a, t, l, e, r, n …</div>
<div class="st c-llm"><b>2. 가장 자주 붙어 다니는 짝 찾기</b>"a"와 "t"</div>
<div class="st c-plan"><b>3. 한 토막으로 묶기</b>"at"</div>
<div class="st hot"><b>4. 되풀이</b>토막 수가 정한 개수가 될 때까지</div>
</div>
</figure>

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">자주 붙어 다니는 글자를 묶어 만든 토막 목록이 있습니다. 이제 낱말 다섯 개를 그 토막으로 나타내 봅니다. "##"은 "여기서 낱말이 끝나지 않았다"는 표시입니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture07-pretraining.pdf#page=7" target="_blank" rel="noopener"><img src="/assets/img/cs224n/07/slides/p007.jpg" width="1280" height="721" alt="낱말 다섯 개를 토막 낸 모습입니다" loading="lazy"><i style="left:15.4%;top:53%">1</i><i style="left:15.4%;top:67%">2</i><i style="left:15.4%;top:74%">3</i><i style="left:15.4%;top:81%">4</i><i style="left:60.4%;top:53%">5</i></a><figcaption><p class="fx-o">흔한 말은 통째로, <b>드문 말은 여러 토막</b>으로 나뉘어 "모름"이 사라집니다.</p><p class="fx-q">왼쪽 낱말, 가운데 토막, 오른쪽 숫자 목록의 개수를 짝지어 보세요.</p><ol class="fx-s"><li><b>흔한 낱말</b> hat(모자), learn(배우다)은 토막 하나입니다.</li><li><b>늘려 쓴 말</b> taaaaasty(맛있어어어)는 세 토막입니다.</li><li><b>오타</b> laern은 두 토막입니다.</li><li><b>새로 만든 말</b> Transformerify는 Transformer와 ify로 나뉩니다. 뜻을 짐작하기 좋습니다.</li><li><b>빨간 막대</b> 토막마다 숫자 목록이 하나씩 붙습니다.</li></ol><dl class="fx-w"><div><dt>subword</dt><dd>낱말보다 작은 토막</dd></div><div><dt>vocab mapping</dt><dd>토막 목록에서 찾기</dd></div><div><dt>misspellings</dt><dd>오타</dd></div><div><dt>novel items</dt><dd>새로 만든 말</dd></div></dl><p class="fx-g"><b>그래서</b> 아무리 이상한 말도 <b>최악에는 글자 하나씩</b> 나뉠 뿐, 모르는 말은 없습니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture07-pretraining.pdf#page=7" target="_blank" rel="noopener">7강 슬라이드 p.7</a></p></figcaption></figure>

이 토막이 LLM 이야기에 늘 나오는 <a class="term" href="#c-token">토큰</a>(token)입니다. 한국어에서 이 방식이 왜 불리한지는 14강에서 자세히 봅니다.

## 2. 낱말만 말고 모델 전체를 미리 가르치자

### 2.1 2017년까지: 낱말만 미리 배웠다

2강의 단어 벡터(word vector)도 미리 배운 것입니다. 하지만 약점이 있었습니다. 퍼스는 유명한 말을 하기 스무 해 전에 이미 이렇게 적었습니다. "**낱말의 온전한 뜻은 언제나 문맥에 달렸다.**" <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture07-pretraining.pdf#page=9">p.9</a> 영어 "I record the record(나는 그 기록을 녹음한다)"의 두 record는 뜻이 다른데, 단어 벡터는 하나뿐입니다.

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">2017년 무렵, 영화평이 좋은 말인지 맞히는 모델을 만든다고 합시다. 색이 다른 부분은 <b>미리 배운 것과 아닌 것</b>입니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture07-pretraining.pdf#page=10" target="_blank" rel="noopener"><img src="/assets/img/cs224n/07/slides/p010.jpg" width="1280" height="721" alt="미리 배운 것은 맨 아래 한 줄뿐이었습니다" loading="lazy"><i style="left:76.4%;top:71%">1</i><i style="left:76.4%;top:35%">2</i><i style="left:2.2%;top:51%">3</i></a><figcaption><p class="fx-o">맨 아래 단어 벡터만 미리 배웠고, <b>위의 큰 부분은 아무것도 모른 채</b> 시작했습니다.</p><p class="fx-q">오른쪽 그림을 아래에서 위로 보세요.</p><ol class="fx-s"><li><b>빨간 줄</b> 미리 배운 단어 벡터입니다. movie는 어느 문장에서나 같은 숫자입니다.</li><li><b>회색 층들</b> 문맥을 읽는 부분인데 아무 숫자나 들어 있습니다. 내 자료로 처음부터 배워야 합니다.</li><li><b>왼쪽 아래 글</b> 그래서 내 자료만으로 말의 <b>모든 것</b>을 가르쳐야 했습니다.</li></ol><dl class="fx-w"><div><dt>pretrained</dt><dd>미리 배운</dd></div><div><dt>downstream task</dt><dd>실제로 하려는 일</dd></div><div><dt>randomly initialized</dt><dd>아무 숫자로 시작한</dd></div></dl><p class="fx-g"><b>그래서</b> 영화평 만 개로 한국어를 처음부터 가르치는 것과 같습니다. <b>무리한 부탁</b>이었습니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture07-pretraining.pdf#page=10" target="_blank" rel="noopener">7강 슬라이드 p.10</a></p></figcaption></figure>

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">같은 영화평 모델입니다. 이번에는 시작하기 전에 많은 글로 가르쳐 두었습니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture07-pretraining.pdf#page=11" target="_blank" rel="noopener"><img src="/assets/img/cs224n/07/slides/p011.jpg" width="1280" height="721" alt="이제는 전체를 미리 가르칩니다" loading="lazy"><i style="left:59.4%;top:38%">1</i><i style="left:2.2%;top:36%">2</i><i style="left:2.2%;top:55%">3</i></a><figcaption><p class="fx-o">회색이 사라졌습니다. <b>전체가 이미 말을 아는 채로</b> 시작합니다.</p><p class="fx-q">색이 있는 부분이 어디까지인지 보세요.</p><ol class="fx-s"><li><b>빨간 전체</b> 낱말뿐 아니라 문장을 읽는 층까지 모두 미리 배웠습니다.</li><li><b>어떻게</b> 글의 일부를 가리고 되살리게 했습니다.</li><li><b>무엇을 얻나</b> 좋은 문장 표현, 좋은 출발점, 그리고 글을 지어낼 수 있는 확률입니다.</li></ol><dl class="fx-w"><div><dt>Pretrained jointly</dt><dd>모두 함께 미리 배움</dd></div><div><dt>reconstruct</dt><dd>되살리기</dd></div><div><dt>representations</dt><dd>숫자로 나타낸 것</dd></div><div><dt>parameter initializations</dt><dd>숫자의 출발점</dd></div></dl><p class="fx-g"><b>그래서</b> 이제 내 자료는 말을 가르치는 데가 아니라 <b>내 일을 알려 주는 데</b>만 쓰면 됩니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture07-pretraining.pdf#page=11" target="_blank" rel="noopener">7강 슬라이드 p.11</a></p></figcaption></figure>

### 2.2 무엇을 시켜서 가르치나: 가린 곳 맞히기

방법은 글의 일부를 **가리고 맞히게** 하는 것입니다. 4강에서 본 빈칸들이 다시 나옵니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture07-pretraining.pdf#page=12">p.12~17</a> 스탠퍼드가 어느 주에 있는지, 영화가 재미없었는지, 수열의 다음 수가 무엇인지. 빈칸 하나를 채우려면 지리도, 감정도, 셈도 알아야 합니다. 사람이 정답을 달지 않아도 글 자체가 문제집이 됩니다. 이런 방식을 <a class="term" href="#c-selfsup">자기지도 학습(self-supervised learning)</a>이라고 합니다.

### 2.3 두 단계로 배우기

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">같은 모델이 두 번 배웁니다. 1단계에서는 글을 읽고, 2단계에서는 영화평이 좋은지 나쁜지 맞힙니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture07-pretraining.pdf#page=19" target="_blank" rel="noopener"><img src="/assets/img/cs224n/07/slides/p019.jpg" width="1280" height="721" alt="넓게 배우고, 좁게 다듬습니다" loading="lazy"><i style="left:11.4%;top:51%">1</i><i style="left:57.4%;top:51%">2</i><i style="left:90.4%;top:46%">3</i></a><figcaption><p class="fx-o"><b>많은 글로 넓게</b> 배운 뒤, <b>적은 정답으로 좁게</b> 다듬습니다.</p><p class="fx-q">왼쪽이 먼저, 오른쪽이 나중입니다. 상자는 같은 모델입니다.</p><ol class="fx-s"><li><b>1단계 사전학습</b> "아이로가 맛있는 차를 끓이러 간다"를 읽으며 다음 말을 맞힙니다.</li><li><b>2단계 파인튜닝</b> 1단계의 숫자를 그대로 물려받아 시작합니다.</li><li><b>웃는 얼굴과 찡그린 얼굴</b> 이번 답은 낱말이 아니라 "좋다, 나쁘다"입니다.</li></ol><dl class="fx-w"><div><dt>Pretrain</dt><dd>미리 가르치기</dd></div><div><dt>Finetune</dt><dd>다듬기</dd></div><div><dt>labels</dt><dd>정답</dd></div><div><dt>adapt to the task</dt><dd>일에 맞추기</dd></div></dl><p class="fx-g"><b>그래서</b> 1단계는 비싸지만 <b>한 번만</b> 하면 됩니다. 2단계는 싸서 일마다 할 수 있습니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture07-pretraining.pdf#page=19" target="_blank" rel="noopener">7강 슬라이드 p.19</a></p></figcaption></figure>

먼저 넓게 배우는 것이 <a class="term" href="#c-pretrain">사전학습</a>, 내 일에 맞추는 것이 <a class="term" href="#c-finetune">파인튜닝(fine-tuning)</a>입니다. 의대생이 먼저 의학 전체를 배우고 나서 전공을 정하는 것과 비슷합니다(해설용 비유). 덕분에 내 자료가 적어도 됩니다.

### 2.4 그 많은 글은 어디서 왔나

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">모델을 가르치려고 모은 글 묶음 "더 파일(The Pile)"입니다. 네모의 넓이가 양이고, 색이 종류입니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture07-pretraining.pdf#page=20" target="_blank" rel="noopener"><img src="/assets/img/cs224n/07/slides/p020.jpg" width="1280" height="721" alt="The Pile이라는 글 모음을 크기대로 나눈 그림입니다" loading="lazy"><i style="left:3.4%;top:77%">1</i><i style="left:27.4%;top:62%">2</i><i style="left:49.4%;top:48%">3</i><i style="left:49.4%;top:79%">4</i><i style="left:69.4%;top:91%">5</i></a><figcaption><p class="fx-o">인터넷 글만이 아니라 <b>논문, 책, 코드, 대화</b>를 골고루 섞었습니다.</p><p class="fx-q">큰 네모부터 이름을 찾아보세요. 오른쪽 표는 다른 모델들이 읽은 것입니다.</p><ol class="fx-s"><li><b>파란 쪽</b> 논문과 특허, 판결문 같은 전문 글입니다. PubMed는 의학 논문입니다.</li><li><b>초록 쪽</b> 웹에서 긁은 글과 질문 답변 게시판입니다.</li><li><b>주황 쪽</b> 책입니다. PG-19는 저작권이 끝난 옛 책입니다.</li><li><b>회색 쪽</b> GitHub의 코드와 수학 문제 등입니다.</li><li><b>오른쪽 표</b> GPT-3.5부터는 "밝히지 않음"입니다.</li></ol><dl class="fx-w"><div><dt>Composition</dt><dd>무엇으로 이루어졌나</dd></div><div><dt>Academic, Internet, Prose, Dialogue</dt><dd>학술, 인터넷, 산문, 대화</dd></div><div><dt>Undisclosed</dt><dd>밝히지 않음</dd></div></dl><p class="fx-g"><b>그래서</b> 무엇을 읽혔느냐가 곧 <b>무엇을 아느냐</b>입니다. 그래서 회사들이 감춥니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture07-pretraining.pdf#page=20" target="_blank" rel="noopener">7강 슬라이드 p.20</a></p></figcaption></figure>

BERT는 책 모음과 영어 위키백과를 읽었습니다. GPT-3은 인터넷을 긁은 글, 위키백과, 책 묶음 둘을 읽었고, GPT-3.5부터는 **무엇을 읽혔는지 밝히지 않습니다.** <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture07-pretraining.pdf#page=20">p.20</a> 책 모음은 저자의 허락 없이 모은 전자책이라 논란이 큽니다. 저작물을 배우는 데 쓰는 것이 "공정 이용(fair use)"인지를 두고 지금도 다툽니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture07-pretraining.pdf#page=21">p.21~22</a>

## 3. 어디를 가리느냐에 따라 셋으로

5강의 세 가지 모양이 그대로 돌아옵니다.

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">5강에서 본 세 가지 모양입니다. 글을 읽을 때 <b>뒤쪽까지 볼 수 있는가</b>가 다릅니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture07-pretraining.pdf#page=24" target="_blank" rel="noopener"><img src="/assets/img/cs224n/07/slides/p024.jpg" width="1280" height="721" alt="볼 수 있는 방향이 다릅니다" loading="lazy"><i style="left:2.2%;top:30%">1</i><i style="left:2.2%;top:55%">2</i><i style="left:2.2%;top:80%">3</i></a><figcaption><p class="fx-o">모양에 따라 <b>가릴 수 있는 곳</b>이 달라지고, 그래서 잘하는 일도 다릅니다.</p><p class="fx-q">그림 속 선이 양쪽으로 뻗는지, 한쪽으로만 뻗는지 보세요.</p><ol class="fx-s"><li><b>인코더</b> 선이 양쪽으로 뻗습니다. 앞뒤를 다 봅니다. 읽고 이해하는 데 좋습니다.</li><li><b>인코더-디코더</b> 아래는 양쪽, 위는 한쪽입니다. 글을 받아 글을 냅니다.</li><li><b>디코더</b> 앞쪽으로만 봅니다. 글을 이어 쓰는 데 좋습니다.</li></ol><dl class="fx-w"><div><dt>bidirectional context</dt><dd>앞뒤 양쪽 문맥</dd></div><div><dt>condition on future</dt><dd>뒤의 말을 봄</dd></div><div><dt>Nice to generate from</dt><dd>글을 지어내기 좋음</dd></div></dl><p class="fx-g"><b>그래서</b> 이름표로 외우면 쉽습니다. <b>BERT는 인코더, T5는 둘 다, GPT는 디코더</b>입니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture07-pretraining.pdf#page=24" target="_blank" rel="noopener">7강 슬라이드 p.24</a></p></figcaption></figure>

### 3.1 가운데를 가린다: BERT

인코더(encoder)는 앞뒤를 다 보므로 "다음 말 맞히기"를 시킬 수 없습니다. 답이 보이니까요. 그래서 **글 가운데를 군데군데 가립니다.** <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture07-pretraining.pdf#page=26">p.26</a>

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">원래 문장은 "I went to the store(나는 가게에 갔다)"입니다. 토큰 가운데 15%를 골라 맞히게 합니다. 그런데 모두 가리지는 않습니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture07-pretraining.pdf#page=27" target="_blank" rel="noopener"><img src="/assets/img/cs224n/07/slides/p027.jpg" width="1280" height="721" alt="BERT가 푸는 빈칸 문제입니다" loading="lazy"><i style="left:67.4%;top:78%">1</i><i style="left:83.4%;top:94%">2</i><i style="left:93.4%;top:64%">3</i><i style="left:2.2%;top:43%">4</i></a><figcaption><p class="fx-o">가리고, <b>엉뚱한 말로 바꾸고</b>, 그대로 두기를 섞어 방심하지 못하게 합니다.</p><p class="fx-q">오른쪽 그림에서 아래가 넣은 글, 위가 맞혀야 할 답입니다.</p><ol class="fx-s"><li><b>바꾼 것</b> went 자리에 pizza를 넣었습니다. 그래도 went라고 맞혀야 합니다.</li><li><b>그대로 둔 것</b> to는 그대로인데 이것도 맞히게 합니다.</li><li><b>가린 것</b> store 자리를 [MASK]로 가렸습니다.</li><li><b>왼쪽 글: 비율</b> 고른 것 가운데 80%는 가리고, 10%는 바꾸고, 10%는 그대로 둡니다.</li></ol><dl class="fx-w"><div><dt>Masked LM</dt><dd>빈칸 채우기 언어 모델</dd></div><div><dt>Replaced</dt><dd>바꿔치기한</dd></div><div><dt>complacent</dt><dd>방심한</dd></div><div><dt>fine-tuning time</dt><dd>다듬을 때</dd></div></dl><p class="fx-g"><b>그래서</b> 실제로 쓸 때는 빈칸이 없습니다. 그래서 <b>안 가린 낱말도 의심하며</b> 읽도록 훈련했습니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture07-pretraining.pdf#page=27" target="_blank" rel="noopener">7강 슬라이드 p.27</a></p></figcaption></figure>

<a class="term" href="#c-bert">BERT</a>는 2018년에 나왔습니다. 큰 것이 숫자(파라미터(parameter)) 3억 4천만 개였고, 특별한 칩(TPU) 64개로 나흘을 배웠습니다. 다듬는 일은 보통 GPU 하나로도 됐습니다. **"한 번 미리 배우고, 여러 번 다듬는다."** <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture07-pretraining.pdf#page=29">p.29</a> 배운 모델을 공개했기 때문에 누구나 가져다 쓸 수 있었습니다.

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">언어 시험 여덟 가지를 모은 종합 시험입니다. 비슷한 질문 알아채기, 문법 맞히기, 영화평 읽기 같은 것입니다. 숫자는 모두 높을수록 좋습니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture07-pretraining.pdf#page=30" target="_blank" rel="noopener"><img src="/assets/img/cs224n/07/slides/p030.jpg" width="1280" height="721" alt="여덟 가지 시험의 성적표입니다" loading="lazy"><i style="left:10.4%;top:69%">1</i><i style="left:10.4%;top:77%">2</i><i style="left:10.4%;top:85%">3</i></a><figcaption><p class="fx-o">BERT 하나를 다듬어 <b>여덟 시험 모두에서</b> 앞선 방법을 눌렀습니다.</p><p class="fx-q">맨 오른쪽 "Average(평균)" 칸을 위에서 아래로 내려가며 보세요.</p><ol class="fx-s"><li><b>그 전의 최고</b> 시험마다 가장 잘하던 방법을 모은 것이 평균 74.0입니다.</li><li><b>첫 GPT</b> 75.1입니다.</li><li><b>큰 BERT</b> 82.1입니다.</li></ol><dl class="fx-w"><div><dt>Pre-OpenAI SOTA</dt><dd>그 전까지의 최고 기록</dd></div><div><dt>Average</dt><dd>평균</dd></div><div><dt>paraphrase</dt><dd>같은 뜻의 다른 문장</dd></div><div><dt>sentiment analysis</dt><dd>좋은 말인지 나쁜 말인지</dd></div><div><dt>inference</dt><dd>앞 문장에서 뒤 문장이 나오는지</dd></div></dl><p class="fx-g"><b>그래서</b> 시험마다 다른 기계를 만들던 시대가 끝났습니다. <b>하나를 배워 두고 돌려 쓰게</b> 됐습니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture07-pretraining.pdf#page=30" target="_blank" rel="noopener">7강 슬라이드 p.30</a></p></figcaption></figure>

뒤이어 나온 RoBERTa는 재미있는 교훈을 줬습니다. 구조는 그대로 두고 **더 오래, 더 많이 읽혔더니** 더 좋아졌습니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture07-pretraining.pdf#page=32">p.32~33</a> 앞으로 되풀이될 이야기입니다.

그런데 요즘 LLM은 왜 BERT 모양이 아닐까요?

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">"아이로가 맛있는 차를 ___ 간다" 비슷한 문장입니다. 한쪽은 빈칸 하나를 채우고, 다른 쪽은 처음부터 끝까지 이어 씁니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture07-pretraining.pdf#page=31" target="_blank" rel="noopener"><img src="/assets/img/cs224n/07/slides/p031.jpg" width="1280" height="721" alt="빈칸 채우기와 이어 쓰기의 차이입니다" loading="lazy"><i style="left:2.4%;top:43%">1</i><i style="left:47.4%;top:43%">2</i></a><figcaption><p class="fx-o">인코더는 <b>가운데 한 칸</b>을, 디코더는 <b>다음 한 칸을 계속</b> 맞힙니다.</p><p class="fx-q">왼쪽이 빈칸 채우기, 오른쪽이 이어 쓰기입니다. 두 그림의 위쪽, 곧 나오는 답의 개수를 견줘 보세요.</p><ol class="fx-s"><li><b>왼쪽: 미리 배운 인코더</b> 답이 하나입니다. make, brew, craft 가운데 어느 것도 됩니다. 뒤의 "맛있는 차"를 보고 맞혔습니다.</li><li><b>오른쪽: 미리 배운 디코더</b> 칸마다 다음 말이 나옵니다. 그대로 이어 붙이면 글이 됩니다.</li></ol><dl class="fx-w"><div><dt>autoregressive</dt><dd>앞의 것을 보고 하나씩 이어 가는</dd></div><div><dt>Limitations</dt><dd>한계</dd></div><div><dt>generation</dt><dd>글 지어내기</dd></div></dl><p class="fx-g"><b>그래서</b> 대화와 글쓰기가 중요해지면서 <b>디코더가 주인공</b>이 됐습니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture07-pretraining.pdf#page=31" target="_blank" rel="noopener">7강 슬라이드 p.31</a></p></figcaption></figure>

### 3.2 토막을 가린다: T5

인코더와 디코더(decoder)를 이은 모양에서는 **길고 짧은 토막을 통째로** 가리는 것이 가장 좋았습니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture07-pretraining.pdf#page=35">p.35~37</a>

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">원래 글은 "Thank you for inviting me to your party last week(지난주 파티에 초대해 줘서 고마워요)"입니다. 여기서 두 토막을 떼어 냈습니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture07-pretraining.pdf#page=36" target="_blank" rel="noopener"><img src="/assets/img/cs224n/07/slides/p036.jpg" width="1280" height="721" alt="초대장 문장에서 두 토막을 가렸습니다" loading="lazy"><i style="left:2.2%;top:50%">1</i><i style="left:39.4%;top:88%">2</i><i style="left:68.4%;top:28%">3</i></a><figcaption><p class="fx-o">토막을 빼고 <b>번호표를 붙인 글</b>을 읽고, 빠진 토막을 써내는 문제입니다.</p><p class="fx-q">가운데 원래 글, 오른쪽 아래 넣는 글, 오른쪽 위 답의 순서로 보세요.</p><ol class="fx-s"><li><b>원래 글</b> "for inviting"과 "last"에 줄이 그어져 있습니다.</li><li><b>넣는 글</b> 빠진 자리에 &lt;X&gt;와 &lt;Y&gt;라는 번호표만 있습니다.</li><li><b>써내는 답</b> "&lt;X&gt; for inviting &lt;Y&gt; last"처럼 번호표마다 빠진 말을 적습니다.</li></ol><dl class="fx-w"><div><dt>span corruption</dt><dd>토막 망가뜨리기</dd></div><div><dt>placeholders</dt><dd>자리표</dd></div><div><dt>Original text, Inputs, Targets</dt><dd>원래 글, 넣는 글, 써낼 답</dd></div></dl><p class="fx-g"><b>그래서</b> 답이 문장 전체가 아니라 <b>빠진 토막뿐</b>이라 짧고, 그만큼 빨리 배웁니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture07-pretraining.pdf#page=36" target="_blank" rel="noopener">7강 슬라이드 p.36</a></p></figcaption></figure>

T5에는 신기한 점이 있었습니다. 책을 펴 주지 않고 "프랭클린 루스벨트는 언제 태어났나?"라고 물어도 "1882"라고 답했습니다. 미리 읽은 것이 **모델 속 숫자에 스며든** 것입니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture07-pretraining.pdf#page=38">p.38</a>

<figure class="pic">
<p class="lab">자료 없이 상식 문제 맞히기 (TriviaQA, 맞힌 %)</p>
<div class="bars">
<div><span>2억 2천만 개</span><span class="tr"><span style="width:51.0%"></span></span><span class="v">30.6</span></div>
<div><span>7억 7천만 개</span><span class="tr"><span style="width:62.0%"></span></span><span class="v">37.2</span></div>
<div><span>30억 개</span><span class="tr"><span style="width:75.2%"></span></span><span class="v">45.1</span></div>
<div class="hot"><span>110억 개</span><span class="tr"><span style="width:87.5%"></span></span><span class="v">52.5</span></div>
</div>
<figcaption>같은 T5를 숫자(파라미터) 개수만 늘린 것입니다. 클수록 많이 기억합니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture07-pretraining.pdf#page=38">p.38</a></figcaption>
</figure>

### 3.3 뒤를 가린다: GPT

디코더는 앞만 보니, 하던 대로 <a class="term" href="#c-langmodel">다음 말 맞히기</a>를 시키면 됩니다. 2018년 OpenAI의 GPT가 이 길을 갔습니다. 숫자 1억 1,700만 개, 책 7천여 권을 읽었습니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture07-pretraining.pdf#page=42">p.42</a>

다듬는 요령도 단순합니다. 문장 둘의 관계를 묻는 시험이라면, 문장 사이에 구분 표시를 넣어 **한 줄의 글**로 만들고 마지막 자리에서 답을 읽습니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture07-pretraining.pdf#page=43">p.43</a>

<figure class="pic">
<div class="trace">
<div class="c-llm"><i>넣는 글</i><span>[시작] 남자가 문간에 있다 [구분] 사람이 문 가까이 있다 [답 읽기]</span></div>
<div class="c-tool"><i>답</i><span>앞 문장이 맞으면 뒤 문장도 맞다 (entailment)</span></div>
</div>
</figure>

2019년의 GPT-2(15억 개)는 제법 그럴듯한 글을 지어냈습니다. "안데스산맥에서 영어를 하는 유니콘 떼가 발견됐다"는 첫머리를 주자 연구자 이름과 인용까지 만들어 기사를 이어 썼습니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture07-pretraining.pdf#page=45">p.45</a> 오늘날 **가장 큰 모델은 모두 디코더**입니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture07-pretraining.pdf#page=39">p.39</a>

## 4. GPT-3: 다듬지 않아도 된다

### 4.1 예시만 보여 줬을 뿐인데

2020년의 GPT-3은 1,750억 개입니다. 가장 큰 T5보다 열여섯 배쯤 큽니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture07-pretraining.pdf#page=46">p.46</a> 여기서 뜻밖의 일이 벌어집니다.

<figure class="pic">
<div class="trace">
<div class="c-llm"><i>넣은 글</i><span>thanks -> merci, hello -> bonjour, mint -> menthe, otter -></span></div>
<div class="c-tool"><i>이어 쓴 글</i><span>loutre (수달)</span></div>
</div>
<figcaption>영어를 프랑스어로 옮기라고 시킨 적이 없습니다. 예시의 <b>모양을 보고</b> 알아챘습니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture07-pretraining.pdf#page=47">p.47</a></figcaption>
</figure>

속의 숫자는 하나도 고치지 않았습니다. 읽는 동안 배운 셈입니다. 이것을 <a class="term" href="#c-icl">맥락 내 학습</a>(in-context learning)이라고 합니다.

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">인터넷 글에는 비슷한 것이 줄줄이 이어지는 곳이 많습니다. 덧셈 문제지, 틀린 글자 고친 목록, 영어와 프랑스어 단어장 같은 것입니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture07-pretraining.pdf#page=48" target="_blank" rel="noopener"><img src="/assets/img/cs224n/07/slides/p048.jpg" width="1280" height="721" alt="왜 이런 일이 생기는지 보여 주는 그림입니다" loading="lazy"><i style="left:7.4%;top:32%">1</i><i style="left:10.4%;top:43%">2</i><i style="left:40.4%;top:43%">3</i><i style="left:70.4%;top:43%">4</i></a><figcaption><p class="fx-o">이런 글을 이어 쓰다 보니, <b>앞의 예시에서 규칙을 알아채는 법</b>까지 배웠습니다.</p><p class="fx-q">가로 화살표는 긴 시간, 세로 화살표는 글 하나를 읽는 짧은 시간입니다.</p><ol class="fx-s"><li><b>가로 화살표</b> 몇 달 동안 숫자를 고치며 배웁니다. 이것이 사전학습입니다.</li><li><b>첫 글</b> 5+8=13처럼 덧셈이 이어집니다. 읽다 보면 다음 답을 맞힐 수 있습니다.</li><li><b>둘째 글</b> gaot를 goat로 고치듯 틀린 철자를 바로잡습니다.</li><li><b>셋째 글</b> thanks를 merci로 옮깁니다.</li></ol><dl class="fx-w"><div><dt>Learning via SGD</dt><dd>숫자를 고치며 배우기</dd></div><div><dt>In-context learning</dt><dd>읽는 동안 배우기</dd></div><div><dt>unsupervised pre-training</dt><dd>정답 없는 사전학습</dd></div><div><dt>sequence</dt><dd>글 하나</dd></div></dl><p class="fx-g"><b>그래서</b> 프롬프트에 예시 몇 개를 적으면, 모델은 <b>이런 글 가운데 하나</b>를 만났다고 여기고 이어 씁니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture07-pretraining.pdf#page=48" target="_blank" rel="noopener">7강 슬라이드 p.48</a></p></figcaption></figure>

### 4.2 키우면 얼마나 좋아지나

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">들인 계산, 읽은 글, 모델 크기를 하나씩 늘리며 얼마나 틀리는지(손실) 쟀습니다. 손실은 낮을수록 좋습니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture07-pretraining.pdf#page=49" target="_blank" rel="noopener"><img src="/assets/img/cs224n/07/slides/p049.jpg" width="1280" height="721" alt="자를 대고 그은 듯한 세 직선입니다" loading="lazy"><i style="left:13.4%;top:58%">1</i><i style="left:39.4%;top:58%">2</i><i style="left:63.4%;top:58%">3</i></a><figcaption><p class="fx-o">셋 가운데 무엇을 늘려도 <b>곧은 선을 따라</b> 좋아집니다.</p><p class="fx-q">세로는 모두 손실이고, 가로는 왼쪽부터 들인 계산, 읽은 글, 모델 크기입니다. 눈금 하나가 <b>몇 배씩</b> 커집니다. 선이 오른쪽 아래로 곧게 내려가는지 보세요.</p><ol class="fx-s"><li><b>계산</b> 옅은 선은 크기가 다른 모델들입니다. 저마다 멈추는 곳이 있지만, 맨 아래를 이으면 직선입니다.</li><li><b>읽은 글</b> 글을 열 배 늘리면 늘 비슷한 만큼 좋아집니다.</li><li><b>모델 크기</b> 역시 직선입니다.</li></ol><dl class="fx-w"><div><dt>Test Loss</dt><dd>새 글에서 틀린 정도</dd></div><div><dt>Compute</dt><dd>들인 계산</dd></div><div><dt>Dataset Size</dt><dd>읽은 글의 양</dd></div><div><dt>Parameters</dt><dd>모델 속 숫자의 개수</dd></div></dl><p class="fx-g"><b>그래서</b> 직선이라는 것은 <b>앞으로도 이어질 것이라고 짐작</b>할 수 있다는 뜻입니다. 회사들이 큰돈을 걸 수 있었던 까닭입니다. 다만 눈금이 배수라, 같은 만큼 더 좋아지려면 열 배씩 더 써야 합니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture07-pretraining.pdf#page=49" target="_blank" rel="noopener">7강 슬라이드 p.49</a></p></figcaption></figure>

이 규칙을 <a class="term" href="#c-scaling">스케일링 법칙</a>이라고 합니다. 작은 모델 몇 개로 직선을 그어 보면 **수백억 원짜리 큰 모델의 결과를 미리 짐작**할 수 있습니다. 층을 몇 개로 할지, 트랜스포머와 LSTM 가운데 무엇이 나은지도 작은 실험으로 정합니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture07-pretraining.pdf#page=50">p.50~51</a>

### 4.3 크기와 글, 어디에 돈을 쓸까

가르치는 비용은 대략 **모델 크기 × 읽힌 글의 양**입니다. 같은 돈이면 큰 모델에게 조금 읽힐 수도, 작은 모델에게 많이 읽힐 수도 있습니다.

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">두 숫자를 견줍니다. 모델 크기와 읽은 글의 양입니다. 비용은 대략 둘을 곱한 값입니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture07-pretraining.pdf#page=52" target="_blank" rel="noopener"><img src="/assets/img/cs224n/07/slides/p052.jpg" width="1280" height="721" alt="2022년의 큰 모델들입니다" loading="lazy"><i style="left:12.4%;top:59%">1</i><i style="left:12.4%;top:73%">2</i><i style="left:12.4%;top:80%">3</i></a><figcaption><p class="fx-o">가장 작은 친칠라가 <b>글을 네 배 넘게</b> 읽고 나머지를 이겼습니다.</p><p class="fx-q">맨 아랫줄을 위의 줄들과 견줘 보세요. 단위는 십억(Billion)과 조(Trillion)입니다.</p><ol class="fx-s"><li><b>GPT-3</b> 1,750억 개가 3,000억 토큰을 읽었습니다.</li><li><b>가장 큰 모델</b> 5,300억 개가 2,700억 토큰을 읽었습니다.</li><li><b>친칠라</b> 700억 개가 <b>1조 4천억</b> 토큰을 읽었습니다.</li></ol><dl class="fx-w"><div><dt>Size (# Parameters)</dt><dd>숫자의 개수</dd></div><div><dt>Training Tokens</dt><dd>배우며 읽은 토큰</dd></div><div><dt>tradeoff</dt><dd>하나를 얻으려면 하나를 덜 갖는 관계</dd></div></dl><p class="fx-g"><b>그래서</b> 머리만 크고 책을 안 읽은 학생보다, <b>책을 많이 읽은 학생</b>이 나았습니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture07-pretraining.pdf#page=52" target="_blank" rel="noopener">7강 슬라이드 p.52</a></p></figcaption></figure>

답은 뜻밖이었습니다. 모두들 **모델은 너무 크고 글은 너무 적었습니다.** 700억 개짜리 친칠라(Chinchilla)가 글을 네 배 넘게 읽고, 두 배에서 일곱 배 큰 모델들을 이겼습니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture07-pretraining.pdf#page=52">p.52</a>

## 5. 그래서 무엇을 배웠나

빈칸 채우기로 지리, 문법, 감정, 간단한 추론(reasoning)까지 익혔습니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture07-pretraining.pdf#page=54">p.54</a> 하지만 배우지 말았으면 하는 것도 배웠습니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture07-pretraining.pdf#page=54">p.54~56</a>

<figure class="pic">
<div class="cols three">
<div class="box c-bad"><span class="bt">편견</span>글에 있는 인종 차별과 성차별을 배우고, 때로는 <b>더 키웁니다</b></div>
<div class="box c-env"><span class="bt">저작물</span>노래 가사나 기사를 통째로 외워 내놓아 소송이 이어집니다</div>
<div class="box c-plan"><span class="bt">개인 정보</span>웹에 흩어진 이름, 주소, 전자우편을 되뱉게 만들 수 있었습니다</div>
</div>
</figure>

> **핵심:** 정답을 달지 않은 많은 글에서 **가린 곳을 맞히게** 하는 것만으로, 거의 모든 언어 일의 바탕이 만들어졌습니다. 그리고 크게 키우자 바탕을 다듬을 필요조차 줄었습니다.

## 6. 마무리: 배운 내용과 용어 QnA

### 6.1 한눈에 다시 보기

<ul class="timeline">
  <li class="era"><span class="when">2013</span><span class="era-name">단어 벡터</span><span class="why">낱말만 미리 배움<br><b>막힌 곳:</b> 문맥에 따른 뜻을 모름</span></li>
  <li class="era"><span class="when">2018</span><span class="era-name">BERT, GPT</span><span class="why">모델 전체를 미리 배움<br><b>막힌 곳:</b> 일마다 다듬어야 함</span></li>
  <li class="era"><span class="when">2019</span><span class="era-name">T5, GPT-2</span><span class="why">모든 일을 "글 받아 글 내기"로<br><b>막힌 곳:</b> 여전히 다듬기에 기댐</span></li>
  <li class="era"><span class="when">2020</span><span class="era-name">GPT-3</span><span class="why">예시 몇 개로 새 일을 함<br><b>막힌 곳:</b> 시킨 말을 잘 따르지는 않음</span></li>
  <li class="era"><span class="when">2022</span><span class="era-name">친칠라</span><span class="why">크기보다 글을 더<br><b>막힌 곳:</b> 읽을 글이 모자라기 시작함</span></li>
</ul>

### 6.2 배운 내용 QnA

답을 먼저 떠올려 보고 펼쳐 보세요.

<details class="qa"><summary><span class="qn">Q1</span>사전학습에 정답표가 필요 없는 까닭은요?</summary><div class="qa-a"><p>글의 일부를 가리면 가린 말이 곧 정답이기 때문입니다. 그래서 인터넷의 글을 그대로 교재로 쓸 수 있습니다.</p></div></details>
<details class="qa"><summary><span class="qn">Q2</span>BERT는 왜 글쓰기에 맞지 않나요?</summary><div class="qa-a"><p>앞뒤를 모두 보며 가운데 빈칸을 채우도록 배웠습니다. 앞만 보고 하나씩 이어 쓰는 일은 해 본 적이 없습니다.</p></div></details>
<details class="qa"><summary><span class="qn">Q3</span>맥락 내 학습과 파인튜닝의 차이는요?</summary><div class="qa-a"><p>파인튜닝은 모델 속 숫자를 고칩니다. 맥락 내 학습은 숫자를 그대로 두고, 프롬프트에 넣은 예시만 보고 그 자리에서 해냅니다.</p></div></details>
<details class="qa"><summary><span class="qn">Q4</span>친칠라가 알려 준 것은 무엇인가요?</summary><div class="qa-a"><p>같은 비용이면 모델을 무작정 키우기보다 글을 더 많이 읽히는 편이 나을 수 있다는 것입니다.</p></div></details>

### 6.3 용어 QnA

본문에서 누르면 열리던 설명을 모았습니다. 한 줄로 답해 본 뒤 펼쳐 보세요.

{% include concepts/pretrain.html %}
{% include concepts/selfsup.html %}
{% include concepts/bpe.html %}
{% include concepts/token.html %}
{% include concepts/bert.html %}
{% include concepts/icl.html %}
{% include concepts/scaling.html %}
{% include concepts/finetune.html %}
{% include concepts/langmodel.html %}
{% include concepts/llm.html %}
{% include concepts/embedding.html %}
{% include concepts/rerank.html %}
{% include concepts/rag.html %}
{% include concepts/ngram.html %}
{% include concepts/rnn.html %}
{% include concepts/transformer.html %}
{% include concepts/hallucination.html %}
{% include concepts/vanishgrad.html %}
{% include concepts/lstm.html %}
{% include concepts/attention.html %}
{% include concepts/kvcache.html %}
{% include concepts/linattn.html %}
{% include concepts/react.html %}
{% include concepts/backprop.html %}
{% include concepts/activation.html %}
{% include concepts/residual.html %}
{% include concepts/cot.html %}

GPT-3은 이어 쓰기의 달인이지만 **시키는 일을 하지는 않습니다.** "6살에게 달 착륙을 설명해 줘"라고 하면 비슷한 질문을 더 늘어놓기도 했습니다. 8강에서는 이 모델을 말을 듣는 비서로 바꿉니다.

## 참고문헌

1. Diyi Yang (2026). *Pretraining*, CS224N Lecture 7, Stanford University.
2. Devlin et al. (2018). *BERT*. arXiv:1810.04805
3. Raffel et al. (2019). *Exploring the Limits of Transfer Learning with T5*. arXiv:1910.10683
4. Brown et al. (2020). *Language Models are Few-Shot Learners*. arXiv:2005.14165
5. Kaplan et al. (2020). *Scaling Laws for Neural Language Models*. arXiv:2001.08361
6. Hoffmann et al. (2022). *Training Compute-Optimal Large Language Models (Chinchilla)*. arXiv:2203.15556
