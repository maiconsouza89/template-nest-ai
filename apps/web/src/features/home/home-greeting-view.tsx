/**
 * The greeting of the home: the title and, below it, the email of the
 * account, when the API answered with it.
 */
export function HomeGreetingView({ email }: { email?: string }) {
  return (
    <header className="flex flex-col gap-1">
      <h1 className="text-2xl font-semibold">Olá!</h1>
      {email && <p className="text-sm text-muted-foreground">{email}</p>}
    </header>
  );
}
