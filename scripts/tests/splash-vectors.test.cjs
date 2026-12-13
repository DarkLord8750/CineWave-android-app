const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {
  createSplashVectorResources,
  writeSplashVectorResources,
} = require('../../plugins/splash-vector-resources');

const projectRoot = path.resolve(__dirname, '../..');
const variants = [
  {id: 'White', color: '#FFFFFFFF'},
  {id: 'Tomato', color: '#FFFF6347'},
  {id: 'Gray', color: '#FF9E9E9E'},
  {id: 'Blue', color: '#FF2196F3'},
  {id: 'Lavender', color: '#FFB2A4D4'},
];

test('every color generates an animation-derived splash drawable, API 31+ theme, and monochrome adaptive icon', () => {
  const svg = fs.readFileSync(
    path.join(projectRoot, 'assets/bootsplash/vega_circle.svg'),
    'utf8',
  );
  assert.doesNotMatch(svg, /<image\b/i);

  const files = createSplashVectorResources(svg, variants);
  const dialogBackground = files['drawable/vega_bootsplash_background.xml'];
  assert.match(
    dialogBackground,
    /android:drawable="\?attr\/bootSplashLogo" android:gravity="center"/,
  );
  assert.doesNotMatch(dialogBackground, /<bitmap\b/);
  assert.match(
    files['drawable/ic_launcher_monochrome.xml'],
    /android:fillColor="#FFFFFFFF"/,
  );

  for (const {id, color} of variants) {
    const suffix = id.toLowerCase();
    const still = files[`drawable/bootsplash_logo_${suffix}.xml`];
    const motion = files[`drawable/bootsplash_motion_${suffix}.xml`];
    const animated = files[`drawable/bootsplash_animated_${suffix}.xml`];

    assert.match(still, /android:src="@drawable\/bootsplash_logo"/);
    assert.match(motion, /android:src="@drawable\/bootsplash_logo"/);
    assert.match(animated, /android:src="@drawable\/bootsplash_logo"/);
    if (color === '#FFFFFFFF') {
      assert.doesNotMatch(still, /android:tint=/);
    } else {
      assert.ok(still.includes(`android:tint="${color}"`));
      assert.ok(motion.includes(`android:tint="${color}"`));
    }
    assert.doesNotMatch(still, /wordmark/i);
    assert.doesNotMatch(motion, /wordmark/i);
    assert.ok(
      files['values-v31/vega_splash.xml'].includes(
        `<item name="bootSplashLogo">@drawable/bootsplash_logo_${suffix}</item>`,
      ),
    );
    assert.ok(
      files['values-v31/vega_splash.xml'].includes(
        `<item name="android:windowSplashScreenAnimatedIcon">@drawable/bootsplash_motion_${suffix}</item>`,
      ),
    );
    assert.ok(
      files['values-v31/vega_splash.xml'].includes(
        '<item name="android:windowSplashScreenBackground">@color/bootsplash_background</item>',
      ),
    );
  }

  assert.throws(
    () => createSplashVectorResources('<svg/>', variants),
    /Unexpected CineWave/,
  );
});

test('incremental generation removes stale color bitmaps and obsolete animators', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'cinewave-splash-'));
  try {
    const bucket = path.join(root, 'drawable-mdpi');
    fs.mkdirSync(bucket);
    fs.writeFileSync(path.join(bucket, 'bootsplash_logo_white.png'), 'old');
    fs.writeFileSync(path.join(bucket, 'bootsplash_logo.png'), 'original');
    const animatorDir = path.join(root, 'animator');
    fs.mkdirSync(animatorDir);
    fs.writeFileSync(path.join(animatorDir, 'bootsplash_ring_draw.xml'), 'stale');
    fs.writeFileSync(path.join(animatorDir, 'other_animation.xml'), 'keep');

    writeSplashVectorResources(projectRoot, root, variants);
    const first = fs.readFileSync(
      path.join(root, 'drawable/bootsplash_logo_white.xml'),
      'utf8',
    );
    writeSplashVectorResources(projectRoot, root, variants);

    assert.equal(
      fs.existsSync(path.join(bucket, 'bootsplash_logo_white.png')),
      false,
    );
    assert.equal(
      fs.readFileSync(path.join(bucket, 'bootsplash_logo.png'), 'utf8'),
      'original',
    );
    assert.equal(
      fs.readFileSync(path.join(root, 'drawable/bootsplash_logo_white.xml'), 'utf8'),
      first,
    );
    assert.equal(
      fs.existsSync(path.join(animatorDir, 'bootsplash_ring_draw.xml')),
      false,
    );
    assert.equal(
      fs.readFileSync(path.join(animatorDir, 'other_animation.xml'), 'utf8'),
      'keep',
    );
  } finally {
    fs.rmSync(root, {recursive: true, force: true});
  }
});
