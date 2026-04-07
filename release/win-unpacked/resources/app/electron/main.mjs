import { app, BrowserWindow, dialog } from 'electron';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { mkdirSync } from 'node:fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const isDev = Boolean(process.env.ELECTRON_DEV_URL);
let apiStop = null;

function getProjectRoot() {
  return app.isPackaged ? app.getAppPath() : path.resolve(__dirname, '..');
}

async function startBackend() {
  const userData = app.getPath('userData');
  const dataDir = path.join(userData, 'data');
  const uploadsDir = path.join(userData, 'attachments');
  mkdirSync(dataDir, { recursive: true });
  mkdirSync(uploadsDir, { recursive: true });
  
  // Configurar variables de entorno necesarias
  process.env.REPORTER_DATA_DIR = dataDir;
  process.env.REPORTER_UPLOADS_DIR = uploadsDir;
  process.env.PORT = process.env.PORT || '3001';
  process.env.NODE_ENV = process.env.NODE_ENV || 'production';
  
  // Asegurar que las API keys están disponibles (desde .env del backend)
  const projectRoot = getProjectRoot();
  const backendUrl = pathToFileURL(path.join(projectRoot, 'backend', 'desktop-server.js')).href;
  
  console.log('[Electron] Starting backend from:', backendUrl);
  console.log('[Electron] Data directory:', dataDir);
  
  const backendModule = await import(backendUrl);
  await backendModule.startDesktopApi({ port: Number(process.env.PORT) });
  apiStop = backendModule.stopDesktopApi;
  
  console.log('[Electron] Backend started successfully on port', process.env.PORT);
}

async function createMainWindow() {
  const win = new BrowserWindow({
    width: 1600,
    height: 980,
    minWidth: 1280,
    minHeight: 800,
    backgroundColor: '#07111f',
    title: "Reporter",
    autoHideMenuBar: true,
    webPreferences: {
      contextIsolation: true,
      sandbox: false,
      devTools: true
    }
  });

  if (isDev) {
    await win.loadURL(process.env.ELECTRON_DEV_URL);
    win.webContents.openDevTools({ mode: 'detach' });
    return;
  }

  const indexPath = path.join(getProjectRoot(), 'frontend', 'dist', 'index.html');
  await win.loadFile(indexPath);
}

app.whenReady().then(async () => {
  try {
    await startBackend();
    await createMainWindow();
  } catch (error) {
    console.error(error);
    dialog.showErrorBox("Reporter", `No fue posible iniciar la aplicación desktop.

${error?.message || error}`);
    app.quit();
  }
});

app.on('window-all-closed', async () => {
  if (apiStop) {
    try {
      await apiStop();
    } catch {}
  }
  if (process.platform !== 'darwin') app.quit();
});

app.on('activate', async () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    await createMainWindow();
  }
});