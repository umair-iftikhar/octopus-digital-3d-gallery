/**
 * VOICE: reads the texts of the tours aloud. Uses the recording when there is one, else the voice of the computer.
 *
 * The recordings are large, so their file is loaded after the page is ready to use.
 */
window.VoicePlayer = class VoicePlayer {
  /**
   * @param {{file: string, recordings: function(): object, onTalking?: function(boolean): void, onBlocked?: Function}} options
   *   file: script with the recordings, recordings: gives them once loaded ({key: base64 mp3}),
   *   onTalking: speech starts or ends, onBlocked: the browser wants a click before it plays sound
   */
  constructor({ file, recordings, onTalking = () => {}, onBlocked = () => {} }) {
    this.recordings = recordings;
    this.onTalking = onTalking;
    this.onBlocked = onBlocked;
    this.audio = null;
    /** Changes with every new text, so late answers of the browser for an old text are ignored. */
    this.turn = 0;

    this.fileLoaded = false;
    const script = document.createElement("script");
    script.src = file;
    const loaded = new Promise((resolve) => (script.onload = script.onerror = resolve));
    const waitedLongEnough = new Promise((resolve) => setTimeout(resolve, 6000));
    this.whenReady = Promise.race([loaded, waitedLongEnough]).then(() => (this.fileLoaded = true));
    document.body.append(script);
  }

  /**
   * Speaks a text.
   * @param {string} key name of the recording
   * @param {string} text what to say when there is no recording
   * @param {Function} onEnd called once, also when there is no sound at all
   */
  async speak(key, text, onEnd) {
    this.stop();
    const turn = this.turn;
    const isOutdated = () => turn !== this.turn;
    const end = () => {
      if (!isOutdated()) {
        this.audio = null;
        this.onTalking(false);
        onEnd();
      }
    };

    if (!this.recordingOf(key) && !this.fileLoaded) {
      await this.whenReady;
      if (isOutdated()) {
        return;
      }
    }
    this.onTalking(true);
    if (this.recordingOf(key)) {
      this.playRecording(this.recordingOf(key), {
        onEnd: end,
        onBroken: () => !isOutdated() && this.useComputerVoice(text, end),
        onBlocked: () => {
          if (!isOutdated()) {
            end();
            this.onBlocked();
          }
        },
      });
    } else {
      this.useComputerVoice(text, end);
    }
  }

  recordingOf(key) {
    return (this.recordings() || {})[key];
  }

  playRecording(base64, { onEnd, onBroken, onBlocked }) {
    this.audio = new Audio("data:audio/mpeg;base64," + base64);
    this.audio.onended = onEnd;
    this.audio.onerror = onBroken;
    this.audio.play().catch(onBlocked);
  }

  useComputerVoice(text, onEnd) {
    if (!window.speechSynthesis) {
      onEnd();
      return;
    }
    const speech = new SpeechSynthesisUtterance(text);
    speech.lang = "en-GB";
    speech.onend = speech.onerror = onEnd;
    speechSynthesis.speak(speech);
  }

  stop() {
    this.turn++;
    if (this.audio) {
      this.audio.onended = this.audio.onerror = null;
      this.audio.pause();
      this.audio = null;
    }
    if (window.speechSynthesis) {
      speechSynthesis.cancel();
    }
    this.onTalking(false);
  }

  pause() {
    if (this.audio) {
      this.audio.pause();
    } else if (window.speechSynthesis) {
      speechSynthesis.pause();
    }
  }

  resume() {
    if (this.audio) {
      this.audio.play().catch(() => this.stop());
    } else if (window.speechSynthesis) {
      speechSynthesis.resume();
    }
  }
};
