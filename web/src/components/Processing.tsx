import { messages as m } from '@/lib/i18n'
import { PlaneIcon } from './Icons'

/** Covers the page while money and seats are being sorted out, so nobody wonders or clicks again. */
export function Processing({ title, text }: { title: string; text: string }) {
  return (
    <div role="status" className="fixed inset-0 z-30 flex items-center justify-center bg-canvas/90 p-4 backdrop-blur-sm">
      <div className="card appear grid w-full max-w-sm justify-items-center gap-4 text-center">
        <div aria-hidden="true" className="relative mt-4 h-8 w-full overflow-hidden text-brand">
          <span className="absolute inset-x-0 top-1/2 border-t-2 border-dashed border-line" />
          <span className="fly absolute inset-y-0 flex w-full items-center"><PlaneIcon className="size-8 rotate-45 bg-surface" /></span>
        </div>
        <p className="font-display text-xl font-bold">{title}</p>
        <p className="text-sm">{text}</p>
        <p className="text-xs text-muted">{m.processing.wait}</p>
      </div>
    </div>
  )
}
