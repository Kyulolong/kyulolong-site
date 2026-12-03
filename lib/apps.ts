/**
 * 같은 오리진의 경로에 얹혀 도는 서비스 앱들 (kyulolong.com/navigator/ 등).
 *
 * 2026-12-03 에 홈페이지의 「만든 것」(/services) · 영상(/videos) · 직접 만들기 안내(/start)를
 * 내렸다. 앱 자체는 별도 레포 · 별도 컨테이너라 그대로 돈다 (kyulolong-infra/compose.yml 이
 * 경로별로 라우터를 세운다). 홈페이지가 이 표를 계속 들고 있는 이유는 셋이다.
 *
 *   1. **사이트맵.** 오리진 루트를 서빙하는 건 이 홈페이지뿐이라 sitemap.xml 을 놓을 자리도
 *      여기 하나다. 여기서 빼면 앱들은 어디에서도 목록에 오르지 못한다 (app/sitemap.ts).
 *   2. **옛 주소 넘겨주기.** /services/<slug> 로 들어온 사람을 그 앱으로 보낸다 (next.config.ts).
 *   3. **경로 충돌 검사.** 앱 슬러그가 홈페이지 예약 경로와 겹치면 빌드를 세운다
 *      (lib/content/validate.ts). 예전에는 content/services 의 MDX 가 이 일을 했다.
 *
 * ⚠️ fs 를 읽지 않는 순수 모듈이어야 한다 — next.config.ts 가 import 한다.
 */

export interface ServiceApp {
  /** 경로의 첫 칸. Traefik 라우터의 PathPrefix 와 같다 */
  slug: string;
  /**
   * 앱이 정본으로 삼는 주소. **끝 슬래시는 앱마다 다르다.**
   *
   * 대부분은 `/navigator/` 처럼 끝 슬래시가 있어야 한다 — 없으면 그 앱 HTML 의 상대경로
   * 자산(`<script src="app.js">`)이 `/app.js` 로 풀려서 홈페이지에 떨어진다. storyboard 만
   * 반대다: Next 앱이라 `/storyboard/` 가 `/storyboard` 로 308 된다. 사이트맵과 리다이렉트가
   * 정본과 다른 형태를 내보내면 방문자가 리다이렉트를 한 번 더 탄다.
   */
  url: string;
  /** 처음 올린 날. 사이트맵의 lastmod 로만 쓴다 */
  since: string;
}

export const SERVICE_APPS: readonly ServiceApp[] = [
  { slug: "prompt", url: "/prompt/", since: "2026-07-09" },
  { slug: "storyboard", url: "/storyboard", since: "2026-07-10" },
  { slug: "navigator", url: "/navigator/", since: "2026-07-20" },
  { slug: "kfood-bingo", url: "/kfood-bingo/", since: "2026-07-21" },
  { slug: "wave-sound", url: "/wave-sound/", since: "2026-08-02" },
  { slug: "trick", url: "/trick/", since: "2026-09-19" },
];

/** iOS 앱 「모바일 프롬프터」. 같은 오리진에 없어서 SERVICE_APPS 에 들지 않는다 */
export const MOBILE_PROMPT_APP_STORE_URL = "https://apps.apple.com/kr/app/id6793995765";

/**
 * 제목을 바꾸면서 주소도 바꾼 글. 옛 슬러그 → 지금 슬러그.
 *
 * next.config.ts 가 이 표로 308 을 만들고, validate.ts 는 본문이 옛 슬러그를 가리키면
 * 고칠 주소를 알려주는 데 쓴다. 본문 링크는 늘 지금 슬러그여야 한다 — 인용 관계
 * (lib/content/links.ts)는 리다이렉트를 따라가지 않는다.
 */
export const THOUGHT_SLUG_REDIRECTS: Readonly<Record<string, string>> = {
  "ai-does-not-automatically-reduce-work": "next-step-after-working-faster",
};
