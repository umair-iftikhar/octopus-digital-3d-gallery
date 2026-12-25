/**
 * RENDERER: starts the 3D view, draws the sky and keeps the picture smooth on slow computers.
 */
(() => {
  /* ---------- is there a working graphics card? ---------- */

  const usesSoftwareDrawing = () => {
    try {
      const context = document.createElement("canvas").getContext("webgl");
      const info = context.getExtension("WEBGL_debug_renderer_info");
      const name = info ? context.getParameter(info.UNMASKED_RENDERER_WEBGL) : "";
      const release = context.getExtension("WEBGL_lose_context");
      if (release) {
        release.loseContext();
      }
      return /swiftshader|llvmpipe|basic render|software/i.test(name);
    } catch {
      return false; /* no 3D at all: creating the renderer will say so */
    }
  };

  /** True when the processor has to do the work of the graphics card. */
  GFX.noGraphicsCard = usesSoftwareDrawing();

  /**
   * Starts three.js on a canvas.
   * @param {HTMLCanvasElement} canvas
   * @param {{lowQuality: boolean, exposure: number}} options
   * @throws when the browser cannot show 3D graphics
   */
  GFX.createRenderer = (canvas, { lowQuality, exposure }) => {
    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: !GFX.noGraphicsCard && !lowQuality,
      powerPreference: "high-performance",
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = exposure;
    return renderer;
  };

  /* ---------- picture quality ---------- */

  const PIXEL_RATIO = { low: 0.8, medium: 1, high: 2, auto: 1.25 };

  /**
   * Watches how long a picture takes. When the computer is too slow it lowers the resolution step by step and, as
   * the last step, leaves the material pictures out. Only in quality "auto"; the other settings are fixed.
   */
  GFX.QualityControl = class {
    /**
     * @param {string} quality "auto", "low", "medium" or "high"
     * @param {() => void} onChange called when the size of the picture must be set again
     */
    constructor(quality, onChange) {
      this.onChange = onChange;
      this.averageTime = 0;
      this.use(quality);
    }

    use(quality) {
      this.quality = quality in PIXEL_RATIO ? quality : "auto";
      this.pixelRatio = PIXEL_RATIO[this.quality];
      GFX.showPictures(this.quality !== "low");
    }

    /** Pixels per screen point to draw with. */
    get currentRatio() {
      return Math.min(window.devicePixelRatio || 1, this.pixelRatio);
    }

    /**
     * Call once per picture.
     * @param {number} milliseconds time since the last picture
     * @param {number} seconds time since the start; the first moments are always slow and do not count
     */
    measure(milliseconds, seconds) {
      if (document.hidden || milliseconds >= 400) {
        return;
      }
      this.averageTime = this.averageTime * 0.97 + milliseconds * 0.03;
      if (this.quality !== "auto" || seconds < 2 || this.averageTime <= 27) {
        return;
      }
      if (this.pixelRatio <= 0.75 && GFX.picturesShown()) {
        GFX.showPictures(false);
        this.averageTime = 18;
      } else if (this.pixelRatio > 0.6) {
        this.pixelRatio = Math.max(0.6, this.currentRatio - 0.15);
        this.averageTime = 18;
        this.onChange();
      }
    }
  };

  /** Pictures on boards stay sharp when seen from the side. */
  GFX.keepSharp = (texture) => {
    texture.generateMipmaps = true;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.anisotropy = 4;
    return texture;
  };

  /* ---------- sky ---------- */

  /** Smooth random hills that repeat at the edges. cells: how many hills fit in one picture. */
  const smoothNoise = (cells, seed) => {
    const heights = new Float32Array(cells * cells);
    let random = seed;
    for (let i = 0; i < heights.length; i++) {
      random = (random * 16807) % 2147483647;
      heights[i] = random / 2147483647;
    }
    const height = (column, row) => heights[(row % cells) * cells + (column % cells)];
    const ease = (t) => t * t * (3 - 2 * t);
    const mix = (a, b, t) => a * (1 - t) + b * t;
    return (u, v) => {
      const column = Math.floor(u * cells);
      const row = Math.floor(v * cells);
      const right = ease(u * cells - column);
      const down = ease(v * cells - row);
      return mix(
        mix(height(column, row), height(column + 1, row), right),
        mix(height(column, row + 1), height(column + 1, row + 1), right),
        down,
      );
    };
  };

  /** Red: large soft shapes for clouds. Green: fine structure for their edges. */
  const cloudNoiseTexture = () => {
    const SIZE = 256;
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = SIZE;
    const ctx = canvas.getContext("2d");
    const image = ctx.createImageData(SIZE, SIZE);
    const octaves = [
      [4, 11],
      [8, 23],
      [16, 37],
      [32, 51],
      [64, 77],
      [128, 91],
    ].map((args) => smoothNoise(...args));
    for (let y = 0; y < SIZE; y++) {
      for (let x = 0; x < SIZE; x++) {
        const n = octaves.map((octave) => octave(x / SIZE, y / SIZE));
        const large = n[0] * 0.4 + n[1] * 0.28 + n[2] * 0.18 + n[3] * 0.14;
        const fine = n[3] * 0.3 + n[4] * 0.35 + n[5] * 0.35;
        image.data.set([large * 255, fine * 255, n[5] * 255, 255], (y * SIZE + x) * 4);
      }
    }
    ctx.putImageData(image, 0, 0);
    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    return texture;
  };

  const SKY_SHADER = `
varying vec2 vUv;
uniform sampler2D uNoise;
uniform vec3 uSun;

float cloudShape(vec2 p) {
  return texture2D(uNoise, p).r * .55 + texture2D(uNoise, p * 2.3 + .3).r * .27 + texture2D(uNoise, p * 5.1 + .7).g * .18;
}

void main() {
  float up = vUv.y * 3.14159 - 1.5708, around = (vUv.x - .5) * 6.28318;
  vec3 view = vec3(cos(up) * cos(around), sin(up), cos(up) * sin(around));
  float height = max(view.y, 0.);

  vec3 sky = mix(vec3(.875, .89, .863), vec3(.47, .70, .86), smoothstep(0., .32, height));
  sky = mix(sky, vec3(.17, .43, .70), smoothstep(.25, 1., height));

  vec2 spot = view.xz / (height + .12) * .045;
  float cloud = cloudShape(spot), towardsSun = cloudShape(spot + uSun.xz * .012);
  float cover = smoothstep(.43, .62, cloud) * smoothstep(.03, .22, height);
  vec3 cloudColor = mix(vec3(.80, .85, .90), vec3(1.), clamp(.55 + (cloud - towardsSun) * 7., 0., 1.));
  sky = mix(sky, cloudColor, cover * .82);

  float sun = max(dot(view, uSun), 0.);
  sky += vec3(1., .86, .62) * (pow(sun, 6.) * .12 + pow(sun, 60.) * .25 + smoothstep(.9993, .9998, sun) * 1.2);
  gl_FragColor = vec4(min(sky, 1.), 1.);
}`;

  /**
   * Draws a sky with clouds once into a picture and puts it on the sky dome.
   * @param {THREE.WebGLRenderer} renderer
   * @param {THREE.Mesh} dome large sphere around the scene
   * @param {number[]} sun direction of the sun
   */
  GFX.paintSky = (renderer, dome, sun) => {
    const target = new THREE.WebGLRenderTarget(2048, 1024, { generateMipmaps: false, minFilter: THREE.LinearFilter });
    const scene = new THREE.Scene();
    const material = new THREE.ShaderMaterial({
      uniforms: { uNoise: { value: cloudNoiseTexture() }, uSun: { value: new THREE.Vector3(...sun).normalize() } },
      vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }",
      fragmentShader: SKY_SHADER,
    });
    scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material));
    const previousTarget = renderer.getRenderTarget();
    renderer.setRenderTarget(target);
    renderer.render(scene, new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1));
    renderer.setRenderTarget(previousTarget);
    dome.material.color.set("#fff");
    dome.material.map = target.texture;
    dome.material.needsUpdate = true;
  };
})();
