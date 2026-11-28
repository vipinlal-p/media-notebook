import { execFileSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { demoTitles } from '../src/shared/catalog-data.js'

const root = path.resolve(import.meta.dirname, '..')
const posterDir = path.join(root, 'public/assets/posters')
const backdropDir = path.join(root, 'public/assets/backdrops')
const clipDir = path.join(root, 'public/assets/clips')

for (const dir of [posterDir, backdropDir, clipDir]) mkdirSync(dir, { recursive: true })

const palettes: Record<string, [string, string, string]> = {
  scifi: ['#0b1026', '#3b1d75', '#5ee7f7'],
  thriller: ['#120608', '#5b1020', '#ff4d5e'],
  drama: ['#17110e', '#6b3b25', '#ffd18c'],
  action: ['#0d0d12', '#7a2312', '#ff9b42'],
  comedy: ['#1a0f24', '#7b2c8f', '#ffd75e'],
  documentary: ['#03151c', '#12566b', '#7fe3d0'],
  adventure: ['#0a1520', '#1f5c74', '#ffcf6b'],
  kids: ['#141033', '#4346a8', '#ff87c3'],
}

const escapeXml = (value: string) =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

function splitTitle(title: string, max = 15): string[] {
  const words = title.split(' ')
  const lines: string[] = []
  let line = ''
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word
    if (candidate.length > max && line) {
      lines.push(line)
      line = word
    } else {
      line = candidate
    }
  }
  if (line) lines.push(line)
  return lines.slice(0, 4)
}

function posterSvg(title: string, palette: [string, string, string], index: number): string {
  const [dark, mid, accent] = palette
  const lines = splitTitle(title)
  const fontSize = lines.length > 3 ? 54 : lines.length > 2 ? 62 : 72
  const text = lines
    .map(
      (line, i) =>
        `<text x="250" y="${438 + i * (fontSize + 8)}" font-family="Arial, Helvetica, sans-serif" font-size="${fontSize}" font-weight="800" fill="#ffffff" text-anchor="middle" letter-spacing="-2">${escapeXml(line.toUpperCase())}</text>`,
    )
    .join('\n    ')
  return `<svg xmlns="http://www.w3.org/2000/svg" width="500" height="750" viewBox="0 0 500 750">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${dark}"/><stop offset="0.65" stop-color="${mid}"/><stop offset="1" stop-color="${dark}"/>
    </linearGradient>
    <radialGradient id="glow" cx="0.7" cy="0.25" r="0.75">
      <stop offset="0" stop-color="${accent}" stop-opacity="0.85"/><stop offset="1" stop-color="${accent}" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="500" height="750" fill="url(#bg)"/>
  <rect width="500" height="750" fill="url(#glow)"/>
  <circle cx="${100 + (index % 4) * 85}" cy="${150 + (index % 3) * 55}" r="${110 + (index % 5) * 14}" fill="none" stroke="${accent}" stroke-opacity="0.45" stroke-width="2"/>
  <circle cx="${390 - (index % 3) * 60}" cy="${270 + (index % 4) * 40}" r="70" fill="${accent}" fill-opacity="0.12"/>
  <path d="M0 620 Q160 520 300 610 T500 570 V750 H0 Z" fill="#000000" fill-opacity="0.45"/>
  <text x="250" y="94" font-family="Arial, Helvetica, sans-serif" font-size="18" font-weight="700" fill="${accent}" text-anchor="middle" letter-spacing="7">A NETFLIX CLONE ORIGINAL</text>
  ${text}
  <text x="250" y="704" font-family="Arial, Helvetica, sans-serif" font-size="17" fill="#ffffff" fill-opacity="0.72" text-anchor="middle" letter-spacing="4">WATCH NOW</text>
</svg>
`
}

function backdropSvg(title: string, palette: [string, string, string], index: number): string {
  const [dark, mid, accent] = palette
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="900" viewBox="0 0 1600 900">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${dark}"/><stop offset="0.55" stop-color="${mid}"/><stop offset="1" stop-color="#050505"/>
    </linearGradient>
    <radialGradient id="glow" cx="0.72" cy="0.3" r="0.7">
      <stop offset="0" stop-color="${accent}" stop-opacity="0.8"/><stop offset="1" stop-color="${accent}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="fade" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#141414" stop-opacity="0.9"/><stop offset="0.65" stop-color="#141414" stop-opacity="0.15"/>
    </linearGradient>
  </defs>
  <rect width="1600" height="900" fill="url(#bg)"/>
  <rect width="1600" height="900" fill="url(#glow)"/>
  <circle cx="${1120 + (index % 3) * 90}" cy="${260 + (index % 4) * 70}" r="${200 + (index % 5) * 30}" fill="none" stroke="${accent}" stroke-opacity="0.35" stroke-width="3"/>
  <circle cx="1310" cy="650" r="140" fill="${accent}" fill-opacity="0.14"/>
  <path d="M0 720 Q380 560 760 690 T1600 620 V900 H0 Z" fill="#000000" fill-opacity="0.5"/>
  <rect width="1600" height="900" fill="url(#fade)"/>
  <text x="90" y="380" font-family="Arial, Helvetica, sans-serif" font-size="86" font-weight="800" fill="#ffffff" letter-spacing="-3">${escapeXml(title.toUpperCase())}</text>
  <text x="94" y="435" font-family="Arial, Helvetica, sans-serif" font-size="24" font-weight="700" fill="${accent}" letter-spacing="9">NOW STREAMING</text>
</svg>
`
}

demoTitles.forEach((item, index) => {
  const palette = palettes[item.clip] ?? palettes.drama
  writeFileSync(path.join(posterDir, `${item.id}.svg`), posterSvg(item.title, palette, index))
  writeFileSync(path.join(backdropDir, `${item.id}.svg`), backdropSvg(item.title, palette, index))
})
console.log(`Generated ${demoTitles.length} posters and backdrops.`)

writeFileSync(
  path.join(posterDir, 'default.svg'),
  `<svg xmlns="http://www.w3.org/2000/svg" width="500" height="750"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#1f1f24"/><stop offset="1" stop-color="#e50914"/></linearGradient></defs><rect width="500" height="750" fill="url(#g)"/><text x="250" y="390" font-family="Arial" font-size="62" font-weight="800" fill="white" text-anchor="middle">YOUR MEDIA</text></svg>`,
)
writeFileSync(
  path.join(backdropDir, 'default.svg'),
  `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="900"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#111114"/><stop offset="1" stop-color="#e50914"/></linearGradient></defs><rect width="1600" height="900" fill="url(#g)"/></svg>`,
)

const font = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
for (const [clip, palette] of Object.entries(palettes)) {
  const output = path.join(clipDir, `${clip}.mp4`)
  const [dark, mid, accent] = palette
  const args = [
    '-y',
    '-f', 'lavfi',
    '-i', `gradients=s=960x540:c0=${dark}:c1=${mid}:n=3:speed=0.012:d=22`,
    '-f', 'lavfi',
    '-i', 'sine=frequency=180:duration=22',
    '-filter_complex',
    `drawtext=fontfile=${font}:text='${clip.toUpperCase()}':fontcolor=${accent}:fontsize=82:x=(w-text_w)/2:y=(h-text_h)/2:box=1:boxcolor=black@0.25:boxborderw=22`,
    '-af', 'volume=0.02',
    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '30', '-pix_fmt', 'yuv420p',
    '-profile:v', 'baseline', '-level', '3.0', '-bf', '0', '-g', '50',
    '-c:a', 'aac', '-b:a', '32k', '-t', '22', '-movflags', '+faststart',
    output,
  ]
  execFileSync('ffmpeg', args, { stdio: 'ignore' })
  console.log(`Generated clip ${clip}.mp4`)
}
