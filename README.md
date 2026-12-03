# 규로롱 홈페이지 (kyulolong-site)

**[kyulolong.com](https://kyulolong.com)** 의 소스코드입니다.

규로롱(kyulolong)은 직장인·인사전문가·창업가의 시선으로 회사 안에서 벌어지는 사람과
일의 문제를 해석하는 개인 사이트입니다. 삼성SDS 인사팀에서 5년, 스타트업에서 2년 일한 뒤
창업한 사람이 운영합니다.

> The source of [kyulolong.com](https://kyulolong.com), a Korean-language site about people,
> organizations, and how work changes with AI.

## 사이트에 있는 것

현재 홈페이지 구조는 [사이트 방향](docs/SITE-DIRECTION.md)을, 채널의 기준은 [그랜드 퀘스트](docs/GRAND-QUEST.md)를 따릅니다.

- [생각들](https://kyulolong.com/thoughts): 글. 조직과 사람 · 일과 성장 · AX · 창업 네 시리즈
- [자료실](https://kyulolong.com/resources): 무료 목표 설계 가이드와 창업 질문지
- [소개](https://kyulolong.com/about)

글은 시리즈와 검색으로도, 일하다 막히는 장면으로 묶은 질문 묶음(`/thoughts/paths/<id>`)으로도 고를 수 있습니다.
AI와 함께 만든 서비스 목록과 영상, 직접 만들기 안내는 2026-12-03 에 홈페이지에서 내렸습니다. 서비스 앱은
같은 주소에서 그대로 돌아갑니다.

## 구조

- Next.js (App Router) · TypeScript · Tailwind · MDX
- 콘텐츠는 DB 없이 `content/` 의 파일입니다. 글 하나가 MDX 파일 하나이고(`content/thoughts/`),
  질문 묶음은 `content/paths.ts` 한 파일입니다. 글끼리의 인용 관계는 본문 링크에서 뽑습니다
- 글과 묶음의 공유 카드는 빌드가 굽습니다 (`npm run og` → `public/og/`, 커밋하지 않습니다)
- 서비스들은 별도 저장소·별도 컨테이너로, 같은 도메인의 경로(`kyulolong.com/navigator` 등)에
  붙습니다. 이 저장소는 그 경로들을 쓰지 않습니다
- 로그인 없이 모든 페이지가 열립니다. Supabase는 로그인·좋아요·댓글과 가이드 신청 기록에 씁니다. 홈은 DB 조회 없이 정적으로 생성합니다
- 헤더에는 로그인 대신 글·자료실·소개를 둡니다. 기존 로그인 경로는 유지합니다
- 홈은 `featured: true`인 추천 글 세 편을 보여줍니다. 추천 교체 시 기존 글의 표시도 해제합니다
- 검색: `app/sitemap.ts` · `app/robots.ts` · `app/feed.xml` (RSS) · `app/llms.txt` · `lib/seo.ts` (메타데이터와 구조화 데이터)

## 로컬에서 띄우기

```bash
npm install
npm run dev              # http://localhost:3000
npm run validate:content # MDX frontmatter 검증 (빌드 때도 돈다)
npm run build
```

## 라이선스

[MIT](LICENSE)
