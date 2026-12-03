import Link from "next/link";
import { formatDate } from "@/lib/format";
import {
  getCitedBy,
  getNextRead,
  getPathsFor,
  readingMinutes,
  rowSummary,
  type Thought,
} from "@/lib/content";

/**
 * 글 끝에서 다음 글로 가는 길 — 「이어지는 글」 한 편과 「이 글을 인용한 글」.
 *
 * 왜 있나: 이 사이트의 대문은 홈이 아니라 글 상세다 (유입이 인스타 한 곳이라 대부분 글 주소로
 * 바로 들어온다). 2026-12-03 까지는 글이 끝나면 하트와 댓글뿐이라 다 읽은 사람이 갈 곳이
 * 없었다. 그랜드 퀘스트 §7 이 세는 것 두 가지 — 같은 사람이 다음 글을 읽는가, 글이 글을
 * 인용하며 관점이 쌓이는가 — 를 화면이 돕는 자리가 여기다.
 *
 * 지키는 것
 *   - **상자도 보라 면도 없다.** 줄과 글자로만 선다. 바로 위에 가이드 안내 상자
 *     (components/thought-next-step.tsx)가 설 수 있어서, 상자 둘이 겹치면 광고판이 된다.
 *   - **제목은 지금 제목으로 세운다.** 본문의 링크 글자(「앞 글」 같은)를 쓰지 않는다
 *     (lib/content/links.ts).
 *   - **인용한 글의 수를 숫자로 적지 않는다.** 숫자는 순서가 진짜일 때만 쓴다 (DESIGN §2) —
 *     묶음 안의 차례(2 / 4)는 진짜 순서라 적는다.
 *   - 절 이름에 「읽은 다음에」를 쓰지 않는다. 가이드 안내가 쓰는 이름이다.
 *   - 서비스 · 자료 카드를 여기 세우지 않는다 (그랜드 퀘스트 §4.1).
 *
 * 서버 컴포넌트이고 빌드할 때 한 번 계산한다. DB 를 읽지 않는다.
 */
export function ThoughtOnward({ thought }: { thought: Thought }) {
  const next = getNextRead(thought.slug);
  const positions = getPathsFor(thought.slug);
  // 「이어지는 글」로 이미 건넨 글은 아래 목록에서 뺀다. 같은 제목이 두 번 서지 않게.
  const citedBy = getCitedBy(thought.slug).filter((t) => t.slug !== next?.thought.slug);

  if (!next && positions.length === 0 && citedBy.length === 0) return null;

  const viaPath = next?.via === "path" ? positions.find((p) => p.path.id === next.path?.id) : undefined;

  return (
    <nav aria-label="이어 읽기" className="border-line mt-14 border-t pt-10">
      {next ? (
        <section aria-labelledby="onward-next">
          <h2 id="onward-next" className="text-ink-faint text-[13px] font-semibold">
            이어지는 글
          </h2>
          <Link
            href={`/thoughts/${next.thought.slug}`}
            className="group mt-3 block"
            data-umami-event="article-onward-next"
          >
            <span className="display decoration-line-strong block text-[1.5rem] leading-[1.38] text-pretty underline-offset-[6px] group-hover:underline sm:text-[1.75rem]">
              {next.thought.title}
            </span>
            {rowSummary(next.thought) ? (
              <span className="text-ink-soft mt-3 block text-[0.9375rem] leading-[1.7] text-pretty">
                {rowSummary(next.thought)}
              </span>
            ) : null}
            <span className="text-ink-faint mt-3 block text-[13px] tabular-nums">
              {next.thought.series} · {readingMinutes(next.thought.body)}분
            </span>
          </Link>
          {viaPath ? (
            <p className="text-ink-faint mt-5 text-[13px] leading-[1.7]">
              <Link
                href={`/thoughts/paths/${viaPath.path.id}`}
                className="text-ink-soft hover:text-ink decoration-line-strong underline underline-offset-4 transition-colors"
              >
                {viaPath.path.name}
              </Link>{" "}
              <span className="tabular-nums">
                · {viaPath.total}편 가운데 {viaPath.index + 2}번째
              </span>
            </p>
          ) : null}
        </section>
      ) : null}

      {/* 다음 글을 건넨 묶음은 위에 이미 적었다. 여기는 그 밖에 이 글이 든 묶음이다 —
          묶음의 마지막 글이면 다음 글이 없으므로, 묶음 전체로 돌아가는 길이 이것뿐이다. */}
      {positions.some((p) => p.path.id !== viaPath?.path.id) ? (
        <section aria-labelledby="onward-paths" className={next ? "mt-10" : ""}>
          <h2 id="onward-paths" className="text-ink-faint text-[13px] font-semibold">
            이 글이 든 질문 묶음
          </h2>
          <ul className="mt-2">
            {positions
              .filter((p) => p.path.id !== viaPath?.path.id)
              .map((p) => (
                <li key={p.path.id}>
                  <Link
                    href={`/thoughts/paths/${p.path.id}`}
                    className="group flex min-h-11 items-baseline justify-between gap-4 py-2"
                  >
                    <span className="decoration-line-strong text-[1.0625rem] leading-[1.5] font-semibold underline-offset-4 group-hover:underline">
                      {p.path.name}
                    </span>
                    <span className="text-ink-faint shrink-0 text-[13px] tabular-nums">
                      {p.index + 1} / {p.total}
                    </span>
                  </Link>
                </li>
              ))}
          </ul>
        </section>
      ) : null}

      {citedBy.length > 0 ? (
        <section aria-labelledby="onward-cited" className="mt-10">
          <h2 id="onward-cited" className="text-ink-faint text-[13px] font-semibold">
            이 글을 인용한 글
          </h2>
          <ul className="mt-2">
            {citedBy.map((t) => (
              <li key={t.slug} className="border-line border-b last:border-b-0">
                <Link href={`/thoughts/${t.slug}`} className="group block py-3.5">
                  <span className="decoration-line-strong block text-[1.0625rem] leading-[1.5] font-semibold text-pretty underline-offset-4 group-hover:underline">
                    {t.title}
                  </span>
                  <span className="text-ink-faint mt-1 block text-[13px] tabular-nums">
                    {t.series} · {formatDate(t.publishedAt)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </nav>
  );
}
