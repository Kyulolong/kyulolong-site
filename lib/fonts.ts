import manifest from "./fonts/manifest.json";

/**
 * 첫 화면에 쓰일 글꼴 조각을 미리 받게 한다.
 *
 * 글꼴은 unicode-range 로 쪼갠 조각 백여 개라(scripts/sync-fonts.mjs) 브라우저는 CSS 를 읽고
 * 글자를 배치해 본 뒤에야 어느 조각이 필요한지 안다. 그 사이 제목이 폴백 고딕으로 섰다가
 * 명조로 바뀐다. 글 상세는 정적 생성이라 **빌드할 때 이미 제목의 글자를 안다** — 그 글자가
 * 든 조각만 골라 preload 로 내보내면 CSS 와 나란히 받는다.
 *
 * 새로 받는 것은 없다. 어차피 받을 조각의 순서만 앞당긴다. 그래서 개수를 묶어 둔다 —
 * 많이 걸면 본문보다 글꼴이 먼저 회선을 차지한다.
 */

type Role = keyof typeof manifest;

interface Chunk {
  file: string;
  ranges: number[][];
}

/** 글자가 가장 많이 걸리는 조각부터 `limit` 개의 주소. */
export function fontChunksFor(role: Role, text: string, limit: number): string[] {
  const family = manifest[role] as { dir: string; chunks: Chunk[] };
  const codes = new Set<number>();
  for (const ch of text) {
    const code = ch.codePointAt(0)!;
    if (code > 0x20) codes.add(code);
  }

  const hits: { file: string; count: number }[] = [];
  for (const chunk of family.chunks) {
    let count = 0;
    for (const code of codes) {
      if (chunk.ranges.some(([lo, hi]) => code >= lo && code <= hi)) count += 1;
    }
    if (count > 0) hits.push({ file: chunk.file, count });
  }

  return hits
    .sort((a, b) => b.count - a.count || a.file.localeCompare(b.file))
    .slice(0, limit)
    .map((hit) => `${family.dir}/${hit.file}`);
}
