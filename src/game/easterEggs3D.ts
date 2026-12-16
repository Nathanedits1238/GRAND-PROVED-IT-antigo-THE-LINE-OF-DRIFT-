import * as THREE from 'three';

function createSignCanvasTexture(
  width: number,
  height: number,
  maxAniso: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  draw(ctx, width, height);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, Math.max(1, maxAniso));
  return tex;
}

/**
 * 1. Secret Infinity Weapon (no outer glowing ring or beacon — meant to stay hidden in tree leaves)
 */
export function buildInfinityBlasterMesh(): THREE.Group {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.62, metalness: 0.35 });
  const railMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.24, metalness: 0.85 });
  const coilMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.22, metalness: 0.72 });
  const gripMat = new THREE.MeshStandardMaterial({ color: 0x27272a, roughness: 0.88, metalness: 0.08 });

  const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.11, 0.44), bodyMat);
  receiver.position.set(0, 0.03, 0.14);

  const upperRail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.032, 0.56), railMat);
  upperRail.position.set(0, 0.095, 0.24);

  const lowerBarrel = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.035, 0.54), railMat);
  lowerBarrel.position.set(0, 0.015, 0.26);

  const coreStrip = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.034, 0.34), coilMat);
  coreStrip.position.set(0, 0.056, 0.26);

  const stock = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.1, 0.2), gripMat);
  stock.position.set(0, 0.015, -0.14);

  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.14, 0.068), gripMat);
  grip.position.set(0, -0.075, -0.01);
  grip.rotation.x = 0.22;

  const cellDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.12, 12), coilMat);
  cellDrum.rotation.z = Math.PI * 0.5;
  cellDrum.position.set(0, -0.035, 0.15);

  g.add(receiver, upperRail, lowerBarrel, coreStrip, stock, grip, cellDrum);
  return g;
}

/**
 * 2. Super-Speed Yellow Sneakers (for trash bin Easter egg + inventory icon prop)
 */
export function buildTurboSneakersMesh(blinkEmissive = true): {
  group: THREE.Group;
  emissiveMat: THREE.MeshStandardMaterial;
} {
  const g = new THREE.Group();
  const yellowUpper = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    roughness: 0.36,
    metalness: 0.12,
    emissive: new THREE.Color(blinkEmissive ? 0xeab308 : 0x000000),
    emissiveIntensity: blinkEmissive ? 0.85 : 0
  });
  const soleMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.55, metalness: 0.05 });
  const darkTrimMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.72, metalness: 0.1 });

  const makeSingleShoe = (xOff: number, zOff: number, yaw: number, tiltZ: number) => {
    const shoe = new THREE.Group();
    shoe.position.set(xOff, 0, zOff);
    shoe.rotation.set(0.18, yaw, tiltZ);

    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.032, 0.28), soleMat);
    sole.position.set(0, 0.016, 0);

    const heel = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.088, 0.14), yellowUpper);
    heel.position.set(0, 0.072, -0.06);

    const toe = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.052, 0.14), yellowUpper);
    toe.position.set(0, 0.052, 0.065);

    const tongue = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.055, 0.05), darkTrimMat);
    tongue.position.set(0, 0.102, 0.005);
    tongue.rotation.x = -0.35;

    const wingL = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.042, 0.095), soleMat);
    wingL.position.set(-0.06, 0.086, -0.07);
    wingL.rotation.x = 0.28;
    const wingR = wingL.clone();
    wingR.position.x = 0.06;

    shoe.add(sole, heel, toe, tongue, wingL, wingR);
    return shoe;
  };

  g.add(makeSingleShoe(-0.085, 0.02, 0.22, -0.18), makeSingleShoe(0.085, -0.02, -0.28, 0.2));
  return { group: g, emissiveMat: yellowUpper };
}

/**
 * 3. Painted Physical Record Wall Mural showing exact Save Start Date
 */
export function buildSaveDateMuralMesh(
  playerNickname: string,
  saveStartedAt: string,
  maxAniso: number
): { group: THREE.Group; texture: THREE.CanvasTexture; formattedDate: string } {
  const parsed = new Date(saveStartedAt);
  const validDate = Number.isNaN(parsed.getTime()) ? new Date() : parsed;
  const pad = (n: number) => String(n).padStart(2, '0');
  const formattedDate = `${pad(validDate.getDate())}/${pad(validDate.getMonth() + 1)}/${validDate.getFullYear()} · ${pad(validDate.getHours())}:${pad(validDate.getMinutes())}`;

  const tex = createSignCanvasTexture(768, 384, maxAniso, (ctx, w, h) => {
    // Weathered urban concrete / spray-paint backdrop
    ctx.fillStyle = '#18181b';
    ctx.fillRect(0, 0, w, h);

    // Subtle paint speckles
    for (let i = 0; i < 420; i++) {
      const px = ((i * 197) % w);
      const py = ((i * 313) % h);
      ctx.fillStyle = i % 3 === 0 ? 'rgba(212,169,84,0.14)' : 'rgba(255,255,255,0.06)';
      ctx.fillRect(px, py, 3, 3);
    }

    // Stencil outer frame
    ctx.strokeStyle = '#b3893b';
    ctx.lineWidth = 6;
    ctx.strokeRect(18, 18, w - 36, h - 36);

    ctx.strokeStyle = '#52525b';
    ctx.lineWidth = 2;
    ctx.strokeRect(28, 28, w - 56, h - 56);

    // Header badge
    ctx.fillStyle = '#b3893b';
    ctx.fillRect(46, 44, 340, 36);
    ctx.fillStyle = '#09090b';
    ctx.font = 'bold 20px monospace';
    ctx.fillText('REGISTRO FÍSICO · ARQUIVO', 60, 69);

    ctx.fillStyle = '#a1a1aa';
    ctx.font = 'bold 18px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`PILOTO: ${playerNickname.slice(0, 16).toUpperCase()}`, w - 48, 68);
    ctx.textAlign = 'left';

    // Poetic inscription
    ctx.fillStyle = '#f4f4f5';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText('Neste muro ficou gravado o dia em que', 48, 134);
    ctx.fillText('você começou a guardar seu progresso com sabedoria:', 48, 168);

    // Highlighted exact date slab
    ctx.fillStyle = '#27272a';
    ctx.fillRect(48, 200, w - 96, 86);
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 3;
    ctx.strokeRect(48, 200, w - 96, 86);

    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 46px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(formattedDate, w / 2, 258);

    ctx.fillStyle = '#d4d4d8';
    ctx.font = 'italic 18px serif';
    ctx.fillText('“Memória na pedra, asfalto nos pneus · GPI Chronicle”', w / 2, 330);
    ctx.textAlign = 'left';
  });

  const g = new THREE.Group();
  const boardMat = new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 0.78,
    metalness: 0.08,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2
  });
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x27272a, roughness: 0.55, metalness: 0.45 });

  const panel = new THREE.Mesh(new THREE.BoxGeometry(5.2, 2.6, 0.08), [
    frameMat,
    frameMat,
    frameMat,
    frameMat,
    boardMat,
    frameMat
  ]);
  g.add(panel);

  return { group: g, texture: tex, formattedDate };
}

/**
 * 4. Interactive 3-City Scale Maquette hidden behind Mansão L&M's wardrobe
 */
export function buildCityMaquetteDiorama(): {
  group: THREE.Group;
  holoRimMat: THREE.MeshStandardMaterial;
  cityCluster: THREE.Group;
} {
  const group = new THREE.Group();

  const woodMat = new THREE.MeshStandardMaterial({ color: 0x3b2314, roughness: 0.68, metalness: 0.08 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd4a954, roughness: 0.25, metalness: 0.85 });
  const holoRimMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    roughness: 0.2,
    metalness: 0.65,
    emissive: new THREE.Color(0x0284c7),
    emissiveIntensity: 0.9
  });

  // Table legs & base plinth (y=0 sits flush on mansion floor)
  const legPositions = [
    [-0.78, -0.45],
    [0.78, -0.45],
    [-0.78, 0.45],
    [0.78, 0.45]
  ];
  for (const [lx, lz] of legPositions) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.78, 0.09), woodMat);
    leg.position.set(lx, 0.39, lz);
    group.add(leg);
  }

  const slab = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.09, 1.16), woodMat);
  slab.position.set(0, 0.82, 0);
  const rim = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.04, 1.2), holoRimMat);
  rim.position.set(0, 0.87, 0);
  const nameplate = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.045, 0.04), brassMat);
  nameplate.position.set(0, 0.82, 0.59);
  group.add(slab, rim, nameplate);

  // Miniature 3-Territory Landscape atop table (y = 0.89)
  const cityCluster = new THREE.Group();
  cityCluster.position.set(0, 0.89, 0);

  // Left section: The Laymed (Desert + Mesas + Oasis)
  const desertBase = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 0.03, 0.98),
    new THREE.MeshStandardMaterial({ color: 0xa16207, roughness: 0.92 })
  );
  desertBase.position.set(-0.56, 0.015, 0);
  const mesa1 = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.14, 0.18, 7),
    new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.9, flatShading: true })
  );
  mesa1.position.set(-0.66, 0.11, -0.2);
  const mesa2 = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.11, 0.13, 7),
    new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.9, flatShading: true })
  );
  mesa2.position.set(-0.46, 0.09, 0.22);
  const oasisPool = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.08, 0.02, 12),
    new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.15, metalness: 0.2 })
  );
  oasisPool.position.set(-0.54, 0.035, 0.02);
  cityCluster.add(desertBase, mesa1, mesa2, oasisPool);

  // Center section: The Chamed (Forest + Pines + Tiny Gold Mansion)
  const forestBase = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 0.03, 0.98),
    new THREE.MeshStandardMaterial({ color: 0x1e3a2f, roughness: 0.92 })
  );
  forestBase.position.set(0, 0.015, 0);
  const pineMat = new THREE.MeshStandardMaterial({ color: 0x14532d, roughness: 0.88 });
  const tinyPineCoords: Array<[number, number, number]> = [
    [-0.18, -0.32, 0.16],
    [0.14, -0.28, 0.19],
    [-0.16, 0.24, 0.17],
    [0.18, 0.3, 0.15],
    [-0.04, 0.12, 0.2]
  ];
  for (const [px, pz, ph] of tinyPineCoords) {
    const c = new THREE.Mesh(new THREE.ConeGeometry(0.055, ph, 7), pineMat);
    c.position.set(px, 0.03 + ph * 0.5, pz);
    cityCluster.add(c);
  }
  const tinyMansion = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.11), brassMat);
  tinyMansion.position.set(0.05, 0.07, -0.05);
  cityCluster.add(forestBase, tinyMansion);

  // Right section: The Jounnte (Urban Concrete + Skyscrapers + Coastal Dock)
  const cityBase = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 0.03, 0.98),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.82 })
  );
  cityBase.position.set(0.56, 0.015, 0);
  const towerGlassMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    roughness: 0.22,
    metalness: 0.72
  });
  const towerAccentMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: new THREE.Color(0x0284c7),
    emissiveIntensity: 0.65,
    roughness: 0.3
  });
  const miniTowers: Array<[number, number, number, number, number]> = [
    [0.44, -0.28, 0.09, 0.28, 0.09],
    [0.64, -0.24, 0.11, 0.36, 0.1],
    [0.46, 0.04, 0.1, 0.22, 0.09],
    [0.67, 0.08, 0.12, 0.42, 0.11],
    [0.48, 0.3, 0.09, 0.2, 0.09],
    [0.68, 0.32, 0.08, 0.16, 0.08]
  ];
  for (let i = 0; i < miniTowers.length; i++) {
    const [tx, tz, tw, th, td] = miniTowers[i];
    const twMesh = new THREE.Mesh(
      new THREE.BoxGeometry(tw, th, td),
      i === 3 ? towerAccentMat : towerGlassMat
    );
    twMesh.position.set(tx, 0.03 + th * 0.5, tz);
    cityCluster.add(twMesh);
  }
  cityCluster.add(cityBase);

  // Connecting Tiny Highway Bridges across the 3 regions
  const bridgeMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.5, metalness: 0.4 });
  const bridgeA = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.025, 0.06), bridgeMat);
  bridgeA.position.set(-0.28, 0.045, -0.14);
  const bridgeB = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.025, 0.06), bridgeMat);
  bridgeB.position.set(0.28, 0.045, 0.14);
  cityCluster.add(bridgeA, bridgeB);

  group.add(cityCluster);
  return { group, holoRimMat, cityCluster };
}

/**
 * 5. Alan's Family Cabin hidden deep inside The Chamed dense forest
 */
export function buildAlansFamilyCabin(
  maxAniso: number,
  enableLanternLight: boolean
): {
  group: THREE.Group;
  signTexture: THREE.CanvasTexture;
} {
  const group = new THREE.Group();

  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.94, metalness: 0.05 });
  const logWallMat = new THREE.MeshStandardMaterial({ color: 0x7c4a2d, roughness: 0.86, metalness: 0.04 });
  const darkTimberMat = new THREE.MeshStandardMaterial({ color: 0x3b2314, roughness: 0.9, metalness: 0.05 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.82, metalness: 0.14 });
  const shutterMat = new THREE.MeshStandardMaterial({ color: 0x1e3a2f, roughness: 0.78 });
  const windowGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfde68a,
    emissive: new THREE.Color(0xf59e0b),
    emissiveIntensity: 0.72,
    roughness: 0.25
  });
  const deckWoodMat = new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.88 });

  // Grounded stone & timber foundation (footprint ~ 12.6m x 9.6m)
  const foundation = new THREE.Mesh(new THREE.BoxGeometry(12.6, 0.72, 9.6), stoneMat);
  foundation.position.set(0, 0.36, 0);
  group.add(foundation);

  // Front wooden porch extension (south/front at -Z side -> entrance faces z = -5.8)
  const porchDeck = new THREE.Mesh(new THREE.BoxGeometry(12.6, 0.24, 3.2), deckWoodMat);
  porchDeck.position.set(0, 0.62, -6.2);
  const step1 = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.22, 0.75), deckWoodMat);
  step1.position.set(0, 0.38, -8.05);
  const step2 = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.2, 0.75), deckWoodMat);
  step2.position.set(0, 0.16, -8.72);
  group.add(porchDeck, step1, step2);

  // Main cabin body (log walls)
  const cabinBody = new THREE.Mesh(new THREE.BoxGeometry(11.4, 3.6, 8.6), logWallMat);
  cabinBody.position.set(0, 2.52, 0.1);
  group.add(cabinBody);

  // Dark corner timber posts
  for (const cx of [-5.72, 5.72]) {
    for (const cz of [-4.22, 4.42]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.32, 3.7, 0.32), darkTimberMat);
      post.position.set(cx, 2.55, cz);
      group.add(post);
    }
  }

  // Porch pillars & railing
  for (const px of [-5.8, -2.2, 2.2, 5.8]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 3.1, 8), darkTimberMat);
    col.position.set(px, 2.26, -7.45);
    group.add(col);
  }
  const railL = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.12, 0.12), darkTimberMat);
  railL.position.set(-4.0, 1.5, -7.45);
  const railR = railL.clone();
  railR.position.x = 4.0;
  group.add(railL, railR);

  // Warm wooden front door & side brass handle
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.55, 2.5, 0.16), darkTimberMat);
  door.position.set(0, 1.98, -4.22);
  const doorknob = new THREE.Mesh(
    new THREE.SphereGeometry(0.08, 8, 8),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.85, roughness: 0.25 })
  );
  doorknob.position.set(0.52, 1.92, -4.34);
  group.add(door, doorknob);

  // Warm lit cabin windows with shutters
  const addWindow = (wx: number, wy: number, wz: number, rotY = 0) => {
    const wg = new THREE.Group();
    wg.position.set(wx, wy, wz);
    wg.rotation.y = rotY;
    const pane = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.3, 0.12), windowGlowMat);
    const frameH = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.08, 0.16), darkTimberMat);
    const frameV = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.38, 0.16), darkTimberMat);
    const shL = new THREE.Mesh(new THREE.BoxGeometry(0.36, 1.36, 0.1), shutterMat);
    shL.position.x = -1.0;
    const shR = shL.clone();
    shR.position.x = 1.0;
    wg.add(pane, frameH, frameV, shL, shR);
    group.add(wg);
  };
  addWindow(-3.3, 2.65, -4.22, 0);
  addWindow(3.3, 2.65, -4.22, 0);
  addWindow(-5.72, 2.65, 0.2, Math.PI * 0.5);
  addWindow(5.72, 2.65, 0.2, -Math.PI * 0.5);

  // Pitched A-frame cabin roof & porch overhang
  const roofSlopeL = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.28, 11.2), roofMat);
  roofSlopeL.position.set(-3.15, 5.45, -0.4);
  roofSlopeL.rotation.z = 0.52;
  const roofSlopeR = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.28, 11.2), roofMat);
  roofSlopeR.position.set(3.15, 5.45, -0.4);
  roofSlopeR.rotation.z = -0.52;
  const ridgeBeam = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.45, 11.4), darkTimberMat);
  ridgeBeam.position.set(0, 7.12, -0.4);

  const porchAwning = new THREE.Mesh(new THREE.BoxGeometry(13.0, 0.22, 4.0), roofMat);
  porchAwning.position.set(0, 3.85, -6.1);
  porchAwning.rotation.x = 0.16;
  group.add(roofSlopeL, roofSlopeR, ridgeBeam, porchAwning);

  // Stacked Stone Chimney + Ember Hearth glow
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(1.5, 6.2, 1.5), stoneMat);
  chimney.position.set(4.9, 4.7, 2.4);
  const chimneyCap = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.28, 1.75), darkTimberMat);
  chimneyCap.position.set(4.9, 7.85, 2.4);
  group.add(chimney, chimneyCap);

  // Cozy porch bench (visual seating on left porch)
  const benchSeat = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.14, 0.65), deckWoodMat);
  benchSeat.position.set(-3.8, 1.15, -5.7);
  const benchBack = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.55, 0.1), deckWoodMat);
  benchBack.position.set(-3.8, 1.5, -5.4);
  group.add(benchSeat, benchBack);

  // Carved Family Sign Board on porch eaves + Wooden Mailbox at porch steps
  const signTexture = createSignCanvasTexture(512, 192, maxAniso, (ctx, w, h) => {
    ctx.fillStyle = '#3b2314';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#d4a954';
    ctx.lineWidth = 8;
    ctx.strokeRect(10, 10, w - 20, h - 20);
    ctx.fillStyle = '#fef3c7';
    ctx.font = 'bold 34px serif';
    ctx.textAlign = 'center';
    ctx.fillText('CASA DA FAMÍLIA DE ALAN', w / 2, 82);
    ctx.fillStyle = '#d4a954';
    ctx.font = 'bold 21px sans-serif';
    ctx.fillText('REFÚGIO ANTIGO · SERRA DE THE CHAMED', w / 2, 134);
  });
  const signMat = new THREE.MeshStandardMaterial({ map: signTexture, roughness: 0.72 });
  const signBoard = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.2, 0.14), [
    darkTimberMat,
    darkTimberMat,
    darkTimberMat,
    darkTimberMat,
    signMat,
    signMat
  ]);
  signBoard.position.set(0, 4.35, -7.95);
  group.add(signBoard);

  // Porch Lantern
  const lanternBody = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 10, 8),
    windowGlowMat
  );
  lanternBody.position.set(1.35, 3.2, -4.35);
  group.add(lanternBody);

  if (enableLanternLight) {
    const porchLight = new THREE.PointLight(0xfbbf24, 3.4, 24, 1.4);
    porchLight.position.set(0, 3.1, -6.2);
    group.add(porchLight);
  }

  // Mailbox near front right of stairs
  const mailPost = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.25, 8), darkTimberMat);
  mailPost.position.set(2.55, 0.625, -8.5);
  const mailBox = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.32, 0.56), shutterMat);
  mailBox.position.set(2.55, 1.32, -8.5);
  group.add(mailPost, mailBox);

  return { group, signTexture };
}
