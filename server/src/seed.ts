import type { CategoryKey } from './catalog.js';
import { NORTECHIP_SCRIPTS } from './nortechip.js';

export interface SeedScript {
  title: string;
  category: CategoryKey;
  objection?: string;
  pain: string;
  trigger: string;
  body: string;
  tags?: string[];
}
export interface SeedSegment {
  name: string;
  icon: string;
  color: string;
  scripts: SeedScript[];
}

/**
 * Biblioteca inicial. Entra só na primeira vez que o banco é criado; depois tudo é editável na tela.
 * Variáveis do Omni ({{contato.nome}}, {{cliente.plano}}…) o Omni preenche no envio; as demais ({{valor}}) o atendente preenche.
 * *Negrito* e _itálico_ seguem a formatação do WhatsApp.
 */
export const SEED: SeedSegment[] = [
  {
    name: 'Provedor de Internet',
    icon: 'wifi',
    color: 'navy',
    scripts: [
      {
        title: 'Primeiro contato: apresentar os planos',
        category: 'venda',
        pain: 'Internet atual lenta ou cara, ou casa nova sem conexão.',
        trigger: 'Oi, quero saber os planos de internet.',
        body: `{{saudacao}}, {{contato.nome}}! Aqui é {{atendente}}, da {{empresa}}. Que bom ter você por aqui 😊

Pra eu te indicar o plano certo, me conta rapidinho:
1️⃣ Quantas pessoas usam a internet na casa?
2️⃣ Vocês assistem filmes/séries, jogam online ou trabalham de casa?

Assim eu te mostro a velocidade ideal, sem você pagar por mais do que precisa.`,
        tags: ['qualificação', 'planos', 'primeiro contato'],
      },
      {
        title: 'Rebater "está caro" mostrando custo por dia',
        category: 'negociacao',
        objection: 'caro',
        pain: 'Cliente compara só o valor da mensalidade, sem ver o que está incluso.',
        trigger: 'Achei caro, {{valor}} por mês?',
        body: `Entendo, {{contato.nome}}, ninguém quer pagar a mais. Deixa eu te mostrar de outro jeito:

O plano de *{{velocidade}}* sai por {{valor}} por mês, o que dá *menos de R$ 4 por dia* pra casa inteira conectada, com:
✅ Fibra óptica até a sua casa
✅ Wi-Fi incluso na instalação
✅ Suporte local, gente daqui que resolve rápido

Hoje, quanto você paga na sua internet atual e qual velocidade ela entrega de verdade?`,
        tags: ['preço', 'valor percebido'],
      },
      {
        title: 'Cliente quer cancelar: entender o motivo antes',
        category: 'retencao',
        objection: 'cancelar',
        pain: 'Cliente decidiu sair, muitas vezes por um problema que tem solução.',
        trigger: 'Quero cancelar minha internet.',
        body: `Oi, {{contato.nome}}. Sinto muito que você esteja pensando em sair 😕 Antes de qualquer coisa, quero entender o que aconteceu, porque muitas vezes a gente consegue resolver ainda hoje.

O que mais pesou na sua decisão?
• Lentidão ou quedas
• Valor da mensalidade
• Mudança de endereço
• Outro motivo

Me conta com sinceridade que eu vejo o que posso fazer por você.`,
        tags: ['cancelamento', 'diagnóstico', 'churn'],
      },
      {
        title: 'Retenção: oferta de upgrade sem custo',
        category: 'retencao',
        objection: 'concorrente',
        pain: 'Cliente recebeu oferta mais barata de outra operadora.',
        trigger: 'A outra operadora me ofereceu mais barato.',
        body: `Entendi, {{contato.nome}}. Obrigado por me contar antes de decidir, isso me ajuda muito.

Você é cliente desde {{cliente_desde}} e eu quero muito que continue com a gente. Consegui aprovar pra você:
🚀 *Upgrade para {{velocidade}}* pelo mesmo valor que você já paga
🔒 Sem nova fidelidade

Vale lembrar que oferta muito baixa costuma vir com instalação cobrada, roteador alugado ou preço que sobe depois de 3 meses. Aqui o seu valor fica igual. Posso ativar agora?`,
        tags: ['concorrência', 'upgrade', 'contraproposta'],
      },
      {
        title: 'Internet lenta: acolher e diagnosticar',
        category: 'suporte',
        objection: 'insatisfeito',
        pain: 'Conexão lenta ou caindo, cliente irritado.',
        trigger: 'Minha internet está horrível, caindo toda hora!',
        body: `{{contato.nome}}, peço desculpas pelo transtorno. Sei como é ruim ficar sem internet e vou cuidar disso pessoalmente.

Pra agilizar, me ajuda com 3 coisas:
1️⃣ A luz *LOS* do aparelho está vermelha?
2️⃣ O problema é no Wi-Fi ou também no cabo?
3️⃣ Já tentou desligar o roteador da tomada por 30 segundos?

Enquanto isso, já estou verificando o seu sinal aqui no sistema.`,
        tags: ['lentidão', 'quedas', 'acolhimento'],
      },
      {
        title: 'Cobrança gentil de fatura em atraso',
        category: 'cobranca',
        objection: 'sem_dinheiro',
        pain: 'Fatura vencida e risco de bloqueio da conexão.',
        trigger: 'Estou sem dinheiro esse mês.',
        body: `Oi, {{contato.nome}}, tudo bem? Aqui é {{atendente}}, da {{empresa}}.

Notei que a fatura de *{{cliente.vencimento}}* ainda está em aberto e quero te ajudar a evitar o bloqueio da sua internet.

Se o mês está apertado, a gente pode:
💳 Parcelar no cartão
📅 Liberar em confiança por alguns dias até você conseguir pagar

Qual opção fica melhor pra você?`,
        tags: ['inadimplência', 'desbloqueio', 'parcelamento'],
      },
      {
        title: 'Follow-up de orçamento que esfriou',
        category: 'followup',
        objection: 'sumiu',
        pain: 'Cliente pediu orçamento e parou de responder.',
        trigger: '(sem resposta há alguns dias)',
        body: `Oi, {{contato.nome}}! Passando aqui rapidinho 😊

Lembra do plano de *{{velocidade}}* que conversamos? Essa semana ainda tenho *instalação grátis* disponível na sua rua.

Quer que eu reserve um horário pra você? É só responder "SIM" que eu cuido do resto.`,
        tags: ['reativação', 'instalação grátis'],
      },
    ],
  },
  {
    name: 'Telefonia Móvel',
    icon: 'phone',
    color: 'green',
    scripts: NORTECHIP_SCRIPTS,
  },
];
