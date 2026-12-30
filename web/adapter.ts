import {
  mount,
  language,
  portProfile,
  instantiate,
  mountPersistent,
  type Session,
  type Entries,
} from '@portarium/web-launcher'
import metadata from './portarium.json'
import cover from './1oom.png'

declare const PORT_BUILD: { source: string; version: string; engine: string }
type Engine = {
  IDBFS: unknown
  FS: Parameters<typeof mountPersistent>[0] & {
    readdir(path: string): string[]
    readFile(path: string): Uint8Array
    stat(path: string): { mtime: Date }
    unlink(path: string): void
  }
  callMain(args: string[]): void
}

const data = '/moo/data',
  user = '/moo/user'
const saveFile = /^1oom_save_?\d+\.bin$/i
const canvas = document.createElement('canvas')
const url = new URL(PORT_BUILD.engine, document.baseURI)
const profile = portProfile('1oom-web', language)
const key = 'portarium:options:' + profile.id
if (!localStorage.getItem(key)) {
  const mode = localStorage.getItem('1oom-web.display') || 'fit'
  localStorage.setItem(
    key,
    JSON.stringify({
      smzoom: localStorage.getItem('1oom-web.smzoom') || '3',
      skipintro: localStorage.getItem('1oom-web.skipintro') === '1',
      resolution: /^\d+x\d+$/.test(mode) ? mode : 'fit',
      display: mode === 'stretch' ? 'stretch' : 'fit',
    }),
  )
}
// SDL creates its own AudioContext. Resume only contexts paused by this page.
const audio = new Set<AudioContext>()
const paused = new Set<AudioContext>()
if (window.AudioContext) {
  window.AudioContext = class extends AudioContext {
    constructor(options?: AudioContextOptions) {
      super(options)
      audio.add(this)
    }
  }
}
function suspend(hidden: boolean) {
  if (hidden) {
    for (const ctx of audio) {
      if (ctx.state === 'running') {
        paused.add(ctx)
        void ctx.suspend()
      }
    }
  } else {
    for (const ctx of paused) if (ctx.state !== 'closed') void ctx.resume()
    paused.clear()
  }
}
let session: Session | undefined
async function open() {
  const engine = await instantiate<Engine>(url, canvas, {
    print: (text: string) => session?.log(text),
    printErr: (text: string) => session?.log(text),
    onExit: () => setTimeout(() => session?.exit(), 0),
  })
  const fs = engine.FS
  const flush = await mountPersistent(fs, engine.IDBFS, ['/moo'])
  fs.mkdirTree(data)
  fs.mkdirTree(user)
  const games = () => fs.readdir(data).filter((name) => /\.lbx$/i.test(name))
  const saves = () => fs.readdir(user).filter((name) => saveFile.test(name))
  return { engine, fs, flush, games, saves }
}
let runtime: ReturnType<typeof open> | undefined
const ready = () =>
  (runtime ??= open().catch((error) => {
    runtime = undefined
    throw error
  }))

// Keep both the original LBX installation and native saves in the /moo mount.
function storage(fallback: Session['storage']): Session['storage'] {
  return {
    ...fallback,
    async restore() {
      const { fs, games } = await ready()
      return games().map((path) => ({
        path,
        file: new File([new Uint8Array(fs.readFile(data + '/' + path))], path),
      }))
    },
    async remember(files, progress) {
      const { fs, flush } = await ready()
      await navigator.storage.persist?.().catch(() => false)
      for (const [i, { file, path }] of files.entries()) {
        fs.writeFile(
          data + '/' + path,
          new Uint8Array(await file.arrayBuffer()),
        )
        progress((i + 1) / files.length)
      }
      await flush()
    },
    async forget() {
      const { fs, games, flush } = await ready()
      for (const path of games()) fs.unlink(data + '/' + path)
      await flush()
    },
    async load() {
      const { fs, saves } = await ready()
      const names = saves()
      return names.length
        ? Object.fromEntries(names.map((n) => [n, fs.readFile(user + '/' + n)]))
        : undefined
    },
    async date() {
      const { fs, saves } = await ready()
      return (
        Math.max(
          0,
          ...saves().map((n) => fs.stat(user + '/' + n).mtime.getTime()),
        ) || undefined
      )
    },
    async save(value) {
      const { fs, flush } = await ready()
      for (const [name, bytes] of Object.entries(value as Entries)) {
        if (!saveFile.test(name)) throw Error('Invalid save name')
        fs.writeFile(user + '/' + name, bytes)
      }
      await flush()
    },
    async clear() {
      const { fs, flush, saves } = await ready()
      for (const name of saves()) fs.unlink(user + '/' + name)
      await flush()
    },
  }
}

mount(document.querySelector('#app')!, {
  ...profile,
  canvas,
  storage,
  rememberOnImport: true,
  worker: './sw.js',
  metadata: {
    ...metadata,
    version: PORT_BUILD.version,
    source: PORT_BUILD.source,
  },
  artwork(art) {
    const image = new Image()
    image.onload = () => {
      art.width = 960
      art.height = 328
      const ctx = art.getContext('2d')!
      ctx.drawImage(image, 320, 0, 640, 480)
      const shade = ctx.createLinearGradient(320, 0, 640, 0)
      shade.addColorStop(0, '#19182b')
      shade.addColorStop(1, 'transparent')
      ctx.fillStyle = shade
      ctx.fillRect(0, 0, 640, 328)
    }
    image.src = cover
  },
  async start(current) {
    session = current
    const { engine, fs, flush } = await ready()
    const response = await fetch(new URL('TimGM6mb.sf2', url))
    if (!response.ok) throw Error('SoundFont unavailable')
    fs.mkdirTree('/sf')
    fs.writeFile(
      '/sf/default.sf2',
      new Uint8Array(await response.arrayBuffer()),
    )
    let [w, h] = current.resolution
    if (current.settings.display !== 'stretch') {
      const unit = Math.max(1, Math.floor(Math.min(w / 4, h / 3)))
      w = unit * 4
      h = unit * 3
    }
    const scale = Math.max(
      1,
      Math.min(Number(current.settings.smzoom), Math.floor(w / 320)),
    )
    const timer = setInterval(
      () => void flush().catch((e) => current.log(String(e))),
      5000,
    )
    current.signal.addEventListener('abort', () => clearInterval(timer), {
      once: true,
    })
    const args = [
      '-data',
      data,
      '-user',
      user,
      '-nosfxinitpar',
      '-nograbmouse',
      '-winw',
      String(w),
      '-winh',
      String(h),
      '-uiscale',
      String(scale),
      current.settings.skipintro ? '-skipintro' : '-noskipintro',
      ...new URLSearchParams(location.search).getAll('arg'),
    ]
    // SDL's resizable window reads the CSS box during startup. The launcher
    // keeps #game at display:none until start() returns, yielding a 0x0 box.
    const parent = canvas.parentElement!
    const next = canvas.nextSibling
    const style = canvas.style.cssText
    canvas.style.cssText = `position:fixed;visibility:hidden;width:${w}px;height:${h}px`
    document.body.append(canvas)
    try {
      engine.callMain(args)
    } finally {
      parent.insertBefore(canvas, next)
      canvas.style.cssText = style
    }
    window.addEventListener(
      'beforeunload',
      () => {
        suspend(true)
        setTimeout(() => suspend(document.hidden), 0)
      },
      { signal: current.signal },
    )
    return { flush, suspend, stop: () => location.reload() }
  },
})
