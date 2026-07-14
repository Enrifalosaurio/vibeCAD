/**
 * DSL paramétrico de vibeCAD sobre manifold-3d.
 *
 * Cada compilación crea una sesión aislada (`createDslSession`) que:
 *  - expone las funciones del DSL para inyectarlas en el código del usuario,
 *  - registra todos los objetos WASM creados para liberarlos al final
 *    (los objetos de manifold requieren .delete() manual),
 *  - captura el sólido pasado a render() como resultado.
 *
 * `DSL_REFERENCE` documenta esta misma API y se incluirá tal cual en el
 * system prompt de Claude (M4): una única fuente de verdad.
 */
import type { CrossSection, JoinType, Manifold, ManifoldToplevel } from 'manifold-3d'

type Deletable = { delete: () => void }

const DEFAULT_SEGMENTS = 48

/** Nombres inyectados en el ámbito del código del usuario (orden estable). */
export const DSL_NAMES = [
  'box',
  'cylinder',
  'sphere',
  'circle',
  'square',
  'polygon',
  'offset',
  'extrude',
  'revolve',
  'union',
  'difference',
  'intersection',
  'hull',
  'translate',
  'rotate',
  'scale',
  'mirror',
  'setSegments',
  'render'
] as const

interface NumOpts {
  [key: string]: unknown
}

function num(fn: string, param: string, v: unknown): number {
  if (typeof v !== 'number' || !Number.isFinite(v)) {
    throw new TypeError(`${fn}(): el parámetro '${param}' debe ser un número finito`)
  }
  return v
}

function vec3(fn: string, param: string, v: unknown): [number, number, number] {
  if (!Array.isArray(v) || v.length !== 3) {
    throw new TypeError(`${fn}(): '${param}' debe ser un array [x, y, z]`)
  }
  return [num(fn, `${param}[0]`, v[0]), num(fn, `${param}[1]`, v[1]), num(fn, `${param}[2]`, v[2])]
}

export interface DslSession {
  /** Funciones a inyectar en el código del usuario, indexadas por DSL_NAMES. */
  api: Record<(typeof DSL_NAMES)[number], unknown>
  /** Manifold final pasado a render(). Lanza si render() no se llamó o el resultado es vacío. */
  getResult: () => Manifold
  /** Libera todos los objetos WASM creados durante la sesión. */
  cleanup: () => void
}

export function createDslSession(M: ManifoldToplevel): DslSession {
  const registry: Deletable[] = []
  let rendered: Solid | null = null

  M.resetToCircularDefaults()
  M.setCircularSegments(DEFAULT_SEGMENTS)

  function track<T extends Deletable>(obj: T): T {
    registry.push(obj)
    return obj
  }

  /** Sólido 3D encadenable. Envuelve un Manifold inmutable. */
  class Solid {
    readonly _m: Manifold
    constructor(m: Manifold) {
      this._m = track(m)
    }
    translate(x: number | number[], y = 0, z = 0): Solid {
      const v = Array.isArray(x) ? vec3('translate', 'v', x) : [num('translate', 'x', x), num('translate', 'y', y), num('translate', 'z', z)]
      return new Solid(this._m.translate(v as [number, number, number]))
    }
    rotate(x: number | number[], y = 0, z = 0): Solid {
      const v = Array.isArray(x) ? vec3('rotate', 'v', x) : [num('rotate', 'x', x), num('rotate', 'y', y), num('rotate', 'z', z)]
      return new Solid(this._m.rotate(v as [number, number, number]))
    }
    scale(x: number | number[], y?: number, z?: number): Solid {
      if (Array.isArray(x)) return new Solid(this._m.scale(vec3('scale', 'v', x)))
      const sx = num('scale', 'x', x)
      if (y === undefined) return new Solid(this._m.scale(sx))
      return new Solid(this._m.scale([sx, num('scale', 'y', y), num('scale', 'z', z ?? 1)]))
    }
    mirror(normal: number[]): Solid {
      return new Solid(this._m.mirror(vec3('mirror', 'normal', normal)))
    }
    union(...others: Solid[]): Solid {
      return union(this, ...others)
    }
    subtract(...others: Solid[]): Solid {
      return difference(this, ...others)
    }
    intersect(...others: Solid[]): Solid {
      return intersection(this, ...others)
    }
  }

  /** Perfil 2D encadenable. Envuelve una CrossSection. */
  class Shape {
    readonly _cs: CrossSection
    constructor(cs: CrossSection) {
      this._cs = track(cs)
    }
    translate(x: number, y = 0): Shape {
      return new Shape(this._cs.translate([num('translate', 'x', x), num('translate', 'y', y)]))
    }
    rotate(degrees: number): Shape {
      return new Shape(this._cs.rotate(num('rotate', 'degrees', degrees)))
    }
    scale(x: number, y?: number): Shape {
      return new Shape(this._cs.scale([num('scale', 'x', x), num('scale', 'y', y ?? x)]))
    }
    offset(delta: number, opts?: NumOpts): Shape {
      return offset(this, delta, opts)
    }
    extrude(height: number, opts?: NumOpts): Solid {
      return extrude(this, height, opts)
    }
    revolve(opts?: NumOpts): Solid {
      return revolve(this, opts)
    }
  }

  function expectSolid(fn: string, v: unknown, param = 'solid'): Solid {
    if (!(v instanceof Solid)) {
      throw new TypeError(`${fn}(): '${param}' debe ser un sólido 3D (resultado de box, cylinder, union…)`)
    }
    return v
  }

  function expectShape(fn: string, v: unknown, param = 'shape'): Shape {
    if (!(v instanceof Shape)) {
      throw new TypeError(`${fn}(): '${param}' debe ser un perfil 2D (resultado de circle, square, polygon…)`)
    }
    return v
  }

  /* ---- Primitivas 3D ---- */

  function box(w: number, d?: number, h?: number, opts: NumOpts = {}): Solid {
    const wd = num('box', 'w', w)
    const dd = d === undefined ? wd : num('box', 'd', d)
    const hd = h === undefined ? wd : num('box', 'h', h)
    const center = opts.center !== false
    return new Solid(M.Manifold.cube([wd, dd, hd], center))
  }

  function cylinder(r: number, h: number, opts: NumOpts = {}): Solid {
    const rr = num('cylinder', 'r', r)
    const hh = num('cylinder', 'h', h)
    const r2 = opts.r2 === undefined ? rr : num('cylinder', 'r2', opts.r2)
    const segments = opts.segments === undefined ? 0 : num('cylinder', 'segments', opts.segments)
    const center = opts.center !== false
    return new Solid(M.Manifold.cylinder(hh, rr, r2, segments, center))
  }

  function sphere(r: number, opts: NumOpts = {}): Solid {
    const segments = opts.segments === undefined ? 0 : num('sphere', 'segments', opts.segments)
    return new Solid(M.Manifold.sphere(num('sphere', 'r', r), segments))
  }

  /* ---- Perfiles 2D ---- */

  function circle(r: number, opts: NumOpts = {}): Shape {
    const segments = opts.segments === undefined ? 0 : num('circle', 'segments', opts.segments)
    return new Shape(M.CrossSection.circle(num('circle', 'r', r), segments))
  }

  function square(w: number, d?: number, opts: NumOpts = {}): Shape {
    const wd = num('square', 'w', w)
    const dd = d === undefined ? wd : num('square', 'd', d)
    const center = opts.center !== false
    return new Shape(M.CrossSection.square([wd, dd], center))
  }

  function polygon(points: unknown): Shape {
    if (!Array.isArray(points) || points.length < 3) {
      throw new TypeError('polygon(): se esperan al menos 3 puntos [[x,y], ...]')
    }
    const contour = points.map((p, i) => {
      if (!Array.isArray(p) || p.length !== 2) {
        throw new TypeError(`polygon(): el punto ${i} debe ser [x, y]`)
      }
      return [num('polygon', `points[${i}][0]`, p[0]), num('polygon', `points[${i}][1]`, p[1])] as [number, number]
    })
    return new Shape(M.CrossSection.ofPolygons([contour]))
  }

  function offset(shape: Shape, delta: number, opts: NumOpts = {}): Shape {
    const s = expectShape('offset', shape)
    const joinRaw = typeof opts.joinType === 'string' ? opts.joinType.toLowerCase() : 'round'
    const joinType: JoinType = joinRaw === 'square' ? 'Square' : joinRaw === 'miter' ? 'Miter' : 'Round'
    const segments = opts.segments === undefined ? 0 : num('offset', 'segments', opts.segments)
    return new Shape(s._cs.offset(num('offset', 'delta', delta), joinType, 2, segments))
  }

  /* ---- 2D → 3D ---- */

  function extrude(shape: Shape, height: number, opts: NumOpts = {}): Solid {
    const s = expectShape('extrude', shape)
    const h = num('extrude', 'height', height)
    const twist = opts.twist === undefined ? 0 : num('extrude', 'twist', opts.twist)
    const scaleTop = opts.scaleTop === undefined ? 1 : num('extrude', 'scaleTop', opts.scaleTop)
    // Con giro hacen falta subdivisiones intermedias para que la torsión sea suave
    const divisions =
      opts.divisions !== undefined
        ? num('extrude', 'divisions', opts.divisions)
        : twist !== 0
          ? Math.max(2, Math.ceil(Math.abs(twist) / 10))
          : 0
    const center = opts.center === true
    return new Solid(M.Manifold.extrude(s._cs, h, divisions, twist, scaleTop, center))
  }

  function revolve(shape: Shape, opts: NumOpts = {}): Solid {
    const s = expectShape('revolve', shape)
    const angle = opts.angle === undefined ? 360 : num('revolve', 'angle', opts.angle)
    const segments = opts.segments === undefined ? 0 : num('revolve', 'segments', opts.segments)
    return new Solid(M.Manifold.revolve(s._cs, segments, angle))
  }

  /* ---- Booleanas ---- */

  function union(...solids: Solid[]): Solid {
    if (solids.length === 0) throw new TypeError('union(): se necesita al menos un sólido')
    solids.forEach((s, i) => expectSolid('union', s, `arg${i}`))
    if (solids.length === 1) return solids[0]
    return new Solid(M.Manifold.union(solids.map((s) => s._m)))
  }

  function difference(base: Solid, ...cuts: Solid[]): Solid {
    expectSolid('difference', base, 'base')
    if (cuts.length === 0) return base
    cuts.forEach((s, i) => expectSolid('difference', s, `cut${i}`))
    return new Solid(M.Manifold.difference([base._m, ...cuts.map((s) => s._m)]))
  }

  function intersection(...solids: Solid[]): Solid {
    if (solids.length === 0) throw new TypeError('intersection(): se necesita al menos un sólido')
    solids.forEach((s, i) => expectSolid('intersection', s, `arg${i}`))
    if (solids.length === 1) return solids[0]
    return new Solid(M.Manifold.intersection(solids.map((s) => s._m)))
  }

  function hull(...solids: Solid[]): Solid {
    if (solids.length === 0) throw new TypeError('hull(): se necesita al menos un sólido')
    solids.forEach((s, i) => expectSolid('hull', s, `arg${i}`))
    return new Solid(M.Manifold.hull(solids.map((s) => s._m)))
  }

  /* ---- Transformaciones libres (equivalentes a los métodos) ---- */

  function translateFree(v: number[], solid: Solid): Solid {
    return expectSolid('translate', solid).translate(vec3('translate', 'v', v))
  }
  function rotateFree(v: number[], solid: Solid): Solid {
    return expectSolid('rotate', solid).rotate(vec3('rotate', 'v', v))
  }
  function scaleFree(v: number[] | number, solid: Solid): Solid {
    return expectSolid('scale', solid).scale(v as number)
  }
  function mirrorFree(normal: number[], solid: Solid): Solid {
    return expectSolid('mirror', solid).mirror(normal)
  }

  /* ---- Globales ---- */

  function setSegments(n: number): void {
    M.setCircularSegments(Math.max(3, Math.round(num('setSegments', 'n', n))))
  }

  function render(solid: unknown): void {
    if (rendered !== null) throw new Error('render() solo puede llamarse una vez')
    rendered = expectSolid('render', solid)
  }

  return {
    api: {
      box,
      cylinder,
      sphere,
      circle,
      square,
      polygon,
      offset,
      extrude,
      revolve,
      union,
      difference,
      intersection,
      hull,
      translate: translateFree,
      rotate: rotateFree,
      scale: scaleFree,
      mirror: mirrorFree,
      setSegments,
      render
    },
    getResult: () => {
      if (rendered === null) {
        throw new Error('El código debe terminar llamando a render(solido) exactamente una vez')
      }
      if (rendered._m.numTri() === 0) {
        throw new Error('El modelo resultante está vacío (0 triángulos): revisa las operaciones booleanas')
      }
      return rendered._m
    },
    cleanup: () => {
      for (const obj of registry) {
        try {
          obj.delete()
        } catch {
          // ya liberado por manifold (p. ej. consumido por una boolean); ignorar
        }
      }
      registry.length = 0
      rendered = null
    }
  }
}

/**
 * Referencia del DSL en markdown. Es la documentación que verá Claude en su
 * system prompt (M4): debe mantenerse sincronizada con la implementación.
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
