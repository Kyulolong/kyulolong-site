/**
 * 질문 묶음 — 손으로 고른 읽는 길.
 *
 * 글은 시리즈(조직과 사람 · 일과 성장 · AX · 창업)로 갈라져 있지만, 일하다 막히는 장면은
 * 시리즈를 가로지른다. 묶음은 그 장면 하나에 글 서넛을 **읽는 순서대로** 세운 것이다.
 *
 * 이 파일 하나가 전부다. 글의 frontmatter 에는 칸을 더하지 않는다 — 글은 title · series ·
 * publishedAt 셋이면 선다 (lib/content/types.ts). 묶음을 고치는 일도 이 파일 하나로 끝난다.
 *
 * 쓰는 법
 *   - `id` 는 주소가 된다 (/thoughts/paths/<id>). 한 번 나간 뒤에는 바꾸지 않는다.
 *   - `name` 은 **장면**으로 적는다. 이론 이름이나 시리즈 이름으로 적지 않는다 (브랜드 §10).
 *     읽는 사람을 부르지도 않는다 (그랜드 퀘스트 §5) — `npm run lint:copy` 가 이 파일도 본다.
 *   - `summary` 는 그 묶음의 글들이 실제로 다루는 것만 적는다.
 *   - `slugs` 는 읽는 순서다. 3~5편. 한 글은 묶음 둘까지만 든다.
 *   - 배열의 순서가 화면의 순서이고, 한 글이 묶음 둘에 들 때는 **위에 있는 묶음이 먼저**다
 *     (글 끝의 「이어지는 글」이 그 묶음의 다음 글을 가리킨다).
 *
 * 어기면 빌드가 선다 (lib/content/validate.ts).
 */

export interface ReadingPathDef {
  id: string;
  name: string;
  summary: string;
  slugs: readonly string[];
}

export const READING_PATHS: readonly ReadingPathDef[] = [
  {
    id: "heavier-days-with-ai",
    name: "AI가 일을 덜어줬는데 하루는 더 무거울 때",
    summary:
      "무엇을 AI에게 맡기고 무엇을 사람이 할지, 남은 검토가 왜 어려운지, 그 하루가 왜 지치는지를 차례로 봅니다.",
    slugs: [
      "ax-not-to-use-ai",
      "reviewing-is-harder-than-making",
      "why-people-tire-as-ai-works",
      "rest-need-not-be-repaid",
    ],
  },
  {
    id: "next-work-without-leaving",
    name: "회사를 옮기지 않고 다음 일을 준비할 때",
    summary:
      "지금 맡은 일에서 한 걸음 더 묻는 연습부터, 경력을 짧은 주기로 다시 보는 법, 떠날 준비와 다음 일을 준비하는 것의 차이까지 이어집니다.",
    slugs: [
      "next-step-after-working-faster",
      "redesign-your-career-without-changing-jobs",
      "hired-sharp-used-wide",
      "preparing-next-work-is-not-preparing-to-quit",
    ],
  },
  {
    id: "making-my-own-work",
    name: "언젠가 내 일을 만들고 싶을 때",
    summary:
      "첫 실무 경험을 스스로 만드는 일에서 시작해, 같이 할 사람과 고객, 맡긴 일이 돌아오는 이유, 대표에게 묶인 회사까지 따라갑니다.",
    slugs: [
      "build-the-first-rung-yourself",
      "hard-part-is-not-building",
      "why-delegated-work-comes-back",
      "being-indispensable-can-keep-you-in-place",
    ],
  },
  {
    id: "goals-when-execution-is-fast",
    name: "실행은 빨라졌는데 무엇을 할지가 흐릴 때",
    summary:
      "목표를 정하는 일이 왜 비싸졌는지, 팀이 함께 목표를 만드는 대화, 다시 보는 주기, 못 닿은 목표를 읽는 법을 다룹니다.",
    slugs: [
      "setting-the-goal-is-what-remains",
      "goals-through-four-conversations",
      "check-goals-more-often-as-execution-gets-faster",
      "missed-goals-still-arrive-somewhere",
    ],
  },
  {
    id: "figure-it-out-yourself",
    name: "“알아서 해봐”라는 말 앞에서 멈출 때",
    summary:
      "시킨 일을 잘하던 사람이 멈추는 이유, 주도성을 만드는 회사의 조건, AI가 있어도 시작이 어려운 까닭을 봅니다.",
    slugs: [
      "never-posed-a-question",
      "there-is-no-theory-y-person",
      "ai-makes-starting-easier",
      "confidence-to-keep-going-with-ai",
    ],
  },
  {
    id: "when-people-go-quiet",
    name: "나서던 사람이 조용해졌을 때",
    summary:
      "아무도 떠나지 않는데 팀이 멈추는 신호, 연봉으로 풀리지 않는 불만, 일하는 이유가 옮겨 가는 조건을 살핍니다.",
    slugs: [
      "no-one-quits-but-the-team-stops",
      "why-a-raise-does-not-make-work-better",
      "motivation-is-not-born-it-moves",
      "goals-through-four-conversations",
    ],
  },
  {
    id: "years-without-growth",
    name: "연차는 쌓이는데 실력이 느는지 모르겠을 때",
    summary:
      "시간이 전문성이 되지 않는 일, 초안을 쓰며 배우던 자리, 어려운 일도 대체되는 때에 전문성의 값을 올리는 방법을 다룹니다.",
    slugs: [
      "work-that-ten-years-does-not-improve",
      "first-drafts-were-where-we-learned",
      "difficult-work-can-be-automated",
      "sharing-raises-the-value-of-expertise",
    ],
  },
  {
    id: "when-everyone-looks-perfect",
    name: "누구나 완벽한 결과물을 낼 수 있게 됐을 때",
    summary:
      "이력서도 결과물도 비슷하게 좋아질 때 무엇이 남는지, 찾고 평가하고 시험을 내는 쪽은 무엇을 봐야 하는지 묻습니다.",
    slugs: [
      "what-remains-when-resumes-are-perfect",
      "why-ai-work-looks-alike",
      "who-gets-discovered-when-everyone-is-a-brand",
      "working-with-ai-tested-without-it",
    ],
  },
  {
    id: "ax-without-change",
    name: "AI를 들였는데 일하는 방식은 그대로일 때",
    summary:
      "도구가 아니라 규칙이 바뀌었는지 보는 기준, 자동화 앞에 서야 할 순서, 빼는 일이 어려운 이유, 남은 판단을 누가 맡는지를 봅니다.",
    slugs: [
      "what-ax-transforms",
      "what-not-to-automate",
      "work-nobody-can-explain-gets-automated-first",
      "adding-is-easy-removing-is-hard",
      "what-managers-actually-did",
    ],
  },
  {
    id: "between-departments",
    name: "부서 안에서는 되는데 부서 사이에서 막힐 때",
    summary:
      "협업의 경계를 그은 평가 제도, 고칠 수 없는 조언, 정보를 옮기는 일과 판단하는 일, 아는 것을 나누는 일을 따라갑니다.",
    slugs: [
      "korea-is-not-bad-at-collaboration",
      "when-experience-becomes-authority",
      "what-managers-actually-did",
      "sharing-raises-the-value-of-expertise",
    ],
  },
];
