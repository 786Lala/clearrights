import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import ffmpegPath from 'ffmpeg-static';
import ffprobeStatic from 'ffprobe-static';

const audioManifest = JSON.parse(fs.readFileSync(path.resolve('demo/audio/manifest.json'), 'utf8'));
const videoManifest = JSON.parse(fs.readFileSync(path.resolve('demo/raw/video-manifest.json'), 'utf8'));

const segmentsDir = path.resolve('demo/raw/segments');
const framesDir = path.resolve('demo/frames');
fs.mkdirSync(segmentsDir, { recursive: true });
fs.mkdirSync(framesDir, { recursive: true });

function probeDuration(filePath) {
  const out = execFileSync(
    ffprobeStatic.path,
    [
      '-v',
      'error',
      '-show_entries',
      'format=duration',
      '-of',
      'default=noprint_wrappers=1:nokey=1',
      filePath,
    ],
    { encoding: 'utf8' }
  );
  return Number.parseFloat(out.trim());
}

const segmentFiles = [];

for (let i = 0; i < audioManifest.scenes.length; i += 1) {
  const aScene = audioManifest.scenes[i];
  const vScene = videoManifest.scenes.find((s) => s.id === aScene.id);
  if (!vScene) throw new Error(`Missing recorded video for ${aScene.id}`);

  const segOut = path.join(segmentsDir, `${aScene.id}.mp4`);
  const clipDuration = Number((aScene.durationSec + 0.45).toFixed(2));
  const rawVideoDur = probeDuration(vScene.videoPath);

  // For scene-04 we waited for model analysis before starting choreography, so trim leading load if video is longer
  const trimStart =
    aScene.id === 'scene-04' && rawVideoDur > clipDuration + 1.5
      ? Math.max(0, Number((rawVideoDur - clipDuration - 0.3).toFixed(2)))
      : 0;

  execFileSync(
    ffmpegPath,
    [
      '-y',
      '-ss',
      String(trimStart),
      '-i',
      vScene.videoPath,
      '-i',
      aScene.audioPath,
      '-t',
      String(clipDuration),
      '-vf',
      `scale=1920:1080:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:(oh-ih)/2,fps=30,format=yuv420p,tpad=stop_mode=clone:stop_duration=4`,
      '-af',
      'apad=pad_dur=0.45',
      '-c:v',
      'libx264',
      '-preset',
      'medium',
      '-crf',
      '20',
      '-c:a',
      'aac',
      '-ar',
      '48000',
      '-ac',
      '2',
      '-b:a',
      '192k',
      '-shortest',
      segOut,
    ],
    { stdio: 'inherit' }
  );

  // Export mid-scene verification still frame
  const midTime = Math.max(1, Number((clipDuration * 0.55).toFixed(2)));
  const frameOut = path.join(framesDir, `${aScene.id}.png`);
  execFileSync(
    ffmpegPath,
    ['-y', '-ss', String(midTime), '-i', segOut, '-frames:v', '1', frameOut],
    { stdio: 'ignore' }
  );

  segmentFiles.push(segOut);
  console.log(`Muxed ${aScene.id} (${clipDuration}s) -> ${segOut}`);
}

const concatListPath = path.join(segmentsDir, 'concat.txt');
fs.writeFileSync(
  concatListPath,
  segmentFiles.map((f) => `file '${f.replace(/\\/g, '/').replace(/'/g, "'\\''")}'`).join('\n')
);

const finalMp4 = path.resolve('demo/clearrights-demo.mp4');
execFileSync(
  ffmpegPath,
  [
    '-y',
    '-f',
    'concat',
    '-safe',
    '0',
    '-i',
    concatListPath,
    '-c:v',
    'libx264',
    '-preset',
    'medium',
    '-crf',
    '20',
    '-pix_fmt',
    'yuv420p',
    '-c:a',
    'aac',
    '-ar',
    '48000',
    '-ac',
    '2',
    '-b:a',
    '192k',
    '-movflags',
    '+faststart',
    finalMp4,
  ],
  { stdio: 'inherit' }
);

const finalInfo = execFileSync(
  ffprobeStatic.path,
  ['-v', 'error', '-show_format', '-show_streams', '-of', 'json', finalMp4],
  { encoding: 'utf8' }
);
const parsed = JSON.parse(finalInfo);
const duration = Number.parseFloat(parsed.format.duration);
const sizeMb = (Number.parseInt(parsed.format.size, 10) / (1024 * 1024)).toFixed(2);
const videoStream = parsed.streams.find((s) => s.codec_type === 'video');
const audioStream = parsed.streams.find((s) => s.codec_type === 'audio');

console.log(
  `\nFINAL DEMO VIDEO READY: ${finalMp4}\n` +
    `Duration: ${duration.toFixed(2)}s (${Math.floor(duration / 60)}m ${Math.round(duration % 60)}s)\n` +
    `Resolution: ${videoStream?.width}x${videoStream?.height} (${videoStream?.codec_name})\n` +
    `Audio: ${audioStream?.codec_name} ${audioStream?.sample_rate}Hz (${audioStream?.channels}ch)\n` +
    `Size: ${sizeMb} MB`
);

if (duration > 179.5) {
  throw new Error(`Final MP4 duration (${duration.toFixed(2)}s) exceeds 3-minute hackathon limit!`);
}
if (!videoStream || !audioStream) {
  throw new Error('Final MP4 is missing video or audio stream!');
}
