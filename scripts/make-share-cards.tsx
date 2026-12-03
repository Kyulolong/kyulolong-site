/**
 * 링크 미리보기 카드를 굽는다 — 글마다 한 장, 질문 묶음마다 한 장.
 *
 * 2026-12-03 까지는 글 서른아홉 편이 전부 public/og.png 한 장을 썼다. 인스타 · 카톡으로
 * 글 주소를 건네면 어느 글이든 같은 그림이 떴다. 유입이 공유 링크 한 곳인 사이트에서
 * 그 그림이 곧 글의 표지라, 제목이 들어간 카드를 글마다 굽는다.
 *
 * 언제 도나
 *   `npm run build` 가 next build 앞에서 돌린다 (package.json). 글을 더하거나 제목을 고친
 *   사람이 따로 할 일이 없다. 결과물(public/og/)은 커밋하지 않는다 — 빌드할 때마다 콘텐츠에서
 *   다시 나온다. 바뀌지 않은 카드는 건너뛴다 (public/og/.cards.json 에 적어 둔 지문으로 본다).
 *
 *   npx tsx scripts/make-share-cards.tsx          글 · 묶음 카드
 *   npx tsx scripts/make-share-cards.tsx --site   + 사이트 기본 카드(public/og.png, 커밋하는 파일)
 *   npx tsx scripts/make-share-cards.tsx --force  지문을 무시하고 전부 다시
 *
 * 글꼴
 *   그리는 것은 브라우저가 아니라 satori 라서 woff2 를 못 읽는다. scripts/og-fonts/ 에
 *   제목용 명조(Noto Serif KR 700, 조각 woff 121개)와 Pretendard Medium 을 따로 두었다.
 *   Docker 빌드에서도 돌아야 해서 node_modules 가 아니라 저장소 안에 있다.
 *   satori 는 이름이 같은 글꼴을 굵기로만 고르므로, 명조 조각마다 이름을 달리 주고
 *   fontFamily 에 전부 늘어놓는다 — 글자마다 그 글자가 든 조각을 찾아 간다.
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { ImageResponse } from "next/og";
import { getPaths, getThoughts } from "../lib/content";

const ROOT = process.cwd();
const FONT_DIR = path.join(ROOT, "scripts/og-fonts");
const OUT_DIR = path.join(ROOT, "public/og");
const STAMP = path.join(OUT_DIR, ".cards.json");

// 카드의 모양을 고치면 이 숫자를 올린다. 지문이 달라져서 전부 다시 굽는다.
const TEMPLATE = 1;

// 카톡 · 슬랙 · X 가 공통으로 기대하는 비율 (1.91:1)
const SIZE = { width: 1200, height: 630 };

// docs/DESIGN.md §3 토큰 (다크). 값이 어긋나면 공유 카드만 다른 사이트처럼 보인다.
const INK = "#edebf5";
const INK_SOFT = "#a8a4bc";
const INK_FAINT = "#837e99";
const CANVAS = "#121019";
const LINE = "#2a2539";

type Font = { name: string; data: Buffer; weight: 400 | 500 | 700; style: "normal" };

const serifFiles = fs
  .readdirSync(FONT_DIR)
  .filter((f) => f.startsWith("noto-serif-kr-") && f.endsWith(".woff"))
  // 라틴 조각을 맨 앞에 — 영문 · 숫자 · 문장부호를 먼저 여기서 찾는다
  .sort((a, b) => Number(b.includes("latin")) - Number(a.includes("latin")) || a.localeCompare(b));

const FONTS: Font[] = [
  ...serifFiles.map((file, i) => ({
    name: `Serif${i}`,
    data: fs.readFileSync(path.join(FONT_DIR, file)),
    weight: 700 as const,
    style: "normal" as const,
  })),
  {
    name: "Pretendard",
    data: fs.readFileSync(path.join(FONT_DIR, "Pretendard-Medium.woff")),
    weight: 500,
    style: "normal",
  },
];
const SERIF = [...serifFiles.map((_, i) => `Serif${i}`), "Pretendard"].join(", ");

const mark = fs.readFileSync(path.join(ROOT, "public/brand/mark-on-dark.svg"), "base64");
const markSrc = `data:image/svg+xml;base64,${mark}`;

/**
 * 제목 글자 크기. 카드 안쪽 폭은 1200 − 좌우 88 = 1024px, 제목이 설 수 있는 높이는 300px 쯤이다.
 * 한글 한 자가 대략 1em 이라 한 줄에 (1024 / 크기)자가 선다. 세 줄 안에 들어오는 가장 큰 크기를 고른다.
 */
function titleSize(title: string): number {
  const length = [...title].reduce((n, ch) => n + (ch === " " ? 0.3 : /[ -~]/.test(ch) ? 0.6 : 1), 0);
  for (const size of [84, 76, 68, 60, 54]) {
    if (length <= Math.floor(1024 / size) * (size >= 76 ? 2 : 3) * 0.86) return size;
  }
  return 48;
}

interface CardSpec {
  eyebrow: string;
  /** 줄을 손으로 나눠야 하면 배열로 준다 (사이트 기본 카드) */
  title: string | string[];
  foot: string;
}

function card({ eyebrow, title, foot }: CardSpec) {
  const lines = Array.isArray(title) ? title : undefined;
  const size = lines ? 68 : titleSize(title as string);
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        backgroundColor: CANVAS,
        padding: "64px 88px 56px",
        fontFamily: "Pretendard",
        // 한글은 어절 중간에서 끊기면 눈에 걸린다 (globals.css 의 body 와 같은 규칙)
        wordBreak: "keep-all",
      }}
    >
      {/* 머리: 마크 + 이름. 이 카드의 형광 한 점은 마크뿐이다. */}
      <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
        {/* 여기를 그리는 건 브라우저가 아니라 satori 라서 next/image 는 쓸 수 없다 */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={markSrc} width={48} height={48} alt="" />
        <div style={{ fontFamily: SERIF, fontSize: 32, fontWeight: 700, color: INK }}>규로롱</div>
      </div>

      <div style={{ display: "flex", flexDirection: "column" }}>
        <div style={{ fontSize: 28, color: INK_SOFT, letterSpacing: "-0.01em" }}>{eyebrow}</div>
        <div
          style={{
            marginTop: 22,
            fontFamily: SERIF,
            fontSize: size,
            fontWeight: 700,
            color: INK,
            letterSpacing: "-0.02em",
            lineHeight: 1.3,
            textWrap: "balance",
            ...(lines ? { display: "flex", flexDirection: "column" as const } : {}),
          }}
        >
          {lines ? lines.map((line) => <div key={line}>{line}</div>) : title}
        </div>
      </div>

      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          borderTop: `1px solid ${LINE}`,
          paddingTop: 24,
          fontSize: 24,
          color: INK_FAINT,
        }}
      >
        <div>kyulolong.com</div>
        <div>{foot}</div>
      </div>
    </div>
  );
}

async function render(node: React.ReactElement): Promise<Buffer> {
  const image = new ImageResponse(node, { ...SIZE, fonts: FONTS });
  return Buffer.from(await image.arrayBuffer());
}

async function main() {
  const force = process.argv.includes("--force");
  const site = process.argv.includes("--site");

  const jobs: { file: string; key: string; node: React.ReactElement }[] = [
    ...getThoughts().map((t) => {
      const spec = { eyebrow: t.series, title: t.title, foot: "생각들" };
      return { file: `thoughts/${t.slug}.png`, key: JSON.stringify(spec), node: card(spec) };
    }),
    ...getPaths().map((p) => {
      const spec = { eyebrow: `질문 묶음 · 글 ${p.thoughts.length}편`, title: p.name, foot: "생각들" };
      return { file: `paths/${p.id}.png`, key: JSON.stringify(spec), node: card(spec) };
    }),
  ];

  const before: Record<string, string> =
    !force && fs.existsSync(STAMP) ? JSON.parse(fs.readFileSync(STAMP, "utf8")) : {};
  const after: Record<string, string> = {};
  let made = 0;

  for (const job of jobs) {
    const out = path.join(OUT_DIR, job.file);
    const print = crypto.createHash("sha1").update(`${TEMPLATE}\n${job.key}`).digest("hex");
    after[job.file] = print;
    if (before[job.file] === print && fs.existsSync(out)) continue;
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, await render(job.node));
    made += 1;
  }

  // 없어진 글 · 묶음의 카드를 치운다
  for (const file of Object.keys(before)) {
    if (!(file in after)) fs.rmSync(path.join(OUT_DIR, file), { force: true });
  }
  fs.mkdirSync(OUT_DIR, { recursive: true });
  fs.writeFileSync(STAMP, JSON.stringify(after, null, 1) + "\n");

  console.log(`✓ 공유 카드 ${jobs.length}장 (새로 구운 것 ${made}장) → public/og/`);

  if (site) {
    // 사이트 기본 카드. 홈 · 목록 · 소개가 쓴다. 히어로의 h1 과 같은 문장이다
    // (components/hero.tsx) — 한쪽만 고치면 링크 미리보기와 도착한 화면이 다른 말을 한다.
    const buffer = await render(
      card({
        eyebrow: "사람 · 조직 · 창업",
        // 줄 셋은 고정이다. 폭에 맡기면 `‘일하는 / 방식’` 으로 갈려서 뜻이 흔들린다.
        title: ["회사는", "‘사람’과 ‘일하는 방식’으로", "만들어집니다"],
        foot: "사람과 AI, 일하는 방식을 탐구합니다",
      }),
    );
    fs.writeFileSync(path.join(ROOT, "public/og.png"), buffer);
    console.log(`✓ public/og.png (${(buffer.length / 1024).toFixed(0)} KB)`);
  }
}

main();
