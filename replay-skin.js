import * as THREE from 'three';

function skinUrl(encoded) {
  try {
    const value = new URL(JSON.parse(atob(encoded)).textures.SKIN.url);
    if (!['http:', 'https:'].includes(value.protocol) || value.host !== 'textures.minecraft.net' ||
      value.username || value.password || !/^\/texture\/[a-f0-9]{32,64}$/i.test(value.pathname)) return null;
    return 'https://textures.minecraft.net' + value.pathname;
  } catch {
    return null;
  }
}

function skinGeometry([x, y, w, h, d], height) {
  const box = new THREE.BoxGeometry(1, 1, 1), uv = box.attributes.uv;
  // Three.js box faces: right, left, top, bottom, front, back.
  const sides = [[x+d+w,y+d,d,h],[x,y+d,d,h],[x+d,y,w,d],[x+d+w,y,w,d],
    [x+d,y+d,w,h],[x+2*d+w,y+d,w,h]];
  for (let i = 0; i < uv.count; i++) {
    const [left, top, width, tall] = sides[Math.floor(i/4)];
    uv.setXY(i, (left + .01 + uv.getX(i)*(width-.02))/64,
      1 - (top + .01 + (1-uv.getY(i))*(tall-.02))/height);
  }
  return box;
}

export function createSkin(parts, baseGeometry) {
  const colors = parts.map(part => part.material.color.getHex());
  let revision = 0, current;
  function reset() {
    revision++;
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      if (part.geometry !== baseGeometry) part.geometry.dispose();
      part.geometry = baseGeometry;
      part.material.map = null;
      part.material.color.setHex(colors[i]);
      part.material.needsUpdate = true;
    }
    current?.dispose();
    current = null;
  }
  return {
    set(identity) {
      reset();
      const url = skinUrl(identity?.texture);
      if (!url) return;
      const request = revision;
      new THREE.TextureLoader().load(url, texture => {
        if (request !== revision || texture.image.width !== 64 || ![32,64].includes(texture.image.height)) {
          texture.dispose();
          return;
        }
        const height = texture.image.height, arm = height === 64 && identity.model === 'slim' ? 3 : 4;
        const layouts = [
          [0,0,8,8,8], [16,16,8,12,4], [40,16,arm,12,4],
          height === 64 ? [32,48,arm,12,4] : [40,16,4,12,4],
          [0,16,4,12,4], height === 64 ? [16,48,4,12,4] : [0,16,4,12,4]
        ];
        current = texture;
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.magFilter = texture.minFilter = THREE.NearestFilter;
        texture.generateMipmaps = false;
        parts.forEach((part, i) => {
          part.geometry = skinGeometry(layouts[i], height);
          part.material.map = texture;
          part.material.color.setHex(0xffffff);
          part.material.needsUpdate = true;
        });
      }, undefined, () => {});
    },
    dispose: reset
  };
}
