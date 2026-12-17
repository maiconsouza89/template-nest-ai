# 09-web-seguranca: a aba Segurança

## Entrega

A conta troca a senha pela aba Segurança, vê as sessões dela, com o navegador e o sistema de cada uma, e encerra uma sessão ou todas as outras. O web passa a repassar à API o user agent do navegador, para as sessões novas aparecerem com o navegador.

## Cenários

- CA-31: Trocar a senha pelo web
- CA-32: A senha atual errada no web
- CA-33: As sessões na aba Segurança
- CA-34: Encerrar uma sessão pelo web
- CA-35: Encerrar as outras pelo web
- CA-39: A área da conta sem JavaScript

## Dependências

- `04-api-sessoes`, por `merge`: as rotas de sessões e o controle `POST /__sessions` da API falsa; a troca de senha (`03-api-senha`) já está na integração.
- `08-web-perfil`, por `merge`: a área e a aba vazia.

## Limites da task

- O formulário de trocar a senha funciona sem JavaScript; os diálogos de encerrar precisam dele (`spec.md`, Área da conta no web).
- Depois de trocar a senha, o web grava o cookie novo que a API devolve, e a conta continua com sessão.
- O repasse do user agent vale para toda chamada à API, como o `X-Forwarded-For` (`breakdown.md`, Decisões transversais).
- O último acesso aparece relativo ("há 5 minutos"), pelo instante em que o servidor leu a página.
