import { Canvas, useFrame } from "@react-three/fiber";
import { ContactShadows, Float, Grid, OrbitControls } from "@react-three/drei";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { ZONE_KEYS } from "../zones";

function lerpColor(t: number) {
  const c = new THREE.Color();
  return c.lerpColors(new THREE.Color("#22d3ee"), new THREE.Color("#fb7185"), Math.min(1, Math.max(0, t)));
}

function lerpColorDisc(t: number) {
  const c = new THREE.Color();
  return c.lerpColors(new THREE.Color("#312e81"), new THREE.Color("#0e7490"), Math.min(1, Math.max(0, t)));
}

type VertebraProps = {
  position: [number, number, number];
  pressure: number;
  rotation?: [number, number, number];
};

function Vertebra({ position, pressure, rotation = [0, 0, 0] }: VertebraProps) {
  const mesh = useRef<THREE.Mesh>(null);
  const color = useMemo(() => lerpColor(pressure), [pressure]);

  return (
    <mesh ref={mesh} position={position} rotation={rotation} castShadow receiveShadow>
      <capsuleGeometry args={[0.34, 0.16, 5, 24]} />
      <meshPhysicalMaterial
        color={color}
        emissive={color}
        emissiveIntensity={0.28 + pressure * 0.62}
        metalness={0.42}
        roughness={0.22}
        clearcoat={1}
        clearcoatRoughness={0.12}
        toneMapped={false}
      />
    </mesh>
  );
}

function Disc({
  position,
  pressureA,
  pressureB,
  rotation = [0, 0, 0],
}: {
  position: [number, number, number];
  pressureA: number;
  pressureB: number;
  rotation?: [number, number, number];
}) {
  const t = (pressureA + pressureB) / 2;
  const color = useMemo(() => lerpColorDisc(t), [t]);

  return (
    <mesh position={position} rotation={rotation} castShadow receiveShadow>
      <cylinderGeometry args={[0.3, 0.3, 0.055, 32]} />
      <meshPhysicalMaterial
        color={color}
        emissive={color}
        emissiveIntensity={0.08 + t * 0.35}
        metalness={0.55}
        roughness={0.35}
        clearcoat={0.6}
        clearcoatRoughness={0.25}
      />
    </mesh>
  );
}

function SpineColumn({ zones }: { zones: Record<string, number> }) {
  const values = ZONE_KEYS.map((k) => zones[k] ?? 0);
  const n = ZONE_KEYS.length;
  const span = 1.38;
  const step = n > 1 ? (span * 2) / (n - 1) : 0;

  const positions = useMemo(() => {
    return Array.from({ length: n }, (_, i) => {
      const y = span - i * step;
      const z = Math.sin(i * 0.52) * 0.22;
      const x = Math.sin(i * 0.38) * 0.07;
      const ry = Math.sin(i * 0.28) * 0.09;
      const rx = Math.sin(i * 0.22) * 0.04;
      return {
        pos: [x, y, z] as [number, number, number],
        rot: [rx, ry, 0] as [number, number, number],
      };
    });
  }, [n, span, step]);

  const discs = useMemo(() => {
    const out: {
      pos: [number, number, number];
      rot: [number, number, number];
      a: number;
      b: number;
    }[] = [];
    for (let i = 0; i < n - 1; i++) {
      const p0 = positions[i];
      const p1 = positions[i + 1];
      out.push({
        pos: [
          (p0.pos[0] + p1.pos[0]) / 2,
          (p0.pos[1] + p1.pos[1]) / 2,
          (p0.pos[2] + p1.pos[2]) / 2,
        ],
        rot: [
          (p0.rot[0] + p1.rot[0]) / 2,
          (p0.rot[1] + p1.rot[1]) / 2,
          0,
        ],
        a: values[i],
        b: values[i + 1],
      });
    }
    return out;
  }, [n, positions, values]);

  const group = useRef<THREE.Group>(null);
  useFrame((state) => {
    if (!group.current) return;
    const t = state.clock.elapsedTime;
    group.current.rotation.y = Math.sin(t * 0.35) * 0.04;
  });

  return (
    <group ref={group}>
      {positions.map((p, i) => (
        <Vertebra key={`v-${i}`} position={p.pos} rotation={p.rot} pressure={values[i] ?? 0} />
      ))}
      {discs.map((d, i) => (
        <Disc key={`d-${i}`} position={d.pos} rotation={d.rot} pressureA={d.a} pressureB={d.b} />
      ))}
    </group>
  );
}

function Scene({ zones }: { zones: Record<string, number> }) {
  return (
    <>
      <color attach="background" args={["#05080d"]} />
      <fog attach="fog" args={["#05080d", 4.5, 22]} />

      <ambientLight intensity={0.28} />
      <hemisphereLight color="#7dd3fc" groundColor="#0c1220" intensity={0.85} position={[0, 6, 0]} />

      <directionalLight
        castShadow
        position={[5, 8, 4]}
        intensity={1.15}
        color="#e0f2fe"
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-far={30}
        shadow-camera-left={-6}
        shadow-camera-right={6}
        shadow-camera-top={6}
        shadow-camera-bottom={-6}
      />
      <spotLight position={[-4, 5, 2]} intensity={0.55} angle={0.45} penumbra={0.8} color="#c4b5fd" />
      <pointLight position={[0, 1.5, 2.2]} intensity={0.35} color="#22d3ee" distance={8} />

      <Float speed={1.65} rotationIntensity={0.14} floatIntensity={0.32}>
        <SpineColumn zones={zones} />
      </Float>

      <ContactShadows
        position={[0, -1.48, 0]}
        opacity={0.65}
        scale={14}
        blur={2.8}
        far={4.8}
        color="#000000"
      />

      <Grid
        position={[0, -1.49, 0]}
        rotation={[Math.PI / 2, 0, 0]}
        args={[14, 14]}
        cellSize={0.4}
        sectionSize={2.4}
        fadeDistance={28}
        fadeStrength={1.2}
        infiniteGrid
        sectionColor="#1e3a5f"
        cellColor="#0d1526"
        sectionThickness={1.1}
        cellThickness={0.65}
      />

      <mesh position={[0, -1.5, -0.35]} rotation={[0.08, 0, 0]} receiveShadow>
        <planeGeometry args={[16, 12]} />
        <meshStandardMaterial color="#060a10" emissive="#020617" emissiveIntensity={0.35} roughness={1} metalness={0} />
      </mesh>

      <OrbitControls
        enablePan={false}
        minDistance={3.2}
        maxDistance={6.5}
        minPolarAngle={Math.PI / 3.2}
        maxPolarAngle={Math.PI / 2.05}
        target={[0, 0, 0]}
      />
    </>
  );
}

export function Spine3D({ zones }: { zones: Record<string, number> }) {
  return (
    <div className="relative h-[min(440px,52vh)] w-full overflow-hidden rounded-[1.35rem] border border-white/[0.07] bg-[radial-gradient(ellipse_at_50%_0%,rgba(34,211,238,0.12),transparent_55%),linear-gradient(180deg,#0a101a_0%,#05080d_100%)] shadow-[0_0_0_1px_rgba(255,255,255,0.04),inset_0_1px_0_rgba(255,255,255,0.06)]">
      <div className="pointer-events-none absolute inset-0 z-10 bg-[linear-gradient(180deg,rgba(5,8,13,0)_0%,rgba(5,8,13,0.55)_100%)]" />
      <div className="pointer-events-none absolute left-4 top-4 z-10 flex items-center gap-2 rounded-full border border-white/10 bg-black/40 px-3 py-1.5 text-[10px] font-medium uppercase tracking-[0.2em] text-cyan-200/90 backdrop-blur-md">
        <span className="relative flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-cyan-400 opacity-60" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-cyan-400" />
        </span>
        Live kinematics
      </div>
      <Canvas
        className="h-full w-full"
        shadows
        camera={{ position: [3.35, 0.85, 4.1], fov: 40, near: 0.1, far: 80 }}
        gl={{ antialias: true, alpha: false, powerPreference: "high-performance" }}
        dpr={[1, 2]}
      >
        <Scene zones={zones} />
      </Canvas>
    </div>
  );
}
