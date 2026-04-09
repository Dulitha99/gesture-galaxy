export const SCENES = {
  INTRO: 'intro',
  GALAXY_IDLE: 'galaxy_idle',
};

export const WAVE_CONFIG = {
  HISTORY: 14,             // Smaller window = wave detected sooner
  MIN_DIRECTION_CHANGES: 2,
  MIN_TRAVEL: 0.09,        // Less distance needed = fires faster
  MAX_VERTICAL_TRAVEL: 0.18, // A bit more vertical forgiveness
  MIN_OPEN_RATIO: 0.48,    // Slightly relaxed open-hand requirement
  COOLDOWN: 1500,          // Shorter cooldown between waves
};
