// A host in JavaScript, with leech as WebAssembly: node cabi/host.mjs leech.wasm PAGE.html WIDTH HEIGHT OUT.ppm FONT...
import { readFileSync, writeFileSync } from 'node:fs'

const [wasm, page, w, h, out, ...fonts] = process.argv.slice(2)
const { instance } = await WebAssembly.instantiate(readFileSync(wasm), {})
const l = instance.exports
l.__wasm_call_ctors?.()
const must = (ok, what) => { if (!ok) { console.error(`leech: ${what}`); process.exit(1) } }

// Copies bytes into leech's memory for the length of a call. The memory can move, so views are made anew.
const lend = (bytes, call) => {
  const at = l.blood_alloc(bytes.length || 1, 16) >>> 0
  must(at, 'out of memory')
  new Uint8Array(l.memory.buffer).set(bytes, at)
  try { return call(at, bytes.length) } finally { l.blood_free(at, bytes.length || 1) }
}
const room = (n, call) => {
  const at = l.blood_alloc(n, 16) >>> 0
  must(at, 'out of memory')
  try { must(call(at, n), 'no answer'); return new Uint8Array(l.memory.buffer).slice(at, at + n) } finally { l.blood_free(at, n) }
}

const it = l.leech_open()
for (const f of fonts) must(lend(readFileSync(f), (p, n) => l.leech_add_font(it, p, n)), `${f} is not a font`)
must(lend(readFileSync(page), (p, n) => l.leech_load(it, p, n, +w, +h)), 'the page was refused')
const pixels = room(w * h * 4, (p, n) => l.leech_draw(it, 0, +h, p, n))
const report = room(Number(l.leech_ask(it, 2, 0, 0)), (p, n) => l.leech_ask(it, 2, p, n))
must(l.leech_close(it) && !l.leech_close(it), 'closing')
const rgb = Buffer.alloc(w * h * 3)
for (let i = 0; i < w * h; i++) for (let k = 0; k < 3; k++) rgb[i * 3 + k] = pixels[i * 4 + k]
writeFileSync(out, Buffer.concat([Buffer.from(`P6\n${w} ${h}\n255\n`), rgb]))
process.stdout.write(report)
