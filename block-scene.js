import * as THREE from 'three';
import {blockStyle, texturedBox, voxelTexture} from './voxel-style.js';

export function createBlockScene(scene, blocks, origin) {
  const texture = voxelTexture();
  const material = new THREE.MeshLambertMaterial({map: texture, alphaTest: .25});
  const groups = new Map(), styles = new Map();
  const ordered = [...blocks].sort((a, b) => a.tick - b.tick).map(block => {
    const key = block.id * 16 + block.meta;
    if (!styles.has(key)) styles.set(key, blockStyle(block.id, block.meta));
    const {faces, tint, boxes} = styles.get(key);
    if (!boxes.length) return {...block, boxes};
    const palette = faces.map(tile => tile ? 'pack' : tint).join(',');
    const groupKey = faces.join(',') + ':' + palette;
    if (!groups.has(groupKey)) groups.set(groupKey, {faces, tint: faces.every(tile => !tile) ? tint : 0xffffff, size: 0});
    const group = groups.get(groupKey);
    group.size += boxes.length;
    return {...block, group, boxes};
  });
  const matrix = new THREE.Matrix4(), cells = new Map(), hidden = new THREE.Matrix4().makeScale(0, 0, 0);
  for (const group of groups.values()) {
    group.geometry = texturedBox(group.faces);
    const mesh = new THREE.InstancedMesh(group.geometry, material, group.size);
    mesh.material = material;
    if (group.tint !== 0xffffff) {
      mesh.material = material.clone();
      mesh.material.color.setHex(group.tint);
    }
    mesh.frustumCulled = false;
    mesh.count = 0;
    group.mesh = mesh;
    scene.add(mesh);
  }
  let index = 0, sceneTick = -1;
  return {
    update(tick) {
      if (sceneTick === tick) return;
      if (tick < sceneTick) {
        index = 0;
        cells.clear();
        for (const {mesh} of groups.values()) mesh.count = 0;
      }
      while (index < ordered.length && ordered[index].tick <= tick) {
        const {x, y, z, group, boxes} = ordered[index++];
        const key = x + ',' + y + ',' + z;
        const old = cells.get(key);
        if (old) {
          for (let i = old.from; i < old.to; i++) old.mesh.setMatrixAt(i, hidden);
          old.mesh.instanceMatrix.needsUpdate = true;
        }
        if (!group) {
          cells.delete(key);
          continue;
        }
        const {mesh} = group, from = mesh.count;
        for (const [x0, y0, z0, x1, y1, z1] of boxes) {
          matrix.makeScale(x1-x0, y1-y0, z1-z0);
          matrix.setPosition(x-origin.x+(x0+x1)/2, y-origin.y+(y0+y1)/2, z-origin.z+(z0+z1)/2);
          mesh.setMatrixAt(mesh.count++, matrix);
        }
        mesh.instanceMatrix.needsUpdate = true;
        cells.set(key, {mesh, from, to: mesh.count});
      }
      sceneTick = tick;
    },
    dispose() {
      for (const {geometry, mesh} of groups.values()) {
        geometry.dispose();
        if (mesh.material !== material) mesh.material.dispose();
        mesh.dispose();
      }
      material.dispose();
      texture.dispose();
    }
  };
}
