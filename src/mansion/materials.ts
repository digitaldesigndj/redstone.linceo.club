import * as THREE from 'three';

function hash2d(x: number, y: number, seed: number): number {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) * 1274126177;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function makePixelTexture(
  draw: (ctx: CanvasRenderingContext2D, size: number) => void,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const size = 16;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  draw(ctx, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.anisotropy = Math.min(4, maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}

function shadeHex(base: string, amount: number): string {
  const c = parseInt(base.slice(1), 16);
  const r = Math.min(255, Math.max(0, ((c >> 16) & 255) + amount));
  const g = Math.min(255, Math.max(0, ((c >> 8) & 255) + amount));
  const b = Math.min(255, Math.max(0, (c & 255) + amount));
  return `rgb(${r},${g},${b})`;
}

interface BlockMatDef {
  color: string;
  accent?: string;
  pattern: 'solid_noise' | 'bricks' | 'tiles' | 'redstone_block' | 'lamp' | 'bookshelf' | 'glass' | 'pillar' | 'copper' | 'trapdoor' | 'planks' | 'piston' | 'ore_block' | 'leaves' | 'wire' | 'campfire';
  roughness: number;
  metalness: number;
  emissive?: string;
  emissiveIntensity?: number;
  transparent?: boolean;
  opacity?: number;
}

const BLOCK_DEFS: Record<string, BlockMatDef> = {
  redstone_block: {
    color: '#b81d18',
    accent: '#ef4444',
    pattern: 'redstone_block',
    roughness: 0.42,
    metalness: 0.15,
    emissive: '#7f1d1d',
    emissiveIntensity: 0.45,
  },
  polished_deepslate: {
    color: '#2e333c',
    accent: '#1f232a',
    pattern: 'tiles',
    roughness: 0.72,
    metalness: 0.08,
  },
  deepslate_tiles: {
    color: '#252932',
    accent: '#181b22',
    pattern: 'tiles',
    roughness: 0.78,
    metalness: 0.06,
  },
  deepslate_bricks: {
    color: '#343944',
    accent: '#20242c',
    pattern: 'bricks',
    roughness: 0.8,
    metalness: 0.05,
  },
  deepslate_tile_slab: {
    color: '#252932',
    accent: '#181b22',
    pattern: 'tiles',
    roughness: 0.76,
    metalness: 0.06,
  },
  polished_blackstone: {
    color: '#212026',
    accent: '#141317',
    pattern: 'tiles',
    roughness: 0.65,
    metalness: 0.1,
  },
  polished_blackstone_bricks: {
    color: '#27252d',
    accent: '#16151a',
    pattern: 'bricks',
    roughness: 0.7,
    metalness: 0.08,
  },
  blackstone: {
    color: '#1e1c23',
    accent: '#121015',
    pattern: 'solid_noise',
    roughness: 0.85,
    metalness: 0.04,
  },
  smooth_quartz: {
    color: '#dedad2',
    accent: '#c9c4ba',
    pattern: 'solid_noise',
    roughness: 0.46,
    metalness: 0.02,
  },
  quartz_pillar: {
    color: '#e5e1d8',
    accent: '#bfb9ad',
    pattern: 'pillar',
    roughness: 0.44,
    metalness: 0.03,
  },
  quartz_block: {
    color: '#e0dcd3',
    accent: '#c8c2b7',
    pattern: 'solid_noise',
    roughness: 0.48,
    metalness: 0.02,
  },
  smooth_stone: {
    color: '#95989e',
    accent: '#767a82',
    pattern: 'tiles',
    roughness: 0.74,
    metalness: 0.05,
  },
  stone_bricks: {
    color: '#767a82',
    accent: '#545860',
    pattern: 'bricks',
    roughness: 0.86,
    metalness: 0.03,
  },
  waxed_copper_block: {
    color: '#b86245',
    accent: '#d98362',
    pattern: 'copper',
    roughness: 0.34,
    metalness: 0.72,
  },
  waxed_cut_copper: {
    color: '#a8593f',
    accent: '#cc7958',
    pattern: 'copper',
    roughness: 0.38,
    metalness: 0.68,
  },
  oxidized_cut_copper: {
    color: '#4f8f7f',
    accent: '#6bb09e',
    pattern: 'copper',
    roughness: 0.56,
    metalness: 0.38,
  },
  dark_oak_planks: {
    color: '#4a311e',
    accent: '#342114',
    pattern: 'planks',
    roughness: 0.82,
    metalness: 0.02,
  },
  spruce_planks: {
    color: '#6b4d2e',
    accent: '#4f3720',
    pattern: 'planks',
    roughness: 0.84,
    metalness: 0.02,
  },
  crimson_planks: {
    color: '#6c3048',
    accent: '#4c1f32',
    pattern: 'planks',
    roughness: 0.8,
    metalness: 0.03,
  },
  bookshelf: {
    color: '#5c3c24',
    accent: '#c84b31',
    pattern: 'bookshelf',
    roughness: 0.85,
    metalness: 0.02,
  },
  chiseled_bookshelf: {
    color: '#735032',
    accent: '#422c19',
    pattern: 'bookshelf',
    roughness: 0.82,
    metalness: 0.02,
  },
  obsidian: {
    color: '#1b1428',
    accent: '#2c1f40',
    pattern: 'solid_noise',
    roughness: 0.38,
    metalness: 0.25,
  },
  crying_obsidian: {
    color: '#25173d',
    accent: '#9333ea',
    pattern: 'redstone_block',
    roughness: 0.36,
    metalness: 0.22,
    emissive: '#581c87',
    emissiveIntensity: 0.45,
  },
  iron_block: {
    color: '#c4cbd4',
    accent: '#8f98a3',
    pattern: 'tiles',
    roughness: 0.28,
    metalness: 0.86,
  },
  gold_block: {
    color: '#e6b83c',
    accent: '#f7d86c',
    pattern: 'ore_block',
    roughness: 0.22,
    metalness: 0.9,
  },
  diamond_block: {
    color: '#46c9d1',
    accent: '#90eef4',
    pattern: 'ore_block',
    roughness: 0.18,
    metalness: 0.65,
    emissive: '#0e7490',
    emissiveIntensity: 0.25,
  },
  emerald_block: {
    color: '#22b361',
    accent: '#6ee7a4',
    pattern: 'ore_block',
    roughness: 0.24,
    metalness: 0.45,
    emissive: '#065f46',
    emissiveIntensity: 0.2,
  },
  redstone_lamp: {
    color: '#f5b342',
    accent: '#6e471b',
    pattern: 'lamp',
    roughness: 0.32,
    metalness: 0.1,
    emissive: '#f59e0b',
    emissiveIntensity: 1.35,
  },
  sea_lantern: {
    color: '#b7ebe6',
    accent: '#6bc2be',
    pattern: 'lamp',
    roughness: 0.25,
    metalness: 0.08,
    emissive: '#5eead4',
    emissiveIntensity: 0.9,
  },
  red_stained_glass: {
    color: '#b91c1c',
    accent: '#f87171',
    pattern: 'glass',
    roughness: 0.08,
    metalness: 0.05,
    transparent: true,
    opacity: 0.56,
  },
  orange_stained_glass: {
    color: '#d97706',
    accent: '#fcd34d',
    pattern: 'glass',
    roughness: 0.08,
    metalness: 0.05,
    transparent: true,
    opacity: 0.54,
  },
  tinted_glass: {
    color: '#2d3748',
    accent: '#64748b',
    pattern: 'glass',
    roughness: 0.08,
    metalness: 0.1,
    transparent: true,
    opacity: 0.52,
  },
  redstone_wire: {
    color: '#dc2626',
    accent: '#ff4444',
    pattern: 'wire',
    roughness: 0.4,
    metalness: 0.1,
    emissive: '#ef4444',
    emissiveIntensity: 0.95,
  },
  redstone_torch: {
    color: '#ef4444',
    accent: '#fbbf24',
    pattern: 'lamp',
    roughness: 0.4,
    metalness: 0.05,
    emissive: '#ef4444',
    emissiveIntensity: 1.5,
  },
  repeater: {
    color: '#73767d',
    accent: '#dc2626',
    pattern: 'wire',
    roughness: 0.72,
    metalness: 0.12,
    emissive: '#7f1d1d',
    emissiveIntensity: 0.35,
  },
  comparator: {
    color: '#7f838c',
    accent: '#ef4444',
    pattern: 'wire',
    roughness: 0.7,
    metalness: 0.15,
    emissive: '#7f1d1d',
    emissiveIntensity: 0.35,
  },
  sticky_piston: {
    color: '#6e737b',
    accent: '#68a347',
    pattern: 'piston',
    roughness: 0.65,
    metalness: 0.25,
  },
  iron_trapdoor: {
    color: '#c0c7d0',
    accent: '#596069',
    pattern: 'trapdoor',
    roughness: 0.34,
    metalness: 0.78,
  },
  stone_pressure_plate: {
    color: '#888c94',
    accent: '#656970',
    pattern: 'solid_noise',
    roughness: 0.75,
    metalness: 0.12,
  },
  iron_bars: {
    color: '#5a626e',
    accent: '#8a94a3',
    pattern: 'tiles',
    roughness: 0.32,
    metalness: 0.85,
  },
  lantern: {
    color: '#f5b042',
    accent: '#2c313c',
    pattern: 'lamp',
    roughness: 0.35,
    metalness: 0.65,
    emissive: '#f59e0b',
    emissiveIntensity: 1.25,
  },
  soul_lantern: {
    color: '#38bdf8',
    accent: '#2c313c',
    pattern: 'lamp',
    roughness: 0.35,
    metalness: 0.65,
    emissive: '#38bdf8',
    emissiveIntensity: 1.2,
  },
  campfire: {
    color: '#f97316',
    accent: '#4a311e',
    pattern: 'campfire',
    roughness: 0.65,
    metalness: 0.05,
    emissive: '#ea580c',
    emissiveIntensity: 1.2,
  },
  lightning_rod: {
    color: '#c87150',
    accent: '#e0916d',
    pattern: 'copper',
    roughness: 0.26,
    metalness: 0.88,
  },
  red_carpet: {
    color: '#9e1c20',
    accent: '#7c1417',
    pattern: 'solid_noise',
    roughness: 0.94,
    metalness: 0.0,
  },
  black_carpet: {
    color: '#202229',
    accent: '#15171c',
    pattern: 'solid_noise',
    roughness: 0.94,
    metalness: 0.0,
  },
  slime_block: {
    color: '#5ec954',
    accent: '#85e07d',
    pattern: 'glass',
    roughness: 0.22,
    metalness: 0.0,
    transparent: true,
    opacity: 0.82,
  },
  magma_block: {
    color: '#5c2214',
    accent: '#f97316',
    pattern: 'redstone_block',
    roughness: 0.72,
    metalness: 0.05,
    emissive: '#ea580c',
    emissiveIntensity: 0.9,
  },
  grass_block: {
    color: '#4c753e',
    accent: '#3e6132',
    pattern: 'solid_noise',
    roughness: 0.92,
    metalness: 0.0,
  },
  oak_leaves: {
    color: '#345e31',
    accent: '#234221',
    pattern: 'leaves',
    roughness: 0.9,
    metalness: 0.0,
  },
  chest: {
    color: '#8f6234',
    accent: '#593c1e',
    pattern: 'trapdoor',
    roughness: 0.78,
    metalness: 0.1,
  },
  lectern: {
    color: '#7c5630',
    accent: '#b81d18',
    pattern: 'bookshelf',
    roughness: 0.78,
    metalness: 0.05,
  },
  lever: {
    color: '#5a5f69',
    accent: '#9c7852',
    pattern: 'solid_noise',
    roughness: 0.65,
    metalness: 0.35,
  },
};

function drawPattern(ctx: CanvasRenderingContext2D, size: number, def: BlockMatDef, seed: number) {
  ctx.fillStyle = def.color;
  ctx.fillRect(0, 0, size, size);

  switch (def.pattern) {
    case 'solid_noise': {
      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
          const n = (hash2d(x, y, seed) - 0.5) * 18;
          ctx.fillStyle = shadeHex(def.color, Math.round(n));
          ctx.fillRect(x, y, 1, 1);
        }
      }
      break;
    }
    case 'bricks': {
      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
          const isMortar = y % 4 === 0 || (Math.floor(y / 4) % 2 === 0 ? x % 8 === 0 : (x + 4) % 8 === 0);
          ctx.fillStyle = isMortar
            ? def.accent ?? shadeHex(def.color, -26)
            : shadeHex(def.color, Math.round((hash2d(x, y, seed) - 0.5) * 16));
          ctx.fillRect(x, y, 1, 1);
        }
      }
      break;
    }
    case 'tiles': {
      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
          const isEdge = x === 0 || y === 0 || x === 8 || y === 8;
          ctx.fillStyle = isEdge
            ? def.accent ?? shadeHex(def.color, -24)
            : shadeHex(def.color, Math.round((hash2d(x, y, seed) - 0.5) * 14));
          ctx.fillRect(x, y, 1, 1);
        }
      }
      break;
    }
    case 'redstone_block': {
      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
          const r = hash2d(x, y, seed);
          const isBorder = x === 0 || y === 0 || x === 15 || y === 15;
          if (isBorder) {
            ctx.fillStyle = shadeHex(def.color, -28);
          } else if (r > 0.72) {
            ctx.fillStyle = def.accent ?? shadeHex(def.color, 38);
          } else {
            ctx.fillStyle = shadeHex(def.color, Math.round((r - 0.5) * 26));
          }
          ctx.fillRect(x, y, 1, 1);
        }
      }
      break;
    }
    case 'lamp': {
      ctx.fillStyle = def.accent ?? '#5c3c18';
      ctx.fillRect(0, 0, size, size);
      ctx.fillStyle = def.color;
      ctx.fillRect(2, 2, 12, 12);
      ctx.fillStyle = shadeHex(def.color, 36);
      ctx.fillRect(4, 4, 8, 8);
      ctx.fillStyle = def.accent ?? '#5c3c18';
      ctx.fillRect(7, 0, 2, 16);
      ctx.fillRect(0, 7, 16, 2);
      break;
    }
    case 'bookshelf': {
      ctx.fillStyle = def.color;
      ctx.fillRect(0, 0, size, size);
      // Horizontal plank shelf dividers
      ctx.fillStyle = shadeHex(def.color, -26);
      ctx.fillRect(0, 0, 16, 2);
      ctx.fillRect(0, 7, 16, 2);
      ctx.fillRect(0, 14, 16, 2);
      const bookColors = ['#b91c1c', '#1d4ed8', '#15803d', '#b45309', '#6d28d9', '#d6d3d1'];
      for (const rowY of [2, 9]) {
        for (let bx = 1; bx < 15; bx += 2) {
          const idx = Math.floor(hash2d(bx, rowY, seed) * bookColors.length);
          ctx.fillStyle = bookColors[idx];
          ctx.fillRect(bx, rowY, 2, 5);
          ctx.fillStyle = 'rgba(255,255,255,0.22)';
          ctx.fillRect(bx, rowY + 1, 2, 1);
        }
      }
      break;
    }
    case 'glass': {
      ctx.fillStyle = def.color;
      ctx.fillRect(0, 0, size, size);
      ctx.fillStyle = def.accent ?? '#ffffff';
      ctx.fillRect(0, 0, 16, 1);
      ctx.fillRect(0, 15, 16, 1);
      ctx.fillRect(0, 0, 1, 16);
      ctx.fillRect(15, 0, 1, 16);
      ctx.fillRect(3, 3, 3, 1);
      ctx.fillRect(3, 4, 1, 2);
      ctx.fillRect(11, 11, 2, 1);
      break;
    }
    case 'pillar': {
      for (let x = 0; x < size; x++) {
        const shade = x % 4 === 0 ? -24 : x % 4 === 2 ? 10 : 0;
        ctx.fillStyle = shadeHex(def.color, shade);
        ctx.fillRect(x, 0, 1, size);
      }
      ctx.fillStyle = def.accent ?? shadeHex(def.color, -26);
      ctx.fillRect(0, 0, 16, 1);
      ctx.fillRect(0, 15, 16, 1);
      break;
    }
    case 'copper': {
      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
          const edge = x === 0 || y === 0 || x === 8 || y === 8;
          ctx.fillStyle = edge
            ? shadeHex(def.color, -22)
            : shadeHex(def.color, Math.round((hash2d(x, y, seed) - 0.5) * 18));
          ctx.fillRect(x, y, 1, 1);
        }
      }
      ctx.fillStyle = def.accent ?? def.color;
      ctx.fillRect(2, 2, 2, 2);
      ctx.fillRect(10, 10, 2, 2);
      break;
    }
    case 'trapdoor': {
      ctx.fillStyle = def.color;
      ctx.fillRect(0, 0, size, size);
      ctx.fillStyle = def.accent ?? '#444444';
      ctx.fillRect(3, 3, 4, 4);
      ctx.fillRect(9, 3, 4, 4);
      ctx.fillRect(3, 9, 4, 4);
      ctx.fillRect(9, 9, 4, 4);
      break;
    }
    case 'planks': {
      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
          const isLine = y % 4 === 0;
          ctx.fillStyle = isLine
            ? def.accent ?? shadeHex(def.color, -22)
            : shadeHex(def.color, Math.round((hash2d(x, y, seed) - 0.5) * 14));
          ctx.fillRect(x, y, 1, 1);
        }
      }
      break;
    }
    case 'piston': {
      ctx.fillStyle = def.color;
      ctx.fillRect(0, 0, size, size);
      ctx.fillStyle = def.accent ?? '#68a347';
      ctx.fillRect(0, 0, size, 4);
      ctx.fillStyle = '#a0784d';
      ctx.fillRect(0, 4, size, 2);
      break;
    }
    case 'ore_block': {
      ctx.fillStyle = def.color;
      ctx.fillRect(0, 0, size, size);
      ctx.fillStyle = def.accent ?? shadeHex(def.color, 30);
      ctx.fillRect(2, 2, 12, 1);
      ctx.fillRect(2, 2, 1, 12);
      ctx.fillStyle = shadeHex(def.color, -28);
      ctx.fillRect(13, 3, 1, 11);
      ctx.fillRect(3, 13, 11, 1);
      break;
    }
    case 'leaves': {
      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
          const r = hash2d(x, y, seed);
          ctx.fillStyle = r > 0.65 ? def.accent ?? '#203b1e' : shadeHex(def.color, Math.round((r - 0.5) * 28));
          ctx.fillRect(x, y, 1, 1);
        }
      }
      break;
    }
    case 'wire': {
      ctx.fillStyle = def.color;
      ctx.fillRect(0, 0, size, size);
      ctx.fillStyle = def.accent ?? '#ff4444';
      ctx.fillRect(6, 0, 4, 16);
      ctx.fillRect(0, 6, 16, 4);
      break;
    }
    case 'campfire': {
      ctx.fillStyle = def.accent ?? '#4a311e';
      ctx.fillRect(0, 8, 16, 8);
      ctx.fillStyle = def.color;
      ctx.fillRect(3, 3, 10, 8);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(5, 5, 6, 5);
      break;
    }
  }
}

export interface MaterialBundle {
  normal: THREE.MeshStandardMaterial;
  xrayStructural: THREE.MeshStandardMaterial;
  isRedstone: boolean;
  isGlass: boolean;
  dispose: () => void;
}

export function createMaterialLibrary(maxAnisotropy: number) {
  const cache = new Map<string, MaterialBundle>();
  const textures: THREE.Texture[] = [];

  const getBundle = (visualKey: string): MaterialBundle => {
    const existing = cache.get(visualKey);
    if (existing) return existing;

    const def: BlockMatDef = BLOCK_DEFS[visualKey] ?? {
      color: '#6b7280',
      pattern: 'solid_noise',
      roughness: 0.78,
      metalness: 0.05,
    };

    const seed = visualKey.split('').reduce((acc, ch) => acc + ch.charCodeAt(0) * 31, 7);
    const tex = makePixelTexture((ctx, s) => drawPattern(ctx, s, def, seed), maxAnisotropy);
    textures.push(tex);

    const normal = new THREE.MeshStandardMaterial({
      map: tex,
      roughness: def.roughness,
      metalness: def.metalness,
      emissive: def.emissive ? new THREE.Color(def.emissive) : new THREE.Color(0x000000),
      emissiveIntensity: def.emissiveIntensity ?? 0,
      transparent: Boolean(def.transparent),
      opacity: def.opacity ?? 1,
      depthWrite: !def.transparent,
    });

    const xrayStructural = new THREE.MeshStandardMaterial({
      color: new THREE.Color(def.color),
      roughness: 0.85,
      metalness: 0.05,
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
    });

    const isRedstone = Boolean(def.emissive) || ['sticky_piston', 'iron_trapdoor', 'stone_pressure_plate', 'lever', 'lectern', 'redstone_block'].includes(visualKey);

    const bundle: MaterialBundle = {
      normal,
      xrayStructural,
      isRedstone,
      isGlass: Boolean(def.transparent),
      dispose: () => {
        normal.dispose();
        xrayStructural.dispose();
      },
    };
    cache.set(visualKey, bundle);
    return bundle;
  };

  return {
    getBundle,
    disposeAll: () => {
      cache.forEach((b) => b.dispose());
      textures.forEach((t) => t.dispose());
      cache.clear();
    },
  };
}
