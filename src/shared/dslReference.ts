/**
 * Referencia del DSL en markdown. Va tal cual en el system prompt de Claude
 * (main/claude.ts) y documenta la API que implementa renderer/engine/dsl.ts —
 * mantener las tres piezas sincronizadas (incluido el .d.ts de monaco/setup.ts).
 */
export const DSL_REFERENCE = `## Referencia del DSL de vibeCAD

Unidades en **mm**, eje **Z hacia arriba**. El programa es JavaScript estricto y debe terminar llamando **render(solido)** exactamente una vez.

### Primitivas 3D (centradas en el origen por defecto)
- \`box(w, d?, h?, {center=true})\` — caja de w×d×h (si se omiten, d=h=w)
- \`cylinder(r, h, {r2, segments, center=true})\` — cilindro; \`r2\` distinto crea un cono/tronco
- \`sphere(r, {segments})\`

### Perfiles 2D
- \`circle(r, {segments})\`, \`square(w, d?, {center=true})\`, \`polygon([[x,y], ...])\` (mínimo 3 puntos, sentido antihorario)
- \`offset(shape, delta, {joinType: 'round'|'square'|'miter', segments})\` — expande (+) o contrae (−) un perfil

### De 2D a 3D
- \`extrude(shape, height, {twist=0, scaleTop=1, divisions, center=false})\` — extrusión en Z desde z=0; \`twist\` en grados, \`scaleTop\` escala la cara superior
- \`revolve(shape, {angle=360, segments})\` — revolución alrededor del eje Z; el perfil debe estar en x ≥ 0

### Booleanas (variádicas)
- \`union(a, b, ...)\`, \`difference(base, ...cortes)\`, \`intersection(a, b, ...)\`, \`hull(a, b, ...)\` (envolvente convexa)

### Transformaciones
Como método encadenable o función libre; rotaciones en grados alrededor de X, Y, Z:
- \`solido.translate(x, y, z)\` / \`translate([x,y,z], solido)\`
- \`solido.rotate(rx, ry, rz)\` / \`rotate([rx,ry,rz], solido)\`
- \`solido.scale(s)\` o \`solido.scale(sx, sy, sz)\` / \`scale(s, solido)\`
- \`solido.mirror([nx,ny,nz])\` — espejo respecto al plano de normal dada
- Los perfiles 2D tienen \`.translate(x,y)\`, \`.rotate(deg)\`, \`.scale(sx, sy?)\`, \`.offset(delta, opts)\`, \`.extrude(h, opts)\`, \`.revolve(opts)\`
- Atajos booleanos: \`a.union(b)\`, \`a.subtract(b)\`, \`a.intersect(b)\`

### Globales
- \`setSegments(n)\` — resolución de las curvas (por defecto 48; como $fn de OpenSCAD)
- \`render(solido)\` — obligatorio, una sola vez, al final

### Ejemplo
\`\`\`js
// Placa 60×40×6 con 4 taladros M3 (ø3.4) y una torre cilíndrica
const placa = box(60, 40, 6);
const taladro = cylinder(1.7, 20);
const taladros = [-25, 25].flatMap((x) => [-15, 15].map((y) => taladro.translate(x, y, 0)));
const torre = cylinder(8, 20, { r2: 6 }).translate(0, 0, 3);
render(difference(union(placa, torre), ...taladros));
\`\`\`
`
