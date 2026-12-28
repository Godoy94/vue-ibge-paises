import { describe, expect, it } from "vitest";
import {
  alternarComparacao,
  alternarFavorito,
  bandeira,
  filtrarPaises,
  formatarArea,
  formatarIndicador,
  formatarLista,
  liderIndicador,
  listarRegioes,
  mapearIndicadores,
  mapearPais,
  normalizarTexto,
  numeroIbge,
  ordenarPaises,
  paragrafosHistorico,
  participacaoArea,
  pontosAnuais,
} from "./paises";
import { indicadoresBrutos, paisesBrutos } from "../test/fixtures";

const paises = paisesBrutos.map(mapearPais);
const brasil = paises.find((p) => p.codigo === "BR")!;

describe("mapeamento de países", () => {
  it("converte números com vírgula decimal", () => {
    expect(numeroIbge("8509360,850")).toBeCloseTo(8509360.85);
    expect(numeroIbge("442,6")).toBeCloseTo(442.6);
    expect(numeroIbge("377915")).toBe(377915);
    expect(numeroIbge(null)).toBeNull();
    expect(numeroIbge("abc")).toBeNull();
  });

  it("mapeia os campos principais", () => {
    expect(brasil).toMatchObject({
      codigo: "BR",
      codigo3: "BRA",
      nome: "Brasil",
      nomeEn: "Brazil",
      capital: "Brasília",
      regiao: "América",
      linguas: ["português"],
      moedas: ["Real brasileiro (BRL)"],
    });
    expect(brasil.areaKm2).toBeCloseTo(8509360.85);
  });

  it("lida com campos ausentes", () => {
    const p = mapearPais({ id: { M49: 1, "ISO-3166-1-ALPHA-2": "XX", "ISO-3166-1-ALPHA-3": "XXX" }, nome: { abreviado: "X" } });
    expect(p.areaKm2).toBeNull();
    expect(p.capital).toBeNull();
    expect(p.regiao).toBe("Não informada");
    expect(p.linguas).toEqual([]);
  });

  it("gera bandeira em emoji", () => {
    expect(bandeira("BR")).toBe("🇧🇷");
    expect(bandeira("jp")).toBe("🇯🇵");
    expect(bandeira("BRA")).toBe("🏳️");
  });
});

describe("busca, filtros e ordenação", () => {
  it("normaliza acentos", () => {
    expect(normalizarTexto("  Japão ")).toBe("japao");
  });

  it("lista regiões em ordem alfabética", () => {
    expect(listarRegioes(paises)).toEqual(["África", "América", "Ásia", "Europa"]);
  });

  it("busca por nome sem acento, capital, código e nome em inglês", () => {
    expect(filtrarPaises(paises, "japao", "todas").map((p) => p.codigo)).toEqual(["JP"]);
    expect(filtrarPaises(paises, "lisboa", "todas").map((p) => p.codigo)).toEqual(["PT"]);
    expect(filtrarPaises(paises, "south africa", "todas").map((p) => p.codigo)).toEqual(["ZA"]);
    expect(filtrarPaises(paises, "bra", "todas").map((p) => p.codigo)).toEqual(["BR"]);
  });

  it("filtra por região e favoritos", () => {
    expect(filtrarPaises(paises, "", "América")).toHaveLength(3);
    expect(filtrarPaises(paises, "", "todas", ["PT", "JP"]).map((p) => p.codigo)).toEqual(["PT", "JP"]);
  });

  it("ordena por nome e área", () => {
    expect(ordenarPaises(paises, "nome").map((p) => p.nome)[0]).toBe("África do Sul");
    expect(ordenarPaises(paises, "area-desc")[0].codigo).toBe("BR");
    expect(ordenarPaises(paises, "area-asc")[0].codigo).toBe("AG");
    expect(paises[0].codigo).toBe("BR");
  });
});

describe("formatação", () => {
  it("formata área e listas", () => {
    expect(formatarArea(8509360.85)).toBe("8.509.360,9 km²");
    expect(formatarArea(442.6)).toBe("442,6 km²");
    expect(formatarArea(null)).toBe("Não informada");
    expect(formatarLista([])).toBe("Não informado");
    expect(formatarLista(["a", "b"])).toBe("a, b");
  });

  it("formata indicadores por unidade", () => {
    expect(formatarIndicador(10294.87, "US$")).toBe("US$ 10.295");
    expect(formatarIndicador(289114289663.54, "US$")).toBe("US$ 289,1 bi");
    expect(formatarIndicador(2173665655937.27, "US$")).toBe("US$ 2,17 tri");
    expect(formatarIndicador(5.5, "% do PIB")).toBe("5,5% do PIB");
    expect(formatarIndicador(null, "US$")).toBe("Sem dados");
  });

  it("divide o histórico em parágrafos e separa frases coladas", () => {
    const ps = paragrafosHistorico(brasil.historico, 2);
    expect(ps).toHaveLength(2);
    expect(ps[0]).toBe("Brasil tem um histórico. Segunda frase do histórico.");
    expect(paragrafosHistorico("")).toEqual([]);
  });

  it("calcula participação na área", () => {
    const parte = participacaoArea(brasil, paises)!;
    expect(parte).toBeGreaterThan(60);
  });
});

describe("favoritos e comparação", () => {
  it("alterna favoritos", () => {
    expect(alternarFavorito([], "BR")).toEqual(["BR"]);
    expect(alternarFavorito(["BR", "PT"], "BR")).toEqual(["PT"]);
  });

  it("alterna comparação respeitando o máximo", () => {
    expect(alternarComparacao(["BR"], "PT", 2)).toEqual(["BR", "PT"]);
    expect(alternarComparacao(["BR", "PT"], "JP", 2)).toEqual(["BR", "PT"]);
    expect(alternarComparacao(["BR", "PT"], "PT", 2)).toEqual(["BR"]);
  });
});

describe("indicadores", () => {
  it("extrai apenas pontos anuais com valor", () => {
    expect(pontosAnuais([{ "-": null }, { "1990-1995": "1" }, { "2020": "2.5" }, { "2019": null }, { "2021": "3" }])).toEqual([
      { ano: 2020, valor: 2.5 },
      { ano: 2021, valor: 3 },
    ]);
  });

  it("mapeia indicadores e o último valor", () => {
    const inds = mapearIndicadores(indicadoresBrutos);
    expect(inds.map((i) => i.nome)).toEqual(["PIB per capita", "Total do PIB", "Gastos públicos com educação"]);
    expect(inds[0].paises.BR.ultimo).toEqual({ ano: 2023, valor: 10294.87 });
    expect(inds[0].paises.AR).toBeUndefined();
  });

  it("encontra o líder do indicador", () => {
    const inds = mapearIndicadores(indicadoresBrutos);
    expect(liderIndicador(inds[0], ["BR", "PT", "JP"])).toBe("JP");
    expect(liderIndicador(inds[2], ["BR", "PT", "JP"])).toBe("BR");
    expect(liderIndicador(inds[0], ["AR"])).toBeNull();
  });
});
