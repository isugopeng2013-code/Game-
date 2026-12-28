export function isHapticsSupported(): boolean {
  return typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';
}

function pulse(pattern: number | number[], enabled: boolean): void {
  if (!enabled || !isHapticsSupported()) return;
  try {
    navigator.vibrate(pattern);
  } catch {
    // Ignore blocked vibration errors
  }
}

export const haptics = {
  nibble(enabled: boolean) {
    pulse([22, 75, 24], enabled);
  },
  strike(enabled: boolean) {
    pulse([155, 38, 105], enabled);
  },
  hookset(enabled: boolean) {
    pulse([175, 35, 115, 30, 55], enabled);
  },
  fishRun(enabled: boolean) {
    pulse([55, 32, 75, 32, 95], enabled);
  },
  heavyFight(enabled: boolean) {
    pulse([105, 32, 125, 32, 145], enabled);
  },
  fishJump(enabled: boolean) {
    pulse([65, 28, 120, 35, 50], enabled);
  },
  fishThrash(enabled: boolean) {
    pulse([26, 22, 26, 22, 36], enabled);
  },
  nearBank(enabled: boolean) {
    pulse([45, 95, 35], enabled);
  },
  slackWarning(enabled: boolean) {
    pulse([18, 120, 18], enabled);
  },
  snapWarning(enabled: boolean) {
    pulse([32, 34, 32], enabled);
  },
  snag(enabled: boolean) {
    pulse([42, 38, 68], enabled);
  },
  dragSlip(enabled: boolean, intensity = 0.5) {
    const ms = Math.round(14 + Math.min(1, intensity) * 18);
    pulse(ms, enabled);
  },
  catch(enabled: boolean) {
    pulse([55, 45, 75, 45, 185], enabled);
  },
  snap(enabled: boolean) {
    pulse([220, 40, 90], enabled);
  },
  cast(enabled: boolean) {
    pulse(25, enabled);
  },
  crankTick(enabled: boolean, resistance = 0.25) {
    const ms = Math.round(8 + Math.max(0, Math.min(1, resistance)) * 10);
    pulse(ms, enabled);
  },
  test(enabled: boolean) {
    pulse([60, 50, 120, 50, 60], enabled);
  },
};
