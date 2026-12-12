export type CharacterId =
  | 'nosir'
  | 'hanifa'
  | 'sardor'
  | 'ravshan'
  | 'eshmat'
  | 'alien'
  | 'olima';

export type EnvironmentType = 'mars' | 'lab' | 'space' | 'teahouse';

export type CameraPreset =
  | 'group_wide'
  | 'hero_closeup'
  | 'medium_duo'
  | 'planet_orbit'
  | 'dramatic_low';

export type EmotionType =
  | 'happy'
  | 'angry'
  | 'surprised'
  | 'neutral'
  | 'talking'
  | 'love';

export type ActionType =
  | 'idle'
  | 'wave'
  | 'point'
  | 'eat'
  | 'hold_sign'
  | 'celebrate';

export type PropId =
  | 'rocket'
  | 'qozon'
  | 'suitcase'
  | 'korpacha_tea'
  | 'lagan_osh'
  | 'darvoza'
  | 'ufo'
  | 'taxi_ufo'
  | 'garden_crops'
  | 'holo_board'
  | 'wedding_karnay';

export type VoiceName = 'Puck' | 'Charon' | 'Kore' | 'Fenrir' | 'Zephyr';

export type SfxType =
  | 'pop'
  | 'whoosh'
  | 'alarm'
  | 'ufo'
  | 'chime'
  | 'celebrate'
  | 'none';

export interface SceneCharacter {
  id: CharacterId;
  slot: 'left' | 'center' | 'right' | 'back_left' | 'back_right';
  emotion: EmotionType;
  action: ActionType;
  speaking?: boolean;
}

export interface MetricsCard {
  title: string;
  items: Array<{ label: string; value: string }>;
}

export interface SceneConfig {
  id: string;
  title: string;
  durationSec: number;
  environment: EnvironmentType;
  camera: CameraPreset;
  characters: SceneCharacter[];
  props: PropId[];
  speakerId: CharacterId | 'narrator';
  speakerLabel: string;
  subtitle: string;
  highlightWord?: string;
  visualConcept?: string;
  topBadge?: string;
  topBadgeStyle?: 'dark' | 'live' | 'alert';
  stampText?: string;
  metricsCard?: MetricsCard;
  sfx: SfxType;
  voiceName: VoiceName;
  audioDataUrl?: string;
}

export interface StoryProject {
  id: string;
  title: string;
  tagline: string;
  scenes: SceneConfig[];
}

export interface CharacterMeta {
  id: CharacterId;
  name: string;
  role: string;
  accentColor: string;
  defaultVoice: VoiceName;
  voiceStyle: string;
}

export type StudioMode =
  | '3d_comedy'
  | '2d_poetic'
  | 'minecraft_voxel'
  | 'pixel_2d'
  | 'realistic_cgi'
  | 'photorealistic_3d'
  | 'hyperrealism'
  | 'flat_design'
  | 'vector_animation'
  | 'whiteboard'
  | 'typography'
  | 'infographic'
  | 'fractal'
  | 'particle'
  | 'liquid'
  | 'smoke'
  | 'abstract_3d'
  | 'diorama'
  | 'miniature_world'
  | 'stop_motion'
  | 'steampunk'
  | 'gothic'
  | 'fantasy'
  | 'historical';

export type RenderEngineType = '3d_webgl' | '2d_poetic' | '2d_pixel' | '2d_motion';

export type StyleCategory = 'all' | 'realism_3d' | 'worlds_genre' | 'graphic_2d' | 'simulation_art';

export type PoeticRoomType = 'night_room' | 'warm_room' | 'sunrise_door' | 'eclipse_void';

export type PoeticEffectType =
  | 'tears'
  | 'dove_feathers'
  | 'shadow_ravens'
  | 'candle_glow'
  | 'sun_orb'
  | 'door_open';

export interface PoeticSceneConfig {
  id: string;
  title: string;
  durationSec: number;
  room: PoeticRoomType;
  lyricLine1: string;
  lyricLine2?: string;
  highlightWord: string;
  highlightColor: 'crimson' | 'amber';
  showGroom: boolean;
  showShadowSilhouette: boolean;
  effects: PoeticEffectType[];
  voiceName: VoiceName;
  audioDataUrl?: string;
}

export interface PoeticProject {
  id: string;
  title: string;
  tagline: string;
  scenes: PoeticSceneConfig[];
}

export interface QaReport {
  approved: boolean;
  score: number;
  notes: string[];
  audioVerifiedCount: number;
  totalScenes: number;
  frameTestPassed: boolean;
  renderedVideoUrl?: string;
}

export type PipelineStage =
  | 'idle'
  | 'scripting'
  | 'verifying'
  | 'voicing'
  | 'testing_render'
  | 'complete'
  | 'error';
