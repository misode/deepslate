import { defineConfig } from 'vitepress'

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
    nav: [],

    sidebar: [
      {
        text: 'Examples',
        items: []
      }
    ],

    socialLinks: [
      { icon: 'github', link: 'https://github.com/misode/deepslate' }
    ]
  }
})
