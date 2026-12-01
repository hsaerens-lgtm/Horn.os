// Leaves are thin: sun landing on the back of one comes through it, greener
// and warmer. A standard material only lights the side that faces the light,
// so a plant standing in a window reads as dark cut-outs. This adds the light
// that crosses the leaf, where the sun actually reaches it.

export function translucent(material, through = 0.55) {
  if (material.userData.translucent) return material;
  material.userData.translucent = true;
  const before = material.onBeforeCompile;
  material.onBeforeCompile = (shader, renderer) => {
    before?.call(material, shader, renderer);
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <lights_fragment_end>",
      /* glsl */ `#include <lights_fragment_end>
      #if NUM_DIR_LIGHTS > 0
      {
        float behind = max(dot(-normal, directionalLights[0].direction), 0.0);
        float reaches = 1.0;
        #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
          DirectionalLightShadow leafShadow = directionalLightShadows[0];
          reaches = receiveShadow ? getShadow(directionalShadowMap[0], leafShadow.shadowMapSize, leafShadow.shadowIntensity, leafShadow.shadowBias, leafShadow.shadowRadius, vDirectionalShadowCoord[0]) : 1.0;
        #endif
        reflectedLight.directDiffuse += diffuseColor.rgb * vec3(1.1, 1.3, 0.6) * directionalLights[0].color * (behind * reaches * ${through.toFixed(3)});
      }
      #endif`,
    );
  };
  // one program for every leaf material patched this way
  material.customProgramCacheKey = () => `leaf-${through}`;
  material.needsUpdate = true;
  return material;
}
