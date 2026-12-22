import { build } from 'esbuild'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { readFileSync, writeFileSync, copyFileSync, existsSync } from 'node:fs'
import { launch } from '../look.mjs'
const json = (p) => JSON.parse(readFileSync(p, 'utf8'))
const story = json('tests/film/story.json')
const { fps, segments } = json('tests/film/timing.json')
const proof = process.argv.includes('--proof')
const dir = '.test/film/'
const name = 'Christmas-Commons-demo.mp4'
const tmp = dir + 'finished.mp4'
const code = (
  await build({
    entryPoints: ['tests/film/render.js'],
    platform: 'browser',
    bundle: true,
    write: false,
    format: 'iife',
  })
).outputFiles[0].text
const chapterTitles = {
  plate: 'One extra plate',
  enter: 'How the village works',
  table: 'Finding a seat and a friend',
  map: 'Bengaluru and Paw Noël',
  bowl: 'A full bowl and a welcome',
}
const chapters = []
let total = 0
for (const [key] of story) {
  if (chapterTitles[key]) chapters.push({ title: chapterTitles[key], start: total })
  total += segments[key].duration
}
const metadata = chapters
  .map(({ title, start }, i) =>
    [
      '[CHAPTER]',
      'TIMEBASE=1/' + fps,
      'START=' + start,
      'END=' + (chapters[i + 1]?.start ?? total),
      'title=' + title,
    ].join('\n'),
  )
  .join('\n')
writeFileSync(dir + 'chapters.txt', ';FFMETADATA1\n' + metadata + '\n')
const browser = await launch()
let encoder
try {
  const p = await browser.newPage()
  p.on('pageerror', (e) => console.error(e.message))
  for (const [type, family, weight] of [
    ['Fraunces', 'fraunces', 700],
    ['Body', 'nunito', 800],
    ['Pixel', 'jersey-10', 400],
  ]) {
    const file =
      'node_modules/@fontsource/' +
      family +
      '/files/' +
      family +
      '-latin-' +
      weight +
      '-normal.woff2'
    const src = 'url(data:font/woff2;base64,' + readFileSync(file, 'base64') + ')'
    await p.evaluate(
      async ({ type, src }) => document.fonts.add(await new FontFace(type, src).load()),
      { type, src },
    )
  }
  await p.addScriptTag({ content: code })
  if (!proof) {
    encoder = spawn(
      'ffmpeg',
      [
        '-y',
        '-loglevel',
        'error',
        '-f',
        'image2pipe',
        '-framerate',
        String(fps),
        '-c:v',
        'mjpeg',
        '-i',
        'pipe:0',
        '-i',
        'tests/film/score.m4a',
        '-f',
        'ffmetadata',
        '-i',
        dir + 'chapters.txt',
        '-map',
        '0:v:0',
        '-map',
        '1:a:0',
        '-map_chapters',
        '2',
        '-vf',
        'scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p',
        '-colorspace',
        'bt709',
        '-color_trc',
        'bt709',
        '-color_primaries',
        'bt709',
        '-c:v',
        'libx264',
        '-crf',
        '16',
        '-preset',
        'veryfast',
        '-threads',
        '4',
        '-c:a',
        'copy',
        '-metadata',
        'title=One Extra Plate | The Christmas Commons',
        '-movflags',
        '+faststart',
        tmp,
      ],
      { stdio: ['pipe', 'inherit', 'inherit'] },
    )
    await once(encoder, 'spawn')
  }
  let number = 0
  for (const [key, heading, ...lines] of story) {
    const { duration, starts } = segments[key]
    const path = dir + key + '.json'
    const frames = proof
      ? [0.28, 0.84].map((k) => Math.floor(k * duration))
      : Array.from({ length: duration }, (_, i) => i)
    const live = ![
      'plate',
      'room',
      'park',
      'kitchen',
      'title',
      'bowl',
      'friends',
      'extra',
      'end',
    ].includes(key)
    if (live && !existsSync(path)) throw Error('Run the recording first. Missing ' + path)
    const film = live ? json(path) : null
    if (film) {
      number++
      const needed = new Set(
        frames.map((n) => film.frames.findLast((f) => f.at <= n / (duration - 1))),
      )
      film.frames = film.frames.filter((f) => needed.has(f))
      for (const f of film.frames) f.src = readFileSync(dir + f.file, 'base64')
    }
    await p.evaluate((d) => window.setup(d), {
      key,
      heading,
      lines,
      starts,
      duration,
      fps,
      film,
      number,
    })
    const began = Date.now()
    for (const n of frames) {
      const data = await p.evaluate((n) => window.draw(n), n)
      const jpeg = Buffer.from(data, 'base64')
      if (proof)
        writeFileSync(dir + 'proof-' + key + (n > duration / 2 ? '-late' : '') + '.jpg', jpeg)
      else if (!encoder.stdin.write(jpeg)) await once(encoder.stdin, 'drain')
    }
    console.log(key, frames.length, Math.round((Date.now() - began) / 100) / 10, 's')
  }
  if (encoder) {
    const closed = once(encoder, 'close')
    encoder.stdin.end()
    if ((await closed)[0] !== 0) throw Error('Film encoding failed')
    if (!process.argv.includes('--stage')) copyFileSync(tmp, name)
  }
} finally {
  if (encoder?.exitCode === null) encoder.kill()
  await browser.close()
}
