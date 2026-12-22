import {
  BlockLayer,
  MansionBlueprint,
  MansionConfig,
  MechanismId,
  MechanismSpec,
  Voxel,
} from './types';

interface PaletteBlocks {
  label: string;
  primaryWall: string;
  secondaryWall: string;
  accentWall: string;
  trim: string;
  pillar: string;
  roofTile: string;
  roofTrim: string;
  floorMain: string;
  floorAlt: string;
  glass: string;
  carpet: string;
}

export const MANSION_PALETTES: Record<MansionConfig['palette'], PaletteBlocks> = {
  redstone_estate: {
    label: 'Redstone Estate',
    primaryWall: 'minecraft:redstone_block',
    secondaryWall: 'minecraft:polished_deepslate',
    accentWall: 'minecraft:deepslate_bricks',
    trim: 'minecraft:smooth_quartz',
    pillar: 'minecraft:quartz_pillar[axis=y]',
    roofTile: 'minecraft:deepslate_tiles',
    roofTrim: 'minecraft:waxed_cut_copper',
    floorMain: 'minecraft:smooth_quartz',
    floorAlt: 'minecraft:polished_deepslate',
    glass: 'minecraft:red_stained_glass',
    carpet: 'minecraft:red_carpet',
  },
  crimson_keep: {
    label: 'Crimson Keep',
    primaryWall: 'minecraft:redstone_block',
    secondaryWall: 'minecraft:polished_blackstone_bricks',
    accentWall: 'minecraft:crimson_planks',
    trim: 'minecraft:polished_blackstone',
    pillar: 'minecraft:deepslate_bricks',
    roofTile: 'minecraft:blackstone',
    roofTrim: 'minecraft:redstone_block',
    floorMain: 'minecraft:polished_blackstone',
    floorAlt: 'minecraft:crimson_planks',
    glass: 'minecraft:tinted_glass',
    carpet: 'minecraft:black_carpet',
  },
  copper_foundry: {
    label: 'Copper Foundry',
    primaryWall: 'minecraft:waxed_copper_block',
    secondaryWall: 'minecraft:deepslate_bricks',
    accentWall: 'minecraft:redstone_block',
    trim: 'minecraft:smooth_stone',
    pillar: 'minecraft:oxidized_cut_copper',
    roofTile: 'minecraft:oxidized_cut_copper',
    roofTrim: 'minecraft:redstone_block',
    floorMain: 'minecraft:deepslate_tiles',
    floorAlt: 'minecraft:spruce_planks',
    glass: 'minecraft:orange_stained_glass',
    carpet: 'minecraft:red_carpet',
  },
};

function voxelKey(x: number, y: number, z: number): string {
  return `${x},${y},${z}`;
}

export function blockToVisualKey(block: string): string {
  const base = block.replace('minecraft:', '').split('[')[0];
  return base;
}

function getBlockShape(block: string): { scale?: [number, number, number]; offset?: [number, number, number] } {
  const base = block.replace('minecraft:', '').split('[')[0];
  if (base === 'redstone_wire') return { scale: [0.92, 0.08, 0.92], offset: [0, -0.46, 0] };
  if (base === 'red_carpet' || base === 'black_carpet') return { scale: [1, 0.07, 1], offset: [0, -0.465, 0] };
  if (base === 'stone_pressure_plate') return { scale: [0.85, 0.08, 0.85], offset: [0, -0.46, 0] };
  if (base === 'iron_trapdoor' || base === 'spruce_trapdoor') {
    const isTop = block.includes('half=top');
    return { scale: [1, 0.19, 1], offset: [0, isTop ? 0.405 : -0.405, 0] };
  }
  if (base === 'repeater' || base === 'comparator') return { scale: [0.98, 0.18, 0.98], offset: [0, -0.41, 0] };
  if (base === 'redstone_torch') return { scale: [0.16, 0.62, 0.16], offset: [0, -0.19, 0] };
  if (base === 'lightning_rod') return { scale: [0.22, 1.0, 0.22], offset: [0, 0, 0] };
  if (base === 'iron_bars') return { scale: [0.2, 1.0, 0.2], offset: [0, 0, 0] };
  if (base === 'lantern' || base === 'soul_lantern') return { scale: [0.44, 0.6, 0.44], offset: [0, block.includes('hanging=true') ? 0.18 : -0.2, 0] };
  if (base === 'deepslate_tile_slab' || base === 'smooth_quartz_slab') {
    const isTop = block.includes('type=top');
    return { scale: [1, 0.5, 1], offset: [0, isTop ? 0.25 : -0.25, 0] };
  }
  if (base === 'campfire') return { scale: [0.95, 0.45, 0.95], offset: [0, -0.275, 0] };
  if (base === 'chest') return { scale: [0.875, 0.875, 0.875], offset: [0, -0.0625, 0] };
  if (base === 'lectern') return { scale: [0.75, 0.92, 0.75], offset: [0, -0.04, 0] };
  if (base === 'lever') return { scale: [0.28, 0.52, 0.28], offset: [0, -0.15, 0] };
  return {};
}

const REDSTONE_BLOCK_TYPES = new Set([
  'redstone_block',
  'redstone_wire',
  'redstone_torch',
  'redstone_lamp',
  'repeater',
  'comparator',
  'sticky_piston',
  'iron_trapdoor',
  'stone_pressure_plate',
  'lever',
  'lectern',
  'observer',
]);

const STRUCTURAL_TYPES = new Set([
  'polished_deepslate',
  'deepslate_tiles',
  'deepslate_bricks',
  'polished_blackstone',
  'polished_blackstone_bricks',
  'blackstone',
  'smooth_quartz',
  'quartz_pillar',
  'quartz_block',
  'smooth_stone',
  'dark_oak_planks',
  'spruce_planks',
  'crimson_planks',
  'obsidian',
  'waxed_copper_block',
  'waxed_cut_copper',
  'oxidized_cut_copper',
  'bookshelf',
  'chiseled_bookshelf',
  'stone_bricks',
  'grass_block',
  'oak_leaves',
  'deepslate_tile_slab',
  'smooth_quartz_slab',
  'red_stained_glass',
  'orange_stained_glass',
  'tinted_glass',
]);

function inferLayer(y: number, x: number, z: number): BlockLayer {
  if (Math.abs(x) > 12 || z < -10 || z > 10) {
    if (y <= 2) return 'grounds';
  }
  if (y < 0) return 'basement';
  if (y <= 5) return 'ground';
  if (y <= 11) return 'second';
  return 'roof';
}

export function buildMansionBlueprint(config: MansionConfig): MansionBlueprint {
  const pal = MANSION_PALETTES[config.palette];
  const map = new Map<string, Voxel>();

  const set = (
    x: number,
    y: number,
    z: number,
    block: string,
    opts?: { layer?: BlockLayer; mechanismId?: MechanismId; forceRedstone?: boolean; forceStructural?: boolean }
  ) => {
    const key = voxelKey(x, y, z);
    if (block === 'minecraft:air') {
      map.delete(key);
      return;
    }
    const visualKey = blockToVisualKey(block);
    const { scale, offset } = getBlockShape(block);
    const layer = opts?.layer ?? inferLayer(y, x, z);
    const isRedstone = opts?.forceRedstone ?? (REDSTONE_BLOCK_TYPES.has(visualKey) || Boolean(opts?.mechanismId));
    const isStructural = opts?.forceStructural ?? (!isRedstone && STRUCTURAL_TYPES.has(visualKey));

    map.set(key, {
      x,
      y,
      z,
      block,
      layer,
      visualKey,
      mechanismId: opts?.mechanismId,
      isRedstone,
      isStructural,
      scale,
      offset,
    });
  };

  const fill = (
    x1: number,
    y1: number,
    z1: number,
    x2: number,
    y2: number,
    z2: number,
    block: string,
    opts?: { layer?: BlockLayer; mechanismId?: MechanismId; forceRedstone?: boolean; forceStructural?: boolean }
  ) => {
    const ax = Math.min(x1, x2), bx = Math.max(x1, x2);
    const ay = Math.min(y1, y2), by = Math.max(y1, y2);
    const az = Math.min(z1, z2), bz = Math.max(z1, z2);
    for (let x = ax; x <= bx; x++) {
      for (let y = ay; y <= by; y++) {
        for (let z = az; z <= bz; z++) {
          set(x, y, z, block, opts);
        }
      }
    }
  };

  const clear = (x1: number, y1: number, z1: number, x2: number, y2: number, z2: number) => {
    fill(x1, y1, z1, x2, y2, z2, 'minecraft:air');
  };

  // =========================================================================
  // 1. SURROUNDING GROUNDS & LANDSCAPING (y = -1..2)
  // =========================================================================
  if (config.includeGrounds) {
    fill(-16, -1, -13, 16, -1, 15, 'minecraft:grass_block', { layer: 'grounds' });
    // Courtyard gravel/stone grand walk
    fill(-3, -1, 10, 3, -1, 15, 'minecraft:stone_bricks', { layer: 'grounds' });
    fill(-2, -1, 10, 2, -1, 15, 'minecraft:smooth_stone', { layer: 'grounds' });
    // Perimeter stone border path around mansion
    fill(-14, -1, -11, 14, -1, 11, 'minecraft:stone_bricks', { layer: 'grounds' });
    // Trimmed hedges along flanks
    fill(-15, 0, -11, -15, 1, 10, 'minecraft:oak_leaves[persistent=true]', { layer: 'grounds' });
    fill(15, 0, -11, 15, 1, 10, 'minecraft:oak_leaves[persistent=true]', { layer: 'grounds' });
    fill(-15, 0, -12, 15, 1, -12, 'minecraft:oak_leaves[persistent=true]', { layer: 'grounds' });
    // Front low hedges with entrance opening
    fill(-15, 0, 14, -5, 0, 14, 'minecraft:oak_leaves[persistent=true]', { layer: 'grounds' });
    fill(5, 0, 14, 15, 0, 14, 'minecraft:oak_leaves[persistent=true]', { layer: 'grounds' });

    // Front gate redstone lantern pillars
    for (const px of [-4, 4]) {
      set(px, 0, 14, pal.secondaryWall, { layer: 'grounds' });
      set(px, 1, 14, pal.primaryWall, { layer: 'grounds', forceRedstone: true });
      set(px, 2, 14, 'minecraft:redstone_lamp[lit=true]', { layer: 'grounds', forceRedstone: true });
      set(px, 3, 14, 'minecraft:deepslate_tile_slab[type=bottom]', { layer: 'grounds' });
    }
    // Side garden lanterns
    for (const px of [-14, 14]) {
      for (const pz of [-6, 0, 6]) {
        set(px, 0, pz, pal.secondaryWall, { layer: 'grounds' });
        set(px, 1, pz, 'minecraft:lantern[hanging=false]', { layer: 'grounds' });
      }
    }
  }

  // =========================================================================
  // 2. BASEMENT SUBSTRUCTURE (y = -6..-1)
  // =========================================================================
  // Solid basement shell
  fill(-12, -6, -10, 12, -1, 10, 'minecraft:polished_deepslate', { layer: 'basement' });

  // Basement Main Chamber: Redstone Logic Core (East side: x=2..10, z=-7..6)
  clear(2, -5, -7, 10, -2, 6);
  fill(2, -6, -7, 10, -6, 6, 'minecraft:polished_blackstone', { layer: 'basement' });
  // Ceiling lighting in logic core
  for (const lx of [4, 8]) {
    for (const lz of [-4, 0, 4]) {
      set(lx, -1, lz, 'minecraft:redstone_lamp[lit=true]', { layer: 'basement', forceRedstone: true });
    }
  }
  // Raised redstone bus channels running north-south & east-west
  fill(4, -5, -5, 4, -5, 4, 'minecraft:redstone_block', { layer: 'basement', forceRedstone: true });
  fill(4, -4, -5, 4, -4, 4, 'minecraft:redstone_wire', { layer: 'basement', forceRedstone: true });
  fill(7, -5, -5, 7, -5, 4, 'minecraft:polished_deepslate', { layer: 'basement' });
  for (let z = -4; z <= 4; z++) {
    set(7, -4, z, z % 2 === 0 ? 'minecraft:repeater[facing=north,delay=2]' : 'minecraft:redstone_wire', {
      layer: 'basement',
      forceRedstone: true,
    });
  }
  // Cross bus linking trap pit and vault
  fill(-5, -5, 0, 9, -5, 0, 'minecraft:redstone_wire', { layer: 'basement', forceRedstone: true });
  set(5, -4, 0, 'minecraft:comparator[facing=west]', { layer: 'basement', forceRedstone: true });
  set(9, -4, -6, 'minecraft:redstone_torch[lit=true]', { layer: 'basement', forceRedstone: true });
  set(9, -4, 5, 'minecraft:redstone_torch[lit=true]', { layer: 'basement', forceRedstone: true });
  // Piston test bank on east wall of core
  for (const pz of [-3, -1, 1, 3]) {
    set(10, -4, pz, 'minecraft:sticky_piston[facing=west]', { layer: 'basement', forceRedstone: true });
    set(9, -4, pz, 'minecraft:redstone_lamp[lit=true]', { layer: 'basement', forceRedstone: true });
  }

  // Obsidian Vault Chamber (Northwest basement: x=-10..-3, z=-8..-2)
  fill(-11, -6, -9, -2, -1, -1, 'minecraft:obsidian', { layer: 'basement' });
  clear(-10, -5, -8, -3, -2, -2);
  fill(-10, -6, -8, -3, -6, -2, 'minecraft:obsidian', { layer: 'basement' });
  // Vault hallway linking Logic Core (east) and Vault (west)
  clear(-2, -5, -5, 2, -3, -4);
  // Vault lighting
  set(-6, -1, -5, 'minecraft:sea_lantern', { layer: 'basement' });
  set(-9, -1, -7, 'minecraft:redstone_lamp[lit=true]', { layer: 'basement', forceRedstone: true });
  set(-4, -1, -7, 'minecraft:redstone_lamp[lit=true]', { layer: 'basement', forceRedstone: true });
  // Vault treasures
  if (config.includeTreasures) {
    set(-9, -5, -7, 'minecraft:diamond_block', { layer: 'basement' });
    set(-8, -5, -7, 'minecraft:gold_block', { layer: 'basement' });
    set(-7, -5, -7, 'minecraft:emerald_block', { layer: 'basement' });
    set(-6, -5, -7, 'minecraft:chest[facing=south]', { layer: 'basement' });
    set(-5, -5, -7, 'minecraft:emerald_block', { layer: 'basement' });
    set(-4, -5, -7, 'minecraft:gold_block', { layer: 'basement' });
    set(-3, -5, -7, 'minecraft:diamond_block', { layer: 'basement' });
    // Redstone block accents on vault floor
    fill(-8, -6, -5, -5, -6, -4, 'minecraft:crying_obsidian', { layer: 'basement' });
  }
  // Vault Door mechanism (x=-2, y=-5..-3, z=-5..-4)
  fill(-2, -5, -5, -2, -3, -4, 'minecraft:iron_block', {
    layer: 'basement',
    mechanismId: 'vault_door',
    forceRedstone: true,
  });
  // Flanking sticky piston visuals for vault door
  for (let py = -5; py <= -3; py++) {
    set(-2, py, -6, 'minecraft:sticky_piston[facing=south]', { layer: 'basement', forceRedstone: true });
  }

  // Trap Pit Catch Chamber (Southwest basement directly under Foyer Trap Door: x=-9..-5, z=2..6)
  clear(-9, -5, 2, -5, -1, 6);
  // Floor beneath trap pit depends on TrapFloorMode
  const trapFloorBlock =
    config.trapFloor === 'magma'
      ? 'minecraft:magma_block'
      : config.trapFloor === 'slime'
        ? 'minecraft:slime_block'
        : 'minecraft:obsidian';
  fill(-9, -6, 2, -5, -6, 6, trapFloorBlock, { layer: 'basement' });
  if (config.trapFloor === 'magma') {
    set(-7, -5, 4, 'minecraft:soul_lantern[hanging=false]', { layer: 'basement' });
  }
  // Escape corridor from Trap Pit east to Logic Core
  clear(-5, -5, 3, 2, -3, 5);
  set(-1, -5, 4, 'minecraft:iron_bars', { layer: 'basement' });
  set(-4, -4, 2, 'minecraft:redstone_torch[lit=true]', { layer: 'basement', forceRedstone: true });

  // Hidden spiral shaft connecting Secret Library Passage down to Logic Core (x=9, z=-6..-5)
  clear(8, -5, -7, 10, -1, -5);
  // Stepping blocks going down
  set(10, -5, -5, 'minecraft:polished_deepslate', { layer: 'basement' });
  set(10, -4, -6, 'minecraft:polished_deepslate', { layer: 'basement' });
  set(9, -3, -7, 'minecraft:polished_deepslate', { layer: 'basement' });
  set(8, -2, -6, 'minecraft:polished_deepslate', { layer: 'basement' });
  set(8, -1, -5, 'minecraft:polished_deepslate', { layer: 'basement' });

  // Secret rear tunnel from Fireplace down to Vault corridor (x=-1..1, z=-9..-8, y=-5..-1)
  clear(-1, -5, -9, 1, -1, -8);
  set(0, -4, -8, 'minecraft:polished_deepslate', { layer: 'basement' });
  set(0, -2, -8, 'minecraft:polished_deepslate', { layer: 'basement' });

  // =========================================================================
  // 3. GROUND FLOOR (y = 0..5)
  // =========================================================================
  // Floor slab (y = 0) with decorative checkerboard in Grand Foyer
  for (let x = -12; x <= 12; x++) {
    for (let z = -10; z <= 10; z++) {
      // Leave open shaft directly above trap pit (covered by trapdoors below)
      if (x >= -8 && x <= -6 && z >= 3 && z <= 5) continue;
      // Leave secret library stair shaft open
      if (x >= 8 && x <= 10 && z >= -6 && z <= -5) continue;
      // Checkerboard center foyer
      const isAlt = (Math.abs(x) + Math.abs(z)) % 2 === 0;
      const isTrimBorder = Math.abs(x) >= 11 || Math.abs(z) >= 9;
      set(x, 0, z, isTrimBorder ? pal.secondaryWall : isAlt ? pal.floorMain : pal.floorAlt, {
        layer: 'ground',
      });
    }
  }
  // Red carpet runner from front entry gate to fireplace
  fill(-1, 1, -7, 1, 1, 8, pal.carpet, { layer: 'ground' });
  // Carpet frame trim
  fill(-2, 0, -7, -2, 0, 8, 'minecraft:redstone_block', { layer: 'ground', forceRedstone: true });
  fill(2, 0, -7, 2, 0, 8, 'minecraft:redstone_block', { layer: 'ground', forceRedstone: true });

  // Outer perimeter walls (y = 1..5)
  // South (front) wall z = 9
  fill(-12, 1, 9, 12, 5, 9, pal.primaryWall, { layer: 'ground' });
  // North (back) wall z = -9
  fill(-12, 1, -9, 12, 5, -9, pal.primaryWall, { layer: 'ground' });
  // West wall x = -12
  fill(-12, 1, -9, -12, 5, 9, pal.primaryWall, { layer: 'ground' });
  // East wall x = 12
  fill(12, 1, -9, 12, 5, 9, pal.primaryWall, { layer: 'ground' });

  // Corner quartz pilasters & heavy structural framing
  for (const cx of [-12, -6, 6, 12]) {
    fill(cx, 0, 9, cx, 5, 9, pal.pillar, { layer: 'ground' });
    fill(cx, 0, -9, cx, 5, -9, pal.pillar, { layer: 'ground' });
  }
  for (const cz of [-9, -3, 3, 9]) {
    fill(-12, 0, cz, -12, 5, cz, pal.pillar, { layer: 'ground' });
    fill(12, 0, cz, 12, 5, cz, pal.pillar, { layer: 'ground' });
  }
  // Baseboard plinth & top cornice band
  for (let x = -12; x <= 12; x++) {
    set(x, 1, 9, pal.secondaryWall, { layer: 'ground' });
    set(x, 5, 9, pal.trim, { layer: 'ground' });
    set(x, 1, -9, pal.secondaryWall, { layer: 'ground' });
    set(x, 5, -9, pal.trim, { layer: 'ground' });
  }
  for (let z = -9; z <= 9; z++) {
    set(-12, 1, z, pal.secondaryWall, { layer: 'ground' });
    set(-12, 5, z, pal.trim, { layer: 'ground' });
    set(12, 1, z, pal.secondaryWall, { layer: 'ground' });
    set(12, 5, z, pal.trim, { layer: 'ground' });
  }

  // Grand Ground Floor Windows
  for (const wx of [-10, -9, -8, 8, 9, 10]) {
    fill(wx, 2, 9, wx, 4, 9, pal.glass, { layer: 'ground' });
    fill(wx, 2, -9, wx, 4, -9, pal.glass, { layer: 'ground' });
  }
  for (const wz of [-7, -6, -5, -1, 0, 1, 5, 6, 7]) {
    fill(-12, 2, wz, -12, 4, wz, pal.glass, { layer: 'ground' });
    fill(12, 2, wz, 12, 4, wz, pal.glass, { layer: 'ground' });
  }

  // Front Portico & Steps (z = 10..13)
  fill(-4, 0, 10, 4, 0, 12, pal.floorMain, { layer: 'ground' });
  fill(-4, 0, 13, 4, 0, 13, pal.trim, { layer: 'ground' });
  for (const px of [-4, -2, 2, 4]) {
    fill(px, 1, 12, px, 4, 12, pal.pillar, { layer: 'ground' });
  }
  fill(-5, 5, 10, 5, 5, 13, pal.secondaryWall, { layer: 'ground' });
  fill(-5, 6, 10, 5, 6, 13, pal.roofTrim, { layer: 'second' });
  set(0, 4, 11, 'minecraft:redstone_lamp[lit=true]', { layer: 'ground', forceRedstone: true });

  // Grand 3x3 Automatic Entry Gate (x=-1..1, y=1..3, z=9)
  clear(-1, 1, 9, 1, 3, 9);
  fill(-2, 1, 9, -2, 4, 9, pal.secondaryWall, { layer: 'ground' });
  fill(2, 1, 9, 2, 4, 9, pal.secondaryWall, { layer: 'ground' });
  fill(-2, 4, 9, 2, 4, 9, pal.secondaryWall, { layer: 'ground' });
  set(0, 4, 9, 'minecraft:redstone_lamp[lit=true]', { layer: 'ground', forceRedstone: true });
  // Animated gate blocks
  fill(-1, 1, 9, 1, 3, 9, 'minecraft:redstone_block', {
    layer: 'ground',
    mechanismId: 'entry_gate',
    forceRedstone: true,
  });
  // Flanking sticky piston visuals behind gate
  for (let py = 1; py <= 3; py++) {
    set(-3, py, 8, 'minecraft:sticky_piston[facing=east]', { layer: 'ground', forceRedstone: true });
    set(3, py, 8, 'minecraft:sticky_piston[facing=west]', { layer: 'ground', forceRedstone: true });
  }
  // Pressure plates outside and inside entry gate
  set(0, 1, 11, 'minecraft:stone_pressure_plate', { layer: 'ground', forceRedstone: true });
  set(0, 1, 7, 'minecraft:stone_pressure_plate', { layer: 'ground', forceRedstone: true });

  // Grand Foyer Trap Door Pit (West wing: x=-8..-6, z=3..5, y=0)
  for (let tx = -8; tx <= -6; tx++) {
    for (let tz = 3; tz <= 5; tz++) {
      set(tx, 0, tz, 'minecraft:iron_trapdoor[facing=north,half=top,open=false]', {
        layer: 'ground',
        mechanismId: 'trap_foyer',
        forceRedstone: true,
      });
    }
  }
  // Tempting bait pedestal behind the trap door!
  set(-7, 1, 1, pal.secondaryWall, { layer: 'ground' });
  set(-7, 2, 1, 'minecraft:gold_block', { layer: 'ground' });
  set(-7, 1, 6, 'minecraft:stone_pressure_plate', { layer: 'ground', forceRedstone: true });
  // Visible redstone wiring border around trap door
  fill(-9, 1, 2, -5, 1, 2, 'minecraft:redstone_wire', { layer: 'ground', forceRedstone: true });

  // Library Wing & Secret Bookshelf Passage (East wing: x=6..11, z=-8..-2)
  // Partition wall separating foyer and secret library stair landing
  fill(6, 1, -8, 6, 4, -4, 'minecraft:bookshelf', { layer: 'ground' });
  fill(6, 1, -3, 6, 4, -2, 'minecraft:chiseled_bookshelf', { layer: 'ground' });
  fill(7, 1, -4, 11, 4, -4, 'minecraft:bookshelf', { layer: 'ground' });
  fill(7, 1, -8, 11, 1, -8, 'minecraft:bookshelf', { layer: 'ground' });
  fill(7, 2, -8, 11, 3, -8, 'minecraft:bookshelf', { layer: 'ground' });
  // Clear secret reading nook behind bookshelf
  clear(7, 1, -7, 11, 4, -5);
  set(11, 1, -7, 'minecraft:lectern[facing=west]', { layer: 'ground', forceRedstone: true });
  set(7, 2, -6, 'minecraft:redstone_lamp[lit=true]', { layer: 'ground', forceRedstone: true });
  // Concealed sliding bookshelf door (x=8..9, y=1..3, z=-4)
  fill(8, 1, -4, 9, 3, -4, 'minecraft:bookshelf', {
    layer: 'ground',
    mechanismId: 'secret_library',
    forceRedstone: true,
  });
  // Hidden lever trigger right beside the bookshelf
  set(10, 2, -3, 'minecraft:lever[face=wall,facing=south]', { layer: 'ground', forceRedstone: true });
  // Sticky pistons driving the sliding bookshelf
  set(10, 2, -4, 'minecraft:sticky_piston[facing=west]', { layer: 'ground', forceRedstone: true });

  // North Grand Fireplace & Hidden Hearth Passage (x=-3..3, z=-9..-7)
  fill(-3, 1, -8, 3, 5, -8, pal.secondaryWall, { layer: 'ground' });
  clear(-1, 1, -8, 1, 3, -8);
  // Hearth campfires
  fill(-1, 1, -8, 1, 1, -8, 'minecraft:campfire[lit=true]', { layer: 'ground' });
  set(-2, 2, -8, 'minecraft:iron_bars', { layer: 'ground' });
  set(2, 2, -8, 'minecraft:iron_bars', { layer: 'ground' });
  // Secret sliding backplate on north wall (x=-1..1, y=1..3, z=-9)
  fill(-1, 1, -9, 1, 3, -9, 'minecraft:polished_blackstone_bricks', {
    layer: 'ground',
    mechanismId: 'secret_fireplace',
    forceRedstone: true,
  });
  set(2, 2, -7, 'minecraft:lever[face=wall,facing=south]', { layer: 'ground', forceRedstone: true });

  // Redstone Control Console (West wall alcove)
  set(-10, 1, -2, 'minecraft:lectern[facing=east]', { layer: 'ground', forceRedstone: true });
  set(-10, 1, -3, 'minecraft:redstone_block', { layer: 'ground', forceRedstone: true });
  set(-10, 2, -3, 'minecraft:redstone_lamp[lit=true]', { layer: 'ground', forceRedstone: true });
  set(-10, 1, -1, 'minecraft:chest[facing=east]', { layer: 'ground' });

  // Interior Foyer Grand Chandelier (hanging from y=5 to y=11 atrium void)
  set(0, 9, 0, 'minecraft:iron_bars', { layer: 'second' });
  set(0, 8, 0, 'minecraft:iron_bars', { layer: 'second' });
  set(0, 7, 0, 'minecraft:redstone_block', { layer: 'second', forceRedstone: true });
  for (const [dx, dz] of [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ]) {
    set(dx, 7, dz, 'minecraft:redstone_lamp[lit=true]', { layer: 'second', forceRedstone: true });
  }

  // Ground-to-Second Floor Staircase (East foyer side: x=4..5, z=0..5)
  for (let i = 0; i < 6; i++) {
    fill(4, i + 1, 5 - i, 5, i + 1, 5 - i, 'minecraft:dark_oak_planks', { layer: i < 5 ? 'ground' : 'second' });
  }

  // =========================================================================
  // 4. SECOND FLOOR (y = 6..11)
  // =========================================================================
  // Floor deck with grand central atrium opening (x=-3..3, z=-2..2)
  for (let x = -12; x <= 12; x++) {
    for (let z = -9; z <= 9; z++) {
      // Atrium opening
      if (x >= -3 && x <= 3 && z >= -2 && z <= 2) continue;
      // Stairwell clearance
      if (x >= 4 && x <= 5 && z >= 1 && z <= 5) continue;
      // Balcony Trap Door bridge cutout (x=-1..1, z=3..4)
      if (x >= -1 && x <= 1 && z >= 3 && z <= 4) continue;
      const isBorder = Math.abs(x) >= 11 || Math.abs(z) >= 8;
      set(x, 6, z, isBorder ? pal.secondaryWall : 'minecraft:dark_oak_planks', { layer: 'second' });
    }
  }
  // Balcony Atrium Railing
  for (let x = -3; x <= 3; x++) {
    set(x, 7, -3, 'minecraft:iron_bars', { layer: 'second' });
    if (x < -1 || x > 1) set(x, 7, 3, 'minecraft:iron_bars', { layer: 'second' });
  }
  for (let z = -2; z <= 2; z++) {
    set(-4, 7, z, 'minecraft:iron_bars', { layer: 'second' });
    set(4, 7, z, 'minecraft:iron_bars', { layer: 'second' });
  }

  // Balcony Automated Trap Door Bridge (x=-1..1, z=3..4, y=6)
  for (let bx = -1; bx <= 1; bx++) {
    for (let bz = 3; bz <= 4; bz++) {
      set(bx, 6, bz, 'minecraft:iron_trapdoor[facing=north,half=top,open=false]', {
        layer: 'second',
        mechanismId: 'trap_balcony',
        forceRedstone: true,
      });
    }
  }
  set(0, 7, 5, 'minecraft:stone_pressure_plate', { layer: 'second', forceRedstone: true });

  // Second Floor Exterior Walls (y = 7..11)
  fill(-12, 7, 9, 12, 11, 9, pal.primaryWall, { layer: 'second' });
  fill(-12, 7, -9, 12, 11, -9, pal.primaryWall, { layer: 'second' });
  fill(-12, 7, -9, -12, 11, 9, pal.primaryWall, { layer: 'second' });
  fill(12, 7, -9, 12, 11, 9, pal.primaryWall, { layer: 'second' });
  // Pillars & cornice trim
  for (const cx of [-12, -6, 6, 12]) {
    fill(cx, 6, 9, cx, 11, 9, pal.pillar, { layer: 'second' });
    fill(cx, 6, -9, cx, 11, -9, pal.pillar, { layer: 'second' });
  }
  for (const cz of [-9, -3, 3, 9]) {
    fill(-12, 6, cz, -12, 11, cz, pal.pillar, { layer: 'second' });
    fill(12, 6, cz, 12, 11, cz, pal.pillar, { layer: 'second' });
  }
  for (let x = -12; x <= 12; x++) {
    set(x, 11, 9, pal.trim, { layer: 'second' });
    set(x, 11, -9, pal.trim, { layer: 'second' });
  }
  for (let z = -9; z <= 9; z++) {
    set(-12, 11, z, pal.trim, { layer: 'second' });
    set(12, 11, z, pal.trim, { layer: 'second' });
  }

  // Second Floor Grand Windows
  for (const wx of [-10, -9, -8, -3, -2, -1, 0, 1, 2, 3, 8, 9, 10]) {
    fill(wx, 8, 9, wx, 10, 9, pal.glass, { layer: 'second' });
    fill(wx, 8, -9, wx, 10, -9, pal.glass, { layer: 'second' });
  }
  for (const wz of [-7, -6, -5, -1, 0, 1, 5, 6, 7]) {
    fill(-12, 8, wz, -12, 10, wz, pal.glass, { layer: 'second' });
    fill(12, 8, wz, 12, 10, wz, pal.glass, { layer: 'second' });
  }

  // Second Floor Secret Gallery Treasury (West wing: x=-11..-7, z=-8..-2)
  fill(-7, 7, -8, -7, 10, -1, pal.secondaryWall, { layer: 'second' });
  fill(-11, 7, -1, -7, 10, -1, pal.secondaryWall, { layer: 'second' });
  // Hidden sliding piston door inside gallery wall (x=-7, y=7..9, z=-4..-3)
  fill(-7, 7, -4, -7, 9, -3, 'minecraft:smooth_quartz', {
    layer: 'second',
    mechanismId: 'secret_gallery',
    forceRedstone: true,
  });
  set(-6, 8, -2, 'minecraft:lever[face=wall,facing=east]', { layer: 'second', forceRedstone: true });
  set(-7, 8, -5, 'minecraft:sticky_piston[facing=south]', { layer: 'second', forceRedstone: true });
  // Hidden treasury contents
  if (config.includeTreasures) {
    set(-10, 7, -6, 'minecraft:emerald_block', { layer: 'second' });
    set(-9, 7, -6, 'minecraft:diamond_block', { layer: 'second' });
    set(-10, 7, -5, 'minecraft:chest[facing=east]', { layer: 'second' });
    set(-9, 7, -4, 'minecraft:redstone_lamp[lit=true]', { layer: 'second', forceRedstone: true });
  }

  // Interior corner lamps on second floor
  for (const [lx, lz] of [
    [-10, 7],
    [10, 7],
    [10, -7],
    [-10, -7],
  ]) {
    set(lx, 7, lz, pal.secondaryWall, { layer: 'second' });
    set(lx, 8, lz, 'minecraft:redstone_lamp[lit=true]', { layer: 'second', forceRedstone: true });
  }

  // =========================================================================
  // 5. MANSARD ROOF, CORNER TURRETS & CENTRAL REDSTONE SPIRE (y = 12..20)
  // =========================================================================
  // Outer overhanging eave slab at y = 12
  fill(-13, 12, -10, 13, 12, 10, pal.roofTrim, { layer: 'roof' });
  fill(-12, 12, -9, 12, 12, 9, pal.roofTile, { layer: 'roof' });

  // Central Skylight opening above atrium
  fill(-3, 12, -2, 3, 12, 2, 'minecraft:tinted_glass', { layer: 'roof' });

  // Stepped mansard roof tiers (y = 13..14)
  fill(-11, 13, -8, 11, 13, 8, pal.roofTile, { layer: 'roof' });
  fill(-10, 13, -7, 10, 13, 7, 'minecraft:air', { layer: 'roof' });
  fill(-10, 14, -7, 10, 14, 7, pal.roofTile, { layer: 'roof' });
  fill(-9, 14, -6, 9, 14, 6, pal.secondaryWall, { layer: 'roof' });

  // Redstone inlay circuit lines across the roof terrace
  for (let x = -8; x <= 8; x++) {
    set(x, 14, 0, 'minecraft:redstone_block', { layer: 'roof', forceRedstone: true });
  }
  for (let z = -5; z <= 5; z++) {
    set(0, 14, z, 'minecraft:redstone_block', { layer: 'roof', forceRedstone: true });
  }

  // Front & back gable dormers
  for (const dz of [-8, 8]) {
    fill(-2, 13, dz, 2, 15, dz, pal.secondaryWall, { layer: 'roof' });
    fill(-1, 13, dz, 1, 14, dz, 'minecraft:redstone_lamp[lit=true]', { layer: 'roof', forceRedstone: true });
    fill(-2, 15, dz, 2, 15, dz, pal.roofTrim, { layer: 'roof' });
    set(0, 16, dz, pal.roofTrim, { layer: 'roof' });
  }

  // Four Corner Turrets with Lightning Rods
  for (const [tx, tz] of [
    [-12, -9],
    [12, -9],
    [-12, 9],
    [12, 9],
  ]) {
    fill(tx - 1, 12, tz - 1, tx + 1, 14, tz + 1, pal.secondaryWall, { layer: 'roof' });
    set(tx, 14, tz, 'minecraft:redstone_lamp[lit=true]', { layer: 'roof', forceRedstone: true });
    fill(tx - 1, 15, tz - 1, tx + 1, 15, tz + 1, pal.roofTrim, { layer: 'roof' });
    set(tx, 16, tz, pal.primaryWall, { layer: 'roof', forceRedstone: true });
    set(tx, 17, tz, 'minecraft:lightning_rod', { layer: 'roof' });
  }

  // Central Redstone Beacon Spire (x=-3..3, z=-3..3, y=15..20)
  fill(-3, 15, -3, 3, 15, 3, pal.trim, { layer: 'roof' });
  fill(-2, 16, -2, 2, 18, 2, pal.secondaryWall, { layer: 'roof' });
  clear(-1, 16, -1, 1, 17, 1);
  // Central glowing redstone beacon core
  set(0, 16, 0, 'minecraft:redstone_block', { layer: 'roof', forceRedstone: true });
  set(0, 17, 0, 'minecraft:redstone_lamp[lit=true]', { layer: 'roof', forceRedstone: true });
  // Glowing clock windows on all 4 sides of spire
  for (const [wx, wz] of [
    [0, 2],
    [0, -2],
    [2, 0],
    [-2, 0],
  ]) {
    fill(wx, 16, wz, wx, 17, wz, 'minecraft:redstone_lamp[lit=true]', { layer: 'roof', forceRedstone: true });
  }
  fill(-3, 19, -3, 3, 19, 3, pal.roofTrim, { layer: 'roof' });
  fill(-2, 20, -2, 2, 20, 2, pal.roofTile, { layer: 'roof' });
  fill(-1, 21, -1, 1, 21, 1, pal.primaryWall, { layer: 'roof', forceRedstone: true });
  set(0, 22, 0, 'minecraft:lightning_rod', { layer: 'roof' });

  // Chimney Stack (North Fireplace shaft rising cleanly through roof)
  fill(-1, 6, -9, 1, 16, -9, pal.secondaryWall, { layer: 'roof' });
  set(0, 16, -9, 'minecraft:campfire[lit=true]', { layer: 'roof' });
  set(0, 17, -9, 'minecraft:iron_bars', { layer: 'roof' });

  // =========================================================================
  // 6. MECHANISM SPECIFICATIONS (Shared between 3D animations & .mcfunction!)
  // =========================================================================
  const mechanisms: MechanismSpec[] = [
    {
      id: 'entry_gate',
      name: 'Grand 3×3 Entry Gate',
      category: 'security_gate',
      floor: 'ground',
      shortDesc: 'Automated redstone front gate',
      details: 'Splits open when a player approaches the stone pressure plates outside or inside the portico.',
      activation: 'Auto-proximity (3.5 blocks) or manual command',
      region: { x1: -1, y1: 1, z1: 9, x2: 1, y2: 3, z2: 9 },
      sensorPos: [0, 2, 10],
      sensorRadius: 3.8,
      closedBlock: 'minecraft:redstone_block',
      openBlock: 'minecraft:air',
      animationType: 'split_x',
      animationOffset: [2.8, 0, 0],
      cameraPos: [7, 6, 22],
      cameraTarget: [0, 2.5, 9],
      openCommand: 'function redstone_mansion:mechanisms/entry_gate_open',
      closeCommand: 'function redstone_mansion:mechanisms/entry_gate_close',
      autoCloseTicks: 60,
    },
    {
      id: 'trap_foyer',
      name: 'Foyer Pit Trap Door',
      category: 'trap_door',
      floor: 'ground',
      shortDesc: '3×3 floor drop to basement pit',
      details:
        config.trapFloor === 'magma'
          ? 'Hidden iron trapdoors snap open over a magma hazard pit directly before the decoy gold pedestal.'
          : 'Hidden iron trapdoors snap open, dropping intruders onto a cushioned slime floor inside the basement.',
      activation: 'Stepping on sensor plate / intruder zone',
      region: { x1: -8, y1: 0, z1: 3, x2: -6, y2: 0, z2: 5 },
      sensorPos: [-7, 1, 4],
      sensorRadius: 2.2,
      closedBlock: 'minecraft:iron_trapdoor[facing=north,half=top,open=false]',
      openBlock: 'minecraft:iron_trapdoor[facing=north,half=top,open=true]',
      animationType: 'trapdoor_drop',
      animationOffset: [0, -0.5, 0],
      cameraPos: [-14, 11, 14],
      cameraTarget: [-7, 0.5, 4],
      openCommand: 'function redstone_mansion:mechanisms/trap_foyer_open',
      closeCommand: 'function redstone_mansion:mechanisms/trap_foyer_close',
      autoCloseTicks: 80,
    },
    {
      id: 'secret_library',
      name: 'Sliding Bookshelf Passage',
      category: 'secret_passage',
      floor: 'ground',
      shortDesc: 'East library wall to secret stairs',
      details: 'A 2×3 section of bookshelves glides aside smoothly to reveal the hidden staircase down to the Basement Redstone Core.',
      activation: 'Library wall lever or proximity sensor',
      region: { x1: 8, y1: 1, z1: -4, x2: 9, y2: 3, z2: -4 },
      sensorPos: [9, 2, -2],
      sensorRadius: 2.5,
      closedBlock: 'minecraft:bookshelf',
      openBlock: 'minecraft:air',
      animationType: 'slide_x',
      animationOffset: [-2.2, 0, 0],
      cameraPos: [14, 8, 5],
      cameraTarget: [8.5, 2, -4],
      openCommand: 'function redstone_mansion:mechanisms/secret_library_open',
      closeCommand: 'function redstone_mansion:mechanisms/secret_library_close',
      autoCloseTicks: 100,
    },
    {
      id: 'secret_fireplace',
      name: 'Hidden Hearth Passage',
      category: 'secret_passage',
      floor: 'ground',
      shortDesc: 'Retractable fireplace back wall',
      details: 'Rear blackstone masonry behind the campfire hearth slides upward, exposing a vertical escape shaft directly to the Vault.',
      activation: 'Hearth side lever or manual command',
      region: { x1: -1, y1: 1, z1: -9, x2: 1, y2: 3, z2: -9 },
      sensorPos: [0, 2, -6],
      sensorRadius: 2.2,
      closedBlock: 'minecraft:polished_blackstone_bricks',
      openBlock: 'minecraft:air',
      animationType: 'slide_y',
      animationOffset: [0, 2.8, 0],
      cameraPos: [6, 7, -18],
      cameraTarget: [0, 2, -9],
      openCommand: 'function redstone_mansion:mechanisms/secret_fireplace_open',
      closeCommand: 'function redstone_mansion:mechanisms/secret_fireplace_close',
      autoCloseTicks: 100,
    },
    {
      id: 'trap_balcony',
      name: 'Balcony Drop Bridge',
      category: 'trap_door',
      floor: 'second',
      shortDesc: 'Rigged 3×2 upper walkway trap',
      details: 'Iron trapdoors spanning the second-floor mezzanine over the main chandelier atrium collapse open on command or weight trigger.',
      activation: 'Second-floor walkway sensor plate',
      region: { x1: -1, y1: 6, z1: 3, x2: 1, y2: 6, z2: 4 },
      sensorPos: [0, 7, 3.5],
      sensorRadius: 2.0,
      closedBlock: 'minecraft:iron_trapdoor[facing=north,half=top,open=false]',
      openBlock: 'minecraft:iron_trapdoor[facing=north,half=top,open=true]',
      animationType: 'trapdoor_drop',
      animationOffset: [0, -0.5, 0],
      cameraPos: [8, 16, 15],
      cameraTarget: [0, 6.5, 3.5],
      openCommand: 'function redstone_mansion:mechanisms/trap_balcony_open',
      closeCommand: 'function redstone_mansion:mechanisms/trap_balcony_close',
      autoCloseTicks: 60,
    },
    {
      id: 'secret_gallery',
      name: 'Gallery Treasury Door',
      category: 'secret_passage',
      floor: 'second',
      shortDesc: 'Flush quartz piston wall door',
      details: 'Disguised inside the second-floor west gallery wall; retracts sideways to uncover a hidden diamond and emerald cache.',
      activation: 'Upper gallery lever or command menu',
      region: { x1: -7, y1: 7, z1: -4, x2: -7, y2: 9, z2: -3 },
      sensorPos: [-5.5, 8, -3.5],
      sensorRadius: 2.2,
      closedBlock: 'minecraft:smooth_quartz',
      openBlock: 'minecraft:air',
      animationType: 'slide_z',
      animationOffset: [0, 0, -2.0],
      cameraPos: [-1, 16, 8],
      cameraTarget: [-7, 8, -3.5],
      openCommand: 'function redstone_mansion:mechanisms/secret_gallery_open',
      closeCommand: 'function redstone_mansion:mechanisms/secret_gallery_close',
      autoCloseTicks: 100,
    },
    {
      id: 'vault_door',
      name: 'Obsidian Vault Blast Door',
      category: 'security_gate',
      floor: 'basement',
      shortDesc: 'Heavy 2×3 basement iron vault door',
      details: 'Seals the subterranean obsidian treasury chamber filled with diamond, gold, and emerald blocks beneath the mansion.',
      activation: 'Basement Logic Core switch or command',
      region: { x1: -2, y1: -5, z1: -5, x2: -2, y2: -3, z2: -4 },
      sensorPos: [0, -4, -4.5],
      sensorRadius: 2.5,
      closedBlock: 'minecraft:iron_block',
      openBlock: 'minecraft:air',
      animationType: 'slide_y',
      animationOffset: [0, 2.7, 0],
      cameraPos: [6, 1, 4],
      cameraTarget: [-2, -4, -4.5],
      openCommand: 'function redstone_mansion:mechanisms/vault_door_open',
      closeCommand: 'function redstone_mansion:mechanisms/vault_door_close',
      autoCloseTicks: 0,
    },
  ];

  // Final voxel array and bounding stats
  const voxels = Array.from(map.values());
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity, minZ = Infinity, maxZ = -Infinity;
  let redstoneBlocks = 0;

  for (const v of voxels) {
    if (v.x < minX) minX = v.x;
    if (v.x > maxX) maxX = v.x;
    if (v.y < minY) minY = v.y;
    if (v.y > maxY) maxY = v.y;
    if (v.z < minZ) minZ = v.z;
    if (v.z > maxZ) maxZ = v.z;
    if (v.isRedstone) redstoneBlocks++;
  }

  return {
    config,
    voxels,
    voxelMap: map,
    mechanisms,
    bounds: { minX, maxX, minY, maxY, minZ, maxZ },
    stats: {
      totalBlocks: voxels.length,
      redstoneBlocks,
      mechanismsCount: mechanisms.length,
      dimensions: `${maxX - minX + 1} × ${maxY - minY + 1} × ${maxZ - minZ + 1}`,
    },
  };
}
