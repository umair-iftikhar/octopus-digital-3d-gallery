/**
 * PEOPLE: walking, sitting and working figures.
 *
 * There is one body for men and one for women (assets/people.js). Colours, hair and clothes are chosen per person.
 * A skeleton of 13 bones moves the body; the graphics card bends it, so many people cost little.
 *
 *   const operator = PEOPLE.create({ shirt: "#2f5f8a", pants: "#24384c", helmet: "#ffffff", tablet: true });
 *   scene.add(operator.group);
 *   operator.animate(time, delta);   // every picture
 */
window.PEOPLE = (() => {
  const { MAX_LIGHT, LAYERS, FRAGMENT_COMMON, uniforms, patchShader, loadImage, readPixels } = GFX.internals;

  const SKIN_COLORS = ["#d6a27b", "#c48e66", "#dcae88", "#ad7d58"];
  const HAIR_COLORS = ["#15110f", "#1d1613", "#2a221d", "#100d0c"];

  /** Every bone and the bone it hangs on. The order is the order in the body file. */
  const BONES = [
    ["hips", null],
    ["chest", "hips"],
    ["head", "chest"],
    ["armLeft", "chest"],
    ["armRight", "chest"],
    ["forearmLeft", "armLeft"],
    ["forearmRight", "armRight"],
    ["thighLeft", "hips"],
    ["thighRight", "hips"],
    ["shinLeft", "thighLeft"],
    ["shinRight", "thighRight"],
    ["footLeft", "shinLeft"],
    ["footRight", "shinRight"],
  ];
  const BONE_NAMES = BONES.map(([name]) => name);

  /** What a point of the body belongs to. The numbers are stored in the body file. */
  const REGION = { skin: 0, neck: 1, shirt: 2, pants: 3, shoes: 4, sleeves: 5, hair: 6, vest: 7, eyes: 8 };

  /* ---------- read the body file ---------- */

  const bodies = {};
  const waitingForBody = { male: [], female: [] };
  const faceTexture = { value: null };

  /**
   * A body is stored as a picture whose red, green and blue values are the numbers of the mesh, one long list:
   * positions (high bytes, low bytes), normals, region, shade, bones, bone weight, then the triangles.
   */
  const unpackBody = async (stored) => {
    const pixels = readPixels(await loadImage(stored.picture));
    const byte = (i) => pixels[Math.floor(i / 3) * 4 + (i % 3)];
    const count = stored.pointCount;
    const column = (number, point) => byte(number * count + point);
    const SIZE = [0.9, 1.95, 0.9];
    const START = [-0.45, -0.05, -0.45];

    const positions = new Float32Array(count * 3);
    const normals = new Int8Array(count * 4);
    const looks = new Uint8Array(count * 4); /* region, shade */
    const bones = new Uint8Array(count * 4); /* first bone, second bone, weight of the first */
    for (let point = 0; point < count; point++) {
      for (let axis = 0; axis < 3; axis++) {
        const value = (column(axis, point) * 256 + column(axis + 3, point)) / 65535;
        positions[point * 3 + axis] = value * SIZE[axis] + START[axis];
        normals[point * 4 + axis] = column(axis + 6, point) - 128;
      }
      looks.set([column(9, point), column(10, point)], point * 4);
      const pair = column(11, point);
      bones.set([pair >> 4, pair & 15, column(12, point)], point * 4);
    }

    const total = stored.groups.reduce((sum, [, length]) => sum + length, 0);
    const start = count * 13;
    const triangles = Uint16Array.from({ length: total }, (_, i) => byte(start + i) * 256 + byte(start + total + i));
    const groups = {};
    let first = 0;
    for (const [name, length] of stored.groups) {
      groups[name] = triangles.subarray(first, first + length);
      first += length;
    }
    return {
      attributes: {
        position: new THREE.BufferAttribute(positions, 3),
        normal: new THREE.BufferAttribute(normals, 4, true),
        aLook: new THREE.BufferAttribute(looks, 4),
        aBones: new THREE.BufferAttribute(bones, 4),
      },
      groups,
      joinedGroups: {},
    };
  };

  /** Triangles of several groups (body, hair, vest ...) in one list; people dressed alike share it. */
  const trianglesOf = (body, groupNames) => {
    const key = groupNames.join();
    if (!body.joinedGroups[key]) {
      const joined = groupNames.flatMap((name) => [...body.groups[name]]);
      body.joinedGroups[key] = new THREE.BufferAttribute(new Uint16Array(joined), 1);
    }
    return body.joinedGroups[key];
  };

  /** Finished when both bodies are read. People can be created before that; they appear then. */
  const ready = (async () => {
    const stored = window.BODIES;
    if (!stored) {
      return;
    }
    const face = new THREE.Texture(await loadImage(stored.face));
    face.flipY = false;
    face.generateMipmaps = true;
    face.minFilter = THREE.LinearMipmapLinearFilter;
    face.needsUpdate = true;
    faceTexture.value = face;
    for (const sex of ["male", "female"]) {
      bodies[sex] = await unpackBody(stored[sex]);
      waitingForBody[sex].forEach((show) => show(bodies[sex]));
    }
  })();

  /* ---------- shader ---------- */

  const VERTEX_HEADER = `
attribute vec4 aLook, aBones;
uniform mat4 uBones[${BONES.length}];
uniform vec3 uColors[9];
uniform float uShortSleeves, uHelmet, uEyeHeight;
uniform sampler2D uPlaceLight;
uniform vec4 uPlaceArea, uKeyLight;
varying vec3 vLight, vSpot, vColor;
varying float vShade;
flat varying float vRegion;
`;

  const VERTEX_MAIN = `vec3 transformed = position;
{
  int region = int(aLook.x + .5);
  if (region == ${REGION.sleeves} && uShortSleeves > .5) { /* bare lower arm: a little thinner and skin coloured */
    transformed -= normal * .011;
    region = ${REGION.neck};
  }
  if (region == ${REGION.hair} && uHelmet > .5) transformed = vec3(0., uEyeHeight, .02); /* hair is inside the helmet */
  vColor = uColors[region];
  vRegion = float(region);
  vShade = aLook.y / 255.;
  vSpot = position;

  float weight = aBones.z / 255.;
  mat4 bone = uBones[int(aBones.x + .5)] * weight + uBones[int(aBones.y + .5)] * (1. - weight);
  transformed = (bone * vec4(transformed, 1.)).xyz;
  vec3 facing = normalize(mat3(modelMatrix) * mat3(bone) * normal);

  vec3 place = texture2D(uPlaceLight, (modelMatrix[3].xz - uPlaceArea.xy) / uPlaceArea.zw).rgb;
  float fromKeyLight = (uKeyLight.w + .2) * max(dot(facing, uKeyLight.xyz) * .75 + .25, 0.);
  vLight = place * place * ${MAX_LIGHT}. * (.80 + .26 * facing.y + fromKeyLight);
}`;

  const FRAGMENT_HEADER = `${FRAGMENT_COMMON}
uniform sampler2D uFace;
uniform float uFaceNumber, uFaceBottom, uChestHeight, uNeckline;
varying vec3 vLight, vSpot, vColor;
varying float vShade;
flat varying float vRegion;
`;

  const FRAGMENT_MAIN = `#include <color_fragment>
{
  int region = int(vRegion + .5);
  vec3 color = vColor;
  float side = abs(vSpot.x), aboveChest = vSpot.y - uChestHeight;

  if (region == ${REGION.skin} || region == ${REGION.eyes}) {
    vec2 spot = vec2((clamp(vSpot.x / .214, -.49, .49) + .5 + uFaceNumber) / 3., 1. - (vSpot.y - uFaceBottom) / .32);
    color *= texture2D(uFace, spot).rgb * 2.;
  } else if (region == ${REGION.vest}) { /* reflecting stripes: two around the body, one over each shoulder */
    bool lower = abs(aboveChest - .17) < .024, upper = abs(aboveChest - .31) < .024 && vSpot.z < 0.;
    if (lower || upper || abs(side - .095) < .022) color = vec3(.62, .63, .6);
  } else if (uNeckline > .5 && region == ${REGION.shirt} && vSpot.z > 0.) { /* open jacket: the V at the chest */
    bool blazer = uNeckline > 1.5;
    float opening = (aboveChest - (blazer ? .02 : .05)) * (blazer ? .2 : .185);
    float tie = .011 + (.37 - aboveChest) * .012;
    if (side < opening) color = !blazer && side < tie ? vec3(.02, .09, .2) : vec3(.75, .75, .72);
    else if (side < opening + (blazer ? .012 : .007)) color *= blazer ? .6 : .45;
    else if (blazer && side < .004 && aboveChest < .02) color *= .5;
  }

  if (uPicturesOn > 0. && region != ${REGION.skin} && region != ${REGION.eyes} && region != ${REGION.neck}) {
    vec2 spot = side > .17 ? vSpot.zy : vSpot.xy;
    if (region == ${REGION.hair}) {
      vec3 strands = texture(uPictures, vec3(spot * vec2(7., 3.), HAIR_LAYER)).rgb * 2.;
      color *= strands * strands * strands;
    } else {
      color *= texture(uPictures, vec3(spot * uPictureScale[${LAYERS.cloth[0]}], ${LAYERS.cloth[0]}.)).rgb * 2.;
    }
  }
  diffuseColor.rgb = film(color * vLight * uNightTint * (vShade * vShade * .55 + vShade * .45));
}`;

  const makeBodyMaterial = (ownUniforms, hairLayer) => {
    const material = new THREE.MeshBasicMaterial({ toneMapped: false });
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms, ownUniforms);
      patchShader(shader, `#define HAIR_LAYER ${hairLayer}.\n`, {
        vertexHeader: VERTEX_HEADER,
        vertexMain: VERTEX_MAIN,
        fragmentHeader: FRAGMENT_HEADER,
        fragmentMain: FRAGMENT_MAIN,
      });
    };
    material.customProgramCacheKey = () => "person-" + hairLayer;
    return material;
  };

  const linearColor = (hex) => {
    const { r, g, b } = new THREE.Color(hex);
    return new THREE.Vector3(r, g, b);
  };

  /* ---------- things people carry ---------- */

  /** Safety helmet: shell with a ridge, and a brim that is longer in front. */
  const makeHelmet = (color) => {
    const material = GFX.paint(color);
    const shell = new THREE.SphereGeometry(1, 22, 11, 0, Math.PI * 2, 0, Math.PI * 0.52);
    const { position } = shell.attributes;
    for (let i = 0; i < position.count; i++) {
      const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)];
      const ridge = y > 0.05 ? 1 + 0.035 * Math.exp(-((x / 0.16) ** 2)) : 1;
      position.setXYZ(i, x * 0.107, y * 0.112 * ridge, z * 0.131);
    }
    shell.computeVertexNormals();

    const outline = Array.from({ length: 31 }, (_, i) => {
      const angle = (i / 30) * Math.PI * 2;
      const front = Math.max(0, Math.cos(angle));
      return new THREE.Vector2(Math.sin(angle) * 0.116, -Math.cos(angle) * (0.14 + 0.04 * front * front));
    });
    const brim = new THREE.ExtrudeGeometry(new THREE.Shape(outline), { depth: 0.008, bevelEnabled: false });
    brim.rotateX(Math.PI / 2);

    const helmet = new THREE.Group();
    helmet.add(new THREE.Mesh(shell, material), new THREE.Mesh(brim, material));
    helmet.children[1].position.y = 0.003;
    helmet.children[1].rotation.x = 0.05;
    return helmet;
  };

  /** Tablet held in both hands, with a simple app screen on it. */
  const makeTablet = () => {
    const tablet = new THREE.Group();
    tablet.position.set(0, 1.2, 0.385);
    tablet.rotation.x = -0.8;
    const part = (width, height, depth, material, x, y, z) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material);
      mesh.position.set(x, y, z);
      tablet.add(mesh);
    };
    part(0.27, 0.19, 0.012, GFX.paint("#15181b"), 0, 0, 0);
    part(0.245, 0.165, 0.003, GFX.glow("#e8f4fb"), 0, 0, 0.007);
    part(0.245, 0.03, 0.004, GFX.glow("#0A78B8"), 0, 0.066, 0.0075);
    ["#9fb8c8", "#2E8B6A", "#9fb8c8"].forEach((color, line) =>
      part(0.18, 0.016, 0.004, GFX.glow(color), -0.02, 0.03 - line * 0.034, 0.0075),
    );
    return tablet;
  };

  /* ---------- a person ---------- */

  const { sin, cos, max, min } = Math;

  class Person {
    constructor(options) {
      this.options = { skin: 0, ...options };
      /** Put this into the scene and move it. */
      this.group = new THREE.Group();
      /** Walking speed in metres per second; 0 is standing. */
      this.speed = 0;
      /** True while the person looks up from the tablet, for example to say hello. */
      this.lookingUp = false;
      this.stepPhase = Math.random() * 9;
      this.walkAmount = 0;

      const sex = options.woman || options.scarf ? "female" : "male";
      this.stored = (window.BODIES || {})[sex];
      this.makeSkeleton();
      this.makeBody(sex);
      if (options.helmet) {
        this.wearHelmet(options.helmet);
      }
      if (options.tablet) {
        this.group.add(makeTablet());
      }
      this.animate(0, 0);
    }

    makeSkeleton() {
      const { joints } = this.stored;
      const jointOf = (name) => {
        const i = BONE_NAMES.indexOf(name) * 3;
        return new THREE.Vector3(joints[i], joints[i + 1], joints[i + 2]);
      };
      this.bones = {};
      for (const [name, parent] of BONES) {
        const bone = (this.bones[name] = new THREE.Object3D());
        bone.position.copy(jointOf(name));
        if (parent) {
          bone.position.sub(jointOf(parent));
          this.bones[parent].add(bone);
        }
      }
      this.hipHeight = this.bones.hips.position.y;
      /* takes a point of the resting body into the space of its bone */
      this.toBone = BONE_NAMES.map((name) => new THREE.Matrix4().setPosition(jointOf(name).negate()));
      this.boneMatrices = BONE_NAMES.map(() => new THREE.Matrix4());
      this.chestHeight = jointOf("chest").y;
    }

    makeBody(sex) {
      const { skin, shirt, pants, helmet, vest, vestColor, scarf, woman, suit, longSleeves } = this.options;
      const skinColor = SKIN_COLORS[skin % SKIN_COLORS.length];
      const hairColor = scarf || this.options.hairColor || HAIR_COLORS[skin % HAIR_COLORS.length];
      const colors = [
        [REGION.skin, skinColor],
        [REGION.neck, skinColor],
        [REGION.shirt, shirt],
        [REGION.pants, pants],
        [REGION.shoes, helmet ? "#2b2420" : "#191514"],
        [REGION.sleeves, shirt],
        [REGION.hair, hairColor],
        [REGION.vest, vestColor || "#e07a14"],
        [REGION.eyes, "#ffffff"],
      ];
      const { eyeHeight } = this.stored;
      this.helmetSwitch = { value: 0 };
      const material = makeBodyMaterial(
        {
          uBones: { value: this.boneMatrices },
          uColors: { value: colors.map(([, color]) => linearColor(color)) },
          uShortSleeves: { value: longSleeves || helmet || sex === "female" ? 0 : 1 },
          uHelmet: this.helmetSwitch,
          uEyeHeight: { value: eyeHeight },
          uFace: faceTexture,
          uFaceNumber: { value: sex === "female" ? 2 : skin % 2 },
          uFaceBottom: { value: eyeHeight - 0.175 },
          uChestHeight: { value: this.chestHeight },
          uNeckline: { value: suit ? (woman ? 2 : 1) : 0 },
        },
        scarf ? 8 : 3,
      );
      const geometry = new THREE.BufferGeometry();
      geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.95, 0), 1.25);
      this.body = new THREE.Mesh(geometry, material);
      this.body.visible = false;
      this.body.userData.separate = true;
      this.body.onBeforeRender = () => this.updateBones();
      this.group.add(this.body);

      const hair = scarf ? "scarf" : (woman && this.options.hair) || "hair";
      const parts = ["base", !scarf && "collar", vest && "vest", hair].filter(Boolean);
      const show = (body) => {
        Object.entries(body.attributes).forEach(([name, attribute]) => geometry.setAttribute(name, attribute));
        geometry.setIndex(trianglesOf(body, parts));
        this.body.visible = true;
      };
      if (bodies[sex]) {
        show(bodies[sex]);
      } else {
        waitingForBody[sex].push(show);
      }
    }

    updateBones() {
      this.helmetSwitch.value = this.helmet && this.helmet.visible ? 1 : 0;
      this.bones.hips.updateMatrixWorld(true);
      BONE_NAMES.forEach((name, i) =>
        this.boneMatrices[i].multiplyMatrices(this.bones[name].matrixWorld, this.toBone[i]),
      );
    }

    /** Puts a helmet on. It follows the head; set `person.helmet.visible` to take it off. */
    wearHelmet(color) {
      const helmet = (this.helmet = makeHelmet(color));
      const { head, hips } = this.bones;
      const headToBody = new THREE.Matrix4();
      const toHead = this.toBone[BONE_NAMES.indexOf("head")];
      helmet.matrixAutoUpdate = false;
      helmet.userData.separate = true;
      helmet.children.forEach((part) => {
        part.frustumCulled = false;
        part.position.set(0, part.position.y + this.stored.headTop - 0.06, 0.034);
      });
      helmet.updateMatrixWorld = () => {
        hips.updateMatrixWorld(true);
        headToBody.multiplyMatrices(head.matrixWorld, toHead);
        helmet.matrixWorld.multiplyMatrices(this.group.matrixWorld, headToBody);
        helmet.children.forEach((part) => {
          part.updateMatrix();
          part.matrixWorld.multiplyMatrices(helmet.matrixWorld, part.matrix);
        });
      };
      this.group.add(helmet);
    }

    /** Turns smoothly towards an angle. */
    turn(angle, delta) {
      const { rotation } = this.group;
      const difference = Math.atan2(sin(angle - rotation.y), cos(angle - rotation.y));
      rotation.y += difference * (1 - Math.exp(-delta * 7));
    }

    /** Turns smoothly towards a place on the floor. */
    turnTo(x, z, delta) {
      this.turn(Math.atan2(x - this.group.position.x, z - this.group.position.z), delta);
    }

    /** Moves the body. Call for every picture in which the person can be seen. */
    animate(time, delta) {
      if (this.options.sitting) {
        this.sit(time);
      } else {
        this.standOrWalk(time, delta);
        this.moveArms(time);
      }
    }

    standOrWalk(time, delta) {
      const { bones } = this;
      this.stepPhase += delta * this.speed * 4.25;
      this.walkAmount += (min(1, this.speed) - this.walkAmount) * min(1, delta * 6);
      const walk = this.walkAmount;
      const still = 1 - walk;
      const step = sin(this.stepPhase);
      const lift = cos(this.stepPhase);
      const breath = sin(time * 1.5 + this.options.skin * 2);
      const sway = sin(time * 0.45 + this.stepPhase);

      for (const [side, name] of [
        [1, "Left"],
        [-1, "Right"],
      ]) {
        const forward = step * side;
        const raise = lift * side;
        const bend = max(0, raise) * max(0, 1 - max(0, forward) * 0.75);
        bones["thigh" + name].rotation.x = (-0.4 * forward - 0.03) * walk;
        bones["shin" + name].rotation.x = (0.14 + 0.95 * bend) * walk;
        bones["foot" + name].rotation.x =
          (-0.05 + 0.22 * max(0, -forward) * (raise > 0 ? 1 : 0.4) - 0.12 * max(0, forward)) * walk;
      }
      bones.hips.position.y = this.hipHeight - (0.012 + 0.018 * Math.abs(step)) * walk;
      bones.hips.position.x = still * 0.012 * sway;
      bones.hips.rotation.y = step * 0.07 * walk;
      bones.chest.rotation.set(0.03 * walk + breath * 0.004, -step * 0.14 * walk, still * 0.012 * sway);

      const readsTablet = this.options.tablet && !this.lookingUp;
      const lookAround = this.options.tablet ? 0 : sin(time * 0.31 + this.stepPhase * 3) * 0.16;
      bones.head.rotation.set(readsTablet ? 0.34 : 0.02 - 0.02 * walk, step * 0.07 * walk + still * lookAround, 0);
    }

    moveArms(time) {
      const { armLeft, armRight, forearmLeft, forearmRight } = this.bones;
      const walk = this.walkAmount;
      if (this.options.tablet) {
        const tapping = 1 - walk;
        armLeft.rotation.set(-0.4, 0, 0.02);
        forearmLeft.rotation.set(-1.22, 0, -0.24);
        armRight.rotation.set(-0.38, 0, 0.02);
        forearmRight.rotation.set(
          -1.36 + sin(time * 3.1) * 0.035 * tapping,
          0,
          0.36 + sin(time * 2.3) * 0.03 * tapping,
        );
      } else if (this.options.working) {
        armLeft.rotation.set(-0.95 + sin(time * 2) * 0.16, 0, 0.05);
        armRight.rotation.set(-0.95 + sin(time * 2 + 1) * 0.16, 0, -0.05);
        forearmLeft.rotation.set(-0.7 + sin(time * 2 + 1) * 0.12, 0, 0);
        forearmRight.rotation.set(-0.7 + sin(time * 2 + 2) * 0.12, 0, 0);
      } else {
        const step = sin(this.stepPhase);
        for (const [side, arm, forearm] of [
          [1, armLeft, forearmLeft],
          [-1, armRight, forearmRight],
        ]) {
          arm.rotation.set(0.4 * step * side * walk + 0.02, 0, side * 0.02);
          forearm.rotation.set(-0.12 - (0.3 + 0.18 * max(0, -step * side)) * walk, 0, 0);
        }
      }
    }

    sit(time) {
      const { bones, stepPhase } = this;
      const { seatHeight = 0.5, typing } = this.options;
      const handMovement = typing ? 0.03 : 0.0075;
      bones.hips.position.set(0, seatHeight + 0.105, -0.02);
      bones.thighLeft.rotation.set(-1.45, 0.08, 0);
      bones.thighRight.rotation.set(-1.45, -0.08, 0);
      bones.shinLeft.rotation.x = 1.42;
      bones.shinRight.rotation.x = 1.3;
      bones.footLeft.rotation.x = bones.footRight.rotation.x = 0.03;
      bones.chest.rotation.set(0.07 + sin(time * 1.4) * 0.006, sin(time * 0.3 + stepPhase) * 0.05, 0);
      bones.armLeft.rotation.set(-0.5, 0, -0.04);
      bones.armRight.rotation.set(-0.5, 0, 0.04);
      bones.forearmLeft.rotation.set(-1.02 + sin(time * 8 + stepPhase) * handMovement, 0, -0.26);
      bones.forearmRight.rotation.set(-1.02 + sin(time * 9 + stepPhase) * handMovement, 0, 0.26);
      bones.head.rotation.set(
        typing ? 0.16 + sin(time * 0.6) * 0.04 : 0.03,
        sin(time * 0.4 + stepPhase) * (typing ? 0.14 : 0.4),
        0,
      );
    }

    /**
     * Lets the person walk from stop to stop, for ever. Returns a function to call for every picture.
     * A person who meets the visitor stops, turns to the visitor and calls `onMeet`.
     *
     * @param {Array<{at: number[], wait?: number, face?: number, action?: Function}>} stops
     *   at: place on the floor, wait: seconds to stay, face: angle to turn to, action: what to do on arrival
     * @param {{speed?: number, firstWait: number, visitorNear: Function, onMeet?: Function}} options
     *   visitorNear() returns the position of the visitor when close to the person, else null
     */
    walkRound(stops, { speed = 1, firstWait, visitorNear, onMeet = () => {} }) {
      const { position } = this.group;
      let next = 0;
      let waiting = firstWait;
      let walking = false;
      let met = false;

      const walk = (delta) => {
        const stop = stops[next];
        const dx = stop.at[0] - position.x;
        const dz = stop.at[1] - position.z;
        const distance = Math.hypot(dx, dz);
        if (distance < 0.12) {
          walking = false;
          waiting = stop.wait || 1;
          this.speed = 0;
          if (stop.action) {
            stop.action(this);
          }
          return;
        }
        this.speed = speed;
        this.turn(Math.atan2(dx, dz), delta);
        const way = min(distance, speed * delta);
        position.x += (dx / distance) * way;
        position.z += (dz / distance) * way;
      };

      const wait = (delta) => {
        if (stops[next].face != null) {
          this.turn(stops[next].face, delta);
        }
        waiting -= delta;
        if (waiting <= 0) {
          next = (next + 1) % stops.length;
          walking = true;
        }
      };

      return (time, delta) => {
        const visitor = visitorNear(this);
        this.lookingUp = !!visitor;
        if (visitor) {
          this.speed = 0;
          this.turnTo(visitor.x, visitor.z, delta);
          if (!met) {
            onMeet(this);
          }
        } else if (walking) {
          walk(delta);
        } else {
          wait(delta);
        }
        met = !!visitor;
        this.animate(time, delta);
      };
    }
  }

  return {
    ready,
    /**
     * @param {object} options
     * @param {string} options.shirt colour of shirt or jacket
     * @param {string} options.pants colour
     * @param {number} [options.skin] 0 to 3: skin and hair tone, and the face
     * @param {boolean} [options.woman]
     * @param {"bob"|"long"} [options.hair] for women: to the shoulders, or longer and combed back
     * @param {string} [options.hairColor]
     * @param {string} [options.scarf] colour of a head scarf
     * @param {boolean} [options.suit] jacket with shirt and tie; for women a blazer with a blouse
     * @param {boolean} [options.longSleeves]
     * @param {string} [options.helmet] colour of a safety helmet
     * @param {boolean} [options.vest] safety vest, with options.vestColor
     * @param {boolean} [options.tablet] holds a tablet
     * @param {boolean} [options.working] moves both arms, for people at a machine
     * @param {boolean} [options.sitting] with options.seatHeight and options.typing
     */
    create: (options) => new Person(options),
  };
})();
