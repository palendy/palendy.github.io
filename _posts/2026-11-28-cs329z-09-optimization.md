---
title: "최적화 — 감이 아니라 점수로 고치기"
subtitle: "CS 329Z 9강 · 프롬프트를 자동으로 고치는 법, 모델을 훈련하는 법, 에이전트가 에이전트를 고치는 법"
date: 2026-11-28 00:19:00 +0900
last_modified_at: 2026-12-22
categories: [lectures, agent-optimization]
tags: [Prompt Optimization, DSPy, GEPA, GRPO, Distillation, Darwin Godel Machine]
series: "Stanford CS 329Z 에이전트 엔지니어링"
lecture_no: 9
lecture_date: "2026-10-21 (수)"
part: "5부 · 최적화"
deck: true
summary: "프롬프트 한 줄을 바꿨더니 정답률이 72%에서 80%로 올랐습니다. 이런 문장을 사람이 감으로 찾아야 할까요? 예시 고르기, 지시문 진화, 강화학습, 증류까지 데이터와 점수로 시스템을 고치는 방법을 봅니다."
lesson: true
read_min: 28
---

<aside class="source-box"><p class="source-h">이 글은</p><p>Stanford CS 329Z 9강을 처음 배우는 사람의 눈높이로 다시 쓴 비공식 노트입니다. <a class="term" href="#c-llm">이렇게 표시된 용어</a>를 누르면 자세한 설명이 열리고, 닫으면 읽던 자리로 돌아옵니다. 옆에 붙인 쪽수를 누르면 원본 슬라이드가 열립니다.</p><table><tr><th>강의</th><td>Stanford <a href="https://cs329z.stanford.edu/" rel="noopener">CS 329Z: Engineering AI Agents</a> (2026 가을) · 9강 Optimization</td></tr><tr><th>원본</th><td><a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf" rel="noopener">9강 슬라이드 PDF</a> · <a href="https://youtu.be/e_m99aR7_3Q" rel="noopener">강의 영상</a></td></tr></table></aside>

<div class="tldr" markdown="1">
먼저 결론만

- 고칠 수 있는 곳은 둘입니다. **컨텍스트**(프롬프트와 예시)와 **가중치**(모델 자체).
- 둘 다 **데이터와 채점 기준**이 있어야 시작할 수 있습니다. 없으면 감으로 고치는 것입니다.
- 프롬프트 쪽은 적은 데이터로 빨리, 가중치 쪽은 많은 데이터로 깊게 고칩니다.
- 요즘은 에이전트에게 고치는 일까지 맡깁니다. 그럴수록 **무엇을 점수로 삼느냐**가 가장 중요해집니다.
</div>

## 1. 언제 최적화를 하나

퀴즈로 시작합니다. 수학 문제 앞에 한 문장을 붙인다면, 어느 것이 가장 잘 될까요? <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=3">p.3</a>

<figure class="pic">
<p class="lab">PaLM 2-L-IT의 수학 문제 정답률</p>
<div class="bars">
<div><span>단계별로 생각하자</span><span class="tr"><span style="width:71.8%"></span></span><span class="v">71.8%</span></div>
<div class="hot"><span>심호흡하고 단계별로 풀자</span><span class="tr"><span style="width:80.2%"></span></span><span class="v">80.2%</span></div>
<div><span>수학 실력과 맑은 생각을 모아 풀자</span><span class="tr"><span style="width:74.5%"></span></span><span class="v">74.5%</span></div>
</div>
<figcaption>문장은 원문을 우리말로 옮긴 것입니다.</figcaption>
</figure>

"심호흡하고"가 왜 좋은지 미리 알 수 있는 사람은 없습니다. 그래서 **해 보고 점수로 고릅니다.** 이것이 최적화입니다.

필요한 재료는 5강의 세 기둥 그대로입니다. 하나라도 없으면 시작할 수 없습니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=8">p.8</a>

<figure class="pic">
<div class="cols three">
<div class="box c-tool"><span class="bt">데이터</span>내 일의 예시들</div>
<div class="box c-llm"><span class="bt">시스템</span>고칠 대상</div>
<div class="box c-mem"><span class="bt">점수</span>좋고 나쁨을 재는 기준</div>
</div>
</figure>

모델이 계속 좋아지는데 굳이 필요할까요? 강의는 **마지막 1킬로미터**에 비유합니다. 큰 모델은 온갖 일을 두루 잘하지만, 내 회사의 규칙과 형식까지는 모릅니다. 그 마지막을 맞추는 일입니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=9">p.9~11</a>

<figure class="pic">
<svg viewBox="0 0 460 200" role="img" aria-label="최적화는 컨텍스트 쪽과 가중치 쪽으로 나뉜다. 컨텍스트는 예시 고르기와 지시문 고치기, 가중치는 따라 하기와 강화학습과 증류"><rect class="bx" x="165" y="10" width="130" height="40" rx="10"/><text class="h" x="230" y="36" text-anchor="middle">최적화</text><path class="ln" d="M200 50 L110 80 M260 50 L345 80"/><rect class="bx c-plan" x="30" y="80" width="160" height="44" rx="10"/><text class="h" x="110" y="107" text-anchor="middle">컨텍스트를 고침</text><rect class="bx c-llm" x="265" y="80" width="160" height="44" rx="10"/><text class="h" x="345" y="107" text-anchor="middle">가중치를 고침</text><text x="110" y="152" text-anchor="middle">예시 고르기</text><text x="110" y="176" text-anchor="middle">지시문 고치기</text><text x="345" y="152" text-anchor="middle">선생님 따라 하기(SFT)</text><text x="345" y="176" text-anchor="middle">강화학습 · 증류</text></svg>
<figcaption>이 글의 지도입니다. 왼쪽이 2절, 오른쪽이 3절입니다.</figcaption>
</figure>

## 2. 컨텍스트 고치기

### 2.1 예시의 순서만 바꿔도

예시 몇 개를 보여 주는 <a class="term" href="#c-icl">퓨샷</a>은 1강에서 봤습니다. 그런데 **같은 예시라도 순서**에 따라 성적이 달라집니다. 2021년 연구는 정답을 몰라도 좋은 순서를 고르는 요령을 찾았습니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=13">p.13~18</a>

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=16" target="_blank" rel="noopener"><img src="/assets/img/cs329z/09/slides/p016.jpg" width="1280" height="720" alt="네 문장의 기분을 맞히게 합니다. 오른쪽 순서는 뭘 물어도 0이라고만 답합니다. 왼쪽처럼 답이 골고루 나오는 순서가 대체로 더 좋았습니다" loading="lazy"></a><figcaption>네 문장의 기분을 맞히게 합니다. 오른쪽 순서는 뭘 물어도 0이라고만 답합니다. 왼쪽처럼 답이 골고루 나오는 순서가 대체로 더 좋았습니다 · 9강 슬라이드 p.16</figcaption></figure>

한쪽 답만 되풀이하는 순서는 모델이 문제를 안 보고 있다는 신호입니다. 정답 없이도 그것은 알아챌 수 있습니다.

### 2.2 잘 푼 풀이를 예시로 쓰기

생각하는 과정이 담긴 예시가 좋다는 것은 압니다. 그런데 사람이 풀이를 일일이 쓰기는 힘듭니다. **모델에게 풀게 하고, 정답을 맞힌 풀이만 모으면** 됩니다. <a class="term" href="#c-bootstrap">부트스트래핑</a>이라고 합니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=19">p.19~22</a>

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=21" target="_blank" rel="noopener"><img src="/assets/img/cs329z/09/slides/p021.jpg" width="1280" height="720" alt="위 줄은 점수가 좋아 풀이를 간직하고(Keep), 아래 줄은 버립니다(Discard). 모은 풀이 중 어떤 조합이 예시로 가장 좋은지 시험해 봅니다" loading="lazy"></a><figcaption>위 줄은 점수가 좋아 풀이를 간직하고(Keep), 아래 줄은 버립니다(Discard). 모은 풀이 중 어떤 조합이 예시로 가장 좋은지 시험해 봅니다 · 9강 슬라이드 p.21</figcaption></figure>

수학 문제(GSM8K)에서 사람이 쓴 풀이를 예시로 준 것과 견줄 만했습니다.

<figure class="pic">
<p class="lab">GPT-3.5, 시험 문제 정답률</p>
<div class="bars">
<div><span>사람이 쓴 풀이</span><span class="tr"><span style="width:72.4%"></span></span><span class="v">72.4%</span></div>
<div class="hot"><span>모델이 푼 풀이</span><span class="tr"><span style="width:72.9%"></span></span><span class="v">72.9%</span></div>
</div>
<figcaption><a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=22">p.22</a></figcaption>
</figure>

### 2.3 돌아보고 지시문을 고치기

이번에는 지시문입니다. 5강의 <a class="term" href="#c-dspy">DSPy</a>가 이런 방법들을 담고 있습니다. 어떻게 발전했는지 보겠습니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=23">p.23~68</a>

<ul class="timeline">
  <li class="era"><span class="when">2023</span><span class="era-name">OPRO</span><span class="why">지금까지의 지시문과 점수를 보여 주고 더 나은 것을 쓰게 함<br><b>막힌 곳:</b> 왜 틀렸는지는 안 봄</span></li>
  <li class="era"><span class="when">2024</span><span class="era-name">MIPROv2</span><span class="why">지시문과 예시를 함께, 좋은 조합을 확률로 찾음<br><b>막힌 곳:</b> 점수만 보고 실수의 내용은 덜 씀</span></li>
  <li class="era"><span class="when">2024</span><span class="era-name">TextGrad</span><span class="why">"이 답은 이렇게 고치면 좋겠다"를 거꾸로 전달<br><b>막힌 곳:</b> 한 방향으로만 고쳐 감</span></li>
  <li class="era"><span class="when">2025</span><span class="era-name">GEPA</span><span class="why">실수를 읽고 고치되, 여러 후보를 나무처럼 키움</span></li>
</ul>

앞의 "심호흡하고"는 OPRO가 찾아낸 문장입니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=24">p.24~25</a>

**MIPROv2**는 세 단계입니다. 붓꽃 종류를 맞히는 예로 따라가 보세요. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=26">p.26~63</a>

<figure class="pic">
<div class="flow">
<div class="st c-tool"><b>1 풀이 모으기</b>맞힌 것만<br><small>2.2절 그대로</small></div>
<div class="st c-llm"><b>2 지시문 후보 쓰기</b>프로그램 요약, 데이터 요약, 잘된 풀이, 쓰는 요령을 보고</div>
<div class="st hot"><b>3 조합 찾기</b>조금씩 시험하며 좋을 것 같은 쪽을 더 자주</div>
</div>
</figure>

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=63" target="_blank" rel="noopener"><img src="/assets/img/cs329z/09/slides/p063.jpg" width="1280" height="720" alt="위가 처음 지시문, 아래가 고쳐진 지시문입니다. &quot;멸종 위기의 꽃을 구해야 한다&quot;는 상황이 붙고, 잘 푼 예시가 들어갔습니다. 사람이라면 떠올리기 힘든 문장입니다" loading="lazy"></a><figcaption>위가 처음 지시문, 아래가 고쳐진 지시문입니다. "멸종 위기의 꽃을 구해야 한다"는 상황이 붙고, 잘 푼 예시가 들어갔습니다. 사람이라면 떠올리기 힘든 문장입니다 · 9강 슬라이드 p.63</figcaption></figure>

<a class="term" href="#c-gepa">GEPA</a>는 요즘 많이 쓰는 방법입니다. 생물의 진화처럼 **후보를 여럿 살려 두고**, 실수를 읽어 돌연변이를 만들고, 어느 한 문제라도 가장 잘하는 후보는 버리지 않습니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=65">p.65</a>

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=67" target="_blank" rel="noopener"><img src="/assets/img/cs329z/09/slides/p067.jpg" width="1280" height="720" alt="맨 위(82.26점)에서 시작해 빨간 길을 따라 97.6점까지 자랍니다. 아래로 갈수록 &quot;이름을 지워라&quot;, &quot;왜 지웠는지 설명해라&quot;처럼 지시가 자세해집니다. 개인정보를 가리고 질문을 바꿔 쓰는 과제입니다" loading="lazy"></a><figcaption>맨 위(82.26점)에서 시작해 빨간 길을 따라 97.6점까지 자랍니다. 아래로 갈수록 "이름을 지워라", "왜 지웠는지 설명해라"처럼 지시가 자세해집니다. 개인정보를 가리고 질문을 바꿔 쓰는 과제입니다 · 9강 슬라이드 p.67</figcaption></figure>

<figure class="pic">
<p class="lab">여섯 과제 평균 점수 (GPT-4.1 Mini)</p>
<div class="bars">
<div><span>그대로</span><span class="tr"><span style="width:75.8%"></span></span><span class="v">53.0</span></div>
<div><span>MIPROv2</span><span class="tr"><span style="width:83.8%"></span></span><span class="v">58.7</span></div>
<div><span>TextGrad</span><span class="tr"><span style="width:84.5%"></span></span><span class="v">59.1</span></div>
<div class="hot"><span>GEPA</span><span class="tr"><span style="width:93.2%"></span></span><span class="v">65.2</span></div>
</div>
<figcaption><a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=68">p.68</a></figcaption>
</figure>

## 3. 가중치 고치기

이번에는 모델 자체를 바꿉니다. <a class="term" href="#c-finetune">파인튜닝</a>입니다. 세 방법의 차이는 **누구의 풀이로, 무엇을 보고 배우느냐**입니다.

### 3.1 선생님 따라 하기 (SFT)

잘하는 큰 모델에게 일을 시키고, 그 기록을 작은 모델에게 보여 주며 따라 하게 합니다. <a class="term" href="#c-distill">증류</a>라고도 합니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=71">p.71~79</a>

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=75" target="_blank" rel="noopener"><img src="/assets/img/cs329z/09/slides/p075.jpg" width="1280" height="720" alt="선생님 모델이 터미널 일을 해낸 기록입니다. 생각, 명령, 결과가 모두 들어 있습니다. 이것이 학생의 교과서가 됩니다" loading="lazy"></a><figcaption>선생님 모델이 터미널 일을 해낸 기록입니다. 생각, 명령, 결과가 모두 들어 있습니다. 이것이 학생의 교과서가 됩니다 · 9강 슬라이드 p.75</figcaption></figure>

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=77" target="_blank" rel="noopener"><img src="/assets/img/cs329z/09/slides/p077.jpg" width="1280" height="720" alt="가로가 교과서의 양, 세로가 성적입니다. 316개에서 10만 개로 늘리면 꾸준히 오릅니다" loading="lazy"></a><figcaption>가로가 교과서의 양, 세로가 성적입니다. 316개에서 10만 개로 늘리면 꾸준히 오릅니다 · 9강 슬라이드 p.77</figcaption></figure>

### 3.2 해 보고 상 받기 (강화학습)

학생이 직접 풀고, 잘 풀면 상을 줍니다. <a class="term" href="#c-rl">강화학습</a>입니다. **됐는지 확인할 수 있는 일**이어야 합니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=80">p.80~82</a>

<figure class="pic">
<div class="flow">
<div class="st c-llm"><b>여러 번 풀기</b>같은 문제를<br><small>여덟 번이라면</small></div>
<div class="st c-tool"><b>채점</b>테스트 통과?<br><small>1, 0, 0, 1 ...</small></div>
<div class="st hot"><b>비교</b>평균보다 잘한 풀이는<br><small>더 자주 나오게</small></div>
</div>
</figure>

오래 쓰인 방법은 PPO인데, 모델 네 개를 한꺼번에 돌려야 해 무거웠습니다. 2024년 DeepSeek의 <a class="term" href="#c-grpo">GRPO</a>는 "점수를 짐작하는 모델" 대신 **같은 문제를 푼 답끼리 비교**했습니다. 훨씬 가벼워졌고, DeepSeek-R1을 만드는 데 쓰였습니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=83">p.83~95</a>

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=88" target="_blank" rel="noopener"><img src="/assets/img/cs329z/09/slides/p088.jpg" width="1280" height="720" alt="왼쪽에서 답을 여러 개 만들고, 가운데서 답마다 상을 매기고, 오른쪽에서 묶음 안에서 비교합니다" loading="lazy"></a><figcaption>왼쪽에서 답을 여러 개 만들고, 가운데서 답마다 상을 매기고, 오른쪽에서 묶음 안에서 비교합니다 · 9강 슬라이드 p.88</figcaption></figure>

### 3.3 내가 둔 수를 코치에게 (온폴리시 증류)

바둑이나 체스를 배운다면, 고수의 기보를 보는 것보다 **내가 둔 판을 고수가 짚어 주는 것**이 더 도움이 됩니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=96">p.96~103</a>

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=98" target="_blank" rel="noopener"><img src="/assets/img/cs329z/09/slides/p098.jpg" width="1280" height="720" alt="같은 문제 5 + (2×3)입니다. SFT는 선생님의 풀이를 봅니다. 강화학습은 내 풀이를 보지만 &quot;0점&quot; 한마디뿐입니다. 온폴리시 증류는 내 풀이의 글자마다 선생님이 어디가 이상한지 짚어 줍니다(진한 빨강)" loading="lazy"></a><figcaption>같은 문제 5 + (2×3)입니다. SFT는 선생님의 풀이를 봅니다. 강화학습은 내 풀이를 보지만 "0점" 한마디뿐입니다. 온폴리시 증류는 내 풀이의 글자마다 선생님이 어디가 이상한지 짚어 줍니다(진한 빨강) · 9강 슬라이드 p.98</figcaption></figure>

| | 누구의 풀이 | 받는 신호 |
|---|---|---|
| 따라 하기(SFT) | 선생님 | 글자마다 |
| 강화학습 | 나 | 끝에 점수 하나 |
| 온폴리시 증류 | 나 | 글자마다 |

<a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=99">p.99</a>

Qwen3 보고서의 결과에서는 더 싸고 더 좋았습니다.

<figure class="pic">
<div class="cols">
<div class="box c-llm"><span class="bt">강화학습 추가</span>AIME'24 <b>67.6%</b><small>GPU 17,920시간</small></div>
<div class="box c-tool"><span class="bt">온폴리시 증류 추가</span>AIME'24 <b>74.4%</b><small>GPU 1,800시간</small></div>
</div>
<figcaption>출발점은 55.0%입니다. 단, 잘하는 선생님이 있어야 합니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=103">p.103</a></figcaption>
</figure>

## 4. 에이전트가 고치게 하기

고치는 일도 에이전트가 할 수 있습니다. 해 보고, 점수를 보고, 나아졌으면 남기고, 아니면 되돌립니다. <a class="term" href="#c-selfimprove">스스로 나아지는 에이전트</a>입니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=105">p.105~116</a>

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=113" target="_blank" rel="noopener"><img src="/assets/img/cs329z/09/slides/p113.jpg" width="1280" height="720" alt="오토 리서치의 고리입니다. 바꿔 보고, 훈련하고, 나아졌으면 남기고(초록), 아니면 되돌리고(빨강), 결과를 적습니다" loading="lazy"></a><figcaption>오토 리서치의 고리입니다. 바꿔 보고, 훈련하고, 나아졌으면 남기고(초록), 아니면 되돌리고(빨강), 결과를 적습니다 · 9강 슬라이드 p.113</figcaption></figure>

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=115" target="_blank" rel="noopener"><img src="/assets/img/cs329z/09/slides/p115.jpg" width="1280" height="720" alt="83번 실험해 15번 나아졌습니다. 회색 점들이 버려진 시도입니다. 대부분은 실패한다는 것도 보세요" loading="lazy"></a><figcaption>83번 실험해 15번 나아졌습니다. 회색 점들이 버려진 시도입니다. 대부분은 실패한다는 것도 보세요 · 9강 슬라이드 p.115</figcaption></figure>

**다윈 괴델 머신**(2025)은 자기 코드를 스스로 고칩니다. 가장 최근 것만 고치지 않고, 옛 조상에게 돌아가 다른 길로도 자라게 한 것이 중요했습니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=107">p.107~109</a>

> **핵심:** 에이전트는 시키는 점수를 정말 잘 올립니다. 점수가 엉뚱하면 엉뚱한 쪽으로 잘합니다(<a class="term" href="#c-rewardhack">보상 해킹</a>). 그래서 **평가를 만드는 일**이 사람에게 남는 가장 중요한 일입니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=116">p.116</a>

## 5. 무엇부터 할까

<figure class="pic">
<div class="cols">
<div class="box c-plan"><span class="bt">컨텍스트부터</span>데이터가 수십~수백 개일 때<br>모델이 API로만 열려 있을 때<br>자주, 빨리 다시 고쳐야 할 때<small><a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=121">p.121</a></small></div>
<div class="box c-llm"><span class="bt">가중치로</span>데이터가 수천~수만 개일 때<br>작은 모델이 지시를 잘 못 따를 때<br>프롬프트가 너무 길어졌을 때<br>잘하는 선생님이 있고, 값싼 모델이 필요할 때<small><a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=122">p.122</a></small></div>
</div>
</figure>

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=119" target="_blank" rel="noopener"><img src="/assets/img/cs329z/09/slides/p119.jpg" width="1280" height="720" alt="가로가 시도 횟수입니다. 파랑(GEPA)은 몇천 번 안에 높이 오르고, 주황(GRPO 강화학습)은 2만 번을 넘겨도 못 따라왔습니다. 작은 모델(Qwen3 8B)로 한 비교입니다" loading="lazy"></a><figcaption>가로가 시도 횟수입니다. 파랑(GEPA)은 몇천 번 안에 높이 오르고, 주황(GRPO 강화학습)은 2만 번을 넘겨도 못 따라왔습니다. 작은 모델(Qwen3 8B)로 한 비교입니다 · 9강 슬라이드 p.119</figcaption></figure>

둘을 섞어도 됩니다. **BetterTogether**는 프롬프트 → 가중치 → 프롬프트 순서로 번갈아 고치는 것이 좋을 때가 있음을 보였습니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=118">p.118</a>

## 6. 마무리: 배운 내용과 용어 QnA

### 6.1 한눈에 다시 보기

<figure class="pic">
<div class="cols">
<div class="box c-mem"><span class="bt">시작 조건</span>데이터, 시스템, 점수. 셋 다 있어야 합니다.</div>
<div class="box c-plan"><span class="bt">컨텍스트 고치기</span>잘 푼 풀이를 예시로, 실수를 읽고 지시문을 고침</div>
<div class="box c-llm"><span class="bt">가중치 고치기</span>따라 하기, 상 받기, 내 풀이를 짚어 받기</div>
<div class="box c-hot"><span class="bt">에이전트에게 맡기기</span>바꾸고, 재고, 남기거나 되돌리기</div>
<div class="box c-tool"><span class="bt">고르는 법</span>적은 데이터는 프롬프트부터, 많으면 가중치</div>
</div>
</figure>

### 6.2 배운 내용 QnA

답을 먼저 떠올려 보고 펼쳐 보세요.

<details class="qa"><summary><span class="qn">Q1</span>최적화를 시작하기 전에 꼭 있어야 하는 것은?</summary><div class="qa-a"><p>내 일을 담은 데이터와 채점 기준입니다. 이것이 없으면 좋아졌는지 알 수 없습니다.</p></div></details>
<details class="qa"><summary><span class="qn">Q2</span>풀이가 없는 데이터로 풀이 예시를 어떻게 만드나요?</summary><div class="qa-a"><p>모델에게 풀게 한 뒤 정답을 맞힌 풀이만 남깁니다. 맞았다는 사실이 풀이가 쓸 만하다는 증거가 됩니다.</p></div></details>
<details class="qa"><summary><span class="qn">Q3</span>GEPA가 후보를 하나만 남기지 않는 이유는?</summary><div class="qa-a"><p>평균 점수는 낮아도 어떤 문제에서는 가장 잘하는 후보가 있습니다. 하나만 남기면 그 요령이 사라지고, 막다른 길에 갇히기 쉽습니다.</p></div></details>
<details class="qa"><summary><span class="qn">Q4</span>강화학습과 온폴리시 증류의 차이는?</summary><div class="qa-a"><p>둘 다 내 풀이로 배웁니다. 강화학습은 끝에 점수 하나를 받고, 온폴리시 증류는 글자마다 선생님의 의견을 받습니다. 대신 선생님 모델이 필요합니다.</p></div></details>
<details class="qa"><summary><span class="qn">Q5</span>데이터 50개로 작은 모델을 고치려 합니다. 무엇부터 할까요?</summary><div class="qa-a"><p>프롬프트 최적화부터 합니다. 적은 데이터로도 되고 빠릅니다. 그래도 안 되면 큰 모델의 풀이를 많이 모아 가중치를 고치는 쪽을 생각합니다.</p></div></details>

### 6.3 용어 QnA

본문에서 누르면 열리던 설명을 모았습니다. 한 줄로 답해 본 뒤 펼쳐 보세요.

{% include concepts/icl.html %}
{% include concepts/bootstrap.html %}
{% include concepts/gepa.html %}
{% include concepts/dspy.html %}
{% include concepts/finetune.html %}
{% include concepts/distill.html %}
{% include concepts/rl.html %}
{% include concepts/grpo.html %}
{% include concepts/selfimprove.html %}
{% include concepts/rewardhack.html %}
{% include concepts/llm.html %}
{% include concepts/rag.html %}
{% include concepts/hallucination.html %}
{% include concepts/react.html %}
{% include concepts/cot.html %}

다음 10강은 **Terminal-Bench**를 만든 사람들의 초청 강연입니다. 에이전트의 실력을 재는 시험은 어떻게 만들까요?

## 참고문헌

1. Diyi Yang, Michael Ryan, John Yang (2026). *CS 329Z: Engineering AI Agents*, L09: Optimization, Stanford University. <https://cs329z.stanford.edu/>
2. Lu et al. (2021), *Fantastically Ordered Prompts and Where to Find Them*. arXiv:2104.08786
3. Zelikman et al. (2022), *STaR*. arXiv:2203.14465
4. Khattab et al. (2023), *DSPy*. arXiv:2310.03714
5. Yang et al. (2023), *Large Language Models as Optimizers* (OPRO). arXiv:2309.03409
6. Opsahl-Ong et al. (2024), *MIPROv2*. EMNLP 2024
7. Yuksekgonul et al. (2024), *TextGrad*. arXiv:2406.07496
8. Agrawal et al. (2025), *GEPA*. arXiv:2507.19457
9. Raoof et al. (2026), *OpenThoughts-Agent*. arXiv:2606.24855
10. Shao et al. (2024), *DeepSeekMath* (GRPO). arXiv:2402.03300
11. DeepSeek-AI (2025), *DeepSeek-R1*. arXiv:2501.12948
12. Thinking Machines (2025), *On-Policy Distillation*. <https://thinkingmachines.ai/blog/on-policy-distillation/>
13. Zhang et al. (2025), *Darwin Gödel Machine*. arXiv:2505.22954
14. Soylu et al. (2024), *BetterTogether*. EMNLP 2024
