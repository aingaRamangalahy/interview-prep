import { dailyNumber, dailyQuestion, getDailyCounts, isCurrentDate, isValidDate } from '../../utils/daily'

export default defineEventHandler(async (event) => {
  const { date } = getQuery(event)
  if (!isValidDate(date) || !isCurrentDate(date)) {
    throw createError({ statusCode: 400, statusMessage: 'date must be today (YYYY-MM-DD)' })
  }

  const question = dailyQuestion(date)
  let counts: number[] = []
  try {
    counts = await getDailyCounts(date, question.choices?.length ?? 0)
  } catch {
    // Stats are a bonus — the question still works without the database.
  }

  return { date, number: dailyNumber(date), questionId: question.id, counts }
})
