import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getApp, getApps, initializeApp, type App } from 'firebase-admin/app';
import { getAuth, type Auth } from 'firebase-admin/auth';
import { getFirestore, type Firestore } from 'firebase-admin/firestore';

interface FirebaseAppletConfig {
  projectId?: string;
  firestoreDatabaseId?: string;
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function loadFirebaseConfig(): FirebaseAppletConfig {
  const candidates = [
    path.resolve(__dirname, '../../firebase-applet-config.json'),
    path.resolve(process.cwd(), 'firebase-applet-config.json'),
  ];
  for (const filePath of candidates) {
    if (fs.existsSync(filePath)) {
      return JSON.parse(fs.readFileSync(filePath, 'utf8')) as FirebaseAppletConfig;
    }
  }
  return {
    projectId: process.env.FIREBASE_PROJECT_ID || process.env.GOOGLE_CLOUD_PROJECT,
    firestoreDatabaseId: process.env.FIRESTORE_DATABASE_ID,
  };
}

let cachedApp: App | null = null;
let cachedConfig: FirebaseAppletConfig | null = null;

function getConfig(): FirebaseAppletConfig {
  if (!cachedConfig) {
    cachedConfig = loadFirebaseConfig();
  }
  return cachedConfig;
}

export function getAdminApp(): App | null {
  if (cachedApp) return cachedApp;
  const config = getConfig();
  if (
    !config.projectId ||
    config.projectId === 'remixed-project-id'
  ) {
    return null;
  }
  try {
    cachedApp = getApps().length
      ? getApp()
      : initializeApp({ projectId: config.projectId });
    return cachedApp;
  } catch (err) {
    console.error('Failed to initialize Firebase Admin SDK:', err instanceof Error ? err.message : err);
    return null;
  }
}

export function getAdminAuth(): Auth | null {
  const app = getAdminApp();
  if (!app) return null;
  return getAuth(app);
}

export function getAdminFirestore(): Firestore | null {
  const app = getAdminApp();
  if (!app) return null;
  const dbId = getConfig().firestoreDatabaseId?.trim();
  if (dbId && dbId !== '(default)' && dbId !== 'remixed-firestore-database-id') {
    return getFirestore(app, dbId);
  }
  return getFirestore(app);
}

export function getAdminProjectMetadata(): {
  projectId: string | null;
  firestoreDatabaseId: string | null;
  initialized: boolean;
} {
  const config = getConfig();
  return {
    projectId: config.projectId ?? null,
    firestoreDatabaseId: config.firestoreDatabaseId ?? '(default)',
    initialized: Boolean(getAdminApp()),
  };
}
