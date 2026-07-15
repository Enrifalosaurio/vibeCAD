# Programar modelos CAD en vibeCAD

En vibeCAD **el modelo 3D es un programa**: un script JavaScript que describe la pieza con operaciones geométricas. Cada vez que el código cambia —lo escribas tú en el editor o lo escriba Claude desde el chat— la pieza se recompila y se re-renderiza en el viewport.

Esta guía enseña ese lenguaje desde cero, con ejemplos que puedes pegar directamente en el editor de la app.

## Índice

| Capítulo | Contenido |
|---|---|
| [1 · Primeros pasos](01-primeros-pasos.md) | La interfaz, tu primer modelo, el ciclo de trabajo |
| [2 · Primitivas 3D](02-primitivas.md) | `box`, `cylinder`, `sphere` |
| [3 · Perfiles 2D](03-perfiles-2d.md) | `circle`, `square`, `polygon`, `offset` y cómo convertirlos en sólidos con `extrude` y `revolve` |
| [4 · Transformaciones](04-transformaciones.md) | Mover, rotar, escalar y reflejar |
| [5 · Operaciones booleanas](05-booleanas.md) | `union`, `difference`, `intersection`, `hull` |
| [6 · Recetas y buenas prácticas](06-recetas.md) | Parametrización, patrones, taladros métricos, tolerancias de impresión 3D |
| [7 · Referencia completa](07-referencia.md) | Todas las funciones con sus firmas y opciones |

## Las tres reglas de oro

1. **Unidades en milímetros, eje Z hacia arriba.** El grid del viewport es el plano XY (el "suelo"); una celda pequeña son 10 mm.
2. **El programa debe terminar llamando a `render(solido)` exactamente una vez.** Lo que le pases a `render()` es la pieza que se muestra y se exporta.
3. **Es JavaScript de verdad** (modo estricto): puedes usar `const`, funciones, bucles, `Math`, `map`… Todo lo que ayude a describir la pieza. No hay `import`, ni red, ni acceso a archivos, y la ejecución se corta a los 5 segundos.

## El modelo mínimo

```js
render(box(20, 20, 20));
```

Un cubo de 20 mm centrado en el origen. A partir de aquí, todo es combinar.

## Dos formas de trabajar (y una tercera: mezclarlas)

- **Escribir código** en el editor de la derecha: la pieza se actualiza medio segundo después de dejar de teclear. El editor autocompleta las funciones del DSL y marca los errores en su línea.
- **Pedírselo a Claude** en el chat de la izquierda: descríbelo en tu idioma («una placa de 80×50 con 4 taladros M4 en las esquinas») y Claude escribirá o modificará el código por ti.
- **Lo mejor: alternar.** Claude genera la base, tú retocas un parámetro a mano, y en la siguiente petición Claude parte de tu versión editada. El código es el punto de encuentro.

## Si algo falla

- El error aparece en un banner sobre el viewport y subrayado en rojo en la línea del editor. **La pieza anterior se conserva** — nunca te quedas con el viewport vacío.
- «El código debe terminar llamando a render(solido)»: te falta la llamada final.
- «El modelo resultante está vacío (0 triángulos)»: una `difference` se comió toda la pieza, o una `intersection` no interseca nada.
- Compilación cortada a los 5 s: casi siempre un bucle infinito, o un `setSegments` altísimo combinado con muchas booleanas.
