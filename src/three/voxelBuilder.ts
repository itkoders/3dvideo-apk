import * as THREE from 'three';
import { ActionType, CharacterId, EmotionType, PropId } from '../types/story';
import { CharacterRig } from './characters';
import { AnimatedProp } from './props';

function makePixelTexture(
  size: number,
  draw: (ctx: CanvasRenderingContext2D, s: number) => void,
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  draw(ctx, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.needsUpdate = true;
  return tex;
}

let voxelGrassTex: THREE.CanvasTexture | null = null;
export function getVoxelGrassTexture(): THREE.CanvasTexture {
  if (voxelGrassTex) return voxelGrassTex;
  voxelGrassTex = makePixelTexture(16, (ctx) => {
    ctx.fillStyle = '#4D7C2B';
    ctx.fillRect(0, 0, 16, 16);
    const shades = ['#3F6212', '#65A30D', '#365314', '#84CC16'];
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        if ((x * 7 + y * 13) % 5 === 0) {
          ctx.fillStyle = shades[(x + y) % shades.length];
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }
  });
  return voxelGrassTex;
}

let voxelDirtSideTex: THREE.CanvasTexture | null = null;
export function getVoxelDirtSideTexture(): THREE.CanvasTexture {
  if (voxelDirtSideTex) return voxelDirtSideTex;
  voxelDirtSideTex = makePixelTexture(16, (ctx) => {
    ctx.fillStyle = '#78482B';
    ctx.fillRect(0, 0, 16, 16);
    ctx.fillStyle = '#57321C';
    for (let y = 4; y < 16; y += 2) {
      for (let x = 0; x < 16; x += 3) {
        ctx.fillRect((x + y) % 16, y, 2, 1);
      }
    }
    ctx.fillStyle = '#4D7C2B';
    ctx.fillRect(0, 0, 16, 4);
    ctx.fillStyle = '#65A30D';
    ctx.fillRect(2, 4, 3, 1);
    ctx.fillRect(9, 4, 4, 2);
  });
  return voxelDirtSideTex;
}

function getVoxelFaceTexture(id: CharacterId): THREE.CanvasTexture {
  return makePixelTexture(8, (ctx) => {
    const skin = id === 'alien' ? '#84CC16' : '#F3C19D';
    ctx.fillStyle = skin;
    ctx.fillRect(0, 0, 8, 8);

    // Hair / Cap top edge
    if (id === 'nosir') {
      ctx.fillStyle = '#111827';
      ctx.fillRect(0, 0, 8, 2);
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(2, 0, 1, 1);
      ctx.fillRect(5, 0, 1, 1);
      // White beard
      ctx.fillStyle = '#F1F5F9';
      ctx.fillRect(1, 5, 6, 3);
    } else if (id === 'hanifa') {
      ctx.fillStyle = '#0F766E';
      ctx.fillRect(0, 0, 8, 2);
      ctx.fillRect(0, 2, 1, 6);
      ctx.fillRect(7, 2, 1, 6);
    } else if (id === 'sardor' || id === 'eshmat') {
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(0, 0, 8, 2);
    } else if (id === 'ravshan') {
      ctx.fillStyle = '#E2E8F0';
      ctx.fillRect(1, 0, 6, 2);
    } else if (id === 'olima') {
      ctx.fillStyle = '#78350F';
      ctx.fillRect(0, 0, 8, 2);
    }

    // 2x1 Pixel Eyes
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(1, 3, 2, 1);
    ctx.fillRect(5, 3, 2, 1);
    ctx.fillStyle = id === 'alien' ? '#09090B' : '#1E293B';
    ctx.fillRect(2, 3, 1, 1);
    ctx.fillRect(5, 3, 1, 1);

    // Mustache
    if (id === 'ravshan' || id === 'eshmat') {
      ctx.fillStyle = '#111827';
      ctx.fillRect(2, 5, 4, 1);
    }
  });
}

function getVoxelTorsoTexture(id: CharacterId): THREE.CanvasTexture {
  return makePixelTexture(8, (ctx) => {
    if (id === 'nosir') {
      const stripes = ['#1D4ED8', '#FACC15', '#F8FAFC', '#0F766E'];
      for (let x = 0; x < 8; x++) {
        ctx.fillStyle = stripes[x % stripes.length];
        ctx.fillRect(x, 0, 1, 8);
      }
      ctx.fillStyle = '#DC2626';
      ctx.fillRect(0, 6, 8, 1);
    } else if (id === 'hanifa') {
      ctx.fillStyle = '#DB2777';
      ctx.fillRect(0, 0, 8, 8);
      ctx.fillStyle = '#FDE047';
      ctx.fillRect(2, 2, 2, 2);
      ctx.fillRect(5, 4, 2, 2);
    } else if (id === 'sardor') {
      ctx.fillStyle = '#F97316';
      ctx.fillRect(0, 0, 8, 8);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(3, 0, 2, 3);
    } else if (id === 'ravshan') {
      ctx.fillStyle = '#1D4ED8';
      ctx.fillRect(0, 0, 8, 8);
      ctx.fillStyle = '#60A5FA';
      ctx.fillRect(2, 3, 4, 4);
    } else if (id === 'alien') {
      ctx.fillStyle = '#CBD5E1';
      ctx.fillRect(0, 0, 8, 8);
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(0, 6, 8, 1);
    } else if (id === 'olima') {
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(0, 0, 8, 8);
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(3, 0, 2, 4);
    } else {
      ctx.fillStyle = '#18181B';
      ctx.fillRect(0, 0, 8, 8);
    }
  });
}

export function createVoxelCharacterRig(id: CharacterId): CharacterRig {
  const group = new THREE.Group();

  const faceTex = getVoxelFaceTexture(id);
  const torsoTex = getVoxelTorsoTexture(id);

  const skinColor = id === 'alien' ? 0x84cc16 : 0xf3c19d;
  const skinMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.75 });
  const faceMat = new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.72 });
  const torsoMat = new THREE.MeshStandardMaterial({ map: torsoTex, roughness: 0.75 });
  const legColor = id === 'sardor' || id === 'ravshan' ? 0x1e40af : id === 'alien' ? 0x64748b : 0x1e293b;
  const legMat = new THREE.MeshStandardMaterial({ color: legColor, roughness: 0.85 });

  // Shadow plane (dummy ref for interface)
  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(1.0, 1.0),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.3, depthWrite: false }),
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.015;
  group.add(shadowPlane);

  // Voxel Legs (y = 0..0.6)
  const legLeftPivot = new THREE.Group();
  legLeftPivot.position.set(-0.15, 0.6, 0);
  const legRightPivot = new THREE.Group();
  legRightPivot.position.set(0.15, 0.6, 0);

  const legGeo = new THREE.BoxGeometry(0.24, 0.6, 0.26);
  [legLeftPivot, legRightPivot].forEach((p) => {
    const m = new THREE.Mesh(legGeo, legMat);
    m.position.y = -0.3;
    m.castShadow = true;
    p.add(m);
    group.add(p);
  });

  // Voxel Torso (y = 0.6..1.35)
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.75, 0.3), torsoMat);
  torso.position.y = 0.975;
  torso.castShadow = true;
  group.add(torso);

  // Voxel Arms
  const armLeftPivot = new THREE.Group();
  armLeftPivot.position.set(-0.4, 1.32, 0);
  const armRightPivot = new THREE.Group();
  armRightPivot.position.set(0.4, 1.32, 0);

  const armGeo = new THREE.BoxGeometry(0.22, 0.68, 0.24);
  [armLeftPivot, armRightPivot].forEach((p) => {
    const m = new THREE.Mesh(armGeo, torsoMat);
    m.position.y = -0.32;
    m.castShadow = true;
    p.add(m);
    group.add(p);
  });

  // Voxel Head (cube with pixel face on +Z)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.66, 0);
  const headMats = [skinMat, skinMat, skinMat, skinMat, faceMat, skinMat];
  const headCube = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.58, 0.58), headMats);
  headCube.castShadow = true;
  headGroup.add(headCube);

  if (id === 'alien') {
    const antMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xfacc15,
      emissiveIntensity: 0.45,
    });
    [-0.16, 0.16].forEach((ax) => {
      const ant = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.22, 0.08), antMat);
      ant.position.set(ax, 0.38, 0);
      headGroup.add(ant);
    });
  }

  // Animated Pixel Mouth & Brows
  const mouth = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.08, 0.04),
    new THREE.MeshBasicMaterial({ color: 0x7f1d1d }),
  );
  mouth.position.set(0, -0.14, 0.295);
  headGroup.add(mouth);

  const browLeft = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.04, 0.04),
    new THREE.MeshBasicMaterial({ color: 0x0f172a }),
  );
  browLeft.position.set(-0.14, 0.12, 0.295);
  headGroup.add(browLeft);

  const browRight = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.04, 0.04),
    new THREE.MeshBasicMaterial({ color: 0x0f172a }),
  );
  browRight.position.set(0.14, 0.12, 0.295);
  headGroup.add(browRight);

  group.add(headGroup);

  const update = (
    time: number,
    delta: number,
    emotion: EmotionType,
    action: ActionType,
    speaking: boolean,
  ) => {
    const dt = Math.min(delta, 0.05);
    const bounce = action === 'celebrate' ? Math.abs(Math.sin(time * 7)) * 0.14 : Math.sin(time * 3) * 0.02;
    group.position.y = bounce;

    mouth.scale.y = speaking ? 0.6 + Math.abs(Math.sin(time * 14)) * 1.4 : emotion === 'surprised' ? 1.5 : 0.4;
    browLeft.rotation.z = emotion === 'angry' ? -0.25 : 0;
    browRight.rotation.z = emotion === 'angry' ? 0.25 : 0;

    let armRZ = 0;
    let armLZ = 0;
    let armRX = 0;
    if (action === 'wave') {
      armRZ = -2.4 + Math.sin(time * 8) * 0.3;
    } else if (action === 'celebrate') {
      armLZ = 2.4 + Math.sin(time * 7) * 0.25;
      armRZ = -2.4 - Math.sin(time * 7) * 0.25;
    } else if (action === 'point' || action === 'hold_sign') {
      armRX = -1.3;
    } else if (speaking) {
      armRX = -0.35 + Math.sin(time * 6) * 0.25;
    }

    armLeftPivot.rotation.z = THREE.MathUtils.damp(armLeftPivot.rotation.z, armLZ, 10, dt);
    armRightPivot.rotation.z = THREE.MathUtils.damp(armRightPivot.rotation.z, armRZ, 10, dt);
    armRightPivot.rotation.x = THREE.MathUtils.damp(armRightPivot.rotation.x, armRX, 10, dt);
    legLeftPivot.rotation.x = action === 'celebrate' ? Math.sin(time * 7) * 0.35 : 0;
    legRightPivot.rotation.x = action === 'celebrate' ? -Math.sin(time * 7) * 0.35 : 0;
  };

  return {
    id,
    group,
    headGroup,
    mouth,
    browLeft,
    browRight,
    armLeftPivot,
    armRightPivot,
    legLeftPivot,
    legRightPivot,
    shadowPlane,
    update,
  };
}

export function createVoxelProp(id: PropId): AnimatedProp {
  const group = new THREE.Group();
  const blockGeo = new THREE.BoxGeometry(0.5, 0.5, 0.5);

  if (id === 'rocket') {
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.7 });
    const redMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.7 });
    const blueMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.7 });

    for (let y = 0; y < 6; y++) {
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(1.1, 0.55, 1.1),
        y === 2 ? blueMat : y === 5 ? redMat : whiteMat,
      );
      m.position.y = 0.28 + y * 0.55;
      m.castShadow = true;
      group.add(m);
    }
    const tip = new THREE.Mesh(blockGeo, redMat);
    tip.position.y = 3.8;
    group.add(tip);
    group.position.set(0, 0, -2.5);
    return { id, group };
  }

  if (id === 'qozon' || id === 'korpacha_tea' || id === 'lagan_osh') {
    const fireMat = new THREE.MeshStandardMaterial({
      color: 0xf97316,
      emissive: 0xea580c,
      emissiveIntensity: 1.1,
    });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.7 });

    const base = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.35, 1.1), fireMat);
    base.position.y = 0.175;
    group.add(base);

    const pot = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.45, 1.3), darkMat);
    pot.position.y = 0.55;
    group.add(pot);

    const rice = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.2, 1.0), goldMat);
    rice.position.y = 0.82;
    group.add(rice);
    group.position.set(0, 0, 1.2);
    return { id, group };
  }

  if (id === 'darvoza') {
    const cyanMat = new THREE.MeshStandardMaterial({ color: 0x06b6d4, roughness: 0.65 });
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.8 });
    for (let y = 0; y < 5; y++) {
      [-1.3, 1.3].forEach((px) => {
        const b = new THREE.Mesh(blockGeo, cyanMat);
        b.position.set(px, 0.25 + y * 0.5, 0);
        b.castShadow = true;
        group.add(b);
      });
    }
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.5, 0.5), cyanMat);
    lintel.position.set(0, 2.75, 0);
    group.add(lintel);

    const door = new THREE.Mesh(new THREE.BoxGeometry(2.0, 2.4, 0.2), woodMat);
    door.position.set(0, 1.2, 0);
    group.add(door);
    group.position.set(0, 0, -1.7);
    return { id, group };
  }

  if (id === 'ufo' || id === 'taxi_ufo') {
    const metalMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.4, metalness: 0.6 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.2 });
    const disk = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.4, 2.4), metalMat);
    disk.position.y = 2.6;
    group.add(disk);
    const top = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.5, 1.1), glassMat);
    top.position.y = 3.05;
    group.add(top);
    group.position.set(0.2, 0.3, -1.3);
    return {
      id,
      group,
      update: (t) => {
        group.position.y = 0.3 + Math.sin(t * 2.5) * 0.15;
      },
    };
  }

  // Fallback voxel tree / block cluster
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.85 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.8 });
  const trunk = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1.4, 0.4), trunkMat);
  trunk.position.set(-1.6, 0.7, -1.2);
  group.add(trunk);
  const crown = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.1, 1.3), leafMat);
  crown.position.set(-1.6, 1.75, -1.2);
  group.add(crown);
  return { id, group };
}

export function createVoxelTerrainGroup(): THREE.Group {
  const terrain = new THREE.Group();
  const topMat = new THREE.MeshStandardMaterial({ map: getVoxelGrassTexture(), roughness: 0.9 });
  const sideMat = new THREE.MeshStandardMaterial({ map: getVoxelDirtSideTexture(), roughness: 0.9 });
  const mats = [sideMat, sideMat, topMat, sideMat, sideMat, sideMat];

  const boxGeo = new THREE.BoxGeometry(1, 1, 1);
  const grid = 13;
  const count = grid * grid;
  const instanced = new THREE.InstancedMesh(boxGeo, mats, count);
  instanced.receiveShadow = true;

  const dummy = new THREE.Object3D();
  let idx = 0;
  for (let gx = -6; gx <= 6; gx++) {
    for (let gz = -6; gz <= 6; gz++) {
      const hOffset = Math.abs(gx) > 4 || gz < -4 ? ((Math.abs(gx + gz) % 2) * 0.5) : 0;
      dummy.position.set(gx, -0.5 + hOffset, gz);
      dummy.updateMatrix();
      instanced.setMatrixAt(idx++, dummy.matrix);
    }
  }
  instanced.computeBoundingSphere();
  terrain.add(instanced);
  return terrain;
}
