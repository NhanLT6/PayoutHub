// Sinh docs/.vitepress/theme/roadmap/icons.ts từ các icon mà data.ts dùng.
// Chạy lại sau khi thêm icon mới vào data.ts: node scripts/build-roadmap-icons.mjs
// Nguồn: simple-icons (logo, CC0) và lucide-static (icon khái niệm, ISC).
import { readFileSync, writeFileSync } from 'node:fs'

const root = new URL('../', import.meta.url)
const data = readFileSync(new URL('docs/.vitepress/theme/roadmap/data.ts', root), 'utf8')
const names = [...new Set([...data.matchAll(/icon: '((?:si|lu):[a-z0-9-]+)'/g)].map((m) => m[1]))].sort()

const out = {}
for (const key of names) {
  const [kind, name] = key.split(':')
  const file =
    kind === 'si'
      ? `node_modules/simple-icons/icons/${name}.svg`
      : `node_modules/lucide-static/icons/${name}.svg`
  const svg = readFileSync(new URL(file, root), 'utf8')
  const inner = svg
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/^[\s\S]*?<svg[^>]*>/, '')
    .replace(/<\/svg>\s*$/, '')
    .replace(/<title>[\s\S]*?<\/title>/, '')
    .replace(/\s+/g, ' ')
    .trim()
  out[key] = inner
}

const body = Object.entries(out)
  .map(([k, v]) => `  '${k}': ${JSON.stringify(v)},`)
  .join('\n')
writeFileSync(
  new URL('docs/.vitepress/theme/roadmap/icons.ts', root),
  `// File sinh tự động bởi scripts/build-roadmap-icons.mjs. Đừng sửa tay.\n` +
    `// si: = simple-icons (CC0), lu: = lucide (ISC).\n` +
    `export const icons: Record<string, string> = {\n${body}\n}\n`,
)
console.log(`${names.length} icons`)
