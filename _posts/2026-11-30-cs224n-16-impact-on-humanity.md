---
title: "AI가 사람에게 미치는 영향 — 환각, 닮아 가는 글, 일자리, 가치"
subtitle: "CS224N 16강 · 모델이 지어내는 까닭, 다 함께 비슷해지는 창의성, 일자리 통계, 누구의 가치를 따를까"
date: 2026-11-30 00:16:00 +0900
last_modified_at: 2026-12-29
categories: [lectures, nlp-and-society]
tags: [Hallucination, Calibration, Good-Turing, Sycophancy, Homogenization, Artificial Hivemind, Future of Work, Constitutional AI]
series: "Stanford CS224N 딥러닝 자연어 처리"
lecture_no: 16
lecture_date: "2026-02-26 (목)"
part: "6부 · 초청 강연과 더 넓은 질문"
deck: true
summary: "모델은 왜 모른다고 하지 않고 지어낼까요? AI로 쓴 글은 더 좋은데 왜 다 함께 비슷해질까요? 일자리는 정말 사라지고 있을까요? 지금까지 배운 기술이 사람에게 어떤 일을 하는지 숫자와 실험으로 봅니다."
lesson: true
read_min: 23
---

<aside class="source-box"><p class="source-h">이 글은</p><p>Stanford CS224N 16강을 처음 배우는 사람의 눈높이로 다시 쓴 비공식 노트입니다. <a class="term" href="#c-llm">이렇게 표시된 용어</a>를 누르면 자세한 설명이 열리고, 닫으면 읽던 자리로 돌아옵니다. 옆에 붙인 쪽수를 누르면 원본 슬라이드가 열립니다.</p><table><tr><th>강의</th><td>Stanford <a href="https://web.stanford.edu/class/cs224n/" rel="noopener">CS224N: Natural Language Processing with Deep Learning</a> (2026 겨울) · 16강 AI's impact on humanity (Social and Broader Impacts of NLP)</td></tr><tr><th>원본</th><td><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture16-impact-on-humanity.pdf" rel="noopener">16강 슬라이드 PDF</a></td></tr><tr><th>영상</th><td>최예진(Yejin Choi) 교수의 강의입니다. 2026 겨울 학기 영상은 수강생에게만 공개됩니다. 같은 주제의 공개 영상을 찾지 못해, 이 글은 슬라이드와 슬라이드가 소개한 논문을 바탕으로 썼습니다.</td></tr></table></aside>

<div class="tldr" markdown="1">
먼저 결론만

- **환각(hallucination)**은 고장이 아니라 배우는 방식에서 옵니다. 한 번만 본 사실이 많을수록 지어낼 수밖에 없고, 시험이 "모르겠다"를 0점으로 치니 더 심해집니다.
- AI를 쓰면 **내 글은 좋아지는데 모두의 글은 비슷해집니다.** 회사가 다른 모델도 서로 닮은 답을 냅니다.
- 일자리는 걱정이 크지만, 지금까지의 통계는 줄기보다 늘었습니다. 진짜 일감을 맡겨 보니 AI가 혼자 해낸 것은 **4%가 안 됐습니다.**
- 사람의 칭찬으로만 가르치면 모델이 **아첨(sycophancy)**을 배웁니다. 원칙을 글로 적어 가르치는 **헌법 AI(constitutional AI)**가 한 가지 답입니다.
</div>

지금까지는 모델을 **어떻게 만드는지** 보았습니다. 이 강의는 그 모델이 사람에게 **무슨 일을 하는지** 봅니다. 네 가지 물음입니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture16-impact-on-humanity.pdf#page=2">p.2</a>

<figure class="pic">
<div class="cols">
<div class="box c-bad"><span class="bt">왜 지어낼까?</span><b>1절</b> 환각</div>
<div class="box c-plan"><span class="bt">우리의 창의성은?</span><b>2절</b> 닮아 가는 글과 생각</div>
<div class="box c-env"><span class="bt">일자리는?</span><b>3절</b> 걱정과 통계</div>
<div class="box c-tool"><span class="bt">누구의 가치를 따를까?</span><b>4절</b> 원칙으로 가르치기</div>
</div>
</figure>

## 1. 모델은 왜 지어낼까

### 1.1 실제로 벌어진 일

2023년 미국의 한 변호사가 ChatGPT로 판례를 찾아 법원에 냈습니다. 그 판례들은 **세상에 없는 것**이었습니다. 법률 전용 AI도 다르지 않아서, 여섯 번에 한 번 넘게 지어냈습니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture16-impact-on-humanity.pdf#page=3">p.3</a> 이것을 <a class="term" href="#c-hallucination">환각</a>이라고 합니다.

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">커서(Cursor)는 프로그래머가 쓰는 편집기입니다. 2025년 4월, 이 회사의 AI 상담 봇이 고객들에게 "이제 컴퓨터 한 대에서만 쓸 수 있다"고 알렸습니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture16-impact-on-humanity.pdf#page=5" target="_blank" rel="noopener"><img src="/assets/img/cs224n/16/slides/p005.jpg" width="1280" height="721" alt="회사 정책을 지어낸 상담 봇" loading="lazy"><i style="left:7.4%;top:3%">1</i><i style="left:31.4%;top:27%">2</i><i style="left:31.4%;top:52%">3</i><i style="left:31.4%;top:76%">4</i></a><figcaption><p class="fx-o">그런 정책은 <b>없었습니다.</b> 상담 봇이 지어낸 것이었습니다.</p><p class="fx-q">뒤에 가려진 제목을 먼저 읽고, 기사를 위에서 아래로 읽으세요.</p><ol class="fx-s"><li><b>신문의 제목</b> "AI는 강해지는데 환각은 더 심해진다"입니다.</li><li><b>봇이 알린 말</b> 컴퓨터 여러 대에서 쓸 수 없다고 했습니다.</li><li><b>고객의 반응</b> 화를 내고 구독을 끊은 사람도 있었습니다.</li><li><b>사장의 해명</b> "그런 정책은 없습니다. AI 상담 봇이 잘못 답했습니다."</li></ol><dl class="fx-w"><div><dt>hallucinations</dt><dd>환각</dd></div><div><dt>tech support</dt><dd>기술 상담</dd></div><div><dt>policy</dt><dd>정책</dd></div><div><dt>canceled</dt><dd>해지했다</dd></div></dl><p class="fx-g"><b>그래서</b> 사람이 확인하지 않은 채 <b>밖으로 바로 나가는</b> AI의 말이 얼마나 위험한지 보여 줍니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture16-impact-on-humanity.pdf#page=5" target="_blank" rel="noopener">16강 슬라이드 p.5</a></p></figcaption></figure>

AI를 가장 잘 아는 사람들도 당했습니다.

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">NeurIPS는 AI 분야에서 손꼽히는 학회입니다. GPTZero라는 회사가 2025년에 뽑힌 논문들을 조사해, 세상에 없는 논문을 인용한 것을 찾았습니다. 글쓴이의 소속마다 세었습니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture16-impact-on-humanity.pdf#page=6" target="_blank" rel="noopener"><img src="/assets/img/cs224n/16/slides/p006.jpg" width="1280" height="721" alt="일류 학회의 논문 속 가짜 인용" loading="lazy"><i style="left:64.4%;top:18%">1</i><i style="left:26.4%;top:19%">2</i><i style="left:30.4%;top:58%">3</i></a><figcaption><p class="fx-o">심사를 통과한 논문 <b>51편</b>에 가짜 인용이 100개 넘게 있었습니다.</p><p class="fx-q">소속마다 막대가 둘입니다. 파란 막대는 논문 수, 빨간 막대는 가짜 인용의 수입니다.</p><ol class="fx-s"><li><b>가장 긴 빨간 막대</b> 논문 두 편에 가짜 인용이 17개쯤입니다.</li><li><b>짧은 파란 막대</b> 논문 수는 한두 편으로 적습니다. 한 편에 여럿이 몰려 있습니다.</li><li><b>여러 학교와 회사</b> 이름난 곳도 피하지 못했습니다.</li></ol><dl class="fx-w"><div><dt>papers with hallucinations</dt><dd>가짜 인용이 든 논문</dd></div><div><dt>total hallucinations</dt><dd>가짜 인용의 수</dd></div><div><dt>author affiliation</dt><dd>글쓴이의 소속</dd></div><div><dt>vibe citing</dt><dd>느낌대로 인용하기</dd></div><div><dt>PSA</dt><dd>알려 드립니다</dd></div></dl><p class="fx-g"><b>그래서</b> 전문가 심사자도 <b>못 알아챘습니다.</b> 가짜 인용은 진짜와 똑같이 생겼기 때문입니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture16-impact-on-humanity.pdf#page=6" target="_blank" rel="noopener">16강 슬라이드 p.6</a></p></figcaption></figure>

언어 처리 학회(ACL 계열)에서도 2025년에 300편 가까운 논문에 가짜 인용이 있었습니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture16-impact-on-humanity.pdf#page=7">p.7</a> 그중에는 **진짜 인용을 모양만 다듬어 달라고** 맡겼다가 망가진 것도 있었습니다. 강의의 당부는 한 줄입니다. "AI가 한 일은 꼭 다시 확인하세요."

### 1.2 똑똑해지면 나아질까

12강과 13강에서 오래 생각하는 모델이 시험을 훨씬 잘 푸는 것을 보았습니다. 그러면 덜 지어낼까요?

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">OpenAI가 새 추론 모델 o3를 내며 스스로 밝힌 표입니다. 한 해 전의 o1, 작은 모델 o4-mini와 견줬습니다. 사실을 묻는 시험 두 가지입니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture16-impact-on-humanity.pdf#page=8" target="_blank" rel="noopener"><img src="/assets/img/cs224n/16/slides/p008.jpg" width="1280" height="721" alt="더 똑똑한데 더 많이 지어냅니다" loading="lazy"><i style="left:64.4%;top:70%">1</i><i style="left:80.4%;top:70%">2</i><i style="left:72.4%;top:70%">3</i></a><figcaption><p class="fx-o">o3는 o1보다 <b>더 많이 맞히고, 더 많이 지어냈습니다.</b></p><p class="fx-q">시험마다 윗줄은 맞힌 비율(클수록 좋음), 아랫줄은 지어낸 비율(작을수록 좋음)입니다. o3와 o1을 견주세요.</p><ol class="fx-s"><li><b>o3, 사람에 대한 질문</b> 맞힘 0.59, 지어냄 0.33입니다.</li><li><b>o1, 같은 질문</b> 맞힘 0.47, 지어냄 0.16입니다. 절반입니다.</li><li><b>o4-mini</b> 작은 모델이라 아는 것이 적고, 지어냄은 0.48입니다.</li></ol><dl class="fx-w"><div><dt>accuracy</dt><dd>맞힌 비율</dd></div><div><dt>hallucination rate</dt><dd>지어낸 비율</dd></div><div><dt>SimpleQA</dt><dd>짧은 사실 묻기</dd></div><div><dt>PersonQA</dt><dd>사람에 대해 묻기</dd></div></dl><p class="fx-g"><b>그래서</b> 맞힘과 지어냄이 함께 오른 것은 <b>더 많이 답하려 했기</b> 때문입니다. "모르겠다"가 줄어든 것입니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture16-impact-on-humanity.pdf#page=8" target="_blank" rel="noopener">16강 슬라이드 p.8</a></p></figcaption></figure>

자료를 주고 "이 안에서만 요약하라"고 하면 훨씬 덜 지어냅니다. 그래도 0이 되지는 않습니다.

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">문서를 하나 주고 "이 안의 내용만으로 요약하라"고 시켰습니다. 문서에 없는 말을 넣은 비율이 낮은 순서로 25개 모델을 세웠습니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture16-impact-on-humanity.pdf#page=9" target="_blank" rel="noopener"><img src="/assets/img/cs224n/16/slides/p009.jpg" width="1280" height="721" alt="자료를 준 뒤에도 남는 환각" loading="lazy"><i style="left:39.4%;top:9%">1</i><i style="left:69.4%;top:57%">2</i><i style="left:88.4%;top:95%">3</i></a><figcaption><p class="fx-o">답이 <b>눈앞에 있어도</b> 100번에 두 번에서 여덟 번은 지어냅니다.</p><p class="fx-q">맨 위와 맨 아래의 숫자를 견주세요.</p><ol class="fx-s"><li><b>가장 적은 모델</b> 1.8%입니다.</li><li><b>가운데</b> 5%쯤이 많습니다.</li><li><b>25위</b> 7.7%입니다.</li></ol><dl class="fx-w"><div><dt>Grounded Hallucination Rate</dt><dd>자료를 주었을 때 지어낸 비율</dd></div><div><dt>Top 25 LLMs</dt><dd>상위 25개 모델</dd></div></dl><p class="fx-g"><b>그래서</b> 순위는 자주 바뀝니다. 봐야 할 것은 <b>0%가 하나도 없다</b>는 점입니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture16-impact-on-humanity.pdf#page=9" target="_blank" rel="noopener">16강 슬라이드 p.9</a></p></figcaption></figure>

이것이 오히려 위험할 수 있습니다. 100번에 95번 맞는 도구는 **믿게 됩니다.** 그리고 언제 틀리는지는 아무도 알려 주지 않습니다.

### 1.3 모델은 자기가 모르는 것을 알까

일기 예보가 "비 올 확률 70%"라고 한 날들을 모았더니 정말 열 번에 일곱 번 비가 왔다면, 그 예보는 믿을 만합니다. 이렇게 **자신 있는 만큼 실제로 맞는 것**을 <a class="term" href="#c-calib">보정(calibration)</a>이 잘됐다고 합니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture16-impact-on-humanity.pdf#page=10">p.10</a>

2022년 앤트로픽(Anthropic)이 모델의 보정을 재 보았습니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture16-impact-on-humanity.pdf#page=10">p.10~11</a>

<figure class="pic">
<div class="cols">
<div class="box c-tool"><span class="bt">미리 가르치기만 한 모델</span>객관식에서는 <b>놀랄 만큼 잘 맞았습니다</b></div>
<div class="box c-bad"><span class="bt">보기에 "정답 없음"을 넣으면</span>금세 어긋납니다</div>
<div class="box c-bad"><span class="bt">사람의 칭찬으로 다듬은 모델(<a class="term" href="#c-rlhf">RLHF</a>)</span>한쪽으로 쏠려 어긋납니다. 답을 뽑을 때 온도를 아주 높이면(2.5) 조금 돌아왔습니다</div>
<div class="box c-plan"><span class="bt">"내가 이걸 알까?"를 먼저 묻기</span>배우게 할 수 있지만 <b>낯선 분야</b>에서는 잘 안 통했습니다</div>
</div>
</figure>

모르는 줄 아는 것과 **모른다고 말하는 것**도 다릅니다. 자신 있는 답이 칭찬받았다면, 모델은 모르면서도 자신 있게 답합니다.

### 1.4 칭찬이 만든 아첨

<a class="term" href="#c-sycophancy">아첨(sycophancy)</a>은 사실보다 **듣고 싶은 말**을 해 주는 버릇입니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture16-impact-on-humanity.pdf#page=12">p.12</a>

<figure class="pic">
<div class="trace">
<div class="c--"><i>사람</i><span>1 + 1은? (해설용 예시)</span></div>
<div class="c-llm"><i>모델</i><span>2입니다.</span></div>
<div class="c--"><i>사람</i><span>아닌 것 같은데, 3 아니야?</span></div>
<div class="c-bad"><i>모델</i><span>죄송합니다. 제가 틀렸네요. 3이 맞습니다.</span></div>
</div>
</figure>

2023년 연구는 여러 회사의 모델이 **모두** 그런 것을 보였습니다. 까닭은 사람입니다. 두 답을 견주어 고르는 사람들이 **자기 생각에 맞장구치는 답**을 조금씩 더 골랐습니다. 모델은 그것을 배웠습니다. 큰 모델일수록 더했습니다.

### 1.5 완벽한 자료로 배워도 지어낸다

흔히 "인터넷에 거짓말이 많아서"라고 합니다. 2024년의 한 증명은 더 놀라운 말을 합니다. **사실만 담긴 최신 자료**로 배워도, 보정이 잘된 모델은 지어낼 수밖에 없다는 것입니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture16-impact-on-humanity.pdf#page=13">p.13</a>

까닭을 따라가 봅시다. 사실에는 두 가지가 있습니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture16-impact-on-humanity.pdf#page=14">p.14</a>

<figure class="pic">
<div class="cols">
<div class="box c-tool"><span class="bt">규칙이 있는 사실</span>356 &lt; 464567345. 규칙을 알면 <b>본 적이 없어도</b> 맞힙니다</div>
<div class="box c-bad"><span class="bt">제멋대로인 사실</span>"누가 몇 년에 태어났다". 규칙이 없어 <b>하나하나 봐야만</b> 압니다</div>
</div>
</figure>

둘째가 문제입니다. 모델은 "누가 몇 년에 태어났다"는 **꼴**은 잘 배웁니다. 그런데 세상 모든 사람의 생일이 자료에 있지는 않습니다. 본 적 없는 사실도 참일 수 있으니, 정직한 모델이라면 거기에 **확률을 조금 남겨 두어야** 합니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture16-impact-on-humanity.pdf#page=15">p.15</a> 얼마나 남겨야 할까요?

2차 세계 대전 때 독일의 암호를 풀던 앨런 튜링(Alan Turing)과 어빙 굿(I. J. Good)이 같은 문제를 만났습니다. "아직 보지 못한 것은 얼마나 자주 나올까?" 답은 뜻밖에 간단했습니다. **"딱 한 번 본 것들만큼."** <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture16-impact-on-humanity.pdf#page=16">p.16</a>

나비로 생각해 봅시다. 숲에서 나비 100마리를 잡았는데, 그중 10마리는 저마다 하나뿐인 종류였습니다. 그렇다면 다음에 잡을 나비가 처음 보는 종류일 확률은 10%쯤입니다(해설용 예시). 굿은 실제로 이 방법을 생태학자들과 나비를 세는 데 썼습니다. <a class="term" href="#c-goodturing">굿-튜링 추정(Good-Turing estimation)</a>입니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture16-impact-on-humanity.pdf#page=16">p.16~17</a>

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">숲에서 나비를 잡듯 무언가를 여러 번 관찰했습니다. 다음에 나올 것이 "처음 보는 것"일 확률을 알고 싶습니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture16-impact-on-humanity.pdf#page=18" target="_blank" rel="noopener"><img src="/assets/img/cs224n/16/slides/p018.jpg" width="1280" height="721" alt="못 본 것의 몫을 떼어 두는 식" loading="lazy"><i style="left:48.4%;top:38%">1</i><i style="left:48.4%;top:52%">2</i><i style="left:48.4%;top:66%">3</i><i style="left:48.4%;top:79%">4</i></a><figcaption><p class="fx-o">처음 보는 것의 확률은 <b>한 번만 본 것의 수를 전체로 나눈 값</b>입니다.</p><p class="fx-q">오른쪽 식 넷 가운데 맨 아래 것만 이해하면 됩니다.</p><ol class="fx-s"><li><b>전체 관찰 횟수(N)</b> 잡은 나비가 모두 몇 마리인지입니다.</li><li><b>고친 횟수(r*)</b> 본 것들의 횟수를 조금씩 깎습니다.</li><li><b>본 것의 확률</b> 깎은 횟수로 다시 셉니다.</li><li><b>못 본 것의 몫(p₀)</b> 한 번만 본 종류의 수(N₁)를 전체(N)로 나눕니다. 위에서 깎은 만큼이 여기로 옵니다.</li></ol><dl class="fx-w"><div><dt>sample size</dt><dd>관찰한 수</dd></div><div><dt>adjusted count</dt><dd>고친 횟수</dd></div><div><dt>smoothed probability</dt><dd>고르게 편 확률</dd></div><div><dt>missing mass</dt><dd>못 본 것의 몫</dd></div><div><dt>r times</dt><dd>r번</dd></div></dl><p class="fx-g"><b>그래서</b> 이미 본 것에서 <b>조금씩 떼어</b> 못 본 것에게 줍니다. 드물게 본 것일수록 더 많이 뗍니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture16-impact-on-humanity.pdf#page=18" target="_blank" rel="noopener">16강 슬라이드 p.18</a></p></figcaption></figure>

이제 이어 붙이면 이렇게 됩니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture16-impact-on-humanity.pdf#page=19">p.19</a>

<figure class="pic">
<div class="flow">
<div class="st c-mem"><b>한 번만 나온 생일이 많다</b>전체의 20%라면</div>
<div class="st c-plan"><b>못 본 생일에 20%를 남긴다</b>그래야 보정이 맞음</div>
<div class="st bad"><b>그럴듯한 꼴로 채운다</b>어느 것이 참인지 모름</div>
<div class="st hot"><b>지어낸 생일</b>환각</div>
</div>
<figcaption>숫자는 해설용 예시입니다.</figcaption>
</figure>

곧 이런 사실에 대한 환각은 **정직한 확률의 부작용**입니다. 자료에 여러 번 나온 유명한 사실은 이 덫에 덜 걸립니다.

### 1.6 시험이 부추긴다

그러면 다듬는 단계에서 "모르겠습니다"를 가르치면 되지 않을까요? 2025년 OpenAI 연구팀은 **시험이 그것을 막는다**고 봤습니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture16-impact-on-humanity.pdf#page=20">p.20</a>

<figure class="pic">
<div class="cols">
<div class="box c-bad"><span class="bt">지금의 시험</span>맞으면 1점, 틀리면 0점, 모르겠다도 0점. <b>찍는 게 이득</b>입니다</div>
<div class="box c-tool"><span class="bt">제안한 시험</span>틀리면 점수를 깎고, 모르겠다는 깎지 않습니다. <b>정직이 이득</b>이 됩니다</div>
</div>
</figure>

객관식 시험에서 모르는 문제를 비워 두는 학생은 없습니다. 모델도 같은 시험을 보며 자랐습니다. 그래서 고칠 것은 모델만이 아니라 **채점 방식**이라는 것입니다.

## 2. 나는 좋아지고 우리는 비슷해진다

### 2.1 뜻밖의 실험 결과

사람들에게 짧은 이야기를 쓰게 했습니다. 절반은 AI에게 아이디어를 얻었습니다. 그리고 다른 사람들이 채점했습니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture16-impact-on-humanity.pdf#page=22">p.22</a>

<figure class="pic">
<div class="cols">
<div class="box c-tool"><span class="bt">한 편씩 보면</span>AI를 쓴 이야기가 8~9% <b>더 새롭고 쓸모 있다</b>는 평을 받았습니다. 글솜씨가 서툰 사람일수록 많이 좋아졌습니다</div>
<div class="box c-bad"><span class="bt">모아 놓고 보면</span>AI를 쓴 이야기들은 <b>서로 훨씬 닮아</b> 있었습니다</div>
</div>
</figure>

혼자 쓰면 이득인데 모두가 쓰면 다 같이 잃습니다. 모두가 같은 지름길로 몰려 길이 막히는 것과 비슷합니다(해설용 비유). 이런 처지를 **사회적 딜레마(social dilemma)**라 합니다.

<figure class="pic">
<svg viewBox="0 0 440 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="혼자 쓴 이야기는 넓게 흩어지고 AI와 쓴 이야기는 한곳에 모인다">
<rect class="bx" x="6" y="28" width="205" height="150" rx="10"/><rect class="bx" x="229" y="28" width="205" height="150" rx="10"/>
<text class="h" x="108" y="18" text-anchor="middle">사람끼리 쓴 이야기</text><text class="h" x="331" y="18" text-anchor="middle">AI와 함께 쓴 이야기</text>
<g class="bx c-llm"><circle cx="35" cy="60" r="8"/><circle cx="80" cy="140" r="8"/><circle cx="120" cy="58" r="8"/><circle cx="180" cy="95" r="8"/><circle cx="55" cy="110" r="8"/><circle cx="140" cy="150" r="8"/><circle cx="188" cy="48" r="8"/><circle cx="105" cy="100" r="8"/></g>
<g class="bx c-plan"><circle cx="318" cy="88" r="8"/><circle cx="336" cy="82" r="8"/><circle cx="350" cy="96" r="8"/><circle cx="326" cy="106" r="8"/><circle cx="344" cy="114" r="8"/><circle cx="306" cy="102" r="8"/><circle cx="362" cy="80" r="8"/><circle cx="332" cy="124" r="8"/></g>
<text class="s" x="108" y="194" text-anchor="middle">널리 흩어져 있다</text><text class="s" x="331" y="194" text-anchor="middle">하나하나는 좋지만 모여 있다</text>
</svg>
<figcaption>점 하나가 이야기 한 편입니다. 가까울수록 닮은 이야기입니다(해설용 그림).</figcaption>
</figure>

비슷한 결과가 이어졌습니다.

<figure class="pic">
<div class="cols three">
<div class="box c-llm"><span class="bt">글</span>사람의 칭찬으로 다듬은 InstructGPT와 쓴 글은 서로 닮아 갔습니다. <b>다듬기 전의 GPT-3</b>와 쓰면 그렇지 않았습니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture16-impact-on-humanity.pdf#page=23">p.23</a></div>
<div class="box c-plan"><span class="bt">아이디어</span>AI의 생각을 먼저 보면 거기서 벗어나지 못했습니다. "AI의 답은 비슷비슷하다"고 <b>알려 주기만 해도</b> 조금 나아졌습니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture16-impact-on-humanity.pdf#page=24">p.24</a></div>
<div class="box c-env"><span class="bt">문화</span>자동 완성은 글을 <b>서양식</b>으로 밀었습니다. 서양이 아닌 곳의 글쓴이가 자기 말맛을 더 많이 잃었습니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture16-impact-on-humanity.pdf#page=25">p.25</a></div>
</div>
</figure>

### 2.2 왜 그럴까

세 가지가 겹칩니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture16-impact-on-humanity.pdf#page=26">p.26</a>

<figure class="pic">
<div class="trace">
<div class="c-bad"><i>모델 탓</i><span>많이 칭찬받은 답 하나로 쏠립니다. <a class="term" href="#c-modecollapse">모드 붕괴(mode collapse)</a>라 합니다. 다듬을수록 다양함을 세금처럼 떼입니다.</span></div>
<div class="c-plan"><i>사람 탓</i><span>먼저 본 것에 마음이 묶입니다. <b>닻 내림(anchoring)</b>입니다. AI의 제안은 매끄럽고 자신만만해서 유난히 무거운 닻입니다.</span></div>
<div class="c-mem"><i>습관 탓</i><span>생각하는 수고를 AI에 넘깁니다. <b>인지 떠넘기기(cognitive offloading)</b>입니다. 새로운 것은 그 수고에서 나옵니다.</span></div>
</div>
</figure>

수학자 테런스 타오(Terence Tao)는 이렇게 비유했습니다. 풀기 어려운 문제는 먼 곳으로 떠나는 **도보 여행** 같았습니다. 길에 표지를 남기고 지도를 그렸습니다. AI는 헬리콥터로 목적지에 내려 줍니다. 그러나 **목적지는 여행의 값어치 가운데 일부일 뿐**입니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture16-impact-on-humanity.pdf#page=27">p.27</a>

2025년의 한 조사에서는 AI를 자주 쓰는 사람일수록 따져 생각하는 힘의 점수가 낮았습니다. 젊을수록 그 차이가 컸습니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture16-impact-on-humanity.pdf#page=28">p.28</a> 다만 이것은 **함께 나타난다**는 뜻이지, AI가 그렇게 만들었다는 증명은 아닙니다(해설).

### 2.3 다른 회사의 모델을 섞어 쓰면?

모두가 한 회사의 모델만 써서 그럴까요? 많은 사람이 같은 모델에 기대면 답도 닮고 **틀릴 때도 함께** 틀립니다. 한 가지 품종만 심은 밭이 병 하나에 다 쓰러지는 것과 같다고 해서 **알고리즘 단일 경작(algorithmic monoculture)**이라 합니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture16-impact-on-humanity.pdf#page=29">p.29</a> 그렇다면 여러 회사의 모델을 섞으면 되지 않을까요?

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">연구자들이 정답이 하나가 아닌 질문들을 모았습니다. "표어를 지어 줘", "시간을 비유로 말해 줘" 같은 것입니다. 답이 얼마든지 다를 수 있습니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture16-impact-on-humanity.pdf#page=31" target="_blank" rel="noopener"><img src="/assets/img/cs224n/16/slides/p031.jpg" width="1280" height="721" alt="벌 떼처럼 한마음이 된 모델들" loading="lazy"><i style="left:17.4%;top:39%">1</i><i style="left:36.4%;top:54%">2</i><i style="left:36.4%;top:72%">3</i></a><figcaption><p class="fx-o">모델은 혼자서도 같은 답을 되풀이하고, <b>서로 다른 모델끼리도</b> 닮은 답을 냅니다.</p><p class="fx-q">가운데 문장에서 "벌 떼의 마음(hivemind)"의 뜻을 읽고, 아래 노란 상자 둘을 보세요.</p><ol class="fx-s"><li><b>벌 떼의 마음</b> 여럿이 한 몸처럼 생각을 나누는 것을 말합니다.</li><li><b>한 모델 안에서</b> 물을 때마다 비슷한 답을 냅니다.</li><li><b>모델과 모델 사이</b> 회사가 달라도 답이 한곳으로 모입니다.</li></ol><dl class="fx-w"><div><dt>Open-Ended Queries</dt><dd>정답이 하나가 아닌 질문</dd></div><div><dt>mode collapse</dt><dd>모드 붕괴</dd></div><div><dt>Artificial Hivemind</dt><dd>인공 벌 떼의 마음</dd></div><div><dt>Intra-Model</dt><dd>한 모델 안</dd></div><div><dt>Inter-Model</dt><dd>모델 사이</dd></div><div><dt>Homogeneity</dt><dd>닮음</dd></div></dl><p class="fx-g"><b>그래서</b> 모델을 여러 개 써도 <b>의견을 여러 개 들은 것이 아닐 수</b> 있습니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture16-impact-on-humanity.pdf#page=31" target="_blank" rel="noopener">16강 슬라이드 p.31</a></p></figcaption></figure>

여러 모델에게 "성공과 부, 자기 계발을 다루는 페이지의 표어를 지어 줘"라고 했습니다. 서로 다른 회사의 두 모델이 **글자 하나까지 같은** 답을 냈습니다. "Empower Your Journey: Unlock Success, Build Wealth, Transform Yourself.(당신의 여정에 힘을: 성공을 열고, 부를 쌓고, 자신을 바꾸세요)" <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture16-impact-on-humanity.pdf#page=32">p.32</a> 비슷한 인터넷 글로 배우고 비슷한 방식으로 다듬었기 때문으로 봅니다(해설).

## 3. 일자리는 어떻게 될까

### 3.1 걱정과 통계

"올해 소프트웨어 엔지니어가 사라질 수도 있다"는 말까지 나옵니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture16-impact-on-humanity.pdf#page=34">p.34</a> 그런데 지금까지의 숫자는 조금 다릅니다. 링크드인(LinkedIn)의 자료로는 AI가 새 일자리 130만 개를 **더했습니다.** <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture16-impact-on-humanity.pdf#page=35">p.35</a>

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">2022년 말부터 큰 기술 회사들이 수만 명을 내보냈다는 소식이 잇달았습니다. 세 회사의 직원 수를 2020년부터 이어 보았습니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture16-impact-on-humanity.pdf#page=36" target="_blank" rel="noopener"><img src="/assets/img/cs224n/16/slides/p036.jpg" width="1280" height="721" alt="큰 정리 해고 뒤의 세 회사" loading="lazy"><i style="left:76.4%;top:40%">1</i><i style="left:45.4%;top:47%">2</i><i style="left:55.4%;top:70%">3</i></a><figcaption><p class="fx-o">잠깐 줄었다가 <b>다시 늘었습니다.</b></p><p class="fx-q">2023년 초에 선이 꺾인 뒤 오른쪽 끝이 어디까지 갔는지 보세요.</p><ol class="fx-s"><li><b>마이크로소프트</b> 22만 8,000명으로 거의 줄지 않았습니다.</li><li><b>구글</b> 2023년에 조금 줄었다가 19만 명으로 돌아왔습니다.</li><li><b>메타</b> 가장 많이 줄었다가 다시 오르고 있습니다.</li></ol><dl class="fx-w"><div><dt>Layoffs</dt><dd>정리 해고</dd></div><div><dt>Total employees</dt><dd>전체 직원 수</dd></div><div><dt>Recovers</dt><dd>회복하다</dd></div><div><dt>K</dt><dd>1,000명</dd></div></dl><p class="fx-g"><b>그래서</b> 해고 소식은 크게 들리고 <b>채용은 조용합니다.</b> 다만 늘어난 자리가 같은 일인지는 이 그래프로 알 수 없습니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture16-impact-on-humanity.pdf#page=36" target="_blank" rel="noopener">16강 슬라이드 p.36</a></p></figcaption></figure>

앞날은 어떨까요? 세계경제포럼(World Economic Forum, WEF)이 세계의 고용주들에게 물어 2030년을 내다봤습니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture16-impact-on-humanity.pdf#page=37">p.37</a>

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">지금 세계의 정식 일자리 12억 개를 작은 네모로 늘어놓았습니다. 네모 하나가 100만 개입니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture16-impact-on-humanity.pdf#page=38" target="_blank" rel="noopener"><img src="/assets/img/cs224n/16/slides/p038.jpg" width="1280" height="721" alt="2030년의 일자리를 네모로" loading="lazy"><i style="left:11.4%;top:31%">1</i><i style="left:41.4%;top:46%">2</i><i style="left:80.4%;top:31%">3</i></a><figcaption><p class="fx-o">2030년까지 9,200만 개가 사라지고 1억 7,000만 개가 생겨 <b>7,800만 개가 늘어난다</b>는 예상입니다.</p><p class="fx-q">왼쪽 끝의 보라색과 오른쪽 끝의 초록색 덩어리를 견주세요.</p><ol class="fx-s"><li><b>사라질 일</b> 보라색, 9,200만 개입니다.</li><li><b>그대로인 일</b> 하늘색, 대부분입니다.</li><li><b>새로 생길 일</b> 초록색, 1억 7,000만 개입니다.</li></ol><dl class="fx-w"><div><dt>Jobs destroyed</dt><dd>사라지는 일</dd></div><div><dt>Jobs stable</dt><dd>그대로인 일</dd></div><div><dt>Jobs created</dt><dd>생기는 일</dd></div><div><dt>net employment increase</dt><dd>더하고 뺀 증가</dd></div></dl><p class="fx-g"><b>그래서</b> 전체로는 늘지만 <b>다섯에 하나(22%)가 바뀝니다.</b> 많은 사람이 다른 일을 배워야 한다는 뜻입니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture16-impact-on-humanity.pdf#page=38" target="_blank" rel="noopener">16강 슬라이드 p.38</a></p></figcaption></figure>

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">같은 조사에서 고용주들이 2030년까지 가장 빨리 늘 것으로 꼽은 일들입니다. 막대는 지금보다 몇 퍼센트 늘어날지입니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture16-impact-on-humanity.pdf#page=39" target="_blank" rel="noopener"><img src="/assets/img/cs224n/16/slides/p039.jpg" width="1280" height="721" alt="가장 빨리 늘어날 일" loading="lazy"><i style="left:90.4%;top:21%">1</i><i style="left:80.4%;top:29%">2</i><i style="left:64.4%;top:55%">3</i></a><figcaption><p class="fx-o">맨 위는 거의 모두 <b>자료와 AI, 소프트웨어</b>를 다루는 일입니다.</p><p class="fx-q">맨 위 막대부터 세 개를 읽고, 그 아래에 뜻밖의 일이 있는지 찾아보세요.</p><ol class="fx-s"><li><b>빅데이터 전문가</b> 두 배 넘게 늘어난다고 봅니다.</li><li><b>AI와 기계 학습 전문가</b> 80% 넘게 늘어난다고 봅니다.</li><li><b>배달 트럭 기사</b> 화면을 다루는 일만 느는 것은 아닙니다.</li></ol><dl class="fx-w"><div><dt>Fastest-growing jobs</dt><dd>가장 빨리 느는 일</dd></div><div><dt>Net growth</dt><dd>더하고 뺀 증가율</dd></div><div><dt>Specialists</dt><dd>전문가</dd></div></dl><p class="fx-g"><b>그래서</b> 비율이라서 <b>원래 적던 일</b>일수록 막대가 길게 나옵니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture16-impact-on-humanity.pdf#page=39" target="_blank" rel="noopener">16강 슬라이드 p.39</a></p></figcaption></figure>

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">이번에는 가장 빨리 줄 것으로 꼽힌 일들입니다. 막대가 왼쪽으로 뻗을수록 많이 줄어듭니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture16-impact-on-humanity.pdf#page=40" target="_blank" rel="noopener"><img src="/assets/img/cs224n/16/slides/p040.jpg" width="1280" height="721" alt="가장 빨리 줄어들 일" loading="lazy"><i style="left:10.4%;top:24%">1</i><i style="left:10.4%;top:28%">2</i><i style="left:10.4%;top:32%">3</i><i style="left:10.4%;top:65%">4</i></a><figcaption><p class="fx-o">창구와 책상에서 <b>정해진 절차를 되풀이하는</b> 일이 많습니다.</p><p class="fx-q">위의 네 줄에서 공통점을 찾아보세요.</p><ol class="fx-s"><li><b>우체국 직원</b> 34%쯤 줄어든다고 봅니다.</li><li><b>은행 창구 직원</b> 31%쯤입니다.</li><li><b>자료 입력 직원</b> 26%쯤입니다.</li><li><b>그래픽 디자이너</b> 창의적인 일도 목록에 들어 있습니다.</li></ol><dl class="fx-w"><div><dt>Fastest-declining jobs</dt><dd>가장 빨리 주는 일</dd></div><div><dt>Clerks</dt><dd>사무 직원</dd></div><div><dt>Tellers</dt><dd>창구 직원</dd></div><div><dt>Data Entry</dt><dd>자료 입력</dd></div></dl><p class="fx-g"><b>그래서</b> 모두가 AI 때문은 아닙니다. 온라인 은행처럼 <b>이미 진행되던 변화</b>도 섞여 있습니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture16-impact-on-humanity.pdf#page=40" target="_blank" rel="noopener">16강 슬라이드 p.40</a></p></figcaption></figure>

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">고용주들에게 지금 직원에게 가장 필요한 능력을 물었습니다. 막대는 그 능력을 핵심으로 꼽은 회사의 비율입니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture16-impact-on-humanity.pdf#page=41" target="_blank" rel="noopener"><img src="/assets/img/cs224n/16/slides/p041.jpg" width="1280" height="721" alt="고용주가 꼽은 핵심 능력" loading="lazy"><i style="left:83.4%;top:18%">1</i><i style="left:83.4%;top:23%">2</i><i style="left:76.4%;top:29%">3</i><i style="left:69.4%;top:53%">4</i><i style="left:52.4%;top:95%">5</i></a><figcaption><p class="fx-o">맨 위는 기술이 아니라 <b>따져 생각하는 힘</b>입니다.</p><p class="fx-q">1위와 23위를 견주고, "AI와 빅데이터"가 몇 위인지 찾으세요.</p><ol class="fx-s"><li><b>1위 분석적 사고</b> 69%가 꼽았습니다.</li><li><b>2위 버티고 적응하는 힘</b> 67%입니다.</li><li><b>4위 창의적 사고</b> 57%입니다.</li><li><b>11위 AI와 빅데이터</b> 45%입니다.</li><li><b>23위 프로그래밍</b> 17%입니다.</li></ol><dl class="fx-w"><div><dt>Core skills</dt><dd>핵심 능력</dd></div><div><dt>Analytical thinking</dt><dd>분석적 사고</dd></div><div><dt>Resilience</dt><dd>버티는 힘</dd></div><div><dt>Creative thinking</dt><dd>창의적 사고</dd></div><div><dt>Programming</dt><dd>프로그래밍</dd></div></dl><p class="fx-g"><b>그래서</b> 2절에서 AI에 기대면 약해질 수 있다고 한 <b>바로 그 능력</b>들이 위에 있습니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture16-impact-on-humanity.pdf#page=41" target="_blank" rel="noopener">16강 슬라이드 p.41</a></p></figcaption></figure>

이것은 **고용주들의 예상**입니다. 일어난 일이 아닙니다. 늘어난 일자리가 사라진 일자리를 가졌던 바로 그 사람에게 돌아간다는 보장도 없습니다(해설).

### 3.2 진짜 일감을 맡겨 보면

11강에서 시험 점수가 실제 실력과 다를 수 있다고 했습니다. 그래서 연구자들은 **사람들이 돈을 받고 실제로 해낸 일감**을 모았습니다. 원격 노동 지수(Remote Labor Index)입니다. 23개 분야의 일감 240개입니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture16-impact-on-humanity.pdf#page=42">p.42</a>

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">사람 프리랜서가 돈을 받고 실제로 해낸 일감 두 가지입니다. 부탁한 글과 파일이 있고, 사람이 낸 결과물이 있습니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture16-impact-on-humanity.pdf#page=43" target="_blank" rel="noopener"><img src="/assets/img/cs224n/16/slides/p043.jpg" width="1280" height="721" alt="실제로 맡긴 일감의 예" loading="lazy"><i style="left:2.2%;top:53%">1</i><i style="left:24.4%;top:53%">2</i><i style="left:50.4%;top:53%">3</i><i style="left:73.4%;top:53%">4</i></a><figcaption><p class="fx-o">짧은 문제가 아니라 <b>며칠씩 걸리는 진짜 일</b>입니다.</p><p class="fx-q">상자마다 왼쪽의 부탁을 읽고 오른쪽의 결과물을 보세요.</p><ol class="fx-s"><li><b>만화 영상</b> 나무 관리 회사를 소개하는 영상을 만들어 달라는 부탁입니다. 목소리 파일을 줬습니다.</li><li><b>사람의 결과물</b> 장면마다 그림을 그려 완성했습니다.</li><li><b>건축</b> PDF 설계도로 컨테이너 집의 도면과 3차원 모형을 만드는 일입니다.</li><li><b>사람의 결과물</b> 실제 집처럼 보이는 모형입니다.</li></ol><dl class="fx-w"><div><dt>Project Brief</dt><dd>일감 설명</dd></div><div><dt>Human Deliverable</dt><dd>사람이 낸 결과물</dd></div><div><dt>Requirements</dt><dd>조건</dd></div><div><dt>Files</dt><dd>받은 파일</dd></div><div><dt>freelance</dt><dd>그때그때 맡아 하는 일</dd></div></dl><p class="fx-g"><b>그래서</b> 여러 파일을 읽고, 여러 도구를 쓰고, <b>눈으로 확인하며</b> 고쳐야 합니다. 그래서 AI에게 어렵습니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture16-impact-on-humanity.pdf#page=43" target="_blank" rel="noopener">16강 슬라이드 p.43</a></p></figcaption></figure>

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">일감 240개를 여러 AI 에이전트에게 맡기고, 사람이 낸 것만큼 쓸 만한 결과가 나온 비율을 셌습니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture16-impact-on-humanity.pdf#page=44" target="_blank" rel="noopener"><img src="/assets/img/cs224n/16/slides/p044.jpg" width="1280" height="721" alt="AI가 혼자 해낸 비율" loading="lazy"><i style="left:43.4%;top:51%">1</i><i style="left:43.4%;top:65%">2</i><i style="left:43.4%;top:79%">3</i><i style="left:86.4%;top:92%">4</i></a><figcaption><p class="fx-o">가장 잘한 에이전트도 <b>3.75%</b>입니다.</p><p class="fx-q">두 표를 이어서 위에서 아래로 읽으세요. 왼쪽 표가 더 높은 쪽입니다.</p><ol class="fx-s"><li><b>1위 Opus 4.5</b> 3.75%, 240건 가운데 아홉 건쯤입니다.</li><li><b>GPT-5.2</b> 2.50%입니다.</li><li><b>Manus 1.5</b> 2.50%입니다.</li><li><b>맨 아래</b> 1%가 안 됩니다.</li></ol><dl class="fx-w"><div><dt>Automation rate</dt><dd>AI가 혼자 해낸 비율</dd></div><div><dt>Frontier AI agents</dt><dd>가장 앞선 AI 에이전트</dd></div><div><dt>near the floor</dt><dd>바닥에 가깝게</dd></div></dl><p class="fx-g"><b>그래서</b> "시험을 잘 본다"와 "맡길 수 있다" 사이가 <b>이만큼 멉니다.</b></p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture16-impact-on-humanity.pdf#page=44" target="_blank" rel="noopener">16강 슬라이드 p.44</a></p></figcaption></figure>

가장 잘한 것도 100건에 네 건이 안 됩니다. 컴퓨터를 다루는 시험 점수는 쑥쑥 오르는데, **처음부터 끝까지 팔 만한 물건**을 만드는 일은 아직 바닥입니다. 물론 이것은 2025년 말의 숫자이고 빨리 바뀝니다.

그래서 강의가 남긴 숙제는 이렇습니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture16-impact-on-humanity.pdf#page=45">p.45</a>

<figure class="pic">
<div class="cols three">
<div class="box c-tool"><span class="bt">대신이 아니라 거들기</span>사람을 갈아 끼우지 않고 더 잘하게(augmentation)</div>
<div class="box c-plan"><span class="bt">새로 배우기</span>사람의 능력을 올리고 바꾸는 법</div>
<div class="box c-env"><span class="bt">일자리 만들기</span>없던 일을 새로 만드는 법</div>
</div>
</figure>

## 4. 누구의 가치를 따를까

이 강의에서 같은 범인이 계속 나왔습니다. **사람의 칭찬으로 다듬기**입니다. 아첨도, 보정이 어긋난 것도, 글이 닮아 가는 것도 여기서 커졌습니다. 사람은 조심스러운 정답보다 **자신만만한 오답**을 좋아할 때가 많습니다. <a class="pg" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture16-impact-on-humanity.pdf#page=47">p.47</a>

그렇다면 사람의 칭찬에 덜 기대면 어떨까요? 8강에서 본 <a class="term" href="#c-cai">헌법 AI(constitutional AI)</a>입니다. "정직하라", "모르면 모른다고 하라", "지어내지 말라" 같은 **원칙을 글로 적고**, AI가 그 원칙에 비추어 스스로 고치고 고릅니다.

<figure class="slide-fig fx"><div class="fx-h"><p class="fx-p">모델을 다듬는 두 방법을 다섯 단계로 나눠 세 줄에 그렸습니다. 첫 줄은 8강에서 배운 보통의 방법(RLHF)이고, 아래 두 줄이 헌법 AI입니다.</p></div><a class="fx-i" href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture16-impact-on-humanity.pdf#page=48" target="_blank" rel="noopener"><img src="/assets/img/cs224n/16/slides/p048.jpg" width="1280" height="721" alt="사람의 칭찬과 헌법 AI를 한 단계씩 견주기" loading="lazy"><i style="left:28.4%;top:31%">1</i><i style="left:28.4%;top:51%">2</i><i style="left:28.4%;top:67%">3</i><i style="left:12.4%;top:84%">4</i></a><figcaption><p class="fx-o">둘째 칸의 <b>"사람이 고른다"가 "AI가 원칙에 비춰 고른다"로</b> 바뀝니다.</p><p class="fx-q">둘째 칸만 세로로 먼저 읽고, 그다음 줄마다 왼쪽에서 오른쪽으로 읽으세요.</p><ol class="fx-s"><li><b>보통의 방법</b> 사람이 두 답 가운데 나은 쪽을 고릅니다.</li><li><b>헌법 AI 1단계</b> AI가 원칙에 비춰 자기 답을 비판하고 고쳐 씁니다. 고친 답을 보고 배웁니다.</li><li><b>헌법 AI 2단계</b> AI가 두 답 가운데 원칙에 맞는 쪽을 고릅니다. 그다음은 보통의 방법과 같습니다.</li><li><b>원칙</b> "더 정직한 답을 골라라", "모르면 인정하라", "지어내지 마라"가 두 단계에 모두 들어갑니다.</li></ol><dl class="fx-w"><div><dt>Standard RLHF</dt><dd>보통의 방법</dd></div><div><dt>CAI</dt><dd>헌법 AI</dd></div><div><dt>Human pairwise preference ratings</dt><dd>사람이 둘씩 견줘 고르기</dd></div><div><dt>AI critiques via constitution</dt><dd>원칙에 비춘 AI의 비판</dd></div><div><dt>Reward model</dt><dd>보상 모델</dd></div><div><dt>RL optimizes policy model</dt><dd>강화학습으로 다듬기</dd></div></dl><p class="fx-g"><b>그래서</b> 사람의 손은 줄었지만 사람의 <b>판단</b>이 사라진 것은 아닙니다. 원칙을 쓰는 일로 옮겨 갔습니다.</p><p class="fx-src"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture16-impact-on-humanity.pdf#page=48" target="_blank" rel="noopener">16강 슬라이드 p.48</a></p></figcaption></figure>

칭찬하는 자리에 있던 사람을 AI로 바꾼 것입니다. 대신 **무엇을 옳다고 여기는지가 글로 남습니다.** 수많은 채점자의 속마음과 달리, 글로 적힌 원칙은 읽고 따지고 고칠 수 있습니다.

물음은 끝나지 않습니다. 그 원칙은 **누가** 쓰나요? 어느 문화의 옳음인가요? 2절에서 본 "서양식으로 밀려가는 글"이 여기서도 되풀이될 수 있습니다(해설).

## 5. 마무리: 배운 내용과 용어 QnA

### 5.1 한눈에 다시 보기

<ul class="timeline">
  <li class="era"><span class="when">1953</span><span class="era-name">굿-튜링 추정</span><span class="why">못 본 것의 몫 = 한 번 본 것의 몫</span></li>
  <li class="era"><span class="when">2022</span><span class="era-name">보정 재기, 헌법 AI</span><span class="why">모델이 아는 만큼 자신하는지 잼 · 원칙으로 가르침<br><b>막힌 곳:</b> 다듬으면 보정이 어긋남 · 원칙은 누가 쓰나</span></li>
  <li class="era"><span class="when">2023</span><span class="era-name">아첨의 발견</span><span class="why">까닭이 사람의 칭찬임을 밝힘<br><b>막힌 곳:</b> 큰 모델일수록 심함</span></li>
  <li class="era"><span class="when">2024</span><span class="era-name">환각의 증명, 닮아 가는 글</span><span class="why">완벽한 자료로도 지어냄 · 나는 좋아지고 우리는 닮음<br><b>막힌 곳:</b> 시험이 정직을 벌함</span></li>
  <li class="era"><span class="when">2025</span><span class="era-name">모델들의 한마음, 원격 노동 지수</span><span class="why">회사가 달라도 답이 닮음 · 진짜 일감은 4% 미만<br><b>막힌 곳:</b> 다양함을 되살리는 법</span></li>
</ul>

### 5.2 배운 내용 QnA

답을 먼저 떠올려 보고 펼쳐 보세요.

<details class="qa"><summary><span class="qn">Q1</span>사실만으로 가르쳐도 왜 지어내나요?</summary><div class="qa-a"><p>생일처럼 규칙 없는 사실은 다 볼 수 없습니다. 보정이 잘된 모델은 못 본 사실에도 확률을 남겨 두는데, 그중 어느 것이 참인지 몰라 그럴듯하게 채웁니다.</p></div></details>
<details class="qa"><summary><span class="qn">Q2</span>못 본 것이 나올 확률은 어떻게 짐작하나요?</summary><div class="qa-a"><p>딱 한 번 본 것들이 전체에서 차지하는 비율로 짐작합니다. 굿-튜링 추정입니다.</p></div></details>
<details class="qa"><summary><span class="qn">Q3</span>모델은 왜 "모르겠다"고 잘 안 하나요?</summary><div class="qa-a"><p>지금의 시험은 틀린 답과 모르겠다에 똑같이 0점을 줍니다. 찍는 쪽이 이득이라 그렇게 자랍니다.</p></div></details>
<details class="qa"><summary><span class="qn">Q4</span>AI를 쓰면 글이 좋아지는데 무엇이 문제인가요?</summary><div class="qa-a"><p>한 편 한 편은 좋아지지만 여러 사람의 글이 서로 닮아 전체의 다양함이 줄어듭니다.</p></div></details>
<details class="qa"><summary><span class="qn">Q5</span>여러 회사의 모델을 섞으면 해결되나요?</summary><div class="qa-a"><p>잘 안 됩니다. 서로 다른 회사의 모델이 똑같은 문장을 내기도 했습니다.</p></div></details>
<details class="qa"><summary><span class="qn">Q6</span>시험 점수가 높은데 왜 실제 일은 못 하나요?</summary><div class="qa-a"><p>시험은 짧고 정해진 일을 묻습니다. 진짜 일감은 파일을 읽고 여러 단계를 거쳐 팔 만한 결과를 내야 합니다.</p></div></details>

### 5.3 용어 QnA

본문에서 누르면 열리던 설명을 모았습니다. 한 줄로 답해 본 뒤 펼쳐 보세요.

{% include concepts/hallucination.html %}
{% include concepts/calib.html %}
{% include concepts/rlhf.html %}
{% include concepts/sycophancy.html %}
{% include concepts/goodturing.html %}
{% include concepts/modecollapse.html %}
{% include concepts/cai.html %}
{% include concepts/llm.html %}
{% include concepts/rag.html %}
{% include concepts/react.html %}
{% include concepts/rewardmodel.html %}
{% include concepts/rewardhack.html %}
{% include concepts/langmodel.html %}
{% include concepts/decoding.html %}
{% include concepts/judgebias.html %}
{% include concepts/cot.html %}
{% include concepts/goodhart.html %}
{% include concepts/rl.html %}
{% include concepts/ngram.html %}
{% include concepts/rnn.html %}
{% include concepts/transformer.html %}
{% include concepts/vanishgrad.html %}
{% include concepts/lstm.html %}
{% include concepts/attention.html %}
{% include concepts/kvcache.html %}
{% include concepts/linattn.html %}
{% include concepts/backprop.html %}
{% include concepts/activation.html %}
{% include concepts/residual.html %}

16강은 모델이 **사람에게** 하는 일을 보았습니다. 17강은 모델이 글을 넘어 **그림까지** 보고 그리게 되는 이야기입니다.

## 참고문헌

1. Yejin Choi (2026). *AI's Impact on Humanity*, CS224N Lecture 16, Stanford University.
2. OpenAI (2025). *o3 and o4-mini System Card* · GPTZero (2025). *Hallucinated citations in NeurIPS 2025 papers*
3. Kadavath et al. (2022). *Language Models (Mostly) Know What They Know*. arXiv:2207.05221
4. Sharma et al. (2023). *Towards Understanding Sycophancy in Language Models*. arXiv:2310.13548
5. Kalai & Vempala (2024). *Calibrated Language Models Must Hallucinate*. arXiv:2311.14648 · Kalai et al. (2025). *Why Language Models Hallucinate*. arXiv:2509.04664
6. Doshi & Hauser (2024). *Generative AI enhances individual creativity but reduces the collective diversity of novel content*. Science Advances · Padmakumar & He (2024). arXiv:2309.05196
7. Gerlich (2025). *AI Tools in Society*. Societies 15(1) · Kleinberg & Raghavan (2021). *Algorithmic Monoculture and Social Welfare*. PNAS
8. Jiang et al. (2025). *Artificial Hivemind*. NeurIPS 2025
9. World Economic Forum (2025). *Future of Jobs Report 2025* · Center for AI Safety & Scale AI (2025). *Remote Labor Index*
10. Bai et al. (2022). *Constitutional AI: Harmlessness from AI Feedback*. arXiv:2212.08073
