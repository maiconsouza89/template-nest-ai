'use client'; // Error boundaries must be Client Components.

import { Button } from '@/components/ui/button';
import { OutsideAppLayout } from '@/features/shell/outside-app-layout';

export default function Error({ retry }: { retry: () => void }) {
  return (
    <OutsideAppLayout>
      <div className="flex flex-col items-center text-center">
        <h1 className="text-2xl font-semibold">Algo deu errado</h1>
        <p className="mt-3 text-muted-foreground">
          Não foi possível mostrar esta página.
        </p>
        <Button
          type="button"
          // 44px tall on the phone, to tap.
          className="mt-6 max-md:h-11"
          // Fetches and renders the segment again.
          onClick={() => retry()}
        >
          Tentar de novo
        </Button>
      </div>
    </OutsideAppLayout>
  );
}
