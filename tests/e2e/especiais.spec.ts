import { expect, test, type APIRequestContext, type Page } from "@playwright/test";

// Lote especial (lib/especiais.ts): o preço só para o aluno logado que tem direito. A API decide quem tem; aqui a
// resposta de /api/loja/vitrine/especiais é simulada (page.route), com produtos de verdade da vitrine, para provar o
// que o site faz com ela. O pagamento do especial é conferido pelo servidor no checkout (fora destes testes).

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080";

type Especial = {
  alvo: { tipo: string; id: string; plataforma: string | null };
  id: string;
  rotulo: string;
  precoEmCentavos: number;
  precoNormalEmCentavos: number;
  valeAte: string | null;
  restantes: number | null;
  variacoes: { id: string; precoEmCentavos: number }[];
};

function especial(alvo: Especial["alvo"], normal: number, preco: number, extra: Partial<Especial> = {}): Especial {
  return { alvo, id: "lote-especial-de-teste", rotulo: "Preço de aluno", precoEmCentavos: preco, precoNormalEmCentavos: normal, valeAte: null, restantes: null, variacoes: [], ...extra };
}

const semNbsp = (t?: string) => t?.replace(/\u00a0/g, " ");
const emTexto = (centavos: number) => `R$ ${(centavos / 100).toLocaleString("pt-BR", { minimumFractionDigits: centavos % 100 ? 2 : 0 })}`;

// "Logado": o cookie legível da sessão e as rotas da conta respondidas, sem chamar a API de verdade. A lista de
// especiais é a que o teste mandar; o contador diz quantas vezes o site pediu.
async function logadoCom(page: Page, lista: () => Especial[]) {
  await page.context().addCookies([{ name: "quad_sessao", value: "1", url: "http://localhost:3000" }]);
  await page.route("**/auth/refresh", (r) => r.fulfill({ status: 401, json: {} }));
  await page.route("**/auth/logout", (r) => r.fulfill({ status: 200, json: {} }));
  await page.route("**/api/alunos/eu", (r) => r.fulfill({ status: 401, json: {} }));
  return contarEspeciais(page, lista);
}

async function contarEspeciais(page: Page, lista: () => Especial[]) {
  const chamadas = { n: 0 };
  await page.route("**/api/loja/vitrine/especiais**", (r) => {
    chamadas.n++;
    return r.fulfill({ status: 200, json: lista() });
  });
  return chamadas;
}

async function vitrine<T>(request: APIRequestContext, caminho: string): Promise<T[]> {
  const res = await request.get(`${API}${caminho}`);
  return res.ok() ? (await res.json()).conteudo : [];
}

type Atividade = { id: string; slug: string; preco: number | null; gratuita?: boolean; restantes: number | null; variacoes?: unknown[] };
type Item = Omit<Atividade, "variacoes"> & { tipo: string; nome: string; material?: { digital?: { preco: number } | null } | null; variacoes?: { id: string; nome: string; preco: number; restantes: number | null }[] };

async function umaTurma(request: APIRequestContext) {
  const turmas = await vitrine<Atividade>(request, "/api/loja/vitrine/atividades?tipo=TURMA&tamanho=100");
  return turmas.find((t) => !t.gratuita && t.preco && (t.restantes === null || t.restantes > 0)) ?? null;
}

test("sem sessão, o site não pede os especiais e a turma mostra o preço normal", async ({ page, request }) => {
  const turma = await umaTurma(request);
  test.skip(!turma, "A vitrine não tem turma paga à venda agora.");
  const chamadas = await contarEspeciais(page, () => [especial({ tipo: "TURMA", id: turma!.id, plataforma: null }, turma!.preco!, 100)]);
  await page.goto(`/turmas/${turma!.slug}`);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.waitForTimeout(1500);
  expect(chamadas.n).toBe(0);
  await expect(page.getByText("Preço de aluno")).toHaveCount(0);
});

test("o HTML do servidor nunca traz o especial", async ({ request }) => {
  const turma = await umaTurma(request);
  test.skip(!turma, "A vitrine não tem turma paga à venda agora.");
  const html = await (await request.get(`/turmas/${turma!.slug}`)).text();
  expect(html).not.toContain("Preço de aluno");
  expect(html).not.toContain("só para você");
});

test("turma: o aluno com direito vê o especial, o normal riscado e o selo, e leva o especial ao carrinho", async ({ page, request }) => {
  const turma = await umaTurma(request);
  test.skip(!turma, "A vitrine não tem turma paga à venda agora.");
  const preco = Math.round(turma!.preco! * 0.8);
  const chamadas = await logadoCom(page, () => [
    especial({ tipo: "TURMA", id: turma!.id, plataforma: null }, turma!.preco!, preco, { restantes: 3, valeAte: "2027-01-14T02:59:00Z" }),
  ]);
  await page.goto(`/turmas/${turma!.slug}`);
  const main = page.locator("main");
  await expect(main.getByText("Preço de aluno").first()).toBeVisible();
  await expect(main.locator("s", { hasText: emTexto(turma!.preco!) }).first()).toBeVisible();
  await expect(main.getByText(/Preço de aluno · só para você · Restam 3 neste preço/)).toBeVisible();
  await expect(main.getByText("Vale até qua., 13/01, às 23h59")).toBeVisible();
  await main.getByRole("button", { name: "Adicionar ao carrinho" }).first().click();
  const carrinho = await page.evaluate(() => JSON.parse(localStorage.getItem("quad-carrinho") ?? "[]"));
  expect(semNbsp(carrinho[0].preco)).toBe(emTexto(preco));
  expect(semNbsp(carrinho[0].precoDaVitrine)).toBe(emTexto(turma!.preco!));
  // Uma leitura para a página inteira (a caixa de compra e o que mais estiver nela).
  expect(chamadas.n).toBe(1);
});

test("logado sem direito (lista vazia), tudo como sempre", async ({ page, request }) => {
  const turma = await umaTurma(request);
  test.skip(!turma, "A vitrine não tem turma paga à venda agora.");
  await logadoCom(page, () => []);
  await page.goto(`/turmas/${turma!.slug}`);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.waitForTimeout(1500);
  await expect(page.getByText("Preço de aluno")).toHaveCount(0);
});

test("material: o especial do formato escolhido, na página e no cartão", async ({ page, request }) => {
  const itens = await vitrine<Item>(request, "/api/loja/vitrine?tamanho=100");
  const material = itens.find((i) => i.tipo === "MATERIAL" && i.material?.digital?.preco);
  test.skip(!material, "A vitrine não tem material em PDF à venda agora.");
  const normal = material!.material!.digital!.preco;
  const preco = Math.round(normal / 2);
  await logadoCom(page, () => [especial({ tipo: "ITEM", id: material!.id, plataforma: "DIGITAL" }, normal, preco)]);
  await page.goto(`/produtos/${material!.slug}`);
  const main = page.locator("main");
  await expect(main.getByText("Preço de aluno").first()).toBeVisible();
  await expect(main.locator("s", { hasText: emTexto(normal) }).first()).toBeVisible();
  await page.goto("/produtos");
  await expect(page.locator("main article", { hasText: material!.nome.trim() }).getByText("Preço de aluno").first()).toBeVisible();
});

test("loja: o especial da combinação escolhida, com o preço da variação", async ({ page, request }) => {
  const itens = await vitrine<Item>(request, "/api/loja/vitrine?tamanho=100");
  const camisa = itens.find((i) => i.tipo === "OUTROS" && (i.variacoes ?? []).some((v) => (v.restantes ?? 1) > 0));
  test.skip(!camisa, "A loja não tem produto com variação à venda agora.");
  const variacoes = camisa!.variacoes!.map((v) => ({ id: v.id, precoEmCentavos: Math.round(v.preco * 0.5) }));
  await logadoCom(page, () => [especial({ tipo: "ITEM", id: camisa!.id, plataforma: null }, camisa!.preco!, Math.round(camisa!.preco! * 0.5), { variacoes })]);
  await page.goto(`/loja/${camisa!.slug}`);
  const main = page.locator("main");
  await expect(main.getByText("Preço de aluno").first()).toBeVisible();
  await expect(main.locator("s").first()).toBeVisible();
});

test("carrinho: a linha com especial mostra o especial e volta ao preço da vitrine quando ele acaba", async ({ page, request }) => {
  const turma = await umaTurma(request);
  test.skip(!turma, "A vitrine não tem turma paga à venda agora.");
  const preco = Math.round(turma!.preco! * 0.8);
  let lista = [especial({ tipo: "TURMA", id: turma!.id, plataforma: null }, turma!.preco!, preco)];
  await logadoCom(page, () => lista);
  await page.goto("/");
  await page.evaluate(
    ([id, nome, normal]) =>
      localStorage.setItem("quad-carrinho", JSON.stringify([{ id: `turma:${id}`, tipo: "turma", nome, preco: normal, alvo: { atividade: { tipo: "TURMA", id } }, quantidade: 1 }])),
    [turma!.id, "Turma de teste", emTexto(turma!.preco!)],
  );
  await page.goto("/carrinho");
  await expect(page.locator("main").getByText(emTexto(preco)).first()).toBeVisible();
  lista = [];
  await page.reload();
  await expect(page.locator("main").getByText(emTexto(turma!.preco!)).first()).toBeVisible();
  const carrinho = await page.evaluate(() => JSON.parse(localStorage.getItem("quad-carrinho") ?? "[]"));
  expect(semNbsp(carrinho[0].preco)).toBe(emTexto(turma!.preco!));
  expect(carrinho[0].precoDaVitrine).toBeUndefined();
});
