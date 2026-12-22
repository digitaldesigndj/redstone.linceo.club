import React, { useState } from 'react';
import { Eye, Copy, Check } from 'lucide-react';
import {
  MansionBlueprint,
  MansionConfig,
  MansionPaletteId,
  MechanismSpec,
  TrapFloorMode,
} from '../mansion/types';
import { MANSION_PALETTES } from '../mansion/blueprint';

interface MechanismsViewProps {
  blueprint: MansionBlueprint;
  config: MansionConfig;
  onChangeConfig: (next: MansionConfig) => void;
  onInspectMechanism: (mech: MechanismSpec) => void;
  openMechanisms: Record<string, boolean>;
  onToggleMechanism: (id: MechanismSpec['id']) => void;
}

type CategoryFilter = 'all' | 'trap_door' | 'secret_passage' | 'security_gate';

const CATEGORY_LABELS: Record<MechanismSpec['category'], string> = {
  trap_door: 'Trap Door',
  secret_passage: 'Secret Passage',
  security_gate: 'Security Gate',
};

const FLOOR_LABELS: Record<MechanismSpec['floor'], string> = {
  basement: 'Basement',
  ground: 'Ground Floor',
  second: 'Second Floor',
  roof: 'Roof',
};

export const MechanismsView: React.FC<MechanismsViewProps> = ({
  blueprint,
  config,
  onChangeConfig,
  onInspectMechanism,
  openMechanisms,
  onToggleMechanism,
}) => {
  const [filter, setFilter] = useState<CategoryFilter>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const visibleMechanisms = blueprint.mechanisms.filter((m) =>
    filter === 'all' ? true : m.category === filter
  );

  const handleCopy = (id: string, cmd: string) => {
    navigator.clipboard.writeText(`/${cmd}`).catch(() => {});
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1600);
  };

  return (
    <div className="h-full overflow-y-auto studio-scroll">
      <div className="max-w-6xl mx-auto px-6 py-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Left: Mechanism Catalog */}
          <div className="lg:col-span-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-white/[0.08]">
              <div>
                <h1 className="font-display text-2xl sm:text-3xl font-semibold text-white tracking-tight">
                  Automated Mechanisms
                </h1>
                <p className="text-sm text-gray-400 mt-1.5">
                  Every trap door and secret passage runs via proximity detection and clickable in-game commands.
                </p>
              </div>
              <div className="flex items-center gap-1 p-1 bg-[#171a21] border border-white/[0.08] rounded-lg shrink-0">
                {(
                  [
                    ['all', 'All'],
                    ['trap_door', 'Traps'],
                    ['secret_passage', 'Passages'],
                    ['security_gate', 'Gates'],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setFilter(key)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      filter === key
                        ? 'bg-[#dc2626] text-white'
                        : 'text-gray-400 hover:text-white'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="divide-y divide-white/[0.08]">
              {visibleMechanisms.map((mech) => {
                const isOpen = Boolean(openMechanisms[mech.id]);
                return (
                  <article key={mech.id} className="py-6 flex flex-col gap-3">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <div>
                        <div className="text-xs text-gray-400 flex items-center gap-2 mb-1">
                          <span>{CATEGORY_LABELS[mech.category]}</span>
                          <span aria-hidden="true">·</span>
                          <span>{FLOOR_LABELS[mech.floor]}</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">
                            {mech.autoCloseTicks > 0
                              ? `Auto-closes in ${(mech.autoCloseTicks / 20).toFixed(0)}s`
                              : 'Manual latch'}
                          </span>
                        </div>
                        <h2 className="font-display text-lg font-semibold text-white">
                          {mech.name}
                        </h2>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => onToggleMechanism(mech.id)}
                          className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            isOpen
                              ? 'bg-[#dc2626]/15 border-[#dc2626]/50 text-[#fca5a5] hover:bg-[#dc2626]/25'
                              : 'bg-[#171a21] border-white/[0.12] text-gray-200 hover:border-white/25'
                          }`}
                        >
                          {isOpen ? 'Close in 3D' : 'Open in 3D'}
                        </button>
                        <button
                          type="button"
                          onClick={() => onInspectMechanism(mech)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-white/[0.06] text-white hover:bg-white/[0.12] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Inspect
                        </button>
                      </div>
                    </div>

                    <p className="text-sm text-gray-300 leading-relaxed max-w-2xl">
                      {mech.details}
                    </p>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                      <div className="text-xs text-gray-400">
                        Trigger: <span className="text-gray-300">{mech.activation}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopy(mech.id, mech.openCommand)}
                        className="inline-flex items-center gap-2 font-mono text-xs text-gray-300 bg-[#171a21] hover:bg-[#1e222b] border border-white/[0.08] px-3 py-1.5 rounded-md transition-colors cursor-pointer"
                        title="Copy open command"
                      >
                        <span className="truncate max-w-[300px]">/{mech.openCommand}</span>
                        {copiedId === mech.id ? (
                          <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        ) : (
                          <Copy className="w-3.5 h-3.5 text-gray-500 shrink-0" />
                        )}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>

          {/* Right: Mansion Configuration */}
          <aside className="lg:col-span-4 bg-[#171a21] border border-white/[0.08] rounded-xl p-6 space-y-6">
            <div>
              <h2 className="font-display text-lg font-semibold text-white">
                Datapack Options
              </h2>
              <p className="text-xs text-gray-400 mt-1">
                Changes update both the 3D preview and exported Java 26+ archive immediately.
              </p>
            </div>

            <div className="space-y-2.5">
              <label className="block text-xs font-medium text-gray-300">
                Exterior Palette
              </label>
              <div className="space-y-2">
                {(Object.keys(MANSION_PALETTES) as MansionPaletteId[]).map((paletteId) => {
                  const p = MANSION_PALETTES[paletteId];
                  const active = config.palette === paletteId;
                  const swatches: Record<MansionPaletteId, [string, string, string]> = {
                    redstone_estate: ['#b81d18', '#2e333c', '#dedad2'],
                    crimson_keep: ['#b81d18', '#212026', '#6c3048'],
                    copper_foundry: ['#b86245', '#4f8f7f', '#343944'],
                  };
                  return (
                    <button
                      key={paletteId}
                      type="button"
                      onClick={() => onChangeConfig({ ...config, palette: paletteId })}
                      className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg border text-left transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#dc2626]/12 border-[#dc2626]/60 text-white'
                          : 'bg-[#101216] border-white/[0.08] text-gray-300 hover:border-white/20'
                      }`}
                    >
                      <span className="text-sm font-medium">{p.label}</span>
                      <span className="flex items-center gap-1" aria-hidden="true">
                        {swatches[paletteId].map((hex, i) => (
                          <span
                            key={i}
                            className="w-3.5 h-3.5 rounded-sm border border-white/15"
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2.5 pt-2 border-t border-white/[0.08]">
              <label className="block text-xs font-medium text-gray-300">
                Foyer Trap Pit Floor
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    ['slime', 'Slime'],
                    ['magma', 'Magma'],
                    ['void_drop', 'Obsidian'],
                  ] as Array<[TrapFloorMode, string]>
                ).map(([mode, label]) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => onChangeConfig({ ...config, trapFloor: mode })}
                    className={`px-2.5 py-2 text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
                      config.trapFloor === mode
                        ? 'bg-[#dc2626] border-[#dc2626] text-white'
                        : 'bg-[#101216] border-white/[0.08] text-gray-300 hover:border-white/20'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-3 pt-2 border-t border-white/[0.08]">
              <label className="flex items-center justify-between gap-3 cursor-pointer">
                <div>
                  <div className="text-sm font-medium text-gray-200">Auto-Proximity Sensors</div>
                  <div className="text-xs text-gray-500">Enable automatic triggers on build</div>
                </div>
                <input
                  type="checkbox"
                  checked={config.autoProximity}
                  onChange={(e) => onChangeConfig({ ...config, autoProximity: e.target.checked })}
                  className="w-4 h-4 accent-[#dc2626] cursor-pointer"
                />
              </label>

              <label className="flex items-center justify-between gap-3 cursor-pointer">
                <div>
                  <div className="text-sm font-medium text-gray-200">Courtyard Grounds</div>
                  <div className="text-xs text-gray-500">Include stone walk, hedges &amp; lamps</div>
                </div>
                <input
                  type="checkbox"
                  checked={config.includeGrounds}
                  onChange={(e) => onChangeConfig({ ...config, includeGrounds: e.target.checked })}
                  className="w-4 h-4 accent-[#dc2626] cursor-pointer"
                />
              </label>

              <label className="flex items-center justify-between gap-3 cursor-pointer">
                <div>
                  <div className="text-sm font-medium text-gray-200">Vault Treasures</div>
                  <div className="text-xs text-gray-500">Place diamond, gold &amp; emerald blocks</div>
                </div>
                <input
                  type="checkbox"
                  checked={config.includeTreasures}
                  onChange={(e) => onChangeConfig({ ...config, includeTreasures: e.target.checked })}
                  className="w-4 h-4 accent-[#dc2626] cursor-pointer"
                />
              </label>
            </div>

            <div className="pt-4 border-t border-white/[0.08] grid grid-cols-2 gap-4 text-xs">
              <div>
                <div className="text-gray-500">Total Blocks</div>
                <div className="font-mono text-base font-medium text-white tabular-nums mt-0.5">
                  {blueprint.stats.totalBlocks.toLocaleString()}
                </div>
              </div>
              <div>
                <div className="text-gray-500">Footprint</div>
                <div className="font-mono text-base font-medium text-white tabular-nums mt-0.5">
                  {blueprint.stats.dimensions}
                </div>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
};
