# Liberar uma origem no CORS

Como permitir que um frontend em outra origem chame a API pelo navegador. Por padrão nenhuma origem é liberada.

1. Descubra a origem do frontend: esquema, host e porta, como aparecem na barra de endereços, sem barra final nem caminho. Para um app Vite local, `http://localhost:5173`.

2. Acrescente a origem a `CORS_ORIGINS`, no `apps/api/.env` local ou nas variáveis do ambiente de deploy. Separe várias origens por vírgula:

   ```
   CORS_ORIGINS=https://app.example.com,http://localhost:5173
   ```

3. Reinicie a aplicação: a variável só é lida no boot. O formato não é conferido: um valor que não é uma origem (`*`, `app.example.com`, `https://app.example.com/`) é aceito e não libera nada.

4. Confira com uma requisição que simula o navegador:

   ```
   curl -i http://localhost:3000/api/v1 -H 'Origin: http://localhost:5173'
   ```

   A resposta deve trazer `Access-Control-Allow-Origin: http://localhost:5173`.

Cada origem é comparada por texto exato, sem curinga: liste cada subdomínio que precisa de acesso.

Os detalhes estão em [Pipeline HTTP](../reference/pipeline-http.md#cors).
