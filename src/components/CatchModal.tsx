import React, { useState } from 'react';
import { Award, ChevronDown, ChevronUp, Eye, Ruler, Scale } from 'lucide-react';
import { LiveCatchPayload } from '../game/types';

interface CatchModalProps {
  payload: LiveCatchPayload;
  onKeep: () => void;
  onRelease: () => void;
}

export const CatchModal: React.FC<CatchModalProps> = ({
  payload,
  onKeep,
  onRelease,
}) => {
  const [collapsed, setCollapsed] = useState(false);
  const {
    species,
    weightKg,
    lengthCm,
    rewardRm,
    isPersonalBestWeight,
    isPersonalBestLength,
    baitName,
  } = payload;

  if (collapsed) {
    return (
      <div className="kp-catch-overlay pointer-events-none fixed inset-0 z-30 flex items-end justify-center">
        <div className="pointer-events-auto flex items-center gap-2 rounded-full border border-[#d4a853]/75 bg-[#0e1611]/92 px-3 py-1.5 shadow-xl">
          <button
            type="button"
            onClick={() => setCollapsed(false)}
            className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold text-[#f0cb78] hover:text-white cursor-pointer whitespace-nowrap"
          >
            <ChevronUp className="w-3.5 h-3.5" />
            Info Tangkapan
          </button>
          <span className="h-4 w-px bg-white/15" />
          <button
            type="button"
            onClick={onKeep}
            className="rounded-full bg-[#d4a853] px-3.5 py-1 text-xs font-bold text-[#0b120e] hover:bg-[#e3ba68] cursor-pointer whitespace-nowrap"
          >
            Simpan (+RM {rewardRm})
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="kp-catch-overlay pointer-events-none fixed inset-0 z-30 flex items-end justify-center">
      <div className="kp-catch-sheet custom-scroll pointer-events-auto w-full max-w-lg overflow-y-auto rounded-xl border border-[#d4a853]/70 bg-[#0e1611]/94 px-3.5 py-3 sm:px-4 sm:py-3.5 shadow-2xl">
        {/* Top Header Row: Title + Species + Inspect-Fish Toggle */}
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <p className="text-[10px] sm:text-xs font-semibold text-[#d4a853]">
                Tangkapan Kampung Pisang
              </p>
              {(isPersonalBestWeight || isPersonalBestLength) && (
                <span className="inline-flex items-center gap-1 rounded bg-[#233226] px-1.5 py-0.5 text-[10px] font-semibold text-[#f0cb78]">
                  <Award className="w-3 h-3" />
                  Rekod Baharu
                </span>
              )}
            </div>
            <div className="mt-0.5 flex flex-wrap items-baseline gap-x-2">
              <h2 className="font-display text-2xl sm:text-3xl font-bold leading-none text-[#f4f6f2]">
                {species.localName}
              </h2>
              <p className="text-[10px] sm:text-[11px] italic text-[#aeb9b0] truncate">
                {species.scientificName} · {species.category}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setCollapsed(true)}
            title="Sembunyikan kad untuk lihat ikan 3D"
            className="inline-flex shrink-0 items-center gap-1 rounded-md border border-white/20 bg-[#16201a] px-2 py-1 text-[10px] sm:text-[11px] font-semibold text-[#d8e0d9] hover:border-[#d4a853]/70 hover:text-[#f0cb78] cursor-pointer whitespace-nowrap"
          >
            <Eye className="w-3 h-3 text-[#d4a853]" />
            <span>Lihat Ikan</span>
            <ChevronDown className="w-3 h-3" />
          </button>
        </div>

        {/* Compact 3-Column Metrics Strip */}
        <div className="mt-2.5 grid grid-cols-3 gap-2 border-y border-white/12 py-2">
          <div>
            <div className="inline-flex items-center gap-1 text-[10px] text-[#8c978e]">
              <Scale className="w-3 h-3" /> Berat
            </div>
            <div className="font-mono-num text-base sm:text-lg font-semibold leading-tight text-[#eef2ee]">
              {weightKg.toFixed(2)} kg
            </div>
          </div>
          <div>
            <div className="inline-flex items-center gap-1 text-[10px] text-[#8c978e]">
              <Ruler className="w-3 h-3" /> Panjang
            </div>
            <div className="font-mono-num text-base sm:text-lg font-semibold leading-tight text-[#eef2ee]">
              {lengthCm} cm
            </div>
          </div>
          <div>
            <div className="text-[10px] text-[#8c978e]">Ganjaran</div>
            <div className="font-mono-num text-base sm:text-lg font-semibold leading-tight text-[#f0cb78]">
              +RM {rewardRm}
            </div>
          </div>
        </div>

        {/* Short Bait Note (hidden on short landscape screens to keep card <=39dvh) */}
        <p className="kp-catch-desc mt-2 text-[11px] leading-snug text-[#bcc6be] line-clamp-2">
          Umpan: <strong className="text-[#eef2ee]">{baitName}</strong> · {species.description}
        </p>

        {/* Thumb-Friendly Release / Keep Actions */}
        <div className="mt-2.5 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onRelease}
            className="min-h-[40px] rounded-md border border-white/20 bg-[#16201a] px-3 py-2 text-xs sm:text-sm font-semibold text-[#eef2ee] hover:border-white/40 cursor-pointer whitespace-nowrap"
          >
            Lepaskan Ikan
          </button>
          <button
            type="button"
            onClick={onKeep}
            className="min-h-[40px] rounded-md bg-[#d4a853] px-3 py-2 text-xs sm:text-sm font-bold text-[#0b120e] hover:bg-[#e3ba68] cursor-pointer whitespace-nowrap"
          >
            Simpan (+RM {rewardRm})
          </button>
        </div>
      </div>
    </div>
  );
};
