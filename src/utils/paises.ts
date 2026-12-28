import type { Indicador, IndicadorBruto, OrdemPaises, Pais, PaisBruto, PontoSerie } from "../types/pais";

/** Converte números do IBGE em texto com vírgula decimal (ex.: "8509360,850" ou "442,6"). */
export function numeroIbge(valor: string | number | null | undefined): number | null {
  if (valor === null || valor === undefined || valor === "") return null;
  if (typeof valor === "number") return Number.isFinite(valor) ? valor : null;
  const n = Number(valor.replace(/\./g, "").replace(",", "."));
  return Number.isFinite(n) ? n : null;
}

export function mapearPais(p: PaisBruto): Pais {
  const loc = p.localizacao ?? {};
  return {
    codigo: p.id["ISO-3166-1-ALPHA-2"],
    codigo3: p.id["ISO-3166-1-ALPHA-3"],
    m49: p.id.M49,
    nome: p.nome.abreviado,
    nomeEn: p.nome["abreviado-EN"] ?? "",
    nomeEs: p.nome["abreviado-ES"] ?? "",
    areaKm2: numeroIbge(p.area?.total),
    regiao: loc.regiao?.nome ?? "Não informada",
    subRegiao: loc["sub-regiao"]?.nome ?? "Não informada",
    regiaoIntermediaria: loc["regiao-intermediaria"]?.nome ?? null,
    capital: p.governo?.capital?.nome ?? null,
    linguas: (p.linguas ?? []).map((l) => l.nome),
    moedas: (p["unidades-monetarias"] ?? []).map((m) =>
      m.id?.["ISO-4217-ALPHA"] ? `${m.nome} (${m.id["ISO-4217-ALPHA"]})` : m.nome,
    ),
    historico: (p.historico ?? "").trim(),
  };
}

/** Bandeira em emoji a partir do código ISO alpha-2. */
export function bandeira(codigo: string): string {
  if (!/^[A-Za-z]{2}$/.test(codigo)) return "🏳️";
  return String.fromCodePoint(...[...codigo.toUpperCase()].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65));
}

export function normalizarTexto(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("pt-BR")
    .trim();
}

export function listarRegioes(paises: Pais[]): string[] {
  return [...new Set(paises.map((p) => p.regiao))].sort((a, b) => a.localeCompare(b, "pt-BR"));
}

export function filtrarPaises(paises: Pais[], termo: string, regiao: string, favoritos?: string[]): Pais[] {
  const t = normalizarTexto(termo);
  return paises.filter((p) => {
    if (regiao !== "todas" && p.regiao !== regiao) return false;
    if (favoritos && !favoritos.includes(p.codigo)) return false;
    if (!t) return true;
    return [p.nome, p.nomeEn, p.nomeEs, p.codigo, p.codigo3, p.capital ?? "", p.subRegiao, p.regiao]
      .map(normalizarTexto)
      .some((campo) => campo.includes(t));
  });
}

export function ordenarPaises(paises: Pais[], ordem: OrdemPaises): Pais[] {
  const lista = [...paises];
  if (ordem === "nome") return lista.sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
  const fator = ordem === "area-desc" ? -1 : 1;
  return lista.sort((a, b) => {
    if (a.areaKm2 === null) return 1;
    if (b.areaKm2 === null) return -1;
    return (a.areaKm2 - b.areaKm2) * fator;
  });
}

export function formatarNumero(n: number | null, casas = 0): string {
  if (n === null || !Number.isFinite(n)) return "Não informado";
  return new Intl.NumberFormat("pt-BR", { maximumFractionDigits: casas, minimumFractionDigits: 0 }).format(n);
}

export function formatarArea(km2: number | null): string {
  if (km2 === null) return "Não informada";
  return `${formatarNumero(km2, 1)} km²`;
}

export function formatarLista(itens: string[]): string {
  return itens.length ? itens.join(", ") : "Não informado";
}

/** Divide o histórico em parágrafos, corrigindo frases coladas pelo IBGE (ex.: "Atlântico.Tem"). */
export function paragrafosHistorico(texto: string, frasesPorParagrafo = 4): string[] {
  if (!texto.trim()) return [];
  const frases = texto
    .replace(/([.!?])(?=[A-ZÁÉÍÓÚÂÊÔÃÕÇ])/g, "$1 ")
    .split(/(?<=[.!?])\s+/)
    .map((f) => f.trim())
    .filter(Boolean);
  const paragrafos: string[] = [];
  for (let i = 0; i < frases.length; i += frasesPorParagrafo) {
    paragrafos.push(frases.slice(i, i + frasesPorParagrafo).join(" "));
  }
  return paragrafos;
}

export function alternarFavorito(favoritos: string[], codigo: string): string[] {
  return favoritos.includes(codigo) ? favoritos.filter((c) => c !== codigo) : [...favoritos, codigo];
}

export function alternarComparacao(comparacao: string[], codigo: string, maximo: number): string[] {
  if (comparacao.includes(codigo)) return comparacao.filter((c) => c !== codigo);
  if (comparacao.length >= maximo) return comparacao;
  return [...comparacao, codigo];
}

/** Extrai pontos anuais (ignora períodos como "1990-1995" e valores nulos). */
export function pontosAnuais(serie: Record<string, string | null>[]): PontoSerie[] {
  const pontos: PontoSerie[] = [];
  for (const item of serie) {
    for (const [chave, valor] of Object.entries(item)) {
      if (!/^\d{4}$/.test(chave) || valor === null || valor === "") continue;
      const n = Number(valor);
      if (Number.isFinite(n)) pontos.push({ ano: Number(chave), valor: n });
    }
  }
  return pontos.sort((a, b) => a.ano - b.ano);
}

export function mapearIndicadores(brutos: IndicadorBruto[]): Indicador[] {
  return brutos.map((b) => {
    const paises: Indicador["paises"] = {};
    for (const s of b.series ?? []) {
      const pontos = pontosAnuais(s.serie ?? []);
      paises[s.pais.id] = {
        codigo: s.pais.id,
        nome: s.pais.nome,
        pontos,
        ultimo: pontos.length ? pontos[pontos.length - 1] : null,
      };
    }
    return {
      id: b.id,
      nome: b.indicador.replace(/^.*? - /, ""),
      unidade: b.unidade?.id ?? "",
      paises,
    };
  });
}

export function formatarIndicador(valor: number | null, unidade: string): string {
  if (valor === null) return "Sem dados";
  if (unidade === "US$") {
    if (Math.abs(valor) >= 1e12) return `US$ ${formatarNumero(valor / 1e12, 2)} tri`;
    if (Math.abs(valor) >= 1e9) return `US$ ${formatarNumero(valor / 1e9, 1)} bi`;
    if (Math.abs(valor) >= 1e6) return `US$ ${formatarNumero(valor / 1e6, 1)} mi`;
    return `US$ ${formatarNumero(valor, 0)}`;
  }
  if (unidade === "% do PIB") return `${formatarNumero(valor, 2)}% do PIB`;
  return `${formatarNumero(valor, 2)} ${unidade}`.trim();
}

/** Código do país com o maior valor mais recente do indicador. */
export function liderIndicador(indicador: Indicador, codigos: string[]): string | null {
  let lider: string | null = null;
  let maior = -Infinity;
  for (const c of codigos) {
    const v = indicador.paises[c]?.ultimo?.valor;
    if (v !== undefined && v > maior) {
      maior = v;
      lider = c;
    }
  }
  return lider;
}

/** Densidade demográfica aproximada não é fornecida; calcula participação da área em relação ao total listado. */
export function participacaoArea(pais: Pais, paises: Pais[]): number | null {
  if (pais.areaKm2 === null) return null;
  const total = paises.reduce((acc, p) => acc + (p.areaKm2 ?? 0), 0);
  return total > 0 ? (pais.areaKm2 / total) * 100 : null;
}
