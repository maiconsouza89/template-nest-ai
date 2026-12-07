import Link from 'next/link';

export default function HomePage() {
  return (
    <>
      <h1 className="text-3xl font-semibold">Template Nest AI</h1>
      <p className="mt-4 text-neutral-600">
        Esqueleto do web: um app Next.js que chama a API pelo servidor, com
        tipos gerados do documento OpenAPI.
      </p>
      <Link href="/health" className="mt-8 inline-block underline">
        Ver a saúde da API
      </Link>
    </>
  );
}
