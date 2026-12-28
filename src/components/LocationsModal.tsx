import React, { useState } from 'react';
import { Anchor, Compass, MapPin, X } from 'lucide-react';
import { LOCATIONS } from '../game/data';
import { LocationInfo } from '../game/types';

interface LocationsModalProps {
  onClose: () => void;
  onStartSungaiKinta: () => void;
}

export const LocationsModal: React.FC<LocationsModalProps> = ({
  onClose,
  onStartSungaiKinta,
}) => {
  const [selectedLoc, setSelectedLoc] = useState<LocationInfo>(LOCATIONS[0]);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-3 sm:p-6">
      <div className="flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-lg border border-white/15 bg-[#0f1712]">
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-wide text-[#f2f4f0]">
              Kampung Pisang Fishing Map
            </h2>
            <p className="text-xs text-[#aeb9b0]">
              Batu Gajah, Perak · Sungai Kinta is open for live 3D fishing. Additional mining lakes are scheduled next.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-10 w-10 items-center justify-center rounded-md border border-white/15 bg-[#16201a] text-[#eef2ee] hover:border-[#d4a853]/60 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="custom-scroll grid flex-1 grid-cols-1 lg:grid-cols-12 gap-5 overflow-y-auto p-5">
          {/* Stylized kampung water map */}
          <div className="lg:col-span-7 flex flex-col gap-3">
            <div className="relative h-72 sm:h-80 w-full overflow-hidden rounded-lg border border-white/12 bg-[#14201a]">
              {/* Stylized Sungai Kinta winding river ribbon */}
              <svg
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                className="absolute inset-0 h-full w-full"
              >
                <defs>
                  <linearGradient id="riverGrad" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#265249" />
                    <stop offset="100%" stopColor="#1b3a34" />
                  </linearGradient>
                </defs>
                {/* Background terrain grid contour lines */}
                <path d="M0,20 Q30,12 60,22 T100,18" fill="none" stroke="#26382d" strokeWidth="0.6" />
                <path d="M0,78 Q35,68 65,80 T100,72" fill="none" stroke="#26382d" strokeWidth="0.6" />
                {/* Railway line track hint on left */}
                <line x1="12" y1="0" x2="18" y2="100" stroke="#474d49" strokeWidth="0.9" strokeDasharray="2,2" />
                {/* Sungai Kinta curve */}
                <path
                  d="M0,45 C22,42 36,52 52,49 C68,46 82,36 100,40"
                  fill="none"
                  stroke="url(#riverGrad)"
                  strokeWidth="6.5"
                  strokeLinecap="round"
                />
                {/* Mining lake shapes */}
                <ellipse cx="24" cy="32" rx="7" ry="4.5" fill="#1e423b" />
                <ellipse cx="68" cy="28" rx="8" ry="4.5" fill="#1e423b" />
                <ellipse cx="74" cy="62" rx="6.5" ry="4" fill="#1e423b" />
                <ellipse cx="30" cy="70" rx="6" ry="3.8" fill="#1e423b" />
                <ellipse cx="56" cy="78" rx="9" ry="5" fill="#1e423b" />
                <ellipse cx="16" cy="56" rx="4.5" ry="3" fill="#1e423b" />
              </svg>

              <div className="pointer-events-none absolute left-3 top-3 inline-flex items-center gap-1.5 text-[11px] font-medium text-[#aeb9b0]">
                <Compass className="w-3.5 h-3.5 text-[#d4a853]" />
                Kampung Pisang Waters
              </div>

              {LOCATIONS.map((loc) => {
                const isSel = selectedLoc.id === loc.id;
                return (
                  <button
                    key={loc.id}
                    type="button"
                    onClick={() => setSelectedLoc(loc)}
                    style={{ left: `${loc.mapX}%`, top: `${loc.mapY}%` }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-full border transition-transform cursor-pointer ${
                      loc.playable
                        ? 'border-[#f0cb78] bg-[#d4a853] text-[#0b120e]'
                        : 'border-white/35 bg-[#1b2922] text-[#cfd8d0]'
                    } ${isSel ? 'scale-125 ring-2 ring-[#f0cb78]/50' : 'hover:scale-110'}`}
                    title={loc.name}
                  >
                    <MapPin className="w-3.5 h-3.5" />
                  </button>
                );
              })}
            </div>

            {/* Spot selector list */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {LOCATIONS.map((loc) => (
                <button
                  key={loc.id}
                  type="button"
                  onClick={() => setSelectedLoc(loc)}
                  className={`flex items-center justify-between gap-2 rounded-md border px-3 py-2 text-left transition-colors cursor-pointer ${
                    selectedLoc.id === loc.id
                      ? 'border-[#d4a853] bg-[#1a261f] text-[#f2f4f0]'
                      : 'border-white/10 bg-[#131d17] text-[#c7d1c8] hover:border-white/25'
                  }`}
                >
                  <span className="truncate text-xs font-medium">{loc.name}</span>
                  <span className={`shrink-0 text-[11px] font-medium ${loc.playable ? 'text-[#f0cb78]' : 'text-[#8c978e]'}`}>
                    {loc.playable ? 'Playable' : 'Planned'}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Selected Location Details */}
          <div className="lg:col-span-5 flex flex-col justify-between rounded-lg border border-white/12 bg-[#131d17] p-5">
            <div>
              <div className="text-xs font-medium text-[#d4a853]">
                {selectedLoc.waterType} · {selectedLoc.difficultyLabel}
              </div>
              <h3 className="mt-1 font-display text-3xl font-bold leading-tight text-[#f2f4f0]">
                {selectedLoc.name}
              </h3>
              <p className="mt-0.5 text-xs text-[#aeb9b0]">{selectedLoc.subtitle}</p>
              <p className="mt-3 text-sm leading-relaxed text-[#cfd8d0]">
                {selectedLoc.atmosphere}
              </p>

              <div className="mt-5 space-y-3 border-t border-white/10 pt-4 text-xs">
                <div className="flex justify-between gap-4">
                  <span className="text-[#8c978e]">Depth Range</span>
                  <span className="font-mono-num text-[#eef2ee]">{selectedLoc.depthMeters}</span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-[#8c978e]">Riverbed / Structure</span>
                  <span className="text-right text-[#eef2ee]">{selectedLoc.bottomType}</span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-[#8c978e]">Known Species</span>
                  <span className="text-right text-[#eef2ee]">{selectedLoc.speciesList.join(' · ')}</span>
                </div>
              </div>

              {selectedLoc.isDraftName && (
                <p className="mt-4 text-xs leading-relaxed text-[#d4a853]">
                  Working location name — subject to confirmation by Kampung Pisang residents.
                </p>
              )}
            </div>

            <div className="mt-6 pt-4 border-t border-white/10">
              {selectedLoc.playable ? (
                <button
                  type="button"
                  onClick={onStartSungaiKinta}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#d4a853] py-3 text-sm font-bold text-[#0b120e] hover:bg-[#e3ba68] cursor-pointer"
                >
                  <Anchor className="w-4 h-4" />
                  Launch Sungai Kinta
                </button>
              ) : (
                <div className="space-y-2.5">
                  <p className="text-xs text-[#aeb9b0]">
                    This location is mapped for the next expansion phase. Launch Sungai Kinta to fish right now.
                  </p>
                  <button
                    type="button"
                    onClick={onStartSungaiKinta}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-md border border-[#d4a853]/70 bg-[#1a261f] py-2.5 text-sm font-semibold text-[#f0cb78] hover:bg-[#23332a] cursor-pointer"
                  >
                    <Anchor className="w-4 h-4" />
                    Fish Sungai Kinta Instead
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
