---
title: "작은 모델로 생각하기 — 다윗이 골리앗과 싸우는 법"
subtitle: "CS224N 19강 · 크게만 키우던 시대의 끝, 오래 하는 강화학습, 다양한 합성 데이터, 처음부터 생각하며 배우기"
date: 2026-11-30 00:19:00 +0900
last_modified_at: 2026-12-29
categories: [lectures, nlp-open-questions]
tags: [Small Language Models, ProRL, RLVR, Entropy, Synthetic Data, G-Vendi, RLP, Front-Loading Reasoning, OpenThoughts]
series: "Stanford CS224N 딥러닝 자연어 처리"
lecture_no: 19
lecture_date: "2026-03-10 (화)"
part: "6부 · 초청 강연과 더 넓은 질문"
deck: true
summary: "돈이 많은 몇몇 회사만 똑똑한 모델을 만들 수 있을까요? 작은 모델을 아주 공들여 가르쳐 몇 배 큰 모델과 맞붙은 연구 세 가지를 따라가고, 아직 아무도 답하지 못한 물음으로 한 학기를 마칩니다."
lesson: true
read_min: 24
---

<aside class="source-box"><p class="source-h">이 글은</p><p>Stanford CS224N 19강을 처음 배우는 사람의 눈높이로 다시 쓴 비공식 노트입니다. <a class="term" href="#c-llm">이렇게 표시된 용어</a>를 누르면 자세한 설명이 열리고, 닫으면 읽던 자리로 돌아옵니다. 옆에 붙인 쪽수를 누르면 원본 슬라이드가 열립니다.</p><table><tr><th>강의</th><td>Stanford <a href="https://web.stanford.edu/class/cs224n/" rel="noopener">CS224N: Natural Language Processing with Deep Learning</a> (2026 겨울) · 19강 Open Questions in NLP 2026</td></tr><tr><th>원본</th><td><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture19-open-questions.pdf" rel="noopener">19강 슬라이드 PDF</a></td></tr><tr><th>영상</th><td>강의 일정표의 제목은 "2026년 언어 처리의 열린 물음"이고, 공개된 슬라이드는 최예진(Yejin Choi) 교수의 강연 "작은 언어 모델을 위한 인공 추론의 기술(The Art of Artificial Reasoning for (Small) Language Models)"입니다. 2026 겨울 학기 영상은 수강생에게만 공개됩니다. 같은 강연의 공개 영상을 찾지 못해, 이 글은 슬라이드와 논문을 바탕으로 썼습니다.</td></tr></table></aside>

<div class="tldr" markdown="1">
먼저 결론만

- 모델을 **무작정 키우던 시대**는 끝나 갑니다. 읽힐 인터넷 글이 바닥나고 있기 때문입니다. 이제는 **똑똑하게** 키워야 합니다.
- **오래 하는 강화학습(ProRL)**: 15억 개짜리 작은 모델도 아주 오래, 정성껏 가르치자 4.5배 큰 모델과 맞먹었습니다.
- **프리즘 합성(Prismatic Synthesis)**: 모델이 만든 자료도 **다양하게만** 고르면, 20배 작은 선생님으로 더 좋은 학생을 길렀습니다.
- **생각하며 읽기(RLP)**: 미리 가르칠 때부터 "다음 말이 왜 이것일까"를 생각하게 하자, 그 이득이 끝까지 남았습니다.
- 되풀이되는 교훈은 하나입니다. **대충 해 보고 내린 결론은 공들여 한 결론과 다릅니다.**
</div>

7강에서 모델이 클수록, 많이 읽을수록 좋아진다는 <a class="term" href="#c-scaling">스케일링 법칙(scaling laws)</a>을 보았습니다. 그대로라면 답은 정해져 있습니다. 가장 돈이 많은 회사가 이깁니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture19-open-questions.pdf#page=2">p.2</a> 2023년 한 행사에서 인도의 투자자가 "인도의 작은 회사들도 이런 모델을 만들 수 있을까요?" 하고 묻자, OpenAI의 샘 올트먼(Sam Altman)은 우리와 겨루는 것은 **가망이 없다**고 답했습니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture19-open-questions.pdf#page=3">p.3</a>

이 마지막 강의는 그 대답에 대한 반론입니다. 큰 모델이 골리앗이라면, 다윗은 무엇으로 싸울까요?

## 1. 무작정 키우던 시대의 끝

### 1.1 석유가 떨어져 간다

OpenAI를 함께 세운 일리야 수츠케버(Ilya Sutskever)는 2024년 말 이렇게 말했습니다. 계산 장비는 계속 좋아지지만 **자료는 늘지 않는다. 인터넷은 하나뿐이다.** <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture19-open-questions.pdf#page=7">p.7</a> 자료는 AI의 석유와 같습니다. 다 쓰면 끝입니다.

길은 셋입니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture19-open-questions.pdf#page=9">p.9</a>

<figure class="pic">
<div class="cols three">
<div class="box c-llm"><span class="bt">적은 자료로 더 잘 배우기</span>구조와 가르치는 법을 바꿉니다</div>
<div class="box c-plan"><span class="bt">새 자료를 만들기</span>인터넷에 <b>없는</b> 글을 만들어 냅니다</div>
<div class="box c-tool"><span class="bt">자료 너머를 생각하기</span>답할 때 오래 생각하고, 그때그때 배웁니다</div>
</div>
</figure>

그리고 작은 쪽에 유리한 소식도 있습니다. 누구나 받아 쓸 수 있는 공개 모델 가운데 가장 많이 내려받는 것은 **작은 모델**입니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture19-open-questions.pdf#page=5">p.5</a>

### 1.2 다윗의 무기 셋

<figure class="pic">
<div class="cols three">
<div class="box c-plan"><span class="bt">남다른 자료</span><b>3절</b> 프리즘 합성</div>
<div class="box c-llm"><span class="bt">남다른 방법</span><b>2절</b> 오래 하는 강화학습, <b>4절</b> 생각하며 읽기</div>
<div class="box c-env"><span class="bt">남다른 협력</span><b>5절</b> 여러 학교가 함께 만든 자료 <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture19-open-questions.pdf#page=6">p.6</a> <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture19-open-questions.pdf#page=11">p.11</a></div>
</div>
</figure>

## 2. 오래 하는 강화학습

### 2.1 찬물을 끼얹은 발견들

12강에서 딥시크 R1이 <a class="term" href="#c-rl">강화학습</a>만으로 생각하는 법을 깨우치는 것을 보았습니다. 2025년은 온통 그 이야기였습니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture19-open-questions.pdf#page=13">p.13</a> 그런데 곧 찬물을 끼얹는 연구들이 나왔습니다.

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">2025년 칭화대 연구팀은 "강화학습이 정말 원래 모델에 없던 추리력을 주는가?"를 물었습니다. 강화학습 전후의 모델에게 같은 문제를 풀게 했습니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture19-open-questions.pdf#page=17" target="_blank" rel="noopener"><img src="/assets/img/cs224n/19/slides/p017.jpg" width="1280" height="720" alt="상 받은 논문의 놀라운 결론" loading="lazy"><i style="left:12.4%;top:29%">1</i><i style="left:22.4%;top:64%">2</i><i style="left:22.4%;top:73%">3</i></a><figcaption><p class="fx-o">한 번 풀 때는 좋아지고, <b>여러 번 풀 때는 나빠졌습니다.</b></p><p class="fx-q">위의 논문 제목을 읽고, 아래 상자의 두 줄을 견주세요.</p><ol class="fx-s"><li><b>논문의 물음</b> "강화학습은 원래 모델을 넘어서는 추리력을 정말 주는가?"</li><li><b>한 번 풀기(Pass@1)</b> 강화학습 뒤에 더 잘 맞힙니다.</li><li><b>여러 번 풀기(Pass@K)</b> 강화학습 뒤에 오히려 덜 맞힙니다.</li></ol><dl class="fx-w"><div><dt>RLVR</dt><dd>답을 확인할 수 있는 상으로 하는 강화학습</dd></div><div><dt>compared to the base LLM</dt><dd>원래 모델과 견주어</dd></div><div><dt>Striking findings against RL</dt><dd>강화학습에 불리한 놀라운 발견</dd></div></dl><p class="fx-g"><b>그래서</b> 답이 <b>한 갈래로 좁아져서</b>, 운 좋게 다른 길로 맞히는 일이 줄었다는 뜻입니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture19-open-questions.pdf#page=17" target="_blank" rel="noopener">19강 슬라이드 p.17</a></p></figcaption></figure>

뜻을 풀면 이렇습니다. 수학 문제를 **한 번** 풀게 하면 강화학습을 한 모델이 잘합니다. 그런데 **백 번** 풀게 하고 한 번이라도 맞으면 된다고 하면(<a class="term" href="#c-passk">pass@k</a>), 강화학습을 **하지 않은** 원래 모델이 더 많이 맞힙니다.

<figure class="pic">
<div class="cols">
<div class="box c-bad"><span class="bt">그렇다면</span>강화학습은 새 능력을 준 것이 아니라, 원래 풀 수 있던 것을 <b>골라 말하게</b> 했을 뿐이고, 다른 풀이법은 오히려 잃었다는 뜻이 됩니다</div>
<div class="box c-bad"><span class="bt">더 이상한 것</span>상을 <b>아무렇게나</b> 줘도 점수가 21% 올랐습니다. 정답에 제대로 상을 줬을 때가 28.8%였습니다 <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture19-open-questions.pdf#page=19">p.19</a></div>
</div>
</figure>

"강화학습은 끔찍하다"는 말까지 나왔습니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture19-open-questions.pdf#page=20">p.20</a> 최예진 교수의 해석은 두 줄입니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture19-open-questions.pdf#page=21">p.21</a>

<figure class="pic">
<div class="cols">
<div class="box c-plan"><span class="bt">궁합이 중요하다</span>아무 상에나 오른 것은 특정 모델(Qwen)에서 두드러졌습니다. 이미 비슷한 문제를 미리 많이 본 모델이었던 것으로 봅니다</div>
<div class="box c-hot"><span class="bt">대충 한 것과 공들인 것은 다르다</span><b>짧고 쉽게 끝낸</b> 강화학습의 결론을 강화학습 전체의 결론으로 삼으면 안 됩니다</div>
</div>
</figure>

### 2.2 로마는 하루아침에 이루어지지 않았다

그래서 반대로 해 봤습니다. 큰 모델로 단거리를 뛰는 대신 **15억 개짜리 작은 모델로 마라톤**을 뛰게 했습니다. ProRL(prolonged reinforcement learning)입니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture19-open-questions.pdf#page=22">p.22</a> 문제는 오래 뛰면 **지쳐 멈춘다**는 것이었습니다.

왜 멈출까요? 강화학습에는 늘 줄다리기가 있습니다.

<figure class="pic">
<div class="cols">
<div class="box c-llm"><span class="bt">새로 해 보기(exploration)</span>안 해 본 풀이를 시도합니다. 많으면 배운 것이 쌓이지 않습니다</div>
<div class="box c-tool"><span class="bt">아는 것 쓰기(exploitation)</span>잘 됐던 풀이를 되풀이합니다. 많으면 <b>새것을 못 찾습니다</b></div>
</div>
</figure>

이 균형을 재는 눈금이 <a class="term" href="#c-entropy">엔트로피(entropy)</a>입니다. 답이 얼마나 여러 갈래로 나오는지를 나타냅니다. 0에 가까우면 늘 같은 말만 합니다.

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">같은 모델을 폭만 다르게 하며 오래 가르쳤습니다. 이번에는 위아래 폭이 똑같이 0.2인 <b>보통 설정</b>을 봅니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture19-open-questions.pdf#page=25" target="_blank" rel="noopener"><img src="/assets/img/cs224n/19/slides/p025.jpg" width="1280" height="720" alt="보통 설정으로 오래 돌리면" loading="lazy"><i style="left:43.4%;top:91%">1</i><i style="left:60.4%;top:73%">2</i><i style="left:95.4%;top:55%">3</i></a><figcaption><p class="fx-o">엔트로피가 0으로 떨어지자 <b>점수도 멈췄습니다.</b></p><p class="fx-q">왼쪽 그래프는 엔트로피, 오른쪽 그래프는 한 번 풀어 맞힌 비율입니다. 왼쪽에서 초록 선이 바닥에 닿는 것을 보고, 오른쪽에서 초록 선이 언제 평평해지는지 보세요.</p><ol class="fx-s"><li><b>초록 선의 끝</b> 엔트로피가 거의 0입니다. 늘 같은 답만 합니다.</li><li><b>처음의 점수</b> 다른 선들과 함께 오릅니다.</li><li><b>뒤의 점수</b> 0.25쯤에서 오르내리기만 합니다.</li></ol><dl class="fx-w"><div><dt>Entropy Loss</dt><dd>엔트로피</dd></div><div><dt>Pass@1 Score</dt><dd>한 번에 맞힌 비율</dd></div><div><dt>Training Steps</dt><dd>배운 횟수</dd></div><div><dt>Clip Ratio</dt><dd>한 번에 바뀌는 폭</dd></div><div><dt>entropy collapse</dt><dd>엔트로피 붕괴</dd></div><div><dt>insufficient exploration</dt><dd>새로 해 보기 부족</dd></div></dl><p class="fx-g"><b>그래서</b> 짧게 가르치고 멈췄다면 이 문제를 <b>보지도 못했을</b> 것입니다. 처음에는 다 비슷하게 오르기 때문입니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture19-open-questions.pdf#page=25" target="_blank" rel="noopener">19강 슬라이드 p.25</a></p></figcaption></figure>

12강에서 본 대로 한 번에 바뀌는 폭은 위아래로 묶어 둡니다(<a class="term" href="#c-dapo">DAPO</a>). 이 폭을 **위로만 넉넉히** 풀어 줬습니다. 드물게 나온 좋은 풀이가 더 빨리 자라게 한 것입니다.

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">같은 두 그래프입니다. 이번에는 줄이는 폭은 0.2 그대로 두고, <b>늘리는 폭만</b> 0.3이나 0.4로 키운 설정을 봅니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture19-open-questions.pdf#page=27" target="_blank" rel="noopener"><img src="/assets/img/cs224n/19/slides/p027.jpg" width="1280" height="720" alt="위로만 넉넉히 풀어 주면" loading="lazy"><i style="left:43.4%;top:85%">1</i><i style="left:95.4%;top:50%">2</i><i style="left:88.4%;top:81%">3</i></a><figcaption><p class="fx-o">엔트로피가 버티고, <b>점수가 계속 오릅니다.</b></p><p class="fx-q">왼쪽에서 초록 선 위에 떠 있는 두 선을 찾고, 오른쪽 끝에서 가장 높은 선을 보세요.</p><ol class="fx-s"><li><b>버티는 엔트로피</b> 0.7쯤에서 더 떨어지지 않습니다.</li><li><b>오르는 점수</b> 끝까지 올라 0.30을 넘습니다.</li><li><b>분홍과 갈색</b> 줄이는 폭까지 0.1로 좁힌 설정입니다. 엔트로피는 높은데 점수가 떨어졌습니다. 나쁜 버릇을 못 버린 것입니다.</li></ol><dl class="fx-w"><div><dt>sustainable entropy</dt><dd>버티는 엔트로피</dd></div><div><dt>Performance keep increasing</dt><dd>점수가 계속 오름</dd></div><div><dt>dynamically adjust</dt><dd>그때그때 바꾸기</dd></div></dl><p class="fx-g"><b>그래서</b> 새로 해 보기만 많아도 안 되고, 아는 것 쓰기만 많아도 안 됩니다. <b>균형을 돌봐야</b> 합니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture19-open-questions.pdf#page=27" target="_blank" rel="noopener">19강 슬라이드 p.27</a></p></figcaption></figure>

그리고 한 번의 긴 학습을 끝까지 살리려고 옆에서 계속 돌봤습니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture19-open-questions.pdf#page=28">p.28</a>

<figure class="pic">
<div class="trace">
<div class="c-llm"><i>폭 조절</i><span>엔트로피가 떨어지는 것 같으면 폭을 더 풀어 줍니다.</span></div>
<div class="c-plan"><i>기준 바꾸기</i><span>처음 모델에서 너무 멀어지지 못하게 묶어 두는데, 가끔 <b>지금 모델을 새 기준</b>으로 삼습니다.</span></div>
<div class="c-tool"><i>길이 늘리기</i><span>처음에는 답을 짧게 묶어 두고 마지막에 늘려 줍니다.</span></div>
</div>
</figure>

### 2.3 결과

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">오래 가르친 15억 개짜리 모델과, 4.5배 큰 70억 개짜리 모델(DeepSeek-R1-Distill)을 여러 시험에서 견줬습니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture19-open-questions.pdf#page=30" target="_blank" rel="noopener"><img src="/assets/img/cs224n/19/slides/p030.jpg" width="1280" height="720" alt="4.5배 큰 모델과 나란히" loading="lazy"><i style="left:10.4%;top:32%">1</i><i style="left:10.4%;top:77%">2</i><i style="left:68.4%;top:64%">3</i></a><figcaption><p class="fx-o">수학과 코드는 <b>비슷하고</b>, 처음 보는 추리 문제는 작은 쪽이 <b>크게 앞섭니다.</b></p><p class="fx-q">초록 막대가 작은 모델입니다. 세 그래프에서 초록이 파랑보다 얼마나 높은지 보세요.</p><ol class="fx-s"><li><b>수학</b> 큰 모델이 조금 앞섭니다. 평균 60점과 63점쯤입니다.</li><li><b>코드</b> 엇비슷합니다.</li><li><b>추리와 낯선 문제</b> 작은 모델이 두 배 넘게 높은 시험도 있습니다.</li></ol><dl class="fx-w"><div><dt>Math Performance</dt><dd>수학 성적</dd></div><div><dt>Coding Performance</dt><dd>코드 성적</dd></div><div><dt>OOD Tasks</dt><dd>배운 적 없는 종류의 문제</dd></div><div><dt>SOTA</dt><dd>지금까지 최고</dd></div></dl><p class="fx-g"><b>그래서</b> 크기의 차이를 <b>정성으로</b> 메웠습니다. 특히 외운 것으로 풀 수 없는 문제에서 그랬습니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture19-open-questions.pdf#page=30" target="_blank" rel="noopener">19강 슬라이드 p.30</a></p></figcaption></figure>

그리고 앞의 찬물에 대한 답도 나왔습니다. 한 번 풀 때뿐 아니라 **열여섯 번 풀 때의 점수도** 함께 올랐습니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture19-open-questions.pdf#page=29">p.29</a> 오래 가르치면 새 능력이 자랄 수 있다는 뜻입니다.

> **핵심:** "해 봤는데 안 되더라"는 말에는 늘 "**얼마나 공들여** 해 봤나?"를 물어야 합니다.

남은 물음도 솔직하게 적혀 있습니다. 아주 약한 모델, 이를테면 2019년의 GPT-2도 오래 하면 될까요? <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture19-open-questions.pdf#page=32">p.32</a> 아직 모릅니다.

## 3. 프리즘 합성: 다양함을 고르는 법

### 3.1 모델이 만든 자료의 함정

자료가 모자라면 모델에게 **문제와 풀이를 만들게** 하면 됩니다. <a class="term" href="#c-synthdata">합성 데이터(synthetic data)</a>입니다. 큰 회사는 이미 다 쓰고 있고, 거의 이것만으로 만든 모델도 있습니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture19-open-questions.pdf#page=40">p.40</a>

걱정도 큽니다. 16강에서 본 대로 모델의 답은 비슷비슷합니다. 비슷한 자료로 다시 가르치면 더 비슷해지고, 끝내 바보가 됩니다(<a class="term" href="#c-modecollapse">모드 붕괴</a>). <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture19-open-questions.pdf#page=41">p.41</a> 정말 그럴까요?

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">모델에게 수학 문제를 만들게 해서 1천 개에서 10만 개까지 늘려 가며 학생 모델을 가르쳤습니다. 만드는 방법은 셋입니다. 예시를 보여 주고 만들기, 여러 인물인 척하며 만들기, 그리고 프리즘 합성입니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture19-open-questions.pdf#page=42" target="_blank" rel="noopener"><img src="/assets/img/cs224n/19/slides/p042.jpg" width="1280" height="720" alt="자료를 늘릴 때 세 방법의 차이" loading="lazy"><i style="left:16.4%;top:75%">1</i><i style="left:52.4%;top:47%">2</i><i style="left:78.4%;top:16%">3</i></a><figcaption><p class="fx-o">두 방법은 금세 <b>멈추고</b>, 프리즘 합성은 <b>계속 오릅니다.</b></p><p class="fx-q">오른쪽 끝에서 세 선의 높이를 견주세요. 가로축은 자료의 양입니다.</p><ol class="fx-s"><li><b>시작</b> 1천 개일 때는 프리즘 합성이 오히려 조금 낮습니다.</li><li><b>멈춘 두 방법</b> 1만 개를 넘으면 거의 평평합니다.</li><li><b>프리즘 합성</b> 10만 개에서 70.45점입니다.</li></ol><dl class="fx-w"><div><dt>Average Test Accuracy</dt><dd>평균 점수</dd></div><div><dt>Data Size</dt><dd>자료의 양</dd></div><div><dt>Vanilla few-shot generation</dt><dd>예시만 보여 주고 만들기</dd></div><div><dt>Persona-guided generation</dt><dd>인물인 척 만들기</dd></div></dl><p class="fx-g"><b>그래서</b> 자료가 많다고 배울 것이 많은 것은 아닙니다. <b>새로운 것이 들어 있어야</b> 합니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture19-open-questions.pdf#page=42" target="_blank" rel="noopener">19강 슬라이드 p.42</a></p></figcaption></figure>

### 3.2 무엇이 다양한가를 어떻게 재나

문제의 겉모습만 바꾸는 것은 쉽습니다. 사과를 배로, 철수를 영희로 바꾸면 됩니다. 하지만 **푸는 생각이 같다면** 새로 배울 것이 없습니다.

11강에서 <a class="term" href="#c-vendi">벤디 점수(Vendi score)</a>는 글이 얼마나 다양한지 셌습니다. 여기서는 글 대신 **모델이 그 문제에서 무엇을 배우는지**를 봅니다. 3강에서 배운 <a class="term" href="#c-graddesc">기울기(gradient)</a>, 곧 "이 문제를 보고 모델의 숫자를 **어느 쪽으로 고칠까**"입니다.

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">문제 하나와 풀이가 있습니다. "빌이 남쪽으로 0.5, 동쪽으로 0.75, 다시 남쪽으로 0.5마일 걸었다. 출발점에서 직선으로 몇 마일일까?" 답은 피타고라스 정리로 1.25마일입니다. 이 문제가 <b>무엇을 가르치는지</b> 숫자로 나타내려 합니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture19-open-questions.pdf#page=43" target="_blank" rel="noopener"><img src="/assets/img/cs224n/19/slides/p043.jpg" width="1280" height="720" alt="문제 하나를 화살표 하나로" loading="lazy"><i style="left:15.4%;top:23%">1</i><i style="left:54.4%;top:23%">2</i><i style="left:41.4%;top:49%">3</i><i style="left:39.4%;top:73%">4</i></a><figcaption><p class="fx-o">작은 모델에게 보여 주고 "이 문제로 배우면 <b>숫자가 어느 쪽으로 바뀌나</b>"를 적습니다.</p><p class="fx-q">위의 두 상자에서 가운데 얼굴로, 다시 아래로 내려가세요.</p><ol class="fx-s"><li><b>문제(x)</b> 글로 된 문제입니다.</li><li><b>풀이(y)</b> 정답까지 가는 생각입니다.</li><li><b>작은 모델</b> 문제에서 풀이로 가려면 자기 숫자를 어떻게 바꿔야 하는지 셉니다.</li><li><b>숫자 1,024개</b> 그 방향을 짧게 줄여 적은 것입니다. 이 문제의 지문인 셈입니다.</li></ol><dl class="fx-w"><div><dt>Gradient</dt><dd>숫자를 바꿀 방향(기울기)</dd></div><div><dt>reference model</dt><dd>재는 데 쓰는 작은 모델</dd></div><div><dt>Rademacher Projection</dt><dd>긴 숫자 줄을 짧게 줄이는 방법</dd></div><div><dt>representation</dt><dd>나타낸 것</dd></div></dl><p class="fx-g"><b>그래서</b> 낱말이 아니라 <b>문제에서 풀이로 가는 길</b>을 나타냅니다. 그래서 사과 문제와 배 문제는 같은 지문이 나옵니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture19-open-questions.pdf#page=43" target="_blank" rel="noopener">19강 슬라이드 p.43</a></p></figcaption></figure>

두 문제의 화살표가 같은 쪽을 가리키면 **가르쳐 주는 것이 같습니다.** 겉이 달라도 하나만 있으면 됩니다. 화살표가 제각각일수록 다양한 자료입니다. 이렇게 잰 점수를 **G-벤디(G-Vendi)**라 합니다.

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">자료 묶음마다 다양함 점수(G-벤디)를 매기고, 그것으로 배운 모델이 <b>처음 보는 종류의 문제</b>를 얼마나 잘 푸는지 쟀습니다. 묶음 하나가 점 하나입니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture19-open-questions.pdf#page=44" target="_blank" rel="noopener"><img src="/assets/img/cs224n/19/slides/p044.jpg" width="1280" height="720" alt="이 점수가 실력을 맞힐까" loading="lazy"><i style="left:5.4%;top:56%">1</i><i style="left:17.4%;top:72%">2</i><i style="left:20.4%;top:31%">3</i><i style="left:88.4%;top:58%">4</i></a><figcaption><p class="fx-o">다양함 점수가 높을수록 처음 보는 문제를 <b>더 잘 풉니다.</b></p><p class="fx-q">왼쪽의 세 단계를 훑은 뒤, 오른쪽 그래프에서 점들이 어느 쪽으로 올라가는지 보세요.</p><ol class="fx-s"><li><b>방향 모으기</b> 자료마다 숫자가 바뀔 방향을 셉니다.</li><li><b>줄이기</b> 1,024개로 줄입니다.</li><li><b>점수 내기</b> 방향이 실제로 몇 갈래인지 셉니다.</li><li><b>그래프</b> 자료의 양이 같아도(같은 색) 다양할수록 높습니다.</li></ol><dl class="fx-w"><div><dt>Data Diversity Score</dt><dd>다양함 점수</dd></div><div><dt>Relative OOD Accuracy</dt><dd>처음 보는 종류의 문제 성적</dd></div><div><dt>Proxy Model</dt><dd>대신 재는 작은 모델</dd></div><div><dt>R²</dt><dd>얼마나 잘 맞아떨어지나(1이면 완벽)</dd></div></dl><p class="fx-g"><b>그래서</b> 가르쳐 보기 <b>전에</b> 어느 자료가 좋을지 짐작할 수 있습니다. 가르치는 것은 비싸고 재는 것은 쌉니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture19-open-questions.pdf#page=44" target="_blank" rel="noopener">19강 슬라이드 p.44</a></p></figcaption></figure>

### 3.3 프리즘처럼 펼치기

하얀 빛이 프리즘을 지나면 일곱 색으로 펼쳐집니다. 이 방법도 뭉쳐 있는 자료를 펼쳐, **비어 있는 색**을 골라 채웁니다.

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">프리즘 합성의 공장입니다. 문제를 만드는 선생님은 320억 개짜리 모델이고, 배우는 학생은 70억 개짜리입니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture19-open-questions.pdf#page=46" target="_blank" rel="noopener"><img src="/assets/img/cs224n/19/slides/p046.jpg" width="1280" height="720" alt="넘치게 만들고 두 번 거르기" loading="lazy"><i style="left:9.4%;top:13%">1</i><i style="left:4.4%;top:39%">2</i><i style="left:47.4%;top:10%">3</i><i style="left:63.4%;top:60%">4</i><i style="left:18.4%;top:81%">5</i></a><figcaption><p class="fx-o">넘치게 만든 뒤, <b>드문 것만 남기고 틀린 것은 버립니다.</b></p><p class="fx-q">왼쪽을 위에서 아래로 내려가고, 깔때기를 크게 그린 오른쪽을 보세요.</p><ol class="fx-s"><li><b>선생님</b> 문제와 풀이를 잔뜩 만듭니다.</li><li><b>넘치는 자료</b> 대부분 서로 비슷합니다.</li><li><b>다양함 거르기</b> 방향이 비슷한 것끼리 묶고, 식구가 적은 무리를 골라 남깁니다.</li><li><b>품질 거르기</b> 여러 번 풀려 다수결과 다른 풀이는 버립니다.</li><li><b>학생</b> 걸러진 자료로 배웁니다. 이것을 되풀이합니다.</li></ol><dl class="fx-w"><div><dt>Overgenerated data</dt><dd>넘치게 만든 자료</dd></div><div><dt>Gradient-based diversity filter</dt><dd>방향으로 재는 다양함 거르기</dd></div><div><dt>Quality filter</dt><dd>품질 거르기</dd></div><div><dt>majority votes</dt><dd>다수결</dd></div></dl><p class="fx-g"><b>그래서</b> 선생님을 키우는 대신 <b>고르는 눈</b>을 키웠습니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture19-open-questions.pdf#page=46" target="_blank" rel="noopener">19강 슬라이드 p.46</a></p></figcaption></figure>

이렇게 만든 자료로 배운 70억 개짜리 모델은 비슷한 크기의 다른 모델들을 앞섰습니다. 놀라운 것은 재료입니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture19-open-questions.pdf#page=48">p.48</a>

<figure class="pic">
<div class="cols">
<div class="box c-tool"><span class="bt">20배 작은 선생님</span>남들은 6,710억 개짜리 R1에게 자료를 받았는데, 여기서는 <b>320억 개짜리</b>에게 받았습니다</div>
<div class="box c-tool"><span class="bt">사람이 단 정답 0개</span>여러 번 풀게 해서 <b>가장 많이 나온 답</b>을 정답으로 삼았습니다</div>
</div>
</figure>

여기서도 같은 말이 되풀이됩니다. **대충 만든** 합성 데이터의 결론은 **공들여 만든** 합성 데이터의 결론과 다릅니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture19-open-questions.pdf#page=41">p.41</a> <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture19-open-questions.pdf#page=49">p.49</a>

## 4. 처음부터 생각하며 배우기

### 4.1 생각은 왜 맨 나중에 배우나

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">모델은 세 단계를 차례로 거칩니다. 7강의 미리 가르치기, 8강의 모범 답으로 다듬기, 12강의 강화학습입니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture19-open-questions.pdf#page=53" target="_blank" rel="noopener"><img src="/assets/img/cs224n/19/slides/p053.jpg" width="1280" height="720" alt="지금 모델이 자라는 순서" loading="lazy"><i style="left:12.4%;top:49%">1</i><i style="left:38.4%;top:49%">2</i><i style="left:66.4%;top:49%">3</i><i style="left:13.4%;top:31%">4</i><i style="left:9.4%;top:87%">5</i></a><figcaption><p class="fx-o">스스로 <b>생각하기는 맨 마지막</b>에 덧붙습니다.</p><p class="fx-q">왼쪽에서 오른쪽으로 읽고, 위의 점선 화살표가 어디로 돌아가는지 보세요.</p><ol class="fx-s"><li><b>미리 가르치기</b> 세상 지식을 모읍니다.</li><li><b>모범 답 따라 하기</b> 생각하는 <b>모양</b>을 흉내 냅니다.</li><li><b>강화학습</b> 스스로 풀어 봅니다.</li><li><b>첫째 물음</b> 생각을 처음으로 앞당길 수 있을까?</li><li><b>둘째 물음</b> 그 이득이 끝까지 남을까, 씻겨 나갈까?</li></ol><dl class="fx-w"><div><dt>Pretraining</dt><dd>미리 가르치기</dd></div><div><dt>SFT</dt><dd>모범 답으로 다듬기</dd></div><div><dt>RLHF/RLVR</dt><dd>강화학습</dd></div><div><dt>Imitation Learning</dt><dd>따라 하기</dd></div><div><dt>Exploration Learning</dt><dd>스스로 해 보기</dd></div><div><dt>afterthought</dt><dd>뒤늦게 덧붙인 것</dd></div></dl><p class="fx-g"><b>그래서</b> 앞의 둘은 <b>따라 하기</b>이고 마지막만 <b>해 보기</b>입니다. 이 강의는 해 보기를 맨 앞으로 옮기려 합니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture19-open-questions.pdf#page=53" target="_blank" rel="noopener">19강 슬라이드 p.53</a></p></figcaption></figure>

사람으로 치면 12년 동안 **외우기만** 하다가 졸업 무렵에야 생각하는 법을 배우는 셈입니다(해설용 비유). 물음은 둘입니다. 처음부터 생각을 가르칠 수 있을까? 그렇게 얻은 것이 **끝까지 남을까**?

### 4.2 빈칸을 채우기 전에 생각하기

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">문장이 있습니다. "광합성은 식물과 조류, 일부 세균이 ( )을 써서 스스로 양분을 만드는 과정이다." 빈칸에 들 말은 sunlight(햇빛)입니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture19-open-questions.pdf#page=54" target="_blank" rel="noopener"><img src="/assets/img/cs224n/19/slides/p054.jpg" width="1280" height="720" alt="같은 빈칸, 두 가지 공부" loading="lazy"><i style="left:5.4%;top:58%">1</i><i style="left:51.4%;top:44%">2</i><i style="left:51.4%;top:67%">3</i><i style="left:42.4%;top:77%">4</i></a><figcaption><p class="fx-o">보통은 <b>바로 맞히고</b>, RLP는 <b>까닭을 적은 뒤</b> 맞힙니다.</p><p class="fx-q">위의 문장에서 왼쪽 길과 오른쪽 길을 따로 내려가 보세요.</p><ol class="fx-s"><li><b>왼쪽: 보통</b> 많이 본 모양대로 채웁니다.</li><li><b>오른쪽: 생각</b> "광합성은 태양의 힘을 쓴다. 그러니 다음 말은 햇빛일 것이다."</li><li><b>오른쪽: 맞히기</b> 문장과 생각을 함께 보고 채웁니다.</li><li><b>같은 답</b> 둘 다 햇빛입니다.</li></ol><dl class="fx-w"><div><dt>Next Token Prediction</dt><dd>다음 말 맞히기</dd></div><div><dt>context</dt><dd>앞의 글</dd></div><div><dt>thought</dt><dd>생각</dd></div><div><dt>Pattern Completion</dt><dd>모양 채우기</dd></div><div><dt>Reasoning driven prediction</dt><dd>생각해서 맞히기</dd></div></dl><p class="fx-g"><b>그래서</b> 답은 같아도 배우는 것이 다릅니다. 오른쪽은 <b>왜 그런지</b>가 글로 남아 그것까지 가르칠 수 있습니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture19-open-questions.pdf#page=54" target="_blank" rel="noopener">19강 슬라이드 p.54</a></p></figcaption></figure>

이것이 <a class="term" href="#c-rlp">RLP</a>(reinforcement learning pretraining)입니다. 그런데 강화학습에는 상이 필요합니다. 수학은 답을 맞혀 보면 되지만, 인터넷 글에 붙인 생각이 **좋은 생각인지** 누가 알려 줄까요?

답이 아름답습니다. **다음 말이 알려 줍니다.** 생각하기 전보다 생각한 뒤에 진짜 다음 말을 더 잘 맞혔다면, 그 생각은 도움이 된 것입니다.

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">앞의 글(x)이 하나 있습니다. 이것을 두 갈래로 보냅니다. 한쪽은 생각 없이 다음 말을 맞히고, 다른 쪽은 생각(z)을 여러 개 적은 뒤 맞힙니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture19-open-questions.pdf#page=56" target="_blank" rel="noopener"><img src="/assets/img/cs224n/19/slides/p056.jpg" width="1280" height="720" alt="상을 매기는 장치" loading="lazy"><i style="left:10.4%;top:23%">1</i><i style="left:10.4%;top:60%">2</i><i style="left:48.4%;top:63%">3</i><i style="left:77.4%;top:49%">4</i><i style="left:88.4%;top:66%">5</i></a><figcaption><p class="fx-o">두 점수의 <b>차이</b>가 그 생각의 상입니다.</p><p class="fx-q">위쪽 길과 아래쪽 길을 따로 따라가다가 오른쪽 동그라미에서 만나는 것을 보세요.</p><ol class="fx-s"><li><b>위: 생각 없이</b> 조금 예전의 자신입니다. 비교의 기준이 됩니다.</li><li><b>아래: 생각하기</b> 같은 글에 생각을 여러 가지로 적어 봅니다.</li><li><b>생각하고 맞히기</b> 생각마다 진짜 다음 말을 맞힐 확률을 냅니다.</li><li><b>빼기</b> 생각한 쪽에서 생각 없는 쪽을 뺍니다.</li><li><b>상</b> 도움이 됐으면 더하기, 방해가 됐으면 빼기입니다.</li></ol><dl class="fx-w"><div><dt>No-Think Baseline</dt><dd>생각 없이 맞히는 기준</dd></div><div><dt>Thought Policy</dt><dd>생각을 적는 모델</dd></div><div><dt>EMA</dt><dd>천천히 따라오는 예전의 자신</dd></div><div><dt>Information Gain Reward</dt><dd>얻은 정보만큼의 상</dd></div><div><dt>Dense</dt><dd>촘촘한</dd></div></dl><p class="fx-g"><b>그래서</b> 정답을 아는 사람이 없어도 됩니다. <b>글의 다음 말</b>이 늘 정답을 쥐고 있습니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture19-open-questions.pdf#page=56" target="_blank" rel="noopener">19강 슬라이드 p.56</a></p></figcaption></figure>

<figure class="pic">
<div class="cols three">
<div class="box c-tool"><span class="bt">채점자가 필요 없다</span>다음 말이 곧 정답입니다. <b>아무 글이나</b> 교재가 됩니다</div>
<div class="box c-tool"><span class="bt">상을 자주 받는다</span>문제 하나에 한 번이 아니라 <b>낱말마다</b> 받습니다</div>
<div class="box c-tool"><span class="bt">크게 할 수 있다</span>원래 쓰던 인터넷 글을 그대로 씁니다 <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture19-open-questions.pdf#page=63">p.63</a></div>
</div>
</figure>

### 4.3 남는가

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">생각을 적으면 계산이 더 듭니다. 그러니 공정하게 하려면 상대도 그만큼 계산을 쓰게 해야 합니다. 17억 개짜리 모델로 견줬습니다. 상대는 같은 계산으로 글을 <b>35배 더</b> 읽었습니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture19-open-questions.pdf#page=60" target="_blank" rel="noopener"><img src="/assets/img/cs224n/19/slides/p060.jpg" width="1280" height="720" alt="계산을 똑같이 들였을 때" loading="lazy"><i style="left:85.4%;top:77%">1</i><i style="left:88.4%;top:72%">2</i><i style="left:91.4%;top:69%">3</i><i style="left:95.4%;top:63%">4</i></a><figcaption><p class="fx-o">그래도 생각하며 읽은 쪽이 평균 <b>14%</b> 높았습니다.</p><p class="fx-q">오른쪽 그래프에서 맨 오른쪽 묶음(Overall)의 네 막대를 왼쪽부터 보세요.</p><ol class="fx-s"><li><b>원래 모델</b> 30점입니다.</li><li><b>같은 양을 더 읽음</b> 35점입니다.</li><li><b>35배 더 읽음</b> 38점입니다.</li><li><b>생각하며 읽음(RLP)</b> 43점입니다.</li></ol><dl class="fx-w"><div><dt>CPT</dt><dd>이어서 더 읽히기</dd></div><div><dt>TM</dt><dd>읽은 양을 맞춤</dd></div><div><dt>FM</dt><dd>계산량을 맞춤</dd></div><div><dt>Average Accuracies</dt><dd>평균 점수</dd></div><div><dt>compute equivalent</dt><dd>계산을 똑같이</dd></div></dl><p class="fx-g"><b>그래서</b> 많이 읽는 것보다 <b>적게 읽고 생각하는 것</b>이 나았습니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture19-open-questions.pdf#page=60" target="_blank" rel="noopener">19강 슬라이드 p.60</a></p></figcaption></figure>

그 뒤에 보통의 다듬기를 똑같이 해도 앞선 만큼이 **사라지지 않고** 8%쯤 남았습니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture19-open-questions.pdf#page=59">p.59</a> 120억 개짜리 모델에서도 통했습니다. 2,000억 토큰(token)을 덜 읽었는데도 평균 35% 높았습니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture19-open-questions.pdf#page=61">p.61</a>

비슷한 물음을 자료 쪽에서 던진 연구도 있습니다. 강화학습 대신, 미리 가르칠 때 **생각이 적힌 글**을 섞어 읽혔습니다. 앞당겨 넣기(front-loading reasoning)입니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture19-open-questions.pdf#page=64">p.64~65</a> 그것을 빼먹은 모델이 나중에 두 배로 공부하면 따라잡을까요?

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">생각이 적힌 글을 처음부터 읽은 모델과, 읽지 않은 모델이 있습니다. 읽지 않은 쪽에게는 나중에 모범 답을 <b>두 배로</b> 줬습니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture19-open-questions.pdf#page=66" target="_blank" rel="noopener"><img src="/assets/img/cs224n/19/slides/p066.jpg" width="1280" height="720" alt="뒤늦게 두 배로 공부하면" loading="lazy"><i style="left:51.4%;top:78%">1</i><i style="left:54.4%;top:75%">2</i><i style="left:60.4%;top:62%">3</i></a><figcaption><p class="fx-o">뒤늦게 두 배로 공부해도 <b>따라잡지 못했습니다.</b></p><p class="fx-q">맨 오른쪽 묶음(Overall)에서 가운데 막대와 오른쪽 막대를 견주세요.</p><ol class="fx-s"><li><b>읽지 않음</b> 29.9점입니다.</li><li><b>읽지 않고 두 배로 공부</b> 34점입니다.</li><li><b>처음부터 읽음</b> 37.3점입니다.</li></ol><dl class="fx-w"><div><dt>No-Reason Base</dt><dd>생각이 적힌 글을 안 읽은 모델</dd></div><div><dt>SFT (2x)</dt><dd>모범 답 두 배</dd></div><div><dt>Reason Base</dt><dd>생각이 적힌 글을 읽은 모델</dd></div><div><dt>irreplaceable</dt><dd>바꿀 수 없는</dd></div></dl><p class="fx-g"><b>그래서</b> 비교한 "읽은 모델" 가운데 <b>가장 약한 것</b>인데도 그랬습니다. 밑바탕은 나중에 채우기 어렵습니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture19-open-questions.pdf#page=66" target="_blank" rel="noopener">19강 슬라이드 p.66</a></p></figcaption></figure>

어려운 강화학습까지 마친 뒤에도 평균 19%, 가장 어려운 수학 시험(AIME)에서는 39.3% 앞섰습니다. 그리고 요령이 하나 나왔습니다. **미리 가르칠 때는 다양하게, 다듬을 때는 좋은 것만.** <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture19-open-questions.pdf#page=67">p.67</a>

## 5. 함께 만들기

마지막 무기는 협력입니다. 오픈소트(OpenThoughts)는 여러 대학과 연구소의 수십 명이 모여 **생각하는 법을 가르치는 자료**를 만들고 모두에게 공개한 일입니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture19-open-questions.pdf#page=70">p.70</a>

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">오픈소트 팀이 자료를 만든 길입니다. 여러 문제 모음에서 시작해 자료 120만 개가 됩니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture19-open-questions.pdf#page=71" target="_blank" rel="noopener"><img src="/assets/img/cs224n/19/slides/p071.jpg" width="1280" height="720" alt="자료를 고르는 공장" loading="lazy"><i style="left:7.4%;top:42%">1</i><i style="left:22.4%;top:22%">2</i><i style="left:37.4%;top:28%">3</i><i style="left:80.4%;top:51%">4</i><i style="left:71.4%;top:39%">5</i></a><figcaption><p class="fx-o">많이 모아 <b>대부분 버리고</b>, 남은 문제마다 답을 여럿 답니다.</p><p class="fx-q">띠의 굵기가 문제의 수입니다. 띠가 어디서 가늘어지고 어디서 다시 굵어지는지 보세요.</p><ol class="fx-s"><li><b>문제 모음</b> 수학, 코드, 과학 문제를 있는 대로 모읍니다.</li><li><b>고르기</b> 좋은 문제만 남깁니다.</li><li><b>겹친 것 빼기</b> 똑같은 문제를 없앱니다.</li><li><b>7만 5천 개</b> 섞어서 남은 문제입니다.</li><li><b>답 16개씩</b> 문제마다 풀이를 열여섯 개 답니다. 그래서 120만 개가 됩니다.</li></ol><dl class="fx-w"><div><dt>Source Datasets</dt><dd>원래 자료 모음</dd></div><div><dt>Filter Questions</dt><dd>문제 고르기</dd></div><div><dt>Deduplicate</dt><dd>겹친 것 빼기</dd></div><div><dt>Randomly Sample</dt><dd>아무렇게나 뽑기</dd></div><div><dt>Generate Multiple Answers</dt><dd>답 여럿 만들기</dd></div></dl><p class="fx-g"><b>그래서</b> 단계마다 이렇게도 저렇게도 해 보며 <b>천 번 넘게</b> 실험했습니다. 혼자서는 못 할 일입니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture19-open-questions.pdf#page=71" target="_blank" rel="noopener">19강 슬라이드 p.71</a></p></figcaption></figure>

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">생각하는 법을 가르치는 공개 자료 여럿을 같은 모델에 먹였습니다. 자료의 양을 300개에서 120만 개쯤까지 늘리며 수학, 코드, 과학 시험을 봤습니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture19-open-questions.pdf#page=72" target="_blank" rel="noopener"><img src="/assets/img/cs224n/19/slides/p072.jpg" width="1280" height="720" alt="같은 양이면 어느 자료가 나은가" loading="lazy"><i style="left:29.4%;top:31%">1</i><i style="left:62.4%;top:33%">2</i><i style="left:90.4%;top:29%">3</i><i style="left:25.4%;top:70%">4</i></a><figcaption><p class="fx-o">거의 모든 양에서 <b>함께 만든 자료</b>가 가장 높습니다.</p><p class="fx-q">그래프마다 빨간 선을 왼쪽에서 오른쪽으로 따라가세요.</p><ol class="fx-s"><li><b>수학(AIME 2025)</b> 100만 개를 넘겨 53점입니다. 다른 자료는 41점 이하입니다.</li><li><b>코드(LiveCodeBench)</b> 52점쯤입니다.</li><li><b>과학(GPQA)</b> 적은 양에서도 앞서고, 끝에서는 파란 선과 만납니다.</li><li><b>회색 점선</b> 가르치기 전의 점수입니다.</li></ol><dl class="fx-w"><div><dt>Dataset Size</dt><dd>자료의 양</dd></div><div><dt>Accuracy</dt><dd>맞힌 비율</dd></div><div><dt>reasoning dataset recipe</dt><dd>생각하는 법을 가르치는 자료 만드는 법</dd></div></dl><p class="fx-g"><b>그래서</b> 값비싼 비밀 자료가 아니라 <b>누구나 받을 수 있는</b> 자료로 이룬 결과입니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture19-open-questions.pdf#page=72" target="_blank" rel="noopener">19강 슬라이드 p.72</a></p></figcaption></figure>

이 자료로 모범 답만 보고 배운 모델은 **강화학습까지 한 모델들보다** 평균 점수가 높았습니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture19-open-questions.pdf#page=73">p.73</a> 흔히 "모범 답으로 배우면 외우기만 하고, 강화학습이라야 응용한다"고 합니다. 이것도 **얼마나 공들였느냐**에 달린 말이었습니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture19-open-questions.pdf#page=36">p.36</a> <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture19-open-questions.pdf#page=74">p.74</a>

교수의 마무리 말은 소박합니다. "인생에 쉬운 일은 없다. 그래도 애쓰면 다 된다. **자존심이 적이다.**" <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture19-open-questions.pdf#page=75">p.75</a>

## 6. 아직 답이 없는 물음

### 6.1 지식의 우주

한 학기를 한 줄로 줄이면 이렇습니다. 인터넷 글로 미리 가르치고, 시험 문제 같은 글로 다듬고, 강화학습으로 풀어 보게 합니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture19-open-questions.pdf#page=78">p.78</a> 그리고 그 모두가 **자료 이야기**입니다. 인터넷 글이 모자라니 사람에게 쓰게 하고, 그래도 모자라니 AI에게 만들게 했습니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture19-open-questions.pdf#page=79">p.79</a> 그 밖에는 무엇이 있을까요?

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">우주 전체가 세상의 모든 지식이라고 합시다. 지금까지 모델에게 먹인 것은 그 가운데 어디쯤일까요?</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture19-open-questions.pdf#page=83" target="_blank" rel="noopener"><img src="/assets/img/cs224n/19/slides/p083.jpg" width="1280" height="720" alt="아직 아무도 적지 않은 지식" loading="lazy"><i style="left:5.4%;top:56%">1</i><i style="left:24.4%;top:55%">2</i><i style="left:24.4%;top:70%">3</i><i style="left:56.4%;top:64%">4</i><i style="left:77.4%;top:64%">5</i></a><figcaption><p class="fx-o">우리가 쓴 것은 우주의 <b>작은 귀퉁이</b>입니다.</p><p class="fx-q">왼쪽 아래의 하얀 상자가 지금까지 먹인 것입니다. 하얀 상자 안의 셋을 먼저 읽고, 오른쪽의 빈 칸 둘을 보세요.</p><ol class="fx-s"><li><b>인터넷 글</b> 석유통이 바닥을 드러냈습니다.</li><li><b>다른 모델에게 받은 것</b> 13강의 증류입니다.</li><li><b>사람이 적어 준 것</b> 전문가의 답입니다.</li><li><b>아주 깊은 생각</b> 오래 추리해서만 닿을 수 있는 지식입니다.</li><li><b>남다른 흉내 내기</b> 가상 세계에서 해 봐야 아는 지식입니다.</li></ol><dl class="fx-w"><div><dt>Synthetic Data</dt><dd>만들어 낸 자료</dd></div><div><dt>Distillation</dt><dd>증류</dd></div><div><dt>Annotation</dt><dd>사람이 적은 답</dd></div><div><dt>Extreme Scaling of Reasoning</dt><dd>아주 깊이 생각하기</dd></div><div><dt>Simulation</dt><dd>흉내 낸 세계</dd></div></dl><p class="fx-g"><b>그래서</b> 오른쪽을 채우는 일은 있던 글을 베끼는 것이 아니라 <b>새 지식을 찾아내는 일</b>, 곧 과학자의 일과 닮았습니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture19-open-questions.pdf#page=83" target="_blank" rel="noopener">19강 슬라이드 p.83</a></p></figcaption></figure>

### 6.2 AI와 사람은 얼마나 닮았나

<figure class="pic">
<div class="cols">
<div class="box c-tool"><span class="bt">닮은 점</span>생각처럼 보이는 것이 사실은 외운 것일 때가 많습니다. 새로 해 보기와 아는 것 쓰기 사이에서 고민합니다. 다양한 경험이 배움을 돕습니다</div>
<div class="box c-plan"><span class="bt">다른 점</span>AI는 훨씬 많은 자료와 계산과 기억을 씁니다. 대신 <b>간추려 개념을 만드는 힘</b>은 약합니다. 배우는 때와 쓰는 때가 딱 나뉘어 있습니다 <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture19-open-questions.pdf#page=87">p.87</a></div>
</div>
</figure>

그리고 지금의 AI는 사람 없이 생기지 않았습니다. 사람이 쓴 인터넷 글, 사람이 낸 돈, 사람이 고른 답, 사람의 번득이는 생각이 들어 있습니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture19-open-questions.pdf#page=88">p.88</a>

### 6.3 마지막 물음 셋

<figure class="pic">
<div class="cols three">
<div class="box c-llm"><span class="bt">지능이란 무엇인가</span>지능을 설명하는 <b>새 이론</b>이 필요하지 않을까? 하나가 아니라 여럿일까?</div>
<div class="box c-plan"><span class="bt">앎과 생각이란</span>아는 것과 생각하는 것을 다시 설명할 수 있을까?</div>
<div class="box c-mem"><span class="bt">작은 기억은 흠일까, 복일까</span>사람은 100만 토큰을 한꺼번에 들고 있지 못합니다. 그래서 <b>간추리고 잊습니다.</b> 이것은 모자람일까요, 축복일까요? <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture19-open-questions.pdf#page=89">p.89</a></div>
</div>
</figure>

셋째 물음은 오래 곱씹을 만합니다. 다 기억할 수 없기에 우리는 이름을 붙이고, 줄이고, 이야기를 만듭니다. 어쩌면 **생각은 다 기억하지 못해서 생겨난 것**일지도 모릅니다(해설).

## 7. 마무리: 배운 내용과 용어 QnA

### 7.1 한눈에 다시 보기

<ul class="timeline">
  <li class="era"><span class="when">2020</span><span class="era-name">크게 키우기</span><span class="why">크기와 자료를 늘리면 좋아짐<br><b>막힌 곳:</b> 돈이 많은 곳만 할 수 있고 자료가 바닥남</span></li>
  <li class="era"><span class="when">2025</span><span class="era-name">짧은 강화학습</span><span class="why">생각하는 버릇을 빨리 얻음<br><b>막힌 곳:</b> 같은 답만 되풀이하고 새 풀이를 못 찾음</span></li>
  <li class="era"><span class="when">2025</span><span class="era-name">ProRL</span><span class="why">엔트로피를 지키며 아주 오래 가르침<br><b>막힌 곳:</b> 아주 약한 모델에도 될지는 모름</span></li>
  <li class="era"><span class="when">2025</span><span class="era-name">프리즘 합성</span><span class="why">배우는 방향이 다른 자료만 골라 채움<br><b>막힌 곳:</b> 새 지식은 여전히 어디선가 와야 함</span></li>
  <li class="era"><span class="when">2026</span><span class="era-name">RLP, 앞당겨 넣기</span><span class="why">미리 가르칠 때부터 생각하게 함<br><b>막힌 곳:</b> 아주 큰 모델에서 얼마나 통할지</span></li>
</ul>

### 7.2 배운 내용 QnA

답을 먼저 떠올려 보고 펼쳐 보세요.

<details class="qa"><summary><span class="qn">Q1</span>강화학습이 새 능력을 주지 않는다는 근거는 무엇이었나요?</summary><div class="qa-a"><p>한 번에 맞히는 비율은 올랐지만, 여러 번 풀어 한 번이라도 맞히는 비율은 오히려 원래 모델보다 낮았습니다.</p></div></details>
<details class="qa"><summary><span class="qn">Q2</span>ProRL은 그것을 어떻게 뒤집었나요?</summary><div class="qa-a"><p>엔트로피가 0으로 떨어지지 않게 돌보며 아주 오래 가르쳤습니다. 그러자 열여섯 번 풀 때의 점수도 함께 올랐습니다.</p></div></details>
<details class="qa"><summary><span class="qn">Q3</span>두 문제가 정말 다른지 프리즘 합성은 무엇으로 재나요?</summary><div class="qa-a"><p>그 문제를 보고 모델의 숫자가 어느 쪽으로 바뀌는지로 잽니다. 같은 쪽이면 겉이 달라도 가르쳐 주는 것이 같습니다.</p></div></details>
<details class="qa"><summary><span class="qn">Q4</span>RLP는 채점자 없이 어떻게 상을 주나요?</summary><div class="qa-a"><p>생각을 적기 전과 후에 진짜 다음 말을 얼마나 잘 맞히는지 견줍니다. 더 잘 맞히게 된 만큼이 상입니다.</p></div></details>
<details class="qa"><summary><span class="qn">Q5</span>이 강의에서 되풀이되는 교훈은 무엇인가요?</summary><div class="qa-a"><p>대충 해 보고 내린 결론은 공들여 한 결론과 다르다는 것입니다. 강화학습, 모범 답으로 배우기, 합성 데이터에서 모두 그랬습니다.</p></div></details>

### 7.3 용어 QnA

본문에서 누르면 열리던 설명을 모았습니다. 한 줄로 답해 본 뒤 펼쳐 보세요.

{% include concepts/scaling.html %}
{% include concepts/rl.html %}
{% include concepts/passk.html %}
{% include concepts/entropy.html %}
{% include concepts/dapo.html %}
{% include concepts/synthdata.html %}
{% include concepts/modecollapse.html %}
{% include concepts/vendi.html %}
{% include concepts/graddesc.html %}
{% include concepts/rlp.html %}
{% include concepts/llm.html %}
{% include concepts/grpo.html %}
{% include concepts/decoding.html %}
{% include concepts/hallucination.html %}
{% include concepts/rag.html %}
{% include concepts/react.html %}
{% include concepts/cot.html %}

여기까지가 CS224N 한 학기입니다. 2강에서 낱말 하나를 숫자 몇백 개로 바꾸는 것에서 시작해, 스스로 생각하며 배우는 모델까지 왔습니다. 그 사이를 이은 실은 처음부터 끝까지 하나, **다음 말 맞히기**였습니다. 전체 지도를 다시 보고 싶다면 [안내 글](/lectures/nlp-foundations/2026/11/30/cs224n-00-overview.html)로 돌아가세요.

## 참고문헌

1. Yejin Choi (2026). *The Art of Artificial Reasoning for (Small) Language Models*, CS224N Lecture 19, Stanford University.
2. Yue et al. (2025). *Does Reinforcement Learning Really Incentivize Reasoning Capacity in LLMs Beyond the Base Model?* arXiv:2504.13837
3. Shao et al. (2025). *Spurious Rewards: Rethinking Training Signals in RLVR*. arXiv:2506.10947
4. Liu et al. (2025). *ProRL: Prolonged Reinforcement Learning Expands Reasoning Boundaries in Large Language Models*. arXiv:2505.24864
5. Jung et al. (2025). *Prismatic Synthesis: Gradient-based Data Diversification Boosts Generalization in LLM Reasoning*. arXiv:2505.20161
6. Hatamizadeh et al. (2025). *RLP: Reinforcement as a Pretraining Objective*. arXiv:2510.01265 · Akter et al. (2025). *Front-Loading Reasoning*. arXiv:2510.03264
7. Guha et al. (2025). *OpenThoughts: Data Recipes for Reasoning Models*. arXiv:2506.04178
