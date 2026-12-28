export const CHAVE_FAVORITOS = "vue-ibge-paises:favoritos";
export const CHAVE_COMPARADOR = "vue-ibge-paises:comparador";

/** País exibido ao abrir a página. */
export const PAIS_INICIAL = "BR";
/** Comparação inicial (lado a lado) exibida ao abrir a página. */
export const COMPARACAO_INICIAL = ["BR", "PT", "JP"];
export const MAX_COMPARACAO = 4;

export const INDICADORES = [
  { id: 77823, rotulo: "PIB per capita" },
  { id: 77827, rotulo: "PIB total" },
  { id: 77819, rotulo: "Gastos públicos com educação" },
] as const;
