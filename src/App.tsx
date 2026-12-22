/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Download,
  Layers,
  Moon,
  RotateCcw,
  Sun,
} from 'lucide-react';
import { buildMansionBlueprint } from './mansion/blueprint';
import { downloadDatapackZip, generateDatapack } from './mansion/datapack';
import {
  FloorFilter,
  LightingMode,
  MansionConfig,
  MechanismId,
  MechanismSpec,
} from './mansion/types';
import { CameraTargetRequest, MansionViewport } from './components/MansionViewport';
import { MechanismsView } from './components/MechanismsView';
import { CommandsView } from './components/CommandsView';
import { InstallView } from './components/InstallView';

type TabId = 'preview' | 'mechanisms' | 'commands' | 'install';

const INITIAL_CONFIG: MansionConfig = {
  palette: 'redstone_estate',
  trapFloor: 'slime',
  autoProximity: true,
  includeGrounds: true,
  includeTreasures: true,
};

const INITIAL_MECH_STATE: Record<MechanismId, boolean> = {
  entry_gate: false,
  trap_foyer: false,
  secret_library: false,
  secret_fireplace: false,
  trap_balcony: false,
  secret_gallery: false,
  vault_door: false,
};

const MECH_SHORT_LABELS: Record<MechanismId, string> = {
  entry_gate: 'Entry Gate',
  trap_foyer: 'Foyer Trap',
  secret_library: 'Bookshelf',
  secret_fireplace: 'Fireplace',
  trap_balcony: 'Balcony Trap',
  secret_gallery: 'Gallery Door',
  vault_door: 'Vault Door',
};

const FLOOR_OPTIONS: Array<{ id: FloorFilter; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'basement', label: 'Basement' },
  { id: 'ground', label: 'Ground' },
  { id: 'second', label: 'Second' },
  { id: 'roof', label: 'Roof' },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>('preview');
  const [config, setConfig] = useState<MansionConfig>(INITIAL_CONFIG);
  const [floorFilter, setFloorFilter] = useState<FloorFilter>('all');
  const [xrayMode, setXrayMode] = useState(false);
  const [lightingMode, setLightingMode] = useState<LightingMode>('day');
  const [openMechanisms, setOpenMechanisms] =
    useState<Record<MechanismId, boolean>>(INITIAL_MECH_STATE);
  const [dockOpen, setDockOpen] = useState(true);
  const [cameraRequest, setCameraRequest] = useState<CameraTargetRequest | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [downloadNotice, setDownloadNotice] = useState<string | null>(null);

  const blueprint = useMemo(() => buildMansionBlueprint(config), [config]);
  const datapack = useMemo(() => generateDatapack(blueprint), [blueprint]);

  // Keyboard shortcut 'H' to toggle dock in Preview mode
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (activeTab !== 'preview') return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key.toLowerCase() === 'h') {
        setDockOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeTab]);

  const handleToggleMechanism = useCallback((id: MechanismId) => {
    setOpenMechanisms((prev) => ({ ...prev, [id]: !prev[id] }));
  }, []);

  const handleSetAllMechanisms = useCallback((open: boolean) => {
    setOpenMechanisms({
      entry_gate: open,
      trap_foyer: open,
      secret_library: open,
      secret_fireplace: open,
      trap_balcony: open,
      secret_gallery: open,
      vault_door: open,
    });
  }, []);

  const handleInspectMechanism = useCallback((mech: MechanismSpec) => {
    setActiveTab('preview');
    setFloorFilter(mech.floor);
    setOpenMechanisms((prev) => ({ ...prev, [mech.id]: true }));
    setCameraRequest((prev) => ({
      position: mech.cameraPos,
      target: mech.cameraTarget,
      seq: (prev?.seq ?? 0) + 1,
    }));
  }, []);

  const handleResetView = useCallback(() => {
    setFloorFilter('all');
    setXrayMode(false);
    setCameraRequest((prev) => ({
      position: [28, 22, 34],
      target: [0, 5.5, 0],
      seq: (prev?.seq ?? 0) + 1,
    }));
  }, []);

  const handleDownload = useCallback(async () => {
    if (downloading) return;
    setDownloading(true);
    try {
      await downloadDatapackZip(datapack);
      setDownloadNotice(`Downloaded ${datapack.fileName}`);
      setTimeout(() => setDownloadNotice(null), 3200);
    } catch {
      setDownloadNotice('Failed to package datapack ZIP.');
      setTimeout(() => setDownloadNotice(null), 3200);
    } finally {
      setDownloading(false);
    }
  }, [datapack, downloading]);

  const anyOpen = Object.values(openMechanisms).some(Boolean);

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden bg-[#101216] text-[#f3f4f6]">
      {/* Strict 3-Zone Top Navigation Bar */}
      <header className="h-14 shrink-0 px-6 flex items-center justify-between gap-8 border-b border-white/[0.08] bg-[#101216] z-30">
        {/* Zone 1: Single-element Brand Wordmark */}
        <button
          type="button"
          onClick={() => setActiveTab('preview')}
          className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0 cursor-pointer"
        >
          Redstone Manor
        </button>

        {/* Zone 2: 4 Single-line Navigation Tabs */}
        <nav className="flex items-center gap-6 text-sm font-medium overflow-x-auto no-scrollbar">
          {(
            [
              ['preview', 'Preview'],
              ['mechanisms', 'Mechanisms'],
              ['commands', 'Commands'],
              ['install', 'Install'],
            ] as Array<[TabId, string]>
          ).map(([tab, label]) => {
            const active = activeTab === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'border-[#dc2626] text-white'
                    : 'border-transparent text-gray-400 hover:text-white'
                }`}
              >
                {label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 Primary Action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={handleDownload}
            disabled={downloading}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#dc2626] hover:bg-[#ef4444] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            {downloading ? 'Building...' : 'Download Zip'}
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 min-h-0 relative overflow-hidden">
        {/* Keep 3D viewport mounted continuously for instant switching */}
        <div
          className={`absolute inset-0 ${
            activeTab === 'preview' ? 'visible opacity-100' : 'invisible opacity-0 pointer-events-none'
          }`}
        >
          <MansionViewport
            blueprint={blueprint}
            floorFilter={floorFilter}
            xrayMode={xrayMode}
            lightingMode={lightingMode}
            openMechanisms={openMechanisms}
            cameraRequest={cameraRequest}
          />

          {/* Subtle Unboxed Top-Left Spec Caption */}
          <div className="pointer-events-none absolute top-4 left-5 z-10">
            <div className="font-display text-sm font-semibold text-white">
              Java 26+ Datapack Preview
            </div>
            <div className="text-xs text-gray-300/80 flex items-center gap-2 mt-0.5 tabular-nums">
              <span>{blueprint.stats.dimensions}</span>
              <span aria-hidden="true">·</span>
              <span>{blueprint.stats.totalBlocks.toLocaleString()} blocks</span>
              <span aria-hidden="true">·</span>
              <span>{blueprint.stats.mechanismsCount} mechanisms</span>
            </div>
          </div>

          {/* Download confirmation notice */}
          {downloadNotice && (
            <div
              role="status"
              className="absolute top-4 right-5 z-20 px-3.5 py-2 rounded-lg bg-[#171a21] border border-white/[0.14] text-xs font-medium text-white shadow-lg"
            >
              {downloadNotice}
            </div>
          )}

          {/* Collapsible Unified Bottom Control Dock */}
          <div
            className="absolute bottom-5 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center transition-transform duration-200 ease-out"
            style={{
              maxWidth: 'min(960px, 95vw)',
              width: 'max-content',
              transform: dockOpen
                ? 'translate(-50%, 0)'
                : 'translate(-50%, calc(100% - 34px))',
            }}
          >
            <button
              type="button"
              onClick={() => setDockOpen((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-t-lg bg-[#14171e] border border-b-0 border-white/[0.12] text-[11px] font-medium text-gray-300 hover:text-white transition-colors whitespace-nowrap cursor-pointer"
              aria-expanded={dockOpen}
            >
              {dockOpen ? (
                <>
                  <ChevronDown className="w-3.5 h-3.5" />
                  Hide Controls
                </>
              ) : (
                <>
                  <ChevronUp className="w-3.5 h-3.5" />
                  Show Controls
                </>
              )}
            </button>

            <div className="w-full rounded-xl bg-[#14171e]/95 border border-white/[0.12] shadow-2xl px-4 py-3 flex flex-col gap-2.5">
              {/* Row 1: View & Cutaway Controls */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-1 p-0.5 bg-[#0e1015] border border-white/[0.08] rounded-lg">
                  {FLOOR_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setFloorFilter(opt.id)}
                      className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        floorFilter === opt.id
                          ? 'bg-[#dc2626] text-white'
                          : 'text-gray-400 hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setXrayMode((prev) => !prev)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      xrayMode
                        ? 'bg-[#dc2626]/20 border-[#dc2626]/70 text-[#fca5a5]'
                        : 'bg-[#1c202a] border-white/[0.08] text-gray-300 hover:text-white hover:border-white/20'
                    }`}
                  >
                    <Layers className="w-3.5 h-3.5" />
                    Redstone X-Ray
                  </button>

                  <button
                    type="button"
                    onClick={() => setLightingMode((m) => (m === 'day' ? 'dusk' : 'day'))}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md bg-[#1c202a] border border-white/[0.08] text-gray-300 hover:text-white hover:border-white/20 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {lightingMode === 'day' ? (
                      <>
                        <Moon className="w-3.5 h-3.5" />
                        Dusk
                      </>
                    ) : (
                      <>
                        <Sun className="w-3.5 h-3.5" />
                        Day
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleResetView}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md bg-[#1c202a] border border-white/[0.08] text-gray-300 hover:text-white hover:border-white/20 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    title="Reset camera and layers"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Reset
                  </button>
                </div>
              </div>

              {/* Row 2: Live Animated Trap Doors & Secret Passages */}
              <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-white/[0.07]">
                <span className="text-[11px] font-medium text-gray-500 mr-1 whitespace-nowrap">
                  Test:
                </span>
                {blueprint.mechanisms.map((mech) => {
                  const isOpen = openMechanisms[mech.id];
                  return (
                    <button
                      key={mech.id}
                      type="button"
                      onClick={() => {
                        handleToggleMechanism(mech.id);
                        if (!isOpen && floorFilter !== 'all' && floorFilter !== mech.floor) {
                          setFloorFilter(mech.floor);
                        }
                      }}
                      className={`px-2.5 py-1 text-[11px] font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        isOpen
                          ? 'bg-[#dc2626] border-[#dc2626] text-white'
                          : 'bg-[#0e1015] border-white/[0.08] text-gray-300 hover:border-white/25 hover:text-white'
                      }`}
                      title={`Toggle ${mech.name}`}
                    >
                      {MECH_SHORT_LABELS[mech.id]}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => handleSetAllMechanisms(!anyOpen)}
                  className="ml-auto px-2.5 py-1 text-[11px] font-medium rounded-md bg-white/[0.06] hover:bg-white/[0.12] text-gray-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {anyOpen ? 'Close All' : 'Open All'}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Mechanisms Catalog & Datapack Customizer */}
        {activeTab === 'mechanisms' && (
          <MechanismsView
            blueprint={blueprint}
            config={config}
            onChangeConfig={setConfig}
            onInspectMechanism={handleInspectMechanism}
            openMechanisms={openMechanisms}
            onToggleMechanism={handleToggleMechanism}
          />
        )}

        {/* Generated Datapack File & Command Inspector */}
        {activeTab === 'commands' && (
          <CommandsView datapack={datapack} blueprint={blueprint} />
        )}

        {/* Minecraft Java 26+ Install Guide */}
        {activeTab === 'install' && (
          <InstallView
            datapack={datapack}
            blueprint={blueprint}
            onDownload={handleDownload}
            downloading={downloading}
          />
        )}
      </main>
    </div>
  );
}
