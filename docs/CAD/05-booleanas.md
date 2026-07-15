# 5 · Operaciones booleanas

El corazón del CAD por código: combinar sólidos sumándolos, restándolos o intersecándolos. En vibeCAD las booleanas son **siempre robustas** (motor manifold): el resultado es una malla estanca válida para imprimir, sin importar cuántas encadenes.

## `union(a, b, ...)` — sumar

Funde varios sólidos en uno. Acepta los que quieras, y `...` de un array:

```js
const cuerpo = union(
  box(60, 40, 6).translate(0, 0, 3),
  cylinder(10, 30, { center: false }),
  sphere(10).translate(0, 0, 30)
);
render(cuerpo);
```

No pasa nada si las piezas se solapan (de hecho, **deben** solaparse un poco para que la unión sea un sólido continuo y no dos piezas que solo se tocan en una cara).

## `difference(base, ...cortes)` — restar

Quita al primer argumento todos los demás. La herramienta de hacer agujeros, cajeados y vaciados:

```js
const placa = box(60, 40, 8);
const agujero = cylinder(4, 20);           // más alto que la placa: corte pasante limpio
const cajeado = box(30, 20, 5).translate(0, 0, 4);  // rebaje en la cara superior
render(difference(placa, agujero, cajeado));
```

**Regla práctica**: los cortes siempre un poco más grandes que lo que atraviesan (agujeros más largos, cajas de vaciado que sobresalen 1 mm). Evita caras coplanarias justas y hace el resultado visualmente inequívoco.

```js
// Tubo = cilindro menos cilindro
const tubo = difference(cylinder(12, 40), cylinder(9, 42));
render(tubo);
```

## `intersection(a, b, ...)` — lo común

Se queda solo con el volumen compartido. Menos frecuente, pero insustituible para recortar una forma con otra:

```js
// Lente/pastilla: la zona común de dos esferas
render(intersection(sphere(20).translate(0, 0, 8), sphere(20).translate(0, 0, -8)));
```

```js
// "Dado" clásico: cubo suavizado por una esfera
render(intersection(box(30), sphere(20)));
```

## `hull(a, b, ...)` — envolvente convexa

Envuelve los sólidos dados con la menor "piel" convexa posible, como un film tensado. Es el truco estrella para formas orgánicas y redondeadas:

```js
// Placa con extremos redondeados (píldora): hull de dos cilindros
const pildora = hull(
  cylinder(10, 6, { center: false }).translate(-25, 0, 0),
  cylinder(10, 6, { center: false }).translate(25, 0, 0)
);
render(pildora);
```

```js
// Pata de mueble: de base ancha cuadrada a punta circular
render(hull(
  box(30, 30, 2).translate(0, 0, 1),
  cylinder(6, 2).translate(0, 0, 60)
));
```

`hull` rellena cualquier concavidad — si tu forma tiene entrantes, aplícalo por tramos y une los resultados.

## Componer con JavaScript

Las booleanas variádicas + arrays de JS son la combinación que escala:

```js
const placa = box(80, 50, 6);
const posiciones = [[-32, -17], [32, -17], [-32, 17], [32, 17]];
const taladros = posiciones.map(([x, y]) => cylinder(2.25, 20).translate(x, y, 0));
render(difference(placa, ...taladros));
```

→ Siguiente: [6 · Recetas y buenas prácticas](06-recetas.md)
