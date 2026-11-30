---
title: "토큰화와 다국어 — 모델은 글자를 어떻게 보고, 왜 언어마다 값이 다른가"
subtitle: "CS224N 14강 (초청 강연: Julie Kallini) · 단어·글자·서브워드 토큰화, BPE를 손으로 돌려 보기, strawberry와 SolidGoldMagikarp, 다국어 모델과 토큰화의 불공정"
date: 2026-11-30 00:14:00 +0900
categories: [lectures, tokenization]
tags: [Tokenization, BPE, Subword, Glitch Tokens, Multilinguality, Cross-lingual Transfer, Curse of Multilinguality, Byte-level Models]
summary: "언어 모델이 텍스트를 토큰 ID로 보는 과정에서 출발해, 단어·글자·서브워드 토큰화의 장단점을 비교하고, BPE 학습 알고리즘을 작은 예제로 한 단계씩 돌려 본 뒤, 철자 세기와 글리치 토큰 같은 실패 사례, 다국어 모델의 언어 간 전이와 다국어의 저주, 그리고 언어마다 토큰 수가 달라 생기는 불공정과 바이트 수준 모델이라는 대안까지 다룹니다."
series: "Stanford CS224N 딥러닝 자연어 처리"
lecture_no: 14
lecture_date: "2026-02-19 (목)"
part: "6부 · 초청 강연과 더 넓은 질문"
deck: true
---

<aside class="source-box"><p class="source-h">이 글은</p><p>Stanford CS224N 14강을 공부하며 한국어로 정리한 비공식 노트입니다. 원본 슬라이드와 영상은 아래에 그대로 띄워 두었고, 이 글은 그 내용을 풀어 쓴 해설입니다. 본문 그림은 원본 슬라이드 페이지를 옮겨 온 것으로, 캡션에 쪽수와 출처를 적었습니다.</p><table><tr><th>강의</th><td>Stanford <a href="https://web.stanford.edu/class/cs224n/" rel="noopener">CS224N: Natural Language Processing with Deep Learning</a> (2026 겨울) · Julie Kallini (초청 강연)</td></tr><tr><th>회차</th><td>14강 · Guest Lecture: Tokenization and Multilinguality · 2026-02-19 (목) · 7주차</td></tr><tr><th>원본 슬라이드</th><td><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture14-guest-julie-tokenization-multilinguality.pdf" rel="noopener">PDF 열기</a></td></tr><tr><th>강의 영상</th><td><span class="muted">2026 겨울 학기 영상은 수강생에게만 공개됩니다. 같은 주제의 공개 영상이 없어 슬라이드만 싣습니다. 지난 학기 공개 강의는 <a href="https://www.youtube.com/playlist?list=PLoROMvodv4rOaMFbaqxPDoLWjDaRAdP9D" rel="noopener">CS224N 2024 재생목록</a>에 있습니다.</span></td></tr></table></aside>

<div class="tldr" markdown="1">
TL;DR

- 언어 모델은 글자를 보지 않습니다. **토크나이저**가 텍스트를 **토큰 ID**로 바꾸고, 모델은 그 ID로 임베딩을 찾아 씁니다. 토큰화는 모델이 학습하기도 전에 무엇을 어떻게 배울지, 시퀀스가 얼마나 길지를 정합니다.
- **단어 토큰화**는 어휘가 너무 크고 모르는 단어(OOV)를 못 다룹니다. **글자·바이트 토큰화**는 OOV가 없지만 시퀀스가 너무 깁니다. 그 사이의 **서브워드 토큰화**, 특히 **BPE**가 오늘날 모든 주요 LLM의 표준입니다.
- BPE는 바이트에서 시작해 **가장 자주 붙어 나오는 쌍을 합치기**를 원하는 어휘 크기까지 반복합니다. 새 텍스트는 학습한 **병합 규칙을 순서대로** 적용해 쪼갭니다.
- 서브워드는 만능이 아닙니다. 모델은 "strawberry"의 r을 직접 셀 수 없고, 토크나이저 학습 데이터와 모델 학습 데이터가 어긋나면 **SolidGoldMagikarp** 같은 글리치 토큰이 생깁니다.
- 다국어 모델은 영어로만 파인튜닝해도 다른 언어에서 과제를 푸는 **언어 간 전이**를 보이지만, 언어를 너무 많이 넣으면 **다국어의 저주**로 성능이 떨어집니다. 그리고 같은 뜻의 문장이 언어에 따라 **최대 15배** 많은 토큰이 되어, 비영어 사용자는 **돈을 더 내고 성능은 덜 받습니다.**
</div>

## 원본 슬라이드와 영상

Stanford가 공개한 2026 겨울 학기 원본 슬라이드입니다. Stanford 박사과정 Julie Kallini의 초청 강연이고, 같은 강연의 공개 영상은 없어 슬라이드만 싣습니다.

<div class="orig-block"><div class="orig-pdf-wrap"><iframe class="orig-pdf" data-src="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture14-guest-julie-tokenization-multilinguality.pdf#view=FitH" title="CS224N 14강 원본 슬라이드"></iframe><button class="orig-load" type="button">원본 슬라이드 펼치기<small>PDF 4MB · Stanford 서버에서 불러옵니다</small></button></div><p class="orig-cap">원본 슬라이드 · Stanford CS224N · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture14-guest-julie-tokenization-multilinguality.pdf" rel="noopener">새 탭에서 열기</a></p></div>

토큰화는 7강에서 BPE를 짧게 소개했습니다([7강 노트](/lectures/llm-training/2026/11/30/cs224n-07-pretraining.html)). 이번 강의는 BPE를 직접 손으로 돌려 보고, 토큰화가 어디서 깨지는지, 그리고 영어 바깥에서 무슨 일이 생기는지까지 깊게 들어갑니다. 한국어로 LLM을 쓰는 사람에게 특히 가까운 이야기입니다.

## 1. 단어란 무엇인가

2강의 word2vec은 중심 단어로 주변 단어를 예측했고, 4강의 언어 모델은 다음 단어를 예측했습니다. 그런데 **텍스트를 어떻게 단어로 쪼갤까요?** 언어 모델의 어휘는 어떻게 정할까요?

"We'd sat back on the grass, and time flew by as we looked at the Milky Way." 이 문장에는 단어가 몇 개일까요? 공백으로 나누면 17개에 구두점 2개입니다. 그런데 "We'd"는 we + had로 두 단어일까요, 한 단어일까요? "looked"의 -ed, "Milky"의 -y는 중요해 보입니다.

언어학에서는 의미나 문법 기능을 가진 최소 단위를 **형태소**라고 부릅니다. "looked"는 look + -ed로 형태소 2개입니다. 그런데 "sat"(sit + 과거)이나 "flew"(fly + 과거)는 형태소가 하나일까요? "Milky Way"는 하나의 개체인데 형태소 셋으로 봐야 할까요? 경계가 생각보다 모호합니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture14-guest-julie-tokenization-multilinguality.pdf#page=7" target="_blank" rel="noopener"><img src="/assets/img/cs224n/14/p007.jpg" alt="같은 문장을 쪼개는 여러 방법: 글자, 형태소, 단어, 구. 언어 모델에게는 어느 것이 가장 좋을까? (원본 슬라이드 p.7)" loading="lazy"></a><figcaption>같은 문장을 쪼개는 여러 방법: 글자, 형태소, 단어, 구. 언어 모델에게는 어느 것이 가장 좋을까? · 출처: Stanford CS224N 14강 슬라이드 p.7 (Julie Kallini (초청 강연)) · 원 그림: Julie Kallini · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture14-guest-julie-tokenization-multilinguality.pdf#page=7" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
글자, 형태소, 단어, 구. 텍스트를 쪼개는 유용한 방법은 여럿입니다. 언어 모델에게는 무엇이 가장 좋을까요?

## 2. 언어 모델은 텍스트를 어떻게 보나

언어 모델에게 언어의 기본 단위는 **토큰**입니다. **토큰화**는 텍스트를 토큰으로 쪼개는 과정이고, **토크나이저**는 텍스트와 토큰 시퀀스 사이를 번역합니다. **어휘** V는 알려진 토큰의 집합입니다.

"We looked at the Milky Way."를 토크나이저에 넣으면 [2167, 10802, 540, 290, 10282, 5781, 0] 같은 **토큰 ID**가 나옵니다. 290은 " the", 540은 " at", 10802는 " looked"입니다(공백이 토큰 앞에 붙어 있는 데 주의하세요). 모델은 이 ID로 **임베딩 행렬에서 한 행을 찾아** 벡터를 얻습니다. 2강의 단어 벡터와 같은 원리입니다.

애초에 왜 토큰화가 필요할까요? 모델은 날것의 텍스트를 읽을 수 없습니다. 문자열을 임베딩 시퀀스로 바꾸는 사상이 필요합니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture14-guest-julie-tokenization-multilinguality.pdf#page=15" target="_blank" rel="noopener"><img src="/assets/img/cs224n/14/p015.jpg" alt="토큰화는 언어 모델 바깥의 전처리 단계다. 텍스트를 토큰 ID로 인코딩해 모델에 넣고, 모델이 낸 ID를 다시 텍스트로 디코딩한다 (원본 슬라이드 p.15)" loading="lazy"></a><figcaption>토큰화는 언어 모델 바깥의 전처리 단계다. 텍스트를 토큰 ID로 인코딩해 모델에 넣고, 모델이 낸 ID를 다시 텍스트로 디코딩한다 · 출처: Stanford CS224N 14강 슬라이드 p.15 (Julie Kallini (초청 강연)) · 원 그림: Julie Kallini · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture14-guest-julie-tokenization-multilinguality.pdf#page=15" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
토큰화는 보통 **전처리 단계**이지, 언어 모델의 핵심 부분이 아닙니다. 그런데도 모델이 학습하기도 **전에** 모델이 무엇을 어떻게 배울지에 영향을 줍니다. 효율에도 영향을 줍니다. 같은 문장이 토큰 3개가 될 수도, 15개가 될 수도 있습니다(시퀀스 길이). 그리고 어휘가 3만 2천 개면 입력 임베딩 행렬이 d × 32,000이 됩니다(파라미터 수).

## 3. 단어, 글자, 그 사이

### 단어 토큰화

공백으로 나눈 단어와 구두점을 토큰으로 쓰고, 말뭉치에서 가장 자주 나오는 상위 |V|개 단어만 어휘로 남긴다고 합시다.

- **장점**: 의미 있는 언어 단위입니다. 임베딩 하나 ≈ 해석 가능한 의미 하나.
- **단점**:
  - **단어가 너무 많습니다.** 어휘가 거대해집니다. 그리고 **지프의 법칙**(단어 빈도는 빈도 순위에 반비례)에 따라 아주 드문 단어가 긴 꼬리를 이룹니다.
  - **언어는 계속 변합니다.** Merriam-Webster 대학 사전은 12판에서 "rizz"를 포함해 새 단어 5천 개를 추가했습니다.
  - **모르는 단어(OOV) 문제**: 규칙으로 전처리하거나(오타 "importaNt" → "important", "ESPRESSSOOO" → "ESPRESSO"), 모르는 단어를 전부 UNK 토큰 하나로 바꿉니다. 그러면 "Zipf's law is importaNt in NLP."가 "UNK law is UNK in NLP."가 됩니다.

### 글자·바이트 토큰화

개별 글자나 바이트를 토큰으로 씁니다. 글자와 바이트는 다릅니다. 😀은 글자 1개지만 바이트 4개, 地는 글자 1개에 바이트 3개입니다(한글 음절도 UTF-8로 3바이트입니다). CharBERT, CANINE, Charformer, ByT5 같은 모델이 있습니다.

- **장점**: 어휘가 작고, 모든 입력을 덮어 **OOV가 없고**, 철자를 직접 봅니다.
- **단점**: **시퀀스가 매우 깁니다.** 더 높은 수준의 표현을 만들기 어려울 수도 있습니다(논쟁 중).

### 서브워드 토큰화

단어의 효율과 글자의 커버리지를 합칠 수 없을까요? 해법은 **서브워드**, 즉 단어 또는 단어의 일부를 토큰으로 쓰는 것입니다. 핵심은 어휘를 사람이 정하지 않고 **데이터와 알고리즘으로** 정한다는 점입니다. 인접한 텍스트 조각의 말뭉치 빈도로 어휘를 만듭니다. 그래서 "We'd"처럼 직관적인 분할이 나올 때도 있지만, 대부분은 " Milky", " looked"처럼 언어학적 경계와 맞지 않습니다.

대표 알고리즘은 셋입니다.

- **BPE**(Sennrich et al., 2016): 바이트에서 시작해, 가장 자주 붙어 나오는 이웃 토큰을 반복해서 합칩니다.
- **WordPiece**(Wu et al., 2016): BPE와 비슷하지만, 합친 뒤 **데이터 우도를 가장 높이는** 쌍을 합칩니다. BERT가 씁니다.
- **유니그램 언어 모델**(Kudo, 2018): 반대로 큰 어휘(모든 부분 문자열)에서 시작해 원하는 크기가 될 때까지 토큰을 버립니다.

왜 BPE에 집중할까요? **현재 주요 LLM이 전부 BPE를 씁니다.** GPT-2가 유행시켰고 OpenAI가 표준을 세웠습니다. 단순하고, 구현이 쉽고, 효율적이고, 결정적입니다. 어휘 크기는 Gemini 2.x/Gemma 3가 26만 2천, Llama 4가 20만 1천, GPT-4o/GPT-5/o 시리즈가 20만, Qwen3가 15만 1천, Llama 3와 DeepSeek V3/R1이 12만 8천 정도입니다.

## 4. BPE를 손으로 돌려 보기

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture14-guest-julie-tokenization-multilinguality.pdf#page=25" target="_blank" rel="noopener"><img src="/assets/img/cs224n/14/p025.jpg" alt="BPE 학습 알고리즘: 공백으로 미리 쪼개고, 바이트로 어휘를 초기화한 뒤, 어휘가 N에 이를 때까지 가장 잦은 쌍을 새 토큰으로 합치고 말뭉치를 갱신한다 (원본 슬라이드 p.25)" loading="lazy"></a><figcaption>BPE 학습 알고리즘: 공백으로 미리 쪼개고, 바이트로 어휘를 초기화한 뒤, 어휘가 N에 이를 때까지 가장 잦은 쌍을 새 토큰으로 합치고 말뭉치를 갱신한다 · 출처: Stanford CS224N 14강 슬라이드 p.25 (Julie Kallini (초청 강연)) · 원 그림: Julie Kallini · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture14-guest-julie-tokenization-multilinguality.pdf#page=25" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
필요한 건 학습 말뭉치 D와 원하는 어휘 크기 N입니다.

1. 공백으로 **미리 쪼갭니다(pre-tokenize).**
2. 어휘 V를 D에 나오는 **바이트들**로 초기화합니다.
3. D를 토큰(바이트) 시퀀스로 바꿉니다.
4. |V| < N인 동안 반복합니다. (a) D의 모든 인접 쌍 개수를 셉니다. (b) 가장 잦은 쌍 (vᵢ, vⱼ)을 새 토큰 vₙ = vᵢvⱼ로 합칩니다. (c) D의 모든 vᵢvⱼ를 vₙ으로 바꿉니다.

말뭉치는 영어 잰말놀이 "Peter Piper picked a peck of pickled peppers"입니다. 공백으로 쪼개면 Peter, _Piper, _picked, _a, _peck, _of, _pickled, _peppers입니다(공백을 _로 표시하고 단어 앞에 붙였습니다). 초기 어휘는 등장하는 바이트들 {_, a, c, d, e, f, i, k, l, o, p, P, r, s, t}입니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture14-guest-julie-tokenization-multilinguality.pdf#page=30" target="_blank" rel="noopener"><img src="/assets/img/cs224n/14/p030.jpg" alt="첫 단계의 쌍 빈도표: &quot;_ + p&quot;와 &quot;p + e&quot;가 4번으로 가장 잦고, &quot;c + k&quot;와 &quot;e + r&quot;이 3번이다 (원본 슬라이드 p.30)" loading="lazy"></a><figcaption>첫 단계의 쌍 빈도표: "_ + p"와 "p + e"가 4번으로 가장 잦고, "c + k"와 "e + r"이 3번이다 · 출처: Stanford CS224N 14강 슬라이드 p.30 (Julie Kallini (초청 강연)) · 원 그림: Julie Kallini · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture14-guest-julie-tokenization-multilinguality.pdf#page=30" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
쌍을 세 보면 **_ + p**와 **p + e**가 4번으로 가장 많습니다. 동점이니 하나를 고릅니다. 슬라이드는 _ + p를 골라 새 토큰 **_p**를 만듭니다. 말뭉치의 "_ p"를 전부 "_p"로 바꾸고, 어휘와 병합 목록에 추가합니다.

말뭉치가 바뀌었으니 **빈도표를 다시 셉니다.** 이번엔 c + k와 e + r이 3번으로 가장 많습니다. **ck**를 만들고, 다시 세고, **er**을 만들고… 이렇게 여섯 번 합치면 이렇게 됩니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture14-guest-julie-tokenization-multilinguality.pdf#page=52" target="_blank" rel="noopener"><img src="/assets/img/cs224n/14/p052.jpg" alt="여섯 번 병합한 뒤: 병합 목록은 _p, ck, er, _pe, _pi, _pick 순서이고, 말뭉치에서 &quot;_pick&quot;이 두 번 하나의 토큰이 됐다 (원본 슬라이드 p.52)" loading="lazy"></a><figcaption>여섯 번 병합한 뒤: 병합 목록은 _p, ck, er, _pe, _pi, _pick 순서이고, 말뭉치에서 "_pick"이 두 번 하나의 토큰이 됐다 · 출처: Stanford CS224N 14강 슬라이드 p.52 (Julie Kallini (초청 강연)) · 원 그림: Julie Kallini · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture14-guest-julie-tokenization-multilinguality.pdf#page=52" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
병합 목록은 순서대로 1. _ + p → _p, 2. c + k → ck, 3. e + r → er, 4. _p + e → _pe, 5. _p + i → _pi, 6. _pi + ck → _pick. "picked"와 "pickled"에 공통으로 들어 있는 **_pick**이 하나의 토큰이 됐습니다. 원하는 어휘 크기에 이를 때까지 이걸 계속합니다.

### 새 텍스트를 토큰화하기

학습이 끝나면 새 텍스트는 어떻게 쪼갤까요? **바이트로 쪼갠 뒤, 병합 규칙을 학습한 순서대로** 적용합니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture14-guest-julie-tokenization-multilinguality.pdf#page=54" target="_blank" rel="noopener"><img src="/assets/img/cs224n/14/p054.jpg" alt="테스트 시점 토큰화: &quot; pier&quot;를 바이트로 쪼갠 뒤 병합 규칙을 순서대로 적용하면 _p i e r → _p i er → _pi er이 된다 (원본 슬라이드 p.54)" loading="lazy"></a><figcaption>테스트 시점 토큰화: " pier"를 바이트로 쪼갠 뒤 병합 규칙을 순서대로 적용하면 _p i e r → _p i er → _pi er이 된다 · 출처: Stanford CS224N 14강 슬라이드 p.54 (Julie Kallini (초청 강연)) · 원 그림: Julie Kallini · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture14-guest-julie-tokenization-multilinguality.pdf#page=54" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
말뭉치에 없던 단어 " pier"를 봅시다. 바이트로 쪼개면 _ p i e r. 규칙 1(_ + p)을 적용하면 _p i e r. 규칙 2(c + k)는 해당 없음. 규칙 3(e + r)으로 _p i er. 규칙 4(_p + e)는 _p 옆이 i라 해당 없음. 규칙 5(_p + i)로 **_pi er**. 규칙 6은 해당 없음. 결과는 토큰 두 개 [_pi, er]입니다. 처음 보는 단어도 UNK 없이 조각으로 표현됩니다. [Tiktokenizer](https://tiktokenizer.vercel.app/)에서 실제 토크나이저들이 텍스트를 어떻게 쪼개는지 직접 볼 수 있습니다.

### 공백으로 미리 쪼개는 게 늘 맞을까

BPE는 보통 공백으로 미리 쪼갭니다. 그런데 중국어, 일본어, 태국어는 단어를 공백으로 나누지 않습니다. "on the other hand", "depend on" 같은 여러 단어 표현도 있습니다.

- **SentencePiece**(Kudo & Richardson, 2018): 알고리즘이 아니라 **라이브러리**입니다. BPE와 유니그램 LM을 구현하고, **공백을 어휘의 기본 기호로** 다룹니다. T5, Llama 2, XLM-R, Gemma 등 다국어 모델이 많이 씁니다.
- **SuperBPE**(Liu et al., 2025): 먼저 서브워드를 배우고, 그다음 공백 제약을 풀어 여러 단어에 걸친 **슈퍼워드** 토큰을 배우는 커리큘럼입니다. 어휘를 줄이고 추론 연산도 줄입니다.

> **핵심:** BPE는 **압축 알고리즘**입니다. 자주 같이 나오는 조각을 하나로 묶어 시퀀스를 줄입니다. 모든 것을 어휘로 표현할 수 있고(OOV 없음), "picked"와 "picking"처럼 표현을 일부 공유합니다. 하지만 그 단위가 언어학적으로 의미 있는 단위라는 보장은 없습니다.

## 5. 토큰화가 깨지는 곳

### 사례 1 — strawberry에 r이 몇 개?

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture14-guest-julie-tokenization-multilinguality.pdf#page=59" target="_blank" rel="noopener"><img src="/assets/img/cs224n/14/p059.jpg" alt="철자 문제: GPT-2는 strawberry를 [&quot;str&quot;, &quot;aw&quot;, &quot;berry&quot;]로, GPT-4o는 한 토큰으로 본다. 어느 쪽이든 모델은 r을 직접 셀 수 없다 (원본 슬라이드 p.59)" loading="lazy"></a><figcaption>철자 문제: GPT-2는 strawberry를 ["str", "aw", "berry"]로, GPT-4o는 한 토큰으로 본다. 어느 쪽이든 모델은 r을 직접 셀 수 없다 · 출처: Stanford CS224N 14강 슬라이드 p.59 (Julie Kallini (초청 강연)) · 원 그림: Julie Kallini · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture14-guest-julie-tokenization-multilinguality.pdf#page=59" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
한때 유명했던 질문입니다. "strawberry에 r이 몇 개?" ChatGPT는 2개라고 답했습니다(코드로 확인하라고 하면 3개라고 답했고요). 모델은 글자가 아니라 **서브워드 조각**을 봅니다. GPT-2는 strawberry를 ["str", "aw", "berry"]로 쪼개고, GPT-4o는 단어 전체를 **불투명한 토큰 하나**로 봅니다. 어느 쪽이든 r을 직접 셀 수 없습니다.

더 넓게 보면 서브워드 모델은 이런 걸 어려워합니다.

- **철자 말하기**: 토큰을 한 번도 학습하지 않은 글자로 분해해야 합니다.
- **문자열 뒤집기**: 토크나이저가 주지 않는 글자 단위 접근이 필요합니다.
- **오타에 대한 강건성**: 글자 하나만 바뀌어도 BPE 병합 경계가 다 바뀌어 **전혀 다른 토큰 시퀀스**가 나올 수 있습니다.

모델에게 언어의 원자는 글자가 아니라 서브워드입니다. 글자 수준 과제는 토큰에 명시적으로 담겨 있지 않은 정보를 모델이 **역설계하도록** 강요합니다.

### 사례 2 — 글리치 토큰

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture14-guest-julie-tokenization-multilinguality.pdf#page=61" target="_blank" rel="noopener"><img src="/assets/img/cs224n/14/p061.jpg" alt="글리치 토큰: 토크나이저 학습 데이터에는 많았지만 모델 학습 데이터에는 거의 없던 토큰은 임베딩이 제대로 학습되지 않아 이상하게 동작한다. 대표 사례가 SolidGoldMagikarp (원본 슬라이드 p.61)" loading="lazy"></a><figcaption>글리치 토큰: 토크나이저 학습 데이터에는 많았지만 모델 학습 데이터에는 거의 없던 토큰은 임베딩이 제대로 학습되지 않아 이상하게 동작한다. 대표 사례가 SolidGoldMagikarp · 출처: Stanford CS224N 14강 슬라이드 p.61 (Julie Kallini (초청 강연)) · 원 그림: Julie Kallini; Land & Bartolo (2024) · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture14-guest-julie-tokenization-multilinguality.pdf#page=61" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
토크나이저와 모델은 **서로 다른 말뭉치로** 학습될 수 있습니다. 그러면 어떤 토큰은 어휘에 들어갔지만 모델 학습 데이터에는 거의 없거나 아예 없습니다. 그런 토큰의 임베딩은 무작위 초기값에 가깝거나 제대로 학습되지 않아, 모델이 **정의되지 않은 행동**을 합니다.

유명한 예가 **SolidGoldMagikarp**입니다. 토크나이저 학습 데이터에 과하게 많이 나온 Reddit 사용자 이름이라 토큰 하나가 됐는데, GPT-3에게 이 토큰을 따라 하거나 설명하라고 하면 "distribute"라는 단어에 대해 엉뚱한 소리를 하거나, 질문을 피하거나, 따라 하지 못했습니다. "Fishing for Magikarp"(Land & Bartolo, 2024)는 이런 글리치 토큰을 자동으로 찾는 방법을 만들었고, GPT-2, LLaMA 2/3, OLMo, Qwen 등 **많은 모델에 흔하다**는 걸 보였습니다.

단순한 호기심거리가 아닙니다. 어휘 자리를 낭비하고, **적대적 공격의 표면**이 됩니다. 교훈: 토크나이저와 다른 데이터로 모델을 학습시키지 마세요.

## 6. 다국어 — 영어 바깥의 세계

### 왜 다국어가 중요한가

세계에는 7,000개가 넘는 언어가 있습니다. 세계 인구의 약 20%가 영어를 하지만, **영어가 모국어인 사람은 약 5%**뿐입니다. 번역, 언어 간 정보 검색, 언어를 섞어 쓰는 코드 스위칭처럼 실제 수요는 다국어입니다. NLP 도구가 영어에서만 잘 된다면 세계 대부분을 배제하는 기술을 만드는 셈입니다.

그런데 언어의 다양성과 달리, 커먼 크롤의 **40~45%가 영어**입니다. 디지털 텍스트와 레이블 데이터, 도구가 풍부한 **고자원 언어**와 그렇지 않은 **저자원 언어**가 나뉩니다. 타갈로그어, 암하라어, 요루바어 같은 많은 저자원 언어는 커먼 크롤의 0.01%도 안 됩니다.

### 다국어 언어 모델과 언어 간 전이

다국어 언어 모델은 **구조적으로 보통 LM과 똑같습니다.** 같은 트랜스포머, 같은 학습 목적. 차이는 토크나이저와 LM을 **여러 언어 데이터로** 학습한다는 것뿐입니다. mBERT(104개 언어), XLM-R(100개), mT5(101개), BLOOM(46개)이 대표적이고, GPT-4나 Llama 같은 요즘 모델은 명시적이지 않게 다국어입니다. 예전에는 XLM(2019)처럼 두 언어의 병렬 문장을 이어 붙여 함께 마스킹하는 번역 언어 모델링(TLM)을 쓰기도 했습니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture14-guest-julie-tokenization-multilinguality.pdf#page=67" target="_blank" rel="noopener"><img src="/assets/img/cs224n/14/p067.jpg" alt="언어 간 전이: 100개 언어로 사전 학습한 XLM-R을 영어 감성 데이터로만 파인튜닝해도, 프랑스어·독일어·중국어 문장의 감성을 맞힌다 (원본 슬라이드 p.67)" loading="lazy"></a><figcaption>언어 간 전이: 100개 언어로 사전 학습한 XLM-R을 영어 감성 데이터로만 파인튜닝해도, 프랑스어·독일어·중국어 문장의 감성을 맞힌다 · 출처: Stanford CS224N 14강 슬라이드 p.67 (Julie Kallini (초청 강연)) · 원 그림: Julie Kallini; Conneau et al. (2020), XLM-R · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture14-guest-julie-tokenization-multilinguality.pdf#page=67" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
놀라운 건 **언어 간 전이**입니다. XLM-R을 100개 언어 2.5TB 커먼 크롤로 마스크 언어 모델링해 사전 학습하고, **영어** 감성 분석 데이터로만 파인튜닝합니다. 그런데 "Film magnifique !"(프랑스어), "Schrecklicher Service"(독일어), "非常好的体验"(중국어)의 감성도 맞힙니다. 공유된 다국어 표현 공간 덕분에, 목표 언어 레이블 없이도 사전 학습한 어느 언어에서든 예측할 수 있습니다. 번역 언어 모델링 없이도요.

어휘가 겹치면 도움이 됩니다(Limisiewicz et al., 2023; Kallini et al., 2025a). 겹치는 어휘가 분리된 어휘보다 낫고, 더 많이 겹칠수록 대체로 전이가 좋습니다. 형태는 같지만 뜻이 다른 "가짜 친구" 토큰도 유용한 언어 간 임베딩을 만드는 데 도움이 됩니다. 그래도 언어마다 충분한 어휘 배분은 필요합니다. XLM-V는 어휘를 XLM-R의 4배인 100만 토큰으로 늘려 커버리지를 높였지만 효율 비용이 컸습니다.

### 다국어의 저주

그럼 영어로 파인튜닝해서 다국어 LM에 새 언어를 맡기면 끝일까요? 꼭 그렇진 않습니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture14-guest-julie-tokenization-multilinguality.pdf#page=69" target="_blank" rel="noopener"><img src="/assets/img/cs224n/14/p069.jpg" alt="다국어의 저주: 모델 용량을 고정하고 언어 수를 늘리면, 처음엔 저자원 언어가 전이로 이득을 보지만 결국 고자원·저자원 언어 모두 성능이 떨어진다 (원본 슬라이드 p.69)" loading="lazy"></a><figcaption>다국어의 저주: 모델 용량을 고정하고 언어 수를 늘리면, 처음엔 저자원 언어가 전이로 이득을 보지만 결국 고자원·저자원 언어 모두 성능이 떨어진다 · 출처: Stanford CS224N 14강 슬라이드 p.69 (Julie Kallini (초청 강연)) · 원 그림: Conneau et al. (2020), XLM-R · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture14-guest-julie-tokenization-multilinguality.pdf#page=69" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
**다국어의 저주**(XLM-R 논문): 언어를 추가하면 언어 간 전이가 좋아지지만, **어느 지점까지만**입니다. 모델 용량을 고정하면, 언어 간 자연어 추론(XNLI)에서 XLM-R의 정확도가 7개 언어일 때 71.8%에서 100개 언어일 때 67.7%로 떨어집니다. 모델의 파라미터는 유한하고, 언어가 늘수록 언어마다 돌아가는 "몫"이 줄기 때문입니다. 영어, 프랑스어 같은 고자원 언어는 언어가 늘수록 떨어지고, 저자원 언어는 처음엔 전이로 이득을 보다가 결국 함께 떨어집니다.

## 7. 다국어 토큰화 — 같은 말, 다른 값

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture14-guest-julie-tokenization-multilinguality.pdf#page=62" target="_blank" rel="noopener"><img src="/assets/img/cs224n/14/p062.jpg" alt="같은 문장을 ChatGPT 토크나이저로 쪼개면: 영어 21토큰(75글자), 프랑스어 27토큰(95글자), 소말리어 30토큰(88글자), 태국어 36토큰(79글자) (원본 슬라이드 p.62)" loading="lazy"></a><figcaption>같은 문장을 ChatGPT 토크나이저로 쪼개면: 영어 21토큰(75글자), 프랑스어 27토큰(95글자), 소말리어 30토큰(88글자), 태국어 36토큰(79글자) · 출처: Stanford CS224N 14강 슬라이드 p.62 (Julie Kallini (초청 강연)) · 원 그림: Julie Kallini · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture14-guest-julie-tokenization-multilinguality.pdf#page=62" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
같은 뜻의 문장 "We'd sat back on the grass…"를 ChatGPT 토크나이저로 쪼개 봅니다. 영어는 75글자에 **21토큰**입니다. 프랑스어는 95글자로 더 긴데도 27토큰. 소말리어는 88글자에 30토큰. 태국어는 79글자로 영어와 비슷한 길이인데 **36토큰**이고, 일부 글자는 한 글자가 여러 바이트 토큰으로 쪼개져 깨진 문자로 표시됩니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture14-guest-julie-tokenization-multilinguality.pdf#page=71" target="_blank" rel="noopener"><img src="/assets/img/cs224n/14/p071.jpg" alt="토큰화가 만드는 언어 간 불공정: 같은 내용을 표현하는 데 필요한 평균 토큰 수가 문자 체계에 따라 크게 다르다. 라틴 문자가 가장 적고, 텔루구·조지아·티베트 문자는 몇 배에 이른다 (원본 슬라이드 p.71)" loading="lazy"></a><figcaption>토큰화가 만드는 언어 간 불공정: 같은 내용을 표현하는 데 필요한 평균 토큰 수가 문자 체계에 따라 크게 다르다. 라틴 문자가 가장 적고, 텔루구·조지아·티베트 문자는 몇 배에 이른다 · 출처: Stanford CS224N 14강 슬라이드 p.71 (Julie Kallini (초청 강연)) · 원 그림: Ahia et al. (2023), Do All Languages Cost the Same? · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture14-guest-julie-tokenization-multilinguality.pdf#page=71" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
문제는 **모델을 학습하기도 전에, 토크나이저에서** 시작됩니다.

- 토큰화는 사전 학습 데이터 크기만큼이나 중요할 수 있습니다(Rust et al., 2021).
- 같은 내용의 텍스트가 언어에 따라 토큰 길이가 **최대 15배** 차이 납니다(Petrov et al., 2023).
- **비영어 사용자는 상업 LM API에서 돈을 더 냅니다**(Ahia et al., 2023). OpenAI API를 22개 언어로 체계적으로 분석했더니, 많은 언어 사용자가 같은 의미에 돈을 더 내고, 결과는 더 나쁘고, 그런데 그 사용자들은 API가 이미 덜 감당할 만한 지역에 몰려 있었습니다.
- **서브워드 비옥도**(fertility, 단어 하나가 평균 몇 개의 서브워드 토큰이 되는가)와 다운스트림 성능은 **강한 음의 상관**이 있습니다.

API는 토큰 단위로 과금하고, 문맥 창도 토큰 단위로 잽니다. 토큰이 많이 드는 언어는 같은 돈으로 더 적게 말하고, 같은 문맥 창에 더 적게 담습니다. (그림에서 한글은 라틴 문자, 일본어와 함께 왼쪽, 즉 토큰이 적게 드는 쪽에 있습니다. 해설자 참고: 이건 이 연구의 측정 기준이고, 실제 비용은 토크나이저 버전에 따라 다릅니다.)

### 글자·바이트 토큰화를 다시 보기

다국어 문제는 글자·바이트 토큰화를 다시 볼 또 하나의 이유입니다. mBERT의 글자 수준 대응 모델인 Google의 **CANINE**은 유니코드 전체를 다루기 때문에, **한 번도 본 적 없는 언어도** 처리할 수 있었습니다.

문제였던 긴 시퀀스도 구조를 바꿔 효율적으로 다룰 수 있습니다. 창의적인 아키텍처 연구의 기회입니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture14-guest-julie-tokenization-multilinguality.pdf#page=73" target="_blank" rel="noopener"><img src="/assets/img/cs224n/14/p073.jpg" alt="MrT5: 바이트 수준 모델 ByT5에 학습 가능한 삭제 게이트를 달아, 대부분의 처리를 바이트 일부만으로 하도록 시퀀스를 동적으로 줄인다. 언어마다 다른 압축률을 스스로 배운다 (원본 슬라이드 p.73)" loading="lazy"></a><figcaption>MrT5: 바이트 수준 모델 ByT5에 학습 가능한 삭제 게이트를 달아, 대부분의 처리를 바이트 일부만으로 하도록 시퀀스를 동적으로 줄인다. 언어마다 다른 압축률을 스스로 배운다 · 출처: Stanford CS224N 14강 슬라이드 p.73 (Julie Kallini (초청 강연)) · 원 그림: Kallini et al. (2025b), MrT5 · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture14-guest-julie-tokenization-multilinguality.pdf#page=73" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
- **MrT5**(Kallini et al., 2025b, 강연자 본인의 연구): ByT5에 **학습 가능한 삭제 게이트**를 달아, 앞쪽 몇 층 뒤에 필요 없는 바이트를 지우고 나머지 층은 줄어든 시퀀스로 처리합니다. 언어마다 다른 압축률을 스스로 배웁니다.
- **Byte Latent Transformer**(Pagnoni et al., 2025), **계층적 자기회귀 트랜스포머**(Neitemeier et al., 2025), **H-Nets**(Hwang et al., 2025), Bolmo, EvaByte 등 바이트 수준 모델링을 위한 새 구조가 쏟아지고 있습니다.

바이트 토큰화는 서브워드의 다른 문제도 풉니다. 모든 바이트가 학습 데이터에 나오니 **글리치 토큰이 없고**, 글자 단위 조작과 잡음에 **강건하고**, 단어의 **글자 구성을 직접** 봅니다.

강연은 처음 질문으로 돌아가며 끝납니다. 바이트·글자 수준 모델은 의미 있는 단위를 **아키텍처 안에서 스스로 배웁니다(잠재 토큰화).** 그렇다면 글자, 형태소, 단어, 구라는 여러 단위를 **한꺼번에** 포착하는 데 더 가까이 갈 수 있지 않을까요?

## 8. 정리

> **핵심:** 토큰화는 모델이 보는 세계의 해상도를 정합니다. BPE는 효율적이고 보편적이지만, 글자를 가리고, 데이터 어긋남에 취약하고, 언어마다 다른 값을 매깁니다.

- **토큰화의 영향**: 모델이 무엇을 배울지, 시퀀스 길이, 임베딩 파라미터 수.
- **단어 vs 글자 vs 서브워드**: 의미 단위 vs 커버리지 vs 둘의 절충. 주요 LLM은 모두 BPE.
- **BPE**: 바이트에서 시작해 가장 잦은 쌍 합치기 반복. 새 텍스트는 병합 규칙을 순서대로.
- **실패 사례**: 철자 세기·뒤집기·오타, 글리치 토큰.
- **다국어**: 언어 간 전이와 다국어의 저주. 같은 내용에 최대 15배 다른 토큰 수, 비영어 사용자의 비용과 성능 불이익.
- **대안**: 바이트 수준 모델과 잠재 토큰화(MrT5, BLT, H-Nets).

## 셀프 체크

답을 먼저 떠올려 보고 펼쳐 보세요.

<details class="qa"><summary><span class="qn">Q1</span>토큰화가 언어 모델의 효율에 영향을 주는 두 가지 방식은?</summary><div class="qa-a"><p>시퀀스 길이(같은 문장이 몇 개의 토큰이 되는가)와 파라미터 수(어휘 크기만큼 입력 임베딩 행렬과 출력 층이 커짐).</p></div></details>

<details class="qa"><summary><span class="qn">Q2</span>단어 토큰화와 글자·바이트 토큰화의 대표적 단점은 각각?</summary><div class="qa-a"><p>단어 토큰화는 어휘가 거대하고 드문 단어의 긴 꼬리와 모르는 단어(OOV) 문제가 있습니다. 글자·바이트 토큰화는 OOV는 없지만 시퀀스가 매우 길어집니다.</p></div></details>

<details class="qa"><summary><span class="qn">Q3</span>병합 규칙이 1. _+p, 2. c+k, 3. e+r, 4. _p+e, 5. _p+i, 6. _pi+ck일 때 " peck"은 어떻게 토큰화되나요?</summary><div class="qa-a"><p>_ p e c k → 규칙 1로 _p e c k → 규칙 2로 _p e ck → 규칙 4로 _pe ck. 결과는 [_pe, ck]입니다(규칙 6은 _pi가 아니라 _pe라 적용되지 않습니다).</p></div></details>

<details class="qa"><summary><span class="qn">Q4</span>글리치 토큰은 왜 생기나요?</summary><div class="qa-a"><p>토크나이저와 언어 모델을 다른 말뭉치로 학습해서, 토크나이저 데이터에는 많아 어휘에 들어갔지만 모델 학습 데이터에는 거의 없는 토큰이 생기기 때문입니다. 그 토큰의 임베딩이 제대로 학습되지 않아 이상하게 동작합니다.</p></div></details>

<details class="qa"><summary><span class="qn">Q5</span>다국어의 저주란? 왜 생기나요?</summary><div class="qa-a"><p>모델 용량을 고정한 채 언어를 계속 추가하면 어느 지점 이후 성능이 떨어지는 현상입니다(XLM-R의 XNLI가 7개 언어 71.8%에서 100개 언어 67.7%로). 유한한 파라미터를 더 많은 언어가 나눠 써서 언어마다 몫이 줄기 때문입니다.</p></div></details>

<details class="qa"><summary><span class="qn">Q6</span>토큰화가 비영어 사용자에게 불공정한 이유는?</summary><div class="qa-a"><p>같은 내용이 언어에 따라 최대 15배 많은 토큰이 되어, 토큰 단위로 과금하고 문맥 창을 재는 API에서 돈을 더 내고 같은 창에 덜 담습니다. 게다가 서브워드 비옥도가 높을수록 다운스트림 성능도 낮아집니다.</p></div></details>

## 참고문헌

1. Sennrich, Haddow & Birch (2016), *Neural Machine Translation of Rare Words with Subword Units*, ACL; Wu et al. (2016), *Google's Neural Machine Translation System*; Kudo (2018), *Subword Regularization*, ACL.
2. Kudo & Richardson (2018), *SentencePiece*, EMNLP; Liu et al. (2025), *SuperBPE: Space Travel for Language Models*.
3. Land & Bartolo (2024), *Fishing for Magikarp: Automatically Detecting Under-trained Tokens in Large Language Models*, EMNLP; Edman et al. (2024), *CUTE: Measuring LLMs' Understanding of Their Tokens*, EMNLP.
4. Conneau et al. (2020), *Unsupervised Cross-lingual Representation Learning at Scale* (XLM-R), ACL; Limisiewicz et al. (2023), *Tokenization Impacts Multilingual Language Modeling*, Findings of ACL.
5. Rust et al. (2021), *How Good is Your Tokenizer?*, ACL; Petrov et al. (2023), *Language Model Tokenizers Introduce Unfairness Between Languages*, NeurIPS; Ahia et al. (2023), *Do All Languages Cost the Same? Tokenization in the Era of Commercial Language Models*, EMNLP.
6. Clark et al. (2022), *CANINE*, TACL; Xue et al. (2022), *ByT5*, TACL; Kallini et al. (2025), *MrT5: Dynamic Token Merging for Efficient Byte-level Language Models*, ICLR.
7. Pagnoni et al. (2025), *Byte Latent Transformer: Patches Scale Better Than Tokens*, ACL; Hwang et al. (2025), *Dynamic Chunking for End-to-End Hierarchical Sequence Modeling* (H-Nets).
8. Julie Kallini (2026). *CS224N: Natural Language Processing with Deep Learning*, Lecture 14 (Guest): Tokenization and Multilinguality, Stanford University. <https://web.stanford.edu/class/cs224n/>

<p class="small muted">이 글은 공개된 강의 슬라이드를 바탕으로 공부하며 다시 쓴 비공식 노트입니다. 본문 그림은 원 슬라이드 페이지를 옮겨 왔고, 캡션에 슬라이드 쪽수와 원 그림의 출처를 적었습니다. 해설자가 덧붙인 예시는 본문에 그렇게 표시했습니다.</p>
