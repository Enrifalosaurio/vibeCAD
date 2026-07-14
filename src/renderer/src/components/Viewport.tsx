import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { Canvas } from '@react-three/fiber'
import { OrbitControls, Grid, Edges } from '@react-three/drei'
import { useAppStore } from '../store/appStore'

/**
 * Viewport 3D con convención CAD: eje Z hacia arriba, unidades en mm.
 * Renderiza la última malla compilada con éxito; si la compilación actual
 * falla, la malla anterior se mantiene y se muestra un banner de error.
 */

function ModelMesh(): React.JSX.Element | null {
  const meshData = useAppStore((s) => s.meshData)

  const geometry = useMemo(() => {
    if (!meshData) return null
    const indexed = new THREE.BufferGeometry()
    indexed.setAttribute('position', new THREE.BufferAttribute(meshData.positions, 3))
    indexed.setIndex(new THREE.BufferAttribute(meshData.indices, 1))
    // Des-indexar antes de calcular normales → una normal por cara
    // (sombreado plano, el aspecto correcto para piezas CAD)
    const flat = indexed.toNonIndexed()
    flat.computeVertexNormals()
    indexed.dispose()
    return flat
  }, [meshData])

  useEffect(() => {
    return () => geometry?.dispose()
  }, [geometry])

  if (!geometry) return null
  return (
    <mesh geometry={geometry}>
      <meshStandardMaterial color="#b9b6ae" metalness={0.05} roughness={0.65} />
      <Edges threshold={30} color="#55524c" />
    </mesh>
  )
}

function StudioLighting(): React.JSX.Element {
  return (
    <>
      <hemisphereLight args={['#ffffff', '#8a8a85', 0.9]} position={[0, 0, 1]} />
      <directionalLight position={[120, -80, 160]} intensity={1.1} />
      <directionalLight position={[-100, 60, 40]} intensity={0.35} />
    </>
  )
}

function StatusOverlays(): React.JSX.Element {
  const stats = useAppStore((s) => s.stats)
  const compileError = useAppStore((s) => s.compileError)
  const isCompiling = useAppStore((s) => s.isCompiling)

  return (
    <>
      {compileError && (
        <div className="viewport-error" role="alert">
          <strong>Error{compileError.line !== undefined ? ` (línea ${compileError.line})` : ''}:</strong>{' '}
          {compileError.message}
        </div>
      )}
      {stats && (
        <div className="viewport-stats">
          {isCompiling ? 'compilando… · ' : ''}
          {stats.triangles.toLocaleString('es')} triángulos · {stats.ms} ms
        </div>
      )}
    </>
  )
}

export default function Viewport(): React.JSX.Element {
  return (
    <main className="panel viewport-panel">
      <div className="viewport-canvas">
        <Canvas
          gl={{ antialias: true, alpha: true }}
          camera={{ position: [110, -110, 80], up: [0, 0, 1], fov: 40, near: 0.1, far: 5000 }}
        >
          <StudioLighting />
          <ModelMesh />
          {/* La Grid de drei vive en el plano XZ; se rota para dejarla en XY (suelo CAD) */}
          <Grid
            rotation={[Math.PI / 2, 0, 0]}
            infiniteGrid
            cellSize={10}
            sectionSize={50}
            cellColor="#9a978f"
            sectionColor="#7a776f"
            fadeDistance={600}
            fadeStrength={1.5}
          />
          <OrbitControls makeDefault dampingFactor={0.12} />
        </Canvas>
      </div>
      <StatusOverlays />
      <div className="viewport-hint">arrastra para orbitar · rueda para zoom · clic dcho. para desplazar</div>
    </main>
  )
}
