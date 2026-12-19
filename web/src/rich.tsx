import type { ReactNode } from 'react';
import type { User, Variable } from './types';

/** Mesmo formato do Omni: {{contato.nome}}, {{cliente.plano}}, {{valor}}… */
const VAR_RE = /\{\{\s*([\w.]+)\s*\}\}/g;

/** Variáveis do script na ordem em que aparecem, sem repetir. */
export function extractVars(text: string): string[] {
  const out: string[] = [];
  for (const m of text.matchAll(VAR_RE)) if (!out.includes(m[1])) out.push(m[1]);
  return out;
}

/** Catálogo vindo do servidor (variáveis do Omni + do ScriptMaster). */
let VARS = new Map<string, Variable>();
export const setVariables = (list: Variable[]) => (VARS = new Map(list.map((v) => [v.key, v])));
export const varInfo = (k: string) => VARS.get(k);

/** Nomes amigáveis para as variáveis livres, que o atendente preenche na hora. */
const LABELS: Record<string, string> = {
  valor: 'Valor',
  valor_fidelidade: 'Valor com fidelidade',
  velocidade: 'Velocidade',
  prazo: 'Prazo / data',
  cliente_desde: 'Cliente desde',
  horario: 'Horário',
  vencimento: 'Vencimento',
  veiculo: 'Veículo',
  imovel: 'Imóvel',
  curso: 'Curso',
  produto: 'Produto',
  complemento: 'Produto complementar',
  cupom: 'Cupom',
  desconto: 'Desconto',
  bonus: 'Bônus',
  link: 'Link',
  link_avaliacao: 'Link de avaliação',
  profissional: 'Profissional',
  procedimento: 'Procedimento',
  endereco: 'Endereço',
  pix: 'Chave Pix',
  pedido: 'Número do pedido',
  status: 'Status do pedido',
  cidade: 'Cidade',
  parcelas: 'Parcelas',
  progresso: 'Progresso',
  duracao: 'Duração',
  acesso: 'Tempo de acesso',
  referencia: 'Ponto de referência',
  vagas: 'Vagas',
  brinde: 'Brinde',
};
/** Nomes mais claros para o atendente do que os do Omni (que vêm agrupados lá). */
const SHORT: Record<string, string> = {
  saudacao: 'Saudação',
  atendente: 'Seu nome',
  'atendente.nome_completo': 'Seu nome completo',
  empresa: 'Empresa',
  'contato.nome': 'Nome do cliente',
  'contato.nome_completo': 'Nome completo do cliente',
  'contato.telefone': 'Telefone do cliente',
  'cliente.nome': 'Nome no IXC',
  'cliente.nome_completo': 'Nome completo no IXC',
  'cliente.plano': 'Plano (IXC)',
  'cliente.vencimento': 'Vencimento (IXC)',
  'cliente.valor_fatura': 'Valor da fatura (IXC)',
};
export const varLabel = (k: string) => SHORT[k] ?? VARS.get(k)?.label ?? LABELS[k] ?? k.charAt(0).toUpperCase() + k.slice(1).replace(/[_.]/g, ' ');

const first = (s: string) => s.trim().split(/\s+/)[0] ?? '';

/** O que o ScriptMaster já sabe sozinho: quem está logado, a empresa, a data e a hora de agora. */
export function autoValues(me: User, company: string, d = new Date()): Record<string, string> {
  const h = d.getHours();
  return {
    atendente: first(me.name),
    'atendente.nome_completo': me.name.trim(),
    empresa: company,
    saudacao: h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite',
    data: d.toLocaleDateString('pt-BR'),
    hora: d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
  };
}

/** Troca as variáveis que têm valor; as vazias ficam como {{chave}} para o Omni preencher no envio. */
export function fillVars(text: string, values: Record<string, string>) {
  return text.replace(VAR_RE, (all, k: string) => values[k]?.trim() || all);
}

/** Variáveis destacadas: preenchidas em verde, do Omni em azul, livres em cinza. */
function renderVars(text: string, values: Record<string, string>, keyBase: string): ReactNode[] {
  const out: ReactNode[] = [];
  let last = 0;
  let i = 0;
  for (const m of text.matchAll(VAR_RE)) {
    if (m.index! > last) out.push(text.slice(last, m.index));
    const v = values[m[1]]?.trim();
    const omni = VARS.get(m[1])?.source === 'omni';
    out.push(
      <span key={`${keyBase}v${i++}`} className={v ? 'var filled' : omni ? 'var omni' : 'var'} title={v ? undefined : `{{${m[1]}}}`}>
        {v || varLabel(m[1])}
      </span>,
    );
    last = m.index! + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

/** Texto do script com *negrito* e _itálico_ do WhatsApp e as variáveis destacadas. */
export function renderRich(text: string, values: Record<string, string> = {}): ReactNode[] {
  const out: ReactNode[] = [];
  // Como no WhatsApp, só vale nas bordas da palavra: o _ de {{cliente.valor_fatura}} não vira itálico.
  const re = /(?<![\w*])\*([^*\n]+)\*(?![\w*])|(?<![\w{.])_([^_\n]+)_(?![\w}])/g;
  let last = 0;
  let i = 0;
  for (const m of text.matchAll(re)) {
    if (m.index! > last) out.push(...renderVars(text.slice(last, m.index), values, `p${i}`));
    const inner = renderVars(m[1] ?? m[2], values, `f${i}`);
    out.push(m[1] !== undefined ? <strong key={`b${i}`}>{inner}</strong> : <em key={`i${i}`}>{inner}</em>);
    i++;
    last = m.index! + m[0].length;
  }
  if (last < text.length) out.push(...renderVars(text.slice(last), values, `p${i}`));
  return out;
}

export async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
  }
}
