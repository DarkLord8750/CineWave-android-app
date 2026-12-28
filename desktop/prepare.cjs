const fs = require('fs');
const path = require('path');

const desktopDir = __dirname;
const rootDir = path.resolve(desktopDir, '..');
const webDistDir = path.join(rootDir, 'dist-windows');
const appDir = path.join(desktopDir, 'app');
const rootPkg = JSON.parse(fs.readFileSync(path.join(rootDir, 'package.json'), 'utf8'));
const desktopPkgPath = path.join(desktopDir, 'package.json');
const desktopPkg = JSON.parse(fs.readFileSync(desktopPkgPath, 'utf8'));

if (!fs.existsSync(path.join(webDistDir, 'index.html'))) {
  throw new Error(
    'Missing dist-windows/index.html. Run "npm run build:windows" from the repo root first.',
  );
}

// Keep desktop app version synced with root package.json.
if (rootPkg.version && desktopPkg.version !== rootPkg.version) {
  desktopPkg.version = rootPkg.version;
  fs.writeFileSync(desktopPkgPath, JSON.stringify(desktopPkg, null, 2) + '\n', 'utf8');
}

fs.rmSync(appDir, {recursive: true, force: true});
fs.cpSync(webDistDir, appDir, {recursive: true});

// Copy crisp CineWave brand logo + multi-size ICO for the custom dark title bar and window icon.
const titleBarLogoSrc = path.join(rootDir, 'assets', 'brand', 'cinewave-symbol-dark.png');
if (fs.existsSync(titleBarLogoSrc)) {
  fs.copyFileSync(titleBarLogoSrc, path.join(appDir, 'cinewave-titlebar-logo.png'));
}
const icoSrc = path.join(desktopDir, 'build', 'icon.ico');
if (fs.existsSync(icoSrc)) {
  fs.copyFileSync(icoSrc, path.join(appDir, 'favicon.ico'));
}

// Bundle hls.js locally so HLS (.m3u8) streams play offline inside Electron.
const hlsSrc = path.join(desktopDir, 'node_modules', 'hls.js', 'dist', 'hls.min.js');
if (fs.existsSync(hlsSrc)) {
  fs.copyFileSync(hlsSrc, path.join(appDir, 'hls.min.js'));
  const indexPath = path.join(appDir, 'index.html');
  let html = fs.readFileSync(indexPath, 'utf8');
  if (!html.includes('/hls.min.js')) {
    html = html.replace('</body>', '<script src="/hls.min.js"></script>\n</body>');
    fs.writeFileSync(indexPath, html, 'utf8');
  }
  console.log('[desktop] Bundled hls.min.js into desktop/app/');
} else {
  console.warn('[desktop] hls.js not found in desktop/node_modules; HLS playback may require native support.');
}

console.log(`[desktop] Prepared desktop/app (version ${desktopPkg.version})`);

