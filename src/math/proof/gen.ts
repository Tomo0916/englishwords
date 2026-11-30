// @ts-nocheck
/* 証明トレーニングの入門編（Tomo0916/proof の js/intro.js）から、問題を作る部分だけを移したもの */
import { allProblems, PARTS } from "./problems/index";
import { drawFigure } from "./figure";
import { texToPlain } from "./notation";
import { CIRCLED, shortCondition } from "./proof-text";
const BASIC = allProblems.filter(p => p.tier !== "advanced");

// コース（分野）：basic 三角形の合同（基本）／figures いろいろな図形の合同
const COURSES = PARTS;
const current = { course: "basic" };
const coursePool = () => BASIC.filter(p => p.part === current.course);
const courseOf = key => COURSES.find(c => c.key === key);

// ============================================================
// 小さな道具
// ============================================================
const rand = n => Math.floor(Math.random() * n);
const pick = arr => arr[rand(arr.length)];
function shuffle(array) {
  const a = [...array];
  for (let i = a.length - 1; i > 0; i--) {
    const j = rand(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]);
}
function renderMath(el) {
  if (!window.renderMathInElement) return;
  window.renderMathInElement(el, {
    delimiters: [{ left: "$", right: "$", display: false }],
    throwOnError: false,
    macros: { "\\parallel": "\\mathbin{/\\!/}" }
  });
}
const tri = t => `$\\triangle ${t}$`;
const congruent = (a, b) => `$\\triangle ${a} \\equiv \\triangle ${b}$`;
// 3文字の並べかえ（正しいもの以外）
function wrongOrders(t) {
  const perms = [];
  const s = [...t];
  [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]].forEach(([a, b, c]) => perms.push(s[a] + s[b] + s[c]));
  return perms.filter(x => x !== t);
}

// ============================================================
// 理由の種類（理由あてで使う）
// ============================================================
const CATS = [
  { key: "katei", re: /^仮定より/, label: "仮定（問題文に書いてある）" },
  { key: "taichokaku", re: /対頂角/, label: "対頂角は等しい" },
  { key: "sakkaku", re: /錯角/, label: "平行線の錯角は等しい" },
  { key: "doui", re: /同位角/, label: "平行線の同位角は等しい" },
  { key: "kyotsuhen", re: /共通な辺/, label: "共通な辺" },
  { key: "kyotsukaku", re: /共通な角/, label: "共通な角" },
  { key: "chuten", re: /中点だから/, label: "中点" },
  { key: "nitoubun", re: /二等分線/, label: "角の二等分線" },
  { key: "teikaku", re: /^二等辺三角形の底角/, label: "二等辺三角形の底角は等しい" },
  { key: "seisankaku", re: /正三角形/, label: "正三角形の性質" },
  { key: "heikou", re: /平行四辺形の(向かい合う|対角線)/, label: "平行四辺形の性質" },
  { key: "chouhou", re: /長方形/, label: "長方形の性質" },
  { key: "hishi", re: /ひし形/, label: "ひし形の性質" },
  { key: "seihou", re: /正方形|45/, label: "正方形の性質" }
];
// まちがえやすい組（選択肢に入れる）
const CONFUSE = [
  ["taichokaku", "sakkaku", "doui"],
  ["katei", "kyotsuhen", "kyotsukaku", "chuten", "nitoubun"],
  ["teikaku", "seisankaku", "nitoubun", "katei"],
  ["heikou", "chouhou", "hishi", "seihou", "sakkaku"]
];
const catOf = text => CATS.find(c => c.re.test(text)) || null;

// 問題文に書いてある図形の性質（中点・正三角形など）は「仮定」とも言えるので、そのときは「仮定」を選択肢に入れない
const GIVEN_FIGURE = ["chuten", "nitoubun", "teikaku", "seisankaku", "heikou", "chouhou", "hishi", "seihou"];

// 基本のコースでは、図形の性質（平行四辺形など）は選択肢に出さない
const BASIC_CATS = ["katei", "taichokaku", "sakkaku", "doui", "kyotsuhen", "kyotsukaku", "chuten", "nitoubun"];

function distractorCats(correctKey, n, reason = "") {
  const inCourse = k => current.course !== "basic" || BASIC_CATS.includes(k);
  // 理由の文が2つの種類にあてはまるとき（例：平行四辺形の辺の中点）は、もう一方も正しいと言えるので出さない
  const alsoTrue = CATS.filter(c => c.re.test(reason)).map(c => c.key);
  const ok = k => k !== correctKey && inCourse(k) && !alsoTrue.includes(k) && !(GIVEN_FIGURE.includes(correctKey) && k === "katei");
  const near = shuffle([...new Set(CONFUSE.filter(g => g.includes(correctKey)).flat())].filter(ok));
  const far = shuffle(CATS.map(c => c.key).filter(k => ok(k) && !near.includes(k)));
  return [...near.slice(0, 2), ...far].slice(0, n).map(k => CATS.find(c => c.key === k));
}

// ============================================================
// 図（等しい辺や角に印をつけて描く）
// ============================================================
function eqParts(tex) {
  const [l, r] = texToPlain(tex).split("=");
  return { l, r, isAngle: l.startsWith("∠"), right: /= ?90\^\\circ\$$/.test(tex) };
}

/**
 * 問題の図に、指定した等式の印をつけて描く
 * keepMarks: もとの図の印も残すか / highlight: 辺を色で目立たせるか
 */
function figureWith(p, equations, { keepMarks = false, highlight = false, parallels = true } = {}) {
  const f = p.figure;
  const sides = keepMarks ? [...(f.sides || [])] : [];
  const angles = keepMarks ? [...(f.angles || [])] : [];
  const rights = [...(f.rights || [])];
  const highlights = [];
  equations.forEach((tex, i) => {
    const e = eqParts(tex);
    const n = i + 1;
    if (e.right) {
      rights.push(e.l.slice(1), e.r.slice(1));
    } else if (e.isAngle) {
      angles.push({ angs: [e.l.slice(1), e.r.slice(1)], n: keepMarks ? 1 : n, r: 18 });
    } else {
      sides.push({ segs: [e.l, e.r], n: keepMarks ? 1 : n });
      if (highlight) highlights.push(e.l, e.r);
    }
  });
  return drawFigure({ ...f, sides, angles, rights: [...new Set(rights)], highlights, parallels: parallels ? f.parallels || [] : [] });
}

// 2つの三角形を並べた図（合同条件えらびの例）
const PAIR = { A: [25, 115], B: [95, 115], C: [45, 35], D: [145, 115], E: [215, 115], F: [165, 35] };
const PAIR_RIGHT = { A: [25, 30], B: [95, 115], C: [25, 115], D: [145, 30], E: [215, 115], F: [145, 115] };
const PAIR_SMALL = { A: [25, 115], B: [95, 115], C: [45, 35], D: [150, 115], E: [199, 115], F: [164, 59] };
const pairFig = (pts, marks) => drawFigure({ width: 238, height: 130, pts, segs: ["AB", "BC", "CA", "DE", "EF", "FD"], ...marks });

// ============================================================
// 練習1：理由あて
// ============================================================
const REASON_POOL = BASIC.flatMap(p => p.proof.blocks
  .map(b => ({ p, b, cat: catOf(b.reason) }))
  .filter(x => x.cat)
  .flatMap(x => x.b.equations
    .map(eq => ({ ...x, eq, key: `${x.p.id}:${eq}` }))));

function makeReasonQuestion() {
  const it = pick(REASON_POOL.filter(x => x.p.part === current.course));
  const choices = shuffle([it.cat, ...distractorCats(it.cat.key, 3, it.b.reason)]);
  // 定期テストの問題のステップ1では、「仮定」と「隠れた条件」のどちらに書くか
  const where = it.b.kind === "hidden"
    ? "問題文には書いていないけれど、図や図形の性質からわかる「隠れた条件」です。"
    : it.cat.key === "katei" ? "" : "問題文に書いてあることからわかるので、「仮定」のなかまです。";
  return {
    key: it.key,
    kind: "choice",
    figure: figureWith(it.p, [it.eq], { highlight: true }),
    statement: it.p.statement,
    prompt: `図で印をつけた ${it.eq} が成り立つ理由は？`,
    choices: choices.map(c => ({ label: c.label, correct: c.key === it.cat.key })),
    explain: `正解は「${it.cat.label}」です。証明では「${it.b.reason}」と書きます。${where}`
  };
}

// ============================================================
// 練習2：合同条件えらび
// ============================================================
const NOT_CONGRUENT = "これだけでは合同とは言えない";
const CONDITION_LABELS = [
  "3組の辺", "2組の辺とその間の角", "1組の辺とその両端の角",
  "直角三角形の斜辺と1つの鋭角", "直角三角形の斜辺と他の1辺", NOT_CONGRUENT
];
// 基本のコースでは、直角三角形の合同条件は出さない
const conditionLabels = () => (current.course === "basic"
  ? ["3組の辺", "2組の辺とその間の角", "1組の辺とその両端の角", NOT_CONGRUENT]
  : CONDITION_LABELS);

const CONDITION_HINT = {
  "3組の辺": "辺が3組とも等しいので、「3組の辺」です。",
  "2組の辺とその間の角": "等しい角が、等しい2組の辺にはさまれているので、「2組の辺とその間の角」です。",
  "1組の辺とその両端の角": "等しい2組の角が、等しい辺の両はしにあるので、「1組の辺とその両端の角」です。",
  "直角三角形の斜辺と1つの鋭角": "直角三角形で、斜辺（直角の向かいの辺）と直角でない角が等しいので、「斜辺と1つの鋭角」です。",
  "直角三角形の斜辺と他の1辺": "直角三角形で、斜辺（直角の向かいの辺）ともう1つの辺が等しいので、「斜辺と他の1辺」です。"
};

// 問題データにはない、自分で考えるための例
const CONDITION_EXAMPLES = [
  {
    key: "ex-ssa",
    course: "basic",
    figure: pairFig(PAIR, { sides: [{ segs: ["AB", "DE"], n: 1 }, { segs: ["BC", "EF"], n: 2 }], angles: [{ angs: ["CAB", "FDE"], n: 1 }] }),
    equations: ["$AB = DE$", "$BC = EF$", "$\\angle A = \\angle D$"],
    answer: NOT_CONGRUENT,
    explain: "2組の辺は等しいですが、等しい角（$\\angle A$, $\\angle D$）は2つの辺の「間」にありません。これでは合同とは言えません。"
  },
  {
    key: "ex-aaa",
    course: "basic",
    figure: pairFig(PAIR_SMALL, { angles: [{ angs: ["CAB", "FDE"], n: 1 }, { angs: ["ABC", "DEF"], n: 2 }, { angs: ["BCA", "EFD"], n: 3 }] }),
    equations: ["$\\angle A = \\angle D$", "$\\angle B = \\angle E$", "$\\angle C = \\angle F$"],
    answer: NOT_CONGRUENT,
    explain: "角が3つとも等しくても、大きさがちがう三角形があります（図）。辺が1つも等しくないので、合同とは言えません。"
  },
  {
    key: "ex-legs",
    course: "figures",
    figure: pairFig(PAIR_RIGHT, { rights: ["ACB", "DFE"], sides: [{ segs: ["AC", "DF"], n: 1 }, { segs: ["CB", "FE"], n: 2 }] }),
    equations: ["$\\angle C = \\angle F = 90^\\circ$", "$AC = DF$", "$BC = EF$"],
    answer: "2組の辺とその間の角",
    explain: "直角三角形ですが、斜辺は等しいとわかっていません。直角（$\\angle C$, $\\angle F$）が、等しい2組の辺の「間の角」になっているので、「2組の辺とその間の角」です。"
  }
];

function makeConditionQuestion() {
  const useExample = Math.random() < 0.3;
  if (useExample) {
    const ex = pick(CONDITION_EXAMPLES.filter(x => x.course === current.course));
    return {
      key: ex.key,
      kind: "choice",
      figure: ex.figure,
      prompt: `わかっていることは ${ex.equations.join("、")} です。合同条件はどれ？`,
      choices: conditionLabels().map(l => ({ label: l, correct: l === ex.answer })),
      explain: ex.explain
    };
  }
  const p = pick(coursePool());
  const eqs = p.proof.blocks.flatMap(b => b.equations);
  const answer = shortCondition(p);
  const [t1, t2] = p.triangles;
  return {
    key: p.id,
    kind: "choice",
    figure: figureWith(p, eqs, { parallels: false }),
    prompt: `${tri(t1)} と ${tri(t2)} で、わかっていることは ${eqs.join("、")} です。合同条件はどれ？`,
    choices: conditionLabels().map(l => ({ label: l, correct: l === answer })),
    explain: CONDITION_HINT[answer] || ""
  };
}

// ============================================================
// 練習3：対応する頂点さがし
// ============================================================
function makeCorrespondQuestion() {
  const p = pick(coursePool());
  const [t1, t2] = p.triangles;
  const eqs = p.proof.blocks.flatMap(b => b.equations);
  const others = [...t2].sort().join(", ");
  const pairs = [...t1].map((v, i) => `${v} と ${t2[i]}`).join("、");
  const figure = figureWith(p, eqs);
  if (Math.random() < 0.6) {
    const i = rand(3);
    return {
      key: `${p.id}:${i}`,
      kind: "choice",
      figure,
      prompt: `${tri(t1)} と、点 ${others} でできる三角形は合同です。図の同じ印を見て、点 $${t1[i]}$ に対応する点を選ぼう。`,
      choices: shuffle([...t2]).map(v => ({ label: `点 $${v}$`, correct: v === t2[i] })),
      explain: `対応する点は、${pairs} です。同じ印のついた辺や角を、順にたどって見つけます。`
    };
  }
  const wrong = shuffle(wrongOrders(t2)).slice(0, 2);
  return {
    key: `${p.id}:write`,
    kind: "choice",
    figure,
    prompt: `${tri(t1)} と、点 ${others} でできる三角形は合同です。合同を表す正しい書き方は？`,
    choices: shuffle([t2, ...wrong]).map(t => ({ label: congruent(t1, t), correct: t === t2 })),
    explain: `対応する点は、${pairs} です。対応する順に書くので、${congruent(t1, t2)} です。`
  };
}

export { COURSES, current, makeReasonQuestion, makeConditionQuestion, makeCorrespondQuestion };
