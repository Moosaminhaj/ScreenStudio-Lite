import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  ArrowUpFromLine,
  ChevronDown,
  ChevronsLeft,
  ChevronsRight,
  CircleCheck,
  FolderOpen,
  Monitor,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Video,
  X,
} from 'lucide-react'
import { clamp, defaults, demo, dimensions, stamp, type Settings, type Clip } from './model'
import { paint } from './paint'
import { call, desktop, loadVideo, render, smoke } from './bridge'
import { Inspector } from './Inspector'
import { Timeline } from './Timeline'
import './style.css'

const initial = (clip: Clip): Settings => ({
  ...defaults,
  end: clip.duration,
  markers: clip.points.filter((p) => p.click),
})
const saved = (clip: Clip): Settings => {
  try {
    const data = localStorage.getItem('v1:' + clip.id)
    if (data && !smoke) return { ...initial(clip), ...JSON.parse(data) }
  } catch {}
  return initial(clip)
}
type Item = Pick<Clip, 'id' | 'title'>
function App() {
  const [clip, setClip] = useState(demo)
  const [s, set] = useState(() => saved(demo))
  const [time, seek] = useState(s.start)
  const [playing, play] = useState(false)
  const [dialog, show] = useState('')
  const [message, tell] = useState('')
  const [format, choose] = useState('mp4')
  const [edge, resize] = useState(1920)
  const [progress, report] = useState(0)
  const [displays, monitors] = useState<string[]>([])
  const [display, select] = useState(0)
  const [library, list] = useState<Item[]>([])
  const [count, countdown] = useState(3)
  const [ready, loaded] = useState(false)
  const video = useRef<HTMLVideoElement | undefined>(undefined)
  const canvas = useRef<HTMLCanvasElement>(null)
  const cancel = useRef(new AbortController())
  const [width, height] = dimensions(s.ratio, clip, edge)
  const update = (change: Partial<Settings>) => set((old) => ({ ...old, ...change }))
  function fail(err: unknown) {
    show('Error')
    tell(err instanceof Error ? err.message : String(err))
  }
  function jump(t: number) {
    play(false)
    seek(clamp(t, 0, clip.duration))
  }
  function modal(name: string) {
    play(false)
    show(name)
  }
  async function open(item: Clip) {
    show('Loading')
    const v = item.src ? await loadVideo(item) : undefined
    video.current = v
    const next = saved(item)
    setClip(item)
    set(next)
    seek(next.start)
    show('')
    return v
  }
  useEffect(() => {
    document.fonts.load('500 18px Inter').then(() => loaded(true))
    if (smoke)
      void (async () => {
        await document.fonts.ready
        await new Promise((r) => setTimeout(r, 850))
        await call('snapshot')
        await render(
          demo,
          { ...initial(demo), end: 4.5 },
          'sample',
          960,
          undefined,
          report,
          cancel.current.signal,
        )
        const recorded = await call<Clip>('record', '0')
        const projects = await call<Item[]>('list')
        if (!projects.some((p) => p.id === recorded.id)) throw Error('Missing project in library')
        const item = await call<Clip>('open', recorded.id)
        const v = await open(item)
        const settings = { ...initial(item), start: 0.1, end: 1.1 }
        if (item.duration < 1.1 || !settings.markers.length)
          throw Error('Recording missing frames or click data: ' + item.duration)
        for (const fmt of ['mp4', 'gif'])
          await render(item, settings, fmt, 640, v, report, cancel.current.signal)
        await call('done', 'ok')
      })().catch((err) => call('done', String(err)))
  }, [])
  useEffect(() => {
    if (!smoke)
      try {
        localStorage.setItem('v1:' + clip.id, JSON.stringify(s))
      } catch {
        fail('Local storage is full. Your latest edits could not be saved.')
      }
  }, [clip, s])
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.key === 'Escape' && !['Countdown', 'Rendering', 'Recording', 'Loading'].includes(dialog))
        show('')
      if (dialog || /INPUT|SELECT|BUTTON/.test((e.target as HTMLElement).tagName)) return
      if (e.code === 'Space') {
        e.preventDefault()
        play((p) => !p)
      }
      if (e.code === 'ArrowRight' || e.code === 'ArrowLeft')
        jump(time + (e.code === 'ArrowRight' ? 1 : -1) / 30)
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [dialog, time])
  useEffect(() => {
    if (!playing) return
    const start = time >= s.end - 0.001 || time < s.start ? s.start : time
    const base = performance.now()
    let frame = 0
    const v = video.current
    if (v) {
      v.currentTime = start
      v.playbackRate = s.speed
      v.play().catch((e) => {
        if (e.name !== 'AbortError') {
          play(false)
          fail(e)
        }
      })
    }
    function tick() {
      const t = v ? v.currentTime : start + ((performance.now() - base) / 1000) * s.speed
      if (t >= s.end || v?.ended) {
        seek(s.end)
        play(false)
        return
      }
      seek(t)
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(frame)
      v?.pause()
    }
  }, [playing, s.speed, s.start, s.end])
  useEffect(() => {
    if (!ready || dialog === 'Rendering' || (smoke && clip.src)) return
    const c = canvas.current!,
      v = video.current
    const [w, h] = dimensions(s.ratio, clip, 1440)
    if (c.width !== w || c.height !== h) {
      c.width = w
      c.height = h
    }
    const draw = () => paint(c.getContext('2d')!, clip, s, time, v)
    if (v && !playing && Math.abs(v.currentTime - time) > 0.001) {
      v.onseeked = draw
      v.currentTime = time
    } else draw()
    return () => {
      if (v) v.onseeked = null
    }
  }, [clip, time, s, ready, dialog, playing])
  async function record() {
    try {
      cancel.current = new AbortController()
      const signal = cancel.current.signal
      for (let i = 3; i > 0; i--) {
        countdown(i)
        show('Countdown')
        await new Promise((r) => setTimeout(r, 1000))
        if (signal.aborted) return
      }
      show('Recording')
      await open(await call<Clip>('record', String(display)))
    } catch (e) {
      fail(e)
    }
  }
  async function exportFile() {
    try {
      report(0)
      show('Rendering')
      cancel.current = new AbortController()
      const path = await render(clip, s, format, edge, video.current, report, cancel.current.signal)
      if (path) {
        tell(path)
        show('Export complete')
      } else show('')
    } catch (e) {
      fail(e)
    }
  }
  return (
    <>
      <header>
        <div className="brand">
          <b>
            <Video size={19} strokeWidth={2.5} />
          </b>
          ScreenStudio <em>Lite</em>
        </div>
        <button
          className="file"
          onClick={async () => {
            try {
              modal('Projects')
              list(desktop ? await call<Item[]>('list') : [])
            } catch (e) {
              fail(e)
            }
          }}
        >
          <FolderOpen />
          {clip.title}
          <ChevronDown />
        </button>
        <div className="actions">
          <button
            className="outline"
            onClick={async () => {
              try {
                modal('Record screen')
                if (desktop) {
                  monitors(await call<string[]>('displays'))
                  select(0)
                }
              } catch (e) {
                fail(e)
              }
            }}
          >
            <i />
            Record
          </button>
          <button className="primary" onClick={() => modal('Export video')}>
            <ArrowUpFromLine />
            Export
          </button>
        </div>
      </header>
      <main>
        <article>
          <div className="viewport">
            <canvas ref={canvas} onClick={() => play(!playing)} />
          </div>
          <div className="controls">
            <div className="time">
              {stamp(time)} <span>/ &nbsp;{stamp(clip.duration)}</span>
            </div>
            <div className="transport">
              <button title="Go to start" onClick={() => jump(s.start)}>
                <SkipBack />
              </button>
              <button title="Back one second" onClick={() => jump(time - 1)}>
                <ChevronsLeft />
              </button>
              <button
                className="play"
                title={playing ? 'Pause' : 'Play'}
                onClick={(e) => {
                  e.currentTarget.blur()
                  play(!playing)
                }}
              >
                {playing ? <Pause /> : <Play />}
              </button>
              <button title="Forward one second" onClick={() => jump(time + 1)}>
                <ChevronsRight />
              </button>
              <button title="Go to end" onClick={() => jump(s.end)}>
                <SkipForward />
              </button>
            </div>
            <span className="resolution">
              {s.speed}× &nbsp; · &nbsp; {s.ratio}
            </span>
          </div>
        </article>
        <Inspector
          {...{ clip, s, update, time, jump }}
          reset={() => {
            set(initial(clip))
            jump(0)
          }}
        />
      </main>
      <Timeline {...{ clip, s, time, update, jump, video: video.current }} />
      {dialog && (
        <div className="overlay">
          <div role="dialog" aria-modal="true" className="dialog">
            <h2>
              {dialog}
              {!['Recording', 'Rendering', 'Loading', 'Countdown'].includes(dialog) && (
                <button title="Close" onClick={() => show('')}>
                  <X />
                </button>
              )}
            </h2>
            {dialog === 'Projects' && (
              <div className="list">
                {[demo, ...library].map((item) => (
                  <button
                    key={item.id}
                    onClick={async () => {
                      try {
                        await open(item.id === 'demo' ? demo : await call<Clip>('open', item.id))
                      } catch (e) {
                        fail(e)
                      }
                    }}
                  >
                    <Monitor />
                    {item.title}
                    {item.id === 'demo' ? ' · Sample' : ''}
                    {clip.id === item.id && <CircleCheck />}
                  </button>
                ))}
              </div>
            )}
            {dialog === 'Record screen' && (
              <>
                <p>
                  Record one display with cursor movement and left clicks. Video is silent and saved
                  locally.
                </p>
                <select value={display} onChange={(e) => select(+e.target.value)}>
                  {displays.map((d, i) => (
                    <option key={i} value={i}>
                      Display {i + 1} · {d}
                    </option>
                  ))}
                </select>
                <p>
                  Press <strong>Ctrl + Shift + S</strong>, click the tray icon or restore this window to
                  stop.
                </p>
                <button className="primary" onClick={record} disabled={!displays.length}>
                  Start 3-second countdown
                </button>
              </>
            )}
            {dialog === 'Countdown' && (
              <>
                <div className="count">{count}</div>
                <button
                  className="outline"
                  onClick={() => {
                    cancel.current.abort()
                    show('')
                  }}
                >
                  Cancel recording
                </button>
              </>
            )}
            {dialog === 'Recording' && <p>Press Ctrl + Shift + S to stop and save.</p>}
            {dialog === 'Export video' && (
              <>
                <label className="row">
                  Format
                  <select
                    value={format}
                    onChange={(e) => {
                      choose(e.target.value)
                      resize(e.target.value === 'gif' ? 800 : 1920)
                    }}
                  >
                    <option value="mp4">MP4 · 30 fps</option>
                    <option value="gif">GIF · 15 fps</option>
                  </select>
                </label>
                <label className="row">
                  Longest edge
                  <select value={edge} onChange={(e) => resize(+e.target.value)}>
                    {(format === 'gif' ? [480, 640, 800, 1080] : [960, 1280, 1920, 2560]).map((n) => (
                      <option key={n} value={n}>
                        {n} px
                      </option>
                    ))}
                  </select>
                </label>
                <p>
                  {width} × {height} &nbsp; · &nbsp; {stamp((s.end - s.start) / s.speed)} &nbsp; · &nbsp;
                  Silent video
                </p>
                <button className="primary" disabled={!desktop} onClick={exportFile}>
                  Save {format.toUpperCase()}…
                </button>
              </>
            )}
            {!desktop && ['Export video', 'Record screen'].includes(dialog) && (
              <p>Launch ScreenStudioLite.exe to record and export.</p>
            )}
            {dialog === 'Rendering' && (
              <>
                <progress value={progress} max="1" />
                <p>{Math.round(progress * 100)}% complete</p>
                <button className="outline" onClick={() => cancel.current.abort()}>
                  Cancel
                </button>
              </>
            )}
            {['Export complete', 'Error'].includes(dialog) && <p>{message}</p>}
          </div>
        </div>
      )}
    </>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
