// A escolha da variação por tipo (pedido A-eix-site, 01/12/2026; contrato do A-eix-api). Um produto pode ter até três
// tipos de escolha de nome livre (Tamanho, Cor, Frase…), os "eixos" da API. Cada combinação cadastrada é UMA variação
// da API, com o próprio id, estoque e preço; a que não foi cadastrada não é vendida. O aluno escolhe uma opção por tipo,
// e o site manda o id da combinação. Usado pelo produto da loja e pelo checkout do combo.
//
// Item sem eixos (a API de antes do A-eix-api, ou o item cadastrado sem tipos): um grupo só, com o nome dado por quem
// chama ("Tamanho" na roupa, "Opção" no resto), e cada variação é a combinação de uma opção só. A tela não sabe qual dos
// dois é.

export type GrupoDeEscolha = { nome: string; opcoes: string[] };

export type Combinacao = {
  id: string;
  // O nome que a API manda ("M / Azul"): é ele que vai no id da linha do carrinho, como nas sugestões de venda.
  nome: string;
  // Uma opção por grupo, na ordem dos grupos.
  opcoes: string[];
  // null = sem controle de estoque.
  restantes: number | null;
  // O preço da combinação (o do item mais o acréscimo), na unidade de quem chamou; null = o do produto.
  preco: number | null;
};

// A opção escolhida em cada grupo, na ordem dos grupos (null = nada escolhido).
export type Escolha = (string | null)[];

export type SituacaoDaOpcao = "livre" | "esgotada" | "indisponivel";

type VariacaoDaApi = { id: string; nome: string; restantes: number | null; opcoes?: string[] | null; preco?: number | null };

export const temEstoque = (c: Combinacao) => c.restantes === null || c.restantes > 0;

// Os grupos e as combinações do item. Com eixos, os grupos são os eixos e só entram as variações com uma opção de cada
// eixo; sem eixos, o grupo de nome `nomeSemEixos`, com uma opção por variação. converterPreco: a unidade do preço do
// site (a API manda centavos).
export function gruposECombinacoes(
  eixos: GrupoDeEscolha[] | null | undefined,
  variacoes: VariacaoDaApi[],
  nomeSemEixos: string,
  converterPreco: (centavos: number) => number = (c) => c,
): { grupos: GrupoDeEscolha[]; combinacoes: Combinacao[] } {
  if (variacoes.length === 0) return { grupos: [], combinacoes: [] };
  const preco = (v: VariacaoDaApi) => (v.preco == null ? null : converterPreco(v.preco));
  const comEixos = (eixos ?? []).filter((e) => e.opcoes.length > 0);
  if (comEixos.length > 0) {
    const combinacoes = variacoes
      .filter((v) => v.opcoes?.length === comEixos.length && v.opcoes.every((o, i) => comEixos[i].opcoes.includes(o)))
      .map((v) => ({ id: v.id, nome: v.nome, opcoes: v.opcoes!, restantes: v.restantes, preco: preco(v) }));
    return { grupos: comEixos.map((e) => ({ nome: e.nome, opcoes: e.opcoes })), combinacoes };
  }
  return {
    grupos: [{ nome: nomeSemEixos, opcoes: variacoes.map((v) => v.nome) }],
    combinacoes: variacoes.map((v) => ({ id: v.id, nome: v.nome, opcoes: [v.nome], restantes: v.restantes, preco: preco(v) })),
  };
}

// A combinação da escolha, ou null (escolha incompleta ou combinação não cadastrada).
export function combinacaoDa(escolha: Escolha, combinacoes: Combinacao[]): Combinacao | null {
  return combinacoes.find((c) => c.opcoes.every((o, i) => escolha[i] === o)) ?? null;
}

// O site já chega com uma escolha: a da primeira combinação com estoque, na ordem da API (assim os grupos concordam
// entre si). Sem nenhuma com estoque, nada escolhido.
export function escolhaInicial(grupos: GrupoDeEscolha[], combinacoes: Combinacao[]): Escolha {
  const primeira = combinacoes.find(temEstoque);
  return grupos.map((_, i) => primeira?.opcoes[i] ?? null);
}

// A opção do grupo `grupo` diante do que está escolhido nos OUTROS grupos: livre (alguma combinação com estoque),
// esgotada (só combinações sem estoque; aparece riscada) ou indisponível (nenhuma combinação cadastrada, como a G Azul).
export function situacaoDaOpcao(grupo: number, opcao: string, escolha: Escolha, combinacoes: Combinacao[]): SituacaoDaOpcao {
  const possiveis = combinacoes.filter(
    (c) => c.opcoes[grupo] === opcao && c.opcoes.every((o, i) => i === grupo || escolha[i] == null || escolha[i] === o),
  );
  if (possiveis.length === 0) return "indisponivel";
  return possiveis.some(temEstoque) ? "livre" : "esgotada";
}

// Troca a opção de um grupo. Se a escolha nova não tiver combinação com estoque, os outros grupos vão para a primeira
// combinação com estoque que tenha a opção nova (ou, sem nenhuma, a primeira que a tenha).
export function trocar(escolha: Escolha, grupo: number, opcao: string, combinacoes: Combinacao[]): Escolha {
  const nova = escolha.map((o, i) => (i === grupo ? opcao : o));
  const atual = combinacaoDa(nova, combinacoes);
  if (atual && temEstoque(atual)) return nova;
  const comAOpcao = combinacoes.filter((c) => c.opcoes[grupo] === opcao);
  const outra = comAOpcao.find(temEstoque) ?? comAOpcao[0];
  return outra ? [...outra.opcoes] : nova;
}

// "Tamanho M · Cor Azul": um par por grupo.
export function textoDaEscolha(grupos: GrupoDeEscolha[], escolha: Escolha) {
  return grupos
    .map((g, i) => (escolha[i] ? `${g.nome} ${escolha[i]}` : null))
    .filter(Boolean)
    .join(" · ");
}

// "Tamanho e Cor", "Tamanho, Cor e Frase".
export function nomesDosGrupos(grupos: GrupoDeEscolha[]) {
  const nomes = grupos.map((g) => g.nome);
  return nomes.length <= 1 ? (nomes[0] ?? "") : `${nomes.slice(0, -1).join(", ")} e ${nomes[nomes.length - 1]}`;
}
