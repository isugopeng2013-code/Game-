import React, { useState } from 'react';
import { Trophy, X } from 'lucide-react';
import { FISH_LIST, FUTURE_CATALOG_SPECIES } from '../game/data';
import { PlayerProgress } from '../game/types';

interface CollectionModalProps {
  progress: PlayerProgress;
  onClose: () => void;
}

const DEPTH_ZONE_LABEL: Record<string, string> = {
  bottom: 'Dasar',
  mid: 'Pertengahan',
  surface: 'Permukaan',
};

export const CollectionModal: React.FC<CollectionModalProps> = ({ progress, onClose }) => {
  const [view, setView] = useState<'caught' | 'catalog'>('caught');

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-3 sm:p-6">
      <div className="flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-lg border border-white/15 bg-[#0f1712]">
        <div className="flex items-center justify-between gap-4 border-b border-white/10 px-5 py-4">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-wide text-[#f2f4f0]">
              Koleksi &amp; Rekod Ikan
            </h2>
            <p className="text-xs text-[#aeb9b0]">
              <span className="font-mono-num">{progress.totalLanded}</span> jumlah tangkapan ·{' '}
              <span className="font-mono-num">{Object.keys(progress.bestCatchBySpecies).length}/3</span> spesies Kampung Pisang direkodkan
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup koleksi"
            className="flex h-10 w-10 items-center justify-center rounded-md border border-white/15 bg-[#16201a] text-[#eef2ee] hover:border-[#d4a853]/60 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex gap-1 border-b border-white/10 bg-[#0c130f] px-4 py-2">
          <button
            type="button"
            onClick={() => setView('caught')}
            className={`rounded-md px-3.5 py-2 text-xs font-semibold cursor-pointer ${
              view === 'caught' ? 'bg-[#1f2e25] text-[#f0cb78]' : 'text-[#aeb9b0] hover:text-white'
            }`}
          >
            Spesies Aktif &amp; Log
          </button>
          <button
            type="button"
            onClick={() => setView('catalog')}
            className={`rounded-md px-3.5 py-2 text-xs font-semibold cursor-pointer ${
              view === 'catalog' ? 'bg-[#1f2e25] text-[#f0cb78]' : 'text-[#aeb9b0] hover:text-white'
            }`}
          >
            Pelan Hala Tuju Kampung Pisang ({FUTURE_CATALOG_SPECIES.length})
          </button>
        </div>

        <div className="custom-scroll flex-1 overflow-y-auto p-5">
          {view === 'caught' ? (
            <div className="space-y-6">
              {/* 3 Playable Sungai Kinta Species Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                {FISH_LIST.map((sp) => {
                  const best = progress.bestCatchBySpecies[sp.id];
                  return (
                    <div
                      key={sp.id}
                      className={`rounded-lg border p-4 ${
                        best ? 'border-[#d4a853]/60 bg-[#17231c]' : 'border-white/12 bg-[#131d17]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="font-display text-2xl font-bold text-[#f2f4f0]">
                            {sp.localName}
                          </h3>
                          <p className="text-[11px] italic text-[#9da8a0]">{sp.scientificName}</p>
                        </div>
                        {best && <Trophy className="w-4 h-4 text-[#f0cb78] shrink-0 mt-1" />}
                      </div>
                      <p className="mt-2 text-xs leading-relaxed text-[#bcc6be]">
                        {sp.description}
                      </p>
                      <div className="mt-4 space-y-1 border-t border-white/10 pt-3 text-xs font-mono-num">
                        <div className="flex justify-between">
                          <span className="text-[#8c978e]">Rekod Berat</span>
                          <span className="text-[#eef2ee]">
                            {best ? `${best.weightKg.toFixed(2)} kg` : '—'}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-[#8c978e]">Rekod Panjang</span>
                          <span className="text-[#eef2ee]">
                            {best ? `${best.lengthCm} cm` : '—'}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-[#8c978e]">Zon Habitat</span>
                          <span className="text-[#d4a853]">{DEPTH_ZONE_LABEL[sp.depthZone] ?? sp.depthZone}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Recent Catch History */}
              <div>
                <h3 className="font-display text-lg font-bold tracking-wide text-[#f2f4f0] mb-3">
                  Tangkapan Terkini
                </h3>
                {progress.catches.length === 0 ? (
                  <p className="rounded-lg border border-white/10 bg-[#131d17] p-6 text-center text-sm text-[#9da8a0]">
                    Belum ada ikan direkodkan. Lontar pancing ke perairan Kampung Pisang untuk mencatat Baung, Lampam atau Haruan pertama anda.
                  </p>
                ) : (
                  <div className="overflow-x-auto rounded-lg border border-white/10">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-[#141f18] text-[#aeb9b0]">
                        <tr>
                          <th className="px-4 py-2.5 font-medium">Spesies</th>
                          <th className="px-4 py-2.5 font-medium">Pemancing</th>
                          <th className="px-4 py-2.5 font-medium">Berat</th>
                          <th className="px-4 py-2.5 font-medium">Panjang</th>
                          <th className="px-4 py-2.5 font-medium">Umpan</th>
                          <th className="px-4 py-2.5 font-medium text-right">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/8 bg-[#101813]">
                        {progress.catches.slice(0, 25).map((c) => (
                          <tr key={c.id} className="hover:bg-[#16211b]">
                            <td className="px-4 py-2.5 font-semibold text-[#f2f4f0]">
                              {c.speciesName}
                            </td>
                            <td className="px-4 py-2.5 uppercase text-[#cfd8d0]">{c.anglerId === 'ke' ? 'K.E.' : 'POI'}</td>
                            <td className="px-4 py-2.5 font-mono-num text-[#eef2ee]">
                              {c.weightKg.toFixed(2)} kg
                            </td>
                            <td className="px-4 py-2.5 font-mono-num text-[#eef2ee]">{c.lengthCm} cm</td>
                            <td className="px-4 py-2.5 text-[#aeb9b0]">{c.baitUsed}</td>
                            <td className="px-4 py-2.5 text-right text-[#d4a853]">
                              {c.released ? 'Dilepaskan' : `+RM ${c.rewardRm}`}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {FUTURE_CATALOG_SPECIES.map((sp) => (
                <div
                  key={sp.localName}
                  className="rounded-lg border border-white/10 bg-[#131d17] p-3.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="font-display text-lg font-bold text-[#eef2ee]">{sp.localName}</h4>
                    <span className="text-[11px] text-[#8c978e]">{sp.note}</span>
                  </div>
                  <p className="text-[11px] italic text-[#9da8a0]">{sp.scientificName}</p>
                  <p className="mt-1.5 text-xs text-[#cfd8d0]">{sp.group}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
