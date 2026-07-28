import { getQuestionBySlug } from '../../utils/questions'
import { renderQuestionShareImage } from '../../utils/question-image'

export default defineEventHandler(async (event) => {
  await requireAdmin(event)

  const query = getQuery(event)
  const id = typeof query.id === 'string' ? query.id : ''
  if (!id) {
    throw createError({ statusCode: 400, statusMessage: 'Missing question id' })
  }

  const question = await getQuestionBySlug(id)
  if (!question) {
    throw createError({ statusCode: 404, statusMessage: 'Question not found' })
  }

  const png = await renderQuestionShareImage({
    title: question.title,
    subcategory: question.subcategory,
    difficulty: question.difficulty
  })

  const filename = `${question.id.replace(/[/\\?%*:|"<>]/g, '-')}.png`

  setHeader(event, 'Content-Type', 'image/png')
  setHeader(event, 'Content-Disposition', `attachment; filename="${filename}"`)
  setHeader(event, 'Cache-Control', 'no-store')

  return png
})
