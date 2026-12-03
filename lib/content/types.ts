import { z } from "zod";

/**
 * 스펙 6번: 글(생각들) 시리즈. `/thoughts` 의 필터 칩이 곧 이 목록이다.
 *
 * 브랜드 가이드(docs/BRAND.md §6)의 네 카테고리와 순서를 따른다.
 * 조직과 사람은 관계와 구조, 일과 성장은 개인의 전문성과 다음 역할,
 * AX는 AI 이후 일하는 방식, 창업은 사람과 조직을 만드는 일을 다룬다.
 */
export const THOUGHT_SERIES = ["조직과 사람", "일과 성장", "AX", "창업"] as const;
export type ThoughtSeries = (typeof THOUGHT_SERIES)[number];

/**
 * 스펙 2번: 홈페이지가 점유하는 루트 경로.
 * 서비스 앱들은 kyulolong.com/<slug> 에 배포되므로, 앱 슬러그(lib/apps.ts)가
 * 이 목록과 겹치면 실제 배포에서 경로가 충돌한다. 빌드 타임에 잡는다.
 *
 * `services` · `videos` · `start` 는 2026-12-03 에 페이지를 내렸지만 남긴다.
 * next.config.ts 가 그 주소를 308 로 넘기고 있어서 자리가 비지 않았다 — `proof` 와
 * 같은 판단이다. `og` · `fonts` 는 public/ 아래 정적 파일이 쓰는 자리다.
 */
export const RESERVED_PATHS = [
  "resources",
  "proof",
  "privacy",
  "services",
  "videos",
  "thoughts",
  "about",
  "start",
  "api",
  "_next",
  "static",
  "admin",
  "login",
  "blog",
  "og",
  "fonts",
] as const;

const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "publishedAt 는 YYYY-MM-DD 형식이어야 합니다");

/**
 * content/thoughts/<publishedAt>-<slug>.mdx — 글.
 *
 * 파일명 앞의 날짜는 **탐색기를 발행순으로 세우기 위한 접두어**이고 주소에는
 * 들어가지 않는다 (loader.ts 의 DATE_PREFIX). 접두어와 publishedAt 이 어긋나면
 * 빌드가 선다.
 *
 * ⚠️ 필드가 적은 게 의도다. 칸이 많으면 쓰기 전에 채울 칸부터 보게 되고 결국 안
 * 쓰게 된다. 글은 title·series·publishedAt 셋이면 선다. 새 필드를 더하고 싶을 때
 * 이 문단을 먼저 읽을 것. 글끼리 잇는 정보(질문 묶음)도 그래서 frontmatter 가 아니라
 * content/paths.ts 한 파일에 둔다.
 *
 * 썸네일 필드도 두지 않는다 (스펙 5번) — 매주 이미지를 손으로 만들어야 하면
 * 그 부담 때문에 등록을 미루게 된다. 목록은 제목·시리즈·날짜·읽는 시간으로 선다.
 */
export const thoughtFrontmatterSchema = z.strictObject({
  title: z.string().min(1),
  /**
   * 목록에 걸리는 한 줄. 비우면 본문 첫 문단에서 summarize() 가 만들어낸다 —
   * 없어도 목록이 안 깨지는 게 중요해서 optional 이다.
   */
  summary: z.string().optional(),
  series: z.enum(THOUGHT_SERIES),
  tags: z.array(z.string()).default([]),
  publishedAt: isoDate,
  /**
   * 목록 맨 위 고정. byFeaturedThenRecent 가 이미 그 일을 한다.
   * 이 채널에서는 "이 섹션이 무엇인지 설명하는 글"을 세우는 데 쓴다.
   */
  featured: z.boolean().default(false),
  /**
   * 댓글창을 여는지. 기본이 열림이라 **쓸 때 채울 칸이 아니다** — 닫고 싶은
   * 글에만 `comments: false` 한 줄을 적는다 (위의 "필드를 늘리지 말 것" 경고를
   * 통과하는 이유다). 댓글 하나만 치우는 건 글이 아니라 DB 쪽이다:
   * supabase/comments.sql 의 hidden 컬럼을 Studio 에서 올린다.
   */
  comments: z.boolean().default(true),
  /** 공유 카드 전용 래스터. 없으면 사이트 기본 카드로 떨어진다. */
  ogImage: z.string().optional(),
});

export type ThoughtFrontmatter = z.infer<typeof thoughtFrontmatterSchema>;

/** content/thoughts/<publishedAt>-<slug>.mdx — slug 에는 날짜가 안 들어간다 */
export interface Thought {
  slug: string;
  title: string;
  /** 목록의 한 줄. 없으면 본문에서 뽑는다. */
  summary?: string;
  series: ThoughtSeries;
  tags: string[];
  publishedAt: string;
  /** 목록 맨 위 고정 */
  featured: boolean;
  /** 댓글창을 여는지. 기본 true — 닫을 글에만 frontmatter 에 적는다. */
  comments: boolean;
  ogImage?: string;
  body: string;
}

/**
 * 인터페이스와 zod 스키마가 어긋나면 컴파일 에러가 나도록 묶어둔다.
 * 한쪽만 고치는 실수를 막는다.
 */
type AssertEqual<A, B> = [A] extends [B] ? ([B] extends [A] ? true : never) : never;
const _thoughtMatches: AssertEqual<
  ThoughtFrontmatter,
  Omit<Thought, "slug" | "body">
> = true;
void _thoughtMatches;
