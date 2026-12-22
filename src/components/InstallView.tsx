import React, { useState } from 'react';
import { Copy, Check, Download } from 'lucide-react';
import { GeneratedDatapack, MansionBlueprint } from '../mansion/types';

interface InstallViewProps {
  datapack: GeneratedDatapack;
  blueprint: MansionBlueprint;
  onDownload: () => void;
  downloading: boolean;
}

const COMMAND_LIST = [
  { cmd: '/reload', desc: 'Loads the datapack and prints the welcome controls' },
  { cmd: '/function redstone_mansion:build', desc: 'Builds the entire Redstone Manor at your feet' },
  { cmd: '/function redstone_mansion:menu', desc: 'Opens clickable Java 26+ trap door & passage buttons' },
  { cmd: '/function redstone_mansion:mechanisms/toggle_auto', desc: 'Turns automatic proximity sensors on or off' },
  { cmd: '/function redstone_mansion:mechanisms/toggle_all_open', desc: 'Opens every trap door, passage, and blast door' },
  { cmd: '/function redstone_mansion:mechanisms/toggle_all_close', desc: 'Closes and locks every mechanism' },
  { cmd: '/function redstone_mansion:teleport_inside', desc: 'Teleports directly into the Grand Foyer' },
  { cmd: '/function redstone_mansion:teleport_vault', desc: 'Teleports inside the basement Obsidian Vault' },
  { cmd: '/function redstone_mansion:remove', desc: 'Clears the mansion volume and removes its marker' },
];

export const InstallView: React.FC<InstallViewProps> = ({
  datapack,
  blueprint,
  onDownload,
  downloading,
}) => {
  const [copiedCmd, setCopiedCmd] = useState<string | null>(null);

  const copyCommand = (cmd: string) => {
    navigator.clipboard.writeText(cmd).catch(() => {});
    setCopiedCmd(cmd);
    setTimeout(() => setCopiedCmd(null), 1600);
  };

  return (
    <div className="h-full overflow-y-auto studio-scroll">
      <div className="max-w-4xl mx-auto px-6 py-10 space-y-12">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 pb-8 border-b border-white/[0.08]">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-white tracking-tight">
              Install in Minecraft Java 26+
            </h1>
            <p className="text-sm text-gray-400 mt-2 max-w-xl leading-relaxed">
              The generated archive uses data pack format <span className="font-mono text-gray-200">[101, 0]</span>–<span className="font-mono text-gray-200">[150, 0]</span>, singular <span className="font-mono text-gray-200">function/</span> folders, and modern SNBT chat components—ready to drop straight into any Java 26+ world.
            </p>
          </div>
          <button
            type="button"
            onClick={onDownload}
            disabled={downloading}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium rounded-lg bg-[#dc2626] hover:bg-[#ef4444] disabled:opacity-60 text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            {downloading ? 'Packaging...' : 'Download Datapack'}
          </button>
        </div>

        {/* Steps */}
        <section className="space-y-6">
          <h2 className="font-display text-lg font-semibold text-white">Setup Steps</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-[#171a21] border border-white/[0.08] rounded-xl p-5 space-y-2">
              <div className="font-mono text-xs text-[#f87171]">01</div>
              <h3 className="font-display text-base font-semibold text-white">Drop ZIP in datapacks</h3>
              <p className="text-sm text-gray-400 leading-relaxed">
                Place <span className="font-mono text-xs text-gray-200">{datapack.fileName}</span> directly inside your world&apos;s <span className="font-mono text-xs text-gray-200">datapacks/</span> folder. Do not unzip it.
              </p>
            </div>
            <div className="bg-[#171a21] border border-white/[0.08] rounded-xl p-5 space-y-2">
              <div className="font-mono text-xs text-[#f87171]">02</div>
              <h3 className="font-display text-base font-semibold text-white">Reload Your World</h3>
              <p className="text-sm text-gray-400 leading-relaxed">
                Join the world with Commands enabled and type <span className="font-mono text-xs text-gray-200">/reload</span>. Click <span className="text-emerald-400">[Build Here]</span> in chat or run the build command.
              </p>
            </div>
            <div className="bg-[#171a21] border border-white/[0.08] rounded-xl p-5 space-y-2">
              <div className="font-mono text-xs text-[#f87171]">03</div>
              <h3 className="font-display text-base font-semibold text-white">Build on Open Ground</h3>
              <p className="text-sm text-gray-400 leading-relaxed">
                Stand where you want the center of the mansion (<span className="tabular-nums">{blueprint.stats.dimensions}</span> with a 6-block cellar) and execute the build function.
              </p>
            </div>
          </div>

          <div className="bg-[#171a21] border border-white/[0.08] rounded-xl p-5">
            <div className="text-xs font-medium text-gray-300 mb-3">Default Save Folder Paths</div>
            <dl className="space-y-2 text-xs font-mono">
              <div className="flex flex-col sm:flex-row sm:gap-4">
                <dt className="text-gray-500 w-24 shrink-0">Windows</dt>
                <dd className="text-gray-200 break-all">%APPDATA%\.minecraft\saves\&lt;WorldName&gt;\datapacks\</dd>
              </div>
              <div className="flex flex-col sm:flex-row sm:gap-4">
                <dt className="text-gray-500 w-24 shrink-0">macOS</dt>
                <dd className="text-gray-200 break-all">~/Library/Application Support/minecraft/saves/&lt;WorldName&gt;/datapacks/</dd>
              </div>
              <div className="flex flex-col sm:flex-row sm:gap-4">
                <dt className="text-gray-500 w-24 shrink-0">Linux</dt>
                <dd className="text-gray-200 break-all">~/.minecraft/saves/&lt;WorldName&gt;/datapacks/</dd>
              </div>
            </dl>
          </div>
        </section>

        {/* Command Cheatsheet */}
        <section className="space-y-4">
          <h2 className="font-display text-lg font-semibold text-white">Command Reference</h2>
          <div className="border-t border-white/[0.08] divide-y divide-white/[0.08]">
            {COMMAND_LIST.map((item) => (
              <div
                key={item.cmd}
                className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="font-mono text-xs sm:text-sm text-white break-all">{item.cmd}</div>
                  <div className="text-xs text-gray-400 mt-0.5">{item.desc}</div>
                </div>
                <button
                  type="button"
                  onClick={() => copyCommand(item.cmd)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-[#171a21] border border-white/[0.1] hover:border-white/25 text-gray-200 transition-colors whitespace-nowrap shrink-0 self-start sm:self-center cursor-pointer"
                >
                  {copiedCmd === item.cmd ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-gray-400" />
                      Copy
                    </>
                  )}
                </button>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
