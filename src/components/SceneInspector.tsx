import React from 'react';
import { Volume2, Loader2, Plus, Trash2 } from 'lucide-react';
import { CHARACTER_CATALOG } from '../data/presets';
import {
  ActionType,
  CameraPreset,
  CharacterId,
  EmotionType,
  EnvironmentType,
  PropId,
  SceneConfig,
  SfxType,
  VoiceName,
} from '../types/story';

interface SceneInspectorProps {
  scene: SceneConfig;
  onChange: (updated: SceneConfig) => void;
  onGenerateVoice: () => void;
  isGeneratingVoice: boolean;
  onAddScene: () => void;
  onDeleteScene: () => void;
  canDelete: boolean;
}

const ENVIRONMENTS: Array<{ id: EnvironmentType; label: string }> = [
  { id: 'mars', label: 'Mars yuzasi' },
  { id: 'teahouse', label: 'Choyxona' },
  { id: 'lab', label: 'Laboratoriya' },
  { id: 'space', label: 'Koinot (Sayyora)' },
];

const CAMERAS: Array<{ id: CameraPreset; label: string }> = [
  { id: 'group_wide', label: 'Keng plan' },
  { id: 'hero_closeup', label: 'Yaqin portret' },
  { id: 'medium_duo', label: "O'rta juftlik" },
  { id: 'planet_orbit', label: 'Sayyora rakursi' },
  { id: 'dramatic_low', label: 'Pastdan rakurs' },
];

const PROPS_LIST: Array<{ id: PropId; label: string }> = [
  { id: 'rocket', label: 'Raketa' },
  { id: 'qozon', label: "Qozon & o'choq" },
  { id: 'korpacha_tea', label: "Ko'rpacha & choy" },
  { id: 'lagan_osh', label: 'Lagan osh' },
  { id: 'darvoza', label: '2 qavat Darvoza' },
  { id: 'ufo', label: 'NLO (Uchar tarelka)' },
  { id: 'taxi_ufo', label: 'Taksi NLO' },
  { id: 'garden_crops', label: 'Ekinlar & qovun' },
  { id: 'suitcase', label: 'Chamadon' },
  { id: 'holo_board', label: 'Lab stoli' },
  { id: 'wedding_karnay', label: "To'y karnaylari" },
];

const EMOTIONS: Array<{ id: EmotionType; label: string }> = [
  { id: 'happy', label: 'Quvnoq' },
  { id: 'angry', label: 'Jahldor' },
  { id: 'surprised', label: 'Hayron' },
  { id: 'love', label: 'Mehrli' },
  { id: 'talking', label: 'Gapirmoqda' },
  { id: 'neutral', label: 'Oddiy' },
];

const ACTIONS: Array<{ id: ActionType; label: string }> = [
  { id: 'idle', label: 'Turish' },
  { id: 'wave', label: "Qo'l silkitish" },
  { id: 'point', label: "Ko'rsatish" },
  { id: 'eat', label: 'Osh yeyish' },
  { id: 'hold_sign', label: 'Belgi tutish' },
  { id: 'celebrate', label: 'Bayram' },
];

const SLOTS: Array<{ id: 'left' | 'back_left' | 'center' | 'back_right' | 'right'; label: string }> = [
  { id: 'left', label: 'Chap' },
  { id: 'back_left', label: 'Orqa chap' },
  { id: 'center', label: 'Markaz' },
  { id: 'back_right', label: "Orqa o'ng" },
  { id: 'right', label: "O'ng" },
];

const SFX_OPTIONS: Array<{ id: SfxType; label: string }> = [
  { id: 'pop', label: 'Pop' },
  { id: 'whoosh', label: 'Vush (Kosmos)' },
  { id: 'chime', label: 'Jarangdor' },
  { id: 'alarm', label: 'Signal' },
  { id: 'ufo', label: 'NLO tovushi' },
  { id: 'celebrate', label: 'Karnay-surnay' },
  { id: 'none', label: 'Tovushsiz' },
];

const VOICE_OPTIONS: Array<{ id: VoiceName; label: string }> = [
  { id: 'Zephyr', label: 'Zephyr (Hikoyachi)' },
  { id: 'Charon', label: 'Charon (Amaki)' },
  { id: 'Kore', label: 'Kore (Ayol ovoz)' },
  { id: 'Puck', label: 'Puck (Yosh yigit)' },
  { id: 'Fenrir', label: 'Fenrir (Baland ovoz)' },
];

export const SceneInspector: React.FC<SceneInspectorProps> = ({
  scene,
  onChange,
  onGenerateVoice,
  isGeneratingVoice,
  onAddScene,
  onDeleteScene,
  canDelete,
}) => {
  const toggleProp = (propId: PropId) => {
    const exists = scene.props.includes(propId);
    onChange({
      ...scene,
      props: exists ? scene.props.filter((p) => p !== propId) : [...scene.props, propId],
    });
  };

  const toggleCharacter = (cid: CharacterId) => {
    const exists = scene.characters.some((c) => c.id === cid);
    if (exists) {
      onChange({
        ...scene,
        characters: scene.characters.filter((c) => c.id !== cid),
      });
    } else {
      const usedSlots = new Set(scene.characters.map((c) => c.slot));
      const freeSlot = SLOTS.find((s) => !usedSlots.has(s.id))?.id ?? 'center';
      onChange({
        ...scene,
        characters: [
          ...scene.characters,
          { id: cid, slot: freeSlot, emotion: 'happy', action: 'idle', speaking: false },
        ],
      });
    }
  };

  const updateChar = (
    cid: CharacterId,
    patch: Partial<{
      slot: 'left' | 'back_left' | 'center' | 'back_right' | 'right';
      emotion: EmotionType;
      action: ActionType;
      speaking: boolean;
    }>,
  ) => {
    onChange({
      ...scene,
      characters: scene.characters.map((c) => (c.id === cid ? { ...c, ...patch } : c)),
    });
  };

  return (
    <div className="flex flex-col gap-5 text-sm text-slate-800">
      <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-300/60">
        <div className="min-w-0">
          <h2 className="font-display text-base font-bold text-slate-900 truncate">Sahna sozlamalari</h2>
          <p className="text-xs text-slate-500 font-mono-nums">
            {scene.durationSec.toFixed(1)}s · {scene.characters.length} qahramon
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
            <label className="block text-xs font-semibold text-slate-600 mb-1">So'zlovchi</label>
            <select
              value={scene.speakerId}
              onChange={(e) => {
                const val = e.target.value as CharacterId | 'narrator';
                const label = val === 'narrator' ? 'Hikoyachi' : CHARACTER_CATALOG[val].name;
                const voice = val === 'narrator' ? 'Zephyr' : CHARACTER_CATALOG[val].defaultVoice;
                onChange({ ...scene, speakerId: val, speakerLabel: label, voiceName: voice });
              }}
              className="neu-inset w-full rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none"
            >
              <option value="narrator">Hikoyachi</option>
              {(Object.keys(CHARACTER_CATALOG) as CharacterId[]).map((cid) => (
                <option key={cid} value={cid}>
                  {CHARACTER_CATALOG[cid].name}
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
                onChange({ ...scene, durationSec: Math.max(2, Math.min(15, Number(e.target.value) || 4)) })
              }
              className="neu-inset w-full rounded-xl px-3 py-2 text-xs text-slate-900 font-mono-nums focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Dialog va subtitr matni</label>
          <textarea
            rows={2}
            value={scene.subtitle}
            onChange={(e) => onChange({ ...scene, subtitle: e.target.value, audioDataUrl: undefined })}
            className="neu-inset w-full rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none resize-none"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Ajratilgan so'z</label>
            <input
              type="text"
              value={scene.highlightWord ?? ''}
              placeholder="masalan: Marsda!"
              onChange={(e) => onChange({ ...scene, highlightWord: e.target.value })}
              className="neu-inset w-full rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Yuqori belgi</label>
            <input
              type="text"
              value={scene.topBadge ?? ''}
              placeholder="masalan: 1 soatdan keyin"
              onChange={(e) => onChange({ ...scene, topBadge: e.target.value })}
              className="neu-inset w-full rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Shtamp (qizil)</label>
            <input
              type="text"
              value={scene.stampText ?? ''}
              placeholder="masalan: UYAT!"
              onChange={(e) => onChange({ ...scene, stampText: e.target.value || undefined })}
              className="neu-inset w-full rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Effekt (SFX)</label>
            <select
              value={scene.sfx}
              onChange={(e) => onChange({ ...scene, sfx: e.target.value as SfxType })}
              className="neu-inset w-full rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none"
            >
              {SFX_OPTIONS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex items-end gap-2 pt-1">
          <div className="flex-1">
            <label className="block text-xs font-semibold text-slate-600 mb-1">AI Ovoz (TTS)</label>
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

      <div className="space-y-3 pt-3 border-t border-slate-300/60">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Muhit (Fon)</label>
            <select
              value={scene.environment}
              onChange={(e) => onChange({ ...scene, environment: e.target.value as EnvironmentType })}
              className="neu-inset w-full rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none"
            >
              {ENVIRONMENTS.map((env) => (
                <option key={env.id} value={env.id}>
                  {env.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Kamera rakursi</label>
            <select
              value={scene.camera}
              onChange={(e) => onChange({ ...scene, camera: e.target.value as CameraPreset })}
              className="neu-inset w-full rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none"
            >
              {CAMERAS.map((cam) => (
                <option key={cam.id} value={cam.id}>
                  {cam.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="space-y-2.5 pt-3 border-t border-slate-300/60">
        <label className="block text-xs font-semibold text-slate-600">Sahna qahramonlari</label>
        <div className="flex flex-wrap gap-2">
          {(Object.keys(CHARACTER_CATALOG) as CharacterId[]).map((cid) => {
            const active = scene.characters.some((c) => c.id === cid);
            return (
              <button
                key={cid}
                type="button"
                onClick={() => toggleCharacter(cid)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                  active ? 'neu-btn-accent' : 'neu-btn text-slate-700'
                }`}
              >
                {CHARACTER_CATALOG[cid].name}
              </button>
            );
          })}
        </div>

        {scene.characters.length > 0 && (
          <div className="space-y-2 pt-1">
            {scene.characters.map((sc) => (
              <div
                key={sc.id}
                className="neu-inset grid grid-cols-12 gap-1.5 items-center rounded-xl p-2"
              >
                <span className="col-span-4 text-xs font-bold text-slate-800 truncate">
                  {CHARACTER_CATALOG[sc.id].name}
                </span>
                <select
                  value={sc.slot}
                  onChange={(e) =>
                    updateChar(sc.id, {
                      slot: e.target.value as 'left' | 'back_left' | 'center' | 'back_right' | 'right',
                    })
                  }
                  className="col-span-3 rounded-lg bg-[#E8EDF5] px-1.5 py-1 text-[11px] text-slate-800"
                >
                  {SLOTS.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.label}
                    </option>
                  ))}
                </select>
                <select
                  value={sc.emotion}
                  onChange={(e) => updateChar(sc.id, { emotion: e.target.value as EmotionType })}
                  className="col-span-3 rounded-lg bg-[#E8EDF5] px-1.5 py-1 text-[11px] text-slate-800"
                >
                  {EMOTIONS.map((em) => (
                    <option key={em.id} value={em.id}>
                      {em.label}
                    </option>
                  ))}
                </select>
                <select
                  value={sc.action}
                  onChange={(e) => updateChar(sc.id, { action: e.target.value as ActionType })}
                  className="col-span-2 rounded-lg bg-[#E8EDF5] px-1.5 py-1 text-[11px] text-slate-800"
                >
                  {ACTIONS.map((ac) => (
                    <option key={ac.id} value={ac.id}>
                      {ac.label}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="space-y-2 pt-3 border-t border-slate-300/60">
        <label className="block text-xs font-semibold text-slate-600">Buyumlar (Props)</label>
        <div className="flex flex-wrap gap-2">
          {PROPS_LIST.map((prop) => {
            const active = scene.props.includes(prop.id);
            return (
              <button
                key={prop.id}
                type="button"
                onClick={() => toggleProp(prop.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'neu-inset text-amber-700'
                    : 'neu-btn text-slate-600'
                }`}
              >
                {prop.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
