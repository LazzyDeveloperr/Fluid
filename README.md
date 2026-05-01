# Liquid Distortion Image Plane

A visually stunning Liquid Distortion Image Plane component built with React, Three.js, and React Three Fiber. The application features a full-screen image that behaves like a fluid surface, reacting to user interactions such as mouse movement and clicks with smooth, realistic ripples.

## Features

- **Fluid Hover Effect**: Moving your cursor across the screen creates continuous dynamic ripples and gentle waves in the liquid texture.
- **Click Interaction**: Clicking anywhere on the screen generates expanding ring waves that fade out naturally over time. They behave like realistic water drops splashing from the clicked location. 
- **Cinematic Shader Magic**: Custom GLSL vertex and fragment shaders power the realistic fluid math, rendering chromatic aberration, depth attenuation, and complex wave summation at 60FPS.
- **Aggressive & Minimal UI**: The UI features an immense, bold typography overlay mapping cleanly with "mix-blend-overlay", giving it an aggressive yet minimal Apple/Stripe-like modern visual aesthetic.

## Tech Stack

- **React 19**
- **Three.js**
- **React Three Fiber** (`@react-three/fiber`)
- **Drei** (`@react-three/drei`)
- **Tailwind CSS v4**
- **Vite**

## Architecture

- `src/App.tsx`: Main layout, minimalist UI (Navbar, huge display text) and composition wrapper for the 3D scene.
- `src/components/Scene.tsx`: Sets up the `@react-three/fiber` `<Canvas>` wrapper.
- `src/components/LiquidPlane.tsx`: The core of the magic. This implements the 3D `<planeGeometry>` with a `<shaderMaterial>`. The fragment shader (GLSL) keeps track of maximum ripples arrays across both hover movements and click locations to distort the UVs, resulting in a wave-like refractive liquid appearance.

## Scripts

- **`npm run dev`**: Starts the development server.
- **`npm run build`**: Builds the application for production.
- **`npm run lint`**: Lints the codebase using ESLint and TypeScript checks.
