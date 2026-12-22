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
- 다음 말을 정할 때 앞의 글을 모두 돌아봅니다. 이것이 **어텐션**이고, 글이 길어지면 비싸지는 이유입니다.
- 많은 글로 말을 배우고(사전학습), 지시를 따르게 다듬고(사후학습), 요즘은 **정답을 자동으로 채점하며** 더 가르칩니다.
- 컨텍스트는 많이 넣을수록 좋은 게 아닙니다. **길어질수록 성능이 떨어지고**, 중간을 고치면 비용도 다시 듭니다.
</div>

1강에서 에이전트는 LLM을 반복문 안에 넣은 것이라고 했습니다. 이번에는 그 한가운데를 엽니다. 강의는 다섯 칸으로 나눕니다. **무엇인가 → 어떻게 생겼나 → 어떻게 배우나 → 쓸 때 무엇이 비싼가 → 에이전트에서는 어떻게 쓰나.**

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=2" target="_blank" rel="noopener"><img src="/assets/img/cs329z/02/slides/p002.jpg" width="1280" height="720" alt="LLM 기술을 층으로 쌓은 그림입니다. 이 수업(CS329Z)은 맨 위층에서 일하지만, 아래층을 조금 알아야 위층의 한계가 이해됩니다" loading="lazy"></a><figcaption>LLM 기술을 층으로 쌓은 그림입니다. 이 수업(CS329Z)은 맨 위층에서 일하지만, 아래층을 조금 알아야 위층의 한계가 이해됩니다 · 2강 슬라이드 p.2</figcaption></figure>

## 1. 언어 모델은 확률표다

<a class="term" href="#c-llm">LLM</a>에게 "The class was about"까지 보여 주면, 다음에 올 <a class="term" href="#c-token">토큰</a>마다 확률을 매깁니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=16">p.16</a>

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

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=20" target="_blank" rel="noopener"><img src="/assets/img/cs329z/02/slides/p020.jpg" width="1280" height="720" alt="같은 문장(&quot;피곤해서 ___ 할래&quot;)의 확률표를 온도만 바꿔 그렸습니다. 온도 0.1에서는 한 후보가 거의 전부이고, 2.0에서는 여러 후보가 비슷해집니다. 슬라이드는 &quot;확률을 T로 나눈다&quot;고 짧게 적었는데, 실제로는 확률로 바꾸기 전의 점수를 나눕니다(해설)" loading="lazy"></a><figcaption>같은 문장("피곤해서 ___ 할래")의 확률표를 온도만 바꿔 그렸습니다. 온도 0.1에서는 한 후보가 거의 전부이고, 2.0에서는 여러 후보가 비슷해집니다. 슬라이드는 "확률을 T로 나눈다"고 짧게 적었는데, 실제로는 확률로 바꾸기 전의 점수를 나눕니다(해설) · 2강 슬라이드 p.20</figcaption></figure>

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

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=62" target="_blank" rel="noopener"><img src="/assets/img/cs329z/02/slides/p062.jpg" width="1280" height="720" alt="맨 아래 빨간 상자가 트랜스포머입니다. BLEU는 번역 점수(높을수록 좋음), 오른쪽은 학습에 든 계산량(적을수록 좋음)입니다" loading="lazy"></a><figcaption>맨 아래 빨간 상자가 트랜스포머입니다. BLEU는 번역 점수(높을수록 좋음), 오른쪽은 학습에 든 계산량(적을수록 좋음)입니다 · 2강 슬라이드 p.62</figcaption></figure>

### 2.1 어텐션: 앞의 글에서 필요한 곳 보기

<a class="term" href="#c-attention">어텐션</a>은 도서관에서 책을 찾는 일과 비슷합니다(해설용 비유).

<figure class="pic">
<div class="flow">
<div class="st c-plan"><b>Q: 질문</b>지금 토큰이 찾는 것<br><small>"나는 무엇에 대한 말이지?"</small></div>
<div class="st c-env"><b>K: 이름표</b>앞의 토큰마다 붙은 이름표<br><small>질문과 얼마나 맞는지 점수를 매김</small></div>
<div class="st c-llm"><b>V: 내용</b>실제로 가져올 내용<br><small>점수가 높은 것을 많이 섞음</small></div>
<div class="st hot"><b>결과</b>문맥이 반영된 새 표현<br><small>다음 말 맞히기에 씀</small></div>
</div>
<figcaption>Q, K, V는 Query, Key, Value의 첫 글자입니다. 뒤에 올 말은 가려서 못 보게 합니다(causal mask). <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=35">p.35~41</a></figcaption>
</figure>

이것을 여러 벌 두어 저마다 다른 관점으로 보게 한 것이 **멀티 헤드**입니다. 어텐션과 작은 신경망(Feed Forward)을 한 블록으로 묶어 여러 층 쌓고, 맨 위에서 확률표로 바꾸면 요즘 LLM의 뼈대가 됩니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=43">p.43~59</a>

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=59" target="_blank" rel="noopener"><img src="/assets/img/cs329z/02/slides/p059.jpg" width="1280" height="720" alt="아래에서 위로 읽습니다. 단어가 숫자 목록이 되고 → 빨간 블록(어텐션 + Feed Forward)을 N번 지나고 → 맨 위에서 확률표가 됩니다" loading="lazy"></a><figcaption>아래에서 위로 읽습니다. 단어가 숫자 목록이 되고 → 빨간 블록(어텐션 + Feed Forward)을 N번 지나고 → 맨 위에서 확률표가 됩니다 · 2강 슬라이드 p.59</figcaption></figure>

### 2.2 길어지면 비싸다: 선형 어텐션

토큰마다 앞의 모든 토큰을 보니, 글이 2배 길어지면 볼 짝은 약 4배가 됩니다. 그래서 다 보는 대신 **요약표 하나를 계속 고쳐 쓰는** 방식이 나왔습니다. <a class="term" href="#c-linattn">선형 어텐션</a>입니다. RNN의 생각이 돌아온 셈입니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=63">p.63~82</a>

| | 전부 보는 어텐션 | 선형 어텐션 |
|---|---|---|
| 길이가 늘면 계산량은 | 제곱으로 늘어남 | 길이만큼만 늘어남 |
| 과거를 보는 법 | 모든 토큰을 직접 다시 봄 | 압축한 요약을 봄 |
| 메모리 | 길이만큼 계속 늘어남 | 일정함 |
| 긴 글에서 찾기 | 잘함 | 약함 |

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=83" target="_blank" rel="noopener"><img src="/assets/img/cs329z/02/slides/p083.jpg" width="1280" height="720" alt="빨간 선이 보통 어텐션, 검은 선이 선형 어텐션입니다. 왼쪽은 걸린 시간, 오른쪽은 메모리입니다. 글이 길어질수록 차이가 벌어집니다" loading="lazy"></a><figcaption>빨간 선이 보통 어텐션, 검은 선이 선형 어텐션입니다. 왼쪽은 걸린 시간, 오른쪽은 메모리입니다. 글이 길어질수록 차이가 벌어집니다 · 2강 슬라이드 p.83</figcaption></figure>

공짜는 아닙니다. 요약하면 세부가 사라집니다. 그래서 실제 모델은 둘을 섞습니다. 요약하는 층을 많이 두고, 몇 층마다 전부 다시 보는 층을 끼웁니다. 강의의 비교표에서 섞은 모델은 정보 찾기 점수가 **22.7에서 32.7로** 올랐고, 상식 문제 점수는 그대로였습니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=87">p.87~89</a>

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=90" target="_blank" rel="noopener"><img src="/assets/img/cs329z/02/slides/p090.jpg" width="1280" height="720" alt="섞어 쓰는 최신 예인 Kimi K3입니다. 초록 상자가 요약하는 층, 파란 상자가 전부 다시 보는 층입니다" loading="lazy"></a><figcaption>섞어 쓰는 최신 예인 Kimi K3입니다. 초록 상자가 요약하는 층, 파란 상자가 전부 다시 보는 층입니다 · 2강 슬라이드 p.90</figcaption></figure>

컨텍스트 길이의 한도는 구조 때문이 아니라 **학습할 때 본 길이** 때문입니다. 몇 번째 자리인지 알려 주는 표시를 그 길이까지만 배웠기 때문입니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=85">p.85</a>

> **핵심:** 앞을 전부 볼지, 요약해 들고 갈지의 줄다리기입니다. 이 줄다리기는 뒤에서 에이전트의 기록을 다룰 때 그대로 다시 나옵니다.

구조는 빈 그릇입니다. 여기에 무엇을 어떻게 채울까요?

## 3. 어떻게 배우나

### 3.1 틀린 만큼 고치기

배우는 방법은 "다음 말 맞히기" 연습입니다. 정답이 "how"인데 모델이 1.24%만 줬다면, 그만큼 벌점을 줍니다.

<figure class="pic">
<div class="flow">
<div class="st"><b>문제</b>"The class was about"</div>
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
<figcaption><a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=101">p.101~118</a></figcaption>
</figure>

**① 사전학습은 버리는 일이 절반입니다.** 웹에서 모은 글은 광고, 반복, 깨진 글투성이입니다. DCLM이라는 데이터는 거르고 거른 끝에 원래 문서의 **1.4%**만 남겼습니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=102">p.102~103</a>

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=103" target="_blank" rel="noopener"><img src="/assets/img/cs329z/02/slides/p103.jpg" width="1280" height="720" alt="왼쪽 끝이 모은 문서 전부, 오른쪽 끝 노란 상자가 남은 1.4%입니다. 가장 많이 빠지는 곳은 영어가 아닌 글을 거르는 단계(50.8%)입니다" loading="lazy"></a><figcaption>왼쪽 끝이 모은 문서 전부, 오른쪽 끝 노란 상자가 남은 1.4%입니다. 가장 많이 빠지는 곳은 영어가 아닌 글을 거르는 단계(50.8%)입니다 · 2강 슬라이드 p.103</figcaption></figure>

무엇을 얼마나 섞을지도 정해야 합니다. 큰 모델로 매번 시험하면 너무 비싸서, 작은 모델 여러 개로 비율을 시험하고 가장 좋은 비율을 계산해 냅니다(Olmix). <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=107">p.107</a>

**② 중간학습은 다리입니다.** 목표 분야의 글을 마지막에 따로 가르치기보다 사전학습 때부터 섞는 편이 낫다는 연구가 소개됩니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=109">p.109~111</a>

**③ 사후학습은 세 번 바뀌었습니다.** 앞 단계의 불편이 다음 단계를 불렀습니다.

<figure class="pic">
<div class="cols three">
<div class="box c-mem"><span class="bt">지시 튜닝</span>"지시 → 모범 답"을 보여 줍니다.<small>불편: 모범 답을 사람이 일일이 쓰기 어려움 · <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=113">p.113</a></small></div>
<div class="box c-mem"><span class="bt">RLHF</span>사람이 둘 중 나은 답을 고르고, 그 취향을 흉내 낸 채점 모델로 가르칩니다.<small>불편: 사람마다 다르고, 듣기 좋은 답(아첨)을 배움 · <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=114">p.114~115</a></small></div>
<div class="box c-hot"><span class="bt">RLVR</span>정답을 <b>프로그램이 확인</b>합니다. 테스트 통과, 증명 검사, 정답 일치.<small>조심: 채점기에 구멍이 있으면 그 구멍을 배움 · <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=116">p.116</a></small></div>
</div>
<figcaption>셋째가 <a class="term" href="#c-rlvr">검증 가능한 보상으로 하는 강화학습(RLVR)</a>입니다. 수학과 코드에서 특히 잘 통합니다.</figcaption>
</figure>

**④ 에이전트로 일하는 법도 따로 가르칩니다.** SWE-smith는 멀쩡한 프로그램에 일부러 버그를 심어 문제를 많이 만들고, 그것을 고친 기록으로 모델을 가르칩니다. 기록 5천 개로 가르친 32B 모델이 버그 고치기 시험(SWE-bench Verified)에서 40.2%를 풀었습니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=117">p.117~118</a> 11강에서 자세히 봅니다.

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

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=134" target="_blank" rel="noopener"><img src="/assets/img/cs329z/02/slides/p134.jpg" width="1280" height="720" alt="가로축은 메모리에서 꺼낸 양에 비해 계산을 얼마나 하는지, 세로축은 실제로 나오는 속도입니다. 쓰기(Decode)는 왼쪽 비탈에서 메모리를 기다리고, 읽기(Prefill)는 오른쪽 천장에서 계산이 꽉 찹니다" loading="lazy"></a><figcaption>가로축은 메모리에서 꺼낸 양에 비해 계산을 얼마나 하는지, 세로축은 실제로 나오는 속도입니다. 쓰기(Decode)는 왼쪽 비탈에서 메모리를 기다리고, 읽기(Prefill)는 오른쪽 천장에서 계산이 꽉 찹니다 · 2강 슬라이드 p.134</figcaption></figure>

한 토큰을 쓸 때마다 앞의 글을 처음부터 다시 계산하면 낭비입니다. 그래서 앞 토큰들의 K와 V를 적어 두고 다시 씁니다. 이것이 <a class="term" href="#c-kvcache">KV 캐시</a>입니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=126">p.126~133</a>

여기에 함정이 있습니다. 앞쪽 글이 한 단어라도 바뀌면, 그 뒤로 적어 둔 것은 못 씁니다.

<figure class="pic">
<div class="cols">
<div class="box c-tool"><span class="bt">뒤에 붙이면</span><div class="flow"><div class="st"><b>지난 기록</b>적어 둔 것 그대로 사용</div><div class="st hot"><b>새 내용</b>여기만 계산</div></div></div>
<div class="box c-env"><span class="bt">앞에 끼우면</span><div class="flow"><div class="st bad"><b>"Actually" 한 단어</b>자리가 모두 밀림</div><div class="st bad"><b>지난 기록</b>전부 다시 계산</div></div></div>
</div>
<figcaption>강의의 예는 "The class was about" 앞에 "Actually"를 끼운 경우입니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=168">p.168~169</a></figcaption>
</figure>

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=169" target="_blank" rel="noopener"><img src="/assets/img/cs329z/02/slides/p169.jpg" width="1280" height="720" alt="앞에 단어 하나를 끼우자 뒤에 있는 모든 토큰의 자리 표시가 바뀌어 캐시가 무효(Invalidated)가 됩니다" loading="lazy"></a><figcaption>앞에 단어 하나를 끼우자 뒤에 있는 모든 토큰의 자리 표시가 바뀌어 캐시가 무효(Invalidated)가 됩니다 · 2강 슬라이드 p.169</figcaption></figure>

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

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=146" target="_blank" rel="noopener"><img src="/assets/img/cs329z/02/slides/p146.jpg" width="1280" height="720" alt="가로축은 뽑은 횟수, 세로축은 한 번이라도 맞힌 문제의 비율입니다. 작은 모델도 많이 뽑으면 GPT-4o 한 번(빨간 점선)을 넘습니다" loading="lazy"></a><figcaption>가로축은 뽑은 횟수, 세로축은 한 번이라도 맞힌 문제의 비율입니다. 작은 모델도 많이 뽑으면 GPT-4o 한 번(빨간 점선)을 넘습니다 · 2강 슬라이드 p.146</figcaption></figure>

## 5. 에이전트에서는 어떻게 쓰나

### 5.1 정해진 칸에 답하게 하기

에이전트에서는 LLM의 답을 사람이 아니라 **다음 프로그램이** 읽습니다. 사람은 "메일은 sarah@acme.co예요"도 알아듣지만, 프로그램은 정해진 칸에 있어야 읽습니다. 형식을 지키게 하는 방법은 세 가지입니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=151">p.151~159</a>

<figure class="pic">
<div class="cols three">
<div class="box c-tool"><span class="bt">못 쓰게 막기</span>형식에 어긋나는 토큰은 고르지 못하게 합니다.<small><a class="term" href="#c-toolcall">제약 디코딩</a> · SGLang · <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=153">p.153</a></small></div>
<div class="box c-plan"><span class="bt">부탁하기</span>칸 이름과 종류를 적어 주고 그대로 채우게 합니다.<small>DSPy Signature · <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=155">p.155~156</a></small></div>
<div class="box c-llm"><span class="bt">모델을 바꾸기</span>정해진 보기 중 하나만 내는 작은 머리를 붙입니다.<small>분류기 · <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=157">p.157~158</a></small></div>
</div>
</figure>

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=155" target="_blank" rel="noopener"><img src="/assets/img/cs329z/02/slides/p155.jpg" width="1280" height="720" alt="DSPy에서는 받을 칸(message)과 낼 칸(name, email, intent)을 코드로 적기만 하면, 형식을 설명하는 프롬프트를 대신 만들어 줍니다" loading="lazy"></a><figcaption>DSPy에서는 받을 칸(message)과 낼 칸(name, email, intent)을 코드로 적기만 하면, 형식을 설명하는 프롬프트를 대신 만들어 줍니다 · 2강 슬라이드 p.155</figcaption></figure>

도구 호출도 같은 이야기입니다. 정해진 형식으로 부탁을 쓰는 일이기 때문입니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=159">p.159</a>

### 5.2 컨텍스트 엔지니어링

프롬프트를 잘 쓰는 일이 문장 하나를 다듬는 일이라면, <a class="term" href="#c-ctxeng">컨텍스트 엔지니어링</a>은 **매번 무엇을 넣고 무엇을 뺄지** 정하는 일입니다. 시스템 프롬프트, 대화 기록, 메모리, 도구 결과, 첨부 파일이 한 바퀴마다 쌓이기 때문입니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=161">p.161~162</a>

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=161" target="_blank" rel="noopener"><img src="/assets/img/cs329z/02/slides/p161.jpg" width="1280" height="720" alt="왼쪽은 질문 한 번, 오른쪽은 에이전트입니다. 가운데 점선 상자처럼 많은 후보 중에서 골라(Curation) 창에 넣는 일이 매번 되풀이됩니다" loading="lazy"></a><figcaption>왼쪽은 질문 한 번, 오른쪽은 에이전트입니다. 가운데 점선 상자처럼 많은 후보 중에서 골라(Curation) 창에 넣는 일이 매번 되풀이됩니다 · 2강 슬라이드 p.161</figcaption></figure>

그냥 전부 넣으면 안 될까요? 안 됩니다. 길어질수록 성능이 떨어지는 <a class="term" href="#c-ctxrot">context rot</a> 때문입니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=163">p.163~164</a>

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=164" target="_blank" rel="noopener"><img src="/assets/img/cs329z/02/slides/p164.jpg" width="1280" height="720" alt="가로축은 글의 길이, 세로축은 점수입니다. 거의 모든 모델이 오른쪽으로 갈수록 내려갑니다. OOLONG은 긴 글을 끝까지 읽고 하나하나 세어야 풀리는 시험입니다" loading="lazy"></a><figcaption>가로축은 글의 길이, 세로축은 점수입니다. 거의 모든 모델이 오른쪽으로 갈수록 내려갑니다. OOLONG은 긴 글을 끝까지 읽고 하나하나 세어야 풀리는 시험입니다 · 2강 슬라이드 p.164</figcaption></figure>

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

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page=172" target="_blank" rel="noopener"><img src="/assets/img/cs329z/02/slides/p172.jpg" width="1280" height="720" alt="위쪽 LM이 책 전체를 읽는 대신, 코드로 앞 100글자를 보고, 장을 나누고, 오른쪽의 작은 호출들에게 나눠 묻습니다" loading="lazy"></a><figcaption>위쪽 LM이 책 전체를 읽는 대신, 코드로 앞 100글자를 보고, 장을 나누고, 오른쪽의 작은 호출들에게 나눠 묻습니다 · 2강 슬라이드 p.172</figcaption></figure>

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
