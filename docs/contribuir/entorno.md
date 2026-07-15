# Entorno de desarrollo

## Requisitos

- **Node.js 22 LTS** (recomendado vía [nvm](https://github.com/nvm-sh/nvm): `nvm install 22`).
- Linux, macOS o Windows. Los empaquetados oficiales se generan en CI (ver [Flujo de trabajo](flujo.md#releases)).
- Para probar el chat: una API key de Anthropic **o** Claude Code instalado y con sesión iniciada.

## Puesta en marcha

```bash
git clone https://github.com/Enrifalosaurio/vibeCAD.git
cd vibeCAD
npm install
npm run dev        # compila main/preload/renderer y abre la ventana con HMR
```

## Scripts

| Script | Qué hace |
|---|---|
| `npm run dev` | Desarrollo con recarga en caliente (electron-vite) |
| `npm run typecheck` | TypeScript estricto de los dos proyectos (`node` para main/preload, `web` para renderer) |
| `npm run build` | Compila a `out/` (el script ya amplía el heap de Node: Monaco es un grafo de módulos enorme) |
| `npm run package` | Build + instaladores (AppImage/deb en Linux) en `release/` |
| `npm run icon` | Regenera `resources/icon.png` (script sin dependencias) |
| `npm run docs:dev` | Este sitio de documentación en local (VitePress) |
| `npm run docs:build` | Build estático del sitio |

## Trucos y problemas conocidos

- **`app` es `undefined` al arrancar / Electron se comporta como Node**: tu shell exporta `ELECTRON_RUN_AS_NODE=1` (pasa en terminales lanzadas por algunas herramientas). Ejecuta `unset ELECTRON_RUN_AS_NODE` antes de `npm run dev`.
- **El build muere con "heap out of memory"**: usa `npm run build` (no `electron-vite build` a pelo) — el script fija `--max-old-space-size`.
- **El chat no responde en modo «Claude Code local»**: comprueba que `claude` funciona en una terminal y tiene sesión iniciada; la app usa esas credenciales.
- La configuración de la app (API key cifrada, proveedor, modelo) vive en `userData/vibecad-settings.json`; bórralo si quieres partir de cero.
