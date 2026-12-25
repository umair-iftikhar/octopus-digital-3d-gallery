/**
 * SCENE KIT: the building blocks with which both 3D places are made.
 *
 * Coordinates are metres: x to the east, y up, z to the south. Angles are radians.
 * Sizes come first, then the material, then the position, then (optional) the group the part belongs to:
 *
 *   const { box, cylinder, block } = kit;
 *   box(2, 0.1, 1, paints.wood, 5, 0.75, -3);   // a table top
 *   block(4, 6, -3.5, -2.5);                    // nobody can walk through the table
 */
window.SceneKit = class SceneKit {
  /**
   * @param {THREE.Scene} scene
   * @param {{cylinderSides: number, sphereSides: number[], sharpPictures: boolean}} detail
   */
  constructor(scene, { cylinderSides, sphereSides, sharpPictures }) {
    /** Areas on the floor that cannot be walked through: [west, east, north, south]. */
    this.blockedAreas = [];
    /** Invisible boxes that can be clicked. */
    this.clickAreas = [];
    /** Functions (time, delta) that move things; called for every picture. */
    this.animations = [];

    /** Adds any geometry. */
    this.add = (geometry, material, x, y, z, parent = scene) => {
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(x, y, z);
      parent.add(mesh);
      return mesh;
    };

    this.box = (width, height, depth, material, x, y, z, parent) =>
      this.add(new THREE.BoxGeometry(width, height, depth), material, x, y, z, parent);

    this.roundedBox = (width, height, depth, radius, material, x, y, z, parent) =>
      this.add(GFX.roundedBox(width, height, depth, radius), material, x, y, z, parent);

    /** Standing cylinder. */
    this.cylinder = (topRadius, bottomRadius, height, material, x, y, z, parent, sides = cylinderSides) =>
      this.add(new THREE.CylinderGeometry(topRadius, bottomRadius, height, sides), material, x, y, z, parent);

    /** Lying cylinder, along x. */
    this.cylinderAlongX = (radius, length, material, x, y, z, parent, sides = 22) => {
      const cylinder = this.cylinder(radius, radius, length, material, x, y, z, parent, sides);
      cylinder.rotation.z = Math.PI / 2;
      return cylinder;
    };

    /** Lying cylinder, along z. */
    this.cylinderAlongZ = (radius, length, material, x, y, z, parent, sides = 22) => {
      const cylinder = this.cylinder(radius, radius, length, material, x, y, z, parent, sides);
      cylinder.rotation.x = Math.PI / 2;
      return cylinder;
    };

    this.sphere = (radius, material, x, y, z, parent) =>
      this.add(new THREE.SphereGeometry(radius, ...sphereSides), material, x, y, z, parent);

    /** Straight rod between two points. */
    this.rod = (from, to, radius, material, parent, sides = 6) => {
      const start = new THREE.Vector3(...from);
      const way = new THREE.Vector3(...to).sub(start);
      const geometry = new THREE.CylinderGeometry(radius, radius, way.length(), sides);
      const rod = this.add(geometry, material, 0, 0, 0, parent);
      rod.position.copy(start).addScaledVector(way, 0.5);
      rod.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), way.normalize());
      return rod;
    };

    /** Pipe with corners at the given points. */
    this.pipe = (points, radius, material, parent) => {
      for (let i = 1; i < points.length; i++) {
        this.rod(points[i - 1], points[i], radius, material, parent, 14);
        if (i < points.length - 1) {
          this.sphere(radius * 1.02, material, ...points[i], parent);
        }
      }
    };

    /** Bent pipe or cable through the given points. Returns the curve, for example to let pulses run along it. */
    this.tube = (points, radius, material, segments = 60, parent) => {
      const corners = points.map((point) => new THREE.Vector3(...point));
      const curve = new THREE.CatmullRomCurve3(corners, false, "centripetal");
      this.add(new THREE.TubeGeometry(curve, segments, radius, 10), material, 0, 0, 0, parent);
      return curve;
    };

    /** Marks a part of the floor that cannot be walked through. */
    this.block = (west, east, north, south) => {
      const area = [west, east, north, south];
      this.blockedAreas.push(area);
      return area;
    };

    /**
     * Makes something clickable.
     * @param {string} place room or zone it belongs to
     * @param {string|function(): string} label what a click does; shown to the visitor
     * @param {Function} onClick
     */
    this.clickArea = (place, label, onClick, x, y, z, width, height, depth) => {
      const area = this.box(width, height, depth, new THREE.MeshBasicMaterial(), x, y, z);
      area.visible = false;
      area.updateMatrixWorld();
      area.userData = { place, label, onClick };
      this.clickAreas.push(area);
      return area;
    };

    /**
     * Texture that is drawn with 2D canvas commands.
     * @param {function(CanvasRenderingContext2D, number, number): void} draw gets (ctx, width, height)
     */
    this.drawnTexture = (width, height, draw) => {
      const canvas = document.createElement("canvas");
      const scale = !sharpPictures && width * height > 420000 ? 0.75 : 1; /* saves memory */
      canvas.width = width * scale;
      canvas.height = height * scale;
      const ctx = canvas.getContext("2d");
      ctx.scale(scale, scale);
      draw(ctx, width, height);
      const texture = new THREE.CanvasTexture(canvas);
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = 4;
      if (sharpPictures) {
        GFX.keepSharp(texture);
      }
      texture.userData = { ctx, width, height, draw };
      return texture;
    };

    /** Draws a texture of drawnTexture() again, with current values. */
    this.redraw = (texture) => {
      const { ctx, width, height, draw, whitePaper } = texture.userData;
      ctx.clearRect(0, 0, width, height);
      if (whitePaper) {
        ctx.fillStyle = "#fff";
        ctx.fillRect(0, 0, width, height);
      }
      draw(ctx, width, height);
      texture.needsUpdate = true;
    };

    /** Flat picture or screen. angle: where it looks to, 0 is south. */
    this.picture = (width, height, texture, x, y, z, angle = 0, parent) => {
      const material = new THREE.MeshBasicMaterial({ map: texture, toneMapped: false, transparent: true });
      const mesh = this.add(new THREE.PlaneGeometry(width, height), material, x, y, z, parent);
      mesh.rotation.y = angle;
      return mesh;
    };
  }
};
