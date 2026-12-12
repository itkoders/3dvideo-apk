import type { CapacitorConfig } from '@capacitor/cli';

// The Android app is a thin native shell around the deployed web app.
// The web app (and its server-side Gemini calls) runs on Render, so the
// API key never ships inside the APK. Override with CAP_SERVER_URL if needed.
const serverUrl = process.env.CAP_SERVER_URL || 'https://toqima-studio-cd5f.onrender.com';

const config: CapacitorConfig = {
  appId: 'uz.toqima.studio',
  appName: "To'qima Studio",
  webDir: 'dist',
  server: {
    url: serverUrl,
    cleartext: false,
  },
};

export default config;
