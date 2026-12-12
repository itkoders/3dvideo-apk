import * as THREE from 'three';
import { StudioMode } from '../types/story';

export interface StyleWorldDecor {
  group: THREE.Group;
  bgColor: number;
  fogColor: number;
  fogDensity: number;
  keyColor: number;
  keyIntensity: number;
  rimColor: number;
  rimIntensity: number;
  hemiSky: number;
  hemiGround: number;
  update: (time: number) => void;
}

export function createStyleWorldDecor(mode: StudioMode): StyleWorldDecor {
  const group = new THREE.Group();
  const updaters: Array<(t: number) => void> = [];

  if (mode === 'steampunk') {
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.85, roughness: 0.28 });
    const copperMat = new THREE.MeshStandardMaterial({ color: 0xb45309, metalness: 0.8, roughness: 0.35 });

    // Rotating Giant Brass Gears behind characters
    const gearPositions: Array<{ x: number; y: number; z: number; r: number; speed: number }> = [
      { x: -1.8, y: 2.2, z: -2.4, r: 0.9, speed: 0.7 },
      { x: 1.7, y: 1.8, z: -2.6, r: 0.72, speed: -0.95 },
      { x: 0.1, y: 3.1, z: -3.2, r: 1.15, speed: 0.45 },
    ];

    gearPositions.forEach((gp) => {
      const gear = new THREE.Group();
      gear.position.set(gp.x, gp.y, gp.z);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(gp.r, 0.11, 10, 24), brassMat);
      gear.add(ring);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(gp.r * 0.28, gp.r * 0.28, 0.14, 16), copperMat);
      hub.rotation.x = Math.PI / 2;
      gear.add(hub);
      for (let t = 0; t < 12; t++) {
        const ang = (t / 12) * Math.PI * 2;
        const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.24, 0.14), brassMat);
        tooth.position.set(Math.cos(ang) * (gp.r + 0.12), Math.sin(ang) * (gp.r + 0.12), 0);
        tooth.rotation.z = ang + Math.PI / 2;
        gear.add(tooth);
      }
      group.add(gear);
      updaters.push((time) => {
        gear.rotation.z = time * gp.speed;
      });
    });

    // Copper steam pipes
    [-2.1, 2.1].forEach((px) => {
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 4.5, 12), copperMat);
      pipe.position.set(px, 2.2, -1.8);
      group.add(pipe);
    });

    return {
      group,
      bgColor: 0x1c120a,
      fogColor: 0x26180d,
      fogDensity: 0.036,
      keyColor: 0xffd28a,
      keyIntensity: 1.75,
      rimColor: 0xf97316,
      rimIntensity: 0.9,
      hemiSky: 0xfef3c7,
      hemiGround: 0x451a03,
      update: (t) => updaters.forEach((fn) => fn(t)),
    };
  }

  if (mode === 'gothic') {
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.9, metalness: 0.08 });
    const spireMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.82 });

    // Gothic pointed pillars + iron spires
    [-2.2, 2.2].forEach((px) => {
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 4.4, 8), stoneMat);
      pillar.position.set(px, 2.2, -2.0);
      group.add(pillar);

      const spire = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.1, 6), spireMat);
      spire.position.set(px, 4.9, -2.0);
      group.add(spire);
    });

    // Glowing Full Moon behind gothic arch
    const moon = new THREE.Mesh(
      new THREE.CircleGeometry(1.15, 32),
      new THREE.MeshBasicMaterial({ color: 0xe0e7ff }),
    );
    moon.position.set(0, 3.2, -5.5);
    group.add(moon);

    // Floating candle flames
    const candleFlameMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });
    [-1.45, 1.45].forEach((cx, idx) => {
      const flame = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), candleFlameMat);
      flame.scale.set(0.7, 1.5, 0.7);
      flame.position.set(cx, 1.4, -0.8);
      group.add(flame);
      updaters.push((t) => {
        flame.position.y = 1.4 + Math.sin(t * 2.5 + idx) * 0.08;
        flame.scale.y = 1.4 + Math.sin(t * 14 + idx) * 0.25;
      });
    });

    return {
      group,
      bgColor: 0x070a14,
      fogColor: 0x0c1122,
      fogDensity: 0.045,
      keyColor: 0xc7d2fe,
      keyIntensity: 1.35,
      rimColor: 0xe11d48,
      rimIntensity: 0.85,
      hemiSky: 0x818cf8,
      hemiGround: 0x1e1b4b,
      update: (t) => updaters.forEach((fn) => fn(t)),
    };
  }

  if (mode === 'fantasy') {
    const crystalMat = new THREE.MeshPhysicalMaterial({
      color: 0xa855f7,
      emissive: 0x6b21a8,
      emissiveIntensity: 0.55,
      roughness: 0.12,
      metalness: 0.15,
      clearcoat: 1.0,
    });
    const cyanCrystalMat = new THREE.MeshPhysicalMaterial({
      color: 0x22d3ee,
      emissive: 0x0891b2,
      emissiveIntensity: 0.5,
      roughness: 0.14,
      clearcoat: 1.0,
    });

    [
      { x: -1.9, h: 1.9, z: -1.8, m: crystalMat },
      { x: 1.95, h: 2.2, z: -1.9, m: cyanCrystalMat },
      { x: -1.2, h: 1.2, z: -2.4, m: cyanCrystalMat },
      { x: 1.15, h: 1.35, z: -2.5, m: crystalMat },
    ].forEach((c, idx) => {
      const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.35, 0), c.m);
      shard.scale.set(0.85, c.h, 0.85);
      shard.position.set(c.x, c.h * 0.45, c.z);
      shard.rotation.z = idx % 2 === 0 ? 0.12 : -0.14;
      group.add(shard);
    });

    // Floating Mana Orbs
    for (let i = 0; i < 12; i++) {
      const orb = new THREE.Mesh(
        new THREE.SphereGeometry(0.055, 10, 8),
        new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xf0abfc : 0x67e8f9 }),
      );
      const bx = Math.sin(i * 2.1) * 2.1;
      const by = 0.8 + (i % 4) * 0.75;
      const bz = -0.6 - (i % 3) * 0.9;
      orb.position.set(bx, by, bz);
      group.add(orb);
      updaters.push((t) => {
        orb.position.y = by + Math.sin(t * 2.2 + i) * 0.25;
        orb.position.x = bx + Math.cos(t * 1.4 + i) * 0.15;
      });
    }

    return {
      group,
      bgColor: 0x130824,
      fogColor: 0x1d0e36,
      fogDensity: 0.03,
      keyColor: 0xf5d0fe,
      keyIntensity: 1.6,
      rimColor: 0x22d3ee,
      rimIntensity: 0.95,
      hemiSky: 0xd8b4fe,
      hemiGround: 0x3b0764,
      update: (t) => updaters.forEach((fn) => fn(t)),
    };
  }

  if (mode === 'historical') {
    const terracottaMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.82 });
    const turquoiseDomeMat = new THREE.MeshStandardMaterial({
      color: 0x0d9488,
      roughness: 0.28,
      metalness: 0.2,
    });
    const sandMat = new THREE.MeshStandardMaterial({ color: 0xe7c697, roughness: 0.92 });

    // Registon-inspired twin minarets + central turquoise dome in background
    [-1.95, 1.95].forEach((mx) => {
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.34, 3.6, 16), terracottaMat);
      tower.position.set(mx, 1.8, -3.2);
      group.add(tower);

      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 12), turquoiseDomeMat);
      cap.position.set(mx, 3.65, -3.2);
      group.add(cap);
    });

    const mainDome = new THREE.Mesh(new THREE.SphereGeometry(0.85, 24, 18), turquoiseDomeMat);
    mainDome.scale.set(1, 1.15, 1);
    mainDome.position.set(0, 2.75, -4.4);
    group.add(mainDome);

    const archBase = new THREE.Mesh(new THREE.BoxGeometry(2.8, 2.4, 0.6), sandMat);
    archBase.position.set(0, 1.2, -4.4);
    group.add(archBase);

    return {
      group,
      bgColor: 0x3b2210,
      fogColor: 0x5c3619,
      fogDensity: 0.025,
      keyColor: 0xfde68a,
      keyIntensity: 1.85,
      rimColor: 0x14b8a6,
      rimIntensity: 0.7,
      hemiSky: 0xfef08a,
      hemiGround: 0x92400e,
      update: () => {},
    };
  }

  if (mode === 'diorama' || mode === 'miniature_world') {
    // Circular polished wood & brass tabletop diorama plinth
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.45, metalness: 0.08 });
    const brassRimMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.25, metalness: 0.85 });

    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.6, 0.36, 48), woodMat);
    plinth.position.y = -0.18;
    plinth.receiveShadow = true;
    group.add(plinth);

    const rim = new THREE.Mesh(new THREE.TorusGeometry(3.45, 0.06, 12, 48), brassRimMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.01;
    group.add(rim);

    // Cute miniature trees around edge
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.75 });
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x713f12, roughness: 0.9 });
    [
      { x: -2.4, z: -1.4, s: 0.85 },
      { x: 2.35, z: -1.3, s: 1.0 },
      { x: -2.1, z: 1.1, s: 0.7 },
    ].forEach((tr) => {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.08 * tr.s, 0.1 * tr.s, 0.45 * tr.s, 8), trunkMat);
      trunk.position.set(tr.x, 0.22 * tr.s, tr.z);
      group.add(trunk);
      const crown = new THREE.Mesh(new THREE.ConeGeometry(0.36 * tr.s, 0.75 * tr.s, 10), leafMat);
      crown.position.set(tr.x, 0.68 * tr.s, tr.z);
      group.add(crown);
    });

    return {
      group,
      bgColor: mode === 'miniature_world' ? 0x16241f : 0x1e1b18,
      fogColor: mode === 'miniature_world' ? 0x16241f : 0x1e1b18,
      fogDensity: 0.022,
      keyColor: 0xfff7ed,
      keyIntensity: 1.9,
      rimColor: 0x34d399,
      rimIntensity: 0.75,
      hemiSky: 0xfef3c7,
      hemiGround: 0x451a03,
      update: () => {},
    };
  }

  if (mode === 'abstract_3d') {
    const chromeMat = new THREE.MeshPhysicalMaterial({
      color: 0xe2e8f0,
      metalness: 0.95,
      roughness: 0.08,
      clearcoat: 1.0,
    });
    const neonRingMat = new THREE.MeshStandardMaterial({
      color: 0xa855f7,
      emissive: 0x7c3aed,
      emissiveIntensity: 0.85,
      roughness: 0.2,
    });

    const ring1 = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.07, 16, 48), neonRingMat);
    ring1.position.set(0, 2.0, -2.5);
    group.add(ring1);

    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.06, 16, 48), chromeMat);
    ring2.position.set(0, 2.0, -2.5);
    group.add(ring2);

    const icosa = new THREE.Mesh(new THREE.IcosahedronGeometry(0.45, 0), chromeMat);
    icosa.position.set(-1.7, 2.7, -1.6);
    group.add(icosa);

    const torusKnot = new THREE.Mesh(new THREE.TorusKnotGeometry(0.32, 0.09, 64, 12), neonRingMat);
    torusKnot.position.set(1.75, 2.65, -1.7);
    group.add(torusKnot);

    updaters.push((t) => {
      ring1.rotation.x = t * 0.45;
      ring1.rotation.y = t * 0.35;
      ring2.rotation.y = -t * 0.55;
      ring2.rotation.z = t * 0.25;
      icosa.rotation.y = t * 0.8;
      icosa.position.y = 2.7 + Math.sin(t * 2) * 0.18;
      torusKnot.rotation.x = t * 0.7;
      torusKnot.position.y = 2.65 + Math.cos(t * 2.1) * 0.18;
    });

    return {
      group,
      bgColor: 0x090517,
      fogColor: 0x0d0721,
      fogDensity: 0.02,
      keyColor: 0xf0abfc,
      keyIntensity: 1.8,
      rimColor: 0x38bdf8,
      rimIntensity: 1.15,
      hemiSky: 0xc084fc,
      hemiGround: 0x1e1b4b,
      update: (t) => updaters.forEach((fn) => fn(t)),
    };
  }

  // Default / Realistic CGI / Photorealistic 3D / Hyperrealism / Stop Motion
  const isReal =
    mode === 'realistic_cgi' || mode === 'photorealistic_3d' || mode === 'hyperrealism';

  return {
    group,
    bgColor: mode === 'hyperrealism' ? 0x080c14 : isReal ? 0x0e1522 : 0x1b0e08,
    fogColor: mode === 'hyperrealism' ? 0x0c121e : isReal ? 0x141d2e : 0x28130a,
    fogDensity: mode === 'hyperrealism' ? 0.022 : 0.03,
    keyColor: isReal ? 0xfff7e6 : 0xfff1d6,
    keyIntensity: mode === 'hyperrealism' ? 1.95 : isReal ? 1.78 : 1.55,
    rimColor: mode === 'hyperrealism' ? 0x60a5fa : 0x38bdf8,
    rimIntensity: isReal ? 0.92 : 0.65,
    hemiSky: isReal ? 0xe0f2fe : 0xfde68a,
    hemiGround: isReal ? 0x334155 : 0x7c2d12,
    update: () => {},
  };
}
