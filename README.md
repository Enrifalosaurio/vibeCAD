# vibeCAD

**Editor de modelos CAD paramétricos para *vibecoding* con Claude.**

vibeCAD es una aplicación de escritorio donde el modelo 3D **es código**. Puedes pedir cambios en lenguaje natural a través de un chat con Claude — *"hazle un agujero de 5 mm en el centro"* — y Claude edita el código paramétrico del modelo, que se re-renderiza al instante en el viewport 3D. También puedes editar el código a mano en el editor integrado. Interfaz limpia y minimalista, inspirada en la app de Claude.

> 📚 **[Documentación](https://enrifalosaurio.github.io/vibeCAD/)** — guía de uso del CAD y guía de contribución (fuente en [docs/](docs/)).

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

Unidades en mm, eje Z hacia arriba. DSL completo: primitivas (`box`, `cylinder`, `sphere`), 2D→3D (`extrude`, `revolve`), booleanas (`union`, `difference`, `intersection`, `hull`) y transformaciones encadenables (`.translate()`, `.rotate()`, `.scale()`, `.mirror()`). Tutorial, recetas y referencia en la **[documentación](https://enrifalosaurio.github.io/vibeCAD/)**.

## Stack

| Área | Tecnología |
|---|---|
| App de escritorio | Electron + electron-vite |
| UI | React 18 + TypeScript |
| 3D | three.js + react-three-fiber |
| Geometría CSG | manifold-3d (WASM) |
| Editor de código | Monaco |
| IA | Claude API (`@anthropic-ai/sdk`) o Claude Code local (`@anthropic-ai/claude-agent-sdk`) |

## Instalación

Descarga el instalador de tu sistema desde **[Releases](https://github.com/Enrifalosaurio/vibeCAD/releases)**:

### Linux

- **AppImage** (`vibeCAD-<versión>.AppImage`): no necesita instalación.
  ```bash
  chmod +x vibeCAD-*.AppImage
  ./vibeCAD-*.AppImage
  ```
- **.deb** (Debian/Ubuntu y derivadas): `vibecad_<versión>_amd64.deb`.
  ```bash
  sudo apt install ./vibecad_*_amd64.deb
  ```

### Windows

Descarga `vibeCAD-Setup-<versión>.exe` y ejecútalo; el instalador deja elegir la carpeta de destino.

Para usar el chat con Claude, la app pide configuración en el primer arranque (Ajustes): una API key de Anthropic, o bien la sesión local de Claude Code si ya lo tienes instalado y con la suscripción iniciada — ambas se explican en la app al elegir el modo.

## Desarrollo

¿Quieres ejecutar vibeCAD desde el código fuente o contribuir? La guía completa (entorno, arquitectura, flujo de ramas y releases) está en la **[documentación de contribución](https://enrifalosaurio.github.io/vibeCAD/contribuir/)**.

## Licencia

[MIT](LICENSE)
