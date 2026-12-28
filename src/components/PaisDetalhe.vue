<script setup lang="ts">
import { computed } from "vue";
import type { Pais } from "../types/pais";
import {
  bandeira,
  formatarArea,
  formatarLista,
  formatarNumero,
  paragrafosHistorico,
  participacaoArea,
} from "../utils/paises";

const props = defineProps<{
  pais: Pais;
  todos: Pais[];
  favorito: boolean;
  naComparacao: boolean;
  comparacaoCheia: boolean;
}>();

const emit = defineEmits<{ favorito: []; comparar: [] }>();

const paragrafos = computed(() => paragrafosHistorico(props.pais.historico));
const participacao = computed(() => participacaoArea(props.pais, props.todos));
const posicaoArea = computed(() => {
  const ordenados = [...props.todos].filter((p) => p.areaKm2 !== null).sort((a, b) => (b.areaKm2 ?? 0) - (a.areaKm2 ?? 0));
  const idx = ordenados.findIndex((p) => p.codigo === props.pais.codigo);
  return idx === -1 ? null : idx + 1;
});
</script>

<template>
  <article class="painel detalhe" data-test="detalhe">
    <div class="detalhe-topo">
      <span class="bandeira-grande" aria-hidden="true">{{ bandeira(pais.codigo) }}</span>
      <div class="crescer">
        <h2 class="nome-pais" data-test="detalhe-nome">{{ pais.nome }}</h2>
        <p class="meta">{{ pais.nomeEn }} · {{ pais.nomeEs }} · {{ pais.codigo }} / {{ pais.codigo3 }} · M49 {{ pais.m49 }}</p>
      </div>
      <div class="detalhe-acoes">
        <button type="button" class="btn" :class="{ 'btn-primary': favorito }" data-test="btn-favorito" @click="emit('favorito')">
          {{ favorito ? "★ Favorito" : "☆ Favoritar" }}
        </button>
        <button
          type="button"
          class="btn"
          data-test="btn-comparar"
          :disabled="!naComparacao && comparacaoCheia"
          @click="emit('comparar')"
        >
          {{ naComparacao ? "Remover da comparação" : "＋ Comparar" }}
        </button>
      </div>
    </div>

    <dl class="ficha dados-pais">
      <div>
        <dt>Capital</dt>
        <dd data-test="capital">{{ pais.capital ?? "Não informada" }}</dd>
      </div>
      <div>
        <dt>Área</dt>
        <dd data-test="area">{{ formatarArea(pais.areaKm2) }}</dd>
      </div>
      <div>
        <dt>Posição por área</dt>
        <dd data-test="posicao-area">{{ posicaoArea ? `${posicaoArea}º de ${todos.length}` : "Não informada" }}</dd>
      </div>
      <div>
        <dt>Participação na área listada</dt>
        <dd>{{ participacao === null ? "Não informada" : `${formatarNumero(participacao, 2)}%` }}</dd>
      </div>
      <div>
        <dt>Região</dt>
        <dd data-test="regiao">{{ pais.regiao }}</dd>
      </div>
      <div>
        <dt>Sub-região</dt>
        <dd>{{ pais.subRegiao }}</dd>
      </div>
      <div v-if="pais.regiaoIntermediaria">
        <dt>Região intermediária</dt>
        <dd>{{ pais.regiaoIntermediaria }}</dd>
      </div>
      <div>
        <dt>Línguas</dt>
        <dd data-test="linguas">{{ formatarLista(pais.linguas) }}</dd>
      </div>
      <div>
        <dt>Moeda</dt>
        <dd data-test="moedas">{{ formatarLista(pais.moedas) }}</dd>
      </div>
    </dl>

    <section class="bloco">
      <h3>Histórico</h3>
      <div v-if="paragrafos.length" class="historico" data-test="historico">
        <p v-for="(p, i) in paragrafos" :key="i">{{ p }}</p>
      </div>
      <p v-else class="muted">Histórico não disponível.</p>
    </section>
  </article>
</template>
