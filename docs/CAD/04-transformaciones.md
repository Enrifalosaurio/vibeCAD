# 4 · Transformaciones

Mover, rotar, escalar y reflejar sólidos. Cada transformación **devuelve un sólido nuevo** (el original no cambia), así que se encadenan con naturalidad.

## Dos sintaxis equivalentes

```js
// Como método encadenado (recomendada: se lee de izquierda a derecha)
const pieza = box(20).translate(30, 0, 0).rotate(0, 0, 45);

// Como función libre (útil al aplicar la misma transformación en un map)
const pieza2 = rotate([0, 0, 45], translate([30, 0, 0], box(20)));
```

## `translate` — desplazar

```js
solido.translate(x, y, z)      // también .translate([x, y, z])
```

```js
const placa = box(60, 40, 6).translate(0, 0, 3);   // apoyar en el suelo
const torre = cylinder(8, 30, { center: false }).translate(20, 10, 6); // encima de la placa
render(union(placa, torre));
```

## `rotate` — rotar (en grados)

```js
solido.rotate(rx, ry, rz)
```

Rota alrededor del origen, en grados, aplicando **primero X, luego Y, luego Z** (ejes fijos). Para la mayoría de piezas rotarás sobre un solo eje cada vez y no notarás el orden.

```js
// Cilindro tumbado a lo largo de X
render(cylinder(5, 40).rotate(0, 90, 0));
```

```js
// Rampa: caja inclinada 30° sobre Y
render(box(40, 20, 4).rotate(0, -30, 0).translate(0, 0, 12));
```

Como rota alrededor del origen, **el orden translate/rotate importa**:

```js
box(10).rotate(0, 0, 45).translate(30, 0, 0)  // gira en el sitio, luego se aleja
box(10).translate(30, 0, 0).rotate(0, 0, 45)  // orbita alrededor del origen
```

El segundo patrón es justo lo que quieres para patrones circulares (capítulo 6).

## `scale` — escalar

```js
solido.scale(s)             // uniforme
solido.scale(sx, sy, sz)    // por eje
```

```js
// Elipsoide: esfera achatada
render(sphere(15).scale(1, 0.6, 0.4));
```

Escalar también multiplica la distancia al origen: escala antes de colocar, o asume que la pieza "se aleja".

## `mirror` — reflejar

```js
solido.mirror([nx, ny, nz])   // espejo respecto al plano (por el origen) con esa normal
```

La pareja `pieza + espejo` es la forma canónica de construir piezas simétricas dibujando solo la mitad:

```js
// Soporte simétrico: se diseña la mitad derecha y se refleja
const mitad = union(
  box(30, 8, 6, { center: false }),
  polygon([[0, 0], [12, 0], [0, 12]]).extrude(8).rotate(90, 0, 0).translate(0, 8, 6)
);
render(union(mitad, mitad.mirror([1, 0, 0])));
```

## Atajos booleanos encadenables

Los sólidos tienen además `.union()`, `.subtract()` e `.intersect()`, que a veces leen mejor:

```js
render(
  box(60, 40, 8)
    .subtract(cylinder(4, 30))
    .union(sphere(8).translate(-20, 0, 8))
);
```

→ Siguiente: [5 · Operaciones booleanas](05-booleanas.md)
