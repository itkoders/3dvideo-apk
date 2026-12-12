import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const ttsAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

// In-memory cache of synthesized speech so repeated requests for the same
// line don't spend the (small) free-tier TTS quota again.
const TTS_CACHE_LIMIT = 200;
const ttsCache = new Map<string, string>();

// Text generation adapter. If NVIDIA_API_KEY is set, story/verify calls go to
// NVIDIA's OpenAI-compatible endpoint (JSON is requested via the prompt and
// extracted from the reply). Otherwise the original Gemini call is used.
const NVIDIA_BASE = process.env.NVIDIA_BASE_URL || 'https://integrate.api.nvidia.com/v1';
const NVIDIA_TEXT_MODEL = process.env.NVIDIA_TEXT_MODEL || 'deepseek-ai/deepseek-v3.1-terminus';

// Turns a Gemini responseSchema into a plain example object for the prompt.
function schemaHint(s: any): unknown {
  const t = String(s?.type ?? '').toUpperCase();
  if (t === 'OBJECT') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(s.properties ?? {})) out[k] = schemaHint(v);
    return out;
  }
  if (t === 'ARRAY') return [schemaHint(s.items)];
  if (t === 'BOOLEAN') return true;
  if (t === 'NUMBER' || t === 'INTEGER') return 0;
  return '...';
}

const textAi = {
  models: {
    generateContent: async (params: any): Promise<{ text: string }> => {
      const apiKey = process.env.NVIDIA_API_KEY;
      if (!apiKey) {
        return (await ai.models.generateContent(params)) as any;
      }
      const schema = params.config?.responseSchema;
      const hint = schema ? JSON.stringify(schemaHint(schema)) : '';
      const system = [
        params.config?.systemInstruction ?? '',
        "Javobni FAQAT yaroqli JSON ko'rinishida qaytaring. Markdown, kod bloki va izoh yozmang.",
        hint ? `JSON shakli: ${hint}` : '',
      ]
        .filter(Boolean)
        .join('\n\n');

      const r = await fetch(`${NVIDIA_BASE}/chat/completions`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: NVIDIA_TEXT_MODEL,
          messages: [
            { role: 'system', content: system },
            { role: 'user', content: String(params.contents ?? '') },
          ],
          temperature: 0.8,
          max_tokens: 4096,
        }),
      });
      if (!r.ok) {
        const body = (await r.text()).slice(0, 300);
        throw new Error(`NVIDIA API ${r.status}: ${body}`);
      }
      const data: any = await r.json();
      const content: string = data?.choices?.[0]?.message?.content ?? '';
      const match = content.match(/\{[\s\S]*\}/);
      return { text: match ? match[0] : content };
    },
  },
};

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '4mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'toqima-studio', timestamp: new Date().toISOString() });
  });

  app.post('/api/generate-story', async (req, res) => {
    try {
      const prompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim() : '';
      const styleMode = typeof req.body?.style === 'string' ? req.body.style : '3d_comedy';
      if (!prompt) {
        res.status(400).json({ error: 'Ssenariy mavzusini kiriting.' });
        return;
      }
      if (!process.env.GEMINI_API_KEY) {
        res.status(500).json({ error: 'GEMINI_API_KEY sozlanmagan.' });
        return;
      }

      const systemInstruction = `Siz 9:16 formatdagi professional o'zbekcha animatsion video rejissyor va ssenariynavisisiz.
Tanlangan vizual uslub: "${styleMode}" (masalan: Realistic CGI, Photorealistic 3D, Hyperrealism, Flat Design, Vector Animation, Whiteboard, Typography, Infographic, Fractal, Particle, Liquid, Smoke, Abstract 3D, Diorama, Miniature World, Stop Motion, Steampunk, Gothic, Fantasy, Historical Reconstruction, Minecraft Voxel 3D, 2D Retro Pixel Art, 3D Komediya).

Foydalanuvchi yozgan g'oyaga ijodiy kuchli burilish, qiziqarli detallar va vizual metaforalar qo'shib 5 ta mukammal sahnadan iborat ssenariy tuzing. Har bir sahna 3.8 - 5.8 soniya davom etadi.
Mavjud qahramonlar (id):
- nosir (Nosir amaki — dono va hazilkash oshpaz, chopon va do'ppida)
- hanifa (Hanifa xola — xonatlas ko'ylakda, mehribon va ziyrak)
- sardor (Sardor — zamonaviy yosh bloger/izlanuvchi)
- ravshan (Ravshan usta — mohir quruvchi va ixtirochi)
- eshmat (Eshmat — shoshqaloq haydovchi va savdogar)
- alien (O'zga sayyoralik — sirli mehmon)
- olima (Olima — ko'zoynakli olim va tahlilchi)

Mavjud muhitlar (environment): mars, lab, space, teahouse
Mavjud kameralar (camera): group_wide, hero_closeup (yuz va ko'z mimikalarini yaqindan ko'rsatish uchun ajoyib!), medium_duo, planet_orbit, dramatic_low
Mavjud emotsiyalar (emotion): happy, angry, surprised, neutral, talking, love
Mavjud buyumlar (props): rocket, qozon, suitcase, korpacha_tea, lagan_osh, darvoza, ufo, taxi_ufo, garden_crops, holo_board, wedding_karnay
Mavjud ovozlar (voiceName): Puck, Charon, Kore, Fenrir, Zephyr
Mavjud SFX (sfx): pop, whoosh, alarm, ufo, chime, celebrate, none

Qoidalar:
1) Har bir sahnada "visualConcept" maydoniga o'zbek tilida rejissyorlik vizual g'oyasini yozing.
2) Agar uslub "infographic", "whiteboard", "realistic_cgi", "photorealistic_3d" yoki "historical" bo'lsa, kamida 2 ta sahnaga aniq raqamli "metricsCard" qo'shing.
3) Qahramonlarning yuz va ko'z mimikalarini ko'rsatish uchun kamida 2 ta sahnada "hero_closeup" kamerasini tanlang va "speaking: true" belgilang.
4) Subtitle matni o'zbek adabiy yoki jonli tilida aniq, tushunarli, talaffuzga qulay 1-2 gap bo'lsin. "highlightWord" aynan subtitle ichida mavjud 1-2 so'z bo'lsin.`;

      const response = await textAi.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Mavzu: ${prompt}\nUslub: ${styleMode}`,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              tagline: { type: Type.STRING },
              scenes: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    durationSec: { type: Type.NUMBER },
                    environment: { type: Type.STRING },
                    camera: { type: Type.STRING },
                    speakerId: { type: Type.STRING },
                    speakerLabel: { type: Type.STRING },
                    subtitle: { type: Type.STRING },
                    highlightWord: { type: Type.STRING },
                    visualConcept: { type: Type.STRING },
                    topBadge: { type: Type.STRING },
                    topBadgeStyle: { type: Type.STRING },
                    stampText: { type: Type.STRING },
                    sfx: { type: Type.STRING },
                    voiceName: { type: Type.STRING },
                    metricsCard: {
                      type: Type.OBJECT,
                      properties: {
                        title: { type: Type.STRING },
                        items: {
                          type: Type.ARRAY,
                          items: {
                            type: Type.OBJECT,
                            properties: {
                              label: { type: Type.STRING },
                              value: { type: Type.STRING },
                            },
                          },
                        },
                      },
                    },
                    props: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                    characters: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          id: { type: Type.STRING },
                          slot: { type: Type.STRING },
                          emotion: { type: Type.STRING },
                          action: { type: Type.STRING },
                          speaking: { type: Type.BOOLEAN },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      });

      const rawText = (response.text ?? '{}').trim();
      const parsed = JSON.parse(rawText);
      res.json(parsed);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Ssenariy yaratishda xatolik yuz berdi.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/generate-poetic-story', async (req, res) => {
    try {
      const prompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim() : '';
      if (!prompt) {
        res.status(400).json({ error: 'She\'r yoki hikoya mavzusini kiriting.' });
        return;
      }
      if (!process.env.GEMINI_API_KEY) {
        res.status(500).json({ error: 'GEMINI_API_KEY sozlanmagan.' });
        return;
      }

      const systemInstruction = `Siz 9:16 formatdagi lirik, dramatik o'zbekcha 2D qog'oz-teatr (miniatyura) videolari uchun she'riy ssenariy muallifisiz.
Har bir ssenariy 4 dan 6 tagacha sahnadan iborat bo'lsin. Har bir sahna 4 - 5.5 soniya davom etadi.
Mavjud xona/muhit turlari (room):
- night_room (Tungi g'ishtin xona, oy nuri tushayotgan deraza, yig'layotgan qiz)
- warm_room (Issiq xotira xonasi, tokchalar, ko'zalar, suzani gilam, choy va sham)
- sunrise_door (Ochilgan eshik ortidagi quyoshli sahro tongi)
- eclipse_void (Dramatik qora tutilish va yakuniy pat)

Mavjud effektlar (effects array): tears, dove_feathers, shadow_ravens, candle_glow, sun_orb, door_open
highlightColor: crimson yoki amber
voiceName: Kore (ayol lirik ovoz), Zephyr (mayin hikoyachi)

Har bir sahna uchun chiroyli qofiyali 1 yoki 2 qator she'riy misra yozing (lyricLine1, lyricLine2) va eng ta'sirli 1 ta so'zni highlightWord qilib belgilang.`;

      const response = await textAi.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Mavzu / kayfiyat: ${prompt}`,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              tagline: { type: Type.STRING },
              scenes: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    durationSec: { type: Type.NUMBER },
                    room: { type: Type.STRING },
                    lyricLine1: { type: Type.STRING },
                    lyricLine2: { type: Type.STRING },
                    highlightWord: { type: Type.STRING },
                    highlightColor: { type: Type.STRING },
                    showGroom: { type: Type.BOOLEAN },
                    showShadowSilhouette: { type: Type.BOOLEAN },
                    voiceName: { type: Type.STRING },
                    effects: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                  },
                },
              },
            },
          },
        },
      });

      const rawText = (response.text ?? '{}').trim();
      const parsed = JSON.parse(rawText);
      res.json(parsed);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Poetik ssenariy yaratishda xatolik.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/verify-story', async (req, res) => {
    try {
      const style = typeof req.body?.style === 'string' ? req.body.style : '3d_comedy';
      const scenes = Array.isArray(req.body?.scenes) ? req.body.scenes : [];
      if (scenes.length === 0) {
        res.status(400).json({ error: 'Tekshirish uchun sahnalar topilmadi.' });
        return;
      }
      if (!process.env.GEMINI_API_KEY) {
        res.status(500).json({ error: 'GEMINI_API_KEY sozlanmagan.' });
        return;
      }

      const response = await textAi.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Uslub: ${style}\nSahnalar JSON:\n${JSON.stringify(scenes)}`,
        config: {
          systemInstruction: `Siz video rejissyor va sifat nazoratchisisiz. Berilgan sahnalarni tekshiring:
1) Mantiqiy izchillik (boshlanishi, kulminatsiya, yakun)
2) Har bir sahna matni o'zbek tilida tabiiy, qisqa va ta'sirchan bo'lishi
3) highlightWord matn ichida aynan mavjud bo'lishi
4) Sahnalar davomiyligi (3.5 - 6.5 sek) va audio ovozlar uchun qulay ritm.
Agar xatolik bo'lsa, yaxshilangan sahnalar ro'yxatini ham qaytaring.`,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              approved: { type: Type.BOOLEAN },
              score: { type: Type.INTEGER },
              notes: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              improvedTitles: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
            },
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json(parsed);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Sifat tekshiruvida xatolik.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/tts', async (req, res) => {
    try {
      const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
      const voiceName = typeof req.body?.voiceName === 'string' ? req.body.voiceName : 'Zephyr';
      const rawStyle =
        typeof req.body?.style === 'string' && req.body.style.trim()
          ? req.body.style.trim()
          : 'Expressive storytelling voice in Uzbek';
      const style = `${rawStyle}. Crystal-clear studio microphone articulation, natural Uzbek cadence, crisp consonants, zero distortion.`;

      if (!text) {
        res.status(400).json({ error: 'Matn bo\'sh bo\'lmasligi kerak.' });
        return;
      }
      if (!process.env.GEMINI_API_KEY) {
        res.status(500).json({ error: 'GEMINI_API_KEY sozlanmagan.' });
        return;
      }

      const validVoices = ['Puck', 'Charon', 'Kore', 'Fenrir', 'Zephyr'];
      const chosenVoice = validVoices.includes(voiceName) ? voiceName : 'Zephyr';

      const cacheKey = `${chosenVoice}|${style}|${text}`;
      const cached = ttsCache.get(cacheKey);
      if (cached) {
        res.json({ audioBase64: cached, mimeType: 'audio/wav' });
        return;
      }

      const response = await ttsAi.models.generateContent({
        model: process.env.TTS_MODEL || 'gemini-3.8-flash-lite-tts',
        contents: [
          {
            role: 'user',
            parts: [
              {
                text,
                speechMetadata: {
                  style,
                },
              },
            ],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: {
                voiceName: chosenVoice,
              },
            },
          },
        },
      });

      const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (!base64Audio) {
        res.status(502).json({ error: 'TTS modeli audio qaytarmadi.' });
        return;
      }

      if (ttsCache.size >= TTS_CACHE_LIMIT) {
        const oldest = ttsCache.keys().next().value;
        if (oldest !== undefined) ttsCache.delete(oldest);
      }
      ttsCache.set(cacheKey, base64Audio);

      res.json({
        audioBase64: base64Audio,
        mimeType: 'audio/wav',
      });
    } catch (error) {
      const raw = error instanceof Error ? error.message : '';
      if (/429|RESOURCE_EXHAUSTED|quota/i.test(raw)) {
        res.status(429).json({
          error:
            'Ovoz yaratish kunlik limiti tugadi (bepul tarif). Keyinroq urinib ko\'ring yoki Gemini API uchun billingni yoqing.',
        });
        return;
      }
      res.status(500).json({ error: 'Ovoz yaratishda xatolik yuz berdi.' });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`To'qima Studio server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
