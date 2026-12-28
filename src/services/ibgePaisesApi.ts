import type { Indicador, IndicadorBruto, Pais, PaisBruto } from "../types/pais";
import { mapearIndicadores, mapearPais } from "../utils/paises";
import { ApiError, fetchJson } from "./http";

export const IBGE_PAISES_BASE = "https://servicodados.ibge.gov.br/api/v1/paises";

export async function buscarPaises(signal?: AbortSignal): Promise<Pais[]> {
  const dados = await fetchJson(`${IBGE_PAISES_BASE}/ALL`, "API de Países do IBGE", signal);
  if (!Array.isArray(dados)) throw new ApiError("A API de Países do IBGE devolveu um formato inesperado.");
  return (dados as PaisBruto[]).filter((p) => p?.id?.["ISO-3166-1-ALPHA-2"] && p?.nome?.abreviado).map(mapearPais);
}

export async function buscarIndicadores(
  codigos: string[],
  indicadores: readonly number[],
  signal?: AbortSignal,
): Promise<Indicador[]> {
  if (codigos.length === 0) return [];
  const paises = codigos.map(encodeURIComponent).join("|");
  const ids = indicadores.join("|");
  const dados = await fetchJson(
    `${IBGE_PAISES_BASE}/${paises}/indicadores/${ids}`,
    "API de Países do IBGE",
    signal,
  );
  if (!Array.isArray(dados)) throw new ApiError("A API de Países do IBGE devolveu indicadores em formato inesperado.");
  return mapearIndicadores(dados as IndicadorBruto[]);
}
