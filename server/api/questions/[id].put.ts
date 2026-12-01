import { updateQuestionBySlug } from '../../utils/questions'

export default defineEventHandler(async (event) => {
  await requireAdmin(event)

  const id = getRouterParam(event, 'id')
  if (!id) {
    throw createError({ statusCode: 400, statusMessage: 'Missing question id' })
  }

  const body = await readBody<{
    title?: string
    hint?: string | null
    answer?: string
    keyPoints?: string[]
    followUps?: { question: string, answer: string }[]
  }>(event)

  if (!body || typeof body !== 'object') {
    throw createError({ statusCode: 400, statusMessage: 'Invalid payload' })
  }

  const hasTitle = typeof body.title === 'string'
  const hasAnswer = typeof body.answer === 'string'
  const hasHint = typeof body.hint === 'string' || body.hint === null

  const keyPoints = Array.isArray(body.keyPoints)
    ? body.keyPoints.filter(p => typeof p === 'string').map(p => p.trim()).filter(Boolean)
    : undefined
  const followUps = Array.isArray(body.followUps)
    ? body.followUps
        .filter(f => f && typeof f.question === 'string' && typeof f.answer === 'string')
        .map(f => ({ question: f.question.trim(), answer: f.answer.trim() }))
        .filter(f => f.question && f.answer)
    : undefined

  if (!hasTitle && !hasAnswer && !hasHint && !keyPoints && !followUps) {
    throw createError({
      statusCode: 400,
      statusMessage: 'At least one field (title, hint, answer, keyPoints, followUps) is required'
    })
  }

  const title = hasTitle ? body.title!.trim() : undefined
  const answer = hasAnswer ? body.answer!.trim() : undefined
  let hint: string | null | undefined
  if (hasHint) {
    if (body.hint === null) hint = null
    else if (typeof body.hint === 'string') hint = body.hint.trim()
  }

  if (title !== undefined && !title) {
    throw createError({ statusCode: 400, statusMessage: 'Title cannot be empty' })
  }

  if (answer !== undefined && !answer) {
    throw createError({ statusCode: 400, statusMessage: 'Answer cannot be empty' })
  }

  const updated = await updateQuestionBySlug(id, { title, hint, answer, keyPoints, followUps })
  if (!updated) {
    throw createError({ statusCode: 404, statusMessage: 'Question not found' })
  }

  return updated
})
