const fs = require('fs');
const http = require('http');
const path = require('path');
const {app, BrowserWindow, dialog, ipcMain, session, shell} = require('electron');

// Improve video decoding & smooth scrolling performance on Windows GPUs.
app.commandLine.appendSwitch('ignore-gpu-blocklist');
app.commandLine.appendSwitch('enable-gpu-rasterization');
app.commandLine.appendSwitch('enable-accelerated-video-decode');
app.commandLine.appendSwitch('disable-renderer-backgrounding');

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
let showFallbackTimer = null;

function logDesktop(message, err) {
  const line = `[${new Date().toISOString()}] ${message}${err ? ' ' + (err.stack || err.message || String(err)) : ''}\n`;
  try {
    const logDir = app.getPath('userData');
    fs.mkdirSync(logDir, {recursive: true});
    fs.appendFileSync(path.join(logDir, 'desktop.log'), line, 'utf8');
  } catch (_err) {
    // Ignore logging failures during early startup/shutdown.
  }
}

function getWindowStatePath() {
  return path.join(app.getPath('userData'), 'window-state.json');
}

function loadWindowState() {
  try {
    const parsed = JSON.parse(fs.readFileSync(getWindowStatePath(), 'utf8'));
    const width = Number.isFinite(parsed.width) && parsed.width >= 920 ? parsed.width : 1280;
    const height = Number.isFinite(parsed.height) && parsed.height >= 560 ? parsed.height : 760;
    return {
      width,
      height,
      x: Number.isFinite(parsed.x) ? parsed.x : undefined,
      y: Number.isFinite(parsed.y) ? parsed.y : undefined,
      isMaximized: Boolean(parsed.isMaximized),
    };
  } catch (_err) {
    return {width: 1280, height: 760, x: undefined, y: undefined, isMaximized: false};
  }
}

function saveWindowState(win) {
  try {
    if (!win || win.isDestroyed()) return;
    const isMaximized = win.isMaximized();
    const bounds = isMaximized ? win.getNormalBounds() : win.getBounds();
    fs.mkdirSync(app.getPath('userData'), {recursive: true});
    fs.writeFileSync(
      getWindowStatePath(),
      JSON.stringify({...bounds, isMaximized}),
      'utf8',
    );
  } catch (_err) {
    // Non-fatal.
  }
}

function forceShowMainWindow() {
  if (showFallbackTimer) {
    clearTimeout(showFallbackTimer);
    showFallbackTimer = null;
  }
  if (mainWindow && !mainWindow.isDestroyed()) {
    if (mainWindow.isMinimized()) mainWindow.restore();
    if (!mainWindow.isVisible()) mainWindow.show();
    mainWindow.focus();
  }
}

function shutdownServerAndQuit() {
  if (showFallbackTimer) {
    clearTimeout(showFallbackTimer);
    showFallbackTimer = null;
  }
  if (localServer) {
    try {
      localServer.closeAllConnections?.();
      localServer.close();
    } catch (_err) {
      // Ignore close errors.
    }
    localServer = null;
  }
  app.exit(0);
}

const isLoopbackUrl = rawUrl => {
  try {
    const parsed = new URL(rawUrl);
    return parsed.hostname === '127.0.0.1' || parsed.hostname === 'localhost';
  } catch (_err) {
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
      } catch (_err) {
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
      } catch (_err) {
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
    } catch (_err) {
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
    } catch (_err) {
      // Reject malformed or unsupported URL schemes.
    }
    return false;
  });
}

const TITLE_BAR_HEIGHT = 34;

const DESKTOP_CHROME_CSS = `
  :root {
    --cinewave-titlebar-h: ${TITLE_BAR_HEIGHT}px;
  }
  html, body {
    background-color: #050507 !important;
    color-scheme: dark !important;
    overflow: hidden !important;
  }
  #root {
    position: fixed !important;
    top: var(--cinewave-titlebar-h) !important;
    left: 0 !important;
    right: 0 !important;
    bottom: 0 !important;
    height: calc(100vh - var(--cinewave-titlebar-h)) !important;
    width: 100vw !important;
    overflow: hidden !important;
  }
  html.cw-fullscreen #root {
    --cinewave-titlebar-h: 0px !important;
    top: 0 !important;
    height: 100vh !important;
  }
  #__cinewave_desktop_titlebar__ {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    height: ${TITLE_BAR_HEIGHT}px;
    display: flex;
    align-items: center;
    gap: 8px;
    padding-left: 12px;
    padding-right: 148px;
    background: linear-gradient(180deg, rgba(14, 15, 20, 0.98) 0%, rgba(5, 5, 7, 0.96) 100%);
    border-bottom: 1px solid rgba(255, 255, 255, 0.06);
    -webkit-app-region: drag;
    user-select: none;
    z-index: 2147483647;
    font-family: 'Segoe UI', system-ui, -apple-system, sans-serif;
    box-sizing: border-box;
  }
  html.cw-fullscreen #__cinewave_desktop_titlebar__ {
    display: none !important;
  }
  #__cinewave_desktop_titlebar__ img {
    width: 18px;
    height: 18px;
    object-fit: contain;
    opacity: 0.96;
    -webkit-user-drag: none;
  }
  #__cinewave_desktop_titlebar__ .cw-title {
    color: rgba(243, 244, 246, 0.92);
    font-size: 12.5px;
    font-weight: 600;
    letter-spacing: 0.3px;
    line-height: 1;
  }
  #__cinewave_desktop_titlebar__ .cw-badge {
    color: rgba(156, 163, 175, 0.72);
    font-size: 10.5px;
    font-weight: 500;
    letter-spacing: 0.4px;
    margin-left: 2px;
    padding-left: 8px;
    border-left: 1px solid rgba(255, 255, 255, 0.12);
    line-height: 1;
  }
  /* Sleek OLED dark pill scrollbars */
  * {
    scrollbar-width: thin !important;
    scrollbar-color: rgba(255, 255, 255, 0.22) transparent !important;
  }
  *::-webkit-scrollbar {
    width: 7px !important;
    height: 7px !important;
  }
  *::-webkit-scrollbar-track {
    background: transparent !important;
  }
  *::-webkit-scrollbar-thumb {
    background-color: rgba(255, 255, 255, 0.2) !important;
    border-radius: 999px !important;
    border: 2px solid transparent !important;
    background-clip: content-box !important;
  }
  *::-webkit-scrollbar-thumb:hover {
    background-color: rgba(255, 255, 255, 0.38) !important;
  }
  *::-webkit-scrollbar-corner {
    background: transparent !important;
  }
`;

function injectDesktopChrome(win) {
  win.webContents.insertCSS(DESKTOP_CHROME_CSS).catch(() => {});
  const script = `
    (function () {
      document.title = 'CineWave';
      if (!document.getElementById('__cinewave_desktop_titlebar__')) {
        var bar = document.createElement('div');
        bar.id = '__cinewave_desktop_titlebar__';
        var img = document.createElement('img');
        img.src = '/cinewave-titlebar-logo.png';
        img.alt = 'CineWave';
        var title = document.createElement('span');
        title.className = 'cw-title';
        title.textContent = 'CineWave';
        var badge = document.createElement('span');
        badge.className = 'cw-badge';
        badge.textContent = 'by Uvesh Malik';
        bar.appendChild(img);
        bar.appendChild(title);
        bar.appendChild(badge);
        document.body.appendChild(bar);
      }
      var syncFs = function (fs) {
        document.documentElement.classList.toggle('cw-fullscreen', Boolean(fs));
      };
      if (window.cinewaveDesktop && window.cinewaveDesktop.onFullscreenChange) {
        window.cinewaveDesktop.onFullscreenChange(syncFs);
      }
      if (window.cinewaveDesktop && window.cinewaveDesktop.isFullscreen) {
        window.cinewaveDesktop.isFullscreen().then(syncFs).catch(function () {});
      }
    })();
  `;
  win.webContents.executeJavaScript(script).catch(() => {});
}

function createWindow() {
  const iconPath = fs.existsSync(path.join(__dirname, 'build', 'icon.ico'))
    ? path.join(__dirname, 'build', 'icon.ico')
    : path.join(__dirname, 'app', 'favicon.ico');
  const winState = loadWindowState();

  mainWindow = new BrowserWindow({
    width: winState.width,
    height: winState.height,
    ...(winState.x !== undefined && winState.y !== undefined
      ? {x: winState.x, y: winState.y}
      : {}),
    minWidth: 920,
    minHeight: 560,
    backgroundColor: '#050507',
    title: 'CineWave',
    icon: iconPath,
    autoHideMenuBar: true,
    titleBarStyle: process.platform === 'win32' ? 'hidden' : 'hiddenInset',
    ...(process.platform === 'win32'
      ? {
          titleBarOverlay: {
            color: '#0B0C10',
            symbolColor: '#E5E7EB',
            height: TITLE_BAR_HEIGHT,
          },
        }
      : {}),
    // Show immediately so CineWave can never get stuck invisible in Task Manager.
    show: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      webSecurity: true,
      spellcheck: false,
      backgroundThrottling: false,
    },
  });

  if (winState.isMaximized) {
    mainWindow.maximize();
  }

  mainWindow.on('page-title-updated', event => {
    event.preventDefault();
  });

  mainWindow.on('close', () => {
    saveWindowState(mainWindow);
  });

  const emitFullscreen = value => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('cinewave:fullscreen-changed', value);
    }
  };
  mainWindow.on('enter-full-screen', () => emitFullscreen(true));
  mainWindow.on('leave-full-screen', () => emitFullscreen(false));

  mainWindow.webContents.on('did-finish-load', () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      injectDesktopChrome(mainWindow);
      forceShowMainWindow();
    }
  });

  mainWindow.webContents.on('did-fail-load', (_event, errorCode, errorDesc, validatedURL) => {
    logDesktop(`did-fail-load (${errorCode}): ${errorDesc} @ ${validatedURL}`);
    forceShowMainWindow();
  });

  let crashedOnce = false;
  mainWindow.webContents.on('render-process-gone', (_event, details) => {
    logDesktop(`render-process-gone: ${details.reason} (exitCode=${details.exitCode})`);
    if (!crashedOnce && mainWindow && !mainWindow.isDestroyed()) {
      crashedOnce = true;
      mainWindow.reload();
    } else {
      dialog.showErrorBox(
        'CineWave Desktop',
        `The renderer process stopped unexpectedly (${details.reason}). Please reopen CineWave.`,
      );
    }
  });

  mainWindow.once('ready-to-show', () => {
    forceShowMainWindow();
  });

  // Safety net: guarantee the window is visible and focused within 2 seconds.
  showFallbackTimer = setTimeout(() => {
    forceShowMainWindow();
  }, 2000);

  mainWindow.webContents.on('before-input-event', (event, input) => {
    if (input.type !== 'keyDown') return;
    if (input.key === 'F11' || (input.alt && input.key === 'Enter')) {
      event.preventDefault();
      mainWindow?.setFullScreen(!mainWindow.isFullScreen());
    } else if (input.key === 'Escape' && mainWindow?.isFullScreen()) {
      mainWindow.setFullScreen(false);
    } else if (input.key === 'F5' || (input.control && input.key.toLowerCase() === 'r')) {
      event.preventDefault();
      mainWindow?.webContents.reload();
    } else if (input.key === 'F12' || (input.control && input.shift && input.key.toLowerCase() === 'i')) {
      event.preventDefault();
      mainWindow?.webContents.toggleDevTools();
    }
  });

  mainWindow.webContents.setWindowOpenHandler(({url}) => {
    try {
      const parsed = new URL(url);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        void shell.openExternal(parsed.toString());
      }
    } catch (_err) {}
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
    if (!mainWindow || mainWindow.isDestroyed()) {
      if (localOrigin) createWindow();
      return;
    }
    forceShowMainWindow();
  });

  app.whenReady().then(async () => {
    try {
      if (!fs.existsSync(path.join(APP_DIR, 'index.html'))) {
        throw new Error(`Missing bundled app files at ${path.join(APP_DIR, 'index.html')}`);
      }
      localServer = await startStaticServer();
      configureSessionNetworking();
      registerIpcHandlers();
      createWindow();
      logDesktop(`Started CineWave Desktop on ${localOrigin}`);
    } catch (err) {
      logDesktop('Failed to start CineWave Desktop:', err);
      dialog.showErrorBox(
        'CineWave Desktop Failed to Start',
        err?.message || String(err),
      );
      shutdownServerAndQuit();
    }
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
      shutdownServerAndQuit();
    }
  });

  app.on('before-quit', () => {
    if (localServer) {
      try {
        localServer.closeAllConnections?.();
        localServer.close();
      } catch (_err) {}
      localServer = null;
    }
  });
}
