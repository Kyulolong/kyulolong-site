import { SERVICE_APPS } from "../apps";
import { ContentError, getThoughts } from "./loader";
import { RESERVED_PATHS } from "./types";

const RESERVED = new Set<string>(RESERVED_PATHS);

/**
 * 가짜 링크가 배포되는 걸 막는다.
 *
 * "TODO" 만 대소문자를 가린다. todo-app 같은 정상 레포명이 걸리는 걸 피하려고
 * 대문자 표기일 때만 자리표시자로 본다. 나머지 둘은 대소문자를 안 가린다.
 */
const FAKE_URL_MARKERS: { needle: string; caseSensitive: boolean }[] = [
  { needle: "placeholder", caseSensitive: false },
  { needle: "example.com", caseSensitive: false },
  { needle: "TODO", caseSensitive: true },
];

function checkFakeUrl(
  file: string,
  field: string,
  value: string | undefined,
  problems: string[],
): void {
  if (!value) return;
  for (const { needle, caseSensitive } of FAKE_URL_MARKERS) {
    const haystack = caseSensitive ? value : value.toLowerCase();
    const target = caseSensitive ? needle : needle.toLowerCase();
    if (haystack.includes(target)) {
      problems.push(
        `${file} — ${field} 이 자리표시자로 보입니다 ("${needle}" 포함): ${value}\n` +
          `    실제 주소로 바꾸거나, 아직 없으면 해당 필드를 지우세요.`,
      );
      return;
    }
  }
}

/**
 * 콘텐츠를 빌드 타임에 검증한다. 하나라도 걸리면 빌드가 선다.
 *
 * 검사 항목
 *   1. 서비스 앱 슬러그(lib/apps.ts)가 홈페이지 예약 경로를 침범하는지 (스펙 2번)
 *   2. 글 슬러그가 예약 경로와 겹치는지
 *   3. URL 필드가 자리표시자인지 (가짜 링크 배포 방지)
 *   4. 추천 글이 정확히 세 편인지
 *
 * 2026-12-03 에 서비스·영상 컬렉션을 내리면서 양방향 참조 검사(서비스 ↔ 영상)가
 * 통째로 빠졌다. 1번은 그때 MDX 가 하던 일을 lib/apps.ts 의 표로 옮긴 것이다.
 *
 * ⚠️ **글 끝에 서비스 카드를 세우는 필드는 없다 (2026-09-01 에 뺐다).** 카드가 서는
 * 순간 글이 그 서비스의 광고로 읽혀서 글의 진정성이 의심받았다. 렌더만 지우는 게
 * 아니라 필드째로 걷어냈다 — 렌더되지 않는 필드는 언젠가 다시 UI 를 부른다.
 */
export function validateContent(): void {
  const thoughts = getThoughts();
  const problems: string[] = [];

  // 1. 앱 경로가 홈페이지의 자리를 침범하는지. 겹치면 Traefik 에서 앱 라우터가 이겨서
  //    홈페이지의 그 페이지가 통째로 가려진다.
  for (const app of SERVICE_APPS) {
    if (RESERVED.has(app.slug)) {
      problems.push(
        `lib/apps.ts — 앱 슬러그 "${app.slug}" 는 홈페이지 예약 경로입니다. ` +
          `루트에서 충돌하니 다른 이름을 쓰세요. (예약: ${RESERVED_PATHS.join(", ")})`,
      );
    }
    const segment = app.url.split("/").filter(Boolean)[0];
    if (segment !== app.slug) {
      problems.push(
        `lib/apps.ts — "${app.slug}" 의 url "${app.url}" 이 /${app.slug} 로 시작하지 않습니다.`,
      );
    }
  }

  for (const thought of thoughts) {
    // 글 파일명에는 날짜 접두어가 붙는다 (loader.ts 의 DATE_PREFIX). 에러에 적는
    // 이름이 실제 파일과 달라지면 고치러 갈 자리를 못 찾으므로 여기서도 붙인다.
    const thoughtFile = `thoughts/${thought.publishedAt}-${thought.slug}.mdx`;

    // 2. 예약 경로 침범. 글은 /thoughts/<slug> 라 루트와 부딪히지는 않지만,
    //    슬러그를 앱과 같은 규칙으로 유지해야 나중에 옮길 때 안 걸린다.
    if (RESERVED.has(thought.slug)) {
      problems.push(
        `${thoughtFile} — 슬러그 "${thought.slug}" 는 홈페이지 예약 경로입니다. ` +
          `다른 이름을 쓰세요. (예약: ${RESERVED_PATHS.join(", ")})`,
      );
    }

    // 3. 자리표시자 링크.
    checkFakeUrl(thoughtFile, "ogImage", thought.ogImage, problems);
  }

  // 4. 홈의 ‘처음이라면, 이 세 편부터’는 편집한 추천 글 세 편으로 고정한다.
  // 추천을 바꿀 때 기존 글의 표시를 빠뜨리거나 입구가 비는 일을 빌드에서 잡는다.
  const pinned = thoughts.filter((t) => t.featured);
  if (pinned.length !== 3) {
    problems.push(
      `홈의 추천 글은 featured: true 세 편이어야 합니다 (현재 ${pinned.length}개): ` +
        pinned.map((t) => `thoughts/${t.publishedAt}-${t.slug}.mdx`).join(", ") +
        ` — 새로 추천할 글에 붙였으면 옛 글에서는 빼세요.`,
    );
  }

  if (problems.length) throw new ContentError(problems);
}
