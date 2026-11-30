---
title: "작은 언어 모델의 추론 기술 — 다윗이 골리앗과 싸우는 법"
subtitle: "CS224N 19강 · 무차별 스케일링의 끝, 오래 하는 RL(ProRL), 기울기로 다양성을 재는 합성 데이터(Prismatic Synthesis), 사전 학습 목적으로서의 RL(RLP), 그리고 열린 질문들"
date: 2026-11-30 00:19:00 +0900
categories: [lectures, nlp-open-questions]
tags: [Small Language Models, ProRL, RLVR, Entropy, Synthetic Data, G-Vendi, RLP, Front-Loading Reasoning, OpenThoughts]
summary: "스케일링 법칙이 요구하는 거대한 연산을 소수만 감당할 수 있는 시대에, 작은 모델로 추론 능력을 키우는 세 가지 방법(오래 버티는 RL, 기울기 기반으로 다양화한 합성 데이터, 사전 학습 단계에서부터 하는 RL)을 Yejin Choi 연구실의 결과로 따라가고, 데이터의 우주와 지능에 대한 열린 질문으로 강의를 마무리합니다."
series: "Stanford CS224N 딥러닝 자연어 처리"
lecture_no: 19
lecture_date: "2026-03-10 (화)"
part: "6부 · 초청 강연과 더 넓은 질문"
deck: true
---

<aside class="source-box"><p class="source-h">이 글은</p><p>Stanford CS224N 19강을 공부하며 한국어로 정리한 비공식 노트입니다. 원본 슬라이드와 영상은 아래에 그대로 띄워 두었고, 이 글은 그 내용을 풀어 쓴 해설입니다. 본문 그림은 원본 슬라이드 페이지를 옮겨 온 것으로, 캡션에 쪽수와 출처를 적었습니다.</p><table><tr><th>강의</th><td>Stanford <a href="https://web.stanford.edu/class/cs224n/" rel="noopener">CS224N: Natural Language Processing with Deep Learning</a> (2026 겨울) · Yejin Choi</td></tr><tr><th>회차</th><td>19강 · Open Questions in NLP 2026 · 2026-03-10 (화) · 10주차</td></tr><tr><th>원본 슬라이드</th><td><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture19-open-questions.pdf" rel="noopener">PDF 열기</a></td></tr><tr><th>강의 영상</th><td><span class="muted">2026 겨울 학기 영상은 수강생에게만 공개됩니다. 같은 주제의 공개 영상이 없어 슬라이드만 싣습니다. 지난 학기 공개 강의는 <a href="https://www.youtube.com/playlist?list=PLoROMvodv4rOaMFbaqxPDoLWjDaRAdP9D" rel="noopener">CS224N 2024 재생목록</a>에 있습니다.</span></td></tr></table></aside>

<div class="tldr" markdown="1">
TL;DR

- 지금의 스케일링 법칙은 소수만 감당할 수 있는 연산을 요구합니다. "OpenAI와 경쟁하는 건 가망 없다"는 말에 대한 답이 이 강의입니다. **비관습적인 데이터, 알고리즘, 협업**으로 작은 모델이 큰 모델과 겨룰 수 있다는 것.
- "RL은 새 능력을 만들지 못하고 이미 있는 답만 날카롭게 한다(pass@1은 오르지만 pass@k는 떨어진다)"는 발견이 있었습니다. **ProRL**은 반박합니다. 엔트로피를 관리하며 1.5B 모델에 **오래, 공들여** RL을 하자 4.5배 큰 모델과 맞먹었습니다. **쉽게 한 RL의 결론은 공들인 RL의 결론과 다릅니다.**
- **Prismatic Synthesis**: 합성 데이터의 다양성을 **작은 모델의 기울기**로 재고, 덜 다양한 영역을 채우도록 데이터를 걸러 냅니다. 20배 작은 교사로 만든 데이터, 사람이 만든 정답 0개로 기준 모델들을 앞섰습니다.
- **RLP**: 사전 학습 중에 다음 토큰을 예측하기 전 **생각을 먼저 쓰게** 하고, 그 생각이 다음 토큰의 로그 확률을 얼마나 올렸는지를 보상으로 줍니다. 검증기가 필요 없고, 보상이 촘촘하고, 평범한 사전 학습 텍스트에 쓸 수 있습니다. 추론 데이터를 **사전 학습 단계에 앞당겨 넣으면** 그 이득은 사후 학습 뒤에도 남고 커집니다.
- 열린 질문: 인터넷 데이터 너머의 지식은 어디서 오나? 사람은 100만 토큰짜리 문맥 창이 없는데, 그건 한계일까 축복일까?
</div>

## 원본 슬라이드와 영상

Stanford가 공개한 2026 겨울 학기 원본 슬라이드입니다. 강의 일정표의 제목은 "Open Questions in NLP 2026"이지만, 공개된 슬라이드는 Yejin Choi(Stanford & NVIDIA)의 발표 "The Art of Artificial Reasoning for (Small) Language Models"입니다. 같은 강연의 공개 영상은 없어 슬라이드만 싣습니다.

<div class="orig-block"><div class="orig-pdf-wrap"><iframe class="orig-pdf" data-src="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture19-open-questions.pdf#view=FitH" title="CS224N 19강 원본 슬라이드"></iframe><button class="orig-load" type="button">원본 슬라이드 펼치기<small>PDF 8MB · Stanford 서버에서 불러옵니다</small></button></div><p class="orig-cap">원본 슬라이드 · Stanford CS224N · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture19-open-questions.pdf" rel="noopener">새 탭에서 열기</a></p></div>

## 1. 불가능한 임무 — 스케일링 법칙을 넘어서

2023년 무렵 인도의 투자자 Rajan Anandan이 샘 올트먼에게 물었습니다. "인도 스타트업이 인도를 위한 파운데이션 모델을 만들려면 어떻게 해야 하나요?" 올트먼의 답은 대략 "OpenAI와 경쟁하는 건 가망 없다"였습니다. 지금의 스케일링 법칙은 소수만 감당할 수 있는 극단적인 연산을 요구하니까요. 생성형 AI를 민주화하는 건 불가능한 임무일까요?

그런데 오픈소스 생태계를 보면 흥미로운 일이 일어나고 있습니다. **작은 모델 수요가 폭발적**이어서 인기 저장소는 하루 다운로드가 수천만 건에 이르고, 중국의 오픈소스 기여가 치솟아 Alibaba가 Hugging Face를 넘어섰고, NVIDIA가 오픈소스 기여에서 떠오르는 별이 됐습니다.

강연은 이걸 **다윗과 골리앗**으로 비유합니다. 거대 모델의 시대에 지능을 키우는 기술. 혁신할 요소는 셋입니다. **비관습적인 데이터, 비관습적인 알고리즘, 비관습적인 협업.**

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture19-open-questions.pdf#page=9" target="_blank" rel="noopener"><img src="/assets/img/cs224n/19/p009.jpg" alt="무차별 스케일링의 시대는 끝났다: 데이터 포화에 대처하는 세 가지 길. 제한된 데이터로 더 잘·빨리 배우기, 새 데이터 합성하기, 데이터에 없는 것까지 추론하기 (원본 슬라이드 p.9)" loading="lazy"></a><figcaption>무차별 스케일링의 시대는 끝났다: 데이터 포화에 대처하는 세 가지 길. 제한된 데이터로 더 잘·빨리 배우기, 새 데이터 합성하기, 데이터에 없는 것까지 추론하기 · 출처: Stanford CS224N 19강 슬라이드 p.9 (Yejin Choi) · 원 그림: Yejin Choi; Ilya Sutskever (NeurIPS 2024 Test of Time 수상 강연) · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture19-open-questions.pdf#page=9" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
일리야 수츠케버는 NeurIPS 2024 수상 강연에서 "우리가 아는 사전 학습은 끝날 것"이라고 했습니다. 연산은 계속 늘지만(더 좋은 하드웨어, 더 좋은 알고리즘, 더 큰 클러스터) **데이터는 늘지 않습니다.** 인터넷은 하나뿐이고, 데이터는 AI의 화석 연료입니다. 무차별 스케일링의 시대는 끝나고 **똑똑한 스케일링**의 시대가 시작됩니다. 데이터 포화에 대처하는 길은 셋입니다.

1. **제한된 데이터로 더 잘, 더 빨리 배우기**: 다른 아키텍처, 다른 학습 레시피.
2. **새 데이터 합성하기**: 인터넷 데이터의 바깥 공간을 생성하는 알고리즘.
3. **데이터에 있는 것 너머를 추론하기**: 테스트 시점 추론, 테스트 시점 학습.

그러면 "지능"의 스케일링은 계속됩니다. 이 강연은 세 연구로 그걸 보여 줍니다. **ProRL**(오래 하는 RL), **Prismatic Synthesis**(합성 데이터), **RLP**(사전 학습으로서의 RL). 공통 주제는 "더 작지만 더 낫게", "알고리즘의 승리"입니다.

## 2. ProRL — 오래 하는 RL은 추론의 경계를 넓힌다

### RL에 대한 충격적인 발견들

2025년은 LLM이 아니라 **LRM**(대형 추론 모델)의 해였습니다. 긴 생각의 사슬, 강화 학습의 힘, 그리고 **모방 학습에서 탐색 학습으로의 전환**. 12강에서 본 R1이 그 상징입니다.

그런데 RL에 찬물을 끼얹는 발견들이 나왔습니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture19-open-questions.pdf#page=17" target="_blank" rel="noopener"><img src="/assets/img/cs224n/19/p017.jpg" alt="RL에 대한 충격적인 발견: RLVR 뒤에 pass@1은 좋아지지만 pass@k는 베이스 모델보다 나빠진다 (원본 슬라이드 p.17)" loading="lazy"></a><figcaption>RL에 대한 충격적인 발견: RLVR 뒤에 pass@1은 좋아지지만 pass@k는 베이스 모델보다 나빠진다 · 출처: Stanford CS224N 19강 슬라이드 p.17 (Yejin Choi) · 원 그림: Yue et al. (2025), Does Reinforcement Learning Really Incentivize Reasoning Capacity in LLMs Beyond the Base Model? · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture19-open-questions.pdf#page=17" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
- **pass@1은 좋아지지만 pass@k는 나빠진다**(Yue et al., 2025). 한 번 시도해서 맞히는 비율은 RLVR 뒤 오르지만, k번 시도해 한 번이라도 맞히는 비율은 k가 크면 **베이스 모델이 더 높습니다.** 해석: RL은 새 추론 능력을 만들지 않고, 베이스 모델이 이미 풀 수 있던 답 쪽으로 분포를 **좁힐** 뿐이다.
- **틀린 보상, 무작위 보상으로도 오른다**(Spurious Rewards). Qwen2.5-Math에 무작위 보상으로 RL을 해도 MATH 점수가 올랐습니다.
- **SFT는 외우고, RL은 일반화한다**, RL 사후 학습은 사전 학습에서 본 행동을 증폭할 뿐이다(Echo Chamber) 같은 결과들.
- 안드레이 카파시는 한 팟캐스트에서 "강화 학습은 끔찍하다"고까지 말했습니다.

강연자의 해석은 두 문장입니다. **베이스 LLM과 RL의 궁합이 중요하다.** 그리고 **쉽게 한 RL의 결론은 공들인 RL의 결론과 같지 않다.** 무작위 보상이 통한 건 Qwen이라는 특정 베이스 모델의 성질 때문이었고(12강의 "네 가지 습관"), pass@k가 떨어진 건 RL을 짧고 쉽게 했기 때문일 수 있다는 것입니다.

### 오래, 공들여 — ProRL

"로마는 하루아침에 이루어지지 않았다." 큰 모델로 단거리를 뛰는 대신, **작은 모델(1.5B)로 지구력 경기**를 하면 어떨까요? ProRL(Prolonged RL, NeurIPS 2025)은 12강의 DAPO 위에 세워졌습니다. 동적 샘플링으로 중간 난이도 예시에 집중하고, 비대칭 클리핑으로 확률이 낮은 토큰을 끌어올려 탐색을 넓힙니다.

**교훈 1: 클리핑 비율로 지속 가능한 엔트로피를 유지하라. 탐색과 활용의 균형.**

- 기본값(ε_low = ε_high = 0.2): **엔트로피가 붕괴**합니다. 성능이 처음엔 오르다가 탐색이 부족해 정체합니다.
- ε_low를 줄이고 ε_high를 늘리면: 엔트로피는 유지되지만 성능이 안 오릅니다. 이번엔 활용이 부족합니다(나쁜 행동을 충분히 억누르지 못함).
- **ε_low = 0.2는 그대로, ε_high만 늘리면**: 엔트로피가 지속 가능하게 유지되고 **성능이 계속 오릅니다.**

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture19-open-questions.pdf#page=27" target="_blank" rel="noopener"><img src="/assets/img/cs224n/19/p027.jpg" alt="ProRL 교훈 1: 하한 0.2는 그대로 두고 상한만 늘리면 엔트로피가 붕괴하지 않고 성능이 계속 오른다. 실제로는 엔트로피 추세에 따라 상한을 동적으로 조정한다 (원본 슬라이드 p.27)" loading="lazy"></a><figcaption>ProRL 교훈 1: 하한 0.2는 그대로 두고 상한만 늘리면 엔트로피가 붕괴하지 않고 성능이 계속 오른다. 실제로는 엔트로피 추세에 따라 상한을 동적으로 조정한다 · 출처: Stanford CS224N 19강 슬라이드 p.27 (Yejin Choi) · 원 그림: Liu et al. (2025), ProRL · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture19-open-questions.pdf#page=27" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
**교훈 3: 하나의 "영웅 실행"을 살려 두도록 하이퍼파라미터를 동적으로 조정하라.** KL 손실이 커지면 참조 정책을 주기적으로 **리셋**하고, 엔트로피를 유지하도록 ε_high를 동적으로 조정하고, 학습 효율을 위해 응답 길이를 8K 아래로 두다가 마지막 실행에서 문맥을 늘립니다. 쉽게 돌리고 끝내는 RL이 아니라, 끈기 있게 관리하는 RL입니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture19-open-questions.pdf#page=30" target="_blank" rel="noopener"><img src="/assets/img/cs224n/19/p030.jpg" alt="ProRL로 학습한 1.5B 모델이 4.5배 큰 DeepSeek-R1-Distill-Qwen-7B와 맞먹거나 앞선다. 특히 GPQA, IFEval, 추론 게임 같은 분포 밖 과제에서 격차가 크다 (원본 슬라이드 p.30)" loading="lazy"></a><figcaption>ProRL로 학습한 1.5B 모델이 4.5배 큰 DeepSeek-R1-Distill-Qwen-7B와 맞먹거나 앞선다. 특히 GPQA, IFEval, 추론 게임 같은 분포 밖 과제에서 격차가 크다 · 출처: Stanford CS224N 19강 슬라이드 p.30 (Yejin Choi) · 원 그림: Liu et al. (2025), ProRL · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture19-open-questions.pdf#page=30" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
결과: 베이스 모델(DeepSeek-R1-Distill-Qwen-1.5B) 대비 수학, 코드, STEM, 추론 게임, 지시 따르기 모든 분야에서 크게 좋아졌고, 특히 베이스 모델이 고전하던 **분포 밖 과제와 추론 게임**에서 이득이 컸습니다. pass@1과 pass@16 모두 학습에 따라 로그-선형으로 꾸준히 올랐습니다. 즉 **pass@k도 오릅니다.** 그리고 4.5배 큰 DeepSeek-R1-7B와 비슷하거나 더 나았습니다.

결론: 공들인, 아주 오래 하는 RL로 1.5B 모델도 멀리 갈 수 있고, 엔트로피의 동적 제어가 핵심입니다. 남은 질문: 공들인 RL이 GPT-2 같은 모델에서도 통할까요? (12강에서 봤듯, 베이스 모델에 필요한 행동이 없으면 어렵습니다.)

같은 논리가 SFT에도 적용됩니다. **쉽게 한 SFT의 결론은 공들인 SFT의 결론과 같지 않습니다.** "SFT는 일반화를 못 한다"는 결론도 데이터를 어떻게 만들었느냐에 따라 달라집니다. Qwen이 RL과 궁합이 좋은 이유도 사전 학습 중의 SFT 스타일 "중간 학습" 때문일 수 있습니다.

## 3. Prismatic Synthesis — 기울기로 다양성을 재는 합성 데이터

### 합성 데이터가 구원투수

인터넷 데이터가 바닥나면 합성 데이터가 답입니다. 이미 중간 학습과 사후 학습에 널리 쓰이고, Phi-4처럼 학습 전체를 합성 데이터로 하는 경우도 있습니다. 흔한 관행과 가정은 **가장 크고 강한 교사 모델**에 기대는 것입니다.

뻔한 걱정은 **최빈값 붕괴**입니다. 모델이 만든 데이터로 계속 학습하면 분포가 좁아지고 결국 무너진다는 연구가 Nature에 실리기도 했습니다(16강의 획일화와 같은 이야기). 하지만 여기서도 **쉽게 만든 합성 데이터의 결론은 공들여 만든 합성 데이터의 결론과 다릅니다.**

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture19-open-questions.pdf#page=42" target="_blank" rel="noopener"><img src="/assets/img/cs224n/19/p042.jpg" alt="데이터 크기에 따른 정확도: 그냥 퓨샷으로 생성하거나 페르소나로 다양화하면 금세 포화되지만, Prismatic Synthesis는 10만 개까지 꾸준히 올라 70.45에 이른다 (원본 슬라이드 p.42)" loading="lazy"></a><figcaption>데이터 크기에 따른 정확도: 그냥 퓨샷으로 생성하거나 페르소나로 다양화하면 금세 포화되지만, Prismatic Synthesis는 10만 개까지 꾸준히 올라 70.45에 이른다 · 출처: Stanford CS224N 19강 슬라이드 p.42 (Yejin Choi) · 원 그림: Jung et al. (2025), Prismatic Synthesis · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture19-open-questions.pdf#page=42" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
그냥 퓨샷으로 생성하거나, 다양한 페르소나를 입혀 생성하면 데이터를 늘려도 성능이 금세 포화됩니다. Prismatic Synthesis는 데이터 크기에 따라 꾸준히 올라 1천 개에서 48.21이던 정확도가 10만 개에서 70.45가 됩니다.

### 기울기를 데이터의 표현으로

비결은 다양성을 **어떻게 재느냐**입니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture19-open-questions.pdf#page=43" target="_blank" rel="noopener"><img src="/assets/img/cs224n/19/p043.jpg" alt="기울기를 데이터 표현으로: 작은 참조 모델로 입력 x에서 출력 y로 가는 로그 확률의 기울기를 계산하고, 무작위 투영으로 1,024차원으로 줄인다. 기울기는 x에서 y로 가는 사상, 즉 추론을 담는다 (원본 슬라이드 p.43)" loading="lazy"></a><figcaption>기울기를 데이터 표현으로: 작은 참조 모델로 입력 x에서 출력 y로 가는 로그 확률의 기울기를 계산하고, 무작위 투영으로 1,024차원으로 줄인다. 기울기는 x에서 y로 가는 사상, 즉 추론을 담는다 · 출처: Stanford CS224N 19강 슬라이드 p.43 (Yejin Choi) · 원 그림: Jung et al. (2025) · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture19-open-questions.pdf#page=43" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
예시 하나(입력 x: "빌이 남쪽으로 0.5마일, 동쪽으로 0.75마일, 다시 남쪽으로 0.5마일 걸었다. 출발점에서 직선거리는?", 출력 y: 풀이와 답 1.25마일)를 **작은 참조 모델에 넣고 ∇_θ log P(y\|x)를 계산**합니다. 그리고 라데마허 무작위 투영으로 1,024차원으로 줄입니다. 이게 그 데이터 점의 표현입니다.

왜 기울기일까요? 입력이나 출력의 임베딩은 **무엇에 대한** 문제인지를 담습니다. 기울기는 **x에서 y로 가는 사상**, 즉 입력과 출력 사이의 **추론**이 모델을 어떻게 바꾸는지를 담습니다. 겉으로는 다른 문제처럼 보여도 같은 추론을 요구하면 기울기가 비슷하고, 겉으로는 비슷해도 다른 추론을 요구하면 기울기가 다릅니다.

이 기울기 벡터에 11강의 Vendi 점수를 매긴 것이 **G-Vendi 점수**입니다. G-Vendi는 데이터의 **분포 밖 일반화 성능을 다른 어떤 다양성 지표보다 잘 예측**했습니다.

### 파이프라인

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture19-open-questions.pdf#page=46" target="_blank" rel="noopener"><img src="/assets/img/cs224n/19/p046.jpg" alt="Prismatic Synthesis 파이프라인: R1-32B로 데이터를 넘치게 생성하고, 기울기 기반 다양성 필터(덜 대표된 영역의 샘플을 남김)와 다수결 기반 품질 필터를 거친 데이터로 R1-7B 크기 모델을 학습한다 (원본 슬라이드 p.46)" loading="lazy"></a><figcaption>Prismatic Synthesis 파이프라인: R1-32B로 데이터를 넘치게 생성하고, 기울기 기반 다양성 필터(덜 대표된 영역의 샘플을 남김)와 다수결 기반 품질 필터를 거친 데이터로 R1-7B 크기 모델을 학습한다 · 출처: Stanford CS224N 19강 슬라이드 p.46 (Yejin Choi) · 원 그림: Jung et al. (2025) · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture19-open-questions.pdf#page=46" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
1. 교사 모델(R1-32B)로 데이터를 **넘치게 생성**합니다.
2. **기울기 기반 다양성 필터**: 기울기 공간을 군집화하고, 지금까지 모은 데이터에서 **덜 대표된 군집**에 속하는 샘플을 우선 남깁니다. 프리즘이 빛을 여러 색으로 펼치듯 데이터를 펼칩니다.
3. **품질 필터**: 여러 번 생성한 답의 **다수결**로 정답을 정하고, 그와 맞지 않는 샘플을 버립니다.
4. 걸러진 데이터로 학생 모델을 학습하고, 반복합니다.

결과 모델 PrismMath-7B는 수학 추론(MATH-500, AIME24/25, AMC23, OlympiadBench 등)과 분포 밖 평균에서 OpenThinker, R1-distill-7B 같은 기준 모델들을 앞섰습니다. 그것도 (1) 데이터 생성에 **20배 작은 R1-32B**를 썼고(기준 모델들은 671B짜리 R1을 씀), (2) **사람이 만든 정답이 하나도 없었습니다.** 전부 모델이 생성했습니다.

> **핵심:** 추론에는 인터넷 데이터를 넘어서는 데이터가 필요하고, 합성 데이터가 답입니다. RL도 탐색을 통한 일종의 (암묵적) 합성 데이터 생성으로 볼 수 있습니다. 하지만 RL이든 아니든 기존 방법은 **전체 다양성을 내려다보는 시야**가 부족합니다. 체계적인 다양화와 품질 검사는 교사 모델 20배 크기 차이도 뒤집습니다.

## 4. RLP — 사전 학습 목적으로서의 강화 학습

### 추론은 왜 맨 마지막에 붙나

표준 LLM 학습은 사전 학습(세계 지식 모으기) → SFT(추론 형식 흉내 내기) → RLHF/RLVR(추론을 덧붙이기)입니다. 앞의 둘은 모방 학습, 마지막은 탐색 학습입니다. 추론은 **뒷전**입니다. 두 질문이 생깁니다.

1. 추론을 사후에 붙이는 대신 **사전 학습 단계에서부터** 구워 넣을 수 있을까?
2. 일찍 추론을 접한 이득이 사후 학습 뒤에도 **남을까**, 씻겨 나갈까?

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture19-open-questions.pdf#page=54" target="_blank" rel="noopener"><img src="/assets/img/cs224n/19/p054.jpg" alt="평범한 사전 학습과 RLP 사전 학습: 같은 문맥에서 RLP는 다음 토큰을 예측하기 전에 생각을 먼저 쓴다. &quot;광합성은 태양 에너지를 쓴다. 그러니 다음 토큰은 sunlight일 것이다.&quot; (원본 슬라이드 p.54)" loading="lazy"></a><figcaption>평범한 사전 학습과 RLP 사전 학습: 같은 문맥에서 RLP는 다음 토큰을 예측하기 전에 생각을 먼저 쓴다. "광합성은 태양 에너지를 쓴다. 그러니 다음 토큰은 sunlight일 것이다." · 출처: Stanford CS224N 19강 슬라이드 p.54 (Yejin Choi) · 원 그림: Hatamizadeh et al. (2026), RLP · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture19-open-questions.pdf#page=54" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
"광합성은 식물, 조류, 일부 박테리아가 ____을 써서 스스로 양분을 만드는 과정이다." 평범한 사전 학습은 P(다음 토큰 \| 문맥)으로 **패턴을 완성**합니다. **RLP**(Reinforcement Learning Pretraining, ICLR 2026)는 먼저 생각을 샘플링합니다. "<think>광합성은 태양 에너지에 의존한다. 그러니 다음 토큰은 sunlight여야 한다.</think>" 그리고 P(다음 토큰 \| 문맥, 생각)으로 **추론에 기반해 예측**합니다. "왜"가 보이고 학습 가능해집니다.

### 정보 이득을 보상으로

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture19-open-questions.pdf#page=56" target="_blank" rel="noopener"><img src="/assets/img/cs224n/19/p056.jpg" alt="RLP 프레임워크: 생각 정책이 생각 c를 샘플링하고, 생각을 넣었을 때와 넣지 않았을 때(EMA &quot;생각 없음&quot; 기준선) 다음 토큰의 로그 확률 차이를 촘촘한 보상으로 쓴다 (원본 슬라이드 p.56)" loading="lazy"></a><figcaption>RLP 프레임워크: 생각 정책이 생각 c를 샘플링하고, 생각을 넣었을 때와 넣지 않았을 때(EMA "생각 없음" 기준선) 다음 토큰의 로그 확률 차이를 촘촘한 보상으로 쓴다 · 출처: Stanford CS224N 19강 슬라이드 p.56 (Yejin Choi) · 원 그림: Hatamizadeh et al. (2026), RLP · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture19-open-questions.pdf#page=56" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
생각 c_t의 보상은 이렇습니다.

r(c_t) = log p_θ(x_t \| x_{<t}, c_t) − log p̄_φ(x_t \| x_{<t})

**생각을 넣었을 때 실제 다음 토큰의 로그 확률이 얼마나 올랐나**, 즉 생각이 준 **정보 이득**입니다. 기준선 p̄_φ는 생각 없이 예측하는 "생각 없음" 교사로, 같은 네트워크의 **지수 이동 평균(EMA)** 사본입니다(φ ← 0.999 φ + 0.001 θ). 하나의 네트워크가 정책(생각 쓰기)과 예측기(다음 토큰 맞히기)를 겸하고, 그룹 상대 이점과 클리핑된 토큰별 대리 손실로(12강의 GRPO 방식) **생각 토큰만** 업데이트합니다.

세 가지 장점이 있습니다.

- **검증기가 필요 없습니다.** 외부 심판 없이 다음 토큰의 정보 이득이 보상이라, **평범한 사전 학습 텍스트 어디에나** 쓸 수 있습니다. RLVR처럼 정답을 확인할 수 있는 수학·코드 문제가 필요 없습니다.
- **보상이 촘촘합니다.** 추론이 도움이 되는 모든 위치에서 위치별 크레딧을 받습니다. 사후 학습의 성긴 보상과 다릅니다.
- **확장 가능합니다.** 표준 학습과 같은 대규모 사전 학습 말뭉치에서 돕니다.

### 결과

- **Qwen3-1.7B-Base**: 일반 사전 학습 말뭉치 10억 토큰으로 RLP를 하자, 수학·과학 벤치마크 평균에서 베이스 대비 **+19%**, 같은 토큰으로 계속 사전 학습(CPT)한 것 대비 **+17%**. 똑같은 SFT + RLVR을 거친 뒤에도 이득이 **복리처럼** 남아, 베이스+사후 학습 대비 +8%, CPT+사후 학습 대비 +7%(상대). 연산량을 맞춰 CPT가 35배 더 많은 데이터를 봐도 RLP가 평균 +14% 앞섰습니다.
- **Nemotron-Nano-12B-v2**: 19.8T 토큰 체크포인트에서 RLP를 하자, 20T 토큰까지 사전 학습한 모델(약 2,000억 토큰 더 봄)보다 평균 **35%** 높았고 과학에서 가장 컸습니다(+23%p). 같은 사후 학습 뒤에도 2%p 앞섰습니다.

### 추론 데이터를 앞당겨 넣기

같은 맥락의 연구 **Front-Loading Reasoning**(ICLR 2026)은 추론 스타일 데이터를 사전 학습, SFT, RL의 어느 단계에 넣을지, 다양성·양·품질을 바꿔 가며 체계적으로 실험했습니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture19-open-questions.pdf#page=67" target="_blank" rel="noopener"><img src="/assets/img/cs224n/19/p067.jpg" alt="Front-Loading Reasoning: 사전 학습에 추론 데이터를 넣은 모델은 RL 뒤에도 평균 19%, AIME에서 39.3% 앞섰다. 사전 학습은 다양성, SFT는 품질을 우선하는 비대칭 전략이 최적이다 (원본 슬라이드 p.67)" loading="lazy"></a><figcaption>Front-Loading Reasoning: 사전 학습에 추론 데이터를 넣은 모델은 RL 뒤에도 평균 19%, AIME에서 39.3% 앞섰다. 사전 학습은 다양성, SFT는 품질을 우선하는 비대칭 전략이 최적이다 · 출처: Stanford CS224N 19강 슬라이드 p.67 (Yejin Choi) · 원 그림: Akter et al. (2026), Front-Loading Reasoning · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture19-open-questions.pdf#page=67" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
- 사전 학습에 추론 데이터를 넣으면 베이스 모델이 크게 좋아지고(평균 +16%), 다양성과 양이 클수록 더 좋습니다.
- 추론 데이터 없이 사전 학습한 모델에 **SFT 데이터를 두 배로** 줘도(+4.09%), 가장 약한 추론 사전 학습 모델도 따라잡지 못합니다. 일찍 쌓은 추론은 SFT로 대체할 수 없는 기반입니다.
- 강한 RLVR 뒤에도 추론 사전 학습 모델이 평균 **+19%**, 가장 어려운 경쟁 수학(AIME)에서는 **+39.3%** 앞섰습니다.
- 최적의 데이터 전략은 비대칭입니다. **사전 학습에서는 다양성, SFT에서는 품질.**

## 5. 비관습적인 협업 — OpenThoughts

세 번째 요소는 협업입니다. 암묵적으로는 오픈 사이언스와 오픈소스 커뮤니티, 명시적으로는 기관과 국경을 넘는 협업.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture19-open-questions.pdf#page=72" target="_blank" rel="noopener"><img src="/assets/img/cs224n/19/p072.jpg" alt="OpenThoughts3는 최고의 추론 데이터셋 레시피다: 데이터셋 크기를 1M까지 늘리면 AIME 2025, LiveCodeBench, GPQA Diamond 모두에서 다른 공개 레시피를 앞선다 (원본 슬라이드 p.72)" loading="lazy"></a><figcaption>OpenThoughts3는 최고의 추론 데이터셋 레시피다: 데이터셋 크기를 1M까지 늘리면 AIME 2025, LiveCodeBench, GPQA Diamond 모두에서 다른 공개 레시피를 앞선다 · 출처: Stanford CS224N 19강 슬라이드 p.72 (Yejin Choi) · 원 그림: Guha et al. (2025), OpenThoughts · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture19-open-questions.pdf#page=72" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
**OpenThoughts**는 Stanford, UC Berkeley, UW 등 여러 기관의 연구자 수십 명이 모여 추론 데이터 레시피를 공개적으로 체계적으로 실험한 프로젝트입니다. 질문 출처, 질문 필터링, 질문당 답 개수, 답 필터링, 교사 모델을 하나씩 바꿔 가며 1,000번 넘는 실험을 했고, 그 결과인 OpenThoughts3-1M은 AIME 2025, LiveCodeBench, GPQA Diamond에서 다른 공개 레시피를 앞섰습니다. 그리고 이 데이터로 SFT만 한 모델이 RL까지 한 모델들을 이겼습니다. **아주 공들인 SFT는 공들인 RL을 이길 수 있습니다.** 비관습적 협업의 승리입니다.

강연자의 마무리 생각은 이렇습니다. 인생에 쉬운 건 없다. 고통 없이 얻는 것도 없다. 하지만 노력하면 뭐든 할 수 있다. 협업의 힘. 그리고 **에고가 적이다.**

## 6. 열린 질문들

### LLM 101 — 소시지는 어떻게 만들어지나

사전 학습(인터넷 데이터) → SFT(정리된 시험 문제 스타일 데이터, 모방 학습) → RL(같은 데이터, 탐색 학습). 결국 **전부 데이터 이야기**입니다. 인터넷 데이터를 전부 쓰고, 그걸로 부족하면 사람에게 시험 문제 데이터를 쓰게 하고, 그것도 부족하면 AI에게 데이터를 합성하게 합니다. 분포 밖 데이터를 무차별 합성으로 **분포 안 데이터로 만드는** 겁니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture19-open-questions.pdf#page=84" target="_blank" rel="noopener"><img src="/assets/img/cs224n/19/p084.jpg" alt="지식의 우주 = 합성 데이터의 우주: 인터넷 데이터, 사람·전문가 주석, 기존 증류에 담긴 지식 바깥에, 추론의 극단적 확장과 비관습적 시뮬레이션으로 채워야 할 거대한 공간이 있다 (원본 슬라이드 p.84)" loading="lazy"></a><figcaption>지식의 우주 = 합성 데이터의 우주: 인터넷 데이터, 사람·전문가 주석, 기존 증류에 담긴 지식 바깥에, 추론의 극단적 확장과 비관습적 시뮬레이션으로 채워야 할 거대한 공간이 있다 · 출처: Stanford CS224N 19강 슬라이드 p.84 (Yejin Choi) · 원 그림: Yejin Choi · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture19-open-questions.pdf#page=84" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
지식의 우주를 그려 보면, 인터넷 데이터에 담긴 지식, 사람·전문가 주석에 담긴 지식, 기존 증류에 담긴 지식은 작은 영역입니다. 그 바깥에 **추론의 극단적 확장**과 **비관습적 시뮬레이션**으로 채워야 할 거대한 공간이 있습니다. 강연자의 예측은 이렇습니다. 더 강한 **합성 데이터 플라이휠**을 가진 쪽이 이깁니다. 그 플라이휠은 점점 추론과 연산 집약적이 되고, 흔히 공개되지 않을 겁니다. 그런데 많은 실제 쓰임새는 바로 이 데이터 공백을 채우는 능력을 요구합니다. 그리고 새로운 지식을 발견하는 건, 대상이 과학 분야가 아니더라도 **과학자의 일**입니다.

### AI는 인간 지능을 얼마나 닮았나

**닮은 점**: 추론은 종종 외운 지식입니다. 활용과 탐색 사이의 균형이 있습니다. 다양한 예시와 경험이 학습을 돕습니다.

**다른 점**: AI는 훨씬 많은 데이터, 연산, 메모리를 씁니다. 추상화와 개념화는 덜 합니다. 그리고 학습과 테스트가 명확히 분리돼 있습니다(사람은 사는 동안 계속 배웁니다).

소시지를 만드는 재료도 결국 사람입니다. 인간 지능의 산물인 인터넷 데이터, 엄청난 돈을 쏟아붓는 인간의 대담함, 정렬을 위한 대규모 인간 주석, 수많은 공학적 세부에 대한 인간의 직관과 통찰.

강의를 마무리하는 열린 질문입니다.

- 지능에 대한 **새로운 이론**이 필요하지 않을까?
- 지식과 추론에 대한 새로운 이론은?
- **사람에게는 100만 토큰짜리 문맥 창이 없다.** 그건 한계일까, 축복일까?

## 7. 정리

> **핵심:** 무차별 스케일링이 끝나 가는 시대에 지능을 키우는 건 **공들인 알고리즘과 데이터**입니다. 쉽게 한 실험의 결론("RL은 새 능력을 못 만든다", "합성 데이터는 붕괴한다", "SFT는 일반화를 못 한다")은 공들인 실험의 결론과 다를 수 있습니다.

- **ProRL**: 엔트로피를 관리하며 오래 하는 RL. 1.5B 모델이 4.5배 큰 모델과 맞먹고, pass@k도 오릅니다.
- **Prismatic Synthesis**: 기울기로 다양성을 재고(G-Vendi) 덜 대표된 영역을 채우는 합성 데이터. 20배 작은 교사, 사람 정답 0개.
- **RLP**: 사전 학습에서 생각을 먼저 쓰고 정보 이득을 보상으로. 검증기 없이 촘촘한 보상. 추론 데이터를 앞당겨 넣으면 이득이 사후 학습 뒤에도 커집니다.
- **협업**: OpenThoughts처럼 공개적이고 체계적인 협업이 공들인 RL을 이기는 SFT 데이터를 만듭니다.
- **열린 질문**: 인터넷 너머의 지식, 지능의 새 이론, 그리고 유한한 문맥 창의 의미.

이 글로 공개 자료가 있는 CS224N 2026 겨울 학기 강의 노트를 마칩니다. 15강(해석 가능성, Been Kim), 17강(멀티모달, Luke Zettlemoyer), 18강(John Schulman)은 슬라이드가 공개되면 이어서 정리하겠습니다.

## 셀프 체크

답을 먼저 떠올려 보고 펼쳐 보세요.

<details class="qa"><summary><span class="qn">Q1</span>"RLVR 뒤 pass@1은 오르지만 pass@k는 떨어진다"는 발견은 RL에 대해 무엇을 시사하나요? ProRL은 어떻게 반박하나요?</summary><div class="qa-a"><p>RL이 새 추론 능력을 만들지 않고 베이스 모델이 이미 풀던 답 쪽으로 분포를 좁힐 뿐이라는 해석을 낳았습니다. ProRL은 엔트로피를 관리하며 RL을 오래 하자 pass@1과 pass@16이 모두 꾸준히 오르고 베이스 모델이 못 풀던 분포 밖 과제에서도 크게 좋아짐을 보여, 짧고 쉬운 RL의 결론일 수 있다고 반박합니다.</p></div></details>

<details class="qa"><summary><span class="qn">Q2</span>ProRL에서 클리핑 하한은 그대로 두고 상한만 늘린 이유는?</summary><div class="qa-a"><p>둘 다 0.2면 엔트로피가 붕괴해 탐색이 부족해지고, 하한까지 줄이면 나쁜 행동을 충분히 억누르지 못해 활용이 부족해집니다. 하한 0.2를 유지하고 상한만 늘려야 확률 낮은 토큰을 끌어올리는 탐색과 나쁜 행동 억제를 함께 얻어 엔트로피가 지속 가능하게 유지됩니다.</p></div></details>

<details class="qa"><summary><span class="qn">Q3</span>Prismatic Synthesis가 데이터 표현으로 임베딩 대신 기울기를 쓰는 이유는?</summary><div class="qa-a"><p>임베딩은 문제가 무엇에 관한 것인지를 담지만, 작은 참조 모델의 ∇log P(y|x)는 입력에서 출력으로 가는 사상, 즉 추론이 모델을 어떻게 바꾸는지를 담기 때문입니다. 이 기울기에 매긴 다양성(G-Vendi)이 분포 밖 일반화를 가장 잘 예측했습니다.</p></div></details>

<details class="qa"><summary><span class="qn">Q4</span>RLP의 보상은 무엇이고, RLVR과 비교한 장점은?</summary><div class="qa-a"><p>생각을 넣었을 때 실제 다음 토큰의 로그 확률에서, 생각 없이 예측한 EMA 기준선의 로그 확률을 뺀 정보 이득입니다. 정답 검증기가 필요 없어 평범한 사전 학습 텍스트 어디에나 쓸 수 있고, 위치마다 보상이 나와 촘촘합니다.</p></div></details>

<details class="qa"><summary><span class="qn">Q5</span>Front-Loading Reasoning이 제안하는 단계별 데이터 전략은?</summary><div class="qa-a"><p>비대칭 전략입니다. 사전 학습에서는 추론 데이터의 다양성(과 양)을 우선하고, SFT에서는 품질을 우선합니다. 사전 학습에 넣은 추론 데이터의 이득은 SFT를 늘려도 대체되지 않고, RL 뒤에도 남아 커집니다.</p></div></details>

## 참고문헌

1. Yue et al. (2025), *Does Reinforcement Learning Really Incentivize Reasoning Capacity in LLMs Beyond the Base Model?*; Shao et al. (2025), *Spurious Rewards: Rethinking Training Signals in RLVR*; Chu et al. (2025), *SFT Memorizes, RL Generalizes*.
2. Liu et al. (2025), *ProRL: Prolonged Reinforcement Learning Expands Reasoning Boundaries in Large Language Models*, NeurIPS; Yu et al. (2025), *DAPO*.
3. Jung et al. (2025), *Prismatic Synthesis: Gradient-based Data Diversification Boosts Generalization in LLM Reasoning*, NeurIPS; Shumailov et al. (2024), *AI models collapse when trained on recursively generated data*, Nature.
4. Hatamizadeh et al. (2026), *RLP: Reinforcement as a Pretraining Objective*, ICLR; Akter et al. (2026), *Front-Loading Reasoning: The Synergy between Pretraining and Post-Training Data*, ICLR.
5. Gandhi et al. (2025), *Cognitive Behaviors that Enable Self-Improving Reasoners*; Guha et al. (2025), *OpenThoughts: Data Recipes for Reasoning Models*.
6. Ilya Sutskever (2024), *Sequence to Sequence Learning with Neural Networks: What a Decade*, NeurIPS Test of Time Award Talk.
7. Yejin Choi (2026). *CS224N: Natural Language Processing with Deep Learning*, Lecture 19: The Art of Artificial Reasoning for (Small) Language Models, Stanford University. <https://web.stanford.edu/class/cs224n/>

<p class="small muted">이 글은 공개된 강의 슬라이드를 바탕으로 공부하며 다시 쓴 비공식 노트입니다. 본문 그림은 원 슬라이드 페이지를 옮겨 왔고, 캡션에 슬라이드 쪽수와 원 그림의 출처를 적었습니다. 해설자가 덧붙인 예시는 본문에 그렇게 표시했습니다.</p>
