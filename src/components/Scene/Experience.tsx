
import { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import CoffeeShop from './CoffeeBreak';

export default function Experience() {
  return (
    <Canvas
      camera={{
        position: [5, 4, 7],
        fov: 45,
        near: 0.1,
        far: 1000,
      }}
    >
      <color attach="background" args={['#d9c6ad']} />

      <ambientLight intensity={1.5} />

      <directionalLight
        position={[5, 8, 5]}
        intensity={2}
      />

      <Suspense fallback={null}>
        <CoffeeShop />
      </Suspense>

      <OrbitControls
        makeDefault
        enableDamping
        minDistance={2}
        maxDistance={15}
      />
    </Canvas>
  );
}
