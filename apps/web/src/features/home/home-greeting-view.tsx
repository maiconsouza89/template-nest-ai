/** "Olá, <the first word of `name`>!", or "Olá!" without a name. */
const greetingOf = (name?: string | null) => {
  const [first] = name?.trim().split(/\s+/) ?? [];
  return first ? `Olá, ${first}!` : 'Olá!';
};

/**
 * The greeting of the home: the title, by the first word of the name of
 * the account, and, below it, its email, when the API answered with them.
 */
export function HomeGreetingView({
  name,
  email,
}: {
  name?: string | null;
  email?: string;
}) {
  return (
    <header className="flex flex-col gap-1">
      <h1 className="text-2xl font-semibold">{greetingOf(name)}</h1>
      {email && <p className="text-sm text-muted-foreground">{email}</p>}
    </header>
  );
}
