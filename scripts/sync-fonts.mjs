/**
 * 화면에 쓰는 글꼴을 저장소 안으로 복사한다 — 본문 고딕(Pretendard)과 제목 명조.
 *
 * 왜 이렇게 하나
 *   - 폰트를 같은 도메인에서 서빙한다. LTE 에서는 CDN 한 곳을 더 거치는
 *     DNS + TLS 왕복이 조각 파일 전송보다 오래 걸린다.
 *   - 다이나믹 서브셋은 unicode-range 로 쪼개져 있어서, 브라우저가 페이지에
 *     실제로 쓰인 글자가 든 조각만 받는다.
 *   - next/font 는 unicode-range 를 다루지 못해서 @font-face 를 직접 쓴다.
 *
 * 2026-12-03 개정
 *   - Pretendard 를 **가변 폰트** 조각으로 바꿨다. 전에는 400·700 두 굵기만 실어서
 *     화면이 쓰는 500·600·800 이 전부 가까운 쪽으로 뭉개졌다 (본문의 강조와 굵은 글씨가
 *     같아 보였고, 제목이 소제목보다 굵지 않았다). 가변 조각은 파일 하나가 45~920 을 다
 *     낸다. 조각당 용량은 커지지만 두 굵기를 따로 받던 것과 합은 비슷하다.
 *   - 제목용 명조를 더했다. 굵기 하나만 싣는다 — 제목에만 쓰는 얼굴이다.
 *   - **글꼴마다 자기 폴더만 지운다.** 전에는 public/fonts 를 통째로 지우고 다시 만들어서,
 *     이 스크립트를 돌리면 다른 글꼴(DM Mono)이 같이 사라졌다.
 *   - 폴더 이름에 패키지 버전이 들어간다 (`pretendard-1.3.9/`). 주소가 내용과 함께 바뀌므로
 *     next.config.ts 가 /fonts/* 에 immutable 캐시를 걸 수 있다.
 *
 * 쓰는 법 (글꼴을 갱신하거나 바꿀 때만)
 *   npm install --no-save pretendard@1.3.9 @fontsource/noto-serif-kr@5.3.1
 *   node scripts/sync-fonts.mjs
 *
 * 명조를 다른 얼굴로 바꾸려면 세 곳을 함께 고친다: 아래 FAMILIES 의 둘째 칸,
 * app/globals.css 의 @import 한 줄과 `--font-display` 첫 이름, 그리고 공유 카드용 글꼴
 * (scripts/og-fonts/ 의 woff 조각 — scripts/make-share-cards.tsx 가 읽는다).
 *
 * 산출물
 *   public/fonts/<id>-<버전>/*.woff2   조각 파일 (같은 오리진에서 서빙) + LICENSE.txt
 *   app/fonts/<id>.css                 @font-face 정의 (globals.css 가 import)
 *   lib/fonts/manifest.json            조각 → 글자 범위. 첫 화면에 필요한 조각만 preload 하는 데 쓴다
 *
 * ⚠️ PDF(창업 질문지 · 목표 가이드)는 이 산출물을 쓰지 않는다. 그쪽은 scripts/pdf-fonts/ 에
 *    얼려 둔 옛 글꼴 세트를 쓴다 — 화면의 글꼴을 바꿔도 종이의 모양과 장 수가 안 바뀌게.
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();

/**
 * unicode-range 는 원본 그대로 둔다.
 *
 * 한자 / 가나 대역을 걷어내 본 적이 있는데 CSS 가 gzip 기준 5KB 줄었을 뿐이고
 * (용량 대부분은 한자가 아니라 한글 음절 대역 선언이다), 대신 본문에 한자가
 * 한 글자만 섞여도 그 글자만 폴백 폰트로 빠져 굵기·자폭이 어긋난다.
 */
const FAMILIES = [
  {
    id: "pretendard",
    role: "sans",
    pkg: "pretendard",
    css: "dist/web/variable/pretendardvariable-dynamic-subset.css",
    license: "dist/LICENSE.txt",
    family: "Pretendard",
    weight: "45 920",
  },
  {
    id: "noto-serif-kr",
    role: "display",
    pkg: "@fontsource/noto-serif-kr",
    css: "700.css",
    license: "LICENSE",
    family: "Noto Serif KR",
    weight: "700",
    // 키릴·베트남어 조각은 이 사이트가 쓸 일이 없다. 선언만 줄여도 CSS 가 가벼워진다.
    skip: /cyrillic|vietnamese/,
  },
];

const OUT_FONTS = path.join(ROOT, "public/fonts");
const OUT_CSS = path.join(ROOT, "app/fonts");
const OUT_MANIFEST = path.join(ROOT, "lib/fonts/manifest.json");

/** "U+ac00-ac0f, U+20, U+41-5A" → [[0xac00, 0xac0f], [0x20, 0x20], …] */
function parseRanges(text) {
  return text
    .split(",")
    .map((part) => part.trim().replace(/^U\+/i, ""))
    .filter(Boolean)
    .map((part) => {
      const [from, to] = part.split("-");
      // U+4?? 꼴의 와일드카드는 원본에 없지만, 있더라도 범위로 풀어 둔다
      const lo = parseInt(from.replaceAll("?", "0"), 16);
      const hi = parseInt((to ?? from).replaceAll("?", "f"), 16);
      return [lo, hi];
    });
}

const manifest = {};
const report = [];

for (const fam of FAMILIES) {
  const pkgDir = path.join(ROOT, "node_modules", fam.pkg);
  const cssPath = path.join(pkgDir, fam.css);
  if (!fs.existsSync(cssPath)) {
    console.error(
      `${fam.pkg} 패키지가 없습니다.\n` +
        "  npm install --no-save pretendard@1.3.9 @fontsource/noto-serif-kr@5.3.1\n" +
        "를 먼저 실행하세요.",
    );
    process.exit(1);
  }
  const version = JSON.parse(fs.readFileSync(path.join(pkgDir, "package.json"), "utf8")).version;
  const dirName = `${fam.id}-${version}`;
  const outDir = path.join(OUT_FONTS, dirName);

  const source = fs.readFileSync(cssPath, "utf8");
  const blocks = source
    .split("@font-face")
    .slice(1)
    .map((b) => b.slice(0, b.indexOf("}") + 1));

  const faces = [];
  const chunks = [];
  for (const block of blocks) {
    // src 에 woff2 와 woff 가 나란히 있는 패키지가 있다. woff2 만 쓴다 —
    // 못 읽는 브라우저는 폴백 스택으로 내려간다.
    const rel = block.match(/url\(\s*['"]?([^'")]+\.woff2)['"]?\s*\)/)?.[1];
    const range = block.match(/unicode-range:\s*([^;]+);/)?.[1]?.trim();
    if (!rel || !range) {
      console.error(`파싱 실패한 블록이 있습니다 (${fam.pkg})`);
      process.exit(1);
    }
    if (fam.skip?.test(rel)) continue;

    const from = path.resolve(path.dirname(cssPath), rel);
    if (!fs.existsSync(from)) {
      console.error(`조각 파일이 없습니다: ${rel}`);
      process.exit(1);
    }
    const file = path.basename(rel);
    chunks.push({ from, file, range });
    faces.push(
      `@font-face {\n` +
        `  font-family: "${fam.family}";\n` +
        `  font-style: normal;\n` +
        `  font-weight: ${fam.weight};\n` +
        `  font-display: swap;\n` +
        `  src: url("/fonts/${dirName}/${file}") format("woff2");\n` +
        `  unicode-range: ${range};\n` +
        `}`,
    );
  }

  // 이 글꼴의 옛 버전 폴더만 치운다. 다른 글꼴의 폴더는 건드리지 않는다.
  fs.mkdirSync(OUT_FONTS, { recursive: true });
  for (const entry of fs.readdirSync(OUT_FONTS)) {
    if (entry.startsWith(`${fam.id}-`)) {
      fs.rmSync(path.join(OUT_FONTS, entry), { recursive: true, force: true });
    }
  }
  fs.mkdirSync(outDir, { recursive: true });

  let bytes = 0;
  for (const { from, file } of chunks) {
    fs.copyFileSync(from, path.join(outDir, file));
    bytes += fs.statSync(from).size;
  }

  /**
   * OFL-1.1 은 폰트 사본에 라이선스 전문을 동봉하도록 요구한다.
   * 빠뜨리면 재배포 조건 위반이다 — 못 찾으면 폰트만 복사하고 끝내지 않는다.
   */
  const licenseSrc = path.join(pkgDir, fam.license);
  if (!fs.existsSync(licenseSrc)) {
    console.error(`${fam.pkg} 의 라이선스 파일을 찾을 수 없습니다 (${fam.license}).`);
    process.exit(1);
  }
  fs.copyFileSync(licenseSrc, path.join(outDir, "LICENSE.txt"));

  fs.mkdirSync(OUT_CSS, { recursive: true });
  const css =
    `/* ${fam.pkg}@${version} — scripts/sync-fonts.mjs 가 생성한다. 손으로 고치지 말 것. */\n` +
    faces.join("\n") +
    "\n";
  fs.writeFileSync(path.join(OUT_CSS, `${fam.id}.css`), css);

  manifest[fam.role] = {
    family: fam.family,
    dir: `/fonts/${dirName}`,
    chunks: chunks.map(({ file, range }) => ({ file, ranges: parseRanges(range) })),
  };

  report.push(
    `  ${fam.family} ${fam.weight} — 조각 ${chunks.length}개 → public/fonts/${dirName}/ ` +
      `(${(bytes / 1024 / 1024).toFixed(1)} MB), app/fonts/${fam.id}.css ` +
      `(${(Buffer.byteLength(css) / 1024).toFixed(0)} KB)`,
  );
}

fs.mkdirSync(path.dirname(OUT_MANIFEST), { recursive: true });
fs.writeFileSync(OUT_MANIFEST, JSON.stringify(manifest) + "\n");

console.log(["글꼴을 동기화했습니다.", ...report, "  lib/fonts/manifest.json"].join("\n"));
