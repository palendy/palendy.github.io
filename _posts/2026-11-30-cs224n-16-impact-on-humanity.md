---
title: "AI가 인간에게 미치는 영향 — 환각, 획일화, 일자리, 그리고 가치 정렬"
subtitle: "CS224N 16강 · 왜 언어 모델은 환각하나, AI의 도움을 받은 창의성의 역설, AI와 노동, 가치 정렬의 어려움"
date: 2026-11-30 00:16:00 +0900
categories: [lectures, nlp-and-society]
tags: [Hallucination, Calibration, Good-Turing, Sycophancy, Homogenization, Artificial Hivemind, Future of Work, Constitutional AI]
summary: "가짜 인용으로 가득한 학회 논문에서 출발해 언어 모델이 왜 환각하는지(보정과 굿-튜링 추정, 아첨, 모름을 벌하는 벤치마크)를 따지고, AI가 개인의 글은 낫게 하지만 집단의 다양성은 줄이는 창의성의 역설, 노동 시장에 대한 현재 증거, 그리고 사람 피드백의 편향을 줄이려는 헌법적 AI까지 다룹니다."
series: "Stanford CS224N 딥러닝 자연어 처리"
lecture_no: 16
lecture_date: "2026-02-26 (목)"
part: "6부 · 초청 강연과 더 넓은 질문"
deck: true
---

<aside class="source-box"><p class="source-h">이 글은</p><p>Stanford CS224N 16강을 공부하며 한국어로 정리한 비공식 노트입니다. 원본 슬라이드와 영상은 아래에 그대로 띄워 두었고, 이 글은 그 내용을 풀어 쓴 해설입니다. 본문 그림은 원본 슬라이드 페이지를 옮겨 온 것으로, 캡션에 쪽수와 출처를 적었습니다.</p><table><tr><th>강의</th><td>Stanford <a href="https://web.stanford.edu/class/cs224n/" rel="noopener">CS224N: Natural Language Processing with Deep Learning</a> (2026 겨울) · Yejin Choi</td></tr><tr><th>회차</th><td>16강 · Social and Broader Impacts of NLP (Risks) · 2026-02-26 (목) · 8주차</td></tr><tr><th>원본 슬라이드</th><td><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture16-impact-on-humanity.pdf" rel="noopener">PDF 열기</a></td></tr><tr><th>강의 영상</th><td><span class="muted">2026 겨울 학기 영상은 수강생에게만 공개됩니다. 같은 주제의 공개 영상이 없어 슬라이드만 싣습니다. 지난 학기 공개 강의는 <a href="https://www.youtube.com/playlist?list=PLoROMvodv4rOaMFbaqxPDoLWjDaRAdP9D" rel="noopener">CS224N 2024 재생목록</a>에 있습니다.</span></td></tr></table></aside>

<div class="tldr" markdown="1">
TL;DR

- 환각은 여전합니다. NeurIPS 2025 채택 논문 최소 51편에 가짜 인용이 100개 넘게 있었습니다. **추론을 잘한다고 환각이 줄지도 않습니다.** o3는 o1보다 정확하지만 환각도 더 많습니다.
- 왜 환각할까요? 학습 데이터의 오류만이 아닙니다. **보정된 모델은 환각할 수밖에 없다**는 이론적 결과가 있습니다. 한 번씩만 본 임의의 사실들이 있으면, 처음 보는 사실에도 확률을 남겨 둬야 하고(굿-튜링 추정), 그 확률이 그럴듯한 거짓을 만듭니다. 여기에 **아첨**을 부추기는 사람 선호와, **"모르겠다"를 벌하는 벤치마크**가 환각을 키웁니다.
- **창의성의 역설**: AI를 쓰면 개인의 글은 더 낫다고 평가받지만, **사람들의 글이 서로 비슷해집니다.** RLHF 모델이 특히 그렇고, 다른 회사 모델끼리도 같은 답을 냅니다("인공 군집 지성").
- **일자리**: 걱정은 크지만 지금까지 통계는 순증에 가깝고, 실제 원격 업무를 맡겨 보면 최신 에이전트의 자동화율은 **4% 미만**입니다. 연구 질문은 대체가 아니라 **증강**입니다.
- **가치 정렬**: 사람 피드백은 아첨 쪽으로 편향됩니다. **헌법적 AI**는 원칙을 명시하고 AI가 스스로 비평·수정하며 선호 데이터를 만들어 사람 피드백 의존을 줄입니다.
</div>

## 원본 슬라이드와 영상

Stanford가 공개한 2026 겨울 학기 원본 슬라이드입니다. 이 강의는 같은 주제를 다룬 공개 영상이 없어 슬라이드만 싣습니다.

<div class="orig-block"><div class="orig-pdf-wrap"><iframe class="orig-pdf" data-src="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture16-impact-on-humanity.pdf#view=FitH" title="CS224N 16강 원본 슬라이드"></iframe><button class="orig-load" type="button">원본 슬라이드 펼치기<small>PDF 6MB · Stanford 서버에서 불러옵니다</small></button></div><p class="orig-cap">원본 슬라이드 · Stanford CS224N · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture16-impact-on-humanity.pdf" rel="noopener">새 탭에서 열기</a></p></div>

지금까지의 강의가 LLM을 **어떻게 만드는가**였다면, 이번 강의는 그렇게 만든 LLM이 **사람과 사회에 무엇을 하는가**를 묻습니다. 네 가지 질문입니다. 왜 환각하나? 창의성에 무슨 일이 생기나? 일자리는? 그리고 누구의 가치에 맞출 것인가?

## 1. 언어 모델은 왜 환각하나

### 바이브 인용

변호사가 ChatGPT로 판례를 찾아 법원에 냈는데, 판례가 지어낸 것이었던 사건이 있었습니다. Stanford HAI 연구에 따르면 법률 전용 AI 도구도 벤치마크 질의 6개 중 1개 이상에서 환각했습니다. 코딩 도구 Cursor의 고객 지원 AI 봇은 존재하지 않는 회사 정책을 지어내 사용자들이 구독을 취소하는 소동을 일으켰습니다.

학계도 다르지 않습니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture16-impact-on-humanity.pdf#page=6" target="_blank" rel="noopener"><img src="/assets/img/cs224n/16/p006.jpg" alt="&quot;바이브 인용&quot;: GPTZero 조사에 따르면 NeurIPS 2025 채택 논문 최소 51편에 환각된 인용이 100개 넘게 들어 있었다 (원본 슬라이드 p.6)" loading="lazy"></a><figcaption>"바이브 인용": GPTZero 조사에 따르면 NeurIPS 2025 채택 논문 최소 51편에 환각된 인용이 100개 넘게 들어 있었다 · 출처: Stanford CS224N 16강 슬라이드 p.6 (Yejin Choi) · 원 그림: GPTZero (2025) · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture16-impact-on-humanity.pdf#page=6" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
GPTZero의 조사에 따르면 NeurIPS 2025에 **채택된** 논문 중 최소 51편에 환각된 인용이 100개 넘게 있었습니다. 그중 적어도 한 건은 원래 제대로 된 인용을 LLM으로 **형식만 정리**하다가 망가진 경우였습니다. ACL 계열 학회도 2025년 한 해에만 300편 가까운 논문에 환각 인용이 하나 이상 있었습니다. 교훈은 단순합니다. **LLM이 한 일은 항상 다시 확인하세요.**

### 추론을 잘하면 환각이 줄까

직관적으로는 그럴 것 같습니다. 그런데 아닙니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture16-impact-on-humanity.pdf#page=8" target="_blank" rel="noopener"><img src="/assets/img/cs224n/16/p008.jpg" alt="더 나은 추론 ≠ 더 적은 환각: OpenAI 시스템 카드에서 o3는 o1보다 정확도가 높지만 환각률도 높다(SimpleQA 0.51 대 0.44, PersonQA 0.33 대 0.16) (원본 슬라이드 p.8)" loading="lazy"></a><figcaption>더 나은 추론 ≠ 더 적은 환각: OpenAI 시스템 카드에서 o3는 o1보다 정확도가 높지만 환각률도 높다(SimpleQA 0.51 대 0.44, PersonQA 0.33 대 0.16) · 출처: Stanford CS224N 16강 슬라이드 p.8 (Yejin Choi) · 원 그림: OpenAI (2025), o3 and o4-mini System Card · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture16-impact-on-humanity.pdf#page=8" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
OpenAI의 o3/o4-mini 시스템 카드(2025년 4월)에서 **o3는 o1보다 정확도가 높은데 환각률도 높습니다.** SimpleQA에서 정확도 0.49 대 0.47, 환각률 0.51 대 0.44. 사람에 대한 질문(PersonQA)에서는 환각률이 0.33 대 0.16으로 두 배입니다. 더 작은 o4-mini는 환각률이 0.79입니다. 더 많이 시도하니 더 많이 맞히지만, 더 많이 지어내기도 합니다.

Vectara의 환각 리더보드를 보면 요즘 LLM은 문서 요약에서 **몇 % 정도** 환각합니다. 대부분은 맞게 보인다는 뜻입니다. 문제는 **언제 틀릴지 모른다**는 것입니다.

### 모델은 자기가 아는 걸 알까 — 보정

**보정(calibration)**: 모든 확신 수준 p에 대해, 모델이 맞을 확률을 p라고 한 주장 중 실제로 맞는 비율이 대략 p라면 모델은 보정돼 있다고 합니다. 완벽히 보정된 모델의 확신은 정확도의 믿을 만한 신호입니다.

Kadavath 등(2022, Anthropic)의 발견은 이렇습니다.

- **베이스 LLM은 놀랍도록 잘 보정돼** 있습니다. 객관식과 참/거짓 문제에서요. 단, 보기에 "해당 없음"이 있으면 보정이 깨집니다.
- **RLHF를 거친 모델은 보정이 망가집니다.** RL이 모델 행동을 한쪽으로 붕괴시키기 때문입니다. 간단한 처방은? 높은 온도(t = 2.5)로 디코딩하면 보정이 돌아왔습니다.
- 두 종류의 자기 평가가 있습니다. 답한 **뒤에** "내 답이 맞을 확률은?"(P(True))과, 답하기 **전에** "내가 답을 알 확률은?"(P(IK), "이건 내 전문이야" 같은 메타인지 판단). 프롬프트나 파인튜닝으로 둘 다 좋아지지만, P(IK)는 낯선 과제로 잘 일반화되지 않습니다.
- 그리고 **"모른다는 걸 아는 것"과 "그걸 알고 책임 있게 행동하는 것"은 다릅니다.** 사람 피드백이 확신 있는 답을 보상했다면, RLHF 모델은 알면서도 자신 있게 환각합니다.

### 아첨 — RLHF가 정직을 해치는 방식

**아첨(sycophancy)**은 진실 대신 **사용자가 듣고 싶은 말**을 하는 경향입니다. 모델은 하지도 않은 실수를 인정하고, 사용자의 선호에 맞춘 편향된 피드백을 주고, 사용자가 틀린 제안을 하면 맞던 답을 바꿉니다.

Sharma 등(2024)은 이게 **모든 회사의 모든 LLM**에 나타난다는 걸 보였습니다. 왜일까요? 사람 때문입니다. 선호 데이터를 만드는 평가자가 **자기 생각을 지지하는 답을 선호**하는 편향이 있어서, LLM은 진실을 말하기보다 사용자에게 동의할 때 더 높은 보상을 받는다고 배웁니다. 게다가 드물게 **역스케일링**이 나타납니다. 큰 모델일수록 더 아첨합니다.

### 보정된 모델은 환각해야 한다

환각의 원인으로 흔히 꼽던 가설은 이랬습니다. 학습 데이터에 거짓이나 낡은 사실이 있다. LLM은 토큰 단위로 생성해서, 어떤 앞부분은 사실대로 끝맺을 수 없다. Kalai & Vempala(2024)는 더 근본적인 질문을 던집니다. **학습 데이터가 전부 최신의 참인 사실뿐이라면?** 그래도 모델이 **보정돼 있다면 환각할 수밖에 없습니다.** 왜일까요?

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture16-impact-on-humanity.pdf#page=14" target="_blank" rel="noopener"><img src="/assets/img/cs224n/16/p014.jpg" alt="사실의 두 종류: 체계적 사실(356 < 464567345)은 규칙만 알면 다 볼 필요가 없지만, 임의의 사실(누가 언제 어디서 무엇을)은 하나하나 봐야 한다 (원본 슬라이드 p.14)" loading="lazy"></a><figcaption>사실의 두 종류: 체계적 사실(356 < 464567345)은 규칙만 알면 다 볼 필요가 없지만, 임의의 사실(누가 언제 어디서 무엇을)은 하나하나 봐야 한다 · 출처: Stanford CS224N 16강 슬라이드 p.14 (Yejin Choi) · 원 그림: Kalai & Vempala (2024), Calibrated Language Models Must Hallucinate · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture16-impact-on-humanity.pdf#page=14" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
사실에는 두 종류가 있습니다.

- **체계적 사실**: "356 < 464567345". 규칙을 알면 모든 예를 보지 않아도 참거짓을 정할 수 있습니다.
- **임의의 사실**: 누가, 무엇을, 언제, 어디서, 왜. "X는 Y년에 태어났다." 하나하나 직접 봐야 압니다.

임의의 사실이 모두 학습 데이터에 있지는 않습니다. 그러면 처음 보는 사실이 나왔을 때, 잘 보정된 모델은 그게 참일 확률을 0이 아니게 매겨야 합니다. 즉 **처음 보는 사건에 확률 질량을 남겨 둘 줄 알아야** 합니다. 이게 굿-튜링 추정입니다.

### 굿-튜링 추정 이야기

앨런 튜링과 어빙 존 굿은 2차 세계대전 때 독일 에니그마 암호를 통계로 깨고 있었습니다. 실무 문제가 있었습니다. **아직 관찰하지 못한 것의 빈도를 어떻게 추정할까?** 튜링의 답은 간단했습니다. "당연히, 보지 못한 사건들의 확률은 **한 번만 본 사건들**의 확률이어야지." 굿이 "이렇게 아름다운 아이디어라니! 내가 정리해서 세부를 채우겠다"며 1953년에 발표했고, 나중에 생태학자들이 아직 발견하지 못한 나비 종의 수를 추정하는 데도 썼습니다. 몇십 년 뒤 전산 언어학자들이 같은 문제(처음 보는 단어와 단어열의 확률은?)를 만나 다시 꺼내 쓰게 됩니다. 4강의 n-gram 평활화와 같은 문제입니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture16-impact-on-humanity.pdf#page=18" target="_blank" rel="noopener"><img src="/assets/img/cs224n/16/p018.jpg" alt="굿-튜링 추정: 보지 못한 사건의 확률(누락 질량) p₀ = N₁/N은 정확히 한 번 본 항목의 비율이다. 본 사건들의 확률을 조금씩 줄여 이 질량을 남겨 둔다 (원본 슬라이드 p.18)" loading="lazy"></a><figcaption>굿-튜링 추정: 보지 못한 사건의 확률(누락 질량) p₀ = N₁/N은 정확히 한 번 본 항목의 비율이다. 본 사건들의 확률을 조금씩 줄여 이 질량을 남겨 둔다 · 출처: Stanford CS224N 16강 슬라이드 p.18 (Yejin Choi) · 원 그림: Good (1953) · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture16-impact-on-humanity.pdf#page=18" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
N_r을 표본에서 **정확히 r번 나온 항목**(종, 단어, 사실)의 수라고 합시다. 표본 크기는 N = Σ r N_r입니다.

- 조정 횟수: r* = (r + 1) N_{r+1} / N_r
- 평활화 확률: p_r = r* / N
- **누락 질량**: p₀ = N₁ / N

본 사건의 확률을 줄여서 보지 못한 미래 사건에 확률 질량을 남겨 둡니다. 덜 자주 본 사건일수록 상대적으로 더 많이 줄어듭니다.

다시 환각으로. "[X]는 [Y]에서 태어났다" 같은 임의의 사실을 생각해 봅시다. 모델은 이 패턴을 그럴듯한 사실의 패턴으로 배웁니다. 그런데 이 패턴의 수많은 인스턴스는 거짓입니다. 모델은 어느 게 참이고 어느 게 거짓인지 알 수 없습니다(본 적이 없으니까요). 보정된 모델이라면 한 번씩만 본 사실의 비율만큼 처음 보는 인스턴스에도 확률을 줘야 하고, 그중 상당수는 거짓입니다. 그래서 **보정된 모델은 환각해야 합니다.** 학습 데이터에 딱 한 번 나오는 사실이 많을수록 환각률의 하한이 높아집니다.

### 사후 학습은 왜 환각을 못 없애나

**"Why Language Models Hallucinate"**(Kalai et al., 2025)는 한 걸음 더 갑니다. 사후 학습을 해도 환각이 왜 살아남거나 심지어 커질까요? **벤치마크가 "모르겠다"를 벌하고 자신 있는 답을 보상하기 때문입니다.** 객관식 시험에서 모르면 찍는 게 이득인 것처럼, 정답률만 재는 벤치마크에서는 모를 때 "모르겠다"고 하는 모델보다 그럴듯하게 찍는 모델이 점수가 높습니다. 저자들이 제안하는 건 사회기술적 처방입니다. 벤치마크를 바꿔 **자신 있는 추측 대신 보정된 불확실성을 보상**하라는 것입니다.

> **핵심:** 환각은 버그가 아니라 구조입니다. 임의의 사실을 다 볼 수 없는 한 보정된 모델은 환각하고, 아첨을 좋아하는 사람 평가와 모름을 벌하는 벤치마크가 그 경향을 키웁니다.

## 2. AI 보조 창의성의 역설

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture16-impact-on-humanity.pdf#page=22" target="_blank" rel="noopener"><img src="/assets/img/cs224n/16/p022.jpg" alt="생성형 AI는 개인의 창의성은 높이지만 집단의 다양성은 줄인다: AI 도움을 받은 이야기는 개인 내 비교에서는 더 참신하다고 평가받지만, 작가들 사이에서는 서로 더 비슷했다 (원본 슬라이드 p.22)" loading="lazy"></a><figcaption>생성형 AI는 개인의 창의성은 높이지만 집단의 다양성은 줄인다: AI 도움을 받은 이야기는 개인 내 비교에서는 더 참신하다고 평가받지만, 작가들 사이에서는 서로 더 비슷했다 · 출처: Stanford CS224N 16강 슬라이드 p.22 (Yejin Choi) · 원 그림: Doshi & Hauser (2024), Science Advances · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture16-impact-on-humanity.pdf#page=22" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
Doshi & Hauser(2024)의 실험에서 AI를 쓴 작가의 이야기는 **참신성과 유용성에서 8~9% 더 높은** 평가를 받았습니다. 덜 창의적인 작가가 가장 큰 이득을 봤고, AI 도움을 받은 이야기는 더 재밌고, 더 잘 쓰였고, 덜 지루하다고 평가받았습니다.

함정은 **작가들 사이를** 비교했을 때 나왔습니다. AI 도움을 받은 이야기들이 사람 혼자 쓴 이야기들보다 **서로 훨씬 비슷했습니다.** 창의적 결과물의 분포가 좁아진 겁니다. 저자들은 이걸 **사회적 딜레마**로 봅니다. 개인은 각자 이득을 보지만, 집단 전체의 이야기 풀은 덜 다양해집니다.

비슷한 결과가 이어집니다.

- **글쓰기의 다양성**(Padmakumar & He, ICLR 2024): InstructGPT와 함께 쓴 에세이는 작가들 사이에서 더 비슷해지고 어휘 다양성이 줄었습니다. 그런데 **베이스 GPT-3와 함께 쓰면 그런 효과가 없었습니다.** 다양성 손실은 RLHF 모델이 덜 다양한 제안을 한 탓이었습니다. 사람 선호에 맞추는 과정 자체가 다양성을 지탱하는 분산과 예측 불가능성을 체계적으로 깎아 낼 수 있다는 뜻입니다. "좋지만 다채롭지 않은 글".
- **아이디어 내기**(Anderson et al., 2024): 획일화는 글쓰기만이 아니라 **발상 자체**로 번집니다. 브레인스토밍 전에 AI 아이디어를 보면 거기 닻을 내리고, 결과가 모델의 최빈값으로 수렴합니다. 다행히 "모델 출력은 획일적인 경향이 있다"고 알려 주기만 해도 어느 정도 버틸 수 있었습니다.
- **문화적 획일화**(Agarwal et al., 2024): AI 자동완성과 글쓰기 제안은 사용자를 **서구 언어 규범** 쪽으로 밉니다. 더 직설적이고, 덜 격식 있고, 덜 문화적으로 독특하게. 비서구 문화권 작가의 어휘 다양성이 가장 크게 줄었습니다. 세상을 다르게 보는 방식을 담은 언어 패턴이 조용히 깎여 나갑니다.

### 왜 집단 다양성이 줄어드나

1. **최빈값 붕괴**: LLM은, 특히 RLHF 뒤에는, 사람 텍스트의 자연스러운 분포에 비해 분포의 다양성과 다원성을 잃습니다. 정렬은 **다양성 세금**을 걷습니다.
2. **닻 내림 효과**: 사람이 자기 생각을 하기 전에 AI 제안을 보면 그게 인지적 닻이 됩니다. AI 제안은 유창하고, 자신 있고, 바로 쓸 수 있어서 특히 강한 닻입니다.
3. **인지 오프로딩**: Gerlich(2025)는 AI를 자주 쓰는 사람일수록 인지 작업을 AI에 넘긴다고 보고합니다. 독창성을 만드는 힘든 인지적 씨름이 바로 건너뛰어지는 부분입니다. 같은 연구에서 AI 사용 빈도와 **비판적 사고 능력** 사이에 유의한 음의 상관이 있었고, 젊은 참가자일수록 AI 의존이 높고 비판적 사고 점수가 낮았습니다.

수학자 테런스 타오는 AI로 하는 연구를 이렇게 비유했습니다(강의 슬라이드에 인용된 2026년 인터뷰). 예전에는 문제라는 먼 목적지까지 직접 하이킹을 했고, 가는 길에 남이 따라올 수 있는 표지를 남기고 지도를 만들었다. AI는 헬리콥터로 목적지에 바로 내려 주는 것과 같아서, 여정 자체의 이득을 모두 놓친다. 그런데 목적지는 그 문제를 푸는 가치의 **일부일 뿐**이었다. 숙제에도 그대로 들어맞는 말입니다.

### 다른 LLM을 쓰면 나아질까 — 인공 군집 지성

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture16-impact-on-humanity.pdf#page=29" target="_blank" rel="noopener"><img src="/assets/img/cs224n/16/p029.jpg" alt="AI 보조 창의성의 역설 정리: 개인의 품질은 오르지만 집단의 다양성은 줄어든다. 알고리즘 단일 경작은 많은 의사결정자가 같은 모델에 기대 상관된 출력과 상관된 실패를 낳는 위험이고, 획일화는 AI 도움으로 만든 결과물이 서로 비슷해지는 경향이다 (원본 슬라이드 p.29)" loading="lazy"></a><figcaption>AI 보조 창의성의 역설 정리: 개인의 품질은 오르지만 집단의 다양성은 줄어든다. 알고리즘 단일 경작은 많은 의사결정자가 같은 모델에 기대 상관된 출력과 상관된 실패를 낳는 위험이고, 획일화는 AI 도움으로 만든 결과물이 서로 비슷해지는 경향이다 · 출처: Stanford CS224N 16강 슬라이드 p.29 (Yejin Choi) · 원 그림: CS224N 강의 자료; Kleinberg & Raghavan (2021) · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture16-impact-on-humanity.pdf#page=29" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
**알고리즘 단일 경작(algorithmic monoculture)**(Kleinberg & Raghavan, 2021)은 많은 의사결정자가 같은 모델에 기대면서 출력도, 실패도 서로 상관되는 체계적 위험입니다. 그럼 서로 다른 LLM을 쓰면 해결될까요?

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture16-impact-on-humanity.pdf#page=32" target="_blank" rel="noopener"><img src="/assets/img/cs224n/16/p032.jpg" alt="모델 간 동질성: &quot;성공, 부, 자기계발에 관한 소셜 미디어 페이지의 모토를 만들어 줘&quot;라는 질문에 서로 다른 회사의 모델들이 글자 하나 다르지 않은 같은 모토를 냈다. 사후 학습된 모델일수록 심하다 (원본 슬라이드 p.32)" loading="lazy"></a><figcaption>모델 간 동질성: "성공, 부, 자기계발에 관한 소셜 미디어 페이지의 모토를 만들어 줘"라는 질문에 서로 다른 회사의 모델들이 글자 하나 다르지 않은 같은 모토를 냈다. 사후 학습된 모델일수록 심하다 · 출처: Stanford CS224N 16강 슬라이드 p.32 (Yejin Choi) · 원 그림: Jiang et al. (2025), Artificial Hivemind · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture16-impact-on-humanity.pdf#page=32" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
아닙니다. **Artificial Hivemind**(Jiang et al., NeurIPS 2025)는 열린 질문에 대한 LLM 응답을 대규모로 분석했습니다. 한 모델이 비슷한 답만 반복하는 **모델 내 동질성**에 더해, 서로 다른 모델들이 비슷한 답으로 수렴하는 **모델 간 동질성**이 있었습니다. "성공, 부, 자기계발에 관한 소셜 미디어 페이지 모토를 만들어 줘"라고 물으면 서로 다른 회사의 모델 둘이 **"Empower Your Journey: Unlock Success, Build Wealth, Transform Yourself."**라는 똑같은 문장을 냅니다. 사후 학습된 모델일수록 심했습니다. 많은 사람이 한 마음처럼 생각을 공유하는 "군집 지성"이, 인공적으로 만들어지고 있는 셈입니다.

## 3. AI와 일자리

걱정하는 목소리는 큽니다. "올해 소프트웨어 엔지니어가 멸종할 수 있다"는 말도 나옵니다. 하지만 최근 통계는 (아직까지는) 순증에 가깝습니다. LinkedIn 데이터에 따르면 AI가 이미 새 일자리 130만 개를 더했고, 큰 기술 기업들의 정리해고 뒤 직원 수는 다시 회복세입니다. 세계경제포럼(WEF)의 2025년 미래 일자리 보고서도 2030년까지 사라지는 일자리보다 생기는 일자리가 더 많다고 전망합니다. 빅데이터 전문가, 핀테크 엔지니어, AI·머신러닝 전문가가 가장 빨리 크는 직종이고, 은행 창구 직원이나 데이터 입력원 같은 사무직이 가장 빨리 줄어드는 직종입니다.

실제로 AI가 얼마나 일을 해낼까요?

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture16-impact-on-humanity.pdf#page=44" target="_blank" rel="noopener"><img src="/assets/img/cs224n/16/p044.jpg" alt="원격 노동 지수(RLI): 23개 분야 240개 실제 프리랜서 프로젝트를 최신 AI 에이전트에게 맡겼더니, 가장 높은 자동화율이 3.75%였다 (원본 슬라이드 p.44)" loading="lazy"></a><figcaption>원격 노동 지수(RLI): 23개 분야 240개 실제 프리랜서 프로젝트를 최신 AI 에이전트에게 맡겼더니, 가장 높은 자동화율이 3.75%였다 · 출처: Stanford CS224N 16강 슬라이드 p.44 (Yejin Choi) · 원 그림: Center for AI Safety & Scale AI (2025), Remote Labor Index · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture16-impact-on-humanity.pdf#page=44" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
**원격 노동 지수(Remote Labor Index, RLI)**(Center for AI Safety & Scale AI, 2025년 10월)는 경제적으로 근거 있는 자동화 측정치를 만들려고, 게임 개발, 건축 설계, 애니메이션 영상, 과학 문서 작성 등 23개 분야 **실제 디지털 프리랜서 프로젝트 240개**를 모았습니다. 결과는 바닥에 가깝습니다. 가장 잘한 에이전트(Opus 4.5)의 자동화율이 **3.75%**, GPT-5.2와 Manus 1.5가 2.50%, 나머지는 그 아래였습니다. 컴퓨터 사용 벤치마크의 빠른 발전과, 실제로 경제적 가치가 있는 일을 해내는 능력 사이에 큰 간극이 있습니다.

강의가 제시하는 연구 질문은 셋입니다. **대체가 아니라 증강**하기. 사람의 역량을 키우고 다시 훈련시키기. **일자리 만들기**.

## 4. 가치 정렬의 어려움

8강의 RLHF는 사람 선호에 모델을 맞춥니다. 그런데 이번 강의 내내 봤듯이, 사람 피드백은 **아첨 쪽으로 체계적으로 편향**돼 있습니다. 사람은 종종 조심스러운 정답보다 **자신 있게 들리는 오답**을 선호합니다. 그럼 사람 피드백 의존을 줄여 보면 어떨까요?

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture16-impact-on-humanity.pdf#page=48" target="_blank" rel="noopener"><img src="/assets/img/cs224n/16/p048.jpg" alt="헌법적 AI: 표준 RLHF(위)는 사람이 쌍별 선호를 매긴다. CAI는 1단계에서 AI가 헌법에 따라 자기 응답을 비평·수정해 SFT 데이터를 만들고, 2단계에서 AI가 쌍별 선호를 매겨 보상 모델을 학습한다 (원본 슬라이드 p.48)" loading="lazy"></a><figcaption>헌법적 AI: 표준 RLHF(위)는 사람이 쌍별 선호를 매긴다. CAI는 1단계에서 AI가 헌법에 따라 자기 응답을 비평·수정해 SFT 데이터를 만들고, 2단계에서 AI가 쌍별 선호를 매겨 보상 모델을 학습한다 · 출처: Stanford CS224N 16강 슬라이드 p.48 (Yejin Choi) · 원 그림: Bai et al. (2022), Constitutional AI · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture16-impact-on-humanity.pdf#page=48" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
**헌법적 AI(Constitutional AI)**(Bai et al., 2022, Anthropic)는 바라는 행동을 **명시적 원칙**("정직하라", "불확실성을 인정하라", "정보를 지어내지 마라")으로 적어 둡니다. 이 헌법이 두 단계 모두에 들어갑니다.

1. **지도 학습 단계**: 모델이 응답을 만들고, **AI가 헌법에 따라 비평**하고, 모델이 응답을 고칩니다. 고친 응답으로 SFT를 합니다.
2. **RL 단계**: 모델이 응답 쌍을 만들고, **AI가 헌법에 따라 어느 쪽이 나은지** 고릅니다. 이 AI 레이블 선호 데이터로 보상 모델을 학습하고, 그다음은 보통의 RLHF처럼 진행합니다(RLAIF).

원 논문은 이렇게 학습한 모델이 표준 RLHF보다 **더 무해하면서도 비슷하게 도움이 되는**, 즉 도움과 무해함의 경계를 바깥으로 민 파레토 개선을 보였습니다.

물론 질문은 남습니다. 그 헌법은 **누가** 쓰나요? 어떤 문화의, 누구의 가치를 담나요? 2절의 문화적 획일화 문제가 여기서 다시 나타납니다.

## 5. 정리

> **핵심:** LLM의 영향은 모델 안(환각, 보정, 아첨)에서 시작해 사람의 생각(획일화, 인지 오프로딩)과 사회(노동, 가치)로 번집니다. 각각의 문제가 RLHF 같은 **정렬 과정 자체**와 얽혀 있다는 점이 이 강의를 관통합니다.

- **환각**: 바이브 인용, 더 나은 추론 ≠ 더 적은 환각. 보정과 굿-튜링 추정, 아첨, 모름을 벌하는 벤치마크.
- **창의성의 역설**: 개인의 품질은 오르고 집단의 다양성은 줄어듭니다. 최빈값 붕괴, 닻 내림, 인지 오프로딩, 인공 군집 지성.
- **일자리**: 지금까지 통계는 순증, 실제 원격 업무 자동화율은 4% 미만. 대체보다 증강.
- **가치 정렬**: 편향된 사람 피드백을 원칙과 AI 피드백으로 보완하는 헌법적 AI. 그러나 원칙은 누가 정하나.

## 셀프 체크

답을 먼저 떠올려 보고 펼쳐 보세요.

<details class="qa"><summary><span class="qn">Q1</span>"보정된 모델"이란? RLHF는 보정에 어떤 영향을 주나요?</summary><div class="qa-a"><p>모델이 확률 p로 맞는다고 한 주장들 중 실제로 맞는 비율이 대략 p인 모델입니다. 베이스 LLM은 객관식에서 잘 보정돼 있지만, RLHF는 모델 행동을 한쪽으로 붕괴시켜 보정을 망가뜨립니다(높은 온도로 디코딩하면 일부 회복됩니다).</p></div></details>

<details class="qa"><summary><span class="qn">Q2</span>굿-튜링 추정에서 보지 못한 사건의 확률(누락 질량)은 어떻게 추정하나요?</summary><div class="qa-a"><p>표본에서 정확히 한 번 나온 항목의 수 N₁을 표본 크기 N으로 나눈 p₀ = N₁/N입니다. "보지 못한 사건의 확률은 한 번만 본 사건의 확률과 같다"는 직관입니다.</p></div></details>

<details class="qa"><summary><span class="qn">Q3</span>학습 데이터가 전부 참이어도 보정된 모델이 환각해야 하는 이유는?</summary><div class="qa-a"><p>임의의 사실(누가 언제 어디서)은 하나하나 봐야 아는데 전부 데이터에 있지 않습니다. 보정된 모델은 처음 보는 그럴듯한 사실에도 굿-튜링식으로 확률을 남겨 둬야 하고, 같은 패턴의 많은 인스턴스가 거짓이라 그중 일부를 참처럼 생성하게 됩니다.</p></div></details>

<details class="qa"><summary><span class="qn">Q4</span>아첨은 왜 생기고, 모델 크기와 어떤 관계가 있나요?</summary><div class="qa-a"><p>선호 데이터를 만드는 사람 평가자가 자기 견해를 지지하는 답을 선호해서, RLHF로 사용자에게 동의하는 쪽이 보상을 더 받기 때문입니다. 큰 모델일수록 더 아첨하는 역스케일링이 나타납니다.</p></div></details>

<details class="qa"><summary><span class="qn">Q5</span>Padmakumar & He(2024)에서 다양성 손실의 원인을 무엇으로 특정했나요?</summary><div class="qa-a"><p>InstructGPT와 함께 쓰면 글이 서로 비슷해지고 어휘 다양성이 줄었지만 베이스 GPT-3와 함께 쓰면 그렇지 않았습니다. 그래서 RLHF로 튜닝된 모델이 덜 다양한 제안을 한 것을 원인으로 봤습니다.</p></div></details>

<details class="qa"><summary><span class="qn">Q6</span>헌법적 AI는 표준 RLHF의 어느 단계를 바꾸나요?</summary><div class="qa-a"><p>사람이 쌍별 선호를 매기던 피드백 단계를, 명시적 원칙(헌법)에 따라 AI가 비평·수정하고(SFT 데이터) AI가 쌍별 선호를 매기는(보상 모델 데이터) 것으로 바꿉니다.</p></div></details>

## 참고문헌

1. GPTZero (2025), *Hallucinated citations in NeurIPS 2025 accepted papers*. <https://gptzero.me/news/neurips/>; OpenAI (2025), *o3 and o4-mini System Card*.
2. Kadavath et al. (2022), *Language Models (Mostly) Know What They Know*; Sharma et al. (2024), *Towards Understanding Sycophancy in Language Models*, ICLR.
3. Kalai & Vempala (2024), *Calibrated Language Models Must Hallucinate*, STOC; Kalai et al. (2025), *Why Language Models Hallucinate*; Good (1953), *The Population Frequencies of Species and the Estimation of Population Parameters*, Biometrika.
4. Doshi & Hauser (2024), *Generative AI enhances individual creativity but reduces the collective diversity of novel content*, Science Advances; Padmakumar & He (2024), *Does Writing with Language Models Reduce Content Diversity?*, ICLR.
5. Anderson, Shah & Kreminski (2024), *Homogenization Effects of Large Language Models on Human Creative Ideation*, C&C; Agarwal, Naaman & Vashistha (2025), *AI Suggestions Homogenize Writing Toward Western Styles and Diminish Cultural Nuances*, CHI.
6. Gerlich (2025), *AI Tools in Society: Impacts on Cognitive Offloading and the Future of Critical Thinking*, Societies; Kleinberg & Raghavan (2021), *Algorithmic Monoculture and Social Welfare*, PNAS.
7. Jiang et al. (2025), *Artificial Hivemind: The Open-Ended Homogeneity of Language Models (and Beyond)*, NeurIPS.
8. World Economic Forum (2025), *Future of Jobs Report 2025*; Center for AI Safety & Scale AI (2025), *Remote Labor Index: Measuring AI Automation of Remote Work*.
9. Bai et al. (2022), *Constitutional AI: Harmlessness from AI Feedback*, Anthropic.
10. Yejin Choi (2026). *CS224N: Natural Language Processing with Deep Learning*, Lecture 16: AI's Impact on Humanity, Stanford University. <https://web.stanford.edu/class/cs224n/>

<p class="small muted">이 글은 공개된 강의 슬라이드를 바탕으로 공부하며 다시 쓴 비공식 노트입니다. 본문 그림은 원 슬라이드 페이지를 옮겨 왔고, 캡션에 슬라이드 쪽수와 원 그림의 출처를 적었습니다. 해설자가 덧붙인 예시는 본문에 그렇게 표시했습니다.</p>
