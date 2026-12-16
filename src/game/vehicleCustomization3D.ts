import * as THREE from 'three';
import {
  CharacterEmblemId,
  CharacterJacketFinish,
  DecalId,
  PaintFinishId,
  SpoilerStyleId,
  Vehicle,
  VinylPatternId,
  WheelFinishId
} from '../types/game';

export interface VehicleVisualSpec {
  color: string;
  neonColor: string;
  neonEnabled: boolean;
  paintFinish?: PaintFinishId;
  spoilerStyle?: SpoilerStyleId;
  vinylPattern?: VinylPatternId;
  vinylColor?: string;
  decalId?: DecalId;
  decalColor?: string;
  customTag?: string;
  wheelFinish?: WheelFinishId;
}

export function extractVehicleVisualSpec(v?: Partial<Vehicle> | null): VehicleVisualSpec {
  return {
    color: v?.color ?? '#27272a',
    neonColor: v?.neonColor ?? '#E5A93C',
    neonEnabled: Boolean(v?.neonEnabled),
    paintFinish: v?.paintFinish ?? 'gloss',
    spoilerStyle: v?.spoilerStyle ?? 'street',
    vinylPattern: v?.vinylPattern ?? 'none',
    vinylColor: v?.vinylColor ?? '#f8fafc',
    decalId: v?.decalId ?? 'none',
    decalColor: v?.decalColor ?? '#f8fafc',
    customTag: v?.customTag ?? '',
    wheelFinish: v?.wheelFinish ?? 'gold'
  };
}

const sharedRoughnessCache: Partial<Record<'matte' | 'metallic' | 'carbon', THREE.CanvasTexture>> = {};

export function getMicroGrainRoughnessTexture(
  kind: 'matte' | 'metallic' | 'carbon',
  maxAnisotropy = 4
): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const cached = sharedRoughnessCache[kind];
  if (cached) return cached;

  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  if (kind === 'carbon') {
    ctx.fillStyle = '#383838';
    ctx.fillRect(0, 0, size, size);
    const step = 16;
    for (let y = 0; y < size; y += step) {
      for (let x = 0; x < size; x += step) {
        const alt = ((x / step + y / step) & 1) === 0;
        ctx.fillStyle = alt ? '#646464' : '#262626';
        ctx.fillRect(x, y, step / 2, step);
        ctx.fillStyle = alt ? '#2e2e2e' : '#585858';
        ctx.fillRect(x + step / 2, y, step / 2, step / 2);
      }
    }
  } else {
    const base = kind === 'matte' ? 215 : 64;
    const spread = kind === 'matte' ? 32 : 48;
    const imgData = ctx.createImageData(size, size);
    const data = imgData.data;
    // Deterministic pseudo-random micro-flake / micro-grain
    let seed = kind === 'matte' ? 1337 : 4242;
    for (let i = 0; i < data.length; i += 4) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      const n = (seed & 0xff) / 255;
      let v = Math.round(base + (n - 0.5) * spread);
      if (kind === 'metallic' && n > 0.92) {
        v = 225; // metallic flake sparkle point
      }
      v = Math.max(0, Math.min(255, v));
      data[i] = v;
      data[i + 1] = v;
      data[i + 2] = v;
      data[i + 3] = 255;
    }
    ctx.putImageData(imgData, 0, 0);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(kind === 'carbon' ? 6 : 4, kind === 'carbon' ? 6 : 4);
  tex.anisotropy = Math.min(4, maxAnisotropy);
  tex.userData.shared = true;
  sharedRoughnessCache[kind] = tex;
  return tex;
}

export function createBodyPaintMaterial(
  baseColor: string,
  finish: PaintFinishId = 'gloss',
  maxAnisotropy = 4
): THREE.MeshPhysicalMaterial {
  const color = new THREE.Color(baseColor || '#27272a');
  switch (finish) {
    case 'matte':
      return new THREE.MeshPhysicalMaterial({
        color,
        metalness: 0.08,
        roughness: 0.9,
        roughnessMap: getMicroGrainRoughnessTexture('matte', maxAnisotropy),
        clearcoat: 0.0,
        clearcoatRoughness: 0.8
      });
    case 'metallic':
      return new THREE.MeshPhysicalMaterial({
        color,
        metalness: 0.84,
        roughness: 0.25,
        roughnessMap: getMicroGrainRoughnessTexture('metallic', maxAnisotropy),
        clearcoat: 0.92,
        clearcoatRoughness: 0.08
      });
    case 'satin':
      return new THREE.MeshPhysicalMaterial({
        color,
        metalness: 0.46,
        roughness: 0.46,
        roughnessMap: getMicroGrainRoughnessTexture('matte', maxAnisotropy),
        clearcoat: 0.34,
        clearcoatRoughness: 0.28
      });
    case 'pearl':
      return new THREE.MeshPhysicalMaterial({
        color,
        metalness: 0.56,
        roughness: 0.18,
        clearcoat: 1.0,
        clearcoatRoughness: 0.05,
        iridescence: 0.78,
        iridescenceIOR: 1.45,
        iridescenceThicknessRange: [180, 460]
      });
    case 'chrome':
      return new THREE.MeshPhysicalMaterial({
        color,
        metalness: 0.96,
        roughness: 0.07,
        clearcoat: 1.0,
        clearcoatRoughness: 0.03
      });
    case 'gloss':
    default:
      return new THREE.MeshPhysicalMaterial({
        color,
        metalness: 0.24,
        roughness: 0.16,
        clearcoat: 0.96,
        clearcoatRoughness: 0.05
      });
  }
}

export function createCharacterFabricMaterial(
  colorHex: string,
  finish: CharacterJacketFinish = 'leather'
): THREE.MeshPhysicalMaterial {
  const color = new THREE.Color(colorHex || '#27272a');
  if (finish === 'carbon') {
    return new THREE.MeshPhysicalMaterial({
      color,
      metalness: 0.32,
      roughness: 0.34,
      roughnessMap: getMicroGrainRoughnessTexture('carbon'),
      clearcoat: 0.4,
      clearcoatRoughness: 0.32
    });
  }
  if (finish === 'matte') {
    return new THREE.MeshPhysicalMaterial({
      color,
      metalness: 0.04,
      roughness: 0.86,
      clearcoat: 0
    });
  }
  return new THREE.MeshPhysicalMaterial({
    color,
    metalness: 0.14,
    roughness: 0.42,
    clearcoat: 0.26,
    clearcoatRoughness: 0.46
  });
}

export function getWheelRimMaterialProps(finish: WheelFinishId = 'gold'): {
  color: number;
  metalness: number;
  roughness: number;
} {
  switch (finish) {
    case 'chrome':
      return { color: 0xe4e4e7, metalness: 0.96, roughness: 0.08 };
    case 'matte_black':
      return { color: 0x18181b, metalness: 0.28, roughness: 0.72 };
    case 'bronze':
      return { color: 0x9a5b25, metalness: 0.86, roughness: 0.24 };
    case 'gunmetal':
      return { color: 0x52525b, metalness: 0.88, roughness: 0.22 };
    case 'gold':
    default:
      return { color: 0xd4a23a, metalness: 0.9, roughness: 0.18 };
  }
}

function drawDecalGraphic(
  ctx: CanvasRenderingContext2D,
  decalId: DecalId,
  cx: number,
  cy: number,
  size: number,
  color: string,
  customTag?: string
) {
  if (decalId === 'none' && !customTag) return;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const r = size * 0.45;
  if (decalId === 'lm_shield') {
    ctx.lineWidth = Math.max(3, size * 0.06);
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.lineTo(r * 0.85, -r * 0.55);
    ctx.lineTo(r * 0.7, r * 0.45);
    ctx.lineTo(0, r);
    ctx.lineTo(-r * 0.7, r * 0.45);
    ctx.lineTo(-r * 0.85, -r * 0.55);
    ctx.closePath();
    ctx.stroke();
    ctx.font = `900 ${Math.round(size * 0.34)}px monospace`;
    ctx.fillText('L&M', 0, 2);
  } else if (decalId === 'apex_07') {
    ctx.lineWidth = Math.max(3, size * 0.055);
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.lineTo(r * 0.92, r * 0.75);
    ctx.lineTo(-r * 0.92, r * 0.75);
    ctx.closePath();
    ctx.stroke();
    ctx.font = `900 ${Math.round(size * 0.28)}px monospace`;
    ctx.fillText('07', 0, r * 0.22);
  } else if (decalId === 'night_division') {
    ctx.lineWidth = Math.max(3, size * 0.05);
    ctx.strokeRect(-r * 0.92, -r * 0.48, r * 1.84, r * 0.96);
    ctx.font = `800 ${Math.round(size * 0.22)}px sans-serif`;
    ctx.fillText('NIGHT', 0, -r * 0.12);
    ctx.font = `700 ${Math.round(size * 0.16)}px monospace`;
    ctx.fillText('DIVISION', 0, r * 0.22);
  } else if (decalId === 'kuro_spec') {
    ctx.lineWidth = Math.max(3, size * 0.055);
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.85, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-r * 0.95, 0);
    ctx.lineTo(r * 0.95, 0);
    ctx.stroke();
    ctx.font = `900 ${Math.round(size * 0.24)}px monospace`;
    ctx.fillText('KURO', 0, -r * 0.34);
    ctx.fillText('SPEC', 0, r * 0.38);
  } else if (decalId === 'drift_club') {
    ctx.save();
    ctx.transform(1, 0, -0.22, 1, 0, 0);
    ctx.lineWidth = Math.max(3, size * 0.05);
    ctx.strokeRect(-r * 0.95, -r * 0.42, r * 1.9, r * 0.84);
    ctx.font = `900 ${Math.round(size * 0.24)}px sans-serif`;
    ctx.fillText('DRIFT', 0, -r * 0.08);
    ctx.font = `700 ${Math.round(size * 0.16)}px monospace`;
    ctx.fillText('CLUB', 0, r * 0.24);
    ctx.restore();
  } else if (decalId === 'v8_crest') {
    ctx.lineWidth = Math.max(3, size * 0.05);
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(-r * 0.85, i * r * 0.22);
      ctx.lineTo(-r * 0.45, i * r * 0.22 - r * 0.08);
      ctx.moveTo(r * 0.85, i * r * 0.22);
      ctx.lineTo(r * 0.45, i * r * 0.22 - r * 0.08);
      ctx.stroke();
    }
    ctx.font = `900 ${Math.round(size * 0.42)}px sans-serif`;
    ctx.fillText('V8', 0, 2);
  }

  const cleanTag = (customTag ?? '').trim().slice(0, 6).toUpperCase();
  if (cleanTag) {
    const yOff = decalId === 'none' ? 0 : r * 1.18;
    ctx.font = `900 ${Math.round(size * (decalId === 'none' ? 0.42 : 0.22))}px monospace`;
    ctx.fillText(cleanTag, 0, yOff);
  }
  ctx.restore();
}

export function createHoodLiveryTexture(
  spec: VehicleVisualSpec,
  maxAnisotropy = 4
): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const pattern = spec.vinylPattern ?? 'none';
  const decal = spec.decalId ?? 'none';
  const tag = (spec.customTag ?? '').trim();
  if (pattern === 'none' && decal === 'none' && !tag) return null;

  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, size, size);
  const vCol = spec.vinylColor || '#f8fafc';
  const dCol = spec.decalColor || '#f8fafc';

  if (pattern === 'carbon_hood') {
    ctx.fillStyle = '#141418';
    ctx.fillRect(28, 12, size - 56, size - 24);
    ctx.fillStyle = '#25252d';
    const step = 12;
    for (let y = 12; y < size - 12; y += step) {
      for (let x = 28; x < size - 28; x += step) {
        if (((x / step + y / step) & 1) === 0) {
          ctx.fillRect(x, y, step / 2, step);
        }
      }
    }
    ctx.strokeStyle = vCol;
    ctx.lineWidth = 6;
    ctx.strokeRect(28, 12, size - 56, size - 24);
  } else if (pattern === 'racing_stripes') {
    ctx.fillStyle = vCol;
    ctx.fillRect(194, 0, 50, size);
    ctx.fillRect(268, 0, 50, size);
    ctx.fillRect(182, 0, 6, size);
    ctx.fillRect(324, 0, 6, size);
  } else if (pattern === 'drift_camo') {
    ctx.fillStyle = vCol;
    const polys = [
      [[40, 40], [180, 20], [150, 140], [20, 120]],
      [[290, 60], [470, 30], [490, 170], [340, 190]],
      [[90, 250], [270, 210], [240, 340], [70, 360]],
      [[310, 300], [490, 280], [440, 450], [280, 430]],
      [[30, 400], [190, 390], [210, 495], [50, 495]]
    ];
    for (const poly of polys) {
      ctx.beginPath();
      poly.forEach(([x, y], idx) => (idx === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
      ctx.closePath();
      ctx.fill();
    }
  } else if (pattern === 'two_tone') {
    ctx.fillStyle = vCol;
    ctx.beginPath();
    ctx.moveTo(110, 0);
    ctx.lineTo(402, 0);
    ctx.lineTo(356, size * 0.72);
    ctx.lineTo(156, size * 0.72);
    ctx.closePath();
    ctx.fill();
  } else if (pattern === 'circuit_num') {
    ctx.fillStyle = vCol;
    ctx.fillRect(226, 0, 60, size);
    ctx.fillStyle = '#09090b';
    ctx.beginPath();
    ctx.arc(256, 256, 118, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = vCol;
    ctx.lineWidth = 10;
    ctx.stroke();
  } else if (pattern === 'side_slash') {
    ctx.fillStyle = vCol;
    ctx.beginPath();
    ctx.moveTo(40, 60);
    ctx.lineTo(120, 60);
    ctx.lineTo(220, 460);
    ctx.lineTo(140, 460);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(472, 60);
    ctx.lineTo(392, 60);
    ctx.lineTo(292, 460);
    ctx.lineTo(372, 460);
    ctx.closePath();
    ctx.fill();
  }

  if (decal !== 'none' || tag) {
    drawDecalGraphic(ctx, decal, 256, pattern === 'circuit_num' ? 248 : 265, 190, dCol, tag);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  return tex;
}

export function createSideLiveryTexture(
  spec: VehicleVisualSpec,
  maxAnisotropy = 4
): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const pattern = spec.vinylPattern ?? 'none';
  const decal = spec.decalId ?? 'none';
  const tag = (spec.customTag ?? '').trim();
  if (pattern === 'none' && decal === 'none' && !tag) return null;

  const w = 1024;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, w, h);
  const vCol = spec.vinylColor || '#f8fafc';
  const dCol = spec.decalColor || '#f8fafc';

  if (pattern === 'side_slash') {
    ctx.fillStyle = vCol;
    ctx.beginPath();
    ctx.moveTo(140, h);
    ctx.lineTo(440, h);
    ctx.lineTo(680, 12);
    ctx.lineTo(540, 12);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(490, h);
    ctx.lineTo(560, h);
    ctx.lineTo(790, 12);
    ctx.lineTo(720, 12);
    ctx.closePath();
    ctx.fill();
  } else if (pattern === 'two_tone') {
    ctx.fillStyle = vCol;
    ctx.fillRect(0, h * 0.56, w, h * 0.44);
    ctx.fillStyle = '#09090b';
    ctx.fillRect(0, h * 0.52, w, 10);
  } else if (pattern === 'racing_stripes') {
    ctx.fillStyle = vCol;
    ctx.fillRect(32, h * 0.74, w - 64, 16);
    ctx.fillRect(32, h * 0.64, w - 64, 6);
  } else if (pattern === 'drift_camo') {
    ctx.fillStyle = vCol;
    const blocks = [
      [[80, 180], [260, 110], [290, 240], [110, 245]],
      [[350, 30], [560, 20], [500, 150], [310, 130]],
      [[610, 140], [880, 70], [920, 220], [660, 240]]
    ];
    for (const poly of blocks) {
      ctx.beginPath();
      poly.forEach(([x, y], idx) => (idx === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
      ctx.closePath();
      ctx.fill();
    }
  } else if (pattern === 'circuit_num') {
    ctx.fillStyle = vCol;
    ctx.fillRect(0, h * 0.68, w, 24);
    ctx.fillStyle = '#09090b';
    ctx.beginPath();
    ctx.arc(512, 124, 92, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = vCol;
    ctx.lineWidth = 8;
    ctx.stroke();
  }

  if (decal !== 'none' || tag) {
    drawDecalGraphic(ctx, decal, 512, 122, 150, dCol, tag);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  return tex;
}

export function createCharacterEmblemTexture(
  emblem: CharacterEmblemId = 'none',
  accentColor = '#b3893b'
): THREE.CanvasTexture | null {
  if (typeof document === 'undefined' || emblem === 'none') return null;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, size, size);
  ctx.fillStyle = accentColor;
  ctx.strokeStyle = accentColor;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (emblem === 'lm_crest') {
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(64, 14);
    ctx.lineTo(108, 34);
    ctx.lineTo(98, 92);
    ctx.lineTo(64, 114);
    ctx.lineTo(30, 92);
    ctx.lineTo(20, 34);
    ctx.closePath();
    ctx.stroke();
    ctx.font = '900 32px monospace';
    ctx.fillText('L&M', 64, 65);
  } else if (emblem === 'apex_wing') {
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(16, 48);
    ctx.lineTo(112, 34);
    ctx.lineTo(96, 70);
    ctx.lineTo(28, 70);
    ctx.closePath();
    ctx.stroke();
    ctx.font = '900 22px sans-serif';
    ctx.fillText('APEX', 64, 94);
  } else if (emblem === 'drift_star') {
    ctx.lineWidth = 5;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const ang = (i * Math.PI) / 5 - Math.PI / 2;
      const rad = i % 2 === 0 ? 48 : 22;
      const x = 64 + Math.cos(ang) * rad;
      const y = 64 + Math.sin(ang) * rad;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.stroke();
  } else if (emblem === 'tactical_patch') {
    ctx.lineWidth = 5;
    ctx.strokeRect(20, 26, 88, 76);
    ctx.fillRect(28, 36, 72, 16);
    ctx.font = '800 22px monospace';
    ctx.fillText('DIV-1', 64, 78);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export interface SpoilerBuildResult {
  group: THREE.Group;
  wing: THREE.Object3D;
  postL: THREE.Object3D;
  postR: THREE.Object3D;
}

export function buildCustomSpoilerAssembly(
  style: SpoilerStyleId = 'street',
  bodyColor: string,
  accentColor: string
): SpoilerBuildResult {
  const group = new THREE.Group();
  const carbonMat = new THREE.MeshPhysicalMaterial({
    color: 0x12141a,
    metalness: 0.25,
    roughness: 0.3,
    roughnessMap: getMicroGrainRoughnessTexture('carbon'),
    clearcoat: 0.75,
    clearcoatRoughness: 0.14
  });
  const strutMat = new THREE.MeshStandardMaterial({
    color: 0x09090b,
    metalness: 0.8,
    roughness: 0.28
  });
  const bodyAccentMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(bodyColor || '#27272a'),
    metalness: 0.45,
    roughness: 0.28
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(accentColor || '#b3893b'),
    metalness: 0.65,
    roughness: 0.24
  });

  if (style === 'none') {
    const wing = new THREE.Object3D();
    wing.position.set(0, 1.2, -1.9);
    wing.visible = false;
    const postL = new THREE.Object3D();
    postL.position.set(-0.65, 0.98, -1.9);
    postL.visible = false;
    const postR = new THREE.Object3D();
    postR.position.set(0.65, 0.98, -1.9);
    postR.visible = false;
    group.add(wing, postL, postR);
    return { group, wing, postL, postR };
  }

  if (style === 'lip') {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.08, 0.22), bodyAccentMat);
    wing.position.set(0, 0.81, -2.1);
    wing.rotation.x = -0.22;
    const postL = new THREE.Object3D();
    postL.position.set(-0.65, 0.8, -2.1);
    const postR = new THREE.Object3D();
    postR.position.set(0.65, 0.8, -2.1);
    group.add(wing, postL, postR);
    return { group, wing, postL, postR };
  }

  if (style === 'ducktail') {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.22, 0.28), bodyAccentMat);
    wing.position.set(0, 0.88, -2.08);
    wing.rotation.x = -0.52;
    const edge = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.03, 0.05), trimMat);
    edge.position.set(0, 0.11, -0.11);
    wing.add(edge);
    const postL = new THREE.Object3D();
    postL.position.set(-0.65, 0.8, -2.06);
    const postR = new THREE.Object3D();
    postR.position.set(0.65, 0.8, -2.06);
    group.add(wing, postL, postR);
    return { group, wing, postL, postR };
  }

  if (style === 'gt_carbon') {
    const wing = new THREE.Group();
    wing.position.set(0, 1.3, -1.96);

    const mainFoil = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.06, 0.5), carbonMat);
    mainFoil.rotation.x = -0.12;
    const upperFlap = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.035, 0.18), trimMat);
    upperFlap.position.set(0, 0.055, -0.2);
    upperFlap.rotation.x = -0.35;

    const endplateGeo = new THREE.BoxGeometry(0.04, 0.34, 0.56);
    const endL = new THREE.Mesh(endplateGeo, carbonMat);
    endL.position.set(-1.07, -0.02, 0);
    const endR = new THREE.Mesh(endplateGeo, carbonMat);
    endR.position.set(1.07, -0.02, 0);
    wing.add(mainFoil, upperFlap, endL, endR);

    const postGeo = new THREE.BoxGeometry(0.06, 0.56, 0.22);
    const postL = new THREE.Mesh(postGeo, strutMat);
    postL.position.set(-0.62, 1.02, -1.96);
    const postR = new THREE.Mesh(postGeo, strutMat);
    postR.position.set(0.62, 1.02, -1.96);
    group.add(wing, postL, postR);
    return { group, wing, postL, postR };
  }

  if (style === 'swan_neck') {
    const wing = new THREE.Group();
    wing.position.set(0, 1.32, -2.02);

    const mainFoil = new THREE.Mesh(new THREE.BoxGeometry(2.18, 0.065, 0.54), carbonMat);
    mainFoil.rotation.x = -0.1;
    const endGeo = new THREE.BoxGeometry(0.04, 0.38, 0.62);
    const endL = new THREE.Mesh(endGeo, trimMat);
    endL.position.set(-1.09, -0.02, 0);
    const endR = new THREE.Mesh(endGeo, trimMat);
    endR.position.set(1.09, -0.02, 0);
    wing.add(mainFoil, endL, endR);

    const makeSwanPost = (xPos: number) => {
      const pGrp = new THREE.Group();
      pGrp.position.set(xPos, 0.98, -1.92);
      const upright = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.56, 0.14), strutMat);
      upright.position.set(0, 0.14, 0.08);
      upright.rotation.x = 0.2;
      const arch = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.07, 0.28), strutMat);
      arch.position.set(0, 0.42, -0.05);
      pGrp.add(upright, arch);
      return pGrp;
    };

    const postL = makeSwanPost(-0.56);
    const postR = makeSwanPost(0.56);
    group.add(wing, postL, postR);
    return { group, wing, postL, postR };
  }

  // Default: 'street'
  const wing = new THREE.Group();
  wing.position.set(0, 1.2, -1.9);
  const foil = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.07, 0.42), carbonMat);
  const endL = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.22, 0.44), trimMat);
  endL.position.set(-0.98, 0, 0);
  const endR = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.22, 0.44), trimMat);
  endR.position.set(0.98, 0, 0);
  wing.add(foil, endL, endR);

  const postGeo = new THREE.CylinderGeometry(0.04, 0.04, 0.42, 6);
  const postL = new THREE.Mesh(postGeo, strutMat);
  postL.position.set(-0.65, 0.98, -1.9);
  const postR = new THREE.Mesh(postGeo, strutMat);
  postR.position.set(0.65, 0.98, -1.9);
  group.add(wing, postL, postR);
  return { group, wing, postL, postR };
}

export function disposeObject3DResources(root: THREE.Object3D) {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.isMesh) {
      mesh.geometry?.dispose();
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const mat of mats) {
        if (!mat) continue;
        const std = mat as THREE.MeshPhysicalMaterial;
        if (std.map && !std.map.userData?.shared) std.map.dispose();
        if (std.roughnessMap && !std.roughnessMap.userData?.shared) std.roughnessMap.dispose();
        if (std.normalMap && !std.normalMap.userData?.shared) std.normalMap.dispose();
        mat.dispose();
      }
    }
  });
}
