export type Category = 'technical' | 'non-technical'

export type Subcategory
  = | 'javascript'
    | 'typescript'
    | 'vue'
    | 'react'
    | 'angular'
    | 'node'
    | 'problem-solving'
    | 'behavioral'
    | 'communication'
    | 'career'

export type Difficulty = 'easy' | 'medium' | 'hard'

export type Rating = 'easy' | 'good' | 'hard' | 'again'

export type PracticeModePreset
  = | 'mixed'
    | 'technical'
    | 'non-technical'
    | 'javascript'
    | 'typescript'
    | 'vue'
    | 'react'
    | 'angular'
    | 'node'
    | 'problem-solving'
    | 'custom'

export type QuestionContentStatus = 'active' | 'archived'

/** open = explain it yourself; output = predict what the code logs (auto-graded). */
export type QuestionKind = 'open' | 'output'

export interface FollowUp {
  question: string
  answer: string
}

export interface Question {
  id: string
  title: string
  category: Category
  subcategory: Subcategory
  difficulty: Difficulty
  hint?: string
  tags: string[]
  source?: string
  notes?: string
  answer: string
  path: string
  status: QuestionContentStatus
  archivedAt?: string
  archivedBy?: string
  kind?: QuestionKind
  /** What a strong answer must mention — used for the self-check list. */
  keyPoints?: string[]
  /** Questions an interviewer would ask next. */
  followUps?: FollowUp[]
  /** Output questions: the snippet, the options and the index of the right one. */
  code?: string
  choices?: string[]
  correctChoice?: number
}

export interface ReviewState {
  questionId: string
  lastRating: Rating | null
  nextReviewDate: string | null
  reviewCount: number
  lastReviewedAt: string | null
  mastered: boolean
  /** Days until the next review, as last scheduled. */
  intervalDays?: number
  /** Growth factor for the interval (SM-2 style). */
  ease?: number
  /** How many times the question was forgotten ("Again"). */
  lapses?: number
  /** Local date of the first review — used for the daily new-question cap. */
  firstReviewedAt?: string | null
}

export interface SessionRecord {
  date: string
  questionsCount: number
  averageConfidence: number
  durationMinutes: number
}

export interface AppSettings {
  sessionSize: number
  defaultPracticeMode: PracticeModePreset
  customSubcategories: Subcategory[]
  /** Max brand-new questions introduced per day. */
  newPerDay: number
  /** Ask for a typed or spoken answer before revealing the ideal one. */
  answerFirst: boolean
  /** Local date (YYYY-MM-DD) of the next interview, if any. */
  interviewDate: string | null
  /** Topics the next interview covers; empty = every topic. */
  targetSubcategories: Subcategory[]
}

export interface AppState {
  reviews: Record<string, ReviewState>
  sessions: SessionRecord[]
  lastSessionDate: string | null
  currentStreak: number
  longestStreak: number
  settings: AppSettings
  mutedQuestionIds: string[]
  /** Daily question results keyed by local date. */
  dailyResults: Record<string, DailyResult>
  /** Your own STAR stories for behavioral questions. */
  stories: Story[]
}

export type StoryTheme
  = | 'intro'
    | 'impact'
    | 'challenge'
    | 'conflict'
    | 'failure'
    | 'leadership'
    | 'deadline'
    | 'feedback'
    | 'ambiguity'

export interface Story {
  id: string
  title: string
  situation: string
  task: string
  action: string
  result: string
  themes: StoryTheme[]
  updatedAt: string
  /** Local dates you rehearsed this story out loud. */
  rehearsals?: string[]
}

export interface DailyResult {
  questionId: string
  choice: number
  correct: boolean
  seconds: number
}

export interface ActiveSession {
  questionIds: string[]
  currentIndex: number
  startedAt: number
  mode: PracticeModePreset
  /** ratings[i] is the rating given to questionIds[i]. */
  ratings: Rating[]
}

export interface SessionSummary {
  questionsCount: number
  averageConfidence: number
  durationMinutes: number
  results: { questionId: string, rating: Rating }[]
  dueTomorrow: number
  partial: boolean
}

export type QuestionStatus = 'new' | 'due' | 'mastered' | 'scheduled'

export type UserRole = 'user' | 'admin'

export interface AuthUser {
  id: string
  login: string
  name?: string
  avatarUrl?: string
  role: UserRole
}
