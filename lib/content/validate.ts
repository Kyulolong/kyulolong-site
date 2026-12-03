import { READING_PATHS } from "../../content/paths";
import { SERVICE_APPS, THOUGHT_SLUG_REDIRECTS } from "../apps";
import { extractThoughtLinks } from "./links";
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

function findDuplicates(values: string[]): string[] {
  const seen = new Set<string>();
  const dupes = new Set<string>();
  for (const v of values) {
    if (seen.has(v)) dupes.add(v);
    seen.add(v);
  }
  return [...dupes];
}

/**
 * 콘텐츠를 빌드 타임에 검증한다. 하나라도 걸리면 빌드가 선다.
 *
 * 검사 항목
 *   1. 서비스 앱 슬러그(lib/apps.ts)가 홈페이지 예약 경로를 침범하는지 (스펙 2번)
 *   2. 글 슬러그가 예약 경로와 겹치는지
 *   3. URL 필드가 자리표시자인지 (가짜 링크 배포 방지)
 *   4. 추천 글이 정확히 세 편인지
 *   5. 본문의 글 링크(/thoughts/<slug>)와 묶음 링크(/thoughts/paths/<id>)가 실재하는지
 *   6. 질문 묶음(content/paths.ts)이 규칙을 지키는지
 *   7. 옛 슬러그 표(lib/apps.ts)가 살아 있는 글을 가리고 있지 않은지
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

  const thoughtSlugs = new Set(thoughts.map((t) => t.slug));
  const pathIds = new Set(READING_PATHS.map((p) => p.id));

  // 5. 본문 링크. 인용 관계(lib/content/links.ts)가 여기서 나오므로, 끊긴 링크는
  //    404 하나로 끝나지 않고 「이 글을 인용한 글」에서 그 글이 조용히 빠진다.
  for (const thought of thoughts) {
    const thoughtFile = `thoughts/${thought.publishedAt}-${thought.slug}.mdx`;

    for (const target of extractThoughtLinks(thought.body)) {
      if (thoughtSlugs.has(target)) continue;
      const moved = THOUGHT_SLUG_REDIRECTS[target];
      problems.push(
        `${thoughtFile} — 본문이 없는 글을 가리킵니다: /thoughts/${target}` +
          (moved ? `\n    그 글은 주소가 바뀌었습니다. /thoughts/${moved} 로 고치세요.` : ""),
      );
    }

    for (const match of thought.body.matchAll(/\]\(\/thoughts\/paths\/([^)\s]+)\)/g)) {
      if (!pathIds.has(match[1])) {
        problems.push(`${thoughtFile} — 본문이 없는 묶음을 가리킵니다: /thoughts/paths/${match[1]}`);
      }
    }

    // 절대주소로 걸면 정규식이 못 읽어서 인용 관계에서 빠진다. 같은 사이트 안의 글은
    // 늘 /thoughts/<slug> 로 적는다.
    if (/\]\(https?:\/\/(?:www\.)?kyulolong\.com\/thoughts\//.test(thought.body)) {
      problems.push(
        `${thoughtFile} — 본문이 글을 절대주소(https://kyulolong.com/thoughts/…)로 가리킵니다. ` +
          `/thoughts/<slug> 로 적어야 인용 관계에 잡힙니다.`,
      );
    }

    // 2026-12-03 에 내린 구역. 리다이렉트가 받긴 하지만, 글이 없는 페이지를 "여기 있다"고
    // 말하게 된다. 앱은 앱 주소(/prompt/ 등)로 바로 건다.
    for (const match of thought.body.matchAll(/\]\((\/(?:services|videos|start)(?:[/#?][^)\s]*)?)\)/g)) {
      problems.push(
        `${thoughtFile} — 본문이 내린 구역을 가리킵니다: ${match[1]}. 문장을 고치거나 앱 주소로 거세요.`,
      );
    }

    // /thoughts/paths 는 묶음 페이지의 자리다. 글이 그 슬러그를 쓰면 가려진다.
    if (thought.slug === "paths") {
      problems.push(`${thoughtFile} — 슬러그 "paths" 는 묶음 페이지(/thoughts/paths/<id>)의 자리입니다.`);
    }
  }

  // 6. 질문 묶음.
  const membership = new Map<string, string[]>();
  const seenPathIds = new Set<string>();
  for (const path of READING_PATHS) {
    const where = `content/paths.ts — 묶음 "${path.id}"`;

    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(path.id)) {
      problems.push(`${where}: id 는 영문 소문자·숫자·하이픈만 씁니다 (주소가 됩니다).`);
    }
    if (seenPathIds.has(path.id)) problems.push(`${where}: 같은 id 가 두 번 나옵니다.`);
    seenPathIds.add(path.id);
    if (thoughtSlugs.has(path.id) || path.id in THOUGHT_SLUG_REDIRECTS || RESERVED.has(path.id)) {
      problems.push(`${where}: id 가 글 슬러그나 예약 경로와 겹칩니다. 다른 이름을 쓰세요.`);
    }
    if (!path.name.trim() || !path.summary.trim()) {
      problems.push(`${where}: name 과 summary 가 비어 있으면 안 됩니다.`);
    }
    if (path.slugs.length < 3 || path.slugs.length > 5) {
      problems.push(
        `${where}: 글이 ${path.slugs.length}편입니다. 묶음은 3~5편입니다 — 더 길면 둘로 나누세요.`,
      );
    }
    for (const dupe of findDuplicates([...path.slugs])) {
      problems.push(`${where}: "${dupe}" 가 두 번 들어 있습니다.`);
    }
    for (const slug of path.slugs) {
      if (!thoughtSlugs.has(slug)) {
        const moved = THOUGHT_SLUG_REDIRECTS[slug];
        problems.push(
          `${where}: "${slug}" 에 해당하는 글이 없습니다.` + (moved ? ` "${moved}" 로 바뀌었습니다.` : ""),
        );
        continue;
      }
      membership.set(slug, [...(membership.get(slug) ?? []), path.id]);
    }
  }
  for (const [slug, ids] of membership) {
    if (ids.length > 2) {
      problems.push(
        `content/paths.ts — "${slug}" 가 묶음 ${ids.length}개에 들어 있습니다 (${ids.join(", ")}). ` +
          `한 글은 둘까지입니다 — 글 끝에 세울 길이 셋이면 고르다가 닫습니다.`,
      );
    }
  }

  // 7. 옛 슬러그 표. 살아 있는 글의 슬러그가 여기 있으면 리다이렉트가 그 글을 가린다.
  for (const [from, to] of Object.entries(THOUGHT_SLUG_REDIRECTS)) {
    if (thoughtSlugs.has(from)) {
      problems.push(`lib/apps.ts — THOUGHT_SLUG_REDIRECTS 의 "${from}" 은 지금 있는 글입니다. 그 글이 가려집니다.`);
    }
    if (!thoughtSlugs.has(to)) {
      problems.push(`lib/apps.ts — THOUGHT_SLUG_REDIRECTS 의 "${from}" 이 없는 글 "${to}" 를 가리킵니다.`);
    }
  }

  if (problems.length) throw new ContentError(problems);
}
