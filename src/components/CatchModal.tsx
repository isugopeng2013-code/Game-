import React from 'react';
import { Award, Scale, Ruler } from 'lucide-react';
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
  const { species, weightKg, lengthCm, rewardRm, isPersonalBestWeight, isPersonalBestLength, baitName } =
    payload;

  return (
    <div className="pointer-events-none fixed inset-0 z-30 flex items-end sm:items-center justify-center p-4 pb-8 sm:p-6">
      <div className="pointer-events-auto w-full max-w-md rounded-lg border border-[#d4a853]/70 bg-[#0e1611]/95 p-5 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-[#d4a853]">
              Sungai Kinta Catch
            </p>
            <h2 className="font-display text-4xl font-bold leading-none text-[#f4f6f2] mt-1">
              {species.localName}
            </h2>
            <p className="mt-1 text-xs italic text-[#aeb9b0]">
              {species.scientificName} · {species.category}
            </p>
          </div>
          {(isPersonalBestWeight || isPersonalBestLength) && (
            <span className="inline-flex items-center gap-1 rounded bg-[#233226] px-2 py-1 text-[11px] font-semibold text-[#f0cb78]">
              <Award className="w-3.5 h-3.5" />
              New Best
            </span>
          )}
        </div>

        <div className="mt-5 grid grid-cols-3 gap-3 border-y border-white/12 py-3.5">
          <div>
            <div className="inline-flex items-center gap-1 text-[11px] text-[#8c978e]">
              <Scale className="w-3 h-3" /> Weight
            </div>
            <div className="mt-0.5 font-mono-num text-xl font-semibold text-[#eef2ee]">
              {weightKg.toFixed(2)} kg
            </div>
          </div>
          <div>
            <div className="inline-flex items-center gap-1 text-[11px] text-[#8c978e]">
              <Ruler className="w-3 h-3" /> Length
            </div>
            <div className="mt-0.5 font-mono-num text-xl font-semibold text-[#eef2ee]">
              {lengthCm} cm
            </div>
          </div>
          <div>
            <div className="text-[11px] text-[#8c978e]">Reward</div>
            <div className="mt-0.5 font-mono-num text-xl font-semibold text-[#f0cb78]">
              +RM {rewardRm}
            </div>
          </div>
        </div>

        <p className="mt-3 text-xs leading-relaxed text-[#bcc6be]">
          Caught on <strong className="text-[#eef2ee]">{baitName}</strong>. {species.description}
        </p>

        <div className="mt-5 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={onRelease}
            className="rounded-md border border-white/20 bg-[#16201a] py-2.5 text-sm font-semibold text-[#eef2ee] hover:border-white/40 cursor-pointer"
          >
            Release Fish
          </button>
          <button
            type="button"
            onClick={onKeep}
            className="rounded-md bg-[#d4a853] py-2.5 text-sm font-bold text-[#0b120e] hover:bg-[#e3ba68] cursor-pointer"
          >
            Keep (+RM {rewardRm})
          </button>
        </div>
      </div>
    </div>
  );
};
