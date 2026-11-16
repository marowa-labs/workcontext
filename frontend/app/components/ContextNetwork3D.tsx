"use client";

import { useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Float } from "@react-three/drei";
import * as THREE from "three";
import Canvas3DGuard from "./Canvas3DGuard";
import Canvas3DFallback from "./Canvas3DFallback";

const NODE_COUNT = 14;
const ACCENT = "#22d3ee";
const NODE_COLORS = [ACCENT, "#a78bfa", "#f472b6", "#34d399", "#fbbf24"];

const INITIAL_POSITIONS = Array.from({ length: NODE_COUNT }, (_, index) => {
  const angle = (index / NODE_COUNT) * Math.PI * 2;
  const radius = 3 + (index % 3) * 0.22;

  return new THREE.Vector3(
    Math.cos(angle) * radius,
    Math.sin(angle) * 2.15,
    Math.sin(index * 1.7) * 1.1,
  );
});

const CONNECTION_PAIRS: [number, number][] = Array.from(
  { length: NODE_COUNT * 2 },
  (_, index): [number, number] => {
    const node = Math.floor(index / 2);
    return index % 2 === 0
      ? [node, (node + 1) % NODE_COUNT]
      : [node, (node + 4) % NODE_COUNT];
  },
);

function NetworkGraph() {
  const nodeRefs = useRef<Array<THREE.Mesh | null>>([]);
  const lineAttribute = useRef<THREE.BufferAttribute>(null);
  const lineMaterial = useRef<THREE.LineBasicMaterial>(null);
  const positions = useMemo(
    () => INITIAL_POSITIONS.map((position) => position.clone()),
    [],
  );
  const linePositions = useMemo(
    () => new Float32Array(CONNECTION_PAIRS.length * 6),
    [],
  );

  useFrame((state, delta) => {
    const time = state.clock.elapsedTime;
    const pointer = new THREE.Vector3(
      state.pointer.x * 4.2,
      state.pointer.y * 3,
      0,
    );

    positions.forEach((position, index) => {
      const target = INITIAL_POSITIONS[index].clone();
      target.x += Math.sin(time * 0.35 + index) * 0.16;
      target.y += Math.cos(time * 0.28 + index * 1.4) * 0.14;
      target.z += Math.sin(time * 0.4 + index * 0.7) * 0.2;

      const pointerDistance = target.distanceTo(pointer);
      if (pointerDistance < 1.5) {
        target.addScaledVector(
          target.clone().sub(pointer).normalize(),
          (1.5 - pointerDistance) * 0.5,
        );
      }

      position.lerp(target, Math.min(1, delta * 3));
      const node = nodeRefs.current[index];
      if (node) {
        node.position.copy(position);
        node.rotation.x += delta * 0.35;
        node.rotation.y += delta * 0.5;
      }
    });

    CONNECTION_PAIRS.forEach(([start, end], index) => {
      const startPosition = positions[start];
      const endPosition = positions[end];
      const offset = index * 6;

      linePositions[offset] = startPosition.x;
      linePositions[offset + 1] = startPosition.y;
      linePositions[offset + 2] = startPosition.z;
      linePositions[offset + 3] = endPosition.x;
      linePositions[offset + 4] = endPosition.y;
      linePositions[offset + 5] = endPosition.z;
    });

    if (lineAttribute.current) lineAttribute.current.needsUpdate = true;
    if (lineMaterial.current) {
      lineMaterial.current.opacity = 0.24 + Math.sin(time * 1.4) * 0.06;
    }
  });

  return (
    <>
      <lineSegments>
        <bufferGeometry>
          <bufferAttribute
            ref={lineAttribute}
            attach="attributes-position"
            args={[linePositions, 3]}
          />
        </bufferGeometry>
        <lineBasicMaterial
          ref={lineMaterial}
          color={ACCENT}
          transparent
          opacity={0.24}
        />
      </lineSegments>

      {INITIAL_POSITIONS.map((position, index) => {
        const size = 0.12 + (index % 4) * 0.03;
        const color = NODE_COLORS[index % NODE_COLORS.length];

        return (
          <mesh
            key={index}
            ref={(node) => {
              nodeRefs.current[index] = node;
            }}
            position={position}
          >
            <icosahedronGeometry args={[size, 1]} />
            <meshStandardMaterial
              color={color}
              emissive={color}
              emissiveIntensity={0.55}
              metalness={0.2}
              roughness={0.3}
            />
          </mesh>
        );
      })}
    </>
  );
}

export default function ContextNetwork3D() {
  return (
    <Canvas3DGuard
      variant="home-context-network"
      fallback={<Canvas3DFallback accent={ACCENT} />}
    >
      <Canvas
        camera={{ position: [0, 0, 7], fov: 45 }}
        dpr={[1, 2]}
        gl={{ antialias: true, alpha: true }}
        style={{ position: "absolute", inset: 0 }}
      >
        <ambientLight intensity={0.25} />
        <directionalLight position={[4, 3, 5]} intensity={0.6} color={ACCENT} />
        <directionalLight position={[-4, 2, 4]} intensity={1.1} />
        <Float speed={1} rotationIntensity={0.12} floatIntensity={0.25}>
          <NetworkGraph />
        </Float>
      </Canvas>
    </Canvas3DGuard>
  );
}
