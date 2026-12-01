import { dailyQuestion, isCurrentDate, isValidDate, recordDailyAnswer } from '../../utils/daily'

/** Anonymous on purpose: the distribution of answers is shown to everyone. */
export default defineEventHandler(async (event) => {
  const body = await readBody<{ date?: string, choice?: number }>(event)
  const date = body?.date
  if (!isValidDate(date) || !isCurrentDate(date)) {
    throw createError({ statusCode: 400, statusMessage: 'date must be today (YYYY-MM-DD)' })
  }

  const question = dailyQuestion(date)
  const choices = question.choices?.length ?? 0
  const choice = body?.choice
  if (typeof choice !== 'number' || !Number.isInteger(choice) || choice < 0 || choice >= choices) {
    throw createError({ statusCode: 400, statusMessage: 'Invalid choice' })
  }

  const counts = await recordDailyAnswer(date, question.id, choice, choices)
  return { counts }
})
