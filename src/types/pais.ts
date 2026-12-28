export interface PaisBruto {
  id: { M49: number; "ISO-3166-1-ALPHA-2": string; "ISO-3166-1-ALPHA-3": string };
  nome: { abreviado: string; "abreviado-EN"?: string; "abreviado-ES"?: string };
  area?: { total?: string | null; unidade?: { nome?: string } | null } | null;
  localizacao?: {
    regiao?: { nome?: string } | null;
    "sub-regiao"?: { nome?: string } | null;
    "regiao-intermediaria"?: { nome?: string } | null;
  } | null;
  linguas?: { nome: string }[] | null;
  governo?: { capital?: { nome?: string } | null } | null;
  "unidades-monetarias"?: { id?: { "ISO-4217-ALPHA"?: string }; nome: string }[] | null;
  historico?: string | null;
}

export interface Pais {
  codigo: string;
  codigo3: string;
  m49: number;
  nome: string;
  nomeEn: string;
  nomeEs: string;
  areaKm2: number | null;
  regiao: string;
  subRegiao: string;
  regiaoIntermediaria: string | null;
  capital: string | null;
  linguas: string[];
  moedas: string[];
  historico: string;
}

export type OrdemPaises = "nome" | "area-desc" | "area-asc";

export interface PontoSerie {
  ano: number;
  valor: number;
}

export interface IndicadorPais {
  codigo: string;
  nome: string;
  pontos: PontoSerie[];
  ultimo: PontoSerie | null;
}

export interface Indicador {
  id: number;
  nome: string;
  unidade: string;
  paises: Record<string, IndicadorPais>;
}

export interface IndicadorBruto {
  id: number;
  indicador: string;
  unidade?: { id?: string } | null;
  series?: {
    pais: { id: string; nome: string };
    serie: Record<string, string | null>[];
  }[];
}
