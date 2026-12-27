import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';
import ffprobeStatic from 'ffprobe-static';
import { DEMO_SCENES } from './storyboard.mjs';

const audioDir = path.resolve('demo/audio');
fs.mkdirSync(audioDir, { recursive: true });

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

async function synthesizeEdge(text, outMp3) {
  const tts = new MsEdgeTTS();
  await tts.setMetadata('en-US-AndrewNeural', OUTPUT_FORMAT.AUDIO_24KHZ_96KBITRATE_MONO_MP3);
  const { audioStream } = tts.toStream(text, { rate: '+4%' });
  await new Promise((resolve, reject) => {
    const ws = fs.createWriteStream(outMp3);
    audioStream.pipe(ws);
    audioStream.on('error', reject);
    ws.on('finish', resolve);
    ws.on('error', reject);
  });
}

function synthesizeWindowsSapi(text, outWav) {
  const escaped = text.replace(/'/g, "''");
  const psScript = `
Add-Type -AssemblyName System.Speech
$synth = New-Object System.Speech.Synthesis.SpeechSynthesizer
$voices = $synth.GetInstalledVoices()
$zira = $voices | Where-Object { $_.VoiceInfo.Name -like '*Zira*' } | Select-Object -First 1
if ($zira) { $synth.SelectVoice($zira.VoiceInfo.Name) }
$synth.Rate = 1
$synth.SetOutputToWaveFile('${outWav.replace(/'/g, "''")}')
$synth.Speak('${escaped}')
$synth.Dispose()
`;
  execFileSync('powershell.exe', ['-NoProfile', '-Command', psScript], { stdio: 'inherit' });
}

const manifest = [];
let totalSeconds = 0;

for (const scene of DEMO_SCENES) {
  const mp3Path = path.join(audioDir, `${scene.id}.mp3`);
  const wavPath = path.join(audioDir, `${scene.id}.wav`);
  let finalPath = mp3Path;
  let engine = 'msedge-tts (en-US-AndrewNeural)';

  try {
    await synthesizeEdge(scene.narration, mp3Path);
    if (!fs.existsSync(mp3Path) || fs.statSync(mp3Path).size < 2000) {
      throw new Error('Edge TTS produced empty audio');
    }
  } catch (err) {
    console.warn(`[Voiceover] Edge TTS failed for ${scene.id} (${err.message}), falling back to Windows SAPI...`);
    synthesizeWindowsSapi(scene.narration, wavPath);
    finalPath = wavPath;
    engine = 'Windows SAPI (Microsoft Zira Desktop)';
  }

  const durationSec = probeDuration(finalPath);
  totalSeconds += durationSec;
  manifest.push({
    id: scene.id,
    audioPath: finalPath,
    durationSec: Number(durationSec.toFixed(2)),
    engine,
  });
  console.log(`Generated ${scene.id}: ${durationSec.toFixed(2)}s via ${engine}`);
}

const manifestPath = path.join(audioDir, 'manifest.json');
fs.writeFileSync(
  manifestPath,
  JSON.stringify({ totalSeconds: Number(totalSeconds.toFixed(2)), scenes: manifest }, null, 2)
);
console.log(`Total narration duration: ${totalSeconds.toFixed(2)}s (limit: 180s)`);
if (totalSeconds > 174) {
  throw new Error(`Narration duration (${totalSeconds.toFixed(1)}s) exceeds 174s safety cap!`);
}
