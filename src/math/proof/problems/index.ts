// @ts-nocheck
/* 証明トレーニング（Tomo0916/proof）からそのまま移したもの。直すときは元のアプリと合わせる */
/**
 * 問題データの目録（レジストリ）
 * 新しい単元ファイルを追加した際は、ここに import して配列に加えるだけで自動反映されます。
 *
 * ── 問題データの書き方 ──
 * id          問題ごとに重ならない名前（学習記録に使うので、あとから変えない）
 * level       "★☆☆" 〜 "★★★"（同じ区分の中でのむずかしさ）
 * tier        区分。書かなければ "basic"（定期テストで出るレベル）
 *             定期テストより難しいもの（角の和・差、長さの引き算、外角などもう一段の推論が要るもの）は "advanced"（発展）
 * figure      図のデータ。書き方は js/figure.js の先頭を参照
 *             → 図・入力ボタンの文字・一直線上の点は、ここから自動で作られます
 * triangles   合同を示す2つの三角形（対応する頂点の順に）
 *             →「△○○ と △○○ において」「△○○ ≡ △○○」のカードは自動で作られます
 * proof.blocks     「理由」と、その理由からわかる「等式」の組
 *                  ・等式に ①②③ は書かない（解答らんに入れたときに自動でつく）
 *                  ・ステップ1の正解も、ここに書いた等式から自動で作られる
 *                  ・直角は "$\\angle AHB = \\angle AHC = 90^\\circ$" のように書いてよい
 *                  ・理由の文は、同じ問題の中で重ならないようにする
 * proof.condition  合同条件。「①, ②, ③より、」は書かない（自動でつく）
 * extraTrue   正しいけれどこの証明には使わない等式（ステップ1で「△」として扱う）
 * dummies     使わないカード。type は "reason" / "equation" / "condition"
 *             見た目で正解と区別できないように、正解のカードと同じ書き方にそろえる
 *
 * ・平行の記号は $\\parallel$ と書く（画面では教科書と同じ「//」で表示される）
 * ・等式は「左に1つ目の三角形の辺・角、右に2つ目の三角形の辺・角」の順に書く
 *   （ステップ1では、この順番で書いたものだけを正解にする）
 * ・問題文では「右の図」ではなく「図で」と書く（スマホでは図が下に出るため）
 * ・仮定で等しいとされた辺・角には、図に印を付ける
 *
 * ── 分野 ──
 * 単元は、教科書の順に2つの分野に分ける（UNIT_PART）。新しい単元を足したら、ここにも書く。
 *   basic   三角形の合同（基本）   … 三角形の3つの合同条件だけを使う
 *   figures いろいろな図形の合同   … 二等辺三角形・正三角形・直角三角形・平行四辺形などの性質や、直角三角形の合同条件を使う
 */
import { prepareProblem } from "../figure";
import { unit1Problems } from "./unit1_parallel";
import { unit2Problems } from "./unit2_common";
import { unit3Problems } from "./unit3_isosceles";
import { unit4Problems } from "./unit4_right";
import { unit5Problems } from "./unit5_parallelogram";
import { unit6Problems } from "./unit6_special";

export const PARTS = [
  { key: "basic", label: "三角形の合同（基本）", desc: "三角形の3つの合同条件を使う証明" },
  { key: "figures", label: "いろいろな図形の合同", desc: "二等辺三角形・正三角形・直角三角形・平行四辺形などの性質を使う証明" }
];
const UNIT_PART = {
  parallel: "basic",
  common: "basic",
  isosceles: "figures",
  right: "figures",
  parallelogram: "figures",
  special: "figures"
};
const partOf = unit => PARTS.find(pt => pt.key === (UNIT_PART[unit] || "figures"));

/**
 * ステップ1で「仮定」と「隠れた条件」に分けるための、理由の分類
 *   given  仮定      … 問題文に書いてあること（中点・二等分線・正三角形など、言葉の意味からすぐわかることも含む）
 *   hidden 隠れた条件 … 問題文には書いていないが、図や図形の性質からわかること
 * 分類を変えたいときは、問題データの proof.blocks に kind: "given" / "hidden" と書くと、そちらが優先される。
 */
const HIDDEN_REASON = /対頂角|錯角|同位角|共通な|底角|向かい合う|対角線|正三角形の角|45\^\\circ|\+ \\angle|90\^\\circ - |180|[A-Z]+ - [A-Z]+/;
export const reasonKind = reason => (HIDDEN_REASON.test(reason) ? "hidden" : "given");

export const allProblems = [
  ...unit1Problems,
  ...unit2Problems,
  ...unit3Problems,
  ...unit4Problems,
  ...unit5Problems,
  ...unit6Problems
]
  // 単元の中は「定期テスト → 発展」、その中はやさしい順（★の数が同じなら書いた順）
  .map((p, i) => ({
    p, i,
    unit: p.unit,
    adv: p.tier === "advanced" ? 1 : 0,
    stars: (p.level.match(/★/g) || []).length
  }))
  .sort((a, b) => (a.unit === b.unit ? a.adv - b.adv || a.stars - b.stars || a.i - b.i : a.i - b.i))
  .map(x => prepareProblem({
    ...x.p,
    tier: x.p.tier || "basic",
    part: partOf(x.p.unit).key,
    partLabel: partOf(x.p.unit).label,
    proof: { ...x.p.proof, blocks: x.p.proof.blocks.map(b => ({ ...b, kind: b.kind || reasonKind(b.reason) })) }
  }));
