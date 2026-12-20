import { useState } from 'react'
import { Blend, Clapperboard, Frame, MousePointer2, Plus, RotateCcw, ZoomIn, X } from 'lucide-react'
import { clamp, pointer, stamp, theme, type Clip, type Settings } from './model'

function Slider({
  label,
  value,
  min = 0,
  max = 100,
  step = 1,
  unit = '',
  set,
}: {
  label: string
  value: number
  min?: number
  max?: number
  step?: number
  unit?: string
  set: (n: number) => void
}) {
  return (
    <label className="slider">
      {label}
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => set(+e.target.value)}
        style={{
          background:
            'linear-gradient(to right,var(--accent) ' +
            (100 * (value - min)) / (max - min) +
            '%, #414147 0)',
        }}
      />
      <output>
        {value}
        {unit}
      </output>
    </label>
  )
}
function Toggle({ label, on, set }: { label: string; on: boolean; set: (v: boolean) => void }) {
  return (
    <button className="toggle" role="switch" aria-checked={on} onClick={() => set(!on)}>
      {label}
      <i />
    </button>
  )
}
type Props = {
  clip: Clip
  s: Settings
  update: (changes: Partial<Settings>) => void
  time: number
  jump: (v: number) => void
  reset: () => void
}
export function Inspector({ clip, s, update, time, jump, reset }: Props) {
  const [tab, select] = useState(0)
  const tabs = [Frame, MousePointer2, Clapperboard]
  const canAdd = s.markers.every((m) => Math.abs(m.t - time) > 0.15)
  return (
    <aside>
      <nav>
        {tabs.map((Icon, i) => (
          <button key={i} className={tab === i ? 'chosen' : ''} onClick={() => select(i)}>
            <Icon size={16} />
            {['Frame', 'Motion', 'Clip'][i]}
          </button>
        ))}
      </nav>
      <div className="scroll">
        {tab === 0 && (
          <>
            <section>
              <h3>
                <Blend />
                Background
              </h3>
              <div className="swatches">
                {theme.map(([name, ...stops], i) => (
                  <button
                    key={name}
                    title={name}
                    aria-label={name}
                    aria-pressed={s.background === i}
                    onClick={() => update({ background: i })}
                    style={{ background: 'linear-gradient(135deg,' + stops.join(',') + ')' }}
                  />
                ))}
                <label
                  title="Custom color"
                  aria-pressed={s.background === 9}
                  style={{ background: s.background === 9 ? s.color : '' }}
                >
                  <Plus size={18} />
                  <input
                    type="color"
                    aria-label="Custom background"
                    value={s.color}
                    onChange={(e) => update({ color: e.target.value, background: 9 })}
                  />
                </label>
              </div>
            </section>
            <section>
              <h3>
                <Frame />
                Layout
              </h3>
              <label className="row">
                Aspect ratio
                <select value={s.ratio} onChange={(e) => update({ ratio: e.target.value })}>
                  {['16:9', '4:3', '1:1', '9:16', 'Source'].map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </label>
              <Slider
                label="Padding"
                value={s.padding}
                max={28}
                unit="%"
                set={(padding) => update({ padding })}
              />
              <Slider
                label="Corners"
                value={s.radius}
                max={48}
                unit="px"
                set={(radius) => update({ radius })}
              />
              <Slider label="Shadow" value={s.shadow} unit="%" set={(shadow) => update({ shadow })} />
              <Toggle label="Window bar" on={s.windowBar} set={(windowBar) => update({ windowBar })} />
            </section>
          </>
        )}
        {tab === 1 && (
          <>
            <section>
              <h3>
                <MousePointer2 />
                Cursor
              </h3>
              <Toggle label="Show cursor" on={s.cursor} set={(cursor) => update({ cursor })} />
              <Slider
                label="Size"
                min={0.6}
                max={2.5}
                step={0.1}
                unit="×"
                value={s.size}
                set={(size) => update({ size })}
              />
              <Slider label="Smoothing" value={s.smooth} unit="%" set={(smooth) => update({ smooth })} />
              <Toggle label="Click ripple" on={s.ripple} set={(ripple) => update({ ripple })} />
            </section>
            <section>
              <h3>
                <ZoomIn />
                Click effects
              </h3>
              <Toggle label="Auto zoom" on={s.zoom} set={(zoom) => update({ zoom })} />
              <Slider
                label="Zoom"
                min={1.1}
                max={2.5}
                step={0.05}
                unit="×"
                value={s.strength}
                set={(strength) => update({ strength })}
              />
              <button
                className="outline"
                disabled={!canAdd}
                onClick={() => {
                  const { x, y } = pointer(clip.points, time, s.smooth)
                  update({
                    markers: [...s.markers, { t: time, x: clamp(x), y: clamp(y) }].sort(
                      (a, b) => a.t - b.t,
                    ),
                  })
                }}
              >
                <Plus />
                Add effect at cursor
              </button>
              {s.markers.map((m, i) => (
                <div key={i} className="marker">
                  <button onClick={() => jump(m.t)}>{stamp(m.t)}</button>
                  <button
                    title="Remove effect"
                    onClick={() => update({ markers: s.markers.filter((item) => item !== m) })}
                  >
                    <X />
                  </button>
                </div>
              ))}
            </section>
          </>
        )}
        {tab === 2 && (
          <section>
            <h3>
              <Clapperboard />
              Playback
            </h3>
            <label className="row">
              Speed
              <select value={s.speed} onChange={(e) => update({ speed: +e.target.value })}>
                {[0.5, 0.75, 1, 1.25, 1.5, 2, 3].map((x) => (
                  <option value={x} key={x}>
                    {x}×
                  </option>
                ))}
              </select>
            </label>
            <div className="row">
              Source
              <span>
                {clip.width} × {clip.height}
              </span>
            </div>
            <div className="row">
              Start<span>{stamp(s.start)}</span>
            </div>
            <div className="row">
              End<span>{stamp(s.end)}</span>
            </div>
            <div className="row">
              Output duration<span>{stamp((s.end - s.start) / s.speed)}</span>
            </div>
            <button
              className="outline"
              disabled={time >= s.end - 0.1}
              onClick={() => update({ start: time })}
            >
              Set start at playhead
            </button>
            <button
              className="outline"
              disabled={time <= s.start + 0.1}
              onClick={() => update({ end: time })}
            >
              Set end at playhead
            </button>
            <button className="outline" onClick={() => update({ start: 0, end: clip.duration })}>
              Clear trim
            </button>
          </section>
        )}
        <button className="reset" onClick={reset}>
          <RotateCcw />
          Reset edits
        </button>
      </div>
    </aside>
  )
}
