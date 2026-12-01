import type { Question } from '~/types'
import { getDb } from './db'
import { listBundledOutputQuestions } from './questions'

/** Daily #1 is 2026-01-01; the number is shown in share text. */
const EPOCH = Date.UTC(2026, 0, 1)

export interface DailyStatsDocument {
  date: string
  questionId: string
  counts: number[]
  updatedAt: Date
}

export function isValidDate(date: unknown): date is string {
  return typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date) && !Number.isNaN(Date.parse(date))
}

/** Clients send their local date; accept anything within a day of the server's UTC date. */
export function isCurrentDate(date: string): boolean {
  const diffDays = Math.abs(Date.parse(`${date}T00:00:00Z`) - Date.parse(new Date().toISOString().slice(0, 10))) / 86400000
  return diffDays <= 1
}

export function dailyNumber(date: string): number {
  return Math.floor((Date.parse(`${date}T00:00:00Z`) - EPOCH) / 86400000) + 1
}

/** Deterministic pick so everyone gets the same question on the same date. */
export function dailyQuestion(date: string): Question {
  const pool = listBundledOutputQuestions()
  const index = ((dailyNumber(date) % pool.length) + pool.length) % pool.length
  return pool[index]!
}

export async function getDailyCounts(date: string, choices: number): Promise<number[]> {
  const database = await getDb()
  const doc = await database.collection<DailyStatsDocument>('daily_stats').findOne({ date })
  return Array.from({ length: choices }, (_, i) => doc?.counts?.[i] ?? 0)
}

export async function recordDailyAnswer(date: string, questionId: string, choice: number, choices: number) {
  const database = await getDb()
  const collection = database.collection<DailyStatsDocument>('daily_stats')
  try {
    await collection.updateOne(
      { date },
      { $setOnInsert: { date, questionId, counts: Array.from({ length: choices }, () => 0) } },
      { upsert: true }
    )
  } catch (error) {
    // Two first answers at once: the other request created the document.
    if ((error as { code?: number }).code !== 11000) throw error
  }
  await collection.updateOne(
    { date },
    { $inc: { [`counts.${choice}`]: 1 }, $set: { updatedAt: new Date() } }
  )
  return getDailyCounts(date, choices)
}
