import { getThoughts } from "./loader";
import { THOUGHT_SERIES, type Thought, type ThoughtSeries } from "./types";

export { getThoughts, getThought, clearContentCache, ContentError } from "./loader";
export { validateContent } from "./validate";
export {
  MAX_QUERY_LENGTH,
  normalizeQuery,
  queryTerms,
  rowSummary,
  searchThoughts,
  splitMatches,
  thoughtsHref,
  type ThoughtHit,
} from "./search";
export { THOUGHT_SERIES, RESERVED_PATHS, type ThoughtSeries, type Thought } from "./types";
export { extractThoughtLinks, getCitedBy, getCites, getLinkGraph, type LinkGraph } from "./links";
export {
  getNextRead,
  getPath,
  getPaths,
  getPathsFor,
  pathBody,
  type NextRead,
  type PathPosition,
  type ReadingPath,
} from "./paths";

/** 스펙 5번: 목록에 태그 필터와 정렬을 처음부터 넣어둔다. */
export type SortOrder = "featured" | "recent" | "oldest";

function applySort<T extends { featured?: boolean; publishedAt: string; slug: string }>(
  items: T[],
  sort: SortOrder,
): T[] {
  const sorted = [...items];
  switch (sort) {
    case "recent":
      return sorted.sort(
        (a, b) => b.publishedAt.localeCompare(a.publishedAt) || a.slug.localeCompare(b.slug),
      );
    case "oldest":
      return sorted.sort(
        (a, b) => a.publishedAt.localeCompare(b.publishedAt) || a.slug.localeCompare(b.slug),
      );
    // getThoughts 가 이미 featured 우선 정렬로 돌려준다.
    case "featured":
    default:
      return sorted;
  }
}

export function filterThoughts(
  options: { series?: string; tags?: string[]; sort?: SortOrder } = {},
): Thought[] {
  const { series, tags, sort = "featured" } = options;
  let items = getThoughts();
  if (series) items = items.filter((t) => t.series === series);
  if (tags?.length) {
    items = items.filter((t) => tags.every((tag) => t.tags.includes(tag)));
  }
  return applySort(items, sort);
}

/**
 * 글 시리즈 칩. **글이 하나도 없는 축은 그리지 않는다.**
 * 모든 시리즈를 세워두고 "0" 을 붙이면, 아직 안 쓴 축이 빈 약속으로 보인다.
 */
export function getThoughtSeries(): { series: ThoughtSeries; count: number }[] {
  const counts = new Map<ThoughtSeries, number>();
  for (const thought of getThoughts()) {
    counts.set(thought.series, (counts.get(thought.series) ?? 0) + 1);
  }
  // THOUGHT_SERIES 의 선언 순서를 따른다 — 개수순으로 하면 글을 올릴 때마다
  // 칩이 자리를 바꿔서, 늘 같은 자리를 누르던 사람이 다른 축으로 떨어진다.
  return THOUGHT_SERIES.filter((series) => counts.has(series)).map((series) => ({
    series,
    count: counts.get(series) ?? 0,
  }));
}

/**
 * 읽는 데 걸리는 시간(분).
 *
 * frontmatter 로 받지 않는 이유: 본문을 고칠 때마다 숫자가 어긋나고, 어긋난 걸
 * 아무도 못 알아챈다. 계산해서 쓰면 늘 맞다.
 *
 * 한국어 성인 묵독 속도를 분당 500자로 잡는다. 코드블록·표가 섞이면 실제보다
 * 짧게 나오지만, 이 숫자가 하는 일은 "지금 읽을까 나중에 읽을까"를 정하게
 * 해주는 것뿐이라 그 정도 오차는 상관없다. 0분은 안 나오게 최소 1.
 */
export function readingMinutes(body: string): number {
  const chars = body.replace(/\s/g, "").length;
  return Math.max(1, Math.round(chars / 500));
}
