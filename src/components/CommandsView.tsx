import React, { useMemo, useState } from 'react';
import { Copy, Check, FileCode, FileJson, FileText } from 'lucide-react';
import { DatapackFile, GeneratedDatapack, MansionBlueprint } from '../mansion/types';

interface CommandsViewProps {
  datapack: GeneratedDatapack;
  blueprint: MansionBlueprint;
}

function renderMcfunctionLine(line: string, idx: number) {
  const trimmed = line.trim();
  if (trimmed.startsWith('#')) {
    return (
      <div key={idx} className="text-gray-500">
        {line}
      </div>
    );
  }
  const firstSpace = line.indexOf(' ');
  if (firstSpace === -1) {
    return (
      <div key={idx} className="text-[#f87171]">
        {line}
      </div>
    );
  }
  const cmd = line.slice(0, firstSpace);
  const rest = line.slice(firstSpace);
  return (
    <div key={idx}>
      <span className="text-[#f87171]">{cmd}</span>
      <span className="text-gray-200">{rest}</span>
    </div>
  );
}

export const CommandsView: React.FC<CommandsViewProps> = ({ datapack, blueprint }) => {
  const [selectedPath, setSelectedPath] = useState<string>('pack.mcmeta');
  const [query, setQuery] = useState('');
  const [copied, setCopied] = useState(false);

  const filteredFiles = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return datapack.files;
    return datapack.files.filter(
      (f) => f.path.toLowerCase().includes(q) || f.description.toLowerCase().includes(q)
    );
  }, [datapack.files, query]);

  const activeFile: DatapackFile =
    datapack.files.find((f) => f.path === selectedPath) ?? datapack.files[0];

  const handleCopy = () => {
    navigator.clipboard.writeText(activeFile.content).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  const getIcon = (lang: DatapackFile['language']) => {
    if (lang === 'json') return <FileJson className="w-3.5 h-3.5 text-amber-400 shrink-0" />;
    if (lang === 'text') return <FileText className="w-3.5 h-3.5 text-gray-400 shrink-0" />;
    return <FileCode className="w-3.5 h-3.5 text-[#f87171] shrink-0" />;
  };

  const lineCount = activeFile.content.split('\n').length;

  return (
    <div className="h-full flex flex-col max-w-[1440px] mx-auto w-full px-6 py-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-white/[0.08] shrink-0">
        <div>
          <h1 className="font-display text-2xl font-semibold text-white tracking-tight">
            Datapack Files &amp; Commands
          </h1>
          <div className="text-xs text-gray-400 flex flex-wrap items-center gap-2 mt-1 tabular-nums">
            <span>{datapack.files.length} files</span>
            <span aria-hidden="true">·</span>
            <span>{datapack.totalCommands.toLocaleString()} commands</span>
            <span aria-hidden="true">·</span>
            <span>{blueprint.stats.totalBlocks.toLocaleString()} blocks compressed</span>
            <span aria-hidden="true">·</span>
            <span>Archive {datapack.zipSizeEstimate}</span>
          </div>
        </div>
        <div className="font-mono text-xs text-gray-400 shrink-0">
          {datapack.fileName}
        </div>
      </div>

      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-6 pt-5">
        {/* File Browser */}
        <div className="lg:col-span-4 flex flex-col min-h-0 bg-[#171a21] border border-white/[0.08] rounded-xl overflow-hidden">
          <div className="p-3 border-b border-white/[0.08]">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter files..."
              className="w-full px-3 py-2 text-xs bg-[#101216] border border-white/[0.08] rounded-md text-white placeholder-gray-500 focus:outline-none focus:border-[#dc2626]"
            />
          </div>
          <div className="flex-1 overflow-y-auto studio-scroll divide-y divide-white/[0.04]">
            {filteredFiles.map((file) => {
              const active = file.path === activeFile.path;
              const shortName = file.path.replace('data/redstone_mansion/function/', 'function/');
              return (
                <button
                  key={file.path}
                  type="button"
                  onClick={() => setSelectedPath(file.path)}
                  className={`w-full text-left px-3.5 py-2.5 flex items-start gap-2.5 transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#dc2626]/12 text-white'
                      : 'text-gray-300 hover:bg-white/[0.04]'
                  }`}
                >
                  <span className="mt-0.5">{getIcon(file.language)}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-mono text-xs truncate">{shortName}</span>
                    <span className="block text-[11px] text-gray-500 truncate mt-0.5">
                      {file.description}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Code Viewer */}
        <div className="lg:col-span-8 flex flex-col min-h-0 bg-[#171a21] border border-white/[0.08] rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-white/[0.08] flex items-center justify-between gap-4 shrink-0">
            <div className="min-w-0">
              <div className="font-mono text-xs text-white truncate">{activeFile.path}</div>
              <div className="text-[11px] text-gray-400 truncate mt-0.5">
                {activeFile.description} · <span className="tabular-nums">{lineCount} lines</span>
              </div>
            </div>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-white/[0.06] hover:bg-white/[0.12] text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  Copy File
                </>
              )}
            </button>
          </div>
          <pre className="flex-1 overflow-auto studio-scroll p-4 font-mono text-xs leading-relaxed bg-[#101216] m-0">
            {activeFile.language === 'mcfunction'
              ? activeFile.content.split('\n').map((line, i) => renderMcfunctionLine(line, i))
              : <code className="text-gray-200">{activeFile.content}</code>}
          </pre>
        </div>
      </div>
    </div>
  );
};
