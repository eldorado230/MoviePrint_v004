#!/usr/bin/env node
/* Convert an unsupported source into a separate, legacy-decoder-compatible MP4. */
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

function run(command, args, options = {}) {
  const result = spawnSync(command, args, { windowsHide: true, ...options });
  if (result.error) throw new Error(`${command}: ${result.error.message}`);
  if (result.status !== 0) throw new Error(`${command} failed (exit ${result.status})${result.stderr ? `: ${String(result.stderr).trim()}` : ''}`);
  return result.stdout;
}

function probeVideo(input, ffprobe = process.env.FFPROBE_PATH || 'ffprobe') {
  const result = JSON.parse(run(ffprobe, [
    '-v', 'error', '-select_streams', 'V:0', '-show_streams', '-of', 'json', input,
  ], { encoding: 'utf8', maxBuffer: 1024 * 1024 }));
  const stream = result.streams && result.streams[0];
  if (!stream || !stream.width || !stream.height) throw new Error('No usable video stream found.');
  return stream;
}

function conversionArgs(input, temporaryOutput, stream) {
  const hdr = ['smpte2084', 'arib-std-b67'].includes(stream.color_transfer);
  const filter = (hdr
    ? 'zscale=t=linear:npl=100,format=gbrpf32le,zscale=p=bt709,tonemap=tonemap=mobius:desat=2,zscale=t=bt709:m=bt709:r=limited,format=yuv420p'
    : 'format=yuv420p') + ',pad=ceil(iw/2)*2:ceil(ih/2)*2';
  return [
    '-hide_banner', '-nostdin', '-n', '-i', input,
    '-map', '0:V:0', '-map', '0:a:0?', '-vf', filter,
    '-c:v', 'libx264', '-preset', 'fast', '-crf', '18', '-pix_fmt', 'yuv420p',
    ...(hdr ? ['-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-color_range', 'tv'] : []),
    '-fps_mode', 'passthrough', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart',
    temporaryOutput,
  ];
}

function prepareVideo(inputFile, outputFile, options = {}) {
  const input = path.resolve(inputFile);
  const output = path.resolve(outputFile);
  if (path.extname(output).toLowerCase() !== '.mp4') throw new Error('Output must be an MP4 file.');
  if (!fs.statSync(input).isFile()) throw new Error('Input must be a regular file.');
  if (input === output || fs.existsSync(output)) throw new Error('Output already exists; choose a new filename.');
  const stream = probeVideo(input, options.ffprobe);
  const directory = fs.mkdtempSync(path.join(path.dirname(output), '.movieprint-conversion-'));
  const temporaryOutput = path.join(directory, 'output.mp4');
  try {
    run(options.ffmpeg || process.env.FFMPEG_PATH || 'ffmpeg', conversionArgs(input, temporaryOutput, stream), { stdio: 'inherit' });
    const converted = probeVideo(temporaryOutput, options.ffprobe);
    if (converted.codec_name !== 'h264' || converted.pix_fmt !== 'yuv420p') throw new Error('Unexpected output codec or pixel format.');
    // Commit the finished file exclusively; never overwrite an existing movie.
    try {
      fs.linkSync(temporaryOutput, output);
    } catch (error) {
      if (!['EPERM', 'ENOTSUP', 'EOPNOTSUPP', 'EXDEV'].includes(error.code)) throw error;
      fs.copyFileSync(temporaryOutput, output, fs.constants.COPYFILE_EXCL);
    }
    return output;
  } finally {
    if (fs.existsSync(temporaryOutput)) fs.unlinkSync(temporaryOutput);
    fs.rmdirSync(directory);
  }
}

if (require.main === module) {
  if (process.argv.length !== 4) {
    console.error('Usage: node scripts/prepare-video.cjs <input video> <new output.mp4>');
    process.exitCode = 2;
  } else {
    try {
      const output = prepareVideo(process.argv[2], process.argv[3]);
      console.log(`Import this compatibility copy into MoviePrint: ${output}`);
    } catch (error) {
      console.error(error.message);
      process.exitCode = 1;
    }
  }
}

module.exports = { probeVideo, conversionArgs, prepareVideo };
