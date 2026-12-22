export type MansionPaletteId = 'redstone_estate' | 'crimson_keep' | 'copper_foundry';
export type TrapFloorMode = 'slime' | 'magma' | 'void_drop';
export type FloorFilter = 'all' | 'basement' | 'ground' | 'second' | 'roof';
export type LightingMode = 'day' | 'dusk';

export interface MansionConfig {
  palette: MansionPaletteId;
  trapFloor: TrapFloorMode;
  autoProximity: boolean;
  includeGrounds: boolean;
  includeTreasures: boolean;
}

export type BlockLayer = 'basement' | 'ground' | 'second' | 'roof' | 'grounds';

export type MechanismId =
  | 'entry_gate'
  | 'trap_foyer'
  | 'secret_library'
  | 'secret_fireplace'
  | 'trap_balcony'
  | 'secret_gallery'
  | 'vault_door';

export interface Voxel {
  x: number;
  y: number;
  z: number;
  block: string; // Full Minecraft block ID with optional state, e.g. minecraft:redstone_lamp[lit=true]
  layer: BlockLayer;
  visualKey: string; // Normalized material key for 3D rendering
  mechanismId?: MechanismId; // If part of an animated door/passage
  isRedstone?: boolean; // Highlighted in X-Ray mode
  isStructural?: boolean; // Turned translucent in X-Ray mode
  scale?: [number, number, number]; // Optional non-unit visual shape (e.g. wire, plate, trapdoor, carpet, rod)
  offset?: [number, number, number]; // Optional offset inside block cell
  facing?: 'north' | 'south' | 'east' | 'west';
}

export interface MechanismSpec {
  id: MechanismId;
  name: string;
  category: 'trap_door' | 'secret_passage' | 'security_gate';
  floor: Exclude<FloorFilter, 'all'>;
  shortDesc: string;
  details: string;
  activation: string;
  // Coordinates relative to rm_origin marker (aligned corner)
  region: {
    x1: number;
    y1: number;
    z1: number;
    x2: number;
    y2: number;
    z2: number;
  };
  sensorPos: [number, number, number];
  sensorRadius: number;
  closedBlock: string;
  openBlock: string;
  animationType: 'slide_x' | 'slide_y' | 'slide_z' | 'split_x' | 'trapdoor_drop' | 'swing_door';
  animationOffset: [number, number, number];
  cameraPos: [number, number, number];
  cameraTarget: [number, number, number];
  openCommand: string;
  closeCommand: string;
  autoCloseTicks: number; // 0 = stays open while in range or toggled manually
}

export interface MansionBlueprint {
  config: MansionConfig;
  voxels: Voxel[];
  voxelMap: Map<string, Voxel>;
  mechanisms: MechanismSpec[];
  bounds: {
    minX: number;
    maxX: number;
    minY: number;
    maxY: number;
    minZ: number;
    maxZ: number;
  };
  stats: {
    totalBlocks: number;
    redstoneBlocks: number;
    mechanismsCount: number;
    dimensions: string;
  };
}

export interface DatapackFile {
  path: string;
  content: string;
  language: 'mcfunction' | 'json' | 'text';
  description: string;
}

export interface GeneratedDatapack {
  fileName: string;
  files: DatapackFile[];
  totalCommands: number;
  zipSizeEstimate: string;
}
