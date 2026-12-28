import React from 'react';
import {
  Anchor,
  ChevronLeft,
  ChevronRight,
  CloudRain,
  Disc,
  Eye,
  Home,
  Layers,
  MapPin,
  Minus,
  Plus,
  RotateCcw,
  Settings,
  Sun,
  Volume2,
  VolumeX,
  Wrench,
} from 'lucide-react';
import { CHARACTERS, getBait, getLine, getLocation, getReel, getRod } from '../game/data';
import { CameraMode, GameSettings, HudSnapshot, PlayerProgress } from '../game/types';
import { RotaryReelCrank } from './RotaryReelCrank';

interface GameHUDProps {
  hud: HudSnapshot;
  progress: PlayerProgress;
  settings: GameSettings;
  cameraMode: CameraMode;
  onToggleCamera: () => void;
  onCycleAtmosphere: () => void;
  onCycleDepth: () => void;
  onOpenLocations: () => void;
  onOpenTackle: () => void;
  onOpenSettings: () => void;
  onBackToMenu: () => void;
  onToggleMute: () => void;
  onStartChargeCast: () => void;
  onReleaseCast: () => void;
  onHook: () => void;
  onCrankVelocity: (radPerSec: number) => void;
  onEaseStart: () => void;
  onEaseStop: () => void;
  onLandFish: () => void;
  onRetrieve: () => void;
  onAdjustDrag: (delta: number) => void;
  onWalkStart: (dir: number) => void;
  onWalkStop: () => void;
  onResetAfterEnd: () => void;
}

export const GameHUD: React.FC<GameHUDProps> = ({
  hud,
  progress,
  settings,
  cameraMode,
  onToggleCamera,
  onCycleAtmosphere,
  onCycleDepth,
  onOpenLocations,
  onOpenTackle,
  onOpenSettings,
  onBackToMenu,
  onToggleMute,
  onStartChargeCast,
  onReleaseCast,
  onHook,
  onCrankVelocity,
  onEaseStart,
  onEaseStop,
  onLandFish,
  onRetrieve,
  onAdjustDrag,
  onWalkStart,
  onWalkStop,
  onResetAfterEnd,
}) => {
  const angler = CHARACTERS[progress.selectedCharacter];
  const activeLoc = getLocation(progress.selectedLocationId);
  const shortLocName = activeLoc.name.split('–')[0].trim();
  const bait = getBait(progress.equippedBaitId);
  const rod = getRod(progress.equippedRodId);
  const reel = getReel(progress.equippedReelId);
  const line = getLine(progress.equippedLineId);

  const tensionPct = Math.round(hud.tension * 100);
  const tensionColor =
    hud.tension > 0.85
      ? 'bg-red-500'
      : hud.tension > 0.62
        ? 'bg-amber-400'
        : 'bg-emerald-500';

  const isFighting = hud.phase === 'fighting' || hud.phase === 'landing';
  const isWaiting = hud.phase === 'floating' || hud.phase === 'nibble';

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-2.5 sm:p-3.5">
      {/* Subtle top edge vignette so icons remain crisp over bright golden skies */}
      <div className="pointer-events-none fixed inset-x-0 top-0 h-20 bg-gradient-to-b from-[#0b110d]/70 to-transparent -z-10" />

      {/* ULTRA-CLEAN TOP EDGE BAR (Angler + RM + Location left | Compact icon tools right) */}
      <div className="pointer-events-auto flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          {/* Identity-locked angler portrait & compact spot readout */}
          <div className="flex items-center gap-2 rounded-md border border-white/15 bg-[#0d1410]/85 px-2 py-1 min-w-0">
            <img
              src={angler.referencePhoto}
              alt={angler.name}
              referrerPolicy="no-referrer"
              style={{ objectPosition: angler.photoObjectPosition }}
              className="h-7 w-7 rounded object-cover border border-[#d4a853]/60 shrink-0"
            />
            <div className="min-w-0 leading-tight">
              <div className="font-display text-sm font-bold tracking-wide text-[#f2f4f0] truncate">
                {angler.name} · {shortLocName}
              </div>
              <div className="font-mono-num text-[10px] text-[#cfd8d0] truncate">
                <span className="text-[#f0cb78] font-semibold">RM {progress.coinsRm}</span>
                <span className="mx-1.5 text-white/25">|</span>
                {progress.totalLanded} Caught
              </div>
            </div>
          </div>
        </div>

        {/* Compact Top-Right Utility Icons */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onCycleAtmosphere}
            title="Cycle time of day & weather"
            className="inline-flex h-8 sm:h-9 items-center gap-1 rounded-md border border-white/15 bg-[#0d1410]/85 px-2 text-[11px] font-medium text-[#eef2ee] hover:border-[#d4a853]/65 cursor-pointer"
          >
            {settings.weather === 'rain' ? (
              <CloudRain className="w-3.5 h-3.5 text-[#d4a853]" />
            ) : (
              <Sun className="w-3.5 h-3.5 text-[#d4a853]" />
            )}
            <span className="hidden md:inline capitalize">{settings.timeOfDay}</span>
          </button>
          <button
            type="button"
            onClick={onToggleCamera}
            title="Toggle First-Person / Third-Person Camera"
            className="inline-flex h-8 sm:h-9 items-center gap-1 rounded-md border border-white/15 bg-[#0d1410]/85 px-2 text-[11px] font-semibold text-[#eef2ee] hover:border-[#d4a853]/65 cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5 text-[#d4a853]" />
            <span>{cameraMode === 'third' ? '3P' : '1P'}</span>
          </button>
          <button
            type="button"
            onClick={onOpenLocations}
            title="Fishing Map"
            aria-label="Fishing Map"
            className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-md border border-white/15 bg-[#0d1410]/85 text-[#eef2ee] hover:border-[#d4a853]/65 cursor-pointer"
          >
            <MapPin className="w-3.5 h-3.5 text-[#d4a853]" />
          </button>
          <button
            type="button"
            onClick={onOpenTackle}
            title="Tackle Box"
            aria-label="Tackle Box"
            className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-md border border-white/15 bg-[#0d1410]/85 text-[#eef2ee] hover:border-[#d4a853]/65 cursor-pointer"
          >
            <Wrench className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={settings.muted ? 'Unmute audio' : 'Mute audio'}
            className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-md border border-white/15 bg-[#0d1410]/85 text-[#eef2ee] hover:border-[#d4a853]/65 cursor-pointer"
          >
            {settings.muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Settings"
            className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-md border border-white/15 bg-[#0d1410]/85 text-[#eef2ee] hover:border-[#d4a853]/65 cursor-pointer"
          >
            <Settings className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onBackToMenu}
            aria-label="Main Menu"
            className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-md border border-white/15 bg-[#0d1410]/85 text-[#eef2ee] hover:border-[#d4a853]/65 cursor-pointer"
          >
            <Home className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* CENTER OPEN VIEWPORT (only shows compact Bite prompt or Charge meter when active) */}
      <div className="pointer-events-none relative flex flex-1 items-center justify-center">
        {hud.phase === 'bite' && (
          <div className="pointer-events-auto flex flex-col items-center gap-2">
            <button
              type="button"
              onClick={onHook}
              className="rounded-lg border-2 border-[#f0cb78] bg-[#b53729] px-9 py-3.5 font-display text-3xl font-bold tracking-wider text-white shadow-xl active:scale-95 transition-transform cursor-pointer"
            >
              HOOK NOW!
            </button>
            <div className="h-1.5 w-44 overflow-hidden rounded-full bg-black/60">
              <div
                className="h-full bg-[#f0cb78] transition-all duration-75"
                style={{ width: `${Math.round(hud.biteTimeLeft * 100)}%` }}
              />
            </div>
          </div>
        )}

        {/* Right-Side Edge Action Buttons (Depth + Retrieve) when unobstructed */}
        {!isFighting && (
          <div className="pointer-events-auto absolute right-0.5 sm:right-1 bottom-4 flex flex-col items-center gap-2.5">
            <button
              type="button"
              onClick={onCycleDepth}
              title="Cycle rig depth (X)"
              className="group relative flex h-12 w-12 flex-col items-center justify-center rounded-full border border-white/30 bg-[#0d1410]/80 text-[#eef2ee] hover:border-[#d4a853] transition-colors cursor-pointer"
            >
              <span className="hidden sm:block absolute -top-2 right-0 rounded border border-white/25 bg-[#1a221c] px-1 text-[9px] font-mono font-bold text-[#f0cb78]">
                X
              </span>
              <Layers className="w-3.5 h-3.5 text-[#d4a853]" />
              <span className="font-mono-num text-[10px] font-semibold leading-none mt-0.5">
                {hud.targetDepthM.toFixed(1)}m
              </span>
            </button>
          </div>
        )}

        {/* Left-Side Retrieve (Stow) Circular Control when line is cast */}
        {isWaiting && (
          <div className="pointer-events-auto absolute left-0.5 sm:left-1 bottom-4">
            <button
              type="button"
              onClick={onRetrieve}
              title="Retrieve line (Q)"
              className="relative flex h-12 w-12 flex-col items-center justify-center rounded-full border border-white/30 bg-[#0d1410]/80 text-[#eef2ee] hover:border-[#d4a853] transition-colors cursor-pointer"
            >
              <span className="hidden sm:block absolute -top-2 left-0 rounded border border-white/25 bg-[#1a221c] px-1 text-[9px] font-mono font-bold text-[#f0cb78]">
                Q
              </span>
              <RotateCcw className="w-4 h-4 text-[#d4a853]" />
              <span className="text-[9px] font-semibold leading-none mt-0.5">Stow</span>
            </button>
          </div>
        )}
      </div>

      {/* UNIFIED EDGE-PINNED BOTTOM LAYER */}
      <div className="pointer-events-none flex flex-col gap-2">
        {/* Compact obstacle notice while line is waiting */}
        {isWaiting && hud.snagActive && (
          <div className="mx-auto rounded-md border border-yellow-400/70 bg-[#1a160c]/90 px-3 py-1 text-[11px] font-semibold text-yellow-200 animate-pulse">
            Obstacle: {hud.snagObstacleLabel ?? 'Rock/Log'} — Walk A/D or reel gently
          </div>
        )}

        {/* Cast Power Bar when charging */}
        {hud.phase === 'charging' && (
          <div className="mx-auto w-full max-w-xs rounded-md border border-[#d4a853]/70 bg-[#0d1410]/90 px-3.5 py-2">
            <div className="flex items-center justify-between text-[11px] mb-1">
              <span className="font-semibold text-[#f0cb78]">Cast Power</span>
              <span className="font-mono-num text-[#eef2ee]">{Math.round(hud.castPower * 100)}%</span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded bg-black/60">
              <div
                className="h-full bg-gradient-to-r from-emerald-500 via-[#d4a853] to-orange-500"
                style={{ width: `${Math.round(hud.castPower * 100)}%` }}
              />
            </div>
          </div>
        )}

        {/* Compact Fight Tension & Stamina Strip */}
        {isFighting && (
          <div
            className={`mx-auto w-full max-w-lg rounded-md border px-3 py-2 transition-colors duration-100 ${
              hud.fightWarning === 'snap'
                ? 'border-red-500/80 bg-[#1a0f0e]/92'
                : hud.fightWarning === 'snag'
                  ? 'border-yellow-400/80 bg-[#1c170b]/92'
                  : hud.fightWarning === 'slack'
                    ? 'border-sky-400/75 bg-[#0e151d]/92'
                    : hud.fightWarning === 'surge_slip'
                      ? 'border-orange-400/75 bg-[#1b130d]/92'
                      : 'border-white/15 bg-[#0d1410]/88'
            }`}
          >
            <div className="flex items-center justify-between gap-2 text-xs mb-1">
              <div className="flex items-center gap-2 min-w-0">
                <span className="font-display text-sm font-bold tracking-wide text-[#f2f4f0] truncate">
                  {hud.hookedFishName ?? 'Fish'} ·{' '}
                  {hud.fishSurging
                    ? 'Surging Run!'
                    : hud.fightStage === 'near_bank'
                      ? 'Tired — Near Bank'
                      : 'Steady'}
                </span>
                {hud.fightWarning !== 'none' && (
                  <span
                    className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider animate-pulse ${
                      hud.fightWarning === 'snap'
                        ? 'bg-red-500/25 text-red-200 border border-red-400/60'
                        : hud.fightWarning === 'snag'
                          ? 'bg-yellow-500/25 text-yellow-200 border border-yellow-400/60'
                          : hud.fightWarning === 'slack'
                            ? 'bg-sky-500/25 text-sky-200 border border-sky-400/60'
                            : 'bg-orange-500/25 text-orange-200 border border-orange-400/60'
                    }`}
                  >
                    {hud.fightWarning === 'snap'
                      ? 'Snap Risk'
                      : hud.fightWarning === 'snag'
                        ? `Snag: ${hud.snagObstacleLabel ?? 'Obstacle'}`
                        : hud.fightWarning === 'slack'
                          ? 'Slack'
                          : 'Drag Slip'}
                  </span>
                )}
              </div>
              <span className="font-mono-num text-[#cfd8d0] shrink-0 text-[11px]">
                {hud.lineDistanceM.toFixed(1)} m · {tensionPct}%
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded bg-black/60 border border-white/10">
              <div className={`h-full transition-all duration-75 ${tensionColor}`} style={{ width: `${tensionPct}%` }} />
            </div>
            <div className="mt-1 flex items-center justify-between text-[10px] text-[#aeb9b0]">
              <span>
                Stamina
                {hud.crankResistance > 0.25 && (
                  <span className="ml-1.5 text-[#d4a853]">· Load {Math.round(hud.crankResistance * 100)}%</span>
                )}
              </span>
              <span className="font-mono-num">{Math.round(hud.fishStamina * 100)}%</span>
            </div>
            <div className="mt-0.5 h-1 w-full overflow-hidden rounded bg-black/50">
              <div className="h-full bg-[#d4a853]" style={{ width: `${Math.round(hud.fishStamina * 100)}%` }} />
            </div>
          </div>
        )}

        {/* BOTTOM EDGE DOCK: Walk arrows (left) | Quick Tackle Slots (center) | Drag + Cast/Rotary Crank (right) */}
        <div className="pointer-events-auto flex items-end justify-between gap-2">
          {/* Bottom-Left: Minimal Bank Walk Arrows */}
          <div className="flex items-center gap-1 shrink-0 pb-0.5">
            <button
              type="button"
              aria-label="Walk left"
              onPointerDown={() => onWalkStart(-1)}
              onPointerUp={onWalkStop}
              onPointerLeave={onWalkStop}
              onPointerCancel={onWalkStop}
              className="flex h-10 w-10 items-center justify-center rounded-md border border-white/15 bg-[#0d1410]/85 text-[#eef2ee] active:bg-[#23332a] cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              aria-label="Walk right"
              onPointerDown={() => onWalkStart(1)}
              onPointerUp={onWalkStop}
              onPointerLeave={onWalkStop}
              onPointerCancel={onWalkStop}
              className="flex h-10 w-10 items-center justify-center rounded-md border border-white/15 bg-[#0d1410]/85 text-[#eef2ee] active:bg-[#23332a] cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Bottom-Center: Compact Quick Tackle Slots (modeled after clean square slots in benchmark) */}
          <div className="hidden sm:flex flex-col items-center gap-1 min-w-0">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onOpenTackle}
                title={`Rod: ${rod.name} — Click to swap`}
                className="relative flex h-11 w-14 flex-col items-center justify-center rounded border border-[#d4a853]/80 bg-[#0d1410]/88 text-[#eef2ee] hover:bg-[#1a261f] cursor-pointer"
              >
                <span className="absolute left-1 top-0.5 font-mono text-[8px] text-[#f0cb78]">1</span>
                <Anchor className="w-3.5 h-3.5 text-[#d4a853]" />
                <span className="max-w-[50px] truncate text-[9px] leading-tight text-[#cfd8d0]">{rod.power}</span>
              </button>
              <button
                type="button"
                onClick={onOpenTackle}
                title={`Reel: ${reel.name} · ${line.testLb}lb — Click to swap`}
                className="relative flex h-11 w-14 flex-col items-center justify-center rounded border border-white/20 bg-[#0d1410]/85 text-[#eef2ee] hover:border-[#d4a853]/70 cursor-pointer"
              >
                <span className="absolute left-1 top-0.5 font-mono text-[8px] text-[#9da8a0]">2</span>
                <Disc className="w-3.5 h-3.5 text-[#cfd8d0]" />
                <span className="font-mono-num text-[9px] leading-tight text-[#cfd8d0]">{line.testLb}lb</span>
              </button>
              <button
                type="button"
                onClick={onOpenTackle}
                title={`Bait: ${bait.name} — Click to swap`}
                className="relative flex h-11 w-16 flex-col items-center justify-center rounded border border-white/20 bg-[#0d1410]/85 text-[#eef2ee] hover:border-[#d4a853]/70 cursor-pointer"
              >
                <span className="absolute left-1 top-0.5 font-mono text-[8px] text-[#9da8a0]">3</span>
                <span
                  className="h-2.5 w-2.5 rounded-full border border-white/40"
                  style={{ backgroundColor: bait.color }}
                />
                <span className="max-w-[56px] truncate text-[9px] leading-tight text-[#cfd8d0] mt-0.5">
                  {bait.name.split(' ')[0]}
                </span>
              </button>
            </div>
            {(isWaiting || isFighting) && (
              <div className="font-mono-num text-[10px] text-[#e8ece8]/90">
                Line {hud.lineDistanceM.toFixed(1)} m · Depth {hud.targetDepthM.toFixed(1)} m
              </div>
            )}
          </div>

          {/* Bottom-Right: Drag Control + Cast / Hook / Rotary Crank Reel */}
          <div className="flex items-end gap-2 shrink-0">
            {/* Compact Drag Control (visible when waiting or fighting) */}
            {(isWaiting || isFighting || hud.phase === 'bite') && (
              <div className="flex items-center rounded-md border border-white/15 bg-[#0d1410]/88 mb-0.5">
                <button
                  type="button"
                  aria-label="Decrease drag"
                  onClick={() => onAdjustDrag(-0.1)}
                  className="flex h-10 w-8 items-center justify-center text-[#cfd8d0] hover:text-white cursor-pointer"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <div className="w-9 text-center leading-none">
                  <div className="text-[8px] uppercase text-[#8c978e]">Drag</div>
                  <div className="font-mono-num text-xs font-bold text-[#f0cb78]">
                    {Math.round(hud.dragLevel * 100)}
                  </div>
                </div>
                <button
                  type="button"
                  aria-label="Increase drag"
                  onClick={() => onAdjustDrag(0.1)}
                  className="flex h-10 w-8 items-center justify-center text-[#cfd8d0] hover:text-white cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Idle / Charging: Crisp Cast button with Space badge */}
            {hud.phase === 'idle' && (
              <button
                type="button"
                onPointerDown={onStartChargeCast}
                onPointerUp={onReleaseCast}
                onPointerLeave={onReleaseCast}
                className="relative flex h-12 min-w-[104px] items-center justify-center gap-2 rounded-full border-2 border-[#f0cb78] bg-[#d4a853] px-5 font-display text-lg font-bold tracking-wide text-[#0b120e] shadow-lg active:bg-[#c29743] cursor-pointer whitespace-nowrap"
              >
                <span className="hidden sm:block absolute -top-2.5 right-2 rounded border border-[#f0cb78]/70 bg-[#1a221c] px-1.5 text-[9px] font-mono font-bold text-[#f0cb78]">
                  SPACE
                </span>
                Cast
              </button>
            )}

            {hud.phase === 'charging' && (
              <button
                type="button"
                onPointerUp={onReleaseCast}
                onClick={onReleaseCast}
                className="flex h-12 min-w-[104px] items-center justify-center rounded-full border-2 border-white bg-[#e3ba68] px-5 font-display text-lg font-bold tracking-wide text-[#0b120e] shadow-lg cursor-pointer whitespace-nowrap"
              >
                Release!
              </button>
            )}

            {isWaiting && (
              <div className="mb-1">
                <RotaryReelCrank
                  engineVelocityRadS={hud.crankVelocityRadS}
                  tension={hud.tension}
                  fishSurging={false}
                  lineDistanceM={hud.lineDistanceM}
                  fighting={false}
                  fightWarning={hud.snagActive ? 'snag' : 'none'}
                  onVelocityChange={onCrankVelocity}
                />
              </div>
            )}

            {hud.phase === 'bite' && (
              <button
                type="button"
                onClick={onHook}
                className="h-12 rounded-full bg-[#b53729] border-2 border-[#f0cb78] px-6 font-display text-lg font-bold tracking-wide text-white shadow-lg cursor-pointer whitespace-nowrap"
              >
                Hook!
              </button>
            )}

            {hud.phase === 'fighting' && (
              <div className="flex items-end gap-2">
                {hud.canLand ? (
                  <button
                    type="button"
                    onClick={onLandFish}
                    className="h-11 mb-1 rounded-md bg-[#d4a853] px-4 font-display text-lg font-bold tracking-wide text-[#0b120e] cursor-pointer whitespace-nowrap"
                  >
                    Net Fish
                  </button>
                ) : (
                  <button
                    type="button"
                    onPointerDown={onEaseStart}
                    onPointerUp={onEaseStop}
                    onPointerLeave={onEaseStop}
                    onPointerCancel={onEaseStop}
                    title="Ease slack (Space)"
                    className={`hidden sm:inline-flex h-10 mb-1 items-center rounded-md border px-3 text-xs font-semibold cursor-pointer whitespace-nowrap ${
                      hud.isEasing
                        ? 'border-[#8aa8c4] bg-[#1e2e3a] text-[#d6e6f5]'
                        : 'border-white/15 bg-[#0d1410]/88 text-[#cfd8d0] hover:text-white'
                    }`}
                  >
                    Ease
                  </button>
                )}
                <div className="mb-1">
                  <RotaryReelCrank
                    engineVelocityRadS={hud.crankVelocityRadS}
                    tension={hud.tension}
                    fishSurging={hud.fishSurging}
                    lineDistanceM={hud.lineDistanceM}
                    fighting
                    crankResistance={hud.crankResistance}
                    backTorqueRadS={hud.backTorqueRadS}
                    dragSlipIntensity={hud.dragSlipIntensity}
                    fightWarning={hud.fightWarning}
                    onVelocityChange={onCrankVelocity}
                  />
                </div>
              </div>
            )}

            {(hud.phase === 'lost' || hud.phase === 'snapped') && (
              <button
                type="button"
                onClick={onResetAfterEnd}
                className="h-11 rounded-full border border-[#f0cb78] bg-[#d4a853] px-5 font-display text-lg font-bold tracking-wide text-[#0b120e] cursor-pointer whitespace-nowrap"
              >
                Cast Again
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
