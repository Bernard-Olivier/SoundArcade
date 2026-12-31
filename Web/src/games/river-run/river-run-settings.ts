/** Tuning values for a run. Distances are world units, speeds are units per second and times are seconds. */
export interface RiverRunSettings {
  readonly startingLives: number;
  readonly startingPlayerSpeed: number;
  readonly playerSpeedIncreasePerZUnit: number;
  readonly maxPlayerSpeedIncrease: number;
  readonly spawnDistanceMin: number;
  readonly spawnDistanceMax: number;

  /** How far ahead of the player the track is kept populated. */
  readonly spawnZ: number;
  readonly collisionRadius: number;
  readonly scoringPerSecond: number;

  /** Score interval between spoken score milestones. */
  readonly scoreAnnouncementStep: number;

  /** Chance from 0 to 1 that a spawned object is a pickup rather than an obstacle. */
  readonly pickupSpawnChance: number;
  readonly pickupScoreBonus: number;

  /** Distance within which objects ahead emit their approach cue. */
  readonly approachNoiseRadius: number;
  readonly approachNoiseInterval: number;
  readonly riverNoiseInterval: number;

  /** How far outside the outer lanes the river is heard. */
  readonly riverNoiseLaneOffset: number;
}

/** Default tuning. */
export const DEFAULT_SETTINGS: RiverRunSettings = {
  startingLives: 3,
  startingPlayerSpeed: 1,
  playerSpeedIncreasePerZUnit: 0.05,
  maxPlayerSpeedIncrease: 3,
  spawnDistanceMin: 4,
  spawnDistanceMax: 8,
  spawnZ: 22,
  collisionRadius: 0.5,
  scoringPerSecond: 1,
  scoreAnnouncementStep: 100,
  pickupSpawnChance: 0.35,
  pickupScoreBonus: 25,
  approachNoiseRadius: 15,
  approachNoiseInterval: 0.75,
  riverNoiseInterval: 2,
  riverNoiseLaneOffset: 4,
};
