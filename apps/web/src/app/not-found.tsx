import Link from 'next/link';
import { buttonVariants } from '@/components/ui/button';
import { OutsideAppLayout } from '@/features/shell/outside-app-layout';

export default function NotFound() {
  return (
    <OutsideAppLayout>
      <div className="flex flex-col items-center text-center">
        <h1 className="text-2xl font-semibold">Página não encontrada</h1>
        <p className="mt-3 text-muted-foreground">O endereço não existe.</p>
        <Link href="/" className={`mt-6 ${buttonVariants()}`}>
          Voltar ao início
        </Link>
      </div>
    </OutsideAppLayout>
  );
}
