import type { MetadataRoute } from "next";
import { SERVICE_APPS } from "@/lib/apps";
import { getPaths, getThoughts } from "@/lib/content";
import { absoluteUrl } from "@/lib/seo";

/**
 * https://kyulolong.com/sitemap.xml
 *
 * 여기에 **서비스 앱 자체**(/navigator/, /prompt/ …)도 같이 싣는다.
 *
 * 그 앱들은 별도 레포·별도 컨테이너지만 같은 오리진의 경로에 얹혀 있고
 * (CLAUDE.md 2번), 오리진 루트를 서빙하는 건 이 홈페이지뿐이라 sitemap 과
 * robots.txt 를 놓을 수 있는 자리도 여기 하나다. 여기서 빼면 그 앱들은
 * 어디에서도 목록에 오르지 못한다. 2026-12-03 에 홈페이지의 「만든 것」 페이지를
 * 내린 뒤로는 이 사이트 안에 앱으로 가는 링크가 없어서 더 그렇다.
 * 앱 목록은 lib/apps.ts 가 들고 있다.
 *
 * 훗날 앱이 자기 sitemap 을 갖게 되면(예: /navigator/sitemap.xml) 그때는
 * 여기서 URL 을 빼고 app/robots.ts 의 sitemap 목록에 그 주소를 더하는 게 맞다.
 *
 * ⚠️ 앱 주소 끝의 슬래시는 lib/apps.ts 에 적힌 그대로 내보낸다. 앱마다 정본이
 *    다르고(대부분 `/navigator/`, storyboard 만 `/storyboard`), 다른 형태로 적으면
 *    같은 문서가 둘로 세어진다.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const thoughts = getThoughts();

  // 목록·랜딩의 lastmod 는 "가장 최근에 올린 글" 날짜다. 새 글을 올리면 목록도
  // 실제로 바뀌므로, 크롤러에게 다시 와야 할 이유를 알려주는 값이다.
  const lastThought = thoughts
    .map((t) => t.publishedAt)
    .sort()
    .at(-1);

  return [
    { url: absoluteUrl("/"), lastModified: lastThought, changeFrequency: "weekly", priority: 1 },
    {
      url: absoluteUrl("/thoughts"),
      lastModified: lastThought,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    { url: absoluteUrl("/resources"), changeFrequency: "monthly", priority: 0.9 },
    { url: absoluteUrl("/about"), changeFrequency: "monthly", priority: 0.6 },

    ...thoughts.map((thought) => ({
      url: absoluteUrl(`/thoughts/${thought.slug}`),
      lastModified: thought.publishedAt,
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),

    // 실제로 도는 앱들. 외부 스토어 링크(모바일 프롬프터)는 이 오리진의 문서가 아니라 뺀다.
    // 질문 묶음. 든 글 가운데 가장 최근 글의 날짜가 이 페이지가 마지막으로 달라진 날이다.
    ...getPaths().map((path) => ({
      url: absoluteUrl(`/thoughts/paths/${path.id}`),
      lastModified: path.thoughts
        .map((t) => t.publishedAt)
        .sort()
        .at(-1),
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
    ...SERVICE_APPS.map((app) => ({
      url: absoluteUrl(app.url),
      lastModified: app.since,
      changeFrequency: "monthly" as const,
      priority: 0.5,
    })),
  ];
}
