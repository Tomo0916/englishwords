/** 一問一答の単元（理科・国語・社会の歴史や世界地理など）。中身は subjects/*.ts で足していく */
import { shuffle } from '../quiz'

export type UnitSubject = 'science' | 'japanese' | 'social'
export interface QA {
  q: string
  a: string
  wrong: string[]
  note?: string
}
export interface Unit {
  id: string
  subject: UnitSubject
  /** 分野（例：理科の「生物」、社会の「歴史」） */
  field: string
  label: string
  grade: string
  items: QA[]
}

export const UNITS: Unit[] = []
export function registerUnits(us: Unit[]) {
  for (const u of us) if (!UNITS.some((x) => x.id === u.id)) UNITS.push(u)
}

export interface UnitQ {
  key: string
  unit: string
  prompt: string
  choices: string[]
  answer: string
  note?: string
}
/** 単元から1問（choices は4つ） */
export function makeUnitQ(unitIds: string[]): UnitQ {
  const us = UNITS.filter((u) => unitIds.includes(u.id))
  const u = us[Math.floor(Math.random() * us.length)] ?? UNITS[0]
  const it = u.items[Math.floor(Math.random() * u.items.length)]
  return { key: `${u.id}:${it.q}`, unit: u.id, prompt: it.q, choices: shuffle([it.a, ...it.wrong.slice(0, 3)]), answer: it.a, note: it.note }
}
