import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { z } from "zod";
import { thoughtFrontmatterSchema, type Thought } from "./types";

export const CONTENT_DIR = path.join(process.cwd(), "content");
const THOUGHTS_DIR = path.join(CONTENT_DIR, "thoughts");

/** 스키마 위반을 파일 단위로 모아서 한 번에 보고하기 위한 에러 */
export class ContentError extends Error {
  constructor(public readonly problems: string[]) {
    super(
      `콘텐츠 검증 실패 (${problems.length}건)\n\n` +
        problems.map((p) => `  • ${p}`).join("\n") +
        "\n",
    );
    this.name = "ContentError";
  }
}

/**
 * YAML 은 `publishedAt: 2026-07-15` 를 Date 객체로 파싱한다.
 * 스키마는 YYYY-MM-DD 문자열을 기대하므로 여기서 맞춰준다.
 */
function normalizeDates(data: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(data)) {
    out[key] =
      value instanceof Date ? value.toISOString().slice(0, 10) : value;
  }
  return out;
}

function formatIssues(file: string, error: z.ZodError): string[] {
  return error.issues.map((issue) => {
    const at = issue.path.length ? issue.path.join(".") : "(최상위)";
    return `${file} — ${at}: ${issue.message}`;
  });
}

/**
 * 파일명 앞의 `YYYY-MM-DD-` 는 **탐색기 정렬용 접두어**라 슬러그에서 뗀다.
 *
 * 편집기의 파일 목록은 파일명 알파벳순으로만 서는데, 글의 파일명은 영문 슬러그라
 * 그 순서가 발행 순서와 아무 관계가 없다. `ax-not-to-use-ai` 가 맨 위에 서고
 * 방금 쓴 편이 가운데에 끼는 식이다. 12편일 때 이미 못 읽겠는데 100편이 목표라
 * (`drafts/PLAN.md`) 접두어를 붙여 파일 순서를 발행 순서와 맞춘다.
 *
 * ⚠️ **접두어는 URL 에 들어가지 않는다.** 파일명이 곧 슬러그이던 것을 그대로
 * 두고 이름만 바꿨다면 12편의 주소가 전부 바뀌고, 글끼리 걸어둔 본문 링크와
 * 사이트맵과 이미 인스타에 나간 링크가 같이 깨진다. 그래서 여기서 뗀다 —
 * `2026-08-18-ax-not-to-use-ai.mdx` 는 예나 지금이나 `/thoughts/ax-not-to-use-ai` 다.
 */
const DATE_PREFIX = /^(\d{4}-\d{2}-\d{2})-/;

/**
 * 접두어 정책. 지금 컬렉션은 글 하나이고 `required` 다.
 *
 * `none` 은 서비스·영상이 쓰던 값이다 (2026-12-03 에 그 둘을 내렸다). 남겨둔 이유는
 * 규칙 자체가 여전히 맞아서다 — 접두어는 **반쯤 적용되면 조용히 슬러그가 바뀐다.**
 * 붙이는 것도 안 붙이는 것도 컬렉션 단위로 못 박고 어긴 파일에서 빌드를 세운다.
 */
type DatePrefixPolicy = "required" | "none";

function readCollection<T extends z.ZodType>(
  dir: string,
  schema: T,
  label: string,
  datePrefix: DatePrefixPolicy,
): { slug: string; data: z.infer<T>; body: string }[] {
  if (!fs.existsSync(dir)) {
    throw new ContentError([
      `${label} 디렉토리가 없습니다: ${path.relative(process.cwd(), dir)}`,
    ]);
  }

  const files = fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".mdx"))
    .sort();

  const problems: string[] = [];
  const entries: { slug: string; data: z.infer<T>; body: string }[] = [];
  const seenSlugs = new Map<string, string>();

  for (const file of files) {
    const base = file.replace(/\.mdx$/, "");
    const prefix = base.match(DATE_PREFIX);
    const slug = prefix ? base.slice(prefix[0].length) : base;
    const raw = fs.readFileSync(path.join(dir, file), "utf8");
    const { data, content } = matter(raw);

    const parsed = schema.safeParse(normalizeDates(data));
    if (!parsed.success) {
      problems.push(...formatIssues(`${label}/${file}`, parsed.error));
      continue;
    }

    // 접두어를 떼고 나면 슬러그가 겹칠 수 있다 (`foo.mdx` 와 `2026-01-01-foo.mdx`).
    // 겹치면 나중 파일이 앞 파일을 조용히 밀어내는 게 아니라 여기서 세운다.
    const twin = seenSlugs.get(slug);
    if (twin) {
      problems.push(
        `${label}/${file} — 슬러그 "${slug}" 가 ${label}/${twin} 와 겹칩니다. ` +
          `날짜 접두어를 떼면 같은 이름이라 둘 중 하나만 살아남습니다.`,
      );
      continue;
    }
    seenSlugs.set(slug, file);

    // 접두어와 publishedAt 이 어긋나는 건 눈으로 절대 못 잡는 종류다. 발행일을
    // 고치고 파일명을 안 고치면 목록의 날짜와 파일 순서가 따로 놀기 시작한다.
    const publishedAt = (parsed.data as { publishedAt?: string }).publishedAt;
    if (datePrefix === "required") {
      if (!prefix) {
        problems.push(
          `${label}/${file} — 파일명에 날짜 접두어가 없습니다. ` +
            `${label}/${publishedAt}-${base}.mdx 로 바꾸세요 (주소는 /${label}/${slug} 그대로입니다).`,
        );
      } else if (prefix[1] !== publishedAt) {
        problems.push(
          `${label}/${file} — 파일명의 날짜(${prefix[1]})와 publishedAt(${publishedAt})이 다릅니다. ` +
            `${label}/${publishedAt}-${slug}.mdx 로 바꾸거나 publishedAt 을 고치세요.`,
        );
      }
    } else if (prefix) {
      problems.push(
        `${label}/${file} — ${label} 에는 날짜 접두어를 붙이지 않습니다. ` +
          `그대로 두면 슬러그가 "${slug}" 로 바뀌어 주소가 달라집니다.`,
      );
    }

    entries.push({ slug, data: parsed.data, body: content.trim() });
  }

  if (problems.length) throw new ContentError(problems);
  return entries;
}

/**
 * 스펙 5번의 기본 정렬: featured 를 상단 고정하고 그 안에서 최신순.
 * publishedAt 이 YYYY-MM-DD 라 문자열 비교로 날짜순이 맞는다.
 */
function byFeaturedThenRecent<T extends { featured?: boolean; publishedAt: string; slug: string }>(
  a: T,
  b: T,
): number {
  if (!!b.featured !== !!a.featured) return b.featured ? 1 : -1;
  if (a.publishedAt !== b.publishedAt) return b.publishedAt.localeCompare(a.publishedAt);
  return a.slug.localeCompare(b.slug);
}

// 빌드 한 번에 파일을 여러 번 읽지 않도록 캐시한다.
let thoughtsCache: Thought[] | null = null;

/**
 * 글 목록. 번호를 매기지 않는다 — 글에 번호를 붙이면 회차처럼 읽혀서, 순서대로
 * 읽어야 하는 연재물이라는 인상을 준다. 글은 아무 데서나 들어와도 되는 것이다.
 * 순서가 진짜인 자리는 질문 묶음 하나뿐이고, 그 번호는 묶음 페이지가 붙인다
 * (lib/content/paths.ts).
 */
export function getThoughts(): Thought[] {
  if (!thoughtsCache) {
    thoughtsCache = readCollection(THOUGHTS_DIR, thoughtFrontmatterSchema, "thoughts", "required")
      .map(({ slug, data, body }) => ({ slug, ...data, body }))
      .sort(byFeaturedThenRecent);
  }
  return thoughtsCache;
}

export function getThought(slug: string): Thought | undefined {
  return getThoughts().find((t) => t.slug === slug);
}

/** 테스트/검증 스크립트가 캐시를 비우고 다시 읽을 때 쓴다. */
export function clearContentCache(): void {
  thoughtsCache = null;
}
