import { vi } from "vitest";
import type { IndicadorBruto, PaisBruto } from "../types/pais";

function pais(
  a2: string,
  a3: string,
  m49: number,
  nome: string,
  en: string,
  area: string,
  regiao: string,
  sub: string,
  capital: string,
  lingua: string,
  moeda: string,
  iso: string,
): PaisBruto {
  return {
    id: { M49: m49, "ISO-3166-1-ALPHA-2": a2, "ISO-3166-1-ALPHA-3": a3 },
    nome: { abreviado: nome, "abreviado-EN": en, "abreviado-ES": nome },
    area: { total: area, unidade: { nome: "quilômetros quadrados" } },
    localizacao: { regiao: { nome: regiao }, "sub-regiao": { nome: sub }, "regiao-intermediaria": null },
    linguas: [{ nome: lingua }],
    governo: { capital: { nome: capital } },
    "unidades-monetarias": [{ id: { "ISO-4217-ALPHA": iso }, nome: moeda }],
    historico: `${nome} tem um histórico.Segunda frase do histórico. Terceira frase.`,
  };
}

export const paisesBrutos: PaisBruto[] = [
  pais("BR", "BRA", 76, "Brasil", "Brazil", "8509360,850", "América", "América Latina e Caribe", "Brasília", "português", "Real brasileiro", "BRL"),
  pais("PT", "PRT", 620, "Portugal", "Portugal", "92225,61", "Europa", "Europa do sul", "Lisboa", "português", "Euro", "EUR"),
  pais("JP", "JPN", 392, "Japão", "Japan", "377915", "Ásia", "Ásia oriental", "Tóquio", "japonês", "Iene", "JPY"),
  pais("AR", "ARG", 32, "Argentina", "Argentina", "2780400", "América", "América Latina e Caribe", "Buenos Aires", "espanhol", "Peso argentino", "ARS"),
  pais("AG", "ATG", 28, "Antígua e Barbuda", "Antigua and Barbuda", "442,6", "América", "Caribe", "Saint John's", "inglês", "Dólar do Caribe Oriental", "XCD"),
  pais("ZA", "ZAF", 710, "África do Sul", "South Africa", "1221037", "África", "África austral", "Pretória", "inglês", "Rand", "ZAR"),
];

function serie(id: string, nome: string, valores: Record<string, string | null>) {
  return {
    pais: { id, nome },
    serie: [{ "-": null }, { "1990-1995": null }, ...Object.entries(valores).map(([k, v]) => ({ [k]: v }))],
  };
}

export const indicadoresBrutos: IndicadorBruto[] = [
  {
    id: 77823,
    indicador: "Economia - PIB per capita",
    unidade: { id: "US$" },
    series: [
      serie("BR", "Brasil", { "2022": "9281.33", "2023": "10294.87" }),
      serie("PT", "Portugal", { "2022": "24620.52", "2023": "27331.21" }),
      serie("JP", "Japão", { "2022": "34017.27", "2023": "33766.53" }),
    ],
  },
  {
    id: 77827,
    indicador: "Economia - Total do PIB",
    unidade: { id: "US$" },
    series: [
      serie("BR", "Brasil", { "2023": "2173665655937.27" }),
      serie("PT", "Portugal", { "2023": "289114289663.54" }),
      serie("JP", "Japão", { "2023": "4204494802431.55" }),
    ],
  },
  {
    id: 77819,
    indicador: "Economia - Gastos públicos com educação",
    unidade: { id: "% do PIB" },
    series: [
      serie("BR", "Brasil", { "2020": "5.77", "2021": "5.50" }),
      serie("PT", "Portugal", { "2021": "4.78" }),
      serie("JP", "Japão", { "2022": "3.24" }),
    ],
  },
];

function resposta(body: unknown, status = 200): Response {
  return { ok: status >= 200 && status < 300, status, json: async () => body } as unknown as Response;
}

export function mockIbge(opcoes: { falharPaises?: boolean; falharIndicadores?: boolean; rede?: boolean } = {}) {
  return vi.fn(async (input: RequestInfo | URL) => {
    if (opcoes.rede) throw new TypeError("Failed to fetch");
    const url = decodeURIComponent(String(input));
    if (url.includes("/indicadores/")) {
      if (opcoes.falharIndicadores) return resposta({}, 500);
      return resposta(indicadoresBrutos);
    }
    if (opcoes.falharPaises) return resposta({}, 500);
    return resposta(paisesBrutos);
  });
}
