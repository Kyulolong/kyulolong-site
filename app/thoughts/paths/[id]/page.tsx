import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/json-ld";
import { PageHeader } from "@/components/page-header";
import { ThoughtRow } from "@/components/thought-row";
import { getPath, getPaths, readingMinutes } from "@/lib/content";
import { breadcrumbJsonLd, pageMetadata, pathJsonLd } from "@/lib/seo";

/**
 * 질문 묶음 한 개 — 장면 하나에 글 서넛을 읽는 순서대로 세운 페이지.
 *
 * 묶음은 content/paths.ts 한 파일에 손으로 적는다. 여기는 그걸 그릴 뿐이다.
 *
 * **번호를 붙인다.** 이 사이트는 순서가 진짜가 아닌 곳에 숫자를 세우지 않는데(DESIGN §2),
 * 여기는 읽는 순서가 곧 내용이라 <ol> 이고 번호가 보인다.
 *
 * 묶음은 권하는 길이지 관문이 아니다. 글은 어느 것부터 읽어도 선다 — 그래서 "1편부터
 * 읽으세요" 같은 말을 적지 않는다.
 *
 * 정적 생성이다. 묶음에 없는 id 는 404.
 */
export const dynamicParams = false;

export function generateStaticParams() {
  return getPaths().map((path) => ({ id: path.id }));
}

export async function generateMetadata({
  params,
}: PageProps<"/thoughts/paths/[id]">): Promise<Metadata> {
  const { id } = await params;
  const path = getPath(id);
  if (!path) return {};

  return pageMetadata({
    title: path.name,
    description: path.summary,
    path: `/thoughts/paths/${path.id}`,
    image: `/og/paths/${path.id}.png`,
  });
}

export default async function PathPage({ params }: PageProps<"/thoughts/paths/[id]">) {
  const { id } = await params;
  const path = getPath(id);
  if (!path) notFound();

  const minutes = path.thoughts.reduce((sum, t) => sum + readingMinutes(t.body), 0);
  const others = getPaths().filter((p) => p.id !== path.id);

  return (
    <div className="mx-auto w-full max-w-[1120px] px-6 sm:px-8">
      <JsonLd data={pathJsonLd(path)} />
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "생각들", path: "/thoughts" },
          { name: path.name, path: `/thoughts/paths/${path.id}` },
        ])}
      />

      <div className="mx-auto max-w-[46rem]">
        <PageHeader eyebrow="질문 묶음" title={path.name} description={path.summary} />

        <p className="text-ink-faint border-line border-b pb-4 text-[13px] tabular-nums">
          글 {path.thoughts.length}편 · 모두 읽는 데 {minutes}분쯤
        </p>

        <ol>
          {path.thoughts.map((thought, i) => (
            <li key={thought.slug}>
              <ThoughtRow thought={thought} badge={false} ordinal={i + 1} />
            </li>
          ))}
        </ol>

        <nav aria-labelledby="other-paths" className="mt-16">
          <h2 id="other-paths" className="text-ink-faint text-[13px] font-semibold">
            다른 질문 묶음
          </h2>
          <ul className="mt-2 sm:grid sm:grid-cols-2 sm:gap-x-10">
            {others.map((other) => (
              <li key={other.id} className="border-line border-b">
                <Link
                  href={`/thoughts/paths/${other.id}`}
                  className="group flex min-h-14 items-baseline justify-between gap-4 py-4"
                >
                  <span className="decoration-line-strong text-[1rem] leading-[1.5] font-semibold text-pretty underline-offset-4 group-hover:underline">
                    {other.name}
                  </span>
                  <span className="text-ink-faint shrink-0 text-[13px] tabular-nums">
                    {other.thoughts.length}편
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <Link
            href="/thoughts"
            className="text-ink-soft hover:text-ink decoration-line-strong hover:decoration-ink mt-6 inline-flex min-h-11 items-center text-sm font-medium underline underline-offset-[6px] transition-colors"
          >
            글 전체 보기
          </Link>
        </nav>
      </div>
    </div>
  );
}
