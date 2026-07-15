# 6 · Recetas y buenas prácticas

Patrones que aparecen en casi todas las piezas reales. Copiables tal cual.

## Parametriza siempre

Las medidas importantes, como `const` con nombre al principio. Es la diferencia entre "una pieza" y "una familia de piezas":

```js
// —— Parámetros ——
const ancho = 80, fondo = 50, grosor = 6;
const taladroM3 = 3.4 / 2;      // radio del pasante M3
const margenBorde = 8;

// —— Modelo ——
const placa = box(ancho, fondo, grosor).translate(0, 0, grosor / 2);
const dx = ancho / 2 - margenBorde, dy = fondo / 2 - margenBorde;
const taladros = [[-dx, -dy], [dx, -dy], [-dx, dy], [dx, dy]]
  .map(([x, y]) => cylinder(taladroM3, grosor * 4).translate(x, y, 0));
render(difference(placa, ...taladros));
```

Bonus: al pedirle cambios a Claude, respetará y reutilizará tus parámetros.

## Taladros métricos (impresión 3D)

| Tornillo | Pasante ø | Para roscar ø | Cabeza cilíndrica (DIN 912) ø×alto |
|---|---|---|---|
| M3 | 3.4 | 2.5 | 6.0 × 3.0 |
| M4 | 4.5 | 3.3 | 7.5 × 4.0 |
| M5 | 5.5 | 4.2 | 9.0 × 5.0 |

Recuerda: las funciones piden **radio**, así que radio = ø/2.

```js
// Placa de 6 mm con un taladro M3 cuya cabeza queda embutida (allen DIN 912)
const grosor = 6;
const placa = box(30, 30, grosor, { center: false }).translate(-15, -15, 0);
const corteM3 = union(
  cylinder(1.7, grosor * 4),                                  // pasante ø3.4
  cylinder(3.1, 3, { center: false }).translate(0, 0, grosor - 3) // cajeado ø6.2×3 en la cara superior
);
render(difference(placa, corteM3));
```

Para tornillo de cabeza cónica (avellanado), el cajeado es un cono: `cylinder(3.2, 2, { r2: 1.7, center: false })` colocado enrasado con la cara superior.

## Tolerancias y encajes

El plástico impreso "engorda": deja **holgura** entre piezas que deben encajar.

| Encaje | Holgura por lado |
|---|---|
| Deslizante suelto (tapa que entra fácil) | 0.3–0.4 mm |
| Ajustado (encaje a presión suave) | 0.15–0.25 mm |
| Prensado (no se vuelve a sacar) | 0.05–0.1 mm |

```js
const holgura = 0.25;
const eje = cylinder(4, 30);
const cojinete = difference(cylinder(8, 10), cylinder(4 + holgura, 12));
```

## Patrón lineal y patrón circular

```js
// Lineal: n ranuras a lo largo de X
const n = 8, paso = 9;
const ranuras = Array.from({ length: n }, (_, i) =>
  box(4, 30, 20).translate((i - (n - 1) / 2) * paso, 0, 0)
);
render(difference(box(80, 40, 6), ...ranuras));
```

```js
// Circular: m taladros sobre un círculo de radio R
const m = 6, R = 22;
const circulo = Array.from({ length: m }, (_, i) =>
  cylinder(2.25, 20)
    .translate(R, 0, 0)
    .rotate(0, 0, (i * 360) / m)   // translate y DESPUÉS rotate = orbitar
);
render(difference(cylinder(30, 6), ...circulo));
```

## Varias piezas en una impresión

`render()` acepta un único sólido, pero una unión de piezas **separadas entre sí** se imprime como piezas independientes:

```js
const caja = difference(
  box(40, 30, 20, { center: false }),
  box(36, 26, 19, { center: false }).translate(2, 2, 2)
);
const tapa = box(40, 30, 3, { center: false });
render(union(caja, tapa.translate(55, 0, 0))); // tapa separada 15 mm en la cama
```

## Redondear siluetas (el "fillet" del pobre)

No hay fillet 3D de aristas (limitación del CSG por mallas), pero sí dos sustitutos muy efectivos:

1. **Esquinas verticales**: dibuja el contorno en 2D, redondéalo con `offset` doble y extruye — [capítulo 3](03-perfiles-2d.md).
2. **Formas exteriores blandas**: `hull` de cilindros/esferas en las esquinas:

```js
const r = 6, w = 70, d = 45, h = 8;
const esquina = cylinder(r, h, { center: false });
const placaRedondeada = hull(
  esquina.translate(-w / 2 + r, -d / 2 + r, 0),
  esquina.translate(w / 2 - r, -d / 2 + r, 0),
  esquina.translate(-w / 2 + r, d / 2 - r, 0),
  esquina.translate(w / 2 - r, d / 2 - r, 0)
);
render(placaRedondeada);
```

## Checklist antes de exportar

- [ ] ¿La pieza está **apoyada en Z=0** (o donde te convenga para el slicer)?
- [ ] ¿Los agujeros **atraviesan de verdad** (cortes más largos que la pieza)?
- [ ] ¿Holguras puestas donde algo encaja con algo?
- [ ] ¿`setSegments(64)` o más para que las curvas salgan finas?
- [ ] Ctrl+E → STL → visor del slicer: ¿una sola pieza estanca, tamaño en mm correcto?

→ Siguiente: [7 · Referencia completa](07-referencia.md)
