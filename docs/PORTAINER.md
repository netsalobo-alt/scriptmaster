# Publicar o ScriptMaster no Portainer

Servidor: o mesmo da M2 (135.181.88.165), Portainer em https://portainer.nortetelecom.net.br.
Endereço: **https://script.nortetelecom.net.br**.

## 1. DNS (Cloudflare)

Registro **A** `script` → `135.181.88.165`, com o **proxy desligado** (nuvem cinza),
como o `chip` e o `descomplica`. O Let's Encrypt só emite o certificado depois que o DNS responde.

## 2. Imagem

O workflow `.github/workflows/docker.yml` publica `ghcr.io/netsalobo-alt/scriptmaster:latest` a cada push no `main`.
Depois do primeiro push, deixe o pacote **público** no GitHub (Packages → scriptmaster → Package settings → Change visibility).
Pacote privado dá erro "unauthorized" no deploy.

## 3. Stack

Portainer → Stacks → **Add stack** → nome `scriptmaster` → Web editor → cole o `docker-compose.yml` deste repositório.

Em **Environment variables**:

| Variável | Valor |
| --- | --- |
| `ADMIN_EMAIL` | seu e-mail de acesso |
| `ADMIN_PASSWORD` | senha inicial (mínimo 8 caracteres) |
| `ADMIN_NAME` | seu nome (opcional) |
| `COMPANY_NAME` | `Norte Telecom` (opcional, já é o padrão) |

**Deploy the stack.** Na primeira execução o banco nasce com a biblioteca inicial (Provedor de Internet e Telefonia Móvel)
e com o administrador dessas variáveis. Entre e cadastre a equipe em Configurações › Usuários.

## 4. Atualizar

Push no `main` → workflow "Imagem Docker" verde → no Portainer, stack `scriptmaster` → **Update the stack** com
**Re-pull image and redeploy** ligado.

**Nunca apague o volume `scriptmaster_data`**: é onde ficam scripts, usuários e objeções.

## Levar o banco do computador para o servidor (opcional)

Se quiser começar com o banco de desenvolvimento (`server/data/scriptmaster.db`) em vez da biblioteca inicial:
pare a stack, copie o arquivo para o volume `scriptmaster_data` como `scriptmaster.db` e suba de novo.
Esse banco precisa ter pelo menos um administrador, porque as variáveis só criam o administrador num banco sem usuários.
