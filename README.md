# vibeCAD

**Editor de modelos CAD paramétricos para *vibecoding* con Claude.**

vibeCAD es una aplicación de escritorio donde el modelo 3D **es código**. Puedes pedir cambios en lenguaje natural a través de un chat con Claude — *"hazle un agujero de 5 mm en el centro"* — y Claude edita el código paramétrico del modelo, que se re-renderiza al instante en el viewport 3D. También puedes editar el código a mano en el editor integrado. Interfaz limpia y minimalista, inspirada en la app de Claude.

> Estado: 🚧 en desarrollo — ver [docs/PLAN.md](docs/PLAN.md) para el plan de ejecución e hitos.

## Características

- 💬 **Chat con Claude**: describe la pieza o el cambio; Claude escribe/modifica el código del modelo mediante *tool use* y se auto-corrige ante errores de compilación.
- 📝 **Editor de código** (Monaco): el modelo es un script paramétrico estilo OpenSCAD/JSCAD, editable a mano con recompilado en vivo.
- 🧊 **Viewport 3D** (three.js): órbita, grid, iluminación de estudio, aristas resaltadas.
- ⚙️ **Motor CSG robusto** ([manifold-3d](https://github.com/elalish/manifold)): booleanas siempre *watertight* → STL válido para impresión 3D.
- 📦 **Exportación STL** y proyectos guardables (`.vibecad`).
- 🌗 Tema claro/oscuro.

## Ejemplo de modelo

```js
const base = box(60, 40, 10);
const hole = cylinder(5, 20);
const pieza = difference(base, hole.translate(20, 10, 0));
render(pieza.union(sphere(8).translate(-20, 0, 10)));
```

Unidades en mm, eje Z hacia arriba. DSL completo: primitivas (`box`, `cylinder`, `sphere`), 2D→3D (`extrude`, `revolve`), booleanas (`union`, `difference`, `intersection`, `hull`) y transformaciones encadenables (`.translate()`, `.rotate()`, `.scale()`, `.mirror()`).

## Stack

| Área | Tecnología |
|---|---|
| App de escritorio | Electron + electron-vite |
| UI | React 18 + TypeScript |
| 3D | three.js + react-three-fiber |
| Geometría CSG | manifold-3d (WASM) |
| Editor de código | Monaco |
| IA | Claude API (`@anthropic-ai/sdk`) o Claude Code local (`@anthropic-ai/claude-agent-sdk`) |

## Desarrollo

Requisitos: Node.js 20+.

```bash
npm install
npm run dev        # arranca la app en modo desarrollo
npm run typecheck  # comprobación de tipos
npm run build      # compila main/preload/renderer a out/
npm run package    # genera AppImage y .deb en release/
```

Para usar el chat hay dos modalidades (seleccionables en Ajustes):

- **API de Anthropic**: con tu [API key](https://platform.claude.com/); se guarda cifrada localmente (Electron `safeStorage`) y nunca sale de tu máquina salvo hacia la API de Anthropic. Modelo configurable (Opus 4.8 por defecto).
- **Claude Code local** (uso personal): usa la sesión de Claude Code de tu equipo y los límites de tu suscripción Pro/Max. Requiere haber iniciado sesión con `claude` en una terminal.

## Arquitectura (resumen)

- **Main process**: cliente de Anthropic (la API key nunca llega al renderer), loop agéntico con streaming, diálogos de archivo.
- **Renderer**: React + viewport + Monaco. El código del modelo se ejecuta en un **Web Worker sandboxed** con watchdog de timeout; los errores de compilación (con número de línea) se devuelven a Claude para que se auto-corrija.
- Detalle completo en [docs/PLAN.md](docs/PLAN.md).

## Licencia

MIT
