import { execFileSync } from 'node:child_process';

const steps = [
  'scripts/video/generate-voiceover.mjs',
  'scripts/video/record-scenes.mjs',
  'scripts/video/assemble-video.mjs',
];

for (const script of steps) {
  console.log(`\n=== Running ${script} ===`);
  execFileSync(process.execPath, [script], { stdio: 'inherit' });
}
