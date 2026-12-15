# 05-tema: escolher o tema claro, escuro ou do sistema

## Entrega

O menu da conta ganha **Tema**, com Claro, Escuro e Sistema (o padrão). A escolha vale em todas as páginas, inclusive fora do shell, é lembrada entre visitas e aparece desde o primeiro quadro; Sistema acompanha o sistema operacional sem recarregar. Fecha a spec com a verificação de acessibilidade do shell inteiro nos dois temas.

## Cenários

- CA-08: Menu da conta
- CA-15: Escolher o tema escuro
- CA-16: O tema é lembrado sem piscar
- CA-17: Tema Sistema segue o sistema operacional
- CA-21: Acessibilidade do shell nos dois temas

## Dependências

- `02-seletor-de-organizacao`, `03-conta-e-inicio` e `04-recolher-e-celular` (merge): o CA-08 completa o menu da `03`, e o CA-21 roda sobre o shell inteiro.

## Limites da task

- Sem biblioteca de tema: script inline escrito à mão, seguindo o guia do Next (Q-010).
- Nada lê a preferência de tema no servidor: o HTML continua pré-renderizado.
- Uma violação do axe num componente de outra task se corrige aqui só se for de cor ou contraste do tema escuro; outra violação volta como divergência.
