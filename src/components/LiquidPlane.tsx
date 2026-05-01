import { useRef, useMemo, useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { useTexture } from '@react-three/drei';
import * as THREE from 'three';

const MAX_RIPPLES = 128; // Increased limits for continuous drops
const MAX_CLICKS = 10; // Clicks array size

const vertexShader = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const fragmentShader = `
  uniform sampler2D uTexture;
  
  uniform vec2 uRipples[MAX_RIPPLES];
  uniform float uRippleAges[MAX_RIPPLES];
  uniform float uRippleIntensities[MAX_RIPPLES];
  uniform int uRippleCount;
  
  uniform vec2 uClicks[MAX_CLICKS];
  uniform float uClickAges[MAX_CLICKS];
  
  uniform float uTime;
  uniform vec2 uResolution;
  uniform vec2 uImageResolution;
  uniform vec2 uMouse;

  varying vec2 vUv;

  void main() {
    // Background Cover Aspect Ratio
    vec2 s = uResolution;
    vec2 i = uImageResolution;
    float rs = s.x / s.y;
    float ri = i.x / i.y;
    vec2 newSize = rs < ri ? vec2(i.x * s.y / i.y, s.y) : vec2(s.x, i.y * s.x / i.x);
    vec2 offset = (rs < ri ? vec2((newSize.x - s.x) / 2.0, 0.0) : vec2(0.0, (newSize.y - s.y) / 2.0)) / newSize;
    vec2 uv = vUv * s / newSize + offset;

    // Aspect ratio for circular ripples
    vec2 aspect = vec2(rs, 1.0);

    vec2 uvOffset = vec2(0.0);
    
    // Idle ambient animation (breathing/waves)
    float idleWave = sin(vUv.x * 4.0 + uTime) * sin(vUv.y * 4.0 + uTime) * 0.005;
    uvOffset += idleWave;

    // -- HOVER RIPPLES --
    for (int j = 0; j < MAX_RIPPLES; j++) {
      if (j >= uRippleCount) break;

      vec2 ripplePos = uRipples[j];
      float age = uRippleAges[j];
      float intensity = uRippleIntensities[j];

      vec2 diff = (vUv - ripplePos) * aspect;
      float dist = length(diff);
      vec2 dir = dist > 0.0 ? normalize(diff) : vec2(0.0);

      // Ripple expanding radius
      float radius = age * 0.4;
      float distToRing = dist - radius;
      float envelope = exp(-pow(distToRing * 12.0, 2.0));
      float wave = sin(distToRing * 15.0);
      float fade = smoothstep(2.5, 0.0, age);

      uvOffset += dir * wave * envelope * fade * intensity * 0.015;
    }

    // -- CLICK RIPPLES --
    for (int k = 0; k < MAX_CLICKS; k++) {
      float age = uClickAges[k];
      if (age > 0.0 && age < 4.0) {
        vec2 clickPos = uClicks[k];
        vec2 diff = (vUv - clickPos) * aspect;
        float dist = length(diff);
        vec2 dir = dist > 0.0 ? normalize(diff) : vec2(0.0);

        // Click ripples expand wider and last longer
        float radius = age * 0.6;
        float distToRing = dist - radius;
        
        // Thicker envelope for a larger wave packet
        float envelope = exp(-pow(distToRing * 4.0, 2.0));
        
        // Multiple fast oscillating rings
        float wave = sin(distToRing * 40.0);
        float fade = smoothstep(4.0, 0.0, age);

        uvOffset += dir * wave * envelope * fade * 0.08; 
      }
    }

    // Add continuous gentle wave from current live mouse position
    vec2 mouseDiff = (vUv - uMouse) * aspect;
    float mouseDist = length(mouseDiff);
    vec2 mouseDir = mouseDist > 0.0 ? normalize(mouseDiff) : vec2(0.0);
    
    // Continuous wave expanding from mouse
    float continuousWave = sin(mouseDist * 30.0 - uTime * 3.0);
    float mouseEnvelope = exp(-pow(mouseDist * 2.5, 2.0)); // Soft falloff from mouse
    
    uvOffset += mouseDir * continuousWave * mouseEnvelope * 0.002;

    vec2 finalUv = uv + uvOffset;
    
    // Chromatic aberration (RGB shift based on displacement)
    float shift = length(uvOffset) * 0.15;
    vec4 texColorR = texture2D(uTexture, finalUv + vec2(shift, 0.0));
    vec4 texColorG = texture2D(uTexture, finalUv);
    vec4 texColorB = texture2D(uTexture, finalUv - vec2(shift, 0.0));

    // Slight darkening around ripples for depth
    float depth = length(uvOffset) * 1.0;

    gl_FragColor = vec4(texColorR.r - depth*0.1, texColorG.g - depth*0.1, texColorB.b, 1.0);
  }
`.replace(new RegExp("MAX_RIPPLES", "g"), MAX_RIPPLES.toString()).replace(new RegExp("MAX_CLICKS", "g"), MAX_CLICKS.toString());

type Ripple = {
  x: number;
  y: number;
  age: number;
  intensity: number;
};

type ClickRipple = {
  x: number;
  y: number;
  age: number;
};

interface LiquidPlaneProps {
  imageUrl: string;
}

export default function LiquidPlane({ imageUrl }: LiquidPlaneProps) {
  const { viewport, size, pointer } = useThree();
  const texture = useTexture(imageUrl);

  const materialRef = useRef<THREE.ShaderMaterial>(null);
  
  const ripples = useRef<Ripple[]>([]);
  const clickRipples = useRef<ClickRipple[]>([]);
  const lastPointer = useRef(new THREE.Vector2());
  const lastRippleTime = useRef(0);
  const isPointerActive = useRef(false);

  const uniforms = useMemo(
    () => ({
      uTexture: { value: texture },
      uResolution: { value: new THREE.Vector2(size.width, size.height) },
      uImageResolution: { value: new THREE.Vector2(1920, 1080) }, // Default fallback
      uTime: { value: 0 },
      uMouse: { value: new THREE.Vector2(0.5, 0.5) },
      uRipples: { value: Array(MAX_RIPPLES).fill(new THREE.Vector2(0, 0)) },
      uRippleAges: { value: Array(MAX_RIPPLES).fill(0) },
      uRippleIntensities: { value: Array(MAX_RIPPLES).fill(0) },
      uRippleCount: { value: 0 },
      uClicks: { value: Array(MAX_CLICKS).fill(new THREE.Vector2(0, 0)) },
      uClickAges: { value: Array(MAX_CLICKS).fill(0) },
    }),
    [texture, size.width, size.height]
  );

  useEffect(() => {
    if (texture && texture.image) {
      uniforms.uImageResolution.value.set(
        (texture.image as any).width || 1920,
        (texture.image as any).height || 1080
      );
    }
  }, [texture, uniforms]);

  useFrame((state, delta) => {
    if (!materialRef.current) return;

    // Time update
    materialRef.current.uniforms.uTime.value = state.clock.elapsedTime;
    
    // Convert R3F pointer (-1 to 1) to UV coordinates (0 to 1)
    const currentPointerRaw = new THREE.Vector2(
      (pointer.x + 1) / 2,
      (pointer.y + 1) / 2
    );

    // Update uMouse for continuous ambient active cursor ripple
    materialRef.current.uniforms.uMouse.value.copy(currentPointerRaw);

    // Calculate movement velocity
    const velocity = currentPointerRaw.distanceTo(lastPointer.current);
    const timeSinceLastRipple = state.clock.elapsedTime - lastRippleTime.current;
    
    // Determine pointer active state (heuristics)
    if (velocity > 0.001) {
      isPointerActive.current = true;
    }
    
    // Hover Ripples
    if (isPointerActive.current && ((velocity > 0.002 && timeSinceLastRipple > 0.02) || timeSinceLastRipple > 0.5)) {
      ripples.current.push({
        x: currentPointerRaw.x,
        y: currentPointerRaw.y, // Flipped Y for UV mapping
        age: 0,
        intensity: velocity > 0.01 ? Math.min(velocity * 5.0, 0.5) : 0.2, 
      });

      lastPointer.current.copy(currentPointerRaw);
      lastRippleTime.current = state.clock.elapsedTime;
    }

    // Update ages
    for (let i = 0; i < ripples.current.length; i++) {
      ripples.current[i].age += delta;
    }
    for (let i = 0; i < clickRipples.current.length; i++) {
      clickRipples.current[i].age += delta;
    }

    // Trim old ripples
    ripples.current = ripples.current
      .filter((r) => r.age < 2.5) // fade complete
      .slice(-MAX_RIPPLES);
      
    clickRipples.current = clickRipples.current
      .filter((r) => r.age < 4.0) // click ripple fade complete
      .slice(-MAX_CLICKS);

    // -- UNIFORM UPDATES --
    const uRipples = materialRef.current.uniforms.uRipples.value;
    const uRippleAges = materialRef.current.uniforms.uRippleAges.value;
    const uRippleIntensities = materialRef.current.uniforms.uRippleIntensities.value;

    for (let i = 0; i < MAX_RIPPLES; i++) {
      if (i < ripples.current.length) {
        const ripple = ripples.current[i];
        uRipples[i].set(ripple.x, ripple.y);
        uRippleAges[i] = ripple.age;
        uRippleIntensities[i] = ripple.intensity;
      } else {
        uRipples[i].set(0, 0);
        uRippleAges[i] = 0;
        uRippleIntensities[i] = 0;
      }
    }
    materialRef.current.uniforms.uRippleCount.value = ripples.current.length;

    const uClicks = materialRef.current.uniforms.uClicks.value;
    const uClickAges = materialRef.current.uniforms.uClickAges.value;
    
    for (let i = 0; i < MAX_CLICKS; i++) {
      if (i < clickRipples.current.length) {
        const click = clickRipples.current[i];
        uClicks[i].set(click.x, click.y);
        uClickAges[i] = click.age;
      } else {
        uClickAges[i] = 0;
      }
    }
  });

  const handleClick = (e: any) => {
    if (e.uv) {
      clickRipples.current.push({
        x: e.uv.x,
        y: e.uv.y,
        age: 0.01
      });
    }
  };

  return (
    <mesh scale={[viewport.width, viewport.height, 1]} onClick={handleClick}>
      <planeGeometry args={[1, 1, 32, 32]} />
      <shaderMaterial
        ref={materialRef}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        uniforms={uniforms}
        transparent={true}
      />
    </mesh>
  );
}
