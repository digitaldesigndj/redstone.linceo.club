import JSZip from 'jszip';
import {
  BlockLayer,
  DatapackFile,
  GeneratedDatapack,
  MansionBlueprint,
  MechanismSpec,
  Voxel,
} from './types';
import { MANSION_PALETTES } from './blueprint';

const NAMESPACE = 'redstone_mansion';

// Dependent blocks that must be placed after solid supporting blocks so they never pop off
const ATTACHMENT_BLOCKS = new Set([
  'redstone_wire',
  'red_carpet',
  'black_carpet',
  'stone_pressure_plate',
  'repeater',
  'comparator',
  'redstone_torch',
  'lever',
  'iron_trapdoor',
  'spruce_trapdoor',
  'lantern',
  'soul_lantern',
  'campfire',
  'lightning_rod',
  'lectern',
  'chest',
  'iron_bars',
]);

interface FillBox {
  x1: number;
  y1: number;
  z1: number;
  x2: number;
  y2: number;
  z2: number;
  block: string;
}

/**
 * Greedy 3D box merger to compress individual voxel coordinates into minimal
 * /fill and /setblock commands (stays far below Minecraft's 32,768 volume cap).
 */
function mergeVoxelsToCommands(voxels: Voxel[]): string[] {
  const solid: Voxel[] = [];
  const attachments: Voxel[] = [];

  for (const v of voxels) {
    if (ATTACHMENT_BLOCKS.has(v.visualKey)) {
      attachments.push(v);
    } else {
      solid.push(v);
    }
  }

  const compress = (list: Voxel[]): string[] => {
    // Group by exact block state string
    const byBlock = new Map<string, Set<string>>();
    const coordsByBlock = new Map<string, Voxel[]>();

    for (const v of list) {
      let set = byBlock.get(v.block);
      if (!set) {
        set = new Set();
        byBlock.set(v.block, set);
        coordsByBlock.set(v.block, []);
      }
      const key = `${v.x},${v.y},${v.z}`;
      if (!set.has(key)) {
        set.add(key);
        coordsByBlock.get(v.block)!.push(v);
      }
    }

    const boxes: FillBox[] = [];
    const sortedBlocks = Array.from(coordsByBlock.keys()).sort();

    for (const block of sortedBlocks) {
      const remaining = byBlock.get(block)!;
      const items = coordsByBlock
        .get(block)!
        .sort((a, b) => a.y - b.y || a.z - b.z || a.x - b.x);

      for (const v of items) {
        const startKey = `${v.x},${v.y},${v.z}`;
        if (!remaining.has(startKey)) continue;

        let x2 = v.x;
        while (remaining.has(`${x2 + 1},${v.y},${v.z}`)) {
          x2++;
        }

        let z2 = v.z;
        expandZ: while (true) {
          for (let x = v.x; x <= x2; x++) {
            if (!remaining.has(`${x},${v.y},${z2 + 1}`)) break expandZ;
          }
          z2++;
        }

        let y2 = v.y;
        expandY: while (true) {
          const vol = (x2 - v.x + 1) * (z2 - v.z + 1) * (y2 - v.y + 2);
          if (vol > 16000) break;
          for (let x = v.x; x <= x2; x++) {
            for (let z = v.z; z <= z2; z++) {
              if (!remaining.has(`${x},${y2 + 1},${z}`)) break expandY;
            }
          }
          y2++;
        }

        for (let x = v.x; x <= x2; x++) {
          for (let y = v.y; y <= y2; y++) {
            for (let z = v.z; z <= z2; z++) {
              remaining.delete(`${x},${y},${z}`);
            }
          }
        }

        boxes.push({ x1: v.x, y1: v.y, z1: v.z, x2, y2, z2, block });
      }
    }

    return boxes.map((b) => {
      if (b.x1 === b.x2 && b.y1 === b.y2 && b.z1 === b.z2) {
        return `setblock ~${b.x1} ~${b.y1} ~${b.z1} ${b.block} replace`;
      }
      return `fill ~${b.x1} ~${b.y1} ~${b.z1} ~${b.x2} ~${b.y2} ~${b.z2} ${b.block} replace`;
    });
  };

  return [...compress(solid), ...compress(attachments)];
}

function formatRegionFill(mech: MechanismSpec, block: string): string {
  const { x1, y1, z1, x2, y2, z2 } = mech.region;
  return `fill ~${x1} ~${y1} ~${z1} ~${x2} ~${y2} ~${z2} ${block} replace`;
}

function generateMechanismFunctions(mech: MechanismSpec): DatapackFile[] {
  const [sx, sy, sz] = mech.sensorPos;
  const openSound =
    mech.category === 'trap_door'
      ? 'minecraft:block.iron_trapdoor.open'
      : 'minecraft:block.piston.extend';
  const closeSound =
    mech.category === 'trap_door'
      ? 'minecraft:block.iron_trapdoor.close'
      : 'minecraft:block.piston.contract';

  const openLines = [
    `# Opens: ${mech.name} (${mech.shortDesc})`,
    `execute as @e[type=minecraft:marker,tag=rm_origin,limit=1] at @s run ${formatRegionFill(mech, mech.openBlock)}`,
    `execute as @e[type=minecraft:marker,tag=rm_origin,limit=1] at @s positioned ~${sx} ~${sy} ~${sz} run playsound ${openSound} block @a ~ ~ ~ 1.0 0.9`,
    `execute as @e[type=minecraft:marker,tag=rm_origin,limit=1] at @s positioned ~${sx} ~${sy} ~${sz} run particle minecraft:dust{color:[0.95,0.12,0.12],scale:1.2} ~ ~ ~ 1.2 0.8 1.2 0.02 18 normal`,
    `scoreboard players set #open_${mech.id} rm_state 1`,
  ];
  if (mech.autoCloseTicks > 0) {
    openLines.push(`scoreboard players set #timer_${mech.id} rm_timer ${mech.autoCloseTicks}`);
  }

  const closeLines = [
    `# Closes: ${mech.name}`,
    `execute as @e[type=minecraft:marker,tag=rm_origin,limit=1] at @s run ${formatRegionFill(mech, mech.closedBlock)}`,
    `execute as @e[type=minecraft:marker,tag=rm_origin,limit=1] at @s positioned ~${sx} ~${sy} ~${sz} run playsound ${closeSound} block @a ~ ~ ~ 0.9 0.85`,
    `scoreboard players set #open_${mech.id} rm_state 0`,
    `scoreboard players set #timer_${mech.id} rm_timer 0`,
  ];

  return [
    {
      path: `data/${NAMESPACE}/function/mechanisms/${mech.id}_open.mcfunction`,
      content: openLines.join('\n') + '\n',
      language: 'mcfunction',
      description: `Opens the ${mech.name} with piston/trapdoor audio and redstone particles.`,
    },
    {
      path: `data/${NAMESPACE}/function/mechanisms/${mech.id}_close.mcfunction`,
      content: closeLines.join('\n') + '\n',
      language: 'mcfunction',
      description: `Resets and closes the ${mech.name}.`,
    },
  ];
}

export function generateDatapack(blueprint: MansionBlueprint): GeneratedDatapack {
  const { config, mechanisms, bounds, stats } = blueprint;
  const paletteLabel = MANSION_PALETTES[config.palette].label;
  const files: DatapackFile[] = [];

  // 1. pack.mcmeta (Minecraft Java 26.1+ range format: [101, 0] to [150, 0])
  const packMcmeta = {
    pack: {
      description: `Redstone Manor (${paletteLabel}) — Automated trap doors & secret passages for Minecraft Java 26+`,
      min_format: [101, 0],
      max_format: [150, 0],
    },
  };
  files.push({
    path: 'pack.mcmeta',
    content: JSON.stringify(packMcmeta, null, 2) + '\n',
    language: 'json',
    description: 'Minecraft Java 26+ pack metadata using modern min_format/max_format tuple versioning.',
  });

  // 2. Function tags (singular `tags/function/` folder per modern Java standard)
  files.push({
    path: 'data/minecraft/tags/function/load.json',
    content: JSON.stringify({ values: [`${NAMESPACE}:load`] }, null, 2) + '\n',
    language: 'json',
    description: 'Automatically runs initialization logic when the world loads or reloads.',
  });
  files.push({
    path: 'data/minecraft/tags/function/tick.json',
    content: JSON.stringify({ values: [`${NAMESPACE}:tick`] }, null, 2) + '\n',
    language: 'json',
    description: 'Executes proximity trap door sensors and secret passage timers every game tick.',
  });

  // 3. load.mcfunction (26.1+ SNBT click_event / hover_event syntax)
  const loadContent = [
    '# Redstone Manor — Initialization (Minecraft Java 26+)',
    'scoreboard objectives add rm_state dummy',
    'scoreboard objectives add rm_timer dummy',
    'execute unless score #built rm_state matches 0.. run scoreboard players set #built rm_state 0',
    `execute unless score #auto rm_state matches 0.. run scoreboard players set #auto rm_state ${config.autoProximity ? 1 : 0}`,
    ...mechanisms.map((m) => `execute unless score #open_${m.id} rm_state matches 0.. run scoreboard players set #open_${m.id} rm_state 0`),
    ...mechanisms.map((m) => `execute unless score #timer_${m.id} rm_timer matches 0.. run scoreboard players set #timer_${m.id} rm_timer 0`),
    '',
    'tellraw @a [{text:"[Redstone Manor] ",color:"red",bold:true},{text:"Loaded for Minecraft Java 26+ (",color:"gray"},{text:"' + paletteLabel + '",color:"gold"},{text:"). ",color:"gray"},{text:"[Build Here]",color:"green",underlined:true,click_event:{action:"run_command",command:"/function redstone_mansion:build"},hover_event:{action:"show_text",value:{text:"Construct the full Redstone Manor centered at your position",color:"yellow"}}},{text:"  ",color:"gray"},{text:"[Control Menu]",color:"aqua",underlined:true,click_event:{action:"run_command",command:"/function redstone_mansion:menu"},hover_event:{action:"show_text",value:{text:"Open trap door and secret passage controls",color:"aqua"}}}]',
  ].join('\n');
  files.push({
    path: `data/${NAMESPACE}/function/load.mcfunction`,
    content: loadContent + '\n',
    language: 'mcfunction',
    description: 'Initializes scoreboards and prints an interactive Java 26+ clickable welcome bar.',
  });

  // 4. Layer build sub-functions (greedy 3D merged /fill commands)
  const layerOrder: BlockLayer[] = ['grounds', 'basement', 'ground', 'second', 'roof'];
  const layerDescriptions: Record<BlockLayer, string> = {
    grounds: 'Stone courtyard paths, hedges, and perimeter redstone lanterns.',
    basement: 'Subterranean Obsidian Vault, Trap Pit catch chamber, and Redstone Logic Core.',
    ground: 'Grand foyer, automatic 3×3 entry gate, foyer pit trap, library passage, and hearth.',
    second: 'Atrium mezzanine, rigged balcony trap bridge, and secret gallery treasury.',
    roof: 'Mansard roof, corner lightning turrets, and central Redstone Beacon Spire.',
  };

  for (const layer of layerOrder) {
    const layerVoxels = blueprint.voxels.filter((v) => v.layer === layer);
    if (layerVoxels.length === 0) continue;
    const cmds = mergeVoxelsToCommands(layerVoxels);
    const content = [
      `# Layer: ${layer} (${layerVoxels.length} blocks compressed into ${cmds.length} commands)`,
      ...cmds,
    ].join('\n');
    files.push({
      path: `data/${NAMESPACE}/function/build/${layer}.mcfunction`,
      content: content + '\n',
      language: 'mcfunction',
      description: layerDescriptions[layer],
    });
  }

  // 5. build.mcfunction (anchors rm_origin marker, clears volume in safe bands, builds all layers)
  const clearLines: string[] = [];
  for (let y = bounds.minY; y <= bounds.maxY; y += 6) {
    const yEnd = Math.min(y + 5, bounds.maxY);
    clearLines.push(
      `execute as @e[type=minecraft:marker,tag=rm_origin,limit=1] at @s run fill ~${bounds.minX} ~${y} ~${bounds.minZ} ~${bounds.maxX} ~${yEnd} ~${bounds.maxZ} minecraft:air replace`
    );
  }

  const buildContent = [
    '# Constructs the Redstone Manor anchored to your current block position',
    'kill @e[type=minecraft:marker,tag=rm_origin]',
    'execute align xyz run summon minecraft:marker ~ ~ ~ {Tags:["rm_origin"]}',
    'scoreboard players set #built rm_state 1',
    `scoreboard players set #auto rm_state ${config.autoProximity ? 1 : 0}`,
    ...mechanisms.map((m) => `scoreboard players set #open_${m.id} rm_state 0`),
    ...mechanisms.map((m) => `scoreboard players set #timer_${m.id} rm_timer 0`),
    '',
    '# Clear site volume in safe chunks',
    ...clearLines,
    '',
    '# Construct layers from foundation to spire',
    ...(config.includeGrounds
      ? [`execute as @e[type=minecraft:marker,tag=rm_origin,limit=1] at @s run function ${NAMESPACE}:build/grounds`]
      : []),
    `execute as @e[type=minecraft:marker,tag=rm_origin,limit=1] at @s run function ${NAMESPACE}:build/basement`,
    `execute as @e[type=minecraft:marker,tag=rm_origin,limit=1] at @s run function ${NAMESPACE}:build/ground`,
    `execute as @e[type=minecraft:marker,tag=rm_origin,limit=1] at @s run function ${NAMESPACE}:build/second`,
    `execute as @e[type=minecraft:marker,tag=rm_origin,limit=1] at @s run function ${NAMESPACE}:build/roof`,
    '',
    '# Place player safely on the front portico facing the Grand 3x3 Entry Gate',
    'execute as @e[type=minecraft:marker,tag=rm_origin,limit=1] at @s run tp @p ~0.5 ~1 ~12.5 180 0',
    'execute as @e[type=minecraft:marker,tag=rm_origin,limit=1] at @s run playsound minecraft:block.beacon.activate block @a ~ ~4 ~ 1.0 1.0',
    `tellraw @a [{text:"[Redstone Manor] ",color:"red",bold:true},{text:"Built ${stats.totalBlocks.toLocaleString()} blocks with ${stats.mechanismsCount} automated mechanisms! ",color:"green"},{text:"[Open Controls]",color:"aqua",underlined:true,click_event:{action:"run_command",command:"/function redstone_mansion:menu"},hover_event:{action:"show_text",value:{text:"Toggle trap doors and secret passages",color:"aqua"}}}]`,
  ].join('\n');

  files.push({
    path: `data/${NAMESPACE}/function/build.mcfunction`,
    content: buildContent + '\n',
    language: 'mcfunction',
    description: 'Master builder command that anchors the origin marker, clears terrain, and builds every floor.',
  });

  // 6. tick.mcfunction (automated proximity sensors & auto-close countdown timers)
  const tickLines: string[] = [
    '# Runs every tick while the mansion is active (rm_built = 1)',
    'execute unless score #built rm_state matches 1 run return 0',
    'execute unless entity @e[type=minecraft:marker,tag=rm_origin,limit=1] run return 0',
    '',
    '# Countdown timers to automatically re-close triggered trap doors and passages',
  ];

  for (const mech of mechanisms) {
    if (mech.autoCloseTicks > 0) {
      tickLines.push(
        `execute if score #timer_${mech.id} rm_timer matches 1.. run scoreboard players remove #timer_${mech.id} rm_timer 1`,
        `execute if score #open_${mech.id} rm_state matches 1 if score #timer_${mech.id} rm_timer matches 0 run function ${NAMESPACE}:mechanisms/${mech.id}_close`
      );
    }
  }

  tickLines.push('', '# Automated proximity sensors (toggleable with /function redstone_mansion:mechanisms/toggle_auto)');
  tickLines.push('execute unless score #auto rm_state matches 1 run return 0');

  for (const mech of mechanisms) {
    const [sx, sy, sz] = mech.sensorPos;
    const dist = mech.sensorRadius.toFixed(1);
    tickLines.push(
      `execute as @e[type=minecraft:marker,tag=rm_origin,limit=1] at @s positioned ~${sx} ~${sy} ~${sz} if entity @a[distance=..${dist}] if score #open_${mech.id} rm_state matches 0 run function ${NAMESPACE}:mechanisms/${mech.id}_open`
    );
    if (mech.autoCloseTicks > 0) {
      tickLines.push(
        `execute as @e[type=minecraft:marker,tag=rm_origin,limit=1] at @s positioned ~${sx} ~${sy} ~${sz} if entity @a[distance=..${dist}] if score #open_${mech.id} rm_state matches 1 run scoreboard players set #timer_${mech.id} rm_timer ${mech.autoCloseTicks}`
      );
    }
  }

  files.push({
    path: `data/${NAMESPACE}/function/tick.mcfunction`,
    content: tickLines.join('\n') + '\n',
    language: 'mcfunction',
    description: 'Handles live proximity triggers and automatic reset timers for all trap doors and passages.',
  });

  // 7. Individual mechanism open/close functions
  for (const mech of mechanisms) {
    files.push(...generateMechanismFunctions(mech));
  }

  // 8. Master toggle all open / close / auto
  files.push({
    path: `data/${NAMESPACE}/function/mechanisms/toggle_all_open.mcfunction`,
    content: mechanisms.map((m) => `function ${NAMESPACE}:mechanisms/${m.id}_open`).join('\n') + '\n',
    language: 'mcfunction',
    description: 'Opens every trap door, secret passage, and blast door simultaneously.',
  });
  files.push({
    path: `data/${NAMESPACE}/function/mechanisms/toggle_all_close.mcfunction`,
    content: mechanisms.map((m) => `function ${NAMESPACE}:mechanisms/${m.id}_close`).join('\n') + '\n',
    language: 'mcfunction',
    description: 'Closes and locks every trap door, secret passage, and blast door.',
  });
  files.push({
    path: `data/${NAMESPACE}/function/mechanisms/toggle_auto.mcfunction`,
    content: [
      '# Toggle automatic proximity sensors on/off',
      'execute store result score #prev rm_state run scoreboard players get #auto rm_state',
      'execute if score #prev rm_state matches 1 run scoreboard players set #auto rm_state 0',
      'execute if score #prev rm_state matches 0 run scoreboard players set #auto rm_state 1',
      'execute if score #auto rm_state matches 1 run tellraw @a [{text:"[Redstone Manor] ",color:"red",bold:true},{text:"Automatic proximity sensors enabled.",color:"green"}]',
      'execute if score #auto rm_state matches 0 run tellraw @a [{text:"[Redstone Manor] ",color:"red",bold:true},{text:"Automatic proximity sensors paused (manual mode).",color:"yellow"}]',
    ].join('\n') + '\n',
    language: 'mcfunction',
    description: 'Switches between automatic proximity sensing and manual command control.',
  });

  // 9. Interactive in-game chat control menu (Java 26+ SNBT)
  const menuLines = [
    'tellraw @s [{text:"\\n━━━ Redstone Manor Controls ━━━\\n",color:"red",bold:true}]',
    ...mechanisms.map((m) => {
      const labelColor = m.category === 'trap_door' ? 'gold' : m.category === 'secret_passage' ? 'aqua' : 'red';
      return `tellraw @s [{text:"• ${m.name}: ",color:"${labelColor}"},{text:"[Open]",color:"green",underlined:true,click_event:{action:"run_command",command:"/${m.openCommand}"},hover_event:{action:"show_text",value:{text:"Activate ${m.name}",color:"green"}}},{text:"  ",color:"gray"},{text:"[Close]",color:"red",underlined:true,click_event:{action:"run_command",command:"/${m.closeCommand}"},hover_event:{action:"show_text",value:{text:"Close ${m.name}",color:"red"}}}]`;
    }),
    'tellraw @s [{text:"\\nQuick Actions: ",color:"gray"},{text:"[Open All]",color:"green",underlined:true,click_event:{action:"run_command",command:"/function redstone_mansion:mechanisms/toggle_all_open"}},{text:"  "},{text:"[Close All]",color:"red",underlined:true,click_event:{action:"run_command",command:"/function redstone_mansion:mechanisms/toggle_all_close"}},{text:"  "},{text:"[Toggle Auto]",color:"yellow",underlined:true,click_event:{action:"run_command",command:"/function redstone_mansion:mechanisms/toggle_auto"}}]',
    'tellraw @s [{text:"Teleport: ",color:"gray"},{text:"[Foyer]",color:"white",underlined:true,click_event:{action:"run_command",command:"/function redstone_mansion:teleport_inside"}},{text:"  "},{text:"[Vault]",color:"white",underlined:true,click_event:{action:"run_command",command:"/function redstone_mansion:teleport_vault"}},{text:"  "},{text:"[Remove Mansion]",color:"dark_red",underlined:true,click_event:{action:"run_command",command:"/function redstone_mansion:remove"}}]',
  ];
  files.push({
    path: `data/${NAMESPACE}/function/menu.mcfunction`,
    content: menuLines.join('\n') + '\n',
    language: 'mcfunction',
    description: 'Displays a clickable in-game chat panel for operating all mechanisms.',
  });

  // 10. Teleport & cleanup utilities
  files.push({
    path: `data/${NAMESPACE}/function/teleport_inside.mcfunction`,
    content: 'execute as @e[type=minecraft:marker,tag=rm_origin,limit=1] at @s run tp @p ~0.5 ~1 ~6.5 180 0\n',
    language: 'mcfunction',
    description: 'Teleports you inside the grand redstone foyer.',
  });

  files.push({
    path: `data/${NAMESPACE}/function/teleport_vault.mcfunction`,
    content: 'execute as @e[type=minecraft:marker,tag=rm_origin,limit=1] at @s run tp @p ~-5.5 ~-4.5 ~-4.5 90 0\n',
    language: 'mcfunction',
    description: 'Teleports you straight into the subterranean Obsidian Vault.',
  });

  const removeLines: string[] = [];
  for (let y = bounds.minY; y <= bounds.maxY; y += 6) {
    const yEnd = Math.min(y + 5, bounds.maxY);
    removeLines.push(
      `execute as @e[type=minecraft:marker,tag=rm_origin,limit=1] at @s run fill ~${bounds.minX} ~${y} ~${bounds.minZ} ~${bounds.maxX} ~${yEnd} ~${bounds.maxZ} minecraft:air replace`
    );
  }
  removeLines.push(
    'kill @e[type=minecraft:marker,tag=rm_origin]',
    'scoreboard players set #built rm_state 0',
    'tellraw @a [{text:"[Redstone Manor] ",color:"red",bold:true},{text:"Mansion cleared and origin marker removed.",color:"gray"}]'
  );
  files.push({
    path: `data/${NAMESPACE}/function/remove.mcfunction`,
    content: removeLines.join('\n') + '\n',
    language: 'mcfunction',
    description: 'Cleanly clears all mansion blocks and removes the tracking marker.',
  });

  // 11. README.txt
  const readme = [
    'REDSTONE MANOR — MINECRAFT JAVA 26+ DATAPACK',
    '============================================',
    `Palette: ${paletteLabel}`,
    `Dimensions: ${stats.dimensions} blocks`,
    `Total Blocks: ${stats.totalBlocks.toLocaleString()}`,
    `Automated Mechanisms: ${stats.mechanismsCount}`,
    `Trap Pit Floor: ${config.trapFloor === 'magma' ? 'Magma Hazard' : config.trapFloor === 'slime' ? 'Safe Slime Cushion' : 'Obsidian Drop'}`,
    '',
    'INSTALLATION',
    '1. Open your Minecraft Java 26+ saves folder:',
    '   Windows: %APPDATA%\\.minecraft\\saves\\<WorldName>\\datapacks\\',
    '   macOS:   ~/Library/Application Support/minecraft/saves/<WorldName>/datapacks/',
    '   Linux:   ~/.minecraft/saves/<WorldName>/datapacks/',
    '2. Drop this ZIP file directly into the datapacks/ folder (do NOT unzip).',
    '3. Load the world (with Commands enabled) and run: /reload',
    '4. Stand on open ground and run: /function redstone_mansion:build',
    '',
    'IN-GAME COMMANDS',
    '• /function redstone_mansion:build           — Build the mansion at your location',
    '• /function redstone_mansion:menu            — Open interactive clickable controls',
    '• /function redstone_mansion:teleport_inside — Jump into the grand foyer',
    '• /function redstone_mansion:teleport_vault  — Jump to the secret obsidian vault',
    '• /function redstone_mansion:remove          — Remove the mansion completely',
    '• /function redstone_mansion:mechanisms/toggle_auto — Enable/disable proximity sensors',
    '',
    'MECHANISMS INCLUDED',
    ...mechanisms.map((m) => `• ${m.name} — /${m.openCommand}`),
  ].join('\n');

  files.push({
    path: 'README.txt',
    content: readme + '\n',
    language: 'text',
    description: 'Step-by-step installation guide and command cheatsheet included inside the ZIP.',
  });

  // Compute total command count and rough uncompressed size
  let totalCommands = 0;
  let totalBytes = 0;
  for (const f of files) {
    totalBytes += f.content.length;
    if (f.language === 'mcfunction') {
      const lines = f.content
        .split('\n')
        .map((l) => l.trim())
        .filter((l) => l.length > 0 && !l.startsWith('#'));
      totalCommands += lines.length;
    }
  }

  // Compressed ZIP is typically ~20% of raw repetitive command text + ~3KB pack.png
  const estKB = Math.max(8, Math.round((totalBytes * 0.22 + 3200) / 1024));

  return {
    fileName: `redstone_mansion_java26_${config.palette}.zip`,
    files,
    totalCommands,
    zipSizeEstimate: `~${estKB} KB`,
  };
}

/**
 * Generates a crisp 128×128 pixel-art style pack.png emblem via offscreen Canvas.
 */
function createPackIconBlob(): Promise<Blob | null> {
  return new Promise((resolve) => {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      resolve(null);
      return;
    }

    // Dark obsidian sky background
    ctx.fillStyle = '#12141a';
    ctx.fillRect(0, 0, 128, 128);

    // Subtle redstone grid glow
    const grad = ctx.createRadialGradient(64, 72, 10, 64, 72, 68);
    grad.addColorStop(0, 'rgba(220, 38, 38, 0.35)');
    grad.addColorStop(1, 'rgba(18, 20, 26, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);

    // Mansion silhouette (pixel-aligned architectural blocks)
    // Base courtyard
    ctx.fillStyle = '#2d323f';
    ctx.fillRect(10, 100, 108, 16);

    // Main redstone body
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(22, 54, 84, 46);

    // Quartz pilasters
    ctx.fillStyle = '#e5e7eb';
    ctx.fillRect(22, 54, 8, 46);
    ctx.fillRect(60, 54, 8, 46);
    ctx.fillRect(98, 54, 8, 46);
    ctx.fillRect(20, 52, 88, 6);
    ctx.fillRect(20, 74, 88, 4);

    // Roof mansard
    ctx.fillStyle = '#1f2937';
    ctx.fillRect(16, 42, 96, 10);
    ctx.fillRect(28, 32, 72, 10);

    // Central Redstone Beacon Spire
    ctx.fillStyle = '#374151';
    ctx.fillRect(50, 18, 28, 24);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(58, 22, 12, 12);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(62, 8, 4, 10);

    // Glowing Entry Gate & windows
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(36, 60, 12, 10);
    ctx.fillRect(80, 60, 12, 10);
    ctx.fillRect(36, 80, 12, 12);
    ctx.fillRect(80, 80, 12, 12);

    ctx.fillStyle = '#7f1d1d';
    ctx.fillRect(54, 80, 20, 20);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(58, 82, 12, 18);

    // Frame border
    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, 124, 124);

    canvas.toBlob((blob) => resolve(blob), 'image/png');
  });
}

export async function downloadDatapackZip(datapack: GeneratedDatapack): Promise<void> {
  const zip = new JSZip();

  for (const file of datapack.files) {
    zip.file(file.path, file.content);
  }

  const iconBlob = await createPackIconBlob();
  if (iconBlob) {
    zip.file('pack.png', iconBlob);
  }

  const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 6 } });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = datapack.fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
