# 06-paginas-de-autenticacao: páginas de autenticação no visual aprovado, com os links entre login e cadastro

## Entrega

O conteúdo das páginas de autenticação (login, cadastro, cadastro a convite, esqueci a senha, redefinir a senha, verificar o email, aceitar convite) passa a seguir os frames aprovados na etapa 4: coluna sem cartão, links abaixo do botão principal, **Criar conta** no login, **Entrar** no cadastro e **Reenviar** abaixo do aviso de link vencido. Sem o cabeçalho de hoje, são esses links que levam do login ao cadastro e de volta.

## Cenários

- CA-22: O login e o cadastro levam um ao outro

## Dependências

- `01-shell` (merge): usa o layout de fora do app com a marca e os tokens que a `01` entrega em `src/app/(auth)/layout.tsx` e `globals.css`.

## Limites da task

- Segue `spec.md`, Premissas, Páginas de autenticação: textos, campos, mensagens e comportamento dos formulários não mudam.
- Não muda o layout de fora do app (`src/app/(auth)/layout.tsx`), que é da `01-shell`, nem o menu da conta (`src/features/auth/user-menu/`), que é da `03-conta-e-inicio`.
- Não adiciona componente shadcn: usa os que já estão em `src/components/ui/`.
