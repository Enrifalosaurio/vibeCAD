---
layout: home

hero:
  name: vibeCAD
  text: El modelo 3D es código
  tagline: Editor CAD paramétrico de escritorio para vibecoding con Claude — describe la pieza, ajusta el código, imprime.
  image:
    src: /logo.png
    alt: vibeCAD
  actions:
    - theme: brand
      text: Aprender a modelar →
      link: /CAD/
    - theme: alt
      text: Contribuir al proyecto
      link: /contribuir/
    - theme: alt
      text: Descargar
      link: https://github.com/Enrifalosaurio/vibeCAD/releases

features:
  - icon: 📐
    title: Guía de uso
    details: Aprende el lenguaje de modelado desde cero — primitivas, perfiles 2D, booleanas, recetas de impresión 3D y la referencia completa. Todos los ejemplos están verificados contra el motor real.
    link: /CAD/
    linkText: Empezar por el capítulo 1
  - icon: 🛠️
    title: Guía de contribución
    details: Monta el entorno de desarrollo, entiende la arquitectura (Electron, worker CSG, proveedores de Claude) y sigue el flujo de ramas y releases del proyecto.
    link: /contribuir/
    linkText: Preparar el entorno
  - icon: ✳️
    title: Dos formas de crear
    details: Pídele la pieza a Claude en lenguaje natural o escribe el código paramétrico a mano en el editor Monaco — ambos caminos re-renderizan el viewport al instante.
  - icon: 🧊
    title: Listo para imprimir
    details: Motor CSG manifold con booleanas siempre estancas — el STL que exportas entra directo al slicer, en milímetros y sin reparaciones.
---
