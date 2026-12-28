const fs = require('fs');
const http = require('http');
const path = require('path');
const {app, BrowserWindow, ipcMain, session, shell} = require('electron');

const APP_DIR = path.join(__dirname, 'app');
const PREFERRED_PORT = 47831;
const CHROME_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/134.0.0.0 Safari/537.36';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.gif': 'image/gif',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.wasm': 'application/wasm',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.vtt': 'text/vtt; charset=utf-8',
};

let mainWindow = null;
let localServer = null;
let localOrigin = null;
let streamHeaderRules = null;

const isLoopbackUrl = rawUrl => {
  try {
    const parsed = new URL(rawUrl);
    return parsed.hostname === '127.0.0.1' || parsed.hostname === 'localhost';
  } catch {
    return false;
  }
};

function startStaticServer() {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      try {
        const reqPath = decodeURIComponent((req.url || '/').split('?')[0]);
        const safeRel = reqPath === '/' ? 'index.html' : reqPath.replace(/^\/+/, '');
        let target = path.resolve(APP_DIR, safeRel);
        if (target !== APP_DIR && !target.startsWith(APP_DIR + path.sep)) {
          res.writeHead(403);
          res.end('Forbidden');
          return;
        }
        if (!fs.existsSync(target) || fs.statSync(target).isDirectory()) {
          target = path.join(APP_DIR, 'index.html');
        }
        const ext = path.extname(target).toLowerCase();
        const contentType = MIME_TYPES[ext] || 'application/octet-stream';
        res.writeHead(200, {'Content-Type': contentType, 'Cache-Control': 'no-cache'});
        fs.createReadStream(target).pipe(res);
      } catch {
        res.writeHead(500);
        res.end('Internal Server Error');
      }
    });

    server.on('error', err => {
      if (err && err.code === 'EADDRINUSE' && server.listening === false) {
        server.listen(0, '127.0.0.1');
        return;
      }
      reject(err);
    });

    server.on('listening', () => {
      const addr = server.address();
      if (addr && typeof addr === 'object') {
        localOrigin = `http://127.0.0.1:${addr.port}`;
        resolve(server);
      } else {
        reject(new Error('Failed to bind local desktop server.'));
      }
    });

    // Prefer a fixed loopback port so localStorage persists across restarts.
    server.listen(PREFERRED_PORT, '127.0.0.1');
  });
}

function configureSessionNetworking() {
  const defaultSession = session.defaultSession;
  defaultSession.setUserAgent(CHROME_UA);
  const requestOrigins = new Map();

  defaultSession.webRequest.onBeforeSendHeaders((details, callback) => {
    const headers = {...details.requestHeaders};
    if (!isLoopbackUrl(details.url)) {
      const origin = headers.Origin || headers.origin;
      if (origin && origin !== 'null') {
        requestOrigins.set(details.id, origin);
      }
      let host = '';
      try {
        host = new URL(details.url).hostname.toLowerCase();
      } catch {
        host = '';
      }
      // Inject custom provider headers (Referer, Origin, User-Agent, Cookie)
      // for the active video stream host and its segment subrequests.
      if (
        streamHeaderRules &&
        host &&
        (host === streamHeaderRules.host ||
          (streamHeaderRules.parentDomain &&
            host.endsWith('.' + streamHeaderRules.parentDomain)) ||
          details.resourceType === 'media' ||
          details.url.includes('.m3u8') ||
          details.url.includes('.ts'))
      ) {
        for (const [k, v] of Object.entries(streamHeaderRules.headers)) {
          if (typeof v === 'string' && v.trim()) {
            headers[k] = v;
          }
        }
      }
    }
    callback({requestHeaders: headers});
  });

  defaultSession.webRequest.onHeadersReceived((details, callback) => {
    const originHeader = requestOrigins.get(details.id) || '';
    requestOrigins.delete(details.id);
    if (isLoopbackUrl(details.url)) {
      callback({responseHeaders: details.responseHeaders});
      return;
    }
    const responseHeaders = {...(details.responseHeaders || {})};
    for (const key of Object.keys(responseHeaders)) {
      const lower = key.toLowerCase();
      if (
        lower === 'access-control-allow-origin' ||
        lower === 'access-control-allow-headers' ||
        lower === 'access-control-allow-methods' ||
        lower === 'access-control-allow-credentials' ||
        lower === 'access-control-expose-headers'
      ) {
        delete responseHeaders[key];
      }
    }
    responseHeaders['Access-Control-Allow-Origin'] = [originHeader || '*'];
    responseHeaders['Access-Control-Allow-Methods'] = ['GET, POST, PUT, PATCH, DELETE, HEAD, OPTIONS'];
    responseHeaders['Access-Control-Allow-Headers'] = ['*'];
    responseHeaders['Access-Control-Expose-Headers'] = ['*'];
    if (originHeader) {
      responseHeaders['Access-Control-Allow-Credentials'] = ['true'];
    }
    callback({responseHeaders});
  });

  defaultSession.webRequest.onErrorOccurred(details => {
    requestOrigins.delete(details.id);
  });
}

function registerIpcHandlers() {
  ipcMain.handle('cinewave:set-stream-headers', (_event, payload) => {
    try {
      const url = payload?.url;
      const headers = payload?.headers;
      if (!url || !headers || typeof headers !== 'object') {
        streamHeaderRules = null;
        return;
      }
      const parsed = new URL(url);
      const host = parsed.hostname.toLowerCase();
      const parts = host.split('.');
      const isMultiPartTld =
        parts.length >= 3 && ['co', 'com', 'net', 'org', 'gov', 'edu'].includes(parts[parts.length - 2]);
      const parentDomain =
        parts.length >= 2 && !isMultiPartTld ? parts.slice(-2).join('.') : '';
      const sanitized = {};
      for (const [key, value] of Object.entries(headers)) {
        if (typeof value === 'string' && value.trim()) {
          sanitized[key] = value;
        }
      }
      streamHeaderRules = Object.keys(sanitized).length
        ? {host, parentDomain, headers: sanitized}
        : null;
    } catch {
      streamHeaderRules = null;
    }
  });

  ipcMain.handle('cinewave:clear-stream-headers', () => {
    streamHeaderRules = null;
  });

  ipcMain.handle('cinewave:toggle-fullscreen', () => {
    if (!mainWindow || mainWindow.isDestroyed()) return false;
    const next = !mainWindow.isFullScreen();
    mainWindow.setFullScreen(next);
    return next;
  });

  ipcMain.handle('cinewave:is-fullscreen', () => {
    if (!mainWindow || mainWindow.isDestroyed()) return false;
    return mainWindow.isFullScreen();
  });

  ipcMain.handle('cinewave:open-external', async (_event, rawUrl) => {
    if (typeof rawUrl !== 'string') return false;
    try {
      const parsed = new URL(rawUrl);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        await shell.openExternal(parsed.toString());
        return true;
      }
    } catch {
      // Reject malformed or unsupported URL schemes.
    }
    return false;
  });
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 720,
    minWidth: 900,
    minHeight: 560,
    backgroundColor: '#000000',
    title: 'CineWave',
    icon: path.join(__dirname, 'app', 'favicon.ico'),
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      webSecurity: true,
      spellcheck: false,
    },
  });

  mainWindow.once('ready-to-show', () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.show();
    }
  });

  mainWindow.webContents.on('before-input-event', (event, input) => {
    if (input.type !== 'keyDown') return;
    if (input.key === 'F11' || (input.alt && input.key === 'Enter')) {
      event.preventDefault();
      mainWindow?.setFullScreen(!mainWindow.isFullScreen());
    } else if (input.key === 'Escape' && mainWindow?.isFullScreen()) {
      mainWindow.setFullScreen(false);
    }
  });

  mainWindow.webContents.setWindowOpenHandler(({url}) => {
    try {
      const parsed = new URL(url);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        void shell.openExternal(parsed.toString());
      }
    } catch {}
    return {action: 'deny'};
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  void mainWindow.loadURL(localOrigin);
}

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.whenReady().then(async () => {
    try {
      localServer = await startStaticServer();
      configureSessionNetworking();
      registerIpcHandlers();
      createWindow();
    } catch (err) {
      console.error('[desktop] Failed to start CineWave Desktop:', err);
      app.quit();
    }
  });

  app.on('window-all-closed', () => {
    if (localServer) {
      localServer.close();
      localServer = null;
    }
    if (process.platform !== 'darwin') {
      app.quit();
    }
  });
}
