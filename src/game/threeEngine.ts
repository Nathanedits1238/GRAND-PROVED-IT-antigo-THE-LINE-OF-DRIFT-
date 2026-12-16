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
  NearbyBenchInfo,
  PhotoFilterId,
  PhotoCameraState,
  ReplayTimelineState,
  CameraMode,
  GraphicsQuality,
  CareerTraitId,
  CareerTraits,
  CareerBehaviorStats,
  CareerTraitMilestone,
  PedestrianBodyType,
  PedestrianDisposition,
  PedestrianFaceExpression,
  DialogueTone,
  PedestrianMemoryRecord,
  NearbyPedestrianInfo,
  PedestrianBubbleState,
  CutsceneScript,
  CutsceneActorAction,
  CutsceneTelemetryState,
  GameLanguage,
  InventorySlotCategory,
  InventorySlotState,
  InventorySnapshot,
  NearbyPickupInfo,
  HandheldVisualKind,
  StoryCharacterId,
  EasterEggId,
  WorldModifierConfig,
  NearbyEasterEggInfo
} from '../types/game';
import {
  ACCESSIBLE_LOCATIONS,
  CAREER_TRAIT_META,
  DEFAULT_CAREER_BEHAVIOR,
  DEFAULT_CAREER_TRAITS,
  DEFAULT_CHARACTER,
  DEFAULT_WORLD_MODIFIERS,
  INVENTORY_ITEMS,
  STORY_CAST_BY_ID,
  createDefaultInventorySlots,
  getDifficultyPreset
} from '../data/gameData';
import { audioEngine, CityEnvironment, GroundSurfaceType } from '../audio/audioEngine';
import { t, getLocationTypeLabel, localizeHouseSubtitle, getInventoryLabel } from '../i18n/translations';
import { detectDeviceGraphicsCapability } from '../utils/deviceCapabilities';
import {
  ArticulatedRig,
  CharacterRagdollState,
  FootIKSample,
  FootIKBlendState,
  createFootIKBlendState,
  revertFootIKOffsets,
  applyArticulatedFootIK,
  createRagdollState,
  injectRagdollShock,
  stepCharacterRagdoll,
  applyRagdollToRig,
  applyArticulatedWalkGait,
  applyArticulatedIdlePose,
  applyArticulatedAirbornePose,
  applyArticulatedSitPose,
  applyArticulatedGestureOverlay
} from './ragdollPhysics';
import {
  VehicleVisualSpec,
  extractVehicleVisualSpec,
  createBodyPaintMaterial,
  createCharacterFabricMaterial,
  createHoodLiveryTexture,
  createSideLiveryTexture,
  createCharacterEmblemTexture,
  buildCustomSpoilerAssembly,
  getWheelRimMaterialProps
} from './vehicleCustomization3D';
import { buildCompositeVehicleMesh, createBusSignTexture, createTaxiSignTexture } from './vehicleBodyBuilders3D';
import {
  buildAlansFamilyCabin,
  buildCityMaquetteDiorama,
  buildInfinityBlasterMesh,
  buildSaveDateMuralMesh,
  buildTurboSneakersMesh
} from './easterEggs3D';
import { WheelFinishId } from '../types/game';

export interface CityBlockRect {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  biome: 'city' | 'forest' | 'desert';
  isAlleyQuarter?: boolean;
  minY?: number;
  topY?: number;
  walkableTop?: boolean;
  noStepUp?: boolean;
  disabled?: boolean;
}

export interface CylinderCollider {
  x: number;
  z: number;
  radius: number;
  minY?: number;
  topY: number;
  disabled?: boolean;
}

export interface DestructibleLampProp {
  x: number;
  z: number;
  baseY: number;
  group: THREE.Group;
  pivotGroup: THREE.Group;
  bulbMat: THREE.MeshBasicMaterial;
  lightPool: THREE.Mesh;
  collider: CylinderCollider;
  isKnocked: boolean;
  tipAngle: number;
  tipVel: number;
  fallDirAngle: number;
  slideVx: number;
  slideVz: number;
}

export interface KnockableStreetProp {
  kind: 'trash_bin' | 'garbage_bag' | 'hydrant';
  x: number;
  z: number;
  y: number;
  baseY: number;
  radius: number;
  group: THREE.Group;
  isKnocked: boolean;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  rz: number;
  collider?: CylinderCollider;
}

export interface InteractiveBench {
  id: string;
  label: string;
  x: number;
  z: number;
  seatY: number;
  facingHeading: number;
  group: THREE.Group;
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
  nearbyBench?: NearbyBenchInfo | null;
  isSitting: boolean;
  isPhotoMode: boolean;
  replayTimeline?: ReplayTimelineState | null;
  photoCamera?: PhotoCameraState | null;
  isPaused: boolean;
  cameraMode: CameraMode;
  visionBlur: number;
  careerTraits: CareerTraits;
  recentTraitMilestone: CareerTraitMilestone | null;
  trainSpeed: number;
  isTrainDerailed: boolean;
  trainMode: 'steam' | 'electric' | null;
  trainStationName?: string | null;
  trainSwitchPrompt?: { label: string; isSiding: boolean } | null;
  isTrainNearBuffer?: boolean;
  nearbyPedestrian?: NearbyPedestrianInfo | null;
  pedestrianBubble?: PedestrianBubbleState | null;
  cutscene?: CutsceneTelemetryState | null;
  isGamepadConnected?: boolean;
  gamepadName?: string;
  phoneBattery: number;
  fuelLevel: number;
  inventory: InventorySnapshot;
  nearbyPickup?: NearbyPickupInfo | null;
  isDrivingPoliceCruiser: boolean;
  policeDisguiseActive: boolean;
  policeDisguiseRemainingSec: number;
  policeDisguiseMaxSec: number;
  policeSuspicion: number;
  policeDisguiseBlown: boolean;
  policeSuspicionReason: string | null;
  nearbyEasterEgg?: NearbyEasterEggInfo | null;
  hasTurboSneakers?: boolean;
  turboSneakersActive?: boolean;
  activeEasterEggWeapon?: boolean;
  worldModifiers?: WorldModifierConfig;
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
  isPoliceCruiser?: boolean;
  disguiseRemainingSec?: number;
  disguiseMaxSec?: number;
  disguiseBlown?: boolean;
  suspicion?: number;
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
  isDrivingPoliceCruiser?: boolean;
  playerHealth: number;
  heatLevel: number;
  driftScore: number;
  isFallen: boolean;
  isSitting?: boolean;
  bodyRoll: number;
  bodyPitch: number;
  wheelRot: number;
  suspOffset: number;
}

const _tempLook = new THREE.Vector3();
const _tempInstObj = new THREE.Object3D();

export const CITY_WORLD_LIMIT = 1920;

export const ATLAS_DRIVABLE_ZONES: AtlasLandZone[] = [
  // Unified Continuous Mega-Atlas (The Jounnte, The Chamed & The Laymed fully connected with zero gaps)
  { minX: -1800, maxX: 1800, minZ: -1800, maxZ: 1800, biome: 'city', label: 'Mega-Atlas Unificado' },
  { minX: 720, maxX: 1080, minZ: 300, maxZ: 800, biome: 'city', label: 'Praia & Costa' },
  { minX: -1080, maxX: 440, minZ: 680, maxZ: 1160, biome: 'forest', label: 'Avenida Principal' },
  { minX: -1800, maxX: -1020, minZ: -1760, maxZ: -600, biome: 'desert', label: 'Vales do Deserto' }
];

export const ATLAS_BORDER_GATES: BorderGateDef[] = [];

export function getMapSpawnPoint(_mapId?: MapId): { x: number; z: number; heading: number } {
  // Always spawn the player at Mansão L&M courtyard in The Chamed, facing the main portico
  return { x: 282, z: 356, heading: 0 };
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

  return blocks;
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
  private policePlayerGroup!: THREE.Group;
  private policePlayerBeaconRed: THREE.Mesh | null = null;
  private policePlayerBeaconBlue: THREE.Mesh | null = null;
  private policeWheels: {
    fl: THREE.Group | null;
    fr: THREE.Group | null;
    rl: THREE.Group | null;
    rr: THREE.Group | null;
  } = { fl: null, fr: null, rl: null, rr: null };
  private policePlayerStrobeTimer = 0;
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
  private playerRig: ArticulatedRig | null = null;
  private playerFootIkState: FootIKBlendState = createFootIKBlendState();
  private ikSampleLeft: FootIKSample = { groundDeltaY: 0, pitchX: 0, rollZ: 0 };
  private ikSampleRight: FootIKSample = { groundDeltaY: 0, pitchX: 0, rollZ: 0 };
  private playerRagdoll: CharacterRagdollState | null = null;
  private walkPhase = 0;
  private animClockSec = 0;

  // Dynamic Vehicle & Building Deformation System
  private vehicleDamage = {
    frontCrunch: 0,
    rearCrunch: 0,
    leftCrunch: 0,
    rightCrunch: 0,
    hoodBend: 0,
    wingTear: 0,
    hlLBroken: false,
    hlRBroken: false,
    tlLBroken: false,
    tlRBroken: false,
    // Moto
    forkBend: 0,
    handlebarTwist: 0,
    exhaustSag: 0,
    tankDent: 0
  };

  private carDeformableParts: {
    hood: THREE.Mesh;
    chassis: THREE.Mesh;
    rearBumper: THREE.Mesh;
    cabin: THREE.Mesh;
    wing: THREE.Object3D;
    postL: THREE.Object3D;
    postR: THREE.Object3D;
    hlL: THREE.Mesh;
    hlR: THREE.Mesh;
    tlL: THREE.Mesh;
    tlR: THREE.Mesh;
    hlMatL: THREE.MeshBasicMaterial;
    hlMatR: THREE.MeshBasicMaterial;
    tlMatL: THREE.MeshStandardMaterial;
    tlMatR: THREE.MeshStandardMaterial;
    headGlow: THREE.PointLight | null;
  } | null = null;

  private droppedCarDeformableParts: {
    hood: THREE.Mesh;
    chassis: THREE.Mesh;
    rearBumper: THREE.Mesh;
    cabin: THREE.Mesh;
    wing: THREE.Object3D;
    postL: THREE.Object3D;
    postR: THREE.Object3D;
    hlL: THREE.Mesh;
    hlR: THREE.Mesh;
    tlL: THREE.Mesh;
    tlR: THREE.Mesh;
    hlMatL: THREE.MeshBasicMaterial;
    hlMatR: THREE.MeshBasicMaterial;
    tlMatL: THREE.MeshStandardMaterial;
    tlMatR: THREE.MeshStandardMaterial;
    headGlow: THREE.PointLight | null;
  } | null = null;

  private motoDeformableParts: {
    forkGroup: THREE.Group;
    handleBar: THREE.Mesh;
    headlight: THREE.Mesh;
    tank: THREE.Mesh;
    tail: THREE.Mesh;
    exhaust: THREE.Mesh;
    hlMat: THREE.MeshBasicMaterial;
  } | null = null;

  private droppedMotoDeformableParts: {
    forkGroup: THREE.Group;
    handleBar: THREE.Mesh;
    headlight: THREE.Mesh;
    tank: THREE.Mesh;
    tail: THREE.Mesh;
    exhaust: THREE.Mesh;
    hlMat: THREE.MeshBasicMaterial;
  } | null = null;

  private wallImpactCraters: {
    group: THREE.Group;
    x: number;
    y: number;
    z: number;
    createdAt: number;
  }[] = [];
  private readonly MAX_WALL_CRATERS = 36;

  private mapId: MapId;
  private activeBlocks: CityBlockRect[] = [];
  private sidewalkBlocks: Array<CityBlockRect & { heightOffset: number }> = [];
  private readonly SIDEWALK_HEIGHT = 0.16;
  private cylinderColliders: CylinderCollider[] = [];
  private boxGrid = new Map<string, number[]>();
  private cylGrid = new Map<string, number[]>();
  private readonly GRID_CELL_SIZE = 64;

  // Interactive & Destructible World Decorations
  private destructibleLamps: DestructibleLampProp[] = [];
  private activeKnockedLamps: DestructibleLampProp[] = [];
  private knockableProps: KnockableStreetProp[] = [];
  private activeKnockedProps: KnockableStreetProp[] = [];
  private interactiveBenches: InteractiveBench[] = [];
  private isSitting = false;
  private sittingBench: InteractiveBench | null = null;
  private nearbyBench: NearbyBenchInfo | null = null;

  private locomotionMode: LocomotionMode;
  private equippedVehicleMode: LocomotionMode = 'car';
  private equippedHandlingFactor = 1.0;
  private jumpRequested = false;
  private carBaseStats: { maxSpeed: number; accelPower: number; brakePower: number };
  private collisionRadius = 1.1;

  // Police Cruisers
  private policeCars: {
    mesh: THREE.Group;
    x: number;
    z: number;
    heading: number;
    speed: number;
    health: number;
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
  private sharedCopBeaconLight: THREE.PointLight | null = null;
  private isDrivingPoliceCruiser = false;
  private policeDisguiseActive = false;
  private policeDisguiseRemainingSec = 0;
  private policeDisguiseMaxSec = 32;
  private policeSuspicion = 0;
  private policeDisguiseBlown = false;
  private policeSuspicionReason: string | null = null;
  private policeSuspicionClearTimer = 0;

  // Pedestrian NPCs (sidewalks, street corners & crosswalks with articulated rigs, ragdoll physics, 3D faces, body types, varied heights & memory)
  private pedestrianNpcs: {
    id: string;
    name: string;
    bodyType: PedestrianBodyType;
    heightCm: number;
    group: THREE.Group;
    rig: ArticulatedRig;
    footIk: FootIKBlendState;
    ragdoll: CharacterRagdollState | null;
    leftBrow: THREE.Mesh;
    rightBrow: THREE.Mesh;
    mouthMesh: THREE.Mesh;
    x: number;
    y: number;
    z: number;
    vy: number;
    isAirborne: boolean;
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
    slopeStuckTimer: number;
    heavyImpactDespawn: boolean;
    isDespawned: boolean;
    respawnTimer: number;
    fleeTimer: number;
    reactionTimer: number;
    reactionKind: 'none' | 'wave' | 'anger' | 'panic';
    hasReactedOnSpawn: boolean;
    disposition: PedestrianDisposition;
    expression: PedestrianFaceExpression;
    lastPlayerLine: string;
    lastNpcReply: string;
    lastTone: DialogueTone;
    interactionCount: number;
    respawnCount: number;
  }[] = [];
  private pedestrianMemories: Record<string, PedestrianMemoryRecord> = {};
  private nearbyPedestrian: NearbyPedestrianInfo | null = null;
  private activePedestrianBubble: PedestrianBubbleState | null = null;

  // Civilian Traffic NPCs cruising streets
  private trafficNpcs: {
    mesh: THREE.Group;
    x: number;
    z: number;
    heading: number;
    targetHeading: number;
    speed: number;
    baseSpeed: number;
    axis: 'ns' | 'ew';
    fixedCoord: number;
    minBound: number;
    maxBound: number;
    dir: 1 | -1;
    yieldTimer: number;
    pushVelX: number;
    pushVelZ: number;
    angularVel: number;
    impactTilt: number;
    honkTimer: number;
  }[] = [];

  // Mountain Tramway (Bonde da Serra) to climb mountain heights
  private mountainTramGroup!: THREE.Group;
  private mountainTramProgress = 0.05;
  private mountainTramDirection: 1 | -1 = 1;
  private mountainTramDwellTimer = 0.0;
  private isRidingMountainTram = false;
  private mountainTramBasePos = new THREE.Vector3(-180, 5.2, 460);
  private mountainTramSummitPos = new THREE.Vector3(-420, 78.5, 760);

  // Breadcrumb trail of player positions so police follow around corners behind the player
  private playerTrail: Array<{ x: number; z: number }> = [];

  // Dual Railroad Networks (Electric & Metal/Steam)
  private trainSteamGroup!: THREE.Group;
  private trainElectricGroup!: THREE.Group;
  private railroadTrackGroup!: THREE.Group;

  // Dedicated curves for both lines and their dead-end sidings
  private railroadSteamCurve!: THREE.CatmullRomCurve3;
  private railroadSteamSidingCurve!: THREE.CatmullRomCurve3;
  private railroadElectricCurve!: THREE.CatmullRomCurve3;
  private railroadElectricSidingCurve!: THREE.CatmullRomCurve3;

  // Track branch states ('main' or 'siding')
  private steamTrackBranch: 'main' | 'siding' = 'main';
  private electricTrackBranch: 'main' | 'siding' = 'main';
  private steamSwitchSetToSiding = false;
  private electricSwitchSetToSiding = false;

  private trainSteamProgress = 0.15;
  private trainSteamSpeed = 45;
  private trainElectricProgress = 0.65;
  private trainElectricSpeed = 65;
  private trainSpeedVal = 50;
  private isTrainDerailed = false;
  private trainDerailX = 0;
  private trainDerailY = 0;
  private trainDerailZ = 0;
  private trainDerailHeading = 0;
  private trainDerailVx = 0;
  private trainDerailVelY = 0;
  private trainDerailVz = 0;
  private trainDerailRoll = 0;
  private trainDerailTimer = 0;
  private trainWhistleTimer = 0;

  // Elevated Rooftop Platforms, Access Ramps & Viaduct Clearance Samples
  private elevatedPlatforms: Array<{ minX: number; maxX: number; minZ: number; maxZ: number; topY: number }> = [];
  private stationRamps: Array<{
    minX: number;
    maxX: number;
    minZ: number;
    maxZ: number;
    axis: 'x' | 'z';
    startCoord: number;
    endCoord: number;
    baseY: number;
    topY: number;
  }> = [];
  private viaductClearanceSamples: Array<{ x: number; y: number; z: number }> = [];

  // Buffer stop barrier physical impact states
  private steamBufferBounceTimer = 0;
  private electricBufferBounceTimer = 0;

  // Visual switch lanterns & station tracking
  private steamSwitchLanternMesh: THREE.Mesh | null = null;
  private electricSwitchLanternMesh: THREE.Mesh | null = null;
  private currentTrainStation: string | null = null;
  private nearbySwitchPrompt: { label: string; isSiding: boolean } | null = null;
  private isNearBufferStop = false;

  private graphicsQuality: 'low' | 'medium' | 'high' | 'ultra' = 'high';
  private keyLight: THREE.DirectionalLight | null = null;
  private envTexture: THREE.Texture | null = null;
  private playerHeadGlow: THREE.PointLight | null = null;
  private trainSpotLight: THREE.SpotLight | null = null;
  private electricSpotLight: THREE.SpotLight | null = null;
  private readonly rampLocations = ACCESSIBLE_LOCATIONS.filter((l) => Boolean(l.rampSpec));
  private cullableDecorProps: Array<{ obj: THREE.Object3D; x: number; z: number }> = [];
  private instancedRoadMeshes: THREE.InstancedMesh[] = [];
  private cullScanCursor = 0;
  private perfFrameCounter = 0;
  private lastTelemetryDispatchMs = 0;
  private lastTelemetryStateKey = '';
  private worldTime: 'day' | 'afternoon' | 'night' | 'dawn' | 'dynamic' = 'day';
  private worldWeather: 'sunny' | 'rain' | 'fog' | 'dynamic' = 'sunny';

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
  private wheelRot = 0;
  private nitroAmount = 100;
  private isNitroActive = false;
  private playerHealth = 100;

  // Vehicle crash / tip-over & airborne ragdoll physics
  private droppedCarGroup!: THREE.Group;
  private droppedPoliceCarGroup!: THREE.Group;
  private droppedMotoGroup!: THREE.Group;
  private droppedBikeGroup!: THREE.Group;
  private droppedSkateGroup!: THREE.Group;
  private fallenFromMode: LocomotionMode = 'car';
  private fallenFromPoliceCruiser = false;
  private fallenVehicleColor = '#dc2626';
  private fallenVehicleNeon = '#ef4444';
  private fallenFromLeanTip = false;
  private leanInstability = 0;
  private isFallen = false;
  private fallTimer = 0;
  private ragdollSlopeStuckTimer = 0;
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
  private allowDerailment = true;

  // Heat & Pursuit State (Infinite mode: police patrol until triggered, escape resets wave)
  private heatLevel = 2;
  private disablePolice = false;
  private isPolicePursuing = false;
  private escapeProgress = 0;
  private copsDestroyedCount = 0;
  private escapesCompletedCount = 0;
  private isBusted = false;
  private gameOverReason: 'busted' | 'hp_zero' | null = null;
  private deathSlowMoScale = 1.0;
  private deathOrbitAngle = 0;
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

  private walkableInteriors: {
    loc: AccessibleLocationDef;
    buildingX: number;
    buildingZ: number;
    facingRotY: number;
    halfW: number;
    halfD: number;
    groundY: number;
    wallH: number;
    interiorGroup: THREE.Group;
    roofGroup: THREE.Group;
    lightColor: number;
  }[] = [];
  private activeWalkInInterior: {
    loc: AccessibleLocationDef;
    buildingX: number;
    buildingZ: number;
    facingRotY: number;
    halfW: number;
    halfD: number;
    groundY: number;
    wallH: number;
  } | null = null;
  private animatedDoors: {
    group: THREE.Group;
    pivotL: THREE.Group;
    pivotR: THREE.Group | null;
    worldX: number;
    worldZ: number;
    openAmt: number;
    triggerDist: number;
    closedCollider?: CityBlockRect;
    openColliders?: CityBlockRect[];
  }[] = [];
  private worldPickups: {
    id: string;
    itemId: string;
    slotIndex: number;
    x: number;
    y: number;
    z: number;
    baseY: number;
    mesh: THREE.Group;
    ringMesh: THREE.Mesh;
    collected: boolean;
    respawnAt: number;
    hideGlow?: boolean;
  }[] = [];
  private activeTracerBullets: {
    mesh: THREE.Mesh;
    vx: number;
    vy: number;
    vz: number;
    life: number;
    damage?: number;
    isInfinite?: boolean;
  }[] = [];
  private saveStartedAt = new Date().toISOString();
  private playerNickname = 'Piloto';
  private worldModifiers: WorldModifierConfig = { ...DEFAULT_WORLD_MODIFIERS };
  private hasTurboSneakers = false;
  private turboSneakersActive = false;
  private playerShoeMat: THREE.MeshStandardMaterial | null = null;
  private playerSoleMat: THREE.MeshStandardMaterial | null = null;
  private defaultShoeColorHex = '#111827';
  private defaultSoleColorHex = '#e2e8f0';
  private cityTowerWalls: {
    cx: number;
    cz: number;
    bW: number;
    bD: number;
    groundY: number;
    actualTop: number;
  }[] = [];
  private easterEggInteractables: {
    id: EasterEggId;
    title: string;
    subtitle: string;
    actionLabel: string;
    x: number;
    z: number;
    radius: number;
    extraText?: string;
  }[] = [];
  private nearbyEasterEgg: NearbyEasterEggInfo | null = null;
  private onEasterEggDiscoveredCallback?: (eggId: EasterEggId, extraText?: string) => void;
  private onEasterEggInteractCallback?: (eggId: EasterEggId, extraText?: string) => void;
  private trashSneakersAnimState: {
    mesh: THREE.Group;
    emissiveMat: THREE.MeshStandardMaterial;
    light: THREE.PointLight | null;
    glowOrb: THREE.Mesh;
    pickupId: string;
  } | null = null;
  private maquetteAnimState: {
    holoRimMat: THREE.MeshStandardMaterial;
    cityCluster: THREE.Group;
  } | null = null;
  private phoneBattery = 100;
  private fuelLevel = 100;
  private inventorySlots: InventorySlotState[] = createDefaultInventorySlots();
  private activeInventorySlot = 1;
  private bagUnlocked = false;
  private ammoCount = 24;
  private hasSilencer = false;
  private hasScope = false;
  private hasExtendedMag = false;
  private flashlightOn = true;
  private nearbyPickup: NearbyPickupInfo | null = null;
  private playerRightHandAnchor: THREE.Group | null = null;
  private playerHandSpotLight: THREE.SpotLight | null = null;
  private lastShotMs = 0;
  private sharedInteriorLight: THREE.PointLight | null = null;
  private sharedArchTextures: Record<string, THREE.CanvasTexture> = {};
  private sharedArchMaterials: Record<string, THREE.MeshStandardMaterial> = {};
  private sharedArchBoxGeo = new THREE.BoxGeometry(1, 1, 1);
  private sharedArchCylGeo = new THREE.CylinderGeometry(1, 1, 1, 12);

  // Destructible Buildings (Walls, Doors, Windows & Inside-Only Interiors) & Debris Chunks
  private destructibleBuildings: {
    loc: AccessibleLocationDef;
    buildingX: number;
    buildingZ: number;
    facingRotY: number;
    halfW: number;
    halfD: number;
    groundY: number;
    wallH: number;
    interiorGroup: THREE.Group;
    roofGroup: THREE.Group;
    parts: {
      kind: 'wall' | 'door' | 'window';
      mesh: THREE.Object3D;
      collider: CityBlockRect;
      hits: number;
      isDestroyed: boolean;
    }[];
    isBreached: boolean;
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

  // Camera & Pause Settings
  private cameraMode: CameraMode = 'chase';
  private targetCamLook = new THREE.Vector3();
  private isPaused = false;
  private currentEngineRpm = 900;
  private currentEngineGear = 1;

  // Input states
  public inputThrottle = 0;
  public inputBrake = 0;
  public inputSteer = 0;
  public inputHandbrake = false;
  public inputNitro = false;
  private gyroEnabled = false;
  private gyroSensitivity = 1.0;
  private steeringDeadzone = 0.1;

  // Gamepad & Hardware Input Tracking
  public isGamepadConnected = false;
  public gamepadName = '';
  private lastGamepadButtons: boolean[] = [];
  private isKeyboardThrottle = false;
  private isKeyboardBrake = false;
  private isKeyboardSteer = false;
  private isKeyboardHandbrake = false;
  private isKeyboardNitro = false;
  private isPointerDownThrottle = false;
  private isPointerDownBrake = false;
  private isPointerDragging = false;
  private pointerStartX = 0;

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

  // Progressive Career Traits & Blurred Vision System
  private careerTraits: CareerTraits = { ...DEFAULT_CAREER_TRAITS };
  private careerBehavior: CareerBehaviorStats = { ...DEFAULT_CAREER_BEHAVIOR };
  private onCareerTraitsUpdateCallback?: (
    traits: CareerTraits,
    behavior: CareerBehaviorStats
  ) => void;
  private traitSyncTimer = 0;
  private visionBlurAmount = 0;
  private madnessEpisodeTimer = 0;
  private madnessEpisodeCooldown = 14;
  private recentCrashTimer = 0;
  private carRamCooldown = 0;
  private recentTraitMilestone: CareerTraitMilestone | null = null;

  // Real-Time 3D Cinematic Cutscene Director
  private activeCutscene: CutsceneScript | null = null;
  private cutsceneBeatIndex = 0;
  private cutsceneBeatTimer = 0;
  private cutsceneTotalElapsed = 0;
  private cutsceneGroup: THREE.Group | null = null;
  private cutsceneActors: {
    role: 'player' | 'companion' | 'extra';
    group: THREE.Group;
    rig: ArticulatedRig;
    footIk: FootIKBlendState;
    ragdoll: CharacterRagdollState | null;
    baseX: number;
    baseY: number;
    baseZ: number;
    baseRotY: number;
    phase: number;
    lastAction: CutsceneActorAction;
    vx: number;
    vy: number;
    vz: number;
  }[] = [];
  private cutsceneCopProp: {
    group: THREE.Group;
    beaconRed: THREE.Mesh;
    beaconBlue: THREE.Mesh;
    strobeTimer: number;
  } | null = null;
  private cutsceneCarAnchor: { x: number; y: number; z: number; heading: number } | null = null;
  private cutsceneAnchorPos = { x: 0, y: 0, z: 0, heading: 0 };
  private cutsceneSavedPlayer: {
    posX: number;
    posY: number;
    posZ: number;
    heading: number;
    locomotionMode: LocomotionMode;
    cameraMode: CameraMode;
  } | null = null;
  private onCutsceneCompleteCallback?: (script: CutsceneScript) => void;
  private language: GameLanguage = 'pt';

  constructor(
    container: HTMLElement,
    carConfig: Vehicle,
    options: {
      mapId?: MapId;
      locomotionMode?: LocomotionMode;
      initialHeat?: number;
      gyroEnabled?: boolean;
      gyroSensitivity?: number;
      steeringDeadzone?: number;
      graphicsQuality?: 'low' | 'medium' | 'high' | 'ultra';
      difficulty?: DifficultyLevel;
      language?: GameLanguage;
      character?: CharacterProfileConfig;
      allowDerailment?: boolean;
      disablePolice?: boolean;
      careerTraits?: CareerTraits;
      careerBehavior?: CareerBehaviorStats;
      onTelemetry?: (data: GameTelemetry) => void;
      onEscape?: () => void;
      onBusted?: (reason: 'busted' | 'hp_zero') => void;
      onEnterLocation?: (locationId: string) => void;
      onBuildingDestroyed?: (locationId: string) => void;
      onWoodenRampJump?: (locationId: string) => void;
      onCopDestroyed?: () => void;
      onRaceTargetReached?: () => void;
      onCareerTraitsUpdate?: (traits: CareerTraits, behavior: CareerBehaviorStats) => void;
      onCutsceneComplete?: (script: CutsceneScript) => void;
      worldTime?: 'day' | 'afternoon' | 'night' | 'dawn' | 'dynamic';
      worldWeather?: 'sunny' | 'rain' | 'fog' | 'dynamic';
      saveStartedAt?: string;
      playerNickname?: string;
      onEasterEggDiscovered?: (eggId: EasterEggId, extraText?: string) => void;
      onEasterEggInteract?: (eggId: EasterEggId, extraText?: string) => void;
    } = {}
  ) {
    this.container = container;
    this.carConfig = carConfig;
    this.mapId = options.mapId ?? 'the_jounnte';
    this.locomotionMode = 'on_foot';
    this.activeBlocks = [];
    this.disablePolice = Boolean(options.disablePolice);
    this.heatLevel = this.disablePolice ? 0 : (options.initialHeat ?? 2);
    this.gyroEnabled = options.gyroEnabled ?? false;
    this.setGyroSensitivity(options.gyroSensitivity ?? 1.0);
    this.setSteeringDeadzone(options.steeringDeadzone ?? 0.1);
    this.difficultyConfig = getDifficultyPreset(options.difficulty);
    this.language = options.language ?? 'pt';
    this.armorLevel = carConfig.levelArmor ?? 1;
    this.characterConfig = { ...DEFAULT_CHARACTER, ...(options.character ?? {}) };
    this.allowDerailment = options.allowDerailment ?? true;
    this.careerTraits = { ...DEFAULT_CAREER_TRAITS, ...(options.careerTraits ?? {}) };
    this.careerBehavior = { ...DEFAULT_CAREER_BEHAVIOR, ...(options.careerBehavior ?? {}) };
    this.worldTime = options.worldTime ?? 'day';
    this.worldWeather = options.worldWeather ?? 'sunny';
    this.saveStartedAt = options.saveStartedAt || new Date().toISOString();
    this.playerNickname = options.playerNickname || 'Piloto';
    this.defaultShoeColorHex = this.characterConfig.shoeColor || '#111827';
    this.defaultSoleColorHex = this.characterConfig.shoeAccentColor || '#e2e8f0';
    this.onTelemetryCallback = options.onTelemetry;
    this.onEscapeCallback = options.onEscape;
    this.onBustedCallback = options.onBusted;
    this.onEnterLocationCallback = options.onEnterLocation;
    this.onBuildingDestroyedCallback = options.onBuildingDestroyed;
    this.onWoodenRampJumpCallback = options.onWoodenRampJump;
    this.onCopDestroyedCallback = options.onCopDestroyed;
    this.onRaceTargetReachedCallback = options.onRaceTargetReached;
    this.onCareerTraitsUpdateCallback = options.onCareerTraitsUpdate;
    this.onCutsceneCompleteCallback = options.onCutsceneComplete;
    this.onEasterEggDiscoveredCallback = options.onEasterEggDiscovered;
    this.onEasterEggInteractCallback = options.onEasterEggInteract;

    const deviceCap = detectDeviceGraphicsCapability();
    const requestedQuality = options.graphicsQuality ?? 'high';
    this.graphicsQuality =
      requestedQuality === 'ultra' && !deviceCap.ultraSupported ? 'high' : requestedQuality;

    if (this.graphicsQuality === 'low') {
      this.smokeCount = 36;
      this.rainCount = 60;
    } else if (this.graphicsQuality === 'medium') {
      this.smokeCount = 80;
      this.rainCount = 140;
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
    this.mapId = 'the_chamed';

    this.equippedVehicleMode = this.getVehicleModeFromCategory(carConfig.category);
    const lvlEngine = carConfig.levelEngine ?? 1;
    const lvlHandling = carConfig.levelHandling ?? 1;
    this.equippedHandlingFactor = Math.max(
      0.85,
      Math.min(1.45, ((carConfig.handling ?? 75) / 75) * (1 + (lvlHandling - 1) * 0.055))
    );
    const speedStep =
      this.equippedVehicleMode === 'bicycle' || this.equippedVehicleMode === 'skateboard' ? 6 : 15;
    const accelScale =
      this.equippedVehicleMode === 'bicycle' || this.equippedVehicleMode === 'skateboard' ? 0.55 : 0.85;
    const baseAccelFloor =
      this.equippedVehicleMode === 'motorcycle'
        ? 128
        : this.equippedVehicleMode === 'bicycle'
        ? 54
        : this.equippedVehicleMode === 'skateboard'
        ? 46
        : 122;

    this.carBaseStats = {
      maxSpeed: carConfig.topSpeed + (lvlEngine - 1) * speedStep,
      accelPower: baseAccelFloor + carConfig.acceleration * accelScale + (lvlEngine - 1) * 10,
      brakePower:
        (this.equippedVehicleMode === 'bicycle' || this.equippedVehicleMode === 'skateboard' ? 105 : 185) +
        (carConfig.braking ?? 70) * 0.72
    };
    this.maxSpeed = this.carBaseStats.maxSpeed;
    this.accelPower = this.carBaseStats.accelPower;
    this.brakePower = this.carBaseStats.brakePower;

    const isSoftwareGl = deviceCap.isSoftwareRenderer;

    // Biome-specific overcast serious sky & atmospheric haze colors (spawn starts at Mansão L&M in The Chamed)
    const skyHex = 0x566168; // Overcast alpine mist sky

    const fogDensity =
      this.graphicsQuality === 'ultra'
        ? 0.00068
        : this.graphicsQuality === 'high'
        ? 0.00085
        : this.graphicsQuality === 'medium'
        ? 0.00155
        : 0.0024;

    const cameraFar =
      this.graphicsQuality === 'ultra'
        ? 3800
        : this.graphicsQuality === 'high'
        ? 2900
        : this.graphicsQuality === 'medium'
        ? 950
        : 580;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(skyHex);
    this.scene.fog = new THREE.FogExp2(skyHex, fogDensity);

    const aspect = container.clientWidth / Math.max(container.clientHeight, 1);
    this.camera = new THREE.PerspectiveCamera(65, aspect, 0.1, cameraFar);
    this.camera.position.set(this.posX, 4.2, this.posZ - 9);

    const useAntialias =
      this.graphicsQuality === 'ultra' ||
      (this.graphicsQuality === 'high' && !isSoftwareGl);

    const maxDpr =
      this.graphicsQuality === 'low'
        ? 0.85
        : this.graphicsQuality === 'medium'
        ? 1.0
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
    this.renderer.toneMappingExposure = this.graphicsQuality === 'ultra' ? 1.38 : 1.32;
    if (this.graphicsQuality === 'ultra') {
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    }
    container.appendChild(this.renderer.domElement);

    // Studio RoomEnvironment reflection map (High & Ultra only to keep PBR shaders fast on Low & Medium)
    if (this.graphicsQuality === 'high' || this.graphicsQuality === 'ultra') {
      const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
      this.envTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
      this.scene.environment = this.envTexture;
      pmremGenerator.dispose();
    }

    // Set vehicle sound profile (Mini Cooper vs Jaguar E-Type)
    audioEngine.setVehicleAudioProfile(carConfig.category);

    // Serious overcast daylight rig with muted natural sky & ground bounce (The Chamed at spawn)
    const hemiSky = 0xcbd5e1;
    const hemiGround = 0x3b473d;
    const hemiLight = new THREE.HemisphereLight(hemiSky, hemiGround, 1.62);
    hemiLight.position.set(0, 180, 0);
    this.scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xf2eee6, this.graphicsQuality === 'ultra' ? 2.05 : 1.95);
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

    const fillLight = new THREE.DirectionalLight(0x94a3b8, 0.88);
    fillLight.position.set(-220, 160, -180);
    this.scene.add(fillLight);

    // Shared interior light & single shared police strobe light (reduces fragment shader light count drastically)
    this.sharedInteriorLight = new THREE.PointLight(0xfef3c7, 0, 26, 1.4);
    this.sharedInteriorLight.position.set(0, -100, 0);
    this.sharedInteriorLight.visible = false;
    this.scene.add(this.sharedInteriorLight);

    this.sharedCopBeaconLight = new THREE.PointLight(0xff2244, 0, 26);
    this.sharedCopBeaconLight.position.set(0, -100, 0);
    this.sharedCopBeaconLight.visible = false;
    this.scene.add(this.sharedCopBeaconLight);
    this.initArchAssets();

    // Build unified interconnected 3-Territory Atlas World with natural 3D reliefs
    this.buildWorldForMap();

    // Build Player Root + all 5 Locomotion 3D Models
    this.playerRoot = new THREE.Group();
    this.posY = this.getDrivableSurfaceHeight(this.posX, this.posZ, 100);
    this.playerRoot.position.set(this.posX, this.posY, this.posZ);
    this.carGroup = this.buildSportsCar(carConfig.color, carConfig.neonColor, carConfig.neonEnabled);
    this.carGroup.position.y = 0.04;
    const playerCop = this.buildPoliceCar();
    this.policePlayerGroup = playerCop.copGroup;
    this.policePlayerGroup.visible = false;
    this.policePlayerBeaconRed = playerCop.beaconRed;
    this.policePlayerBeaconBlue = playerCop.beaconBlue;
    this.policeWheels = playerCop.wheels;
    this.motoGroup = this.buildMotorcycle(carConfig.color, carConfig.neonColor);
    this.bikeGroup = this.buildBicycle(carConfig.color);
    this.skateGroup = this.buildSkateboard(carConfig.neonColor);
    this.footGroup = this.buildOnFootCharacter(carConfig.color);

    this.playerRoot.add(this.carGroup, this.policePlayerGroup, this.motoGroup, this.bikeGroup, this.skateGroup, this.footGroup);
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
    this.spawnWorldPoliceCruisers();
    this.setLocomotionMode(this.locomotionMode);

    // Seed initial breadcrumb trail behind player
    for (let d = 50; d >= 0; d -= 3) {
      this.playerTrail.push({ x: this.posX, z: this.posZ - d });
    }

    // Tire Smoke Particle System (allocate max buffer so graphics quality can change live)
    const maxSmokeCapacity = 320;
    const smokePositions = new Float32Array(maxSmokeCapacity * 3);
    this.smokeGeo = new THREE.BufferGeometry();
    this.smokeGeo.setAttribute('position', new THREE.BufferAttribute(smokePositions, 3));
    this.smokeGeo.setDrawRange(0, this.smokeCount);
    const smokeMat = new THREE.PointsMaterial({
      color: 0xa1a1aa,
      size: 2.3,
      transparent: true,
      opacity: 0.42,
      blending: THREE.NormalBlending,
      depthWrite: false
    });
    this.smokeParticles = new THREE.Points(this.smokeGeo, smokeMat);
    this.smokeParticles.frustumCulled = false;
    this.scene.add(this.smokeParticles);

    // 3D Rain Particle System (allocate max buffer for live quality switching)
    const maxRainCapacity = 720;
    const rainPositions = new Float32Array(maxRainCapacity * 3);
    for (let i = 0; i < maxRainCapacity; i++) {
      rainPositions[i * 3] = (Math.random() - 0.5) * 90;
      rainPositions[i * 3 + 1] = Math.random() * 28;
      rainPositions[i * 3 + 2] = (Math.random() - 0.5) * 90;
    }
    this.rainGeo = new THREE.BufferGeometry();
    this.rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
    this.rainGeo.setDrawRange(0, this.rainCount);
    const rainMat = new THREE.PointsMaterial({
      color: 0x94a3b8,
      size: 0.42,
      transparent: true,
      opacity: 0.0,
      depthWrite: false
    });
    this.rainParticles = new THREE.Points(this.rainGeo, rainMat);
    this.rainParticles.frustumCulled = false;
    this.rainParticles.visible = false;
    this.scene.add(this.rainParticles);

    // Spawn Police Patrol Squad (passive until player exceeds 200 km/h) + Street/Sidewalk NPCs
    this.loadPedestrianMemories();
    this.spawnPoliceSquad();
    this.spawnWorldNpcs();

    this.applyGraphicsQualitySettings(this.graphicsQuality, false);

    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('gamepadconnected', this.handleGamepadConnected);
    window.addEventListener('gamepaddisconnected', this.handleGamepadDisconnected);
    this.container.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('pointermove', this.handlePointerMove);
    window.addEventListener('pointerup', this.handlePointerUp);
    this.container.addEventListener('contextmenu', this.handleContextMenu);
    this.container.addEventListener('wheel', this.handleWheel, { passive: false });
    if (window.DeviceOrientationEvent) {
      window.addEventListener('deviceorientation', this.handleDeviceOrientation);
    }

    audioEngine.init();
    this.updateZoneAndSoundscape();
    this.animFrameId = requestAnimationFrame(this.animate);
  }

  private getAnisotropyLimit(): number {
    const cap = this.renderer.capabilities.getMaxAnisotropy();
    if (this.graphicsQuality === 'low') return 1;
    if (this.graphicsQuality === 'medium') return Math.min(2, cap);
    if (this.graphicsQuality === 'high') return Math.min(8, cap);
    return Math.min(16, cap);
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
    tex.anisotropy = Math.min(8, this.getAnisotropyLimit());
    this.createdTextures.push(tex);
    return tex;
  }

  public setLanguage(language: GameLanguage) {
    this.language = language;
    this.updateZoneAndSoundscape();
  }

  private initArchAssets() {
    const makeRepeatingTex = (
      size: number,
      draw: (ctx: CanvasRenderingContext2D, s: number) => void,
      repeatX = 1,
      repeatY = 1
    ) => {
      const c = document.createElement('canvas');
      c.width = size;
      c.height = size;
      const ctx = c.getContext('2d')!;
      draw(ctx, size);
      const tex = new THREE.CanvasTexture(c);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(repeatX, repeatY);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = Math.min(8, this.getAnisotropyLimit());
      this.createdTextures.push(tex);
      return tex;
    };

    const redBrick = makeRepeatingTex(256, (ctx, s) => {
      ctx.fillStyle = '#73382c';
      ctx.fillRect(0, 0, s, s);
      const rows = 12;
      const cols = 6;
      const rh = s / rows;
      const cw = s / cols;
      for (let r = 0; r < rows; r++) {
        const off = (r % 2) * (cw * 0.5);
        for (let c = -1; c <= cols; c++) {
          const shade = ((r * 7 + c * 13) & 3) * 6;
          ctx.fillStyle = `rgb(${112 + shade}, ${54 + Math.floor(shade * 0.5)}, ${42 + Math.floor(shade * 0.4)})`;
          ctx.fillRect(c * cw + off + 2, r * rh + 2, cw - 4, rh - 4);
        }
      }
      ctx.fillStyle = '#5c4d44';
      for (let r = 0; r < rows; r++) ctx.fillRect(0, r * rh, s, 2);
    }, 2, 2);

    const clapboard = makeRepeatingTex(256, (ctx, s) => {
      ctx.fillStyle = '#d4d0c7';
      ctx.fillRect(0, 0, s, s);
      const planks = 14;
      const ph = s / planks;
      for (let p = 0; p < planks; p++) {
        const y = p * ph;
        ctx.fillStyle = p % 2 === 0 ? '#dbd7ce' : '#cfc9be';
        ctx.fillRect(0, y, s, ph - 2);
        ctx.fillStyle = '#9e988c';
        ctx.fillRect(0, y + ph - 2, s, 2);
      }
    }, 2, 2);

    const timber = makeRepeatingTex(256, (ctx, s) => {
      ctx.fillStyle = '#6c492d';
      ctx.fillRect(0, 0, s, s);
      const logs = 10;
      const lh = s / logs;
      for (let l = 0; l < logs; l++) {
        const y = l * lh;
        const grad = ctx.createLinearGradient(0, y, 0, y + lh);
        grad.addColorStop(0, '#4f331c');
        grad.addColorStop(0.45, '#7a5435');
        grad.addColorStop(1, '#3d2514');
        ctx.fillStyle = grad;
        ctx.fillRect(0, y, s, lh - 1);
      }
    }, 2, 1.5);

    const adobe = makeRepeatingTex(256, (ctx, s) => {
      ctx.fillStyle = '#bf9f77';
      ctx.fillRect(0, 0, s, s);
      for (let i = 0; i < 900; i++) {
        const v = (i % 5) * 6;
        ctx.fillStyle = `rgb(${176 + v}, ${144 + v}, ${106 + Math.floor(v * 0.7)})`;
        ctx.fillRect((i * 47) % s, (i * 83) % s, 5, 4);
      }
    }, 2, 2);

    const limestone = makeRepeatingTex(256, (ctx, s) => {
      ctx.fillStyle = '#c4beb3';
      ctx.fillRect(0, 0, s, s);
      const rows = 8;
      const cols = 4;
      const rh = s / rows;
      const cw = s / cols;
      for (let r = 0; r < rows; r++) {
        const off = (r % 2) * (cw * 0.5);
        for (let c = -1; c <= cols; c++) {
          const g = 186 + ((r * 3 + c * 5) & 3) * 5;
          ctx.fillStyle = `rgb(${g}, ${g - 4}, ${g - 11})`;
          ctx.fillRect(c * cw + off + 1.5, r * rh + 1.5, cw - 3, rh - 3);
        }
      }
    }, 2, 2);

    const shingleRoof = makeRepeatingTex(256, (ctx, s) => {
      ctx.fillStyle = '#2d3138';
      ctx.fillRect(0, 0, s, s);
      const rows = 12;
      const cols = 8;
      const rh = s / rows;
      const cw = s / cols;
      for (let r = 0; r < rows; r++) {
        const off = (r % 2) * (cw * 0.5);
        for (let c = -1; c <= cols; c++) {
          const v = 42 + ((r + c * 3) & 3) * 5;
          ctx.fillStyle = `rgb(${v}, ${v + 4}, ${v + 10})`;
          ctx.fillRect(c * cw + off + 1, r * rh + 1, cw - 2, rh - 2);
        }
      }
    }, 3, 2);

    const terracottaRoof = makeRepeatingTex(256, (ctx, s) => {
      ctx.fillStyle = '#8b4a32';
      ctx.fillRect(0, 0, s, s);
      const rows = 10;
      const cols = 10;
      const rh = s / rows;
      const cw = s / cols;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          ctx.fillStyle = c % 2 === 0 ? '#9c563b' : '#7a3f29';
          ctx.fillRect(c * cw + 1, r * rh + 1, cw - 2, rh - 2);
        }
      }
    }, 3, 2);

    const woodFloor = makeRepeatingTex(256, (ctx, s) => {
      ctx.fillStyle = '#735338';
      ctx.fillRect(0, 0, s, s);
      const planks = 10;
      const pw = s / planks;
      for (let p = 0; p < planks; p++) {
        ctx.fillStyle = p % 2 === 0 ? '#7d5c3f' : '#694b31';
        ctx.fillRect(p * pw, 0, pw - 1, s);
      }
    }, 3, 3);

    const tileFloor = makeRepeatingTex(256, (ctx, s) => {
      ctx.fillStyle = '#d1d5db';
      ctx.fillRect(0, 0, s, s);
      const cells = 6;
      const cs = s / cells;
      ctx.strokeStyle = '#9ca3af';
      ctx.lineWidth = 2;
      for (let i = 0; i <= cells; i++) {
        ctx.beginPath();
        ctx.moveTo(i * cs, 0);
        ctx.lineTo(i * cs, s);
        ctx.moveTo(0, i * cs);
        ctx.lineTo(s, i * cs);
        ctx.stroke();
      }
    }, 4, 4);

    const curtainGlass = makeRepeatingTex(512, (ctx, s) => {
      ctx.fillStyle = '#18202c';
      ctx.fillRect(0, 0, s, s);
      const floors = 12;
      const cols = 10;
      const fh = s / floors;
      const cw = s / cols;
      for (let f = 0; f < floors; f++) {
        const y = f * fh;
        // Concrete floor spandrel
        ctx.fillStyle = '#2b3442';
        ctx.fillRect(0, y, s, fh * 0.24);
        for (let c = 0; c < cols; c++) {
          const x = c * cw + 3;
          const gw = cw - 6;
          const gh = fh * 0.72;
          const gy = y + fh * 0.25;
          const g = ctx.createLinearGradient(x, gy, x, gy + gh);
          const lit = ((f * 7 + c * 11) % 5) === 0;
          g.addColorStop(0, lit ? '#5f738a' : '#283647');
          g.addColorStop(1, lit ? '#3d4c5c' : '#161e29');
          ctx.fillStyle = g;
          ctx.fillRect(x, gy, gw, gh);
          // Subtle horizontal venetian blind hint
          if (lit) {
            ctx.fillStyle = 'rgba(215, 224, 232, 0.22)';
            ctx.fillRect(x + 2, gy + 2, gw - 4, gh * 0.35);
          }
        }
      }
    }, 2, 4);

    this.sharedArchTextures = {
      redBrick,
      clapboard,
      timber,
      adobe,
      limestone,
      shingleRoof,
      terracottaRoof,
      woodFloor,
      tileFloor,
      curtainGlass
    };

    this.sharedArchMaterials = {
      redBrick: new THREE.MeshStandardMaterial({ map: redBrick, roughness: 0.86, metalness: 0.04 }),
      clapboardCream: new THREE.MeshStandardMaterial({ map: clapboard, color: 0xe6e1d6, roughness: 0.78 }),
      clapboardSlate: new THREE.MeshStandardMaterial({ map: clapboard, color: 0x9aa6b5, roughness: 0.78 }),
      clapboardSage: new THREE.MeshStandardMaterial({ map: clapboard, color: 0x9eb09e, roughness: 0.8 }),
      clapboardSand: new THREE.MeshStandardMaterial({ map: clapboard, color: 0xcabaa0, roughness: 0.8 }),
      timber: new THREE.MeshStandardMaterial({ map: timber, roughness: 0.88 }),
      adobe: new THREE.MeshStandardMaterial({ map: adobe, roughness: 0.92 }),
      limestone: new THREE.MeshStandardMaterial({ map: limestone, roughness: 0.76, metalness: 0.05 }),
      shingleRoof: new THREE.MeshStandardMaterial({ map: shingleRoof, roughness: 0.88 }),
      terracottaRoof: new THREE.MeshStandardMaterial({ map: terracottaRoof, roughness: 0.82 }),
      woodFloor: new THREE.MeshStandardMaterial({ map: woodFloor, roughness: 0.62 }),
      tileFloor: new THREE.MeshStandardMaterial({ map: tileFloor, roughness: 0.45, metalness: 0.05 }),
      curtainGlass: new THREE.MeshStandardMaterial({ map: curtainGlass, roughness: 0.24, metalness: 0.65 }),
      whiteTrim: new THREE.MeshStandardMaterial({ color: 0xd6d5cf, roughness: 0.6 }),
      darkSteel: new THREE.MeshStandardMaterial({ color: 0x262930, roughness: 0.48, metalness: 0.52 }),
      stonePlinth: new THREE.MeshStandardMaterial({ color: 0x56595f, roughness: 0.9 }),
      warmGlass: new THREE.MeshStandardMaterial({
        color: 0x7c8d9e,
        emissive: 0x28323e,
        emissiveIntensity: 0.35,
        roughness: 0.16,
        metalness: 0.55
      }),
      clearWindow: new THREE.MeshStandardMaterial({
        color: 0x93a8bc,
        emissive: 0x1e293b,
        emissiveIntensity: 0.22,
        roughness: 0.14,
        metalness: 0.45
      }),
      fabricSofa: new THREE.MeshStandardMaterial({ color: 0x4b5563, roughness: 0.92 }),
      woodFurniture: new THREE.MeshStandardMaterial({ color: 0x6b472b, roughness: 0.78 }),
      rugMat: new THREE.MeshStandardMaterial({ color: 0x5e493e, roughness: 0.96 }),
      bedSheet: new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.9 }),
      applianceSteel: new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.35, metalness: 0.65 }),
      policeBlue: new THREE.MeshStandardMaterial({ color: 0x294473, roughness: 0.55, metalness: 0.2 }),
      fireRed: new THREE.MeshStandardMaterial({ color: 0x7f2626, roughness: 0.55, metalness: 0.18 }),
      hospitalWhite: new THREE.MeshStandardMaterial({ color: 0xd4d8de, roughness: 0.5, metalness: 0.12 }),
      hospitalTeal: new THREE.MeshStandardMaterial({ color: 0x226863, roughness: 0.45, metalness: 0.2 }),
      asphaltDrive: new THREE.MeshStandardMaterial({ color: 0x2e333c, roughness: 0.88 }),
      fenceWood: new THREE.MeshStandardMaterial({ color: 0x5c4734, roughness: 0.9 }),
      lawnMat: new THREE.MeshStandardMaterial({ color: 0x3b4d38, roughness: 0.95 }),
      ceilingWhite: new THREE.MeshStandardMaterial({ color: 0xdedbd2, roughness: 0.72 }),
      ceilingLight: new THREE.MeshStandardMaterial({
        color: 0xfef3c7,
        emissive: 0xfde68a,
        emissiveIntensity: 0.72,
        roughness: 0.3
      }),
      darkWalnut: new THREE.MeshStandardMaterial({ color: 0x422b1b, roughness: 0.72 }),
      brassGold: new THREE.MeshStandardMaterial({ color: 0xa17c42, roughness: 0.32, metalness: 0.78 }),
      leatherSofa: new THREE.MeshStandardMaterial({ color: 0x3a2d28, roughness: 0.68, metalness: 0.08 }),
      duvetSlate: new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.88 }),
      duvetOlive: new THREE.MeshStandardMaterial({ color: 0x3f4f41, roughness: 0.9 }),
      carpetBorder: new THREE.MeshStandardMaterial({ color: 0x3d3028, roughness: 0.94 }),
      curtainFabric: new THREE.MeshStandardMaterial({ color: 0x706c64, roughness: 0.92 }),
      mirrorGlass: new THREE.MeshStandardMaterial({ color: 0x9fb1c2, roughness: 0.08, metalness: 0.88 }),
      artWarm: new THREE.MeshStandardMaterial({ color: 0x7c4a2d, roughness: 0.78 }),
      artCool: new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.75 }),
      bookBlue: new THREE.MeshStandardMaterial({ color: 0x274060, roughness: 0.8 }),
      bookRed: new THREE.MeshStandardMaterial({ color: 0x6b2727, roughness: 0.8 }),
      bookAmber: new THREE.MeshStandardMaterial({ color: 0x855826, roughness: 0.8 })
    };
  }

  private createBuildingTexture(accentHex: string, wallColor = '#1e293b'): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 1024;
    const ctx = canvas.getContext('2d')!;

    // Architectural textured facade with stone piers & concrete spandrels (no dot noise)
    ctx.fillStyle = wallColor;
    ctx.fillRect(0, 0, 512, 1024);

    // Subtle stone/concrete vertical pilasters along sides and bays
    ctx.fillStyle = 'rgba(255,255,255,0.04)';
    ctx.fillRect(0, 0, 26, 1024);
    ctx.fillRect(486, 0, 26, 1024);
    ctx.fillRect(244, 0, 24, 1024);

    // Architectural floor slabs & cornices
    const floors = 24;
    const floorH = 1024 / floors;
    for (let f = 0; f < floors; f++) {
      const y = f * floorH;
      ctx.fillStyle = '#0e131b';
      ctx.fillRect(0, y, 512, 4);
      ctx.fillStyle = '#333b48';
      ctx.fillRect(0, y + 4, 512, 6);
    }

    // Framed multi-pane architectural windows with mullions and recessed sills
    const cols = 8;
    const colW = 512 / cols;
    for (let f = 0; f < floors; f++) {
      const y = f * floorH + 12;
      const h = floorH - 16;
      for (let c = 0; c < cols; c++) {
        const x = c * colW + 8;
        const w = colW - 16;

        const randSeed = ((f * 13 + c * 29) % 10) / 10;
        const winGrad = ctx.createLinearGradient(x, y, x, y + h);
        if (randSeed > 0.72) {
          winGrad.addColorStop(0, accentHex);
          winGrad.addColorStop(1, '#1d2430');
        } else if (randSeed > 0.35) {
          winGrad.addColorStop(0, '#5a6878');
          winGrad.addColorStop(1, '#26303d');
        } else {
          winGrad.addColorStop(0, '#222b36');
          winGrad.addColorStop(1, '#11161d');
        }
        ctx.fillStyle = winGrad;
        ctx.fillRect(x, y, w, h);

        ctx.strokeStyle = '#3f4754';
        ctx.lineWidth = 2;
        ctx.strokeRect(x, y, w, h);

        // Sill shadow under each window
        ctx.fillStyle = '#181e27';
        ctx.fillRect(x - 2, y + h, w + 4, 3);
      }
    }

    // Ground floor stone arcade entrance
    ctx.fillStyle = '#1a2029';
    ctx.fillRect(0, 1024 - 115, 512, 115);
    ctx.fillStyle = '#3d4552';
    ctx.fillRect(0, 1024 - 122, 512, 7);
    ctx.fillStyle = '#384657';
    ctx.fillRect(148, 1024 - 96, 98, 96);
    ctx.fillRect(266, 1024 - 96, 98, 96);

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = this.getAnisotropyLimit();
    this.createdTextures.push(tex);
    return tex;
  }

  private createBorderSignTexture(mapTitle: string, tollCost: number): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 768;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;

    ctx.fillStyle = '#18181b';
    ctx.fillRect(0, 0, 768, 256);

    ctx.strokeStyle = '#a1824a';
    ctx.lineWidth = 10;
    ctx.strokeRect(10, 10, 748, 236);

    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 28px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('ATLAS TERRITORY • GRAND PROVED IT', 384, 58);

    ctx.fillStyle = '#e4e4e7';
    ctx.font = '900 54px sans-serif';
    ctx.fillText(mapTitle, 384, 138);

    ctx.fillStyle = '#3f4652';
    ctx.fillRect(234, 168, 300, 52);
    ctx.fillStyle = '#f4f4f5';
    ctx.font = '900 30px sans-serif';
    ctx.fillText(`$${tollCost.toLocaleString()}`, 384, 204);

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

    ctx.fillStyle = '#14171c';
    ctx.fillRect(0, 0, 512, 160);

    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 6;
    ctx.strokeRect(6, 6, 500, 148);

    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 18px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(subtitle.toUpperCase().slice(0, 34), 256, 44);

    ctx.fillStyle = '#e5e7eb';
    ctx.font = '900 40px sans-serif';
    ctx.fillText(title.toUpperCase(), 256, 102);

    ctx.fillStyle = '#a1a1aa';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText('[E]', 256, 136);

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
      const evalChamedHill = (hx: number, hz: number) => {
        if (hz > 640 || hz < -680) return 0;
        const taper = Math.sin(((hz + 680) / 1320) * Math.PI);
        const hill = 1.65 * (Math.sin(hz * 0.0055) + 1.0) + 0.85 * Math.cos(hx * 0.011) * Math.sin(hz * 0.009);
        return Math.max(0, hill * taper);
      };
      const rawHill = evalChamedHill(x, z);
      // Level the Mansão L&M estate footprint cleanly so courtyard, steps & marble floors never clip or sink
      const mansionPadX = smoothstep(224, 242, x) * (1 - smoothstep(322, 340, x));
      const mansionPadZ = smoothstep(330, 336, z) * (1 - smoothstep(464, 482, z));
      const mansionFlatWeight = mansionPadX * mansionPadZ;
      const mansionBaseY = evalChamedHill(282, 422);
      const baseHill = rawHill + (mansionBaseY - rawHill) * mansionFlatWeight;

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
        ? 0x9e9078
        : biome === 'desert'
        ? 0x82705a
        : biome === 'forest'
        ? 0x2f3e32
        : biome === 'bridge'
        ? 0x3f4650
        : 0x333942
    );
    const cHigh = new THREE.Color(
      isPraia
        ? 0xb5a68c
        : biome === 'desert'
        ? 0x9b866d
        : biome === 'forest'
        ? 0x425244
        : biome === 'bridge'
        ? 0x525a66
        : 0x464e5a
    );
    const cCliff = new THREE.Color(0x5c626d);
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
      biome === 'desert' ? 0x765c45 : biome === 'coastal' || biome === 'city' ? 0x343a44 : 0x2b382e
    );
    const midCol = new THREE.Color(
      biome === 'desert' ? 0x8a6d52 : biome === 'coastal' || biome === 'city' ? 0x4a525f : 0x3b4a3e
    );
    const peakCol = new THREE.Color(
      biome === 'desert' ? 0xb0987c : biome === 'coastal' || biome === 'city' ? 0x949ba6 : 0x7c8288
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

    // Register impenetrable mountain hitboxes across steep relief ridges
    if (steep && peakHeight >= 24) {
      const stepX = Math.max(38, Math.min(68, w / Math.ceil(w / 52)));
      const stepZ = Math.max(38, Math.min(68, d / Math.ceil(d / 52)));
      const countX = Math.max(1, Math.round(w / stepX));
      const countZ = Math.max(1, Math.round(d / stepZ));
      const startX = cx - (w / 2) + stepX / 2;
      const startZ = cz - (d / 2) + stepZ / 2;

      for (let ix = 0; ix < countX; ix++) {
        for (let iz = 0; iz < countZ; iz++) {
          const bx = startX + ix * stepX;
          const bz = startZ + iz * stepZ;
          const nx = (bx - cx) / (w / 2);
          const nz = (bz - cz) / (d / 2);
          const distSq = nx * nx + nz * nz;
          // Only add colliders inside the steep inner slope and peak area
          if (distSq > 0.82) continue;

          // Never block road channels, bridges or tram stations
          if (this.isRoadOrTunnelCorridor(bx, bz)) continue;

          this.addBoxCollider({
            minX: bx - stepX * 0.46,
            maxX: bx + stepX * 0.46,
            minZ: bz - stepZ * 0.46,
            maxZ: bz + stepZ * 0.46,
            biome,
            topY: Math.max(16, peakHeight * 0.85)
          });
        }
      }
    }
  }

  private isRoadOrTunnelCorridor(x: number, z: number, clearance = 18): boolean {
    // Interconnecting bridges
    if (z >= 850 && z <= 910 && x >= 340 && x <= 780) return true;
    if (z >= -1310 && z <= -1250 && x >= -1140 && x <= -660) return true;
    if (x >= 1170 && x <= 1230 && z >= -1520 && z <= 360) return true;
    if (z >= -1530 && z <= -1470 && x >= -1140 && x <= 1200) return true;

    // The Jounnte main avenues
    if (x >= 680 && x <= 1720) {
      const nsAves = [880, 1040, 1200, 1360, 1520, 1680];
      for (const rx of nsAves) {
        if (Math.abs(x - rx) < clearance && z >= 360 && z <= 1700) return true;
      }
      const ewAves = [380, 560, 720, 880, 1000, 1160, 1320, 1480, 1640];
      for (const rz of ewAves) {
        if (Math.abs(z - rz) < clearance && x >= 680 && x <= 1740) return true;
      }
    }

    // The Chamed main avenues & mountain pass
    if (x >= -600 && x <= 400) {
      const chamedNs = [-360, -320, -140, 40, 200, 360];
      for (const rx of chamedNs) {
        if (Math.abs(x - rx) < clearance && z >= -1450 && z <= 1120) return true;
      }
      const chamedEw = [-1280, -880, -680, -80, 320, 520, 880, 900];
      for (const rz of chamedEw) {
        if (Math.abs(z - rz) < clearance) return true;
      }
    }

    // The Laymed main avenues
    if (x >= -1760 && x <= -1040) {
      const laymedNs = [-1680, -1500, -1320, -1140];
      for (const rx of laymedNs) {
        if (Math.abs(x - rx) < clearance && z >= -1750 && z <= -650) return true;
      }
      const laymedEw = [-1500, -1280, -1100, -900, -700];
      for (const rz of laymedEw) {
        if (Math.abs(z - rz) < clearance && x >= -1760 && x <= -1040) return true;
      }
    }

    // Mountain Tramway base and summit clearance zones
    if (Math.hypot(x - (-180), z - 460) < 32) return true;
    if (Math.hypot(x - (-420), z - 760) < 40) return true;

    // Mansao L&M estate pad clearance
    if (x >= 220 && x <= 350 && z >= 320 && z <= 490) return true;

    return false;
  }

  private gridCellKey(cx: number, cz: number): string {
    return `${cx},${cz}`;
  }

  private addBoxCollider(box: CityBlockRect): CityBlockRect {
    const idx = this.activeBlocks.length;
    this.activeBlocks.push(box);
    const minCx = Math.floor((box.minX - 6) / this.GRID_CELL_SIZE);
    const maxCx = Math.floor((box.maxX + 6) / this.GRID_CELL_SIZE);
    const minCz = Math.floor((box.minZ - 6) / this.GRID_CELL_SIZE);
    const maxCz = Math.floor((box.maxZ + 6) / this.GRID_CELL_SIZE);
    for (let gx = minCx; gx <= maxCx; gx++) {
      for (let gz = minCz; gz <= maxCz; gz++) {
        const key = this.gridCellKey(gx, gz);
        let arr = this.boxGrid.get(key);
        if (!arr) {
          arr = [];
          this.boxGrid.set(key, arr);
        }
        arr.push(idx);
      }
    }
    return box;
  }

  private addCylinderCollider(cyl: CylinderCollider): CylinderCollider {
    const idx = this.cylinderColliders.length;
    this.cylinderColliders.push(cyl);
    const minCx = Math.floor((cyl.x - cyl.radius - 4) / this.GRID_CELL_SIZE);
    const maxCx = Math.floor((cyl.x + cyl.radius + 4) / this.GRID_CELL_SIZE);
    const minCz = Math.floor((cyl.z - cyl.radius - 4) / this.GRID_CELL_SIZE);
    const maxCz = Math.floor((cyl.z + cyl.radius + 4) / this.GRID_CELL_SIZE);
    for (let gx = minCx; gx <= maxCx; gx++) {
      for (let gz = minCz; gz <= maxCz; gz++) {
        const key = this.gridCellKey(gx, gz);
        let arr = this.cylGrid.get(key);
        if (!arr) {
          arr = [];
          this.cylGrid.set(key, arr);
        }
        arr.push(idx);
      }
    }
    return cyl;
  }

  private hasSidewalkSurface(block: CityBlockRect): boolean {
    const cz = (block.minZ + block.maxZ) * 0.5;
    return (
      block.biome === 'city' ||
      (block.biome === 'forest' && cz < -720) ||
      (block.biome === 'desert' && !!block.isAlleyQuarter)
    );
  }

  private getSidewalkOffsetAt(x: number, z: number, pad = 0.15): number {
    let bestOffset = 0;
    for (let i = 0; i < this.sidewalkBlocks.length; i++) {
      const b = this.sidewalkBlocks[i];
      if (x >= b.minX - pad && x <= b.maxX + pad && z >= b.minZ - pad && z <= b.maxZ + pad) {
        if (b.heightOffset > bestOffset) bestOffset = b.heightOffset;
      }
    }
    return bestOffset;
  }

  private getSidewalkAwareGroundY(x: number, z: number, pad = 0.15): number {
    return this.getTerrainHeight(x, z) + this.getSidewalkOffsetAt(x, z, pad);
  }

  private sampleSingleFootTerrain(
    fx: number,
    fz: number,
    fwdX: number,
    fwdZ: number,
    rightX: number,
    rightZ: number,
    centerGroundY: number,
    surfaceMode: 'terrain' | 'sidewalk' | 'drivable',
    out: FootIKSample
  ) {
    const sampleY = (wx: number, wz: number): number => {
      if (surfaceMode === 'drivable') {
        return this.getDrivableSurfaceHeight(wx, wz, centerGroundY, 0.01);
      }
      if (surfaceMode === 'sidewalk') {
        return this.getSidewalkAwareGroundY(wx, wz, 0.01);
      }
      return this.getTerrainHeight(wx, wz);
    };

    const hCenter = sampleY(fx, fz);
    const hHeel = sampleY(fx - fwdX * 0.075, fz - fwdZ * 0.075);
    const hToe = sampleY(fx + fwdX * 0.115, fz + fwdZ * 0.115);
    const hLeft = sampleY(fx - rightX * 0.055, fz - rightZ * 0.055);
    const hRight = sampleY(fx + rightX * 0.055, fz + rightZ * 0.055);

    // If a foot straddles a sharp vertical curb/ledge step, measure sole slope from underlying continuous terrain
    let dPitchY = hToe - hHeel;
    if (Math.abs(dPitchY) > 0.135) {
      dPitchY =
        this.getTerrainHeight(fx + fwdX * 0.115, fz + fwdZ * 0.115) -
        this.getTerrainHeight(fx - fwdX * 0.075, fz - fwdZ * 0.075);
    }
    let dRollY = hRight - hLeft;
    if (Math.abs(dRollY) > 0.095) {
      dRollY =
        this.getTerrainHeight(fx + rightX * 0.055, fz + rightZ * 0.055) -
        this.getTerrainHeight(fx - rightX * 0.055, fz - rightZ * 0.055);
    }

    out.groundDeltaY = hCenter - centerGroundY;
    out.pitchX = -Math.atan2(dPitchY, 0.19);
    out.rollZ = Math.atan2(dRollY, 0.11);
  }

  private updateCharacterFootIK(
    rig: ArticulatedRig,
    state: FootIKBlendState,
    x: number,
    centerGroundY: number,
    z: number,
    yaw: number,
    surfaceMode: 'terrain' | 'sidewalk' | 'drivable',
    isMoving: boolean,
    dt: number
  ) {
    const fwdX = Math.sin(yaw);
    const fwdZ = Math.cos(yaw);
    const rightX = Math.cos(yaw);
    const rightZ = -Math.sin(yaw);

    const lStrideZ =
      -rig.thighLen * Math.sin(rig.leftHip.rotation.x) -
      rig.shinLen * Math.sin(rig.leftHip.rotation.x + rig.leftKnee.rotation.x);
    const rStrideZ =
      -rig.thighLen * Math.sin(rig.rightHip.rotation.x) -
      rig.shinLen * Math.sin(rig.rightHip.rotation.x + rig.rightKnee.rotation.x);

    const lfx = x - rightX * rig.legSpacing + fwdX * lStrideZ;
    const lfz = z - rightZ * rig.legSpacing + fwdZ * lStrideZ;
    const rfx = x + rightX * rig.legSpacing + fwdX * rStrideZ;
    const rfz = z + rightZ * rig.legSpacing + fwdZ * rStrideZ;

    this.sampleSingleFootTerrain(
      lfx,
      lfz,
      fwdX,
      fwdZ,
      rightX,
      rightZ,
      centerGroundY,
      surfaceMode,
      this.ikSampleLeft
    );
    this.sampleSingleFootTerrain(
      rfx,
      rfz,
      fwdX,
      fwdZ,
      rightX,
      rightZ,
      centerGroundY,
      surfaceMode,
      this.ikSampleRight
    );

    applyArticulatedFootIK(rig, this.ikSampleLeft, this.ikSampleRight, state, isMoving, dt);
  }

  private addTerrainConformingPlatform(
    minX: number,
    maxX: number,
    minZ: number,
    maxZ: number,
    heightOffset: number,
    topMat: THREE.Material,
    curbMat: THREE.Material,
    biome: 'city' | 'forest' | 'desert' = 'city'
  ) {
    const w = maxX - minX;
    const d = maxZ - minZ;
    if (w <= 0.5 || d <= 0.5) return;
    const cx = (minX + maxX) * 0.5;
    const cz = (minZ + maxZ) * 0.5;

    const segX = Math.max(2, Math.round(w / 10));
    const segZ = Math.max(2, Math.round(d / 10));
    const topGeo = new THREE.PlaneGeometry(w, d, segX, segZ);
    topGeo.rotateX(-Math.PI / 2);
    const pos = topGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const wx = cx + pos.getX(i);
      const wz = cz + pos.getZ(i);
      pos.setY(i, this.getTerrainHeight(wx, wz) + heightOffset);
    }
    topGeo.computeVertexNormals();
    const topMesh = new THREE.Mesh(topGeo, topMat);
    topMesh.position.set(cx, 0, cz);
    if (this.graphicsQuality === 'ultra') {
      topMesh.receiveShadow = true;
    }
    this.scene.add(topMesh);

    // Terrain-conforming vertical curb skirts around all 4 edges so sidewalks stay crisp 16cm curbs
    const edges: Array<[number, number, number, number]> = [
      [minX, minZ, maxX, minZ],
      [maxX, minZ, maxX, maxZ],
      [maxX, maxZ, minX, maxZ],
      [minX, maxZ, minX, minZ]
    ];
    const verts: number[] = [];
    const indices: number[] = [];
    let vCount = 0;
    const skirtDepth = 0.36;

    for (const [x1, z1, x2, z2] of edges) {
      const len = Math.hypot(x2 - x1, z2 - z1);
      const segs = Math.max(2, Math.round(len / 8));
      const baseV = vCount;
      for (let s = 0; s <= segs; s++) {
        const t = s / segs;
        const wx = x1 + (x2 - x1) * t;
        const wz = z1 + (z2 - z1) * t;
        const h = this.getTerrainHeight(wx, wz);
        verts.push(wx, h + heightOffset, wz);
        verts.push(wx, h - skirtDepth, wz);
        vCount += 2;
      }
      for (let s = 0; s < segs; s++) {
        const a = baseV + s * 2;
        const b = baseV + s * 2 + 1;
        const c = baseV + (s + 1) * 2;
        const dIdx = baseV + (s + 1) * 2 + 1;
        indices.push(a, b, c, b, dIdx, c);
      }
    }

    const curbGeo = new THREE.BufferGeometry();
    curbGeo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    curbGeo.setIndex(indices);
    curbGeo.computeVertexNormals();
    const curbMesh = new THREE.Mesh(curbGeo, curbMat);
    this.scene.add(curbMesh);

    this.sidewalkBlocks.push({ minX, maxX, minZ, maxZ, biome, heightOffset });
  }

  private buildScenicMountainTunnel(
    x: number,
    z: number,
    length: number,
    heading: number,
    tunnelName: string,
    biome: 'forest' | 'desert'
  ) {
    const group = new THREE.Group();
    group.position.set(x, this.getTerrainHeight(x, z), z);
    group.rotation.y = heading;

    const stoneColor = biome === 'forest' ? 0x475569 : 0x78350f;
    const stoneMat = new THREE.MeshStandardMaterial({ color: stoneColor, roughness: 0.9, metalness: 0.1 });
    const concreteMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.8, metalness: 0.2 });
    const lampMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfacc15, emissiveIntensity: 1.5 });

    const roadWidth = 26;
    const tunnelHeight = 10;
    const halfLen = length / 2;

    const archGeo = new THREE.CylinderGeometry(
      roadWidth / 2 + 1.2,
      roadWidth / 2 + 1.2,
      length,
      16,
      1,
      true,
      0,
      Math.PI
    );
    archGeo.rotateZ(Math.PI / 2);
    archGeo.rotateY(Math.PI / 2);
    const archMesh = new THREE.Mesh(archGeo, concreteMat);
    archMesh.position.y = 1.0;
    group.add(archMesh);

    [-halfLen, halfLen].forEach((pz, pIdx) => {
      const portalGrp = new THREE.Group();
      portalGrp.position.set(0, 0, pz);

      const leftCol = new THREE.Mesh(new THREE.BoxGeometry(4.5, tunnelHeight + 2, 4), stoneMat);
      leftCol.position.set(-roadWidth / 2 - 2.2, (tunnelHeight + 2) / 2, 0);

      const rightCol = new THREE.Mesh(new THREE.BoxGeometry(4.5, tunnelHeight + 2, 4), stoneMat);
      rightCol.position.set(roadWidth / 2 + 2.2, (tunnelHeight + 2) / 2, 0);

      const lintel = new THREE.Mesh(new THREE.BoxGeometry(roadWidth + 8.9, 3.2, 4.4), stoneMat);
      lintel.position.set(0, tunnelHeight + 2.5, 0);

      const signTex = createBusSignTexture('TÚNEL', tunnelName, 4);
      this.createdTextures.push(signTex);
      const signMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(16, 2.0),
        new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.3 })
      );
      signMesh.position.set(0, tunnelHeight + 2.5, pIdx === 0 ? -2.25 : 2.25);
      if (pIdx === 1) signMesh.rotation.y = Math.PI;

      const beaconL = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 8), lampMat);
      beaconL.position.set(-roadWidth / 2 - 1.5, tunnelHeight + 4.2, 0);
      const beaconR = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 8), lampMat);
      beaconR.position.set(roadWidth / 2 + 1.5, tunnelHeight + 4.2, 0);

      portalGrp.add(leftCol, rightCol, lintel, signMesh, beaconL, beaconR);
      group.add(portalGrp);
    });

    const lampSpacing = 12;
    const lampCount = Math.floor(length / lampSpacing);
    for (let l = 1; l <= lampCount; l++) {
      const lz = -halfLen + l * lampSpacing;
      const fixture = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.25, 0.6), lampMat);
      fixture.position.set(0, tunnelHeight - 0.4, lz);
      group.add(fixture);
    }

    this.scene.add(group);

    const cosH = Math.cos(heading);
    const sinH = Math.sin(heading);
    const wallDist = roadWidth / 2 + 2.0;

    for (const side of [-1, 1]) {
      const wx = x + side * wallDist * cosH;
      const wz = z - side * wallDist * sinH;
      this.addBoxCollider({
        minX: wx - Math.abs(sinH) * halfLen - 2.5,
        maxX: wx + Math.abs(sinH) * halfLen + 2.5,
        minZ: wz - Math.abs(cosH) * halfLen - 2.5,
        maxZ: wz + Math.abs(cosH) * halfLen + 2.5,
        biome,
        topY: tunnelHeight + 4
      });
    }
  }

  private buildMountainTramwaySystem() {
    const baseP = this.mountainTramBasePos;
    const sumP = this.mountainTramSummitPos;

    const steelMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.85, roughness: 0.25 });
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.7 });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.8, roughness: 0.3 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x93c5fd, transparent: true, opacity: 0.45, roughness: 0.1 });
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85 });

    // 1. Estação Bonde da Serra - Base (at -180, 460)
    const baseStation = new THREE.Group();
    baseStation.position.set(baseP.x, baseP.y, baseP.z);

    const baseDeck = new THREE.Mesh(new THREE.BoxGeometry(16, 0.8, 12), woodMat);
    baseDeck.position.set(0, -0.4, 0);
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(17, 0.4, 13), stoneMat);
    canopy.position.set(0, 4.8, 0);
    for (const cx of [-7, 7]) {
      for (const cz of [-5, 5]) {
        const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.6, 5.0, 0.6), woodMat);
        pillar.position.set(cx, 2.3, cz);
        baseStation.add(pillar);
      }
    }
    const signTex = createBusSignTexture('ESTAÇÃO BASE', 'BONDE DA SERRA', 4);
    this.createdTextures.push(signTex);
    const signBoard = new THREE.Mesh(
      new THREE.PlaneGeometry(10, 1.8),
      new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.3 })
    );
    signBoard.position.set(0, 4.2, 6.02);
    const benchA = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.5, 0.8), woodMat);
    benchA.position.set(-5, 0.25, 3);
    const benchB = benchA.clone();
    benchB.position.set(5, 0.25, 3);

    baseStation.add(baseDeck, canopy, signBoard, benchA, benchB);
    this.scene.add(baseStation);

    this.addBoxCollider({
      minX: baseP.x - 8.5,
      maxX: baseP.x + 8.5,
      minZ: baseP.z - 6.5,
      maxZ: baseP.z + 6.5,
      biome: 'forest',
      topY: baseP.y + 5.5
    });

    // 2. Estação Mirante da Serra - Topo (Summit Overlook at -420, 760, Y: 78.5)
    const summitStation = new THREE.Group();
    summitStation.position.set(sumP.x, sumP.y, sumP.z);

    const summitDeck = new THREE.Mesh(new THREE.CylinderGeometry(15, 16, 1.2, 16), stoneMat);
    summitDeck.position.set(0, -0.6, 0);
    const railing = new THREE.Mesh(
      new THREE.TorusGeometry(14.8, 0.12, 6, 24),
      brassMat
    );
    railing.rotation.x = Math.PI / 2;
    railing.position.set(0, 1.1, 0);

    const summitSignTex = createBusSignTexture('MIRANTE DA SERRA', 'ELEVAÇÃO 82M', 4);
    this.createdTextures.push(summitSignTex);
    const sumSign = new THREE.Mesh(
      new THREE.PlaneGeometry(8, 1.6),
      new THREE.MeshStandardMaterial({ map: summitSignTex, roughness: 0.3 })
    );
    sumSign.position.set(0, 2.4, -10);

    [-8, 0, 8].forEach((tx) => {
      const teleBase = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 1.3, 8), brassMat);
      teleBase.position.set(tx, 0.65, 12);
      const teleScope = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 0.9, 8), brassMat);
      teleScope.position.set(tx, 1.35, 12);
      teleScope.rotation.x = -Math.PI * 0.42;
      summitStation.add(teleBase, teleScope);
    });

    summitStation.add(summitDeck, railing, sumSign);
    this.scene.add(summitStation);

    this.addBoxCollider({
      minX: sumP.x - 15,
      maxX: sumP.x + 15,
      minZ: sumP.z - 15,
      maxZ: sumP.z + 15,
      biome: 'forest',
      topY: sumP.y + 4.5
    });

    // 3. Steel Lattice Pylons along the mountain cableway
    const pylonSteps = [0.25, 0.52, 0.78];
    pylonSteps.forEach((t) => {
      const px = baseP.x + (sumP.x - baseP.x) * t;
      const pz = baseP.z + (sumP.z - baseP.z) * t;
      const cableY = baseP.y + (sumP.y - baseP.y) * t + 8.5;
      const groundY = this.getTerrainHeight(px, pz);
      const pylonH = Math.max(14, cableY - groundY + 2.0);

      const pylonGrp = new THREE.Group();
      pylonGrp.position.set(px, groundY, pz);

      const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 1.8, pylonH, 6), steelMat);
      tower.position.set(0, pylonH / 2, 0);

      const crossarm = new THREE.Mesh(new THREE.BoxGeometry(6.5, 0.5, 0.6), steelMat);
      crossarm.position.set(0, pylonH - 0.5, 0);

      [-2.6, 2.6].forEach((wx) => {
        const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.22, 12), brassMat);
        wheel.rotation.z = Math.PI / 2;
        wheel.position.set(wx, pylonH - 0.7, 0);
        pylonGrp.add(wheel);
      });

      pylonGrp.add(tower, crossarm);
      this.scene.add(pylonGrp);

      this.addBoxCollider({
        minX: px - 2.0,
        maxX: px + 2.0,
        minZ: pz - 2.0,
        maxZ: pz + 2.0,
        biome: 'forest',
        topY: groundY + pylonH
      });
    });

    // 4. Heavy Steel Track Cables spanning from Base to Summit
    const cableDist = baseP.distanceTo(sumP);
    const cableGeo = new THREE.CylinderGeometry(0.08, 0.08, cableDist, 8);
    const cableMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.95, roughness: 0.15 });

    const cableA = new THREE.Mesh(cableGeo, cableMat);
    const cableB = new THREE.Mesh(cableGeo, cableMat);

    const midPoint = new THREE.Vector3().addVectors(baseP, sumP).multiplyScalar(0.5);
    midPoint.y += 8.2;

    cableA.position.set(midPoint.x - 2.2, midPoint.y, midPoint.z);
    cableB.position.set(midPoint.x + 2.2, midPoint.y, midPoint.z);

    const dir = new THREE.Vector3().subVectors(sumP, baseP).normalize();
    const up = new THREE.Vector3(0, 1, 0);
    const quat = new THREE.Quaternion().setFromUnitVectors(up, dir);
    cableA.quaternion.copy(quat);
    cableB.quaternion.copy(quat);

    this.scene.add(cableA, cableB);

    // 5. The Animated Mountain Tramway Car ("Bonde da Serra")
    this.mountainTramGroup = new THREE.Group();
    const tramBodyMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.35, metalness: 0.4 });
    const tramRoofMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.4, metalness: 0.2 });

    const tramCabin = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.4, 5.2), tramBodyMat);
    tramCabin.position.set(0, 1.2, 0);

    const tramWindows = new THREE.Mesh(new THREE.BoxGeometry(3.24, 1.2, 4.6), glassMat);
    tramWindows.position.set(0, 1.55, 0);

    const tramRoof = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.35, 5.4), tramRoofMat);
    tramRoof.position.set(0, 2.5, 0);

    const hangerArm = new THREE.Mesh(new THREE.BoxGeometry(0.35, 3.2, 0.4), steelMat);
    hangerArm.position.set(0, 4.0, 0);

    const rollerWheelA = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.24, 10), brassMat);
    rollerWheelA.rotation.z = Math.PI / 2;
    rollerWheelA.position.set(0, 5.6, -0.6);

    const rollerWheelB = rollerWheelA.clone();
    rollerWheelB.position.set(0, 5.6, 0.6);

    const tramPlateTex = createBusSignTexture('BONDE', 'DA SERRA', 4);
    this.createdTextures.push(tramPlateTex);
    const tramPlate = new THREE.Mesh(
      new THREE.PlaneGeometry(2.4, 0.55),
      new THREE.MeshStandardMaterial({ map: tramPlateTex, roughness: 0.3 })
    );
    tramPlate.position.set(1.63, 0.8, 0);
    tramPlate.rotation.y = Math.PI / 2;
    const tramPlateL = tramPlate.clone();
    tramPlateL.position.x = -1.63;
    tramPlateL.rotation.y = -Math.PI / 2;

    this.mountainTramGroup.add(
      tramCabin,
      tramWindows,
      tramRoof,
      hangerArm,
      rollerWheelA,
      rollerWheelB,
      tramPlate,
      tramPlateL
    );

    const addSeatedFigure = (px: number, py: number, pz: number, shirtHex: number, isConductor = false) => {
      const fig = new THREE.Group();
      fig.position.set(px, py, pz);
      const torso = new THREE.Mesh(
        new THREE.BoxGeometry(0.4, 0.45, 0.25),
        new THREE.MeshStandardMaterial({ color: shirtHex })
      );
      torso.position.set(0, 0.22, 0);
      const head = new THREE.Mesh(
        new THREE.SphereGeometry(0.14, 8, 8),
        new THREE.MeshStandardMaterial({ color: 0xd99b72 })
      );
      head.position.set(0, 0.52, 0);
      fig.add(torso, head);
      if (isConductor) {
        const lever = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.6, 6), brassMat);
        lever.position.set(0, 0.35, 0.32);
        lever.rotation.x = -0.3;
        fig.add(lever);
      }
      this.mountainTramGroup.add(fig);
    };

    addSeatedFigure(0, 0.6, 2.0, 0x1e3a5f, true);
    addSeatedFigure(-0.8, 0.6, -0.8, 0xd97706, false);
    addSeatedFigure(0.8, 0.6, 0.4, 0x059669, false);

    this.scene.add(this.mountainTramGroup);
  }

  private updateMountainTram(delta: number) {
    if (!this.mountainTramGroup) return;

    if (this.mountainTramDwellTimer > 0) {
      this.mountainTramDwellTimer = Math.max(0, this.mountainTramDwellTimer - delta);
      return;
    }

    const travelSpeed = 0.031;
    this.mountainTramProgress += this.mountainTramDirection * travelSpeed * delta;

    if (this.mountainTramProgress >= 1.0) {
      this.mountainTramProgress = 1.0;
      this.mountainTramDirection = -1;
      this.mountainTramDwellTimer = 8.0;
    } else if (this.mountainTramProgress <= 0.0) {
      this.mountainTramProgress = 0.0;
      this.mountainTramDirection = 1;
      this.mountainTramDwellTimer = 8.0;
    }

    const baseP = this.mountainTramBasePos;
    const sumP = this.mountainTramSummitPos;
    const t = this.mountainTramProgress;

    const curX = baseP.x + (sumP.x - baseP.x) * t;
    const curZ = baseP.z + (sumP.z - baseP.z) * t;
    const cableSag = Math.sin(t * Math.PI) * 4.2;
    const curY = baseP.y + (sumP.y - baseP.y) * t + 8.2 - cableSag - 4.8;

    this.mountainTramGroup.position.set(curX, curY, curZ);

    const yaw = Math.atan2(sumP.x - baseP.x, sumP.z - baseP.z);
    this.mountainTramGroup.rotation.y = yaw;
    this.mountainTramGroup.rotation.x = Math.sin(this.animClockSec * 0.8) * 0.015;

    if (this.isRidingMountainTram) {
      this.posX = curX;
      this.posZ = curZ;
      this.posY = curY + 1.2;
      this.speed = (this.mountainTramDirection * travelSpeed * 391) * 3.6;
    }
  }

  public canBoardMountainTram(): boolean {
    if (this.locomotionMode !== 'on_foot' || this.isFallen) return false;
    const tramPos = this.mountainTramGroup ? this.mountainTramGroup.position : this.mountainTramBasePos;
    const distToTram = Math.hypot(this.posX - tramPos.x, this.posZ - tramPos.z);
    const distToBase = Math.hypot(this.posX - this.mountainTramBasePos.x, this.posZ - this.mountainTramBasePos.z);
    const distToSummit = Math.hypot(this.posX - this.mountainTramSummitPos.x, this.posZ - this.mountainTramSummitPos.z);
    return distToTram < 9.0 || distToBase < 9.0 || distToSummit < 12.0;
  }

  public enterMountainTram() {
    this.isRidingMountainTram = true;
    audioEngine.playDoorSound();
  }

  public exitMountainTram() {
    this.isRidingMountainTram = false;
    audioEngine.playDoorSound();
    if (this.mountainTramProgress > 0.5) {
      this.posX = this.mountainTramSummitPos.x + 4.0;
      this.posZ = this.mountainTramSummitPos.z + 4.0;
      this.posY = this.mountainTramSummitPos.y + 0.6;
    } else {
      this.posX = this.mountainTramBasePos.x + 4.0;
      this.posZ = this.mountainTramBasePos.z + 4.0;
      this.posY = this.mountainTramBasePos.y + 0.6;
    }
  }

  private buildWorldForMap() {
    this.sidewalkBlocks = [];
    this.elevatedPlatforms = [];
    this.stationRamps = [];
    this.initRailroadCurves();
    // 1. Vast surrounding Ocean / Basin around the expanded 3 Atlas landmasses
    const oceanGeo = new THREE.PlaneGeometry(6600, 6600);
    const oceanMat = new THREE.MeshStandardMaterial({
      color: 0x1c3544,
      roughness: 0.28,
      metalness: 0.48
    });
    const oceanMesh = new THREE.Mesh(oceanGeo, oceanMat);
    oceanMesh.rotation.x = -Math.PI / 2;
    oceanMesh.position.y = -0.45;
    this.scene.add(oceanMesh);

    const cityGroundTex = this.createGroundTexture('#343942', 46);
    const forestGroundTex = this.createGroundTexture('#38473a', 40);
    const desertGroundTex = this.createGroundTexture('#8a7962', 95);

    const cityMat = new THREE.MeshStandardMaterial({
      map: cityGroundTex,
      vertexColors: true,
      roughness: 0.85,
      metalness: 0.06
    });
    const forestMat = new THREE.MeshStandardMaterial({
      map: forestGroundTex,
      vertexColors: true,
      roughness: 0.94,
      metalness: 0.02
    });
    const desertMat = new THREE.MeshStandardMaterial({
      map: desertGroundTex,
      vertexColors: true,
      roughness: 0.95,
      metalness: 0.02
    });
    const bridgeDeckMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.78,
      metalness: 0.14
    });
    const roadStripMat = new THREE.MeshStandardMaterial({ color: 0x272a30, roughness: 0.74, metalness: 0.08 });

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
    const jumpSignMat = new THREE.MeshBasicMaterial({ color: 0xb8963e });
    const jumpFrameMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.55, metalness: 0.4 });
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

      const cosR = Math.cos(rotY);
      const sinR = Math.sin(rotY);
      for (const lx of [-8.6, 8.6]) {
        this.addCylinderCollider({
          x: jx + lx * cosR,
          z: jz - lx * sinR,
          radius: 0.42,
          minY: jy - 0.3,
          topY: jy + 3.4
        });
      }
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
    addRoad(-1410, -1660, 700, 28, 0.035);

    // Mountain road spur up toward Mountain Tram Base Station
    addRoad(-160, 460, 60, 24, 0.035);

    // Mountain Tunnels cutting through the ridges with illuminated vaults and stone arch portals
    this.buildScenicMountainTunnel(-360, 880, 56, Math.PI / 2, 'SERRA DOS PINHAIS', 'forest');
    this.buildScenicMountainTunnel(-940, -1280, 52, Math.PI / 2, 'CÂNYON DO DESERTO', 'desert');

    // Mountain Tramway (Bonde da Serra)
    this.buildMountainTramwaySystem();

    // 4. Road Dashed Markings (batched into 3 InstancedMeshes instead of ~1,500 separate draw calls)
    const dashMat = new THREE.MeshBasicMaterial({ color: 0xb89b52 });
    const whiteLineMat = new THREE.MeshBasicMaterial({ color: 0xcbd5e1 });
    const alleyLineMat = new THREE.MeshBasicMaterial({ color: 0x947e4d });

    type RoadMarkSpec = { x: number; y: number; z: number; rx: number; rz: number; sx: number; sz: number };
    const mainDashSpecs: RoadMarkSpec[] = [];
    const alleyDashSpecs: RoadMarkSpec[] = [];
    const crosswalkSpecs: RoadMarkSpec[] = [];

    const drawDashedNS = (x: number, zMin: number, zMax: number, isAlley = false) => {
      const target = isAlley ? alleyDashSpecs : mainDashSpecs;
      for (let z = zMin; z <= zMax; z += 22) {
        const h0 = this.getTerrainHeight(x, z);
        const h1 = this.getTerrainHeight(x, z + 3);
        const hB = this.getTerrainHeight(x, z - 3);
        const pitch = Math.atan2(h1 - hB, 6);
        target.push({ x, y: h0 + 0.08, z, rx: -Math.PI / 2 - pitch, rz: 0, sx: 0.48, sz: 10 });
      }
    };
    const drawDashedEW = (z: number, xMin: number, xMax: number, isAlley = false) => {
      const target = isAlley ? alleyDashSpecs : mainDashSpecs;
      for (let x = xMin; x <= xMax; x += 22) {
        const h0 = this.getTerrainHeight(x, z);
        const h1 = this.getTerrainHeight(x + 3, z);
        const hB = this.getTerrainHeight(x - 3, z);
        const pitch = Math.atan2(h1 - hB, 6);
        target.push({ x, y: h0 + 0.08, z, rx: -Math.PI / 2, rz: pitch, sx: 10, sz: 0.48 });
      }
    };

    // The Jounnte street lines
    for (const ax of [1680, 1520, 1360, 1200, 1040, 880]) {
      drawDashedNS(ax, ax === 1200 ? -1490 : ax < 1040 ? 750 : 340, ax < 1040 ? 1360 : 1720);
    }
    for (const sz of [1640, 1480, 1320, 1160, 1000, 880, 720, 560, 380]) {
      drawDashedEW(sz, sz === 880 ? -1040 : sz >= 1320 ? 1050 : sz >= 880 ? 740 : 1050, 1730);
    }
    drawDashedNS(1280, 1180, 1300, true);
    drawDashedEW(1240, 1220, 1340, true);
    drawDashedNS(960, 900, 980, true);
    drawDashedEW(940, 900, 1020, true);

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
    const sandMat = new THREE.MeshStandardMaterial({ color: 0xa8987d, roughness: 0.94, metalness: 0.0 });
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
    const woodDeckMat = new THREE.MeshStandardMaterial({ color: 0x6b5037, roughness: 0.9, metalness: 0.04 });
    const woodPostMat = new THREE.MeshStandardMaterial({ color: 0x4a3624, roughness: 0.94 });
    const pierDeck = new THREE.Mesh(new THREE.BoxGeometry(116, 0.4, 248), woodDeckMat);
    pierDeck.position.set(900, 0.4, 395);
    this.scene.add(pierDeck);
    for (let pz = 285; pz <= 505; pz += 26) {
      const pL = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.65, 2.4, 7), woodPostMat);
      pL.position.set(845, -0.35, pz);
      const pR = pL.clone();
      pR.position.set(955, -0.35, pz);
      this.scene.add(pL, pR);
      this.cullableDecorProps.push({ obj: pL, x: 845, z: pz }, { obj: pR, x: 955, z: pz });
      this.addCylinderCollider({ x: 845, z: pz, radius: 0.62, minY: -1.0, topY: 1.4 });
      this.addCylinderCollider({ x: 955, z: pz, radius: 0.62, minY: -1.0, topY: 1.4 });
    }

    // Palm Trees along expanded Praia
    const palmTrunkMat = new THREE.MeshStandardMaterial({ color: 0x5e4d3c, roughness: 0.92 });
    const palmLeafMat = new THREE.MeshStandardMaterial({ color: 0x385240, roughness: 0.78, side: THREE.DoubleSide });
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
      this.cullableDecorProps.push({ obj: palm, x: px, z: pz });
      this.addCylinderCollider({ x: px, z: pz, radius: 0.56, minY: py - 0.5, topY: py + 9.5 });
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
      const rockMesh = this.createNaturalBoulder(rx, ry - 0.5, rz, rr, 0x64748b, idx + 1);
      this.scene.add(rockMesh);
      this.cullableDecorProps.push({ obj: rockMesh, x: rx, z: rz });
      this.addCylinderCollider({ x: rx, z: rz, radius: rr * 0.92, minY: ry - 1.0, topY: ry + rr * 0.85 });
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
        color: 0x1f2b38,
        roughness: 0.1,
        metalness: 0.72,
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
          crosswalkSpecs.push({
            x: sx,
            y: this.getTerrainHeight(sx, sz) + 0.075,
            z: sz,
            rx: -Math.PI / 2,
            rz: 0,
            sx: 1.1,
            sz: 3.5
          });
        }
      }
    }

    const buildRoadInstancedMesh = (specs: RoadMarkSpec[], mat: THREE.Material) => {
      if (specs.length === 0) return;
      const geo = new THREE.PlaneGeometry(1, 1);
      const inst = new THREE.InstancedMesh(geo, mat, specs.length);
      inst.frustumCulled = false;
      _tempInstObj.rotation.order = 'YXZ';
      for (let i = 0; i < specs.length; i++) {
        const s = specs[i];
        _tempInstObj.position.set(s.x, s.y, s.z);
        _tempInstObj.rotation.set(s.rx, 0, s.rz);
        _tempInstObj.scale.set(s.sx, s.sz, 1);
        _tempInstObj.updateMatrix();
        inst.setMatrixAt(i, _tempInstObj.matrix);
      }
      inst.instanceMatrix.needsUpdate = true;
      this.scene.add(inst);
      this.instancedRoadMeshes.push(inst);
    };
    buildRoadInstancedMesh(mainDashSpecs, dashMat);
    buildRoadInstancedMesh(alleyDashSpecs, alleyLineMat);
    buildRoadInstancedMesh(crosswalkSpecs, whiteLineMat);

    // 6. Build All Territory Blocks (City Towers, Natural Forest Groves & Hills, Desert Mesas & Adobe Towns)
    const buildingTextures = [
      this.createBuildingTexture('#64748b', '#1e232b'),
      this.createBuildingTexture('#9a8458', '#22252b'),
      this.createBuildingTexture('#78716c', '#1f2124'),
      this.createBuildingTexture('#52525b', '#1b1e24')
    ];
    const adobeTex = this.createBuildingTexture('#a89476', '#736049');

    const citySidewalkMat = new THREE.MeshStandardMaterial({ color: 0x525863, roughness: 0.85 });
    const forestSidewalkMat = new THREE.MeshStandardMaterial({ color: 0x3e4d40, roughness: 0.94 });
    const desertSidewalkMat = new THREE.MeshStandardMaterial({ color: 0x8c7a62, roughness: 0.94 });

    const cityCurbMat = new THREE.MeshStandardMaterial({ color: 0x3f4550, roughness: 0.75, side: THREE.DoubleSide });
    const forestCurbMat = new THREE.MeshStandardMaterial({ color: 0x4d4034, roughness: 0.92, side: THREE.DoubleSide });
    const desertCurbMat = new THREE.MeshStandardMaterial({ color: 0x7a6248, roughness: 0.94, side: THREE.DoubleSide });

    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4a392b, roughness: 0.94 });
    const foliageMat = new THREE.MeshStandardMaterial({ color: 0x344d39, roughness: 0.88 });
    const pineMat = new THREE.MeshStandardMaterial({ color: 0x283d2e, roughness: 0.9 });
    const mesaDarkMat = new THREE.MeshStandardMaterial({ color: 0x6e4a35, roughness: 0.94, flatShading: true });
    const mesaLightMat = new THREE.MeshStandardMaterial({ color: 0x8c6348, roughness: 0.94, flatShading: true });

    const isReservedRailwayBlock = (cxVal: number, czVal: number) =>
      (cxVal > 1060 && cxVal < 1180 && czVal > 1020 && czVal < 1140) || // Estação Central Elevada The Jounnte
      (cxVal > 1060 && cxVal < 1180 && czVal > 580 && czVal < 700) ||   // Terminal Ferroviário das Docas
      (cxVal > 1540 && cxVal < 1660 && czVal > 900 && czVal < 980) ||   // Pátio Elevado Desvio Elétrico
      (cxVal > 230 && cxVal < 335 && czVal > -255 && czVal < -105) ||   // Estação Histórica The Chamed
      (cxVal > 65 && cxVal < 175 && czVal > -455 && czVal < -305);      // Serraria Elevada Desvio a Vapor

    const reservedAccessibleLots = ACCESSIBLE_LOCATIONS.filter(
      (loc) =>
        loc.lotMinX !== undefined &&
        loc.lotMaxX !== undefined &&
        loc.lotMinZ !== undefined &&
        loc.lotMaxZ !== undefined
    );
    const isReservedAccessibleBlock = (b: CityBlockRect) =>
      reservedAccessibleLots.some(
        (lot) =>
          b.maxX > lot.lotMinX! + 2 &&
          b.minX < lot.lotMaxX! - 2 &&
          b.maxZ > lot.lotMinZ! + 2 &&
          b.minZ < lot.lotMaxZ! - 2
      );

    ALL_ATLAS_BLOCKS.forEach((block, idx) => {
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

      if (this.hasSidewalkSurface(block)) {
        // Terrain-conforming 0.16m climbable sidewalk slab with crisp curb edge skirts
        this.addTerrainConformingPlatform(
          block.minX,
          block.maxX,
          block.minZ,
          block.maxZ,
          this.SIDEWALK_HEIGHT,
          sMat,
          cMat,
          block.biome
        );
      }

      if (isReservedRailwayBlock(cx, cz) || isReservedAccessibleBlock(block)) {
        // Dedicated railway yards or accessible landmarks/houses handle their own 3D architecture
        return;
      }

      if (block.biome === 'forest') {
        const isUrbanSection = cz < -720;
        if (isUrbanSection) {
          const tw = Math.max(12, w - 10);
          const td = Math.max(12, d - 10);
          const bH = 18 + ((idx * 11) % 24);
          const bBottom = minH - 1.2;
          let bTop = maxH + this.SIDEWALK_HEIGHT + bH;
          const minRailY = this.getMinRailYNearBox(cx - tw / 2, cx + tw / 2, cz - td / 2, cz + td / 2, 12);
          if (minRailY < Infinity) {
            bTop = Math.min(bTop, Math.max(maxH + 4.5, minRailY - 7.0));
          }
          const actualH = Math.max(4.5, bTop - bBottom);
          const tower = new THREE.Mesh(
            new THREE.BoxGeometry(tw, actualH, td),
            new THREE.MeshStandardMaterial({ map: buildingTextures[idx % buildingTextures.length], roughness: 0.55 })
          );
          tower.position.set(cx, bBottom + actualH / 2, cz);
          if (this.graphicsQuality === 'ultra') {
            tower.castShadow = true;
            tower.receiveShadow = true;
          }
          this.scene.add(tower);

          const roofSlab = new THREE.Mesh(
            new THREE.BoxGeometry(tw + 0.6, 0.75, td + 0.6),
            new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.82 })
          );
          roofSlab.position.set(cx, bTop - 0.38, cz);
          this.scene.add(roofSlab);
          this.addBoxCollider({
            minX: cx - tw / 2,
            maxX: cx + tw / 2,
            minZ: cz - td / 2,
            maxZ: cz + td / 2,
            biome: 'forest',
            topY: bTop
          });
        } else if (block.minX === -115 && block.minZ === 145) {
          // Easter Egg #5: Alan's Family Cabin hidden deep inside dense pine woods of The Chamed
          this.addScenicReliefRidge(cx, cz, w * 0.95, d * 0.95, 5.2, 'forest');
          const cabinX = -52;
          const cabinZ = 224;
          const cabinY = this.getTerrainHeight(cabinX, cabinZ) + 0.55;
          const { group: cabinGroup, signTexture } = buildAlansFamilyCabin(
            this.getAnisotropyLimit(),
            this.graphicsQuality !== 'low'
          );
          cabinGroup.position.set(cabinX, cabinY, cabinZ);
          this.scene.add(cabinGroup);
          this.createdTextures.push(signTexture);
          this.cullableDecorProps.push({ obj: cabinGroup, x: cabinX, z: cabinZ });
          // Colliders for cabin body & porch foundation
          this.addBoxCollider({
            minX: cabinX - 5.9,
            maxX: cabinX + 5.9,
            minZ: cabinZ - 4.3,
            maxZ: cabinZ + 4.6,
            biome: 'forest',
            minY: cabinY - 1,
            topY: cabinY + 6.5
          });
          this.addBoxCollider({
            minX: cabinX - 6.3,
            maxX: cabinX + 6.3,
            minZ: cabinZ - 7.8,
            maxZ: cabinZ - 4.3,
            biome: 'forest',
            minY: cabinY - 1,
            topY: cabinY + 1.0,
            walkableTop: true
          });
          this.easterEggInteractables.push({
            id: 'alan_family_house',
            title: 'Casa da Família de Alan',
            subtitle: 'Escondida na floresta densa de The Chamed',
            actionLabel: 'Ler Placa & Lembranças [E]',
            x: cabinX,
            z: cabinZ - 9.4,
            radius: 6.5,
            extraText: 'Um antigo chalé de madeira onde Alan cresceu antes das corridas clandestinas.'
          });

          // Dense perimeter ring of 16 tall pine trees concealing the cabin from the avenues
          for (let pt = 0; pt < 16; pt++) {
            const ang = (pt / 16) * Math.PI * 2;
            const ringR = 23 + (pt % 3) * 10.5;
            const ptx = cabinX + Math.cos(ang) * ringR;
            const ptz = cabinZ + Math.sin(ang) * ringR;
            const pty = this.getTerrainHeight(ptx, ptz) + 1.0;
            const pScale = 1.08 + (pt % 3) * 0.24;
            const pineGrp = new THREE.Group();
            const trunk = new THREE.Mesh(
              new THREE.CylinderGeometry(0.5 * pScale, 0.85 * pScale, 5.6 * pScale, 7),
              trunkMat
            );
            trunk.position.y = 2.8 * pScale;
            const cone1 = new THREE.Mesh(
              new THREE.ConeGeometry(4.4 * pScale, 9.4 * pScale, 8),
              pt % 2 === 0 ? pineMat : foliageMat
            );
            cone1.position.y = 7.8 * pScale;
            const cone2 = new THREE.Mesh(new THREE.ConeGeometry(3.1 * pScale, 7.2 * pScale, 8), pineMat);
            cone2.position.y = 12.2 * pScale;
            pineGrp.add(trunk, cone1, cone2);
            pineGrp.position.set(ptx, pty, ptz);
            this.scene.add(pineGrp);
            this.cullableDecorProps.push({ obj: pineGrp, x: ptx, z: ptz });
            this.addCylinderCollider({
              x: ptx,
              z: ptz,
              radius: 0.78 * pScale,
              minY: pty - 0.5,
              topY: pty + 15.0 * pScale
            });
          }
        } else {
          // Natural grassy hillock mound inside each forest grove block + tight per-tree/boulder colliders (open to drive between trees!)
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
            this.cullableDecorProps.push({ obj: treeGroup, x: tx, z: tz });
            this.addCylinderCollider({
              x: tx,
              z: tz,
              radius: 0.72 * scale,
              minY: ty - 0.5,
              topY: ty + 14.0 * scale
            });
          }
          // Add natural mossy boulder inside forest block with exact circular hitbox
          const bx = cx + w * 0.18;
          const bz = cz - d * 0.16;
          const forestBoulder = this.createNaturalBoulder(bx, baseH + 1.0, bz, 3.2, 0x64748b, idx);
          this.scene.add(forestBoulder);
          this.cullableDecorProps.push({ obj: forestBoulder, x: bx, z: bz });
          this.addCylinderCollider({
            x: bx,
            z: bz,
            radius: 3.2 * 0.92,
            minY: baseH - 0.5,
            topY: baseH + 4.5
          });
        }
      } else if (block.biome === 'desert') {
        if (block.isAlleyQuarter) {
          const hw = Math.max(12, w - 8);
          const hd = Math.max(12, d - 8);
          const bH = 10 + ((idx * 7) % 12);
          const bBottom = minH - 1.2;
          const bTop = maxH + this.SIDEWALK_HEIGHT + bH;
          const actualH = Math.max(bH, bTop - bBottom);
          const house = new THREE.Mesh(
            new THREE.BoxGeometry(hw, actualH, hd),
            new THREE.MeshStandardMaterial({ map: adobeTex, roughness: 0.85 })
          );
          house.position.set(cx, bBottom + actualH / 2, cz);
          if (this.graphicsQuality === 'ultra') {
            house.castShadow = true;
            house.receiveShadow = true;
          }
          this.scene.add(house);
          this.addBoxCollider({
            minX: cx - hw / 2,
            maxX: cx + hw / 2,
            minZ: cz - hd / 2,
            maxZ: cz + hd / 2,
            biome: 'desert',
            isAlleyQuarter: true,
            topY: bTop
          });
        } else {
          // Layered natural sand dune + stratified canyon mesa outcrop with circular mesa hitbox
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
          this.addCylinderCollider({
            x: cx,
            z: cz,
            radius: rBase * 0.93,
            minY: baseH - 0.5,
            topY: baseH + 24
          });

          const rx = cx - rBase * 0.9;
          const rz = cz + rBase * 0.6;
          const desertBoulder = this.createNaturalBoulder(rx, baseH + 1.2, rz, 3.6, 0x735640, idx + 9);
          this.scene.add(desertBoulder);
          this.cullableDecorProps.push({ obj: desertBoulder, x: rx, z: rz });
          this.addCylinderCollider({
            x: rx,
            z: rz,
            radius: 3.6 * 0.92,
            minY: baseH - 0.5,
            topY: baseH + 4.8
          });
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

        const bBottom = minH - 1.2;
        let bTop = maxH + this.SIDEWALK_HEIGHT + bH;
        const minRailY = this.getMinRailYNearBox(cx - bW / 2, cx + bW / 2, cz - bD / 2, cz + bD / 2, 12);
        if (minRailY < Infinity) {
          bTop = Math.min(bTop, Math.max(maxH + 5.5, minRailY - 7.0));
        }
        const actualH = Math.max(5.5, bTop - bBottom);
        const tower = new THREE.Mesh(
          new THREE.BoxGeometry(bW, actualH, bD),
          new THREE.MeshStandardMaterial({ map: buildingTextures[idx % buildingTextures.length], roughness: 0.45, metalness: 0.2 })
        );
        tower.position.set(cx, bBottom + actualH / 2, cz);
        if (this.graphicsQuality === 'ultra') {
          tower.castShadow = true;
          tower.receiveShadow = true;
        }
        this.scene.add(tower);

        const roofSlab = new THREE.Mesh(
          new THREE.BoxGeometry(bW + 0.6, 0.75, bD + 0.6),
          new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.82 })
        );
        roofSlab.position.set(cx, bTop - 0.38, cz);
        this.scene.add(roofSlab);

        const hvac = new THREE.Mesh(
          new THREE.BoxGeometry(bW * 0.32, 1.6, bD * 0.32),
          new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.6, metalness: 0.35 })
        );
        hvac.position.set(cx + 1.1, bTop + 0.8, cz - 0.8);
        this.scene.add(hvac);
        this.addBoxCollider({
          minX: cx - bW / 2,
          maxX: cx + bW / 2,
          minZ: cz - bD / 2,
          maxZ: cz + bD / 2,
          biome: 'city',
          isAlleyQuarter: block.isAlleyQuarter,
          topY: bTop
        });
        if (cx >= 860 && cz >= 340) {
          this.cityTowerWalls.push({
            cx,
            cz,
            bW,
            bD,
            groundY: maxH + this.SIDEWALK_HEIGHT,
            actualTop: bTop
          });
        }

        const neonColors = [0x64748b, 0x9c824c, 0x7f3a3a, 0x52525b, 0x4b5e54];
        const signY = Math.min(maxH + 9.5, bTop - 1.6);
        const sign = new THREE.Mesh(
          new THREE.BoxGeometry(bW * 0.65, 2.2, 0.4),
          new THREE.MeshBasicMaterial({ color: neonColors[idx % neonColors.length] })
        );
        sign.position.set(cx, signY, cz + bD / 2 + 0.3);
        this.scene.add(sign);
      }
    });

    // 7. Build 3D Border Welcome Arches ("BEM-VINDO A ...") placed cleanly on road elevation
    const pillarMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6, roughness: 0.45 });
    const stripeMat = new THREE.MeshBasicMaterial({ color: 0x71717a });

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

    // 9. Build Rich World Decorations (Destructible Streetlamps, Sidewalk Trees, Trash Bins + Garbage Bags, Sittable Benches, Hydrants & Bollards)
    this.buildWorldDecorations();
    this.buildRailroadAndTrains();
  }

  private localPointToWorld(bx: number, bz: number, rotY: number, lx: number, lz: number): { x: number; z: number } {
    const cos = Math.cos(rotY);
    const sin = Math.sin(rotY);
    return {
      x: bx + lx * cos + lz * sin,
      z: bz - lx * sin + lz * cos
    };
  }

  private addLocalBoxCollider(
    bx: number,
    bz: number,
    rotY: number,
    groundY: number,
    biome: 'city' | 'forest' | 'desert',
    lx: number,
    lz: number,
    w: number,
    d: number,
    localTopY: number,
    localRotY = 0,
    localMinY = -0.5,
    disabled = false
  ): CityBlockRect {
    let hw = w * 0.5;
    let hd = d * 0.5;
    if (localRotY !== 0) {
      const c = Math.abs(Math.cos(localRotY));
      const s = Math.abs(Math.sin(localRotY));
      const rotHw = hw * c + hd * s;
      const rotHd = hw * s + hd * c;
      hw = rotHw;
      hd = rotHd;
    }
    const rect = this.localBoxToWorldRect(
      bx,
      bz,
      rotY,
      lx - hw,
      lx + hw,
      lz - hd,
      lz + hd,
      biome,
      groundY + Math.max(1.45, localTopY)
    );
    rect.minY = groundY + localMinY;
    rect.noStepUp = true;
    rect.disabled = disabled;
    return this.addBoxCollider(rect);
  }

  private addSwingingDoor(
    parent: THREE.Group,
    lx: number,
    ly: number,
    lz: number,
    totalWidth: number,
    doorHeight: number,
    doorMat: THREE.Material,
    glassMat: THREE.Material,
    facingRotY: number,
    buildingX: number,
    buildingZ: number,
    isDouble = true,
    triggerDist = 4.6,
    doorColliderCfg?: {
      groundY: number;
      biome: 'city' | 'forest' | 'desert';
      localX: number;
      localZ: number;
      localRotY?: number;
    }
  ) {
    const doorGrp = new THREE.Group();
    doorGrp.position.set(lx, ly, lz);

    const buildLeaf = (leafW: number, dir: 1 | -1) => {
      const leaf = new THREE.Group();
      const frame = new THREE.Mesh(this.sharedArchBoxGeo, doorMat);
      frame.scale.set(leafW - 0.06, doorHeight - 0.08, 0.14);
      frame.position.set(dir * (leafW * 0.5), doorHeight * 0.5, 0);

      const glassInset = new THREE.Mesh(this.sharedArchBoxGeo, glassMat);
      glassInset.scale.set(Math.max(0.32, leafW * 0.62), Math.max(0.8, doorHeight * 0.52), 0.17);
      glassInset.position.set(dir * (leafW * 0.5), doorHeight * 0.58, 0);

      const railMid = new THREE.Mesh(this.sharedArchBoxGeo, doorMat);
      railMid.scale.set(leafW - 0.1, 0.14, 0.18);
      railMid.position.set(dir * (leafW * 0.5), doorHeight * 0.34, 0);

      const handle = new THREE.Mesh(this.sharedArchBoxGeo, this.sharedArchMaterials.applianceSteel);
      handle.scale.set(0.08, 0.38, 0.26);
      handle.position.set(dir * (leafW - 0.22), doorHeight * 0.42, 0);

      leaf.add(frame, glassInset, railMid, handle);
      return leaf;
    };

    let pivotL: THREE.Group;
    let pivotR: THREE.Group | null = null;
    const isDoubleLeaf = isDouble && totalWidth >= 2.2;

    if (isDoubleLeaf) {
      const leafW = totalWidth * 0.5;
      pivotL = new THREE.Group();
      pivotL.position.set(-totalWidth * 0.5, 0, 0);
      pivotL.add(buildLeaf(leafW, 1));

      pivotR = new THREE.Group();
      pivotR.position.set(totalWidth * 0.5, 0, 0);
      pivotR.add(buildLeaf(leafW, -1));

      doorGrp.add(pivotL, pivotR);
    } else {
      pivotL = new THREE.Group();
      pivotL.position.set(-totalWidth * 0.5, 0, 0);
      pivotL.add(buildLeaf(totalWidth, 1));
      doorGrp.add(pivotL);
    }

    parent.add(doorGrp);

    let closedCollider: CityBlockRect | undefined;
    let openColliders: CityBlockRect[] | undefined;
    let doorWorldX: number;
    let doorWorldZ: number;

    if (doorColliderCfg) {
      const wp = this.localPointToWorld(
        buildingX,
        buildingZ,
        facingRotY,
        doorColliderCfg.localX,
        doorColliderCfg.localZ
      );
      doorWorldX = wp.x;
      doorWorldZ = wp.z;

      const dRot = doorColliderCfg.localRotY ?? 0;
      const cosD = Math.cos(dRot);
      const sinD = Math.sin(dRot);
      const toBldg = (dx: number, dz: number) => ({
        x: doorColliderCfg.localX + dx * cosD + dz * sinD,
        z: doorColliderCfg.localZ - dx * sinD + dz * cosD
      });

      closedCollider = this.addLocalBoxCollider(
        buildingX,
        buildingZ,
        facingRotY,
        doorColliderCfg.groundY,
        doorColliderCfg.biome,
        doorColliderCfg.localX,
        doorColliderCfg.localZ,
        totalWidth,
        0.42,
        ly + doorHeight,
        dRot,
        -0.3,
        false
      );

      openColliders = [];
      if (isDoubleLeaf) {
        const leafW = totalWidth * 0.5;
        const leftOpen = toBldg(-totalWidth * 0.5 - 0.11, -leafW * 0.5);
        const rightOpen = toBldg(totalWidth * 0.5 + 0.11, -leafW * 0.5);
        openColliders.push(
          this.addLocalBoxCollider(
            buildingX,
            buildingZ,
            facingRotY,
            doorColliderCfg.groundY,
            doorColliderCfg.biome,
            leftOpen.x,
            leftOpen.z,
            0.22,
            leafW,
            ly + doorHeight,
            dRot,
            -0.3,
            true
          ),
          this.addLocalBoxCollider(
            buildingX,
            buildingZ,
            facingRotY,
            doorColliderCfg.groundY,
            doorColliderCfg.biome,
            rightOpen.x,
            rightOpen.z,
            0.22,
            leafW,
            ly + doorHeight,
            dRot,
            -0.3,
            true
          )
        );
      } else {
        const singleOpen = toBldg(-totalWidth * 0.5 - 0.1, -totalWidth * 0.5);
        openColliders.push(
          this.addLocalBoxCollider(
            buildingX,
            buildingZ,
            facingRotY,
            doorColliderCfg.groundY,
            doorColliderCfg.biome,
            singleOpen.x,
            singleOpen.z,
            0.22,
            totalWidth,
            ly + doorHeight,
            dRot,
            -0.3,
            true
          )
        );
      }
    } else {
      const wp = this.localPointToWorld(buildingX, buildingZ, facingRotY, lx, lz);
      doorWorldX = wp.x;
      doorWorldZ = wp.z;
    }

    this.animatedDoors.push({
      group: doorGrp,
      pivotL,
      pivotR,
      worldX: doorWorldX,
      worldZ: doorWorldZ,
      openAmt: 0,
      triggerDist,
      closedCollider,
      openColliders
    });
  }

  private addInteriorDividerDoor(
    interiorGroup: THREE.Group,
    lx: number,
    lz: number,
    span: number,
    height: number,
    alongZ: boolean,
    wallMat: THREE.Material,
    doorMat: THREE.Material,
    facingRotY: number,
    buildingX: number,
    buildingZ: number,
    groundY = 0,
    biome: 'city' | 'forest' | 'desert' = 'city'
  ) {
    const divGrp = new THREE.Group();
    divGrp.position.set(lx, 0, lz);
    const localRotY = alongZ ? Math.PI * 0.5 : 0;
    if (alongZ) divGrp.rotation.y = localRotY;

    const doorW = span >= 3.2 ? Math.max(1.68, Math.min(2.35, span * 0.45)) : Math.min(2.0, span * 0.48);
    const doorH = Math.min(height - 0.45, 3.1);
    const wingW = Math.max(0.45, (span - doorW) * 0.5);

    const wingL = new THREE.Mesh(this.sharedArchBoxGeo, wallMat);
    wingL.scale.set(wingW, height, 0.3);
    wingL.position.set(-(doorW * 0.5 + wingW * 0.5), height * 0.5, 0);

    const wingR = new THREE.Mesh(this.sharedArchBoxGeo, wallMat);
    wingR.scale.set(wingW, height, 0.3);
    wingR.position.set(doorW * 0.5 + wingW * 0.5, height * 0.5, 0);

    // Baseboard along partition wings
    const baseL = new THREE.Mesh(this.sharedArchBoxGeo, this.sharedArchMaterials.darkSteel);
    baseL.scale.set(wingW, 0.22, 0.36);
    baseL.position.set(-(doorW * 0.5 + wingW * 0.5), 0.44, 0);
    const baseR = baseL.clone();
    baseR.position.x = doorW * 0.5 + wingW * 0.5;

    const header = new THREE.Mesh(this.sharedArchBoxGeo, wallMat);
    header.scale.set(doorW, Math.max(0.3, height - doorH), 0.3);
    header.position.set(0, doorH + (height - doorH) * 0.5, 0);

    const frameL = new THREE.Mesh(this.sharedArchBoxGeo, this.sharedArchMaterials.darkSteel);
    frameL.scale.set(0.16, doorH, 0.38);
    frameL.position.set(-doorW * 0.5 + 0.06, doorH * 0.5, 0);
    const frameR = frameL.clone();
    frameR.position.x = doorW * 0.5 - 0.06;
    const lintel = new THREE.Mesh(this.sharedArchBoxGeo, this.sharedArchMaterials.darkSteel);
    lintel.scale.set(doorW + 0.22, 0.16, 0.4);
    lintel.position.set(0, doorH + 0.06, 0);

    divGrp.add(wingL, wingR, baseL, baseR, header, frameL, frameR, lintel);
    interiorGroup.add(divGrp);

    // Register solid world colliders for partition wings and doorpost jambs
    const cosD = Math.cos(localRotY);
    const sinD = Math.sin(localRotY);
    const toBldg = (dx: number, dz: number) => ({
      x: lx + dx * cosD + dz * sinD,
      z: lz - dx * sinD + dz * cosD
    });
    const wingLPos = toBldg(-(doorW * 0.5 + wingW * 0.5), 0);
    const wingRPos = toBldg(doorW * 0.5 + wingW * 0.5, 0);
    this.addLocalBoxCollider(buildingX, buildingZ, facingRotY, groundY, biome, wingLPos.x, wingLPos.z, wingW, 0.36, height, localRotY);
    this.addLocalBoxCollider(buildingX, buildingZ, facingRotY, groundY, biome, wingRPos.x, wingRPos.z, wingW, 0.36, height, localRotY);

    const jLPos = toBldg(-doorW * 0.5 + 0.06, 0);
    const jRPos = toBldg(doorW * 0.5 - 0.06, 0);
    this.addLocalBoxCollider(buildingX, buildingZ, facingRotY, groundY, biome, jLPos.x, jLPos.z, 0.18, 0.4, doorH, localRotY);
    this.addLocalBoxCollider(buildingX, buildingZ, facingRotY, groundY, biome, jRPos.x, jRPos.z, 0.18, 0.4, doorH, localRotY);

    this.addSwingingDoor(
      divGrp,
      0,
      0.24,
      0,
      doorW - 0.18,
      doorH - 0.24,
      doorMat,
      this.sharedArchMaterials.clearWindow,
      facingRotY,
      buildingX,
      buildingZ,
      false,
      3.8,
      {
        groundY,
        biome,
        localX: lx,
        localZ: lz,
        localRotY
      }
    );
  }

  private addInteriorRoomTrim(
    interiorGroup: THREE.Group,
    W: number,
    D: number,
    wallH: number,
    wallThick: number,
    doorHalfW: number,
    trimMat: THREE.Material,
    artMat: THREE.Material
  ) {
    const m = this.sharedArchMaterials;
    const halfW = W * 0.5;
    const halfD = D * 0.5;
    const innerW = Math.max(4, W - wallThick * 2);
    const innerD = Math.max(4, D - wallThick * 2);

    // Floor baseboards (rodapés) along back, left, right, and front wing walls
    const baseH = 0.22;
    const baseY = 0.42;
    const backBase = new THREE.Mesh(this.sharedArchBoxGeo, trimMat);
    backBase.scale.set(innerW, baseH, 0.08);
    backBase.position.set(0, baseY, halfD - wallThick - 0.04);

    const leftBase = new THREE.Mesh(this.sharedArchBoxGeo, trimMat);
    leftBase.scale.set(0.08, baseH, innerD);
    leftBase.position.set(-halfW + wallThick + 0.04, baseY, 0);
    const rightBase = leftBase.clone();
    rightBase.position.x = halfW - wallThick - 0.04;

    const frontSegW = Math.max(0.8, halfW - doorHalfW - wallThick);
    const frontBaseL = new THREE.Mesh(this.sharedArchBoxGeo, trimMat);
    frontBaseL.scale.set(frontSegW, baseH, 0.08);
    frontBaseL.position.set(-halfW + wallThick + frontSegW * 0.5, baseY, -halfD + wallThick + 0.04);
    const frontBaseR = frontBaseL.clone();
    frontBaseR.position.x = halfW - wallThick - frontSegW * 0.5;

    // Ceiling crown molding
    const crownY = wallH - 0.24;
    const backCrown = new THREE.Mesh(this.sharedArchBoxGeo, trimMat);
    backCrown.scale.set(innerW, 0.16, 0.12);
    backCrown.position.set(0, crownY, halfD - wallThick - 0.05);
    const leftCrown = new THREE.Mesh(this.sharedArchBoxGeo, trimMat);
    leftCrown.scale.set(0.12, 0.16, innerD);
    leftCrown.position.set(-halfW + wallThick + 0.05, crownY, 0);
    const rightCrown = leftCrown.clone();
    rightCrown.position.x = halfW - wallThick - 0.05;

    interiorGroup.add(backBase, leftBase, rightBase, frontBaseL, frontBaseR, backCrown, leftCrown, rightCrown);

    // Interior side-window curtains/drapes + framed wall paintings
    const winH = Math.min(2.6, wallH * 0.42);
    const winY = Math.max(1.8, wallH * 0.48);
    for (const side of [-1, 1]) {
      const ix = side * (halfW - wallThick - 0.06);
      for (const wz of [-D * 0.22, D * 0.22]) {
        const panelSpan = Math.min(3.4, D * 0.23);
        const drapeA = new THREE.Mesh(this.sharedArchBoxGeo, m.curtainFabric);
        drapeA.scale.set(0.1, winH + 0.35, 0.36);
        drapeA.position.set(ix, winY, wz - panelSpan * 0.46);
        const drapeB = drapeA.clone();
        drapeB.position.z = wz + panelSpan * 0.46;
        const rod = new THREE.Mesh(this.sharedArchBoxGeo, m.darkSteel);
        rod.scale.set(0.08, 0.07, panelSpan + 0.85);
        rod.position.set(ix, winY + winH * 0.5 + 0.2, wz);
        interiorGroup.add(drapeA, drapeB, rod);
      }
      // Framed artwork on middle side wall
      const artFrame = new THREE.Mesh(this.sharedArchBoxGeo, m.darkWalnut);
      artFrame.scale.set(0.08, 1.35, 1.95);
      artFrame.position.set(ix, Math.min(wallH - 1.2, 2.55), 0);
      const artCanvas = new THREE.Mesh(this.sharedArchBoxGeo, artMat);
      artCanvas.scale.set(0.1, 1.12, 1.72);
      artCanvas.position.set(ix - side * 0.015, Math.min(wallH - 1.2, 2.55), 0);
      interiorGroup.add(artFrame, artCanvas);
    }

    // Back-wall framed centerpiece art
    if (innerW >= 8) {
      const bFrame = new THREE.Mesh(this.sharedArchBoxGeo, m.brassGold);
      bFrame.scale.set(2.5, 1.45, 0.08);
      bFrame.position.set(0, Math.min(wallH - 1.3, 2.7), halfD - wallThick - 0.05);
      const bCanvas = new THREE.Mesh(this.sharedArchBoxGeo, artMat);
      bCanvas.scale.set(2.26, 1.22, 0.1);
      bCanvas.position.set(0, Math.min(wallH - 1.3, 2.7), halfD - wallThick - 0.065);
      interiorGroup.add(bFrame, bCanvas);
    }
  }

  private addDetailedSofa(
    parent: THREE.Group,
    loc: { buildingX: number; buildingZ: number; facingRotY: number },
    groundY: number,
    biome: 'city' | 'forest' | 'desert',
    lx: number,
    floorY: number,
    lz: number,
    w: number,
    d: number,
    rotY: number,
    fabricMat: THREE.Material,
    legMat: THREE.Material,
    pillowMat: THREE.Material
  ) {
    const g = new THREE.Group();
    g.position.set(lx, floorY, lz);
    g.rotation.y = rotY;

    const legH = 0.14;
    const baseH = 0.24;
    const armW = Math.min(0.28, w * 0.11);
    const backD = Math.min(0.32, d * 0.24);
    const seatW = w - armW * 2;
    const seatD = d - backD;

    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const foot = new THREE.Mesh(this.sharedArchCylGeo, legMat);
        foot.scale.set(0.06, legH, 0.06);
        foot.position.set(sx * (w * 0.5 - 0.14), legH * 0.5, sz * (d * 0.5 - 0.14));
        g.add(foot);
      }
    }

    const base = new THREE.Mesh(this.sharedArchBoxGeo, legMat);
    base.scale.set(w - 0.06, baseH, d - 0.06);
    base.position.set(0, legH + baseH * 0.5, 0);

    const backrest = new THREE.Mesh(this.sharedArchBoxGeo, fabricMat);
    backrest.scale.set(w, 0.86, backD);
    backrest.position.set(0, legH + baseH + 0.34, d * 0.5 - backD * 0.5);

    const armL = new THREE.Mesh(this.sharedArchBoxGeo, fabricMat);
    armL.scale.set(armW, 0.52, d - 0.04);
    armL.position.set(-w * 0.5 + armW * 0.5, legH + baseH + 0.24, 0);
    const armR = armL.clone();
    armR.position.x = w * 0.5 - armW * 0.5;

    const cushCount = w >= 3.2 ? 3 : 2;
    const cushW = (seatW - 0.08 * (cushCount - 1)) / cushCount;
    for (let i = 0; i < cushCount; i++) {
      const cx = -seatW * 0.5 + cushW * (i + 0.5) + i * 0.08 * (cushCount > 1 ? 1 : 0);
      const seatCush = new THREE.Mesh(this.sharedArchBoxGeo, fabricMat);
      seatCush.scale.set(cushW, 0.2, seatD - 0.04);
      seatCush.position.set(cx, legH + baseH + 0.1, -backD * 0.5);
      const backCush = new THREE.Mesh(this.sharedArchBoxGeo, fabricMat);
      backCush.scale.set(cushW - 0.02, 0.44, 0.16);
      backCush.position.set(cx, legH + baseH + 0.4, d * 0.5 - backD - 0.07);
      backCush.rotation.x = -0.14;
      g.add(seatCush, backCush);
    }

    for (const side of [-1, 1]) {
      const throwP = new THREE.Mesh(this.sharedArchBoxGeo, pillowMat);
      throwP.scale.set(0.36, 0.32, 0.14);
      throwP.position.set(side * (seatW * 0.5 - 0.22), legH + baseH + 0.34, d * 0.5 - backD - 0.18);
      throwP.rotation.y = side * -0.45;
      throwP.rotation.z = side * 0.18;
      g.add(throwP);
    }

    g.add(base, backrest, armL, armR);
    parent.add(g);

    this.addLocalBoxCollider(
      loc.buildingX,
      loc.buildingZ,
      loc.facingRotY,
      groundY,
      biome,
      lx,
      lz,
      w,
      d,
      floorY + 1.25,
      rotY
    );
  }

  private addDetailedBed(
    parent: THREE.Group,
    loc: { buildingX: number; buildingZ: number; facingRotY: number },
    groundY: number,
    biome: 'city' | 'forest' | 'desert',
    lx: number,
    floorY: number,
    lz: number,
    w: number,
    d: number,
    rotY: number,
    frameMat: THREE.Material,
    sheetMat: THREE.Material,
    blanketMat: THREE.Material
  ) {
    const g = new THREE.Group();
    g.position.set(lx, floorY, lz);
    g.rotation.y = rotY;

    const legH = 0.2;
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const post = new THREE.Mesh(this.sharedArchBoxGeo, frameMat);
        post.scale.set(0.12, legH, 0.12);
        post.position.set(sx * (w * 0.5 - 0.1), legH * 0.5, sz * (d * 0.5 - 0.1));
        g.add(post);
      }
    }

    const baseFrame = new THREE.Mesh(this.sharedArchBoxGeo, frameMat);
    baseFrame.scale.set(w, 0.24, d);
    baseFrame.position.set(0, legH + 0.12, 0);

    const headboard = new THREE.Mesh(this.sharedArchBoxGeo, frameMat);
    headboard.scale.set(w + 0.08, 1.18, 0.14);
    headboard.position.set(0, legH + 0.59, d * 0.5 - 0.07);

    const footboard = new THREE.Mesh(this.sharedArchBoxGeo, frameMat);
    footboard.scale.set(w + 0.04, 0.52, 0.12);
    footboard.position.set(0, legH + 0.26, -d * 0.5 + 0.06);

    const mattress = new THREE.Mesh(this.sharedArchBoxGeo, sheetMat);
    mattress.scale.set(w - 0.16, 0.28, d - 0.28);
    mattress.position.set(0, legH + 0.36, 0);

    const duvet = new THREE.Mesh(this.sharedArchBoxGeo, blanketMat);
    duvet.scale.set(w - 0.08, 0.1, (d - 0.3) * 0.62);
    duvet.position.set(0, legH + 0.49, -d * 0.16);

    const pillowCount = w >= 2.0 ? 2 : 1;
    const pW = pillowCount === 2 ? w * 0.36 : w * 0.65;
    for (let i = 0; i < pillowCount; i++) {
      const px = pillowCount === 2 ? (i === 0 ? -w * 0.22 : w * 0.22) : 0;
      const pil = new THREE.Mesh(this.sharedArchBoxGeo, this.sharedArchMaterials.whiteTrim);
      pil.scale.set(pW, 0.16, 0.52);
      pil.position.set(px, legH + 0.58, d * 0.5 - 0.48);
      pil.rotation.x = 0.12;
      g.add(pil);
    }

    g.add(baseFrame, headboard, footboard, mattress, duvet);
    parent.add(g);

    this.addLocalBoxCollider(
      loc.buildingX,
      loc.buildingZ,
      loc.facingRotY,
      groundY,
      biome,
      lx,
      lz,
      w + 0.08,
      d,
      floorY + 1.35,
      rotY
    );
  }

  private addDetailedWardrobe(
    parent: THREE.Group,
    loc: { buildingX: number; buildingZ: number; facingRotY: number },
    groundY: number,
    biome: 'city' | 'forest' | 'desert',
    lx: number,
    floorY: number,
    lz: number,
    w: number,
    h: number,
    d: number,
    rotY: number,
    bodyMat: THREE.Material,
    handleMat: THREE.Material
  ) {
    const g = new THREE.Group();
    g.position.set(lx, floorY, lz);
    g.rotation.y = rotY;

    const plinth = new THREE.Mesh(this.sharedArchBoxGeo, this.sharedArchMaterials.darkSteel);
    plinth.scale.set(w - 0.06, 0.12, d - 0.06);
    plinth.position.set(0, 0.06, 0);

    const body = new THREE.Mesh(this.sharedArchBoxGeo, bodyMat);
    body.scale.set(w, h - 0.2, d);
    body.position.set(0, 0.12 + (h - 0.2) * 0.5, 0);

    const crown = new THREE.Mesh(this.sharedArchBoxGeo, bodyMat);
    crown.scale.set(w + 0.12, 0.1, d + 0.1);
    crown.position.set(0, h - 0.05, 0);

    const doorW = (w - 0.16) * 0.5;
    const doorH = h - 0.34;
    for (const side of [-1, 1]) {
      const doorPanel = new THREE.Mesh(this.sharedArchBoxGeo, bodyMat);
      doorPanel.scale.set(doorW, doorH, 0.05);
      doorPanel.position.set(side * (doorW * 0.5 + 0.02), 0.18 + doorH * 0.5, -d * 0.5 - 0.02);

      const handle = new THREE.Mesh(this.sharedArchBoxGeo, handleMat);
      handle.scale.set(0.04, 0.28, 0.06);
      handle.position.set(side * 0.09, h * 0.5, -d * 0.5 - 0.06);
      g.add(doorPanel, handle);
    }

    g.add(plinth, body, crown);
    parent.add(g);

    this.addLocalBoxCollider(
      loc.buildingX,
      loc.buildingZ,
      loc.facingRotY,
      groundY,
      biome,
      lx,
      lz,
      w + 0.1,
      d + 0.1,
      floorY + h,
      rotY
    );
  }

  private addDetailedTable(
    parent: THREE.Group,
    loc: { buildingX: number; buildingZ: number; facingRotY: number },
    groundY: number,
    biome: 'city' | 'forest' | 'desert',
    lx: number,
    floorY: number,
    lz: number,
    w: number,
    h: number,
    d: number,
    rotY: number,
    topMat: THREE.Material,
    legMat: THREE.Material,
    chairMode: 'none' | 'sides_z' | 'sides_x' | 'four' = 'none',
    chairMat?: THREE.Material
  ) {
    const g = new THREE.Group();
    g.position.set(lx, floorY, lz);
    g.rotation.y = rotY;

    const topThick = 0.09;
    const legH = Math.max(0.25, h - topThick);
    const legOffX = Math.max(0.15, w * 0.5 - 0.14);
    const legOffZ = Math.max(0.15, d * 0.5 - 0.14);

    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const leg = new THREE.Mesh(this.sharedArchBoxGeo, legMat);
        leg.scale.set(0.1, legH, 0.1);
        leg.position.set(sx * legOffX, legH * 0.5, sz * legOffZ);
        g.add(leg);
      }
    }

    const apron = new THREE.Mesh(this.sharedArchBoxGeo, legMat);
    apron.scale.set(w - 0.18, 0.12, d - 0.18);
    apron.position.set(0, h - topThick - 0.06, 0);

    const top = new THREE.Mesh(this.sharedArchBoxGeo, topMat);
    top.scale.set(w, topThick, d);
    top.position.set(0, h - topThick * 0.5, 0);

    g.add(apron, top);
    parent.add(g);

    this.addLocalBoxCollider(
      loc.buildingX,
      loc.buildingZ,
      loc.facingRotY,
      groundY,
      biome,
      lx,
      lz,
      w,
      d,
      floorY + Math.max(1.2, h),
      rotY
    );

    if (chairMode !== 'none') {
      const cMat = chairMat ?? legMat;
      const cosR = Math.cos(rotY);
      const sinR = Math.sin(rotY);
      const offsets: Array<{ dx: number; dz: number; cRot: number }> = [];
      if (chairMode === 'sides_z' || chairMode === 'four') {
        offsets.push({ dx: 0, dz: -(d * 0.5 + 0.52), cRot: 0 });
        offsets.push({ dx: 0, dz: d * 0.5 + 0.52, cRot: Math.PI });
      }
      if (chairMode === 'sides_x' || chairMode === 'four') {
        offsets.push({ dx: -(w * 0.5 + 0.52), dz: 0, cRot: Math.PI * 0.5 });
        offsets.push({ dx: w * 0.5 + 0.52, dz: 0, cRot: -Math.PI * 0.5 });
      }
      for (const o of offsets) {
        const cg = new THREE.Group();
        const wx = lx + o.dx * cosR + o.dz * sinR;
        const wz = lz - o.dx * sinR + o.dz * cosR;
        cg.position.set(wx, floorY, wz);
        cg.rotation.y = rotY + o.cRot;

        const seatH = 0.46;
        for (const cx of [-0.21, 0.21]) {
          for (const cz of [-0.21, 0.21]) {
            const cLeg = new THREE.Mesh(this.sharedArchBoxGeo, legMat);
            cLeg.scale.set(0.06, seatH, 0.06);
            cLeg.position.set(cx, seatH * 0.5, cz);
            cg.add(cLeg);
          }
        }
        const seat = new THREE.Mesh(this.sharedArchBoxGeo, cMat);
        seat.scale.set(0.52, 0.08, 0.52);
        seat.position.set(0, seatH + 0.04, 0);
        const back = new THREE.Mesh(this.sharedArchBoxGeo, cMat);
        back.scale.set(0.52, 0.52, 0.07);
        back.position.set(0, seatH + 0.3, -0.225);
        cg.add(seat, back);
        parent.add(cg);

        this.addLocalBoxCollider(
          loc.buildingX,
          loc.buildingZ,
          loc.facingRotY,
          groundY,
          biome,
          wx,
          wz,
          0.56,
          0.56,
          floorY + 1.2,
          rotY + o.cRot
        );
      }
    }
  }

  private addDetailedCounter(
    parent: THREE.Group,
    loc: { buildingX: number; buildingZ: number; facingRotY: number },
    groundY: number,
    biome: 'city' | 'forest' | 'desert',
    lx: number,
    floorY: number,
    lz: number,
    w: number,
    h: number,
    d: number,
    rotY: number,
    bodyMat: THREE.Material,
    topMat: THREE.Material,
    style: 'kitchen' | 'reception' | 'bar' | 'workbench'
  ) {
    const g = new THREE.Group();
    g.position.set(lx, floorY, lz);
    g.rotation.y = rotY;
    const m = this.sharedArchMaterials;

    const kick = new THREE.Mesh(this.sharedArchBoxGeo, m.darkSteel);
    kick.scale.set(w - 0.12, 0.12, d - 0.12);
    kick.position.set(0, 0.06, 0);

    const bodyH = Math.max(0.4, h - 0.24);
    const body = new THREE.Mesh(this.sharedArchBoxGeo, bodyMat);
    body.scale.set(w, bodyH, d - 0.08);
    body.position.set(0, 0.12 + bodyH * 0.5, 0);

    const top = new THREE.Mesh(this.sharedArchBoxGeo, topMat);
    top.scale.set(w + 0.14, 0.12, d + 0.12);
    top.position.set(0, h - 0.06, 0);

    const doorsCount = Math.max(2, Math.floor(w / 0.95));
    const panelW = (w - 0.22) / doorsCount - 0.06;
    for (let i = 0; i < doorsCount; i++) {
      const px = -w * 0.5 + 0.11 + (i + 0.5) * ((w - 0.22) / doorsCount);
      const panel = new THREE.Mesh(this.sharedArchBoxGeo, bodyMat);
      panel.scale.set(panelW, bodyH - 0.14, 0.05);
      panel.position.set(px, 0.12 + bodyH * 0.5, -d * 0.5 + 0.02);
      const knob = new THREE.Mesh(this.sharedArchBoxGeo, m.applianceSteel);
      knob.scale.set(0.05, 0.16, 0.06);
      knob.position.set(px + panelW * 0.34, 0.12 + bodyH * 0.72, -d * 0.5 - 0.02);
      g.add(panel, knob);
    }

    if (style === 'kitchen') {
      // Stainless sink + curved faucet + dark cooktop burners
      const sink = new THREE.Mesh(this.sharedArchBoxGeo, m.darkSteel);
      sink.scale.set(Math.min(1.1, w * 0.24), 0.05, d * 0.52);
      sink.position.set(-w * 0.2, h + 0.015, 0);
      const faucet = new THREE.Mesh(this.sharedArchCylGeo, m.applianceSteel);
      faucet.scale.set(0.035, 0.34, 0.035);
      faucet.position.set(-w * 0.2, h + 0.18, d * 0.28);
      const stove = new THREE.Mesh(this.sharedArchBoxGeo, m.darkSteel);
      stove.scale.set(Math.min(1.25, w * 0.26), 0.05, d * 0.58);
      stove.position.set(w * 0.22, h + 0.02, 0);
      g.add(sink, faucet, stove);
    } else if (style === 'bar') {
      const footRail = new THREE.Mesh(this.sharedArchCylGeo, m.brassGold);
      footRail.rotation.z = Math.PI * 0.5;
      footRail.scale.set(0.04, w, 0.04);
      footRail.position.set(0, 0.2, -d * 0.5 - 0.18);
      g.add(footRail);
    } else if (style === 'workbench') {
      const vise = new THREE.Mesh(this.sharedArchBoxGeo, m.fireRed);
      vise.scale.set(0.32, 0.22, 0.34);
      vise.position.set(-w * 0.35, h + 0.11, -d * 0.32);
      g.add(vise);
    }

    g.add(kick, body, top);
    parent.add(g);

    this.addLocalBoxCollider(
      loc.buildingX,
      loc.buildingZ,
      loc.facingRotY,
      groundY,
      biome,
      lx,
      lz,
      w + 0.14,
      d + 0.14,
      floorY + Math.max(1.3, h),
      rotY
    );
  }

  private addDetailedFridge(
    parent: THREE.Group,
    loc: { buildingX: number; buildingZ: number; facingRotY: number },
    groundY: number,
    biome: 'city' | 'forest' | 'desert',
    lx: number,
    floorY: number,
    lz: number,
    rotY = 0
  ) {
    const g = new THREE.Group();
    g.position.set(lx, floorY, lz);
    g.rotation.y = rotY;
    const m = this.sharedArchMaterials;

    const w = 1.22;
    const h = 2.32;
    const d = 1.1;

    const cabinet = new THREE.Mesh(this.sharedArchBoxGeo, m.applianceSteel);
    cabinet.scale.set(w, h, d);
    cabinet.position.set(0, h * 0.5, 0);

    const upperDoor = new THREE.Mesh(this.sharedArchBoxGeo, m.applianceSteel);
    upperDoor.scale.set(w - 0.08, 0.72, 0.05);
    upperDoor.position.set(0, h - 0.4, -d * 0.5 - 0.02);

    const lowerDoor = new THREE.Mesh(this.sharedArchBoxGeo, m.applianceSteel);
    lowerDoor.scale.set(w - 0.08, h - 0.88, 0.05);
    lowerDoor.position.set(0, (h - 0.88) * 0.5 + 0.06, -d * 0.5 - 0.02);

    const dispenser = new THREE.Mesh(this.sharedArchBoxGeo, m.darkSteel);
    dispenser.scale.set(0.34, 0.42, 0.04);
    dispenser.position.set(-0.22, 1.15, -d * 0.5 - 0.045);

    const handleU = new THREE.Mesh(this.sharedArchBoxGeo, m.darkSteel);
    handleU.scale.set(0.05, 0.45, 0.06);
    handleU.position.set(w * 0.34, h - 0.4, -d * 0.5 - 0.065);
    const handleL = new THREE.Mesh(this.sharedArchBoxGeo, m.darkSteel);
    handleL.scale.set(0.05, 0.78, 0.06);
    handleL.position.set(w * 0.34, 0.96, -d * 0.5 - 0.065);

    g.add(cabinet, upperDoor, lowerDoor, dispenser, handleU, handleL);
    parent.add(g);

    this.addLocalBoxCollider(
      loc.buildingX,
      loc.buildingZ,
      loc.facingRotY,
      groundY,
      biome,
      lx,
      lz,
      w + 0.06,
      d + 0.08,
      floorY + h,
      rotY
    );
  }

  private addDetailedShelf(
    parent: THREE.Group,
    loc: { buildingX: number; buildingZ: number; facingRotY: number },
    groundY: number,
    biome: 'city' | 'forest' | 'desert',
    lx: number,
    floorY: number,
    lz: number,
    w: number,
    h: number,
    d: number,
    rotY: number,
    frameMat: THREE.Material,
    stockKind: 'books' | 'medical' | 'store' | 'armory' | 'cargo'
  ) {
    const g = new THREE.Group();
    g.position.set(lx, floorY, lz);
    g.rotation.y = rotY;
    const m = this.sharedArchMaterials;

    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const post = new THREE.Mesh(this.sharedArchBoxGeo, frameMat);
        post.scale.set(0.09, h, 0.09);
        post.position.set(sx * (w * 0.5 - 0.05), h * 0.5, sz * (d * 0.5 - 0.05));
        g.add(post);
      }
    }

    const tiers = h >= 2.2 ? 4 : 3;
    const stockMats =
      stockKind === 'books'
        ? [m.bookBlue, m.bookRed, m.bookAmber]
        : stockKind === 'medical'
        ? [m.hospitalWhite, m.hospitalTeal, m.fireRed]
        : stockKind === 'armory'
        ? [m.darkSteel, m.duvetOlive, m.applianceSteel]
        : stockKind === 'cargo'
        ? [m.fenceWood, m.darkSteel, m.duvetOlive]
        : [m.bookBlue, m.bookAmber, m.hospitalWhite];

    for (let t = 0; t < tiers; t++) {
      const sy = 0.14 + (t / (tiers - 1)) * (h - 0.24);
      const board = new THREE.Mesh(this.sharedArchBoxGeo, frameMat);
      board.scale.set(w, 0.07, d);
      board.position.set(0, sy, 0);
      g.add(board);

      if (t < tiers - 1) {
        const itemsPerRow = Math.max(2, Math.floor(w / 0.72));
        for (let k = 0; k < itemsPerRow; k++) {
          const ix = -w * 0.4 + (k + 0.5) * ((w * 0.8) / itemsPerRow);
          const itemH = 0.28 + ((t + k) % 2) * 0.12;
          const box = new THREE.Mesh(this.sharedArchBoxGeo, stockMats[(t + k) % stockMats.length]);
          box.scale.set(Math.min(0.42, (w * 0.65) / itemsPerRow), itemH, d * 0.58);
          box.position.set(ix, sy + 0.035 + itemH * 0.5, 0);
          g.add(box);
        }
      }
    }

    parent.add(g);

    this.addLocalBoxCollider(
      loc.buildingX,
      loc.buildingZ,
      loc.facingRotY,
      groundY,
      biome,
      lx,
      lz,
      w + 0.08,
      d + 0.08,
      floorY + h,
      rotY
    );
  }

  private addDetailedTvConsole(
    parent: THREE.Group,
    loc: { buildingX: number; buildingZ: number; facingRotY: number },
    groundY: number,
    biome: 'city' | 'forest' | 'desert',
    lx: number,
    floorY: number,
    lz: number,
    w: number,
    rotY: number,
    woodMat: THREE.Material
  ) {
    const g = new THREE.Group();
    g.position.set(lx, floorY, lz);
    g.rotation.y = rotY;
    const m = this.sharedArchMaterials;

    const consoleBody = new THREE.Mesh(this.sharedArchBoxGeo, woodMat);
    consoleBody.scale.set(w, 0.56, 0.68);
    consoleBody.position.set(0, 0.36, 0);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const foot = new THREE.Mesh(this.sharedArchBoxGeo, m.darkSteel);
        foot.scale.set(0.08, 0.1, 0.08);
        foot.position.set(sx * (w * 0.45), 0.05, sz * 0.28);
        g.add(foot);
      }
    }
    const tvStandNeck = new THREE.Mesh(this.sharedArchBoxGeo, m.darkSteel);
    tvStandNeck.scale.set(0.32, 0.24, 0.14);
    tvStandNeck.position.set(0, 0.76, 0);
    const tvBezel = new THREE.Mesh(this.sharedArchBoxGeo, m.darkSteel);
    tvBezel.scale.set(Math.min(2.3, w * 0.8), 1.24, 0.1);
    tvBezel.position.set(0, 1.48, 0);
    const tvPanel = new THREE.Mesh(this.sharedArchBoxGeo, m.warmGlass);
    tvPanel.scale.set(Math.min(2.14, w * 0.74), 1.1, 0.12);
    tvPanel.position.set(0, 1.48, 0.015);

    g.add(consoleBody, tvStandNeck, tvBezel, tvPanel);
    parent.add(g);

    this.addLocalBoxCollider(
      loc.buildingX,
      loc.buildingZ,
      loc.facingRotY,
      groundY,
      biome,
      lx,
      lz,
      w,
      0.74,
      floorY + 2.1,
      rotY
    );
  }

  private addTabletopProp(
    parent: THREE.Group,
    kind:
      | 'laptop'
      | 'monitor'
      | 'lamp'
      | 'mug'
      | 'medkit'
      | 'toolbox'
      | 'cash_stack'
      | 'plates'
      | 'bottles'
      | 'files'
      | 'register'
      | 'radio'
      | 'plant'
      | 'coffee_machine',
    lx: number,
    topY: number,
    lz: number,
    rotY = 0
  ) {
    const p = new THREE.Group();
    p.position.set(lx, topY, lz);
    p.rotation.y = rotY;
    const m = this.sharedArchMaterials;

    if (kind === 'laptop') {
      const base = new THREE.Mesh(this.sharedArchBoxGeo, m.darkSteel);
      base.scale.set(0.46, 0.03, 0.32);
      base.position.y = 0.015;
      const screen = new THREE.Mesh(this.sharedArchBoxGeo, m.warmGlass);
      screen.scale.set(0.44, 0.3, 0.025);
      screen.position.set(0, 0.16, 0.14);
      screen.rotation.x = -0.2;
      p.add(base, screen);
    } else if (kind === 'monitor') {
      const stand = new THREE.Mesh(this.sharedArchBoxGeo, m.darkSteel);
      stand.scale.set(0.22, 0.14, 0.14);
      stand.position.y = 0.07;
      const panel = new THREE.Mesh(this.sharedArchBoxGeo, new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
      panel.scale.set(0.76, 0.44, 0.04);
      panel.position.set(0, 0.34, 0);
      const bezel = new THREE.Mesh(this.sharedArchBoxGeo, m.darkSteel);
      bezel.scale.set(0.82, 0.5, 0.03);
      bezel.position.set(0, 0.34, 0.015);
      p.add(stand, bezel, panel);
    } else if (kind === 'lamp') {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.06, 10), m.darkSteel);
      base.position.y = 0.03;
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.34, 8), m.applianceSteel);
      stem.position.y = 0.22;
      const shade = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.24, 0.24, 10),
        new THREE.MeshStandardMaterial({ color: 0xfef3c7, emissive: 0xf59e0b, emissiveIntensity: 0.55, roughness: 0.5 })
      );
      shade.position.y = 0.44;
      p.add(base, stem, shade);
    } else if (kind === 'mug') {
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.065, 0.15, 10), m.whiteTrim);
      cup.position.y = 0.075;
      const brew = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.02, 10), m.woodFurniture);
      brew.position.y = 0.14;
      p.add(cup, brew);
    } else if (kind === 'medkit') {
      const box = new THREE.Mesh(this.sharedArchBoxGeo, m.hospitalWhite);
      box.scale.set(0.46, 0.2, 0.34);
      box.position.y = 0.1;
      const crossA = new THREE.Mesh(this.sharedArchBoxGeo, m.fireRed);
      crossA.scale.set(0.18, 0.03, 0.06);
      crossA.position.y = 0.21;
      const crossB = new THREE.Mesh(this.sharedArchBoxGeo, m.fireRed);
      crossB.scale.set(0.06, 0.03, 0.18);
      crossB.position.y = 0.21;
      p.add(box, crossA, crossB);
    } else if (kind === 'toolbox') {
      const chest = new THREE.Mesh(this.sharedArchBoxGeo, m.fireRed);
      chest.scale.set(0.62, 0.28, 0.32);
      chest.position.y = 0.14;
      const handle = new THREE.Mesh(this.sharedArchBoxGeo, m.applianceSteel);
      handle.scale.set(0.24, 0.08, 0.05);
      handle.position.y = 0.31;
      p.add(chest, handle);
    } else if (kind === 'cash_stack') {
      const stack = new THREE.Mesh(
        this.sharedArchBoxGeo,
        new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.7 })
      );
      stack.scale.set(0.36, 0.14, 0.22);
      stack.position.y = 0.07;
      const band = new THREE.Mesh(this.sharedArchBoxGeo, m.whiteTrim);
      band.scale.set(0.09, 0.15, 0.23);
      band.position.y = 0.07;
      p.add(stack, band);
    } else if (kind === 'plates') {
      for (let i = 0; i < 2; i++) {
        const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.18, 0.035, 12), m.whiteTrim);
        plate.position.set((i - 0.5) * 0.54, 0.02, 0);
        p.add(plate);
      }
    } else if (kind === 'bottles') {
      const colors = [0x15803d, 0x991b1b, 0xd97706];
      for (let i = 0; i < 3; i++) {
        const b = new THREE.Mesh(
          new THREE.CylinderGeometry(0.055, 0.075, 0.32, 8),
          new THREE.MeshStandardMaterial({ color: colors[i], roughness: 0.22, metalness: 0.15 })
        );
        b.position.set((i - 1) * 0.18, 0.16, (i % 2) * 0.08);
        p.add(b);
      }
    } else if (kind === 'files') {
      const f1 = new THREE.Mesh(this.sharedArchBoxGeo, new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.8 }));
      f1.scale.set(0.36, 0.06, 0.44);
      f1.position.y = 0.03;
      const f2 = new THREE.Mesh(this.sharedArchBoxGeo, m.whiteTrim);
      f2.scale.set(0.34, 0.05, 0.42);
      f2.position.set(0.04, 0.08, 0.02);
      f2.rotation.y = 0.18;
      p.add(f1, f2);
    } else if (kind === 'register') {
      const base = new THREE.Mesh(this.sharedArchBoxGeo, m.darkSteel);
      base.scale.set(0.56, 0.24, 0.48);
      base.position.y = 0.12;
      const disp = new THREE.Mesh(this.sharedArchBoxGeo, new THREE.MeshBasicMaterial({ color: 0x34d399 }));
      disp.scale.set(0.34, 0.22, 0.06);
      disp.position.set(0, 0.34, 0.12);
      p.add(base, disp);
    } else if (kind === 'radio') {
      const body = new THREE.Mesh(this.sharedArchBoxGeo, m.darkSteel);
      body.scale.set(0.38, 0.24, 0.22);
      body.position.y = 0.12;
      const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.015, 0.34, 6), m.applianceSteel);
      ant.position.set(0.14, 0.38, 0);
      p.add(body, ant);
    } else if (kind === 'plant') {
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.13, 0.28, 10), m.terracottaRoof);
      pot.position.y = 0.14;
      const bush = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.24, 0),
        new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.88 })
      );
      bush.position.y = 0.38;
      p.add(pot, bush);
    } else if (kind === 'coffee_machine') {
      const body = new THREE.Mesh(this.sharedArchBoxGeo, m.applianceSteel);
      body.scale.set(0.54, 0.56, 0.42);
      body.position.y = 0.28;
      const accent = new THREE.Mesh(this.sharedArchBoxGeo, m.darkSteel);
      accent.scale.set(0.56, 0.16, 0.44);
      accent.position.y = 0.08;
      p.add(body, accent);
    }

    parent.add(p);
  }

  private buildHandheldVisualMesh(visual: HandheldVisualKind): THREE.Group {
    const g = new THREE.Group();
    const metal = new THREE.MeshStandardMaterial({ color: 0x27272a, roughness: 0.35, metalness: 0.8 });
    const silver = new THREE.MeshStandardMaterial({ color: 0xd4d4d8, roughness: 0.25, metalness: 0.85 });
    const gripMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.8 });

    if (visual === 'pistol') {
      const grip = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.13, 0.06), gripMat);
      grip.position.set(0, -0.05, -0.02);
      grip.rotation.x = 0.22;
      const slide = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.058, 0.26), metal);
      slide.position.set(0, 0.025, 0.07);
      g.add(grip, slide);
    } else if (visual === 'smg') {
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.095, 0.34), metal);
      body.position.set(0, 0.02, 0.08);
      const grip = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.12, 0.05), gripMat);
      grip.position.set(0, -0.06, -0.02);
      const mag = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.16, 0.045), silver);
      mag.position.set(0, -0.08, 0.1);
      g.add(body, grip, mag);
    } else if (visual === 'shotgun' || visual === 'rifle') {
      const isShotgun = visual === 'shotgun';
      const stock = new THREE.Mesh(
        new THREE.BoxGeometry(0.055, 0.09, 0.24),
        isShotgun ? this.sharedArchMaterials.woodFurniture : gripMat
      );
      stock.position.set(0, 0.01, -0.08);
      const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.085, 0.28), metal);
      receiver.position.set(0, 0.025, 0.09);
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.02, isShotgun ? 0.38 : 0.44, 8), silver);
      barrel.rotation.x = Math.PI * 0.5;
      barrel.position.set(0, 0.038, 0.34);
      g.add(stock, receiver, barrel);
      if (!isShotgun) {
        const mag = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.15, 0.055), metal);
        mag.position.set(0, -0.06, 0.12);
        mag.rotation.x = 0.2;
        g.add(mag);
      }
    } else if (visual === 'crowbar') {
      const barMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.45, metalness: 0.55 });
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.54, 8), barMat);
      shaft.rotation.x = Math.PI * 0.5;
      shaft.position.set(0, 0.01, 0.16);
      const hook = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.09, 0.06), silver);
      hook.position.set(0, 0.04, 0.42);
      g.add(shaft, hook);
    } else if (visual === 'flashlight') {
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.024, 0.22, 10), metal);
      body.rotation.x = Math.PI * 0.5;
      body.position.set(0, 0.01, 0.06);
      const head = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.028, 0.07, 10), silver);
      head.rotation.x = Math.PI * 0.5;
      head.position.set(0, 0.01, 0.19);
      const lens = new THREE.Mesh(
        new THREE.CylinderGeometry(0.036, 0.036, 0.015, 10),
        new THREE.MeshBasicMaterial({ color: 0xfef9c3 })
      );
      lens.rotation.x = Math.PI * 0.5;
      lens.position.set(0, 0.01, 0.228);
      g.add(body, head, lens);
    } else if (visual === 'coffee') {
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.038, 0.14, 10), this.sharedArchMaterials.whiteTrim);
      cup.position.set(0, 0.02, 0.02);
      const sleeve = new THREE.Mesh(
        new THREE.CylinderGeometry(0.049, 0.045, 0.06, 10),
        new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.85 })
      );
      sleeve.position.set(0, 0.015, 0.02);
      const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.02, 10), gripMat);
      lid.position.set(0, 0.095, 0.02);
      g.add(cup, sleeve, lid);
    } else if (visual === 'briefcase') {
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.28, 0.38), gripMat);
      box.position.set(0, -0.14, 0.02);
      const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.03, 0.1), silver);
      clasp.position.set(0, 0.005, 0.02);
      g.add(box, clasp);
    } else if (visual === 'radio') {
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.16, 0.045), metal);
      body.position.set(0, 0.03, 0.02);
      const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.009, 0.14, 6), silver);
      ant.position.set(0.018, 0.16, 0.02);
      g.add(body, ant);
    } else if (visual === 'fuel_can' || visual === 'nitro_can') {
      const isFuel = visual === 'fuel_can';
      const canMat = new THREE.MeshStandardMaterial({
        color: isFuel ? 0xdc2626 : 0x0284c7,
        roughness: 0.42,
        metalness: isFuel ? 0.25 : 0.65
      });
      const can = new THREE.Mesh(
        isFuel ? new THREE.BoxGeometry(0.18, 0.26, 0.22) : new THREE.CylinderGeometry(0.085, 0.085, 0.3, 12),
        canMat
      );
      can.position.set(0, -0.02, 0.04);
      const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.022, 0.12, 8), silver);
      nozzle.position.set(0, 0.14, 0.09);
      nozzle.rotation.x = 0.45;
      g.add(can, nozzle);
    } else if (visual === 'medkit') {
      const kit = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.18, 0.1), this.sharedArchMaterials.hospitalWhite);
      kit.position.set(0, -0.02, 0.03);
      const cross = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.04, 0.11), this.sharedArchMaterials.fireRed);
      cross.position.set(0, -0.02, 0.03);
      g.add(kit, cross);
    } else if (visual === 'power_bank') {
      const pb = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.16, 0.035), new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.35 }));
      pb.position.set(0, 0.01, 0.02);
      g.add(pb);
    } else if (visual === 'physical_map') {
      const mapMat = new THREE.MeshStandardMaterial({ color: 0xe7dcc3, roughness: 0.85 });
      const sheet = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.2, 0.018), mapMat);
      sheet.position.set(0, 0.02, 0.08);
      sheet.rotation.x = -0.35;
      g.add(sheet);
    } else if (visual === 'bag') {
      const bagMat = new THREE.MeshStandardMaterial({ color: 0x365314, roughness: 0.82 });
      const pack = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.28, 0.14), bagMat);
      pack.position.set(0, -0.04, 0.02);
      const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.04), gripMat);
      pocket.position.set(0, -0.06, 0.1);
      g.add(pack, pocket);
    } else if (visual === 'infinity_blaster') {
      return buildInfinityBlasterMesh();
    } else if (visual === 'turbo_sneakers') {
      return buildTurboSneakersMesh(false).group;
    } else {
      // ammo_box / silencer / scope
      const c = visual === 'ammo_box' ? 0x4d7c0f : visual === 'silencer' ? 0x18181b : 0x0ea5e9;
      const box = new THREE.Mesh(
        visual === 'ammo_box' ? new THREE.BoxGeometry(0.22, 0.16, 0.16) : new THREE.CylinderGeometry(0.038, 0.038, 0.22, 10),
        new THREE.MeshStandardMaterial({ color: c, roughness: 0.4, metalness: 0.55 })
      );
      if (visual !== 'ammo_box') box.rotation.x = Math.PI * 0.5;
      box.position.set(0, 0.01, 0.05);
      g.add(box);
    }
    return g;
  }

  private spawnLocalPickup(
    loc: AccessibleLocationDef,
    lx: number,
    localTopY: number,
    lz: number,
    groundY: number,
    itemId: string
  ) {
    const def = INVENTORY_ITEMS[itemId];
    if (!def) return;
    const wp = this.localPointToWorld(loc.buildingX, loc.buildingZ, loc.facingRotY, lx, lz);
    const wy = groundY + localTopY;
    this.spawnWorldPickup(itemId, wp.x, wy, wp.z);
  }

  private spawnWorldPickup(
    itemId: string,
    x: number,
    y: number,
    z: number,
    options?: { hideGlow?: boolean }
  ): string {
    const def = INVENTORY_ITEMS[itemId];
    if (!def) return '';
    const hideGlow = Boolean(options?.hideGlow);

    const holder = new THREE.Group();
    holder.position.set(x, y + (hideGlow ? 0 : 0.35), z);

    const visualMesh = this.buildHandheldVisualMesh(def.handheldVisual);
    visualMesh.scale.setScalar(1.45);
    holder.add(visualMesh);

    const ringMat = new THREE.MeshBasicMaterial({
      color: def.isBagExpansion ? 0x10b981 : 0xf59e0b,
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide
    });
    const ringMesh = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.65, 18), ringMat);
    ringMesh.rotation.x = -Math.PI / 2;
    ringMesh.position.set(x, y + 0.05, z);
    if (hideGlow) {
      ringMesh.visible = false;
    }

    this.scene.add(holder, ringMesh);
    const id = `pk_${this.worldPickups.length}_${itemId}`;
    this.worldPickups.push({
      id,
      itemId,
      slotIndex: def.preferredSlot,
      x,
      y,
      z,
      baseY: y + (hideGlow ? 0 : 0.35),
      mesh: holder,
      ringMesh,
      collected: false,
      respawnAt: 0,
      hideGlow
    });
    return id;
  }

  private addWalkInShellAndRoof(
    loc: AccessibleLocationDef,
    group: THREE.Group,
    groundY: number,
    biome: 'city' | 'forest' | 'desert',
    wallH: number,
    wallThick: number,
    doorHalfW: number,
    wallMat: THREE.Material,
    trimMat: THREE.Material,
    windowMat: THREE.Material
  ): { interiorGroup: THREE.Group; roofGroup: THREE.Group } {
    const W = loc.buildingW;
    const D = loc.buildingD;
    const halfW = W * 0.5;
    const halfD = D * 0.5;
    const frontZ = -halfD;
    const doorH = Math.min(wallH - 0.9, Math.max(3.6, doorHalfW * 2.05));

    const addWallSeg = (lx: number, lz: number, pw: number, pd: number, ph: number, yOffset = 0, addCol = true) => {
      const m = new THREE.Mesh(this.sharedArchBoxGeo, wallMat);
      m.scale.set(pw, ph, pd);
      m.position.set(lx, yOffset + ph * 0.5, lz);
      group.add(m);
      if (addCol) {
        this.addBoxCollider(
          this.localBoxToWorldRect(
            loc.buildingX,
            loc.buildingZ,
            loc.facingRotY,
            lx - pw * 0.5,
            lx + pw * 0.5,
            lz - pd * 0.5,
            lz + pd * 0.5,
            biome,
            groundY + yOffset + ph
          )
        );
      }
      return m;
    };

    // Back, Left & Right Perimeter Walls
    addWallSeg(0, halfD - wallThick * 0.5, W, wallThick, wallH);
    addWallSeg(-halfW + wallThick * 0.5, 0, wallThick, D - wallThick * 2, wallH);
    addWallSeg(halfW - wallThick * 0.5, 0, wallThick, D - wallThick * 2, wallH);

    // Front Facade with Open Doorway Gap centered at X = 0
    const frontSegW = Math.max(1.8, halfW - doorHalfW);
    const frontCenterZ = frontZ + wallThick * 0.5;
    addWallSeg(-halfW + frontSegW * 0.5, frontCenterZ, frontSegW, wallThick, wallH);
    addWallSeg(halfW - frontSegW * 0.5, frontCenterZ, frontSegW, wallThick, wallH);
    if (wallH - doorH > 0.35) {
      addWallSeg(0, frontCenterZ, doorHalfW * 2, wallThick, wallH - doorH, doorH, false);
    }

    // Door Frame Jambs & Lintel (with solid jamb colliders so player can't clip doorposts)
    const postL = new THREE.Mesh(this.sharedArchBoxGeo, trimMat);
    postL.scale.set(0.32, doorH, wallThick + 0.25);
    postL.position.set(-doorHalfW + 0.16, doorH * 0.5, frontCenterZ);
    const postR = postL.clone();
    postR.position.x = doorHalfW - 0.16;
    const lintel = new THREE.Mesh(this.sharedArchBoxGeo, trimMat);
    lintel.scale.set(doorHalfW * 2 + 0.6, 0.42, wallThick + 0.35);
    lintel.position.set(0, doorH + 0.15, frontCenterZ);
    group.add(postL, postR, lintel);

    this.addLocalBoxCollider(
      loc.buildingX,
      loc.buildingZ,
      loc.facingRotY,
      groundY,
      biome,
      -doorHalfW + 0.16,
      frontCenterZ,
      0.34,
      wallThick + 0.25,
      doorH
    );
    this.addLocalBoxCollider(
      loc.buildingX,
      loc.buildingZ,
      loc.facingRotY,
      groundY,
      biome,
      doorHalfW - 0.16,
      frontCenterZ,
      0.34,
      wallThick + 0.25,
      doorH
    );

    // Real Hinged Swinging Entrance Door (closed collider blocks until swung open!)
    this.addSwingingDoor(
      group,
      0,
      0.26,
      frontCenterZ,
      Math.max(1.6, doorHalfW * 2 - 0.42),
      doorH - 0.32,
      trimMat,
      this.sharedArchMaterials.clearWindow,
      loc.facingRotY,
      loc.buildingX,
      loc.buildingZ,
      doorHalfW >= 1.5,
      4.6,
      {
        groundY,
        biome,
        localX: 0,
        localZ: frontCenterZ,
        localRotY: 0
      }
    );

    // Exterior Framed Windows on Front Wings & Side Walls
    const winW = Math.min(3.4, frontSegW * 0.55);
    const winH = Math.min(2.6, wallH * 0.42);
    const winY = Math.max(1.8, wallH * 0.48);
    if (winW >= 1.2) {
      for (const side of [-1, 1]) {
        const wx = side * (halfW - frontSegW * 0.5);
        const frame = new THREE.Mesh(this.sharedArchBoxGeo, trimMat);
        frame.scale.set(winW + 0.36, winH + 0.36, 0.24);
        frame.position.set(wx, winY, frontZ - 0.08);
        const pane = new THREE.Mesh(this.sharedArchBoxGeo, windowMat);
        pane.scale.set(winW, winH, 0.16);
        pane.position.set(wx, winY, frontZ - 0.14);
        const sill = new THREE.Mesh(this.sharedArchBoxGeo, trimMat);
        sill.scale.set(winW + 0.55, 0.2, 0.45);
        sill.position.set(wx, winY - winH * 0.5 - 0.12, frontZ - 0.18);
        group.add(frame, pane, sill);
      }
    }
    for (const side of [-1, 1]) {
      const sx = side * (halfW + 0.08);
      for (const wz of [-D * 0.22, D * 0.22]) {
        const frame = new THREE.Mesh(this.sharedArchBoxGeo, trimMat);
        frame.scale.set(0.24, winH + 0.3, Math.min(3.8, D * 0.26));
        frame.position.set(sx, winY, wz);
        const pane = new THREE.Mesh(this.sharedArchBoxGeo, windowMat);
        pane.scale.set(0.16, winH, Math.min(3.4, D * 0.23));
        pane.position.set(sx + side * 0.05, winY, wz);
        group.add(frame, pane);
      }
    }

    // Walkable top roof collider (only active above wallH so interior floor stays completely open!)
    const roofCol = this.localBoxToWorldRect(
      loc.buildingX,
      loc.buildingZ,
      loc.facingRotY,
      -halfW,
      halfW,
      -halfD,
      halfD,
      biome,
      groundY + wallH + 0.5
    );
    roofCol.minY = groundY + wallH - 0.6;
    roofCol.walkableTop = true;
    this.addBoxCollider(roofCol);

    const interiorGroup = new THREE.Group();
    interiorGroup.visible = false;
    const roofGroup = new THREE.Group();
    // Finished Permanent Interior Ceiling Slab & Ceiling Light Fixture (roof never vanishes when inside!)
    const ceilingSlab = new THREE.Mesh(this.sharedArchBoxGeo, this.sharedArchMaterials.ceilingWhite);
    ceilingSlab.scale.set(W - wallThick * 1.4, 0.22, D - wallThick * 1.4);
    ceilingSlab.position.set(0, wallH - 0.11, 0);
    const ceilingPanelTrim = new THREE.Mesh(this.sharedArchBoxGeo, this.sharedArchMaterials.darkSteel);
    ceilingPanelTrim.scale.set(Math.min(4.5, W * 0.28), 0.08, Math.min(4.5, D * 0.24));
    ceilingPanelTrim.position.set(0, wallH - 0.22, 0);
    const ceilingPanel = new THREE.Mesh(this.sharedArchBoxGeo, this.sharedArchMaterials.ceilingLight);
    ceilingPanel.scale.set(Math.min(4.1, W * 0.25), 0.1, Math.min(4.1, D * 0.21));
    ceilingPanel.position.set(0, wallH - 0.25, 0);
    roofGroup.add(ceilingSlab, ceilingPanelTrim, ceilingPanel);

    const artMat =
      loc.type === 'police_station' || loc.type === 'hospital' || loc.type === 'skyscraper'
        ? this.sharedArchMaterials.artCool
        : this.sharedArchMaterials.artWarm;
    this.addInteriorRoomTrim(interiorGroup, W, D, wallH, wallThick, doorHalfW, trimMat, artMat);

    group.add(interiorGroup, roofGroup);

    return { interiorGroup, roofGroup };
  }

  private buildAccessibleHouse(
    loc: AccessibleLocationDef,
    group: THREE.Group,
    groundY: number,
    biome: 'city' | 'forest' | 'desert',
    accentColor: THREE.Color,
    darkTrimMat: THREE.MeshStandardMaterial
  ): number {
    const style = loc.houseStyle ?? (biome === 'desert' ? 'adobe' : biome === 'forest' ? 'forest' : 'modern');
    const W = loc.buildingW;
    const D = loc.buildingD;
    const halfW = W * 0.5;
    const halfD = D * 0.5;
    const frontZ = -halfD;
    const floors = loc.floors ?? 1;
    const wallH = style === 'adobe' ? 5.2 : floors > 1 ? 7.6 : 5.3;
    const m = this.sharedArchMaterials;

    const paletteIdx = Math.abs(Math.round(loc.buildingX + loc.buildingZ)) % 4;
    const sidingChoices = [m.clapboardCream, m.clapboardSlate, m.clapboardSage, m.clapboardSand];
    const wallMat =
      style === 'adobe' ? m.adobe : style === 'forest' ? m.timber : sidingChoices[paletteIdx];
    const roofMat = style === 'adobe' ? m.terracottaRoof : m.shingleRoof;
    const trimMat = style === 'forest' ? m.fenceWood : style === 'adobe' ? m.woodFurniture : m.whiteTrim;
    const floorMat = style === 'adobe' ? m.tileFloor : m.woodFloor;

    // 1. Yard Lawn & Stone Foundation Plinth
    const lawn = new THREE.Mesh(
      this.sharedArchBoxGeo,
      style === 'adobe' ? new THREE.MeshStandardMaterial({ color: 0x9c876c, roughness: 0.96 }) : m.lawnMat
    );
    lawn.scale.set(W + 6.5, 0.14, D + 7.5);
    lawn.position.set(0, 0.07, -1.2);
    group.add(lawn);

    const plinth = new THREE.Mesh(this.sharedArchBoxGeo, m.stonePlinth);
    plinth.scale.set(W + 0.5, 0.52, D + 0.5);
    plinth.position.set(0, 0.26, 0);
    group.add(plinth);

    // Front Paved Walkway + Side Driveway Apron
    const walkway = new THREE.Mesh(this.sharedArchBoxGeo, m.limestone);
    walkway.scale.set(3.2, 0.16, 6.2);
    walkway.position.set(0, 0.12, frontZ - 3.1);
    const driveway = new THREE.Mesh(this.sharedArchBoxGeo, m.asphaltDrive);
    driveway.scale.set(5.4, 0.15, 7.6);
    driveway.position.set(halfW + 3.0, 0.11, frontZ - 0.5);
    group.add(walkway, driveway);

    // 2. Covered Front Porch + Steps + Columns
    const porchD = 3.2;
    const porchW = Math.min(W * 0.62, 10.5);
    const porchDeck = new THREE.Mesh(this.sharedArchBoxGeo, style === 'adobe' ? m.adobe : m.stonePlinth);
    porchDeck.scale.set(porchW, 0.42, porchD);
    porchDeck.position.set(0, 0.21, frontZ - porchD * 0.5);
    const porchStep = new THREE.Mesh(this.sharedArchBoxGeo, m.stonePlinth);
    porchStep.scale.set(3.8, 0.22, 1.0);
    porchStep.position.set(0, 0.11, frontZ - porchD - 0.45);
    const porchRoof = new THREE.Mesh(this.sharedArchBoxGeo, roofMat);
    porchRoof.scale.set(porchW + 0.6, 0.35, porchD + 0.8);
    porchRoof.position.set(0, 3.85, frontZ - porchD * 0.5 - 0.1);
    group.add(porchDeck, porchStep, porchRoof);

    for (const cx of [-porchW * 0.44, -2.1, 2.1, porchW * 0.44]) {
      const post = new THREE.Mesh(this.sharedArchBoxGeo, trimMat);
      post.scale.set(0.28, 3.55, 0.28);
      post.position.set(cx, 2.0, frontZ - porchD + 0.28);
      group.add(post);
    }

    // Perimeter Low Garden Fence around sides & front yard (open at walkway & driveway)
    const fenceH = 1.05;
    const fSideL = new THREE.Mesh(this.sharedArchBoxGeo, trimMat);
    fSideL.scale.set(0.22, fenceH, D + 5.2);
    fSideL.position.set(-halfW - 2.8, fenceH * 0.5, -0.6);
    const fFrontL = new THREE.Mesh(this.sharedArchBoxGeo, trimMat);
    fFrontL.scale.set(halfW + 0.8, fenceH, 0.22);
    fFrontL.position.set(-halfW * 0.5 - 1.8, fenceH * 0.5, frontZ - 3.6);
    group.add(fSideL, fFrontL);

    // 3. Walk-in Shell (hinged front door + permanent roof & interior ceiling!)
    const { interiorGroup, roofGroup } = this.addWalkInShellAndRoof(
      loc,
      group,
      groundY,
      biome,
      wallH,
      0.85,
      1.85,
      wallMat,
      trimMat,
      m.clearWindow
    );

    if (style === 'adobe') {
      const parapet = new THREE.Mesh(this.sharedArchBoxGeo, m.adobe);
      parapet.scale.set(W + 0.4, 0.95, D + 0.4);
      parapet.position.set(0, wallH + 0.48, 0);
      const flatCap = new THREE.Mesh(this.sharedArchBoxGeo, m.terracottaRoof);
      flatCap.scale.set(W - 0.5, 0.3, D - 0.5);
      flatCap.position.set(0, wallH + 0.72, 0);
      roofGroup.add(parapet, flatCap);
      for (let vx = -halfW + 2.2; vx <= halfW - 2.2; vx += 2.6) {
        const viga = new THREE.Mesh(this.sharedArchBoxGeo, m.fenceWood);
        viga.scale.set(0.26, 0.26, D + 1.2);
        viga.position.set(vx, wallH - 0.35, 0);
        roofGroup.add(viga);
      }
    } else {
      const eave = new THREE.Mesh(this.sharedArchBoxGeo, trimMat);
      eave.scale.set(W + 1.4, 0.36, D + 1.4);
      eave.position.set(0, wallH + 0.18, 0);
      const pitchH = style === 'forest' ? 4.4 : 3.2;
      const roofGeo = new THREE.ConeGeometry(1, 1, 4);
      const pitched = new THREE.Mesh(roofGeo, roofMat);
      pitched.rotation.y = Math.PI / 4;
      pitched.scale.set((W + 1.8) * 0.72, pitchH, (D + 1.8) * 0.72);
      pitched.position.set(0, wallH + 0.35 + pitchH * 0.5, 0);
      const chimney = new THREE.Mesh(this.sharedArchBoxGeo, style === 'forest' ? m.stonePlinth : m.redBrick);
      chimney.scale.set(1.5, pitchH + 1.8, 1.5);
      chimney.position.set(W * 0.28, wallH + (pitchH + 1.8) * 0.5, D * 0.16);
      roofGroup.add(eave, pitched, chimney);
    }

    const post = new THREE.Mesh(this.sharedArchBoxGeo, darkTrimMat);
    post.scale.set(0.24, 2.2, 0.24);
    post.position.set(-4.0, 1.1, frontZ - porchD - 0.2);
    const plaque = new THREE.Mesh(this.sharedArchBoxGeo, darkTrimMat);
    plaque.scale.set(3.2, 0.9, 0.18);
    plaque.position.set(-4.0, 2.05, frontZ - porchD - 0.2);
    group.add(post, plaque);

    // 4. Furnished Residential Interior + Solid Colliders + Room Partition Door + Tabletop Props
    const floorY = 0.38;
    const intFloor = new THREE.Mesh(this.sharedArchBoxGeo, floorMat);
    intFloor.scale.set(W - 1.5, 0.2, D - 1.5);
    intFloor.position.set(0, 0.28, 0);
    interiorGroup.add(intFloor);

    this.registerRotatedElevatedSlab(loc.buildingX, loc.buildingZ, loc.facingRotY, -porchW * 0.5, porchW * 0.5, frontZ - porchD, frontZ, groundY + 0.42);
    this.registerRotatedElevatedSlab(loc.buildingX, loc.buildingZ, loc.facingRotY, -(W - 1.5) * 0.5, (W - 1.5) * 0.5, -(D - 1.5) * 0.5, (D - 1.5) * 0.5, groundY + floorY);

    // Bedroom partition with solid wing walls & functional hinged wooden interior door
    this.addInteriorDividerDoor(
      interiorGroup,
      -W * 0.04,
      halfD - D * 0.24,
      D * 0.44,
      wallH - 0.45,
      true,
      m.clapboardCream,
      m.woodFurniture,
      loc.facingRotY,
      loc.buildingX,
      loc.buildingZ,
      groundY,
      biome
    );

    // Living Room (Front-Left): Bordered Area Rug, Multi-Cushion Sofa, Detailed Coffee Table, TV Console & Bookshelf
    const liveX = -halfW * 0.48;
    const rugBorder = new THREE.Mesh(this.sharedArchBoxGeo, m.carpetBorder);
    rugBorder.scale.set(4.5, 0.04, 3.4);
    rugBorder.position.set(liveX, floorY + 0.02, -halfD * 0.24);
    const rug = new THREE.Mesh(this.sharedArchBoxGeo, m.rugMat);
    rug.scale.set(4.1, 0.05, 3.0);
    rug.position.set(liveX, floorY + 0.035, -halfD * 0.24);
    interiorGroup.add(rugBorder, rug);

    const sofaW = Math.min(3.5, halfW * 0.64);
    this.addDetailedSofa(
      interiorGroup,
      loc,
      groundY,
      biome,
      liveX,
      floorY,
      -halfD * 0.04,
      sofaW,
      1.26,
      0,
      m.fabricSofa,
      m.darkWalnut,
      m.duvetSlate
    );
    this.addDetailedTable(
      interiorGroup,
      loc,
      groundY,
      biome,
      liveX,
      floorY,
      -halfD * 0.34,
      2.0,
      0.52,
      1.0,
      0,
      m.woodFurniture,
      m.darkWalnut,
      'none'
    );
    this.addDetailedTvConsole(
      interiorGroup,
      loc,
      groundY,
      biome,
      liveX,
      floorY,
      frontZ + 1.38,
      Math.min(2.6, halfW * 0.52),
      0,
      m.darkWalnut
    );
    this.addDetailedShelf(
      interiorGroup,
      loc,
      groundY,
      biome,
      -halfW + 1.24,
      floorY,
      -halfD * 0.36,
      1.5,
      2.05,
      0.55,
      Math.PI * 0.5,
      m.darkWalnut,
      'books'
    );

    const coffeeTopY = floorY + 0.52;
    this.addTabletopProp(interiorGroup, 'laptop', liveX - 0.42, coffeeTopY, -halfD * 0.34);
    this.addTabletopProp(interiorGroup, 'mug', liveX + 0.52, coffeeTopY, -halfD * 0.34 + 0.14);
    this.addTabletopProp(interiorGroup, 'plant', liveX + 0.96, floorY + 0.64, frontZ + 1.38);

    // Kitchen & Dining Area (Back-Right): Detailed Sink/Cooktop Counter + Upper Wall Cabinets, Fridge, Dining Table + Chairs
    const kitchW = Math.min(5.2, W * 0.34);
    const kitchX = halfW * 0.36;
    const kitchZ = halfD - 1.52;
    this.addDetailedCounter(
      interiorGroup,
      loc,
      groundY,
      biome,
      kitchX,
      floorY,
      kitchZ,
      kitchW,
      1.02,
      1.12,
      0,
      m.hospitalWhite,
      m.limestone,
      'kitchen'
    );
    // Upper kitchen cabinets mounted cleanly on back wall above counter
    const upperCab = new THREE.Mesh(this.sharedArchBoxGeo, m.hospitalWhite);
    upperCab.scale.set(kitchW, 0.95, 0.58);
    upperCab.position.set(kitchX, 2.85, halfD - 1.22);
    const rangeHood = new THREE.Mesh(this.sharedArchBoxGeo, m.applianceSteel);
    rangeHood.scale.set(1.2, 0.65, 0.68);
    rangeHood.position.set(kitchX + kitchW * 0.22, 2.65, halfD - 1.26);
    interiorGroup.add(upperCab, rangeHood);

    this.addDetailedFridge(interiorGroup, loc, groundY, biome, halfW - 1.62, floorY, kitchZ, 0);

    const dineX = halfW * 0.44;
    const dineZ = 0.05;
    this.addDetailedTable(
      interiorGroup,
      loc,
      groundY,
      biome,
      dineX,
      floorY,
      dineZ,
      2.45,
      0.86,
      1.55,
      0,
      m.woodFurniture,
      m.darkWalnut,
      W >= 20 ? 'four' : 'sides_z',
      trimMat
    );

    const kitchTopY = floorY + 1.02;
    const dineTopY = floorY + 0.86;
    this.addTabletopProp(interiorGroup, 'coffee_machine', kitchX - kitchW * 0.25, kitchTopY, kitchZ);
    this.addTabletopProp(interiorGroup, 'plates', dineX, dineTopY, dineZ);
    this.addTabletopProp(interiorGroup, 'bottles', kitchX + kitchW * 0.25, kitchTopY, kitchZ);

    // Bedroom Area (Back-Left): Detailed Bed + Pillows/Duvet, Nightstand Cabinet + Lamp, Full Wardrobe (Armário)
    const bedX = -halfW * 0.44;
    const bedZ = halfD - 2.68;
    this.addDetailedBed(
      interiorGroup,
      loc,
      groundY,
      biome,
      bedX,
      floorY,
      bedZ,
      2.35,
      2.95,
      0,
      m.darkWalnut,
      m.bedSheet,
      paletteIdx % 2 === 0 ? m.duvetSlate : m.duvetOlive
    );
    const nightX = bedX + 1.72;
    const nightZ = halfD - 1.62;
    this.addDetailedWardrobe(
      interiorGroup,
      loc,
      groundY,
      biome,
      nightX,
      floorY,
      nightZ,
      0.84,
      0.74,
      0.74,
      0,
      m.woodFurniture,
      m.brassGold
    );
    this.addTabletopProp(interiorGroup, 'lamp', nightX, floorY + 0.74, nightZ);

    // Bedroom tall wardrobe (guarda-roupa) flush against left bedroom wall
    this.addDetailedWardrobe(
      interiorGroup,
      loc,
      groundY,
      biome,
      -halfW + 1.3,
      floorY,
      halfD - 2.4,
      1.75,
      2.42,
      0.78,
      -Math.PI * 0.5,
      m.darkWalnut,
      m.brassGold
    );

    // World Collectible Item on Dining Table
    const housePool = ['medkit_pack', 'power_bank', 'hot_coffee', 'pistol_9mm', 'ammo_box', 'tactical_flashlight', 'gas_tank', 'tactical_bag'];
    const houseItem = housePool[Math.abs(Math.round(loc.buildingX * 3 + loc.buildingZ)) % housePool.length];
    this.spawnLocalPickup(loc, dineX, dineTopY + 0.04, dineZ + 0.1, groundY, houseItem);

    this.walkableInteriors.push({
      loc,
      buildingX: loc.buildingX,
      buildingZ: loc.buildingZ,
      facingRotY: loc.facingRotY,
      halfW,
      halfD,
      groundY,
      wallH,
      interiorGroup,
      roofGroup,
      lightColor: accentColor.getHex()
    });

    return groundY + wallH + 3.2;
  }

  private buildAccessibleSkyscraper(
    loc: AccessibleLocationDef,
    group: THREE.Group,
    groundY: number,
    biome: 'city' | 'forest' | 'desert',
    accentColor: THREE.Color,
    darkTrimMat: THREE.MeshStandardMaterial,
    neonMat: THREE.MeshBasicMaterial,
    signFaceMat: THREE.MeshBasicMaterial
  ): number {
    const W = loc.buildingW;
    const D = loc.buildingD;
    const halfW = W * 0.5;
    const halfD = D * 0.5;
    const frontZ = -halfD;
    const lobbyH = 8.4;
    const wallThick = 1.25;
    const m = this.sharedArchMaterials;

    const floors = loc.floors ?? 22;
    let totalH = Math.min(98, Math.max(46, floors * 3.1));
    const minRailY = this.getMinRailYNearBox(
      loc.buildingX - halfW,
      loc.buildingX + halfW,
      loc.buildingZ - halfD,
      loc.buildingZ + halfD,
      10
    );
    if (minRailY < Infinity) {
      totalH = Math.min(totalH, Math.max(18, minRailY - groundY - 7.5));
    }

    const { interiorGroup, roofGroup } = this.addWalkInShellAndRoof(
      loc,
      group,
      groundY,
      biome,
      lobbyH,
      wallThick,
      3.4,
      m.limestone,
      darkTrimMat,
      m.curtainGlass
    );

    const canopy = new THREE.Mesh(this.sharedArchBoxGeo, darkTrimMat);
    canopy.scale.set(16, 0.75, 6.2);
    canopy.position.set(0, 5.2, frontZ - 3.0);
    group.add(canopy);
    for (const cx of [-6.8, 6.8]) {
      const col = new THREE.Mesh(this.sharedArchBoxGeo, darkTrimMat);
      col.scale.set(0.65, 5.0, 0.65);
      col.position.set(cx, 2.5, frontZ - 5.5);
      group.add(col);
    }

    // Lobby Interior: Marble Floor, Architectural Trim, Detailed Reception + Monitors, Elevator Core w/ Hitbox, Lounge Sofas & Bookshelves
    const floorY = 0.37;
    const intFloor = new THREE.Mesh(this.sharedArchBoxGeo, m.tileFloor);
    intFloor.scale.set(W - 2.5, 0.25, D - 2.5);
    intFloor.position.set(0, 0.25, 0);
    interiorGroup.add(intFloor);
    this.registerRotatedElevatedSlab(loc.buildingX, loc.buildingZ, loc.facingRotY, -(W - 2.5) * 0.5, (W - 2.5) * 0.5, -(D - 2.5) * 0.5, (D - 2.5) * 0.5, groundY + floorY);

    this.addInteriorRoomTrim(interiorGroup, W, D, lobbyH, wallThick, 3.4, darkTrimMat, m.artCool);

    const deskW = Math.min(9.8, W * 0.38);
    this.addDetailedCounter(
      interiorGroup,
      loc,
      groundY,
      biome,
      0,
      floorY,
      2.0,
      deskW,
      1.4,
      2.0,
      0,
      darkTrimMat,
      m.limestone,
      'reception'
    );
    this.addTabletopProp(interiorGroup, 'monitor', -2.4, floorY + 1.4, 2.0);
    this.addTabletopProp(interiorGroup, 'monitor', 2.4, floorY + 1.4, 2.0);
    this.addTabletopProp(interiorGroup, 'files', 0, floorY + 1.4, 2.0);
    this.addTabletopProp(interiorGroup, 'mug', -3.9, floorY + 1.4, 2.0);

    // Solid Elevator Core with recessed stainless doors & call panels
    const elevW = Math.max(5.4, W * 0.32);
    const elevD = Math.max(3.6, D * 0.24);
    const elevZ = halfD - D * 0.2;
    const elevCore = new THREE.Mesh(this.sharedArchBoxGeo, m.darkSteel);
    elevCore.scale.set(elevW, lobbyH - 0.5, elevD);
    elevCore.position.set(0, lobbyH * 0.5, elevZ);
    interiorGroup.add(elevCore);
    for (const ex of [-elevW * 0.24, elevW * 0.24]) {
      const elevDoor = new THREE.Mesh(this.sharedArchBoxGeo, m.applianceSteel);
      elevDoor.scale.set(Math.min(2.1, elevW * 0.32), 3.4, 0.14);
      elevDoor.position.set(ex, floorY + 1.7, elevZ - elevD * 0.5 - 0.04);
      const seam = new THREE.Mesh(this.sharedArchBoxGeo, m.darkSteel);
      seam.scale.set(0.06, 3.4, 0.18);
      seam.position.set(ex, floorY + 1.7, elevZ - elevD * 0.5 - 0.05);
      interiorGroup.add(elevDoor, seam);
    }
    this.addLocalBoxCollider(
      loc.buildingX,
      loc.buildingZ,
      loc.facingRotY,
      groundY,
      biome,
      0,
      elevZ,
      elevW,
      elevD,
      lobbyH - 0.4
    );

    for (const sx of [-halfW * 0.54, halfW * 0.54]) {
      this.addDetailedSofa(
        interiorGroup,
        loc,
        groundY,
        biome,
        sx,
        floorY,
        -1.5,
        Math.min(4.2, W * 0.2),
        1.35,
        0,
        m.leatherSofa,
        m.darkWalnut,
        m.duvetSlate
      );
      this.addDetailedTable(
        interiorGroup,
        loc,
        groundY,
        biome,
        sx,
        floorY,
        -3.5,
        2.5,
        0.58,
        1.2,
        0,
        m.woodFurniture,
        darkTrimMat
      );
      this.addTabletopProp(interiorGroup, 'plant', sx + 0.6, floorY + 0.58, -3.5);
      this.addTabletopProp(interiorGroup, 'laptop', sx - 0.5, floorY + 0.58, -3.5);
    }

    // Executive bookshelves & archive cabinets along side walls
    this.addDetailedShelf(
      interiorGroup,
      loc,
      groundY,
      biome,
      -halfW + wallThick + 0.62,
      floorY,
      0.8,
      3.4,
      2.4,
      0.72,
      -Math.PI * 0.5,
      m.darkWalnut,
      'books'
    );
    this.addDetailedWardrobe(
      interiorGroup,
      loc,
      groundY,
      biome,
      halfW - wallThick - 0.65,
      floorY,
      0.8,
      2.6,
      2.5,
      0.82,
      Math.PI * 0.5,
      m.darkWalnut,
      m.brassGold
    );

    this.addInteriorDividerDoor(
      interiorGroup,
      -halfW * 0.56,
      halfD * 0.28,
      Math.max(4.4, halfW * 0.52),
      lobbyH - 0.6,
      false,
      m.limestone,
      darkTrimMat,
      loc.facingRotY,
      loc.buildingX,
      loc.buildingZ,
      groundY,
      biome
    );

    const skyItems = ['exec_briefcase', 'power_bank', 'holo_scope'];
    this.spawnLocalPickup(
      loc,
      halfW * 0.54,
      floorY + 0.6,
      -3.5,
      groundY,
      skyItems[Math.abs(Math.round(loc.buildingX)) % skyItems.length]
    );

    // Upper Tower Shaft & Crown (permanently visible inside roofGroup)
    const tier1H = Math.max(12, (totalH - lobbyH) * 0.65);
    const tier2H = Math.max(8, (totalH - lobbyH) * 0.35);
    const lobbySlab = new THREE.Mesh(this.sharedArchBoxGeo, darkTrimMat);
    lobbySlab.scale.set(W + 0.6, 0.9, D + 0.6);
    lobbySlab.position.set(0, lobbyH + 0.45, 0);

    const shaft1 = new THREE.Mesh(this.sharedArchBoxGeo, m.curtainGlass);
    shaft1.scale.set(W * 0.86, tier1H, D * 0.84);
    shaft1.position.set(0, lobbyH + 0.9 + tier1H * 0.5, 0);

    const mechBand = new THREE.Mesh(this.sharedArchBoxGeo, darkTrimMat);
    mechBand.scale.set(W * 0.88, 1.6, D * 0.86);
    mechBand.position.set(0, lobbyH + 0.9 + tier1H + 0.8, 0);

    const shaft2 = new THREE.Mesh(this.sharedArchBoxGeo, m.curtainGlass);
    shaft2.scale.set(W * 0.66, tier2H, D * 0.64);
    shaft2.position.set(0, lobbyH + 2.5 + tier1H + tier2H * 0.5, 0);

    const topY = lobbyH + 2.5 + tier1H + tier2H;
    const crownRim = new THREE.Mesh(this.sharedArchBoxGeo, darkTrimMat);
    crownRim.scale.set(W * 0.69, 1.4, D * 0.67);
    crownRim.position.set(0, topY + 0.7, 0);
    const penthouse = new THREE.Mesh(this.sharedArchBoxGeo, m.darkSteel);
    penthouse.scale.set(W * 0.3, 3.8, D * 0.28);
    penthouse.position.set(-2.5, topY + 2.8, 0);
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.85, 13, 8), darkTrimMat);
    spire.position.set(0, topY + 8.5, 0);
    const beacon = new THREE.Mesh(this.sharedArchBoxGeo, neonMat);
    beacon.scale.set(0.65, 0.65, 0.65);
    beacon.position.set(0, topY + 15.2, 0);
    roofGroup.add(lobbySlab, shaft1, mechBand, shaft2, crownRim, penthouse, spire, beacon);

    for (const sx of [-W * 0.43, W * 0.43]) {
      for (const sz of [-D * 0.42, D * 0.42]) {
        const fin = new THREE.Mesh(this.sharedArchBoxGeo, darkTrimMat);
        fin.scale.set(1.1, tier1H, 1.1);
        fin.position.set(sx, lobbyH + 0.9 + tier1H * 0.5, sz);
        roofGroup.add(fin);
      }
    }

    const signBoard = new THREE.Mesh(new THREE.BoxGeometry(24, 5.4, 0.75), [
      darkTrimMat,
      darkTrimMat,
      darkTrimMat,
      darkTrimMat,
      signFaceMat,
      signFaceMat
    ]);
    signBoard.position.set(0, lobbyH + 3.2, frontZ + 0.6);
    group.add(signBoard);

    this.walkableInteriors.push({
      loc,
      buildingX: loc.buildingX,
      buildingZ: loc.buildingZ,
      facingRotY: loc.facingRotY,
      halfW,
      halfD,
      groundY,
      wallH: lobbyH,
      interiorGroup,
      roofGroup,
      lightColor: accentColor.getHex()
    });

    return groundY + topY + 2;
  }

  private buildAccessibleCivicBuilding(
    loc: AccessibleLocationDef,
    group: THREE.Group,
    groundY: number,
    biome: 'city' | 'forest' | 'desert',
    accentColor: THREE.Color,
    darkTrimMat: THREE.MeshStandardMaterial,
    _neonMat: THREE.MeshBasicMaterial,
    signFaceMat: THREE.MeshBasicMaterial
  ): number {
    const W = loc.buildingW;
    const D = loc.buildingD;
    const halfW = W * 0.5;
    const halfD = D * 0.5;
    const frontZ = -halfD;
    const wallThick = 1.1;
    const m = this.sharedArchMaterials;

    const wallH =
      loc.type === 'police_station'
        ? 8.5
        : loc.type === 'fire_station'
        ? 8.8
        : loc.type === 'hospital'
        ? 10.5
        : loc.type === 'bank'
        ? 9.2
        : loc.type === 'cafe_diner' || loc.type === 'pharmacy'
        ? 6.4
        : 8.2;

    const wallMat =
      loc.type === 'police_station'
        ? biome === 'desert'
          ? m.adobe
          : m.limestone
        : loc.type === 'fire_station'
        ? m.redBrick
        : loc.type === 'hospital'
        ? m.hospitalWhite
        : loc.type === 'bank'
        ? m.limestone
        : loc.type === 'cafe_diner'
        ? m.redBrick
        : m.clapboardCream;

    const doorHalfW = loc.type === 'fire_station' || loc.type === 'workshop' ? 3.8 : 2.6;
    const { interiorGroup, roofGroup } = this.addWalkInShellAndRoof(
      loc,
      group,
      groundY,
      biome,
      wallH,
      wallThick,
      doorHalfW,
      wallMat,
      darkTrimMat,
      m.warmGlass
    );

    const floorY = 0.36;
    const intFloor = new THREE.Mesh(this.sharedArchBoxGeo, loc.type === 'cafe_diner' ? m.woodFloor : m.tileFloor);
    intFloor.scale.set(W - 2.3, 0.24, D - 2.3);
    intFloor.position.set(0, 0.24, 0);
    interiorGroup.add(intFloor);
    this.registerRotatedElevatedSlab(loc.buildingX, loc.buildingZ, loc.facingRotY, -(W - 2.3) * 0.5, (W - 2.3) * 0.5, -(D - 2.3) * 0.5, (D - 2.3) * 0.5, groundY + floorY);

    this.addInteriorRoomTrim(
      interiorGroup,
      W,
      D,
      wallH,
      wallThick,
      doorHalfW,
      darkTrimMat,
      loc.type === 'cafe_diner' || loc.type === 'bank' ? m.artWarm : m.artCool
    );

    const counterBodyMat =
      loc.type === 'police_station'
        ? m.policeBlue
        : loc.type === 'fire_station'
        ? m.fireRed
        : loc.type === 'hospital'
        ? m.hospitalTeal
        : loc.type === 'cafe_diner'
        ? m.darkWalnut
        : darkTrimMat;
    const counterTopMat =
      loc.type === 'hospital' || loc.type === 'pharmacy'
        ? m.hospitalWhite
        : loc.type === 'cafe_diner'
        ? m.woodFurniture
        : m.limestone;
    const counterW = Math.min(12.2, W * 0.4);
    const counterH = 1.32;
    this.addDetailedCounter(
      interiorGroup,
      loc,
      groundY,
      biome,
      0,
      floorY,
      halfD - 5.2,
      counterW,
      counterH,
      1.8,
      0,
      counterBodyMat,
      counterTopMat,
      loc.type === 'cafe_diner' ? 'bar' : 'reception'
    );

    const counterTopY = floorY + counterH;
    this.addTabletopProp(interiorGroup, 'monitor', -2.0, counterTopY, halfD - 5.2);
    this.addTabletopProp(interiorGroup, 'files', 1.8, counterTopY, halfD - 5.2);

    const roofSlab = new THREE.Mesh(this.sharedArchBoxGeo, darkTrimMat);
    roofSlab.scale.set(W + 0.8, 0.75, D + 0.8);
    roofSlab.position.set(0, wallH + 0.35, 0);
    const parapetL = new THREE.Mesh(this.sharedArchBoxGeo, wallMat);
    parapetL.scale.set(W + 0.6, 0.95, 0.65);
    parapetL.position.set(0, wallH + 1.15, -halfD);
    const parapetB = parapetL.clone();
    parapetB.position.z = halfD;
    const hvacUnit = new THREE.Mesh(this.sharedArchBoxGeo, m.applianceSteel);
    hvacUnit.scale.set(W * 0.22, 1.45, D * 0.2);
    hvacUnit.position.set(-W * 0.22, wallH + 1.45, D * 0.16);
    roofGroup.add(roofSlab, parapetL, parapetB, hvacUnit);

    let topH = wallH + 4.5;

    if (loc.type === 'police_station') {
      const band = new THREE.Mesh(this.sharedArchBoxGeo, m.policeBlue);
      band.scale.set(W + 0.5, 1.2, D + 0.5);
      band.position.set(0, wallH - 0.8, 0);
      const canopy = new THREE.Mesh(this.sharedArchBoxGeo, m.policeBlue);
      canopy.scale.set(14, 0.85, 5.2);
      canopy.position.set(0, 4.9, frontZ - 2.5);
      const helipad = new THREE.Mesh(new THREE.CylinderGeometry(6.5, 6.5, 0.3, 20), m.darkSteel);
      helipad.position.set(W * 0.18, wallH + 0.95, 0);
      const hBarL = new THREE.Mesh(this.sharedArchBoxGeo, m.whiteTrim);
      hBarL.scale.set(0.9, 0.12, 4.8);
      hBarL.position.set(W * 0.18 - 1.6, wallH + 1.12, 0);
      const hBarR = hBarL.clone();
      hBarR.position.x = W * 0.18 + 1.6;
      const hBarM = new THREE.Mesh(this.sharedArchBoxGeo, m.whiteTrim);
      hBarM.scale.set(3.2, 0.12, 0.9);
      hBarM.position.set(W * 0.18, wallH + 1.12, 0);
      group.add(band, canopy);
      roofGroup.add(helipad, hBarL, hBarR, hBarM);

      this.addDetailedSofa(interiorGroup, loc, groundY, biome, -W * 0.24, floorY, -1.6, 4.4, 1.25, 0, m.leatherSofa, m.darkSteel, m.policeBlue);
      this.addDetailedTable(interiorGroup, loc, groundY, biome, W * 0.24, floorY, 0, 4.4, 0.96, 1.8, 0, m.darkSteel, m.applianceSteel, 'sides_z', m.policeBlue);
      this.addDetailedWardrobe(interiorGroup, loc, groundY, biome, halfW - wallThick - 0.65, floorY, -2.0, 2.2, 2.45, 0.85, Math.PI * 0.5, m.policeBlue, m.applianceSteel);
      this.addDetailedShelf(interiorGroup, loc, groundY, biome, halfW - wallThick - 0.62, floorY, 1.8, 2.6, 2.3, 0.72, Math.PI * 0.5, m.darkSteel, 'armory');
      this.addDetailedWardrobe(interiorGroup, loc, groundY, biome, -halfW + wallThick + 0.65, floorY, -1.5, 2.2, 2.45, 0.85, -Math.PI * 0.5, m.darkSteel, m.applianceSteel);
      this.addTabletopProp(interiorGroup, 'radio', 0, counterTopY, halfD - 5.2);
      this.addTabletopProp(interiorGroup, 'mug', -0.9, counterTopY, halfD - 5.2);
      this.addTabletopProp(interiorGroup, 'laptop', W * 0.24 - 0.9, floorY + 0.96, 0);
      this.addInteriorDividerDoor(interiorGroup, -W * 0.24, halfD * 0.28, W * 0.4, wallH - 0.7, false, wallMat, m.policeBlue, loc.facingRotY, loc.buildingX, loc.buildingZ, groundY, biome);
      this.spawnLocalPickup(loc, W * 0.24 + 0.8, floorY + 0.98, 0, groundY, Math.abs(Math.round(loc.buildingX)) % 2 === 0 ? 'smg_compact' : 'police_radio_hand');
      topH = wallH + 6;
    } else if (loc.type === 'fire_station') {
      const hoseTower = new THREE.Mesh(this.sharedArchBoxGeo, m.redBrick);
      hoseTower.scale.set(6.4, 15.5, 6.4);
      hoseTower.position.set(-halfW + 3.4, 7.75, -halfD + 4.2);
      const towerCap = new THREE.Mesh(this.sharedArchBoxGeo, m.fireRed);
      towerCap.scale.set(7.0, 0.9, 7.0);
      towerCap.position.set(-halfW + 3.4, 15.8, -halfD + 4.2);
      const bayArch = new THREE.Mesh(this.sharedArchBoxGeo, m.fireRed);
      bayArch.scale.set(16, 1.1, 4.5);
      bayArch.position.set(2, 5.4, frontZ - 2.1);
      group.add(hoseTower, towerCap, bayArch);

      this.addDetailedCounter(interiorGroup, loc, groundY, biome, W * 0.24, floorY, 0.5, 4.8, 1.08, 1.65, 0, m.fireRed, m.applianceSteel, 'workbench');
      this.addDetailedTable(interiorGroup, loc, groundY, biome, -W * 0.24, floorY, -1.8, 3.8, 0.88, 1.8, 0, m.woodFurniture, m.darkSteel, 'four', m.fireRed);
      this.addDetailedWardrobe(interiorGroup, loc, groundY, biome, halfW - wallThick - 0.65, floorY, -1.8, 2.4, 2.5, 0.85, Math.PI * 0.5, m.fireRed, m.applianceSteel);
      this.addDetailedShelf(interiorGroup, loc, groundY, biome, -halfW + wallThick + 0.62, floorY, -1.5, 2.6, 2.3, 0.72, -Math.PI * 0.5, m.darkSteel, 'cargo');
      this.addTabletopProp(interiorGroup, 'toolbox', W * 0.24 - 1.1, floorY + 1.08, 0.5);
      this.addTabletopProp(interiorGroup, 'medkit', W * 0.24 + 1.0, floorY + 1.08, 0.5);
      this.addTabletopProp(interiorGroup, 'mug', -W * 0.24, floorY + 0.88, -1.8);
      this.addInteriorDividerDoor(interiorGroup, -W * 0.24, halfD * 0.28, W * 0.38, wallH - 0.8, false, wallMat, m.fireRed, loc.facingRotY, loc.buildingX, loc.buildingZ, groundY, biome);
      this.spawnLocalPickup(loc, W * 0.24, floorY + 1.1, 0.5, groundY, 'crowbar_melee');
      topH = 16.5;
    } else if (loc.type === 'hospital') {
      const upperWing = new THREE.Mesh(this.sharedArchBoxGeo, m.curtainGlass);
      upperWing.scale.set(W * 0.84, 9.5, D * 0.72);
      upperWing.position.set(0, wallH + 5.1, 2);
      const erCanopy = new THREE.Mesh(this.sharedArchBoxGeo, m.hospitalWhite);
      erCanopy.scale.set(16, 0.9, 7.2);
      erCanopy.position.set(0, 5.0, frontZ - 3.4);
      const crossV = new THREE.Mesh(this.sharedArchBoxGeo, m.hospitalTeal);
      crossV.scale.set(1.5, 4.4, 0.6);
      crossV.position.set(0, wallH + 5.4, frontZ + 0.4);
      const crossH = new THREE.Mesh(this.sharedArchBoxGeo, m.hospitalTeal);
      crossH.scale.set(4.4, 1.5, 0.6);
      crossH.position.set(0, wallH + 5.4, frontZ + 0.4);
      const helipad = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 7.2, 0.35, 24), m.darkSteel);
      helipad.position.set(0, wallH + 10.1, 2);
      roofGroup.add(upperWing, crossV, crossH, helipad);
      group.add(erCanopy);

      for (const bx of [-W * 0.24, W * 0.24]) {
        this.addDetailedSofa(interiorGroup, loc, groundY, biome, bx, floorY, -2.0, 4.4, 1.25, 0, m.hospitalTeal, m.whiteTrim, m.hospitalWhite);
      }
      this.addDetailedTable(interiorGroup, loc, groundY, biome, W * 0.22, floorY, 2.1, 3.0, 0.94, 1.35, 0, m.hospitalWhite, m.applianceSteel);
      this.addDetailedBed(interiorGroup, loc, groundY, biome, halfW - wallThick - 1.85, floorY, 0.4, 1.85, 3.1, Math.PI * 0.5, m.hospitalWhite, m.bedSheet, m.hospitalTeal);
      this.addDetailedShelf(interiorGroup, loc, groundY, biome, -halfW + wallThick + 0.62, floorY, -0.5, 2.8, 2.35, 0.72, -Math.PI * 0.5, m.hospitalWhite, 'medical');
      this.addDetailedWardrobe(interiorGroup, loc, groundY, biome, halfW - wallThick - 0.65, floorY, -3.4, 2.1, 2.45, 0.8, Math.PI * 0.5, m.hospitalWhite, m.hospitalTeal);
      this.addTabletopProp(interiorGroup, 'medkit', W * 0.22 - 0.6, floorY + 0.94, 2.1);
      this.addTabletopProp(interiorGroup, 'laptop', 0.5, counterTopY, halfD - 5.2);
      this.addInteriorDividerDoor(interiorGroup, -W * 0.24, halfD * 0.28, W * 0.4, wallH - 0.8, false, m.hospitalWhite, m.hospitalTeal, loc.facingRotY, loc.buildingX, loc.buildingZ, groundY, biome);
      this.spawnLocalPickup(loc, W * 0.22 + 0.6, floorY + 0.96, 2.1, groundY, 'medkit_pack');
      topH = wallH + 11.5;
    } else if (loc.type === 'bank') {
      const pediment = new THREE.Mesh(this.sharedArchBoxGeo, m.limestone);
      pediment.scale.set(W * 0.78, 2.8, 3.2);
      pediment.position.set(0, wallH + 1.4, frontZ - 1.2);
      group.add(pediment);
      for (const cx of [-W * 0.34, -W * 0.18, W * 0.18, W * 0.34]) {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.78, wallH, 10), m.limestone);
        col.position.set(cx, wallH * 0.5, frontZ - 1.6);
        group.add(col);
      }
      const vaultFrame = new THREE.Mesh(this.sharedArchBoxGeo, darkTrimMat);
      vaultFrame.scale.set(6.4, 5.2, 1.3);
      vaultFrame.position.set(0, 2.6, halfD - 2.1);
      const vaultDoor = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.5, 0.9, 18), m.applianceSteel);
      vaultDoor.rotation.x = Math.PI / 2;
      vaultDoor.position.set(0, 2.9, halfD - 2.5);
      interiorGroup.add(vaultFrame, vaultDoor);
      this.addLocalBoxCollider(loc.buildingX, loc.buildingZ, loc.facingRotY, groundY, biome, 0, halfD - 2.2, 6.4, 1.6, 5.4);

      this.addDetailedTable(interiorGroup, loc, groundY, biome, -W * 0.22, floorY, -0.2, 4.6, 0.92, 1.8, 0, m.darkWalnut, m.brassGold, 'sides_z', m.leatherSofa);
      this.addDetailedSofa(interiorGroup, loc, groundY, biome, W * 0.24, floorY, -2.8, 4.0, 1.25, 0, m.leatherSofa, m.darkWalnut, m.duvetSlate);
      this.addDetailedWardrobe(interiorGroup, loc, groundY, biome, -halfW + wallThick + 0.65, floorY, -1.2, 2.6, 2.6, 0.85, -Math.PI * 0.5, m.darkSteel, m.brassGold);
      this.addDetailedShelf(interiorGroup, loc, groundY, biome, halfW - wallThick - 0.62, floorY, -0.5, 2.6, 2.35, 0.72, Math.PI * 0.5, m.darkWalnut, 'books');
      this.addTabletopProp(interiorGroup, 'cash_stack', -W * 0.22 - 1.0, floorY + 0.92, -0.2);
      this.addTabletopProp(interiorGroup, 'cash_stack', -W * 0.22 + 1.0, floorY + 0.92, -0.2);
      this.addTabletopProp(interiorGroup, 'register', 0, counterTopY, halfD - 5.2);
      this.addInteriorDividerDoor(interiorGroup, W * 0.22, halfD * 0.28, W * 0.38, wallH - 0.8, false, wallMat, darkTrimMat, loc.facingRotY, loc.buildingX, loc.buildingZ, groundY, biome);
      this.spawnLocalPickup(loc, -W * 0.22, floorY + 0.94, -0.1, groundY, Math.abs(Math.round(loc.buildingX)) % 2 === 0 ? 'exec_briefcase' : 'extended_mag');
    } else if (loc.type === 'cafe_diner') {
      const awning = new THREE.Mesh(this.sharedArchBoxGeo, new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.75 }));
      awning.scale.set(W * 0.78, 0.45, 3.6);
      awning.position.set(0, 3.9, frontZ - 1.8);
      group.add(awning);
      this.addTabletopProp(interiorGroup, 'coffee_machine', -1.8, counterTopY, halfD - 5.2);
      this.addTabletopProp(interiorGroup, 'register', 1.4, counterTopY, halfD - 5.2);
      for (const sx of [-2.8, 0, 2.8]) {
        const stem = new THREE.Mesh(this.sharedArchCylGeo, m.applianceSteel);
        stem.scale.set(0.08, 0.72, 0.08);
        stem.position.set(sx, floorY + 0.36, halfD - 6.8);
        const cushion = new THREE.Mesh(this.sharedArchCylGeo, m.leatherSofa);
        cushion.scale.set(0.34, 0.14, 0.34);
        cushion.position.set(sx, floorY + 0.76, halfD - 6.8);
        interiorGroup.add(stem, cushion);
        this.addLocalBoxCollider(loc.buildingX, loc.buildingZ, loc.facingRotY, groundY, biome, sx, halfD - 6.8, 0.74, 0.74, floorY + 1.2);
      }
      for (const tx of [-W * 0.26, W * 0.26]) {
        const bistroTbl = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.95, 10), m.woodFurniture);
        bistroTbl.position.set(tx, 0.65, frontZ - 2.6);
        group.add(bistroTbl);
        this.addLocalBoxCollider(loc.buildingX, loc.buildingZ, loc.facingRotY, groundY, biome, tx, frontZ - 2.6, 1.8, 1.8, 1.2);

        this.addDetailedSofa(interiorGroup, loc, groundY, biome, tx, floorY, 0.15, 2.9, 1.15, 0, m.leatherSofa, m.darkWalnut, m.artWarm);
        this.addDetailedTable(interiorGroup, loc, groundY, biome, tx, floorY, -1.65, 2.3, 0.84, 1.25, 0, m.woodFurniture, m.darkSteel);
        this.addTabletopProp(interiorGroup, 'mug', tx - 0.4, floorY + 0.84, -1.65);
        this.addTabletopProp(interiorGroup, 'plates', tx + 0.4, floorY + 0.84, -1.65);
      }
      this.addDetailedFridge(interiorGroup, loc, groundY, biome, -halfW + wallThick + 0.85, floorY, halfD - 3.6, -Math.PI * 0.5);
      this.addDetailedShelf(interiorGroup, loc, groundY, biome, halfW - wallThick - 0.62, floorY, 1.6, 2.6, 2.2, 0.72, Math.PI * 0.5, m.woodFurniture, 'store');
      this.spawnLocalPickup(loc, -W * 0.26, floorY + 0.86, -1.65, groundY, 'hot_coffee');
    } else if (loc.type === 'pharmacy') {
      const fascia = new THREE.Mesh(this.sharedArchBoxGeo, m.hospitalTeal);
      fascia.scale.set(W + 0.6, 1.2, 1.4);
      fascia.position.set(0, wallH - 0.5, frontZ - 0.4);
      const crossV = new THREE.Mesh(this.sharedArchBoxGeo, m.hospitalTeal);
      crossV.scale.set(0.95, 2.8, 0.4);
      crossV.position.set(-W * 0.34, wallH + 1.8, frontZ - 0.2);
      const crossH = new THREE.Mesh(this.sharedArchBoxGeo, m.hospitalTeal);
      crossH.scale.set(2.8, 0.95, 0.4);
      crossH.position.set(-W * 0.34, wallH + 1.8, frontZ - 0.2);
      group.add(fascia, crossV, crossH);
      for (const sx of [-W * 0.24, W * 0.24]) {
        this.addDetailedShelf(interiorGroup, loc, groundY, biome, sx, floorY, -1.0, 4.2, 2.3, 0.95, 0, m.hospitalWhite, 'medical');
        this.addTabletopProp(interiorGroup, 'medkit', sx - 1.0, floorY + 2.3, -1.0);
        this.addTabletopProp(interiorGroup, 'bottles', sx + 1.0, floorY + 2.3, -1.0);
      }
      this.addDetailedFridge(interiorGroup, loc, groundY, biome, -halfW + wallThick + 0.85, floorY, halfD - 3.6, -Math.PI * 0.5);
      this.addDetailedWardrobe(interiorGroup, loc, groundY, biome, halfW - wallThick - 0.65, floorY, halfD - 3.6, 2.0, 2.4, 0.82, Math.PI * 0.5, m.hospitalWhite, m.hospitalTeal);
      this.addTabletopProp(interiorGroup, 'register', 0, counterTopY, halfD - 5.2);
      this.spawnLocalPickup(loc, 0, counterTopY + 0.04, halfD - 5.2, groundY, 'medkit_pack');
    } else if (loc.type === 'building') {
      const upperFloors = Math.max(2, Math.min(8, loc.floors ?? 5));
      const upperH = upperFloors * 3.1;
      const upperShaft = new THREE.Mesh(this.sharedArchBoxGeo, m.curtainGlass);
      upperShaft.scale.set(W * 0.86, upperH, D * 0.82);
      upperShaft.position.set(0, wallH + 0.6 + upperH * 0.5, 0);
      const topParapet = new THREE.Mesh(this.sharedArchBoxGeo, darkTrimMat);
      topParapet.scale.set(W * 0.88, 1.0, D * 0.84);
      topParapet.position.set(0, wallH + 0.6 + upperH + 0.5, 0);
      roofGroup.add(upperShaft, topParapet);

      this.addDetailedTable(interiorGroup, loc, groundY, biome, -W * 0.22, floorY, -0.3, 5.0, 0.9, 2.1, 0, m.darkWalnut, m.darkSteel, 'four', m.leatherSofa);
      this.addDetailedSofa(interiorGroup, loc, groundY, biome, W * 0.24, floorY, -2.5, 3.8, 1.25, 0, m.fabricSofa, m.darkWalnut, m.artCool);
      this.addDetailedShelf(interiorGroup, loc, groundY, biome, halfW - wallThick - 0.62, floorY, 0.5, 2.8, 2.35, 0.72, Math.PI * 0.5, m.darkWalnut, 'books');
      this.addDetailedWardrobe(interiorGroup, loc, groundY, biome, -halfW + wallThick + 0.65, floorY, -2.0, 2.2, 2.45, 0.85, -Math.PI * 0.5, m.darkWalnut, m.brassGold);
      this.addTabletopProp(interiorGroup, 'laptop', -W * 0.22 - 1.1, floorY + 0.9, -0.3);
      this.addTabletopProp(interiorGroup, 'lamp', -W * 0.22 + 1.2, floorY + 0.9, -0.3);
      this.addInteriorDividerDoor(interiorGroup, W * 0.2, halfD * 0.25, W * 0.38, wallH - 0.8, false, wallMat, darkTrimMat, loc.facingRotY, loc.buildingX, loc.buildingZ, groundY, biome);
      this.spawnLocalPickup(loc, -W * 0.22, floorY + 0.92, -0.3, groundY, 'power_bank');
      topH = wallH + upperH + 2.5;
    }

    const signBoard = new THREE.Mesh(new THREE.BoxGeometry(Math.min(24, W * 0.75), 4.8, 0.7), [
      darkTrimMat,
      darkTrimMat,
      darkTrimMat,
      darkTrimMat,
      signFaceMat,
      signFaceMat
    ]);
    signBoard.position.set(0, wallH + 2.2, frontZ - 0.2);
    group.add(signBoard);

    this.walkableInteriors.push({
      loc,
      buildingX: loc.buildingX,
      buildingZ: loc.buildingZ,
      facingRotY: loc.facingRotY,
      halfW,
      halfD,
      groundY,
      wallH,
      interiorGroup,
      roofGroup,
      lightColor: accentColor.getHex()
    });

    return groundY + topH;
  }

  private buildAccessibleLocations(_buildingTextures: THREE.CanvasTexture[], _adobeTex: THREE.CanvasTexture) {
    const concretePlazaMat = new THREE.MeshStandardMaterial({ color: 0x444a54, roughness: 0.88 });
    const forestPlazaMat = new THREE.MeshStandardMaterial({ color: 0x3b453d, roughness: 0.92 });
    const desertPlazaMat = new THREE.MeshStandardMaterial({ color: 0x87755d, roughness: 0.94 });
    const darkTrimMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.48, metalness: 0.5 });
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x475569,
      emissive: 0x18202c,
      emissiveIntensity: 0.25,
      metalness: 0.78,
      roughness: 0.16
    });

    for (const loc of ACCESSIBLE_LOCATIONS) {
      const biome: 'city' | 'forest' | 'desert' =
        loc.mapId === 'the_chamed' ? 'forest' : loc.mapId === 'the_laymed' ? 'desert' : 'city';

      if (
        loc.type !== 'house' &&
        !loc.id.startsWith('urban_') &&
        loc.lotMinX !== undefined &&
        loc.lotMaxX !== undefined &&
        loc.lotMinZ !== undefined &&
        loc.lotMaxZ !== undefined
      ) {
        const pMat = biome === 'desert' ? desertPlazaMat : biome === 'forest' ? forestPlazaMat : concretePlazaMat;
        this.addTerrainConformingPlatform(
          loc.lotMinX,
          loc.lotMaxX,
          loc.lotMinZ,
          loc.lotMaxZ,
          0.12,
          pMat,
          darkTrimMat,
          biome
        );
      }

      const groundY = Math.max(
        this.getSidewalkAwareGroundY(loc.buildingX, loc.buildingZ),
        this.getSidewalkAwareGroundY(loc.entryX, loc.entryZ)
      );
      const entryY = this.getSidewalkAwareGroundY(loc.entryX, loc.entryZ);
      const accentColor = new THREE.Color(loc.accentHex);
      const neonMat = new THREE.MeshBasicMaterial({ color: accentColor });

      const group = new THREE.Group();
      group.position.set(loc.buildingX, groundY, loc.buildingZ);
      group.rotation.y = loc.facingRotY;

      const W = loc.buildingW;
      const D = loc.buildingD;
      const frontZ = -D / 2;
      const signTex = this.createLocationSignTexture(loc.shortSign, loc.district, loc.accentHex);
      const signFaceMat = new THREE.MeshBasicMaterial({ map: signTex });
      let colliderTopY = groundY + 14;
      let usesWalkInShell = false;

      if (loc.destructible) {
        colliderTopY = this.buildDestructibleAccessibleBuilding(
          loc,
          group,
          groundY,
          biome,
          accentColor,
          darkTrimMat,
          neonMat,
          signFaceMat
        );
      } else if (loc.type === 'house') {
        usesWalkInShell = true;
        colliderTopY = this.buildAccessibleHouse(loc, group, groundY, biome, accentColor, darkTrimMat);
      } else if (loc.type === 'skyscraper') {
        usesWalkInShell = true;
        colliderTopY = this.buildAccessibleSkyscraper(
          loc,
          group,
          groundY,
          biome,
          accentColor,
          darkTrimMat,
          neonMat,
          signFaceMat
        );
      } else if (
        loc.type === 'police_station' ||
        loc.type === 'fire_station' ||
        loc.type === 'hospital' ||
        loc.type === 'bank' ||
        loc.type === 'cafe_diner' ||
        loc.type === 'pharmacy' ||
        loc.type === 'building'
      ) {
        usesWalkInShell = true;
        colliderTopY = this.buildAccessibleCivicBuilding(
          loc,
          group,
          groundY,
          biome,
          accentColor,
          darkTrimMat,
          neonMat,
          signFaceMat
        );
      } else if (loc.type === 'convenience_store') {
        usesWalkInShell = true;
        const m = this.sharedArchMaterials;
        const wallThick = 0.95;
        const wallMat = biome === 'desert' ? m.adobe : m.limestone;
        const { interiorGroup, roofGroup } = this.addWalkInShellAndRoof(
          loc,
          group,
          groundY,
          biome,
          7.6,
          wallThick,
          2.6,
          wallMat,
          darkTrimMat,
          glassMat
        );
        const roofTrim = new THREE.Mesh(new THREE.BoxGeometry(W + 1.4, 1.1, D + 1.4), darkTrimMat);
        roofTrim.position.y = 8.1;
        const neonBand = new THREE.Mesh(new THREE.BoxGeometry(W + 1.6, 0.38, D + 1.6), neonMat);
        neonBand.position.y = 7.5;
        const canopy = new THREE.Mesh(new THREE.BoxGeometry(W * 0.7, 0.65, 10), darkTrimMat);
        canopy.position.set(0, 5.8, frontZ - 7.5);
        const pL = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 5.8, 8), wallMat);
        pL.position.set(-W * 0.28, 2.9, frontZ - 10);
        const pR = pL.clone();
        pR.position.x = W * 0.28;
        const signBoard = new THREE.Mesh(new THREE.BoxGeometry(22, 5.4, 0.8), [
          darkTrimMat,
          darkTrimMat,
          darkTrimMat,
          darkTrimMat,
          signFaceMat,
          signFaceMat
        ]);
        signBoard.position.set(0, 11.0, frontZ + 1.2);
        roofGroup.add(roofTrim, neonBand);
        group.add(canopy, pL, pR, signBoard);

        const floorY = 0.33;
        const intFloor = new THREE.Mesh(new THREE.BoxGeometry(W - 2.2, 0.22, D - 2.2), m.tileFloor);
        intFloor.position.set(0, 0.22, 0);
        interiorGroup.add(intFloor);
        this.registerRotatedElevatedSlab(loc.buildingX, loc.buildingZ, loc.facingRotY, -(W - 2.2) * 0.5, (W - 2.2) * 0.5, -(D - 2.2) * 0.5, (D - 2.2) * 0.5, groundY + floorY);

        this.addInteriorRoomTrim(interiorGroup, W, D, 7.6, wallThick, 2.6, darkTrimMat, m.artCool);

        this.addDetailedCounter(interiorGroup, loc, groundY, biome, -W * 0.2, floorY, D * 0.5 - 4.4, Math.min(9.5, W * 0.34), 1.32, 1.9, 0, darkTrimMat, m.limestone, 'reception');
        const aisleLen = Math.min(7.4, D * 0.34);
        this.addDetailedShelf(interiorGroup, loc, groundY, biome, W * 0.2, floorY, -0.4, aisleLen, 2.25, 1.05, Math.PI * 0.5, m.whiteTrim, 'store');
        this.addDetailedShelf(interiorGroup, loc, groundY, biome, -W * 0.04, floorY, -1.8, aisleLen, 2.25, 1.05, Math.PI * 0.5, m.whiteTrim, 'store');
        this.addDetailedFridge(interiorGroup, loc, groundY, biome, W * 0.22, floorY, D * 0.5 - 2.2, 0);
        this.addDetailedFridge(interiorGroup, loc, groundY, biome, W * 0.22 + 1.45, floorY, D * 0.5 - 2.2, 0);
        this.addDetailedWardrobe(interiorGroup, loc, groundY, biome, -W * 0.5 + wallThick + 0.65, floorY, -1.2, 2.2, 2.4, 0.82, -Math.PI * 0.5, darkTrimMat, m.applianceSteel);

        this.addTabletopProp(interiorGroup, 'register', -W * 0.2 - 1.5, floorY + 1.32, D * 0.5 - 4.4);
        this.addTabletopProp(interiorGroup, 'coffee_machine', -W * 0.2 + 2.0, floorY + 1.32, D * 0.5 - 4.4);
        this.addTabletopProp(interiorGroup, 'bottles', W * 0.2, floorY + 2.25, -0.4);
        this.addInteriorDividerDoor(interiorGroup, -W * 0.22, D * 0.5 - 6.8, W * 0.36, 7.0, false, wallMat, darkTrimMat, loc.facingRotY, loc.buildingX, loc.buildingZ, groundY, biome);
        this.spawnLocalPickup(loc, -W * 0.2, floorY + 1.36, D * 0.5 - 4.4, groundY, 'power_bank');
        this.spawnLocalPickup(loc, W * 0.16, floorY + 0.08, -D * 0.22, groundY, 'gas_tank');

        this.walkableInteriors.push({
          loc,
          buildingX: loc.buildingX,
          buildingZ: loc.buildingZ,
          facingRotY: loc.facingRotY,
          halfW: W * 0.5,
          halfD: D * 0.5,
          groundY,
          wallH: 7.6,
          interiorGroup,
          roofGroup,
          lightColor: accentColor.getHex()
        });
        colliderTopY = groundY + 9.5;
      } else if (loc.type === 'mansion') {
        // MANSÃO L&M (LUCA & MIGUEL) - Walk-in luxury villa with swinging doors, lounge, bar, office, garage workbench & pickups
        usesWalkInShell = true;
        const m = this.sharedArchMaterials;
        const marbleMat = new THREE.MeshStandardMaterial({ color: 0xd4d4d8, roughness: 0.38, metalness: 0.08 });
        const slateMat = new THREE.MeshStandardMaterial({ color: 0x27272a, roughness: 0.52, metalness: 0.28 });
        const goldMat = new THREE.MeshStandardMaterial({ color: 0xa17c42, roughness: 0.3, metalness: 0.8 });
        const poolMat = new THREE.MeshStandardMaterial({
          color: 0x2e505e,
          emissive: 0x14262e,
          emissiveIntensity: 0.2,
          roughness: 0.16,
          metalness: 0.35
        });
        const drivewayMat = new THREE.MeshStandardMaterial({ color: 0x2e333c, roughness: 0.75, metalness: 0.1 });

        const driveway = new THREE.Mesh(new THREE.BoxGeometry(62, 0.56, 74), drivewayMat);
        driveway.position.set(0, 0.05, frontZ - 31);
        const baseTerrace = new THREE.Mesh(new THREE.BoxGeometry(W, 0.62, D), slateMat);
        baseTerrace.position.y = 0.13;
        group.add(driveway, baseTerrace);
        this.registerRotatedElevatedSlab(loc.buildingX, loc.buildingZ, loc.facingRotY, -31, 31, frontZ - 68, frontZ + 6, groundY + 0.33);
        this.registerRotatedElevatedSlab(loc.buildingX, loc.buildingZ, loc.facingRotY, -W * 0.5, W * 0.5, -D * 0.5, D * 0.5, groundY + 0.44);

        // Build hollow walk-in main hall positioned cleanly at local (0, 4)
        const hallW = W * 0.62;
        const hallD = D * 0.58;
        const hallZ = 4;
        const hallH = 9.5;
        const hallThick = 1.15;
        const hallLoc: AccessibleLocationDef = {
          ...loc,
          buildingW: hallW,
          buildingD: hallD,
          buildingX: loc.buildingX + hallZ * Math.sin(loc.facingRotY),
          buildingZ: loc.buildingZ + hallZ * Math.cos(loc.facingRotY)
        };
        const hallSubGrp = new THREE.Group();
        hallSubGrp.position.set(0, 0, hallZ);
        group.add(hallSubGrp);

        const { interiorGroup, roofGroup } = this.addWalkInShellAndRoof(
          hallLoc,
          hallSubGrp,
          groundY,
          biome,
          hallH,
          hallThick,
          3.4,
          marbleMat,
          slateMat,
          glassMat
        );

        const upperWing = new THREE.Mesh(new THREE.BoxGeometry(W * 0.78, 6.8, D * 0.44), marbleMat);
        upperWing.position.set(0, hallH + 3.4, 2);
        const roofDeck = new THREE.Mesh(new THREE.BoxGeometry(W * 0.84, 0.9, D * 0.5), slateMat);
        roofDeck.position.set(0, hallH + 7.2, 2);
        const glassWall = new THREE.Mesh(new THREE.BoxGeometry(W * 0.54, 5.2, 0.6), glassMat);
        glassWall.position.set(0, hallH + 3.2, -D * 0.22 + 1.7);
        roofGroup.add(upperWing, roofDeck, glassWall);

        // Detailed Mansion Foyer Interior: Marble floor, trim, velvet lounges, granite bar + stools, study table, wardrobes, bookshelves & chandelier
        const floorY = 0.48;
        const mFloor = new THREE.Mesh(this.sharedArchBoxGeo, m.tileFloor);
        mFloor.scale.set(hallW - 2.4, 0.52, hallD - 2.4);
        mFloor.position.set(0, 0.22, 0);
        const carpetBorder = new THREE.Mesh(this.sharedArchBoxGeo, m.carpetBorder);
        carpetBorder.scale.set(14.8, 0.06, 10.6);
        carpetBorder.position.set(0, 0.5, -1);
        const carpet = new THREE.Mesh(this.sharedArchBoxGeo, m.rugMat);
        carpet.scale.set(13.8, 0.08, 9.6);
        carpet.position.set(0, 0.51, -1);
        interiorGroup.add(mFloor, carpetBorder, carpet);
        this.registerRotatedElevatedSlab(
          hallLoc.buildingX,
          hallLoc.buildingZ,
          loc.facingRotY,
          -(hallW - 2.4) * 0.5,
          (hallW - 2.4) * 0.5,
          -(hallD - 2.4) * 0.5,
          (hallD - 2.4) * 0.5,
          groundY + floorY
        );

        this.addInteriorRoomTrim(interiorGroup, hallW, hallD, hallH, hallThick, 3.4, goldMat, m.artWarm);

        this.addDetailedSofa(interiorGroup, hallLoc, groundY, biome, -7.5, floorY, -0.8, 5.2, 1.45, 0, m.leatherSofa, m.darkWalnut, m.duvetSlate);
        this.addDetailedSofa(interiorGroup, hallLoc, groundY, biome, -11.4, floorY, -3.2, 1.85, 1.35, -Math.PI * 0.5, m.leatherSofa, m.darkWalnut, m.artWarm);
        this.addDetailedTable(interiorGroup, hallLoc, groundY, biome, -7.5, floorY, -3.5, 4.0, 0.58, 2.0, 0, goldMat, m.darkWalnut);
        this.addDetailedCounter(interiorGroup, hallLoc, groundY, biome, 8.6, floorY, 2.8, 7.2, 1.34, 1.75, 0, slateMat, marbleMat, 'bar');
        for (const sx of [6.4, 8.6, 10.8]) {
          const stem = new THREE.Mesh(this.sharedArchCylGeo, goldMat);
          stem.scale.set(0.08, 0.74, 0.08);
          stem.position.set(sx, floorY + 0.37, 1.25);
          const seat = new THREE.Mesh(this.sharedArchCylGeo, m.leatherSofa);
          seat.scale.set(0.34, 0.14, 0.34);
          seat.position.set(sx, floorY + 0.78, 1.25);
          interiorGroup.add(stem, seat);
          this.addLocalBoxCollider(hallLoc.buildingX, hallLoc.buildingZ, loc.facingRotY, groundY, biome, sx, 1.25, 0.72, 0.72, floorY + 1.2);
        }
        this.addDetailedTable(interiorGroup, hallLoc, groundY, biome, 0, floorY, hallD * 0.5 - 4.2, 5.2, 0.94, 2.0, 0, m.darkWalnut, goldMat, 'sides_z', m.leatherSofa);

        // Luxury mahogany bookshelves & wardrobes flanking hall walls
        // Left wardrobe is pulled forward to hide the 3-City Reality-Altering Maquette right behind it!
        this.addDetailedShelf(interiorGroup, hallLoc, groundY, biome, -hallW * 0.5 + hallThick + 0.65, floorY, 1.6, 3.2, 2.5, 0.75, -Math.PI * 0.5, m.darkWalnut, 'books');
        const secretWardrobeX = -hallW * 0.5 + hallThick + 2.55;
        const secretWardrobeZ = -4.2;
        this.addDetailedWardrobe(interiorGroup, hallLoc, groundY, biome, secretWardrobeX, floorY, secretWardrobeZ, 2.6, 2.6, 0.85, -Math.PI * 0.5 + 0.16, m.darkWalnut, goldMat);

        const maquetteX = -hallW * 0.5 + hallThick + 0.78;
        const maquetteZ = -4.2;
        const { group: maquetteGroup, holoRimMat, cityCluster } = buildCityMaquetteDiorama();
        maquetteGroup.position.set(maquetteX, floorY, maquetteZ);
        maquetteGroup.rotation.y = Math.PI * 0.5;
        interiorGroup.add(maquetteGroup);
        this.addLocalBoxCollider(hallLoc.buildingX, hallLoc.buildingZ, loc.facingRotY, groundY, biome, maquetteX, maquetteZ, 1.24, 1.92, floorY + 1.2);
        this.maquetteAnimState = { holoRimMat, cityCluster };
        const maquetteWorld = this.localPointToWorld(hallLoc.buildingX, hallLoc.buildingZ, loc.facingRotY, maquetteX + 0.85, maquetteZ);
        this.easterEggInteractables.push({
          id: 'city_maquette',
          title: 'Maquete das 3 Cidades',
          subtitle: 'Painel secreto atrás do armário da Mansão L&M',
          actionLabel: 'Manipular Mundo Real [E]',
          x: maquetteWorld.x,
          z: maquetteWorld.z,
          radius: 4.0
        });

        this.addDetailedShelf(interiorGroup, hallLoc, groundY, biome, hallW * 0.5 - hallThick - 0.65, floorY, -3.4, 3.2, 2.5, 0.75, Math.PI * 0.5, m.darkWalnut, 'books');
        this.addDetailedWardrobe(interiorGroup, hallLoc, groundY, biome, hallW * 0.5 - hallThick - 0.68, floorY, 1.4, 2.6, 2.6, 0.85, Math.PI * 0.5, m.darkWalnut, goldMat);

        const chandelier = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.18, 8, 16), goldMat);
        chandelier.rotation.x = Math.PI * 0.5;
        chandelier.position.set(0, hallH - 1.3, 0);
        const chandInner = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.12, 8, 14), goldMat);
        chandInner.rotation.x = Math.PI * 0.5;
        chandInner.position.set(0, hallH - 1.55, 0);
        const chandRod = new THREE.Mesh(this.sharedArchCylGeo, goldMat);
        chandRod.scale.set(0.08, 1.4, 0.08);
        chandRod.position.set(0, hallH - 0.7, 0);
        interiorGroup.add(chandelier, chandInner, chandRod);

        this.addTabletopProp(interiorGroup, 'laptop', -0.8, floorY + 0.94, hallD * 0.5 - 4.2);
        this.addTabletopProp(interiorGroup, 'monitor', 1.1, floorY + 0.94, hallD * 0.5 - 4.2);
        this.addTabletopProp(interiorGroup, 'files', 0.2, floorY + 0.94, hallD * 0.5 - 4.2);
        this.addTabletopProp(interiorGroup, 'bottles', 7.4, floorY + 1.34, 2.8);
        this.addTabletopProp(interiorGroup, 'coffee_machine', 9.8, floorY + 1.34, 2.8);
        this.addTabletopProp(interiorGroup, 'mug', -7.0, floorY + 0.58, -3.5);
        this.addTabletopProp(interiorGroup, 'lamp', -8.6, floorY + 0.58, -3.5);
        this.addInteriorDividerDoor(interiorGroup, -hallW * 0.28, hallD * 0.22, hallW * 0.36, hallH - 0.8, false, marbleMat, m.woodFurniture, loc.facingRotY, hallLoc.buildingX, hallLoc.buildingZ, groundY, biome);
        this.addInteriorDividerDoor(interiorGroup, hallW * 0.28, hallD * 0.22, hallW * 0.36, hallH - 0.8, false, marbleMat, m.woodFurniture, loc.facingRotY, hallLoc.buildingX, hallLoc.buildingZ, groundY, biome);

        // Mansion Starting Supply Pickups (inside & on front terrace!)
        this.spawnLocalPickup(hallLoc, -7.5, floorY + 0.6, -3.5, groundY, 'tactical_bag');
        this.spawnLocalPickup(hallLoc, 0, floorY + 0.96, hallD * 0.5 - 4.2, groundY, 'carbine_rifle');
        this.spawnLocalPickup(hallLoc, 8.6, floorY + 1.36, 2.8, groundY, 'hot_coffee');
        this.spawnLocalPickup(loc, -12, 0.5, frontZ + 3, groundY, 'gas_tank');
        this.spawnLocalPickup(loc, 12, 0.5, frontZ + 3, groundY, 'nitro_tank');

        this.walkableInteriors.push({
          loc,
          buildingX: hallLoc.buildingX,
          buildingZ: hallLoc.buildingZ,
          facingRotY: loc.facingRotY,
          halfW: hallW * 0.5,
          halfD: hallD * 0.5,
          groundY,
          wallH: hallH,
          interiorGroup,
          roofGroup,
          lightColor: accentColor.getHex()
        });

        const porticoRoof = new THREE.Mesh(new THREE.BoxGeometry(22, 1.1, 10), slateMat);
        porticoRoof.position.set(0, 8.2, frontZ + 6);
        const goldRim = new THREE.Mesh(new THREE.BoxGeometry(22.4, 0.35, 10.4), goldMat);
        goldRim.position.set(0, 8.9, frontZ + 6);
        for (const cx of [-8.5, -3.5, 3.5, 8.5]) {
          const col = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.75, 7.8, 10), marbleMat);
          col.position.set(cx, 4.1, frontZ + 2.5);
          group.add(col);
          this.addCylinderCollider({
            x: loc.buildingX + cx,
            z: loc.buildingZ + frontZ + 2.5,
            radius: 0.75,
            minY: groundY - 0.5,
            topY: groundY + 8.5
          });
        }

        const garageWing = new THREE.Mesh(new THREE.BoxGeometry(16, 6.8, 22), marbleMat);
        garageWing.position.set(-W * 0.34, 3.6, -3);
        const garageDoor = new THREE.Mesh(new THREE.BoxGeometry(12, 5.2, 0.8), slateMat);
        garageDoor.position.set(-W * 0.34, 3.0, -14.1);

        const poolDeck = new THREE.Mesh(new THREE.BoxGeometry(16, 1.4, 22), marbleMat);
        poolDeck.position.set(W * 0.36, 0.9, 0);
        const poolWater = new THREE.Mesh(new THREE.BoxGeometry(13.2, 0.25, 19.2), poolMat);
        poolWater.position.set(W * 0.36, 1.65, 0);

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
        signBoard.position.set(0, 13.2, frontZ + 4);

        group.add(
          porticoRoof,
          goldRim,
          garageWing,
          garageDoor,
          poolDeck,
          poolWater,
          gateL,
          gateR,
          signBoard
        );

        this.addBoxCollider(
          this.localBoxToWorldRect(loc.buildingX, loc.buildingZ, loc.facingRotY, -W * 0.34 - 8, -W * 0.34 + 8, -14, 8, biome, groundY + 7.5)
        );
        this.addBoxCollider({
          ...this.localBoxToWorldRect(loc.buildingX, loc.buildingZ, loc.facingRotY, W * 0.36 - 8, W * 0.36 + 8, -11, 11, biome, groundY + 1.6),
          walkableTop: true
        });
        this.addBoxCollider(
          this.localBoxToWorldRect(loc.buildingX, loc.buildingZ, loc.facingRotY, -15.3, -12.7, frontZ - 3.3, frontZ - 0.7, biome, groundY + 7.6)
        );
        this.addBoxCollider(
          this.localBoxToWorldRect(loc.buildingX, loc.buildingZ, loc.facingRotY, 12.7, 15.3, frontZ - 3.3, frontZ - 0.7, biome, groundY + 7.6)
        );
        colliderTopY = groundY + 19;
      } else if (loc.type === 'cabin') {
        usesWalkInShell = true;
        const m = this.sharedArchMaterials;
        const wallThick = 0.95;
        const { interiorGroup, roofGroup } = this.addWalkInShellAndRoof(
          loc,
          group,
          groundY,
          biome,
          6.8,
          wallThick,
          2.1,
          m.timber,
          m.fenceWood,
          glassMat
        );
        const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(W, D) * 0.68, 8.2, 4), m.shingleRoof);
        roof.rotation.y = Math.PI / 4;
        roof.position.y = 10.9;
        const chimney = new THREE.Mesh(new THREE.BoxGeometry(2.8, 12, 2.8), m.stonePlinth);
        chimney.position.set(W * 0.26, 6.0, -D * 0.15);
        roofGroup.add(roof);
        group.add(chimney);

        const floorY = 0.33;
        const cFloor = new THREE.Mesh(this.sharedArchBoxGeo, m.woodFloor);
        cFloor.scale.set(W - 2.0, 0.22, D - 2.0);
        cFloor.position.set(0, 0.22, 0);
        this.registerRotatedElevatedSlab(loc.buildingX, loc.buildingZ, loc.facingRotY, -(W - 2.0) * 0.5, (W - 2.0) * 0.5, -(D - 2.0) * 0.5, (D - 2.0) * 0.5, groundY + floorY);
        const hearth = new THREE.Mesh(new THREE.BoxGeometry(5.5, 4.5, 2.4), m.stonePlinth);
        hearth.position.set(0, 2.4, D * 0.5 - 2.6);
        const mantel = new THREE.Mesh(this.sharedArchBoxGeo, m.darkWalnut);
        mantel.scale.set(5.8, 0.26, 2.6);
        mantel.position.set(0, 2.15, D * 0.5 - 2.6);
        const ember = new THREE.Mesh(this.sharedArchBoxGeo, m.fireRed);
        ember.scale.set(2.4, 1.1, 0.6);
        ember.position.set(0, 0.95, D * 0.5 - 3.6);
        const rugBorder = new THREE.Mesh(this.sharedArchBoxGeo, m.carpetBorder);
        rugBorder.scale.set(9.4, 0.08, 7.4);
        rugBorder.position.set(0, 0.34, 0);
        const rug = new THREE.Mesh(this.sharedArchBoxGeo, m.rugMat);
        rug.scale.set(8.6, 0.1, 6.6);
        rug.position.set(0, 0.35, 0);
        interiorGroup.add(cFloor, hearth, mantel, ember, rugBorder, rug);
        this.addLocalBoxCollider(loc.buildingX, loc.buildingZ, loc.facingRotY, groundY, biome, 0, D * 0.5 - 2.6, 5.6, 2.5, 4.8);

        this.addInteriorRoomTrim(interiorGroup, W, D, 6.8, wallThick, 2.1, m.fenceWood, m.artWarm);

        this.addDetailedTable(interiorGroup, loc, groundY, biome, -W * 0.22, floorY, -1.2, 3.2, 0.86, 1.75, 0, m.woodFurniture, m.fenceWood, 'four', m.fenceWood);
        this.addDetailedBed(interiorGroup, loc, groundY, biome, W * 0.25, floorY, D * 0.5 - 3.6, 2.35, 3.4, Math.PI * 0.5, m.fenceWood, m.bedSheet, m.duvetOlive);
        this.addDetailedWardrobe(interiorGroup, loc, groundY, biome, -W * 0.5 + wallThick + 0.62, floorY, 1.6, 2.2, 2.35, 0.82, -Math.PI * 0.5, m.darkWalnut, m.brassGold);
        this.addDetailedShelf(interiorGroup, loc, groundY, biome, -W * 0.5 + wallThick + 0.6, floorY, -3.2, 2.4, 2.1, 0.7, -Math.PI * 0.5, m.fenceWood, 'books');

        this.addTabletopProp(interiorGroup, 'lamp', -W * 0.22 - 0.8, floorY + 0.86, -1.2);
        this.addTabletopProp(interiorGroup, 'mug', -W * 0.22 + 0.7, floorY + 0.86, -1.2);
        this.addInteriorDividerDoor(interiorGroup, W * 0.12, D * 0.5 - 5.8, W * 0.32, 6.2, false, m.timber, m.woodFurniture, loc.facingRotY, loc.buildingX, loc.buildingZ, groundY, biome);
        this.spawnLocalPickup(loc, -W * 0.22, floorY + 0.88, -1.2, groundY, Math.abs(Math.round(loc.buildingX)) % 2 === 0 ? 'shotgun_tactical' : 'tactical_flashlight');

        this.walkableInteriors.push({
          loc,
          buildingX: loc.buildingX,
          buildingZ: loc.buildingZ,
          facingRotY: loc.facingRotY,
          halfW: W * 0.5,
          halfD: D * 0.5,
          groundY,
          wallH: 6.8,
          interiorGroup,
          roofGroup,
          lightColor: accentColor.getHex()
        });
        colliderTopY = groundY + 15;
      } else if (loc.type === 'warehouse' || loc.type === 'workshop') {
        usesWalkInShell = true;
        const m = this.sharedArchMaterials;
        const wallThick = 1.15;
        const steelMat = new THREE.MeshStandardMaterial({
          color: loc.type === 'workshop' ? 0x334155 : 0x52525b,
          roughness: 0.55,
          metalness: 0.65
        });
        const { interiorGroup, roofGroup } = this.addWalkInShellAndRoof(
          loc,
          group,
          groundY,
          biome,
          10.5,
          wallThick,
          4.2,
          steelMat,
          darkTrimMat,
          glassMat
        );
        const roof = new THREE.Mesh(new THREE.CylinderGeometry(W * 0.52, W * 0.52, D, 12, 1, false, 0, Math.PI), darkTrimMat);
        roof.rotation.x = Math.PI / 2;
        roof.rotation.z = Math.PI / 2;
        roof.scale.set(0.35, 1, 1);
        roof.position.y = 10.5;
        roofGroup.add(roof);

        const floorY = 0.33;
        const intFloor = new THREE.Mesh(new THREE.BoxGeometry(W - 2.5, 0.22, D - 2.5), m.asphaltDrive);
        intFloor.position.set(0, 0.22, 0);
        this.registerRotatedElevatedSlab(loc.buildingX, loc.buildingZ, loc.facingRotY, -(W - 2.5) * 0.5, (W - 2.5) * 0.5, -(D - 2.5) * 0.5, (D - 2.5) * 0.5, groundY + floorY);
        const crateL = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.2, 3.2), m.fenceWood);
        crateL.position.set(-W * 0.28, 1.32, 0);
        const crateR = crateL.clone();
        crateR.position.set(W * 0.28, 1.32, 0);
        interiorGroup.add(intFloor, crateL, crateR);
        this.addLocalBoxCollider(loc.buildingX, loc.buildingZ, loc.facingRotY, groundY, biome, -W * 0.28, 0, 3.2, 3.2, 2.5);
        this.addLocalBoxCollider(loc.buildingX, loc.buildingZ, loc.facingRotY, groundY, biome, W * 0.28, 0, 3.2, 3.2, 2.5);

        this.addInteriorRoomTrim(interiorGroup, W, D, 10.5, wallThick, 4.2, darkTrimMat, m.artCool);
        this.addDetailedCounter(interiorGroup, loc, groundY, biome, 0, floorY, D * 0.5 - 3.6, Math.min(13.5, W * 0.38), 1.38, 2.1, 0, m.fireRed, m.applianceSteel, 'workbench');
        this.addDetailedShelf(interiorGroup, loc, groundY, biome, -W * 0.5 + wallThick + 0.68, floorY, -2.5, 3.8, 2.6, 0.85, -Math.PI * 0.5, darkTrimMat, 'cargo');
        this.addDetailedWardrobe(interiorGroup, loc, groundY, biome, W * 0.5 - wallThick - 0.68, floorY, -2.5, 2.8, 2.6, 0.85, Math.PI * 0.5, m.fireRed, m.applianceSteel);

        this.addTabletopProp(interiorGroup, 'toolbox', -2.4, floorY + 1.38, D * 0.5 - 3.6);
        this.addTabletopProp(interiorGroup, 'laptop', 1.8, floorY + 1.38, D * 0.5 - 3.6);
        this.addTabletopProp(interiorGroup, 'radio', -W * 0.28, 2.44, 0);
        this.addInteriorDividerDoor(interiorGroup, -W * 0.24, D * 0.5 - 6.8, W * 0.35, 9.6, false, steelMat, m.fireRed, loc.facingRotY, loc.buildingX, loc.buildingZ, groundY, biome);
        this.spawnLocalPickup(loc, 0, floorY + 1.42, D * 0.5 - 3.6, groundY, loc.type === 'workshop' ? 'nitro_tank' : 'tactical_bag');
        this.spawnLocalPickup(loc, W * 0.28, 2.44, 0, groundY, 'gas_tank');

        this.walkableInteriors.push({
          loc,
          buildingX: loc.buildingX,
          buildingZ: loc.buildingZ,
          facingRotY: loc.facingRotY,
          halfW: W * 0.5,
          halfD: D * 0.5,
          groundY,
          wallH: 10.5,
          interiorGroup,
          roofGroup,
          lightColor: accentColor.getHex()
        });
        const signBoard = new THREE.Mesh(new THREE.BoxGeometry(22, 5.4, 0.8), [
          darkTrimMat,
          darkTrimMat,
          darkTrimMat,
          darkTrimMat,
          signFaceMat,
          signFaceMat
        ]);
        signBoard.position.set(0, 12.8, frontZ + 0.8);
        group.add(signBoard);
        colliderTopY = groundY + 14;
      } else if (loc.type === 'parking_garage') {
        usesWalkInShell = true;
        const m = this.sharedArchMaterials;
        const lotMarkMat = new THREE.MeshBasicMaterial({ color: 0xa89254 });
        const kioskMat = new THREE.MeshStandardMaterial({ color: 0x27272a, roughness: 0.58, metalness: 0.42 });
        const woodDeckMat = new THREE.MeshStandardMaterial({ color: 0x755436, roughness: 0.9, metalness: 0.04 });
        const woodBeamMat = new THREE.MeshStandardMaterial({ color: 0x4d3420, roughness: 0.94, metalness: 0.04 });

        // Walk-in Security Kiosk Booth with Hinged Door + Interior Desk + Key Locker + Monitors + Gas Pickups
        const kShift = loc.facingRotY ? 8 : -8;
        const boothX = loc.entryX;
        const boothZ = loc.entryZ + kShift;
        const boothLoc: AccessibleLocationDef = {
          ...loc,
          buildingX: boothX,
          buildingZ: boothZ,
          buildingW: 9.2,
          buildingD: 9.2
        };
        const boothGrp = new THREE.Group();
        boothGrp.position.set(boothX, entryY, boothZ);
        boothGrp.rotation.y = loc.facingRotY;
        const { interiorGroup: bInt, roofGroup: bRoof } = this.addWalkInShellAndRoof(
          boothLoc,
          boothGrp,
          entryY,
          biome,
          5.2,
          0.55,
          1.45,
          kioskMat,
          darkTrimMat,
          glassMat
        );
        const kFloor = new THREE.Mesh(this.sharedArchBoxGeo, m.tileFloor);
        kFloor.scale.set(8.0, 0.2, 8.0);
        kFloor.position.set(0, 0.22, 0);
        bInt.add(kFloor);
        this.registerRotatedElevatedSlab(boothLoc.buildingX, boothLoc.buildingZ, loc.facingRotY, -4.0, 4.0, -4.0, 4.0, entryY + 0.32);
        this.addDetailedTable(bInt, boothLoc, entryY, biome, 0, 0.32, 2.2, 4.8, 0.96, 1.35, 0, m.woodFurniture, darkTrimMat);
        this.addDetailedWardrobe(bInt, boothLoc, entryY, biome, -3.25, 0.32, -0.4, 1.6, 2.1, 0.72, -Math.PI * 0.5, darkTrimMat, m.applianceSteel);
        this.addTabletopProp(bInt, 'monitor', -1.2, 1.28, 2.2);
        this.addTabletopProp(bInt, 'mug', 1.4, 1.28, 2.2);
        this.spawnLocalPickup(boothLoc, 0, 1.3, 2.2, entryY, 'gas_tank');

        const kioskRoof = new THREE.Mesh(new THREE.BoxGeometry(10.2, 0.6, 10.2), neonMat);
        kioskRoof.position.set(0, 5.45, 0);
        const signBoard = new THREE.Mesh(new THREE.BoxGeometry(24, 6.0, 0.8), [
          darkTrimMat,
          darkTrimMat,
          darkTrimMat,
          darkTrimMat,
          signFaceMat,
          signFaceMat
        ]);
        signBoard.position.set(0, 9.2, 0);
        bRoof.add(kioskRoof, signBoard);
        this.scene.add(boothGrp);

        this.walkableInteriors.push({
          loc,
          buildingX: boothX,
          buildingZ: boothZ,
          facingRotY: loc.facingRotY,
          halfW: 4.6,
          halfD: 4.6,
          groundY: entryY,
          wallH: 5.2,
          interiorGroup: bInt,
          roofGroup: bRoof,
          lightColor: accentColor.getHex()
        });

        for (let bi = -3; bi <= 3; bi++) {
          const line = new THREE.Mesh(new THREE.BoxGeometry(10, 0.08, 0.45), lotMarkMat);
          line.position.set(loc.buildingX - 38, groundY + 0.22, loc.buildingZ + bi * 11);
          const lineR = line.clone();
          lineR.position.x = loc.buildingX + 38;
          this.scene.add(line, lineR);
        }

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

          for (const px of [r.minX + 2.5, rampCenterX, r.maxX - 2.5]) {
            const colH = r.maxHeight;
            const colZ = r.endZ - r.dirZ * 2.5;
            const col = new THREE.Mesh(new THREE.BoxGeometry(1.4, colH, 1.4), darkTrimMat);
            col.position.set(px, rampStartY + colH * 0.5 - 0.4, colZ);
            const midCol = new THREE.Mesh(new THREE.BoxGeometry(1.1, colH * 0.52, 1.1), woodBeamMat);
            midCol.position.set(px, rampStartY + colH * 0.26 - 0.4, rampCenterZ);
            this.scene.add(col, midCol);

            this.addBoxCollider({
              minX: px - 0.72,
              maxX: px + 0.72,
              minZ: colZ - 0.72,
              maxZ: colZ + 0.72,
              biome,
              minY: rampStartY - 0.5,
              topY: rampStartY + colH * 0.76
            });
            this.addBoxCollider({
              minX: px - 0.58,
              maxX: px + 0.58,
              minZ: rampCenterZ - 0.58,
              maxZ: rampCenterZ + 0.58,
              biome,
              minY: rampStartY - 0.5,
              topY: rampStartY + colH * 0.34
            });
          }

          const lipStrip = new THREE.Mesh(new THREE.BoxGeometry(rampW, 0.4, 1.2), neonMat);
          lipStrip.position.set(rampCenterX, rampStartY + r.maxHeight + 0.05, r.endZ - r.dirZ * 0.6);

          this.scene.add(rampMesh, railL, railR, lipStrip);
        }
        colliderTopY = groundY + 6;
      } else if (loc.type === 'nightclub') {
        usesWalkInShell = true;
        const m = this.sharedArchMaterials;
        const wallThick = 1.15;
        const clubMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.35, metalness: 0.7 });
        const clubH = 12.5;
        const { interiorGroup, roofGroup } = this.addWalkInShellAndRoof(
          loc,
          group,
          groundY,
          biome,
          clubH,
          wallThick,
          3.1,
          clubMat,
          darkTrimMat,
          glassMat
        );
        const roofTrim = new THREE.Mesh(new THREE.BoxGeometry(W + 2, 1.1, D + 2), neonMat);
        roofTrim.position.y = clubH + 0.4;
        const marquee = new THREE.Mesh(new THREE.BoxGeometry(20, 1.4, 7), darkTrimMat);
        marquee.position.set(0, 5.2, frontZ - 3.4);
        for (const fx of [-W * 0.35, -W * 0.18, W * 0.18, W * 0.35]) {
          const fin = new THREE.Mesh(new THREE.BoxGeometry(0.6, 11.2, 0.8), neonMat);
          fin.position.set(fx, 6.0, frontZ - 0.25);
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
        signBoard.position.set(0, 15.8, frontZ + 0.8);
        roofGroup.add(roofTrim);
        group.add(marquee, signBoard);

        const floorY = 0.37;
        const cFloor = new THREE.Mesh(this.sharedArchBoxGeo, clubMat);
        cFloor.scale.set(W - 2.4, 0.26, D - 2.4);
        cFloor.position.set(0, 0.24, 0);
        interiorGroup.add(cFloor);
        this.registerRotatedElevatedSlab(loc.buildingX, loc.buildingZ, loc.facingRotY, -(W - 2.4) * 0.5, (W - 2.4) * 0.5, -(D - 2.4) * 0.5, (D - 2.4) * 0.5, groundY + floorY);
        const danceColors = [0xec4899, 0x06b6d4, 0xa855f7, 0xf59e0b];
        for (let tx = -1; tx <= 1; tx++) {
          for (let tz = -1; tz <= 1; tz++) {
            const tile = new THREE.Mesh(
              new THREE.BoxGeometry(3.4, 0.32, 3.4),
              new THREE.MeshBasicMaterial({ color: danceColors[Math.abs(tx + tz) % danceColors.length] })
            );
            tile.position.set(tx * 3.8, 0.26, tz * 3.8);
            interiorGroup.add(tile);
          }
        }
        this.addInteriorRoomTrim(interiorGroup, W, D, clubH, wallThick, 3.1, darkTrimMat, m.artCool);
        this.addDetailedCounter(interiorGroup, loc, groundY, biome, 0, floorY, D * 0.5 - 4.2, 9.0, 1.44, 2.1, 0, darkTrimMat, neonMat, 'bar');
        this.addDetailedCounter(interiorGroup, loc, groundY, biome, -W * 0.28, floorY, -2.5, 6.8, 1.26, 1.6, 0, darkTrimMat, m.limestone, 'bar');
        this.addDetailedSofa(interiorGroup, loc, groundY, biome, W * 0.28, floorY, -1.6, 4.4, 1.35, 0, m.leatherSofa, m.darkWalnut, m.artWarm);
        this.addDetailedTable(interiorGroup, loc, groundY, biome, W * 0.28, floorY, -3.7, 2.8, 0.62, 1.3, 0, m.darkWalnut, m.brassGold);

        for (const sx of [-6.0, 6.0]) {
          const spk = new THREE.Mesh(this.sharedArchBoxGeo, darkTrimMat);
          spk.scale.set(1.8, 4.2, 1.8);
          spk.position.set(sx, floorY + 2.1, D * 0.5 - 4.2);
          interiorGroup.add(spk);
          this.addLocalBoxCollider(loc.buildingX, loc.buildingZ, loc.facingRotY, groundY, biome, sx, D * 0.5 - 4.2, 1.85, 1.85, floorY + 4.3);
        }

        this.addTabletopProp(interiorGroup, 'laptop', 0, floorY + 1.44, D * 0.5 - 4.2);
        this.addTabletopProp(interiorGroup, 'bottles', -W * 0.28 - 1.2, floorY + 1.26, -2.5);
        this.addTabletopProp(interiorGroup, 'mug', -W * 0.28 + 1.4, floorY + 1.26, -2.5);
        this.addInteriorDividerDoor(interiorGroup, W * 0.26, D * 0.5 - 6.5, W * 0.35, clubH - 0.8, false, clubMat, neonMat, loc.facingRotY, loc.buildingX, loc.buildingZ, groundY, biome);
        this.spawnLocalPickup(loc, -W * 0.28, floorY + 1.3, -2.5, groundY, 'silencer_kit');
        this.spawnLocalPickup(loc, 0, floorY + 1.48, D * 0.5 - 4.2, groundY, 'smg_compact');

        this.walkableInteriors.push({
          loc,
          buildingX: loc.buildingX,
          buildingZ: loc.buildingZ,
          facingRotY: loc.facingRotY,
          halfW: W * 0.5,
          halfD: D * 0.5,
          groundY,
          wallH: clubH,
          interiorGroup,
          roofGroup,
          lightColor: accentColor.getHex()
        });
        colliderTopY = groundY + 15;
      } else {
        // BUNKER - Full Walk-In Armored Facility with Blast Doors, Armory Door, Tactical Console, Weapon Rack & Crates
        usesWalkInShell = true;
        const m = this.sharedArchMaterials;
        const wallThick = 1.35;
        const concreteMat = new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.92, metalness: 0.15 });
        const bunkerH = 8.5;
        const { interiorGroup, roofGroup } = this.addWalkInShellAndRoof(
          loc,
          group,
          groundY,
          biome,
          bunkerH,
          wallThick,
          3.2,
          concreteMat,
          darkTrimMat,
          glassMat
        );
        const slopeCap = new THREE.Mesh(new THREE.CylinderGeometry(W * 0.45, W * 0.62, 5.5, 4), concreteMat);
        slopeCap.rotation.y = Math.PI / 4;
        slopeCap.position.y = 11;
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
        roofGroup.add(slopeCap, antenna, beacon);
        group.add(signBoard);

        const floorY = 0.38;
        const bFloor = new THREE.Mesh(this.sharedArchBoxGeo, m.asphaltDrive);
        bFloor.scale.set(W - 2.8, 0.28, D - 2.8);
        bFloor.position.set(0, 0.24, 0);
        this.registerRotatedElevatedSlab(loc.buildingX, loc.buildingZ, loc.facingRotY, -(W - 2.8) * 0.5, (W - 2.8) * 0.5, -(D - 2.8) * 0.5, (D - 2.8) * 0.5, groundY + floorY);
        const crateStack = new THREE.Mesh(this.sharedArchBoxGeo, m.duvetOlive);
        crateStack.scale.set(3.4, 2.0, 2.8);
        crateStack.position.set(-W * 0.28, floorY + 1.0, D * 0.5 - 4.0);
        interiorGroup.add(bFloor, crateStack);
        this.addLocalBoxCollider(loc.buildingX, loc.buildingZ, loc.facingRotY, groundY, biome, -W * 0.28, D * 0.5 - 4.0, 3.4, 2.8, floorY + 2.2);

        this.addInteriorRoomTrim(interiorGroup, W, D, bunkerH, wallThick, 3.2, darkTrimMat, m.artCool);
        this.addDetailedTable(interiorGroup, loc, groundY, biome, 0, floorY, 0, 6.4, 1.22, 3.0, 0, darkTrimMat, m.darkSteel, 'sides_z', m.duvetOlive);
        this.addDetailedShelf(interiorGroup, loc, groundY, biome, W * 0.24, floorY, D * 0.5 - 3.6, 5.2, 2.5, 1.15, 0, darkTrimMat, 'armory');
        this.addDetailedWardrobe(interiorGroup, loc, groundY, biome, -W * 0.5 + wallThick + 0.68, floorY, -1.5, 2.4, 2.5, 0.85, -Math.PI * 0.5, m.duvetOlive, darkTrimMat);
        this.addDetailedBed(interiorGroup, loc, groundY, biome, W * 0.5 - wallThick - 1.5, floorY, -2.5, 1.8, 3.2, Math.PI * 0.5, m.darkSteel, m.bedSheet, m.duvetOlive);

        this.addTabletopProp(interiorGroup, 'monitor', -1.8, floorY + 1.22, 0);
        this.addTabletopProp(interiorGroup, 'laptop', 1.6, floorY + 1.22, 0);
        this.addTabletopProp(interiorGroup, 'radio', 0, floorY + 1.22, 0.6);
        this.addTabletopProp(interiorGroup, 'medkit', -W * 0.28, floorY + 2.0, D * 0.5 - 4.0);
        this.addInteriorDividerDoor(interiorGroup, W * 0.24, D * 0.5 - 6.8, W * 0.36, bunkerH - 0.8, false, concreteMat, darkTrimMat, loc.facingRotY, loc.buildingX, loc.buildingZ, groundY, biome);
        this.spawnLocalPickup(loc, 0, floorY + 1.26, -0.5, groundY, 'carbine_rifle');
        this.spawnLocalPickup(loc, -W * 0.28, floorY + 2.02, D * 0.5 - 4.0, groundY, 'tactical_bag');
        this.spawnLocalPickup(loc, W * 0.24, floorY + 0.12, -2.5, groundY, 'ammo_box');

        this.walkableInteriors.push({
          loc,
          buildingX: loc.buildingX,
          buildingZ: loc.buildingZ,
          facingRotY: loc.facingRotY,
          halfW: W * 0.5,
          halfD: D * 0.5,
          groundY,
          wallH: bunkerH,
          interiorGroup,
          roofGroup,
          lightColor: accentColor.getHex()
        });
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

      // Register building footprint in spatial collider grid (walk-in shells & destructible register per-wall colliders!)
      if (!loc.destructible && !usesWalkInShell) {
        this.addBoxCollider({
          minX: loc.buildingX - loc.buildingW / 2,
          maxX: loc.buildingX + loc.buildingW / 2,
          minZ: loc.buildingZ - loc.buildingD / 2,
          maxZ: loc.buildingZ + loc.buildingD / 2,
          biome,
          topY: colliderTopY
        });
      }

      // Entrance Ring + Subtle Beacon (Houses use a tasteful doormat pad without tall sky light pillars!)
      const isHouse = loc.type === 'house';
      const ringRadiusInner = isHouse ? 2.1 : 4.4;
      const ringRadiusOuter = isHouse ? 2.75 : 5.6;
      const ringMat = new THREE.MeshBasicMaterial({
        color: accentColor,
        transparent: true,
        opacity: isHouse ? 0.45 : 0.85,
        side: THREE.DoubleSide
      });
      const ringMesh = new THREE.Mesh(new THREE.RingGeometry(ringRadiusInner, ringRadiusOuter, isHouse ? 18 : 28), ringMat);
      ringMesh.rotation.x = -Math.PI / 2;
      ringMesh.position.set(loc.entryX, entryY + 0.16, loc.entryZ);
      this.scene.add(ringMesh);

      const innerPad = new THREE.Mesh(
        new THREE.CircleGeometry(ringRadiusInner - 0.15, isHouse ? 16 : 24),
        new THREE.MeshBasicMaterial({ color: accentColor, transparent: true, opacity: isHouse ? 0.12 : 0.18 })
      );
      innerPad.rotation.x = -Math.PI / 2;
      innerPad.position.set(loc.entryX, entryY + 0.12, loc.entryZ);
      this.scene.add(innerPad);

      const pillarMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(1.1, 2.8, 18, 14, 1, true),
        new THREE.MeshBasicMaterial({
          color: accentColor,
          transparent: true,
          opacity: isHouse ? 0 : 0.16,
          side: THREE.DoubleSide,
          depthWrite: false
        })
      );
      pillarMesh.visible = !isHouse;
      pillarMesh.position.set(loc.entryX, entryY + 9, loc.entryZ);
      if (!isHouse) {
        this.scene.add(pillarMesh);
      }

      this.locationMarkers.push({ loc, ringMesh, pillarMesh, baseY: entryY });
    }
  }

  private buildSportsCar(
    bodyColor: string,
    neonColor: string,
    neonEnabled: boolean,
    bindPlayerRefs = true,
    isDroppedCar = false,
    visualOverride?: VehicleVisualSpec
  ): THREE.Group {
    const car = new THREE.Group();
    const spec: VehicleVisualSpec = visualOverride
      ? visualOverride
      : bindPlayerRefs || isDroppedCar
      ? {
          ...extractVehicleVisualSpec(this.carConfig),
          color: bodyColor,
          neonColor,
          neonEnabled
        }
      : {
          color: bodyColor,
          neonColor,
          neonEnabled,
          paintFinish: 'gloss',
          spoilerStyle: 'street',
          vinylPattern: 'none',
          vinylColor: '#f8fafc',
          decalId: 'none',
          decalColor: '#f8fafc',
          customTag: '',
          wheelFinish: 'gold'
        };

    const maxAniso = this.renderer?.capabilities?.getMaxAnisotropy?.() ?? 4;
    const bodyMat = createBodyPaintMaterial(bodyColor, spec.paintFinish ?? 'gloss', maxAniso);

    // Segmented chassis for dynamic crumpling:
    // 1. Central cabin/chassis base
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.58, 1.85), bodyMat);
    chassis.position.set(0, 0.52, -0.05);
    car.add(chassis);

    // 2. Front Hood / Nose (folds upward and crumbles backward)
    const hood = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.54, 1.45), bodyMat);
    hood.position.set(0, 0.5, 1.48);
    car.add(hood);

    // 3. Rear Bumper (compresses forward on rear-end impact)
    const rearBumper = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.54, 1.15), bodyMat);
    rearBumper.position.set(0, 0.5, -1.65);
    car.add(rearBumper);

    // Procedural Hood & Side Vinyl / Decal overlays attached directly to deformable panels
    const hoodLiveryTex = createHoodLiveryTexture(spec, maxAniso);
    if (hoodLiveryTex) {
      const hoodDecalMat = new THREE.MeshStandardMaterial({
        map: hoodLiveryTex,
        transparent: true,
        alphaTest: 0.04,
        roughness: spec.vinylPattern === 'carbon_hood' ? 0.35 : 0.28,
        metalness: spec.vinylPattern === 'carbon_hood' ? 0.28 : 0.15,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1
      });
      const hoodOverlay = new THREE.Mesh(new THREE.PlaneGeometry(2.04, 1.38), hoodDecalMat);
      hoodOverlay.rotation.x = -Math.PI / 2;
      hoodOverlay.position.set(0, 0.273, 0);
      hood.add(hoodOverlay);
    }

    const sideLiveryTex = createSideLiveryTexture(spec, maxAniso);
    if (sideLiveryTex) {
      const sideDecalMat = new THREE.MeshStandardMaterial({
        map: sideLiveryTex,
        transparent: true,
        alphaTest: 0.04,
        roughness: 0.32,
        metalness: 0.18,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1
      });
      const sideGeo = new THREE.PlaneGeometry(3.85, 0.48);
      const sideL = new THREE.Mesh(sideGeo, sideDecalMat);
      sideL.position.set(-1.081, -0.01, 0.05);
      sideL.rotation.y = -Math.PI / 2;
      const sideR = new THREE.Mesh(sideGeo, sideDecalMat);
      sideR.position.set(1.081, -0.01, 0.05);
      sideR.rotation.y = Math.PI / 2;
      chassis.add(sideL, sideR);
    }

    if (spec.vinylPattern === 'racing_stripes' || spec.vinylPattern === 'circuit_num') {
      const stripeCol = new THREE.Color(spec.vinylColor || '#f8fafc');
      const stripeMat = new THREE.MeshStandardMaterial({ color: stripeCol, roughness: 0.22, metalness: 0.25 });
      const stripeL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.02, 4.35), stripeMat);
      stripeL.position.set(-0.14, 0.805, 0);
      const stripeR = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.02, 4.35), stripeMat);
      stripeR.position.set(0.14, 0.805, 0);
      car.add(stripeL, stripeR);
    }

    const cabin = new THREE.Mesh(
      new THREE.BoxGeometry(1.68, 0.54, 2.3),
      new THREE.MeshPhysicalMaterial({
        color: 0x111827,
        metalness: 0.85,
        roughness: 0.08,
        clearcoat: 1.0
      })
    );
    cabin.position.set(0, 0.98, -0.2);
    car.add(cabin);

    const spoilerAssembly = buildCustomSpoilerAssembly(
      spec.spoilerStyle ?? 'street',
      bodyColor,
      spec.vinylColor || '#b3893b'
    );
    car.add(spoilerAssembly.group);
    const { wing, postL, postR } = spoilerAssembly;

    const hlMatL = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const hlMatR = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const hlL = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.16, 0.12), hlMatL);
    hlL.position.set(-0.75, 0.54, 2.24);
    const hlR = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.16, 0.12), hlMatR);
    hlR.position.set(0.75, 0.54, 2.24);
    car.add(hlL, hlR);

    let headGlow: THREE.PointLight | null = null;
    if (bindPlayerRefs) {
      headGlow = new THREE.PointLight(0xe0f2fe, 2.2, 32);
      headGlow.position.set(0, 0.85, 3.8);
      car.add(headGlow);
      this.playerHeadGlow = headGlow;
    }

    const tlGeo = new THREE.BoxGeometry(0.55, 0.14, 0.08);
    const tlMatL = new THREE.MeshStandardMaterial({ color: 0xff2233, emissive: 0xff1122, emissiveIntensity: 0.9 });
    const tlMatR = new THREE.MeshStandardMaterial({ color: 0xff2233, emissive: 0xff1122, emissiveIntensity: 0.9 });
    if (bindPlayerRefs) {
      this.brakeLights.push(tlMatL, tlMatR);
    }

    const tlL = new THREE.Mesh(tlGeo, tlMatL);
    tlL.position.set(-0.7, 0.6, -2.24);
    const tlR = new THREE.Mesh(tlGeo, tlMatR);
    tlR.position.set(0.7, 0.6, -2.24);
    car.add(tlL, tlR);

    const wFL = this.createWheelGroup(spec.wheelFinish);
    wFL.position.set(-1.12, 0.36, 1.35);
    const wFR = this.createWheelGroup(spec.wheelFinish);
    wFR.position.set(1.12, 0.36, 1.35);
    const wRL = this.createWheelGroup(spec.wheelFinish);
    wRL.position.set(-1.12, 0.36, -1.35);
    const wRR = this.createWheelGroup(spec.wheelFinish);
    wRR.position.set(1.12, 0.36, -1.35);
    car.add(wFL, wFR, wRL, wRR);
    if (bindPlayerRefs) {
      this.frontLeftWheel = wFL;
      this.frontRightWheel = wFR;
      this.rearLeftWheel = wRL;
      this.rearRightWheel = wRR;
    }

    if (neonEnabled) {
      if (bindPlayerRefs) {
        const ugLight = new THREE.PointLight(new THREE.Color(neonColor), 2.8, 10);
        ugLight.position.set(0, 0.2, 0);
        car.add(ugLight);
        this.underglowLight = ugLight;
      }

      const ugMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(neonColor), transparent: true, opacity: 0.72 });
      const ugMesh = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 4.1), ugMat);
      ugMesh.rotation.x = -Math.PI / 2;
      ugMesh.position.y = 0.08;
      car.add(ugMesh);
      if (bindPlayerRefs) {
        this.underglowMesh = ugMesh;
      }
    }

    if (bindPlayerRefs) {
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
    }

    const deformable = {
      hood,
      chassis,
      rearBumper,
      cabin,
      wing,
      postL,
      postR,
      hlL,
      hlR,
      tlL,
      tlR,
      hlMatL,
      hlMatR,
      tlMatL,
      tlMatR,
      headGlow
    };
    if (bindPlayerRefs) {
      this.carDeformableParts = deformable;
    } else if (isDroppedCar) {
      this.droppedCarDeformableParts = deformable;
    }

    return car;
  }

  private createWheelGroup(wheelFinish?: WheelFinishId): THREE.Group {
    const wg = new THREE.Group();
    const tire = new THREE.Mesh(
      new THREE.CylinderGeometry(0.36, 0.36, 0.32, 16),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.78 })
    );
    tire.rotation.z = Math.PI / 2;
    const rimProps = getWheelRimMaterialProps(wheelFinish ?? 'gold');
    const rim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.24, 0.34, 10),
      new THREE.MeshStandardMaterial(rimProps)
    );
    rim.rotation.z = Math.PI / 2;
    wg.add(tire, rim);
    return wg;
  }

  private buildMotorcycle(
    bodyColor: string,
    accentColor: string,
    bindPlayerRefs = true,
    isDroppedMoto = false
  ): THREE.Group {
    const moto = new THREE.Group();
    const spec = bindPlayerRefs || isDroppedMoto ? extractVehicleVisualSpec(this.carConfig) : null;
    const frameMat = createBodyPaintMaterial(
      bodyColor,
      spec?.paintFinish ?? 'gloss',
      this.renderer?.capabilities?.getMaxAnisotropy?.() ?? 4
    );
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5, metalness: 0.4 });
    const rimProps = getWheelRimMaterialProps(spec?.wheelFinish ?? 'gold');
    const rimMat = new THREE.MeshStandardMaterial(
      spec ? rimProps : { color: new THREE.Color(accentColor), metalness: 0.8, roughness: 0.2 }
    );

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
    if (bindPlayerRefs) this.motoWheels.push(rearWheel);
    moto.add(rearWheel);

    // Front Fork + Front Wheel (rotates with steer, bends and crunches back in crashes)
    const forkGroup = new THREE.Group();
    forkGroup.position.set(0, 0.34, 0.85);
    const frontWheel = createMotoWheel();
    if (bindPlayerRefs) this.motoWheels.push(frontWheel);
    const forkTubeL = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.72, 8), darkMat);
    forkTubeL.position.set(-0.11, 0.34, -0.06);
    forkTubeL.rotation.x = -0.28;
    const forkTubeR = forkTubeL.clone();
    forkTubeR.position.x = 0.11;
    const handleBar = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.05, 0.05), darkMat);
    handleBar.position.set(0, 0.68, -0.14);
    const hlMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    const headlight = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.16, 0.14), hlMat);
    headlight.position.set(0, 0.54, 0.05);
    forkGroup.add(frontWheel, forkTubeL, forkTubeR, handleBar, headlight);
    if (bindPlayerRefs) this.motoFrontFork = forkGroup;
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

    if (bindPlayerRefs) {
      // Realistic Sculpted Motorcycle Rider leaning forward (styled by characterConfig)
      const ch = this.characterConfig;
      const jacketMat = createCharacterFabricMaterial(ch.jacketColor, ch.jacketFinish ?? 'leather');
      const riderPantsMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(ch.pantsColor), roughness: 0.78 });
      const gearAccentHex = ch.accentColor || '#38bdf8';
      const gloveMat = new THREE.MeshStandardMaterial({
        color: ch.gloves === 'none' ? new THREE.Color(ch.skinTone) : 0x18181b,
        roughness: 0.55
      });
      const bootMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(ch.shoeColor), roughness: 0.42 });

      const riderGroup = new THREE.Group();
      const pelvisM = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.14, 0.14, 10), riderPantsMat);
      pelvisM.scale.set(1.15, 1, 0.8);
      pelvisM.position.set(0, 0.84, -0.22);

      const torsoLower = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.14, 0.22, 10), jacketMat);
      torsoLower.scale.set(1.15, 1, 0.78);
      torsoLower.position.set(0, 0.99, -0.14);
      torsoLower.rotation.x = 0.44;

      const torsoChest = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.16, 0.28, 12), jacketMat);
      torsoChest.scale.set(1.18, 1, 0.74);
      torsoChest.position.set(0, 1.19, -0.02);
      torsoChest.rotation.x = 0.52;

      const neckM = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.065, 0.09, 8), gloveMat);
      neckM.position.set(0, 1.35, 0.08);
      neckM.rotation.x = 0.25;

      const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.175, 14, 12), frameMat);
      helmet.scale.set(0.94, 1.02, 1.1);
      helmet.position.set(0, 1.48, 0.14);
      const chinGuard = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.09, 0.11, 10), frameMat);
      chinGuard.position.set(0, 1.39, 0.2);
      chinGuard.rotation.x = 0.35;
      const visor = new THREE.Mesh(
        new THREE.CylinderGeometry(0.165, 0.165, 0.085, 12, 1, false, -0.85, 1.7),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(gearAccentHex) })
      );
      visor.position.set(0, 1.48, 0.16);

      const skinMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(ch.skinTone), roughness: 0.58 });
      const motoArmMat = ch.jacketStyle === 'tank_top' ? skinMat : jacketMat;
      // Sculpted bent rider arms gripping handlebars
      const makeRiderArm = (side: -1 | 1) => {
        const armGrp = new THREE.Group();
        const deltoid = new THREE.Mesh(new THREE.SphereGeometry(0.072, 8, 8), motoArmMat);
        deltoid.position.set(side * 0.23, 1.26, 0.05);
        const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.052, 0.27, 8), motoArmMat);
        upperArm.position.set(side * 0.25, 1.14, 0.15);
        upperArm.rotation.set(-0.78, 0, -side * 0.12);
        const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.038, 0.26, 8), motoArmMat);
        forearm.position.set(side * 0.26, 1.03, 0.34);
        forearm.rotation.set(-1.35, 0, -side * 0.08);
        const glove = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), gloveMat);
        glove.scale.set(1, 0.85, 1.25);
        glove.position.set(side * 0.27, 0.99, 0.47);
        armGrp.add(deltoid, upperArm, forearm, glove);
        return armGrp;
      };

      // Sculpted thighs, knees, shins & riding boots
      const makeRiderLeg = (side: -1 | 1) => {
        const legGrp = new THREE.Group();
        const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.066, 0.36, 8), riderPantsMat);
        thigh.position.set(side * 0.2, 0.72, -0.06);
        thigh.rotation.set(-0.92, side * 0.18, 0);
        const knee = new THREE.Mesh(new THREE.SphereGeometry(0.064, 8, 8), riderPantsMat);
        knee.position.set(side * 0.23, 0.59, 0.08);
        const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.046, 0.34, 8), riderPantsMat);
        shin.position.set(side * 0.22, 0.44, -0.01);
        shin.rotation.set(0.42, 0, 0);
        const boot = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.055, 0.2, 8), bootMat);
        boot.rotation.x = Math.PI * 0.5;
        boot.position.set(side * 0.22, 0.29, -0.02);
        legGrp.add(thigh, knee, shin, boot);
        return legGrp;
      };

      riderGroup.add(
        pelvisM,
        torsoLower,
        torsoChest,
        neckM,
        helmet,
        chinGuard,
        visor,
        makeRiderArm(-1),
        makeRiderArm(1),
        makeRiderLeg(-1),
        makeRiderLeg(1)
      );
      moto.add(riderGroup);
    }

    const deformable = {
      forkGroup,
      handleBar,
      headlight,
      tank,
      tail,
      exhaust,
      hlMat
    };
    if (bindPlayerRefs) {
      this.motoDeformableParts = deformable;
    } else if (isDroppedMoto) {
      this.droppedMotoDeformableParts = deformable;
    }

    return moto;
  }

  // Dynamic Vehicle Deformation Logic (Applies to Car and Motorcycle only)
  private applyCarDeformationToParts(
    parts: NonNullable<typeof this.carDeformableParts>,
    dmg: typeof this.vehicleDamage
  ) {
    // 1. Front crumple & accordion folding
    parts.hood.scale.set(
      1 - (dmg.leftCrunch + dmg.rightCrunch) * 0.08,
      1 + dmg.frontCrunch * 0.28,
      Math.max(0.35, 1 - dmg.frontCrunch * 0.42)
    );
    parts.hood.position.z = 1.48 - dmg.frontCrunch * 0.35;
    parts.hood.position.y = 0.5 + dmg.hoodBend * 0.22;
    parts.hood.rotation.x = -dmg.hoodBend * 0.42;

    // Headlights push inward/shatter
    parts.hlL.position.z = 2.24 - dmg.frontCrunch * 0.38 - dmg.leftCrunch * 0.12;
    parts.hlR.position.z = 2.24 - dmg.frontCrunch * 0.38 - dmg.rightCrunch * 0.12;
    parts.hlL.rotation.y = dmg.leftCrunch * 0.32 - dmg.frontCrunch * 0.14;
    parts.hlR.rotation.y = -dmg.rightCrunch * 0.32 + dmg.frontCrunch * 0.14;
    parts.hlL.rotation.x = dmg.hoodBend * 0.28;
    parts.hlR.rotation.x = dmg.hoodBend * 0.28;

    if (dmg.hlLBroken) {
      parts.hlMatL.color.setHex(0x334155);
    } else {
      parts.hlMatL.color.setHex(0xffffff);
    }
    if (dmg.hlRBroken) {
      parts.hlMatR.color.setHex(0x334155);
    } else {
      parts.hlMatR.color.setHex(0xffffff);
    }
    if (parts.headGlow) {
      if (dmg.hlLBroken && dmg.hlRBroken) {
        parts.headGlow.intensity = 0.2;
      } else if (dmg.hlLBroken || dmg.hlRBroken) {
        parts.headGlow.intensity = 1.1;
      } else {
        parts.headGlow.intensity = 2.2;
      }
    }

    // 2. Rear bumper compression & taillights
    parts.rearBumper.scale.set(
      1 - (dmg.leftCrunch + dmg.rightCrunch) * 0.06,
      1 + dmg.rearCrunch * 0.18,
      Math.max(0.4, 1 - dmg.rearCrunch * 0.38)
    );
    parts.rearBumper.position.z = -1.65 + dmg.rearCrunch * 0.3;
    parts.tlL.position.z = -2.24 + dmg.rearCrunch * 0.32;
    parts.tlR.position.z = -2.24 + dmg.rearCrunch * 0.32;

    if (dmg.tlLBroken) {
      parts.tlMatL.color.setHex(0x450a0a);
      parts.tlMatL.emissiveIntensity = 0.05;
    } else {
      parts.tlMatL.color.setHex(0xff2233);
      parts.tlMatL.emissiveIntensity = 0.9;
    }
    if (dmg.tlRBroken) {
      parts.tlMatR.color.setHex(0x450a0a);
      parts.tlMatR.emissiveIntensity = 0.05;
    } else {
      parts.tlMatR.color.setHex(0xff2233);
      parts.tlMatR.emissiveIntensity = 0.9;
    }

    // 3. Side denting on central chassis & cabin
    parts.chassis.scale.set(
      Math.max(0.7, 1 - (dmg.leftCrunch + dmg.rightCrunch) * 0.08),
      1,
      1
    );
    parts.chassis.position.x = (dmg.leftCrunch - dmg.rightCrunch) * 0.08;
    parts.cabin.rotation.z = (dmg.leftCrunch - dmg.rightCrunch) * 0.06;

    // 4. Rear spoiler twist, droop and tear
    parts.wing.rotation.x = dmg.rearCrunch * 0.35 - dmg.wingTear * 0.2;
    parts.wing.rotation.z = dmg.wingTear * 0.45;
    parts.wing.position.y = 1.2 - dmg.wingTear * 0.18;
    parts.wing.position.x = dmg.wingTear * 0.1;
    parts.postL.scale.y = Math.max(0.4, 1 - dmg.wingTear * 0.35);
    parts.postR.rotation.z = -dmg.wingTear * 0.3;
  }

  private applyMotoDeformationToParts(
    parts: NonNullable<typeof this.motoDeformableParts>,
    dmg: typeof this.vehicleDamage
  ) {
    // 1. Front fork bending backwards & twisting
    parts.forkGroup.rotation.x = -dmg.forkBend * 0.42;
    parts.forkGroup.position.z = 0.85 - dmg.forkBend * 0.24;
    parts.forkGroup.position.y = 0.34 + dmg.forkBend * 0.08;

    // 2. Handlebars twisted down and crooked
    parts.handleBar.rotation.z = dmg.handlebarTwist * 0.46;
    parts.handleBar.rotation.y = dmg.handlebarTwist * 0.28;
    parts.handleBar.position.y = 0.68 - Math.abs(dmg.handlebarTwist) * 0.06;

    // 3. Headlight cracked / angled
    if (dmg.hlLBroken || dmg.forkBend > 0.35) {
      parts.hlMat.color.setHex(0x475569);
      parts.headlight.rotation.x = dmg.forkBend * 0.52;
      parts.headlight.position.y = 0.54 - dmg.forkBend * 0.06;
    } else {
      parts.hlMat.color.setHex(0xfef08a);
      parts.headlight.rotation.x = 0;
      parts.headlight.position.y = 0.54;
    }

    // 4. Fuel tank dent
    parts.tank.scale.set(
      Math.max(0.65, 1 - dmg.tankDent * 0.22),
      Math.max(0.7, 1 - dmg.tankDent * 0.14),
      1
    );
    parts.tank.position.x = (dmg.leftCrunch - dmg.rightCrunch) * 0.06;
    parts.tank.rotation.z = (dmg.leftCrunch - dmg.rightCrunch) * 0.16;

    // 5. Exhaust sag down to asphalt
    parts.exhaust.rotation.x = Math.PI / 2 - 0.12 + dmg.exhaustSag * 0.48;
    parts.exhaust.position.y = 0.36 - dmg.exhaustSag * 0.18;
    parts.exhaust.position.x = 0.22 + dmg.exhaustSag * 0.08;
  }

  public applyVehicleDeformation() {
    if (this.carDeformableParts) {
      this.applyCarDeformationToParts(this.carDeformableParts, this.vehicleDamage);
    }
    if (this.droppedCarDeformableParts) {
      this.applyCarDeformationToParts(this.droppedCarDeformableParts, this.vehicleDamage);
    }
    if (this.motoDeformableParts) {
      this.applyMotoDeformationToParts(this.motoDeformableParts, this.vehicleDamage);
    }
    if (this.droppedMotoDeformableParts) {
      this.applyMotoDeformationToParts(this.droppedMotoDeformableParts, this.vehicleDamage);
    }
  }

  public applyVehicleImpactDeformation(speedKmh: number, normalX: number, normalZ: number) {
    if (this.locomotionMode !== 'car' && this.locomotionMode !== 'motorcycle') {
      return; // Strictly no vehicle deformation on pedestrian, bike or skateboard
    }

    const intensity = Math.min(1.0, Math.max(0.12, (speedKmh - 12) / 88));

    // Vehicle orientation relative to collision normal
    const fwdX = Math.sin(this.heading);
    const fwdZ = Math.cos(this.heading);
    const rightX = Math.cos(this.heading);
    const rightZ = -Math.sin(this.heading);

    // Obstacle incoming direction = -normal
    const inX = -normalX;
    const inZ = -normalZ;
    const dotFwd = inX * fwdX + inZ * fwdZ;
    const dotRight = inX * rightX + inZ * rightZ;

    if (dotFwd > 0.25) {
      // Frontal collision
      this.vehicleDamage.frontCrunch = Math.min(1.0, this.vehicleDamage.frontCrunch + intensity * 0.65);
      this.vehicleDamage.hoodBend = Math.min(1.0, this.vehicleDamage.hoodBend + intensity * 0.75);
      this.vehicleDamage.forkBend = Math.min(1.0, this.vehicleDamage.forkBend + intensity * 0.72);
      this.vehicleDamage.handlebarTwist = Math.min(1.0, this.vehicleDamage.handlebarTwist + (dotRight > 0 ? 1 : -1) * intensity * 0.65);
      if (dotRight < 0.1 || Math.random() > 0.35) this.vehicleDamage.hlLBroken = true;
      if (dotRight > -0.1 || Math.random() > 0.35) this.vehicleDamage.hlRBroken = true;
    } else if (dotFwd < -0.25) {
      // Rear collision
      this.vehicleDamage.rearCrunch = Math.min(1.0, this.vehicleDamage.rearCrunch + intensity * 0.6);
      this.vehicleDamage.wingTear = Math.min(1.0, this.vehicleDamage.wingTear + intensity * 0.8);
      this.vehicleDamage.exhaustSag = Math.min(1.0, this.vehicleDamage.exhaustSag + intensity * 0.72);
      if (dotRight < 0.1 || Math.random() > 0.35) this.vehicleDamage.tlLBroken = true;
      if (dotRight > -0.1 || Math.random() > 0.35) this.vehicleDamage.tlRBroken = true;
    }

    if (dotRight > 0.2) {
      // Right side impact
      this.vehicleDamage.rightCrunch = Math.min(1.0, this.vehicleDamage.rightCrunch + intensity * 0.58);
      this.vehicleDamage.tankDent = Math.min(1.0, this.vehicleDamage.tankDent + intensity * 0.65);
      this.vehicleDamage.exhaustSag = Math.min(1.0, this.vehicleDamage.exhaustSag + intensity * 0.65);
      this.vehicleDamage.wingTear = Math.min(1.0, this.vehicleDamage.wingTear + intensity * 0.45);
    } else if (dotRight < -0.2) {
      // Left side impact
      this.vehicleDamage.leftCrunch = Math.min(1.0, this.vehicleDamage.leftCrunch + intensity * 0.58);
      this.vehicleDamage.tankDent = Math.min(1.0, this.vehicleDamage.tankDent + intensity * 0.65);
      this.vehicleDamage.handlebarTwist = Math.min(1.0, this.vehicleDamage.handlebarTwist - intensity * 0.55);
      this.vehicleDamage.wingTear = Math.min(1.0, this.vehicleDamage.wingTear + intensity * 0.45);
    }

    this.applyVehicleDeformation();

    // Spawn metallic shrapnel, shattered glass and pop-off debris chunks
    const shrapnelCount = Math.min(14, Math.floor(intensity * 10) + 3);
    for (let i = 0; i < shrapnelCount; i++) {
      const isMetal = Math.random() > 0.35;
      const geo = isMetal
        ? new THREE.BoxGeometry(0.12 + Math.random() * 0.16, 0.04 + Math.random() * 0.08, 0.12 + Math.random() * 0.16)
        : new THREE.TetrahedronGeometry(0.08 + Math.random() * 0.1);
      const mat = new THREE.MeshStandardMaterial({
        color: isMetal ? 0x94a3b8 : 0x38bdf8,
        metalness: isMetal ? 0.85 : 0.2,
        roughness: isMetal ? 0.25 : 0.1,
        transparent: !isMetal,
        opacity: !isMetal ? 0.8 : 1.0
      });
      const chunk = new THREE.Mesh(geo, mat);
      chunk.position.set(
        this.posX + (Math.random() - 0.5) * 1.6,
        this.posY + 0.5 + Math.random() * 0.6,
        this.posZ + (Math.random() - 0.5) * 1.6
      );
      this.scene.add(chunk);
      this.debrisChunks.push({
        mesh: chunk,
        vx: (Math.random() - 0.5) * 8 + normalX * 4,
        vy: Math.random() * 6 + 3,
        vz: (Math.random() - 0.5) * 8 + normalZ * 4,
        rx: (Math.random() - 0.5) * 14,
        ry: (Math.random() - 0.5) * 14,
        life: 2.2 + Math.random() * 1.2
      });
    }
  }

  // Dynamic Building / Structure Impact Deformation & Fracture System
  public createBuildingDeformation(
    impactX: number,
    impactY: number,
    impactZ: number,
    normalX: number,
    normalZ: number,
    speedKmh: number
  ) {
    if (speedKmh < 18) return;

    // Remove oldest crater if exceeding limit
    if (this.wallImpactCraters.length >= this.MAX_WALL_CRATERS) {
      const oldest = this.wallImpactCraters.shift();
      if (oldest) {
        this.scene.remove(oldest.group);
        oldest.group.traverse((obj: THREE.Object3D) => {
          if ((obj as THREE.Mesh).isMesh) {
            const m = obj as THREE.Mesh;
            m.geometry.dispose();
            if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
            else m.material.dispose();
          }
        });
      }
    }

    const craterGroup = new THREE.Group();
    const yaw = Math.atan2(normalX, normalZ);
    craterGroup.rotation.y = yaw;
    craterGroup.position.set(impactX + normalX * 0.04, impactY, impactZ + normalZ * 0.04);

    const intensity = Math.min(1.0, Math.max(0.2, (speedKmh - 18) / 82));
    const craterScale = 0.8 + intensity * 0.9;

    // 1. Outer cracked concrete rim
    const outerGeo = new THREE.BoxGeometry(1.6 * craterScale, 1.4 * craterScale, 0.12);
    const outerMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.9,
      metalness: 0.1
    });
    const outerMesh = new THREE.Mesh(outerGeo, outerMat);
    outerMesh.position.z = -0.04;
    craterGroup.add(outerMesh);

    // 2. Inner crushed crater dent (deep dark cavity)
    const innerGeo = new THREE.BoxGeometry(1.0 * craterScale, 0.85 * craterScale, 0.18);
    const innerMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.95
    });
    const innerMesh = new THREE.Mesh(innerGeo, innerMat);
    innerMesh.position.z = -0.08;
    craterGroup.add(innerMesh);

    // 3. Exposed twisted steel rebar rods sticking out crookedly from the concrete
    const rebarMat = new THREE.MeshStandardMaterial({
      color: 0x9a3412,
      metalness: 0.85,
      roughness: 0.35
    });
    const rebarGeo = new THREE.CylinderGeometry(0.024, 0.024, 0.65 * craterScale, 6);
    for (let r = 0; r < 4; r++) {
      const rod = new THREE.Mesh(rebarGeo, rebarMat);
      const angle = (r / 4) * Math.PI * 2 + (Math.random() - 0.5) * 0.5;
      rod.position.set(
        Math.cos(angle) * 0.32 * craterScale,
        Math.sin(angle) * 0.28 * craterScale,
        0.05
      );
      rod.rotation.z = angle + (Math.random() - 0.5) * 0.8;
      rod.rotation.x = Math.PI / 2 + (Math.random() - 0.5) * 0.6;
      craterGroup.add(rod);
    }

    // 4. Shattered fracture decal / scrape marks
    const scrapeGeo = new THREE.PlaneGeometry(2.1 * craterScale, 1.9 * craterScale);
    const scrapeMat = new THREE.MeshBasicMaterial({
      color: 0x020617,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const scrapeMesh = new THREE.Mesh(scrapeGeo, scrapeMat);
    scrapeMesh.position.z = 0.01;
    craterGroup.add(scrapeMesh);

    this.scene.add(craterGroup);
    this.wallImpactCraters.push({
      group: craterGroup,
      x: impactX,
      y: impactY,
      z: impactZ,
      createdAt: performance.now()
    });

    // 5. Burst physical tumbling concrete chunks & stone shards
    const chunkCount = Math.min(16, Math.floor(intensity * 12) + 4);
    for (let c = 0; c < chunkCount; c++) {
      const cGeo = new THREE.DodecahedronGeometry(0.12 + Math.random() * 0.16 * craterScale);
      const cMat = new THREE.MeshStandardMaterial({
        color: Math.random() > 0.5 ? 0x475569 : 0x64748b,
        roughness: 0.85
      });
      const chunkMesh = new THREE.Mesh(cGeo, cMat);
      chunkMesh.position.set(
        impactX + (Math.random() - 0.5) * 0.8,
        impactY + (Math.random() - 0.5) * 0.8,
        impactZ + (Math.random() - 0.5) * 0.8
      );
      this.scene.add(chunkMesh);
      this.debrisChunks.push({
        mesh: chunkMesh,
        vx: normalX * (4 + Math.random() * 6) + (Math.random() - 0.5) * 4,
        vy: 3 + Math.random() * 5,
        vz: normalZ * (4 + Math.random() * 6) + (Math.random() - 0.5) * 4,
        rx: (Math.random() - 0.5) * 12,
        ry: (Math.random() - 0.5) * 12,
        life: 2.5 + Math.random() * 1.5
      });
    }

    // 6. Impact dust cloud
    this.addHitSmoke(impactX + normalX * 0.2, impactY, impactZ + normalZ * 0.2);
  }

  private addHitSmoke(x: number, y: number, z: number) {
    if (!this.smokeGeo) return;
    const positions = this.smokeGeo.attributes.position.array as Float32Array;
    for (let s = 0; s < 6; s++) {
      const i = this.smokeIdx * 3;
      positions[i] = x + (Math.random() - 0.5) * 1.5;
      positions[i + 1] = y + 0.3 + Math.random() * 0.8;
      positions[i + 2] = z + (Math.random() - 0.5) * 1.5;
      this.smokeIdx = (this.smokeIdx + 1) % this.smokeCount;
    }
    this.smokeGeo.attributes.position.needsUpdate = true;
  }

  private buildBicycle(frameColor: string, bindPlayerRefs = true): THREE.Group {
    const bike = new THREE.Group();
    const spec = bindPlayerRefs ? extractVehicleVisualSpec(this.carConfig) : null;
    const frameMat = createBodyPaintMaterial(
      frameColor,
      spec?.paintFinish ?? 'gloss',
      this.renderer?.capabilities?.getMaxAnisotropy?.() ?? 4
    );
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 });
    const steelMat = new THREE.MeshStandardMaterial(
      spec ? getWheelRimMaterialProps(spec.wheelFinish ?? 'chrome') : { color: 0xe2e8f0, metalness: 0.85, roughness: 0.2 }
    );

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
    if (bindPlayerRefs) this.bikeWheels.push(rearWheel);
    bike.add(rearWheel);

    const forkGroup = new THREE.Group();
    forkGroup.position.set(0, 0.34, 0.62);
    const frontWheel = createBikeWheel();
    if (bindPlayerRefs) this.bikeWheels.push(frontWheel);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.66, 8), steelMat);
    stem.position.set(0, 0.34, -0.04);
    stem.rotation.x = -0.2;
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.035, 0.035), tireMat);
    bar.position.set(0, 0.67, -0.1);
    forkGroup.add(frontWheel, stem, bar);
    if (bindPlayerRefs) this.bikeFrontFork = forkGroup;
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
    if (bindPlayerRefs) this.bikeCrank = crank;
    bike.add(crank);

    if (bindPlayerRefs) {
      // Sculpted Cyclist (styled by characterConfig)
      const ch = this.characterConfig;
      const shirtMat = createCharacterFabricMaterial(ch.jacketColor, ch.jacketFinish ?? 'leather');
      const pantsMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(ch.pantsColor), roughness: 0.78 });
      const skinMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(ch.skinTone), roughness: 0.58 });
      const shoeMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(ch.shoeColor), roughness: 0.45 });

      const pelvisM = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.13, 0.13, 10), pantsMat);
      pelvisM.scale.set(1.12, 1, 0.8);
      pelvisM.position.set(0, 0.99, -0.2);

      const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.48, 12), shirtMat);
      torso.scale.set(1.16, 1, 0.72);
      torso.position.set(0, 1.24, -0.05);
      torso.rotation.x = 0.4;

      const neckM = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.058, 0.09, 8), skinMat);
      neckM.position.set(0, 1.47, 0.06);
      neckM.rotation.x = 0.22;

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.135, 12, 12), skinMat);
      head.scale.set(0.92, 1.02, 0.98);
      head.position.set(0, 1.58, 0.11);
      const jaw = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.06, 0.08, 10), skinMat);
      jaw.position.set(0, 1.5, 0.13);
      const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.156, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.56), frameMat);
      helmet.scale.set(0.95, 1.0, 1.08);
      helmet.position.set(0, 1.6, 0.11);

      const bikeUpperArmMat = ch.jacketStyle === 'tank_top' ? skinMat : shirtMat;
      const makeBikeArm = (side: -1 | 1) => {
        const grp = new THREE.Group();
        const deltoid = new THREE.Mesh(new THREE.SphereGeometry(0.062, 8, 8), bikeUpperArmMat);
        deltoid.position.set(side * 0.21, 1.4, 0.04);
        const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.046, 0.27, 8), bikeUpperArmMat);
        upperArm.position.set(side * 0.23, 1.27, 0.16);
        upperArm.rotation.set(-0.72, 0, -side * 0.1);
        const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.034, 0.25, 8), skinMat);
        forearm.position.set(side * 0.24, 1.12, 0.34);
        forearm.rotation.set(-1.18, 0, -side * 0.08);
        const hand = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), skinMat);
        hand.position.set(side * 0.24, 1.01, 0.47);
        grp.add(deltoid, upperArm, forearm, hand);
        return grp;
      };

      const makeBikeLeg = (side: -1 | 1) => {
        const leg = new THREE.Group();
        leg.position.set(side * 0.13, 0.94, -0.18);
        const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.056, 0.3, 8), pantsMat);
        thigh.position.set(0, -0.14, 0.05);
        thigh.rotation.x = -0.35;
        const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.04, 0.3, 8), pantsMat);
        shin.position.set(0, -0.39, 0.07);
        shin.rotation.x = 0.28;
        const shoe = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.048, 0.18, 8), shoeMat);
        shoe.rotation.x = Math.PI * 0.5;
        shoe.position.set(0, -0.54, 0.06);
        leg.add(thigh, shin, shoe);
        return leg;
      };

      const legL = makeBikeLeg(-1);
      this.bikeLeftLeg = legL;
      const legR = makeBikeLeg(1);
      this.bikeRightLeg = legR;

      bike.add(pelvisM, torso, neckM, head, jaw, helmet, makeBikeArm(-1), makeBikeArm(1), legL, legR);
    }
    return bike;
  }

  private buildSkateboard(accentColor: string, bindPlayerRefs = true): THREE.Group {
    const skate = new THREE.Group();
    const spec = bindPlayerRefs ? extractVehicleVisualSpec(this.carConfig) : null;
    const maxAniso = this.renderer?.capabilities?.getMaxAnisotropy?.() ?? 4;
    const deckMat = createBodyPaintMaterial(
      spec ? spec.color : '#1e293b',
      spec?.paintFinish ?? 'matte',
      maxAniso
    );
    const bottomDeckMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(accentColor), roughness: 0.4 });
    const wheelMat = new THREE.MeshStandardMaterial(
      spec ? getWheelRimMaterialProps(spec.wheelFinish ?? 'gold') : { color: 0xfef08a, roughness: 0.3 }
    );
    const truckMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.85, roughness: 0.25 });

    const deck = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.04, 1.15), deckMat);
    deck.position.y = 0.14;
    const underside = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.02, 1.05), bottomDeckMat);
    underside.position.y = 0.115;
    skate.add(deck, underside);

    if (spec) {
      const deckTex = createHoodLiveryTexture(spec, maxAniso);
      if (deckTex) {
        const deckOverlay = new THREE.Mesh(
          new THREE.PlaneGeometry(0.28, 1.04),
          new THREE.MeshStandardMaterial({
            map: deckTex,
            transparent: true,
            alphaTest: 0.04,
            polygonOffset: true,
            polygonOffsetFactor: -1
          })
        );
        deckOverlay.rotation.x = -Math.PI / 2;
        deckOverlay.position.y = 0.162;
        skate.add(deckOverlay);
      }
    }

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
      if (bindPlayerRefs) this.skateWheels.push(w);
      skate.add(w);
    }
    const truckF = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.04, 0.05), truckMat);
    truckF.position.set(0, 0.08, 0.36);
    const truckB = truckF.clone();
    truckB.position.z = -0.36;
    skate.add(truckF, truckB);

    if (bindPlayerRefs) {
      // Sculpted Skater standing sideways on board (styled by characterConfig)
      const ch = this.characterConfig;
      const hoodieMat = createCharacterFabricMaterial(ch.jacketColor, ch.jacketFinish ?? 'leather');
      const jeansMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(ch.pantsColor), roughness: 0.78 });
      const skinMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(ch.skinTone), roughness: 0.58 });
      const shoeMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(ch.shoeColor), roughness: 0.45 });

      const frontLegGrp = new THREE.Group();
      const fThigh = new THREE.Mesh(new THREE.CylinderGeometry(0.074, 0.06, 0.31, 8), jeansMat);
      fThigh.position.set(-0.02, 0.63, 0.19);
      fThigh.rotation.x = -0.22;
      const fShin = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.044, 0.3, 8), jeansMat);
      fShin.position.set(-0.02, 0.36, 0.22);
      fShin.rotation.x = 0.14;
      const frontShoe = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.052, 0.21, 8), shoeMat);
      frontShoe.rotation.z = Math.PI * 0.5;
      frontShoe.position.set(0.02, 0.19, 0.23);
      frontLegGrp.add(fThigh, fShin, frontShoe);

      const pushLegGroup = new THREE.Group();
      pushLegGroup.position.set(0.09, 0.78, -0.18);
      const bThigh = new THREE.Mesh(new THREE.CylinderGeometry(0.074, 0.06, 0.31, 8), jeansMat);
      bThigh.position.y = -0.15;
      bThigh.rotation.x = 0.16;
      const bShin = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.044, 0.3, 8), jeansMat);
      bShin.position.set(0, -0.42, -0.02);
      bShin.rotation.x = -0.12;
      const backShoe = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.052, 0.21, 8), shoeMat);
      backShoe.rotation.z = Math.PI * 0.5;
      backShoe.position.set(0.03, -0.58, 0.01);
      pushLegGroup.add(bThigh, bShin, backShoe);
      this.skatePushLeg = pushLegGroup;

      const pelvisM = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.14, 0.14, 10), jeansMat);
      pelvisM.scale.set(1.1, 1, 0.8);
      pelvisM.position.set(0, 0.81, 0);
      pelvisM.rotation.y = 0.65;

      const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.15, 0.48, 12), hoodieMat);
      torso.scale.set(1.16, 1, 0.72);
      torso.position.set(0, 1.09, 0);
      torso.rotation.y = 0.65;

      const neckM = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.058, 0.09, 8), skinMat);
      neckM.position.set(0, 1.35, 0.01);

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.138, 12, 12), skinMat);
      head.scale.set(0.92, 1.02, 0.98);
      head.position.set(0, 1.46, 0.02);
      const jaw = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.06, 0.08, 10), skinMat);
      jaw.position.set(0, 1.38, 0.04);
      const cap = new THREE.Mesh(
        new THREE.SphereGeometry(0.146, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.52),
        new THREE.MeshStandardMaterial({ color: new THREE.Color(ch.hairStyle === 'cap' ? ch.jacketColor : ch.hairColor), roughness: 0.75 })
      );
      cap.position.set(0, 1.49, 0.02);

      const skateArmMat = ch.jacketStyle === 'tank_top' ? skinMat : hoodieMat;
      const makeSkateArm = (side: -1 | 1) => {
        const grp = new THREE.Group();
        grp.position.set(side * 0.22, 1.24, side * -0.12);
        grp.rotation.z = -side * 0.48;
        const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.046, 0.25, 8), skateArmMat);
        upperArm.position.y = -0.12;
        const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.035, 0.23, 8), skateArmMat);
        forearm.position.set(0, -0.32, 0.06);
        forearm.rotation.x = -0.48;
        const hand = new THREE.Mesh(new THREE.SphereGeometry(0.038, 8, 8), skinMat);
        hand.position.set(0, -0.43, 0.12);
        grp.add(upperArm, forearm, hand);
        return grp;
      };

      skate.add(frontLegGrp, pushLegGroup, pelvisM, torso, neckM, head, jaw, cap, makeSkateArm(-1), makeSkateArm(1));
    }
    return skate;
  }

  private buildOnFootCharacter(accentColor: string): THREE.Group {
    const built = this.buildArticulatedPlayerMesh(accentColor, true);
    return built.group;
  }

  private buildArticulatedPlayerMesh(
    _accentColor: string,
    bindPlayerRefs: boolean,
    overrideConfig?: CharacterProfileConfig
  ): { group: THREE.Group; rig: ArticulatedRig } {
    const person = new THREE.Group();
    const ch = overrideConfig ?? this.characterConfig;
    const hScale = Math.max(0.84, Math.min(1.16, (ch.heightCm ?? 172) / 172));
    const buildScaleX =
      ch.build === 'slim'
        ? 0.84
        : ch.build === 'average'
        ? 0.98
        : ch.build === 'muscular'
        ? 1.2
        : ch.build === 'heavy'
        ? 1.22
        : 1.02;
    const chestDepthScale = ch.build === 'muscular' ? 0.74 : ch.build === 'slim' ? 0.6 : 0.66;

    const jacketStyle = ch.jacketStyle ?? 'bomber';
    const jacketFinish = ch.jacketFinish ?? 'leather';
    const accentHex = ch.accentColor || '#b3893b';
    const glovesStyle = ch.gloves ?? 'racing';
    const emblemId = ch.emblem ?? 'lm_crest';
    const isTankTop = jacketStyle === 'tank_top';

    const jacketMat = createCharacterFabricMaterial(ch.jacketColor, jacketFinish);
    const accentMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(accentHex), roughness: 0.38, metalness: 0.25 });
    const shirtMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(ch.shirtColor), roughness: 0.82 });
    const jeansMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(ch.pantsColor), roughness: 0.78 });
    const skinMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(ch.skinTone), roughness: 0.58 });
    const handMat =
      glovesStyle === 'none'
        ? skinMat
        : new THREE.MeshStandardMaterial({
            color: glovesStyle === 'tactical' ? 0x27272a : 0x111827,
            roughness: 0.48,
            metalness: 0.15
          });
    const hairMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(ch.hairColor), roughness: 0.86 });
    const facialHairMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(ch.facialHairColor ?? ch.hairColor),
      roughness: 0.88
    });
    const shoeMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(ch.shoeColor), roughness: 0.38 });
    const soleMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(ch.shoeAccentColor ?? '#e2e8f0'),
      roughness: 0.62
    });
    const beltMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.45 });
    const buckleMat = new THREE.MeshStandardMaterial({ color: 0xd4d4d8, metalness: 0.85, roughness: 0.25 });

    const bodyRoot = new THREE.Group();
    if (bindPlayerRefs) {
      this.footBodyGroup = bodyRoot;
    }

    // Scaled human height metrics in world meters (sole bottom rests flush at y = 0)
    const thighLen = 0.4 * hScale;
    const shinLen = 0.4 * hScale;
    const shoeHeight = 0.08 * (0.4 + 0.6 * hScale);
    const baseHipY = thighLen + shinLen + shoeHeight;

    // 1. Sculpted Pelvis + Belt
    const pelvis = new THREE.Group();
    pelvis.position.set(0, baseHipY, 0);
    const pelvisMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.165 * buildScaleX, 0.155 * buildScaleX, 0.14 * hScale, 12),
      jeansMat
    );
    pelvisMesh.scale.set(1.06, 1, 0.68);
    pelvisMesh.position.y = 0.025 * hScale;
    const belt = new THREE.Mesh(
      new THREE.CylinderGeometry(0.169 * buildScaleX, 0.169 * buildScaleX, 0.036, 12),
      beltMat
    );
    belt.scale.set(1.06, 1, 0.7);
    belt.position.y = 0.08 * hScale;
    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.04, 0.025), buckleMat);
    buckle.position.set(0, 0.08 * hScale, 0.122 * buildScaleX);
    pelvis.add(pelvisMesh, belt, buckle);

    // 2. Lumbar Spine -> Thoracic Chest (Tank Top / Zipper Jacket / Bomber / Racing Suit / Hoodie / Tactical Vest)
    const spine = new THREE.Group();
    spine.position.set(0, 0.085 * hScale, 0);
    const lumbarH = 0.22 * hScale;
    const torsoOuterMat = isTankTop ? shirtMat : jacketMat;
    const waist = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16 * buildScaleX, 0.158 * buildScaleX, lumbarH, 12),
      torsoOuterMat
    );
    waist.scale.set(1.06, 1, chestDepthScale);
    waist.position.y = lumbarH * 0.5;
    spine.add(waist);

    if (!isTankTop) {
      const waistTee = new THREE.Mesh(
        new THREE.CylinderGeometry(0.082 * buildScaleX, 0.075 * buildScaleX, lumbarH * 0.96, 8),
        jacketStyle === 'racing_suit' ? accentMat : jacketStyle === 'hoodie' ? jacketMat : shirtMat
      );
      waistTee.position.set(0, lumbarH * 0.5, 0.062 * buildScaleX);
      spine.add(waistTee);
    }

    const chest = new THREE.Group();
    chest.position.set(0, lumbarH, 0);
    const chestH = 0.31 * hScale;
    const ribcage = new THREE.Mesh(
      new THREE.CylinderGeometry(0.205 * buildScaleX, 0.16 * buildScaleX, chestH, 12),
      torsoOuterMat
    );
    ribcage.scale.set(1.08, 1, chestDepthScale);
    ribcage.position.y = chestH * 0.5;
    chest.add(ribcage);

    if (isTankTop) {
      // Bare skin chest scoop & tank straps showing muscular traps/deltoids
      const skinScoop = new THREE.Mesh(
        new THREE.CylinderGeometry(0.105 * buildScaleX, 0.072 * buildScaleX, chestH * 0.34, 10),
        skinMat
      );
      skinScoop.scale.set(1.05, 1, 0.72);
      skinScoop.position.set(0, chestH * 0.85, 0.032 * buildScaleX);
      const collarSkin = new THREE.Mesh(
        new THREE.TorusGeometry(0.095 * buildScaleX, 0.025, 6, 12, Math.PI * 1.45),
        skinMat
      );
      collarSkin.rotation.x = Math.PI * 0.5;
      collarSkin.rotation.z = Math.PI * 0.78;
      collarSkin.position.set(0, chestH + 0.004, -0.005);
      const strapL = new THREE.Mesh(new THREE.BoxGeometry(0.055 * buildScaleX, 0.055, 0.15), shirtMat);
      strapL.position.set(-0.11 * buildScaleX, chestH - 0.015, 0);
      const strapR = strapL.clone();
      strapR.position.x = 0.11 * buildScaleX;
      chest.add(skinScoop, collarSkin, strapL, strapR);
    } else {
      const chestTee = new THREE.Mesh(
        new THREE.CylinderGeometry(0.095 * buildScaleX, 0.078 * buildScaleX, chestH * 0.95, 8),
        jacketStyle === 'racing_suit' ? jacketMat : jacketStyle === 'hoodie' ? jacketMat : shirtMat
      );
      chestTee.scale.set(1.0, 1, 0.72);
      chestTee.position.set(0, chestH * 0.49, 0.072 * buildScaleX);

      const collar = new THREE.Mesh(
        new THREE.TorusGeometry(0.088 * buildScaleX, 0.024, 6, 12, Math.PI * 1.45),
        jacketStyle === 'bomber' ? accentMat : jacketMat
      );
      collar.rotation.x = Math.PI * 0.5;
      collar.rotation.z = Math.PI * 0.78;
      collar.position.set(0, chestH + 0.005, -0.005);

      const lapelL = new THREE.Mesh(new THREE.BoxGeometry(0.055 * buildScaleX, 0.22 * hScale, 0.03), jacketMat);
      lapelL.position.set(-0.072 * buildScaleX, chestH * 0.62, 0.115 * buildScaleX);
      lapelL.rotation.set(-0.08, 0.18, -0.14);
      const lapelR = lapelL.clone();
      lapelR.position.x = 0.072 * buildScaleX;
      lapelR.rotation.set(-0.08, -0.18, 0.14);
      chest.add(chestTee, collar);

      if (jacketStyle === 'racing_suit') {
        const stripL = new THREE.Mesh(new THREE.BoxGeometry(0.032, chestH * 0.96, 0.025), accentMat);
        stripL.position.set(-0.095 * buildScaleX, chestH * 0.5, 0.125 * buildScaleX);
        const stripR = stripL.clone();
        stripR.position.x = 0.095 * buildScaleX;
        const raceBelt = new THREE.Mesh(new THREE.BoxGeometry(0.32 * buildScaleX, 0.04, 0.22), accentMat);
        raceBelt.position.set(0, 0.02, 0);
        chest.add(stripL, stripR, raceBelt);
      } else if (jacketStyle === 'hoodie') {
        const hoodRest = new THREE.Mesh(new THREE.SphereGeometry(0.11 * buildScaleX, 10, 8), jacketMat);
        hoodRest.scale.set(1.2, 0.55, 0.9);
        hoodRest.position.set(0, chestH - 0.02, -0.11);
        const drawL = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.16, 5), accentMat);
        drawL.position.set(-0.032, chestH - 0.08, 0.138 * buildScaleX);
        const drawR = drawL.clone();
        drawR.position.x = 0.032;
        chest.add(hoodRest, drawL, drawR);
      } else if (jacketStyle === 'tactical_vest') {
        const vestMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.72 });
        const frontPlate = new THREE.Mesh(new THREE.BoxGeometry(0.24 * buildScaleX, 0.23 * hScale, 0.04), vestMat);
        frontPlate.position.set(0, chestH * 0.5, 0.128 * buildScaleX);
        const backPlate = frontPlate.clone();
        backPlate.position.z = -0.122 * buildScaleX;
        const strapL = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.05, 0.24), accentMat);
        strapL.position.set(-0.09 * buildScaleX, chestH - 0.01, 0);
        const strapR = strapL.clone();
        strapR.position.x = 0.09 * buildScaleX;
        chest.add(frontPlate, backPlate, strapL, strapR);
      } else if (jacketStyle === 'zipper') {
        const zipTrackL = new THREE.Mesh(new THREE.BoxGeometry(0.013, chestH * 0.92, 0.02), buckleMat);
        zipTrackL.position.set(-0.052 * buildScaleX, chestH * 0.48, 0.128 * buildScaleX);
        const zipTrackR = zipTrackL.clone();
        zipTrackR.position.x = 0.052 * buildScaleX;
        const zipWaist = new THREE.Mesh(new THREE.BoxGeometry(0.013, lumbarH * 0.9, 0.02), buckleMat);
        zipWaist.position.set(-0.052 * buildScaleX, lumbarH * 0.48, 0.112 * buildScaleX);
        const zipWaistR = zipWaist.clone();
        zipWaistR.position.x = 0.052 * buildScaleX;
        spine.add(zipWaist, zipWaistR);
        chest.add(lapelL, lapelR, zipTrackL, zipTrackR);
      } else {
        chest.add(lapelL, lapelR);
        if (jacketStyle === 'leather') {
          const zip = new THREE.Mesh(new THREE.BoxGeometry(0.015, chestH * 0.8, 0.02), buckleMat);
          zip.position.set(0.055 * buildScaleX, chestH * 0.5, 0.125 * buildScaleX);
          zip.rotation.z = -0.12;
          chest.add(zip);
        } else {
          const hemTrim = new THREE.Mesh(new THREE.BoxGeometry(0.32 * buildScaleX, 0.03, 0.21), accentMat);
          hemTrim.position.set(0, 0.015, 0);
          chest.add(hemTrim);
        }
      }
    }

    if (emblemId !== 'none') {
      const emblemTex = createCharacterEmblemTexture(emblemId, accentHex);
      if (emblemTex) {
        const badgeMat = new THREE.MeshBasicMaterial({
          map: emblemTex,
          transparent: true,
          alphaTest: 0.08
        });
        const chestBadge = new THREE.Mesh(new THREE.PlaneGeometry(0.095, 0.095), badgeMat);
        chestBadge.position.set(0.09 * buildScaleX, chestH * 0.62, 0.142 * buildScaleX);
        const backBadge = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.16), badgeMat);
        backBadge.position.set(0, chestH * 0.58, -0.145 * buildScaleX);
        backBadge.rotation.y = Math.PI;
        chest.add(chestBadge, backBadge);
      }
    }
    spine.add(chest);

    // 3. Articulated Neck + Anatomical Head (Cranium + Jawline + Nose + Ears + Eyes + Facial Hair + Hair)
    const neck = new THREE.Group();
    neck.position.set(0, chestH, 0);
    const neckMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.066, 0.1 * hScale, 10), skinMat);
    neckMesh.position.y = 0.045 * hScale;
    neck.add(neckMesh);

    const head = new THREE.Group();
    head.position.set(0, 0.16 * hScale, 0);
    const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.142, 14, 12), skinMat);
    cranium.scale.set(buildScaleX > 1.05 ? 1.0 : 0.92, 1.03, 1.0);
    const jawline = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.058, 0.095, 10), skinMat);
    jawline.scale.set(0.95, 1, 0.92);
    jawline.position.set(0, -0.072, 0.022);

    const earGeo = new THREE.SphereGeometry(0.028, 8, 8);
    const earL = new THREE.Mesh(earGeo, skinMat);
    earL.scale.set(0.45, 1.2, 0.75);
    earL.position.set(-0.132, -0.01, -0.005);
    const earR = earL.clone();
    earR.position.x = 0.132;

    const noseBridge = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.02, 0.055, 6), skinMat);
    noseBridge.rotation.x = -0.32;
    noseBridge.position.set(0, -0.01, 0.142);

    const faceMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.45 });
    const scleraMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
    const makeEye = (xOff: number) => {
      const eg = new THREE.Group();
      eg.position.set(xOff, 0.022, 0.122);
      const scl = new THREE.Mesh(new THREE.SphereGeometry(0.021, 8, 8), scleraMat);
      scl.scale.set(1.1, 0.85, 0.6);
      const iris = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 8), faceMat);
      iris.position.z = 0.011;
      eg.add(scl, iris);
      return eg;
    };
    const browL = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.01, 0.016), facialHairMat);
    browL.position.set(-0.046, 0.056, 0.132);
    const browR = browL.clone();
    browR.position.x = 0.046;
    const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.012, 0.016), new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.6 }));
    mouth.position.set(0, -0.068, 0.122);
    head.add(cranium, jawline, earL, earR, noseBridge, makeEye(-0.046), makeEye(0.046), browL, browR, mouth);

    // 3D Facial Hair (Beard & Mustache / Goatee / Stubble)
    const facialHair = ch.facialHair ?? 'none';
    if (facialHair === 'beard_mustache') {
      const beardJaw = new THREE.Mesh(
        new THREE.CylinderGeometry(0.106, 0.068, 0.095, 10, 1, false, -Math.PI * 0.56, Math.PI * 1.12),
        facialHairMat
      );
      beardJaw.scale.set(0.98, 1, 0.96);
      beardJaw.position.set(0, -0.08, 0.032);
      const chinCap = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), facialHairMat);
      chinCap.scale.set(1.05, 0.72, 0.95);
      chinCap.position.set(0, -0.108, 0.066);
      const mustache = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.018, 0.024), facialHairMat);
      mustache.position.set(0, -0.044, 0.128);
      head.add(beardJaw, chinCap, mustache);
    } else if (facialHair === 'goatee') {
      const chinBeard = new THREE.Mesh(new THREE.SphereGeometry(0.05, 9, 8), facialHairMat);
      chinBeard.scale.set(0.95, 0.85, 0.82);
      chinBeard.position.set(0, -0.1, 0.088);
      const mustache = new THREE.Mesh(new THREE.BoxGeometry(0.064, 0.015, 0.022), facialHairMat);
      mustache.position.set(0, -0.044, 0.128);
      head.add(chinBeard, mustache);
    } else if (facialHair === 'stubble') {
      const stubble = new THREE.Mesh(
        new THREE.CylinderGeometry(0.101, 0.062, 0.075, 10, 1, false, -Math.PI * 0.5, Math.PI),
        facialHairMat
      );
      stubble.position.set(0, -0.078, 0.03);
      head.add(stubble);
    }

    if (ch.hairStyle === 'mohawk') {
      const mohawk = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.16, 0.25), hairMat);
      mohawk.position.set(0, 0.15, -0.01);
      head.add(mohawk);
    } else if (ch.hairStyle === 'medium') {
      const topHair = new THREE.Mesh(new THREE.SphereGeometry(0.151, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.58), hairMat);
      topHair.scale.set(0.98, 1.09, 1.07);
      topHair.position.set(0, 0.022, -0.01);
      const sideLockL = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.12, 0.14), hairMat);
      sideLockL.position.set(-0.124, -0.01, -0.02);
      const sideLockR = sideLockL.clone();
      sideLockR.position.x = 0.124;
      const napeHair = new THREE.Mesh(new THREE.CylinderGeometry(0.132, 0.126, 0.13, 10), hairMat);
      napeHair.scale.set(1.0, 1, 0.58);
      napeHair.position.set(0, -0.025, -0.078);
      head.add(topHair, sideLockL, sideLockR, napeHair);
    } else if (ch.hairStyle === 'elder') {
      const elderBack = new THREE.Mesh(
        new THREE.CylinderGeometry(0.144, 0.138, 0.11, 12, 1, false, Math.PI * 0.42, Math.PI * 1.16),
        hairMat
      );
      elderBack.position.set(0, 0.018, -0.015);
      const elderCrown = new THREE.Mesh(new THREE.SphereGeometry(0.146, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.42), hairMat);
      elderCrown.scale.set(0.93, 0.96, 0.96);
      elderCrown.position.set(0, 0.036, -0.026);
      head.add(elderBack, elderCrown);
    } else if (ch.hairStyle === 'long') {
      const topHair = new THREE.Mesh(new THREE.SphereGeometry(0.148, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.56), hairMat);
      topHair.scale.set(0.95, 1.05, 1.04);
      topHair.position.set(0, 0.018, -0.01);
      const backHair = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.145, 0.26, 10), hairMat);
      backHair.scale.set(1.0, 1, 0.55);
      backHair.position.set(0, -0.06, -0.085);
      head.add(topHair, backHair);
    } else if (ch.hairStyle === 'cap') {
      const crown = new THREE.Mesh(new THREE.SphereGeometry(0.148, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.52), jacketMat);
      crown.scale.set(0.96, 1.0, 1.06);
      crown.position.set(0, 0.025, 0);
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.14, 0.018, 12, 1, false, -0.9, 1.8), new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.7 }));
      brim.position.set(0, 0.04, 0.11);
      head.add(crown, brim);
    } else if (ch.hairStyle === 'helmet') {
      const helmetShell = new THREE.Mesh(new THREE.SphereGeometry(0.175, 14, 12), jacketMat);
      helmetShell.scale.set(0.96, 1.02, 1.08);
      helmetShell.position.set(0, 0.01, 0);
      const helmetVisor = new THREE.Mesh(
        new THREE.CylinderGeometry(0.168, 0.168, 0.085, 12, 1, false, -0.85, 1.7),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
      );
      helmetVisor.position.set(0, 0.015, 0.02);
      head.add(helmetShell, helmetVisor);
    } else {
      const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.148, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.54), hairMat);
      hairCap.scale.set(0.94, ch.hairStyle === 'fade' ? 0.98 : 1.02, 1.03);
      hairCap.position.set(0, 0.016, -0.008);
      head.add(hairCap);
    }

    if (ch.hairStyle === 'medium' || ch.hairStyle === 'fade') {
      for (let s = 0; s < 5; s++) {
        const strand = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.024, 0.1, 6), hairMat);
        strand.position.set((s - 2) * 0.042, 0.138, 0.02 + (s % 2) * 0.025);
        strand.rotation.x = 0.35 + (s - 2) * 0.1;
        head.add(strand);
      }
    }

    if (ch.accessory === 'glasses' && ch.hairStyle !== 'helmet') {
      const glasses = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.055, 0.04), new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.2 }));
      glasses.position.set(0, 0.02, 0.138);
      head.add(glasses);
    } else if (ch.accessory === 'visor' && ch.hairStyle !== 'helmet') {
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.065, 0.05), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
      visor.position.set(0, 0.02, 0.138);
      head.add(visor);
    } else if (ch.accessory === 'mask' && ch.hairStyle !== 'helmet') {
      const mask = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.085, 0.1, 10), new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.9 }));
      mask.position.set(0, -0.055, 0.048);
      head.add(mask);
    } else if (ch.accessory === 'headset') {
      const earMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.4 });
      const hpL = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.036, 10), earMat);
      hpL.rotation.z = Math.PI * 0.5;
      hpL.position.set(-0.148, 0.005, 0);
      const hpR = hpL.clone();
      hpR.position.x = 0.148;
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.012, 6, 14, Math.PI), earMat);
      band.position.y = 0.01;
      head.add(hpL, hpR, band);
    }
    neck.add(head);
    chest.add(neck);

    // 4. Articulated Clavicles -> Shoulders -> Elbows -> Wrists & Articulated Hands
    const armMat = isTankTop ? skinMat : jacketMat;
    const armUpperLen = 0.27 * hScale;
    const armForeLen = 0.25 * hScale;
    const armMuscleBoost = ch.build === 'muscular' ? 1.12 : 1.0;

    const makeArticulatedArm = (side: -1 | 1) => {
      const clavicle = new THREE.Group();
      clavicle.position.set(side * 0.065 * buildScaleX, chestH - 0.045 * hScale, 0);
      const trap = new THREE.Mesh(
        new THREE.CylinderGeometry(0.042 * buildScaleX, 0.062 * buildScaleX, 0.16 * buildScaleX, 8),
        armMat
      );
      trap.rotation.z = side * Math.PI * 0.42;
      trap.position.set(side * 0.075 * buildScaleX, 0.008, 0);
      clavicle.add(trap);

      const shoulder = new THREE.Group();
      shoulder.position.set(side * 0.175 * buildScaleX, -0.015, 0);
      const shoulderCap = new THREE.Mesh(
        new THREE.SphereGeometry(0.068 * buildScaleX * armMuscleBoost, 10, 8),
        armMat
      );
      shoulderCap.scale.set(1.02, 1.15, 0.98);
      const upperArm = new THREE.Mesh(
        new THREE.CylinderGeometry(0.062 * buildScaleX * armMuscleBoost, 0.05 * buildScaleX * armMuscleBoost, armUpperLen, 10),
        armMat
      );
      upperArm.position.y = -armUpperLen * 0.5;
      shoulder.add(shoulderCap, upperArm);

      const elbow = new THREE.Group();
      elbow.position.set(0, -armUpperLen, 0);
      const elbowSphere = new THREE.Mesh(new THREE.SphereGeometry(0.05 * buildScaleX * armMuscleBoost, 8, 8), armMat);
      const forearm = new THREE.Mesh(
        new THREE.CylinderGeometry(0.052 * buildScaleX * armMuscleBoost, 0.036 * buildScaleX, armForeLen, 10),
        armMat
      );
      forearm.position.y = -armForeLen * 0.5;
      elbow.add(elbowSphere, forearm);
      if (!isTankTop) {
        const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.038 * buildScaleX, 0.038 * buildScaleX, 0.025, 8), shirtMat);
        cuff.position.y = -armForeLen + 0.005;
        elbow.add(cuff);
      }

      const wrist = new THREE.Group();
      wrist.position.set(0, -armForeLen - 0.005, 0);
      const wristBall = new THREE.Mesh(new THREE.SphereGeometry(0.03, 7, 7), glovesStyle !== 'none' ? accentMat : handMat);
      const palm = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.072, 0.032), handMat);
      palm.position.y = -0.04;
      wrist.add(wristBall, palm);

      for (let fi = 0; fi < 4; fi++) {
        const fingerOffset = (fi - 1.5) * 0.015;
        const fingerLen = fi === 3 ? 0.042 : fi === 0 ? 0.05 : 0.056;
        const finger = new THREE.Mesh(new THREE.CylinderGeometry(0.0065, 0.0055, fingerLen, 5), handMat);
        finger.position.set(fingerOffset, -0.075 - fingerLen * 0.45, 0.01);
        finger.rotation.x = 0.22 + fi * 0.05;
        wrist.add(finger);
      }
      const thumb = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.0065, 0.042, 5), handMat);
      thumb.position.set(-side * 0.032, -0.048, 0.018);
      thumb.rotation.set(0.25, 0, -side * 0.55);
      wrist.add(thumb);

      elbow.add(wrist);
      shoulder.add(elbow);
      clavicle.add(shoulder);
      return { clavicle, shoulder, elbow, wrist };
    };
    const armRigL = makeArticulatedArm(-1);
    const armRigR = makeArticulatedArm(1);
    if (bindPlayerRefs) {
      this.footLeftArm = armRigL.shoulder;
      this.footRightArm = armRigR.shoulder;

      const rightHandAnchor = new THREE.Group();
      rightHandAnchor.position.set(0, -0.075, 0.025);
      armRigR.wrist.add(rightHandAnchor);
      this.playerRightHandAnchor = rightHandAnchor;

      const handSpot = new THREE.SpotLight(0xfffbeb, 0, 32, Math.PI * 0.24, 0.45, 1.35);
      handSpot.position.set(0, 0.02, 0.22);
      const spotTarget = new THREE.Object3D();
      spotTarget.position.set(0, -0.3, 6.0);
      rightHandAnchor.add(spotTarget);
      handSpot.target = spotTarget;
      rightHandAnchor.add(handSpot);
      this.playerHandSpotLight = handSpot;
    }
    chest.add(armRigL.clavicle, armRigR.clavicle);

    // 5. Articulated Hips -> Knees -> Ankles -> Forefoot Toes
    const makeArticulatedLeg = (side: -1 | 1) => {
      const hip = new THREE.Group();
      hip.position.set(side * 0.105 * buildScaleX, 0, 0);
      const hipBall = new THREE.Mesh(new THREE.SphereGeometry(0.076 * buildScaleX, 10, 8), jeansMat);
      const thigh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.078 * buildScaleX, 0.06 * buildScaleX, thighLen, 10),
        jeansMat
      );
      thigh.scale.set(1, 1, 1.06);
      thigh.position.y = -thighLen * 0.5;
      hip.add(hipBall, thigh);

      const knee = new THREE.Group();
      knee.position.set(0, -thighLen, 0);
      const kneeCap = new THREE.Mesh(new THREE.SphereGeometry(0.06 * buildScaleX, 8, 8), jeansMat);
      const shin = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06 * buildScaleX, 0.044 * buildScaleX, shinLen, 10),
        jeansMat
      );
      shin.position.y = -shinLen * 0.5;
      const calfMuscle = new THREE.Mesh(new THREE.SphereGeometry(0.056 * buildScaleX, 8, 8), jeansMat);
      calfMuscle.scale.set(0.92, 1.65, 1.05);
      calfMuscle.position.set(0, -shinLen * 0.34, -0.016);
      knee.add(kneeCap, shin, calfMuscle);

      const ankle = new THREE.Group();
      ankle.position.set(0, -shinLen, 0);
      const ankleBall = new THREE.Mesh(new THREE.SphereGeometry(0.043 * buildScaleX, 8, 8), shoeMat);
      const heelUpper = new THREE.Mesh(new THREE.BoxGeometry(0.11 * buildScaleX, 0.062, 0.13), shoeMat);
      heelUpper.position.set(0, -0.032, 0.005);
      const heelSole = new THREE.Mesh(new THREE.BoxGeometry(0.116 * buildScaleX, 0.022, 0.136), soleMat);
      heelSole.position.set(0, -shoeHeight + 0.011, 0.005);
      ankle.add(ankleBall, heelUpper, heelSole);
      if (ch.shoeAccentColor) {
        const stripeL = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.02, 0.085), soleMat);
        stripeL.position.set(-0.056 * buildScaleX, -0.034, 0.015);
        const stripeR = stripeL.clone();
        stripeR.position.x = 0.056 * buildScaleX;
        ankle.add(stripeL, stripeR);
      }

      const toe = new THREE.Group();
      toe.position.set(0, -shoeHeight + 0.02, 0.07);
      const toeBox = new THREE.Mesh(new THREE.CylinderGeometry(0.045 * buildScaleX, 0.052 * buildScaleX, 0.11, 8), shoeMat);
      toeBox.rotation.x = Math.PI * 0.5;
      toeBox.scale.set(1.05, 1, 0.55);
      toeBox.position.set(0, 0.016, 0.045);
      const toeSole = new THREE.Mesh(new THREE.CylinderGeometry(0.048 * buildScaleX, 0.054 * buildScaleX, 0.114, 8), soleMat);
      toeSole.rotation.x = Math.PI * 0.5;
      toeSole.scale.set(1.08, 1, 0.24);
      toeSole.position.set(0, -0.008, 0.045);
      toe.add(toeBox, toeSole);

      ankle.add(toe);
      knee.add(ankle);
      hip.add(knee);
      return { hip, knee, ankle, toe };
    };
    const legRigL = makeArticulatedLeg(-1);
    const legRigR = makeArticulatedLeg(1);
    if (bindPlayerRefs) {
      this.footLeftLeg = legRigL.hip;
      this.footRightLeg = legRigR.hip;
    }

    pelvis.add(spine, legRigL.hip, legRigR.hip);
    bodyRoot.add(pelvis);
    person.add(bodyRoot);

    const rig: ArticulatedRig = {
      pelvis,
      spine,
      chest,
      neck,
      head,
      leftHip: legRigL.hip,
      leftKnee: legRigL.knee,
      leftAnkle: legRigL.ankle,
      leftToe: legRigL.toe,
      rightHip: legRigR.hip,
      rightKnee: legRigR.knee,
      rightAnkle: legRigR.ankle,
      rightToe: legRigR.toe,
      leftClavicle: armRigL.clavicle,
      leftShoulder: armRigL.shoulder,
      leftElbow: armRigL.elbow,
      leftWrist: armRigL.wrist,
      rightClavicle: armRigR.clavicle,
      rightShoulder: armRigR.shoulder,
      rightElbow: armRigR.elbow,
      rightWrist: armRigR.wrist,
      baseHipY,
      thighLen,
      shinLen,
      shoeHeight,
      legSpacing: 0.105 * buildScaleX
    };

    if (bindPlayerRefs) {
      this.playerRig = rig;
      this.rebuildRightHandEquippedMesh();
    }

    return { group: person, rig };
  }

  private buildDroppedRooflessProps(frameColor: string, neonColor: string) {
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.7 });
    const frameMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(frameColor), metalness: 0.6, roughness: 0.28 });
    const steelMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.2 });

    // Riderless crashed car (stays visibly stopped at crash spot)
    const dc = this.buildSportsCar(frameColor, neonColor, this.carConfig?.neonEnabled ?? true, false, true);
    dc.rotation.order = 'YXZ';
    dc.visible = false;
    if (this.graphicsQuality === 'ultra') {
      dc.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) obj.castShadow = true;
      });
    }
    this.droppedCarGroup = dc;
    this.scene.add(dc);

    const droppedCop = this.buildPoliceCar().copGroup;
    droppedCop.rotation.order = 'YXZ';
    droppedCop.visible = false;
    if (this.graphicsQuality === 'ultra') {
      droppedCop.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) obj.castShadow = true;
      });
    }
    this.droppedPoliceCarGroup = droppedCop;
    this.scene.add(droppedCop);

    // Riderless dropped motorcycle (with identical high-fidelity frame and crash deformation)
    const dm = this.buildMotorcycle(frameColor, neonColor, false, true);
    dm.rotation.order = 'YXZ';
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

  private buildSteamTrain(): THREE.Group {
    const group = new THREE.Group();
    const ironMat = new THREE.MeshStandardMaterial({ color: 0x18181b, metalness: 0.85, roughness: 0.28 });
    const boilerMat = new THREE.MeshStandardMaterial({ color: 0x27272a, metalness: 0.8, roughness: 0.32 });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.9, roughness: 0.18 });
    const redMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, metalness: 0.35, roughness: 0.38 });
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.85 });
    const goldMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    const coachCrimsonMat = new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.45, metalness: 0.2 });
    const windowGlassMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.2, transparent: true, opacity: 0.85 });

    // 1. Locomotive Chassis & Boiler
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.55, 7.4), ironMat);
    chassis.position.set(0, 0.85, 0.4);

    const boiler = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.25, 5.8, 18), boilerMat);
    boiler.rotation.z = Math.PI / 2;
    boiler.position.set(0, 1.95, 0.7);

    // Brass bands around boiler
    for (const bz of [-1.5, -0.3, 0.9, 2.1]) {
      const band = new THREE.Mesh(new THREE.TorusGeometry(1.27, 0.05, 8, 24), brassMat);
      band.rotation.y = Math.PI / 2;
      band.position.set(0, 1.95, bz);
      group.add(band);
    }

    // Front cowcatcher / pilot grill
    const pilotWedge = new THREE.Mesh(new THREE.ConeGeometry(1.35, 1.4, 4), ironMat);
    pilotWedge.rotation.y = Math.PI / 4;
    pilotWedge.rotation.x = Math.PI / 2;
    pilotWedge.position.set(0, 0.65, 4.3);

    // Front Smokebox Face & Headlight
    const smokeFace = new THREE.Mesh(new THREE.CylinderGeometry(1.22, 1.22, 0.3, 16), ironMat);
    smokeFace.rotation.x = Math.PI / 2;
    smokeFace.position.set(0, 1.95, 3.65);

    const headlightBox = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.7, 0.7), brassMat);
    headlightBox.position.set(0, 2.7, 3.8);
    const headlightLens = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 12), goldMat);
    headlightLens.position.set(0, 2.7, 4.16);

    const trainSpot = new THREE.SpotLight(0xfef08a, 4.5, 95, 0.45, 0.3, 1.2);
    trainSpot.position.set(0, 2.7, 4.2);
    trainSpot.target.position.set(0, 0.5, 40);
    group.add(trainSpot, trainSpot.target);
    this.trainSpotLight = trainSpot;

    // Smokestack & Domes
    const smokestack = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.44, 1.6, 14), ironMat);
    smokestack.position.set(0, 3.4, 2.6);
    const steamDome = new THREE.Mesh(new THREE.SphereGeometry(0.55, 14, 10), brassMat);
    steamDome.position.set(0, 3.1, 0.5);
    const sandDome = steamDome.clone();
    sandDome.position.z = -0.7;

    // Engineer Cab
    const cab = new THREE.Mesh(new THREE.BoxGeometry(2.8, 2.6, 2.4), ironMat);
    cab.position.set(0, 2.25, -2.5);
    const cabRoof = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.55, 2.8, 16, 1, false, 0, Math.PI), ironMat);
    cabRoof.rotation.z = Math.PI / 2;
    cabRoof.position.set(0, 3.55, -2.5);

    const cabWindowL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.8, 1.2), windowGlassMat);
    cabWindowL.position.set(-1.42, 2.5, -2.5);
    const cabWindowR = cabWindowL.clone();
    cabWindowR.position.x = 1.42;

    // Heavy Spoked Driving Wheels & Side Rods
    for (const wz of [-1.8, -0.6, 0.6, 1.8, 3.0]) {
      const wheelL = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.28, 18), redMat);
      wheelL.rotation.x = Math.PI / 2;
      wheelL.position.set(-1.46, 0.72, wz);
      const hubL = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.34, 12), brassMat);
      hubL.rotation.x = Math.PI / 2;
      hubL.position.set(-1.46, 0.72, wz);

      const wheelR = wheelL.clone();
      wheelR.position.x = 1.46;
      const hubR = hubL.clone();
      hubR.position.x = 1.46;
      group.add(wheelL, hubL, wheelR, hubR);
    }

    // Side connecting rods
    const rodL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 4.8), brassMat);
    rodL.position.set(-1.64, 0.62, 0.6);
    const rodR = rodL.clone();
    rodR.position.x = 1.64;

    // 2. Coal Tender Car
    const tender = new THREE.Mesh(new THREE.BoxGeometry(2.7, 1.8, 4.8), ironMat);
    tender.position.set(0, 1.65, -6.6);
    const coalHeap = new THREE.Mesh(new THREE.DodecahedronGeometry(1.2, 1), woodMat);
    coalHeap.scale.set(1.0, 0.55, 1.8);
    coalHeap.position.set(0, 2.35, -6.6);

    // 3. Two Classic Passenger Coaches
    const makeCoach = (zCenter: number) => {
      const coachGroup = new THREE.Group();
      coachGroup.position.set(0, 0, zCenter);

      const body = new THREE.Mesh(new THREE.BoxGeometry(2.85, 2.5, 7.4), coachCrimsonMat);
      body.position.y = 1.85;
      const roof = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.55, 7.5, 16, 1, false, 0, Math.PI), ironMat);
      roof.rotation.z = Math.PI / 2;
      roof.position.y = 3.1;

      // Window strips
      for (const side of [-1.44, 1.44]) {
        for (let winZ = -2.6; winZ <= 2.6; winZ += 1.3) {
          const win = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.8, 0.85), windowGlassMat);
          win.position.set(side, 2.1, winZ);
          coachGroup.add(win);
        }
      }

      // Bogie wheels
      for (const bz of [-2.4, 2.4]) {
        for (const wz of [-0.6, 0.6]) {
          const wL = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.2, 14), ironMat);
          wL.rotation.x = Math.PI / 2;
          wL.position.set(-1.38, 0.42, bz + wz);
          const wR = wL.clone();
          wR.position.x = 1.38;
          coachGroup.add(wL, wR);
        }
      }

      coachGroup.add(body, roof);
      return coachGroup;
    };

    const coach1 = makeCoach(-13.4);
    const coach2 = makeCoach(-21.4);

    group.add(
      chassis,
      boiler,
      pilotWedge,
      smokeFace,
      headlightBox,
      headlightLens,
      smokestack,
      steamDome,
      sandDome,
      cab,
      cabRoof,
      cabWindowL,
      cabWindowR,
      rodL,
      rodR,
      tender,
      coalHeap,
      coach1,
      coach2
    );

    group.visible = true;
    return group;
  }

  private buildElectricTrain(): THREE.Group {
    const group = new THREE.Group();
    const aeroMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, metalness: 0.8, roughness: 0.22 });
    const silverMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, metalness: 0.88, roughness: 0.18 });
    const stripeMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.05, transparent: true, opacity: 0.85 });
    const copperMat = new THREE.MeshStandardMaterial({ color: 0xb45309, metalness: 0.9, roughness: 0.2 });
    const ledWhiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

    // 1. Aerodynamic Bullet Locomotive
    const locoGroup = new THREE.Group();
    const mainBody = new THREE.Mesh(new THREE.BoxGeometry(2.8, 2.5, 8.2), silverMat);
    mainBody.position.set(0, 1.85, 0);

    const roofCap = new THREE.Mesh(new THREE.CylinderGeometry(1.42, 1.42, 8.2, 16, 1, false, 0, Math.PI), aeroMat);
    roofCap.rotation.z = Math.PI / 2;
    roofCap.position.set(0, 3.1, 0);

    // Sleek tapered aerodynamic nose
    const noseWedge = new THREE.Mesh(new THREE.ConeGeometry(1.65, 2.8, 4), aeroMat);
    noseWedge.rotation.y = Math.PI / 4;
    noseWedge.rotation.x = Math.PI / 2;
    noseWedge.position.set(0, 1.6, 5.2);

    // Sloped cockpit windshield
    const windshield = new THREE.Mesh(new THREE.BoxGeometry(2.5, 1.1, 1.6), glassMat);
    windshield.position.set(0, 2.35, 4.1);
    windshield.rotation.x = -0.45;

    // Twin High-Intensity LED Headlights
    for (const lx of [-0.9, 0.9]) {
      const led = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.22, 0.2), ledWhiteMat);
      led.position.set(lx, 1.35, 6.1);
      locoGroup.add(led);
    }

    const electricSpot = new THREE.SpotLight(0xe0f2fe, 5.0, 120, 0.42, 0.25, 1.1);
    electricSpot.position.set(0, 1.8, 6.2);
    electricSpot.target.position.set(0, 0.5, 50);
    locoGroup.add(electricSpot, electricSpot.target);
    this.electricSpotLight = electricSpot;

    // Roof Pantograph (Pick-up mechanism)
    const pantoBase = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.12, 1.6), stripeMat);
    pantoBase.position.set(0, 3.2, -1.8);
    const pantoArm1 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.1, 0.08), copperMat);
    pantoArm1.position.set(0, 3.7, -1.9);
    pantoArm1.rotation.x = 0.45;
    const pantoArm2 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.1, 0.08), copperMat);
    pantoArm2.position.set(0, 4.3, -1.5);
    pantoArm2.rotation.x = -0.55;
    const pantoHead = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.08, 0.3), copperMat);
    pantoHead.position.set(0, 4.8, -1.2);
    locoGroup.add(pantoBase, pantoArm1, pantoArm2, pantoHead);

    // Panoramic window strips
    for (const side of [-1.42, 1.42]) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.65, 5.6), glassMat);
      strip.position.set(side, 2.1, 0.2);
      locoGroup.add(strip);
    }

    // Bogie wheel sets
    for (const bz of [-2.6, 2.4]) {
      for (const wz of [-0.65, 0.65]) {
        const wL = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.22, 16), stripeMat);
        wL.rotation.x = Math.PI / 2;
        wL.position.set(-1.42, 0.48, bz + wz);
        const wR = wL.clone();
        wR.position.x = 1.42;
        locoGroup.add(wL, wR);
      }
    }

    locoGroup.add(mainBody, roofCap, noseWedge, windshield);

    // 2. Modern Commuter Passenger Coaches
    const makeElectricCar = (zCenter: number) => {
      const car = new THREE.Group();
      car.position.set(0, 0, zCenter);

      const cBody = new THREE.Mesh(new THREE.BoxGeometry(2.8, 2.5, 8.4), silverMat);
      cBody.position.y = 1.85;
      const cRoof = new THREE.Mesh(new THREE.CylinderGeometry(1.42, 1.42, 8.4, 16, 1, false, 0, Math.PI), aeroMat);
      cRoof.rotation.z = Math.PI / 2;
      cRoof.position.y = 3.1;

      for (const side of [-1.42, 1.42]) {
        const strip = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.65, 7.2), glassMat);
        strip.position.set(side, 2.1, 0);
        car.add(strip);
      }

      for (const bz of [-2.8, 2.8]) {
        for (const wz of [-0.65, 0.65]) {
          const wL = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.22, 16), stripeMat);
          wL.rotation.x = Math.PI / 2;
          wL.position.set(-1.42, 0.48, bz + wz);
          const wR = wL.clone();
          wR.position.x = 1.42;
          car.add(wL, wR);
        }
      }

      car.add(cBody, cRoof);
      return car;
    };

    const car1 = makeElectricCar(-9.2);
    const car2 = makeElectricCar(-18.4);

    group.add(locoGroup, car1, car2);
    group.visible = true;
    return group;
  }

  private isPointOnRoad(x: number, z: number, margin = 1.5): boolean {
    const inRect = (cx: number, cz: number, w: number, d: number) =>
      x >= cx - w * 0.5 - margin &&
      x <= cx + w * 0.5 + margin &&
      z >= cz - d * 0.5 - margin &&
      z <= cz + d * 0.5 + margin;

    // The Jounnte roads
    if (
      inRect(1680, 1035, 28, 1390) ||
      inRect(1520, 1035, 32, 1390) ||
      inRect(1360, 1035, 28, 1390) ||
      inRect(1200, 1035, 32, 1390) ||
      inRect(1040, 1235, 28, 990) ||
      inRect(880, 1060, 28, 640) ||
      inRect(1392.5, 1640, 705, 28) ||
      inRect(1392.5, 1480, 705, 32) ||
      inRect(1237.5, 1320, 1015, 28) ||
      inRect(1237.5, 1160, 1015, 32) ||
      inRect(1237.5, 1000, 1015, 28) ||
      inRect(1237.5, 880, 1015, 32) ||
      inRect(1392.5, 720, 705, 30) ||
      inRect(1392.5, 560, 705, 28) ||
      inRect(1392.5, 380, 705, 28)
    ) {
      return true;
    }

    // The Chamed & Bridges
    if (
      inRect(360, 0, 28, 1840) ||
      inRect(200, -160, 32, 2480) ||
      inRect(40, -160, 30, 2480) ||
      inRect(-140, -160, 28, 2480) ||
      inRect(-320, -1280, 28, 420) ||
      inRect(-540, -1280, 28, 420) ||
      inRect(-320, 880, 1480, 34) ||
      inRect(-360, 900, 28, 380) ||
      inRect(-600, 900, 28, 380) ||
      inRect(-840, 900, 28, 380) ||
      inRect(-1000, 900, 26, 380) ||
      inRect(110, 720, 620, 28) ||
      inRect(110, 520, 620, 28) ||
      inRect(110, 320, 620, 28) ||
      inRect(110, 120, 620, 28) ||
      inRect(110, -80, 620, 28) ||
      inRect(110, -280, 620, 28) ||
      inRect(110, -480, 620, 28) ||
      inRect(110, -680, 620, 28) ||
      inRect(40, -880, 620, 30) ||
      inRect(40, -1080, 640, 30) ||
      inRect(-240, -1280, 980, 34) ||
      inRect(560, 880, 400, 32) ||
      inRect(-900, -1280, 440, 32) ||
      inRect(1200, -580, 32, 1840) ||
      inRect(40, -1500, 2320, 32)
    ) {
      return true;
    }

    // The Laymed
    if (
      inRect(-1680, -1180, 28, 1100) ||
      inRect(-1500, -1180, 28, 1100) ||
      inRect(-1320, -1180, 32, 1100) ||
      inRect(-1140, -1180, 30, 1100) ||
      inRect(-1410, -700, 700, 28) ||
      inRect(-1410, -900, 700, 28) ||
      inRect(-1410, -1100, 700, 28) ||
      inRect(-1410, -1280, 700, 34) ||
      inRect(-1410, -1500, 700, 34) ||
      inRect(-1410, -1660, 700, 28)
    ) {
      return true;
    }

    return false;
  }

  private isInsideRailwayBuildingFootprint(x: number, z: number): boolean {
    const pads: Array<[number, number, number, number]> = [
      [1080, 1160, 1034, 1126], // Estação Central Elevada The Jounnte
      [1082, 1158, 598, 682],   // Terminal Ferroviário das Docas
      [1548, 1652, 906, 974],   // Pátio Elevado Desvio Elétrico
      [252, 312, -222, -138],   // Estação Histórica The Chamed
      [72, 168, -430, -360]     // Serraria Elevada Desvio a Vapor
    ];
    for (const [minX, maxX, minZ, maxZ] of pads) {
      if (x >= minX && x <= maxX && z >= minZ && z <= maxZ) return true;
    }
    return false;
  }

  private initRailroadCurves() {
    // 1. LINHA EXPRESSA ELÉTRICA ELEVADA (Viadutos urbanos + Estações sobre prédios)
    const electricPoints: THREE.Vector3[] = [
      new THREE.Vector3(1120, 26, 1080), // Estação Central Elevada The Jounnte (Topo do Prédio)
      new THREE.Vector3(1185, 26.5, 1185), // Saída Norte para Avenida X=1200
      new THREE.Vector3(1200, 27, 1235), // Viaduto Norte sobre Avenida X=1200 (sul do Monte Alta Vista)
      new THREE.Vector3(1360, 27, 1225), // Curva Leste acima da cidade sem tocar montanha
      new THREE.Vector3(1510, 27, 1140), // Viaduto Leste sobre Avenida X=1520
      new THREE.Vector3(1520, 27, 1060), // Agulha de Desvio Elevada (Pátio Leste)
      new THREE.Vector3(1520, 27, 985),  // Reta Sul sobre Avenida X=1520
      new THREE.Vector3(1360, 27, 1000), // Viaduto Central sobre Rua Z=1000
      new THREE.Vector3(1200, 28, 860),  // Viaduto Centro Financeiro sobre X=1200
      new THREE.Vector3(1200, 28, 520),  // Viaduto Sul sobre X=1200 (8m acima da linha a vapor)
      new THREE.Vector3(1040, 28, 445),  // Passagem Elevada Sul sobre Praia Leste
      new THREE.Vector3(840, 26, 480),   // Viaduto Panorâmico da Praia
      new THREE.Vector3(820, 25, 680),   // Viaduto Orla Norte
      new THREE.Vector3(1020, 26, 800),  // Aproximação Sul Downtown
      new THREE.Vector3(1110, 26, 940)   // Entrada Sul para Estação Central Elevada
    ];
    this.railroadElectricCurve = new THREE.CatmullRomCurve3(electricPoints, true, 'centripetal');

    // Desvio Elétrico Elevado -> Pátio sobre Prédio no bloco [1540..1660] x [900..980]
    const electricSidingPoints: THREE.Vector3[] = [
      new THREE.Vector3(1520, 27, 1060),
      new THREE.Vector3(1555, 27, 1005),
      new THREE.Vector3(1595, 27, 955),
      new THREE.Vector3(1638, 27, 922)
    ];
    this.railroadElectricSidingCurve = new THREE.CatmullRomCurve3(electricSidingPoints, false, 'centripetal');

    // 2. LINHA HISTÓRICA A VAPOR ELEVADA (Viadutos de aço/pedra + Estações em topos de edifícios)
    const steamPoints: THREE.Vector3[] = [
      new THREE.Vector3(282, 20, -180),  // Estação Histórica The Chamed (Topo do Depósito)
      new THREE.Vector3(235, 20, -290),  // Viaduto sobre Rua Z=-280
      new THREE.Vector3(200, 20, -380),  // Agulha da Serraria Elevada sobre X=200
      new THREE.Vector3(120, 19.5, -680), // Viaduto Vale dos Pinheiros
      new THREE.Vector3(40, 19, -960),   // Viaduto sobre Avenida X=40
      new THREE.Vector3(140, 19, -1320), // Viaduto Industrial Sul
      new THREE.Vector3(460, 19.5, -1420), // Ponte Ferroviária Costeira sobre o Mar
      new THREE.Vector3(820, 20, -1100), // Grande Viaduto Marítimo da Baía
      new THREE.Vector3(920, 20, -520),  // Reta Marítima
      new THREE.Vector3(980, 20, 120),   // Aproximação Costeira do Porto
      new THREE.Vector3(1085, 20, 420),  // Viaduto de Acesso ao Porto
      new THREE.Vector3(1120, 20, 640),  // Terminal Ferroviário das Docas (Topo do Edifício Portuário)
      new THREE.Vector3(1055, 20, 725),  // Cruzamento Elevado sobre Z=720
      new THREE.Vector3(920, 20, 805),   // Viaduto Norte da Praia
      new THREE.Vector3(760, 20, 880),   // Viaduto Elevado sobre Ponte da Fronteira
      new THREE.Vector3(520, 20, 880),   // Travessia Alta sobre Ponte da Fronteira
      new THREE.Vector3(290, 20, 880),   // Viaduto sobre Avenida Principal
      new THREE.Vector3(200, 20, 720),   // Viaduto Norte The Chamed sobre X=200
      new THREE.Vector3(200, 20, 420),   // Viaduto Florestal sobre X=200 (fora da Mansão)
      new THREE.Vector3(200, 20, 100),   // Viaduto sobre X=200
      new THREE.Vector3(265, 20, -60)    // Entrada Norte para Estação Histórica
    ];
    this.railroadSteamCurve = new THREE.CatmullRomCurve3(steamPoints, true, 'centripetal');

    // Desvio a Vapor Elevado -> Serraria Elevada sobre prédio no bloco [65..175] x [-455..-305]
    const steamSidingPoints: THREE.Vector3[] = [
      new THREE.Vector3(200, 20, -380),
      new THREE.Vector3(158, 20, -392),
      new THREE.Vector3(115, 20, -396),
      new THREE.Vector3(78, 20, -398)
    ];
    this.railroadSteamSidingCurve = new THREE.CatmullRomCurve3(steamSidingPoints, false, 'centripetal');

    // Sample all curves for building height clearance checks
    this.viaductClearanceSamples = [];
    const sampleCurve = (curve: THREE.CatmullRomCurve3, count: number) => {
      for (let i = 0; i <= count; i++) {
        const pt = curve.getPointAt(i / count);
        this.viaductClearanceSamples.push({ x: pt.x, y: pt.y, z: pt.z });
      }
    };
    sampleCurve(this.railroadElectricCurve, 220);
    sampleCurve(this.railroadElectricSidingCurve, 40);
    sampleCurve(this.railroadSteamCurve, 260);
    sampleCurve(this.railroadSteamSidingCurve, 40);
  }

  private getMinRailYNearBox(minX: number, maxX: number, minZ: number, maxZ: number, pad: number): number {
    let minY = Infinity;
    for (let i = 0; i < this.viaductClearanceSamples.length; i++) {
      const s = this.viaductClearanceSamples[i];
      if (s.x >= minX - pad && s.x <= maxX + pad && s.z >= minZ - pad && s.z <= maxZ + pad) {
        if (s.y < minY) minY = s.y;
      }
    }
    return minY;
  }

  private buildPhysicalTrack(
    curve: THREE.CatmullRomCurve3,
    segmentCount: number,
    tieMat: THREE.Material,
    railMat: THREE.Material,
    ballastMat: THREE.Material,
    tieWidth: number,
    isClosed: boolean,
    addCatenary = false
  ): THREE.Group {
    const trackGroup = new THREE.Group();
    const tieGeo = new THREE.BoxGeometry(tieWidth, 0.18, 0.42);
    const tiesMesh = new THREE.InstancedMesh(tieGeo, tieMat, segmentCount);

    const railGeo = new THREE.BoxGeometry(0.12, 0.16, 1);
    const leftRailsMesh = new THREE.InstancedMesh(railGeo, railMat, segmentCount);
    const rightRailsMesh = new THREE.InstancedMesh(railGeo, railMat, segmentCount);

    const ballastGeo = new THREE.BoxGeometry(tieWidth + 0.6, 0.14, 1);
    const ballastMesh = new THREE.InstancedMesh(ballastGeo, ballastMat, segmentCount);

    const viaductDeckGeo = new THREE.BoxGeometry(tieWidth + 2.6, 1.15, 1);
    const viaductDeckMat = new THREE.MeshStandardMaterial({
      color: addCatenary ? 0x64748b : 0x475569,
      roughness: 0.72,
      metalness: addCatenary ? 0.25 : 0.45
    });
    const viaductDeckMesh = new THREE.InstancedMesh(viaductDeckGeo, viaductDeckMat, segmentCount);

    const parapetGeo = new THREE.BoxGeometry(0.28, 0.88, 1);
    const parapetMat = new THREE.MeshStandardMaterial({
      color: addCatenary ? 0x94a3b8 : 0x334155,
      roughness: 0.55,
      metalness: 0.4
    });
    const leftParapetMesh = new THREE.InstancedMesh(parapetGeo, parapetMat, segmentCount);
    const rightParapetMesh = new THREE.InstancedMesh(parapetGeo, parapetMat, segmentCount);

    const dummyB = new THREE.Object3D();
    const dummy = new THREE.Object3D();
    const dummyL = new THREE.Object3D();
    const dummyR = new THREE.Object3D();
    const dummyDeck = new THREE.Object3D();
    const dummyPL = new THREE.Object3D();
    const dummyPR = new THREE.Object3D();

    const catenarySteelMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4, metalness: 0.8 });
    const wireMat = new THREE.MeshBasicMaterial({ color: 0x94a3b8 });
    const insulatorMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.3 });
    const pierConcreteMat = new THREE.MeshStandardMaterial({
      color: addCatenary ? 0x475569 : 0x3f3f46,
      roughness: 0.8,
      metalness: addCatenary ? 0.2 : 0.45
    });

    const pierStride = Math.max(6, Math.round(segmentCount / 46));
    const parapetOffset = tieWidth * 0.5 + 1.15;

    for (let i = 0; i < segmentCount; i++) {
      const t1 = i / segmentCount;
      const t2 = (i + 1) / segmentCount;
      const p1 = curve.getPointAt(t1);
      const p2 = curve.getPointAt(isClosed ? (t2 % 1) : Math.min(1, t2));

      const midX = (p1.x + p2.x) * 0.5;
      const midY = (p1.y + p2.y) * 0.5;
      const midZ = (p1.z + p2.z) * 0.5;

      const tangent = p2.clone().sub(p1);
      const segLen = Math.max(0.6, tangent.length());
      const horizLen = Math.max(0.001, Math.hypot(tangent.x, tangent.z));
      const pitch = Math.atan2(tangent.y, horizLen);
      tangent.normalize();

      const heading = Math.atan2(tangent.x, tangent.z);
      const normalX = -tangent.z / Math.max(0.001, Math.hypot(tangent.x, tangent.z));
      const normalZ = tangent.x / Math.max(0.001, Math.hypot(tangent.x, tangent.z));

      // 1. Ballast Bed
      dummyB.rotation.order = 'YXZ';
      dummyB.position.set(midX, midY - 0.04, midZ);
      dummyB.rotation.set(-pitch, heading, 0);
      dummyB.scale.set(1, 1, segLen * 1.06);
      dummyB.updateMatrix();
      ballastMesh.setMatrixAt(i, dummyB.matrix);

      // 2. Tie (Sleeper)
      dummy.rotation.order = 'YXZ';
      dummy.position.set(p1.x, p1.y + 0.04, p1.z);
      dummy.rotation.set(0, heading + Math.PI / 2, -pitch);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      tiesMesh.setMatrixAt(i, dummy.matrix);

      // 3. Left Rail (offset -0.9m)
      dummyL.rotation.order = 'YXZ';
      dummyL.position.set(midX - normalX * 0.9, midY + 0.12, midZ - normalZ * 0.9);
      dummyL.rotation.set(-pitch, heading, 0);
      dummyL.scale.set(1, 1, segLen * 1.04);
      dummyL.updateMatrix();
      leftRailsMesh.setMatrixAt(i, dummyL.matrix);

      // 4. Right Rail (offset +0.9m)
      dummyR.rotation.order = 'YXZ';
      dummyR.position.set(midX + normalX * 0.9, midY + 0.12, midZ + normalZ * 0.9);
      dummyR.rotation.set(-pitch, heading, 0);
      dummyR.scale.set(1, 1, segLen * 1.04);
      dummyR.updateMatrix();
      rightRailsMesh.setMatrixAt(i, dummyR.matrix);

      // 5. Elevated Viaduct Box-Girder Deck & Safety Parapets
      dummyDeck.rotation.order = 'YXZ';
      dummyDeck.position.set(midX, midY - 0.68, midZ);
      dummyDeck.rotation.set(-pitch, heading, 0);
      dummyDeck.scale.set(1, 1, segLen * 1.08);
      dummyDeck.updateMatrix();
      viaductDeckMesh.setMatrixAt(i, dummyDeck.matrix);

      dummyPL.rotation.order = 'YXZ';
      dummyPL.position.set(midX - normalX * parapetOffset, midY + 0.25, midZ - normalZ * parapetOffset);
      dummyPL.rotation.set(-pitch, heading, 0);
      dummyPL.scale.set(1, 1, segLen * 1.06);
      dummyPL.updateMatrix();
      leftParapetMesh.setMatrixAt(i, dummyPL.matrix);

      dummyPR.rotation.order = 'YXZ';
      dummyPR.position.set(midX + normalX * parapetOffset, midY + 0.25, midZ + normalZ * parapetOffset);
      dummyPR.rotation.set(-pitch, heading, 0);
      dummyPR.scale.set(1, 1, segLen * 1.06);
      dummyPR.updateMatrix();
      rightParapetMesh.setMatrixAt(i, dummyPR.matrix);

      // 6. Road-Avoiding Structural Viaduct Piers (placed outside road lanes & station buildings)
      if (i % pierStride === 0 && !this.isInsideRailwayBuildingFootprint(p1.x, p1.z)) {
        const groundY = Math.max(-1.0, this.getTerrainHeight(p1.x, p1.z));
        const clearH = p1.y - 1.25 - groundY;
        if (clearH > 2.5) {
          if (!this.isPointOnRoad(p1.x, p1.z, 2.4)) {
            // Single Central T-Pier off the road
            const pierH = clearH + 1.5;
            const col = new THREE.Mesh(new THREE.BoxGeometry(1.75, pierH, 1.75), pierConcreteMat);
            col.position.set(p1.x, groundY - 1.2 + pierH / 2, p1.z);
            const cap = new THREE.Mesh(new THREE.BoxGeometry(tieWidth + 2.4, 0.85, 2.1), pierConcreteMat);
            cap.position.set(p1.x, p1.y - 1.5, p1.z);
            cap.rotation.y = heading;
            trackGroup.add(col, cap);

            if (!this.isPointInsideBuilding(p1.x, p1.z, 0.2)) {
              this.addCylinderCollider({
                x: p1.x,
                z: p1.z,
                radius: 0.95,
                minY: groundY - 0.5,
                topY: p1.y - 1.0
              });
            }
          } else {
            // Viaduct is spanning over a road: use Twin Portal Straddle Columns placed OFF the asphalt!
            let foundSpan = false;
            for (const halfSpan of [19, 22, 25]) {
              const lx = p1.x - normalX * halfSpan;
              const lz = p1.z - normalZ * halfSpan;
              const rx = p1.x + normalX * halfSpan;
              const rz = p1.z + normalZ * halfSpan;
              if (!this.isPointOnRoad(lx, lz, 1.6) && !this.isPointOnRoad(rx, rz, 1.6)) {
                const lGround = Math.max(-1.0, this.getTerrainHeight(lx, lz));
                const rGround = Math.max(-1.0, this.getTerrainHeight(rx, rz));
                const lH = p1.y - 1.25 - lGround + 1.4;
                const rH = p1.y - 1.25 - rGround + 1.4;
                if (lH > 2.0 && rH > 2.0) {
                  const colL = new THREE.Mesh(new THREE.BoxGeometry(1.4, lH, 1.4), pierConcreteMat);
                  colL.position.set(lx, lGround - 1.0 + lH / 2, lz);
                  const colR = new THREE.Mesh(new THREE.BoxGeometry(1.4, rH, 1.4), pierConcreteMat);
                  colR.position.set(rx, rGround - 1.0 + rH / 2, rz);
                  const beam = new THREE.Mesh(new THREE.BoxGeometry(halfSpan * 2 + 1.8, 0.95, 1.6), pierConcreteMat);
                  beam.position.set(p1.x, p1.y - 1.65, p1.z);
                  beam.rotation.y = heading;
                  trackGroup.add(colL, colR, beam);
                  this.addCylinderCollider({ x: lx, z: lz, radius: 0.78, minY: lGround - 0.5, topY: p1.y - 1.0 });
                  this.addCylinderCollider({ x: rx, z: rz, radius: 0.78, minY: rGround - 0.5, topY: p1.y - 1.0 });
                  foundSpan = true;
                  break;
                }
              }
            }
            if (!foundSpan) {
              // Continuous elevated box-girder spans cleanly over wide intersection without dropping piers on asphalt
            }
          }
        }
      }

      // 7. Overhead Catenary Electrification Masts (Every ~11 segments on electric line)
      if (addCatenary && i % 11 === 0) {
        const mast = new THREE.Group();
        mast.position.set(p1.x + normalX * 2.35, p1.y, p1.z + normalZ * 2.35);
        mast.rotation.y = heading;

        const pylon = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 5.8, 8), catenarySteelMat);
        pylon.position.y = 2.9;

        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, 2.5), catenarySteelMat);
        arm.position.set(-1.18, 5.2, 0);
        arm.rotation.y = Math.PI / 2;

        const insulator = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.35, 8), insulatorMat);
        insulator.position.set(-1.18, 4.95, 0);

        const wireSeg = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, segLen * 11, 4), wireMat);
        wireSeg.rotation.x = Math.PI / 2 - pitch;
        wireSeg.position.set(-1.18, 4.8, segLen * 5.5);

        mast.add(pylon, arm, insulator, wireSeg);
        trackGroup.add(mast);
      }
    }

    tiesMesh.instanceMatrix.needsUpdate = true;
    leftRailsMesh.instanceMatrix.needsUpdate = true;
    rightRailsMesh.instanceMatrix.needsUpdate = true;
    ballastMesh.instanceMatrix.needsUpdate = true;
    viaductDeckMesh.instanceMatrix.needsUpdate = true;
    leftParapetMesh.instanceMatrix.needsUpdate = true;
    rightParapetMesh.instanceMatrix.needsUpdate = true;

    trackGroup.add(
      viaductDeckMesh,
      leftParapetMesh,
      rightParapetMesh,
      ballastMesh,
      tiesMesh,
      leftRailsMesh,
      rightRailsMesh
    );
    return trackGroup;
  }

  private buildBufferStopBarrier(position: THREE.Vector3, heading: number, isModern = false): THREE.Group {
    const group = new THREE.Group();
    group.position.copy(position);
    group.rotation.y = heading;

    const steelMat = new THREE.MeshStandardMaterial({
      color: isModern ? 0x334155 : 0x1f2937,
      metalness: 0.85,
      roughness: 0.3
    });
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x3f2212, roughness: 0.95 });
    const redMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 });
    const hazardMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });

    // 1. Heavy base anchor clamped over both rails
    const base = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.45, 1.4), isModern ? steelMat : woodMat);
    base.position.y = 0.22;

    // 2. Triangular A-frame stanchions
    for (const sx of [-1.1, 1.1]) {
      const leg1 = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.8, 0.22), steelMat);
      leg1.position.set(sx, 1.0, -0.4);
      leg1.rotation.x = -0.35;
      const leg2 = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.8, 0.22), steelMat);
      leg2.position.set(sx, 1.0, 0.3);
      leg2.rotation.x = 0.35;
      group.add(leg1, leg2);
    }

    // 3. Heavy impact buffer crossbeam
    const beam = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.65, 0.45), isModern ? steelMat : woodMat);
    beam.position.set(0, 1.35, 0);

    // 4. Twin hydraulic circular buffer shock heads
    for (const bx of [-0.9, 0.9]) {
      const shockPiston = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.45, 12), steelMat);
      shockPiston.rotation.x = Math.PI / 2;
      shockPiston.position.set(bx, 1.35, -0.28);

      const bufferPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.14, 16), redMat);
      bufferPlate.rotation.x = Math.PI / 2;
      bufferPlate.position.set(bx, 1.35, -0.52);

      const bufferCenter = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.16, 12), whiteMat);
      bufferCenter.rotation.x = Math.PI / 2;
      bufferCenter.position.set(bx, 1.35, -0.53);

      group.add(shockPiston, bufferPlate, bufferCenter);
    }

    // 5. Reflective Hazard Chevrons & Sign
    const signPlate = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.65, 0.08), hazardMat);
    signPlate.position.set(0, 2.1, -0.05);

    // Top blinking red safety LED lantern
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), new THREE.MeshBasicMaterial({ color: 0xff0000 }));
    beacon.position.set(0, 2.55, -0.05);

    group.add(base, beam, signPlate, beacon);
    return group;
  }

  private addStationAccessRamp(
    x: number,
    z: number,
    baseY: number,
    topY: number,
    sideSign: 1 | -1,
    mat: THREE.Material,
    railMat: THREE.Material
  ): THREE.Group {
    const grp = new THREE.Group();
    const rampLen = 46;
    const rampW = 4.2;
    const rise = Math.max(2, topY - baseY);
    const slopeLen = Math.hypot(rampLen, rise);
    const angle = Math.atan2(rise, rampLen);

    // Ramp slab running along Z from z - sideSign * rampLen (ground) up to z (rooftop)
    const startZ = z - sideSign * rampLen;
    const endZ = z;
    const midZ = (startZ + endZ) * 0.5;
    const midY = (baseY + topY) * 0.5;

    const slab = new THREE.Mesh(new THREE.BoxGeometry(rampW, 0.6, slopeLen), mat);
    slab.position.set(x, midY - 0.28, midZ);
    slab.rotation.x = sideSign > 0 ? -angle : angle;
    grp.add(slab);

    // Safety guardrails along ramp edges
    for (const rx of [-rampW * 0.45, rampW * 0.45]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.9, slopeLen), railMat);
      rail.position.set(x + rx, midY + 0.45, midZ);
      rail.rotation.x = sideSign > 0 ? -angle : angle;
      grp.add(rail);
    }

    // Support pillars under ramp
    for (const frac of [0.35, 0.7]) {
      const pz = startZ + (endZ - startZ) * frac;
      const py = baseY + rise * frac;
      const colH = py - baseY + 1.0;
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.85, colH, 0.85), railMat);
      col.position.set(x, baseY - 0.8 + colH / 2, pz);
      grp.add(col);
    }

    this.stationRamps.push({
      minX: x - rampW * 0.55,
      maxX: x + rampW * 0.55,
      minZ: Math.min(startZ, endZ) - 0.6,
      maxZ: Math.max(startZ, endZ) + 0.6,
      axis: 'z',
      startCoord: startZ,
      endCoord: endZ,
      baseY,
      topY
    });

    // Horizontal top landing bridge connecting exterior ramp onto the station rooftop deck
    const bridgeToRoof = sideSign > 0 ? -5.0 : 5.0;
    const bridgeMidX = x + bridgeToRoof * 0.5;
    const bridgeLenX = Math.abs(bridgeToRoof) + rampW;
    const landing = new THREE.Mesh(new THREE.BoxGeometry(bridgeLenX, 0.7, 6.0), mat);
    landing.position.set(bridgeMidX, topY - 0.35, endZ);
    grp.add(landing);

    this.elevatedPlatforms.push({
      minX: Math.min(x - rampW * 0.5, x + bridgeToRoof - 2.0),
      maxX: Math.max(x + rampW * 0.5, x + bridgeToRoof + 2.0),
      minZ: endZ - 3.0,
      maxZ: endZ + 3.0,
      topY
    });

    return grp;
  }

  private buildElectricCentralStation(pos: THREE.Vector3, heading: number): THREE.Group {
    const station = new THREE.Group();
    const groundY = this.getTerrainHeight(pos.x, pos.z);
    const roofDeckY = pos.y;
    const bldgH = Math.max(12, roofDeckY - groundY + 1.5);
    const bldgW = 58;
    const bldgD = 78;

    // 1. Multi-story Commercial Station Building below the rooftop platforms (off-road block [1060..1180] x [1020..1140])
    const facadeTex = this.createBuildingTexture('#38bdf8', '#1e293b');
    const bldgMat = new THREE.MeshStandardMaterial({ map: facadeTex, roughness: 0.45, metalness: 0.2 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35, metalness: 0.7 });
    const concreteMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.82 });
    const safetyStripeMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.4 });
    const glassRoofMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.1, transparent: true, opacity: 0.72 });
    const steelArchMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.85 });
    const signMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const warmLightMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });

    const bldgBody = new THREE.Mesh(new THREE.BoxGeometry(bldgW, bldgH, bldgD), bldgMat);
    bldgBody.position.set(pos.x, groundY - 1.5 + bldgH / 2, pos.z);
    if (this.graphicsQuality === 'ultra') {
      bldgBody.castShadow = true;
      bldgBody.receiveShadow = true;
    }
    this.scene.add(bldgBody);

    // Rooftop Structural Concourse Deck & Parapet Crown
    const roofDeck = new THREE.Mesh(new THREE.BoxGeometry(bldgW + 3, 0.9, bldgD + 3), concreteMat);
    roofDeck.position.set(pos.x, roofDeckY - 0.55, pos.z);
    this.scene.add(roofDeck);

    // Glowing Cyan Station Crown Band
    const crownBand = new THREE.Mesh(new THREE.BoxGeometry(bldgW + 1.2, 1.3, bldgD + 1.2), signMat);
    crownBand.position.set(pos.x, roofDeckY - 1.4, pos.z);
    this.scene.add(crownBand);

    // Register solid building collider with walkable rooftop!
    this.addBoxCollider({
      minX: pos.x - bldgW / 2,
      maxX: pos.x + bldgW / 2,
      minZ: pos.z - bldgD / 2,
      maxZ: pos.z + bldgD / 2,
      biome: 'city',
      minY: groundY - 1.5,
      topY: roofDeckY - 0.1,
      walkableTop: true
    });

    // Walkable Exterior Pedestrian Access Ramp strictly outside bldgBody (maxX=1149) and off X=1200 road (1184..1216)
    const ramp = this.addStationAccessRamp(pos.x + 32.5, pos.z + 24, groundY, roofDeckY + 0.85, 1, concreteMat, trimMat);
    this.scene.add(ramp);

    // 2. Rooftop Boarding Platforms, Arch Canopies & Totem
    station.position.copy(pos);
    station.rotation.y = heading;

    const platHalfW = 2.6;
    for (const px of [-4.2, 4.2]) {
      const platform = new THREE.Mesh(new THREE.BoxGeometry(platHalfW * 2, 0.85, 56), concreteMat);
      platform.position.set(px, 0.42, 0);

      const safetyLine = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.04, 55.8), safetyStripeMat);
      safetyLine.position.set(px + (px > 0 ? -2.2 : 2.2), 0.87, 0);

      for (const bz of [-18, 0, 18]) {
        const bench = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.45, 0.7), steelArchMat);
        bench.position.set(px, 1.05, bz);
        station.add(bench);
      }
      station.add(platform, safetyLine);

      // Register walkable elevated platform surface
      const cosH = Math.cos(heading);
      const sinH = Math.sin(heading);
      const wx = pos.x + px * cosH;
      const wz = pos.z - px * sinH;
      this.elevatedPlatforms.push({
        minX: wx - 3.2,
        maxX: wx + 3.2,
        minZ: wz - 28.5,
        maxZ: wz + 28.5,
        topY: roofDeckY + 0.85
      });
    }

    for (let az = -22; az <= 22; az += 11) {
      const arch = new THREE.Mesh(new THREE.TorusGeometry(6.4, 0.2, 8, 24, Math.PI), steelArchMat);
      arch.position.set(0, 0.8, az);
      station.add(arch);

      for (const lx of [-4.2, 4.2]) {
        const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.26, 8), warmLightMat);
        lamp.position.set(lx, 4.6, az);
        station.add(lamp);
      }
    }

    const glassRoof = new THREE.Mesh(new THREE.CylinderGeometry(6.5, 6.5, 48, 24, 1, true, 0, Math.PI), glassRoofMat);
    glassRoof.rotation.z = Math.PI / 2;
    glassRoof.position.set(0, 0.8, 0);
    station.add(glassRoof);

    const totem = new THREE.Mesh(new THREE.BoxGeometry(0.35, 3.8, 9.0), steelArchMat);
    totem.position.set(7.4, 1.9, 0);
    const signScreen = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1.3, 8.4), signMat);
    signScreen.position.set(7.4, 2.8, 0);
    station.add(totem, signScreen);

    return station;
  }

  private buildSteamHistoricStation(pos: THREE.Vector3, heading: number): THREE.Group {
    const station = new THREE.Group();
    const groundY = this.getTerrainHeight(pos.x, pos.z);
    const roofDeckY = pos.y;
    const bldgH = Math.max(10, roofDeckY - groundY + 1.5);
    const bldgW = 48;
    const bldgD = 68;

    const brickTex = this.createBuildingTexture('#fbbf24', '#5c2d16');
    const bldgMat = new THREE.MeshStandardMaterial({ map: brickTex, roughness: 0.72 });
    const timberMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.92 });
    const darkWoodMat = new THREE.MeshStandardMaterial({ color: 0x271306, roughness: 0.95 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.88 });
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x78716c, roughness: 0.86 });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.35, metalness: 0.85 });
    const lanternMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });

    // 1. Heritage Brick Depot Building below rooftop platform (off-road block [230..335] x [-255..-105])
    const bldgBody = new THREE.Mesh(new THREE.BoxGeometry(bldgW, bldgH, bldgD), bldgMat);
    bldgBody.position.set(pos.x, groundY - 1.5 + bldgH / 2, pos.z);
    if (this.graphicsQuality === 'ultra') {
      bldgBody.castShadow = true;
      bldgBody.receiveShadow = true;
    }
    this.scene.add(bldgBody);

    const roofDeck = new THREE.Mesh(new THREE.BoxGeometry(bldgW + 3, 0.9, bldgD + 3), stoneMat);
    roofDeck.position.set(pos.x, roofDeckY - 0.55, pos.z);
    this.scene.add(roofDeck);

    this.addBoxCollider({
      minX: pos.x - bldgW / 2,
      maxX: pos.x + bldgW / 2,
      minZ: pos.z - bldgD / 2,
      maxZ: pos.z + bldgD / 2,
      biome: 'forest',
      minY: groundY - 1.5,
      topY: roofDeckY - 0.1,
      walkableTop: true
    });

    // Walkable Exterior Timber/Stone Ramp strictly outside West wall (minX=258) and off X=200 road (184..216)
    const ramp = this.addStationAccessRamp(pos.x - 27.5, pos.z + 4, groundY, roofDeckY + 0.78, -1, timberMat, darkWoodMat);
    this.scene.add(ramp);

    // 2. Rooftop Wooden Platform, Gabled Roof & Brass Water Crane
    station.position.copy(pos);
    station.rotation.y = heading;

    const platform = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.78, 50), timberMat);
    platform.position.set(4.2, 0.39, 0);
    station.add(platform);

    this.elevatedPlatforms.push({
      minX: pos.x - 18,
      maxX: pos.x + 18,
      minZ: pos.z - 27,
      maxZ: pos.z + 27,
      topY: roofDeckY + 0.78
    });

    const depotRoof = new THREE.Mesh(new THREE.ConeGeometry(5.4, 3.2, 4), roofMat);
    depotRoof.rotation.y = Math.PI / 4;
    depotRoof.position.set(4.4, 4.9, 0);
    depotRoof.scale.set(0.82, 0.7, 4.6);
    station.add(depotRoof);

    for (const cz of [-18, -9, 0, 9, 18]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 3.9, 6), darkWoodMat);
      col.position.set(4.4, 2.25, cz);
      const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), lanternMat);
      lantern.position.set(3.4, 3.4, cz);
      station.add(col, lantern);
    }

    for (const bz of [-12, 6]) {
      const bench = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.55, 2.2), darkWoodMat);
      bench.position.set(4.9, 0.96, bz);
      station.add(bench);
    }

    const waterBase = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.45, 1.2, 10), darkWoodMat);
    waterBase.position.set(-3.4, 0.6, -15);
    const waterPillar = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 4.2, 10), brassMat);
    waterPillar.position.set(-3.4, 2.7, -15);
    const waterSpout = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 2.8, 10), brassMat);
    waterSpout.rotation.z = Math.PI / 2;
    waterSpout.position.set(-2.0, 4.4, -15);
    station.add(waterBase, waterPillar, waterSpout);

    return station;
  }

  private buildPortTerminalStation(pos: THREE.Vector3, heading: number): THREE.Group {
    const station = new THREE.Group();
    const groundY = this.getTerrainHeight(pos.x, pos.z);
    const roofDeckY = pos.y;
    const bldgH = Math.max(10, roofDeckY - groundY + 1.5);
    const bldgW = 58;
    const bldgD = 72;

    const cargoTex = this.createBuildingTexture('#0ea5e9', '#1e293b');
    const bldgMat = new THREE.MeshStandardMaterial({ map: cargoTex, roughness: 0.55, metalness: 0.25 });
    const concreteMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.85 });
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.8 });
    const blueMat = new THREE.MeshStandardMaterial({ color: 0x0369a1, roughness: 0.45 });
    const rustMat = new THREE.MeshStandardMaterial({ color: 0xc2410c, roughness: 0.7 });

    // 1. Port Cargo Terminal Building below rooftop platforms (off-road block [1060..1180] x [580..700])
    const bldgBody = new THREE.Mesh(new THREE.BoxGeometry(bldgW, bldgH, bldgD), bldgMat);
    bldgBody.position.set(pos.x, groundY - 1.5 + bldgH / 2, pos.z);
    if (this.graphicsQuality === 'ultra') {
      bldgBody.castShadow = true;
      bldgBody.receiveShadow = true;
    }
    this.scene.add(bldgBody);

    const roofDeck = new THREE.Mesh(new THREE.BoxGeometry(bldgW + 3, 0.9, bldgD + 3), concreteMat);
    roofDeck.position.set(pos.x, roofDeckY - 0.55, pos.z);
    this.scene.add(roofDeck);

    this.addBoxCollider({
      minX: pos.x - bldgW / 2,
      maxX: pos.x + bldgW / 2,
      minZ: pos.z - bldgD / 2,
      maxZ: pos.z + bldgD / 2,
      biome: 'city',
      minY: groundY - 1.5,
      topY: roofDeckY - 0.1,
      walkableTop: true
    });

    // Walkable Exterior Access Ramp strictly outside East wall (maxX=1149) and off X=1200 road (1184..1216)
    const ramp = this.addStationAccessRamp(pos.x + 32.5, pos.z + 16, groundY, roofDeckY + 0.8, 1, concreteMat, steelMat);
    this.scene.add(ramp);

    // 2. Rooftop Dock Platform, Shipping Containers & Floodlight Towers
    station.position.copy(pos);
    station.rotation.y = heading;

    const platform = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.8, 48), concreteMat);
    platform.position.set(4.2, 0.4, 0);
    station.add(platform);

    this.elevatedPlatforms.push({
      minX: pos.x - 18,
      maxX: pos.x + 18,
      minZ: pos.z - 26,
      maxZ: pos.z + 26,
      topY: roofDeckY + 0.8
    });

    const c1 = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.6, 6.2), blueMat);
    c1.position.set(9.0, 1.4, -6);
    const c2 = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.6, 6.2), rustMat);
    c2.position.set(9.0, 1.4, 6);
    const c3 = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.6, 6.2), rustMat);
    c3.position.set(9.0, 4.0, 0);
    station.add(c1, c2, c3);

    for (const lz of [-18, 18]) {
      const tower = new THREE.Mesh(new THREE.BoxGeometry(0.3, 8.5, 0.3), steelMat);
      tower.position.set(5.8, 4.25, lz);
      const lampHead = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.4, 0.8), steelMat);
      lampHead.position.set(5.0, 8.3, lz);
      station.add(tower, lampHead);
    }

    return station;
  }

  private buildElevatedSidingDepot(
    cx: number,
    roofDeckY: number,
    cz: number,
    w: number,
    d: number,
    isModern: boolean
  ): THREE.Group {
    const group = new THREE.Group();
    const groundY = this.getTerrainHeight(cx, cz);
    const bldgH = Math.max(10, roofDeckY - groundY + 1.5);
    const tex = isModern
      ? this.createBuildingTexture('#38bdf8', '#334155')
      : this.createBuildingTexture('#d97706', '#451a03');
    const bldgMat = new THREE.MeshStandardMaterial({ map: tex, roughness: isModern ? 0.5 : 0.8 });
    const deckMat = new THREE.MeshStandardMaterial({ color: isModern ? 0x64748b : 0x5c3a21, roughness: 0.85 });

    const body = new THREE.Mesh(new THREE.BoxGeometry(w, bldgH, d), bldgMat);
    body.position.set(cx, groundY - 1.5 + bldgH / 2, cz);
    const deck = new THREE.Mesh(new THREE.BoxGeometry(w + 2.5, 0.9, d + 2.5), deckMat);
    deck.position.set(cx, roofDeckY - 0.55, cz);
    group.add(body, deck);

    this.addBoxCollider({
      minX: cx - w / 2,
      maxX: cx + w / 2,
      minZ: cz - d / 2,
      maxZ: cz + d / 2,
      biome: isModern ? 'city' : 'forest',
      minY: groundY - 1.5,
      topY: roofDeckY - 0.1,
      walkableTop: true
    });

    this.elevatedPlatforms.push({
      minX: cx - w / 2 - 1,
      maxX: cx + w / 2 + 1,
      minZ: cz - d / 2 - 1,
      maxZ: cz + d / 2 + 1,
      topY: roofDeckY + 0.1
    });

    return group;
  }

  private buildRailroadAndTrains() {
    this.railroadTrackGroup = new THREE.Group();

    if (!this.railroadElectricCurve || !this.railroadSteamCurve) {
      this.initRailroadCurves();
    }

    // 1. Materiais Distintos: Concreto & Cromo para Elétrico; Madeira & Ferro Oxidado para Vapor
    const concreteTieMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.82 });
    const chromeRailMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, metalness: 0.95, roughness: 0.12 });
    const electricBallastMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.92 });

    const rusticTieMat = new THREE.MeshStandardMaterial({ color: 0x362114, roughness: 0.95 });
    const weatheredRailMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.85, roughness: 0.38 });
    const darkBallastMat = new THREE.MeshStandardMaterial({ color: 0x27272a, roughness: 0.98 });

    // Build Physical Elevated Viaduct Tracks
    const electricMainTrack = this.buildPhysicalTrack(this.railroadElectricCurve, 440, concreteTieMat, chromeRailMat, electricBallastMat, 3.0, true, true);
    const electricSidingTrack = this.buildPhysicalTrack(this.railroadElectricSidingCurve, 65, concreteTieMat, chromeRailMat, electricBallastMat, 3.0, false, true);

    const steamMainTrack = this.buildPhysicalTrack(this.railroadSteamCurve, 520, rusticTieMat, weatheredRailMat, darkBallastMat, 3.1, true, false);
    const steamSidingTrack = this.buildPhysicalTrack(this.railroadSteamSidingCurve, 60, rusticTieMat, weatheredRailMat, darkBallastMat, 3.1, false, false);

    this.railroadTrackGroup.add(electricMainTrack, electricSidingTrack, steamMainTrack, steamSidingTrack);

    // 2. Build 3D Rooftop Train Stations & Elevated Siding Terminals (Strictly on Buildings, Off Roads!)
    const centralStation = this.buildElectricCentralStation(new THREE.Vector3(1120, 26, 1080), 0);
    const historicStation = this.buildSteamHistoricStation(new THREE.Vector3(282, 20, -180), Math.PI);
    const portStation = this.buildPortTerminalStation(new THREE.Vector3(1120, 20, 640), 0);

    const elecYardDepot = this.buildElevatedSidingDepot(1600, 27, 940, 92, 60, true);
    const steamSawmillDepot = this.buildElevatedSidingDepot(120, 20, -395, 86, 64, false);

    this.railroadTrackGroup.add(centralStation, historicStation, portStation, elecYardDepot, steamSawmillDepot);

    // 3. Build Elevated Buffer Stop Barriers at Exact Curve Endings
    const elecEndPt = this.railroadElectricSidingCurve.getPointAt(0.97);
    const elecEndTan = this.railroadElectricSidingCurve.getTangentAt(0.97);
    const elecEndHeading = Math.atan2(elecEndTan.x, elecEndTan.z);
    const elecBufferBarrier = this.buildBufferStopBarrier(elecEndPt, elecEndHeading, true);

    const steamEndPt = this.railroadSteamSidingCurve.getPointAt(0.97);
    const steamEndTan = this.railroadSteamSidingCurve.getTangentAt(0.97);
    const steamEndHeading = Math.atan2(steamEndTan.x, steamEndTan.z);
    const steamBufferBarrier = this.buildBufferStopBarrier(steamEndPt, steamEndHeading, false);

    this.railroadTrackGroup.add(elecBufferBarrier, steamBufferBarrier);

    // 4. Build 3D Elevated Railroad Switch Stands (AMVs) on Viaduct Side Catwalk
    const makeSwitchStand = (pos: THREE.Vector3) => {
      const standGroup = new THREE.Group();
      standGroup.position.set(pos.x, pos.y, pos.z);

      const post = new THREE.Mesh(
        new THREE.CylinderGeometry(0.1, 0.12, 1.4, 8),
        new THREE.MeshStandardMaterial({ color: 0x1f2937, metalness: 0.8 })
      );
      post.position.y = 0.7;

      const lantern = new THREE.Mesh(
        new THREE.BoxGeometry(0.35, 0.35, 0.35),
        new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x22c55e, emissiveIntensity: 0.5 })
      );
      lantern.position.y = 1.45;

      const lever = new THREE.Mesh(
        new THREE.CylinderGeometry(0.04, 0.04, 1.1, 6),
        new THREE.MeshStandardMaterial({ color: 0xdc2626 })
      );
      lever.position.set(0.2, 0.9, 0);
      lever.rotation.z = -0.4;

      standGroup.add(post, lantern, lever);
      return { standGroup, lantern };
    };

    const elecSwitch = makeSwitchStand(new THREE.Vector3(1517.2, 27, 1060));
    this.electricSwitchLanternMesh = elecSwitch.lantern;

    const steamSwitch = makeSwitchStand(new THREE.Vector3(202.8, 20, -380));
    this.steamSwitchLanternMesh = steamSwitch.lantern;

    this.railroadTrackGroup.add(elecSwitch.standGroup, steamSwitch.standGroup);
    this.scene.add(this.railroadTrackGroup);

    // 5. Initialize Both Trains on the Elevated Viaducts
    this.trainSteamGroup = this.buildSteamTrain();
    this.trainElectricGroup = this.buildElectricTrain();
    this.scene.add(this.trainSteamGroup, this.trainElectricGroup);
  }

  public toggleNearbyRailroadSwitch(): boolean {
    const isPilotingSteam = this.locomotionMode === 'train_steam';
    const isPilotingElectric = this.locomotionMode === 'train_electric';
    if (!isPilotingSteam && !isPilotingElectric) return false;

    if (isPilotingSteam) {
      this.steamSwitchSetToSiding = !this.steamSwitchSetToSiding;
      if (this.steamSwitchLanternMesh) {
        this.steamSwitchLanternMesh.rotation.y = this.steamSwitchSetToSiding ? Math.PI / 2 : 0;
        const mat = this.steamSwitchLanternMesh.material as THREE.MeshStandardMaterial;
        mat.color.setHex(this.steamSwitchSetToSiding ? 0xf59e0b : 0x22c55e);
        mat.emissive.setHex(this.steamSwitchSetToSiding ? 0xf59e0b : 0x22c55e);
      }
      audioEngine.playPhoneBeep();
      this.dispatchTelemetry();
      return true;
    } else {
      this.electricSwitchSetToSiding = !this.electricSwitchSetToSiding;
      if (this.electricSwitchLanternMesh) {
        this.electricSwitchLanternMesh.rotation.y = this.electricSwitchSetToSiding ? Math.PI / 2 : 0;
        const mat = this.electricSwitchLanternMesh.material as THREE.MeshStandardMaterial;
        mat.color.setHex(this.electricSwitchSetToSiding ? 0xf59e0b : 0x22c55e);
        mat.emissive.setHex(this.electricSwitchSetToSiding ? 0xf59e0b : 0x22c55e);
      }
      audioEngine.playPhoneBeep();
      this.dispatchTelemetry();
      return true;
    }
  }

  private getTrackTransform(
    curve: THREE.CatmullRomCurve3,
    t: number,
    isClosed = true
  ): { x: number; y: number; z: number; heading: number; curvature: number; pitch: number } {
    const wrapped = isClosed ? ((t % 1) + 1) % 1 : Math.max(0.001, Math.min(0.999, t));
    const pt = curve.getPointAt(wrapped);

    const dt = 0.0025;
    const tNext = isClosed ? (wrapped + dt) % 1 : Math.min(1, wrapped + dt);
    const tPrev = isClosed ? (wrapped - dt + 1) % 1 : Math.max(0, wrapped - dt);

    const tan = curve.getTangentAt(wrapped);
    const heading = Math.atan2(tan.x, tan.z);
    const horizLen = Math.max(0.001, Math.hypot(tan.x, tan.z));
    const pitch = Math.atan2(tan.y, horizLen);

    const tanNext = curve.getTangentAt(tNext);
    const tanPrev = curve.getTangentAt(tPrev);

    const hNext = Math.atan2(tanNext.x, tanNext.z);
    const hPrev = Math.atan2(tanPrev.x, tanPrev.z);
    let diff = hNext - hPrev;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;

    const arcLen = Math.max(1, curve.getLength() * (dt * 2));
    const curvature = Math.abs(diff) / arcLen;

    return { x: pt.x, y: pt.y, z: pt.z, heading, curvature, pitch };
  }

  private updateTrains(delta: number) {
    if (!this.railroadSteamCurve || !this.railroadElectricCurve) return;

    const isPilotingSteam = this.locomotionMode === 'train_steam';
    const isPilotingElectric = this.locomotionMode === 'train_electric';

    // 1. Steam Train Player Inputs & Controls
    if (isPilotingSteam) {
      const maxSpd = 140;
      const accel = 80;
      const brake = 90;

      if (this.inputThrottle > 0) {
        this.trainSteamSpeed = Math.min(maxSpd, this.trainSteamSpeed + accel * delta);
      } else if (this.inputBrake > 0) {
        this.trainSteamSpeed = Math.max(-35, this.trainSteamSpeed - brake * delta);
      } else {
        this.trainSteamSpeed *= Math.pow(0.985, delta * 60);
        if (Math.abs(this.trainSteamSpeed) < 0.3) this.trainSteamSpeed = 0;
      }

      if (this.isNitroActive) {
        this.trainWhistleTimer += delta;
        if (this.trainWhistleTimer > 1.2) {
          this.trainWhistleTimer = 0;
          audioEngine.playTrainWhistle(true);
        }
      } else {
        this.trainWhistleTimer = 0.9;
      }
    } else if (!this.isTrainDerailed) {
      this.trainSteamSpeed = THREE.MathUtils.damp(this.trainSteamSpeed, 45, 1.2, delta);
    }

    // 2. Electric Train Player Inputs & Controls ("Fica difícil para freiar ou dar ré")
    if (isPilotingElectric) {
      const maxSpd = 180;
      const accel = 65;
      const sluggishBrake = 22;
      const sluggishReverse = 12;
      const maxReverse = -22;

      if (this.inputThrottle > 0) {
        this.trainElectricSpeed = Math.min(maxSpd, this.trainElectricSpeed + accel * delta);
      } else if (this.inputBrake > 0) {
        if (this.trainElectricSpeed > 0) {
          this.trainElectricSpeed = Math.max(0, this.trainElectricSpeed - sluggishBrake * delta);
        } else {
          this.trainElectricSpeed = Math.max(maxReverse, this.trainElectricSpeed - sluggishReverse * delta);
        }
      } else {
        this.trainElectricSpeed *= Math.pow(0.996, delta * 60);
        if (Math.abs(this.trainElectricSpeed) < 0.2) this.trainElectricSpeed = 0;
      }

      if (this.isNitroActive) {
        this.trainWhistleTimer += delta;
        if (this.trainWhistleTimer > 1.0) {
          this.trainWhistleTimer = 0;
          audioEngine.playTrainWhistle(false);
        }
      } else {
        this.trainWhistleTimer = 0.8;
      }
    } else {
      this.trainElectricSpeed = THREE.MathUtils.damp(this.trainElectricSpeed, 65, 1.2, delta);
    }

    // 3. Steam Train Physics, Turnouts & Barrier Collision
    const currentSteamCurve = this.steamTrackBranch === 'main' ? this.railroadSteamCurve : this.railroadSteamSidingCurve;
    const isSteamClosed = this.steamTrackBranch === 'main';
    const steamTrackLen = Math.max(50, currentSteamCurve.getLength());
    const steamSpeedMs = this.trainSteamSpeed / 3.6;

    if (!this.isTrainDerailed) {
      if (this.steamTrackBranch === 'siding') {
        this.trainSteamProgress += (steamSpeedMs * delta) / steamTrackLen;

        // Buffer Barrier Collision ("impede que o trem saia dos trilhos que têm fim inesperados")
        if (this.trainSteamProgress >= 0.95) {
          this.trainSteamProgress = 0.95;
          if (this.trainSteamSpeed > 0) {
            this.trainSteamSpeed = 0;
            this.steamBufferBounceTimer = 0.3;
            audioEngine.playImpactSound();
          }
          if (isPilotingSteam) this.isNearBufferStop = true;
        } else {
          if (isPilotingSteam) this.isNearBufferStop = this.trainSteamProgress > 0.78;
        }

        // Reversing back out to main line
        if (this.trainSteamProgress <= 0.02 && this.trainSteamSpeed < 0) {
          this.steamTrackBranch = 'main';
          this.trainSteamProgress = 0.085;
          this.isNearBufferStop = false;
        }
      } else {
        this.trainSteamProgress = (this.trainSteamProgress + (steamSpeedMs * delta) / steamTrackLen + 1) % 1;

        // Switch prompt & detection near elevated switch junction (200, -380)
        const steamForkDist = Math.hypot(this.trainSteamGroup.position.x - 200, this.trainSteamGroup.position.z - (-380));
        if (isPilotingSteam) {
          if (steamForkDist < 65) {
            this.nearbySwitchPrompt = {
              label: 'Desvio da Serraria Elevada (Fim de Linha)',
              isSiding: this.steamSwitchSetToSiding
            };
            if (this.steamSwitchSetToSiding && steamForkDist < 16 && this.trainSteamSpeed > 4) {
              this.steamTrackBranch = 'siding';
              this.trainSteamProgress = 0.05;
              this.nearbySwitchPrompt = null;
            }
          } else if (!this.nearbySwitchPrompt || this.nearbySwitchPrompt.label.includes('Serraria')) {
            this.nearbySwitchPrompt = null;
          }
        }
      }

      const tfSteam = this.getTrackTransform(currentSteamCurve, this.trainSteamProgress, isSteamClosed);

      // Steam Curve Derailment Check (Main loop curves only when speeding > 75 km/h)
      const isSharpCurve = tfSteam.curvature > 0.0016;
      if (this.allowDerailment && isSteamClosed && isSharpCurve && Math.abs(this.trainSteamSpeed) > 75) {
        this.isTrainDerailed = true;
        this.trainDerailX = tfSteam.x;
        this.trainDerailY = tfSteam.y + 0.35;
        this.trainDerailZ = tfSteam.z;
        this.trainDerailHeading = tfSteam.heading;
        this.trainDerailVx = Math.sin(tfSteam.heading) * steamSpeedMs;
        this.trainDerailVelY = 2.0;
        this.trainDerailVz = Math.cos(tfSteam.heading) * steamSpeedMs;
        this.trainDerailRoll = 0.32;
        this.trainDerailTimer = 0;
        audioEngine.playCrashSound();
        audioEngine.playTrainWhistle(true);
      } else {
        this.trainSteamGroup.rotation.order = 'YXZ';
        this.trainSteamGroup.position.set(tfSteam.x, tfSteam.y + 0.32, tfSteam.z);
        this.trainSteamGroup.rotation.y = tfSteam.heading;
        this.trainSteamGroup.rotation.z = 0;
        this.trainSteamGroup.rotation.x = -tfSteam.pitch;

        if (isPilotingSteam) {
          this.posX = tfSteam.x;
          this.posZ = tfSteam.z;
          this.posY = tfSteam.y + 0.8;
          this.heading = tfSteam.heading;
          this.speed = this.trainSteamSpeed;
          this.syncVelocityFromSpeed();
        }
      }
    }

    // 4. Steam Train Catastrophic DERAILMENT Destruction (smooth gravity drop off viaduct to ground)
    if (this.isTrainDerailed) {
      this.trainDerailTimer += delta;
      const dSpeedMs = Math.hypot(this.trainDerailVx, this.trainDerailVz);
      this.trainSteamSpeed = dSpeedMs * 3.6;

      this.trainDerailX += this.trainDerailVx * delta;
      this.trainDerailZ += this.trainDerailVz * delta;

      this.trainDerailVx *= Math.pow(0.975, delta * 60);
      this.trainDerailVz *= Math.pow(0.975, delta * 60);

      if (isPilotingSteam) {
        if (this.inputThrottle > 0) {
          const boost = 35 * delta;
          this.trainDerailVx += Math.sin(this.trainDerailHeading) * boost;
          this.trainDerailVz += Math.cos(this.trainDerailHeading) * boost;
        }
        if (this.inputSteer !== 0) {
          this.trainDerailHeading += this.inputSteer * 0.9 * delta;
        }
      }

      const gy = this.getDrivableSurfaceHeight(this.trainDerailX, this.trainDerailZ, this.trainDerailY);
      if (this.trainDerailY > gy + 0.52) {
        this.trainDerailVelY -= 19.5 * delta;
        this.trainDerailY += this.trainDerailVelY * delta;
        if (this.trainDerailY <= gy + 0.5) {
          this.trainDerailY = gy + 0.5;
          if (Math.abs(this.trainDerailVelY) > 6) {
            audioEngine.playImpactSound();
          }
          this.trainDerailVelY = 0;
        }
      } else {
        this.trainDerailY = gy + 0.5;
        this.trainDerailVelY = 0;
      }

      this.trainSteamGroup.position.set(this.trainDerailX, this.trainDerailY, this.trainDerailZ);
      this.trainSteamGroup.rotation.y = this.trainDerailHeading;
      this.trainSteamGroup.rotation.z = Math.sin(this.trainDerailTimer * 8) * 0.08 + 0.28;
      this.trainSteamGroup.rotation.x = 0.06;

      if (dSpeedMs > 2.0 && this.trainDerailY <= gy + 6.0) {
        for (let p = 0; p < this.pedestrianNpcs.length; p++) {
          const ped = this.pedestrianNpcs[p];
          if (ped.isDespawned) continue;
          const dx = ped.x - this.trainDerailX;
          const dz = ped.z - this.trainDerailZ;
          if (dx * dx + dz * dz < 7.5 * 7.5) {
            this.knockPedestrianToRagdoll(
              ped,
              (Math.random() - 0.5) * 10 + Math.sin(this.trainDerailHeading) * 24,
              9.5 + Math.random() * 4.5,
              (Math.random() - 0.5) * 10 + Math.cos(this.trainDerailHeading) * 24,
              24,
              3.8,
              true
            );
          }
        }

        for (let c = 0; c < this.policeCars.length; c++) {
          const cop = this.policeCars[c];
          if (cop.isDestroyed) continue;
          const dx = cop.x - this.trainDerailX;
          const dz = cop.z - this.trainDerailZ;
          if (dx * dx + dz * dz < 8.0 * 8.0) {
            cop.isDestroyed = true;
            cop.spinVel = (Math.random() > 0.5 ? 1 : -1) * 12;
            cop.x += Math.random() > 0.5 ? 6 : -6;
            cop.mesh.position.set(cop.x, this.getTerrainHeight(cop.x, cop.z) + 0.45, cop.z);
            this.copsDestroyedCount++;
            audioEngine.playImpactSound();
            this.onCopDestroyedCallback?.();
          }
        }

        for (let t = 0; t < this.trafficNpcs.length; t++) {
          const tc = this.trafficNpcs[t];
          const dx = tc.x - this.trainDerailX;
          const dz = tc.z - this.trainDerailZ;
          if (dx * dx + dz * dz < 8.0 * 8.0) {
            tc.x += Math.sin(this.trainDerailHeading) * 12;
            tc.z += Math.cos(this.trainDerailHeading) * 12;
            audioEngine.playImpactSound();
          }
        }

        for (let l = 0; l < this.destructibleLamps.length; l++) {
          const lamp = this.destructibleLamps[l];
          if (lamp.isKnocked) continue;
          const dx = lamp.x - this.trainDerailX;
          const dz = lamp.z - this.trainDerailZ;
          if (dx * dx + dz * dz < 7.0 * 7.0) {
            this.triggerLampKnock(lamp, this.trainDerailX, this.trainDerailZ, dSpeedMs);
          }
        }

        for (let k = 0; k < this.knockableProps.length; k++) {
          const prop = this.knockableProps[k];
          if (prop.isKnocked) continue;
          const dx = prop.x - this.trainDerailX;
          const dz = prop.z - this.trainDerailZ;
          if (dx * dx + dz * dz < 7.0 * 7.0) {
            this.triggerPropKnock(prop, this.trainDerailX, this.trainDerailZ, dSpeedMs);
          }
        }

        for (let d = 0; d < this.destructibleBuildings.length; d++) {
          const db = this.destructibleBuildings[d];
          if (Math.abs(this.trainDerailX - db.buildingX) > db.halfW + 12 || Math.abs(this.trainDerailZ - db.buildingZ) > db.halfD + 12) {
            continue;
          }
          for (let p = 0; p < db.parts.length; p++) {
            const part = db.parts[p];
            if (part.isDestroyed) continue;
            const b = part.collider;
            const closestX = Math.max(b.minX, Math.min(this.trainDerailX, b.maxX));
            const closestZ = Math.max(b.minZ, Math.min(this.trainDerailZ, b.maxZ));
            const dx = this.trainDerailX - closestX;
            const dz = this.trainDerailZ - closestZ;
            if (dx * dx + dz * dz < 7.0 * 7.0) {
              this.shatterBuildingPart(db, part);
            }
          }
        }
      }

      if (isPilotingSteam) {
        this.posX = this.trainDerailX;
        this.posZ = this.trainDerailZ;
        this.posY = this.trainDerailY + 0.3;
        this.heading = this.trainDerailHeading;
        this.speed = this.trainSteamSpeed;
      }
    }

    // 5. Electric Train Physics, Turnouts & Barrier Collision (Turns at any speed on rails!)
    const currentElecCurve = this.electricTrackBranch === 'main' ? this.railroadElectricCurve : this.railroadElectricSidingCurve;
    const isElecClosed = this.electricTrackBranch === 'main';
    const elecTrackLen = Math.max(50, currentElecCurve.getLength());
    const elecSpeedMs = this.trainElectricSpeed / 3.6;

    if (this.electricTrackBranch === 'siding') {
      this.trainElectricProgress += (elecSpeedMs * delta) / elecTrackLen;

      // Buffer Barrier Collision ("impede que o trem saia dos trilhos que têm fim inesperados")
      if (this.trainElectricProgress >= 0.95) {
        this.trainElectricProgress = 0.95;
        if (this.trainElectricSpeed > 0) {
          this.trainElectricSpeed = 0;
          this.electricBufferBounceTimer = 0.3;
          audioEngine.playImpactSound();
        }
        if (isPilotingElectric) this.isNearBufferStop = true;
      } else {
        if (isPilotingElectric) this.isNearBufferStop = this.trainElectricProgress > 0.78;
      }

      // Reversing back out to main line
      if (this.trainElectricProgress <= 0.02 && this.trainElectricSpeed < 0) {
        this.electricTrackBranch = 'main';
        this.trainElectricProgress = 0.255;
        this.isNearBufferStop = false;
      }
    } else {
      this.trainElectricProgress = (this.trainElectricProgress + (elecSpeedMs * delta) / elecTrackLen + 1) % 1;

      // Switch prompt & detection near elevated switch junction (1520, 1060)
      const elecForkDist = Math.hypot(this.trainElectricGroup.position.x - 1520, this.trainElectricGroup.position.z - 1060);
      if (isPilotingElectric) {
        if (elecForkDist < 65) {
          this.nearbySwitchPrompt = {
            label: 'Desvio Terminal Elevado (Fim de Linha)',
            isSiding: this.electricSwitchSetToSiding
          };
          if (this.electricSwitchSetToSiding && elecForkDist < 16 && this.trainElectricSpeed > 4) {
            this.electricTrackBranch = 'siding';
            this.trainElectricProgress = 0.05;
            this.nearbySwitchPrompt = null;
          }
        } else if (!this.nearbySwitchPrompt || this.nearbySwitchPrompt.label.includes('Terminal')) {
          this.nearbySwitchPrompt = null;
        }
      }
    }

    const tfElec = this.getTrackTransform(currentElecCurve, this.trainElectricProgress, isElecClosed);

    this.trainElectricGroup.rotation.order = 'YXZ';
    this.trainElectricGroup.position.set(tfElec.x, tfElec.y + 0.32, tfElec.z);
    this.trainElectricGroup.rotation.y = tfElec.heading;
    this.trainElectricGroup.rotation.z = 0;
    this.trainElectricGroup.rotation.x = -tfElec.pitch;

    if (isPilotingElectric) {
      this.posX = tfElec.x;
      this.posZ = tfElec.z;
      this.posY = tfElec.y + 0.8;
      this.heading = tfElec.heading;
      this.speed = this.trainElectricSpeed;
      this.syncVelocityFromSpeed();
    }

    // 6. Elevated Rooftop Station Detection
    const currentTrainPos = isPilotingSteam ? this.trainSteamGroup.position : isPilotingElectric ? this.trainElectricGroup.position : null;
    if (currentTrainPos) {
      const dCentral = Math.hypot(currentTrainPos.x - 1120, currentTrainPos.z - 1080);
      const dChamed = Math.hypot(currentTrainPos.x - 282, currentTrainPos.z - (-180));
      const dPort = Math.hypot(currentTrainPos.x - 1120, currentTrainPos.z - 640);

      if (dCentral < 54) {
        this.currentTrainStation = 'Estação Central Elevada The Jounnte';
      } else if (dChamed < 54) {
        this.currentTrainStation = 'Estação Histórica Elevada The Chamed';
      } else if (dPort < 54) {
        this.currentTrainStation = 'Terminal Ferroviário Elevado das Docas';
      } else {
        this.currentTrainStation = null;
      }
    } else {
      this.currentTrainStation = null;
      this.isNearBufferStop = false;
      this.nearbySwitchPrompt = null;
    }

    // Set train speed telemetry value
    this.trainSpeedVal = isPilotingSteam
      ? this.trainSteamSpeed
      : isPilotingElectric
      ? this.trainElectricSpeed
      : this.trainSteamSpeed;
  }

  private clearFallVisuals(clearVulnerability = false) {
    this.isFallen = false;
    this.fallenFromLeanTip = false;
    this.isSitting = false;
    this.sittingBench = null;
    this.fallTimer = 0;
    this.ragdollSlopeStuckTimer = 0;
    this.leanInstability = 0;
    this.fallVelX = 0;
    this.fallVelZ = 0;
    this.tumblePhase = 0;
    this.playerRagdoll = null;
    if (clearVulnerability) {
      this.vulnerableTimer = 0;
    }
    if (this.droppedCarGroup) this.droppedCarGroup.visible = false;
    if (this.droppedPoliceCarGroup) this.droppedPoliceCarGroup.visible = false;
    if (this.droppedMotoGroup) this.droppedMotoGroup.visible = false;
    if (this.droppedBikeGroup) this.droppedBikeGroup.visible = false;
    if (this.droppedSkateGroup) this.droppedSkateGroup.visible = false;
    if (this.footBodyGroup) {
      this.footBodyGroup.position.set(0, 0, 0);
      this.footBodyGroup.rotation.set(0, 0, 0);
    }
    this.playerFootIkState = createFootIKBlendState();
    if (this.playerRig) {
      applyArticulatedIdlePose(this.playerRig, this.animClockSec, 1);
    }
    this.footGroup.rotation.set(0, 0, 0);
  }

  private getVehicleModeFromCategory(category: Vehicle['category']): LocomotionMode {
    if (category === 'motorcycle') return 'motorcycle';
    if (category === 'bicycle') return 'bicycle';
    if (category === 'skateboard') return 'skateboard';
    return 'car';
  }

  public getLocomotionMode(): LocomotionMode {
    return this.locomotionMode;
  }

  public setLocomotionMode(mode: LocomotionMode) {
    this.clearFallVisuals(false);
    this.isSitting = false;
    this.sittingBench = null;
    this.locomotionMode = mode;

    if (mode !== 'car') {
      this.isDrivingPoliceCruiser = false;
      this.policeDisguiseActive = false;
    }

    this.carGroup.visible = mode === 'car' && !this.isDrivingPoliceCruiser;
    if (this.policePlayerGroup) {
      this.policePlayerGroup.visible = mode === 'car' && this.isDrivingPoliceCruiser;
    }
    this.motoGroup.visible = mode === 'motorcycle';
    this.bikeGroup.visible = mode === 'bicycle';
    this.skateGroup.visible = mode === 'skateboard';
    this.footGroup.visible = mode === 'on_foot';
    if (this.trainSteamGroup) this.trainSteamGroup.visible = true;
    if (this.trainElectricGroup) this.trainElectricGroup.visible = true;

    const useEquippedStats = mode === this.equippedVehicleMode && !this.isDrivingPoliceCruiser;

    if (mode === 'car') {
      if (this.isDrivingPoliceCruiser) {
        this.maxSpeed = 212;
        this.accelPower = 156;
        this.brakePower = 225;
      } else {
        this.maxSpeed = useEquippedStats ? this.carBaseStats.maxSpeed : 185;
        this.accelPower = useEquippedStats ? this.carBaseStats.accelPower : 145;
        this.brakePower = useEquippedStats ? this.carBaseStats.brakePower : 210;
      }
      this.collisionRadius = 1.08;
    } else if (mode === 'motorcycle') {
      this.maxSpeed = useEquippedStats ? this.carBaseStats.maxSpeed : 225;
      this.accelPower = useEquippedStats ? this.carBaseStats.accelPower : 168;
      this.brakePower = useEquippedStats ? this.carBaseStats.brakePower : 235;
      this.collisionRadius = 0.56;
    } else if (mode === 'bicycle') {
      this.maxSpeed = useEquippedStats ? this.carBaseStats.maxSpeed : 68;
      this.accelPower = useEquippedStats ? this.carBaseStats.accelPower : 78;
      this.brakePower = useEquippedStats ? this.carBaseStats.brakePower : 140;
      this.collisionRadius = 0.45;
    } else if (mode === 'skateboard') {
      this.maxSpeed = useEquippedStats ? this.carBaseStats.maxSpeed : 54;
      this.accelPower = useEquippedStats ? this.carBaseStats.accelPower : 66;
      this.brakePower = useEquippedStats ? this.carBaseStats.brakePower : 115;
      this.collisionRadius = 0.36;
    } else if (mode === 'train_steam') {
      this.maxSpeed = 140;
      this.accelPower = 80;
      this.brakePower = 90;
      this.collisionRadius = 2.4;
      this.isTrainDerailed = false;
    } else if (mode === 'train_electric') {
      this.maxSpeed = 180;
      this.accelPower = 65;
      this.brakePower = 45;
      this.collisionRadius = 2.4;
    } else {
      // on_foot
      this.maxSpeed = 28;
      this.accelPower = 105;
      this.brakePower = 175;
      this.collisionRadius = 0.38;
    }

    if (Math.abs(this.speed) > this.maxSpeed) {
      this.speed = Math.sign(this.speed) * this.maxSpeed;
    }
    this.syncVelocityFromSpeed();
    this.driftAngle = 0;
    this.isDrifting = false;
    this.rebuildRightHandEquippedMesh();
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
        color: 0x94a3b8,
        transparent: true,
        opacity: 0.28,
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
    this.vehicleDamage = {
      frontCrunch: 0,
      rearCrunch: 0,
      leftCrunch: 0,
      rightCrunch: 0,
      hoodBend: 0,
      wingTear: 0,
      hlLBroken: false,
      hlRBroken: false,
      tlLBroken: false,
      tlRBroken: false,
      forkBend: 0,
      handlebarTwist: 0,
      exhaustSag: 0,
      tankDent: 0
    };
    this.applyVehicleDeformation();
  }

  public respawnAtHospital(): { hospitalName: string; x: number; z: number } | null {
    const hospitals = ACCESSIBLE_LOCATIONS.filter((l) => l.type === 'hospital');
    let nearest = hospitals[0] ?? null;
    let bestDistSq = Infinity;
    for (const h of hospitals) {
      const dx = h.entryX - this.posX;
      const dz = h.entryZ - this.posZ;
      const dSq = dx * dx + dz * dz;
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        nearest = h;
      }
    }

    const fallback = getMapSpawnPoint(this.mapId);
    const outX = nearest ? -Math.sin(nearest.facingRotY) : 0;
    const outZ = nearest ? -Math.cos(nearest.facingRotY) : -1;
    const rawX = nearest ? nearest.entryX + outX * 4.6 : fallback.x;
    const rawZ = nearest ? nearest.entryZ + outZ * 4.6 : fallback.z;
    const exitHeading = nearest ? nearest.facingRotY + Math.PI : fallback.heading;

    // Reset death, trauma, fall, input, and pursuit states so player respawns completely renewed
    this.isBusted = false;
    this.gameOverReason = null;
    this.hasEscaped = false;
    this.deathSlowMoScale = 1.0;
    this.deathOrbitAngle = 0;
    this.visionBlurAmount = 0;
    this.pinnedTimer = 0;
    this.escapeProgress = 0;
    this.isHiddenFromCops = false;
    this.insideLocationId = null;
    this.activeBorderPrompt = null;
    this.locationCooldownUntil = performance.now() + 2600;

    this.inputThrottle = 0;
    this.inputBrake = 0;
    this.inputSteer = 0;
    this.inputHandbrake = false;
    this.inputNitro = false;
    this.isKeyboardThrottle = false;
    this.isKeyboardBrake = false;
    this.isKeyboardSteer = false;
    this.isKeyboardHandbrake = false;
    this.isKeyboardNitro = false;
    this.isPointerDownThrottle = false;
    this.isPointerDownBrake = false;
    this.isPointerDragging = false;

    this.clearFallVisuals(true);
    this.isDrivingPoliceCruiser = false;
    this.policeDisguiseActive = false;
    this.policeDisguiseRemainingSec = 0;
    this.policeSuspicion = 0;
    this.policeDisguiseBlown = false;
    this.policeSuspicionReason = null;
    this.setLocomotionMode('on_foot');
    this.repairVehicle();
    this.nitroAmount = 100;
    this.isNitroActive = false;
    this.phoneBattery = 100;
    this.fuelLevel = 100;
    this.activeTracerBullets.forEach((b) => {
      this.scene.remove(b.mesh);
      b.mesh.geometry.dispose();
      (b.mesh.material as THREE.Material).dispose();
    });
    this.activeTracerBullets = [];

    const safe = this.resolveBuildingCollisions(rawX, rawZ, Math.max(this.collisionRadius + 0.5, 1.4));
    this.posX = safe.x;
    this.posZ = safe.z;
    this.posY = this.getDrivableSurfaceHeight(this.posX, this.posZ, 100);
    this.velY = 0;
    this.isAirborne = false;
    this.airTime = 0;
    this.heading = exitHeading;
    this.speed = 0;
    this.velX = 0;
    this.velZ = 0;
    this.suspOffset = 0;
    this.suspVel = 0;
    this.bodyPitch = 0;
    this.bodyRoll = 0;
    this.driftAngle = 0;
    this.isDrifting = false;
    this.playerTrail = [{ x: this.posX, z: this.posZ }];

    this.playerRoot.rotation.order = 'YXZ';
    this.playerRoot.position.set(this.posX, this.posY, this.posZ);
    this.playerRoot.rotation.set(0, this.heading, 0);

    this.clearPolicePursuit(true);
    this.updateZoneAndSoundscape();

    const camX = this.posX - Math.sin(this.heading) * 8.4;
    const camZ = this.posZ - Math.cos(this.heading) * 8.4;
    this.camera.position.set(camX, this.posY + 4.2, camZ);
    this.targetCamLook.set(this.posX, this.posY + 1.1, this.posZ);
    this.camera.lookAt(this.targetCamLook);
    this.updateCamera(0.25);

    this.lastTime = performance.now();
    audioEngine.playTacticalReloadSound();
    this.dispatchTelemetry(true);

    return nearest
      ? { hospitalName: nearest.name, x: this.posX, z: this.posZ }
      : { hospitalName: 'Hospital', x: this.posX, z: this.posZ };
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
    if (locationId === 'station_bonde_base' || locationId === 'station_bonde_summit') {
      if (this.isRidingMountainTram) {
        this.exitMountainTram();
      } else {
        this.enterMountainTram();
      }
      return;
    }
    const loc = ACCESSIBLE_LOCATIONS.find((l) => l.id === locationId);
    if (!loc || this.isBusted || this.hasEscaped) return;
    this.standUpFromBench();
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
    this.phoneBattery = Math.min(100, this.phoneBattery + 25);
    this.rebuildRightHandEquippedMesh();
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
      cop.mesh.rotation.y = angle + Math.PI * 0.5;
      cop.mesh.position.set(cop.x, this.getTerrainHeight(cop.x, cop.z) + 0.45, cop.z);
    });
    if (this.sharedCopBeaconLight) {
      this.sharedCopBeaconLight.visible = false;
      this.sharedCopBeaconLight.intensity = 0;
    }
    audioEngine.playTacticalReloadSound();
  }

  private completeEscapeWave() {
    this.escapesCompletedCount += 1;
    this.careerBehavior.escapesCompleted += 1;
    this.applyTraitDelta('stealth', 3.5);
    this.flushCareerTraits();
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
        color: 0xb88635,
        transparent: true,
        opacity: 0.32,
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
    const carVisual = this.buildSportsCar(peer.color || '#38bdf8', '#22d3ee', true, false);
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

  private localBoxToWorldRect(
    bx: number,
    bz: number,
    rotY: number,
    lxMin: number,
    lxMax: number,
    lzMin: number,
    lzMax: number,
    biome: 'city' | 'forest' | 'desert',
    topY: number
  ): CityBlockRect {
    const cos = Math.cos(rotY);
    const sin = Math.sin(rotY);
    const corners = [
      [lxMin, lzMin],
      [lxMax, lzMin],
      [lxMin, lzMax],
      [lxMax, lzMax]
    ];
    let minX = Infinity;
    let maxX = -Infinity;
    let minZ = Infinity;
    let maxZ = -Infinity;
    for (const [lx, lz] of corners) {
      const wx = bx + lx * cos + lz * sin;
      const wz = bz - lx * sin + lz * cos;
      if (wx < minX) minX = wx;
      if (wx > maxX) maxX = wx;
      if (wz < minZ) minZ = wz;
      if (wz > maxZ) maxZ = wz;
    }
    return { minX, maxX, minZ, maxZ, biome, topY };
  }

  private registerRotatedElevatedSlab(
    bx: number,
    bz: number,
    rotY: number,
    lxMin: number,
    lxMax: number,
    lzMin: number,
    lzMax: number,
    topY: number
  ) {
    const rect = this.localBoxToWorldRect(bx, bz, rotY, lxMin, lxMax, lzMin, lzMax, 'city', topY);
    this.elevatedPlatforms.push({
      minX: rect.minX,
      maxX: rect.maxX,
      minZ: rect.minZ,
      maxZ: rect.maxZ,
      topY
    });
  }

  private buildDestructibleAccessibleBuilding(
    loc: AccessibleLocationDef,
    group: THREE.Group,
    groundY: number,
    biome: 'city' | 'forest' | 'desert',
    accentColor: THREE.Color,
    darkTrimMat: THREE.MeshStandardMaterial,
    neonMat: THREE.MeshBasicMaterial,
    signFaceMat: THREE.MeshBasicMaterial
  ): number {
    const W = loc.buildingW;
    const D = loc.buildingD;
    const halfW = W / 2;
    const halfD = D / 2;
    const frontZ = -halfD;
    const wallThick = 2.6;
    const pillarSize = 4.2;
    const wallH =
      loc.type === 'cabin' || loc.type === 'convenience_store'
        ? 10.5
        : loc.type === 'bunker'
        ? 10.5
        : 13.5;

    const wallColor =
      loc.type === 'nightclub'
        ? 0x18181b
        : loc.type === 'cabin'
        ? 0x7c4a26
        : loc.type === 'bunker'
        ? 0x57534e
        : loc.type === 'workshop' || loc.type === 'warehouse'
        ? 0x3f4756
        : biome === 'desert'
        ? 0xc2935b
        : 0x334155;

    const wallMat = new THREE.MeshStandardMaterial({
      color: wallColor,
      roughness: loc.type === 'cabin' || loc.type === 'bunker' ? 0.88 : 0.58,
      metalness: loc.type === 'warehouse' || loc.type === 'workshop' ? 0.55 : 0.22
    });
    const windowGlassMat = new THREE.MeshStandardMaterial({
      color: 0x94b8d0,
      emissive: accentColor,
      emissiveIntensity: 0.22,
      roughness: 0.14,
      metalness: 0.55,
      transparent: true,
      opacity: 0.72
    });
    const doorMat = new THREE.MeshStandardMaterial({
      color: loc.type === 'cabin' ? 0x5c3a21 : loc.type === 'bunker' ? 0x71717a : 0x0f172a,
      emissive: accentColor,
      emissiveIntensity: 0.25,
      roughness: 0.35,
      metalness: 0.65
    });

    // 4 Permanent Corner Pillars
    const pillarGeo = new THREE.BoxGeometry(pillarSize, wallH, pillarSize);
    const pillarCoords: Array<[number, number]> = [
      [-halfW + pillarSize / 2, -halfD + pillarSize / 2],
      [halfW - pillarSize / 2, -halfD + pillarSize / 2],
      [-halfW + pillarSize / 2, halfD - pillarSize / 2],
      [halfW - pillarSize / 2, halfD - pillarSize / 2]
    ];
    for (const [px, pz] of pillarCoords) {
      const pillar = new THREE.Mesh(pillarGeo, darkTrimMat);
      pillar.position.set(px, wallH / 2, pz);
      group.add(pillar);
      this.addBoxCollider(
        this.localBoxToWorldRect(
          loc.buildingX,
          loc.buildingZ,
          loc.facingRotY,
          px - pillarSize / 2,
          px + pillarSize / 2,
          pz - pillarSize / 2,
          pz + pillarSize / 2,
          biome,
          groundY + wallH
        )
      );
    }

    // Permanent Roof Group (NEVER hidden when entering; includes finished interior ceiling + glow panel)
    const roofGroup = new THREE.Group();
    const roofSlab = new THREE.Mesh(new THREE.BoxGeometry(W + 1.4, 1.4, D + 1.4), darkTrimMat);
    roofSlab.position.set(0, wallH + 0.7, 0);
    roofGroup.add(roofSlab);

    const interiorCeiling = new THREE.Mesh(
      new THREE.BoxGeometry(W - 0.6, 0.22, D - 0.6),
      this.sharedArchMaterials.ceilingWhite
    );
    interiorCeiling.position.set(0, wallH - 0.12, 0);
    const ceilingGlow = new THREE.Mesh(
      new THREE.BoxGeometry(Math.min(14, W * 0.42), 0.12, Math.min(12, D * 0.42)),
      this.sharedArchMaterials.ceilingLight
    );
    ceilingGlow.position.set(0, wallH - 0.26, 0);
    roofGroup.add(interiorCeiling, ceilingGlow);

    const roofNeon = new THREE.Mesh(new THREE.BoxGeometry(W + 1.8, 0.38, D + 1.8), neonMat);
    roofNeon.position.set(0, wallH + 0.15, 0);
    roofGroup.add(roofNeon);

    if (loc.type === 'cabin') {
      const cabinRoof = new THREE.Mesh(
        new THREE.ConeGeometry(Math.max(W, D) * 0.68, 8.5, 4),
        new THREE.MeshStandardMaterial({ color: 0x2f3e34, roughness: 0.85 })
      );
      cabinRoof.rotation.y = Math.PI / 4;
      cabinRoof.position.set(0, wallH + 5.2, 0);
      roofGroup.add(cabinRoof);
    } else if (loc.type === 'bunker') {
      const slopeCap = new THREE.Mesh(new THREE.CylinderGeometry(W * 0.42, W * 0.58, 4.8, 4), wallMat);
      slopeCap.rotation.y = Math.PI / 4;
      slopeCap.position.set(0, wallH + 3.2, 0);
      roofGroup.add(slopeCap);
    }
    group.add(roofGroup);

    // Exterior Sign Board (always visible)
    const signBoard = new THREE.Mesh(new THREE.BoxGeometry(26, 6.0, 0.8), [
      darkTrimMat,
      darkTrimMat,
      darkTrimMat,
      darkTrimMat,
      signFaceMat,
      signFaceMat
    ]);
    signBoard.position.set(0, wallH + 4.2, frontZ + 0.6);
    group.add(signBoard);

    // Detailed Interior Group (always stays under intact ceiling, visible near/inside building)
    const interiorGroup = new THREE.Group();
    interiorGroup.visible = false;

    const floorMat = new THREE.MeshStandardMaterial({
      color: loc.type === 'cabin' ? 0x6b4423 : loc.type === 'nightclub' ? 0x09090b : 0x1e293b,
      roughness: 0.42,
      metalness: 0.25
    });
    const m = this.sharedArchMaterials;
    const floorY = 0.3;
    const intFloor = new THREE.Mesh(new THREE.BoxGeometry(W - 2.4, 0.28, D - 2.4), floorMat);
    intFloor.position.set(0, 0.16, 0);
    interiorGroup.add(intFloor);
    this.registerRotatedElevatedSlab(loc.buildingX, loc.buildingZ, loc.facingRotY, -(W - 2.4) * 0.5, (W - 2.4) * 0.5, -(D - 2.4) * 0.5, (D - 2.4) * 0.5, groundY + floorY);

    // Interior glowing floor border
    const borderStripF = new THREE.Mesh(new THREE.BoxGeometry(W - 6, 0.32, 0.45), neonMat);
    borderStripF.position.set(0, 0.19, -halfD + 3.2);
    const borderStripB = borderStripF.clone();
    borderStripB.position.z = halfD - 3.2;
    interiorGroup.add(borderStripF, borderStripB);

    this.addInteriorRoomTrim(
      interiorGroup,
      W,
      D,
      wallH,
      wallThick,
      3.6,
      darkTrimMat,
      loc.type === 'cabin' ? m.artWarm : m.artCool
    );

    // Themed Interior Furnishings + Tabletop Props + Collectible World Pickups (all solid colliders)
    if (loc.id === 'destructible_bank') {
      const steelMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.25 });
      const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.9, roughness: 0.18 });
      const vaultBody = new THREE.Mesh(new THREE.BoxGeometry(16, 8.5, 4.5), darkTrimMat);
      vaultBody.position.set(0, 4.4, halfD - 6.5);
      const vaultDoor = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 1.2, 20), steelMat);
      vaultDoor.rotation.x = Math.PI / 2;
      vaultDoor.position.set(0, 4.2, halfD - 4.0);
      interiorGroup.add(vaultBody, vaultDoor);
      this.addLocalBoxCollider(loc.buildingX, loc.buildingZ, loc.facingRotY, groundY, biome, 0, halfD - 6.5, 16.0, 4.6, 8.9);

      for (const gx of [-12, -8, 8, 12]) {
        const stack = new THREE.Mesh(new THREE.BoxGeometry(2.8, 2.0, 2.2), goldMat);
        stack.position.set(gx, 1.2, halfD - 10);
        interiorGroup.add(stack);
        this.addLocalBoxCollider(loc.buildingX, loc.buildingZ, loc.facingRotY, groundY, biome, gx, halfD - 10, 2.8, 2.2, 2.4);
      }

      this.addDetailedCounter(interiorGroup, loc, groundY, biome, 0, floorY, -2, W * 0.52, 2.0, 2.0, 0, wallMat, m.limestone, 'reception');
      this.addDetailedSofa(interiorGroup, loc, groundY, biome, -halfW + wallThick + 4.4, floorY, -8, 4.6, 1.4, -Math.PI * 0.5, m.leatherSofa, m.darkWalnut, m.duvetSlate);
      this.addDetailedWardrobe(interiorGroup, loc, groundY, biome, halfW - wallThick - 1.2, floorY, -8, 3.0, 2.8, 1.0, Math.PI * 0.5, m.darkSteel, m.brassGold);

      this.addTabletopProp(interiorGroup, 'monitor', -4.2, 2.3, -2, 0);
      this.addTabletopProp(interiorGroup, 'register', 0, 2.3, -2, 0);
      this.addTabletopProp(interiorGroup, 'cash_stack', 4.2, 2.3, -2, 0.2);
      this.addTabletopProp(interiorGroup, 'files', -8.0, 2.3, -2, -0.15);
      this.addTabletopProp(interiorGroup, 'plant', -W * 0.36, 0.3, -halfD + 5, 0);
      this.addTabletopProp(interiorGroup, 'plant', W * 0.36, 0.3, -halfD + 5, 0);

      // Partition wall with swinging door into back vault hall
      this.addInteriorDividerDoor(
        interiorGroup,
        0,
        halfD - 13,
        W - 8,
        wallH - 1.2,
        false,
        wallMat,
        darkTrimMat,
        loc.facingRotY,
        loc.buildingX,
        loc.buildingZ,
        groundY,
        biome
      );

      this.spawnLocalPickup(loc, -6.5, 2.35, -2, groundY, 'shotgun_tactical');
      this.spawnLocalPickup(loc, 6.5, 2.35, -2, groundY, 'ammo_box');
      this.spawnLocalPickup(loc, 0, 0.45, halfD - 11.2, groundY, 'tactical_bag');
    } else if (loc.type === 'nightclub') {
      const tilePalette = [0xec4899, 0x06b6d4, 0xa855f7, 0xf59e0b];
      for (let tx = -2; tx <= 2; tx++) {
        for (let tz = -1; tz <= 1; tz++) {
          const tile = new THREE.Mesh(
            new THREE.BoxGeometry(4.4, 0.34, 4.4),
            new THREE.MeshBasicMaterial({ color: tilePalette[(Math.abs(tx + tz)) % tilePalette.length] })
          );
          tile.position.set(tx * 5.2, 0.2, tz * 5.2);
          interiorGroup.add(tile);
        }
      }
      this.addDetailedCounter(interiorGroup, loc, groundY, biome, 0, floorY, halfD - 7.5, 12.0, 3.1, 3.4, 0, darkTrimMat, neonMat, 'bar');
      this.addTabletopProp(interiorGroup, 'laptop', 0, 3.42, halfD - 7.5, Math.PI);
      this.addTabletopProp(interiorGroup, 'bottles', -4.2, 3.42, halfD - 7.5, 0);
      this.addTabletopProp(interiorGroup, 'radio', 4.2, 3.42, halfD - 7.5, 0);

      // VIP bar counter on right side & VIP sofa booth on left side
      this.addDetailedCounter(interiorGroup, loc, groundY, biome, halfW - 7.5, floorY, -2, 12.0, 1.85, 3.2, Math.PI * 0.5, darkTrimMat, m.limestone, 'bar');
      this.addDetailedSofa(interiorGroup, loc, groundY, biome, -halfW + 7.5, floorY, -2, 5.4, 1.5, -Math.PI * 0.5, m.leatherSofa, m.darkWalnut, m.artWarm);
      this.addDetailedTable(interiorGroup, loc, groundY, biome, -halfW + 10.2, floorY, -2, 1.6, 0.72, 3.4, 0, m.darkWalnut, m.brassGold);

      this.addTabletopProp(interiorGroup, 'bottles', halfW - 7.5, 2.15, -4, 0);
      this.addTabletopProp(interiorGroup, 'mug', halfW - 7.5, 2.15, 0, 0);

      this.spawnLocalPickup(loc, halfW - 7.5, 2.2, 2.5, groundY, 'hot_coffee');
      this.spawnLocalPickup(loc, 0, 3.46, halfD - 7.5, groundY, 'smg_compact');

      for (const sx of [-11, 11]) {
        const spk = new THREE.Mesh(new THREE.BoxGeometry(3.4, 7.2, 3.4), darkTrimMat);
        spk.position.set(sx, 3.8, halfD - 7.5);
        interiorGroup.add(spk);
        this.addLocalBoxCollider(loc.buildingX, loc.buildingZ, loc.facingRotY, groundY, biome, sx, halfD - 7.5, 3.4, 3.4, 7.5);
      }
    } else if (loc.type === 'workshop') {
      const liftMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4, metalness: 0.6 });
      for (const lx of [-10, 10]) {
        const postL = new THREE.Mesh(new THREE.BoxGeometry(0.9, 6.2, 0.9), liftMat);
        postL.position.set(lx - 2.6, 3.2, 0);
        const postR = postL.clone();
        postR.position.x = lx + 2.6;
        const beam = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.5, 1.2), liftMat);
        beam.position.set(lx, 6.2, 0);
        interiorGroup.add(postL, postR, beam);
        this.addLocalBoxCollider(loc.buildingX, loc.buildingZ, loc.facingRotY, groundY, biome, lx - 2.6, 0, 0.9, 0.9, 6.4);
        this.addLocalBoxCollider(loc.buildingX, loc.buildingZ, loc.facingRotY, groundY, biome, lx + 2.6, 0, 0.9, 0.9, 6.4);
      }
      this.addDetailedCounter(interiorGroup, loc, groundY, biome, 0, floorY, halfD - 6, 18.0, 2.0, 3.0, 0, liftMat, m.applianceSteel, 'workbench');
      this.addDetailedWardrobe(interiorGroup, loc, groundY, biome, -halfW + wallThick + 1.4, floorY, halfD - 6.5, 3.2, 2.7, 1.1, -Math.PI * 0.5, liftMat, m.applianceSteel);
      this.addDetailedShelf(interiorGroup, loc, groundY, biome, halfW - wallThick - 1.4, floorY, halfD - 6.5, 3.6, 2.6, 1.1, Math.PI * 0.5, darkTrimMat, 'cargo');

      this.addTabletopProp(interiorGroup, 'toolbox', -5.5, 2.3, halfD - 6, 0);
      this.addTabletopProp(interiorGroup, 'laptop', 0, 2.3, halfD - 6, Math.PI);
      this.addTabletopProp(interiorGroup, 'radio', 5.2, 2.3, halfD - 6, 0.2);

      this.spawnLocalPickup(loc, -3.0, 2.35, halfD - 6, groundY, 'nitro_tank');
      this.spawnLocalPickup(loc, 3.0, 2.35, halfD - 6, groundY, 'crowbar_melee');
      this.spawnLocalPickup(loc, 0, 0.45, -3.5, groundY, 'gas_tank');
    } else if (loc.type === 'warehouse' || loc.type === 'bunker') {
      const crateMat = new THREE.MeshStandardMaterial({
        color: loc.type === 'bunker' ? 0x3f6212 : 0xb45309,
        roughness: 0.78
      });
      for (const [cx, cz] of [
        [-14, -8],
        [14, -8],
        [-14, 10],
        [14, 10]
      ]) {
        const crate = new THREE.Mesh(new THREE.BoxGeometry(4.4, 3.8, 4.4), crateMat);
        crate.position.set(cx, 2.1, cz);
        interiorGroup.add(crate);
        this.addTabletopProp(interiorGroup, cx < 0 ? 'toolbox' : 'medkit', cx, 4.0, cz, 0);
        this.addLocalBoxCollider(loc.buildingX, loc.buildingZ, loc.facingRotY, groundY, biome, cx, cz, 4.4, 4.4, 4.1);
      }
      const core = new THREE.Mesh(new THREE.BoxGeometry(10, 4.5, 4), darkTrimMat);
      core.position.set(0, 2.4, halfD - 8);
      const coreScreen = new THREE.Mesh(new THREE.BoxGeometry(8.2, 2.2, 0.3), neonMat);
      coreScreen.position.set(0, 3.0, halfD - 5.9);
      interiorGroup.add(core, coreScreen);
      this.addLocalBoxCollider(loc.buildingX, loc.buildingZ, loc.facingRotY, groundY, biome, 0, halfD - 8, 10.0, 4.0, 4.7);

      this.addDetailedShelf(interiorGroup, loc, groundY, biome, -halfW + wallThick + 1.2, floorY, 1, 4.2, 2.8, 1.1, -Math.PI * 0.5, darkTrimMat, loc.type === 'bunker' ? 'armory' : 'cargo');
      this.addDetailedWardrobe(interiorGroup, loc, groundY, biome, halfW - wallThick - 1.2, floorY, 1, 3.2, 2.8, 1.1, Math.PI * 0.5, loc.type === 'bunker' ? m.duvetOlive : darkTrimMat, m.applianceSteel);

      this.addTabletopProp(interiorGroup, 'laptop', -2.5, 4.65, halfD - 8, 0);
      this.addTabletopProp(interiorGroup, 'radio', 2.5, 4.65, halfD - 8, 0);

      this.spawnLocalPickup(loc, -6.5, 0.45, halfD - 8, groundY, 'carbine_rifle');
      this.spawnLocalPickup(loc, 6.5, 0.45, halfD - 8, groundY, 'silencer_kit');
      this.spawnLocalPickup(loc, 0, 0.45, -2, groundY, 'tactical_bag');
    } else if (loc.type === 'cabin') {
      const stoneMat = new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.95 });
      const hearth = new THREE.Mesh(new THREE.BoxGeometry(8, 7, 4), stoneMat);
      hearth.position.set(0, 3.6, halfD - 5);
      const fireGlow = new THREE.Mesh(
        new THREE.BoxGeometry(3.6, 2.4, 1.2),
        new THREE.MeshBasicMaterial({ color: 0xf97316 })
      );
      fireGlow.position.set(0, 1.5, halfD - 3.2);
      const rug = new THREE.Mesh(
        new THREE.BoxGeometry(14, 0.14, 10),
        m.rugMat
      );
      rug.position.set(0, 0.34, 0);
      interiorGroup.add(hearth, fireGlow, rug);
      this.addLocalBoxCollider(loc.buildingX, loc.buildingZ, loc.facingRotY, groundY, biome, 0, halfD - 5, 8.0, 4.0, 7.2);

      this.addDetailedTable(interiorGroup, loc, groundY, biome, -8, floorY, 2, 6.4, 1.25, 3.2, 0, m.woodFurniture, m.fenceWood, 'four', m.fenceWood);
      this.addDetailedBed(interiorGroup, loc, groundY, biome, 8.8, floorY, 3.2, 2.8, 4.2, Math.PI * 0.5, m.fenceWood, m.bedSheet, m.duvetOlive);
      this.addDetailedWardrobe(interiorGroup, loc, groundY, biome, -halfW + wallThick + 1.2, floorY, halfD - 6, 2.8, 2.6, 1.0, -Math.PI * 0.5, m.darkWalnut, m.brassGold);

      this.addTabletopProp(interiorGroup, 'lamp', -9.8, 1.55, 2, 0);
      this.addTabletopProp(interiorGroup, 'mug', -7.2, 1.55, 1.5, 0);
      this.addTabletopProp(interiorGroup, 'medkit', -5.8, 1.55, 2.4, 0.2);

      this.spawnLocalPickup(loc, -8, 1.6, 2, groundY, 'tactical_flashlight');
      this.spawnLocalPickup(loc, 7.5, 0.45, -2.5, groundY, 'medkit_pack');
    } else {
      const podiumMat = new THREE.MeshStandardMaterial({ color: 0xf4f4f5, roughness: 0.3, metalness: 0.25 });
      const cosR = Math.cos(loc.facingRotY);
      const sinR = Math.sin(loc.facingRotY);
      for (const px of [-12, 12]) {
        const podium = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 5.8, 0.9, 18), podiumMat);
        podium.position.set(px, 0.6, 2);
        const rim = new THREE.Mesh(new THREE.CylinderGeometry(5.4, 5.4, 0.22, 18), neonMat);
        rim.position.set(px, 0.95, 2);
        interiorGroup.add(podium, rim);
        this.addCylinderCollider({
          x: loc.buildingX + px * cosR + 2 * sinR,
          z: loc.buildingZ - px * sinR + 2 * cosR,
          radius: 5.5,
          minY: groundY - 0.5,
          topY: groundY + 1.75
        });
      }
      this.addDetailedCounter(interiorGroup, loc, groundY, biome, 0, floorY, halfD - 8, 14.0, 2.2, 2.8, 0, darkTrimMat, m.limestone, 'reception');
      this.addDetailedSofa(interiorGroup, loc, groundY, biome, -halfW + wallThick + 3.2, floorY, -6, 4.6, 1.4, -Math.PI * 0.5, m.leatherSofa, m.darkWalnut, m.duvetSlate);
      this.addDetailedShelf(interiorGroup, loc, groundY, biome, halfW - wallThick - 1.2, floorY, -6, 3.8, 2.6, 1.0, Math.PI * 0.5, m.darkWalnut, 'books');

      this.addTabletopProp(interiorGroup, 'register', -3.2, 2.52, halfD - 8, 0);
      this.addTabletopProp(interiorGroup, 'coffee_machine', 2.4, 2.52, halfD - 8, 0);
      this.addTabletopProp(interiorGroup, 'laptop', 4.8, 2.52, halfD - 8, Math.PI);

      this.spawnLocalPickup(loc, -5.2, 2.58, halfD - 8, groundY, 'power_bank');
      this.spawnLocalPickup(loc, 0, 2.58, halfD - 8, groundY, 'gas_tank');
      this.spawnLocalPickup(loc, 0, 0.45, -2, groundY, 'holo_scope');
    }

    group.add(interiorGroup);

    // Destructible Perimeter Parts (Doors, Glass Windows, Walls)
    const parts: {
      kind: 'wall' | 'door' | 'window';
      mesh: THREE.Object3D;
      collider: CityBlockRect;
      hits: number;
      isDestroyed: boolean;
    }[] = [];

    const addPart = (
      kind: 'wall' | 'door' | 'window',
      lx: number,
      lz: number,
      pw: number,
      pd: number,
      ph: number
    ) => {
      const partGrp = new THREE.Group();
      partGrp.position.set(lx, 0, lz);

      if (kind === 'window') {
        const sillH = 1.6;
        const sill = new THREE.Mesh(new THREE.BoxGeometry(pw, sillH, pd), wallMat);
        sill.position.y = sillH / 2;
        const pane = new THREE.Mesh(
          new THREE.BoxGeometry(pw - 0.3, ph - sillH - 1.2, pd * 0.45),
          windowGlassMat
        );
        pane.position.y = sillH + (ph - sillH - 1.2) / 2;
        const lintel = new THREE.Mesh(new THREE.BoxGeometry(pw, 1.2, pd), darkTrimMat);
        lintel.position.y = ph - 0.6;
        const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.35, ph - sillH - 1.2, pd * 0.7), darkTrimMat);
        mullion.position.y = pane.position.y;
        partGrp.add(sill, pane, lintel, mullion);
      } else if (kind === 'door') {
        const doorH = Math.min(7.5, ph - 1.5);
        const frameTop = new THREE.Mesh(new THREE.BoxGeometry(pw, ph - doorH, pd), wallMat);
        frameTop.position.y = doorH + (ph - doorH) / 2;
        const leaf = new THREE.Mesh(new THREE.BoxGeometry(pw - 0.4, doorH, pd * 0.65), doorMat);
        leaf.position.y = doorH / 2;
        const neonHandle = new THREE.Mesh(new THREE.BoxGeometry(pw - 1.4, 0.35, pd * 0.85), neonMat);
        neonHandle.position.y = 2.6;
        partGrp.add(frameTop, leaf, neonHandle);
      } else {
        const wallMesh = new THREE.Mesh(new THREE.BoxGeometry(pw, ph, pd), wallMat);
        wallMesh.position.y = ph / 2;
        const band = new THREE.Mesh(new THREE.BoxGeometry(pw + 0.1, 0.45, pd + 0.1), neonMat);
        band.position.y = ph * 0.72;
        partGrp.add(wallMesh, band);
      }

      group.add(partGrp);
      const collider = this.localBoxToWorldRect(
        loc.buildingX,
        loc.buildingZ,
        loc.facingRotY,
        lx - pw / 2,
        lx + pw / 2,
        lz - pd / 2,
        lz + pd / 2,
        biome,
        groundY + ph
      );
      this.addBoxCollider(collider);
      parts.push({
        kind,
        mesh: partGrp,
        collider,
        hits: 0,
        isDestroyed: false
      });
    };

    const spanX = Math.max(12, W - pillarSize * 2);
    const spanZ = Math.max(12, D - pillarSize * 2);
    const doorW = Math.min(13, spanX * 0.34);
    const winW = (spanX - doorW) * 0.5;
    const sideSegD = spanZ / 3;

    // Front Facade (-Z local): Left Window, Center Door, Right Window
    const frontCenterZ = frontZ + wallThick / 2;
    addPart('window', -doorW / 2 - winW / 2, frontCenterZ, winW, wallThick, wallH);
    addPart('door', 0, frontCenterZ, doorW, wallThick, wallH);
    addPart('window', doorW / 2 + winW / 2, frontCenterZ, winW, wallThick, wallH);

    // Back Facade (+Z local): Left Wall, Back Door, Right Wall
    const backCenterZ = halfD - wallThick / 2;
    addPart('wall', -doorW / 2 - winW / 2, backCenterZ, winW, wallThick, wallH);
    addPart('door', 0, backCenterZ, doorW, wallThick, wallH);
    addPart('wall', doorW / 2 + winW / 2, backCenterZ, winW, wallThick, wallH);

    // Left & Right Side Facades: Wall + Center Glass Window + Wall
    const leftX = -halfW + wallThick / 2;
    const rightX = halfW - wallThick / 2;
    addPart('wall', leftX, -sideSegD, wallThick, sideSegD, wallH);
    addPart('window', leftX, 0, wallThick, sideSegD, wallH);
    addPart('wall', leftX, sideSegD, wallThick, sideSegD, wallH);

    addPart('wall', rightX, -sideSegD, wallThick, sideSegD, wallH);
    addPart('window', rightX, 0, wallThick, sideSegD, wallH);
    addPart('wall', rightX, sideSegD, wallThick, sideSegD, wallH);

    this.destructibleBuildings.push({
      loc,
      buildingX: loc.buildingX,
      buildingZ: loc.buildingZ,
      facingRotY: loc.facingRotY,
      halfW,
      halfD,
      groundY,
      wallH,
      interiorGroup,
      roofGroup,
      parts,
      isBreached: false
    });

    return groundY + wallH;
  }

  private shatterBuildingPart(
    db: {
      loc: AccessibleLocationDef;
      isBreached: boolean;
    },
    part: {
      kind: 'wall' | 'door' | 'window';
      mesh: THREE.Object3D;
      collider: CityBlockRect;
      hits: number;
      isDestroyed: boolean;
    }
  ) {
    if (part.isDestroyed) return;
    part.isDestroyed = true;
    part.mesh.visible = false;
    part.collider.disabled = true;

    const baseX = (part.collider.minX + part.collider.maxX) * 0.5;
    const baseZ = (part.collider.minZ + part.collider.maxZ) * 0.5;
    const spanX = Math.max(2, part.collider.maxX - part.collider.minX);
    const spanZ = Math.max(2, part.collider.maxZ - part.collider.minZ);
    const baseY = this.getTerrainHeight(baseX, baseZ);
    const accent = new THREE.Color(db.loc.accentHex);

    const chunkCount = part.kind === 'window' ? 16 : part.kind === 'door' ? 14 : 18;
    for (let i = 0; i < chunkCount; i++) {
      const mat =
        part.kind === 'window'
          ? new THREE.MeshStandardMaterial({
              color: 0xbae6fd,
              emissive: accent,
              emissiveIntensity: 0.35,
              roughness: 0.1,
              transparent: true,
              opacity: 0.8
            })
          : new THREE.MeshStandardMaterial({
              color: i % 3 === 0 ? accent : i % 2 === 0 ? 0x71717a : 0x3f3f46,
              roughness: 0.72
            });
      const chunk = new THREE.Mesh(this.debrisGeo, mat);
      chunk.position.set(
        baseX + (Math.random() - 0.5) * spanX,
        baseY + 1.2 + Math.random() * 6.5,
        baseZ + (Math.random() - 0.5) * spanZ
      );
      chunk.scale.setScalar(part.kind === 'window' ? 0.45 + Math.random() * 0.65 : 0.65 + Math.random() * 1.1);
      this.scene.add(chunk);
      this.debrisChunks.push({
        mesh: chunk,
        vx: this.velX * 0.45 + (Math.random() - 0.5) * 18,
        vy: 5 + Math.random() * 10,
        vz: this.velZ * 0.45 + (Math.random() - 0.5) * 18,
        rx: (Math.random() - 0.5) * 10,
        ry: (Math.random() - 0.5) * 10,
        life: 3.0 + Math.random() * 1.2
      });
    }

    this.driftScore += part.kind === 'wall' ? 1400 : 800;
    this.careerBehavior.propsSmashed += 1;
    this.applyTraitDelta('madness', part.kind === 'wall' ? 0.9 : 0.55);
    this.recentCrashTimer = 3.0;
    audioEngine.playImpactSound();
    this.emitTireSmoke();

    if (!db.isBreached) {
      db.isBreached = true;
      this.destroyedBuildingIds.add(db.loc.id);
      this.onBuildingDestroyedCallback?.(db.loc.id);
    }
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

  private buildWorldDecorations() {
    // Shared Geometries & Materials for rich, high-FPS street furniture across all 3 territories
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.72 });
    const timberPoleMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.88, metalness: 0.08 });
    const poleGeo = new THREE.CylinderGeometry(0.14, 0.22, 6.8, 7);
    const armGeo = new THREE.BoxGeometry(1.75, 0.14, 0.14);
    const headGeo = new THREE.BoxGeometry(0.68, 0.18, 0.38);
    const bulbGeo = new THREE.BoxGeometry(0.54, 0.09, 0.28);
    const poolGeo = new THREE.CircleGeometry(4.2, 12);
    const poolMat = new THREE.MeshBasicMaterial({
      color: 0xfde68a,
      transparent: true,
      opacity: 0.16,
      depthWrite: false
    });

    const binBodyMat = new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.62, metalness: 0.28 });
    const binRimMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.55, metalness: 0.4 });
    const binWallGeo = new THREE.CylinderGeometry(0.42, 0.36, 0.96, 10, 1, true);
    const binBaseGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.1, 10);
    const binRimGeo = new THREE.TorusGeometry(0.42, 0.05, 6, 12);

    const bagMat = new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.35, metalness: 0.18 });
    const bagKnotMat = new THREE.MeshStandardMaterial({ color: 0x27272a, roughness: 0.45 });
    const bagBodyGeo = new THREE.IcosahedronGeometry(0.32, 1);
    const bagNeckGeo = new THREE.ConeGeometry(0.14, 0.24, 6);

    const hydrantMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.38, metalness: 0.35 });
    const hydrantCapMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.28, metalness: 0.65 });
    const hydrantBodyGeo = new THREE.CylinderGeometry(0.18, 0.21, 0.84, 8);
    const hydrantTopGeo = new THREE.SphereGeometry(0.19, 8, 6);
    const hydrantNozzleGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.46, 6);

    const benchWoodMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.82 });
    const benchIronMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5, metalness: 0.65 });
    const benchSeatGeo = new THREE.BoxGeometry(2.5, 0.12, 0.68);
    const benchBackGeo = new THREE.BoxGeometry(2.5, 0.46, 0.1);
    const benchLegGeo = new THREE.BoxGeometry(0.12, 0.48, 0.64);
    const benchArmGeo = new THREE.BoxGeometry(0.1, 0.28, 0.62);

    const planterMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.88 });
    const planterSoilMat = new THREE.MeshStandardMaterial({ color: 0x3f2e21, roughness: 0.95 });
    const planterBoxGeo = new THREE.BoxGeometry(2.2, 0.58, 2.2);
    const planterSoilGeo = new THREE.BoxGeometry(1.9, 0.12, 1.9);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.95 });
    const foliageCityMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.84 });
    const foliagePineMat = new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.88 });
    const cactusMat = new THREE.MeshStandardMaterial({ color: 0x3f7d3a, roughness: 0.85 });
    const trunkGeo = new THREE.CylinderGeometry(0.24, 0.36, 3.2, 7);
    const crownGeo = new THREE.IcosahedronGeometry(1.7, 1);
    const pineConeGeo = new THREE.ConeGeometry(1.55, 4.2, 7);
    const cactusColGeo = new THREE.CylinderGeometry(0.26, 0.32, 3.6, 7);
    const cactusArmGeo = new THREE.CylinderGeometry(0.16, 0.18, 1.35, 6);

    const bollardMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.42, metalness: 0.4 });
    const bollardGeo = new THREE.CylinderGeometry(0.15, 0.17, 0.96, 8);

    const occupiedSpots: Array<{ x: number; z: number; r: number }> = [];
    const reserveSpot = (x: number, z: number, r: number): boolean => {
      for (let i = 0; i < occupiedSpots.length; i++) {
        const s = occupiedSpots[i];
        const minD = s.r + r;
        const dx = s.x - x;
        const dz = s.z - z;
        if (dx * dx + dz * dz < minD * minD) return false;
      }
      occupiedSpots.push({ x, z, r });
      return true;
    };

    const addStreetlamp = (x: number, z: number, armDirX: number, armDirZ: number, isTimber = false) => {
      if (!reserveSpot(x, z, 2.2)) return;
      const gy = this.getSidewalkAwareGroundY(x, z);
      if (gy < 0.25) return;

      const group = new THREE.Group();
      group.position.set(x, gy, z);
      const pivotGroup = new THREE.Group();

      const yaw = Math.atan2(armDirX, armDirZ);
      pivotGroup.rotation.y = yaw;

      const pole = new THREE.Mesh(poleGeo, isTimber ? timberPoleMat : poleMat);
      pole.position.y = 3.4;
      const arm = new THREE.Mesh(armGeo, isTimber ? timberPoleMat : poleMat);
      arm.position.set(0, 6.72, 0.82);
      arm.rotation.y = Math.PI / 2;
      const head = new THREE.Mesh(headGeo, poleMat);
      head.position.set(0, 6.65, 1.55);

      const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfef3c7 });
      const bulb = new THREE.Mesh(bulbGeo, bulbMat);
      bulb.position.set(0, 6.53, 1.55);

      pivotGroup.add(pole, arm, head, bulb);
      group.add(pivotGroup);

      const lightPool = new THREE.Mesh(poolGeo, poolMat);
      lightPool.rotation.x = -Math.PI / 2;
      lightPool.position.set(Math.sin(yaw) * 1.55, 0.09, Math.cos(yaw) * 1.55);
      group.add(lightPool);

      this.scene.add(group);
      this.cullableDecorProps.push({ obj: group, x, z });
      const collider = this.addCylinderCollider({
        x,
        z,
        radius: 0.28,
        minY: gy - 0.5,
        topY: gy + 7.0
      });

      this.destructibleLamps.push({
        x,
        z,
        baseY: gy,
        group,
        pivotGroup,
        bulbMat,
        lightPool,
        collider,
        isKnocked: false,
        tipAngle: 0,
        tipVel: 0,
        fallDirAngle: 0,
        slideVx: 0,
        slideVz: 0
      });
    };

    const createTrashBagMesh = (scale = 1.0): THREE.Group => {
      const bg = new THREE.Group();
      const body = new THREE.Mesh(bagBodyGeo, bagMat);
      body.scale.set(1.05 * scale, 0.88 * scale, 1.05 * scale);
      body.position.y = 0.27 * scale;
      const neck = new THREE.Mesh(bagNeckGeo, bagKnotMat);
      neck.rotation.x = Math.PI;
      neck.scale.setScalar(scale);
      neck.position.y = 0.56 * scale;
      bg.add(body, neck);
      return bg;
    };

    const addTrashStation = (x: number, z: number, facingX: number, facingZ: number) => {
      if (!reserveSpot(x, z, 1.8)) return;
      const gy = this.getSidewalkAwareGroundY(x, z);
      if (gy < 0.25) return;

      // Open-top Trash Bin with 2 tied black garbage bags protruding inside!
      const binGrp = new THREE.Group();
      binGrp.position.set(x, gy, z);
      const wall = new THREE.Mesh(binWallGeo, binBodyMat);
      wall.position.y = 0.48;
      const base = new THREE.Mesh(binBaseGeo, binRimMat);
      base.position.y = 0.05;
      const rim = new THREE.Mesh(binRimGeo, binRimMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.y = 0.96;

      // Garbage bags tucked visibly inside the open trash bin
      const innerBagA = createTrashBagMesh(0.76);
      innerBagA.position.set(-0.1, 0.56, 0.07);
      innerBagA.rotation.set(0.24, 0.5, -0.18);
      const innerBagB = createTrashBagMesh(0.7);
      innerBagB.position.set(0.12, 0.54, -0.08);
      innerBagB.rotation.set(-0.22, -0.8, 0.2);

      binGrp.add(wall, base, rim, innerBagA, innerBagB);
      this.scene.add(binGrp);
      this.cullableDecorProps.push({ obj: binGrp, x, z });

      const binCol = this.addCylinderCollider({
        x,
        z,
        radius: 0.46,
        minY: gy - 0.3,
        topY: gy + 1.15
      });

      this.knockableProps.push({
        kind: 'trash_bin',
        x,
        z,
        y: gy,
        baseY: gy,
        radius: 0.46,
        group: binGrp,
        isKnocked: false,
        vx: 0,
        vy: 0,
        vz: 0,
        rx: 0,
        rz: 0,
        collider: binCol
      });

      // 1-2 separate tied black garbage bags stacked right beside the bin
      const sideCount = Math.abs(Math.round(x + z)) % 2 === 0 ? 2 : 1;
      for (let bi = 0; bi < sideCount; bi++) {
        const bx = x + facingZ * (0.72 + bi * 0.48) + facingX * (bi * 0.32);
        const bz = z - facingX * (0.72 + bi * 0.48) + facingZ * (bi * 0.32);
        const bgy = this.getSidewalkAwareGroundY(bx, bz);
        if (bgy < 0.25) continue;
        const bagGrp = createTrashBagMesh(bi === 0 ? 1.0 : 0.85);
        bagGrp.position.set(bx, bgy, bz);
        bagGrp.rotation.y = (bx * 0.3 + bz * 0.7) % (Math.PI * 2);
        this.scene.add(bagGrp);
        this.cullableDecorProps.push({ obj: bagGrp, x: bx, z: bz });

        const bagCol = this.addCylinderCollider({
          x: bx,
          z: bz,
          radius: 0.34,
          minY: bgy - 0.2,
          topY: bgy + 0.75
        });

        this.knockableProps.push({
          kind: 'garbage_bag',
          x: bx,
          z: bz,
          y: bgy,
          baseY: bgy,
          radius: 0.34,
          group: bagGrp,
          isKnocked: false,
          vx: 0,
          vy: 0,
          vz: 0,
          rx: 0,
          rz: 0,
          collider: bagCol
        });
      }
    };

    const addFireHydrant = (x: number, z: number) => {
      if (!reserveSpot(x, z, 1.6)) return;
      const gy = this.getSidewalkAwareGroundY(x, z);
      if (gy < 0.25) return;

      const hyd = new THREE.Group();
      hyd.position.set(x, gy, z);
      const body = new THREE.Mesh(hydrantBodyGeo, hydrantMat);
      body.position.y = 0.42;
      const cap = new THREE.Mesh(hydrantTopGeo, hydrantCapMat);
      cap.position.y = 0.86;
      const nozzle = new THREE.Mesh(hydrantNozzleGeo, hydrantCapMat);
      nozzle.rotation.z = Math.PI / 2;
      nozzle.position.y = 0.58;
      hyd.add(body, cap, nozzle);
      this.scene.add(hyd);
      this.cullableDecorProps.push({ obj: hyd, x, z });

      const hydCol = this.addCylinderCollider({
        x,
        z,
        radius: 0.24,
        minY: gy - 0.3,
        topY: gy + 1.05
      });

      this.knockableProps.push({
        kind: 'hydrant',
        x,
        z,
        y: gy,
        baseY: gy,
        radius: 0.24,
        group: hyd,
        isKnocked: false,
        vx: 0,
        vy: 0,
        vz: 0,
        rx: 0,
        rz: 0,
        collider: hydCol
      });
    };

    const addBench = (id: string, label: string, x: number, z: number, facingHeading: number) => {
      if (!reserveSpot(x, z, 2.2)) return;
      const gy = this.getSidewalkAwareGroundY(x, z);
      if (gy < 0.25) return;

      const bg = new THREE.Group();
      bg.position.set(x, gy, z);
      bg.rotation.y = facingHeading;

      const seat = new THREE.Mesh(benchSeatGeo, benchWoodMat);
      seat.position.set(0, 0.48, 0);
      const back = new THREE.Mesh(benchBackGeo, benchWoodMat);
      back.position.set(0, 0.78, -0.3);
      back.rotation.x = -0.14;
      const legL = new THREE.Mesh(benchLegGeo, benchIronMat);
      legL.position.set(-1.05, 0.24, 0);
      const legR = new THREE.Mesh(benchLegGeo, benchIronMat);
      legR.position.set(1.05, 0.24, 0);
      const armL = new THREE.Mesh(benchArmGeo, benchIronMat);
      armL.position.set(-1.18, 0.62, 0);
      const armR = new THREE.Mesh(benchArmGeo, benchIronMat);
      armR.position.set(1.18, 0.62, 0);

      bg.add(seat, back, legL, legR, armL, armR);
      this.scene.add(bg);
      this.cullableDecorProps.push({ obj: bg, x, z });

      this.addBoxCollider(
        this.localBoxToWorldRect(x, z, facingHeading, -1.28, 1.28, -0.38, 0.38, 'city', gy + 1.05)
      );

      this.interactiveBenches.push({
        id,
        label,
        x,
        z,
        seatY: gy + 0.16,
        facingHeading,
        group: bg
      });
    };

    const addPlanterTree = (x: number, z: number, style: 'city' | 'pine' | 'cactus') => {
      if (!reserveSpot(x, z, 2.4)) return;
      const gy = this.getSidewalkAwareGroundY(x, z);
      if (gy < 0.25) return;

      const tg = new THREE.Group();
      tg.position.set(x, gy, z);

      if (style === 'city') {
        const box = new THREE.Mesh(planterBoxGeo, planterMat);
        box.position.y = 0.29;
        const soil = new THREE.Mesh(planterSoilGeo, planterSoilMat);
        soil.position.y = 0.56;
        const trunk = new THREE.Mesh(trunkGeo, trunkMat);
        trunk.position.y = 2.0;
        const crown = new THREE.Mesh(crownGeo, foliageCityMat);
        crown.position.y = 4.3;
        tg.add(box, soil, trunk, crown);
        this.addBoxCollider({
          minX: x - 1.1,
          maxX: x + 1.1,
          minZ: z - 1.1,
          maxZ: z + 1.1,
          biome: 'city',
          minY: gy - 0.3,
          topY: gy + 0.7
        });
        this.addCylinderCollider({ x, z, radius: 0.4, minY: gy, topY: gy + 5.8 });
      } else if (style === 'pine') {
        const trunk = new THREE.Mesh(trunkGeo, trunkMat);
        trunk.position.y = 1.6;
        const c1 = new THREE.Mesh(pineConeGeo, foliagePineMat);
        c1.position.y = 4.0;
        const c2 = new THREE.Mesh(pineConeGeo, foliagePineMat);
        c2.scale.set(0.75, 0.85, 0.75);
        c2.position.y = 6.1;
        tg.add(trunk, c1, c2);
        this.addCylinderCollider({ x, z, radius: 0.42, minY: gy - 0.3, topY: gy + 7.5 });
      } else {
        const col = new THREE.Mesh(cactusColGeo, cactusMat);
        col.position.y = 1.8;
        const armL = new THREE.Mesh(cactusArmGeo, cactusMat);
        armL.position.set(-0.55, 2.05, 0);
        armL.rotation.z = 0.45;
        const armR = new THREE.Mesh(cactusArmGeo, cactusMat);
        armR.position.set(0.52, 2.4, 0);
        armR.rotation.z = -0.45;
        tg.add(col, armL, armR);
        this.addCylinderCollider({ x, z, radius: 0.38, minY: gy - 0.3, topY: gy + 3.8 });
      }

      this.scene.add(tg);
      this.cullableDecorProps.push({ obj: tg, x, z });
    };

    const addBollard = (x: number, z: number) => {
      if (!reserveSpot(x, z, 1.1)) return;
      const gy = this.getSidewalkAwareGroundY(x, z);
      if (gy < 0.25) return;
      const mesh = new THREE.Mesh(bollardGeo, bollardMat);
      mesh.position.set(x, gy + 0.48, z);
      this.scene.add(mesh);
      this.cullableDecorProps.push({ obj: mesh, x, z });
      this.addCylinderCollider({ x, z, radius: 0.2, minY: gy - 0.2, topY: gy + 1.05 });
    };

    // 1. Decorate Urban, Forest-Town & Desert-Town Sidewalk Blocks across Atlas
    let benchIdx = 0;
    for (let i = 0; i < ALL_ATLAS_BLOCKS.length; i++) {
      const b = ALL_ATLAS_BLOCKS[i];
      const w = b.maxX - b.minX;
      const d = b.maxZ - b.minZ;
      if (w < 16 || d < 16) continue;

      const isUrbanCity = b.biome === 'city';
      const isForestTown = b.biome === 'forest' && (b.maxZ < -700 || b.minZ > 720 || (b.minX >= -120 && b.maxX <= 340));
      const isDesertTown = b.biome === 'desert' && !!b.isAlleyQuarter;
      if (!isUrbanCity && !isForestTown && !isDesertTown) continue;

      const midX = (b.minX + b.maxX) * 0.5;
      const midZ = (b.minZ + b.maxZ) * 0.5;

      // Destructible streetlamps on sidewalk perimeter corners facing into the street
      addStreetlamp(b.minX + 1.6, b.minZ + 1.6, -1, 0, b.biome === 'forest');
      addStreetlamp(b.maxX - 1.6, b.maxZ - 1.6, 1, 0, b.biome === 'forest');
      if (w > 70 || d > 70) {
        addStreetlamp(b.minX + 1.6, midZ, -1, 0, b.biome === 'forest');
        addStreetlamp(b.maxX - 1.6, midZ, 1, 0, b.biome === 'forest');
      }

      // Trash bin + tied black garbage bags along sidewalk curbs
      if (i % 2 === 0) {
        addTrashStation(b.minX + 1.9, b.minZ + d * 0.32, -1, 0);
      } else {
        addTrashStation(b.maxX - 1.9, b.minZ + d * 0.68, 1, 0);
      }

      // Knockable fire hydrants on alternating corners
      if (isUrbanCity && i % 3 === 0) {
        addFireHydrant(b.maxX - 1.5, b.minZ + 1.5);
      } else if (isDesertTown && i % 2 === 0) {
        addFireHydrant(b.minX + 1.5, b.maxZ - 1.5);
      }

      // Sidewalk planter trees / pines / cacti
      if (isUrbanCity) {
        addPlanterTree(midX - w * 0.25, b.minZ + 2.2, 'city');
        if (i % 2 === 0) addPlanterTree(midX + w * 0.25, b.maxZ - 2.2, 'city');
      } else if (isForestTown) {
        addPlanterTree(b.minX + 2.2, midZ - 10, 'pine');
        addPlanterTree(b.maxX - 2.2, midZ + 10, 'pine');
      } else if (isDesertTown) {
        addPlanterTree(b.minX + 2.2, midZ - 8, 'cactus');
        addPlanterTree(b.maxX - 2.2, midZ + 8, 'cactus');
      }

      // Interactive sittable sidewalk benches
      if (i % 2 === 0) {
        const heading = i % 4 === 0 ? -Math.PI / 2 : Math.PI / 2;
        const bx = heading === -Math.PI / 2 ? b.minX + 2.1 : b.maxX - 2.1;
        const areaLabel =
          b.biome === 'forest'
            ? 'Banco da Alameda (The Chamed)'
            : b.biome === 'desert'
            ? 'Banco do Povoado (The Laymed)'
            : 'Banco da Avenida (The Jounnte)';
        addBench(`bench_block_${benchIdx++}`, areaLabel, bx, midZ + 6, heading);
      }

      // Corner safety bollards on key city corners
      if (isUrbanCity && i % 4 === 0) {
        addBollard(b.minX + 0.9, b.minZ + 4.2);
        addBollard(b.maxX - 0.9, b.maxZ - 4.2);
      }
    }

    // 2. Praia Coastal Boardwalk Pier Benches, Lamps & Trash Stations (The Jounnte West Coast)
    for (const pz of [340, 410, 480, 550, 620]) {
      addStreetlamp(886, pz, 1, 0, true);
      addStreetlamp(914, pz, -1, 0, true);
      addBench(`bench_praia_${benchIdx++}`, 'Banco da Orla (Praia)', 887, pz + 16, Math.PI / 2);
      addBench(`bench_praia_${benchIdx++}`, 'Banco da Orla (Praia)', 913, pz - 16, -Math.PI / 2);
      if (pz === 410 || pz === 550) {
        addTrashStation(887, pz + 7, 1, 0);
      }
    }

    // 3. Luca & Miguel's Mansion Courtyard & Grounds in The Chamed (x=282, z=432, entryZ=392)
    addStreetlamp(264, 355, 1, 0, false);
    addStreetlamp(300, 355, -1, 0, false);
    addStreetlamp(264, 384, 1, 0, false);
    addStreetlamp(300, 384, -1, 0, false);
    addBench(`bench_mansion_l`, 'Banco da Mansão Luca & Miguel', 268, 386, Math.PI / 2);
    addBench(`bench_mansion_r`, 'Banco da Mansão Luca & Miguel', 296, 386, -Math.PI / 2);
    addTrashStation(255, 360, 1, 0);
    addTrashStation(309, 360, -1, 0);
    addBollard(272, 348);
    addBollard(292, 348);
    for (const [tx, tz] of [
      [246, 358],
      [318, 358],
      [246, 405],
      [318, 405],
      [246, 458],
      [318, 458]
    ]) {
      addPlanterTree(tx, tz, 'pine');
    }

    // 4. Extra Accessible Landmarks Courtyards (Benches, Trash Bins, Hydrants & Lamps)
    for (const loc of ACCESSIBLE_LOCATIONS) {
      if (loc.id === 'mansion_escape') continue;
      const cosR = Math.cos(loc.facingRotY);
      const sinR = Math.sin(loc.facingRotY);
      const sideX = cosR;
      const sideZ = -sinR;
      addBench(
        `bench_loc_${loc.id}`,
        `Banco · ${loc.shortSign}`,
        loc.entryX + sideX * 9.5,
        loc.entryZ + sideZ * 9.5,
        loc.facingRotY + Math.PI
      );
      addTrashStation(
        loc.entryX - sideX * 9.5,
        loc.entryZ - sideZ * 9.5,
        -sideX,
        -sideZ
      );
      addStreetlamp(
        loc.entryX + sideX * 13,
        loc.entryZ + sideZ * 13,
        -sideX,
        -sideZ,
        loc.mapId === 'the_chamed'
      );
    }
  }

  private triggerLampKnock(lamp: DestructibleLampProp, hitFromX: number, hitFromZ: number, speedMs: number) {
    if (lamp.isKnocked) return;
    lamp.isKnocked = true;
    lamp.collider.disabled = true;

    const dx = lamp.x - hitFromX;
    const dz = lamp.z - hitFromZ;
    lamp.fallDirAngle = Math.atan2(dx, dz);
    lamp.tipVel = Math.max(3.6, Math.min(9.5, speedMs * 0.45));
    lamp.slideVx = Math.sin(lamp.fallDirAngle) * Math.min(7, speedMs * 0.25);
    lamp.slideVz = Math.cos(lamp.fallDirAngle) * Math.min(7, speedMs * 0.25);

    lamp.bulbMat.color.setHex(0x334155);
    lamp.lightPool.visible = false;
    this.activeKnockedLamps.push(lamp);

    this.driftScore += 250;
    this.careerBehavior.propsSmashed += 1;
    this.applyTraitDelta('madness', 0.45);
    this.recentCrashTimer = 2.5;
    audioEngine.playImpactSound();

    // Emit spark/glass debris burst
    for (let i = 0; i < 6; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xfef08a : 0x94a3b8 });
      const chunk = new THREE.Mesh(this.debrisGeo, mat);
      chunk.position.set(lamp.x, lamp.baseY + 5.8, lamp.z);
      chunk.scale.setScalar(0.32 + Math.random() * 0.35);
      this.scene.add(chunk);
      this.debrisChunks.push({
        mesh: chunk,
        vx: (Math.random() - 0.5) * 10 + lamp.slideVx,
        vy: 2 + Math.random() * 6,
        vz: (Math.random() - 0.5) * 10 + lamp.slideVz,
        rx: (Math.random() - 0.5) * 12,
        ry: (Math.random() - 0.5) * 12,
        life: 1.6 + Math.random() * 0.8
      });
    }
  }

  private triggerPropKnock(prop: KnockableStreetProp, hitFromX: number, hitFromZ: number, speedMs: number) {
    if (prop.isKnocked) return;
    prop.isKnocked = true;
    if (prop.collider) prop.collider.disabled = true;

    const dx = prop.x - hitFromX;
    const dz = prop.z - hitFromZ;
    const len = Math.max(0.01, Math.hypot(dx, dz));
    const nx = dx / len;
    const nz = dz / len;
    const launch = Math.max(5.5, Math.min(20, speedMs * 0.72));

    prop.vx = nx * launch + (Math.random() - 0.5) * 2.5;
    prop.vz = nz * launch + (Math.random() - 0.5) * 2.5;
    prop.vy = prop.kind === 'hydrant' ? 4.5 : 3.2 + Math.random() * 2.6;
    prop.rx = (Math.random() - 0.5) * 9;
    prop.rz = (Math.random() - 0.5) * 9;

    this.activeKnockedProps.push(prop);
    this.driftScore += prop.kind === 'hydrant' ? 180 : 90;
    this.careerBehavior.propsSmashed += 1;
    this.applyTraitDelta('madness', prop.kind === 'hydrant' ? 0.4 : 0.25);
    audioEngine.playImpactSound();

    if (prop.kind === 'hydrant') {
      // Water spray burst particles from knocked hydrant base
      for (let i = 0; i < 10; i++) {
        const waterMat = new THREE.MeshBasicMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.85 });
        const drop = new THREE.Mesh(this.debrisGeo, waterMat);
        drop.position.set(prop.x, prop.baseY + 0.4, prop.z);
        drop.scale.setScalar(0.28 + Math.random() * 0.28);
        this.scene.add(drop);
        this.debrisChunks.push({
          mesh: drop,
          vx: (Math.random() - 0.5) * 4.5,
          vy: 9 + Math.random() * 7,
          vz: (Math.random() - 0.5) * 4.5,
          rx: 3,
          ry: 3,
          life: 1.8 + Math.random() * 0.7
        });
      }
    }
  }

  private updateDecorationsAndBenches(delta: number) {
    // 1. Animate falling streetlamps
    for (let i = this.activeKnockedLamps.length - 1; i >= 0; i--) {
      const lamp = this.activeKnockedLamps[i];
      lamp.tipVel += 12.5 * delta;
      lamp.tipAngle += lamp.tipVel * delta;
      lamp.group.position.x += lamp.slideVx * delta;
      lamp.group.position.z += lamp.slideVz * delta;
      lamp.slideVx *= Math.pow(0.2, delta);
      lamp.slideVz *= Math.pow(0.2, delta);

      const targetAngle = Math.PI * 0.485;
      if (lamp.tipAngle >= targetAngle) {
        lamp.tipAngle = targetAngle;
        lamp.pivotGroup.rotation.x = lamp.tipAngle;
        lamp.pivotGroup.position.y = 0.22;
        if (Math.hypot(lamp.slideVx, lamp.slideVz) < 0.25) {
          this.activeKnockedLamps.splice(i, 1);
        }
      } else {
        lamp.pivotGroup.rotation.order = 'YXZ';
        lamp.pivotGroup.rotation.y = lamp.fallDirAngle;
        lamp.pivotGroup.rotation.x = lamp.tipAngle;
      }
    }

    // 2. Animate scattered trash bins, garbage bags & hydrants
    for (let i = this.activeKnockedProps.length - 1; i >= 0; i--) {
      const p = this.activeKnockedProps[i];
      p.vy -= 22 * delta;
      p.x += p.vx * delta;
      p.z += p.vz * delta;
      p.y += p.vy * delta;
      p.group.rotation.x += p.rx * delta;
      p.group.rotation.z += p.rz * delta;

      const floorY = this.getTerrainHeight(p.x, p.z) + 0.14;
      if (p.y <= floorY) {
        p.y = floorY;
        if (Math.abs(p.vy) > 1.8) {
          p.vy = Math.abs(p.vy) * 0.34;
        } else {
          p.vy = 0;
        }
        p.vx *= Math.pow(0.08, delta);
        p.vz *= Math.pow(0.08, delta);
        p.rx *= Math.pow(0.06, delta);
        p.rz *= Math.pow(0.06, delta);
      }
      p.group.position.set(p.x, p.y, p.z);

      if (p.vy === 0 && Math.hypot(p.vx, p.vz) < 0.15) {
        this.activeKnockedProps.splice(i, 1);
      }
    }

    // 3. Detect nearest sittable bench when on foot
    if (this.locomotionMode !== 'on_foot' || this.isFallen || this.insideLocationId) {
      this.nearbyBench = null;
      return;
    }
    if (this.isSitting && this.sittingBench) {
      this.nearbyBench = {
        id: this.sittingBench.id,
        label: this.sittingBench.label,
        distance: 0
      };
      return;
    }

    let bestBench: InteractiveBench | null = null;
    let bestDist = 3.2;
    for (let i = 0; i < this.interactiveBenches.length; i++) {
      const b = this.interactiveBenches[i];
      const d = Math.hypot(this.posX - b.x, this.posZ - b.z);
      if (d < bestDist) {
        bestDist = d;
        bestBench = b;
      }
    }
    this.nearbyBench = bestBench
      ? { id: bestBench.id, label: bestBench.label, distance: Number(bestDist.toFixed(1)) }
      : null;
  }

  public sitOnNearestBench(): boolean {
    if (this.locomotionMode !== 'on_foot' || this.isFallen || this.insideLocationId) return false;
    let bestBench: InteractiveBench | null = null;
    let bestDist = 3.4;
    for (let i = 0; i < this.interactiveBenches.length; i++) {
      const b = this.interactiveBenches[i];
      const d = Math.hypot(this.posX - b.x, this.posZ - b.z);
      if (d < bestDist) {
        bestDist = d;
        bestBench = b;
      }
    }
    if (!bestBench) return false;

    this.isSitting = true;
    this.sittingBench = bestBench;
    this.posX = bestBench.x;
    this.posZ = bestBench.z;
    this.posY = bestBench.seatY;
    this.heading = bestBench.facingHeading;
    this.speed = 0;
    this.velX = 0;
    this.velZ = 0;
    this.driftAngle = 0;
    this.isDrifting = false;
    this.isNitroActive = false;
    this.inputThrottle = 0;
    this.inputBrake = 0;
    this.inputSteer = 0;
    this.inputHandbrake = false;
    audioEngine.playPhoneBeep();
    this.dispatchTelemetry();
    return true;
  }

  public standUpFromBench(): boolean {
    if (!this.isSitting) return false;
    const bench = this.sittingBench;
    this.isSitting = false;
    this.sittingBench = null;
    if (bench) {
      this.posX = bench.x + Math.sin(bench.facingHeading) * 1.15;
      this.posZ = bench.z + Math.cos(bench.facingHeading) * 1.15;
      this.posY = this.getTerrainHeight(this.posX, this.posZ);
    }
    if (this.footBodyGroup) {
      this.footBodyGroup.position.set(0, 0, 0);
      this.footBodyGroup.rotation.set(0, 0, 0);
    }
    this.playerFootIkState = createFootIKBlendState();
    if (this.playerRig) {
      applyArticulatedIdlePose(this.playerRig, this.animClockSec, 1);
    }
    this.dispatchTelemetry();
    return true;
  }

  public toggleSitOnBench(): boolean {
    if (this.isSitting) {
      audioEngine.playPhoneBeep();
      return this.standUpFromBench();
    }
    return this.sitOnNearestBench();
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
      this.mapId === 'the_laymed' ? 0x87837a : this.mapId === 'the_chamed' ? 0x566168 : 0x383f49;
    this.scene.background = new THREE.Color(skyHex);
    const fogDensity =
      this.graphicsQuality === 'ultra'
        ? 0.00068
        : this.graphicsQuality === 'high'
        ? 0.00085
        : this.graphicsQuality === 'medium'
        ? 0.00155
        : 0.0024;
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
    this.updateDistanceCullingStep(true);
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
    this.updateDistanceCullingStep(true);
    this.driftAngle = 0;
    this.isDrifting = false;
    this.playerTrail = [{ x: this.posX, z: this.posZ }];
    this.playerRoot.rotation.order = 'YXZ';
    this.playerRoot.position.set(this.posX, this.posY, this.posZ);
    this.playerRoot.rotation.y = this.heading;
    this.playerRoot.rotation.x = 0;
  }

  private spawnPoliceSquad() {
    if (this.disablePolice || this.heatLevel <= 0) return;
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

      this.policeCars.push({
        mesh: copGroup,
        x: safe.x,
        z: safe.z,
        heading: initHeading,
        speed: 44 + i * 3,
        health: 100,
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

  private loadPedestrianMemories() {
    try {
      const raw = localStorage.getItem('lod_pedestrian_memories');
      if (raw) {
        const parsed = JSON.parse(raw) as Record<string, PedestrianMemoryRecord>;
        if (parsed && typeof parsed === 'object') {
          this.pedestrianMemories = parsed;
        }
      }
    } catch {
      this.pedestrianMemories = {};
    }
  }

  private savePedestrianMemories() {
    try {
      localStorage.setItem('lod_pedestrian_memories', JSON.stringify(this.pedestrianMemories));
    } catch {
      // Ignore storage quota errors
    }
  }

  private applyPedestrianExpression(
    npc: {
      leftBrow: THREE.Mesh;
      rightBrow: THREE.Mesh;
      mouthMesh: THREE.Mesh;
      expression: PedestrianFaceExpression;
    },
    expression: PedestrianFaceExpression
  ) {
    npc.expression = expression;
    const mouthMat = npc.mouthMesh.material as THREE.MeshStandardMaterial;

    if (expression === 'happy') {
      npc.leftBrow.position.y = 0.088;
      npc.rightBrow.position.y = 0.088;
      npc.leftBrow.rotation.z = -0.14;
      npc.rightBrow.rotation.z = 0.14;
      npc.mouthMesh.scale.set(1.55, 1.35, 1.15);
      npc.mouthMesh.position.y = -0.048;
      mouthMat.color.setHex(0xffffff);
    } else if (expression === 'angry') {
      npc.leftBrow.position.y = 0.068;
      npc.rightBrow.position.y = 0.068;
      npc.leftBrow.rotation.z = 0.36;
      npc.rightBrow.rotation.z = -0.36;
      npc.mouthMesh.scale.set(1.25, 0.85, 1.0);
      npc.mouthMesh.position.y = -0.058;
      mouthMat.color.setHex(0x450a0a);
    } else if (expression === 'scared') {
      npc.leftBrow.position.y = 0.098;
      npc.rightBrow.position.y = 0.098;
      npc.leftBrow.rotation.z = -0.32;
      npc.rightBrow.rotation.z = 0.32;
      npc.mouthMesh.scale.set(0.95, 2.8, 1.35);
      npc.mouthMesh.position.y = -0.056;
      mouthMat.color.setHex(0x1c0707);
    } else if (expression === 'curious') {
      npc.leftBrow.position.y = 0.094;
      npc.rightBrow.position.y = 0.072;
      npc.leftBrow.rotation.z = -0.22;
      npc.rightBrow.rotation.z = -0.1;
      npc.mouthMesh.scale.set(1.05, 1.0, 1.0);
      npc.mouthMesh.position.y = -0.052;
      mouthMat.color.setHex(0x7c2d12);
    } else {
      npc.leftBrow.position.y = 0.078;
      npc.rightBrow.position.y = 0.078;
      npc.leftBrow.rotation.z = 0;
      npc.rightBrow.rotation.z = 0;
      npc.mouthMesh.scale.set(1.0, 1.0, 1.0);
      npc.mouthMesh.position.y = -0.054;
      mouthMat.color.setHex(0x7c2d12);
    }
  }

  private buildPedestrianNpc(
    shirtHex: number,
    pantsHex: number,
    hairHex: number,
    skinHex: number,
    bodyType: PedestrianBodyType,
    idx: number,
    heightScale = 1.0
  ): {
    group: THREE.Group;
    rig: ArticulatedRig;
    leftBrow: THREE.Mesh;
    rightBrow: THREE.Mesh;
    mouthMesh: THREE.Mesh;
    heightCm: number;
  } {
    const group = new THREE.Group();
    const shirtMat = new THREE.MeshStandardMaterial({ color: shirtHex, roughness: 0.78 });
    const jacketTrimMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(shirtHex).multiplyScalar(0.76),
      roughness: 0.58
    });
    const pantsMat = new THREE.MeshStandardMaterial({ color: pantsHex, roughness: 0.82 });
    const skinMat = new THREE.MeshStandardMaterial({ color: skinHex, roughness: 0.58 });
    const hairMat = new THREE.MeshStandardMaterial({ color: hairHex, roughness: 0.88 });
    const shoeMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.42 });
    const soleMat = new THREE.MeshStandardMaterial({ color: 0xd4d4d8, roughness: 0.72 });
    const beltMat = new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.48 });
    const scleraMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
    const irisPalette = [0x1e293b, 0x3b82f6, 0x15803d, 0x573b26];
    const irisMat = new THREE.MeshBasicMaterial({ color: irisPalette[idx % irisPalette.length] });
    const pupilMat = new THREE.MeshBasicMaterial({ color: 0x09090b });
    const browMat = new THREE.MeshStandardMaterial({ color: hairHex, roughness: 0.85 });
    const mouthMat = new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.65 });

    // Distinct anatomical width/depth per bodyType + genuine height variation via heightScale
    const hScale = Math.max(0.82, Math.min(1.22, heightScale));
    const headPropScale = 0.96 + (hScale - 1.0) * 0.3;

    let legR = 0.064;
    let baseLegH = 0.78;
    let legSpacing = 0.1;
    let torsoW = 0.39;
    let baseTorsoH = 0.56;
    let torsoD = 0.22;
    let armR = 0.052;
    let baseArmLen = 0.52;
    let shoulderX = 0.235;
    let headScaleX = 0.94;
    let headScaleY = 1.03;

    if (bodyType === 'magro') {
      legR = 0.051;
      baseLegH = 0.81;
      legSpacing = 0.088;
      torsoW = 0.31;
      baseTorsoH = 0.57;
      torsoD = 0.17;
      armR = 0.041;
      baseArmLen = 0.54;
      shoulderX = 0.195;
      headScaleX = 0.88;
      headScaleY = 1.06;
    } else if (bodyType === 'gordo') {
      legR = 0.086;
      baseLegH = 0.74;
      legSpacing = 0.135;
      torsoW = 0.53;
      baseTorsoH = 0.56;
      torsoD = 0.33;
      armR = 0.068;
      baseArmLen = 0.5;
      shoulderX = 0.31;
      headScaleX = 1.08;
      headScaleY = 0.98;
    } else if (bodyType === 'musculoso') {
      legR = 0.078;
      baseLegH = 0.79;
      legSpacing = 0.122;
      torsoW = 0.51;
      baseTorsoH = 0.58;
      torsoD = 0.26;
      armR = 0.072;
      baseArmLen = 0.54;
      shoulderX = 0.315;
      headScaleX = 0.98;
      headScaleY = 1.02;
    } else if (bodyType === 'atletico') {
      legR = 0.064;
      baseLegH = 0.81;
      legSpacing = 0.105;
      torsoW = 0.43;
      baseTorsoH = 0.57;
      torsoD = 0.21;
      armR = 0.056;
      baseArmLen = 0.53;
      shoulderX = 0.26;
      headScaleX = 0.93;
      headScaleY = 1.04;
    } else if (bodyType === 'robusto') {
      legR = 0.082;
      baseLegH = 0.73;
      legSpacing = 0.128;
      torsoW = 0.49;
      baseTorsoH = 0.54;
      torsoD = 0.28;
      armR = 0.066;
      baseArmLen = 0.49;
      shoulderX = 0.295;
      headScaleX = 1.03;
      headScaleY = 0.97;
    }

    const legH = baseLegH * hScale;
    const torsoH = baseTorsoH * (0.08 + 0.92 * hScale);
    const armLen = baseArmLen * (0.2 + 0.8 * hScale);
    const shoeHeight = 0.078 * (0.65 + 0.35 * hScale);
    const thighLen = legH * 0.51;
    const shinLen = legH * 0.49;
    const hipY = thighLen + shinLen + shoeHeight;

    // 1. Sculpted Pelvis Root + Belt
    const pelvis = new THREE.Group();
    pelvis.position.set(0, hipY, 0);
    const hipDepthRatio = torsoD / Math.max(0.2, torsoW);
    const pelvisMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(torsoW * 0.44, torsoW * 0.41, 0.13 * hScale, 12),
      pantsMat
    );
    pelvisMesh.scale.set(1, 1, hipDepthRatio * 0.92);
    pelvisMesh.position.y = 0.02 * hScale;
    const belt = new THREE.Mesh(
      new THREE.CylinderGeometry(torsoW * 0.45, torsoW * 0.45, 0.032, 12),
      beltMat
    );
    belt.scale.set(1, 1, hipDepthRatio * 0.94);
    belt.position.y = 0.072 * hScale;
    pelvis.add(pelvisMesh, belt);

    // 2. Articulated Hips -> Knees -> Ankles -> Forefoot Toes (Tapered thigh/calf + 2-part shoe)
    const makeArticulatedLeg = (side: -1 | 1) => {
      const hip = new THREE.Group();
      hip.position.set(side * legSpacing, 0, 0);
      const hipBall = new THREE.Mesh(new THREE.SphereGeometry(legR * 1.12, 9, 8), pantsMat);
      const thigh = new THREE.Mesh(
        new THREE.CylinderGeometry(legR * 1.14, legR * 0.88, thighLen, 10),
        pantsMat
      );
      thigh.scale.set(1, 1, 1.06);
      thigh.position.y = -thighLen * 0.5;
      hip.add(hipBall, thigh);

      const knee = new THREE.Group();
      knee.position.set(0, -thighLen, 0);
      const kneeCap = new THREE.Mesh(new THREE.SphereGeometry(legR * 0.9, 8, 8), pantsMat);
      const shin = new THREE.Mesh(
        new THREE.CylinderGeometry(legR * 0.88, legR * 0.65, shinLen, 10),
        pantsMat
      );
      shin.position.y = -shinLen * 0.5;
      const calfMuscle = new THREE.Mesh(new THREE.SphereGeometry(legR * 0.84, 8, 8), pantsMat);
      calfMuscle.scale.set(0.92, 1.6, 1.05);
      calfMuscle.position.set(0, -shinLen * 0.34, -legR * 0.22);
      knee.add(kneeCap, shin, calfMuscle);

      const ankle = new THREE.Group();
      ankle.position.set(0, -shinLen, 0);
      const ankleBall = new THREE.Mesh(new THREE.SphereGeometry(legR * 0.66, 8, 8), shoeMat);
      const shoeW = legR * 1.75;
      const heelUpper = new THREE.Mesh(new THREE.BoxGeometry(shoeW, shoeHeight * 0.72, 0.125), shoeMat);
      heelUpper.position.set(0, -shoeHeight * 0.4, 0.005);
      const heelSole = new THREE.Mesh(new THREE.BoxGeometry(shoeW * 1.06, shoeHeight * 0.28, 0.13), soleMat);
      heelSole.position.set(0, -shoeHeight + shoeHeight * 0.14, 0.005);
      ankle.add(ankleBall, heelUpper, heelSole);

      const toe = new THREE.Group();
      toe.position.set(0, -shoeHeight + shoeHeight * 0.24, 0.068);
      const toeBox = new THREE.Mesh(new THREE.CylinderGeometry(shoeW * 0.42, shoeW * 0.48, 0.105, 8), shoeMat);
      toeBox.rotation.x = Math.PI * 0.5;
      toeBox.scale.set(1.06, 1, 0.54);
      toeBox.position.set(0, shoeHeight * 0.18, 0.042);
      const toeSole = new THREE.Mesh(new THREE.CylinderGeometry(shoeW * 0.45, shoeW * 0.5, 0.11, 8), soleMat);
      toeSole.rotation.x = Math.PI * 0.5;
      toeSole.scale.set(1.08, 1, 0.24);
      toeSole.position.set(0, -shoeHeight * 0.1, 0.042);
      toe.add(toeBox, toeSole);

      ankle.add(toe);
      knee.add(ankle);
      hip.add(knee);
      return { hip, knee, ankle, toe };
    };
    const leftLegRig = makeArticulatedLeg(-1);
    const rightLegRig = makeArticulatedLeg(1);

    // 3. Articulated Lumbar Spine -> Thoracic Chest + Anatomical Sculpting
    const spine = new THREE.Group();
    const spineOffsetY = 0.072 * hScale;
    spine.position.set(0, spineOffsetY, 0);
    const lumbarH = torsoH * 0.42;
    const chestH = torsoH * 0.58;

    const waistMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(torsoW * 0.45, torsoW * 0.43, lumbarH, 12),
      shirtMat
    );
    waistMesh.scale.set(1, 1, hipDepthRatio);
    waistMesh.position.y = lumbarH * 0.5;
    spine.add(waistMesh);

    const chest = new THREE.Group();
    chest.position.set(0, lumbarH, 0);
    const chestTopScale = bodyType === 'musculoso' ? 0.58 : bodyType === 'atletico' ? 0.54 : bodyType === 'gordo' ? 0.5 : 0.49;
    const ribcageMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(torsoW * chestTopScale, torsoW * 0.45, chestH, 12),
      shirtMat
    );
    ribcageMesh.scale.set(1, 1, hipDepthRatio * 0.95);
    ribcageMesh.position.y = chestH * 0.5;

    const collar = new THREE.Mesh(
      new THREE.TorusGeometry(0.082 * headPropScale, 0.02, 6, 12),
      jacketTrimMat
    );
    collar.rotation.x = Math.PI * 0.5;
    collar.position.set(0, chestH - 0.005, 0);
    chest.add(ribcageMesh, collar);

    if (bodyType === 'gordo') {
      const belly = new THREE.Mesh(new THREE.SphereGeometry(torsoW * 0.44, 12, 10), shirtMat);
      belly.scale.set(1.04, 0.88 * hScale, 0.82);
      belly.position.set(0, lumbarH * 0.68, torsoD * 0.25);
      spine.add(belly);
    } else if (bodyType === 'musculoso') {
      const pecs = new THREE.Mesh(
        new THREE.CylinderGeometry(torsoW * 0.54, torsoW * 0.46, chestH * 0.72, 10),
        shirtMat
      );
      pecs.scale.set(1, 1, hipDepthRatio * 1.15);
      pecs.position.set(0, chestH * 0.56, 0.022);
      chest.add(pecs);
    } else if (bodyType === 'atletico') {
      const upperChest = new THREE.Mesh(
        new THREE.CylinderGeometry(torsoW * 0.52, torsoW * 0.46, chestH * 0.65, 10),
        shirtMat
      );
      upperChest.scale.set(1, 1, hipDepthRatio * 1.05);
      upperChest.position.set(0, chestH * 0.58, 0.012);
      chest.add(upperChest);
    } else if (bodyType === 'robusto') {
      const midBulk = new THREE.Mesh(
        new THREE.CylinderGeometry(torsoW * 0.5, torsoW * 0.48, chestH * 0.85, 10),
        shirtMat
      );
      midBulk.scale.set(1, 1, hipDepthRatio * 1.1);
      midBulk.position.set(0, chestH * 0.46, 0.016);
      chest.add(midBulk);
    }
    spine.add(chest);

    // 4. Articulated Clavicles -> Shoulders -> Elbows -> Wrists & Sculpted Hands
    const upperArmLen = armLen * 0.52;
    const forearmLen = armLen * 0.48;
    const makeArticulatedArm = (side: -1 | 1) => {
      const clavicle = new THREE.Group();
      clavicle.position.set(side * (shoulderX * 0.28), chestH - 0.04, 0);
      const trap = new THREE.Mesh(
        new THREE.CylinderGeometry(armR * 0.72, armR * 1.02, shoulderX * 0.68, 8),
        shirtMat
      );
      trap.rotation.z = side * Math.PI * 0.42;
      trap.position.set(side * (shoulderX * 0.32), 0.008, 0);
      clavicle.add(trap);

      const shoulder = new THREE.Group();
      shoulder.position.set(side * (shoulderX * 0.72), -0.015, 0);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(armR * 1.18, 9, 8), shirtMat);
      cap.scale.set(1.02, 1.15, 0.98);
      const upper = new THREE.Mesh(
        new THREE.CylinderGeometry(armR * 1.04, armR * 0.85, upperArmLen, 10),
        shirtMat
      );
      upper.position.y = -upperArmLen * 0.5;
      shoulder.add(cap, upper);

      const elbow = new THREE.Group();
      elbow.position.set(0, -upperArmLen, 0);
      const elbowSphere = new THREE.Mesh(new THREE.SphereGeometry(armR * 0.84, 8, 8), skinMat);
      const forearm = new THREE.Mesh(
        new THREE.CylinderGeometry(armR * 0.86, armR * 0.62, forearmLen, 10),
        skinMat
      );
      forearm.position.y = -forearmLen * 0.5;
      elbow.add(elbowSphere, forearm);

      const wrist = new THREE.Group();
      wrist.position.set(0, -forearmLen, 0);
      const wristBall = new THREE.Mesh(new THREE.SphereGeometry(armR * 0.55, 7, 7), skinMat);
      const palmW = armR * 1.05;
      const palm = new THREE.Mesh(new THREE.BoxGeometry(palmW, 0.068, armR * 0.58), skinMat);
      palm.position.y = -0.036;
      wrist.add(wristBall, palm);

      for (let fi = 0; fi < 4; fi++) {
        const fingerOff = (fi - 1.5) * (palmW * 0.25);
        const fingerLen = fi === 3 ? 0.038 : fi === 0 ? 0.045 : 0.05;
        const finger = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.005, fingerLen, 5), skinMat);
        finger.position.set(fingerOff, -0.07 - fingerLen * 0.45, 0.008);
        finger.rotation.x = 0.22 + fi * 0.05;
        wrist.add(finger);
      }
      const thumb = new THREE.Mesh(new THREE.CylinderGeometry(0.0072, 0.006, 0.038, 5), skinMat);
      thumb.position.set(-side * (palmW * 0.55), -0.044, 0.015);
      thumb.rotation.set(0.25, 0, -side * 0.52);
      wrist.add(thumb);

      elbow.add(wrist);
      shoulder.add(elbow);
      clavicle.add(shoulder);
      return { clavicle, shoulder, elbow, wrist };
    };
    const leftArmRig = makeArticulatedArm(-1);
    const rightArmRig = makeArticulatedArm(1);
    chest.add(leftArmRig.clavicle, rightArmRig.clavicle);

    // 5. Articulated Neck + Anatomical 3D Head & Expressive Face
    const neckJoint = new THREE.Group();
    neckJoint.position.set(0, chestH, 0);
    const neckLen = 0.095 * (0.4 + 0.6 * hScale);
    const neckMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.052 * headPropScale, 0.064 * headPropScale, neckLen, 10),
      skinMat
    );
    neckMesh.position.set(0, neckLen * 0.4, 0);
    neckJoint.add(neckMesh);

    const headGroup = new THREE.Group();
    const headPivotY = neckLen + 0.055 * headPropScale;
    headGroup.position.set(0, headPivotY, 0);
    const hRadX = headScaleX * headPropScale;
    const hRadY = headScaleY * headPropScale;

    const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.145, 14, 12), skinMat);
    cranium.scale.set(hRadX, hRadY, 1.01 * headPropScale);
    const jawline = new THREE.Mesh(
      new THREE.CylinderGeometry(0.095 * hRadX, 0.058 * hRadX, 0.09 * hRadY, 10),
      skinMat
    );
    jawline.scale.set(1, 1, 0.92 * headPropScale);
    jawline.position.set(0, -0.072 * hRadY, 0.02 * headPropScale);
    headGroup.add(cranium, jawline);

    const earGeo = new THREE.SphereGeometry(0.028, 7, 7);
    const earL = new THREE.Mesh(earGeo, skinMat);
    earL.scale.set(0.48, 1.15, 0.78);
    earL.position.set(-0.14 * hRadX, -0.005, 0);
    const earR = earL.clone();
    earR.position.x = 0.14 * hRadX;
    headGroup.add(earL, earR);

    const noseBridge = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.021, 0.056, 6), skinMat);
    noseBridge.rotation.x = -0.34;
    noseBridge.position.set(0, -0.006, 0.146 * headPropScale);
    headGroup.add(noseBridge);

    const makeEye = (xOffset: number) => {
      const eyeGroup = new THREE.Group();
      eyeGroup.position.set(xOffset, 0.034, 0.128 * headPropScale);
      const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), scleraMat);
      sclera.scale.set(1.05, 0.88, 0.62);
      const iris = new THREE.Mesh(new THREE.SphereGeometry(0.0145, 8, 8), irisMat);
      iris.scale.set(1.0, 1.0, 0.55);
      iris.position.z = 0.012;
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.008, 6, 6), pupilMat);
      pupil.position.z = 0.016;
      eyeGroup.add(sclera, iris, pupil);
      return eyeGroup;
    };
    headGroup.add(makeEye(-0.05 * hRadX), makeEye(0.05 * hRadX));

    const browGeo = new THREE.BoxGeometry(0.046 * hRadX, 0.012, 0.018);
    const leftBrow = new THREE.Mesh(browGeo, browMat);
    leftBrow.position.set(-0.05 * hRadX, 0.078, 0.138 * headPropScale);
    const rightBrow = new THREE.Mesh(browGeo, browMat);
    rightBrow.position.set(0.05 * hRadX, 0.078, 0.138 * headPropScale);
    headGroup.add(leftBrow, rightBrow);

    const mouthMesh = new THREE.Mesh(new THREE.BoxGeometry(0.054 * hRadX, 0.015, 0.02), mouthMat);
    mouthMesh.position.set(0, -0.054, 0.134 * headPropScale);
    headGroup.add(mouthMesh);

    const hairStyle = idx % 4;
    if (hairStyle === 0) {
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.151, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.56), hairMat);
      cap.scale.set(hRadX, hRadY, 1.03 * headPropScale);
      cap.position.set(0, 0.015, -0.008);
      headGroup.add(cap);
    } else if (hairStyle === 1) {
      const top = new THREE.Mesh(new THREE.SphereGeometry(0.148, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.58), hairMat);
      top.scale.set(hRadX * 1.02, hRadY * 1.08, 1.04 * headPropScale);
      top.position.set(0, 0.025, -0.01);
      const sideBack = new THREE.Mesh(new THREE.CylinderGeometry(0.132 * hRadX, 0.142 * hRadX, 0.18, 10), hairMat);
      sideBack.scale.set(1, 1, 0.6);
      sideBack.position.set(0, -0.02, -0.075 * headPropScale);
      headGroup.add(top, sideBack);
    } else if (hairStyle === 2) {
      const afro = new THREE.Mesh(new THREE.SphereGeometry(0.178, 12, 10), hairMat);
      afro.scale.set(hRadX * 1.02, 0.95 * headPropScale, 1.02 * headPropScale);
      afro.position.set(0, 0.05, -0.022);
      headGroup.add(afro);
    } else {
      const crown = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.52), hairMat);
      crown.scale.set(hRadX, hRadY, 1.05 * headPropScale);
      crown.position.set(0, 0.025, -0.004);
      const visor = new THREE.Mesh(
        new THREE.CylinderGeometry(0.125 * hRadX, 0.132 * hRadX, 0.018, 10, 1, false, -0.9, 1.8),
        shirtMat
      );
      visor.position.set(0, 0.058, 0.115 * headPropScale);
      headGroup.add(crown, visor);
    }

    neckJoint.add(headGroup);
    chest.add(neckJoint);
    pelvis.add(spine, leftLegRig.hip, rightLegRig.hip);
    group.add(pelvis);

    const totalHeightMeters = hipY + spineOffsetY + lumbarH + chestH + headPivotY + 0.145 * hRadY;
    const heightCm = Math.round(totalHeightMeters * 100);

    const rig: ArticulatedRig = {
      pelvis,
      spine,
      chest,
      neck: neckJoint,
      head: headGroup,
      leftHip: leftLegRig.hip,
      leftKnee: leftLegRig.knee,
      leftAnkle: leftLegRig.ankle,
      leftToe: leftLegRig.toe,
      rightHip: rightLegRig.hip,
      rightKnee: rightLegRig.knee,
      rightAnkle: rightLegRig.ankle,
      rightToe: rightLegRig.toe,
      leftClavicle: leftArmRig.clavicle,
      leftShoulder: leftArmRig.shoulder,
      leftElbow: leftArmRig.elbow,
      leftWrist: leftArmRig.wrist,
      rightClavicle: rightArmRig.clavicle,
      rightShoulder: rightArmRig.shoulder,
      rightElbow: rightArmRig.elbow,
      rightWrist: rightArmRig.wrist,
      baseHipY: hipY,
      thighLen,
      shinLen,
      shoeHeight,
      legSpacing
    };

    return { group, rig, leftBrow, rightBrow, mouthMesh, heightCm };
  }

  private buildTrafficCar(bodyHex: number, index = 0): THREE.Group {
    const categories: Array<Vehicle['category']> = [
      'taxi',
      'classic_90s',
      'bus',
      'modern_2010s',
      'taxi',
      'suv_lifted',
      'garbage_truck',
      'fire_truck',
      'ambulance',
      'bus',
      'moving_truck',
      'heavy_cargo',
      'monster_truck',
      'taxi',
      'jdm',
      'muscle'
    ];
    const category = categories[index % categories.length];
    const colorStr =
      category === 'taxi'
        ? '#facc15'
        : category === 'bus'
        ? '#2563eb'
        : '#' + new THREE.Color(bodyHex).getHexString();
    const maxAniso = this.renderer?.capabilities?.getMaxAnisotropy?.() ?? 4;
    const built = buildCompositeVehicleMesh(
      {
        category,
        color: colorStr,
        suspensionHeight: 'medium'
      },
      maxAniso,
      true
    );
    for (const tex of built.textures) {
      this.createdTextures.push(tex);
    }
    return built.group;
  }

  private spawnWorldNpcs() {
    const shirtPalette = [0xd4d4d8, 0x3f3f46, 0x92400e, 0x1e3a5f, 0x365314, 0x713f12, 0x991b1b, 0x52525b, 0x0f766e, 0x6d28d9];
    const pantsPalette = [0x18181b, 0x27272a, 0x334155, 0x44403c];
    const hairPalette = [0x1c1917, 0x451a03, 0x78350f, 0x52525b, 0x92400e];
    const skinPalette = [0xf2c6a6, 0xd99b72, 0xb8764c, 0x8a5130, 0x623922, 0xe8b490];
    const bodyTypes: PedestrianBodyType[] = ['magro', 'medio', 'gordo', 'musculoso', 'atletico', 'robusto'];
    const citizenNames = [
      'Lucas', 'Mariana', 'Rafael', 'Camila', 'Bruno', 'Fernanda', 'Thiago', 'Juliana',
      'Pedro', 'Beatriz', 'Gabriel', 'Larissa', 'Felipe', 'Amanda', 'Gustavo', 'Carolina',
      'Matheus', 'Patrícia', 'Rodrigo', 'Letícia', 'Diego', 'Renata', 'Eduardo', 'Vanessa',
      'Vinícius', 'Aline', 'Leonardo', 'Daniela', 'Henrique', 'Natália'
    ];

    // Distinct natural human stature brackets (~1.50m up to ~2.03m) mixed independently across body types
    const heightScaleBrackets = [0.85, 0.91, 0.97, 1.03, 1.09, 1.15, 0.88, 1.0, 1.12, 0.94, 1.06];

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
      const npcId = `ped_atlas_${idx}`;
      const bodyType = bodyTypes[idx % bodyTypes.length];
      const heightScale = heightScaleBrackets[(idx * 5 + Math.floor(idx / bodyTypes.length) * 3) % heightScaleBrackets.length];
      const name = citizenNames[idx % citizenNames.length];
      const { group, rig, leftBrow, rightBrow, mouthMesh, heightCm } =
        this.buildPedestrianNpc(
          shirtPalette[idx % shirtPalette.length],
          pantsPalette[idx % pantsPalette.length],
          hairPalette[idx % hairPalette.length],
          skinPalette[idx % skinPalette.length],
          bodyType,
          idx,
          heightScale
        );
      const y = kind === 'crosswalk' ? this.getTerrainHeight(x, z) : this.getSidewalkAwareGroundY(x, z);
      group.position.set(x, y, z);
      group.rotation.y = Math.atan2(dirX, dirZ);
      this.scene.add(group);

      const savedMem = this.pedestrianMemories[npcId];
      const disposition: PedestrianDisposition = savedMem?.disposition ?? 'neutral';
      const initialExpression: PedestrianFaceExpression =
        disposition === 'friendly'
          ? 'happy'
          : disposition === 'hostile'
          ? 'angry'
          : disposition === 'scared'
          ? 'scared'
          : disposition === 'curious'
          ? 'curious'
          : 'neutral';

      const npcObj = {
        id: npcId,
        name: savedMem?.name ?? name,
        bodyType,
        heightCm,
        group,
        rig,
        footIk: createFootIKBlendState(),
        ragdoll: null as CharacterRagdollState | null,
        leftBrow,
        rightBrow,
        mouthMesh,
        x,
        y,
        z,
        vy: 0,
        isAirborne: false,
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
        bumpTimer: 0,
        slopeStuckTimer: 0,
        heavyImpactDespawn: false,
        isDespawned: false,
        respawnTimer: 0,
        fleeTimer: 0,
        reactionTimer: 0,
        reactionKind: 'none' as const,
        hasReactedOnSpawn: false,
        disposition,
        expression: initialExpression,
        lastPlayerLine: savedMem?.lastPlayerLine ?? '',
        lastNpcReply: savedMem?.lastNpcReply ?? '',
        lastTone: (savedMem?.lastTone ?? 'amigavel') as DialogueTone,
        interactionCount: savedMem?.interactionCount ?? 0,
        respawnCount: savedMem?.respawnCount ?? 0
      };
      this.applyPedestrianExpression(npcObj, initialExpression);
      this.pedestrianNpcs.push(npcObj);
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
    for (let i = 0; i < ALL_ATLAS_BLOCKS.length; i++) {
      const b = ALL_ATLAS_BLOCKS[i];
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
        const mesh = this.buildTrafficCar(carPalette[i % carPalette.length], i);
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
          targetHeading: heading,
          speed: route.speed,
          baseSpeed: route.speed,
          axis: route.axis,
          fixedCoord: route.fixed,
          minBound: route.min,
          maxBound: route.max,
          dir: route.dir,
          yieldTimer: 0,
          pushVelX: 0,
          pushVelZ: 0,
          angularVel: 0,
          impactTilt: 0,
          honkTimer: 0
        });
      }
    }
  }

  private buildRespawnReaction(npc: {
    name: string;
    disposition: PedestrianDisposition;
    lastPlayerLine: string;
    respawnCount: number;
  }): {
    text: string;
    expression: PedestrianFaceExpression;
    reactionKind: 'wave' | 'anger' | 'panic';
    fleeSeconds: number;
  } {
    const remembered = npc.lastPlayerLine.trim();
    const snippet = remembered.length > 54 ? `${remembered.slice(0, 51)}...` : remembered;
    if (npc.disposition === 'scared') {
      return {
        text: snippet
          ? `Socorro! Voltei aqui e lembrei de você dizendo "${snippet}"! Fica longe de mim!`
          : `Você de novo?! Lembro muito bem de você — estou chamando a polícia!`,
        expression: 'scared',
        reactionKind: 'panic',
        fleeSeconds: 7.5
      };
    }
    if (npc.disposition === 'hostile') {
      return {
        text: snippet
          ? `Não esqueci quando você falou "${snippet}"! Melhor ir embora ou vou chamar a viatura!`
          : `Ainda estou com raiva de você da última vez. Sai daqui!`,
        expression: 'angry',
        reactionKind: 'anger',
        fleeSeconds: 0
      };
    }
    if (npc.disposition === 'friendly') {
      return {
        text: snippet
          ? `E aí, beleza?! Lembro perfeitamente de quando você disse "${snippet}"! Bom te rever!`
          : `Opa, bom te ver de novo pela cidade!`,
        expression: 'happy',
        reactionKind: 'wave',
        fleeSeconds: 0
      };
    }
    if (npc.disposition === 'curious') {
      return {
        text: snippet
          ? `Olha só quem apareceu! Fiquei pensando no que você disse antes: "${snippet}".`
          : `Ei, você voltou! Quer continuar nossa conversa?`,
        expression: 'curious',
        reactionKind: 'wave',
        fleeSeconds: 0
      };
    }
    return {
      text: `Olá! Tudo tranquilo por aqui.`,
      expression: 'neutral',
      reactionKind: 'wave',
      fleeSeconds: 0
    };
  }

  private triggerPedestrianPoliceCall() {
    if (this.disablePolice) return;
    if (this.heatLevel < 1) {
      this.heatLevel = 1;
    }
    if (!this.isPolicePursuing) {
      this.isPolicePursuing = true;
      audioEngine.playPoliceAlertSound();
    }
  }

  public speakToPedestrian(
    npcId: string,
    playerLine: string,
    tone: DialogueTone,
    customNpcReply?: string
  ): NearbyPedestrianInfo | null {
    const npc =
      this.pedestrianNpcs.find((p) => p.id === npcId) ??
      (this.nearbyPedestrian
        ? this.pedestrianNpcs.find((p) => p.id === this.nearbyPedestrian!.npcId)
        : undefined);
    if (!npc) return null;

    const cleanLine = playerLine.trim();
    if (!cleanLine) return null;

    if (npc.isDespawned) {
      npc.isDespawned = false;
      npc.group.visible = true;
    }

    const lower = cleanLine.toLowerCase();
    const hadPreviousInteraction = npc.interactionCount > 0;
    const prevDisposition = npc.disposition;

    const hasThreatWords =
      /\b(morre|matar|assalto|roubar|atropel|bater|destruir|tiro|bomba|medo|corre|foge|acabar com você)\b/.test(
        lower
      );
    const hasRudeWords =
      /\b(idiota|lixo|otário|otario|burro|feio|inútil|inutil|cala a boca|sai fora|sumir|desgraça)\b/.test(
        lower
      );
    const hasApologyWords = /\b(desculpa|perdão|perdao|foi mal|me perdoa|desculpe)\b/.test(lower);
    const hasQuestionWords =
      cleanLine.includes('?') || /\b(onde|como|qual|quem|porque|por que|que horas|tudo bem)\b/.test(lower);

    let nextDisposition: PedestrianDisposition = 'friendly';
    let nextExpression: PedestrianFaceExpression = 'happy';
    let reactionKind: 'wave' | 'anger' | 'panic' = 'wave';
    let fleeSeconds = 0;

    if (tone === 'ameaca' || hasThreatWords) {
      nextDisposition = 'scared';
      nextExpression = 'scared';
      reactionKind = 'panic';
      fleeSeconds = 8.0;
    } else if (tone === 'grosseiro' || hasRudeWords) {
      if (prevDisposition === 'hostile' || prevDisposition === 'scared') {
        nextDisposition = 'scared';
        nextExpression = 'scared';
        reactionKind = 'panic';
        fleeSeconds = 6.5;
      } else {
        nextDisposition = 'hostile';
        nextExpression = 'angry';
        reactionKind = 'anger';
      }
    } else if (tone === 'desculpa' || hasApologyWords) {
      if (prevDisposition === 'scared' || prevDisposition === 'hostile') {
        nextDisposition = 'curious';
        nextExpression = 'curious';
        reactionKind = 'wave';
      } else {
        nextDisposition = 'friendly';
        nextExpression = 'happy';
        reactionKind = 'wave';
      }
    } else if (tone === 'pergunta' || hasQuestionWords) {
      if (prevDisposition === 'hostile') {
        nextDisposition = 'hostile';
        nextExpression = 'angry';
        reactionKind = 'anger';
      } else {
        nextDisposition = 'curious';
        nextExpression = 'curious';
        reactionKind = 'wave';
      }
    } else {
      if (prevDisposition === 'hostile' && tone !== 'amigavel') {
        nextDisposition = 'hostile';
        nextExpression = 'angry';
        reactionKind = 'anger';
      } else {
        nextDisposition = 'friendly';
        nextExpression = 'happy';
        reactionKind = 'wave';
      }
    }

    let autoReply = '';
    const customTrimmed = customNpcReply?.trim();
    if (customTrimmed) {
      autoReply = customTrimmed;
    } else if (nextDisposition === 'scared') {
      autoReply = hadPreviousInteraction
        ? `Chega! Primeiro foi "${npc.lastPlayerLine}" e agora "${cleanLine}"?! Vou chamar a polícia!`
        : `Ei, calma aí! Com "${cleanLine}" você tá me assustando — estou ligando para a polícia!`;
      this.triggerPedestrianPoliceCall();
    } else if (nextDisposition === 'hostile') {
      autoReply = hadPreviousInteraction
        ? `Você insiste nisso?! Já não gostei antes e agora "${cleanLine}" passou dos limites!`
        : `Olha o respeito! Se falar "${cleanLine}" de novo, eu aciono a patrulha!`;
      if (hadPreviousInteraction) {
        this.triggerPedestrianPoliceCall();
      }
    } else if (tone === 'desculpa' || hasApologyWords) {
      autoReply =
        prevDisposition === 'scared' || prevDisposition === 'hostile'
          ? `Ok... como você pediu desculpa depois do que disse antes, vou relevar desta vez.`
          : `Relaxa, nem precisa pedir desculpa! Está tudo certo entre nós.`;
    } else if (nextDisposition === 'curious') {
      autoReply = `Boa pergunta! Sobre "${cleanLine}", as ruas de ${this.currentZoneName} estão agitadas hoje — cuidado nos trilhos!`;
    } else if (tone === 'brincalhao') {
      autoReply = `Hahaha boa! "${cleanLine}" melhorou meu dia. Segue firme nas manobras!`;
    } else {
      const bodyFlavor =
        npc.bodyType === 'musculoso'
          ? 'Acabei de sair da academia e curti a energia!'
          : npc.bodyType === 'magro'
          ? 'Caminho rápido todo dia por aqui!'
          : npc.bodyType === 'gordo'
          ? 'Estava indo lanchar na conveniência agora mesmo!'
          : npc.bodyType === 'atletico'
          ? 'Estou no meio da minha corrida diária!'
          : npc.bodyType === 'robusto'
          ? 'Trabalho pesado o dia todo, mas sempre tem tempo pra um papo!'
          : 'Curto bastante essa vizinhança.';
      autoReply = `Valeu por conversar! "${cleanLine}" — ${bodyFlavor}`;
    }

    npc.disposition = nextDisposition;
    npc.lastPlayerLine = cleanLine;
    npc.lastNpcReply = autoReply;
    npc.lastTone = tone;
    npc.interactionCount += 1;
    npc.hasReactedOnSpawn = true;
    npc.reactionKind = reactionKind;
    npc.reactionTimer = 3.6;
    npc.fleeTimer = fleeSeconds;
    this.applyPedestrianExpression(npc, nextExpression);

    this.pedestrianMemories[npc.id] = {
      npcId: npc.id,
      name: npc.name,
      bodyType: npc.bodyType,
      heightCm: npc.heightCm,
      disposition: npc.disposition,
      lastPlayerLine: npc.lastPlayerLine,
      lastNpcReply: npc.lastNpcReply,
      lastTone: npc.lastTone,
      interactionCount: npc.interactionCount,
      respawnCount: npc.respawnCount,
      updatedAt: Date.now()
    };
    this.savePedestrianMemories();

    this.activePedestrianBubble = {
      npcId: npc.id,
      name: npc.name,
      bodyType: npc.bodyType,
      heightCm: npc.heightCm,
      disposition: npc.disposition,
      playerSaid: cleanLine,
      text: autoReply,
      isRemembered: false,
      respawnCount: npc.respawnCount,
      expiresAt: performance.now() + 6500
    };

    const dist = Number(Math.hypot(this.posX - npc.x, this.posZ - npc.z).toFixed(1));
    this.nearbyPedestrian = {
      npcId: npc.id,
      name: npc.name,
      bodyType: npc.bodyType,
      heightCm: npc.heightCm,
      disposition: npc.disposition,
      expression: npc.expression,
      distance: dist,
      interactionCount: npc.interactionCount,
      respawnCount: npc.respawnCount,
      lastPlayerLine: npc.lastPlayerLine,
      lastNpcReply: npc.lastNpcReply
    };
    this.dispatchTelemetry();
    return this.nearbyPedestrian;
  }

  public respawnPedestrian(npcId?: string): NearbyPedestrianInfo | null {
    const npc =
      (npcId ? this.pedestrianNpcs.find((p) => p.id === npcId) : undefined) ??
      (this.nearbyPedestrian
        ? this.pedestrianNpcs.find((p) => p.id === this.nearbyPedestrian!.npcId)
        : undefined) ??
      this.pedestrianNpcs[0];
    if (!npc) return null;

    // Respawn right in front of the player (~5.4m ahead) so the player immediately sees them remember & react
    const fwdX = Math.sin(this.heading);
    const fwdZ = Math.cos(this.heading);
    const spawnX = this.posX + fwdX * 5.4;
    const spawnZ = this.posZ + fwdZ * 5.4;
    const safe = this.resolveBuildingCollisions(spawnX, spawnZ, 0.55);

    npc.x = safe.x;
    npc.z = safe.z;
    npc.y = this.getSidewalkAwareGroundY(npc.x, npc.z);
    npc.vy = 0;
    npc.isAirborne = false;
    npc.isDespawned = false;
    npc.respawnTimer = 0;
    npc.bumpTimer = 0;
    npc.heavyImpactDespawn = false;
    npc.scatterVx = 0;
    npc.scatterVz = 0;
    npc.ragdoll = null;
    npc.respawnCount += 1;
    npc.hasReactedOnSpawn = true;
    npc.group.visible = true;
    npc.group.position.set(npc.x, npc.y, npc.z);
    npc.group.rotation.y = Math.atan2(this.posX - npc.x, this.posZ - npc.z);
    applyArticulatedIdlePose(npc.rig, this.animClockSec, 1);

    const reaction = this.buildRespawnReaction(npc);
    this.applyPedestrianExpression(npc, reaction.expression);
    npc.reactionKind = reaction.reactionKind;
    npc.reactionTimer = 4.2;
    npc.fleeTimer = reaction.fleeSeconds;
    if (npc.disposition === 'scared') {
      this.triggerPedestrianPoliceCall();
    }

    if (npc.interactionCount > 0 || this.pedestrianMemories[npc.id]) {
      this.pedestrianMemories[npc.id] = {
        npcId: npc.id,
        name: npc.name,
        bodyType: npc.bodyType,
        heightCm: npc.heightCm,
        disposition: npc.disposition,
        lastPlayerLine: npc.lastPlayerLine,
        lastNpcReply: reaction.text,
        lastTone: npc.lastTone,
        interactionCount: npc.interactionCount,
        respawnCount: npc.respawnCount,
        updatedAt: Date.now()
      };
      this.savePedestrianMemories();
    }

    this.activePedestrianBubble = {
      npcId: npc.id,
      name: npc.name,
      bodyType: npc.bodyType,
      heightCm: npc.heightCm,
      disposition: npc.disposition,
      playerSaid: npc.lastPlayerLine || undefined,
      text: reaction.text,
      isRemembered: npc.interactionCount > 0,
      respawnCount: npc.respawnCount,
      expiresAt: performance.now() + 7000
    };

    const dist = Number(Math.hypot(this.posX - npc.x, this.posZ - npc.z).toFixed(1));
    this.nearbyPedestrian = {
      npcId: npc.id,
      name: npc.name,
      bodyType: npc.bodyType,
      heightCm: npc.heightCm,
      disposition: npc.disposition,
      expression: npc.expression,
      distance: dist,
      interactionCount: npc.interactionCount,
      respawnCount: npc.respawnCount,
      lastPlayerLine: npc.lastPlayerLine || undefined,
      lastNpcReply: reaction.text
    };
    this.dispatchTelemetry();
    return this.nearbyPedestrian;
  }

  public getPedestrianMemories(): PedestrianMemoryRecord[] {
    return Object.values(this.pedestrianMemories).sort((a, b) => b.updatedAt - a.updatedAt);
  }

  public forgetPedestrianMemory(npcId: string) {
    delete this.pedestrianMemories[npcId];
    this.savePedestrianMemories();
    const npc = this.pedestrianNpcs.find((p) => p.id === npcId);
    if (npc) {
      npc.disposition = 'neutral';
      npc.lastPlayerLine = '';
      npc.lastNpcReply = '';
      npc.interactionCount = 0;
      npc.fleeTimer = 0;
      npc.reactionKind = 'none';
      npc.reactionTimer = 0;
      this.applyPedestrianExpression(npc, 'neutral');
    }
    if (this.nearbyPedestrian?.npcId === npcId) {
      this.nearbyPedestrian = {
        ...this.nearbyPedestrian,
        disposition: 'neutral',
        expression: 'neutral',
        interactionCount: 0,
        lastPlayerLine: undefined,
        lastNpcReply: undefined
      };
    }
    this.dispatchTelemetry();
  }

  private knockPedestrianToRagdoll(
    npc: (typeof this.pedestrianNpcs)[number],
    impVx: number,
    impVy: number,
    impVz: number,
    impactSpeedMs: number,
    durationSec: number,
    heavyDespawn: boolean
  ) {
    npc.scatterVx = Math.max(-28, Math.min(28, impVx));
    npc.scatterVz = Math.max(-28, Math.min(28, impVz));
    npc.vy = Math.max(1.2, Math.min(14, impVy));
    npc.isAirborne = true;
    npc.bumpTimer = durationSec;
    npc.slopeStuckTimer = 0;
    npc.heavyImpactDespawn = heavyDespawn;
    npc.ragdoll = createRagdollState(
      npc.scatterVx,
      npc.vy,
      npc.scatterVz,
      Math.atan2(npc.dirX, npc.dirZ),
      impactSpeedMs
    );
  }

  private updateWorldNpcs(delta: number) {
    const playerSpeedAbs = Math.abs(this.speed);
    const nowPerf = performance.now();

    if (this.activePedestrianBubble && nowPerf > this.activePedestrianBubble.expiresAt) {
      this.activePedestrianBubble = null;
    }

    let closestPed: NearbyPedestrianInfo | null = null;
    let closestPedDist = 9.0;

    // 1. Pedestrians along sidewalks & crosswalks
    for (let i = 0; i < this.pedestrianNpcs.length; i++) {
      const npc = this.pedestrianNpcs[i];

      // Handle natural respawn countdown after being knocked down / disappearing
      if (npc.isDespawned) {
        npc.respawnTimer = Math.max(0, npc.respawnTimer - delta);
        if (npc.respawnTimer <= 0) {
          npc.isDespawned = false;
          npc.x = npc.homeX;
          npc.z = npc.homeZ;
          npc.y = this.getSidewalkAwareGroundY(npc.x, npc.z);
          npc.vy = 0;
          npc.isAirborne = false;
          npc.bumpTimer = 0;
          npc.heavyImpactDespawn = false;
          npc.fleeTimer = 0;
          npc.scatterVx = 0;
          npc.scatterVz = 0;
          npc.ragdoll = null;
          npc.footIk = createFootIKBlendState();
          npc.respawnCount += 1;
          npc.hasReactedOnSpawn = false;
          npc.group.visible = true;
          applyArticulatedIdlePose(npc.rig, this.animClockSec, 1);
          if (npc.interactionCount > 0 && this.pedestrianMemories[npc.id]) {
            this.pedestrianMemories[npc.id].respawnCount = npc.respawnCount;
            this.savePedestrianMemories();
          }
        }
        continue;
      }

      const dx = this.posX - npc.x;
      const dz = this.posZ - npc.z;
      const distSq = dx * dx + dz * dz;
      const pedCullDist =
        this.graphicsQuality === 'low'
          ? 135
          : this.graphicsQuality === 'medium'
          ? 215
          : this.graphicsQuality === 'high'
          ? 320
          : 360;
      if (distSq > pedCullDist * pedCullDist) {
        if (npc.group.visible) npc.group.visible = false;
        continue;
      }
      if (!npc.group.visible) npc.group.visible = true;

      const distToPlayer = Math.sqrt(distSq);

      if (npc.reactionTimer > 0) {
        npc.reactionTimer = Math.max(0, npc.reactionTimer - delta);
        if (npc.reactionTimer <= 0) {
          npc.reactionKind = 'none';
        }
      }

      // Recognize player on approach after respawning
      if (distToPlayer < 8.5 && npc.interactionCount > 0 && !npc.hasReactedOnSpawn) {
        npc.hasReactedOnSpawn = true;
        const reaction = this.buildRespawnReaction(npc);
        this.applyPedestrianExpression(npc, reaction.expression);
        npc.reactionKind = reaction.reactionKind;
        npc.reactionTimer = 4.2;
        if (reaction.fleeSeconds > 0) {
          npc.fleeTimer = Math.max(npc.fleeTimer, reaction.fleeSeconds);
        }
        if (npc.disposition === 'scared') {
          this.triggerPedestrianPoliceCall();
        }
        this.activePedestrianBubble = {
          npcId: npc.id,
          name: npc.name,
          bodyType: npc.bodyType,
          heightCm: npc.heightCm,
          disposition: npc.disposition,
          playerSaid: npc.lastPlayerLine || undefined,
          text: reaction.text,
          isRemembered: true,
          respawnCount: npc.respawnCount,
          expiresAt: nowPerf + 7000
        };
      }

      // Track closest pedestrian for HUD dialogue button
      if (distToPlayer < closestPedDist && npc.bumpTimer <= 0) {
        closestPedDist = distToPlayer;
        closestPed = {
          npcId: npc.id,
          name: npc.name,
          bodyType: npc.bodyType,
          heightCm: npc.heightCm,
          disposition: npc.disposition,
          expression: npc.expression,
          distance: Number(distToPlayer.toFixed(1)),
          interactionCount: npc.interactionCount,
          respawnCount: npc.respawnCount,
          lastPlayerLine: npc.lastPlayerLine || undefined,
          lastNpcReply: npc.lastNpcReply || undefined
        };
      }

      if (npc.bumpTimer > 0) {
        npc.bumpTimer = Math.max(0, npc.bumpTimer - delta);
        const prevNpcY = npc.y;
        const currNpcGy =
          npc.kind === 'crosswalk'
            ? this.getTerrainHeight(npc.x, npc.z)
            : this.getSidewalkAwareGroundY(npc.x, npc.z);
        const npcSlope = this.sampleSlopeGradient(npc.x, npc.z, npc.y, currNpcGy);

        if (npc.isAirborne) {
          const airDecay = Math.pow(0.76, delta);
          npc.scatterVx *= airDecay;
          npc.scatterVz *= airDecay;
        } else if (npcSlope.onSlope) {
          const velDotDown = npc.scatterVx * npcSlope.downDirX + npc.scatterVz * npcSlope.downDirZ;
          const rollDecay = velDotDown < 0 ? Math.pow(0.28, delta) : Math.pow(0.54, delta);
          npc.scatterVx *= rollDecay;
          npc.scatterVz *= rollDecay;
          const rollAccel = ((19.5 * npcSlope.slopeMag) / (1 + npcSlope.slopeMag * npcSlope.slopeMag)) * 1.45;
          npc.scatterVx += npcSlope.downDirX * rollAccel * delta;
          npc.scatterVz += npcSlope.downDirZ * rollAccel * delta;
          const spdAfter = Math.hypot(npc.scatterVx, npc.scatterVz);
          if (spdAfter > 18) {
            const cap = 18 / spdAfter;
            npc.scatterVx *= cap;
            npc.scatterVz *= cap;
          }
        } else {
          const flatDecay = Math.pow(0.14, delta);
          npc.scatterVx *= flatDecay;
          npc.scatterVz *= flatDecay;
        }

        const nextX = npc.x + npc.scatterVx * delta;
        const nextZ = npc.z + npc.scatterVz * delta;
        const safeRag = this.resolveBuildingCollisions(nextX, nextZ, 0.45, npc.y);
        npc.x = safeRag.x;
        npc.z = safeRag.z;
        if (safeRag.collided) {
          let wnx = safeRag.x - nextX;
          let wnz = safeRag.z - nextZ;
          const wnMag = Math.hypot(wnx, wnz);
          if (wnMag > 1e-4) {
            wnx /= wnMag;
            wnz /= wnMag;
            const vDot = npc.scatterVx * wnx + npc.scatterVz * wnz;
            if (vDot < 0) {
              npc.scatterVx -= 1.48 * vDot * wnx;
              npc.scatterVz -= 1.48 * vDot * wnz;
            }
          } else {
            npc.scatterVx *= -0.45;
            npc.scatterVz *= -0.45;
          }
          if (npc.ragdoll) {
            injectRagdollShock(npc.ragdoll, Math.min(2.0, Math.hypot(npc.scatterVx, npc.scatterVz) * 0.14), wnx);
          }
        }

        const gyRag =
          npc.kind === 'crosswalk'
            ? this.getTerrainHeight(npc.x, npc.z)
            : this.getSidewalkAwareGroundY(npc.x, npc.z);
        const postSlope = this.sampleSlopeGradient(npc.x, npc.z, npc.y, gyRag);
        if (npc.isAirborne) {
          npc.vy -= 19.5 * delta;
          npc.y += npc.vy * delta;
          if (npc.y <= gyRag) {
            const impactVy = Math.abs(npc.vy);
            npc.y = gyRag;
            if (postSlope.onSlope) {
              const slopeKick = Math.min(8.5, impactVy * 0.58 * Math.min(1.15, postSlope.slopeMag * 2.2));
              npc.scatterVx += postSlope.downDirX * slopeKick;
              npc.scatterVz += postSlope.downDirZ * slopeKick;
            }
            if (impactVy > 2.4) {
              npc.vy = Math.min(5.6, impactVy * 0.42);
              npc.scatterVx *= 0.8;
              npc.scatterVz *= 0.8;
              npc.isAirborne = true;
              if (npc.ragdoll) {
                injectRagdollShock(npc.ragdoll, Math.min(2.2, impactVy * 0.18));
              }
            } else {
              npc.vy = 0;
              npc.isAirborne = false;
            }
          }
        } else {
          if (gyRag < prevNpcY - 0.55 && Math.hypot(npc.scatterVx, npc.scatterVz) > 3.0) {
            npc.isAirborne = true;
            npc.vy = -1.2;
          } else {
            npc.y = gyRag;
          }
        }

        const npcSlideSpeed = Math.hypot(npc.scatterVx, npc.scatterVz);
        if (!npc.isAirborne && postSlope.onSlope) {
          if (npcSlideSpeed < 0.4 && safeRag.collided) {
            npc.slopeStuckTimer += delta;
          } else if (npcSlideSpeed < 0.22) {
            npc.slopeStuckTimer += delta;
          } else {
            npc.slopeStuckTimer = 0;
          }
          if (npc.slopeStuckTimer < 1.6 && npc.bumpTimer < 0.45) {
            npc.bumpTimer = 0.45;
          }
        } else {
          npc.slopeStuckTimer = 0;
          if (!npc.isAirborne && npcSlideSpeed > 1.15 && npc.bumpTimer < 0.3) {
            npc.bumpTimer = 0.3;
          }
        }

        if (npc.isAirborne && npc.bumpTimer < 0.35) {
          npc.bumpTimer = 0.35;
        }

        if (!npc.ragdoll) {
          npc.ragdoll = createRagdollState(
            npc.scatterVx,
            npc.vy,
            npc.scatterVz,
            Math.atan2(npc.dirX, npc.dirZ),
            npcSlideSpeed
          );
        }
        stepCharacterRagdoll(
          npc.ragdoll,
          npc.scatterVx,
          npc.vy,
          npc.scatterVz,
          npc.isAirborne,
          delta,
          postSlope.onSlope
        );
        npc.group.position.set(npc.x, npc.y, npc.z);
        npc.group.rotation.y = npc.ragdoll.rotY;
        applyRagdollToRig(npc.rig, npc.ragdoll, false);

        if (npc.bumpTimer <= 0 && !npc.isAirborne) {
          npc.slopeStuckTimer = 0;
          if (npc.heavyImpactDespawn) {
            npc.isDespawned = true;
            npc.respawnTimer = 6.5;
            npc.group.visible = false;
          } else {
            npc.ragdoll = null;
            npc.footIk = createFootIKBlendState();
            applyArticulatedIdlePose(npc.rig, this.animClockSec + i * 0.73, 1);
          }
        }
        continue;
      } else if (npc.fleeTimer > 0) {
        // Sprint away in panic from the player
        npc.fleeTimer = Math.max(0, npc.fleeTimer - delta);
        const awayLen = Math.max(0.01, distToPlayer);
        const fleeX = (npc.x - this.posX) / awayLen;
        const fleeZ = (npc.z - this.posZ) / awayLen;
        npc.dirX = fleeX;
        npc.dirZ = fleeZ;
        const fleeSpeed = 5.4;
        npc.x += fleeX * fleeSpeed * delta;
        npc.z += fleeZ * fleeSpeed * delta;
        npc.phase += delta * (fleeSpeed * 4.2);
      } else if (npc.reactionTimer > 0 && distToPlayer < 9.5) {
        // Turn toward player while reacting / talking
        npc.dirX = (this.posX - npc.x) / Math.max(0.01, distToPlayer);
        npc.dirZ = (this.posZ - npc.z) / Math.max(0.01, distToPlayer);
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

      // Realistic oriented hitbox bump check with player (triggers articulated crash-test ragdoll!)
      if (distSq < 16) {
        const playerCircles = this.getEntityCircleSpecs(this.locomotionMode);
        const pFwdX = Math.sin(this.heading);
        const pFwdZ = Math.cos(this.heading);
        for (let ci = 0; ci < playerCircles.length; ci++) {
          const pc = playerCircles[ci];
          const px = this.posX + pFwdX * pc.fwd;
          const pz = this.posZ + pFwdZ * pc.fwd;
          const cdx = npc.x - px;
          const cdz = npc.z - pz;
          const dist = Math.hypot(cdx, cdz);
          const hitDist = pc.r + 0.42;
          if (dist < hitDist && dist > 0.001) {
            const isFreshPedHit = npc.bumpTimer <= 0;
            const nx = cdx / dist;
            const nz = cdz / dist;
            const push = hitDist - dist + 0.35;
            npc.x += nx * push;
            npc.z += nz * push;

            const isHeavyVehHit = this.locomotionMode !== 'on_foot' && playerSpeedAbs > 14;
            const isSprintTackle = this.locomotionMode === 'on_foot' && (playerSpeedAbs > 15 || this.isAirborne);
            if (isHeavyVehHit || isSprintTackle) {
              const pSpdMs = Math.max(4, playerSpeedAbs / 3.6);
              const impVx = nx * Math.max(5.0, pSpdMs * 0.62) + pFwdX * pSpdMs * 0.48;
              const impVz = nz * Math.max(5.0, pSpdMs * 0.62) + pFwdZ * pSpdMs * 0.48;
              const impVy = Math.min(11.5, Math.max(3.6, pSpdMs * 0.42));
              this.knockPedestrianToRagdoll(
                npc,
                impVx,
                impVy,
                impVz,
                pSpdMs,
                isHeavyVehHit ? 3.2 : 2.2,
                isHeavyVehHit
              );
              if (playerSpeedAbs > 18) {
                this.scalePlayerSpeed(0.92);
                audioEngine.playImpactSound();
              }
            } else {
              npc.x += nx * 0.45;
              npc.z += nz * 0.45;
              npc.reactionTimer = Math.max(npc.reactionTimer, 1.4);
              npc.reactionKind = 'anger';
            }

            if (isFreshPedHit && !this.isFallen && isHeavyVehHit) {
              this.recordPedestrianHit(playerSpeedAbs);
              npc.disposition = 'scared';
              npc.lastPlayerLine = npc.lastPlayerLine || 'Atropelamento em alta velocidade';
              npc.lastNpcReply = 'Ai! Você me atropelou! Nunca mais vou esquecer essa placa!';
              npc.interactionCount += 1;
              npc.hasReactedOnSpawn = true;
              this.applyPedestrianExpression(npc, 'scared');
              this.pedestrianMemories[npc.id] = {
                npcId: npc.id,
                name: npc.name,
                bodyType: npc.bodyType,
                heightCm: npc.heightCm,
                disposition: npc.disposition,
                lastPlayerLine: npc.lastPlayerLine,
                lastNpcReply: npc.lastNpcReply,
                lastTone: 'ameaca',
                interactionCount: npc.interactionCount,
                respawnCount: npc.respawnCount,
                updatedAt: Date.now()
              };
              this.savePedestrianMemories();
            }
            break;
          }
        }
      }

      if (npc.bumpTimer > 0) continue;

      const safe = this.resolveBuildingCollisions(npc.x, npc.z, 0.4);
      npc.x = safe.x;
      npc.z = safe.z;
      const gy =
        npc.kind === 'crosswalk'
          ? this.getTerrainHeight(npc.x, npc.z)
          : this.getSidewalkAwareGroundY(npc.x, npc.z);
      npc.y = gy;
      npc.group.position.set(npc.x, gy, npc.z);
      const npcYaw = Math.atan2(npc.dirX, npc.dirZ);
      npc.group.rotation.y = npcYaw;

      // Articulated 21-Joint Bipedal Walk, Flee, Idle & Reactions + Terrain Foot IK
      const isMoving =
        npc.fleeTimer > 0 || (npc.kind !== 'idle_corner' && npc.walkRange > 0 && !(npc.reactionTimer > 0 && distToPlayer < 9.5));
      if (isMoving) {
        const isFlee = npc.fleeTimer > 0;
        applyArticulatedWalkGait(
          npc.rig,
          npc.phase,
          isFlee ? 1.15 : 0.72,
          isFlee,
          0,
          delta
        );
        if (isFlee) {
          // Panic raised clavicles/elbows + wrist shake + fearful glance back
          npc.rig.leftClavicle.rotation.set(0, 0.1, -0.22);
          npc.rig.leftShoulder.rotation.set(-2.05 + Math.sin(npc.phase * 1.4) * 0.32, 0, -0.35);
          npc.rig.leftElbow.rotation.x = -1.28;
          npc.rig.leftWrist.rotation.set(Math.sin(npc.phase * 2.2) * 0.28, 0, 0.16);
          npc.rig.rightClavicle.rotation.set(0, -0.1, 0.22);
          npc.rig.rightShoulder.rotation.set(-2.05 - Math.sin(npc.phase * 1.4) * 0.32, 0, 0.35);
          npc.rig.rightElbow.rotation.x = -1.28;
          npc.rig.rightWrist.rotation.set(-Math.sin(npc.phase * 2.2) * 0.28, 0, -0.16);
          npc.rig.head.rotation.y = Math.sin(npc.phase * 0.65) * 0.42;
        }
      } else {
        revertFootIKOffsets(npc.rig, npc.footIk);
        applyArticulatedIdlePose(npc.rig, this.animClockSec + i * 0.73, delta);
        if (npc.reactionTimer > 0 && (npc.reactionKind === 'wave' || npc.reactionKind === 'anger' || npc.reactionKind === 'panic')) {
          applyArticulatedGestureOverlay(npc.rig, npc.reactionKind, nowPerf * 0.0018);
        }
      }

      const ikMaxDist =
        this.graphicsQuality === 'low'
          ? 32
          : this.graphicsQuality === 'medium'
          ? 60
          : this.graphicsQuality === 'high'
          ? 120
          : 155;
      if (distSq < ikMaxDist * ikMaxDist) {
        const staggerFar =
          this.graphicsQuality === 'low'
            ? distSq > 16 * 16
            : this.graphicsQuality === 'medium'
            ? distSq > 28 * 28
            : false;
        if (!staggerFar || (i + this.perfFrameCounter) % 2 === 0) {
          this.updateCharacterFootIK(
            npc.rig,
            npc.footIk,
            npc.x,
            gy,
            npc.z,
            npcYaw,
            npc.kind === 'crosswalk' ? 'terrain' : 'sidewalk',
            isMoving,
            staggerFar ? delta * 2 : delta
          );
        }
      }
    }

    if (!closestPed) {
      this.nearbyPedestrian = null;
    } else if (
      !this.nearbyPedestrian ||
      this.nearbyPedestrian.npcId !== closestPed.npcId ||
      this.nearbyPedestrian.disposition !== closestPed.disposition ||
      this.nearbyPedestrian.expression !== closestPed.expression ||
      this.nearbyPedestrian.distance !== closestPed.distance ||
      this.nearbyPedestrian.interactionCount !== closestPed.interactionCount ||
      this.nearbyPedestrian.respawnCount !== closestPed.respawnCount ||
      this.nearbyPedestrian.lastPlayerLine !== closestPed.lastPlayerLine ||
      this.nearbyPedestrian.lastNpcReply !== closestPed.lastNpcReply
    ) {
      this.nearbyPedestrian = closestPed;
    }

    // 2. Civilian Traffic Cars cruising lanes
    const trafficCullDist =
      this.graphicsQuality === 'low'
        ? 210
        : this.graphicsQuality === 'medium'
        ? 320
        : this.graphicsQuality === 'high'
        ? 480
        : 540;
    const trafficCullDistSq = trafficCullDist * trafficCullDist;
    for (let i = 0; i < this.trafficNpcs.length; i++) {
      const car = this.trafficNpcs[i];
      const dx = this.posX - car.x;
      const dz = this.posZ - car.z;
      const distSq = dx * dx + dz * dz;
      if (distSq > trafficCullDistSq) {
        if (car.mesh.visible) car.mesh.visible = false;
        continue;
      }
      if (!car.mesh.visible) car.mesh.visible = true;

      if (car.yieldTimer > 0) {
        car.yieldTimer = Math.max(0, car.yieldTimer - delta);
      }
      if (car.honkTimer > 0) {
        car.honkTimer = Math.max(0, car.honkTimer - delta);
      }

      const fwdX = Math.sin(car.heading);
      const fwdZ = Math.cos(car.heading);

      // 1. Intelligent Car-to-Car spacing / headway check on same lane
      let carAheadDist = 999;
      for (let j = 0; j < this.trafficNpcs.length; j++) {
        if (i === j) continue;
        const other = this.trafficNpcs[j];
        if (other.axis !== car.axis || other.dir !== car.dir) continue;
        const distAlong =
          car.axis === 'ns'
            ? (other.z - car.z) * car.dir
            : (other.x - car.x) * car.dir;
        const lateralDist =
          car.axis === 'ns'
            ? Math.abs(other.x - car.x)
            : Math.abs(other.z - car.z);
        if (distAlong > 0 && distAlong < 22 && lateralDist < 3.2) {
          if (distAlong < carAheadDist) carAheadDist = distAlong;
        }
      }

      // 2. Intelligent Pedestrian Crossing Detection
      let pedAhead = false;
      if (this.pedestrians && this.pedestrians.length > 0) {
        for (let p = 0; p < this.pedestrians.length; p++) {
          const ped = this.pedestrians[p];
          const pdx = ped.x - car.x;
          const pdz = ped.z - car.z;
          const pedFwd = pdx * fwdX + pdz * fwdZ;
          const pedLat = Math.abs(pdx * fwdZ - pdz * fwdX);
          if (pedFwd > 0.5 && pedFwd < 12.0 && pedLat < 3.2) {
            pedAhead = true;
            if (car.honkTimer <= 0 && pedFwd < 7.0) {
              audioEngine.playHornSound();
              car.honkTimer = 5.0;
            }
            break;
          }
        }
      }

      // 3. Player in lane detection
      const playerAheadDot = dx * fwdX + dz * fwdZ;
      const lateralOffset = Math.abs(dx * fwdZ - dz * fwdX);
      const playerAhead = playerAheadDot > 0 && playerAheadDot < 16 && lateralOffset < 3.6;

      const shouldYield =
        car.yieldTimer > 0 ||
        pedAhead ||
        playerAhead ||
        carAheadDist < 6.8;

      const targetSpeed = shouldYield
        ? 0
        : carAheadDist < 16
        ? Math.min(car.baseSpeed * 0.4, 20)
        : car.baseSpeed;

      car.speed += (targetSpeed - car.speed) * Math.min(1, delta * (targetSpeed === 0 ? 5.5 : 2.6));

      // 4. Physics Impulse Momentum Integration
      const physicsFriction = Math.pow(0.06, delta);
      car.pushVelX *= physicsFriction;
      car.pushVelZ *= physicsFriction;
      car.angularVel *= Math.pow(0.04, delta);
      car.impactTilt *= Math.pow(0.08, delta);

      car.x += (fwdX * (car.speed / 3.6) + car.pushVelX) * delta;
      car.z += (fwdZ * (car.speed / 3.6) + car.pushVelZ) * delta;
      car.heading += car.angularVel * delta;

      // When push impulse settles, smoothly re-align to lane heading
      if (Math.abs(car.pushVelX) < 0.4 && Math.abs(car.pushVelZ) < 0.4) {
        let diff = car.targetHeading - car.heading;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        car.heading += diff * Math.min(1, delta * 3.6);
      }

      // Turn around cleanly at avenue bounds
      if (car.axis === 'ns') {
        if (car.z > car.maxBound) {
          car.z = car.maxBound;
          car.dir = -1;
          car.targetHeading = Math.PI;
          car.heading = Math.PI;
          car.x = car.fixedCoord + car.dir * 5.6;
        } else if (car.z < car.minBound) {
          car.z = car.minBound;
          car.dir = 1;
          car.targetHeading = 0;
          car.heading = 0;
          car.x = car.fixedCoord + car.dir * 5.6;
        }
      } else {
        if (car.x > car.maxBound) {
          car.x = car.maxBound;
          car.dir = -1;
          car.targetHeading = -Math.PI / 2;
          car.heading = -Math.PI / 2;
          car.z = car.fixedCoord - car.dir * 5.6;
        } else if (car.x < car.minBound) {
          car.x = car.minBound;
          car.dir = 1;
          car.targetHeading = Math.PI / 2;
          car.heading = Math.PI / 2;
          car.z = car.fixedCoord - car.dir * 5.6;
        }
      }

      // Realistic oriented multi-circle collision between player and civilian car
      if (distSq < 36) {
        const pairHit = this.resolveVehiclePairCollision(
          this.posX,
          this.posZ,
          this.heading,
          this.getEntityCircleSpecs(this.locomotionMode),
          car.x,
          car.z,
          car.heading,
          this.CAR_HIT_CIRCLES
        );
        if (pairHit.hit) {
          const preHitSpeedKmh = playerSpeedAbs;
          const preHitVelX = this.velX;
          const preHitVelZ = this.velZ;
          const overlap = pairHit.overlap + 0.16;
          this.posX += pairHit.nx * overlap * 0.55;
          this.posZ += pairHit.nz * overlap * 0.55;

          // Physics momentum transfer impulse to traffic car
          const impulse = Math.max(9, preHitSpeedKmh * 0.45);
          car.pushVelX = -pairHit.nx * impulse;
          car.pushVelZ = -pairHit.nz * impulse;
          car.angularVel = (Math.random() - 0.5) * 5.2;
          car.impactTilt = 0.24;
          car.yieldTimer = 3.4;
          car.speed *= 0.15;
          audioEngine.playImpactSound();

          const crashThreshold =
            this.locomotionMode === 'car'
              ? 52
              : this.locomotionMode === 'motorcycle'
              ? 38
              : this.locomotionMode === 'bicycle'
              ? 28
              : this.locomotionMode === 'skateboard'
              ? 22
              : 999;

          if (preHitSpeedKmh > 26 && this.carRamCooldown <= 0) {
            this.carRamCooldown = 1.2;
            this.careerBehavior.vehiclesRammed += 1;
            this.applyTraitDelta('madness', 1.4);
            this.applyTraitDelta('calm', -0.55);
            this.recentCrashTimer = 4.0;
            if (this.locomotionMode === 'car' && this.isDrivingPoliceCruiser) {
              this.addPoliceSuspicion(32, 'Colisão no trânsito');
            }
          }

          if (!this.isFallen && this.locomotionMode === 'on_foot' && Math.abs(car.speed) > 14) {
            const cFwdX = Math.sin(car.heading);
            const cFwdZ = Math.cos(car.heading);
            const cSpdMs = Math.abs(car.speed) / 3.6;
            car.speed *= 0.45;
            audioEngine.playImpactSound();
            this.triggerOnFootRagdoll(
              pairHit.nx * 5.2 + cFwdX * cSpdMs * 0.72,
              Math.min(10.5, 4.5 + cSpdMs * 0.35),
              pairHit.nz * 5.2 + cFwdZ * cSpdMs * 0.72,
              Math.abs(car.speed),
              10
            );
          } else if (!this.isFallen && this.locomotionMode !== 'on_foot' && preHitSpeedKmh > crashThreshold) {
            car.speed = 0;
            audioEngine.playImpactSound();
            this.triggerVehicleFall({
              impactNormalX: pairHit.nx,
              impactNormalZ: pairHit.nz,
              preImpactSpeedKmh: preHitSpeedKmh,
              preImpactVelX: preHitVelX,
              preImpactVelZ: preHitVelZ,
              isWallCrash: true,
              isVehicleHit: true
            });
          } else if (preHitSpeedKmh > 22) {
            this.scalePlayerSpeed(0.78);
            audioEngine.playImpactSound();
            if (preHitSpeedKmh > 58 && this.crashDamageCooldown <= 0) {
              const endurNorm = this.careerTraits.endurance / 100;
              const armorScale = 1 + (this.armorLevel - 1) * 0.12 + endurNorm * 0.28;
              const dmg = Math.round(Math.min(14, (preHitSpeedKmh - 48) * 0.11) / armorScale);
              this.playerHealth = Math.max(0, this.playerHealth - dmg);
              this.crashDamageCooldown = 0.6;
            }
          }
        }
      }

      const gy = this.getTerrainHeight(car.x, car.z);
      const gyAhead = this.getTerrainHeight(car.x + fwdX * 2.0, car.z + fwdZ * 2.0);
      const gyBehind = this.getTerrainHeight(car.x - fwdX * 2.0, car.z - fwdZ * 2.0);
      const pitch = -Math.atan2(gyAhead - gyBehind, 4.0);
      car.mesh.position.set(car.x, gy, car.z);
      car.mesh.rotation.y = car.heading;
      car.mesh.rotation.x = pitch + car.impactTilt * 0.3;
      car.mesh.rotation.z = car.impactTilt * 0.6;
    }
  }

  private buildPoliceCar(): {
    copGroup: THREE.Group;
    beaconRed: THREE.Mesh;
    beaconBlue: THREE.Mesh;
    wheels: { fl: THREE.Group; fr: THREE.Group; rl: THREE.Group; rr: THREE.Group };
  } {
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

    return {
      copGroup: cop,
      beaconRed,
      beaconBlue,
      wheels: { fl: wFL, fr: wFR, rl: wRL, rr: wRR }
    };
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

  private readonly CAR_HIT_CIRCLES: ReadonlyArray<{ fwd: number; r: number }> = [
    { fwd: 1.24, r: 1.04 },
    { fwd: 0, r: 1.06 },
    { fwd: -1.24, r: 1.04 }
  ];
  private readonly MOTO_HIT_CIRCLES: ReadonlyArray<{ fwd: number; r: number }> = [
    { fwd: 0.56, r: 0.4 },
    { fwd: -0.56, r: 0.4 }
  ];
  private readonly BIKE_HIT_CIRCLES: ReadonlyArray<{ fwd: number; r: number }> = [
    { fwd: 0.45, r: 0.33 },
    { fwd: -0.45, r: 0.33 }
  ];
  private readonly SKATE_HIT_CIRCLES: ReadonlyArray<{ fwd: number; r: number }> = [
    { fwd: 0.35, r: 0.27 },
    { fwd: -0.35, r: 0.27 }
  ];
  private readonly FOOT_HIT_CIRCLES: ReadonlyArray<{ fwd: number; r: number }> = [{ fwd: 0, r: 0.38 }];

  private getEntityCircleSpecs(mode: LocomotionMode): ReadonlyArray<{ fwd: number; r: number }> {
    switch (mode) {
      case 'car':
        return this.CAR_HIT_CIRCLES;
      case 'motorcycle':
        return this.MOTO_HIT_CIRCLES;
      case 'bicycle':
        return this.BIKE_HIT_CIRCLES;
      case 'skateboard':
        return this.SKATE_HIT_CIRCLES;
      default:
        return this.FOOT_HIT_CIRCLES;
    }
  }

  private resolveVehiclePairCollision(
    ax: number,
    az: number,
    aHeading: number,
    aCircles: ReadonlyArray<{ fwd: number; r: number }>,
    bx: number,
    bz: number,
    bHeading: number,
    bCircles: ReadonlyArray<{ fwd: number; r: number }>
  ): { hit: boolean; nx: number; nz: number; overlap: number } {
    const aFwdX = Math.sin(aHeading);
    const aFwdZ = Math.cos(aHeading);
    const bFwdX = Math.sin(bHeading);
    const bFwdZ = Math.cos(bHeading);

    let maxOverlap = 0;
    let bestNx = 0;
    let bestNz = 0;

    for (let i = 0; i < aCircles.length; i++) {
      const ac = aCircles[i];
      const acx = ax + aFwdX * ac.fwd;
      const acz = az + aFwdZ * ac.fwd;
      for (let j = 0; j < bCircles.length; j++) {
        const bc = bCircles[j];
        const bcx = bx + bFwdX * bc.fwd;
        const bcz = bz + bFwdZ * bc.fwd;
        const dx = acx - bcx;
        const dz = acz - bcz;
        const sumR = ac.r + bc.r;
        const dSq = dx * dx + dz * dz;
        if (dSq < sumR * sumR && dSq > 0.00001) {
          const dist = Math.sqrt(dSq);
          const overlap = sumR - dist;
          if (overlap > maxOverlap) {
            maxOverlap = overlap;
            bestNx = dx / dist;
            bestNz = dz / dist;
          }
        }
      }
    }

    return { hit: maxOverlap > 0, nx: bestNx, nz: bestNz, overlap: maxOverlap };
  }

  private resolveSingleCircleAgainstGrid(
    x: number,
    z: number,
    radius: number,
    currentY?: number,
    isPlayerImpact = false,
    impactSpeedMs = 0
  ): { x: number; z: number; collided: boolean } {
    const surface = this.clampToDrivableAtlas(x, z, radius);
    let outX = surface.x;
    let outZ = surface.z;
    let collided = surface.collided;

    // 1. Destructible walls, doors & glass windows
    if (isPlayerImpact) {
      const absSpeed = Math.abs(this.speed);
      for (let d = 0; d < this.destructibleBuildings.length; d++) {
        const db = this.destructibleBuildings[d];
        if (Math.abs(outX - db.buildingX) > db.halfW + 12 || Math.abs(outZ - db.buildingZ) > db.halfD + 12) {
          continue;
        }
        for (let p = 0; p < db.parts.length; p++) {
          const part = db.parts[p];
          if (part.isDestroyed) continue;
          const b = part.collider;
          if (currentY !== undefined && b.topY !== undefined && currentY >= b.topY - 0.65) {
            continue;
          }
          const closestX = Math.max(b.minX, Math.min(outX, b.maxX));
          const closestZ = Math.max(b.minZ, Math.min(outZ, b.maxZ));
          const dx = outX - closestX;
          const dz = outZ - closestZ;
          if (dx * dx + dz * dz < radius * radius) {
            const canBreak =
              part.kind === 'window'
                ? absSpeed >= 10 || this.isNitroActive || (this.locomotionMode === 'on_foot' && absSpeed >= 4) || part.hits >= 1
                : part.kind === 'door'
                ? absSpeed >= 15 || this.isNitroActive || (this.locomotionMode === 'on_foot' && absSpeed >= 5) || part.hits >= 1
                : absSpeed >= 34 || this.isNitroActive || part.hits >= 1;

            if (canBreak) {
              this.shatterBuildingPart(db, part);
              this.scalePlayerSpeed(part.kind === 'window' ? 0.93 : part.kind === 'door' ? 0.9 : 0.84);
            } else {
              part.hits += 1;
              audioEngine.playImpactSound();
            }
          }
        }
      }

      // 2. Destructible Streetlamps (topple smoothly on vehicle impact)
      if (impactSpeedMs >= 4.2) {
        for (let l = 0; l < this.destructibleLamps.length; l++) {
          const lamp = this.destructibleLamps[l];
          if (lamp.isKnocked) continue;
          if (Math.abs(lamp.x - outX) > 2.8 || Math.abs(lamp.z - outZ) > 2.8) continue;
          const hitR = lamp.collider.radius + radius + 0.08;
          const dx = outX - lamp.x;
          const dz = outZ - lamp.z;
          if (dx * dx + dz * dz < hitR * hitR) {
            this.triggerLampKnock(lamp, outX, outZ, impactSpeedMs);
            this.scalePlayerSpeed(0.95);
            if (this.locomotionMode === 'car' && this.isDrivingPoliceCruiser) {
              this.addPoliceSuspicion(18, 'Destruição de via pública');
            }
          }
        }
      }

      // 3. Knockable Trash Bins, Garbage Bags & Fire Hydrants
      if (impactSpeedMs >= 1.8) {
        for (let k = 0; k < this.knockableProps.length; k++) {
          const prop = this.knockableProps[k];
          if (prop.isKnocked) continue;
          if (Math.abs(prop.x - outX) > 2.4 || Math.abs(prop.z - outZ) > 2.4) continue;
          if (prop.kind === 'hydrant' && impactSpeedMs < 3.6) continue;
          const hitR = prop.radius + radius + 0.06;
          const dx = outX - prop.x;
          const dz = outZ - prop.z;
          if (dx * dx + dz * dz < hitR * hitR) {
            this.triggerPropKnock(prop, outX, outZ, impactSpeedMs);
            this.scalePlayerSpeed(prop.kind === 'hydrant' ? 0.93 : prop.kind === 'trash_bin' ? 0.97 : 0.99);
            if (prop.kind === 'hydrant' && this.locomotionMode === 'car' && this.isDrivingPoliceCruiser) {
              this.addPoliceSuspicion(16, 'Colisão em hidrante');
            }
          }
        }
      }
    }

    // 4. Spatial Hash Box Colliders (Circle vs AABB closest-point push-out for natural corner sliding)
    const minCx = Math.floor((outX - radius - 2) / this.GRID_CELL_SIZE);
    const maxCx = Math.floor((outX + radius + 2) / this.GRID_CELL_SIZE);
    const minCz = Math.floor((outZ - radius - 2) / this.GRID_CELL_SIZE);
    const maxCz = Math.floor((outZ + radius + 2) / this.GRID_CELL_SIZE);
    const rSq = radius * radius;

    for (let gx = minCx; gx <= maxCx; gx++) {
      for (let gz = minCz; gz <= maxCz; gz++) {
        const list = this.boxGrid.get(this.gridCellKey(gx, gz));
        if (!list) continue;
        for (let li = 0; li < list.length; li++) {
          const b = this.activeBlocks[list[li]];
          if (!b || b.disabled) continue;
          if (currentY !== undefined) {
            if (b.topY !== undefined && currentY >= b.topY - 0.55) continue;
            if (b.minY !== undefined && currentY + 1.8 < b.minY) continue;
          }

          const closestX = Math.max(b.minX, Math.min(outX, b.maxX));
          const closestZ = Math.max(b.minZ, Math.min(outZ, b.maxZ));
          const dx = outX - closestX;
          const dz = outZ - closestZ;
          const distSq = dx * dx + dz * dz;

          if (distSq < rSq - 1e-6) {
            if (distSq > 1e-8) {
              const dist = Math.sqrt(distSq);
              const push = radius - dist;
              outX += (dx / dist) * push;
              outZ += (dz / dist) * push;
            } else {
              // Circle center is strictly inside the AABB — eject along shallowest face
              const penLeft = outX - (b.minX - radius);
              const penRight = b.maxX + radius - outX;
              const penBottom = outZ - (b.minZ - radius);
              const penTop = b.maxZ + radius - outZ;
              const minPen = Math.min(penLeft, penRight, penBottom, penTop);
              if (minPen === penLeft) outX = b.minX - radius;
              else if (minPen === penRight) outX = b.maxX + radius;
              else if (minPen === penBottom) outZ = b.minZ - radius;
              else outZ = b.maxZ + radius;
            }
            collided = true;
          }
        }
      }
    }

    // 5. Spatial Hash Cylinder Colliders (Trees, Streetlamps, Columns, Pier Posts, Desert Mesas)
    for (let gx = minCx; gx <= maxCx; gx++) {
      for (let gz = minCz; gz <= maxCz; gz++) {
        const list = this.cylGrid.get(this.gridCellKey(gx, gz));
        if (!list) continue;
        for (let li = 0; li < list.length; li++) {
          const c = this.cylinderColliders[list[li]];
          if (!c || c.disabled) continue;
          if (currentY !== undefined) {
            if (currentY >= c.topY - 0.45) continue;
            if (c.minY !== undefined && currentY + 1.8 < c.minY) continue;
          }
          const dx = outX - c.x;
          const dz = outZ - c.z;
          const sumR = c.radius + radius;
          const distSq = dx * dx + dz * dz;
          if (distSq < sumR * sumR - 1e-6) {
            if (distSq > 1e-8) {
              const dist = Math.sqrt(distSq);
              const push = sumR - dist;
              outX += (dx / dist) * push;
              outZ += (dz / dist) * push;
            } else {
              outX = c.x + sumR;
            }
            collided = true;
          }
        }
      }
    }

    return { x: outX, z: outZ, collided };
  }

  private resolveEntityWorldCollisions(
    x: number,
    z: number,
    heading: number,
    mode: LocomotionMode,
    currentY?: number,
    isPlayerImpact = false
  ): { x: number; z: number; collided: boolean } {
    const circles = this.getEntityCircleSpecs(mode);
    const fwdX = Math.sin(heading);
    const fwdZ = Math.cos(heading);
    const speedMs = Math.abs(this.speed) / 3.6;

    let outX = x;
    let outZ = z;
    let anyCollided = false;

    const passes = circles.length > 1 ? 2 : 1;
    for (let pass = 0; pass < passes; pass++) {
      for (let i = 0; i < circles.length; i++) {
        const c = circles[i];
        const cx = outX + fwdX * c.fwd;
        const cz = outZ + fwdZ * c.fwd;
        const res = this.resolveSingleCircleAgainstGrid(cx, cz, c.r, currentY, isPlayerImpact, speedMs);
        if (res.collided) {
          outX += res.x - cx;
          outZ += res.z - cz;
          anyCollided = true;
        }
      }
    }

    return { x: outX, z: outZ, collided: anyCollided };
  }

  private resolveBuildingCollisions(
    x: number,
    z: number,
    radius: number,
    currentY?: number,
    isPlayerImpact = false
  ): { x: number; z: number; collided: boolean } {
    return this.resolveSingleCircleAgainstGrid(
      x,
      z,
      radius,
      currentY,
      isPlayerImpact,
      Math.abs(this.speed) / 3.6
    );
  }

  private getDrivableSurfaceHeight(x: number, z: number, currentY: number, sidewalkPad = 0.15): number {
    const baseTerrainY = this.getTerrainHeight(x, z);
    let ground = baseTerrainY;
    const sidewalkOffset = this.getSidewalkOffsetAt(x, z, sidewalkPad);
    if (sidewalkOffset > 0 && currentY >= baseTerrainY - 0.65) {
      ground = baseTerrainY + sidewalkOffset;
    }
    let touchedRamp: string | null = null;

    for (let i = 0; i < this.rampLocations.length; i++) {
      const loc = this.rampLocations[i];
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

    // Elevated Train Station Exterior Ramps
    for (let i = 0; i < this.stationRamps.length; i++) {
      const r = this.stationRamps[i];
      if (x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ) {
        const span = r.endCoord - r.startCoord;
        const coord = r.axis === 'z' ? z : x;
        const t = Math.max(0, Math.min(1, span !== 0 ? (coord - r.startCoord) / span : 0));
        const rampY = r.baseY + t * (r.topY - r.baseY);
        if (currentY >= r.baseY - 1.1 && rampY >= ground - 0.35) {
          ground = Math.max(ground, rampY);
        }
      }
    }

    // Elevated Rooftop Boarding Platforms & Station Landing Bridges
    for (let i = 0; i < this.elevatedPlatforms.length; i++) {
      const p = this.elevatedPlatforms[i];
      if (
        x >= p.minX &&
        x <= p.maxX &&
        z >= p.minZ &&
        z <= p.maxZ &&
        currentY >= p.topY - 1.5
      ) {
        ground = Math.max(ground, p.topY);
      }
    }

    const gx = Math.floor(x / this.GRID_CELL_SIZE);
    const gz = Math.floor(z / this.GRID_CELL_SIZE);
    const list = this.boxGrid.get(this.gridCellKey(gx, gz));
    if (list) {
      for (let i = 0; i < list.length; i++) {
        const b = this.activeBlocks[list[i]];
        if (!b || b.disabled || b.noStepUp) continue;
        if (
          (b.biome === 'city' || b.walkableTop) &&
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
    }
    return ground;
  }

  private getSlopeSurfaceHeight(x: number, z: number, currentY: number): number {
    let ground = this.getTerrainHeight(x, z);

    for (let i = 0; i < this.rampLocations.length; i++) {
      const r = this.rampLocations[i].rampSpec;
      if (!r) continue;
      if (x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ) {
        const tRaw = r.dirZ > 0 ? (z - r.startZ) / (r.endZ - r.startZ) : (r.startZ - z) / (r.startZ - r.endZ);
        const t = Math.max(0, Math.min(1, tRaw));
        const rampBase = this.getTerrainHeight(x, r.startZ);
        const rampY = rampBase + t * r.maxHeight;
        if (currentY >= rampBase - 0.9 && rampY >= ground - 0.2) {
          ground = Math.max(ground, rampY);
        }
      }
    }

    for (let i = 0; i < this.stationRamps.length; i++) {
      const r = this.stationRamps[i];
      if (x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ) {
        const span = r.endCoord - r.startCoord;
        const coord = r.axis === 'z' ? z : x;
        const t = Math.max(0, Math.min(1, span !== 0 ? (coord - r.startCoord) / span : 0));
        const rampY = r.baseY + t * (r.topY - r.baseY);
        if (currentY >= r.baseY - 1.1 && rampY >= ground - 0.35) {
          ground = Math.max(ground, rampY);
        }
      }
    }

    return ground;
  }

  private sampleSlopeGradient(
    x: number,
    z: number,
    currentY: number,
    groundY: number
  ): {
    onSlope: boolean;
    slopeMag: number;
    downDirX: number;
    downDirZ: number;
  } {
    const hCenter = this.getSlopeSurfaceHeight(x, z, currentY);
    // Ignore slope underneath if resting on a flat elevated rooftop or station platform
    if (Math.abs(groundY - hCenter) > 0.45) {
      return { onSlope: false, slopeMag: 0, downDirX: 0, downDirZ: 0 };
    }

    const eps = 0.75;
    const hPx = this.getSlopeSurfaceHeight(x + eps, z, currentY);
    const hMx = this.getSlopeSurfaceHeight(x - eps, z, currentY);
    const hPz = this.getSlopeSurfaceHeight(x, z + eps, currentY);
    const hMz = this.getSlopeSurfaceHeight(x, z - eps, currentY);

    // Guard against sheer cliff or ramp-side vertical drops
    const rawDx =
      Math.abs(hPx - hCenter) > 1.8 || Math.abs(hMx - hCenter) > 1.8 ? 0 : (hPx - hMx) / (2 * eps);
    const rawDz =
      Math.abs(hPz - hCenter) > 1.8 || Math.abs(hMz - hCenter) > 1.8 ? 0 : (hPz - hMz) / (2 * eps);

    const slopeMag = Math.hypot(rawDx, rawDz);
    if (slopeMag < 0.042) {
      return { onSlope: false, slopeMag, downDirX: 0, downDirZ: 0 };
    }

    return {
      onSlope: true,
      slopeMag,
      downDirX: -rawDx / slopeMag,
      downDirZ: -rawDz / slopeMag
    };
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

    const minCx = Math.floor((x - Math.max(0, pad) - 2) / this.GRID_CELL_SIZE);
    const maxCx = Math.floor((x + Math.max(0, pad) + 2) / this.GRID_CELL_SIZE);
    const minCz = Math.floor((z - Math.max(0, pad) - 2) / this.GRID_CELL_SIZE);
    const maxCz = Math.floor((z + Math.max(0, pad) + 2) / this.GRID_CELL_SIZE);

    for (let gx = minCx; gx <= maxCx; gx++) {
      for (let gz = minCz; gz <= maxCz; gz++) {
        const bList = this.boxGrid.get(this.gridCellKey(gx, gz));
        if (bList) {
          for (let i = 0; i < bList.length; i++) {
            const b = this.activeBlocks[bList[i]];
            if (!b || b.disabled) continue;
            if (b.minY !== undefined && b.minY > 2.5) continue;
            if (x >= b.minX - pad && x <= b.maxX + pad && z >= b.minZ - pad && z <= b.maxZ + pad) {
              return true;
            }
          }
        }
        const cList = this.cylGrid.get(this.gridCellKey(gx, gz));
        if (cList) {
          for (let i = 0; i < cList.length; i++) {
            const c = this.cylinderColliders[cList[i]];
            if (!c || c.disabled) continue;
            if (c.minY !== undefined && c.minY > 2.5) continue;
            const r = c.radius + pad;
            if (r > 0) {
              const dx = x - c.x;
              const dz = z - c.z;
              if (dx * dx + dz * dz <= r * r) return true;
            }
          }
        }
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
    let zoneName = t(this.language, 'zone.jounnte_center');

    // Seamless dynamic Atlas territory detection
    if (this.posX <= -1000 && this.posZ <= -560) {
      this.mapId = 'the_laymed';
    } else if (this.posX >= 600 && this.posZ >= 240) {
      this.mapId = 'the_jounnte';
    } else {
      this.mapId = 'the_chamed';
    }

    // Check if on an interconnecting bridge across expanded Atlas
    const onNorthBridge = this.posX >= 360 && this.posX <= 760 && this.posZ >= 858 && this.posZ <= 902;
    const onDesertBridge = this.posX >= -1120 && this.posX <= -680 && this.posZ >= -1302 && this.posZ <= -1258;
    const onCoastBridge = this.posZ <= -1475 || (this.posX >= 1178 && this.posX <= 1222 && this.posZ < 320);

    if (onNorthBridge) {
      env = 'highway';
      zoneName = 'The Jounnte ⇄ The Chamed';
    } else if (onDesertBridge) {
      env = 'highway';
      zoneName = 'The Chamed ⇄ The Laymed';
    } else if (onCoastBridge) {
      env = 'highway';
      zoneName = 'The Jounnte ⇄ The Laymed';
    } else if (this.mapId === 'the_laymed') {
      if (this.posZ < -1080) {
        env = 'highway';
        zoneName = t(this.language, 'zone.laymed_desert');
      } else {
        env = 'intersection';
        zoneName = t(this.language, 'zone.laymed_town');
      }
    } else if (this.mapId === 'the_chamed') {
      if (Math.hypot(this.posX - 282, this.posZ - 415) < 75) {
        env = 'highway';
        zoneName = 'Mansão L&M · The Chamed';
      } else if (this.posZ > 680) {
        env = 'highway';
        zoneName = 'Av. Principal · The Chamed';
      } else if (this.posZ < -1080) {
        env = 'rain';
        zoneName = t(this.language, 'zone.chamed_town');
      } else if (this.posZ < -720) {
        env = 'intersection';
        zoneName = t(this.language, 'zone.chamed_town');
      } else {
        env = 'highway';
        zoneName = t(this.language, 'zone.chamed_forest');
      }
    } else {
      // Map 1: The Jounnte
      if (this.isAirborne && this.airTime > 0.35) {
        env = 'highway';
        zoneName = 'The Jounnte · Skyway';
      } else if (this.posZ < 700) {
        env = 'rain';
        zoneName = t(this.language, 'zone.jounnte_industrial');
      } else if (this.posZ > 1280) {
        env = 'intersection';
        zoneName = t(this.language, 'zone.jounnte_center');
      } else {
        env = 'intersection';
        zoneName = t(this.language, 'zone.jounnte_residential');
      }
    }

    this.currentEnvironment = env;
    this.currentZoneName = zoneName;
    audioEngine.updateCitySoundscape(env, this.speed);
  }

  private handleKeyDown = (e: KeyboardEvent) => {
    const activeTag = (document.activeElement as HTMLElement | null)?.tagName;
    if (activeTag === 'INPUT' || activeTag === 'TEXTAREA' || activeTag === 'SELECT') return;
    if (this.isPaused || this.isBusted || this.playerHealth <= 0) return;
    switch (e.code) {
      case 'KeyW':
      case 'ArrowUp':
        if (this.isSitting) this.standUpFromBench();
        this.isKeyboardThrottle = true;
        this.inputThrottle = 1;
        break;
      case 'KeyS':
      case 'ArrowDown':
        if (this.isSitting) this.standUpFromBench();
        this.isKeyboardBrake = true;
        this.inputBrake = 1;
        break;
      case 'KeyA':
      case 'ArrowLeft':
        if (this.isSitting) this.standUpFromBench();
        this.isKeyboardSteer = true;
        this.inputSteer = 1;
        break;
      case 'KeyD':
      case 'ArrowRight':
        if (this.isSitting) this.standUpFromBench();
        this.isKeyboardSteer = true;
        this.inputSteer = -1;
        break;
      case 'Space':
        if (this.isSitting) this.standUpFromBench();
        if (!e.repeat) this.jumpRequested = true;
        this.isKeyboardHandbrake = true;
        this.inputHandbrake = true;
        break;
      case 'ShiftLeft':
      case 'ShiftRight':
        this.isKeyboardNitro = true;
        this.inputNitro = true;
        break;
      case 'KeyC':
        this.cycleCameraMode();
        break;
      case 'KeyR':
        if (!this.insideLocationId) this.resetCarPosition();
        break;
      case 'KeyE':
        if (this.isRidingMountainTram) {
          this.exitMountainTram();
          break;
        }
        if (this.canBoardMountainTram()) {
          this.enterMountainTram();
          break;
        }
        if (this.locomotionMode === 'train_steam' || this.locomotionMode === 'train_electric') {
          if (this.nearbySwitchPrompt) {
            this.toggleNearbyRailroadSwitch();
            break;
          }
        }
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
          if (this.isSitting) this.standUpFromBench();
          this.interactContextualVehicle();
        }
        break;
      case 'KeyG':
        if (!this.insideLocationId && !this.isFallen) {
          if (this.nearbyPickup) {
            this.collectNearbyPickup();
          } else {
            this.toggleSitOnBench();
          }
        }
        break;
      case 'KeyQ':
        if (!this.insideLocationId) {
          const maxSlots = this.bagUnlocked ? 10 : 8;
          const nextSlot = (this.activeInventorySlot % maxSlots) + 1;
          this.selectInventorySlot(nextSlot);
        }
        break;
      case 'KeyV':
        if (!this.insideLocationId && !this.isFallen) {
          this.useActiveInventorySlotOrFire();
        }
        break;
      case 'KeyP':
        this.togglePhotoMode();
        break;
    }
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    if (this.isBusted || this.playerHealth <= 0) {
      this.inputThrottle = 0;
      this.inputBrake = 0;
      this.inputSteer = 0;
      this.inputHandbrake = false;
      this.inputNitro = false;
      this.isKeyboardThrottle = false;
      this.isKeyboardBrake = false;
      this.isKeyboardSteer = false;
      this.isKeyboardHandbrake = false;
      this.isKeyboardNitro = false;
      return;
    }
    switch (e.code) {
      case 'KeyW':
      case 'ArrowUp':
        this.isKeyboardThrottle = false;
        if (!this.isPointerDownThrottle) this.inputThrottle = 0;
        break;
      case 'KeyS':
      case 'ArrowDown':
        this.isKeyboardBrake = false;
        if (!this.isPointerDownBrake) this.inputBrake = 0;
        break;
      case 'KeyA':
      case 'ArrowLeft':
      case 'KeyD':
      case 'ArrowRight':
        this.isKeyboardSteer = false;
        if (!this.isPointerDragging) this.inputSteer = 0;
        break;
      case 'Space':
        this.isKeyboardHandbrake = false;
        this.inputHandbrake = false;
        break;
      case 'ShiftLeft':
      case 'ShiftRight':
        this.isKeyboardNitro = false;
        this.inputNitro = false;
        break;
    }
  };

  private handleGamepadConnected = (e: GamepadEvent) => {
    this.isGamepadConnected = true;
    this.gamepadName = e.gamepad.id || 'Controle Gamepad';
  };

  private handleGamepadDisconnected = () => {
    const gamepads = navigator.getGamepads ? navigator.getGamepads() : [];
    const activeGp = Array.from(gamepads).find((gp) => gp && gp.connected);
    if (activeGp) {
      this.isGamepadConnected = true;
      this.gamepadName = activeGp.id || 'Controle Gamepad';
    } else {
      this.isGamepadConnected = false;
      this.gamepadName = '';
    }
  };

  private handleContextMenu = (e: MouseEvent) => {
    e.preventDefault();
  };

  private handlePointerDown = (e: PointerEvent) => {
    const target = e.target as HTMLElement | null;
    if (target && (target.tagName === 'BUTTON' || target.closest('button'))) return;
    if (this.isPaused || this.isBusted || this.playerHealth <= 0) return;

    if (e.button === 0) {
      this.isPointerDownThrottle = true;
      this.inputThrottle = 1;
      this.isPointerDragging = true;
      this.pointerStartX = e.clientX;
      if (this.isSitting) this.standUpFromBench();
    } else if (e.button === 2) {
      this.isPointerDownBrake = true;
      this.inputBrake = 1;
      if (this.isSitting) this.standUpFromBench();
    } else if (e.button === 1) {
      e.preventDefault();
      this.cycleCameraMode();
    }
  };

  private handlePointerMove = (e: PointerEvent) => {
    if (this.isPaused || this.isBusted || this.playerHealth <= 0) return;
    if (!this.isPointerDragging) return;

    const deltaX = e.clientX - this.pointerStartX;
    const rawNorm = -(deltaX / 110);
    const clampedRaw = Math.max(-1, Math.min(1, rawNorm));
    const adjusted = this.applySteeringDeadzone(clampedRaw);
    if (adjusted !== 0) {
      this.inputSteer = adjusted;
    } else if (!this.isKeyboardSteer) {
      this.inputSteer = 0;
    }
  };

  private handlePointerUp = (e: PointerEvent) => {
    if (e.button === 0) {
      this.isPointerDownThrottle = false;
      if (!this.isKeyboardThrottle) this.inputThrottle = 0;
      this.isPointerDragging = false;
      if (!this.isKeyboardSteer) this.inputSteer = 0;
    } else if (e.button === 2) {
      this.isPointerDownBrake = false;
      if (!this.isKeyboardBrake) this.inputBrake = 0;
    }
  };

  private handleWheel = (e: WheelEvent) => {
    if (this.isPaused || this.isBusted || this.playerHealth <= 0) return;
    e.preventDefault();
    if (e.deltaY < -24) {
      this.inputNitro = true;
      setTimeout(() => { if (!this.isKeyboardNitro) this.inputNitro = false; }, 320);
    } else if (e.deltaY > 24) {
      this.inputHandbrake = true;
      setTimeout(() => { if (!this.isKeyboardHandbrake) this.inputHandbrake = false; }, 320);
    }
  };

  private pollGamepad() {
    if (!navigator.getGamepads) return;
    const gamepads = navigator.getGamepads();
    let gp: Gamepad | null = null;
    for (let i = 0; i < gamepads.length; i++) {
      if (gamepads[i] && gamepads[i]!.connected) {
        gp = gamepads[i];
        break;
      }
    }

    if (!gp) {
      if (this.isGamepadConnected) {
        this.isGamepadConnected = false;
        this.gamepadName = '';
      }
      return;
    }

    this.isGamepadConnected = true;
    if (!this.gamepadName) {
      this.gamepadName = gp.id || 'Controle Gamepad';
    }

    if (this.isPaused || this.isBusted || this.playerHealth <= 0) {
      return;
    }

    // Left analog stick (axes 0 and 1)
    const stickX = gp.axes[0] ?? 0;
    const stickY = gp.axes[1] ?? 0;

    // Steering from left analog stick using configured steering deadzone
    const stickSteer = this.applySteeringDeadzone(-stickX);
    if (stickSteer !== 0) {
      // In this engine, negative is right, positive is left
      this.inputSteer = stickSteer;
    } else if (!this.isKeyboardSteer && !this.isPointerDragging) {
      const dpadLeft = gp.buttons[14]?.pressed ?? false;
      const dpadRight = gp.buttons[15]?.pressed ?? false;
      if (dpadLeft) this.inputSteer = 1;
      else if (dpadRight) this.inputSteer = -1;
      else if (this.inputSteer !== 0 && !this.gyroEnabled) {
        this.inputSteer = 0;
      }
    }

    // Throttle: RT (trigger 7), Stick Y up, or D-Pad Up / A button
    const triggerRT = gp.buttons[7]?.value ?? (gp.buttons[7]?.pressed ? 1 : 0);
    const triggerLT = gp.buttons[6]?.value ?? (gp.buttons[6]?.pressed ? 1 : 0);
    const dpadUp = gp.buttons[12]?.pressed ?? false;
    const dpadDown = gp.buttons[13]?.pressed ?? false;
    const btnA = gp.buttons[0]?.pressed ?? false;

    if (triggerRT > 0.08) {
      this.inputThrottle = triggerRT;
      if (this.isSitting) this.standUpFromBench();
    } else if (stickY < -0.2) {
      this.inputThrottle = -stickY;
      if (this.isSitting) this.standUpFromBench();
    } else if (dpadUp || btnA) {
      this.inputThrottle = 1;
      if (this.isSitting) this.standUpFromBench();
    } else if (!this.isKeyboardThrottle && !this.isPointerDownThrottle) {
      this.inputThrottle = 0;
    }

    // Brake / Reverse: LT (trigger 6), Stick Y down, or D-Pad Down
    if (triggerLT > 0.08) {
      this.inputBrake = triggerLT;
      if (this.isSitting) this.standUpFromBench();
    } else if (stickY > 0.2) {
      this.inputBrake = stickY;
      if (this.isSitting) this.standUpFromBench();
    } else if (dpadDown) {
      this.inputBrake = 1;
      if (this.isSitting) this.standUpFromBench();
    } else if (!this.isKeyboardBrake && !this.isPointerDownBrake) {
      this.inputBrake = 0;
    }

    // Handbrake / Drift / Jump (B button = button 1 or LB = button 4)
    const btnB = gp.buttons[1]?.pressed ?? false;
    const btnLB = gp.buttons[4]?.pressed ?? false;
    if (btnB || btnLB) {
      this.inputHandbrake = true;
      if (this.isSitting) this.standUpFromBench();
    } else if (!this.isKeyboardHandbrake) {
      this.inputHandbrake = false;
    }

    // Nitro / Sprint (X button = button 2 or RB = button 5)
    const btnX = gp.buttons[2]?.pressed ?? false;
    if (btnX) {
      this.inputNitro = true;
    } else if (!this.isKeyboardNitro) {
      this.inputNitro = false;
    }

    // Edge triggers for toggles
    const currBtnY = gp.buttons[3]?.pressed ?? false;
    const currBtnRB = gp.buttons[5]?.pressed ?? false;
    const currBtnBack = gp.buttons[8]?.pressed ?? false;
    const currBtnStart = gp.buttons[9]?.pressed ?? false;

    // Y button: Cycle Camera
    if (currBtnY && !this.lastGamepadButtons[3]) {
      this.cycleCameraMode();
    }

    // RB button: Contextual vehicle enter/exit/steal
    if (currBtnRB && !this.lastGamepadButtons[5]) {
      if (this.isSitting) this.standUpFromBench();
      this.interactContextualVehicle();
    }

    // Back / View button: Photo Mode
    if (currBtnBack && !this.lastGamepadButtons[8]) {
      this.togglePhotoMode();
    }

    // Start button: Pause / Resume
    if (currBtnStart && !this.lastGamepadButtons[9]) {
      if (this.isPaused) this.resumeGame();
      else this.pauseGame();
    }

    // Update button edge cache
    for (let b = 0; b < gp.buttons.length; b++) {
      this.lastGamepadButtons[b] = gp.buttons[b]?.pressed ?? false;
    }
  }

  private applySteeringDeadzone(rawInput: number): number {
    const dz = Math.max(0, Math.min(0.35, this.steeringDeadzone));
    const mag = Math.abs(rawInput);
    if (mag <= dz) return 0;
    const remapped = Math.min(1, (mag - dz) / Math.max(0.05, 1 - dz));
    return Math.sign(rawInput) * remapped;
  }

  private handleDeviceOrientation = (e: DeviceOrientationEvent) => {
    if (!this.gyroEnabled || e.gamma === null) return;
    const rawTilt = Math.max(-1, Math.min(1, e.gamma / 45));
    const filteredTilt = this.applySteeringDeadzone(rawTilt);
    const scaled = Math.max(-1, Math.min(1, filteredTilt * this.gyroSensitivity));
    this.inputSteer = -scaled;
  };

  public setGyroEnabled(enabled: boolean) {
    this.gyroEnabled = enabled;
  }

  public setGyroSensitivity(sens: number) {
    this.gyroSensitivity = Number.isFinite(sens) ? Math.max(0.4, Math.min(2.5, sens)) : 1.0;
  }

  public setSteeringDeadzone(deadzone: number) {
    this.steeringDeadzone = Number.isFinite(deadzone) ? Math.max(0, Math.min(0.35, deadzone)) : 0.1;
  }

  private resetCarPosition() {
    this.clearFallVisuals(true);
    this.setLocomotionMode(this.locomotionMode);
    const spawn = getMapSpawnPoint(this.mapId);
    this.posX = spawn.x;
    this.posZ = spawn.z;
    this.posY = this.getDrivableSurfaceHeight(this.posX, this.posZ, 100);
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

    if (this.isBusted && this.gameOverReason === 'hp_zero') {
      this.deathSlowMoScale = THREE.MathUtils.damp(this.deathSlowMoScale, 0.2, 4.2, delta);
      this.deathOrbitAngle += delta * 0.24;
    } else {
      this.deathSlowMoScale = 1.0;
    }
    const simDelta = delta * this.deathSlowMoScale;
    this.animClockSec += simDelta;
    this.perfFrameCounter++;

    if (this.isPhotoMode) {
      this.updatePhotoMode(delta);
      this.renderer.render(this.scene, this.camera);
      return;
    }

    if (this.activeCutscene) {
      this.updateCutscene(delta);
      this.updateTrains(delta);
      this.updateMountainTram(delta);
      this.updateRainParticles(delta);
      if (this.keyLight && this.keyLight.castShadow) {
        this.keyLight.position.set(this.camera.position.x + 120, 220, this.camera.position.z + 90);
        this.keyLight.target.position.copy(this.targetCamLook);
        this.keyLight.target.updateMatrixWorld();
      }
      this.renderer.render(this.scene, this.camera);
      return;
    }

    if (this.isPaused) {
      this.updateCamera(Math.max(delta, 0.016));
      if (this.keyLight && this.keyLight.castShadow) {
        this.keyLight.position.set(this.posX + 180, 220, this.posZ + 130);
        this.keyLight.target.position.set(this.posX, this.posY, this.posZ);
        this.keyLight.target.updateMatrixWorld();
      }
      this.renderer.render(this.scene, this.camera);
      return;
    }

    this.pollGamepad();

    if (this.isBusted || this.playerHealth <= 0) {
      this.inputThrottle = 0;
      this.inputBrake = 0;
      this.inputSteer = 0;
      this.inputHandbrake = false;
      this.inputNitro = false;
      this.nearbyVehiclePrompt = null;
      this.nearbyPickup = null;
    } else {
      this.recordReplaySnapshot(simDelta);
      this.updateNearbyVehiclePrompts();
      this.updatePhoneBatteryAndFuel(simDelta);
    }

    this.updateWorldTimeAndWeather(simDelta);
    this.updatePhysics(simDelta);
    this.updateAnimatedDoorsAndPickups(simDelta, now);
    this.updateTracerBullets(simDelta);
    this.updateTrains(simDelta);
    this.updateMountainTram(simDelta);
    this.updateWorldNpcs(simDelta);
    this.updateDecorationsAndBenches(simDelta);
    this.updateDebrisParticles(simDelta);
    this.updateRemotePeersAndRaceBeacon(simDelta, now);
    this.checkBorderGates(now);
    this.checkAccessibleLocations(now);
    this.updateZoneAndSoundscape();
    this.updateRainParticles(simDelta);
    this.updatePoliceDisguise(simDelta);
    this.updatePolicePursuit(simDelta);
    this.updateCareerProgression(simDelta, now);
    this.updateCamera(this.isBusted && this.gameOverReason === 'hp_zero' ? delta * 0.52 : delta);
    this.updateAudio(simDelta);
    this.updateDistanceCullingStep(false);

    if (this.keyLight && this.keyLight.castShadow) {
      this.keyLight.position.set(this.posX + 180, 220, this.posZ + 130);
      this.keyLight.target.position.set(this.posX, this.posY, this.posZ);
      this.keyLight.target.updateMatrixWorld();
    }

    this.renderer.render(this.scene, this.camera);
  };

  private checkAccessibleLocations(now: number) {
    const pulse = 1 + Math.sin(now * 0.004) * 0.07;
    const markerVisDist =
      this.graphicsQuality === 'low' ? 175 : this.graphicsQuality === 'medium' ? 270 : 99999;
    const markerVisDistSq = markerVisDist * markerVisDist;
    for (let i = 0; i < this.locationMarkers.length; i++) {
      const m = this.locationMarkers[i];
      const dx = this.posX - m.loc.entryX;
      const dz = this.posZ - m.loc.entryZ;
      const distSq = dx * dx + dz * dz;
      const visible = distSq <= markerVisDistSq;
      if (m.ringMesh.visible !== visible) m.ringMesh.visible = visible;
      const pillarShouldShow = visible && m.loc.type !== 'house';
      if (m.pillarMesh.visible !== pillarShouldShow) m.pillarMesh.visible = pillarShouldShow;
      if (visible && distSq < 220 * 220) {
        m.ringMesh.scale.set(pulse, pulse, 1);
        if (pillarShouldShow) {
          m.pillarMesh.rotation.y += 0.015;
        }
      }
    }

    const isInsideLocalBox = (
      bx: number,
      bz: number,
      rotY: number,
      halfW: number,
      halfD: number,
      groundY: number,
      wallH: number
    ) => {
      const dx = this.posX - bx;
      const dz = this.posZ - bz;
      if (Math.abs(dx) > halfW + 2 || Math.abs(dz) > halfD + 2) return false;
      const cos = Math.cos(rotY);
      const sin = Math.sin(rotY);
      const lx = dx * cos - dz * sin;
      const lz = dx * sin + dz * cos;
      return (
        Math.abs(lx) <= halfW - 0.7 &&
        Math.abs(lz) <= halfD - 0.7 &&
        this.posY <= groundY + wallH + 1.2
      );
    };

    // Keep ALL building roofs intact permanently (fixes disappearing roof bug),
    // and illuminate/show interiors whenever the player is inside or right outside the doorway!
    let activeInterior:
      | {
          loc: AccessibleLocationDef;
          buildingX: number;
          buildingZ: number;
          facingRotY: number;
          halfW: number;
          halfD: number;
          groundY: number;
          wallH: number;
        }
      | null = null;
    for (let i = 0; i < this.destructibleBuildings.length; i++) {
      const db = this.destructibleBuildings[i];
      const isInside = isInsideLocalBox(
        db.buildingX,
        db.buildingZ,
        db.facingRotY,
        db.halfW,
        db.halfD,
        db.groundY,
        db.wallH
      );
      const nearDist = Math.max(db.halfW, db.halfD) + 26;
      const dx = this.posX - db.buildingX;
      const dz = this.posZ - db.buildingZ;
      const shouldShowInt = isInside || dx * dx + dz * dz <= nearDist * nearDist;
      if (db.interiorGroup.visible !== shouldShowInt) {
        db.interiorGroup.visible = shouldShowInt;
      }
      if (!db.roofGroup.visible) {
        db.roofGroup.visible = true;
      }
      if (isInside) activeInterior = db;
    }

    // Update inside/nearby visibility for all walk-in houses & civic/commercial buildings
    for (let i = 0; i < this.walkableInteriors.length; i++) {
      const wi = this.walkableInteriors[i];
      const isInside = isInsideLocalBox(
        wi.buildingX,
        wi.buildingZ,
        wi.facingRotY,
        wi.halfW,
        wi.halfD,
        wi.groundY,
        wi.wallH
      );
      const nearDist = Math.max(wi.halfW, wi.halfD) + 24;
      const dx = this.posX - wi.buildingX;
      const dz = this.posZ - wi.buildingZ;
      const shouldShowInt = isInside || dx * dx + dz * dz <= nearDist * nearDist;
      if (wi.interiorGroup.visible !== shouldShowInt) {
        wi.interiorGroup.visible = shouldShowInt;
      }
      if (!wi.roofGroup.visible) {
        wi.roofGroup.visible = true;
      }
      if (isInside) activeInterior = wi;
    }

    this.activeWalkInInterior = activeInterior;

    if (this.sharedInteriorLight) {
      if (activeInterior && this.graphicsQuality !== 'low') {
        this.sharedInteriorLight.visible = true;
        this.sharedInteriorLight.position.set(
          activeInterior.buildingX,
          activeInterior.groundY + Math.min(4.2, activeInterior.wallH - 0.8),
          activeInterior.buildingZ
        );
        this.sharedInteriorLight.color.setHex(0xfef3c7);
        this.sharedInteriorLight.intensity = 2.6;
        this.sharedInteriorLight.distance = Math.max(activeInterior.halfW, activeInterior.halfD) * 3.0;
      } else {
        this.sharedInteriorLight.visible = false;
        this.sharedInteriorLight.intensity = 0;
      }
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
      const insideFootprint =
        Math.abs(this.posX - loc.buildingX) <= loc.buildingW * 0.5 &&
        Math.abs(this.posZ - loc.buildingZ) <= loc.buildingD * 0.5;
      const effectiveDist = insideFootprint ? Math.min(d, 2) : d;
      if (effectiveDist < bestDist) {
        bestDist = effectiveDist;
        const localizedSubtitle =
          loc.type === 'house'
            ? localizeHouseSubtitle(loc.houseStyle ?? 'modern', this.language)
            : getLocationTypeLabel(loc.type, this.language);
        closest = {
          id: loc.id,
          name: loc.name,
          shortSign: loc.shortSign,
          subtitle: localizedSubtitle,
          mapId: loc.mapId,
          type: loc.type,
          distance: Math.round(effectiveDist),
          x: loc.entryX,
          z: loc.entryZ,
          destructible: loc.destructible,
          isDestroyed: loc.destructible ? this.destroyedBuildingIds.has(loc.id) : undefined
        };
      }
    }
    if (!closest && this.canBoardMountainTram()) {
      const atSummit = this.mountainTramProgress > 0.5;
      closest = {
        id: atSummit ? 'station_bonde_summit' : 'station_bonde_base',
        name: atSummit ? 'Bonde da Serra (Mirante - Descer)' : 'Bonde da Serra (Subir ao Mirante)',
        subtitle: atSummit ? 'Mirante Panorâmico 82m' : 'Estação Base da Serra',
        district: 'The Chamed',
        type: 'building',
        distance: Math.round(Math.min(
          Math.hypot(this.posX - this.mountainTramBasePos.x, this.posZ - this.mountainTramBasePos.z),
          Math.hypot(this.posX - this.mountainTramSummitPos.x, this.posZ - this.mountainTramSummitPos.z)
        ))
      };
    }
    this.nearbyLocation = closest;
  }

  private triggerVehicleFall(options?: {
    impactNormalX?: number;
    impactNormalZ?: number;
    preImpactSpeedKmh?: number;
    preImpactVelX?: number;
    preImpactVelZ?: number;
    isWallCrash?: boolean;
    isVehicleHit?: boolean;
    forceFall?: boolean;
  }) {
    if (this.isFallen) return;
    const mode = this.locomotionMode;
    if (mode === 'on_foot') return;

    const impactSpeedKmh = options?.preImpactSpeedKmh ?? Math.abs(this.speed);
    const isWallCrash = options?.isWallCrash ?? (options?.impactNormalX !== undefined);
    const isVehicleHit = Boolean(options?.isVehicleHit);

    if (!options?.forceFall) {
      const minCrashKmh =
        mode === 'car' ? 52 : mode === 'motorcycle' ? 38 : mode === 'bicycle' ? 28 : 22;
      if (mode === 'car' && impactSpeedKmh <= minCrashKmh) return;
      if (isWallCrash && impactSpeedKmh <= minCrashKmh) return;
    }

    this.fallenFromMode = mode;
    this.fallenFromPoliceCruiser = mode === 'car' && this.isDrivingPoliceCruiser;
    this.fallenVehicleColor = this.carConfig?.color ?? '#dc2626';
    this.fallenVehicleNeon = this.carConfig?.neonColor ?? '#ef4444';
    this.fallenFromLeanTip = !isWallCrash;

    this.isFallen = true;
    this.fallTimer = mode === 'car' ? 2.55 : mode === 'motorcycle' ? 2.35 : 2.05;
    this.ragdollSlopeStuckTimer = 0;
    this.vulnerableTimer = mode === 'car' ? 5.2 : mode === 'motorcycle' ? 7.5 : 6.2;
    this.leanInstability = 0;
    this.isDrifting = false;
    this.isNitroActive = false;
    this.driftAngle = 0;
    this.driftDuration = 0;
    this.driftCombo = 1.0;

    // HP penalty proportional to crash speed, vehicle protection and player endurance
    const dmgFactor = mode === 'car' ? 0.18 : mode === 'motorcycle' ? 0.24 : mode === 'bicycle' ? 0.34 : 0.4;
    const endurNorm = this.careerTraits.endurance / 100;
    const armorScale = 1 + (this.armorLevel - 1) * 0.12 + endurNorm * 0.28;
    const hpLoss = Math.round(Math.max(10, Math.min(42, (impactSpeedKmh * dmgFactor) / armorScale)));
    this.lastFallDamage = hpLoss;
    this.playerHealth = Math.max(0, this.playerHealth - hpLoss);
    this.recentCrashTimer = 4.5;
    if (isWallCrash) {
      this.applyTraitDelta('madness', 0.85);
      this.applyTraitDelta('calm', -0.4);
    }
    this.applyTraitDelta('endurance', 0.4);

    const steerSign = Math.sign(this.steerAngle || this.inputSteer || 1) || 1;
    const rightX = Math.cos(this.heading);
    const rightZ = -Math.sin(this.heading);
    const fwdX = Math.sin(this.heading);
    const fwdZ = Math.cos(this.heading);

    const baseVx = options?.preImpactVelX ?? (this.velX || fwdX * (impactSpeedKmh / 3.6));
    const baseVz = options?.preImpactVelZ ?? (this.velZ || fwdZ * (impactSpeedKmh / 3.6));
    const hasNormal = options?.impactNormalX !== undefined && options?.impactNormalZ !== undefined;
    const nx = options?.impactNormalX ?? -fwdX;
    const nz = options?.impactNormalZ ?? -fwdZ;

    if (mode === 'car' || mode === 'motorcycle') {
      this.applyVehicleImpactDeformation(impactSpeedKmh, nx, nz);
      if (isWallCrash) {
        this.createBuildingDeformation(
          this.posX - nx * 0.8,
          this.posY + (mode === 'car' ? 0.7 : 0.9),
          this.posZ - nz * 0.8,
          nx,
          nz,
          impactSpeedKmh
        );
      }
    }

    // 1. Keep crashed vehicle right where the impact happened (and stop it instead of disappearing)
    if (mode === 'car') {
      this.droppedVehX = this.posX;
      this.droppedVehZ = this.posZ;
      this.droppedVehY = this.getDrivableSurfaceHeight(this.droppedVehX, this.droppedVehZ, this.posY);
      this.droppedVehHeading = this.heading;
      this.droppedVehVelX = hasNormal ? nx * 1.4 : 0;
      this.droppedVehVelZ = hasNormal ? nz * 1.4 : 0;
      this.droppedVehSide = 0;
    } else if (isWallCrash) {
      // Roofless vehicles stop/topple right near the impact obstacle
      this.droppedVehX = this.posX + rightX * steerSign * 0.35;
      this.droppedVehZ = this.posZ + rightZ * steerSign * 0.35;
      this.droppedVehY = this.getDrivableSurfaceHeight(this.droppedVehX, this.droppedVehZ, this.posY);
      this.droppedVehHeading = this.heading;
      this.droppedVehVelX = (hasNormal ? nx * 2.8 : baseVx * 0.15) + rightX * steerSign * 1.2;
      this.droppedVehVelZ = (hasNormal ? nz * 2.8 : baseVz * 0.15) + rightZ * steerSign * 1.2;
      this.droppedVehSide = steerSign;
    } else {
      // Excessive lean tip-over: bike/moto/skate skids smoothly alongside rider
      this.droppedVehX = this.posX + rightX * steerSign * 0.6;
      this.droppedVehZ = this.posZ + rightZ * steerSign * 0.6;
      this.droppedVehY = this.getDrivableSurfaceHeight(this.droppedVehX, this.droppedVehZ, this.posY);
      this.droppedVehHeading = this.heading;
      this.droppedVehVelX = baseVx * 0.42 + rightX * steerSign * 2.0;
      this.droppedVehVelZ = baseVz * 0.42 + rightZ * steerSign * 2.0;
      this.droppedVehSide = steerSign;
    }

    // 2. Launch rider upward & outward in full airborne Ragdoll physics ("sair voando")
    let rawVx: number;
    let rawVz: number;
    if (isVehicleHit) {
      // Launch up and forward over the impacted car's roof/hood
      rawVx = baseVx * 0.72 + rightX * steerSign * 1.6;
      rawVz = baseVz * 0.72 + rightZ * steerSign * 1.6;
    } else if (isWallCrash) {
      // Reflect inward velocity cleanly away from the wall so the ragdoll arcs out into the open instead of sticking in the wall
      const vDotN = baseVx * nx + baseVz * nz;
      const tanVx = baseVx - vDotN * nx;
      const tanVz = baseVz - vDotN * nz;
      const bounceBack = Math.max(8.5, Math.min(18, -vDotN * 0.68));
      rawVx = tanVx * 0.65 + nx * bounceBack + rightX * steerSign * 1.4;
      rawVz = tanVz * 0.65 + nz * bounceBack + rightZ * steerSign * 1.4;
    } else {
      // Lean tip-over fling
      rawVx = baseVx * 0.64 - rightX * steerSign * 3.4;
      rawVz = baseVz * 0.64 - rightZ * steerSign * 3.4;
    }

    let rawMag = Math.hypot(rawVx, rawVz);
    if (rawMag < 7.5 && isWallCrash) {
      const boostScale = 7.5 / Math.max(0.1, rawMag);
      rawVx *= boostScale;
      rawVz *= boostScale;
      rawMag = 7.5;
    }
    if (rawMag > 28) {
      const capScale = 28 / rawMag;
      rawVx *= capScale;
      rawVz *= capScale;
    }
    this.fallVelX = rawVx;
    this.fallVelZ = rawVz;
    this.tumblePhase = 0;

    // Separate rider above & slightly clear of stopped vehicle mesh and set airborne vertical launch
    const launchStep = isWallCrash && !isVehicleHit ? 0.45 : 0.65;
    const launchDirX = isWallCrash && !isVehicleHit ? nx : fwdX;
    const launchDirZ = isWallCrash && !isVehicleHit ? nz : fwdZ;
    this.posX += launchDirX * launchStep;
    this.posZ += launchDirZ * launchStep;
    this.posY += mode === 'car' ? 1.38 : mode === 'motorcycle' ? 0.92 : 0.72;
    this.isAirborne = true;
    this.airTime = 0;
    this.velY = isWallCrash
      ? Math.min(13.5, Math.max(6.8, impactSpeedKmh * 0.115))
      : Math.min(8.2, Math.max(4.6, impactSpeedKmh * 0.08));

    this.playerRagdoll = createRagdollState(
      this.fallVelX,
      this.velY,
      this.fallVelZ,
      this.heading,
      impactSpeedKmh / 3.6
    );

    // Stop live vehicle speed immediately
    this.speed = 0;
    this.velX = 0;
    this.velZ = 0;

    this.carGroup.visible = false;
    if (this.policePlayerGroup) this.policePlayerGroup.visible = false;
    this.motoGroup.visible = false;
    this.bikeGroup.visible = false;
    this.skateGroup.visible = false;
    this.footGroup.visible = true;

    const crashedPolice = mode === 'car' && this.fallenFromPoliceCruiser;
    this.droppedCarGroup.visible = mode === 'car' && !crashedPolice;
    if (this.droppedPoliceCarGroup) {
      this.droppedPoliceCarGroup.visible = crashedPolice;
    }
    this.droppedMotoGroup.visible = mode === 'motorcycle';
    this.droppedBikeGroup.visible = mode === 'bicycle';
    this.droppedSkateGroup.visible = mode === 'skateboard';

    // Immediately place dropped vehicle mesh at impact spot (no 1-frame flicker)
    if (crashedPolice && this.droppedPoliceCarGroup) {
      this.droppedPoliceCarGroup.position.set(this.droppedVehX, this.droppedVehY + 0.04, this.droppedVehZ);
      this.droppedPoliceCarGroup.rotation.set(0.06, this.droppedVehHeading, 0);
    } else if (mode === 'car' && this.droppedCarGroup) {
      this.droppedCarGroup.position.set(this.droppedVehX, this.droppedVehY + 0.04, this.droppedVehZ);
      this.droppedCarGroup.rotation.set(0.06, this.droppedVehHeading, 0);
    } else {
      const activeDropped =
        mode === 'motorcycle'
          ? this.droppedMotoGroup
          : mode === 'bicycle'
          ? this.droppedBikeGroup
          : this.droppedSkateGroup;
      if (activeDropped) {
        const tiltTarget = mode === 'skateboard' ? this.droppedVehSide * 2.95 : this.droppedVehSide * 1.38;
        activeDropped.position.set(this.droppedVehX, this.droppedVehY + 0.14, this.droppedVehZ);
        activeDropped.rotation.set(0, this.droppedVehHeading, tiltTarget);
      }
    }

    audioEngine.updateDriftSound(0);
    audioEngine.playImpactSound();
    if (mode === 'skateboard') {
      audioEngine.playSkateTrickSound();
    }
    this.emitSmokeAt(this.droppedVehX, this.droppedVehY + 0.35, this.droppedVehZ);
    this.emitSmokeAt(this.droppedVehX, this.droppedVehY + 0.45, this.droppedVehZ);
    this.dispatchTelemetry();
  }

  private emitSmokeAt(x: number, y: number, z: number) {
    const positions = this.smokeGeo.attributes.position.array as Float32Array;
    const i = this.smokeIdx * 3;
    positions[i] = x + (Math.random() * 1.1 - 0.55);
    positions[i + 1] = y + Math.random() * 0.35;
    positions[i + 2] = z + (Math.random() * 1.1 - 0.55);
    this.smokeIdx = (this.smokeIdx + 1) % this.smokeCount;
    this.smokeGeo.attributes.position.needsUpdate = true;
  }

  private triggerOnFootRagdoll(
    impVx: number,
    impVy: number,
    impVz: number,
    impactSpeedKmh: number,
    hpLoss = 10
  ) {
    if (this.isFallen || this.locomotionMode !== 'on_foot') return;
    this.isSitting = false;
    this.sittingBench = null;
    this.fallenFromMode = 'on_foot';
    this.isFallen = true;
    this.fallTimer = 2.05;
    this.ragdollSlopeStuckTimer = 0;
    const endurNorm = this.careerTraits.endurance / 100;
    const armorScale = 1 + (this.armorLevel - 1) * 0.12 + endurNorm * 0.28;
    const finalLoss = Math.round(Math.max(4, hpLoss / armorScale));
    this.lastFallDamage = finalLoss;
    this.playerHealth = Math.max(0, this.playerHealth - finalLoss);
    this.recentCrashTimer = 3.0;
    this.fallVelX = Math.max(-24, Math.min(24, impVx));
    this.fallVelZ = Math.max(-24, Math.min(24, impVz));
    this.velY = Math.max(0, Math.min(14, impVy));
    this.isAirborne = this.velY > 0.8;
    this.airTime = 0;
    this.speed = 0;
    this.velX = 0;
    this.velZ = 0;
    this.tumblePhase = 0;
    this.playerRagdoll = createRagdollState(
      this.fallVelX,
      this.velY,
      this.fallVelZ,
      this.heading,
      impactSpeedKmh / 3.6
    );
    if (this.droppedCarGroup) this.droppedCarGroup.visible = false;
    if (this.droppedMotoGroup) this.droppedMotoGroup.visible = false;
    if (this.droppedBikeGroup) this.droppedBikeGroup.visible = false;
    if (this.droppedSkateGroup) this.droppedSkateGroup.visible = false;
    this.footGroup.visible = true;
    this.dispatchTelemetry();
  }

  private updateFallTumblePhysics(delta: number) {
    this.fallTimer = Math.max(0, this.fallTimer - delta);
    audioEngine.updateDriftSound(0);
    this.nitroFlames.forEach((f) => (f.visible = false));

    const prevPosY = this.posY;
    const currGroundY = this.getDrivableSurfaceHeight(this.posX, this.posZ, this.posY);
    const preSlope = this.sampleSlopeGradient(this.posX, this.posZ, this.posY, currGroundY);

    // Airborne ballistic arc has low air drag; sloped ground triggers downhill gravity rolling; flat ground brakes to stop
    if (this.isAirborne) {
      const airDecay = Math.pow(0.76, delta);
      this.fallVelX *= airDecay;
      this.fallVelZ *= airDecay;
    } else if (preSlope.onSlope) {
      const velDotDown = this.fallVelX * preSlope.downDirX + this.fallVelZ * preSlope.downDirZ;
      const rollDecay = velDotDown < 0 ? Math.pow(0.28, delta) : Math.pow(0.54, delta);
      this.fallVelX *= rollDecay;
      this.fallVelZ *= rollDecay;
      const rollAccel = ((19.5 * preSlope.slopeMag) / (1 + preSlope.slopeMag * preSlope.slopeMag)) * 1.45;
      this.fallVelX += preSlope.downDirX * rollAccel * delta;
      this.fallVelZ += preSlope.downDirZ * rollAccel * delta;
      const speedCap = Math.hypot(this.fallVelX, this.fallVelZ);
      if (speedCap > 18.5) {
        const capScale = 18.5 / speedCap;
        this.fallVelX *= capScale;
        this.fallVelZ *= capScale;
      }
    } else {
      const flatDecay = Math.pow(0.14, delta);
      this.fallVelX *= flatDecay;
      this.fallVelZ *= flatDecay;
    }

    const nextX = this.posX + this.fallVelX * delta;
    const nextZ = this.posZ + this.fallVelZ * delta;
    const resolved = this.resolveBuildingCollisions(nextX, nextZ, 0.58, this.posY);
    this.posX = resolved.x;
    this.posZ = resolved.z;
    if (resolved.collided) {
      let nx = resolved.x - nextX;
      let nz = resolved.z - nextZ;
      const nMag = Math.hypot(nx, nz);
      if (nMag > 1e-5) {
        nx /= nMag;
        nz /= nMag;
        const vDotN = this.fallVelX * nx + this.fallVelZ * nz;
        if (vDotN < 0) {
          this.fallVelX -= 1.52 * vDotN * nx;
          this.fallVelZ -= 1.52 * vDotN * nz;
        }
      } else {
        this.fallVelX *= -0.45;
        this.fallVelZ *= -0.45;
      }
      if (this.playerRagdoll) {
        injectRagdollShock(this.playerRagdoll, Math.min(2.2, Math.hypot(this.fallVelX, this.fallVelZ) * 0.12), nx);
      }
      audioEngine.playImpactSound();
    }

    const groundY = this.getDrivableSurfaceHeight(this.posX, this.posZ, this.posY);
    const postSlope = this.sampleSlopeGradient(this.posX, this.posZ, this.posY, groundY);
    if (this.isAirborne) {
      this.velY -= 19.5 * delta;
      this.posY += this.velY * delta;
      this.airTime += delta;
      if (this.posY <= groundY) {
        const impactVelY = Math.abs(this.velY);
        this.posY = groundY;
        if (postSlope.onSlope) {
          // Deflect vertical impact energy downhill along the slope surface
          const slopeKick = Math.min(9.5, impactVelY * 0.65 * Math.min(1.15, postSlope.slopeMag * 2.2));
          this.fallVelX += postSlope.downDirX * slopeKick;
          this.fallVelZ += postSlope.downDirZ * slopeKick;
        }
        if (impactVelY > 2.6) {
          // Crash-test dummy elastic rebound off asphalt/terrain
          this.velY = Math.min(6.2, impactVelY * 0.42);
          this.fallVelX *= 0.82;
          this.fallVelZ *= 0.82;
          this.isAirborne = true;
          if (this.playerRagdoll) {
            injectRagdollShock(this.playerRagdoll, Math.min(2.4, impactVelY * 0.18));
          }
          if (impactVelY > 4.2) {
            audioEngine.playImpactSound();
            this.emitSmokeAt(this.posX, this.posY + 0.15, this.posZ);
          }
        } else {
          this.velY = 0;
          this.isAirborne = false;
          this.airTime = 0;
        }
      }
    } else {
      if (groundY < prevPosY - 0.55 && Math.hypot(this.fallVelX, this.fallVelZ) > 3.0) {
        // Rolled fast off a sharp cliff/ramp drop -> launch back into airborne ragdoll
        this.isAirborne = true;
        this.velY = -1.4;
        this.airTime = 0;
      } else {
        this.posY = groundY;
      }
    }

    const slideSpeedMs = Math.hypot(this.fallVelX, this.fallVelZ);

    // Keep rolling on descents (and reverse down unfinished ascents) until reaching flat ground
    if (!this.isAirborne && postSlope.onSlope) {
      if (slideSpeedMs < 0.45 && resolved.collided) {
        this.ragdollSlopeStuckTimer += delta;
      } else if (slideSpeedMs < 0.25) {
        this.ragdollSlopeStuckTimer += delta;
      } else {
        this.ragdollSlopeStuckTimer = 0;
      }
      if (this.ragdollSlopeStuckTimer < 1.6 && this.fallTimer < 0.45) {
        this.fallTimer = 0.45;
      }
    } else {
      this.ragdollSlopeStuckTimer = 0;
      if (!this.isAirborne && slideSpeedMs > 1.15 && this.fallTimer < 0.35) {
        this.fallTimer = 0.35;
      }
    }

    // Never stand up mid-air; finish landing & brief roll first
    if (this.isAirborne && this.fallTimer < 0.3) {
      this.fallTimer = 0.3;
    }

    this.speed = slideSpeedMs * 3.6;
    if (!this.isAirborne && slideSpeedMs > 2.4) {
      this.emitSmokeAt(this.posX, this.posY + 0.15, this.posZ);
    }

    // Step multi-joint anatomical crash-test ragdoll physics
    if (!this.playerRagdoll) {
      this.playerRagdoll = createRagdollState(
        this.fallVelX,
        this.velY,
        this.fallVelZ,
        this.heading,
        slideSpeedMs
      );
    }
    stepCharacterRagdoll(
      this.playerRagdoll,
      this.fallVelX,
      this.velY,
      this.fallVelZ,
      this.isAirborne,
      delta,
      postSlope.onSlope
    );
    this.playerRoot.rotation.order = 'YXZ';
    this.playerRoot.position.set(this.posX, this.posY, this.posZ);
    this.playerRoot.rotation.set(0, 0, 0);
    if (this.playerRig) {
      applyRagdollToRig(this.playerRig, this.playerRagdoll, true);
    }

    // Update the stopped / crashed vehicle independently at the impact site
    const crashedMode = this.fallenFromMode;
    if (crashedMode === 'car') {
      const carDecay = Math.pow(0.012, delta);
      this.droppedVehVelX *= carDecay;
      this.droppedVehVelZ *= carDecay;
      const dNextX = this.droppedVehX + this.droppedVehVelX * delta;
      const dNextZ = this.droppedVehZ + this.droppedVehVelZ * delta;
      const dResolved = this.resolveEntityWorldCollisions(dNextX, dNextZ, this.droppedVehHeading, 'car', this.droppedVehY, false);
      this.droppedVehX = dResolved.x;
      this.droppedVehZ = dResolved.z;
      if (dResolved.collided) {
        this.droppedVehVelX = 0;
        this.droppedVehVelZ = 0;
      }
      this.droppedVehY = this.getDrivableSurfaceHeight(this.droppedVehX, this.droppedVehZ, this.droppedVehY);
      const activeDroppedCar =
        this.fallenFromPoliceCruiser && this.droppedPoliceCarGroup
          ? this.droppedPoliceCarGroup
          : this.droppedCarGroup;
      if (activeDroppedCar) {
        activeDroppedCar.position.set(this.droppedVehX, this.droppedVehY + 0.04, this.droppedVehZ);
        activeDroppedCar.rotation.y = this.droppedVehHeading;
        activeDroppedCar.rotation.z = 0;
        const noseImpactTilt = Math.max(0, 0.08 * (this.fallTimer / 2.55));
        activeDroppedCar.rotation.x = noseImpactTilt * Math.sin(this.animClockSec * 8);
      }
      if (this.fallTimer > 0.7 && Math.random() < delta * 9) {
        const fwdX = Math.sin(this.droppedVehHeading);
        const fwdZ = Math.cos(this.droppedVehHeading);
        this.emitSmokeAt(this.droppedVehX + fwdX * 1.5, this.droppedVehY + 0.7, this.droppedVehZ + fwdZ * 1.5);
      }
    } else if (crashedMode !== 'on_foot') {
      const vehDecay = this.fallenFromLeanTip ? Math.pow(0.24, delta) : Math.pow(0.08, delta);
      this.droppedVehVelX *= vehDecay;
      this.droppedVehVelZ *= vehDecay;
      const dNextX = this.droppedVehX + this.droppedVehVelX * delta;
      const dNextZ = this.droppedVehZ + this.droppedVehVelZ * delta;
      const dResolved = this.resolveBuildingCollisions(dNextX, dNextZ, 0.75, this.droppedVehY);
      this.droppedVehX = dResolved.x;
      this.droppedVehZ = dResolved.z;
      if (dResolved.collided) {
        this.droppedVehVelX *= -0.25;
        this.droppedVehVelZ *= -0.25;
      }
      this.droppedVehY = this.getDrivableSurfaceHeight(this.droppedVehX, this.droppedVehZ, this.droppedVehY);
      const vehSlideMs = Math.hypot(this.droppedVehVelX, this.droppedVehVelZ);
      this.droppedVehHeading += this.droppedVehSide * Math.min(3.8, vehSlideMs * 0.25) * delta;

      const activeDropped =
        crashedMode === 'motorcycle'
          ? this.droppedMotoGroup
          : crashedMode === 'bicycle'
          ? this.droppedBikeGroup
          : this.droppedSkateGroup;
      if (activeDropped) {
        const tiltTarget = crashedMode === 'skateboard' ? this.droppedVehSide * 2.95 : this.droppedVehSide * 1.38;
        activeDropped.position.set(this.droppedVehX, this.droppedVehY + 0.14, this.droppedVehZ);
        activeDropped.rotation.y = this.droppedVehHeading;
        activeDropped.rotation.z = tiltTarget;
      }
    }

    // Recover ON FOOT where the player landed, leaving crashed vehicle stopped at crash spot (if any)
    // Stay collapsed/ragdolled when dead (isBusted)
    if (!this.isBusted && this.fallTimer <= 0 && !this.isAirborne) {
      const vehX = this.droppedVehX;
      const vehY = this.droppedVehY;
      const vehZ = this.droppedVehZ;
      const vehHeading = this.droppedVehHeading;
      const vehColor = this.fallenVehicleColor;
      const vehNeon = this.fallenVehicleNeon;
      const wasPolice = crashedMode === 'car' && this.fallenFromPoliceCruiser;

      this.clearFallVisuals(false);
      this.fallenFromPoliceCruiser = false;
      this.speed = 0;
      this.velX = 0;
      this.velZ = 0;
      if (crashedMode !== 'on_foot') {
        this.spawnParkedVehicle(
          crashedMode,
          vehX,
          vehY,
          vehZ,
          vehHeading,
          vehColor,
          vehNeon,
          wasPolice ? 'police_crash_parked' : 'crash_parked',
          wasPolice
            ? {
                isPoliceCruiser: true,
                disguiseRemainingSec: this.policeDisguiseRemainingSec,
                disguiseMaxSec: this.policeDisguiseMaxSec,
                disguiseBlown: this.policeDisguiseBlown,
                suspicion: this.policeSuspicion
              }
            : undefined
        );
      }
      this.isDrivingPoliceCruiser = false;
      this.policeDisguiseActive = false;
      this.setLocomotionMode('on_foot');
      this.dispatchTelemetry();
    }
  }

  private updatePhysics(delta: number) {
    if (this.activeBorderPrompt || this.insideLocationId || (this.isBusted && this.gameOverReason !== 'hp_zero')) {
      this.speed = 0;
      this.velX = 0;
      this.velZ = 0;
      return;
    }

    if (this.isBusted && this.gameOverReason === 'hp_zero') {
      this.inputThrottle = 0;
      this.inputBrake = 0;
      this.inputSteer = 0;
      this.inputHandbrake = false;
      this.inputNitro = false;
      this.isNitroActive = false;
    }

    if (this.isFallen) {
      this.updateFallTumblePhysics(delta);
      return;
    }

    if (this.isSitting) {
      if (this.inputThrottle !== 0 || this.inputBrake !== 0 || this.inputSteer !== 0 || this.inputHandbrake) {
        this.standUpFromBench();
      } else if (this.sittingBench) {
        this.posX = this.sittingBench.x;
        this.posY = this.sittingBench.seatY;
        this.posZ = this.sittingBench.z;
        this.heading = this.sittingBench.facingHeading;
        this.speed = 0;
        this.velX = 0;
        this.velZ = 0;
        if (this.playerRig) {
          applyArticulatedSitPose(this.playerRig, delta);
        }
        this.playerRoot.rotation.order = 'YXZ';
        this.playerRoot.position.set(this.posX, this.posY, this.posZ);
        this.playerRoot.rotation.y = this.heading;
        this.playerRoot.rotation.x = 0;
        return;
      }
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

    const outOfFuel = isCarOrMoto && this.fuelLevel <= 0;

    if (this.inputNitro && !outOfFuel && this.nitroAmount > 5 && this.inputThrottle > 0) {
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
      const adrenNorm = this.careerTraits.adrenaline / 100;
      this.isNitroActive = false;
      this.nitroAmount = Math.min(100, this.nitroAmount + delta * (10 * (1 + adrenNorm * 0.38)));
      this.nitroFlames.forEach((f) => (f.visible = false));
    }

    const brakeIntensity = this.inputBrake > 0 || this.inputHandbrake ? 3.0 : 0.85;
    this.brakeLights.forEach((mat) => (mat.emissiveIntensity = brakeIntensity));

    const endurNorm = this.careerTraits.endurance / 100;
    const endurSpeedMult =
      this.locomotionMode === 'on_foot' ||
      this.locomotionMode === 'bicycle' ||
      this.locomotionMode === 'skateboard'
        ? 1 + endurNorm * 0.14
        : 1;
    const sprintMult =
      this.locomotionMode === 'on_foot'
        ? 1.5
        : this.locomotionMode === 'bicycle' || this.locomotionMode === 'skateboard'
        ? 1.22
        : 1.25;
    const dazeSpeedMult = this.vulnerableTimer > 0 ? 0.78 : 1.0;
    const rawTopLimit = (this.isNitroActive ? this.maxSpeed * sprintMult : this.maxSpeed) * dazeSpeedMult * endurSpeedMult;
    const topLimit = outOfFuel ? Math.min(rawTopLimit, 42) : rawTopLimit;
    const minReverse =
      this.locomotionMode === 'on_foot'
        ? -14
        : this.locomotionMode === 'bicycle' || this.locomotionMode === 'skateboard'
        ? -18
        : -55;

    let lastHAhead = this.posY;
    let lastHBehind = this.posY;
    let lastFourWheelRoll = 0;

    const activeHandlingMult =
      this.locomotionMode === this.equippedVehicleMode ? this.equippedHandlingFactor : 1.0;

    if (this.locomotionMode === 'on_foot' && (this.inputHandbrake || this.jumpRequested) && !this.isAirborne) {
      this.isAirborne = true;
      this.velY = 8.4;
      this.airTime = 0;
    } else if (
      (this.locomotionMode === 'skateboard' || this.locomotionMode === 'bicycle') &&
      this.jumpRequested &&
      !this.isAirborne &&
      (Math.abs(this.speed) < 36 || Math.abs(this.inputSteer) < 0.25)
    ) {
      this.isAirborne = true;
      this.velY = this.locomotionMode === 'skateboard' ? 7.4 : 6.4;
      this.airTime = 0;
      if (this.locomotionMode === 'skateboard') {
        audioEngine.playSkateTrickSound();
      }
    }
    this.jumpRequested = false;

    for (let step = 0; step < substeps; step++) {
      const prevGroundY = this.getDrivableSurfaceHeight(this.posX, this.posZ, this.posY);
      const fwdX = Math.sin(this.heading);
      const fwdZ = Math.cos(this.heading);
      const rightX = Math.cos(this.heading);
      const rightZ = -Math.sin(this.heading);

      const hAhead = this.getDrivableSurfaceHeight(this.posX + fwdX * 2.2, this.posZ + fwdZ * 2.2, this.posY);
      const hBehind = this.getDrivableSurfaceHeight(this.posX - fwdX * 2.2, this.posZ - fwdZ * 2.2, this.posY);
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
          const techBonus = 1 + (this.careerTraits.technique / 100) * 0.25;
          this.driftScore += Math.round((Math.abs(this.speed) / 10) * Math.abs(this.driftAngle) * 125 * techBonus * subDelta);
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
          (this.locomotionMode === 'on_foot'
            ? 2.6
            : this.locomotionMode === 'skateboard'
            ? 1.9
            : this.locomotionMode === 'bicycle'
            ? 1.75
            : this.locomotionMode === 'motorcycle'
            ? 1.55
            : 1.0) * (this.locomotionMode === 'on_foot' ? 1.0 : Math.min(1.22, Math.max(0.9, activeHandlingMult)));

        const turnRate = this.steerAngle * speedFactor * (this.isDrifting ? 1.85 : 1.35) * agilityMult;
        this.heading += turnRate * subDelta * 3.6;
        if (q === 'medium' && this.locomotionMode !== 'on_foot') {
          this.bodyRoll += (-this.steerAngle * Math.min(1, Math.abs(this.speed) / 90) * 0.08 - this.bodyRoll) * Math.min(1, subDelta * 8);
        }

        this.velX = (this.speed / 3.6) * Math.sin(this.heading);
        this.velZ = (this.speed / 3.6) * Math.cos(this.heading);
      } else {
        // HIGH (2x) & ULTRA (4x): Real 2D Velocity + Tire Lateral Grip + Aero Drag/Downforce + Slope Gravity + Load Transfer
        let vFwd = this.velX * fwdX + this.velZ * fwdZ;
        let vLat = this.velX * rightX + this.velZ * rightZ;
        const vFwdKmh = vFwd * 3.6;

        const topLimitMs = topLimit / 3.6;
        const minReverseMs = minReverse / 3.6;
        const accelMs = (this.accelPower / 3.6) * (q === 'ultra' ? 1.12 : 1.08);
        const brakeMs = (this.brakePower / 3.6) * 1.1;

        // Longitudinal force: throttle/brake + aero drag + terrain slope gravity
        let longAccel = 0;
        if (this.inputThrottle > 0) {
          const boost = this.isNitroActive ? 1.68 : 1.0;
          // Torque falloff as vehicle nears aerodynamic top speed
          const speedRatio = Math.max(0, Math.min(1, vFwd / Math.max(10, topLimitMs)));
          const torqueCurve = q === 'ultra' ? 1.18 - 0.52 * speedRatio * speedRatio : 1.12 - 0.36 * speedRatio * speedRatio;
          longAccel += accelMs * boost * torqueCurve * (surface === 'sand' ? 0.86 : 1.0);
        } else if (this.inputBrake > 0) {
          longAccel -= brakeMs * (vFwd > 0.5 ? surfaceGrip : 0.78);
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
        const aeroDragCoeff = q === 'ultra' ? (this.isNitroActive ? 0.0048 : 0.0072) : 0.0052;
        longAccel -= vFwd * Math.abs(vFwd) * aeroDragCoeff * surfaceDrag;

        // Gravity along hill slope (climbing steep mountains slows you down; downhill speeds you up!)
        if (!this.isAirborne) {
          const slopeGravityScale = q === 'ultra' ? 18.5 : 14.0;
          longAccel -= slopeSin * slopeGravityScale;
        }

        // Handbrake longitudinal scrub
        if (this.inputHandbrake && Math.abs(vFwd) > 2) {
          longAccel -= Math.sign(vFwd) * (q === 'ultra' ? 12.5 : 9.8) * surfaceGrip;
        }

        vFwd = Math.max(minReverseMs, Math.min(topLimitMs * 1.06, vFwd + longAccel * subDelta));

        // Weight-transfer chassis pitch targets (squat on accel, dive on brake) on High & Ultra
        const targetWeightPitch = Math.max(-0.085, Math.min(0.085, -longAccel * (q === 'ultra' ? 0.0018 : 0.0014)));
        this.bodyPitch += (targetWeightPitch - this.bodyPitch) * Math.min(1, subDelta * 9);

        // Steering & Yaw dynamics with speed-progressive stabilization
        const speedFactor = Math.min(1.0, Math.abs(vFwdKmh) / 28);
        const reverseSign = vFwd >= -0.4 ? 1 : -1;
        const highSpeedDamp = 1.0 - Math.min(q === 'ultra' ? 0.34 : 0.26, (Math.abs(vFwdKmh) / 260) * 0.34);
        const targetSteer = this.inputSteer * 0.52 * highSpeedDamp * reverseSign;
        this.steerAngle += (targetSteer - this.steerAngle) * Math.min(1, subDelta * 13);

        const agilityMult =
          (this.locomotionMode === 'skateboard'
            ? 1.9
            : this.locomotionMode === 'bicycle'
            ? 1.75
            : this.locomotionMode === 'motorcycle'
            ? 1.55
            : 1.0) * Math.min(1.24, Math.max(0.88, activeHandlingMult));
        const handbrakeSlipFactor = this.inputHandbrake && Math.abs(vFwdKmh) > 26 ? 1.32 : 1.0;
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
          const downforceBonus = q === 'ultra' ? Math.min(0.4, (vFwd * vFwd) / 3400) : Math.min(0.24, (vFwd * vFwd) / 4200);
          const handbrakeGripPenalty = this.inputHandbrake ? 0.24 : 1.0;
          const lateralStiffness =
            (q === 'ultra' ? 8.6 : 10.2) * surfaceGrip * (1 + downforceBonus) * handbrakeGripPenalty * activeHandlingMult;
          // Progressive saturation (Pacejka-like dropoff when sliding fast)
          const maxLatGripAccel =
            (q === 'ultra' ? 33 : 37) * surfaceGrip * (1 + downforceBonus) * handbrakeGripPenalty * Math.min(1.28, activeHandlingMult);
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
          const techBonus = 1 + (this.careerTraits.technique / 100) * 0.25;
          this.driftScore += Math.round((speedKmh / 10) * Math.abs(this.driftAngle) * 135 * techBonus * subDelta);
          if (this.driftDuration > 2.0) {
            this.driftCombo = Math.min(5.0, 1.0 + (this.driftDuration - 2.0) * 0.65);
          }
        } else {
          this.isDrifting = false;
          this.driftAngle += (0 - this.driftAngle) * Math.min(1, subDelta * 8);
          this.driftDuration = 0;
          this.driftCombo = 1.0;
        }

        // Body roll from genuine lateral G-force on High & Ultra
        const latG = (vFwd * yawRate * 3.6) / 9.81;
        const targetRoll = Math.max(-0.14, Math.min(0.14, -latG * (q === 'ultra' ? 0.032 : 0.025)));
        this.bodyRoll += (targetRoll - this.bodyRoll) * Math.min(1, subDelta * 10);
      }

      // San Bernard dense forest barrier for cars (destroy car HP, only on foot, bike, skate, moto or train allowed)
      if (!this.isBusted && this.locomotionMode === 'car' && Math.hypot(this.posX - (-420), this.posZ - 250) < 55) {
        this.playerHealth = 0;
        this.speed = -18;
        this.velX *= -0.6;
        this.velZ *= -0.6;
      }

      // Advance position for this substep with oriented multi-circle collision
      const preHitSpeedKmh = Math.abs(this.speed);
      const preHitVelX = this.velX;
      const preHitVelZ = this.velZ;
      const nextX = this.posX + preHitVelX * subDelta;
      const nextZ = this.posZ + preHitVelZ * subDelta;
      const resolved = this.resolveEntityWorldCollisions(nextX, nextZ, this.heading, this.locomotionMode, this.posY, true);
      this.posX = resolved.x;
      this.posZ = resolved.z;

      if (resolved.collided && preHitSpeedKmh > 12) {
        let pushX = resolved.x - nextX;
        let pushZ = resolved.z - nextZ;
        const pushMag = Math.hypot(pushX, pushZ);
        if (pushMag > 1e-5) {
          pushX /= pushMag;
          pushZ /= pushMag;
        } else {
          pushX = -fwdX;
          pushZ = -fwdZ;
        }
        const preVelMag = Math.max(0.01, Math.hypot(preHitVelX, preHitVelZ));
        const intoWallDot = -(preHitVelX * pushX + preHitVelZ * pushZ) / preVelMag;

        const crashThreshold =
          this.locomotionMode === 'car'
            ? 56
            : this.locomotionMode === 'motorcycle'
            ? 40
            : this.locomotionMode === 'bicycle'
            ? 30
            : this.locomotionMode === 'skateboard'
            ? 24
            : 999;
        const minIntoWallDot = this.locomotionMode === 'car' ? 0.3 : 0.24;

        if (this.locomotionMode !== 'on_foot' && preHitSpeedKmh > crashThreshold && intoWallDot > minIntoWallDot) {
          this.triggerVehicleFall({
            impactNormalX: pushX,
            impactNormalZ: pushZ,
            preImpactSpeedKmh: preHitSpeedKmh,
            preImpactVelX: preHitVelX,
            preImpactVelZ: preHitVelZ,
            isWallCrash: true,
            isVehicleHit: false
          });
          return;
        }

        // Project velocity onto wall tangent for realistic glancing barrier scrape & deflection
        const velInto = this.velX * pushX + this.velZ * pushZ;
        if (velInto < 0) {
          const bounceRestitution = this.locomotionMode === 'on_foot' ? 1.0 : 1.14;
          this.velX -= velInto * pushX * bounceRestitution;
          this.velZ -= velInto * pushZ * bounceRestitution;
          this.speed = (this.velX * fwdX + this.velZ * fwdZ) * 3.6;
        }

        if (preHitSpeedKmh > 25) {
          this.scalePlayerSpeed(q === 'ultra' ? 0.84 : 0.88);
          if (step === 0) {
            audioEngine.playImpactSound();
            if (this.locomotionMode === 'car' || this.locomotionMode === 'motorcycle') {
              this.applyVehicleImpactDeformation(preHitSpeedKmh, pushX, pushZ);
              this.createBuildingDeformation(
                this.posX - pushX * 0.8,
                this.posY + (this.locomotionMode === 'car' ? 0.7 : 0.9),
                this.posZ - pushZ * 0.8,
                pushX,
                pushZ,
                preHitSpeedKmh
              );
            }
          }
          if (preHitSpeedKmh > 48 && this.crashDamageCooldown <= 0) {
            const armorScale = 1 + (this.armorLevel - 1) * 0.12 + (this.careerTraits.endurance / 100) * 0.28;
            const dmg = Math.round(Math.min(18, (preHitSpeedKmh - 42) * 0.11) / armorScale);
            this.playerHealth = Math.max(0, this.playerHealth - dmg);
            this.crashDamageCooldown = 0.65;
            this.recentCrashTimer = 3.0;
            if (this.locomotionMode === 'car' && this.isDrivingPoliceCruiser) {
              this.addPoliceSuspicion(24, 'Colisão violenta com viatura');
            }
          }
        }
      }

      const nextGroundY = this.getDrivableSurfaceHeight(this.posX, this.posZ, this.posY);
      const slopeRiseVel = (nextGroundY - prevGroundY) / Math.max(0.001, subDelta);
      const aheadDrop = hAhead - nextGroundY;

      // 4-Corner Wheel Ground Sampling on High & Ultra (genuine suspension & chassis tilt over bumps/ramps/mountains)
      if ((q === 'high' || q === 'ultra') && !this.isAirborne && this.locomotionMode !== 'on_foot') {
        const wHalf = this.locomotionMode === 'car' ? 1.12 : 0.45;
        const lHalf = this.locomotionMode === 'car' ? 1.35 : 0.8;
        const hFL = this.getDrivableSurfaceHeight(this.posX + fwdX * lHalf - rightX * wHalf, this.posZ + fwdZ * lHalf - rightZ * wHalf, this.posY);
        const hFR = this.getDrivableSurfaceHeight(this.posX + fwdX * lHalf + rightX * wHalf, this.posZ + fwdZ * lHalf + rightZ * wHalf, this.posY);
        const hRL = this.getDrivableSurfaceHeight(this.posX - fwdX * lHalf - rightX * wHalf, this.posZ - fwdZ * lHalf - rightZ * wHalf, this.posY);
        const hRR = this.getDrivableSurfaceHeight(this.posX - fwdX * lHalf + rightX * wHalf, this.posZ - fwdZ * lHalf + rightZ * wHalf, this.posY);
        lastFourWheelRoll = Math.atan2((hFL + hRL) * 0.5 - (hFR + hRR) * 0.5, wHalf * 2);

        // Spring-damper suspension response to road elevation changes
        const springK = 148;
        const damperC = 14.5;
        const bumpImpulse = -Math.max(-0.4, Math.min(0.4, (nextGroundY - prevGroundY) * 2.4));
        const suspAccel = -springK * this.suspOffset - damperC * this.suspVel;
        this.suspVel += suspAccel * subDelta + bumpImpulse;
        this.suspOffset = Math.max(-0.22, Math.min(0.22, this.suspOffset + this.suspVel * subDelta));
      } else {
        this.suspOffset *= Math.pow(0.85, subDelta * 60);
      }

      if (!this.isAirborne) {
        const recentRamp = this.activeRampLocId && performance.now() - this.lastRampContactMs < 450;
        const steppedOffElevatedLedge = nextGroundY < this.posY - 1.35;
        const launchingOffCliff =
          steppedOffElevatedLedge ||
          (nextGroundY < this.posY - 0.35 && Math.abs(this.speed) > 36) ||
          (slopeRiseVel < -5.2 && Math.abs(this.speed) > 45) ||
          (aheadDrop < -1.15 && Math.abs(this.speed) > 75 && slopeRiseVel > -0.5);

        if (launchingOffCliff) {
          this.isAirborne = true;
          this.airTime = 0;
          if (steppedOffElevatedLedge && Math.abs(this.speed) <= 36) {
            this.velY = 0;
          } else {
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
          }
        } else {
          this.posY = nextGroundY;
          this.velY = 0;
          this.airTime = 0;
        }
      } else {
        // Airborne wingless-plane glide & gravity physics
        const speedKmh = Math.abs(this.speed);
        const aeroLift =
          this.locomotionMode === 'on_foot' ? 0 : Math.min(7.2, (speedKmh / 250) * 7.2);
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
          const minImpactAirTime = this.locomotionMode === 'on_foot' ? 1.1 : 0.45;
          if (this.airTime > minImpactAirTime) {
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
          if (this.locomotionMode === 'on_foot' && impactVelY > 13.5 && !this.isFallen) {
            this.triggerOnFootRagdoll(
              this.velX * 0.72,
              Math.min(5.8, impactVelY * 0.34),
              this.velZ * 0.72,
              impactVelY * 3.6,
              Math.round(Math.min(34, impactVelY * 1.45))
            );
            return;
          }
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
          const calmStability = Math.max(
            0.68,
            1 - (this.careerTraits.calm / 100) * 0.24 - (this.careerTraits.technique / 100) * 0.12
          );
          this.leanInstability = Math.min(1.0, this.leanInstability + leanStress * surfMult * qualMult * calmStability * subDelta);
        } else {
          this.leanInstability = Math.max(0, this.leanInstability - subDelta * 0.95);
        }

        if (this.leanInstability >= 1.0) {
          this.triggerVehicleFall({ isWallCrash: false });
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
        audioEngine.updateDriftSound(Math.abs(this.driftAngle), {
          speedKmh: Math.abs(this.speed),
          surface: this.getPhysicsSurface(this.posX, this.posZ),
          isAirborne: this.isAirborne,
          steering: this.steerAngle,
          isHandbrake: this.inputHandbrake
        });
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
    if (this.policeWheels.fl && this.policeWheels.fr) {
      this.policeWheels.fl.rotation.y = this.steerAngle;
      this.policeWheels.fr.rotation.y = this.steerAngle;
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
    this.wheelRot += wheelRotDelta;
    const hasSuspVisual = q === 'high' || q === 'ultra';
    if (this.locomotionMode === 'car') {
      if (this.isDrivingPoliceCruiser && this.policePlayerGroup) {
        if (this.policeWheels.rl) this.policeWheels.rl.rotation.x += wheelRotDelta;
        if (this.policeWheels.rr) this.policeWheels.rr.rotation.x += wheelRotDelta;
        if (this.policeWheels.fl) this.policeWheels.fl.rotation.x += wheelRotDelta;
        if (this.policeWheels.fr) this.policeWheels.fr.rotation.x += wheelRotDelta;
        this.policePlayerGroup.position.y = hasSuspVisual ? this.suspOffset : 0;
        this.policePlayerGroup.rotation.z =
          -this.steerAngle * (this.isAirborne ? 0.32 : 0.12) +
          (hasSuspVisual ? this.bodyRoll + lastFourWheelRoll * 0.65 : q === 'medium' ? this.bodyRoll : 0);
        this.policePlayerGroup.rotation.x = hasSuspVisual ? this.bodyPitch : 0;
        if (this.policePlayerBeaconRed && this.policePlayerBeaconBlue) {
          const flashActive = this.policeDisguiseBlown || this.isNitroActive || (this.isPolicePursuing && !this.policeDisguiseActive);
          if (flashActive) {
            this.policePlayerStrobeTimer += delta * 12;
            const isRed = Math.floor(this.policePlayerStrobeTimer) % 2 === 0;
            (this.policePlayerBeaconRed.material as THREE.MeshBasicMaterial).color.setHex(isRed ? 0xff2244 : 0x450a0a);
            (this.policePlayerBeaconBlue.material as THREE.MeshBasicMaterial).color.setHex(!isRed ? 0x38bdf8 : 0x082f49);
          } else {
            (this.policePlayerBeaconRed.material as THREE.MeshBasicMaterial).color.setHex(0x450a0a);
            (this.policePlayerBeaconBlue.material as THREE.MeshBasicMaterial).color.setHex(0x0c4a6e);
          }
        }
      } else {
        if (this.rearLeftWheel) this.rearLeftWheel.rotation.x += wheelRotDelta;
        if (this.rearRightWheel) this.rearRightWheel.rotation.x += wheelRotDelta;
        if (this.frontLeftWheel) this.frontLeftWheel.rotation.x += wheelRotDelta;
        if (this.frontRightWheel) this.frontRightWheel.rotation.x += wheelRotDelta;
        this.carGroup.position.y = 0.04 + (hasSuspVisual ? this.suspOffset : 0);
        this.carGroup.rotation.z =
          -this.steerAngle * (this.isAirborne ? 0.32 : 0.12) +
          (hasSuspVisual ? this.bodyRoll + lastFourWheelRoll * 0.65 : q === 'medium' ? this.bodyRoll : 0);
        this.carGroup.rotation.x = hasSuspVisual ? this.bodyPitch : 0;
      }
    } else if (this.locomotionMode === 'motorcycle') {
      const wobble = this.leanInstability > 0.55 ? Math.sin(performance.now() * 0.036) * (this.leanInstability - 0.55) * 0.32 : 0;
      const extraLean = -Math.sign(this.steerAngle || 1) * this.leanInstability * 0.44;
      this.motoWheels.forEach((w) => (w.rotation.x += wheelRotDelta));
      this.motoGroup.position.y = hasSuspVisual ? this.suspOffset * 0.7 : 0;
      this.motoGroup.rotation.z = -this.steerAngle * 0.85 - this.driftAngle * 0.35 + extraLean + wobble;
      this.motoGroup.rotation.x = (this.isNitroActive ? -0.14 : 0) + (hasSuspVisual ? this.bodyPitch : 0);
    } else if (this.locomotionMode === 'bicycle') {
      const wobble = this.leanInstability > 0.55 ? Math.sin(performance.now() * 0.036) * (this.leanInstability - 0.55) * 0.3 : 0;
      const extraLean = -Math.sign(this.steerAngle || 1) * this.leanInstability * 0.42;
      this.bikeWheels.forEach((w) => (w.rotation.x += wheelRotDelta));
      this.bikeGroup.position.y = hasSuspVisual ? this.suspOffset * 0.45 : 0;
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
      if (this.playerRig) {
        if (this.isAirborne) {
          applyArticulatedAirbornePose(this.playerRig, this.velY, delta);
        } else if (speedAbs > 1.5) {
          this.walkPhase += delta * (4.8 + speedAbs * 0.34);
          applyArticulatedWalkGait(
            this.playerRig,
            this.walkPhase,
            Math.min(1.22, 0.32 + speedAbs / 24),
            this.isNitroActive,
            this.steerAngle * 0.65,
            delta
          );
          this.updateCharacterFootIK(
            this.playerRig,
            this.playerFootIkState,
            this.posX,
            this.posY,
            this.posZ,
            this.heading + this.driftAngle,
            'drivable',
            true,
            delta
          );
        } else {
          revertFootIKOffsets(this.playerRig, this.playerFootIkState);
          applyArticulatedIdlePose(this.playerRig, this.animClockSec, delta);
          this.updateCharacterFootIK(
            this.playerRig,
            this.playerFootIkState,
            this.posX,
            this.posY,
            this.posZ,
            this.heading + this.driftAngle,
            'drivable',
            false,
            delta
          );
        }
      }
    }

    const targetPitch = this.isAirborne
      ? this.locomotionMode === 'on_foot'
        ? Math.max(-0.14, Math.min(0.14, -this.velY * 0.015))
        : Math.max(-0.42, Math.min(0.45, -this.velY * 0.025))
      : this.locomotionMode === 'on_foot'
      ? 0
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

    const shouldRender = mat.opacity > 0.01 && this.rainCount > 0;
    if (this.rainParticles.visible !== shouldRender) {
      this.rainParticles.visible = shouldRender;
    }
    if (!shouldRender) return;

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

  private updateWorldTimeAndWeather(delta: number) {
    let resolvedTime = this.worldTime;
    let resolvedWeather = this.worldWeather;

    if (resolvedTime === 'dynamic') {
      const cycle = Math.floor(this.animClockSec / 60) % 4;
      resolvedTime = cycle === 0 ? 'day' : cycle === 1 ? 'afternoon' : cycle === 2 ? 'night' : 'dawn';
    }
    if (resolvedWeather === 'dynamic') {
      const wCycle = Math.floor(this.animClockSec / 45) % 3;
      resolvedWeather = wCycle === 0 ? 'sunny' : wCycle === 1 ? 'rain' : 'fog';
    }

    const skyColor = new THREE.Color();
    let targetKeyIntensity = 2.0;
    let targetFogDensity =
      this.graphicsQuality === 'ultra'
        ? 0.00068
        : this.graphicsQuality === 'high'
        ? 0.00085
        : this.graphicsQuality === 'medium'
        ? 0.00155
        : 0.0024;

    if (resolvedTime === 'day') {
      skyColor.setHex(this.mapId === 'the_laymed' ? 0x87837a : this.mapId === 'the_chamed' ? 0x566168 : 0x383f49);
      targetKeyIntensity = 2.1;
    } else if (resolvedTime === 'afternoon') {
      skyColor.setHex(0xd97706);
      targetKeyIntensity = 2.4;
    } else if (resolvedTime === 'night') {
      skyColor.setHex(0x090d16);
      targetKeyIntensity = 0.35;
    } else if (resolvedTime === 'dawn') {
      skyColor.setHex(0x312e81);
      targetKeyIntensity = 0.75;
    }

    if (resolvedWeather === 'rain') {
      this.currentEnvironment = 'rain';
    } else if (resolvedWeather === 'fog') {
      targetFogDensity *= 3.8;
      skyColor.lerp(new THREE.Color(0x94a3b8), 0.45);
    }

    if (this.scene.background instanceof THREE.Color) {
      this.scene.background.lerp(skyColor, Math.min(1, delta * 2));
    }
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.copy(skyColor);
      this.scene.fog.density = THREE.MathUtils.damp(this.scene.fog.density, targetFogDensity, 3.0, delta);
    }
    if (this.keyLight) {
      this.keyLight.intensity = THREE.MathUtils.damp(this.keyLight.intensity, targetKeyIntensity, 3.0, delta);
    }
  }

  private normalizeAngle(a: number): number {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
  }

  private addPoliceSuspicion(amount: number, reason: string) {
    if (
      this.locomotionMode !== 'car' ||
      !this.isDrivingPoliceCruiser ||
      !this.policeDisguiseActive ||
      this.policeDisguiseBlown ||
      this.isBusted
    ) {
      return;
    }
    this.policeSuspicion = Math.min(100, Math.max(0, this.policeSuspicion + amount));
    this.policeSuspicionReason = reason;
    this.policeSuspicionClearTimer = 2.6;
    if (this.policeSuspicion >= 100) {
      this.blowPoliceDisguise(reason);
    }
  }

  private blowPoliceDisguise(reason: string) {
    if (this.policeDisguiseBlown || this.disablePolice) return;
    this.policeDisguiseActive = false;
    this.policeDisguiseBlown = true;
    this.policeSuspicion = 100;
    this.policeSuspicionReason = reason;

    if (!this.insideLocationId && !this.isBusted) {
      this.heatLevel = Math.min(5, Math.max(2, this.heatLevel === 0 ? 2 : this.heatLevel + 1));
      this.isPolicePursuing = true;
      if (this.policeCars.filter((c) => !c.isDestroyed).length === 0) {
        this.spawnPoliceSquad();
      }
      audioEngine.playPoliceAlertSound();
    }
    this.dispatchTelemetry(true);
  }

  private updatePoliceDisguise(delta: number) {
    if (
      this.isBusted ||
      this.isPaused ||
      this.insideLocationId ||
      this.activeBorderPrompt ||
      this.locomotionMode !== 'car' ||
      !this.isDrivingPoliceCruiser
    ) {
      return;
    }

    if (!this.policeDisguiseActive || this.policeDisguiseBlown) {
      return;
    }

    const playerSpeedAbs = Math.abs(this.speed);
    this.policeSuspicionClearTimer = Math.max(0, this.policeSuspicionClearTimer - delta);

    let nearCopSees = false;
    let closestCop = 999;
    for (let i = 0; i < this.policeCars.length; i++) {
      const cop = this.policeCars[i];
      if (cop.isDestroyed) continue;
      const dist = Math.hypot(this.posX - cop.x, this.posZ - cop.z);
      if (dist < closestCop) closestCop = dist;
      if (dist < 65 && !this.checkLineOfSightBlocked(cop.x, cop.z, this.posX, this.posZ)) {
        nearCopSees = true;
      }
    }

    const copObserveMult = nearCopSees ? 1.45 : closestCop < 95 ? 1.15 : 0.85;
    let strangeDetected = false;
    let currentReason: string | null = null;
    let suspicionRate = 0;

    if (this.isDrifting) {
      strangeDetected = true;
      currentReason = 'Drift com viatura';
      suspicionRate += 26 * copObserveMult;
    }

    if (this.isNitroActive) {
      strangeDetected = true;
      currentReason = currentReason ?? 'Turbo / arrancada anômala';
      suspicionRate += 32 * copObserveMult;
    } else if (playerSpeedAbs > 125) {
      strangeDetected = true;
      const overNorm = Math.min(1.8, (playerSpeedAbs - 125) / 60);
      currentReason = currentReason ?? 'Alta velocidade suspeita';
      suspicionRate += (16 + overNorm * 18) * copObserveMult;
    }

    if (this.isAirborne && this.airTime > 0.35) {
      strangeDetected = true;
      currentReason = currentReason ?? 'Manobra aérea perigosa';
      suspicionRate += 28 * copObserveMult;
    }

    if (strangeDetected && currentReason) {
      this.policeSuspicion = Math.min(100, this.policeSuspicion + suspicionRate * delta);
      this.policeSuspicionReason = currentReason;
      this.policeSuspicionClearTimer = 2.0;
    } else if (playerSpeedAbs <= 105 && !this.isAirborne && this.recentCrashTimer <= 0.4) {
      const coolRate = playerSpeedAbs >= 10 ? 7.5 : 4.2;
      this.policeSuspicion = Math.max(0, this.policeSuspicion - coolRate * delta);
      if (this.policeSuspicionClearTimer <= 0 && this.policeSuspicion < 20) {
        this.policeSuspicionReason = null;
      }
    }

    const timerDrainRate = (nearCopSees ? 1.35 : 1.0) + (this.policeSuspicion >= 60 ? 0.45 : 0);
    this.policeDisguiseRemainingSec = Math.max(0, this.policeDisguiseRemainingSec - delta * timerDrainRate);

    if (this.policeSuspicion >= 100) {
      this.blowPoliceDisguise(this.policeSuspicionReason || 'Comportamento estranho detectado');
    } else if (this.policeDisguiseRemainingSec <= 0) {
      this.blowPoliceDisguise('Viatura confirmada como roubada no rádio');
    }
  }

  private updatePolicePursuit(delta: number) {
    let closestCopDist = 999;
    let closestActiveCop: typeof this.policeCars[number] | null = null;
    let activeCops = 0;
    let anyCopSeesPlayer = false;

    const fwdX = Math.sin(this.heading);
    const fwdZ = Math.cos(this.heading);
    const rightX = Math.cos(this.heading);
    const rightZ = -Math.sin(this.heading);
    const playerSpeedAbs = Math.abs(this.speed);
    const isUnderPoliceDisguise =
      this.locomotionMode === 'car' &&
      this.isDrivingPoliceCruiser &&
      this.policeDisguiseActive &&
      !this.policeDisguiseBlown;

    // Police stay passive until the player accelerates above difficulty threshold (ignored while disguised or disablePolice)
    if (
      !this.disablePolice &&
      !isUnderPoliceDisguise &&
      !this.isPolicePursuing &&
      this.heatLevel > 0 &&
      playerSpeedAbs > this.difficultyConfig.pursuitSpeedTrigger
    ) {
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
      if (dist < closestCopDist) {
        closestCopDist = dist;
        closestActiveCop = cop;
      }

      // PASSIVE PATROL MODE (also used when player is blending in with a stolen police cruiser disguise)
      if (!this.isPolicePursuing || isUnderPoliceDisguise) {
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

        if (dist < 6.0) {
          const pairHit = this.resolveVehiclePairCollision(
            this.posX,
            this.posZ,
            this.heading,
            this.getEntityCircleSpecs(this.locomotionMode),
            cop.x,
            cop.z,
            cop.heading,
            this.CAR_HIT_CIRCLES
          );
          if (pairHit.hit) {
            if (isUnderPoliceDisguise) {
              this.addPoliceSuspicion(100, 'Colisão contra viatura aliada');
            }
            if (this.locomotionMode === 'on_foot' && !this.isFallen && Math.abs(cop.speed) > 12) {
              const copSpdMs = Math.abs(cop.speed) / 3.6;
              this.triggerOnFootRagdoll(
                pairHit.nx * 5.0 + Math.sin(cop.heading) * copSpdMs * 0.72,
                Math.min(10.0, 4.2 + copSpdMs * 0.35),
                pairHit.nz * 5.0 + Math.cos(cop.heading) * copSpdMs * 0.72,
                Math.abs(cop.speed),
                10
              );
            } else {
              cop.x -= pairHit.nx * (pairHit.overlap + 0.45);
              cop.z -= pairHit.nz * (pairHit.overlap + 0.45);
              cop.speed *= 0.4;
              this.scalePlayerSpeed(0.88);
              audioEngine.playImpactSound();
            }
          }
        }
        continue;
      }

      // ACTIVE PURSUIT MODE (Difficulty-tuned speed, turn rate & strategic flanking)
      cop.strobeTimer += delta * 12;
      const isRed = Math.floor(cop.strobeTimer) % 2 === 0;
      (cop.beaconMeshRed.material as THREE.MeshBasicMaterial).color.setHex(isRed ? 0xff2244 : 0x450a0a);
      (cop.beaconMeshBlue.material as THREE.MeshBasicMaterial).color.setHex(!isRed ? 0x38bdf8 : 0x082f49);

      const effectiveLosRange = this.difficultyConfig.copLosRange * (1 - (this.careerTraits.stealth / 100) * 0.22);
      if (dist < effectiveLosRange && !this.checkLineOfSightBlocked(cop.x, cop.z, this.posX, this.posZ)) {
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

      // Realistic oriented bumper clash / takedown check
      if (dist < 6.0) {
        const pairHit = this.resolveVehiclePairCollision(
          this.posX,
          this.posZ,
          this.heading,
          this.getEntityCircleSpecs(this.locomotionMode),
          cop.x,
          cop.z,
          cop.heading,
          this.CAR_HIT_CIRCLES
        );
        if (pairHit.hit) {
          const madnessImpactBonus = (this.careerTraits.madness / 100) * 22;
          if (playerSpeedAbs > 150 - madnessImpactBonus || this.isNitroActive) {
            cop.isDestroyed = true;
            cop.spinVel = (Math.random() > 0.5 ? 1 : -1) * 8;
            cop.x += Math.random() > 0.5 ? 4 : -4;
            cop.mesh.position.set(cop.x, this.getTerrainHeight(cop.x, cop.z) + 0.45, cop.z);
            this.copsDestroyedCount++;
            audioEngine.playImpactSound();
            this.onCopDestroyedCallback?.();
            if (this.locomotionMode === 'car' || this.locomotionMode === 'motorcycle') {
              this.applyVehicleImpactDeformation(playerSpeedAbs * 0.4, pairHit.nx, pairHit.nz);
            }
          } else {
            const preHitSpeedKmh = playerSpeedAbs;
            const preHitVelX = this.velX;
            const preHitVelZ = this.velZ;
            cop.x -= pairHit.nx * (pairHit.overlap + 0.55);
            cop.z -= pairHit.nz * (pairHit.overlap + 0.55);
            cop.speed *= 0.45;
            const endurDefense = 1 + (this.careerTraits.endurance / 100) * 0.25;
            this.playerHealth = Math.max(0, this.playerHealth - Math.round(this.difficultyConfig.copRamDamage / endurDefense));
            audioEngine.playImpactSound();
            if (this.locomotionMode === 'car' || this.locomotionMode === 'motorcycle') {
              this.applyVehicleImpactDeformation(Math.max(playerSpeedAbs, cop.speed), pairHit.nx, pairHit.nz);
            }

            const copCrashThreshold =
              this.locomotionMode === 'car'
                ? 65
                : this.locomotionMode === 'motorcycle'
                ? 38
                : this.locomotionMode === 'bicycle'
                ? 28
                : this.locomotionMode === 'skateboard'
                ? 22
                : 999;

            if (!this.isFallen && this.locomotionMode === 'on_foot') {
              const copSpdMs = Math.abs(cop.speed) / 3.6;
              this.triggerOnFootRagdoll(
                pairHit.nx * 5.5 + Math.sin(cop.heading) * copSpdMs * 0.78,
                Math.min(11.5, 4.8 + copSpdMs * 0.38),
                pairHit.nz * 5.5 + Math.cos(cop.heading) * copSpdMs * 0.78,
                Math.abs(cop.speed),
                12
              );
            } else if (!this.isFallen && this.locomotionMode !== 'on_foot' && preHitSpeedKmh > copCrashThreshold) {
              cop.speed = 0;
              this.triggerVehicleFall({
                impactNormalX: pairHit.nx,
                impactNormalZ: pairHit.nz,
                preImpactSpeedKmh: preHitSpeedKmh,
                preImpactVelX: preHitVelX,
                preImpactVelZ: preHitVelZ,
                isWallCrash: true,
                isVehicleHit: true
              });
            } else {
              this.scalePlayerSpeed(0.88);
            }
          }
        }
      }
    }

    this.vulnerableTimer = Math.max(0, this.vulnerableTimer - delta);

    // Crashing noisily near a patrol unit alerts the police while vulnerable
    if (!this.disablePolice && this.isFallen && !this.isPolicePursuing && this.heatLevel > 0 && closestCopDist < 95) {
      this.isPolicePursuing = true;
      audioEngine.playPoliceAlertSound();
    }

    // Zero HP knockout check — ends infinite run cleanly across ALL modes with slow-motion aftermath!
    if (this.playerHealth <= 0 && !this.isBusted) {
      this.playerHealth = 0;
      this.inputThrottle = 0;
      this.inputBrake = 0;
      this.inputSteer = 0;
      this.inputHandbrake = false;
      this.inputNitro = false;
      this.isNitroActive = false;

      if (!this.isFallen) {
        if (this.locomotionMode === 'on_foot') {
          this.triggerOnFootRagdoll(
            this.velX * 0.72 + Math.sin(this.heading) * 1.4,
            2.1,
            this.velZ * 0.72 + Math.cos(this.heading) * 1.4,
            Math.max(16, Math.abs(this.speed)),
            0
          );
        } else if (
          this.locomotionMode === 'motorcycle' ||
          this.locomotionMode === 'bicycle' ||
          this.locomotionMode === 'skateboard'
        ) {
          this.triggerVehicleFall({ forceFall: true });
        }
      }

      this.isBusted = true;
      this.gameOverReason = 'hp_zero';
      audioEngine.updateDriftSound(0);
      audioEngine.updatePoliceSiren(this.heatLevel, 999, false);
      if (this.onBustedCallback) this.onBustedCallback('hp_zero');
    }

    this.isHiddenFromCops =
      this.isPolicePursuing && (!anyCopSeesPlayer || isUnderPoliceDisguise) && activeCops > 0;

    if (!this.activeBorderPrompt && !this.insideLocationId && this.isPolicePursuing && !this.isBusted) {
      const disguisedCruisingEscape = isUnderPoliceDisguise && !this.isFallen && playerSpeedAbs > 12;
      if (disguisedCruisingEscape) {
        const stealthEscBonus = 1 + (this.careerTraits.stealth / 100) * 0.35;
        this.escapeProgress = Math.min(
          100,
          this.escapeProgress + delta * 24 * Math.max(0.7, this.difficultyConfig.escapeBuildFactor) * stealthEscBonus
        );
        if (this.escapeProgress >= 100) {
          this.completeEscapeWave();
        }
      } else if (!this.isFallen && (this.isHiddenFromCops || closestCopDist > 52) && playerSpeedAbs > 45) {
        const baseRate = this.isHiddenFromCops && closestCopDist > 26 ? 20 : 12;
        const stealthEscBonus = 1 + (this.careerTraits.stealth / 100) * 0.32;
        this.escapeProgress = Math.min(
          100,
          this.escapeProgress + delta * baseRate * this.difficultyConfig.escapeBuildFactor * stealthEscBonus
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

      if (!isUnderPoliceDisguise && closestCopDist < bustRadius && playerSpeedAbs < maxResistSpeed && activeCops > 0) {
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

    if (this.sharedCopBeaconLight) {
      if (
        this.isPolicePursuing &&
        !isUnderPoliceDisguise &&
        this.graphicsQuality !== 'low' &&
        !this.insideLocationId &&
        !this.isBusted &&
        closestActiveCop &&
        closestCopDist < 90
      ) {
        const isRed = Math.floor(closestActiveCop.strobeTimer) % 2 === 0;
        this.sharedCopBeaconLight.visible = true;
        this.sharedCopBeaconLight.intensity = 3.8;
        this.sharedCopBeaconLight.color.setHex(isRed ? 0xff1133 : 0x0ea5e9);
        this.sharedCopBeaconLight.position.set(
          closestActiveCop.x,
          closestActiveCop.mesh.position.y + 1.65,
          closestActiveCop.z
        );
      } else {
        this.sharedCopBeaconLight.visible = false;
        this.sharedCopBeaconLight.intensity = 0;
      }
    }

    audioEngine.updatePoliceSiren(
      this.heatLevel,
      this.insideLocationId ? 240 : closestCopDist,
      this.isPolicePursuing && !this.insideLocationId && !this.isBusted
    );

    this.dispatchTelemetry(false);
  }

  private updateCamera(delta: number) {
    if (this.insideLocationId) {
      const loc = ACCESSIBLE_LOCATIONS.find((l) => l.id === this.insideLocationId);
      if (loc) {
        const groundY = this.getTerrainHeight(loc.buildingX, loc.buildingZ);
        const wi =
          this.walkableInteriors.find((w) => w.loc.id === loc.id) ??
          this.destructibleBuildings.find((d) => d.loc.id === loc.id);
        if (wi) {
          const eyeY = groundY + Math.min(wi.wallH - 1.1, 3.2);
          const camLocal = this.localPointToWorld(
            wi.buildingX,
            wi.buildingZ,
            wi.facingRotY,
            0,
            -Math.max(1.2, wi.halfD - 2.4)
          );
          const lookLocal = this.localPointToWorld(
            wi.buildingX,
            wi.buildingZ,
            wi.facingRotY,
            0,
            wi.halfD * 0.35
          );
          this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, camLocal.x, 4.5, delta);
          this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, eyeY, 4.5, delta);
          this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, camLocal.z, 4.5, delta);
          _tempLook.set(lookLocal.x, groundY + 1.5, lookLocal.z);
          this.targetCamLook.lerp(_tempLook, Math.min(1, delta * 5));
          this.camera.lookAt(this.targetCamLook);
          return;
        }
        const dirX = loc.entryX - loc.buildingX;
        const dirZ = loc.entryZ - loc.buildingZ;
        const len = Math.max(1, Math.hypot(dirX, dirZ));
        const camX = loc.entryX + (dirX / len) * 20;
        const camZ = loc.entryZ + (dirZ / len) * 20;
        this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, camX, 4.5, delta);
        this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, groundY + 10, 4.5, delta);
        this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, camZ, 4.5, delta);
        _tempLook.set(loc.buildingX, groundY + 5, loc.buildingZ);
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

    if (this.isBusted && this.gameOverReason === 'hp_zero') {
      const deathDist = this.locomotionMode === 'car' && !this.isFallen ? 8.2 : 6.4;
      const deathHeight = this.posY + (this.locomotionMode === 'car' && !this.isFallen ? 3.8 : 2.9);
      const orbitYaw = this.heading + this.deathOrbitAngle;
      const targetX = this.posX - Math.sin(orbitYaw) * deathDist;
      const targetZ = this.posZ - Math.cos(orbitYaw) * deathDist;
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, targetX, 3.6, delta);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, deathHeight, 3.6, delta);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, targetZ, 3.6, delta);
      _tempLook.set(this.posX, this.posY + 0.85, this.posZ);
      this.targetCamLook.lerp(_tempLook, Math.min(1, delta * 5.2));
      this.camera.lookAt(this.targetCamLook);
    } else if (this.isFallen) {
      const camDist = 6.2 + (this.isAirborne ? Math.min(2.8, this.airTime * 1.4) : 0);
      const camHeight = this.posY + 2.8 + (this.isAirborne ? Math.min(2.0, this.airTime * 1.1) : 0);
      const targetX = this.posX - Math.sin(this.heading) * camDist;
      const targetZ = this.posZ - Math.cos(this.heading) * camDist;
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, targetX, 6.5, delta);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, camHeight, 6.5, delta);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, targetZ, 6.5, delta);
      _tempLook.set(this.posX, this.posY + 0.9, this.posZ);
      this.targetCamLook.lerp(_tempLook, Math.min(1, delta * 9));
      this.camera.lookAt(this.targetCamLook);
    } else if (this.cameraMode === 'chase' || this.cameraMode === 'far') {
      const distMult = this.cameraMode === 'far' ? 1.62 : 1.0;
      const heightMult = this.cameraMode === 'far' ? 1.45 : 1.0;
      const airDistBonus = this.isAirborne ? Math.min(3.5, this.airTime * 1.6) : 0;
      const airHeightBonus = this.isAirborne ? Math.min(2.8, this.airTime * 1.4) : 0;
      let camDist = baseDist * distMult + (Math.abs(this.speed) / 250) * 2.2 + airDistBonus;
      let camHeight = this.posY + baseHeight * heightMult + (Math.abs(this.speed) / 250) * 0.9 + airHeightBonus;
      const camAngle = this.heading + this.driftAngle * 0.35;

      // When walking/driving inside an interior with an intact ceiling, bring camera cleanly under the ceiling & inside walls
      const indoor = this.activeWalkInInterior;
      if (indoor) {
        camDist = Math.min(camDist, 2.75);
        camHeight = Math.min(camHeight, indoor.groundY + indoor.wallH - 0.72);
      }

      let targetX = this.posX - Math.sin(camAngle) * camDist;
      let targetZ = this.posZ - Math.cos(camAngle) * camDist;

      if (indoor) {
        const dx = targetX - indoor.buildingX;
        const dz = targetZ - indoor.buildingZ;
        const cos = Math.cos(indoor.facingRotY);
        const sin = Math.sin(indoor.facingRotY);
        let lx = dx * cos - dz * sin;
        let lz = dx * sin + dz * cos;
        const maxX = Math.max(0.5, indoor.halfW - 1.15);
        const maxZ = Math.max(0.5, indoor.halfD - 1.15);
        lx = Math.max(-maxX, Math.min(maxX, lx));
        lz = Math.max(-maxZ, Math.min(maxZ, lz));
        const clampedWorld = this.localPointToWorld(indoor.buildingX, indoor.buildingZ, indoor.facingRotY, lx, lz);
        targetX = clampedWorld.x;
        targetZ = clampedWorld.z;
      }

      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, targetX, 7.5, delta);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, camHeight, 7.5, delta);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, targetZ, 7.5, delta);

      const lookAhead = ((this.locomotionMode === 'on_foot' ? (indoor ? 5.5 : 9) : 15) + (Math.abs(this.speed) / 250) * 14) * (this.cameraMode === 'far' ? 1.25 : 1.0);
      const airLookOffset = this.isAirborne ? Math.max(-5.5, Math.min(2.5, this.velY * 0.22)) : 0;
      _tempLook.set(
        this.posX + Math.sin(this.heading) * lookAhead,
        this.posY + (this.locomotionMode === 'on_foot' ? 1.3 : 1.6) + airLookOffset,
        this.posZ + Math.cos(this.heading) * lookAhead
      );
      this.targetCamLook.lerp(_tempLook, Math.min(1, delta * 10));
      this.camera.lookAt(this.targetCamLook);
    } else if (this.cameraMode === 'cinematic') {
      const indoor = this.activeWalkInInterior;
      const camDist = indoor ? 2.2 : this.locomotionMode === 'on_foot' ? 2.8 : 4.2;
      const camAngle = this.heading + this.driftAngle * 0.45 + 0.18;
      const targetX = this.posX - Math.sin(camAngle) * camDist;
      const targetZ = this.posZ - Math.cos(camAngle) * camDist;
      const rawCamHeight = this.posY + (this.locomotionMode === 'on_foot' ? 0.95 : 0.85);
      const camHeight = indoor ? Math.min(rawCamHeight, indoor.groundY + indoor.wallH - 0.72) : rawCamHeight;

      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, targetX, 8.5, delta);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, camHeight, 8.5, delta);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, targetZ, 8.5, delta);

      _tempLook.set(
        this.posX + Math.sin(this.heading) * 16,
        this.posY + 1.05,
        this.posZ + Math.cos(this.heading) * 16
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

    const baseFov = this.cameraMode === 'far' ? 70 : this.cameraMode === 'cinematic' ? 72 : 65;
    const blurWave =
      this.visionBlurAmount > 0.04
        ? Math.sin(performance.now() * 0.0042) * 3.8 * this.visionBlurAmount
        : 0;
    const targetFOV =
      (this.isNitroActive ? baseFov + 13 : baseFov + (Math.abs(this.speed) / 250) * 8) + blurWave;
    this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFOV, 4.5, delta);
    if (this.visionBlurAmount > 0.04 && !this.isPaused) {
      this.camera.rotation.z += Math.sin(performance.now() * 0.0034) * 0.024 * this.visionBlurAmount;
    }
    this.camera.updateProjectionMatrix();
  }

  private applyTraitDelta(trait: CareerTraitId, deltaValue: number) {
    const prev = this.careerTraits[trait] ?? 0;
    const next = Math.max(0, Math.min(100, prev + deltaValue));
    this.careerTraits[trait] = next;

    if (deltaValue > 0 && Math.floor(next) > Math.floor(prev)) {
      const meta = CAREER_TRAIT_META.find((m) => m.id === trait);
      this.recentTraitMilestone = {
        trait,
        label: meta ? meta.label : trait,
        level: Math.floor(next),
        isWarning: meta?.isWarningTrait,
        timestamp: Date.now()
      };
    }
  }

  private recordPedestrianHit(impactSpeedKmh: number) {
    this.careerBehavior.pedestriansHit += 1;
    this.recentCrashTimer = 5.0;
    const speedBonus = Math.min(1.6, Math.max(0, (impactSpeedKmh - 20) / 70));
    this.applyTraitDelta('madness', 3.4 + speedBonus);
    this.applyTraitDelta('calm', -1.6);

    // Trigger an immediate brief vision distortion jolt when Loucura is already building up
    if (this.careerTraits.madness >= 12) {
      this.visionBlurAmount = Math.max(this.visionBlurAmount, Math.min(0.85, 0.35 + this.careerTraits.madness / 130));
      this.madnessEpisodeTimer = Math.max(this.madnessEpisodeTimer, 1.8);
    }

    // High Loucura / repeated pedestrian hits attract police pursuit faster
    if (!this.disablePolice) {
      if (this.locomotionMode === 'car' && this.isDrivingPoliceCruiser) {
        this.addPoliceSuspicion(65, 'Atropelamento em viatura');
      } else if (!this.isPolicePursuing && this.heatLevel > 0 && (this.careerTraits.madness >= 26 || impactSpeedKmh > 55)) {
        this.isPolicePursuing = true;
        audioEngine.playPoliceAlertSound();
      }
    }
    this.flushCareerTraits();
  }

  private flushCareerTraits() {
    this.onCareerTraitsUpdateCallback?.(
      { ...this.careerTraits },
      { ...this.careerBehavior }
    );
  }

  private updateCareerProgression(delta: number, now: number) {
    if (this.isBusted) return;

    this.recentCrashTimer = Math.max(0, this.recentCrashTimer - delta);
    this.carRamCooldown = Math.max(0, this.carRamCooldown - delta);

    const speedAbs = Math.abs(this.speed);
    const inVehicle = this.locomotionMode !== 'on_foot';

    // 1. Calma: Driving steadily under 100 km/h without recent crashes, or resting quietly on a bench
    if (this.isSitting) {
      this.careerBehavior.calmDriveSeconds += delta * 0.5;
      this.applyTraitDelta('calm', delta * 0.72);
      this.applyTraitDelta('madness', -delta * 0.42);
    } else if (
      inVehicle &&
      !this.isFallen &&
      !this.insideLocationId &&
      speedAbs >= 12 &&
      speedAbs <= 100 &&
      this.recentCrashTimer <= 0
    ) {
      this.careerBehavior.calmDriveSeconds += delta;
      this.applyTraitDelta('calm', delta * 0.48);
      if (this.careerTraits.madness > 0) {
        this.applyTraitDelta('madness', -delta * 0.2);
      }
    }

    // 2. Adrenalina: Sustained high speed (> 135 km/h) or Nitro boost
    if (inVehicle && !this.isFallen && (speedAbs > 135 || this.isNitroActive)) {
      this.careerBehavior.highSpeedSeconds += delta;
      this.applyTraitDelta('adrenaline', delta * (this.isNitroActive ? 0.68 : 0.48));
    }

    // 3. Técnica: Active drifting & airborne jumps
    if (!this.isFallen && (this.isDrifting || (inVehicle && this.isAirborne && this.airTime > 0.25))) {
      this.careerBehavior.driftSeconds += delta;
      this.applyTraitDelta('technique', delta * (this.driftCombo >= 2 ? 0.9 : 0.58));
    }

    // 4. Resistência: Walking/running on foot or riding physical modes (bicycle / skateboard)
    if (
      !this.isFallen &&
      ((this.locomotionMode === 'on_foot' && speedAbs > 2) ||
        ((this.locomotionMode === 'bicycle' || this.locomotionMode === 'skateboard') && speedAbs > 10))
    ) {
      this.careerBehavior.onFootSeconds += delta;
      this.applyTraitDelta('endurance', delta * 0.5);
    }

    // 5. Furtividade: Evading cops out of line of sight or lying low in interiors while wanted
    if (this.isHiddenFromCops || (Boolean(this.insideLocationId) && this.heatLevel > 0)) {
      this.careerBehavior.stealthSeconds += delta;
      this.applyTraitDelta('stealth', delta * 0.75);
    }

    // 6. Loucura -> Periodic Visão Embaçada (Blurred Vision) episodes
    const madness = this.careerTraits.madness;
    const calm = this.careerTraits.calm;
    if (madness >= 18 && !this.insideLocationId && !this.activeBorderPrompt) {
      if (this.madnessEpisodeTimer > 0) {
        this.madnessEpisodeTimer = Math.max(0, this.madnessEpisodeTimer - delta);
        const baseStrength = Math.min(1, 0.36 + (madness - 18) / 72 - (calm / 100) * 0.16);
        const pulse = 0.78 + 0.22 * Math.sin(now * 0.0055);
        const targetBlur = Math.max(0.22, baseStrength * pulse);
        this.visionBlurAmount = THREE.MathUtils.damp(this.visionBlurAmount, targetBlur, 4.2, delta);
      } else {
        this.madnessEpisodeCooldown -= delta;
        this.visionBlurAmount = THREE.MathUtils.damp(this.visionBlurAmount, 0, 3.2, delta);
        if (this.madnessEpisodeCooldown <= 0) {
          const duration = Math.max(1.8, Math.min(4.8, 2.3 + (madness / 100) * 2.6 - (calm / 100) * 0.85));
          this.madnessEpisodeTimer = duration;
          this.madnessEpisodeCooldown = Math.max(8, 26 - (madness / 100) * 16 + (calm / 100) * 6);
        }
      }
    } else {
      this.visionBlurAmount = THREE.MathUtils.damp(this.visionBlurAmount, 0, 4.0, delta);
    }

    if (this.recentTraitMilestone && Date.now() - this.recentTraitMilestone.timestamp > 3400) {
      this.recentTraitMilestone = null;
    }

    this.traitSyncTimer += delta;
    if (this.traitSyncTimer >= 2.5) {
      this.traitSyncTimer = 0;
      this.flushCareerTraits();
    }
  }

  public pauseGame() {
    if (this.isPaused) return;
    this.isPaused = true;
    this.inputThrottle = 0;
    this.inputBrake = 0;
    this.inputSteer = 0;
    this.inputHandbrake = false;
    this.inputNitro = false;
    audioEngine.updateEngineSound(0, false, false, 'on_foot', this.getSurfaceType(this.posX, this.posZ));
    audioEngine.updateDriftSound(0);
    audioEngine.updatePoliceSiren(this.heatLevel, 999, false);
    this.dispatchTelemetry();
  }

  public resumeGame() {
    if (!this.isPaused) return;
    this.isPaused = false;
    this.lastTime = performance.now();
    this.dispatchTelemetry();
  }

  public togglePause() {
    if (this.isPaused) {
      this.resumeGame();
    } else {
      this.pauseGame();
    }
  }

  public setCameraMode(mode: CameraMode) {
    this.cameraMode = mode;
    this.updateCamera(0.25);
    this.dispatchTelemetry();
  }

  public cycleCameraMode() {
    const order: CameraMode[] = ['chase', 'far', 'hood', 'cinematic'];
    const idx = order.indexOf(this.cameraMode);
    const next = order[(idx + 1) % order.length];
    this.setCameraMode(next);
  }

  public setGraphicsQuality(quality: GraphicsQuality) {
    this.applyGraphicsQualitySettings(quality, true);
  }

  private applyGraphicsQualitySettings(quality: GraphicsQuality, emitTelemetry = true) {
    const deviceCap = detectDeviceGraphicsCapability();
    const resolved: GraphicsQuality =
      quality === 'ultra' && !deviceCap.ultraSupported ? 'high' : quality;
    this.graphicsQuality = resolved;

    if (resolved === 'low') {
      this.smokeCount = 36;
      this.rainCount = 60;
    } else if (resolved === 'medium') {
      this.smokeCount = 80;
      this.rainCount = 140;
    } else if (resolved === 'ultra') {
      this.smokeCount = 320;
      this.rainCount = 720;
    } else {
      this.smokeCount = 200;
      this.rainCount = 450;
    }

    this.smokeIdx = this.smokeIdx % this.smokeCount;
    this.smokeGeo.setDrawRange(0, this.smokeCount);
    this.rainGeo.setDrawRange(0, this.rainCount);

    const maxDpr =
      resolved === 'low' ? 0.85 : resolved === 'medium' ? 1.0 : resolved === 'high' ? 1.75 : 2.25;
    const isSoftwareGl = deviceCap.isSoftwareRenderer;
    this.renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, maxDpr));
    this.renderer.toneMappingExposure = resolved === 'ultra' ? 1.38 : 1.32;

    const enableShadows = resolved === 'ultra';
    this.renderer.shadowMap.enabled = enableShadows;
    if (enableShadows) {
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      this.renderer.shadowMap.needsUpdate = true;
    }
    if (this.keyLight) {
      this.keyLight.castShadow = enableShadows;
      this.keyLight.intensity = enableShadows ? 2.05 : 1.95;
    }

    // IBL environment map runs expensive PMREM reflections across PBR shaders — disable on Low & Medium
    if (resolved === 'high' || resolved === 'ultra') {
      if (!this.envTexture) {
        const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
        this.envTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
        pmremGenerator.dispose();
      }
      this.scene.environment = this.envTexture;
    } else {
      this.scene.environment = null;
    }

    const allowDynLights = resolved !== 'low';
    const allowRichLights = resolved === 'high' || resolved === 'ultra';
    if (this.playerHeadGlow) {
      this.playerHeadGlow.visible = allowDynLights;
    }
    if (this.underglowLight) {
      this.underglowLight.visible = allowRichLights;
    }
    if (this.trainSpotLight) {
      this.trainSpotLight.visible = allowRichLights;
    }
    if (this.electricSpotLight) {
      this.electricSpotLight.visible = allowRichLights;
    }
    if (this.sharedCopBeaconLight && !allowDynLights) {
      this.sharedCopBeaconLight.visible = false;
      this.sharedCopBeaconLight.intensity = 0;
    }
    if (this.sharedInteriorLight && !allowDynLights) {
      this.sharedInteriorLight.visible = false;
      this.sharedInteriorLight.intensity = 0;
    }

    const fogDensity =
      resolved === 'ultra' ? 0.00068 : resolved === 'high' ? 0.00085 : resolved === 'medium' ? 0.00155 : 0.0024;
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.density = fogDensity;
    }

    this.camera.far =
      resolved === 'ultra' ? 3800 : resolved === 'high' ? 2900 : resolved === 'medium' ? 950 : 580;
    this.camera.updateProjectionMatrix();
    this.updateDistanceCullingStep(true);
    if (emitTelemetry) {
      this.dispatchTelemetry(true);
    }
  }

  private updateDistanceCullingStep(fullScan: boolean) {
    const len = this.cullableDecorProps.length;
    if (len === 0) return;

    if (this.graphicsQuality === 'high' || this.graphicsQuality === 'ultra') {
      if (fullScan) {
        for (let i = 0; i < len; i++) {
          if (!this.cullableDecorProps[i].obj.visible) {
            this.cullableDecorProps[i].obj.visible = true;
          }
        }
      }
      return;
    }

    const maxDist = this.graphicsQuality === 'low' ? 155 : 245;
    const maxDistSq = maxDist * maxDist;
    const batch = fullScan ? len : Math.min(96, len);

    for (let s = 0; s < batch; s++) {
      const idx = fullScan ? s : (this.cullScanCursor + s) % len;
      const item = this.cullableDecorProps[idx];
      const dx = this.posX - item.x;
      const dz = this.posZ - item.z;
      const shouldShow = dx * dx + dz * dz <= maxDistSq;
      if (item.obj.visible !== shouldShow) {
        item.obj.visible = shouldShow;
      }
    }
    if (!fullScan) {
      this.cullScanCursor = (this.cullScanCursor + batch) % len;
    } else {
      this.cullScanCursor = 0;
    }
  }

  private updateEngineDrivetrain(delta: number) {
    if (this.locomotionMode !== 'car' && this.locomotionMode !== 'motorcycle') {
      this.currentEngineGear = 1;
      this.currentEngineRpm = 900;
      return;
    }

    const absSpeed = Math.abs(this.speed);
    const topRef = Math.max(150, this.maxSpeed);
    const g1End = topRef * 0.22;
    const g2End = topRef * 0.43;
    const g3End = topRef * 0.66;
    const g4End = topRef * 0.86;
    const g5End = topRef * 1.12;

    let gear = 1;
    let bandStart = 0;
    let bandEnd = g1End;
    if (absSpeed >= g4End) {
      gear = 5;
      bandStart = g4End;
      bandEnd = g5End;
    } else if (absSpeed >= g3End) {
      gear = 4;
      bandStart = g3End;
      bandEnd = g4End;
    } else if (absSpeed >= g2End) {
      gear = 3;
      bandStart = g2End;
      bandEnd = g3End;
    } else if (absSpeed >= g1End) {
      gear = 2;
      bandStart = g1End;
      bandEnd = g2End;
    }

    const bandProgress = Math.max(0, Math.min(1, (absSpeed - bandStart) / Math.max(8, bandEnd - bandStart)));
    const baseRpm =
      gear === 1
        ? 900 + bandProgress * 6550
        : 3850 + gear * 260 + bandProgress * (3650 - gear * 180);

    const idleJitter = absSpeed < 4 ? Math.sin(performance.now() * 0.022) * 32 : 0;
    const loadRpm = this.inputThrottle > 0 ? 340 * this.inputThrottle : 0;
    const slipRpm = this.isDrifting ? Math.min(820, Math.abs(this.driftAngle) * 1150) : 0;
    const nitroRpm = this.isNitroActive ? 780 : 0;
    const airRevRpm = this.isAirborne && this.inputThrottle > 0 ? 540 : 0;

    const targetRpm = Math.max(
      880,
      Math.min(8550, baseRpm + idleJitter + loadRpm + slipRpm + nitroRpm + airRevRpm)
    );
    this.currentEngineGear = gear;
    this.currentEngineRpm = THREE.MathUtils.damp(this.currentEngineRpm, targetRpm, 14, Math.max(0.008, delta));
  }

  private updateAudio(delta = 0.016) {
    if (this.isFallen || this.isBusted) {
      audioEngine.updateEngineSound(0, false, false, 'on_foot', this.getSurfaceType(this.posX, this.posZ));
      audioEngine.updateDriftSound(0);
      return;
    }
    this.updateEngineDrivetrain(delta);
    audioEngine.updateEngineSound(
      Math.abs(this.speed),
      this.inputThrottle > 0,
      this.isNitroActive,
      this.locomotionMode,
      this.getSurfaceType(this.posX, this.posZ),
      {
        rpm: this.currentEngineRpm,
        gear: this.currentEngineGear,
        maxSpeedKmh: this.maxSpeed,
        throttle: this.inputThrottle,
        brake: this.inputBrake,
        steering: this.steerAngle,
        isDrifting: this.isDrifting,
        isAirborne: this.isAirborne
      }
    );
  }

  private dispatchTelemetry(force = true) {
    if (!this.onTelemetryCallback) return;

    const nowMs = performance.now();
    const stateKey = [
      this.isPaused ? 1 : 0,
      this.isPhotoMode ? 1 : 0,
      this.isBusted ? 1 : 0,
      this.gameOverReason ?? '',
      this.hasEscaped ? 1 : 0,
      this.insideLocationId ?? '',
      this.activeBorderPrompt?.gateId ?? '',
      this.locomotionMode,
      this.isPolicePursuing ? 1 : 0,
      this.nearbyLocation?.id ?? '',
      this.nearbyVehiclePrompt?.id ?? '',
      this.nearbyBench?.id ?? '',
      this.nearbyPedestrian?.npcId ?? '',
      this.activePedestrianBubble?.npcId ?? '',
      this.activeCutscene ? this.cutsceneBeatIndex : -1,
      this.mapId,
      this.isSitting ? 1 : 0,
      this.isFallen ? 1 : 0,
      this.isDrifting ? 1 : 0,
      this.nearbySwitchPrompt?.label ?? '',
      this.isNearBufferStop ? 1 : 0,
      this.currentTrainStation ?? '',
      this.currentZoneName,
      Math.round(this.phoneBattery),
      Math.round(this.fuelLevel),
      this.activeInventorySlot,
      this.bagUnlocked ? 1 : 0,
      this.ammoCount,
      this.nearbyPickup?.id ?? '',
      this.isDrivingPoliceCruiser ? 1 : 0,
      this.policeDisguiseActive ? 1 : 0,
      this.policeDisguiseBlown ? 1 : 0,
      Math.ceil(this.policeDisguiseRemainingSec),
      Math.round(this.policeSuspicion),
      this.policeSuspicionReason ?? ''
    ].join('|');

    if (!force) {
      const minIntervalMs =
        this.graphicsQuality === 'low' ? 80 : this.graphicsQuality === 'medium' ? 50 : 28;
      if (stateKey === this.lastTelemetryStateKey && nowMs - this.lastTelemetryDispatchMs < minIntervalMs) {
        return;
      }
    }
    this.lastTelemetryDispatchMs = nowMs;
    this.lastTelemetryStateKey = stateKey;

    const playerSpeedAbs = Math.abs(this.speed);
    const gear = this.currentEngineGear;
    const rpm = Math.round(this.currentEngineRpm);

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
      nearbyBench: this.nearbyBench,
      isSitting: this.isSitting,
      isPhotoMode: this.isPhotoMode,
      trainSpeed: Math.round(Math.abs(this.trainSpeedVal)),
      isTrainDerailed: this.isTrainDerailed,
      trainMode: this.locomotionMode === 'train_steam' ? 'steam' : this.locomotionMode === 'train_electric' ? 'electric' : null,
      trainStationName: this.currentTrainStation,
      trainSwitchPrompt: this.nearbySwitchPrompt,
      isTrainNearBuffer: this.isNearBufferStop,
      nearbyPedestrian: this.nearbyPedestrian,
      pedestrianBubble: this.activePedestrianBubble,
      cutscene: this.activeCutscene
        ? (() => {
            const beat =
              this.activeCutscene.beats[this.cutsceneBeatIndex] || this.activeCutscene.beats[0];
            return {
              active: true,
              scriptId: this.activeCutscene.id,
              mode: this.activeCutscene.mode,
              chapterId: this.activeCutscene.chapterId,
              phase: this.activeCutscene.phase,
              chapterLabel: this.activeCutscene.chapterLabel,
              sceneTitle: this.activeCutscene.sceneTitle,
              beatIndex: this.cutsceneBeatIndex,
              totalBeats: this.activeCutscene.beats.length,
              beatProgress: beat ? Math.min(1, this.cutsceneBeatTimer / Math.max(0.2, beat.durationSec)) : 1,
              speaker: beat?.speaker ?? '',
              speakerRole: beat?.speakerRole ?? '',
              line: beat?.line ?? '',
              humorTag: beat?.humorTag
            };
          })()
        : null,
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
        : null,
      isPaused: this.isPaused,
      cameraMode: this.cameraMode,
      visionBlur: Number(this.visionBlurAmount.toFixed(3)),
      careerTraits: {
        calm: Number(this.careerTraits.calm.toFixed(1)),
        madness: Number(this.careerTraits.madness.toFixed(1)),
        technique: Number(this.careerTraits.technique.toFixed(1)),
        adrenaline: Number(this.careerTraits.adrenaline.toFixed(1)),
        endurance: Number(this.careerTraits.endurance.toFixed(1)),
        stealth: Number(this.careerTraits.stealth.toFixed(1))
      },
      recentTraitMilestone: this.recentTraitMilestone,
      isGamepadConnected: this.isGamepadConnected,
      gamepadName: this.gamepadName || undefined,
      phoneBattery: Math.round(this.phoneBattery),
      fuelLevel: Math.round(this.fuelLevel),
      inventory: this.getInventorySnapshot(),
      nearbyPickup: this.nearbyPickup,
      isDrivingPoliceCruiser: this.isDrivingPoliceCruiser,
      policeDisguiseActive: this.policeDisguiseActive,
      policeDisguiseRemainingSec: Number(this.policeDisguiseRemainingSec.toFixed(1)),
      policeDisguiseMaxSec: this.policeDisguiseMaxSec,
      policeSuspicion: Math.round(this.policeSuspicion),
      policeDisguiseBlown: this.policeDisguiseBlown,
      policeSuspicionReason: this.policeSuspicionReason
    });
  }

  // Parked Vehicles at Luca & Miguel's Mansion (The Chamed: x: 282, z: 432, Courtyard: z: 368)
  private spawnMansionVehicles() {
    const mansionVehiclesDef = [
      {
        id: 'mansion_luca_car',
        name: 'E-Type V12 GT (Luca)',
        mode: 'car' as LocomotionMode,
        x: 258,
        z: 368,
        color: '#dc2626',
        neon: '#ef4444'
      },
      {
        id: 'mansion_miguel_car',
        name: 'Charger V8 Interceptor (Miguel)',
        mode: 'car' as LocomotionMode,
        x: 267,
        z: 368,
        color: '#2563eb',
        neon: '#38bdf8'
      },
      {
        id: 'player_equipped_garage',
        name: `${this.carConfig.name} (Garagem)`,
        mode: this.equippedVehicleMode,
        x: 276,
        z: 368,
        color: this.carConfig.color,
        neon: this.carConfig.neonColor
      },
      {
        id: 'mansion_moto_cybersport',
        name: 'Moto CyberSport 1000 RR',
        mode: 'motorcycle' as LocomotionMode,
        x: 293,
        z: 368,
        color: '#059669',
        neon: '#34d399'
      },
      {
        id: 'mansion_bmx_stunt',
        name: 'Bicicleta BMX Freestyle',
        mode: 'bicycle' as LocomotionMode,
        x: 300,
        z: 368,
        color: '#d97706',
        neon: '#fbbf24'
      },
      {
        id: 'mansion_skate_carbon',
        name: 'Skate Pro Carbon',
        mode: 'skateboard' as LocomotionMode,
        x: 306,
        z: 368,
        color: '#7c3aed',
        neon: '#a78bfa'
      }
    ];

    for (const def of mansionVehiclesDef) {
      let mesh: THREE.Group;
      const isPlayerGarageCar = def.id === 'player_equipped_garage';
      if (def.mode === 'car') {
        mesh = this.buildSportsCar(
          def.color,
          def.neon,
          isPlayerGarageCar ? this.carConfig.neonEnabled : true,
          false,
          false,
          isPlayerGarageCar ? extractVehicleVisualSpec(this.carConfig) : undefined
        );
        mesh.position.y = 0.04;
      } else if (def.mode === 'motorcycle') {
        mesh = this.buildMotorcycle(def.color, def.neon, false);
      } else if (def.mode === 'bicycle') {
        mesh = this.buildBicycle(def.color, false);
      } else {
        mesh = this.buildSkateboard(def.neon, false);
      }

      const gy = this.getDrivableSurfaceHeight(def.x, def.z, 100);
      const groupWrapper = new THREE.Group();
      groupWrapper.position.set(def.x, gy, def.z);
      groupWrapper.rotation.y = Math.PI; // Aligned facing street Z=320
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
        heading: Math.PI,
        mesh: groupWrapper,
        color: def.color
      });
    }
  }

  private spawnWorldPoliceCruisers() {
    if (this.disablePolice) return;
    const policeSpawns = [
      { id: 'world_cop_jounnte_hq_1', x: 1612, z: 1048, heading: -Math.PI / 2 },
      { id: 'world_cop_jounnte_hq_2', x: 1588, z: 1048, heading: Math.PI / 2 },
      { id: 'world_cop_jounnte_ave', x: 1205, z: 1004, heading: Math.PI / 2 },
      { id: 'world_cop_chamed_north', x: 244, z: 326, heading: Math.PI / 2 },
      { id: 'world_cop_chamed_downtown', x: 342, z: 716, heading: -Math.PI / 2 },
      { id: 'world_cop_laymed_sheriff', x: -1574, z: -832, heading: Math.PI / 2 }
    ];

    for (const def of policeSpawns) {
      const safe = this.resolveBuildingCollisions(def.x, def.z, 1.8);
      const gy = this.getDrivableSurfaceHeight(safe.x, safe.z, 100);
      const { copGroup, beaconRed, beaconBlue } = this.buildPoliceCar();
      (beaconRed.material as THREE.MeshBasicMaterial).color.setHex(0x450a0a);
      (beaconBlue.material as THREE.MeshBasicMaterial).color.setHex(0x0c4a6e);

      const groupWrapper = new THREE.Group();
      groupWrapper.position.set(safe.x, gy, safe.z);
      groupWrapper.rotation.y = def.heading;
      groupWrapper.add(copGroup);

      const ringGeo = new THREE.RingGeometry(1.3, 1.55, 16);
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.62
      });
      const ringMesh = new THREE.Mesh(ringGeo, ringMat);
      ringMesh.rotation.x = -Math.PI / 2;
      ringMesh.position.y = 0.05;
      groupWrapper.add(ringMesh);

      this.scene.add(groupWrapper);
      this.parkedVehicles.push({
        id: def.id,
        name: 'Viatura Policial · Patrulha',
        mode: 'car',
        x: safe.x,
        y: gy,
        z: safe.z,
        heading: def.heading,
        mesh: groupWrapper,
        color: '#1e293b',
        isPoliceCruiser: true
      });
    }
  }

  private updateNearbyVehiclePrompts() {
    if (this.locomotionMode !== 'on_foot' || this.isFallen) {
      this.nearbyVehiclePrompt = null;
      this.nearbyTrafficIndex = -1;
      return;
    }

    // 0. Check train proximity (Steam & Electric) with height guard so street players below viaducts don't teleport-board
    if (this.trainSteamGroup) {
      const dSteam = Math.hypot(this.posX - this.trainSteamGroup.position.x, this.posZ - this.trainSteamGroup.position.z);
      const dySteam = Math.abs(this.posY - this.trainSteamGroup.position.y);
      if (dSteam < 11.5 && dySteam < 6.5) {
        this.nearbyVehiclePrompt = {
          id: 'train_steam',
          name: this.isTrainDerailed ? 'Locomotiva a Vapor (Descarrilhada)' : 'Locomotiva a Vapor',
          mode: 'train_steam',
          action: 'enter',
          distance: Number(dSteam.toFixed(1))
        };
        this.nearbyTrafficIndex = -1;
        return;
      }
    }
    if (this.trainElectricGroup) {
      const dElec = Math.hypot(this.posX - this.trainElectricGroup.position.x, this.posZ - this.trainElectricGroup.position.z);
      const dyElec = Math.abs(this.posY - this.trainElectricGroup.position.y);
      if (dElec < 11.5 && dyElec < 6.5) {
        this.nearbyVehiclePrompt = {
          id: 'train_electric',
          name: 'Trem Elétrico de Alta Velocidade',
          mode: 'train_electric',
          action: 'enter',
          distance: Number(dElec.toFixed(1))
        };
        this.nearbyTrafficIndex = -1;
        return;
      }
    }

    // 1. Check closest parked vehicle (including stealable police cruisers)
    let bestParkedDist = 999;
    let bestParked: ParkedVehicleInstance | null = null;
    for (const pv of this.parkedVehicles) {
      const d = Math.hypot(this.posX - pv.x, this.posZ - pv.z);
      if (d < bestParkedDist) {
        bestParkedDist = d;
        bestParked = pv;
      }
    }

    // 2. Check closest active patrolling police cruiser that is slow/stopped enough to hijack
    let bestActiveCopDist = 999;
    let bestActiveCopIdx = -1;
    for (let i = 0; i < this.policeCars.length; i++) {
      const cop = this.policeCars[i];
      if (cop.isDestroyed || Math.abs(cop.speed) > 48) continue;
      const d = Math.hypot(this.posX - cop.x, this.posZ - cop.z);
      if (d < bestActiveCopDist) {
        bestActiveCopDist = d;
        bestActiveCopIdx = i;
      }
    }

    // 3. Check closest civilian traffic car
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

    if (bestParked && bestParkedDist < 4.5 && bestParkedDist <= bestActiveCopDist) {
      this.nearbyVehiclePrompt = {
        id: bestParked.id,
        name: bestParked.isPoliceCruiser
          ? bestParked.disguiseBlown
            ? 'Viatura Policial (Comprometida)'
            : 'Viatura Policial (Disfarce)'
          : bestParked.name,
        mode: bestParked.mode,
        action: bestParked.isPoliceCruiser && !bestParked.disguiseBlown ? 'steal_police' : 'enter',
        distance: Number(bestParkedDist.toFixed(1))
      };
    } else if (bestActiveCopIdx >= 0 && bestActiveCopDist < 5.2) {
      this.nearbyVehiclePrompt = {
        id: `active_cop_${bestActiveCopIdx}`,
        name: 'Viatura Policial em Patrulha',
        mode: 'car',
        action: 'steal_police',
        distance: Number(bestActiveCopDist.toFixed(1))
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

  private spawnParkedVehicle(
    mode: LocomotionMode,
    x: number,
    y: number,
    z: number,
    heading: number,
    carColor: string,
    neonColor: string,
    idPrefix = 'parked',
    policeMeta?: {
      isPoliceCruiser: boolean;
      disguiseRemainingSec: number;
      disguiseMaxSec: number;
      disguiseBlown: boolean;
      suspicion: number;
    }
  ) {
    if (mode === 'on_foot') return;

    // Prevent cluttering the world with too many old crash/parked duplicates
    if (idPrefix === 'crash_parked' || idPrefix === 'police_crash_parked') {
      const crashIds = this.parkedVehicles.filter(
        (pv) => pv.id.startsWith('crash_parked_') || pv.id.startsWith('police_crash_parked_')
      );
      if (crashIds.length >= 6) {
        const oldest = crashIds[0];
        const idx = this.parkedVehicles.indexOf(oldest);
        if (idx !== -1) {
          this.scene.remove(oldest.mesh);
          this.parkedVehicles.splice(idx, 1);
        }
      }
    }

    const parkedId = `${idPrefix}_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
    const isPolice = Boolean(policeMeta?.isPoliceCruiser && mode === 'car');
    let mesh: THREE.Group;
    if (isPolice) {
      const builtCop = this.buildPoliceCar();
      (builtCop.beaconRed.material as THREE.MeshBasicMaterial).color.setHex(
        policeMeta?.disguiseBlown ? 0xff2244 : 0x450a0a
      );
      (builtCop.beaconBlue.material as THREE.MeshBasicMaterial).color.setHex(
        policeMeta?.disguiseBlown ? 0x38bdf8 : 0x0c4a6e
      );
      mesh = builtCop.copGroup;
    } else if (mode === 'car') {
      mesh = this.buildSportsCar(carColor, neonColor, true, false);
      mesh.position.y = 0.04;
    } else if (mode === 'motorcycle') {
      mesh = this.buildMotorcycle(carColor, neonColor, false);
    } else if (mode === 'bicycle') {
      mesh = this.buildBicycle(carColor, false);
    } else {
      mesh = this.buildSkateboard(neonColor, false);
    }

    const groupWrapper = new THREE.Group();
    groupWrapper.position.set(x, y, z);
    groupWrapper.rotation.y = heading;
    groupWrapper.add(mesh);

    // Glowing ground ring
    const ringGeo = new THREE.RingGeometry(1.2, 1.45, 16);
    const ringMat = new THREE.MeshBasicMaterial({
      color: isPolice ? (policeMeta?.disguiseBlown ? 0xef4444 : 0x38bdf8) : idPrefix === 'crash_parked' ? 0xf59e0b : 0x38bdf8,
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
      name: isPolice ? 'Viatura Policial · Patrulha' : this.getModeDisplayName(mode),
      mode,
      x,
      y,
      z,
      heading,
      mesh: groupWrapper,
      color: isPolice ? '#1e293b' : carColor,
      ...(policeMeta ?? {})
    });
  }

  public exitCurrentVehicle(): boolean {
    if (this.locomotionMode === 'on_foot' || this.isFallen) return false;

    // Disembarking from train onto rooftop station platform or viaduct deck (never drop player through roof)
    if (this.locomotionMode === 'train_steam' || this.locomotionMode === 'train_electric') {
      const trainY = this.posY;
      const candPosX = this.posX + Math.cos(this.heading) * 3.8;
      const candPosZ = this.posZ - Math.sin(this.heading) * 3.8;
      const candNegX = this.posX - Math.cos(this.heading) * 3.8;
      const candNegZ = this.posZ + Math.sin(this.heading) * 3.8;
      const hPos = this.getDrivableSurfaceHeight(candPosX, candPosZ, trainY + 1.5);
      const hNeg = this.getDrivableSurfaceHeight(candNegX, candNegZ, trainY + 1.5);
      if (hNeg > hPos + 2.0) {
        this.posX = candNegX;
        this.posZ = candNegZ;
        this.posY = Math.max(hNeg, trainY - 0.4);
        this.isAirborne = hNeg < trainY - 1.8;
      } else {
        this.posX = candPosX;
        this.posZ = candPosZ;
        this.posY = Math.max(hPos, trainY - 0.4);
        this.isAirborne = hPos < trainY - 1.8;
      }
      this.velY = 0;
      this.airTime = 0;
      this.speed = 0;
      this.velX = 0;
      this.velZ = 0;
      this.setLocomotionMode('on_foot');
      audioEngine.playPhoneBeep();
      this.dispatchTelemetry();
      return true;
    }

    const carColor = this.carConfig?.color ?? '#dc2626';
    const neonColor = this.carConfig?.neonColor ?? '#ef4444';
    const wasPolice = this.locomotionMode === 'car' && this.isDrivingPoliceCruiser;
    this.spawnParkedVehicle(
      this.locomotionMode,
      this.posX,
      this.posY,
      this.posZ,
      this.heading,
      carColor,
      neonColor,
      wasPolice ? 'police_parked' : 'parked',
      wasPolice
        ? {
            isPoliceCruiser: true,
            disguiseRemainingSec: this.policeDisguiseRemainingSec,
            disguiseMaxSec: this.policeDisguiseMaxSec,
            disguiseBlown: this.policeDisguiseBlown,
            suspicion: this.policeSuspicion
          }
        : undefined
    );

    this.isDrivingPoliceCruiser = false;
    this.policeDisguiseActive = false;

    // Step player out to the side
    this.posX += Math.cos(this.heading) * 1.6;
    this.posZ -= Math.sin(this.heading) * 1.6;
    this.posY = this.getDrivableSurfaceHeight(this.posX, this.posZ, this.posY + 1.0);
    this.speed = 0;
    this.velX = 0;
    this.velZ = 0;
    this.setLocomotionMode('on_foot');
    audioEngine.playPhoneBeep();
    this.dispatchTelemetry();
    return true;
  }

  public enterParkedVehicle(id: string): boolean {
    // Boarding a train
    if (id === 'train_steam' || id === 'train_electric') {
      const isSteam = id === 'train_steam';
      const group = isSteam ? this.trainSteamGroup : this.trainElectricGroup;
      if (!group) return false;
      this.isDrivingPoliceCruiser = false;
      this.policeDisguiseActive = false;
      this.posX = group.position.x;
      this.posY = group.position.y;
      this.posZ = group.position.z;
      this.heading = group.rotation.y;
      this.setLocomotionMode(isSteam ? 'train_steam' : 'train_electric');
      audioEngine.playTrainWhistle(isSteam);
      this.dispatchTelemetry();
      return true;
    }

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

    if (v.isPoliceCruiser && v.mode === 'car') {
      this.activatePoliceCruiserDisguiseState(v);
    } else {
      this.isDrivingPoliceCruiser = false;
      this.policeDisguiseActive = false;
      this.policeDisguiseBlown = false;
      this.policeSuspicion = 0;
      this.policeSuspicionReason = null;
    }

    this.setLocomotionMode(v.mode);
    this.speed = 0;
    this.syncVelocityFromSpeed();
    audioEngine.playPhoneBeep();
    this.dispatchTelemetry();
    return true;
  }

  private activatePoliceCruiserDisguiseState(parked?: ParkedVehicleInstance, initialSuspicionOffset = 0) {
    this.isDrivingPoliceCruiser = true;
    if (parked && parked.disguiseRemainingSec !== undefined) {
      const maxSec = parked.disguiseMaxSec ?? Math.round(32 + (this.careerTraits.stealth / 100) * 14);
      this.policeDisguiseMaxSec = maxSec;
      this.policeDisguiseRemainingSec = Math.max(0, parked.disguiseRemainingSec);
      this.policeDisguiseBlown = Boolean(parked.disguiseBlown || this.policeDisguiseRemainingSec <= 0);
      this.policeDisguiseActive = !this.policeDisguiseBlown;
      this.policeSuspicion = Math.min(100, parked.suspicion ?? 0);
      this.policeSuspicionReason = this.policeDisguiseBlown
        ? 'Viatura já identificada como roubada'
        : null;
      return;
    }

    const stealthBonusSec = Math.round((this.careerTraits.stealth / 100) * 14);
    const maxSec = 32 + stealthBonusSec;
    this.policeDisguiseMaxSec = maxSec;
    this.policeDisguiseRemainingSec = maxSec;
    this.policeDisguiseBlown = false;
    this.policeDisguiseActive = true;
    this.policeSuspicion = Math.min(85, initialSuspicionOffset);
    this.policeSuspicionReason = initialSuspicionOffset > 0 ? 'Furto observado à distância' : null;
    this.policeSuspicionClearTimer = initialSuspicionOffset > 0 ? 2.5 : 0;
  }

  public stealNearbyPoliceCar(targetId?: string): boolean {
    if (this.locomotionMode !== 'on_foot' || this.isFallen) return false;
    const resolvedId = targetId ?? this.nearbyVehiclePrompt?.id;
    if (!resolvedId) return false;

    if (resolvedId.startsWith('active_cop_')) {
      const idx = Number(resolvedId.replace('active_cop_', ''));
      if (!Number.isFinite(idx) || idx < 0 || idx >= this.policeCars.length) return false;
      const cop = this.policeCars[idx];
      if (cop.isDestroyed) return false;
      const d = Math.hypot(this.posX - cop.x, this.posZ - cop.z);
      if (d > 5.8) return false;

      // Check if another police cruiser witnessed the hijack directly
      let witnessed = false;
      for (let j = 0; j < this.policeCars.length; j++) {
        if (j === idx || this.policeCars[j].isDestroyed) continue;
        const other = this.policeCars[j];
        if (
          Math.hypot(this.posX - other.x, this.posZ - other.z) < 55 &&
          !this.checkLineOfSightBlocked(other.x, other.z, this.posX, this.posZ)
        ) {
          witnessed = true;
          break;
        }
      }

      this.posX = cop.x;
      this.posY = this.getDrivableSurfaceHeight(cop.x, cop.z, this.posY + 1);
      this.posZ = cop.z;
      this.heading = cop.heading;
      this.speed = Math.max(24, Math.abs(cop.speed));

      // Relocate that cruiser far onto perimeter patrol (it represents the stolen cruiser leaving the NPC slot)
      const awayAngle = cop.heading + Math.PI;
      const safeFar = this.resolveBuildingCollisions(
        this.posX + Math.sin(awayAngle) * 280,
        this.posZ + Math.cos(awayAngle) * 280,
        1.8
      );
      cop.x = safeFar.x;
      cop.z = safeFar.z;
      cop.speed = 38;
      cop.mesh.position.set(cop.x, this.getTerrainHeight(cop.x, cop.z) + 0.45, cop.z);

      this.activatePoliceCruiserDisguiseState(undefined, witnessed ? 45 : 15);
      this.setLocomotionMode('car');
      this.syncVelocityFromSpeed();
      this.applyTraitDelta('stealth', 2.2);
      audioEngine.playTacticalReloadSound();
      this.dispatchTelemetry(true);
      return true;
    }

    // Parked stealable police cruiser
    const idx = this.parkedVehicles.findIndex((v) => v.id === resolvedId && v.isPoliceCruiser);
    if (idx === -1) return false;
    const v = this.parkedVehicles[idx];
    const dist = Math.hypot(this.posX - v.x, this.posZ - v.z);
    if (dist > 5.5) return false;

    let witnessed = false;
    for (let j = 0; j < this.policeCars.length; j++) {
      const other = this.policeCars[j];
      if (other.isDestroyed) continue;
      if (
        Math.hypot(this.posX - other.x, this.posZ - other.z) < 50 &&
        !this.checkLineOfSightBlocked(other.x, other.z, this.posX, this.posZ)
      ) {
        witnessed = true;
        break;
      }
    }

    this.scene.remove(v.mesh);
    this.parkedVehicles.splice(idx, 1);

    this.posX = v.x;
    this.posY = v.y;
    this.posZ = v.z;
    this.heading = v.heading;
    this.speed = 0;

    this.activatePoliceCruiserDisguiseState(v, witnessed ? 35 : 0);
    this.setLocomotionMode('car');
    this.syncVelocityFromSpeed();
    this.applyTraitDelta('stealth', 1.8);
    audioEngine.playTacticalReloadSound();
    this.dispatchTelemetry(true);
    return true;
  }

  public stealNearbyCivilianCar(trafficIdx?: number): boolean {
    if (this.locomotionMode !== 'on_foot' || this.isFallen) return false;
    const idx = trafficIdx ?? this.nearbyTrafficIndex;
    if (idx < 0 || idx >= this.trafficNpcs.length) return false;

    const car = this.trafficNpcs[idx];
    this.isDrivingPoliceCruiser = false;
    this.policeDisguiseActive = false;
    this.policeDisguiseBlown = false;
    this.policeSuspicion = 0;
    this.policeSuspicionReason = null;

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

    if (!this.disablePolice) {
      // Raise police heat and trigger pursuit siren!
      this.heatLevel = Math.min(5, this.heatLevel + 1.5);
      this.isPolicePursuing = true;
      audioEngine.playPoliceAlertSound();
    }
    this.dispatchTelemetry();
    return true;
  }

  public interactContextualVehicle(): boolean {
    if (this.locomotionMode !== 'on_foot') {
      return this.exitCurrentVehicle();
    }
    if (this.nearbyVehiclePrompt) {
      if (this.nearbyVehiclePrompt.action === 'steal_police') {
        return this.stealNearbyPoliceCar(this.nearbyVehiclePrompt.id);
      } else if (this.nearbyVehiclePrompt.action === 'steal') {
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
      case 'train_steam':
        return 'Locomotiva a Vapor';
      case 'train_electric':
        return 'Trem Elétrico';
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
        isDrivingPoliceCruiser: this.isDrivingPoliceCruiser,
        playerHealth: this.playerHealth,
        heatLevel: this.heatLevel,
        driftScore: this.driftScore,
        isFallen: this.isFallen,
        isSitting: this.isSitting,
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
    audioEngine.updateDriftSound(0);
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
    this.isDrivingPoliceCruiser = Boolean(snap.isDrivingPoliceCruiser && snap.locomotionMode === 'car');
    this.setLocomotionMode(snap.locomotionMode);
    this.isSitting = false;
    this.sittingBench = null;
    if (snap.isFallen) {
      this.triggerVehicleFall({ forceFall: true });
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

    const showFoot = snap.isFallen || snap.locomotionMode === 'on_foot';
    const isCopSnap = Boolean(snap.isDrivingPoliceCruiser && snap.locomotionMode === 'car');
    this.carGroup.visible = !showFoot && snap.locomotionMode === 'car' && !isCopSnap;
    if (this.policePlayerGroup) {
      this.policePlayerGroup.visible = !showFoot && isCopSnap;
    }
    this.motoGroup.visible = !showFoot && snap.locomotionMode === 'motorcycle';
    this.bikeGroup.visible = !showFoot && snap.locomotionMode === 'bicycle';
    this.skateGroup.visible = !showFoot && snap.locomotionMode === 'skateboard';
    this.footGroup.visible = showFoot;

    if (snap.locomotionMode === 'car') {
      if (isCopSnap && this.policePlayerGroup) {
        this.policePlayerGroup.rotation.z = snap.bodyRoll;
        this.policePlayerGroup.rotation.x = snap.bodyPitch;
        this.policePlayerGroup.position.y = snap.suspOffset;
      } else {
        this.carGroup.rotation.z = snap.bodyRoll;
        this.carGroup.rotation.x = snap.bodyPitch;
        this.carGroup.position.y = 0.04 + snap.suspOffset;
      }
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
    if (this.policeWheels.fl && this.policeWheels.fr) {
      this.policeWheels.fl.rotation.y = snap.steerAngle;
      this.policeWheels.fr.rotation.y = snap.steerAngle;
      this.policeWheels.fl.rotation.x = snap.wheelRot;
      this.policeWheels.fr.rotation.x = snap.wheelRot;
    }
    if (this.policeWheels.rl) this.policeWheels.rl.rotation.x = snap.wheelRot;
    if (this.policeWheels.rr) this.policeWheels.rr.rotation.x = snap.wheelRot;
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

  public isCutsceneActive(): boolean {
    return this.activeCutscene !== null;
  }

  public startCutscene(script: CutsceneScript) {
    if (!script.beats || script.beats.length === 0) return;
    this.disposeCutsceneScene();

    this.activeCutscene = script;
    this.cutsceneBeatIndex = 0;
    this.cutsceneBeatTimer = 0;
    this.cutsceneTotalElapsed = 0;
    this.isPaused = false;
    this.inputThrottle = 0;
    this.inputBrake = 0;
    this.inputSteer = 0;
    this.inputHandbrake = false;
    this.inputNitro = false;
    this.speed = 0;
    this.velX = 0;
    this.velZ = 0;
    this.velY = 0;
    this.isDrifting = false;
    this.isNitroActive = false;

    this.cutsceneSavedPlayer = {
      posX: this.posX,
      posY: this.posY,
      posZ: this.posZ,
      heading: this.heading,
      locomotionMode: this.locomotionMode,
      cameraMode: this.cameraMode
    };

    const spawn = getMapSpawnPoint(this.mapId);
    let anchorX = spawn.x;
    let anchorZ = spawn.z;
    let anchorH = spawn.heading;

    if (script.anchor === 'mansion' && this.mapId === 'the_chamed') {
      anchorX = 277;
      anchorZ = 354;
      anchorH = 0;
    } else if (script.phase === 'outro') {
      const safeGround = this.getDrivableSurfaceHeight(this.posX, this.posZ, 100);
      if (this.posY <= safeGround + 4) {
        anchorX = this.posX;
        anchorZ = this.posZ;
        anchorH = this.heading;
      }
    }

    const anchorY = this.getDrivableSurfaceHeight(anchorX, anchorZ, 100);
    this.cutsceneAnchorPos = { x: anchorX, y: anchorY, z: anchorZ, heading: anchorH };

    const group = new THREE.Group();
    this.scene.add(group);
    this.cutsceneGroup = group;

    // Place player's sports car slightly to the left/behind stand-in so it frames cleanly
    const fwdX = Math.sin(anchorH);
    const fwdZ = Math.cos(anchorH);
    const rightX = Math.cos(anchorH);
    const rightZ = -Math.sin(anchorH);

    const carX = anchorX - rightX * 2.15 - fwdX * 0.8;
    const carZ = anchorZ - rightZ * 2.15 - fwdZ * 0.8;
    const carY = this.getDrivableSurfaceHeight(carX, carZ, 100);
    this.cutsceneCarAnchor = { x: carX, y: carY, z: carZ, heading: anchorH + 0.14 };

    this.carGroup.visible = true;
    this.motoGroup.visible = false;
    this.bikeGroup.visible = false;
    this.skateGroup.visible = false;
    this.footGroup.visible = false;
    this.playerRoot.position.set(carX, carY, carZ);
    this.playerRoot.rotation.set(0, anchorH + 0.14, 0);

    // 1. Lead articulated actor (either named Story Cast character or Player Avatar)
    const leadStoryProfile =
      script.playerRole && script.playerRole !== 'player'
        ? STORY_CAST_BY_ID[script.playerRole as StoryCharacterId]?.appearance
        : undefined;
    const playerMesh = this.buildArticulatedPlayerMesh(this.carConfig.color, false, leadStoryProfile);
    const pActorX = anchorX - rightX * 0.35 + fwdX * 0.7;
    const pActorZ = anchorZ - rightZ * 0.35 + fwdZ * 0.7;
    const pActorY = this.getSidewalkAwareGroundY(pActorX, pActorZ);
    playerMesh.group.position.set(pActorX, pActorY, pActorZ);
    playerMesh.group.rotation.y = anchorH + 0.25;
    group.add(playerMesh.group);

    this.cutsceneActors.push({
      role: 'player',
      group: playerMesh.group,
      rig: playerMesh.rig,
      footIk: createFootIKBlendState(),
      ragdoll: null,
      baseX: pActorX,
      baseY: pActorY,
      baseZ: pActorZ,
      baseRotY: anchorH + 0.25,
      phase: 0,
      lastAction: 'idle',
      vx: 0,
      vy: 0,
      vz: 0
    });

    // 2. Companion / Extra articulated actors (uses full STORY_CAST_BY_ID profiles for Miguel, Luca, Alan, Helena, Vargas)
    const buildCastMember = (
      castRole: string,
      actorRole: 'companion' | 'extra',
      offsetRight: number,
      offsetFwd: number,
      idx: number
    ) => {
      const storyChar = STORY_CAST_BY_ID[castRole as StoryCharacterId];
      let built: { group: THREE.Group; rig: ArticulatedRig };

      if (storyChar) {
        built = this.buildArticulatedPlayerMesh(
          storyChar.appearance.accentColor ?? this.carConfig.color,
          false,
          storyChar.appearance
        );
      } else {
        let shirtHex = 0x3b82f6;
        let pantsHex = 0x1e293b;
        let hairHex = 0x18181b;
        let skinHex = 0xe0ac69;
        let bodyType: PedestrianBodyType = 'medio';
        let castHeightScale = 1.0;

        if (castRole === 'cop') {
          shirtHex = 0x1e3a8a;
          pantsHex = 0x0f172a;
          hairHex = 0x18181b;
          skinHex = 0xd49a6a;
          bodyType = 'robusto';
          castHeightScale = 1.04;
        } else if (castRole === 'contractor') {
          shirtHex = 0xd97706;
          pantsHex = 0x18181b;
          hairHex = 0x3f2e21;
          skinHex = 0xf1c27d;
          bodyType = 'magro';
          castHeightScale = 0.92;
        } else if (castRole === 'tourist') {
          shirtHex = 0x10b981;
          pantsHex = 0xd6d3d1;
          hairHex = 0xca8a04;
          skinHex = 0xf8d9b6;
          bodyType = 'gordo';
          castHeightScale = 0.94;
        } else {
          shirtHex = 0x06b6d4;
          pantsHex = 0x334155;
          hairHex = 0x292524;
          skinHex = 0xc68642;
          bodyType = 'medio';
          castHeightScale = 1.01;
        }
        built = this.buildPedestrianNpc(shirtHex, pantsHex, hairHex, skinHex, bodyType, idx, castHeightScale);
      }

      const ax = anchorX + rightX * offsetRight + fwdX * offsetFwd;
      const az = anchorZ + rightZ * offsetRight + fwdZ * offsetFwd;
      const ay = this.getSidewalkAwareGroundY(ax, az);
      const rotToPlayer = Math.atan2(pActorX - ax, pActorZ - az);
      built.group.position.set(ax, ay, az);
      built.group.rotation.y = rotToPlayer;
      group.add(built.group);

      this.cutsceneActors.push({
        role: actorRole,
        group: built.group,
        rig: built.rig,
        footIk: createFootIKBlendState(),
        ragdoll: null,
        baseX: ax,
        baseY: ay,
        baseZ: az,
        baseRotY: rotToPlayer,
        phase: idx * 1.1,
        lastAction: 'idle',
        vx: 0,
        vy: 0,
        vz: 0
      });
    };

    if (script.companionRole) {
      buildCastMember(script.companionRole, 'companion', 1.65, 2.25, 1);
    }
    if (script.extraNpcRole) {
      buildCastMember(script.extraNpcRole, 'extra', 3.1, 1.35, 3);
    }

    // Spawn parked police cruiser prop when Vargas, a cop, or police strobe beat is part of the scene
    const needsCopProp =
      script.companionRole === 'cop' ||
      script.companionRole === 'vargas' ||
      script.extraNpcRole === 'cop' ||
      script.extraNpcRole === 'vargas' ||
      script.beats.some((b) => b.flashPolice);
    if (needsCopProp) {
      const { copGroup, beaconRed, beaconBlue } = this.buildPoliceCar();
      const cx = anchorX + rightX * 3.8 + fwdX * 5.2;
      const cz = anchorZ + rightZ * 3.8 + fwdZ * 5.2;
      const cy = this.getSidewalkAwareGroundY(cx, cz);
      copGroup.position.set(cx, cy + 0.04, cz);
      copGroup.rotation.y = anchorH + Math.PI * 0.78;
      group.add(copGroup);
      this.cutsceneCopProp = {
        group: copGroup,
        beaconRed,
        beaconBlue,
        strobeTimer: 0
      };
    }

    audioEngine.updateEngineSound(0, false, false, 'on_foot', 'concrete');
    audioEngine.updatePoliceSiren(0, 999, false);
    audioEngine.playCutsceneSfx(script.beats[0].sfx);
    this.updateCutscene(0.016);
    this.dispatchTelemetry();
  }

  public advanceCutsceneBeat() {
    if (!this.activeCutscene) return;
    if (this.cutsceneBeatIndex + 1 < this.activeCutscene.beats.length) {
      this.cutsceneBeatIndex += 1;
      this.cutsceneBeatTimer = 0;
      const beat = this.activeCutscene.beats[this.cutsceneBeatIndex];
      audioEngine.playCutsceneSfx(beat?.sfx);
      this.dispatchTelemetry();
    } else {
      this.finishCutscene();
    }
  }

  public skipCutscene() {
    if (!this.activeCutscene) return;
    this.finishCutscene();
  }

  private finishCutscene() {
    const completedScript = this.activeCutscene;
    this.disposeCutsceneScene();
    if (this.cutsceneSavedPlayer) {
      this.posX = this.cutsceneSavedPlayer.posX;
      this.posY = this.cutsceneSavedPlayer.posY;
      this.posZ = this.cutsceneSavedPlayer.posZ;
      this.heading = this.cutsceneSavedPlayer.heading;
      this.cameraMode = this.cutsceneSavedPlayer.cameraMode;
      this.setLocomotionMode(this.cutsceneSavedPlayer.locomotionMode);
      this.playerRoot.position.set(this.posX, this.posY, this.posZ);
      this.playerRoot.rotation.set(0, this.heading, 0);
      this.cutsceneSavedPlayer = null;
    }
    this.activeCutscene = null;
    this.lastTime = performance.now();
    this.updateCamera(0.25);
    this.dispatchTelemetry();
    if (completedScript) {
      this.onCutsceneCompleteCallback?.(completedScript);
    }
  }

  private disposeCutsceneScene() {
    if (this.cutsceneGroup) {
      this.scene.remove(this.cutsceneGroup);
      this.cutsceneGroup.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.isMesh) {
          mesh.geometry?.dispose();
          if (Array.isArray(mesh.material)) {
            mesh.material.forEach((m) => m.dispose());
          } else {
            mesh.material?.dispose();
          }
        }
      });
      this.cutsceneGroup = null;
    }
    this.cutsceneActors = [];
    this.cutsceneCopProp = null;
    this.cutsceneCarAnchor = null;
  }

  private updateCutscene(delta: number) {
    if (!this.activeCutscene) return;
    this.cutsceneBeatTimer += delta;
    this.cutsceneTotalElapsed += delta;

    const currentBeat = this.activeCutscene.beats[this.cutsceneBeatIndex];
    if (!currentBeat) {
      this.finishCutscene();
      return;
    }

    if (this.cutsceneBeatTimer >= currentBeat.durationSec) {
      if (this.cutsceneBeatIndex + 1 < this.activeCutscene.beats.length) {
        this.cutsceneBeatIndex += 1;
        this.cutsceneBeatTimer = 0;
        const nextBeat = this.activeCutscene.beats[this.cutsceneBeatIndex];
        audioEngine.playCutsceneSfx(nextBeat?.sfx);
      } else {
        this.finishCutscene();
        return;
      }
    }

    const beat = this.activeCutscene.beats[this.cutsceneBeatIndex];
    if (!beat) return;

    // 1. Animate Cutscene Car revving gag
    if (this.cutsceneCarAnchor) {
      if (beat.revCar) {
        const rumble = Math.sin(this.cutsceneTotalElapsed * 38) * 0.035;
        const pitchPulse = Math.abs(Math.sin(this.cutsceneTotalElapsed * 7)) * 0.045;
        this.playerRoot.position.set(
          this.cutsceneCarAnchor.x,
          this.cutsceneCarAnchor.y + Math.abs(rumble) * 0.4,
          this.cutsceneCarAnchor.z
        );
        this.carGroup.rotation.z = rumble;
        this.carGroup.rotation.x = -pitchPulse;
        if (Math.random() < 0.45) {
          const h = this.cutsceneCarAnchor.heading;
          this.emitSmokeAt(
            this.cutsceneCarAnchor.x - Math.sin(h) * 2.1,
            this.cutsceneCarAnchor.y + 0.35,
            this.cutsceneCarAnchor.z - Math.cos(h) * 2.1
          );
        }
      } else {
        this.carGroup.rotation.z = THREE.MathUtils.damp(this.carGroup.rotation.z, 0, 8, delta);
        this.carGroup.rotation.x = THREE.MathUtils.damp(this.carGroup.rotation.x, 0, 8, delta);
      }
    }

    // 2. Animate Police Cruiser flashing beacons
    if (this.cutsceneCopProp) {
      const redMat = this.cutsceneCopProp.beaconRed.material as THREE.MeshBasicMaterial;
      const blueMat = this.cutsceneCopProp.beaconBlue.material as THREE.MeshBasicMaterial;
      if (beat.flashPolice) {
        this.cutsceneCopProp.strobeTimer += delta * 14;
        const flashRed = Math.sin(this.cutsceneCopProp.strobeTimer) > 0;
        redMat.color.setHex(flashRed ? 0xff1e1e : 0x450a0a);
        blueMat.color.setHex(flashRed ? 0x172554 : 0x38bdf8);
      } else {
        redMat.color.setHex(0x450a0a);
        blueMat.color.setHex(0x172554);
      }
    }

    // 3. Animate each articulated 3D actor (including comedy ragdoll slips!)
    for (let i = 0; i < this.cutsceneActors.length; i++) {
      const actor = this.cutsceneActors[i];
      const action: CutsceneActorAction =
        actor.role === 'player'
          ? beat.playerAction
          : actor.role === 'companion'
          ? beat.companionAction ?? 'idle'
          : beat.extraNpcAction ?? 'idle';
      this.applyCutsceneActorAction(actor, action, delta);
    }

    // 4. Direct Three.js cinema camera for the beat
    this.updateCutsceneCamera(beat.cameraStyle, delta);
    this.dispatchTelemetry();
  }

  private applyCutsceneActorAction(
    actor: (typeof this.cutsceneActors)[number],
    action: CutsceneActorAction,
    delta: number
  ) {
    if (action !== actor.lastAction) {
      actor.lastAction = action;
      if (action === 'ragdoll_slip') {
        const slipDir = actor.baseRotY + (Math.random() - 0.5) * 0.8;
        actor.vx = Math.sin(slipDir) * 2.2;
        actor.vy = 4.1;
        actor.vz = Math.cos(slipDir) * 2.2;
        actor.ragdoll = createRagdollState(
          actor.vx,
          actor.vy,
          actor.vz,
          actor.baseRotY,
          7.8
        );
        actor.group.position.y = actor.baseY + 0.08;
      } else {
        actor.ragdoll = null;
        actor.vx = 0;
        actor.vy = 0;
        actor.vz = 0;
        actor.group.position.set(actor.baseX, actor.baseY, actor.baseZ);
        actor.group.rotation.set(0, actor.baseRotY, 0);
      }
    }

    if (action === 'ragdoll_slip' && actor.ragdoll) {
      const rag = actor.ragdoll;
      const onGround = actor.group.position.y <= actor.baseY + 0.02 && actor.vy <= 0.1;
      actor.vx *= onGround ? Math.pow(0.18, delta) : Math.pow(0.85, delta);
      actor.vz *= onGround ? Math.pow(0.18, delta) : Math.pow(0.85, delta);
      if (!onGround || actor.vy > 0.1) {
        actor.vy -= 18.5 * delta;
        actor.group.position.y += actor.vy * delta;
        if (actor.group.position.y <= actor.baseY) {
          const hitVy = Math.abs(actor.vy);
          actor.group.position.y = actor.baseY;
          if (hitVy > 2.2) {
            actor.vy = Math.min(3.8, hitVy * 0.42);
            injectRagdollShock(rag, Math.min(1.6, hitVy * 0.18));
          } else {
            actor.vy = 0;
          }
        }
      }
      actor.group.position.x += actor.vx * delta;
      actor.group.position.z += actor.vz * delta;
      stepCharacterRagdoll(rag, actor.vx, actor.vy, actor.vz, actor.group.position.y > actor.baseY + 0.03, delta);
      actor.group.rotation.y = rag.rotY;
      applyRagdollToRig(actor.rig, rag, false);
      return;
    }

    actor.phase += delta * (action === 'walk' ? 4.4 : 2.6);
    const t = this.cutsceneTotalElapsed + actor.phase;

    if (action === 'walk') {
      const pace = Math.sin(this.cutsceneBeatTimer * 1.4) * 0.85;
      const ax = actor.baseX + Math.sin(actor.baseRotY) * pace;
      const az = actor.baseZ + Math.cos(actor.baseRotY) * pace;
      const ay = this.getSidewalkAwareGroundY(ax, az);
      actor.group.position.set(ax, ay, az);
      applyArticulatedWalkGait(actor.rig, this.cutsceneBeatTimer * 5.8, 0.7, false, 0, delta);
      this.updateCharacterFootIK(actor.rig, actor.footIk, ax, ay, az, actor.group.rotation.y, 'sidewalk', true, delta);
      return;
    }

    if (action === 'sit_chill') {
      revertFootIKOffsets(actor.rig, actor.footIk);
      applyArticulatedSitPose(actor.rig, delta);
      return;
    }

    revertFootIKOffsets(actor.rig, actor.footIk);
    applyArticulatedIdlePose(actor.rig, t, delta);

    if (action === 'wave' || action === 'anger' || action === 'panic' || action === 'pose') {
      applyArticulatedGestureOverlay(actor.rig, action, t);
    }

    this.updateCharacterFootIK(
      actor.rig,
      actor.footIk,
      actor.group.position.x,
      actor.group.position.y,
      actor.group.position.z,
      actor.group.rotation.y,
      'sidewalk',
      false,
      delta
    );
  }

  private updateCutsceneCamera(style: CutsceneScript['beats'][number]['cameraStyle'], delta: number) {
    const { x: ax, y: ay, z: az, heading: ah } = this.cutsceneAnchorPos;
    const fwdX = Math.sin(ah);
    const fwdZ = Math.cos(ah);
    const rightX = Math.cos(ah);
    const rightZ = -Math.sin(ah);
    const playerActor = this.cutsceneActors.find((a) => a.role === 'player');
    const compActor = this.cutsceneActors.find((a) => a.role === 'companion');
    const t = this.cutsceneTotalElapsed;

    let camX = ax + rightX * 3.5 + fwdX * 4.5;
    let camY = ay + 2.1;
    let camZ = az + rightZ * 3.5 + fwdZ * 4.5;
    let lookX = ax;
    let lookY = ay + 1.35;
    let lookZ = az;
    let targetFov = 54;

    if (style === 'low_hero_sweep') {
      const pan = Math.sin(this.cutsceneBeatTimer * 0.55) * 1.6;
      camX = ax - rightX * (1.2 + pan) + fwdX * 5.4;
      camZ = az - rightZ * (1.2 + pan) + fwdZ * 5.4;
      camY = ay + 1.15;
      lookX = ax - rightX * 0.8;
      lookY = ay + 1.15;
      lookZ = az - rightZ * 0.8;
      targetFov = 56;
    } else if (style === 'closeup_player' && playerActor) {
      const px = playerActor.group.position.x;
      const py = playerActor.group.position.y;
      const pz = playerActor.group.position.z;
      const pr = playerActor.baseRotY;
      camX = px + Math.sin(pr + 0.32) * 2.55;
      camZ = pz + Math.cos(pr + 0.32) * 2.55;
      camY = py + 1.52;
      lookX = px;
      lookY = py + 1.32;
      lookZ = pz;
      targetFov = 46;
    } else if (style === 'two_shot_banter' && playerActor && compActor) {
      const midX = (playerActor.group.position.x + compActor.group.position.x) * 0.5;
      const midZ = (playerActor.group.position.z + compActor.group.position.z) * 0.5;
      camX = midX + rightX * 1.6 + fwdX * 4.6;
      camZ = midZ + rightZ * 1.6 + fwdZ * 4.6;
      camY = ay + 1.68;
      lookX = midX;
      lookY = ay + 1.25;
      lookZ = midZ;
      targetFov = 50;
    } else if (style === 'police_standoff') {
      const cx = this.cutsceneCopProp ? this.cutsceneCopProp.group.position.x : ax + rightX * 3.2;
      const cz = this.cutsceneCopProp ? this.cutsceneCopProp.group.position.z : az + fwdZ * 4.8;
      camX = cx + rightX * 3.8 + fwdX * 4.2;
      camZ = cz + rightZ * 3.8 + fwdZ * 4.2;
      camY = ay + 1.8;
      lookX = (cx + ax) * 0.5;
      lookY = ay + 1.25;
      lookZ = (cz + az) * 0.5;
      targetFov = 58;
    } else if (style === 'overhead_reveal') {
      camX = ax + Math.sin(t * 0.35) * 7.5;
      camZ = az + Math.cos(t * 0.35) * 7.5;
      camY = ay + 6.8;
      lookX = ax;
      lookY = ay + 1.1;
      lookZ = az;
      targetFov = 62;
    } else if (style === 'mansion_showdown') {
      camX = ax - rightX * 3.2 - fwdX * 7.2;
      camZ = az - rightZ * 3.2 - fwdZ * 7.2;
      camY = ay + 2.6;
      lookX = 274;
      lookY = ay + 1.6;
      lookZ = 374;
      targetFov = 55;
    } else if (style === 'desert_horizon') {
      camX = ax + rightX * 5.2 + fwdX * 5.8;
      camZ = az + rightZ * 5.2 + fwdZ * 5.8;
      camY = ay + 2.2;
      lookX = ax;
      lookY = ay + 1.45;
      lookZ = az;
      targetFov = 60;
    } else if (style === 'victory_orbit') {
      const orbitA = t * 0.55;
      camX = ax + Math.sin(orbitA) * 5.8;
      camZ = az + Math.cos(orbitA) * 5.8;
      camY = ay + 2.35;
      lookX = ax;
      lookY = ay + 1.25;
      lookZ = az;
      targetFov = 54;
    }

    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, camX, 5.2, delta);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, camY, 5.2, delta);
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, camZ, 5.2, delta);
    _tempLook.set(lookX, lookY, lookZ);
    this.targetCamLook.lerp(_tempLook, Math.min(1, delta * 6.5));
    this.camera.lookAt(this.targetCamLook);
    this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 4.8, delta);
    this.camera.updateProjectionMatrix();
  }

  public getInventorySnapshot(): InventorySnapshot {
    return {
      slots: this.inventorySlots.map((s) => ({ ...s })),
      activeSlot: this.activeInventorySlot,
      bagUnlocked: this.bagUnlocked,
      ammoCount: this.ammoCount,
      hasSilencer: this.hasSilencer,
      hasScope: this.hasScope,
      hasExtendedMag: this.hasExtendedMag,
      flashlightOn: this.flashlightOn
    };
  }

  public selectInventorySlot(slot: number) {
    const maxSlots = this.bagUnlocked ? 10 : 8;
    if (slot < 1 || slot > maxSlots) return;
    this.activeInventorySlot = slot;
    this.rebuildRightHandEquippedMesh();
    audioEngine.playPhoneBeep();
    this.dispatchTelemetry(true);
  }

  public rechargePhoneBattery(amount: number) {
    this.phoneBattery = Math.min(100, Math.max(0, this.phoneBattery + amount));
    this.dispatchTelemetry(true);
  }

  public refuelVehicle(amount: number) {
    this.fuelLevel = Math.min(100, Math.max(0, this.fuelLevel + amount));
    this.dispatchTelemetry(true);
  }

  public grantInventoryItem(itemId: string): boolean {
    const def = INVENTORY_ITEMS[itemId];
    if (!def) return false;

    if (def.isBagExpansion) {
      this.bagUnlocked = true;
      for (const slot of this.inventorySlots) {
        if (slot.slotIndex === 9 || slot.slotIndex === 10) {
          slot.unlocked = true;
        }
      }
      const slot2 = this.inventorySlots.find((s) => s.slotIndex === 2);
      if (slot2 && !slot2.itemId) {
        slot2.itemId = itemId;
        slot2.quantity = 1;
      }
      this.rebuildRightHandEquippedMesh();
      this.dispatchTelemetry(true);
      return true;
    }

    if (def.slotCategory === 'weapon_mod') {
      if (itemId === 'ammo_box') this.ammoCount += 30;
      else if (itemId === 'silencer_kit') this.hasSilencer = true;
      else if (itemId === 'holo_scope') this.hasScope = true;
      else if (itemId === 'extended_mag') {
        this.hasExtendedMag = true;
        this.ammoCount += 18;
      }
    }

    const candidates = [
      def.preferredSlot,
      ...(this.bagUnlocked ? [9, 10] : []),
      2
    ];
    let targetSlot = this.inventorySlots.find((s) => s.slotIndex === def.preferredSlot);

    if (targetSlot && targetSlot.itemId && targetSlot.itemId !== itemId && !def.stackable) {
      const emptyAlt = candidates
        .map((idx) => this.inventorySlots.find((s) => s.slotIndex === idx))
        .find((s) => s && s.unlocked && !s.itemId);
      if (emptyAlt) targetSlot = emptyAlt;
    }

    if (!targetSlot || !targetSlot.unlocked) {
      targetSlot = this.inventorySlots.find((s) => s.unlocked && !s.itemId);
    }
    if (!targetSlot) return false;

    if (targetSlot.itemId === itemId) {
      targetSlot.quantity += def.stackable ? 1 : 0;
      if (targetSlot.quantity < 1) targetSlot.quantity = 1;
    } else {
      targetSlot.itemId = itemId;
      targetSlot.quantity = 1;
    }

    this.rebuildRightHandEquippedMesh();
    this.dispatchTelemetry(true);
    return true;
  }

  public dropInventorySlot(slotIndex: number): boolean {
    const slot = this.inventorySlots.find((s) => s.slotIndex === slotIndex);
    if (!slot || !slot.unlocked || !slot.itemId) return false;
    slot.itemId = null;
    slot.quantity = 0;
    this.rebuildRightHandEquippedMesh();
    this.dispatchTelemetry(true);
    return true;
  }

  public useActiveInventorySlotOrFire(): { ok: boolean; message: string; openPhysicalMap?: boolean } {
    return this.useInventorySlot(this.activeInventorySlot);
  }

  public useInventorySlot(slotIndex: number): { ok: boolean; message: string; openPhysicalMap?: boolean } {
    const slot = this.inventorySlots.find((s) => s.slotIndex === slotIndex);
    if (!slot || !slot.unlocked || !slot.itemId) {
      return { ok: false, message: getInventoryLabel('bagLocked', this.language) };
    }
    const def = INVENTORY_ITEMS[slot.itemId];
    if (!def) return { ok: false, message: 'Item inválido' };

    this.activeInventorySlot = slotIndex;
    this.rebuildRightHandEquippedMesh();

    if (def.slotCategory === 'weapon_primary' || def.slotCategory === 'weapon_secondary') {
      const fired = this.fireEquippedWeapon();
      return {
        ok: fired,
        message: fired ? `${def.name} disparada` : `${getInventoryLabel('ammo', this.language)}: 0`
      };
    }

    if (def.slotCategory === 'physical_map') {
      audioEngine.playPhoneBeep();
      this.dispatchTelemetry(true);
      return {
        ok: true,
        message: getInventoryLabel('physicalMapTitle', this.language),
        openPhysicalMap: true
      };
    }

    if (def.id === 'gas_tank' || def.slotCategory === 'fuel_tank') {
      this.fuelLevel = 100;
      if (slot.quantity > 1) {
        slot.quantity -= 1;
      } else {
        slot.itemId = null;
        slot.quantity = 0;
      }
      audioEngine.playTacticalReloadSound();
      this.dispatchTelemetry(true);
      return { ok: true, message: `${getInventoryLabel('fuel', this.language)} 100%` };
    }

    if (def.id === 'nitro_tank' || def.slotCategory === 'nitro_tank') {
      this.refillNitroAndBoost();
      if (slot.quantity > 1) {
        slot.quantity -= 1;
      } else {
        slot.itemId = null;
        slot.quantity = 0;
      }
      this.dispatchTelemetry(true);
      return { ok: true, message: 'Nitro 100%' };
    }

    if (def.id === 'power_bank') {
      this.rechargePhoneBattery(100);
      if (slot.quantity > 1) {
        slot.quantity -= 1;
      } else {
        slot.itemId = null;
        slot.quantity = 0;
      }
      audioEngine.playPhoneBeep();
      this.dispatchTelemetry(true);
      return { ok: true, message: `${getInventoryLabel('battery', this.language)} 100%` };
    }

    if (def.id === 'medkit_pack') {
      this.playerHealth = Math.min(100, this.playerHealth + 55);
      if (slot.quantity > 1) {
        slot.quantity -= 1;
      } else {
        slot.itemId = null;
        slot.quantity = 0;
      }
      audioEngine.playTacticalReloadSound();
      this.dispatchTelemetry(true);
      return { ok: true, message: 'HP +55%' };
    }

    if (def.id === 'tactical_bag') {
      this.bagUnlocked = true;
      for (const s of this.inventorySlots) {
        if (s.slotIndex === 9 || s.slotIndex === 10) s.unlocked = true;
      }
      audioEngine.playTacticalReloadSound();
      this.dispatchTelemetry(true);
      return { ok: true, message: getInventoryLabel('bagUnlockedBadge', this.language) };
    }

    if (def.id === 'tactical_flashlight') {
      this.flashlightOn = !this.flashlightOn;
      this.rebuildRightHandEquippedMesh();
      audioEngine.playPhoneBeep();
      this.dispatchTelemetry(true);
      return { ok: true, message: `${def.name}: ${this.flashlightOn ? 'ON' : 'OFF'}` };
    }

    if (def.id === 'hot_coffee') {
      this.playerHealth = Math.min(100, this.playerHealth + 20);
      this.nitroAmount = Math.min(100, this.nitroAmount + 25);
      if (slot.quantity > 1) {
        slot.quantity -= 1;
      } else {
        slot.itemId = null;
        slot.quantity = 0;
      }
      this.rebuildRightHandEquippedMesh();
      audioEngine.playPhoneBeep();
      this.dispatchTelemetry(true);
      return { ok: true, message: 'HP +20% · Stamina +25%' };
    }

    if (def.id === 'police_radio_hand') {
      this.activateRadarJammer();
      audioEngine.playPoliceAlertSound();
      this.dispatchTelemetry(true);
      return { ok: true, message: 'Scanner Policial Ativo' };
    }

    if (def.id === 'ammo_box') {
      this.ammoCount += 30;
      if (slot.quantity > 1) {
        slot.quantity -= 1;
      } else {
        slot.itemId = null;
        slot.quantity = 0;
      }
      audioEngine.playTacticalReloadSound();
      this.dispatchTelemetry(true);
      return { ok: true, message: '+30 Balas' };
    }

    if (def.id === 'silencer_kit') {
      this.hasSilencer = !this.hasSilencer;
      this.rebuildRightHandEquippedMesh();
      audioEngine.playTacticalReloadSound();
      this.dispatchTelemetry(true);
      return { ok: true, message: `Silenciador ${this.hasSilencer ? 'Equipado' : 'Removido'}` };
    }

    if (def.id === 'holo_scope') {
      this.hasScope = !this.hasScope;
      this.rebuildRightHandEquippedMesh();
      audioEngine.playTacticalReloadSound();
      this.dispatchTelemetry(true);
      return { ok: true, message: `Mira ${this.hasScope ? 'Equipada' : 'Removida'}` };
    }

    if (def.id === 'extended_mag') {
      this.hasExtendedMag = true;
      this.ammoCount += 18;
      if (slot.quantity > 1) {
        slot.quantity -= 1;
      } else {
        slot.itemId = null;
        slot.quantity = 0;
      }
      this.rebuildRightHandEquippedMesh();
      audioEngine.playTacticalReloadSound();
      this.dispatchTelemetry(true);
      return { ok: true, message: 'Pente Estendido (+18 Balas)' };
    }

    audioEngine.playPhoneBeep();
    this.dispatchTelemetry(true);
    return { ok: true, message: def.name };
  }

  public collectNearbyPickup(): { ok: boolean; message: string } | null {
    if (!this.nearbyPickup) return null;
    const pk = this.worldPickups.find((p) => p.id === this.nearbyPickup?.id && !p.collected);
    if (!pk) {
      this.nearbyPickup = null;
      return null;
    }
    const def = INVENTORY_ITEMS[pk.itemId];
    if (!def) return null;

    const granted = this.grantInventoryItem(pk.itemId);
    if (!granted) return { ok: false, message: 'Inventário cheio' };

    pk.collected = true;
    pk.respawnAt = performance.now() + 90000;
    pk.mesh.visible = false;
    pk.ringMesh.visible = false;
    this.nearbyPickup = null;
    audioEngine.playPickupSound();
    this.dispatchTelemetry(true);
    return { ok: true, message: def.name };
  }

  public fireEquippedWeapon(): boolean {
    const now = performance.now();
    if (now - this.lastShotMs < 220) return false;
    this.lastShotMs = now;

    const slot = this.inventorySlots.find((s) => s.slotIndex === this.activeInventorySlot);
    const slot1 = this.inventorySlots.find((s) => s.slotIndex === 1);
    const slot7 = this.inventorySlots.find((s) => s.slotIndex === 7);
    const chosenSlot =
      slot && slot.itemId && (INVENTORY_ITEMS[slot.itemId]?.slotCategory === 'weapon_primary' || INVENTORY_ITEMS[slot.itemId]?.slotCategory === 'weapon_secondary')
        ? slot
        : slot1?.itemId
        ? slot1
        : slot7;
    if (!chosenSlot || !chosenSlot.itemId) return false;

    const def = INVENTORY_ITEMS[chosenSlot.itemId];
    if (!def) return false;

    const isMelee = def.handheldVisual === 'crowbar';
    if (!isMelee && this.ammoCount <= 0) {
      audioEngine.playPhoneBeep();
      return false;
    }
    if (!isMelee) {
      this.ammoCount = Math.max(0, this.ammoCount - 1);
    }

    audioEngine.playGunshotSound(this.hasSilencer || isMelee);

    const fwdX = Math.sin(this.heading);
    const fwdZ = Math.cos(this.heading);
    const startX = this.posX + fwdX * 0.9;
    const startY = this.posY + 1.32;
    const startZ = this.posZ + fwdZ * 0.9;

    const pellets = def.handheldVisual === 'shotgun' ? 3 : 1;
    const bulletSpeed = isMelee ? 18 : this.hasScope ? 115 : 92;
    const bulletLife = isMelee ? 0.14 : 0.65;
    for (let p = 0; p < pellets; p++) {
      const spread = (p - (pellets - 1) * 0.5) * 0.06;
      const ang = this.heading + spread;
      const bGeo = new THREE.SphereGeometry(isMelee ? 0.14 : 0.08, 6, 6);
      const bMat = new THREE.MeshBasicMaterial({ color: this.hasSilencer ? 0x38bdf8 : 0xfacc15 });
      const bMesh = new THREE.Mesh(bGeo, bMat);
      bMesh.position.set(startX, startY, startZ);
      this.scene.add(bMesh);
      this.activeTracerBullets.push({
        mesh: bMesh,
        vx: Math.sin(ang) * bulletSpeed,
        vy: 0,
        vz: Math.cos(ang) * bulletSpeed,
        life: bulletLife
      });
    }

    if (!this.disablePolice) {
      if (this.locomotionMode === 'car' && this.isDrivingPoliceCruiser) {
        this.addPoliceSuspicion(this.hasSilencer ? 38 : 85, 'Disparo dentro da viatura');
      } else if (!this.hasSilencer && !isMelee && this.heatLevel > 0) {
        this.isPolicePursuing = true;
      }
    }
    this.dispatchTelemetry(true);
    return true;
  }

  private rebuildRightHandEquippedMesh() {
    if (!this.playerRightHandAnchor) return;
    const childrenToRemove = this.playerRightHandAnchor.children.filter(
      (c) => c !== this.playerHandSpotLight && c !== this.playerHandSpotLight?.target
    );
    childrenToRemove.forEach((c) => {
      this.playerRightHandAnchor!.remove(c);
    });

    const activeSlotObj = this.inventorySlots.find((s) => s.slotIndex === this.activeInventorySlot);
    const slot5Obj = this.inventorySlots.find((s) => s.slotIndex === 5);
    const displaySlot =
      activeSlotObj && activeSlotObj.itemId
        ? activeSlotObj
        : slot5Obj && slot5Obj.itemId
        ? slot5Obj
        : null;

    if (displaySlot && displaySlot.itemId) {
      const def = INVENTORY_ITEMS[displaySlot.itemId];
      if (def) {
        const mesh = this.buildHandheldVisualMesh(def.handheldVisual);
        if (this.hasSilencer && (def.slotCategory === 'weapon_primary' || def.slotCategory === 'weapon_secondary') && def.handheldVisual !== 'crowbar') {
          const suppressor = new THREE.Mesh(
            new THREE.CylinderGeometry(0.022, 0.022, 0.16, 8),
            new THREE.MeshStandardMaterial({ color: 0x09090b, metalness: 0.7, roughness: 0.25 })
          );
          suppressor.rotation.x = Math.PI * 0.5;
          suppressor.position.set(0, 0.035, def.handheldVisual === 'pistol' ? 0.26 : 0.54);
          mesh.add(suppressor);
        }
        if (this.hasScope && (def.slotCategory === 'weapon_primary' || def.slotCategory === 'weapon_secondary') && def.handheldVisual !== 'crowbar') {
          const scope = new THREE.Mesh(
            new THREE.CylinderGeometry(0.02, 0.02, 0.12, 8),
            new THREE.MeshStandardMaterial({ color: 0x0ea5e9, metalness: 0.7, roughness: 0.2 })
          );
          scope.rotation.x = Math.PI * 0.5;
          scope.position.set(0, 0.075, 0.09);
          mesh.add(scope);
        }
        this.playerRightHandAnchor.add(mesh);

        if (this.playerHandSpotLight) {
          const beamOn =
            this.locomotionMode === 'on_foot' &&
            this.flashlightOn &&
            def.id === 'tactical_flashlight' &&
            this.graphicsQuality !== 'low';
          this.playerHandSpotLight.intensity = beamOn ? 3.2 : 0;
        }
        return;
      }
    }

    if (this.playerHandSpotLight) {
      this.playerHandSpotLight.intensity = 0;
    }
  }

  private updateAnimatedDoorsAndPickups(delta: number, now: number) {
    // 1. Smoothly swing exterior & interior partition doors when player is nearby & toggle doorway colliders
    for (let i = 0; i < this.animatedDoors.length; i++) {
      const door = this.animatedDoors[i];
      const dx = this.posX - door.worldX;
      const dz = this.posZ - door.worldZ;
      const distSq = dx * dx + dz * dz;
      const shouldOpen = distSq <= door.triggerDist * door.triggerDist;
      const target = shouldOpen ? 1 : 0;
      if (Math.abs(door.openAmt - target) > 0.005) {
        door.openAmt = THREE.MathUtils.damp(door.openAmt, target, 9.2, delta);
        const angle = door.openAmt * Math.PI * 0.46;
        door.pivotL.rotation.y = angle;
        if (door.pivotR) {
          door.pivotR.rotation.y = -angle;
        }
      }
      const isPassable = door.openAmt >= 0.42;
      if (door.closedCollider) {
        door.closedCollider.disabled = isPassable;
      }
      if (door.openColliders) {
        for (let k = 0; k < door.openColliders.length; k++) {
          door.openColliders[k].disabled = !isPassable;
        }
      }
    }

    // 2. Float & spin world pickups + detect closest [G] pickup prompt
    let closestPk: NearbyPickupInfo | null = null;
    let bestDist = 3.6;
    for (let i = 0; i < this.worldPickups.length; i++) {
      const pk = this.worldPickups[i];
      if (pk.collected) {
        if (pk.respawnAt > 0 && now >= pk.respawnAt) {
          pk.collected = false;
          pk.respawnAt = 0;
          pk.mesh.visible = true;
          pk.ringMesh.visible = true;
        }
        continue;
      }
      const dx = this.posX - pk.x;
      const dz = this.posZ - pk.z;
      const d = Math.hypot(dx, dz);
      if (d < 42) {
        pk.mesh.rotation.y += delta * 1.9;
        pk.mesh.position.y = pk.baseY + Math.sin(now * 0.004 + i) * 0.1;
      }
      if (!this.insideLocationId && !this.isFallen && d < bestDist) {
        const def = INVENTORY_ITEMS[pk.itemId];
        if (def) {
          bestDist = d;
          closestPk = {
            id: pk.id,
            itemId: pk.itemId,
            name: def.name,
            slotIndex: def.preferredSlot,
            category: def.slotCategory,
            distance: Number(d.toFixed(1))
          };
        }
      }
    }
    this.nearbyPickup = closestPk;
  }

  private updateTracerBullets(delta: number) {
    for (let i = this.activeTracerBullets.length - 1; i >= 0; i--) {
      const b = this.activeTracerBullets[i];
      b.life -= delta;
      b.mesh.position.x += b.vx * delta;
      b.mesh.position.y += b.vy * delta;
      b.mesh.position.z += b.vz * delta;

      let hit = false;
      for (let c = 0; c < this.policeCars.length; c++) {
        const cop = this.policeCars[c];
        if (cop.isDestroyed) continue;
        const dx = b.mesh.position.x - cop.x;
        const dz = b.mesh.position.z - cop.z;
        if (dx * dx + dz * dz < 6.2) {
          cop.health -= this.hasScope ? 52 : 36;
          hit = true;
          audioEngine.playImpactSound();
          if (cop.health <= 0) {
            cop.isDestroyed = true;
            cop.spinVel = (Math.random() > 0.5 ? 1 : -1) * 5.2;
            this.copsDestroyedCount += 1;
            this.onCopDestroyedCallback?.();
          }
          break;
        }
      }

      if (hit || b.life <= 0) {
        this.scene.remove(b.mesh);
        b.mesh.geometry.dispose();
        (b.mesh.material as THREE.Material).dispose();
        this.activeTracerBullets.splice(i, 1);
      }
    }
  }

  private updatePhoneBatteryAndFuel(delta: number) {
    // Phone discharges smoothly (~0.42%/s) during exploration; recharges gently inside vehicles/Mansão L&M
    const inMansionOrInterior = Boolean(this.activeWalkInInterior) || Boolean(this.insideLocationId);
    const inPoweredVehicle = this.locomotionMode === 'car' || this.locomotionMode === 'motorcycle';
    if (inMansionOrInterior || inPoweredVehicle) {
      this.phoneBattery = Math.min(100, this.phoneBattery + delta * 1.4);
    } else {
      this.phoneBattery = Math.max(0, this.phoneBattery - delta * 0.42);
    }

    // Fuel consumption for cars and motorcycles (~0.32%/s when throttling, + extra under nitro)
    if (inPoweredVehicle && Math.abs(this.speed) > 4 && (this.inputThrottle > 0 || this.isNitroActive)) {
      const drain = this.isNitroActive ? 0.65 : 0.28;
      this.fuelLevel = Math.max(0, this.fuelLevel - delta * drain);
    }
  }

  public destroy() {
    this.isRunning = false;
    this.disposeCutsceneScene();
    this.flushCareerTraits();
    if (this.animFrameId !== null) {
      cancelAnimationFrame(this.animFrameId);
    }
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('gamepadconnected', this.handleGamepadConnected);
    window.removeEventListener('gamepaddisconnected', this.handleGamepadDisconnected);
    this.container.removeEventListener('pointerdown', this.handlePointerDown);
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerup', this.handlePointerUp);
    this.container.removeEventListener('contextmenu', this.handleContextMenu);
    this.container.removeEventListener('wheel', this.handleWheel);
    if (window.DeviceOrientationEvent) {
      window.removeEventListener('deviceorientation', this.handleDeviceOrientation);
    }
    audioEngine.stopAll();

    this.createdTextures.forEach((t) => t.dispose());
    if (this.envTexture) {
      this.envTexture.dispose();
      this.envTexture = null;
    }
    this.instancedRoadMeshes.forEach((im) => {
      this.scene.remove(im);
      im.geometry.dispose();
      if (Array.isArray(im.material)) {
        im.material.forEach((m) => m.dispose());
      } else {
        im.material.dispose();
      }
    });
    this.instancedRoadMeshes = [];
    this.sharedArchBoxGeo.dispose();
    this.sharedArchCylGeo.dispose();
    Object.values(this.sharedArchMaterials).forEach((mat) => mat.dispose());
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
