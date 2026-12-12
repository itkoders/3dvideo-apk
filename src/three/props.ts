import * as THREE from 'three';
import { PropId } from '../types/story';
import {
  getDarvozaTileTexture,
  getDarvozaWoodTexture,
  getKorpachaTexture,
  getOshTexture,
} from './textures';

export interface AnimatedProp {
  id: PropId;
  group: THREE.Group;
  update?: (time: number) => void;
}

export function createProp(id: PropId): AnimatedProp {
  const group = new THREE.Group();

  if (id === 'rocket') {
    const hullPoints = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.75, 0.05),
      new THREE.Vector2(0.95, 1.1),
      new THREE.Vector2(0.9, 2.3),
      new THREE.Vector2(0.55, 3.2),
      new THREE.Vector2(0.0, 3.8),
    ];
    const hullGeo = new THREE.LatheGeometry(hullPoints, 28);
    const hullMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35, metalness: 0.2 });
    const hull = new THREE.Mesh(hullGeo, hullMat);
    hull.castShadow = true;
    hull.receiveShadow = true;
    group.add(hull);

    // Nose cone cap
    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(0.42, 0.72, 24),
      new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.38, metalness: 0.15 }),
    );
    cone.position.y = 3.5;
    group.add(cone);

    // Uzbek blue-gold ornament band
    const band = new THREE.Mesh(
      new THREE.CylinderGeometry(0.96, 0.96, 0.28, 28),
      new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.45, metalness: 0.25 }),
    );
    band.position.y = 1.45;
    group.add(band);

    const goldRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.97, 0.04, 10, 28),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.25, metalness: 0.8 }),
    );
    goldRing.rotation.x = Math.PI / 2;
    goldRing.position.y = 1.6;
    group.add(goldRing);

    // Porthole window
    const frame = new THREE.Mesh(
      new THREE.TorusGeometry(0.28, 0.055, 10, 24),
      new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.3, metalness: 0.5 }),
    );
    frame.position.set(0, 2.25, 0.85);
    group.add(frame);

    const glass = new THREE.Mesh(
      new THREE.SphereGeometry(0.25, 16, 12),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.08, metalness: 0.85 }),
    );
    glass.scale.z = 0.4;
    glass.position.set(0, 2.25, 0.82);
    group.add(glass);

    // 3 Rocket fins
    const finMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45, metalness: 0.2 });
    for (let i = 0; i < 3; i++) {
      const ang = (i * Math.PI * 2) / 3 + Math.PI / 6;
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.9, 0.65), finMat);
      fin.position.set(Math.sin(ang) * 0.95, 0.45, Math.cos(ang) * 0.95);
      fin.rotation.y = ang;
      fin.castShadow = true;
      group.add(fin);
    }
    group.position.set(0, 0, -2.5);
    return { id, group };
  }

  if (id === 'qozon') {
    const bowl = new THREE.Mesh(
      new THREE.SphereGeometry(0.68, 24, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.72, metalness: 0.55, side: THREE.DoubleSide }),
    );
    bowl.position.y = 0.66;
    bowl.castShadow = true;
    group.add(bowl);

    // Rim
    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(0.68, 0.045, 10, 28),
      new THREE.MeshStandardMaterial({ color: 0x27272a, roughness: 0.6, metalness: 0.6 }),
    );
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.66;
    group.add(rim);

    // Plov inside qozon
    const osh = new THREE.Mesh(
      new THREE.CircleGeometry(0.62, 24),
      new THREE.MeshStandardMaterial({ map: getOshTexture(), roughness: 0.65 }),
    );
    osh.rotation.x = -Math.PI / 2;
    osh.position.y = 0.61;
    group.add(osh);

    // Fire ring stones & embers
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 });
    for (let i = 0; i < 8; i++) {
      const ang = (i * Math.PI * 2) / 8;
      const stone = new THREE.Mesh(new THREE.DodecahedronGeometry(0.14, 0), stoneMat);
      stone.position.set(Math.cos(ang) * 0.52, 0.1, Math.sin(ang) * 0.52);
      group.add(stone);
    }

    const ember = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 12, 10),
      new THREE.MeshStandardMaterial({
        color: 0xf97316,
        emissive: 0xea580c,
        emissiveIntensity: 1.4,
        roughness: 0.3,
      }),
    );
    ember.scale.y = 0.45;
    ember.position.y = 0.08;
    group.add(ember);

    group.position.set(0.2, 0, 1.3);
    return {
      id,
      group,
      update: (t) => {
        ember.scale.setScalar(1 + Math.sin(t * 9) * 0.08);
        ember.scale.y = 0.45;
      },
    };
  }

  if (id === 'suitcase') {
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(0.75, 0.52, 0.32),
      new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.62, metalness: 0.08 }),
    );
    body.position.y = 0.26;
    body.castShadow = true;
    group.add(body);

    const handle = new THREE.Mesh(
      new THREE.TorusGeometry(0.12, 0.025, 8, 16, Math.PI),
      new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.6 }),
    );
    handle.position.y = 0.52;
    group.add(handle);
    group.position.set(1.35, 0, 1.15);
    group.rotation.y = -0.35;
    return { id, group };
  }

  if (id === 'korpacha_tea') {
    const mat = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 0.08, 2.2),
      new THREE.MeshStandardMaterial({ map: getKorpachaTexture(), roughness: 0.85 }),
    );
    mat.position.y = 0.04;
    mat.receiveShadow = true;
    group.add(mat);

    // Xontaxta low table
    const tableTop = new THREE.Mesh(
      new THREE.BoxGeometry(1.3, 0.06, 0.9),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.65 }),
    );
    tableTop.position.set(0, 0.34, 0.2);
    tableTop.castShadow = true;
    group.add(tableTop);

    // Choynak teapot
    const potBody = new THREE.Mesh(
      new THREE.SphereGeometry(0.15, 16, 12),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25, metalness: 0.05 }),
    );
    potBody.position.set(0, 0.49, 0.2);
    group.add(potBody);

    const potLid = new THREE.Mesh(
      new THREE.SphereGeometry(0.05, 10, 8),
      new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.25 }),
    );
    potLid.position.set(0, 0.64, 0.2);
    group.add(potLid);

    group.position.set(0, 0, 0.95);
    return { id, group };
  }

  if (id === 'lagan_osh') {
    const plate = new THREE.Mesh(
      new THREE.CylinderGeometry(0.55, 0.38, 0.1, 24),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.22, metalness: 0.05 }),
    );
    plate.position.y = 0.42;
    plate.castShadow = true;
    group.add(plate);

    const oshMound = new THREE.Mesh(
      new THREE.SphereGeometry(0.46, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshStandardMaterial({ map: getOshTexture(), roughness: 0.68 }),
    );
    oshMound.scale.y = 0.55;
    oshMound.position.y = 0.45;
    group.add(oshMound);

    const stand = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.28, 0.38, 16),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.7 }),
    );
    stand.position.y = 0.19;
    group.add(stand);

    group.position.set(0, 0, 1.05);
    return { id, group };
  }

  if (id === 'darvoza') {
    const tileMat = new THREE.MeshStandardMaterial({ map: getDarvozaTileTexture(), roughness: 0.32, metalness: 0.15 });
    const woodMat = new THREE.MeshStandardMaterial({ map: getDarvozaWoodTexture(), roughness: 0.62, metalness: 0.05 });
    const domeMat = new THREE.MeshStandardMaterial({ color: 0x06b6d4, roughness: 0.25, metalness: 0.25 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.22, metalness: 0.85 });

    // Two flanking pillars
    [-1.45, 1.45].forEach((px) => {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.62, 3.1, 0.62), tileMat);
      pillar.position.set(px, 1.55, 0);
      pillar.castShadow = true;
      group.add(pillar);

      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.36, 18, 14), domeMat);
      dome.position.set(px, 3.25, 0);
      group.add(dome);

      const spire = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.35, 10), goldMat);
      spire.position.set(px, 3.72, 0);
      group.add(spire);
    });

    // Two tall carved doors
    [-0.56, 0.56].forEach((dx) => {
      const door = new THREE.Mesh(new THREE.BoxGeometry(1.08, 2.7, 0.16), woodMat);
      door.position.set(dx, 1.35, 0);
      door.castShadow = true;
      group.add(door);
    });

    // Top arch beam
    const header = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.45, 0.55), tileMat);
    header.position.set(0, 2.85, 0);
    group.add(header);

    const arch = new THREE.Mesh(
      new THREE.TorusGeometry(0.65, 0.1, 10, 24, Math.PI),
      goldMat,
    );
    arch.position.set(0, 3.05, 0);
    group.add(arch);

    group.position.set(0, 0, -1.7);
    return { id, group };
  }

  if (id === 'ufo' || id === 'taxi_ufo') {
    const saucerMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.22, metalness: 0.85 });
    const saucer = new THREE.Mesh(new THREE.SphereGeometry(1.55, 28, 16), saucerMat);
    saucer.scale.set(1, 0.22, 1);
    saucer.position.y = 2.65;
    saucer.castShadow = true;
    group.add(saucer);

    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.68, 22, 14, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.12, metalness: 0.35 }),
    );
    dome.position.y = 2.86;
    group.add(dome);

    // Rim lights
    for (let i = 0; i < 10; i++) {
      const ang = (i * Math.PI * 2) / 10;
      const bulb = new THREE.Mesh(
        new THREE.SphereGeometry(0.08, 10, 8),
        new THREE.MeshStandardMaterial({
          color: i % 2 === 0 ? 0x67e8f9 : 0xfef08a,
          emissive: i % 2 === 0 ? 0x22d3ee : 0xfacc15,
          emissiveIntensity: 1.2,
        }),
      );
      bulb.position.set(Math.cos(ang) * 1.38, 2.62, Math.sin(ang) * 1.38);
      group.add(bulb);
    }

    if (id === 'ufo') {
      // Translucent tractor beam cone
      const beam = new THREE.Mesh(
        new THREE.ConeGeometry(1.45, 2.7, 24, 1, true),
        new THREE.MeshBasicMaterial({
          color: 0xfef08a,
          transparent: true,
          opacity: 0.16,
          depthWrite: false,
          side: THREE.DoubleSide,
        }),
      );
      beam.position.y = 1.35;
      group.add(beam);
    } else {
      // TAKSI yellow roof sign
      const taxiCanvas = document.createElement('canvas');
      taxiCanvas.width = 256;
      taxiCanvas.height = 96;
      const tctx = taxiCanvas.getContext('2d')!;
      tctx.fillStyle = '#FACC15';
      tctx.fillRect(0, 0, 256, 96);
      tctx.fillStyle = '#111827';
      tctx.font = 'bold 50px sans-serif';
      tctx.textAlign = 'center';
      tctx.textBaseline = 'middle';
      tctx.fillText('TAKSI', 128, 48);
      const tex = new THREE.CanvasTexture(taxiCanvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      const sign = new THREE.Mesh(
        new THREE.BoxGeometry(0.85, 0.3, 0.32),
        new THREE.MeshStandardMaterial({ map: tex, roughness: 0.4 }),
      );
      sign.position.set(0, 3.6, 0);
      group.add(sign);
      group.position.set(0.7, -1.6, -1.35);
    }

    if (id === 'ufo') {
      group.position.set(0.3, 0.55, -1.2);
    }

    const baseY = group.position.y;
    return {
      id,
      group,
      update: (t) => {
        group.position.y = baseY + Math.sin(t * 2.2) * 0.12;
        group.rotation.y = t * 0.35;
      },
    };
  }

  if (id === 'garden_crops') {
    const soilMat = new THREE.MeshStandardMaterial({ color: 0x5c2d16, roughness: 0.92 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.65 });
    const melonMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.48 });

    for (let row = -1; row <= 1; row++) {
      const ridge = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.14, 0.35), soilMat);
      ridge.position.set(0, 0.07, row * 0.75 + 0.5);
      ridge.receiveShadow = true;
      group.add(ridge);

      for (let col = -2; col <= 2; col++) {
        const plant = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.25, 6), leafMat);
        plant.position.set(col * 0.65, 0.24, row * 0.75 + 0.5);
        group.add(plant);
      }
    }

    const melon = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 10), melonMat);
    melon.scale.set(1.3, 0.95, 0.95);
    melon.position.set(0.9, 0.22, 1.25);
    group.add(melon);
    return { id, group };
  }

  if (id === 'holo_board') {
    // Desk in front of Olima + glowing holographic screen behind
    const desk = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 0.75, 0.95),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.35 }),
    );
    desk.position.set(0, 0.375, 1.05);
    desk.receiveShadow = true;
    group.add(desk);

    const mug = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.08, 0.18, 14),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25 }),
    );
    mug.position.set(-0.75, 0.84, 0.95);
    group.add(mug);

    const panel = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 1.45, 0.06),
      new THREE.MeshStandardMaterial({
        color: 0x0f172a,
        emissive: 0x1e3a8a,
        emissiveIntensity: 0.45,
        roughness: 0.2,
        metalness: 0.4,
      }),
    );
    panel.position.set(0, 2.35, -1.2);
    group.add(panel);
    return { id, group };
  }

  // wedding_karnay
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.2, metalness: 0.88 });
  [-1.2, 1.2].forEach((kx, idx) => {
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.24, 1.35, 18, 1, true), goldMat);
    horn.position.set(kx, 1.65, 0.65);
    horn.rotation.z = idx === 0 ? -0.85 : 0.85;
    horn.rotation.x = 0.25;
    group.add(horn);
  });

  // Floating colorful confetti
  const confettiColors = [0xf43f5e, 0xfacc15, 0x38bdf8, 0x4ade80];
  const confettiGroup = new THREE.Group();
  for (let i = 0; i < 24; i++) {
    const c = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.08, 0.015),
      new THREE.MeshStandardMaterial({ color: confettiColors[i % confettiColors.length], roughness: 0.4 }),
    );
    c.position.set(
      ((i % 6) - 2.5) * 0.65,
      1.6 + ((i * 7) % 5) * 0.38,
      -0.6 + ((i * 3) % 4) * 0.45,
    );
    confettiGroup.add(c);
  }
  group.add(confettiGroup);

  return {
    id,
    group,
    update: (t) => {
      confettiGroup.children.forEach((child, i) => {
        child.rotation.x = t * 2.5 + i;
        child.rotation.y = t * 1.8 + i;
        child.position.y = 1.4 + ((t * 0.6 + i * 0.2) % 2.1);
      });
    },
  };
}
