"use client";

import { useEffect, useState } from "react";
import { buscarEstoque, type EstoqueDoItem } from "@/lib/estoque";
import type { ProdutoDaLoja } from "@/lib/conteudo";
import { useCart } from "@/lib/cart";
import BotoesDeCompra from "../BotoesDeCompra";
import { precoSemCentavosZerados } from "@/lib/format";
import { useEspecial } from "@/lib/especiais";
import SeloDoEspecial from "../SeloDoEspecial";
import { LinkParaADescricao } from "@/components/TextoDoProduto";
import PrazoDeVenda from "../PrazoDeVenda";
import SugestoesDoProduto from "../sugestoes/SugestoesDoProduto";
import { combinacaoDa, escolhaInicial, situacaoDaOpcao, temEstoque, textoDaEscolha, trocar, type Combinacao, type Escolha } from "@/lib/escolhaDaVariacao";

const MAXIMO = 20;

// Preço, estoque, variações (um grupo por tipo de escolha: Tamanho, Cor…), quantidade, entrega e "Adicionar ao
// carrinho" do produto da loja. A escolha vai para a combinação cadastrada (lib/escolhaDaVariacao.ts).
// As combinações da página com o estoque de agora (a que a API não mandou fica como estava).
function comEstoqueDeAgora(combinacoes: Combinacao[], e: EstoqueDoItem): Combinacao[] {
  return combinacoes.map((c) => (c.id in e.porVariacao ? { ...c, restantes: e.porVariacao[c.id] } : c));
}

export default function CompraDoProdutoDaLoja({ produto }: { produto: ProdutoDaLoja }) {
  const { addItem, items } = useCart();
  const { idNaApi, grupos, combinacoes: daPagina } = produto;
  const temVariacao = grupos.length > 0;
  // Já chega com a primeira combinação com estoque.
  const [escolha, setEscolha] = useState<Escolha>(() => escolhaInicial(grupos, daPagina));
  const [quantidade, setQuantidade] = useState(1);
  // O estoque de agora, lido da API ao abrir a página (pedido de 02/12/2026): a página pode ter sido gerada minutos
  // antes. Até ele chegar (ou sem resposta), o da página.
  const [agora, setAgora] = useState<EstoqueDoItem | null>(null);
  useEffect(() => {
    if (!idNaApi) return;
    let ativo = true;
    buscarEstoque(idNaApi).then((e) => {
      if (!ativo || !e) return;
      setAgora(e);
      // A combinação marcada esgotou depois que a página foi gerada: vai para a primeira que ainda tem estoque.
      const atualizadas = comEstoqueDeAgora(daPagina, e);
      setEscolha((atual) => {
        const marcada = combinacaoDa(atual, atualizadas);
        return marcada && !temEstoque(marcada) ? escolhaInicial(grupos, atualizadas) : atual;
      });
    });
    return () => {
      ativo = false;
    };
  }, [idNaApi, daPagina, grupos]);
  const combinacoes = agora ? comEstoqueDeAgora(daPagina, agora) : daPagina;
  const estoqueDoProduto = agora ? agora.restantes : produto.estoque;

  const combinacao = temVariacao ? combinacaoDa(escolha, combinacoes) : null;
  const semCombinacao = temVariacao && !combinacao;
  const esgotado =
    (estoqueDoProduto !== null && estoqueDoProduto <= 0) || (temVariacao && !combinacoes.some(temEstoque)) || (!!combinacao && !temEstoque(combinacao));
  // O preço da combinação (com o acréscimo), ou o do produto quando ela não tem.
  const valorDaVitrine = combinacao?.preco ?? produto.preco;
  // O lote especial do aluno logado com direito (lib/especiais.ts), no preço da combinação escolhida.
  const especial = useEspecial(idNaApi ? { tipo: "ITEM", id: idNaApi } : null, combinacao?.id);
  const valor = especial ? especial.precoEmCentavos / 100 : valorDaVitrine;
  const preco = valor === null ? null : precoSemCentavosZerados(valor);
  const riscado = especial && valorDaVitrine !== null && valorDaVitrine * 100 > especial.precoEmCentavos ? precoSemCentavosZerados(valorDaVitrine) : null;
  const estoque =
    estoqueDoProduto === null
      ? { texto: "Disponibilidade a confirmar", classe: "bg-nevoa-clara text-ardosia-escura" }
      : esgotado
        ? { texto: "Esgotado", classe: "bg-[#FFF0D9] text-[#8A4B00]" }
        : { texto: "Em estoque", classe: "bg-[#E3F3EA] text-[#13774A]" };
  const textoDaVariacao = textoDaEscolha(grupos, escolha);
  // O mesmo id que a linha do carrinho usa: o nome da combinação vem da API ("M / Azul"), o mesmo das sugestões de venda.
  const idDaLinha = `loja:${produto.id}${combinacao ? `:${combinacao.nome}` : ""}`;

  // A quantidade não passa do estoque da combinação escolhida (ou do produto, sem variação), descontado o que já está
  // no carrinho (pedido de 02/12/2026). Sem estoque informado pela API, o limite de sempre (MAXIMO).
  const estoqueDaEscolha = temVariacao ? (combinacao?.restantes ?? null) : estoqueDoProduto;
  const noCarrinho = items.find((i) => i.id === idDaLinha)?.quantidade ?? 0;
  const podeAdicionar = Math.min(MAXIMO, estoqueDaEscolha ?? MAXIMO) - noCarrinho;
  const limiteNoCarrinho = !esgotado && !semCombinacao && estoqueDaEscolha !== null && podeAdicionar <= 0;
  // Ao trocar a escolha, a quantidade cai para dentro do novo limite.
  const qtd = Math.max(1, Math.min(quantidade, podeAdicionar));

  function adicionar() {
    if (!preco || esgotado || semCombinacao || limiteNoCarrinho) return;
    addItem(
      {
        id: idDaLinha,
        tipo: "loja",
        nome: produto.nome,
        tag: [textoDaVariacao, "Retirar no Quad"].filter(Boolean).join(" · "),
        preco,
        ...(especial && valorDaVitrine !== null && { precoDaVitrine: precoSemCentavosZerados(valorDaVitrine) }),
        alvo: { itemId: produto.idNaApi, variacaoId: combinacao?.id },
        maximo: estoqueDaEscolha,
      },
      qtd,
    );
    setQuantidade(1);
  }

  return (
    <>
      <div className="flex flex-wrap items-baseline gap-3.5">
        {riscado && <s className="text-[17px] font-semibold text-ardosia">{riscado}</s>}
        <span className="font-display text-[34px] font-extrabold tracking-[-0.03em]">{preco ?? "A confirmar"}</span>
        <span className={`inline-flex h-[26px] items-center whitespace-nowrap rounded-full px-2.5 text-[12.5px] font-semibold ${estoque.classe}`}>{estoque.texto}</span>
      </div>
      {especial && !esgotado && <SeloDoEspecial especial={especial} sobreClaro />}
      {/* No painel de compra, só o link: o texto inteiro fica embaixo, em "Sobre o produto" (app/loja/[id]/page.tsx). */}
      {produto.descricao && <div><LinkParaADescricao className="text-[15px] text-azul-forte hover:text-azul" /></div>}
      {!esgotado && <PrazoDeVenda vendaAte={produto.vendaAte} rotulo="Vendas" className="text-[15px] text-[#3E4A5E]" />}

      {grupos.map((g, i) => (
        <div key={g.nome} role="radiogroup" aria-label={g.nome} className="flex flex-col gap-2.5">
          <span className="font-display text-[14.5px] font-bold">
            {g.nome}
            {escolha[i] && <span className="font-medium text-ardosia"> · {escolha[i]}</span>}
          </span>
          <div className="flex flex-wrap gap-2">
            {g.opcoes.map((o) => {
              const marcada = escolha[i] === o;
              // Esgotada: riscada. Indisponível: a combinação com o que está escolhido nos outros grupos não existe.
              const situacao = situacaoDaOpcao(i, o, escolha, combinacoes);
              return (
                <button
                  key={o}
                  type="button"
                  role="radio"
                  aria-checked={marcada}
                  disabled={situacao !== "livre"}
                  aria-label={situacao === "esgotada" ? `${o} (esgotado)` : situacao === "indisponivel" ? `${o} (indisponível)` : o}
                  onClick={() => setEscolha((e) => trocar(e, i, o, combinacoes))}
                  // Altura mínima, e não fixa: uma frase longa quebra em mais linhas.
                  className={`min-h-[46px] min-w-[52px] max-w-full break-words rounded-[10px] border px-3.5 py-2 font-display text-[15px] font-bold leading-snug transition-colors ${
                    marcada ? "border-marinho-900 bg-marinho-900 text-white" : "border-linha-forte bg-superficie text-tinta hover:border-azul"
                  } disabled:cursor-not-allowed disabled:border-linha disabled:bg-nevoa disabled:text-[#97A3B4] ${situacao === "esgotada" ? "disabled:line-through" : "disabled:border-dashed"}`}
                >
                  {o}
                </button>
              );
            })}
          </div>
        </div>
      ))}

      {/* Esgotado: sem a quantidade, que não teria para onde ir (pedido de 02/12/2026). */}
      {!esgotado && (
      <div className="flex flex-col gap-2.5">
        <span className="font-display text-[14.5px] font-bold" id="quantidade-rotulo">
          Quantidade
        </span>
        <div role="group" aria-labelledby="quantidade-rotulo" className="inline-flex items-center self-start rounded-[11px] border border-linha-forte bg-superficie">
          <button type="button" aria-label="Diminuir" disabled={qtd <= 1} onClick={() => setQuantidade(Math.max(1, qtd - 1))} className="h-[46px] w-[46px] text-xl disabled:opacity-40">
            −
          </button>
          <span aria-live="polite" className="min-w-9 text-center font-display text-base font-extrabold">
            {qtd}
          </span>
          <button type="button" aria-label="Aumentar" disabled={qtd >= podeAdicionar} onClick={() => setQuantidade(Math.min(podeAdicionar, qtd + 1))} className="h-[46px] w-[46px] text-xl disabled:opacity-40">
            +
          </button>
        </div>
        {/* O estoque da escolha, da API (e quanto dele já está no carrinho). */}
        {!esgotado && !semCombinacao && estoqueDaEscolha !== null && (
          <span className="text-[13.5px] text-ardosia">
            {estoqueDaEscolha === 1 ? "Resta 1 em estoque" : `Restam ${estoqueDaEscolha} em estoque`}
            {noCarrinho > 0 && ` · ${noCarrinho} já no seu carrinho`}
          </span>
        )}
      </div>
      )}

      <div role="radiogroup" aria-labelledby="entrega-rotulo" className="flex flex-col gap-2 rounded-[14px] border border-linha bg-superficie shadow-cartao p-4">
        <span id="entrega-rotulo" className="font-display text-[15px] font-extrabold">
          Entrega
        </span>
        <button type="button" role="radio" aria-checked="true" className="flex min-h-12 items-center gap-3 rounded-[10px] border-[1.5px] border-azul bg-azul-gelo px-3 py-2 text-left">
          <span aria-hidden="true" className="h-[18px] w-[18px] flex-none rounded-full border-[5px] border-azul bg-white" />
          <span className="flex-1 font-display text-[14.5px] font-bold">Retirar no Quad</span>
        </button>
        <button type="button" role="radio" aria-checked="false" aria-disabled="true" className="flex min-h-12 cursor-not-allowed items-center gap-3 rounded-[10px] border border-linha bg-superficie px-3 py-2 text-left opacity-60">
          <span aria-hidden="true" className="h-[18px] w-[18px] flex-none rounded-full border-[1.5px] border-[#A3B0C2] bg-white" />
          <span className="flex-1 font-display text-[14.5px] font-bold">Receber no meu endereço</span>
          <span className="text-xs font-semibold text-ardosia">Em breve</span>
        </button>
        <span className="flex items-center gap-2 rounded-[10px] bg-[#E3F3EA] px-3 py-2.5 text-[13.5px] font-medium text-[#13774A]">
          <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <path d="M3 8.5l3.2 3L13 4.5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Retirada gratuita no Quad Concursos.
        </span>
      </div>

      <BotoesDeCompra
        adicionar={adicionar}
        desabilitado={!preco || esgotado || semCombinacao || limiteNoCarrinho}
        rotuloDesabilitado={
          esgotado ? "Esgotado" : semCombinacao ? "Combinação indisponível" : limiteNoCarrinho ? "Todo o estoque já está no carrinho" : "Preço a confirmar"
        }
        tema="claro"
      />
      <SugestoesDoProduto alvo={produto.idNaApi ? `ITEM:${produto.idNaApi}` : null} esgotado={esgotado} className="mt-4" />
    </>
  );
}
