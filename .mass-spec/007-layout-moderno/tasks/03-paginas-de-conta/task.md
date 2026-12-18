# 03-paginas-de-conta: as páginas de conta em duas metades, com mostrar senha

## Entrega

As sete páginas de conta no molde de duas metades, com o painel da marca no computador e só o formulário abaixo de 900px, campos e botões de 44px, "Esqueci a senha" ao lado do rótulo Senha e o botão de mostrar a senha em todo campo de senha do web, inclusive os da aba Segurança.

## Cenários

- CA-27: Login em duas metades
- CA-28: Login numa janela estreita
- CA-29: As sete páginas de conta no molde
- CA-30: Esqueci a senha ao lado do rótulo
- CA-31: Botão principal na largura da coluna
- CA-32: Mostrar a senha
- CA-33: Esconder a senha de novo
- CA-34: Mostrar senha em todo campo de senha
- CA-35: Sem JavaScript, sem o botão de mostrar a senha

## Dependências

- `01-design` (merge): os frames das páginas de conta e do campo de senha.

## Limites da task

- Os textos, os campos, as mensagens de erro e os destinos de cada página não mudam ([Páginas de conta](../../../../docs/web/reference/paginas-de-conta.md)).
- Na aba Segurança, só acrescenta o botão de mostrar a senha aos três campos; o layout da aba em cards é da `07-organizacao-e-conta`.
- Sem JavaScript, o botão de mostrar a senha não aparece e os formulários funcionam como hoje.
