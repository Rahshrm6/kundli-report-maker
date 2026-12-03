// The desktop apps carry their own copy of the web app. This fails when index.html, sw.js or the manifest changed
// and the Windows setup or the Mac server was not rebuilt, so an old app can never ship with a new website.
// Run with: node --test tests/
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const web = ['index.html', 'sw.js', 'manifest.webmanifest'].map(f => [f, fs.readFileSync(path.join(root, f))]);
for (const bin of ['downloads/Kundli-Report-Maker-Setup.exe', 'desktop-mac/kundli-server']) {
  test(`${bin} carries the current index.html, sw.js and manifest`, () => {
    const b = fs.readFileSync(path.join(root, bin));
    for (const [f, buf] of web) assert.ok(b.indexOf(buf) >= 0, `${f} inside ${bin} is not the current one: rebuild the desktop apps`);
  });
}
