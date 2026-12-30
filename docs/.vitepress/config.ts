import { defineConfig } from 'vitepress'
import typedocSidebar from '../api/typedoc-sidebar.json' with { type: 'json' }

export default defineConfig({
  title: "Deepslate",
  description: "Library for rendering and emulating parts of Minecraft",
  base: '/deepslate/',
  cleanUrls: true,
  head: [
    ['link', { rel: 'icon', href: '/deepslate/logo.png' }]
  ],
  themeConfig: {
    logo: '/logo.png',
    nav: [
      { text: 'Guide', link: '/guide/', activeMatch: '/guide/' },
      { text: 'API', link: '/api/', activeMatch: '/api/' }
    ],

    sidebar: {
      '/guide/': [
        {
          text: 'Guide',
          items: [
            { text: 'Getting Started', link: '/guide/' }
          ]
        },
        {
          text: 'API Reference',
          link: '/api/'
        }
      ],
      '/api/': [
        {
          text: 'API',
          items: typedocSidebar
        }
      ]
    },

    socialLinks: [
      { icon: 'github', link: 'https://github.com/misode/deepslate' }
    ],

    search: {
      provider: 'local',
    }
  }
})
