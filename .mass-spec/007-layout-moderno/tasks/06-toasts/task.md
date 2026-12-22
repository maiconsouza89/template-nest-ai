# 06-toasts: os avisos de sucesso como toast

## Entrega

Com JavaScript, os avisos de sucesso das páginas do shell viram um toast no canto inferior direito, que some depois de 5 segundos e tira o aviso da URL; sem JavaScript, o aviso continua na página. Os avisos que não são de sucesso continuam na página.

## Cenários

- CA-38: Toast de sucesso com JavaScript
- CA-39: O toast some sozinho
- CA-40: Recarregar não mostra o toast de novo
- CA-41: Sem JavaScript, o aviso fica na página
- CA-42: Aviso que não é de sucesso fica na página

## Dependências

- `02-shell` (merge): o layout do shell, onde o toast é montado.

## Limites da task

- O texto de cada aviso não muda.
- Os avisos do login ficam na página.
- Respeita `prefers-reduced-motion` e não cobre o elemento com foco (WCAG 2.4.11).
