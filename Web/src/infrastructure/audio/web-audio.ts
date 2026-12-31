import type { IAudio } from '../../abstractions/audio';
import { clamp } from '../../abstractions/clamp';
import type { SoundProfile } from '../../abstractions/sound-profile';
import { Vector3 } from '../../abstractions/vector3';
import { computeAttenuation, computeChannelVolumes, computePan } from './spatial-audio-math';
import { synthesize } from './wave-synthesizer';

/** Most instances of one sound that play at once; starting another cuts off the oldest. */
const MAX_VOICES_PER_SOUND = 4;
const CENTER_PAN = 0;

enum Channel {
  Left = 0,
  Right = 1,
}

interface Sound {
  readonly gain: number;
  readonly voices: Set<AudioBufferSourceNode>;

  /** Missing while the asset is loading, or if it failed to load. */
  buffer: AudioBuffer | undefined;
}

/** Web Audio implementation of positional audio. */
export class WebAudio implements IAudio {
  private readonly masterGain: GainNode;
  private readonly sounds = new Map<string, Sound>();
  private readonly assets = new Map<string, Promise<AudioBuffer | undefined>>();
  private listenerPosition = Vector3.zero;

  /** @param context Context created or resumed in response to a user gesture, as browsers require. */
  public constructor(private readonly context: AudioContext) {
    this.masterGain = context.createGain();
    this.masterGain.connect(context.destination);
  }

  public registerSound(soundId: string, assetUrl: string, gain = 1): void {
    const sound = this.storeSound(soundId, gain, undefined);

    void this.loadAsset(assetUrl).then((buffer) => {
      sound.buffer = buffer;
    });
  }

  public registerGeneratedSound(soundId: string, profile: SoundProfile): void {
    const samples = synthesize(profile, this.context.sampleRate);
    const buffer = this.context.createBuffer(1, samples.length, this.context.sampleRate);
    buffer.copyToChannel(samples, 0);
    this.storeSound(soundId, profile.gain, buffer);
  }

  public playSound(soundId: string, volume: number, pitch = 1): void {
    this.play(soundId, volume, CENTER_PAN, pitch);
  }

  public playSoundAt(soundId: string, position: Vector3, volume: number, pitch = 1): void {
    this.play(
      soundId,
      volume * computeAttenuation(this.listenerPosition, position),
      computePan(this.listenerPosition, position),
      pitch,
    );
  }

  public stopSound(soundId: string): void {
    for (const voice of this.sounds.get(soundId)?.voices ?? []) {
      voice.stop();
    }
  }

  public setListenerPosition(position: Vector3): void {
    this.listenerPosition = position;
  }

  public setMasterVolume(volume: number): void {
    this.masterGain.gain.value = clamp(volume, 0, 1);
  }

  private storeSound(soundId: string, gain: number, buffer: AudioBuffer | undefined): Sound {
    this.stopSound(soundId);
    const sound: Sound = { gain, buffer, voices: new Set() };
    this.sounds.set(soundId, sound);
    return sound;
  }

  private loadAsset(assetUrl: string): Promise<AudioBuffer | undefined> {
    const existing = this.assets.get(assetUrl);

    if (existing !== undefined) {
      return existing;
    }

    const asset = this.fetchAsset(assetUrl).catch((error: unknown) => {
      // The game stays playable without the sound. Forgetting the asset lets the next registration retry.
      console.error(`Could not load sound ${assetUrl}.`, error);
      this.assets.delete(assetUrl);
      return undefined;
    });
    this.assets.set(assetUrl, asset);
    return asset;
  }

  private async fetchAsset(assetUrl: string): Promise<AudioBuffer> {
    const response = await fetch(assetUrl);

    if (!response.ok) {
      throw new Error(`Request failed with status ${response.status}.`);
    }

    return this.context.decodeAudioData(await response.arrayBuffer());
  }

  private play(soundId: string, volume: number, pan: number, pitch: number): void {
    const sound = this.sounds.get(soundId);

    if (sound === undefined) {
      throw new Error(`Sound '${soundId}' is not registered.`);
    }

    // A stopped context would hold sounds back and play them all at once, at outdated positions, when it resumes.
    if (sound.buffer === undefined || this.context.state !== 'running') {
      return;
    }

    const [oldestVoice] = sound.voices;

    if (oldestVoice !== undefined && sound.voices.size >= MAX_VOICES_PER_SOUND) {
      sound.voices.delete(oldestVoice);
      oldestVoice.stop();
    }

    const { left, right } = computeChannelVolumes(clamp(volume * sound.gain, 0, 1), pan);
    const voice = this.context.createBufferSource();
    const merger = this.context.createChannelMerger(2);
    voice.buffer = sound.buffer;
    voice.playbackRate.value = Math.max(0, pitch);
    voice.connect(this.createMonoGain(left)).connect(merger, 0, Channel.Left);
    voice.connect(this.createMonoGain(right)).connect(merger, 0, Channel.Right);
    merger.connect(this.masterGain);
    voice.addEventListener('ended', () => {
      sound.voices.delete(voice);
      merger.disconnect();
    });
    sound.voices.add(voice);
    voice.start();
  }

  /** Creates a gain that mixes its input down to mono, so stereo recordings can be panned too. */
  private createMonoGain(volume: number): GainNode {
    const gain = this.context.createGain();
    gain.channelCount = 1;
    gain.channelCountMode = 'explicit';
    gain.gain.value = volume;
    return gain;
  }
}
