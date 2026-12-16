import * as THREE from 'three';
import { VehicleCategory, SuspensionHeightId, Vehicle } from '../types/game';

function createVehicleLabelTexture(
  text: string,
  subtext: string,
  badgeBgColor: string,
  maxAniso: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = badgeBgColor;
  ctx.fillRect(0, 0, 512, 256);

  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 8;
  ctx.strokeRect(16, 16, 480, 224);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 36px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(text.toUpperCase(), 256, 100);

  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText(subtext.toUpperCase(), 256, 165);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, Math.max(1, maxAniso));
  return tex;
}

export function createTaxiSignTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#facc15';
  ctx.fillRect(0, 0, 256, 128);
  ctx.fillStyle = '#09090b';
  ctx.font = 'bold 64px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('TAXI', 128, 64);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, Math.max(1, maxAniso));
  return tex;
}

export function createBusSignTexture(line: string, dest: string, maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#09090b';
  ctx.fillRect(0, 0, 512, 128);
  ctx.fillStyle = '#fbbf24';
  ctx.font = 'bold 40px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${line} ${dest}`.toUpperCase(), 256, 64);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, Math.max(1, maxAniso));
  return tex;
}

function createCheckerboardTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  const cols = 8;
  const rows = 2;
  const w = 256 / cols;
  const h = 64 / rows;
  for (let c = 0; c < cols; c++) {
    for (let r = 0; r < rows; r++) {
      ctx.fillStyle = (c + r) % 2 === 0 ? '#18181b' : '#f8fafc';
      ctx.fillRect(c * w, r * h, w, h);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.repeat.set(4, 1);
  tex.anisotropy = Math.min(8, Math.max(1, maxAniso));
  return tex;
}

export interface CompositeVehicleBuildResult {
  group: THREE.Group;
  wheels: THREE.Mesh[];
  textures: THREE.Texture[];
}

export function buildCompositeVehicleMesh(
  vehicle: Pick<Vehicle, 'category' | 'color' | 'suspensionHeight'>,
  maxAniso: number,
  isTrafficNPC = false
): CompositeVehicleBuildResult {
  const group = new THREE.Group();
  const wheels: THREE.Mesh[] = [];
  const textures: THREE.Texture[] = [];

  const baseCol = new THREE.Color(vehicle.color || '#3b82f6');
  const cat: VehicleCategory = (vehicle.category || 'jdm') as VehicleCategory;
  const susp: SuspensionHeightId = vehicle.suspensionHeight || 'medium';

  const suspLiftY = susp === 'low' ? -0.12 : susp === 'high' ? 0.32 : 0.0;

  const bodyMat = new THREE.MeshStandardMaterial({
    color: baseCol,
    roughness: 0.32,
    metalness: 0.55
  });
  // Tinted translucent glass so interior passengers and driver are visible
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x93c5fd,
    transparent: true,
    opacity: 0.45,
    roughness: 0.12,
    metalness: 0.75
  });
  const darkGlassMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    transparent: true,
    opacity: 0.65,
    roughness: 0.15,
    metalness: 0.8
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.2,
    metalness: 0.95
  });
  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x18181b,
    roughness: 0.88,
    metalness: 0.05
  });
  const rimMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.3,
    metalness: 0.8
  });

  const addWheel = (wx: number, wy: number, wz: number, wRadius = 0.38, wWidth = 0.26) => {
    const wheelGrp = new THREE.Group();
    wheelGrp.position.set(wx, wy + suspLiftY, wz);
    const tire = new THREE.Mesh(
      new THREE.CylinderGeometry(wRadius, wRadius, wWidth, 18),
      tireMat
    );
    tire.rotation.z = Math.PI * 0.5;
    const rim = new THREE.Mesh(
      new THREE.CylinderGeometry(wRadius * 0.58, wRadius * 0.58, wWidth + 0.02, 12),
      rimMat
    );
    rim.rotation.z = Math.PI * 0.5;
    wheelGrp.add(tire, rim);
    group.add(wheelGrp);
    wheels.push(tire);
  };

  // Helper to create a seated driver or passenger figure inside the vehicle
  const addSeatedPerson = (
    px: number,
    py: number,
    pz: number,
    shirtHex: number,
    skinHex: number,
    hairHex: number,
    isDriver = false,
    scale = 1.0
  ) => {
    const person = new THREE.Group();
    person.position.set(px, py, pz);
    person.scale.set(scale, scale, scale);

    // Torso
    const torsoMat = new THREE.MeshStandardMaterial({ color: shirtHex, roughness: 0.6 });
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.44, 0.26), torsoMat);
    torso.position.set(0, 0.24, 0);

    // Head
    const skinMat = new THREE.MeshStandardMaterial({ color: skinHex, roughness: 0.75 });
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), skinMat);
    head.position.set(0, 0.54, 0.02);

    // Hair
    const hairMat = new THREE.MeshStandardMaterial({ color: hairHex, roughness: 0.85 });
    const hair = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.24), hairMat);
    hair.position.set(0, 0.61, -0.01);

    person.add(torso, head, hair);

    // Arms
    const armMat = new THREE.MeshStandardMaterial({ color: shirtHex, roughness: 0.6 });
    if (isDriver) {
      const armL = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.32, 6), armMat);
      armL.position.set(-0.18, 0.26, 0.16);
      armL.rotation.x = Math.PI * 0.38;
      armL.rotation.z = -0.15;

      const armR = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.32, 6), armMat);
      armR.position.set(0.18, 0.26, 0.16);
      armR.rotation.x = Math.PI * 0.38;
      armR.rotation.z = 0.15;

      // Steering wheel
      const wheel = new THREE.Mesh(
        new THREE.TorusGeometry(0.13, 0.022, 6, 14),
        new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.4 })
      );
      wheel.position.set(0, 0.32, 0.3);
      wheel.rotation.x = -Math.PI * 0.25;

      person.add(armL, armR, wheel);
    } else {
      const armL = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.28, 6), armMat);
      armL.position.set(-0.19, 0.2, 0.06);
      armL.rotation.x = Math.PI * 0.15;

      const armR = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.28, 6), armMat);
      armR.position.set(0.19, 0.2, 0.06);
      armR.rotation.x = Math.PI * 0.15;

      person.add(armL, armR);
    }

    group.add(person);
  };

  if (cat === 'taxi') {
    // 1. Urban Taxi (Táxi com letreiro iluminado, faixas xadrez, motorista e passageiro)
    const taxiMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      roughness: 0.25,
      metalness: 0.4
    });
    const chassisY = 0.52 + suspLiftY;

    // Sedan body
    const bodyLower = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.68, 4.3), taxiMat);
    bodyLower.position.set(0, chassisY, 0);

    // Cabin glass
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.56, 2.3), glassMat);
    cabin.position.set(0, chassisY + 0.58, -0.1);

    // Roof
    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.08, 1.9), taxiMat);
    roof.position.set(0, chassisY + 0.88, -0.1);

    // Checkerboard side decal
    const checkerTex = createCheckerboardTexture(maxAniso);
    textures.push(checkerTex);
    const checkerMat = new THREE.MeshStandardMaterial({
      map: checkerTex,
      roughness: 0.4,
      transparent: true
    });
    const sideStripeR = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 0.22), checkerMat);
    sideStripeR.position.set(0.96, chassisY + 0.1, 0);
    sideStripeR.rotation.y = Math.PI * 0.5;

    const sideStripeL = sideStripeR.clone();
    sideStripeL.position.x = -0.96;
    sideStripeL.rotation.y = -Math.PI * 0.5;

    // Roof TAXI sign box
    const signTex = createTaxiSignTexture(maxAniso);
    textures.push(signTex);
    const signMat = new THREE.MeshStandardMaterial({
      map: signTex,
      emissive: 0xfacc15,
      emissiveIntensity: 0.4,
      roughness: 0.2
    });
    const signBox = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.18, 0.28), signMat);
    signBox.position.set(0, chassisY + 1.02, 0);

    group.add(bodyLower, cabin, roof, sideStripeR, sideStripeL, signBox);

    // Interior seats
    const seatMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.8 });
    const seatDriver = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.5, 0.45), seatMat);
    seatDriver.position.set(-0.45, chassisY + 0.25, 0.1);
    const seatRear = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.5, 0.45), seatMat);
    seatRear.position.set(0, chassisY + 0.25, -0.7);
    group.add(seatDriver, seatRear);

    // Driver (seated front-left)
    addSeatedPerson(-0.45, chassisY + 0.32, 0.12, 0x1e3a5f, 0xd99b72, 0x18181b, true);
    // Passenger (seated rear-right)
    addSeatedPerson(0.42, chassisY + 0.32, -0.65, 0x991b1b, 0xf2c6a6, 0x78350f, false);

    addWheel(-0.96, 0.36, 1.35, 0.36, 0.24);
    addWheel(0.96, 0.36, 1.35, 0.36, 0.24);
    addWheel(-0.96, 0.36, -1.35, 0.36, 0.24);
    addWheel(0.96, 0.36, -1.35, 0.36, 0.24);
  } else if (cat === 'bus') {
    // 2. City Transit Bus (Ônibus Metropolitano com janelas panorâmicas, motorista e 4 passageiros)
    const busBodyMat = new THREE.MeshStandardMaterial({
      color: 0x2563eb,
      roughness: 0.35,
      metalness: 0.3
    });
    const busRoofMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.4,
      metalness: 0.1
    });
    const chassisY = 1.05 + suspLiftY;

    // Main lower body
    const lowerBody = new THREE.Mesh(new THREE.BoxGeometry(2.5, 1.1, 8.4), busBodyMat);
    lowerBody.position.set(0, chassisY - 0.2, 0);

    // Panoramic glass cabin
    const cabinGlass = new THREE.Mesh(new THREE.BoxGeometry(2.46, 1.4, 7.8), glassMat);
    cabinGlass.position.set(0, chassisY + 0.85, 0);

    // Bus Roof
    const busRoof = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.28, 8.5), busRoofMat);
    busRoof.position.set(0, chassisY + 1.62, 0);

    // Front digital destination display
    const signTex = createBusSignTexture('101', 'SERRA / CENTRO', maxAniso);
    textures.push(signTex);
    const signBoard = new THREE.Mesh(
      new THREE.PlaneGeometry(1.8, 0.42),
      new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.2 })
    );
    signBoard.position.set(0, chassisY + 1.35, 4.22);

    // Bus front bumper & headlights
    const bumper = new THREE.Mesh(
      new THREE.BoxGeometry(2.52, 0.4, 0.3),
      new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.6 })
    );
    bumper.position.set(0, chassisY - 0.55, 4.25);

    group.add(lowerBody, cabinGlass, busRoof, signBoard, bumper);

    // Bus seats inside
    const busSeatMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 });
    [-2.2, -0.6, 1.0, 2.4].forEach((sz) => {
      const seatL = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.45, 0.48), busSeatMat);
      seatL.position.set(-0.75, chassisY + 0.3, sz);
      const seatR = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.45, 0.48), busSeatMat);
      seatR.position.set(0.75, chassisY + 0.3, sz);
      group.add(seatL, seatR);
    });

    // Bus Driver (front-left cabin)
    addSeatedPerson(-0.72, chassisY + 0.42, 3.2, 0x1e3a5f, 0x8a5130, 0x1c1917, true, 1.05);

    // Passengers inside bus
    addSeatedPerson(-0.75, chassisY + 0.4, 2.4, 0xd97706, 0xf2c6a6, 0x92400e, false, 0.95);
    addSeatedPerson(0.75, chassisY + 0.4, 1.0, 0x059669, 0xb8764c, 0x18181b, false, 0.95);
    addSeatedPerson(-0.75, chassisY + 0.4, -0.6, 0x7c3aed, 0xd99b72, 0x451a03, false, 0.95);
    addSeatedPerson(0.75, chassisY + 0.4, -2.2, 0xdc2626, 0x623922, 0x18181b, false, 0.95);

    // 6 bus wheels (rear dual-axle)
    addWheel(-1.24, 0.45, 2.6, 0.52, 0.32);
    addWheel(1.24, 0.45, 2.6, 0.52, 0.32);
    addWheel(-1.24, 0.45, -1.8, 0.52, 0.32);
    addWheel(1.24, 0.45, -1.8, 0.52, 0.32);
    addWheel(-1.24, 0.45, -3.1, 0.52, 0.32);
    addWheel(1.24, 0.45, -3.1, 0.52, 0.32);
  } else if (cat === 'garbage_truck') {
    // 3. Garbage Truck (Caminhão Coletor de Lixo com equipe)
    const cabMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.4, metalness: 0.3 });
    const compactorMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.5, metalness: 0.2 });
    const chassisY = 1.1 + suspLiftY;

    const cab = new THREE.Mesh(new THREE.BoxGeometry(2.3, 2.2, 2.1), cabMat);
    cab.position.set(0, chassisY, 1.6);
    const cabWindshield = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.1, 0.12), glassMat);
    cabWindshield.position.set(0, chassisY + 0.35, 2.62);

    const compactor = new THREE.Mesh(new THREE.BoxGeometry(2.5, 2.8, 3.8), compactorMat);
    compactor.position.set(0, chassisY + 0.25, -1.1);

    const beacon = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.18, 0.22, 10),
      new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 0.9 })
    );
    beacon.position.set(0.8, chassisY + 1.25, 2.1);

    group.add(cab, cabWindshield, compactor, beacon);

    // Garbage truck driver + partner
    addSeatedPerson(-0.55, chassisY + 0.2, 1.7, 0xf97316, 0x8a5130, 0x18181b, true);
    addSeatedPerson(0.55, chassisY + 0.2, 1.7, 0xf97316, 0xd99b72, 0x451a03, false);

    // 6 wheels
    addWheel(-1.18, 0.42, 1.8, 0.48, 0.32);
    addWheel(1.18, 0.42, 1.8, 0.48, 0.32);
    addWheel(-1.18, 0.42, -0.6, 0.48, 0.32);
    addWheel(1.18, 0.42, -0.6, 0.48, 0.32);
    addWheel(-1.18, 0.42, -2.0, 0.48, 0.32);
    addWheel(1.18, 0.42, -2.0, 0.48, 0.32);
  } else if (cat === 'fire_truck') {
    // 4. Fire Truck (Caminhão dos Bombeiros com socorristas)
    const fireMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.3, metalness: 0.6 });
    const ladderMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.2, metalness: 0.9 });
    const chassisY = 1.15 + suspLiftY;

    const cab = new THREE.Mesh(new THREE.BoxGeometry(2.3, 2.2, 2.2), fireMat);
    cab.position.set(0, chassisY, 1.6);
    const bodyBox = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.4, 4.2), fireMat);
    bodyBox.position.set(0, chassisY + 0.1, -1.0);

    const ladder = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.38, 4.8), ladderMat);
    ladder.position.set(0, chassisY + 1.55, -0.8);

    const lightbar = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 0.2, 0.4),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.9 })
    );
    lightbar.position.set(0, chassisY + 1.25, 2.0);

    group.add(cab, bodyBox, ladder, lightbar);

    // Firefighter crew
    addSeatedPerson(-0.55, chassisY + 0.25, 1.7, 0x1e293b, 0xb8764c, 0x18181b, true);
    addSeatedPerson(0.55, chassisY + 0.25, 1.7, 0x1e293b, 0xf2c6a6, 0x78350f, false);

    addWheel(-1.22, 0.45, 1.8, 0.5, 0.34);
    addWheel(1.22, 0.45, 1.8, 0.5, 0.34);
    addWheel(-1.22, 0.45, -0.8, 0.5, 0.34);
    addWheel(1.22, 0.45, -0.8, 0.5, 0.34);
    addWheel(-1.22, 0.45, -2.2, 0.5, 0.34);
    addWheel(1.22, 0.45, -2.2, 0.5, 0.34);
  } else if (cat === 'ambulance') {
    // 5. Ambulance (Ambulância Resgate UTI)
    const ambMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4, metalness: 0.2 });
    const chassisY = 1.0 + suspLiftY;

    const cab = new THREE.Mesh(new THREE.BoxGeometry(2.1, 2.0, 1.8), ambMat);
    cab.position.set(0, chassisY, 1.3);
    const medBox = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.4, 3.4), ambMat);
    medBox.position.set(0, chassisY + 0.2, -0.8);

    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(2.24, 0.32, 5.0),
      new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.3 })
    );
    stripe.position.set(0, chassisY, 0);

    const lightbar = new THREE.Mesh(
      new THREE.BoxGeometry(1.2, 0.18, 0.35),
      new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 0.85 })
    );
    lightbar.position.set(0, chassisY + 1.4, 1.2);

    group.add(cab, medBox, stripe, lightbar);

    // Paramedic driver & navigator
    addSeatedPerson(-0.5, chassisY + 0.2, 1.35, 0x0284c7, 0xf2c6a6, 0x18181b, true);
    addSeatedPerson(0.5, chassisY + 0.2, 1.35, 0x0284c7, 0xd99b72, 0x78350f, false);

    addWheel(-1.12, 0.4, 1.5, 0.42, 0.28);
    addWheel(1.12, 0.4, 1.5, 0.42, 0.28);
    addWheel(-1.12, 0.4, -1.2, 0.42, 0.28);
    addWheel(1.12, 0.4, -1.2, 0.42, 0.28);
  } else if (cat === 'moving_truck') {
    // 6. Moving Truck (Caminhão de Mudança)
    const cabMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.4, metalness: 0.4 });
    const boxMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.6, metalness: 0.1 });
    const chassisY = 1.1 + suspLiftY;

    const cab = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.0, 1.8), cabMat);
    cab.position.set(0, chassisY, 1.5);
    const cargoBox = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.8, 4.4), boxMat);
    cargoBox.position.set(0, chassisY + 0.3, -1.0);

    const tex = createVehicleLabelTexture('L&M MUDANÇAS', 'EXPRESS 24H', '#2563eb', maxAniso);
    textures.push(tex);
    const sideDecal = new THREE.Mesh(
      new THREE.PlaneGeometry(2.4, 1.2),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5 })
    );
    sideDecal.position.set(1.21, chassisY + 0.3, -1.0);
    sideDecal.rotation.y = Math.PI * 0.5;
    const sideDecalL = sideDecal.clone();
    sideDecalL.position.x = -1.21;
    sideDecalL.rotation.y = -Math.PI * 0.5;

    group.add(cab, cargoBox, sideDecal, sideDecalL);

    // Driver & helper
    addSeatedPerson(-0.52, chassisY + 0.2, 1.5, 0x166534, 0xb8764c, 0x18181b, true);
    addSeatedPerson(0.52, chassisY + 0.2, 1.5, 0x3b82f6, 0xf2c6a6, 0x451a03, false);

    addWheel(-1.18, 0.42, 1.7, 0.45, 0.3);
    addWheel(1.18, 0.42, 1.7, 0.45, 0.3);
    addWheel(-1.18, 0.42, -1.1, 0.45, 0.3);
    addWheel(1.18, 0.42, -1.1, 0.45, 0.3);
    addWheel(-1.18, 0.42, -2.4, 0.45, 0.3);
    addWheel(1.18, 0.42, -2.4, 0.45, 0.3);
  } else if (cat === 'heavy_cargo') {
    // 7. Heavy Cargo Semi
    const cabMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.3, metalness: 0.7 });
    const trailerMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.5, metalness: 0.5 });
    const chassisY = 1.15 + suspLiftY;

    const cab = new THREE.Mesh(new THREE.BoxGeometry(2.3, 2.5, 2.4), cabMat);
    cab.position.set(0, chassisY, 2.0);
    const exhaustL = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.2, 8), chromeMat);
    exhaustL.position.set(-1.1, chassisY + 1.2, 1.0);
    const exhaustR = exhaustL.clone();
    exhaustR.position.x = 1.1;

    const trailer = new THREE.Mesh(new THREE.BoxGeometry(2.5, 2.6, 5.6), trailerMat);
    trailer.position.set(0, chassisY + 0.1, -1.6);

    group.add(cab, exhaustL, exhaustR, trailer);

    // Trucker driver
    addSeatedPerson(-0.55, chassisY + 0.3, 2.0, 0x854d0e, 0x623922, 0x18181b, true);

    addWheel(-1.22, 0.45, 2.2, 0.48, 0.32);
    addWheel(1.22, 0.45, 2.2, 0.48, 0.32);
    addWheel(-1.22, 0.45, 0.4, 0.48, 0.32);
    addWheel(1.22, 0.45, 0.4, 0.48, 0.32);
    addWheel(-1.22, 0.45, -0.8, 0.48, 0.32);
    addWheel(1.22, 0.45, -0.8, 0.48, 0.32);
    addWheel(-1.22, 0.45, -3.2, 0.48, 0.32);
    addWheel(1.22, 0.45, -3.2, 0.48, 0.32);
  } else if (cat === 'monster_truck') {
    // 8. Monster Truck
    const chassisY = 1.35 + suspLiftY;
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.2, 3.6), bodyMat);
    body.position.set(0, chassisY, 0);
    const rollCage = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.9, 2.0), chromeMat);
    rollCage.position.set(0, chassisY + 0.9, -0.1);
    group.add(body, rollCage);

    addSeatedPerson(-0.35, chassisY + 0.4, 0.0, 0xd97706, 0xf2c6a6, 0x18181b, true);

    addWheel(-1.25, 0.82, 1.4, 0.88, 0.58);
    addWheel(1.25, 0.82, 1.4, 0.88, 0.58);
    addWheel(-1.25, 0.82, -1.4, 0.88, 0.58);
    addWheel(1.25, 0.82, -1.4, 0.88, 0.58);
  } else if (cat === 'suv_lifted') {
    // 9. Lifted SUV / Picape
    const chassisY = 0.95 + suspLiftY;
    const suvBody = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.4, 4.2), bodyMat);
    suvBody.position.set(0, chassisY, 0);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.9, 2.4), glassMat);
    roof.position.set(0, chassisY + 1.15, -0.2);
    group.add(suvBody, roof);

    addSeatedPerson(-0.45, chassisY + 0.5, 0.05, 0x334155, 0xd99b72, 0x18181b, true);
    addSeatedPerson(0.45, chassisY + 0.5, 0.05, 0x047857, 0xf2c6a6, 0x92400e, false);

    addWheel(-1.08, 0.62, 1.5, 0.62, 0.38);
    addWheel(1.08, 0.62, 1.5, 0.62, 0.38);
    addWheel(-1.08, 0.62, -1.5, 0.62, 0.38);
    addWheel(1.08, 0.62, -1.5, 0.62, 0.38);
  } else if (cat === 'classic_90s') {
    // 10. 1990s Classic Car
    const chassisY = 0.52 + suspLiftY;
    const mainBody = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.72, 4.0), bodyMat);
    mainBody.position.set(0, chassisY, 0);
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.58, 2.1), glassMat);
    cabin.position.set(0, chassisY + 0.62, -0.1);
    group.add(mainBody, cabin);

    addSeatedPerson(-0.42, chassisY + 0.25, 0.05, 0x4f46e5, 0xb8764c, 0x18181b, true);
    addSeatedPerson(0.42, chassisY + 0.25, 0.05, 0xdb2777, 0xf2c6a6, 0x78350f, false);

    addWheel(-0.95, 0.36, 1.3, 0.36, 0.24);
    addWheel(0.95, 0.36, 1.3, 0.36, 0.24);
    addWheel(-0.95, 0.36, -1.3, 0.36, 0.24);
    addWheel(0.95, 0.36, -1.3, 0.36, 0.24);
  } else if (cat === 'modern_2010s') {
    // 11. Modern 2010+ Car
    const chassisY = 0.48 + suspLiftY;
    const mainBody = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.62, 4.3), bodyMat);
    mainBody.position.set(0, chassisY, 0);
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.52, 2.2), glassMat);
    canopy.position.set(0, chassisY + 0.55, -0.15);
    group.add(mainBody, canopy);

    addSeatedPerson(-0.42, chassisY + 0.25, 0.0, 0x0284c7, 0xd99b72, 0x18181b, true);
    addSeatedPerson(0.42, chassisY + 0.25, 0.0, 0x9333ea, 0xf2c6a6, 0x451a03, false);

    addWheel(-0.98, 0.34, 1.4, 0.35, 0.26);
    addWheel(0.98, 0.34, 1.4, 0.35, 0.26);
    addWheel(-0.98, 0.34, -1.4, 0.35, 0.26);
    addWheel(0.98, 0.34, -1.4, 0.35, 0.26);
  } else {
    // 12. Standard default car / jdm / muscle / super / police
    const chassisY = 0.5 + suspLiftY;
    const carBody = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.7, 4.2), bodyMat);
    carBody.position.set(0, chassisY, 0);
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.55, 2.2), glassMat);
    cabin.position.set(0, chassisY + 0.6, -0.1);
    group.add(carBody, cabin);

    if (cat === 'police') {
      const pLight = new THREE.Mesh(
        new THREE.BoxGeometry(1.1, 0.18, 0.35),
        new THREE.MeshStandardMaterial({ color: 0x3b82f6, emissive: 0x1d4ed8, emissiveIntensity: 0.9 })
      );
      pLight.position.set(0, chassisY + 1.0, 0);
      group.add(pLight);

      // Police officers in uniform
      addSeatedPerson(-0.42, chassisY + 0.28, 0.05, 0x1e3a5f, 0x8a5130, 0x18181b, true);
      addSeatedPerson(0.42, chassisY + 0.28, 0.05, 0x1e3a5f, 0xd99b72, 0x18181b, false);
    } else {
      // Driver + passenger
      addSeatedPerson(-0.42, chassisY + 0.28, 0.05, 0x3b82f6, 0xd99b72, 0x18181b, true);
      addSeatedPerson(0.42, chassisY + 0.28, 0.05, 0xef4444, 0xf2c6a6, 0x78350f, false);
    }

    addWheel(-0.96, 0.36, 1.35, 0.36, 0.25);
    addWheel(0.96, 0.36, 1.35, 0.36, 0.25);
    addWheel(-0.96, 0.36, -1.35, 0.36, 0.25);
    addWheel(0.96, 0.36, -1.35, 0.36, 0.25);
  }

  return { group, wheels, textures };
}
