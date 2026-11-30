---
title: "기말 프로젝트 실전 팁 — 주제 찾기에서 학습이 안 될 때까지"
subtitle: "CS224N 6강 · 기본 프로젝트와 커스텀 프로젝트, 연구 주제 찾기, 데이터, 실험 전략"
date: 2026-11-30 00:06:00 +0900
categories: [lectures, nlp-research-practice]
tags: [Final Project, Research Methods, Datasets, Train/Dev/Test, Debugging Neural Networks]
summary: "트랜스포머를 짧게 복습한 뒤, CS224N 기말 프로젝트를 고르는 법(기본 GPT 프로젝트 vs 커스텀), 제안서·중간 보고·최종 보고서, 연구 주제를 찾는 두 가지 출발점, 2026년에 흥미로운 연구 영역, 데이터 구하기와 데이터 분할, 그리고 신경망이 학습되지 않을 때의 실험 전략을 정리합니다."
series: "Stanford CS224N 딥러닝 자연어 처리"
lecture_no: 6
lecture_date: "2026-01-22 (목)"
part: "2부 · 트랜스포머와 기말 프로젝트"
deck: true
---

<aside class="source-box"><p class="source-h">이 글은</p><p>Stanford CS224N 6강을 공부하며 한국어로 정리한 비공식 노트입니다. 원본 슬라이드와 영상은 아래에 그대로 띄워 두었고, 이 글은 그 내용을 풀어 쓴 해설입니다. 본문 그림은 원본 슬라이드 페이지를 옮겨 온 것으로, 캡션에 쪽수와 출처를 적었습니다.</p><table><tr><th>강의</th><td>Stanford <a href="https://web.stanford.edu/class/cs224n/" rel="noopener">CS224N: Natural Language Processing with Deep Learning</a> (2026 겨울) · Diyi Yang</td></tr><tr><th>회차</th><td>6강 · Final Projects: Custom and Default; Practical Tips · 2026-01-22 (목) · 3주차</td></tr><tr><th>원본 슬라이드</th><td><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture06-final-project.pdf" rel="noopener">PDF 열기</a></td></tr><tr><th>강의 영상</th><td><a href="https://youtu.be/J7ruSOIzhrE" rel="noopener">YouTube에서 보기</a> · <span class="muted">2026 겨울 학기 영상은 수강생에게만 공개되어, 같은 주제를 다룬 공개 영상(2024 봄 7강 · Attention, Final Projects and LLM Intro)으로 대신합니다.</span></td></tr></table></aside>

<div class="tldr" markdown="1">
TL;DR

- 기말 프로젝트는 성적의 **49%**입니다. **작은 GPT-2를 직접 완성해 감성 분석 등에 파인튜닝하는 기본 프로젝트**와, 스스로 주제를 정하는 **커스텀 프로젝트** 중에서 고릅니다. 지난 통계로는 **절반 정도가 기본 프로젝트**를 합니다.
- 연구 주제의 출발점은 두 가지입니다. **문제(못)**에서 시작하거나, **방법(망치)**에서 시작하거나.
- 2010~2018년엔 새 구조를 고안하는 연구가 많았지만, 지금은 **큰 사전 학습 모델을 내려받아 파인튜닝·적응**하는 쪽에 연구가 몰려 있습니다.
- 데이터는 train, tune, dev, test로 **완전히 분리**하고, 최종 test는 **이상적으로 단 한 번** 씁니다.
- 신경망이 학습되지 않으면 **아주 작은 모델, 4~8개의 예제**부터 시작해 **훈련 데이터에서 100%**가 나오는지 확인합니다. 그다음 키우고, 과적합되면 정규화합니다. 보통 **넉넉한 드롭아웃**이 비결입니다.
</div>

## 원본 슬라이드와 영상

Stanford가 공개한 2026 겨울 학기 원본 슬라이드입니다. 영상은 2026 학기 것이 공개되지 않아, 기말 프로젝트 안내가 함께 들어 있는 2024 봄 학기 7강을 걸어 두었습니다. 2024 프로젝트는 2026과 세부가 다릅니다.

<div class="orig-block"><div class="orig-pdf-wrap"><iframe class="orig-pdf" data-src="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture06-final-project.pdf#view=FitH" title="CS224N 6강 원본 슬라이드"></iframe><button class="orig-load" type="button">원본 슬라이드 펼치기<small>PDF 3MB · Stanford 서버에서 불러옵니다</small></button></div><p class="orig-cap">원본 슬라이드 · Stanford CS224N · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture06-final-project.pdf" rel="noopener">새 탭에서 열기</a></p></div>

<div class="orig-block"><div class="orig-video"><iframe src="https://www.youtube-nocookie.com/embed/J7ruSOIzhrE" loading="lazy" title="CS224N 2024 봄 7강 · Attention, Final Projects and LLM Intro" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen></iframe></div><p class="orig-cap">공개 강의 영상 · 2024 봄 7강 · Attention, Final Projects and LLM Intro · <a href="https://youtu.be/J7ruSOIzhrE" rel="noopener">YouTube에서 보기</a> (2026 겨울 강의와 내용·순서가 다를 수 있습니다)</p></div>

## 1. 트랜스포머 복습, 그리고 위치 표현의 다음 단계

강의 첫 15분은 5강 트랜스포머의 요약입니다. 디코더, 인코더, 인코더-디코더, 교차 어텐션, 원 논문의 번역 결과까지 같은 슬라이드가 다시 나옵니다. 한 장만 달라졌습니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture06-final-project.pdf#page=9" target="_blank" rel="noopener"><img src="/assets/img/cs224n/06/p009.jpg" alt="트랜스포머에서 고치고 싶은 것: 제곱 계산량과 위치 표현. 회전 위치 임베딩(RoPE)이 목록에 더해졌다 (원본 슬라이드 p.9)" loading="lazy"></a><figcaption>트랜스포머에서 고치고 싶은 것: 제곱 계산량과 위치 표현. 회전 위치 임베딩(RoPE)이 목록에 더해졌다 · 출처: Stanford CS224N 6강 슬라이드 p.9 (Diyi Yang) · 원 그림: Su et al. (2021); Xiong et al. (2026) · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture06-final-project.pdf#page=9" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
"단순한 절대 위치 인덱스가 최선일까?"라는 질문 아래 두 항목이 추가됐습니다. **회전 위치 임베딩(Rotary Position Embedding, RoPE)**(Su et al., 2021)과 그 잡음 제거 버전(Xiong et al., 2026)입니다. RoPE는 위치를 벡터에 더하는 대신 쿼리와 키 벡터를 **위치에 비례한 각도만큼 회전**시킵니다(해설용 설명). 그러면 두 벡터의 내적이 두 위치의 **차이**에만 의존하게 되어, 상대 위치가 자연스럽게 들어갑니다. Llama 계열을 비롯한 요즘 오픈 LLM 대부분이 이 방식을 씁니다. 5강에서 "대부분의 시스템이 학습된 절대 위치를 쓴다"고 했던 문장은 2017~2020년 무렵의 이야기로 읽는 게 맞습니다.

## 2. 기말 프로젝트 — 무엇을 고를까

성적 구성부터 다시 봅니다. 과제 4개 48%, 참여 3%, 그리고 **기말 프로젝트 49%**. 프로젝트 안에서는 제안서 8%, 중간 보고 6%, 포스터 또는 웹 요약 3%, **최종 보고서 32%**입니다.

기존 코드나 자료를 써도 됩니다. 다만 무엇을 썼는지 밝혀야 하고, 점수는 **여러분이 더한 가치(value-add)**로 매깁니다. 팀은 1~3명이고, 팀원별 기여를 짧게 적어야 합니다.

### 기본 프로젝트 — 아주 작은 GPT

2026년 기본 프로젝트(Default Final Project, DFP)는 새로 바뀌었습니다. **아주, 아주 작은 GPT 모델을 만들고 실험하기.** PyTorch 시작 코드가 주어집니다.

1. **GPT-2 구현을 완성합니다.** 어텐션과 트랜스포머 블록을 직접 짭니다.
2. **감성 분석으로 파인튜닝합니다.** 예를 들어 로튼 토마토 리뷰 "Light, silly, photographed with colour and depth, and rather a good time."의 감성은 4(긍정).
3. **원하는 방향으로 확장하고 개선합니다.** 바꿔 쓰기(paraphrasing), 소네트 생성, 하드웨어 효율 등.

### 어느 쪽을 고를까

| | 기본 프로젝트(DFP) | 커스텀 프로젝트 |
|---|---|---|
| 이런 사람에게 | 연구 경험이 적거나, 하고 싶은 게 분명하지 않거나, 방향과 목표(그리고 리더보드)가 있으면 좋겠는 사람 | 이미 하고 있거나 신나는 연구 주제가 있는 사람. 연구 목표 설정, 데이터·도구 찾기, 평가 방법 고안까지 전 과정을 겪어 보고 싶은 사람 |
| 조건 | — | **인간 언어와 신경망을 모두** 실질적으로 다뤄야 함 |
| 비중 | 지난 통계로 약 절반 | 나머지 |

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture06-final-project.pdf#page=14" target="_blank" rel="noopener"><img src="/assets/img/cs224n/06/p014.jpg" alt="커스텀 프로젝트 상담: 이야기하고 싶은데 사람이 너무 많다. TA 전문 분야 표를 먼저 보라 (원본 슬라이드 p.14)" loading="lazy"></a><figcaption>커스텀 프로젝트 상담: 이야기하고 싶은데 사람이 너무 많다. TA 전문 분야 표를 먼저 보라 · 출처: Stanford CS224N 6강 슬라이드 p.14 (Diyi Yang) · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture06-final-project.pdf#page=14" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
슬라이드의 우스운 그림 한 장이 커스텀 프로젝트의 현실을 보여 줍니다. 교수진은 프로젝트 이야기를 기꺼이 나누고 싶지만, **"약간의 문제는…"** 상담 일정표가 빽빽하다는 것. 그래서 커스텀 프로젝트를 하려면 웹사이트의 **TA 전문 분야 목록**부터 보라고 권합니다.

"Gamesmanship(요령)"이라는 제목의 슬라이드도 짚어 둘 만합니다. 기본 프로젝트가 더 안내가 많을 뿐 **일의 양은 같아야** 합니다. 좋은 기본 프로젝트도 약한 기본 프로젝트도, 좋은 커스텀도 약한 커스텀도 있습니다. 기본 프로젝트로 할 수 있었던 것보다 약하고 덜 고민한 커스텀을 하는 건 성공의 길이 아닙니다. **어느 쪽도 좋은 성적으로 가는 쉬운 길이 아니고**, 최우수 프로젝트상은 양쪽 모두에 줍니다.

## 3. 제안서, 중간 보고, 최종 보고서

**제안서(8%, 3~4쪽)**에는 네 가지가 들어갑니다.

1. 주제와 관련된 핵심 논문 하나를 찾습니다.
2. 그 논문을 요약하고, 무엇을 배웠는지, 무엇을 가져다 쓸지 적습니다.
3. 무엇을 할지, 어디서 새로움을 더할지 적고, 중간 지점의 목표를 정합니다.
4. 특히 커스텀이라면 계획, 관련 문헌, 쓸 모델, 데이터와 그 확보 방법, **성공을 어떻게 평가할지**.

논문을 비판적으로 읽는 법도 슬라이드에 있습니다. 주된 새 기여는 무엇인가? 그게 통하는 이유가 일반적이고 재사용 가능한가, 특수한 경우인가? 결함이나 깔끔한 디테일은? 비슷한 주제의 다른 논문과 어떻게 맞물리나? 다음에 해 볼 좋은 질문을 던지게 하나?

계획서에서 흔히 부족한 건 거창한 아이디어가 아니라 **실무적인 부분**이라고 합니다. 적절한 데이터가 있는가(또는 짧은 기간에 모을 현실적인 계획이 있는가)? 현실적인 평가 방법이 있는가? 비교할 **기준선(baseline)**과 **제거 실험(ablation)** 계획이 있는가?

**중간 보고(6%)**는 진행 보고서입니다. 이때쯤이면 **절반 이상은 끝나 있어야** 합니다. 돌려 본 실험, 초기 결과, 남은 시간 계획을 씁니다. 시스템을 구현했고 초기 실험 결과가 있어야 합니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture06-final-project.pdf#page=22" target="_blank" rel="noopener"><img src="/assets/img/cs224n/06/p022.jpg" alt="최종 보고서의 뼈대: 초록·서론, 관련 연구, 모델, 데이터, 실험, 결과, 분석·결론 (원본 슬라이드 p.22)" loading="lazy"></a><figcaption>최종 보고서의 뼈대: 초록·서론, 관련 연구, 모델, 데이터, 실험, 결과, 분석·결론 · 출처: Stanford CS224N 6강 슬라이드 p.22 (Diyi Yang) · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture06-final-project.pdf#page=22" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
**최종 보고서(32%)**에 대해서는 느낌표 세 개가 붙습니다. **"글의 품질이 성적에 아주 중요합니다!!!"** 초록과 서론, 관련 연구, 모델, 데이터, 실험, 결과, 분석과 결론. 지난 수상작을 보고 감을 잡으라고 합니다.

## 4. 연구 주제는 어디서 찾나

과학 전반에 통하는 출발점이 두 가지 있습니다.

- **못(Nails)**: 관심 있는 (분야의) 문제에서 시작해, 지금 알려지거나 쓰이는 것보다 더 나은 해결법을 찾습니다.
- **망치(Hammers)**: 관심 있는 기술이나 방법에서 시작해, 그걸 확장하거나 개선하거나 이해하거나 새로 적용할 방법을 찾습니다.

프로젝트 유형으로 나누면 대개 다섯 중 하나입니다.

1. 관심 있는 응용이나 과제를 찾아 (보통 기존 모델로) 효과적으로 푸는 법을 탐색
2. 복잡한 신경망 구조를 구현하고 데이터에서 성능을 보이기
3. 새 모델이나 변형을 제안하고 실험으로 성공을 탐색
4. **분석 프로젝트**: 모델이 언어 지식을 어떻게 표현하는지, 어떤 현상을 다루고 어떤 오류를 내는지 분석
5. 드물게, 이론적이거나 언어학적인 프로젝트

1~3번은 모두 **숫자와 제거 실험이 있는 실험**을 기대합니다.

### 지난 프로젝트들

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture06-final-project.pdf#page=25" target="_blank" rel="noopener"><img src="/assets/img/cs224n/06/p025.jpg" alt="지난 CS224N 프로젝트 예: 셰익스피어 소네트를 쓰는 단어·문자 수준 언어 모델 (원본 슬라이드 p.25)" loading="lazy"></a><figcaption>지난 CS224N 프로젝트 예: 셰익스피어 소네트를 쓰는 단어·문자 수준 언어 모델 · 출처: Stanford CS224N 6강 슬라이드 p.25 (Diyi Yang) · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture06-final-project.pdf#page=25" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
슬라이드는 지난 수강생 프로젝트 몇 편을 보여 줍니다. 셰익스피어풍 소네트를 생성하는 단어·문자 수준 언어 모델(Deep Poetry), 미분 가능한 신경 컴퓨터(DNC) 구현과 최적화, 단어 벡터를 1~2비트로 양자화한 Word2Bits, 그리고 **현재 시점을 언어 모델이 일관되게 표현하지 못한다**는 분석 연구까지 다양합니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture06-final-project.pdf#page=27" target="_blank" rel="noopener"><img src="/assets/img/cs224n/06/p027.jpg" alt="ICLR 2017에 실린 CS224N 프로젝트: 손실 함수를 늘려 언어 모델 학습을 개선 (원본 슬라이드 p.27)" loading="lazy"></a><figcaption>ICLR 2017에 실린 CS224N 프로젝트: 손실 함수를 늘려 언어 모델 학습을 개선 · 출처: Stanford CS224N 6강 슬라이드 p.27 (Diyi Yang) · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture06-final-project.pdf#page=27" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
몇몇은 학회 논문이 됐습니다. 「Improved Learning through Augmenting the Loss」는 **ICLR 2017**에 실렸고, 두 프로젝트 팀의 작업을 합친 사전 학습 언어 모델의 자기 일관성 연구는 **EMNLP 2022**에 실렸습니다. 수업 프로젝트가 출발점이 될 수 있다는 이야기입니다.

### 어디서 시작하나

- **ACL Anthology**(aclanthology.org)에서 NLP 논문을, NeurIPS·ICML·ICLR 온라인 논문집에서 ML 논문을 봅니다.
- 지난 CS224N 프로젝트와 **arXiv** 같은 프리프린트 서버를 봅니다.
- 최신 성능을 이기고 싶다면 Hugging Face trending papers, NLP-progress, GLUE 리더보드 같은 곳이 정리를 해 둡니다. 다만 **항상 맞지는 않습니다.**
- 더 좋은 건 **세상에서 흥미로운 문제를 찾는 것**입니다.

슬라이드는 두 개의 인용을 나란히 놓습니다. Stanford 명예교수이자 튜링상 수상자인 Ed Feigenbaum이 스승 Herb Simon에게서 들었다는 조언, **"많은 사람이 일하는 연구 분야를 보면, 다른 곳으로 가라."** 그럼 어디로? 아이스하키 선수 Wayne Gretzky의 말이 답입니다. **"나는 퍽이 있던 곳이 아니라 퍽이 갈 곳으로 스케이트를 탄다."**

### 옛날 딥러닝 NLP, 지금 딥러닝 NLP

2010~2018년 딥러닝 부흥기에는 **더 나은 구조를 정의하고 탐색하는** 연구가 대부분이었습니다. 전형적인 논문은 이런 식이었습니다. "요약 시스템에 일반 어텐션뿐 아니라 **복사 어텐션**도 넣어서, 추가 게이트로 입력 단어를 출력에 그대로 복사할 수 있게 했더니 성능이 올랐다." 좋은 CS224N 프로젝트도 이런 게 많았습니다.

**2019~2024년에는 이 접근이 죽었습니다.** 슬라이드는 곧바로 "너무 센 표현이지만, 어렵고 훨씬 드물어졌다"고 고칩니다. 대부분의 연구는 **큰 사전 학습 모델을 내려받고**(그러면 구조는 정해집니다), **파인튜닝이나 도메인 적응 후 파인튜닝**에서 승부합니다. 그래서 실습 프로젝트에는 Hugging Face transformers 라이브러리를 권합니다. 몇 줄이면 BERT를 불러와 분류 과제로 파인튜닝할 수 있습니다.

### 2026년에 흥미로운 영역

- 정확도가 아닌 다른 기준으로 모델을 평가하고 개선하기
- 도메인이 바뀔 때의 적응, 일반적인 견고성 평가
- 큰 사전 학습 모델이 **무엇을 배웠는지** 들여다보는 실증 연구
- 데이터가 적은 특정 과제에서 큰 모델의 지식과 성능을 끌어내기(전이 학습 등)
- 큰 모델의 편향, 신뢰성, 설명 가능성
- 저자원 언어나 문제, 롱테일 상황의 성능
- LLM의 새 주제: **에이전트, 아첨(sycophancy), 환각, 사실성, 추론**
- 모델을 **키우기와 줄이기**: 큰 모델은 CS224N 프로젝트로는 불가능하지만, **작고 성능 좋은 모델**(가지치기, 양자화, 6GB나 500MB 안에서의 질의응답)은 훌륭한 프로젝트가 될 수 있습니다.
- 합성성, 체계적 일반화, 적은 데이터로 빨리 배우기(COGS, gSCAN 같은 벤치마크)

### GPT-2를 학습시키거나 ChatGPT를 써도 되나

현실을 직시하라고 합니다. **여러분은 GPT-2를 처음부터 학습시킬 자원이 없고, T5 11B를 불러올 자원조차 없을 겁니다.** GPT-3나 ChatGPT를 프로젝트에 쓰는 건 환영입니다(API 비용은 지원하지 않습니다). 분석 프로젝트, 좋은 프롬프트 학습, 생각의 사슬(chain of thought) 추론처럼 흥미로운 프로젝트가 분명 있습니다. 다만 **평가는 여러분이 한 일로** 합니다. "보세요, 제로샷으로 돼요"라며 ChatGPT의 놀라운 출력을 보여 주는 것으로는 점수를 받을 수 없습니다.

## 5. 데이터 구하기

직접 데이터를 모으는 프로젝트도 환영하지만 빨리 하기는 까다롭습니다. 소량을 직접 주석하거나, 좋아요·별점·평점·답글처럼 사실상 주석 역할을 하는 웹사이트를 찾을 수도 있습니다. 실제 ML/NLP 적용의 어려움을 배우는 좋은 기회지만, **이 일이 시간 대부분을 잡아먹지 않도록** 범위를 잘 잡아야 합니다.

대부분은 이전 연구자들이 정리한 **기존 데이터셋**을 씁니다. 빨리 시작할 수 있고 선행 연구와 기준선이 분명합니다. 출처로는 언어 데이터 컨소시엄(LDC, Stanford가 라이선스 보유), **Hugging Face Datasets**, 기계 번역은 statmt.org의 WMT 공유 과제, 그 밖에 Kaggle 등이 있습니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture06-final-project.pdf#page=43" target="_blank" rel="noopener"><img src="/assets/img/cs224n/06/p043.jpg" alt="다양한 종류의 데이터셋: SWE-bench, EgoNormia, WebArena, TruthfulQA (원본 슬라이드 p.43)" loading="lazy"></a><figcaption>다양한 종류의 데이터셋: SWE-bench, EgoNormia, WebArena, TruthfulQA · 출처: Stanford CS224N 6강 슬라이드 p.43 (Diyi Yang) · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture06-final-project.pdf#page=43" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
슬라이드가 고른 예시가 2026년답습니다. 실제 GitHub 이슈를 고치는 **SWE-bench**, 웹에서 과제를 수행하는 **WebArena**, 모델이 그럴듯한 거짓말을 하는지 보는 **TruthfulQA**, 일인칭 영상에서 사회 규범을 판단하는 **EgoNormia**. 문장 분류 데이터셋만 있던 시절과는 결이 다릅니다.

## 6. 데이터 분할 — 시험 문제를 미리 보지 않기

공개 데이터셋은 대개 train/dev/test로 나뉘어 있고, **개발이 끝났을 때만 test를 돌린다**는 건 모두가 지키는 명예 규칙입니다.

모델은 학습한 데이터에 과적합합니다. 그 데이터에서 우연히 일어난 일을 정확히 설명하지만, 새 데이터에 적용될 만큼 일반적이지는 않은 패턴을 배웁니다. 이를 감시하는 방법이 독립된 검증·테스트 세트입니다. 슬라이드는 데이터를 여러 "통(pot)"으로 나눕니다.

| 데이터 | 용도 |
|---|---|
| **train** | 모델을 학습 |
| **tune** | 하이퍼파라미터를 정함. **하이퍼파라미터에겐 이게 훈련 세트**입니다 |
| **dev** (validation) | 진행 상황을 수시로 측정 |
| **dev2** | dev를 너무 많이 써서 dev에 과적합됐을 때를 대비한 두 번째 개발 세트 |
| **test** | 마지막에 최종 숫자를 보고. **아주 적게, 이상적으로는 단 한 번** |

이 통들은 **완전히 분리**되어 있어야 합니다. 학습한 데이터로 테스트하면 가짜로 좋은 성능이 나옵니다. 같은 평가 세트를 계속 돌리면 그 세트에 과적합합니다. 그 세트에서 뭐가 되고 안 되는지 배우고 그 정보를 쓰니, 사실상 평가 세트로 "학습"하는 셈입니다. 11강(평가)에서 벤치마크 오염이라는 더 큰 이름으로 다시 나옵니다.

## 7. 신경망이 학습되지 않을 때

슬라이드는 이렇게 시작합니다. **"긍정적인 태도로 시작하세요! 신경망은 배우고 싶어 합니다 ☺"** 신경망이 배우지 못하고 있다면, 여러분이 뭔가로 그걸 **방해하고 있는** 겁니다.

그리고 바로 "냉혹한 현실"이 이어집니다. 신경망이 전혀, 또는 잘 배우지 못하게 만드는 원인은 아주 많고, 그걸 찾아 고치는 일(디버깅과 튜닝)이 **모델 구현보다 더 오래 걸리는 경우가 흔합니다.** 경험, 실험상의 신중함, 경험칙이 도움이 됩니다.

### 실험 전략

1. **점진적으로 일하세요.** 아주 단순한 모델부터 작동시킵니다. 복잡한데 고장 난 모델은 고치기 어렵습니다. 부가 기능은 하나씩 붙이고, 붙일 때마다 작동을 확인합니다(안 되면 버립니다).
2. **처음엔 아주 적은 데이터로.** 작은 데이터셋에서는 버그가 훨씬 잘 보이고 학습도 빠릅니다. **4~8개 예제** 정도가 좋고, 합성 데이터도 유용합니다. 이 데이터에서 **100%가 나와야** 합니다(훈련 데이터로 테스트). 안 나오면 모델이 충분히 강하지 않거나 고장 난 겁니다.
3. **큰 데이터셋으로 학습합니다.** 최적화 후에도 훈련 데이터에서 100%에 가까워야 합니다. 그렇지 않으면 더 강한 모델을 고려하세요.
4. **과적합을 두려워하지 마세요.** 딥러닝에서 훈련 데이터 과적합은 두려워할 일이 아닙니다. 분산 표현이 통계적 힘을 나누어 쓰기 때문에, 이런 모델은 훈련 데이터에 과적합해도 대개 일반화를 잘합니다.
5. **그다음 dev에서 과적합하지 않을 때까지 정규화합니다.** L2 정규화도 쓸모 있지만, 보통은 **넉넉한 드롭아웃이 성공의 비결**입니다.

4~8개 예제에서 100%를 찍어 보라는 조언은 실제로 가장 효과적인 디버깅 습관입니다(해설). 손실이 0 근처로 떨어지지 않는다면 데이터 로더, 레이블 정렬, 학습률, 마스킹 같은 기초 배관에 문제가 있다는 강한 신호입니다.

### 디테일이 중요합니다

- **데이터를 직접 보고**, 요약 통계를 내세요.
- **모델의 출력을 직접 보고**, 오류 분석을 하세요.
- 하이퍼파라미터, 학습률, 올바른 초기화가 신경망 성공에 중요한 경우가 많습니다.

## 8. 정리

> **핵심:** 좋은 프로젝트는 거창한 아이디어보다 **실무적인 뼈대**에서 갈립니다. 데이터가 있는가, 평가 방법이 있는가, 기준선과 제거 실험이 있는가, 그리고 작게 시작해 하나씩 키우는가.

- **DFP**는 작은 GPT-2 구현과 파인튜닝, **커스텀**은 언어와 신경망을 모두 다루는 자유 주제. 어느 쪽도 쉬운 길은 아닙니다.
- 주제는 **못(문제)**이나 **망치(방법)**에서. 사람이 몰린 곳보다 **퍽이 갈 곳**으로.
- 지금 NLP 연구의 중심은 새 구조보다 **사전 학습 모델의 적응**입니다.
- 데이터는 train/tune/dev/test로 나누고, test는 거의 쓰지 않습니다.
- 디버깅은 **작은 데이터에서 100%**부터.

그런데 "큰 사전 학습 모델을 내려받는다"고 쉽게 말했습니다. 그 모델은 누가, 어떤 데이터로, 얼마나 큰 계산으로 만들었을까요? 7강에서 사전 학습의 규모, 시스템, 데이터를 봅니다.

## 셀프 체크

답을 먼저 떠올려 보고 펼쳐 보세요.

<details class="qa"><summary><span class="qn">Q1</span>2026 기본 프로젝트에서 하는 세 가지는?</summary><div class="qa-a"><p>GPT-2 구현(어텐션, 트랜스포머 블록) 완성, 감성 분석으로 파인튜닝, 바꿔 쓰기·소네트 생성·하드웨어 효율 등으로 확장과 개선.</p></div></details>

<details class="qa"><summary><span class="qn">Q2</span>제안서에서 흔히 부족한 "실무적인 부분" 세 가지는?</summary><div class="qa-a"><p>적절한 데이터(또는 짧은 기간에 모을 현실적 계획), 현실적인 평가 방법, 비교할 기준선과 제거 실험.</p></div></details>

<details class="qa"><summary><span class="qn">Q3</span>"못"과 "망치" 접근의 차이는?</summary><div class="qa-a"><p>못은 관심 있는 문제에서 시작해 더 나은 해결법을 찾고, 망치는 관심 있는 방법에서 시작해 확장·개선·이해·새 적용을 찾습니다.</p></div></details>

<details class="qa"><summary><span class="qn">Q4</span>tune 세트가 train과 분리되어야 하는 이유는?</summary><div class="qa-a"><p>tune 세트는 하이퍼파라미터의 훈련 세트입니다. train과 같으면 하이퍼파라미터가 제대로 정해지지 않습니다.</p></div></details>

<details class="qa"><summary><span class="qn">Q5</span>모델이 학습되지 않을 때 처음 해 볼 일은?</summary><div class="qa-a"><p>아주 단순한 모델로, 4~8개 예제(합성 데이터도 좋음)에서 훈련 정확도 100%가 나오는지 확인합니다. 안 나오면 모델이 약하거나 고장 난 것입니다.</p></div></details>

## 참고문헌

1. Su et al. (2021), *RoFormer: Enhanced Transformer with Rotary Position Embedding*, arXiv:2104.09864.
2. Jimenez et al. (2024), *SWE-bench: Can Language Models Resolve Real-World GitHub Issues?*, ICLR.
3. Zhou et al. (2023), *WebArena: A Realistic Web Environment for Building Autonomous Agents*.
4. Lin, Hilton & Evans (2022), *TruthfulQA: Measuring How Models Mimic Human Falsehoods*, ACL.
5. Hal Varian, *How to Build an Economic Model in Your Spare Time*.
6. Diyi Yang (2026). *CS224N: Natural Language Processing with Deep Learning*, Lecture 6: Final Projects & Practical Tips, Stanford University. <https://web.stanford.edu/class/cs224n/>

<p class="small muted">이 글은 공개된 강의 슬라이드를 바탕으로 공부하며 다시 쓴 비공식 노트입니다. 본문 그림은 원 슬라이드 페이지를 옮겨 왔고, 캡션에 슬라이드 쪽수와 원 그림의 출처를 적었습니다. 해설자가 덧붙인 예시는 본문에 그렇게 표시했습니다.</p>
