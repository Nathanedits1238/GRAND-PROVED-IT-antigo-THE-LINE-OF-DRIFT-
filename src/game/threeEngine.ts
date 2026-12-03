import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  Vehicle,
  MapId,
  LocomotionMode,
  BorderCrossingPrompt,
  NearbyLocationInfo,
  AccessibleLocationDef,
  CharacterProfileConfig,
  RemotePeerState,
  DifficultyLevel,
  DifficultyPresetConfig,
  NearbyVehiclePrompt,
  PhotoFilterId,
  PhotoCameraState,
  ReplayTimelineState
} from '../types/game';
import { ACCESSIBLE_LOCATIONS, DEFAULT_CHARACTER, getDifficultyPreset } from '../data/gameData';
import { audioEngine, CityEnvironment, GroundSurfaceType } from '../audio/audioEngine';
import { detectDeviceGraphicsCapability } from '../utils/deviceCapabilities';

export interface CityBlockRect {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  biome: 'city' | 'forest' | 'desert';
  isAlleyQuarter?: boolean;
  topY?: number;
}

export interface AtlasLandZone {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  biome: 'city' | 'forest' | 'desert' | 'bridge';
  label?: string;
}

export interface BorderGateDef {
  id: string;
  fromMap: MapId;
  toMap: MapId;
  toMapName: string;
  signTitle: string;
  tollCost: number;
  x: number;
  z: number;
  signRotY: number;
  acceptX: number;
  acceptZ: number;
  acceptHeading: number;
  rejectX: number;
  rejectZ: number;
  rejectHeading: number;
}

export interface CopRadarPoint {
  x: number;
  z: number;
  heading: number;
}

export interface GameTelemetry {
  speed: number;
  rpm: number;
  gear: number;
  driftScore: number;
  driftCombo: number;
  isDrifting: boolean;
  nitroAmount: number;
  isNitroActive: boolean;
  heatLevel: number;
  escapeProgress: number;
  copCount: number;
  copsDestroyed: number;
  escapesCompleted: number;
  isBusted: boolean;
  gameOverReason: 'busted' | 'hp_zero' | null;
  hasEscaped: boolean;
  playerHealth: number;
  environment: CityEnvironment;
  zoneName: string;
  mapId: MapId;
  locomotionMode: LocomotionMode;
  isHiddenFromCops: boolean;
  playerX: number;
  playerY: number;
  playerZ: number;
  playerHeading: number;
  cops: CopRadarPoint[];
  isPolicePursuing: boolean;
  activeGps?: { name: string; x: number; z: number; distance: number } | null;
  borderPrompt?: BorderCrossingPrompt | null;
  nearbyLocation?: NearbyLocationInfo | null;
  insideLocationId?: string | null;
  leanInstability: number;
  isFallen: boolean;
  vulnerableSeconds: number;
  lastFallDamage: number;
  remotePeers: RemotePeerState[];
  destroyedBuildingCount: number;
  raceTargetDistance?: number | null;
  canExitVehicle: boolean;
  nearbyVehiclePrompt?: NearbyVehiclePrompt | null;
  isPhotoMode: boolean;
  replayTimeline?: ReplayTimelineState | null;
  photoCamera?: PhotoCameraState | null;
}

export interface ParkedVehicleInstance {
  id: string;
  name: string;
  mode: LocomotionMode;
  x: number;
  y: number;
  z: number;
  heading: number;
  mesh: THREE.Group;
  color?: string;
  isCivilian?: boolean;
}

export interface ReplaySnapshot {
  timeSec: number;
  posX: number;
  posY: number;
  posZ: number;
  velX: number;
  velY: number;
  velZ: number;
  heading: number;
  speed: number;
  steerAngle: number;
  driftAngle: number;
  isDrifting: boolean;
  isNitroActive: boolean;
  locomotionMode: LocomotionMode;
  playerHealth: number;
  heatLevel: number;
  driftScore: number;
  isFallen: boolean;
  bodyRoll: number;
  bodyPitch: number;
  wheelRot: number;
  suspOffset: number;
}

const _tempLook = new THREE.Vector3();

export const CITY_WORLD_LIMIT = 1920;

export const ATLAS_DRIVABLE_ZONES: AtlasLandZone[] = [
  // Unified Continuous Mega-Atlas (The Jounnte, The Chamed & The Laymed fully connected with zero gaps)
  { minX: -1800, maxX: 1800, minZ: -1800, maxZ: 1800, biome: 'city', label: 'Mega-Atlas Unificado' },
  { minX: 720, maxX: 1080, minZ: 300, maxZ: 800, biome: 'city', label: 'Praia & Costa' },
  { minX: -1080, maxX: 440, minZ: 680, maxZ: 1160, biome: 'forest', label: 'Avenida Principal' },
  { minX: -1800, maxX: -1020, minZ: -1760, maxZ: -600, biome: 'desert', label: 'Vales do Deserto' }
];

export const ATLAS_BORDER_GATES: BorderGateDef[] = [];

export function getMapSpawnPoint(mapId: MapId): { x: number; z: number; heading: number } {
  if (mapId === 'the_chamed') return { x: 200, z: 320, heading: 0 };
  if (mapId === 'the_laymed') return { x: -1320, z: -1100, heading: 0 };
  return { x: 1200, z: 1000, heading: 0 };
}

function buildAllAtlasBlocks(): CityBlockRect[] {
  const blocks: CityBlockRect[] = [];

  // 1. THE JOUNNTE (City - Top Left, Expanded Grid with 6 N-S avenues & 8 E-W streets)
  // N-S Avenues: X = 1680, 1520, 1360, 1200, 1040, 880, 740
  // E-W Streets: Z = 1640, 1480, 1320, 1160, 1000, 880, 720, 560, 380
  const jounnteColSpans: Array<[number, number, boolean]> = [
    [1700, 1744, false],
    [1540, 1660, false],
    [1380, 1500, false],
    [1220, 1340, true],
    [1060, 1180, false],
    [900, 1020, true],
    [760, 860, false]
  ];
  const jounnteRowSpans: Array<[number, number, boolean]> = [
    [1660, 1740, false],
    [1500, 1620, false],
    [1340, 1460, false],
    [1180, 1300, true],
    [1020, 1140, false],
    [900, 980, true],
    [740, 860, false],
    [580, 700, false],
    [400, 540, false],
    [320, 365, false]
  ];
  for (const [minX, maxX, cAlley] of jounnteColSpans) {
    for (const [minZ, maxZ, rAlley] of jounnteRowSpans) {
      // Keep north-west The Lained silhouette and open Praia bay
      if (minX < 1040 && minZ >= 1340) continue;
      if (minX < 1020 && minZ < 740) continue; // Open Praia coastline & pier!
      if (cAlley && rAlley) {
        const midX = (minX + maxX) / 2;
        const midZ = (minZ + maxZ) / 2;
        blocks.push({ minX, maxX: midX - 8, minZ: midZ + 8, maxZ, biome: 'city', isAlleyQuarter: true });
        blocks.push({ minX: midX + 8, maxX, minZ: midZ + 8, maxZ, biome: 'city', isAlleyQuarter: true });
        blocks.push({ minX, maxX: midX - 8, minZ, maxZ: midZ - 8, biome: 'city', isAlleyQuarter: true });
        blocks.push({ minX: midX + 8, maxX, minZ, maxZ: midZ - 8, biome: 'city', isAlleyQuarter: true });
      } else {
        blocks.push({ minX, maxX, minZ, maxZ, biome: 'city' });
      }
    }
  }

  // 2. THE CHAMED (Forest Crescent - Center, Expanded with rich hills & extra routes)
  // Upper Avenida Principal arm (Z=880 highway, X from -1080 to 440)
  const avXSpans: Array<[number, number]> = [
    [230, 340],
    [60, 180],
    [-120, 15],
    [-335, -170],
    [-575, -385],
    [-815, -625],
    [-980, -860]
  ];
  for (const [minX, maxX] of avXSpans) {
    blocks.push({ minX, maxX, minZ: 910, maxZ: 1020, biome: 'forest' });
    blocks.push({ minX, maxX, minZ: 740, maxZ: 850, biome: 'forest' });
  }
  // Forest crescent spine (X=360, 200, 40, -140; cross streets 520, 320, 120, -80, -280, -480, -680)
  const spineZSpans: Array<[number, number, boolean]> = [
    [545, 695, false],
    [345, 495, true],
    [145, 295, false],
    [-55, 95, true],
    [-255, -105, false],
    [-455, -305, true],
    [-655, -505, false]
  ];
  for (const [minZ, maxZ, isAlley] of spineZSpans) {
    blocks.push({ minX: 230, maxX: 335, minZ, maxZ, biome: 'forest', isAlleyQuarter: isAlley });
    blocks.push({ minX: 65, maxX: 175, minZ, maxZ, biome: 'forest', isAlleyQuarter: isAlley });
    blocks.push({ minX: -115, maxX: 15, minZ, maxZ, biome: 'forest', isAlleyQuarter: isAlley });
  }
  // Lower Bairro Residencial & Industrial foot (Z=-880, -1080, -1280)
  const lowerForestCols: Array<[number, number]> = [
    [65, 175],
    [-115, 15],
    [-300, -165],
    [-515, -345],
    [-700, -560]
  ];
  for (const [minX, maxX] of lowerForestCols) {
    if (minX > -320) {
      blocks.push({ minX, maxX, minZ: -855, maxZ: -740, biome: 'forest' });
      blocks.push({ minX, maxX, minZ: -1055, maxZ: -910, biome: 'forest' });
    }
    blocks.push({ minX, maxX, minZ: -1255, maxZ: -1110, biome: 'forest' });
    blocks.push({ minX, maxX, minZ: -1455, maxZ: -1310, biome: 'forest' });
  }

  // 3. THE LAYMED (Desert - Bottom Right, Expanded)
  // N-S Avenues: X=-1680, -1500, -1320, -1140
  // E-W Streets: Z=-700, -900, -1100, -1280, -1500, -1660
  const laymedCols: Array<[number, number]> = [
    [-1775, -1705],
    [-1655, -1525],
    [-1475, -1345],
    [-1295, -1165],
    [-1115, -1045]
  ];
  const laymedRows: Array<[number, number, boolean]> = [
    [-680, -615, true],
    [-875, -725, true],
    [-1075, -925, true],
    [-1255, -1125, false],
    [-1475, -1305, false],
    [-1635, -1525, false],
    [-1740, -1680, false]
  ];
  for (const [minX, maxX] of laymedCols) {
    for (const [minZ, maxZ, isTown] of laymedRows) {
      blocks.push({ minX, maxX, minZ, maxZ, biome: 'desert', isAlleyQuarter: isTown });
    }
  }

  // Exclude blocks reserved for bespoke enterable landmarks (Conveniências, Prédio Apex, Mansão Luca & Miguel, etc.)
  const reservedLots = ACCESSIBLE_LOCATIONS.filter(
    (loc) =>
      loc.lotMinX !== undefined &&
      loc.lotMaxX !== undefined &&
      loc.lotMinZ !== undefined &&
      loc.lotMaxZ !== undefined
  );
  const isReserved = (b: CityBlockRect) =>
    reservedLots.some(
      (lot) =>
        b.maxX > lot.lotMinX! + 2 &&
        b.minX < lot.lotMaxX! - 2 &&
        b.maxZ > lot.lotMinZ! + 2 &&
        b.minZ < lot.lotMaxZ! - 2
    );

  return blocks.filter((b) => !isReserved(b));
}

const ALL_ATLAS_BLOCKS: CityBlockRect[] = buildAllAtlasBlocks();

export function getMapBlocks(_mapId?: MapId): CityBlockRect[] {
  return ALL_ATLAS_BLOCKS;
}

export function getAtlasZones(): AtlasLandZone[] {
  return ATLAS_DRIVABLE_ZONES;
}

export function getAtlasBorderGates(): BorderGateDef[] {
  return ATLAS_BORDER_GATES;
}

export class DriftEngine {
  private container: HTMLElement;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private renderer: THREE.WebGLRenderer;

  // Player Root & 5 Locomotion 3D Models
  private playerRoot: THREE.Group;
  private carGroup: THREE.Group;
  private motoGroup!: THREE.Group;
  private bikeGroup!: THREE.Group;
  private skateGroup!: THREE.Group;
  private footGroup!: THREE.Group;

  // Car animated parts
  private frontLeftWheel: THREE.Group | null = null;
  private frontRightWheel: THREE.Group | null = null;
  private rearLeftWheel: THREE.Group | null = null;
  private rearRightWheel: THREE.Group | null = null;
  private underglowLight: THREE.PointLight | null = null;
  private underglowMesh: THREE.Mesh | null = null;
  private brakeLights: THREE.MeshStandardMaterial[] = [];
  private nitroFlames: THREE.Mesh[] = [];

  // Moto, Bike, Skate, Foot animated parts
  private motoFrontFork: THREE.Group | null = null;
  private motoWheels: THREE.Group[] = [];
  private bikeFrontFork: THREE.Group | null = null;
  private bikeWheels: THREE.Group[] = [];
  private bikeCrank: THREE.Group | null = null;
  private bikeLeftLeg: THREE.Group | null = null;
  private bikeRightLeg: THREE.Group | null = null;
  private skateWheels: THREE.Mesh[] = [];
  private skatePushLeg: THREE.Group | null = null;
  private footBodyGroup: THREE.Group | null = null;
  private footLeftLeg: THREE.Group | null = null;
  private footRightLeg: THREE.Group | null = null;
  private footLeftArm: THREE.Group | null = null;
  private footRightArm: THREE.Group | null = null;
  private walkPhase = 0;

  private mapId: MapId;
  private activeBlocks: CityBlockRect[];
  private locomotionMode: LocomotionMode;
  private carBaseStats: { maxSpeed: number; accelPower: number; brakePower: number };
  private collisionRadius = 1.65;

  // Police Cruisers
  private policeCars: {
    mesh: THREE.Group;
    x: number;
    z: number;
    heading: number;
    speed: number;
    health: number;
    lightBar: THREE.PointLight;
    beaconMeshRed: THREE.Mesh;
    beaconMeshBlue: THREE.Mesh;
    strobeTimer: number;
    isDestroyed: boolean;
    spinVel: number;
    laneOffset: number;
    aheadTimer: number;
    patrolAxis: 'ns' | 'ew';
    patrolSign: 1 | -1;
  }[] = [];

  // Pedestrian NPCs (sidewalks, street corners & crosswalks)
  private pedestrianNpcs: {
    group: THREE.Group;
    leftLeg: THREE.Group;
    rightLeg: THREE.Group;
    x: number;
    z: number;
    homeX: number;
    homeZ: number;
    dirX: number;
    dirZ: number;
    walkRange: number;
    walkSpeed: number;
    phase: number;
    kind: 'sidewalk_walk' | 'idle_corner' | 'crosswalk';
    scatterVx: number;
    scatterVz: number;
    bumpTimer: number;
  }[] = [];

  // Civilian Traffic NPCs cruising streets
  private trafficNpcs: {
    mesh: THREE.Group;
    x: number;
    z: number;
    heading: number;
    speed: number;
    baseSpeed: number;
    axis: 'ns' | 'ew';
    fixedCoord: number;
    minBound: number;
    maxBound: number;
    dir: 1 | -1;
    yieldTimer: number;
  }[] = [];

  // Breadcrumb trail of player positions so police follow around corners behind the player
  private playerTrail: Array<{ x: number; z: number }> = [];

  private graphicsQuality: 'low' | 'medium' | 'high' | 'ultra' = 'high';
  private keyLight: THREE.DirectionalLight | null = null;

  // Particles
  private smokeParticles: THREE.Points;
  private smokeGeo: THREE.BufferGeometry;
  private smokeCount = 180;
  private smokeIdx = 0;

  private rainParticles: THREE.Points;
  private rainGeo: THREE.BufferGeometry;
  private rainCount = 450;

  // Vehicle Physics State
  private posX = 0;
  private posY = 0;
  private posZ = 0;
  private velX = 0;
  private velZ = 0;
  private velY = 0;
  private suspOffset = 0;
  private suspVel = 0;
  private bodyPitch = 0;
  private bodyRoll = 0;
  private isAirborne = false;
  private airTime = 0;
  private heading = 0;
  private speed = 0;
  private maxSpeed = 250;
  private accelPower = 145;
  private brakePower = 210;
  private steerAngle = 0;
  private driftAngle = 0;
  private isDrifting = false;
  private driftScore = 0;
  private driftCombo = 1.0;
  private driftDuration = 0;
  private nitroAmount = 100;
  private isNitroActive = false;
  private playerHealth = 100;

  // Roofless vehicle lean/tip-over & tumble/vulnerability physics
  private droppedMotoGroup!: THREE.Group;
  private droppedBikeGroup!: THREE.Group;
  private droppedSkateGroup!: THREE.Group;
  private leanInstability = 0;
  private isFallen = false;
  private fallTimer = 0;
  private vulnerableTimer = 0;
  private lastFallDamage = 0;
  private fallVelX = 0;
  private fallVelZ = 0;
  private tumblePhase = 0;
  private droppedVehX = 0;
  private droppedVehY = 0;
  private droppedVehZ = 0;
  private droppedVehHeading = 0;
  private droppedVehVelX = 0;
  private droppedVehVelZ = 0;
  private droppedVehSide = 1;

  // Heat & Pursuit State (Infinite mode: police patrol until triggered, escape resets wave)
  private heatLevel = 2;
  private isPolicePursuing = false;
  private escapeProgress = 0;
  private copsDestroyedCount = 0;
  private escapesCompletedCount = 0;
  private isBusted = false;
  private gameOverReason: 'busted' | 'hp_zero' | null = null;
  private hasEscaped = false;
  private pinnedTimer = 0;
  private isHiddenFromCops = false;
  private crashDamageCooldown = 0;
  private difficultyConfig: DifficultyPresetConfig = getDifficultyPreset('amador');
  private armorLevel = 1;

  // Dynamic Environment / Soundscape
  private currentEnvironment: CityEnvironment = 'intersection';
  private currentZoneName = 'Bairro Comercial';

  // Fictional Smartphone GPS Beacon & Interconnected Border Prompts
  private gpsDestination: { name: string; x: number; z: number } | null = null;
  private gpsBeaconMesh: THREE.Mesh | null = null;
  private activeBorderPrompt: BorderCrossingPrompt | null = null;
  private gateCooldownUntil = 0;

  // Enterable Accessible Locations across all 3 maps
  private locationMarkers: {
    loc: AccessibleLocationDef;
    ringMesh: THREE.Mesh;
    pillarMesh: THREE.Mesh;
    baseY: number;
  }[] = [];
  private nearbyLocation: NearbyLocationInfo | null = null;
  private insideLocationId: string | null = null;
  private locationCooldownUntil = 0;
  private onEnterLocationCallback?: (locationId: string) => void;
  private onBuildingDestroyedCallback?: (locationId: string) => void;
  private onWoodenRampJumpCallback?: (locationId: string) => void;
  private onCopDestroyedCallback?: () => void;
  private onRaceTargetReachedCallback?: () => void;

  // Destructible Buildings & Debris Chunks
  private destructibleBuildings: {
    loc: AccessibleLocationDef;
    frontWallMesh: THREE.Mesh;
    doorCollider: CityBlockRect;
    hits: number;
    isDestroyed: boolean;
  }[] = [];
  private destroyedBuildingIds = new Set<string>();
  private debrisChunks: {
    mesh: THREE.Mesh;
    vx: number;
    vy: number;
    vz: number;
    rx: number;
    ry: number;
    life: number;
  }[] = [];
  private debrisGeo = new THREE.BoxGeometry(1.15, 0.95, 1.15);
  private activeRampLocId: string | null = null;
  private lastRampContactMs = 0;
  private lastRampAwardMs = 0;

  // Remote Online Multiplayer Peers & Race Finish Beacon
  private remotePeerStates: RemotePeerState[] = [];
  private remotePeerVisuals = new Map<
    string,
    {
      group: THREE.Group;
      currX: number;
      currY: number;
      currZ: number;
      currHeading: number;
      targetX: number;
      targetY: number;
      targetZ: number;
      targetHeading: number;
      carColor: string;
    }
  >();
  private raceTarget: { name: string; x: number; z: number } | null = null;
  private raceBeaconMesh: THREE.Mesh | null = null;

  // Camera Settings
  private cameraMode: 'chase' | 'hood' = 'chase';
  private targetCamLook = new THREE.Vector3();

  // Input states
  public inputThrottle = 0;
  public inputBrake = 0;
  public inputSteer = 0;
  public inputHandbrake = false;
  public inputNitro = false;
  private gyroEnabled = false;
  private gyroSensitivity = 1.2;

  // Parked Vehicles in World & Contextual Enter/Exit/Steal
  private parkedVehicles: ParkedVehicleInstance[] = [];
  private carConfig: Vehicle;
  private nearbyVehiclePrompt: NearbyVehiclePrompt | null = null;
  private nearbyTrafficIndex = -1;

  // Replay & Photo Mode Buffer (Up to 5 minutes / 300s at 100ms intervals = 3,000 snapshots)
  private replayHistory: ReplaySnapshot[] = [];
  private replayRecordTimer = 0;
  private readonly MAX_REPLAY_SECONDS = 300;
  private readonly REPLAY_SAMPLE_INTERVAL = 0.1;
  private readonly MAX_REPLAY_SAMPLES = 3000;
  private isPhotoMode = false;
  private isReplayPlaying = false;
  private replayPlaybackSpeed = 1.0;
  private replayPlaybackTimer = 0;
  private replayCurrentIndex = 0;
  private photoCamOrbitAngle = 0;
  private photoCamPitch = 0.28;
  private photoCamDistance = 7.5;
  private photoCamFov = 60;
  private photoFilter: PhotoFilterId = 'none';

  // Lifecycle
  private animFrameId: number | null = null;
  private lastTime = performance.now();
  private isRunning = true;
  private createdTextures: THREE.Texture[] = [];
  private onTelemetryCallback?: (data: GameTelemetry) => void;
  private onEscapeCallback?: () => void;
  private onBustedCallback?: (reason: 'busted' | 'hp_zero') => void;
  private characterConfig: CharacterProfileConfig;

  constructor(
    container: HTMLElement,
    carConfig: Vehicle,
    options: {
      mapId?: MapId;
      locomotionMode?: LocomotionMode;
      initialHeat?: number;
      gyroEnabled?: boolean;
      graphicsQuality?: 'low' | 'medium' | 'high' | 'ultra';
      difficulty?: DifficultyLevel;
      character?: CharacterProfileConfig;
      onTelemetry?: (data: GameTelemetry) => void;
      onEscape?: () => void;
      onBusted?: (reason: 'busted' | 'hp_zero') => void;
      onEnterLocation?: (locationId: string) => void;
      onBuildingDestroyed?: (locationId: string) => void;
      onWoodenRampJump?: (locationId: string) => void;
      onCopDestroyed?: () => void;
      onRaceTargetReached?: () => void;
    } = {}
  ) {
    this.container = container;
    this.carConfig = carConfig;
    this.mapId = options.mapId ?? 'the_jounnte';
    this.locomotionMode = options.locomotionMode ?? 'car';
    this.activeBlocks = [...ALL_ATLAS_BLOCKS];
    this.heatLevel = options.initialHeat ?? 2;
    this.gyroEnabled = options.gyroEnabled ?? false;
    this.difficultyConfig = getDifficultyPreset(options.difficulty);
    this.armorLevel = carConfig.levelArmor ?? 1;
    this.characterConfig = { ...DEFAULT_CHARACTER, ...(options.character ?? {}) };
    this.onTelemetryCallback = options.onTelemetry;
    this.onEscapeCallback = options.onEscape;
    this.onBustedCallback = options.onBusted;
    this.onEnterLocationCallback = options.onEnterLocation;
    this.onBuildingDestroyedCallback = options.onBuildingDestroyed;
    this.onWoodenRampJumpCallback = options.onWoodenRampJump;
    this.onCopDestroyedCallback = options.onCopDestroyed;
    this.onRaceTargetReachedCallback = options.onRaceTargetReached;

    const deviceCap = detectDeviceGraphicsCapability();
    const requestedQuality = options.graphicsQuality ?? 'high';
    this.graphicsQuality =
      requestedQuality === 'ultra' && !deviceCap.ultraSupported ? 'high' : requestedQuality;

    if (this.graphicsQuality === 'low') {
      this.smokeCount = 80;
      this.rainCount = 160;
    } else if (this.graphicsQuality === 'medium') {
      this.smokeCount = 140;
      this.rainCount = 280;
    } else if (this.graphicsQuality === 'ultra') {
      this.smokeCount = 320;
      this.rainCount = 720;
    } else {
      this.smokeCount = 200;
      this.rainCount = 450;
    }

    const spawn = getMapSpawnPoint(this.mapId);
    this.posX = spawn.x;
    this.posZ = spawn.z;
    this.heading = spawn.heading;

    this.carBaseStats = {
      maxSpeed: carConfig.topSpeed + (carConfig.levelEngine - 1) * 15,
      accelPower: 125 + carConfig.acceleration * 0.8 + carConfig.levelEngine * 12,
      brakePower: 190 + carConfig.braking * 0.7
    };
    this.maxSpeed = this.carBaseStats.maxSpeed;
    this.accelPower = this.carBaseStats.accelPower;
    this.brakePower = this.carBaseStats.brakePower;

    const isSoftwareGl = deviceCap.isSoftwareRenderer;

    // Biome-specific bright sky & fog colors
    const skyHex =
      this.mapId === 'the_laymed'
        ? 0x6b88b4 // Warm sunlit desert sky
        : this.mapId === 'the_chamed'
        ? 0x3b6682 // Crisp forest sky
        : 0x22365c; // Bright dusk city sky

    const fogDensity =
      this.graphicsQuality === 'ultra'
        ? 0.00068
        : this.graphicsQuality === 'high'
        ? 0.00085
        : this.graphicsQuality === 'medium'
        ? 0.00105
        : 0.0013;

    const cameraFar =
      this.graphicsQuality === 'ultra'
        ? 3800
        : this.graphicsQuality === 'high'
        ? 2900
        : this.graphicsQuality === 'medium'
        ? 2100
        : 1500;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(skyHex);
    this.scene.fog = new THREE.FogExp2(skyHex, fogDensity);

    const aspect = container.clientWidth / Math.max(container.clientHeight, 1);
    this.camera = new THREE.PerspectiveCamera(65, aspect, 0.1, cameraFar);
    this.camera.position.set(this.posX, 4.2, this.posZ - 9);

    const useAntialias =
      this.graphicsQuality === 'ultra' ||
      (this.graphicsQuality !== 'low' && !isSoftwareGl);

    const maxDpr =
      this.graphicsQuality === 'low'
        ? 1
        : this.graphicsQuality === 'medium'
        ? 1.25
        : this.graphicsQuality === 'high'
        ? 1.75
        : 2.25;

    this.renderer = new THREE.WebGLRenderer({
      antialias: useAntialias,
      alpha: false,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true
    });
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    this.renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, maxDpr));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = this.graphicsQuality === 'ultra' ? 1.78 : 1.7;
    if (this.graphicsQuality === 'ultra') {
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    }
    container.appendChild(this.renderer.domElement);

    // Studio RoomEnvironment reflection map (skipped on Low for performance)
    if (this.graphicsQuality !== 'low') {
      const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
      this.scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
      pmremGenerator.dispose();
    }

    // Set vehicle sound profile (Mini Cooper vs Jaguar E-Type)
    audioEngine.setVehicleAudioProfile(carConfig.category);

    // Bright Lighting Rig with warm natural sunlight + soft sky bounce
    const hemiSky = this.mapId === 'the_laymed' ? 0xffe6bd : 0xd4ecff;
    const hemiGround = this.mapId === 'the_laymed' ? 0xa3784a : this.mapId === 'the_chamed' ? 0x3b5e3f : 0x4b5c7e;
    const hemiLight = new THREE.HemisphereLight(hemiSky, hemiGround, 2.35);
    hemiLight.position.set(0, 180, 0);
    this.scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff4dd, this.graphicsQuality === 'ultra' ? 2.65 : 2.5);
    keyLight.position.set(this.posX + 220, 260, this.posZ + 160);
    if (this.graphicsQuality === 'ultra') {
      keyLight.castShadow = true;
      const shadowRes = this.renderer.capabilities.maxTextureSize >= 4096 ? 3072 : 2048;
      keyLight.shadow.mapSize.width = shadowRes;
      keyLight.shadow.mapSize.height = shadowRes;
      keyLight.shadow.camera.near = 20;
      keyLight.shadow.camera.far = 920;
      const d = 220;
      keyLight.shadow.camera.left = -d;
      keyLight.shadow.camera.right = d;
      keyLight.shadow.camera.top = d;
      keyLight.shadow.camera.bottom = -d;
      keyLight.shadow.bias = -0.0005;
      keyLight.target.position.set(this.posX, 0, this.posZ);
      this.scene.add(keyLight.target);
    }
    this.keyLight = keyLight;
    this.scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0x8ec5ff, 1.25);
    fillLight.position.set(-220, 160, -180);
    this.scene.add(fillLight);

    // Build unified interconnected 3-Territory Atlas World with natural 3D reliefs
    this.buildWorldForMap();

    // Build Player Root + all 5 Locomotion 3D Models
    this.playerRoot = new THREE.Group();
    this.posY = this.getTerrainHeight(this.posX, this.posZ);
    this.playerRoot.position.set(this.posX, this.posY, this.posZ);
    this.carGroup = this.buildSportsCar(carConfig.color, carConfig.neonColor, carConfig.neonEnabled);
    this.carGroup.position.y = 0.04;
    this.motoGroup = this.buildMotorcycle(carConfig.color, carConfig.neonColor);
    this.bikeGroup = this.buildBicycle(carConfig.color);
    this.skateGroup = this.buildSkateboard(carConfig.neonColor);
    this.footGroup = this.buildOnFootCharacter(carConfig.color);

    this.playerRoot.add(this.carGroup, this.motoGroup, this.bikeGroup, this.skateGroup, this.footGroup);
    if (this.graphicsQuality === 'ultra') {
      this.playerRoot.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          obj.castShadow = true;
        }
      });
    }
    this.scene.add(this.playerRoot);
    this.buildDroppedRooflessProps(carConfig.color, carConfig.neonColor);
    this.spawnMansionVehicles();
    this.setLocomotionMode(this.locomotionMode);

    // Seed initial breadcrumb trail behind player
    for (let d = 50; d >= 0; d -= 3) {
      this.playerTrail.push({ x: this.posX, z: this.posZ - d });
    }

    // Tire Smoke Particle System
    const smokePositions = new Float32Array(this.smokeCount * 3);
    this.smokeGeo = new THREE.BufferGeometry();
    this.smokeGeo.setAttribute('position', new THREE.BufferAttribute(smokePositions, 3));
    const smokeMat = new THREE.PointsMaterial({
      color: this.mapId === 'the_laymed' ? 0xfde68a : 0xe2e8f0,
      size: 2.3,
      transparent: true,
      opacity: 0.45,
      blending: THREE.NormalBlending,
      depthWrite: false
    });
    this.smokeParticles = new THREE.Points(this.smokeGeo, smokeMat);
    this.smokeParticles.frustumCulled = false;
    this.scene.add(this.smokeParticles);

    // 3D Rain Particle System
    const rainPositions = new Float32Array(this.rainCount * 3);
    for (let i = 0; i < this.rainCount; i++) {
      rainPositions[i * 3] = (Math.random() - 0.5) * 90;
      rainPositions[i * 3 + 1] = Math.random() * 28;
      rainPositions[i * 3 + 2] = (Math.random() - 0.5) * 90;
    }
    this.rainGeo = new THREE.BufferGeometry();
    this.rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
    const rainMat = new THREE.PointsMaterial({
      color: 0xbae6fd,
      size: 0.42,
      transparent: true,
      opacity: 0.0,
      depthWrite: false
    });
    this.rainParticles = new THREE.Points(this.rainGeo, rainMat);
    this.rainParticles.frustumCulled = false;
    this.scene.add(this.rainParticles);

    // Spawn Police Patrol Squad (passive until player exceeds 200 km/h) + Street/Sidewalk NPCs
    this.spawnPoliceSquad();
    this.spawnWorldNpcs();

    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    if (window.DeviceOrientationEvent) {
      window.addEventListener('deviceorientation', this.handleDeviceOrientation);
    }

    audioEngine.init();
    this.updateZoneAndSoundscape();
    this.animate(performance.now());
  }

  private createGroundTexture(baseColor: string, gritBase: number): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = baseColor;
    ctx.fillRect(0, 0, 512, 512);

    for (let i = 0; i < 3200; i++) {
      const shade = gritBase + Math.floor(Math.random() * 26);
      ctx.fillStyle =
        this.mapId === 'the_laymed'
          ? `rgb(${shade + 55}, ${shade + 35}, ${shade})`
          : `rgb(${shade}, ${shade + 6}, ${shade + 16})`;
      ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(32, 32);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
    this.createdTextures.push(tex);
    return tex;
  }

  private createBuildingTexture(accentHex: string, wallColor = '#233046'): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 512;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = wallColor;
    ctx.fillRect(0, 0, 256, 512);

    const cols = 8;
    const rows = 20;
    const padX = 8;
    const padY = 8;
    const w = (256 - padX * (cols + 1)) / cols;
    const h = (512 - padY * (rows + 1)) / rows;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const rand = Math.random();
        if (rand > 0.32) {
          ctx.fillStyle = rand > 0.85 ? accentHex : rand > 0.58 ? '#fde68a' : '#bae6fd';
        } else {
          ctx.fillStyle = '#0f172a';
        }
        ctx.fillRect(padX + c * (w + padX), padY + r * (h + padY), w, h);
      }
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
    this.createdTextures.push(tex);
    return tex;
  }

  private createBorderSignTexture(mapTitle: string, tollCost: number): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 768;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;

    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 768, 256);

    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 10;
    ctx.strokeRect(10, 10, 748, 236);

    ctx.fillStyle = '#22d3ee';
    ctx.font = 'bold 28px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('DIVISA DE TERRITÓRIO • GRAND PROVED IT', 384, 58);

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 54px sans-serif';
    ctx.fillText(`BEM-VINDO A ${mapTitle}`, 384, 138);

    ctx.fillStyle = '#10b981';
    ctx.fillRect(234, 168, 300, 52);
    ctx.fillStyle = '#052e16';
    ctx.font = '900 30px sans-serif';
    ctx.fillText(`PEDÁGIO: $${tollCost.toLocaleString()}`, 384, 204);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    this.createdTextures.push(tex);
    return tex;
  }

  private createLocationSignTexture(title: string, subtitle: string, accentHex: string): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 160;
    const ctx = canvas.getContext('2d')!;

    ctx.fillStyle = '#09090b';
    ctx.fillRect(0, 0, 512, 160);

    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 8;
    ctx.strokeRect(6, 6, 500, 148);

    ctx.fillStyle = accentHex;
    ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(subtitle.toUpperCase().slice(0, 34), 256, 46);

    ctx.fillStyle = '#fafafa';
    ctx.font = '900 44px sans-serif';
    ctx.fillText(title.toUpperCase(), 256, 108);

    ctx.fillStyle = '#a1a1aa';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText('ENTRE PELA PORTA ILUMINADA [E]', 256, 138);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    this.createdTextures.push(tex);
    return tex;
  }

  private getTerrainHeight(x: number, z: number): number {
    const smoothstep = (e0: number, e1: number, v: number) => {
      const t = Math.max(0, Math.min(1, (v - e0) / (e1 - e0)));
      return t * t * (3 - 2 * t);
    };

    // 1. Interconnecting Bridges smooth parabolic arches (Expanded Atlas)
    if (x >= 360 && x <= 760 && z >= 860 && z <= 900) {
      const t = Math.max(0, Math.min(1, (x - 360) / 400));
      return Math.sin(t * Math.PI) * 5.2;
    }
    if (x >= -1120 && x <= -680 && z >= -1300 && z <= -1260) {
      const t = Math.max(0, Math.min(1, (x + 1120) / 440));
      return Math.sin(t * Math.PI) * 5.2;
    }
    if (x >= 1180 && x <= 1220 && z >= -1505 && z <= 340) {
      const t = Math.max(0, Math.min(1, (z + 1505) / 1845));
      return Math.sin(t * Math.PI) * 5.8;
    }
    if (z >= -1520 && z <= -1480 && x >= -1120 && x <= 1182) {
      const t = Math.max(0, Math.min(1, (x + 1120) / 2302));
      return Math.sin(t * Math.PI) * 5.4;
    }

    // 2. Praia Wooden Pier deck height
    if (x >= 840 && x <= 960 && z >= 270 && z <= 520) {
      return 0.6;
    }

    // 3. The Jounnte: Rolling Urban Hills + 3 Towering Mountains with Roads & Buildings on Top
    if (x >= 680 && x <= 1785 && z >= 295 && z <= 1785) {
      // Praia shoreline & dunes
      if (x < 1035 && z < 755) {
        const sandBlend = Math.min(1, Math.max(0, (755 - z) / 220));
        return sandBlend * (0.4 + 0.45 * Math.sin(x * 0.025) * Math.cos(z * 0.022));
      }

      // Smooth fade at bridge connections (Ponte da Fronteira & Ponte Costeira Sul)
      const westBridgeFade = x < 830 && Math.abs(z - 880) < 95 ? smoothstep(735, 830, x) : 1;
      const southBridgeFade = z < 430 && Math.abs(x - 1200) < 95 ? smoothstep(335, 430, z) : 1;
      const beachFade = x < 1075 && z < 810 ? smoothstep(755, 810, z) : 1;
      const coastMask = Math.min(westBridgeFade, southBridgeFade, beachFade);

      // Base rolling urban hills across all of The Jounnte (1.5m - 7.5m relief)
      const urbanRoll =
        (2.8 * (Math.sin(x * 0.0085 + 0.5) * Math.cos(z * 0.0078 - 0.2) * 0.5 + 0.5) +
          2.1 * (Math.sin((x + z) * 0.011) * 0.5 + 0.5) +
          1.1 * (Math.cos(x * 0.019 - z * 0.015) * 0.5 + 0.5)) *
        coastMask;

      // Mountain 1: Monte Alta Vista (North-East 44m Summit Plateau with skyscrapers & roads)
      const altaCliff =
        smoothstep(1275, 1345, x) *
        (1 - smoothstep(1755, 1815, x)) *
        smoothstep(1265, 1325, z) *
        (1 - smoothstep(1755, 1815, z));
      const rampAltaNS =
        (1 - smoothstep(16, 36, Math.abs(x - 1520))) *
        smoothstep(1040, 1340, z) *
        (1 - smoothstep(1755, 1815, z));
      const rampAltaEW =
        (1 - smoothstep(16, 36, Math.abs(z - 1480))) *
        smoothstep(1140, 1365, x) *
        (1 - smoothstep(1755, 1815, x));
      // Ski-jump bevel lips on south cliff road edges (x=1360 & x=1680 at z~1322)
      const altaLip1 =
        (1 - smoothstep(14, 24, Math.abs(x - 1360))) *
        Math.exp(-Math.pow((z - 1324) / 14, 2)) *
        2.5;
      const altaLip2 =
        (1 - smoothstep(14, 24, Math.abs(x - 1680))) *
        Math.exp(-Math.pow((z - 1324) / 14, 2)) *
        2.5;
      const altaHeight = 42 * Math.max(altaCliff, rampAltaNS, rampAltaEW) + altaLip1 + altaLip2;

      // Mountain 2: Pico The Lained (West 34m Overlook Mountain above Praia & Downtown)
      const lainedCliff =
        smoothstep(715, 765, x) *
        (1 - smoothstep(1045, 1110, x)) *
        smoothstep(945, 1005, z) *
        (1 - smoothstep(1335, 1395, z));
      const rampLainedEW =
        (1 - smoothstep(16, 34, Math.abs(z - 1160))) *
        (1 - smoothstep(1035, 1220, x)) *
        smoothstep(715, 765, x);
      const rampLainedNS =
        (1 - smoothstep(16, 34, Math.abs(x - 880))) *
        smoothstep(840, 1020, z) *
        (1 - smoothstep(1335, 1395, z));
      const lainedLip =
        (1 - smoothstep(14, 24, Math.abs(x - 1040))) *
        Math.exp(-Math.pow((z - 1004) / 14, 2)) *
        2.2;
      const lainedHeight = 32 * Math.max(lainedCliff, rampLainedEW, rampLainedNS) + lainedLip;

      // Mountain 3: Morro das Docas (South-East 26m Industrial Ridge)
      const docasCliff =
        smoothstep(1325, 1385, x) *
        (1 - smoothstep(1745, 1805, x)) *
        smoothstep(435, 495, z) *
        (1 - smoothstep(795, 855, z));
      const rampDocasEW =
        (1 - smoothstep(16, 34, Math.abs(z - 720))) *
        smoothstep(1180, 1395, x) *
        (1 - smoothstep(1745, 1805, x));
      const rampDocasNSNorth =
        (1 - smoothstep(16, 34, Math.abs(x - 1520))) *
        (1 - smoothstep(785, 955, z)) *
        smoothstep(435, 495, z);
      const rampDocasNSSouth =
        (1 - smoothstep(16, 34, Math.abs(x - 1520))) *
        smoothstep(355, 505, z) *
        (1 - smoothstep(795, 855, z));
      const docasLip =
        (1 - smoothstep(14, 24, Math.abs(z - 560))) *
        Math.exp(-Math.pow((x - 1384) / 14, 2)) *
        2.1;
      const docasHeight =
        25 * Math.max(docasCliff, rampDocasEW, rampDocasNSNorth, rampDocasNSSouth) + docasLip;

      // Steep Perimeter Mountain Foothill Containment (keeps bridges & Praia ocean coast clear)
      const nearNorthBridgeGap = Math.abs(z - 880) < 62;
      const nearSouthBridgeGap = Math.abs(x - 1200) < 62;
      const eastWall = smoothstep(1746, 1776, x) * 26;
      const northWall = smoothstep(1746, 1776, z) * 26;
      const lainedNorthWall = x < 1035 ? smoothstep(1378, 1408, z) * 24 : 0;
      const lainedWestWall = z > 945 && !nearNorthBridgeGap ? (1 - smoothstep(676, 704, x)) * 24 : 0;
      const southIndustrialWall = x > 1255 && !nearSouthBridgeGap ? (1 - smoothstep(296, 326, z)) * 22 : 0;
      const perimeterSlope = Math.max(eastWall, northWall, lainedNorthWall, lainedWestWall, southIndustrialWall);

      return urbanRoll + Math.max(altaHeight, lainedHeight, docasHeight) + perimeterSlope;
    }

    // 4. The Chamed (Forest Highlands) rolling natural hills + steep perimeter walls
    if (x >= -1090 && x <= 450 && z >= -1490 && z <= 1170) {
      let baseHill = 0;
      if (z <= 640 && z >= -680) {
        const taper = Math.sin(((z + 680) / 1320) * Math.PI);
        const hill = 1.65 * (Math.sin(z * 0.0055) + 1.0) + 0.85 * Math.cos(x * 0.011) * Math.sin(z * 0.009);
        baseHill = Math.max(0, hill * taper);
      }

      const nearEastBridge = Math.abs(z - 880) < 62 && x > 380;
      const nearDesertBridge = Math.abs(z + 1280) < 62 && x < -680;
      const northWall = smoothstep(1122, 1168, z) * 24;
      const westArmWall = z > 660 ? (1 - smoothstep(-1085, -1042, x)) * 24 : 0;
      const eastSpineWall = !nearEastBridge && z < 960 && z > -760 ? smoothstep(406, 446, x) * 25 : 0;
      const westSpineWall = z > -660 && z < 650 ? (1 - smoothstep(-246, -206, x)) * 24 : 0;
      const southIndWall = !nearDesertBridge ? (1 - smoothstep(-1486, -1452, z)) * 22 : 0;
      const perimeterSlope = Math.max(northWall, westArmWall, eastSpineWall, westSpineWall, southIndWall);

      return baseHill + perimeterSlope;
    }

    // 5. The Laymed (Desert Sand Dunes & Valleys) + steep canyon perimeter walls
    if (x >= -1810 && x <= -1010 && z >= -1770 && z <= -590) {
      let baseDune = 0;
      if (z <= -1080 && Math.abs(z + 1280) >= 55 && Math.abs(z + 1500) >= 55) {
        const dune =
          1.45 * (1 - Math.abs(Math.sin(x * 0.007 + z * 0.006))) +
          0.7 * (Math.sin(x * 0.013) + 1);
        baseDune = Math.max(0, dune);
      }

      const nearLaymedBridge = Math.abs(z + 1280) < 62 || Math.abs(z + 1500) < 62;
      const westCanyon = (1 - smoothstep(-1806, -1756, x)) * 26;
      const northCanyon = smoothstep(-634, -594, z) * 25;
      const southCanyon = (1 - smoothstep(-1768, -1726, z)) * 25;
      const eastCanyon = !nearLaymedBridge ? smoothstep(-1054, -1014, x) * 24 : 0;
      const perimeterSlope = Math.max(westCanyon, northCanyon, southCanyon, eastCanyon);

      return baseDune + perimeterSlope;
    }

    return 0;
  }

  private getSurfaceType(x: number, z: number): GroundSurfaceType {
    const onPraiaPier = x >= 840 && x <= 960 && z >= 270 && z <= 530;
    const onNorthBridge = x >= 360 && x <= 760 && z >= 860 && z <= 900;
    const onDesertBridge = x >= -1120 && x <= -680 && z >= -1300 && z <= -1260;
    if (onPraiaPier || onNorthBridge || onDesertBridge) {
      return 'wood';
    }
    return 'concrete';
  }

  private getPhysicsSurface(x: number, z: number): 'concrete' | 'wood' | 'sand' | 'wet' {
    if (this.getSurfaceType(x, z) === 'wood') return 'wood';
    // Praia beach sand or The Laymed desert sand valleys
    if ((x >= 720 && x <= 1040 && z >= 295 && z <= 755) || (x <= -1010 && z <= -1080)) {
      return 'sand';
    }
    // Rainy Industrial Docks in The Jounnte or The Chamed
    if ((x >= 1040 && x <= 1760 && z >= 300 && z <= 700) || (x >= -760 && x <= 280 && z >= -1480 && z <= -1080)) {
      return 'wet';
    }
    return 'concrete';
  }

  private createNaturalBoulder(
    x: number,
    y: number,
    z: number,
    radius: number,
    colorHex: number,
    seed: number
  ): THREE.Mesh {
    const geo = new THREE.IcosahedronGeometry(radius, 1);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      const vz = pos.getZ(i);
      const n = 0.78 + 0.42 * Math.abs(Math.sin(vx * 1.9 + seed) * Math.cos(vz * 2.1 + seed * 0.7));
      pos.setXYZ(i, vx * n * 1.25, vy * n * 0.78, vz * n * 1.15);
    }
    geo.computeVertexNormals();
    const mat = new THREE.MeshStandardMaterial({
      color: colorHex,
      roughness: 0.92,
      metalness: 0.04,
      flatShading: true
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y + radius * 0.3, z);
    mesh.rotation.y = (seed * 1.37) % (Math.PI * 2);
    return mesh;
  }

  private addDisplacedTerrainSlab(
    minX: number,
    maxX: number,
    minZ: number,
    maxZ: number,
    biome: 'city' | 'forest' | 'desert' | 'bridge',
    baseMat: THREE.Material,
    isPraia = false
  ) {
    const w = maxX - minX;
    const d = maxZ - minZ;
    const cx = (minX + maxX) / 2;
    const cz = (minZ + maxZ) / 2;
    const segDivisor =
      biome === 'city'
        ? this.graphicsQuality === 'ultra'
          ? 10
          : this.graphicsQuality === 'high'
          ? 12
          : 16
        : this.graphicsQuality === 'ultra'
        ? 18
        : this.graphicsQuality === 'high'
        ? 25
        : 34;
    const maxSeg = biome === 'city' ? (this.graphicsQuality === 'ultra' ? 136 : 112) : this.graphicsQuality === 'ultra' ? 72 : 56;
    const segX = Math.max(8, Math.min(maxSeg, Math.round(w / segDivisor)));
    const segZ = Math.max(8, Math.min(maxSeg, Math.round(d / segDivisor)));

    const geo = new THREE.PlaneGeometry(w, d, segX, segZ);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);

    const cLow = new THREE.Color(
      isPraia
        ? 0xd6b172
        : biome === 'desert'
        ? 0xb8864b
        : biome === 'forest'
        ? 0x2f5336
        : biome === 'bridge'
        ? 0x475569
        : 0x384358
    );
    const cHigh = new THREE.Color(
      isPraia
        ? 0xf0d290
        : biome === 'desert'
        ? 0xe2b97b
        : biome === 'forest'
        ? 0x4b7d4c
        : biome === 'bridge'
        ? 0x64748b
        : 0x52647d
    );
    const cCliff = new THREE.Color(0x6c7584);
    const tmpColor = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const lx = pos.getX(i);
      const lz = pos.getZ(i);
      const wx = cx + lx;
      const wz = cz + lz;

      // Edge distance for natural coastal bank beveling into ocean
      const edgeDist = Math.min(w / 2 - Math.abs(lx), d / 2 - Math.abs(lz));
      let h = this.getTerrainHeight(wx, wz);

      // Add organic micro-relief away from central road corridors
      if (biome !== 'bridge' && biome !== 'city') {
        const micro =
          0.22 * Math.sin(wx * 0.05) * Math.cos(wz * 0.05) +
          0.1 * Math.sin(wx * 0.12 - wz * 0.1);
        h += micro;
      }

      // Coastal shoreline gentle slope into the water (only if not climbing a perimeter mountain)
      if (biome !== 'bridge' && edgeDist < 14 && h < 4) {
        const bank = (14 - edgeDist) / 14;
        h -= bank * bank * 0.85;
      }

      pos.setY(i, h - 0.04);

      const heightNorm = biome === 'city' ? Math.max(0, Math.min(1, h / 36)) : Math.max(0, Math.min(1, (h + 0.4) / 4.2));
      tmpColor.copy(cLow).lerp(cHigh, heightNorm);
      if (biome === 'city' && !isPraia) {
        const slope = Math.max(
          Math.abs(this.getTerrainHeight(wx + 8, wz) - h),
          Math.abs(this.getTerrainHeight(wx, wz + 8) - h)
        );
        if (slope > 2.2) {
          tmpColor.lerp(cCliff, Math.min(0.85, (slope - 2.2) / 5.5));
        }
      }
      colors[i * 3] = tmpColor.r;
      colors[i * 3 + 1] = tmpColor.g;
      colors[i * 3 + 2] = tmpColor.b;
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    const mesh = new THREE.Mesh(geo, baseMat);
    mesh.position.set(cx, 0, cz);
    if (this.graphicsQuality === 'ultra') {
      mesh.receiveShadow = true;
    }
    this.scene.add(mesh);
  }

  private addScenicReliefRidge(
    cx: number,
    cz: number,
    w: number,
    d: number,
    peakHeight: number,
    biome: 'forest' | 'desert' | 'coastal' | 'city',
    steep = false
  ) {
    const segCount = steep
      ? this.graphicsQuality === 'ultra'
        ? 38
        : this.graphicsQuality === 'high'
        ? 30
        : 22
      : this.graphicsQuality === 'ultra'
      ? 28
      : 20;
    const geo = new THREE.PlaneGeometry(w, d, segCount, segCount);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);

    const lowCol = new THREE.Color(
      biome === 'desert' ? 0xb47b44 : biome === 'coastal' || biome === 'city' ? 0x3b4759 : 0x2d4c32
    );
    const midCol = new THREE.Color(
      biome === 'desert' ? 0xc98849 : biome === 'coastal' || biome === 'city' ? 0x57657a : 0x3f6545
    );
    const peakCol = new THREE.Color(
      biome === 'desert' ? 0xf3cf96 : biome === 'coastal' || biome === 'city' ? 0xcbd5e1 : 0x9ca3af
    );
    const col = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const lx = pos.getX(i);
      const lz = pos.getZ(i);
      const nx = lx / (w / 2);
      const nz = lz / (d / 2);
      const rawFalloff = Math.max(0, 1 - nx * nx) * Math.max(0, 1 - nz * nz);
      const falloff = steep ? Math.pow(rawFalloff, 0.48) : rawFalloff;
      const wx = cx + lx;
      const wz = cz + lz;
      const harmonic =
        biome === 'desert'
          ? 0.65 * (1 - Math.abs(Math.sin(wx * 0.018 + wz * 0.014))) + 0.35 * (Math.cos(wx * 0.038) * 0.5 + 0.5)
          : 0.55 * (Math.sin(wx * 0.016) * Math.cos(wz * 0.016) * 0.5 + 0.5) +
            0.30 * (Math.sin(wx * 0.042 + wz * 0.031) * 0.5 + 0.5) +
            0.15 * (1 - Math.abs(Math.sin(wx * 0.07 - wz * 0.06)));

      const h = -0.8 + falloff * peakHeight * (steep ? 0.52 + 0.68 * harmonic : 0.45 + 0.75 * harmonic);
      pos.setY(i, h);

      const hNorm = Math.max(0, Math.min(1, h / peakHeight));
      if (hNorm < 0.48) {
        col.copy(lowCol).lerp(midCol, hNorm / 0.48);
      } else {
        col.copy(midCol).lerp(peakCol, (hNorm - 0.48) / 0.52);
      }
      colors[i * 3] = col.r;
      colors[i * 3 + 1] = col.g;
      colors[i * 3 + 2] = col.b;
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    const mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.92,
      metalness: 0.04,
      flatShading: steep
    });
    const ridge = new THREE.Mesh(geo, mat);
    ridge.position.set(cx, 0, cz);
    if (this.graphicsQuality === 'ultra') {
      ridge.castShadow = true;
      ridge.receiveShadow = true;
    }
    this.scene.add(ridge);
  }

  private buildWorldForMap() {
    // 1. Vast surrounding Ocean / Basin around the expanded 3 Atlas landmasses
    const oceanGeo = new THREE.PlaneGeometry(6600, 6600);
    const oceanMat = new THREE.MeshStandardMaterial({
      color: 0x0e587f,
      roughness: 0.22,
      metalness: 0.52
    });
    const oceanMesh = new THREE.Mesh(oceanGeo, oceanMat);
    oceanMesh.rotation.x = -Math.PI / 2;
    oceanMesh.position.y = -0.45;
    this.scene.add(oceanMesh);

    const cityGroundTex = this.createGroundTexture('#3c475d', 48);
    const forestGroundTex = this.createGroundTexture('#375a3c', 42);
    const desertGroundTex = this.createGroundTexture('#c8985e', 105);

    const cityMat = new THREE.MeshStandardMaterial({
      map: cityGroundTex,
      vertexColors: true,
      roughness: 0.82,
      metalness: 0.08
    });
    const forestMat = new THREE.MeshStandardMaterial({
      map: forestGroundTex,
      vertexColors: true,
      roughness: 0.92,
      metalness: 0.03
    });
    const desertMat = new THREE.MeshStandardMaterial({
      map: desertGroundTex,
      vertexColors: true,
      roughness: 0.94,
      metalness: 0.02
    });
    const bridgeDeckMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.72,
      metalness: 0.18
    });
    const roadStripMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.68, metalness: 0.1 });

    // 2. Render subdivided displaced Atlas landmasses & arched interconnecting bridges
    for (const z of ATLAS_DRIVABLE_ZONES) {
      const mat =
        z.biome === 'city'
          ? cityMat
          : z.biome === 'forest'
          ? forestMat
          : z.biome === 'desert'
          ? desertMat
          : bridgeDeckMat;

      this.addDisplacedTerrainSlab(
        z.minX,
        z.maxX,
        z.minZ,
        z.maxZ,
        z.biome,
        mat,
        z.label === 'Praia'
      );

      // Bridge arched guardrails & support piers into the water
      if (z.biome === 'bridge') {
        const w = z.maxX - z.minX;
        const d = z.maxZ - z.minZ;
        const railMat = new THREE.MeshStandardMaterial({
          color: 0x64748b,
          roughness: 0.6,
          metalness: 0.35
        });
        const postCount = Math.max(8, Math.round(Math.max(w, d) / 48));
        for (let p = 0; p <= postCount; p++) {
          const t = p / postCount;
          const px = w > d ? z.minX + w * t : (z.minX + z.maxX) / 2;
          const pz = w > d ? (z.minZ + z.maxZ) / 2 : z.minZ + d * t;
          const py = this.getTerrainHeight(px, pz);
          if (py > 0.3) {
            const pier = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.35, py + 2.2, 8), railMat);
            pier.position.set(px, (py - 2.2) / 2, pz);
            this.scene.add(pier);
          }
          const offX = w > d ? 0 : w / 2 - 0.8;
          const offZ = w > d ? d / 2 - 0.8 : 0;
          const postA = new THREE.Mesh(new THREE.BoxGeometry(0.6, 1.25, 0.6), railMat);
          postA.position.set(px - offX, py + 0.58, pz - offZ);
          const postB = new THREE.Mesh(new THREE.BoxGeometry(0.6, 1.25, 0.6), railMat);
          postB.position.set(px + offX, py + 0.58, pz + offZ);
          this.scene.add(postA, postB);
        }
      }
    }

    // 2B. Steep Natural Perimeter Mountain Barriers Surrounding All 3 Maps (preserving bridge passes & Praia bay)
    // --- THE JOUNNTE (Granite & Coastal Mountains) ---
    this.addScenicReliefRidge(1885, 1040, 290, 1680, 108, 'city', true);      // East mountain wall
    this.addScenicReliefRidge(1430, 1885, 960, 280, 102, 'city', true);      // North mountain wall
    this.addScenicReliefRidge(860, 1525, 480, 260, 88, 'city', true);        // North wall of The Lained
    this.addScenicReliefRidge(560, 1210, 260, 520, 84, 'city', true);        // West wall above Ponte da Fronteira
    this.addScenicReliefRidge(590, 610, 240, 390, 68, 'coastal', true);      // West headland below Ponte da Fronteira
    this.addScenicReliefRidge(1560, 195, 620, 240, 78, 'coastal', true);     // South-East wall east of Ponte Costeira Sul

    // --- THE CHAMED (Steep Alpine Pine Mountains framing the Forest Crescent) ---
    this.addScenicReliefRidge(-320, 1295, 1740, 300, 104, 'forest', true);   // North alpine wall
    this.addScenicReliefRidge(-1205, 920, 280, 640, 92, 'forest', true);     // West upper arm cap
    this.addScenicReliefRidge(550, 1100, 250, 290, 76, 'forest', true);      // North-East corner above Ponte da Fronteira
    this.addScenicReliefRidge(575, -10, 300, 1580, 96, 'forest', true);      // East wall south of Ponte da Fronteira
    this.addScenicReliefRidge(-415, 170, 380, 1040, 88, 'forest', true);     // Inner crescent west cliffs
    this.addScenicReliefRidge(-525, -490, 420, 600, 82, 'forest', true);     // Mid-crescent west cliffs
    this.addScenicReliefRidge(430, -1130, 260, 720, 84, 'forest', true);     // South-East industrial wall
    this.addScenicReliefRidge(-240, -1660, 1180, 240, 88, 'forest', true);   // South wall below Ponte Costeira Leste pass
    this.addScenicReliefRidge(-880, -950, 260, 480, 76, 'forest', true);     // West industrial ridge north of Ponte do Deserto

    // --- THE LAYMED (Towering Red-Rock Canyon & Desert Sand Mountains) ---
    this.addScenicReliefRidge(-1945, -1180, 330, 1440, 112, 'desert', true); // West canyon range
    this.addScenicReliefRidge(-1400, -475, 1040, 270, 96, 'desert', true);   // North canyon wall
    this.addScenicReliefRidge(-1420, -1905, 1080, 290, 104, 'desert', true); // South canyon wall
    this.addScenicReliefRidge(-895, -860, 250, 560, 86, 'desert', true);     // East wall north of Ponte do Deserto
    this.addScenicReliefRidge(-900, -1710, 230, 240, 76, 'desert', true);    // East bottom wall south of Ponte Costeira Leste

    // 2C. Terrain-conforming Asphalt Roads across all 3 expanded territories
    const addRoad = (cx: number, cz: number, w: number, d: number, yOff = 0.03) => {
      const segX = Math.max(2, Math.round(w / 12));
      const segZ = Math.max(2, Math.round(d / 12));
      const geo = new THREE.PlaneGeometry(w, d, segX, segZ);
      geo.rotateX(-Math.PI / 2);
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const wx = cx + pos.getX(i);
        const wz = cz + pos.getZ(i);
        pos.setY(i, this.getTerrainHeight(wx, wz) + yOff);
      }
      geo.computeVertexNormals();
      const road = new THREE.Mesh(geo, roadStripMat);
      road.position.set(cx, 0, cz);
      if (this.graphicsQuality === 'ultra') {
        road.receiveShadow = true;
      }
      this.scene.add(road);
    };

    // The Jounnte roads (terrain-conforming avenues, mountain ramps & summit streets)
    addRoad(1680, 1035, 28, 1390, 0.035);
    addRoad(1520, 1035, 32, 1390, 0.035);
    addRoad(1360, 1035, 28, 1390, 0.035);
    addRoad(1200, 1035, 32, 1390, 0.035);
    addRoad(1040, 1235, 28, 990, 0.035);
    addRoad(880, 1060, 28, 640, 0.035);
    addRoad(1392.5, 1640, 705, 28, 0.04);
    addRoad(1392.5, 1480, 705, 32, 0.04);
    addRoad(1237.5, 1320, 1015, 28, 0.04);
    addRoad(1237.5, 1160, 1015, 32, 0.04);
    addRoad(1237.5, 1000, 1015, 28, 0.04);
    addRoad(1237.5, 880, 1015, 32, 0.04);
    addRoad(1392.5, 720, 705, 30, 0.04);
    addRoad(1392.5, 560, 705, 28, 0.04);
    addRoad(1392.5, 380, 705, 28, 0.04);

    // Cliff jump lip warning chevrons at mountain edge launch points
    const jumpSignMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
    const jumpFrameMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.5, metalness: 0.4 });
    const addJumpLipMarker = (jx: number, jz: number, rotY: number) => {
      const jy = this.getTerrainHeight(jx, jz);
      const grp = new THREE.Group();
      const pad = new THREE.Mesh(new THREE.BoxGeometry(16, 0.14, 4.2), jumpSignMat);
      pad.position.set(0, 0.09, 0);
      const pL = new THREE.Mesh(new THREE.BoxGeometry(0.65, 2.8, 0.65), jumpFrameMat);
      pL.position.set(-8.6, 1.4, 0);
      const pR = new THREE.Mesh(new THREE.BoxGeometry(0.65, 2.8, 0.65), jumpFrameMat);
      pR.position.set(8.6, 1.4, 0);
      const topBar = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.1, 1.1), jumpSignMat);
      topBar.position.set(-8.6, 2.9, 0);
      const topBarR = topBar.clone();
      topBarR.position.set(8.6, 2.9, 0);
      grp.add(pad, pL, pR, topBar, topBarR);
      grp.position.set(jx, jy, jz);
      grp.rotation.y = rotY;
      this.scene.add(grp);
    };
    addJumpLipMarker(1360, 1322, 0);
    addJumpLipMarker(1680, 1322, 0);
    addJumpLipMarker(1040, 1004, 0);
    addJumpLipMarker(1382, 560, Math.PI / 2);

    // The Chamed roads (expanded grid)
    addRoad(360, 0, 28, 1840);
    addRoad(200, -160, 32, 2480);
    addRoad(40, -160, 30, 2480);
    addRoad(-140, -160, 28, 2480);
    addRoad(-320, -1280, 28, 420);
    addRoad(-540, -1280, 28, 420);
    addRoad(-320, 880, 1480, 34, 0.035); // Avenida Principal + Ponte da Fronteira
    addRoad(-360, 900, 28, 380);
    addRoad(-600, 900, 28, 380);
    addRoad(-840, 900, 28, 380);
    addRoad(-1000, 900, 26, 380);
    addRoad(110, 720, 620, 28, 0.035);
    addRoad(110, 520, 620, 28, 0.035);
    addRoad(110, 320, 620, 28, 0.035);
    addRoad(110, 120, 620, 28, 0.035);
    addRoad(110, -80, 620, 28, 0.035);
    addRoad(110, -280, 620, 28, 0.035);
    addRoad(110, -480, 620, 28, 0.035);
    addRoad(110, -680, 620, 28, 0.035);
    addRoad(40, -880, 620, 30, 0.035);
    addRoad(40, -1080, 640, 30, 0.035);
    addRoad(-240, -1280, 980, 34, 0.035); // Industrial -> Ponte do Deserto

    // Ponte da Fronteira & Ponte Costeira asphalt ribbons
    addRoad(560, 880, 400, 32, 0.04);
    addRoad(-900, -1280, 440, 32, 0.04);
    addRoad(1200, -580, 32, 1840, 0.04);
    addRoad(40, -1500, 2320, 32, 0.04);

    // The Laymed roads (expanded grid)
    addRoad(-1680, -1180, 28, 1100);
    addRoad(-1500, -1180, 28, 1100);
    addRoad(-1320, -1180, 32, 1100);
    addRoad(-1140, -1180, 30, 1100);
    addRoad(-1410, -700, 700, 28, 0.035);
    addRoad(-1410, -900, 700, 28, 0.035);
    addRoad(-1410, -1100, 700, 28, 0.035);
    addRoad(-1410, -1280, 700, 34, 0.035);
    addRoad(-1410, -1500, 700, 34, 0.035);
    addRoad(-1410, -1660, 700, 28, 0.035);

    // 4. Road Dashed Markings (terrain-height & slope aligned)
    const dashMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });
    const whiteLineMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0 });
    const alleyLineMat = new THREE.MeshBasicMaterial({ color: 0xd4a843 });

    const drawDashedNS = (x: number, zMin: number, zMax: number, mat = dashMat) => {
      for (let z = zMin; z <= zMax; z += 22) {
        const h0 = this.getTerrainHeight(x, z);
        const h1 = this.getTerrainHeight(x, z + 3);
        const hB = this.getTerrainHeight(x, z - 3);
        const pitch = Math.atan2(h1 - hB, 6);
        const d = new THREE.Mesh(new THREE.PlaneGeometry(0.48, 10), mat);
        d.rotation.order = 'YXZ';
        d.rotation.x = -Math.PI / 2 - pitch;
        d.position.set(x, h0 + 0.08, z);
        this.scene.add(d);
      }
    };
    const drawDashedEW = (z: number, xMin: number, xMax: number, mat = dashMat) => {
      for (let x = xMin; x <= xMax; x += 22) {
        const h0 = this.getTerrainHeight(x, z);
        const h1 = this.getTerrainHeight(x + 3, z);
        const hB = this.getTerrainHeight(x - 3, z);
        const pitch = Math.atan2(h1 - hB, 6);
        const d = new THREE.Mesh(new THREE.PlaneGeometry(10, 0.48), mat);
        d.rotation.order = 'YXZ';
        d.rotation.x = -Math.PI / 2;
        d.rotation.z = pitch;
        d.position.set(x, h0 + 0.08, z);
        this.scene.add(d);
      }
    };

    // The Jounnte street lines
    for (const ax of [1680, 1520, 1360, 1200, 1040, 880]) {
      drawDashedNS(ax, ax === 1200 ? -1490 : ax < 1040 ? 750 : 340, ax < 1040 ? 1360 : 1720);
    }
    for (const sz of [1640, 1480, 1320, 1160, 1000, 880, 720, 560, 380]) {
      drawDashedEW(sz, sz === 880 ? -1040 : sz >= 1320 ? 1050 : sz >= 880 ? 740 : 1050, 1730);
    }
    drawDashedNS(1280, 1180, 1300, alleyLineMat);
    drawDashedEW(1240, 1220, 1340, alleyLineMat);
    drawDashedNS(960, 900, 980, alleyLineMat);
    drawDashedEW(940, 900, 1020, alleyLineMat);

    // The Chamed & Bridges street lines
    drawDashedNS(360, -900, 1120);
    drawDashedNS(200, -1440, 1120);
    drawDashedNS(40, -1440, 1120);
    drawDashedNS(-140, -1440, 1120);
    for (const cz of [520, 320, 120, -80, -280, -480, -680, -880, -1080]) {
      drawDashedEW(cz, -210, 410);
    }
    drawDashedEW(-1280, -1760, 240);

    // The Laymed & Coastal Bridge street lines
    drawDashedNS(-1680, -1720, -640);
    drawDashedNS(-1500, -1720, -640);
    drawDashedNS(-1320, -1720, -640);
    drawDashedNS(-1140, -1720, -640);
    drawDashedEW(-700, -1740, -1060);
    drawDashedEW(-900, -1740, -1060);
    drawDashedEW(-1100, -1740, -1060);
    drawDashedEW(-1500, -1740, 1200);
    drawDashedEW(-1660, -1740, -1060);

    // 5. Praia (Expanded Beach Sand Dunes, Wooden Boardwalk Pier & Shoreline Boulders)
    const sandMat = new THREE.MeshStandardMaterial({ color: 0xe6c17a, roughness: 0.94, metalness: 0.0 });
    const sandGeo = new THREE.PlaneGeometry(350, 490, 24, 28);
    sandGeo.rotateX(-Math.PI / 2);
    const sPos = sandGeo.attributes.position;
    for (let i = 0; i < sPos.count; i++) {
      const wx = 895 + sPos.getX(i);
      const wz = 550 + sPos.getZ(i);
      sPos.setY(i, this.getTerrainHeight(wx, wz) + 0.02);
    }
    sandGeo.computeVertexNormals();
    const sandBeach = new THREE.Mesh(sandGeo, sandMat);
    sandBeach.position.set(895, 0, 550);
    this.scene.add(sandBeach);

    // Wooden Boardwalk Pier at Praia (triggers real wood footsteps on foot!)
    const woodDeckMat = new THREE.MeshStandardMaterial({ color: 0x8b5a2b, roughness: 0.88, metalness: 0.05 });
    const woodPostMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.92 });
    const pierDeck = new THREE.Mesh(new THREE.BoxGeometry(116, 0.4, 248), woodDeckMat);
    pierDeck.position.set(900, 0.4, 395);
    this.scene.add(pierDeck);
    for (let pz = 285; pz <= 505; pz += 26) {
      const pL = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.65, 2.4, 7), woodPostMat);
      pL.position.set(845, -0.35, pz);
      const pR = pL.clone();
      pR.position.set(955, -0.35, pz);
      this.scene.add(pL, pR);
    }

    // Palm Trees along expanded Praia
    const palmTrunkMat = new THREE.MeshStandardMaterial({ color: 0x7c5836, roughness: 0.9 });
    const palmLeafMat = new THREE.MeshStandardMaterial({ color: 0x2e8b57, roughness: 0.72, side: THREE.DoubleSide });
    const palmCoords: Array<[number, number]> = [
      [775, 710],
      [815, 620],
      [995, 660],
      [1015, 520],
      [785, 440],
      [990, 350],
      [770, 560],
      [1010, 740]
    ];
    palmCoords.forEach(([px, pz], idx) => {
      const py = this.getTerrainHeight(px, pz);
      const palm = new THREE.Group();
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.6, 9.5, 7), palmTrunkMat);
      trunk.position.y = 4.6;
      trunk.rotation.z = (idx % 2 === 0 ? 1 : -1) * 0.12;
      palm.add(trunk);
      for (let f = 0; f < 5; f++) {
        const frond = new THREE.Mesh(new THREE.ConeGeometry(1.2, 4.6, 5), palmLeafMat);
        frond.position.set(Math.cos((f * Math.PI * 2) / 5) * 1.7, 9.2, Math.sin((f * Math.PI * 2) / 5) * 1.7);
        frond.rotation.z = Math.cos((f * Math.PI * 2) / 5) * -1.1;
        frond.rotation.x = Math.sin((f * Math.PI * 2) / 5) * 1.1;
        palm.add(frond);
      }
      palm.position.set(px, py, pz);
      this.scene.add(palm);
    });

    // Coastal Boulders along Praia & Cliff Shorelines
    const shoreRocks: Array<[number, number, number]> = [
      [730, 330, 6.2],
      [755, 395, 4.6],
      [1035, 325, 5.4],
      [1065, 360, 4.0],
      [695, 815, 5.0],
      [390, 690, 6.2],
      [-1040, -640, 7.2],
      [-1030, -1720, 6.8]
    ];
    shoreRocks.forEach(([rx, rz, rr], idx) => {
      const ry = this.getTerrainHeight(rx, rz);
      this.scene.add(this.createNaturalBoulder(rx, ry - 0.5, rz, rr, 0x64748b, idx + 1));
    });

    const wetGeo = new THREE.PlaneGeometry(240, 260, 16, 16);
    wetGeo.rotateX(-Math.PI / 2);
    const wPos = wetGeo.attributes.position;
    for (let i = 0; i < wPos.count; i++) {
      const wx = 1220 + wPos.getX(i);
      const wz = 480 + wPos.getZ(i);
      wPos.setY(i, this.getTerrainHeight(wx, wz) + 0.045);
    }
    wetGeo.computeVertexNormals();
    const wetPatch = new THREE.Mesh(
      wetGeo,
      new THREE.MeshStandardMaterial({
        color: 0x1e3a5f,
        roughness: 0.08,
        metalness: 0.75,
        transparent: true,
        opacity: 0.42
      })
    );
    wetPatch.position.set(1220, 0, 480);
    this.scene.add(wetPatch);

    // Crosswalks in The Jounnte (conformed to terrain elevation)
    for (const cx of [880, 1200, 1520]) {
      for (const cz of [560, 880, 1160, 1480]) {
        if (cx === 880 && cz < 720) continue;
        for (let stripe = -8; stripe <= 8; stripe += 2.5) {
          const sx = cx + stripe;
          const sz = cz + 12.5;
          const cw = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 3.5), whiteLineMat);
          cw.rotation.x = -Math.PI / 2;
          cw.position.set(sx, this.getTerrainHeight(sx, sz) + 0.075, sz);
          this.scene.add(cw);
        }
      }
    }

    // 6. Build All Territory Blocks (City Towers, Natural Forest Groves & Hills, Desert Mesas & Adobe Towns)
    const buildingTextures = [
      this.createBuildingTexture('#38bdf8'),
      this.createBuildingTexture('#fbbf24'),
      this.createBuildingTexture('#f472b6'),
      this.createBuildingTexture('#a78bfa')
    ];
    const adobeTex = this.createBuildingTexture('#fde68a', '#9c734b');

    const citySidewalkMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.82 });
    const forestSidewalkMat = new THREE.MeshStandardMaterial({ color: 0x456b49, roughness: 0.94 });
    const desertSidewalkMat = new THREE.MeshStandardMaterial({ color: 0xc99c66, roughness: 0.94 });

    const cityCurbMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.7 });
    const forestCurbMat = new THREE.MeshStandardMaterial({ color: 0x5c4632, roughness: 0.92 });
    const desertCurbMat = new THREE.MeshStandardMaterial({ color: 0xa67442, roughness: 0.94 });

    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.94 });
    const foliageMat = new THREE.MeshStandardMaterial({ color: 0x2f7d44, roughness: 0.85 });
    const pineMat = new THREE.MeshStandardMaterial({ color: 0x1e5c33, roughness: 0.88 });
    const mesaDarkMat = new THREE.MeshStandardMaterial({ color: 0x9a481a, roughness: 0.92, flatShading: true });
    const mesaLightMat = new THREE.MeshStandardMaterial({ color: 0xc97b3c, roughness: 0.92, flatShading: true });

    this.activeBlocks.forEach((block, idx) => {
      const w = block.maxX - block.minX;
      const d = block.maxZ - block.minZ;
      const cx = (block.minX + block.maxX) / 2;
      const cz = (block.minZ + block.maxZ) / 2;
      const hCorners = [
        this.getTerrainHeight(block.minX, block.minZ),
        this.getTerrainHeight(block.maxX, block.minZ),
        this.getTerrainHeight(block.minX, block.maxZ),
        this.getTerrainHeight(block.maxX, block.maxZ),
        this.getTerrainHeight(cx, cz)
      ];
      const minH = Math.min(...hCorners);
      const maxH = Math.max(...hCorners);
      const baseH = hCorners[4];

      const sMat = block.biome === 'desert' ? desertSidewalkMat : block.biome === 'forest' ? forestSidewalkMat : citySidewalkMat;
      const cMat = block.biome === 'desert' ? desertCurbMat : block.biome === 'forest' ? forestCurbMat : cityCurbMat;

      if (block.biome === 'city' || (block.biome === 'forest' && cz < -720) || (block.biome === 'desert' && block.isAlleyQuarter)) {
        // Terraced foundation anchored into mountain/hill slopes so no sidewalk or tower ever floats
        const foundationBottom = minH - 3.0;
        const foundationTop = maxH + 0.42;
        const plinthH = Math.max(0.42, foundationTop - foundationBottom);
        const baseMesh = new THREE.Mesh(new THREE.BoxGeometry(w, plinthH, d), sMat);
        baseMesh.position.set(cx, foundationBottom + plinthH / 2, cz);
        this.scene.add(baseMesh);

        const trimMesh = new THREE.Mesh(new THREE.BoxGeometry(w + 0.14, 0.12, d + 0.14), cMat);
        trimMesh.position.set(cx, foundationTop - 0.03, cz);
        this.scene.add(trimMesh);
      }

      if (block.biome === 'forest') {
        const isUrbanSection = cz < -720;
        if (isUrbanSection) {
          const bH = 18 + ((idx * 11) % 24);
          const tower = new THREE.Mesh(
            new THREE.BoxGeometry(Math.max(12, w - 10), bH, Math.max(12, d - 10)),
            new THREE.MeshStandardMaterial({ map: buildingTextures[idx % buildingTextures.length], roughness: 0.55 })
          );
          tower.position.set(cx, maxH + bH / 2 + 0.42, cz);
          if (this.graphicsQuality === 'ultra') {
            tower.castShadow = true;
            tower.receiveShadow = true;
          }
          this.scene.add(tower);
          block.topY = maxH + 0.42 + bH;
        } else {
          // Natural grassy hillock mound inside each forest grove block + organic varied trees & boulders
          this.addScenicReliefRidge(cx, cz, w * 0.95, d * 0.95, 5.5 + (idx % 4) * 2.2, 'forest');
          for (let t = 0; t < 7; t++) {
            const tx = cx + (((idx * 17 + t * 31) % 60) - 30) * (w / 84);
            const tz = cz + (((idx * 23 + t * 19) % 60) - 30) * (d / 84);
            const ty = this.getTerrainHeight(tx, tz) + 1.2;
            const scale = 0.85 + ((idx + t) % 4) * 0.22;
            const treeGroup = new THREE.Group();
            const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.48 * scale, 0.82 * scale, 5.2 * scale, 7), trunkMat);
            trunk.position.y = 2.6 * scale;
            const cone1 = new THREE.Mesh(new THREE.ConeGeometry(4.0 * scale, 8.8 * scale, 8), t % 2 === 0 ? foliageMat : pineMat);
            cone1.position.y = 7.4 * scale;
            const cone2 = new THREE.Mesh(new THREE.ConeGeometry(2.8 * scale, 6.8 * scale, 8), pineMat);
            cone2.position.y = 11.4 * scale;
            treeGroup.add(trunk, cone1, cone2);
            if (this.graphicsQuality === 'ultra') {
              trunk.castShadow = true;
              cone1.castShadow = true;
              cone2.castShadow = true;
            }
            treeGroup.position.set(tx, ty, tz);
            treeGroup.rotation.z = (((idx + t) % 5) - 2) * 0.03;
            this.scene.add(treeGroup);
          }
          // Add natural mossy boulder inside forest block
          this.scene.add(this.createNaturalBoulder(cx + w * 0.18, baseH + 1.0, cz - d * 0.16, 3.2, 0x64748b, idx));
          block.topY = maxH + 35;
        }
      } else if (block.biome === 'desert') {
        if (block.isAlleyQuarter) {
          const bH = 10 + ((idx * 7) % 12);
          const house = new THREE.Mesh(
            new THREE.BoxGeometry(Math.max(12, w - 8), bH, Math.max(12, d - 8)),
            new THREE.MeshStandardMaterial({ map: adobeTex, roughness: 0.85 })
          );
          house.position.set(cx, maxH + bH / 2 + 0.42, cz);
          if (this.graphicsQuality === 'ultra') {
            house.castShadow = true;
            house.receiveShadow = true;
          }
          this.scene.add(house);
          block.topY = maxH + 0.42 + bH;
        } else {
          // Layered natural sand dune + stratified canyon mesa outcrop
          this.addScenicReliefRidge(cx, cz, w * 0.96, d * 0.96, 6.5 + (idx % 3) * 2.5, 'desert');
          const rBase = Math.min(w, d) * 0.34;
          const tier1 = new THREE.Mesh(new THREE.CylinderGeometry(rBase * 0.82, rBase, 10, 8), mesaDarkMat);
          tier1.position.set(cx, baseH + 5, cz);
          const tier2 = new THREE.Mesh(new THREE.CylinderGeometry(rBase * 0.56, rBase * 0.78, 9, 7), mesaLightMat);
          tier2.position.set(cx + 2, baseH + 13.5, cz - 1.5);
          const tier3 = new THREE.Mesh(new THREE.CylinderGeometry(rBase * 0.32, rBase * 0.52, 6, 7), mesaDarkMat);
          tier3.position.set(cx - 1.5, baseH + 20.5, cz + 1);
          if (this.graphicsQuality === 'ultra') {
            tier1.castShadow = true;
            tier2.castShadow = true;
            tier3.castShadow = true;
          }
          this.scene.add(tier1, tier2, tier3);
          this.scene.add(this.createNaturalBoulder(cx - rBase * 0.9, baseH + 1.2, cz + rBase * 0.6, 3.6, 0xa86434, idx + 9));
          block.topY = baseH + 24;
        }
      } else {
        const bMargin = block.isAlleyQuarter ? 3 : 6;
        const bW = Math.max(14, w - bMargin * 2);
        const bD = Math.max(14, d - bMargin * 2);
        const isOnMountain = maxH > 18;
        const bH = isOnMountain
          ? block.isAlleyQuarter
            ? 20 + ((idx * 13) % 20)
            : 26 + ((idx * 17) % 34)
          : block.isAlleyQuarter
          ? 28 + ((idx * 17) % 32)
          : 45 + ((idx * 23) % 60);

        const tower = new THREE.Mesh(
          new THREE.BoxGeometry(bW, bH, bD),
          new THREE.MeshStandardMaterial({ map: buildingTextures[idx % buildingTextures.length], roughness: 0.45, metalness: 0.2 })
        );
        tower.position.set(cx, maxH + bH / 2 + 0.42, cz);
        if (this.graphicsQuality === 'ultra') {
          tower.castShadow = true;
          tower.receiveShadow = true;
        }
        this.scene.add(tower);
        block.topY = maxH + 0.42 + bH;

        const neonColors = [0x38bdf8, 0xfbbf24, 0xf43f5e, 0xa855f7, 0x34d399];
        const sign = new THREE.Mesh(
          new THREE.BoxGeometry(bW * 0.65, 2.6, 0.4),
          new THREE.MeshBasicMaterial({ color: neonColors[idx % neonColors.length] })
        );
        sign.position.set(cx, maxH + 9.5, cz + bD / 2 + 0.3);
        this.scene.add(sign);
      }
    });

    // 7. Build 3D Border Welcome Arches ("BEM-VINDO A ...") placed cleanly on road elevation
    const pillarMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6, roughness: 0.4 });
    const stripeMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee });

    for (const gate of ATLAS_BORDER_GATES) {
      const arch = new THREE.Group();
      const gy = this.getTerrainHeight(gate.x, gate.z);
      arch.position.set(gate.x, gy, gate.z);
      arch.rotation.y = gate.signRotY;

      const pL = new THREE.Mesh(new THREE.BoxGeometry(1.4, 11, 1.4), pillarMat);
      pL.position.set(-13.5, 5.5, 0);
      const pR = new THREE.Mesh(new THREE.BoxGeometry(1.4, 11, 1.4), pillarMat);
      pR.position.set(13.5, 5.5, 0);

      const signTex = this.createBorderSignTexture(gate.signTitle, gate.tollCost);
      const signMat = new THREE.MeshBasicMaterial({ map: signTex });
      const signBoard = new THREE.Mesh(new THREE.BoxGeometry(27, 6.2, 0.8), [
        pillarMat,
        pillarMat,
        pillarMat,
        pillarMat,
        signMat,
        signMat
      ]);
      signBoard.position.set(0, 9.2, 0);

      const roadBar = new THREE.Mesh(new THREE.PlaneGeometry(28, 1.6), stripeMat);
      roadBar.rotation.x = -Math.PI / 2;
      roadBar.position.set(0, 0.06, 0);

      arch.add(pL, pR, signBoard, roadBar);
      this.scene.add(arch);
    }

    // 8. Build Enterable Accessible Locations across all 3 maps
    this.buildAccessibleLocations(buildingTextures, adobeTex);
  }

  private buildAccessibleLocations(buildingTextures: THREE.CanvasTexture[], adobeTex: THREE.CanvasTexture) {
    const concretePlazaMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.85 });
    const forestPlazaMat = new THREE.MeshStandardMaterial({ color: 0x3f4e41, roughness: 0.92 });
    const desertPlazaMat = new THREE.MeshStandardMaterial({ color: 0xb98c58, roughness: 0.92 });
    const darkTrimMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.45, metalness: 0.55 });
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x7dd3fc,
      emissive: 0x0c4a6e,
      emissiveIntensity: 0.55,
      metalness: 0.8,
      roughness: 0.14
    });

    for (const loc of ACCESSIBLE_LOCATIONS) {
      const biome: 'city' | 'forest' | 'desert' =
        loc.mapId === 'the_chamed' ? 'forest' : loc.mapId === 'the_laymed' ? 'desert' : 'city';

      // Terraced lot plinth so lot & entry pad never float on hillsides/Monte Alta Vista
      if (
        loc.lotMinX !== undefined &&
        loc.lotMaxX !== undefined &&
        loc.lotMinZ !== undefined &&
        loc.lotMaxZ !== undefined
      ) {
        const lw = loc.lotMaxX - loc.lotMinX;
        const ld = loc.lotMaxZ - loc.lotMinZ;
        const lcx = (loc.lotMinX + loc.lotMaxX) / 2;
        const lcz = (loc.lotMinZ + loc.lotMaxZ) / 2;
        const cornerH = [
          this.getTerrainHeight(loc.lotMinX, loc.lotMinZ),
          this.getTerrainHeight(loc.lotMaxX, loc.lotMinZ),
          this.getTerrainHeight(loc.lotMinX, loc.lotMaxZ),
          this.getTerrainHeight(loc.lotMaxX, loc.lotMaxZ),
          this.getTerrainHeight(loc.buildingX, loc.buildingZ),
          this.getTerrainHeight(loc.entryX, loc.entryZ)
        ];
        const minH = Math.min(...cornerH);
        const topH = Math.max(...cornerH) + 0.15;
        const plinthH = Math.max(0.5, topH - (minH - 3.0));
        const pMat = biome === 'desert' ? desertPlazaMat : biome === 'forest' ? forestPlazaMat : concretePlazaMat;
        const plaza = new THREE.Mesh(new THREE.BoxGeometry(lw, plinthH, ld), pMat);
        plaza.position.set(lcx, minH - 3.0 + plinthH / 2, lcz);
        if (this.graphicsQuality === 'ultra') {
          plaza.receiveShadow = true;
        }
        this.scene.add(plaza);
      }

      const groundY = Math.max(
        this.getTerrainHeight(loc.buildingX, loc.buildingZ),
        this.getTerrainHeight(loc.entryX, loc.entryZ)
      );
      const entryY = this.getTerrainHeight(loc.entryX, loc.entryZ);
      const accentColor = new THREE.Color(loc.accentHex);
      const neonMat = new THREE.MeshBasicMaterial({ color: accentColor });

      const group = new THREE.Group();
      group.position.set(loc.buildingX, groundY, loc.buildingZ);
      group.rotation.y = loc.facingRotY;

      const W = loc.buildingW;
      const D = loc.buildingD;
      const frontZ = -D / 2; // In local coords when facingRotY=0, entry is toward -Z; when PI, +Z!
      const signTex = this.createLocationSignTexture(loc.shortSign, loc.district, loc.accentHex);
      const signFaceMat = new THREE.MeshBasicMaterial({ map: signTex });
      let colliderTopY = groundY + 14;

      if (loc.type === 'convenience_store') {
        const wallMat = new THREE.MeshStandardMaterial({
          color: biome === 'desert' ? 0xd6b07c : 0xe4e4e7,
          roughness: 0.72
        });
        const body = new THREE.Mesh(new THREE.BoxGeometry(W, 8.5, D), wallMat);
        body.position.y = 4.25;
        const roofTrim = new THREE.Mesh(new THREE.BoxGeometry(W + 1.8, 1.3, D + 1.8), darkTrimMat);
        roofTrim.position.y = 8.9;
        const neonBand = new THREE.Mesh(new THREE.BoxGeometry(W + 2.0, 0.45, D + 2.0), neonMat);
        neonBand.position.y = 8.15;

        // Illuminated glass storefront & double doorway
        const glassFront = new THREE.Mesh(new THREE.BoxGeometry(W * 0.72, 4.6, 0.5), glassMat);
        glassFront.position.set(0, 2.8, frontZ - 0.15);
        const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(8.4, 5.2, 1.0), darkTrimMat);
        doorFrame.position.set(0, 2.6, frontZ - 0.35);

        // Fuel / Express service canopy in front toward entry pad
        const canopy = new THREE.Mesh(new THREE.BoxGeometry(W * 0.7, 0.7, 12), darkTrimMat);
        canopy.position.set(0, 6.2, frontZ - 9);
        const canopyStrip = new THREE.Mesh(new THREE.BoxGeometry(W * 0.7 + 0.3, 0.35, 12.2), neonMat);
        canopyStrip.position.set(0, 6.0, frontZ - 9);
        const pL = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 6.2, 8), wallMat);
        pL.position.set(-W * 0.28, 3.1, frontZ - 12);
        const pR = pL.clone();
        pR.position.x = W * 0.28;

        const signBoard = new THREE.Mesh(new THREE.BoxGeometry(24, 6.2, 0.8), [
          darkTrimMat,
          darkTrimMat,
          darkTrimMat,
          darkTrimMat,
          signFaceMat,
          signFaceMat
        ]);
        signBoard.position.set(0, 12.4, frontZ + 1.5);

        group.add(body, roofTrim, neonBand, glassFront, doorFrame, canopy, canopyStrip, pL, pR, signBoard);
        colliderTopY = groundY + 10;
      } else if (loc.type === 'building') {
        const towerTex = buildingTextures[loc.mapId === 'the_laymed' ? 1 : 0];
        const towerMat = new THREE.MeshStandardMaterial({ map: towerTex, roughness: 0.35, metalness: 0.35 });
        const podium = new THREE.Mesh(new THREE.BoxGeometry(W, 12, D), darkTrimMat);
        podium.position.y = 6;
        const shaft = new THREE.Mesh(new THREE.BoxGeometry(W * 0.82, 42, D * 0.78), towerMat);
        shaft.position.y = 33;
        const crown = new THREE.Mesh(new THREE.BoxGeometry(W * 0.56, 12, D * 0.54), glassMat);
        crown.position.y = 59;
        const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 1.1, 14, 8), neonMat);
        spire.position.y = 71;
        const portico = new THREE.Mesh(new THREE.BoxGeometry(18, 5.8, 8), glassMat);
        portico.position.set(0, 2.9, frontZ - 3.5);
        const canopy = new THREE.Mesh(new THREE.BoxGeometry(22, 0.8, 10), darkTrimMat);
        canopy.position.set(0, 6.1, frontZ - 4.2);
        const signBoard = new THREE.Mesh(new THREE.BoxGeometry(28, 7.0, 0.9), [
          darkTrimMat,
          darkTrimMat,
          darkTrimMat,
          darkTrimMat,
          signFaceMat,
          signFaceMat
        ]);
        signBoard.position.set(0, 14.5, frontZ + 0.5);

        group.add(podium, shaft, crown, spire, portico, canopy, signBoard);
        colliderTopY = groundY + 66;
      } else if (loc.type === 'mansion') {
        // MANSÃO DOS FUGITIVOS (LUCA & MIGUEL) - Luxury multi-wing modern villa
        const marbleMat = new THREE.MeshStandardMaterial({ color: 0xf4f4f5, roughness: 0.32, metalness: 0.1 });
        const slateMat = new THREE.MeshStandardMaterial({ color: 0x27272a, roughness: 0.5, metalness: 0.3 });
        const goldMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.25, metalness: 0.85 });
        const poolMat = new THREE.MeshStandardMaterial({
          color: 0x06b6d4,
          emissive: 0x0891b2,
          emissiveIntensity: 0.65,
          roughness: 0.12,
          metalness: 0.4
        });

        const baseTerrace = new THREE.Mesh(new THREE.BoxGeometry(W, 1.4, D), slateMat);
        baseTerrace.position.y = 0.7;
        const mainHall = new THREE.Mesh(new THREE.BoxGeometry(W * 0.62, 10.5, D * 0.58), marbleMat);
        mainHall.position.set(0, 6.5, 4);
        const upperWing = new THREE.Mesh(new THREE.BoxGeometry(W * 0.78, 6.8, D * 0.44), marbleMat);
        upperWing.position.set(0, 14.8, 6);
        const roofDeck = new THREE.Mesh(new THREE.BoxGeometry(W * 0.84, 0.9, D * 0.5), slateMat);
        roofDeck.position.set(0, 18.6, 6);

        // Grand Entry Portico with 4 Marble Columns & Golden Trim
        const porticoRoof = new THREE.Mesh(new THREE.BoxGeometry(22, 1.1, 10), slateMat);
        porticoRoof.position.set(0, 8.8, frontZ + 6);
        const goldRim = new THREE.Mesh(new THREE.BoxGeometry(22.4, 0.35, 10.4), goldMat);
        goldRim.position.set(0, 9.5, frontZ + 6);
        for (const cx of [-8.5, -3.5, 3.5, 8.5]) {
          const col = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.75, 8.0, 10), marbleMat);
          col.position.set(cx, 4.6, frontZ + 2.5);
          group.add(col);
        }

        // Glass Balcony & Side Garage Wing
        const glassWall = new THREE.Mesh(new THREE.BoxGeometry(W * 0.54, 5.2, 0.6), glassMat);
        glassWall.position.set(0, 14.6, 6 - D * 0.22 - 0.3);
        const garageWing = new THREE.Mesh(new THREE.BoxGeometry(16, 6.8, 22), marbleMat);
        garageWing.position.set(-W * 0.34, 4.2, -3);
        const garageDoor = new THREE.Mesh(new THREE.BoxGeometry(12, 5.2, 0.8), slateMat);
        garageDoor.position.set(-W * 0.34, 3.6, -14.1);

        // Illuminated Infinity Pool on East Wing
        const poolDeck = new THREE.Mesh(new THREE.BoxGeometry(16, 1.8, 22), marbleMat);
        poolDeck.position.set(W * 0.36, 1.2, 0);
        const poolWater = new THREE.Mesh(new THREE.BoxGeometry(13.2, 0.25, 19.2), poolMat);
        poolWater.position.set(W * 0.36, 2.1, 0);

        // Front Estate Gate Pillars + Illuminated Crest Sign
        const gateL = new THREE.Mesh(new THREE.BoxGeometry(2.6, 7.5, 2.6), slateMat);
        gateL.position.set(-14, 3.75, frontZ - 2);
        const gateR = gateL.clone();
        gateR.position.x = 14;
        const signBoard = new THREE.Mesh(new THREE.BoxGeometry(30, 7.2, 0.9), [
          goldMat,
          goldMat,
          goldMat,
          goldMat,
          signFaceMat,
          signFaceMat
        ]);
        signBoard.position.set(0, 13.8, frontZ + 4);

        group.add(
          baseTerrace,
          mainHall,
          upperWing,
          roofDeck,
          porticoRoof,
          goldRim,
          glassWall,
          garageWing,
          garageDoor,
          poolDeck,
          poolWater,
          gateL,
          gateR,
          signBoard
        );
        colliderTopY = groundY + 19;
      } else if (loc.type === 'cabin') {
        const logMat = new THREE.MeshStandardMaterial({ color: 0x7c4a26, roughness: 0.9 });
        const roofMat = new THREE.MeshStandardMaterial({ color: 0x2f3e34, roughness: 0.85 });
        const stoneMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.95 });
        const porch = new THREE.Mesh(new THREE.BoxGeometry(W, 1.1, D), logMat);
        porch.position.y = 0.55;
        const body = new THREE.Mesh(new THREE.BoxGeometry(W * 0.84, 7.5, D * 0.78), logMat);
        body.position.y = 4.6;
        const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(W, D) * 0.68, 9.5, 4), roofMat);
        roof.rotation.y = Math.PI / 4;
        roof.position.y = 12.8;
        const chimney = new THREE.Mesh(new THREE.BoxGeometry(3.2, 13, 3.2), stoneMat);
        chimney.position.set(W * 0.25, 9.5, -D * 0.15);
        const doorGlow = new THREE.Mesh(new THREE.BoxGeometry(6.5, 4.8, 0.8), new THREE.MeshBasicMaterial({ color: 0xfde68a }));
        doorGlow.position.set(0, 3.3, frontZ + 4);
        const signBoard = new THREE.Mesh(new THREE.BoxGeometry(22, 5.6, 0.8), [
          darkTrimMat,
          darkTrimMat,
          darkTrimMat,
          darkTrimMat,
          signFaceMat,
          signFaceMat
        ]);
        signBoard.position.set(0, 10.2, frontZ + 1.5);
        group.add(porch, body, roof, chimney, doorGlow, signBoard);
        colliderTopY = groundY + 17;
      } else if (loc.type === 'warehouse' || loc.type === 'workshop') {
        const steelMat = new THREE.MeshStandardMaterial({
          color: loc.type === 'workshop' ? 0x334155 : 0x52525b,
          roughness: 0.55,
          metalness: 0.65
        });
        const body = new THREE.Mesh(new THREE.BoxGeometry(W, 11, D), steelMat);
        body.position.y = 5.5;
        const roof = new THREE.Mesh(new THREE.CylinderGeometry(W * 0.52, W * 0.52, D, 12, 1, false, 0, Math.PI), darkTrimMat);
        roof.rotation.x = Math.PI / 2;
        roof.rotation.z = Math.PI / 2;
        roof.scale.set(0.35, 1, 1);
        roof.position.y = 11;
        const bayDoor = new THREE.Mesh(new THREE.BoxGeometry(16, 6.4, 0.8), neonMat);
        bayDoor.position.set(0, 3.4, frontZ - 0.2);
        const signBoard = new THREE.Mesh(new THREE.BoxGeometry(24, 6.0, 0.8), [
          darkTrimMat,
          darkTrimMat,
          darkTrimMat,
          darkTrimMat,
          signFaceMat,
          signFaceMat
        ]);
        signBoard.position.set(0, 13.8, frontZ + 1.0);
        group.add(body, roof, bayDoor, signBoard);
        colliderTopY = groundY + 15;
      } else if (loc.type === 'parking_garage') {
        // Open-air Parking Lot with Kiosk & Giant Wooden Launch Ramp
        const lotMarkMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
        const kioskMat = new THREE.MeshStandardMaterial({ color: 0x27272a, roughness: 0.55, metalness: 0.45 });
        const woodDeckMat = new THREE.MeshStandardMaterial({ color: 0x926030, roughness: 0.88, metalness: 0.05 });
        const woodBeamMat = new THREE.MeshStandardMaterial({ color: 0x5c3616, roughness: 0.92, metalness: 0.05 });

        // Attendant kiosk positioned right by entryX/entryZ in world space
        const kiosk = new THREE.Mesh(new THREE.BoxGeometry(8, 4.5, 8), kioskMat);
        kiosk.position.set(loc.entryX, entryY + 2.25, loc.entryZ - 8 * (loc.facingRotY ? -1 : 1));
        const kioskRoof = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.6, 9.6), neonMat);
        kioskRoof.position.set(kiosk.position.x, entryY + 4.7, kiosk.position.z);
        const signBoard = new THREE.Mesh(new THREE.BoxGeometry(24, 6.0, 0.8), [
          darkTrimMat,
          darkTrimMat,
          darkTrimMat,
          darkTrimMat,
          signFaceMat,
          signFaceMat
        ]);
        signBoard.position.set(kiosk.position.x, entryY + 9.2, kiosk.position.z);
        this.scene.add(kiosk, kioskRoof, signBoard);

        // Painted yellow parking bay lines on west/east wings
        for (let bi = -3; bi <= 3; bi++) {
          const line = new THREE.Mesh(new THREE.BoxGeometry(10, 0.08, 0.45), lotMarkMat);
          line.position.set(loc.buildingX - 38, groundY + 0.22, loc.buildingZ + bi * 11);
          const lineR = line.clone();
          lineR.position.x = loc.buildingX + 38;
          this.scene.add(line, lineR);
        }

        // Giant Wooden Launch Ramp in exact world coordinates matching rampSpec
        if (loc.rampSpec) {
          const r = loc.rampSpec;
          const rampW = r.maxX - r.minX;
          const rampLen = Math.abs(r.endZ - r.startZ);
          const rampCenterX = (r.minX + r.maxX) * 0.5;
          const rampCenterZ = (r.startZ + r.endZ) * 0.5;
          const rampStartY = this.getTerrainHeight(rampCenterX, r.startZ);
          const pitch = Math.atan2(r.maxHeight, rampLen);
          const hypotLen = Math.hypot(rampLen, r.maxHeight);

          const rampMesh = new THREE.Mesh(new THREE.BoxGeometry(rampW, 0.85, hypotLen), woodDeckMat);
          rampMesh.position.set(rampCenterX, rampStartY + r.maxHeight * 0.5 - 0.35, rampCenterZ);
          rampMesh.rotation.x = r.dirZ > 0 ? -pitch : pitch;

          // Timber cross-slats & side guard rails
          for (let s = 0; s < 14; s++) {
            const frac = (s + 0.5) / 14;
            const sz = r.startZ + (r.endZ - r.startZ) * frac;
            const sy = rampStartY + r.maxHeight * frac + 0.08;
            const slat = new THREE.Mesh(new THREE.BoxGeometry(rampW + 0.4, 0.14, 0.55), woodBeamMat);
            slat.position.set(rampCenterX, sy, sz);
            slat.rotation.x = rampMesh.rotation.x;
            this.scene.add(slat);
          }

          const railL = new THREE.Mesh(new THREE.BoxGeometry(0.65, 1.1, hypotLen), woodBeamMat);
          railL.position.set(r.minX + 0.35, rampStartY + r.maxHeight * 0.5 + 0.35, rampCenterZ);
          railL.rotation.x = rampMesh.rotation.x;
          const railR = railL.clone();
          railR.position.x = r.maxX - 0.35;

          // Support trusses under high end of wooden ramp
          for (const px of [r.minX + 2.5, rampCenterX, r.maxX - 2.5]) {
            const colH = r.maxHeight;
            const col = new THREE.Mesh(new THREE.BoxGeometry(1.4, colH, 1.4), darkTrimMat);
            col.position.set(px, rampStartY + colH * 0.5 - 0.4, r.endZ - r.dirZ * 2.5);
            const midCol = new THREE.Mesh(new THREE.BoxGeometry(1.1, colH * 0.52, 1.1), woodBeamMat);
            midCol.position.set(px, rampStartY + colH * 0.26 - 0.4, rampCenterZ);
            this.scene.add(col, midCol);
          }

          // Bright launch lip strip
          const lipStrip = new THREE.Mesh(new THREE.BoxGeometry(rampW, 0.4, 1.2), neonMat);
          lipStrip.position.set(rampCenterX, rampStartY + r.maxHeight + 0.05, r.endZ - r.dirZ * 0.6);

          this.scene.add(rampMesh, railL, railR, lipStrip);
        }
        colliderTopY = groundY + 6;
      } else if (loc.type === 'destructible_building') {
        // Hollow enterable building with breakable front wall!
        const shellMat = new THREE.MeshStandardMaterial({
          color: biome === 'desert' ? 0xc2935b : biome === 'forest' ? 0x6b4423 : 0x334155,
          roughness: 0.72,
          metalness: 0.25
        });
        const interiorGlowMat = new THREE.MeshBasicMaterial({ color: accentColor });
        const wallThick = 4.2;
        const wallH = 14;

        // Left, Right & Back solid walls + Roof deck + Glowing Vault Interior Floor
        const leftWall = new THREE.Mesh(new THREE.BoxGeometry(wallThick, wallH, D), shellMat);
        leftWall.position.set(-W / 2 + wallThick / 2, wallH / 2, 0);
        const rightWall = new THREE.Mesh(new THREE.BoxGeometry(wallThick, wallH, D), shellMat);
        rightWall.position.set(W / 2 - wallThick / 2, wallH / 2, 0);
        const backWall = new THREE.Mesh(new THREE.BoxGeometry(W, wallH, wallThick), shellMat);
        backWall.position.set(0, wallH / 2, -frontZ - wallThick / 2);
        const roofSlab = new THREE.Mesh(new THREE.BoxGeometry(W + 1.5, 1.6, D + 1.5), darkTrimMat);
        roofSlab.position.set(0, wallH + 0.8, 0);
        const vaultFloor = new THREE.Mesh(new THREE.BoxGeometry(W - wallThick * 2, 0.3, D - wallThick), neonMat);
        vaultFloor.position.set(0, 0.16, 0);
        const vaultCore = new THREE.Mesh(new THREE.BoxGeometry(12, 6, 4), interiorGlowMat);
        vaultCore.position.set(0, 3.2, -frontZ - wallThick - 3);

        // Breakable front glass/masonry wall
        const fragileSpan = W - wallThick * 2;
        const frontBreakMat = new THREE.MeshStandardMaterial({
          color: 0xfde68a,
          emissive: accentColor,
          emissiveIntensity: 0.35,
          roughness: 0.2,
          metalness: 0.65,
          transparent: true,
          opacity: 0.82
        });
        const frontWallMesh = new THREE.Mesh(new THREE.BoxGeometry(fragileSpan, wallH - 1.5, 2.2), frontBreakMat);
        frontWallMesh.position.set(0, (wallH - 1.5) / 2, frontZ + 1.1);

        const warningBand = new THREE.Mesh(new THREE.BoxGeometry(fragileSpan, 0.7, 2.5), neonMat);
        warningBand.position.set(0, 2.2, frontZ + 1.1);

        const signBoard = new THREE.Mesh(new THREE.BoxGeometry(28, 6.4, 0.8), [
          darkTrimMat,
          darkTrimMat,
          darkTrimMat,
          darkTrimMat,
          signFaceMat,
          signFaceMat
        ]);
        signBoard.position.set(0, wallH + 4.4, frontZ + 0.8);

        group.add(leftWall, rightWall, backWall, roofSlab, vaultFloor, vaultCore, frontWallMesh, warningBand, signBoard);

        // Register U-shaped permanent outer wall colliders + removable front doorCollider
        const bx = loc.buildingX;
        const bz = loc.buildingZ;
        const halfW = W / 2;
        const halfD = D / 2;
        this.activeBlocks.push(
          { minX: bx - halfW, maxX: bx - halfW + wallThick, minZ: bz - halfD, maxZ: bz + halfD, biome, topY: groundY + wallH },
          { minX: bx + halfW - wallThick, maxX: bx + halfW, minZ: bz - halfD, maxZ: bz + halfD, biome, topY: groundY + wallH }
        );
        if (loc.facingRotY === 0) {
          this.activeBlocks.push({
            minX: bx - halfW,
            maxX: bx + halfW,
            minZ: bz + halfD - wallThick,
            maxZ: bz + halfD,
            biome,
            topY: groundY + wallH
          });
        } else {
          this.activeBlocks.push({
            minX: bx - halfW,
            maxX: bx + halfW,
            minZ: bz - halfD,
            maxZ: bz - halfD + wallThick,
            biome,
            topY: groundY + wallH
          });
        }

        const doorZMin = loc.facingRotY === 0 ? bz - halfD : bz + halfD - 2.6;
        const doorZMax = loc.facingRotY === 0 ? bz - halfD + 2.6 : bz + halfD;
        const doorCollider: CityBlockRect = {
          minX: bx - halfW + wallThick,
          maxX: bx + halfW - wallThick,
          minZ: doorZMin,
          maxZ: doorZMax,
          biome,
          topY: groundY + wallH
        };
        this.activeBlocks.push(doorCollider);
        this.destructibleBuildings.push({
          loc,
          frontWallMesh,
          doorCollider,
          hits: 0,
          isDestroyed: false
        });
        colliderTopY = groundY + wallH;
      } else if (loc.type === 'nightclub') {
        const clubMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.35, metalness: 0.7 });
        const body = new THREE.Mesh(new THREE.BoxGeometry(W, 13, D), clubMat);
        body.position.y = 6.5;
        const roofTrim = new THREE.Mesh(new THREE.BoxGeometry(W + 2, 1.1, D + 2), neonMat);
        roofTrim.position.y = 13.2;
        const marquee = new THREE.Mesh(new THREE.BoxGeometry(20, 4.6, 8), darkTrimMat);
        marquee.position.set(0, 4.2, frontZ - 3.6);
        const entranceGlow = new THREE.Mesh(new THREE.BoxGeometry(10, 4.4, 0.8), neonMat);
        entranceGlow.position.set(0, 2.3, frontZ - 0.1);
        for (const fx of [-W * 0.35, -W * 0.18, W * 0.18, W * 0.35]) {
          const fin = new THREE.Mesh(new THREE.BoxGeometry(0.6, 11.5, 0.8), neonMat);
          fin.position.set(fx, 6.2, frontZ - 0.25);
          group.add(fin);
        }
        const signBoard = new THREE.Mesh(new THREE.BoxGeometry(26, 6.4, 0.8), [
          darkTrimMat,
          darkTrimMat,
          darkTrimMat,
          darkTrimMat,
          signFaceMat,
          signFaceMat
        ]);
        signBoard.position.set(0, 16.5, frontZ + 0.8);
        group.add(body, roofTrim, marquee, entranceGlow, signBoard);
        colliderTopY = groundY + 15;
      } else {
        // 'bunker' - Fortified Canyon Underground Vault
        const concreteMat = new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.92, metalness: 0.15 });
        const bunkerShell = new THREE.Mesh(new THREE.BoxGeometry(W, 8.5, D), concreteMat);
        bunkerShell.position.y = 4.25;
        const slopeCap = new THREE.Mesh(new THREE.CylinderGeometry(W * 0.45, W * 0.62, 5.5, 4), concreteMat);
        slopeCap.rotation.y = Math.PI / 4;
        slopeCap.position.y = 11;
        const blastFrame = new THREE.Mesh(new THREE.BoxGeometry(15, 6.8, 2.2), darkTrimMat);
        blastFrame.position.set(0, 3.4, frontZ - 0.8);
        const blastCore = new THREE.Mesh(new THREE.BoxGeometry(11, 5.2, 2.5), neonMat);
        blastCore.position.set(0, 3.0, frontZ - 0.8);
        const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.6, 18, 6), darkTrimMat);
        antenna.position.set(W * 0.28, 16, 0);
        const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.9, 8, 8), neonMat);
        beacon.position.set(W * 0.28, 25, 0);
        const signBoard = new THREE.Mesh(new THREE.BoxGeometry(24, 6.0, 0.8), [
          darkTrimMat,
          darkTrimMat,
          darkTrimMat,
          darkTrimMat,
          signFaceMat,
          signFaceMat
        ]);
        signBoard.position.set(0, 11.4, frontZ + 0.5);
        group.add(bunkerShell, slopeCap, blastFrame, blastCore, antenna, beacon, signBoard);
        colliderTopY = groundY + 14;
      }

      if (this.graphicsQuality === 'ultra') {
        group.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            obj.castShadow = true;
            obj.receiveShadow = true;
          }
        });
      }
      this.scene.add(group);

      // Register building footprint in activeBlocks (parking_garage stays open for driving & wooden ramp; destructible already registered U-walls)
      if (loc.type === 'parking_garage') {
        const kShift = loc.facingRotY ? 8 : -8;
        this.activeBlocks.push({
          minX: loc.entryX - 4.2,
          maxX: loc.entryX + 4.2,
          minZ: loc.entryZ + kShift - 4.2,
          maxZ: loc.entryZ + kShift + 4.2,
          biome,
          topY: entryY + 5.2
        });
      } else if (loc.type !== 'destructible_building') {
        this.activeBlocks.push({
          minX: loc.buildingX - loc.buildingW / 2,
          maxX: loc.buildingX + loc.buildingW / 2,
          minZ: loc.buildingZ - loc.buildingD / 2,
          maxZ: loc.buildingZ + loc.buildingD / 2,
          biome,
          topY: colliderTopY
        });
      }

      // Glowing Entrance Ring + Soft Vertical Light Column on the Doorway Pad
      const ringMat = new THREE.MeshBasicMaterial({
        color: accentColor,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide
      });
      const ringMesh = new THREE.Mesh(new THREE.RingGeometry(4.4, 5.6, 28), ringMat);
      ringMesh.rotation.x = -Math.PI / 2;
      ringMesh.position.set(loc.entryX, entryY + 0.16, loc.entryZ);
      this.scene.add(ringMesh);

      const innerPad = new THREE.Mesh(
        new THREE.CircleGeometry(4.2, 24),
        new THREE.MeshBasicMaterial({ color: accentColor, transparent: true, opacity: 0.18 })
      );
      innerPad.rotation.x = -Math.PI / 2;
      innerPad.position.set(loc.entryX, entryY + 0.12, loc.entryZ);
      this.scene.add(innerPad);

      const pillarMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(1.1, 2.8, 18, 14, 1, true),
        new THREE.MeshBasicMaterial({
          color: accentColor,
          transparent: true,
          opacity: 0.18,
          side: THREE.DoubleSide,
          depthWrite: false
        })
      );
      pillarMesh.position.set(loc.entryX, entryY + 9, loc.entryZ);
      this.scene.add(pillarMesh);

      this.locationMarkers.push({ loc, ringMesh, pillarMesh, baseY: entryY });
    }
  }

  private buildSportsCar(bodyColor: string, neonColor: string, neonEnabled: boolean): THREE.Group {
    const car = new THREE.Group();

    const chassis = new THREE.Mesh(
      new THREE.BoxGeometry(2.15, 0.58, 4.45),
      new THREE.MeshStandardMaterial({ color: new THREE.Color(bodyColor), metalness: 0.65, roughness: 0.22 })
    );
    chassis.position.y = 0.52;
    car.add(chassis);

    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.65, 0.04, 4.4),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.2, metalness: 0.3 })
    );
    stripe.position.set(0, 0.82, 0);
    car.add(stripe);

    const cabin = new THREE.Mesh(
      new THREE.BoxGeometry(1.68, 0.54, 2.3),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.85, roughness: 0.1 })
    );
    cabin.position.set(0, 0.98, -0.2);
    car.add(cabin);

    const wingMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3 });
    const wing = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.08, 0.45), wingMat);
    wing.position.set(0, 1.2, -1.9);
    car.add(wing);

    const postGeo = new THREE.CylinderGeometry(0.04, 0.04, 0.42, 6);
    const postL = new THREE.Mesh(postGeo, wingMat);
    postL.position.set(-0.65, 0.98, -1.9);
    const postR = new THREE.Mesh(postGeo, wingMat);
    postR.position.set(0.65, 0.98, -1.9);
    car.add(postL, postR);

    const hlMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const hlL = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.16, 0.12), hlMat);
    hlL.position.set(-0.75, 0.54, 2.24);
    const hlR = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.16, 0.12), hlMat);
    hlR.position.set(0.75, 0.54, 2.24);
    car.add(hlL, hlR);

    const headGlow = new THREE.PointLight(0xe0f2fe, 2.2, 32);
    headGlow.position.set(0, 0.85, 3.8);
    car.add(headGlow);

    const tlGeo = new THREE.BoxGeometry(0.55, 0.14, 0.08);
    const tlMatL = new THREE.MeshStandardMaterial({ color: 0xff2233, emissive: 0xff1122, emissiveIntensity: 0.9 });
    const tlMatR = new THREE.MeshStandardMaterial({ color: 0xff2233, emissive: 0xff1122, emissiveIntensity: 0.9 });
    this.brakeLights.push(tlMatL, tlMatR);

    const tlL = new THREE.Mesh(tlGeo, tlMatL);
    tlL.position.set(-0.7, 0.6, -2.24);
    const tlR = new THREE.Mesh(tlGeo, tlMatR);
    tlR.position.set(0.7, 0.6, -2.24);
    car.add(tlL, tlR);

    this.frontLeftWheel = this.createWheelGroup();
    this.frontLeftWheel.position.set(-1.12, 0.36, 1.35);
    this.frontRightWheel = this.createWheelGroup();
    this.frontRightWheel.position.set(1.12, 0.36, 1.35);
    this.rearLeftWheel = this.createWheelGroup();
    this.rearLeftWheel.position.set(-1.12, 0.36, -1.35);
    this.rearRightWheel = this.createWheelGroup();
    this.rearRightWheel.position.set(1.12, 0.36, -1.35);
    car.add(this.frontLeftWheel, this.frontRightWheel, this.rearLeftWheel, this.rearRightWheel);

    if (neonEnabled) {
      this.underglowLight = new THREE.PointLight(new THREE.Color(neonColor), 2.8, 10);
      this.underglowLight.position.set(0, 0.2, 0);
      car.add(this.underglowLight);

      const ugMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(neonColor), transparent: true, opacity: 0.72 });
      this.underglowMesh = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 4.1), ugMat);
      this.underglowMesh.rotation.x = -Math.PI / 2;
      this.underglowMesh.position.y = 0.08;
      car.add(this.underglowMesh);
    }

    const flameGeo = new THREE.ConeGeometry(0.14, 0.75, 8);
    const flameMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const flameL = new THREE.Mesh(flameGeo, flameMat);
    flameL.rotation.x = -Math.PI / 2;
    flameL.position.set(-0.35, 0.34, -2.5);
    flameL.visible = false;
    const flameR = new THREE.Mesh(flameGeo, flameMat);
    flameR.rotation.x = -Math.PI / 2;
    flameR.position.set(0.35, 0.34, -2.5);
    flameR.visible = false;
    car.add(flameL, flameR);
    this.nitroFlames.push(flameL, flameR);

    return car;
  }

  private createWheelGroup(): THREE.Group {
    const wg = new THREE.Group();
    const tire = new THREE.Mesh(
      new THREE.CylinderGeometry(0.36, 0.36, 0.32, 16),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.75 })
    );
    tire.rotation.z = Math.PI / 2;
    const rim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.24, 0.34, 8),
      new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.85, roughness: 0.2 })
    );
    rim.rotation.z = Math.PI / 2;
    wg.add(tire, rim);
    return wg;
  }

  private buildMotorcycle(bodyColor: string, accentColor: string): THREE.Group {
    const moto = new THREE.Group();

    const frameMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(bodyColor), metalness: 0.65, roughness: 0.25 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5, metalness: 0.4 });
    const rimMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(accentColor), metalness: 0.8, roughness: 0.2 });

    const createMotoWheel = () => {
      const wg = new THREE.Group();
      const tire = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.08, 10, 22), darkMat);
      tire.rotation.y = Math.PI / 2;
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.14, 12), rimMat);
      hub.rotation.z = Math.PI / 2;
      wg.add(tire, hub);
      return wg;
    };

    const rearWheel = createMotoWheel();
    rearWheel.position.set(0, 0.34, -0.82);
    this.motoWheels.push(rearWheel);
    moto.add(rearWheel);

    // Front Fork + Front Wheel (rotates with steer)
    const forkGroup = new THREE.Group();
    forkGroup.position.set(0, 0.34, 0.85);
    const frontWheel = createMotoWheel();
    this.motoWheels.push(frontWheel);
    const forkTubeL = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.72, 8), darkMat);
    forkTubeL.position.set(-0.11, 0.34, -0.06);
    forkTubeL.rotation.x = -0.28;
    const forkTubeR = forkTubeL.clone();
    forkTubeR.position.x = 0.11;
    const handleBar = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.05, 0.05), darkMat);
    handleBar.position.set(0, 0.68, -0.14);
    const headlight = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.16, 0.14), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
    headlight.position.set(0, 0.54, 0.05);
    forkGroup.add(frontWheel, forkTubeL, forkTubeR, handleBar, headlight);
    this.motoFrontFork = forkGroup;
    moto.add(forkGroup);

    // Main Chassis & Fairing
    const engineBlock = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.38, 0.85), darkMat);
    engineBlock.position.set(0, 0.45, -0.1);
    const tank = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.28, 0.78), frameMat);
    tank.position.set(0, 0.78, 0.25);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.18, 0.75), frameMat);
    tail.position.set(0, 0.76, -0.58);
    tail.rotation.x = 0.15;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.1, 0.65), darkMat);
    seat.position.set(0, 0.72, -0.22);
    const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.85, 8), new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.9, roughness: 0.2 }));
    exhaust.rotation.x = Math.PI / 2 - 0.12;
    exhaust.position.set(0.22, 0.36, -0.55);
    moto.add(engineBlock, tank, tail, seat, exhaust);

    // Rider with Helmet leaning forward (styled by characterConfig)
    const ch = this.characterConfig;
    const jacketMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(ch.jacketColor), roughness: 0.6 });
    const riderPantsMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(ch.pantsColor), roughness: 0.75 });
    const riderTorso = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.56, 0.28), jacketMat);
    riderTorso.position.set(0, 1.12, -0.05);
    riderTorso.rotation.x = 0.38;
    const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 12), frameMat);
    helmet.position.set(0, 1.48, 0.15);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.09, 0.1), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
    visor.position.set(0, 1.49, 0.3);
    const riderLegL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.55, 0.16), riderPantsMat);
    riderLegL.position.set(-0.22, 0.62, -0.1);
    riderLegL.rotation.x = 0.25;
    const riderLegR = riderLegL.clone();
    riderLegR.position.x = 0.22;
    moto.add(riderTorso, helmet, visor, riderLegL, riderLegR);

    return moto;
  }

  private buildBicycle(frameColor: string): THREE.Group {
    const bike = new THREE.Group();
    const frameMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(frameColor), metalness: 0.5, roughness: 0.3 });
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 });
    const steelMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.2 });

    const createBikeWheel = () => {
      const wg = new THREE.Group();
      const tire = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.04, 8, 22), tireMat);
      tire.rotation.y = Math.PI / 2;
      const spoke1 = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.58, 0.02), steelMat);
      const spoke2 = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.02, 0.58), steelMat);
      wg.add(tire, spoke1, spoke2);
      return wg;
    };

    const rearWheel = createBikeWheel();
    rearWheel.position.set(0, 0.34, -0.62);
    this.bikeWheels.push(rearWheel);
    bike.add(rearWheel);

    const forkGroup = new THREE.Group();
    forkGroup.position.set(0, 0.34, 0.62);
    const frontWheel = createBikeWheel();
    this.bikeWheels.push(frontWheel);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.66, 8), steelMat);
    stem.position.set(0, 0.34, -0.04);
    stem.rotation.x = -0.2;
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.035, 0.035), tireMat);
    bar.position.set(0, 0.67, -0.1);
    forkGroup.add(frontWheel, stem, bar);
    this.bikeFrontFork = forkGroup;
    bike.add(forkGroup);

    // Diamond Bike Frame
    const topTube = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.72, 8), frameMat);
    topTube.rotation.x = Math.PI / 2;
    topTube.position.set(0, 0.82, 0.08);
    const seatTube = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.62, 8), frameMat);
    seatTube.position.set(0, 0.62, -0.18);
    seatTube.rotation.x = -0.22;
    const downTube = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.78, 8), frameMat);
    downTube.position.set(0, 0.58, 0.22);
    downTube.rotation.x = 0.75;
    const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 0.26), tireMat);
    saddle.position.set(0, 0.94, -0.24);
    bike.add(topTube, seatTube, downTube, saddle);

    // Pedals / Crank
    const crank = new THREE.Group();
    crank.position.set(0, 0.34, -0.08);
    const pedalBar = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.03, 0.22), steelMat);
    crank.add(pedalBar);
    this.bikeCrank = crank;
    bike.add(crank);

    // Cyclist (styled by characterConfig)
    const ch = this.characterConfig;
    const shirtMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(ch.jacketColor), roughness: 0.7 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(ch.pantsColor), roughness: 0.8 });
    const skinMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(ch.skinTone), roughness: 0.7 });

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.54, 0.24), shirtMat);
    torso.position.set(0, 1.22, -0.05);
    torso.rotation.x = 0.32;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 12), skinMat);
    head.position.set(0, 1.56, 0.12);
    const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), frameMat);
    helmet.position.set(0, 1.59, 0.12);

    const legL = new THREE.Group();
    legL.position.set(-0.14, 0.92, -0.18);
    const legLMesh = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.52, 0.14), pantsMat);
    legLMesh.position.y = -0.25;
    legL.add(legLMesh);
    this.bikeLeftLeg = legL;

    const legR = new THREE.Group();
    legR.position.set(0.14, 0.92, -0.18);
    const legRMesh = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.52, 0.14), pantsMat);
    legRMesh.position.y = -0.25;
    legR.add(legRMesh);
    this.bikeRightLeg = legR;

    bike.add(torso, head, helmet, legL, legR);
    return bike;
  }

  private buildSkateboard(accentColor: string): THREE.Group {
    const skate = new THREE.Group();
    const deckMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.9 });
    const bottomDeckMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(accentColor), roughness: 0.4 });
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.3 });
    const truckMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.85, roughness: 0.25 });

    const deck = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.04, 1.15), deckMat);
    deck.position.y = 0.14;
    const underside = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.02, 1.05), bottomDeckMat);
    underside.position.y = 0.115;
    skate.add(deck, underside);

    const wheelPositions: Array<[number, number]> = [
      [-0.14, 0.36],
      [0.14, 0.36],
      [-0.14, -0.36],
      [0.14, -0.36]
    ];
    for (const [wx, wz] of wheelPositions) {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.05, 10), wheelMat);
      w.rotation.z = Math.PI / 2;
      w.position.set(wx, 0.055, wz);
      this.skateWheels.push(w);
      skate.add(w);
    }
    const truckF = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.04, 0.05), truckMat);
    truckF.position.set(0, 0.08, 0.36);
    const truckB = truckF.clone();
    truckB.position.z = -0.36;
    skate.add(truckF, truckB);

    // Skater standing sideways on board (styled by characterConfig)
    const ch = this.characterConfig;
    const hoodieMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(ch.jacketColor), roughness: 0.75 });
    const jeansMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(ch.pantsColor), roughness: 0.8 });
    const skinMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(ch.skinTone), roughness: 0.7 });
    const shoeMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(ch.shoeColor), roughness: 0.6 });

    const frontLeg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.58, 0.15), jeansMat);
    frontLeg.position.set(0, 0.48, 0.22);
    const frontShoe = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.08, 0.22), shoeMat);
    frontShoe.position.set(0, 0.2, 0.24);

    const pushLegGroup = new THREE.Group();
    pushLegGroup.position.set(0.12, 0.76, -0.18);
    const backLeg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.56, 0.15), jeansMat);
    backLeg.position.y = -0.28;
    const backShoe = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.08, 0.22), shoeMat);
    backShoe.position.set(0, -0.54, 0.03);
    pushLegGroup.add(backLeg, backShoe);
    this.skatePushLeg = pushLegGroup;

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.56, 0.26), hoodieMat);
    torso.position.set(0, 1.05, 0);
    torso.rotation.y = 0.65; // Classic skate sideways stance
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 12), skinMat);
    head.position.set(0, 1.44, 0.02);
    const cap = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.10, 0.28),
      new THREE.MeshStandardMaterial({ color: new THREE.Color(ch.hairStyle === 'cap' ? ch.jacketColor : ch.hairColor) })
    );
    cap.position.set(0, 1.54, 0.04);

    const armL = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.44, 0.11), hoodieMat);
    armL.position.set(-0.26, 1.05, 0.15);
    armL.rotation.z = 0.5;
    const armR = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.44, 0.11), hoodieMat);
    armR.position.set(0.26, 1.05, -0.15);
    armR.rotation.z = -0.5;

    skate.add(frontLeg, frontShoe, pushLegGroup, torso, head, cap, armL, armR);
    return skate;
  }

  private buildOnFootCharacter(_accentColor: string): THREE.Group {
    const person = new THREE.Group();
    const ch = this.characterConfig;
    const buildScaleX = ch.build === 'slim' ? 0.86 : ch.build === 'heavy' ? 1.16 : 1.0;

    const jacketMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(ch.jacketColor), roughness: 0.65 });
    const shirtMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(ch.shirtColor), roughness: 0.7 });
    const jeansMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(ch.pantsColor), roughness: 0.8 });
    const skinMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(ch.skinTone), roughness: 0.7 });
    const hairMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(ch.hairColor), roughness: 0.9 });
    const shoeMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(ch.shoeColor), roughness: 0.5 });

    const bodyRoot = new THREE.Group();
    bodyRoot.scale.set(buildScaleX, 1, buildScaleX);
    this.footBodyGroup = bodyRoot;

    // Legs
    const legL = new THREE.Group();
    legL.position.set(-0.12, 0.78, 0);
    const legLMesh = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.66, 0.16), jeansMat);
    legLMesh.position.y = -0.34;
    const shoeL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.10, 0.26), shoeMat);
    shoeL.position.set(0, -0.71, 0.05);
    legL.add(legLMesh, shoeL);
    this.footLeftLeg = legL;

    const legR = new THREE.Group();
    legR.position.set(0.12, 0.78, 0);
    const legRMesh = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.66, 0.16), jeansMat);
    legRMesh.position.y = -0.34;
    const shoeR = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.10, 0.26), shoeMat);
    shoeR.position.set(0, -0.71, 0.05);
    legR.add(legRMesh, shoeR);
    this.footRightLeg = legR;

    // Torso & Head
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.58, 0.26), jacketMat);
    torso.position.set(0, 1.1, 0);
    const chest = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.48, 0.27), shirtMat);
    chest.position.set(0, 1.08, 0.01);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 12), skinMat);
    head.position.set(0, 1.56, 0);

    const faceMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.5 });
    const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.02, 0.02), faceMat);
    eyeL.position.set(-0.05, 1.58, 0.15);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.05;
    const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.015, 0.02), faceMat);
    mouth.position.set(0, 1.48, 0.15);

    // Hair / Headgear Geometry
    const headGroup = new THREE.Group();
    headGroup.add(eyeL, eyeR, mouth);
    if (ch.hairStyle === 'mohawk') {
      const mohawk = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.18, 0.28), hairMat);
      mohawk.position.set(0, 1.74, 0);
      headGroup.add(mohawk);
    } else if (ch.hairStyle === 'long') {
      const topHair = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.14, 0.30), hairMat);
      topHair.position.set(0, 1.67, -0.02);
      const backHair = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.32, 0.12), hairMat);
      backHair.position.set(0, 1.50, -0.14);
      headGroup.add(topHair, backHair);
    } else if (ch.hairStyle === 'cap') {
      const crown = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.13, 0.31), jacketMat);
      crown.position.set(0, 1.66, 0);
      const brim = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.04, 0.14), new THREE.MeshStandardMaterial({ color: 0x09090b }));
      brim.position.set(0, 1.61, 0.19);
      headGroup.add(crown, brim);
    } else if (ch.hairStyle === 'helmet') {
      const helmetShell = new THREE.Mesh(new THREE.SphereGeometry(0.20, 12, 12), jacketMat);
      helmetShell.position.set(0, 1.57, 0);
      const helmetVisor = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.10, 0.12), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
      helmetVisor.position.set(0, 1.57, 0.16);
      headGroup.add(helmetShell, helmetVisor);
    } else {
      const hair = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, ch.hairStyle === 'fade' ? 0.11 : 0.14, 0.30),
        hairMat
      );
      hair.position.set(0, 1.67, -0.02);
      headGroup.add(hair);
    }

    // Detailed hair strands / layers for realism
    if (ch.hairStyle !== 'helmet' && ch.hairStyle !== 'cap') {
      for (let s = 0; s < 5; s++) {
        const strand = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.14, 0.06), hairMat);
        strand.position.set((s - 2) * 0.05, 1.72, 0.02 + (s % 2) * 0.03);
        strand.rotation.x = (s - 2) * 0.15;
        headGroup.add(strand);
      }
    }

    // Facial Accessories
    if (ch.accessory === 'glasses' && ch.hairStyle !== 'helmet') {
      const glasses = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.07, 0.06), new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.2 }));
      glasses.position.set(0, 1.57, 0.15);
      headGroup.add(glasses);
    } else if (ch.accessory === 'visor' && ch.hairStyle !== 'helmet') {
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.08, 0.07), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
      visor.position.set(0, 1.57, 0.15);
      headGroup.add(visor);
    } else if (ch.accessory === 'mask' && ch.hairStyle !== 'helmet') {
      const mask = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.14), new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.9 }));
      mask.position.set(0, 1.48, 0.11);
      headGroup.add(mask);
    } else if (ch.accessory === 'headset') {
      const earMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.4 });
      const earL = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.12, 0.10), earMat);
      earL.position.set(-0.18, 1.56, 0);
      const earR = earL.clone();
      earR.position.x = 0.18;
      headGroup.add(earL, earR);
    }

    // Arms with realistic hands and fingers
    const createHand = () => {
      const handGroup = new THREE.Group();
      const palm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.09, 0.05), skinMat);
      palm.position.y = -0.51;
      for (let i = -1.5; i <= 1.5; i++) {
        const finger = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.055, 0.015), skinMat);
        finger.position.set(i * 0.02, -0.57, 0.01);
        handGroup.add(finger);
      }
      const thumb = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.04, 0.02), skinMat);
      thumb.position.set(0.04, -0.53, -0.02);
      thumb.rotation.z = 0.4;
      handGroup.add(palm, thumb);
      return handGroup;
    };

    const armL = new THREE.Group();
    armL.position.set(-0.30, 1.32, 0);
    const armLMesh = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.52, 0.14), jacketMat);
    armLMesh.position.y = -0.24;
    const handL = createHand();
    armL.add(armLMesh, handL);
    this.footLeftArm = armL;

    const armR = new THREE.Group();
    armR.position.set(0.30, 1.32, 0);
    const armRMesh = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.52, 0.14), jacketMat);
    armRMesh.position.y = -0.24;
    const handR = createHand();
    armR.add(armRMesh, handR);
    this.footRightArm = armR;

    bodyRoot.add(legL, legR, torso, chest, head, headGroup, armL, armR);
    person.add(bodyRoot);
    return person;
  }

  private buildDroppedRooflessProps(frameColor: string, neonColor: string) {
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.7 });
    const frameMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(frameColor), metalness: 0.6, roughness: 0.28 });
    const steelMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.2 });

    // Riderless dropped motorcycle
    const dm = new THREE.Group();
    dm.rotation.order = 'YXZ';
    const dmRear = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.1, 8, 16), darkMat);
    dmRear.rotation.y = Math.PI / 2;
    dmRear.position.set(0, 0.34, -0.82);
    const dmFront = dmRear.clone();
    dmFront.position.set(0, 0.34, 0.85);
    const dmTank = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.28, 0.78), frameMat);
    dmTank.position.set(0, 0.74, 0.22);
    const dmBody = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.34, 1.45), darkMat);
    dmBody.position.set(0, 0.52, -0.15);
    const dmBar = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.05, 0.05), darkMat);
    dmBar.position.set(0, 0.96, 0.72);
    dm.add(dmRear, dmFront, dmTank, dmBody, dmBar);
    dm.visible = false;
    this.droppedMotoGroup = dm;
    this.scene.add(dm);

    // Riderless dropped bicycle
    const db = new THREE.Group();
    db.rotation.order = 'YXZ';
    const dbRear = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.04, 8, 18), darkMat);
    dbRear.rotation.y = Math.PI / 2;
    dbRear.position.set(0, 0.34, -0.62);
    const dbFront = dbRear.clone();
    dbFront.position.set(0, 0.34, 0.62);
    const dbTop = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.72, 8), frameMat);
    dbTop.rotation.x = Math.PI / 2;
    dbTop.position.set(0, 0.82, 0.08);
    const dbDown = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.78, 8), frameMat);
    dbDown.position.set(0, 0.58, 0.22);
    dbDown.rotation.x = 0.75;
    const dbBar = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.035, 0.035), steelMat);
    dbBar.position.set(0, 0.98, 0.52);
    db.add(dbRear, dbFront, dbTop, dbDown, dbBar);
    db.visible = false;
    this.droppedBikeGroup = db;
    this.scene.add(db);

    // Riderless dropped skateboard
    const ds = new THREE.Group();
    ds.rotation.order = 'YXZ';
    const dsDeck = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.04, 1.15), darkMat);
    dsDeck.position.y = 0.14;
    const dsBottom = new THREE.Mesh(
      new THREE.BoxGeometry(0.3, 0.02, 1.05),
      new THREE.MeshStandardMaterial({ color: new THREE.Color(neonColor), roughness: 0.4 })
    );
    dsBottom.position.y = 0.115;
    const dsTruckF = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.04, 0.05), steelMat);
    dsTruckF.position.set(0, 0.08, 0.36);
    const dsTruckB = dsTruckF.clone();
    dsTruckB.position.z = -0.36;
    ds.add(dsDeck, dsBottom, dsTruckF, dsTruckB);
    ds.visible = false;
    this.droppedSkateGroup = ds;
    this.scene.add(ds);
  }

  private clearFallVisuals(clearVulnerability = false) {
    this.isFallen = false;
    this.fallTimer = 0;
    this.leanInstability = 0;
    this.fallVelX = 0;
    this.fallVelZ = 0;
    this.tumblePhase = 0;
    if (clearVulnerability) {
      this.vulnerableTimer = 0;
    }
    if (this.droppedMotoGroup) this.droppedMotoGroup.visible = false;
    if (this.droppedBikeGroup) this.droppedBikeGroup.visible = false;
    if (this.droppedSkateGroup) this.droppedSkateGroup.visible = false;
    if (this.footBodyGroup) {
      this.footBodyGroup.position.set(0, 0, 0);
      this.footBodyGroup.rotation.set(0, 0, 0);
    }
    this.footGroup.rotation.set(0, 0, 0);
  }

  public getLocomotionMode(): LocomotionMode {
    return this.locomotionMode;
  }

  public setLocomotionMode(mode: LocomotionMode) {
    this.clearFallVisuals(false);
    this.locomotionMode = mode;

    this.carGroup.visible = mode === 'car';
    this.motoGroup.visible = mode === 'motorcycle';
    this.bikeGroup.visible = mode === 'bicycle';
    this.skateGroup.visible = mode === 'skateboard';
    this.footGroup.visible = mode === 'on_foot';

    if (mode === 'car') {
      this.maxSpeed = this.carBaseStats.maxSpeed;
      this.accelPower = this.carBaseStats.accelPower;
      this.brakePower = this.carBaseStats.brakePower;
      this.collisionRadius = 1.65;
    } else if (mode === 'motorcycle') {
      this.maxSpeed = 225;
      this.accelPower = 168;
      this.brakePower = 235;
      this.collisionRadius = 0.95;
    } else if (mode === 'bicycle') {
      this.maxSpeed = 68;
      this.accelPower = 78;
      this.brakePower = 140;
      this.collisionRadius = 0.75;
    } else if (mode === 'skateboard') {
      this.maxSpeed = 54;
      this.accelPower = 66;
      this.brakePower = 115;
      this.collisionRadius = 0.70;
    } else {
      // on_foot
      this.maxSpeed = 28;
      this.accelPower = 105;
      this.brakePower = 175;
      this.collisionRadius = 0.65;
    }

    if (Math.abs(this.speed) > this.maxSpeed) {
      this.speed = Math.sign(this.speed) * this.maxSpeed;
    }
    this.syncVelocityFromSpeed();
    this.driftAngle = 0;
    this.isDrifting = false;
  }

  private syncVelocityFromSpeed() {
    const ms = this.speed / 3.6;
    this.velX = Math.sin(this.heading) * ms;
    this.velZ = Math.cos(this.heading) * ms;
  }

  private scalePlayerSpeed(factor: number) {
    this.speed *= factor;
    this.velX *= factor;
    this.velZ *= factor;
  }

  public setGpsDestination(waypoint: { name: string; x: number; z: number } | null) {
    this.gpsDestination = waypoint;
    if (!waypoint) {
      if (this.gpsBeaconMesh) {
        this.gpsBeaconMesh.visible = false;
      }
      return;
    }

    if (!this.gpsBeaconMesh) {
      const geo = new THREE.CylinderGeometry(2.8, 4.2, 65, 16, 1, true);
      const mat = new THREE.MeshBasicMaterial({
        color: 0x06b6d4,
        transparent: true,
        opacity: 0.42,
        side: THREE.DoubleSide,
        depthWrite: false
      });
      this.gpsBeaconMesh = new THREE.Mesh(geo, mat);
      this.scene.add(this.gpsBeaconMesh);
    }

    this.gpsBeaconMesh.position.set(waypoint.x, 32.5, waypoint.z);
    this.gpsBeaconMesh.visible = true;
  }

  public refillNitroAndBoost() {
    this.nitroAmount = 100;
    audioEngine.playNitroSound();
    audioEngine.playTacticalReloadSound();
  }

  public repairVehicle() {
    this.playerHealth = 100;
  }

  public activateRadarJammer() {
    this.escapeProgress = Math.min(100, this.escapeProgress + 35);
    this.policeCars.forEach((cop) => {
      if (!cop.isDestroyed) {
        cop.speed *= 0.35;
      }
    });
    if (this.isPolicePursuing && this.escapeProgress >= 100 && !this.isBusted) {
      this.completeEscapeWave();
      return;
    }
    audioEngine.playTacticalReloadSound();
  }

  public enterLocation(locationId: string) {
    const loc = ACCESSIBLE_LOCATIONS.find((l) => l.id === locationId);
    if (!loc || this.isBusted || this.hasEscaped) return;
    this.clearFallVisuals(true);
    this.insideLocationId = loc.id;
    this.speed = 0;
    this.velX = 0;
    this.velZ = 0;
    this.isDrifting = false;
    this.isNitroActive = false;
    this.inputThrottle = 0;
    this.inputBrake = 0;
    this.inputSteer = 0;
    this.inputHandbrake = false;
    this.inputNitro = false;
    audioEngine.playPhoneBeep();
  }

  public exitLocation() {
    this.insideLocationId = null;
    this.locationCooldownUntil = performance.now() + 2600;
    audioEngine.playPhoneBeep();
  }

  public clearPolicePursuit(redeployDestroyed = false) {
    this.isPolicePursuing = false;
    this.escapeProgress = 0;
    this.pinnedTimer = 0;
    this.isHiddenFromCops = false;
    audioEngine.updatePoliceSiren(this.heatLevel, 999, false);

    // Move cruisers out to perimeter patrol; optionally redeploy wrecked cruisers for next infinite wave
    this.policeCars.forEach((cop, i) => {
      if (cop.isDestroyed && !redeployDestroyed) return;
      cop.isDestroyed = false;
      cop.health = 100;
      cop.spinVel = 0;
      const angle = (i * Math.PI * 2) / Math.max(1, this.policeCars.length);
      const distOut = redeployDestroyed ? 130 + (i % 3) * 28 : 95;
      const safe = this.resolveBuildingCollisions(
        this.posX + Math.sin(angle) * distOut,
        this.posZ + Math.cos(angle) * distOut,
        1.7
      );
      cop.x = safe.x;
      cop.z = safe.z;
      cop.speed = 36;
      cop.aheadTimer = 0;
      cop.lightBar.intensity = 0;
      cop.mesh.rotation.y = angle + Math.PI * 0.5;
      cop.mesh.position.set(cop.x, this.getTerrainHeight(cop.x, cop.z) + 0.45, cop.z);
    });
    audioEngine.playTacticalReloadSound();
  }

  private completeEscapeWave() {
    this.escapesCompletedCount += 1;
    this.driftScore += 2500;
    this.clearPolicePursuit(true);
    this.onEscapeCallback?.();
  }

  public applyCoopEscapeBoost(amount: number) {
    if (!this.isPolicePursuing || this.isBusted) return;
    this.escapeProgress = Math.min(100, this.escapeProgress + amount);
    if (this.escapeProgress >= 100) {
      this.completeEscapeWave();
    }
  }

  public setRemotePeers(peers: RemotePeerState[]) {
    this.remotePeerStates = peers;
  }

  public setRaceTarget(target: { name: string; x: number; z: number } | null) {
    this.raceTarget = target;
    if (!target) {
      if (this.raceBeaconMesh) this.raceBeaconMesh.visible = false;
      return;
    }
    if (!this.raceBeaconMesh) {
      const geo = new THREE.CylinderGeometry(3.4, 5.2, 80, 18, 1, true);
      const mat = new THREE.MeshBasicMaterial({
        color: 0xf59e0b,
        transparent: true,
        opacity: 0.45,
        side: THREE.DoubleSide,
        depthWrite: false
      });
      this.raceBeaconMesh = new THREE.Mesh(geo, mat);
      this.scene.add(this.raceBeaconMesh);
    }
    const ty = this.getTerrainHeight(target.x, target.z);
    this.raceBeaconMesh.position.set(target.x, ty + 40, target.z);
    this.raceBeaconMesh.visible = true;
  }

  private createPeerNameSprite(label: string): THREE.Sprite {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = 'rgba(9,9,11,0.82)';
      ctx.fillRect(10, 10, 236, 44);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 3;
      ctx.strokeRect(10, 10, 236, 44);
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 24px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label.slice(0, 16), 128, 33);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    this.createdTextures.push(tex);
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false });
    const sprite = new THREE.Sprite(mat);
    sprite.scale.set(4.8, 1.2, 1);
    sprite.position.set(0, 2.75, 0);
    return sprite;
  }

  private buildRemotePeerGroup(peer: RemotePeerState): THREE.Group {
    const group = new THREE.Group();
    const carVisual = this.buildSportsCar(peer.color || '#38bdf8', '#22d3ee', true);
    group.add(carVisual);
    const badge = this.createPeerNameSprite(peer.name || 'Piloto');
    group.add(badge);
    return group;
  }

  private updateRemotePeersAndRaceBeacon(delta: number, now: number) {
    const activeIds = new Set<string>();
    for (let i = 0; i < this.remotePeerStates.length; i++) {
      const peer = this.remotePeerStates[i];
      if (!peer.id) continue;
      activeIds.add(peer.id);
      let vis = this.remotePeerVisuals.get(peer.id);
      if (!vis) {
        const group = this.buildRemotePeerGroup(peer);
        group.position.set(peer.x, peer.y, peer.z);
        group.rotation.y = peer.rotY;
        this.scene.add(group);
        vis = {
          group,
          currX: peer.x,
          currY: peer.y,
          currZ: peer.z,
          currHeading: peer.rotY,
          targetX: peer.x,
          targetY: peer.y,
          targetZ: peer.z,
          targetHeading: peer.rotY,
          carColor: peer.color
        };
        this.remotePeerVisuals.set(peer.id, vis);
      } else {
        vis.targetX = peer.x;
        vis.targetY = peer.y;
        vis.targetZ = peer.z;
        vis.targetHeading = peer.rotY;
      }

      const blend = Math.min(1, delta * 12);
      vis.currX += (vis.targetX - vis.currX) * blend;
      vis.currY += (vis.targetY - vis.currY) * blend;
      vis.currZ += (vis.targetZ - vis.currZ) * blend;
      const hDiff = this.normalizeAngle(vis.targetHeading - vis.currHeading);
      vis.currHeading += hDiff * blend;
      vis.group.position.set(vis.currX, vis.currY, vis.currZ);
      vis.group.rotation.y = vis.currHeading;
      vis.group.visible = peer.mapId === this.mapId;
    }

    for (const [id, vis] of this.remotePeerVisuals.entries()) {
      if (!activeIds.has(id)) {
        this.scene.remove(vis.group);
        this.remotePeerVisuals.delete(id);
      }
    }

    if (this.raceBeaconMesh && this.raceBeaconMesh.visible) {
      this.raceBeaconMesh.rotation.y = now * 0.0022;
      if (this.raceTarget) {
        const dist = Math.hypot(this.posX - this.raceTarget.x, this.posZ - this.raceTarget.z);
        if (dist <= 22) {
          this.onRaceTargetReachedCallback?.();
        }
      }
    }
  }

  private destroyBuildingWall(db: {
    loc: AccessibleLocationDef;
    frontWallMesh: THREE.Mesh;
    doorCollider: CityBlockRect;
    hits: number;
    isDestroyed: boolean;
  }) {
    if (db.isDestroyed) return;
    db.isDestroyed = true;
    db.frontWallMesh.visible = false;
    this.destroyedBuildingIds.add(db.loc.id);

    const idx = this.activeBlocks.indexOf(db.doorCollider);
    if (idx !== -1) {
      this.activeBlocks.splice(idx, 1);
    }

    const baseX = (db.doorCollider.minX + db.doorCollider.maxX) * 0.5;
    const baseZ = (db.doorCollider.minZ + db.doorCollider.maxZ) * 0.5;
    const baseY = this.getTerrainHeight(baseX, baseZ);
    const accent = new THREE.Color(db.loc.accentHex);

    for (let i = 0; i < 18; i++) {
      const mat = new THREE.MeshStandardMaterial({
        color: i % 3 === 0 ? accent : i % 2 === 0 ? 0xfde68a : 0x52525b,
        roughness: 0.6
      });
      const chunk = new THREE.Mesh(this.debrisGeo, mat);
      const spreadX = (Math.random() - 0.5) * 26;
      const spreadZ = (Math.random() - 0.5) * 6;
      chunk.position.set(baseX + spreadX, baseY + 1.5 + Math.random() * 6, baseZ + spreadZ);
      chunk.scale.setScalar(0.65 + Math.random() * 1.1);
      this.scene.add(chunk);
      this.debrisChunks.push({
        mesh: chunk,
        vx: this.velX * 0.45 + (Math.random() - 0.5) * 18,
        vy: 5 + Math.random() * 11,
        vz: this.velZ * 0.45 + (Math.random() - 0.5) * 18,
        rx: (Math.random() - 0.5) * 9,
        ry: (Math.random() - 0.5) * 9,
        life: 3.4 + Math.random() * 1.2
      });
    }

    this.driftScore += 1800;
    audioEngine.playImpactSound();
    this.emitTireSmoke();
    this.emitTireSmoke();
    this.onBuildingDestroyedCallback?.(db.loc.id);
  }

  private updateDebrisParticles(delta: number) {
    for (let i = this.debrisChunks.length - 1; i >= 0; i--) {
      const c = this.debrisChunks[i];
      c.life -= delta;
      if (c.life <= 0) {
        this.scene.remove(c.mesh);
        (c.mesh.material as THREE.Material).dispose();
        this.debrisChunks.splice(i, 1);
        continue;
      }
      c.vy -= 22 * delta;
      c.mesh.position.x += c.vx * delta;
      c.mesh.position.y += c.vy * delta;
      c.mesh.position.z += c.vz * delta;
      c.mesh.rotation.x += c.rx * delta;
      c.mesh.rotation.y += c.ry * delta;

      const floorY = this.getTerrainHeight(c.mesh.position.x, c.mesh.position.z) + 0.5;
      if (c.mesh.position.y < floorY) {
        c.mesh.position.y = floorY;
        c.vy = Math.abs(c.vy) * 0.35;
        c.vx *= 0.72;
        c.vz *= 0.72;
      }
    }
  }

  public confirmBorderCrossing(gateId: string) {
    const gate = ATLAS_BORDER_GATES.find((g) => g.id === gateId);
    this.activeBorderPrompt = null;
    this.gateCooldownUntil = performance.now() + 5000;
    if (!gate) return;

    this.clearFallVisuals(true);
    this.setLocomotionMode(this.locomotionMode);

    this.mapId = gate.toMap;
    const skyHex =
      this.mapId === 'the_laymed' ? 0x6b88b4 : this.mapId === 'the_chamed' ? 0x3b6682 : 0x22365c;
    this.scene.background = new THREE.Color(skyHex);
    const fogDensity =
      this.graphicsQuality === 'ultra'
        ? 0.00068
        : this.graphicsQuality === 'high'
        ? 0.00085
        : this.graphicsQuality === 'medium'
        ? 0.00105
        : 0.0013;
    this.scene.fog = new THREE.FogExp2(skyHex, fogDensity);
    this.posX = gate.acceptX;
    this.posZ = gate.acceptZ;
    this.posY = this.getTerrainHeight(this.posX, this.posZ);
    this.velY = 0;
    this.isAirborne = false;
    this.airTime = 0;
    this.heading = gate.acceptHeading;
    this.speed = 46;
    this.syncVelocityFromSpeed();
    this.suspOffset = 0;
    this.suspVel = 0;
    this.bodyPitch = 0;
    this.bodyRoll = 0;
    this.driftAngle = 0;
    this.isDrifting = false;
    this.playerTrail = [{ x: this.posX, z: this.posZ }];
    this.playerRoot.rotation.order = 'YXZ';
    this.playerRoot.position.set(this.posX, this.posY, this.posZ);
    this.playerRoot.rotation.y = this.heading;
    this.playerRoot.rotation.x = 0;

    const fwdX = Math.sin(this.heading);
    const fwdZ = Math.cos(this.heading);
    this.policeCars.forEach((cop, i) => {
      if (cop.isDestroyed) return;
      cop.x = this.posX - fwdX * (24 + i * 14);
      cop.z = this.posZ - fwdZ * (24 + i * 14);
      cop.heading = this.heading;
      cop.speed = 38;
      cop.aheadTimer = 0;
      cop.mesh.position.set(cop.x, this.getTerrainHeight(cop.x, cop.z) + 0.45, cop.z);
    });
    audioEngine.playNitroSound();
    audioEngine.playTacticalReloadSound();
  }

  public declineBorderCrossing(gateId: string) {
    const gate = ATLAS_BORDER_GATES.find((g) => g.id === gateId);
    this.activeBorderPrompt = null;
    this.gateCooldownUntil = performance.now() + 4500;
    if (!gate) return;

    this.clearFallVisuals(true);
    this.setLocomotionMode(this.locomotionMode);

    this.posX = gate.rejectX;
    this.posZ = gate.rejectZ;
    this.posY = this.getTerrainHeight(this.posX, this.posZ);
    this.velY = 0;
    this.isAirborne = false;
    this.airTime = 0;
    this.heading = gate.rejectHeading;
    this.speed = 42;
    this.syncVelocityFromSpeed();
    this.suspOffset = 0;
    this.suspVel = 0;
    this.bodyPitch = 0;
    this.bodyRoll = 0;
    this.driftAngle = 0;
    this.isDrifting = false;
    this.playerTrail = [{ x: this.posX, z: this.posZ }];
    this.playerRoot.rotation.order = 'YXZ';
    this.playerRoot.position.set(this.posX, this.posY, this.posZ);
    this.playerRoot.rotation.y = this.heading;
    this.playerRoot.rotation.x = 0;
  }

  private spawnPoliceSquad() {
    if (this.heatLevel <= 0) return;
    const copCount = this.difficultyConfig.copCount;
    const patrolOffsets: Array<[number, number, 'ns' | 'ew', 1 | -1]> = [
      [0, -46, 'ns', 1],
      [-5.5, 68, 'ns', 1],
      [6.0, -92, 'ns', -1],
      [155, 0, 'ew', 1],
      [-155, 40, 'ew', -1],
      [85, -120, 'ns', 1],
      [-95, 110, 'ew', -1],
      [25, 145, 'ns', -1]
    ];
    for (let i = 0; i < copCount; i++) {
      const { copGroup, beaconRed, beaconBlue } = this.buildPoliceCar();
      const [ox, oz, axis, pSign] = patrolOffsets[i % patrolOffsets.length];
      const safe = this.resolveBuildingCollisions(this.posX + ox, this.posZ + oz, 1.7);
      const laneOffset = (i % 2 === 0 ? -1 : 1) * (3.2 + Math.floor(i / 2) * 2.2);
      const initHeading = axis === 'ns' ? (pSign === 1 ? 0 : Math.PI) : pSign === 1 ? Math.PI / 2 : -Math.PI / 2;
      copGroup.rotation.order = 'YXZ';
      copGroup.position.set(safe.x, this.getTerrainHeight(safe.x, safe.z) + 0.45, safe.z);
      copGroup.rotation.y = initHeading;
      if (this.graphicsQuality === 'ultra') {
        copGroup.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            obj.castShadow = true;
          }
        });
      }
      this.scene.add(copGroup);

      const lightBar = new THREE.PointLight(0xff2244, 0, 26);
      lightBar.position.set(0, 1.5, 0);
      copGroup.add(lightBar);

      this.policeCars.push({
        mesh: copGroup,
        x: safe.x,
        z: safe.z,
        heading: initHeading,
        speed: 44 + i * 3,
        health: 100,
        lightBar,
        beaconMeshRed: beaconRed,
        beaconMeshBlue: beaconBlue,
        strobeTimer: i * 0.35,
        isDestroyed: false,
        spinVel: 0,
        laneOffset,
        aheadTimer: 0,
        patrolAxis: axis,
        patrolSign: pSign
      });
    }
  }

  private buildPedestrianNpc(
    shirtHex: number,
    pantsHex: number,
    hairHex: number
  ): { group: THREE.Group; leftLeg: THREE.Group; rightLeg: THREE.Group } {
    const group = new THREE.Group();
    const shirtMat = new THREE.MeshStandardMaterial({ color: shirtHex, roughness: 0.78 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: pantsHex, roughness: 0.85 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xd99b72, roughness: 0.72 });
    const hairMat = new THREE.MeshStandardMaterial({ color: hairHex, roughness: 0.9 });
    const shoeMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.7 });

    const leftLeg = new THREE.Group();
    leftLeg.position.set(-0.1, 0.76, 0);
    const legLMesh = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.64, 0.14), pantsMat);
    legLMesh.position.y = -0.32;
    const shoeL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.22), shoeMat);
    shoeL.position.set(0, -0.68, 0.04);
    leftLeg.add(legLMesh, shoeL);

    const rightLeg = new THREE.Group();
    rightLeg.position.set(0.1, 0.76, 0);
    const legRMesh = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.64, 0.14), pantsMat);
    legRMesh.position.y = -0.32;
    const shoeR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.22), shoeMat);
    shoeR.position.set(0, -0.68, 0.04);
    rightLeg.add(legRMesh, shoeR);

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.56, 0.22), shirtMat);
    torso.position.set(0, 1.06, 0);
    const armL = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.48, 0.12), shirtMat);
    armL.position.set(-0.27, 1.04, 0);
    const armR = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.48, 0.12), shirtMat);
    armR.position.set(0.27, 1.04, 0);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.145, 10, 10), skinMat);
    head.position.set(0, 1.5, 0);
    const hair = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.12, 0.26), hairMat);
    hair.position.set(0, 1.6, -0.01);

    group.add(leftLeg, rightLeg, torso, armL, armR, head, hair);
    return { group, leftLeg, rightLeg };
  }

  private buildTrafficCar(bodyHex: number): THREE.Group {
    const car = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({ color: bodyHex, metalness: 0.45, roughness: 0.35 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.8, roughness: 0.15 });
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.85 });
    const rimMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.7, roughness: 0.3 });

    const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.58, 4.15), bodyMat);
    chassis.position.y = 0.5;
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.52, 2.05), glassMat);
    cabin.position.set(0, 0.98, -0.15);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.08, 1.85), bodyMat);
    roof.position.set(0, 1.26, -0.15);

    const hlMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    const tlMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
    const hl = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.14, 0.08), hlMat);
    hl.position.set(0, 0.54, 2.08);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.14, 0.08), tlMat);
    tl.position.set(0, 0.56, -2.08);

    const wheelCoords: Array<[number, number]> = [
      [-1.02, 1.26],
      [1.02, 1.26],
      [-1.02, -1.26],
      [1.02, -1.26]
    ];
    for (const [wx, wz] of wheelCoords) {
      const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.28, 12), tireMat);
      tire.rotation.z = Math.PI / 2;
      tire.position.set(wx, 0.34, wz);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.3, 8), rimMat);
      hub.rotation.z = Math.PI / 2;
      hub.position.set(wx, 0.34, wz);
      car.add(tire, hub);
    }

    car.add(chassis, cabin, roof, hl, tl);
    return car;
  }

  private spawnWorldNpcs() {
    const shirtPalette = [0xd4d4d8, 0x3f3f46, 0x92400e, 0x1e3a5f, 0x365314, 0x713f12, 0x991b1b, 0x52525b];
    const pantsPalette = [0x18181b, 0x27272a, 0x334155, 0x44403c];
    const hairPalette = [0x1c1917, 0x451a03, 0x78350f, 0x52525b];

    const addPedestrian = (
      x: number,
      z: number,
      dirX: number,
      dirZ: number,
      walkRange: number,
      walkSpeed: number,
      kind: 'sidewalk_walk' | 'idle_corner' | 'crosswalk',
      idx: number
    ) => {
      const { group, leftLeg, rightLeg } = this.buildPedestrianNpc(
        shirtPalette[idx % shirtPalette.length],
        pantsPalette[idx % pantsPalette.length],
        hairPalette[idx % hairPalette.length]
      );
      const y = this.getTerrainHeight(x, z);
      group.position.set(x, y, z);
      group.rotation.y = Math.atan2(dirX, dirZ);
      this.scene.add(group);
      this.pedestrianNpcs.push({
        group,
        leftLeg,
        rightLeg,
        x,
        z,
        homeX: x,
        homeZ: z,
        dirX,
        dirZ,
        walkRange,
        walkSpeed,
        phase: (idx * 0.7) % (Math.PI * 2),
        kind,
        scatterVx: 0,
        scatterVz: 0,
        bumpTimer: 0
      });
    };

    const pedCandidates: Array<{
      x: number;
      z: number;
      dirX: number;
      dirZ: number;
      walkRange: number;
      walkSpeed: number;
      kind: 'sidewalk_walk' | 'idle_corner' | 'crosswalk';
    }> = [];

    // Sidewalk & corner pedestrians along urban blocks in The Jounnte, The Chamed & The Laymed
    for (let i = 0; i < this.activeBlocks.length; i++) {
      const b = this.activeBlocks[i];
      const isPopulatedBlock =
        b.biome === 'city' ||
        (b.biome === 'forest' && b.maxZ < -700) ||
        (b.biome === 'desert' && b.isAlleyQuarter);
      if (!isPopulatedBlock) continue;

      const midZ = (b.minZ + b.maxZ) / 2;
      const walkSpan = Math.min(28, Math.max(8, (b.maxZ - b.minZ) * 0.36));
      pedCandidates.push({
        x: i % 2 === 0 ? b.minX - 2.2 : b.maxX + 2.2,
        z: midZ,
        dirX: 0,
        dirZ: 1,
        walkRange: walkSpan,
        walkSpeed: 1.55 + (i % 3) * 0.18,
        kind: 'sidewalk_walk'
      });

      if (i % 2 === 1) {
        pedCandidates.push({
          x: b.maxX + 2.2,
          z: midZ + 4,
          dirX: 0,
          dirZ: -1,
          walkRange: walkSpan * 0.85,
          walkSpeed: 1.45,
          kind: 'sidewalk_walk'
        });
      }

      pedCandidates.push({
        x: b.minX - 2.3,
        z: b.minZ - 2.3,
        dirX: 1,
        dirZ: 0,
        walkRange: 0,
        walkSpeed: 0,
        kind: 'idle_corner'
      });

      if (i % 3 === 0) {
        pedCandidates.push({
          x: b.maxX + 2.3,
          z: b.maxZ + 2.3,
          dirX: -1,
          dirZ: 0,
          walkRange: 0,
          walkSpeed: 0,
          kind: 'idle_corner'
        });
      }
    }

    // Exterior crowds near accessible stores, clubs, parking & safehouses
    for (let i = 0; i < ACCESSIBLE_LOCATIONS.length; i++) {
      const loc = ACCESSIBLE_LOCATIONS[i];
      pedCandidates.push({
        x: loc.entryX + (i % 2 === 0 ? 4.2 : -4.2),
        z: loc.entryZ + 2.5,
        dirX: i % 2 === 0 ? -1 : 1,
        dirZ: 0,
        walkRange: 8,
        walkSpeed: 1.4,
        kind: 'sidewalk_walk'
      });
    }

    // Crosswalk & avenue pedestrians across all 3 expanded territories
    const crosswalkSpots: Array<[number, number, number, number]> = [
      [1200, 1014, 1, 0],
      [1200, 1174, 1, 0],
      [1200, 894, 1, 0],
      [1200, 1320, 1, 0],
      [1200, 1480, 1, 0],
      [1360, 1000, 0, 1],
      [1360, 1160, 0, 1],
      [1040, 1160, 0, 1],
      [1520, 1174, 1, 0],
      [1520, 1000, 0, 1],
      [1680, 1020, 0, 1],
      [880, 734, 1, 0],
      [880, 960, 0, 1],
      [895, 420, 0, 1],
      [910, 500, 0, -1],
      [200, 334, 1, 0],
      [200, 520, 0, 1],
      [40, -866, 1, 0],
      [40, -680, 0, 1],
      [-140, -880, 1, 0],
      [-1320, -1086, 1, 0],
      [-1320, -880, 0, 1],
      [-1500, -886, 1, 0],
      [-1500, -1100, 0, 1],
      [-1140, -900, 1, 0]
    ];
    for (const [cx, cz, dx, dz] of crosswalkSpots) {
      pedCandidates.push({
        x: cx,
        z: cz,
        dirX: dx,
        dirZ: dz,
        walkRange: 12,
        walkSpeed: 1.75,
        kind: 'crosswalk'
      });
    }

    const pedFactor = this.difficultyConfig.npcPedFactor;
    const pedTargetCount = Math.max(4, Math.round(pedCandidates.length * pedFactor));
    let pIdx = 0;
    for (let i = 0; i < pedTargetCount; i++) {
      const base = pedCandidates[i % pedCandidates.length];
      const pass = Math.floor(i / pedCandidates.length);
      const jitterX = pass === 0 ? 0 : ((i % 3) - 1) * 2.1;
      const jitterZ = pass === 0 ? 0 : (((i + 1) % 3) - 1) * 2.1;
      addPedestrian(
        base.x + jitterX,
        base.z + jitterZ,
        base.dirX,
        base.dirZ,
        base.walkRange,
        base.walkSpeed,
        base.kind,
        pIdx++
      );
    }

    // Civilian Traffic Cars scaled by difficulty (0 cars on Profissional = pedestrians only!)
    const carFactor = this.difficultyConfig.npcCarFactor;
    if (carFactor > 0) {
      const carPalette = [0x71717a, 0xd4d4d8, 0x3f3f46, 0x7f1d1d, 0x1e3a5f, 0x78350f, 0x365314, 0x27272a];
      const trafficRoutes: Array<{ axis: 'ns' | 'ew'; fixed: number; min: number; max: number; dir: 1 | -1; speed: number }> = [
        // The Jounnte (bounded to smoothly ramped avenues & mountain roads)
        { axis: 'ns', fixed: 1200, min: 400, max: 1680, dir: 1, speed: 46 },
        { axis: 'ns', fixed: 1200, min: 400, max: 1680, dir: -1, speed: 42 },
        { axis: 'ns', fixed: 1360, min: 400, max: 1240, dir: 1, speed: 50 },
        { axis: 'ns', fixed: 1360, min: 400, max: 1240, dir: -1, speed: 47 },
        { axis: 'ns', fixed: 1520, min: 400, max: 1680, dir: -1, speed: 44 },
        { axis: 'ns', fixed: 1520, min: 400, max: 1680, dir: 1, speed: 49 },
        { axis: 'ns', fixed: 1680, min: 400, max: 1680, dir: -1, speed: 45 },
        { axis: 'ns', fixed: 1040, min: 1380, max: 1680, dir: 1, speed: 48 },
        { axis: 'ns', fixed: 880, min: 760, max: 1320, dir: -1, speed: 40 },
        { axis: 'ns', fixed: 880, min: 760, max: 1320, dir: 1, speed: 43 },
        { axis: 'ew', fixed: 1000, min: 1120, max: 1690, dir: 1, speed: 48 },
        { axis: 'ew', fixed: 1000, min: 1120, max: 1690, dir: -1, speed: 46 },
        { axis: 'ew', fixed: 1160, min: 780, max: 1690, dir: -1, speed: 45 },
        { axis: 'ew', fixed: 1160, min: 780, max: 1690, dir: 1, speed: 50 },
        { axis: 'ew', fixed: 1320, min: 1080, max: 1690, dir: -1, speed: 44 },
        { axis: 'ew', fixed: 1480, min: 1080, max: 1690, dir: 1, speed: 44 },
        { axis: 'ew', fixed: 1640, min: 1080, max: 1690, dir: -1, speed: 42 },
        { axis: 'ew', fixed: 880, min: 760, max: 1690, dir: -1, speed: 52 },
        { axis: 'ew', fixed: 720, min: 1060, max: 1690, dir: 1, speed: 42 },
        { axis: 'ew', fixed: 560, min: 1080, max: 1690, dir: -1, speed: 45 },
        // The Chamed
        { axis: 'ns', fixed: 360, min: -880, max: 1080, dir: -1, speed: 48 },
        { axis: 'ns', fixed: 200, min: -1400, max: 1080, dir: 1, speed: 54 },
        { axis: 'ns', fixed: 200, min: -1400, max: 1080, dir: -1, speed: 48 },
        { axis: 'ns', fixed: 40, min: -1400, max: 1080, dir: 1, speed: 46 },
        { axis: 'ns', fixed: 40, min: -1400, max: 1080, dir: -1, speed: 49 },
        { axis: 'ns', fixed: -140, min: -1400, max: 1080, dir: -1, speed: 50 },
        { axis: 'ns', fixed: -140, min: -1400, max: 1080, dir: 1, speed: 47 },
        { axis: 'ew', fixed: 880, min: -1020, max: 380, dir: 1, speed: 56 },
        { axis: 'ew', fixed: 880, min: -1020, max: 380, dir: -1, speed: 52 },
        { axis: 'ew', fixed: 520, min: -180, max: 380, dir: -1, speed: 45 },
        { axis: 'ew', fixed: 320, min: -180, max: 380, dir: 1, speed: 44 },
        { axis: 'ew', fixed: -80, min: -180, max: 380, dir: -1, speed: 46 },
        { axis: 'ew', fixed: -680, min: -180, max: 380, dir: 1, speed: 48 },
        { axis: 'ew', fixed: -880, min: -180, max: 380, dir: -1, speed: 45 },
        { axis: 'ew', fixed: -1280, min: -1700, max: 200, dir: 1, speed: 58 },
        // The Laymed
        { axis: 'ns', fixed: -1680, min: -1700, max: -660, dir: -1, speed: 46 },
        { axis: 'ns', fixed: -1500, min: -1700, max: -660, dir: 1, speed: 52 },
        { axis: 'ns', fixed: -1500, min: -1700, max: -660, dir: -1, speed: 48 },
        { axis: 'ns', fixed: -1320, min: -1700, max: -660, dir: 1, speed: 48 },
        { axis: 'ns', fixed: -1320, min: -1700, max: -660, dir: -1, speed: 46 },
        { axis: 'ns', fixed: -1140, min: -1700, max: -660, dir: 1, speed: 50 },
        { axis: 'ew', fixed: -1500, min: -1720, max: 1120, dir: -1, speed: 60 },
        { axis: 'ew', fixed: -1100, min: -1720, max: -1080, dir: 1, speed: 45 },
        { axis: 'ew', fixed: -900, min: -1720, max: -1080, dir: -1, speed: 42 },
        { axis: 'ew', fixed: -700, min: -1720, max: -1080, dir: 1, speed: 44 }
      ];

      const carTargetCount = Math.max(1, Math.round(trafficRoutes.length * carFactor));
      for (let i = 0; i < carTargetCount; i++) {
        const route = trafficRoutes[i % trafficRoutes.length];
        const pass = Math.floor(i / trafficRoutes.length);
        const mesh = this.buildTrafficCar(carPalette[i % carPalette.length]);
        const laneOffset = route.dir * 5.6;
        const span = route.max - route.min;
        const progress = (((i * 0.31 + 0.18 + pass * 0.47) % 0.88) + 0.05) * span;
        const x = route.axis === 'ns' ? route.fixed + laneOffset : route.min + progress;
        const z = route.axis === 'ns' ? route.min + progress : route.fixed - laneOffset;
        const heading =
          route.axis === 'ns'
            ? route.dir === 1
              ? 0
              : Math.PI
            : route.dir === 1
            ? Math.PI / 2
            : -Math.PI / 2;

        mesh.rotation.order = 'YXZ';
        mesh.position.set(x, this.getTerrainHeight(x, z), z);
        mesh.rotation.y = heading;
        this.scene.add(mesh);

        this.trafficNpcs.push({
          mesh,
          x,
          z,
          heading,
          speed: route.speed,
          baseSpeed: route.speed,
          axis: route.axis,
          fixedCoord: route.fixed,
          minBound: route.min,
          maxBound: route.max,
          dir: route.dir,
          yieldTimer: 0
        });
      }
    }
  }

  private updateWorldNpcs(delta: number) {
    const playerSpeedAbs = Math.abs(this.speed);

    // 1. Pedestrians along sidewalks & crosswalks
    for (let i = 0; i < this.pedestrianNpcs.length; i++) {
      const npc = this.pedestrianNpcs[i];
      const dx = this.posX - npc.x;
      const dz = this.posZ - npc.z;
      const distSq = dx * dx + dz * dz;
      if (distSq > 320 * 320) continue;

      if (npc.bumpTimer > 0) {
        npc.bumpTimer = Math.max(0, npc.bumpTimer - delta);
        npc.x += npc.scatterVx * delta;
        npc.z += npc.scatterVz * delta;
        npc.scatterVx *= Math.pow(0.88, delta * 60);
        npc.scatterVz *= Math.pow(0.88, delta * 60);
      } else if (npc.kind !== 'idle_corner' && npc.walkRange > 0) {
        // Slightly hesitate if a fast player approaches a crosswalk
        const isCrossingNearPlayer = npc.kind === 'crosswalk' && distSq < 64 && playerSpeedAbs > 30;
        const moveSpd = isCrossingNearPlayer ? npc.walkSpeed * 0.35 : npc.walkSpeed;
        npc.x += npc.dirX * moveSpd * delta;
        npc.z += npc.dirZ * moveSpd * delta;

        const offset = (npc.x - npc.homeX) * npc.dirX + (npc.z - npc.homeZ) * npc.dirZ;
        if (Math.abs(offset) > npc.walkRange) {
          npc.dirX = -npc.dirX;
          npc.dirZ = -npc.dirZ;
        }
        npc.phase += delta * (moveSpd * 3.8);
      }

      // Subtle collision / bump with player
      const dist = Math.sqrt(distSq);
      const hitDist = this.collisionRadius + 0.55;
      if (dist < hitDist && dist > 0.001) {
        const nx = (npc.x - this.posX) / dist;
        const nz = (npc.z - this.posZ) / dist;
        const push = hitDist - dist + 0.35;
        npc.x += nx * push;
        npc.z += nz * push;
        npc.scatterVx = nx * Math.max(4, Math.min(12, playerSpeedAbs * 0.2));
        npc.scatterVz = nz * Math.max(4, Math.min(12, playerSpeedAbs * 0.2));
        npc.bumpTimer = 1.4;
        if (playerSpeedAbs > 16) {
          this.scalePlayerSpeed(0.92);
        }
      }

      const safe = this.resolveBuildingCollisions(npc.x, npc.z, 0.4);
      npc.x = safe.x;
      npc.z = safe.z;
      const gy = this.getTerrainHeight(npc.x, npc.z);
      npc.group.position.set(npc.x, gy, npc.z);

      if (npc.kind !== 'idle_corner') {
        npc.group.rotation.y = Math.atan2(npc.dirX, npc.dirZ);
        const swing = Math.sin(npc.phase) * 0.45;
        npc.leftLeg.rotation.x = swing;
        npc.rightLeg.rotation.x = -swing;
      } else {
        npc.leftLeg.rotation.x = 0;
        npc.rightLeg.rotation.x = 0;
      }
    }

    // 2. Civilian Traffic Cars cruising lanes
    for (let i = 0; i < this.trafficNpcs.length; i++) {
      const car = this.trafficNpcs[i];
      const dx = this.posX - car.x;
      const dz = this.posZ - car.z;
      const distSq = dx * dx + dz * dz;
      if (distSq > 480 * 480) continue;

      if (car.yieldTimer > 0) {
        car.yieldTimer = Math.max(0, car.yieldTimer - delta);
      }

      const fwdX = Math.sin(car.heading);
      const fwdZ = Math.cos(car.heading);
      const dist = Math.sqrt(distSq);

      // Slow down subtly if player is right in front of the NPC lane
      const playerAheadDot = dx * fwdX + dz * fwdZ;
      const lateralOffset = Math.abs(dx * fwdZ - dz * fwdX);
      const shouldYield =
        car.yieldTimer > 0 || (playerAheadDot > 0 && playerAheadDot < 15 && lateralOffset < 3.4);

      const desiredSpeed = shouldYield ? 0 : car.baseSpeed;
      car.speed += (desiredSpeed - car.speed) * Math.min(1, delta * 3.8);

      car.x += fwdX * (car.speed / 3.6) * delta;
      car.z += fwdZ * (car.speed / 3.6) * delta;

      // Turn around cleanly at avenue bounds
      if (car.axis === 'ns') {
        if (car.z > car.maxBound) {
          car.z = car.maxBound;
          car.dir = -1;
          car.heading = Math.PI;
          car.x = car.fixedCoord + car.dir * 5.6;
        } else if (car.z < car.minBound) {
          car.z = car.minBound;
          car.dir = 1;
          car.heading = 0;
          car.x = car.fixedCoord + car.dir * 5.6;
        }
      } else {
        if (car.x > car.maxBound) {
          car.x = car.maxBound;
          car.dir = -1;
          car.heading = -Math.PI / 2;
          car.z = car.fixedCoord - car.dir * 5.6;
        } else if (car.x < car.minBound) {
          car.x = car.minBound;
          car.dir = 1;
          car.heading = Math.PI / 2;
          car.z = car.fixedCoord - car.dir * 5.6;
        }
      }

      // Subtle traffic collision with player
      const minSep = this.collisionRadius + 1.55;
      if (dist < minSep && dist > 0.001) {
        const pushX = (this.posX - car.x) / dist;
        const pushZ = (this.posZ - car.z) / dist;
        const overlap = minSep - dist + 0.25;
        this.posX += pushX * overlap * 0.65;
        this.posZ += pushZ * overlap * 0.65;
        car.x -= pushX * overlap * 0.35;
        car.z -= pushZ * overlap * 0.35;
        car.yieldTimer = 1.8;
        if (playerSpeedAbs > 22) {
          this.scalePlayerSpeed(0.78);
          audioEngine.playImpactSound();
          if (playerSpeedAbs > 58 && this.crashDamageCooldown <= 0) {
            const armorScale = 1 + (this.armorLevel - 1) * 0.12;
            const dmg = Math.round(Math.min(14, (playerSpeedAbs - 48) * 0.11) / armorScale);
            this.playerHealth = Math.max(0, this.playerHealth - dmg);
            this.crashDamageCooldown = 0.6;
          }
        }
      }

      const gy = this.getTerrainHeight(car.x, car.z);
      const gyAhead = this.getTerrainHeight(car.x + fwdX * 2.0, car.z + fwdZ * 2.0);
      const gyBehind = this.getTerrainHeight(car.x - fwdX * 2.0, car.z - fwdZ * 2.0);
      const pitch = -Math.atan2(gyAhead - gyBehind, 4.0);
      car.mesh.position.set(car.x, gy, car.z);
      car.mesh.rotation.y = car.heading;
      car.mesh.rotation.x = pitch;
    }
  }

  private buildPoliceCar(): { copGroup: THREE.Group; beaconRed: THREE.Mesh; beaconBlue: THREE.Mesh } {
    const cop = new THREE.Group();

    const body = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 0.62, 4.55),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.3, metalness: 0.5 })
    );
    body.position.y = 0.52;
    cop.add(body);

    const door = new THREE.Mesh(
      new THREE.BoxGeometry(2.26, 0.48, 1.9),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25 })
    );
    door.position.set(0, 0.54, 0);
    cop.add(door);

    const cab = new THREE.Mesh(
      new THREE.BoxGeometry(1.7, 0.54, 2.3),
      new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.2 })
    );
    cab.position.set(0, 0.98, -0.2);
    cop.add(cab);

    const beaconRed = new THREE.Mesh(
      new THREE.BoxGeometry(0.75, 0.18, 0.36),
      new THREE.MeshBasicMaterial({ color: 0xff1133 })
    );
    beaconRed.position.set(-0.38, 1.38, -0.2);
    const beaconBlue = new THREE.Mesh(
      new THREE.BoxGeometry(0.75, 0.18, 0.36),
      new THREE.MeshBasicMaterial({ color: 0x0ea5e9 })
    );
    beaconBlue.position.set(0.38, 1.38, -0.2);
    cop.add(beaconRed, beaconBlue);

    const hlMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    const hlL = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.15, 0.1), hlMat);
    hlL.position.set(-0.75, 0.55, 2.28);
    const hlR = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.15, 0.1), hlMat);
    hlR.position.set(0.75, 0.55, 2.28);
    cop.add(hlL, hlR);

    const wFL = this.createWheelGroup();
    wFL.position.set(-1.14, 0.36, 1.35);
    const wFR = this.createWheelGroup();
    wFR.position.set(1.14, 0.36, 1.35);
    const wRL = this.createWheelGroup();
    wRL.position.set(-1.14, 0.36, -1.35);
    const wRR = this.createWheelGroup();
    wRR.position.set(1.14, 0.36, -1.35);
    cop.add(wFL, wFR, wRL, wRR);

    return { copGroup: cop, beaconRed, beaconBlue };
  }

  private clampToDrivableAtlas(x: number, z: number, radius: number): { x: number; z: number; collided: boolean } {
    // Check if inside any Atlas land zone or bridge with radius clearance
    for (let i = 0; i < ATLAS_DRIVABLE_ZONES.length; i++) {
      const zone = ATLAS_DRIVABLE_ZONES[i];
      if (
        x >= zone.minX + radius &&
        x <= zone.maxX - radius &&
        z >= zone.minZ + radius &&
        z <= zone.maxZ - radius
      ) {
        return { x, z, collided: false };
      }
    }

    // Clamp to nearest valid point across all drivable Atlas zones (seamless bridges + landmass coastlines)
    let bestX = x;
    let bestZ = z;
    let bestDistSq = Infinity;
    for (let i = 0; i < ATLAS_DRIVABLE_ZONES.length; i++) {
      const zone = ATLAS_DRIVABLE_ZONES[i];
      const cx = Math.max(zone.minX + radius, Math.min(zone.maxX - radius, x));
      const cz = Math.max(zone.minZ + radius, Math.min(zone.maxZ - radius, z));
      const dSq = (cx - x) * (cx - x) + (cz - z) * (cz - z);
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        bestX = cx;
        bestZ = cz;
      }
    }
    return { x: bestX, z: bestZ, collided: bestDistSq > 0.0001 };
  }

  private resolveBuildingCollisions(
    x: number,
    z: number,
    radius: number,
    currentY?: number,
    isPlayerImpact = false
  ): { x: number; z: number; collided: boolean } {
    const surface = this.clampToDrivableAtlas(x, z, radius);
    let outX = surface.x;
    let outZ = surface.z;
    let collided = surface.collided;

    // Check destructible front walls first when driven by the player
    if (isPlayerImpact) {
      for (let d = 0; d < this.destructibleBuildings.length; d++) {
        const db = this.destructibleBuildings[d];
        if (db.isDestroyed) continue;
        const b = db.doorCollider;
        if (
          outX > b.minX - radius &&
          outX < b.maxX + radius &&
          outZ > b.minZ - radius &&
          outZ < b.maxZ + radius
        ) {
          if (Math.abs(this.speed) >= 42 || this.isNitroActive || db.hits >= 1) {
            this.destroyBuildingWall(db);
            this.scalePlayerSpeed(0.86);
          } else {
            db.hits += 1;
            audioEngine.playImpactSound();
          }
        }
      }
    }

    for (let i = 0; i < this.activeBlocks.length; i++) {
      const b = this.activeBlocks[i];
      if (currentY !== undefined && b.topY !== undefined && currentY >= b.topY - 0.65) {
        continue;
      }
      if (
        outX > b.minX - radius &&
        outX < b.maxX + radius &&
        outZ > b.minZ - radius &&
        outZ < b.maxZ + radius
      ) {
        const penLeft = outX - (b.minX - radius);
        const penRight = b.maxX + radius - outX;
        const penBottom = outZ - (b.minZ - radius);
        const penTop = b.maxZ + radius - outZ;
        const minPen = Math.min(penLeft, penRight, penBottom, penTop);

        if (minPen === penLeft) outX = b.minX - radius;
        else if (minPen === penRight) outX = b.maxX + radius;
        else if (minPen === penBottom) outZ = b.minZ - radius;
        else outZ = b.maxZ + radius;

        collided = true;
      }
    }

    return { x: outX, z: outZ, collided };
  }

  private getDrivableSurfaceHeight(x: number, z: number, currentY: number): number {
    let ground = this.getTerrainHeight(x, z);
    let touchedRamp: string | null = null;

    for (let i = 0; i < ACCESSIBLE_LOCATIONS.length; i++) {
      const loc = ACCESSIBLE_LOCATIONS[i];
      const r = loc.rampSpec;
      if (!r) continue;
      if (x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ) {
        const tRaw = r.dirZ > 0 ? (z - r.startZ) / (r.endZ - r.startZ) : (r.startZ - z) / (r.startZ - r.endZ);
        const t = Math.max(0, Math.min(1, tRaw));
        const rampBase = this.getTerrainHeight(x, r.startZ);
        const rampY = rampBase + t * r.maxHeight;
        if (currentY >= rampBase - 0.9 && rampY >= ground - 0.2) {
          ground = Math.max(ground, rampY);
          touchedRamp = loc.id;
        }
      }
    }
    if (touchedRamp) {
      this.activeRampLocId = touchedRamp;
      this.lastRampContactMs = performance.now();
    }

    for (let i = 0; i < this.activeBlocks.length; i++) {
      const b = this.activeBlocks[i];
      if (
        b.biome === 'city' &&
        b.topY !== undefined &&
        currentY >= b.topY - 1.4 &&
        x >= b.minX &&
        x <= b.maxX &&
        z >= b.minZ &&
        z <= b.maxZ
      ) {
        ground = Math.max(ground, b.topY);
      }
    }
    return ground;
  }

  private isPointInsideBuilding(x: number, z: number, pad = 1.0): boolean {
    let onSurface = false;
    for (let i = 0; i < ATLAS_DRIVABLE_ZONES.length; i++) {
      const zRect = ATLAS_DRIVABLE_ZONES[i];
      if (x >= zRect.minX && x <= zRect.maxX && z >= zRect.minZ && z <= zRect.maxZ) {
        onSurface = true;
        break;
      }
    }
    if (!onSurface) return true;

    for (let i = 0; i < this.activeBlocks.length; i++) {
      const b = this.activeBlocks[i];
      if (x >= b.minX - pad && x <= b.maxX + pad && z >= b.minZ - pad && z <= b.maxZ + pad) {
        return true;
      }
    }
    return false;
  }

  private checkLineOfSightBlocked(x1: number, z1: number, x2: number, z2: number): boolean {
    const steps = 6;
    for (let s = 1; s < steps; s++) {
      const t = s / steps;
      const sx = x1 + (x2 - x1) * t;
      const sz = z1 + (z2 - z1) * t;
      if (this.isPointInsideBuilding(sx, sz, -0.5)) {
        return true;
      }
    }
    return false;
  }

  private updateZoneAndSoundscape() {
    let env: CityEnvironment = 'intersection';
    let zoneName = 'Bairro Comercial';

    // Check if on an interconnecting bridge across expanded Atlas
    const onNorthBridge = this.posX >= 360 && this.posX <= 760 && this.posZ >= 858 && this.posZ <= 902;
    const onDesertBridge = this.posX >= -1120 && this.posX <= -680 && this.posZ >= -1302 && this.posZ <= -1258;
    const onCoastBridge = this.posZ <= -1475 || (this.posX >= 1178 && this.posX <= 1222 && this.posZ < 320);

    if (onNorthBridge) {
      env = 'highway';
      zoneName = 'Ponte da Fronteira (The Jounnte ⇄ The Chamed)';
    } else if (onDesertBridge) {
      env = 'highway';
      zoneName = 'Ponte do Deserto (The Chamed ⇄ The Laymed)';
    } else if (onCoastBridge) {
      env = 'highway';
      zoneName = 'Ponte Costeira (The Jounnte ⇄ The Laymed)';
    } else if (this.mapId === 'the_laymed') {
      if (this.posZ < -1080) {
        env = 'highway';
        zoneName = 'Vales de Areia (The Laymed)';
      } else {
        env = 'intersection';
        zoneName = 'Bairros Pequenos (The Laymed)';
      }
    } else if (this.mapId === 'the_chamed') {
      if (this.posZ > 680) {
        env = 'highway';
        zoneName = 'Avenida Principal (The Chamed)';
      } else if (this.posX > 280) {
        env = 'highway';
        zoneName = 'Fronteira Principal (Floresta)';
      } else if (this.posZ < -1080) {
        env = 'rain';
        zoneName = 'Bairro Industrial (Chuva)';
      } else if (this.posZ < -720) {
        env = 'intersection';
        zoneName = 'Bairro Residencial (The Chamed)';
      } else {
        env = 'highway';
        zoneName = 'Bosque das Árvores (The Chamed)';
      }
    } else {
      // Mapa 1: The Jounnte (Cidade)
      if (this.isAirborne && this.airTime > 0.35) {
        env = 'highway';
        zoneName = 'Voo Livre · Sobre The Jounnte';
      } else if (this.posX > 1280 && this.posZ > 1280 && this.posY > 28) {
        env = 'highway';
        zoneName = 'Monte Alta Vista (Pico 44m)';
      } else if (this.posX < 1090 && this.posZ > 950 && this.posY > 22) {
        env = 'highway';
        zoneName = 'Pico The Lained (Mirante 34m)';
      } else if (this.posX > 1330 && this.posZ < 830 && this.posY > 18) {
        env = 'highway';
        zoneName = 'Morro das Docas (26m)';
      } else if (this.posX < 1070 && this.posZ < 800) {
        env = 'highway';
        zoneName = 'Praia • Orla Litorânea';
      } else if (this.posZ < 700) {
        env = 'rain';
        zoneName = 'Bairro Industrial (Chuva)';
      } else if (this.posX < 1080) {
        env = 'intersection';
        zoneName = 'The Lained • Setor Leste';
      } else if (this.posZ > 1280) {
        env = 'intersection';
        zoneName = 'Bairro Comercial (The Jounnte)';
      } else {
        env = 'intersection';
        zoneName = 'Bairro Residencial (The Jounnte)';
      }
    }

    this.currentEnvironment = env;
    this.currentZoneName = zoneName;
    audioEngine.updateCitySoundscape(env, this.speed);
  }

  private handleKeyDown = (e: KeyboardEvent) => {
    switch (e.code) {
      case 'KeyW':
      case 'ArrowUp':
        this.inputThrottle = 1;
        break;
      case 'KeyS':
      case 'ArrowDown':
        this.inputBrake = 1;
        break;
      case 'KeyA':
      case 'ArrowLeft':
        this.inputSteer = 1;
        break;
      case 'KeyD':
      case 'ArrowRight':
        this.inputSteer = -1;
        break;
      case 'Space':
        this.inputHandbrake = true;
        break;
      case 'ShiftLeft':
      case 'ShiftRight':
        this.inputNitro = true;
        break;
      case 'KeyC':
        this.cameraMode = this.cameraMode === 'chase' ? 'hood' : 'chase';
        break;
      case 'KeyR':
        if (!this.insideLocationId) this.resetCarPosition();
        break;
      case 'KeyE':
        if (
          !this.insideLocationId &&
          !this.activeBorderPrompt &&
          this.nearbyLocation &&
          performance.now() >= this.locationCooldownUntil
        ) {
          const targetId = this.nearbyLocation.id;
          this.enterLocation(targetId);
          this.onEnterLocationCallback?.(targetId);
        }
        break;
      case 'KeyF':
        if (!this.insideLocationId && !this.isFallen) {
          this.interactContextualVehicle();
        }
        break;
      case 'KeyP':
        this.togglePhotoMode();
        break;
    }
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    switch (e.code) {
      case 'KeyW':
      case 'ArrowUp':
        this.inputThrottle = 0;
        break;
      case 'KeyS':
      case 'ArrowDown':
        this.inputBrake = 0;
        break;
      case 'KeyA':
      case 'ArrowLeft':
      case 'KeyD':
      case 'ArrowRight':
        this.inputSteer = 0;
        break;
      case 'Space':
        this.inputHandbrake = false;
        break;
      case 'ShiftLeft':
      case 'ShiftRight':
        this.inputNitro = false;
        break;
    }
  };

  private handleDeviceOrientation = (e: DeviceOrientationEvent) => {
    if (!this.gyroEnabled || e.gamma === null) return;
    const tilt = Math.max(-45, Math.min(45, e.gamma)) * (this.gyroSensitivity / 45);
    this.inputSteer = -tilt;
  };

  public setGyroEnabled(enabled: boolean) {
    this.gyroEnabled = enabled;
  }

  public setGyroSensitivity(sens: number) {
    this.gyroSensitivity = sens;
  }

  private resetCarPosition() {
    this.clearFallVisuals(true);
    this.setLocomotionMode(this.locomotionMode);
    const spawn = getMapSpawnPoint(this.mapId);
    this.posX = spawn.x;
    this.posZ = spawn.z;
    this.posY = this.getTerrainHeight(this.posX, this.posZ);
    this.velY = 0;
    this.isAirborne = false;
    this.airTime = 0;
    this.heading = spawn.heading;
    this.speed = 35;
    this.syncVelocityFromSpeed();
    this.suspOffset = 0;
    this.suspVel = 0;
    this.bodyPitch = 0;
    this.bodyRoll = 0;
    this.driftAngle = 0;
    this.isDrifting = false;
    this.playerTrail = [{ x: spawn.x, z: spawn.z }];
    this.playerRoot.rotation.order = 'YXZ';
    this.playerRoot.position.set(this.posX, this.posY, this.posZ);
    this.playerRoot.rotation.x = 0;
    this.policeCars.forEach((cop, i) => {
      if (cop.isDestroyed) return;
      cop.x = spawn.x + cop.laneOffset;
      cop.z = spawn.z - 22 - i * 16;
      cop.heading = spawn.heading;
      cop.speed = 25;
      cop.aheadTimer = 0;
      cop.mesh.position.set(cop.x, this.getTerrainHeight(cop.x, cop.z) + 0.45, cop.z);
    });
  }

  private checkBorderGates(now: number) {
    if (this.activeBorderPrompt || now < this.gateCooldownUntil) return;
    for (let i = 0; i < ATLAS_BORDER_GATES.length; i++) {
      const gate = ATLAS_BORDER_GATES[i];
      if (gate.fromMap !== this.mapId) continue;
      if (Math.hypot(this.posX - gate.x, this.posZ - gate.z) < 13) {
        this.activeBorderPrompt = {
          gateId: gate.id,
          fromMap: gate.fromMap,
          toMap: gate.toMap,
          toMapName: gate.toMapName,
          tollCost: gate.tollCost
        };
        this.speed = 0;
        this.velX = 0;
        this.velZ = 0;
        this.isDrifting = false;
        audioEngine.playPhoneBeep();
        break;
      }
    }
  }

  private animate = (now: number) => {
    if (!this.isRunning) return;
    this.animFrameId = requestAnimationFrame(this.animate);

    const delta = Math.min((now - this.lastTime) / 1000, 0.1);
    this.lastTime = now;

    if (this.isPhotoMode) {
      this.updatePhotoMode(delta);
      this.renderer.render(this.scene, this.camera);
      return;
    }

    this.recordReplaySnapshot(delta);
    this.updateNearbyVehiclePrompts();

    this.updatePhysics(delta);
    this.updateWorldNpcs(delta);
    this.updateDebrisParticles(delta);
    this.updateRemotePeersAndRaceBeacon(delta, now);
    this.checkBorderGates(now);
    this.checkAccessibleLocations(now);
    this.updateZoneAndSoundscape();
    this.updateRainParticles(delta);
    this.updatePolicePursuit(delta);
    this.updateCamera(delta);
    this.updateAudio();

    if (this.keyLight && this.keyLight.castShadow) {
      this.keyLight.position.set(this.posX + 180, 220, this.posZ + 130);
      this.keyLight.target.position.set(this.posX, this.posY, this.posZ);
      this.keyLight.target.updateMatrixWorld();
    }

    this.renderer.render(this.scene, this.camera);
  };

  private checkAccessibleLocations(now: number) {
    const pulse = 1 + Math.sin(now * 0.004) * 0.07;
    for (let i = 0; i < this.locationMarkers.length; i++) {
      const m = this.locationMarkers[i];
      m.ringMesh.scale.set(pulse, pulse, 1);
      m.pillarMesh.rotation.y += 0.015;
    }

    if (this.insideLocationId || this.activeBorderPrompt || this.isBusted || this.hasEscaped || now < this.locationCooldownUntil) {
      this.nearbyLocation = null;
      return;
    }

    let closest: NearbyLocationInfo | null = null;
    let bestDist = 14.5;
    for (let i = 0; i < ACCESSIBLE_LOCATIONS.length; i++) {
      const loc = ACCESSIBLE_LOCATIONS[i];
      const d = Math.hypot(this.posX - loc.entryX, this.posZ - loc.entryZ);
      if (d < bestDist) {
        bestDist = d;
        closest = {
          id: loc.id,
          name: loc.name,
          shortSign: loc.shortSign,
          subtitle: loc.subtitle,
          mapId: loc.mapId,
          type: loc.type,
          distance: Math.round(d),
          x: loc.entryX,
          z: loc.entryZ,
          destructible: loc.destructible,
          isDestroyed: loc.destructible ? this.destroyedBuildingIds.has(loc.id) : undefined
        };
      }
    }
    this.nearbyLocation = closest;
  }

  private triggerVehicleFall() {
    if (this.isFallen) return;
    const mode = this.locomotionMode;
    const impactSpeedKmh = Math.abs(this.speed);
    const isCarHeavyCrash = mode === 'car' && impactSpeedKmh > 52;
    if (mode !== 'motorcycle' && mode !== 'bicycle' && mode !== 'skateboard' && !isCarHeavyCrash) return;

    this.isFallen = true;
    this.fallTimer = mode === 'motorcycle' ? 2.5 : 2.15;
    this.vulnerableTimer = mode === 'motorcycle' ? 7.5 : 6.2;
    this.leanInstability = 0;
    this.isDrifting = false;
    this.isNitroActive = false;
    this.driftAngle = 0;
    this.driftDuration = 0;
    this.driftCombo = 1.0;

    // HP penalty proportional to crash speed and vehicle vulnerability
    const dmgFactor = mode === 'motorcycle' ? 0.22 : mode === 'bicycle' ? 0.36 : 0.44;
    const hpLoss = Math.round(Math.max(12, Math.min(44, impactSpeedKmh * dmgFactor)));
    this.lastFallDamage = hpLoss;
    this.playerHealth = Math.max(0, this.playerHealth - hpLoss);

    const steerSign = Math.sign(this.steerAngle || this.inputSteer || 1);
    const rightX = Math.cos(this.heading);
    const rightZ = -Math.sin(this.heading);

    // Rider tumbles forward with outward roll velocity
    let rawVx = this.velX * 0.78 - rightX * steerSign * 2.4;
    let rawVz = this.velZ * 0.78 - rightZ * steerSign * 2.4;
    const rawMag = Math.hypot(rawVx, rawVz);
    if (rawMag > 32) {
      const capScale = 32 / rawMag;
      rawVx *= capScale;
      rawVz *= capScale;
    }
    this.fallVelX = rawVx;
    this.fallVelZ = rawVz;
    this.tumblePhase = 0;

    // Dropped roofless vehicle skids separately on its side
    this.droppedVehX = this.posX + rightX * steerSign * 0.7;
    this.droppedVehZ = this.posZ + rightZ * steerSign * 0.7;
    this.droppedVehY = this.getTerrainHeight(this.droppedVehX, this.droppedVehZ);
    this.droppedVehHeading = this.heading;
    this.droppedVehVelX = this.velX * 0.92 + rightX * steerSign * 2.8;
    this.droppedVehVelZ = this.velZ * 0.92 + rightZ * steerSign * 2.8;
    this.droppedVehSide = steerSign;

    this.carGroup.visible = false;
    this.motoGroup.visible = false;
    this.bikeGroup.visible = false;
    this.skateGroup.visible = false;
    this.footGroup.visible = true;

    this.droppedMotoGroup.visible = mode === 'motorcycle';
    this.droppedBikeGroup.visible = mode === 'bicycle';
    this.droppedSkateGroup.visible = mode === 'skateboard';

    audioEngine.updateDriftSound(0);
    audioEngine.playImpactSound();
    if (mode === 'skateboard') {
      audioEngine.playSkateTrickSound();
    }
    this.emitTireSmoke();
    this.emitTireSmoke();
  }

  private updateFallTumblePhysics(delta: number) {
    this.fallTimer = Math.max(0, this.fallTimer - delta);
    audioEngine.updateDriftSound(0);
    this.nitroFlames.forEach((f) => (f.visible = false));

    // Rider tumbling & sliding across pavement/terrain
    const riderDecay = Math.pow(0.18, delta);
    this.fallVelX *= riderDecay;
    this.fallVelZ *= riderDecay;
    const nextX = this.posX + this.fallVelX * delta;
    const nextZ = this.posZ + this.fallVelZ * delta;
    const resolved = this.resolveBuildingCollisions(nextX, nextZ, 0.72, this.posY);
    this.posX = resolved.x;
    this.posZ = resolved.z;
    if (resolved.collided) {
      this.fallVelX *= -0.35;
      this.fallVelZ *= -0.35;
    }

    const groundY = this.getDrivableSurfaceHeight(this.posX, this.posZ, this.posY);
    if (this.isAirborne) {
      this.velY -= 19.5 * delta;
      this.posY += this.velY * delta;
      if (this.posY <= groundY) {
        this.posY = groundY;
        this.velY = 0;
        this.isAirborne = false;
      }
    } else {
      this.posY = groundY;
    }

    const slideSpeedMs = Math.hypot(this.fallVelX, this.fallVelZ);
    this.speed = slideSpeedMs * 3.6;
    if (slideSpeedMs > 2.2) {
      this.emitTireSmoke();
    }

    // Animate tumbling body rolling over the street
    this.tumblePhase += delta * (3.8 + slideSpeedMs * 1.25);
    this.playerRoot.rotation.order = 'YXZ';
    this.playerRoot.position.set(this.posX, this.posY, this.posZ);
    this.playerRoot.rotation.y = this.heading + Math.sin(this.tumblePhase * 0.4) * 0.55;
    this.playerRoot.rotation.x = 0;
    if (this.footBodyGroup) {
      this.footBodyGroup.position.y = 0.36 + Math.abs(Math.sin(this.tumblePhase)) * 0.22;
      this.footBodyGroup.rotation.x = this.tumblePhase;
      this.footBodyGroup.rotation.z = Math.sin(this.tumblePhase * 0.7) * 0.65;
    }
    if (this.footLeftLeg) this.footLeftLeg.rotation.x = Math.sin(this.tumblePhase * 1.3) * 0.9;
    if (this.footRightLeg) this.footRightLeg.rotation.x = -Math.sin(this.tumblePhase * 1.3) * 0.9;
    if (this.footLeftArm) this.footLeftArm.rotation.x = Math.cos(this.tumblePhase * 1.4) * 1.1;
    if (this.footRightArm) this.footRightArm.rotation.x = -Math.cos(this.tumblePhase * 1.4) * 1.1;

    // Skid abandoned vehicle prop independently alongside rider
    const vehDecay = Math.pow(0.24, delta);
    this.droppedVehVelX *= vehDecay;
    this.droppedVehVelZ *= vehDecay;
    const dNextX = this.droppedVehX + this.droppedVehVelX * delta;
    const dNextZ = this.droppedVehZ + this.droppedVehVelZ * delta;
    const dResolved = this.resolveBuildingCollisions(dNextX, dNextZ, 0.85, this.droppedVehY);
    this.droppedVehX = dResolved.x;
    this.droppedVehZ = dResolved.z;
    if (dResolved.collided) {
      this.droppedVehVelX *= -0.35;
      this.droppedVehVelZ *= -0.35;
    }
    this.droppedVehY = this.getDrivableSurfaceHeight(this.droppedVehX, this.droppedVehZ, this.droppedVehY);
    const vehSlideMs = Math.hypot(this.droppedVehVelX, this.droppedVehVelZ);
    this.droppedVehHeading += this.droppedVehSide * Math.min(4.2, vehSlideMs * 0.28) * delta;

    const activeDropped =
      this.locomotionMode === 'motorcycle'
        ? this.droppedMotoGroup
        : this.locomotionMode === 'bicycle'
        ? this.droppedBikeGroup
        : this.droppedSkateGroup;
    if (activeDropped) {
      const tiltTarget = this.locomotionMode === 'skateboard' ? this.droppedVehSide * 2.95 : this.droppedVehSide * 1.38;
      activeDropped.position.set(this.droppedVehX, this.droppedVehY + 0.14, this.droppedVehZ);
      activeDropped.rotation.y = this.droppedVehHeading;
      activeDropped.rotation.z = tiltTarget;
    }

    // Recover back onto vehicle once tumble finishes
    if (this.fallTimer <= 0) {
      this.clearFallVisuals(false);
      this.speed = 0;
      this.velX = 0;
      this.velZ = 0;
      this.setLocomotionMode(this.locomotionMode);
    }
  }

  private updatePhysics(delta: number) {
    if (this.isBusted || this.activeBorderPrompt || this.insideLocationId) {
      this.speed = 0;
      this.velX = 0;
      this.velZ = 0;
      return;
    }

    if (this.isFallen) {
      this.updateFallTumblePhysics(delta);
      return;
    }

    this.crashDamageCooldown = Math.max(0, this.crashDamageCooldown - delta);

    const q = this.graphicsQuality;
    // Scale simulation fidelity and CPU workload per graphics tier:
    // Low/Medium = 1x arcade substep, High = 2x dynamic substeps, Ultra = 4x full realistic substeps
    const substeps = q === 'ultra' ? 4 : q === 'high' ? 2 : 1;
    const subDelta = delta / substeps;
    const useFullTireDynamics = (q === 'high' || q === 'ultra') && this.locomotionMode !== 'on_foot';
    const isCarOrMoto = this.locomotionMode === 'car' || this.locomotionMode === 'motorcycle';
    const nitroDrainRate = isCarOrMoto ? 35 : 22;

    if (this.inputNitro && this.nitroAmount > 5 && this.inputThrottle > 0) {
      this.isNitroActive = true;
      this.nitroAmount = Math.max(0, this.nitroAmount - delta * nitroDrainRate);
      if (this.locomotionMode === 'car') {
        this.nitroFlames.forEach((f) => {
          f.visible = true;
          f.scale.set(1 + Math.random() * 0.4, 1 + Math.random() * 0.4, 1);
        });
        audioEngine.playNitroSound();
      } else {
        this.nitroFlames.forEach((f) => (f.visible = false));
      }
    } else {
      this.isNitroActive = false;
      this.nitroAmount = Math.min(100, this.nitroAmount + delta * 10);
      this.nitroFlames.forEach((f) => (f.visible = false));
    }

    const brakeIntensity = this.inputBrake > 0 || this.inputHandbrake ? 3.0 : 0.85;
    this.brakeLights.forEach((mat) => (mat.emissiveIntensity = brakeIntensity));

    const sprintMult =
      this.locomotionMode === 'on_foot'
        ? 1.5
        : this.locomotionMode === 'bicycle' || this.locomotionMode === 'skateboard'
        ? 1.22
        : 1.25;
    const dazeSpeedMult = this.vulnerableTimer > 0 ? 0.78 : 1.0;
    const topLimit = (this.isNitroActive ? this.maxSpeed * sprintMult : this.maxSpeed) * dazeSpeedMult;
    const minReverse =
      this.locomotionMode === 'on_foot'
        ? -14
        : this.locomotionMode === 'bicycle' || this.locomotionMode === 'skateboard'
        ? -18
        : -55;

    let lastHAhead = this.posY;
    let lastHBehind = this.posY;
    let lastFourWheelRoll = 0;

    for (let step = 0; step < substeps; step++) {
      const prevGroundY = this.getDrivableSurfaceHeight(this.posX, this.posZ, this.posY);
      const fwdX = Math.sin(this.heading);
      const fwdZ = Math.cos(this.heading);
      const rightX = Math.cos(this.heading);
      const rightZ = -Math.sin(this.heading);

      const hAhead = this.getTerrainHeight(this.posX + fwdX * 2.2, this.posZ + fwdZ * 2.2);
      const hBehind = this.getTerrainHeight(this.posX - fwdX * 2.2, this.posZ - fwdZ * 2.2);
      lastHAhead = hAhead;
      lastHBehind = hBehind;

      const surface = this.getPhysicsSurface(this.posX, this.posZ);
      const surfaceGrip =
        q === 'low'
          ? 1.0
          : surface === 'wet'
          ? q === 'ultra'
            ? 0.64
            : 0.76
          : surface === 'sand'
          ? q === 'ultra'
            ? 0.7
            : 0.82
          : surface === 'wood'
          ? 0.9
          : 1.0;
      const surfaceDrag = surface === 'sand' && q !== 'low' ? (q === 'ultra' ? 1.42 : 1.2) : 1.0;

      // Slope inclination angle along heading (+ = climbing uphill, - = descending downhill)
      const slopeSin = Math.max(-0.72, Math.min(0.72, (hAhead - hBehind) / 4.4));

      if (!useFullTireDynamics) {
        // Low / Medium (or on_foot): Crisp arcade / balanced longitudinal physics
        if (this.inputThrottle > 0) {
          const boost = this.isNitroActive ? 1.65 : 1.0;
          this.speed = Math.min(topLimit, this.speed + this.accelPower * boost * subDelta);
        } else if (this.inputBrake > 0) {
          this.speed = Math.max(minReverse, this.speed - this.brakePower * subDelta);
        } else {
          const coastDrag =
            this.locomotionMode === 'on_foot'
              ? 0.84
              : this.locomotionMode === 'bicycle' || this.locomotionMode === 'skateboard'
              ? 0.965
              : 0.982;
          this.speed *= Math.pow(coastDrag, subDelta * 60);
          if (Math.abs(this.speed) < 1) this.speed = 0;
        }

        // Mild slope influence on Medium (or Ultra on_foot)
        if ((q === 'medium' || q === 'ultra') && !this.isAirborne) {
          const slopeWeight = q === 'ultra' ? 54 : 24;
          this.speed = Math.max(minReverse, Math.min(topLimit * 1.08, this.speed - slopeSin * slopeWeight * subDelta));
        }

        const minSpeedForTurn = this.locomotionMode === 'on_foot' ? 1 : 35;
        const speedFactor =
          this.locomotionMode === 'on_foot'
            ? Math.max(0.55, Math.min(1.0, Math.abs(this.speed) / 14))
            : Math.min(1.0, Math.abs(this.speed) / minSpeedForTurn);
        const reverseSign = this.speed >= -1 ? 1 : -1;
        const targetSteer = this.inputSteer * (this.locomotionMode === 'on_foot' ? 0.72 : 0.52) * reverseSign;
        this.steerAngle += (targetSteer - this.steerAngle) * Math.min(1, subDelta * 12);

        const canDrift = this.locomotionMode !== 'on_foot';
        const driftSpeedThreshold = this.locomotionMode === 'skateboard' || this.locomotionMode === 'bicycle' ? 22 : 35;
        const isHandbraking = canDrift && this.inputHandbrake && Math.abs(this.speed) > driftSpeedThreshold;
        const isHardSteering =
          canDrift &&
          Math.abs(this.steerAngle) > 0.24 &&
          Math.abs(this.speed) > (this.locomotionMode === 'skateboard' ? 30 : 60);

        if (isHandbraking || isHardSteering) {
          this.isDrifting = true;
          const driftSign = Math.sign(this.steerAngle) || 1;
          const targetDriftAngle = driftSign * (0.36 + (Math.abs(this.speed) / Math.max(80, this.maxSpeed)) * 0.34);
          this.driftAngle += (targetDriftAngle - this.driftAngle) * Math.min(1, subDelta * 6);
          this.driftDuration += subDelta;
          this.driftScore += Math.round((Math.abs(this.speed) / 10) * Math.abs(this.driftAngle) * 125 * subDelta);
          if (this.driftDuration > 2.0) {
            this.driftCombo = Math.min(5.0, 1.0 + (this.driftDuration - 2.0) * 0.6);
          }
        } else {
          this.isDrifting = false;
          this.driftAngle += (0 - this.driftAngle) * Math.min(1, subDelta * 8);
          this.driftDuration = 0;
          this.driftCombo = 1.0;
        }

        const agilityMult =
          this.locomotionMode === 'on_foot'
            ? 2.6
            : this.locomotionMode === 'skateboard'
            ? 1.9
            : this.locomotionMode === 'bicycle'
            ? 1.75
            : this.locomotionMode === 'motorcycle'
            ? 1.55
            : 1.0;

        const turnRate = this.steerAngle * speedFactor * (this.isDrifting ? 1.85 : 1.35) * agilityMult;
        this.heading += turnRate * subDelta * 3.6;

        this.velX = (this.speed / 3.6) * Math.sin(this.heading);
        this.velZ = (this.speed / 3.6) * Math.cos(this.heading);
      } else {
        // HIGH (2x) & ULTRA (4x): Real 2D Velocity + Tire Lateral Grip + Aero Drag/Downforce + Slope Gravity + Load Transfer
        let vFwd = this.velX * fwdX + this.velZ * fwdZ;
        let vLat = this.velX * rightX + this.velZ * rightZ;
        const vFwdKmh = vFwd * 3.6;

        const topLimitMs = topLimit / 3.6;
        const minReverseMs = minReverse / 3.6;
        const accelMs = (this.accelPower / 3.6) * (q === 'ultra' ? 1.12 : 1.06);
        const brakeMs = (this.brakePower / 3.6) * 1.08;

        // Longitudinal force: throttle/brake + aero drag + terrain slope gravity
        let longAccel = 0;
        if (this.inputThrottle > 0) {
          const boost = this.isNitroActive ? 1.68 : 1.0;
          // Torque falloff as vehicle nears aerodynamic top speed on Ultra
          const speedRatio = Math.max(0, Math.min(1, vFwd / Math.max(10, topLimitMs)));
          const torqueCurve = q === 'ultra' ? 1.18 - 0.52 * speedRatio * speedRatio : 1.05 - 0.25 * speedRatio;
          longAccel += accelMs * boost * torqueCurve * (surface === 'sand' ? 0.86 : 1.0);
        } else if (this.inputBrake > 0) {
          longAccel -= brakeMs * (vFwd > 0.5 ? surfaceGrip : 0.75);
        } else {
          // Engine braking + rolling resistance
          const rollingDecel = (this.locomotionMode === 'bicycle' || this.locomotionMode === 'skateboard' ? 1.4 : 2.2) * surfaceDrag;
          if (Math.abs(vFwd) > 0.25) {
            longAccel -= Math.sign(vFwd) * rollingDecel;
          } else {
            vFwd = 0;
          }
        }

        // Aerodynamic drag proportional to v^2 (keeps top speed authentic)
        const aeroDragCoeff = q === 'ultra' ? (this.isNitroActive ? 0.0048 : 0.0072) : 0.0042;
        longAccel -= vFwd * Math.abs(vFwd) * aeroDragCoeff * surfaceDrag;

        // Gravity along hill slope (climbing steep mountains slows you down; downhill speeds you up!)
        if (!this.isAirborne) {
          const slopeGravityScale = q === 'ultra' ? 18.5 : 12.0;
          longAccel -= slopeSin * slopeGravityScale;
        }

        // Handbrake longitudinal scrub
        if (this.inputHandbrake && Math.abs(vFwd) > 2) {
          longAccel -= Math.sign(vFwd) * (q === 'ultra' ? 12.5 : 9.0) * surfaceGrip;
        }

        vFwd = Math.max(minReverseMs, Math.min(topLimitMs * 1.06, vFwd + longAccel * subDelta));

        // Weight-transfer chassis pitch & roll targets (squat on accel, dive on brake, lean in corners)
        if (q === 'ultra') {
          const targetWeightPitch = Math.max(-0.085, Math.min(0.085, -longAccel * 0.0018));
          this.bodyPitch += (targetWeightPitch - this.bodyPitch) * Math.min(1, subDelta * 9);
        } else {
          this.bodyPitch = 0;
        }

        // Steering & Yaw dynamics
        const speedFactor = Math.min(1.0, Math.abs(vFwdKmh) / 30);
        const reverseSign = vFwd >= -0.4 ? 1 : -1;
        // High-speed steering sensitivity reduction for stability at 200+ km/h
        const highSpeedDamp = q === 'ultra' ? 1.0 - Math.min(0.32, (Math.abs(vFwdKmh) / 260) * 0.32) : 1.0;
        const targetSteer = this.inputSteer * 0.52 * highSpeedDamp * reverseSign;
        this.steerAngle += (targetSteer - this.steerAngle) * Math.min(1, subDelta * 12);

        const agilityMult =
          this.locomotionMode === 'skateboard'
            ? 1.9
            : this.locomotionMode === 'bicycle'
            ? 1.75
            : this.locomotionMode === 'motorcycle'
            ? 1.55
            : 1.0;
        const handbrakeSlipFactor = this.inputHandbrake && Math.abs(vFwdKmh) > 28 ? 1.32 : 1.0;
        const yawRate = this.steerAngle * speedFactor * 1.48 * agilityMult * handbrakeSlipFactor;
        const prevHeading = this.heading;
        this.heading += yawRate * subDelta * 3.6;

        // Rotate existing momentum into the new heading frame -> creates genuine lateral velocity on turn-in!
        const dH = this.heading - prevHeading;
        const cosD = Math.cos(dH);
        const sinD = Math.sin(dH);
        const rotFwd = vFwd * cosD + vLat * sinD;
        const rotLat = -vFwd * sinD + vLat * cosD;
        vFwd = rotFwd;
        vLat = rotLat;

        // Tire Lateral Grip + Aero Downforce (more downforce at high speed, less lateral grip when handbraking/wet/sand)
        if (!this.isAirborne) {
          const downforceBonus = q === 'ultra' ? Math.min(0.38, (vFwd * vFwd) / 3600) : 0.15;
          const handbrakeGripPenalty = this.inputHandbrake ? 0.24 : 1.0;
          const lateralStiffness =
            (q === 'ultra' ? 8.2 : 10.5) * surfaceGrip * (1 + downforceBonus) * handbrakeGripPenalty;
          // Progressive saturation (Pacejka-like dropoff when sliding fast)
          const maxLatGripAccel = (q === 'ultra' ? 32 : 38) * surfaceGrip * (1 + downforceBonus) * handbrakeGripPenalty;
          const desiredLatCorrection = -vLat * lateralStiffness;
          const clampedLatAccel = Math.max(-maxLatGripAccel, Math.min(maxLatGripAccel, desiredLatCorrection));
          vLat += clampedLatAccel * subDelta;

          if (Math.abs(vFwd) < 1.2 && Math.abs(vLat) < 0.8 && this.inputThrottle === 0 && this.inputBrake === 0) {
            vLat *= 0.8;
          }
        }

        // Convert back to world velocity
        const newFwdX = Math.sin(this.heading);
        const newFwdZ = Math.cos(this.heading);
        const newRightX = Math.cos(this.heading);
        const newRightZ = -Math.sin(this.heading);
        this.velX = newFwdX * vFwd + newRightX * vLat;
        this.velZ = newFwdZ * vFwd + newRightZ * vLat;
        this.speed = vFwd * 3.6;

        // Natural slip angle drives drift visuals & scoring!
        const slipRatio = Math.atan2(vLat, Math.max(4.0, Math.abs(vFwd)));
        const speedKmh = Math.abs(this.speed);
        const isSliding =
          !this.isAirborne &&
          speedKmh > (this.locomotionMode === 'skateboard' ? 24 : 38) &&
          (Math.abs(slipRatio) > 0.14 || (this.inputHandbrake && Math.abs(this.steerAngle) > 0.08));

        if (isSliding) {
          this.isDrifting = true;
          const targetDrift = Math.max(-0.72, Math.min(0.72, slipRatio * 1.45 + Math.sign(this.steerAngle) * 0.14));
          this.driftAngle += (targetDrift - this.driftAngle) * Math.min(1, subDelta * 8);
          this.driftDuration += subDelta;
          this.driftScore += Math.round((speedKmh / 10) * Math.abs(this.driftAngle) * 135 * subDelta);
          if (this.driftDuration > 2.0) {
            this.driftCombo = Math.min(5.0, 1.0 + (this.driftDuration - 2.0) * 0.65);
          }
        } else {
          this.isDrifting = false;
          this.driftAngle += (0 - this.driftAngle) * Math.min(1, subDelta * 8);
          this.driftDuration = 0;
          this.driftCombo = 1.0;
        }

        // Body roll from genuine lateral G-force on Ultra
        if (q === 'ultra') {
          const latG = (vFwd * yawRate * 3.6) / 9.81;
          const targetRoll = Math.max(-0.14, Math.min(0.14, -latG * 0.032));
          this.bodyRoll += (targetRoll - this.bodyRoll) * Math.min(1, subDelta * 10);
        }
      }

      // Advance position for this substep
      const nextX = this.posX + this.velX * subDelta;
      const nextZ = this.posZ + this.velZ * subDelta;
      const resolved = this.resolveBuildingCollisions(nextX, nextZ, this.collisionRadius, this.posY, true);
      this.posX = resolved.x;
      this.posZ = resolved.z;

      if (resolved.collided && Math.abs(this.speed) > 25) {
        const hitSpeed = Math.abs(this.speed);
        this.scalePlayerSpeed(q === 'ultra' ? 0.78 : 0.84);
        if (step === 0) audioEngine.playImpactSound();
        if (hitSpeed > 52) {
          this.triggerVehicleFall();
        }
        if (hitSpeed > 48 && this.crashDamageCooldown <= 0) {
          const armorScale = 1 + (this.armorLevel - 1) * 0.12;
          const dmg = Math.round(Math.min(18, (hitSpeed - 42) * 0.11) / armorScale);
          this.playerHealth = Math.max(0, this.playerHealth - dmg);
          this.crashDamageCooldown = 0.65;
        }
      }

      const nextGroundY = this.getDrivableSurfaceHeight(this.posX, this.posZ, this.posY);
      const slopeRiseVel = (nextGroundY - prevGroundY) / Math.max(0.001, subDelta);
      const aheadDrop = hAhead - nextGroundY;

      // 4-Corner Wheel Ground Sampling on Ultra (genuine suspension & chassis tilt over bumps/mountains)
      if (q === 'ultra' && !this.isAirborne && this.locomotionMode !== 'on_foot') {
        const wHalf = this.locomotionMode === 'car' ? 1.12 : 0.45;
        const lHalf = this.locomotionMode === 'car' ? 1.35 : 0.8;
        const hFL = this.getTerrainHeight(this.posX + fwdX * lHalf - rightX * wHalf, this.posZ + fwdZ * lHalf - rightZ * wHalf);
        const hFR = this.getTerrainHeight(this.posX + fwdX * lHalf + rightX * wHalf, this.posZ + fwdZ * lHalf + rightZ * wHalf);
        const hRL = this.getTerrainHeight(this.posX - fwdX * lHalf - rightX * wHalf, this.posZ - fwdZ * lHalf - rightZ * wHalf);
        const hRR = this.getTerrainHeight(this.posX - fwdX * lHalf + rightX * wHalf, this.posZ - fwdZ * lHalf + rightZ * wHalf);
        lastFourWheelRoll = Math.atan2((hFL + hRL) * 0.5 - (hFR + hRR) * 0.5, wHalf * 2);

        // Spring-damper suspension response to road elevation changes
        const springK = 145;
        const damperC = 14;
        const bumpImpulse = -Math.max(-0.4, Math.min(0.4, (nextGroundY - prevGroundY) * 2.4));
        const suspAccel = -springK * this.suspOffset - damperC * this.suspVel;
        this.suspVel += suspAccel * subDelta + bumpImpulse;
        this.suspOffset = Math.max(-0.22, Math.min(0.22, this.suspOffset + this.suspVel * subDelta));
      } else {
        this.suspOffset *= Math.pow(0.85, subDelta * 60);
      }

      if (!this.isAirborne) {
        const recentRamp = this.activeRampLocId && performance.now() - this.lastRampContactMs < 450;
        const launchingOffCliff =
          (nextGroundY < this.posY - 0.35 && Math.abs(this.speed) > 36) ||
          (slopeRiseVel < -5.2 && Math.abs(this.speed) > 45) ||
          (aheadDrop < -1.15 && Math.abs(this.speed) > 75 && slopeRiseVel > -0.5);

        if (launchingOffCliff) {
          this.isAirborne = true;
          this.airTime = 0;
          const speedKmh = Math.abs(this.speed);
          const launchUpKick = recentRamp
            ? Math.min(18.5, 6.5 + (speedKmh / 220) * 12)
            : Math.min(12.5, (speedKmh / 240) * 10.5);
          this.velY = Math.max(2.5, Math.min(22, Math.max(0, slopeRiseVel) + launchUpKick));
          if (recentRamp && this.activeRampLocId && performance.now() - this.lastRampAwardMs > 3000) {
            this.lastRampAwardMs = performance.now();
            this.driftScore += 1200;
            this.onWoodenRampJumpCallback?.(this.activeRampLocId);
          }
        } else {
          this.posY = nextGroundY;
          this.velY = 0;
          this.airTime = 0;
        }
      } else {
        // Airborne wingless-plane glide & gravity physics
        const speedKmh = Math.abs(this.speed);
        const aeroLift = Math.min(7.2, (speedKmh / 250) * 7.2);
        this.velY -= (19.5 - aeroLift) * subDelta;
        this.posY += this.velY * subDelta;
        this.airTime += subDelta;

        if (this.airTime > 0.35) {
          this.driftScore += Math.round(140 * subDelta);
        }

        if (this.posY <= nextGroundY) {
          const impactVelY = Math.abs(this.velY);
          this.posY = nextGroundY;
          if (q === 'ultra') {
            this.suspVel -= Math.min(4.2, impactVelY * 0.25);
          }
          if (this.airTime > 0.45) {
            this.driftScore += Math.round(this.airTime * 380);
            audioEngine.playImpactSound();
            if (isCarOrMoto) {
              this.emitTireSmoke();
              this.emitTireSmoke();
            }
            // Landing hard while turned sharply on a roofless vehicle destabilizes balance
            if (
              (this.locomotionMode === 'motorcycle' ||
                this.locomotionMode === 'bicycle' ||
                this.locomotionMode === 'skateboard') &&
              Math.abs(this.steerAngle) > 0.28 &&
              Math.abs(this.speed) > 42
            ) {
              this.leanInstability = Math.min(1, this.leanInstability + 0.58);
            }
          }
          this.isAirborne = false;
          this.velY = 0;
          this.airTime = 0;
        }
      }

      // Roofless vehicle excessive lean / over-steering tip-over simulation (Moto, Bike, Skate)
      const isRoofless =
        this.locomotionMode === 'motorcycle' ||
        this.locomotionMode === 'bicycle' ||
        this.locomotionMode === 'skateboard';
      if (isRoofless && !this.isAirborne) {
        const absSpd = Math.abs(this.speed);
        const absStr = Math.abs(this.steerAngle);
        const surfMult = surface === 'wet' ? 1.45 : surface === 'sand' ? 1.38 : 1.0;
        const qualMult = q === 'ultra' ? 1.22 : q === 'high' ? 1.08 : 1.0;
        let leanStress = 0;

        if (this.locomotionMode === 'skateboard') {
          if (absSpd > 24 && (absStr > 0.28 || (this.inputHandbrake && absStr > 0.20))) {
            const spdRatio = Math.max(0.25, (absSpd - 22) / 28);
            const strRatio = Math.max(0.15, (absStr - 0.24) / 0.24) + (this.inputHandbrake ? 0.55 : 0);
            leanStress = spdRatio * strRatio * 2.35;
          }
        } else if (this.locomotionMode === 'bicycle') {
          if (absSpd > 32 && (absStr > 0.29 || (this.inputHandbrake && absStr > 0.22))) {
            const spdRatio = Math.max(0.25, (absSpd - 30) / 34);
            const strRatio = Math.max(0.15, (absStr - 0.25) / 0.24) + (this.inputHandbrake ? 0.52 : 0);
            leanStress = spdRatio * strRatio * 2.18;
          }
        } else if (this.locomotionMode === 'motorcycle') {
          if (
            (absSpd > 95 && absStr > 0.30) ||
            (this.inputHandbrake && absSpd > 64 && absStr > 0.24) ||
            (surface !== 'concrete' && absSpd > 76 && absStr > 0.28)
          ) {
            const spdRatio = Math.max(0.25, (absSpd - 82) / 115);
            const strRatio = Math.max(0.15, (absStr - 0.26) / 0.24) + (this.inputHandbrake ? 0.58 : 0);
            leanStress = spdRatio * strRatio * 2.15;
          }
        }

        if (leanStress > 0) {
          this.leanInstability = Math.min(1.0, this.leanInstability + leanStress * surfMult * qualMult * subDelta);
        } else {
          this.leanInstability = Math.max(0, this.leanInstability - subDelta * 0.95);
        }

        if (this.leanInstability >= 1.0) {
          this.triggerVehicleFall();
          return;
        }
      } else if (!isRoofless) {
        this.leanInstability = 0;
      }
    }

    // Drift Audio & Particle Emission (once per frame after substeps)
    if (this.isDrifting) {
      if (isCarOrMoto) {
        this.emitTireSmoke();
        if (q === 'ultra') this.emitTireSmoke();
        audioEngine.updateDriftSound(Math.abs(this.driftAngle));
      } else {
        audioEngine.updateDriftSound(0);
        if (this.locomotionMode === 'skateboard') {
          audioEngine.playSkateTrickSound();
        }
      }
    } else {
      audioEngine.updateDriftSound(0);
      // Kick up desert/beach dust on Ultra when driving fast off-road
      if (q === 'ultra' && isCarOrMoto && !this.isAirborne && Math.abs(this.speed) > 65 && this.getPhysicsSurface(this.posX, this.posZ) === 'sand') {
        this.emitTireSmoke();
      }
    }

    if (this.locomotionMode === 'skateboard' && this.isNitroActive && Math.abs(this.speed) > 16) {
      audioEngine.playSkateTrickSound();
    }

    // Steering wheel visual rotation
    if (this.frontLeftWheel && this.frontRightWheel) {
      this.frontLeftWheel.rotation.y = this.steerAngle;
      this.frontRightWheel.rotation.y = this.steerAngle;
    }
    if (this.motoFrontFork) {
      this.motoFrontFork.rotation.y = this.steerAngle * 0.7;
    }
    if (this.bikeFrontFork) {
      this.bikeFrontFork.rotation.y = this.steerAngle * 0.75;
    }

    // Record breadcrumb trail every ~3.5m for police rear pursuit
    const lastTrail = this.playerTrail[this.playerTrail.length - 1];
    if (!lastTrail || Math.hypot(this.posX - lastTrail.x, this.posZ - lastTrail.z) >= 3.5) {
      this.playerTrail.push({ x: this.posX, z: this.posZ });
      if (this.playerTrail.length > 60) {
        this.playerTrail.shift();
      }
    }

    // Wheel, Suspension & Character Animations
    const wheelRotDelta = (this.speed / 3.6 / 0.36) * delta;
    if (this.locomotionMode === 'car') {
      if (this.rearLeftWheel) this.rearLeftWheel.rotation.x += wheelRotDelta;
      if (this.rearRightWheel) this.rearRightWheel.rotation.x += wheelRotDelta;
      if (this.frontLeftWheel) this.frontLeftWheel.rotation.x += wheelRotDelta;
      if (this.frontRightWheel) this.frontRightWheel.rotation.x += wheelRotDelta;
      this.carGroup.position.y = 0.04 + (q === 'ultra' ? this.suspOffset : 0);
      this.carGroup.rotation.z =
        -this.steerAngle * (this.isAirborne ? 0.32 : 0.12) +
        (q === 'ultra' ? this.bodyRoll + lastFourWheelRoll * 0.65 : 0);
      this.carGroup.rotation.x = q === 'ultra' ? this.bodyPitch : 0;
    } else if (this.locomotionMode === 'motorcycle') {
      const wobble = this.leanInstability > 0.55 ? Math.sin(performance.now() * 0.036) * (this.leanInstability - 0.55) * 0.32 : 0;
      const extraLean = -Math.sign(this.steerAngle || 1) * this.leanInstability * 0.44;
      this.motoWheels.forEach((w) => (w.rotation.x += wheelRotDelta));
      this.motoGroup.position.y = q === 'ultra' ? this.suspOffset * 0.7 : 0;
      this.motoGroup.rotation.z = -this.steerAngle * 0.85 - this.driftAngle * 0.35 + extraLean + wobble;
      this.motoGroup.rotation.x = (this.isNitroActive ? -0.14 : 0) + (q === 'ultra' ? this.bodyPitch : 0);
    } else if (this.locomotionMode === 'bicycle') {
      const wobble = this.leanInstability > 0.55 ? Math.sin(performance.now() * 0.036) * (this.leanInstability - 0.55) * 0.3 : 0;
      const extraLean = -Math.sign(this.steerAngle || 1) * this.leanInstability * 0.42;
      this.bikeWheels.forEach((w) => (w.rotation.x += wheelRotDelta));
      this.bikeGroup.rotation.z = -this.steerAngle * 0.65 + extraLean + wobble;
      if (this.bikeCrank && Math.abs(this.speed) > 2) {
        this.bikeCrank.rotation.x += wheelRotDelta * 0.8;
        const pedalCycle = this.bikeCrank.rotation.x;
        if (this.bikeLeftLeg) this.bikeLeftLeg.rotation.x = Math.sin(pedalCycle) * 0.45;
        if (this.bikeRightLeg) this.bikeRightLeg.rotation.x = -Math.sin(pedalCycle) * 0.45;
      }
    } else if (this.locomotionMode === 'skateboard') {
      const wobble = this.leanInstability > 0.55 ? Math.sin(performance.now() * 0.036) * (this.leanInstability - 0.55) * 0.28 : 0;
      const extraLean = -Math.sign(this.steerAngle || 1) * this.leanInstability * 0.38;
      this.skateWheels.forEach((w) => (w.rotation.x += wheelRotDelta * 4));
      this.skateGroup.rotation.z = -this.steerAngle * 0.55 + extraLean + wobble;
      if (this.skatePushLeg) {
        if (this.inputThrottle > 0 && Math.abs(this.speed) < this.maxSpeed * 0.92) {
          this.walkPhase += delta * 10;
          this.skatePushLeg.rotation.x = Math.max(-0.85, Math.sin(this.walkPhase) * 0.85);
        } else {
          this.skatePushLeg.rotation.x = THREE.MathUtils.damp(this.skatePushLeg.rotation.x, 0, 8, delta);
        }
      }
    } else if (this.locomotionMode === 'on_foot') {
      const speedAbs = Math.abs(this.speed);
      if (speedAbs > 1.5) {
        this.walkPhase += delta * (4.5 + speedAbs * 0.32);
        const swing = Math.min(0.85, 0.25 + (speedAbs / 35) * 0.6);
        if (this.footLeftLeg) this.footLeftLeg.rotation.x = Math.sin(this.walkPhase) * swing;
        if (this.footRightLeg) this.footRightLeg.rotation.x = -Math.sin(this.walkPhase) * swing;
        if (this.footLeftArm) this.footLeftArm.rotation.x = -Math.sin(this.walkPhase) * swing * 0.85;
        if (this.footRightArm) this.footRightArm.rotation.x = Math.sin(this.walkPhase) * swing * 0.85;
        if (this.footBodyGroup) {
          this.footBodyGroup.position.y = Math.abs(Math.cos(this.walkPhase)) * 0.08;
          this.footBodyGroup.rotation.x = this.isNitroActive ? 0.24 : 0.1;
        }
      } else {
        if (this.footLeftLeg) this.footLeftLeg.rotation.x = THREE.MathUtils.damp(this.footLeftLeg.rotation.x, 0, 10, delta);
        if (this.footRightLeg) this.footRightLeg.rotation.x = THREE.MathUtils.damp(this.footRightLeg.rotation.x, 0, 10, delta);
        if (this.footLeftArm) this.footLeftArm.rotation.x = THREE.MathUtils.damp(this.footLeftArm.rotation.x, 0, 10, delta);
        if (this.footRightArm) this.footRightArm.rotation.x = THREE.MathUtils.damp(this.footRightArm.rotation.x, 0, 10, delta);
        if (this.footBodyGroup) {
          this.footBodyGroup.position.y = THREE.MathUtils.damp(this.footBodyGroup.position.y, 0, 10, delta);
          this.footBodyGroup.rotation.x = THREE.MathUtils.damp(this.footBodyGroup.rotation.x, 0, 10, delta);
        }
      }
    }

    const targetPitch = this.isAirborne
      ? Math.max(-0.42, Math.min(0.45, -this.velY * 0.025))
      : -Math.atan2(lastHAhead - lastHBehind, 4.4);

    this.playerRoot.rotation.order = 'YXZ';
    this.playerRoot.position.set(this.posX, this.posY, this.posZ);
    this.playerRoot.rotation.y = this.heading + this.driftAngle;
    this.playerRoot.rotation.x = THREE.MathUtils.damp(this.playerRoot.rotation.x, targetPitch, this.isAirborne ? 5 : 10, delta);
  }

  private emitTireSmoke() {
    const positions = this.smokeGeo.attributes.position.array as Float32Array;
    const sinH = Math.sin(this.heading + this.driftAngle);
    const cosH = Math.cos(this.heading + this.driftAngle);

    const i = this.smokeIdx * 3;
    positions[i] = this.posX - sinH * 1.9 + (Math.random() * 1.2 - 0.6);
    positions[i + 1] = this.posY + 0.22 + Math.random() * 0.25;
    positions[i + 2] = this.posZ - cosH * 1.9 + (Math.random() * 1.2 - 0.6);

    this.smokeIdx = (this.smokeIdx + 1) % this.smokeCount;
    this.smokeGeo.attributes.position.needsUpdate = true;
  }

  private updateRainParticles(delta: number) {
    const mat = this.rainParticles.material as THREE.PointsMaterial;
    const targetOpacity = this.currentEnvironment === 'rain' ? 0.65 : 0.0;
    mat.opacity += (targetOpacity - mat.opacity) * Math.min(1, delta * 3);

    if (mat.opacity <= 0.01) return;

    const positions = this.rainGeo.attributes.position.array as Float32Array;
    for (let i = 0; i < this.rainCount; i++) {
      const idx = i * 3;
      positions[idx + 1] -= delta * 36;
      if (positions[idx + 1] < this.posY) {
        positions[idx] = this.posX + (Math.random() - 0.5) * 90;
        positions[idx + 1] = this.posY + 24 + Math.random() * 6;
        positions[idx + 2] = this.posZ + (Math.random() - 0.5) * 90;
      }
    }
    this.rainGeo.attributes.position.needsUpdate = true;
  }

  private normalizeAngle(a: number): number {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
  }

  private updatePolicePursuit(delta: number) {
    let closestCopDist = 999;
    let activeCops = 0;
    let anyCopSeesPlayer = false;

    const fwdX = Math.sin(this.heading);
    const fwdZ = Math.cos(this.heading);
    const rightX = Math.cos(this.heading);
    const rightZ = -Math.sin(this.heading);
    const playerSpeedAbs = Math.abs(this.speed);

    // Police stay passive until the player accelerates above difficulty threshold
    if (!this.isPolicePursuing && this.heatLevel > 0 && playerSpeedAbs > this.difficultyConfig.pursuitSpeedTrigger) {
      this.isPolicePursuing = true;
      audioEngine.playPoliceAlertSound();

      // Ensure any far or ahead cruisers smoothly intercept from behind
      this.policeCars.forEach((cop, idx) => {
        if (cop.isDestroyed) return;
        const signedAhead = (cop.x - this.posX) * fwdX + (cop.z - this.posZ) * fwdZ;
        const dist = Math.hypot(this.posX - cop.x, this.posZ - cop.z);
        if (signedAhead > 12 || dist > 150) {
          const backDist = 30 + idx * 14;
          const safe = this.resolveBuildingCollisions(
            this.posX - fwdX * backDist + rightX * cop.laneOffset * 0.6,
            this.posZ - fwdZ * backDist + rightZ * cop.laneOffset * 0.6,
            1.7
          );
          cop.x = safe.x;
          cop.z = safe.z;
          cop.heading = this.heading;
          cop.speed = Math.max(120, playerSpeedAbs * 0.85);
          cop.aheadTimer = 0;
        }
      });
    }

    for (let idx = 0; idx < this.policeCars.length; idx++) {
      const cop = this.policeCars[idx];
      if (cop.isDestroyed) {
        const copGroundY = this.getTerrainHeight(cop.x, cop.z);
        cop.mesh.rotation.y += cop.spinVel * delta;
        cop.mesh.position.y = Math.max(copGroundY + 0.4, cop.mesh.position.y - delta * 0.5);
        continue;
      }

      if (this.activeBorderPrompt || this.insideLocationId) {
        activeCops++;
        continue;
      }

      activeCops++;

      const dx = this.posX - cop.x;
      const dz = this.posZ - cop.z;
      const dist = Math.hypot(dx, dz);
      if (dist < closestCopDist) closestCopDist = dist;

      // PASSIVE PATROL MODE
      if (!this.isPolicePursuing) {
        cop.lightBar.intensity = 0;
        (cop.beaconMeshRed.material as THREE.MeshBasicMaterial).color.setHex(0x450a0a);
        (cop.beaconMeshBlue.material as THREE.MeshBasicMaterial).color.setHex(0x0c4a6e);

        const copFwdX = Math.sin(cop.heading);
        const copFwdZ = Math.cos(cop.heading);
        const probeDist = 13;
        let desiredHeading = cop.heading;
        if (this.isPointInsideBuilding(cop.x + copFwdX * probeDist, cop.z + copFwdZ * probeDist, 2.0)) {
          const leftClear = !this.isPointInsideBuilding(
            cop.x + Math.sin(cop.heading + 0.8) * probeDist,
            cop.z + Math.cos(cop.heading + 0.8) * probeDist,
            2.0
          );
          const rightClear = !this.isPointInsideBuilding(
            cop.x + Math.sin(cop.heading - 0.8) * probeDist,
            cop.z + Math.cos(cop.heading - 0.8) * probeDist,
            2.0
          );
          desiredHeading = cop.heading + (leftClear && !rightClear ? 1.57 : rightClear && !leftClear ? -1.57 : Math.PI * 0.5);
        } else if (dist > 260) {
          desiredHeading = Math.atan2(dx, dz);
        }

        const angleDiff = this.normalizeAngle(desiredHeading - cop.heading);
        cop.heading += Math.max(-2.2 * delta, Math.min(2.2 * delta, angleDiff));

        const passiveSpeed = dist < 14 ? 0 : 46;
        cop.speed += (passiveSpeed - cop.speed) * Math.min(1, delta * 3.5);

        const copNextX = cop.x + Math.sin(cop.heading) * (cop.speed / 3.6) * delta;
        const copNextZ = cop.z + Math.cos(cop.heading) * (cop.speed / 3.6) * delta;
        const copResolved = this.resolveBuildingCollisions(copNextX, copNextZ, 1.7);
        cop.x = copResolved.x;
        cop.z = copResolved.z;
        if (copResolved.collided) {
          cop.heading = this.normalizeAngle(cop.heading + Math.PI * 0.5);
          cop.speed *= 0.55;
        }

        const copGroundY = this.getTerrainHeight(cop.x, cop.z);
        cop.mesh.rotation.order = 'YXZ';
        cop.mesh.position.set(cop.x, copGroundY + 0.45, cop.z);
        cop.mesh.rotation.y = cop.heading;
        cop.mesh.rotation.x = 0;

        if (dist < 3.4 && dist > 0.001) {
          cop.x -= (dx / dist) * 1.4;
          cop.z -= (dz / dist) * 1.4;
          cop.speed *= 0.4;
          this.scalePlayerSpeed(0.88);
          audioEngine.playImpactSound();
        }
        continue;
      }

      // ACTIVE PURSUIT MODE (Difficulty-tuned speed, turn rate & strategic flanking)
      cop.strobeTimer += delta * 12;
      const isRed = Math.floor(cop.strobeTimer) % 2 === 0;
      cop.lightBar.intensity = 3.8;
      cop.lightBar.color.set(isRed ? 0xff1133 : 0x0ea5e9);
      (cop.beaconMeshRed.material as THREE.MeshBasicMaterial).color.setHex(isRed ? 0xff2244 : 0x450a0a);
      (cop.beaconMeshBlue.material as THREE.MeshBasicMaterial).color.setHex(!isRed ? 0x38bdf8 : 0x082f49);

      if (dist < this.difficultyConfig.copLosRange && !this.checkLineOfSightBlocked(cop.x, cop.z, this.posX, this.posZ)) {
        anyCopSeesPlayer = true;
      }

      const signedAhead = (cop.x - this.posX) * fwdX + (cop.z - this.posZ) * fwdZ;
      const isStrategicFlanker = this.difficultyConfig.copStrategize && idx % 3 !== 0;

      if (!isStrategicFlanker && signedAhead > 2.5 && this.speed > 18) {
        cop.aheadTimer += delta;
        if (cop.aheadTimer > 2.0) {
          const backDist = 24 + idx * 8;
          const candidateX = this.posX - fwdX * backDist + rightX * cop.laneOffset * 0.6;
          const candidateZ = this.posZ - fwdZ * backDist + rightZ * cop.laneOffset * 0.6;
          const safe = this.resolveBuildingCollisions(candidateX, candidateZ, 1.7);
          cop.x = safe.x;
          cop.z = safe.z;
          cop.heading = this.heading;
          cop.speed = Math.max(20, playerSpeedAbs * 0.9);
          cop.aheadTimer = 0;
        }
      } else {
        cop.aheadTimer = 0;
      }

      let rawTargetX: number;
      let rawTargetZ: number;

      if (isStrategicFlanker && dist < 95) {
        // Strategic pincer / box-in intercept ahead of player's nose
        const flankSide = idx % 3 === 1 ? -1 : 1;
        const leadDist = Math.min(22, Math.max(4, playerSpeedAbs * 0.08));
        const lateralGap = dist < 16 ? 3.2 : 6.2;
        rawTargetX = this.posX + fwdX * leadDist + rightX * flankSide * lateralGap;
        rawTargetZ = this.posZ + fwdZ * leadDist + rightZ * flankSide * lateralGap;
      } else {
        const trailBackIdx = Math.max(0, this.playerTrail.length - 1 - (3 + idx * 2));
        const trailPt = this.playerTrail[trailBackIdx];
        const followBackDist = 8 + idx * 4;
        rawTargetX =
          dist > 18 && trailPt
            ? trailPt.x + rightX * cop.laneOffset * 0.4
            : this.posX - fwdX * followBackDist + rightX * cop.laneOffset * 0.5;
        rawTargetZ =
          dist > 18 && trailPt
            ? trailPt.z + rightZ * cop.laneOffset * 0.4
            : this.posZ - fwdZ * followBackDist + rightZ * cop.laneOffset * 0.5;
      }

      let desiredHeading = Math.atan2(rawTargetX - cop.x, rawTargetZ - cop.z);

      const probeDist = 11;
      const probeX = cop.x + Math.sin(cop.heading) * probeDist;
      const probeZ = cop.z + Math.cos(cop.heading) * probeDist;
      if (this.isPointInsideBuilding(probeX, probeZ, 1.8)) {
        const leftClear = !this.isPointInsideBuilding(
          cop.x + Math.sin(cop.heading + 0.7) * probeDist,
          cop.z + Math.cos(cop.heading + 0.7) * probeDist,
          1.8
        );
        const rightClear = !this.isPointInsideBuilding(
          cop.x + Math.sin(cop.heading - 0.7) * probeDist,
          cop.z + Math.cos(cop.heading - 0.7) * probeDist,
          1.8
        );
        if (leftClear && !rightClear) desiredHeading = cop.heading + 1.25;
        else if (rightClear && !leftClear) desiredHeading = cop.heading - 1.25;
        else desiredHeading = cop.heading + (cop.laneOffset >= 0 ? 1.25 : -1.25);
      }

      const angleDiff = this.normalizeAngle(desiredHeading - cop.heading);
      const maxTurn = this.difficultyConfig.copTurnRate * delta;
      cop.heading += Math.max(-maxTurn, Math.min(maxTurn, angleDiff));

      const maxCopCap = this.difficultyConfig.copMaxSpeed;
      const catchup = this.difficultyConfig.copCatchupBonus;
      let targetSpeed: number;
      if (!isStrategicFlanker && signedAhead > -4.5 && this.speed >= -2) {
        targetSpeed = Math.max(0, playerSpeedAbs * 0.4);
        cop.speed = Math.min(cop.speed, Math.max(0, playerSpeedAbs * 0.65));
      } else if (dist > 34) {
        targetSpeed = Math.min(maxCopCap, Math.max(70, playerSpeedAbs + catchup));
      } else if (dist > 14) {
        targetSpeed = Math.min(maxCopCap, Math.max(28, playerSpeedAbs + catchup * 0.45));
      } else {
        targetSpeed = playerSpeedAbs < 12 ? (dist > 6 ? 18 : 0) : Math.min(maxCopCap, playerSpeedAbs + (isStrategicFlanker ? 12 : 2));
      }

      cop.speed += (targetSpeed - cop.speed) * Math.min(1, delta * (this.difficultyConfig.copStrategize ? 6.5 : 5.0));
      const copNextX = cop.x + Math.sin(cop.heading) * (cop.speed / 3.6) * delta;
      const copNextZ = cop.z + Math.cos(cop.heading) * (cop.speed / 3.6) * delta;

      const copResolved = this.resolveBuildingCollisions(copNextX, copNextZ, 1.7);
      cop.x = copResolved.x;
      cop.z = copResolved.z;
      if (copResolved.collided) {
        cop.speed *= 0.65;
      }

      const copGroundY = this.getTerrainHeight(cop.x, cop.z);
      const copAheadY = this.getTerrainHeight(
        cop.x + Math.sin(cop.heading) * 2.2,
        cop.z + Math.cos(cop.heading) * 2.2
      );
      const copBehindY = this.getTerrainHeight(
        cop.x - Math.sin(cop.heading) * 2.2,
        cop.z - Math.cos(cop.heading) * 2.2
      );
      const copPitch = -Math.atan2(copAheadY - copBehindY, 4.4);
      cop.mesh.rotation.order = 'YXZ';
      cop.mesh.position.set(cop.x, copGroundY + 0.45, cop.z);
      cop.mesh.rotation.y = cop.heading;
      cop.mesh.rotation.x = THREE.MathUtils.damp(cop.mesh.rotation.x, copPitch, 10, delta);

      // Bumper clash / takedown check
      if (dist < 3.4) {
        if (playerSpeedAbs > 150 || this.isNitroActive) {
          cop.isDestroyed = true;
          cop.spinVel = (Math.random() > 0.5 ? 1 : -1) * 8;
          cop.x += Math.random() > 0.5 ? 4 : -4;
          cop.mesh.position.set(cop.x, this.getTerrainHeight(cop.x, cop.z) + 0.45, cop.z);
          this.copsDestroyedCount++;
          audioEngine.playImpactSound();
          this.onCopDestroyedCallback?.();
        } else {
          cop.x -= fwdX * 1.6;
          cop.z -= fwdZ * 1.6;
          cop.speed *= 0.5;
          this.scalePlayerSpeed(0.92);
          this.playerHealth = Math.max(0, this.playerHealth - this.difficultyConfig.copRamDamage);
          audioEngine.playImpactSound();
        }
      }
    }

    this.vulnerableTimer = Math.max(0, this.vulnerableTimer - delta);

    // Crashing noisily near a patrol unit alerts the police while vulnerable
    if (this.isFallen && !this.isPolicePursuing && this.heatLevel > 0 && closestCopDist < 95) {
      this.isPolicePursuing = true;
      audioEngine.playPoliceAlertSound();
    }

    // Zero HP knockout check — ends infinite run cleanly across ALL modes!
    if (this.playerHealth <= 0 && !this.isBusted) {
      this.playerHealth = 0;
      this.isBusted = true;
      this.gameOverReason = 'hp_zero';
      audioEngine.updatePoliceSiren(this.heatLevel, 999, false);
      if (this.onBustedCallback) this.onBustedCallback('hp_zero');
    }

    this.isHiddenFromCops = this.isPolicePursuing && !anyCopSeesPlayer && activeCops > 0;

    if (!this.activeBorderPrompt && !this.insideLocationId && this.isPolicePursuing && !this.isBusted) {
      if (!this.isFallen && (this.isHiddenFromCops || closestCopDist > 52) && playerSpeedAbs > 45) {
        const baseRate = this.isHiddenFromCops && closestCopDist > 26 ? 20 : 12;
        this.escapeProgress = Math.min(
          100,
          this.escapeProgress + delta * baseRate * this.difficultyConfig.escapeBuildFactor
        );
        if (this.escapeProgress >= 100) {
          this.completeEscapeWave();
        }
      } else if (anyCopSeesPlayer && closestCopDist < 36) {
        const drainRate = 22 / Math.max(0.4, this.difficultyConfig.escapeBuildFactor);
        this.escapeProgress = Math.max(0, this.escapeProgress - delta * drainRate);
      }

      const isVulnerable = this.isFallen || this.vulnerableTimer > 0;
      const bustRadius = this.isFallen ? 16.5 : isVulnerable ? 11.5 : 6.8;
      const maxResistSpeed = this.isFallen ? 45 : isVulnerable ? 24 : 15;
      const pinRate =
        (this.isFallen ? 2.6 : isVulnerable ? 1.9 : 1.0) * this.difficultyConfig.copPinRate;

      if (closestCopDist < bustRadius && playerSpeedAbs < maxResistSpeed && activeCops > 0) {
        this.pinnedTimer += delta * pinRate;
        if (this.pinnedTimer > 3.5 && !this.isBusted) {
          this.isBusted = true;
          this.gameOverReason = 'busted';
          audioEngine.updatePoliceSiren(this.heatLevel, 999, false);
          if (this.onBustedCallback) this.onBustedCallback('busted');
        }
      } else {
        this.pinnedTimer = Math.max(0, this.pinnedTimer - delta);
      }
    } else {
      this.pinnedTimer = 0;
    }

    audioEngine.updatePoliceSiren(
      this.heatLevel,
      this.insideLocationId ? 240 : closestCopDist,
      this.isPolicePursuing && !this.insideLocationId && !this.isBusted
    );

    this.dispatchTelemetry();
  }

  private updateCamera(delta: number) {
    if (this.insideLocationId) {
      const loc = ACCESSIBLE_LOCATIONS.find((l) => l.id === this.insideLocationId);
      if (loc) {
        const groundY = this.getTerrainHeight(loc.buildingX, loc.buildingZ);
        const dirX = loc.entryX - loc.buildingX;
        const dirZ = loc.entryZ - loc.buildingZ;
        const len = Math.max(1, Math.hypot(dirX, dirZ));
        const camX = loc.entryX + (dirX / len) * 26;
        const camZ = loc.entryZ + (dirZ / len) * 26;
        this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, camX, 4.5, delta);
        this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, groundY + 13, 4.5, delta);
        this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, camZ, 4.5, delta);
        _tempLook.set(loc.buildingX, groundY + 7, loc.buildingZ);
        this.targetCamLook.lerp(_tempLook, Math.min(1, delta * 5));
        this.camera.lookAt(this.targetCamLook);
        return;
      }
    }
    const baseDist =
      this.locomotionMode === 'on_foot'
        ? 4.4
        : this.locomotionMode === 'skateboard'
        ? 4.9
        : this.locomotionMode === 'bicycle'
        ? 5.5
        : this.locomotionMode === 'motorcycle'
        ? 6.8
        : 8.4;
    const baseHeight =
      this.locomotionMode === 'on_foot'
        ? 2.2
        : this.locomotionMode === 'skateboard'
        ? 2.35
        : this.locomotionMode === 'bicycle'
        ? 2.6
        : this.locomotionMode === 'motorcycle'
        ? 3.2
        : 4.2;

    if (this.cameraMode === 'chase') {
      const airDistBonus = this.isAirborne ? Math.min(3.5, this.airTime * 1.6) : 0;
      const airHeightBonus = this.isAirborne ? Math.min(2.8, this.airTime * 1.4) : 0;
      const camDist = baseDist + (Math.abs(this.speed) / 250) * 2.2 + airDistBonus;
      const camHeight = this.posY + baseHeight + (Math.abs(this.speed) / 250) * 0.9 + airHeightBonus;
      const camAngle = this.heading + this.driftAngle * 0.35;

      const targetX = this.posX - Math.sin(camAngle) * camDist;
      const targetZ = this.posZ - Math.cos(camAngle) * camDist;

      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, targetX, 7.5, delta);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, camHeight, 7.5, delta);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, targetZ, 7.5, delta);

      const lookAhead = (this.locomotionMode === 'on_foot' ? 9 : 15) + (Math.abs(this.speed) / 250) * 14;
      const airLookOffset = this.isAirborne ? Math.max(-5.5, Math.min(2.5, this.velY * 0.22)) : 0;
      _tempLook.set(
        this.posX + Math.sin(this.heading) * lookAhead,
        this.posY + (this.locomotionMode === 'on_foot' ? 1.3 : 1.6) + airLookOffset,
        this.posZ + Math.cos(this.heading) * lookAhead
      );
      this.targetCamLook.lerp(_tempLook, Math.min(1, delta * 10));
      this.camera.lookAt(this.targetCamLook);
    } else {
      this.camera.position.set(
        this.posX + Math.sin(this.heading) * 0.5,
        this.posY + (this.locomotionMode === 'on_foot' || this.locomotionMode === 'skateboard' ? 1.65 : 1.35),
        this.posZ + Math.cos(this.heading) * 0.5
      );
      this.targetCamLook.set(
        this.posX + Math.sin(this.heading) * 32,
        this.posY + 1.25,
        this.posZ + Math.cos(this.heading) * 32
      );
      this.camera.lookAt(this.targetCamLook);
    }

    const targetFOV = this.isNitroActive ? 80 : 65 + (Math.abs(this.speed) / 250) * 8;
    this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFOV, 4.5, delta);
    this.camera.updateProjectionMatrix();
  }

  private updateAudio() {
    if (this.isFallen) {
      audioEngine.updateEngineSound(0, false, false, 'on_foot', this.getSurfaceType(this.posX, this.posZ));
      return;
    }
    audioEngine.updateEngineSound(
      Math.abs(this.speed),
      this.inputThrottle > 0,
      this.isNitroActive,
      this.locomotionMode,
      this.getSurfaceType(this.posX, this.posZ)
    );
  }

  private dispatchTelemetry() {
    if (!this.onTelemetryCallback) return;
    const playerSpeedAbs = Math.abs(this.speed);
    const gear =
      playerSpeedAbs > 220 ? 5 : playerSpeedAbs > 160 ? 4 : playerSpeedAbs > 100 ? 3 : playerSpeedAbs > 40 ? 2 : 1;
    const rpm = 2000 + (playerSpeedAbs % 55) * 110 + (this.isNitroActive ? 1500 : 0);

    const activeCopCoords: CopRadarPoint[] = this.policeCars
      .filter((c) => !c.isDestroyed)
      .map((c) => ({ x: c.x, z: c.z, heading: c.heading }));
    const activeCops = activeCopCoords.length;

    let activeGps: { name: string; x: number; z: number; distance: number } | null = null;
    if (this.gpsDestination) {
      const gDist = Math.round(Math.hypot(this.gpsDestination.x - this.posX, this.gpsDestination.z - this.posZ));
      if (gDist < 14) {
        this.setGpsDestination(null);
      } else {
        activeGps = {
          name: this.gpsDestination.name,
          x: this.gpsDestination.x,
          z: this.gpsDestination.z,
          distance: gDist
        };
      }
    }

    this.onTelemetryCallback({
      speed: Math.round(this.speed),
      rpm: Math.round(rpm),
      gear,
      driftScore: this.driftScore,
      driftCombo: Number(this.driftCombo.toFixed(1)),
      isDrifting: this.isDrifting,
      nitroAmount: Math.round(this.nitroAmount),
      isNitroActive: this.isNitroActive,
      heatLevel: this.heatLevel,
      escapeProgress: Math.round(this.escapeProgress),
      copCount: activeCops,
      copsDestroyed: this.copsDestroyedCount,
      escapesCompleted: this.escapesCompletedCount,
      isBusted: this.isBusted,
      gameOverReason: this.gameOverReason,
      hasEscaped: this.hasEscaped,
      playerHealth: this.playerHealth,
      environment: this.currentEnvironment,
      zoneName: this.currentZoneName,
      mapId: this.mapId,
      locomotionMode: this.locomotionMode,
      isHiddenFromCops: this.isHiddenFromCops,
      playerX: this.posX,
      playerY: this.posY,
      playerZ: this.posZ,
      playerHeading: this.heading,
      cops: activeCopCoords,
      isPolicePursuing: this.isPolicePursuing,
      activeGps,
      borderPrompt: this.activeBorderPrompt,
      nearbyLocation: this.nearbyLocation,
      insideLocationId: this.insideLocationId,
      leanInstability: Math.round(this.leanInstability * 100),
      isFallen: this.isFallen,
      vulnerableSeconds: Number(this.vulnerableTimer.toFixed(1)),
      lastFallDamage: this.lastFallDamage,
      remotePeers: this.remotePeerStates,
      destroyedBuildingCount: this.destroyedBuildingIds.size,
      raceTargetDistance: this.raceTarget
        ? Math.round(Math.hypot(this.posX - this.raceTarget.x, this.posZ - this.raceTarget.z))
        : null,
      canExitVehicle: this.locomotionMode !== 'on_foot' && !this.isFallen,
      nearbyVehiclePrompt: this.nearbyVehiclePrompt,
      isPhotoMode: this.isPhotoMode,
      replayTimeline: this.isPhotoMode
        ? {
            totalSeconds: this.replayHistory.length * this.REPLAY_SAMPLE_INTERVAL,
            currentOffsetSec:
              (this.replayCurrentIndex - Math.max(0, this.replayHistory.length - 1)) *
              this.REPLAY_SAMPLE_INTERVAL,
            progressRatio:
              this.replayHistory.length > 1
                ? this.replayCurrentIndex / (this.replayHistory.length - 1)
                : 1,
            isPlaying: this.isReplayPlaying,
            playbackSpeed: this.replayPlaybackSpeed,
            snapshotCount: this.replayHistory.length
          }
        : null,
      photoCamera: this.isPhotoMode
        ? {
            orbitAngle: this.photoCamOrbitAngle,
            pitch: this.photoCamPitch,
            distance: this.photoCamDistance,
            fov: this.photoCamFov,
            filter: this.photoFilter
          }
        : null
    });
  }

  // Parked Vehicles at Luca & Miguel's Mansion (The Chamed: x: 1200, z: 1400)
  private spawnMansionVehicles() {
    const mansionVehiclesDef = [
      {
        id: 'mansion_luca_car',
        name: 'E-Type V12 GT (Luca)',
        mode: 'car' as LocomotionMode,
        x: 1192,
        z: 1358,
        color: '#dc2626',
        neon: '#ef4444'
      },
      {
        id: 'mansion_miguel_car',
        name: 'Charger V8 Interceptor (Miguel)',
        mode: 'car' as LocomotionMode,
        x: 1198,
        z: 1358,
        color: '#2563eb',
        neon: '#38bdf8'
      },
      {
        id: 'mansion_moto_cybersport',
        name: 'Moto CyberSport 1000 RR',
        mode: 'motorcycle' as LocomotionMode,
        x: 1204,
        z: 1358,
        color: '#059669',
        neon: '#34d399'
      },
      {
        id: 'mansion_bmx_stunt',
        name: 'Bicicleta BMX Freestyle',
        mode: 'bicycle' as LocomotionMode,
        x: 1208,
        z: 1358,
        color: '#d97706',
        neon: '#fbbf24'
      },
      {
        id: 'mansion_skate_carbon',
        name: 'Skate Pro Carbon',
        mode: 'skateboard' as LocomotionMode,
        x: 1212,
        z: 1358,
        color: '#7c3aed',
        neon: '#a78bfa'
      }
    ];

    for (const def of mansionVehiclesDef) {
      let mesh: THREE.Group;
      if (def.mode === 'car') {
        mesh = this.buildSportsCar(def.color, def.neon, true);
        mesh.position.y = 0.04;
      } else if (def.mode === 'motorcycle') {
        mesh = this.buildMotorcycle(def.color, def.neon);
      } else if (def.mode === 'bicycle') {
        mesh = this.buildBicycle(def.color);
      } else {
        mesh = this.buildSkateboard(def.neon);
      }

      const gy = this.getTerrainHeight(def.x, def.z);
      const groupWrapper = new THREE.Group();
      groupWrapper.position.set(def.x, gy, def.z);
      groupWrapper.rotation.y = 0; // Aligned with the driveway
      groupWrapper.add(mesh);

      // Add a subtle glowing ring indicator under parked vehicle
      const ringGeo = new THREE.RingGeometry(1.2, 1.45, 16);
      const ringMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(def.neon),
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.55
      });
      const ringMesh = new THREE.Mesh(ringGeo, ringMat);
      ringMesh.rotation.x = -Math.PI / 2;
      ringMesh.position.y = 0.05;
      groupWrapper.add(ringMesh);

      this.scene.add(groupWrapper);
      this.parkedVehicles.push({
        id: def.id,
        name: def.name,
        mode: def.mode,
        x: def.x,
        y: gy,
        z: def.z,
        heading: 0,
        mesh: groupWrapper,
        color: def.color
      });
    }
  }

  private updateNearbyVehiclePrompts() {
    if (this.locomotionMode !== 'on_foot' || this.isFallen) {
      this.nearbyVehiclePrompt = null;
      this.nearbyTrafficIndex = -1;
      return;
    }

    // 1. Check closest parked vehicle
    let bestParkedDist = 999;
    let bestParked: ParkedVehicleInstance | null = null;
    for (const pv of this.parkedVehicles) {
      const d = Math.hypot(this.posX - pv.x, this.posZ - pv.z);
      if (d < bestParkedDist) {
        bestParkedDist = d;
        bestParked = pv;
      }
    }

    // 2. Check closest civilian traffic car
    let bestTrafficDist = 999;
    let bestTrafficIdx = -1;
    for (let i = 0; i < this.trafficNpcs.length; i++) {
      const tc = this.trafficNpcs[i];
      const d = Math.hypot(this.posX - tc.x, this.posZ - tc.z);
      if (d < bestTrafficDist) {
        bestTrafficDist = d;
        bestTrafficIdx = i;
      }
    }
    this.nearbyTrafficIndex = bestTrafficDist < 4.8 ? bestTrafficIdx : -1;

    if (bestParked && bestParkedDist < 4.2) {
      this.nearbyVehiclePrompt = {
        id: bestParked.id,
        name: bestParked.name,
        mode: bestParked.mode,
        action: 'enter',
        distance: Number(bestParkedDist.toFixed(1))
      };
    } else if (bestTrafficIdx >= 0 && bestTrafficDist < 4.8) {
      this.nearbyVehiclePrompt = {
        id: `npc_traffic_${bestTrafficIdx}`,
        name: 'Sedan do Cidadão',
        mode: 'car',
        action: 'steal',
        distance: Number(bestTrafficDist.toFixed(1))
      };
    } else {
      this.nearbyVehiclePrompt = null;
    }
  }

  public exitCurrentVehicle(): boolean {
    if (this.locomotionMode === 'on_foot' || this.isFallen) return false;

    const parkedId = 'parked_' + Date.now();
    let mesh: THREE.Group;
    const carColor = this.carConfig?.color ?? '#dc2626';
    const neonColor = this.carConfig?.neonColor ?? '#ef4444';

    if (this.locomotionMode === 'car') {
      mesh = this.buildSportsCar(carColor, neonColor, true);
      mesh.position.y = 0.04;
    } else if (this.locomotionMode === 'motorcycle') {
      mesh = this.buildMotorcycle(carColor, neonColor);
    } else if (this.locomotionMode === 'bicycle') {
      mesh = this.buildBicycle(carColor);
    } else {
      mesh = this.buildSkateboard(neonColor);
    }

    const groupWrapper = new THREE.Group();
    groupWrapper.position.set(this.posX, this.posY, this.posZ);
    groupWrapper.rotation.y = this.heading;
    groupWrapper.add(mesh);

    // Glowing ground ring
    const ringGeo = new THREE.RingGeometry(1.2, 1.45, 16);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.55
    });
    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.rotation.x = -Math.PI / 2;
    ringMesh.position.y = 0.05;
    groupWrapper.add(ringMesh);

    this.scene.add(groupWrapper);
    this.parkedVehicles.push({
      id: parkedId,
      name: this.getModeDisplayName(this.locomotionMode),
      mode: this.locomotionMode,
      x: this.posX,
      y: this.posY,
      z: this.posZ,
      heading: this.heading,
      mesh: groupWrapper,
      color: carColor
    });

    // Step player out to the side
    this.posX += Math.cos(this.heading) * 1.6;
    this.posZ -= Math.sin(this.heading) * 1.6;
    this.speed = 0;
    this.velX = 0;
    this.velZ = 0;
    this.setLocomotionMode('on_foot');
    audioEngine.playPhoneBeep();
    this.dispatchTelemetry();
    return true;
  }

  public enterParkedVehicle(id: string): boolean {
    const idx = this.parkedVehicles.findIndex((v) => v.id === id);
    if (idx === -1) return false;
    const v = this.parkedVehicles[idx];
    const dist = Math.hypot(this.posX - v.x, this.posZ - v.z);
    if (dist > 5.5) return false;

    this.scene.remove(v.mesh);
    this.parkedVehicles.splice(idx, 1);

    this.posX = v.x;
    this.posY = v.y;
    this.posZ = v.z;
    this.heading = v.heading;
    this.setLocomotionMode(v.mode);
    this.speed = 0;
    this.syncVelocityFromSpeed();
    audioEngine.playPhoneBeep();
    this.dispatchTelemetry();
    return true;
  }

  public stealNearbyCivilianCar(trafficIdx?: number): boolean {
    if (this.locomotionMode !== 'on_foot' || this.isFallen) return false;
    const idx = trafficIdx ?? this.nearbyTrafficIndex;
    if (idx < 0 || idx >= this.trafficNpcs.length) return false;

    const car = this.trafficNpcs[idx];
    this.posX = car.x;
    this.posY = this.getTerrainHeight(car.x, car.z);
    this.posZ = car.z;
    this.heading = car.heading;
    this.speed = Math.max(30, car.speed);
    this.syncVelocityFromSpeed();
    this.setLocomotionMode('car');

    // Relocate this traffic car far away so player drives it
    car.x = car.fixedCoord + 800 * car.dir;
    car.z = car.fixedCoord + 800 * car.dir;

    // Raise police heat and trigger pursuit siren!
    this.heatLevel = Math.min(5, this.heatLevel + 1.5);
    this.isPolicePursuing = true;
    audioEngine.playPoliceAlertSound();
    this.dispatchTelemetry();
    return true;
  }

  public interactContextualVehicle(): boolean {
    if (this.locomotionMode !== 'on_foot') {
      return this.exitCurrentVehicle();
    }
    if (this.nearbyVehiclePrompt) {
      if (this.nearbyVehiclePrompt.action === 'steal') {
        return this.stealNearbyCivilianCar();
      } else {
        return this.enterParkedVehicle(this.nearbyVehiclePrompt.id);
      }
    }
    return false;
  }

  private getModeDisplayName(mode: LocomotionMode): string {
    switch (mode) {
      case 'car':
        return 'Carro Esportivo';
      case 'motorcycle':
        return 'Moto CyberSport';
      case 'bicycle':
        return 'Bicicleta BMX';
      case 'skateboard':
        return 'Skate Pro';
      default:
        return 'A Pé';
    }
  }

  // --- REPLAY & PHOTO MODE ---
  private recordReplaySnapshot(delta: number) {
    this.replayRecordTimer += delta;
    if (this.replayRecordTimer >= this.REPLAY_SAMPLE_INTERVAL) {
      this.replayRecordTimer = 0;
      const snap: ReplaySnapshot = {
        timeSec: performance.now() / 1000,
        posX: this.posX,
        posY: this.posY,
        posZ: this.posZ,
        velX: this.velX,
        velY: this.velY,
        velZ: this.velZ,
        heading: this.heading,
        speed: this.speed,
        steerAngle: this.steerAngle,
        driftAngle: this.driftAngle,
        isDrifting: this.isDrifting,
        isNitroActive: this.isNitroActive,
        locomotionMode: this.locomotionMode,
        playerHealth: this.playerHealth,
        heatLevel: this.heatLevel,
        driftScore: this.driftScore,
        isFallen: this.isFallen,
        bodyRoll: this.bodyRoll,
        bodyPitch: this.bodyPitch,
        wheelRot: this.wheelRot,
        suspOffset: this.suspOffset
      };
      this.replayHistory.push(snap);
      if (this.replayHistory.length > this.MAX_REPLAY_SAMPLES) {
        this.replayHistory.shift();
      }
    }
  }

  public enterPhotoMode() {
    if (this.isPhotoMode) return;
    this.isPhotoMode = true;
    this.isReplayPlaying = false;
    this.replayPlaybackSpeed = 1.0;
    this.replayCurrentIndex = Math.max(0, this.replayHistory.length - 1);
    this.photoCamOrbitAngle = this.heading + Math.PI;
    this.photoCamPitch = 0.28;
    this.photoCamDistance = 7.5;
    this.photoCamFov = 60;
    audioEngine.updateEngineSound(0, false, false, 'on_foot', 'concrete');
    this.updatePhotoCamera(0);
    this.dispatchTelemetry();
  }

  public exitPhotoMode() {
    if (!this.isPhotoMode) return;
    this.isPhotoMode = false;
    this.isReplayPlaying = false;
    // Restore visual pose to current live player state if not rewound
    if (this.replayHistory.length > 0) {
      const live = this.replayHistory[this.replayHistory.length - 1];
      this.applySnapshotToVisuals(live);
    }
    this.camera.fov = 65;
    this.camera.updateProjectionMatrix();
    this.dispatchTelemetry();
  }

  public togglePhotoMode() {
    if (this.isPhotoMode) {
      this.exitPhotoMode();
    } else {
      this.enterPhotoMode();
    }
  }

  public isPhotoModeActive(): boolean {
    return this.isPhotoMode;
  }

  public scrubReplay(ratio: number) {
    if (this.replayHistory.length === 0) return;
    const clampedRatio = Math.max(0, Math.min(1, ratio));
    this.replayCurrentIndex = Math.round(clampedRatio * (this.replayHistory.length - 1));
    this.applySnapshotToVisuals(this.replayHistory[this.replayCurrentIndex]);
    this.updatePhotoCamera(0);
    this.dispatchTelemetry();
  }

  public setReplayPlaying(playing: boolean) {
    this.isReplayPlaying = playing;
    this.dispatchTelemetry();
  }

  public setReplaySpeed(speed: number) {
    this.replayPlaybackSpeed = speed;
    this.dispatchTelemetry();
  }

  public stepReplay(seconds: number) {
    if (this.replayHistory.length === 0) return;
    const step = Math.round(seconds / this.REPLAY_SAMPLE_INTERVAL);
    this.replayCurrentIndex = Math.max(
      0,
      Math.min(this.replayHistory.length - 1, this.replayCurrentIndex + step)
    );
    this.applySnapshotToVisuals(this.replayHistory[this.replayCurrentIndex]);
    this.updatePhotoCamera(0);
    this.dispatchTelemetry();
  }

  public setPhotoCameraOrbit(yaw: number, pitch: number, dist: number) {
    this.photoCamOrbitAngle = yaw;
    this.photoCamPitch = Math.max(-0.35, Math.min(1.15, pitch));
    this.photoCamDistance = Math.max(2.2, Math.min(24, dist));
    this.updatePhotoCamera(0);
    this.dispatchTelemetry();
  }

  public setPhotoFov(fov: number) {
    this.photoCamFov = Math.max(25, Math.min(90, fov));
    this.camera.fov = this.photoCamFov;
    this.camera.updateProjectionMatrix();
    this.dispatchTelemetry();
  }

  public setPhotoFilter(filter: PhotoFilterId) {
    this.photoFilter = filter;
    this.dispatchTelemetry();
  }

  public async captureScreenshot(): Promise<string> {
    this.renderer.render(this.scene, this.camera);
    audioEngine.playCameraShutter();
    return this.renderer.domElement.toDataURL('image/png');
  }

  public rewindToCurrentReplayTime(): boolean {
    if (!this.isPhotoMode || this.replayHistory.length === 0) return false;
    const snap = this.replayHistory[this.replayCurrentIndex];
    if (!snap) return false;

    this.posX = snap.posX;
    this.posY = snap.posY;
    this.posZ = snap.posZ;
    this.velX = snap.velX;
    this.velY = snap.velY;
    this.velZ = snap.velZ;
    this.heading = snap.heading;
    this.speed = snap.speed;
    this.steerAngle = snap.steerAngle;
    this.driftAngle = snap.driftAngle;
    this.isDrifting = snap.isDrifting;
    this.isNitroActive = snap.isNitroActive;
    this.playerHealth = snap.playerHealth;
    this.heatLevel = snap.heatLevel;
    this.driftScore = snap.driftScore;
    this.setLocomotionMode(snap.locomotionMode);
    if (snap.isFallen) {
      this.triggerVehicleFall(false);
    } else {
      this.clearFallVisuals(true);
    }

    // Truncate history after this snapshot
    this.replayHistory = this.replayHistory.slice(0, this.replayCurrentIndex + 1);
    this.isPhotoMode = false;
    this.isReplayPlaying = false;
    this.camera.fov = 65;
    this.camera.updateProjectionMatrix();

    audioEngine.playTimeRewindSound();
    this.dispatchTelemetry();
    return true;
  }

  private applySnapshotToVisuals(snap: ReplaySnapshot) {
    if (!snap) return;
    this.playerRoot.position.set(snap.posX, snap.posY, snap.posZ);
    this.playerRoot.rotation.y = snap.heading;

    this.carGroup.visible = snap.locomotionMode === 'car';
    this.motoGroup.visible = snap.locomotionMode === 'motorcycle';
    this.bikeGroup.visible = snap.locomotionMode === 'bicycle';
    this.skateGroup.visible = snap.locomotionMode === 'skateboard';
    this.footGroup.visible = snap.locomotionMode === 'on_foot';

    if (snap.locomotionMode === 'car') {
      this.carGroup.rotation.z = snap.bodyRoll;
      this.carGroup.rotation.x = snap.bodyPitch;
      this.carGroup.position.y = 0.04 + snap.suspOffset;
    } else if (snap.locomotionMode === 'motorcycle') {
      this.motoGroup.rotation.z = -snap.steerAngle * 0.85 - snap.driftAngle * 0.35;
      this.motoGroup.rotation.x = snap.bodyPitch;
    } else if (snap.locomotionMode === 'bicycle') {
      this.bikeGroup.rotation.z = -snap.steerAngle * 0.65;
    } else if (snap.locomotionMode === 'skateboard') {
      this.skateGroup.rotation.z = -snap.steerAngle * 0.55;
    }

    if (this.frontLeftWheel && this.frontRightWheel) {
      this.frontLeftWheel.rotation.y = snap.steerAngle;
      this.frontRightWheel.rotation.y = snap.steerAngle;
    }
    if (this.frontLeftWheel) this.frontLeftWheel.rotation.x = snap.wheelRot;
    if (this.frontRightWheel) this.frontRightWheel.rotation.x = snap.wheelRot;
    if (this.rearLeftWheel) this.rearLeftWheel.rotation.x = snap.wheelRot;
    if (this.rearRightWheel) this.rearRightWheel.rotation.x = snap.wheelRot;
  }

  private updatePhotoCamera(_delta: number) {
    const snap =
      this.replayHistory[this.replayCurrentIndex] || {
        posX: this.posX,
        posY: this.posY,
        posZ: this.posZ
      };

    const targetX = snap.posX;
    const targetY = snap.posY + 1.25;
    const targetZ = snap.posZ;

    const cosPitch = Math.cos(this.photoCamPitch);
    const sinPitch = Math.sin(this.photoCamPitch);
    const camX = targetX + this.photoCamDistance * cosPitch * Math.sin(this.photoCamOrbitAngle);
    const camY = targetY + this.photoCamDistance * sinPitch;
    const camZ = targetZ + this.photoCamDistance * cosPitch * Math.cos(this.photoCamOrbitAngle);

    this.camera.position.set(camX, camY, camZ);
    this.camera.lookAt(targetX, targetY, targetZ);
    this.camera.fov = this.photoCamFov;
    this.camera.updateProjectionMatrix();
  }

  private updatePhotoMode(delta: number) {
    if (this.isReplayPlaying && this.replayHistory.length > 1) {
      this.replayPlaybackTimer += delta * this.replayPlaybackSpeed;
      if (this.replayPlaybackTimer >= this.REPLAY_SAMPLE_INTERVAL) {
        const steps = Math.floor(this.replayPlaybackTimer / this.REPLAY_SAMPLE_INTERVAL);
        this.replayPlaybackTimer -= steps * this.REPLAY_SAMPLE_INTERVAL;
        this.replayCurrentIndex = Math.min(
          this.replayHistory.length - 1,
          this.replayCurrentIndex + steps
        );
        if (this.replayCurrentIndex >= this.replayHistory.length - 1) {
          this.isReplayPlaying = false;
        }
        this.applySnapshotToVisuals(this.replayHistory[this.replayCurrentIndex]);
      }
    }
    this.updatePhotoCamera(delta);
    this.dispatchTelemetry();
  }

  private handleResize = () => {
    if (!this.container) return;
    const width = this.container.clientWidth;
    const height = this.container.clientHeight;
    this.camera.aspect = width / Math.max(height, 1);
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  };

  public destroy() {
    this.isRunning = false;
    if (this.animFrameId !== null) {
      cancelAnimationFrame(this.animFrameId);
    }
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    if (window.DeviceOrientationEvent) {
      window.removeEventListener('deviceorientation', this.handleDeviceOrientation);
    }
    audioEngine.stopAll();

    this.createdTextures.forEach((t) => t.dispose());
    this.smokeGeo.dispose();
    this.rainGeo.dispose();
    this.debrisGeo.dispose();
    this.debrisChunks.forEach((c) => {
      this.scene.remove(c.mesh);
      (c.mesh.material as THREE.Material).dispose();
    });
    this.debrisChunks = [];
    this.remotePeerVisuals.forEach((vis) => {
      this.scene.remove(vis.group);
    });
    this.remotePeerVisuals.clear();
    if (this.raceBeaconMesh) {
      this.scene.remove(this.raceBeaconMesh);
      this.raceBeaconMesh.geometry.dispose();
      (this.raceBeaconMesh.material as THREE.Material).dispose();
      this.raceBeaconMesh = null;
    }
    this.renderer.dispose();

    if (this.renderer && this.renderer.domElement && this.renderer.domElement.parentNode) {
      this.renderer.domElement.parentNode.removeChild(this.renderer.domElement);
    }
  }
}
