/**
 * Catálogo fixo: tipos de script, objeções iniciais e variáveis.
 * As palavras-chave entram na busca: quem digita "cancelar" acha os scripts de Retenção,
 * quem digita "caro" acha os que rebatem a objeção de preço.
 */
export const CATEGORIES = [
  { key: 'venda', label: 'Venda', keywords: 'vender venda vendas comprar compra contratar oferta fechamento fechar proposta plano' },
  { key: 'followup', label: 'Follow-up', keywords: 'follow up followup retorno retomar acompanhamento lembrete recontato reativar' },
  { key: 'negociacao', label: 'Negociação', keywords: 'negociar negociacao desconto condicao condicoes parcelamento parcelar acordo contraproposta' },
  { key: 'retencao', label: 'Retenção', keywords: 'cancelar cancelamento cancela sair desistir encerrar rescindir retencao reter churn' },
  { key: 'cobranca', label: 'Cobrança', keywords: 'cobranca cobrar atraso atrasado debito boleto pagamento pagar inadimplencia fatura divida' },
  { key: 'suporte', label: 'Suporte', keywords: 'suporte problema tecnico defeito reclamacao instavel lento chamado visita' },
  { key: 'posvenda', label: 'Pós-venda', keywords: 'pos venda posvenda boas vindas onboarding indicacao indicar satisfacao pesquisa avaliacao fidelizar' },
] as const;

/** Objeções que entram no banco novo. Depois cada empresa cria as suas em Configurações. */
export const SEED_OBJECTIONS = [
  { key: 'caro', label: 'Está caro', keywords: 'caro preco valor alto desconto barato salgado' },
  { key: 'pensar', label: 'Vou pensar', keywords: 'pensar depois analisar volto retorno decidir' },
  { key: 'cancelar', label: 'Quero cancelar', keywords: 'cancelar cancelamento sair encerrar desistir' },
  { key: 'concorrente', label: 'O concorrente é mais barato', keywords: 'concorrente concorrencia outra empresa operadora loja oferta melhor' },
  { key: 'sem_dinheiro', label: 'Estou sem dinheiro', keywords: 'dinheiro apertado desempregado grana sem condicao' },
  { key: 'consultar', label: 'Preciso consultar alguém', keywords: 'esposa marido socio familia conversar consultar decidir junto' },
  { key: 'sem_tempo', label: 'Não tenho tempo', keywords: 'tempo corrido ocupado agora nao posso' },
  { key: 'ja_tenho', label: 'Já tenho / não preciso', keywords: 'ja tenho nao preciso satisfeito fornecedor atual' },
  { key: 'desconfianca', label: 'Não confio', keywords: 'confianca confio medo golpe receio garantia seguranca' },
  { key: 'insatisfeito', label: 'O serviço está ruim', keywords: 'ruim pessimo lento cai caindo instavel reclamar insatisfeito problema' },
  { key: 'sumiu', label: 'Cliente não responde', keywords: 'sumiu nao responde silencio vacuo visualizou' },
  { key: 'fidelidade', label: 'Não quero fidelidade', keywords: 'fidelidade multa contrato prazo carencia' },
  { key: 'cobertura', label: 'O sinal não pega aqui', keywords: 'sinal cobertura pega rede area 4g 5g vivo antena' },
  { key: 'desconto', label: 'Faz um desconto?', keywords: 'desconto abatimento mais barato reduzir promocao linhas quantidade' },
  { key: 'instalacao', label: 'Não quero pagar instalação', keywords: 'instalacao taxa adesao gratis tecnico visita' },
];

/**
 * Variáveis do OmniNort (as mesmas de server/src/services/templateVars.ts do Omni).
 * Escritas assim no script, o Omni troca pelos dados da conversa e do IXC na hora do envio.
 * `auto`: o ScriptMaster já preenche sozinho (atendente logado, data e hora de agora).
 */
export const OMNI_VARS = [
  { key: 'contato.nome', label: 'Primeiro nome', example: 'Joelma', group: 'Contato' },
  { key: 'contato.nome_completo', label: 'Nome completo', example: 'Joelma de Moura Leite', group: 'Contato' },
  { key: 'contato.telefone', label: 'Telefone', example: '+55 91 98812-4471', group: 'Contato' },
  { key: 'cliente.nome', label: 'Primeiro nome no IXC', example: 'Joelma', group: 'Cliente IXC' },
  { key: 'cliente.nome_completo', label: 'Nome completo no IXC', example: 'Joelma de Moura Leite', group: 'Cliente IXC' },
  { key: 'cliente.documento', label: 'CPF/CNPJ', example: '123.456.789-00', group: 'Cliente IXC' },
  { key: 'cliente.endereco', label: 'Endereço completo', example: 'Rua das Flores, 120 - Centro, CEP 68500-000', group: 'Cliente IXC' },
  { key: 'cliente.bairro', label: 'Bairro', example: 'Centro', group: 'Cliente IXC' },
  { key: 'cliente.cep', label: 'CEP', example: '68500-000', group: 'Cliente IXC' },
  { key: 'cliente.email', label: 'E-mail', example: 'joelma@email.com', group: 'Cliente IXC' },
  { key: 'cliente.plano', label: 'Plano / contrato', example: 'Fibra 500 Mega', group: 'Cliente IXC' },
  { key: 'cliente.vencimento', label: 'Vencimento da fatura em aberto', example: '10/12/2026', group: 'Cliente IXC' },
  { key: 'cliente.valor_fatura', label: 'Valor da fatura em aberto', example: 'R$ 99,90', group: 'Cliente IXC' },
  { key: 'saudacao', label: 'Bom dia / Boa tarde / Boa noite', example: 'Boa tarde', group: 'Atendimento', auto: true },
  { key: 'atendente', label: 'Seu primeiro nome', example: 'Victor', group: 'Atendimento', auto: true },
  { key: 'atendente.nome_completo', label: 'Seu nome completo', example: 'Victor Souza', group: 'Atendimento', auto: true },
  { key: 'protocolo', label: 'Protocolo', example: 'NT20260000123', group: 'Atendimento' },
  { key: 'departamento', label: 'Departamento', example: 'Suporte', group: 'Atendimento' },
  { key: 'data', label: 'Data de hoje', example: '07/11/2026', group: 'Atendimento', auto: true },
  { key: 'hora', label: 'Hora atual', example: '14:30', group: 'Atendimento', auto: true },
];

/** Variáveis do próprio ScriptMaster, preenchidas pelas Configurações. */
export const LOCAL_VARS = [{ key: 'empresa', label: 'Nome da empresa', example: 'Norte Telecom', group: 'ScriptMaster', auto: true }];

export const ROLES = [
  { key: 'admin', label: 'Administrador', description: 'Tudo, inclusive usuários e configurações' },
  { key: 'supervisor', label: 'Supervisor', description: 'Cria e edita scripts, segmentos e objeções' },
  { key: 'agent', label: 'Atendente', description: 'Consulta, personaliza e copia scripts' },
] as const;
export type Role = (typeof ROLES)[number]['key'];
export const isRole = (v: unknown): v is Role => ROLES.some((r) => r.key === v);

export type CategoryKey = (typeof CATEGORIES)[number]['key'];
export const isCategory = (v: unknown): v is CategoryKey => CATEGORIES.some((c) => c.key === v);

/** Ícones que a tela sabe desenhar para os segmentos. */
export const SEGMENT_ICONS = ['wifi', 'phone', 'car', 'heart', 'home', 'book', 'bag', 'briefcase', 'tool', 'star'] as const;
export const SEGMENT_COLORS = ['navy', 'green', 'blue', 'red', 'orange', 'purple', 'teal', 'pink'] as const;
