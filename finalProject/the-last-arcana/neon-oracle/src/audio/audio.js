/**
 * Procedural horror sound, no audio files: a detuned low drone, a heartbeat that speeds up with
 * dread, a whisper on hover and a screech + sub-boom stinger when a card is revealed.
 * Browsers only allow audio after a user gesture, so `unlock` is called from a pointer event.
 */
export function createAudio() {
  let ctx = null;
  let master = null;
  let noise = null;
  let drone = null;
  let droneFilter = null;
  let heartbeat = null;
  let dread = 0;

  function thump(time, strength) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(70, time);
    osc.frequency.exponentialRampToValueAtTime(34, time + 0.18);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(strength, time + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.25);
    osc.connect(gain).connect(master);
    osc.start(time);
    osc.stop(time + 0.3);
  }

  function scheduleHeartbeat() {
    if (dread > 0.2) {
      const now = ctx.currentTime;
      thump(now, 0.5 * dread);
      thump(now + 0.2, 0.32 * dread);
    }
    heartbeat = setTimeout(scheduleHeartbeat, 1300 - dread * 650);
  }

  function noiseSource() {
    const source = ctx.createBufferSource();
    source.buffer = noise;
    return source;
  }

  function init() {
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context) return;
    ctx = new Context();
    master = ctx.createGain();
    master.gain.value = 0.7;
    master.connect(ctx.destination);

    noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

    droneFilter = ctx.createBiquadFilter();
    droneFilter.type = 'lowpass';
    droneFilter.frequency.value = 180;
    drone = ctx.createGain();
    drone.gain.value = 0.1;
    for (const freq of [55, 55.8, 82.1]) {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.value = freq;
      osc.connect(droneFilter);
      osc.start();
    }
    droneFilter.connect(drone).connect(master);
    scheduleHeartbeat();
  }

  return {
    unlock() {
      if (!ctx) init();
      else if (ctx.state === 'suspended') ctx.resume();
    },
    setDread(value) {
      dread = value;
      if (!ctx) return;
      droneFilter.frequency.setTargetAtTime(180 + value * 500, ctx.currentTime, 0.5);
      drone.gain.setTargetAtTime(0.1 + value * 0.16, ctx.currentTime, 0.5);
    },
    whisper() {
      if (!ctx) return;
      const now = ctx.currentTime;
      const source = noiseSource();
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.Q.value = 4;
      filter.frequency.setValueAtTime(1800, now);
      filter.frequency.linearRampToValueAtTime(3200, now + 0.8);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.07, now + 0.3);
      gain.gain.linearRampToValueAtTime(0.0001, now + 0.8);
      source.connect(filter).connect(gain).connect(master);
      source.start(now);
      source.stop(now + 0.9);
    },
    stinger() {
      if (!ctx) return;
      const now = ctx.currentTime;
      const burst = noiseSource();
      const burstGain = ctx.createGain();
      burstGain.gain.setValueAtTime(0.5, now);
      burstGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.7);
      burst.connect(burstGain).connect(master);
      burst.start(now);
      burst.stop(now + 0.8);

      const screechGain = ctx.createGain();
      screechGain.gain.setValueAtTime(0.0001, now);
      screechGain.gain.exponentialRampToValueAtTime(0.22, now + 0.03);
      screechGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.9);
      screechGain.connect(master);
      for (const detune of [1, 1.51]) {
        const osc = ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(820 * detune, now);
        osc.frequency.exponentialRampToValueAtTime(110 * detune, now + 0.85);
        osc.connect(screechGain);
        osc.start(now);
        osc.stop(now + 0.95);
      }
      const boom = ctx.createOscillator();
      const boomGain = ctx.createGain();
      boom.frequency.setValueAtTime(70, now);
      boom.frequency.exponentialRampToValueAtTime(28, now + 1.1);
      boomGain.gain.setValueAtTime(0.7, now);
      boomGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.2);
      boom.connect(boomGain).connect(master);
      boom.start(now);
      boom.stop(now + 1.3);
    },
  };
}
