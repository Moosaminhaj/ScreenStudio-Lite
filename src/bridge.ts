import { dimensions, type Clip, type Settings } from './model'
import { paint } from './paint'

type Reply = { id: number; result: unknown; error?: string }
const host = (
  window as Window & {
    chrome?: {
      webview?: {
        addEventListener(type: 'message', listener: (event: MessageEvent<Reply>) => void): void
        postMessage(message: unknown): void
      }
    }
  }
).chrome?.webview
export const desktop = !!host
export const smoke = desktop && location.search === '?smoke'
const pending = new Map<number, (r: Reply) => void>()
let seq = 0
host?.addEventListener('message', ({ data }) => {
  pending.get(data.id)?.(data)
  pending.delete(data.id)
})
export function call<T>(op: string, arg = ''): Promise<T> {
  return new Promise((resolve, reject) => {
    if (!host) return reject(Error('Open ScreenStudioLite.exe to record and export.'))
    const id = ++seq
    pending.set(id, (r) => (r.error ? reject(Error(r.error)) : resolve(r.result as T)))
    host.postMessage({ op, arg, id })
  })
}

export async function loadVideo(clip: Clip) {
  const video = document.createElement('video')
  video.crossOrigin = 'anonymous'
  video.muted = true
  video.preload = 'auto'
  video.src = clip.src!
  await new Promise<void>((resolve, reject) => {
    const timeout = setTimeout(() => reject(Error('Timed out opening the video.')), 20000)
    video.onloadeddata = () => {
      clearTimeout(timeout)
      resolve()
    }
    video.onerror = () => {
      clearTimeout(timeout)
      reject(
        Error('Unable to read this recording. Check that the original MP4 is still in your library.'),
      )
    }
  })
  clip.duration = video.duration
  clip.width = video.videoWidth
  clip.height = video.videoHeight
  return video
}

export async function seek(video: HTMLVideoElement, t: number) {
  if (Math.abs(video.currentTime - t) < 0.0001 && !video.seeking) return
  await new Promise<void>((resolve, reject) => {
    const timeout = setTimeout(() => reject(Error('Could not seek to the next frame.')), 10000)
    video.onseeked = () => {
      clearTimeout(timeout)
      video.onseeked = null
      resolve()
    }
    video.currentTime = t
  })
}

export async function render(
  clip: Clip,
  s: Settings,
  format: string,
  edge: number,
  video: HTMLVideoElement | undefined,
  report: (v: number) => void,
  signal: AbortSignal,
) {
  if (!(await call<boolean>('begin', format))) return
  try {
    const canvas = document.createElement('canvas')
    ;[canvas.width, canvas.height] = dimensions(s.ratio, clip, edge)
    const c = canvas.getContext('2d', { alpha: false })!
    const fps = format === 'gif' ? 15 : 30
    const frames = Math.max(1, Math.ceil(((s.end - s.start) * fps) / s.speed - 1e-6))
    for (let i = 0; i < frames; i++) {
      if (signal.aborted) {
        await call('cancel')
        return
      }
      const t = s.start + (i * s.speed) / fps
      if (video) await seek(video, t)
      paint(c, clip, s, t, video)
      await call('frame', canvas.toDataURL('image/jpeg', 0.96).split(',')[1])
      report((i + 1) / frames)
    }
    return await call<string>('finish')
  } catch (err) {
    await call('cancel')
    throw err
  }
}
