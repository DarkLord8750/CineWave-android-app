const fs = require('fs');
const path = require('path');

const ANDROID = 'http://schemas.android.com/apk/res/android';
const XML = '<?xml version="1.0" encoding="utf-8"?>\n';

/**
 * Generates Android BootSplash, Android 12+ SplashScreen, and Android 13+ monochrome
 * launcher drawables. BootSplash drawables render the metallic CineWave symbol
 * extracted from assets/CineWave-brand-assets/animation/CineWave-smooth.json
 * (@drawable/bootsplash_logo) centered inside Android 12+'s 192dp safe zone,
 * while ic_launcher_monochrome uses the pure 4-path CineWave symbol SVG.
 */
function createSplashVectorResources(svg, variants) {
  const paths = [...svg.matchAll(/<path\b([^>]*)>/g)].map(match => {
    const attrs = {};
    for (const attr of match[1].matchAll(/([\w-]+)="([^"]*)"/g)) {
      attrs[attr[1]] = attr[2];
    }
    return attrs;
  });

  if (paths.length !== 4 || !paths.every(p => p.d)) {
    throw new Error(
      'Unexpected CineWave splash SVG geometry; expected 4 pure symbol paths.',
    );
  }

  const files = {};

  // BootSplash window background: pure #000000 + centered animation-derived CineWave symbol.
  files['drawable/vega_bootsplash_background.xml'] = `${XML}<layer-list xmlns:android="${ANDROID}">
  <item android:drawable="?attr/bootSplashBackground" />
  <item android:drawable="?attr/bootSplashLogo" android:gravity="center" />
</layer-list>\n`;

  // Exact metallic symbol bitmap extracted from CineWave-smooth.json, centered
  // inside a 288dp canvas (156dp x 148dp symbol stays well inside Android 12+'s
  // 192dp circular safe zone with zero distortion or clipping).
  const splashDrawable = color => {
    const isDefaultWhite = color.toUpperCase() === '#FFFFFFFF';
    const tintAttrs = isDefaultWhite
      ? ''
      : `\n        android:tint="${color}"\n        android:tintMode="multiply"`;
    return `${XML}<layer-list xmlns:android="${ANDROID}">
  <item android:width="288dp" android:height="288dp">
    <shape android:shape="rectangle">
      <solid android:color="@android:color/transparent" />
    </shape>
  </item>
  <item android:width="156dp" android:height="148dp" android:gravity="center">
    <bitmap
        android:gravity="fill"
        android:src="@drawable/bootsplash_logo"${tintAttrs} />
  </item>
</layer-list>\n`;
  };

  for (const variant of variants) {
    const id = variant.id.toLowerCase();
    const drawableXml = splashDrawable(variant.color);
    files[`drawable/bootsplash_logo_${id}.xml`] = drawableXml;
    files[`drawable/bootsplash_motion_${id}.xml`] = drawableXml;
    files[`drawable/bootsplash_animated_${id}.xml`] = drawableXml;
  }

  // Android 13+ monochrome adaptive icon foreground (108dp canvas, safe zoomed-out symbol).
  files['drawable/ic_launcher_monochrome.xml'] = `${XML}<vector xmlns:android="${ANDROID}"
    android:width="108dp" android:height="108dp"
    android:viewportWidth="1000" android:viewportHeight="1000">
  <group android:translateX="240" android:translateY="240"
      android:scaleX="0.52" android:scaleY="0.52">
${paths
  .map(
    (p, idx) =>
      `    <path android:name="${p.id || `wave_${idx + 1}`}" android:pathData="${p.d}" android:fillColor="#FFFFFFFF" />`,
  )
  .join('\n')}
  </group>
</vector>\n`;

  files['values-v31/vega_splash.xml'] = `${XML}<resources>
${variants
  .map(
    variant => `  <style name="BootTheme.${variant.id}" parent="BootTheme.Base">
    <item name="bootSplashLogo">@drawable/bootsplash_logo_${variant.id.toLowerCase()}</item>
    <item name="android:windowSplashScreenBackground">@color/bootsplash_background</item>
    <item name="android:windowSplashScreenAnimatedIcon">@drawable/bootsplash_motion_${variant.id.toLowerCase()}</item>
  </style>`,
  )
  .join('\n')}
</resources>\n`;

  return files;
}

function writeSplashVectorResources(projectRoot, resRoot, variants) {
  const svg = fs.readFileSync(
    path.join(projectRoot, 'assets/bootsplash/vega_circle.svg'),
    'utf8',
  );
  const files = createSplashVectorResources(svg, variants);
  for (const [relative, contents] of Object.entries(files)) {
    const target = path.join(resRoot, relative);
    fs.mkdirSync(path.dirname(target), {recursive: true});
    fs.writeFileSync(target, contents);
  }
  // Remove old density-specific color PNGs so Android uses the crisp vectors.
  for (const density of ['mdpi', 'hdpi', 'xhdpi', 'xxhdpi', 'xxxhdpi']) {
    for (const variant of variants) {
      const old = path.join(
        resRoot,
        `drawable-${density}`,
        `bootsplash_logo_${variant.id.toLowerCase()}.png`,
      );
      if (fs.existsSync(old)) fs.unlinkSync(old);
    }
  }
  // Remove stale bootsplash animators from older builds.
  const animatorDir = path.join(resRoot, 'animator');
  if (fs.existsSync(animatorDir)) {
    for (const name of fs.readdirSync(animatorDir)) {
      if (!/^bootsplash_.*\.xml$/.test(name)) continue;
      if (files[`animator/${name}`] !== undefined) continue;
      fs.unlinkSync(path.join(animatorDir, name));
    }
  }
}

module.exports = {createSplashVectorResources, writeSplashVectorResources};
