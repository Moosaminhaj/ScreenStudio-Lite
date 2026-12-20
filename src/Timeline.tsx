import { useEffect, useRef, type PointerEvent } from 'react'
import { Film, ZoomIn } from 'lucide-react'
import { clamp, stamp, type Settings, type Clip } from './model'
import { paint } from './paint'
import { loadVideo, seek } from './bridge'

export function Timeline({
  clip,
  s,
  time,
  update,
  jump,
  video,
}: {
  clip: Clip
  s: Settings
  time: number
  update: (x: Partial<Settings>) => void
  jump: (v: number) => void
  video?: HTMLVideoElement
}) {
  const track = useRef<HTMLDivElement>(null)
  const drag = useRef('')
  const thumb = useRef<HTMLCanvasElement>(null)
  const percent = (t: number) => (t / clip.duration) * 100 + '%'
  useEffect(() => {
    const c = thumb.current!.getContext('2d')!
    const cell = document.createElement('canvas')
    cell.width = 160
    cell.height = 90
    const ctx = cell.getContext('2d')!
    let disposed = false
    const draw = (i: number, t: number, source?: HTMLVideoElement) => {
      paint(ctx, clip, s, t, source)
      c.drawImage(cell, i * 160, 0)
    }
    for (let i = 0; i < 12; i++) draw(i, (clip.duration * i) / 12, video)
    // Seeking a separate decoder keeps scrubbing independent of thumbnail generation.
    const timer = setTimeout(async () => {
      if (!clip.src) return
      let source: HTMLVideoElement | undefined
      try {
        source = await loadVideo({ ...clip })
        for (let i = 0; i < 12 && !disposed; i++) {
          const t = (clip.duration * i) / 12
          await seek(source, t)
          if (!disposed) draw(i, t, source)
        }
      } catch {
        /* Keep the first-frame fallback if the second decoder is unavailable. */
      } finally {
        source?.removeAttribute('src')
        source?.load()
      }
    }, 250)
    return () => {
      disposed = true
      clearTimeout(timer)
    }
  }, [
    clip,
    s.background,
    s.color,
    s.padding,
    s.radius,
    s.windowBar,
    s.zoom,
    s.strength,
    s.markers,
    video,
  ])
  function move(e: PointerEvent) {
    if (!drag.current) return
    const box = track.current!.getBoundingClientRect()
    let t = clamp((e.clientX - box.left) / box.width) * clip.duration
    if (drag.current === 'start') {
      t = Math.min(t, Math.max(0, s.end - 0.1))
      update({ start: t })
    }
    if (drag.current === 'end') {
      t = Math.max(t, Math.min(clip.duration, s.start + 0.1))
      update({ end: t })
    }
    jump(t)
  }
  const ticks = Array.from({ length: 9 }, (_, i) => (i * clip.duration) / 8)
  return (
    <footer>
      <div className="tracknames">
        <span>
          <Film />
          Video
        </span>
        <span>
          <ZoomIn />
          Zoom
        </span>
      </div>
      <div
        className="tracks"
        ref={track}
        onPointerDown={(e) => {
          drag.current = (e.target as HTMLElement).dataset.trim || 'seek'
          e.currentTarget.setPointerCapture(e.pointerId)
          move(e)
        }}
        onPointerMove={move}
        onLostPointerCapture={() => (drag.current = '')}
      >
        <div className="ticks">
          {ticks.map((t) => (
            <span key={t}>
              {stamp(t).slice(0, 5)}
              {clip.duration < 8 ? '.' + stamp(t)[6] : ''}
            </span>
          ))}
        </div>
        <canvas className="film" ref={thumb} width="1920" height="90" />
        <div className="zooms">
          {s.zoom &&
            s.markers.map((m, i) => {
              const a = Math.max(0, m.t - 0.55),
                b = Math.min(clip.duration, m.t + 1.75)
              return (
                <span key={i} style={{ left: percent(a), width: percent(b - a) }}>
                  <ZoomIn />
                  {s.strength}×
                </span>
              )
            })}
        </div>
        <div className="trim" style={{ left: percent(s.start), right: percent(clip.duration - s.end) }}>
          <i data-trim="start" />
          <i data-trim="end" />
        </div>
        <div className="playhead" style={{ left: percent(time) }} />
      </div>
    </footer>
  )
}
