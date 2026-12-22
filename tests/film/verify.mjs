import { execFileSync } from 'node:child_process'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const file = process.argv[2] || 'Christmas-Commons-demo.mp4'
const story = JSON.parse(readFileSync('tests/film/story.json', 'utf8'))
const { segments, fps } = JSON.parse(readFileSync('tests/film/timing.json', 'utf8'))
const probe = JSON.parse(
  execFileSync('ffprobe', [
    '-v',
    'error',
    '-show_streams',
    '-show_format',
    '-show_chapters',
    '-of',
    'json',
    file,
  ]),
)
const v = probe.streams.find((s) => s.codec_type === 'video')
const a = probe.streams.find((s) => s.codec_type === 'audio')
const transcript = readFileSync('docs/one-extra-plate.md', 'utf8')
let frames = 0,
  lines = 0
const chapterStarts = []
for (const [id, , ...text] of story) {
  if (['plate', 'enter', 'table', 'map', 'bowl'].includes(id)) chapterStarts.push(frames / fps)
  const { duration, starts } = segments[id]
  assert.ok(transcript.includes(text.join(' ')), 'Update transcript for ' + id)
  assert.equal(text.length, starts.length)
  assert.equal(starts[0], 0)
  for (const [i, start] of starts.entries()) {
    assert.ok((starts[i + 1] ?? duration) - start > 20, 'caption length ' + id)
    assert.ok(text[i].trim())
    assert.ok(
      (text[i].length * fps) / ((starts[i + 1] ?? duration) - start) <= 18,
      'caption speed ' + id,
    )
  }
  frames += duration
  lines += text.length
}
assert.equal(v.codec_name, 'h264')
assert.equal(v.pix_fmt, 'yuv420p')
assert.equal(v.width, 1600)
assert.equal(v.height, 900)
assert.equal(a.codec_name, 'aac')
assert.equal(v.nb_frames, String(frames))
assert.ok(Math.abs(+v.duration - frames / fps) < 0.01)
assert.ok(Math.abs(+a.duration - frames / fps) < 0.15)
assert.equal(probe.chapters.length, chapterStarts.length)
for (const [i, c] of probe.chapters.entries()) {
  assert.ok(Math.abs(c.start_time - chapterStarts[i]) < 0.02)
  console.log(c.start_time, '→', c.end_time, c.tags.title)
}
console.log(
  'Passed',
  frames,
  'frames,',
  story.length,
  'scenes,',
  lines,
  'caption segments.',
  probe.format.tags.title,
  'Video',
  v.duration,
  'Audio',
  a.duration,
  probe.format.size,
  'bytes',
)
execFileSync(
  'ffmpeg',
  ['-v', 'error', '-xerror', '-i', file, '-map', '0:v', '-map', '0:a', '-f', 'null', '-'],
  { stdio: 'inherit' },
)
console.log('All video frames and audio samples decoded without errors.')
