/**
 * 좋아요 개수를 서버에서 읽는다 (읽기 전용).
 *
 * 테이블 정의와 왜 함수/뷰로만 여는지는 supabase/likes.sql 에 있다.
 * 누르는 쪽은 브라우저가 직접 RPC 를 부른다 (components/like-button.tsx).
 *
 * ⚠️ 이 파일은 **절대 던지지 않는다.** 랜딩이 이걸 부르기 때문이다 —
 * Supabase 셀프호스팅은 컨테이너가 10개짜리라 안 뜨는 날이 있고, 그날
 * kyulolong.com 대문이 같이 죽으면 안 된다 (CLAUDE.md 11번).
 * 실패하면 빈 객체를 주고, 부르는 쪽은 "좋아요 0" 이 아니라 "모름" 으로 다룬다.
 */

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const isLikesConfigured = Boolean(url && anon);

/** 서비스·영상·글이 같은 테이블을 kind 로 나눠 쓴다 (supabase/likes.sql) */
export const LIKE_KINDS = ["service", "video", "thought"] as const;
export type LikeKind = (typeof LIKE_KINDS)[number];

/** kind 별 { 슬러그: 개수 }. 슬러그는 kind 사이에서 겹칠 수 있다. */
export type LikeCounts = Record<LikeKind, Record<string, number>>;

export function emptyCounts(): LikeCounts {
  return { service: {}, video: {}, thought: {} };
}

/** 응답을 기다리다 페이지 생성이 물리지 않게 한다 */
const TIMEOUT_MS = 4000;

/**
 * @param revalidate 초 단위. 넘기면 Next 데이터 캐시에 그만큼 얹는다.
 *
 * ⚠️ 랜딩은 반드시 이 값을 넘겨야 한다. `no-store` 로 두면 그 fetch 하나가
 * 페이지를 통째로 동적 렌더로 끌어내려서, 방문자 요청마다 Supabase 를 부르게 된다 —
 * 하루 한 번만 굽자고 정한 것이 정반대가 된다. API 라우트는 자기 메모리 캐시를
 * 따로 들고 있으므로 여기서는 캐시하지 않는다.
 */
export async function getLikeCounts(revalidate?: number): Promise<LikeCounts> {
  if (!url || !anon) return emptyCounts();

  try {
    const res = await fetch(`${url}/rest/v1/content_like_counts?select=kind,slug,likes`, {
      headers: { apikey: anon, Authorization: `Bearer ${anon}` },
      signal: AbortSignal.timeout(TIMEOUT_MS),
      ...(revalidate === undefined
        ? { cache: "no-store" as const }
        : { next: { revalidate } }),
    });
    if (!res.ok) return emptyCounts();

    const rows: unknown = await res.json();
    if (!Array.isArray(rows)) return emptyCounts();

    const counts = emptyCounts();
    for (const row of rows) {
      const { kind, slug, likes } = row as { kind?: unknown; slug?: unknown; likes?: unknown };
      if (
        typeof slug === "string" &&
        typeof likes === "number" &&
        typeof kind === "string" &&
        (LIKE_KINDS as readonly string[]).includes(kind)
      ) {
        counts[kind as LikeKind][slug] = likes;
      }
    }
    return counts;
  } catch {
    // 네트워크 실패·타임아웃·JSON 깨짐 전부 여기로 모인다. 숫자는 장식이다.
    return emptyCounts();
  }
}
