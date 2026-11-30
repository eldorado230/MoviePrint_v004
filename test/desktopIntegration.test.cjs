/* Run with node test/desktopIntegration.test.cjs (no Electron dependencies). */
const assert = require('assert');
const path = require('path');
const fs = require('fs');
const os = require('os');
const { isMovieFile, movieAccept, restoreWindowBounds, shouldReplaceOnDrop, fitHeaderTitle, collectMovieFiles } =
  require('../app/utils/desktopIntegration');
assert(isMovieFile({ name: 'Film.MKV', type: '' }));
assert(isMovieFile({ name: 'movie.unknown', type: 'video/mp4' }));
assert(!isMovieFile({ name: 'movie.mkv.txt', type: '' }));
assert(!isMovieFile({ name: 'movie', type: 'text/plain' }));
assert(movieAccept.includes('.mp4'));
const areas = [{ x: 0, y: 0, width: 1920, height: 1040 }, { x: -1280, y: 0, width: 1280, height: 720 }];
assert.strictEqual(restoreWindowBounds({ x: -1100, y: 100, width: 900, height: 600 }, areas).x, -1100);
assert.strictEqual(restoreWindowBounds({ x: 9000, y: 9000, width: 800, height: 600 }, areas).x, 277);
assert.strictEqual(restoreWindowBounds({ x: 1700, y: 900, width: 900, height: 700 }, areas).x, 1020);
assert.strictEqual(restoreWindowBounds({ x: 0, y: 0, width: 5000, height: 5000 }, areas).width, 1920);
assert.strictEqual(restoreWindowBounds({ x: 0, y: 0, width: null, height: 600 }, areas).width, 1366);
assert(shouldReplaceOnDrop({ type: 'drop', altKey: true }, false));
assert(shouldReplaceOnDrop({ type: 'drop', altKey: false }, true));
assert(!shouldReplaceOnDrop({ type: 'change', altKey: true }, true));
assert(!shouldReplaceOnDrop(undefined, true));
const measure = (value, size) => Array.from(value).length * size;
assert.strictEqual(fitHeaderTitle('short', 100, 12, 8, measure).size, 12);
let fitted = fitHeaderTitle('longer title', 100, 12, 6, measure);
assert(fitted.text === 'longer title' && measure(fitted.text, fitted.size) <= 100);
fitted = fitHeaderTitle('This Ebosl GnnL Testaronium', 60, 12, 8, measure);
assert(fitted.text.includes('…') && measure(fitted.text, fitted.size) <= 60);
assert.strictEqual(fitHeaderTitle('long', 1, 12, 8, measure).text, '');
const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'movieprint-import-'));
try {
  const movie = path.join(directory, 'A movie.MKV');
  fs.writeFileSync(movie, 'test');
  fs.mkdirSync(path.join(directory, 'directory.mp4'));
  const files = collectMovieFiles(['--debug', 'A movie.MKV', movie, 'missing.mp4', 'directory.mp4'], directory, path, fs);
  assert.strictEqual(files.length, 1);
  assert.strictEqual(files[0].path, movie);
  assert.strictEqual(files[0].size, 4);
} finally {
  fs.unlinkSync(path.join(directory, 'A movie.MKV'));
  fs.rmdirSync(path.join(directory, 'directory.mp4'));
  fs.rmdirSync(directory);
}
console.log('Desktop integration tests passed');
