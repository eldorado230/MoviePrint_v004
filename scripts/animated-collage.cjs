#!/usr/bin/env node
/* Experimental animated export for MoviePrint interval-sheet JSON files. */
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const { probeVideo } = require('./prepare-video.cjs');

const FPS = 12;
const FORMATS = {
  '.mp4': ['-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', '-movflags', '+faststart'],
  '.webm': ['-c:v', 'libvpx-vp9', '-pix_fmt', 'yuv420p', '-crf', '26', '-b:v', '0'],
  '.apng': ['-c:v', 'apng', '-plays', '0', '-f', 'apng'],
  '.webp': ['-c:v', 'libwebp_anim', '-loop', '0', '-quality', '85'],
  '.gif': ['-loop', '0'],
};

function ffmpeg(args) {
  const executable = process.env.FFMPEG_PATH || 'ffmpeg';
  const result = spawnSync(executable, ['-hide_banner', '-nostdin', '-loglevel', 'error', '-n', ...args], { stdio: 'inherit', windowsHide: true });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`FFmpeg failed (exit ${result.status}).`);
}

function indexes(value) {
  if (!value) return [];
  if (!/^\d+(,\d+)*$/.test(value)) throw new Error('Cell indices must be comma-separated positive integers.');
  return value.split(',').map(Number);
}

function planCells(sheet, animated, spans) {
  const frames = sheet.frameNumberArray;
  const columns = sheet.columnCount;
  if (!Array.isArray(frames) || !frames.length || frames.length > 36 || frames.some(n => !Number.isSafeInteger(n) || n < 0)) {
    throw new Error('Use an interval sheet with 1–36 valid frame numbers.');
  }
  if (!Number.isSafeInteger(columns) || columns < 1 || columns > 12) throw new Error('Invalid column count.');
  const transform = sheet.transformObject || {};
  if (['cropTop', 'cropBottom', 'cropLeft', 'cropRight'].some(k => transform[k]) ||
      (transform.rotationFlag !== undefined && transform.rotationFlag !== 3) || transform.aspectRatioInv != null) {
    throw new Error('This experimental exporter does not support a transformed sheet. Reset the sheet transform before exporting.');
  }
  const rows = Math.ceil(frames.length / columns);
  const selected = new Set(animated);
  const spanSet = new Set(spans);
  if (!selected.size) throw new Error('Select at least one animated cell using --animate.');
  for (const i of [...selected, ...spanSet]) {
    if (!Number.isSafeInteger(i) || i < 1 || i > frames.length) throw new Error(`Invalid cell index: ${i}`);
  }
  const occupied = new Set();
  const covered = new Set();
  for (const i of spanSet) {
    const zero = i - 1;
    if (zero % columns === columns - 1 || i + columns + 1 > frames.length) throw new Error(`Cell ${i} cannot span a complete 2x2 block.`);
    for (const j of [i, i + 1, i + columns, i + columns + 1]) {
      if (occupied.has(j)) throw new Error('Overlapping 2x2 spans.');
      occupied.add(j);
      if (j !== i) covered.add(j);
    }
  }
  for (const i of selected) if (covered.has(i)) throw new Error(`Animated cell ${i} is covered by a span.`);
  const cells = frames.map((frame, zero) => ({
    index: zero + 1, frame, x: zero % columns, y: Math.floor(zero / columns),
    span: spanSet.has(zero + 1) ? 2 : 1, animated: selected.has(zero + 1),
  })).filter(cell => !covered.has(cell.index));
  return { cells, columns, rows };
}

function rate(value) {
  const [a, b] = String(value || '').split('/').map(Number);
  return b > 0 ? a / b : NaN;
}

function exportCollage(sheetFile, outputFile, options) {
  const output = path.resolve(outputFile);
  const extension = path.extname(output).toLowerCase();
  if (!Object.prototype.hasOwnProperty.call(FORMATS, extension)) throw new Error('Output format must be MP4, WebM, APNG, WebP or GIF.');
  if (fs.existsSync(output)) throw new Error('Output already exists; choose a different filename.');
  const sheet = JSON.parse(fs.readFileSync(sheetFile, 'utf8'));
  const input = options.source ? path.resolve(options.source) : sheet.filePath && path.resolve(path.dirname(path.resolve(sheetFile)), sheet.filePath);
  if (!input || !fs.statSync(input).isFile()) throw new Error('Movie file not found; supply --source <video>.');
  const { cells, columns, rows } = planCells(sheet, options.animate, options.span);
  const duration = options.seconds;
  const width = options.width;
  const height = options.height;
  if (![3, 4, 5].includes(duration)) throw new Error('Duration must be 3, 4 or 5 seconds.');
  if ([width, height].some(n => !Number.isSafeInteger(n) || n < 64 || n > 640 || n % 2 !== 0) || columns * width > 4096 || rows * height > 4096) {
    throw new Error('Use even cell dimensions from 64 to 640 pixels and a canvas no larger than 4096x4096.');
  }
  const stream = probeVideo(input);
  if (['smpte2084', 'arib-std-b67'].includes(stream.color_transfer)) throw new Error('Prepare an SDR compatibility copy with scripts/prepare-video.cjs first.');
  const fps = rate(stream.avg_frame_rate);
  const nominal = rate(stream.r_frame_rate);
  if (!Number.isFinite(fps) || fps <= 0 || !Number.isFinite(nominal) || Math.abs(fps - nominal) / fps > 0.001) {
    throw new Error('This exporter requires a constant-frame-rate source.');
  }
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'movieprint-collage-'));
  const finalDirectory = fs.mkdtempSync(path.join(path.dirname(output), '.movieprint-collage-'));
  const temporaryOutput = path.join(finalDirectory, 'result' + extension);
  try {
    const inputs = [];
    for (const cell of cells) {
      const clip = path.join(directory, `cell-${cell.index}.mkv`);
      const w = width * cell.span;
      const h = height * cell.span;
      const filter = [
        ...(cell.animated ? [] : ['trim=end_frame=1']),
        `scale=${w}:${h}:force_original_aspect_ratio=decrease:force_divisible_by=2`,
        `pad=${w}:${h}:(ow-iw)/2:(oh-ih)/2:black`, 'setsar=1',
        `tpad=stop_mode=clone:stop_duration=${duration}`, `fps=${FPS}`, 'format=yuv420p',
      ].join(',');
      ffmpeg(['-threads', '1', '-ss', (cell.frame / fps).toFixed(9), '-i', input, '-map', '0:V:0', '-an', '-sn', '-dn',
        '-filter_threads', '1', '-vf', filter, '-t', String(duration), '-c:v', 'ffv1', '-threads', '1', clip]);
      const cellStream = probeVideo(clip);
      if (!cellStream.width || !cellStream.height) throw new Error(`Could not decode cell ${cell.index}.`);
      inputs.push('-threads', '1', '-i', clip);
    }
    const layout = cells.map(cell => `${cell.x * width}_${cell.y * height}`).join('|');
    const labels = cells.map((cell, i) => `[${i}:v]`).join('');
    const graph = (cells.length > 1 ? `${labels}xstack=inputs=${cells.length}:layout=${layout}:fill=black,` : '[0:v]') +
      `pad=${columns * width}:${rows * height}:0:0:black[out]`;
    const composite = path.join(directory, 'composite.mkv');
    ffmpeg([...inputs, '-filter_complex_threads', '1', '-filter_complex', graph, '-map', '[out]', '-an', '-t', String(duration), '-c:v', 'ffv1', '-threads', '1', composite]);
    const gifPalette = extension === '.gif' ? ['-filter_complex', '[0:v]split[a][b];[a]palettegen[p];[b][p]paletteuse'] : [];
    ffmpeg(['-i', composite, '-an', '-filter_complex_threads', '1', ...gifPalette, ...FORMATS[extension], temporaryOutput]);
    if (!fs.statSync(temporaryOutput).size) throw new Error('Export is empty.');
    try {
      fs.linkSync(temporaryOutput, output);
    } catch (error) {
      if (!['EPERM', 'ENOTSUP', 'EOPNOTSUPP', 'EXDEV'].includes(error.code)) throw error;
      fs.copyFileSync(temporaryOutput, output, fs.constants.COPYFILE_EXCL);
    }
    return output;
  } finally {
    for (const folder of [directory, finalDirectory]) {
      for (const file of fs.readdirSync(folder)) fs.unlinkSync(path.join(folder, file));
      fs.rmdirSync(folder);
    }
  }
}

function parseOptions(args) {
  const options = { animate: [], span: [], seconds: 4, width: 320, height: 180 };
  for (let i = 0; i < args.length; i += 2) {
    const flag = args[i];
    const value = args[i + 1];
    if (value === undefined) throw new Error(`Missing value for ${flag}.`);
    if (flag === '--animate' || flag === '--span') options[flag.slice(2)] = indexes(value);
    else if (['--seconds', '--width', '--height'].includes(flag)) options[flag.slice(2)] = Number(value);
    else if (flag === '--source') options.source = value;
    else throw new Error(`Unknown option: ${flag}`);
  }
  return options;
}

if (require.main === module) {
  try {
    if (process.argv.length < 6) throw new Error('Usage: node scripts/animated-collage.cjs <sheet.json> <output> --animate 1,3 [--span 1] [--seconds 3|4|5] [--source <video>]');
    console.log(`Exported ${exportCollage(process.argv[2], process.argv[3], parseOptions(process.argv.slice(4)))}`);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}

module.exports = { planCells, parseOptions, exportCollage };
