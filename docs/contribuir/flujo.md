# Flujo de trabajo

## Ramas

```
main ← develop ← feature/<nombre>
```

- **`main`**: estable; solo recibe merges desde `develop`.
- **`develop`**: integración continua de funcionalidades.
- **`feature/*`**: una rama por funcionalidad, creada desde `develop` (p. ej. `feature/m4-claude-chat`, `upgrades/gui`). Se integra por pull request para que el código se revise antes de entrar.

## Antes de abrir un PR

```bash
npm run typecheck   # los dos proyectos TS, en estricto
npm run build       # main + preload + renderer compilan
```

Y la verificación funcional del área tocada:

- **Motor/DSL**: harness en Node (ver [Arquitectura](arquitectura.md#verificar-el-motor-sin-electron)) + arrancar la app y comprobar que el modelo por defecto renderiza, que un error da su línea y que un `while(true);` se corta a los 5 s.
- **Chat**: un turno completo en ambos proveedores si tocaste `prompt.ts`, `applyBridge.ts` o `ipc.ts` (son compartidos).
- **UI**: tema claro y oscuro, paneles redimensionados/ocultos.
- **DSL ampliado**: sincroniza las tres copias del contrato y añade el ejemplo a la [Guía de uso](../CAD/index.md).

## Estilo de código

- TypeScript estricto en todo; los tipos que cruzan procesos viven en `src/shared/types.ts` (canales IPC siempre por constante, nunca strings sueltos).
- Comentarios solo donde expliquen un porqué o una restricción no evidente; en español, como el resto del proyecto.
- Convención de commits tipo `feat:`, `fix:`, `docs:`… (mira `git log` para el tono).

## Releases

Los instaladores se compilan en CI, cada uno en su sistema operativo (**imprescindible**: el binario nativo del Agent SDK es una dependencia por plataforma):

```bash
git tag v0.2.0 && git push origin v0.2.0
```

El workflow `release.yml` compila en Ubuntu y Windows, y deja una **release en borrador** en GitHub con el AppImage, el `.deb` y el instalador NSIS adjuntos. Revisa las notas y publica.

## Este sitio de documentación

- Fuente en `docs/` (VitePress): `docs/CAD/` es la guía de uso, `docs/contribuir/` esta guía.
- En local: `npm run docs:dev`.
- Se despliega a GitHub Pages con el workflow `docs.yml` en cada push a `main` que toque `docs/`.
- Los ejemplos de la guía de uso deben compilar de verdad: valídalos con el harness de Node si los tocas.
