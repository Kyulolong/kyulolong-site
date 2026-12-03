import Link from "next/link";
import { getPaths } from "@/lib/content";

/**
 * 질문 묶음의 입구 — 일하다 막히는 장면으로 글을 고르게 한다.
 *
 * 시리즈 칩(조직과 사람 · 일과 성장 · AX · 창업)은 글을 쓴 쪽의 분류다. 읽는 쪽은
 * "AX 글"을 찾는 게 아니라 자기 장면을 찾는다. 묶음의 이름이 장면인 이유다 (content/paths.ts).
 *
 * 홈과 /thoughts 두 곳에 선다 (/thoughts 는 앞의 넷만 — 목록을 밀어내지 않게). 이름만 세운다 — 요약은 묶음 페이지가 말한다.
 * 편수는 적는다. 서너 편이라는 것이 "이 정도면 읽겠다"를 정해 준다.
 *
 * 서버 컴포넌트이고 DB 를 읽지 않는다. 홈의 정적 생성이 그대로다.
 */
export function PathEntrances({
  columns = false,
  limit,
}: {
  /** 두 칸으로, 고딕으로 작게 (/thoughts 의 목록 위) */
  columns?: boolean;
  /** 앞에서 몇 개만. 나머지는 부르는 쪽이 홈의 #paths 로 보낸다 */
  limit?: number;
}) {
  const paths = getPaths().slice(0, limit);
  if (paths.length === 0) return null;

  return (
    <ul className={columns ? "sm:grid sm:grid-cols-2 sm:gap-x-10" : ""}>
      {paths.map((path) => (
        <li key={path.id} className="border-line border-b">
          <Link
            href={`/thoughts/paths/${path.id}`}
            className="group flex min-h-14 items-baseline justify-between gap-4 py-4"
            data-umami-event="path-open"
            data-umami-event-path={path.id}
          >
            <span
              className={
                columns
                  ? "decoration-line-strong text-[1rem] leading-[1.5] font-semibold text-pretty underline-offset-4 group-hover:underline"
                  : "display decoration-line-strong text-[1.125rem] leading-[1.5] text-pretty underline-offset-[5px] group-hover:underline sm:text-[1.25rem]"
              }
            >
              {path.name}
            </span>
            <span className="text-ink-faint shrink-0 text-[13px] tabular-nums">
              {path.thoughts.length}편
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
