---
title: "'단순하게 시작하라'에서 '꿈꾸는 에이전트'까지 — Anthropic 에이전트 설계 2년의 연대기"
subtitle: "엔지니어링 블로그 14편을 시간순으로 읽으며 본, 에이전트 만드는 법의 변화"
date: 2026-11-27 10:00:00 +0900
categories: [deep-dives, agentic-ai]
tags: [Anthropic, Agentic AI, Context Engineering, Agent Skills, MCP, Harness Engineering, Agent Memory, Evals]
summary: "2024년 12월 'Building effective agents'부터 2026년 11월 'The components of agent memory'까지, Anthropic이 에이전트 만드는 법에 관해 쓴 글들을 여섯 장으로 나눠 질문이 어떻게 바뀌어 왔는지 따라갑니다."
---

> "Success in the LLM space isn't about building the most sophisticated system. It's about building the right system for your needs."
> (Anthropic, *Building effective agents*, 2024)

<div class="tldr" markdown="1">
TL;DR

- Anthropic이 에이전트 만드는 법에 관해 쓴 글을 시간순으로 놓으면 **시기마다 묻는 질문이 바뀝니다.** 어떤 패턴을 쓸지 → 어떻게 나눠 일할지 → 무엇을 컨텍스트에 넣을지 → 언제 불러올지 → 어떻게 오래 일하게 할지 → 어떻게 측정하고 기억할지.
- 2년 동안 바뀌지 않은 원칙은 세 가지입니다. **단순하게 시작할 것, 컨텍스트를 아껴 쓸 것, 검증 루프를 설계할 것.**
- 모델이 좋아질수록 프롬프트의 비중은 줄고, 모델을 감싸는 **하네스(harness)**와 환경의 비중이 커졌습니다.
- 가장 최근 주제는 메모리입니다. 에이전트가 일하지 않는 시간에 자기 기록을 돌아보며 정리하는 **"드리밍(dreaming)"**까지 나왔습니다.
</div>

## 1. 왜 시간순으로 읽나

Anthropic 엔지니어링 블로그에는 에이전트를 어떻게 만드는지 다룬 글이 꾸준히 올라옵니다. 하나씩 읽으면 각각 좋은 실무 가이드입니다.

그런데 **나란히 놓고 읽으면** 다른 것이 보입니다. 같은 회사가 같은 질문의 답을 2년 동안 계속 고쳐 쓰고 있다는 사실입니다.

2024년 말의 조언은 "복잡하게 만들지 말라"였습니다. 2026년 말의 글은 에이전트가 쉬는 시간에 자기 기억을 정리하는 방법을 이야기합니다. 그 사이에 무슨 일이 있었던 걸까요? 이 글은 그 2년을 여섯 장으로 나눠, 장마다 그때의 질문과 답을 정리하고 구조를 그림으로 다시 그렸습니다.

<ul class="timeline">
  <li class="era"><span class="when">2024.12</span><span class="era-name">1장 · 패턴의 시대</span><span class="why">Building effective agents</span></li>
  <li class="era"><span class="when">2025.06</span><span class="era-name">2장 · 여럿이 함께</span><span class="why">How we built our multi-agent research system</span></li>
  <li class="era"><span class="when">2025.09</span><span class="era-name">3장 · 컨텍스트와 도구</span><span class="why">Writing effective tools for agents · Effective context engineering · Building agents with the Claude Agent SDK</span></li>
  <li class="era"><span class="when">2025.10~11</span><span class="era-name">4장 · 필요한 것만, 필요할 때</span><span class="why">Agent Skills · Code execution with MCP · Advanced tool use</span></li>
  <li class="era"><span class="when">2025.11~2026.04</span><span class="era-name">5장 · 하네스의 시대</span><span class="why">Effective harnesses for long-running agents · Harness design for long-running apps · Scaling Managed Agents</span></li>
  <li class="era"><span class="when">2026.01~11</span><span class="era-name">6장 · 측정하고 기억하기</span><span class="why">Demystifying evals · Quantifying infrastructure noise · The components of agent memory</span></li>
</ul>

## 2. 1장 · 패턴의 시대 (2024.12)

### 2.1 워크플로와 에이전트를 나누다

2024년 12월 19일에 나온 **Building effective agents**는 이후 모든 글의 출발점입니다. 당시에는 "에이전트"라는 말이 거의 모든 LLM 응용에 붙어 있었습니다. 이 글은 먼저 용어부터 정리했습니다.

- **워크플로(workflow):** LLM과 도구가 미리 정해진 코드 경로를 따라 움직이는 시스템
- **에이전트(agent):** LLM이 과정과 도구 사용을 스스로 정하는 시스템

그리고 둘 사이에 선을 그은 뒤, 꽤 김빠지는(그래서 오래 남은) 결론을 냈습니다. **대부분의 문제는 워크플로로 충분하다.**

### 2.2 다섯 가지 패턴과 하나의 루프

글의 본론은 실무에서 자주 보이는 워크플로 패턴 다섯 가지이고, 그 끝에 에이전트가 있습니다.

<figure class="fig"><div class="svg-wrap">{% include figures/patterns.svg %}</div>
<figcaption>그림 1. Building effective agents가 정리한 다섯 가지 워크플로 패턴과 에이전트. 원문 내용을 바탕으로 다시 그림.</figcaption></figure>

| 패턴 | 언제 쓰나 | 예시 |
|---|---|---|
| 프롬프트 체이닝 | 작업을 고정된 하위 단계로 깔끔하게 나눌 수 있을 때 | 개요 작성, 검사, 본문 작성을 차례로 |
| 라우팅 | 입력 유형마다 처리 방식이 확실히 다를 때 | 고객 문의를 환불, 기술, 일반으로 분류 |
| 병렬화 | 서로 독립된 하위 작업이 있거나, 여러 번 시도해 투표하고 싶을 때 | 코드 취약점을 여러 관점에서 동시에 점검 |
| 오케스트레이터-워커 | 하위 작업을 미리 알 수 없을 때 | 여러 파일을 함께 고쳐야 하는 코딩 작업 |
| 평가자-최적화 | 평가 기준이 분명하고 피드백으로 결과가 나아질 때 | 번역을 다듬는 반복 루프 |

표를 위에서 아래로 내려갈수록 LLM에게 넘기는 결정권이 커집니다. 그리고 표의 맨 아래보다 한 칸 더 내려간 곳, 과정 전체를 LLM이 정하는 자리에 에이전트가 있습니다.

### 2.3 에이전트-컴퓨터 인터페이스(ACI)

부록에는 짧지만 오래 남는 이야기가 있습니다. 사람에게 좋은 UI가 필요하듯, 에이전트에게는 좋은 **ACI(Agent-Computer Interface)**가 필요하다는 것입니다.

일화가 하나 나옵니다. SWE-bench용 에이전트를 만들 때 상대 경로 때문에 실수가 잦았습니다. 프롬프트로 타이르는 대신 **도구가 항상 절대 경로를 받도록 바꿨더니** 문제가 사라졌다고 합니다. 프롬프트가 아니라 도구를 고친 이 일화는, 돌아보면 2년 뒤 하네스 엔지니어링의 예고편이었습니다.

## 3. 2장 · 여럿이 함께 (2025.06)

### 3.1 리드 에이전트와 서브에이전트

반년 뒤인 2025년 6월, **How we built our multi-agent research system**은 Claude의 Research 기능 뒤에 있는 구조를 공개했습니다. 1장의 오케스트레이터-워커 패턴이 실제 제품으로 자란 모습입니다.

<figure class="fig"><div class="svg-wrap">{% include figures/multi-agent.svg %}</div>
<figcaption>그림 2. 리드 에이전트가 계획을 세워 서브에이전트를 병렬로 띄우고, 인용 에이전트가 출처를 연결하는 구조.</figcaption></figure>

흐름은 이렇습니다.

1. **리드 에이전트**(Claude Opus 4)가 질문을 분석해 계획을 세우고 메모리에 저장합니다.
2. **서브에이전트**(Claude Sonnet 4) 여러 개를 띄워, 각자 독립된 컨텍스트 창에서 병렬로 검색하게 합니다.
3. 결과가 모이면 리드가 종합합니다.
4. 마지막으로 **인용 에이전트**가 주장마다 출처를 붙입니다.

### 3.2 숫자로 본 멀티 에이전트

| 지표 | 내용 |
|---|---|
| 성능 | 내부 리서치 평가에서 Opus 4 단독보다 **90.2%** 향상 |
| 성능을 설명하는 요인 | BrowseComp에서 성능 차이의 **80%**를 토큰 사용량 하나로 설명 |
| 비용 | 에이전트는 채팅의 약 **4배**, 멀티 에이전트는 약 **15배** 토큰 사용 |
| 속도 | 복잡한 질문에서 병렬화로 조사 시간을 최대 **90%** 단축 |

여기서 눈여겨볼 건 두 번째 줄입니다. 멀티 에이전트가 잘하는 이유의 상당 부분은, 놀랍게도 **토큰을 더 많이 쓸 수 있다**는 데 있었습니다. 서브에이전트마다 자기 컨텍스트 창이 따로 있으니, 시스템 전체가 쓸 수 있는 "생각의 양"이 늘어나는 겁니다. 세 번째 줄의 15배라는 비용은 그 대가입니다.

### 3.3 위임하는 법을 가르쳐야 한다

처음부터 잘 된 것은 아닙니다. 초기 버전은 **간단한 질문에도 서브에이전트를 50개씩** 띄웠습니다.

그래서 리드에게 노력의 규모를 정하는 규칙을 명시적으로 가르쳤습니다. 단순한 사실 확인이면 에이전트 1개에 도구 호출 3~10번, 하는 식입니다. 결국 에이전트에게 일을 맡길 때도 **좋은 관리자처럼** 목표, 범위, 끝나는 조건을 분명히 넘겨줘야 한다는 이야기입니다.

## 4. 3장 · 컨텍스트와 도구 (2025.09)

2025년 9월에는 짧은 기간에 굵직한 글 세 편이 나왔습니다. 질문이 "어떤 구조로 짤까"에서 **"모델에게 무엇을 보여 줄까"**로 옮겨 가는 시기입니다.

### 4.1 도구는 계약이다 — Writing effective tools for agents

9월 11일 글은 도구를 **결정론적인 소프트웨어와 비결정론적인 에이전트 사이의 계약**으로 정의합니다. 흥미로운 건 도구를 만드는 과정에도 에이전트를 끌어들인다는 점입니다. 프로토타입을 만들고, 실제와 비슷한 과제로 평가하고, Claude Code에게 평가 기록을 분석시켜 도구를 고치게 하는 루프입니다.

글이 권하는 원칙은 다음과 같습니다.

- **도구는 적게, 대신 묶어서:** 일정 확인, 참석자 조회, 예약을 따로 두기보다 `schedule_event` 하나로
- **이름 공간(namespacing):** 서비스나 리소스별로 접두어를 붙여 헷갈리지 않게
- **쓸모 있는 정보만 반환:** 내부 ID보다 사람이 읽을 수 있는 이름을
- **응답 형식 선택지:** `response_format`으로 간결한 답과 자세한 답을 고르게
- **도구 설명도 프롬프트:** 도구 설명을 조금 고친 것만으로 SWE-bench Verified 성능이 눈에 띄게 올랐다고 합니다

### 4.2 프롬프트 엔지니어링 다음 — Effective context engineering

9월 29일의 **Effective context engineering for AI agents**는 이 시기를 대표하는 글입니다. 글은 **컨텍스트 엔지니어링(context engineering)**을 이렇게 정의합니다. "원하는 결과를 얻을 가능성이 가장 높은, **가장 작은 고신호(high-signal) 토큰 집합**을 고르는 일."

왜 "가장 작은"일까요? 글의 비유는 **어텐션 예산(attention budget)**입니다. 컨텍스트 창이 아무리 커져도 모델이 주의를 나눠 쓸 수 있는 양에는 한계가 있고, 토큰이 늘수록 정보를 정확히 떠올리는 능력이 떨어집니다. 글은 컨텍스트가 길어질수록 품질이 상하는 이 현상을 **context rot**이라고 부릅니다. 창이 크다고 다 채우면 오히려 손해라는 뜻입니다.

<figure class="fig"><div class="svg-wrap">{% include figures/context-budget.svg %}</div>
<figcaption>그림 3. 컨텍스트 창은 유한한 예산이다. 긴 작업에서 이 예산을 지키는 세 가지 전략.</figcaption></figure>

| 전략 | 방법 | 어울리는 작업 |
|---|---|---|
| 컴팩션(compaction) | 창이 차면 대화를 요약해 새 창에서 이어 감 | 대화가 길게 이어지는 작업 |
| 구조화된 노트 | 창 밖 파일에 진행 상황을 적고 필요할 때 다시 읽음 | 중간 목표가 분명한 반복 개발 |
| 서브에이전트 | 깊은 탐색은 따로 시키고 1~2천 토큰 요약만 받음 | 병렬 탐색이 필요한 리서치 |

이 글은 에이전트를 **"도구를 루프 안에서 자율적으로 쓰는 LLM"**이라고도 정의합니다. 1장의 정의를 한 문장으로 줄인 셈입니다.

### 4.3 Claude Code가 SDK가 되다 — Building agents with the Claude Agent SDK

같은 날 Claude Code SDK는 **Claude Agent SDK**로 이름을 바꿨습니다. 코딩 도구용으로 만든 하네스가 범용 에이전트 하네스로도 쓰인다는 선언입니다. 이 글은 에이전트의 일을 세 단계 루프로 설명합니다.

<figure class="fig"><div class="svg-wrap">{% include figures/agent-loop.svg %}</div>
<figcaption>그림 4. Claude Agent SDK 글이 제시한 에이전트 루프: 컨텍스트 수집, 행동, 검증, 반복.</figcaption></figure>

세 번째 단계인 검증에 관해서는 꽤 솔직하게 순위를 매깁니다.

1. **규칙 기반 검사**(린트 등): 가장 믿을 만함
2. **시각 피드백**(스크린샷을 찍어 확인): 그다음
3. **LLM 평가**: 상대적으로 덜 튼튼함

스스로 결과를 확인할 수 있어야 오래 일할 수 있다는 이 생각은, 5장에서 다시 주인공이 됩니다.

> **핵심:** 3장의 질문은 "무엇을 보여 줄까"였고, 답은 "적게, 하지만 신호가 강한 것만"이었습니다.

## 5. 4장 · 필요한 것만, 필요할 때 (2025.10~11)

3장이 **무엇을** 넣을지 물었다면, 4장은 **언제** 넣을지 묻습니다. 답은 **점진적 공개(progressive disclosure)** — 처음에는 목차만 보여 주고 내용은 필요할 때 펼치는 방식 — 입니다.

### 5.1 Agent Skills (2025.10.16)

**Equipping agents for the real world with Agent Skills**가 소개한 스킬은 생각보다 단순합니다. `SKILL.md` 파일 하나가 든 **폴더**입니다. 파일 맨 위에 `name`과 `description`을 적고, 아래에 절차를 쓰고, 필요하면 스크립트나 참고 문서를 옆에 둡니다.

<figure class="fig"><div class="svg-wrap">{% include figures/skills.svg %}</div>
<figcaption>그림 5. Agent Skills의 3단계 점진적 공개. 위 단계만 항상 컨텍스트에 있고, 아래 단계는 필요할 때 불러온다.</figcaption></figure>

핵심은 읽는 순서에 있습니다. 에이전트는 처음에 스킬의 **이름과 한 줄 설명만** 압니다. 작업과 관련 있어 보이면 그때 `SKILL.md` 본문을 읽고, 더 필요하면 딸린 파일을 엽니다. 그래서 스킬을 수십 개 설치해도 컨텍스트는 거의 늘지 않습니다.

도서관 서가를 떠올리면 쉽습니다. 책등의 제목만 훑다가, 필요한 책만 꺼내 펼치는 것과 같습니다(해설용 비유).

이 형식은 2025년 12월 **오픈 표준**으로 공개되어 Claude 바깥의 에이전트에서도 쓸 수 있게 됐습니다.

### 5.2 Code execution with MCP (2025.11.04)

MCP(Model Context Protocol)로 도구를 연결하는 일이 흔해지자 새 문제가 생겼습니다. 연결한 서버가 많을수록 **모든 도구 정의가 처음부터 컨텍스트를 차지**하고, 도구가 돌려준 중간 결과도 전부 모델을 거쳐 갑니다.

이 글의 제안은 발상의 전환입니다. MCP 서버를 도구 목록 대신 **코드 파일 트리**로 보여 주자는 것입니다. 에이전트는 `servers/google-drive/getDocument.ts` 같은 파일을 필요할 때만 열어 보고, 도구 호출과 데이터 가공은 코드 안에서 처리합니다.

<figure class="fig"><div class="svg-wrap">{% include figures/mcp-tokens.svg %}</div>
<figcaption>그림 6. Google Drive 회의록을 Salesforce로 옮기는 예시에서 토큰 사용량이 약 15만에서 2천으로 줄었다(98.7% 감소).</figcaption></figure>

예를 들어 1만 행짜리 스프레드시트를 걸러야 한다고 해 보겠습니다. 1만 행을 모델에게 보여 줄 필요가 있을까요? 없습니다. **코드로 거르고 남은 다섯 줄만** 보여 주면 됩니다. 덤으로, 모델이 보기 전에 개인 정보를 가릴 수도 있습니다.

### 5.3 Advanced tool use (2025.11.24)

같은 달 Claude 개발자 플랫폼에 고급 도구 사용 기능이 들어왔습니다. 도구 정의를 미리 다 싣지 않고 **필요할 때 검색해 불러오는 도구 검색**과, **코드로 도구를 호출하는 방식**을 API에서 지원하기 시작했습니다. 앞의 두 글이 말한 원칙이 제품 기능이 된 것입니다.

> **핵심:** 4장을 한 줄로 줄이면, 컨텍스트에는 목차만 두고 본문은 필요할 때 펼친다는 것입니다.

## 6. 5장 · 하네스의 시대 (2025.11~2026.04)

이제 에이전트는 몇 분이 아니라 **몇 시간, 며칠씩** 일하기 시작합니다. 그러자 질문도 바뀝니다. 컨텍스트 창이 여러 번 바뀌어도 일을 이어 가게 하려면 어떻게 해야 할까?

### 6.1 Effective harnesses for long-running agents (2025.11.26)

긴 작업은 여러 세션으로 나뉘고, 새 세션은 이전 세션을 기억하지 못합니다. **교대 근무자가 인수인계 없이 출근하는 것**과 같습니다. 어디까지 했는지, 무엇이 망가져 있는지 모른 채 일을 시작하는 셈입니다.

<figure class="fig"><div class="svg-wrap">{% include figures/long-running.svg %}</div>
<figcaption>그림 7. 초기화 에이전트가 작업 환경을 만들고, 코딩 에이전트는 세션마다 기록을 읽고 기능 하나씩 진행한다.</figcaption></figure>

글의 해법은 역할을 둘로 나누는 것입니다.

- **초기화 에이전트:** 첫 세션에서 한 번만 일합니다. 실행 스크립트(`init.sh`), 진행 기록(`claude-progress.txt`), 첫 git 커밋, 그리고 **200개가 넘는 기능 목록**을 만듭니다. 기능 목록은 항목마다 `passes: false`가 붙은 JSON입니다.
- **코딩 에이전트:** 이후 모든 세션에서 기록과 git 로그를 읽고, **기능 하나만** 골라 구현하고, 브라우저로 직접 테스트한 뒤, 커밋하고 기록을 갱신합니다.

작은 디테일 하나가 재미있습니다. 기능 목록을 Markdown 대신 JSON으로 만든 이유는, 모델이 **JSON 파일을 함부로 고치거나 지우는 일이 덜하기** 때문이라고 합니다.

이 구조가 막으려는 실패는 세 가지입니다.

1. 한 번에 다 만들려다 망가뜨리기
2. 덜 끝났는데 끝났다고 선언하기
3. 테스트 없이 완료 표시하기

어디서 많이 본 목록 아닌가요? 사람 개발팀이 저지르는 실수와 똑같습니다.

### 6.2 Harness design for long-running application development (2026.03.24)

넉 달 뒤의 이 글은 한 걸음 더 나갑니다. 생성기와 평가기가 서로 겨루는 구조에서 출발해 **기획자, 생성기, 평가기** 세 에이전트 구조로 발전시킵니다. 스프린트를 시작하기 전에 생성기와 평가기가 "이번에 무엇을 만들고 어떻게 검사할지"를 **계약처럼 합의**하는 것도 특징입니다.

| | 단독 실행 | 전체 하네스 |
|---|---|---|
| 시간 | 약 20분 | 약 6시간 |
| 비용 | 약 9달러 | 약 200달러 |

비용은 **20배가 넘지만**, 그만큼 훨씬 큰 작업을 끝까지 해낼 수 있었습니다.

그런데 이 글에서 가장 눈여겨볼 대목은 마지막 관찰입니다. 더 좋은 모델이 나오자 **스프린트 구조가 필요 없어져 걷어 냈다**는 것입니다. 하네스의 부품 하나하나에는 "모델이 이것은 못 한다"는 가정이 들어 있습니다. 그러니 모델이 좋아지면, 그 가정부터 다시 시험해야 합니다.

### 6.3 Scaling Managed Agents (2026.04.08)

에이전트를 대규모로 운영하려면 구조도 달라져야 합니다. 이 글은 에이전트를 세 부분으로 나눠 서로 독립적으로 만듭니다.

<figure class="fig"><div class="svg-wrap">{% include figures/managed-agents.svg %}</div>
<figcaption>그림 8. Managed Agents는 세션(기록), 하네스(뇌), 샌드박스(손)를 분리했다.</figcaption></figure>

- **세션:** 추가만 가능한 이벤트 로그. 무슨 일이 있었는지의 원본입니다.
- **하네스(뇌):** Claude를 부르는 루프. 언제든 세션 로그를 읽고 깨어나 이어 갈 수 있습니다.
- **샌드박스(손):** 코드가 실제로 실행되는 환경. 고장 나면 버리고 새로 띄웁니다.

뇌와 손을 떼어 놓자 두 가지 이득이 생겼습니다. 하나는 **보안**입니다. 자격 증명을 샌드박스 밖에 둘 수 있습니다. 다른 하나는 **속도**입니다. 샌드박스를 꼭 필요할 때만 붙이게 되면서, 첫 토큰이 나오기까지의 시간이 중앙값(p50) 기준 약 **60%**, 느린 쪽 5%(p95) 기준 **90% 넘게** 줄었다고 합니다.

## 7. 6장 · 측정하고 기억하기 (2026.01~11)

에이전트가 오래, 많이 일하게 되자 두 질문이 남습니다. **잘하고 있는지 어떻게 아는가.** 그리고 **배운 것을 어떻게 남기는가.**

### 7.1 Demystifying evals for AI agents (2026.01.09)

이 글은 에이전트 평가의 용어부터 정리합니다. 과제(task), 시도(trial), 채점기(grader), 기록(transcript), 결과(outcome). 그중 실무에 가장 쓸모 있는 구분은 **pass@k와 pass^k**입니다.

| 지표 | 뜻 | 한 번 성공률 75%, 3번 시도일 때 |
|---|---|---|
| pass@k | k번 중 한 번이라도 성공 | 약 98% |
| pass^k | k번 모두 성공 | 약 42% |

같은 에이전트인데 숫자가 **두 배 넘게** 차이 납니다. 사용자가 매번 믿고 맡겨야 하는 제품이라면, 봐야 할 숫자는 pass^k입니다.

조언도 현실적입니다.

- 실제 실패 사례에서 **과제 20~50개로** 시작할 것
- 정해진 경로 대신 **결과를** 채점할 것
- 무엇보다 **기록을 직접 읽을** 것

채점기의 버그를 고쳤더니 같은 모델의 점수가 **42%에서 95%로** 바뀐 사례도 나옵니다. 점수가 낮을 때는 모델보다 채점 기준을 먼저 의심해 볼 만합니다.

### 7.2 Quantifying infrastructure noise (2026.02.05)

한 달 뒤의 이 글은 더 불편한 사실을 보여 줍니다. 같은 모델, 같은 과제라도 **컨테이너에 준 CPU와 메모리에 따라** Terminal-Bench 2.0 점수가 최대 **6%p** 달라졌습니다. 그래서 설정을 공개하지 않은 리더보드에서는 **3%p 이하의 차이를 의심하라**고 권합니다.

에이전트 점수는 모델만의 점수가 아닙니다. **모델과 하네스와 인프라를 합친** 점수입니다.

### 7.3 The components of agent memory (2026.11.06)

이번 달에 나온 이 글이 연대기의 가장 최근 글입니다. 글은 에이전트 메모리를 계층으로 나눕니다.

<figure class="fig"><div class="svg-wrap">{% include figures/memory.svg %}</div>
<figcaption>그림 9. 에이전트 메모리의 계층. 아래로 갈수록 크고 원본에 가깝고, 위로 갈수록 작고 정제되어 있다. 드리밍은 아래에서 위로 정보를 끌어올린다.</figcaption></figure>

가장 눈에 띄는 개념은 **드리밍(dreaming)**입니다. 에이전트가 일하지 않는 시간에 지난 기록을 다시 읽고, 틀린 기억을 고치고, 흩어진 메모를 정리하고, 중요한 것을 위 계층으로 올리는 오프라인 과정입니다. 사람이 자는 동안 기억을 정리한다는 이야기와 닮았습니다.

글에 실린 사례도 있습니다. 같은 게임을 플레이한 두 실행을 비교하면, **메모 파일을 400개 넘게** 남긴 쪽은 배지를 하나 얻었고, **아홉 개 남짓만** 남긴 쪽은 넷을 얻었습니다. 두 실행은 모델 세대도 달라서 메모리만의 효과라고 할 수는 없습니다. 그래도 많이 적는 것보다 **잘 정리하는 것**이 중요하다는 방향은 분명합니다.

2년 전 "단순하게 시작하라"고 했던 회사가, 이제는 에이전트에게 **잘 잊는 법**을 가르치고 있습니다.

## 8. 정리

### 8.1 질문은 이렇게 바뀌었다

| 시기 | 그때의 질문 | 그때의 답 |
|---|---|---|
| 2024.12 | 어떤 구조로 짤까? | 가장 단순한 패턴부터. 필요할 때만 에이전트 |
| 2025.06 | 어떻게 나눠 일할까? | 리드와 서브에이전트, 독립된 컨텍스트 |
| 2025.09 | 무엇을 보여 줄까? | 가장 작은 고신호 토큰 집합, 좋은 도구 |
| 2025.10~11 | 언제 보여 줄까? | 목차만 두고 필요할 때 펼치기 |
| 2025.11~2026.04 | 어떻게 오래 일하게 할까? | 인수인계 파일, 기능 단위 진행, 뇌와 손의 분리 |
| 2026.01~11 | 어떻게 재고 기억할까? | pass^k, 인프라 통제, 메모리 계층과 드리밍 |

### 8.2 2년 동안 바뀌지 않은 것

질문은 여섯 번 바뀌었지만, 밑에 깔린 원칙은 거의 그대로입니다.

1. **단순하게 시작한다.** 첫 글의 조언은 마지막 하네스 글에서 "모델이 좋아지면 부품을 걷어 내라"는 말로 돌아옵니다.
2. **컨텍스트를 아껴 쓴다.** 서브에이전트, 컴팩션, 스킬, 코드 실행, 메모리 계층은 모두 같은 문제에 대한 서로 다른 답입니다.
3. **검증 루프를 설계한다.** 평가자-최적화 패턴, SDK의 검증 단계, 하네스의 브라우저 테스트, 평가 글까지 같은 이야기를 합니다. 스스로 확인하지 못하는 에이전트는 오래 일하지 못합니다.

이 흐름을 한 문장으로 줄이면 이렇습니다. 에이전트 엔지니어링의 무게가 **모델에게 무엇을 말할지**에서 **모델이 일할 환경을 어떻게 만들지**로 옮겨 왔습니다. 프롬프트는 여전히 중요하지만, 이제는 도구, 파일, 평가, 기억과 함께 설계하는 부품 가운데 하나입니다.

그렇다면 다음 2년의 질문은 무엇일까요? 지금 흐름이라면, 아마 메모리를 두고 쓰일 것입니다.

## 참고문헌

모두 Anthropic Engineering 블로그의 글입니다. 날짜는 게시일 기준입니다.

1. [Building effective agents](https://www.anthropic.com/engineering/building-effective-agents) (2024.12.19)
2. [How we built our multi-agent research system](https://www.anthropic.com/engineering/multi-agent-research-system) (2025.06.13)
3. [Writing effective tools for AI agents — with agents](https://www.anthropic.com/engineering/writing-tools-for-agents) (2025.09.11)
4. [Effective context engineering for AI agents](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents) (2025.09.29)
5. [Building agents with the Claude Agent SDK](https://www.anthropic.com/engineering/building-agents-with-the-claude-agent-sdk) (2025.09.29)
6. [Equipping agents for the real world with Agent Skills](https://www.anthropic.com/engineering/equipping-agents-for-the-real-world-with-agent-skills) (2025.10.16)
7. [Code execution with MCP: Building more efficient agents](https://www.anthropic.com/engineering/code-execution-with-mcp) (2025.11.04)
8. [Introducing advanced tool use on the Claude Developer Platform](https://www.anthropic.com/engineering/advanced-tool-use) (2025.11.24)
9. [Effective harnesses for long-running agents](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents) (2025.11.26)
10. [Demystifying evals for AI agents](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents) (2026.01.09)
11. [Quantifying infrastructure noise in agentic coding evals](https://www.anthropic.com/engineering/infrastructure-noise) (2026.02.05)
12. [Harness design for long-running application development](https://www.anthropic.com/engineering/harness-design-long-running-apps) (2026.03.24)
13. [Scaling Managed Agents: Decoupling the brain from the hands](https://www.anthropic.com/engineering/managed-agents) (2026.04.08)
14. [The components of agent memory](https://www.anthropic.com/engineering/components-of-agent-memory) (2026.11.06)

*이 글의 그림은 모두 원문 내용을 바탕으로 직접 다시 그렸습니다. 3번 글의 제목에 있는 대시는 원제 그대로입니다.*
