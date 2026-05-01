/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import Scene from './components/Scene';

export default function App() {
  return (
    <main className="relative w-full h-screen overflow-hidden bg-black text-white font-sans selection:bg-cyan-500/30">
      {/* 3D Liquid Distortion Background */}
      <Scene imageUrl="https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=2564&auto=format&fit=crop" />

      {/* Hero UI Overlay */}
      <div className="relative z-10 flex flex-col items-center justify-center h-full max-w-7xl mx-auto px-6 text-center pointer-events-none">
        
        {/* Top Nav placeholder */}
        <nav className="absolute top-0 w-full flex justify-between items-center py-8 px-10 pointer-events-auto">
          <div className="text-xl font-medium tracking-tight">LiquidOS</div>
          <div className="flex gap-6 text-sm font-medium text-white/70">
            <a href="#" className="hover:text-white transition-colors">Features</a>
            <a href="#" className="hover:text-white transition-colors">Design</a>
            <a href="#" className="hover:text-white transition-colors">Vision</a>
          </div>
        </nav>

        {/* Content */}
        <div className="animate-in fade-in slide-in-from-bottom-8 duration-1000 fill-mode-both ease-out delay-300 pointer-events-none select-none">
          <h1 className="text-[20vw] font-black tracking-tighter leading-none text-white uppercase opacity-90 mix-blend-overlay">
            FLUID
          </h1>
        </div>
      </div>
    </main>
  );
}
