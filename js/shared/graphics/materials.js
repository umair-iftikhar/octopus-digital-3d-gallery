/**
 * MATERIALS: what every surface in both 3D places is painted with.
 *
 * There are no live lights. Light and shadow were calculated beforehand (see docs/ARCHITECTURE.md) and stored in assets/.
 * The one surface shader below only multiplies:
 *
 *     paint colour  x  material picture (concrete, oak, sand ...)  x  stored light
 *
 * That is why the scenes look lit, yet run on computers without a strong graphics card.
 *
 * The stored light can come from four places, called the "light source" of a material:
 *   POINTS  a colour for every corner of the geometry (everything that stands still)
 *   ROOM    a picture for floors, walls and ceilings
 *   GROUND  a picture that covers the whole ground of the gas field
 *   PLACE   a small top view of the scene, for things that move: they take the light of the place they are in
 */
window.GFX = (() => {
  const GFX = {};

  /** Light is stored as a square root in 8 bits; this is the brightest value it can hold. */
  const MAX_LIGHT = 3;

  /** Material pictures: [layer in assets/materials.js, metres covered by one picture]. */
  const LAYERS = {
    paint: [0, 2.6],
    concrete: [1, 4.2],
    oak: [2, 1.5],
    metal: [3, 1.1],
    asphalt: [4, 3],
    sand: [5, 5.5],
    tile: [6, 2.4],
    wood: [7, 0.9],
    carpet: [8, 1],
    render: [9, 3],
    worn: [10, 2.6],
    earth: [11, 3.6],
    cloth: [12, 0.62],
  };
  const LAYER_COUNT = Object.keys(LAYERS).length;
  /** Layer numbers from here on mean: this surface shines by itself. */
  const GLOW_LAYER = 16;

  /* ---------- values shared by all shaders ---------- */

  const onePixel = (red, green, blue) => {
    const texture = new THREE.DataTexture(new Uint8Array([red, green, blue, 255]), 1, 1);
    texture.needsUpdate = true;
    return texture;
  };
  const plainPictures = new THREE.DataArrayTexture(new Uint8Array(LAYER_COUNT * 4).fill(128), 1, 1, LAYER_COUNT);
  plainPictures.needsUpdate = true;
  const evenLight = onePixel(120, 120, 120);

  const uniforms = (GFX.uniforms = {
    uPictures: { value: plainPictures },
    uPicturesOn: { value: 1 },
    uPictureScale: { value: Object.values(LAYERS).map(([, metres]) => 1 / metres) },
    uRoomLight: { value: evenLight },
    uGroundLight: { value: evenLight },
    uGroundArea: { value: new THREE.Vector4(0, 0, 1, 1) },
    uPlaceLight: { value: evenLight },
    uPlaceArea: { value: new THREE.Vector4(0, 0, 1, 1) },
    /** Direction of the main light and its strength, for moving things. */
    uKeyLight: { value: new THREE.Vector4(0.35, 0.8, 0.45, 0.25) },
    /** White by day, dark blue at night. */
    uNightTint: { value: new THREE.Color(1, 1, 1) },
    /** The one lamp that stays on at night: position and strength. */
    uBulb: { value: new THREE.Vector4(0, -50, 0, 0) },
    uExposure: { value: 1.35 },
  });

  /* ---------- the surface shader ---------- */

  const VERTEX_HEADER = `
varying vec3 vWorld;
varying vec3 vPattern;
varying vec3 vNormalWorld;
varying vec3 vPaint;
flat varying float vLayer;
#ifdef SINGLE_PAINT
uniform float uLayer;
#else
attribute vec4 aPaint;
#endif
#if defined(LIGHT_POINTS)
attribute vec4 aLight;
varying vec3 vLight;
#elif defined(LIGHT_ROOM)
attribute vec2 aLightUv;
varying vec2 vLightUv;
#elif defined(LIGHT_GROUND)
uniform vec4 uGroundArea;
varying vec2 vLightUv;
#else
uniform sampler2D uPlaceLight;
uniform vec4 uPlaceArea, uKeyLight;
varying vec3 vLight;
#endif
`;

  const VERTEX_MAIN = `#include <begin_vertex>
{
  mat4 toWorld = modelMatrix;
  #ifdef USE_INSTANCING
  toWorld = toWorld * instanceMatrix;
  #endif
  vWorld = (toWorld * vec4(transformed, 1.)).xyz;
  vNormalWorld = normalize(mat3(toWorld) * normal);
  #ifdef SINGLE_PAINT
  vPaint = vec3(1.);
  vLayer = uLayer;
  vPattern = transformed;
  #else
  vPaint = aPaint.rgb * aPaint.rgb;
  vLayer = floor(aPaint.a * 255. + .5);
  vPattern = vWorld;
  #endif
  #if defined(LIGHT_POINTS)
  vLight = aLight.rgb * aLight.rgb * ${MAX_LIGHT}.;
  #elif defined(LIGHT_ROOM)
  vLightUv = aLightUv;
  #elif defined(LIGHT_GROUND)
  vLightUv = (vWorld.xz - uGroundArea.xy) / uGroundArea.zw;
  #else
  vec3 place = texture2D(uPlaceLight, (toWorld[3].xz - uPlaceArea.xy) / uPlaceArea.zw).rgb;
  vLight = place * place * ${MAX_LIGHT}. * (.78 + .24 * vNormalWorld.y + uKeyLight.w * max(dot(vNormalWorld, uKeyLight.xyz), 0.));
  #endif
}`;

  /** Also used by the shader for people. */
  const FRAGMENT_COMMON = `
precision highp sampler2DArray;
uniform float uPicturesOn, uExposure, uPictureScale[${LAYER_COUNT}];
uniform sampler2DArray uPictures;
uniform vec3 uNightTint;
/* like film: bright parts fade to white instead of being cut off */
vec3 film(vec3 light) { return 1. - exp(-light * uExposure); }
`;

  const FRAGMENT_HEADER = `${FRAGMENT_COMMON}
varying vec3 vWorld;
varying vec3 vPattern;
varying vec3 vNormalWorld;
varying vec3 vPaint;
flat varying float vLayer;
uniform vec4 uBulb;
#if defined(LIGHT_POINTS) || defined(LIGHT_PLACE)
varying vec3 vLight;
#elif defined(LIGHT_ROOM)
varying vec2 vLightUv;
uniform sampler2D uRoomLight;
#else
varying vec2 vLightUv;
uniform sampler2D uGroundLight;
#endif
`;

  const FRAGMENT_MAIN = `#include <color_fragment>
#ifndef SINGLE_PAINT
diffuseColor.rgb = vPaint;
#endif
if (vLayer < ${GLOW_LAYER - 1}.5) {
  vec3 facing = normalize(vNormalWorld), side = abs(facing), light;
  int layer = int(vLayer);
  if (uPicturesOn > 0.) {
    vec2 spot = side.y > .6 ? vPattern.xz : (side.x > side.z ? vPattern.zy : vPattern.xy);
    diffuseColor.rgb *= texture(uPictures, vec3(spot * uPictureScale[layer], vLayer)).rgb * 2.;
  }
  #if defined(LIGHT_POINTS) || defined(LIGHT_PLACE)
  light = vLight;
  #elif defined(LIGHT_ROOM)
  light = texture2D(uRoomLight, vLightUv).rgb;
  light *= light * ${MAX_LIGHT}.;
  #else
  light = texture2D(uGroundLight, vLightUv).rgb;
  light *= light * ${MAX_LIGHT}.;
  #endif
  light *= uNightTint;
  if (uBulb.w > 0.) {
    vec3 toBulb = uBulb.xyz - vWorld;
    float far = dot(toBulb, toBulb);
    light += vec3(1., .74, .45) * uBulb.w * max(dot(facing, toBulb) / sqrt(far) * .7 + .3, 0.) / (1. + far * .22);
  }
  if (layer == ${LAYERS.metal[0]}) { /* brushed metal: a little lighter where it mirrors the ceiling or the sky */
    float up = reflect(normalize(vWorld - cameraPosition), facing).y;
    light *= .62 + .62 * smoothstep(-.35, .95, up) - .16 * smoothstep(.0, -.8, up);
  }
  diffuseColor.rgb = film(diffuseColor.rgb * light);
}`;

  /** Puts our own code into a three.js shader at the usual two places. */
  const patchShader = (shader, defines, { vertexHeader, vertexMain, fragmentHeader, fragmentMain }) => {
    shader.vertexShader =
      defines +
      shader.vertexShader
        .replace("#include <common>", "#include <common>\n" + vertexHeader)
        .replace("#include <begin_vertex>", vertexMain);
    shader.fragmentShader =
      defines +
      shader.fragmentShader
        .replace("#include <common>", "#include <common>\n" + fragmentHeader)
        .replace("#include <color_fragment>", fragmentMain);
  };

  /**
   * Makes a material.
   * @param {"POINTS"|"ROOM"|"GROUND"|"PLACE"} lightSource where its light comes from
   * @param {?number} layer material picture for the whole thing, or null when every point carries its own paint
   * @param {object} options extra three.js material options
   */
  const makeMaterial = (lightSource, layer, options = {}) => {
    const singlePaint = layer != null;
    const material = new THREE.MeshBasicMaterial({ toneMapped: false, ...options });
    const defines = `#define LIGHT_${lightSource}\n${singlePaint ? "#define SINGLE_PAINT\n" : ""}`;
    material.userData.lightSource = lightSource;
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms, { uLayer: { value: layer || 0 } });
      patchShader(shader, defines, {
        vertexHeader: VERTEX_HEADER,
        vertexMain: VERTEX_MAIN,
        fragmentHeader: FRAGMENT_HEADER,
        fragmentMain: FRAGMENT_MAIN,
      });
    };
    material.customProgramCacheKey = () => `surface-${lightSource}-${singlePaint}`;
    return material;
  };

  /** Merged geometry of one kind shares one material, so the graphics card has little to switch. */
  const mergedMaterials = {};
  const mergedMaterial = (lightSource) =>
    (mergedMaterials[lightSource] = mergedMaterials[lightSource] || makeMaterial(lightSource, null));

  /* ---------- what the scenes use ---------- */

  const paints = {};
  /** A paint: a colour on a material, for example paint("#94683f", "wood"). Asking twice gives the same one. */
  GFX.paint = (color, layerName = "paint") => {
    const key = color + layerName;
    if (!paints[key]) {
      const layer = LAYERS[layerName][0];
      paints[key] = makeMaterial("PLACE", layer, { color });
      Object.assign(paints[key].userData, { mergeable: true, layer });
    }
    return paints[key];
  };

  const glows = {};
  /** A surface that shines by itself. strength: how much light it gave to the room when the light was calculated. */
  GFX.glow = (color, strength = 0.5) => {
    const key = color + strength;
    if (!glows[key]) {
      glows[key] = new THREE.MeshBasicMaterial({ color, toneMapped: false });
      Object.assign(glows[key].userData, { mergeable: true, layer: GLOW_LAYER + Math.round(strength * 4) });
    }
    return glows[key];
  };

  /** Clear glass. */
  GFX.glass = (color = "#cfe6ee", opacity = 0.1, options = {}) =>
    new THREE.MeshBasicMaterial({
      color,
      opacity,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
      ...options,
    });

  /** Material pictures can be left out on very slow computers; the light stays. */
  GFX.showPictures = (on) => {
    uniforms.uPicturesOn.value = on ? 1 : 0;
  };
  GFX.picturesShown = () => uniforms.uPicturesOn.value > 0;

  /** Parts for the other files in this folder and for people.js. */
  GFX.internals = { MAX_LIGHT, LAYERS, FRAGMENT_COMMON, uniforms, makeMaterial, mergedMaterial, patchShader };
  return GFX;
})();
