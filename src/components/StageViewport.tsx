import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { CHARACTER_CATALOG } from '../data/presets';
import { CharacterId, PropId, SceneConfig, StudioMode } from '../types/story';
import { createCharacterRig, CharacterRig } from '../three/characters';
import { createProp, AnimatedProp } from '../three/props';
import { getMarsGroundTexture, getMarsPlanetTexture } from '../three/textures';
import { drawSceneMotionGraphics } from '../three/overlayRenderer';
import { studioAudio } from '../three/audio';
import { createStyleWorldDecor } from '../three/styleWorlds';
import {
  createVoxelCharacterRig,
  createVoxelProp,
  createVoxelTerrainGroup,
} from '../three/voxelBuilder';

interface StageViewportProps {
  sceneConfig: SceneConfig;
  studioMode: StudioMode;
  sceneElapsed: number;
  isPlaying: boolean;
  isExporting: boolean;
  exportQueue: SceneConfig[] | null;
  onExportProgress: (pct: number) => void;
  onExportComplete: (blobUrl: string) => void;
  onExportError: (msg: string) => void;
}

const SLOT_COORDS: Record<string, [number, number, number]> = {
  left: [-1.15, 0, 0.35],
  center: [0, 0, 0.55],
  right: [1.15, 0, 0.35],
  back_left: [-0.85, 0, -0.55],
  back_right: [0.85, 0, -0.55],
};

const CAMERA_PRESETS: Record<
  string,
  { pos: [number, number, number]; look: [number, number, number] }
> = {
  group_wide: { pos: [0, 2.2, 6.2], look: [0, 1.35, -0.2] },
  hero_closeup: { pos: [0, 1.85, 3.3], look: [0, 1.55, 0.2] },
  medium_duo: { pos: [0, 1.95, 4.7], look: [0, 1.3, 0.1] },
  planet_orbit: { pos: [0, 1.6, 5.4], look: [0, 1.4, -1.5] },
  dramatic_low: { pos: [0.4, 1.1, 4.3], look: [0, 1.75, -0.2] },
};

export const StageViewport: React.FC<StageViewportProps> = ({
  sceneConfig,
  studioMode,
  sceneElapsed,
  isPlaying,
  isExporting,
  exportQueue,
  onExportProgress,
  onExportComplete,
  onExportError,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState(false);

  // Refs synced into the WebGL loop without recreating the renderer
  const activeSceneRef = useRef<SceneConfig>(sceneConfig);
  const elapsedRef = useRef<number>(sceneElapsed);
  const isPlayingRef = useRef<boolean>(isPlaying);

  activeSceneRef.current = sceneConfig;
  elapsedRef.current = sceneElapsed;
  isPlayingRef.current = isPlaying;

  const engineRef = useRef<{
    renderer: THREE.WebGLRenderer;
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    syncStage: (cfg: SceneConfig) => void;
    renderFrame: (dt: number, elapsed: number) => void;
  } | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true,
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const w = container.clientWidth || 360;
    const h = container.clientHeight || 640;
    renderer.setSize(w, h);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const handleLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const handleRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleRestored);

    const styleWorld = createStyleWorldDecor(studioMode);
    const isVoxel = studioMode === 'minecraft_voxel';
    const isRealistic =
      studioMode === 'realistic_cgi' ||
      studioMode === 'photorealistic_3d' ||
      studioMode === 'hyperrealism';
    const isStopMotion = studioMode === 'stop_motion';

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(styleWorld.bgColor);
    scene.fog = new THREE.FogExp2(styleWorld.fogColor, styleWorld.fogDensity);

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(
      studioMode === 'miniature_world' || studioMode === 'diorama' ? 38 : 44,
      9 / 16,
      0.1,
      120,
    );
    camera.position.set(0, 2.2, 6.2);

    // 3-Point Studio Lighting Rig tuned per visual style
    const hemi = new THREE.HemisphereLight(styleWorld.hemiSky, styleWorld.hemiGround, 0.78);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(styleWorld.keyColor, styleWorld.keyIntensity);
    keyLight.position.set(4, 8, 6);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 26;
    const d = 6;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(styleWorld.rimColor, styleWorld.rimIntensity);
    rimLight.position.set(-4, 5, -5);
    scene.add(rimLight);

    scene.add(styleWorld.group);

    // Mars Terrain & Mesas (or Voxel Blocky Terrain)
    const envGroup = new THREE.Group();
    if (isVoxel) {
      envGroup.add(createVoxelTerrainGroup());
    } else if (studioMode === 'diorama' || studioMode === 'miniature_world') {
      const miniGroundMat = new THREE.MeshStandardMaterial({
        color: studioMode === 'miniature_world' ? 0x22c55e : 0xb45309,
        roughness: 0.85,
      });
      const miniGround = new THREE.Mesh(new THREE.CircleGeometry(3.4, 48), miniGroundMat);
      miniGround.rotation.x = -Math.PI / 2;
      miniGround.receiveShadow = true;
      envGroup.add(miniGround);
    } else {
      const groundMat = new THREE.MeshStandardMaterial({
        map: getMarsGroundTexture(),
        color:
          studioMode === 'gothic'
            ? 0x475569
            : studioMode === 'fantasy'
              ? 0x7e22ce
              : studioMode === 'abstract_3d'
                ? 0x1e1b4b
                : studioMode === 'historical'
                  ? 0xfde68a
                  : 0xffffff,
        roughness: isRealistic ? 0.78 : 0.92,
        metalness: studioMode === 'abstract_3d' ? 0.55 : 0.03,
      });
      const ground = new THREE.Mesh(new THREE.CircleGeometry(24, 48), groundMat);
      ground.rotation.x = -Math.PI / 2;
      ground.receiveShadow = true;
      envGroup.add(ground);
    }

    // Distant sandstone mesas
    const mesaMat = new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.9 });
    [
      { x: -5.5, z: -9.5, r: 3.4, h: 3.8 },
      { x: 4.8, z: -11, r: 4.1, h: 4.6 },
      { x: 0.2, z: -14, r: 5.5, h: 3.2 },
    ].forEach((m) => {
      const mesa = new THREE.Mesh(new THREE.CylinderGeometry(m.r * 0.65, m.r, m.h, 8), mesaMat);
      mesa.position.set(m.x, m.h / 2 - 0.1, m.z);
      envGroup.add(mesa);
    });

    // Sun & Distant Blue Earth in sky
    const sunMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.45, 16, 12),
      new THREE.MeshBasicMaterial({ color: 0xfef08a }),
    );
    sunMesh.position.set(2.4, 5.8, -14);
    envGroup.add(sunMesh);

    const earthMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 16, 12),
      new THREE.MeshStandardMaterial({ color: 0x2563eb, emissive: 0x1d4ed8, emissiveIntensity: 0.35 }),
    );
    earthMesh.position.set(-2.3, 6.1, -13);
    envGroup.add(earthMesh);

    // Starfield (InstancedMesh)
    const starGeo = new THREE.SphereGeometry(0.035, 6, 6);
    const starMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
    const stars = new THREE.InstancedMesh(starGeo, starMat, 70);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < 70; i++) {
      dummy.position.set(
        Math.sin(i * 12.9898) * 14,
        3.5 + ((i * 7.13) % 8),
        -10 - ((i * 5.3) % 10),
      );
      dummy.scale.setScalar(0.5 + (i % 3) * 0.45);
      dummy.updateMatrix();
      stars.setMatrixAt(i, dummy.matrix);
    }
    stars.computeBoundingSphere();
    scene.add(stars);
    scene.add(envGroup);

    // Space Mars Orbit Sphere (shown when environment === 'space')
    const spacePlanet = new THREE.Mesh(
      new THREE.SphereGeometry(2.15, 32, 24),
      new THREE.MeshStandardMaterial({ map: getMarsPlanetTexture(), roughness: 0.85 }),
    );
    spacePlanet.position.set(0, 1.55, -2.5);
    spacePlanet.visible = false;
    scene.add(spacePlanet);

    // Lab Backdrop Floor (shown when environment === 'lab')
    const labFloor = new THREE.Mesh(
      new THREE.CircleGeometry(14, 32),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.55, metalness: 0.25 }),
    );
    labFloor.rotation.x = -Math.PI / 2;
    labFloor.visible = false;
    scene.add(labFloor);

    // Pre-build reusable character rigs & prop cache
    const charRigs = new Map<CharacterId, CharacterRig>();
    (['nosir', 'hanifa', 'sardor', 'ravshan', 'eshmat', 'alien', 'olima'] as CharacterId[]).forEach(
      (cid) => {
        const rig = isVoxel
          ? createVoxelCharacterRig(cid)
          : createCharacterRig(cid, { realistic: isRealistic, stopMotion: isStopMotion });
        rig.group.visible = false;
        scene.add(rig.group);
        charRigs.set(cid, rig);
      },
    );

    const propCache = new Map<PropId, AnimatedProp>();
    (
      [
        'rocket',
        'qozon',
        'suitcase',
        'korpacha_tea',
        'lagan_osh',
        'darvoza',
        'ufo',
        'taxi_ufo',
        'garden_crops',
        'holo_board',
        'wedding_karnay',
      ] as PropId[]
    ).forEach((pid) => {
      const prop = isVoxel ? createVoxelProp(pid) : createProp(pid);
      prop.group.visible = false;
      scene.add(prop.group);
      propCache.set(pid, prop);
    });

    const camPosTarget = new THREE.Vector3(0, 2.2, 6.2);
    const camLookCurrent = new THREE.Vector3(0, 1.35, -0.2);
    const camLookTarget = new THREE.Vector3(0, 1.35, -0.2);

    const syncStage = (cfg: SceneConfig) => {
      // Environment switching
      const isMars = cfg.environment === 'mars' || cfg.environment === 'teahouse';
      const isLab = cfg.environment === 'lab';
      const isSpace = cfg.environment === 'space';

      envGroup.visible = isMars;
      labFloor.visible = isLab;
      spacePlanet.visible = isSpace;

      if (isMars) {
        const bgHex = isVoxel
          ? 0x38bdf8
          : studioMode !== '3d_comedy'
            ? styleWorld.bgColor
            : cfg.environment === 'teahouse'
              ? 0x2a140d
              : 0x1b0e08;
        scene.background = new THREE.Color(bgHex);
        (scene.fog as THREE.FogExp2).color.setHex(bgHex);
        (scene.fog as THREE.FogExp2).density = isVoxel ? 0.014 : styleWorld.fogDensity;
      } else if (isLab) {
        const labHex = studioMode === 'steampunk' ? 0x1c120a : 0x090d16;
        scene.background = new THREE.Color(labHex);
        (scene.fog as THREE.FogExp2).color.setHex(labHex);
        (scene.fog as THREE.FogExp2).density = 0.036;
      } else {
        const spaceHex = studioMode === 'fantasy' ? 0x130824 : 0x03050a;
        scene.background = new THREE.Color(spaceHex);
        (scene.fog as THREE.FogExp2).color.setHex(spaceHex);
        (scene.fog as THREE.FogExp2).density = 0.015;
      }

      // Characters visibility & positions
      charRigs.forEach((rig) => {
        rig.group.visible = false;
      });
      cfg.characters.forEach((sc) => {
        const rig = charRigs.get(sc.id);
        if (!rig) return;
        rig.group.visible = true;
        const coords = SLOT_COORDS[sc.slot] ?? SLOT_COORDS.center;
        rig.group.position.set(coords[0], coords[1], coords[2]);
        // Slight inward face angle
        rig.group.rotation.y = coords[0] === 0 ? 0 : -coords[0] * 0.14;
      });

      // Props visibility
      propCache.forEach((p) => {
        p.group.visible = false;
      });
      cfg.props.forEach((pid) => {
        const p = propCache.get(pid);
        if (p) p.group.visible = true;
      });

      // Camera target
      const preset = CAMERA_PRESETS[cfg.camera] ?? CAMERA_PRESETS.group_wide;
      camPosTarget.set(preset.pos[0], preset.pos[1], preset.pos[2]);
      camLookTarget.set(preset.look[0], preset.look[1], preset.look[2]);
    };

    const renderFrame = (dt: number, totalElapsed: number) => {
      const cfg = activeSceneRef.current;

      // Update active characters
      cfg.characters.forEach((sc) => {
        const rig = charRigs.get(sc.id);
        if (!rig) return;
        const speaking = Boolean(sc.speaking) && isPlayingRef.current;
        rig.update(totalElapsed, dt, sc.emotion, sc.action, speaking);
      });

      // Update animated props
      cfg.props.forEach((pid) => {
        const p = propCache.get(pid);
        if (p && p.update) p.update(totalElapsed);
      });

      if (spacePlanet.visible) {
        spacePlanet.rotation.y = totalElapsed * 0.22;
      }

      styleWorld.update(totalElapsed);

      // Smooth damped camera tracking
      camera.position.x = THREE.MathUtils.damp(camera.position.x, camPosTarget.x, 5.5, dt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, camPosTarget.y, 5.5, dt);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, camPosTarget.z, 5.5, dt);

      camLookCurrent.x = THREE.MathUtils.damp(camLookCurrent.x, camLookTarget.x, 5.5, dt);
      camLookCurrent.y = THREE.MathUtils.damp(camLookCurrent.y, camLookTarget.y, 5.5, dt);
      camLookCurrent.z = THREE.MathUtils.damp(camLookCurrent.z, camLookTarget.z, 5.5, dt);
      camera.lookAt(camLookCurrent);

      renderer.render(scene, camera);
    };

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    syncStage(activeSceneRef.current);
    engineRef.current = { renderer, scene, camera, syncStage, renderFrame };

    let frameId = 0;
    let lastTime = performance.now();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const tick = () => {
      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      renderFrame(dt, now / 1000);
      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    tick();

    const handleResize = () => {
      if (!container) return;
      const nw = container.clientWidth || 360;
      const nh = container.clientHeight || 640;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('webglcontextlost', handleLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleRestored);
      renderer.dispose();
      engineRef.current = null;
    };
  }, [studioMode]);

  // Re-sync Three.js scene when sceneConfig changes
  useEffect(() => {
    engineRef.current?.syncStage(sceneConfig);
  }, [sceneConfig]);

  // Video Export Runner (.webm recording with composite 3D + Motion Graphics + Audio)
  useEffect(() => {
    if (!isExporting || !exportQueue || exportQueue.length === 0 || !engineRef.current) return;

    let cancelled = false;

    const runExport = async () => {
      try {
        const exportCanvas = document.createElement('canvas');
        exportCanvas.width = 720;
        exportCanvas.height = 1280;
        const ctx = exportCanvas.getContext('2d')!;

        const videoStream = exportCanvas.captureStream(30);
        const audioStream = studioAudio.getStream();
        const combinedTracks = [
          ...videoStream.getVideoTracks(),
          ...(audioStream ? audioStream.getAudioTracks() : []),
        ];
        const combinedStream = new MediaStream(combinedTracks);

        const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus')
          ? 'video/webm;codecs=vp9,opus'
          : 'video/webm';

        const recorder = new MediaRecorder(combinedStream, {
          mimeType,
          videoBitsPerSecond: 3_500_000,
        });
        const chunks: BlobPart[] = [];
        recorder.ondataavailable = (e) => {
          if (e.data.size > 0) chunks.push(e.data);
        };

        const finishedPromise = new Promise<string>((resolve) => {
          recorder.onstop = () => {
            const blob = new Blob(chunks, { type: mimeType });
            resolve(URL.createObjectURL(blob));
          };
        });

        recorder.start(200);

        const totalDuration = exportQueue.reduce((sum, s) => sum + s.durationSec, 0);
        let completedDuration = 0;

        for (let i = 0; i < exportQueue.length; i++) {
          if (cancelled) break;
          const sc = exportQueue[i];
          activeSceneRef.current = sc;
          isPlayingRef.current = true;
          engineRef.current!.syncStage(sc);

          studioAudio.playSfx(sc.sfx);
          studioAudio.playStyleAmbience(studioMode, sc.durationSec);
          if (sc.audioDataUrl) {
            void studioAudio.playDataUrl(sc.audioDataUrl);
          }

          const sceneStart = performance.now();
          const durationMs = sc.durationSec * 1000;

          while (!cancelled) {
            const now = performance.now();
            const elapsedMs = now - sceneStart;
            if (elapsedMs >= durationMs) break;

            const elapsedSec = elapsedMs / 1000;
            engineRef.current!.renderFrame(1 / 30, (completedDuration + elapsedSec));

            // Composite WebGL canvas + Motion Graphics Overlay onto 720x1280 export canvas
            ctx.drawImage(engineRef.current!.renderer.domElement, 0, 0, 720, 1280);
            drawSceneMotionGraphics(ctx, 720, 1280, sc, elapsedSec);

            const pct = Math.min(
              99,
              Math.round(((completedDuration + elapsedSec) / totalDuration) * 100),
            );
            onExportProgress(pct);

            await new Promise((r) => setTimeout(r, 33));
          }
          completedDuration += sc.durationSec;
        }

        studioAudio.stopVoice();
        recorder.stop();
        const url = await finishedPromise;
        if (!cancelled) {
          onExportProgress(100);
          onExportComplete(url);
        }
      } catch (err) {
        if (!cancelled) {
          onExportError(
            err instanceof Error ? err.message : 'Video eksport qilishda xatolik yuz berdi.',
          );
        }
      }
    };

    void runExport();
    return () => {
      cancelled = true;
    };
  }, [isExporting, exportQueue, studioMode, onExportProgress, onExportComplete, onExportError]);

  const speakerAccent =
    sceneConfig.speakerId === 'narrator'
      ? '#F59E0B'
      : CHARACTER_CATALOG[sceneConfig.speakerId]?.accentColor ?? '#F59E0B';

  const renderHighlightedSubtitle = () => {
    const { subtitle, highlightWord } = sceneConfig;
    if (!highlightWord || !subtitle.includes(highlightWord)) {
      return <span>{subtitle}</span>;
    }
    const idx = subtitle.indexOf(highlightWord);
    const before = subtitle.slice(0, idx);
    const after = subtitle.slice(idx + highlightWord.length);
    return (
      <>
        <span>{before}</span>
        <span className="text-amber-300">{highlightWord}</span>
        <span>{after}</span>
      </>
    );
  };

  return (
    <div className="relative w-full h-full flex items-center justify-center">
      {/* 9:16 Vertical Phone Stage */}
      <div className="relative aspect-[9/16] h-full max-h-[680px] w-auto rounded-[28px] overflow-hidden border border-white/15 bg-[#090B10] shadow-2xl">
        {/* Isolated WebGL Canvas Mount */}
        <div ref={mountRef} className="absolute inset-0 w-full h-full" />

        {contextLost && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#090B10] text-center p-6">
            <p className="text-sm text-slate-300">3D grafika qayta yuklanmoqda...</p>
          </div>
        )}

        {/* Semantic DOM Motion Graphics Layer (matches Canvas Exporter) */}
        <div className="pointer-events-none absolute inset-0 z-10 flex flex-col justify-between p-4">
          {/* Top Callout & Metrics */}
          <div className="flex flex-col items-center gap-3 pt-3">
            {sceneConfig.topBadge && (
              <div
                className={`px-4 py-1.5 rounded-full text-xs font-bold tracking-wide border ${
                  sceneConfig.topBadgeStyle === 'live'
                    ? 'bg-red-600/95 text-white border-white/25'
                    : sceneConfig.topBadgeStyle === 'alert'
                      ? 'bg-amber-400 text-slate-950 border-white/40'
                      : 'bg-[#0F172A]/90 text-white border-white/20'
                }`}
              >
                {sceneConfig.topBadge}
              </div>
            )}

            {sceneConfig.metricsCard && (
              <div className="w-full rounded-2xl bg-[#0F172A]/90 border border-sky-400/35 p-3.5 text-left">
                <div className="text-[11px] font-semibold tracking-wider text-slate-400 mb-2">
                  {sceneConfig.metricsCard.title}
                </div>
                <div className="grid grid-cols-2 gap-3">
                  {sceneConfig.metricsCard.items.slice(0, 2).map((item, i) => (
                    <div key={i}>
                      <div className="text-[10px] font-medium text-slate-300">{item.label}</div>
                      <div
                        className={`text-lg font-extrabold font-mono-nums ${
                          i === 1 ? 'text-amber-400' : 'text-white'
                        }`}
                      >
                        {item.value}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {sceneConfig.stampText && (
              <div className="self-end mr-2 mt-2 -rotate-6 rounded-xl bg-red-600 border-2 border-white px-3.5 py-1 text-base font-extrabold text-white shadow-lg">
                {sceneConfig.stampText}
              </div>
            )}
          </div>

          {/* Bottom Scrim & Speaker Subtitle Card */}
          <div className="bg-gradient-to-t from-black/85 via-black/45 to-transparent -mx-4 -mb-4 px-4 pt-10 pb-5">
            <div className="flex items-start gap-3">
              <div
                className="w-10 h-10 rounded-full shrink-0 border-2 border-white flex items-center justify-center text-xs font-extrabold text-slate-950"
                style={{ backgroundColor: speakerAccent }}
              >
                {sceneConfig.speakerLabel.slice(0, 2).toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-xs font-semibold text-slate-300 mb-0.5">
                  {sceneConfig.speakerLabel}
                </div>
                <p className="text-[17px] leading-snug font-bold text-white drop-shadow">
                  {renderHighlightedSubtitle()}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
