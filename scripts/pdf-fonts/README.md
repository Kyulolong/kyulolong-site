# PDF 전용 글꼴 (얼려 둔 세트)

창업 질문지(`scripts/make-questions-pdf.mjs`)와 목표 가이드(`drafts/guides/_shared/render.mjs`)가
쓰는 글꼴이다. Pretendard 400·700 다이나믹 서브셋과 DM Mono 400·500.

2026-12-03 리뉴얼에서 화면의 글꼴을 바꾸면서(Pretendard 가변 + 제목 명조, DM Mono 제거)
이 세트를 여기로 옮겼다. 종이는 글자 폭이 조금만 달라져도 줄이 넘어가고 장 수가 바뀐다.
이미 내려받아 간 PDF 와 같은 모양을 유지하려고 화면과 갈라 둔다.

- 화면 글꼴은 `public/fonts/` 이고 `scripts/sync-fonts.mjs` 가 만든다. 이 폴더는 건드리지 않는다.
- 두 스크립트의 내장 서버가 `/pretendard.css` 와 `/fonts/*` 를 이 폴더로 이어 준다.
- `fonts/LICENSE.txt` 는 Pretendard 의 OFL-1.1 전문이다. 지우지 말 것.
- Docker 이미지에는 들어가지 않는다 (`public/` 밖이다).
