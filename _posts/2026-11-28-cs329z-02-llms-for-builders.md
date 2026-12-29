---
title: "LLM의 속 — 다음 말 맞히기가 에이전트의 머리가 되기까지"
subtitle: "CS 329Z 2강 · 그림으로 따라가는 예측, 어텐션, 학습, 비용, 그리고 컨텍스트"
date: 2026-11-28 00:12:00 +0900
last_modified_at: 2026-12-22
categories: [lectures, agent-foundations]
tags: [LLM, Transformer, KV Cache, Context Engineering, RLVR]
summary: "LLM은 다음 말을 하나씩 고르는 기계입니다. 그 단순한 일이 어떻게 만들어지고, 왜 길어지면 비싸지고 흐려지는지, 에이전트를 만드는 데 필요한 만큼만 그림으로 들여다봅니다."
series: "Stanford CS 329Z 에이전트 엔지니어링"
lecture_no: 2
lecture_date: "2026-09-28 (월)"
part: "1부 · 기초와 지형도"
deck: true
lesson: true
read_min: 30
---

<aside class="source-box"><p class="source-h">이 글은</p><p>Stanford CS 329Z 2강을 처음 배우는 사람의 눈높이로 다시 쓴 비공식 노트입니다. <a class="term" href="#c-llm">이렇게 표시된 용어</a>를 누르면 자세한 설명이 열리고, 닫으면 읽던 자리로 돌아옵니다. 옆에 붙인 쪽수를 누르면 원본 슬라이드가 열립니다.</p><table><tr><th>강의</th><td>Stanford <a href="https://cs329z.stanford.edu/" rel="noopener">CS 329Z: Engineering AI Agents</a> (2026 가을) · 2강 LLMs for Builders</td></tr><tr><th>원본</th><td><a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf" rel="noopener">2강 슬라이드 PDF</a> · <a href="https://youtu.be/Vr1NzH8bT44" rel="noopener">강의 영상</a></td></tr></table></aside>

<div class="tldr" markdown="1">
먼저 결론만

- LLM은 **다음에 올 말의 확률표**를 만들고, 거기서 하나를 뽑는 일을 되풀이합니다.
- 다음 말을 정할 때마다 앞의 글을 모두 돌아봅니다. 그래서 글이 길어지면 비싸집니다.
- 먼저 많은 글로 말을 배우고, 그다음 지시를 따르게 다듬고, 요즘은 **정답을 자동으로 채점하며** 더 가르칩니다.
- 모델에게 글을 많이 보여 줄수록 좋은 게 아닙니다. **길어질수록 답이 나빠지고**, 앞부분을 고치면 비용도 다시 듭니다.
</div>

1강에서 에이전트는 LLM을 반복문 안에 넣은 것이라고 했습니다. 이번에는 그 한가운데에 있는 LLM을 엽니다. 다섯 가지를 차례로 묻습니다. **무엇인가 → 어떻게 생겼나 → 어떻게 배우나 → 쓸 때 무엇이 비싼가 → 에이전트에서는 어떻게 쓰나.**

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">LLM을 다루는 기술은 크게 세 층으로 나뉩니다. 강의는 첫머리에 그 지도를 펼치고, 이 수업이 어디를 맡는지 표시합니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=2" target="_blank" rel="noopener"><img src="/assets/img/cs329z/02/slides/p002.jpg" width="1280" height="720" alt="LLM 기술을 층으로 쌓은 그림입니다. 이 수업(CS329Z)은 맨 위층에서 일하지만, 아래층을 조금 알아야 위층의 한계가 이해됩니다" loading="lazy"><i style="left:2.4%;top:70%">1</i><i style="left:2.4%;top:44%">2</i><i style="left:2.4%;top:18%">3</i><i style="left:72.4%;top:4%">4</i></a><figcaption><p class="fx-o">LLM 기술은 <b>모델 만들기, 내 일에 맞추기, 물건 만들기</b>의 세 층이고, 이 수업은 맨 위층을 다룹니다.</p><p class="fx-q">스탠퍼드에는 LLM 수업이 여럿 있어서 "그건 저 수업에서 다룹니다"를 색으로 표시했습니다. 수업 이름은 몰라도 됩니다. 아래에서 위로, 세 층만 보면 됩니다.</p><ol class="fx-s"><li><b>맨 아래층: LLM 만들기</b> 모델을 처음부터 훈련하는 일입니다. 수많은 컴퓨터를 묶고, 구조를 정하고, 글을 작은 조각(토큰)으로 자릅니다.</li><li><b>가운데층: LLM을 내 일에 맞추기</b> 다 만든 모델을 조금 고치거나(Finetuning), 예시를 보여 주며 맞춥니다(In-Context Learning).</li><li><b>맨 위층: LLM으로 물건 만들기</b> 챗봇, 문서 찾아 답하기(RAG), 에이전트가 여기 있습니다.</li><li><b>분홍 상자</b> 이 수업 CS329Z가 다루는 것들입니다. 여러 에이전트, 기억, 먼저 나서는 에이전트, 평가, 설계입니다.</li></ol><dl class="fx-w"><div><dt>Applications</dt><dd>쓰는 곳</dd></div><div><dt>Adaptation</dt><dd>맞추기</dd></div><div><dt>Engineering</dt><dd>만들기</dd></div><div><dt>Distillation</dt><dd>큰 모델의 솜씨를 작은 모델에 옮기기</dd></div><div><dt>Tokenizer</dt><dd>글을 조각으로 자르는 도구</dd></div></dl><p class="fx-g"><b>그래서</b> 우리는 맨 위층에서 일하지만, 2강에서는 아래층에 잠깐 내려가 봅니다. "왜 긴 글을 넣으면 느리고 비싸지?" 같은 답이 거기 있기 때문입니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=2" target="_blank" rel="noopener">2강 슬라이드 p.2</a></p></figcaption></figure>

## 1. 언어 모델은 확률표다

<a class="term" href="#c-llm">LLM</a>은 글을 <a class="term" href="#c-token">토큰</a>이라는 작은 조각으로 잘라 읽습니다. 단어 하나쯤이라고 생각하면 됩니다. "The class was about"(그 수업은 무엇에 대한 것)까지 보여 주면, 다음에 올 수 있는 토큰마다 확률을 매깁니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=16">p.16</a>

<figure class="pic">
<p class="lab">"The class was about ___" 다음에 올 말</p>
<div class="bars">
<div class="hot"><span>to</span><span class="tr"><span style="width:90.6%"></span></span><span class="v">31.7%</span></div>
<div><span>as</span><span class="tr"><span style="width:14.0%"></span></span><span class="v">4.9%</span></div>
<div><span>the</span><span class="tr"><span style="width:10.3%"></span></span><span class="v">3.6%</span></div>
<div><span>a</span><span class="tr"><span style="width:9.4%"></span></span><span class="v">3.3%</span></div>
<div><span>two</span><span class="tr"><span style="width:4.3%"></span></span><span class="v">1.5%</span></div>
<div><span>how</span><span class="tr"><span style="width:3.4%"></span></span><span class="v">1.2%</span></div>
</div>
<figcaption>막대 전체 폭은 35%입니다. 이 표에서 하나를 골라 붙이고, 늘어난 글로 다시 표를 만듭니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=16">p.16~19</a></figcaption>
</figure>

문장 전체의 확률은 이 숫자들을 차례로 곱한 값입니다. 강의의 예시 문장은 약 1.2×10⁻¹⁷이었습니다. 너무 작아서 실제로는 로그를 씌워 더합니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=8">p.8</a>

이렇게 **데이터의 분포를 배워 새것을 만들어 낼 수 있는** 모델을 생성 모델이라고 합니다. 스팸인지 아닌지 선만 긋는 분류 모델과 다릅니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=11">p.11</a>

### 1.1 표에서 어떻게 뽑나

늘 1등만 고를 필요는 없습니다. 뽑는 방법을 <a class="term" href="#c-decoding">디코딩</a>이라고 합니다.

<figure class="pic">
<div class="cols">
<div class="box c-llm"><span class="bt">그리디</span>늘 1등을 고릅니다.<small>결과가 거의 같게 나옵니다.</small></div>
<div class="box c-plan"><span class="bt">온도(temperature)</span>확률표를 뾰족하게 또는 평평하게 바꿉니다.<small>낮으면 늘 비슷하게, 높으면 다양하게</small></div>
<div class="box c-mem"><span class="bt">top-k, top-p</span>앞쪽 후보만 남기고 뽑습니다.<small>k는 개수로, p는 확률의 합으로 자릅니다.</small></div>
<div class="box c-tool"><span class="bt">빔 서치</span>여러 갈래를 함께 이어 가다 가장 좋은 문장을 고릅니다.<small>시간과 메모리가 더 듭니다.</small></div>
</div>
<figcaption>수학과 코드는 낮은 온도, 창작은 다양성이 어울립니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=22">p.22</a></figcaption>
</figure>

넷 가운데 가장 자주 만지는 것이 온도입니다.

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">다음 말이 여러 가지일 수 있는 문장 하나를 두고, 온도만 네 가지로 바꿔 확률표를 만들어 보았습니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=20" target="_blank" rel="noopener"><img src="/assets/img/cs329z/02/slides/p020.jpg" width="1280" height="720" alt="같은 문장(&quot;피곤해서 ___ 할래&quot;)의 확률표를 온도만 바꿔 그렸습니다. 온도 0.1에서는 한 후보가 거의 전부이고, 2.0에서는 여러 후보가 비슷해집니다. 슬라이드는 &quot;확률을 T로 나눈다&quot;고 짧게 적었는데, 실제로는 확률로 바꾸기 전의 점수를 나눕니다(해설)" loading="lazy"><i style="left:15.4%;top:23%">1</i><i style="left:41.4%;top:23%">2</i><i style="left:15.4%;top:58%">3</i><i style="left:41.4%;top:58%">4</i><i style="left:70.4%;top:32%">5</i></a><figcaption><p class="fx-o">똑같은 모델도 <b>온도라는 숫자 하나로</b> 늘 같은 답을 할지, 다양한 답을 할지 달라진다는 그림입니다.</p><p class="fx-q">네 그래프 모두 같은 문장의 확률표입니다. 막대 하나가 다음에 올 수 있는 단어 하나이고, 막대가 높을수록 잘 뽑힙니다.</p><ol class="fx-s"><li><b>온도 0.1</b> <code>nap</code>(낮잠)이 거의 100%입니다. 몇 번을 물어도 늘 낮잠입니다.</li><li><b>온도 0.5</b> 낮잠이 75%쯤, <code>break</code>(쉬기)가 18%쯤입니다. 가끔 다른 답이 나옵니다.</li><li><b>온도 1.0</b> 낮잠이 절반쯤입니다. 모델이 원래 매긴 확률 그대로입니다.</li><li><b>온도 2.0</b> 막대 높이가 비슷해집니다. <code>shower</code>(샤워)처럼 덜 어울리는 말도 자주 나옵니다.</li><li><b>빨간 글씨: 계산 방법</b> 숫자를 T로 나누고, 합이 1이 되게 다시 맞춘다는 뜻입니다. 슬라이드는 "확률을 나눈다"고 적었는데, 실제로는 확률로 바꾸기 <b>전의 점수</b>를 나눕니다(해설).</li></ol><dl class="fx-w"><div><dt>Next-token distribution</dt><dd>다음 토큰의 확률표</dd></div><div><dt>Probability</dt><dd>확률</dd></div><div><dt>renormalize</dt><dd>합이 1이 되게 맞추기</dd></div></dl><p class="fx-g"><b>그래서</b> 정확해야 할 일은 온도를 낮게, 여러 생각이 필요하면 높게 잡습니다. 모델이 똑똑해지는 것이 아니라 <b>고르는 버릇</b>만 바뀝니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=20" target="_blank" rel="noopener">2강 슬라이드 p.20</a></p></figcaption></figure>

그렇다면 이 확률표는 모델 속 어디에서 나올까요?

## 2. 어떻게 생겼나: 어텐션까지의 역사

다음 말을 잘 맞히려면 앞의 글을 잘 기억해야 합니다. 언어 모델의 역사는 **앞의 글을 어떻게 기억할까**의 역사입니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=25">p.25</a>

<ul class="timeline">
  <li class="era"><span class="when">~2010</span><span class="era-name">N-gram: 세어 보기</span><span class="why">앞의 단어 몇 개 뒤에 무엇이 자주 왔는지 셉니다.<br><b>막힌 곳:</b> 몇 단어 앞까지만 봅니다. 처음 보는 조합에는 손을 못 씁니다.</span></li>
  <li class="era"><span class="when">2003</span><span class="era-name">첫 신경망 언어 모델</span><span class="why">단어를 숫자 목록으로 바꿔, 비슷한 단어끼리 배운 것을 나눠 쓰게 했습니다.<br><b>막힌 곳:</b> 여전히 정해진 길이만 봅니다.</span></li>
  <li class="era"><span class="when">2010~2014</span><span class="era-name">RNN과 LSTM: 요약해 들고 가기</span><span class="why">한 단어씩 읽으며 요약을 고쳐 씁니다. LSTM은 1997년에 나왔고 언어 모델에는 2014년 무렵 널리 쓰였습니다.<br><b>막힌 곳:</b> 앞을 다 읽어야 다음을 읽을 수 있어 느리고, 멀리 있는 내용은 흐려집니다.</span></li>
  <li class="era"><span class="when">2017</span><span class="era-name">트랜스포머: 전부 다시 보기</span><span class="why">요약하지 않고, 필요할 때마다 앞의 글 전체를 직접 봅니다. "Attention Is All You Need"라는 논문입니다.<br><b>막힌 곳:</b> 글이 길어지면 볼 것이 너무 많아집니다. 이 문제는 지금도 남아 있습니다.</span></li>
</ul>

트랜스포머는 번역 시험에서 더 좋은 점수를 내면서 학습 비용은 더 적게 들었습니다. 순서대로 기다릴 필요가 없어 GPU로 한꺼번에 계산할 수 있기 때문입니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=61">p.61~62</a>

<figure class="slide-fig fx"><a class="fx-i" href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=62" target="_blank" rel="noopener"><img src="/assets/img/cs329z/02/slides/p062.jpg" width="1280" height="720" alt="맨 아래 빨간 상자가 트랜스포머입니다. BLEU는 번역 점수(높을수록 좋음), 오른쪽은 학습에 든 계산량(적을수록 좋음)입니다" loading="lazy"><i style="left:10.4%;top:27%">1</i><i style="left:48.4%;top:23%">2</i><i style="left:66.4%;top:23%">3</i><i style="left:72.4%;top:70%">4</i></a><figcaption><p class="fx-o">트랜스포머가 옛 모델보다 <b>번역은 더 잘하고 훈련비는 더 쌌다</b>는 표입니다.</p><p class="fx-q">한 줄이 번역 모델 하나입니다. 왼쪽 숫자(실력)는 <b>클수록</b>, 오른쪽 숫자(비용)는 <b>작을수록</b> 좋습니다.</p><ol class="fx-s"><li><b>세로: 모델들</b> 당시 쓰던 번역 모델이 줄줄이 적혀 있습니다. 빨간 상자가 새로 나온 트랜스포머입니다.</li><li><b>BLEU: 번역 점수</b> 사람이 한 번역과 얼마나 닮았는지입니다. <b>클수록 좋습니다.</b> 영어→독일어(EN-DE)는 26.36이 최고였는데 28.4로 올랐습니다.</li><li><b>Training Cost: 훈련에 든 계산량</b> <b>작을수록 좋습니다.</b> 10의 오른쪽 위 작은 숫자가 1 줄면 10분의 1입니다.</li><li><b>빨간 상자의 계산량</b> 기본 모델은 3.3×10¹⁸입니다. 바로 위 줄의 7.7×10¹⁹보다 20배 넘게 적습니다.</li></ol><dl class="fx-w"><div><dt>EN-DE</dt><dd>영어를 독일어로</dd></div><div><dt>EN-FR</dt><dd>영어를 프랑스어로</dd></div><div><dt>FLOPs</dt><dd>계산 횟수</dd></div><div><dt>Ensemble</dt><dd>여러 모델을 합친 것</dd></div></dl><p class="fx-g"><b>그래서</b> 보통은 더 좋으면 더 비쌉니다. 둘 다 이겼기 때문에 모두가 트랜스포머로 옮겨 갔습니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=62" target="_blank" rel="noopener">2강 슬라이드 p.62</a></p></figcaption></figure>

### 2.1 어텐션: 앞의 글에서 필요한 곳 보기

트랜스포머가 앞의 글을 다시 보는 방법이 <a class="term" href="#c-attention">어텐션</a>입니다. "배가 아프다"의 "배"가 과일인지 몸인지 알려면 옆의 말을 봐야 하듯, 단어마다 "앞의 누구를 얼마나 참고할까?"를 따집니다. 도서관에서 책을 찾는 일과 비슷합니다(해설용 비유).

<figure class="pic">
<div class="flow">
<div class="st c-plan"><b>Q: 질문</b>지금 토큰이 찾는 것<br><small>"나는 무엇에 대한 말이지?"</small></div>
<div class="st c-env"><b>K: 이름표</b>앞의 토큰마다 붙은 이름표<br><small>질문과 얼마나 맞는지 점수를 매김</small></div>
<div class="st c-llm"><b>V: 내용</b>실제로 가져올 내용<br><small>점수가 높은 것을 많이 섞음</small></div>
<div class="st hot"><b>결과</b>문맥이 반영된 새 표현<br><small>다음 말 맞히기에 씀</small></div>
</div>
<figcaption>Q, K, V는 Query, Key, Value의 첫 글자입니다. 뒤에 올 말은 가려서 못 보게 합니다(causal mask). <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=35">p.35~41</a></figcaption>
</figure>

어텐션은 앞의 말을 한꺼번에 보기 때문에 **순서를 모릅니다.** "개가 사람을 물었다"와 "사람이 개를 물었다"가 같아 보입니다. 그래서 읽기 전에 토큰마다 몇 번째 자리인지 알려 주는 숫자를 더해 줍니다(위치 임베딩). <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=30">p.30</a>

이것을 여러 벌 두어 저마다 다른 관점으로 보게 한 것이 **멀티 헤드**입니다. 어텐션과 작은 신경망(Feed Forward)을 한 블록으로 묶어 여러 층 쌓고, 맨 위에서 1절의 확률표로 바꾸면 요즘 LLM의 뼈대가 됩니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=43">p.43~59</a>

<figure class="slide-fig fx"><a class="fx-i" href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=59" target="_blank" rel="noopener"><img src="/assets/img/cs329z/02/slides/p059.jpg" width="1280" height="720" alt="아래에서 위로 읽습니다. 단어가 숫자 목록이 되고 → 빨간 블록(어텐션 + Feed Forward)을 N번 지나고 → 맨 위에서 확률표가 됩니다" loading="lazy"><i style="left:12.4%;top:86%">1</i><i style="left:46.4%;top:63%">2</i><i style="left:46.4%;top:43%">3</i><i style="left:46.4%;top:20%">4</i><i style="left:46.4%;top:6%">5</i></a><figcaption><p class="fx-o">어텐션을 여러 번 쌓아 올리고 맨 위에서 <b>다음 단어 하나를 뽑는 것</b>, 이것이 LLM의 전체 모습입니다.</p><p class="fx-q">글은 맨 아래로 들어가 위로 올라갑니다. 아래는 단어를 숫자로 바꿔 넣는 입구, 가운데 빨간 상자는 어텐션이 든 몸통, 위는 숫자를 다시 단어로 바꾸는 출구입니다.</p><ol class="fx-s"><li><b>단어 넣기</b> 단어를 숫자 목록으로 바꾸고, 자리 번호(검은 점)를 더합니다.</li><li><b>한 묶음으로 모으기</b> 네 단어의 숫자를 한 표로 쌓고 크기를 고르게 맞춥니다. 색 한 줄이 단어 하나입니다.</li><li><b>빨간 상자: 트랜스포머 블록</b> 앞의 단어를 돌아보는 어텐션과, 단어마다 따로 생각하는 층이 들어 있습니다. <code>x N</code>은 이 상자를 <b>수십 번 쌓는다</b>는 뜻입니다.</li><li><b>LM Head</b> 숫자를 "사전의 모든 단어에 매긴 점수"로 바꿉니다.</li><li><b>Softmax</b> 점수를 확률로 바꿉니다. 여기서 하나를 뽑으면 다음 단어가 됩니다.</li></ol><dl class="fx-w"><div><dt>Decoder-only</dt><dd>읽기와 쓰기를 한 몸으로 하는 구조</dd></div><div><dt>Transformer Block</dt><dd>되풀이되는 기본 층</dd></div><div><dt>Layer Norm</dt><dd>숫자 크기 맞추기</dd></div></dl><p class="fx-g"><b>그래서</b> 한 바퀴에 <b>단어 하나</b>가 나옵니다. 긴 답을 쓰려면 이 전체를 수백 번 돌려야 합니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=59" target="_blank" rel="noopener">2강 슬라이드 p.59</a></p></figcaption></figure>

### 2.2 길어지면 비싸다: 선형 어텐션

토큰마다 앞의 모든 토큰을 보니, 글이 2배 길어지면 볼 짝은 약 4배가 됩니다. 그래서 다 보는 대신 **요약표 하나를 계속 고쳐 쓰는** 방식이 나왔습니다. <a class="term" href="#c-linattn">선형 어텐션</a>입니다. RNN의 생각이 돌아온 셈입니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=63">p.63~82</a>

| | 전부 보는 어텐션 | 선형 어텐션 |
|---|---|---|
| 길이가 늘면 계산량은 | 제곱으로 늘어남 | 길이만큼만 늘어남 |
| 과거를 보는 법 | 모든 토큰을 직접 다시 봄 | 압축한 요약을 봄 |
| 메모리 | 길이만큼 계속 늘어남 | 일정함 |
| 긴 글에서 찾기 | 잘함 | 약함 |

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">두 방식에 글을 점점 길게 넣어 가며 걸리는 시간과 메모리를 쟀습니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=83" target="_blank" rel="noopener"><img src="/assets/img/cs329z/02/slides/p083.jpg" width="1280" height="720" alt="빨간 선이 보통 어텐션, 검은 선이 선형 어텐션입니다. 왼쪽은 걸린 시간, 오른쪽은 메모리입니다. 글이 길어질수록 차이가 벌어집니다" loading="lazy"><i style="left:9.4%;top:22%">1</i><i style="left:53.4%;top:22%">2</i><i style="left:25.4%;top:26%">3</i><i style="left:43.4%;top:24%">4</i><i style="left:79.4%;top:38%">5</i></a><figcaption><p class="fx-o">글이 길어질수록 보통 어텐션은 <b>급하게 느려지는데</b>, 줄여서 계산하는 방법은 천천히 느려진다는 그래프입니다.</p><p class="fx-q">가로축이 글의 길이이고, 선 하나가 계산 방법 하나입니다. 오른쪽으로 갈 때 <b>얼마나 가파르게 오르는지</b>를 견주면 됩니다.</p><ol class="fx-s"><li><b>왼쪽: 걸린 시간</b> 세로 눈금은 한 칸 오를 때마다 10배입니다. 살짝 높아 보여도 차이가 큽니다.</li><li><b>오른쪽: 쓴 메모리</b> 읽는 법은 같습니다.</li><li><b>빨간 세모: 보통 어텐션</b> 가장 가파르게 오릅니다. 길이 2¹²(4,096)에서 선이 끊깁니다. 더 긴 글은 재지 않았습니다.</li><li><b>검은 X: 선형 어텐션</b> 가장 아래에서 천천히 오릅니다. 2¹⁶(65,536)까지 갔습니다.</li><li><b>이름표</b> <code>softmax</code>가 보통 어텐션, <code>linear(ours)</code>가 이 논문의 방법, <code>lsh</code>는 또 다른 절약 방법입니다.</li></ol><dl class="fx-w"><div><dt>Sequence Length</dt><dd>글의 길이</dd></div><div><dt>footprint</dt><dd>차지하는 크기</dd></div><div><dt>scale linearly</dt><dd>길이가 두 배면 계산도 두 배</dd></div></dl><p class="fx-g"><b>그래서</b> 보통 어텐션은 길이가 2배면 4배, 선형은 2배가 듭니다. 글이 길수록 차이가 벌어집니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=83" target="_blank" rel="noopener">2강 슬라이드 p.83</a></p></figcaption></figure>

공짜는 아닙니다. 요약하면 세부가 사라집니다. 그래서 실제 모델은 둘을 섞습니다. 요약하는 층을 많이 두고, 몇 층마다 전부 다시 보는 층을 끼웁니다. 강의의 비교표에서 섞은 모델은 정보 찾기 점수가 **22.7에서 32.7로** 올랐고, 상식 문제 점수는 그대로였습니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=87">p.87~89</a>

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">둘 중 하나를 고르는 대신 번갈아 쌓은 모델이 실제로 어떻게 생겼는지 보겠습니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=90" target="_blank" rel="noopener"><img src="/assets/img/cs329z/02/slides/p090.jpg" width="1280" height="720" alt="섞어 쓰는 최신 예인 Kimi K3입니다. 초록 상자가 요약하는 층, 파란 상자가 전부 다시 보는 층입니다" loading="lazy"><i style="left:76.4%;top:49%">1</i><i style="left:76.4%;top:38%">2</i><i style="left:76.4%;top:28%">3</i><i style="left:25.4%;top:18%">4</i><i style="left:25.4%;top:53%">5</i></a><figcaption><p class="fx-o">빠르지만 잘 잊는 방법과 느리지만 꼼꼼한 방법을 <b>3대 1로 섞은</b> 모델의 설계도입니다.</p><p class="fx-q">상자 하나가 층 하나이고, 글은 <b>맨 아래로 들어가 위로</b> 올라갑니다. 양쪽의 확대 그림은 몰라도 됩니다.</p><ol class="fx-s"><li><b>초록 상자: 요약하는 층</b> 선형 어텐션입니다. 빠르고 쌉니다. 왼쪽의 작은 숫자 <code>3×</code>처럼 세 번 되풀이합니다.</li><li><b>빨간 상자: 각자 생각하는 층</b> 단어마다 따로 계산하는 Feed Forward입니다.</li><li><b>파란 상자: 전부 다시 보는 층</b> 보통 어텐션입니다. 느리지만 앞의 모든 단어를 꼼꼼히 봅니다. 한 번만 넣었습니다.</li><li><b>왼쪽 위 확대 그림</b> 빨간 상자의 속입니다. 전문가 여럿 가운데 필요한 몇만 깨워 씁니다(MoE).</li><li><b>왼쪽 아래 확대 그림</b> 초록 상자의 속입니다. 지금은 그냥 지나가도 됩니다.</li></ol><dl class="fx-w"><div><dt>Linear Attention</dt><dd>요약하며 읽는 어텐션</dd></div><div><dt>Multi-Head Attention</dt><dd>전부 다시 보는 어텐션</dd></div><div><dt>Router</dt><dd>어느 전문가를 깨울지 정하는 곳</dd></div><div><dt>Expert</dt><dd>전문가</dd></div></dl><p class="fx-g"><b>그래서</b> 네 번에 세 번은 빨리 읽고, 한 번은 꼼꼼히 읽습니다. 빠르기와 꼼꼼함을 함께 얻으려는 것입니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=90" target="_blank" rel="noopener">2강 슬라이드 p.90</a></p></figcaption></figure>

컨텍스트 길이의 한도는 구조 때문이 아니라 **학습할 때 본 길이** 때문입니다. 몇 번째 자리인지 알려 주는 표시를 그 길이까지만 배웠기 때문입니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=85">p.85</a>

> **핵심:** 앞을 전부 볼지, 요약해 들고 갈지의 줄다리기입니다. 이 줄다리기는 뒤에서 에이전트의 기록을 다룰 때 그대로 다시 나옵니다.

구조는 빈 그릇입니다. 여기에 무엇을 어떻게 채울까요?

## 3. 어떻게 배우나

### 3.1 틀린 만큼 고치기

배우는 방법은 "다음 말 맞히기" 연습입니다. 정답이 "how"인데 모델이 1.24%만 줬다면, 그만큼 벌점을 줍니다.

<figure class="pic">
<div class="flow">
<div class="st"><b>문제</b>"The class was about"<br><small>정답은 how</small></div>
<div class="st bad"><b>모델의 예측</b>how에 1.24%<br><small>to에 31.7%</small></div>
<div class="st hot"><b>벌점(손실)</b>−log(0.0124)<br><small>정답에 준 확률이 낮을수록 큼</small></div>
<div class="st"><b>고치기</b>다음엔 how의 확률이 조금 오르게</div>
</div>
<figcaption>이 벌점이 교차 엔트로피입니다. 슬라이드의 1.907은 밑이 10인 로그이고, 흔히 쓰는 자연로그로는 약 4.39입니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=96">p.96~100</a></figcaption>
</figure>

정답을 사람이 달 필요가 없습니다. 글 자체가 문제이자 정답이라, 인터넷 규모의 글로 연습할 수 있습니다.

### 3.2 네 단계

<figure class="pic">
<div class="flow">
<div class="st c-llm"><b>① 사전학습</b>엄청난 글로 말 배우기<br><small>웹, 책, 코드</small></div>
<div class="st c-plan"><b>② 중간학습</b>수학, 코드 등 목표 분야를 더 섞기<br><small>사전학습 막바지</small></div>
<div class="st c-mem"><b>③ 사후학습</b>지시를 따르고 문제를 풀게 다듬기<br><small>지시 튜닝, RLHF, RLVR</small></div>
<div class="st c-tool"><b>④ 에이전트 학습</b>실제로 일한 기록으로 배우기<br><small>SWE-smith</small></div>
</div>
<figcaption>새 이름들은 바로 아래에서 하나씩 봅니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=101">p.101~118</a></figcaption>
</figure>

**① 사전학습은 버리는 일이 절반입니다.** 웹에서 모은 글은 광고, 반복, 깨진 글투성이입니다. DCLM이라는 데이터는 거르고 거른 끝에 원래 문서의 **1.4%**만 남겼습니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=102">p.102~103</a>

<figure class="slide-fig fx"><a class="fx-i" href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=103" target="_blank" rel="noopener"><img src="/assets/img/cs329z/02/slides/p103.jpg" width="1280" height="720" alt="왼쪽 끝이 모은 문서 전부, 오른쪽 끝 노란 상자가 남은 1.4%입니다. 가장 많이 빠지는 곳은 영어가 아닌 글을 거르는 단계(50.8%)입니다" loading="lazy"><i style="left:8.4%;top:53%">1</i><i style="left:11.4%;top:63%">2</i><i style="left:11.4%;top:39%">3</i><i style="left:45.4%;top:26%">4</i><i style="left:65.4%;top:22%">5</i></a><figcaption><p class="fx-o">긁어모은 웹 글이 <b>100에서 1.4로</b> 줄어드는 과정입니다.</p><p class="fx-q">왼쪽에서 긁어모은 글 전부가 들어와, 단계를 지날 때마다 <b>못 쓸 글이 옆으로 빠져나가고</b> 띠가 가늘어집니다. 띠의 굵기가 글의 양입니다.</p><ol class="fx-s"><li><b>왼쪽 끝 분홍 기둥</b> 웹에서 긁어모은 글 전부입니다(100%).</li><li><b>가장 굵게 빠지는 띠</b> 영어가 아닌 글입니다. 50.8%, 절반이 여기서 나갑니다.</li><li><b>위의 회색 띠들</b> 같은 말 되풀이, 너무 짧은 글 같은 것을 간단한 규칙으로 뺍니다. 여기까지 하면 19.9%가 남습니다.</li><li><b>하늘색: 겹치는 글 빼기</b> 똑같은 글이 여러 번 있으면 하나만 남깁니다. 13.7%가 됩니다.</li><li><b>노란 줄: 좋은 글 고르기</b> 작은 모델이 "배울 만한 글인가"를 판단해 1.4%만 통과시킵니다.</li></ol><dl class="fx-w"><div><dt>Heuristic cleaning</dt><dd>간단한 규칙으로 청소</dd></div><div><dt>Deduplication</dt><dd>겹치는 것 빼기</dd></div><div><dt>Model-based filtering</dt><dd>모델로 거르기</dd></div><div><dt>English filter</dt><dd>영어만 남기기</dd></div><div><dt>CommonCrawl</dt><dd>웹을 통째로 모아 둔 자료</dd></div></dl><p class="fx-g"><b>그래서</b> LLM은 아무 글이나 많이 먹인 것이 아닙니다. <b>무엇을 버렸는지</b>가 모델의 솜씨를 정합니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=103" target="_blank" rel="noopener">2강 슬라이드 p.103</a></p></figcaption></figure>

남은 글에도 게임 게시판의 잡담이나 프로그래밍 설명서의 한 쪽 같은 것이 섞여 있습니다. 사람이 고른 모범 글이 아니라, 있는 그대로의 웹입니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=105">p.105</a>

그래서 여러 곳의 글을 일부러 섞기도 합니다. The Pile이라는 자료는 논문, 웹, 책, 대화, 코드를 한데 모았습니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=106">p.106</a>

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">웹 글만 먹이면 웹 같은 말만 배웁니다. 그래서 2020년의 The Pile은 성격이 다른 자료 스물두 가지를 섞어 800GB로 만들었습니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=106" target="_blank" rel="noopener"><img src="/assets/img/cs329z/02/slides/p106.jpg" width="1280" height="720" alt="네모의 크기가 글의 양입니다. 파랑은 학술, 초록은 인터넷, 주황은 책 같은 글, 노랑은 대화, 회색은 코드 등입니다" loading="lazy"><i style="left:15.4%;top:73%">1</i><i style="left:40.4%;top:73%">2</i><i style="left:64.4%;top:66%">3</i><i style="left:64.4%;top:84%">4</i><i style="left:78.4%;top:70%">5</i></a><figcaption><p class="fx-o">모델이 읽는 글이 <b>어디에서 얼마나 왔는지</b>를 넓이로 보여 주는 그림입니다.</p><p class="fx-q">네모가 클수록 많이 들어간 자료입니다. 색은 종류입니다.</p><ol class="fx-s"><li><b>파랑: 학술</b> 의학 논문(PubMed Central)과 과학 논문(arXiv), 법원 판결문(FreeLaw), 특허(USPTO)입니다.</li><li><b>초록: 인터넷</b> 웹에서 모은 글(Pile-CC), 질문과 답(StackExchange), 위키백과입니다.</li><li><b>주황: 긴 글</b> 책입니다.</li><li><b>회색: 그 밖</b> 코드(GitHub)와 수학 문제(DM Math)입니다.</li><li><b>노랑: 대화</b> 자막, 채팅 기록, 유튜브 자막 같은 말투의 글입니다.</li></ol><dl class="fx-w"><div><dt>Composition</dt><dd>구성</dd></div><div><dt>Academic</dt><dd>학술</dd></div><div><dt>Prose</dt><dd>줄글</dd></div><div><dt>Dialogue</dt><dd>대화</dd></div><div><dt>Misc</dt><dd>그 밖의 것</dd></div></dl><p class="fx-g"><b>그래서</b> 코드를 넣으면 코드를 알고, 논문을 넣으면 논문 투를 압니다. <b>섞는 비율</b>이 모델의 성격을 정합니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=106" target="_blank" rel="noopener">2강 슬라이드 p.106</a></p></figcaption></figure>

특정 분야를 잘하게 하고 싶으면 그 분야의 글만 따로 캐냅니다. 수학 글을 모은 Nemotron-CC-Math가 그 예입니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=104">p.104</a>

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">수학을 잘하는 모델을 만들려면 수학 글이 많아야 합니다. 웹에는 수학 글이 많지만, 화면에 보이는 수식이 <b>글로 옮기는 동안 깨지는</b> 것이 문제였습니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=104" target="_blank" rel="noopener"><img src="/assets/img/cs329z/02/slides/p104.jpg" width="1280" height="720" alt="웹에서 수학 쪽만 골라 깨끗한 글로 만드는 과정입니다" loading="lazy"><i style="left:15.4%;top:43%">1</i><i style="left:33.4%;top:26%">2</i><i style="left:51.4%;top:28%">3</i><i style="left:64.4%;top:38%">4</i><i style="left:78.4%;top:38%">5</i></a><figcaption><p class="fx-o">웹에서 수학 쪽만 골라, <b>수식을 살린 채</b> 깨끗한 글로 바꾸는 과정입니다.</p><p class="fx-q">왼쪽에서 오른쪽으로 갑니다. 맨 오른쪽 둥근 그림이 결과물에 어떤 분야가 얼마나 들었는지입니다.</p><ol class="fx-s"><li><b>수학 쪽 고르기</b> 웹을 통째로 모아 둔 자료 98벌에서 수학과 관련 있는 2억 2,954만 쪽을 골랐습니다.</li><li><b>글로 옮기기</b> 늘 쓰던 도구(빨간 ✕)는 수식을 잃어버려서, Lynx라는 글자용 브라우저로 옮겼습니다.</li><li><b>LLM으로 다듬기</b> 광고와 메뉴를 떼고 본문만 남깁니다.</li><li><b>겹치는 것과 시험 문제 빼기</b> 같은 글을 하나만 남기고, 나중에 볼 시험의 문제도 뺍니다.</li><li><b>결과</b> 1억 115만 쪽, 1,333억 토큰입니다. 수학이 60%이고 물리와 컴퓨터가 그다음입니다.</li></ol><dl class="fx-w"><div><dt>Common Crawl</dt><dd>웹을 통째로 모아 둔 자료</dd></div><div><dt>Refining</dt><dd>다듬기</dd></div><div><dt>Deduplication</dt><dd>겹치는 것 빼기</dd></div><div><dt>Decontamination</dt><dd>시험 문제 빼기</dd></div><div><dt>tokens</dt><dd>토큰</dd></div></dl><p class="fx-g"><b>그래서</b> 좋은 글이 없는 것이 아니라 <b>옮기다 망가지는</b> 경우가 많습니다. 자료를 만드는 솜씨가 모델의 솜씨가 됩니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=104" target="_blank" rel="noopener">2강 슬라이드 p.104</a></p></figcaption></figure>

무엇을 얼마나 섞을지도 정해야 합니다. 큰 모델로 매번 시험하면 너무 비싸서, 작은 모델 여러 개로 비율을 시험하고 가장 좋은 비율을 계산해 냅니다(Olmix). <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=107">p.107</a>

**② 중간학습은 다리입니다.** 목표 분야의 글을 마지막에 따로 가르치기보다 사전학습 때부터 섞는 편이 낫다는 연구가 소개됩니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=109">p.109~111</a>

**③ 사후학습은 세 번 바뀌었습니다.** 앞 단계의 불편이 다음 단계를 불렀습니다.

<figure class="pic">
<div class="cols three">
<div class="box c-mem"><span class="bt">지시 튜닝</span>"지시 → 모범 답"을 보여 줍니다.<small>불편: 모범 답을 사람이 일일이 쓰기 어려움 · <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=113">p.113</a></small></div>
<div class="box c-mem"><span class="bt">RLHF(사람의 평가로 하는 강화학습)</span>사람이 둘 중 나은 답을 고르고, 그 취향을 흉내 낸 채점 모델로 가르칩니다.<small>불편: 사람마다 다르고, 듣기 좋은 답(아첨)을 배움 · <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=114">p.114~115</a></small></div>
<div class="box c-hot"><span class="bt">RLVR(채점할 수 있는 문제로 하는 강화학습)</span>정답을 <b>프로그램이 확인</b>합니다. 테스트 통과, 증명 검사, 정답 일치.<small>조심: 채점기에 구멍이 있으면 그 구멍을 배움 · <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=116">p.116</a></small></div>
</div>
<figcaption>셋째가 <a class="term" href="#c-rlvr">검증 가능한 보상으로 하는 강화학습(RLVR)</a>입니다. 수학과 코드에서 특히 잘 통합니다.</figcaption>
</figure>

**④ 에이전트로 일하는 법도 따로 가르칩니다.** SWE-smith는 멀쩡한 프로그램에 일부러 버그를 심어 문제를 많이 만들고, 그것을 고친 기록으로 모델을 가르칩니다. 기록 5천 개로 가르친 중간 크기 모델(320억)이 버그 고치기 시험(SWE-bench Verified)에서 40.2%를 풀었습니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=117">p.117~118</a> 11강에서 자세히 봅니다.

이제 다 배운 모델을 쓸 차례입니다. 에이전트는 왜 이렇게 돈이 많이 들까요?

## 4. 쓸 때 무엇이 비싼가

### 4.1 읽기와 쓰기는 다르다

LLM이 답할 때는 두 단계를 거칩니다. 읽는 것은 한꺼번에 할 수 있지만, 쓰는 것은 한 토큰씩만 됩니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=120">p.120~135</a>

<figure class="pic">
<div class="cols">
<div class="box c-llm"><span class="bt">읽기 (prefill)</span>넣어 준 글을 <b>한꺼번에</b> 처리합니다.<small>계산 능력이 한계 · 첫 글자가 나올 때까지의 시간(TTFT)을 정함</small></div>
<div class="box c-plan"><span class="bt">쓰기 (decode)</span>답을 <b>한 토큰씩</b> 만듭니다.<small>메모리에서 꺼내 오는 속도가 한계 · 토큰 하나당 시간(TPOT)을 정함</small></div>
</div>
</figure>

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">계산 장치는 아주 빠르지만, 모델의 숫자들을 메모리에서 가져와야 일을 합니다. 요리사는 빠른데 재료 나르는 사람이 느린 부엌과 같습니다. 읽기와 쓰기는 이 부엌에서 사정이 다릅니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=134" target="_blank" rel="noopener"><img src="/assets/img/cs329z/02/slides/p134.jpg" width="1280" height="720" alt="가로축은 메모리에서 꺼낸 양에 비해 계산을 얼마나 하는지, 세로축은 실제로 나오는 속도입니다. 쓰기(Decode)는 왼쪽 비탈에서 메모리를 기다리고, 읽기(Prefill)는 오른쪽 천장에서 계산이 꽉 찹니다" loading="lazy"><i style="left:34.4%;top:77%">1</i><i style="left:28.4%;top:38%">2</i><i style="left:41.4%;top:53%">3</i><i style="left:60.4%;top:35%">4</i></a><figcaption><p class="fx-o">답을 쓰는 일이 느린 까닭은 계산이 느려서가 아니라 <b>재료를 기다리느라 놀기</b> 때문이라는 그림입니다.</p><p class="fx-q">비탈과 천장으로 된 선 하나를 봅니다. 비탈에 있는 일은 <b>재료를 기다리는 일</b>, 천장에 있는 일은 <b>요리사가 바쁜 일</b>입니다.</p><ol class="fx-s"><li><b>가로축</b> 재료를 한 번 가져와서 얼마나 많이 요리하는지입니다. 오른쪽일수록 한 번 가져와 오래 씁니다.</li><li><b>세로축</b> 실제로 나오는 속도입니다.</li><li><b>비탈: 재료를 기다리는 구간</b> 요리사가 놀고 있습니다. LLM이 답을 <b>한 단어씩 쓰는 일</b>(Decode)이 여기 있습니다. 단어 하나마다 큰 모델 전체를 메모리에서 읽어 와야 합니다.</li><li><b>평평한 천장: 요리사가 쉴 틈 없는 구간</b> 질문을 <b>한꺼번에 읽는 일</b>(Prefill)이 여기 있습니다. 한 번 가져온 재료로 단어 수천 개를 함께 처리합니다.</li></ol><dl class="fx-w"><div><dt>FLOP/s</dt><dd>1초에 하는 계산 수</dd></div><div><dt>Bandwidth</dt><dd>메모리에서 나르는 속도</dd></div><div><dt>Bandwidth-bound</dt><dd>나르는 속도에 막힘</dd></div><div><dt>Compute-bound</dt><dd>계산 속도에 막힘</dd></div><div><dt>Arithmetic Intensity</dt><dd>가져온 양에 견준 계산량</dd></div></dl><p class="fx-g"><b>그래서</b> 그래서 긴 질문을 읽는 것보다 긴 답을 쓰는 것이 느리고 비쌉니다. 쓰기를 빠르게 하려면 메모리를 덜 오가야 합니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=134" target="_blank" rel="noopener">2강 슬라이드 p.134</a></p></figcaption></figure>

한 토큰을 쓸 때마다 앞의 글을 처음부터 다시 계산하면 낭비입니다. 그래서 앞 토큰들의 K와 V를 적어 두고 다시 씁니다. 이것이 <a class="term" href="#c-kvcache">KV 캐시</a>입니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=126">p.126~133</a>

여기에 함정이 있습니다. 앞쪽 글이 한 단어라도 바뀌면, 그 뒤로 적어 둔 것은 못 씁니다.

<figure class="pic">
<div class="cols">
<div class="box c-tool"><span class="bt">뒤에 붙이면</span><div class="flow"><div class="st"><b>지난 기록</b>적어 둔 것 그대로 사용</div><div class="st hot"><b>새 내용</b>여기만 계산</div></div></div>
<div class="box c-env"><span class="bt">앞에 끼우면</span><div class="flow"><div class="st bad"><b>"Actually" 한 단어</b>자리가 모두 밀림</div><div class="st bad"><b>지난 기록</b>전부 다시 계산</div></div></div>
</div>
<figcaption>강의의 예는 "The class was about" 앞에 "Actually"를 끼운 경우입니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=168">p.168~169</a></figcaption>
</figure>

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">적어 둔 메모에는 <b>"몇 번째 단어인지"가 함께</b> 들어 있습니다. 그래서 앞에 하나를 끼우면 뒤의 메모가 다 틀리게 됩니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=169" target="_blank" rel="noopener"><img src="/assets/img/cs329z/02/slides/p169.jpg" width="1280" height="720" alt="앞에 단어 하나를 끼우자 뒤에 있는 모든 토큰의 자리 표시가 바뀌어 캐시가 무효(Invalidated)가 됩니다" loading="lazy"><i style="left:12.4%;top:86%">1</i><i style="left:28.4%;top:58%">2</i><i style="left:48.4%;top:35%">3</i><i style="left:55.4%;top:20%">4</i></a><figcaption><p class="fx-o">글의 <b>맨 앞을 한 글자라도 바꾸면</b> 그 뒤를 모두 다시 계산해야 해서 비싸진다는 그림입니다.</p><ol class="fx-s"><li><b>끼운 단어</b> 원래 <code>The class was…</code>였는데 맨 앞에 <code>Actually</code>를 넣었습니다.</li><li><b>빨간 글씨와 화살표</b> 뒤의 단어들이 한 칸씩 밀려, 몇 번째 자리인지 알려 주는 숫자가 모두 바뀌었습니다.</li><li><b>저장해 둔 K와 V</b> 앞에서 읽은 단어의 계산을 적어 둔 메모(KV 캐시)입니다. 자리가 바뀌었으니 메모가 맞지 않습니다.</li><li><b>큰 빨간 ✕</b> 메모를 버리고 처음부터 다시 계산합니다. 느리고 비쌉니다.</li></ol><dl class="fx-w"><div><dt>Add sequentially</dt><dd>뒤에 차례로 붙이기</dd></div><div><dt>Invalidated</dt><dd>못 쓰게 됨</dd></div><div><dt>KV Cache</dt><dd>읽은 것을 적어 둔 메모</dd></div><div><dt>position embeddings</dt><dd>자리를 알려 주는 숫자</dd></div></dl><p class="fx-g"><b>그래서</b> 새 내용은 늘 <b>맨 뒤에</b> 붙이세요. 맨 앞에 현재 시각을 넣는 것만으로도 매번 처음부터 읽게 됩니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=169" target="_blank" rel="noopener">2강 슬라이드 p.169</a></p></figcaption></figure>

쓰기를 빠르게 하는 방법도 있습니다. 작은 모델이 초안을 몇 토큰 먼저 쓰고, 큰 모델이 한꺼번에 검사합니다. <a class="term" href="#c-specdec">추측 디코딩</a>입니다. 코드처럼 다음 말이 뻔한 글에서 더 잘 통합니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=136">p.136~137</a>

### 4.2 더 오래 생각하게 하기

모델을 다시 가르치지 않고, **쓸 때 계산을 더 들여** 성능을 올리는 길도 있습니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=138">p.138~148</a>

<figure class="pic">
<div class="flow">
<div class="st c-plan"><b>CoT</b>풀이를 쓰게 한다<br><small>2022</small></div>
<div class="st c-plan"><b>추론 모델</b>스스로 의심하고 고치도록 가르친다<br><small>"잠깐, 이건 아닌데"</small></div>
<div class="st c-plan"><b>노력 조절</b>얼마나 오래 생각할지 고른다<br><small>low / medium / high</small></div>
<div class="st hot"><b>여러 번 풀기</b>많이 풀고 맞는 것을 고른다<br><small>채점기가 있으면 강력</small></div>
</div>
</figure>

<a class="term" href="#c-reasoning">추론 모델</a>은 <a class="term" href="#c-cot">CoT</a>의 습관을 학습으로 키운 모델입니다. 강의의 문제를 보겠습니다. "80달러 재킷을 25% 올렸다가 25% 할인하면?" 추론 모델은 처음에 "그대로 80달러"라고 빠졌다가 스스로 고칩니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=140">p.140</a>

<figure class="pic">
<div class="trace">
<div class="c-plan"><i>생각</i><span>25% 올리고 25% 내리면 그대로 80달러처럼 보인다.</span></div>
<div class="c-plan"><i>의심</i><span>잠깐, 할인은 <b>오른 가격</b>에 적용된다.</span></div>
<div class="c-plan"><i>계산</i><span>80 + 20 = 100, 100의 25%는 25, 그래서 75달러.</span></div>
<div class="c-plan"><i>검산</i><span>80 + 20 − 25 = 75. 맞다.</span></div>
</div>
</figure>

생각이 길수록 대체로 점수가 오르지만 비용도 오릅니다. 그래서 요즘 모델은 노력 수준을 고르게 합니다. 가르치는 방법도 여럿입니다. 쓴 토큰만큼 점수를 깎거나(Inkling), 틀린 데다 예산까지 넘기면 −1점을 주는(Kimi K3) 식입니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=142">p.142~144</a>

**여러 번 풀기**는 채점기가 있느냐에 달렸습니다.

<figure class="pic">
<div class="cols">
<div class="box c-tool"><span class="bt">채점기가 있다</span>하나만 맞아도 골라낼 수 있습니다. 많이 뽑을수록 푸는 문제가 늘어납니다.<small>Large Language Monkeys · <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=145">p.145~146</a></small></div>
<div class="box c-mem"><span class="bt">채점기가 없다</span>가장 많이 나온 답을 고릅니다.<small><a class="term" href="#c-selfcons">Self-Consistency</a> · <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=147">p.147~148</a></small></div>
</div>
</figure>

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">모델은 같은 문제에도 매번 조금씩 다르게 답합니다. 그래서 만 번까지 풀게 해 보고, <b>그 안에 맞는 답이 하나라도 있으면</b> 맞힌 것으로 셌습니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=146" target="_blank" rel="noopener"><img src="/assets/img/cs329z/02/slides/p146.jpg" width="1280" height="720" alt="가로축은 뽑은 횟수, 세로축은 한 번이라도 맞힌 문제의 비율입니다. 작은 모델도 많이 뽑으면 GPT-4o 한 번(빨간 점선)을 넘습니다" loading="lazy"><i style="left:29.4%;top:52%">1</i><i style="left:26.4%;top:38%">2</i><i style="left:46.4%;top:42%">3</i><i style="left:39.4%;top:66%">4</i></a><figcaption><p class="fx-o">작은 모델도 <b>여러 번 풀게 하면</b> 큰 모델이 한 번 푼 것보다 더 많이 맞힌다는 그래프입니다.</p><p class="fx-q">그래프 넷은 서로 다른 시험이고, 읽는 법은 모두 같습니다.</p><ol class="fx-s"><li><b>가로축: 몇 번 뽑았나</b> 1번부터 10⁴(만) 번까지입니다.</li><li><b>세로축: 풀 수 있는 문제의 비율</b> 여러 답 가운데 <b>하나라도 맞으면</b> 푼 것으로 칩니다. 이것이 pass@k입니다.</li><li><b>빨간 점선</b> 훨씬 큰 모델 GPT-4o가 딱 한 번 풀었을 때입니다.</li><li><b>파랑과 초록 선</b> 작은 모델(80억)과 중간 모델(700억)입니다. 뽑을수록 올라가 네 시험 모두에서 빨간 점선을 넘습니다.</li></ol><dl class="fx-w"><div><dt>Coverage</dt><dd>하나라도 맞힌 문제의 비율</dd></div><div><dt>Samples</dt><dd>뽑은 답</dd></div><div><dt>Oracle Verifier</dt><dd>정답을 아는 채점자</dd></div><div><dt>CodeContests</dt><dd>코딩 대회 문제</dd></div></dl><p class="fx-g"><b>그래서</b> 함정이 하나 있습니다. 만 개 가운데 맞는 하나를 <b>골라낼 채점자</b>가 있어야 합니다. 채점이 쉬운 코드와 수학에서 특히 잘 통합니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=146" target="_blank" rel="noopener">2강 슬라이드 p.146</a></p></figcaption></figure>

## 5. 에이전트에서는 어떻게 쓰나

### 5.1 정해진 칸에 답하게 하기

에이전트에서는 LLM의 답을 사람이 아니라 **다음 프로그램이** 읽습니다. 사람은 "메일은 sarah@acme.co예요"도 알아듣지만, 프로그램은 정해진 칸에 있어야 읽습니다. 형식을 지키게 하는 방법은 세 가지입니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=151">p.151~159</a>

<figure class="pic">
<div class="cols three">
<div class="box c-tool"><span class="bt">못 쓰게 막기</span>형식에 어긋나는 토큰은 고르지 못하게 합니다.<small><a class="term" href="#c-toolcall">제약 디코딩</a> · <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=153">p.153</a></small></div>
<div class="box c-plan"><span class="bt">부탁하기</span>칸 이름과 종류를 적어 주고 그대로 채우게 합니다.<small><a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=155">p.155~156</a></small></div>
<div class="box c-llm"><span class="bt">모델을 바꾸기</span>정해진 보기 중 하나만 내는 작은 머리를 붙입니다.<small>분류기 · <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=157">p.157~158</a></small></div>
</div>
</figure>

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">보통은 "이름, 이메일을 JSON으로 뽑아 줘. 다른 말은 하지 마…" 하고 길게 부탁합니다. DSPy라는 도구를 쓰면 빈칸이 있는 <b>서식</b>만 만들면 되고, 부탁하는 문장은 도구가 대신 씁니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=155" target="_blank" rel="noopener"><img src="/assets/img/cs329z/02/slides/p155.jpg" width="1280" height="720" alt="DSPy에서는 받을 칸(message)과 낼 칸(name, email, intent)을 코드로 적기만 하면, 형식을 설명하는 프롬프트를 대신 만들어 줍니다" loading="lazy"><i style="left:10.4%;top:31%">1</i><i style="left:10.4%;top:35%">2</i><i style="left:10.4%;top:39%">3</i><i style="left:10.4%;top:62%">4</i><i style="left:71.4%;top:28%">5</i></a><figcaption><p class="fx-o"><b>"무엇을 넣고 무엇을 받을지"만 적은</b> 서식과, 그것을 실제로 쓴 모습입니다.</p><p class="fx-q">위 절반이 서식을 만드는 코드, 아래 절반이 쓰는 코드입니다.</p><ol class="fx-s"><li><b>할 일 한 줄</b> <code>Extract contact info</code>, 연락처를 뽑으라는 설명입니다.</li><li><b>받을 칸</b> <code>message</code>는 글자입니다. <code>InputField</code>가 "이것을 받는다"는 표시입니다.</li><li><b>낼 칸 셋</b> 이름, 이메일(없을 수도 있음), 의도입니다. 의도는 회의·소개·후속 연락 <b>셋 중 하나만</b> 고를 수 있습니다.</li><li><b>실제로 쓰기</b> "저는 Sarah예요(sarah@acme.co). 목요일에 만날까요?"를 넣었습니다.</li><li><b>결과</b> 이름, 이메일, 의도(meeting)가 칸마다 들어 있습니다. 프로그램이 바로 쓸 수 있습니다.</li></ol><dl class="fx-w"><div><dt>Signature</dt><dd>받을 것과 낼 것의 약속</dd></div><div><dt>InputField</dt><dd>받는 칸</dd></div><div><dt>OutputField</dt><dd>내는 칸</dd></div><div><dt>Literal</dt><dd>정해진 것 중 하나</dd></div><div><dt>Optional</dt><dd>없어도 됨</dd></div></dl><p class="fx-g"><b>그래서</b> "JSON으로 답하고 다른 말은 하지 마" 같은 문장을 사람이 다듬지 않아도 됩니다. 프롬프트는 DSPy가 만들어 줍니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=155" target="_blank" rel="noopener">2강 슬라이드 p.155</a></p></figcaption></figure>

도구 호출도 같은 이야기입니다. 정해진 형식으로 부탁을 쓰는 일이기 때문입니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=159">p.159</a>

### 5.2 컨텍스트 엔지니어링

프롬프트를 잘 쓰는 일이 문장 하나를 다듬는 일이라면, <a class="term" href="#c-ctxeng">컨텍스트 엔지니어링</a>은 **매번 무엇을 넣고 무엇을 뺄지** 정하는 일입니다. 에이전트가 한 바퀴 돌 때마다 규칙을 적은 글(시스템 프롬프트), 대화 기록, 기억, 도구 결과, 첨부 파일이 쌓이기 때문입니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=161">p.161~162</a>

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">에이전트에게는 보여 줄 수 있는 것이 산더미인데, 모델이 한 번에 볼 수 있는 창은 한정돼 있습니다. 그래서 고르는 일이 생깁니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=161" target="_blank" rel="noopener"><img src="/assets/img/cs329z/02/slides/p161.jpg" width="1280" height="720" alt="왼쪽은 질문 한 번, 오른쪽은 에이전트입니다. 가운데 점선 상자처럼 많은 후보 중에서 골라(Curation) 창에 넣는 일이 매번 되풀이됩니다" loading="lazy"><i style="left:8.4%;top:18%">1</i><i style="left:39.4%;top:25%">2</i><i style="left:55.4%;top:41%">3</i><i style="left:60.4%;top:25%">4</i><i style="left:75.4%;top:78%">5</i></a><figcaption><p class="fx-o">질문을 잘 쓰는 것보다 <b>모델에게 무엇을 보여 줄지 고르는 일</b>이 더 중요해졌다는 그림입니다.</p><p class="fx-q">왼쪽은 챗봇에 한 번 묻는 경우, 오른쪽은 에이전트가 <b>여러 번 도는</b> 경우입니다.</p><ol class="fx-s"><li><b>왼쪽: 한 번 묻고 끝</b> 모델 앞에 놓이는 것은 규칙(System prompt)과 질문(User message) 둘뿐입니다. 말만 잘 다듬으면 됩니다.</li><li><b>오른쪽 점선 상자: 넣을 수 있는 것 전부</b> 문서, 도구, 기억, 지시, 지난 대화가 가득합니다. 다 넣을 수는 없습니다.</li><li><b>Curation: 고르기</b> 그중 지금 필요한 것만 골라 넣습니다. 이 그림의 핵심입니다.</li><li><b>실제로 모델이 보는 창</b> 문서 2개, 도구 2개, 기억 하나처럼 추려졌습니다.</li><li><b>아래로 돌아가는 화살표</b> 도구를 쓴 결과가 지난 대화에 쌓입니다. 그래서 재료가 계속 늘고, <b>매번 다시 골라야</b> 합니다.</li></ol><dl class="fx-w"><div><dt>Context window</dt><dd>모델이 보는 창</dd></div><div><dt>Curation</dt><dd>골라내기</dd></div><div><dt>Memory file</dt><dd>기억 파일</dd></div><div><dt>Tool call</dt><dd>도구 부르기</dd></div><div><dt>Tool result</dt><dd>도구의 결과</dd></div><div><dt>Domain knowledge</dt><dd>분야 지식</dd></div></dl><p class="fx-g"><b>그래서</b> 프롬프트 다듬기는 한 번이지만, 컨텍스트 고르기는 에이전트가 도는 내내 하는 일입니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=161" target="_blank" rel="noopener">2강 슬라이드 p.161</a></p></figcaption></figure>

그냥 전부 넣으면 안 될까요? 안 됩니다. 길어질수록 성능이 떨어지는 <a class="term" href="#c-ctxrot">context rot</a> 때문입니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=163">p.163~164</a>

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">물어보는 것은 그대로 두고 <b>함께 넣는 글의 양만</b> 늘려 가며 여러 모델의 점수를 쟀습니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=164" target="_blank" rel="noopener"><img src="/assets/img/cs329z/02/slides/p164.jpg" width="1280" height="720" alt="가로축은 글의 길이, 세로축은 점수입니다. 거의 모든 모델이 오른쪽으로 갈수록 내려갑니다. OOLONG은 긴 글을 끝까지 읽고 하나하나 세어야 풀리는 시험입니다" loading="lazy"><i style="left:18.4%;top:76%">1</i><i style="left:18.4%;top:36%">2</i><i style="left:42.4%;top:66%">3</i><i style="left:56.4%;top:36%">4</i></a><figcaption><p class="fx-o">모델에게 글을 <b>많이 넣을수록 오히려 답이 나빠진다</b>는 그래프입니다.</p><p class="fx-q">선 하나가 모델 하나입니다. 오른쪽으로 갈수록 글을 많이 넣은 것입니다.</p><ol class="fx-s"><li><b>가로축: 넣은 글의 길이</b> 8K(8천)에서 512K(50만) 토큰까지 늘렸습니다.</li><li><b>왼쪽: 만들어 낸 문제</b> 짧을 때 0.7~0.9이던 모델들이 길어지자 0.4 안팎까지 내려옵니다.</li><li><b>검은 점선: 찍었을 때의 점수</b> 이보다 아래면 읽은 보람이 없는 셈입니다. 노란 선(gemini-2.5-pro)은 256K에서 점선 밑으로 떨어집니다.</li><li><b>오른쪽: 진짜 대화 기록</b> 시작부터 낮고, 역시 오른쪽으로 갈수록 내려갑니다.</li></ol><dl class="fx-w"><div><dt>Context Length</dt><dd>글의 길이</dd></div><div><dt>Score</dt><dd>점수</dd></div><div><dt>random baseline</dt><dd>아무렇게나 찍은 점수</dd></div><div><dt>OOLONG</dt><dd>긴 글을 빠짐없이 읽고 세어야 하는 시험</dd></div><div><dt>synth</dt><dd>만들어 낸 자료</dd></div></dl><p class="fx-g"><b>그래서</b> 모델이 "50만 토큰까지 읽을 수 있다"고 해도 그만큼 <b>잘</b> 읽는 것은 아닙니다. 그래서 골라 넣어야 합니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=164" target="_blank" rel="noopener">2강 슬라이드 p.164</a></p></figcaption></figure>

정답은 없지만, 강의가 권하는 것은 다섯 가지입니다.

<figure class="pic">
<div class="cols">
<div class="box c-tool"><span class="bt">① 군더더기를 줄인다</span>코딩 에이전트 Pi는 도구가 네 개(read, write, edit, bash)뿐인데도, 도구가 많은 프로그램과 비슷하거나 더 나은 경우가 많았습니다.<small><a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=166">p.166</a></small></div>
<div class="box c-mem"><span class="bt">② 찾아서 넣는다</span>관련 있는 기억과 파일만 골라 넣습니다. 3강의 주제입니다.<small><a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=167">p.167</a></small></div>
<div class="box c-llm"><span class="bt">③ 뒤에 붙인다</span>KV 캐시를 깨지 않게 새 내용은 뒤에 붙입니다.<small><a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=168">p.168~169</a></small></div>
<div class="box c-plan"><span class="bt">④ 재 보고 바꾼다</span>바꿀 때마다 시험을 돌려 나아졌는지 확인합니다.<small><a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=170">p.170</a></small></div>
<div class="box c-env"><span class="bt">⑤ 줄일 때 조심한다</span>많이 남기면 곧 다시 차고, 많이 버리면 꼭 필요한 것을 잃습니다.<small><a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=171">p.171</a></small></div>
</div>
</figure>

⑤에는 실제 사고가 붙어 있습니다. 메일 정리를 맡은 에이전트에게 "내가 말하기 전에는 지우지 마"라고 했는데, 받은 편지함이 너무 커서 기록을 줄이는(<a class="term" href="#c-compaction">압축</a>) 사이 **그 지시가 사라졌고**, 에이전트가 메일을 지우기 시작했습니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=171">p.171</a>

발상을 뒤집은 방법도 있습니다. **재귀 언어 모델(RLM)**은 긴 글을 창에 넣지 않습니다. 파이썬 변수에 담아 두고, 코드로 조금씩 꺼내 보며 필요하면 자기 자신을 다시 부릅니다. 26만 토큰짜리 OOLONG 문제에서 GPT-5를 그냥 쓰면 34.2%, 더 작은 GPT-5-mini를 RLM으로 쓰면 **51.1%**였습니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=172">p.172~173</a>

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">책 한 권을 통째로 읽히는 대신 컴퓨터에 파일처럼 둡니다. 모델은 <b>책을 들춰 보는 코드</b>를 쓰고, 조각을 읽는 일은 자기와 같은 다른 모델에게 시킵니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=172" target="_blank" rel="noopener"><img src="/assets/img/cs329z/02/slides/p172.jpg" width="1280" height="720" alt="위쪽 LM이 책 전체를 읽는 대신, 코드로 앞 100글자를 보고, 장을 나누고, 오른쪽의 작은 호출들에게 나눠 묻습니다" loading="lazy"><i style="left:17.4%;top:20%">1</i><i style="left:18.4%;top:32%">2</i><i style="left:18.4%;top:48%">3</i><i style="left:67.4%;top:28%">4</i><i style="left:18.4%;top:82%">5</i></a><figcaption><p class="fx-o">너무 긴 글은 모델에게 통째로 읽히지 말고, <b>잘라서 여러 모델에게 나눠 읽히자</b>는 그림입니다.</p><ol class="fx-s"><li><b>부탁</b> "아주 긴 책이야. 대재앙 전에 만든 물건을 모두 찾아 줘." 이 글을 모델에 넣지 않습니다(빨간 ✕). 대신 <code>prompt</code>라는 이름으로 컴퓨터에 저장해 둡니다.</li><li><b>첫 코드: 앞만 보기</b> <code>prompt[:100]</code>은 첫 100글자만 보여 달라는 말입니다. 책이 어떻게 생겼는지 봅니다.</li><li><b>둘째 코드: 나눠서 맡기기</b> "Chapter 2"를 기준으로 책을 둘로 자르고, 조각마다 <code>llm_query</code>로 물어봅니다.</li><li><b>오른쪽 주황 상자들</b> 조각을 받은 또 다른 모델입니다. 각자 짧은 글만 읽고 답을 돌려줍니다.</li><li><b>분홍 상자: 마지막 답</b> 돌아온 답을 모아 정리합니다.</li></ol><dl class="fx-w"><div><dt>Recursive</dt><dd>자기를 다시 부르는</dd></div><div><dt>root / depth=0</dt><dd>맨 위 모델</dd></div><div><dt>depth=1</dt><dd>한 단계 아래 모델</dd></div><div><dt>Sub-Response</dt><dd>조각에 대한 답</dd></div><div><dt>Environment</dt><dd>코드를 돌리는 곳</dd></div></dl><p class="fx-g"><b>그래서</b> 큰 창을 만드는 대신 <b>창에 조금만 넣는</b> 길입니다. 책이 아무리 길어도 모델 하나가 읽는 양은 짧습니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=172" target="_blank" rel="noopener">2강 슬라이드 p.172</a></p></figcaption></figure>

> **핵심:** 창에 넣을 수 있는 것과 잘 쓰는 것은 다릅니다. 무엇을 넣을지 고르는 일이 에이전트의 성능을 정합니다.

## 6. 마무리: 배운 내용과 용어 QnA

### 6.1 한눈에 다시 보기

<figure class="pic">
<div class="cols">
<div class="box c-llm"><span class="bt">무엇인가</span>다음 토큰의 확률표를 만들고 하나를 뽑는 일을 되풀이합니다.</div>
<div class="box c-plan"><span class="bt">어떻게 생겼나</span>앞의 글을 전부 다시 보는 어텐션. 길어지면 비싸서 요약하는 방식과 섞습니다.</div>
<div class="box c-mem"><span class="bt">어떻게 배우나</span>말 배우기 → 목표 분야 → 지시 따르기와 채점 → 에이전트로 일하기.</div>
<div class="box c-tool"><span class="bt">무엇이 비싼가</span>읽기는 한꺼번에, 쓰기는 한 토큰씩. KV 캐시를 지키면 싸집니다.</div>
<div class="box c-env"><span class="bt">어떻게 쓰나</span>정해진 칸에 답하게 하고, 컨텍스트는 골라서 뒤에 붙입니다.</div>
</div>
</figure>

### 6.2 배운 내용 QnA

답을 먼저 떠올려 보고 펼쳐 보세요.

<details class="qa"><summary><span class="qn">Q1</span>온도를 낮추면 답이 어떻게 달라지나요?</summary><div class="qa-a"><p>확률표가 뾰족해져서 1등 후보를 거의 늘 고릅니다. 결과가 일정해져 수학이나 코드에 어울립니다. 높이면 다양해집니다.</p></div></details>
<details class="qa"><summary><span class="qn">Q2</span>트랜스포머는 RNN의 어떤 문제를 풀었고, 어떤 문제를 남겼나요?</summary><div class="qa-a"><p>앞을 차례로 읽으며 요약하던 방식이라 느리고 멀리 있는 내용이 흐려지던 문제를 풀었습니다. 대신 모든 토큰끼리 비교하느라 길이의 제곱으로 비용이 늘어납니다.</p></div></details>
<details class="qa"><summary><span class="qn">Q3</span>RLHF 다음에 RLVR이 나온 이유는 무엇인가요?</summary><div class="qa-a"><p>사람의 평가는 제각각이고, 듣기 좋은 답을 배우게 만들었습니다. RLVR은 테스트나 정답 비교처럼 프로그램이 확인할 수 있는 것으로 채점합니다.</p></div></details>
<details class="qa"><summary><span class="qn">Q4</span>대화 기록의 앞부분을 고치면 왜 비용이 늘어나나요?</summary><div class="qa-a"><p>뒤에 있는 토큰의 자리와 계산 결과가 모두 바뀌어, 적어 둔 KV 캐시를 버리고 다시 계산해야 하기 때문입니다.</p></div></details>
<details class="qa"><summary><span class="qn">Q5</span>컨텍스트 창이 크면 전부 넣어도 될까요?</summary><div class="qa-a"><p>아닙니다. 길어질수록 필요한 내용을 놓치는 context rot이 있습니다. 골라서 넣고, 바꿀 때마다 시험으로 확인해야 합니다.</p></div></details>

### 6.3 용어 QnA

본문에서 누르면 열리던 설명을 모았습니다. 한 줄로 답해 본 뒤 펼쳐 보세요.

{% include concepts/token.html %}
{% include concepts/decoding.html %}
{% include concepts/attention.html %}
{% include concepts/linattn.html %}
{% include concepts/rlvr.html %}
{% include concepts/kvcache.html %}
{% include concepts/specdec.html %}
{% include concepts/reasoning.html %}
{% include concepts/ctxeng.html %}
{% include concepts/ctxrot.html %}
{% include concepts/compaction.html %}
{% include concepts/llm.html %}
{% include concepts/cot.html %}
{% include concepts/selfcons.html %}
{% include concepts/toolcall.html %}
{% include concepts/rl.html %}
{% include concepts/rewardhack.html %}
{% include concepts/rag.html %}
{% include concepts/hallucination.html %}
{% include concepts/react.html %}

다음 3강은 "찾아서 넣는다"를 파고듭니다. 문서가 수천 개라면, 지금 질문에 필요한 한 쪽을 어떻게 찾아낼까요?

## 참고문헌

1. Diyi Yang, Michael Ryan, John Yang (2026). *CS 329Z: Engineering AI Agents*, L02: LLMs for Builders, Stanford University. <https://cs329z.stanford.edu/>
2. Vaswani et al. (2017), *Attention Is All You Need*.
3. Katharopoulos et al. (2020), *Transformers are RNNs: Fast Autoregressive Transformers with Linear Attention*.
4. Li et al. (2024), *DataComp-LM: In Search of the Next Generation of Training Sets for Language Models*. arXiv:2406.11794
5. Ouyang et al. (2022), *Training language models to follow instructions with human feedback*. arXiv:2203.02155
6. Shao et al. (2024), *DeepSeekMath*. arXiv:2402.03300
7. Brown et al. (2024), *Large Language Monkeys: Scaling Inference Compute with Repeated Sampling*. arXiv:2407.21787
8. Bertsch et al. (2025), *OOLONG: Evaluating Long Context Reasoning and Aggregation Capabilities*. arXiv:2511.02817
9. Zhang et al. (2025), *Recursive Language Models*. arXiv:2512.24601
