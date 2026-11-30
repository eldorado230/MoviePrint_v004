/* Shared, dependency-free logic for desktop imports, window state and title fitting. */
const videoExtensions = ['mp4','m4v','mov','mkv','avi','wmv','webm','mpg','mpeg','mpe','m2v','ts','mts','m2ts','vob','divx','ogg','ogv','flv','asf','3gp','3g2','mxf','rm','rmvb'];
const movieAccept = ['video/*', ...videoExtensions.map(extension => '.' + extension)].join(',');

function isMovieFile(file) {
  if (!file || typeof file.name !== 'string') return false;
  if (typeof file.type === 'string' && /^video\//i.test(file.type)) return true;
  const extension = file.name.split('.').pop().toLowerCase();
  return file.name.includes('.') && videoExtensions.includes(extension);
}

function restoreWindowBounds(saved, workAreas) {
  const fallback = { width: 1366, height: 768 };
  const valid = saved && ['x', 'y', 'width', 'height'].every(key => Number.isFinite(saved[key])) &&
    saved.width > 0 && saved.height > 0;
  const overlap = (a, b) => Math.max(0, Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x)) *
    Math.max(0, Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y));
  if (!workAreas.length) return fallback;
  const display = valid ? workAreas.reduce((best, area) => overlap(saved, area) > overlap(saved, best) ? area : best) : workAreas[0];
  const positionValid = valid && overlap(saved, display) >= 10000;
  const width = Math.round(Math.min(display.width, Math.max(320, positionValid ? saved.width : fallback.width)));
  const height = Math.round(Math.min(display.height, Math.max(240, positionValid ? saved.height : fallback.height)));
  return {
    width,
    height,
    x: Math.round(positionValid ? Math.max(display.x, Math.min(saved.x, display.x + display.width - width)) : display.x + (display.width - width) / 2),
    y: Math.round(positionValid ? Math.max(display.y, Math.min(saved.y, display.y + display.height - height)) : display.y + (display.height - height) / 2),
  };
}

function shouldReplaceOnDrop(event, replaceOnDrop) {
  return !!(event && event.type === 'drop' && (replaceOnDrop || event.altKey));
}

function fitHeaderTitle(name, availableWidth, maximumSize, minimumSize, measure) {
  const max = Math.max(1, maximumSize);
  const min = Math.max(1, Math.min(max, minimumSize));
  if (availableWidth <= 0) return { text: '', size: min };
  if (measure(name, max) <= availableWidth) return { text: name, size: max };
  if (measure(name, min) <= availableWidth) {
    let low = min;
    let high = max;
    for (let i = 0; i < 12; i += 1) {
      const mid = (low + high) / 2;
      if (measure(name, mid) <= availableWidth) low = mid;
      else high = mid;
    }
    return { text: name, size: low };
  }
  const characters = Array.from(name);
  if (measure('…', min) > availableWidth) return { text: '', size: min };
  let low = 0;
  let high = characters.length - 1;
  let text = '…';
  while (low <= high) {
    const count = Math.floor((low + high) / 2);
    const front = Math.ceil(count / 2);
    const back = count - front;
    const candidate = characters.slice(0, front).join('') + '…' +
      (back ? characters.slice(-back).join('') : '');
    if (measure(candidate, min) <= availableWidth) {
      text = candidate;
      low = count + 1;
    } else high = count - 1;
  }
  return { text, size: min };
}

function collectMovieFiles(args, cwd, path, fs) {
  const seen = new Set();
  const files = [];
  for (const arg of args) {
    if (typeof arg !== 'string' || !arg || arg.startsWith('-')) continue;
    const fullPath = path.resolve(cwd, arg);
    const name = path.basename(fullPath);
    if (!isMovieFile({ name })) continue;
    try {
      const stat = fs.statSync(fullPath);
      if (!stat.isFile() || seen.has(fullPath)) continue;
      seen.add(fullPath);
      files.push({ name, path: fullPath, type: 'video/unknown', size: stat.size, lastModified: stat.mtimeMs });
    } catch (error) {
      // Ignore nonexistent paths and unreadable files in command-line arguments.
    }
  }
  return files;
}

module.exports = { isMovieFile, movieAccept, restoreWindowBounds, shouldReplaceOnDrop, fitHeaderTitle, collectMovieFiles };
