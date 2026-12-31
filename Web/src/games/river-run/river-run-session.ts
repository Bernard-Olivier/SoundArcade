import { clamp } from '../../abstractions/clamp';
import type { IRenderer } from '../../abstractions/renderer';
import { Vector3 } from '../../abstractions/vector3';
import { isWithinBuffer } from '../../domain/services/proximity-collision';
import type { Theme } from '../../domain/theme';
import type { GameObject } from './models/game-object';
import { Obstacle } from './models/obstacle';
import { Pickup } from './models/pickup';
import { Player } from './models/player';
import { RunCommand } from './models/run-command';
import { playSound, speak, stopSound, type RunEvent } from './models/run-event';
import { SessionState } from './models/session-state';
import { DEFAULT_SETTINGS, type RiverRunSettings } from './river-run-settings';
import { GROUND_Y, LaneX, Pitch, SoundId, Speech, Volume } from './run-constants';
import { Spawner, type RandomSource } from './services/spawner';

const HUD_MARGIN_X = 20;
const HUD_MARGIN_Y = 20;
const HUD_FONT_SIZE = 24;
const HUD_LINE_HEIGHT = 30;
const HUD_SCORE_LABEL = 'Score:';
const HUD_LIVES_LABEL = 'Lives:';
const LANE_RENDER_DISTANCE_BEHIND = 2;
const LANE_RENDER_LENGTH = 28;

/** Rules and state of one run. Feedback is returned as events, never played directly. */
export class RiverRunSession {
  private readonly spawner: Spawner<Obstacle | Pickup>;
  private currentObstacles: readonly Obstacle[] = [];
  private currentPickups: readonly Pickup[] = [];
  private currentPlayer: Player;
  private currentState = SessionState.GameOver;
  private currentLives: number;
  private currentScore = 0;
  private scoreRemainder = 0;
  private nextScoreAnnouncement: number;
  private elapsedSeconds = 0;
  private nextRiverNoiseAt = 0;
  private obstacleNoiseZoneOccupied = false;
  private pickupNoiseZoneOccupied = false;

  public constructor(
    private readonly theme: Theme,
    private readonly settings: RiverRunSettings = DEFAULT_SETTINGS,
    random?: RandomSource,
  ) {
    this.spawner = new Spawner<Obstacle | Pickup>(
      [
        { create: (position) => this.createObstacle(position), weight: 1 - settings.pickupSpawnChance },
        { create: (position) => this.createPickup(position), weight: settings.pickupSpawnChance },
      ],
      settings.spawnZ,
      settings.spawnDistanceMin,
      settings.spawnDistanceMax,
      random,
    );
    this.currentPlayer = this.createPlayer();
    this.currentLives = settings.startingLives;
    this.nextScoreAnnouncement = settings.scoreAnnouncementStep;
  }

  /** Obstacles on the track. */
  public get obstacles(): readonly Obstacle[] {
    return this.currentObstacles;
  }

  /** Pickups on the track. */
  public get pickups(): readonly Pickup[] {
    return this.currentPickups;
  }

  /** The runner. */
  public get player(): Player {
    return this.currentPlayer;
  }

  /** Lifecycle state. */
  public get state(): SessionState {
    return this.currentState;
  }

  /** Lives left. */
  public get lives(): number {
    return this.currentLives;
  }

  /** Current score. */
  public get score(): number {
    return this.currentScore;
  }

  /** Starts a fresh run. */
  public start(): readonly RunEvent[] {
    this.spawner.reset();
    this.currentObstacles = [];
    this.currentPickups = [];
    this.currentPlayer = this.createPlayer();
    this.currentLives = this.settings.startingLives;
    this.currentScore = 0;
    this.scoreRemainder = 0;
    this.nextScoreAnnouncement = this.settings.scoreAnnouncementStep;
    this.elapsedSeconds = 0;
    this.nextRiverNoiseAt = 0;
    this.obstacleNoiseZoneOccupied = false;
    this.pickupNoiseZoneOccupied = false;
    this.currentState = SessionState.Playing;

    return [speak(Speech.RunStarted)];
  }

  /** Applies a player command. Commands that make no sense in the current state are ignored. */
  public handleCommand(command: RunCommand): readonly RunEvent[] {
    switch (this.currentState) {
      case SessionState.Playing:
        return this.handlePlayingCommand(command);
      case SessionState.Paused:
        if (command === RunCommand.TogglePause) {
          this.currentState = SessionState.Playing;
          return [speak(Speech.Resumed)];
        }

        return [];
      case SessionState.GameOver:
        return command === RunCommand.Restart ? this.start() : [];
    }
  }

  /** Advances the run by a time step. Does nothing unless playing. */
  public update(deltaTimeSeconds: number): readonly RunEvent[] {
    if (this.currentState !== SessionState.Playing) {
      return [];
    }

    const events: RunEvent[] = [];
    this.elapsedSeconds += deltaTimeSeconds;
    this.scoreElapsedTime(deltaTimeSeconds, events);
    this.spawnObjects();
    this.currentPlayer.advance(deltaTimeSeconds);
    this.updateObstacles(events);

    if (this.isGameOver()) {
      return events;
    }

    this.updatePickups(events);
    this.playRiverNoise(events);

    return events;
  }

  /** Repeats the outcome of a finished run, for a player returning to the game. */
  public describeOutcome(): readonly RunEvent[] {
    return this.isGameOver() ? [this.gameOverSpeech()] : [];
  }

  /** Draws the track, objects and HUD. */
  public render(renderer: IRenderer): void {
    renderer.setCameraTarget(this.currentPlayer.position);
    this.renderHud(renderer);

    const laneStartZ = this.currentPlayer.position.z - LANE_RENDER_DISTANCE_BEHIND;

    for (const laneX of [LaneX.Left, LaneX.Center, LaneX.Right]) {
      renderer.drawLine(
        new Vector3(laneX, GROUND_Y, laneStartZ),
        new Vector3(laneX, GROUND_Y, laneStartZ + LANE_RENDER_LENGTH),
        this.theme.colorPalette.primary,
      );
    }

    for (const gameObject of [this.currentPlayer, ...this.currentObstacles, ...this.currentPickups]) {
      gameObject.render(renderer);
    }
  }

  /** Places an obstacle on the track. */
  public queueObstacle(laneX: number, z: number): void {
    this.currentObstacles = [...this.currentObstacles, this.createObstacle(new Vector3(laneX, GROUND_Y, z))];
  }

  /** Places a pickup on the track. */
  public queuePickup(laneX: number, z: number): void {
    this.currentPickups = [...this.currentPickups, this.createPickup(new Vector3(laneX, GROUND_Y, z))];
  }

  private handlePlayingCommand(command: RunCommand): readonly RunEvent[] {
    switch (command) {
      case RunCommand.TogglePause:
        this.currentState = SessionState.Paused;
        return [speak(Speech.Paused)];
      case RunCommand.MoveLeft:
        return this.changeLane(() => {
          this.currentPlayer.moveLeft();
        });
      case RunCommand.MoveRight:
        return this.changeLane(() => {
          this.currentPlayer.moveRight();
        });
      case RunCommand.Restart:
        return [];
    }
  }

  /** Sounds only when the lane changes, so silence tells the player they are already on the outer lane. */
  private changeLane(move: () => void): readonly RunEvent[] {
    const previousX = this.currentPlayer.position.x;
    move();
    const { x, z } = this.currentPlayer.position;

    if (x === previousX) {
      return [];
    }

    // Offset from the player by the lane's own position: heard left, centered or right to match the lane entered.
    return [playSound(SoundId.LaneChange, new Vector3(x + x, GROUND_Y, z), Volume.LaneChange)];
  }

  private scoreElapsedTime(deltaTimeSeconds: number, events: RunEvent[]): void {
    this.scoreRemainder += this.settings.scoringPerSecond * deltaTimeSeconds;

    const earned = Math.floor(this.scoreRemainder);

    if (earned > 0) {
      this.scoreRemainder -= earned;
      this.addScore(earned, events);
    }
  }

  private addScore(points: number, events: RunEvent[]): void {
    this.currentScore += points;

    while (this.currentScore >= this.nextScoreAnnouncement) {
      events.push(speak(`${Speech.ScorePrefix} ${this.nextScoreAnnouncement}`));
      this.nextScoreAnnouncement += this.settings.scoreAnnouncementStep;
    }
  }

  private spawnObjects(): void {
    for (const spawned of this.spawner.update(this.currentPlayer.position.z)) {
      if (spawned instanceof Obstacle) {
        this.currentObstacles = [...this.currentObstacles, spawned];
      } else {
        this.currentPickups = [...this.currentPickups, spawned];
      }
    }
  }

  private updateObstacles(events: RunEvent[]): void {
    let zoneOccupied = false;

    for (const obstacle of this.currentObstacles) {
      if (this.touchesPlayer(obstacle)) {
        this.currentObstacles = this.currentObstacles.filter((other) => other !== obstacle);
        this.currentLives--;
        events.push(speak(`${Speech.HitPrefix} ${this.currentLives} ${Speech.LivesLeftSuffix}`));
        events.push(playSound(SoundId.Collision));

        if (this.currentLives <= 0) {
          this.currentState = SessionState.GameOver;
          events.push(this.gameOverSpeech());
          break;
        }
      } else if (this.isApproaching(obstacle)) {
        zoneOccupied = true;

        if (this.isNoiseDue(obstacle)) {
          const distance = this.distanceToPlayer(obstacle);
          events.push(
            playSound(SoundId.ObstacleNoise, obstacle.position, this.approachVolume(distance), this.approachPitch(distance)),
          );
        }
      }
    }

    this.currentObstacles = this.currentObstacles.filter((obstacle) => !this.isBehindPlayer(obstacle));

    // Silence the cue the moment the way ahead clears, so its tail does not suggest a lane is still blocked.
    if (this.obstacleNoiseZoneOccupied && !zoneOccupied) {
      events.push(stopSound(SoundId.ObstacleNoise));
    }

    this.obstacleNoiseZoneOccupied = zoneOccupied;
  }

  private updatePickups(events: RunEvent[]): void {
    let zoneOccupied = false;

    for (const pickup of this.currentPickups) {
      if (this.touchesPlayer(pickup)) {
        this.currentPickups = this.currentPickups.filter((other) => other !== pickup);
        events.push(speak(`${Speech.PickupPrefix} ${this.settings.pickupScoreBonus}`));
        events.push(playSound(SoundId.Reward, pickup.position, Volume.PickupCollected));
        this.addScore(this.settings.pickupScoreBonus, events);
      } else if (this.isApproaching(pickup)) {
        zoneOccupied = true;

        if (this.isNoiseDue(pickup)) {
          events.push(
            playSound(SoundId.RewardNoise, pickup.position, this.approachVolume(this.distanceToPlayer(pickup))),
          );
        }
      }
    }

    this.currentPickups = this.currentPickups.filter((pickup) => !this.isBehindPlayer(pickup));

    if (this.pickupNoiseZoneOccupied && !zoneOccupied) {
      events.push(stopSound(SoundId.RewardNoise));
    }

    this.pickupNoiseZoneOccupied = zoneOccupied;
  }

  private playRiverNoise(events: RunEvent[]): void {
    if (this.elapsedSeconds < this.nextRiverNoiseAt) {
      return;
    }

    this.nextRiverNoiseAt = this.elapsedSeconds + this.settings.riverNoiseInterval;

    for (const x of [LaneX.Left + this.settings.riverNoiseLaneOffset, LaneX.Right - this.settings.riverNoiseLaneOffset]) {
      const position = new Vector3(x, GROUND_Y, this.currentPlayer.position.z);
      events.push(playSound(SoundId.RiverNoise, position, Volume.RiverAmbient));
    }
  }

  private renderHud(renderer: IRenderer): void {
    const { accent } = this.theme.colorPalette;
    renderer.drawScreenText(HUD_MARGIN_X, HUD_MARGIN_Y, `${HUD_SCORE_LABEL} ${this.currentScore}`, HUD_FONT_SIZE, accent);
    renderer.drawScreenText(
      HUD_MARGIN_X,
      HUD_MARGIN_Y + HUD_LINE_HEIGHT,
      `${HUD_LIVES_LABEL} ${this.currentLives}`,
      HUD_FONT_SIZE,
      accent,
    );
  }

  private isGameOver(): boolean {
    return this.currentState === SessionState.GameOver;
  }

  private gameOverSpeech(): RunEvent {
    return speak(`${Speech.GameOverPrefix} ${this.currentScore}`);
  }

  private touchesPlayer(gameObject: GameObject): boolean {
    return isWithinBuffer(gameObject.position, this.currentPlayer.position, this.settings.collisionRadius);
  }

  private isBehindPlayer(gameObject: GameObject): boolean {
    return gameObject.position.z < this.currentPlayer.position.z;
  }

  private distanceToPlayer(gameObject: GameObject): number {
    return Vector3.distance(gameObject.position, this.currentPlayer.position);
  }

  private isApproaching(gameObject: GameObject): boolean {
    return (
      gameObject.position.z > this.currentPlayer.position.z &&
      this.distanceToPlayer(gameObject) <= this.settings.approachNoiseRadius
    );
  }

  private isNoiseDue(gameObject: GameObject): boolean {
    return gameObject.tryScheduleNoise(this.elapsedSeconds, this.settings.approachNoiseInterval);
  }

  private approachVolume(distance: number): number {
    return interpolate(
      Volume.ApproachNoiseMin,
      Volume.ApproachNoiseMax,
      proximity(distance, this.settings.approachNoiseRadius),
    );
  }

  private approachPitch(distance: number): number {
    return interpolate(
      Pitch.ObstacleNoiseFar,
      Pitch.ObstacleNoiseNear,
      proximity(distance, this.settings.approachNoiseRadius * Pitch.ObstacleNoiseRampFraction),
    );
  }

  private createPlayer(): Player {
    return new Player(
      this.theme.colorPalette.tertiary,
      new Vector3(LaneX.Center, GROUND_Y, 0),
      this.settings.startingPlayerSpeed,
      this.settings.playerSpeedIncreasePerZUnit,
      this.settings.maxPlayerSpeedIncrease,
    );
  }

  private createObstacle(position: Vector3): Obstacle {
    return new Obstacle(position, this.theme.colorPalette.secondary);
  }

  private createPickup(position: Vector3): Pickup {
    return new Pickup(position, this.theme.colorPalette.accent);
  }
}

/** Returns 1 at the player, falling to 0 at the radius and beyond. */
function proximity(distance: number, radius: number): number {
  return radius <= 0 ? 1 : 1 - clamp(distance / radius, 0, 1);
}

function interpolate(from: number, to: number, fraction: number): number {
  return from + fraction * (to - from);
}
