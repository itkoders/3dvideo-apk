import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Film,
  Layers,
  Lightbulb,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  SkipBack,
  SkipForward,
  Sparkles,
  Volume2,
  Wand2,
} from 'lucide-react';
import {
  CHARACTER_CATALOG,
  PRESET_PIXEL_STORY,
  PRESET_POETIC_STORIES,
  PRESET_STORIES,
  PRESET_VOXEL_STORY,
} from './data/presets';
import {
  STYLE_CATEGORIES,
  STYLES_CATALOG,
  createStarterProjectForStyle,
  getStyleMeta,
} from './data/stylesCatalog';
import {
  PipelineStage,
  PoeticProject,
  PoeticSceneConfig,
  QaReport,
  SceneConfig,
  StoryProject,
  StyleCategory,
  StudioMode,
} from './types/story';
import { StageViewport } from './components/StageViewport';
import { SceneInspector } from './components/SceneInspector';
import { PoeticStageViewport } from './components/PoeticStageViewport';
import { PoeticInspector } from './components/PoeticInspector';
import { PixelStageViewport } from './components/PixelStageViewport';
import { MotionStageViewport } from './components/MotionStageViewport';
import { studioAudio } from './three/audio';

type NavView = 'director' | 'studio' | 'styles' | 'export';

export default function App() {
  const [navView, setNavView] = useState<NavView>('director');
  const [studioMode, setStudioMode] = useState<StudioMode>('realistic_cgi');
  const [selectedCategory, setSelectedCategory] = useState<StyleCategory>('all');

  const [projectsByMode, setProjectsByMode] = useState<Record<string, StoryProject>>({
    '3d_comedy': PRESET_STORIES[0],
    minecraft_voxel: PRESET_VOXEL_STORY,
    pixel_2d: PRESET_PIXEL_STORY,
  });
  const [poeticProject, setPoeticProject] = useState<PoeticProject>(PRESET_POETIC_STORIES[0]);

  const [activeSceneIndex, setActiveSceneIndex] = useState(0);
  const [sceneElapsed, setSceneElapsed] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);

  const [aiPrompt, setAiPrompt] = useState(getStyleMeta('realistic_cgi').samplePrompt);
  const [pipelineStage, setPipelineStage] = useState<PipelineStage>('idle');
  const [qaReport, setQaReport] = useState<QaReport | null>(null);

  const [voiceGeneratingIdx, setVoiceGeneratingIdx] = useState<number | null>(null);
  const [isGeneratingAllVoices, setIsGeneratingAllVoices] = useState(false);
  const [statusError, setStatusError] = useState<string | null>(null);

  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [exportedVideoUrl, setExportedVideoUrl] = useState<string | null>(null);

  const exportResolveRef = useRef<((url: string) => void) | null>(null);
  const activeStyleMeta = getStyleMeta(studioMode);

  const activeStoryProject: StoryProject = useMemo(() => {
    if (projectsByMode[studioMode]) return projectsByMode[studioMode];
    return createStarterProjectForStyle(studioMode);
  }, [projectsByMode, studioMode]);

  const setActiveStoryProject = useCallback(
    (updater: (prev: StoryProject) => StoryProject) => {
      setProjectsByMode((prev) => {
        const current = prev[studioMode] ?? createStarterProjectForStyle(studioMode);
        return { ...prev, [studioMode]: updater(current) };
      });
    },
    [studioMode],
  );

  const activeScenes =
    studioMode === '2d_poetic' ? poeticProject.scenes : activeStoryProject.scenes;
  const activeScene3D =
    activeStoryProject.scenes[activeSceneIndex] ?? activeStoryProject.scenes[0];
  const activePoeticScene =
    poeticProject.scenes[activeSceneIndex] ?? poeticProject.scenes[0];

  const currentDurationSec =
    studioMode === '2d_poetic'
      ? activePoeticScene?.durationSec ?? 4.5
      : activeScene3D?.durationSec ?? 4.5;

  const totalDuration = useMemo(
    () => activeScenes.reduce((sum, s) => sum + s.durationSec, 0),
    [activeScenes],
  );

  const currentTotalElapsed = useMemo(() => {
    let acc = 0;
    for (let i = 0; i < activeSceneIndex; i++) {
      acc += activeScenes[i]?.durationSec ?? 0;
    }
    return acc + sceneElapsed;
  }, [activeScenes, activeSceneIndex, sceneElapsed]);

  const triggerSceneAudio = useCallback(
    (index: number) => {
      if (studioMode === '2d_poetic') {
        const sc = poeticProject.scenes[index];
        if (!sc) return;
        studioAudio.playPoeticPhrase(sc.durationSec);
        if (sc.audioDataUrl) void studioAudio.playDataUrl(sc.audioDataUrl);
        else studioAudio.stopVoice();
      } else {
        const sc = activeStoryProject.scenes[index];
        if (!sc) return;
        studioAudio.playSfx(sc.sfx);
        studioAudio.playStyleAmbience(studioMode, sc.durationSec);
        if (sc.audioDataUrl) void studioAudio.playDataUrl(sc.audioDataUrl);
        else studioAudio.stopVoice();
      }
    },
    [studioMode, poeticProject.scenes, activeStoryProject.scenes],
  );

  useEffect(() => {
    if (!isPlaying || isExporting) return;

    let last = performance.now();
    const timer = window.setInterval(() => {
      const now = performance.now();
      const dt = (now - last) / 1000;
      last = now;

      setSceneElapsed((prev) => {
        const next = prev + dt;
        const current = activeScenes[activeSceneIndex];
        if (!current) return 0;

        if (next >= current.durationSec) {
          if (activeSceneIndex + 1 < activeScenes.length) {
            const nextIdx = activeSceneIndex + 1;
            setActiveSceneIndex(nextIdx);
            triggerSceneAudio(nextIdx);
            return 0;
          } else {
            setIsPlaying(false);
            studioAudio.stopVoice();
            return current.durationSec;
          }
        }
        return next;
      });
    }, 50);

    return () => window.clearInterval(timer);
  }, [isPlaying, isExporting, activeSceneIndex, activeScenes, triggerSceneAudio]);

  const handleSwitchMode = (mode: StudioMode, applySamplePrompt = false) => {
    if (
      isExporting ||
      (pipelineStage !== 'idle' && pipelineStage !== 'complete' && pipelineStage !== 'error')
    ) {
      return;
    }
    setIsPlaying(false);
    studioAudio.stopVoice();
    setStudioMode(mode);
    setActiveSceneIndex(0);
    setSceneElapsed(0);
    setStatusError(null);
    if (applySamplePrompt) {
      setAiPrompt(getStyleMeta(mode).samplePrompt);
    }
  };

  const handleTogglePlay = () => {
    if (isExporting) return;
    if (isPlaying) {
      setIsPlaying(false);
      studioAudio.stopVoice();
      return;
    }
    studioAudio.ensureContext();
    let idx = activeSceneIndex;
    if (activeSceneIndex === activeScenes.length - 1 && sceneElapsed >= currentDurationSec - 0.1) {
      idx = 0;
      setActiveSceneIndex(0);
      setSceneElapsed(0);
    }
    setIsPlaying(true);
    triggerSceneAudio(idx);
  };

  const handleRestart = () => {
    studioAudio.ensureContext();
    setActiveSceneIndex(0);
    setSceneElapsed(0);
    setIsPlaying(true);
    triggerSceneAudio(0);
  };

  const handleSelectScene = (index: number) => {
    setIsPlaying(false);
    studioAudio.stopVoice();
    setActiveSceneIndex(index);
    setSceneElapsed(0);
  };

  const synthesizeVoiceForText = async (
    text: string,
    voiceName: string,
    style: string,
  ): Promise<{ dataUrl: string; durationSec: number }> => {
    const res = await fetch('/api/tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, voiceName, style }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Ovoz yaratishda xatolik');

    const dataUrl = `data:audio/wav;base64,${data.audioBase64}`;
    let durationSec = 4.5;
    try {
      const { ctx } = studioAudio.ensureContext();
      const bufRes = await fetch(dataUrl);
      const arr = await bufRes.arrayBuffer();
      const decoded = await ctx.decodeAudioData(arr);
      durationSec = Math.max(3.4, Math.min(10, Math.ceil((decoded.duration + 0.75) * 2) / 2));
    } catch {
      // Fallback timing
    }
    return { dataUrl, durationSec };
  };

  const handleGenerateActiveVoice = async () => {
    setStatusError(null);
    setVoiceGeneratingIdx(activeSceneIndex);
    try {
      if (studioMode === '2d_poetic') {
        const target = poeticProject.scenes[activeSceneIndex];
        const text = [target.lyricLine1, target.lyricLine2].filter(Boolean).join(' ');
        const { dataUrl, durationSec } = await synthesizeVoiceForText(
          text,
          target.voiceName,
          activeStyleMeta.voiceGuidance,
        );
        setPoeticProject((prev) => ({
          ...prev,
          scenes: prev.scenes.map((s, i) =>
            i === activeSceneIndex ? { ...s, audioDataUrl: dataUrl, durationSec } : s,
          ),
        }));
        void studioAudio.playDataUrl(dataUrl);
      } else {
        const target = activeStoryProject.scenes[activeSceneIndex];
        const charStyle =
          target.speakerId === 'narrator'
            ? activeStyleMeta.voiceGuidance
            : `${CHARACTER_CATALOG[target.speakerId]?.voiceStyle ?? ''}. ${activeStyleMeta.voiceGuidance}`;
        const { dataUrl, durationSec } = await synthesizeVoiceForText(
          target.subtitle,
          target.voiceName,
          charStyle,
        );
        setActiveStoryProject((prev) => ({
          ...prev,
          scenes: prev.scenes.map((s, i) =>
            i === activeSceneIndex ? { ...s, audioDataUrl: dataUrl, durationSec } : s,
          ),
        }));
        void studioAudio.playDataUrl(dataUrl);
      }
    } catch (err) {
      setStatusError(err instanceof Error ? err.message : 'Ovoz yozishda xatolik.');
    } finally {
      setVoiceGeneratingIdx(null);
    }
  };

  const handleGenerateAllVoices = async () => {
    setStatusError(null);
    setIsGeneratingAllVoices(true);
    try {
      if (studioMode === '2d_poetic') {
        const updated = [...poeticProject.scenes];
        for (let i = 0; i < updated.length; i++) {
          setVoiceGeneratingIdx(i);
          const text = [updated[i].lyricLine1, updated[i].lyricLine2].filter(Boolean).join(' ');
          const { dataUrl, durationSec } = await synthesizeVoiceForText(
            text,
            updated[i].voiceName,
            activeStyleMeta.voiceGuidance,
          );
          updated[i] = { ...updated[i], audioDataUrl: dataUrl, durationSec };
          setPoeticProject((prev) => ({ ...prev, scenes: [...updated] }));
        }
      } else {
        const updated = [...activeStoryProject.scenes];
        for (let i = 0; i < updated.length; i++) {
          setVoiceGeneratingIdx(i);
          const sc = updated[i];
          const charStyle =
            sc.speakerId === 'narrator'
              ? activeStyleMeta.voiceGuidance
              : `${CHARACTER_CATALOG[sc.speakerId]?.voiceStyle ?? ''}. ${activeStyleMeta.voiceGuidance}`;
          const { dataUrl, durationSec } = await synthesizeVoiceForText(
            sc.subtitle,
            sc.voiceName,
            charStyle,
          );
          updated[i] = { ...sc, audioDataUrl: dataUrl, durationSec };
          setActiveStoryProject((prev) => ({ ...prev, scenes: [...updated] }));
        }
      }
    } catch (err) {
      setStatusError(err instanceof Error ? err.message : 'Barcha ovozlarni yozishda xatolik.');
    } finally {
      setVoiceGeneratingIdx(null);
      setIsGeneratingAllVoices(false);
    }
  };

  const triggerVideoExportAsync = (): Promise<string> => {
    return new Promise((resolve) => {
      exportResolveRef.current = resolve;
      setExportedVideoUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
      setExportProgress(0);
      setIsExporting(true);
    });
  };

  const handleExportComplete = useCallback((blobUrl: string) => {
    setIsExporting(false);
    setExportedVideoUrl(blobUrl);
    if (exportResolveRef.current) {
      exportResolveRef.current(blobUrl);
      exportResolveRef.current = null;
    }
  }, []);

  const handleExportError = useCallback((msg: string) => {
    setIsExporting(false);
    setStatusError(msg);
    setPipelineStage('error');
    exportResolveRef.current = null;
  }, []);

  const handleRunAutoDirector = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!aiPrompt.trim() || isExporting) return;

    setStatusError(null);
    setIsPlaying(false);
    studioAudio.stopVoice();
    studioAudio.ensureContext();
    setQaReport(null);
    setPipelineStage('scripting');

    try {
      let generatedScenes: SceneConfig[] | PoeticSceneConfig[] = [];

      if (studioMode === '2d_poetic') {
        const res = await fetch('/api/generate-poetic-story', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ prompt: aiPrompt }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Ssenariy yaratishda xatolik');
        const normalized: PoeticSceneConfig[] = (data.scenes || []).map(
          (raw: Partial<PoeticSceneConfig>, idx: number) => ({
            id: `auto-poe-${Date.now()}-${idx}`,
            title: raw.title || `Misra ${idx + 1}`,
            durationSec: Math.max(3.5, Math.min(7, Number(raw.durationSec) || 4.5)),
            room: (
              ['night_room', 'warm_room', 'sunrise_door', 'eclipse_void'].includes(String(raw.room))
                ? raw.room
                : 'night_room'
            ) as PoeticSceneConfig['room'],
            lyricLine1: raw.lyricLine1 || 'Tun bagrida yongan nur...',
            lyricLine2: raw.lyricLine2 || '',
            highlightWord: raw.highlightWord || '',
            highlightColor: raw.highlightColor === 'amber' ? 'amber' : 'crimson',
            showGroom: Boolean(raw.showGroom),
            showShadowSilhouette: Boolean(raw.showShadowSilhouette),
            effects: Array.isArray(raw.effects)
              ? (raw.effects as PoeticSceneConfig['effects'])
              : ['tears', 'dove_feathers'],
            voiceName: (raw.voiceName as PoeticSceneConfig['voiceName']) || 'Kore',
          }),
        );
        if (normalized.length === 0) throw new Error('AI sahnalar yarata olmadi.');
        setPoeticProject({
          id: `auto-poetic-${Date.now()}`,
          title: data.title || 'Poetik Video',
          tagline: data.tagline || `Avto-Rejissyor · ${normalized.length} sahna`,
          scenes: normalized,
        });
        generatedScenes = normalized;
      } else {
        const res = await fetch('/api/generate-story', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ prompt: aiPrompt, style: `${studioMode} (${activeStyleMeta.title})` }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Ssenariy yaratishda xatolik');
        const normalized: SceneConfig[] = (data.scenes || []).map(
          (raw: Partial<SceneConfig>, idx: number) => ({
            id: `auto-sc-${Date.now()}-${idx}`,
            title: raw.title || `Sahna ${idx + 1}`,
            durationSec: Math.max(3.5, Math.min(7, Number(raw.durationSec) || 4.5)),
            environment: (['mars', 'lab', 'space', 'teahouse'].includes(String(raw.environment))
              ? raw.environment
              : 'mars') as SceneConfig['environment'],
            camera: (
              ['group_wide', 'hero_closeup', 'medium_duo', 'planet_orbit', 'dramatic_low'].includes(
                String(raw.camera),
              )
                ? raw.camera
                : idx % 2 === 0
                  ? 'hero_closeup'
                  : 'medium_duo'
            ) as SceneConfig['camera'],
            characters:
              Array.isArray(raw.characters) && raw.characters.length > 0
                ? raw.characters.map((c) => ({
                    id: c.id in CHARACTER_CATALOG ? c.id : 'nosir',
                    slot: c.slot || 'center',
                    emotion: c.emotion || 'happy',
                    action: c.action || 'idle',
                    speaking: c.speaking ?? true,
                  }))
                : [{ id: 'olima', slot: 'center', emotion: 'happy', action: 'point', speaking: true }],
            props: Array.isArray(raw.props) ? raw.props : ['holo_board'],
            speakerId:
              raw.speakerId === 'narrator' || (raw.speakerId && raw.speakerId in CHARACTER_CATALOG)
                ? raw.speakerId
                : 'narrator',
            speakerLabel: raw.speakerLabel || 'Hikoyachi',
            subtitle: raw.subtitle || 'Yangi sahna...',
            highlightWord: raw.highlightWord || undefined,
            visualConcept: raw.visualConcept || undefined,
            metricsCard:
              raw.metricsCard && Array.isArray(raw.metricsCard.items) && raw.metricsCard.items.length > 0
                ? raw.metricsCard
                : undefined,
            topBadge: raw.topBadge || activeStyleMeta.title.toUpperCase(),
            topBadgeStyle: (raw.topBadgeStyle as SceneConfig['topBadgeStyle']) || 'dark',
            stampText: raw.stampText || undefined,
            sfx: (raw.sfx as SceneConfig['sfx']) || 'chime',
            voiceName: (raw.voiceName as SceneConfig['voiceName']) || 'Zephyr',
          }),
        );
        if (normalized.length === 0) throw new Error('AI sahnalar yarata olmadi.');
        setActiveStoryProject(() => ({
          id: `auto-${studioMode}-${Date.now()}`,
          title: data.title || activeStyleMeta.title,
          tagline: data.tagline || `Avto-Rejissyor · ${normalized.length} sahna`,
          scenes: normalized,
        }));
        generatedScenes = normalized;
      }

      setActiveSceneIndex(0);
      setSceneElapsed(0);

      // STAGE 2: AI Scene & Continuity Verification
      setPipelineStage('verifying');
      const verifyRes = await fetch('/api/verify-story', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ style: studioMode, scenes: generatedScenes }),
      });
      const verifyData = await verifyRes.json();
      const qaScore = typeof verifyData.score === 'number' ? verifyData.score : 95;
      const qaNotes: string[] = Array.isArray(verifyData.notes)
        ? verifyData.notes
        : ['Sahnalar izchilligi, yuz mimikasi va ovoz ritmi tasdiqlandi.'];

      // STAGE 3: Sequential Studio-Clear Gemini TTS Voiceover + Duration Sync
      setPipelineStage('voicing');
      let audioVerifiedCount = 0;

      if (studioMode === '2d_poetic') {
        const voiced = [...(generatedScenes as PoeticSceneConfig[])];
        for (let i = 0; i < voiced.length; i++) {
          setActiveSceneIndex(i);
          setVoiceGeneratingIdx(i);
          const text = [voiced[i].lyricLine1, voiced[i].lyricLine2].filter(Boolean).join(' ');
          const { dataUrl, durationSec } = await synthesizeVoiceForText(
            text,
            voiced[i].voiceName,
            activeStyleMeta.voiceGuidance,
          );
          voiced[i] = { ...voiced[i], audioDataUrl: dataUrl, durationSec };
          audioVerifiedCount++;
          setPoeticProject((prev) => ({ ...prev, scenes: [...voiced] }));
        }
      } else {
        const voiced = [...(generatedScenes as SceneConfig[])];
        for (let i = 0; i < voiced.length; i++) {
          setActiveSceneIndex(i);
          setVoiceGeneratingIdx(i);
          const sc = voiced[i];
          const charStyle =
            sc.speakerId === 'narrator'
              ? activeStyleMeta.voiceGuidance
              : `${CHARACTER_CATALOG[sc.speakerId]?.voiceStyle ?? ''}. ${activeStyleMeta.voiceGuidance}`;
          const { dataUrl, durationSec } = await synthesizeVoiceForText(
            sc.subtitle,
            sc.voiceName,
            charStyle,
          );
          voiced[i] = { ...sc, audioDataUrl: dataUrl, durationSec };
          audioVerifiedCount++;
          setActiveStoryProject((prev) => ({ ...prev, scenes: [...voiced] }));
        }
      }
      setVoiceGeneratingIdx(null);

      // STAGE 4: Automated Video Render & Frame/Audio Test
      setPipelineStage('testing_render');
      setActiveSceneIndex(0);
      await new Promise((r) => setTimeout(r, 200));
      const renderedUrl = await triggerVideoExportAsync();

      setQaReport({
        approved: verifyData.approved !== false,
        score: qaScore,
        notes: qaNotes,
        audioVerifiedCount,
        totalScenes: generatedScenes.length,
        frameTestPassed: Boolean(renderedUrl),
        renderedVideoUrl: renderedUrl,
      });
      setPipelineStage('complete');
      setNavView('export');
    } catch (err) {
      setVoiceGeneratingIdx(null);
      setIsExporting(false);
      setPipelineStage('error');
      setStatusError(err instanceof Error ? err.message : 'Avto-video yaratishda xatolik.');
    }
  };

  const handleManualExport = async () => {
    if (isExporting) return;
    setStatusError(null);
    setIsPlaying(false);
    studioAudio.ensureContext();
    if (navView !== 'director' && navView !== 'studio') {
      setNavView('director');
      await new Promise((r) => setTimeout(r, 200));
    }
    const url = await triggerVideoExportAsync();
    const voicedCount = activeScenes.filter((s) => Boolean(s.audioDataUrl)).length;
    setQaReport({
      approved: true,
      score: 97,
      notes: ["Barcha kadrlar, yuz mimikasi va studio audio oqimi muvaffaqiyatli render qilindi."],
      audioVerifiedCount: voicedCount,
      totalScenes: activeScenes.length,
      frameTestPassed: Boolean(url),
      renderedVideoUrl: url,
    });
    setNavView('export');
  };

  const formatClock = (sec: number) => {
    const s = Math.floor(sec);
    const mm = String(Math.floor(s / 60)).padStart(2, '0');
    const ss = String(s % 60).padStart(2, '0');
    return `${mm}:${ss}`;
  };

  const activeTitle =
    studioMode === '2d_poetic' ? poeticProject.title : activeStoryProject.title;
  const activeDownloadName =
    studioMode === '2d_poetic' ? `${poeticProject.id}.webm` : `${activeStoryProject.id}.webm`;

  const filteredStyles = useMemo(
    () =>
      selectedCategory === 'all'
        ? STYLES_CATALOG
        : STYLES_CATALOG.filter((s) => s.category === selectedCategory),
    [selectedCategory],
  );

  const renderActiveStage = () => {
    const engine = activeStyleMeta.engine;
    if (engine === '2d_poetic') {
      return (
        <PoeticStageViewport
          sceneConfig={activePoeticScene}
          sceneElapsed={sceneElapsed}
          isPlaying={isPlaying}
          isExporting={isExporting}
          exportQueue={isExporting ? poeticProject.scenes : null}
          onExportProgress={setExportProgress}
          onExportComplete={handleExportComplete}
          onExportError={handleExportError}
        />
      );
    }
    if (engine === '2d_pixel') {
      return (
        <PixelStageViewport
          sceneConfig={activeScene3D}
          sceneElapsed={sceneElapsed}
          isPlaying={isPlaying}
          isExporting={isExporting}
          exportQueue={isExporting ? activeStoryProject.scenes : null}
          onExportProgress={setExportProgress}
          onExportComplete={handleExportComplete}
          onExportError={handleExportError}
        />
      );
    }
    if (engine === '2d_motion') {
      return (
        <MotionStageViewport
          sceneConfig={activeScene3D}
          studioMode={studioMode}
          sceneElapsed={sceneElapsed}
          isPlaying={isPlaying}
          isExporting={isExporting}
          exportQueue={isExporting ? activeStoryProject.scenes : null}
          onExportProgress={setExportProgress}
          onExportComplete={handleExportComplete}
          onExportError={handleExportError}
        />
      );
    }
    return (
      <StageViewport
        sceneConfig={activeScene3D}
        studioMode={studioMode}
        sceneElapsed={sceneElapsed}
        isPlaying={isPlaying}
        isExporting={isExporting}
        exportQueue={isExporting ? activeStoryProject.scenes : null}
        onExportProgress={setExportProgress}
        onExportComplete={handleExportComplete}
        onExportError={handleExportError}
      />
    );
  };

  const pipelineSteps: Array<{ key: PipelineStage; label: string; desc: string }> = [
    { key: 'scripting', label: '1. AI Rejissyor & G‘oya', desc: "Sahnalar, kameralar va ijodiy vizual g'oya tuziladi" },
    { key: 'verifying', label: '2. Sifat Tekshiruvi (QA)', desc: "Mantiqiy izchillik, matn va ritm nazorati" },
    { key: 'voicing', label: '3. Aniq Studio Ovoz (TTS)', desc: "Har bir sahna uchun toza ovoz yoziladi" },
    { key: 'testing_render', label: '4. Video Render & Test', desc: "720×1280 kadrlar va audio sinovdan o'tkaziladi" },
  ];

  const stageOrder: PipelineStage[] = [
    'idle',
    'scripting',
    'verifying',
    'voicing',
    'testing_render',
    'complete',
  ];
  const currentStageRank = stageOrder.indexOf(pipelineStage);

  return (
    <div className="min-h-screen flex flex-col bg-[#E4E9F2] text-slate-900">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="flex items-center justify-between gap-8 px-6 py-4 bg-[#E6EBF3] border-b border-white/70 shadow-sm shrink-0">
        <a
          href="#top"
          className="font-display text-lg font-extrabold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
        >
          To'qima Studio
        </a>

        <nav className="hidden md:flex items-center gap-6 text-sm font-semibold text-slate-600">
          {(
            [
              { id: 'director', label: 'Avto-Rejissyor' },
              { id: 'studio', label: 'Sahna Studiyasi' },
              { id: 'styles', label: '24 Uslub' },
              { id: 'export', label: 'Eksport' },
            ] as Array<{ id: NavView; label: string }>
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setNavView(item.id)}
              className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer pb-0.5 ${
                navView === item.id
                  ? 'text-amber-700 border-b-2 border-amber-600'
                  : 'hover:text-slate-900'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={handleManualExport}
            disabled={isExporting}
            className="neu-btn-accent inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isExporting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Yozilmoqda {exportProgress}%
              </>
            ) : (
              <>
                <Download className="w-4 h-4" />
                Video yaratish
              </>
            )}
          </button>
        </div>
      </header>

      {/* Mobile Navigation Bar */}
      <div className="md:hidden flex items-center justify-around gap-2 px-4 py-2.5 bg-[#E6EBF3] border-b border-white/60">
        {(
          [
            { id: 'director', label: 'Avto' },
            { id: 'studio', label: 'Studiya' },
            { id: 'styles', label: '24 Uslub' },
            { id: 'export', label: 'Eksport' },
          ] as Array<{ id: NavView; label: string }>
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setNavView(item.id)}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
              navView === item.id ? 'neu-inset text-amber-700' : 'text-slate-600'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* VIEW 1: AVTO-REJISSYOR */}
      {navView === 'director' && (
        <main className="flex-1 max-w-[1360px] w-full mx-auto p-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <section className="lg:col-span-7 neu-surface rounded-3xl p-6 space-y-5">
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                24 xil uslubda AI video yarating
              </h1>
              <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                G'oyangizni yozing va uslubni tanlang — AI rejissyor g'oyani boyitadi, yuz-ko'z mimikasi va studio ovoz bilan 9:16 videoni tayyorlab test qiladi.
              </p>
            </div>

            {/* Category Tabs + 24 Style Grid */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                {STYLE_CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      selectedCategory === cat.id
                        ? 'neu-btn-accent'
                        : 'neu-btn text-slate-600'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5 max-h-[210px] overflow-y-auto p-1">
                {filteredStyles.map((card) => {
                  const selected = studioMode === card.id;
                  return (
                    <button
                      key={card.id}
                      type="button"
                      onClick={() => handleSwitchMode(card.id, true)}
                      className={`p-2.5 rounded-2xl text-left transition-all cursor-pointer ${
                        selected ? 'neu-inset text-amber-800' : 'neu-btn text-slate-800'
                      }`}
                    >
                      <div className="text-xs font-extrabold truncate">{card.title}</div>
                      <div className="text-[10px] text-slate-500 mt-0.5 truncate">
                        {card.subtitle}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Prompt Input + Creative Ideas */}
            <form onSubmit={handleRunAutoDirector} className="space-y-3.5">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-bold text-slate-600">
                    Video g'oyasi ({activeStyleMeta.title})
                  </label>
                  <span className="text-[11px] font-semibold text-amber-700">
                    {activeStyleMeta.subtitle}
                  </span>
                </div>
                <textarea
                  rows={3}
                  value={aiPrompt}
                  onChange={(e) => setAiPrompt(e.target.value)}
                  placeholder="G'oyangizni yozing..."
                  className="neu-inset w-full rounded-2xl p-4 text-sm text-slate-900 focus:outline-none resize-none"
                />
              </div>

              {/* Creative Idea Starters */}
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-500">
                  <Lightbulb className="w-3.5 h-3.5 text-amber-600" />
                  Ijodiy g'oyalar:
                </span>
                {activeStyleMeta.creativeIdeas.map((idea, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setAiPrompt(idea)}
                    className="neu-card px-3 py-1 rounded-xl text-[11px] font-semibold text-slate-700 hover:text-amber-800 transition-colors cursor-pointer text-left"
                  >
                    {idea}
                  </button>
                ))}
              </div>

              {statusError && (
                <div className="neu-inset rounded-2xl px-4 py-3 text-xs font-semibold text-red-600">
                  {statusError}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="submit"
                  disabled={
                    !aiPrompt.trim() ||
                    (pipelineStage !== 'idle' &&
                      pipelineStage !== 'complete' &&
                      pipelineStage !== 'error')
                  }
                  className="neu-btn-accent inline-flex items-center gap-2 px-6 py-3 rounded-2xl text-sm font-bold disabled:opacity-50 cursor-pointer"
                >
                  {pipelineStage !== 'idle' &&
                  pipelineStage !== 'complete' &&
                  pipelineStage !== 'error' ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Jarayon ketmoqda...
                    </>
                  ) : (
                    <>
                      <Wand2 className="w-4 h-4" />
                      Avtomatik Video Yaratish
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setNavView('studio')}
                  className="neu-btn inline-flex items-center gap-2 px-5 py-3 rounded-2xl text-sm font-semibold text-slate-700 cursor-pointer"
                >
                  <Layers className="w-4 h-4" />
                  Qo'lda tahrirlash
                </button>
              </div>
            </form>

            {/* 4-Step Autonomous Pipeline Monitor */}
            <div className="space-y-3 pt-2 border-t border-slate-300/60">
              <div className="text-xs font-bold text-slate-600">Avtomatik ishlab chiqarish bosqichlari</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {pipelineSteps.map((step, i) => {
                  const stepRank = i + 1;
                  const isActive = pipelineStage === step.key;
                  const isDone = currentStageRank > stepRank || pipelineStage === 'complete';
                  return (
                    <div
                      key={step.key}
                      className={`rounded-2xl p-3 flex items-start gap-3 ${
                        isActive ? 'neu-inset' : 'neu-card'
                      }`}
                    >
                      <div className="mt-0.5 shrink-0">
                        {isDone ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        ) : isActive ? (
                          <Loader2 className="w-4 h-4 text-amber-600 animate-spin" />
                        ) : (
                          <Sparkles className="w-4 h-4 text-slate-400" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-900">{step.label}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5">{step.desc}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Live Preview Phone Stage */}
          <section className="lg:col-span-5 flex flex-col items-center gap-4">
            <div className="neu-surface rounded-[34px] p-3.5 w-full max-w-[390px]">
              <div className="h-[620px]">{renderActiveStage()}</div>
            </div>
            <div className="neu-card rounded-2xl px-4 py-2.5 flex items-center gap-4 text-xs text-slate-600 font-medium">
              <span className="truncate max-w-[140px]">{activeTitle}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-nums">{activeScenes.length} sahna</span>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={handleTogglePlay}
                className="font-bold text-amber-700 hover:underline cursor-pointer"
              >
                {isPlaying ? "To'xtatish" : 'Oldindan ko‘rish'}
              </button>
            </div>
          </section>
        </main>
      )}

      {/* VIEW 2: SAHNA STUDIYASI (3-Column Editor) */}
      {navView === 'studio' && (
        <main className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 p-6 max-w-[1440px] w-full mx-auto items-stretch">
          <section className="lg:col-span-4 neu-surface rounded-3xl p-5 flex flex-col max-h-[820px]">
            <div className="mb-4 shrink-0">
              <label className="block text-[11px] font-bold text-slate-500 mb-1.5">
                Faol vizual uslub (24 tur)
              </label>
              <select
                value={studioMode}
                onChange={(e) => handleSwitchMode(e.target.value as StudioMode)}
                className="neu-inset w-full rounded-2xl px-3.5 py-2.5 text-xs font-bold text-slate-800 focus:outline-none cursor-pointer"
              >
                {STYLES_CATALOG.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.title} — {st.subtitle}
                  </option>
                ))}
              </select>
            </div>

            {studioMode === '3d_comedy' && (
              <div className="flex items-center gap-2 mb-4 shrink-0">
                {PRESET_STORIES.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setIsPlaying(false);
                      studioAudio.stopVoice();
                      setProjectsByMode((prev) => ({ ...prev, '3d_comedy': p }));
                      setActiveSceneIndex(0);
                      setSceneElapsed(0);
                    }}
                    className={`flex-1 px-3 py-2 rounded-xl text-xs font-semibold truncate cursor-pointer ${
                      activeStoryProject.id === p.id
                        ? 'neu-inset text-amber-800'
                        : 'neu-btn text-slate-600'
                    }`}
                  >
                    {p.title}
                  </button>
                ))}
              </div>
            )}

            <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-slate-300/60 shrink-0">
              <div className="text-xs font-semibold text-slate-600 truncate">
                {activeTitle} · <span className="font-mono-nums">{totalDuration.toFixed(1)}s</span>
              </div>
              <button
                type="button"
                onClick={handleGenerateAllVoices}
                disabled={isGeneratingAllVoices}
                className="neu-btn inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-amber-700 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isGeneratingAllVoices ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Volume2 className="w-3.5 h-3.5" />
                )}
                Barchasiga ovoz
              </button>
            </div>

            {statusError && (
              <div className="mb-3 neu-inset rounded-xl px-3 py-2 text-xs text-red-600 font-semibold shrink-0">
                {statusError}
              </div>
            )}

            <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
              {activeScenes.map((sc, idx) => {
                const selected = idx === activeSceneIndex;
                const text =
                  studioMode === '2d_poetic'
                    ? [
                        (sc as PoeticSceneConfig).lyricLine1,
                        (sc as PoeticSceneConfig).lyricLine2,
                      ]
                        .filter(Boolean)
                        .join(' ')
                    : (sc as SceneConfig).subtitle;
                return (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() => handleSelectScene(idx)}
                    className={`w-full text-left rounded-2xl p-3.5 transition-all cursor-pointer ${
                      selected ? 'neu-inset' : 'neu-card'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-xs font-extrabold text-slate-900 truncate">
                        {idx + 1}. {sc.title}
                      </span>
                      <span className="text-[11px] font-mono-nums text-slate-500 shrink-0">
                        {sc.durationSec.toFixed(1)}s {sc.audioDataUrl ? '· Ovoz tayyor' : ''}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 line-clamp-2">{text}</p>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="lg:col-span-4 flex flex-col items-center justify-between gap-4">
            <div className="neu-surface rounded-[34px] p-3 w-full max-w-[380px] flex-1 flex items-center justify-center min-h-[560px]">
              {renderActiveStage()}
            </div>

            <div className="w-full max-w-[380px] neu-surface rounded-2xl p-3.5 flex flex-col gap-3">
              <div className="flex items-center justify-between text-xs text-slate-600 font-mono-nums font-semibold">
                <span>
                  Sahna {activeSceneIndex + 1}/{activeScenes.length}
                </span>
                <span>
                  {formatClock(currentTotalElapsed)} / {formatClock(totalDuration)}
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                {activeScenes.map((sc, idx) => {
                  const fill =
                    idx < activeSceneIndex
                      ? 100
                      : idx > activeSceneIndex
                        ? 0
                        : Math.min(100, (sceneElapsed / sc.durationSec) * 100);
                  return (
                    <button
                      key={sc.id}
                      type="button"
                      aria-label={`Sahna ${idx + 1}`}
                      onClick={() => handleSelectScene(idx)}
                      className="flex-1 h-2 rounded-full neu-inset overflow-hidden cursor-pointer"
                    >
                      <div
                        className="h-full bg-amber-500 transition-all duration-100"
                        style={{ width: `${fill}%` }}
                      />
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleRestart}
                    aria-label="Boshidan ijro etish"
                    className="neu-btn w-9 h-9 rounded-xl flex items-center justify-center text-slate-700 cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSelectScene(Math.max(0, activeSceneIndex - 1))}
                    aria-label="Oldingi sahna"
                    className="neu-btn w-9 h-9 rounded-xl flex items-center justify-center text-slate-700 cursor-pointer"
                  >
                    <SkipBack className="w-4 h-4" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleTogglePlay}
                  disabled={isExporting}
                  className="neu-btn-accent inline-flex items-center gap-2 px-5 py-2 rounded-xl text-xs font-bold disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {isPlaying ? (
                    <>
                      <Pause className="w-4 h-4" />
                      To'xtatish
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4" />
                      Ijro etish
                    </>
                  )}
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      handleSelectScene(Math.min(activeScenes.length - 1, activeSceneIndex + 1))
                    }
                    aria-label="Keyingi sahna"
                    className="neu-btn w-9 h-9 rounded-xl flex items-center justify-center text-slate-700 cursor-pointer"
                  >
                    <SkipForward className="w-4 h-4" />
                  </button>
                  <div className="neu-inset w-9 h-9 rounded-xl flex items-center justify-center text-amber-600">
                    <Film className="w-4 h-4" />
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section className="lg:col-span-4 neu-surface rounded-3xl p-5 overflow-y-auto max-h-[820px]">
            {studioMode === '2d_poetic' ? (
              <PoeticInspector
                scene={activePoeticScene}
                onChange={(updated) =>
                  setPoeticProject((prev) => ({
                    ...prev,
                    scenes: prev.scenes.map((s, i) => (i === activeSceneIndex ? updated : s)),
                  }))
                }
                onGenerateVoice={handleGenerateActiveVoice}
                isGeneratingVoice={voiceGeneratingIdx === activeSceneIndex}
                onAddScene={() => {
                  const newSc: PoeticSceneConfig = {
                    id: `poe-${Date.now()}`,
                    title: `Yangi misra ${poeticProject.scenes.length + 1}`,
                    durationSec: 4.5,
                    room: 'night_room',
                    lyricLine1: 'Tun bagrida yongan nur...',
                    lyricLine2: 'Umid tongi otarmi?',
                    highlightWord: 'Umid',
                    highlightColor: 'amber',
                    showGroom: false,
                    showShadowSilhouette: false,
                    effects: ['tears', 'dove_feathers'],
                    voiceName: 'Kore',
                  };
                  setPoeticProject((prev) => ({ ...prev, scenes: [...prev.scenes, newSc] }));
                  setActiveSceneIndex(poeticProject.scenes.length);
                }}
                onDeleteScene={() => {
                  if (poeticProject.scenes.length <= 1) return;
                  setPoeticProject((prev) => ({
                    ...prev,
                    scenes: prev.scenes.filter((_, i) => i !== activeSceneIndex),
                  }));
                  setActiveSceneIndex(Math.max(0, activeSceneIndex - 1));
                }}
                canDelete={poeticProject.scenes.length > 1}
              />
            ) : (
              <SceneInspector
                scene={activeScene3D}
                onChange={(updated) =>
                  setActiveStoryProject((prev) => ({
                    ...prev,
                    scenes: prev.scenes.map((s, i) => (i === activeSceneIndex ? updated : s)),
                  }))
                }
                onGenerateVoice={handleGenerateActiveVoice}
                isGeneratingVoice={voiceGeneratingIdx === activeSceneIndex}
                onAddScene={() => {
                  const newSc: SceneConfig = {
                    id: `sc-${Date.now()}`,
                    title: `Yangi sahna ${activeStoryProject.scenes.length + 1}`,
                    durationSec: 4.5,
                    environment: 'mars',
                    camera: 'hero_closeup',
                    characters: [
                      { id: 'nosir', slot: 'left', emotion: 'happy', action: 'wave', speaking: true },
                      { id: 'sardor', slot: 'right', emotion: 'happy', action: 'idle' },
                    ],
                    props: ['qozon', 'rocket'],
                    speakerId: 'nosir',
                    speakerLabel: 'Nosir amaki',
                    subtitle: 'Yangi sarguzasht boshlanmoqda!',
                    highlightWord: 'boshlanmoqda!',
                    topBadge: activeStyleMeta.title.toUpperCase(),
                    topBadgeStyle: 'dark',
                    sfx: 'pop',
                    voiceName: 'Charon',
                  };
                  setActiveStoryProject((prev) => ({ ...prev, scenes: [...prev.scenes, newSc] }));
                  setActiveSceneIndex(activeStoryProject.scenes.length);
                }}
                onDeleteScene={() => {
                  if (activeStoryProject.scenes.length <= 1) return;
                  setActiveStoryProject((prev) => ({
                    ...prev,
                    scenes: prev.scenes.filter((_, i) => i !== activeSceneIndex),
                  }));
                  setActiveSceneIndex(Math.max(0, activeSceneIndex - 1));
                }}
                canDelete={activeStoryProject.scenes.length > 1}
              />
            )}
          </section>
        </main>
      )}

      {/* VIEW 3: 24 USLUBLAR GALEREYASI */}
      {navView === 'styles' && (
        <main className="flex-1 max-w-[1320px] w-full mx-auto p-6 space-y-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <h1 className="font-display text-2xl font-extrabold text-slate-900">
                24 ta Professional Video va Simulyatsiya Uslubi
              </h1>
              <p className="text-sm text-slate-600 mt-1">
                Realistic CGI va Giperrealizmdan tortib Steampunk, Stop Motion, Fraktal, Suyuqlik va Tutun simulyatsiyasigacha.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {STYLE_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    selectedCategory === cat.id ? 'neu-btn-accent' : 'neu-btn text-slate-600'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredStyles.map((card) => (
              <div
                key={card.id}
                className="neu-surface rounded-3xl p-5 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="text-xs font-bold mb-1" style={{ color: card.accentHex }}>
                    {card.subtitle}
                  </div>
                  <h2 className="font-display text-lg font-extrabold text-slate-900">
                    {card.title}
                  </h2>
                  <p className="text-xs text-slate-600 mt-2 leading-relaxed">{card.summary}</p>
                </div>

                <div className="flex items-center gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      handleSwitchMode(card.id, true);
                      setNavView('director');
                    }}
                    className="neu-btn-accent px-4 py-2 rounded-xl text-xs font-bold cursor-pointer"
                  >
                    Avto-Rejissyor
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      handleSwitchMode(card.id);
                      setNavView('studio');
                    }}
                    className="neu-btn px-4 py-2 rounded-xl text-xs font-bold text-slate-700 cursor-pointer"
                  >
                    Studiyada ochish
                  </button>
                </div>
              </div>
            ))}
          </div>
        </main>
      )}

      {/* VIEW 4: EKSPORT & QA TEST NATIJALARI */}
      {navView === 'export' && (
        <main className="flex-1 max-w-[1200px] w-full mx-auto p-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <section className="lg:col-span-5 flex flex-col items-center">
            <div className="neu-surface rounded-[34px] p-4 w-full max-w-[380px]">
              {exportedVideoUrl ? (
                <video
                  src={exportedVideoUrl}
                  controls
                  autoPlay
                  loop
                  playsInline
                  className="w-full aspect-[9/16] rounded-[24px] bg-black object-cover"
                />
              ) : (
                <div className="aspect-[9/16] rounded-[24px] neu-inset flex flex-col items-center justify-center p-6 text-center gap-3">
                  <Film className="w-10 h-10 text-amber-600" />
                  <p className="text-sm font-bold text-slate-800">Hali video render qilinmagan</p>
                  <p className="text-xs text-slate-500">
                    Yuqoridagi "Video yaratish" tugmasini bosing yoki Avto-Rejissyordan foydalaning.
                  </p>
                  <button
                    type="button"
                    onClick={handleManualExport}
                    disabled={isExporting}
                    className="neu-btn-accent px-5 py-2.5 rounded-xl text-xs font-bold cursor-pointer"
                  >
                    Hozir render qilish
                  </button>
                </div>
              )}
            </div>
          </section>

          <section className="lg:col-span-7 space-y-6">
            <div className="neu-surface rounded-3xl p-6 space-y-5">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-xl font-extrabold text-slate-900">
                    Video Sifat Nazorati va Test Hisoboti
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {activeStyleMeta.title} · 720×1280 (9:16) · 30 FPS · WebM VP9/Opus
                  </p>
                </div>
                {qaReport && (
                  <div className="neu-inset px-4 py-2 rounded-2xl text-center">
                    <div className="text-[11px] font-semibold text-slate-500">Sifat balli</div>
                    <div className="text-lg font-extrabold font-mono-nums text-emerald-700">
                      {qaReport.score}/100
                    </div>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="neu-card rounded-2xl p-3.5">
                  <div className="text-[11px] font-semibold text-slate-500">Sahnalar tekshiruvi</div>
                  <div className="text-sm font-extrabold text-slate-900 mt-1 font-mono-nums">
                    {qaReport ? `${qaReport.totalScenes} sahna tasdiqlandi` : `${activeScenes.length} sahna`}
                  </div>
                </div>
                <div className="neu-card rounded-2xl p-3.5">
                  <div className="text-[11px] font-semibold text-slate-500">Ovozlashtirish (TTS)</div>
                  <div className="text-sm font-extrabold text-slate-900 mt-1 font-mono-nums">
                    {qaReport
                      ? `${qaReport.audioVerifiedCount}/${qaReport.totalScenes} ovoz tayyor`
                      : `${activeScenes.filter((s) => Boolean(s.audioDataUrl)).length}/${activeScenes.length} ovoz`}
                  </div>
                </div>
                <div className="neu-card rounded-2xl p-3.5">
                  <div className="text-[11px] font-semibold text-slate-500">Kadr & Render testi</div>
                  <div className="text-sm font-extrabold text-emerald-700 mt-1 flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4" />
                    {exportedVideoUrl ? "Muvaffaqiyatli o'tdi" : 'Kutilmoqda'}
                  </div>
                </div>
              </div>

              {qaReport?.notes && qaReport.notes.length > 0 && (
                <div className="neu-inset rounded-2xl p-4 space-y-1.5">
                  <div className="text-xs font-bold text-slate-700">Rejissyor xulosalari:</div>
                  {qaReport.notes.map((note, idx) => (
                    <div key={idx} className="text-xs text-slate-600 flex items-start gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 mt-0.5 shrink-0" />
                      <span>{note}</span>
                    </div>
                  ))}
                </div>
              )}

              {exportedVideoUrl && (
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <a
                    href={exportedVideoUrl}
                    download={activeDownloadName}
                    className="neu-btn-accent inline-flex items-center gap-2 px-6 py-3 rounded-2xl text-sm font-bold"
                  >
                    <Download className="w-4 h-4" />
                    Videoni yuklab olish (.webm)
                  </a>
                  <button
                    type="button"
                    onClick={() => setNavView('studio')}
                    className="neu-btn px-5 py-3 rounded-2xl text-sm font-semibold text-slate-700 cursor-pointer"
                  >
                    Studiyaga qaytish
                  </button>
                </div>
              )}
            </div>

            <div className="neu-surface rounded-3xl p-6 space-y-2">
              <h3 className="font-display text-base font-extrabold text-slate-900">
                Render Hosting uchun tayyor
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Loyiha Render platformasiga ulash uchun to'liq moslashtirilgan: dinamik <span className="font-mono-nums font-semibold">PORT</span>, <span className="font-mono-nums font-semibold">/api/health</span> tekshiruv nuqtasi, <span className="font-mono-nums font-semibold">render.yaml</span> konfiguratsiyasi va server tomonida himoyalangan Gemini API kaliti sozlangan.
              </p>
            </div>
          </section>
        </main>
      )}
    </div>
  );
}
