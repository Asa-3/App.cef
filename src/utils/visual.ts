import { normalizeText } from './format';

const TINTS = [
  'var(--tint-blue)',
  'var(--tint-yellow)',
  'var(--tint-green)',
  'var(--tint-orange)',
  'var(--tint-purple)',
  'var(--tint-pink)',
];

/** Cor pastel fixa para um nome (a mesma pessoa ou setor sempre com a mesma cor). */
export function tintFor(name: string): string {
  const hash = [...name].reduce((acc, char) => acc + char.charCodeAt(0), 0);
  return TINTS[hash % TINTS.length];
}

const DEPARTMENT_ICONS: Array<[RegExp, string]> = [
  [/\b(ti|tecnologia|sistemas|dev|engenharia|dados)\b/, '💻'],
  [/\b(rh|recursos humanos|pessoas|gente)\b/, '🤝'],
  [/(financ|contab|fiscal|tesour)/, '💰'],
  [/(logist|expedi|estoque|armaz|transporte|frota)/, '🚚'],
  [/(venda|comercial|negocio)/, '🛒'],
  [/(marketing|comunica|midia|design)/, '📣'],
  [/(atendimento|suporte|sac|cliente)/, '🎧'],
  [/(juridic|legal|compliance)/, '⚖️'],
  [/(operac|produc|manuten|qualidade)/, '⚙️'],
  [/(compra|suprimento)/, '📦'],
  [/(diretoria|gestao|administra)/, '📊'],
  [/(seguranca|patrimonial)/, '🛡️'],
];

/** Ícone para um setor, pelo nome (ex.: "Logística" → 🚚). */
export function departmentIcon(department: string): string {
  const name = normalizeText(department);
  return DEPARTMENT_ICONS.find(([pattern]) => pattern.test(name))?.[1] ?? '🏢';
}
