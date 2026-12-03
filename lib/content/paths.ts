import { READING_PATHS } from "../../content/paths";
import { getThoughts } from "./loader";
import type { Thought } from "./types";

/**
 * 질문 묶음 — content/paths.ts 의 슬러그를 글로 바꿔 돌려준다.
 *
 * 묶음은 **권하는 길이지 관문이 아니다.** 글은 아무 데서나 들어와도 서야 하고
 * (drafts/STYLE.md "앞 글 없이 서지 않으면 아직 한 편이 아니다"), 묶음은 다 읽은 사람에게
 * 다음 한 편을 건넬 뿐이다. 그래서 묶음 밖의 글도 「이어지는 글」을 갖는다 (getNextRead).
 */

export interface ReadingPath {
  id: string;
  /** 장면으로 적은 이름 */
  name: string;
  summary: string;
  /** 읽는 순서 */
  thoughts: Thought[];
}

export interface PathPosition {
  path: ReadingPath;
  /** 0 부터. 화면에는 index + 1 을 쓴다 — 묶음 안의 순서는 진짜 순서다 */
  index: number;
  total: number;
  prev?: Thought;
  next?: Thought;
}

const pathsCache = new WeakMap<Thought[], ReadingPath[]>();

export function getPaths(): ReadingPath[] {
  const thoughts = getThoughts();
  const cached = pathsCache.get(thoughts);
  if (cached) return cached;

  const bySlug = new Map(thoughts.map((t) => [t.slug, t]));
  const paths = READING_PATHS.map((def) => ({
    id: def.id,
    name: def.name,
    summary: def.summary,
    // 없는 슬러그는 validate.ts 가 빌드를 세운다. 여기서는 던지지 않고 건너뛴다 —
    // 검증보다 먼저 불려도 페이지가 죽지 않게.
    thoughts: def.slugs
      .map((slug) => bySlug.get(slug))
      .filter((t): t is Thought => t !== undefined),
  }));

  pathsCache.set(thoughts, paths);
  return paths;
}

export function getPath(id: string): ReadingPath | undefined {
  return getPaths().find((path) => path.id === id);
}

/** 이 글이 든 묶음과 그 안의 자리. content/paths.ts 에 적힌 순서 = 우선순위. */
export function getPathsFor(slug: string): PathPosition[] {
  const positions: PathPosition[] = [];
  for (const path of getPaths()) {
    const index = path.thoughts.findIndex((t) => t.slug === slug);
    if (index === -1) continue;
    positions.push({
      path,
      index,
      total: path.thoughts.length,
      prev: path.thoughts[index - 1],
      next: path.thoughts[index + 1],
    });
  }
  return positions;
}

/** 묶음 전체를 읽는 데 걸리는 시간을 재려는 쪽이 쓴다 (본문 글자 수의 합). */
export function pathBody(path: ReadingPath): string {
  return path.thoughts.map((t) => t.body).join("\n");
}

export interface NextRead {
  thought: Thought;
  /** 왜 이 글인가. 화면이 눈썹 줄을 다르게 쓴다 */
  via: "path" | "series";
  path?: ReadingPath;
}

/**
 * 다 읽은 사람에게 건넬 **한 편**.
 *
 *   1. 든 묶음 가운데, 위에서부터 처음으로 다음 글이 있는 묶음의 다음 글.
 *   2. 없으면 같은 시리즈에서 이 글 다음에 나온 글.
 *   3. 그것도 없으면(그 시리즈의 가장 최근 글) 같은 시리즈의 바로 앞 글.
 *
 * 묶음은 돌지 않는다 — 마지막 글에서 첫 글로 보내지 않는다. 끝은 끝이라고 말하는 편이
 * 낫고, 그때는 화면이 묶음 페이지로 가는 줄을 따로 세운다 (components/thought-onward.tsx).
 *
 * 한 편만 주는 이유: 글 끝에 서는 것이 목록이면 고르다가 닫는다. 그랜드 퀘스트 §4.1 의
 * 신호는 "같은 사람이 다음 글을 읽는다"이고, 그건 한 편을 건넬 때 일어난다.
 */
export function getNextRead(slug: string): NextRead | undefined {
  for (const position of getPathsFor(slug)) {
    if (position.next) return { thought: position.next, via: "path", path: position.path };
  }

  const thoughts = getThoughts();
  const self = thoughts.find((t) => t.slug === slug);
  if (!self) return undefined;

  const sameSeries = thoughts
    .filter((t) => t.series === self.series)
    .sort((a, b) => a.publishedAt.localeCompare(b.publishedAt) || a.slug.localeCompare(b.slug));
  const at = sameSeries.findIndex((t) => t.slug === slug);
  const neighbour = sameSeries[at + 1] ?? sameSeries[at - 1];
  return neighbour ? { thought: neighbour, via: "series" } : undefined;
}
