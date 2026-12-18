import { useState, useMemo, useRef, useEffect, Suspense } from 'react';
import { Canvas, useFrame, extend } from '@react-three/fiber';
import {
  OrbitControls,
  PerspectiveCamera,
  shaderMaterial,
  Float,
  Stars,
  Sparkles,
  useTexture
} from '@react-three/drei';
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing';
import * as THREE from 'three';
import { MathUtils } from 'three';
import * as random from 'maath/random';
import { GestureRecognizer, FilesetResolver, DrawingUtils } from "@mediapipe/tasks-vision";


// ===== Christmas Intro Animation: Magical Light Pen =====
function ChristmasIntro({ onComplete }: { onComplete: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const completeRef = useRef(onComplete);
  completeRef.current = onComplete;

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    let animationId = 0;
    let startTime = 0;
    let width = 0;
    let height = 0;
    let completed = false;

    const dust = Array.from({ length: 550 }, () => ({
      x: Math.random(),
      y: Math.random(),
      size: Math.random() * 2 + 0.3,
      speed: Math.random() * 0.15 + 0.03,
      phase: Math.random() * Math.PI * 2,
    }));

    const treeParticles = Array.from({ length: 5200 }, () => {
      const u = Math.random();
      const angle = u * Math.PI * 2 * 9;

      return {
        u,
        angle,
        offset: (Math.random() - 0.5) * 0.055,
        size: Math.random() * 1.5 + 0.3,
        phase: Math.random() * Math.PI * 2,
      };
    });

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = width * dpr;
      canvas.height = height * dpr;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    // 圣诞树螺旋轨迹
    const getTreePoint = (u: number) => {
      const angle = u * Math.PI * 2 * 9;
      const radius = width * 0.255 * u;

      return {
        x: width / 2 + Math.cos(angle) * radius,
        y: height * (0.19 + u * 0.56),
      };
    };

    const draw = (time: number) => {
      if (!startTime) startTime = time;

      const elapsed = time - startTime;
      const progress = Math.min(Math.max((elapsed - 1200) / 5500, 0), 1);

      // 背景光雾
      ctx.clearRect(0, 0, width, height);

      const bg = ctx.createRadialGradient(
        width / 2, height * 0.42, 0,
        width / 2, height * 0.42, height * 0.85
      );

      bg.addColorStop(0, '#49402D');
      bg.addColorStop(0.35, '#222333');
      bg.addColorStop(1, '#050817');

      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      // 金色顶部光雾
      const glow = ctx.createRadialGradient(
        width / 2, height * 0.05, 0,
        width / 2, height * 0.05, height * 0.7
      );

      glow.addColorStop(0, 'rgba(255,220,145,0.30)');
      glow.addColorStop(0.4, 'rgba(255,195,100,0.09)');
      glow.addColorStop(1, 'rgba(255,195,100,0)');

      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, width, height);

      // 四周漂浮的星尘
      dust.forEach((p) => {
        const twinkle = 0.3 + Math.sin(time * 0.001 * p.speed * 10 + p.phase) * 0.3;

        const x = p.x * width + Math.sin(time * 0.0003 + p.phase) * 12;
        const y = (p.y * height - time * p.speed * 0.012 + height) % height;

        ctx.fillStyle = `rgba(255,225,170,${Math.max(0.05, twinkle)})`;
        ctx.beginPath();
        ctx.arc(x, y, p.size, 0, Math.PI * 2);
        ctx.fill();
      });

      // 第一阶段：光子向中心汇聚
      if (elapsed < 1200) {
        const gather = Math.min(elapsed / 1200, 1);

        dust.forEach((p) => {
          const x = width / 2 + (p.x * width - width / 2) * (1 - gather * 0.45);
          const y = height * 0.22 + (p.y * height - height * 0.22) * (1 - gather * 0.45);

          ctx.fillStyle = `rgba(255,225,160,${gather * 0.5})`;
          ctx.beginPath();
          ctx.arc(x, y, p.size * 1.3, 0, Math.PI * 2);
          ctx.fill();
        });
      }

      // 第二阶段：光笔沿螺旋轨迹绘制圣诞树
      if (elapsed > 1200) {
        const drawProgress = progress;

        // 已经绘制完成的金色光轨
        ctx.save();
        ctx.beginPath();

        const steps = Math.floor(drawProgress * 1100);

        for (let i = 0; i <= steps; i++) {
          const point = getTreePoint(i / 1100);

          if (i === 0) {
            ctx.moveTo(point.x, point.y);
          } else {
            ctx.lineTo(point.x, point.y);
          }
        }

        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        // 外层光晕
        ctx.strokeStyle = 'rgba(255,195,90,0.25)';
        ctx.lineWidth = 7;
        ctx.shadowBlur = 24;
        ctx.shadowColor = '#FFD36A';
        ctx.stroke();

        // 内层明亮光丝
        ctx.strokeStyle = 'rgba(255,244,205,0.95)';
        ctx.lineWidth = 1.3;
        ctx.shadowBlur = 12;
        ctx.stroke();

        ctx.restore();

        // 树身粒子：跟随光笔逐渐出现
        treeParticles.forEach((p) => {
          if (p.u > drawProgress) return;

          const point = getTreePoint(p.u);

          const spread = width * p.offset * (0.3 + p.u);
          const x = point.x + Math.cos(p.angle + Math.PI / 2) * spread;
          const y = point.y + Math.sin(p.angle + Math.PI / 2) * spread;

          const twinkle = 0.55 + Math.sin(time * 0.004 + p.phase) * 0.4;

          ctx.fillStyle = `rgba(255,${205 + Math.floor(twinkle * 45)},${130 + Math.floor(twinkle * 100)},${twinkle})`;
          ctx.shadowBlur = 5 + twinkle * 8;
          ctx.shadowColor = '#FFD778';

          ctx.beginPath();
          ctx.arc(x, y, p.size, 0, Math.PI * 2);
          ctx.fill();
        });

        ctx.shadowBlur = 0;

        // 光笔笔尖：沿螺旋轨迹移动
        if (drawProgress < 1) {
          const tip = getTreePoint(drawProgress);

          const tipGlow = ctx.createRadialGradient(
            tip.x, tip.y, 0,
            tip.x, tip.y, 42
          );

          tipGlow.addColorStop(0, 'rgba(255,255,245,1)');
          tipGlow.addColorStop(0.12, 'rgba(255,230,165,0.9)');
          tipGlow.addColorStop(0.45, 'rgba(255,190,80,0.3)');
          tipGlow.addColorStop(1, 'rgba(255,190,80,0)');

          ctx.fillStyle = tipGlow;
          ctx.beginPath();
          ctx.arc(tip.x, tip.y, 42, 0, Math.PI * 2);
          ctx.fill();

          // 笔尖核心亮点
          ctx.fillStyle = '#FFFFFF';
          ctx.shadowBlur = 25;
          ctx.shadowColor = '#FFF1B0';
          ctx.beginPath();
          ctx.arc(tip.x, tip.y, 3.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.shadowBlur = 0;
        }

        // 第三阶段：树顶星星点亮
        if (drawProgress > 0.92) {
          const starAlpha = Math.min((drawProgress - 0.92) / 0.08, 1);
          const pulse = 0.8 + Math.sin(time * 0.006) * 0.2;

          ctx.globalAlpha = starAlpha * pulse;
          ctx.fillStyle = '#FFF5CC';
          ctx.shadowBlur = 35;
          ctx.shadowColor = '#FFD700';
          ctx.font = `${Math.max(22, width * 0.035)}px serif`;
          ctx.textAlign = 'center';
          ctx.fillText('✦', width / 2, height * 0.19);
          ctx.shadowBlur = 0;
          ctx.globalAlpha = 1;
        }
      }

      // 圣诞祝福文字
      ctx.save();
      ctx.textAlign = 'center';

      ctx.fillStyle = 'rgba(255,245,225,0.95)';
      ctx.shadowBlur = 12;
      ctx.shadowColor = '#FFD88A';
      ctx.font = `italic ${Math.max(22, width * 0.032)}px Georgia`;
      ctx.fillText('Merry Christmas YAO', width / 2, height * 0.89);

      ctx.restore();

      // 最后淡出
      if (elapsed > 8200) {
        const fade = Math.min((elapsed - 8200) / 1200, 1);

        ctx.fillStyle = `rgba(0,0,0,${fade})`;
        ctx.fillRect(0, 0, width, height);
      }

      if (elapsed < 9400) {
        animationId = requestAnimationFrame(draw);
      } else if (!completed) {
        completed = true;
        completeRef.current();
      }
    };

    animationId = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(animationId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 99999,
        background: '#050817',
        overflow: 'hidden',
      }}
    >
      <canvas
        ref={canvasRef}
        style={{
          width: '100%',
          height: '100%',
          display: 'block',
        }}
      />
    </div>
  );
}


// --- 动态生成照片列表 (top.jpg + 1.jpg 到 30.jpg) ---
