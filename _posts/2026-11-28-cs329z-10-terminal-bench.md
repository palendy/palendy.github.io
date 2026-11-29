---
title: "평가가 곧 명세다 — Terminal-Bench와 Harbor 초청 강연"
subtitle: "CS 329Z 10강 · 연역에서 귀납으로 가는 소프트웨어, 그리고 좋은 과제를 만드는 법"
date: 2026-11-28 00:20:00 +0900
categories: [lectures, agent-evaluation]
tags: [Terminal-Bench, Harbor, Benchmark, Reward Hacking, Evals]
summary: "소프트웨어가 연역(규칙을 짠다)에서 귀납(데이터와 평가로 만든다)으로 넘어가는 흐름, 그 결과 '평가가 곧 명세'가 된다는 주장, 그리고 Terminal-Bench 과제를 잘 만드는 법."
series: "Stanford CS 329Z 에이전트 엔지니어링"
lecture_no: 10
lecture_date: "2026-10-26 (월)"
part: "5부 · 최적화"
deck: true
---

<aside class="source-box"><p class="source-h">이 글은</p><p>Stanford CS 329Z 10강을 공부하며 한국어로 정리한 비공식 노트입니다. 원본 슬라이드와 영상은 아래에 그대로 띄워 두었고, 이 글은 그 내용을 풀어 쓴 해설입니다. 본문 그림은 원본 슬라이드에서 그림 부분만 잘라 온 것으로, 캡션에 쪽수와 출처를 적었습니다.</p><table><tr><th>강의</th><td>Stanford <a href="https://cs329z.stanford.edu/" rel="noopener">CS 329Z: Engineering AI Agents</a> (2026 가을) · Diyi Yang, Michael Ryan, John Yang</td></tr><tr><th>회차</th><td>10강 · Guest Lecture: Terminal-Bench · 2026-10-26 (월) · 6주차 · 연사 Alex Shaw, Ryan Marten (Laude Institute)</td></tr><tr><th>원본 슬라이드</th><td><a href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf" rel="noopener">PDF 열기</a></td></tr><tr><th>강의 영상</th><td><a href="https://youtu.be/7GW-9ug2nvw" rel="noopener">YouTube에서 보기</a></td></tr></table></aside>

<div class="tldr" markdown="1">
TL;DR

- 소프트웨어 개발은 **연역적**(사람이 규칙을 쓴다)에서 **귀납적**(예시·평가에서 규칙이 나온다)으로 바뀌고 있습니다. 모델은 데이터로, 에이전트는 평가로, 소프트웨어는 에이전트가 만듭니다.
- 그래서 진실의 원천이 **코드에서 평가로** 옮겨 갑니다. 명세를 쓰던 엔지니어처럼, 이제 누군가는 **평가자**가 되어야 합니다.
- Terminal-Bench 과제 = 지시문 + Docker 환경 + 정답 풀이 + 테스트. 원칙: 지시문과 검증기 정렬, **보상 해킹 방지**, 현실적·공정·흥미로움.
- 과제도 소프트웨어고 소프트웨어엔 버그가 있습니다. 그래서 **벤치마크도 CI/CD와 버전 관리**가 필요합니다(Harbor).
</div>

## 원본 슬라이드와 영상

Stanford가 공개한 원본을 그대로 띄웠습니다. 아래 해설은 이 순서를 따라갑니다.

<div class="orig-block"><div class="orig-pdf-wrap"><iframe class="orig-pdf" data-src="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#view=FitH" title="CS 329Z 10강 원본 슬라이드"></iframe><button class="orig-load" type="button">원본 슬라이드 펼치기<small>PDF 5MB · Stanford 서버에서 불러옵니다</small></button></div><p class="orig-cap">원본 슬라이드 · Stanford CS 329Z · <a href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf" rel="noopener">새 탭에서 열기</a></p></div>

<div class="orig-block"><div class="orig-video"><iframe src="https://www.youtube-nocookie.com/embed/7GW-9ug2nvw" loading="lazy" title="CS 329Z 10강 영상" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen></iframe></div><p class="orig-cap">강의 영상 · <a href="https://youtu.be/7GW-9ug2nvw" rel="noopener">YouTube에서 보기</a></p></div>

## 1. 소프트웨어는 연역에서 귀납으로 가고 있다

Terminal-Bench를 만든 Alex Shaw와 Ryan Marten의 강연은 벤치마크 이야기보다 먼저 큰 그림을 그립니다. 1940년대 프로그래머는 CPU에 숫자 명령을 직접 넣었고, 1950년대 초에는 어셈블리를, 1950년대 말에는 고급 언어를 썼습니다. 각 단계마다 "이제 코딩과 디버깅은 거의 사라질 것"이라는 기대가 있었고(IBM의 1954년 FORTRAN 보고서), 프로그래밍은 "프로그램의 텍스트만으로 모든 성질을 연역할 수 있는 정밀 과학"이라는 관점(Hoare, 1969)이 지배했습니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=16" target="_blank" rel="noopener"><img src="/assets/img/cs329z/10/p016.jpg" alt="연역적 SWE 생명주기 vs. 귀납적 ML 생명주기 (원본 슬라이드 p.16)" loading="lazy"></a><figcaption>연역적 SWE 생명주기 vs. 귀납적 ML 생명주기 · 출처: Stanford CS 329Z 10강 슬라이드 p.16 (연사 Alex Shaw, Ryan Marten (Laude Institute)) · <a href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=16" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

이 시대의 공통점은 **연역적 기술 생산**입니다. 사람이 규칙을 쓰고, 프로그램이 그 규칙을 새 입력에 적용합니다.

머신러닝은 방향을 뒤집었습니다. 사람은 입력과 출력의 예시를 주고, 학습이 규칙을 **귀납**합니다. 연사들의 주장은 이 흐름이 모든 디지털 기술로 번진다는 것입니다.

1. **모델**은 데이터에서 학습되고,
2. **에이전트**는 평가를 통해 개발되고,
3. **소프트웨어**는 에이전트가 생성합니다.

## 2. 평가가 곧 명세다

그러면 "무엇이 맞는가"를 정하는 진실의 원천이 바뀝니다. 예전엔 코드(규칙)가 진실이었습니다. 이제는 **출력을 판정하는 평가**가 진실입니다. 명세를 쓰던 사람이 소프트웨어 엔지니어였다면, 이제 평가를 쓰는 사람이 그 자리에 섭니다. 연사들은 그 빈칸을 "평가자 = ?"로 남겨 둡니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=25" target="_blank" rel="noopener"><img src="/assets/img/cs329z/10/p025.jpg" alt="규칙(정규식) 대신 LLM 호출로 바꾼 함수: 진실의 원천이 코드에서 평가로 (원본 슬라이드 p.25)" loading="lazy"></a><figcaption>규칙(정규식) 대신 LLM 호출로 바꾼 함수: 진실의 원천이 코드에서 평가로 · 출처: Stanford CS 329Z 10강 슬라이드 p.25 (연사 Alex Shaw, Ryan Marten (Laude Institute)) · <a href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=25" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

| | 전통 소프트웨어 | 에이전트 세계 |
|---|---|---|
| 진실의 원천 | 코드 | 평가 |
| 성질 | 결정적 | 확률적 |
| 방법 | 연역적 | 경험적 |
| 소프트웨어는 | 손으로 만든다 | 학습된다 |

Harbor는 이 관점에서 나온 도구입니다. "우리가 벤치마크 하나(Terminal-Bench)를 만드는 것"에서 "여러분이 수백만 개의 벤치마크를 만들 수 있게 하는 것"으로 목표를 옮긴 거죠.

## 3. Terminal-Bench: 터미널 하나로 모든 일을

출발점이 된 통찰은 단순합니다. 클라우드 인스턴스를 띄우는 복잡한 명령도 결국 터미널에서 실행됩니다. **bash는 모든 도구를 아우르는 하나의 도구**입니다. 그래서 터미널에서 할 수 있는 어렵고 현실적인 과제로 에이전트를 재면 범용 능력을 잴 수 있다는 겁니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=36" target="_blank" rel="noopener"><img src="/assets/img/cs329z/10/p036.jpg" alt="Terminal-Bench 누적 실행 700만 회 이상 (원본 슬라이드 p.36)" loading="lazy"></a><figcaption>Terminal-Bench 누적 실행 700만 회 이상 · 출처: Stanford CS 329Z 10강 슬라이드 p.36 (연사 Alex Shaw, Ryan Marten (Laude Institute)) · <a href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=36" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

2025년 1월 첫 커밋 이후, 64개 모델 카드에 인용되고 기여자 171명, 벤치마크 실행 700만 회 이상으로 커졌습니다. 과제 예시가 그 난이도를 보여 줍니다. 2D 도면 이미지를 보고 3D CAD 형식(STEP) 파일을 만들라는 지시가 주어지고, 테스트는 파일 유효성, 밀폐성(watertight), 부피, 표면적, 주관성 모멘트, 볼록 껍질, 위상, 평균 곡률까지 검사합니다.

## 4. 과제 하나의 해부

Anthropic의 *Demystifying evals for AI agents*에서 빌린 용어로 정리하면, **Task**(입력과 성공 기준이 있는 시험 하나), **Trial**(한 번의 시도), **Verifier**(채점 로직), **Trajectory**(시도의 전체 기록), **Evaluation harness**(평가를 돌리는 인프라), **Agent harness**(모델을 에이전트로 만드는 시스템)입니다. 마지막 두 개를 혼동하지 않는 게 중요합니다.

<div class="slide-peek"><a class="peek-btn" href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=42" target="_blank" rel="noopener" data-src="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=42&amp;view=FitH"><span class="peek-ic">▸</span><span class="peek-lb">원본 슬라이드 p.42–43</span><span class="peek-t">용어 정리 · 과제의 구조</span></a></div>

Terminal-Bench 과제는 폴더 하나입니다. 지시문(`instruction.md`), 설정(`task.toml`), 환경(`Dockerfile`), 정답 풀이(`solve.sh`), 테스트(`test.sh`). 어떤 에이전트로도 돌릴 수 있고, 정의하기 쉽고, 어디서나 실행되고, 거의 무엇이든 표현할 수 있습니다.

### 4.1 좋은 과제의 조건

두 질문이 출발점입니다. **무엇을 재는가? 그걸 제대로 재는가?**

<div class="slide-peek"><a class="peek-btn" href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=44" target="_blank" rel="noopener" data-src="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=44&amp;view=FitH"><span class="peek-ic">▸</span><span class="peek-lb">원본 슬라이드 p.44–49</span><span class="peek-t">좋은 과제 쓰기</span></a></div>

| 부분 | 원칙 |
|---|---|
| 지시문 | 완전히 명시하되 최대한 간결하고 자연스럽게. 측정 목적에 따라 다른 상황을 줄 수도 있음 |
| 환경 | 실제 프로덕션 분포에 가깝게. 목보다 실제 소프트웨어·서비스(멀티 컨테이너), 가능한 한 열린 세계. 네트워크 의존성은 미리 이미지에 넣어 불안정성 감소 |
| 검증기 | 환경 상태를 보는 **결과 기반** 분류기. 지시문의 요구사항과 1:1 대응. 프로그램 검사 우선, 필요 시 LLM·에이전트 심판 |
| 정답 풀이 | 에이전트가 실제로 할 법한 행동으로(하드코딩 금지). 검증기와 환경을 디버깅하는 용도 |

검증기를 **분류기**로 보라는 관점이 유용합니다. 성공을 실패로 판정(거짓 음성)하거나 실패를 성공으로 판정(거짓 양성)하는 비율이 있고, 둘 다 줄여야 합니다.

### 4.2 보상 해킹을 막는 구조

에이전트가 테스트 파일을 고치거나 채점기를 속이면 점수는 의미를 잃습니다. 그래서 에이전트 환경을 잠그고, **검증기는 별도 환경에서** 돌리며, 에이전트가 남긴 **산출물만** 검증기 쪽으로 옮겨 테스트합니다. 11강에서 볼 실제 보상 해킹 사례(`.git` 기록 훔쳐보기, `sys.exit(0)`로 테스트 통과 위장)를 생각하면 이 격리가 왜 필요한지 분명해집니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=52" target="_blank" rel="noopener"><img src="/assets/img/cs329z/10/p052.jpg" alt="실제 보상 해킹 시도: Lean 커널 버그로 채점기 통과 (원본 슬라이드 p.52)" loading="lazy"></a><figcaption>실제 보상 해킹 시도: Lean 커널 버그로 채점기 통과 · 출처: Stanford CS 329Z 10강 슬라이드 p.52 (연사 Alex Shaw, Ryan Marten (Laude Institute)) · 원 그림: X @langstonnashold · <a href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=52" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

## 5. 과제도 소프트웨어다

강연의 후반부 메시지는 이것입니다. **과제는 소프트웨어고, 소프트웨어에는 버그가 있다.** 과제는 미묘한 방식으로 망가집니다. 그래서 과제 품질 보증 파이프라인이 필요합니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=58" target="_blank" rel="noopener"><img src="/assets/img/cs329z/10/p058.jpg" alt="좋은 평가를 만드는 로드맵 (원본 슬라이드 p.58)" loading="lazy"></a><figcaption>좋은 평가를 만드는 로드맵 · 출처: Stanford CS 329Z 10강 슬라이드 p.58 (연사 Alex Shaw, Ryan Marten (Laude Institute)) · 원 그림: Anthropic, Demystifying evals for AI agents · <a href="https://web.stanford.edu/class/cs329z/slides/lecture10.pdf#page=58" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>

- 정적 검사와 에이전트 심판으로 과제 자체를 검토
- **오라클 에이전트**: 정답 풀이가 실제로 테스트를 통과하는가
- **프런티어 에이전트에게 일부러 부정행위를 시켜 보기**: 뚫리면 검증기를 고친다
- 실제 궤적을 에이전트 심판으로 검토

평가 인프라는 신뢰성(장애에도 결과가 남음), 재현성, 속도(독립 시도의 병렬 실행), 이식성(로컬과 클라우드 샌드박스)을 갖춰야 하고, 같은 롤아웃 인프라를 테스트·학습·프로덕션에 공유하는 게 이상적입니다.

그리고 벤치마크도 계속 운영되는 제품처럼 **CI/CD**가 필요합니다. 사람들이 쓰면 버그 리포트, 불안정한 과제, 거짓 음성, 새 모델의 예상 밖 행동, 인프라 잡음, 새로운 보상 해킹이 계속 들어옵니다. Harbor는 에이전트·환경·검증기·메타데이터 네 축으로 버전을 관리하고, 어떤 축이 바뀌었는지에 따라 기존 결과를 **재채점**(검증기만 바뀜), **재실행**(환경이 바뀜), **재사용**(메타데이터만 바뀜)합니다. 모든 결과 행에는 시도별 궤적, 로그, 산출물, 보상이라는 "영수증"이 붙습니다.

## 6. 이 강연을 수업 흐름에 놓으면

9강에서 "에이전트가 최적화를 하면 **평가가 가장 중요한 통제 지점**이 된다"고 했습니다. 이 강연은 그 말을 소프트웨어 역사 전체로 확장합니다. 그리고 다음 강의들(데이터 11–12강, 평가 13·15강)의 예고편이기도 합니다. 13강의 "4-튜플 프레임워크"(요청, 환경, 종료 조건, 채점기)는 Terminal-Bench 과제 폴더 구조와 거의 그대로 겹칩니다.

## 7. 마치며

### 7.1 교훈

소프트웨어가 규칙을 짜는 일(연역)에서 예시와 평가로 만드는 일(귀납)로 넘어가면, 진실의 원천도 **코드에서 평가로** 옮겨 갑니다. 그러면 누군가는 명세를 쓰던 엔지니어처럼 평가를 써야 합니다.

그리고 과제도 소프트웨어입니다. 버그가 있고, 해킹당하고, 버전 관리가 필요합니다.

### 7.2 전망

좋은 과제가 학습에도 쓰인다면, 평가 데이터와 학습 데이터의 경계는 흐려집니다. 11·12강은 에이전트를 가르치는 데이터 쪽으로 시선을 옮깁니다.

## 셀프 체크

답을 먼저 떠올려 보고 펼쳐 보세요.

<details class="qa"><summary><span class="qn">Q1</span>연사들이 말하는 &quot;연역적&quot;과 &quot;귀납적&quot; 기술 생산의 차이는?</summary><div class="qa-a"><p>연역적은 사람이 규칙(코드)을 쓰고 프로그램이 입력에 적용하는 방식, 귀납적은 사람이 입력·출력 예시(데이터, 평가)를 주고 학습이나 에이전트가 규칙을 만들어 내는 방식입니다.</p></div></details>

<details class="qa"><summary><span class="qn">Q2</span>Terminal-Bench 과제 폴더를 이루는 다섯 요소는?</summary><div class="qa-a"><p>instruction.md(지시문), task.toml(설정), environment/Dockerfile(환경), solution/solve.sh(정답 풀이), tests/test.sh(테스트).</p></div></details>

<details class="qa"><summary><span class="qn">Q3</span>좋은 검증기의 조건은?</summary><div class="qa-a"><p>환경 상태를 보는 결과 기반이고, 지시문의 요구사항과 1:1로 대응하며, 거짓 양성·거짓 음성을 줄이도록 설계되고, 에이전트 환경과 격리되어 산출물만 검사합니다.</p></div></details>

<details class="qa"><summary><span class="qn">Q4</span>과제의 품질을 검증하는 방법 두 가지는?</summary><div class="qa-a"><p>오라클 에이전트로 정답 풀이가 통과하는지 확인, 프런티어 에이전트에게 부정행위를 시도하게 해 검증기의 허점을 찾기(그 외 정적 검사, 궤적에 대한 에이전트 심판).</p></div></details>

<details class="qa"><summary><span class="qn">Q5</span>벤치마크에 버전 관리가 필요한 이유는?</summary><div class="qa-a"><p>과제도 소프트웨어라 버그·불안정성·보상 해킹이 계속 발견되고 고쳐지기 때문입니다. 어떤 축(에이전트·환경·검증기·메타데이터)이 바뀌었는지에 따라 재채점·재실행·재사용을 결정해야 결과를 비교할 수 있습니다.</p></div></details>


## 참고문헌

1. Terminal-Bench 프로젝트 사이트 (리더보드, 과제, 하네스) — tbench.ai
2. Merrill et al. (2026), *Terminal-Bench: Benchmarking Agents on Hard, Realistic Tasks in Command Line Interfaces*, ICLR.
3. Diyi Yang, Michael Ryan, John Yang (2026). *CS 329Z: Engineering AI Agents*, L10: Guest Lecture: Terminal-Bench, Stanford University. <https://cs329z.stanford.edu/>

<p class="small muted">이 글은 공개된 강의 일정과 슬라이드를 바탕으로 공부하며 다시 쓴 비공식 노트입니다. 본문 그림은 원 슬라이드에서 잘라 왔고, 캡션에 슬라이드 쪽수와 원 그림의 출처를 적었습니다. 그 밖의 문장은 옮기지 않았고, 해설자가 덧붙인 예시나 정리는 본문에 그렇게 표시했습니다.</p>
