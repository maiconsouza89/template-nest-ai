# Glossário

Termos do template, em ordem alfabética.

- **Adaptador HTTP**: camada pela qual o Nest fala com o servidor HTTP. O template usa o `NodeAdapter`.
- **ADR**: registro de uma decisão de arquitetura ou tecnologia, em [`docs/adr/`](adr/index.md).
- **`configureApp`**: função de `src/configure-app.ts` que aplica a configuração global da aplicação; chamada por `main.ts` e pelos testes e2e. Veja [Inicialização da aplicação](reference/inicializacao.md).
- **`NodeAdapter`**: adaptador HTTP do pacote `@nestjs/platform-node`, que roda o Nest direto sobre o módulo `node:http`.
- **Teste e2e**: teste em `test/` que sobe a aplicação inteira e a exercita por HTTP, como um cliente.
- **Teste unitário**: teste `*.spec.ts` ao lado do código, que exercita uma classe ou função isolada.
