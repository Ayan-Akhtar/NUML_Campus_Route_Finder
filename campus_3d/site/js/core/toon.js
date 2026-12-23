// Lighting and colour shared by every material
import * as THREE from 'three';

{
  const C = THREE.ShaderChunk;
  const swap = (chunk, from, to) => {
    const was = C[chunk];
    C[chunk] = was.replace(from, to);
    if (C[chunk] === was) {
      console.warn('lighting not applied: ' + chunk);
    }
  };
  // Light reaches a little way round the edge into the shade
  swap(
    'lights_lambert_pars_fragment',
    'saturate( dot( geometryNormal, directLight.direction ) )',
    'saturate( dot( geometryNormal, directLight.direction ) * 0.92 + 0.08 )',
  );
  // Walls darken towards the ground, where less of the sky reaches them
  C.color_pars_vertex += '\n#ifdef GROUNDED\nattribute float rise; varying float vRise;\n#endif';
  C.color_vertex += '\n#ifdef GROUNDED\nvRise = rise;\n#endif';
  C.color_pars_fragment += '\n#ifdef GROUNDED\nvarying float vRise;\n#endif';
  C.color_fragment +=
    '\n#ifdef GROUNDED\ndiffuseColor.rgb *= mix( 0.62, 1.0, smoothstep( -0.5, 1.5, vRise ) ) * mix( 0.93, 1.04, saturate( vRise / 14.0 ) );\n#endif';
  // Film-like response: deeper shadows, and bright walls that keep their colour
  C.colorspace_fragment = `{
  vec3 c = max( mix( vec3( dot( gl_FragColor.rgb, vec3( 0.2126, 0.7152, 0.0722 ) ) ), gl_FragColor.rgb, 1.02 ), 0.0 ) * 0.72;
  gl_FragColor.rgb = min( c * ( 2.51 * c + 0.03 ) / ( c * ( 2.43 * c + 0.59 ) + 0.14 ), 1.0 );
}
${C.colorspace_fragment}`;
}

export class Toon extends THREE.MeshLambertMaterial {}

// For materials of merged geometry, which knows how high each corner stands above the ground
export const grounded = material => {
  material.defines = { ...material.defines, GROUNDED: '' };
  return material;
};
