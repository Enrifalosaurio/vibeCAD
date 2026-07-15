# Contribuir a vibeCAD

vibeCAD es un editor CAD de escritorio donde **el modelo 3D es un programa JavaScript**: Claude lo escribe desde un chat, el usuario lo edita en Monaco, y un motor CSG lo convierte en malla imprimible en tiempo real.

Esta guía te deja listo para desarrollar: montar el entorno, entender cómo está construida la app y seguir el flujo de trabajo del repositorio.

## Rutas rápidas

| Quiero… | Ve a |
|---|---|
| Ejecutar la app en local | [Entorno de desarrollo](entorno.md) |
| Entender cómo funciona por dentro | [Arquitectura](arquitectura.md) |
| Enviar un cambio (ramas, PRs, releases) | [Flujo de trabajo](flujo.md) |
| Aprender el DSL de modelado (como usuario) | [Guía de uso](../CAD/index.md) |

## El proyecto en una pantalla

- **Stack**: Electron (electron-vite) · React 18 + TypeScript · three.js/react-three-fiber · manifold-3d (CSG en WASM) · Monaco · zustand.
- **IA**: dos proveedores intercambiables — la API de Anthropic (`@anthropic-ai/sdk`, con API key) y Claude Code local (`@anthropic-ai/claude-agent-sdk`, con la suscripción del usuario).
- **Principio rector**: el código del modelo es la única fuente de verdad. Chat, editor y viewport son tres vistas del mismo programa.
- **Seguridad**: el código del modelo (escrito por el usuario o por la IA) se ejecuta siempre en un worker aislado, sin acceso a Node, Electron ni red; la API key nunca sale del main process.

## Principios al contribuir

1. **Código modular y legible**, comentarios solo donde aportan contexto que el código no puede dar.
2. **Cada cambio se verifica**: `npm run typecheck` y `npm run build` limpios como mínimo; si tocas el motor, ejecuta también los modelos de prueba (ver [Arquitectura](arquitectura.md#verificar-el-motor-sin-electron)).
3. **Sincroniza las tres copias del DSL** si lo amplías — está detallado en [Arquitectura](arquitectura.md#el-contrato-del-dsl-esta-por-triplicado).
