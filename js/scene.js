/*
 * All positions are fractions of the painting so that the effects and the
 * animal buttons stay registered even when the viewport changes orientation.
 */
const ForestScene = (() => {
  "use strict";

  const layouts = {
    wide: {
      sky: .505, water: .619, chimney: [.169, .555],
      // Trace the lake clockwise. Keep ripples off rocks, flowers and trees.
      shore: [
        [.089,.645], [.132,.635], [.269,.633], [.297,.62], [.851,.62],
        [.864,.66], [.813,.698], [.746,.72], [.698,.74], [.67,.757],
        [.718,.769], [.85,.78], [.897,.793], [.825,.873], [.68,1],
        [.322,1], [.24,.924], [.189,.896], [.292,.867], [.344,.849],
        [.319,.809], [.273,.776], [.16,.74], [.127,.729]
      ],
      reflection: .812, birdHeight: .406, skyEdge: .205
    },
    square: {
      sky: .623, water: .697, chimney: [.173, .662],
      shore: [
        [.073,.72], [.252,.708], [.319,.7], [.884,.7], [.899,.741],
        [.719,.773], [.651,.794], [.704,.797], [.889,.812], [.901,.844],
        [.687,1], [.356,1], [.214,.907], [.216,.887], [.34,.86],
        [.312,.838], [.24,.812], [.129,.789], [.099,.781]
      ],
      reflection: .827, birdHeight: .466, skyEdge: .14
    },
    tall: {
      sky: .61, water: .678, chimney: [.151, .65],
      shore: [
        [.085,.693], [.286,.686], [.348,.678], [.824,.68], [.795,.727],
        [.664,.745], [.595,.764], [.638,.77], [.892,.78], [.898,.821],
        [.577,1], [.445,1], [.222,.916], [.187,.826], [.314,.818],
        [.379,.805], [.314,.789], [.249,.777], [.153,.766], [.123,.756]
      ],
      reflection: .795, birdHeight: .473, skyEdge: .13
    }
  };

  const tau = Math.PI * 2;
  const { sin, cos, min, max, floor } = Math;
  const clamp = value => min(1, max(0, value));
  const ease = x => x * x * (3 - 2 * x);
  const fract = x => x - floor(x);

  function createRandom(seed) {
    return () => {
      seed = Math.imul(1664525, seed) + 1013904223 >>> 0;
      return seed / 4294967296;
    };
  }
  const random = createRandom(1634);
  const noise = Float32Array.from({ length: 65536 }, random);
  function noise2(x, y) {
    const ix = floor(x), iy = floor(y);
    const fx = ease(x - ix), fy = ease(y - iy);
    const i = ix + (iy << 8);
    const a = noise[i & 65535] * (1 - fx) + noise[(i + 1) & 65535] * fx;
    const b = noise[(i + 256) & 65535] * (1 - fx) + noise[(i + 257) & 65535] * fx;
    return a * (1 - fy) + b * fy;
  }

  function texture(w, h) {
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    return canvas.getContext("2d");
  }

  // A soft edge from several scales of noise breaks up each cloud bank.
  function cloudTexture(seed) {
    const width = 480, height = 118;
    const g = texture(width, height);
    const pixels = g.createImageData(width, height);
    const data = pixels.data;
    const puffs = Array.from({length: 10}, () => [random(), .1 + random() * .52, .03 + random() * .11]);
    for (let x = 0; x < width; x++) {
      const u = x / width;
      const taper = sin(Math.PI * u);
      let top = 0;
      for (const [center, h, r] of puffs) {
        top = max(top, h * Math.exp(-(((u - center) / r) ** 2)));
      }
      for (let y = 0; y < height; y++) {
        const v = y / height;
        const i = (x + y * width) * 4;
        const n = .49 * noise2(u * 11, v * 3 + seed) + .25 * noise2(u * 39, v * 13 + seed)
          + .17 * noise2(u * 103, v * 46 + seed) + .09 * noise2(u * 269, v * 83);
        const base = .74 + .045 * sin(u * 9 + seed) + .3 * (n - .5);
        const distance = min(base - v, v - base + (.08 + top) * taper + .28 * (n - .5));
        const light = clamp(.64 + .86 * (base - v) - .81 * n);
        data[i] = 255;
        data[i+1] = 219 + light * 34;
        data[i+2] = 185 + light * 47;
        data[i+3] = 255 * clamp(distance * 14 + .3) * taper * (.65 + light * .35);
      }
    }
    g.putImageData(pixels, 0, 0);
    return g.canvas;
  }

  function glowTexture() {
    const g = texture(48, 48);
    const fill = g.createRadialGradient(24, 24, 0, 24, 24, 24);
    fill.addColorStop(0, "#fffde6");
    fill.addColorStop(.11, "#fffbad");
    fill.addColorStop(.24, "#f7e66060");
    fill.addColorStop(1, "#f6d63d00");
    g.fillStyle = fill;
    g.fillRect(0, 0, 48, 48);
    return g.canvas;
  }

  // Measure the actual lines of text. Leave the strongest light below
  // the title, even when the phone rotates or a font finishes loading.
  function textMask(stage, sky) {
    const g = texture(sky.width, sky.height);
    const area = stage.getBoundingClientRect();
    const scaleX = sky.width / area.width;
    const scaleY = sky.height / (area.height * parseFloat(sky.style.height) / 100);
    const range = document.createRange();
    for (const selector of ["h1", "#invitation", ".mobile-place"]) {
      range.selectNodeContents(document.querySelector(selector));
      const box = range.getBoundingClientRect();
      if (!box.width) continue;
      const title = selector === "h1";
      g.save();
      g.translate((box.left + box.width / 2 - area.left) * scaleX,
        (box.top + box.height / 2 - area.top) * scaleY);
      g.scale(box.width * scaleX * .87, box.height * scaleY * (title ? 1.15 : 2.4) + sky.height * .042);
      const fade = g.createRadialGradient(0, 0, 0, 0, 0, 1);
      fade.addColorStop(0, "#021744d9");
      fade.addColorStop(.64, title ? "#021744aa" : "#021744cc");
      fade.addColorStop(1, "#0000");
      g.fillStyle = fade;
      g.fillRect(-1, -1, 2, 2);
      g.restore();
    }
    return g.canvas;
  }

  // Light intensity along a single ray, starting just below the lower edge.
  function auroraPalette() {
    const g = texture(512, 1);
    const gradient = g.createLinearGradient(0, 0, 512, 0);
    for (const [stop, color] of [
      [0, "#109ebb00"], [.082, "#17e1ae20"], [.135, "#30ffa292"],
      [.16, "#68ffbce8"], [.213, "#19ffbdc4"], [.31, "#14e7cabb"],
      [.45, "#29cce477"], [.61, "#a689ff59"], [.76, "#c373ff36"], [1, "#b065fe00"]
    ]) gradient.addColorStop(stop, color);
    g.fillStyle = gradient;
    g.fillRect(0, 0, 512, 1);
    return g.getImageData(0, 0, 512, 1).data;
  }

  // The curtains converge slightly towards the zenith. Compute their profile
  // once per column, then project the rays into a reusable, low-resolution
  // light map. The scene and its reflection share this texture.
  class Aurora {
    constructor() {
      this.palette = auroraPalette();
      this.rays = new Float32Array(2 * 1280 * 3);
      this.g = texture(720, 340);
      this.frame = this.g.createImageData(720, 340);
    }

    render(seconds, tall) {
      const t = seconds * .23;
      const rays = this.rays;
      for (let band = 0; band < 2; band++) {
        const shift = band * 2.71;
        for (let i = 0; i < 1280; i++) {
          const u = (i - 128) / 1024;
          const p = u + .027 * sin(10 * u - .7 * t) + .008 * sin(27 * u + t);
          const fold = .067 * sin(14 * p + .63 * t + shift) + .028 * sin(32 * p - t + shift);
          const arc = .81 - (p - .47) ** 2 * 1.04 + .041 * cos(8 * p + t);
          const edge = arc - band * .115 + fold + .012 * sin(52 * p - .6 * t);
          const x = p * 1.1 + .044 * t + shift;
          const fine = noise2(330 * x, t * 1.23);
          const wide = noise2(48 * x, t * .46);
          const glow = .89 + .25 * cos(16 * u - t + shift) + .15 * sin(33 * p + t * .6);
          const ray = (i * 2 + band) * 3;
          rays[ray] = edge;
          rays[ray + 1] = (tall ? 1.72 : 1.35) / (.63 + wide * .39 + fine * .19);
          rays[ray + 2] = glow * (.49 + .24 * wide + .27 * fine) * (band ? .68 : 1.18);
        }
      }

      const {width: w, height: h, data} = this.frame;
      const palette = this.palette;
      let pixel = 0;
      for (let row = 0; row < h; row++) {
        const v = row / h;
        const perspective = (1 + (.79 - v) * .28) * 1024 / w;
        const lean = 640 - w * .5 * perspective + 6 * sin(t + v * 3.5);
        for (let column = 0; column < w; column++, pixel += 4) {
          const k = floor(lean + column * perspective) * 6;
          const a = clamp(.16 + (rays[k] - v) * rays[k + 1]);
          const b = clamp(.16 + (rays[k + 3] - v) * rays[k + 4]);
          const ia = floor(a * 511) * 4, ib = floor(b * 511) * 4;
          const l1 = rays[k + 2] * palette[ia + 3];
          const l2 = rays[k + 5] * palette[ib + 3];
          const total = l1 + l2;
          if (total < 1) {
            data[pixel+3] = 0;
            continue;
          }
          const weight = l2 / total;
          data[pixel] = palette[ia] + (palette[ib] - palette[ia]) * weight;
          data[pixel+1] = palette[ia+1] + (palette[ib+1] - palette[ia+1]) * weight;
          data[pixel+2] = palette[ia+2] + (palette[ib+2] - palette[ia+2]) * weight;
          data[pixel+3] = min(212, total);
        }
      }
      this.g.putImageData(this.frame, 0, 0);
      return this.g.canvas;
    }
  }

  // A small flock in a loose V. During a glide the shoulder stays above
  // the body, while on a downstroke the outer feathers flex a beat later.
  function bird(g, x, y, span, phase, beat) {
    const shoulder = -.4 - beat * .68 * sin(phase);
    const tip = -.23 - beat * .92 * sin(phase - .68);
    g.save();
    g.translate(x, y);
    g.scale(span / 2, span / 2);
    g.beginPath();
    g.moveTo(-1, tip);
    g.quadraticCurveTo(-.47, shoulder - .16, 0, -.09);
    g.quadraticCurveTo(.47, shoulder - .1, 1, tip + .08);
    g.quadraticCurveTo(.45, shoulder + .11, .13, .04);
    g.quadraticCurveTo(.01, .19, -.13, .035);
    g.quadraticCurveTo(-.55, shoulder + .03, -1, tip);
    g.fill();
    g.restore();
  }

  function flock(g, w, h, t, layout, night, safeY) {
    if (night >= .98) return;
    const small = layout === layouts.tall;
    const span = min(small ? 22 : 43, max(13, w * (small ? .047 : .021)), h * .04);
    const speed = small ? .033 : .022;
    const range = small ? .68 : .67;
    const margin = layout.skyEdge;
    const path = fract(t * speed / range + .414) * range;
    const positions = [[0,0,1.04],[1.27,-.63,.8],[2.83,-1.18,.66],[1.49,.74,.92],
      [3.1,1.04,.74],[4.2,1.75,.6],[5.3,1.96,.5]];
    g.fillStyle = night > .65 ? "#071f39" : "#1a3631";
    for (let k = -1; k < 2; k++) {
      const x = path + k * range + .154;
      for (let j = 0; j < (small ? 5 : positions.length); j++) {
        const [dx, dy, size] = positions[j];
        const u = x - dx * span * .9 / w + sin(t * .41 + j * 2.4) * .004;
        const fade = clamp((min(u, 1-u) - margin) * 16);
        if (!fade) continue;
        const y = max(safeY * h + 1.53 * span, h * (layout.birdHeight + .02 * sin(u * 10 + t * .14)))
          + (dy + .09 * sin(t * .74 + j)) * span * .77;
        const beat = .16 + .57 * ease(clamp(.7 + sin(t * 1.16 + j * .6)));
        g.globalAlpha = fade * (.65 + size * .26) * (1 - night);
        bird(g, u * w, y, span * size, t * (6.2 + j * .13) + j * 2, beat);
      }
    }
    g.globalAlpha = 1;
  }

  function ripples(g, x, y, radius, height, opacity, dark) {
    g.save();
    g.lineWidth = max(.65, radius * .008);
    for (let i = 0; i < 2; i++) {
      g.strokeStyle = i ? "#164c59" : dark ? "#addeff" : "#fffbd4";
      g.globalAlpha = opacity * (i ? .42 : .76);
      g.beginPath();
      g.ellipse(x, y + i * 1.1, radius, height, 0, -.25, Math.PI * 1.87);
      g.stroke();
    }
    g.restore();
  }

  // Draw only the reflected light in strips. Short wind waves scatter it
  // sideways and break the reflection up more as it gets closer to the viewer.
  function reflection(g, sprite, x, y, width, time, opacity, stretch) {
    if (!sprite.naturalWidth) return;
    const height = width * sprite.naturalHeight / sprite.naturalWidth;
    const step = max(1.3, width / 72);
    g.save();
    g.translate(x, y);
    // Sample from the bottom up as the ripples extend down the lake.
    g.scale(1, stretch);
    for (let row = 0; row < height; row += step) {
      const depth = row / height;
      const wave = cos(row * .37 - time * 2.8) + .43 * cos(row * .74 + time * 3);
      const shift = (1 + depth * 6) * wave * width * .014;
      const sourceY = (1 - depth) * sprite.naturalHeight;
      g.globalAlpha = opacity * (1 - .9 * depth) * (.8 + .17 * wave);
      g.drawImage(sprite, 0, sourceY - step * sprite.naturalHeight / height,
        sprite.naturalWidth, step * sprite.naturalHeight / height,
        -width * .5 + shift, row, width, step + .36);
    }
    g.restore();
  }

  function crest(g, x, y, width, height) {
    g.beginPath();
    g.moveTo(x - width, y);
    g.lineTo(x - width * .19, y - height);
    g.lineTo(x + width, y);
    g.lineTo(x + width * .21, y + height * .78);
    g.fill();
  }

  function windWaves(g, waves, width, height, t, layout, night) {
    // The foreshortening increases towards the opposite shore.
    for (const wave of waves) {
      const phase = fract(wave.cycle + t * wave.speed);
      const depth = wave.depth;
      const peak = sin(phase * Math.PI);
      const y = (layout.water + (1 - layout.water) * (depth + phase * .014)) * height;
      const center = wave.bright && layout === layouts.tall ? .505 + (wave.x - .505) * 1.55 : wave.x;
      const x = width * (center + (phase - .5) * wave.drift * (.5 + depth));
      const size = (.38 + depth) * width * (.0018 + .015 * wave.width) * peak;
      const bright = wave.bright;
      const alpha = peak * peak * wave.opacity;
      if (bright) {
        g.fillStyle = night > .52 ? "#cefaff" : "#fffcdc";
        g.globalAlpha = alpha * .84;
        crest(g, x, y, size * 1.24, max(.6, size * .099));
        if (wave.flicker && peak > .88) {
          const ray = size * .21 * (peak - .88) / .12;
          g.globalAlpha = alpha;
          crest(g, x, y, ray * .29, ray * 1.6);
          crest(g, x, y, ray * 1.65, ray * .34);
        }
      } else {
        g.fillStyle = wave.shade ? (night > .55 ? "#001c34" : "#176c73") : (night > .55 ? "#67b7e5" : "#fffddc");
        g.globalAlpha = alpha * (wave.shade ? .17 : .37);
        crest(g, x, y, size, max(.6, size * .06));
      }
    }
    g.globalAlpha = 1;
  }

  class ForestScene {
    constructor(stage) {
      this.stage = stage;
      this.time = 0;
      this.last = 0;
      this.light = this.target = 0;
      this.paused = false;
      this.drops = [];
      this.sky = stage.querySelector("#sky").getContext("2d");
      this.lake = stage.querySelector("#lake").getContext("2d");
      this.air = stage.querySelector("#air").getContext("2d");
      this.swan = stage.querySelector(".swan");
      this.moose = stage.querySelector(".moose");
      this.clouds = [cloudTexture(71), cloudTexture(129), cloudTexture(205)];
      this.aurora = new Aurora();
      this.glow = glowTexture();

      this.waves = Array.from({length: 610}, (_, index) => {
        const bright = index < 216;
        const depth = random() ** 1.3;
        const spread = .072 + depth * .23;
        return {
          x: bright ? .505 + (random() - random()) * spread * .68 : random(),
          depth, bright, cycle: random(), width: random(), opacity: .23 + random() * .76,
          speed: bright ? .36 + random() * .62 : .16 + random() * .24,
          drift: .018 - .026 * random(), flicker: random() < .23, shade: random() < .48
        };
      });
      this.motes = Array.from({length: 53}, () => ({
        x: random() < .5 ? random() * .36 : 1 - random() * .36,
        y: .45 + random() * .5,
        size: .35 + random() * .6,
        phase: random() * tau, speed: .47 + random() * .5
      }));
      this.stars = Array.from({length: 92}, () => ({
        x: .14 + random() * .72, y: random() * .89, phase: random() * tau, size: .35 + random()
      }));
      this.tick = this.tick.bind(this);
      this.resize = this.resize.bind(this);
      this.resize();
      this.observer = new ResizeObserver(this.resize);
      this.observer.observe(stage);
      this.observer.observe(document.querySelector(".title-block"));
      // In WebKit a deferred script can run before a slow stylesheet has
      // supplied the stage coordinates. Repeat layout when resources settle.
      window.addEventListener("resize", this.resize);
      window.addEventListener("load", this.resize, {once: true});
      document.fonts.ready.then(this.resize);
      stage.addEventListener("click", event => this.splash(event));
      document.addEventListener("visibilitychange", () => {
        this.last = 0;
        this.queueFrame();
      });
      for (const img of stage.querySelectorAll("img")) {
        img.addEventListener("load", () => this.paint());
      }
    }

    resize() {
      const style = getComputedStyle(this.stage);
      const layout = layouts[style.getPropertyValue("--layout").trim()];
      if (!layout || !this.stage.clientWidth || !this.stage.clientHeight) return;
      this.layout = layout;
      const heading = document.querySelector(".title-block").getBoundingClientRect();
      this.safeY = (heading.bottom + 5 - this.stage.getBoundingClientRect().top) / this.stage.clientHeight;
      this.width = this.stage.clientWidth;
      this.height = this.stage.clientHeight;
      this.scale = min(devicePixelRatio || 1, 2, 1920 / this.width, 2000 / this.height);
      const w = Math.round(this.width * this.scale);
      const h = Math.round(this.height * this.scale);

      const sky = this.sky.canvas;
      sky.width = min(920, w);
      sky.height = Math.round(sky.width * this.layout.sky * h / w);
      sky.style.height = this.layout.sky * 100 + "%";
      this.textShade = textMask(this.stage, sky);
      const lake = this.lake.canvas;
      lake.width = w;
      lake.height = Math.ceil(h * (1 - this.layout.water));
      lake.style.height = (1 - this.layout.water) * 100 + "%";
      this.air.canvas.width = w;
      this.air.canvas.height = h;
      this.path = new Path2D();
      this.layout.shore.forEach(([u,v], i) => {
        this.path[i === 0 ? "moveTo" : "lineTo"](u * w, v * h);
      });
      this.path.closePath();

      const geometry = button => {
        const props = getComputedStyle(button);
        const ratio = key => parseFloat(props.getPropertyValue("--" + key)) / 100;
        return { img: button.querySelector("img"), x: ratio("x") * w, y: ratio("y") * h, width: ratio("w") * w };
      };
      this.swanBox = geometry(this.swan);
      this.mooseBox = geometry(this.moose);
      this.paint();
    }

    setPaused(paused) {
      this.paused = paused;
      this.last = 0;
      this.paint();
      this.queueFrame();
    }

    setNight(night) {
      this.target = night ? 1 : 0;
      this.from = this.light;
      this.transitionStart = performance.now();
      if (this.paused || matchMedia("(prefers-reduced-motion: reduce)").matches) {
        this.light = this.target;
        this.paint();
      }
      this.queueFrame();
    }

    splash(event) {
      if (!this.path || event.target !== this.stage || this.paused) return;
      const bounds = this.stage.getBoundingClientRect();
      const x = (event.clientX - bounds.left) / bounds.width;
      const y = (event.clientY - bounds.top) / bounds.height;
      if (this.lake.isPointInPath(this.path, x * this.air.canvas.width, y * this.air.canvas.height)) {
        this.drops.push({x, y, start: this.time});
        if (this.drops.length > 7) this.drops.shift();
      }
    }

    queueFrame() {
      if (!this.pending && !document.hidden && (!this.paused || this.light !== this.target)) {
        this.pending = requestAnimationFrame(this.tick);
      }
    }

    tick(now) {
      this.pending = 0;
      if (this.paused && this.light === this.target) return;
      // Cap the scene at 30 fps. Do not fast-forward after a hidden tab resumes.
      if (now - this.last > 32 || !this.last) {
        if (!this.paused && this.last) this.time += min(.1, (now - this.last) / 1000);
        this.last = now;
        if (this.light !== this.target) {
          const progress = ease(clamp((now - this.transitionStart) / 1300));
          this.light = this.from + (this.target - this.from) * progress;
        }
        this.paint();
      }
      this.queueFrame();
    }

    paint() {
      if (!this.path) return;
      this.drawSky();
      this.drawLake();
      this.drawAir();
    }

    drawSky() {
      const g = this.sky;
      const {width: w, height: h} = g.canvas;
      const t = this.time, night = this.light;
      const edge = this.layout.skyEdge;
      const tall = this.layout === layouts.tall;
      g.clearRect(0, 0, w, h);
      if (night < 1) {
        const clusters = [
          [.26, .655, .24, .93], [.745, .599, .245, .91], [.64, .79, .19, .85],
          [.1, .41, .2, .54], [.415, .25, .16, .3]
        ];
        for (const [j, cloud] of clusters.entries()) {
          const [center, line, size, alpha] = cloud;
          const u = fract(center + t * (.0037 + j * .00068));
          const width = w * size * (tall ? 1.53 : 1);
          const height = width * .171;
          const y = h * line + (tall ? h * .084 : 0);
          const blend = .7 + .3 * Math.abs(u - .5) * 2;
          g.globalAlpha = alpha * (1 - night) * blend;
          g.drawImage(this.clouds[j % 3], w * u - width / 2, y - height / 2, width, height);
        }
        g.globalAlpha = 1;
      }
      if (night > 0) {
        g.fillStyle = "#effffe";
        for (const star of this.stars) {
          const f = sin(t * .93 + star.phase);
          g.globalAlpha = night * (.48 + f * .43);
          const size = star.size * w * (tall ? .002 : .0012);
          crest(g, star.x * w, star.y * h, size, size);
        }
        g.globalAlpha = night;
        g.drawImage(this.aurora.render(t, tall), 0, 0, w, h);
        g.globalAlpha = 1;

        if (!document.documentElement.classList.contains("quiet")) {
          g.globalCompositeOperation = "destination-out";
          g.drawImage(this.textShade, 0, 0);
          // Soften the fixed stars behind the lettering as well.
          g.globalCompositeOperation = "destination-over";
          g.globalAlpha = night * .51;
          g.drawImage(this.textShade, 0, 0);
          g.globalAlpha = 1;
          g.globalCompositeOperation = "source-over";
        }
      }
      const mask = g.createLinearGradient(0, 0, w, 0);
      mask.addColorStop(0, "#0000");
      mask.addColorStop(edge - .014, "#0000");
      mask.addColorStop(edge + .083, "#000");
      mask.addColorStop(1 - edge - .083, "#000");
      mask.addColorStop(1 - edge + .014, "#0000");
      mask.addColorStop(1, "#0000");
      g.globalCompositeOperation = "destination-in";
      g.fillStyle = mask;
      g.fillRect(0, 0, w, h);
      g.globalCompositeOperation = "source-over";
    }

    drawLake() {
      const g = this.lake, night = this.light, t = this.time;
      const w = g.canvas.width, h = this.air.canvas.height;
      const origin = h - g.canvas.height;
      g.clearRect(0, 0, w, g.canvas.height);
      g.save();
      g.translate(0, -origin);
      g.clip(this.path);

      if (night > 0) {
        const mirror = this.aurora.g.canvas;
        const rows = 90;
        for (let i = 0; i < rows; i++) {
          const wave = cos(i * 1.85 - t * 1.9) + .6 * sin(i * .49 + t * 2.6);
          const sy = (rows - 1 - i) / rows * mirror.height;
          const y = origin + i / rows * g.canvas.height;
          g.globalAlpha = night * (.125 + .038 * wave);
          g.drawImage(mirror, 0, sy, mirror.width, mirror.height / rows, wave * 6, y, w, g.canvas.height / rows + .45);
        }
        g.globalAlpha = 1;
      }

      const moose = this.mooseBox;
      reflection(g, moose.img, moose.x, h * this.layout.reflection, moose.width, t, .33 - night * .22, .79);

      const swan = this.swanBox;
      const dx = sin(t * .22) * swan.width * .14;
      const dy = sin(t * 1.76) * swan.width * .009;
      const x = swan.x + dx;
      const y = swan.y + dy - swan.width * .022;
      this.swan.style.setProperty("--drift", (dx / this.scale).toFixed(2) + "px " + (dy / this.scale).toFixed(2) + "px");
      reflection(g, swan.img, x, y, swan.width, t, .57 - night * .16, .83);
      windWaves(g, this.waves, w, h, t, this.layout, night);

      // As the swan bobs, successive rings spread out from its waterline.
      for (let j = 0; j < 3; j++) {
        const age = fract(t / 4.1 + j / 3);
        const radius = swan.width * (.48 + .68 * age);
        const opacity = .6 * (1 - age);
        ripples(g, x - .02 * swan.width, y, radius, radius * (.09 + age * .13), opacity, night > .5);
      }
      this.drops = this.drops.filter(drop => t - drop.start < 3.2);
      for (const drop of this.drops) {
        for (let j = 0; j < 3; j++) {
          const age = (t - drop.start - j * .24) / 2.7;
          if (age <= 0 || age > 1) continue;
          const radius = (.12 + (drop.y - .77) * .28) * Math.sqrt(age) * min(w, h);
          ripples(g, drop.x * w, drop.y * h, radius, .241 * radius, 1 - age, night > .5);
        }
      }
      g.restore();
    }

    drawAir() {
      const g = this.air, night = this.light, t = this.time;
      const {width: w, height: h} = g.canvas;
      g.clearRect(0, 0, w, h);
      flock(g, w, h, t, this.layout, night, this.safeY);

      // A faint wisp above the lakeside sauna.
      const [cx, cy] = this.layout.chimney;
      g.fillStyle = "#e9f2ed";
      for (let j = 0; j < 30; j++) {
        const age = fract(t * .155 + j / 30);
        const size = (.001 + age * .005) * w;
        const x = (cx + age * .015 + (sin(13 * age - t * 1.1) - .45) * .004 * age) * w;
        const y = (cy - .052 * age) * h;
        g.globalAlpha = .093 * (1 - age);
        g.beginPath();
        g.ellipse(x, y, size, size * 1.75, -.4, 0, tau);
        g.fill();
      }

      g.globalCompositeOperation = "lighter";
      for (const mote of this.motes) {
        const phase = t * mote.speed + mote.phase;
        g.globalAlpha = (.46 + .44 * sin(phase * 2.1)) * (.63 + .37 * night);
        const size = min(w, h) * (.012 + night * .007) * mote.size;
        const x = w * (mote.x + sin(phase * .73) * .018 + cos(phase * .28) * .009);
        const y = h * (mote.y + sin(phase * .57) * .029 + cos(phase) * .007);
        g.drawImage(this.glow, x, y, size, size);
      }
      g.globalCompositeOperation = "source-over";
      g.globalAlpha = 1;
    }
  }

  return ForestScene;
})();
