import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "./App.vue";
import { CHAVE_COMPARADOR, CHAVE_FAVORITOS } from "./config";
import { mockIbge } from "./test/fixtures";

async function montar() {
  const w = mount(App);
  await flushPromises();
  await flushPromises();
  return w;
}

function card(w: Awaited<ReturnType<typeof montar>>, nome: string) {
  return w.findAll('[data-test="pais-card"]').find((c) => c.find("strong").text() === nome)!;
}

beforeEach(() => {
  localStorage.clear();
  vi.stubGlobal("fetch", mockIbge());
});

afterEach(() => vi.unstubAllGlobals());

describe("App explorador de países", () => {
  it("carrega os países e mostra o Brasil na ficha", async () => {
    const w = await montar();
    expect(w.find("h1").text()).toBe("Explorador de países do IBGE");
    expect(w.find('[data-test="stat-paises"]').text()).toBe("6");
    expect(w.findAll('[data-test="pais-card"]')).toHaveLength(6);
    expect(w.find('[data-test="detalhe-nome"]').text()).toBe("Brasil");
    expect(w.find('[data-test="capital"]').text()).toBe("Brasília");
    expect(w.find('[data-test="area"]').text()).toBe("8.509.360,9 km²");
    expect(w.find('[data-test="posicao-area"]').text()).toBe("1º de 6");
    expect(w.find('[data-test="linguas"]').text()).toBe("português");
    expect(w.find('[data-test="moedas"]').text()).toBe("Real brasileiro (BRL)");
    expect(w.find('[data-test="historico"]').text()).toContain("Segunda frase");
  });

  it("mostra a comparação inicial com indicadores", async () => {
    const w = await montar();
    expect(w.findAll('[data-test="coluna-pais"]').map((c) => c.text())).toEqual(["🇧🇷 Brasil ✕", "🇵🇹 Portugal ✕", "🇯🇵 Japão ✕"]);
    const linhas = w.findAll('[data-test="linha-indicador"]');
    expect(linhas).toHaveLength(3);
    expect(linhas[0].text()).toContain("US$ 10.295 (2023)");
    expect(linhas[0].text()).toContain("US$ 33.767 (2023)");
    expect(linhas[1].text()).toContain("US$ 2,17 tri (2023)");
    expect(linhas[2].text()).toContain("5,5% do PIB (2021)");
    expect(linhas[0].find(".lider").text()).toContain("33.767");
  });

  it("mostra carregamento", async () => {
    vi.stubGlobal("fetch", vi.fn(() => new Promise(() => {})));
    const w = mount(App);
    await w.vm.$nextTick();
    expect(w.find(".state-loading").exists()).toBe(true);
  });

  it("mostra erro e tenta novamente", async () => {
    vi.stubGlobal("fetch", mockIbge({ falharPaises: true }));
    const w = await montar();
    expect(w.find(".state-error").exists()).toBe(true);
    vi.stubGlobal("fetch", mockIbge());
    await w.find(".state-error button").trigger("click");
    await flushPromises();
    await flushPromises();
    expect(w.findAll('[data-test="pais-card"]')).toHaveLength(6);
  });

  it("busca por nome sem acento", async () => {
    const w = await montar();
    await w.find('[data-test="busca"]').setValue("japao");
    expect(w.findAll('[data-test="pais-card"]')).toHaveLength(1);
    expect(w.find('[data-test="contagem"]').text()).toBe("Mostrando 1 de 6 países");
  });

  it("filtra por região e mostra vazio com limpar filtros", async () => {
    const w = await montar();
    await w.find('[data-test="filtro-regiao"]').setValue("Europa");
    expect(w.findAll('[data-test="pais-card"]')).toHaveLength(1);
    await w.find('[data-test="busca"]').setValue("brasil");
    expect(w.find(".state-empty").exists()).toBe(true);
    await w.find('[data-test="limpar-filtros"]').trigger("click");
    expect(w.findAll('[data-test="pais-card"]')).toHaveLength(6);
  });

  it("ordena por menor área", async () => {
    const w = await montar();
    await w.find('[data-test="ordem"]').setValue("area-asc");
    expect(w.find('[data-test="pais-card"] strong').text()).toBe("Antígua e Barbuda");
  });

  it("abre a ficha de outro país", async () => {
    const w = await montar();
    await card(w, "Portugal").find('[data-test="abrir-pais"]').trigger("click");
    expect(w.find('[data-test="detalhe-nome"]').text()).toBe("Portugal");
    expect(w.find('[data-test="capital"]').text()).toBe("Lisboa");
  });

  it("favorita pelo cartão e pela ficha e persiste", async () => {
    const w = await montar();
    await card(w, "Japão").find('[data-test="fav-card"]').trigger("click");
    expect(w.find('[data-test="stat-favoritos"]').text()).toBe("1");
    await w.find('[data-test="btn-favorito"]').trigger("click");
    expect(w.find('[data-test="stat-favoritos"]').text()).toBe("2");
    expect(w.find('[data-test="btn-favorito"]').text()).toContain("★ Favorito");
    await flushPromises();
    expect(JSON.parse(localStorage.getItem(CHAVE_FAVORITOS) ?? "[]")).toEqual(["JP", "BR"]);
    await w.find('[data-test="somente-favoritos"]').setValue(true);
    expect(w.findAll('[data-test="pais-card"]')).toHaveLength(2);
  });

  it("carrega favoritos salvos", async () => {
    localStorage.setItem(CHAVE_FAVORITOS, JSON.stringify(["ZA"]));
    const w = await montar();
    expect(w.find('[data-test="stat-favoritos"]').text()).toBe("1");
    expect(card(w, "África do Sul").find('[data-test="fav-card"]').text()).toBe("★");
  });

  it("altera a comparação e busca novos indicadores", async () => {
    const fetchMock = mockIbge();
    vi.stubGlobal("fetch", fetchMock);
    const w = await montar();
    await card(w, "Japão").find('[data-test="comp-card"]').setValue(false);
    await flushPromises();
    expect(w.findAll('[data-test="coluna-pais"]')).toHaveLength(2);
    expect(decodeURIComponent(String(fetchMock.mock.calls.at(-1)![0]))).toContain("/BR|PT/indicadores/");
    await flushPromises();
    expect(JSON.parse(localStorage.getItem(CHAVE_COMPARADOR) ?? "[]")).toEqual(["BR", "PT"]);
  });

  it("limita a comparação a 4 países", async () => {
    const w = await montar();
    await card(w, "Argentina").find('[data-test="comp-card"]').setValue(true);
    await flushPromises();
    expect(w.find('[data-test="stat-comparacao"]').text()).toBe("4");
    await card(w, "África do Sul").find('[data-test="abrir-pais"]').trigger("click");
    await card(w, "África do Sul").find('[data-test="abrir-pais"]').trigger("click");
    const check = card(w, "África do Sul").find('[data-test="comp-card"]');
    expect((check.element as HTMLInputElement).disabled).toBe(true);
    expect(w.find('[data-test="btn-comparar"]').attributes("disabled")).toBeDefined();
  });

  it("mostra Sem dados para país sem indicadores e limpa a comparação", async () => {
    const w = await montar();
    await card(w, "Argentina").find('[data-test="comp-card"]').setValue(true);
    await flushPromises();
    const colunas = w.findAll('[data-test="coluna-pais"]');
    expect(colunas).toHaveLength(4);
    expect(w.findAll('[data-test="linha-indicador"]')[0].findAll("td")[3].text()).toContain("Sem dados");
    await w.find('[data-test="limpar-comparacao"]').trigger("click");
    expect(w.find('[data-test="comparador-vazio"]').exists()).toBe(true);
  });

  it("mostra erro dos indicadores com nova tentativa", async () => {
    vi.stubGlobal("fetch", mockIbge({ falharIndicadores: true }));
    const w = await montar();
    expect(w.find('[data-test="indicadores-erro"]').exists()).toBe(true);
    vi.stubGlobal("fetch", mockIbge());
    await w.find('[data-test="indicadores-erro"] button').trigger("click");
    await flushPromises();
    expect(w.findAll('[data-test="linha-indicador"]')).toHaveLength(3);
  });
});
