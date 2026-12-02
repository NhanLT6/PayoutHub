// Kiểm tra link nội bộ trong các trang markdown: trang có tồn tại không, anchor {#slug} có tồn tại không.
// Chạy: node scripts/check-links.mjs docs/system-design/flash-sale.md [file khác...]
// Không truyền file thì kiểm tra mọi .md trong docs/.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'

const docs = 'docs'
const walk = (dir) =>
  readdirSync(dir).flatMap((n) => {
    const p = join(dir, n)
    if (n.startsWith('.') || n === 'node_modules' || n === 'public') return []
    return statSync(p).isDirectory() ? walk(p) : p.endsWith('.md') ? [p] : []
  })

const files = process.argv.slice(2).length ? process.argv.slice(2) : walk(docs)
const anchorsOf = (file) => new Set([...readFileSync(file, 'utf8').matchAll(/\{#([a-z0-9-]+)\}/g)].map((m) => m[1]))

let bad = 0
for (const file of files) {
  const text = readFileSync(file, 'utf8')
  const links = [
    ...[...text.matchAll(/\]\((\/[a-z0-9/-]*)(#[a-z0-9-]+)?\)/g)].map((m) => [m[1], m[2]]),
    ...[...text.matchAll(/\$withBase\('(\/[a-z0-9/-]*)(#[a-z0-9-]+)?'\)/g)].map((m) => [m[1], m[2]]),
  ]
  for (const [path, hash] of links) {
    const target = path === '/' ? join(docs, 'index.md') : path.endsWith('/') ? join(docs, path, 'index.md') : join(docs, `${path}.md`)
    if (!existsSync(target)) {
      console.log(`${file}: không có trang ${path}`)
      bad++
      continue
    }
    if (hash && !anchorsOf(target).has(hash.slice(1))) {
      // Anchor có thể do component sinh ra (vd #step-5 trong api-security), nên chỉ cảnh báo.
      console.log(`${file}: có thể thiếu anchor ${path}${hash}`)
      bad++
    }
  }
}
console.log(bad ? `${bad} link cần xem lại` : 'Mọi link nội bộ đều ổn')
