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

- AI에게 일을 더 잘 시키는 길은 둘입니다. **보여 주는 글**(프롬프트와 예시)을 고치거나, **모델 자체**를 다시 가르칩니다.
- 둘 다 **예시 데이터와 채점 기준**이 있어야 시작할 수 있습니다. 없으면 감으로 고치는 것입니다.
- 보여 주는 글은 적은 데이터로 빨리, 모델 자체는 많은 데이터로 깊게 고칩니다.
- 요즘은 에이전트에게 고치는 일까지 맡깁니다. 그럴수록 **무엇을 점수로 삼느냐**가 가장 중요해집니다.
</div>

## 1. 언제 최적화를 하나

퀴즈로 시작합니다. 모델에게 수학 문제를 낼 때 앞에 한 문장을 붙입니다. 셋 가운데 어느 문장이 정답률을 가장 많이 올렸을까요? <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=3">p.3</a>

<figure class="pic">
<p class="lab">구글 모델 PaLM 2-L-IT의 수학 문제 정답률</p>
<div class="bars">
<div><span>단계별로 생각하자</span><span class="tr"><span style="width:71.8%"></span></span><span class="v">71.8%</span></div>
<div class="hot"><span>심호흡하고 단계별로 풀자</span><span class="tr"><span style="width:80.2%"></span></span><span class="v">80.2%</span></div>
<div><span>수학 실력과 맑은 생각을 모아 풀자</span><span class="tr"><span style="width:74.5%"></span></span><span class="v">74.5%</span></div>
</div>
<figcaption>문장은 원문을 우리말로 옮긴 것입니다.</figcaption>
</figure>

"심호흡하고"가 왜 좋은지 미리 알 수 있는 사람은 없습니다. 그래서 **해 보고 점수로 고릅니다.** 이것이 최적화입니다.

시작하려면 재료 셋이 있어야 합니다. 5강에서 본 세 기둥과 같습니다. 하나라도 없으면 시작할 수 없습니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=8">p.8</a>

<figure class="pic">
<div class="cols three">
<div class="box c-tool"><span class="bt">데이터</span>내 일의 예시들</div>
<div class="box c-llm"><span class="bt">시스템</span>고칠 대상</div>
<div class="box c-mem"><span class="bt">점수</span>좋고 나쁨을 재는 기준</div>
</div>
</figure>

모델이 계속 좋아지는데 굳이 필요할까요? 강의는 **마지막 1킬로미터**에 비유합니다. 큰 모델은 온갖 일을 두루 잘하지만, 내 회사의 규칙과 형식까지는 모릅니다. 그 마지막을 맞추는 일입니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=9">p.9~11</a>

고칠 수 있는 곳은 둘입니다. 하나는 모델에게 보여 주는 글입니다. 지시문, 예시, 자료를 통틀어 **컨텍스트**라고 합니다. 다른 하나는 모델 자체입니다. 모델은 수많은 숫자로 되어 있고, 그 숫자를 **가중치**라고 합니다.

<figure class="pic">
<svg viewBox="0 0 460 200" role="img" aria-label="최적화는 컨텍스트 쪽과 가중치 쪽으로 나뉜다. 컨텍스트는 예시 고르기와 지시문 고치기, 가중치는 따라 하기와 강화학습과 증류"><rect class="bx" x="165" y="10" width="130" height="40" rx="10"/><text class="h" x="230" y="36" text-anchor="middle">최적화</text><path class="ln" d="M200 50 L110 80 M260 50 L345 80"/><rect class="bx c-plan" x="30" y="80" width="160" height="44" rx="10"/><text class="h" x="110" y="107" text-anchor="middle">컨텍스트를 고침</text><rect class="bx c-llm" x="265" y="80" width="160" height="44" rx="10"/><text class="h" x="345" y="107" text-anchor="middle">가중치를 고침</text><text x="110" y="152" text-anchor="middle">예시 고르기</text><text x="110" y="176" text-anchor="middle">지시문 고치기</text><text x="345" y="152" text-anchor="middle">선생님 따라 하기(SFT)</text><text x="345" y="176" text-anchor="middle">강화학습 · 증류</text></svg>
<figcaption>이 글의 지도입니다. 왼쪽이 2절, 오른쪽이 3절입니다. 아래의 이름들은 하나씩 풀어 갈 테니 지금은 몰라도 됩니다.</figcaption>
</figure>

## 2. 컨텍스트 고치기

### 2.1 예시의 순서만 바꿔도

영화평을 읽고 칭찬이면 1, 나쁜 평이면 0이라고 답하는 일을 모델에게 시킨다고 합시다. 문제를 내기 전에 "이렇게 답하면 돼" 하고 예시 몇 개를 먼저 보여 줍니다. 1강에서 본 <a class="term" href="#c-icl">퓨샷</a>입니다.

그런데 **같은 예시를 순서만 바꿔 보여 줘도** 답이 달라집니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=13">p.13~15</a>

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">해설용으로 만든 예로 먼저 보겠습니다. 예시 셋을 <b>순서만 바꿔</b> 보여 준 다음, 똑같은 문제 넷을 냈습니다.</p><div class="fx-two"><div><b>A → B → C 순서로</b><small>예시를 보여 줌</small><p class="ex">A "지루했다" → 0</p><p class="ex">B "최고였다" → 1</p><p class="ex">C "돈이 아깝다" → 0</p><small>문제 넷과 모델의 답</small><p class="qq">"결말이 형편없다" → <b>0</b></p><p class="qq">"결말이 여러 개다" → <b>1</b></p><p class="qq">"끝까지 보기 힘들다" → <b>0</b></p><p class="qq">"좋은 영화다" → <b>1</b></p></div><div><b>B → A → C 순서로</b><small>예시를 보여 줌</small><p class="ex">B "최고였다" → 1</p><p class="ex">A "지루했다" → 0</p><p class="ex">C "돈이 아깝다" → 0</p><small>문제 넷과 모델의 답</small><p class="qq">"결말이 형편없다" → <b>0</b></p><p class="qq">"결말이 여러 개다" → <b>0</b></p><p class="qq">"끝까지 보기 힘들다" → <b>0</b></p><p class="qq">"좋은 영화다" → <b>0</b></p></div></div><p class="fx-n">예시 A, B, C는 지어낸 것이고, 문제 넷과 답은 강의 슬라이드의 것입니다. 슬라이드에는 이 가운데 문제와 답만 나옵니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=16" target="_blank" rel="noopener"><img src="/assets/img/cs329z/09/slides/p016.jpg" width="1280" height="720" alt="네 문장의 기분을 맞히게 합니다. 오른쪽 순서는 뭘 물어도 0이라고만 답합니다. 왼쪽처럼 답이 골고루 나오는 순서가 대체로 더 좋았습니다" loading="lazy"><i style="left:4.4%;top:28%">1</i><i style="left:44.4%;top:28%">2</i><i style="left:92.4%;top:28%">3</i><i style="left:5.4%;top:78%">4</i></a><figcaption><p class="fx-o">예시의 순서가 다르면 <b>같은 문제에도 답이 달라집니다.</b> 위 실험의 뒷부분, 곧 문제 넷과 답을 그린 슬라이드입니다.</p><p class="fx-q">왼쪽 절반과 오른쪽 절반은 문제를 내기 전에 보여 준 예시의 순서가 다릅니다.</p><ol class="fx-s"><li><b>초록 칸 넷</b> 모델에게 낸 문제입니다. 양쪽에 똑같은 영화평 넷이 적혀 있습니다.</li><li><b>왼쪽 답: 0, 1, 0, 1</b> 답이 골고루 나옵니다. 글마다 다르게 판단했습니다.</li><li><b>오른쪽 답: 0, 0, 0, 0</b> "좋은 영화다"에도 0이라고 합니다. 무엇을 물어도 같은 답만 합니다.</li><li><b>아래 수식</b> 답이 얼마나 골고루 섞였는지를 숫자로 잰 것입니다. 외울 필요 없습니다.</li></ol><dl class="fx-w"><div><dt>Entropy</dt><dd>골고루 섞인 정도</dd></div><div><dt>High Global Entropy</dt><dd>답이 골고루 나옴</dd></div><div><dt>Low Global Entropy</dt><dd>답이 한쪽으로 쏠림</dd></div></dl><p class="fx-g"><b>그래서</b> 답이 한쪽으로 쏠리는 순서는 나쁜 순서일 가능성이 큽니다. 답이 골고루 나오는 순서가 대체로 성적도 더 좋았습니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=16" target="_blank" rel="noopener">9강 슬라이드 p.16</a></p></figcaption></figure>

그러면 좋은 순서를 어떻게 고를까요? 보통은 정답이 있는 문제로 하나하나 시험해 봐야 합니다. 2021년 연구는 여기서 **정답 없이도** 고르는 요령을 찾았습니다. 순서마다 같은 문제 몇 개를 풀게 하고, 답이 한쪽으로 쏠리는 순서를 버리는 것입니다. 쏠렸는지는 정답을 몰라도 보입니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=15">p.15~18</a>

### 2.2 잘 푼 풀이를 예시로 쓰기

예시에 답만 적기보다 **푸는 과정까지** 적어 주면 모델이 더 잘 풉니다. 1강의 <a class="term" href="#c-cot">생각의 사슬</a>입니다. 그런데 사람이 풀이를 일일이 쓰기는 힘듭니다. **모델에게 풀게 하고, 정답을 맞힌 풀이만 모으면** 됩니다. <a class="term" href="#c-bootstrap">부트스트래핑</a>이라고 합니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=19">p.19~22</a>

<figure class="slide-fig fx"><a class="fx-i" href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=21" target="_blank" rel="noopener"><img src="/assets/img/cs329z/09/slides/p021.jpg" width="1280" height="720" alt="위 줄은 점수가 좋아 풀이를 간직하고(Keep), 아래 줄은 버립니다(Discard). 모은 풀이 중 어떤 조합이 예시로 가장 좋은지 시험해 봅니다" loading="lazy"><i style="left:7.4%;top:36%">1</i><i style="left:59.4%;top:33%">2</i><i style="left:40.4%;top:26%">3</i><i style="left:40.4%;top:93%">4</i><i style="left:76.4%;top:46%">5</i></a><figcaption><p class="fx-o">연습 문제를 풀게 해 <b>잘 푼 것만 예시로 남기고, 못 푼 것은 버린다</b>는 그림입니다.</p><p class="fx-q">위 줄과 아래 줄은 서로 다른 방법이 아닙니다. <b>같은 일을 두 번 한 것</b>인데, 위는 잘 풀린 경우이고 아래는 못 풀린 경우입니다. 남긴 것은 나중에 프롬프트 앞에 "이렇게 풀면 돼" 하고 붙입니다.</p><ol class="fx-s"><li><b>왼쪽부터: 문제 → 모델 → 풀이와 답</b> 연습 문제를 풀게 합니다.</li><li><b>채점(Metric)</b> 막대에서 초록이 많을수록 점수가 높습니다.</li><li><b>위 줄: 간직하기(Keep)</b> 점수가 좋으면(엄지 위) 풀이를 모아 둡니다.</li><li><b>아래 줄: 버리기(Discard)</b> 점수가 나쁘면(엄지 아래) 버립니다.</li><li><b>오른쪽 글</b> 모은 풀이를 이리저리 짝지어 보고, 예시로 썼을 때 가장 좋은 짝을 고릅니다.</li></ol><dl class="fx-w"><div><dt>Input</dt><dd>문제</dd></div><div><dt>Reasoning</dt><dd>풀이</dd></div><div><dt>Output</dt><dd>답</dd></div><div><dt>Metric</dt><dd>채점</dd></div><div><dt>devset</dt><dd>연습용 문제 모음</dd></div><div><dt>fewshot examples</dt><dd>프롬프트에 넣는 예시</dd></div></dl><p class="fx-g"><b>그래서</b> 후배에게 선배들의 <b>잘 쓴 보고서 몇 개</b>를 보여 주는 것과 같습니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=21" target="_blank" rel="noopener">9강 슬라이드 p.21</a></p></figcaption></figure>

이렇게 모은 풀이를 예시로 썼더니, 초등 수학 문제(GSM8K)에서 사람이 쓴 풀이를 예시로 준 것과 견줄 만했습니다.

<figure class="pic">
<p class="lab">GPT-3.5, 시험 문제 정답률</p>
<div class="bars">
<div><span>사람이 쓴 풀이</span><span class="tr"><span style="width:72.4%"></span></span><span class="v">72.4%</span></div>
<div class="hot"><span>모델이 푼 풀이</span><span class="tr"><span style="width:72.9%"></span></span><span class="v">72.9%</span></div>
</div>
<figcaption><a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=22">p.22</a></figcaption>
</figure>

### 2.3 돌아보고 지시문을 고치기

이번에는 예시가 아니라 **지시문**, 곧 "이렇게 해라"라는 글을 고칩니다. 사람이 고쳐 쓰는 대신 모델에게 고쳐 쓰게 하고 점수로 고릅니다. 방법이 해마다 나아졌습니다. 5강의 <a class="term" href="#c-dspy">DSPy</a>에는 이런 방법 여럿이 들어 있습니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=23">p.23~68</a>

<ul class="timeline">
  <li class="era"><span class="when">2023</span><span class="era-name">OPRO</span><span class="why">모델에게 지금까지의 지시문과 점수를 보여 주고 더 나은 것을 쓰게 함<br><b>막힌 곳:</b> 왜 틀렸는지는 안 봄</span></li>
  <li class="era"><span class="when">2024</span><span class="era-name">MIPROv2</span><span class="why">지시문과 예시를 함께, 좋은 조합을 확률로 찾음<br><b>막힌 곳:</b> 점수만 보고 실수의 내용은 덜 씀</span></li>
  <li class="era"><span class="when">2024</span><span class="era-name">TextGrad</span><span class="why">모델이 답을 읽고 "이렇게 고치면 좋겠다"는 의견을 써 주면, 그 의견대로 지시문을 고침<br><b>막힌 곳:</b> 후보 하나만 이어서 고쳐 감</span></li>
  <li class="era"><span class="when">2025</span><span class="era-name">GEPA</span><span class="why">실수를 읽고 고치되, 여러 후보를 나무처럼 키움</span></li>
</ul>

1절의 "심호흡하고"는 OPRO가 찾아낸 문장입니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=24">p.24~25</a>

**MIPROv2**는 세 단계입니다. 붓꽃 종류를 맞히는 예로 따라가 보세요. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=26">p.26~63</a>

<figure class="pic">
<div class="flow">
<div class="st c-tool"><b>1 풀이 모으기</b>맞힌 것만<br><small>2.2절 그대로</small></div>
<div class="st c-llm"><b>2 지시문 후보 쓰기</b>프로그램 요약, 데이터 요약, 잘된 풀이, 쓰는 요령을 보고</div>
<div class="st hot"><b>3 조합 찾기</b>조금씩 시험하며 좋을 것 같은 쪽을 더 자주</div>
</div>
</figure>

<figure class="slide-fig fx"><a class="fx-i" href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=63" target="_blank" rel="noopener"><img src="/assets/img/cs329z/09/slides/p063.jpg" width="1280" height="720" alt="위가 처음 지시문, 아래가 고쳐진 지시문입니다. &quot;멸종 위기의 꽃을 구해야 한다&quot;는 상황이 붙고, 잘 푼 예시가 들어갔습니다. 사람이라면 떠올리기 힘든 문장입니다" loading="lazy"><i style="left:12.4%;top:27%">1</i><i style="left:12.4%;top:47%">2</i><i style="left:12.4%;top:61%">3</i><i style="left:12.4%;top:69%">4</i></a><figcaption><p class="fx-o">사람이 쓴 한 줄짜리 프롬프트를 컴퓨터가 고치면 <b>이렇게 달라진다</b>는 보기입니다.</p><p class="fx-q">컴퓨터가 뜻을 알고 쓴 것이 아닙니다. 지시문과 예시를 여러 벌 만들어 <b>하나하나 시험을 보게 하고</b>, 점수가 가장 높았던 조합을 남긴 결과입니다. 문제는 꽃잎 크기를 보고 붓꽃의 종류를 맞히는 것입니다.</p><ol class="fx-s"><li><b>위: 처음</b> "꽃잎과 꽃받침의 크기(cm)를 보고 붓꽃의 종류를 맞혀라." 한 줄뿐입니다.</li><li><b>아래 첫 문단: 새 지시문</b> "<b>희귀한 붓꽃이 멸종 위기에 놓인 심각한 상황이다.</b> 구하기 위해 종류를 맞혀라." 뜬금없는 상황이 붙었습니다.</li><li><b>그다음: 문제 예시</b> 꽃잎 길이 1.5, 너비 0.1 같은 실제 숫자입니다.</li><li><b>풀이 예시</b> "꽃잎이 다른 종보다 짧고 좁으니 setosa일 것이다"라는 풀이까지 보여 줍니다.</li></ol><dl class="fx-w"><div><dt>Instruction</dt><dd>지시문</dd></div><div><dt>Demonstration</dt><dd>보여 주는 예시</dd></div><div><dt>petal</dt><dd>꽃잎</dd></div><div><dt>sepal</dt><dd>꽃받침</dd></div><div><dt>iris species</dt><dd>붓꽃 종류</dd></div><div><dt>rationale</dt><dd>풀이</dd></div></dl><p class="fx-g"><b>그래서</b> 사람이라면 떠올리기 힘든 문장이 점수가 좋았습니다. 그래서 짐작 대신 <b>여러 개를 만들어 재 보는</b> 것입니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=63" target="_blank" rel="noopener">9강 슬라이드 p.63</a></p></figcaption></figure>

<a class="term" href="#c-gepa">GEPA</a>는 요즘 많이 쓰는 방법입니다. 생물의 진화처럼 **후보를 여럿 살려 두고**, 실수를 읽어 돌연변이를 만들고, 어느 한 문제라도 가장 잘하는 후보는 버리지 않습니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=65">p.65</a>

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">GEPA를 실제로 돌려 본 예입니다. 시킨 일은 사용자의 질문에서 <b>개인 정보를 지우고 다시 쓰기</b>입니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=67" target="_blank" rel="noopener"><img src="/assets/img/cs329z/09/slides/p067.jpg" width="1280" height="720" alt="맨 위(82.26점)에서 시작해 빨간 길을 따라 97.6점까지 자랍니다. 아래로 갈수록 &quot;이름을 지워라&quot;, &quot;왜 지웠는지 설명해라&quot;처럼 지시가 자세해집니다. 개인정보를 가리고 질문을 바꿔 쓰는 과제입니다" loading="lazy"><i style="left:53.4%;top:19%">1</i><i style="left:53.4%;top:35%">2</i><i style="left:75.4%;top:51%">3</i><i style="left:75.4%;top:83%">4</i><i style="left:24.4%;top:51%">5</i></a><figcaption><p class="fx-o">프롬프트가 조금씩 자라 <b>82점에서 97점까지</b> 올라간 기록입니다.</p><p class="fx-q">동그라미 하나가 프롬프트 하나이고, 화살표는 "이것을 고쳐서 저것을 만들었다"는 뜻입니다. 옆의 네모에는 그 프롬프트에 무엇이 새로 들어갔는지 요약돼 있습니다.</p><ol class="fx-s"><li><b>맨 위 0번: 82.26점</b> 사람이 쓴 처음 글입니다. "사용자의 개인 정보가 드러나지 않게 질문을 고쳐 써라."</li><li><b>빨간 길 2번: 90.99점</b> "무엇이 개인 정보인지 찾고 일반적인 말로 바꿔라"가 붙었습니다.</li><li><b>4번: 94.44점</b> "이름과 코드는 쓰지 마라"처럼 금지 사항과 예시가 생겼습니다.</li><li><b>하늘색 11번: 97.6점</b> 단계별 절차와 "조금도 새면 안 된다"까지 들어간 가장 좋은 글입니다.</li><li><b>회색 동그라미들</b> 가 봤지만 1등이 되지 못한 가지입니다.</li></ol><dl class="fx-w"><div><dt>Base Instruction</dt><dd>처음 지시문</dd></div><div><dt>PII</dt><dd>개인을 알아볼 수 있는 정보</dd></div><div><dt>privacy-preserving</dt><dd>개인 정보를 지키는</dd></div><div><dt>Protocol</dt><dd>절차</dd></div></dl><p class="fx-g"><b>그래서</b> 한 번에 좋은 글이 나온 것이 아닙니다. 지시가 <b>조금씩 자세해지며</b> 자랐습니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=67" target="_blank" rel="noopener">9강 슬라이드 p.67</a></p></figcaption></figure>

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

이번에는 모델 자체를 바꿉니다. 이미 만들어진 모델을 내 데이터로 조금 더 가르치는 일이고, <a class="term" href="#c-finetune">파인튜닝</a>이라고 합니다. 가르치는 방법 셋을 차례로 봅니다.

### 3.1 선생님 따라 하기 (SFT)

잘하는 큰 모델에게 일을 시키고, 그 기록을 작은 모델에게 보여 주며 따라 하게 합니다. <a class="term" href="#c-distill">증류</a>라고도 합니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=71">p.71~79</a>

<figure class="slide-fig fx"><a class="fx-i" href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=75" target="_blank" rel="noopener"><img src="/assets/img/cs329z/09/slides/p075.jpg" width="1280" height="720" alt="선생님 모델이 터미널 일을 해낸 기록입니다. 생각, 명령, 결과가 모두 들어 있습니다. 이것이 학생의 교과서가 됩니다" loading="lazy"><i style="left:3.4%;top:13%">1</i><i style="left:3.4%;top:28%">2</i><i style="left:3.4%;top:43%">3</i><i style="left:3.4%;top:53%">4</i><i style="left:3.4%;top:77%">5</i></a><figcaption><p class="fx-o">선생님 모델이 일한 기록 하나입니다. 학생 모델에게는 이것이 <b>교과서 한 쪽</b>입니다.</p><p class="fx-q">시킨 말, 생각, 명령, 컴퓨터의 대답이 일어난 순서대로 적혀 있습니다. 학생은 이런 기록을 많게는 10만 개까지 읽고 따라 씁니다.</p><ol class="fx-s"><li><b>USER: 부탁</b> "이름이 .example.com으로 끝나는 파일을 모두 찾아라. beta 폴더는 빼고, 결과를 파일에 적어라."</li><li><b>AGENT: 생각과 명령</b> "이렇게 적어야겠다"는 생각과 실제 명령(<code>find …</code>)입니다.</li><li><b>TERMINAL: 결과</b> 컴퓨터가 돌려준 답입니다. "48글자가 적혔다."</li><li><b>AGENT: 확인</b> 끝내지 않고 "내용이 맞는지 열어 보자"며 파일을 봅니다.</li><li><b>AGENT: 끝</b> 확인한 뒤 "다 했다"고 합니다.</li></ol><dl class="fx-w"><div><dt>teacher model</dt><dd>가르치는 모델</dd></div><div><dt>stdout, stderr</dt><dd>명령의 정상 출력과 오류 출력</dd></div><div><dt>rejection sampling</dt><dd>잘된 기록만 골라 쓰기</dd></div><div><dt>task_complete</dt><dd>일을 마침</dd></div></dl><p class="fx-g"><b>그래서</b> 학생은 정답만 배우는 것이 아닙니다. <b>확인하고 끝내는 습관</b>까지 통째로 배웁니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=75" target="_blank" rel="noopener">9강 슬라이드 p.75</a></p></figcaption></figure>

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">기록은 얼마나 많아야 할까요? 316개로 가르친 모델, 1,000개로 가르친 모델, 이렇게 10만 개까지 모델을 따로 만들어 같은 시험을 보게 했습니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=77" target="_blank" rel="noopener"><img src="/assets/img/cs329z/09/slides/p077.jpg" width="1280" height="720" alt="가로가 교과서의 양, 세로가 성적입니다. 316개에서 10만 개로 늘리면 꾸준히 오릅니다" loading="lazy"><i style="left:9.4%;top:50%">1</i><i style="left:5.4%;top:31%">2</i><i style="left:26.4%;top:25%">3</i><i style="left:10.4%;top:47%">4</i></a><figcaption><p class="fx-o">기록을 <b>많이 읽힐수록</b> 학생 모델이 일을 잘하게 된다는 그래프입니다.</p><p class="fx-q">점 하나가 그렇게 가르친 모델 하나입니다. 선의 색은 <b>누가 만든 기록인지, 얼마나 큰 학생인지</b>를 뜻합니다.</p><ol class="fx-s"><li><b>가로축: 기록의 수</b> 316개에서 10만 개까지입니다. 한 칸마다 약 세 배씩 늘어납니다.</li><li><b>세로축: 성적</b> 왼쪽은 버그 고치기, 가운데는 터미널 일, 오른쪽은 일곱 시험의 평균입니다.</li><li><b>빨간 선</b> 이 연구가 만든 자료로 가르친 것입니다. 끝까지 오르며, 버그 고치기에서는 55%쯤에 이릅니다.</li><li><b>아래 점선</b> 가르치지 않은 원래 모델입니다. 버그 고치기에서는 거의 0에 가깝습니다.</li></ol><dl class="fx-w"><div><dt>Dataset Size</dt><dd>자료의 양</dd></div><div><dt>Accuracy</dt><dd>맞힌 비율</dd></div><div><dt>Base</dt><dd>가르치지 않은 원래 모델</dd></div><div><dt>Finetuning</dt><dd>다시 가르치기</dd></div><div><dt>rollouts</dt><dd>실제로 해 본 기록</dd></div><div><dt>SotA</dt><dd>지금까지 최고</dd></div></dl><p class="fx-g"><b>그래서</b> 좋은 선생님의 기록은 많을수록 도움이 됩니다. 다만 같은 만큼 오르려면 자료가 <b>몇 배씩</b> 더 필요합니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=77" target="_blank" rel="noopener">9강 슬라이드 p.77</a></p></figcaption></figure>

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

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">앞서 쓰이던 PPO는 답 하나를 쓰게 하고, "이 답이면 몇 점쯤이겠다"고 짐작하는 모델을 따로 두었습니다. 점수가 그 짐작보다 높으면 잘한 것으로 쳤습니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=88" target="_blank" rel="noopener"><img src="/assets/img/cs329z/09/slides/p088.jpg" width="1280" height="720" alt="왼쪽에서 답을 여러 개 만들고, 가운데서 답마다 상을 매기고, 오른쪽에서 묶음 안에서 비교합니다" loading="lazy"><i style="left:16.4%;top:22%">1</i><i style="left:37.4%;top:24%">2</i><i style="left:60.4%;top:22%">3</i><i style="left:82.4%;top:12%">4</i></a><figcaption><p class="fx-o">점수를 짐작하는 모델을 없애고, <b>같은 문제에 쓴 답 여러 개를 서로 견줘</b> 가르친다는 그림입니다.</p><p class="fx-q">짐작하는 모델이 빠지고, 그 대신 한 문제에 답을 여러 개(o1, o2, …) 씁니다. "짐작보다 나은가?" 대신 "<b>옆의 답들보다</b> 나은가?"를 봅니다.</p><ol class="fx-s"><li><b>답을 여러 개 쓰기</b> 문제 하나에 답을 o1, o2, … 여러 개 씁니다.</li><li><b>답마다 점수</b> r1, r2, … 점수가 매겨집니다.</li><li><b>묶음 안에서 견주기</b> 평균보다 잘한 답은 +, 못한 답은 −가 됩니다. 예를 들어 1, 0, 0, 1점이면 평균 0.5보다 높은 둘을 더 하도록 가르칩니다(해설).</li><li><b>색의 뜻</b> 이제 노란 상자(훈련하는 모델)가 <b>하나뿐</b>입니다.</li></ol><dl class="fx-w"><div><dt>Group Computation</dt><dd>묶음 안에서 견주기</dd></div><div><dt>Group Advantage</dt><dd>평균보다 나은 정도</dd></div><div><dt>Per Output Rewards</dt><dd>답마다 매긴 점수</dd></div><div><dt>Token Level KL</dt><dd>원래 모델과 달라진 정도</dd></div></dl><p class="fx-g"><b>그래서</b> 시험 점수를 절대평가 대신 <b>반 평균과 견주는</b> 셈입니다. 모델 하나를 덜 훈련해도 되어 널리 쓰입니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=88" target="_blank" rel="noopener">9강 슬라이드 p.88</a></p></figcaption></figure>

### 3.3 내가 둔 수를 코치에게 (온폴리시 증류)

바둑이나 체스를 배운다면, 고수의 기보를 보는 것보다 **내가 둔 판을 고수가 짚어 주는 것**이 더 도움이 됩니다. 모델도 그렇게 가르칠 수 있습니다. 학생 모델이 직접 풀고, 선생님 모델이 그 풀이를 짚어 줍니다. 온폴리시(on-policy)는 **자기가 쓴 답으로** 배운다는 뜻입니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=96">p.96~103</a>

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">세 방법에 같은 문제를 내 보겠습니다. 5 + (2 × 3), 바른 답은 11입니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=98" target="_blank" rel="noopener"><img src="/assets/img/cs329z/09/slides/p098.jpg" width="1280" height="720" alt="같은 문제 5 + (2×3)입니다. SFT는 선생님의 풀이를 봅니다. 강화학습은 내 풀이를 보지만 &quot;0점&quot; 한마디뿐입니다. 온폴리시 증류는 내 풀이의 글자마다 선생님이 어디가 이상한지 짚어 줍니다(진한 빨강)" loading="lazy"><i style="left:5.4%;top:32%">1</i><i style="left:5.4%;top:55%">2</i><i style="left:3.4%;top:73%">3</i></a><figcaption><p class="fx-o">모델을 가르치는 세 방법은 <b>누구의 풀이를 보고, 얼마나 자세히 고쳐 주느냐</b>가 다르다는 그림입니다.</p><p class="fx-q">세 줄은 이어지는 순서가 아니라 <b>따로따로인 세 방법</b>입니다. 네모 하나는 모델이 쓴 글자 토막 하나이고, 아래의 %는 "나라면 이 자리에 이 글자를 쓸 확률"입니다. 낮을수록 "나라면 안 그럴 텐데"라는 뜻이라 진하게 칠했습니다.</p><ol class="fx-s"><li><b>SFT: 선생님의 답 베끼기</b> 선생님의 바른 풀이를 봅니다. 아래 %는 학생이 그 글자를 쓸 확률입니다. 낮은 곳(진한 색)을 더 배웁니다. 단, 자기가 하는 실수는 고쳐 보지 못합니다.</li><li><b>RL: 내 답에 점수 하나</b> 학생이 "5+2는 7, 7×3은 21"이라고 틀렸습니다. 듣는 말은 "<b>0점</b>" 하나뿐입니다. 어디가 틀렸는지 모릅니다.</li><li><b>온폴리시 증류: 내 답을 선생님이 짚어 주기</b> 내 풀이의 글자마다 선생님이 "나라면 이렇게 쓸 확률"을 매깁니다. <code>2</code>가 5%로 가장 낮습니다. <b>괄호 안을 먼저 하지 않은 바로 그 자리</b>입니다.</li></ol><dl class="fx-w"><div><dt>trajectory</dt><dd>풀이 과정</dd></div><div><dt>teacher</dt><dd>선생님 모델</dd></div><div><dt>student</dt><dd>학생 모델</dd></div><div><dt>per-token probability</dt><dd>글자마다의 확률</dd></div><div><dt>reward</dt><dd>점수</dd></div><div><dt>On Policy</dt><dd>자기가 쓴 답으로 배우는</dd></div><div><dt>Distillation</dt><dd>큰 모델의 솜씨 옮기기</dd></div></dl><p class="fx-g"><b>그래서</b> 답안지를 베끼기, 점수만 받기, <b>빨간 펜 첨삭 받기</b>의 차이입니다. 첨삭이 가장 알려 주는 것이 많습니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=98" target="_blank" rel="noopener">9강 슬라이드 p.98</a></p></figcaption></figure>

세 방법을 표로 정리하면 이렇습니다.

| | 누구의 풀이 | 받는 신호 |
|---|---|---|
| 따라 하기(SFT) | 선생님 | 글자마다 |
| 강화학습 | 나 | 끝에 점수 하나 |
| 온폴리시 증류 | 나 | 글자마다 |

<a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=99">p.99</a>

Qwen3라는 모델의 보고서에서는 온폴리시 증류가 더 싸고 더 좋았습니다. 수학 경시 문제 시험인 AIME 2024의 정답률입니다.

<figure class="pic">
<div class="cols">
<div class="box c-llm"><span class="bt">강화학습 추가</span>정답률 <b>67.6%</b><small>GPU 17,920시간</small></div>
<div class="box c-tool"><span class="bt">온폴리시 증류 추가</span>정답률 <b>74.4%</b><small>GPU 1,800시간</small></div>
</div>
<figcaption>출발점은 55.0%입니다. 단, 잘하는 선생님이 있어야 합니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=103">p.103</a></figcaption>
</figure>

## 4. 에이전트가 고치게 하기

고치는 일도 에이전트가 할 수 있습니다. 해 보고, 점수를 보고, 나아졌으면 남기고, 아니면 되돌립니다. <a class="term" href="#c-selfimprove">스스로 나아지는 에이전트</a>입니다. 모델 훈련법을 찾는 연구를 에이전트에게 맡긴 **오토 리서치**가 한 예입니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=105">p.105~116</a>

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">사람 연구자가 하던 일을 에이전트에게 그대로 시켰습니다. "작은 언어 모델을 더 잘 훈련시키는 방법을 찾아라"입니다. 사람은 시작만 시켜 주고 자러 가도 됩니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=113" target="_blank" rel="noopener"><img src="/assets/img/cs329z/09/slides/p113.jpg" width="1280" height="720" alt="오토 리서치의 고리입니다. 바꿔 보고, 훈련하고, 나아졌으면 남기고(초록), 아니면 되돌리고(빨강), 결과를 적습니다" loading="lazy"><i style="left:10.4%;top:30%">1</i><i style="left:36.4%;top:25%">2</i><i style="left:52.4%;top:25%">3</i><i style="left:69.4%;top:26%">4</i><i style="left:61.4%;top:47%">5</i><i style="left:69.4%;top:61%">6</i></a><figcaption><p class="fx-o">에이전트가 <b>바꿔 보고, 나아지면 남기고, 아니면 되돌리기</b>를 혼자 되풀이한다는 그림입니다.</p><ol class="fx-s"><li><b>읽기</b> 코드와 지난 기록을 봅니다.</li><li><b>바꿀 것 정하기</b> "학습 속도를 조금 낮춰 보자" 같은 생각을 냅니다.</li><li><b>저장하고 훈련하기</b> 바꾼 코드로 모델을 훈련합니다.</li><li><b>좋아졌나?</b> 숫자로 판단합니다.</li><li><b>예: 남기기 / 아니오: 되돌리기</b> 초록이면 그 위에 쌓고, 빨강이면 바꾸기 전으로 돌아갑니다.</li><li><b>결과 적기</b> 실패한 것도 적습니다. 같은 헛수고를 하지 않으려고요. 그리고 처음으로 돌아갑니다.</li></ol><dl class="fx-w"><div><dt>propose change</dt><dd>바꿀 것 제안</dd></div><div><dt>commit</dt><dd>저장</dd></div><div><dt>metrics improved?</dt><dd>숫자가 좋아졌나</dd></div><div><dt>accept</dt><dd>받아들이기</dd></div><div><dt>revert</dt><dd>되돌리기</dd></div><div><dt>log</dt><dd>기록하기</dd></div><div><dt>repeat</dt><dd>되풀이</dd></div></dl><p class="fx-g"><b>그래서</b> 사람이 하는 연구와 순서가 같습니다. 다만 "좋아졌나"를 <b>숫자 하나로</b> 판단하니, 그 숫자를 속이지 못하게 하는 일이 중요합니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=113" target="_blank" rel="noopener">9강 슬라이드 p.113</a></p></figcaption></figure>

<figure class="slide-fig fx"><a class="fx-i" href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=115" target="_blank" rel="noopener"><img src="/assets/img/cs329z/09/slides/p115.jpg" width="1280" height="720" alt="83번 실험해 15번 나아졌습니다. 회색 점들이 버려진 시도입니다. 대부분은 실패한다는 것도 보세요" loading="lazy"><i style="left:12.4%;top:27%">1</i><i style="left:15.4%;top:43%">2</i><i style="left:33.4%;top:33%">3</i><i style="left:78.4%;top:75%">4</i></a><figcaption><p class="fx-o">혼자 연구하게 두었더니 <b>83번 해 보고 15번 나아졌다</b>는 기록입니다.</p><p class="fx-q">앞에서 본 되풀이를 <b>한 번 할 때마다 점이 하나씩</b> 찍힙니다. 세로축은 틀리는 정도라서 <b>내려가는 것이 좋은 것</b>입니다. 초록 선은 그때까지의 최고 기록입니다.</p><ol class="fx-s"><li><b>왼쪽 위: 시작점</b> 세로축은 모델이 글을 얼마나 틀리게 맞히는지입니다. 0.998쯤에서 시작합니다.</li><li><b>초록 점</b> 나아져서 <b>남긴</b> 바꿈입니다. 옆의 비스듬한 글씨가 무엇을 바꿨는지입니다. 모두 15개입니다.</li><li><b>흐린 회색 점들</b> 해 봤지만 나아지지 않아 <b>버린</b> 바꿈입니다. 60개가 넘습니다.</li><li><b>오른쪽 끝</b> 0.977쯤까지 내려왔습니다. 뒤로 갈수록 나아지는 폭이 작습니다.</li></ol><dl class="fx-w"><div><dt>Validation BPB</dt><dd>글자를 맞힐 때 틀리는 정도, 낮을수록 좋음</dd></div><div><dt>Kept</dt><dd>남긴 것</dd></div><div><dt>Discarded</dt><dd>버린 것</dd></div><div><dt>Running best</dt><dd>지금까지 최고</dd></div><div><dt>baseline</dt><dd>시작점</dd></div></dl><p class="fx-g"><b>그래서</b> 다섯 번에 네 번은 실패했습니다. 그래도 지치지 않고 계속하는 것이 기계의 강점입니다. 마지막 초록 점은 <code>random seed</code>, 곧 <b>운</b>을 바꾼 것이라는 점도 눈여겨보세요.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=115" target="_blank" rel="noopener">9강 슬라이드 p.115</a></p></figcaption></figure>

**다윈 괴델 머신**(2025)은 자기 코드를 스스로 고칩니다. 가장 최근 것만 고치지 않고, 옛 조상에게 돌아가 다른 길로도 자라게 한 것이 중요했습니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=107">p.107~109</a>

> **핵심:** 에이전트는 시키는 점수를 정말 잘 올립니다. 점수가 엉뚱하면 엉뚱한 쪽으로 잘합니다(<a class="term" href="#c-rewardhack">보상 해킹</a>). 그래서 **평가를 만드는 일**이 사람에게 남는 가장 중요한 일입니다. <a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=116">p.116</a>

## 5. 무엇부터 할까

<figure class="pic">
<div class="cols">
<div class="box c-plan"><span class="bt">컨텍스트부터</span>데이터가 수십~수백 개일 때<br>모델이 API로만 열려 있을 때<br>자주, 빨리 다시 고쳐야 할 때<small><a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=121">p.121</a></small></div>
<div class="box c-llm"><span class="bt">가중치로</span>데이터가 수천~수만 개일 때<br>작은 모델이 지시를 잘 못 따를 때<br>프롬프트가 너무 길어졌을 때<br>잘하는 선생님이 있고, 값싼 모델이 필요할 때<small><a class="pg" href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=122">p.122</a></small></div>
</div>
</figure>

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">프롬프트를 고치는 GEPA와 모델을 훈련하는 GRPO를 같은 시험에서 견준 연구가 있습니다. 해 본 횟수를 늘려 가며 점수를 쟀습니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=119" target="_blank" rel="noopener"><img src="/assets/img/cs329z/09/slides/p119.jpg" width="1280" height="720" alt="가로가 시도 횟수입니다. 파랑(GEPA)은 몇천 번 안에 높이 오르고, 주황(GRPO 강화학습)은 2만 번을 넘겨도 못 따라왔습니다. 작은 모델(Qwen3 8B)로 한 비교입니다" loading="lazy"><i style="left:9.4%;top:62%">1</i><i style="left:10.4%;top:31%">2</i><i style="left:25.4%;top:40%">3</i><i style="left:20.4%;top:22%">4</i><i style="left:59.4%;top:22%">5</i></a><figcaption><p class="fx-o">모델을 훈련하는 것보다 <b>프롬프트를 고치는 쪽이 훨씬 적은 시도로</b> 점수가 올랐다는 그래프입니다.</p><p class="fx-q">두 그래프는 서로 다른 시험입니다. 왼쪽은 자료를 찾아 답하기, 오른쪽은 지시를 정확히 따르기입니다. 선이 <b>빨리, 높이</b> 올라갈수록 좋습니다. 파랑과 초록은 프롬프트만 고친 것이고, 주황은 모델 자체를 훈련한 것입니다.</p><ol class="fx-s"><li><b>가로축: 해 본 횟수</b> 오른쪽으로 갈수록 시간과 돈을 많이 쓴 것입니다.</li><li><b>파란 선(GEPA): 프롬프트 고치기</b> 몇천 번 안에 훌쩍 올라갑니다.</li><li><b>주황 선(GRPO): 강화학습</b> 2만 번이 넘어도 파란 선에 미치지 못합니다.</li><li><b>별 표시: 진짜 시험 점수</b> 선은 연습 문제, 별은 처음 보는 문제의 점수입니다. 두 그래프 모두 파란 별이 가장 높습니다.</li><li><b>오른쪽 그래프의 초록 선</b> 연습 점수는 1등인데 초록 별은 아래에 있습니다. <b>연습 문제에만 익숙해진</b> 경우입니다.</li></ol><dl class="fx-w"><div><dt>Rollouts</dt><dd>실제로 해 본 횟수</dd></div><div><dt>Validation Performance</dt><dd>연습 문제 점수</dd></div><div><dt>Test-set Performance</dt><dd>처음 보는 문제 점수</dd></div><div><dt>sample-efficient</dt><dd>적은 시도로 잘 배우는</dd></div><div><dt>Baseline</dt><dd>손대지 않은 것</dd></div></dl><p class="fx-g"><b>그래서</b> 먼저 프롬프트를 고쳐 보고, 그래도 모자라면 훈련을 생각하는 순서가 합리적입니다. 작은 모델 하나로 한 비교라는 점은 감안하세요.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs329z/slides/lecture09.pdf#page=119" target="_blank" rel="noopener">9강 슬라이드 p.119</a></p></figcaption></figure>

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
{% include concepts/cot.html %}
{% include concepts/rag.html %}
{% include concepts/hallucination.html %}
{% include concepts/react.html %}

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
