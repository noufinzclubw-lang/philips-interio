// Downloads the stock media and turns each clip into still frames for smooth scroll playback.
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync, renameSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import '../media/sources.js';

const MEDIA = join(dirname(fileURLToPath(import.meta.url)), '..', 'media');
const RAW = join(MEDIA, 'raw');
mkdirSync(RAW, { recursive: true });

let ffmpeg = 'ffmpeg';
if (spawnSync(ffmpeg, ['-version']).status !== 0) {
  ffmpeg = (await import('ffmpeg-static').catch(() => ({}))).default;
  if (!ffmpeg) { console.error('ffmpeg is missing. Run "npm install" first, or install ffmpeg.'); process.exit(1); }
}
const run = args => {
  const r = spawnSync(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-y', ...args], { stdio: 'inherit' });
  if (r.status !== 0) throw new Error('ffmpeg failed');
};
async function get(url) {
  const file = join(RAW, new URL(url).pathname.split('/').pop());
  if (existsSync(file)) return file;           // drop a file here by hand to skip the download
  console.log('Downloading', url);
  const r = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0' } });
  if (!r.ok) throw new Error(`${r.status} for ${url}. Download it by hand into media/raw and run this again.`);
  writeFileSync(file + '.part', Buffer.from(await r.arrayBuffer()));
  renameSync(file + '.part', file);
  return file;
}

const runAsync = args => new Promise((ok, no) => spawn(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-y', ...args], { stdio: 'inherit' })
  .on('error', no).on('close', c => c === 0 ? ok() : no(new Error('ffmpeg failed'))));
const only = process.argv[2];                // 'npm run media kitchen' rebuilds one scene
const jobs = [];
const manifest = { scenes: {}, photos: {} };
for (const [name, sizes] of Object.entries(SOURCES.scenes)) {
  manifest.scenes[name] = {};
  for (const [key, c] of Object.entries(sizes)) {
    if (only && only !== name) { manifest.scenes[name][key] = readdirSync(join(MEDIA, 'frames', name, key)).length; continue; }
    const src = await get(c.url);
    jobs.push(async () => {
    const dir = join(MEDIA, 'frames', name, key);
    rmSync(dir, { recursive: true, force: true });
    mkdirSync(dir, { recursive: true });
    const shape = key === 'd' ? 'scale=1920:-2:flags=lanczos' : (c.crop ? `crop=trunc(ih*9/32)*2:ih:(iw-ow)*${c.cropX ?? .5}:0,` : '') + 'scale=900:-2:flags=lanczos';
    await runAsync(['-ss', String(c.start), '-t', String(c.len), '-i', src, '-an', '-vf', `fps=${c.frames}/${c.len},${shape}${c.grade ? ',' + c.grade : ''}`,
      '-frames:v', String(c.frames), '-c:v', 'libwebp', '-quality', key === 'd' ? '74' : '70', '-compression_level', '4', join(dir, '%03d.webp')]);
    const files = readdirSync(dir);
    const mb = files.reduce((n, f) => n + statSync(join(dir, f)).size, 0) / 1e6;
    manifest.scenes[name][key] = files.length;
    console.log(`${name}/${key}: ${files.length} frames, ${mb.toFixed(1)} MB`);
    });
  }
}
// three clips at a time
await Promise.all([0, 1, 2].map(async () => { while (jobs.length) await jobs.shift()(); }));
mkdirSync(join(MEDIA, 'photos'), { recursive: true });
for (const [name, url] of Object.entries(SOURCES.photos)) {
  const src = await get(`${url}?auto=compress&cs=tinysrgb&w=1400&h=1050&fit=crop`);
  run(['-i', src, '-frames:v', '1', '-c:v', 'libwebp', '-quality', '74', join(MEDIA, 'photos', `${name}.webp`)]);
  manifest.photos[name] = true;
}
for (const [name, url] of Object.entries(SOURCES.wide)) {
  const src = await get(`${url}?auto=compress&cs=tinysrgb&w=2400`);
  run(['-i', src, '-frames:v', '1', '-c:v', 'libwebp', '-quality', '80', join(MEDIA, 'photos', `${name}.webp`)]);
}
writeFileSync(join(MEDIA, 'manifest.js'), `// Written by 'npm run media'.\nwindow.MEDIA = ${JSON.stringify(manifest)};\n`);
console.log('Done. Start the site with "npm run dev".');
