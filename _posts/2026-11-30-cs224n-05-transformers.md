---
title: "어텐션과 트랜스포머 — 순환을 버리고 전부를 한 번에 보기"
subtitle: "CS224N 5강 · seq2seq 어텐션, 셀프 어텐션, 위치 표현, 멀티헤드, 트랜스포머 블록"
date: 2026-11-30 00:05:00 +0900
categories: [lectures, transformers]
tags: [Attention, Self-Attention, Transformer, Multi-Head Attention, Positional Encoding, LayerNorm]
summary: "seq2seq의 병목을 푸는 어텐션에서 출발해, 어텐션만으로 순환을 대체하는 셀프 어텐션을 만들고, 순서·비선형성·미래 가리기라는 세 장벽을 넘은 뒤, 멀티헤드 어텐션, 스케일드 닷 프로덕트, 잔차 연결, 레이어 정규화로 트랜스포머 디코더·인코더·인코더-디코더를 조립합니다."
series: "Stanford CS224N 딥러닝 자연어 처리"
lecture_no: 5
lecture_date: "2026-01-20 (화)"
part: "2부 · 트랜스포머와 기말 프로젝트"
deck: true
---

<aside class="source-box"><p class="source-h">이 글은</p><p>Stanford CS224N 5강을 공부하며 한국어로 정리한 비공식 노트입니다. 원본 슬라이드와 영상은 아래에 그대로 띄워 두었고, 이 글은 그 내용을 풀어 쓴 해설입니다. 본문 그림은 원본 슬라이드 페이지를 옮겨 온 것으로, 캡션에 쪽수와 출처를 적었습니다.</p><table><tr><th>강의</th><td>Stanford <a href="https://web.stanford.edu/class/cs224n/" rel="noopener">CS224N: Natural Language Processing with Deep Learning</a> (2026 겨울) · Diyi Yang</td></tr><tr><th>회차</th><td>5강 · Transformers · 2026-01-20 (화) · 3주차</td></tr><tr><th>원본 슬라이드</th><td><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture05-transformers.pdf" rel="noopener">PDF 열기</a></td></tr><tr><th>강의 영상</th><td><a href="https://youtu.be/LWMzyfvuehA" rel="noopener">YouTube에서 보기</a> · <span class="muted">2026 겨울 학기 영상은 수강생에게만 공개되어, 같은 주제를 다룬 공개 영상(2023 겨울 8강 · Self-Attention and Transformers)으로 대신합니다.</span></td></tr></table></aside>

<div class="tldr" markdown="1">
TL;DR

- **어텐션**은 디코더가 매 단계 인코더의 모든 은닉 상태를 **직접 들여다보고** 필요한 곳에 집중하게 합니다. 병목을 풀고, 기울기 소실에 지름길을 내고, 정렬(alignment)까지 공짜로 줍니다.
- 어텐션의 본질은 **가중 평균**입니다. 쿼리가 모든 키와 부드럽게 맞춰 보고, 그 가중치로 값을 더합니다. 검색 테이블의 "부드러운" 버전입니다.
- 어텐션만으로 순환을 대체한 것이 **셀프 어텐션**입니다. 다만 세 장벽이 있습니다. **순서 개념이 없고**(→ 위치 표현), **비선형성이 없고**(→ 피드포워드 층), **미래를 엿볼 수 있습니다**(→ 마스킹).
- 여기에 **멀티헤드 어텐션**, √(d/h)로 나누는 **스케일링**, **잔차 연결**, **레이어 정규화**를 더하면 트랜스포머 블록이 됩니다. 마스킹하면 디코더, 마스킹을 빼면 인코더입니다.
- 남은 숙제는 시퀀스 길이에 대해 **제곱으로 늘어나는 계산량**입니다. 그런데 실제 대형 모델은 거의 모두 이 제곱 비용 어텐션을 그대로 씁니다.
</div>

## 원본 슬라이드와 영상

Stanford가 공개한 2026 겨울 학기 원본 슬라이드입니다. 영상은 2026 학기 것이 공개되지 않아, 같은 주제를 다룬 2023 겨울 학기 8강(Self-Attention and Transformers)을 걸어 두었습니다.

<div class="orig-block"><div class="orig-pdf-wrap"><iframe class="orig-pdf" data-src="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture05-transformers.pdf#view=FitH" title="CS224N 5강 원본 슬라이드"></iframe><button class="orig-load" type="button">원본 슬라이드 펼치기<small>PDF 2MB · Stanford 서버에서 불러옵니다</small></button></div><p class="orig-cap">원본 슬라이드 · Stanford CS224N · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture05-transformers.pdf" rel="noopener">새 탭에서 열기</a></p></div>

<div class="orig-block"><div class="orig-video"><iframe src="https://www.youtube-nocookie.com/embed/LWMzyfvuehA" loading="lazy" title="CS224N 2023 겨울 8강 · Self-Attention and Transformers" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen></iframe></div><p class="orig-cap">공개 강의 영상 · 2023 겨울 8강 · Self-Attention and Transformers · <a href="https://youtu.be/LWMzyfvuehA" rel="noopener">YouTube에서 보기</a> (2026 겨울 강의와 내용·순서가 다를 수 있습니다)</p></div>

강의 앞부분 약 20쪽은 4강의 기울기 소실, 기계 번역, seq2seq를 다시 정리합니다. 이 글은 [4강 노트](/lectures/nlp-foundations/2026/11/30/cs224n-04-language-models-rnn.html)에서 다룬 부분은 건너뛰고 병목 문제에서 시작합니다.

## 1. 병목을 우회하는 길 — 어텐션

4강 마지막 그림을 떠올려 보세요. 인코더 RNN이 "il a m'entarté"를 읽고 남긴 **마지막 은닉 상태 하나**가 원문에 대한 모든 정보를 디코더에 넘겨야 했습니다.

가장 단순한 개선부터 생각해 봅시다. 마지막 상태 하나 대신 **모든 은닉 상태를 평균** 내면 어떨까요? 실제로 문장 분류에서는 마지막 상태보다 모든 상태의 원소별 평균이나 최댓값이 대개 더 낫습니다. 그런데 번역에서 "he"를 생성할 때와 "pie"를 생성할 때 필요한 원문 단어는 다릅니다. 평균은 매번 똑같습니다.

그래서 **가중 평균**이 필요합니다. 그리고 그 가중치를 매번 다르게, 학습으로 정하게 합니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture05-transformers.pdf#page=24" target="_blank" rel="noopener"><img src="/assets/img/cs224n/05/p024.jpg" alt="어텐션은 가중 평균이다: 쿼리가 모든 키와 부드럽게 맞춰지고, 그 가중치로 값을 더한다 (원본 슬라이드 p.24)" loading="lazy"></a><figcaption>어텐션은 가중 평균이다: 쿼리가 모든 키와 부드럽게 맞춰지고, 그 가중치로 값을 더한다 · 출처: Stanford CS224N 5강 슬라이드 p.24 (Diyi Yang) · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture05-transformers.pdf#page=24" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
슬라이드의 비교가 명쾌합니다. **검색 테이블(lookup table)**에서는 쿼리 d가 키 d 하나와 정확히 일치해 값 v4를 돌려줍니다. **어텐션**에서는 쿼리 q가 모든 키 k1…k5와 **부드럽게** 맞춰져 0과 1 사이 가중치를 얻고, 값들을 그 가중치로 곱해 더합니다. 그림의 선 굵기가 가중치입니다. k4와 가장 잘 맞으니 v4가 가장 많이 섞입니다. 슬라이드의 한 줄 요약. **"어텐션은 그냥 가중 평균이다. 가중치를 학습하면 아주 강력해진다."**

### seq2seq에 어텐션 붙이기

디코더가 첫 단어를 만들 차례입니다.

1. 디코더의 현재 은닉 상태와 인코더의 각 은닉 상태를 **내적**해 **어텐션 점수**를 냅니다.
2. 점수에 **소프트맥스**를 씌워 **어텐션 분포**(합이 1인 확률)로 바꿉니다. 첫 단계에서는 "il"에 해당하는 첫 인코더 상태에 대부분의 가중치가 갑니다.
3. 이 분포로 인코더 은닉 상태들의 **가중합**을 구합니다. 이것이 **어텐션 출력**입니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture05-transformers.pdf#page=30" target="_blank" rel="noopener"><img src="/assets/img/cs224n/05/p030.jpg" alt="어텐션 출력: 어텐션 분포로 인코더 은닉 상태의 가중합을 구한다 (원본 슬라이드 p.30)" loading="lazy"></a><figcaption>어텐션 출력: 어텐션 분포로 인코더 은닉 상태의 가중합을 구한다 · 출처: Stanford CS224N 5강 슬라이드 p.30 (Diyi Yang) · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture05-transformers.pdf#page=30" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
4. 어텐션 출력을 디코더 은닉 상태와 **이어 붙여** ŷ₁을 계산합니다. "he".

다음 단계에서도 같은 일을 반복하되, 이번에는 디코더 상태가 바뀌었으니 어텐션이 다른 곳을 봅니다. "hit"를 만들 때는 "a"와 "m'"에, "pie"를 만들 때는 "entarté"에 집중합니다.

### 어텐션이 좋은 이유

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture05-transformers.pdf#page=37" target="_blank" rel="noopener"><img src="/assets/img/cs224n/05/p037.jpg" alt="어텐션은 성능을 올리고, 병목을 풀고, 기울기 소실을 돕고, 해석 가능성과 정렬을 공짜로 준다 (원본 슬라이드 p.37)" loading="lazy"></a><figcaption>어텐션은 성능을 올리고, 병목을 풀고, 기울기 소실을 돕고, 해석 가능성과 정렬을 공짜로 준다 · 출처: Stanford CS224N 5강 슬라이드 p.37 (Diyi Yang) · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture05-transformers.pdf#page=37" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
- **NMT 성능을 크게 올립니다.** 디코더가 원문의 특정 부분에 집중할 수 있어서입니다.
- **사람이 번역하는 방식에 더 가깝습니다.** 사람도 번역하면서 원문을 다시 봅니다. 문장 전체를 외운 뒤 번역하지 않습니다.
- **병목을 풉니다.** 디코더가 원문을 직접 보니 벡터 하나를 거칠 필요가 없습니다.
- **기울기 소실을 돕습니다.** 멀리 떨어진 상태로 가는 **지름길**이 생깁니다.
- **해석할 수 있습니다.** 어텐션 분포를 보면 디코더가 무엇에 집중했는지 보입니다. 그림 오른쪽의 격자가 그것입니다. "m' entarté"가 "hit me with a pie"에 대응하는 **정렬(alignment)이 공짜로** 나옵니다. 아무도 정렬을 가르쳐 주지 않았는데 신경망이 스스로 배웠습니다.

괄호 안의 한 줄도 기억해 두세요. **어텐션은 시퀀스 길이에 대해 제곱 비용이 듭니다.** 강의 끝에서 다시 나옵니다.

어텐션은 seq2seq 번역 전용 기법이 아닙니다. 일반적으로 정의하면 이렇습니다. **값 벡터들의 집합과 쿼리 벡터 하나가 주어졌을 때, 쿼리에 따라 값들의 가중합을 계산하는 기법.** 이때 "쿼리가 값에 어텐드(attend)한다"고 말합니다. seq2seq에서는 디코더 은닉 상태가 쿼리, 인코더 은닉 상태들이 값입니다.

## 2. 순환이 꼭 필요할까?

여기서 강의는 질문을 하나 던집니다. 추상적으로 보면 어텐션은 시퀀스 x의 정보를 신경망의 입력 hₜ로 **전달하는 방법**입니다. 그런데 RNN이 하던 일도 정확히 그것입니다. 정보 전달.

**그렇다면 RNN을 통째로 없애도 되지 않을까요?** 어텐션이 정보를 전달하는 더 나은 방법일지도 모릅니다.

슬라이드의 그림은 2014~2017년 무렵의 순환 기반 모델에서 "수많은 시행착오"를 거쳐 2021년의 "??????"로 가는 화살표를 그립니다. 그 물음표 자리에 들어간 것이 트랜스포머입니다.

### 교차 어텐션에서 셀프 어텐션으로

지금까지 본 어텐션은 **교차 어텐션(cross attention)**이었습니다. yₜ를 만들 때 입력 x에 주의를 기울입니다. 순환을 없애려면 다른 것이 필요합니다. yₜ를 만들 때 **이전 출력 y<ₜ, 즉 자기 자신의 시퀀스**에 주의를 기울이는 것. 이것이 **셀프 어텐션(self attention)**입니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture05-transformers.pdf#page=42" target="_blank" rel="noopener"><img src="/assets/img/cs224n/05/p042.jpg" alt="셀프 어텐션: 같은 시퀀스에서 쿼리, 키, 값을 만든다 (원본 슬라이드 p.42)" loading="lazy"></a><figcaption>셀프 어텐션: 같은 시퀀스에서 쿼리, 키, 값을 만든다 · 출처: Stanford CS224N 5강 슬라이드 p.42 (Diyi Yang) · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture05-transformers.pdf#page=42" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
"Zuko made his uncle tea"라는 문장이 있습니다. 각 단어의 임베딩 xᵢ에 대해:

1. 세 개의 가중치 행렬 Q, K, V로 변환합니다. **쿼리** qᵢ = Qxᵢ, **키** kᵢ = Kxᵢ, **값** vᵢ = Vxᵢ.
2. 모든 쿼리-키 쌍의 유사도를 내적으로 구하고 소프트맥스로 정규화합니다. eᵢⱼ = qᵢᵀkⱼ, αᵢⱼ = softmax(eᵢⱼ).
3. 각 단어의 출력은 값들의 가중합입니다. oᵢ = Σⱼ αᵢⱼvⱼ.

"his"의 출력을 만들 때 쿼리 "his"가 모든 단어의 키와 맞춰 봅니다. 아마 "Zuko"에 높은 가중치가 갈 겁니다. 그러면 "his"의 새 표현에는 Zuko의 정보가 많이 섞입니다(해설용 예시). RNN이라면 Zuko의 정보가 made를 거쳐 his까지 한 단계씩 전달되어야 했지만, 셀프 어텐션에서는 **한 번에 직접** 갑니다. 그리고 모든 단어의 출력을 **동시에** 계산할 수 있습니다. 순환이 없으니까요.

## 3. 셀프 어텐션의 세 장벽

셀프 어텐션을 블록으로 쓰려면 넘어야 할 장벽이 셋 있습니다. 슬라이드는 장벽과 해법을 표로 하나씩 채워 갑니다.

| 장벽 | 해법 |
|---|---|
| 순서 개념이 없다 | 입력에 **위치 표현**을 더한다 |
| 비선형성이 없다. 전부 가중 평균일 뿐 | 각 출력에 같은 **피드포워드 신경망**을 적용한다 |
| 시퀀스를 예측할 때 "미래를 볼" 수 있다 | 어텐션 가중치를 인위적으로 **마스킹**한다 |

### 장벽 1. 순서

셀프 어텐션은 입력의 **순서를 모릅니다.** "Zuko made his uncle tea"와 "tea uncle his made Zuko"는 단어 집합이 같으니 각 단어의 출력도 똑같습니다(순서만 바뀔 뿐). 언어에서 순서는 중요하니 어떻게든 넣어야 합니다.

방법은 간단합니다. 위치 i마다 위치 벡터 pᵢ를 만들어 단어 임베딩에 **더합니다.** x̃ᵢ = xᵢ + pᵢ. 이어 붙여도 되지만 대부분은 그냥 더합니다. 그러면 pᵢ는 무엇으로 만들까요?

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture05-transformers.pdf#page=45" target="_blank" rel="noopener"><img src="/assets/img/cs224n/05/p045.jpg" alt="사인파 위치 표현: 주기가 다른 사인·코사인 함수를 이어 붙인다 (원본 슬라이드 p.45)" loading="lazy"></a><figcaption>사인파 위치 표현: 주기가 다른 사인·코사인 함수를 이어 붙인다 · 출처: Stanford CS224N 5강 슬라이드 p.45 (Diyi Yang) · 원 그림: Timo Denk 블로그 그림 · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture05-transformers.pdf#page=45" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
**사인파 위치 표현(sinusoidal)**은 원래 트랜스포머 논문의 방식입니다. 차원마다 주기가 다른 sin과 cos 값을 씁니다. 장점은 주기성 덕분에 절대 위치보다 상대 위치가 중요하다는 걸 표현할 수 있고, 주기가 반복되니 **더 긴 시퀀스로 외삽할 수 있을지도** 모른다는 것입니다. 단점은 학습할 수 없고, **외삽도 실제로는 잘 안 된다**는 것입니다.

**학습된 절대 위치 표현**은 pᵢ를 그냥 학습 파라미터로 둡니다. d×n 행렬을 배우고 각 열을 위치 벡터로 씁니다. 데이터에 맞게 유연하게 배우지만, **학습 때 본 길이 n을 넘는 위치는 절대 다룰 수 없습니다.** 슬라이드는 "대부분의 시스템이 이걸 쓴다"고 적었습니다. 상대 위치 어텐션(Shaw et al., 2018), 의존 구문 기반 위치(Wang et al., 2019) 같은 더 유연한 시도도 있습니다.

### 장벽 2. 비선형성

셀프 어텐션에는 원소별 비선형 함수가 없습니다. 셀프 어텐션 층을 여러 개 쌓아도 **값 벡터를 다시 평균 내는 것**에 불과합니다. 3강에서 본 "선형 층은 쌓아도 하나로 줄어든다"는 문제와 비슷합니다.

해법은 쉽습니다. 셀프 어텐션의 각 출력에 **피드포워드 신경망(MLP)**을 붙여 후처리합니다. mᵢ = W₂·ReLU(W₁·outputᵢ + b₁) + b₂. 직관적으로는 **어텐션이 정보를 모으고, 피드포워드가 그 결과를 처리합니다.** 모든 위치에 같은 MLP를 씁니다.

### 장벽 3. 미래 엿보기

언어 모델이나 번역 디코더에서 셀프 어텐션을 쓰려면, 다음 단어를 예측할 때 **그 단어와 뒤의 단어를 보면 안 됩니다.** 답을 보고 시험 치는 셈이니까요.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture05-transformers.pdf#page=50" target="_blank" rel="noopener"><img src="/assets/img/cs224n/05/p050.jpg" alt="미래 마스킹: 아직 오지 않은 단어에 대한 어텐션 점수를 −∞로 둔다 (원본 슬라이드 p.50)" loading="lazy"></a><figcaption>미래 마스킹: 아직 오지 않은 단어에 대한 어텐션 점수를 −∞로 둔다 · 출처: Stanford CS224N 5강 슬라이드 p.50 (Diyi Yang) · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture05-transformers.pdf#page=50" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
매 단계마다 키와 쿼리 집합을 과거 단어로만 바꿀 수도 있지만 비효율적입니다. 대신 **병렬화**를 위해 모든 쌍의 점수를 한꺼번에 계산하되, 미래 단어에 대한 점수를 **−∞**로 둡니다. j > i이면 eᵢⱼ = −∞. 소프트맥스를 지나면 exp(−∞) = 0이니 미래 단어의 가중치는 정확히 0이 됩니다. 그림의 회색 칸이 가려진 미래입니다. "chef"를 인코딩할 때는 [START], The, chef까지만 볼 수 있습니다.

## 4. 트랜스포머 디코더 조립하기

세 장벽을 넘은 최소 셀프 어텐션 블록에 몇 가지를 더 얹으면 **트랜스포머 디코더**가 됩니다. 언어 모델 같은 시스템을 만들 때 쓰는 구조입니다.

### 멀티헤드 어텐션

문장의 여러 곳을 **동시에, 서로 다른 이유로** 보고 싶다면 어떻게 할까요?

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture05-transformers.pdf#page=55" target="_blank" rel="noopener"><img src="/assets/img/cs224n/05/p055.jpg" alt="멀티헤드 어텐션의 가상 예: 헤드 1은 개체에, 헤드 2는 문법적으로 관련된 단어에 집중한다 (원본 슬라이드 p.55)" loading="lazy"></a><figcaption>멀티헤드 어텐션의 가상 예: 헤드 1은 개체에, 헤드 2는 문법적으로 관련된 단어에 집중한다 · 출처: Stanford CS224N 5강 슬라이드 p.55 (Diyi Yang) · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture05-transformers.pdf#page=55" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
"I went to Stanford CS 224n and learned"에서 "learned"의 표현을 만든다고 해 봅시다. 한 헤드는 **개체**(Stanford, CS 224n)에 집중하고, 다른 헤드는 **문법적으로 관련된 단어**(I, went)에 집중할 수 있습니다. 하나의 어텐션으로는 한 가지 기준의 가중치만 만들 수 있으니, **여러 개의 Q, K, V를 둡니다.**

헤드가 h개라면 각 헤드의 Qₗ, Kₗ, Vₗ은 d×(d/h) 크기입니다. 헤드마다 독립적으로 어텐션을 계산하고, 결과를 이어 붙인 뒤 행렬 Y로 섞습니다. **각 헤드가 서로 다른 것을 보고, 값 벡터도 서로 다르게 만듭니다.**

헤드를 h개 계산해도 **비용은 거의 늘지 않습니다.** XQ를 n×d로 계산한 뒤 n×h×(d/h)로 모양만 바꾸고, 헤드 축을 배치 축처럼 다루면 됩니다. 행렬 크기는 그대로입니다.

행렬로 쓰면 셀프 어텐션 전체가 두 번의 행렬 곱입니다. XQ(XK)ᵀ로 **모든 쌍의 어텐션 점수**(n×n)를 한 번에 구하고, 소프트맥스를 씌운 뒤 XV를 곱합니다. GPU가 가장 잘하는 일입니다.

### 스케일드 닷 프로덕트

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture05-transformers.pdf#page=59" target="_blank" rel="noopener"><img src="/assets/img/cs224n/05/p059.jpg" alt="스케일드 닷 프로덕트: 어텐션 점수를 √(d/h)로 나눈다 (원본 슬라이드 p.59)" loading="lazy"></a><figcaption>스케일드 닷 프로덕트: 어텐션 점수를 √(d/h)로 나눈다 · 출처: Stanford CS224N 5강 슬라이드 p.59 (Diyi Yang) · 원 그림: Vaswani et al. (2017) · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture05-transformers.pdf#page=59" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
차원 d가 커지면 벡터 내적값도 커지는 경향이 있습니다. 소프트맥스에 큰 값이 들어가면 출력이 한 곳에 몰리고 **기울기가 작아집니다.** 그래서 점수를 **√(d/h)**로 나눕니다(d/h는 헤드 하나의 차원).

왜 하필 제곱근일까요(해설용 설명)? 평균 0, 분산 1인 값을 k개 곱해 더하면 내적의 분산은 k가 되고, 표준편차는 √k입니다. √k로 나누면 차원과 상관없이 점수의 크기가 일정해집니다. 예를 들어 헤드 차원이 64라면 내적값이 대략 ±8 범위에서 노는데, 8로 나누면 ±1 정도로 돌아옵니다.

### 잔차 연결과 레이어 정규화

나머지 두 가지는 학습을 돕는 최적화 요령으로, 트랜스포머 그림에서는 보통 **"Add & Norm"**으로 함께 적힙니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture05-transformers.pdf#page=61" target="_blank" rel="noopener"><img src="/assets/img/cs224n/05/p061.jpg" alt="잔차 연결: 층이 입력 전체가 아니라 &quot;나머지(잔차)&quot;만 배우게 한다 (원본 슬라이드 p.61)" loading="lazy"></a><figcaption>잔차 연결: 층이 입력 전체가 아니라 "나머지(잔차)"만 배우게 한다 · 출처: Stanford CS224N 5강 슬라이드 p.61 (Diyi Yang) · 원 그림: He et al. (2016); 손실 지형 그림 Li et al. (2018) · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture05-transformers.pdf#page=61" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
**잔차 연결(residual connection)**은 X⁽ⁱ⁾ = Layer(X⁽ⁱ⁻¹⁾) 대신 X⁽ⁱ⁾ = X⁽ⁱ⁻¹⁾ + Layer(X⁽ⁱ⁻¹⁾)로 계산합니다. 층은 이전 층과의 **차이(잔차)만** 배우면 됩니다. 잔차 연결을 지나는 기울기는 **정확히 1**이라 깊은 층에서도 기울기가 잘 흐르고, 모델이 항등 함수 쪽으로 기우는 성질도 생깁니다. 그림의 손실 지형을 보면 잔차 연결이 없을 때 울퉁불퉁하던 표면이 있을 때는 매끈한 그릇 모양이 됩니다. 4강에서 기울기 소실의 두 번째 해법으로 예고했던 "직접적인 통로"가 바로 이것입니다.

**레이어 정규화(LayerNorm)**는 은닉 벡터 값의 쓸데없는 변동을 줄이려고, 각 층에서 벡터 하나의 원소들을 **평균 0, 표준편차 1로 정규화**합니다. 그런 뒤 학습된 이득 γ와 편향 β로 다시 조정합니다. output = (x − μ)/(σ + ε) × γ + β. 학습을 빠르게 해 주는데, 그 이유는 기울기를 정규화하기 때문일 수 있다는 연구(Xu et al., 2019)가 있습니다.

### 완성된 디코더 블록

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture05-transformers.pdf#page=63" target="_blank" rel="noopener"><img src="/assets/img/cs224n/05/p063.jpg" alt="트랜스포머 디코더: (마스킹된) 셀프 어텐션 → Add & Norm → 피드포워드 → Add & Norm 블록을 쌓는다 (원본 슬라이드 p.63)" loading="lazy"></a><figcaption>트랜스포머 디코더: (마스킹된) 셀프 어텐션 → Add & Norm → 피드포워드 → Add & Norm 블록을 쌓는다 · 출처: Stanford CS224N 5강 슬라이드 p.63 (Diyi Yang) · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture05-transformers.pdf#page=63" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
트랜스포머 디코더는 블록을 쌓은 것이고, 각 블록은 네 부분입니다.

1. (마스킹된 멀티헤드) 셀프 어텐션
2. Add & Norm
3. 피드포워드
4. Add & Norm

맨 아래에는 단어 임베딩과 위치 임베딩, 맨 위에는 선형 층과 소프트맥스가 있습니다. 슬라이드의 마무리. **"이게 다입니다! 트랜스포머 디코더를 끝까지 봤습니다."**

## 5. 인코더, 그리고 인코더-디코더

디코더는 언어 모델처럼 **한쪽 방향 문맥**만 봅니다. 양방향 문맥이 필요하다면요? **트랜스포머 인코더**를 씁니다. 디코더와의 차이는 단 하나, **셀프 어텐션의 마스킹을 없앤 것**입니다. 모든 단어가 앞뒤 모든 단어를 봅니다.

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture05-transformers.pdf#page=65" target="_blank" rel="noopener"><img src="/assets/img/cs224n/05/p065.jpg" alt="트랜스포머 인코더-디코더: 디코더가 인코더 출력에 교차 어텐션을 한다 (원본 슬라이드 p.65)" loading="lazy"></a><figcaption>트랜스포머 인코더-디코더: 디코더가 인코더 출력에 교차 어텐션을 한다 · 출처: Stanford CS224N 5강 슬라이드 p.65 (Diyi Yang) · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture05-transformers.pdf#page=65" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
번역에서는 원문을 양방향 모델로 처리하고 번역문을 한 방향 모델로 생성했습니다. 트랜스포머에서도 마찬가지로 **인코더-디코더**를 씁니다. 인코더는 그대로이고, 디코더에는 인코더 출력에 대한 **교차 어텐션** 층이 하나 더 들어갑니다. 교차 어텐션에서 **키와 값은 인코더 출력**에서(일종의 기억처럼), **쿼리는 디코더**에서 옵니다. 1절의 seq2seq 어텐션과 같은 구조입니다.

세 구조는 7강에서 각각 다른 사전 학습 모델로 이어집니다. 인코더는 BERT, 디코더는 GPT, 인코더-디코더는 T5 계열입니다.

## 6. 결과, 그리고 남은 숙제

<figure class="slide-fig"><a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture05-transformers.pdf#page=67" target="_blank" rel="noopener"><img src="/assets/img/cs224n/05/p067.jpg" alt="원래 트랜스포머 논문의 기계 번역 비교표(WMT 2014 영-독, 영-불) (원본 슬라이드 p.67)" loading="lazy"></a><figcaption>원래 트랜스포머 논문의 기계 번역 비교표(WMT 2014 영-독, 영-불) · 출처: Stanford CS224N 5강 슬라이드 p.67 (Diyi Yang) · 원 그림: Vaswani et al. (2017) · <a href="https://web.stanford.edu/class/cs224n/slides_w26/cs224n-2026-lecture05-transformers.pdf#page=67" target="_blank" rel="noopener">원본 보기</a></figcaption></figure>
원래 트랜스포머 논문(Vaswani et al., 2017)은 기계 번역에서 시작했습니다. 슬라이드의 표는 비교 대상인 이전 최고 모델들(GNMT, ConvS2S, MoE와 그 앙상블)의 BLEU와 학습 비용(FLOPs)입니다. 논문에 따르면 트랜스포머는 이들보다 **BLEU가 높으면서도 학습 비용은 훨씬 적었습니다**(논문 기준 큰 모델이 영-독 28.4, 영-불 41.8). 슬라이드는 "더 좋은 번역 점수만이 아니라, **학습도 더 효율적**"이라고 강조합니다. 순환이 없으니 병렬화가 잘 되기 때문입니다. 위키피디아 문서 생성(WikiSum) 같은 과제에서도 트랜스포머가 이전 표준이던 seq2seq 어텐션 모델을 퍼플렉시티에서 크게 앞섰습니다.

그렇다면 트랜스포머에서 무엇을 고치고 싶을까요?

- **셀프 어텐션의 제곱 계산량.** 모든 쌍의 상호작용을 계산하니 시퀀스 길이 n에 대해 계산이 **n²으로** 늘어납니다. n이 50,000이 넘는 긴 문서라면?
- **위치 표현.** 단순한 절대 위치 인덱스가 최선일까요?

마지막 슬라이드는 반전을 하나 줍니다. 트랜스포머가 커질수록 계산의 **점점 더 큰 비중이 셀프 어텐션 바깥**(피드포워드 층 등)에서 쓰입니다. 그래서 실제 대형 트랜스포머 언어 모델은 **거의 모두 이 강의에서 본 제곱 비용 어텐션을 그대로** 씁니다. 더 싼 대안들은 규모가 커지면 잘 작동하지 않는 경향이 있었습니다. 그럼 더 싼 어텐션을 연구할 필요가 없는 걸까요? 아니면 제대로 해내면 10만 토큰이 넘는 훨씬 긴 문맥으로 훨씬 좋은 모델을 열 수 있을까요? 강의는 이 질문을 열어 둔 채 끝납니다.

## 7. 정리

> **핵심:** 트랜스포머는 "정보를 전달하는 방법으로 순환 대신 어텐션을 쓰자"는 결정 하나에서 나왔습니다. 나머지(위치 표현, 피드포워드, 마스킹, 멀티헤드, 스케일링, Add & Norm)는 그 결정을 작동하게 만드는 부품입니다.

- **어텐션** = 쿼리에 따른 값의 가중 평균. 병목을 풀고 기울기에 지름길을 냅니다.
- **셀프 어텐션** = 같은 시퀀스에서 쿼리, 키, 값을 만들어 모든 위치가 모든 위치를 직접 봅니다.
- **세 장벽과 해법**: 순서(위치 표현), 비선형성(피드포워드), 미래 엿보기(마스킹).
- **트랜스포머 블록** = 멀티헤드 셀프 어텐션 + Add & Norm + 피드포워드 + Add & Norm.
- **디코더**는 마스킹, **인코더**는 마스킹 없음, **인코더-디코더**는 교차 어텐션 추가.

과제 3에서 이 트랜스포머를 처음부터 구현합니다. 그런데 트랜스포머라는 그릇이 생겼다고 끝이 아닙니다. 이 그릇에 무엇을 얼마나 부어 학습시켜야 할까요? 그 전에, 기말 프로젝트를 어떻게 꾸려야 하는지부터 6강에서 봅니다.

## 셀프 체크

답을 먼저 떠올려 보고 펼쳐 보세요.

<details class="qa"><summary><span class="qn">Q1</span>어텐션과 검색 테이블의 차이는?</summary><div class="qa-a"><p>검색 테이블은 쿼리가 키 하나와 정확히 일치해 그 값 하나를 돌려줍니다. 어텐션은 쿼리가 모든 키와 부드럽게 맞춰져 0~1 가중치를 얻고, 값들의 가중합을 돌려줍니다.</p></div></details>

<details class="qa"><summary><span class="qn">Q2</span>어텐션이 기울기 소실을 돕는 이유는?</summary><div class="qa-a"><p>디코더에서 멀리 떨어진 인코더 상태로 가는 직접 연결(지름길)이 생겨, 기울기가 여러 단계를 거치지 않고 바로 전달됩니다.</p></div></details>

<details class="qa"><summary><span class="qn">Q3</span>셀프 어텐션의 세 장벽과 각각의 해법은?</summary><div class="qa-a"><p>순서 개념 없음 → 위치 표현을 입력에 더함. 비선형성 없음 → 각 출력에 피드포워드 신경망. 미래 엿보기 → 미래 위치의 어텐션 점수를 −∞로 마스킹.</p></div></details>

<details class="qa"><summary><span class="qn">Q4</span>학습된 절대 위치 표현의 장단점은?</summary><div class="qa-a"><p>각 위치를 데이터에 맞게 유연하게 학습하지만, 학습 때 본 최대 길이 n을 넘는 위치로는 외삽할 수 없습니다.</p></div></details>

<details class="qa"><summary><span class="qn">Q5</span>어텐션 점수를 √(d/h)로 나누는 이유는?</summary><div class="qa-a"><p>차원이 커지면 내적값이 커져 소프트맥스가 한쪽으로 몰리고 기울기가 작아집니다. 헤드 차원의 제곱근으로 나누면 차원과 상관없이 점수 크기가 일정해집니다.</p></div></details>

<details class="qa"><summary><span class="qn">Q6</span>트랜스포머 인코더와 디코더의 유일한 차이는? 인코더-디코더의 교차 어텐션에서 쿼리와 키·값은 각각 어디서 오나요?</summary><div class="qa-a"><p>인코더는 셀프 어텐션에서 마스킹을 하지 않습니다. 교차 어텐션의 쿼리는 디코더에서, 키와 값은 인코더 출력에서 옵니다.</p></div></details>

## 참고문헌

1. Bahdanau, Cho & Bengio (2015), *Neural Machine Translation by Jointly Learning to Align and Translate*, ICLR.
2. Vaswani et al. (2017), *Attention Is All You Need*, NeurIPS.
3. He et al. (2016), *Deep Residual Learning for Image Recognition*, CVPR.
4. Ba, Kiros & Hinton (2016), *Layer Normalization*, arXiv:1607.06450.
5. Shaw, Uszkoreit & Vaswani (2018), *Self-Attention with Relative Position Representations*, NAACL.
6. Liu et al. (2018), *Generating Wikipedia by Summarizing Long Sequences*, ICLR.
7. Diyi Yang (2026). *CS224N: Natural Language Processing with Deep Learning*, Lecture 5: Attention and Transformers, Stanford University. <https://web.stanford.edu/class/cs224n/>

<p class="small muted">이 글은 공개된 강의 슬라이드를 바탕으로 공부하며 다시 쓴 비공식 노트입니다. 본문 그림은 원 슬라이드 페이지를 옮겨 왔고, 캡션에 슬라이드 쪽수와 원 그림의 출처를 적었습니다. 해설자가 덧붙인 예시는 본문에 그렇게 표시했습니다.</p>
