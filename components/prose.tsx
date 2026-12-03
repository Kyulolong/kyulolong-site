import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { MDXRemote } from "next-mdx-remote/rsc";
import remarkGfm from "remark-gfm";

/**
 * MDX 본문 렌더러.
 *
 * 전에는 여기가 40줄짜리 자체 렌더러였고 문단 / **굵게** / `코드` 세 가지만 알았다.
 * 나머지 문법은 에러 없이 별표나 대괄호가 화면에 그대로 찍혀서, 배포하고 눈으로
 * 보기 전까지 아무도 몰랐다. 이제 진짜 컴파일러가 돌아가므로 목록·소제목·링크·표가
 * 다 된다. (그래서 lib/content/validate.ts 에 있던 '못 그리는 문법' 검사도 걷어냈다)
 *
 * frontmatter 는 loader.ts 의 gray-matter 가 이미 떼어내므로 여기 source 는 본문뿐이다.
 * 파싱을 두 곳에서 하지 않는다.
 */

/** 소제목의 글자만 모은다 (굵게 · 코드가 섞여 있어도). */
function textOf(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  if (node && typeof node === "object" && "props" in node) {
    return textOf((node.props as { children?: ReactNode }).children);
  }
  return "";
}

/**
 * 소제목에 붙일 id. 한글을 그대로 둔다 — `#쉬운-일이-사라진-하루` 는 주소창에서도 읽힌다.
 * 문장부호만 걷고 띄어쓰기를 하이픈으로 바꾼다. 한 글 안에서 같은 소제목이 두 번 나오면
 * id 가 겹치지만(첫 번째로 간다) 지금 그런 글은 없다.
 */
function headingId(children: ReactNode): string | undefined {
  const id = textOf(children)
    .trim()
    .replace(/[^\p{L}\p{N}\s-]/gu, "")
    .replace(/\s+/g, "-");
  return id || undefined;
}

/**
 * 태그별 스타일. MDX 본문에는 class 를 쓸 수 없으니 여기가 본문 디자인의 유일한 정의다.
 * 값은 docs/DESIGN.md 의 토큰을 따른다.
 *
 * 2026-12-03 리뉴얼에서 바뀐 것
 *   - 본문 글자가 보조색(ink-soft)이 아니라 **본문색(ink)** 이다. 전에는 글 한 편이 통째로
 *     회색이었고 굵은 글씨만 잉크색이라, 강조가 아니라 본문이 흐린 것으로 읽혔다.
 *   - 행간 1.8, 문단 사이 1.5em. 소제목은 명조로 서고 위를 넓게 띄운다 — 절이 바뀌는 것이
 *     스크롤 중에도 보여야 한다.
 *   - 링크가 둘로 갈린다. 글끼리의 링크는 보라(iris-soft), 바깥 출처는 잉크색에 보이는 밑줄.
 *     전에는 둘 다 밑줄이 선(line-strong) 색이라 링크인 줄 모르고 지나갔다.
 */
const components = {
  p: (props: ComponentPropsWithoutRef<"p">) => <p className="leading-[1.8]" {...props} />,

  strong: (props: ComponentPropsWithoutRef<"strong">) => (
    <strong className="font-bold" {...props} />
  ),

  /**
   * 기울임을 기울이지 않는다.
   *
   * Pretendard 에는 이탤릭 자체가 없어서 브라우저가 글자를 억지로 기울인 가짜
   * 이탤릭(oblique)을 만드는데, 한글에서는 획이 뭉개져서 읽기 나빠진다.
   * 강조는 굵기로 한다 — strong 은 700, em 은 600. 가변 글꼴을 실은 뒤로 둘이 실제로 갈린다
   * (전에는 400 · 700 두 굵기뿐이라 600 이 700 으로 뭉개졌다).
   */
  em: (props: ComponentPropsWithoutRef<"em">) => (
    <em className="font-semibold not-italic" {...props} />
  ),

  a: ({ href = "", ...props }: ComponentPropsWithoutRef<"a">) => {
    const external = /^https?:\/\//.test(href);
    return (
      <a
        href={href}
        className={
          external
            ? "decoration-ink-faint hover:decoration-ink underline decoration-1 underline-offset-4 transition-colors"
            : // 글끼리의 링크 — 이 사이트가 쌓는 것이 여기다. 형광은 쓰지 않는다 (DESIGN §2).
              "text-iris-soft decoration-iris-soft/45 hover:decoration-iris-soft underline decoration-1 underline-offset-4 transition-colors"
        }
        {...(external ? { target: "_blank", rel: "noreferrer noopener" } : {})}
        {...props}
      />
    );
  },

  ul: (props: ComponentPropsWithoutRef<"ul">) => (
    <ul className="marker:text-ink-faint list-disc space-y-2.5 pl-5" {...props} />
  ),
  ol: (props: ComponentPropsWithoutRef<"ol">) => (
    <ol className="marker:text-ink-faint list-decimal space-y-2.5 pl-5" {...props} />
  ),
  li: (props: ComponentPropsWithoutRef<"li">) => (
    <li className="pl-1.5 leading-[1.75]" {...props} />
  ),

  // scroll-mt 는 붙박이 헤더(4rem)에 가리지 않게. id 는 절로 바로 가는 주소가 된다.
  h2: ({ children, ...props }: ComponentPropsWithoutRef<"h2">) => (
    <h2
      id={headingId(children)}
      className="display mt-14 mb-4 scroll-mt-24 text-[1.375rem] leading-[1.4] text-pretty md:mt-16 md:text-[1.5rem]"
      {...props}
    >
      {children}
    </h2>
  ),
  h3: ({ children, ...props }: ComponentPropsWithoutRef<"h3">) => (
    <h3
      id={headingId(children)}
      className="mt-10 mb-3 scroll-mt-24 text-[1.125rem] leading-[1.5] font-bold"
      {...props}
    >
      {children}
    </h3>
  ),

  blockquote: (props: ComponentPropsWithoutRef<"blockquote">) => (
    <blockquote className="border-line-strong text-ink-soft space-y-4 border-l-2 pl-5" {...props} />
  ),

  code: (props: ComponentPropsWithoutRef<"code">) => (
    <code
      className="bg-surface-2 rounded-badge px-1.5 py-0.5 font-mono text-[0.875em]"
      {...props}
    />
  ),
  pre: (props: ComponentPropsWithoutRef<"pre">) => (
    <pre
      className="bg-surface-2 rounded-note overflow-x-auto p-5 font-mono text-sm leading-[1.7] [&_code]:bg-transparent [&_code]:p-0"
      {...props}
    />
  ),

  hr: () => <hr className="border-line my-12 border-t" />,

  /**
   * 표는 좁은 화면에서 옆으로 민다. 칸을 화면에 욱여넣으면 keep-all 때문에 한 칸이 세 글자씩
   * 꺾인다. 최소 폭을 주고, 넘친다는 것은 scroll-cue 의 가장자리 그림자가 알린다.
   */
  table: (props: ComponentPropsWithoutRef<"table">) => (
    <div className="scroll-cue -mx-6 overflow-x-auto px-6 sm:mx-0 sm:px-0">
      <table
        className="w-full min-w-[30rem] border-collapse text-left text-[0.9375rem] leading-[1.65]"
        {...props}
      />
    </div>
  ),
  th: (props: ComponentPropsWithoutRef<"th">) => (
    <th
      className="border-line-strong border-b py-2.5 pr-5 align-bottom font-semibold"
      {...props}
    />
  ),
  td: (props: ComponentPropsWithoutRef<"td">) => (
    <td className="border-line text-ink-soft border-b py-3 pr-5 align-top" {...props} />
  ),
};

/**
 * 글 한 편의 본문. 폭은 부모가 정한다 (app/thoughts/[slug]/page.tsx 의 38rem).
 *
 * 글자는 17px 로 시작해 md 부터 18px 이다. 16px 아래로 내리지 않는다 — 인스타에서 넘어온
 * 사람이 폰으로 9분을 읽는 화면이다.
 */
export async function Prose({ body, className = "" }: { body: string; className?: string }) {
  return (
    <div className={`space-y-6 text-[1.0625rem] md:text-lg ${className}`}>
      <MDXRemote
        source={body}
        components={components}
        options={{ mdxOptions: { remarkPlugins: [remarkGfm] } }}
      />
    </div>
  );
}
