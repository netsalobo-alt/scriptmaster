import type { SeedScript } from './seed.js';

/**
 * Scripts do NorteChip 5G (segmento Telefonia Móvel).
 * Fontes: Wiki Norte Telecom › NorteChip 5G (processos, regras de preço, portabilidade, recarga) e a página
 * chip.nortetelecom.net.br (ofertas em vigor: 26 GB, eSIM, valores de recarga). Onde as duas divergem, vale a página.
 * Ao mudar preço ou franquia, atualize aqui, na página e no Design System.
 */
export const NORTECHIP_SCRIPTS: SeedScript[] = [
  /* ── Venda ─────────────────────────────────────────── */
  {
    title: 'NorteChip 5G: apresentar o combo',
    category: 'venda',
    pain: 'Cliente quer internet fora de casa e não conhece o NorteChip. Oferta principal para clientes novos.',
    trigger: 'Como funciona o NorteChip? / Quero saber do chip.',
    body: `{{saudacao}}, {{contato.nome}}! Aqui é {{atendente}}, da {{empresa}} 😊

O *NorteChip 5G* é o nosso chip de celular, na *rede Vivo*. No combo você leva:

🏠 *700 MEGA* de fibra em casa + 62 canais de TV + WiFi 6
📱 *26 GB* no celular todo mês (21 GB de internet + 5 GB só para YouTube)
📞 Ligações e SMS *ilimitados* para qualquer DDD
💬 WhatsApp, Waze e Moovit *sem gastar* a sua internet

Tudo numa fatura só, por *R$ 139,99/mês*. O chip ou eSIM é grátis, com fidelidade de 12 meses e instalação de R$ 100,00.

E dá pra trazer o seu número atual. Quer que eu veja a disponibilidade no seu endereço?`,
    tags: ['nortechip', 'combo', '5g', 'oferta'],
  },
  {
    title: 'Cliente quer só o chip (avulso)',
    category: 'venda',
    pain: 'Cliente não quer fibra agora, só a linha móvel. Venda permitida, mas o foco é o combo.',
    trigger: 'Quero só o chip.',
    body: `Pode sim, {{contato.nome}}! O *NorteChip avulso* tem os mesmos benefícios:

📱 *26 GB* por mês (21 GB + 5 GB de YouTube)
📞 Ligações e SMS ilimitados
💬 WhatsApp, Waze e Moovit sem gastar internet
📶 Rede Vivo, 5G onde tem 5G

💰 *R$ 39,99/mês*, e o chip físico ou eSIM sai por *R$ 15,00*.
A primeira mensalidade é paga na ativação.

Só um detalhe: se você levar junto a fibra de 700 MEGA, o chip vem grátis e fica tudo numa fatura só por R$ 139,99. Quer que eu te mostre o combo ou seguimos com o chip?`,
    tags: ['nortechip', 'avulso', 'chip'],
  },
  {
    title: 'Fechar o chip avulso: 1ª mensalidade na ativação',
    category: 'venda',
    pain: 'Chip avulso é controle e só ativa com a primeira mensalidade paga. No IXC: contrato só Telefonia Móvel.',
    trigger: '(cliente aceitou o chip avulso)',
    body: `Perfeito, {{contato.nome}}! Vamos ativar o seu NorteChip 🎉

Pra liberar a linha, o pagamento é feito agora:
📱 1ª mensalidade: R$ 39,99
💳 Chip ou eSIM: R$ 15,00

🔑 Pix: {{pix}}

Assim que o pagamento cair, eu sigo com a ativação e te aviso por aqui. Me confirma também: você quer *chip físico* ou *eSIM*?`,
    tags: ['nortechip', 'avulso', 'pix', 'ativação'],
  },
  {
    title: 'Cliente da base com fatura até R$ 109,99: migrar para o combo',
    category: 'venda',
    pain: 'Cliente de fibra sem linha móvel. Regra: só para fatura até R$ 109,99, porque o combo aumenta o ticket.',
    trigger: '(cliente da base sem NorteChip)',
    body: `{{saudacao}}, {{contato.nome}}! Tudo bem? Aqui é {{atendente}}, da {{empresa}}.

Hoje você tem o plano *{{cliente.plano}}*. Tenho uma novidade pra você levar a internet da Norte também no celular:

🏠 *700 MEGA* de fibra + 62 canais de TV + WiFi 6
📱 *NorteChip 5G* com 26 GB, ligações ilimitadas e WhatsApp sem gastar internet

Tudo por *R$ 139,99/mês*, numa fatura só, com o chip ou eSIM grátis. Dá pra trazer o seu número atual.

Quer que eu te explique como fica a troca?`,
    tags: ['nortechip', 'base', 'upgrade', 'combo'],
  },
  {
    title: 'Cliente da base com fatura de R$ 119,99 ou mais: somar o chip',
    category: 'venda',
    pain: 'Trocar esse cliente pelo combo de R$ 139,99 pode reduzir a receita. Ofereça o chip avulso somado ao plano atual.',
    trigger: '(cliente da base com plano maior)',
    body: `{{saudacao}}, {{contato.nome}}! Aqui é {{atendente}}, da {{empresa}}.

Você já tem o *{{cliente.plano}}*, então dá pra somar o *NorteChip 5G* sem mexer na sua internet de casa:

📱 *26 GB* por mês (21 GB + 5 GB de YouTube)
📞 Ligações e SMS ilimitados para qualquer DDD
💬 WhatsApp, Waze e Moovit sem gastar internet

São *R$ 39,99/mês* a mais, na mesma fatura. E você pode trazer o seu número.

Quer que eu já inclua o chip pra você?`,
    tags: ['nortechip', 'base', 'avulso'],
  },
  {
    title: 'eSIM: como funciona',
    category: 'venda',
    pain: 'Cliente quer eSIM ou não sabe se o celular aceita.',
    trigger: 'Funciona com eSIM?',
    body: `Funciona sim, {{contato.nome}}! O NorteChip tem *chip físico* ou *eSIM*, você escolhe.

📲 O eSIM chega por *QR Code* e fica pronto em *30 minutos a 2 horas*.
🎁 No combo é grátis. No chip avulso, sai por R$ 15,00.

Pra saber se o seu celular aceita, abra os *Ajustes* e procure *"Adicionar eSIM"* ou *"Adicionar plano celular"*. Se aparecer, está tudo certo.

Prefere o eSIM ou o chip físico? No combo, o chip físico o técnico entrega no dia da instalação.`,
    tags: ['nortechip', 'esim', 'qr code'],
  },
  {
    title: 'Portabilidade: trazer o número de outra operadora',
    category: 'venda',
    objection: 'desconfianca',
    pain: 'Medo de perder o número ou ficar sem linha na troca.',
    trigger: 'Quero manter meu número. / Tenho medo de perder meu número.',
    body: `Pode trazer, {{contato.nome}}! O seu número continua o mesmo 😊

Funciona em 3 passos:
1️⃣ Você ativa o NorteChip. Ele começa com um *número provisório*
2️⃣ Chega um *SMS* pedindo a confirmação da portabilidade: é só responder
3️⃣ Em até *3 dias úteis*, o seu número passa para o NorteChip

Pra dar certo, a linha precisa estar:
✅ *Ativa*
✅ *No seu nome* (mesmo CPF do cadastro)
✅ Com o *mesmo DDD*

Vale para pré, pós ou controle, no chip ou no eSIM. Qual é o número que você quer trazer?`,
    tags: ['nortechip', 'portabilidade', 'número'],
  },
  {
    title: 'Portabilidade de número Vivo: precisa estar no pré-pago',
    category: 'venda',
    pain: 'Linha Vivo só migra se estiver no pré-pago (Vivo Turbo Pré). Vivo Easy ou Controle: o cliente migra para o pré antes.',
    trigger: 'Meu número é Vivo.',
    body: `Ótimo, {{contato.nome}}! Como o NorteChip já usa a rede Vivo, a sua linha *migra* pra cá, e costuma sair em até *48 horas*.

Só tem uma condição: a linha Vivo precisa estar no *plano pré-pago*. Pra conferir:
1️⃣ Mande um SMS com a palavra *DADOS* para *1058*
2️⃣ Na resposta, escolha a opção *3* (Planos e Serviços)
3️⃣ Depois a opção *1* (Plano Vigente)

Me manda o print do SMS que chegar. Se aparecer *Vivo Easy* ou *Controle*, primeiro é preciso passar a linha para o pré, e aí seguimos com a migração.

A linha também precisa estar ativa, no seu nome e com o mesmo DDD.`,
    tags: ['nortechip', 'portabilidade', 'vivo', 'pré-pago'],
  },
  {
    title: 'Chip para a família: mais de uma linha',
    category: 'venda',
    pain: 'Cliente quer várias linhas e espera desconto por quantidade. Regra: até 5 por CPF, sem desconto por volume.',
    trigger: 'Quero chip pra família toda.',
    body: `Dá sim, {{contato.nome}}! Cada CPF pode ter até *5 linhas* do NorteChip.

📱 Cada linha tem os 26 GB, ligações ilimitadas e WhatsApp sem gastar internet
💰 *R$ 39,99/mês* por linha, todas na mesma fatura
🔁 Dá pra trazer os números de vocês (a 5ª linha precisa ser um número novo)

Quantas linhas você quer? Me passa também quais números vão vir de outra operadora que eu já organizo a portabilidade.`,
    tags: ['nortechip', 'linhas', 'família'],
  },
  {
    title: 'Cobertura: "pega aqui?"',
    category: 'venda',
    objection: 'cobertura',
    pain: 'Cliente tem receio de o sinal não funcionar onde mora ou trabalha.',
    trigger: 'Será que pega aqui?',
    body: `Boa pergunta, {{contato.nome}}! O NorteChip funciona na *rede da Vivo*, com cobertura em todo o Brasil.

📶 *5G* onde a região já tem 5G
📶 *4G* nos outros lugares

Se o sinal da Vivo pega bem aí, o NorteChip também pega, porque é a mesma estrutura. A qualidade pode variar conforme o local.

Me diz o seu bairro ou cidade que eu te ajudo a conferir. E qualquer problema, você fala direto com a gente, sem intermediários.`,
    tags: ['nortechip', 'cobertura', 'vivo', 'sinal'],
  },

  /* ── Negociação ────────────────────────────────────── */
  {
    title: 'Combo "está caro": mostrar o custo por dia',
    category: 'negociacao',
    objection: 'caro',
    pain: 'Cliente acha R$ 139,99 alto sem perceber que são dois serviços numa fatura.',
    trigger: 'Achei caro.',
    body: `Entendo, {{contato.nome}}. Mas olha o que tem nesses R$ 139,99:

🏠 Internet de *700 MEGA* em casa, com 62 canais de TV e WiFi 6
📱 Um chip com *26 GB*, ligações ilimitadas e WhatsApp sem gastar internet

Dá menos de *R$ 4,70 por dia* para a casa toda conectada e o celular na rua. E o chip ou eSIM vem grátis.

Quanto você paga hoje somando internet e celular? Me fala que eu faço a conta com você.`,
    tags: ['nortechip', 'combo', 'preço'],
  },
  {
    title: 'Pedido de desconto no chip',
    category: 'negociacao',
    objection: 'desconto',
    pain: 'Cliente pede desconto no chip ou por várias linhas. Regra: R$ 39,99 é o valor mínimo; sem desconto e promoções não acumulam.',
    trigger: 'Faz um desconto? / Se eu levar mais linhas fica mais barato?',
    body: `Queria muito te ajudar com isso, {{contato.nome}}, mas o NorteChip já está no *menor valor possível*: R$ 39,99 por linha, sem desconto por quantidade.

O que dá pra fazer é olhar o que você ganha nesse valor:
📱 *26 GB* por mês, com 5 GB só para YouTube
📞 Ligações e SMS ilimitados
💬 WhatsApp, Waze e Moovit sem gastar internet

E se você ainda não tem a nossa fibra, o combo de *R$ 139,99* inclui 700 MEGA em casa e o chip grátis. Quer que eu compare as duas opções pra você?`,
    tags: ['nortechip', 'desconto', 'preço'],
  },
  {
    title: 'Não quero pagar instalação',
    category: 'negociacao',
    objection: 'instalacao',
    pain: 'Cliente pede instalação grátis. Regra: nunca é grátis. Valor ideal R$ 100,00; mínimo R$ 80,00 só em exceção.',
    trigger: 'A instalação não pode ser grátis?',
    body: `Entendo, {{contato.nome}}! A instalação de *R$ 100,00* cobre a ida do técnico, a instalação da fibra e a configuração do WiFi 6 na sua casa.

E repara no que já vem sem custo no combo:
🎁 O chip ou eSIM do NorteChip
📺 62 canais de TV
📱 26 GB no celular todo mês

É um valor pago uma vez só, e depois são R$ 139,99 por mês com tudo isso. Posso agendar a sua instalação?`,
    tags: ['nortechip', 'instalação', 'taxa'],
  },
  {
    title: 'Fidelidade de 12 meses no combo',
    category: 'negociacao',
    objection: 'fidelidade',
    pain: 'Cliente tem receio de ficar preso a contrato. O combo de R$ 139,99 exige fidelidade de 12 meses.',
    trigger: 'Não quero ficar preso a contrato.',
    body: `Entendo, {{contato.nome}}, ninguém gosta de se sentir preso.

A fidelidade de 12 meses é o que permite o combo sair por *R$ 139,99* com tudo isso:
🏠 700 MEGA + 62 canais de TV + WiFi 6
📱 NorteChip com 26 GB e ligações ilimitadas
🎁 Chip ou eSIM grátis

E aqui você tem atendimento direto com a Norte: se acontecer qualquer coisa, a gente resolve com você.

Ficou alguma dúvida sobre o contrato que eu possa esclarecer?`,
    tags: ['nortechip', 'fidelidade', 'contrato'],
  },
  {
    title: 'Concorrente mais barato: comparar o que vem no plano',
    category: 'negociacao',
    objection: 'concorrente',
    pain: 'Cliente acha que outra operadora entrega mais por menos.',
    trigger: 'Na outra operadora é mais barato.',
    body: `Faz sentido comparar, {{contato.nome}}! Só confere esses pontos na outra oferta:

📦 *26 GB* de verdade: 21 GB de internet + 5 GB separados para YouTube
💬 WhatsApp, Waze e Moovit *sem gastar* a franquia
📞 Ligações e SMS *ilimitados* para qualquer DDD
📶 Rede *Vivo*, com 5G onde tem 5G
🧾 Internet de casa e chip *numa fatura só*
🙋 Atendimento *direto com a Norte*, aqui pelo WhatsApp

Me manda o print da oferta que eu monto a comparação com você.`,
    tags: ['nortechip', 'concorrência', 'comparativo'],
  },
  {
    title: 'Já tenho plano de celular',
    category: 'negociacao',
    objection: 'ja_tenho',
    pain: 'Cliente acha que trocar de operadora dá trabalho.',
    trigger: 'Já tenho plano em outra operadora.',
    body: `Que bom, {{contato.nome}}! E a troca é mais simples do que parece: você traz o *mesmo número*, sem formulário.

É só ativar o NorteChip, confirmar o SMS da portabilidade e, em até 3 dias úteis, o seu número passa pra cá.

Me conta: quanto você paga hoje e quantos GB tem? Aqui são *26 GB*, ligações ilimitadas e WhatsApp sem gastar internet por R$ 39,99, ou junto com a fibra de 700 MEGA por R$ 139,99.`,
    tags: ['nortechip', 'portabilidade', 'troca'],
  },

  /* ── Follow-up ─────────────────────────────────────── */
  {
    title: 'Follow-up: proposta do NorteChip sem resposta',
    category: 'followup',
    objection: 'sumiu',
    pain: 'Cliente pediu informações do NorteChip e parou de responder.',
    trigger: '(cliente sem responder há alguns dias)',
    body: `Oi, {{contato.nome}}! Aqui é {{atendente}}, da {{empresa}} 😊

Passando pra saber se ficou alguma dúvida sobre o *NorteChip 5G*. Recapitulando:
📱 26 GB, ligações ilimitadas e WhatsApp sem gastar internet
🏠 Com a fibra de 700 MEGA, tudo por R$ 139,99 numa fatura só
🔁 Você pode manter o seu número

Quer que eu reserve a sua ativação?`,
    tags: ['nortechip', 'follow-up', 'retomada'],
  },
  {
    title: 'Portabilidade parada: confirmar o SMS',
    category: 'followup',
    pain: 'A portabilidade só anda depois que o cliente responde o SMS de confirmação.',
    trigger: '(portabilidade aguardando confirmação)',
    body: `Oi, {{contato.nome}}! Tudo certo? 😊

A sua portabilidade para o NorteChip está esperando só uma coisa: a *confirmação por SMS*.

📩 Procure no seu celular um SMS sobre a portabilidade e *responda confirmando*.

Depois disso, em até 3 dias úteis o seu número passa para o NorteChip. Se não encontrou o SMS, me avisa que eu te ajudo.`,
    tags: ['nortechip', 'portabilidade', 'sms'],
  },

  /* ── Suporte ───────────────────────────────────────── */
  {
    title: 'A internet do chip acabou: oferecer recarga',
    category: 'suporte',
    pain: 'Cliente usou a franquia antes do fim do mês e ficou sem internet no celular.',
    trigger: 'Minha internet do chip acabou.',
    body: `Resolvo agora, {{contato.nome}}! Você pode contratar um *pacote extra*:

📦 *4 GB*: R$ 19,99
📦 *25 GB* (20 GB + 5 GB de YouTube): R$ 39,99
📦 *30 GB*: R$ 59,99

Eu gero a cobrança avulsa, e o pacote é liberado assim que o pagamento é confirmado. Os dados valem até o fim do seu ciclo.

Qual pacote você prefere?`,
    tags: ['nortechip', 'recarga', 'pacote extra'],
  },
  {
    title: 'Estou com outro número: número provisório',
    category: 'suporte',
    pain: 'Na portabilidade, o chip ativa com um número provisório e o cliente estranha.',
    trigger: 'O chip veio com outro número.',
    body: `Está tudo certo, {{contato.nome}}! 😊

Na portabilidade, o NorteChip começa com um *número provisório*. Ele funciona só até a troca terminar.

Assim que a portabilidade for concluída (em até 3 dias úteis, ou até 48 horas se a sua linha é Vivo), o seu número de sempre passa para o NorteChip automaticamente.

Você já respondeu o SMS de confirmação da portabilidade? Ele é necessário pra troca andar.`,
    tags: ['nortechip', 'portabilidade', 'provisório'],
  },
  {
    title: 'Chip sem sinal ou sem internet',
    category: 'suporte',
    objection: 'insatisfeito',
    pain: 'Cliente está sem sinal ou com internet móvel lenta.',
    trigger: 'Meu chip está sem internet.',
    body: `Poxa, {{contato.nome}}, vamos resolver isso juntos.

Tenta estes passos rapidinho:
1️⃣ Ative e desative o *modo avião*
2️⃣ Confira se os *dados móveis* estão ligados
3️⃣ *Reinicie* o celular

O NorteChip usa a rede Vivo: 5G onde tem 5G e 4G nos outros lugares, e o sinal pode variar conforme o local.

Se continuar, me manda:
📍 Onde você está (bairro e cidade)
📸 Um print da tela mostrando o sinal

Com isso eu abro o atendimento pra você. Protocolo: {{protocolo}}`,
    tags: ['nortechip', 'sinal', 'suporte'],
  },
  {
    title: 'Como ver o consumo do chip',
    category: 'suporte',
    pain: 'Cliente quer saber quanto ainda tem de internet.',
    trigger: 'Como vejo quanto ainda tenho de internet?',
    body: `Fácil, {{contato.nome}}! Você acompanha o consumo pelo app *Meu Braz Móvel*:
🌐 meu.brazmovel.com.br

Para entrar, use o *e-mail* que você informou na ativação do chip e a senha cadastrada.

Lá aparecem os seus GB disponíveis, inclusive os 5 GB do YouTube. Se esquecer a senha ou tiver dificuldade, me chama aqui.`,
    tags: ['nortechip', 'consumo', 'app'],
  },

  /* ── Cobrança ──────────────────────────────────────── */
  {
    title: 'Fatura do combo em atraso: lembrete amigável',
    category: 'cobranca',
    objection: 'sem_dinheiro',
    pain: 'Fatura vencida; internet de casa e chip estão na mesma conta.',
    trigger: '(fatura vencida)',
    body: `Oi, {{contato.nome}}! Tudo certo? 😊

A sua fatura de *{{cliente.valor_fatura}}* venceu em *{{cliente.vencimento}}*. Como a internet de casa e o NorteChip estão na mesma conta, vale regularizar pra não ter interrupção nos serviços.

🔑 Pix: {{pix}}

Se preferir boleto, é só responder aqui. Teve alguma dificuldade com o pagamento? Me conta que a gente vê junto.`,
    tags: ['nortechip', 'cobrança', 'pix'],
  },

  /* ── Pós-venda ─────────────────────────────────────── */
  {
    title: 'Boas-vindas ao NorteChip',
    category: 'posvenda',
    pain: 'Cliente recém-ativado ainda não conhece os benefícios e onde pedir ajuda.',
    trigger: '(chip ativado)',
    body: `Seja muito bem-vindo(a) ao *NorteChip 5G*, {{contato.nome}}! 🎉

Pra aproveitar desde já:
💬 WhatsApp, Waze e Moovit *não gastam* a sua internet
▶️ Você tem *5 GB só para YouTube*, separados dos 21 GB
📊 Acompanhe o consumo no app *Meu Braz Móvel* (entre com o seu e-mail)
➕ Se a internet acabar antes do fim do mês, peça um *pacote extra* aqui

📲 Salve este número: é o seu atendimento direto com a Norte.`,
    tags: ['nortechip', 'onboarding', 'boas-vindas'],
  },
  {
    title: 'Portabilidade concluída',
    category: 'posvenda',
    pain: 'Confirmar ao cliente que o número dele já está no NorteChip.',
    trigger: '(portabilidade aprovada)',
    body: `Boa notícia, {{contato.nome}}! ✅

A sua portabilidade foi *concluída*: o seu número de sempre já está no NorteChip 5G. O número provisório deixa de valer.

Se o celular ainda não mostrar a linha certa, *reinicie o aparelho*. Qualquer coisa, é só chamar aqui.`,
    tags: ['nortechip', 'portabilidade', 'concluída'],
  },

  /* ── Retenção ──────────────────────────────────────── */
  {
    title: 'Quer cancelar o chip: entender o motivo',
    category: 'retencao',
    objection: 'cancelar',
    pain: 'Cliente pediu cancelamento do NorteChip. Entender o motivo antes: recarga, sinal ou valor costumam ter solução.',
    trigger: 'Quero cancelar o chip.',
    body: `Poxa, {{contato.nome}}, sinto muito por isso. Antes de seguir, me conta o que aconteceu? Quero entender pra tentar resolver.

Muitas vezes dá pra ajeitar:
📦 *A internet acaba antes do fim do mês?* Tem pacote extra a partir de R$ 19,99
📶 *Problema de sinal?* Eu abro um atendimento e acompanho com você
💰 *Questão de valor?* Eu reviso o seu plano *{{cliente.plano}}* pra ver a melhor opção

Qual desses é o seu caso?`,
    tags: ['nortechip', 'cancelamento', 'retenção'],
  },
];

/** Scripts genéricos da primeira biblioteca de Telefonia Móvel, trocados pelos do NorteChip quando ninguém os editou. */
export const OLD_MOBILE_TITLES = [
  'Portabilidade: mantendo o mesmo número',
  'Plano mais barato da concorrência',
  'Vou pensar: criar urgência real',
  'Recarga atrasada: lembrete amigável',
  'Boas-vindas ao novo cliente',
  'Não quero fidelidade',
];
