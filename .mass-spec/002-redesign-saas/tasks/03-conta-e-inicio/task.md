# 03-conta-e-inicio: sair pelo menu da conta e ver o Início

## Entrega

O rodapé do sidebar vira o menu da conta do Figma: avatar com a inicial do email e o email, abrindo **Conta** e **Sair**. O Início passa a saudar a conta ("Olá!", com o email) e a levar a `/health`, e quem abre `/` sem sessão vai ao login.

## Cenários

- CA-09: Sair pelo menu da conta
- CA-18: Início com sessão
- CA-19: Início sem sessão leva ao login

## Dependências

- `01-shell` (merge): parte do shell já integrado: o encaixe do rodapé do sidebar, os componentes `avatar` e `sidebar` e a página `/` já movida para `src/app/(app)/page.tsx`, como no contrato da `01` (Q-016).

## Limites da task

- O item **Tema** do menu da conta é da `05-tema`, que também é dona do CA-08.
- O logout faz o mesmo que hoje: só o lugar do botão muda.
- Os links de entrar e criar conta para quem não tem sessão saem do menu: sem sessão, as páginas com o shell não abrem.
