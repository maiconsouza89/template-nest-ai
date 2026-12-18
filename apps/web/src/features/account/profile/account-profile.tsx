const DATE = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'short',
  timeZone: 'America/Sao_Paulo',
});

/**
 * The tab Profile of the account: the block of its photo (`photo`) over
 * the form of its name and email (`nameForm`), which the page composes,
 * and when it was created, as the day in Brazil, `dd/mm/aaaa`.
 */
export function AccountProfile({
  createdAt,
  photo,
  nameForm,
}: {
  createdAt: string;
  photo?: React.ReactNode;
  nameForm: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-6">
      {photo}
      {nameForm}
      <p className="text-sm font-medium text-muted-foreground">
        Conta criada em {DATE.format(new Date(createdAt))}
      </p>
    </div>
  );
}
