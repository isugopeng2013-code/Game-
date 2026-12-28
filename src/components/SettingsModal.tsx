import React from 'react';
import { Smartphone, Volume2, VolumeX, X } from 'lucide-react';
import { haptics, isHapticsSupported } from '../game/haptics';
import { CameraMode, GameSettings, TimeOfDay, VisualQuality, WeatherType } from '../game/types';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsModalProps {
  settings: GameSettings;
  onUpdate: (next: GameSettings) => void;
  onClose: () => void;
  onResetProgress: () => void;
}

const TIMES: { id: TimeOfDay; label: string }[] = [
  { id: 'morning', label: 'Morning' },
  { id: 'noon', label: 'Noon' },
  { id: 'afternoon', label: 'Afternoon' },
  { id: 'dusk', label: 'Dusk' },
  { id: 'night', label: 'Night' },
];

const WEATHERS: { id: WeatherType; label: string }[] = [
  { id: 'clear', label: 'Clear' },
  { id: 'cloudy', label: 'Overcast' },
  { id: 'rain', label: 'Rain' },
];

const QUALITIES: { id: VisualQuality; label: string; note: string }[] = [
  { id: 'low', label: 'Low', note: 'Best for older Android & battery' },
  { id: 'medium', label: 'Medium', note: 'Balanced reflections & mist' },
  { id: 'high', label: 'High', note: 'Full sky/water sheen & shadows' },
];

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  onUpdate,
  onClose,
  onResetProgress,
}) => {
  const vibeOk = isHapticsSupported();

  const patch = (partial: Partial<GameSettings>) => {
    onUpdate({ ...settings, ...partial });
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-3 sm:p-6">
      <div className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-lg border border-white/15 bg-[#0f1712]">
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <h2 className="font-display text-2xl font-bold tracking-wide text-[#f2f4f0]">
            Settings &amp; Controls
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="flex h-10 w-10 items-center justify-center rounded-md border border-white/15 bg-[#16201a] text-[#eef2ee] hover:border-[#d4a853]/60 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="custom-scroll flex-1 overflow-y-auto p-5 space-y-6 text-sm">
          {/* Audio */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-[#d4a853]">Audio</h3>
              <button
                type="button"
                onClick={() => patch({ muted: !settings.muted })}
                className="inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-[#16201a] px-3 py-1.5 text-xs font-medium text-[#eef2ee] cursor-pointer"
              >
                {settings.muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                {settings.muted ? 'Muted' : 'Audio On'}
              </button>
            </div>
            <label className="block space-y-1">
              <div className="flex justify-between text-xs text-[#cfd8d0]">
                <span>Master Volume</span>
                <span className="font-mono-num">{Math.round(settings.masterVolume * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={settings.masterVolume}
                onChange={(e) => patch({ masterVolume: Number(e.target.value) })}
                className="brass-slider w-full"
              />
            </label>
            <label className="block space-y-1">
              <div className="flex justify-between text-xs text-[#cfd8d0]">
                <span>Theme Music</span>
                <span className="font-mono-num">{Math.round(settings.musicVolume * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={settings.musicVolume}
                onChange={(e) => patch({ musicVolume: Number(e.target.value) })}
                className="brass-slider w-full"
              />
            </label>
            <label className="block space-y-1">
              <div className="flex justify-between text-xs text-[#cfd8d0]">
                <span>River Ambience &amp; Reel SFX</span>
                <span className="font-mono-num">{Math.round(settings.sfxVolume * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={settings.sfxVolume}
                onChange={(e) => patch({ sfxVolume: Number(e.target.value) })}
                className="brass-slider w-full"
              />
            </label>
          </section>

          {/* Vibration */}
          <section className="space-y-2 border-t border-white/10 pt-5">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className="text-xs font-semibold text-[#d4a853]">Phone Vibration (Haptics)</h3>
                <p className="text-xs text-[#9da8a0]">
                  {vibeOk
                    ? 'Web Vibration API detected for bites, fish runs, and catches.'
                    : 'Not supported by this browser or device. Tested best on Android Chrome.'}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => patch({ hapticsEnabled: !settings.hapticsEnabled })}
                  className={`rounded-md border px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                    settings.hapticsEnabled
                      ? 'border-[#d4a853] bg-[#1a261f] text-[#f0cb78]'
                      : 'border-white/15 bg-[#131d17] text-[#9da8a0]'
                  }`}
                >
                  {settings.hapticsEnabled ? 'On' : 'Off'}
                </button>
                <button
                  type="button"
                  onClick={() => haptics.test(true)}
                  className="inline-flex items-center gap-1 rounded-md border border-white/15 bg-[#16201a] px-2.5 py-1.5 text-xs text-[#eef2ee] cursor-pointer"
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  Test
                </button>
              </div>
            </div>
          </section>

          {/* Atmosphere & Camera */}
          <section className="space-y-3 border-t border-white/10 pt-5">
            <h3 className="text-xs font-semibold text-[#d4a853]">River Atmosphere &amp; Camera</h3>
            <div>
              <div className="mb-1.5 text-xs text-[#cfd8d0]">Time of Day</div>
              <div className="flex flex-wrap gap-1.5">
                {TIMES.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => patch({ timeOfDay: t.id })}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer ${
                      settings.timeOfDay === t.id
                        ? 'bg-[#d4a853] text-[#0b120e] font-bold'
                        : 'bg-[#16201a] text-[#cfd8d0] border border-white/10'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <div className="mb-1.5 text-xs text-[#cfd8d0]">Weather</div>
              <div className="flex flex-wrap gap-1.5">
                {WEATHERS.map((w) => (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => patch({ weather: w.id })}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer ${
                      settings.weather === w.id
                        ? 'bg-[#d4a853] text-[#0b120e] font-bold'
                        : 'bg-[#16201a] text-[#cfd8d0] border border-white/10'
                    }`}
                  >
                    {w.label}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <div className="mb-1.5 text-xs text-[#cfd8d0]">Default Camera</div>
              <div className="flex gap-2">
                {(['third', 'first'] as CameraMode[]).map((cam) => (
                  <button
                    key={cam}
                    type="button"
                    onClick={() => patch({ cameraDefault: cam })}
                    className={`rounded-md px-3.5 py-1.5 text-xs font-medium cursor-pointer ${
                      settings.cameraDefault === cam
                        ? 'bg-[#d4a853] text-[#0b120e] font-bold'
                        : 'bg-[#16201a] text-[#cfd8d0] border border-white/10'
                    }`}
                  >
                    {cam === 'third' ? 'Third-Person' : 'First-Person'}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <div className="mb-1.5 text-xs text-[#cfd8d0]">Graphics Quality</div>
              <div className="grid grid-cols-3 gap-2">
                {QUALITIES.map((q) => (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => patch({ visualQuality: q.id })}
                    className={`rounded-md px-2.5 py-2 text-left transition-colors cursor-pointer ${
                      settings.visualQuality === q.id
                        ? 'bg-[#d4a853] text-[#0b120e]'
                        : 'bg-[#16201a] text-[#cfd8d0] border border-white/10 hover:border-white/25'
                    }`}
                  >
                    <div className="text-xs font-bold leading-none">{q.label}</div>
                    <div
                      className={`mt-1 text-[10px] leading-tight ${
                        settings.visualQuality === q.id ? 'text-[#1c241b]' : 'text-[#8c978e]'
                      }`}
                    >
                      {q.note}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* Controls Reference */}
          <section className="space-y-2 border-t border-white/10 pt-5 text-xs text-[#bcc6be]">
            <h3 className="font-semibold text-[#d4a853]">Controls Guide</h3>
            <p>
              <strong className="text-[#eef2ee]">Desktop:</strong> Move mouse over water to aim · Hold <kbd className="rounded bg-white/10 px-1.5 py-0.5 font-mono">Space</kbd> to charge &amp; cast · Tap <kbd className="rounded bg-white/10 px-1.5 py-0.5 font-mono">Space</kbd> on strike to hook · Press <kbd className="rounded bg-white/10 px-1.5 py-0.5 font-mono">X</kbd> to cycle depth · Drag reel crank clockwise (or hold <kbd className="rounded bg-white/10 px-1.5 py-0.5 font-mono">R</kbd> / <kbd className="rounded bg-white/10 px-1.5 py-0.5 font-mono">↑</kbd>) to reel in · Hold <kbd className="rounded bg-white/10 px-1.5 py-0.5 font-mono">Space</kbd> to ease slack · <kbd className="rounded bg-white/10 px-1.5 py-0.5 font-mono">A/D</kbd> walk jetty · <kbd className="rounded bg-white/10 px-1.5 py-0.5 font-mono">W/S</kbd> or <kbd className="rounded bg-white/10 px-1.5 py-0.5 font-mono">↓</kbd> adjust drag · <kbd className="rounded bg-white/10 px-1.5 py-0.5 font-mono">Q</kbd> retrieve line.
            </p>
            <p>
              <strong className="text-[#eef2ee]">Mobile / Touch:</strong> Drag on water to aim · Tap <strong>Depth</strong> to set depth · Hold <strong>Cast</strong> and release · Tap <strong>HOOK</strong> when struck · Spin the <strong>rotary crank</strong> clockwise to reel in (counter-clockwise to ease slack) and adjust <strong>Drag +/-</strong> during runs.
            </p>
          </section>

          {/* Install PWA + Reset */}
          <section className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-5">
            <PWAInstallButton />
            <button
              type="button"
              onClick={onResetProgress}
              className="rounded-md border border-red-400/35 bg-red-950/30 px-3.5 py-2 text-xs font-medium text-red-200 hover:bg-red-950/60 cursor-pointer"
            >
              Reset Saved Data
            </button>
          </section>
        </div>
      </div>
    </div>
  );
};
