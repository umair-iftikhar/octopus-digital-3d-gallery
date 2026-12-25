/**
 * SOUNDSCAPE: background sound of the rooms, steps and an alarm signal. All sounds are made in the browser; there are no
 * sound files.
 */
window.Soundscape = class Soundscape {
  /** How loud the machines are in a room; rooms that are not named are quiet. */
  static MACHINE_LEVEL = { factory: 1, diglog: 0.55, twin: 0.35, office: 0.35, hall: 0.12 };
  /** Rooms where steps sound soft. */
  static SOFT_FLOORS = ["office", "library"];
  static STEP_LENGTH = 0.85;

  constructor() {
    this.context = null;
    this.walked = 0;
    this.lastPlace = null;
  }

  get isOn() {
    return !!this.context && this.context.state === "running";
  }

  /** Browsers allow sound only after a click or a key. */
  switchOn() {
    if (!this.context) {
      this.build();
    }
    this.context.resume();
  }

  switchOff() {
    if (this.context) {
      this.context.suspend();
    }
  }

  build() {
    this.context = new AudioContext();
    this.output = this.context.createGain();
    this.output.gain.value = 0.5;
    this.output.connect(this.context.destination);
    this.air = this.loop(this.noise(2), "lowpass", 260, 0.4);
    this.machines = this.loop(this.noise(2), "bandpass", 900, 1.1);
    this.wind = this.loop(this.noise(2), "lowpass", 520, 0.3);
    const motor = new OscillatorNode(this.context, { type: "sawtooth", frequency: 49 });
    this.hum = this.loop(motor, "lowpass", 170, 1);
  }

  /**
   * Noise that repeats.
   * @param {function(number): number} volume loudness from the start (0) to the end (1)
   */
  noise(seconds, volume = () => 1) {
    const { sampleRate } = this.context;
    const buffer = this.context.createBuffer(1, sampleRate * seconds, sampleRate);
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) {
      samples[i] = (Math.random() * 2 - 1) * volume(i / samples.length);
    }
    return new AudioBufferSourceNode(this.context, { buffer, loop: true });
  }

  /** Sends a source through a filter; returns its volume control, which starts at 0. */
  loop(source, type, frequency, sharpness) {
    const filter = new BiquadFilterNode(this.context, { type, frequency, Q: sharpness });
    const volume = new GainNode(this.context, { gain: 0 });
    source.connect(filter).connect(volume).connect(this.output);
    source.start();
    return volume.gain;
  }

  /**
   * Call for every picture.
   * @param {{room: string, x: number, z: number, isWalking: boolean, isTalking: boolean}} visitor
   */
  update({ room, x, z, isWalking, isTalking }) {
    if (!this.isOn) {
      return;
    }
    const isOutside = room === "fuel";
    const isRunning = PLANT.running;
    const level = (Soundscape.MACHINE_LEVEL[room] || 0) * (isTalking ? 0.45 : 1);
    const { currentTime } = this.context;
    this.hum.setTargetAtTime(level * (isRunning ? 0.16 : 0.056), currentTime, 0.4);
    this.machines.setTargetAtTime(level * (isRunning ? 0.055 : 0.004), currentTime, 0.4);
    this.air.setTargetAtTime(isOutside ? 0.02 : 0.09, currentTime, 0.5);
    this.wind.setTargetAtTime(isOutside ? 0.12 : 0, currentTime, 0.6);

    if (isWalking && this.lastPlace) {
      this.walked += Math.hypot(x - this.lastPlace[0], z - this.lastPlace[1]);
      if (this.walked > Soundscape.STEP_LENGTH) {
        this.walked = 0;
        this.playStep(Soundscape.SOFT_FLOORS.includes(room) ? 320 : 620);
      }
    }
    this.lastPlace = [x, z];
  }

  playStep(brightness) {
    const source = this.noise(0.05, (share) => (1 - share) ** 3);
    source.loop = false;
    this.loop(source, "lowpass", brightness, 1).value = 0.22;
  }

  /** Two tones. */
  playAlarm() {
    if (this.isOn) {
      this.tone(880, 0.22, 0);
      this.tone(660, 0.3, 0.24);
    }
  }

  tone(frequency, seconds, delay) {
    const start = this.context.currentTime + delay;
    const oscillator = new OscillatorNode(this.context, { type: "square", frequency });
    const volume = new GainNode(this.context, { gain: 0 });
    volume.gain.setValueAtTime(0, start);
    volume.gain.linearRampToValueAtTime(0.12, start + 0.01);
    volume.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    oscillator.connect(volume).connect(this.output);
    oscillator.start(start);
    oscillator.stop(start + seconds + 0.05);
  }
};
