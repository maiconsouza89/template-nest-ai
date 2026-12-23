#!/bin/bash
# Quebras escolhidas pelo verificador, diferentes das de evidence/breaks/, nas regras que os e2e retirados afirmavam.
# Uso: own-breaks.sh <cópia com git e dependências>. Sai com 1 se uma quebra passa sem que a prova falhe.
cd "$1/apps/web" || exit 2
bad=0
m() { # descrição | arquivo | troca (perl) | spec | filtro
  git checkout -q -- src; perl -0pi -e "$3" "src/$2"
  git diff --quiet -- src && { echo "SEM EFEITO: $1"; bad=1; return; }
  out=$(pnpm exec vitest run "src/$4" -t "$5" 2>&1); c=$?
  sum=$(echo "$out" | sed 's/\x1b\[[0-9;]*m//g' | grep -E '^ +Tests ' | tr -s ' ')
  if [ $c != 0 ] && echo "$sum" | grep -q failed; then v=FALHOU; else v='NÃO PROVA'; bad=1; fi
  echo "$v | $1 | $4 -t '$5' |$sum"
}
A=features/account
m 'o link da organização que bloqueia leva a outra aba' $A/deletion/sole-owner-alert.tsx "s/'danger'/'members'/" $A/deletion/delete-account.spec.tsx 'shows the organizations that block'
m 'Excluir conta continua habilitado com o bloqueio' $A/deletion/delete-account.tsx 's/pending \|\| !!blocking/pending/' $A/deletion/delete-account.spec.tsx 'shows the organizations that block'
m 'a senha some do diálogo bloqueado' $A/deletion/delete-account.tsx 's/<FormField/{!blocking \&\& <FormField/; s/error=\{state.passwordError\}\n      \/>/error={state.passwordError}\n      \/>}/' $A/deletion/delete-account.spec.tsx 'shows the organizations that block'
m 'a senha vazia volta outra mensagem' $A/deletion/delete-account-state.ts "s/Informe sua senha/Obrigatório/" $A/deletion/actions.spec.ts 'asks for the password'
m 'o limite do arquivo sobe para 12 MB' components/image-upload/image-file.ts 's/10 \* 1024 \* 1024/12 * 1024 * 1024/' components/image-upload/image-upload-block.spec.tsx 'refuses a JPEG'
m 'o GIF entra na lista de tipos' components/image-upload/image-file.ts "s/'image\/webp'\]/'image\/webp', 'image\/gif']/" components/image-upload/image-upload-block.spec.tsx 'refuses a GIF'
m 'a foto com o rótulo de enviar trocado' $A/profile/account-photo.tsx "s/change: 'Trocar foto'/change: 'Mudar'/" $A/profile/account-photo.spec.tsx 'CA-32'
m 'o aviso do email não verificado some' $A/profile/account-photo.tsx 's/\n      notice="[^"]*"//' $A/profile/account-photo.spec.tsx 'CA-37'
m 'a senha nova aceita 8 caracteres' lib/form/new-password.ts 's/minLength: 12/minLength: 8/' $A/password/change-password-form.spec.tsx '11 characters'
m 'a confirmação sai da lista de campos' $A/password/change-password-form-state.ts "s/  'newPasswordConfirmation',\n\] as/] as/" $A/password/change-password-form.spec.tsx 'empty fields'
m 'a mensagem da confirmação diferente muda' $A/password/change-password-form-state.ts "s/As senhas não conferem/Outra/" $A/password/actions.spec.ts 'different confirmation'
m 'o limite do nome sobe para 200' lib/form/account-name.ts 's/maxLength: 100/maxLength: 200/' $A/profile/profile-form.spec.tsx 'stops the name'
m 'a nota do email só para ler some' $A/profile/profile-form.tsx 's/\n            description="[^"]*"//' $A/profile/profile-form.spec.tsx 'email only to read'
m 'nenhuma aba marcada' components/navigation/link-tabs.tsx 's/\n            aria-current=\{[^}]*\}//' $A/account-tabs.spec.tsx 'links the three tabs'
m 'uma aba leva a outra página' lib/navigation.ts "s#danger: '/danger'#danger: '/zone'#" $A/account-tabs.spec.tsx 'links the three tabs'
m 'uma sessão encerrada volta sem aviso' $A/sessions/actions.ts 's/redirectToAccount\(SESSION_ENDED_PATH\)/redirectToAccount(accountTabPath("security"))/' $A/sessions/actions.spec.ts 'already ended'
m 'o alerta da recusa sem o título' $A/deletion/delete-account.tsx 's/title="Não foi possível excluir a conta"/title="Erro"/' $A/deletion/delete-account.spec.tsx 'keeps another refusal'
git checkout -q -- src
echo "quebras que a prova não pegou: $bad"; exit $bad
