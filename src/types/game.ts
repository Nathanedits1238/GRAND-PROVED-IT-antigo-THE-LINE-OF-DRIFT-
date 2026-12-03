export type MapId = 'the_jounnte' | 'the_chamed' | 'the_laymed';
export type LocomotionMode = 'car' | 'motorcycle' | 'bicycle' | 'skateboard' | 'on_foot';
export type GraphicsQuality = 'low' | 'medium' | 'high' | 'ultra';
export type DifficultyLevel = 'iniciante' | 'amador' | 'medio' | 'alta' | 'profissional';
export type HudStyleId = 'tactical' | 'racing_pro' | 'minimal' | 'retro_led' | 'modern' | 'arcade' | string;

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

export interface PhoneShopItem {
  id: string;
  name: string;
  category: 'boost' | 'gear';
  price: number;
  description: string;
  effect: 'nitro' | 'repair' | 'radar' | 'cosmetic';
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
  | 'nightclub';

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
  character?: CharacterProfileConfig;
  careerCreated?: boolean;
  visitedMaps?: MapId[];
  visitedLocations?: string[];
  purchasedItems?: string[];
  tutorialCompleted?: boolean;
  cloudAccountEmail?: string;
  careerWins: number;
  totalEscapes: number;
  copsDestroyed: number;
  storyChapter: number;
  controlsMode: 'touch' | 'gyro' | 'keyboard';
  soundVolume: number;
  musicVolume: number;
  gyroSensitivity: number;
  graphicsQuality: GraphicsQuality;
  difficulty?: DifficultyLevel;
}

export interface Vehicle {
  id: string;
  name: string;
  category: 'jdm' | 'muscle' | 'super' | 'police';
  price: number;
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
  mapId?: MapId;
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
