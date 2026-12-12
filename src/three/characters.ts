import * as THREE from 'three';
import { ActionType, CharacterId, EmotionType } from '../types/story';
import {
  getChoponTexture,
  getDoppiTexture,
  getNewspaperTexture,
  getRomolTexture,
  getXonatlasTexture,
} from './textures';

export interface CharacterRig {
  id: CharacterId;
  group: THREE.Group;
  headGroup: THREE.Group;
  mouth: THREE.Mesh;
  browLeft: THREE.Mesh;
  browRight: THREE.Mesh;
  armLeftPivot: THREE.Group;
  armRightPivot: THREE.Group;
  legLeftPivot: THREE.Group;
  legRightPivot: THREE.Group;
  shadowPlane: THREE.Mesh;
  update: (
    time: number,
    delta: number,
    emotion: EmotionType,
    action: ActionType,
    speaking: boolean,
  ) => void;
}

const SCLERA_MAT = new THREE.MeshPhysicalMaterial({
  color: 0xfefefe,
  roughness: 0.14,
  metalness: 0.0,
  clearcoat: 1.0,
  clearcoatRoughness: 0.06,
});

const PUPIL_MAT = new THREE.MeshBasicMaterial({ color: 0x050811 });
const EYE_GLINT_MAT = new THREE.MeshBasicMaterial({ color: 0xffffff });

const MOUTH_DARK_MAT = new THREE.MeshStandardMaterial({
  color: 0x6b141a,
  roughness: 0.42,
  metalness: 0.0,
});

const TEETH_MAT = new THREE.MeshStandardMaterial({
  color: 0xf8fafc,
  roughness: 0.22,
  metalness: 0.05,
});

const TONGUE_MAT = new THREE.MeshStandardMaterial({
  color: 0xf43f5e,
  roughness: 0.55,
});

const HAIR_DARK_MAT = new THREE.MeshStandardMaterial({
  color: 0x1e293b,
  roughness: 0.72,
  metalness: 0.02,
});

const HAIR_WHITE_MAT = new THREE.MeshStandardMaterial({
  color: 0xf1f5f9,
  roughness: 0.75,
  metalness: 0.02,
});

const GOLD_MAT = new THREE.MeshStandardMaterial({
  color: 0xfacc15,
  roughness: 0.25,
  metalness: 0.8,
});

const IRIS_COLORS: Record<CharacterId, number> = {
  nosir: 0x451a03,
  hanifa: 0x3b2314,
  sardor: 0x1e3a8a,
  ravshan: 0x365314,
  eshmat: 0x1f2937,
  alien: 0x0ea5e9,
  olima: 0x0f766e,
};

let sharedContactShadowTex: THREE.CanvasTexture | null = null;
function getContactShadowTexture(): THREE.CanvasTexture {
  if (sharedContactShadowTex) return sharedContactShadowTex;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
  grad.addColorStop(0, 'rgba(0,0,0,0.55)');
  grad.addColorStop(0.65, 'rgba(0,0,0,0.22)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  sharedContactShadowTex = tex;
  return tex;
}

let sharedSkinBumpTex: THREE.CanvasTexture | null = null;
function getMicroSkinBumpTexture(): THREE.CanvasTexture {
  if (sharedSkinBumpTex) return sharedSkinBumpTex;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 1600; i++) {
    const x = (Math.sin(i * 19.37) * 0.5 + 0.5) * 128;
    const y = (Math.cos(i * 43.13) * 0.5 + 0.5) * 128;
    const v = 112 + (i % 32);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(x, y, 1.5, 1.5);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  sharedSkinBumpTex = tex;
  return tex;
}

export function createCharacterRig(
  id: CharacterId,
  options?: { realistic?: boolean; stopMotion?: boolean },
): CharacterRig {
  const isRealistic = Boolean(options?.realistic);
  const isStopMotion = Boolean(options?.stopMotion);
  const group = new THREE.Group();

  const skinMat =
    id === 'alien'
      ? new THREE.MeshPhysicalMaterial({
          color: 0xa3e635,
          roughness: isRealistic ? 0.36 : 0.48,
          metalness: 0.04,
          sheen: isRealistic ? 0.45 : 0.1,
          sheenColor: new THREE.Color(0xd9f99d),
          bumpMap: getMicroSkinBumpTexture(),
          bumpScale: isRealistic ? 0.008 : 0.003,
        })
      : new THREE.MeshPhysicalMaterial({
          color: 0xf4be94,
          roughness: isStopMotion ? 0.72 : isRealistic ? 0.46 : 0.56,
          metalness: 0.01,
          sheen: isRealistic ? 0.55 : 0.15,
          sheenColor: new THREE.Color(0xfca5a5),
          sheenRoughness: 0.65,
          bumpMap: getMicroSkinBumpTexture(),
          bumpScale: isStopMotion ? 0.012 : isRealistic ? 0.007 : 0.002,
        });

  // Grounding contact shadow at y = 0.015
  const shadowGeo = new THREE.PlaneGeometry(1.18, 1.18);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: getContactShadowTexture(),
    transparent: true,
    depthWrite: false,
    opacity: 0.85,
  });
  const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.015;
  group.add(shadowPlane);

  let torsoMat: THREE.MeshStandardMaterial;
  let pantsMat: THREE.MeshStandardMaterial;
  let sleeveMat: THREE.MeshStandardMaterial;

  if (id === 'nosir') {
    torsoMat = new THREE.MeshStandardMaterial({
      map: getChoponTexture(),
      roughness: isRealistic ? 0.68 : 0.78,
      metalness: 0.03,
    });
    sleeveMat = torsoMat;
    pantsMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 });
  } else if (id === 'hanifa') {
    torsoMat = new THREE.MeshStandardMaterial({
      map: getXonatlasTexture(),
      roughness: isRealistic ? 0.36 : 0.48,
      metalness: 0.1,
    });
    sleeveMat = torsoMat;
    pantsMat = new THREE.MeshStandardMaterial({ color: 0xbe185d, roughness: 0.65 });
  } else if (id === 'sardor') {
    torsoMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.68, metalness: 0.04 });
    sleeveMat = torsoMat;
    pantsMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.78 });
  } else if (id === 'ravshan') {
    torsoMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.72, metalness: 0.06 });
    sleeveMat = torsoMat;
    pantsMat = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.82 });
  } else if (id === 'eshmat') {
    torsoMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.32, metalness: 0.22 });
    sleeveMat = torsoMat;
    pantsMat = new THREE.MeshStandardMaterial({ color: 0x27272a, roughness: 0.7 });
  } else if (id === 'alien') {
    torsoMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.22, metalness: 0.82 });
    sleeveMat = torsoMat;
    pantsMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.25, metalness: 0.78 });
  } else {
    torsoMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.56, metalness: 0.06 });
    sleeveMat = torsoMat;
    pantsMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.75 });
  }

  // Legs
  const legLeftPivot = new THREE.Group();
  legLeftPivot.position.set(-0.16, 0.52, 0);
  const legRightPivot = new THREE.Group();
  legRightPivot.position.set(0.16, 0.52, 0);

  const legGeo = new THREE.CapsuleGeometry(0.11, 0.26, 8, 16);
  const shoeGeo = new THREE.SphereGeometry(0.135, 16, 12);
  const shoeMat = new THREE.MeshStandardMaterial({
    color: id === 'alien' ? 0x64748b : 0x111827,
    roughness: id === 'alien' ? 0.25 : 0.42,
    metalness: id === 'alien' ? 0.65 : 0.12,
  });

  [legLeftPivot, legRightPivot].forEach((pivot) => {
    const legMesh = new THREE.Mesh(legGeo, pantsMat);
    legMesh.position.y = -0.22;
    legMesh.castShadow = true;
    pivot.add(legMesh);

    const shoe = new THREE.Mesh(shoeGeo, shoeMat);
    shoe.scale.set(0.95, 0.68, 1.35);
    shoe.position.set(0, -0.43, 0.05);
    shoe.castShadow = true;
    pivot.add(shoe);

    group.add(pivot);
  });

  // Torso
  const torsoGroup = new THREE.Group();
  torsoGroup.position.y = 0.92;

  if (id === 'hanifa') {
    const dressGeo = new THREE.CylinderGeometry(0.32, 0.48, 0.88, 28);
    const dress = new THREE.Mesh(dressGeo, torsoMat);
    dress.position.y = -0.02;
    dress.castShadow = true;
    dress.receiveShadow = true;
    torsoGroup.add(dress);
  } else {
    const torsoGeo = new THREE.CapsuleGeometry(0.34, 0.42, 14, 24);
    const torso = new THREE.Mesh(torsoGeo, torsoMat);
    torso.scale.set(1.05, 1.0, 0.86);
    torso.castShadow = true;
    torso.receiveShadow = true;
    torsoGroup.add(torso);
  }

  if (id === 'nosir') {
    const sash = new THREE.Mesh(
      new THREE.TorusGeometry(0.33, 0.06, 10, 24),
      new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.65 }),
    );
    sash.rotation.x = Math.PI / 2;
    sash.position.y = -0.14;
    torsoGroup.add(sash);
  } else if (id === 'sardor') {
    const hoodRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.24, 0.06, 10, 24),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.65 }),
    );
    hoodRing.rotation.x = Math.PI / 2 - 0.15;
    hoodRing.position.set(0, 0.36, 0.02);
    torsoGroup.add(hoodRing);

    const stringGeo = new THREE.CylinderGeometry(0.018, 0.018, 0.22, 8);
    const strMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 });
    [-0.08, 0.08].forEach((sx) => {
      const s = new THREE.Mesh(stringGeo, strMat);
      s.position.set(sx, 0.2, 0.31);
      torsoGroup.add(s);
    });
  } else if (id === 'alien') {
    const belt = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.045, 10, 24), GOLD_MAT);
    belt.rotation.x = Math.PI / 2;
    belt.position.y = -0.15;
    torsoGroup.add(belt);
  } else if (id === 'olima') {
    const inner = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.1, 0.34, 16),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.7 }),
    );
    inner.position.set(0, 0.22, 0.21);
    torsoGroup.add(inner);
  }

  group.add(torsoGroup);

  // Arms
  const armLeftPivot = new THREE.Group();
  armLeftPivot.position.set(-0.42, 1.24, 0);
  const armRightPivot = new THREE.Group();
  armRightPivot.position.set(0.42, 1.24, 0);

  const armGeo = new THREE.CapsuleGeometry(0.1, 0.36, 8, 16);
  const handGeo = new THREE.SphereGeometry(0.115, 14, 12);

  [
    { pivot: armLeftPivot, side: -1 },
    { pivot: armRightPivot, side: 1 },
  ].forEach(({ pivot, side }) => {
    const arm = new THREE.Mesh(armGeo, sleeveMat);
    arm.position.y = -0.22;
    arm.castShadow = true;
    pivot.add(arm);

    const hand = new THREE.Mesh(handGeo, skinMat);
    hand.position.y = -0.45;
    hand.castShadow = true;
    pivot.add(hand);

    if (id === 'hanifa') {
      const bangle = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.022, 8, 18), GOLD_MAT);
      bangle.rotation.x = Math.PI / 2;
      bangle.position.y = -0.36;
      pivot.add(bangle);
    }

    if (side === 1 && id === 'ravshan') {
      const handle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.022, 0.022, 0.18, 8),
        new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.7 }),
      );
      handle.position.set(0, -0.48, 0.14);
      handle.rotation.x = Math.PI / 2;
      pivot.add(handle);

      const blade = new THREE.Mesh(
        new THREE.ConeGeometry(0.11, 0.24, 3),
        new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.85, roughness: 0.2 }),
      );
      blade.position.set(0, -0.44, 0.32);
      blade.rotation.x = Math.PI / 2;
      pivot.add(blade);
    } else if (side === 1 && id === 'nosir') {
      const rod = new THREE.Mesh(
        new THREE.CylinderGeometry(0.018, 0.018, 0.52, 8),
        new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.7, roughness: 0.3 }),
      );
      rod.position.set(0.04, -0.32, 0.16);
      rod.rotation.x = -0.35;
      pivot.add(rod);
      const disc = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.11, 0.02, 16),
        new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.75, roughness: 0.25 }),
      );
      disc.position.set(0.04, -0.06, 0.25);
      disc.rotation.x = Math.PI / 2 - 0.35;
      pivot.add(disc);
    } else if (side === 1 && id === 'eshmat') {
      const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.022, 0.022, 0.72, 8),
        new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.7 }),
      );
      pole.position.set(0.04, -0.22, 0.16);
      pivot.add(pole);

      const signCanvas = document.createElement('canvas');
      signCanvas.width = 256;
      signCanvas.height = 128;
      const sctx = signCanvas.getContext('2d')!;
      sctx.fillStyle = '#FFFFFF';
      sctx.fillRect(0, 0, 256, 128);
      sctx.strokeStyle = '#DC2626';
      sctx.lineWidth = 12;
      sctx.strokeRect(6, 6, 244, 116);
      sctx.fillStyle = '#B91C1C';
      sctx.font = 'bold 54px sans-serif';
      sctx.textAlign = 'center';
      sctx.textBaseline = 'middle';
      sctx.fillText('YERGA', 128, 66);
      const signTex = new THREE.CanvasTexture(signCanvas);
      signTex.colorSpace = THREE.SRGBColorSpace;

      const board = new THREE.Mesh(
        new THREE.BoxGeometry(0.6, 0.3, 0.04),
        new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.4 }),
      );
      board.position.set(0.04, 0.16, 0.16);
      pivot.add(board);
    }

    group.add(pivot);
  });

  // Head Group
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.68, 0);

  const headGeo = new THREE.SphereGeometry(0.36, 28, 24);
  const headMesh = new THREE.Mesh(headGeo, skinMat);
  if (id === 'alien') {
    headMesh.scale.set(1.12, 0.96, 1.0);
  } else {
    headMesh.scale.set(1.0, 1.04, 0.96);
  }
  headMesh.castShadow = true;
  headMesh.receiveShadow = true;
  headGroup.add(headMesh);

  // Warm cheek blushes for realistic expression depth
  const cheekMat = new THREE.MeshStandardMaterial({
    color: id === 'alien' ? 0x65a30d : 0xfb7185,
    roughness: 0.85,
    transparent: true,
    opacity: 0.22,
  });
  const cheeks: THREE.Mesh[] = [];
  [-0.19, 0.19].forEach((cx) => {
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.072, 12, 10), cheekMat);
    cheek.position.set(cx, -0.055, 0.295);
    cheek.scale.set(1.2, 0.72, 0.45);
    headGroup.add(cheek);
    cheeks.push(cheek);
  });

  // Ears
  const earGeo = new THREE.SphereGeometry(0.08, 12, 10);
  [-0.35, 0.35].forEach((ex) => {
    const ear = new THREE.Mesh(earGeo, skinMat);
    ear.position.set(ex, 0, 0);
    ear.scale.set(0.65, 1, 0.8);
    headGroup.add(ear);
  });

  if (id !== 'alien') {
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.068, 14, 12), skinMat);
    nose.position.set(0, -0.02, 0.355);
    nose.scale.set(0.95, 1.05, 1.1);
    headGroup.add(nose);
  }

  // Articulated Eyes (Sclera + Moving Iris + Pupil + Dual Catchlight + Upper/Lower Eyelids)
  const eyeScale = id === 'alien' ? 1.48 : 1.08;
  const irisMat = new THREE.MeshStandardMaterial({
    color: IRIS_COLORS[id],
    roughness: 0.25,
    metalness: 0.08,
  });

  const eyeLookPivots: THREE.Group[] = [];
  const upperLids: THREE.Mesh[] = [];
  const lowerLids: THREE.Mesh[] = [];

  [-0.128, 0.128].forEach((ex) => {
    const socket = new THREE.Group();
    socket.position.set(ex, 0.062, 0.295);

    const eyeball = new THREE.Mesh(new THREE.SphereGeometry(0.064 * eyeScale, 18, 16), SCLERA_MAT);
    eyeball.scale.set(1.0, 1.08, 0.78);
    socket.add(eyeball);

    // Gaze pivot rotates to move iris & pupil realistically
    const gazePivot = new THREE.Group();
    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.036 * eyeScale, 14, 12), irisMat);
    iris.position.set(0, 0, 0.039 * eyeScale);
    iris.scale.set(1, 1, 0.45);
    gazePivot.add(iris);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.021 * eyeScale, 12, 10), PUPIL_MAT);
    pupil.position.set(0, 0, 0.048 * eyeScale);
    pupil.scale.set(1, 1, 0.4);
    gazePivot.add(pupil);

    const glintMain = new THREE.Mesh(new THREE.SphereGeometry(0.01 * eyeScale, 8, 8), EYE_GLINT_MAT);
    glintMain.position.set(0.012 * eyeScale, 0.013 * eyeScale, 0.055 * eyeScale);
    gazePivot.add(glintMain);

    const glintSub = new THREE.Mesh(new THREE.SphereGeometry(0.005 * eyeScale, 6, 6), EYE_GLINT_MAT);
    glintSub.position.set(-0.009 * eyeScale, -0.009 * eyeScale, 0.054 * eyeScale);
    gazePivot.add(glintSub);

    socket.add(gazePivot);
    eyeLookPivots.push(gazePivot);

    // Upper & Lower Eyelids (for realistic blinking & emotional squint)
    const upperLid = new THREE.Mesh(
      new THREE.SphereGeometry(0.069 * eyeScale, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.52),
      skinMat,
    );
    upperLid.scale.set(1.04, 1.1, 0.84);
    upperLid.rotation.x = -0.95;
    socket.add(upperLid);
    upperLids.push(upperLid);

    const lowerLid = new THREE.Mesh(
      new THREE.SphereGeometry(0.068 * eyeScale, 16, 12, 0, Math.PI * 2, Math.PI * 0.52, Math.PI * 0.48),
      skinMat,
    );
    lowerLid.scale.set(1.04, 1.1, 0.84);
    lowerLid.rotation.x = 0.72;
    socket.add(lowerLid);
    lowerLids.push(lowerLid);

    headGroup.add(socket);
  });

  // Eyebrows
  const browGeo = new THREE.CapsuleGeometry(0.019, 0.098, 6, 10);
  const browMat = id === 'nosir' || id === 'hanifa' ? HAIR_WHITE_MAT : HAIR_DARK_MAT;
  const browLeft = new THREE.Mesh(browGeo, browMat);
  browLeft.rotation.z = Math.PI / 2;
  browLeft.position.set(-0.128, 0.16, 0.315);
  headGroup.add(browLeft);

  const browRight = new THREE.Mesh(browGeo, browMat);
  browRight.rotation.z = Math.PI / 2;
  browRight.position.set(0.128, 0.16, 0.315);
  headGroup.add(browRight);

  // Articulated Mouth Group (cavity + teeth + tongue)
  const mouthGroup = new THREE.Group();
  mouthGroup.position.set(0, -0.148, 0.318);

  const mouth = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 12), MOUTH_DARK_MAT);
  mouth.scale.set(1.22, 0.35, 0.55);
  mouthGroup.add(mouth);

  const upperTeeth = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.022, 0.03), TEETH_MAT);
  upperTeeth.position.set(0, 0.026, 0.024);
  mouthGroup.add(upperTeeth);

  const tongue = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), TONGUE_MAT);
  tongue.position.set(0, -0.02, 0.018);
  tongue.scale.set(1.15, 0.5, 0.8);
  mouthGroup.add(tongue);

  headGroup.add(mouthGroup);

  // Facial hair / Hats / Glasses / Accessories
  if (id === 'nosir') {
    const beard = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.65),
      HAIR_WHITE_MAT,
    );
    beard.position.set(0, -0.14, 0.15);
    beard.rotation.x = Math.PI - 0.35;
    beard.scale.set(1.15, 1.05, 0.9);
    headGroup.add(beard);

    const stache = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.14, 6, 10), HAIR_WHITE_MAT);
    stache.rotation.z = Math.PI / 2;
    stache.position.set(0, -0.09, 0.34);
    headGroup.add(stache);

    const doppi = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.29, 0.18, 4),
      new THREE.MeshStandardMaterial({ map: getDoppiTexture(), roughness: 0.72 }),
    );
    doppi.position.set(0, 0.32, 0);
    doppi.rotation.y = Math.PI / 4;
    doppi.castShadow = true;
    headGroup.add(doppi);
  } else if (id === 'hanifa') {
    const romol = new THREE.Mesh(
      new THREE.SphereGeometry(0.385, 22, 18, 0, Math.PI * 2, 0, Math.PI * 0.68),
      new THREE.MeshStandardMaterial({ map: getRomolTexture(), roughness: 0.55 }),
    );
    romol.rotation.x = -0.38;
    romol.position.set(0, 0.03, -0.02);
    romol.castShadow = true;
    headGroup.add(romol);
  } else if (id === 'sardor') {
    const hair = new THREE.Mesh(
      new THREE.SphereGeometry(0.375, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.52),
      HAIR_DARK_MAT,
    );
    hair.rotation.x = -0.18;
    hair.position.set(0, 0.04, -0.01);
    headGroup.add(hair);
  } else if (id === 'ravshan') {
    const stache = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.16, 6, 10), HAIR_DARK_MAT);
    stache.rotation.z = Math.PI / 2;
    stache.position.set(0, -0.09, 0.34);
    headGroup.add(stache);

    const paperHat = new THREE.Mesh(
      new THREE.ConeGeometry(0.28, 0.28, 4),
      new THREE.MeshStandardMaterial({ map: getNewspaperTexture(), roughness: 0.88 }),
    );
    paperHat.position.set(0, 0.42, 0);
    paperHat.rotation.y = Math.PI / 4;
    paperHat.scale.set(0.85, 1, 1.35);
    paperHat.castShadow = true;
    headGroup.add(paperHat);
  } else if (id === 'eshmat') {
    const stache = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.17, 6, 10), HAIR_DARK_MAT);
    stache.rotation.z = Math.PI / 2;
    stache.position.set(0, -0.095, 0.34);
    headGroup.add(stache);

    const capMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.4, metalness: 0.15 });
    const crown = new THREE.Mesh(
      new THREE.SphereGeometry(0.38, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.46),
      capMat,
    );
    crown.position.set(0, 0.1, 0);
    headGroup.add(crown);

    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.04, 16, 1, false, -0.9, 1.8), capMat);
    brim.position.set(0, 0.17, 0.16);
    brim.rotation.x = 0.15;
    headGroup.add(brim);
  } else if (id === 'alien') {
    const stalkGeo = new THREE.CylinderGeometry(0.022, 0.026, 0.22, 8);
    const bulbGeo = new THREE.SphereGeometry(0.06, 12, 10);
    const bulbMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xfacc15,
      emissiveIntensity: 0.65,
      roughness: 0.2,
    });
    [-0.18, 0.18].forEach((ax, i) => {
      const ant = new THREE.Group();
      ant.position.set(ax, 0.31, 0);
      ant.rotation.z = i === 0 ? 0.3 : -0.3;
      const stalk = new THREE.Mesh(stalkGeo, skinMat);
      stalk.position.y = 0.11;
      ant.add(stalk);
      const bulb = new THREE.Mesh(bulbGeo, bulbMat);
      bulb.position.y = 0.24;
      ant.add(bulb);
      headGroup.add(ant);
    });
  } else if (id === 'olima') {
    const hair = new THREE.Mesh(
      new THREE.SphereGeometry(0.375, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.55),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.75 }),
    );
    hair.rotation.x = -0.25;
    hair.position.set(0, 0.05, -0.02);
    headGroup.add(hair);

    const bun = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 14, 12),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.75 }),
    );
    bun.position.set(0, 0.42, -0.1);
    headGroup.add(bun);

    const glassFrameMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.25, metalness: 0.5 });
    [-0.128, 0.128].forEach((gx) => {
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.015, 8, 20), glassFrameMat);
      rim.position.set(gx, 0.062, 0.36);
      headGroup.add(rim);
    });
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.015, 0.015), glassFrameMat);
    bridge.position.set(0, 0.066, 0.36);
    headGroup.add(bridge);
  }

  group.add(headGroup);

  const seedOffset = id.charCodeAt(0) * 0.37;
  let smoothBounce = 0;

  const update = (
    rawTime: number,
    delta: number,
    emotion: EmotionType,
    action: ActionType,
    speaking: boolean,
  ) => {
    // Stop Motion quantizes time to 12 FPS for authentic hand-animated cadence
    const time = isStopMotion ? Math.floor(rawTime * 12) / 12 : rawTime;
    const dt = Math.min(delta, 0.05);

    // Breathing & bounce
    const speed = speaking || action === 'celebrate' ? 6.5 : 2.2;
    const amp = action === 'celebrate' ? 0.08 : speaking ? 0.036 : 0.016;
    const targetBounce = Math.abs(Math.sin(time * speed)) * amp;
    smoothBounce = isStopMotion ? targetBounce : THREE.MathUtils.damp(smoothBounce, targetBounce, 12, dt);
    torsoGroup.position.y = 0.92 + smoothBounce;
    headGroup.position.y = 1.68 + smoothBounce * 1.15;

    // Expressive head tilt & speaking micro-nods
    if (speaking) {
      headGroup.rotation.x = Math.sin(time * 6.8) * 0.075;
      headGroup.rotation.y = Math.sin(time * 2.4) * 0.12;
      headGroup.rotation.z = Math.sin(time * 3.1) * 0.05;
    } else {
      headGroup.rotation.x = THREE.MathUtils.damp(
        headGroup.rotation.x,
        emotion === 'surprised' ? -0.08 : 0.02 * Math.sin(time * 1.5),
        8,
        dt,
      );
      headGroup.rotation.y = THREE.MathUtils.damp(
        headGroup.rotation.y,
        Math.sin(time * 1.1 + seedOffset) * 0.08,
        6,
        dt,
      );
      headGroup.rotation.z = THREE.MathUtils.damp(
        headGroup.rotation.z,
        emotion === 'love' ? 0.09 : 0,
        6,
        dt,
      );
    }

    // Eye Saccade & Gaze Tracking (iris + pupil move smoothly)
    const gazeYaw = speaking
      ? Math.sin(time * 1.8 + seedOffset) * 0.22
      : Math.sin(time * 0.9 + seedOffset) * 0.26;
    const gazePitch = emotion === 'surprised' ? -0.14 : Math.sin(time * 1.3 + seedOffset) * 0.1;
    eyeLookPivots.forEach((pivot) => {
      pivot.rotation.y = THREE.MathUtils.damp(pivot.rotation.y, gazeYaw, 14, dt);
      pivot.rotation.x = THREE.MathUtils.damp(pivot.rotation.x, gazePitch, 14, dt);
    });

    // Organic Eye Blinking (every ~3.2s with 150ms blink curve)
    const blinkCycle = (rawTime + seedOffset) % 3.4;
    const isBlinking = blinkCycle > 3.22;
    const blinkProgress = isBlinking ? Math.sin(((blinkCycle - 3.22) / 0.18) * Math.PI) : 0;

    let baseUpperRot = -1.02;
    let baseLowerRot = 0.78;
    if (emotion === 'surprised') {
      baseUpperRot = -1.25;
      baseLowerRot = 0.95;
    } else if (emotion === 'happy' || emotion === 'love') {
      baseUpperRot = -0.82;
      baseLowerRot = 0.45; // warm happy squint!
    } else if (emotion === 'angry') {
      baseUpperRot = -0.62;
      baseLowerRot = 0.58;
    }

    const upperTarget = THREE.MathUtils.lerp(baseUpperRot, 0.08, blinkProgress);
    const lowerTarget = THREE.MathUtils.lerp(baseLowerRot, -0.06, blinkProgress);
    upperLids.forEach((lid) => {
      lid.rotation.x = THREE.MathUtils.damp(lid.rotation.x, upperTarget, 24, dt);
    });
    lowerLids.forEach((lid) => {
      lid.rotation.x = THREE.MathUtils.damp(lid.rotation.x, lowerTarget, 24, dt);
    });

    // Cheek blush intensity
    const cheekTargetOpacity = emotion === 'happy' || emotion === 'love' ? 0.45 : 0.15;
    cheeks.forEach((c) => {
      (c.material as THREE.MeshStandardMaterial).opacity = cheekTargetOpacity;
    });

    // Articulated Multi-Harmonic Lip-Sync Mouth + Teeth visibility
    const syllableWave =
      0.5 + 0.5 * Math.sin(time * 16.5) * 0.7 + 0.3 * Math.abs(Math.cos(time * 25.0));
    const targetMouthY = speaking
      ? 0.35 + syllableWave * 0.95
      : emotion === 'surprised'
        ? 1.15
        : emotion === 'happy' || emotion === 'love'
          ? 0.65
          : 0.24;
    mouth.scale.y = THREE.MathUtils.damp(mouth.scale.y, targetMouthY, 20, dt);
    mouth.scale.x =
      emotion === 'surprised'
        ? 0.85
        : emotion === 'happy' || emotion === 'love'
          ? 1.45
          : speaking
            ? 1.15 + Math.sin(time * 11) * 0.15
            : 1.18;
    upperTeeth.visible = mouth.scale.y > 0.48;
    tongue.visible = mouth.scale.y > 0.65;

    // Eyebrows emotion
    const browTargetTilt = emotion === 'angry' ? 0.42 : emotion === 'surprised' ? -0.22 : emotion === 'happy' ? -0.08 : 0.0;
    const browTargetY = emotion === 'surprised' ? 0.19 : emotion === 'angry' ? 0.145 : 0.16;
    browLeft.rotation.z = THREE.MathUtils.damp(browLeft.rotation.z, Math.PI / 2 - browTargetTilt, 12, dt);
    browRight.rotation.z = THREE.MathUtils.damp(browRight.rotation.z, Math.PI / 2 + browTargetTilt, 12, dt);
    browLeft.position.y = THREE.MathUtils.damp(browLeft.position.y, browTargetY, 12, dt);
    browRight.position.y = THREE.MathUtils.damp(browRight.position.y, browTargetY, 12, dt);

    // Arm choreography
    let targetArmLZ = 0.14;
    let targetArmRZ = -0.14;
    let targetArmLX = 0;
    let targetArmRX = 0;

    if (action === 'wave') {
      targetArmRZ = -2.35 + Math.sin(time * 8) * 0.28;
      targetArmLZ = 0.25;
    } else if (action === 'celebrate') {
      targetArmLZ = 2.4 + Math.sin(time * 7) * 0.25;
      targetArmRZ = -2.4 - Math.sin(time * 7) * 0.25;
    } else if (action === 'point') {
      targetArmRX = -1.25 + Math.sin(time * 5) * 0.12;
      targetArmRZ = -0.2;
      targetArmLZ = 0.22;
    } else if (action === 'hold_sign') {
      targetArmRX = -0.95 + Math.sin(time * 4) * 0.08;
      targetArmLZ = 0.35 + Math.sin(time * 5) * 0.1;
    } else if (action === 'eat') {
      targetArmRX = -0.85 + Math.sin(time * 6) * 0.2;
      targetArmLX = -0.75;
    } else if (speaking) {
      targetArmLX = -0.35 + Math.sin(time * 5) * 0.18;
      targetArmRX = -0.35 - Math.sin(time * 5) * 0.18;
    }

    armLeftPivot.rotation.z = THREE.MathUtils.damp(armLeftPivot.rotation.z, targetArmLZ, 10, dt);
    armRightPivot.rotation.z = THREE.MathUtils.damp(armRightPivot.rotation.z, targetArmRZ, 10, dt);
    armLeftPivot.rotation.x = THREE.MathUtils.damp(armLeftPivot.rotation.x, targetArmLX, 10, dt);
    armRightPivot.rotation.x = THREE.MathUtils.damp(armRightPivot.rotation.x, targetArmRX, 10, dt);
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
