import { defineConfig } from 'vitepress'

// Sitio de documentación de vibeCAD, desplegado en GitHub Pages
// (https://<usuario>.github.io/vibeCAD/) por .github/workflows/docs.yml
export default defineConfig({
  lang: 'es-ES',
  title: 'vibeCAD',
  description: 'Editor CAD paramétrico para vibecoding con Claude — documentación',
  base: '/vibeCAD/', // nombre del repo: imprescindible para project pages

  srcExclude: ['PLAN.md'], // notas locales (gitignored), fuera del sitio
  cleanUrls: true,
  lastUpdated: true,

  head: [['link', { rel: 'icon', type: 'image/png', href: '/vibeCAD/logo.png' }]],

  themeConfig: {
    logo: '/logo.png',

    nav: [
      { text: 'Guía de uso', link: '/CAD/', activeMatch: '/CAD/' },
      { text: 'Contribuir', link: '/contribuir/', activeMatch: '/contribuir/' }
    ],

    sidebar: {
      '/CAD/': [
        {
          text: 'Programar modelos CAD',
          items: [
            { text: 'Introducción', link: '/CAD/' },
            { text: '1 · Primeros pasos', link: '/CAD/01-primeros-pasos' },
            { text: '2 · Primitivas 3D', link: '/CAD/02-primitivas' },
            { text: '3 · Perfiles 2D', link: '/CAD/03-perfiles-2d' },
            { text: '4 · Transformaciones', link: '/CAD/04-transformaciones' },
            { text: '5 · Operaciones booleanas', link: '/CAD/05-booleanas' },
            { text: '6 · Recetas y buenas prácticas', link: '/CAD/06-recetas' },
            { text: '7 · Referencia completa', link: '/CAD/07-referencia' }
          ]
        }
      ],
      '/contribuir/': [
        {
          text: 'Contribuir al proyecto',
          items: [
            { text: 'Introducción', link: '/contribuir/' },
            { text: 'Entorno de desarrollo', link: '/contribuir/entorno' },
            { text: 'Arquitectura', link: '/contribuir/arquitectura' },
            { text: 'Flujo de trabajo', link: '/contribuir/flujo' }
          ]
        }
      ]
    },

    socialLinks: [{ icon: 'github', link: 'https://github.com/Enrifalosaurio/vibeCAD' }],

    search: { provider: 'local' },

    outline: { label: 'En esta página' },
    docFooter: { prev: 'Anterior', next: 'Siguiente' },
    lastUpdatedText: 'Última actualización',
    darkModeSwitchLabel: 'Tema',
    sidebarMenuLabel: 'Menú',
    returnToTopLabel: 'Volver arriba',

    footer: {
      message: 'vibeCAD — el modelo 3D es código.',
      copyright: 'Licencia MIT'
    }
  }
})
