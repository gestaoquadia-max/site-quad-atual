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

// Pelo órgão por extenso, que vem na descrição ("Polícia Civil da Bahia"); sem ele, pela sigla do título ("PCBA 2026").
function tipoDo(titulo: string, orgao: string | null): TipoDeEdital {
  const texto = (orgao ?? "").toLowerCase();
  if (texto.includes("bombeiro") || /^CBM/i.test(titulo)) return "bombeiros";
  // Antes de "federal": a Polícia Civil do Distrito Federal é Polícia Civil.
  if (texto.includes("polícia civil") || /^PC/i.test(titulo)) return "civil";
  if (texto.includes("polícia militar") || /^PM/i.test(titulo)) return "militar";
  if (texto.includes("federal") || /^(PF|PRF)\b/i.test(titulo)) return "federal";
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
    const grupo = grupos.get(titulo) ?? { titulo, orgao, tipo: tipoDo(titulo, orgao), cargos: [] };
    grupo.cargos.push({ cargo: depois?.trim() || "Edital completo", slug: p.slug, aVenda: !!oferta && !oferta.esgotado && !oferta.indisponivel });
    grupos.set(titulo, grupo);
  }
  return [...grupos.values()].map((g) => ({ ...g, cargos: g.cargos.sort((a, b) => a.cargo.localeCompare(b.cargo, "pt-BR")) }));
}

// "12 concursos · 30 cargos"
export function totalDosEditais(produtos: Produto[]) {
  const concursos = editaisPorConcurso(produtos).length;
  return `${concursos === 1 ? "1 concurso" : `${concursos} concursos`} · ${produtos.length === 1 ? "1 cargo" : `${produtos.length} cargos`}`;
}
