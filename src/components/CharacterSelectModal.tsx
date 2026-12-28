import React from 'react';
import { Anchor, Check, X } from 'lucide-react';
import { CHARACTER_LIST } from '../game/data';
import { CharacterId } from '../game/types';

interface CharacterSelectModalProps {
  selectedId: CharacterId;
  onSelect: (id: CharacterId) => void;
  onClose: () => void;
  onConfirmAndFish: () => void;
}

export const CharacterSelectModal: React.FC<CharacterSelectModalProps> = ({
  selectedId,
  onSelect,
  onClose,
  onConfirmAndFish,
}) => {
  return (
    <div className="pointer-events-none fixed inset-0 z-40 flex flex-col justify-between p-4 sm:p-6">
      {/* Keep middle open on wide screens so player can inspect the live 3D fisherman rotating in real time! */}
      <div className="pointer-events-auto flex items-center justify-between gap-4 rounded-lg border border-white/15 bg-[#0f1712]/94 px-4 py-3">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-wide text-[#f2f4f0]">
            Pilih Pemancing
          </h2>
          <p className="text-xs text-[#aeb9b0]">
            Seret pada paparan sungai untuk memeriksa pemancing dalam 3D. Identiti gambar rujukan asal dikekalkan.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup pilihan pemancing"
          className="flex h-10 w-10 items-center justify-center rounded-md border border-white/15 bg-[#16201a] text-[#eef2ee] hover:border-[#d4a853]/60 cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Bottom selection dock showing BOTH POI and K.E. with their exact reference photographs */}
      <div className="pointer-events-auto mx-auto w-full max-w-4xl rounded-lg border border-white/15 bg-[#0f1712]/95 p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {CHARACTER_LIST.map((char) => {
            const active = selectedId === char.id;
            return (
              <button
                key={char.id}
                type="button"
                onClick={() => onSelect(char.id)}
                className={`flex gap-3.5 rounded-lg border p-3 text-left transition-colors cursor-pointer ${
                  active
                    ? 'border-[#d4a853] bg-[#1a261f]'
                    : 'border-white/12 bg-[#131d17] hover:border-white/30'
                }`}
              >
                <img
                  src={char.referencePhoto}
                  alt={`Potret rujukan ${char.name}`}
                  referrerPolicy="no-referrer"
                  style={{ objectPosition: char.photoObjectPosition }}
                  className="h-24 w-24 shrink-0 rounded-md object-cover border border-white/15"
                />
                <div className="flex flex-1 flex-col justify-between min-w-0">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-2xl font-bold tracking-wide text-[#f2f4f0]">
                        {char.name}
                      </span>
                      {active && (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#f0cb78]">
                          <Check className="w-3.5 h-3.5" /> Dipilih
                        </span>
                      )}
                    </div>
                    <p className="text-xs font-medium text-[#d4a853]">
                      {char.styleTitle}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-[#bcc6be] line-clamp-2">
                      {char.bio}
                    </p>
                  </div>

                  <div className="mt-2 flex items-center gap-3 text-[11px] font-mono-num text-[#aeb9b0]">
                    <span>{char.preferredTechnique}</span>
                    {char.castBonus > 0 && (
                      <span className="text-[#f0cb78]">+8% Lontaran</span>
                    )}
                    {char.dragBonus > 0 && (
                      <span className="text-[#f0cb78]">+8% Brek</span>
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        <div className="mt-3.5 flex items-center justify-between gap-3 border-t border-white/10 pt-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-white/15 px-4 py-2 text-sm font-medium text-[#cfd8d0] hover:text-white cursor-pointer"
          >
            Kembali ke Menu
          </button>
          <button
            type="button"
            onClick={onConfirmAndFish}
            className="inline-flex items-center gap-2 rounded-md bg-[#d4a853] px-5 py-2 text-sm font-bold text-[#0b120e] hover:bg-[#e3ba68] cursor-pointer"
          >
            <Anchor className="w-4 h-4" />
            Mula Memancing
          </button>
        </div>
      </div>
    </div>
  );
};
