import { messages as m } from '@/lib/i18n'
import { CheckIcon } from './Icons'

export function Steps({ current }: { current: number }) {
  return (
    <ol aria-label={m.steps.label} className="no-print flex gap-2 text-xs font-semibold sm:text-sm">
      {m.steps.items.map((label, index) => (
        <li key={label} aria-current={index === current ? 'step' : undefined} className="flex flex-1 flex-col gap-2 text-muted aria-[current=step]:text-ink">
          <span className={`h-1 rounded-full ${index <= current ? 'bg-accent' : 'bg-line'}`} />
          <span className="flex items-center gap-1">{index < current && <CheckIcon className="size-3.5" />}{label}</span>
        </li>
      ))}
    </ol>
  )
}
