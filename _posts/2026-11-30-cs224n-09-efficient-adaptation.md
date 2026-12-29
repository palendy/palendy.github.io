---
title: "가볍게 다듬기 — 프롬프트와 LoRA"
subtitle: "CS224N 9강 · 말로 시키기, 조금만 고치기, 그리고 네 가지 고치는 법"
date: 2026-11-30 00:09:00 +0900
last_modified_at: 2026-12-29
categories: [lectures, llm-training]
tags: [Prompting, Chain-of-Thought, PEFT, LoRA, QLoRA, Prompt Tuning, Adapters, Lottery Ticket]
series: "Stanford CS224N 딥러닝 자연어 처리"
lecture_no: 9
lecture_date: "2026-02-03 (화)"
part: "3부 · LLM 만들기와 길들이기"
deck: true
summary: "숫자 1,750억 개짜리 모델을 일마다 통째로 다시 가르칠 수는 없습니다. 예시만 보여 주고 시키는 법에서, 전체의 0.01%도 안 되는 숫자만 고쳐 같은 성적을 내는 LoRA까지 따라갑니다."
lesson: true
read_min: 26
---

<aside class="source-box"><p class="source-h">이 글은</p><p>Stanford CS224N 9강을 처음 배우는 사람의 눈높이로 다시 쓴 비공식 노트입니다. <a class="term" href="#c-llm">이렇게 표시된 용어</a>를 누르면 자세한 설명이 열리고, 닫으면 읽던 자리로 돌아옵니다. 옆에 붙인 쪽수를 누르면 원본 슬라이드가 열립니다.</p><table><tr><th>강의</th><td>Stanford <a href="https://web.stanford.edu/class/cs224n/" rel="noopener">CS224N: Natural Language Processing with Deep Learning</a> (2026 겨울) · 9강 Efficient Adaptation</td></tr><tr><th>원본</th><td><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture09-peft.pdf" rel="noopener">9강 슬라이드 PDF</a></td></tr><tr><th>영상</th><td><a href="https://youtu.be/UVX7SYGCKkA" rel="noopener">비슷한 내용의 공개 영상</a> · 2026 겨울 학기 영상은 수강생에게만 공개됩니다. 링크는 2024 봄 12강 Efficient Training(Shikhar Murty)으로, LoRA는 나오지만 다루는 범위가 조금 다릅니다.</td></tr></table></aside>

<div class="tldr" markdown="1">
먼저 결론만

- 모델에게 새 일을 시키는 가장 가벼운 길은 **프롬프트(prompt)**, 곧 말로 시키는 것입니다. 모델의 숫자는 하나도 바뀌지 않습니다.
- 말로 안 되면 고쳐야 합니다. 그런데 **전부 고칠 필요는 없습니다.** 이것이 PEFT(parameter-efficient fine-tuning)입니다.
- 고치는 자리에 따라 셋으로 나뉩니다. **모델 속 숫자, 들어가는 글, 층 사이에 끼운 부품**입니다.
- 가장 널리 쓰이는 것은 **LoRA**입니다. GPT-3에서 전체의 0.003%만 배우고도 통째로 고친 것과 비슷한 성적을 냈습니다.
</div>

8강에서 DPO까지 보았습니다. 이 강의의 앞부분은 그 내용을 이어받아 마무리합니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture09-peft.pdf#page=3">p.3~12</a> RLHF는 지시 튜닝(instruction tuning)보다 멀리 가지만 사람의 손이 많이 든다는 것, 그래서 AI의 의견이나 모델이 스스로 쓴 답을 쓰는 길을 찾고 있다는 것입니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture09-peft.pdf#page=12">p.12</a> 여기서는 그다음, **어떻게 싸게 다듬을까**로 넘어갑니다.

## 1. 말로 시키기: 프롬프트

### 1.1 GPT-2: 예시 없이도 된다

2018년의 GPT는 일마다 다듬어 썼습니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture09-peft.pdf#page=13">p.13</a> 2019년의 GPT-2는 크기를 열 배 넘게, 읽은 글도 열 배로 늘렸습니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture09-peft.pdf#page=14">p.14</a> 그러자 다듬지 않았는데도 시키면 하는 일이 생겼습니다. 이어 쓸 자리를 잘 만들어 주기만 하면 됩니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture09-peft.pdf#page=15">p.15</a>

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">인터넷에는 긴 글 끝에 "TL;DR:"라고 쓰고 한 줄로 줄여 주는 버릇이 있습니다. "너무 길어서 안 읽었다(Too Long, Didn't Read)"의 줄임말입니다. GPT-2에게 기사를 주고 끝에 이 글자를 붙였습니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture09-peft.pdf#page=16" target="_blank" rel="noopener"><img src="/assets/img/cs224n/09/slides/p016.jpg" width="1280" height="721" alt="기사 끝에 다섯 글자만 붙였습니다" loading="lazy"><i style="left:2.4%;top:45%">1</i><i style="left:79.4%;top:63%">2</i><i style="left:79.4%;top:74%">3</i><i style="left:79.4%;top:79%">4</i><i style="left:79.4%;top:85%">5</i></a><figcaption><p class="fx-o">요약을 가르친 적이 없는데 <b>요약을 시작했습니다.</b> 다만 성적은 아직 낮습니다.</p><p class="fx-q">왼쪽이 넣은 글, 오른쪽이 요약 점수표입니다. 점수는 사람의 요약과 낱말이 얼마나 겹치는지이고 높을수록 좋습니다.</p><ol class="fx-s"><li><b>넣은 글</b> 샌프란시스코 지진 기사입니다. 맨 끝에 TL;DR:이 있습니다.</li><li><b>2018년 최고</b> 41.22점입니다.</li><li><b>따로 가르친 모델</b> 기사 28만 7천 건으로 배워 31.33점입니다.</li><li><b>GPT-2</b> 가르치지 않았는데 29.34점입니다.</li><li><b>아무 문장이나 셋</b> 기사에서 아무렇게나 골라도 28.78점입니다.</li></ol><dl class="fx-w"><div><dt>ROUGE</dt><dd>요약이 얼마나 겹치는지 재는 점수</dd></div><div><dt>SoTA</dt><dd>그때의 최고</dd></div><div><dt>Supervised</dt><dd>정답을 보고 배운</dd></div><div><dt>Prompting</dt><dd>말로 시키기</dd></div></dl><p class="fx-g"><b>그래서</b> 점수만 보면 아무렇게나 고른 것과 비슷합니다. 놀라운 점은 <b>부탁하는 말만으로 일을 바꿀 수 있다</b>는 것이었습니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture09-peft.pdf#page=16" target="_blank" rel="noopener">9강 슬라이드 p.16</a></p></figcaption></figure>

예시를 하나도 주지 않고 시키는 이런 방식을 **제로샷(zero-shot)**이라고 합니다.

### 1.2 GPT-3: 예시를 보여 주면 더 잘한다

2020년의 GPT-3은 다시 백 배로 커졌습니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture09-peft.pdf#page=17">p.17</a> 이번에는 부탁 앞에 **예시 몇 개**를 함께 적어 봤습니다. 배우는 단계가 아니라 그냥 글로 보여 준 것입니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture09-peft.pdf#page=18">p.18</a>

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">영어를 프랑스어로 옮기라고 하면서 예시를 몇 개 적어 줍니다. 이렇게 예시의 개수를 0개에서 32개까지 늘려 가며, 여러 언어 문제를 모은 시험(SuperGLUE)의 점수를 쟀습니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture09-peft.pdf#page=21" target="_blank" rel="noopener"><img src="/assets/img/cs224n/09/slides/p021.jpg" width="1280" height="721" alt="예시를 늘려 가며 점수를 쟀습니다" loading="lazy"><i style="left:3.4%;top:24%">1</i><i style="left:3.4%;top:32%">2</i><i style="left:3.4%;top:57%">3</i><i style="left:50.4%;top:61%">4</i><i style="left:55.4%;top:50%">5</i><i style="left:70.4%;top:20%">6</i></a><figcaption><p class="fx-o">예시 <b>하나만 보여 줘도</b> 점수가 껑충 뜁니다.</p><p class="fx-q">왼쪽 글을 먼저 읽고, 오른쪽 주황 선을 왼쪽 끝부터 따라가세요.</p><ol class="fx-s"><li><b>부탁</b> "영어를 프랑스어로 옮겨라."</li><li><b>예시 셋</b> 해달, 박하, 기린 인형의 뜻입니다.</li><li><b>물음</b> cheese 뒤를 비워 두면 모델이 채웁니다.</li><li><b>예시 0개</b> 60점이 안 됩니다.</li><li><b>예시 1개부터</b> 70점 가까이 갑니다. 그 뒤는 천천히 오릅니다.</li><li><b>위쪽 점선</b> 사람과, 따로 다듬은 최고 모델입니다. 아직 멀었습니다.</li></ol><dl class="fx-w"><div><dt>Few-shot</dt><dd>예시 몇 개</dd></div><div><dt>In-Context Learning</dt><dd>글 속의 예시로 배우기</dd></div><div><dt>Number of Examples in Context</dt><dd>보여 준 예시의 수</dd></div><div><dt>Fine-tuned BERT</dt><dd>다듬은 BERT</dd></div><div><dt>Random Guessing</dt><dd>찍기</dd></div></dl><p class="fx-g"><b>그래서</b> 모델의 숫자를 하나도 고치지 않고, 따로 다듬은 BERT와 비슷해졌습니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture09-peft.pdf#page=21" target="_blank" rel="noopener">9강 슬라이드 p.21</a></p></figcaption></figure>

이것이 <a class="term" href="#c-icl">인컨텍스트 러닝(in-context learning)</a>입니다. 예시를 몇 개 보여 주면 **퓨샷(few-shot)**, 하나면 원샷(one-shot)이라고 합니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture09-peft.pdf#page=19">p.19~21</a> 이 능력은 작은 모델에서는 거의 보이지 않다가, 모델이 커지면서 뚜렷해졌습니다.

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">뒤섞인 글자를 바른 단어로 되돌리는 문제입니다. 예를 들어 "pleap"을 "apple"로, "a.p!p/l!e"를 "apple"로 고칩니다. 예시를 100개 보여 주고, 모델의 크기를 바꿔 가며 쟀습니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture09-peft.pdf#page=22" target="_blank" rel="noopener"><img src="/assets/img/cs224n/09/slides/p022.jpg" width="1280" height="721" alt="글자가 뒤섞인 단어를 풀게 했습니다" loading="lazy"><i style="left:2.4%;top:26%">1</i><i style="left:29.4%;top:82%">2</i><i style="left:67.4%;top:58%">3</i><i style="left:88.4%;top:22%">4</i><i style="left:78.4%;top:79%">5</i></a><figcaption><p class="fx-o">작은 모델은 예시를 100개 봐도 못 하고, <b>커지면 하게 됩니다.</b></p><p class="fx-q">가로가 모델의 크기입니다. 왼쪽 끝과 오른쪽 끝의 높이를 견주세요.</p><ol class="fx-s"><li><b>문제의 예</b> 글자를 돌려 놓은 것, 기호를 끼운 것, 거꾸로 쓴 것입니다.</li><li><b>1억 개짜리</b> 거의 0점입니다.</li><li><b>130억 개짜리</b> 몇 가지가 25점을 넘습니다.</li><li><b>1,750억 개짜리</b> 기호를 끼운 문제는 60점이 넘습니다.</li><li><b>바닥의 보라색</b> 거꾸로 쓴 단어는 가장 큰 모델도 못 합니다.</li></ol><dl class="fx-w"><div><dt>Accuracy</dt><dd>맞힌 비율</dd></div><div><dt>Parameters in LM</dt><dd>모델 속 숫자의 개수</dd></div><div><dt>cycle letters</dt><dd>글자 돌리기</dd></div><div><dt>random insertion</dt><dd>기호 끼우기</dd></div><div><dt>reversed words</dt><dd>거꾸로 쓰기</dd></div></dl><p class="fx-g"><b>그래서</b> 거꾸로 쓰기가 어려운 까닭은 14강에서 풀립니다. 모델은 <b>글자가 아니라 토막</b>을 보기 때문입니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture09-peft.pdf#page=22" target="_blank" rel="noopener">9강 슬라이드 p.22</a></p></figcaption></figure>

<figure class="pic">
<div class="cols">
<div class="box c-llm"><span class="bt">다듬기</span>예시마다 답을 견주고 <b>숫자를 고칩니다</b></div>
<div class="box c-tool"><span class="bt">프롬프트</span>예시를 앞에 적어 둘 뿐 <b>숫자는 그대로</b>입니다</div>
</div>
<figcaption>같은 예시를 쓰지만 배우는 자리가 다릅니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture09-peft.pdf#page=23">p.23</a></figcaption>
</figure>

### 1.3 생각할 자리를 준다

큰 모델도 여러 단계를 거치는 문제는 어려워했습니다. 다섯 자리 덧셈 예시를 셋이나 보여 줘도 틀렸습니다. 강의의 해법은 "프롬프트를 바꾸자"입니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture09-peft.pdf#page=24">p.24</a>

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">테니스공 문제를 예시로 보여 준 뒤 사과 문제를 풀게 합니다. 두 번 했는데, 다른 점은 예시의 답 쓰는 법 하나뿐입니다. 사과 문제의 정답은 9입니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture09-peft.pdf#page=25" target="_blank" rel="noopener"><img src="/assets/img/cs224n/09/slides/p025.jpg" width="1280" height="721" alt="예시의 답에 풀이를 넣었습니다" loading="lazy"><i style="left:3.4%;top:41%">1</i><i style="left:3.4%;top:77%">2</i><i style="left:50.4%;top:35%">3</i><i style="left:50.4%;top:71%">4</i></a><figcaption><p class="fx-o">예시에 <b>풀이를 적어 주면</b> 모델도 풀이를 쓰고, 그러면 맞힙니다.</p><p class="fx-q">왼쪽을 위에서 아래로 본 뒤 오른쪽을 보세요.</p><ol class="fx-s"><li><b>왼쪽의 예시 답</b> "답은 11입니다." 결과만 적었습니다.</li><li><b>왼쪽의 결과</b> "답은 27입니다." 틀렸습니다.</li><li><b>오른쪽의 예시 답</b> "5개로 시작했다. 세 개들이 두 통은 6개다. 5+6=11."</li><li><b>오른쪽의 결과</b> "23개가 있었다. 20개를 써서 3개. 6개를 더 사서 9개." 맞혔습니다.</li></ol><dl class="fx-w"><div><dt>Standard Prompting</dt><dd>보통의 시키기</dd></div><div><dt>Model Input</dt><dd>넣은 글</dd></div><div><dt>Model Output</dt><dd>나온 글</dd></div><div><dt>cafeteria</dt><dd>식당</dd></div></dl><p class="fx-g"><b>그래서</b> 모델은 한 번에 한 토큰씩 씁니다. 풀이를 쓰는 동안 <b>생각할 자리</b>가 생깁니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture09-peft.pdf#page=25" target="_blank" rel="noopener">9강 슬라이드 p.25</a></p></figcaption></figure>

<a class="term" href="#c-cot">생각의 사슬(chain-of-thought)</a>입니다. 이것도 모델이 충분히 커야 효과가 났습니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture09-peft.pdf#page=26">p.26</a> 곧 더 신기한 것이 나왔습니다. 풀이 예시 없이 **"차근차근 생각해 보자"** 한마디만 붙여도 됐습니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture09-peft.pdf#page=27">p.27~28</a>

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">초등학교 수준의 셈 문제 두 가지로 재었습니다. 예시가 없는 것, 있는 것, 그리고 "차근차근 생각해 보자"를 붙인 것을 견줬습니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture09-peft.pdf#page=29" target="_blank" rel="noopener"><img src="/assets/img/cs224n/09/slides/p029.jpg" width="1280" height="721" alt="예시의 있고 없음, 풀이의 있고 없음을 견줬습니다" loading="lazy"><i style="left:86.4%;top:38%">1</i><i style="left:86.4%;top:47%">2</i><i style="left:86.4%;top:55%">3</i><i style="left:86.4%;top:74%">4</i></a><figcaption><p class="fx-o">말 한마디로 17.7점이 <b>78.7점</b>이 됐습니다. 풀이 예시까지 보여 주면 더 좋습니다.</p><p class="fx-q">표의 첫 줄에서 시작해 아래로 내려가세요.</p><ol class="fx-s"><li><b>그냥 묻기</b> 17.7점과 10.4점입니다.</li><li><b>답만 있는 예시 8개</b> 33.8점입니다.</li><li><b>한마디 붙이기</b> 78.7점과 40.7점입니다. 예시는 없습니다.</li><li><b>풀이 예시 8개</b> 93.0점과 48.7점입니다.</li></ol><dl class="fx-w"><div><dt>Zero-Shot</dt><dd>예시 없이</dd></div><div><dt>Few-Shot</dt><dd>예시 몇 개</dd></div><div><dt>CoT</dt><dd>생각의 사슬</dd></div><div><dt>MultiArith, GSM8K</dt><dd>셈 문제 모음의 이름</dd></div><div><dt>Manual CoT</dt><dd>사람이 쓴 풀이 예시</dd></div></dl><p class="fx-g"><b>그래서</b> 답만 적힌 예시 여덟 개보다 <b>"생각해 보자" 한마디</b>가 나았습니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture09-peft.pdf#page=29" target="_blank" rel="noopener">9강 슬라이드 p.29</a></p></figcaption></figure>

그럼 어떤 말이 가장 좋을까요? 사람이 지은 말과 모델이 지은 말을 겨루게 했습니다.

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">물음 뒤에 붙이는 한마디를 열 가지로 바꿔 가며 같은 셈 시험(MultiArith)을 쳤습니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture09-peft.pdf#page=30" target="_blank" rel="noopener"><img src="/assets/img/cs224n/09/slides/p030.jpg" width="1280" height="721" alt="주문 한 줄에 따라 점수가 크게 달라집니다" loading="lazy"><i style="left:2.2%;top:28%">1</i><i style="left:2.2%;top:37%">2</i><i style="left:2.2%;top:69%">3</i><i style="left:2.2%;top:78%">4</i><i style="left:2.2%;top:85%">5</i></a><figcaption><p class="fx-o">뜻이 비슷해도 <b>45점에서 82점까지</b> 갈리고, 1등은 모델이 지은 말입니다.</p><p class="fx-q">가운데가 붙인 말, 오른쪽이 점수입니다. 위에서 아래로 보세요.</p><ol class="fx-s"><li><b>1등: 모델이 지은 말</b> "맞는 답을 얻도록 한 단계씩 풀어 보자." 82.0점</li><li><b>사람이 지은 말</b> "차근차근 생각해 보자." 78.7점</li><li><b>짧은 말</b> "생각해 보자." 57.5점. "차근차근"이 빠졌습니다.</li><li><b>엉뚱한 말</b> "답은 증명 뒤에 있다." 45.7점</li><li><b>아무것도 안 붙임</b> 17.7점</li></ol><dl class="fx-w"><div><dt>Trigger Prompt</dt><dd>생각을 끌어내는 말</dd></div><div><dt>LM-Designed</dt><dd>모델이 지은</dd></div><div><dt>Human-Designed</dt><dd>사람이 지은</dd></div><div><dt>Accuracy</dt><dd>정확도</dd></div></dl><p class="fx-g"><b>그래서</b> 왜 이 말이 더 나은지는 아무도 모릅니다. 그래서 "어둠의 기술"이라고 합니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture09-peft.pdf#page=30" target="_blank" rel="noopener">9강 슬라이드 p.30</a></p></figcaption></figure>

### 1.4 어둠의 기술이 되다

말 한마디에 점수가 널뛰니 "프롬프트 엔지니어링(prompt engineering)"이라는 기술이 생겼습니다. 슬라이드는 이를 "새로운 **어둠의 기술**"이라고 부릅니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture09-peft.pdf#page=32">p.32~33</a> 막힌 곳도 뚜렷했습니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture09-peft.pdf#page=34">p.34</a>

<figure class="pic">
<div class="cols">
<div class="box c-env"><span class="bt">낭비</span>긴 설명과 예시를 물을 때마다 다시 읽힙니다</div>
<div class="box c-bad"><span class="bt">성적</span>대체로 직접 다듬은 모델보다 못합니다</div>
<div class="box c-plan"><span class="bt">예민함</span>낱말이나 예시 순서만 바꿔도 답이 달라집니다</div>
<div class="box c-mem"><span class="bt">알 수 없음</span>무엇을 배우는지 분명하지 않습니다</div>
</div>
</figure>

마지막 것은 뜻밖의 실험에서 드러났습니다.

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">예시로 가르친다면 예시의 답이 맞아야겠지요. 그래서 일부러 <b>아무 답이나</b> 붙여 봤습니다. 예시가 없을 때, 바른 예시, 엉터리 예시를 견줍니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture09-peft.pdf#page=31" target="_blank" rel="noopener"><img src="/assets/img/cs224n/09/slides/p031.jpg" width="1280" height="721" alt="예시의 정답을 엉터리로 바꿔 봤습니다" loading="lazy"><i style="left:2.2%;top:25%">1</i><i style="left:10.4%;top:23%">2</i><i style="left:50.4%;top:23%">3</i></a><figcaption><p class="fx-o">예시의 답이 <b>엉터리여도</b> 점수가 거의 안 떨어집니다.</p><p class="fx-q">왼쪽이 그 실험입니다. 오른쪽은 다른 실험으로, 말을 바꿔 물었을 때 답이 얼마나 흔들리는지입니다. 왼쪽에서 막대 셋을 한 묶음으로 보세요.</p><ol class="fx-s"><li><b>파랑: 예시 없음</b> 가장 낮습니다.</li><li><b>노랑과 빨강</b> 바른 예시와 엉터리 예시입니다. 높이가 비슷합니다.</li><li><b>오른쪽: 답의 흔들림</b> 모델마다 같은 뜻으로 물어도 답이 달라집니다. 의견이 갈리는 주제(파랑)에서 더합니다.</li></ol><dl class="fx-w"><div><dt>No Demos</dt><dd>예시 없음</dd></div><div><dt>gold labels</dt><dd>바른 답</dd></div><div><dt>random labels</dt><dd>아무 답</dd></div><div><dt>inconsistency</dt><dd>답이 흔들리는 정도</dd></div><div><dt>controversial</dt><dd>의견이 갈리는</dd></div><div><dt>paraphrase</dt><dd>말만 바꾼 것</dd></div></dl><p class="fx-g"><b>그래서</b> 모델은 예시에서 정답보다 <b>"어떤 모양의 문제이고 답은 어떤 꼴인지"</b>를 배우는 듯합니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture09-peft.pdf#page=31" target="_blank" rel="noopener">9강 슬라이드 p.31</a></p></figcaption></figure>

## 2. 조금만 고치기: PEFT

### 2.1 왜 다 고치지 않나

그럼 다시 다듬기로 돌아가야 합니다. 문제는 크기입니다. 1,750억 개를 다 고치면 **일마다 1,750억 개짜리 모델이 하나씩** 생깁니다. 저장하기도 돌리기도 벅찹니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture09-peft.pdf#page=46">p.46</a>

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">5강에서 본 트랜스포머의 한 층입니다. 아래에 셀프 어텐션(Q, K, V)이 있고 위에 피드포워드가 있습니다. 같은 층을 두 번 그렸고, 진한 곳이 고치는 곳입니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture09-peft.pdf#page=35" target="_blank" rel="noopener"><img src="/assets/img/cs224n/09/slides/p035.jpg" width="1280" height="721" alt="트랜스포머 한 층을 둘 그렸습니다" loading="lazy"><i style="left:6.4%;top:22%">1</i><i style="left:38.4%;top:22%">2</i><i style="left:64.4%;top:27%">3</i></a><figcaption><p class="fx-o">왼쪽은 <b>전부</b>, 오른쪽은 <b>아주 일부만</b> 고칩니다.</p><p class="fx-q">두 그림의 색이 진한지 흐린지를 견주세요.</p><ol class="fx-s"><li><b>왼쪽: 통째로 다듬기</b> 모든 숫자를 고칩니다. 큰 모델에서는 감당하기 어렵습니다.</li><li><b>오른쪽: 조금만 다듬기</b> 흐린 곳은 얼려 두었습니다.</li><li><b>까닭</b> 숫자가 워낙 넘쳐서, 일부만 고쳐도 비슷한 성적이 나옵니다.</li></ol><dl class="fx-w"><div><dt>Full Fine-tuning</dt><dd>통째로 다듬기</dd></div><div><dt>Parameter-efficient</dt><dd>숫자를 아끼는</dd></div><div><dt>over-parameterized</dt><dd>숫자가 지나치게 많은</dd></div></dl><p class="fx-g"><b>그래서</b> 집을 새로 짓지 않고 <b>필요한 방만 고치는</b> 셈입니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture09-peft.pdf#page=35" target="_blank" rel="noopener">9강 슬라이드 p.35</a></p></figcaption></figure>

<a class="term" href="#c-peft">PEFT</a>라고 부르는 생각입니다. 큰 모델은 필요한 것보다 숫자가 훨씬 많아서, 일부만 고쳐도 비슷한 성적이 나옵니다.

또 하나의 까닭은 **비용이 쏠리는 것**입니다. 많은 논문이 정확도만 좇고 효율은 뒷전입니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture09-peft.pdf#page=36">p.36</a> 배우는 값이 오를수록 돈 많은 회사만 연구할 수 있습니다. 스탠퍼드의 다른 수업에서는 학생 200여 명이 똑같이 잘 풀리는 두 방법 가운데 효율적인 쪽만 골라도 **미국 한 가정의 한 달치 전기**(880kWh)를 아낄 수 있었다고 합니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture09-peft.pdf#page=37">p.37</a>

### 2.2 고칠 수 있는 자리는 셋

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">트랜스포머 한 층을 세 번 그렸습니다. 원래 있던 부분은 그대로 두고 조금만 새로 배우는 방법이 셋 있습니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture09-peft.pdf#page=38" target="_blank" rel="noopener"><img src="/assets/img/cs224n/09/slides/p038.jpg" width="1280" height="721" alt="분홍색이 새로 배우는 부분입니다" loading="lazy"><i style="left:6.4%;top:26%">1</i><i style="left:29.4%;top:26%">2</i><i style="left:50.4%;top:22%">3</i></a><figcaption><p class="fx-o">고칠 자리는 <b>속의 숫자, 들어가는 글, 새로 끼운 부품</b>의 셋입니다.</p><p class="fx-q">새로 배우는 부분을 분홍색으로 칠했습니다. 분홍색이 어디에 붙어 있는지 찾아보세요.</p><ol class="fx-s"><li><b>숫자(Parameter)</b> 표 안의 숫자 몇 개만 고칩니다. 가지치기와 LoRA입니다.</li><li><b>들어가는 글(Input)</b> 앞에 숫자로 된 머리말을 붙입니다. 소프트 프롬프트입니다.</li><li><b>부품(Function)</b> 층 위에 작은 신경망을 얹습니다. 어댑터입니다.</li></ol><dl class="fx-w"><div><dt>Parameter</dt><dd>모델 속 숫자</dd></div><div><dt>Input</dt><dd>들어가는 것</dd></div><div><dt>Function</dt><dd>하는 일</dd></div></dl><p class="fx-g"><b>그래서</b> 앞으로 나올 이름이 많지만 모두 <b>이 셋 가운데 하나</b>입니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture09-peft.pdf#page=38" target="_blank" rel="noopener">9강 슬라이드 p.38</a></p></figcaption></figure>

차례로 보겠습니다.

## 3. 숫자를 고치는 법 ①: 가지치기

모델 속 숫자 가운데 0에 가까운 것은 있으나 마나입니다. **잘라 내면** 어떨까요? <a class="term" href="#c-pruning">가지치기(pruning)</a>입니다.

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">동그라미가 신경, 선이 신경을 잇는 숫자입니다. 배운 뒤 0에 가까운 선은 결과에 거의 영향을 주지 않습니다. 그런 선을 자릅니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture09-peft.pdf#page=41" target="_blank" rel="noopener"><img src="/assets/img/cs224n/09/slides/p041.jpg" width="1280" height="721" alt="자르고 다시 가르치기를 되풀이합니다" loading="lazy"><i style="left:8.4%;top:45%">1</i><i style="left:33.4%;top:45%">2</i><i style="left:59.4%;top:45%">3</i><i style="left:10.4%;top:85%">4</i></a><figcaption><p class="fx-o"><b>가르치고, 자르고, 다시 가르치기</b>를 되풀이하면 그물이 성기어집니다.</p><p class="fx-q">왼쪽에서 오른쪽으로 가며 선이 줄어드는 것을 보세요.</p><ol class="fx-s"><li><b>처음 가르치기</b> 선이 빽빽합니다.</li><li><b>자른 뒤</b> 약한 선이 사라졌습니다. 남은 선으로 다시 가르칩니다.</li><li><b>더 자른 뒤</b> 몇 번 되풀이하면 훨씬 성깁니다.</li><li><b>아래의 두 묶음</b> 한 번만 자르는 방법과 여러 번 나눠 자르는 방법입니다. 여러 번이 흔합니다.</li></ol><dl class="fx-w"><div><dt>Pruning</dt><dd>가지치기</dd></div><div><dt>Initial training</dt><dd>처음 가르치기</dd></div><div><dt>Re-training</dt><dd>다시 가르치기</dd></div><div><dt>One-shot</dt><dd>한 번에</dd></div><div><dt>Iterative</dt><dd>되풀이하는</dd></div></dl><p class="fx-g"><b>그래서</b> 과일나무의 가지를 칠 때 <b>한꺼번에 치지 않는 것</b>과 같습니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture09-peft.pdf#page=41" target="_blank" rel="noopener">9강 슬라이드 p.41</a></p></figcaption></figure>

2019년의 **복권 가설(lottery ticket hypothesis)**은 한 걸음 더 나갔습니다. 큰 그물 안에는 처음부터 **당첨 복권** 같은 작은 그물이 들어 있어서, 그것만 따로 가르쳐도 전체와 비슷한 성적을 낸다는 것입니다. BERT에서도 일에 따라 40~90%를 덜어 내도 됐습니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture09-peft.pdf#page=43">p.43</a>

같은 생각을 "고친 부분"에 쓸 수도 있습니다. 원래 숫자는 두고, **바뀐 양이 큰 자리만** 남기는 것입니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture09-peft.pdf#page=42">p.42</a>

## 4. 숫자를 고치는 법 ②: LoRA

### 4.1 바뀐 양만 따로 적는다

다듬기는 이렇게 쓸 수 있습니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture09-peft.pdf#page=45">p.45</a>

<figure class="pic">
<div class="eq"><div class="box c-llm"><b>원래 숫자</b><small>W₀</small></div><i>+</i><div class="box c-tool"><b>바뀐 양</b><small>ΔW</small></div><i>=</i><div class="box c-plan"><b>다듬은 숫자</b></div></div>
</figure>

원래 숫자는 얼려 두고 **바뀐 양만** 배우면 됩니다. 그런데 바뀐 양도 표의 크기는 똑같습니다. 여기서 2020년의 발견이 쓰입니다. 다듬을 때 생기는 변화는 **아주 단순한 모양**이라는 것입니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture09-peft.pdf#page=48">p.48</a>

단순한 표는 길쭉한 표 두 개의 곱으로 쓸 수 있습니다. 곱셈표를 생각하면 됩니다. 1단부터 9단까지 81칸을 다 외우지 않아도, 가로 숫자 9개와 세로 숫자 9개만 알면 나머지는 곱해서 나옵니다(해설용 비유).

<figure class="pic">
<p class="lab">1,000×1,000 표를 다듬을 때 배울 숫자(해설용 예시)</p>
<div class="bars">
<div><span>통째로</span><span class="tr"><span style="width:100.0%"></span></span><span class="v">1,000,000개</span></div>
<div class="hot"><span>LoRA (r=4)</span><span class="tr"><span style="width:0.8%"></span></span><span class="v">8,000개</span></div>
</div>
<figcaption>1,000×4 표 하나와 4×1,000 표 하나면 됩니다. 4가 바로 계수(rank) r입니다.</figcaption>
</figure>

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">x가 들어와 h가 나갑니다. 가는 길이 둘입니다. 한 길은 원래 모델의 큰 표를, 다른 길은 작은 표 두 개를 지납니다. 마지막에 두 결과를 더합니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture09-peft.pdf#page=48" target="_blank" rel="noopener"><img src="/assets/img/cs224n/09/slides/p048.jpg" width="1280" height="721" alt="파란 상자는 얼리고 주황 상자만 배웁니다" loading="lazy"><i style="left:67.4%;top:80%">1</i><i style="left:58.4%;top:45%">2</i><i style="left:93.4%;top:66%">3</i><i style="left:93.4%;top:43%">4</i><i style="left:67.4%;top:27%">5</i></a><figcaption><p class="fx-o">큰 표는 얼려 두고, <b>옆길의 작은 표 A와 B만</b> 배웁니다.</p><p class="fx-q">오른쪽 그림을 아래(x)에서 위(h)로 따라가세요.</p><ol class="fx-s"><li><b>x</b> 들어온 숫자들입니다.</li><li><b>원래의 표 W</b> 사전학습에서 배운 것입니다. 건드리지 않습니다.</li><li><b>작은 표 A</b> 긴 줄을 r칸으로 확 줄입니다.</li><li><b>작은 표 B</b> 다시 원래 길이로 늘립니다. 처음에는 모두 0입니다.</li><li><b>h</b> 두 길을 더한 것입니다.</li></ol><dl class="fx-w"><div><dt>Pretrained Weights</dt><dd>미리 배운 숫자</dd></div><div><dt>low-rank</dt><dd>단순한 모양의</dd></div><div><dt>r</dt><dd>가운데 좁은 곳의 폭</dd></div><div><dt>trainable</dt><dd>배우는</dd></div><div><dt>α</dt><dd>옆길을 얼마나 섞을지</dd></div></dl><p class="fx-g"><b>그래서</b> B가 0에서 시작하니 처음에는 옆길이 <b>아무 일도 하지 않습니다.</b> 원래 모델 그대로 출발해서 조금씩 달라집니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture09-peft.pdf#page=48" target="_blank" rel="noopener">9강 슬라이드 p.48</a></p></figcaption></figure>

이것이 2021년의 <a class="term" href="#c-lora">LoRA</a>(low-rank adaptation)입니다. 좋은 점이 하나 더 있습니다. 배운 것을 원래 표에 **더해 버리면** 돌리는 속도가 그대로입니다. 다른 일을 시킬 때는 빼고 다른 것을 더하면 됩니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture09-peft.pdf#page=49">p.49</a> 코드로도 몇 줄이면 됩니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture09-peft.pdf#page=50">p.50</a>

### 4.2 얼마나 되나

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">GPT-3(숫자 1,750억 개)을 여러 방법으로 다듬고 세 가지 일로 시험했습니다. 둘째 칸이 배운 숫자의 개수입니다. M은 백만입니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture09-peft.pdf#page=51" target="_blank" rel="noopener"><img src="/assets/img/cs224n/09/slides/p051.jpg" width="1280" height="721" alt="GPT-3을 여러 방법으로 다듬었습니다" loading="lazy"><i style="left:2.2%;top:26%">1</i><i style="left:2.2%;top:48%">2</i><i style="left:2.2%;top:54%">3</i><i style="left:2.2%;top:60%">4</i></a><figcaption><p class="fx-o">LoRA는 <b>470만 개만</b> 배우고도 1,750억 개를 다 고친 것과 맞먹습니다.</p><p class="fx-q">표의 첫 줄과 마지막 두 줄을 견주세요.</p><ol class="fx-s"><li><b>통째로 다듬기(FT)</b> 1,752억 개를 고쳐 73.8, 89.5입니다.</li><li><b>LoRA 작은 것</b> 470만 개로 73.4, 91.7입니다.</li><li><b>LoRA 큰 것</b> 3,770만 개로 74.0, 91.6입니다.</li><li><b>아래 그래프</b> 오른쪽으로 갈수록 많이 배운 것입니다. 보라색 LoRA는 줄곧 높고, 노랑과 초록은 많이 배우면 도로 떨어집니다.</li></ol><dl class="fx-w"><div><dt>Trainable Parameters</dt><dd>배우는 숫자</dd></div><div><dt>WikiSQL</dt><dd>말을 데이터베이스 명령으로 바꾸는 시험</dd></div><div><dt>MNLI</dt><dd>두 문장의 관계를 맞히는 시험</dd></div><div><dt>SAMSum</dt><dd>대화 요약 시험</dd></div></dl><p class="fx-g"><b>그래서</b> 4만분의 1만 배웠습니다. 일마다 <b>몇십 메가바이트짜리 파일 하나</b>만 두면 됩니다(해설).</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture09-peft.pdf#page=51" target="_blank" rel="noopener">9강 슬라이드 p.51</a></p></figcaption></figure>

어디에 붙이고, r은 얼마로 할까요? 셀프 어텐션(self-attention)의 질문(Query)과 내용(Value) 표에 붙이는 것이 좋았고, r은 아주 작아도 됐습니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture09-peft.pdf#page=52">p.52</a>

<figure class="pic">
<p class="lab">WikiSQL 정확도(%), 질문과 내용 표에 붙였을 때</p>
<div class="bars">
<div><span>r = 1</span><span class="tr"><span style="width:91.8%"></span></span><span class="v">73.4</span></div>
<div><span>r = 2</span><span class="tr"><span style="width:91.6%"></span></span><span class="v">73.3</span></div>
<div><span>r = 4</span><span class="tr"><span style="width:92.1%"></span></span><span class="v">73.7</span></div>
<div class="hot"><span>r = 8</span><span class="tr"><span style="width:92.2%"></span></span><span class="v">73.8</span></div>
<div><span>r = 64</span><span class="tr"><span style="width:91.9%"></span></span><span class="v">73.5</span></div>
</div>
<figcaption>64배로 늘려도 나아지지 않습니다. 이 정도면 r=1도 충분해 보입니다.</figcaption>
</figure>

### 4.3 QLoRA: 원래 숫자도 줄이자

LoRA를 써도 얼려 둔 원래 모델은 메모리에 올려야 합니다. 2023년의 <a class="term" href="#c-quant">QLoRA</a>는 이것마저 줄였습니다.

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">모델 속 숫자는 보통 16비트로 적습니다. 비트가 적으면 자리를 덜 차지하지만 거칠어집니다. 화살표는 배우는 동안 오가는 것들입니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture09-peft.pdf#page=53" target="_blank" rel="noopener"><img src="/assets/img/cs224n/09/slides/p053.jpg" width="1280" height="721" alt="왼쪽이 LoRA, 오른쪽이 QLoRA입니다" loading="lazy"><i style="left:48.4%;top:65%">1</i><i style="left:74.4%;top:65%">2</i><i style="left:87.4%;top:31%">3</i></a><figcaption><p class="fx-o">원래 모델을 <b>16비트에서 4비트로</b> 줄여 자리를 4분의 1로 만들었습니다.</p><p class="fx-q">아래가 원래 모델, 위가 배우는 부분입니다. 왼쪽과 오른쪽에서 맨 아래 상자의 크기를 견주세요.</p><ol class="fx-s"><li><b>왼쪽 아래</b> LoRA의 원래 모델입니다. 16비트라 큽니다.</li><li><b>오른쪽 아래</b> QLoRA의 원래 모델입니다. 4비트라 작습니다.</li><li><b>오른쪽 위 CPU</b> GPU의 메모리가 모자라면 잠깐 옮겨 둡니다.</li></ol><dl class="fx-w"><div><dt>16-bit, 4-bit Transformer</dt><dd>숫자를 16칸, 4칸으로 적은 모델</dd></div><div><dt>Gradient Flow</dt><dd>기울기가 흐르는 길</dd></div><div><dt>Parameter Updates</dt><dd>숫자 고치기</dd></div><div><dt>Paging Flow</dt><dd>메모리를 옮기는 길</dd></div><div><dt>quantizing</dt><dd>숫자를 거칠게 적기</dd></div></dl><p class="fx-g"><b>그래서</b> 얼려 둔 숫자는 조금 거칠어도 됩니다. 그 덕에 <b>GPU 한 대로</b> 650억 개짜리 모델을 다듬었습니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture09-peft.pdf#page=53" target="_blank" rel="noopener">9강 슬라이드 p.53</a></p></figcaption></figure>

### 4.4 강화학습에서도 되나

"조금만 고치면 강화학습(reinforcement learning)처럼 어려운 배움은 안 되지 않을까?" 2025년 싱킹 머신스(Thinking Machines)가 재 봤습니다.

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">수학 문제로 강화학습을 했습니다. LoRA로 조금만 고친 것과 통째로 고친 것을, 한 번에 고치는 걸음의 크기(학습률)를 바꿔 가며 견줬습니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture09-peft.pdf#page=54" target="_blank" rel="noopener"><img src="/assets/img/cs224n/09/slides/p054.jpg" width="1280" height="721" alt="통째로 고친 것과 LoRA를 겹쳐 그렸습니다" loading="lazy"><i style="left:2.2%;top:31%">1</i><i style="left:27.4%;top:36%">2</i><i style="left:67.4%;top:35%">3</i></a><figcaption><p class="fx-o">가장 작은 LoRA도 <b>통째로 고친 것과 같은 꼭대기</b>에 닿습니다.</p><p class="fx-q">왼쪽 두 그래프의 가로는 학습률, 세로는 마지막 점수입니다. 오른쪽은 배우는 동안의 점수입니다. 선들의 꼭대기 높이가 같은지, 봉우리가 얼마나 넓은지 보세요.</p><ol class="fx-s"><li><b>검은 선</b> 통째로 고친 것입니다. 꼭대기가 좁아 걸음 크기를 잘 맞춰야 합니다.</li><li><b>색 선들</b> LoRA입니다. 꼭대기가 넓습니다. 빨강은 r=1입니다.</li><li><b>오른쪽 그래프</b> 네 선이 거의 겹쳐 올라갑니다.</li></ol><dl class="fx-w"><div><dt>Learning rate</dt><dd>한 걸음의 크기</dd></div><div><dt>Final Reward</dt><dd>마지막 점수</dd></div><div><dt>Rank</dt><dd>가운데 좁은 곳의 폭</dd></div><div><dt>Steps</dt><dd>고친 횟수</dd></div></dl><p class="fx-g"><b>그래서</b> 강화학습이 한 번에 알려 주는 것은 "맞았다, 틀렸다" 정도입니다. 배울 정보가 적으니 <b>적은 숫자로도 담깁니다.</b></p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture09-peft.pdf#page=54" target="_blank" rel="noopener">9강 슬라이드 p.54</a></p></figcaption></figure>

이 이야기는 18강에서 자세히 이어집니다.

## 5. 들어가는 글을 고치는 법

모델은 손대지 않고, 앞에 붙이는 글을 고치는 길입니다. 다만 **사람이 읽을 수 있는 말일 필요가 없습니다.** 숫자 묶음을 바로 붙이고 그 숫자를 배웁니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture09-peft.pdf#page=55">p.55</a> <a class="term" href="#c-softprompt">소프트 프롬프트(soft prompt)</a>입니다.

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">번역, 요약, 표를 글로 바꾸기, 이렇게 세 가지 일을 시키고 싶습니다. 통째로 다듬기와 프리픽스 튜닝을 견줍니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture09-peft.pdf#page=56" target="_blank" rel="noopener"><img src="/assets/img/cs224n/09/slides/p056.jpg" width="1280" height="721" alt="일이 세 가지일 때 무엇을 저장해야 하나" loading="lazy"><i style="left:48.4%;top:21%">1</i><i style="left:42.4%;top:53%">2</i><i style="left:60.4%;top:69%">3</i><i style="left:55.4%;top:87%">4</i></a><figcaption><p class="fx-o">통째로 다듬으면 <b>모델이 세 개</b>, 프리픽스는 모델 하나에 <b>머리말 세 개</b>입니다.</p><p class="fx-q">위쪽이 통째로 다듬기, 아래쪽이 프리픽스 튜닝입니다. 분홍이 배운 것, 회색이 얼린 것입니다. 분홍 상자의 크기를 위아래로 견주세요.</p><ol class="fx-s"><li><b>위: 다듬은 모델 셋</b> 일마다 모델 전체를 따로 둡니다.</li><li><b>아래: 작은 머리말 셋</b> 일마다 짧은 숫자 묶음 하나입니다.</li><li><b>아래: 회색 모델</b> 하나를 같이 씁니다.</li><li><b>맨 아래 글</b> "이름 스타벅스, 종류 커피숍"을 "스타벅스는 커피를 판다"로 바꾸는 일입니다.</li></ol><dl class="fx-w"><div><dt>Prefix</dt><dd>앞에 붙이는 것</dd></div><div><dt>Table-to-text</dt><dd>표를 글로</dd></div><div><dt>Pretrained</dt><dd>미리 배운</dd></div><div><dt>virtual tokens</dt><dd>말이 아닌 가짜 토큰</dd></div></dl><p class="fx-g"><b>그래서</b> 한 모델에 여러 손님의 부탁을 한꺼번에 넣고 <b>머리말만 달리</b> 붙일 수 있습니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture09-peft.pdf#page=56" target="_blank" rel="noopener">9강 슬라이드 p.56</a></p></figcaption></figure>

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">모델에게 일을 시키는 세 길을 나란히 놓았습니다. 불꽃은 배우는 부분, 눈송이는 얼린 부분입니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture09-peft.pdf#page=57" target="_blank" rel="noopener"><img src="/assets/img/cs224n/09/slides/p057.jpg" width="1280" height="721" alt="다듬기와 말로 시키기의 사이입니다" loading="lazy"><i style="left:12.4%;top:46%">1</i><i style="left:34.4%;top:46%">2</i><i style="left:59.4%;top:46%">3</i></a><figcaption><p class="fx-o">프롬프트 튜닝은 <b>다듬기의 성적</b>과 <b>말로 시키기의 가벼움</b>을 함께 노립니다.</p><p class="fx-q">세 칸에서 불꽃이 어디에 있는지 보세요.</p><ol class="fx-s"><li><b>왼쪽: 모델 튜닝</b> 모델 전체에 불꽃이 있습니다. 잘하지만 무겁습니다.</li><li><b>가운데: 프롬프트 튜닝</b> 모델은 얼고, 앞에 붙인 숫자 셋에만 불꽃이 있습니다.</li><li><b>오른쪽: 프롬프트 짓기</b> 사람이 말을 골라 붙입니다. 아무것도 배우지 않습니다.</li></ol><dl class="fx-w"><div><dt>Tunable</dt><dd>배우는</dd></div><div><dt>Frozen</dt><dd>얼린</dd></div><div><dt>Soft Prompt</dt><dd>숫자로 된 머리말</dd></div><div><dt>Engineered Prompt</dt><dd>사람이 지은 말</dd></div><div><dt>Efficient Multitask Serving</dt><dd>여러 일을 한 모델로</dd></div></dl><p class="fx-g"><b>그래서</b> 사람이 말을 고르는 대신, <b>기계가 가장 좋은 머리말을 숫자로</b> 찾습니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture09-peft.pdf#page=57" target="_blank" rel="noopener">9강 슬라이드 p.57</a></p></figcaption></figure>

2021년에 비슷한 두 방법이 나왔습니다. 프리픽스 튜닝(prefix-tuning)은 모든 층의 앞에, 프롬프트 튜닝(prompt tuning)은 맨 처음 들어가는 글의 앞에만 붙입니다. 뒤의 것은 배울 숫자가 아주 적은 대신, 모델이 커야 제 몫을 합니다.

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">크기가 다른 모델마다 세 가지 방법으로 다듬고 언어 시험을 봤습니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture09-peft.pdf#page=58" target="_blank" rel="noopener"><img src="/assets/img/cs224n/09/slides/p058.jpg" width="1280" height="721" alt="모델이 커질수록 따라잡습니다" loading="lazy"><i style="left:52.4%;top:43%">1</i><i style="left:55.4%;top:63%">2</i><i style="left:70.4%;top:39%">3</i><i style="left:70.4%;top:69%">4</i></a><figcaption><p class="fx-o">프롬프트 튜닝은 작은 모델에서는 뒤지다가, <b>100억 개쯤에서 따라잡습니다.</b></p><p class="fx-q">가로는 모델의 크기이고 오른쪽으로 갈수록 열 배씩 커집니다. 세로는 시험 점수입니다. 초록 선이 빨간 선, 주황 선과 만나는 곳을 보세요.</p><ol class="fx-s"><li><b>빨강과 주황</b> 통째로 다듬은 것입니다.</li><li><b>초록</b> 프롬프트 튜닝입니다. 왼쪽에서는 낮습니다.</li><li><b>만나는 곳</b> 모델이 100억 개쯤이면 셋이 같아집니다.</li><li><b>파랑</b> 사람이 말을 지어 시킨 GPT-3입니다. 훨씬 낮습니다.</li></ol><dl class="fx-w"><div><dt>SuperGLUE Score</dt><dd>언어 시험 점수</dd></div><div><dt>Model Tuning</dt><dd>통째로 다듬기</dd></div><div><dt>Prompt Design</dt><dd>말로 시키기</dd></div><div><dt>Model Parameters</dt><dd>모델 속 숫자의 개수</dd></div></dl><p class="fx-g"><b>그래서</b> 큰 모델은 이미 할 줄 아는 것이 많아서 <b>살짝 방향만 잡아 주면</b> 됩니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture09-peft.pdf#page=58" target="_blank" rel="noopener">9강 슬라이드 p.58</a></p></figcaption></figure>

## 6. 부품을 끼우는 법: 어댑터

세 번째는 층과 층 사이에 **작은 신경망(neural network)을 하나 끼우는** 것입니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture09-peft.pdf#page=59">p.59~60</a> <a class="term" href="#c-adapter">어댑터(adapter)</a>입니다. 2019년에 나와서 이 셋 가운데 가장 먼저입니다.

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">트랜스포머의 층마다 작은 부품을 끼웁니다. 부품의 속과 끼우는 자리를 함께 그렸습니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture09-peft.pdf#page=61" target="_blank" rel="noopener"><img src="/assets/img/cs224n/09/slides/p061.jpg" width="1280" height="721" alt="어디에 무엇을 끼우나" loading="lazy"><i style="left:35.4%;top:69%">1</i><i style="left:35.4%;top:55%">2</i><i style="left:35.4%;top:43%">3</i><i style="left:71.4%;top:66%">4</i><i style="left:71.4%;top:32%">5</i></a><figcaption><p class="fx-o">어댑터는 숫자를 <b>좁게 줄였다가 다시 늘리는</b> 작은 신경망입니다. 한 층에 두 번 끼웁니다.</p><p class="fx-q">왼쪽 작은 그림이 부품(어댑터)의 속, 오른쪽 큰 그림이 끼우는 자리입니다. 분홍 동그라미는 지나가는 숫자들입니다. 왼쪽 그림을 아래에서 위로 본 뒤, 빨간 화살표를 따라 오른쪽으로 가세요.</p><ol class="fx-s"><li><b>줄이기</b> 7칸을 2칸으로 줄입니다.</li><li><b>좁은 곳</b> 여기가 좁아서 배울 숫자가 적습니다.</li><li><b>다시 늘리기</b> 원래 7칸으로 돌립니다.</li><li><b>끼운 자리 하나</b> 멀티헤드 어텐션과 그 뒤 층을 지난 곳입니다.</li><li><b>끼운 자리 둘</b> 피드포워드 뒤입니다.</li></ol><dl class="fx-w"><div><dt>down-projection</dt><dd>줄이기</dd></div><div><dt>up-projection</dt><dd>늘리기</dd></div><div><dt>Nonlinearity</dt><dd>구부리는 함수</dd></div><div><dt>Layer Norm</dt><dd>크기 고르기</dd></div><div><dt>Multi-headed attention</dt><dd>여러 벌의 어텐션</dd></div></dl><p class="fx-g"><b>그래서</b> 좁은 길목을 지난다는 점이 LoRA와 닮았습니다. 다만 어댑터는 <b>원래 길 한가운데</b> 있어서 층이 늘어납니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture09-peft.pdf#page=61" target="_blank" rel="noopener">9강 슬라이드 p.61</a></p></figcaption></figure>

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">아홉 가지 언어 시험을 쳤습니다. 배운 숫자의 개수를 바꿔 가며, 통째로 다듬었을 때와 점수가 얼마나 차이 나는지 봤습니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture09-peft.pdf#page=62" target="_blank" rel="noopener"><img src="/assets/img/cs224n/09/slides/p062.jpg" width="1280" height="721" alt="배우는 숫자의 수와 성적입니다" loading="lazy"><i style="left:16.4%;top:25%">1</i><i style="left:21.4%;top:48%">2</i><i style="left:51.4%;top:26%">3</i></a><figcaption><p class="fx-o">어댑터는 숫자를 <b>백분의 일만</b> 배워도 0에 붙어 있습니다.</p><p class="fx-q">가로는 배운 숫자의 개수, 세로는 점수 차이입니다. 0이면 똑같은 것입니다. 두 선이 왼쪽 끝에서 얼마나 다른지 보세요.</p><ol class="fx-s"><li><b>주황: 어댑터</b> 거의 0입니다. 적게 배워도 손해가 없습니다.</li><li><b>파랑: 위쪽 층만 다듬기</b> 적게 고치면 10점 가까이 떨어집니다.</li><li><b>오른쪽 끝</b> 3억 개를 다 고치면 0이 됩니다.</li></ol><dl class="fx-w"><div><dt>Accuracy delta</dt><dd>정확도의 차이</dd></div><div><dt>Num trainable parameters</dt><dd>배우는 숫자의 개수</dd></div><div><dt>Fine-tune top layers</dt><dd>위쪽 층만 다듬기</dd></div></dl><p class="fx-g"><b>그래서</b> 고치는 양이 같아도 <b>어디를 고치느냐</b>가 크게 다릅니다. 모든 층에 조금씩 끼우는 쪽이 낫습니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture09-peft.pdf#page=62" target="_blank" rel="noopener">9강 슬라이드 p.62</a></p></figcaption></figure>

부품이니 **갈아 끼우고 섞을 수** 있습니다. 영어용 어댑터를 빼고 케추아어(Quechua)용을 끼우면 같은 일을 다른 언어로 합니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture09-peft.pdf#page=63">p.63</a> 표준 미국 영어로 배운 모델을 다른 영어 방언에 맞추는 데도 씁니다.

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">미국 흑인 영어(AAVE)에는 "is" 같은 말을 빼는 규칙이 있습니다. 표준 영어로만 배운 모델은 이런 글에서 자주 틀립니다. 그래서 방언의 규칙마다 어댑터를 하나씩 만들었습니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture09-peft.pdf#page=64" target="_blank" rel="noopener"><img src="/assets/img/cs224n/09/slides/p064.jpg" width="1280" height="721" alt="방언의 규칙마다 부품을 만들었습니다" loading="lazy"><i style="left:2.4%;top:27%">1</i><i style="left:47.4%;top:27%">2</i><i style="left:47.4%;top:53%">3</i><i style="left:66.4%;top:43%">4</i></a><figcaption><p class="fx-o">규칙마다 <b>작은 부품</b>을 만들고, 필요한 것을 <b>섞어</b> 끼웁니다.</p><p class="fx-q">오른쪽 그림을 왼쪽 위부터 아래로, 그다음 초록 상자를 보세요.</p><ol class="fx-s"><li><b>왼쪽: 두 가지 부품</b> 일을 위한 어댑터와 방언을 위한 어댑터를 번갈아 끼웠습니다.</li><li><b>규칙 하나</b> "be 동사 같은 말을 뺄 수 있다"는 언어학자의 규칙입니다.</li><li><b>부품 만들기</b> 규칙에 맞는 글로 어댑터를 가르쳐 모아 둡니다.</li><li><b>섞기</b> 얼린 층 사이에서 여러 어댑터의 결과를 섞습니다.</li></ol><dl class="fx-w"><div><dt>Dialect Adapters</dt><dd>방언용 부품</dd></div><div><dt>Task Adapters</dt><dd>일용 부품</dd></div><div><dt>Linguistic Rule</dt><dd>말의 규칙</dd></div><div><dt>Adapter Fusion</dt><dd>부품 섞기</dd></div><div><dt>Frozen Layer</dt><dd>얼린 층</dd></div></dl><p class="fx-g"><b>그래서</b> 모델을 새로 가르치지 않고도 <b>소외된 말</b>을 챙길 수 있습니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture09-peft.pdf#page=64" target="_blank" rel="noopener">9강 슬라이드 p.64</a></p></figcaption></figure>

## 7. 무엇을 고를까

2022년의 한 연구는 LoRA, 프리픽스 튜닝, 어댑터가 사실 **한 식의 변형**이라고 정리했습니다. 모두 모델 속을 흐르는 숫자에 작은 변화를 더하는 일입니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture09-peft.pdf#page=65">p.65</a>

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">T5라는 모델을 통째로 다듬은 것과, 여러 방법으로 조금만 다듬은 것을 찍었습니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture09-peft.pdf#page=66" target="_blank" rel="noopener"><img src="/assets/img/cs224n/09/slides/p066.jpg" width="1280" height="721" alt="T5를 여러 방법으로 다듬어 견줬습니다" loading="lazy"><i style="left:78.4%;top:25%">1</i><i style="left:53.4%;top:20%">2</i><i style="left:30.4%;top:81%">3</i></a><figcaption><p class="fx-o">대부분은 <b>1%도 안 배우고</b> 통째로 다듬은 것과 비슷합니다. 프롬프트 튜닝만 뚝 떨어집니다.</p><p class="fx-q">가로는 배운 숫자가 전체의 몇 퍼센트인지, 세로는 시험 점수입니다. 오른쪽 끝의 T5를 먼저 찾고, 같은 높이에서 왼쪽을 보세요.</p><ol class="fx-s"><li><b>T5: 통째로</b> 100%를 고쳐 86점대입니다.</li><li><b>무리 지은 것들</b> 0.1~1%만 고쳤는데 높이가 비슷합니다. 어댑터의 변형이 많습니다.</li><li><b>프롬프트 튜닝</b> 0.03%쯤만 배우고 76점입니다.</li></ol><dl class="fx-w"><div><dt>GLUE Score</dt><dd>언어 시험 점수</dd></div><div><dt>Percentage of the Trained Parameters</dt><dd>배운 숫자의 비율</dd></div><div><dt>limited capacity</dt><dd>담을 자리가 적은</dd></div></dl><p class="fx-g"><b>그래서</b> 적을수록 좋은 것은 아닙니다. <b>0.1%쯤</b>이 가볍고도 잘되는 자리입니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture09-peft.pdf#page=66" target="_blank" rel="noopener">9강 슬라이드 p.66</a></p></figcaption></figure>

<figure class="pic">
<div class="cols three">
<div class="box c-tool"><span class="bt">숫자에 더하기</span>LoRA. 돌릴 때 느려지지 않아 가장 널리 씁니다</div>
<div class="box c-plan"><span class="bt">글 앞에 붙이기</span>프롬프트 튜닝. 가장 작지만 힘이 약합니다</div>
<div class="box c-env"><span class="bt">부품 끼우기</span>어댑터. 성적이 좋지만 층이 늘어 조금 느려집니다</div>
</div>
</figure>

아예 작은 모델을 새로 만드는 길도 있습니다. 큰 모델이 선생님이 되어 작은 모델을 가르치는 <a class="term" href="#c-distill">지식 증류(knowledge distillation)</a>입니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture09-peft.pdf#page=67">p.67</a>

> **핵심:** 큰 모델은 이미 많이 압니다. 새 일을 가르칠 때는 전부 뜯어고치지 말고 **작은 변화만 배우면** 됩니다. 말로 시켜 보고, 모자라면 LoRA부터 시작하는 것이 보통의 순서입니다(해설).

## 8. 마무리: 배운 내용과 용어 QnA

### 8.1 한눈에 다시 보기

<ul class="timeline">
  <li class="era"><span class="when">2018</span><span class="era-name">통째로 다듬기</span><span class="why">일마다 모든 숫자를 고침<br><b>막힌 곳:</b> 모델이 커지며 감당할 수 없게 됨</span></li>
  <li class="era"><span class="when">2019</span><span class="era-name">어댑터</span><span class="why">층 사이에 작은 부품<br><b>막힌 곳:</b> 층이 늘어 돌릴 때 느려짐</span></li>
  <li class="era"><span class="when">2020</span><span class="era-name">퓨샷 프롬프트</span><span class="why">예시만 보여 주고 시킴<br><b>막힌 곳:</b> 말에 예민하고, 다듬은 것보다 못함</span></li>
  <li class="era"><span class="when">2021</span><span class="era-name">소프트 프롬프트</span><span class="why">숫자로 된 머리말을 배움<br><b>막힌 곳:</b> 큰 모델이라야 통함</span></li>
  <li class="era"><span class="when">2021</span><span class="era-name">LoRA</span><span class="why">바뀐 양만 작은 표 둘로<br><b>막힌 곳:</b> 원래 모델은 여전히 메모리를 차지</span></li>
  <li class="era"><span class="when">2023</span><span class="era-name">QLoRA</span><span class="why">원래 모델을 4비트로 줄임<br><b>막힌 곳:</b> 여러 대의 GPU 없이도 다듬을 수 있음</span></li>
</ul>

### 8.2 배운 내용 QnA

답을 먼저 떠올려 보고 펼쳐 보세요.

<details class="qa"><summary><span class="qn">Q1</span>예시를 보여 주고 시키는 것과 다듬기는 무엇이 다른가요?</summary><div class="qa-a"><p>다듬기는 예시로 모델의 숫자를 고칩니다. 프롬프트는 숫자를 그대로 두고 예시를 글로 읽힐 뿐이라, 다음 물음에는 다시 보여 줘야 합니다.</p></div></details>
<details class="qa"><summary><span class="qn">Q2</span>"차근차근 생각해 보자"만 붙여도 왜 나아지나요?</summary><div class="qa-a"><p>답을 바로 내지 않고 중간 풀이를 먼저 쓰게 되기 때문입니다. 강의의 예에서는 17.7점이 78.7점이 됐습니다.</p></div></details>
<details class="qa"><summary><span class="qn">Q3</span>LoRA가 배울 숫자를 크게 줄이는 원리는요?</summary><div class="qa-a"><p>원래 표는 얼리고 바뀐 양만 배웁니다. 그 바뀐 양을 큰 표 대신 길쭉한 작은 표 두 개의 곱으로 나타냅니다.</p></div></details>
<details class="qa"><summary><span class="qn">Q4</span>LoRA는 왜 돌릴 때 느려지지 않나요?</summary><div class="qa-a"><p>배운 뒤 두 표를 곱해 원래 표에 더해 버리면 표의 크기가 전과 같기 때문입니다.</p></div></details>
<details class="qa"><summary><span class="qn">Q5</span>프롬프트 튜닝의 약점은요?</summary><div class="qa-a"><p>배울 자리가 아주 적어서 작은 모델에서는 성적이 떨어집니다. 모델이 아주 커야 통째로 다듬은 것을 따라잡습니다.</p></div></details>

### 8.3 용어 QnA

본문에서 누르면 열리던 설명을 모았습니다. 한 줄로 답해 본 뒤 펼쳐 보세요.

{% include concepts/icl.html %}
{% include concepts/cot.html %}
{% include concepts/peft.html %}
{% include concepts/pruning.html %}
{% include concepts/lora.html %}
{% include concepts/quant.html %}
{% include concepts/softprompt.html %}
{% include concepts/adapter.html %}
{% include concepts/distill.html %}
{% include concepts/finetune.html %}
{% include concepts/llm.html %}
{% include concepts/hallucination.html %}
{% include concepts/react.html %}
{% include concepts/embedding.html %}
{% include concepts/rag.html %}

지금까지는 지식을 모두 **모델 안에** 담았습니다. 하지만 어제 바뀐 회사 규정은 모델 안에 없습니다. 10강에서는 필요한 글을 **밖에서 찾아 오고**, 도구까지 쓰는 이야기를 합니다.

## 참고문헌

1. Diyi Yang (2026). *Efficient Adaptation*, CS224N Lecture 9, Stanford University.
2. Brown et al. (2020). *Language Models are Few-Shot Learners*. arXiv:2005.14165
3. Wei et al. (2022). *Chain-of-Thought Prompting*. arXiv:2201.11903
4. Kojima et al. (2022). *Large Language Models are Zero-Shot Reasoners*. arXiv:2205.11916
5. Frankle & Carbin (2019). *The Lottery Ticket Hypothesis*. arXiv:1803.03635
6. Hu et al. (2021). *LoRA: Low-Rank Adaptation of Large Language Models*. arXiv:2106.09685
7. Dettmers et al. (2023). *QLoRA*. arXiv:2305.14314
8. Li & Liang (2021). *Prefix-Tuning*. arXiv:2101.00190
9. Lester et al. (2021). *The Power of Scale for Parameter-Efficient Prompt Tuning*. arXiv:2104.08691
10. Houlsby et al. (2019). *Parameter-Efficient Transfer Learning for NLP*. arXiv:1902.00751
