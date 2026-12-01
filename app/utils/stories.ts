import type { Question, Story, StoryTheme } from '~/types'

export const STORY_THEMES: { value: StoryTheme, label: string, prompt: string, keywords: string[] }[] = [
  { value: 'intro', label: 'About me', prompt: 'Tell me about yourself.', keywords: ['yourself', 'background', 'introduce'] },
  { value: 'impact', label: 'Proudest work', prompt: 'What project are you most proud of, and why?', keywords: ['proud', 'success', 'achievement', 'project'] },
  { value: 'challenge', label: 'Hard problem', prompt: 'What is the hardest technical problem you have solved?', keywords: ['challenge', 'difficult', 'hardest', 'problem'] },
  { value: 'conflict', label: 'Conflict', prompt: 'Tell me about a time you disagreed with a teammate. How did you handle it?', keywords: ['conflict', 'disagree', 'coworker', 'teammate'] },
  { value: 'failure', label: 'Failure', prompt: 'Tell me about a time you failed or made a mistake.', keywords: ['fail', 'mistake', 'wrong'] },
  { value: 'leadership', label: 'Leadership', prompt: 'Tell me about a time you led without formal authority.', keywords: ['lead', 'leadership', 'mentor', 'influence'] },
  { value: 'deadline', label: 'Pressure', prompt: 'Tell me about a time you had to deliver under a tight deadline.', keywords: ['deadline', 'pressure', 'priorit'] },
  { value: 'feedback', label: 'Feedback', prompt: 'Tell me about a time you received difficult feedback.', keywords: ['feedback', 'criticism'] },
  { value: 'ambiguity', label: 'Ambiguity', prompt: 'Tell me about a time you worked with unclear requirements.', keywords: ['unclear', 'ambigu', 'requirement'] }
]

export const STAR_PARTS = [
  { key: 'situation', label: 'Situation', help: 'Context in one or two sentences: where, when, what was at stake.' },
  { key: 'task', label: 'Task', help: 'Your responsibility — what you had to achieve.' },
  { key: 'action', label: 'Action', help: 'What YOU did, step by step. Say "I", not "we". This is the longest part.' },
  { key: 'result', label: 'Result', help: 'The outcome, with a number if possible, and what you learned.' }
] as const

export type StarPart = typeof STAR_PARTS[number]['key']

export function createStory(): Story {
  return {
    id: `story-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    title: '',
    situation: '',
    task: '',
    action: '',
    result: '',
    themes: [],
    updatedAt: new Date().toISOString(),
    rehearsals: []
  }
}

/** Checks you can fix before an interview, in plain language. */
export function storyFeedback(story: Story): { ok: boolean, message: string }[] {
  const words = (text: string) => text.trim().split(/\s+/).filter(Boolean).length
  const total = words(story.situation) + words(story.task) + words(story.action) + words(story.result)
  const speakingSeconds = Math.round(total / 2.5)

  return [
    { ok: STAR_PARTS.every(part => story[part.key].trim()), message: 'All four parts are filled in' },
    { ok: /\d/.test(story.result), message: 'The result has a number (%, time, users, money)' },
    { ok: words(story.action) >= words(story.situation), message: 'Action is longer than Situation — the focus is on what you did' },
    { ok: /\bI\b/.test(story.action), message: 'Action says "I", not only "we"' },
    { ok: total > 0 && speakingSeconds <= 150, message: `Fits in about 2 minutes out loud (≈${Math.max(0, Math.round(speakingSeconds / 6) / 10)} min now)` },
    { ok: story.themes.length > 0, message: 'Tagged with at least one question type' }
  ]
}

export function storyScore(story: Story): number {
  const checks = storyFeedback(story)
  return Math.round((checks.filter(c => c.ok).length / checks.length) * 100)
}

/** Story themes a behavioral question is likely asking about. */
export function themesForQuestion(question: Pick<Question, 'title' | 'subcategory'>): StoryTheme[] {
  if (!['behavioral', 'career', 'communication'].includes(question.subcategory)) return []
  const title = question.title.toLowerCase()
  return STORY_THEMES.filter(theme => theme.keywords.some(k => title.includes(k))).map(theme => theme.value)
}
