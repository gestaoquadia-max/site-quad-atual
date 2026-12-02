// Conteúdo editorial do novo visual (entrega da designer, out/2026): banners da Home, modalidades das turmas,
// planos das Mentorias e produtos da Loja. Fica aqui até existir um painel ou CMS com os mesmos campos.
// `exemplo: true` = registro ilustrativo, que aparece no site com o selo "Exemplo ilustrativo".

import type { Combinacao, GrupoDeEscolha } from "./escolhaDaVariacao";

// ---------- Banners do carrossel da Home ----------
// tipo "danilo": composição institucional feita no próprio site (foto do Danilo + total de aprovados, quando confirmado).
// tipo "imagem": arte da designer. Sem arte ainda (imagem vazia), mostra o título sobre o fundo escuro.
export type Banner = {
  id: string;
  // Nome interno, lido pelos leitores de tela ("Banner 2 de 3: Mentorias do Quad").
  nome: string;
  publicado: boolean;
  ordem: number;
  tipo: "danilo" | "imagem";
  // Tamanhos: desktop 1920×800, celular 1080×1350 (guia de banners da designer).
  imagem?: { desktop: string; celular: string };
  alt?: string;
  // object-position da arte, ex.: "70% 50%".
  posicao?: { desktop: string; celular: string };
  // Película escura atrás do texto, para leitura sobre a arte.
  escurecer?: boolean;
  titulo?: string;
  descricao?: string;
  // true quando a arte já traz o texto.
  ocultarTexto?: boolean;
  botao: { texto: string; link: string; cor?: string; corTexto?: string };
};

export const banners: Banner[] = [
  {
    id: "institucional-danilo",
    nome: "Institucional — Danilo Moura",
    publicado: true,
    ordem: 1,
    tipo: "danilo",
    alt: "Quad Concursos",
    botao: { texto: "Clique aqui para acessar", link: "/turmas" },
  },
  {
    id: "mentoria-quad",
    nome: "Mentorias do Quad",
    publicado: true,
    ordem: 2,
    tipo: "imagem",
    imagem: { desktop: "", celular: "" },
    alt: "Mentorias do Quad",
    posicao: { desktop: "70% 50%", celular: "50% 25%" },
    escurecer: true,
    titulo: "Mentorias do Quad",
    descricao: "Aulas gravadas, cronograma personalizado e análise de desempenho, de onde você estiver.",
    botao: { texto: "Clique aqui para acessar", link: "/mentorias", cor: "#8E1B2E" },
  },
  {
    id: "turmas-presenciais",
    nome: "Turmas presenciais",
    publicado: true,
    ordem: 3,
    tipo: "imagem",
    imagem: { desktop: "", celular: "" },
    alt: "Turmas presenciais do Quad Concursos",
    posicao: { desktop: "70% 50%", celular: "50% 25%" },
    escurecer: true,
    titulo: "Turmas presenciais",
    descricao: "RONDESP, PATAMO e BOPE em Feira de Santana, no nível que você precisa.",
    botao: { texto: "Clique aqui para acessar", link: "/turmas" },
  },
];

export function bannersPublicados() {
  return banners.filter((b) => b.publicado).sort((a, b) => a.ordem - b.ordem);
}

// ---------- Modalidades das turmas presenciais ----------
// Os textos de cada nível (perfil, método). O nível de cada turma vem da API, em `modalidade` (lib/vitrine.ts).
export type Modalidade = {
  id: "rondesp" | "patamo" | "bope";
  nome: string;
  nivel: string;
  perfil: string;
  metodo: string;
  // Peso da teoria no método (o resto é resolução de questões), em %.
  teoria: number;
};

export const modalidades: Modalidade[] = [
  {
    id: "rondesp",
    nome: "RONDESP",
    nivel: "Base teórica",
    perfil: "Indicada para alunos que precisam construir ou fortalecer a base de conhecimento.",
    metodo: "O foco principal é a explicação da teoria, com resolução de questões para fixação.",
    teoria: 75,
  },
  {
    id: "patamo",
    nome: "PATAMO",
    nivel: "Intermediário",
    perfil: "Indicada para alunos que já possuem algum conhecimento, mas ainda precisam consolidar os conteúdos.",
    metodo: "Combina teoria e resolução de questões de forma equilibrada.",
    teoria: 50,
  },
  {
    id: "bope",
    nome: "BOPE",
    nivel: "Avançado",
    perfil: "Indicada para alunos que já possuem uma base de conhecimento e desejam intensificar o treinamento.",
    metodo: "O foco principal é a resolução de questões, revisão e aprimoramento do desempenho.",
    teoria: 25,
  },
];

// ---------- Mentorias do Quad ----------
// A landing própria (mentorias.quadconcursos.com.br) virou a demonstração da Black (02/12/2026): os links do site levam
// à página /mentorias, com a escolha do concurso e o checkout dele.

// A Mentoria de cada concurso e o checkout dela na Tutory (links enviados pelo Quad em 02/12/2026): um plano só, sem
// a Mentoria+ e o Combo, e só estes 5 concursos.
const TUTORY = "https://pay.plataformatutory.com.br/checkout";
export const CONCURSOS_DAS_MENTORIAS: {
  id: string;
  titulo: string;
  subtitulo: string;
  brasao: string;
  checkout: string;
}[] = [
  { id: "sd-pmba", titulo: "Soldado PMBA", subtitulo: "Polícia Militar da Bahia", brasao: "/images/brasoes-concursos/pmba.png", checkout: `${TUTORY}/5566bc3b-8852-4d70-9c0a-0b98001bc64a` },
  { id: "cfo-pmba", titulo: "CFO PMBA", subtitulo: "Curso de Formação de Oficiais", brasao: "/images/brasoes-concursos/cfo.png", checkout: `${TUTORY}/294a5555-bfdb-4917-ae08-558b33c632c2` },
  { id: "sd-bmba", titulo: "Soldado BMBA", subtitulo: "Corpo de Bombeiros Militar", brasao: "/images/brasoes-concursos/bmba.png", checkout: `${TUTORY}/7a58f58e-9a87-494c-9d81-36b38360f0c8` },
  { id: "cfo-bmba", titulo: "CFO BMBA", subtitulo: "Oficiais do Corpo de Bombeiros", brasao: "/images/brasoes-concursos/bmba.png", checkout: `${TUTORY}/b3043934-6abb-4a2f-a9e6-c768343c0a0b` },
  { id: "sd-pmpe", titulo: "Soldado PMPE", subtitulo: "Polícia Militar de Pernambuco", brasao: "/images/brasoes-concursos/pmpe.png", checkout: `${TUTORY}/8ad1b386-89f8-4631-b4ad-269e531acf80` },
];

export const mentorias = [
  {
    nome: "Mentoria",
    duracao: "12 meses de acesso",
    descricao:
      "Uma preparação completa com aulas gravadas, materiais teóricos, cronograma personalizado e análise de desempenho para orientar a evolução do aluno.",
    destaque: false,
    // Insígnia de cada plano (06/11/2026): o caminho da imagem em public/, quando a arte chegar. Sem ela, a marca do Quad.
    insignia: "/images/mentorias-insignias/mentoria.png" as string | null,
    link: "/mentorias#planos",
    recursos: [
      "Aulas gravadas",
      "Materiais teóricos em PDF",
      "Cronograma personalizado na Tutory",
      "Raio-X de desempenho por tópico",
      "Análise da incidência dos assuntos na prova",
      "Materiais exclusivos de redação",
      "Ajustes após a publicação do edital",
      // Os quatro abaixo eram listados só na Mentoria+; o Eduardo Souza confirmou (05/11/2026, no Painel) que estão
      // na Mentoria de 12 meses.
      "Encontros semanais com professores do Quad",
      "Curso Como Estudar",
      "Comunidade Esparta",
      "Relatórios individuais de desempenho",
    ],
  },
];

// ---------- Loja Quad (produtos físicos) ----------
// Os produtos vêm da vitrine de itens da API (tipo OUTROS; lib/vitrine.ts). Aqui ficam o tipo e as categorias.
export type ProdutoDaLoja = {
  // Slug (nome + id), usado no endereço da página.
  id: string;
  idNaApi: string;
  categoria: string;
  nome: string;
  descricao: string | null;
  // null = "A confirmar".
  preco: number | null;
  estoque: number | null;
  imagemUrl: string | null;
  // Até quando se vende (ISO-8601 UTC, da API; recado de 19/11/2026); null = sem prazo marcado.
  vendaAte?: string | null;
  // Os tipos de escolha (Tamanho, Cor…) e as combinações cadastradas, cada uma com o id, o estoque e o preço dela, em
  // reais (lib/escolhaDaVariacao.ts). Sem variação, os dois vazios.
  grupos: GrupoDeEscolha[];
  combinacoes: Combinacao[];
  exemplo?: boolean;
};

export const categoriasDaLoja = [
  { id: "camisas", nome: "Camisas" },
  { id: "canecas", nome: "Canecas" },
  { id: "garrafas", nome: "Garrafas" },
  { id: "outros", nome: "Outros produtos" },
];
