import { API_URL } from "./http";

// O estoque de agora de um item da vitrine da API (pedido de 02/12/2026), lido no navegador: a página do produto e o
// carrinho podem ter sido montados com um estoque de minutos (ou dias) atrás. Uma leitura por item; sem resposta
// (fora da vitrine, sem rede, limite da API), null, e o site fica com o que já tinha.
export type EstoqueDoItem = {
  // O do item (no material, o do impresso); null = sem controle de estoque.
  restantes: number | null;
  // O de cada variação, pelo id (a camisa G / Masculino).
  porVariacao: Record<string, number | null>;
};

type ItemDaApi = { restantes: number | null; variacoes?: { id: string; restantes: number | null }[] };

export async function buscarEstoque(itemId: string): Promise<EstoqueDoItem | null> {
  try {
    const res = await fetch(`${API_URL}/api/loja/vitrine/${encodeURIComponent(itemId)}`, { cache: "no-store" });
    if (!res.ok) return null;
    const item = (await res.json()) as ItemDaApi;
    return { restantes: item.restantes ?? null, porVariacao: Object.fromEntries((item.variacoes ?? []).map((v) => [v.id, v.restantes ?? null])) };
  } catch {
    return null;
  }
}

// O estoque do que foi escolhido: o da variação, se houver; senão, o do item. undefined = a API não mandou essa variação.
export function estoqueDaEscolha(e: EstoqueDoItem, variacaoId?: string): number | null | undefined {
  return variacaoId ? e.porVariacao[variacaoId] : e.restantes;
}
