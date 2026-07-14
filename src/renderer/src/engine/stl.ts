/**
 * Escritor de STL binario a partir de una malla indexada.
 * Formato: cabecera de 80 bytes + uint32 nº triángulos + por triángulo:
 * normal (3×f32) + 3 vértices (3×f32) + uint16 de atributos. Little-endian.
 */
import type { MeshData } from '@shared/types'

export function meshToBinaryStl(mesh: MeshData, name = 'vibeCAD'): ArrayBuffer {
  const { positions, indices } = mesh
  const triCount = indices.length / 3
  const buffer = new ArrayBuffer(84 + triCount * 50)
  const view = new DataView(buffer)

  const header = new TextEncoder().encode(`${name} (binary STL, mm)`)
  new Uint8Array(buffer, 0, 80).set(header.subarray(0, 80))
  view.setUint32(80, triCount, true)

  let offset = 84
  for (let t = 0; t < triCount; t++) {
    const i0 = indices[t * 3] * 3
    const i1 = indices[t * 3 + 1] * 3
    const i2 = indices[t * 3 + 2] * 3

    // Normal de cara: (v1-v0) × (v2-v0), normalizada
    const ax = positions[i1] - positions[i0]
    const ay = positions[i1 + 1] - positions[i0 + 1]
    const az = positions[i1 + 2] - positions[i0 + 2]
    const bx = positions[i2] - positions[i0]
    const by = positions[i2 + 1] - positions[i0 + 1]
    const bz = positions[i2 + 2] - positions[i0 + 2]
    let nx = ay * bz - az * by
    let ny = az * bx - ax * bz
    let nz = ax * by - ay * bx
    const len = Math.hypot(nx, ny, nz)
    if (len > 0) {
      nx /= len
      ny /= len
      nz /= len
    }

    view.setFloat32(offset, nx, true)
    view.setFloat32(offset + 4, ny, true)
    view.setFloat32(offset + 8, nz, true)
    offset += 12
    for (const idx of [i0, i1, i2]) {
      view.setFloat32(offset, positions[idx], true)
      view.setFloat32(offset + 4, positions[idx + 1], true)
      view.setFloat32(offset + 8, positions[idx + 2], true)
      offset += 12
    }
    view.setUint16(offset, 0, true)
    offset += 2
  }

  return buffer
}
