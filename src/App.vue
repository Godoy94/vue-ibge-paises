<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import ComparadorPaises from "./components/ComparadorPaises.vue";
import PaisDetalhe from "./components/PaisDetalhe.vue";
import StatePanel from "./components/StatePanel.vue";
import { useLocalStorage } from "./composables/useLocalStorage";
import {
  CHAVE_COMPARADOR,
  CHAVE_FAVORITOS,
  COMPARACAO_INICIAL,
  INDICADORES,
  MAX_COMPARACAO,
  PAIS_INICIAL,
} from "./config";
import { mensagemDeErro } from "./services/http";
import { buscarIndicadores, buscarPaises } from "./services/ibgePaisesApi";
import type { Indicador, OrdemPaises, Pais } from "./types/pais";
import {
  alternarComparacao,
  alternarFavorito,
  bandeira,
  filtrarPaises,
  formatarArea,
  listarRegioes,
  ordenarPaises,
} from "./utils/paises";

const paises = ref<Pais[]>([]);
const carregando = ref(true);
const erro = ref<string | null>(null);

const termo = ref("");
const regiao = ref("todas");
const ordem = ref<OrdemPaises>("nome");
const somenteFavoritos = ref(false);

const selecionado = ref<string>(PAIS_INICIAL);
const favoritos = useLocalStorage<string[]>(CHAVE_FAVORITOS, []);
const comparacao = useLocalStorage<string[]>(CHAVE_COMPARADOR, [...COMPARACAO_INICIAL]);

const indicadores = ref<Indicador[]>([]);
const carregandoIndicadores = ref(false);
const erroIndicadores = ref<string | null>(null);

const regioes = computed(() => listarRegioes(paises.value));
const filtrados = computed(() =>
  ordenarPaises(
    filtrarPaises(paises.value, termo.value, regiao.value, somenteFavoritos.value ? favoritos.value : undefined),
    ordem.value,
  ),
);
const paisSelecionado = computed(() => paises.value.find((p) => p.codigo === selecionado.value) ?? null);
const paisesComparacao = computed(() =>
  comparacao.value.map((c) => paises.value.find((p) => p.codigo === c)).filter((p): p is Pais => Boolean(p)),
);
const comparacaoCheia = computed(() => comparacao.value.length >= MAX_COMPARACAO);
const maiorPais = computed(() => ordenarPaises(paises.value, "area-desc")[0] ?? null);

async function carregarPaises() {
  carregando.value = true;
  erro.value = null;
  try {
    paises.value = await buscarPaises();
    comparacao.value = comparacao.value.filter((c) => paises.value.some((p) => p.codigo === c)).slice(0, MAX_COMPARACAO);
    if (!paises.value.some((p) => p.codigo === selecionado.value) && paises.value.length) {
      selecionado.value = paises.value[0].codigo;
    }
  } catch (err) {
    erro.value = mensagemDeErro(err);
    paises.value = [];
  } finally {
    carregando.value = false;
  }
}

let controladorIndicadores: AbortController | null = null;

async function carregarIndicadores() {
  controladorIndicadores?.abort();
  if (comparacao.value.length === 0) {
    indicadores.value = [];
    return;
  }
  controladorIndicadores = new AbortController();
  const signal = controladorIndicadores.signal;
  carregandoIndicadores.value = true;
  erroIndicadores.value = null;
  try {
    indicadores.value = await buscarIndicadores(
      comparacao.value,
      INDICADORES.map((i) => i.id),
      signal,
    );
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") return;
    erroIndicadores.value = mensagemDeErro(err);
    indicadores.value = [];
  } finally {
    if (!signal.aborted) carregandoIndicadores.value = false;
  }
}

function alternarFav(codigo: string) {
  favoritos.value = alternarFavorito(favoritos.value, codigo);
}

function alternarComp(codigo: string) {
  comparacao.value = alternarComparacao(comparacao.value, codigo, MAX_COMPARACAO);
}

function limparFiltros() {
  termo.value = "";
  regiao.value = "todas";
  somenteFavoritos.value = false;
  ordem.value = "nome";
}

watch(comparacao, () => carregarIndicadores(), { deep: true });

onMounted(async () => {
  await carregarPaises();
  await carregarIndicadores();
});
</script>

<template>
  <div class="app">
    <header class="hero">
      <div>
        <p class="eyebrow">🌎 IBGE · Países</p>
        <h1>Explorador de países do IBGE</h1>
        <p class="subtitulo">
          Explore e compare países em português com dados oficiais do IBGE: área, localização, línguas, moeda,
          histórico e indicadores econômicos lado a lado.
        </p>
      </div>
      <dl class="hero-stats" aria-label="Resumo">
        <div>
          <dt>Países</dt>
          <dd data-test="stat-paises">{{ paises.length }}</dd>
        </div>
        <div>
          <dt>Favoritos</dt>
          <dd data-test="stat-favoritos">{{ favoritos.length }}</dd>
        </div>
        <div>
          <dt>Na comparação</dt>
          <dd data-test="stat-comparacao">{{ comparacao.length }}</dd>
        </div>
      </dl>
    </header>

    <StatePanel v-if="carregando" kind="loading" message="Carregando países do IBGE..." />
    <StatePanel v-else-if="erro" kind="error" :message="erro" @retry="carregarPaises" />

    <template v-else>
      <div class="barra filtros">
        <label class="campo campo-busca">
          <span class="sr-only">Buscar país</span>
          <input v-model="termo" type="search" placeholder="Buscar por nome, capital, código ou sub-região" data-test="busca" />
        </label>
        <label class="campo">
          <span class="sr-only">Região</span>
          <select v-model="regiao" data-test="filtro-regiao" aria-label="Filtrar por região">
            <option value="todas">Todas as regiões</option>
            <option v-for="r in regioes" :key="r" :value="r">{{ r }}</option>
          </select>
        </label>
        <label class="campo">
          <span class="sr-only">Ordenação</span>
          <select v-model="ordem" data-test="ordem" aria-label="Ordenar">
            <option value="nome">Nome (A–Z)</option>
            <option value="area-desc">Maior área</option>
            <option value="area-asc">Menor área</option>
          </select>
        </label>
        <label class="check">
          <input v-model="somenteFavoritos" type="checkbox" data-test="somente-favoritos" />
          Somente favoritos
        </label>
        <p class="contagem muted" data-test="contagem">Mostrando {{ filtrados.length }} de {{ paises.length }} países</p>
      </div>

      <ComparadorPaises
        class="comparador-secao"
        :paises="paisesComparacao"
        :indicadores="indicadores"
        :carregando="carregandoIndicadores"
        :erro="erroIndicadores"
        @remover="alternarComp"
        @limpar="comparacao = []"
        @tentar="carregarIndicadores"
        @abrir="selecionado = $event"
      />


      <div class="layout layout-paises">
        <section class="painel lista-paises" aria-label="Lista de países">
          <div v-if="filtrados.length" class="grade-paises" data-test="lista">
            <article
              v-for="p in filtrados"
              :key="p.codigo"
              class="card pais-card"
              :class="{ selecionado: p.codigo === selecionado, comparado: comparacao.includes(p.codigo) }"
              data-test="pais-card"
            >
              <button type="button" class="pais-botao" data-test="abrir-pais" @click="selecionado = p.codigo">
                <span class="bandeira" aria-hidden="true">{{ bandeira(p.codigo) }}</span>
                <span class="pais-info">
                  <strong>{{ p.nome }}</strong>
                  <span class="meta">{{ p.regiao }} · {{ formatarArea(p.areaKm2) }}</span>
                </span>
              </button>
              <div class="pais-acoes">
                <button
                  type="button"
                  class="btn-icone estrela"
                  :class="{ ativa: favoritos.includes(p.codigo) }"
                  :aria-label="favoritos.includes(p.codigo) ? `Remover ${p.nome} dos favoritos` : `Favoritar ${p.nome}`"
                  :aria-pressed="favoritos.includes(p.codigo)"
                  data-test="fav-card"
                  @click="alternarFav(p.codigo)"
                >
                  {{ favoritos.includes(p.codigo) ? "★" : "☆" }}
                </button>
                <label class="check comparar-check">
                  <input
                    type="checkbox"
                    :checked="comparacao.includes(p.codigo)"
                    :disabled="!comparacao.includes(p.codigo) && comparacaoCheia"
                    :aria-label="`Comparar ${p.nome}`"
                    data-test="comp-card"
                    @change="alternarComp(p.codigo)"
                  />
                  Comparar
                </label>
              </div>
            </article>
          </div>
          <div v-else class="pilha">
            <StatePanel kind="empty" icon="🌎" message="Nenhum país encontrado com esses filtros." />
            <button type="button" class="btn" data-test="limpar-filtros" @click="limparFiltros">Limpar filtros</button>
          </div>
          <p v-if="maiorPais" class="meta nota">Maior país listado: {{ maiorPais.nome }} ({{ formatarArea(maiorPais.areaKm2) }}).</p>
        </section>

        <PaisDetalhe
          v-if="paisSelecionado"
          :pais="paisSelecionado"
          :todos="paises"
          :favorito="favoritos.includes(paisSelecionado.codigo)"
          :na-comparacao="comparacao.includes(paisSelecionado.codigo)"
          :comparacao-cheia="comparacaoCheia"
          @favorito="alternarFav(paisSelecionado.codigo)"
          @comparar="alternarComp(paisSelecionado.codigo)"
        />
      </div>
    </template>

    <footer class="rodape">
      Dados: <a href="https://servicodados.ibge.gov.br/api/docs/paises" target="_blank" rel="noopener">IBGE · API de Países</a>
      · Projeto de portfólio em Vue 3.5 + TypeScript.
    </footer>
  </div>
</template>
