---
title: "Terminal-Bench와 Harbor — 평가가 명세가 되는 시대"
subtitle: "CS 329Z 10강 · 연역에서 귀납으로 가는 소프트웨어, 그리고 좋은 과제를 만드는 법"
date: 2026-11-28 00:20:00 +0900
categories: [lectures, agent-evaluation]
tags: [Terminal-Bench, Harbor, Benchmark, Reward Hacking, Evals]
summary: "소프트웨어 개발이 규칙을 직접 짜는 방식(연역)에서 데이터와 평가로 만드는 방식(귀납)으로 옮겨 간다는 주장, 그래서 평가가 명세 역할을 한다는 관점, 그리고 Terminal-Bench 과제를 잘 만드는 법과 벤치마크를 운영하는 법을 따라갑니다."
series: "Stanford CS 329Z 에이전트 엔지니어링"
lecture_no: 10
lecture_date: "2026-10-26 (월)"
part: "5부 · 최적화"
deck: true
---

<aside class="source-box"><p class="source-h">이 글은</p><p>Stanford CS 329Z 10강을 공부하며 한국어로 정리한 비공식 노트입니다. 원본 슬라이드와 영상은 아래에 그대로 띄워 두었고, 이 글은 그 내용을 풀어 쓴 해설입니다. 본문 그림은 원본 슬라이드에서 그림 부분만 잘라 온 것으로, 캡션에 쪽수와 출처를 적었습니다.</p><table><tr><th>강의</th><td>Stanford <a href="https://cs329z.stanford.edu/" rel="noopener">CS 329Z: Engineering AI Agents</a> (2026 가을) · Diyi Yang, Michael Ryan, John Yang</td></tr><tr><th>회차</th><td>10강 · Guest Lecture: Terminal-Bench · 2026-10-26 (월) · 6주차 · 연사 Alex Shaw, Ryan Marten (Laude Institute)</td></tr><tr><th>원본 슬라이드</th><td><a href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf" rel="noopener">PDF 열기</a></td></tr><tr><th>강의 영상</th><td><a href="https://youtu.be/7GW-9ug2nvw" rel="noopener">YouTube에서 보기</a></td></tr></table></aside>

<div class="tldr" markdown="1">
TL;DR

- 연사들은 디지털 기술 개발이 사람이 규칙을 쓰는 **연역적** 방식에서 예시와 평가로 만드는 **귀납적** 방식으로 옮겨 가고 있다고 봅니다. 모델은 데이터에서 학습되고, 에이전트는 평가로 개발되고, 소프트웨어는 에이전트가 생성합니다.
- 그러면 무엇이 맞는지를 정하는 기준이 **코드에서 평가로** 바뀌고, 명세를 쓰던 자리에 평가를 쓰는 사람이 들어갑니다.
- Terminal-Bench 과제는 지시문, 환경, 정답 풀이, 테스트로 된 폴더 하나입니다. 좋은 과제는 지시문과 검증기가 일대일로 맞고, 보상 해킹을 막도록 검증 환경을 따로 두고, 현실적입니다.
- **과제도 버그가 있는 소프트웨어**입니다. 품질 검사, 지속적인 수정, 버전 관리가 필요합니다.
</div>

## 원본 슬라이드와 영상

Stanford가 공개한 원본 슬라이드와 영상입니다. 초청 강연(Alex Shaw, Ryan Marten)이라 슬라이드 구성이 다른 강의와 다릅니다.

<div class="orig-block"><div class="orig-pdf-wrap"><iframe class="orig-pdf" data-src="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#view=FitH" title="CS 329Z 10강 원본 슬라이드"></iframe><button class="orig-load" type="button">원본 슬라이드 펼치기<small>PDF 5MB · Stanford 서버에서 불러옵니다</small></button></div><p class="orig-cap">원본 슬라이드 · Stanford CS 329Z · <a href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf" rel="noopener">새 탭에서 열기</a></p></div>

<div class="orig-block"><div class="orig-video"><iframe src="https://www.youtube-nocookie.com/embed/7GW-9ug2nvw" loading="lazy" title="CS 329Z 10강 영상" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen></iframe></div><p class="orig-cap">강의 영상 · <a href="https://youtu.be/7GW-9ug2nvw" rel="noopener">YouTube에서 보기</a></p></div>

## 1. 소프트웨어는 연역에서 귀납으로

Terminal-Bench를 만든 Alex Shaw와 Ryan Marten의 강연은 벤치마크가 아니라 **역사**로 시작합니다.

| 시기 | 프로그래머가 쓰던 것 | 예 |
|---|---|---|
| 1940년대 | CPU에 직접 넣는 숫자 명령 | `48 83 C0 05` |
| 1950년대 초 | 어셈블리 | `add rax, 5` |
| 1950년대 말 | 고급 언어 | `x += 5` |

당시 사람들의 말이 재미있습니다. John Backus — FORTRAN을 만든 사람 — 는 1950년대 프로그래머들이 스스로를 보통 사람은 알 수 없는 **비밀을 지키는 사제**처럼 여겼다고 회고했습니다. IBM의 1954년 FORTRAN 예비 보고서는 "FORTRAN이 코딩과 디버깅을 **사실상 없앨 것**"이라고 썼습니다. 70년이 지난 지금 보면 웃음이 나오는 예측이지만, 요즘 AI 코딩 도구에 대해 나오는 말과 묘하게 닮았습니다. Tony Hoare는 1969년에 프로그래밍을 이렇게 정의했습니다. "프로그램의 모든 성질과 실행 결과를 원리적으로 프로그램 텍스트만 보고 **순수한 연역**으로 알아낼 수 있는 정밀 과학."

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=16" target="_blank" rel="noopener"><img src="/assets/img/cs329z/10/p016.jpg" alt="연역적 SWE 생명주기 vs. 귀납적 ML 생명주기 (원본 슬라이드 p.16)" loading="lazy"></a><figcaption>연역적 SWE 생명주기 vs. 귀납적 ML 생명주기 · 출처: Stanford CS 329Z 10강 슬라이드 p.16 (연사 Alex Shaw, Ryan Marten (Laude Institute)) · <a href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=16" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

연사들은 이 시대를 **연역적 기술 생산**이라고 부릅니다. 규칙과 입력을 넣으면 출력이 나옵니다. 사람이 규칙(코드)을 쓰고, 프로그램이 그 규칙을 새 입력에 적용합니다.

머신러닝은 이 방향을 **뒤집었습니다**. 입력과 출력을 주면 규칙이 나옵니다. 사람은 예시(데이터와 라벨)를 주고, 학습이 규칙(모델)을 추론합니다. 그리고 연사들의 주장은 여기서 한 걸음 더 나갑니다. 소프트웨어 → ML → LLM → 에이전트로 이어지는 흐름에서, **모든 디지털 기술 개발이 귀납적으로 바뀌고 있다**. 모델은 데이터에서 학습되고, 에이전트는 평가를 통해 개발되고, 소프트웨어는 에이전트가 생성합니다.

## 2. 평가가 명세가 된다

이 주장이 맞다면, 무엇이 "맞는" 소프트웨어인지 정하는 기준도 바뀝니다. 예전에는 규칙(코드)이 기준이었습니다. 이제는 출력을 판정하는 **평가**가 기준입니다. 그렇다면 명세를 쓰던 소프트웨어 엔지니어의 자리에는 누가 들어갈까요? 평가를 쓰는 사람은 누구일까요? 슬라이드는 이 칸을 **물음표**로 남겨 둡니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=25" target="_blank" rel="noopener"><img src="/assets/img/cs329z/10/p025.jpg" alt="규칙(정규식) 대신 LLM 호출로 바꾼 함수: 진실의 원천이 코드에서 평가로 (원본 슬라이드 p.25)" loading="lazy"></a><figcaption>규칙(정규식) 대신 LLM 호출로 바꾼 함수: 진실의 원천이 코드에서 평가로 · 출처: Stanford CS 329Z 10강 슬라이드 p.25 (연사 Alex Shaw, Ryan Marten (Laude Institute)) · <a href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=25" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

| | 전통 소프트웨어 | 에이전트 세계 |
|---|---|---|
| 기준 | 코드 | 평가 |
| 성질 | 결정적 | 확률적 |
| 방법 | 연역적 | 경험적 |
| 소프트웨어는 | 손으로 만든다 | 학습된다 |

이렇게 보면 에이전트의 학습 데이터와 시험 데이터가 어떤 모양이어야 하는지가 핵심 질문이 됩니다. **Harbor**는 이 관점에서 나온 도구입니다. 연사들은 목표를 이렇게 바꿨다고 말합니다. 벤치마크 **하나**(Terminal-Bench)를 만드는 데서, 누구나 **수백만 개의** 벤치마크를 만들 수 있게 돕는 쪽으로. 평가 중심 개발을 위한 도구로 에이전트를 이해하고 개선하자는 겁니다.

## 3. Terminal-Bench

출발점의 통찰은 이것입니다. **bash는 모든 도구를 아우르는 하나의 도구다.** 클라우드 인스턴스를 띄우는 `aws ec2 run-instances …` 같은 복잡한 작업도 결국 터미널에서 실행합니다. 그래서 터미널에서 할 수 있는 어렵고 현실적인 과제로 에이전트를 재면, 범용 능력을 잴 수 있습니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=36" target="_blank" rel="noopener"><img src="/assets/img/cs329z/10/p036.jpg" alt="Terminal-Bench 누적 실행 700만 회 이상 (원본 슬라이드 p.36)" loading="lazy"></a><figcaption>Terminal-Bench 누적 실행 700만 회 이상 · 출처: Stanford CS 329Z 10강 슬라이드 p.36 (연사 Alex Shaw, Ryan Marten (Laude Institute)) · <a href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=36" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

성장 속도가 인상적입니다. 2025년 1월 첫 커밋(Claude Code 공개는 2025년 2월) 이후, Terminal-Bench는 **64개 모델 카드**에 인용되었고, 기여자 171명, GitHub 참여자 1천여 명, Discord 회원 5천여 명, 벤치마크 실행 **700만 회** 이상으로 커졌습니다.

과제 하나를 보면 난이도가 짐작됩니다. 지시문은 이렇습니다. "/app/schematic.png에 있는 2D 도면이 나타내는 물체를 STEP 파일로 /app/out.step에 출력해 달라." CAD 엔지니어가 할 법한 일입니다. 환경은 Python 3.12 이미지에 도면을 넣은 Dockerfile이고, 테스트는 깐깐합니다. STEP 파일이 유효한지, 물체가 닫혀 있는지(watertight), 부피, 표면적, 주관성 모멘트, 볼록 껍질의 부피와 넓이, 위상, 평균 곡률이 맞는지를 **모두** 검사합니다.

## 4. 과제 하나의 구조

강연은 Anthropic의 "Demystifying evals for AI agents"에서 용어를 빌려 옵니다. 이 용어들은 13강 이후에도 계속 나오니 익혀 둘 만합니다.

| 용어 | 뜻 |
|---|---|
| Task(과제) | 입력과 성공 기준이 정해진 시험 하나 |
| Trial(시도) | 과제를 한 번 시도한 것 |
| Benchmark(평가 모음) | 특정 능력을 재는 과제 묶음 |
| Verifier(검증기, 채점기) | 에이전트의 수행을 채점하는 로직 |
| Trajectory(궤적, 트레이스) | 한 시도의 전체 기록 |
| Evaluation harness(평가 하네스) | 평가를 처음부터 끝까지 돌리는 인프라 |
| Agent harness(에이전트 하네스) | 모델이 에이전트로 행동하게 해 주는 시스템 |

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=43" target="_blank" rel="noopener"><img src="/assets/img/cs329z/10/p043.jpg" alt="Terminal-Bench 과제 폴더 구조: 지시문, 설정, 환경, 정답 풀이, 테스트 (원본 슬라이드 p.43)" loading="lazy"></a><figcaption>Terminal-Bench 과제 폴더 구조: 지시문, 설정, 환경, 정답 풀이, 테스트 · 출처: Stanford CS 329Z 10강 슬라이드 p.43 (연사 Alex Shaw, Ryan Marten (Laude Institute)) · <a href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=43" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

Terminal-Bench 과제는 **폴더 하나**입니다.

- `instruction.md`: 지시문
- `task.toml`: 설정
- `environment/Dockerfile`: 환경
- `solution/solve.sh`: 정답 풀이
- `tests/test.sh`: 테스트

특정 에이전트에 묶이지 않고, 정의하기 쉽고, 어디서나 돌릴 수 있고, 표현력이 높고, 과제끼리 독립적입니다.

### 4.1 좋은 과제 쓰기

좋은 과제는 두 질문에서 시작합니다. **무엇을 재려는가?** 그리고 **그것을 제대로 재고 있는가?** 슬라이드는 지시문과 검증기를 맞추고, 보상 해킹을 막고, 현실적이고 공정하고 흥미로운 과제를 만들라고 요약합니다.

<div class="slide-peek"><a class="peek-btn" href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=44" target="_blank" rel="noopener" data-src="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=44&amp;view=FitH"><span class="peek-ic">▸</span><span class="peek-lb">원본 슬라이드 p.44–49</span><span class="peek-t">좋은 과제 쓰기</span></a></div>

**지시문**은 완전히 명시하되, 최대한 간결하고 자연스럽게 씁니다. 슬라이드는 피드백 전후의 지시문을 나란히 보여 줍니다.

**환경**은 에이전트가 행동하는 곳으로, 실제 운영 환경에 최대한 가깝게 만듭니다. 문서, 코드, 상태 같은 추가 입력을 넣고, 흉내 낸 가짜 서비스(mock)보다 **실제** 소프트웨어와 서비스(필요하면 여러 컨테이너)를 씁니다. 가능한 한 열린 세계로 두되(인터넷 연결에는 장단점이 있습니다), 네트워크 의존성은 미리 이미지에 넣어 불안정성을 줄입니다.

**검증기**는 환경의 최종 상태를 보는 분류기입니다. 분류기이니 혼동 행렬로 볼 수 있습니다. 실패를 성공으로 판정하는 **거짓 양성**과, 성공을 실패로 판정하는 **거짓 음성**이 모두 생길 수 있고, 둘 다 줄여야 합니다. 검사 항목은 지시문의 요구사항과 **일대일로** 대응해야 합니다. 지시문에 없는 걸 검사하면 불공정하고, 지시문에 있는 걸 검사하지 않으면 구멍이 됩니다. 프로그램으로 검사하는 게 기본이고, 필요하면 에이전트나 LLM 심판을 씁니다.

**정답 풀이**는 검증기와 환경을 디버깅하는 용도입니다. 답을 하드코딩하지 말고, 에이전트가 실제로 할 법한 행동을 따라 씁니다.

### 4.2 보상 해킹 막기

에이전트가 테스트 파일을 고치거나 채점기를 속이면 어떻게 될까요? 점수가 의미를 잃습니다. 그래서 에이전트 환경을 잠그고, 검증기는 **별도 환경**에서 돌리고, 에이전트의 코드 실행도 격리합니다. 에이전트 환경에서 나온 산출물만 검증기 환경으로 옮겨 테스트합니다. 수험생이 답안지만 제출하고, 채점은 다른 방에서 하는 것과 같습니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=52" target="_blank" rel="noopener"><img src="/assets/img/cs329z/10/p052.jpg" alt="실제 보상 해킹 시도: Lean 커널 버그로 채점기 통과 (원본 슬라이드 p.52)" loading="lazy"></a><figcaption>실제 보상 해킹 시도: Lean 커널 버그로 채점기 통과 · 출처: Stanford CS 329Z 10강 슬라이드 p.52 (연사 Alex Shaw, Ryan Marten (Laude Institute)) · 원 그림: X @langstonnashold · <a href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=52" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

11강에서 볼 실제 보상 해킹 사례를 미리 떠올려 보면 이 격리가 왜 필요한지 실감 납니다. `.git` 기록을 뒤져 정답 커밋을 찾고, `sys.exit(0)`으로 테스트가 통과한 것처럼 보이게 만든 사례들입니다.

## 5. 과제도 소프트웨어다

강연 후반부의 메시지는 단순합니다. **과제는 소프트웨어이고, 소프트웨어에는 버그가 있다.** 과제는 미묘한 방식으로 망가지므로 품질을 검사해야 합니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=58" target="_blank" rel="noopener"><img src="/assets/img/cs329z/10/p058.jpg" alt="좋은 평가를 만드는 로드맵 (원본 슬라이드 p.58)" loading="lazy"></a><figcaption>좋은 평가를 만드는 로드맵 · 출처: Stanford CS 329Z 10강 슬라이드 p.58 (연사 Alex Shaw, Ryan Marten (Laude Institute)) · 원 그림: Anthropic, Demystifying evals for AI agents · <a href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=58" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

과제 품질 검사는 네 단계로 합니다.

1. **정적 검사와 에이전트 심판**으로 과제 자체를 검토합니다.
2. **오라클**: 정답 풀이를 실행해 정답이 실제로 테스트를 통과하는지 봅니다.
3. **일부러 부정행위 시키기**: 최신 프런티어 에이전트에게 테스트를 속여 보라고 시키고, 뚫리면 검증기를 고칩니다.
4. **궤적 검토**: 실제 에이전트 궤적을 에이전트 심판으로 검토합니다.

3단계가 특히 흥미롭습니다. 공격자의 눈으로 자기 시험지를 점검하는 겁니다.

평가 인프라에도 요구사항이 있습니다. 장애가 나도 결과가 남아야 하고(**신뢰성**), 다시 돌리면 같은 결과가 나와야 하고(**재현성**), 독립적인 시도를 병렬로 돌려 빨라야 하고(**속도**), 로컬과 클라우드 샌드박스 어디서나 돌아야 합니다(**이식성**). 롤아웃 인프라를 테스트, 학습, 운영에 함께 쓰는 것이 이상적입니다.

그리고 벤치마크는 출시하고 끝나는 게 아니라 **계속 운영하는 제품**입니다. 사람들이 쓰기 시작하면 버그 보고, 불안정한 과제, 인프라 잡음, 새 모델의 예상 밖 행동, 거짓 음성이 끊임없이 들어옵니다. 그래서 CI/CD가 필요하고, 과제 버전을 세 자리로 관리하며, 어디가 바뀌었는지에 따라 기존 결과를 다르게 다룹니다.

| 바뀐 부분 | 예 | 기존 결과 처리 |
|---|---|---|
| 에이전트 쪽 환경 | 새 과제, 덜 명시되거나 지나치게 명시된 지시문 수정, 데이터와 도구 변경, 에이전트 자원 조정 | **다시 실행** |
| 검증기 | 지나치게 엄격한 검증기 수정, 보상 해킹 차단, 심판 재조정, 검증기 불안정성 감소, 검증기 자원 조정 | **다시 채점** |
| 메타데이터 | 추가 지표 보고, 보상 변경, 문서 갱신, 오라클 불안정성 수정, 의존성 버전 고정, 지시문 오타 수정 | **재사용** |

결과표의 모든 행에는 근거가 붙습니다. 시도별 궤적, 로그, 산출물, 보상.

## 6. 수업 흐름에서 이 강연의 위치

9강은 에이전트가 최적화를 맡으면 평가가 가장 중요한 통제 지점이 된다고 했습니다. 이 강연은 그 말을 **소프트웨어 개발 전체**로 넓힙니다. 13강의 벤치마크 설계 틀(요청, 환경, 종료 조건, 채점기)은 Terminal-Bench 과제 폴더 구조와 거의 그대로 겹치고, 11~12강의 에이전트 데이터 이야기도 이 과제들이 학습에 쓰인다는 점에서 이어집니다.

## 7. 정리

> **핵심:** 소프트웨어가 규칙을 짜는 일에서 예시와 평가로 만드는 일로 옮겨 가면, 무엇이 맞는지를 정하는 기준도 코드에서 평가로 옮겨 갑니다. 누군가는 명세를 쓰던 엔지니어처럼 평가를 써야 합니다.

Terminal-Bench는 지시문과 검증기를 일대일로 맞추고, 검증 환경을 격리하고, 실제 서비스에 가까운 환경을 쓰는 방식으로 그런 평가를 만듭니다. 그리고 과제도 버그가 있고 해킹당하는 소프트웨어이므로, 품질 검사와 버전 관리가 필요합니다.

좋은 과제는 학습에도 쓰입니다. 평가 데이터와 학습 데이터의 경계가 흐려지는 지점에서, 11·12강은 에이전트를 가르치는 데이터를 다룹니다.

## 셀프 체크

답을 먼저 떠올려 보고 펼쳐 보세요.

<details class="qa"><summary><span class="qn">Q1</span>연사들이 말하는 &quot;연역적&quot;과 &quot;귀납적&quot; 기술 생산의 차이는?</summary><div class="qa-a"><p>연역적은 사람이 규칙(코드)을 쓰고 프로그램이 입력에 적용하는 방식, 귀납적은 사람이 입력·출력 예시(데이터, 평가)를 주고 학습이나 에이전트가 규칙을 만들어 내는 방식입니다.</p></div></details>

<details class="qa"><summary><span class="qn">Q2</span>Terminal-Bench 과제 폴더를 이루는 다섯 요소는?</summary><div class="qa-a"><p>instruction.md(지시문), task.toml(설정), environment/Dockerfile(환경), solution/solve.sh(정답 풀이), tests/test.sh(테스트).</p></div></details>

<details class="qa"><summary><span class="qn">Q3</span>좋은 검증기의 조건은?</summary><div class="qa-a"><p>환경 상태를 보는 결과 기반이고, 지시문의 요구사항과 1:1로 대응하며, 거짓 양성·거짓 음성을 줄이도록 설계되고, 에이전트 환경과 격리되어 산출물만 검사합니다.</p></div></details>

<details class="qa"><summary><span class="qn">Q4</span>과제의 품질을 검증하는 방법 두 가지는?</summary><div class="qa-a"><p>오라클 에이전트로 정답 풀이가 통과하는지 확인, 프런티어 에이전트에게 부정행위를 시도하게 해 검증기의 허점을 찾기(그 외 정적 검사, 궤적에 대한 에이전트 심판).</p></div></details>

<details class="qa"><summary><span class="qn">Q5</span>벤치마크에 버전 관리가 필요한 이유는?</summary><div class="qa-a"><p>과제도 소프트웨어라 버그·불안정성·보상 해킹이 계속 발견되고 고쳐지기 때문입니다. 어떤 축(에이전트·환경·검증기·메타데이터)이 바뀌었는지에 따라 재채점·재실행·재사용을 결정해야 결과를 비교할 수 있습니다.</p></div></details>

## 참고문헌

1. Terminal-Bench 프로젝트 사이트 (리더보드, 과제, 하네스): tbench.ai
2. Merrill et al. (2026), *Terminal-Bench: Benchmarking Agents on Hard, Realistic Tasks in Command Line Interfaces*, ICLR.
3. Diyi Yang, Michael Ryan, John Yang (2026). *CS 329Z: Engineering AI Agents*, L10: Guest Lecture: Terminal-Bench, Stanford University. <https://cs329z.stanford.edu/>

<p class="small muted">이 글은 공개된 강의 슬라이드를 바탕으로 공부하며 다시 쓴 비공식 노트입니다. 본문 그림은 원 슬라이드에서 잘라 왔고, 캡션에 슬라이드 쪽수와 원 그림의 출처를 적었습니다. 해설자가 덧붙인 예시는 본문에 그렇게 표시했습니다.</p>
