'use client';

import { format, parse } from 'date-fns';
import { ptBR } from 'react-day-picker/locale';
import { CalendarIcon } from 'lucide-react';
import { cn } from 'cn';
import { useId, useRef, useState } from 'react';
import { FieldFrame } from '@/components/form/field-frame';
import { buttonVariants } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Input } from '@/components/ui/input';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { TASK_LABELS, toDueInputs } from '../task-fields';

const CHOOSE_DATE = 'Escolha uma data';
const TIME_LABEL = 'Hora';
const TIME_DESCRIPTION = 'Opcional. Sem hora, o prazo vence às 23:59.';

// What the form sends of the day: `aaaa-mm-dd`.
const SENT_DAY = 'yyyy-MM-dd';

/**
 * The field of the due date of a task: the day in a Calendar, in a
 * popover, and the time next to it, optional. The form sends the day as
 * `dateName` (`aaaa-mm-dd`) and the time as `timeName` (`hh:mm`), both
 * empty for no due date. `defaultValue` is the due date of the API: at
 * 23:59 of Brasília, the time starts empty.
 */
export function DueField({
  id,
  dateName,
  timeName,
  defaultValue,
  error,
}: {
  /** For the link of the alert at the top of the form: the day. */
  id?: string;
  dateName: string;
  timeName: string;
  defaultValue: string | null;
  error?: string;
}) {
  const generatedId = useId();
  const dayId = id ?? generatedId;
  // Both kept in state, not read again from `defaultValue`: after a refusal
  // of a time with no day, the server answers no due date, and the reset
  // of the form would erase the time typed.
  const [initial] = useState(() => toDueInputs(defaultValue ?? ''));
  const [date, setDate] = useState(initial.date);
  const [time, setTime] = useState(initial.time);
  const [open, setOpen] = useState(false);
  // The popover opens inside the field: in the body, it would be content
  // outside every landmark.
  const container = useRef<HTMLDivElement>(null);
  // At midnight of the browser: what the Calendar marks.
  const selected = date === '' ? undefined : parse(date, SENT_DAY, new Date());

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
      <div ref={container} className="flex-1">
        <FieldFrame id={dayId} label={TASK_LABELS.dueAt} error={error}>
          {(control) => (
            <Popover open={open} onOpenChange={setOpen}>
              <PopoverTrigger
                {...control}
                className={cn(
                  buttonVariants({ variant: 'outline' }),
                  'w-full justify-start font-normal',
                  date === '' && 'text-muted-foreground',
                )}
              >
                <CalendarIcon />
                {selected ? format(selected, 'dd/MM/yyyy') : CHOOSE_DATE}
              </PopoverTrigger>
              <PopoverContent
                container={container}
                // The dialog of the calendar, named as what it asks.
                aria-label={CHOOSE_DATE}
                align="start"
                className="w-auto p-0"
              >
                <Calendar
                  mode="single"
                  locale={ptBR}
                  selected={selected}
                  defaultMonth={selected}
                  onSelect={(day) => {
                    setDate(day ? format(day, SENT_DAY) : '');
                    setOpen(false);
                  }}
                />
              </PopoverContent>
            </Popover>
          )}
        </FieldFrame>
        <input type="hidden" name={dateName} value={date} />
      </div>
      <div className="sm:w-70">
        <FieldFrame
          id={`${dayId}-time`}
          label={TIME_LABEL}
          description={TIME_DESCRIPTION}
        >
          {(control) => (
            <Input
              {...control}
              type="time"
              name={timeName}
              value={time}
              onChange={(event) => setTime(event.target.value)}
            />
          )}
        </FieldFrame>
      </div>
    </div>
  );
}
