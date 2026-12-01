import React, { useState } from 'react';
import { AudioLines } from 'lucide-react';

interface GenreOrbitNode {
  id: string;
  genre: string;
  artists: string;
  share: string;
  color: string;
  positionClass: string;
}

const ORBIT_NODES: GenreOrbitNode[] = [
  {
    id: 'alt',
    genre: 'Alternative',
    artists: 'Fontaines D.C. · Radiohead',
    share: '34%',
    color: 'from-[#d2459a] to-[#ff70a6]',
    positionClass: 'top-4 left-6',
  },
  {
    id: 'indie',
    genre: 'Indie Pop',
    artists: 'FINNEAS · Phoebe Bridgers',
    share: '26%',
    color: 'from-[#9d4edd] to-[#d2459a]',
    positionClass: 'top-8 right-5',
  },
  {
    id: 'rnb',
    genre: 'R&B / Soul',
    artists: 'SZA · Frank Ocean',
    share: '22%',
    color: 'from-[#ff70a6] to-[#ffafd6]',
    positionClass: 'bottom-10 left-5',
  },
  {
    id: 'hiphop',
    genre: 'Hip-Hop',
    artists: 'Kendrick · Tyler, The Creator',
    share: '18%',
    color: 'from-[#730046] to-[#9d4edd]',
    positionClass: 'bottom-6 right-6',
  },
];

interface SoundMapMockupProps {
  compact?: boolean;
}

export const SoundMapMockup: React.FC<SoundMapMockupProps> = ({ compact = false }) => {
  const [selectedNode, setSelectedNode] = useState<GenreOrbitNode>(ORBIT_NODES[0]);

  return (
    <div
      className={`w-full aspect-[3/4] rounded-[16px] sm:rounded-[20px] bg-gradient-to-b from-[#1a0414] via-[#11020c] to-[#080105] text-white flex flex-col justify-between overflow-hidden relative select-none ${
        compact ? 'p-3' : 'p-4 sm:p-5'
      }`}
    >
      {/* Dynamic Island / Status Bar */}
      <div className="flex items-center justify-between text-[9px] sm:text-[10px] text-white/75 font-mono px-1">
        <span>9:41</span>
        <div className="w-14 sm:w-16 h-3.5 rounded-full bg-black border border-white/10" />
        <span>5G</span>
      </div>

      {/* Header */}
      <div className="flex items-center justify-between pt-2">
        <div>
          <p className="text-[9px] uppercase tracking-widest text-[#ffafd6] font-semibold">
            Sound Map
          </p>
          <p className={`font-bold tracking-tight text-white ${compact ? 'text-xs' : 'text-sm sm:text-base'}`}>
            Sonic Universe
          </p>
        </div>
        <span className="px-2 py-0.5 rounded-full bg-[#d2459a]/20 border border-[#d2459a]/40 text-[9px] font-mono text-[#ffafd6]">
          Live
        </span>
      </div>

      {/* Orbital Map Viewport */}
      <div className="relative flex-1 flex items-center justify-center my-2">
        {/* Ambient center glow */}
        <div className="absolute w-32 h-32 rounded-full bg-[#d2459a]/25 blur-2xl pointer-events-none" />

        {/* Concentric dashed rings */}
        <div className="absolute w-24 h-24 sm:w-28 sm:h-28 rounded-full border border-dashed border-[#d2459a]/40" />
        <div className="absolute w-40 h-40 sm:w-48 sm:h-48 rounded-full border border-dashed border-[#9d4edd]/35 anim-orbit-slow" />
        <div className="absolute w-52 h-52 sm:w-60 sm:h-60 rounded-full border border-white/10" />

        {/* Central User Core */}
        <div className="relative z-20 w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-gradient-to-br from-[#d2459a] to-[#730046] border-2 border-white/30 shadow-[0_0_25px_rgba(210,69,154,0.6)] flex flex-col items-center justify-center">
          <AudioLines className="w-[18px] h-[18px] sm:w-5 sm:h-5 text-white" aria-hidden="true" />
        </div>

        {/* Genre Orbit Nodes */}
        {ORBIT_NODES.map((node) => {
          const isActive = selectedNode.id === node.id;
          return (
            <button
              key={node.id}
              type="button"
              onClick={() => setSelectedNode(node)}
              className={`absolute ${node.positionClass} z-30 flex items-center gap-1.5 px-2 py-1 rounded-full transition-all duration-200 cursor-pointer ${
                isActive
                  ? 'bg-white text-[#14000b] shadow-lg scale-105'
                  : 'bg-[#1f0618]/90 text-white/85 border border-white/15 hover:border-[#ff70a6]/60'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full bg-gradient-to-r ${node.color} shrink-0`}
              />
              <span className="text-[9px] sm:text-[10px] font-semibold whitespace-nowrap">
                {node.genre}
              </span>
            </button>
          );
        })}
      </div>

      {/* Selected Node Footer Card */}
      <div className="rounded-xl bg-white/[0.06] border border-white/10 p-2.5 sm:p-3 backdrop-blur-md">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10px] sm:text-xs font-bold text-white truncate">
            {selectedNode.genre}
          </span>
          <span className="text-[10px] font-mono text-[#ffafd6] tabular-nums">
            {selectedNode.share}
          </span>
        </div>
        <p className="text-[9px] sm:text-[10px] text-white/65 truncate mt-0.5">
          {selectedNode.artists}
        </p>
      </div>
    </div>
  );
};
