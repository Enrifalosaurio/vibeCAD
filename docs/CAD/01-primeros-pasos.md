# 1 · Primeros pasos

## La interfaz

vibeCAD tiene tres paneles (los laterales se pueden redimensionar arrastrando los separadores, u ocultar con ✕ o desde el toolbar):

```
┌─────────┬──────────────────────┬─────────────┐
│  Chat   │      Viewport 3D     │   Código    │
│ (Claude)│  orbitar: arrastrar  │  (Monaco)   │
│         │  zoom: rueda         │             │
│         │  desplazar: clic dcho│             │
└─────────┴──────────────────────┴─────────────┘
```

- **Código** (derecha): el programa del modelo. Al editar, recompila solo. Zoom del texto con Ctrl+rueda o los botones A−/A+.
- **Viewport** (centro): la pieza compilada, con el contador de triángulos y el tiempo de compilación arriba a la derecha.
- **Chat** (izquierda): Claude, que edita el mismo código que tú ves.
- **Toolbar**: abrir/guardar proyecto (`.vibecad`), exportar STL, deshacer/rehacer *versiones compiladas* (Ctrl+Z fuera del editor retrocede a la última versión que compiló bien; dentro del editor es el undo normal de texto).

## Tu primer modelo, paso a paso

Borra el contenido del editor y ve pegando cada versión:

**1. Una base:**

```js
const base = box(60, 40, 8);
render(base);
```

`box(60, 40, 8)` es una caja de 60 mm (X) × 40 mm (Y) × 8 mm (Z), **centrada en el origen**: se extiende de −30 a +30 en X y de −4 a +4 en Z (la mitad queda "bajo el suelo" del grid — es normal).

**2. Apóyala en el suelo:**

```js
const base = box(60, 40, 8).translate(0, 0, 4);
render(base);
```

Subirla la mitad de su altura la deja apoyada en Z=0. (Alternativa: `box(60, 40, 8, { center: false })` la crea ya desde el origen hacia arriba, pero con la esquina en el origen en vez del centro.)

**3. Hazle un agujero:**

```js
const base = box(60, 40, 8).translate(0, 0, 4);
const taladro = cylinder(4, 30); // radio 4, alto 30 — más largo que la pieza a propósito
render(difference(base, taladro));
```

`difference(A, B)` resta B de A. El cilindro es más alto que la placa para que el corte la atraviese limpiamente — truco que usarás siempre.

**4. Parametriza:**

```js
const ancho = 60, fondo = 40, grosor = 8, radioAgujero = 4;

const base = box(ancho, fondo, grosor).translate(0, 0, grosor / 2);
const taladro = cylinder(radioAgujero, grosor * 4);
render(difference(base, taladro));
```

Con las medidas como `const` arriba, cambiar la pieza es cambiar un número. Claude también trabaja así, y así os entendéis mejor.

## El ciclo con Claude

Prueba a escribir en el chat: *«añade un taladro igual en cada esquina, a 8 mm de los bordes»*. Verás que Claude:

1. llama a su herramienta de edición con el programa completo nuevo,
2. la app lo compila al instante (si hay un error, Claude lo ve con su línea y lo corrige solo),
3. el editor y el viewport se actualizan.

El código resultante es tuyo: edítalo, y la próxima petición al chat partirá de tu versión.

## Guardar y exportar

- **Ctrl+S** guarda un proyecto `.vibecad` (código + conversación). **Ctrl+O** lo reabre.
- **Ctrl+E** exporta el STL binario de la última pieza compilada, listo para el slicer (las mallas de vibeCAD son siempre estancas/watertight).

→ Siguiente: [2 · Primitivas 3D](02-primitivas.md)
