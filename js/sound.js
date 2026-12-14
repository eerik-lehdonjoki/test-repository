/* The lake and forest use different loop lengths, so their rhythms slowly shift. */
class ForestSound {
  constructor() {
    this.on = false;
    this.night = false;
    this.tracks = new Map();
    this.useMedia = location.protocol === "file:" || !window.AudioContext;
    document.addEventListener("visibilitychange", () => this.update().catch(() => this.fail()));
  }

  level(name) {
    if (!this.on || document.hidden) return 0;
    if (name === "pielinen") return 0.79;
    if (name === "morning") return this.night ? 0 : 0.56;
    return this.night ? 0.87 : 0;
  }

  async load(name) {
    const url = "./assets/audio/" + name + ".mp3";
    const ctx = this.context;
    const response = await fetch(url);
    if (!response.ok) throw new Error("Ääniraitaa ei voi ladata.");
    const buffer = await ctx.decodeAudioData(await response.arrayBuffer());
    if (ctx !== this.context) return;
    const source = ctx.createBufferSource();
    const gain = ctx.createGain();
    source.buffer = buffer;
    source.loop = true;
    source.connect(gain).connect(ctx.destination);
    gain.gain.value = 0;
    this.tracks.set(name, gain);
    source.start();
    this.fade(gain, this.level(name));
  }

  fade(track, level) {
    const now = this.context.currentTime;
    track.gain.cancelScheduledValues(now);
    track.gain.setTargetAtTime(level, now, level ? 0.32 : 0.11);
  }

  async update() {
    const active = this.on && !document.hidden;
    const tasks = [];
    clearTimeout(this.suspendTimer);
    if (active && !this.useMedia) {
      this.context ??= new AudioContext();
      tasks.push(this.context.resume());
    }

    for (const name of ["pielinen", "morning", "dusk"]) {
      const level = this.level(name);
      const track = this.tracks.get(name);
      if (this.useMedia) {
        // Local files cannot be fetched on all browsers.
        if (!level) {
          track?.pause();
        } else {
          const media = track || new Audio("./assets/audio/" + name + ".mp3");
          media.loop = true;
          media.volume = level;
          this.tracks.set(name, media);
          tasks.push(media.play().catch(error => {
            if (this.level(name)) throw error;
          }));
        }
      } else if (track) {
        this.fade(track, level);
      } else if (level && !this.tracks.has(name)) {
        this.tracks.set(name, null);
        tasks.push(this.load(name).catch(error => {
          this.tracks.delete(name);
          if (this.level(name)) throw error;
        }));
      }
    }

    if (!active && this.context) {
      const suspend = () => this.context.suspend().catch(() => {});
      if (document.hidden) suspend();
      else this.suspendTimer = setTimeout(suspend, 650);
    }
    await Promise.all(tasks);
  }

  set(on, night) {
    this.on = on;
    this.night = night;
    this.update().catch(() => this.fail());
  }

  fail() {
    if (!this.on) return;
    this.on = false;
    this.update().catch(() => {});
    this.onError?.();
  }
}
