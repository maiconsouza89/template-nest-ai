'use client';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import type { ActiveOrganization } from '@/lib/session/active-organization-choice';
import { chooseOrganizationAction } from './actions';

/**
 * The dialog that asks for the active organization. It only closes with a
 * choice: always open, with no button to close it, and neither Esc nor a
 * click outside changes that.
 */
export function ChooseOrganizationDialog({
  organizations,
}: {
  organizations: ActiveOrganization[];
}) {
  return (
    <Dialog open disablePointerDismissal>
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>Escolha a organização</DialogTitle>
          <DialogDescription>
            Você é membro de mais de uma organização. Escolha com qual quer
            trabalhar agora.
          </DialogDescription>
        </DialogHeader>
        <form action={chooseOrganizationAction} className="grid gap-2">
          {organizations.map(({ id, name }) => (
            <Button
              key={id}
              type="submit"
              variant="outline"
              name="organizationId"
              value={id}
              className="justify-start"
            >
              <span className="truncate">{name}</span>
            </Button>
          ))}
        </form>
      </DialogContent>
    </Dialog>
  );
}
