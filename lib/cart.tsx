"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { temSessao } from "./auth";
import { parsePreco } from "./format";
import { esvaziarCarrinhoDoServidor, type Alvo } from "./loja";
import { atualizarVagas } from "./vagas";
import { adicionarAoCarrinho, type ItemDoAnalytics } from "./analytics";
import { buscarEstoque, estoqueDaEscolha } from "./estoque";
import { alvoDoItem } from "./itens";
import { especialDo, esquecerEspeciais, precoDoEspecial, type LoteEspecial } from "./especiais";

const CATEGORIA_NO_ANALYTICS: Record<CartItem["tipo"], string> = {
  produto: "Material",
  turma: "Turma",
  evento: "Evento",
  simulado: "Simulado",
  loja: "Loja",
  excursao: "Excursão",
};

// O item do carrinho no formato do Google Analytics (lib/analytics.ts): nome, categoria, formato e preço unitário.
export function paraOAnalytics(item: CartItem): ItemDoAnalytics {
  return {
    item_id: item.id,
    item_name: item.nome,
    item_category: CATEGORIA_NO_ANALYTICS[item.tipo],
    item_variant: item.formato ?? item.simulado?.modalidade,
    price: parsePreco(item.preco) ?? undefined,
    quantity: item.quantidade,
  };
}

// As vagas e o estoque só são reservados no servidor ao abrir o checkout (lib/usePedido.ts), por 30 minutos. Mudar o
// carrinho fora dele libera essas reservas na hora, senão a vaga continua presa para os outros alunos; ao voltar
// ao checkout, ele reserva de novo o que estiver no carrinho. No checkout, quem cuida disso é o próprio usePedido.
function liberarReservasDoServidor() {
  if (!temSessao() || window.location.pathname.startsWith("/checkout")) return;
  esvaziarCarrinhoDoServidor()
    .then(() => atualizarVagas())
    .catch(() => {});
}

export type CartItem = {
  id: string;
  // excursao: viagem para o dia da prova (lib/excursoes.ts), uma por aluno, como os eventos.
  tipo: "produto" | "turma" | "evento" | "simulado" | "loja" | "excursao";
  nome: string;
  tag?: string;
  preco: string;
  // Materiais: digital ou impresso (o impresso é retirado no Quad; sem entrega por enquanto).
  formato?: "digital" | "impresso";
  // Simulados: carreira, edição e modalidade (presencial ou formato de estudo), revalidados em lib/simulados.ts.
  simulado?: { carreira: string; edicao: number | null; modalidade: string; sku: string; edicoesDoCombo?: number[] };
  // Miniatura no carrinho (turma: a insígnia da modalidade). Sem ela, o carrinho mostra um marcador do tipo.
  imagem?: string;
  // O que reservar no carrinho do servidor, quando não dá para deduzir do id (ex.: tamanho da camisa). Ver alvoDoItem.
  alvo?: Alvo;
  // O estoque da API quando o item entrou no carrinho (produto da loja: o da combinação escolhida). A quantidade não
  // passa dele, nem somando o que já estava no carrinho (pedido de 02/12/2026). Sem ele, sem limite no site: quem
  // confere de vez é a reserva do servidor, no checkout.
  maximo?: number | null;
  // Com o lote especial do aluno (lib/especiais.ts), `preco` é o especial e este é o da vitrine: o preço a que a linha
  // volta se o especial acabar. É só a lembrança do que a tela mostrou; o checkout pergunta o preço ao servidor.
  precoDaVitrine?: string;
  quantidade: number;
};

// A quantidade dentro do estoque do item (mínimo 1).
function dentroDoMaximo(quantidade: number, maximo: number | null | undefined) {
  return maximo == null ? quantidade : Math.max(1, Math.min(quantidade, maximo));
}

type CartContextValue = {
  items: CartItem[];
  // quantidade: só para itens com quantidade (materiais e produtos da loja); o padrão é 1.
  addItem: (item: Omit<CartItem, "quantidade">, quantidade?: number) => void;
  removeItem: (id: string) => void;
  updateQuantidade: (id: string, quantidade: number) => void;
  clear: () => void;
  // Tira do carrinho os itens já comprados (no checkout, que cuida das reservas do servidor); os outros ficam.
  tirarComprados: (ids: string[]) => void;
  // Confere na API o estoque de agora das camisas e dos impressos e ajusta o máximo e a quantidade de cada linha.
  atualizarEstoques: (itens: CartItem[]) => Promise<void>;
  // Põe nas linhas o lote especial de agora: o especial onde o aluno tem; o preço da vitrine onde ele acabou.
  aplicarEspeciais: (lista: LoteEspecial[]) => void;
  totalCount: number;
  totalValor: number;
  temItemSobConsulta: boolean;
  // false até ler o carrinho salvo no navegador; evita mostrar "vazio" por um instante
  carregado: boolean;
  // Nome do último item adicionado, para o aviso "adicionado ao carrinho" (some sozinho).
  aviso: string | null;
  fecharAviso: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);

const STORAGE_KEY = "quad-carrinho";

// Materiais e produtos da loja podem ir em mais de uma unidade; turmas, eventos e simulados, não.
// O material digital (PDF) sai um por aluno: a API recusa quantidade maior (QUANTIDADE_UNICA_NO_DIGITAL).
export function temQuantidade(item: Pick<CartItem, "tipo" | "formato">) {
  return (item.tipo === "produto" && item.formato !== "digital") || item.tipo === "loja";
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [carregado, setCarregado] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);
  const temporizadorDoAviso = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      // Hidratação: o carrinho só existe no navegador, então é lido depois da montagem.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (raw) setItems(JSON.parse(raw));
    } catch {
      // ignora storage indisponível/corrompido
    }
    setCarregado(true);
  }, []);

  useEffect(() => {
    if (!carregado) return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items, carregado]);
  function addItem(item: Omit<CartItem, "quantidade">, quantidade = 1) {
    adicionarAoCarrinho(paraOAnalytics({ ...item, quantidade }));
    clearTimeout(temporizadorDoAviso.current);
    setAviso(item.nome);
    temporizadorDoAviso.current = setTimeout(() => setAviso(null), 3200);
    setItems((prev) => {
      const existente = prev.find((i) => i.id === item.id);
      if (existente) {
        // Sem quantidade (turma, evento, simulado): fica a escolha mais recente, como a outra variação do evento.
        if (!temQuantidade(item)) return prev.map((i) => (i.id === item.id ? { ...item, quantidade: 1 } : i));
        // O estoque mais recente (o do item que acabou de entrar) vale para a linha toda.
        const maximo = item.maximo ?? existente.maximo;
        return prev.map((i) => (i.id === item.id ? { ...i, maximo, quantidade: dentroDoMaximo(i.quantidade + quantidade, maximo) } : i));
      }
      return [...prev, { ...item, quantidade: temQuantidade(item) ? dentroDoMaximo(quantidade, item.maximo) : 1 }];
    });
  }

  function removeItem(id: string) {
    setItems((prev) => prev.filter((i) => i.id !== id));
    liberarReservasDoServidor();
  }

  function updateQuantidade(id: string, quantidade: number) {
    if (quantidade < 1) return;
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, quantidade: dentroDoMaximo(quantidade, i.maximo) } : i)));
    liberarReservasDoServidor();
  }

  // Confere na API o estoque de agora dos itens com quantidade (camisa, material impresso) e o grava como o máximo de
  // cada linha, baixando a quantidade que passar dele (pedido de 02/12/2026): vale para o carrinho montado antes do
  // limite e para o estoque que mudou desde que o item entrou. Chamado pela página do carrinho e pelo checkout.
  const atualizarEstoques = useCallback(async (itens: CartItem[]) => {
    const comEstoque = itens.filter((i) => temQuantidade(i) && i.alvo?.itemId);
    const ids = [...new Set(comEstoque.map((i) => i.alvo!.itemId!))];
    if (ids.length === 0) return;
    const lidos = new Map(await Promise.all(ids.map(async (id) => [id, await buscarEstoque(id)] as const)));
    setItems((prev) =>
      prev.map((i) => {
        const lido = i.alvo?.itemId && temQuantidade(i) ? lidos.get(i.alvo.itemId) : null;
        if (!lido) return i;
        const maximo = estoqueDaEscolha(lido, i.alvo!.variacaoId);
        if (maximo === undefined) return i;
        return { ...i, maximo, quantidade: dentroDoMaximo(i.quantidade, maximo) };
      }),
    );
  }, []);

  const aplicarEspeciais = useCallback((lista: LoteEspecial[]) => {
    setItems((prev) => {
      let mudou = false;
      const novos = prev.map((i) => {
        const alvo = alvoDoItem(i);
        const procurado = alvo?.atividade
          ? { tipo: alvo.atividade.tipo, id: alvo.atividade.id }
          : alvo?.itemId
            ? { tipo: "ITEM" as const, id: alvo.itemId, plataforma: alvo.plataforma ?? null }
            : null;
        const especial = especialDo(lista, procurado, alvo?.variacaoId);
        if (especial) {
          const preco = precoDoEspecial(especial.precoEmCentavos);
          if (preco === i.preco) return i;
          mudou = true;
          return { ...i, preco, precoDaVitrine: i.precoDaVitrine ?? i.preco };
        }
        if (!i.precoDaVitrine) return i;
        mudou = true;
        const { precoDaVitrine, ...resto } = i;
        return { ...resto, preco: precoDaVitrine };
      });
      return mudou ? novos : prev;
    });
  }, []);

  // Depois de uma compra, os especiais são lidos de novo: o lote especial é um por aluno, e o comprado some da lista.
  const clear = useCallback(() => {
    setItems([]);
    esquecerEspeciais();
  }, []);
  const tirarComprados = useCallback((ids: string[]) => {
    setItems((prev) => prev.filter((i) => !ids.includes(i.id)));
    esquecerEspeciais();
  }, []);
  const fecharAviso = useCallback(() => setAviso(null), []);

  const totalCount = items.reduce((soma, i) => soma + i.quantidade, 0);
  const totalValor = items.reduce((soma, i) => {
    const valor = parsePreco(i.preco);
    return valor === null ? soma : soma + valor * i.quantidade;
  }, 0);
  const temItemSobConsulta = items.some((i) => parsePreco(i.preco) === null);

  return (
    <CartContext.Provider
      value={{
        items,
        addItem,
        removeItem,
        updateQuantidade,
        clear,
        tirarComprados,
        atualizarEstoques,
        aplicarEspeciais,
        totalCount,
        totalValor,
        temItemSobConsulta,
        carregado,
        aviso,
        fecharAviso,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart deve ser usado dentro de CartProvider");
  return ctx;
}
