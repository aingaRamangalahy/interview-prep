import type { Category, Difficulty, FollowUp, Question, Subcategory } from '~/types'
import { getCategoryForSubcategory } from '~/utils/categories'
import questionExtras from '../data/question-extras.json'
import outputQuestions from '../data/output-questions.json'
import { getDb } from './db'

/**
 * Key points and follow-ups shipped with the app, keyed by slug.
 * Values saved in the database (admin edits) take precedence.
 */
const EXTRAS = questionExtras as Record<string, { keyPoints?: string[], followUps?: FollowUp[] }>

/** "What does this log?" questions bundled with the app (auto-graded, read-only). */
const BUNDLED_OUTPUT_QUESTIONS: Question[] = (outputQuestions as {
  slug: string
  title: string
  difficulty: Difficulty
  tags: string[]
  code: string
  choices: string[]
  correctChoice: number
  answer: string
}[]).map(item => ({
  id: item.slug,
  title: item.title,
  category: 'technical',
  subcategory: 'javascript',
  difficulty: item.difficulty,
  tags: item.tags,
  answer: item.answer,
  path: `/questions/${item.slug}`,
  status: 'active',
  kind: 'output',
  code: item.code,
  choices: item.choices,
  correctChoice: item.correctChoice
}))

export function listBundledOutputQuestions(): Question[] {
  return BUNDLED_OUTPUT_QUESTIONS
}

export function isBundledQuestion(slug: string): boolean {
  return BUNDLED_OUTPUT_QUESTIONS.some(q => q.id === slug)
}

export type QuestionContentStatus = 'active' | 'archived'

export interface QuestionDocument {
  slug: string
  title: string
  category: Category
  subcategory: Subcategory
  difficulty: Difficulty
  hint?: string
  tags: string[]
  source?: string
  notes?: string
  answer: string
  status?: QuestionContentStatus
  archivedAt?: Date
  archivedBy?: string
  keyPoints?: string[]
  followUps?: FollowUp[]
  createdAt: Date
  updatedAt: Date
}

export interface CreateQuestionInput {
  slug?: string
  title: string
  subcategory: Subcategory
  difficulty: Difficulty
  hint?: string
  answer: string
  tags?: string[]
  source?: string
  notes?: string
}

function toQuestion(doc: QuestionDocument): Question {
  const extras = EXTRAS[doc.slug]
  return {
    id: doc.slug,
    title: doc.title,
    category: doc.category,
    subcategory: doc.subcategory,
    difficulty: doc.difficulty,
    hint: doc.hint,
    tags: doc.tags ?? [],
    source: doc.source,
    notes: doc.notes,
    answer: doc.answer,
    path: `/questions/${doc.slug}`,
    status: doc.status ?? 'active',
    archivedAt: doc.archivedAt?.toISOString(),
    archivedBy: doc.archivedBy,
    kind: 'open',
    keyPoints: doc.keyPoints?.length ? doc.keyPoints : extras?.keyPoints,
    followUps: doc.followUps?.length ? doc.followUps : extras?.followUps
  }
}

export async function listQuestions(options: { includeArchived?: boolean } = {}): Promise<Question[]> {
  const database = await getDb()
  const filter = options.includeArchived ? {} : { status: { $ne: 'archived' as const } }
  const docs = await database
    .collection<QuestionDocument>('questions')
    .find(filter)
    .sort({ subcategory: 1, title: 1 })
    .toArray()

  return [...docs.map(toQuestion), ...BUNDLED_OUTPUT_QUESTIONS]
}

export async function getQuestionBySlug(slug: string): Promise<Question | null> {
  const bundled = BUNDLED_OUTPUT_QUESTIONS.find(q => q.id === slug)
  if (bundled) return bundled

  const database = await getDb()
  const doc = await database
    .collection<QuestionDocument>('questions')
    .findOne({ slug })

  return doc ? toQuestion(doc) : null
}

export async function setQuestionStatus(
  slug: string,
  status: QuestionContentStatus,
  adminId: string
): Promise<Question | null> {
  const database = await getDb()
  const now = new Date()

  const update = status === 'archived'
    ? { $set: { status, archivedAt: now, archivedBy: adminId, updatedAt: now } }
    : { $set: { status, updatedAt: now }, $unset: { archivedAt: '', archivedBy: '' } as Record<string, ''> }

  const result = await database.collection<QuestionDocument>('questions').findOneAndUpdate(
    { slug },
    update,
    { returnDocument: 'after' }
  )

  return result ? toQuestion(result) : null
}

export async function deleteQuestionBySlug(slug: string): Promise<boolean> {
  const database = await getDb()
  const result = await database.collection<QuestionDocument>('questions').deleteOne({ slug })
  return result.deletedCount > 0
}

export async function upsertQuestion(
  input: Omit<QuestionDocument, 'createdAt' | 'updatedAt'>
) {
  const database = await getDb()
  const now = new Date()

  await database.collection<QuestionDocument>('questions').updateOne(
    { slug: input.slug },
    {
      $set: { ...input, updatedAt: now },
      $setOnInsert: { createdAt: now, status: 'active' }
    },
    { upsert: true }
  )
}

export async function updateQuestionBySlug(
  slug: string,
  updates: {
    title?: string
    hint?: string | null
    answer?: string
    keyPoints?: string[]
    followUps?: FollowUp[]
  }
): Promise<Question | null> {
  const database = await getDb()
  const setFields: Partial<Pick<QuestionDocument, 'title' | 'hint' | 'answer' | 'keyPoints' | 'followUps'>> = {}
  const unsetFields: Partial<Record<'hint', ''>> = {}

  if (updates.title !== undefined) setFields.title = updates.title
  if (updates.answer !== undefined) setFields.answer = updates.answer
  if (updates.keyPoints !== undefined) setFields.keyPoints = updates.keyPoints
  if (updates.followUps !== undefined) setFields.followUps = updates.followUps

  if (updates.hint !== undefined) {
    if (!updates.hint) unsetFields.hint = ''
    else setFields.hint = updates.hint
  }

  const hasSet = Object.keys(setFields).length > 0
  const hasUnset = Object.keys(unsetFields).length > 0
  if (!hasSet && !hasUnset) {
    const doc = await database.collection<QuestionDocument>('questions').findOne({ slug })
    return doc ? toQuestion(doc) : null
  }

  const result = await database.collection<QuestionDocument>('questions').findOneAndUpdate(
    { slug },
    {
      $set: { ...setFields, updatedAt: new Date() },
      ...(hasUnset ? { $unset: unsetFields } : {})
    },
    {
      returnDocument: 'after'
    }
  )

  return result ? toQuestion(result) : null
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/['"]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

async function buildUniqueSlug(base: string): Promise<string> {
  const database = await getDb()
  const collection = database.collection<QuestionDocument>('questions')
  const normalizedBase = base || `question-${Date.now()}`
  let candidate = normalizedBase
  let suffix = 2

  while (await collection.findOne({ slug: candidate }, { projection: { slug: 1 } })) {
    candidate = `${normalizedBase}-${suffix}`
    suffix += 1
  }

  return candidate
}

export async function createOrUpdateQuestions(
  inputs: CreateQuestionInput[]
): Promise<{ created: number, updated: number, questions: Question[] }> {
  const database = await getDb()
  const collection = database.collection<QuestionDocument>('questions')
  const now = new Date()
  const output: Question[] = []
  let created = 0
  let updated = 0

  for (const input of inputs) {
    const desiredSlug = input.slug?.trim()
    const slug = desiredSlug
      ? slugify(desiredSlug)
      : await buildUniqueSlug(slugify(input.title))
    const existing = await collection.findOne({ slug }, { projection: { slug: 1 } })

    await collection.updateOne(
      { slug },
      {
        $set: {
          slug,
          title: input.title,
          category: getCategoryForSubcategory(input.subcategory),
          subcategory: input.subcategory,
          difficulty: input.difficulty,
          hint: input.hint,
          tags: input.tags ?? [],
          source: input.source,
          notes: input.notes,
          answer: input.answer,
          updatedAt: now
        },
        $setOnInsert: {
          createdAt: now,
          status: 'active'
        }
      },
      { upsert: true }
    )

    const saved = await collection.findOne({ slug })
    if (saved) output.push(toQuestion(saved))
    if (existing) updated += 1
    else created += 1
  }

  return { created, updated, questions: output }
}
