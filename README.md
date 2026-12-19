# ScriptMaster

Biblioteca de scripts de atendimento para usar junto com o OmniNort (aplicação separada).
Menu lateral com os segmentos, cards com o script, a dor do cliente e a objeção que ele rebate,
busca inteligente (ex.: "cancelamento", "está caro", "follow-up") e filtros por tipo e por fala do cliente.

Design: tokens do design system OmniNort (navy `#00375a`, verde `#87b137`, Figtree, modo claro/escuro)
com acabamento inspirado na Apple.

## Rodar em desenvolvimento

```bash
npm install
npm run dev          # API em :3400 e tela em http://localhost:5174
```

## Produção

Stack Swarm + Traefik no mesmo servidor da M2, em **https://script.nortetelecom.net.br**:
`docker-compose.yml` e o passo a passo em [docs/PORTAINER.md](docs/PORTAINER.md).
Um container só (API + tela) na porta 3400, banco SQLite no volume `scriptmaster_data` (`/data`).
O workflow `.github/workflows/docker.yml` gera `ghcr.io/netsalobo-alt/scriptmaster:latest` a cada push no `main`.
Em produção o primeiro administrador vem de `ADMIN_EMAIL`/`ADMIN_PASSWORD`; a tela de primeiro acesso fica desligada.

## Acesso

Na primeira vez que o banco abre sem usuários, a tela pede para criar o **administrador**.
Depois, em Configurações › Usuários, o administrador cadastra a equipe com três perfis:

- **Administrador**: tudo, inclusive usuários e configurações.
- **Supervisor**: cria e edita scripts, segmentos e objeções.
- **Atendente**: consulta, personaliza e copia. Favoritos são de cada usuário.

Sessão por cookie `httpOnly` (30 dias), senha com scrypt, 10 tentativas erradas por IP a cada 15 minutos.

## Como funciona

- **Segmentos** (menu lateral): criar, renomear, trocar ícone/cor e excluir pelo `…` ao lado de cada um.
- **Tipos**: Venda, Follow-up, Negociação, Retenção, Cobrança, Suporte, Pós-venda.
- **Quando o cliente diz**: objeções no banco. Supervisores criam novas pelo **+** no editor ou em Configurações › Objeções.
- **Variáveis**: as mesmas do OmniNort (`{{contato.nome}}`, `{{cliente.plano}}`, `{{cliente.vencimento}}`, `{{protocolo}}`…,
  lista em `server/src/catalog.ts`, igual a `server/src/services/templateVars.ts` do Omni). O Omni preenche no envio com os dados
  da conversa e do IXC. `{{atendente}}`, `{{saudacao}}`, `{{data}}`, `{{hora}}` e `{{empresa}}` o ScriptMaster já preenche ao copiar.
  Qualquer outra (`{{valor}}`, `{{prazo}}`) vira campo livre para o atendente. `*negrito*` e `_itálico_` seguem o WhatsApp.
- **Busca**: sem acento, por radical ("cancelar" acha "cancelamento") e pelas palavras-chave de tipos e objeções.
- A biblioteca inicial (`server/src/seed.ts`) entra só quando o banco é criado.
