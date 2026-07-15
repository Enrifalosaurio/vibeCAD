# 3 · Perfiles 2D → sólidos

Para formas que no salen de cajas y cilindros, el camino es: **dibujar un perfil plano** y convertirlo en sólido **extruyéndolo** (`extrude`) o **revolucionándolo** (`revolve`). Es la técnica más potente del DSL.

## Dibujar perfiles

### `circle(r)` y `square(w, d?)`

```js
const disco = circle(15);        // círculo de radio 15
const rect = square(30, 20);     // rectángulo 30×20, centrado
const cuadrado = square(25);     // 25×25
```

Ambos centrados en el origen por defecto (`square` acepta `{ center: false }`).

### `polygon(puntos)`

Un contorno cerrado a partir de vértices `[x, y]`, **en sentido antihorario**, mínimo 3:

```js
// Triángulo rectángulo
const triangulo = polygon([[0, 0], [30, 0], [0, 20]]);

// Perfil en L
const perfilL = polygon([[0, 0], [40, 0], [40, 8], [8, 8], [8, 30], [0, 30]]);
```

Como es JavaScript, puedes **generar** los puntos:

```js
// Hexágono regular de radio 10 (antihorario)
const hexagono = polygon(
  Array.from({ length: 6 }, (_, i) => {
    const a = (i * Math.PI) / 3;
    return [10 * Math.cos(a), 10 * Math.sin(a)];
  })
);
render(hexagono.extrude(5));
```

### `offset(perfil, delta, opciones?)`

Engorda (`delta > 0`) o adelgaza (`delta < 0`) un perfil. Perfecto para redondear esquinas o crear paredes:

```js
// Rectángulo con esquinas redondeadas: encoger y volver a crecer con unión redonda
const redondeado = offset(offset(square(60, 40), -5), 5);
render(redondeado.extrude(6));
```

Opciones: `joinType: 'round' | 'square' | 'miter'` (por defecto `'round'`) y `segments`.

## `extrude(perfil, altura, opciones?)`

Levanta el perfil en Z, **desde z=0 hacia arriba** (al contrario que las primitivas, aquí `center` es `false` por defecto — las piezas extruidas nacen apoyadas en el suelo).

```js
const perfilL = polygon([[0, 0], [40, 0], [40, 8], [8, 8], [8, 30], [0, 30]]);
render(perfilL.extrude(25));        // o extrude(perfilL, 25) — son equivalentes
```

| Opción | Por defecto | Efecto |
|---|---|---|
| `twist` | `0` | Giro total en grados de la cara superior respecto a la base |
| `scaleTop` | `1` | Escala de la cara superior (`0` = termina en punta) |
| `divisions` | auto | Subdivisiones intermedias (se calculan solas al usar `twist`) |
| `center` | `false` | `true`: centrada en Z |

```js
// Torre helicoidal: cuadrado girado 180° al subir
render(square(20).extrude(60, { twist: 180 }));
```

```js
// Pirámide de base cuadrada
render(square(30).extrude(25, { scaleTop: 0 }));
```

```js
// Macetero cónico: hexágono que se ensancha, vaciado por dentro
const hexagono = polygon(
  Array.from({ length: 6 }, (_, i) => {
    const a = (i * Math.PI) / 3;
    return [20 * Math.cos(a), 20 * Math.sin(a)];
  })
);
const exterior = hexagono.extrude(40, { scaleTop: 1.6 });
const interior = offset(hexagono, -2).extrude(40, { scaleTop: 1.6 }).translate(0, 0, 2.5);
render(difference(exterior, interior));
```

## `revolve(perfil, opciones?)`

Gira el perfil alrededor del **eje Z**. El perfil debe estar dibujado en `x ≥ 0` (piensa en él como la sección derecha de la pieza vista de frente).

```js
// Pomo torneado: la silueta se dibuja una vez, la revolución hace el resto
const perfil = polygon([
  [0, 0], [12, 0], [14, 3], [9, 8], [8, 22], [11, 26], [10, 30], [0, 30]
]);
render(revolve(perfil, { segments: 96 }));
```

| Opción | Por defecto | Efecto |
|---|---|---|
| `angle` | `360` | Grados de revolución (menos de 360 = sector) |
| `segments` | global | Resolución de la revolución |

```js
// Toro (donut): un círculo desplazado del eje y revolucionado
render(circle(4).translate(15, 0).revolve({ segments: 96 }));
```

```js
// Embudo seccionado para ver el interior
const seccion = polygon([[10, 0], [12, 0], [12, 8], [30, 28], [30, 32], [28, 32], [10, 12]]);
render(revolve(seccion, { angle: 270 }));
```

## Métodos de los perfiles

Los perfiles también se transforman y encadenan (en 2D) antes de convertirse en sólidos:

```js
perfil.translate(x, y)      // desplazar en el plano
perfil.rotate(grados)       // rotar alrededor del origen
perfil.scale(sx, sy?)       // escalar
perfil.offset(delta, opts)  // engordar/adelgazar
perfil.extrude(h, opts)     // → sólido
perfil.revolve(opts)        // → sólido
```

→ Siguiente: [4 · Transformaciones](04-transformaciones.md)
