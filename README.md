# 토큰 사이 (Between Tokens)

AI 논문과 시스템을 끝까지 읽고 정리하는 개인 기술 블로그. Jekyll + GitHub Pages.

## 구조

| 경로 | 내용 |
|---|---|
| `/papers/` | 논문 리뷰 |
| `/deep-dives/` | 딥다이브(긴 해설) |
| `/guides/` | 구현 가이드 |
| `/notes/` | 스터디 노트 |
| `/categories/`, `/tags/`, `/archive/` | 분류별·연도별 목록 |
| `/search/` | 검색 |
| `/about/` | 소개 |
| `/feed.xml`, `/sitemap.xml` | RSS, 사이트맵 |

글 주소: `/<섹션>/<주제>/YYYY/MM/DD/<slug>.html`
(예: `/deep-dives/agentic-ai/2026/11/27/anthropic-agent-engineering-timeline.html`)

## 새 글 쓰기

1. `_drafts/post-template.md`를 복사해 `_posts/YYYY-MM-DD-slug.md`로 저장합니다.
2. `categories`의 첫 값을 섹션(`papers`, `deep-dives`, `guides`, `notes`)으로 정합니다.
3. 어투는 [`docs/WRITING_GUIDE.md`](docs/WRITING_GUIDE.md)를 따릅니다.
4. 커밋하고 푸시하면 GitHub Pages가 자동으로 빌드합니다.

`_drafts/example-llm-agent-memory.md`는 어투 예시 글입니다(발행되지 않음). `--drafts` 옵션으로 미리 볼 수 있어요.

## 로컬 미리보기

```bash
bundle install
bundle exec jekyll serve --drafts
# http://localhost:4000
```

## 바꾸기 쉬운 곳

- 블로그 이름·소개·링크: `_config.yml`
- 메뉴(섹션): `_data/sections.yml`
- 색상: `assets/css/main.css` 맨 위 `:root` 변수
