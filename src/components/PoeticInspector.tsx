import React from 'react';
import { Loader2, Plus, Trash2, Volume2 } from 'lucide-react';
import { PoeticEffectType, PoeticRoomType, PoeticSceneConfig, VoiceName } from '../types/story';

interface PoeticInspectorProps {
  scene: PoeticSceneConfig;
  onChange: (updated: PoeticSceneConfig) => void;
  onGenerateVoice: () => void;
  isGeneratingVoice: boolean;
  onAddScene: () => void;
  onDeleteScene: () => void;
  canDelete: boolean;
}

const ROOM_OPTIONS: Array<{ id: PoeticRoomType; label: string }> = [
  { id: 'night_room', label: 'Tun xonasi (Oy nuri)' },
  { id: 'warm_room', label: 'Xotira xonasi (Tokcha)' },
  { id: 'sunrise_door', label: 'Ochilgan eshik (Quyosh)' },
  { id: 'eclipse_void', label: 'Yakuniy quyosh & pat' },
];

const EFFECT_OPTIONS: Array<{ id: PoeticEffectType; label: string }> = [
  { id: 'tears', label: "Ko'z yoshi" },
  { id: 'dove_feathers', label: 'Oq kabutar & patlar' },
  { id: 'shadow_ravens', label: "Qarg'alar to'dasi" },
  { id: 'candle_glow', label: 'Sham nuri' },
  { id: 'door_open', label: 'Ochiluvchi eshik' },
  { id: 'sun_orb', label: 'Oltin quyosh' },
];

const VOICE_OPTIONS: Array<{ id: VoiceName; label: string }> = [
  { id: 'Kore', label: 'Kore (Ayol lirik ovoz)' },
  { id: 'Zephyr', label: 'Zephyr (Mayin hikoyachi)' },
  { id: 'Charon', label: 'Charon (Chuqur ovoz)' },
];

export const PoeticInspector: React.FC<PoeticInspectorProps> = ({
  scene,
  onChange,
  onGenerateVoice,
  isGeneratingVoice,
  onAddScene,
  onDeleteScene,
  canDelete,
}) => {
  const toggleEffect = (eff: PoeticEffectType) => {
    const exists = scene.effects.includes(eff);
    onChange({
      ...scene,
      effects: exists ? scene.effects.filter((e) => e !== eff) : [...scene.effects, eff],
    });
  };

  return (
    <div className="flex flex-col gap-5 text-sm text-slate-800">
      <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-300/60">
        <div className="min-w-0">
          <h2 className="font-display text-base font-bold text-slate-900 truncate">2D Poetik sahna</h2>
          <p className="text-xs text-slate-500 font-mono-nums">
            {scene.durationSec.toFixed(1)}s · {scene.effects.length} effekt
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onAddScene}
            className="neu-btn inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-700 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Yangi
          </button>
          {canDelete && (
            <button
              type="button"
              onClick={onDeleteScene}
              aria-label="Sahna o'chirish"
              className="neu-btn inline-flex items-center justify-center w-8 h-8 rounded-xl text-red-600 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      <div className="space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Xona / Muhit</label>
            <select
              value={scene.room}
              onChange={(e) => onChange({ ...scene, room: e.target.value as PoeticRoomType })}
              className="neu-inset w-full rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none"
            >
              {ROOM_OPTIONS.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Davomiyligi (sek)</label>
            <input
              type="number"
              min={2}
              max={15}
              step={0.5}
              value={scene.durationSec}
              onChange={(e) =>
                onChange({ ...scene, durationSec: Math.max(2, Math.min(15, Number(e.target.value) || 4.5)) })
              }
              className="neu-inset w-full rounded-xl px-3 py-2 text-xs text-slate-900 font-mono-nums focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">1-misra (She'r qatori)</label>
          <input
            type="text"
            value={scene.lyricLine1}
            onChange={(e) => onChange({ ...scene, lyricLine1: e.target.value, audioDataUrl: undefined })}
            className="neu-inset w-full rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">2-misra (ixtiyoriy)</label>
          <input
            type="text"
            value={scene.lyricLine2 ?? ''}
            onChange={(e) => onChange({ ...scene, lyricLine2: e.target.value, audioDataUrl: undefined })}
            className="neu-inset w-full rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Ajratilgan so'z</label>
            <input
              type="text"
              value={scene.highlightWord}
              onChange={(e) => onChange({ ...scene, highlightWord: e.target.value })}
              className="neu-inset w-full rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Ajratish rangi</label>
            <select
              value={scene.highlightColor}
              onChange={(e) =>
                onChange({ ...scene, highlightColor: e.target.value as 'crimson' | 'amber' })
              }
              className="neu-inset w-full rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none"
            >
              <option value="crimson">Qizil (Dramatik)</option>
              <option value="amber">Oltin (Nurli)</option>
            </select>
          </div>
        </div>

        <div className="flex items-end gap-2 pt-1">
          <div className="flex-1">
            <label className="block text-xs font-semibold text-slate-600 mb-1">AI Lirik Ovoz (TTS)</label>
            <select
              value={scene.voiceName}
              onChange={(e) =>
                onChange({ ...scene, voiceName: e.target.value as VoiceName, audioDataUrl: undefined })
              }
              className="neu-inset w-full rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none"
            >
              {VOICE_OPTIONS.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.label}
                </option>
              ))}
            </select>
          </div>
          <button
            type="button"
            onClick={onGenerateVoice}
            disabled={isGeneratingVoice}
            className="neu-btn-accent inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isGeneratingVoice ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Volume2 className="w-3.5 h-3.5" />
            )}
            {scene.audioDataUrl ? 'Qayta yozish' : 'Ovoz yozish'}
          </button>
        </div>
      </div>

      <div className="space-y-2 pt-3 border-t border-slate-300/60">
        <label className="block text-xs font-semibold text-slate-600">Personajlar va soya</label>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => onChange({ ...scene, showGroom: !scene.showGroom })}
            className={`px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
              scene.showGroom ? 'neu-inset text-amber-700' : 'neu-btn text-slate-600'
            }`}
          >
            Yigit (Choponda)
          </button>
          <button
            type="button"
            onClick={() =>
              onChange({ ...scene, showShadowSilhouette: !scene.showShadowSilhouette })
            }
            className={`px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
              scene.showShadowSilhouette ? 'neu-inset text-red-600' : 'neu-btn text-slate-600'
            }`}
          >
            Bahaybat soya
          </button>
        </div>
      </div>

      <div className="space-y-2 pt-3 border-t border-slate-300/60">
        <label className="block text-xs font-semibold text-slate-600">Vizual effektlar</label>
        <div className="flex flex-wrap gap-2">
          {EFFECT_OPTIONS.map((eff) => {
            const active = scene.effects.includes(eff.id);
            return (
              <button
                key={eff.id}
                type="button"
                onClick={() => toggleEffect(eff.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                  active ? 'neu-btn-accent' : 'neu-btn text-slate-600'
                }`}
              >
                {eff.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
