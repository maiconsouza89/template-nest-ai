# Promover um usuário a administrador

Como dar o papel `admin` a uma conta, em desenvolvimento e em produção. É assim que se cria o primeiro administrador de um ambiente.

Antes de começar, a conta precisa existir: o comando não cria usuário.

## Em desenvolvimento

1. Compile a aplicação. O comando roda o código de `dist/`:

   ```bash
   npm run build
   ```

2. Rode o comando com o email da conta:

   ```bash
   npm run users:promote -- ana@example.com
   ```

   ```
   ana@example.com is now an admin.
   ```

   Maiúsculas e minúsculas no email não importam.

O comando usa o banco de `DATABASE_URL`, do shell ou do `.env`.

## Em produção

Rode o arquivo compilado direto, no mesmo ambiente da aplicação (as mesmas variáveis, a mesma imagem):

```bash
node dist/users/users.cli.js ana@example.com
```

A imagem de produção não precisa de dependências de desenvolvimento para isso.

## Se o comando avisar que o email não foi verificado

```
Warning: this account has not verified its email.
```

A conta foi promovida, mas ninguém provou ser dono desse endereço. Confirme que a conta é de quem você pretendia promover: qualquer pessoa pode ter se cadastrado com o email de outra.

## Se o comando falhar

| Saída | Código | O que fazer |
|---|---|---|
| `No user has the email ...` | 1 | Confira o email. A conta precisa ser criada antes. |
| `Usage: ...` | 2 | Passe exatamente um email. No `npm run`, ele vem depois de `--`. |
| `users:promote failed.` | 3 | Leia o erro que vem em seguida: variável de ambiente faltando ou banco inacessível. |
| `Cannot find module .../dist/users/users.cli.js` | 1 | Rode `npm run build`. |

Num script, use o código de saída para distinguir os casos. Os detalhes do comando estão em [Usuários](../reference/usuarios.md#comando-userspromote).
