const DATE = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'short',
  timeZone: 'America/Sao_Paulo',
});

/**
 * The tab Profile of the account: the cards of its name and email
 * (`nameForm`), which the page composes, and when it was created, as the
 * day in Brazil, `dd/mm/aaaa`. The photo is in the header of the area.
 */
export function AccountProfile({
  createdAt,
  nameForm,
}: {
  createdAt: string;
  nameForm: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-6">
      {nameForm}
      <p className="text-sm font-medium text-muted-foreground">
        Conta criada em {DATE.format(new Date(createdAt))}
      </p>
    </div>
  );
}
