import React from 'react';
import { X } from 'lucide-react';
import { CHARACTERS, getBait, getLine, getReel, getRod } from '../game/data';
import { PlayerProgress } from '../game/types';

interface ProfileModalProps {
  progress: PlayerProgress;
  onClose: () => void;
  onOpenCharacters: () => void;
}

export const ProfileModal: React.FC<ProfileModalProps> = ({
  progress,
  onClose,
  onOpenCharacters,
}) => {
  const angler = CHARACTERS[progress.selectedCharacter];
  const rod = getRod(progress.equippedRodId);
  const reel = getReel(progress.equippedReelId);
  const line = getLine(progress.equippedLineId);
  const bait = getBait(progress.equippedBaitId);

  const heaviest = progress.catches.reduce<number>((m, c) => Math.max(m, c.weightKg), 0);
  const longest = progress.catches.reduce<number>((m, c) => Math.max(m, c.lengthCm), 0);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-3 sm:p-6">
      <div className="w-full max-w-2xl overflow-hidden rounded-lg border border-white/15 bg-[#0f1712]">
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <h2 className="font-display text-2xl font-bold tracking-wide text-[#f2f4f0]">
            Profil Pemancing
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup profil"
            className="flex h-10 w-10 items-center justify-center rounded-md border border-white/15 bg-[#16201a] text-[#eef2ee] hover:border-[#d4a853]/60 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
            <img
              src={angler.referencePhoto}
              alt={angler.name}
              referrerPolicy="no-referrer"
              style={{ objectPosition: angler.photoObjectPosition }}
              className="h-24 w-24 rounded-lg object-cover border border-[#d4a853]/50"
            />
            <div className="flex-1">
              <div className="font-display text-3xl font-bold leading-none text-[#f2f4f0]">
                {angler.name}
              </div>
              <div className="mt-1 text-xs font-medium text-[#d4a853]">
                {angler.styleTitle} · {angler.hometown}
              </div>
              <p className="mt-2 text-xs leading-relaxed text-[#bcc6be]">{angler.bio}</p>
            </div>
            <button
              type="button"
              onClick={onOpenCharacters}
              className="rounded-md border border-white/20 bg-[#16201a] px-3.5 py-2 text-xs font-semibold text-[#eef2ee] hover:border-[#d4a853]/60 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Tukar Pemancing
            </button>
          </div>

          {/* Career Records */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 border-y border-white/10 py-4">
            <div>
              <div className="text-[11px] text-[#8c978e]">Dompet</div>
              <div className="mt-0.5 font-mono-num text-lg font-semibold text-[#f0cb78]">
                RM {progress.coinsRm}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-[#8c978e]">Jumlah Tangkapan</div>
              <div className="mt-0.5 font-mono-num text-lg font-semibold text-[#eef2ee]">
                {progress.totalLanded}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-[#8c978e]">Ikan Terberat</div>
              <div className="mt-0.5 font-mono-num text-lg font-semibold text-[#eef2ee]">
                {heaviest > 0 ? `${heaviest.toFixed(2)} kg` : '—'}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-[#8c978e]">Ikan Terpanjang</div>
              <div className="mt-0.5 font-mono-num text-lg font-semibold text-[#eef2ee]">
                {longest > 0 ? `${longest} cm` : '—'}
              </div>
            </div>
          </div>

          {/* Current Rig */}
          <div>
            <h3 className="text-xs font-semibold text-[#d4a853] mb-2">Kelengkapan Aktif</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              <div className="flex justify-between rounded-md bg-[#131d17] px-3 py-2 border border-white/10">
                <span className="text-[#8c978e]">Joran</span>
                <span className="text-[#eef2ee] font-medium">{rod.name}</span>
              </div>
              <div className="flex justify-between rounded-md bg-[#131d17] px-3 py-2 border border-white/10">
                <span className="text-[#8c978e]">Mesin</span>
                <span className="text-[#eef2ee] font-medium">{reel.name}</span>
              </div>
              <div className="flex justify-between rounded-md bg-[#131d17] px-3 py-2 border border-white/10">
                <span className="text-[#8c978e]">Tali</span>
                <span className="text-[#eef2ee] font-medium">{line.name}</span>
              </div>
              <div className="flex justify-between rounded-md bg-[#131d17] px-3 py-2 border border-white/10">
                <span className="text-[#8c978e]">Umpan / Gewang</span>
                <span className="text-[#eef2ee] font-medium">{bait.name}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
