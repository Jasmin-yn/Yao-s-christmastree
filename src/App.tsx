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
const TOTAL_NUMBERED_PHOTOS = 30;

const bodyPhotoPaths = [
  `${import.meta.env.BASE_URL}photos/top.jpg`,
  ...Array.from(
    { length: TOTAL_NUMBERED_PHOTOS },
    (_, i) => `${import.meta.env.BASE_URL}photos/${i + 1}.jpg`
  )
];

// --- 视觉配置 ---
const CONFIG = {
  colors: {
    emerald: '#004225', // 纯正祖母绿
    gold: '#FFD700',
    silver: '#ECEFF1',
    red: '#D32F2F',
    green: '#2E7D32',
    white: '#FFFFFF',   // 纯白色
    warmLight: '#FFD54F',
    lights: ['#FF0000', '#00FF00', '#0000FF', '#FFFF00'], // 彩灯
    // 拍立得边框颜色池 (复古柔和色系)
    borders: ['#FFFAF0', '#F0E68C', '#E6E6FA', '#FFB6C1', '#98FB98', '#87CEFA', '#FFDAB9'],
    // 圣诞元素颜色
    giftColors: ['#D32F2F', '#FFD700', '#1976D2', '#2E7D32'],
    candyColors: ['#FF0000', '#FFFFFF']
  },
  counts: {
    foliage: 15000,
    ornaments: 300,   // 拍立得照片数量
    elements: 200,    // 圣诞元素数量
    lights: 400       // 彩灯数量
  },
  tree: { height: 22, radius: 9 }, // 树体尺寸
  photos: {
    body: bodyPhotoPaths
  }
};

// --- Shader Material (Foliage) ---
const FoliageMaterial = shaderMaterial(
  { uTime: 0, uColor: new THREE.Color(CONFIG.colors.emerald), uProgress: 0 },
  `uniform float uTime; uniform float uProgress; attribute vec3 aTargetPos; attribute float aRandom;
  varying vec2 vUv; varying float vMix;
  float cubicInOut(float t) { return t < 0.5 ? 4.0 * t * t * t : 0.5 * pow(2.0 * t - 2.0, 3.0) + 1.0; }
  void main() {
    vUv = uv;
    vec3 noise = vec3(sin(uTime * 1.5 + position.x), cos(uTime + position.y), sin(uTime * 1.5 + position.z)) * 0.15;
    float t = cubicInOut(uProgress);
    vec3 finalPos = mix(position, aTargetPos + noise, t);
    vec4 mvPosition = modelViewMatrix * vec4(finalPos, 1.0);
    gl_PointSize = (60.0 * (1.0 + aRandom)) / -mvPosition.z;
    gl_Position = projectionMatrix * mvPosition;
    vMix = t;
  }`,
  `uniform vec3 uColor; varying float vMix;
  void main() {
    float r = distance(gl_PointCoord, vec2(0.5)); if (r > 0.5) discard;
    vec3 finalColor = mix(uColor * 0.3, uColor * 1.2, vMix);
    gl_FragColor = vec4(finalColor, 1.0);
  }`
);
extend({ FoliageMaterial });

// --- Helper: Tree Shape ---
const getTreePosition = () => {
  const h = CONFIG.tree.height; const rBase = CONFIG.tree.radius;
  const y = (Math.random() * h) - (h / 2); const normalizedY = (y + (h / 2)) / h;
  const currentRadius = rBase * (1 - normalizedY); const theta = Math.random() * Math.PI * 2;
  const r = Math.random() * currentRadius;
  return [r * Math.cos(theta), y, r * Math.sin(theta)];
};

// --- Component: Foliage ---
const Foliage = ({ state }: { state: 'CHAOS' | 'FORMED' }) => {
  const materialRef = useRef<any>(null);
  const { positions, targetPositions, randoms } = useMemo(() => {
    const count = CONFIG.counts.foliage;
    const positions = new Float32Array(count * 3); const targetPositions = new Float32Array(count * 3); const randoms = new Float32Array(count);
    const spherePoints = random.inSphere(new Float32Array(count * 3), { radius: 25 }) as Float32Array;
    for (let i = 0; i < count; i++) {
      positions[i * 3] = spherePoints[i * 3]; positions[i * 3 + 1] = spherePoints[i * 3 + 1]; positions[i * 3 + 2] = spherePoints[i * 3 + 2];
      const [tx, ty, tz] = getTreePosition();
      targetPositions[i * 3] = tx; targetPositions[i * 3 + 1] = ty; targetPositions[i * 3 + 2] = tz;
      randoms[i] = Math.random();
    }
    return { positions, targetPositions, randoms };
  }, []);
  useFrame((rootState, delta) => {
    if (materialRef.current) {
      materialRef.current.uTime = rootState.clock.elapsedTime;
      const targetProgress = state === 'FORMED' ? 1 : 0;
      materialRef.current.uProgress = MathUtils.damp(materialRef.current.uProgress, targetProgress, 1.5, delta);
    }
  });
  return (
    <points>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-aTargetPos" args={[targetPositions, 3]} />
        <bufferAttribute attach="attributes-aRandom" args={[randoms, 1]} />
      </bufferGeometry>
      {/* @ts-ignore */}
      <foliageMaterial ref={materialRef} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
    </points>
  );
};

// --- Component: Photo Ornaments (Double-Sided Polaroid) ---
const PhotoOrnaments = ({
  state,
  onPhotoClick
}: {
  state: 'CHAOS' | 'FORMED';
  onPhotoClick?: (textureIndex: number) => void;
}) => {
  const textures = useTexture(CONFIG.photos.body);
  const count = CONFIG.counts.ornaments;
  const groupRef = useRef<THREE.Group>(null);

  const borderGeometry = useMemo(() => new THREE.PlaneGeometry(1.2, 1.5), []);
  const photoGeometry = useMemo(() => new THREE.PlaneGeometry(1, 1), []);

  const data = useMemo(() => {
    return new Array(count).fill(0).map((_, i) => {
      const chaosPos = new THREE.Vector3((Math.random() - 0.5) * 70, (Math.random() - 0.5) * 70, (Math.random() - 0.5) * 70);
      const h = CONFIG.tree.height; const y = (Math.random() * h) - (h / 2);
      const rBase = CONFIG.tree.radius;
      const currentRadius = (rBase * (1 - (y + (h / 2)) / h)) + 0.5;
      const theta = Math.random() * Math.PI * 2;
      const targetPos = new THREE.Vector3(currentRadius * Math.cos(theta), y, currentRadius * Math.sin(theta));

      const isBig = Math.random() < 0.2;
      const baseScale = isBig ? 2.2 : 0.8 + Math.random() * 0.6;
      const weight = 0.8 + Math.random() * 1.2;
      const borderColor = CONFIG.colors.borders[Math.floor(Math.random() * CONFIG.colors.borders.length)];

      const rotationSpeed = {
        x: (Math.random() - 0.5) * 1.0,
        y: (Math.random() - 0.5) * 1.0,
        z: (Math.random() - 0.5) * 1.0
      };
      const chaosRotation = new THREE.Euler(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);

      return {
        chaosPos, targetPos, scale: baseScale, weight,
        textureIndex: i % textures.length,
        borderColor,
        currentPos: chaosPos.clone(),
        chaosRotation,
        rotationSpeed,
        wobbleOffset: Math.random() * 10,
        wobbleSpeed: 0.5 + Math.random() * 0.5
      };
    });
  }, [textures, count]);

  useFrame((stateObj, delta) => {
    if (!groupRef.current) return;
    const isFormed = state === 'FORMED';
    const time = stateObj.clock.elapsedTime;

    groupRef.current.children.forEach((group, i) => {
      const objData = data[i];
      const target = isFormed ? objData.targetPos : objData.chaosPos;

      objData.currentPos.lerp(target, delta * (isFormed ? 0.8 * objData.weight : 0.5));
      group.position.copy(objData.currentPos);

      if (isFormed) {
        const targetLookPos = new THREE.Vector3(group.position.x * 2, group.position.y + 0.5, group.position.z * 2);
        group.lookAt(targetLookPos);

        const wobbleX = Math.sin(time * objData.wobbleSpeed + objData.wobbleOffset) * 0.05;
        const wobbleZ = Math.cos(time * objData.wobbleSpeed * 0.8 + objData.wobbleOffset) * 0.05;
        group.rotation.x += wobbleX;
        group.rotation.z += wobbleZ;

      } else {
        group.rotation.x += delta * objData.rotationSpeed.x;
        group.rotation.y += delta * objData.rotationSpeed.y;
        group.rotation.z += delta * objData.rotationSpeed.z;
      }
    });
  });

  return (
    <group ref={groupRef}>
      {data.map((obj, i) => (
        <group
          key={i}
          scale={[obj.scale, obj.scale, obj.scale]}
          rotation={state === 'CHAOS' ? obj.chaosRotation : [0, 0, 0]}
          onClick={(e) => {
            e.stopPropagation();
            onPhotoClick?.(obj.textureIndex);
          }}
        >
          {/* 正面 */}
          <group position={[0, 0, 0.015]}>
            <mesh geometry={photoGeometry}>
              <meshStandardMaterial
                map={textures[obj.textureIndex]}
                roughness={0.5} metalness={0}
                emissive={CONFIG.colors.white} emissiveMap={textures[obj.textureIndex]} emissiveIntensity={1.0}
                side={THREE.FrontSide}
              />
            </mesh>
            <mesh geometry={borderGeometry} position={[0, -0.15, -0.01]}>
              <meshStandardMaterial color={obj.borderColor} roughness={0.9} metalness={0} side={THREE.FrontSide} />
            </mesh>
          </group>
          {/* 背面 */}
          <group position={[0, 0, -0.015]} rotation={[0, Math.PI, 0]}>
            <mesh geometry={photoGeometry}>
              <meshStandardMaterial
                map={textures[obj.textureIndex]}
                roughness={0.5} metalness={0}
                emissive={CONFIG.colors.white} emissiveMap={textures[obj.textureIndex]} emissiveIntensity={1.0}
                side={THREE.FrontSide}
              />
            </mesh>
            <mesh geometry={borderGeometry} position={[0, -0.15, -0.01]}>
              <meshStandardMaterial color={obj.borderColor} roughness={0.9} metalness={0} side={THREE.FrontSide} />
            </mesh>
          </group>
        </group>
      ))}
    </group>
  );
};

// --- Component: Christmas Elements ---
const ChristmasElements = ({ state }: { state: 'CHAOS' | 'FORMED' }) => {
  const count = CONFIG.counts.elements;
  const groupRef = useRef<THREE.Group>(null);

  const boxGeometry = useMemo(() => new THREE.BoxGeometry(0.8, 0.8, 0.8), []);
  const sphereGeometry = useMemo(() => new THREE.SphereGeometry(0.5, 16, 16), []);
  const caneGeometry = useMemo(() => new THREE.CylinderGeometry(0.15, 0.15, 1.2, 8), []);

  const data = useMemo(() => {
    return new Array(count).fill(0).map(() => {
      const chaosPos = new THREE.Vector3((Math.random() - 0.5) * 60, (Math.random() - 0.5) * 60, (Math.random() - 0.5) * 60);
      const h = CONFIG.tree.height;
      const y = (Math.random() * h) - (h / 2);
      const rBase = CONFIG.tree.radius;
      const currentRadius = (rBase * (1 - (y + (h / 2)) / h)) * 0.95;
      const theta = Math.random() * Math.PI * 2;

      const targetPos = new THREE.Vector3(currentRadius * Math.cos(theta), y, currentRadius * Math.sin(theta));

      const type = Math.floor(Math.random() * 3);
      let color; let scale = 1;
      if (type === 0) { color = CONFIG.colors.giftColors[Math.floor(Math.random() * CONFIG.colors.giftColors.length)]; scale = 0.8 + Math.random() * 0.4; }
      else if (type === 1) { color = CONFIG.colors.giftColors[Math.floor(Math.random() * CONFIG.colors.giftColors.length)]; scale = 0.6 + Math.random() * 0.4; }
      else { color = Math.random() > 0.5 ? CONFIG.colors.red : CONFIG.colors.white; scale = 0.7 + Math.random() * 0.3; }

      const rotationSpeed = { x: (Math.random() - 0.5) * 2.0, y: (Math.random() - 0.5) * 2.0, z: (Math.random() - 0.5) * 2.0 };
      return { type, chaosPos, targetPos, color, scale, currentPos: chaosPos.clone(), chaosRotation: new THREE.Euler(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI), rotationSpeed };
    });
  }, [boxGeometry, sphereGeometry, caneGeometry]);

  useFrame((_, delta) => {
    if (!groupRef.current) return;
    const isFormed = state === 'FORMED';
    groupRef.current.children.forEach((child, i) => {
      const mesh = child as THREE.Mesh;
      const objData = data[i];
      const target = isFormed ? objData.targetPos : objData.chaosPos;
      objData.currentPos.lerp(target, delta * 1.5);
      mesh.position.copy(objData.currentPos);
      mesh.rotation.x += delta * objData.rotationSpeed.x; mesh.rotation.y += delta * objData.rotationSpeed.y; mesh.rotation.z += delta * objData.rotationSpeed.z;
    });
  });

  return (
    <group ref={groupRef}>
      {data.map((obj, i) => {
        let geometry; if (obj.type === 0) geometry = boxGeometry; else if (obj.type === 1) geometry = sphereGeometry; else geometry = caneGeometry;
        return (<mesh key={i} scale={[obj.scale, obj.scale, obj.scale]} geometry={geometry} rotation={obj.chaosRotation}>
          <meshStandardMaterial color={obj.color} roughness={0.3} metalness={0.4} emissive={obj.color} emissiveIntensity={0.2} />
        </mesh>)
      })}
    </group>
  );
};

// --- Component: Fairy Lights ---
const FairyLights = ({ state }: { state: 'CHAOS' | 'FORMED' }) => {
  const count = CONFIG.counts.lights;
  const groupRef = useRef<THREE.Group>(null);
  const geometry = useMemo(() => new THREE.SphereGeometry(0.8, 8, 8), []);

  const data = useMemo(() => {
    return new Array(count).fill(0).map(() => {
      const chaosPos = new THREE.Vector3((Math.random() - 0.5) * 60, (Math.random() - 0.5) * 60, (Math.random() - 0.5) * 60);
      const h = CONFIG.tree.height; const y = (Math.random() * h) - (h / 2); const rBase = CONFIG.tree.radius;
      const currentRadius = (rBase * (1 - (y + (h / 2)) / h)) + 0.3; const theta = Math.random() * Math.PI * 2;
      const targetPos = new THREE.Vector3(currentRadius * Math.cos(theta), y, currentRadius * Math.sin(theta));
      const color = CONFIG.colors.lights[Math.floor(Math.random() * CONFIG.colors.lights.length)];
      const speed = 2 + Math.random() * 3;
      return { chaosPos, targetPos, color, speed, currentPos: chaosPos.clone(), timeOffset: Math.random() * 100 };
    });
  }, []);

  useFrame((stateObj, delta) => {
    if (!groupRef.current) return;
    const isFormed = state === 'FORMED';
    const time = stateObj.clock.elapsedTime;
    groupRef.current.children.forEach((child, i) => {
      const objData = data[i];
      const target = isFormed ? objData.targetPos : objData.chaosPos;
      objData.currentPos.lerp(target, delta * 2.0);
      const mesh = child as THREE.Mesh;
      mesh.position.copy(objData.currentPos);
      const intensity = (Math.sin(time * objData.speed + objData.timeOffset) + 1) / 2;
      if (mesh.material) { (mesh.material as THREE.MeshStandardMaterial).emissiveIntensity = isFormed ? 3 + intensity * 4 : 0; }
    });
  });

  return (
    <group ref={groupRef}>
      {data.map((obj, i) => (<mesh key={i} scale={[0.15, 0.15, 0.15]} geometry={geometry}>
        <meshStandardMaterial color={obj.color} emissive={obj.color} emissiveIntensity={0} toneMapped={false} />
      </mesh>))}
    </group>
  );
};

// --- Component: Top Star (No Photo, Pure Gold 3D Star) ---
const TopStar = ({ state }: { state: 'CHAOS' | 'FORMED' }) => {
  const groupRef = useRef<THREE.Group>(null);

  const starShape = useMemo(() => {
    const shape = new THREE.Shape();
    const outerRadius = 1.3; const innerRadius = 0.7; const points = 5;
    for (let i = 0; i < points * 2; i++) {
      const radius = i % 2 === 0 ? outerRadius : innerRadius;
      const angle = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
      i === 0 ? shape.moveTo(radius * Math.cos(angle), radius * Math.sin(angle)) : shape.lineTo(radius * Math.cos(angle), radius * Math.sin(angle));
    }
    shape.closePath();
    return shape;
  }, []);

  const starGeometry = useMemo(() => {
    return new THREE.ExtrudeGeometry(starShape, {
      depth: 0.4,
      bevelEnabled: true, bevelThickness: 0.1, bevelSize: 0.1, bevelSegments: 3,
    });
  }, [starShape]);

  const goldMaterial = useMemo(() => new THREE.MeshStandardMaterial({
    color: CONFIG.colors.gold,
    emissive: CONFIG.colors.gold,
    emissiveIntensity: 1.5,
    roughness: 0.1,
    metalness: 1.0,
  }), []);

  useFrame((_, delta) => {
    if (groupRef.current) {
      groupRef.current.rotation.y += delta * 0.5;
      const targetScale = state === 'FORMED' ? 1 : 0;
      groupRef.current.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), delta * 3);
    }
  });

  return (
    <group ref={groupRef} position={[0, CONFIG.tree.height / 2 + 1.8, 0]}>
      <Float speed={2} rotationIntensity={0.2} floatIntensity={0.2}>
        <mesh geometry={starGeometry} material={goldMaterial} />
      </Float>
    </group>
  );
};

// --- Main Scene Experience ---
const Experience = ({
  sceneState,
  rotationSpeed,
  onPhotoClick
}: {
  sceneState: 'CHAOS' | 'FORMED';
  rotationSpeed: number;
  onPhotoClick: (textureIndex: number) => void;
}) => {
  const controlsRef = useRef<any>(null);
  useFrame(() => {
    if (controlsRef.current) {
      controlsRef.current.setAzimuthalAngle(controlsRef.current.getAzimuthalAngle() + rotationSpeed);
      controlsRef.current.update();
    }
  });

  return (
    <>
      <PerspectiveCamera makeDefault position={[0, 8, 60]} fov={45} />
      <OrbitControls ref={controlsRef} enablePan={false} enableZoom={true} minDistance={30} maxDistance={120} autoRotate={rotationSpeed === 0 && sceneState === 'FORMED'} autoRotateSpeed={0.3} maxPolarAngle={Math.PI / 1.7} />

      <color attach="background" args={['#000300']} />
      <Stars radius={100} depth={50} count={5000} factor={4} saturation={0} fade speed={1} />

      <ambientLight intensity={0.4} color="#003311" />
      <pointLight position={[30, 30, 30]} intensity={100} color={CONFIG.colors.warmLight} />
      <pointLight position={[-30, 10, -30]} intensity={50} color={CONFIG.colors.gold} />
      <pointLight position={[0, -20, 10]} intensity={30} color="#ffffff" />

      <group position={[0, -6, 0]}>
        <Foliage state={sceneState} />
        <Suspense fallback={null}>
          <PhotoOrnaments
            state={sceneState}
            onPhotoClick={onPhotoClick}
          />
          <ChristmasElements state={sceneState} />
          <FairyLights state={sceneState} />
          <TopStar state={sceneState} />
        </Suspense>
        <Sparkles count={600} scale={50} size={8} speed={0.4} opacity={0.4} color={CONFIG.colors.silver} />
      </group>

      <EffectComposer>
        <Bloom luminanceThreshold={0.8} luminanceSmoothing={0.1} intensity={1.5} radius={0.5} mipmapBlur />
        <Vignette eskil={false} offset={0.1} darkness={1.2} />
      </EffectComposer>
    </>
  );
};

// --- Gesture Controller (Improved Sensitivity & Stability) ---
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const GestureController = ({ onGesture, onMove, onStatus, onPointing, onSwipe, debugMode }: any) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // ===== 手感调节区：以后觉得太灵敏/不够灵敏只改这 4 个数字 =====
  const SWIPE_THRESHOLD = 0.06;   // 滑动距离阈值（画面宽度的 6%，越大越稳、越小越灵敏）
  const SWIPE_WINDOW_MS = 350;    // 滑动检测窗口（只看最近 350ms 内的位移）
  const SWIPE_COOLDOWN_MS = 500;  // 切图冷却时间（防止甩一次连切好几张）
  const POINT_GRACE_MS = 300;     // 容错时间（甩太快短暂没认出单指时，不打断滑动）

  // 用 ref 保存最新回调与 debug 状态，避免切换 DEBUG 时重新加载模型
  const callbacksRef = useRef({ onGesture, onMove, onStatus, onPointing, onSwipe });
  callbacksRef.current = { onGesture, onMove, onStatus, onPointing, onSwipe };
  const debugModeRef = useRef(debugMode);
  debugModeRef.current = debugMode;

  // 记录最近的食指轨迹、上次切图时间、上次识别到单指的时间
  const historyRef = useRef<{ x: number; t: number }[]>([]);
  const lastSwipeTimeRef = useRef<number>(0);
  const lastPointingTimeRef = useRef<number>(0);

  useEffect(() => {
    let gestureRecognizer: GestureRecognizer | undefined;
    let activeStream: MediaStream | undefined;
    let requestRef = 0;
    let lastVideoTime = -1;
    let isCancelled = false;

    // 改用“关节点到手腕的距离”判断单指，手指歪着甩动也能稳定识别
    const isSingleFingerUp = (lm: { x: number; y: number }[]) => {
      const dist = (i: number) => Math.hypot(lm[i].x - lm[0].x, lm[i].y - lm[0].y);
      const indexExtended = dist(8) > dist(6) * 1.1;
      const middleCurled = dist(12) < dist(10) * 1.15;
      const ringCurled = dist(16) < dist(14) * 1.15;
      const pinkyCurled = dist(20) < dist(18) * 1.15;
      return indexExtended && middleCurled && ringCurled && pinkyCurled;
    };

    const setup = async () => {
      callbacksRef.current.onStatus("DOWNLOADING AI...");
      try {
        const vision = await FilesetResolver.forVisionTasks("https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.3/wasm");
        gestureRecognizer = await GestureRecognizer.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: "https://storage.googleapis.com/mediapipe-models/gesture_recognizer/gesture_recognizer/float16/1/gesture_recognizer.task",
            delegate: "GPU"
          },
          runningMode: "VIDEO",
          numHands: 1
        });
        if (isCancelled) return;

        callbacksRef.current.onStatus("REQUESTING CAMERA...");
        if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
          const stream = await navigator.mediaDevices.getUserMedia({ video: true });
          if (isCancelled) {
            stream.getTracks().forEach((t) => t.stop());
            return;
          }
          activeStream = stream;
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
            videoRef.current.play();
            callbacksRef.current.onStatus("AI READY: SHOW HAND");
            predictWebcam();
          }
        } else {
          callbacksRef.current.onStatus("ERROR: CAMERA PERMISSION DENIED");
        }
      } catch (err: any) {
        callbacksRef.current.onStatus(`ERROR: ${err.message || 'MODEL FAILED'}`);
      }
    };

    const predictWebcam = () => {
      if (isCancelled) return;
      const video = videoRef.current;
      const canvas = canvasRef.current;

      // 仅在摄像头产生新画面时才跑一次识别，避免重复计算拖慢帧率
      if (gestureRecognizer && video && canvas && video.videoWidth > 0 && video.currentTime !== lastVideoTime) {
        lastVideoTime = video.currentTime;
        const results = gestureRecognizer.recognizeForVideo(video, performance.now());
        const showDebug = debugModeRef.current;
        const ctx = canvas.getContext("2d");

        if (ctx && showDebug) {
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          if (results.landmarks) {
            for (const landmarks of results.landmarks) {
              const drawingUtils = new DrawingUtils(ctx);
              drawingUtils.drawConnectors(landmarks, GestureRecognizer.HAND_CONNECTIONS, { color: "#FFD700", lineWidth: 2 });
              drawingUtils.drawLandmarks(landmarks, { color: "#FF0000", lineWidth: 1 });
            }
          }
        } else if (ctx && !showDebug) {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
        }

        const lm = results.landmarks.length > 0 ? results.landmarks[0] : null;
        const topGesture = results.gestures.length > 0 ? results.gestures[0][0] : null;
        const gestureName = topGesture && topGesture.score > 0.4 ? topGesture.categoryName : "";
        const now = Date.now();

        // 高置信度的张开手掌/握拳优先用于退出照片并控制圣诞树
        const isExplicitTreeGesture =
          topGesture !== null &&
          topGesture.score > 0.55 &&
          (gestureName === "Open_Palm" || gestureName === "Closed_Fist");

        // 只要关节点判断为单指，或模型认出 Pointing_Up，都算单指模式
        const isPointingNow =
          (lm !== null && isSingleFingerUp(lm)) ||
          gestureName === "Pointing_Up";

        if (lm !== null) {
          if (isExplicitTreeGesture) {
            historyRef.current = [];
            lastPointingTimeRef.current = 0;
            callbacksRef.current.onGesture(gestureName === "Open_Palm" ? "CHAOS" : "FORMED");
            if (showDebug) callbacksRef.current.onStatus(`DETECTED: ${gestureName}`);

            const speed = (0.5 - lm[0].x) * 0.15;
            callbacksRef.current.onMove(Math.abs(speed) > 0.01 ? speed : 0);
          } else if (isPointingNow || (now - lastPointingTimeRef.current < POINT_GRACE_MS)) {
            if (isPointingNow) {
              lastPointingTimeRef.current = now;
              callbacksRef.current.onPointing?.();
            }
            callbacksRef.current.onMove(0);

            if (now - lastSwipeTimeRef.current <= SWIPE_COOLDOWN_MS) {
              // 冷却期间清空轨迹，防止手回弹到中间时误触发反向切图
              historyRef.current = [];
            } else {
              const currentX = lm[8].x; // 8 号点是食指指尖
              historyRef.current.push({ x: currentX, t: now });
              historyRef.current = historyRef.current.filter((p) => now - p.t <= SWIPE_WINDOW_MS);

              if (historyRef.current.length >= 2) {
                const startX = historyRef.current[0].x;
                const deltaX = currentX - startX;

                // 摄像头画面为镜像：往右甩 x 减小，往左甩 x 增大
                // 如果想改成“左滑下一张、右滑上一张”，把下面的 'next' 和 'prev' 对调即可
                if (deltaX < -SWIPE_THRESHOLD) {
                  callbacksRef.current.onSwipe?.('next');
                  lastSwipeTimeRef.current = now;
                  historyRef.current = [];
                } else if (deltaX > SWIPE_THRESHOLD) {
                  callbacksRef.current.onSwipe?.('prev');
                  lastSwipeTimeRef.current = now;
                  historyRef.current = [];
                }
              }
            }
            if (showDebug) callbacksRef.current.onStatus("DETECTED: Pointing (Photo Mode)");
          } else {
            historyRef.current = [];
            if (showDebug) callbacksRef.current.onStatus(`DETECTED: ${gestureName || 'HAND'}`);
            const speed = (0.5 - lm[0].x) * 0.15;
            callbacksRef.current.onMove(Math.abs(speed) > 0.01 ? speed : 0);
          }
        } else {
          if (now - lastPointingTimeRef.current > POINT_GRACE_MS) {
            historyRef.current = [];
          }
          callbacksRef.current.onMove(0);
          if (showDebug) callbacksRef.current.onStatus("AI READY: NO HAND");
        }
      }

      requestRef = requestAnimationFrame(predictWebcam);
    };

    setup();
    return () => {
      isCancelled = true;
      cancelAnimationFrame(requestRef);
      activeStream?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  return (
    <>
      <video ref={videoRef} style={{ opacity: debugMode ? 0.6 : 0, position: 'fixed', top: 0, right: 0, width: debugMode ? '320px' : '1px', zIndex: debugMode ? 100 : -1, pointerEvents: 'none', transform: 'scaleX(-1)' }} playsInline muted autoPlay />
      <canvas ref={canvasRef} style={{ position: 'fixed', top: 0, right: 0, width: debugMode ? '320px' : '1px', height: debugMode ? 'auto' : '1px', zIndex: debugMode ? 101 : -1, pointerEvents: 'none', transform: 'scaleX(-1)' }} />
    </>
  );
};

// --- App Entry ---
export default function GrandTreeApp() {
  const [sceneState, setSceneState] = useState<'CHAOS' | 'FORMED'>('CHAOS');
  const [rotationSpeed, setRotationSpeed] = useState(0);
  const [aiStatus, setAiStatus] = useState("INITIALIZING...");
  const [debugMode, setDebugMode] = useState(false);
  const [showIntro, setShowIntro] = useState(true);
  const musicRef = useRef<HTMLAudioElement | null>(null);
  const [showLetter, setShowLetter] = useState(false);
  const [selectedPhoto, setSelectedPhoto] = useState<number | null>(null);

  // ===== 信件内容配置区：以后只需要修改这里 =====
  const LETTER_CONFIG = {
    title: '给瑶的一封信',
    subtitle: 'To Someone Special',
    content: `亲爱的瑶：

在圣诞节即将到来之际，
想向你送上一份真挚的问候：
真的很高兴认识你！
希望未来我们也能继续保持联系，
创造更多美好的回忆。
圣诞快乐，愿我们友谊长存！

Merry Christmas ❤️`,
    signature: '小丁',
  };

  // 自动播放背景音乐
  useEffect(() => {
    const audio = musicRef.current;
    if (!audio) return;

    audio.volume = 0.5;

    const startMusic = () => {
      if (!audio.paused) return;

      audio.play()
        .then(() => {
          document.removeEventListener('pointerdown', startMusic, true);
          document.removeEventListener('keydown', startMusic, true);
        })
        .catch(() => {
          // 自动播放被浏览器阻止，等待用户点击
        });
    };

    // 进入页面时尝试自动播放
    startMusic();

    // 点击页面任意位置启动音乐
    document.addEventListener('pointerdown', startMusic, true);
    document.addEventListener('keydown', startMusic, true);

    return () => {
      document.removeEventListener('pointerdown', startMusic, true);
      document.removeEventListener('keydown', startMusic, true);
    };
  }, []);


  return (
    <div style={{ width: '100vw', height: '100vh', backgroundColor: '#000', position: 'relative', overflow: 'hidden' }}>
      {/* Christmas Intro */}
      {showIntro && (
        <ChristmasIntro
          onComplete={() => setShowIntro(false)}
        />
      )}
      <div style={{ width: '100%', height: '100%', position: 'absolute', top: 0, left: 0, zIndex: 1 }}>
        <Canvas dpr={[1, 2]} gl={{ toneMapping: THREE.ReinhardToneMapping }} shadows>
          <Experience
            sceneState={sceneState}
            rotationSpeed={rotationSpeed}
            onPhotoClick={(index) => setSelectedPhoto(index)}
          />
        </Canvas>
      </div>

      {/* ===== 照片放大预览窗口 ===== */}
      {selectedPhoto !== null && (
        <div
          onClick={() => setSelectedPhoto(null)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 9999,
            background: 'rgba(0,0,0,0.88)',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            cursor: 'pointer',
            backdropFilter: 'blur(8px)',
          }}
        >
          {/* 关闭按钮 */}
          <button
            onClick={() => setSelectedPhoto(null)}
            style={{
              position: 'absolute',
              top: '25px',
              right: '35px',
              fontSize: '32px',
              color: '#fff',
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
            }}
          >
            ×
          </button>

          {/* 放大的照片 */}
          <img
            src={bodyPhotoPaths[selectedPhoto]}
            onClick={(e) => e.stopPropagation()}
            style={{
              maxWidth: '85vw',
              maxHeight: '85vh',
              objectFit: 'contain',
              borderRadius: '8px',
              boxShadow: '0 0 40px rgba(255,220,150,0.3)',
              border: '2px solid rgba(255,220,150,0.5)',
            }}
          />
        </div>
      )}

      {/* ===== 圣诞信件独立页面 ===== */}
      {showLetter && (
        <div
          onClick={() => setShowLetter(false)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 10000,
            background: 'rgba(0,0,0,0.92)',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            padding: '20px',
            backdropFilter: 'blur(10px)',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              position: 'relative',
              width: '100%',
              maxWidth: '600px',
              maxHeight: '85vh',
              overflowY: 'auto',
              padding: '50px 40px',
              boxSizing: 'border-box',
              background: 'linear-gradient(145deg, #fff8e8, #f5e6c8)',
              color: '#593b25',
              border: '3px solid #d4af62',
              borderRadius: '8px',
              boxShadow: '0 0 50px rgba(255,215,120,0.25)',
              textAlign: 'center',
              fontFamily: 'serif',
            }}
          >
            <button
              onClick={() => setShowLetter(false)}
              style={{
                position: 'absolute',
                top: '12px',
                right: '18px',
                border: 'none',
                background: 'transparent',
                color: '#79552e',
                fontSize: '30px',
                cursor: 'pointer',
              }}
            >
              ×
            </button>

            <div style={{ fontSize: '36px', marginBottom: '15px' }}>🎄</div>

            <h1 style={{ fontSize: '28px', marginBottom: '10px' }}>
              {LETTER_CONFIG.title}
            </h1>

            <p style={{ fontSize: '13px', letterSpacing: '3px', color: '#a17b45' }}>
              {LETTER_CONFIG.subtitle}
            </p>

            <div
              style={{
                width: '60px',
                height: '2px',
                background: '#c9a45c',
                margin: '25px auto',
              }}
            />

            <div
              style={{
                whiteSpace: 'pre-wrap',
                textAlign: 'left',
                lineHeight: '2.2',
                fontSize: '17px',
              }}
            >
              {LETTER_CONFIG.content}
            </div>

            <p style={{ marginTop: '35px', fontSize: '18px' }}>
              {LETTER_CONFIG.signature} ❤️
            </p>
          </div>
        </div>
      )}

      <GestureController
        onGesture={(state: 'CHAOS' | 'FORMED') => {
          setSceneState(state);
          setSelectedPhoto(null); // 握拳或张开手掌时，自动关闭放大的照片
        }}
        onMove={setRotationSpeed}
        onStatus={setAiStatus}
        onPointing={() => {
          // 如果当前没打开照片，默认打开第一张
          setSelectedPhoto((prev) => (prev === null ? 0 : prev));
        }}
        onSwipe={(dir: 'next' | 'prev') => {
          setSelectedPhoto((prev) => {
            const current = prev === null ? 0 : prev;
            const total = bodyPhotoPaths.length;
            return dir === 'next' ? (current + 1) % total : (current - 1 + total) % total;
          });
        }}
        debugMode={debugMode}
      />

      {/* UI - Stats */}
      <div style={{ position: 'absolute', bottom: '30px', left: '40px', color: '#888', zIndex: 10, fontFamily: 'sans-serif', userSelect: 'none' }}>
        <div style={{ marginBottom: '15px' }}>
          <p style={{ fontSize: '10px', letterSpacing: '2px', textTransform: 'uppercase', marginBottom: '4px' }}>Memories</p>
          <p style={{ fontSize: '24px', color: '#FFD700', fontWeight: 'bold', margin: 0 }}>
            {CONFIG.counts.ornaments.toLocaleString()} <span style={{ fontSize: '10px', color: '#555', fontWeight: 'normal' }}>POLAROIDS</span>
          </p>
        </div>
        <div>
          <p style={{ fontSize: '10px', letterSpacing: '2px', textTransform: 'uppercase', marginBottom: '4px' }}>Foliage</p>
          <p style={{ fontSize: '24px', color: '#004225', fontWeight: 'bold', margin: 0 }}>
            {(CONFIG.counts.foliage / 1000).toFixed(0)}K <span style={{ fontSize: '10px', color: '#555', fontWeight: 'normal' }}>EMERALD NEEDLES</span>
          </p>
        </div>
      </div>

      {/* UI - Buttons */}
      <div style={{ position: 'absolute', bottom: '30px', right: '40px', zIndex: 10, display: 'flex', gap: '10px' }}>
        <button
          onClick={() => setShowLetter(true)}
          style={{
            padding: '12px 20px',
            backgroundColor: 'rgba(0,0,0,0.65)',
            border: '1px solid rgba(255,215,0,0.7)',
            color: '#FFD700',
            fontFamily: 'serif',
            fontSize: '14px',
            letterSpacing: '2px',
            cursor: 'pointer',
            backdropFilter: 'blur(4px)',
          }}
        >
          💌 Open Letter
        </button>
        <button onClick={() => setDebugMode(!debugMode)} style={{ padding: '12px 15px', backgroundColor: debugMode ? '#FFD700' : 'rgba(0,0,0,0.5)', border: '1px solid #FFD700', color: debugMode ? '#000' : '#FFD700', fontFamily: 'sans-serif', fontSize: '12px', fontWeight: 'bold', cursor: 'pointer', backdropFilter: 'blur(4px)' }}>
          {debugMode ? 'HIDE DEBUG' : '🛠 DEBUG'}
        </button>
        <button onClick={() => setSceneState(s => s === 'CHAOS' ? 'FORMED' : 'CHAOS')} style={{ padding: '12px 30px', backgroundColor: 'rgba(0,0,0,0.5)', border: '1px solid rgba(255, 215, 0, 0.5)', color: '#FFD700', fontFamily: 'serif', fontSize: '14px', fontWeight: 'bold', letterSpacing: '3px', textTransform: 'uppercase', cursor: 'pointer', backdropFilter: 'blur(4px)' }}>
          {sceneState === 'CHAOS' ? 'Assemble Tree' : 'Disperse'}
        </button>
      </div>

      {/* UI - AI Status */}
      <div style={{ position: 'absolute', top: '20px', left: '50%', transform: 'translateX(-50%)', color: aiStatus.includes('ERROR') ? '#FF0000' : 'rgba(255, 215, 0, 0.4)', fontSize: '10px', letterSpacing: '2px', zIndex: 10, background: 'rgba(0,0,0,0.5)', padding: '4px 8px', borderRadius: '4px' }}>
        {aiStatus}
      </div>

      <div
        style={{
          position: 'absolute',
          bottom: '30px',
          left: '30px',
          zIndex: 1000,
          padding: '12px 18px',
          borderRadius: '12px',
          background: 'rgba(0, 0, 0, 0.65)',
          border: '1px solid rgba(255, 255, 255, 0.2)',
          color: '#fff',
          backdropFilter: 'blur(10px)',
        }}
      >
        <div style={{ marginBottom: '8px', fontSize: '14px' }}>
          🎄 Christmas Music
        </div>

        <audio
          ref={musicRef}
          controls
          loop
          autoPlay
          preload="auto"
          style={{ width: '220px', height: '35px' }}
        >
          <source src={`${import.meta.env.BASE_URL}music/christmas.mp3`} type="audio/mpeg" />
          Your browser does not support audio.
        </audio>
      </div>
    </div>
  );
}
