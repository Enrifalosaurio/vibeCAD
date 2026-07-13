import { Canvas } from '@react-three/fiber'
import { OrbitControls, Grid, Edges } from '@react-three/drei'

/**
 * Viewport 3D con convención CAD: eje Z hacia arriba, unidades en mm.
 * M1: renderiza una pieza de prueba hardcodeada. En M2 el mesh vendrá del
 * worker de compilación (manifold-3d).
 */

/** Pieza de prueba: base 60×40×10 apoyada sobre el plano XY. */
function PlaceholderPart(): React.JSX.Element {
  return (
    <mesh position={[0, 0, 5]}>
      <boxGeometry args={[60, 40, 10]} />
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

export default function Viewport(): React.JSX.Element {
  return (
    <main className="panel viewport-panel">
      <div className="viewport-canvas">
        <Canvas
          gl={{ antialias: true, alpha: true }}
          camera={{ position: [110, -110, 80], up: [0, 0, 1], fov: 40, near: 0.1, far: 5000 }}
        >
          <StudioLighting />
          <PlaceholderPart />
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
      <div className="viewport-hint">arrastra para orbitar · rueda para zoom · clic dcho. para desplazar</div>
    </main>
  )
}
