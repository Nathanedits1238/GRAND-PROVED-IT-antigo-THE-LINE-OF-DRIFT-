export type GameLanguage = 'pt' | 'en' | 'es' | 'ko' | 'zh';
export type MapId = 'the_jounnte' | 'the_chamed' | 'the_laymed';
export type LocomotionMode = 'car' | 'motorcycle' | 'bicycle' | 'skateboard' | 'on_foot' | 'train_steam' | 'train_electric';
export type GraphicsQuality = 'low' | 'medium' | 'high' | 'ultra';
export type CameraMode = 'chase' | 'far' | 'hood' | 'cinematic';
export type DifficultyLevel = 'iniciante' | 'amador' | 'medio' | 'alta' | 'profissional';
export type HudStyleId = 'tactical' | 'racing_pro' | 'minimal' | 'retro_led' | 'manual' | 'modern' | 'arcade' | string;

export interface ManualHudConfig {
  baseStyle: 'tactical' | 'racing_pro' | 'minimal' | 'retro_led';
  showPoliceHeat: boolean;
  showZoneAudio: boolean;
  showDriftScore: boolean;
  showMinimap: boolean;
  showSpeedometer: boolean;
  showHealthBar: boolean;
  showNitroBar: boolean;
  showVehicleActions: boolean;
  showControlsHint: boolean;
  accentColor: string;
  opacity: number;
  scale: number;
}

export interface DifficultyPresetConfig {
  id: DifficultyLevel;
  label: string;
  policeLabel: string;
  npcLabel: string;
  description: string;
  copCount: number;
  copMaxSpeed: number;
  copCatchupBonus: number;
  copTurnRate: number;
  copStrategize: boolean;
  copPinRate: number;
  copLosRange: number;
  copRamDamage: number;
  pursuitSpeedTrigger: number;
  escapeBuildFactor: number;
  npcCarFactor: number;
  npcPedFactor: number;
}
export type CharacterHairStyle = 'short' | 'fade' | 'long' | 'mohawk' | 'cap' | 'helmet';
export type CharacterAccessory = 'none' | 'glasses' | 'visor' | 'mask' | 'headset';
export type CharacterBuild = 'slim' | 'athletic' | 'heavy';
export type CareerOriginId = 'street_racer' | 'delivery_pro' | 'ex_courier' | 'drift_prodigy';

export interface CharacterProfileConfig {
  skinTone: string;
  hairStyle: CharacterHairStyle;
  hairColor: string;
  jacketColor: string;
  shirtColor: string;
  pantsColor: string;
  shoeColor: string;
  accessory: CharacterAccessory;
  build: CharacterBuild;
  originStory: CareerOriginId;
}

export interface GpsWaypoint {
  id: string;
  mapId: MapId;
  name: string;
  district: string;
  x: number;
  z: number;
  description: string;
}

export type InventorySlotCategory =
  | 'weapon_primary'
  | 'common'
  | 'fuel_tank'
  | 'nitro_tank'
  | 'handheld'
  | 'physical_map'
  | 'weapon_secondary'
  | 'weapon_mod'
  | 'bag_extra';

export type HandheldVisualKind =
  | 'none'
  | 'pistol'
  | 'smg'
  | 'shotgun'
  | 'rifle'
  | 'crowbar'
  | 'flashlight'
  | 'coffee'
  | 'briefcase'
  | 'radio'
  | 'fuel_can'
  | 'nitro_can'
  | 'medkit'
  | 'power_bank'
  | 'physical_map'
  | 'ammo_box'
  | 'silencer'
  | 'scope'
  | 'bag';

export interface InventoryItemDef {
  id: string;
  name: string;
  shortName: string;
  slotCategory: InventorySlotCategory;
  preferredSlot: number; // 1..8
  description: string;
  stackable: boolean;
  maxStack: number;
  handheldVisual: HandheldVisualKind;
  weaponDamage?: number;
  weaponRange?: number;
  ammoPerUse?: number;
  isBagExpansion?: boolean;
  batteryRestore?: number;
  fuelRestore?: number;
  nitroRestore?: number;
  healthRestore?: number;
  ammoGrant?: number;
  modType?: 'ammo' | 'silencer' | 'scope' | 'extended_mag';
}

export interface InventorySlotState {
  slotIndex: number; // 1..10
  category: InventorySlotCategory;
  label: string;
  unlocked: boolean;
  itemId: string | null;
  quantity: number;
}

export interface InventorySnapshot {
  slots: InventorySlotState[];
  activeSlot: number; // 1..10
  bagUnlocked: boolean;
  ammoCount: number;
  hasSilencer: boolean;
  hasScope: boolean;
  hasExtendedMag: boolean;
  flashlightOn: boolean;
}

export interface NearbyPickupInfo {
  id: string;
  itemId: string;
  name: string;
  slotIndex: number;
  category: InventorySlotCategory;
  distance: number;
}

export interface PhoneShopItem {
  id: string;
  name: string;
  category: 'boost' | 'gear';
  price: number;
  description: string;
  effect: 'nitro' | 'repair' | 'radar' | 'cosmetic' | 'inventory_item';
  grantItemId?: string;
}

export type AccessibleLocationType =
  | 'convenience_store'
  | 'building'
  | 'mansion'
  | 'workshop'
  | 'cabin'
  | 'warehouse'
  | 'bunker'
  | 'parking_garage'
  | 'destructible_building'
  | 'nightclub'
  | 'house'
  | 'skyscraper'
  | 'police_station'
  | 'fire_station'
  | 'hospital'
  | 'bank'
  | 'cafe_diner'
  | 'pharmacy';

export interface WoodenRampSpec {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  startZ: number;
  endZ: number;
  maxHeight: number;
  dirZ: 1 | -1;
}

export interface LocationActionDef {
  id: string;
  label: string;
  description: string;
  cost: number;
  rewardCash?: number;
  rewardRep?: number;
  effect: 'nitro' | 'repair' | 'heal_and_nitro' | 'clear_police' | 'payout' | 'combo_pack';
  cooldownSec?: number;
}

export interface AccessibleLocationDef {
  id: string;
  mapId: MapId;
  type: AccessibleLocationType;
  houseStyle?: 'modern' | 'forest' | 'adobe';
  floors?: number;
  name: string;
  shortSign: string;
  subtitle: string;
  district: string;
  description: string;
  npcName: string;
  npcRole: string;
  npcDialogue: string[];
  secondaryNpc?: {
    name: string;
    role: string;
    dialogue: string[];
  };
  accentHex: string;
  buildingX: number;
  buildingZ: number;
  buildingW: number;
  buildingD: number;
  entryX: number;
  entryZ: number;
  facingRotY: number;
  lotMinX?: number;
  lotMaxX?: number;
  lotMinZ?: number;
  lotMaxZ?: number;
  destructible?: boolean;
  rampSpec?: WoodenRampSpec;
  actions: LocationActionDef[];
}

export interface NearbyLocationInfo {
  id: string;
  name: string;
  shortSign: string;
  subtitle: string;
  mapId: MapId;
  type: AccessibleLocationType;
  distance: number;
  x: number;
  z: number;
  destructible?: boolean;
  isDestroyed?: boolean;
}

export interface NearbyVehiclePrompt {
  id: string;
  name: string;
  mode: LocomotionMode;
  action: 'enter' | 'steal';
  distance: number;
}

export interface NearbyBenchInfo {
  id: string;
  label: string;
  distance: number;
}

export type PhotoFilterId = 'none' | 'cyberpunk' | 'vintage' | 'noir' | 'vibrant' | 'dramatic';

export interface PhotoCameraState {
  orbitAngle: number;
  pitch: number;
  distance: number;
  fov: number;
  filter: PhotoFilterId;
}

export interface ReplayTimelineState {
  totalSeconds: number;
  currentOffsetSec: number;
  progressRatio: number;
  isPlaying: boolean;
  playbackSpeed: number;
  snapshotCount: number;
}

export interface BorderCrossingPrompt {
  gateId: string;
  fromMap: MapId;
  toMap: MapId;
  toMapName: string;
  tollCost: number;
}

export interface GameMapInfo {
  id: MapId;
  name: string;
  subtitle: string;
  biome: 'city' | 'forest' | 'desert';
  districts: string[];
  description: string;
  accentColor: string;
}

export type CareerTraitId = 'calm' | 'madness' | 'technique' | 'adrenaline' | 'endurance' | 'stealth';

export type CareerTraits = Record<CareerTraitId, number>;

export interface CareerBehaviorStats {
  calmDriveSeconds: number;
  highSpeedSeconds: number;
  driftSeconds: number;
  onFootSeconds: number;
  stealthSeconds: number;
  pedestriansHit: number;
  vehiclesRammed: number;
  propsSmashed: number;
  escapesCompleted: number;
}

export interface CareerTraitMilestone {
  trait: CareerTraitId;
  label: string;
  level: number;
  isWarning?: boolean;
  timestamp: number;
}

export interface DailyRewardTier {
  day: number;
  cash: number;
  rep: number;
  isMilestone?: boolean;
}

export interface DailyCheckInRecord {
  date: string;
  cycleDay: number;
  cashAwarded: number;
  repAwarded: number;
  claimedAt: number;
}

export interface DailyCheckInState {
  lastClaimDate: string | null;
  streak: number;
  cycleDay: number;
  totalClaims: number;
  history: DailyCheckInRecord[];
}

export interface PlayerProfile {
  name: string;
  nickname: string;
  cash: number;
  repLevel: number;
  repPoints: number;
  selectedCarId: string;
  selectedTrackId: MapId;
  selectedLocomotion?: LocomotionMode;
  hudStyle?: HudStyleId;
  manualHud?: ManualHudConfig;
  character?: CharacterProfileConfig;
  careerCreated?: boolean;
  careerTraits?: CareerTraits;
  careerBehavior?: CareerBehaviorStats;
  visitedMaps?: MapId[];
  visitedLocations?: string[];
  purchasedItems?: string[];
  tutorialCompleted?: boolean;
  cloudAccountEmail?: string;
  dailyCheckIn?: DailyCheckInState;
  careerWins: number;
  totalEscapes: number;
  copsDestroyed: number;
  storyChapter: number;
  controlsMode: 'touch' | 'joystick' | 'gamepad' | 'keyboard' | 'mouse' | 'gyro';
  soundVolume: number;
  musicVolume: number;
  gyroSensitivity: number;
  graphicsQuality: GraphicsQuality;
  difficulty?: DifficultyLevel;
  storyEnding?: string;
  language?: GameLanguage;
}

export type VehicleCategory =
  | 'jdm'
  | 'muscle'
  | 'super'
  | 'police'
  | 'motorcycle'
  | 'bicycle'
  | 'skateboard';

export interface Vehicle {
  id: string;
  name: string;
  category: VehicleCategory;
  price: number;
  requiredLevel: number;
  topSpeed: number;
  acceleration: number;
  handling: number;
  braking: number;
  unlocked: boolean;
  color: string;
  neonColor: string;
  neonEnabled: boolean;
  levelEngine: number;
  levelHandling: number;
  levelNitro: number;
  levelArmor: number;
}

export interface StoryChapterModel {
  id: number;
  title: string;
  subtitle: string;
  briefing: string;
  objectiveText: string;
  rewardCash: number;
  rewardRep: number;
  unlocked: boolean;
  completed: boolean;
  voiceAudioSrc?: string;
  targetDriftScore?: number;
  targetHeatLevel?: number;
  targetSpeedKmh?: number;
  objectiveType?: 'drift' | 'escape' | 'mansion' | 'speed_and_escape' | 'cinematic';
  mapId?: MapId;
}

export interface StoryEndingModel {
  id: 'true' | 'good' | 'bad' | 'false';
  title: string;
  subtitle: string;
  description: string;
  consequences: string;
}

export interface CareerChapterModel {
  id: number;
  title: string;
  subtitle: string;
  briefing: string;
  objectiveText: string;
  rewardCash: number;
  rewardRep: number;
  unlocked: boolean;
  completed: boolean;
  mapId: MapId;
  targetHeatLevel: number;
  objectiveType: 'drift' | 'escape' | 'mansion_and_drift' | 'speed_and_escape';
  targetDriftScore?: number;
  targetSpeedKmh?: number;
}

export type CutsceneMode = 'story' | 'career';
export type CutscenePhase = 'intro' | 'outro';

export type CutsceneCameraStyle =
  | 'low_hero_sweep'
  | 'closeup_player'
  | 'two_shot_banter'
  | 'police_standoff'
  | 'overhead_reveal'
  | 'mansion_showdown'
  | 'desert_horizon'
  | 'victory_orbit';

export type CutsceneActorAction =
  | 'idle'
  | 'walk'
  | 'wave'
  | 'anger'
  | 'panic'
  | 'pose'
  | 'ragdoll_slip'
  | 'sit_chill';

export type CutsceneSfx =
  | 'none'
  | 'engine_rev'
  | 'siren_chirp'
  | 'comic_boing'
  | 'horn_honk'
  | 'radio_beep'
  | 'victory_fanfare';

export interface CutsceneBeat {
  id: string;
  durationSec: number;
  speaker: string;
  speakerRole: string;
  line: string;
  humorTag?: string;
  cameraStyle: CutsceneCameraStyle;
  playerAction: CutsceneActorAction;
  companionAction?: CutsceneActorAction;
  extraNpcAction?: CutsceneActorAction;
  sfx?: CutsceneSfx;
  revCar?: boolean;
  flashPolice?: boolean;
}

export interface CutsceneScript {
  id: string;
  mode: CutsceneMode;
  chapterId: number;
  phase: CutscenePhase;
  mapId: MapId;
  chapterLabel: string;
  sceneTitle: string;
  anchor: 'spawn' | 'mansion' | 'avenue' | 'bridge';
  companionRole?: 'luca' | 'miguel' | 'cop' | 'contractor' | 'tourist' | 'pedestrian';
  extraNpcRole?: 'cop' | 'pedestrian' | 'miguel' | 'tourist';
  beats: CutsceneBeat[];
}

export interface CutsceneTelemetryState {
  active: boolean;
  scriptId: string;
  mode: CutsceneMode;
  chapterId: number;
  phase: CutscenePhase;
  chapterLabel: string;
  sceneTitle: string;
  beatIndex: number;
  totalBeats: number;
  beatProgress: number;
  speaker: string;
  speakerRole: string;
  line: string;
  humorTag?: string;
}

export interface ChallengeModel {
  id: number;
  title: string;
  description: string;
  reward: number;
  targetType: 'drift' | 'escape' | 'cop_destroy' | 'speed';
  targetValue: number;
  completed: boolean;
}

export type ServerModeId = 'free_roam' | 'race_bet' | 'coop_escape';

export interface MultiplayerRoomModel {
  code: string;
  name?: string;
  trackId: string;
  mapId?: MapId;
  hostName: string;
  playerCount: number;
  maxPlayers: number;
  status: string;
  isPublic?: boolean;
  mode?: ServerModeId;
}

export interface RemotePeerState {
  id: string;
  name: string;
  carId: string;
  color: string;
  locomotionMode: LocomotionMode;
  mapId: MapId;
  x: number;
  y: number;
  z: number;
  rotY: number;
  speed: number;
  driftScore: number;
  isPursuing?: boolean;
  heatLevel?: number;
}

export interface RaceOfferState {
  raceId: string;
  challengerId: string;
  challengerName: string;
  opponentId?: string;
  opponentName?: string;
  betAmount: number;
  checkpointName: string;
  mapId: MapId;
  targetX: number;
  targetZ: number;
  status: 'open' | 'running' | 'finished';
  winnerId?: string;
  winnerName?: string;
  createdAt: number;
}

export interface ServerChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  text: string;
  kind: 'chat' | 'race' | 'coop' | 'system';
  timestamp: number;
}

export interface CoopAlertState {
  fromId: string;
  fromName: string;
  mapId: MapId;
  x: number;
  z: number;
  message: string;
  timestamp: number;
}

export interface AchievementModel {
  id: string;
  title: string;
  description: string;
  category: string;
  rewardCash: number;
  unlocked: boolean;
  progressText?: string;
}

export interface LeaderboardEntry {
  rank: number;
  pilotName: string;
  car: string;
  scoreOrTime: string;
  track: string;
  scoreNum?: number;
}

export type PedestrianBodyType =
  | 'magro'
  | 'medio'
  | 'gordo'
  | 'musculoso'
  | 'atletico'
  | 'robusto';

export type PedestrianDisposition =
  | 'neutral'
  | 'friendly'
  | 'hostile'
  | 'scared'
  | 'curious';

export type PedestrianFaceExpression =
  | 'neutral'
  | 'happy'
  | 'angry'
  | 'scared'
  | 'curious';

export type DialogueTone =
  | 'amigavel'
  | 'brincalhao'
  | 'pergunta'
  | 'desculpa'
  | 'grosseiro'
  | 'ameaca';

export interface SavedCustomDialogue {
  id: string;
  title: string;
  playerLine: string;
  tone: DialogueTone;
  customNpcReply?: string;
  createdAt: number;
}

export interface PedestrianMemoryRecord {
  npcId: string;
  name: string;
  bodyType: PedestrianBodyType;
  heightCm?: number;
  disposition: PedestrianDisposition;
  lastPlayerLine: string;
  lastNpcReply: string;
  lastTone: DialogueTone;
  interactionCount: number;
  respawnCount: number;
  updatedAt: number;
}

export interface NearbyPedestrianInfo {
  npcId: string;
  name: string;
  bodyType: PedestrianBodyType;
  heightCm?: number;
  disposition: PedestrianDisposition;
  expression: PedestrianFaceExpression;
  distance: number;
  interactionCount: number;
  respawnCount: number;
  lastPlayerLine?: string;
  lastNpcReply?: string;
}

export interface PedestrianBubbleState {
  npcId: string;
  name: string;
  bodyType: PedestrianBodyType;
  heightCm?: number;
  disposition: PedestrianDisposition;
  playerSaid?: string;
  text: string;
  isRemembered: boolean;
  respawnCount: number;
  expiresAt: number;
}

