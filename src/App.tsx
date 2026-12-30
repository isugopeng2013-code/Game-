import React, { useCallback, useEffect, useRef, useState } from 'react';
import { CatchModal } from './components/CatchModal';
import { CharacterSelectModal } from './components/CharacterSelectModal';
import { CollectionModal } from './components/CollectionModal';
import { GameHUD } from './components/GameHUD';
import { LocationsModal } from './components/LocationsModal';
import { MainMenuOverlay } from './components/MainMenuOverlay';
import { ProfileModal } from './components/ProfileModal';
import { SettingsModal } from './components/SettingsModal';
import { TackleBoxModal } from './components/TackleBoxModal';
import { audioEngine } from './game/audio';
import { getLocation } from './game/data';
import { FishingEngine } from './game/FishingEngine';
import {
  clearAllProgress,
  loadProgress,
  loadSettings,
  saveProgress,
  saveSettings,
} from './game/storage';
import {
  ActiveModal,
  CameraMode,
  CatchRecord,
  CharacterId,
  GameSettings,
  HudSnapshot,
  LiveCatchPayload,
  PlayerProgress,
  TimeOfDay,
  WeatherType,
} from './game/types';
import { useOnlineStatus } from './hooks/useOnlineStatus';

type ScreenMode = 'menu' | 'playing';

const INITIAL_HUD: HudSnapshot = {
  phase: 'idle',
  castPower: 0,
  lineDistanceM: 0,
  lineDepthM: 0,
  targetDepthM: 1.8,
  tension: 0,
  dragLevel: 0.52,
  fishStamina: 1,
  fishSurging: false,
  hookedFishName: null,
  statusText: 'Halakan ke Sungai Kinta dan tahan Lontar untuk mula.',
  biteTimeLeft: 0,
  canLand: false,
  isReeling: false,
  crankVelocityRadS: 0,
  isEasing: false,
  crankResistance: 0,
  backTorqueRadS: 0,
  dragSlipIntensity: 0,
  fightWarning: 'none',
  warningIntensity: 0,
  fightStage: 'idle',
  snagActive: false,
  snagObstacleLabel: null,
  anglerX: 0,
  targetX: 0,
  targetZ: -13.5,
  aimZone: 'tengah',
  aimGapActive: false,
  aimGapLabel: null,
  fishJumping: false,
  fishThrashing: false,
  fightCue: null,
  activeFishCount: 9,
};

const TIME_ORDER: TimeOfDay[] = ['morning', 'noon', 'afternoon', 'dusk', 'night'];
const WEATHER_ORDER: WeatherType[] = ['clear', 'cloudy', 'rain'];

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<FishingEngine | null>(null);
  const isOnline = useOnlineStatus();

  const [progress, setProgress] = useState<PlayerProgress>(() => loadProgress());
  const [settings, setSettings] = useState<GameSettings>(() => loadSettings());
  const [screen, setScreen] = useState<ScreenMode>('menu');
  const [activeModal, setActiveModal] = useState<ActiveModal>(null);
  const [cameraMode, setCameraMode] = useState<CameraMode>(() => loadSettings().cameraDefault);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [pendingCatch, setPendingCatch] = useState<LiveCatchPayload | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [webglLost, setWebglLost] = useState(false);

  const progressRef = useRef(progress);
  progressRef.current = progress;
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMsg(null), 2800);
  }, []);

  // Persist progress & settings
  useEffect(() => {
    saveProgress(progress);
  }, [progress]);

  useEffect(() => {
    saveSettings(settings);
    engineRef.current?.setSettings(settings);
    audioEngine.applySettings(settings);
  }, [settings]);

  // Mount Three.js FishingEngine once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const p = loadProgress();
    const s = loadSettings();
    audioEngine.applySettings(s);

    const engine = new FishingEngine(
      container,
      s,
      p.selectedCharacter,
      p.equippedRodId,
      p.equippedReelId,
      p.equippedLineId,
      p.equippedBaitId,
      {
        onHudUpdate: (snap) => setHud(snap),
        onCastComplete: () => {
          setProgress((prev) => ({ ...prev, totalCasts: prev.totalCasts + 1 }));
        },
        onLineBrokenOrLost: (reason, fishName) => {
          setProgress((prev) => ({ ...prev, totalLost: prev.totalLost + 1 }));
          if (reason === 'snapped') {
            showToast('Tali putus! Longgarkan brek apabila ikan merentap kuat.');
          } else {
            showToast(fishName ? `${fishName} berjaya melepaskan diri.` : 'Ikan terlepas.');
          }
        },
        onCatch: (payload) => {
          const prevBest = progressRef.current.bestCatchBySpecies[payload.species.id];
          const isBestW = !prevBest || payload.weightKg > prevBest.weightKg;
          const isBestL = !prevBest || payload.lengthCm > prevBest.lengthCm;
          setPendingCatch({
            ...payload,
            isPersonalBestWeight: isBestW,
            isPersonalBestLength: isBestL,
          });
        },
        onContextLost: () => setWebglLost(true),
      },
      p.selectedLocationId
    );

    engineRef.current = engine;
    engine.setMode('menu');

    return () => {
      engine.dispose();
      engineRef.current = null;
      audioEngine.dispose();
    };
  }, [showToast]);

  // Keep engine mode synchronized with screen & character preview modal
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    if (activeModal === 'characters') {
      engine.setMode('character_preview');
    } else if (screen === 'playing') {
      engine.setMode('playing');
    } else {
      engine.setMode('menu');
    }
    audioEngine.setMenuDucking(screen === 'menu');
  }, [screen, activeModal]);

  // Sync character & equipment changes into live 3D scene
  useEffect(() => {
    engineRef.current?.setCharacter(progress.selectedCharacter);
  }, [progress.selectedCharacter]);

  useEffect(() => {
    engineRef.current?.setEquipment(
      progress.equippedRodId,
      progress.equippedReelId,
      progress.equippedLineId,
      progress.equippedBaitId
    );
  }, [progress.equippedRodId, progress.equippedReelId, progress.equippedLineId, progress.equippedBaitId]);

  // Unlock intro theme music on first user pointer interaction
  useEffect(() => {
    const unlockOnce = () => {
      audioEngine.unlock();
      audioEngine.setMusicPlaying(true);
      audioEngine.setMenuDucking(screen === 'menu');
      window.removeEventListener('pointerdown', unlockOnce);
    };
    window.addEventListener('pointerdown', unlockOnce, { passive: true });
    return () => window.removeEventListener('pointerdown', unlockOnce);
  }, [screen]);

  const handleStartFishing = () => {
    audioEngine.unlock();
    audioEngine.setMusicPlaying(true);
    setActiveModal(null);
    setScreen('playing');
    engineRef.current?.resetToIdle();
  };

  const handleSelectCharacter = (id: CharacterId) => {
    audioEngine.unlock();
    setProgress((prev) => ({ ...prev, selectedCharacter: id }));
    engineRef.current?.setCharacter(id);
  };

  const handleLaunchLocation = (locationId: string) => {
    audioEngine.unlock();
    audioEngine.setMusicPlaying(true);
    const loc = getLocation(locationId);
    setProgress((prev) => ({ ...prev, selectedLocationId: loc.id }));
    engineRef.current?.setLocation(loc.id);
    setActiveModal(null);
    setScreen('playing');
    engineRef.current?.resetToIdle();
    showToast(`Kini memancing di ${loc.name}`);
  };

  const handleToggleCamera = () => {
    const next: CameraMode = cameraMode === 'third' ? 'first' : 'third';
    setCameraMode(next);
    engineRef.current?.setCameraMode(next);
  };

  const handleCycleAtmosphere = () => {
    const nextTimeIdx = (TIME_ORDER.indexOf(settings.timeOfDay) + 1) % TIME_ORDER.length;
    const nextWeatherIdx =
      nextTimeIdx === 0
        ? (WEATHER_ORDER.indexOf(settings.weather) + 1) % WEATHER_ORDER.length
        : WEATHER_ORDER.indexOf(settings.weather);
    const nextTime = TIME_ORDER[nextTimeIdx];
    const nextWeather = WEATHER_ORDER[nextWeatherIdx];
    setSettings((prev) => ({ ...prev, timeOfDay: nextTime, weather: nextWeather }));
    const activeLoc = getLocation(progressRef.current.selectedLocationId);
    const timeLabels: Record<TimeOfDay, string> = {
      morning: 'Pagi',
      noon: 'Tengah Hari',
      afternoon: 'Petang',
      dusk: 'Senja',
      night: 'Malam',
    };
    const weatherLabels: Record<WeatherType, string> = {
      clear: 'Cerah',
      cloudy: 'Mendung',
      rain: 'Hujan',
    };
    showToast(`${activeLoc.name.split('–')[0].trim()} · ${timeLabels[nextTime]} (${weatherLabels[nextWeather]})`);
  };

  const recordCatch = (released: boolean) => {
    if (!pendingCatch) return;
    const { species, weightKg, lengthCm, rewardRm, baitName, isPersonalBestWeight, isPersonalBestLength } =
      pendingCatch;

    const isThreatened = species.ecoStatus === 'terancam' || species.alsoSensitive;
    const isInvasive = species.ecoStatus === 'invasif';
    const isBonus = species.ecoStatus === 'bonus';
    const isBonusPrawn = species.id === 'udang_galah';
    const finalRewardRm = released
      ? isBonus
        ? Math.round(rewardRm * (isBonusPrawn ? 0.85 : 1.3))
        : species.ecoStatus === 'terancam'
          ? Math.round(rewardRm * 1.15)
          : species.alsoSensitive
            ? Math.round(rewardRm * 0.9)
            : isInvasive
              ? Math.round(rewardRm * 0.25)
              : Math.round(rewardRm * 0.65)
      : isBonus
        ? Math.round(rewardRm * (isBonusPrawn ? 1.35 : 0.9))
        : isInvasive
          ? Math.round(rewardRm * 1.2)
          : rewardRm;

    const record: CatchRecord = {
      id: `c_${Date.now()}_${Math.floor(Math.random() * 999)}`,
      speciesId: species.id,
      speciesName: species.localName,
      scientificName: species.scientificName,
      weightKg,
      lengthCm,
      rewardRm: finalRewardRm,
      locationId: getLocation(progress.selectedLocationId).id,
      locationName: getLocation(progress.selectedLocationId).name,
      anglerId: progress.selectedCharacter,
      baitUsed: baitName,
      caughtAt: Date.now(),
      released,
      isNewRecordWeight: isPersonalBestWeight,
      isNewRecordLength: isPersonalBestLength,
    };

    setProgress((prev) => {
      const prevBest = prev.bestCatchBySpecies[species.id];
      return {
        ...prev,
        coinsRm: prev.coinsRm + record.rewardRm,
        totalLanded: prev.totalLanded + 1,
        totalReleased: prev.totalReleased + (released ? 1 : 0),
        catches: [record, ...prev.catches].slice(0, 100),
        bestCatchBySpecies: {
          ...prev.bestCatchBySpecies,
          [species.id]: {
            weightKg: Math.max(prevBest?.weightKg ?? 0, weightKg),
            lengthCm: Math.max(prevBest?.lengthCm ?? 0, lengthCm),
          },
        },
      };
    });

    showToast(
      released
        ? isBonus
          ? `Haiwan Ajaib! ${species.localName} dilepaskan (+RM ${record.rewardRm} bonus!)`
          : isThreatened
            ? `${species.localName} dilepaskan (+RM ${record.rewardRm} bonus pemuliharaan!)`
            : isInvasive
              ? `${species.localName} (invasif) dilepaskan (+RM ${record.rewardRm})`
              : `${species.localName} dilepaskan (+RM ${record.rewardRm} bonus pemuliharaan)`
        : isBonus
          ? `Haiwan Ajaib! ${species.localName} direkodkan (+RM ${record.rewardRm} bonus!)`
          : isInvasive
            ? `Disimpan: ${species.localName} (${weightKg.toFixed(2)} kg) · +RM ${record.rewardRm} (kawalan invasif!)`
            : `Direkod: ${species.localName} (${weightKg.toFixed(2)} kg) · +RM ${record.rewardRm}`
    );
    setPendingCatch(null);
    engineRef.current?.resetToIdle();
  };

  const handleResetProgress = () => {
    const fresh = clearAllProgress();
    setProgress(fresh);
    showToast('Semua rekod permainan telah diset semula.');
  };

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#0b120e]">
      {/* Isolated Full-Viewport WebGL Container */}
      <div ref={mountRef} className="absolute inset-0 h-full w-full" />

      {webglLost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0b120e]/95 p-6 text-center">
          <div className="max-w-sm rounded-lg border border-white/15 bg-[#131d17] p-6">
            <h2 className="font-display text-2xl font-bold text-[#f2f4f0]">
              Grafik 3D Tergendala
            </h2>
            <p className="mt-2 text-sm text-[#bcc6be]">
              Pelayar anda menetapkan semula konteks WebGL. Muat semula halaman untuk terus memancing di Kampung Pisang.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-4 rounded-md bg-[#d4a853] px-5 py-2.5 text-sm font-bold text-[#0b120e] cursor-pointer"
            >
              Muat Semula
            </button>
          </div>
        </div>
      )}

      {/* Main Menu floating over live 3D Sungai Kinta */}
      {screen === 'menu' && !activeModal && (
        <MainMenuOverlay
          progress={progress}
          settings={settings}
          onStartFishing={handleStartFishing}
          onSelectCharacter={handleSelectCharacter}
          onOpenModal={setActiveModal}
          onToggleMute={() => setSettings((s) => ({ ...s, muted: !s.muted }))}
        />
      )}

      {/* Active Fishing HUD */}
      {screen === 'playing' && !activeModal && !pendingCatch && (
        <GameHUD
          hud={hud}
          progress={progress}
          settings={settings}
          cameraMode={cameraMode}
          onToggleCamera={handleToggleCamera}
          onCycleAtmosphere={handleCycleAtmosphere}
          onCycleDepth={() => engineRef.current?.cycleDepth()}
          onOpenLocations={() => setActiveModal('locations')}
          onOpenTackle={() => setActiveModal('tackle')}
          onOpenSettings={() => setActiveModal('settings')}
          onBackToMenu={() => {
            engineRef.current?.resetToIdle();
            setScreen('menu');
          }}
          onToggleMute={() => setSettings((s) => ({ ...s, muted: !s.muted }))}
          onStartChargeCast={() => engineRef.current?.startChargeCast()}
          onReleaseCast={() => engineRef.current?.releaseCast()}
          onHook={() => engineRef.current?.attemptHook()}
          onCrankVelocity={(v) => engineRef.current?.setCrankVelocity(v)}
          onEaseStart={() => engineRef.current?.setEasing(true)}
          onEaseStop={() => engineRef.current?.setEasing(false)}
          onLandFish={() => engineRef.current?.landFish()}
          onRetrieve={() => engineRef.current?.retrieveLineEarly()}
          onAdjustDrag={(d) => engineRef.current?.adjustDrag(d)}
          onWalkStart={(dir) => engineRef.current?.setWalkInput(dir)}
          onWalkStop={() => engineRef.current?.setWalkInput(0)}
          onAimPreset={(zone) => engineRef.current?.setAimPreset(zone)}
          onAimGap={() => engineRef.current?.aimAtGap()}
          onResetAfterEnd={() => engineRef.current?.resetToIdle()}
        />
      )}

      {/* Trophy Catch Modal */}
      {pendingCatch && (
        <CatchModal
          payload={pendingCatch}
          onKeep={() => recordCatch(false)}
          onRelease={() => recordCatch(true)}
        />
      )}

      {/* Navigation Modals */}
      {activeModal === 'characters' && (
        <CharacterSelectModal
          selectedId={progress.selectedCharacter}
          onSelect={handleSelectCharacter}
          onClose={() => setActiveModal(null)}
          onConfirmAndFish={handleStartFishing}
        />
      )}

      {activeModal === 'locations' && (
        <LocationsModal
          selectedLocationId={progress.selectedLocationId}
          onClose={() => setActiveModal(null)}
          onLaunchLocation={handleLaunchLocation}
        />
      )}

      {activeModal === 'tackle' && (
        <TackleBoxModal
          progress={progress}
          onClose={() => setActiveModal(null)}
          onEquipRod={(id) => {
            setProgress((p) => ({ ...p, equippedRodId: id }));
            showToast('Joran telah dipasang.');
          }}
          onBuyRod={(id, price) => {
            setProgress((p) =>
              p.coinsRm >= price && !p.ownedRodIds.includes(id)
                ? { ...p, coinsRm: p.coinsRm - price, ownedRodIds: [...p.ownedRodIds, id], equippedRodId: id }
                : p
            );
            showToast('Joran baharu dibeli & dipasang.');
          }}
          onEquipReel={(id) => {
            setProgress((p) => ({ ...p, equippedReelId: id }));
            showToast('Mesin telah dipasang.');
          }}
          onBuyReel={(id, price) => {
            setProgress((p) =>
              p.coinsRm >= price && !p.ownedReelIds.includes(id)
                ? { ...p, coinsRm: p.coinsRm - price, ownedReelIds: [...p.ownedReelIds, id], equippedReelId: id }
                : p
            );
            showToast('Mesin baharu dibeli & dipasang.');
          }}
          onEquipLine={(id) => {
            setProgress((p) => ({ ...p, equippedLineId: id }));
            showToast('Tali telah digulung.');
          }}
          onBuyLine={(id, price) => {
            setProgress((p) =>
              p.coinsRm >= price && !p.ownedLineIds.includes(id)
                ? { ...p, coinsRm: p.coinsRm - price, ownedLineIds: [...p.ownedLineIds, id], equippedLineId: id }
                : p
            );
            showToast('Tali baharu dibeli & digulung.');
          }}
          onEquipBait={(id) => {
            setProgress((p) => ({ ...p, equippedBaitId: id }));
            showToast('Umpan telah ditukar.');
          }}
          onBuyBait={(id, price) => {
            setProgress((p) =>
              p.coinsRm >= price && !p.ownedBaitIds.includes(id)
                ? { ...p, coinsRm: p.coinsRm - price, ownedBaitIds: [...p.ownedBaitIds, id], equippedBaitId: id }
                : p
            );
            showToast('Umpan baharu dibeli & dipasang.');
          }}
        />
      )}

      {activeModal === 'collection' && (
        <CollectionModal progress={progress} onClose={() => setActiveModal(null)} />
      )}

      {activeModal === 'profile' && (
        <ProfileModal
          progress={progress}
          onClose={() => setActiveModal(null)}
          onOpenCharacters={() => setActiveModal('characters')}
        />
      )}

      {activeModal === 'settings' && (
        <SettingsModal
          settings={settings}
          onUpdate={setSettings}
          onClose={() => setActiveModal(null)}
          onResetProgress={handleResetProgress}
        />
      )}

      {/* Non-intrusive Toast Notification */}
      {toastMsg && (
        <div className="kp-toast-safe pointer-events-none fixed left-1/2 -translate-x-1/2 rounded-md border border-[#d4a853]/50 bg-[#0e1611]/95 px-3.5 py-1.5 text-xs font-medium text-[#f2f4f0] shadow-lg text-center">
          {toastMsg}
        </div>
      )}

      {/* Offline PWA Notification */}
      {!isOnline && (
        <div className="kp-offline-safe pointer-events-none fixed rounded-md border border-amber-400/50 bg-[#2b2110]/95 px-3 py-1.5 text-[11px] font-medium text-amber-100">
          Mod Luar Talian — Data permainan simpanan aktif
        </div>
      )}
    </div>
  );
}
