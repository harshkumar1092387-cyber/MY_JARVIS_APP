import React, { useEffect, useRef } from 'react';
import { OrbState } from '../types';

interface JarvisOrbProps {
  state: OrbState;
  volume?: number; // 0..100
  onClick?: () => void;
  size?: number;
  voiceModel?: string;
}

export const JarvisOrb: React.FC<JarvisOrbProps> = ({
  state,
  volume = 0,
  onClick,
  size = 280,
  voiceModel = 'fish_audio_neural',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let time = 0;

    // Internal fluid particles for the orb
    const fluidParticles = Array.from({ length: 60 }, () => ({
      x: (Math.random() - 0.5) * 2,
      y: (Math.random() - 0.5) * 2,
      z: Math.random() * 2 - 1,
      radius: Math.random() * 2.5 + 0.8,
      speedX: (Math.random() - 0.5) * 0.02,
      speedY: (Math.random() - 0.5) * 0.02,
      speedZ: (Math.random() - 0.5) * 0.02,
      phase: Math.random() * Math.PI * 2,
    }));

    // Outer ambient orbit particles
    const ambientParticles = Array.from({ length: 35 }, () => ({
      angle: Math.random() * Math.PI * 2,
      dist: Math.random() * (size * 0.42) + size * 0.22,
      radius: Math.random() * 1.5 + 0.5,
      speed: (Math.random() * 0.015 + 0.005) * (Math.random() > 0.5 ? 1 : -1),
      alpha: Math.random() * 0.6 + 0.2,
    }));

    const render = () => {
      ctx.clearRect(0, 0, size, size);
      const centerX = size / 2;
      const centerY = size / 2;
      const orbRadius = size * 0.32;

      time += state === 'thinking' ? 0.05 : state === 'speaking' ? 0.035 : 0.018;

      // Reactivity adjustments
      let reactiveScale = 1;
      if (state === 'listening') {
        reactiveScale = 1 + (volume / 100) * 0.18;
      } else if (state === 'speaking') {
        reactiveScale = 1 + Math.sin(time * 4) * 0.08;
      } else if (state === 'idle') {
        reactiveScale = 1 + Math.sin(time * 1.5) * 0.02;
      }

      const currentRadius = orbRadius * reactiveScale;

      // Color scheme based on state (Emerald/Turquoise/Cyan as shown in reference)
      let primaryCyan = 'rgba(20, 241, 196, 0.95)'; // Turquoise Emerald
      let secondaryCyan = 'rgba(6, 182, 212, 0.8)'; // Cyan
      let darkFluid = 'rgba(4, 47, 46, 0.9)'; // Deep Teal
      let glowColor = 'rgba(16, 185, 129, 0.35)'; // Emerald Glow

      if (state === 'thinking') {
        primaryCyan = 'rgba(168, 85, 247, 0.95)';
        secondaryCyan = 'rgba(129, 140, 248, 0.8)';
        darkFluid = 'rgba(58, 12, 115, 0.9)';
        glowColor = 'rgba(147, 51, 234, 0.35)';
      } else if (state === 'speaking') {
        primaryCyan = 'rgba(34, 211, 238, 0.98)';
        secondaryCyan = 'rgba(52, 211, 153, 0.85)';
        darkFluid = 'rgba(6, 78, 59, 0.9)';
        glowColor = 'rgba(34, 211, 238, 0.45)';
      }

      // 1. Ambient Outer Halo & Atmospheric Glow
      const haloGrad = ctx.createRadialGradient(
        centerX,
        centerY,
        currentRadius * 0.3,
        centerX,
        centerY,
        size * 0.48
      );
      haloGrad.addColorStop(0, glowColor);
      haloGrad.addColorStop(0.6, 'rgba(6, 182, 212, 0.08)');
      haloGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');

      ctx.fillStyle = haloGrad;
      ctx.beginPath();
      ctx.arc(centerX, centerY, size * 0.48, 0, Math.PI * 2);
      ctx.fill();

      // 2. Ambient Particles Orbiting
      ambientParticles.forEach((p) => {
        p.angle += p.speed;
        const px = centerX + Math.cos(p.angle) * p.dist;
        const py = centerY + Math.sin(p.angle) * p.dist * 0.85;

        ctx.fillStyle = 'rgba(52, 211, 153, 0.7)';
        ctx.globalAlpha = p.alpha * (Math.sin(time + p.angle) * 0.3 + 0.7);
        ctx.beginPath();
        ctx.arc(px, py, p.radius, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1.0;

      // 3. Deep Sphere Shadow/Base Glass Container
      ctx.save();
      ctx.beginPath();
      ctx.arc(centerX, centerY, currentRadius, 0, Math.PI * 2);
      ctx.clip();

      // Deep Glass Background Gradient
      const glassBg = ctx.createRadialGradient(
        centerX - currentRadius * 0.3,
        centerY - currentRadius * 0.3,
        0,
        centerX,
        centerY,
        currentRadius
      );
      glassBg.addColorStop(0, 'rgba(15, 118, 110, 0.4)');
      glassBg.addColorStop(0.6, darkFluid);
      glassBg.addColorStop(1, '#021213');

      ctx.fillStyle = glassBg;
      ctx.fillRect(centerX - currentRadius, centerY - currentRadius, currentRadius * 2, currentRadius * 2);

      // 4. Swirling Fluid Plasma Wave Layers (3D Perlin-like Sine Waves inside sphere)
      for (let wave = 0; wave < 4; wave++) {
        const waveAngle = time * (0.8 + wave * 0.3) + wave * 1.5;
        ctx.beginPath();

        const points: { x: number; y: number }[] = [];
        const resolution = 40;

        for (let i = 0; i <= resolution; i++) {
          const angle = (i / resolution) * Math.PI * 2;
          const noise =
            Math.sin(angle * 3 + waveAngle) * 12 +
            Math.cos(angle * 5 - waveAngle * 1.2) * 8 +
            Math.sin(time * 2 + wave) * 6;

          const r = currentRadius * (0.55 + wave * 0.12) + noise;
          const wx = centerX + Math.cos(angle) * r;
          const wy = centerY + Math.sin(angle) * r;

          if (i === 0) ctx.moveTo(wx, wy);
          else ctx.lineTo(wx, wy);
          points.push({ x: wx, y: wy });
        }
        ctx.closePath();

        const waveGrad = ctx.createRadialGradient(
          centerX + Math.cos(waveAngle) * 20,
          centerY + Math.sin(waveAngle) * 20,
          0,
          centerX,
          centerY,
          currentRadius
        );
        waveGrad.addColorStop(0, primaryCyan);
        waveGrad.addColorStop(0.5, secondaryCyan);
        waveGrad.addColorStop(1, 'rgba(4, 47, 46, 0)');

        ctx.fillStyle = waveGrad;
        ctx.globalAlpha = 0.45 - wave * 0.08;
        ctx.fill();
      }
      ctx.globalAlpha = 1.0;

      // 5. Floating Fluid Plasma Particles inside Glass
      fluidParticles.forEach((fp) => {
        fp.x += fp.speedX + Math.sin(time + fp.phase) * 0.005;
        fp.y += fp.speedY + Math.cos(time + fp.phase) * 0.005;

        // Wrap around sphere interior
        const distFromCenter = Math.sqrt(fp.x * fp.x + fp.y * fp.y);
        if (distFromCenter > 0.85) {
          fp.x *= -0.8;
          fp.y *= -0.8;
        }

        const px = centerX + fp.x * currentRadius * 0.85;
        const py = centerY + fp.y * currentRadius * 0.85;

        const pGrad = ctx.createRadialGradient(px, py, 0, px, py, fp.radius * 2);
        pGrad.addColorStop(0, '#FFFFFF');
        pGrad.addColorStop(0.4, primaryCyan);
        pGrad.addColorStop(1, 'rgba(6, 182, 212, 0)');

        ctx.fillStyle = pGrad;
        ctx.beginPath();
        ctx.arc(px, py, fp.radius * 2, 0, Math.PI * 2);
        ctx.fill();
      });

      // 6. Glass Refraction & Specular Highlights (Top Curved Shine + Rim Light)
      // Top Curved Specular Glare
      const topSpecGrad = ctx.createLinearGradient(
        centerX,
        centerY - currentRadius,
        centerX,
        centerY + currentRadius * 0.2
      );
      topSpecGrad.addColorStop(0, 'rgba(255, 255, 255, 0.75)');
      topSpecGrad.addColorStop(0.25, 'rgba(167, 243, 208, 0.35)');
      topSpecGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');

      ctx.fillStyle = topSpecGrad;
      ctx.beginPath();
      ctx.ellipse(
        centerX,
        centerY - currentRadius * 0.42,
        currentRadius * 0.72,
        currentRadius * 0.35,
        0,
        0,
        Math.PI * 2
      );
      ctx.fill();

      // Bottom Inner Rim Glow Reflection
      const bottomGlow = ctx.createRadialGradient(
        centerX,
        centerY + currentRadius * 0.7,
        0,
        centerX,
        centerY + currentRadius * 0.7,
        currentRadius * 0.6
      );
      bottomGlow.addColorStop(0, 'rgba(52, 211, 153, 0.6)');
      bottomGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');

      ctx.fillStyle = bottomGlow;
      ctx.beginPath();
      ctx.arc(centerX, centerY, currentRadius, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore(); // End Glass Sphere Clipping

      // 7. Outer 3D Glass Sphere Rim & Ring Accents
      ctx.save();
      ctx.strokeStyle = 'rgba(52, 211, 153, 0.8)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(centerX, centerY, currentRadius, 0, Math.PI * 2);
      ctx.stroke();

      // Outer Fine Sci-fi Orbit Grid Ring
      ctx.strokeStyle = 'rgba(6, 182, 212, 0.35)';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 12, 2, 12]);
      ctx.beginPath();
      ctx.arc(centerX, centerY, currentRadius * 1.22, time * 0.5, time * 0.5 + Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, [state, volume, size]);

  return (
    <div
      onClick={onClick}
      className="relative flex items-center justify-center cursor-pointer group select-none transition-transform duration-300 hover:scale-105 active:scale-95"
      title={
        state === 'listening'
          ? 'JARVIS is listening...'
          : state === 'speaking'
          ? 'Tap to pause JARVIS'
          : 'Tap to speak with JARVIS'
      }
    >
      <canvas
        ref={canvasRef}
        width={size}
        height={size}
        className="drop-shadow-[0_0_35px_rgba(16,185,129,0.4)]"
      />

      {/* State Text & JARVIS Voice Overlay */}
      <div className="absolute bottom-[-32px] flex items-center gap-2 px-3.5 py-1.2 rounded-full bg-[#030d0e]/90 border border-emerald-500/40 text-emerald-300 text-[10px] font-mono tracking-wider uppercase backdrop-blur-md shadow-2xl">
        <span
          className={`w-2 h-2 rounded-full ${
            state === 'listening'
              ? 'bg-cyan-400 animate-ping'
              : state === 'thinking'
              ? 'bg-purple-400 animate-pulse'
              : state === 'speaking'
              ? 'bg-emerald-400 animate-bounce'
              : 'bg-emerald-400'
          }`}
        />
        <span className="font-bold tracking-widest text-cyan-200">{state}</span>
        <span className="text-emerald-700">•</span>
        <span className="text-emerald-400/90 text-[9px] font-semibold">J.A.R.V.I.S VOICE</span>
      </div>
    </div>
  );
};
