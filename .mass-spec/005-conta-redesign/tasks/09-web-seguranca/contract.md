# Contrato de 09-web-seguranca

## Expõe

### Os avisos da aba

```
/account/security?notice=password-changed       "Senha alterada"
/account/security?notice=session-ended          "Sessão encerrada"
/account/security?notice=other-sessions-ended   "Outras sessões encerradas"
```

### O user agent repassado

```http
GET /api/v1/users/me
User-Agent: <o User-Agent que o navegador mandou ao web>
X-Forwarded-For: <o X-Forwarded-For que o web recebeu>
```

Toda chamada do web à API leva os dois cabeçalhos. A `10-web-zona-de-perigo` não precisa fazer nada.

## Consome

- `04-api-sessoes`: as rotas de sessões e o controle `POST /__sessions`.
- `03-api-senha`: `POST /users/me/password`.
- `08-web-perfil`: a área, o grupo de avisos e o aviso "sem JavaScript".
