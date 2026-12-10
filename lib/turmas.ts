import { precoSemCentavosZerados } from "./format";

// Turma no formato da planilha da coordenação (aba TURMAS), que vai ser igual à tabela do banco:
// CATEGORIA, MODALIDADE, EDIÇÃO, CARGO, CONCURSO, TURNO, DATA DE INÍCIO, DATA DE TÉRMINO, HORA INÍCIO/FIM 01 e 02,
// SALA, VALOR QUADCOINS, VALOR CENTAVOS, QTDE VAGAS QUADCOINS, QTDE VAGAS CENTAVOS, DESCRIÇÃO, IMAGEM, LOTE, SLUG.
// Cada linha é UMA turma, com um turno e o seu próprio número: o banco numera em sequência na série (modalidade +
// concurso), sem repetir o número entre turnos (RONDESP 1 Manhã, RONDESP 2 Noite, RONDESP 3…; decisão de 23/10/2026).
// O site mostra só o lado em reais (valor e vagas em centavos); o lado em Quad Coins é do app.

export type Turno = "MANHA" | "TARDE" | "NOITE" | "INTEGRAL";

export const ORDEM_DOS_TURNOS: Turno[] = ["MANHA", "TARDE", "NOITE", "INTEGRAL"];

export const NOME_DO_TURNO: Record<Turno, string> = { MANHA: "Manhã", TARDE: "Tarde", NOITE: "Noite", INTEGRAL: "Integral" };

export type OfertaDaTurma = {
  // id da atividade na API e endereço da página (cada turno tem o seu)
  id: string;
  slug: string;
  modalidade: string | null; // "RONDESP"
  edicao: number | null; // 2
  cargo: string | null; // "Soldado"
  concurso: string | null; // "PMBA"
  turno: Turno | null;
  inicio: string | null; // "2026-11-19"
  termino: string | null;
  // Os dois blocos de aula do dia (HORA INÍCIO/FIM 01 e 02); o segundo é opcional.
  horarios: { inicio: string; fim: string }[];
  precoEmCentavos: number | null;
  // De graça: matrícula direta (POST /api/matriculas/eu), sem carrinho.
  gratuita: boolean;
  // Vagas do lado em reais (QTDE VAGAS CENTAVOS); null = sem limite.
  vagas: { total: number; ocupadas: number } | null;
  descricao: string | null;
  imagemUrl: string | null;
  lote: string | null; // o rótulo da API ("2º lote", "Lote final"), só quando a oferta tem mais de um lote
  // Preço promocional: o preço cheio é o do ÚLTIMO lote. Só vem preenchido quando o lote atual é mais barato.
  precoCheioEmCentavos: number | null;
  // Quantas vagas ainda saem no preço atual, antes de virar o lote; só antes do último lote.
  restantesNoLote: number | null;
  // O lote em vigor, quando a oferta tem mais de um: a barra de vagas se divide por lote.
  loteAtual: { ordem: number; total: number; quantidade: number; restantes: number } | null;
  // Todos os lotes, em ordem, quando há mais de um: restantes = vagas que ainda saem naquele preço.
  lotes: { rotulo: string; precoEmCentavos: number; quantidade: number; situacao: "ESGOTADO" | "VIGENTE" | "FUTURO"; restantes: number }[] | null;
  // Nome que a API usa hoje, para quando a modalidade não pôde ser lida
  nomeOriginal: string;
};

export type TurmaComTurnos = {
  // "RONDESP 2"
  nome: string;
  modalidade: string | null;
  edicao: number | null;
  cargo: string | null;
  concurso: string | null;
  ofertas: OfertaDaTurma[];
};

// O nome cadastrado sem o que o site já mostra à parte: a palavra "TURMA" do começo, o turno ("[T]") e a data, entre
// parênteses ou solta no fim ("(09/11)", "16/11"): o site põe a data de início. "TURMA MISSÃO 1º PASSO [T] (09/11)" e
// "MISSÃO 1º PASSO 16/11" → "MISSÃO 1º PASSO". Se sobrar nada, fica o nome como veio.
export function nomeLimpoDaTurma(nome: string) {
  const limpo = nome
    .replace(/\[[^\]]*\]|\([^)]*\)/g, " ")
    .replace(/\s+\d{1,2}\/\d{1,2}(\/\d{2,4})?\s*$/, " ")
    .replace(/^\s*turma\b\s*[-–—]?\s*/i, "")
    .replace(/\s*[-–—]\s*$/, "")
    .replace(/\s+/g, " ")
    .trim();
  return limpo || nome.trim();
}

// O nome da turma (decisão de 09/11/2026: o dia de início diz mais ao aluno que o número da turma):
// - com modalidade: MODALIDADE + dia de início ("BOPE 09/11"); sem a data, MODALIDADE + EDIÇÃO ("RONDESP 2");
// - sem modalidade: o nome cadastrado, limpo, + dia de início ("MISSÃO 1º PASSO 16/11").
// Nomes cadastrados de forma diferente do nome oficial do curso (12/11/2026, pedido do usuário: a isolada se chama
// "Dupla de Dois", e o cadastro diz "DUPLA DOIS"). O certo é corrigir também no cadastro.
const NOME_CORRIGIDO: [RegExp, string][] = [[/\bDUPLA\s+DOIS\b/gi, "DUPLA DE DOIS"]];
const corrigirNome = (nome: string) => NOME_CORRIGIDO.reduce((n, [de, para]) => n.replace(de, para), nome);

export function nomeDaTurma(o: Pick<OfertaDaTurma, "modalidade" | "edicao" | "inicio" | "nomeOriginal">) {
  // "2026-11-09" → "09/11"
  const partes = o.inicio?.match(/^\d{4}-(\d{2})-(\d{2})/);
  const dia = partes ? `${partes[2]}/${partes[1]}` : null;
  if (!o.modalidade) {
    const nome = corrigirNome(nomeLimpoDaTurma(o.nomeOriginal));
    return dia ? `${nome} ${dia}` : nome;
  }
  const modalidade = corrigirNome(o.modalidade);
  if (dia) return `${modalidade} ${dia}`;
  return o.edicao ? `${modalidade} ${o.edicao}` : modalidade;
}

// Níveis de preparação da PMBA (Soldado e CFO). Fora da PMBA (PCBA, Bombeiros, outros estados) a MODALIDADE é um
// nome livre ("INVESTIGADOR") e não há níveis: é uma turma por concurso.
export const NIVEIS_DA_PMBA = ["RONDESP", "PATAMO", "BOPE"] as const;

export function ehNivelDaPmba(modalidade: string | null): boolean {
  return !!modalidade && (NIVEIS_DA_PMBA as readonly string[]).includes(modalidade.toUpperCase());
}

const TURNO_PELO_NOME: Record<string, Turno> = { MANHA: "MANHA", TARDE: "TARDE", NOITE: "NOITE", INTEGRAL: "INTEGRAL" };

// Enquanto o banco não tem as colunas da planilha, elas saem do nome cadastrado, no padrão
// "MODALIDADE EDIÇÃO - CARGO CONCURSO - TURNO" (ex.: "RONDESP 2 - SD PMBA - Manhã", "INVESTIGADOR 1 - IPC PCBA - Noite").
// Nome fora do padrão (sem " - ") devolve null, e quem chama usa as deduções antigas.
export function lerNomeDaTurma(nome: string) {
  const partes = nome.split(/\s+[-–—]\s+/).map((p) => p.trim()).filter(Boolean);
  if (partes.length < 2) return null;
  const primeira = partes[0].match(/^(.*?)\s*(\d+)?$/);
  const modalidade = primeira?.[1]?.trim().toUpperCase() || null;
  const edicao = primeira?.[2] ? Number(primeira[2]) : null;
  const palavras = partes[1].split(/\s+/);
  // O concurso é uma sigla de letras ("PMBA", "PCBA"). Fora disso o nome não segue o padrão ("DUPLA DOIS - PARTE 19"
  // daria o concurso "19", e a turma viraria um concurso na escolha de /turmas): fica sem cargo e sem concurso, e a
  // turma aparece em "Todos os concursos".
  const ultima = palavras.length ? palavras[palavras.length - 1].toUpperCase() : "";
  const temConcurso = /^[A-Z]{2,6}$/.test(ultima);
  const concurso = temConcurso ? ultima : null;
  const cargo = temConcurso && palavras.length > 1 ? palavras.slice(0, -1).join(" ") : null;
  const turnoTexto = partes[2]
    ?.normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toUpperCase();
  return { modalidade, edicao, cargo, concurso, turno: (turnoTexto && TURNO_PELO_NOME[turnoTexto]) || null };
}

// Insígnias fixas dos níveis da PMBA (09/11/2026: antes vinham só da API, e a modalidade sem turma com imagem ficava
// com a marca do Quad). RONDESP e BOPE copiadas das imagens cadastradas nas turmas; PATAMO enviada pelo Quad.
const INSIGNIA_FIXA: Record<string, string> = {
  rondesp: "/images/turmas-insignias/rondesp.webp",
  patamo: "/images/turmas-insignias/patamo.webp",
  bope: "/images/turmas-insignias/bope.webp",
};

// A insígnia fixa de um nível da PMBA (BOPE, PATAMO, RONDESP); null fora deles. É também a de cada turma do nível
// (lib/vitrine.ts), no lugar da imagem cadastrada nela; antes a SD PATAMO 18/01, sem imagem, saía com a marca do Quad.
export function insigniaFixaDoNivel(nivel: string | null | undefined): string | null {
  return (nivel && INSIGNIA_FIXA[nivel]) || null;
}

// Insígnia de uma MODALIDADE: a fixa (acima) ou, sem ela, a imagem cadastrada na API numa turma da modalidade (a API
// não tem imagem por modalidade, e a imagem de cada turma é a insígnia). Sem nenhuma, null: a marca do Quad.
export function insigniaDaModalidade(turmas: { modalidadeId: string; insignia: string | null }[] | null, id: string): string | null {
  return INSIGNIA_FIXA[id] ?? turmas?.find((t) => t.modalidadeId === id && t.insignia)?.insignia ?? null;
}

// Abreviações de cargo usadas no selo ("SD • PMBA"). Cargo fora da lista aparece como cadastrado.
const SIGLA_DO_CARGO: Record<string, string> = { SOLDADO: "SD" };

// "Soldado" + "PMBA" → "SD • PMBA"; sem os dois → "Todos os concursos".
export function seloDoCargoEConcurso(cargo: string | null, concurso: string | null) {
  const partes = [cargo && (SIGLA_DO_CARGO[cargo.toUpperCase()] ?? cargo.toUpperCase()), concurso?.toUpperCase()].filter(Boolean);
  return partes.length ? partes.join(" • ") : "Todos os concursos";
}

export function juntarTurnos(ofertas: OfertaDaTurma[]): TurmaComTurnos {
  const ordenadas = [...ofertas].sort((a, b) => ORDEM_DOS_TURNOS.indexOf(a.turno ?? "INTEGRAL") - ORDEM_DOS_TURNOS.indexOf(b.turno ?? "INTEGRAL"));
  const primeira = ordenadas[0];
  return {
    nome: nomeDaTurma(primeira),
    modalidade: primeira.modalidade,
    edicao: primeira.edicao,
    cargo: primeira.cargo,
    concurso: primeira.concurso,
    ofertas: ordenadas,
  };
}

// "19:00:00" → "19h"; "20:30" → "20h30"
export function hora(texto: string) {
  const [h, m] = texto.split(":");
  return m && m !== "00" ? `${Number(h)}h${m}` : `${Number(h)}h`;
}

// "19h às 22h" (dois blocos de aula: 19h às 20h30 e 20h40 às 22h)
export function horarioDoDia(horarios: OfertaDaTurma["horarios"]) {
  // Do início do 1º bloco ao fim do último (HORA INÍCIO 01 → HORA FIM 02): "8h às 11h", sem o intervalo do meio.
  if (horarios.length === 0) return "";
  return `${hora(horarios[0].inicio)} às ${hora(horarios[horarios.length - 1].fim)}`;
}

export function precoCheioDaOferta(o: OfertaDaTurma) {
  return o.precoCheioEmCentavos === null ? null : precoSemCentavosZerados(o.precoCheioEmCentavos / 100);
}

export function precoDaOferta(o: OfertaDaTurma) {
  if (o.gratuita) return "Gratuito";
  return o.precoEmCentavos === null ? null : precoSemCentavosZerados(o.precoEmCentavos / 100);
}

// "FINAL" → "Lote final"; "2" → "2º lote"
export function textoDoLote(lote: string | null) {
  if (!lote) return null;
  // O rótulo da API já vem pronto ("Lote final", "2º lote").
  if (/lote/i.test(lote)) return lote;
  if (/^\d+$/.test(lote)) return `${lote}º lote`;
  if (/^[uú]nico$/i.test(lote)) return "Lote único";
  return `Lote ${lote.toLowerCase()}`;
}

export function esgotada(o: OfertaDaTurma) {
  return o.vagas !== null && o.vagas.ocupadas >= o.vagas.total;
}
