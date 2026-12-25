/**
 * VIEW: the camera and the picture on the screen, shared by both 3D places.
 */
window.View = class View {
  /**
   * @param {{canvas: HTMLCanvasElement, settings: {quality: string}, exposure: number, near: number, far: number}} options
   * @throws when the browser cannot show 3D graphics
   */
  constructor({ canvas, settings, exposure, near, far }) {
    this.renderer = GFX.createRenderer(canvas, { lowQuality: settings.quality === "low", exposure });
    this.canvas = this.renderer.domElement;
    this.camera = new THREE.PerspectiveCamera(70, 1, near, far);
    this.camera.rotation.order = "YXZ";
    this.fieldOfView = 70;
    /** Moves the middle of the picture to the left, so a side panel does not cover it. In pixels. */
    this.shift = 0;
    this.quality = new GFX.QualityControl(settings.quality, () => this.resize());
    addEventListener("resize", () => this.resize());
    this.canvas.addEventListener("webglcontextlost", () =>
      UI.toast("The graphics card stopped. Reload the page if the picture stays still.", 8000),
    );
  }

  /** Changes the lens. Angles in degrees. */
  setLens({ fieldOfView, shift }) {
    this.fieldOfView = fieldOfView;
    this.shift = shift;
    this.updateLens();
  }

  updateLens() {
    const { camera, shift } = this;
    camera.fov = this.fieldOfView;
    camera.aspect = innerWidth / innerHeight;
    if (shift) {
      camera.setViewOffset(innerWidth, innerHeight, shift, 0, innerWidth, innerHeight);
    } else {
      camera.clearViewOffset();
    }
    camera.updateProjectionMatrix();
  }

  resize() {
    this.renderer.setPixelRatio(this.quality.currentRatio);
    this.renderer.setSize(innerWidth, innerHeight, false);
    this.updateLens();
  }

  /** Puts the camera at the eyes of the visitor. */
  followVisitor({ yaw, pitch }, x, y, z) {
    const { camera } = this;
    camera.rotation.order = "YXZ";
    camera.up.set(0, 1, 0);
    camera.position.set(x, y, z);
    camera.rotation.set(pitch, yaw, 0);
  }

  /** Turning, moving and zooming with the mouse, for the view from above. */
  createOrbitControls({ minDistance, maxDistance, maxPolarAngle }) {
    const orbit = new THREE.OrbitControls(this.camera, this.canvas);
    Object.assign(orbit, { enabled: false, enableDamping: true, minDistance, maxDistance, maxPolarAngle });
    return orbit;
  }

  /** Where a point of the scene is on the screen, or null when it is behind the camera or outside. */
  screenPosition(point) {
    const projected = point.clone().project(this.camera);
    if (projected.z >= 1 || Math.abs(projected.x) > 1.1 || Math.abs(projected.y) > 1.1) {
      return null;
    }
    return [((projected.x + 1) / 2) * innerWidth, ((1 - projected.y) / 2) * innerHeight];
  }

  /**
   * What is under a point of the screen.
   * @param {THREE.Object3D[]} objects
   * @returns {{hit: ?object, floor: ?number[]}} the nearest object, and the place on the floor [x, z]
   */
  pick(screenX, screenY, objects, maxDistance) {
    const raycaster = (this.raycaster = this.raycaster || new THREE.Raycaster());
    const spot = new THREE.Vector2((screenX / innerWidth) * 2 - 1, 1 - (screenY / innerHeight) * 2);
    raycaster.setFromCamera(spot, this.camera);
    raycaster.far = maxDistance;
    const { origin, direction } = raycaster.ray;
    const floorDistance = direction.y < -0.02 ? -origin.y / direction.y : Infinity;
    return {
      hit: raycaster.intersectObjects(objects, false)[0] || null,
      floor:
        floorDistance < maxDistance
          ? [origin.x + direction.x * floorDistance, origin.z + direction.z * floorDistance]
          : null,
      floorDistance,
    };
  }

  draw(scene) {
    this.renderer.render(scene, this.camera);
  }

  /** Saves what is on the screen as a PNG file. */
  savePicture(scene, name) {
    this.draw(scene);
    this.canvas.toBlob((file) => {
      if (!file) {
        UI.toast("The picture could not be saved");
        return;
      }
      const url = URL.createObjectURL(file);
      UI.element("a", { href: url, download: `${name}.png` }).click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      UI.toast("Picture saved");
    });
  }
};
