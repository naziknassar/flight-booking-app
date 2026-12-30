'use client'

import { parseDate, type DateValue } from '@internationalized/date'
import {
  Button, Calendar, CalendarCell, CalendarGrid, DateInput, DatePicker, DateSegment, Dialog, Group, Heading,
  I18nProvider, Label, ListBox, ListBoxItem, Popover, Select, SelectValue,
} from 'react-aria-components'
import { fill, LOCALE, messages as m } from '@/lib/i18n'
import { CalendarIcon, ChevronIcon } from './Icons'

export function SelectField<T extends string>({ label, value, options, onChange }: {
  label: string; value: T; options: readonly { value: T; label: string }[]; onChange: (value: T) => void
}) {
  return (
    <Select className="field" value={value} onChange={(key) => onChange(key as T)}>
      <Label>{label}</Label>
      <Button className="control flex cursor-pointer items-center justify-between gap-2 text-left"><SelectValue /><ChevronIcon className="size-4 text-muted" /></Button>
      <Popover className="max-h-72 w-(--trigger-width) overflow-auto rounded-xl border border-line bg-surface shadow-card">
        <ListBox>
          {options.map((option) => (
            <ListBoxItem key={option.value} id={option.value} textValue={option.label}
              className="cursor-pointer px-3 py-2 data-focused:bg-soft data-selected:font-bold">{option.label}</ListBoxItem>
          ))}
        </ListBox>
      </Popover>
    </Select>
  )
}

export function DateField({ label, value, min, max, onChange }: {
  label: string; value: string; min: DateValue; max: DateValue; onChange: (value: string) => void
}) {
  return (
    <I18nProvider locale={LOCALE}>
      <DatePicker className="field" value={value ? parseDate(value) : null} minValue={min} maxValue={max} onChange={(date) => onChange(date?.toString() ?? '')}>
        <Label>{label}</Label>
        <Group className="control flex items-center justify-between">
          <DateInput className="flex">{(segment) => <DateSegment segment={segment} className="rounded px-0.5 data-focused:bg-brand data-focused:text-on-brand" />}</DateInput>
          <Button aria-label={m.search.openCalendar} className="cursor-pointer rounded px-2"><CalendarIcon /></Button>
        </Group>
        <Popover className="rounded-2xl border border-line bg-surface p-3 shadow-card">
          <Dialog>
            <Calendar>
              <div className="mb-2 flex items-center justify-between">
                <Button slot="previous" aria-label={m.search.previousMonth} className="btn-quiet">‹</Button>
                <Heading className="font-semibold" />
                <Button slot="next" aria-label={m.search.nextMonth} className="btn-quiet">›</Button>
              </div>
              <CalendarGrid>
                {(date) => <CalendarCell date={date} className="flex size-9 cursor-pointer items-center justify-center rounded-full data-disabled:opacity-30 data-outside-month:hidden data-selected:bg-brand data-selected:text-on-brand" />}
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
