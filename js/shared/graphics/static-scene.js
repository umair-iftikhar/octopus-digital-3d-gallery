/**
 * STATIC SCENE: joins everything that stands still into a few large pieces and puts the stored light on them.
 *
 * Few pieces means few draw calls, which matters most on slow computers.
 *
 * Marks that the scenes put in mesh.userData:
 *   separate   never join this one (it moves, blinks or is swapped)
 *   moves      a group that travels through the scene: join its parts, but light them by place
 *   onGround   lies flat on the gas field and takes the light of the ground picture
 *   batch      join only with others that have the same batch name
 */
(() => {
  const { uniforms, makeMaterial, mergedMaterial, LAYERS } = GFX.internals;

  /** Longest edge without an extra point. Light is stored per point, so long parts need a few more of them. */
  GFX.maxEdge = 0.75;

  /** Joined pieces with light per point, in the order in which their light is stored. */
  GFX.litMeshes = [];
  /** Large flat faces with light in a picture. */
  GFX.flatFaces = [];
  /** Materials of printed boards; they take the light of the wall they hang on. */
  GFX.printedBoards = [];

  GFX.LIGHT_MAP_WIDTH = 1024;

  /**
   * Builds something with "random" numbers that are the same every time.
   * The stored light only fits if the scene is built exactly as it was when the light was calculated.
   */
  GFX.buildRepeatable = (build) => {
    const realRandom = Math.random;
    let seed = 20261224;
    Math.random = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
    try {
      return build();
    } finally {
      Math.random = realRandom;
    }
  };

  /* ---------- add points to long parts ---------- */

  const segmentsFor = (length) => Math.max(1, Math.min(60, Math.ceil(length / GFX.maxEdge - 0.15)));

  /** Joins plain geometries (position, normal, index) into one. */
  const concatenate = (geometries) => {
    const positions = [];
    const normals = [];
    const index = [];
    let offset = 0;
    for (const geometry of geometries) {
      positions.push(...geometry.attributes.position.array);
      normals.push(...geometry.attributes.normal.array);
      for (const i of geometry.index.array) {
        index.push(i + offset);
      }
      offset += geometry.attributes.position.count;
    }
    const joined = new THREE.BufferGeometry();
    joined.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    joined.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
    joined.setIndex(index);
    return joined;
  };

  const refineCylinder = (geometry, scale) => {
    const { radiusTop, radiusBottom, height, radialSegments, openEnded, thetaStart, thetaLength } = geometry.parameters;
    const heightSegments = segmentsFor(height * scale.y);
    const radius = Math.max(radiusTop, radiusBottom) * Math.max(scale.x, scale.z);
    if (radius > 0.5 && !openEnded) {
      /* wide lids get rings, so that light can change towards the middle */
      const rings = Math.max(2, Math.min(5, Math.ceil(radius / 0.45)));
      const lid = (lidRadius, side) =>
        new THREE.RingGeometry(0, lidRadius, radialSegments, rings)
          .rotateX((-side * Math.PI) / 2)
          .translate(0, (side * height) / 2, 0);
      const parts = [new THREE.CylinderGeometry(radiusTop, radiusBottom, height, radialSegments, heightSegments, true)];
      if (radiusTop > 0) {
        parts.push(lid(radiusTop, 1));
      }
      if (radiusBottom > 0) {
        parts.push(lid(radiusBottom, -1));
      }
      return concatenate(parts);
    }
    return heightSegments > 1
      ? new THREE.CylinderGeometry(
          radiusTop,
          radiusBottom,
          height,
          radialSegments,
          heightSegments,
          openEnded,
          thetaStart,
          thetaLength,
        )
      : geometry;
  };

  /** Returns the same shape with enough points for the stored light. */
  const refine = (geometry, scale) => {
    const { width, height, depth } = geometry.parameters || {};
    if (geometry.type === "BoxGeometry") {
      const segments = [segmentsFor(width * scale.x), segmentsFor(height * scale.y), segmentsFor(depth * scale.z)];
      return segments.some((n) => n > 1) ? new THREE.BoxGeometry(width, height, depth, ...segments) : geometry;
    }
    if (geometry.type === "PlaneGeometry") {
      const segments = [segmentsFor(width * scale.x), segmentsFor(height * scale.y)];
      return segments.some((n) => n > 1) ? new THREE.PlaneGeometry(width, height, ...segments) : geometry;
    }
    return geometry.type === "CylinderGeometry" ? refineCylinder(geometry, scale) : geometry;
  };

  /* ---------- join parts ---------- */

  /** Paint as four bytes: square root of the colour (keeps dark tones fine) and the layer number. */
  const paintBytes = (material) => {
    const { r, g, b } = material.color;
    return [...[r, g, b].map((c) => Math.round(Math.sqrt(Math.min(1, c)) * 255)), material.userData.layer || 0];
  };

  const countOf = (geometry) => (geometry.index || geometry.attributes.position).count;

  /** Joins meshes of one group into one geometry, in the space of that group. */
  const joinMeshes = (meshes, withLight) => {
    const geometries = meshes.map((mesh) => {
      mesh.updateMatrix();
      return refine(mesh.geometry, mesh.getWorldScale(new THREE.Vector3()));
    });
    const pointCount = geometries.reduce((sum, geometry) => sum + geometry.attributes.position.count, 0);
    const indexCount = geometries.reduce((sum, geometry) => sum + countOf(geometry), 0);
    const positions = new Float32Array(pointCount * 3);
    const normals = new Int8Array(pointCount * 4);
    const paints = new Uint8Array(pointCount * 4);
    const index = pointCount > 65535 ? new Uint32Array(indexCount) : new Uint16Array(indexCount);
    const vector = new THREE.Vector3();
    const normalMatrix = new THREE.Matrix3();
    let firstPoint = 0;
    let firstIndex = 0;

    meshes.forEach((mesh, m) => {
      const { position, normal } = geometries[m].attributes;
      const source = geometries[m].index;
      const paint = paintBytes(mesh.material);
      normalMatrix.getNormalMatrix(mesh.matrix);
      for (let i = 0; i < position.count; i++) {
        const target = firstPoint + i;
        vector
          .fromBufferAttribute(position, i)
          .applyMatrix4(mesh.matrix)
          .toArray(positions, target * 3);
        if (normal) {
          vector.fromBufferAttribute(normal, i).applyMatrix3(normalMatrix).normalize().multiplyScalar(127);
          vector.toArray(normals, target * 4);
        }
        paints.set(paint, target * 4);
      }
      /* a mirrored part has its triangles inside out: turn them round */
      const mirrored = mesh.matrix.determinant() < 0;
      const count = countOf(geometries[m]);
      for (let i = 0; i < count; i++) {
        const corner = mirrored ? i - 2 * (i % 3) + 2 : i;
        index[firstIndex + i] = firstPoint + (source ? source.getX(corner) : corner);
      }
      firstPoint += position.count;
      firstIndex += count;
    });

    const joined = new THREE.BufferGeometry();
    joined.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    joined.setAttribute("normal", new THREE.BufferAttribute(normals, 4, true));
    joined.setAttribute("aPaint", new THREE.BufferAttribute(paints, 4, true));
    joined.setIndex(new THREE.BufferAttribute(index, 1));
    if (withLight) {
      joined.setAttribute("aLight", new THREE.BufferAttribute(new Uint8Array(pointCount * 4).fill(130), 4, true));
    }
    return joined;
  };

  const canBeJoined = ({ isMesh, material }) => isMesh && material.userData.mergeable && !material.transparent;

  /**
   * Joins the parts of a group that pass the test, and does the same inside its sub-groups.
   * @param {THREE.Object3D} group
   * @param {(mesh: THREE.Mesh) => boolean} test which parts may be joined
   * @param {{batchOf?: Function, moving?: boolean, deep?: boolean}} options
   * @returns {THREE.Mesh[]} the joined pieces
   */
  GFX.joinStaticParts = (group, test, { batchOf = () => "", moving = false, deep = true } = {}) => {
    const inMotion = moving || !!group.userData.moves;
    if (deep) {
      for (const child of [...group.children]) {
        if (child.children.length) {
          GFX.joinStaticParts(child, test, { moving: inMotion });
        }
      }
    }
    const batches = new Map();
    for (const child of group.children) {
      if (test(child) && canBeJoined(child)) {
        const lightSource = inMotion ? "PLACE" : child.userData.onGround ? "GROUND" : "POINTS";
        const batch = batchOf(child);
        const key = lightSource + batch;
        if (!batches.has(key)) {
          batches.set(key, { lightSource, batch, meshes: [] });
        }
        batches.get(key).meshes.push(child);
      }
    }
    return [...batches.values()].map(({ lightSource, batch, meshes }) => {
      const joined = new THREE.Mesh(joinMeshes(meshes, lightSource === "POINTS"), mergedMaterial(lightSource));
      joined.matrixAutoUpdate = false;
      joined.userData.batch = batch;
      meshes.forEach((mesh) => group.remove(mesh));
      group.add(joined);
      if (lightSource === "POINTS") {
        GFX.litMeshes.push(joined);
      }
      return joined;
    });
  };

  /* ---------- floors, walls and ceilings ---------- */

  /**
   * Adds a large flat face. Shadows on it are fine, because its light is a picture.
   * @param {object} face
   * @param {string} face.piece faces with the same name become one mesh
   * @param {number[]} face.corner first corner
   * @param {number[]} face.across edge from the corner to the next one
   * @param {number[]} face.up edge to the other side; the face looks towards across x up
   * @param {THREE.Material} face.material a paint
   * @param {number} face.detail light points per metre
   */
  GFX.addFlatFace = (face) => GFX.flatFaces.push(face);

  /** Gives every face its place in the light picture: tallest first, row by row. */
  const placeInLightMap = (faces) => {
    const width = GFX.LIGHT_MAP_WIDTH;
    const pixels = (edge, detail) => Math.max(2, Math.min(width - 2, Math.ceil(Math.hypot(...edge) * detail) + 1));
    faces.forEach((face, order) => {
      face.order = order;
      face.columns = pixels(face.across, face.detail);
      face.rows = pixels(face.up, face.detail);
    });
    let left = 0;
    let top = 0;
    let rowHeight = 0;
    [...faces]
      .sort((a, b) => b.rows - a.rows || b.columns - a.columns || a.order - b.order)
      .forEach((face) => {
        if (left + face.columns + 2 > width) {
          left = 0;
          top += rowHeight;
          rowHeight = 0;
        }
        face.left = left + 1;
        face.top = top + 1;
        left += face.columns + 2;
        rowHeight = Math.max(rowHeight, face.rows + 2);
      });
    GFX.lightMapHeight = top + rowHeight;
  };

  const faceMesh = (faces) => {
    const positions = [];
    const normals = [];
    const paints = [];
    const lightUvs = [];
    const index = [];
    faces.forEach((face, f) => {
      const { corner, across, up, material, left, top, columns, rows } = face;
      const normal = new THREE.Vector3(...across)
        .cross(new THREE.Vector3(...up))
        .normalize()
        .multiplyScalar(127);
      for (const [a, b] of [
        [0, 0],
        [1, 0],
        [0, 1],
        [1, 1],
      ]) {
        positions.push(...[0, 1, 2].map((axis) => corner[axis] + across[axis] * a + up[axis] * b));
        normals.push(...normal.toArray(), 0);
        paints.push(...paintBytes(material));
        lightUvs.push(
          (left + 0.5 + a * (columns - 1)) / GFX.LIGHT_MAP_WIDTH,
          (top + 0.5 + b * (rows - 1)) / GFX.lightMapHeight,
        );
      }
      index.push(...[0, 1, 3, 0, 3, 2].map((i) => i + f * 4));
    });
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute("normal", new THREE.BufferAttribute(new Int8Array(normals), 4, true));
    geometry.setAttribute("aPaint", new THREE.BufferAttribute(new Uint8Array(paints), 4, true));
    geometry.setAttribute("aLightUv", new THREE.Float32BufferAttribute(lightUvs, 2));
    geometry.setIndex(index);
    const mesh = new THREE.Mesh(geometry, mergedMaterial("ROOM"));
    mesh.matrixAutoUpdate = false;
    return mesh;
  };

  /** Builds all flat faces. Returns {piece name: mesh}. */
  GFX.buildFlatFaces = () => {
    placeInLightMap(GFX.flatFaces);
    const pieces = {};
    for (const face of GFX.flatFaces) {
      (pieces[face.piece] = pieces[face.piece] || []).push(face);
    }
    return Object.fromEntries(Object.entries(pieces).map(([name, faces]) => [name, faceMesh(faces)]));
  };

  /** Own copy of the floor-and-wall material, for walls that become see-through in the view from above. */
  GFX.wallMaterial = () => makeMaterial("ROOM", null);

  /* ---------- load what was calculated beforehand ---------- */

  const loadImage = (source) =>
    new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error("A picture in the assets folder is damaged or missing."));
      image.src = source;
    });

  /** The bytes of a picture. Pictures are used as compact containers for numbers. */
  const readPixels = (image) => {
    const canvas = document.createElement("canvas");
    canvas.width = image.width;
    canvas.height = image.height;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    context.drawImage(image, 0, 0);
    return context.getImageData(0, 0, canvas.width, canvas.height).data;
  };

  const lightTexture = (image) => {
    const texture = new THREE.Texture(image);
    texture.flipY = false;
    texture.generateMipmaps = false;
    texture.minFilter = texture.magFilter = THREE.LinearFilter;
    texture.needsUpdate = true;
    return texture;
  };

  /**
   * Puts the stored light in place.
   * If a part of the scene was changed after the light was calculated, that part keeps an even light.
   * @param {object} stored one of the files assets/light-*.js
   */
  GFX.applyStoredLight = async (stored) => {
    if (!stored) {
      return;
    }
    const [points, room, ground, place] = await Promise.all(
      [stored.points, stored.room, stored.ground, stored.place].map((source) => (source ? loadImage(source) : null)),
    );
    const bytes = readPixels(points);
    let start = 0;
    stored.pointCounts.forEach((count, i) => {
      const light = GFX.litMeshes[i] && GFX.litMeshes[i].geometry.attributes.aLight;
      if (light && light.count === count) {
        light.array.set(bytes.subarray(start * 4, (start + count) * 4));
        light.needsUpdate = true;
      }
      start += count;
    });
    if (room) {
      uniforms.uRoomLight.value = lightTexture(room);
    }
    if (ground) {
      uniforms.uGroundLight.value = lightTexture(ground);
      uniforms.uGroundArea.value.set(...stored.groundArea);
    }
    if (place) {
      uniforms.uPlaceLight.value = lightTexture(place);
      uniforms.uPlaceArea.value.set(...stored.placeArea);
    }
    storedBoardLight = stored.boards;
    GFX.lightPrintedBoards();
  };

  let storedBoardLight = [];
  /** Colours the printed boards; called again when night falls. A board with userData.minLight never gets darker. */
  GFX.lightPrintedBoards = () => {
    const tint = uniforms.uNightTint.value;
    const fits = storedBoardLight.length === GFX.printedBoards.length * 3;
    GFX.printedBoards.forEach((material, i) => {
      const light = fits ? storedBoardLight.slice(i * 3, i * 3 + 3) : [220, 220, 220];
      const [r, g, b] = light.map((c) => Math.pow(Math.max(material.userData.minLight || 0.3, c / 255), 2.2));
      material.color.setRGB(r * tint.r, g * tint.g, b * tint.b, THREE.LinearSRGBColorSpace);
    });
  };

  /** Loads the material pictures: one strip with a square for every layer. */
  GFX.loadMaterialPictures = async (strip) => {
    if (!strip) {
      return;
    }
    const image = await loadImage(strip);
    const size = image.width;
    const pixels = new Uint8Array(readPixels(image).buffer);
    const texture = new THREE.DataArrayTexture(pixels, size, size, Object.keys(LAYERS).length);
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.generateMipmaps = true;
    texture.anisotropy = GFX.noGraphicsCard ? 1 : 4;
    texture.needsUpdate = true;
    uniforms.uPictures.value = texture;
  };

  Object.assign(GFX.internals, { loadImage, readPixels });
})();
