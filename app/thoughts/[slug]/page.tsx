import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { preload } from "react-dom";
import { JsonLd } from "@/components/json-ld";
import { LikeButton } from "@/components/like-button";
import { Prose } from "@/components/prose";
import { ThoughtComments } from "@/components/thought-comments";
import { ThoughtViews } from "@/components/thought-views";
import { ThoughtNextStep } from "@/components/thought-next-step";
import { ThoughtOnward } from "@/components/thought-onward";
import { formatDate } from "@/lib/format";
import { getCites, getThought, getThoughts, readingMinutes } from "@/lib/content";
import { fontChunksFor } from "@/lib/fonts";
import {
  breadcrumbJsonLd,
  pageMetadata,
  summarize,
  thoughtJsonLd,
  thoughtShareImage,
} from "@/lib/seo";

export function generateStaticParams() {
  return getThoughts().map((thought) => ({ slug: thought.slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/thoughts/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const thought = getThought(slug);
  if (!thought) return {};

  return pageMetadata({
    title: thought.title,
    // summary 를 먼저 본다 — 손으로 쓴 한 줄이 본문 첫 문단보다 낫다.
    description: thought.summary ?? summarize(thought.body) ?? thought.title,
    path: `/thoughts/${thought.slug}`,
    image: thoughtShareImage(thought),
    publishedAt: thought.publishedAt,
  });
}

export default async function ThoughtPage({ params }: PageProps<"/thoughts/[slug]">) {
  const { slug } = await params;
  const thought = getThought(slug);
  if (!thought) notFound();

  // 첫 화면에 서는 글자(제목 · 요약 · 첫 문단)의 글꼴 조각을 CSS 와 나란히 받게 한다 (lib/fonts.ts).
  const lead = `${thought.series}${thought.summary ?? ""}${thought.body.slice(0, 160)}`;
  for (const href of [
    ...fontChunksFor("display", thought.title, 6),
    ...fontChunksFor("sans", lead, 6),
  ]) {
    preload(href, { as: "font", type: "font/woff2", crossOrigin: "anonymous" });
  }

  return (
    <article className="mx-auto w-full max-w-[1120px] px-6 sm:px-8">
      <JsonLd data={thoughtJsonLd(thought, getCites(thought.slug))} />
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "생각들", path: "/thoughts" },
          { name: thought.title, path: `/thoughts/${thought.slug}` },
        ])}
      />

      {/* 읽는 폭 38rem. 한글 한 줄이 서른네 자쯤 선다 — 46rem 일 때는 마흔 자를 넘어서
          다음 줄 머리를 찾느라 눈이 헤맸다. */}
      <div className="mx-auto max-w-[38rem]">
        {/* 머리는 낮게 세운다. 375×667 화면에서 본문 첫 줄이 스크롤 없이 보여야 한다 —
            인스타에서 넘어온 사람이 처음 보는 것이 제목과 요약뿐이면 닫는다.
            「← 생각들」 줄은 뺐다. 시리즈 이름이 목록으로 가는 링크이고, 헤더에도 있다. */}
        <header className="pt-6 sm:pt-14">
          <p className="text-ink-faint flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] leading-5 tabular-nums">
            <Link
              href={`/thoughts?series=${encodeURIComponent(thought.series)}`}
              className="text-ink-soft hover:text-ink -my-3 inline-flex min-h-11 items-center font-medium transition-colors"
            >
              {thought.series}
            </Link>
            <span aria-hidden="true" className="opacity-40">
              ·
            </span>
            <time dateTime={thought.publishedAt}>{formatDate(thought.publishedAt)}</time>
            <span aria-hidden="true" className="opacity-40">
              ·
            </span>
            <span>{readingMinutes(thought.body)}분</span>
          </p>

          <h1 className="display mt-3 text-[clamp(1.75rem,5vw,2.5rem)] leading-[1.32] text-balance sm:mt-4">
            {thought.title}
          </h1>

          {/* 요약은 본문보다 한 단계 작고 흐리게. 본문과 같은 크기면 어디서 글이 시작하는지 안 보인다. */}
          {thought.summary ? (
            <p className="text-ink-soft mt-3.5 text-[1rem] leading-[1.6] text-pretty sm:mt-5 sm:text-[1.0625rem] sm:leading-[1.65]">
              {thought.summary}
            </p>
          ) : null}
        </header>

        <Prose body={thought.body} className="mt-8 sm:mt-12" />

        <ThoughtNextStep thought={thought} />

        <div className="mt-12 flex flex-wrap items-center gap-x-4 gap-y-3">
          <LikeButton
            kind="thought"
            slug={thought.slug}
            className="border-line text-ink-faint hover:bg-surface-2 !gap-2 border !px-5 !py-3 !text-sm !rounded-full"
          />
          <ThoughtViews slug={thought.slug} />
        </div>

        {/* 다 읽은 사람에게 건네는 다음 글. 하트 아래 · 댓글 위에 선다 —
            반응을 남기는 일과 이어 읽는 일을 섞지 않는다 (components/thought-onward.tsx). */}
        <ThoughtOnward thought={thought} />

        {thought.comments ? <ThoughtComments slug={thought.slug} /> : null}
      </div>
    </article>
  );
}
