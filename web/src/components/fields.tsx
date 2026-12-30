'use client'

import { parseDate, type DateValue } from '@internationalized/date'
import {
  Button, Calendar, CalendarCell, CalendarGrid, ComboBox, DatePicker, Dialog, Group, Heading,
  I18nProvider, Input, Label, ListBox, ListBoxItem, Popover, Select, SelectValue, useFilter,
} from 'react-aria-components'
import { formatDay } from '@/lib/format'
import { fill, LOCALE, messages as m } from '@/lib/i18n'
import { CalendarIcon, CheckIcon, ChevronIcon } from './Icons'

// Lists open under their field, short enough not to flip up over the header.
const LIST = { placement: 'bottom start', offset: 8, maxHeight: 320, className: 'popover w-(--trigger-width) overflow-auto rounded-2xl p-1.5' } as const
const OPTION = 'flex cursor-pointer items-center justify-between gap-3 rounded-xl px-3 py-2 data-focused:bg-soft data-focus-visible:ring-2 data-focus-visible:ring-brand data-focus-visible:ring-inset data-selected:font-semibold'

export function SelectField<T extends string>({ label, value, options, onChange }: {
  label: string; value: T; options: readonly { value: T; label: string }[]; onChange: (value: T) => void
}) {
  return (
    <Select className="field" value={value} onChange={(key) => onChange(key as T)}>
      <Label>{label}</Label>
      <Button className="control flex cursor-pointer items-center justify-between gap-2 text-left"><SelectValue /><ChevronIcon className="size-4 text-muted" /></Button>
      <Popover {...LIST}>
        <ListBox>
          {options.map((option) => (
            <ListBoxItem key={option.value} id={option.value} textValue={option.label}
              className={OPTION}>{option.label}</ListBoxItem>
          ))}
        </ListBox>
      </Popover>
    </Select>
  )
}

export type SearchOption<T extends string> = { value: T; label: string; hint: string }

/** A list you can type into: opens on focus and matches the label or the hint. */
export function SearchField<T extends string>({ label, value, options, onChange }: {
  label: string; value: T; options: readonly SearchOption<T>[]; onChange: (value: T) => void
}) {
  const { contains } = useFilter({ sensitivity: 'base' })
  const matches = (text: string, typed: string) => contains(`${text} ${options.find((o) => o.label === text)?.hint}`, typed)
  return (
    <ComboBox className="field" menuTrigger="focus" allowsEmptyCollection defaultItems={options} defaultFilter={matches}
      value={value} onChange={(key) => { if (key) onChange(key as T) }}>
      <Label>{label}</Label>
      <Group className="control flex items-center gap-2 focus-within:border-brand">
        {/* Select a chosen airport so typing replaces it. Focus fires again while typing, so leave typed text alone. */}
        <Input className="min-w-0 flex-1 bg-transparent" onFocus={({ target }) => { if (options.some((o) => o.label === target.value)) target.select() }} />
        <Button aria-label={m.search.showList} className="cursor-pointer rounded p-1"><ChevronIcon className="size-4 text-muted" /></Button>
      </Group>
      <Popover {...LIST}>
        <ListBox<SearchOption<T>> renderEmptyState={() => <p className="px-3 py-2 text-muted">{m.search.noMatch}</p>}>
          {(option) => (
            <ListBoxItem id={option.value} textValue={option.label} className={OPTION}>
              {({ isSelected }) => (
                <>
                  <span><span className="block">{option.label}</span><span className="block text-xs font-normal text-muted">{option.hint}</span></span>
                  {isSelected && <CheckIcon className="size-4 text-brand" />}
                </>
              )}
            </ListBoxItem>
          )}
        </ListBox>
      </Popover>
    </ComboBox>
  )
}

export function DateField({ label, value, min, max, onChange }: {
  label: string; value: string; min: DateValue; max: DateValue; onChange: (value: string) => void
}) {
  const shown = value ? formatDay(value) : m.search.chooseDate
  return (
    <I18nProvider locale={LOCALE}>
      <DatePicker className="field" value={value ? parseDate(value) : null} minValue={min} maxValue={max} onChange={(date) => onChange(date?.toString() ?? '')}>
        <Label>{label}</Label>
        {/* Picked, never typed: the whole field opens the calendar. */}
        <Group>
          <Button aria-label={`${shown}. ${m.search.openCalendar}`} className="control flex cursor-pointer items-center justify-between gap-2 text-left">
            <span className={value ? undefined : 'text-muted'}>{shown}</span><CalendarIcon />
          </Button>
        </Group>
        {/* Non-modal: one click on another field closes this calendar and opens that one. */}
        <Popover isNonModal placement="bottom start" offset={8} className="popover w-88 max-w-[calc(100vw-2rem)] rounded-2xl p-3 sm:p-4">
          <Dialog>
            <Calendar>
              <div className="mb-2 flex items-center justify-between">
                <Button slot="previous" aria-label={m.search.previousMonth} className="btn-quiet">‹</Button>
                <Heading className="font-semibold" />
                <Button slot="next" aria-label={m.search.nextMonth} className="btn-quiet">›</Button>
              </div>
              <CalendarGrid className="w-full">
                {(date) => <CalendarCell date={date} className="mx-auto flex size-9 min-[360px]:size-11 cursor-pointer items-center justify-center rounded-full data-hovered:ring-1 data-hovered:ring-brand data-pressed:scale-90 starting:opacity-0 data-disabled:opacity-30 data-outside-month:hidden data-selected:bg-brand data-selected:text-on-brand" />}
              </CalendarGrid>
            </Calendar>
          </Dialog>
        </Popover>
      </DatePicker>
    </I18nProvider>
  )
}

export function Counter({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (value: number) => void }) {
  return (
    <div role="group" aria-label={label} className="field">
      <span>{label}</span>
      <div className="flex items-center gap-3">
        <button type="button" className="btn-quiet" aria-label={fill(m.search.fewer, { label })} disabled={value <= min} onClick={() => onChange(value - 1)}>−</button>
        <output className="w-6 text-center text-base">{value}</output>
        <button type="button" className="btn-quiet" aria-label={fill(m.search.more, { label })} disabled={value >= max} onClick={() => onChange(value + 1)}>+</button>
      </div>
    </div>
  )
}

export function TextField({ label, value, error, hint, onChange, ...input }: {
  label: string; value: string; error?: string; hint?: string; onChange: (value: string) => void
} & Omit<React.InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'>) {
  return (
    <label className="field">
      {label}
      <input {...input} className="control" value={value} onChange={(e) => onChange(e.target.value)} aria-invalid={!!error} />
      {error ? <span className="text-danger">{error}</span> : hint && <span className="font-normal text-muted">{hint}</span>}
    </label>
  )
}
