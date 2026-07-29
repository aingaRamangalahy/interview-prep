import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { Resvg } from '@resvg/resvg-js'
import satori from 'satori'
import type { Difficulty, Subcategory } from '~/types'
import { formatDifficulty, formatSubcategory } from '~/utils/categories'

const WIDTH = 1200
const HEIGHT = 630
const SITE_NAME = 'javascriptinterview.dev'
const SITE_URL = 'javascriptinterview.dev'

const LOGO_DATA_URI = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg"><rect width="64" height="64" rx="14" fill="#0a0a0a"/><path d="M22 16 L22 39 Q22 47 13 47" fill="none" stroke="#ffffff" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/><rect x="42" y="16" width="8" height="31" rx="4" fill="#ffffff"/></svg>`)}`

interface FontCache {
  regular: ArrayBuffer
  medium: ArrayBuffer
  display: ArrayBuffer
}

let fontCache: FontCache | null = null

function toArrayBuffer(data: unknown): ArrayBuffer | null {
  if (!data) return null
  if (data instanceof ArrayBuffer) return data
  if (ArrayBuffer.isView(data)) {
    return data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength) as ArrayBuffer
  }
  // Node Buffer serialized across some runtimes
  if (
    typeof data === 'object'
    && data !== null
    && 'type' in data
    && (data as { type?: string }).type === 'Buffer'
    && Array.isArray((data as { data?: unknown }).data)
  ) {
    return Uint8Array.from((data as unknown as { data: number[] }).data).buffer
  }
  // Vercel/Nitro quirk: binary sometimes arrives as a numeric-keyed object
  if (typeof data === 'object' && data !== null) {
    const values = Object.values(data as Record<string, unknown>)
    if (values.length > 0 && values.every(value => typeof value === 'number')) {
      return Uint8Array.from(values as number[]).buffer
    }
  }
  return null
}

async function readFromStorage(base: string, key: string): Promise<ArrayBuffer | null> {
  const storage = useStorage(base)
  try {
    const raw = await storage.getItemRaw(key)
    const fromRaw = toArrayBuffer(raw)
    if (fromRaw) return fromRaw
  } catch {
    // Some asset drivers only implement getItem.
  }

  try {
    const item = await storage.getItem(key)
    return toArrayBuffer(item)
  } catch {
    return null
  }
}

async function readFontAsset(name: string): Promise<ArrayBuffer | null> {
  // Production (bundled): Nuxt exposes `server/assets/**` under assets:server
  // Dev (fs): custom serverAssets baseName `fonts` is available as assets:fonts
  const storageCandidates: Array<[string, string]> = [
    ['assets:server', `fonts/${name}`],
    ['assets:server:fonts', name],
    ['assets:fonts', name]
  ]

  for (const [base, key] of storageCandidates) {
    const data = await readFromStorage(base, key)
    if (data) return data
  }

  const fileCandidates = [
    join(process.cwd(), 'server/assets/fonts', name),
    join(fileURLToPath(new URL('../assets/fonts', import.meta.url)), name)
  ]

  for (const path of fileCandidates) {
    try {
      return toArrayBuffer(await readFile(path))
    } catch {
      // try next candidate
    }
  }

  return null
}

async function loadFonts(): Promise<FontCache> {
  if (fontCache) return fontCache

  const [regular, medium, display] = await Promise.all([
    readFontAsset('public-sans-400.woff'),
    readFontAsset('public-sans-500.woff'),
    readFontAsset('space-grotesk-600.woff')
  ])

  if (!regular || !medium || !display) {
    throw createError({
      statusCode: 500,
      statusMessage: 'Question image fonts are not available'
    })
  }

  fontCache = { regular, medium, display }
  return fontCache
}

function titleFontSize(title: string): number {
  if (title.length <= 50) return 56
  if (title.length <= 90) return 46
  if (title.length <= 140) return 38
  return 32
}

interface SatoriNode {
  type: string
  props: Record<string, unknown>
}

type SatoriChild = string | SatoriNode

function el(
  type: string,
  props: Record<string, unknown>,
  children?: SatoriChild | Array<SatoriChild | null | undefined | false>
): SatoriNode {
  const normalizedChildren: SatoriChild | SatoriChild[] | undefined = Array.isArray(children)
    ? children.filter((child): child is SatoriChild => Boolean(child))
    : children

  return {
    type,
    props: {
      ...props,
      children: normalizedChildren
    }
  }
}

export async function renderQuestionShareImage(input: {
  title: string
  subcategory: Subcategory
  difficulty: Difficulty
}): Promise<Buffer> {
  const fonts = await loadFonts()
  const eyebrow = `${formatSubcategory(input.subcategory)} · ${formatDifficulty(input.difficulty)}`
  const fontSize = titleFontSize(input.title)

  const tree = el(
    'div',
    {
      style: {
        display: 'flex',
        height: '100%',
        width: '100%',
        background: 'linear-gradient(145deg, #0a0a0a 0%, #171717 55%, #0f0f0f 100%)',
        color: '#ffffff',
        padding: '48px'
      }
    },
    el(
      'div',
      {
        style: {
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          height: '100%',
          width: '100%',
          border: '1px solid rgba(255,255,255,0.12)',
          borderRadius: '32px',
          padding: '48px 52px',
          background: 'linear-gradient(180deg, rgba(255,255,255,0.06) 0%, rgba(255,255,255,0.02) 100%)'
        }
      },
      [
        el(
          'div',
          {
            style: {
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between'
            }
          },
          [
            el(
              'div',
              {
                style: {
                  display: 'flex',
                  alignItems: 'center',
                  gap: '16px'
                }
              },
              [
                el(
                  'div',
                  {
                    style: {
                      display: 'flex',
                      width: '52px',
                      height: '52px',
                      alignItems: 'center',
                      justifyContent: 'center',
                      borderRadius: '14px',
                      backgroundColor: '#ffffff'
                    }
                  },
                  el('img', {
                    src: LOGO_DATA_URI,
                    width: 36,
                    height: 36,
                    style: { width: '36px', height: '36px' }
                  })
                ),
                el(
                  'div',
                  {
                    style: {
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '2px'
                    }
                  },
                  [
                    el(
                      'div',
                      {
                        style: {
                          fontSize: '24px',
                          fontWeight: 600,
                          fontFamily: 'Space Grotesk',
                          color: '#ffffff'
                        }
                      },
                      SITE_NAME
                    ),
                    el(
                      'div',
                      {
                        style: {
                          fontSize: '16px',
                          fontWeight: 500,
                          color: 'rgba(255,255,255,0.45)'
                        }
                      },
                      'Interview practice'
                    )
                  ]
                )
              ]
            ),
            el(
              'div',
              {
                style: {
                  display: 'flex',
                  alignItems: 'center',
                  borderRadius: '999px',
                  border: '1px solid rgba(255,255,255,0.14)',
                  padding: '10px 18px',
                  fontSize: '16px',
                  fontWeight: 500,
                  color: 'rgba(255,255,255,0.7)'
                }
              },
              'Question'
            )
          ]
        ),
        el(
          'div',
          {
            style: {
              display: 'flex',
              flexDirection: 'column',
              gap: '22px',
              maxWidth: '980px'
            }
          },
          [
            el(
              'div',
              {
                style: {
                  fontSize: '20px',
                  fontWeight: 500,
                  letterSpacing: '0.16em',
                  textTransform: 'uppercase',
                  color: 'rgba(255,255,255,0.5)'
                }
              },
              eyebrow
            ),
            el(
              'div',
              {
                style: {
                  fontSize: `${fontSize}px`,
                  fontWeight: 600,
                  fontFamily: 'Space Grotesk',
                  lineHeight: 1.12,
                  color: '#ffffff'
                }
              },
              input.title
            )
          ]
        ),
        el(
          'div',
          {
            style: {
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between'
            }
          },
          [
            el(
              'div',
              {
                style: {
                  fontSize: '20px',
                  fontWeight: 500,
                  color: 'rgba(255,255,255,0.55)'
                }
              },
              SITE_URL
            ),
            el(
              'div',
              {
                style: {
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  fontSize: '18px',
                  color: 'rgba(255,255,255,0.4)'
                }
              },
              [
                el('div', {
                  style: {
                    width: '8px',
                    height: '8px',
                    borderRadius: '999px',
                    backgroundColor: '#ffffff'
                  }
                }),
                'Spaced repetition'
              ]
            )
          ]
        )
      ]
    )
  )

  const svg = await satori(tree as Parameters<typeof satori>[0], {
    width: WIDTH,
    height: HEIGHT,
    fonts: [
      {
        name: 'Public Sans',
        data: fonts.regular,
        weight: 400,
        style: 'normal'
      },
      {
        name: 'Public Sans',
        data: fonts.medium,
        weight: 500,
        style: 'normal'
      },
      {
        name: 'Space Grotesk',
        data: fonts.display,
        weight: 600,
        style: 'normal'
      }
    ]
  })

  try {
    const resvg = new Resvg(svg, {
      fitTo: {
        mode: 'width',
        value: WIDTH
      }
    })
    return Buffer.from(resvg.render().asPng())
  } catch (error) {
    const detail = error instanceof Error ? error.message : 'Unknown Resvg error'
    throw createError({
      statusCode: 500,
      statusMessage: `Failed to render question image: ${detail}`
    })
  }
}
