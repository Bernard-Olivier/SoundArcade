import { SoundProfile, Waveform } from '../../abstractions/sound-profile';

const LANE_WIDTH = 3;

/** Lane X positions. Left is positive because +X is on the player's left. */
export const LaneX = {
  Width: LANE_WIDTH,
  Left: LANE_WIDTH,
  Center: 0,
  Right: -LANE_WIDTH,
} as const;

/** Y value shared by everything on the track. */
export const GROUND_Y = 0;

/** Identifiers of the sounds used in a run. */
export enum SoundId {
  RiverNoise = 'river_noise',
  ObstacleNoise = 'obstacle_noise',
  RewardNoise = 'reward_noise',
  Collision = 'collision',
  Reward = 'reward',
  LaneChange = 'lane_change',
}

/** Spoken text. */
export const Speech = {
  RunStarted: 'Run started',
  Paused: 'Paused',
  Resumed: 'Resumed',
  ScorePrefix: 'Score',
  HitPrefix: 'Hit.',
  LivesLeftSuffix: 'lives left',
  GameOverPrefix: 'Game over. Final score',
  PickupPrefix: 'Pickup. Plus',
} as const;

/** Playback volumes. */
export const Volume = {
  Full: 1,
  ApproachNoiseMax: 0.6,
  ApproachNoiseMin: 0.01,
  RiverAmbient: 0.005,
  PickupCollected: 0.9,
  LaneChange: 0.4,
} as const;

/** Per-asset gain for recorded sounds. */
export const Gain = {
  RiverNoise: 0.5,
} as const;

/** Playback pitches. */
export const Pitch = {
  Base: 1,
  ObstacleNoiseFar: 1,
  ObstacleNoiseNear: 1.5,

  /** Fraction of the approach radius within which the obstacle cue rises in pitch. */
  ObstacleNoiseRampFraction: 0.25,
} as const;

/** Generated sounds. */
export const SoundProfiles = {
  ObstacleNoise: new SoundProfile(Waveform.Square, 220, 0.15),
  Collision: new SoundProfile(Waveform.Sawtooth, 110, 0.3),
  RewardNoise: new SoundProfile(Waveform.Sine, 660, 0.15),
  Reward: new SoundProfile(Waveform.Sine, 880, 0.3),
  LaneChange: new SoundProfile(Waveform.Triangle, 440, 0.08),
} as const;
