/**
 * 브랜드 마크 변형을 하나의 기하에서 생성한다 (docs/DESIGN.md §7).
 *
 * 왜 스크립트인가
 *   마크가 여러 벌 필요한 건 **바탕이 여러 개**라서다 — 어두운 사이트, 흰 카톡
 *   말풍선, 브라우저 탭. 그런데 파일을 손으로 세 벌 두면 반드시 어긋난다(§7의
 *   폐기 이력 ②가 정확히 그것이다). 그래서 path 는 아래 한 곳에만 있고
 *   나머지는 색만 갈아끼운 산출물이다.
 *
 * 쓰는 법 (마크 모양이 바뀔 때만)
 *   node scripts/make-marks.mjs
 *   그다음 파생 자산도 다시 구울 것 — 파비콘·앱아이콘·maskable·og.png
 *   산출물은 SVG 넷 + 헤더용 TSX 하나(components/brand-mark.tsx)다. 전부 생성물이라
 *   손으로 고치면 다음 생성에서 덮인다.
 *
 * 원본은 public/brand/source/ 의 SVG 다. viewBox 는 콘텐츠 bbox
 * (x 503–1466, y 314–1206) 를 정사각으로 감싸 여백을 고르게 준 값이다 —
 * 원본 viewBox 는 아트보드라 콘텐츠가 29% 밖에 안 차서 그대로 쓰면
 * 파비콘에서 마크가 쪼그라든다.
 */
import fs from "node:fs";

const VIEWBOX = "463 238 1043 1043";
const ACID = "#8FFF00";

/** 말풍선 — 가운데가 뚫린 링 + 우하단 꼬리 */
const BUBBLE =
  "M1246 1159C1225 1127 1196.5 1082 1192.5 1058.5C1192.5 1048.45 1195.23 1041 1209.5 1019C1288 898 1276 800 1240 694.5C1235.39 681 1225.5 677.134 1209 688C1190.23 700.36 1167.04 714.735 1131 740C1122 746.31 1117.5 753.5 1120 763.5C1159.5 875.931 1091.66 984.722 993.5 1036.92C889.103 1092.44 743 1075 670 947.776C596 805 657.681 686.49 753 627.997C854.896 565.468 993.5 578.5 1085 692C1091.87 700.523 1096.5 704.485 1106 699L1196.5 641.5C1205 636.5 1202.6 630 1196.5 621C1037.5 386.5 776.404 412.051 628 549C498.441 668.558 467 877 549.5 1011.5C702.279 1260.58 959 1208 1036.5 1163.41C1060.54 1149.58 1076.48 1159.2 1090.5 1163.41C1159 1184 1223.67 1221.5 1246 1200.5C1262.84 1184.66 1253.72 1170.76 1246.21 1159.32L1246 1159Z";

/** 스파크 세 획 — 늘 형광이다. 바탕이 바뀌어도 이건 안 바뀐다 */
const SPARK = [
  `<circle cx="1338" cy="717" r="52.6968" fill="${ACID}"/>`,
  `<path d="M1247.29 591.69C1247.13 618.028 1268.35 639.508 1294.69 639.667C1305.71 639.734 1315.89 636.055 1324 629.824L1454.5 502C1463 493.5 1477.5 463 1451.5 437C1430.7 416.2 1404.5 420.5 1391.5 430.5L1259.6 560C1252.01 568.388 1247.36 579.49 1247.29 591.69Z" fill="${ACID}"/>`,
  `<path d="M1196.79 531.901C1224.85 532.071 1247.73 509.466 1247.9 481.411L1247.9 359C1245.29 344 1231.43 314 1196.79 314C1162.16 314 1148.7 344 1146.3 359L1146.3 480.797C1146.13 508.852 1168.74 531.732 1196.79 531.901Z" fill="${ACID}"/>`,
].join("");

const open = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${VIEWBOX}" fill="none">`;
const flat = (fill) => `${open}<path d="${BUBBLE}" fill="${fill}"/>${SPARK}</svg>\n`;

/**
 * 사이트 헤더·푸터용 React 컴포넌트 (components/brand.tsx 가 쓴다).
 *
 * 말풍선이 currentColor 다 — 옆 워드마크의 색(text-ink, hover 땐 ink-soft)을 그대로
 * 따라간다. 파일로 둔 변형은 <img> 라 색이 박혀 있어서, 라이트 테마가 생기자
 * --on-dark 말풍선(#edebf5)이 흰 바탕에 1.18:1 로 사라졌다. 인라인이면 테마도
 * hover 도 저절로 따라오고 요청도 하나 준다. 스파크는 여기서도 형광 고정이다.
 * SPARK 는 인용부호 속성만이라 JSX 에 그대로 들어간다.
 */
const tsx = `/**
 * 생성물 — scripts/make-marks.mjs 가 만든다 (docs/DESIGN.md §7). 손으로 고치지 말 것.
 *
 * 말풍선은 currentColor 라 옆 워드마크(text-ink · hover:text-ink-soft)를 그대로 따라간다 —
 * 테마가 뒤집혀도, hover 로 옅어져도 둘이 한 덩어리다. 스파크는 늘 형광이다.
 */
export function BrandMark({ size = 26, className }: { size?: number; className?: string }) {
  return (
    <svg
      viewBox="${VIEWBOX}"
      width={size}
      height={size}
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path d="${BUBBLE}" fill="currentColor" />
      ${SPARK}
    </svg>
  );
}
`;

/**
 * 탭 아이콘은 바탕을 고를 수 없다 — 브라우저 크롬이 밝을 수도 어두울 수도 있다.
 * SVG 안의 미디어쿼리는 크롬·파이어폭스가 파비콘에도 적용한다. 지원하지 않는
 * 렌더러(구형 사파리, librsvg)를 위한 기본값은 --iris 다: 흰 바탕 6.59:1,
 * 어두운 바탕 2.86:1 로 양쪽에서 최소한 형태가 남는 유일한 색이다.
 */
const adaptive = `${open}<style>
    .b{fill:#6332EB}
    @media (prefers-color-scheme:light){.b{fill:#121019}}
    @media (prefers-color-scheme:dark){.b{fill:#edebf5}}
  </style><path class="b" d="${BUBBLE}"/>${SPARK}</svg>\n`;

const out = {
  /**
   * 기본. 앱아이콘(app/manifest.ts)·파비콘 .ico 가 쓴다.
   *
   * 흰 바탕 6.59:1 / 어두운 바탕 2.86:1 로 **양쪽에서 다 서는 유일한 변형**이라
   * 바탕을 고를 수 없는 자리(파비콘 .ico, 앱아이콘, 남의 화면에 얹히는 곳)의
   * 기본이다. 워드마크와 나란히 서는 자리는 워드마크 색을 쓴다 (아래).
   */
  "public/brand/mark.svg": flat("#6332EB"),
  /**
   * 어두운 바탕 — 공유 카드(scripts/make-share-cards.tsx)가 쓴다. 카드는 테마를 안 타서 늘 다크다.
   *
   * 값이 --ink(#edebf5) 인 게 핵심이다. 이 마크는 늘 "규로롱" 워드마크 **옆에**
   * 서는데 그 글자가 --ink 라, 마크가 다른 색이면 둘이 한 덩어리로 안 읽히고
   * 로고 옆에 아이콘을 하나 더 붙여둔 것처럼 보인다. 형광 스파크가 브랜드
   * 색을 맡으므로 말풍선까지 보라일 필요가 없다.
   * 헤더는 예전에 이 파일을 썼는데 지금은 아래 TSX 다 — 라이트 테마에서 색이 박힌
   * 파일은 못 따라간다.
   */
  "public/brand/mark-on-dark.svg": flat("#edebf5"),
  // 사이트 헤더·푸터 — 워드마크 옆이라 currentColor (위 tsx 주석)
  "components/brand-mark.tsx": tsx,
  // 흰 종이·인쇄·밝은 UI
  "public/brand/mark-on-light.svg": flat("#121019"),
  // 브라우저 탭 — 바탕을 모르므로 스스로 맞춘다
  "app/icon.svg": adaptive,
};
for (const [p, s] of Object.entries(out)) {
  fs.writeFileSync(p, s);
  console.log(`✓ ${p}  ${(s.length / 1024).toFixed(1)}KB`);
}
