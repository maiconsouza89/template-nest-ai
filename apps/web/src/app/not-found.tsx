import Link from 'next/link';

export default function NotFound() {
  return (
    <>
      <h1 className="text-3xl font-semibold">Página não encontrada</h1>
      <p className="mt-4 text-neutral-600">O endereço não existe.</p>
      <Link href="/" className="mt-8 inline-block underline">
        Voltar ao início
      </Link>
    </>
  );
}
