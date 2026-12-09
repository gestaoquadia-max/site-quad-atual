export type Turma = {
  slug: string;
  // O id da turma na API: o lote especial do aluno é procurado por ele (lib/especiais.ts).
  idNaApi?: string;
  // Até quando se vende (ISO-8601 UTC, da API; recado de 19/11/2026). Sem ele, sem prazo marcado.
  vendaAte?: string;
  tag: string;
  nome: string;
  desc: string;
  preco: string;
  status: "aberta" | "breve" | "encerrada";
  statusLabel: string;
  // Novo visual (Turmas por modalidade). A API ainda não tem modalidade nem nome do concurso: lib/vitrine.ts deduz
  // pelo nome e pela descrição da turma. Ausente = não deu para saber.
  modalidade?: "rondesp" | "patamo" | "bope";
  // Insígnia da MODALIDADE da turma (toda turma tem uma; null = ainda sem arquivo, o site mostra a marca do Quad).
  insignia: string | null;
  // MODALIDADE da planilha, em qualquer cargo ("RONDESP", "INVESTIGADOR"); id = nome em minúsculas, sem acento.
  // Sem modalidade no cadastro, o nome da turma faz o papel.
  modalidadeNome: string;
  modalidadeId: string;
  // Turma isolada (tipo ISOLADA na API): curta, de um tema só ("DUPLA DOIS"). Em /turmas fica numa seção própria.
  isolada?: boolean;
  // Marcada como Black no cadastro: no período da Black, vai em destaque em /turmas (EscolhaDeModalidade).
  black?: boolean;
  concurso?: string;
  turno?: string;
  // Os blocos de horário de um dia de aula ("8h às 9h30 · 9h40 às 11h").
  horario?: string;
  // Preço cheio (o do último lote), quando o lote atual é promocional: aparece riscado ao lado do preço.
  precoCheio?: string;
  // O número da turma na série (RONDESP 2 → 2) e o início em ISO ("2026-11-19"), para ordenar as listas.
  edicao?: number;
  dataDeInicio?: string;
  // "06/07/2026"
  inicio?: string;
  // Foto da turma cadastrada na API (capa da página da turma).
  imagem?: string;
  detalhe?: {
    lead: string;
    specs: { label: string; valor: string; destaque?: boolean }[];
    // Ausentes quando a turma não tem limite de vagas.
    vagasTotal?: number;
    vagasOcupadas?: number;
    incluso: string[];
  };
};

// Um formato do material: o item da API que o vende (o mesmo nos dois formatos, na API nova), o preço e se dá para
// comprar. `indisponivel`: o digital cadastrado cujo PDF ainda não chegou (a API mostra e não vende).
// estoque: o do impresso (null no digital e sem controle de estoque); é o máximo da quantidade no carrinho.
export type OfertaDoMaterial = { slug: string; idNaApi: string; preco: string; esgotado: boolean; indisponivel?: boolean; estoque?: number | null };

export type Produto = {
  slug: string;
  // Até quando se vende (ISO-8601 UTC, da API; recado de 19/11/2026). Sem ele, sem prazo marcado.
  vendaAte?: string;
  // O id do item na API: é o que o carrinho do servidor reserva (o endereço é o slug).
  idNaApi?: string;
  tag: string;
  nome: string;
  desc: string;
  preco: string;
  // Formatos cadastrados: "digital" (PDF, baixado no site) e/ou "impresso" (retirada no Quad).
  formatos?: ("digital" | "impresso")[];
  // O impresso e o digital, cada um com o preço dele; o aluno escolhe o formato dentro do material (lib/vitrine.ts).
  // Os campos de cima (slug, idNaApi, preco) são os do primeiro formato à venda.
  ofertas?: Partial<Record<"digital" | "impresso", OfertaDoMaterial>>;
  esgotado?: boolean;
  // A imagem cadastrada na API (imagemUrl), quando houver.
  imagem?: string;
  detalhe?: {
    lead: string;
    specs: { label: string; valor: string; destaque?: boolean }[];
    sumario: string[];
  };
};

export type Evento = {
  slug: string;
  // Até quando se vende (ISO-8601 UTC, da API; recado de 19/11/2026). Sem ele, sem prazo marcado.
  vendaAte?: string;
  // A arte cadastrada no evento (imagemUrl da API); sem ela, o fundo com a marca do Quad.
  imagem?: string;
  // O id da atividade na API: é o que o carrinho do servidor reserva (o endereço é o slug).
  idNaApi?: string;
  // Marcado como Black no cadastro: o cartão sai no estilo da Black (components/home/CartaoEvento.tsx).
  black?: boolean;
  tag: string;
  nome: string;
  desc: string;
  preco: string;
  // O preço de antes, riscado na página (o "Preço cheio" do lote no Painel); só quando é maior que o atual.
  precoCheio?: string;
  status: "aberta" | "breve" | "encerrada";
  statusLabel: string;
  // Opções do mesmo evento (14/11/2026, como as da excursão): cadastros com o mesmo nome (sem o " — OPÇÃO" do fim), a
  // mesma data e a mesma hora, como o ingresso individual e o de dupla do Treinão. Cada opção tem a sua página e o seu
  // preço; o seletor liga uma à outra. Só existe com mais de uma opção. `opcao` é o rótulo desta.
  titulo?: string;
  opcao?: string;
  opcoes?: { slug: string; rotulo: string; preco: string; esgotado: boolean }[];
  // Variações do mesmo cadastro (API, 17/11/2026: "Sem camisa", "Com camisa G"), cada uma com o seu preço e, se tiver,
  // o seu teto de vagas (restantes nulo = vale o do evento). Só existe com alguma; aí o aluno precisa escolher uma.
  variacoes?: { id: string; nome: string; preco: string; precoCheio?: string; restantes: number | null; esgotada: boolean }[];
  detalhe?: {
    lead: string;
    sobre: string[];
    specs: { label: string; valor: string; destaque?: boolean }[];
    programacao: { horario: string; titulo: string; desc: string }[];
    incluso: string[];
    local: { nome: string; endereco: string; obs?: string };
    // Data e hora completas (ISO, horário de Brasília), para os buscadores. Na API: `inicio`/`fim` (docs/contrato-api-conteudo.md).
    inicio?: string;
    fim?: string;
    vagasTotal?: number;
    vagasOcupadas?: number;
    // Quem conduz o evento (vitrine da API desde 23/10/2026); href = página do professor.
    professores?: { iniciais: string; nome: string; papel: string; href?: string; fotoUrl?: string }[];
  };
};

export type Aprovado = {
  nome: string;
  concurso: string;
  turma: string;
  ano: string;
  depoimento: string;
  fotoUrl?: string;
  // Depoimento ilustrativo do protótipo: aparece com o selo "Exemplo ilustrativo" até ser trocado por um real, autorizado.
  exemplo?: boolean;
};

export const aprovados: Aprovado[] = [
  {
    nome: "Larissa Nunes",
    concurso: "Soldado PM-BA — 8º lugar geral",
    turma: "Turma CFP 2024.1",
    ano: "2024",
    depoimento:
      "O que fez diferença foi estudar só o que a banca realmente cobra. Os simulados quinzenais foram praticamente a prova em si.",
    exemplo: true,
  },
  {
    nome: "Rafael Andrade",
    concurso: "Soldado PM-BA — Aprovado",
    turma: "Turma CFP 2023.2",
    ano: "2024",
    depoimento:
      "Depois de duas tentativas sozinho, entrei no Quad e em um ciclo só consegui minha aprovação. A rotina estruturada foi essencial.",
    exemplo: true,
  },
  {
    nome: "Camila Torres",
    concurso: "Oficial PM-BA — 3º lugar geral",
    turma: "Turma CFO Intensiva 2023",
    ano: "2024",
    depoimento:
      "A correção individual das discursivas foi o diferencial. Consegui evoluir minha escrita em poucos meses de treino direcionado.",
    exemplo: true,
  },
  {
    nome: "Diego Farias",
    concurso: "PRF — Aprovado",
    turma: "Turma PRF 2023",
    ano: "2023",
    depoimento:
      "Vim de fora de Feira de Santana só pra estudar presencial no Quad. Valeu cada quilômetro rodado nas aulas de sábado.",
    exemplo: true,
  },
  {
    nome: "Beatriz Souza",
    concurso: "Soldado PM-BA — Aprovada",
    turma: "Turma CFP 2023.1",
    ano: "2023",
    depoimento:
      "Comecei do zero em Direito e Português. O acompanhamento próximo dos professores me deu segurança até o dia da prova.",
    exemplo: true,
  },
  {
    nome: "Thiago Almeida",
    concurso: "Soldado PM-BA — 15º lugar geral",
    turma: "Turma CFP 2022.2",
    ano: "2023",
    depoimento:
      "O treinamento físico orientado aos sábados fez toda diferença no TAF. Cheguei preparado tanto na prova teórica quanto na prática.",
    exemplo: true,
  },
];

// Vem da vitrine de professores da API (lib/vitrine.ts). A minibio é a coluna "graduação" do cadastro;
// sem ela, as páginas escondem o texto.
export type Professor = {
  slug: string;
  nome: string;
  // A principal (a primeira do cadastro): vai nos cartões. A página do professor mostra todas, em `materias`.
  materia: string;
  materias: string[];
  bio?: string;
  fotoUrl?: string;
};

export type Post = {
  slug: string;
  titulo: string;
  resumo: string;
  conteudo: string[];
  categoria: string;
  autor: string;
  data: string;
  tempoLeitura: string;
  imagemUrl?: string;
};

export const posts: Post[] = [
  {
    slug: "taf-cfp-soldado-pm-ba-como-funciona",
    titulo: "Como funciona o TAF do CFP Soldado PM-BA",
    resumo: "Entenda as provas do Teste de Aptidão Física, os índices mínimos exigidos e como montar um treino que respeita o seu ponto de partida.",
    categoria: "Preparação física",
    autor: "Danilo Moura",
    data: "10 JUL 2026",
    tempoLeitura: "6 min",
    conteudo: [
      "O Teste de Aptidão Física costuma ser o maior medo de quem nunca teve rotina de treino — e também a parte mais fácil de resolver com antecedência, já que os índices exigidos são conhecidos desde o edital.",
      "No CFP Soldado PM-BA, as provas mais comuns são corrida, flexão de braço, abdominal e barra fixa (para os homens). Cada uma tem um índice mínimo por faixa etária, e reprovar em qualquer uma delas elimina o candidato, independente da nota nas provas teóricas.",
      "O erro mais comum é deixar o treino físico para os últimos dois meses antes da prova. Índices de corrida e barra fixa em especial pedem meses de adaptação progressiva — começar cedo, mesmo que devagar, rende muito mais do que uma reta final intensa.",
      "Nas turmas presenciais do Quad, o treinamento físico orientado aos sábados acompanha o calendário da prova desde o primeiro mês, ajustando a carga conforme o nível de cada aluno.",
    ],
  },
  {
    slug: "edital-prf-2026-o-que-ja-sabemos",
    titulo: "Edital PRF 2026: o que já sabemos até agora",
    resumo: "Um panorama do que já foi sinalizado sobre o próximo concurso da PRF e como já começar a se preparar mesmo antes da publicação oficial.",
    categoria: "Editais",
    autor: "Fernanda Ribeiro",
    data: "02 JUL 2026",
    tempoLeitura: "5 min",
    conteudo: [
      "Mesmo sem edital publicado, já dá para se preparar para o concurso da PRF com base no histórico das últimas edições — a banca costuma manter o mesmo perfil de cobrança em Direito Constitucional, Administrativo e Legislação de Trânsito.",
      "Quem espera o edital sair para começar a estudar geralmente perde os meses mais valiosos de preparação: os primeiros, quando dá para construir base sem a pressão da contagem regressiva.",
      "A recomendação para quem já decidiu prestar PRF é montar uma rotina de revisão das disciplinas de maior peso histórico enquanto acompanha os sinais oficiais de publicação do edital.",
      "A turma PRF do Quad já está com lista de espera aberta e desconto garantido para quem entrar antes da publicação oficial.",
    ],
  },
  {
    slug: "erros-que-reprovam-na-discursiva-do-cfo",
    titulo: "5 erros que reprovam candidatos na discursiva do CFO",
    resumo: "Os problemas mais comuns nas redações e peças discursivas de quem presta o Curso de Formação de Oficiais — e como corrigir cada um deles.",
    categoria: "Redação e discursiva",
    autor: "Rodrigo Aguiar",
    data: "24 JUN 2026",
    tempoLeitura: "7 min",
    conteudo: [
      "Depois de corrigir centenas de discursivas, os mesmos erros aparecem repetidamente — e a boa notícia é que quase todos são fáceis de corrigir com prática dirigida.",
      "1. Fugir do tema proposto ao tentar encaixar um repertório decorado. 2. Não seguir a estrutura esperada pela banca (introdução, desenvolvimento e conclusão bem demarcados). 3. Excesso de opinião pessoal em peças que pedem fundamentação técnica.",
      "4. Desconhecer a legislação específica citada no enunciado — muitos candidatos escrevem bem, mas erram o conteúdo jurídico exigido. 5. Não revisar o texto: erros de concordância e pontuação custam pontos que fariam diferença na classificação final.",
      "Nas turmas de CFO do Quad, cada redação recebe correção individual, apontando exatamente qual desses cinco pontos precisa de mais atenção antes da próxima tentativa.",
    ],
  },
  {
    slug: "direitos-garantias-fundamentais-capitulo-que-mais-cai",
    titulo: "Direitos e Garantias Fundamentais: o capítulo que mais cai na prova",
    resumo: "Por que esse é o capítulo da Constituição mais cobrado nas provas de concursos militares e como estudá-lo sem se perder nos incisos.",
    categoria: "Direito Constitucional",
    autor: "Fernanda Ribeiro",
    data: "15 JUN 2026",
    tempoLeitura: "6 min",
    conteudo: [
      "O artigo 5º da Constituição Federal concentra boa parte das questões de Direito Constitucional em provas de concursos militares — e não é à toa: é o capítulo que mais se conecta com a rotina de quem vai atuar na segurança pública.",
      "O erro mais comum é tentar decorar os mais de 78 incisos do artigo sem entender a lógica por trás deles. A banca raramente cobra o texto literal isolado — geralmente cruza o conteúdo com situações práticas.",
      "A estratégia que funciona é agrupar os incisos por tema (liberdade, igualdade, devido processo legal, direitos de reunião e associação) em vez de estudar em ordem numérica.",
      "Esse é justamente o recorte usado no material de Direito Constitucional do Quad, que separa o capítulo por temas e cruza cada um com as questões mais recentes da banca.",
    ],
  },
  {
    slug: "rotina-de-estudos-trabalhando-integral",
    titulo: "Como organizar sua rotina de estudos trabalhando período integral",
    resumo: "Estratégias práticas para quem tem pouco tempo livre no dia a dia e precisa aproveitar cada hora de estudo disponível.",
    categoria: "Método de estudo",
    autor: "Juliana Prado",
    data: "05 JUN 2026",
    tempoLeitura: "5 min",
    conteudo: [
      "A maior parte de quem presta concurso militar trabalha em período integral — o que torna o planejamento do tempo tão importante quanto o conteúdo estudado.",
      "O primeiro passo é mapear os horários realmente disponíveis na semana, incluindo trechos pequenos como deslocamento e intervalos, e reservar esses momentos para revisão rápida em vez de conteúdo novo.",
      "Estudar poucas disciplinas por dia com profundidade rende mais do que tentar revisar tudo superficialmente — a rotina das turmas presenciais do Quad já é estruturada dessa forma, com uma disciplina principal por aula.",
      "Nos fins de semana, o ideal é reservar um bloco fixo para simulado nos moldes da banca, para treinar não só o conteúdo, mas o tempo de prova.",
    ],
  },
  {
    slug: "por-que-simulados-nos-moldes-da-banca-mudam-tudo",
    titulo: "Simulados: por que fazer nos moldes exatos da banca muda tudo",
    resumo: "A diferença entre resolver questões soltas e enfrentar uma prova completa, no tempo e no formato reais da banca organizadora.",
    categoria: "Método de estudo",
    autor: "Camila Duarte",
    data: "28 MAI 2026",
    tempoLeitura: "4 min",
    conteudo: [
      "Resolver questões soltas por disciplina é importante, mas não substitui a experiência de enfrentar uma prova completa, no tempo e na ordem exatos da banca organizadora.",
      "O simulado nos moldes da banca treina algo que nenhuma lista de questões treina sozinha: o gerenciamento do tempo entre disciplinas e a gestão da ansiedade durante as horas de prova.",
      "Muitos candidatos dominam o conteúdo, mas erram por gestão de tempo — chegam à última disciplina sem tempo para terminar. Isso só se resolve simulando a prova real, várias vezes, antes do dia da prova.",
      "Por isso o Quad organiza simulados abertos periódicos com correção comentada ao vivo — a ideia é que o dia da prova real seja o simulado que o aluno menos vai estranhar.",
    ],
  },
];
