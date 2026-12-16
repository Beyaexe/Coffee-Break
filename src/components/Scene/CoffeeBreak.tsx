
import { useGLTF } from '@react-three/drei';

export default function CoffeeBreak() {
  const { scene } = useGLTF('/models/coffee-break.glb');

  return <primitive object={scene} />;
}

useGLTF.preload('/models/coffee-break.glb');
