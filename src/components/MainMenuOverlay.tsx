import React from 'react';
import {
  Anchor,
  BookOpen,
  Compass,
  MapPin,
  Settings,
  User,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { CHARACTER_LIST, CHARACTERS, FISH_LIST, getLocation } from '../game/data';
import { ActiveModal, CharacterId, GameSettings, PlayerProgress } from '../game/types';
import { PWAInstallButton } from './PWAInstallButton';

interface MainMenuOverlayProps {
  progress: PlayerProgress;
  settings: GameSettings;
  onStartFishing: () => void;
  onSelectCharacter: (id: CharacterId) => void;
  onOpenModal: (modal: ActiveModal) => void;
  onToggleMute: () => void;
}

export const MainMenuOverlay: React.FC<MainMenuOverlayProps> = ({
  progress,
  settings,
  onStartFishing,
  onSelectCharacter,
  onOpenModal,
  onToggleMute,
}) => {
  const activeChar = CHARACTERS[progress.selectedCharacter];
  const activeLoc = getLocation(progress.selectedLocationId);

  return (
    <div className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between p-4 sm:p-7">
      {/* Top gradient scrim for readability over 3D sky */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-[#0b120e]/85 via-[#0b120e]/40 to-transparent" />
      {/* Bottom gradient scrim */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-56 bg-gradient-to-t from-[#0b120e]/92 via-[#0b120e]/60 to-transparent" />

      {/* Top Navigation Bar */}
      <header className="pointer-events-auto relative z-10 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <span className="font-display text-xl sm:text-2xl font-bold tracking-wide text-[#f2f4f0] whitespace-nowrap shrink-0">
            Kampung Pisang
          </span>
        </div>

        <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-[#d2dcd4]">
          <button
            type="button"
            onClick={() => onOpenModal('characters')}
            className="hover:text-[#f0cb78] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Pemancing
          </button>
          <button
            type="button"
            onClick={() => onOpenModal('locations')}
            className="hover:text-[#f0cb78] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Lokasi
          </button>
          <button
            type="button"
            onClick={() => onOpenModal('tackle')}
            className="hover:text-[#f0cb78] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Alat &amp; Umpan
          </button>
          <button
            type="button"
            onClick={() => onOpenModal('collection')}
            className="hover:text-[#f0cb78] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Koleksi
          </button>
          <button
            type="button"
            onClick={() => onOpenModal('profile')}
            className="hover:text-[#f0cb78] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Profil
          </button>
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <span className="hidden sm:inline font-mono-num text-xs font-medium text-[#f0cb78] mr-2">
            RM {progress.coinsRm}
          </span>
          <PWAInstallButton compact />
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={settings.muted ? 'Hidupkan bunyi' : 'Senyapkan bunyi'}
            className="flex h-10 w-10 items-center justify-center rounded-md border border-white/15 bg-[#101914]/90 text-[#eef2ee] hover:border-[#d4a853]/60 transition-colors cursor-pointer"
          >
            {settings.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={() => onOpenModal('settings')}
            aria-label="Tetapan"
            className="flex h-10 w-10 items-center justify-center rounded-md border border-white/15 bg-[#101914]/90 text-[#eef2ee] hover:border-[#d4a853]/60 transition-colors cursor-pointer"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Center-Left Editorial Title & Primary CTA (leaving center-right open for live 3D angler & river) */}
      <div className="pointer-events-none relative z-10 flex flex-1 items-end justify-between pb-2 sm:pb-4">
        <div className="pointer-events-auto max-w-xl">
          <p className="text-xs sm:text-sm font-medium tracking-wide text-[#d4a853]">
            {activeLoc.name} · Batu Gajah, Perak
          </p>
          <h1 className="mt-1 font-display text-4xl sm:text-6xl font-bold leading-[0.95] tracking-tight text-[#f4f6f2] [text-wrap:balance]">
            Angler&apos;s Legend
          </h1>
          <p className="mt-2.5 max-w-md text-sm sm:text-[15px] leading-relaxed text-[#cfd8d0]">
            Memancing perairan tersembunyi Kampung Pisang. Pilih pemancing anda, sediakan kelengkapan, dan bertarung dengan spesies asli Perak.
          </p>

          {/* Selectable Angler Quick Toggle (POI & K.E. with real uploaded photos) */}
          <div className="mt-4 flex flex-wrap items-center gap-2.5">
            {CHARACTER_LIST.map((char) => {
              const selected = progress.selectedCharacter === char.id;
              return (
                <button
                  key={char.id}
                  type="button"
                  onClick={() => onSelectCharacter(char.id)}
                  className={`flex items-center gap-2.5 rounded-md border px-2.5 py-1.5 text-left transition-colors cursor-pointer ${
                    selected
                      ? 'border-[#d4a853] bg-[#1a261f]/95 text-[#f4f6f2]'
                      : 'border-white/15 bg-[#0e1611]/85 text-[#c7d1c8] hover:border-white/35'
                  }`}
                >
                  <img
                    src={char.referencePhoto}
                    alt={char.name}
                    referrerPolicy="no-referrer"
                    style={{ objectPosition: char.photoObjectPosition }}
                    className="h-9 w-9 rounded object-cover border border-white/15"
                  />
                  <div className="pr-1">
                    <div className="font-display text-base font-bold leading-none tracking-wide">
                      {char.name}
                    </div>
                    <div className="mt-0.5 text-[11px] text-[#aeb9b0]">
                      {char.id === 'poi' ? 'Lontaran' : 'Tarikan Berat'}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Primary Start Action */}
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onStartFishing}
              className="inline-flex items-center gap-2.5 rounded-md bg-[#d4a853] px-6 py-3 text-sm sm:text-base font-bold text-[#0b120e] hover:bg-[#e3ba68] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Anchor className="w-4 h-4" />
              Mula Memancing ({activeChar.name})
            </button>
            <button
              type="button"
              onClick={() => onOpenModal('characters')}
              className="inline-flex items-center gap-2 rounded-md border border-white/25 bg-[#101914]/90 px-4 py-3 text-sm font-semibold text-[#eef2ee] hover:border-[#d4a853]/70 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Users className="w-4 h-4" />
              Lihat Pemancing
            </button>
          </div>
        </div>

        {/* Bottom-right quiet active stats summary (desktop) */}
        <div className="hidden md:flex flex-col items-end gap-1.5 text-right text-xs text-[#c7d1c8]">
          <div className="font-medium text-[#eef2ee]">{activeLoc.name}</div>
          <div className="font-mono-num">
            {progress.totalLanded} Tangkapan · {Object.keys(progress.bestCatchBySpecies).length}/{FISH_LIST.length} Spesies
          </div>
        </div>
      </div>

      {/* Mobile Bottom Navigation Strip (<= 15% height cap) */}
      <div className="pointer-events-auto relative z-10 flex lg:hidden items-center justify-between gap-1 border-t border-white/10 pt-2.5">
        <button
          type="button"
          onClick={() => onOpenModal('characters')}
          className="flex flex-1 flex-col items-center gap-1 py-1 text-[11px] font-medium text-[#cfd8d0] hover:text-[#f0cb78] cursor-pointer"
        >
          <Users className="w-4 h-4" />
          Pemancing
        </button>
        <button
          type="button"
          onClick={() => onOpenModal('locations')}
          className="flex flex-1 flex-col items-center gap-1 py-1 text-[11px] font-medium text-[#cfd8d0] hover:text-[#f0cb78] cursor-pointer"
        >
          <MapPin className="w-4 h-4" />
          Lokasi
        </button>
        <button
          type="button"
          onClick={() => onOpenModal('tackle')}
          className="flex flex-1 flex-col items-center gap-1 py-1 text-[11px] font-medium text-[#cfd8d0] hover:text-[#f0cb78] cursor-pointer"
        >
          <Compass className="w-4 h-4" />
          Alatan
        </button>
        <button
          type="button"
          onClick={() => onOpenModal('collection')}
          className="flex flex-1 flex-col items-center gap-1 py-1 text-[11px] font-medium text-[#cfd8d0] hover:text-[#f0cb78] cursor-pointer"
        >
          <BookOpen className="w-4 h-4" />
          Log
        </button>
        <button
          type="button"
          onClick={() => onOpenModal('profile')}
          className="flex flex-1 flex-col items-center gap-1 py-1 text-[11px] font-medium text-[#cfd8d0] hover:text-[#f0cb78] cursor-pointer"
        >
          <User className="w-4 h-4" />
          Profil
        </button>
      </div>
    </div>
  );
};
