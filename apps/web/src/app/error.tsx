'use client'; // Error boundaries must be Client Components.

export default function Error({ retry }: { retry: () => void }) {
  return (
    <>
      <h1 className="text-3xl font-semibold">Algo deu errado</h1>
      <p className="mt-4 text-neutral-600">
        Não foi possível mostrar esta página.
      </p>
      <button
        type="button"
        className="mt-8 underline"
        // Fetches and renders the segment again.
        onClick={() => retry()}
      >
        Tentar de novo
      </button>
    </>
  );
}
