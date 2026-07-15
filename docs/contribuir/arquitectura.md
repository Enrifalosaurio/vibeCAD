# Arquitectura

vibeCAD es una app Electron con los tres procesos clásicos y una regla central: **el código del modelo es la única fuente de verdad**; todo lo demás (viewport, chat, historial) deriva de él.

## Mapa del código

```
src/
├─ main/                    # Proceso principal (Node)
│  ├─ index.ts              #   ventana (contextIsolation + sandbox)
│  ├─ ipc.ts                #   handlers IPC; despacha el chat al proveedor activo
│  ├─ claude.ts             #   proveedor "API de Anthropic": loop agéntico manual
│  ├─ claudeCodeProvider.ts #   proveedor "Claude Code local": Agent SDK + tool MCP
│  ├─ prompt.ts             #   system prompt y contrato de la tool (compartidos)
│  ├─ applyBridge.ts        #   round-trip main→renderer→main para compilar código
│  ├─ settings.ts           #   API key cifrada (safeStorage), proveedor, modelo
│  └─ files.ts              #   diálogos: proyectos .vibecad y exportación STL
├─ preload/index.ts         # contextBridge: window.vibecad (única superficie)
├─ shared/                  # Contrato entre procesos
│  ├─ types.ts              #   canales IPC, tipos de chat/compilación/proyecto
│  └─ dslReference.ts       #   documentación del DSL que ve Claude
└─ renderer/src/            # UI (React, sin acceso a Node)
   ├─ store/appStore.ts     #   zustand: código, malla, chat, undo, preferencias
   ├─ engine/               #   el motor CAD
   │  ├─ dsl.ts             #     DSL sobre manifold-3d (sesiones con cleanup WASM)
   │  ├─ modelWorker.ts     #     worker: eval sandboxed + errores con línea
   │  ├─ compiler.ts        #     watchdog 5 s → mata y respawnea el worker
   │  └─ stl.ts             #     escritor STL binario (función pura)
   └─ components/           #   Toolbar, ChatPanel, Viewport, CodeEditor, Settings
```

## El flujo de un cambio de código

Da igual quién lo origine (tecleo en Monaco, tool call de Claude, abrir proyecto, undo):

```
setCode(código, origen)
  → debounce (400 ms si origen='user'; inmediato si 'claude'/'file')
  → compiler.compile() → worker (manifold WASM) → malla o error{línea}
  → éxito: viewport + push al historial de versiones
  → fallo:  banner + marker en Monaco; se conserva la última malla buena
```

El worker ejecuta el código con `new Function` en modo estricto, sin DOM ni Node. Si se cuelga (bucle infinito), el watchdog de `compiler.ts` lo mata a los 5 s y levanta otro.

## El chat: dos proveedores, un contrato

`ipc.ts` despacha `chat:send` al proveedor configurado. Ambos comparten `prompt.ts` (system prompt + tool `update_model_code`) y `applyBridge.ts`, así que el comportamiento es idéntico:

| | `claude.ts` (API) | `claudeCodeProvider.ts` (suscripción) |
|---|---|---|
| Auth | API key cifrada en settings | Sesión local de Claude Code |
| Loop | Manual (`messages.stream`, máx. 8 vueltas) | Lo ejecuta el Agent SDK |
| Tool | Tool nativa de la API (`strict: true`) | Servidor MCP en proceso |
| Modelo | Seleccionable en Ajustes | El del plan del usuario |

Cuando Claude llama a la tool, el main envía el código al renderer (`chat:apply-code`), el renderer compila en el worker y devuelve stats o el error con línea; ese resultado vuelve a Claude como `tool_result` — de ahí la auto-corrección.

En el modo Agent SDK, las herramientas integradas de Claude Code (Bash, Read, Write…) están **bloqueadas** (`allowedTools` + `canUseTool`), el `cwd` es un sandbox vacío y el entorno se lanza sin `ANTHROPIC_API_KEY`.

## El contrato del DSL está por triplicado

Si añades una función al DSL, hay **tres sitios** que deben contar lo mismo:

1. `renderer/engine/dsl.ts` — la implementación (y `DSL_NAMES`, que inyecta los nombres en el ámbito del código del usuario).
2. `shared/dslReference.ts` — la documentación que ve Claude en su system prompt.
3. `renderer/monaco/setup.ts` — el `.d.ts` del autocompletado del editor.

Y el cuarto en la práctica: la [Guía de uso](../CAD/index.md) de este sitio.

## Verificar el motor sin Electron

El motor corre en Node directamente gracias al type-stripping (los `.ts` del engine solo usan sintaxis borrable):

```bash
node --experimental-strip-types tu-script.mjs
```

Patrón del harness (importar `manifold-3d` del node_modules del proyecto + `createDslSession`/`DSL_NAMES` de `dsl.ts`, y evaluar con el mismo `PREFIX` que usa el worker): es como se validaron el motor (M2) y los 44 ejemplos de la guía de uso. Útil para probar cambios del DSL sin abrir la app.
