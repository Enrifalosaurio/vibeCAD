# 2 · Primitivas 3D

Las tres piezas básicas de construcción. Todas devuelven un **sólido** que puedes transformar, combinar y finalmente pasar a `render()`.

## `box(w, d?, h?, opciones?)`

Caja de `w × d × h` mm (X × Y × Z). Si omites `d` y `h`, se usa `w` para todo (un cubo).

```js
render(box(60, 40, 8));    // placa de 60×40×8 centrada; box(40) sería un cubo de 40
```

| Opción | Por defecto | Efecto |
|---|---|---|
| `center` | `true` | `true`: centrada en el origen. `false`: una esquina en el origen, creciendo hacia +X, +Y, +Z |

```js
// Apoyada en el suelo con la esquina en el origen:
render(box(60, 40, 8, { center: false }));
```

```js
// Apoyada en el suelo pero centrada en XY (lo más habitual):
render(box(60, 40, 8).translate(0, 0, 4));
```

## `cylinder(r, h, opciones?)`

Cilindro de radio `r` y altura `h`, con el eje en Z.

```js
render(cylinder(10, 30)); // radio 10, alto 30, centrado en Z
```

| Opción | Por defecto | Efecto |
|---|---|---|
| `r2` | `= r` | Radio de la cara superior: distinto de `r` crea un **cono truncado**; `0`, un cono completo |
| `segments` | global (48) | Facetas de esta pieza (ver `setSegments` abajo) |
| `center` | `true` | `false`: la base en Z=0, creciendo hacia arriba |

```js
render(cylinder(10, 25, { r2: 0, center: false }));   // cono apoyado en el suelo
```

```js
render(cylinder(6, 10, { r2: 8, center: false }));    // tronco que se ensancha
```

Usos típicos: taladros (restándolo), ejes, torretas, avellanados (con `r2`).

## `sphere(r, opciones?)`

Esfera de radio `r` centrada en el origen. Acepta `segments`.

```js
render(sphere(15));
```

Truco: media esfera = intersección con una caja, o diferencia:

```js
// Cúpula: media esfera apoyada en el suelo
const cupula = difference(sphere(15), box(40, 40, 40).translate(0, 0, -20));
render(cupula);
```

## Resolución de las curvas: `setSegments(n)`

Cilindros y esferas se aproximan con caras planas. `setSegments` fija cuántas (por defecto **48**; mínimo 3):

```js
setSegments(96);           // curvas más finas para toda la pieza
render(cylinder(20, 5));
```

- Para **exportar a impresión 3D**, 64–96 va sobrado en piezas pequeñas.
- Valores bajos son un recurso estético: `cylinder(10, 5, { segments: 6 })` es un **prisma hexagonal** perfecto para tuercas.
- Valores muy altos + muchas booleanas = compilaciones lentas. Sube la resolución al final, cuando la pieza ya está diseñada.

```js
// Tuerca rápida: prisma hexagonal con agujero
const cuerpo = cylinder(8, 5, { segments: 6 });
render(difference(cuerpo, cylinder(2.1, 12)));
```

→ Siguiente: [3 · Perfiles 2D](03-perfiles-2d.md)
