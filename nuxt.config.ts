const productionSiteUrl = 'https://javascriptinterview.dev'
const siteUrl = process.env.NUXT_PUBLIC_APP_URL?.startsWith('http://localhost')
  ? productionSiteUrl
  : (process.env.NUXT_PUBLIC_APP_URL || productionSiteUrl)

// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  modules: [
    '@nuxt/eslint',
    '@nuxt/ui',
    '@nuxtjs/seo'
  ],
  devtools: {
    enabled: true
  },

  app: {
    head: {
      link: [
        { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
        { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' },
        {
          rel: 'stylesheet',
          href: 'https://fonts.googleapis.com/css2?family=Public+Sans:wght@400;500;600;700&family=Space+Grotesk:wght@500;600;700&family=JetBrains+Mono:wght@400;500;600&display=swap'
        }
      ]
    }
  },

  css: ['~/assets/css/main.css'],

  site: {
    url: siteUrl,
    name: 'javascriptinterview.dev',
    description: 'Daily JavaScript, TypeScript, and Vue interview practice with spaced repetition — hundreds of interview questions with detailed answers.',
    defaultLocale: 'en'
  },

  colorMode: {
    preference: 'dark'
  },

  runtimeConfig: {
    mongodbUri: process.env.MONGODB_URI || '',
    appUserId: process.env.APP_USER_ID || 'default',
    githubClientId: process.env.GITHUB_CLIENT_ID || '',
    githubClientSecret: process.env.GITHUB_CLIENT_SECRET || '',
    authSessionSecret: process.env.AUTH_SESSION_SECRET || '',
    adminGithubLogins: process.env.ADMIN_GITHUB_LOGINS || '',
    public: {
      appUrl: process.env.NUXT_PUBLIC_APP_URL || 'http://localhost:3000'
    }
  },

  compatibilityDate: '2026-06-30',

  nitro: {
    preset: process.env.VERCEL ? 'vercel' : undefined,
    // Ensure native Resvg bindings for Vercel Linux are traced into the function bundle.
    externals: {
      traceInclude: [
        'node_modules/@resvg/resvg-js/**',
        'node_modules/@resvg/resvg-js-linux-x64-gnu/**',
        'node_modules/@resvg/resvg-js-linux-x64-musl/**'
      ]
    },
    serverAssets: [
      {
        baseName: 'fonts',
        dir: './server/assets/fonts'
      }
    ]
  },

  eslint: {
    config: {
      stylistic: {
        commaDangle: 'never',
        braceStyle: '1tbs'
      }
    }
  },

  ogImage: {
    defaults: {
      width: 1200,
      height: 630,
      alt: 'javascriptinterview.dev'
    }
  },

  robots: {
    disallow: [
      '/api/',
      '/practice/session',
      '/practice/complete',
      '/settings',
      '/statistics',
      '/admin'
    ]
  },

  schemaOrg: {
    identity: {
      type: 'Organization',
      name: 'javascriptinterview.dev',
      url: siteUrl,
      logo: `${siteUrl}/logo.svg`
    }
  },

  sitemap: {
    exclude: [
      '/practice/session',
      '/practice/complete',
      '/settings/**',
      '/statistics/**',
      '/admin/**'
    ],
    sources: ['/api/__sitemap__/urls']
  }
})
