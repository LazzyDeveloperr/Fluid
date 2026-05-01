import { Canvas } from '@react-three/fiber';
import { Suspense } from 'react';
import LiquidPlane from './LiquidPlane';

interface SceneProps {
  imageUrl: string;
}

export default function Scene({ imageUrl }: SceneProps) {
  return (
    <div className="absolute inset-0 z-0 bg-black">
      <Canvas dpr={[1, 2]} camera={{ position: [0, 0, 5], fov: 75 }}>
        <Suspense fallback={null}>
          <LiquidPlane imageUrl={imageUrl} />
        </Suspense>
      </Canvas>
    </div>
  );
}
