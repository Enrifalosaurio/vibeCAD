# 7 · Referencia completa del DSL

Unidades en **mm**, eje **Z hacia arriba**, ángulos en **grados**. El programa es JavaScript en modo estricto y debe terminar llamando a `render(solido)` exactamente una vez. Sin `import`, sin red, sin archivos; timeout de 5 s.

## Primitivas 3D → `Solid`

| Función | Opciones (por defecto) | Descripción |
|---|---|---|
| `box(w, d?, h?, opts?)` | `center: true` | Caja w×d×h; si se omiten, `d = h = w`. `center: false` → esquina en el origen, crece hacia +X+Y+Z |
| `cylinder(r, h, opts?)` | `r2: r`, `segments`, `center: true` | Cilindro de eje Z. `r2` ≠ `r` → cono/tronco. `center: false` → base en z=0 |
| `sphere(r, opts?)` | `segments` | Esfera centrada en el origen |

## Perfiles 2D → `Shape`

| Función | Opciones (por defecto) | Descripción |
|---|---|---|
| `circle(r, opts?)` | `segments` | Círculo centrado |
| `square(w, d?, opts?)` | `center: true` | Rectángulo w×d (si se omite, `d = w`) |
| `polygon(puntos)` | — | Contorno cerrado de `[x, y]`, mínimo 3 puntos, **sentido antihorario** |
| `offset(shape, delta, opts?)` | `joinType: 'round'` (`'square'`, `'miter'`), `segments` | Engorda (+) o adelgaza (−) el perfil |

## 2D → 3D

| Función | Opciones (por defecto) | Descripción |
|---|---|---|
| `extrude(shape, h, opts?)` | `twist: 0`, `scaleTop: 1`, `divisions: auto`, `center: false` | Extrusión en Z **desde z=0**. `twist` en grados; `scaleTop: 0` termina en punta |
| `revolve(shape, opts?)` | `angle: 360`, `segments` | Revolución alrededor del eje Z; el perfil debe estar en x ≥ 0 |

## Booleanas (variádicas) → `Solid`

| Función | Descripción |
|---|---|
| `union(a, b, ...)` | Suma de todos los sólidos |
| `difference(base, ...cortes)` | La base menos todos los cortes |
| `intersection(a, b, ...)` | Solo el volumen común |
| `hull(a, b, ...)` | Envolvente convexa de todos |

Aceptan expandir arrays: `difference(placa, ...taladros)`.

## Transformaciones

Como **método** (devuelve un sólido/perfil nuevo) o como **función libre** equivalente:

| Método de `Solid` | Función libre | Notas |
|---|---|---|
| `.translate(x, y?, z?)` / `.translate([x,y,z])` | `translate([x,y,z], solido)` | Desplazamiento en mm |
| `.rotate(rx, ry?, rz?)` / `.rotate([rx,ry,rz])` | `rotate([rx,ry,rz], solido)` | Grados; alrededor del origen; orden X→Y→Z (ejes fijos) |
| `.scale(s)` / `.scale(sx, sy, sz?)` | `scale(s, solido)` | Uniforme o por eje |
| `.mirror([nx,ny,nz])` | `mirror([n], solido)` | Espejo respecto al plano por el origen con esa normal |
| `.union(...)` `.subtract(...)` `.intersect(...)` | — | Atajos booleanos encadenables |

| Método de `Shape` (2D) | Notas |
|---|---|
| `.translate(x, y?)` | En el plano |
| `.rotate(grados)` | Alrededor del origen |
| `.scale(sx, sy?)` | Si se omite, `sy = sx` |
| `.offset(delta, opts?)` | Igual que la función libre |
| `.extrude(h, opts?)` / `.revolve(opts?)` | Conversión a sólido |

## Globales

| Función | Descripción |
|---|---|
| `setSegments(n)` | Resolución de las curvas para lo que se cree después (por defecto **48**, mínimo 3). Equivale al `$fn` de OpenSCAD |
| `render(solido)` | **Obligatoria, una sola vez, al final.** Define la pieza que se muestra y exporta |

## Entorno de ejecución

- JavaScript estricto con la librería estándar (`Math`, `Array.from`, `map`, funciones, plantillas de string…).
- Sin `import`/`require`, sin `fetch`, sin DOM, sin acceso a archivos: el código corre aislado en un worker.
- **Timeout de 5 s**: si se excede (bucle infinito, resolución desorbitada), la compilación se cancela y se conserva la pieza anterior.
- Errores con número de línea, tanto en el editor (marker rojo) como en el banner del viewport. Claude recibe los mismos errores cuando es él quien edita, y se corrige solo.

## Mensajes de error frecuentes

| Mensaje | Causa típica |
|---|---|
| `El código debe terminar llamando a render(solido)…` | Falta `render()`, o el flujo no llegó a ejecutarlo |
| `render() solo puede llamarse una vez` | Dos llamadas a `render()` |
| `El modelo resultante está vacío (0 triángulos)` | Una `difference`/`intersection` eliminó todo el volumen |
| `X(): el parámetro 'y' debe ser un número finito` | Argumento no numérico (¿`undefined` por un typo en un parámetro?) |
| `polygon(): se esperan al menos 3 puntos [[x,y], ...]` | Contorno incompleto o puntos mal formados |
| `Tiempo de compilación excedido (5 s)` | Bucle infinito o pieza desmesurada |
