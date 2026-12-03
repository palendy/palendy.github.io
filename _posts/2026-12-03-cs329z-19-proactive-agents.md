---
title: "능동형 에이전트 — 시키기 전에 돕는다는 것"
subtitle: "CS 329Z 19강 · 늘 켜진 루프, 일반 사용자 모델(GUM), 다음 행동 예측, 끼어들 때와 평가, 프라이버시"
date: 2026-12-03 09:10:00 +0900
categories: [lectures, personal-agents]
tags: [Proactive Agents, Personal Agents, GUM, Next Action Prediction, Mixed-Initiative, Privacy]
summary: "사용자가 시키기 전에 먼저 돕는 능동형 에이전트를 지각, 모델, 예측, 행동의 네 단계로 따라갑니다. 1999년 Horvitz의 혼합 주도 원칙, 늘 켜진 에이전트의 구조, 화면을 보고 사용자에 대한 명제를 쌓는 GUM, 다음 행동 예측(LongNAP), 끼어들 시점을 정하는 기대 효용과 평가, 그리고 프라이버시 문제까지 다룹니다."
series: "Stanford CS 329Z 에이전트 엔지니어링"
lecture_no: 19
lecture_date: "2026-12-02 (수)"
part: "9부 · 코딩 에이전트와 능동형 에이전트"
deck: true
---

<aside class="source-box"><p class="source-h">이 글은</p><p>Stanford CS 329Z 19강을 공부하며 한국어로 정리한 비공식 노트입니다. 원본 슬라이드는 아래에 그대로 띄워 두었고, 이 글은 그 내용을 풀어 쓴 해설입니다. 본문 그림은 원본 슬라이드에서 그림 부분만 잘라 온 것으로, 캡션에 쪽수와 출처를 적었습니다.</p><table><tr><th>강의</th><td>Stanford <a href="https://cs329z.stanford.edu/" rel="noopener">CS 329Z: Engineering AI Agents</a> (2026 가을) · Diyi Yang, Michael Ryan, John Yang</td></tr><tr><th>회차</th><td>19강 · Proactive Agents · 2026-12-02 (수) · 11주차 · 강의 Diyi Yang</td></tr><tr><th>원본 슬라이드</th><td><a href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf" rel="noopener">PDF 열기</a></td></tr><tr><th>강의 영상</th><td>아직 공개되지 않음 (2026-12-03 확인)</td></tr></table></aside>

<div class="tldr" markdown="1">
TL;DR

- 지금까지의 에이전트는 **반응형**이었습니다. 시키면 합니다. 이 강의의 주제는 **능동형** 에이전트, 필요를 미리 읽고 묻기 전에 움직이는 에이전트입니다. 2026년에만 OpenClaw, Gemini Spark, Claude Duet 등 여덟 개가 나왔습니다.
- 아이디어 자체는 오래됐습니다. 1999년 Eric Horvitz의 **혼합 주도(mixed-initiative)** 원칙 12개가 오늘의 문제를 거의 다 짚었습니다.
- 능동형 에이전트는 네 단계로 움직입니다. **지각**(사용자를 늘 관찰), **모델**(선호, 지식, 목표, 습관 추론), **예측**(다음에 할 일과 필요), **행동**(도울지, 언제, 어떻게).
- **GUM**(General User Model)은 화면 스크린샷을 보고 "발표 슬라이드를 미루고 있음(0.6)" 같은 **확신도 붙은 명제**를 쌓습니다. 추론 정확도 76.2%, 그리고 확신도를 낮게 잡는 쪽으로 보정돼 있습니다.
- 끼어들지 말지는 **기대 효용**으로 정합니다. 유용할 확률 × 이득과, 쓸모없는 제안의 비용, 놓친 도움의 비용을 비교합니다. 강의의 결론은 "**타이밍이 가장 어렵다**"입니다.
- 맥락이 많을수록 도움은 좋아지고 **노출도 커집니다.** 그래서 기기 안에서 돌리는 로컬 모델, 맥락 무결성 검사, 공유 전 확인 같은 장치가 필요합니다.
</div>

## 원본 슬라이드와 영상

Stanford가 공개한 원본 슬라이드입니다. 영상은 아직 강의 사이트에 올라오지 않았습니다. 아래 글은 슬라이드 순서를 따라갑니다.

<div class="orig-block"><div class="orig-pdf-wrap"><iframe class="orig-pdf" data-src="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#view=FitH" title="CS 329Z 19강 원본 슬라이드"></iframe><button class="orig-load" type="button">원본 슬라이드 펼치기<small>PDF 5MB · Stanford 서버에서 불러옵니다</small></button></div><p class="orig-cap">원본 슬라이드 · Stanford CS 329Z · <a href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf" rel="noopener">새 탭에서 열기</a></p></div>

## 1. 왜 지금 능동형 에이전트인가

2026년 한 해 동안 나온 개인 에이전트를 강의가 줄 세웁니다. 1월 OpenClaw(오픈소스), 2월 Perplexity의 Computer, 5월 Google의 Gemini Spark, 6월 Apple의 Siri AI, 8월 xAI의 Grok Bot, 9월 Meta의 Muse와 OpenAI의 dots, 10월 Anthropic의 Claude Duet. 거의 매달 하나씩입니다.

왜 하필 지금일까요? 강의는 다섯 가지를 듭니다.

- 모델이 사용자의 **의도**를 더 잘 이해합니다.
- **긴 호흡의 작업**이 가능해졌습니다.
- 모델을 **백그라운드에서 돌리는 비용**이 싸졌습니다.
- 도구와 MCP(4강)로 에이전트가 **이메일, 캘린더, 파일**에 닿습니다.
- **메모리**(7강)가 세션을 넘어 맥락을 이어 줍니다.

이 다섯이 갖춰지자, 에이전트가 사용자 옆에 늘 앉아 있을 수 있게 됐습니다. 그러면 질문이 바뀝니다. "시키면 잘하나?"에서 "**시키기 전에** 잘하나?"로.

| | 반응형 에이전트 | 능동형 에이전트 |
|---|---|---|
| 시작 | 명시적인 지시를 기다림 | 필요를 미리 읽고, 묻기 전에 움직임 |
| 사용자의 몫 | 모든 걸 다 적어 줘야 함 | 말하지 않은 목표, 맥락, 선호를 에이전트가 채움 |
| 사용자에 대한 이해 | 제한적 | 계속 자라는 사용자 모델 |

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=7" target="_blank" rel="noopener"><img src="/assets/img/cs329z/19/p007.jpg" alt="반응형 vs 능동형: 같은 메일을 받았을 때, 반응형은 사용자가 시킨 뒤에 일정을 잡고 능동형은 먼저 &quot;일정 잡아 드릴까요?&quot;라고 묻는다 (원본 슬라이드 p.7)" loading="lazy"></a><figcaption>반응형 vs 능동형: 같은 메일을 받았을 때, 반응형은 사용자가 시킨 뒤에 일정을 잡고 능동형은 먼저 "일정 잡아 드릴까요?"라고 묻는다 · 출처: Stanford CS 329Z 19강 슬라이드 p.7 (Diyi Yang) · 원 그림: Lu et al. (2024), ProactiveBench · <a href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=7" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

그림이 차이를 잘 보여 줍니다. John에게서 "10월 9일 오후 3시에 스타벅스에서 만나자"는 메일이 옵니다. 반응형 에이전트는 사용자가 "일정 잡아 줄래?"라고 말해야 "네, 캘린더에 넣을게요"라고 합니다. 능동형 에이전트는 메일을 보고 먼저 "일정 잡아 드릴까요?"라고 묻습니다. 사용자는 "응, 잡아 줘"만 하면 됩니다.

이득은 셋입니다. **생산성이 오르고**, 사용자가 프롬프트를 쓰는 **부담이 줄고**, 사용자가 자는 동안에도 일하는 **비동기 작업**이 가능해집니다. ChatGPT Pulse가 마지막 예입니다. 밤사이 사용자 맥락을 보고 아침에 읽을거리를 준비해 둡니다.

<details class="deep">
<summary><span class="deep-tag">깊이 보기</span><span class="deep-t">동기 부분을 원본 슬라이드로</span><span class="deep-m">슬라이드 5장</span></summary>
<div class="deep-body">
<p>2026년의 개인 에이전트들, 반응형과 능동형의 비교, 그리고 능동형의 이득을 보여 준 실험을 봅니다.</p>
<div class="stepper">
<figure class="step"><a href="/assets/img/cs329z/19/slides/p004.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/19/slides/p004.jpg" alt="2026년의 개인·능동형 에이전트 (원본 슬라이드 p.4)" loading="lazy"></a><figcaption><b class="step-t">2026년의 개인·능동형 에이전트</b><span class="cap-row"><span class="lbl">그림에서</span>OpenClaw(오픈소스, 1월), Computer(Perplexity, 2월), Gemini Spark(Google, 5월), Siri AI(Apple, 6월), Grok Bot(xAI, 8월), Muse(Meta, 9월), dots(OpenAI, 9월), Claude Duet(Anthropic, 10월)과 각 제품의 아이콘.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>큰 회사는 거의 다 하나씩 냈습니다. 코딩 에이전트가 2024~2025년의 경쟁 무대였다면, 2026년의 무대는 개인 에이전트입니다.</span><span class="src">원본 슬라이드 p.4 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=4" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/19/slides/p005.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/19/slides/p005.jpg" alt="왜 지금인가 (원본 슬라이드 p.5)" loading="lazy"></a><figcaption><b class="step-t">왜 지금인가</b><span class="cap-row"><span class="lbl">그림에서</span>다섯 줄: 모델이 사용자 의도를 더 잘 이해함, 긴 호흡의 작업이 가능해짐, 백그라운드에서 모델을 돌리는 비용이 싸짐, 도구와 MCP로 이메일·캘린더·파일에 닿음, 메모리가 세션을 넘어 맥락을 이어 줌.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>이 수업에서 배운 것들이 한 줄씩 들어 있습니다. 2강(모델), 4강(도구와 MCP), 7강(메모리). 능동형 에이전트는 새 기술이 아니라 지금까지 배운 부품을 <b>늘 켜 두는</b> 조합입니다.</span><span class="src">원본 슬라이드 p.5 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=5" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/19/slides/p006.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/19/slides/p006.jpg" alt="반응형 vs 능동형 (원본 슬라이드 p.6)" loading="lazy"></a><figcaption><b class="step-t">반응형 vs 능동형</b><span class="cap-row"><span class="lbl">그림에서</span>반응형: 명시적 지시를 기다림, 사용자가 모든 걸 지정해야 함, 사용자에 대한 이해가 제한적. 능동형: 필요를 예상하고 묻기 전에 행동, 말하지 않은 목표·맥락·선호를 채움, 계속 진화하는 사용자 모델.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>핵심은 마지막 줄입니다. 능동형 에이전트의 능력은 <b>사용자를 얼마나 아느냐</b>에 달려 있습니다. 그래서 강의의 가장 긴 부분이 "사용자 모델"입니다.</span><span class="src">원본 슬라이드 p.6 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=6" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/19/slides/p007.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/19/slides/p007.jpg" alt="같은 메일, 다른 대응 (원본 슬라이드 p.7)" loading="lazy"></a><figcaption><b class="step-t">같은 메일, 다른 대응</b><span class="cap-row"><span class="lbl">그림에서</span>환경 관찰: John의 메일("10월 9일 오후 3시 스타벅스에서 협업 논의를 위해 만나고 싶습니다"). 왼쪽(반응형): 사용자가 "일정 잡아 줄래?" → "네, 캘린더를 업데이트할게요". 오른쪽(능동형): 에이전트가 먼저 "John과의 미팅 일정을 잡아 드릴까요?" → 사용자 "응, 잡아 줘!". 아래: "지시를 받고 과제를 푼다" vs "지시받기 전에 스스로 과제를 푼다".</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>사용자가 한 일을 세어 보세요. 왼쪽은 일정을 잡아야 한다는 걸 <b>사용자가 떠올리고</b> 말해야 합니다. 오른쪽은 "응" 한마디면 됩니다. 기억하고 떠올리는 부담이 에이전트로 옮겨 갔습니다.</span><span class="src">원본 슬라이드 p.7 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=7" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/19/slides/p008.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/19/slides/p008.jpg" alt="능동형의 이득 (원본 슬라이드 p.8)" loading="lazy"></a><figcaption><b class="step-t">능동형의 이득</b><span class="cap-row"><span class="lbl">그림에서</span>높은 생산성(Chen et al., 2025), 낮은 프롬프트 부담, 비동기 작업(ChatGPT Pulse). 과제 네 개에서 하위 과제 완료율 막대그래프: 기준(제안 없음), 지속 제안, 제안, 제안+미리보기 네 조건. 오른쪽: ChatGPT Pulse 화면("오늘은 여기까지. 내일은 독특한 여행 아이디어, 육아 팁 몇 개, 최신 SF 소설을 다뤄 볼까 해요.").</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>막대그래프에서 회색(제안 없음)이 대체로 가장 낮습니다. 다만 어떤 방식이 가장 좋은지는 과제마다 다릅니다. 같은 도움도 <b>어떻게</b> 내미느냐에 따라 효과가 달라진다는 뜻이고, 이건 6절의 주제가 됩니다.</span><span class="src">원본 슬라이드 p.8 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=8" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
</div>
<button class="deep-close" type="button">▴ 접기</button>
</div>
</details>

## 2. 50년 묵은 아이디어

새 유행처럼 보이지만 뿌리는 깊습니다. 강의는 1970년대부터 더듬어 올라갑니다.

- **1970년대, 사용자 모델.** Conant와 Ashby의 **좋은 조절자 정리**(Good Regulator theorem, 1970)는 "다른 시스템을 조절하는 시스템은 그 시스템의 모델을 품고 있어야 한다"고 말합니다. 사용자를 도우려면 사용자의 모델이 있어야 한다는 겁니다. Finin의 GUMS(1979)가 그 초기 시도입니다.
- **1980년대, GOMS와 KLM.** Card, Moran, Newell(1983)이 숙련자가 목표에 이르는 과정을 목표(Goal), 연산자(Operator), 방법(Method), 선택 규칙(Selection)으로 모델링했습니다. 키 입력 하나하나의 시간까지 셉니다.
- **1990년대, 인터페이스 에이전트.** Maes와 Kozierok(1993)의 에이전트는 사용자의 과거 행동에서 배우고, **확신도**에 따라 제안만 할지 직접 할지 정했습니다. 캘린더 앱에서 회의 초대를 받으면 사용자가 어떻게 할지 예측하고, 확신이 높으면 알아서 처리합니다.

그리고 1999년, Microsoft Research의 Eric Horvitz가 이 흐름을 정리합니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=12" target="_blank" rel="noopener"><img src="/assets/img/cs329z/19/p012.jpg" alt="혼합 주도 시스템(Horvitz, 1999): 행동할지 말지를 사용자 목표의 확률 p(G (원본 슬라이드 p.12)" loading="lazy"></a><figcaption>혼합 주도 시스템(Horvitz, 1999): 행동할지 말지를 사용자 목표의 확률 p(G · 출처: Stanford CS 329Z 19강 슬라이드 p.12 (Diyi Yang) · 원 그림: E)에 따라 정하는 기대 효용 그림 | Horvitz (1999) · <a href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=12" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

표의 네 칸이 출발점입니다. 에이전트가 행동하거나(A) 안 하거나, 사용자가 실제로 그 목표를 가졌거나(G) 아니거나. 네 경우 각각의 효용이 있습니다. 그런데 에이전트는 사용자의 목표를 확실히 모릅니다. 관찰한 증거 E로 추정한 확률 p(G|E)만 있습니다.

오른쪽 그래프는 그 확률을 가로축에 놓고, "행동했을 때"와 "안 했을 때"의 기대 효용을 두 직선으로 그립니다. 두 직선이 만나는 지점이 **문턱 확률 p\***입니다. 사용자가 그 목표를 가졌을 확률이 p\*보다 높으면 행동하고, 낮으면 가만히 있습니다. 6절의 GUMBO가 쓰는 공식이 바로 이 그림의 후손입니다.

Horvitz는 여기에 원칙 12개를 붙였습니다. 진짜 가치를 더하는 자동화, 사용자 목표의 불확실성 고려, **사용자의 주의와 타이밍**, 비용·이득·불확실성으로 최선의 행동 고르기, 핵심 불확실성은 대화로 풀기, 사용자가 직접 부르고 끝낼 수 있게, **잘못 짚었을 때의 비용 최소화**, 불확실한 만큼만 범위를 좁히기, 결과를 함께 다듬기, 사회적으로 적절한 행동, 최근 상호작용 기억, 관찰로 배우기. 27년 전 목록인데 오늘의 능동형 에이전트 논문들이 다루는 문제와 거의 겹칩니다.

<details class="deep">
<summary><span class="deep-tag">깊이 보기</span><span class="deep-t">역사를 원본 슬라이드로</span><span class="deep-m">슬라이드 5장</span></summary>
<div class="deep-body">
<p>1970년대 사용자 모델부터 Horvitz의 12원칙까지 봅니다.</p>
<div class="stepper">
<figure class="step"><a href="/assets/img/cs329z/19/slides/p009.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/19/slides/p009.jpg" alt="1970년대: 사용자 모델 (원본 슬라이드 p.9)" loading="lazy"></a><figcaption><b class="step-t">1970년대: 사용자 모델</b><span class="cap-row"><span class="lbl">그림에서</span>좋은 조절자 정리(Conant &amp; Ashby, 1970): "다른 시스템을 조절하는 시스템은 그 시스템의 모델을 품어야 한다." 아래 왼쪽은 조절자 R, 교란 D, 시스템 S, 결과 Z의 관계 그림. 오른쪽은 Finin의 GUMS(1979)에서 사용자 모델의 쓰임을 나무로 정리한 그림(사용자에게서 입력 받기, 도움과 조언 주기, 출력 정하기 등).</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>온도 조절기를 떠올려 보세요(해설용 비유). 방을 잘 데우려면 방이 얼마나 빨리 식는지 "알아야" 합니다. 사람을 잘 도우려면 그 사람이 무엇을 원하고 무엇을 모르는지 알아야 합니다. 50년 전에 이미 수학적으로 정리된 생각입니다.</span><span class="src">원본 슬라이드 p.9 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=9" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/19/slides/p010.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/19/slides/p010.jpg" alt="1980년대: GOMS와 KLM (원본 슬라이드 p.10)" loading="lazy"></a><figcaption><b class="step-t">1980년대: GOMS와 KLM</b><span class="cap-row"><span class="lbl">그림에서</span>선택(Selection) → 방법 A 또는 B → 연산자 A1, A2, A3… → 목표(Goal)로 내려가는 GOMS 구조도와, 「The Keystroke-Level Model for User Performance Time with Interactive Systems」(Card, Moran, Newell) 논문 첫 장.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>숙련자가 어떤 순서로 무엇을 누르는지 모델링하면, 작업 시간까지 예측할 수 있습니다. 4절의 "다음 행동 예측"이 이 생각을 신경망으로 다시 하는 셈입니다.</span><span class="src">원본 슬라이드 p.10 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=10" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/19/slides/p011.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/19/slides/p011.jpg" alt="1990년대: 인터페이스 에이전트 (원본 슬라이드 p.11)" loading="lazy"></a><figcaption><b class="step-t">1990년대: 인터페이스 에이전트</b><span class="cap-row"><span class="lbl">그림에서</span>캘린더 앱 화면 두 장. 알림 에이전트가 사용자가 캘린더에서 하는 모든 상호작용을 관찰하고 기억한다. 회의 초대에 사용자가 어떻게 반응할지 안다고 생각하면 제안을 하거나(오른쪽), 확신이 충분히 높으면 행동을 자동화한다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>오른쪽 위의 작은 얼굴 아이콘이 에이전트입니다. 확신도에 따라 표정이 바뀌었다고 합니다. "확신이 낮으면 묻고, 높으면 한다." 지금 능동형 에이전트의 기본 규칙이 이미 여기 있습니다.</span><span class="src">원본 슬라이드 p.11 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=11" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/19/slides/p012.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/19/slides/p012.jpg" alt="1999년: 혼합 주도 시스템 (원본 슬라이드 p.12)" loading="lazy"></a><figcaption><b class="step-t">1999년: 혼합 주도 시스템</b><span class="cap-row"><span class="lbl">그림에서</span>왼쪽 표: 행동/무행동 × 목표 있음/없음의 네 효용 u(A,G), u(A,¬G), u(¬A,G), u(¬A,¬G). 기호: A 에이전트가 행동함, G 사용자가 그 목표를 가짐, p = p(G</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>E) 증거 E가 주어졌을 때 목표가 실제일 확률. 오른쪽: 가로축 p(G|E), "Action" 직선과 "No Action" 직선이 교차하는 지점이 문턱 확률 p*. | 해설용 예시로 숫자를 넣어 봅시다. 제안이 맞으면 +10, 틀린 제안은 −5, 안 했는데 사실 필요했으면 −2, 안 했고 필요 없었으면 0이라고 하면, 행동의 기대 효용은 10p − 5(1−p), 무행동은 −2p. 둘이 같아지는 p는 5/17 ≈ 0.29. 확률이 29%만 넘어도 제안하는 게 이득입니다. 틀린 제안의 비용이 커지면 문턱이 올라갑니다.</span><span class="src">원본 슬라이드 p.12 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=12" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/19/slides/p013.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/19/slides/p013.jpg" alt="Horvitz의 12원칙 (원본 슬라이드 p.13)" loading="lazy"></a><figcaption><b class="step-t">Horvitz의 12원칙</b><span class="cap-row"><span class="lbl">그림에서</span>1 가치를 더하는 자동화, 2 사용자 목표의 불확실성, 3 사용자의 주의와 타이밍, 4 비용·이득·불확실성 → 이상적 행동, 5 핵심 불확실성을 푸는 대화, 6 직접 호출과 종료, 7 잘못 짚은 추측의 비용 최소화, 8 불확실성에 맞춘 범위, 9 함께 다듬기, 10 사회적으로 적절한 행동, 11 최근 상호작용 기억, 12 관찰로 배우기.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>색깔별로 묶어 읽으면 쉽습니다(해설용 해석). 위 줄은 "무엇을 알아야 하나"(목표, 불확실성, 주의), 둘째 줄은 "어떻게 정하나"(효용, 대화, 사용자 통제), 셋째 줄은 "틀렸을 때"(비용, 범위, 함께 다듬기), 넷째 줄은 "관계"(예의, 기억, 학습)입니다.</span><span class="src">원본 슬라이드 p.13 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=13" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
</div>
<button class="deep-close" type="button">▴ 접기</button>
</div>
</details>

## 3. 지각 — 늘 켜진 루프

강의는 능동형 에이전트를 네 단계로 나눕니다.

| 단계 | 하는 일 |
|---|---|
| **지각** (Perceive) | 사용자를 관찰합니다. 상호작용, 평소의 컴퓨터 사용 |
| **모델** (Model) | 숨은 구조를 추론합니다. 선호, 지식, 목표, 습관 |
| **예측** (Predict) | 사용자가 다음에 무엇을 하고 무엇이 필요할지 예상합니다 |
| **행동** (Act) | 도울지, 언제, 어떻게 도울지 정합니다 |

17강에서 본 에이전트 구성도를 떠올려 보세요. 능동형 에이전트는 거기에 세 칸이 더 붙습니다. 에이전트를 깨우는 **트리거**(이벤트나 일정), 지금 끼어들지 정하는 **끼어들기 관문**(interrupt gate), 그리고 받아들여진 제안과 거절된 제안으로 메모리를 갱신하는 **피드백**입니다.

실제로 어떻게 생겼을까요? 강의는 세 가지 설계를 비교합니다.

**OpenClaw**는 오픈소스입니다. 집에 둔 Mac mini에서 게이트웨이가 늘 돌면서 파일을 읽고 앱을 조작합니다. 사용자는 휴대폰의 텔레그램, 왓츠앱, 아이메시지로 말을 겁니다. 모델은 클라우드 API를 쓰고, 쓴 만큼 돈을 냅니다. 에이전트는 지시문(무슨 일을 하고 어디서 멈추나), 스킬(매번 따르는 절차), 플러그인과 MCP(여러 에이전트가 공유하는 도구), 자동화(시키지 않아도 일정에 따라 실행)로 구성됩니다.

**Anthropic의 늘 켜진 에이전트**는 루프 하나로 설명됩니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=19" target="_blank" rel="noopener"><img src="/assets/img/cs329z/19/p019.jpg" alt="늘 켜진 에이전트의 루프: 대부분 잠들어 있다가 이벤트(웹훅)가 오면 잠깐 깨어 세션을 시작하고, 에이전트 루프를 돌고, 결과를 써 두고 다시 잠든다 (원본 슬라이드 p.19)" loading="lazy"></a><figcaption>늘 켜진 에이전트의 루프: 대부분 잠들어 있다가 이벤트(웹훅)가 오면 잠깐 깨어 세션을 시작하고, 에이전트 루프를 돌고, 결과를 써 두고 다시 잠든다 · 출처: Stanford CS 329Z 19강 슬라이드 p.19 (Diyi Yang) · 원 그림: Anthropic (2026), Building always-on agents · <a href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=19" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

에이전트는 거의 항상 **잠들어 있습니다.** 토큰을 쓰지 않습니다. 웹훅이 도착하면 잠깐 깹니다. 이벤트가 오고, 세션이 시작되고, 에이전트 루프가 돌고, 결과를 써 두고, 다시 잠듭니다. 실행과 실행 사이에 이어지는 건 **저장된 상태**뿐입니다. 구성 요소는 이벤트 수신함, 타이머, 메모리, 권한, 발신함. 한 번의 실행은 짧지만 순환은 멈추지 않습니다.

세 번째가 **GUM**(General User Model)입니다. 메시지나 이벤트 대신 **사용자가 화면에서 하는 일** 자체에 깨어납니다.

| | OpenClaw | Anthropic | GUM |
|---|---|---|---|
| 무엇에 깨어나나 | 메시지, 예약된 자동화 | 이벤트와 타이머 | 사용자가 화면에서 하는 일 |
| 어디에 기억하나 | 마크다운 파일 | 메모리 파일 | 사용자에 대한 명제와 확신도 |
| 무엇으로 행동하나 | 스킬, MCP 서버 | 권한 안의 도구 | 제안 |

<details class="deep">
<summary><span class="deep-tag">깊이 보기</span><span class="deep-t">늘 켜진 에이전트의 구조를 원본 슬라이드로</span><span class="deep-m">슬라이드 7장</span></summary>
<div class="deep-body">
<p>네 단계, 구성 요소, OpenClaw와 Anthropic의 설계, 세 설계의 비교를 봅니다.</p>
<div class="stepper">
<figure class="step"><a href="/assets/img/cs329z/19/slides/p015.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/19/slides/p015.jpg" alt="네 단계 (원본 슬라이드 p.15)" loading="lazy"></a><figcaption><b class="step-t">네 단계</b><span class="cap-row"><span class="lbl">그림에서</span>지각(사용자 관찰: 상호작용, 평소의 컴퓨터 사용), 모델(숨은 구조 추론: 선호, 지식, 목표, 습관), 예측(다음에 할 일과 필요 예상), 행동(도울지, 언제, 어떻게).</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>이 강의 전체의 목차입니다. 3절이 지각, 4절이 모델, 5절이 예측, 6절이 행동입니다.</span><span class="src">원본 슬라이드 p.15 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=15" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/19/slides/p016.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/19/slides/p016.jpg" alt="구성 요소 (원본 슬라이드 p.16)" loading="lazy"></a><figcaption><b class="step-t">구성 요소</b><span class="cap-row"><span class="lbl">그림에서</span>트리거(이벤트나 일정이 에이전트를 깨움), 환경(화면, 앱, 캘린더 등을 계속 관찰), 메모리(세션을 넘는 사용자 모델: 선호, 목표, 습관), 계획과 추론(다음 제안을 예측하고 도움을 준비), LLM 코어, 도구(사용자 앱에서의 검색, 코딩, 컴퓨터 사용), 에이전트 행동(제안, 알림, 일일 브리핑처럼 대개 스스로 시작), 끼어들기 관문(말을 걸지, 언제), 피드백(받아들인 제안과 거절한 제안이 메모리를 갱신). 주황색으로 강조한 줄은 트리거, 끼어들기 관문, 피드백.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>주황색 세 줄이 반응형 에이전트에는 없던 부분입니다. 반응형은 사용자의 말이 곧 트리거이고, 끼어들 일이 없고, 피드백도 그때그때 대화로 받습니다. 능동형은 이 셋을 직접 설계해야 합니다.</span><span class="src">원본 슬라이드 p.16 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=16" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/19/slides/p017.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/19/slides/p017.jpg" alt="OpenClaw: Mac mini와 클라우드 API (원본 슬라이드 p.17)" loading="lazy"></a><figcaption><b class="step-t">OpenClaw: Mac mini와 클라우드 API</b><span class="cap-row"><span class="lbl">그림에서</span>휴대폰(텔레그램, 왓츠앱, 아이메시지 채팅 앱) ↔ 메시지와 답장 ↔ 집의 Mac mini(OpenClaw 게이트웨이: 늘 켜져 있고 파일을 읽고 앱을 조작) ↔ 채팅 요청과 토큰 스트림 ↔ 클라우드 모델 API(모델 실행, 쓴 만큼 과금).</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>몸은 집에, 머리는 클라우드에 있는 구조입니다. 늘 켜져 있어야 하는 부분(파일 접근, 앱 조작)은 싸게 집 컴퓨터에 두고, 비싼 추론만 빌려 씁니다.</span><span class="src">원본 슬라이드 p.17 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=17" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/19/slides/p018.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/19/slides/p018.jpg" alt="OpenClaw: 에이전트와 템플릿 (원본 슬라이드 p.18)" loading="lazy"></a><figcaption><b class="step-t">OpenClaw: 에이전트와 템플릿</b><span class="cap-row"><span class="lbl">그림에서</span>네 칸: 지시문(무슨 일이고 어디서 멈추나), 스킬(매번 따르는 절차), 플러그인과 MCP(여러 에이전트가 공유하는 도구와 서비스), 자동화(시키지 않아도 실행, 예: 예약). 오른쪽: 필요할 때만 GPU를 깨우는 구조도(사용자 기기 → 늘 켜진 CPU VM의 게이트웨이와 깨우기 프록시 → 필요할 때 켜는 GPU의 vLLM 서버, 쉬면 GPU를 끔).</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>왼쪽 네 칸은 5강 프레임워크 강의에서 본 개념들이 그대로입니다. 오른쪽 그림의 요점은 비용입니다. GPU는 비싸니 늘 켜 두지 않고, 요청이 올 때만 깨웁니다.</span><span class="src">원본 슬라이드 p.18 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=18" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/19/slides/p019.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/19/slides/p019.jpg" alt="Anthropic의 늘 켜진 에이전트 (원본 슬라이드 p.19)" loading="lazy"></a><figcaption><b class="step-t">Anthropic의 늘 켜진 에이전트</b><span class="cap-row"><span class="lbl">그림에서</span>"루프: 이벤트 수신함, 타이머, 메모리, 권한, 발신함." 시간축 위에 "잠듦(토큰 안 씀)" 구간이 이어지다가, 웹훅이 도착하면 짧은 실행 구간: ① 이벤트 도착 ② 세션 시작 ③ 에이전트 루프 실행 ④ 결과 기록. 아래에 실행 사이를 잇는 "저장된 상태".</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>늘 켜져 있다고 해서 늘 생각하는 게 아닙니다. 대부분은 잠들어 있고, 일이 생길 때만 깹니다. 그래서 비용이 감당할 만해집니다. 상태는 모델 머릿속이 아니라 파일에 저장되니, 실행이 끊겨도 이어서 할 수 있습니다.</span><span class="src">원본 슬라이드 p.19 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=19" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/19/slides/p020.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/19/slides/p020.jpg" alt="구성 요소의 조립 (원본 슬라이드 p.20)" loading="lazy"></a><figcaption><b class="step-t">구성 요소의 조립</b><span class="cap-row"><span class="lbl">그림에서</span>"늘 켜져 있음: 실행 하나하나는 짧지만 순환은 멈추지 않는다." 실행을 시작하는 것(타이머, 이벤트 수신함) → 실행(세션 안에서, 메모리를 읽고 쓰며, 도구 호출마다 권한 확인) → 실행을 떠나는 것(발신함) → 사용자. 실행이 다음 타이머를 걸 수도 있다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>발신함이 따로 있는 게 중요합니다. 에이전트가 할 말이 생겨도 바로 사용자에게 들이밀지 않고 발신함에 넣습니다. "말할지 말지"를 정하는 관문이 그 사이에 들어갈 자리입니다.</span><span class="src">원본 슬라이드 p.20 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=20" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/19/slides/p022.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/19/slides/p022.jpg" alt="세 설계 비교 (원본 슬라이드 p.22)" loading="lazy"></a><figcaption><b class="step-t">세 설계 비교</b><span class="cap-row"><span class="lbl">그림에서</span>표: OpenClaw는 메시지와 예약 자동화에 깨어나고, 마크다운 파일에 기억하고, 스킬과 MCP 서버로 행동. Anthropic은 이벤트와 타이머, 메모리 파일, 권한 안의 도구. GUM은 화면 위 사용자 행동, 확신도 붙은 사용자 명제, 제안.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>오른쪽 열로 갈수록 "능동"의 정도가 커집니다. OpenClaw는 대체로 사용자가 말을 걸면 일합니다. GUM은 사용자가 아무 말도 안 해도 화면을 보고 먼저 제안합니다.</span><span class="src">원본 슬라이드 p.22 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=22" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
</div>
<button class="deep-close" type="button">▴ 접기</button>
</div>
</details>

GUM이 사용자를 어떻게 "아는지"가 다음 이야기입니다.

## 4. 모델 — 사용자를 배우기

강의자 Diyi Yang 본인의 이야기로 시작합니다. 스탠퍼드 NLP 세미나 발표가 다가오는데 슬라이드를 미루고 있었습니다. 하루 전 누군가 메시지를 보냅니다. "@diyi, 발표 슬라이드 어디 있어요?"

GUM은 이걸 화면에서 봤습니다. 그리고 이렇게 제안합니다. "학생 Omar에게 보낼 메시지를 써 뒀어요. 보내시면 Omar가 발표 슬라이드를 마무리해 줄 거예요."

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=24" target="_blank" rel="noopener"><img src="/assets/img/cs329z/19/p024.jpg" alt="GUM의 흐름: 화면 관찰 → 확신도가 붙은 명제들 → 명제를 엮은 제안 (원본 슬라이드 p.24)" loading="lazy"></a><figcaption>GUM의 흐름: 화면 관찰 → 확신도가 붙은 명제들 → 명제를 엮은 제안 · 출처: Stanford CS 329Z 19강 슬라이드 p.24 (Diyi Yang) · 원 그림: Shaikh et al. (2025), Creating General User Models from Computer Use · 슬라이드 제공 Omar Shaikh · <a href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=24" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

어떻게 이런 제안이 나왔을까요? GUM은 세 층으로 움직입니다.

- **관찰:** 정리되지 않은 멀티모달 상호작용의 스냅샷. 즉 화면 스크린샷입니다.
- **명제:** 관찰에서 추론한, 확신도가 붙은 문장들. "발표 슬라이드를 미루고 있음(0.6)", "스탠퍼드 교수임(1.0)", "Bichael Mernstein과 GUM 연구를 함(1.0)", "일반 사용자 모델에 들떠 있음(0.8)".
- **제안:** 명제들을 엮어 만든 능동적 추천. 그리고 GUM 위에 얹은 도우미 **GUMBO**가 "학생 전체를 검색"해서 이 일을 맡길 사람으로 Omar를 고릅니다. "아끼는 학생은 Omar Shaikh임(0.8)"이라는 명제가 있었으니까요.

(Bichael Mernstein은 공동 연구자 Michael Bernstein의 이름을 일부러 비튼 슬라이드 속 농담입니다.)

GUM의 각 단계는 LLM이 맡습니다.

1. **관찰과 감사:** 스크린샷을 자세히 받아 적습니다. 이때 **맥락 무결성**(contextual integrity, 정보가 원래 맥락의 규범에 맞게 흐르는지 보는 프라이버시 이론) 기준으로 프라이버시를 점검합니다. 은행 잔고 화면(−$23,456) 같은 건 걸러 냅니다.
2. **제안:** 새 명제를 제안합니다.
3. **검색:** 비슷한 기존 명제를 불러옵니다.
4. **수정:** 건너뛰거나, 합치거나, 갱신합니다. 예를 들어 "AACL에서 발표하는 데 들떠 있음"과 "AACL 2025 참석에 들떠 있음"은 중복이니 합칩니다. "재미있는 슬라이드 만들기를 좋아함"의 확신도는 0.5에서 0.7로 올립니다.

7강의 메모리 유지 관리(추가, 갱신, 삭제, 합치기)와 같은 구조입니다. 다른 점은 기억의 단위가 대화 내용이 아니라 **사용자에 대한 믿음**이라는 것, 그리고 그 믿음마다 확신도가 붙어 있다는 것입니다.

얼마나 정확할까요? 참가자 18명의 이메일 3,600통으로 평가했더니 추론의 **76.2%**가 정확했습니다. 더 흥미로운 건 보정입니다. 확신도와 실제 정확도를 그려 보면 곡선이 대각선보다 **위쪽**, 즉 실제보다 자신 없어 하는 쪽에 머뭅니다. 틀린 확신보다는 낫습니다.

실제 사용자 평가에서는 모두가 많은 맥락을 쓴 제안에 들떴습니다. 1~7점 척도에서 **10%**가 완벽(7점), **46%**가 유용(5점 이상)이었습니다. 한 참가자의 말이 인상적입니다. "우리 예산이 얼마인지, 어디로 이사 가는지, 내가 이 이사를 걱정한다는 걸 알았어요. 입주일부터 거꾸로 일정을 짜고 이삿짐 업체까지 찾아 줬어요. 그리고 제 대화의 절반은 영어도 아니었어요." 동시에 "대담하고 독선적인" 추론도 있었습니다. "P1은 연구 프로젝트의 버그를 고치느라 고생 중", "P3는 다른 사람보다 지도 교수와의 소통을 우선함" 같은 것들이요.

<details class="deep">
<summary><span class="deep-tag">깊이 보기</span><span class="deep-t">GUM과 GUMBO를 원본 슬라이드로</span><span class="deep-m">슬라이드 7장</span></summary>
<div class="deep-body">
<p>데모 화면, 단계별 구조, 끼어들 조건, 정확도와 사용자 평가를 봅니다.</p>
<div class="stepper">
<figure class="step"><a href="/assets/img/cs329z/19/slides/p023.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/19/slides/p023.jpg" alt="화면을 본다 (원본 슬라이드 p.23)" loading="lazy"></a><figcaption><b class="step-t">화면을 본다</b><span class="cap-row"><span class="lbl">그림에서</span>요리 사이트(Taste of Home)의 초콜릿 아이스크림 레시피 페이지 화면.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>GUM이 관찰하는 건 이런 평범한 화면입니다. 사용자가 무엇을 보고, 무엇을 누르는지. 이 화면 하나에서 "아이스크림 만들기에 관심 있음" 같은 명제가 나올 수 있습니다.</span><span class="src">원본 슬라이드 p.23 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=23" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/19/slides/p024.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/19/slides/p024.jpg" alt="관찰 → 명제 → 제안 (원본 슬라이드 p.24)" loading="lazy"></a><figcaption><b class="step-t">관찰 → 명제 → 제안</b><span class="cap-row"><span class="lbl">그림에서</span>위: "@diyi, 발표 슬라이드 어디 있어요?"(1일 전) 메시지, GUM 논문 화면, 스탠퍼드 NLP 세미나 화면. 가운데: 확신도 붙은 명제들(224N 강의에 긴장함 0.4, 새벽 5시에 Orange Theory 가려고 일어남 0.9, 사용자 모델에 들떠 있음 0.8, 발표 슬라이드를 미룸 0.6, 스탠퍼드 교수 1.0, GUM 연구 1.0 등). 아래: "학생 전체를 검색 중… Omar에게 보낼 메시지를 써 뒀어요."</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>명제 하나하나는 사소합니다. 그런데 "슬라이드를 미룸", "발표가 다가옴", "Omar가 아끼는 학생", "Omar가 이 연구를 함"을 엮으면 구체적인 행동이 나옵니다. 사용자 모델의 힘은 명제들의 <b>조합</b>에서 나옵니다.</span><span class="src">원본 슬라이드 p.24 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=24" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/19/slides/p025.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/19/slides/p025.jpg" alt="단계마다 LLM (원본 슬라이드 p.25)" loading="lazy"></a><figcaption><b class="step-t">단계마다 LLM</b><span class="cap-row"><span class="lbl">그림에서</span>관찰과 감사: 스크린샷을 자세히 받아 적고 맥락 무결성으로 프라이버시 평가(은행 잔고 −$23,456 화면은 X로 걸러짐). 제안: 새 명제 제안("발표 슬라이드를 미룸 0.7"). 검색: 비슷한 명제 불러오기(재미있는 슬라이드 좋아함 0.5, GUM 연구 0.8, AACL 발표에 들뜸 0.7). 수정: 건너뛰기, 합치기, 갱신(재미있는 슬라이드 0.5→0.7 확신도 갱신, GUM 연구 0.8→0.4 갱신, AACL 관련 두 명제 중복 병합 0.8).</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>7강에서 본 Mem0 같은 메모리 관리와 거의 같은 파이프라인입니다. 새 정보가 오면 비슷한 기억을 찾아서, 새로 넣을지 고칠지 합칠지 정합니다. 맨 앞에 프라이버시 감사가 붙은 게 다릅니다. 화면에는 저장하면 안 되는 것도 많이 지나가니까요.</span><span class="src">원본 슬라이드 p.25 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=25" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/19/slides/p026.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/19/slides/p026.jpg" alt="GUMBO (원본 슬라이드 p.26)" loading="lazy"></a><figcaption><b class="step-t">GUMBO</b><span class="cap-row"><span class="lbl">그림에서</span>왼쪽 GUM: 발표 슬라이드를 미룸 0.6, 아끼는 학생은 Omar Shaikh 0.8, Bichael Mernstein과 GUM 연구 1.0. 오른쪽 GUMBO: "학생 전체 검색 중 / Omar에게 메시지를 써 뒀어요. 보내시면 Omar가 발표 슬라이드를 마무리해 줄 거예요." 아래 인용: Shaikh et al., UIST 2025 최우수 논문 후보(Honorable Mention).</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>GUMBO는 실제로 메시지를 <b>보내지 않습니다.</b> 써 두고 사용자가 보내게 합니다. 17강의 "확인 후 공유"와 Horvitz의 "사용자가 직접 끝낼 수 있게" 원칙이 설계에 들어가 있습니다.</span><span class="src">원본 슬라이드 p.26 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=26" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/19/slides/p027.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/19/slides/p027.jpg" alt="언제 제안하나 (원본 슬라이드 p.27)" loading="lazy"></a><figcaption><b class="step-t">언제 제안하나</b><span class="cap-row"><span class="lbl">그림에서</span>트리거 조건: E[U_끼어들기] &gt; E[U_안 끼어들기]. E[U_끼어들기] = P(τ)·B + (1−P(τ))·(−C_FP). E[U_안 끼어들기] = P(τ)·(−C_FN) + (1−P(τ))·0. P(τ): 제안이 유용할 확신도, B: 유용한 제안을 완수했을 때의 이득, C_FP: 쓸모없는 제안의 비용(거짓 양성), C_FN: 놓친 도움의 비용(거짓 음성). 오른쪽 위에 MS 오피스의 클리피(Clippy) 그림.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>2절의 Horvitz 그림을 식으로 쓴 것입니다. 해설용 예시: B=10, C_FP=3, C_FN=2라면 끼어들기는 10P − 3(1−P), 안 끼어들기는 −2P. 정리하면 P &gt; 3/15 = 0.2일 때 끼어듭니다. 클리피가 미움받은 이유가 이 식에 있습니다. C_FP(쓸데없이 끼어드는 짜증)를 너무 작게 잡았던 겁니다.</span><span class="src">원본 슬라이드 p.27 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=27" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/19/slides/p028.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/19/slides/p028.jpg" alt="정확하고 보정돼 있다 (원본 슬라이드 p.28)" loading="lazy"></a><figcaption><b class="step-t">정확하고 보정돼 있다</b><span class="cap-row"><span class="lbl">그림에서</span>참가자 18명의 이메일 3,600통으로 평가. 추론 정확도 76.2%. 보정 곡선(가로축 확신도, 세로축 정확도)이 대각선(완벽한 보정)보다 위, "자신감 부족" 영역에 머문다.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>확신도가 의미 있으려면 보정이 맞아야 합니다. "0.6"이라고 한 명제가 실제로 60% 정도 맞아야, 위 공식의 P(τ)로 쓸 수 있으니까요. GUM은 실제보다 약간 겸손하게 말하는 쪽입니다. 끼어들기 판단에는 이 편이 안전합니다.</span><span class="src">원본 슬라이드 p.28 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=28" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/19/slides/p029.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/19/slides/p029.jpg" alt="사용자 평가 (원본 슬라이드 p.29)" loading="lazy"></a><figcaption><b class="step-t">사용자 평가</b><span class="cap-row"><span class="lbl">그림에서</span>"모두가 많은 맥락을 쓴 제안에 들떴다. 1~7점 척도: 10% 완벽(7), 46% 유용(5 이상)." 빨간 상자 "대담하고 독선적": "P1은 연구 프로젝트의 버그를 고치느라 고생 중", "P3는 다른 사람보다 지도 교수와의 소통을 우선함". 파란 상자 인용: 예산, 이사, 걱정을 알고 입주일부터 거꾸로 일정을 짜고 이삿짐 업체를 찾아 줬으며, 대화의 절반이 영어가 아니었다는 소감.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>두 상자가 능동형 에이전트의 양면입니다. 나를 잘 알아서 감동적인 도움을 주는 것과, 나에 대해 단정 짓는 것은 같은 능력에서 나옵니다. 절반 가까이 유용했다는 건 반대로 절반은 아니었다는 뜻이기도 합니다.</span><span class="src">원본 슬라이드 p.29 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=29" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
</div>
<button class="deep-close" type="button">▴ 접기</button>
</div>
</details>

## 5. 예측 — 다음 행동

사용자를 아는 것과 사용자가 **다음에 무엇을 할지** 아는 것은 다릅니다. 강의는 이 문제를 **다음 행동 예측**(NAP, Next Action Prediction)으로 정식화합니다.

언어 모델이 다음 **토큰**을 예측하듯, 사용자의 다음 **행동**을 예측하자는 겁니다. 사용자의 컴퓨터 사용을 이벤트의 열로 봅니다. "7시 00분 알람을 끔(스크린샷 1)", "7시 01분 알람을 끔(스크린샷 2)", "7시 02분 알람을 끔(스크린샷 3)". 그러면 다음은? "알람을 끔", "알람을 해제함", "휴대폰을 엶". 과거 k개 이벤트를 보고 미래 h개 이벤트를 내놓는 비전-언어 모델(VLM) 정책을 학습합니다.

학습 데이터가 문제입니다. 사람의 화면 사용을 누가 일일이 라벨링할까요? **NAPsack**은 이걸 자동화합니다. 화면 녹화와 키보드, 마우스 입력을 모으고(Collect), 중복을 압축하고(Compress), VLM이 "Figma에서 프레임 안에 파란 사각형을 드래그함" 같은 설명을 붙입니다(Annotate). 그렇게 **화면 사용 1,800시간, 스크린샷 190만 장, 라벨 붙은 행동 36만 개**를 모았습니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=35" target="_blank" rel="noopener"><img src="/assets/img/cs329z/19/p035.jpg" alt="LongNAP: 긴 과거 맥락에서 관련 기억을 꺼내 추론하고, 미래 행동 후보에 점수를 매긴다 (원본 슬라이드 p.35)" loading="lazy"></a><figcaption>LongNAP: 긴 과거 맥락에서 관련 기억을 꺼내 추론하고, 미래 행동 후보에 점수를 매긴다 · 출처: Stanford CS 329Z 19강 슬라이드 p.35 (Diyi Yang) · 원 그림: Shaikh et al. (2026), Learning Next Action Predictors from Human-Computer Interaction · <a href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=35" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

모델은 **LongNAP**입니다. 과거 맥락에서 "아침저녁으로 메일을 다 확인함", "리뷰를 협업자들과 공유함" 같은 패턴을 찾아내고, 그걸 근거로 "협업자들에게 메시지를 보내 일을 나누고 어떤 어블레이션이 돌았는지 확인할 것"이라고 추론한 뒤 미래 행동을 예측합니다. 후보 1 "WandB를 보고 협업자에게 메시지"는 보상 0.81, 후보 2 "WandB를 보고 컴퓨터를 끔"은 0.34, "YouTube에서 아이스크림 영상을 누름"은 0.00.

흥미로운 건 학습 방식입니다. 추론을 두 번 합니다. 먼저 **무엇을 꺼내 올지** 추론하고(검색용 추론), 꺼내 온 기억으로 **무엇을 할지** 추론합니다(예측용 추론). 그리고 보상은 그냥 **지켜보고 기다리면** 생깁니다. 사용자가 실제로 다음에 한 행동과 예측을 비교하면 되니까요. 사람이 정답을 달아 줄 필요가 없는 강화학습입니다.

결과는 기준선보다 **39.4%** 높았습니다(판정 점수 0.37, 미세조정 SFT 0.21, 퓨샷·제로샷 0.18~0.27). 그런데 강의가 강조한 건 다른 숫자입니다. **어떤 사용자는 다른 사용자보다 예측하기 쉽다.** 사용자별 학습 곡선을 그려 보면 편차가 큽니다. 습관이 뚜렷한 사람일수록 잘 맞힙니다. LongNAP은 예측할 때 과거 맥락의 상당 부분을 거슬러 올라가 꺼내 오는데, 꺼내 온 근거를 읽어 보면 "설문의 '다음'을 누르고 야후 메일함을 정리하는 습관적 패턴" 같은 설명이 나옵니다.

<details class="deep">
<summary><span class="deep-tag">깊이 보기</span><span class="deep-t">NAP과 LongNAP을 원본 슬라이드로</span><span class="deep-m">슬라이드 8장</span></summary>
<div class="deep-body">
<p>문제 정식화, 데이터 수집, 모델 구조, 결과를 봅니다.</p>
<div class="stepper">
<figure class="step"><a href="/assets/img/cs329z/19/slides/p031.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/19/slides/p031.jpg" alt="화면을 본다 (2) (원본 슬라이드 p.31)" loading="lazy"></a><figcaption><b class="step-t">화면을 본다 (2)</b><span class="cap-row"><span class="lbl">그림에서</span>YouTube에서 아이스크림 만드는 영상("Ice Cream / Basics with Babish")을 보는 화면.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>4절의 레시피 화면과 이어지는 장면입니다. 아이스크림 레시피를 보던 사람이 아이스크림 영상을 봅니다. 다음에는 무엇을 할까요? 이 질문이 NAP입니다.</span><span class="src">원본 슬라이드 p.31 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=31" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/19/slides/p032.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/19/slides/p032.jpg" alt="NAP 정식화 (원본 슬라이드 p.32)" loading="lazy"></a><figcaption><b class="step-t">NAP 정식화</b><span class="cap-row"><span class="lbl">그림에서</span>이벤트 열 ℰ = {e1, e2, … eT}. 예: e1 = (알람 끔, img_1.png, 07:00), e2 = (알람 끔, img_2.png, 07:01), e3 = (알람 끔, img_3.png, 07:02). 최근 맥락이 주어지면 미래 이벤트(알람 끔, 알람 해제, 휴대폰 열기)를 예측.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>알람을 세 번 끈 사람이 다음에 할 일. 사람이라면 쉽게 짐작합니다. 결국 일어나서 휴대폰을 엽니다. 이런 짐작을 모델에게 가르치는 문제입니다.</span><span class="src">원본 슬라이드 p.32 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=32" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/19/slides/p033.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/19/slides/p033.jpg" alt="식으로 쓰면 (원본 슬라이드 p.33)" loading="lazy"></a><figcaption><b class="step-t">식으로 쓰면</b><span class="cap-row"><span class="lbl">그림에서</span>ℰ̂_{t+1:t+h} ~ p^π_θ(· ∣ ℰ_{t−k:t}). 미래 맥락 창 크기 h, 과거 맥락 창 크기 k, VLM 정책 p, 예측된 다음 행동들, 최근 이벤트 기록.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>다음 토큰 예측과 모양이 똑같습니다. 토큰 대신 이벤트(행동 + 스크린샷)가 들어갈 뿐입니다. 과거를 얼마나 보고(k), 미래를 얼마나 예측하느냐(h)가 설계 변수입니다.</span><span class="src">원본 슬라이드 p.33 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=33" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/19/slides/p034.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/19/slides/p034.jpg" alt="NAPsack (원본 슬라이드 p.34)" loading="lazy"></a><figcaption><b class="step-t">NAPsack</b><span class="cap-row"><span class="lbl">그림에서</span>수집(키, 마우스 이동, 클릭, 스크롤 입력과 화면 녹화) → 압축(비슷한 화면 묶기) → 주석(VLM이 "Figma에서 프레임 안에 파란 사각형을 드래그함", "아래로 스크롤하고 CTRL+V를 누름" 같은 설명을 붙임). "화면 사용 1,800시간, 스크린샷 190만 장, 주석 단 행동 36만 개".</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>사람이 라벨을 다는 대신 VLM이 답니다. 11강에서 본 "에이전트 데이터를 자동으로 만드는" 방법의 사용자 행동 버전입니다.</span><span class="src">원본 슬라이드 p.34 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=34" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/19/slides/p035.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/19/slides/p035.jpg" alt="LongNAP (원본 슬라이드 p.35)" loading="lazy"></a><figcaption><b class="step-t">LongNAP</b><span class="cap-row"><span class="lbl">그림에서</span>과거 맥락(메일 확인, 리뷰 읽기 / 아침저녁으로 메일을 다 확인함, 리뷰를 협업자들과 공유함) → 긴 맥락 다음 행동 예측기의 추론("과거 패턴으로 보아 사용자는 공동 저자들에게 메시지를 보내 일을 나누고 어떤 어블레이션이 돌았는지 확인할 것") → 미래 행동 후보(후보 1: WandB 방문 → 협업자에게 메시지, 보상 0.81 / 후보 2: WandB 방문 → 컴퓨터 끔, 0.34 / 후보 N: YouTube 방문 → 아이스크림 영상 클릭, 0.00).</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>핵심은 "과거 맥락에 대해 추론해 미래 행동을 예측한다"는 아래 문장입니다. 최근 몇 개 이벤트만 보는 게 아니라, 몇 주 치 기록에서 이 사람의 습관을 꺼내 와서 근거로 씁니다.</span><span class="src">원본 슬라이드 p.35 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=35" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/19/slides/p036.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/19/slides/p036.jpg" alt="두 번의 추론 (원본 슬라이드 p.36)" loading="lazy"></a><figcaption><b class="step-t">두 번의 추론</b><span class="cap-row"><span class="lbl">그림에서</span>z_retrieve ~ p_θ(· ∣ ℰ_{t−k:t}): 무엇을 꺼낼지 추론. D = R(z_retrieve): 그 추론으로 기억 검색. z_predict ~ p_θ(· ∣ ℰ, z_retrieve, D): 꺼낸 기억으로 무엇을 할지 추론. ℰ_{t+1:t+h} ~ π_θ(· ∣ ℰ, D, z_predict): 미래 행동 생성. 오른쪽 예시와 함께 "그냥 '지켜보고 기다리면' 보상을 받는다".</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>3강의 에이전틱 RAG(Search-R1)와 닮았습니다. 검색어를 스스로 추론하고, 검색 결과를 보고 다시 추론합니다. 보상이 공짜라는 점이 특히 좋습니다. 시간이 지나면 사용자가 실제로 무엇을 했는지 저절로 알게 되니까요(해설용 정리).</span><span class="src">원본 슬라이드 p.36 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=36" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/19/slides/p037.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/19/slides/p037.jpg" alt="결과 (원본 슬라이드 p.37)" loading="lazy"></a><figcaption><b class="step-t">결과</b><span class="cap-row"><span class="lbl">그림에서</span>왼쪽: 방법별 판정 점수. LongNAP 0.37, SFT 0.21, 퓨샷 0.20(Qwen VL), 제로샷 0.18, 퓨샷 0.27(Gemini), 제로샷 0.26. "LongNAP이 기준선보다 39.4% 높다." 오른쪽: 학습 에폭에 따른 사용자별 점수 곡선(회색 선들)과 평균(파란 선), ±1 표준편차 띠. "어떤 사용자는 다른 사용자보다 예측하기 쉽다."</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>오른쪽 그림의 회색 선들이 위아래로 넓게 퍼져 있습니다. 같은 모델이 어떤 사람에게는 잘 맞고, 어떤 사람에게는 잘 안 맞습니다. 능동형 에이전트의 품질이 <b>사용자에 따라</b> 달라진다는 뜻이고, 평가할 때 평균만 보면 안 되는 이유이기도 합니다.</span><span class="src">원본 슬라이드 p.37 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=37" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/19/slides/p038.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/19/slides/p038.jpg" alt="무엇을 꺼내 오나 (원본 슬라이드 p.38)" loading="lazy"></a><figcaption><b class="step-t">무엇을 꺼내 오나</b><span class="cap-row"><span class="lbl">그림에서</span>위: 현재 시점에서 과거의 어느 시점을 꺼내 왔는지 잇는 선들(3월 30일부터 4월 13일까지 넓게 퍼짐). 아래: 꺼내 온 근거 두 개. "설문 완료와 야후 메일함 정리의 습관적이고 패턴화된 행동… 설문에서 '다음'을 눌러 '계속'하는 것", "사용자가 인터랙티브 지도를 체계적으로 훑으며 매물 상세 페이지의 집 사진을 본다…".</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>선이 2주 전까지 뻗어 있습니다. 바로 직전 행동만으로는 부족하고, 이 사람의 오래된 습관을 알아야 다음 행동이 보인다는 뜻입니다. 7강의 장기 기억이 왜 필요한지 보여 주는 그림입니다.</span><span class="src">원본 슬라이드 p.38 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=38" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
</div>
<button class="deep-close" type="button">▴ 접기</button>
</div>
</details>

> **핵심:** 다음 행동은 배울 수 있습니다. 그리고 **습관이 뚜렷한 사용자**일수록 더 잘 배울 수 있습니다.

## 6. 행동 — 언제 돕고, 어떻게 평가하나

강의에서 가장 긴 부분입니다. 무엇을 도울지 알아도, **언제** 말을 걸지가 남습니다.

능동형 에이전트를 평가하는 축은 넷입니다.

| 축 | 무엇을 보나 |
|---|---|
| **타이밍** | 언제 말을 걸고, 언제 가만히 있나 |
| **경계** | 무엇은 제안하지 말아야 하나. 맥락 무결성 |
| **관련성** | 무엇을 제안하나. 맥락에 맞나 |
| **결과** | 과제를 완수했나. 사용자가 선호했나 |

**ProactiveBench**(Lu et al., 2024)는 이걸 수용률로 잽니다. 시점 t의 환경 이벤트 E와 사용자 활동 A를 보고 에이전트가 예측 P를 냅니다. 할 일이 없으면 "아무것도 안 함"도 답입니다. 사용자는 그 예측을 받아들이거나 거절합니다(R). 목표는 기대 수용률을 최대화하는 것입니다.

사람이 매번 받아들일지 판정할 수는 없으니 **보상 모델**을 만듭니다. 사람이 예측된 과제를 받아들이거나 거절한 데이터로 학습하니, 그 판단을 **91.8% F1**로 흉내 냈습니다. 그다음부터는 이 보상 모델이 어떤 에이전트든 자동으로 채점합니다. 15강의 LLM 판정자와 같은 발상입니다.

결과표가 재미있습니다. Claude-3.5-Sonnet은 재현율(필요할 때 제안한 비율)이 97.89%인데 **오경보율**이 54.63%입니다. GPT-4o-mini는 재현율 100%에 오경보 64.73%. 필요한 순간은 거의 다 잡지만, 필요 없을 때도 절반 넘게 끼어듭니다. 반대로 Claude-3-Sonnet은 재현율이 27.47%로 너무 조용했습니다. 이 데이터로 미세조정한 LLaMA-3.1-8B-Proactive와 Qwen2-7B-Proactive가 F1 66%대로 가장 좋았습니다.

Tang et al.(2026)은 타이밍과 내용을 **따로** 잽니다. 언제 도울지(화면 녹화를 보고 끼어들 최적 시점을 0/1로 판정, 정확도와 정밀도와 재현율로 평가)와 어떻게 도울지(맥락에 맞는 내용 생성, 의도 정확도와 의미 유사도로 평가). 결과를 보면 모델들은 "언제"에서 재현율은 90%대로 높고 정확도는 50~60%대에 머뭅니다. "어떻게"에서 의도 정확도는 30%대입니다.

### 사례: 능동형 에이전트 Coco

강의는 연구 그룹이 직접 만든 오픈소스 능동형 에이전트 **Coco**로 마무리합니다. Google AI 개요가 검색 뒤에, Microsoft Copilot이 사용자가 부를 때 돕는다면, Coco는 컴퓨터 사용 맥락 전체를 보고 **적절한 순간에 먼저** 돕습니다.

구조는 **두 에이전트**입니다. 늘 켜진 **관찰 에이전트**가 기기 안에서 돌면서 여러 앱, 여러 탭, 여러 활동을 지켜보고 "지금 도움이 필요한가"를 판단합니다. 필요하다고 판단하면 **실행 에이전트**를 깨웁니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=48" target="_blank" rel="noopener"><img src="/assets/img/cs329z/19/p048.jpg" alt="관찰 에이전트를 가르치는 신호 1: 사용자 반응. 도움이 필요했나(N)와 에이전트가 제안했나(P)의 네 칸 (원본 슬라이드 p.48)" loading="lazy"></a><figcaption>관찰 에이전트를 가르치는 신호 1: 사용자 반응. 도움이 필요했나(N)와 에이전트가 제안했나(P)의 네 칸 · 출처: Stanford CS 329Z 19강 슬라이드 p.48 (Diyi Yang) · 원 그림: Shao et al., Deep Personalization · <a href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=48" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

관찰 에이전트는 무엇으로 배울까요? 첫째는 **사용자 반응**입니다. 좋아요/싫어요, 제안을 쓰거나 무시하기, 제안을 고쳐서 쓰기, 사용자가 Coco에게 직접 묻기. 네 칸으로 정리하면 이렇습니다. 필요했는데 제안함(올바른 감지), 필요 없는데 제안함(잘못된 감지), 필요했는데 안 함(놓친 도움), 필요 없고 안 함(무응답). 둘째는 **작업 흐름 분석**입니다. 같은 동작을 반복하거나 막혀 있는 것 같은 휴리스틱 증거입니다. 예를 들어 "벤더 PDF 12개에서 합계를 손으로 시트에 옮기고 계시네요. Claude가 12개에서 벤더, 날짜, 합계를 뽑아 표 하나로 만들 수 있어요."

1주일, 10명의 사용자 연구에서 이 개인화로 **타이밍 적절성**(매크로 평균 F1 대리 지표)이 0.199에서 0.515로, **2.59배** 좋아졌습니다.

<details class="deep">
<summary><span class="deep-tag">깊이 보기</span><span class="deep-t">행동과 평가를 원본 슬라이드로</span><span class="deep-m">슬라이드 11장</span></summary>
<div class="deep-body">
<p>평가의 네 축, ProactiveBench, 타이밍과 내용을 나눈 평가, Coco의 구조와 결과를 봅니다.</p>
<div class="stepper">
<figure class="step"><a href="/assets/img/cs329z/19/slides/p040.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/19/slides/p040.jpg" alt="능동성 평가의 네 축 (원본 슬라이드 p.40)" loading="lazy"></a><figcaption><b class="step-t">능동성 평가의 네 축</b><span class="cap-row"><span class="lbl">그림에서</span>타이밍(언제 말을 걸고 언제 조용히 하나), 경계(무엇을 제안하지 말아야 하나, 맥락 무결성), 관련성(무엇을 제안하나, 맥락 적절성), 결과(과제 완수, 사용자 선호).</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>반응형 에이전트 평가는 대부분 마지막 칸, 결과만 봤습니다. 능동형은 앞의 세 칸이 더 중요할 때가 많습니다. 결과가 좋아도 엉뚱한 때 끼어들면 사용자는 꺼 버립니다.</span><span class="src">원본 슬라이드 p.40 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=40" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/19/slides/p041.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/19/slides/p041.jpg" alt="ProactiveBench의 채점 (원본 슬라이드 p.41)" loading="lazy"></a><figcaption><b class="step-t">ProactiveBench의 채점</b><span class="cap-row"><span class="lbl">그림에서</span>P_t = f_θ(E_t, A_t): 시점 t의 예측(할 일이 없으면 없음도 가능). R_t = g(P_t, A_t): 사용자가 도움이 필요한지에 따른 수용 또는 거절. 목표: max_θ E[R_t], 기대 수용률 최대화. 오른쪽: 환경 짐(새 이벤트 발생) → 능동 에이전트가 과제를 예측하고 필요를 감지 → 초안 예측을 사용자 에이전트에게 → 피드백. 메모리에 과거 이벤트와 과거 대화.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>사용자 역할도 에이전트(LLM)가 합니다. 8강 멀티 에이전트, 17강의 시뮬레이션 평가와 같은 방식입니다. 실제 사람 대신 시뮬레이션된 사용자로 대량 평가를 돌립니다.</span><span class="src">원본 슬라이드 p.41 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=41" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/19/slides/p042.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/19/slides/p042.jpg" alt="합성 데이터와 보상 모델 (원본 슬라이드 p.42)" loading="lazy"></a><figcaption><b class="step-t">합성 데이터와 보상 모델</b><span class="cap-row"><span class="lbl">그림에서</span>환경 짐(실제 데이터에서 시나리오와 작업을 만들고, 이벤트 생성, 환경 상태 갱신, 행동 실행) ↔ 능동 에이전트(예측한 과제) ↔ 사용자 에이전트(받아들인 과제). 데이터 구성: 에이전트 모델용 시나리오 136개, 항목 6,790/233(코딩 46, 글쓰기 46, 일상 44), 보상 모델용 1,640/120. "사람이 예측된 과제를 받아들이거나 거절 → 모델이 그 판단을 배움: 91.8% F1 → 어떤 에이전트든 자동 채점".</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>사람의 "이거 필요해요/필요 없어요" 판단을 모델로 굳혀 두면, 평가가 싸지고 학습 보상으로도 쓸 수 있습니다. 15강에서 본 "판정자 자체의 정확도를 먼저 재라"는 원칙대로 91.8%를 먼저 확인했습니다.</span><span class="src">원본 슬라이드 p.42 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=42" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/19/slides/p043.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/19/slides/p043.jpg" alt="ProactiveBench 결과 (원본 슬라이드 p.43)" loading="lazy"></a><figcaption><b class="step-t">ProactiveBench 결과</b><span class="cap-row"><span class="lbl">그림에서</span>재현율 / 정밀도 / 정확도 / 오경보율 / F1. Claude-3-Sonnet 27.47 / 37.31 / 52.42 / 62.69 / 31.65. Claude-3.5-Sonnet 97.89 / 45.37 / 49.78 / 54.63 / 62.00. GPT-4o-mini 100.00 / 35.28 / 36.12 / 64.73 / 52.15. GPT-4o 98.11 / 48.15 / 49.78 / 51.85 / 64.60. LLaMA-3.1-8B 98.86 / 38.16 / 39.06 / 61.84 / 55.06 → Proactive 99.06 / 49.76 / 52.86 / 50.24 / 66.25. Qwen2-7B 98.02 / 44.00 / 43.61 / 56.00 / 60.74 → Proactive 100.00 / 49.78 / 50.66 / 50.22 / 66.47.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>대부분의 모델이 재현율은 거의 100%인데 오경보율이 50%를 넘습니다. "일단 다 제안하고 보는" 성향입니다. 클리피의 후예들인 셈입니다. 미세조정으로 오경보를 조금 줄였지만 여전히 절반 가까이는 쓸데없는 제안입니다. 타이밍이 어렵다는 강의의 결론이 이 표에서 나옵니다.</span><span class="src">원본 슬라이드 p.43 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=43" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/19/slides/p044.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/19/slides/p044.jpg" alt="타이밍과 내용을 따로 (원본 슬라이드 p.44)" loading="lazy"></a><figcaption><b class="step-t">타이밍과 내용을 따로</b><span class="cap-row"><span class="lbl">그림에서</span>타이밍(언제 도울까): 화면 녹화로 사용자 활동을 보고 끼어들 최적 시점을 정함. B_t = f_when(U, O_{1:t}) ∈ {0,1}. 평가: 정확도, 정밀도, 재현율. 관련성(어떻게 도울까): 맥락에 맞는 내용 생성. C_t = f_how(U, O_{1:t}) ∈ 𝒱. 평가: 의도 정확도, 의미 유사도.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>두 문제를 섞으면 무엇이 틀렸는지 모릅니다. 좋은 내용을 나쁜 때 내밀었는지, 좋은 때 엉뚱한 내용을 내밀었는지. 따로 재면 어디를 고쳐야 할지 보입니다.</span><span class="src">원본 슬라이드 p.44 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=44" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/19/slides/p045.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/19/slides/p045.jpg" alt="언제/어떻게 결과 (원본 슬라이드 p.45)" loading="lazy"></a><figcaption><b class="step-t">언제/어떻게 결과</b><span class="cap-row"><span class="lbl">그림에서</span>모델(GPT-4o-mini, Qwen3-Max, Deepseek-V3.2, Qwen3-VL-Plus) × 방법(제로샷, CoT, 자기 일관성). 언제: 정확도 50~64%대, 정밀도 51~61%대, 재현율 61~99.5%, F1 64~71%대. 어떻게: 의도 정확도 28~38%대, 의미 유사도 0.28~0.31.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>"언제"의 재현율은 높고 정밀도는 낮습니다. ProactiveBench와 같은 패턴입니다. "어떻게"는 더 어렵습니다. 의도를 맞히는 비율이 3분의 1 남짓입니다. 사용자가 무엇을 원하는지 화면만 보고 맞히기는 아직 어렵습니다.</span><span class="src">원본 슬라이드 p.45 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=45" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/19/slides/p046.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/19/slides/p046.jpg" alt="Coco (원본 슬라이드 p.46)" loading="lazy"></a><figcaption><b class="step-t">Coco</b><span class="cap-row"><span class="lbl">그림에서</span>Coco vs Google AI 개요 vs Microsoft Copilot. 관찰 범위: 컴퓨터 사용 맥락 전체 / 검색어 주변의 웹 / 특정 앱 내부. 돕는 시점: 적절한 순간에 먼저 / 검색한 뒤 / 사용자가 부를 때. 범위: 앱, 과제, 시간을 넘어 / 검색어 하나 / 앱 하나. github.com/collaborative-agents/coco.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>세 칸의 차이가 곧 능동성의 정도입니다. Coco는 가장 넓게 보고 가장 먼저 움직입니다. 그만큼 프라이버시와 타이밍 문제도 가장 큽니다.</span><span class="src">원본 슬라이드 p.46 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=46" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/19/slides/p047.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/19/slides/p047.jpg" alt="두 에이전트 구조 (원본 슬라이드 p.47)" loading="lazy"></a><figcaption><b class="step-t">두 에이전트 구조</b><span class="cap-row"><span class="lbl">그림에서</span>"늘 켜진 관찰 에이전트가 적절한 타이밍에 능동적 지원을 트리거하는 법을 배우고, 실행 에이전트는 필요할 때 호출된다." 사용자 맥락(여러 앱, 여러 탭, 여러 활동) → 기기 안의 관찰 에이전트(출력: 메모리 갱신, 사용자 의도, 판단 근거, 도움 필요 여부 yes/no) → 트리거 → 실행 에이전트(맥락을 검색해 결과물 작성) → 사용자 상호작용 피드백(수락, 무시, 수정)이 관찰 에이전트로 돌아감.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>늘 켜진 부분은 작고 싼 모델로, 실제 일은 크고 비싼 모델로. 역할을 나눈 이유는 비용과 프라이버시입니다. 관찰은 기기 밖으로 나가지 않고, 일을 할 때만 필요한 맥락을 넘깁니다.</span><span class="src">원본 슬라이드 p.47 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=47" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/19/slides/p048.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/19/slides/p048.jpg" alt="신호 1: 사용자 반응 (원본 슬라이드 p.48)" loading="lazy"></a><figcaption><b class="step-t">신호 1: 사용자 반응</b><span class="cap-row"><span class="lbl">그림에서</span>좋아요/싫어요, 쓰기/무시, 실제 프롬프트에서의 수정, 사용자가 Coco에게 직접 묻기. 2×2 표: 필요함(N=1)·제안함(P≠∅) = 올바른 감지, 필요 없음·제안함 = 잘못된 감지, 필요함·제안 안 함 = 놓친 도움, 필요 없음·제안 안 함 = 무응답.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>직접 물어본 경우가 특히 값진 신호입니다. 사용자가 Coco를 불렀다는 건 "필요했는데 Coco가 먼저 말하지 않았다", 즉 놓친 도움이라는 뜻이니까요. 사용자 행동 하나하나가 2×2 표의 한 칸이 됩니다.</span><span class="src">원본 슬라이드 p.48 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=48" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/19/slides/p049.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/19/slides/p049.jpg" alt="신호 2: 작업 흐름 분석 (원본 슬라이드 p.49)" loading="lazy"></a><figcaption><b class="step-t">신호 2: 작업 흐름 분석</b><span class="cap-row"><span class="lbl">그림에서</span>작업 흐름(wf_01, wf_02…)과 지원 창의 타임라인. 도움이 필요하다는 휴리스틱 증거: 같은 동작 반복, 막힘 등. 예시 카드 "위임: 벤더 PDF 12개에서 합계를 손으로 시트에 옮기고 계시네요. Claude가 12개 모두에서 벤더, 날짜, 합계를 뽑아 표 하나로 만들 수 있어요. 반복적인 추출이라 AI가 빠르게 하는 일이에요. 확인: 두 줄만 PDF와 대조해 보세요."</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>사용자 반응은 에이전트가 말을 건 뒤에만 생깁니다. 작업 흐름 분석은 말을 걸기 전에 쓸 수 있는 신호입니다. 마지막 줄 "두 줄만 대조해 보세요"도 눈여겨볼 만합니다. 맡기되 확인할 방법까지 알려 줍니다.</span><span class="src">원본 슬라이드 p.49 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=49" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/19/slides/p050.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/19/slides/p050.jpg" alt="개인화의 효과 (원본 슬라이드 p.50)" loading="lazy"></a><figcaption><b class="step-t">개인화의 효과</b><span class="cap-row"><span class="lbl">그림에서</span>1주일 사용자 연구, N=10. 타이밍 적절성(매크로 평균 F1 대리 지표) 개인화 전 0.199 → 후 0.515, 2.59배. 왼쪽은 개인화 절차의 타임라인(문서 공백 감지 → 도움 제안).</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>일주일 만에 2.59배. 같은 모델이라도 그 사람에게 맞춰 배우면 타이밍이 크게 좋아집니다. 다만 N=10의 작은 연구라는 점은 함께 기억해 둘 만합니다.</span><span class="src">원본 슬라이드 p.50 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=50" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
</div>
<button class="deep-close" type="button">▴ 접기</button>
</div>
</details>

> **핵심:** 무엇을 도울지보다 **언제** 도울지가 더 어렵습니다. 지금 모델들은 필요한 순간은 거의 다 잡지만, 필요 없을 때도 절반쯤 끼어듭니다.

## 7. 프라이버시와 남은 질문

강의는 이 인용으로 이 절을 엽니다. "당신을 알고 믿지 않았다면, 이런 건 절대 설치 안 했을 거예요."

능동형 에이전트는 많이 볼수록 잘 돕습니다. 그런데 많이 볼수록 위험도 큽니다. 강의가 꼽은 문제는 여섯입니다.

- **맥락적 프라이버시:** 정보는 원래 맥락에 맞게 흘러야 합니다.
- **늘 켜진 관찰:** 화면, 메시지, 캘린더, 위치.
- **제3자 데이터:** 다른 사람의 메시지와 이메일도 화면에 지나갑니다.
- **민감한 추론:** 건강, 재정 등.
- **요청 없는 공개:** 잘못된 행동, 잘못된 청중이나 수신자.
- **프롬프트 인젝션:** 17강에서 본 그것.

강의가 든 예가 아픕니다. Meta의 Muse로 보이는 에이전트가 이런 메시지를 보냅니다. "추수감사절 전날이네요. 내일은 아버지 없이 맞는 첫 추수감사절이고, 오늘 아침을 아버지를 기리며 보내신 걸 알아요. 오늘 밤 생각하고 있어요. 필요한 게 있으면 여기 있을게요. 서두를 건 없어요." 다정한 말인데, 에이전트가 그걸 **어떻게 알았는지** 생각하면 섬뜩합니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=54" target="_blank" rel="noopener"><img src="/assets/img/cs329z/19/p054.jpg" alt="프라이버시 문제와 대응: 맥락 무결성 검사, 최소·기기 내 수집, 제3자 정보 가리기, 민감 주제는 동의 후, 공유 전 확인, 믿을 수 없는 콘텐츠 격리 (원본 슬라이드 p.54)" loading="lazy"></a><figcaption>프라이버시 문제와 대응: 맥락 무결성 검사, 최소·기기 내 수집, 제3자 정보 가리기, 민감 주제는 동의 후, 공유 전 확인, 믿을 수 없는 콘텐츠 격리 · 출처: Stanford CS 329Z 19강 슬라이드 p.54 (Diyi Yang) · <a href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=54" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

문제마다 대응이 있습니다. 맥락적 프라이버시에는 **맥락 무결성 검사**(GUM의 감사 단계), 늘 켜진 관찰에는 **최소한으로, 기기 안에서, 로컬로 수집**, 제3자 데이터에는 **제3자 정보 가리기**, 민감한 추론에는 **민감 주제는 동의한 경우만**, 요청 없는 공개에는 **공유 전 확인**, 프롬프트 인젝션에는 **믿을 수 없는 콘텐츠 격리**(17강의 Dual LLM과 CaMeL).

강의가 그중 하나를 빨갛게 강조합니다. **기기 안 수집.** 그게 가능할까요? Coco는 Qwen3.5-35B-A3B-FP8 모델을 NVIDIA DGX Spark 한 대에서 돌려 첫 토큰까지 2.8초, 전체 지연 7.5초를 냈습니다. Coco의 실시간 상호작용 요구를 만족하는 수준입니다. 비슷한 화면이 이어지면 건너뛰는 프레임 선택과 KV 캐시 재사용 덕분입니다. 더 나아가 GPU 한 대로 관찰 에이전트를 **돌리면서 동시에** 사용자 피드백으로 계속 학습시킬 수 있습니다. 추론과 학습 모드를 빠르게 오가고, 메모리를 세심하게 관리해서요.

<details class="deep">
<summary><span class="deep-tag">깊이 보기</span><span class="deep-t">프라이버시 부분을 원본 슬라이드로</span><span class="deep-m">슬라이드 5장</span></summary>
<div class="deep-body">
<p>문제와 대응, 기기 안 실행의 성능, 시스템 스택을 봅니다.</p>
<div class="stepper">
<figure class="step"><a href="/assets/img/cs329z/19/slides/p052.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/19/slides/p052.jpg" alt="믿음의 문제 (원본 슬라이드 p.52)" loading="lazy"></a><figcaption><b class="step-t">믿음의 문제</b><span class="cap-row"><span class="lbl">그림에서</span>인용: "당신을 알고 믿지 않았다면, 이런 건 절대 설치 안 했을 거예요." 왼쪽: Helen Nissenbaum 「Privacy as Contextual Integrity」 논문 첫 장. 오른쪽: GUM의 관찰(스크린샷을 자세히 받아 적기) → 감사(GUM에 맥락 무결성 위반 여부를 묻기, 은행 잔고와 비밀번호 화면이 걸러짐) → 구성(관찰로 새 명제 제안) 흐름.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>맥락 무결성은 "이 정보가 공개냐 비공개냐"가 아니라 "이 정보가 <b>이 흐름</b>에 맞느냐"를 묻습니다. 의사에게 말한 건강 정보가 보험사로 가면 위반입니다. 같은 정보라도 어디로 흐르느냐가 문제입니다. 17강 PrivacyLens에서 본 개념입니다.</span><span class="src">원본 슬라이드 p.52 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=52" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/19/slides/p053.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/19/slides/p053.jpg" alt="여섯 가지 문제 (원본 슬라이드 p.53)" loading="lazy"></a><figcaption><b class="step-t">여섯 가지 문제</b><span class="cap-row"><span class="lbl">그림에서</span>맥락적 프라이버시, 늘 켜진 관찰(화면, 메시지, 캘린더, 위치), 제3자 데이터(다른 사람의 메시지와 이메일), 민감한 추론(건강, 재정 등), 요청 없는 공개(잘못된 행동, 잘못된 청중·수신자), 프롬프트 인젝션. 오른쪽: Muse 화면의 메시지(아버지 없이 맞는 첫 추수감사절을 위로하는 내용).</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>오른쪽 메시지에는 기술적 잘못이 하나도 없습니다. 정확하고, 다정하고, 적절한 때 왔습니다. 그런데도 불편합니다. 능동형 에이전트의 프라이버시 문제는 유출 사고만이 아니라 <b>알고 있다는 것 자체</b>에서 생긴다는 걸 보여 줍니다.</span><span class="src">원본 슬라이드 p.53 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=53" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/19/slides/p054.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/19/slides/p054.jpg" alt="대응 (원본 슬라이드 p.54)" loading="lazy"></a><figcaption><b class="step-t">대응</b><span class="cap-row"><span class="lbl">그림에서</span>맥락적 프라이버시 → 맥락 무결성 검사, 늘 켜진 관찰 → 최소·기기 내·로컬 수집(빨간 상자로 강조), 제3자 데이터 → 제3자 정보 가리기, 민감한 추론 → 민감 주제는 동의 후, 요청 없는 공개 → 공유 전 확인, 프롬프트 인젝션 → 믿을 수 없는 콘텐츠 격리.</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>대부분은 17강에서 본 방어의 재활용입니다. 새로 강조된 건 "기기 안에서"입니다. 데이터가 애초에 밖으로 나가지 않으면 많은 문제가 사라집니다. 다음 장이 그게 실제로 가능한지 보여 줍니다.</span><span class="src">원본 슬라이드 p.54 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=54" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/19/slides/p055.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/19/slides/p055.jpg" alt="기기 안 실행 (원본 슬라이드 p.55)" loading="lazy"></a><figcaption><b class="step-t">기기 안 실행</b><span class="cap-row"><span class="lbl">그림에서</span>"DGX Spark에서 Qwen3.5-35B-A3B-FP8: 첫 토큰 2.8초, 지연 7.5초. Coco의 실시간 상호작용 요구 충족." 왼쪽: 변화 감지 프레임 선택(비슷한 화면은 건너뜀)과 관찰 우선 스케줄링. 가운데: 첫 토큰 시간 비교(Qwen3.5-9B RTX 5090 기본 0.96초 → Coco 0.55초, 35B DGX Spark 1.75초 → 0.94초). 오른쪽: KV 캐시 적중률(기본 27.1%·26.7% → Coco 45.2%).</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>"A3B"는 전체 350억 파라미터 중 30억만 활성화되는 전문가 혼합(MoE) 모델이라는 뜻입니다. 큰 모델의 지식을 쓰면서 계산은 작게 합니다. 여기에 화면이 바뀔 때만 보고, 이전 계산(KV 캐시)을 재활용해 지연을 절반 가까이 줄였습니다.</span><span class="src">원본 슬라이드 p.55 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=55" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
<figure class="step"><a href="/assets/img/cs329z/19/slides/p056.jpg" target="_blank" rel="noopener" title="크게 보기"><img src="/assets/img/cs329z/19/slides/p056.jpg" alt="시스템 스택 (원본 슬라이드 p.56)" loading="lazy"></a><figcaption><b class="step-t">시스템 스택</b><span class="cap-row"><span class="lbl">그림에서</span>추론 요청과 학습 요청이 실행 관리자로 → 모드 전환 → GPU 런타임(추론, 학습, 최적화된 커널) ↔ 메모리 관리자(유지/해제) ↔ GPU 메모리(모델 가중치, KV 캐시, 학습 상태) ↔ 호스트 메모리로 내리고 올리기. "추론과 학습을 하나로: 두 모드를 빠르게 전환", "세심한 메모리 관리: 각 모드가 감당할 수 있는 최대 모델 크기 유지". "로컬 GPU 한 대로 관찰 에이전트를 돌리면서 피드백으로 계속 학습시킬 수 있다".</span><span class="cap-row"><span class="lbl lbl-easy">쉽게 말하면</span>평소에는 추론만 하다가, 사용자가 쉬는 틈에 그날의 피드백으로 학습합니다. 학습 상태는 호스트 메모리로 내려 두었다가 필요할 때 올립니다. 개인화를 클라우드에 맡기지 않고 내 기기 안에서 끝낼 수 있다는 그림입니다.</span><span class="src">원본 슬라이드 p.56 · <a href="https://web.stanford.edu/class/cs329z/slides/lecture19.pdf#page=56" target="_blank" rel="noopener">PDF에서 보기</a></span></figcaption></figure>
</div>
<button class="deep-close" type="button">▴ 접기</button>
</div>
</details>

강의는 답보다 질문을 남기며 끝납니다.

- **언제**가 능동적으로 끼어들 적절한 때인가?
- 도움이 정말 **유용했는지** 어떻게 아나?
- 에이전트는 무엇을 간직하고, 무엇을 잊고, 무엇은 **절대 쓰지 말아야** 하나?
- 어떻게 **안전하게** 행동하나?
- 늘 켜진 에이전트는 **감당할 만한가**, 그리고 누구에게?
- **누구의 에이전트**인가? 플랫폼의 에이전트는 참여나 구매 같은 특정 유인을 품을 수 있습니다.
- **제3자 효과:** 사용자의 채팅, 캘린더, 화면 속 사람들도 함께 관찰됩니다.

"누구의 에이전트인가"가 오래 남습니다. 나를 가장 잘 아는 에이전트가 광고 회사의 것이라면, 그 에이전트가 끼어드는 "적절한 때"는 누구에게 적절한 때일까요?

## 8. 정리

강의의 요약입니다.

- **왜 지금:** 의도 이해, 긴 호흡, 싼 백그라운드 실행, 도구와 MCP, 메모리.
- **지각:** 늘 켜진 루프. 이벤트, 타이머, 화면 관찰.
- **모델:** 사용자 모델(GUM)이 관찰을 확신도 붙은 명제로 바꿉니다.
- **예측:** 다음 행동은 배울 수 있고, 습관적인 사용자일수록 더 잘 배웁니다.
- **행동:** 언제 돕고 어떻게 평가하나. **타이밍이 가장 어렵습니다.**
- **프라이버시:** 맥락이 많을수록 도움은 좋아지고, 노출도 커집니다.

> **핵심:** 능동형 에이전트의 능력은 사용자를 얼마나 아느냐에서 나오고, 위험도 같은 곳에서 나옵니다. 1999년 Horvitz의 질문, "언제 끼어들 것인가"는 아직 풀리지 않았습니다.

이렇게 CS 329Z의 열아홉 강의가 끝났습니다. 마지막 슬라이드는 색종이가 흩날리는 사진 위에 "CS329Z를 마친 것을 축하합니다 :)". 1강에서 "에이전트는 LLM 코어, 추론, 메모리, 도구, 환경으로 이뤄진다"는 해부도로 시작한 수업이, 그 다섯 부품을 한 사람의 생활 옆에 늘 켜 두는 이야기로 끝났습니다. 시리즈 전체의 흐름은 [개요 글]({{ '/lectures/agent-foundations/2026/11/28/cs329z-00-overview.html' | relative_url }})에 정리해 두었습니다.

## 셀프 체크

답을 먼저 떠올려 보고 펼쳐 보세요.

<details class="qa"><summary><span class="qn">Q1</span>반응형 에이전트와 능동형 에이전트의 차이 세 가지는?</summary><div class="qa-a"><p>반응형은 명시적 지시를 기다리고, 사용자가 모든 걸 지정해야 하고, 사용자에 대한 이해가 제한적입니다. 능동형은 필요를 예상해 묻기 전에 움직이고, 말하지 않은 목표·맥락·선호를 채우고, 계속 자라는 사용자 모델을 가집니다.</p></div></details>

<details class="qa"><summary><span class="qn">Q2</span>Horvitz(1999)의 혼합 주도 그림에서 문턱 확률 p*는 무엇인가?</summary><div class="qa-a"><p>사용자가 그 목표를 가졌을 확률 p(G|E)를 가로축에 놓고 행동과 무행동의 기대 효용 직선을 그렸을 때 두 직선이 만나는 점입니다. 확률이 p*보다 높으면 행동하고, 낮으면 행동하지 않습니다.</p></div></details>

<details class="qa"><summary><span class="qn">Q3</span>능동형 에이전트의 네 단계는?</summary><div class="qa-a"><p>지각(사용자 관찰), 모델(선호·지식·목표·습관 추론), 예측(다음에 할 일과 필요 예상), 행동(도울지, 언제, 어떻게 정하기).</p></div></details>

<details class="qa"><summary><span class="qn">Q4</span>GUM은 사용자에 대한 기억을 어떤 형태로 저장하고, 어떤 단계로 갱신하나?</summary><div class="qa-a"><p>확신도가 붙은 자연어 명제로 저장합니다. 스크린샷을 받아 적고 프라이버시를 감사한 뒤(관찰과 감사), 새 명제를 제안하고, 비슷한 기존 명제를 불러와서, 건너뛰거나 합치거나 갱신합니다.</p></div></details>

<details class="qa"><summary><span class="qn">Q5</span>GUMBO의 끼어들기 조건을 식으로 쓰면?</summary><div class="qa-a"><p>E[U_끼어들기] = P(τ)·B + (1−P(τ))·(−C_FP)가 E[U_안 끼어들기] = P(τ)·(−C_FN)보다 클 때 제안합니다. P(τ)는 제안이 유용할 확신도, B는 이득, C_FP는 쓸모없는 제안의 비용, C_FN은 놓친 도움의 비용입니다.</p></div></details>

<details class="qa"><summary><span class="qn">Q6</span>LongNAP의 보상이 "공짜"인 이유는?</summary><div class="qa-a"><p>예측한 뒤 기다리면 사용자가 실제로 다음에 한 행동을 관찰할 수 있으므로, 그 행동과 예측을 비교해 보상을 만들 수 있습니다. 사람이 정답 라벨을 달 필요가 없습니다.</p></div></details>

<details class="qa"><summary><span class="qn">Q7</span>ProactiveBench 결과에서 대부분의 모델이 보인 공통된 약점은?</summary><div class="qa-a"><p>재현율은 거의 100%로 필요한 순간은 다 잡지만, 오경보율이 50%를 넘어 필요 없을 때도 자주 끼어듭니다. 타이밍이 가장 어렵다는 강의의 결론으로 이어집니다.</p></div></details>

<details class="qa"><summary><span class="qn">Q8</span>Coco가 기기 안 실행을 택한 이유와, 그걸 가능하게 한 기법은?</summary><div class="qa-a"><p>늘 켜진 관찰의 프라이버시 위험을 줄이려고 데이터를 기기 밖으로 내보내지 않기 위해서입니다. 활성 파라미터가 적은 MoE 모델(Qwen3.5-35B-A3B-FP8), 화면이 바뀔 때만 처리하는 프레임 선택, KV 캐시 재사용으로 DGX Spark 한 대에서 첫 토큰 2.8초를 냈습니다.</p></div></details>

## 참고문헌

1. Horvitz (1999), *Principles of Mixed-Initiative User Interfaces*, CHI.
2. Maes & Kozierok (1993), *Learning Interface Agents*, AAAI.
3. Card, Moran & Newell (1983), *The Psychology of Human-Computer Interaction* (GOMS, KLM).
4. Lu et al. (2024), *Proactive Agent: Shifting LLM Agents from Reactive Responses to Active Assistance* (ProactiveBench), arXiv.
5. Shaikh, Sapkota, Rizvi, Horvitz, Park, Yang & Bernstein (2025), *Creating General User Models from Computer Use*, UIST.
6. Shaikh et al. (2026), *Learning Next Action Predictors from Human-Computer Interaction*, COLM.
7. Shao, Bian, Guo, Jiang, Dong, Mao, Yang & Han, *Deep Personalization: Continuous Context Observation for Local Proactive Agents*. <https://nvlabs.github.io/deep-personalization/>
8. Anthropic (2026), *Building always-on agents*. <https://claude.com/resources/articles/building-always-on-agents>
9. Nissenbaum (2004), *Privacy as Contextual Integrity*, Washington Law Review.
10. Diyi Yang (2026). *CS 329Z: Engineering AI Agents*, L19: Proactive Agents, Stanford University. <https://cs329z.stanford.edu/>

<p class="small muted">이 글은 공개된 강의 슬라이드를 바탕으로 공부하며 다시 쓴 비공식 노트입니다. 본문 그림은 원 슬라이드에서 잘라 왔고, 캡션에 슬라이드 쪽수와 원 그림의 출처를 적었습니다. 해설자가 덧붙인 예시는 본문에 그렇게 표시했습니다.</p>
