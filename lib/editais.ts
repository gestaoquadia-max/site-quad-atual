import type { Produto } from "./data";

// Os editais verticalizados gratuitos (cadastrados no Painel em 21/12/2026). No Painel o material digital não tem
// variação, então cada cargo é um material, com o nome "EDITAL VERTICALIZADO PCBA 2026 · DELEGADO"; no site eles se
// juntam por concurso (o que vem antes do " · ") e cada cargo leva à página dele, onde o pedido sai por R$ 0.
// Desde 22/12/2026 ficam na página própria (/editais), com busca e filtros; em /produtos, só a faixa que leva a ela.

export type TipoDeEdital = "civil" | "militar" | "bombeiros" | "federal" | "outros";

export type ConcursoDoEdital = {
  titulo: string;
  orgao: string | null;
  tipo: TipoDeEdital;
  // O estado do concurso ("Bahia"), ou "Federais" (PF, PRF) e "Outros" (sem estado reconhecido). Desde 22/12/2026 a
  // página /editais abre pelos estados, para não crescer um cartão a cada edital novo.
  estado: string;
  uf: string;
  // O brasão do órgão, em public/images/brasoes-dos-orgaos, com fundo transparente (desde 22/12/2026); null quando ainda não há.
  brasao: string | null;
  cargos: { cargo: string; slug: string; aVenda: boolean }[];
};

export const TIPOS_DE_EDITAL: { valor: TipoDeEdital | "todos"; rotulo: string }[] = [
  { valor: "todos", rotulo: "Todos" },
  { valor: "civil", rotulo: "Polícia Civil" },
  { valor: "militar", rotulo: "Polícia Militar" },
  { valor: "bombeiros", rotulo: "Bombeiros" },
  { valor: "federal", rotulo: "Federais" },
  { valor: "outros", rotulo: "Outros" },
];

const PREFIXO = /^edital verticalizado\s+/i;

// Os órgãos com brasão em public/images/brasoes-dos-orgaos/<sigla>.webp, todos da Wikipédia/Wikimedia Commons, planos e
// com o fundo tirado. Os brasões prateados/dourados do site (Turmas, Simulados, Black) ficam só naquelas partes: pedido
// de 23/12/2026. Órgão novo sem brasão aqui entra no cartão sem ele.
const ORGAOS_COM_BRASAO = new Set("apm-ba bmrs cbmba cbmce cbmgo cbmmg cbmms cbmpa cbmpe cbmpr cbmrs cbmsc cbmto pcal pcba pcce pcdf pcgo pcma pcmg pcpa pcpb pcpe pcpr pcrj pcrn pcsc pcse pcsp pf pmac pmal pmam pmap pmba pmce pmdf pmes pmesp pmgo pmma pmmg pmms pmmt pmpa pmpb pmpe pmpi pmpr pmrj pmrn pmro pmrr pmsc pmse pmto prf".split(" "));

// "PCMG 2024" → "/images/brasoes-dos-orgaos/pcmg.webp"; "PGE-BA 2026" → null (sem brasão). O concurso da PM só de
// Oficial (CFO) leva o brasão da Academia de Polícia Militar do estado ("apm-ba"), quando houver (pedido de 23/12/2026).
function brasaoDo(titulo: string, tipo: TipoDeEdital, uf: string, cargos: { cargo: string }[]): string | null {
  const soOficial = tipo === "militar" && cargos.length > 0 && cargos.every((c) => /oficial|cfo/i.test(c.cargo));
  const apm = `apm-${uf.toLowerCase()}`;
  if (soOficial && ORGAOS_COM_BRASAO.has(apm)) return `/images/brasoes-dos-orgaos/${apm}.webp`;
  const sigla = titulo.replace(/\s+\d{4}$/, "").trim().toLowerCase();
  return ORGAOS_COM_BRASAO.has(sigla) ? `/images/brasoes-dos-orgaos/${sigla}.webp` : null;
}

const ESTADOS: [uf: string, nome: string][] = [
  ["AC", "Acre"], ["AL", "Alagoas"], ["AP", "Amapá"], ["AM", "Amazonas"], ["BA", "Bahia"], ["CE", "Ceará"],
  ["DF", "Distrito Federal"], ["ES", "Espírito Santo"], ["GO", "Goiás"], ["MA", "Maranhão"], ["MT", "Mato Grosso"],
  ["MS", "Mato Grosso do Sul"], ["MG", "Minas Gerais"], ["PA", "Pará"], ["PB", "Paraíba"], ["PR", "Paraná"],
  ["PE", "Pernambuco"], ["PI", "Piauí"], ["RJ", "Rio de Janeiro"], ["RN", "Rio Grande do Norte"],
  ["RS", "Rio Grande do Sul"], ["RO", "Rondônia"], ["RR", "Roraima"], ["SC", "Santa Catarina"], ["SP", "São Paulo"],
  ["SE", "Sergipe"], ["TO", "Tocantins"],
];
export const FEDERAIS = "Federais";
export const OUTROS = "Outros";

// Pelo órgão por extenso ("Polícia Civil do Rio Grande do Norte"): o nome mais longo que aparecer nele, para "Mato
// Grosso do Sul" não virar "Mato Grosso". Sem ele, pela sigla no fim do título ("SEJUC-SE 2018", "PCBA 2026").
function estadoDo(titulo: string, orgao: string | null, tipo: TipoDeEdital): { estado: string; uf: string } {
  const texto = (orgao ?? "").toLowerCase();
  const peloOrgao = [...ESTADOS].sort((a, b) => b[1].length - a[1].length).find(([, nome]) => texto.includes(nome.toLowerCase()));
  if (peloOrgao) return { uf: peloOrgao[0], estado: peloOrgao[1] };
  if (tipo === "federal") return { uf: "BR", estado: FEDERAIS };
  const sigla = titulo.match(/([A-Z]{2})\s+\d{4}$/)?.[1];
  const pelaSigla = ESTADOS.find(([uf]) => uf === sigla);
  return pelaSigla ? { uf: pelaSigla[0], estado: pelaSigla[1] } : { uf: "—", estado: OUTROS };
}

// Pelo órgão por extenso, que vem na descrição ("Polícia Civil da Bahia"); sem ele, pela sigla do título ("PCBA 2026").
function tipoDo(titulo: string, orgao: string | null): TipoDeEdital {
  const texto = (orgao ?? "").toLowerCase();
  if (texto.includes("bombeiro") || /^CBM/i.test(titulo)) return "bombeiros";
  // Antes de "federal": a Polícia Civil do Distrito Federal é Polícia Civil.
  if (texto.includes("polícia civil") || /^PC/i.test(titulo)) return "civil";
  if (texto.includes("polícia militar") || /^PM/i.test(titulo)) return "militar";
  // "Nacional": a ANPD (Autoridade Nacional de Proteção de Dados) vai para Federais, não para Outros (23/12/2026).
  if (texto.includes("federal") || texto.includes("nacional") || /^(PF|PRF)\b/i.test(titulo)) return "federal";
  return "outros";
}

export function editaisPorConcurso(produtos: Produto[]): ConcursoDoEdital[] {
  const grupos = new Map<string, ConcursoDoEdital>();
  for (const p of produtos) {
    const [antes, depois] = p.nome.split(" · ");
    const titulo = antes.replace(PREFIXO, "").trim() || p.nome;
    // "Edital verticalizado gratuito — Polícia Civil da Bahia, EDITAL SAEB Nº 02/2026. Cargo: …" → "Polícia Civil da Bahia".
    const orgao = p.desc.match(/—\s*([^,]+),/)?.[1]?.trim() ?? null;
    const oferta = p.ofertas?.digital;
    const tipo = tipoDo(titulo, orgao);
    const grupo = grupos.get(titulo) ?? { titulo, orgao, tipo, ...estadoDo(titulo, orgao, tipo), brasao: null, cargos: [] };
    grupo.cargos.push({ cargo: depois?.trim() || "Edital completo", slug: p.slug, aVenda: !!oferta && !oferta.esgotado && !oferta.indisponivel });
    grupos.set(titulo, grupo);
  }
  return [...grupos.values()].map((g) => ({
    ...g,
    brasao: brasaoDo(g.titulo, g.tipo, g.uf, g.cargos),
    cargos: g.cargos.sort((a, b) => a.cargo.localeCompare(b.cargo, "pt-BR")),
  }));
}

// "12 concursos · 30 cargos"
export function totalDosEditais(produtos: Produto[]) {
  const concursos = editaisPorConcurso(produtos).length;
  return `${concursos === 1 ? "1 concurso" : `${concursos} concursos`} · ${produtos.length === 1 ? "1 cargo" : `${produtos.length} cargos`}`;
}
