import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RotateCcw, Pause, Play } from 'lucide-react';
import { Vehicle } from '../types/game';
import {
  buildCustomSpoilerAssembly,
  createBodyPaintMaterial,
  createHoodLiveryTexture,
  createSideLiveryTexture,
  disposeObject3DResources,
  extractVehicleVisualSpec,
  getWheelRimMaterialProps
} from '../game/vehicleCustomization3D';

interface GarageVehiclePreview3DProps {
  vehicle: Vehicle;
  className?: string;
}

import { buildCompositeVehicleMesh } from '../game/vehicleBodyBuilders3D';

function buildShowroomVehicleMesh(vehicle: Vehicle, maxAniso: number): THREE.Group {
  const spec = extractVehicleVisualSpec(vehicle);
  const root = new THREE.Group();
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.72, metalness: 0.2 });
  const rimProps = getWheelRimMaterialProps(spec.wheelFinish ?? 'gold');
  const rimMat = new THREE.MeshStandardMaterial(rimProps);
  const bodyMat = createBodyPaintMaterial(spec.color, spec.paintFinish ?? 'gloss', maxAniso);

  if (vehicle.category === 'motorcycle' || vehicle.category === 'bicycle' || vehicle.category === 'skateboard') {
    // Keep existing motorcycle, bicycle, and skateboard builders
    if (vehicle.category === 'motorcycle') {
      const createWheel = (zPos: number) => {
        const wg = new THREE.Group();
        const tire = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.08, 12, 24), darkMat);
        tire.rotation.y = Math.PI / 2;
        const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.14, 12), rimMat);
        hub.rotation.z = Math.PI / 2;
        wg.add(tire, hub);
        wg.position.set(0, 0.36, zPos);
        return wg;
      };
      root.add(createWheel(-0.82), createWheel(0.85));
      const tank = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.3, 0.8), bodyMat);
      tank.position.set(0, 0.78, 0.25);
      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.18, 0.75), bodyMat);
      tail.position.set(0, 0.76, -0.58);
      tail.rotation.x = 0.16;
      const engine = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.38, 0.85), darkMat);
      engine.position.set(0, 0.45, -0.1);
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.1, 0.65), darkMat);
      seat.position.set(0, 0.72, -0.22);
      root.add(tank, tail, engine, seat);
      root.scale.setScalar(1.25);
    } else if (vehicle.category === 'bicycle') {
      const createWheel = (zPos: number) => {
        const wg = new THREE.Group();
        const tire = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.04, 10, 24), darkMat);
        tire.rotation.y = Math.PI / 2;
        wg.add(tire);
        wg.position.set(0, 0.35, zPos);
        return wg;
      };
      root.add(createWheel(-0.62), createWheel(0.62));
      const topTube = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.74, 8), bodyMat);
      topTube.rotation.x = Math.PI / 2;
      topTube.position.set(0, 0.82, 0.08);
      root.add(topTube);
      root.scale.setScalar(1.35);
    } else {
      const deck = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.045, 1.25), bodyMat);
      deck.position.y = 0.2;
      root.add(deck);
      for (const [wx, wz] of [[-0.15, 0.4], [0.15, 0.4], [-0.15, -0.4], [0.15, -0.4]]) {
        const w = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.055, 12), rimMat);
        w.rotation.z = Math.PI / 2;
        w.position.set(wx, 0.08, wz);
        root.add(w);
      }
      root.scale.setScalar(1.65);
    }
  } else {
    // Use robust composite builder for cars, trucks, emergency, monster trucks, and era vehicles
    const built = buildCompositeVehicleMesh(vehicle, maxAniso, false);
    root.add(built.group);
  }

  return root;
}

export const GarageVehiclePreview3D: React.FC<GarageVehiclePreview3DProps> = ({
  vehicle,
  className = 'w-full h-56'
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [webglFailed, setWebglFailed] = useState(false);
  const [autoSpin, setAutoSpin] = useState(true);

  const autoSpinRef = useRef(autoSpin);
  autoSpinRef.current = autoSpin;

  const orbitRef = useRef({ yaw: 0.62, pitch: 0.28, dragging: false, lastX: 0, lastY: 0 });
  const sceneStateRef = useRef<{
    scene: THREE.Scene;
    vehicleRoot: THREE.Group | null;
    maxAniso: number;
    requestRender: () => void;
  } | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    let pmrem: THREE.PMREMGenerator | null = null;
    let envTex: THREE.Texture | null = null;

    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    } catch {
      setWebglFailed(true);
      return;
    }

    const gl = renderer.getContext();
    const rendererInfo = gl ? String(gl.getParameter(gl.RENDERER) ?? '') : '';
    const isSoftwareGl = /swiftshader|llvmpipe|software|softpipe|mesa/i.test(rendererInfo);

    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth || 520, container.clientHeight || 224);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#09090b');

    pmrem = new THREE.PMREMGenerator(renderer);
    envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;

    const camera = new THREE.PerspectiveCamera(
      36,
      (container.clientWidth || 520) / (container.clientHeight || 224),
      0.1,
      100
    );

    // Studio key, rim, and showroom floor ring
    const hemi = new THREE.HemisphereLight(0xe4e4e7, 0x18181b, 1.3);
    const keyLight = new THREE.DirectionalLight(0xfffbeb, 2.0);
    keyLight.position.set(4.5, 6.2, 5.2);
    const rimLight = new THREE.DirectionalLight(0x94a3b8, 1.0);
    rimLight.position.set(-5.0, 3.5, -4.5);
    scene.add(hemi, keyLight, rimLight);

    const floorDisc = new THREE.Mesh(
      new THREE.CylinderGeometry(3.2, 3.35, 0.06, 48),
      new THREE.MeshStandardMaterial({ color: 0x141417, roughness: 0.42, metalness: 0.45 })
    );
    floorDisc.position.y = -0.03;
    const brassRing = new THREE.Mesh(
      new THREE.RingGeometry(3.05, 3.12, 48),
      new THREE.MeshBasicMaterial({ color: 0xb3893b, side: THREE.DoubleSide })
    );
    brassRing.rotation.x = -Math.PI / 2;
    brassRing.position.y = 0.005;
    scene.add(floorDisc, brassRing);

    const maxAniso = renderer.capabilities.getMaxAnisotropy?.() ?? 4;

    const updateCameraAndRender = () => {
      const { yaw, pitch } = orbitRef.current;
      const dist = 6.1;
      camera.position.set(
        Math.sin(yaw) * Math.cos(pitch) * dist,
        0.55 + Math.sin(pitch) * dist,
        Math.cos(yaw) * Math.cos(pitch) * dist
      );
      camera.lookAt(0, 0.6, 0);
      renderer.render(scene, camera);
    };

    sceneStateRef.current = {
      scene,
      vehicleRoot: null,
      maxAniso,
      requestRender: updateCameraAndRender
    };

    const initialMesh = buildShowroomVehicleMesh(vehicle, maxAniso);
    scene.add(initialMesh);
    sceneStateRef.current.vehicleRoot = initialMesh;
    updateCameraAndRender();

    const resizeObs = new ResizeObserver(() => {
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w > 0 && h > 0) {
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
        updateCameraAndRender();
      }
    });
    resizeObs.observe(container);

    let rafId = 0;
    let disposed = false;
    let lastTs = performance.now();

    const tick = (now: number) => {
      if (disposed) return;
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;

      if (autoSpinRef.current && !orbitRef.current.dragging) {
        orbitRef.current.yaw += dt * 0.48;
      }
      updateCameraAndRender();
      if (!isSoftwareGl) {
        rafId = requestAnimationFrame(tick);
      }
    };

    if (!isSoftwareGl) {
      rafId = requestAnimationFrame(tick);
    }

    const dom = renderer.domElement;
    const onDown = (e: PointerEvent) => {
      orbitRef.current.dragging = true;
      orbitRef.current.lastX = e.clientX;
      orbitRef.current.lastY = e.clientY;
      dom.setPointerCapture?.(e.pointerId);
    };
    const onMove = (e: PointerEvent) => {
      if (!orbitRef.current.dragging) return;
      const dx = e.clientX - orbitRef.current.lastX;
      const dy = e.clientY - orbitRef.current.lastY;
      orbitRef.current.lastX = e.clientX;
      orbitRef.current.lastY = e.clientY;
      orbitRef.current.yaw -= dx * 0.01;
      orbitRef.current.pitch = Math.max(0.1, Math.min(0.85, orbitRef.current.pitch + dy * 0.008));
      if (isSoftwareGl) updateCameraAndRender();
    };
    const onUp = (e: PointerEvent) => {
      orbitRef.current.dragging = false;
      dom.releasePointerCapture?.(e.pointerId);
    };

    dom.addEventListener('pointerdown', onDown);
    dom.addEventListener('pointermove', onMove);
    dom.addEventListener('pointerup', onUp);
    dom.addEventListener('pointercancel', onUp);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      resizeObs.disconnect();
      dom.removeEventListener('pointerdown', onDown);
      dom.removeEventListener('pointermove', onMove);
      dom.removeEventListener('pointerup', onUp);
      dom.removeEventListener('pointercancel', onUp);

      if (sceneStateRef.current?.vehicleRoot) {
        scene.remove(sceneStateRef.current.vehicleRoot);
        disposeObject3DResources(sceneStateRef.current.vehicleRoot);
      }
      disposeObject3DResources(scene);
      envTex?.dispose();
      pmrem?.dispose();
      renderer.dispose();
      sceneStateRef.current = null;
    };
  }, []);

  // Rebuild only the vehicle mesh when customization or selected vehicle changes
  useEffect(() => {
    const st = sceneStateRef.current;
    if (!st) return;
    if (st.vehicleRoot) {
      st.scene.remove(st.vehicleRoot);
      disposeObject3DResources(st.vehicleRoot);
    }
    const nextMesh = buildShowroomVehicleMesh(vehicle, st.maxAniso);
    st.scene.add(nextMesh);
    st.vehicleRoot = nextMesh;
    st.requestRender();
  }, [
    vehicle.id,
    vehicle.category,
    vehicle.color,
    vehicle.neonColor,
    vehicle.neonEnabled,
    vehicle.paintFinish,
    vehicle.spoilerStyle,
    vehicle.vinylPattern,
    vehicle.vinylColor,
    vehicle.decalId,
    vehicle.decalColor,
    vehicle.customTag,
    vehicle.wheelFinish
  ]);

  if (webglFailed) {
    return (
      <div className={`${className} rounded-xl bg-zinc-950 border border-zinc-800 flex items-center justify-center p-4`}>
        <div className="text-center">
          <div
            className="w-24 h-10 mx-auto rounded-md border border-zinc-700 mb-2"
            style={{ backgroundColor: vehicle.color }}
          />
          <p className="text-xs font-mono text-zinc-400">{vehicle.name}</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`relative rounded-xl overflow-hidden border border-zinc-800 bg-zinc-950 ${className}`}>
      <div ref={containerRef} className="w-full h-full cursor-grab active:cursor-grabbing touch-none" />

      <div className="absolute top-2.5 left-3 pointer-events-none flex items-center gap-2 text-[10px] font-mono text-zinc-400">
        <span>360° SHOWROOM</span>
        <span>·</span>
        <span>ARRASTE PARA GIRAR</span>
      </div>

      <div className="absolute bottom-2.5 right-3 flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => setAutoSpin((s) => !s)}
          className="px-2.5 py-1.5 rounded-md bg-zinc-900 border border-zinc-700 hover:border-[#b3893b] text-zinc-200 text-[11px] font-mono flex items-center gap-1 whitespace-nowrap shrink-0 transition"
          title={autoSpin ? 'Pausar rotação' : 'Girar plataforma'}
        >
          {autoSpin ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
          <span>{autoSpin ? 'Pausar' : 'Girar'}</span>
        </button>
        <button
          type="button"
          onClick={() => {
            orbitRef.current.yaw = 0.62;
            orbitRef.current.pitch = 0.28;
            sceneStateRef.current?.requestRender();
          }}
          className="p-1.5 rounded-md bg-zinc-900 border border-zinc-700 hover:border-[#b3893b] text-zinc-200 transition shrink-0"
          title="Centralizar câmera"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
