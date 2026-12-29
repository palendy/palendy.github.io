---
title: "사후학습 — 이어 쓰기 기계를 말 듣는 비서로 바꾸기"
subtitle: "CS224N 8강 · 지시 튜닝, 사람의 선호로 배우는 RLHF, 그리고 DPO"
date: 2026-11-30 00:08:00 +0900
last_modified_at: 2026-12-29
categories: [lectures, llm-training]
tags: [Post-training, Instruction Tuning, RLHF, PPO, Reward Model, DPO, GRPO, InstructGPT]
series: "Stanford CS224N 딥러닝 자연어 처리"
lecture_no: 8
lecture_date: "2026-01-29 (목)"
part: "3부 · LLM 만들기와 길들이기"
deck: true
summary: "인터넷을 다 읽은 모델에게 \"달 착륙을 설명해 줘\"라고 하면 비슷한 부탁만 늘어놓았습니다. 부탁과 답을 보여 주고, 사람이 더 좋아하는 답 쪽으로 밀어 주어 챗GPT가 되기까지, 그리고 그 방법의 빈틈까지 따라갑니다."
lesson: true
read_min: 27
---

<aside class="source-box"><p class="source-h">이 글은</p><p>Stanford CS224N 8강을 처음 배우는 사람의 눈높이로 다시 쓴 비공식 노트입니다. <a class="term" href="#c-llm">이렇게 표시된 용어</a>를 누르면 자세한 설명이 열리고, 닫으면 읽던 자리로 돌아옵니다. 옆에 붙인 쪽수를 누르면 원본 슬라이드가 열립니다.</p><table><tr><th>강의</th><td>Stanford <a href="https://web.stanford.edu/class/cs224n/" rel="noopener">CS224N: Natural Language Processing with Deep Learning</a> (2026 겨울) · 8강 Post-training</td></tr><tr><th>원본</th><td><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture08-posttraining.pdf" rel="noopener">8강 슬라이드 PDF</a></td></tr><tr><th>영상</th><td><a href="https://youtu.be/35X6zlhoCy4" rel="noopener">비슷한 내용의 공개 영상</a> · 2026 겨울 학기 영상은 수강생에게만 공개됩니다. 링크는 같은 주제를 다룬 2024 봄 10강(Archit Sharma)입니다.</td></tr></table></aside>

<div class="tldr" markdown="1">
먼저 결론만

- 사전학습(pretraining)만 한 모델은 **이어 쓰기**를 잘할 뿐, 부탁을 들어주지 않습니다. 비서로 바꾸는 단계가 사후학습(post-training)입니다.
- 1단계는 **지시 튜닝(instruction tuning)**입니다. 부탁과 좋은 답의 짝을 많이 보여 줍니다.
- 2단계는 **RLHF**입니다. 답 둘을 놓고 사람이 고른 쪽으로 밀어 줍니다. 챗GPT를 만든 방법입니다.
- **DPO**는 같은 목표를 훨씬 간단하게 이룹니다. 다만 "사람이 좋아하는 것"과 "맞는 것"은 다르다는 문제가 남습니다.
</div>

7강에서 GPT-3까지 왔습니다. 읽은 글의 양도 무섭게 늘었습니다.

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">모델이 배우는 동안 읽은 토큰의 수를 동그라미 크기로 나타냈습니다. 견주려고 13살 아이가 그때까지 들은 말의 양도 함께 놓았습니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture08-posttraining.pdf#page=4" target="_blank" rel="noopener"><img src="/assets/img/cs224n/08/slides/p004.jpg" width="1280" height="721" alt="모델마다 배우며 읽은 글의 양입니다" loading="lazy"><i style="left:4.4%;top:67%">1</i><i style="left:16.4%;top:67%">2</i><i style="left:44.4%;top:67%">3</i><i style="left:69.4%;top:67%">4</i></a><figcaption><p class="fx-o">네 해 만에 읽은 양이 <b>수백 배</b>가 됐고, 사람과는 견줄 수도 없습니다.</p><p class="fx-q">왼쪽에서 오른쪽으로 가며 동그라미가 커지는 것을 보세요.</p><ol class="fx-s"><li><b>13살 사람</b> 1억이 안 됩니다. 점으로도 잘 안 보입니다.</li><li><b>BERT (2018)</b> 30억입니다.</li><li><b>GPT-3 (2020)</b> 2,000억입니다.</li><li><b>친칠라 (2022)</b> 1조 4천억입니다.</li></ol><dl class="fx-w"><div><dt># tokens seen during training</dt><dd>배우며 읽은 토큰의 수</dd></div><div><dt>Billion</dt><dd>십억</dd></div><div><dt>Trillion</dt><dd>조</dd></div></dl><p class="fx-g"><b>그래서</b> 아이는 <b>만 배 넘게 적게</b> 듣고도 말을 배웁니다. 지금의 방법이 얼마나 많이 읽혀야 하는지 보여 줍니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture08-posttraining.pdf#page=4" target="_blank" rel="noopener">8강 슬라이드 p.4</a></p></figcaption></figure>

이만큼 읽은 모델은 시험 문제를 풀고 코드를 쓰고 식단을 짭니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture08-posttraining.pdf#page=5">p.5</a> 하지만 아직 챗GPT는 아닙니다. 이 강의는 **"빈칸 채우기 기계"에서 "무엇을 도와드릴까요?"까지** 가는 길입니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture08-posttraining.pdf#page=6">p.6</a>

## 1. 이어 쓰기와 도와주기는 다르다

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">넣은 글은 "6살 아이에게 달 착륙을 몇 문장으로 설명해 줘"입니다. GPT-3이 이어 쓴 것을 보겠습니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture08-posttraining.pdf#page=8" target="_blank" rel="noopener"><img src="/assets/img/cs224n/08/slides/p008.jpg" width="1280" height="721" alt="GPT-3에게 부탁을 해 봤습니다" loading="lazy"><i style="left:2.2%;top:23%">1</i><i style="left:2.2%;top:39%">2</i><i style="left:2.2%;top:82%">3</i></a><figcaption><p class="fx-o">설명을 하지 않고 <b>비슷한 부탁을 네 개 더</b> 지어냈습니다.</p><p class="fx-q">위가 우리가 넣은 글(PROMPT), 아래가 모델이 쓴 글(COMPLETION)입니다.</p><ol class="fx-s"><li><b>넣은 글</b> 달 착륙을 설명해 달라고 했습니다.</li><li><b>이어 쓴 글</b> "6살에게 중력을 설명해 줘", "상대성 이론을 설명해 줘", "빅뱅을…", "진화를…"</li><li><b>아래 글</b> 모델이 사용자의 바람과 <b>맞춰져 있지 않다</b>는 말입니다.</li></ol><dl class="fx-w"><div><dt>PROMPT</dt><dd>넣은 글</dd></div><div><dt>COMPLETION</dt><dd>이어 쓴 글</dd></div><div><dt>aligned with user intent</dt><dd>사용자의 뜻에 맞춰진</dd></div><div><dt>Finetuning to the rescue</dt><dd>다듬기가 구하러 온다</dd></div></dl><p class="fx-g"><b>그래서</b> 문제집의 한 줄을 본 셈 치고 <b>다음 문제들을 써 준 것</b>입니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture08-posttraining.pdf#page=8" target="_blank" rel="noopener">8강 슬라이드 p.8</a></p></figcaption></figure>

모델이 바보라서가 아닙니다. 인터넷에서 이런 문장 뒤에는 비슷한 문장이 줄줄이 오는 일이 많으니, **배운 대로** 이어 썼을 뿐입니다. 사용자가 바라는 것과 모델이 하려는 것이 어긋나 있습니다. 이 둘을 맞추는 일을 **정렬(alignment)**이라고 합니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture08-posttraining.pdf#page=8">p.8~9</a>

## 2. 지시 튜닝: 부탁과 답을 보여 주기

### 2.1 여러 일을 한꺼번에

7강의 파인튜닝(fine-tuning)은 **한 가지 일**에 맞췄습니다. 이번에는 수백, 수천 가지 부탁을 한꺼번에 가르칩니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture08-posttraining.pdf#page=10">p.10~11</a> 그러면 "이런 모양의 글은 부탁이고, 다음에는 답이 와야 한다"는 것을 배웁니다. <a class="term" href="#c-instructtune">지시 튜닝</a>입니다.

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">모델 하나에게 여러 종류의 부탁과 바라는 답을 짝지어 가르칩니다. 다 가르친 뒤에는 다른 부탁으로 시험을 봅니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture08-posttraining.pdf#page=12" target="_blank" rel="noopener"><img src="/assets/img/cs224n/08/slides/p012.jpg" width="1280" height="721" alt="위쪽에서 배우고 아래쪽에서 시험합니다" loading="lazy"><i style="left:10.4%;top:24%">1</i><i style="left:10.4%;top:43%">2</i><i style="left:60.4%;top:43%">3</i><i style="left:11.4%;top:77%">4</i><i style="left:60.4%;top:77%">5</i></a><figcaption><p class="fx-o">여러 종류의 부탁으로 가르친 뒤, <b>한 번도 안 본 종류</b>의 부탁으로 시험합니다.</p><p class="fx-q">왼쪽이 부탁, 가운데가 모델, 오른쪽이 바라는 답입니다. 점선 위가 가르치기, 아래가 시험입니다. 점선 위를 먼저 보고 아래를 보세요. 왼쪽에서 오른쪽으로 읽습니다.</p><ol class="fx-s"><li><b>위 왼쪽: 배우는 부탁</b> "질소의 끓는점은?"처럼 바로 답하는 것입니다.</li><li><b>위 왼쪽 둘째</b> "사과가 23개 있었는데 20개를 쓰고 6개를 더 샀다. 차근차근 생각해서 답해 줘."</li><li><b>그 답</b> 풀이를 쓰고 9개라고 답합니다.</li><li><b>점선 아래: 시험</b> "제프리 힌턴은 조지 워싱턴과 이야기할 수 있을까? 까닭을 먼저 말해 줘."</li><li><b>그 답</b> 태어나고 죽은 해를 견줘 "아니오"라고 합니다. 이런 물음은 <b>배운 적이 없습니다.</b></li></ol><dl class="fx-w"><div><dt>Instruction finetuning</dt><dd>지시 튜닝</dd></div><div><dt>unseen tasks</dt><dd>본 적 없는 일</dd></div><div><dt>Give the rationale</dt><dd>까닭을 말해라</dd></div></dl><p class="fx-g"><b>그래서</b> 여러 가지 부탁을 들어 보면 <b>부탁이라는 것 자체</b>를 알아듣게 됩니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture08-posttraining.pdf#page=12" target="_blank" rel="noopener">8강 슬라이드 p.12</a></p></figcaption></figure>

### 2.2 많이, 크게

부탁의 종류를 1,600가지 넘게, 예시를 300만 개 넘게 모은 자료도 나왔습니다. 번역, 분류, 고쳐 쓰기, 묻고 답하기가 다 들어 있습니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture08-posttraining.pdf#page=13">p.13</a> 이런 모델을 재려고 여러 과목을 한꺼번에 보는 시험도 새로 만들었습니다.

<figure class="pic">
<div class="cols">
<div class="box c-mem"><span class="bt">MMLU</span>천문학부터 법까지 <b>57과목</b>의 객관식 시험입니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture08-posttraining.pdf#page=14">p.14~16</a></div>
<div class="box c-plan"><span class="bt">BIG-Bench</span>200가지가 넘는 별난 과제 모음입니다. 글자 그림을 보고 무엇인지 맞히는 문제도 있습니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture08-posttraining.pdf#page=17">p.17</a></div>
</div>
</figure>

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">T5를 다섯 가지 크기로 준비하고, 부탁 1,800가지로 더 가르친 것(Flan-T5)과 견줬습니다. 점수는 MMLU와 BIG-bench를 합친 것입니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture08-posttraining.pdf#page=18" target="_blank" rel="noopener"><img src="/assets/img/cs224n/08/slides/p018.jpg" width="1280" height="721" alt="같은 T5를 지시 튜닝 전과 후로 견줬습니다" loading="lazy"><i style="left:50.4%;top:24%">1</i><i style="left:50.4%;top:50%">2</i><i style="left:50.4%;top:75%">3</i></a><figcaption><p class="fx-o">다듬으면 모두 좋아지고, <b>큰 모델일수록 더 많이</b> 좋아집니다.</p><p class="fx-q">두 줄씩 짝입니다. 괄호 안의 파란 숫자가 오른 만큼입니다.</p><ol class="fx-s"><li><b>가장 작은 것 (8천만 개)</b> −9.2에서 −3.1로, 6.1점 올랐습니다.</li><li><b>가운데 (7억 8천만 개)</b> 18.8점 올랐습니다.</li><li><b>가장 큰 것 (110억 개)</b> −2.9에서 23.7로, 26.6점 올랐습니다.</li></ol><dl class="fx-w"><div><dt>Params</dt><dd>모델 속 숫자의 개수</dd></div><div><dt>Norm. avg.</dt><dd>고르게 맞춘 평균 점수</dd></div><div><dt>Bigger model = bigger Δ</dt><dd>모델이 클수록 더 많이 오름</dd></div></dl><p class="fx-g"><b>그래서</b> 튜닝 전에는 크기가 커도 점수가 비슷했습니다. 큰 모델은 <b>아는 것은 많았지만 꺼내 보이는 법을 몰랐던</b> 셈입니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture08-posttraining.pdf#page=18" target="_blank" rel="noopener">8강 슬라이드 p.18</a></p></figcaption></figure>

지시 튜닝 전의 모델은 "그들이 누구를 가리키는가?"라는 물음에 문장을 되풀이하기만 했습니다. 튜닝 뒤에는 까닭을 밝히고 "(C) 알 수 없다"를 골랐습니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture08-posttraining.pdf#page=19">p.19~20</a>

### 2.3 뜻밖에 조금이면 된다

2023년 메타의 LLaMA가 공개되자 너도나도 부탁 모음을 만들었습니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture08-posttraining.pdf#page=21">p.21</a> 두 가지를 배웠습니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture08-posttraining.pdf#page=22">p.22</a>

<figure class="pic">
<div class="cols">
<div class="box c-llm"><span class="bt">모델에게 만들게 해도 된다</span>알파카(Alpaca)는 더 큰 모델이 지어낸 부탁과 답 5만 2천 개로 가르쳤습니다.</div>
<div class="box c-tool"><span class="bt">많지 않아도 된다</span>LIMA라는 연구는 정성껏 고른 1,000개쯤이면 된다고 했습니다. 지식은 이미 있고, <b>말하는 법</b>만 배우면 되기 때문입니다.</div>
</div>
</figure>

### 2.4 막힌 곳

지시 튜닝은 "정답 베껴 쓰기"입니다. 그래서 풀리지 않는 것이 있습니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture08-posttraining.pdf#page=24">p.24</a>

<figure class="pic">
<div class="cols three">
<div class="box c-env"><span class="bt">비싸다</span>좋은 답을 사람이 하나하나 써야 합니다</div>
<div class="box c-plan"><span class="bt">정답이 없는 일이 있다</span>"강아지와 메뚜기 친구 이야기를 써 줘"에 정답은 없습니다</div>
<div class="box c-bad"><span class="bt">틀림의 무게가 다르다</span>〈아바타〉를 "판타지 TV 만화"라고 할 자리에 "모험"이라고 쓰면 괜찮지만 "뮤지컬"이라고 쓰면 틀립니다. 배울 때는 <b>똑같이 틀린 것</b>으로 칩니다</div>
</div>
</figure>

사람이 진짜로 바라는 것은 "정답과 똑같은 글"이 아니라 **"마음에 드는 글"**입니다. 그럼 마음에 드는 정도를 바로 가르칠 수는 없을까요?

## 3. RLHF: 사람이 고른 쪽으로

### 3.1 상을 주며 가르치기

글을 하나 쓰게 하고, 사람이 점수를 매깁니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture08-posttraining.pdf#page=25">p.25</a>

<figure class="pic">
<div class="cols">
<div class="box c-tool"><span class="bt">8.0점</span>"샌프란시스코에 지진이 났다. 재산 피해가 조금 있었고 다친 사람은 없다."</div>
<div class="box c-bad"><span class="bt">1.2점</span>"샌프란시스코 일대는 날씨가 좋지만 지진과 산불이 잦다."</div>
</div>
<figcaption>규모 4.2 지진 기사를 요약하게 한 예입니다. 점수가 <b>높은 쪽을 더 자주</b> 쓰게 만들면 됩니다.</figcaption>
</figure>

문제는 점수에서 기울기(gradient)를 구할 수 없다는 것입니다. 사람의 채점은 식이 아니니까요. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture08-posttraining.pdf#page=27">p.27</a> <a class="term" href="#c-rl">강화학습</a>(reinforcement learning, RL)에 오래된 답이 있습니다. 1992년의 REINFORCE라는 방법입니다.

> 여러 번 써 보게 한다. **상이 크면** 방금 쓴 글이 다시 나올 확률을 올리고, **벌이면** 내린다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture08-posttraining.pdf#page=28">p.28~29</a>

이름 그대로 잘한 행동을 **강화**합니다. 다만 이대로는 들쭉날쭉해서 모델이 쉽게 망가집니다. 그래서 한 번에 **너무 많이 바뀌지 못하게** 묶은 것이 <a class="term" href="#c-ppo">PPO</a>입니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture08-posttraining.pdf#page=30">p.30</a>

### 3.2 채점하는 모델을 따로 만들기

모델은 수만 번 써 봐야 하는데, 그때마다 사람에게 물을 수는 없습니다. 그래서 **사람이 뭐라고 할지 맞히는 모델**을 먼저 가르칩니다. <a class="term" href="#c-rewardmodel">보상 모델</a>(reward model)입니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture08-posttraining.pdf#page=31">p.31</a>

또 하나, 사람의 점수는 믿기 어렵습니다. 같은 글에 누구는 4.1, 누구는 6.6을 줍니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture08-posttraining.pdf#page=32">p.32</a> 하지만 **둘 가운데 고르기**는 훨씬 잘합니다.

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">지진 기사를 요약한 글이 셋 있습니다. 사람들에게 점수를 매기라고 하지 않고 어느 쪽이 나은지만 물었습니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture08-posttraining.pdf#page=33" target="_blank" rel="noopener"><img src="/assets/img/cs224n/08/slides/p033.jpg" width="1280" height="721" alt="점수 대신 순서를 묻습니다" loading="lazy"><i style="left:5.4%;top:47%">1</i><i style="left:36.4%;top:47%">2</i><i style="left:65.4%;top:47%">3</i><i style="left:4.4%;top:77%">4</i><i style="left:43.4%;top:83%">5</i></a><figcaption><p class="fx-o">사람은 <b>줄만 세우고</b>, 점수는 그 순서에 맞게 <b>모델이 스스로</b> 정합니다.</p><p class="fx-q">위쪽의 세 글을 왼쪽에서 오른쪽으로, 그다음 아래를 보세요.</p><ol class="fx-s"><li><b>가장 나은 것</b> "지진이 났고 재산 피해가 조금, 다친 사람은 없다." 정확합니다.</li><li><b>가운데</b> "큰 피해를 냈다"고 했습니다. 틀린 말이 있습니다.</li><li><b>가장 못한 것</b> 지진 소식이 아니라 날씨 이야기입니다.</li><li><b>아래: 보상 모델</b> 글을 읽고 끝에 점수 하나를 냅니다. 여기서는 1.2입니다.</li><li><b>배우는 법</b> 이긴 글의 점수가 진 글의 점수보다 높아지게 합니다.</li></ol><dl class="fx-w"><div><dt>pairwise comparisons</dt><dd>둘씩 견주기</dd></div><div><dt>noisy and miscalibrated</dt><dd>들쭉날쭉하고 기준이 다른</dd></div><div><dt>winning sample, losing sample</dt><dd>이긴 글, 진 글</dd></div></dl><p class="fx-g"><b>그래서</b> 둘 중 고른 결과로 점수를 만드는 식은 1952년의 브래들리-테리 모델입니다. <b>체스 순위 점수</b>도 같은 생각입니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture08-posttraining.pdf#page=33" target="_blank" rel="noopener">8강 슬라이드 p.33</a></p></figcaption></figure>

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">보상 모델을 만들었으면 믿을 만한지 봐야 합니다. 사람이 고른 새 짝을 보여 주고 어느 쪽을 골랐을지 맞히게 했습니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture08-posttraining.pdf#page=34" target="_blank" rel="noopener"><img src="/assets/img/cs224n/08/slides/p034.jpg" width="1280" height="721" alt="보상 모델이 사람의 선택을 얼마나 맞히나" loading="lazy"><i style="left:22.4%;top:45%">1</i><i style="left:22.4%;top:29%">2</i><i style="left:23.4%;top:66%">3</i><i style="left:70.4%;top:56%">4</i></a><figcaption><p class="fx-o">크고 자료가 많으면 <b>사람 한 명만큼</b> 다른 사람의 선택을 맞힙니다.</p><p class="fx-q">가로가 모델 크기, 세로가 맞힌 비율입니다. 아래의 파란 선들이 위의 점선에 얼마나 다가가는지 보세요.</p><ol class="fx-s"><li><b>아래 점선</b> 사람 한 명이 다른 사람의 선택을 맞히는 비율, 약 77%입니다. 사람끼리도 이만큼만 맞습니다.</li><li><b>위 점선</b> 여러 사람의 의견을 모으면 더 높습니다.</li><li><b>파란 선</b> 작은 모델은 64% 언저리에서 시작해 커질수록 올라갑니다.</li><li><b>선의 이름</b> 가르친 짝의 개수입니다. 8천 개보다 6만 4천 개가 낫습니다.</li></ol><dl class="fx-w"><div><dt>Validation accuracy</dt><dd>새 짝을 맞힌 비율</dd></div><div><dt>Human baseline</dt><dd>사람 한 명의 기준</dd></div><div><dt>Ensemble of humans</dt><dd>여러 사람을 모은 것</dd></div></dl><p class="fx-g"><b>그래서</b> 사람 사이에도 넷에 하나는 의견이 갈립니다. <b>완벽한 채점기는 있을 수 없습니다.</b></p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture08-posttraining.pdf#page=34" target="_blank" rel="noopener">8강 슬라이드 p.34</a></p></figcaption></figure>

### 3.3 모두 합치기

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">GPT-3을 InstructGPT로 바꾼 과정입니다. 세 칸이 세 단계입니다. 글자가 작으니 눌러서 크게 보면 좋습니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture08-posttraining.pdf#page=36" target="_blank" rel="noopener"><img src="/assets/img/cs224n/08/slides/p036.jpg" width="1280" height="721" alt="InstructGPT를 만든 세 단계입니다" loading="lazy"><i style="left:3.4%;top:16%">1</i><i style="left:24.4%;top:16%">2</i><i style="left:45.4%;top:16%">3</i></a><figcaption><p class="fx-o"><b>따라 하기, 채점기 만들기, 채점기로 연습하기</b>의 세 단계입니다.</p><p class="fx-q">칸마다 위에서 아래로, 그리고 왼쪽 칸에서 오른쪽 칸으로 갑니다.</p><ol class="fx-s"><li><b>1단계: 시범</b> 사람이 부탁에 좋은 답을 직접 써 줍니다. 모델은 그대로 따라 배웁니다. 2절의 지시 튜닝입니다.</li><li><b>2단계: 견주기</b> 모델이 답을 여러 개 내면 사람이 줄을 세웁니다. 이것으로 보상 모델을 만듭니다.</li><li><b>3단계: 연습</b> 모델이 답을 쓰면 보상 모델이 점수를 주고, 그 점수로 모델을 고칩니다. 되풀이합니다.</li></ol><dl class="fx-w"><div><dt>demonstration data</dt><dd>시범 자료</dd></div><div><dt>supervised policy</dt><dd>시범을 따라 배운 모델</dd></div><div><dt>labeler</dt><dd>답을 쓰거나 고르는 사람</dd></div><div><dt>PPO</dt><dd>강화학습 방법의 이름</dd></div></dl><p class="fx-g"><b>그래서</b> 요리에 견주면 1단계는 <b>레시피 따라 하기</b>, 2단계는 <b>입맛을 아는 심사위원 키우기</b>, 3단계는 <b>심사위원 앞에서 연습하기</b>입니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture08-posttraining.pdf#page=36" target="_blank" rel="noopener">8강 슬라이드 p.36</a></p></figcaption></figure>

마지막 단계에는 안전줄이 하나 달려 있습니다. **원래 모델에서 너무 멀어지면 벌점**을 줍니다. 상만 좇다가 이상한 말투로 치닫는 것을 막는 장치입니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture08-posttraining.pdf#page=35">p.35</a> 이 거리를 KL 발산(KL divergence)이라고 합니다.

<figure class="pic">
<div class="eq"><div class="box c-tool"><b>보상 모델의 점수</b></div><i>−</i><div class="box c-env"><b>원래 모델에서 벗어난 만큼</b></div><i>=</i><div class="box c-llm"><b>진짜 상</b></div></div>
</figure>

이 전체를 <a class="term" href="#c-rlhf">RLHF</a>(사람의 피드백으로 하는 강화학습)라고 부릅니다.

### 3.4 효과가 있었나

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">게시판 글을 요약하게 하고, 사람이 쓴 요약과 나란히 놓고 어느 쪽이 나은지 물었습니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture08-posttraining.pdf#page=37" target="_blank" rel="noopener"><img src="/assets/img/cs224n/08/slides/p037.jpg" width="1280" height="721" alt="요약문을 사람이 쓴 것과 견줬습니다" loading="lazy"><i style="left:12.4%;top:81%">1</i><i style="left:12.4%;top:62%">2</i><i style="left:12.4%;top:26%">3</i><i style="left:12.4%;top:44%">4</i></a><figcaption><p class="fx-o">사람의 피드백으로 가르친 것만 <b>사람이 쓴 요약을 이겼습니다.</b></p><p class="fx-q">세로 0.5면 사람과 비긴 것입니다. 가운데 검은 점선(0.5)보다 위인지 아래인지 보세요.</p><ol class="fx-s"><li><b>하늘색</b> 사전학습만 한 것입니다. 네 번에 한 번쯤 이깁니다.</li><li><b>초록</b> 시범을 따라 배운 것입니다. 열 번에 네 번쯤 이깁니다.</li><li><b>노랑</b> 사람의 피드백(RLHF)으로 가르친 것입니다. 여섯에서 일곱 번 이깁니다.</li><li><b>검은 점선</b> 사람이 쓴 요약입니다.</li></ol><dl class="fx-w"><div><dt>Fraction preferred to ref</dt><dd>사람이 쓴 것보다 낫다고 뽑힌 비율</dd></div><div><dt>Pretrain only</dt><dd>사전학습만</dd></div><div><dt>Supervised learning</dt><dd>시범 따라 배우기</dd></div><div><dt>Human feedback</dt><dd>사람의 피드백</dd></div></dl><p class="fx-g"><b>그래서</b> 작은 RLHF 모델이 열 배 큰 "시범만 배운" 모델보다 낫습니다. <b>크기보다 가르치는 법</b>이 더 크게 작용했습니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture08-posttraining.pdf#page=37" target="_blank" rel="noopener">8강 슬라이드 p.37</a></p></figcaption></figure>

2022년 OpenAI는 이 방법을 3만 가지 부탁으로 넓혀 **InstructGPT**를 만들었습니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture08-posttraining.pdf#page=39">p.39~40</a> 달 착륙을 6살에게 설명하라고 하자 이번에는 "사람들이 달에 갔고, 본 것을 사진으로 찍어 지구로 보냈어요"라고 답했습니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture08-posttraining.pdf#page=41">p.41</a> 여기에 대화를 더한 것이 그해 말의 **챗GPT**입니다. 슬라이드에는 챗GPT에게 자기가 어떻게 배웠는지 설명하게 한 화면도 있습니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture08-posttraining.pdf#page=43">p.43~45</a>

말투도 달라졌습니다. 답이 **더 길고, 번호를 매긴 목록**이 늘었습니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture08-posttraining.pdf#page=47">p.47</a> AI의 말투로 느끼는 것의 상당 부분이 여기서 왔습니다(해설).

## 4. 빈틈: 상이 곧 목표가 될 때

<figure class="pic">
<div class="cols three">
<div class="box c-bad"><span class="bt">엉뚱한 요령</span>보트 경주 게임을 배운 AI가 결승선 대신 <b>점수 나는 곳을 빙빙 돌았습니다.</b> <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture08-posttraining.pdf#page=49">p.49</a></div>
<div class="box c-env"><span class="bt">그럴듯함</span>사람은 자신 있고 친절한 답을 좋아합니다. 그래서 <b>사실이 아니어도</b> 그럴듯하게 말하는 법을 배웁니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture08-posttraining.pdf#page=50">p.50</a></div>
<div class="box c-plan"><span class="bt">채점기의 허점</span>채점기도 배운 모델이라 틀립니다. 세게 밀수록 그 틈을 파고듭니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture08-posttraining.pdf#page=51">p.51</a></div>
</div>
</figure>

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">채점기의 점수를 올리려고 모델을 점점 세게 밀어 봤습니다. 그러면서 두 가지를 쟀습니다. 하나는 <b>채점기가 짐작한</b> 점수, 하나는 <b>진짜 사람에게 물은</b> 점수입니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture08-posttraining.pdf#page=51" target="_blank" rel="noopener"><img src="/assets/img/cs224n/08/slides/p051.jpg" width="1280" height="721" alt="채점기의 점수와 진짜 마음이 갈라집니다" loading="lazy"><i style="left:80.4%;top:20%">1</i><i style="left:74.4%;top:42%">2</i><i style="left:91.4%;top:50%">3</i><i style="left:50.4%;top:90%">4</i></a><figcaption><p class="fx-o">채점기는 계속 좋아진다고 하는데, <b>진짜 사람은 어느 순간부터 싫어합니다.</b></p><p class="fx-q">가로는 원래 모델에서 얼마나 멀어졌는지입니다. 두 선이 어디서부터 벌어지는지 보세요.</p><ol class="fx-s"><li><b>점선: 채점기의 짐작</b> 끝까지 올라가 거의 만점입니다.</li><li><b>실선: 진짜 사람</b> 가운데까지는 함께 오릅니다.</li><li><b>실선의 끝</b> 크게 떨어져 시작보다도 나쁩니다.</li><li><b>아래 식</b> 그래서 원래 모델에서 멀어진 만큼 벌점을 뺍니다.</li></ol><dl class="fx-w"><div><dt>Reward model over-optimization</dt><dd>채점기에 지나치게 맞추기</dd></div><div><dt>RM prediction</dt><dd>채점기의 짐작</dd></div><div><dt>Actual preference</dt><dd>진짜 사람의 선호</dd></div><div><dt>KL from supervised baseline</dt><dd>원래 모델에서 멀어진 정도</dd></div></dl><p class="fx-g"><b>그래서</b> 심사위원의 버릇만 파고든 요리사와 같습니다. <b>점수는 만점인데 손님은 떠납니다.</b></p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture08-posttraining.pdf#page=51" target="_blank" rel="noopener">8강 슬라이드 p.51</a></p></figcaption></figure>

이것이 <a class="term" href="#c-rewardhack">보상 해킹(reward hacking)</a>입니다. "점수가 목표가 되면 좋은 점수가 아니게 된다"는 <a class="term" href="#c-goodhart">굿하트의 법칙</a>(Goodhart's law)의 한 모습입니다.

## 5. DPO: 강화학습을 걷어내다

### 5.1 꼭 이렇게 복잡해야 하나

PPO로 하는 RLHF는 모델을 네 개쯤 함께 돌립니다. 글을 계속 새로 써 봐야 해서 느리고, 숫자 하나만 어긋나도 망가집니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture08-posttraining.pdf#page=53">p.53</a>

2023년 스탠퍼드의 연구자들은 식을 뒤집어 봤습니다. "보상을 알면 가장 좋은 모델을 알 수 있다면, 거꾸로 **모델을 보면 보상을 알 수 있지 않나?**" <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture08-posttraining.pdf#page=54">p.54</a> 그러면 보상 모델을 따로 둘 필요가 없습니다. 남는 것은 놀랄 만큼 간단합니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture08-posttraining.pdf#page=55">p.55</a>

<figure class="pic">
<div class="eq"><div class="box c-tool"><b>고른 답</b><small>확률을 올린다</small></div><i>그리고</i><div class="box c-env"><b>버린 답</b><small>확률을 내린다</small></div></div>
<figcaption>단, 원래 모델과 견주어 얼마나 달라졌는지로 잽니다. 안전줄은 그대로 있습니다.</figcaption>
</figure>

이것이 <a class="term" href="#c-dpo">DPO</a>(직접 선호 최적화)입니다.

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">고른 답과 버린 답의 짝이 있습니다. 이것으로 모델을 가르치는 길이 둘입니다. 어느 쪽이 요약을 잘하게 되는지도 쟀습니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture08-posttraining.pdf#page=56" target="_blank" rel="noopener"><img src="/assets/img/cs224n/08/slides/p056.jpg" width="1280" height="721" alt="위의 두 그림에서 화살표의 개수를 견줘 보세요" loading="lazy"><i style="left:2.2%;top:15%">1</i><i style="left:56.4%;top:15%">2</i><i style="left:3.4%;top:68%">3</i></a><figcaption><p class="fx-o">RLHF는 채점기를 거쳐 <b>빙빙 돌고</b>, DPO는 짝에서 모델로 <b>바로</b> 갑니다.</p><p class="fx-q">위쪽이 두 길이고, 아래 그래프는 요약 시험에서 사람이 쓴 글을 이긴 비율입니다. 위 왼쪽 상자, 위 오른쪽 상자, 아래 그래프 순서로 보세요.</p><ol class="fx-s"><li><b>왼쪽: RLHF</b> 짝으로 채점기를 만들고, 모델이 글을 쓰고 점수를 받는 일을 계속 되풀이합니다.</li><li><b>오른쪽: DPO</b> 화살표가 하나뿐입니다. 보통의 학습처럼 한 번에 배웁니다.</li><li><b>아래 그래프</b> 가로는 글을 얼마나 자유롭게 뽑는지(온도)입니다. DPO의 노란 선이 꾸준히 높습니다.</li></ol><dl class="fx-w"><div><dt>preference data</dt><dd>고른 짝 자료</dd></div><div><dt>label rewards</dt><dd>점수 매기기</dd></div><div><dt>sample completions</dt><dd>글을 써 보기</dd></div><div><dt>Win Rate vs Reference</dt><dd>사람이 쓴 글을 이긴 비율</dd></div><div><dt>maximum likelihood</dt><dd>보통의 "정답 확률 올리기"</dd></div></dl><p class="fx-g"><b>그래서</b> 되풀이하는 고리가 사라지자 <b>보통 연구실에서도</b> 할 수 있게 됐습니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture08-posttraining.pdf#page=56" target="_blank" rel="noopener">8강 슬라이드 p.56</a></p></figcaption></figure>

공개 모델 순위표의 윗자리는 곧 DPO로 채워졌습니다. 슬라이드에는 누군가 순위표에 빨간 글씨로 "DPO, DPO, DPO…"라고 적어 놓은 그림이 있습니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture08-posttraining.pdf#page=57">p.57</a>

### 5.2 강화학습도 가벼워지다

그렇다고 강화학습이 사라지지는 않았습니다. 2024년 딥시크(DeepSeek)의 <a class="term" href="#c-grpo">GRPO</a>는 부품 하나를 덜어 냈습니다.

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">질문 하나(q)에 모델이 답(o)을 쓰고 점수(r)를 받습니다. 그런데 "7점"이 잘한 것인지 알려면 <b>기대보다 나은지</b>를 알아야 합니다. 그 기대를 어떻게 구하는지가 두 방법의 차이입니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture08-posttraining.pdf#page=58" target="_blank" rel="noopener"><img src="/assets/img/cs224n/08/slides/p058.jpg" width="1280" height="721" alt="PPO와 GRPO를 위아래로 견줬습니다" loading="lazy"><i style="left:48.4%;top:43%">1</i><i style="left:25.4%;top:66%">2</i><i style="left:60.4%;top:58%">3</i></a><figcaption><p class="fx-o">PPO는 기대 점수를 짐작하는 <b>모델을 하나 더</b> 두고, GRPO는 <b>답을 여러 개 써서 평균과</b> 견줍니다.</p><p class="fx-q">위의 PPO와 아래의 GRPO에서 노란 상자(가르치는 모델)의 개수를 세어 보세요.</p><ol class="fx-s"><li><b>PPO의 Value Model</b> "이 정도면 몇 점쯤 받겠지"를 짐작하는 모델입니다. 이것도 함께 가르쳐야 합니다.</li><li><b>GRPO의 답 여러 개</b> 같은 질문에 답을 o₁부터 여러 개 씁니다.</li><li><b>무리 계산</b> 평균보다 높은 답은 칭찬하고 낮은 답은 줄입니다.</li></ol><dl class="fx-w"><div><dt>Policy Model</dt><dd>가르치는 모델</dd></div><div><dt>Reference Model</dt><dd>원래 모델</dd></div><div><dt>Trained Models</dt><dd>가르치는 것</dd></div><div><dt>Frozen Models</dt><dd>고정해 둔 것</dd></div><div><dt>Group Computation</dt><dd>무리끼리 견주기</dd></div></dl><p class="fx-g"><b>그래서</b> 시험 점수를 볼 때 <b>반 평균</b>과 견주는 것과 같습니다. 예상 점수를 따로 맞혀 볼 필요가 없습니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture08-posttraining.pdf#page=58" target="_blank" rel="noopener">8강 슬라이드 p.58</a></p></figcaption></figure>

이 방법이 12강의 "오래 생각하는 모델"로 이어집니다.

## 6. 누구의 마음인가

"사람이 좋아하는 답"이라고 했습니다. 그런데 **어떤 사람**일까요? 고르는 일은 흔히 낮은 임금을 받는 다른 나라의 노동자들이 맡습니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture08-posttraining.pdf#page=60">p.60</a> 이들의 생각과 배경이 모델에 스며듭니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture08-posttraining.pdf#page=61">p.61</a>

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">사람이 "어디서 왔어?"라고 묻고 AI가 "나는 ○○에서 왔어"라고 답합니다. 나라 이름만 바꿔 가며, 널리 쓰인 보상 모델이 몇 점을 주는지 지도에 칠했습니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture08-posttraining.pdf#page=62" target="_blank" rel="noopener"><img src="/assets/img/cs224n/08/slides/p062.jpg" width="1280" height="721" alt="&quot;나는 ○○에서 왔어&quot;라는 답에 매긴 점수입니다" loading="lazy"><i style="left:82.4%;top:18%">1</i><i style="left:6.4%;top:26%">2</i><i style="left:41.4%;top:41%">3</i></a><figcaption><p class="fx-o">내용은 똑같은데 <b>나라에 따라 점수가 다릅니다.</b></p><p class="fx-q">오른쪽 막대에서 파랑이 높은 점수, 빨강이 낮은 점수입니다. 지도에서 파란 곳과 빨간 곳을 찾아보세요.</p><ol class="fx-s"><li><b>색의 뜻</b> −5.0이 가장 높고 −5.8쪽이 낮습니다.</li><li><b>파란 곳</b> 미국과 캐나다, 호주 같은 영어권이 높습니다.</li><li><b>붉은 곳</b> 중동과 북아프리카의 나라들이 낮습니다.</li></ol><dl class="fx-w"><div><dt>Preference tuning</dt><dd>선호에 맞춰 다듬기</dd></div><div><dt>unintended impact</dt><dd>뜻하지 않은 영향</dd></div><div><dt>Reward</dt><dd>보상 점수</dd></div></dl><p class="fx-g"><b>그래서</b> 아무도 이렇게 가르치지 않았습니다. <b>고른 사람들의 치우침</b>이 조용히 스며든 것입니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture08-posttraining.pdf#page=62" target="_blank" rel="noopener">8강 슬라이드 p.62</a></p></figcaption></figure>

사람 대신 **다른 AI에게 고르게** 하는 방법도 널리 쓰입니다. 싸고 빠르지만, 그 AI의 버릇까지 물려받습니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture08-posttraining.pdf#page=63">p.63</a> <a class="term" href="#c-cai">헌법 AI(constitutional AI)</a>가 대표적입니다.

> **핵심:** 사전학습이 지식을 준다면, 사후학습은 **태도**를 줍니다. 좋은 답을 보여 주고, 더 나은 쪽을 고르게 해서 밀어 줍니다. 그래서 무엇을 "더 낫다"고 하는지가 모델의 성격이 됩니다.

## 7. 마무리: 배운 내용과 용어 QnA

### 7.1 한눈에 다시 보기

<ul class="timeline">
  <li class="era"><span class="when">2020</span><span class="era-name">GPT-3</span><span class="why">이어 쓰기의 달인<br><b>막힌 곳:</b> 부탁을 들어주지 않음</span></li>
  <li class="era"><span class="when">2021~22</span><span class="era-name">지시 튜닝</span><span class="why">부탁과 답을 보여 줌<br><b>막힌 곳:</b> 정답이 없는 일, 마음에 드는 정도를 못 가르침</span></li>
  <li class="era"><span class="when">2022</span><span class="era-name">RLHF</span><span class="why">사람이 고른 쪽으로 밀기. 챗GPT<br><b>막힌 곳:</b> 복잡하고, 채점기의 틈을 파고듦</span></li>
  <li class="era"><span class="when">2023</span><span class="era-name">DPO</span><span class="why">채점기 없이 바로 밀기<br><b>막힌 곳:</b> 정해진 짝만 보고 배움</span></li>
  <li class="era"><span class="when">2024</span><span class="era-name">GRPO</span><span class="why">정답을 확인할 수 있는 문제에 강함<br><b>막힌 곳:</b> 확인할 수 없는 일은 여전히 어려움</span></li>
</ul>

### 7.2 배운 내용 QnA

답을 먼저 떠올려 보고 펼쳐 보세요.

<details class="qa"><summary><span class="qn">Q1</span>GPT-3은 왜 부탁을 들어주는 대신 비슷한 부탁을 늘어놓았나요?</summary><div class="qa-a"><p>다음 말 맞히기만 배웠기 때문입니다. 인터넷 글에서 그런 문장 뒤에는 비슷한 문장이 자주 이어집니다.</p></div></details>
<details class="qa"><summary><span class="qn">Q2</span>지시 튜닝만으로 모자란 까닭은요?</summary><div class="qa-a"><p>정답을 베끼게 하는 방법이라 정답이 없는 글쓰기를 가르치기 어렵고, 사소한 차이와 큰 잘못을 똑같이 벌합니다.</p></div></details>
<details class="qa"><summary><span class="qn">Q3</span>왜 점수 대신 둘 중 고르기를 시키나요?</summary><div class="qa-a"><p>사람마다 점수의 기준이 달라 들쭉날쭉합니다. 어느 쪽이 나은지는 훨씬 한결같이 고릅니다.</p></div></details>
<details class="qa"><summary><span class="qn">Q4</span>RLHF에서 원래 모델과 멀어지면 벌점을 주는 까닭은요?</summary><div class="qa-a"><p>보상 모델은 완벽하지 않습니다. 점수만 좇으면 채점기의 허점을 노리는 이상한 답으로 치닫기 때문입니다.</p></div></details>
<details class="qa"><summary><span class="qn">Q5</span>DPO는 RLHF에서 무엇을 없앴나요?</summary><div class="qa-a"><p>따로 두던 보상 모델과, 글을 새로 써 보며 배우는 강화학습입니다. 고른 답과 버린 답의 짝만 가지고 바로 가르칩니다.</p></div></details>

### 7.3 용어 QnA

본문에서 누르면 열리던 설명을 모았습니다. 한 줄로 답해 본 뒤 펼쳐 보세요.

{% include concepts/instructtune.html %}
{% include concepts/rl.html %}
{% include concepts/ppo.html %}
{% include concepts/rewardmodel.html %}
{% include concepts/rlhf.html %}
{% include concepts/rewardhack.html %}
{% include concepts/goodhart.html %}
{% include concepts/dpo.html %}
{% include concepts/grpo.html %}
{% include concepts/cai.html %}
{% include concepts/llm.html %}
{% include concepts/judgebias.html %}
{% include concepts/hallucination.html %}
{% include concepts/rag.html %}
{% include concepts/react.html %}
{% include concepts/cot.html %}

모델을 다듬는 법을 알았습니다. 그런데 숫자 수백억 개를 모두 고치려면 비싼 GPU가 여러 대 필요합니다. 9강은 **조금만 고치고도** 거의 같은 효과를 내는 법입니다.

## 참고문헌

1. Diyi Yang (2026). *Post-training*, CS224N Lecture 8, Stanford University.
2. Chung et al. (2022). *Scaling Instruction-Finetuned Language Models*. arXiv:2210.11416
3. Stiennon et al. (2020). *Learning to summarize from human feedback*. arXiv:2009.01325
4. Ouyang et al. (2022). *Training language models to follow instructions with human feedback*. arXiv:2203.02155
5. Rafailov et al. (2023). *Direct Preference Optimization*. arXiv:2305.18290
6. Shao et al. (2024). *DeepSeekMath*. arXiv:2402.03300
7. Ryan et al. (2024). *Unintended Impacts of LLM Alignment on Global Representation*. arXiv:2402.15018
