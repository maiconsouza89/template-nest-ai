# Contrato de 03-paginas-de-conta

## Expõe

### `PasswordInput`, o campo de senha com o botão de mostrar

Um componente de `apps/web/src/components/form/`, no lugar do `<input type="password">` de todo formulário do web. Recebe as props de um `input` e repassa `name`, `autoComplete`, `aria-*` e o resto ao campo.

```tsx
<PasswordInput
  id={ids.password}
  name="password"
  autoComplete="current-password"
  required
  aria-invalid={Boolean(errors.password)}
  aria-describedby={describedBy}
/>
```

- Com a senha escondida, o botão se chama "Mostrar senha" e tem `aria-pressed="false"`; com ela à mostra, "Esconder senha" e `aria-pressed="true"`.
- Sem JavaScript, o botão não aparece, e o campo é o `type="password"` de sempre.

### `AuthFrame`, o molde das páginas fora do shell

Um componente de `apps/web/src/features/shell/`, ao lado do `OutsideAppLayout`, que as páginas de `(auth)/` usam pelo layout do grupo.

```tsx
<AuthFrame aside={<AuthSwitch question="Não tem conta?" href="/register" label="Criar conta" />}>
  {children}
</AuthFrame>

<AuthFrame brand={false}>{children}</AuthFrame>   // os primeiros passos: sem o painel da marca
```

- `brand` é `true` por padrão; com `false`, a página tem só a coluna do formulário, com o logo no alto, em toda largura.
- Abaixo de 900px, o painel da marca some mesmo com `brand`.

## Consome

- `01-design`: os frames das páginas de conta e o componente Password Input (contrato dela, Páginas de conta e primeiros passos).
