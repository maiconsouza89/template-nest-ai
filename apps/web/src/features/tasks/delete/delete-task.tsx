'use client';

import { Trash2Icon } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useFormStatus } from 'react-dom';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import type { Task } from '../task';
import { deleteTaskAction } from './actions';

/**
 * The button that confirms, held while the deletion is sent; `onSettled`
 * when the sending ends.
 */
function ConfirmButton({ onSettled }: { onSettled: () => void }) {
  const { pending } = useFormStatus();
  const sent = useRef(false);
  useEffect(() => {
    if (pending) sent.current = true;
    else if (sent.current) {
      sent.current = false;
      onSettled();
    }
  }, [pending, onSettled]);
  return (
    <AlertDialogAction
      type="submit"
      variant="destructive"
      size="lg"
      disabled={pending}
    >
      {pending && <Spinner />}
      Excluir
    </AlertDialogAction>
  );
}

/**
 * The button "Excluir" of the task, which asks in an alert dialog before
 * deleting it. The action goes to the list, with the notice, or back to
 * the page with why the API refused it.
 */
export function DeleteTask({ task }: { task: Pick<Task, 'id' | 'title'> }) {
  // Closed when the action ends: a refusal comes back to this same page,
  // which keeps the dialog, and it would hide the alert of why.
  const [open, setOpen] = useState(false);
  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger render={<Button variant="destructive" size="lg" />}>
        <Trash2Icon data-icon="inline-start" />
        Excluir
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          {/* The title of the API: what it deletes. */}
          <AlertDialogTitle>{`Excluir a tarefa ${task.title}?`}</AlertDialogTitle>
          <AlertDialogDescription>Não dá para desfazer.</AlertDialogDescription>
        </AlertDialogHeader>
        <form action={deleteTaskAction} className="contents">
          <input type="hidden" name="taskId" value={task.id} />
          <input type="hidden" name="title" value={task.title} />
          <AlertDialogFooter>
            <AlertDialogCancel size="lg">Cancelar</AlertDialogCancel>
            <ConfirmButton onSettled={() => setOpen(false)} />
          </AlertDialogFooter>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  );
}
