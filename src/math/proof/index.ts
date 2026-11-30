/** 証明の問題（バトル用）：合同条件えらび・理由あて・対応する頂点さがし */
import { current, makeConditionQuestion, makeCorrespondQuestion, makeReasonQuestion } from './gen'

export type ProofKind = 'pcond' | 'preason' | 'pcorr'
export interface ProofQ {
  key: string
  /** 図（SVG の文字列。問題データから作るもの） */
  figure: string
  statement?: string
  /** 問題文（$…$ の中は数式） */
  prompt: string
  choices: { label: string; correct: boolean }[]
  explain: string
}

const MAKE: Record<ProofKind, () => ProofQ> = {
  pcond: makeConditionQuestion,
  preason: makeReasonQuestion,
  pcorr: makeCorrespondQuestion,
}

/** course：basic＝三角形の合同（基本）、figures＝いろいろな図形。指定しなければまぜる */
export function makeProof(kind: ProofKind, course?: 'basic' | 'figures'): ProofQ {
  current.course = course ?? (Math.random() < 0.6 ? 'basic' : 'figures')
  return MAKE[kind]()
}
