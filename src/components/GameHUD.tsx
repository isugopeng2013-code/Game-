import React from 'react';
import {
  ChevronLeft,
  ChevronRight,
  CloudRain,
  Eye,
  Home,
  Minus,
  Plus,
  RotateCcw,
  Settings,
  Sun,
  Volume2,
  VolumeX,
  Wrench,
} from 'lucide-react';
import { CHARACTERS, getBait, getRod } from '../game/data';
import { CameraMode, GameSettings, HudSnapshot, PlayerProgress } from '../game/types';
import { RotaryReelCrank } from './RotaryReelCrank';

interface GameHUDProps {
  hud: HudSnapshot;
  progress: PlayerProgress;
  settings: GameSettings;
  cameraMode: CameraMode;
  onToggleCamera: () => void;
  onCycleAtmosphere: () => void;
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
  const bait = getBait(progress.equippedBaitId);
  const rod = getRod(progress.equippedRodId);

  const tensionPct = Math.round(hud.tension * 100);
  const tensionColor =
    hud.tension > 0.85
      ? 'bg-red-500'
      : hud.tension > 0.62
        ? 'bg-amber-400'
        : 'bg-emerald-500';

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-3 sm:p-4">
      {/* Minimal Top Bar */}
      <div className="pointer-events-auto flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 rounded-md border border-white/15 bg-[#0e1611]/90 px-2.5 py-1.5 min-w-0">
          <img
            src={angler.referencePhoto}
            alt={angler.name}
            referrerPolicy="no-referrer"
            style={{ objectPosition: angler.photoObjectPosition }}
            className="h-8 w-8 rounded object-cover border border-white/15 shrink-0"
          />
          <div className="min-w-0">
            <div className="font-display text-base font-bold leading-none text-[#f2f4f0] truncate">
              {angler.name} · Sungai Kinta
            </div>
            <div className="mt-0.5 text-[11px] text-[#aeb9b0] truncate">
              {bait.name} · {rod.power}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onCycleAtmosphere}
            title="Cycle time of day & weather"
            className="inline-flex h-10 items-center gap-1.5 rounded-md border border-white/15 bg-[#0e1611]/90 px-2.5 text-xs font-medium text-[#eef2ee] hover:border-[#d4a853]/60 cursor-pointer"
          >
            {settings.weather === 'rain' ? (
              <CloudRain className="w-4 h-4 text-[#d4a853]" />
            ) : (
              <Sun className="w-4 h-4 text-[#d4a853]" />
            )}
            <span className="hidden sm:inline capitalize">{settings.timeOfDay}</span>
          </button>
          <button
            type="button"
            onClick={onToggleCamera}
            title="Switch Third-Person / First-Person Camera"
            className="inline-flex h-10 items-center gap-1.5 rounded-md border border-white/15 bg-[#0e1611]/90 px-2.5 text-xs font-medium text-[#eef2ee] hover:border-[#d4a853]/60 cursor-pointer"
          >
            <Eye className="w-4 h-4" />
            <span className="hidden sm:inline">{cameraMode === 'third' ? '3P' : '1P'}</span>
          </button>
          <button
            type="button"
            onClick={onOpenTackle}
            title="Open Tackle Box"
            className="inline-flex h-10 items-center gap-1.5 rounded-md border border-white/15 bg-[#0e1611]/90 px-2.5 text-xs font-medium text-[#eef2ee] hover:border-[#d4a853]/60 cursor-pointer"
          >
            <Wrench className="w-4 h-4" />
            <span className="hidden sm:inline">Gear</span>
          </button>
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={settings.muted ? 'Unmute audio' : 'Mute audio'}
            className="flex h-10 w-10 items-center justify-center rounded-md border border-white/15 bg-[#0e1611]/90 text-[#eef2ee] hover:border-[#d4a853]/60 cursor-pointer"
          >
            {settings.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Settings"
            className="flex h-10 w-10 items-center justify-center rounded-md border border-white/15 bg-[#0e1611]/90 text-[#eef2ee] hover:border-[#d4a853]/60 cursor-pointer"
          >
            <Settings className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onBackToMenu}
            aria-label="Main Menu"
            className="flex h-10 w-10 items-center justify-center rounded-md border border-white/15 bg-[#0e1611]/90 text-[#eef2ee] hover:border-[#d4a853]/60 cursor-pointer"
          >
            <Home className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Center Status Prompt (only during Bite or brief message, never blocking view) */}
      <div className="pointer-events-none flex flex-col items-center justify-center gap-2">
        {hud.phase === 'bite' && (
          <div className="pointer-events-auto flex flex-col items-center gap-2">
            <button
              type="button"
              onClick={onHook}
              className="rounded-lg border-2 border-[#f0cb78] bg-[#b53729] px-9 py-4 font-display text-3xl font-bold tracking-wider text-white shadow-xl active:scale-95 transition-transform cursor-pointer"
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
      </div>

      {/* Unified Bottom Control Dock */}
      <div
        className={`pointer-events-auto mx-auto flex w-full max-w-4xl flex-col ${
          hud.phase === 'fighting' ? 'gap-10 sm:gap-12' : hud.phase === 'floating' || hud.phase === 'nibble' ? 'gap-7' : 'gap-2'
        }`}
      >
        {/* Active Fight Tension & Stamina Strip */}
        {(hud.phase === 'fighting' || hud.phase === 'landing') && (
          <div
            className={`rounded-md border px-3.5 py-2.5 transition-colors duration-100 ${
              hud.fightWarning === 'snap'
                ? 'border-red-500/80 bg-[#1a0f0e]/94'
                : hud.fightWarning === 'slack'
                  ? 'border-sky-400/75 bg-[#0e151d]/94'
                  : hud.fightWarning === 'surge_slip'
                    ? 'border-orange-400/75 bg-[#1b130d]/94'
                    : 'border-white/15 bg-[#0e1611]/92'
            }`}
          >
            <div className="flex items-center justify-between gap-2 text-xs mb-1.5">
              <div className="flex items-center gap-2 min-w-0">
                <span className="font-display text-base font-bold tracking-wide text-[#f2f4f0] truncate">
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
                        : hud.fightWarning === 'slack'
                          ? 'bg-sky-500/25 text-sky-200 border border-sky-400/60'
                          : 'bg-orange-500/25 text-orange-200 border border-orange-400/60'
                    }`}
                  >
                    {hud.fightWarning === 'snap'
                      ? 'Snap Risk'
                      : hud.fightWarning === 'slack'
                        ? 'Slack'
                        : 'Drag Slip'}
                  </span>
                )}
              </div>
              <span className="font-mono-num text-[#cfd8d0] shrink-0">
                {hud.lineDistanceM.toFixed(1)} m · {tensionPct}%
              </span>
            </div>
            <div className="h-3 w-full overflow-hidden rounded bg-black/60 border border-white/10">
              <div
                className={`h-full transition-all duration-75 ${tensionColor}`}
                style={{ width: `${tensionPct}%` }}
              />
            </div>
            <div className="mt-1.5 flex items-center justify-between text-[11px] text-[#aeb9b0]">
              <span>
                Fish Stamina
                {hud.crankResistance > 0.25 && (
                  <span className="ml-2 text-[#d4a853]/85">
                    · Load {Math.round(hud.crankResistance * 100)}%
                  </span>
                )}
              </span>
              <span className="font-mono-num">{Math.round(hud.fishStamina * 100)}%</span>
            </div>
            <div className="mt-0.5 h-1.5 w-full overflow-hidden rounded bg-black/50">
              <div
                className="h-full bg-[#d4a853]"
                style={{ width: `${Math.round(hud.fishStamina * 100)}%` }}
              />
            </div>
          </div>
        )}

        {/* Cast Power Meter */}
        {hud.phase === 'charging' && (
          <div className="rounded-md border border-[#d4a853]/60 bg-[#0e1611]/92 px-4 py-2.5">
            <div className="flex items-center justify-between text-xs mb-1">
              <span className="font-semibold text-[#f0cb78]">Cast Power</span>
              <span className="font-mono-num text-[#eef2ee]">
                {Math.round(hud.castPower * 100)}%
              </span>
            </div>
            <div className="h-3 w-full overflow-hidden rounded bg-black/60">
              <div
                className="h-full bg-gradient-to-r from-emerald-500 via-[#d4a853] to-orange-500"
                style={{ width: `${Math.round(hud.castPower * 100)}%` }}
              />
            </div>
          </div>
        )}

        {/* Primary Action Bar */}
        <div className="flex items-center justify-between gap-2 rounded-lg border border-white/15 bg-[#0e1611]/92 p-2.5">
          {/* Left: Bank Walk Arrows */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              aria-label="Walk left"
              onPointerDown={() => onWalkStart(-1)}
              onPointerUp={onWalkStop}
              onPointerLeave={onWalkStop}
              onPointerCancel={onWalkStop}
              className="flex h-11 w-11 items-center justify-center rounded-md border border-white/15 bg-[#16201a] text-[#eef2ee] active:bg-[#23332a] cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              aria-label="Walk right"
              onPointerDown={() => onWalkStart(1)}
              onPointerUp={onWalkStop}
              onPointerLeave={onWalkStop}
              onPointerCancel={onWalkStop}
              className="flex h-11 w-11 items-center justify-center rounded-md border border-white/15 bg-[#16201a] text-[#eef2ee] active:bg-[#23332a] cursor-pointer"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>

          {/* Center: Status hint + Line distance */}
          <div className="hidden md:flex flex-1 flex-col items-center text-center px-2 min-w-0">
            <div className="text-xs font-medium text-[#eef2ee] truncate max-w-full">
              {hud.statusText}
            </div>
            {(hud.phase === 'floating' || hud.phase === 'nibble' || hud.phase === 'fighting') && (
              <div className="mt-0.5 font-mono-num text-[11px] text-[#aeb9b0]">
                Line {hud.lineDistanceM.toFixed(1)} m · Drag {Math.round(hud.dragLevel * 100)}%
              </div>
            )}
          </div>

          {/* Right: Drag +/- and Primary Cast / Reel / Hook / Land control */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Drag Controls */}
            <div className="flex items-center rounded-md border border-white/15 bg-[#16201a]">
              <button
                type="button"
                aria-label="Decrease drag"
                onClick={() => onAdjustDrag(-0.1)}
                className="flex h-11 w-9 items-center justify-center text-[#cfd8d0] hover:text-white cursor-pointer"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="font-mono-num w-10 text-center text-xs font-semibold text-[#f0cb78]">
                {Math.round(hud.dragLevel * 100)}
              </span>
              <button
                type="button"
                aria-label="Increase drag"
                onClick={() => onAdjustDrag(0.1)}
                className="flex h-11 w-9 items-center justify-center text-[#cfd8d0] hover:text-white cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            {hud.phase === 'idle' && (
              <button
                type="button"
                onPointerDown={onStartChargeCast}
                onPointerUp={onReleaseCast}
                onPointerLeave={onReleaseCast}
                className="h-11 rounded-md bg-[#d4a853] px-5 font-display text-lg font-bold tracking-wide text-[#0b120e] active:bg-[#c29743] cursor-pointer whitespace-nowrap"
              >
                Hold to Cast
              </button>
            )}

            {hud.phase === 'charging' && (
              <button
                type="button"
                onPointerUp={onReleaseCast}
                onClick={onReleaseCast}
                className="h-11 rounded-md bg-[#e3ba68] px-5 font-display text-lg font-bold tracking-wide text-[#0b120e] cursor-pointer whitespace-nowrap"
              >
                Release!
              </button>
            )}

            {(hud.phase === 'floating' || hud.phase === 'nibble') && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onRetrieve}
                  title="Retrieve line (Q)"
                  className="flex h-11 w-11 items-center justify-center rounded-md border border-white/15 bg-[#16201a] text-[#cfd8d0] hover:text-white cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
                <div className="-my-7 sm:-my-8">
                  <RotaryReelCrank
                    engineVelocityRadS={hud.crankVelocityRadS}
                    tension={hud.tension}
                    fishSurging={false}
                    lineDistanceM={hud.lineDistanceM}
                    fighting={false}
                    onVelocityChange={onCrankVelocity}
                  />
                </div>
              </div>
            )}

            {hud.phase === 'bite' && (
              <button
                type="button"
                onClick={onHook}
                className="h-11 rounded-md bg-[#b53729] border border-[#f0cb78] px-5 font-display text-lg font-bold tracking-wide text-white cursor-pointer whitespace-nowrap"
              >
                Hook!
              </button>
            )}

            {hud.phase === 'fighting' && (
              <div className="flex items-center gap-2">
                {hud.canLand ? (
                  <button
                    type="button"
                    onClick={onLandFish}
                    className="h-11 rounded-md bg-[#d4a853] px-4 font-display text-lg font-bold tracking-wide text-[#0b120e] cursor-pointer whitespace-nowrap"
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
                    className={`hidden sm:inline-flex h-11 items-center rounded-md border px-3 text-xs font-semibold cursor-pointer whitespace-nowrap ${
                      hud.isEasing
                        ? 'border-[#8aa8c4] bg-[#1e2e3a] text-[#d6e6f5]'
                        : 'border-white/15 bg-[#16201a] text-[#cfd8d0] hover:text-white'
                    }`}
                  >
                    Ease
                  </button>
                )}
                <div className="-my-10 sm:-my-12">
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
                className="h-11 rounded-md bg-[#d4a853] px-5 font-display text-lg font-bold tracking-wide text-[#0b120e] cursor-pointer whitespace-nowrap"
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
