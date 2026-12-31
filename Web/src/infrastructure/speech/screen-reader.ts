import type { ISpeechChannel } from './speech-channel';

/** Lets text queued in the same moment reach the screen reader as one announcement, in order. */
const BATCH_MILLISECONDS = 50;
const SENTENCE_SEPARATOR = '. ';

/** Announcements are removed once read, so they are not found later when browsing the page. */
const ANNOUNCEMENT_LIFETIME_MILLISECONDS = 5000;

/** Hands text to the player's screen reader through ARIA live regions. */
export class ScreenReader implements ISpeechChannel {
  private pendingTexts: string[] = [];
  private batchTimer: ReturnType<typeof setTimeout> | undefined;
  private interruptNext = false;

  /**
   * The regions must not be atomic, or every announcement would repeat the ones still on the page.
   * @param politeRegion Live region whose announcements wait for current speech to finish.
   * @param assertiveRegion Live region whose announcements interrupt current speech.
   */
  public constructor(
    private readonly politeRegion: HTMLElement,
    private readonly assertiveRegion: HTMLElement,
  ) {}

  public speak(text: string): void {
    this.pendingTexts.push(text);
    this.batchTimer ??= setTimeout(() => {
      this.announcePending();
    }, BATCH_MILLISECONDS);
  }

  public stop(): void {
    clearTimeout(this.batchTimer);
    this.batchTimer = undefined;
    this.pendingTexts = [];
    this.interruptNext = true;
  }

  public setVolume(): void {
    // The screen reader controls its own volume.
  }

  private announcePending(): void {
    const region = this.interruptNext ? this.assertiveRegion : this.politeRegion;
    // A new element is announced even when its text repeats the previous one.
    const announcement = document.createElement('p');
    announcement.textContent = this.pendingTexts.join(SENTENCE_SEPARATOR);
    region.append(announcement);

    setTimeout(() => {
      announcement.remove();
    }, ANNOUNCEMENT_LIFETIME_MILLISECONDS);

    this.batchTimer = undefined;
    this.pendingTexts = [];
    this.interruptNext = false;
  }
}
