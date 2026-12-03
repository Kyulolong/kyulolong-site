import { getThoughts } from "./loader";
import type { Thought } from "./types";

/**
 * 글이 글을 인용한 관계 — 본문의 링크에서 뽑는다.
 *
 * 글끼리 잇는 정보를 frontmatter 에 적게 하지 않는다 (lib/content/types.ts 의
 * "글은 셋이면 선다"). 본문에 `[…](/thoughts/<slug>)` 를 거는 것이 곧 인용이고,
 * 여기서 그걸 읽어 「이 글을 인용한 글」을 만든다. 쓰는 사람이 따로 할 일이 없다.
 *
 * ⚠️ **링크 글자를 화면에 쓰지 말 것.** 「앞 글」「지난 글」 같은 글자가 열두 군데 있고,
 * 발행 뒤에 제목이 바뀐 글의 옛 제목이 스무 군데쯤 있다. 관계는 슬러그로만 잡고, 화면에는
 * 늘 지금 제목(Thought.title)을 세운다.
 *
 * ⚠️ **리다이렉트를 따라가지 않는다.** 옛 슬러그(lib/apps.ts 의 THOUGHT_SLUG_REDIRECTS)를
 * 가리키는 본문 링크는 콘텐츠의 버그라 validate.ts 가 빌드를 세운다. 여기서 조용히
 * 이어 주면 그 버그가 영영 안 보인다.
 */

/**
 * 본문 **전체**에서 찾는다. 줄 단위로 자르면 안 된다 — 링크 글자가 줄을 넘어가는 글이
 * 있다 (`[회사는 뾰족한 사람을\n뽑아서…](/thoughts/…)`). 닫는 `](` 부터 보므로 글자가
 * 몇 줄이든 상관없다.
 *
 * `/thoughts/paths/<id>` 는 슬래시가 하나 더 있어서 여기에 안 걸린다.
 */
const THOUGHT_LINK = /\]\(\/thoughts\/([a-z0-9-]+)\)/g;

/** 본문이 가리키는 글 슬러그. 처음 나온 순서, 중복 없음. 실재하는지는 보지 않는다. */
export function extractThoughtLinks(body: string): string[] {
  const seen = new Set<string>();
  for (const match of body.matchAll(THOUGHT_LINK)) seen.add(match[1]);
  return [...seen];
}

export interface LinkGraph {
  /** 이 글이 인용한 글들 (본문에 나온 순서) */
  out: ReadonlyMap<string, readonly string[]>;
  /** 이 글을 인용한 글들 (최근 글 먼저) */
  in: ReadonlyMap<string, readonly string[]>;
}

// getThoughts() 가 프로세스 동안 같은 배열을 돌려주므로 그 배열에 한 번만 붙인다.
// clearContentCache() 가 배열을 버리면 이것도 같이 버려진다 (search.ts 와 같은 방식).
const graphCache = new WeakMap<Thought[], LinkGraph>();

export function getLinkGraph(): LinkGraph {
  const thoughts = getThoughts();
  const cached = graphCache.get(thoughts);
  if (cached) return cached;

  const bySlug = new Map(thoughts.map((t) => [t.slug, t]));
  const out = new Map<string, string[]>();
  const incoming = new Map<string, string[]>();

  for (const thought of thoughts) {
    const targets = extractThoughtLinks(thought.body).filter(
      // 자기 자신과 없는 글은 관계가 아니다 (없는 글은 validate.ts 가 따로 잡는다)
      (slug) => slug !== thought.slug && bySlug.has(slug),
    );
    out.set(thought.slug, targets);
    for (const target of targets) {
      const list = incoming.get(target) ?? [];
      list.push(thought.slug);
      incoming.set(target, list);
    }
  }

  // 인용한 글은 최근 것부터 세운다. 방금 올라온 글이 옛 글을 다시 꺼내는 자리다.
  for (const list of incoming.values()) {
    list.sort((a, b) => {
      const ta = bySlug.get(a)!;
      const tb = bySlug.get(b)!;
      return tb.publishedAt.localeCompare(ta.publishedAt) || a.localeCompare(b);
    });
  }

  const graph: LinkGraph = { out, in: incoming };
  graphCache.set(thoughts, graph);
  return graph;
}

function resolve(slugs: readonly string[] | undefined): Thought[] {
  if (!slugs?.length) return [];
  const bySlug = new Map(getThoughts().map((t) => [t.slug, t]));
  return slugs.map((slug) => bySlug.get(slug)).filter((t): t is Thought => t !== undefined);
}

/** 이 글이 본문에서 인용한 글. 본문에 나온 순서. */
export function getCites(slug: string): Thought[] {
  return resolve(getLinkGraph().out.get(slug));
}

/** 이 글을 본문에서 인용한 글. 최근 글 먼저. */
export function getCitedBy(slug: string): Thought[] {
  return resolve(getLinkGraph().in.get(slug));
}
