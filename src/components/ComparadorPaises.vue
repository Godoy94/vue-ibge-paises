<script setup lang="ts">
import { computed } from "vue";
import type { Indicador, Pais } from "../types/pais";
import { bandeira, formatarArea, formatarIndicador, formatarLista, liderIndicador } from "../utils/paises";

const props = defineProps<{
  paises: Pais[];
  indicadores: Indicador[];
  carregando: boolean;
  erro: string | null;
}>();

const emit = defineEmits<{ remover: [codigo: string]; limpar: []; tentar: []; abrir: [codigo: string] }>();

const codigos = computed(() => props.paises.map((p) => p.codigo));

function valorIndicador(ind: Indicador, codigo: string): string {
  const ultimo = ind.paises[codigo]?.ultimo ?? null;
  if (!ultimo) return "Sem dados";
  return `${formatarIndicador(ultimo.valor, ind.unidade)} (${ultimo.ano})`;
}

function larguraBarra(ind: Indicador, codigo: string): string {
  const valores = codigos.value.map((c) => ind.paises[c]?.ultimo?.valor ?? 0);
  const max = Math.max(...valores, 0);
  const v = ind.paises[codigo]?.ultimo?.valor ?? 0;
  return max > 0 ? `${Math.max(2, (v / max) * 100)}%` : "0%";
}
</script>

<template>
  <section class="painel comparador" aria-label="Comparador de países" data-test="comparador">
    <div class="comparador-topo">
      <h2>⚖️ Comparador lado a lado <span class="selo">{{ paises.length }}</span></h2>
      <button v-if="paises.length" type="button" class="btn btn-sm" data-test="limpar-comparacao" @click="emit('limpar')">
        Limpar comparação
      </button>
    </div>

    <p v-if="!paises.length" class="muted" data-test="comparador-vazio">
      Selecione até 4 países na lista ou na ficha para comparar área, localização e indicadores oficiais do IBGE.
    </p>

    <div v-else class="tabela-wrap">
      <table class="tabela tabela-comparador">
        <thead>
          <tr>
            <th scope="col">Indicador</th>
            <th v-for="p in paises" :key="p.codigo" scope="col" data-test="coluna-pais">
              <button type="button" class="link-botao" @click="emit('abrir', p.codigo)">{{ bandeira(p.codigo) }} {{ p.nome }}</button>
              <button
                type="button"
                class="btn-icone"
                :aria-label="`Remover ${p.nome} da comparação`"
                @click="emit('remover', p.codigo)"
              >
                ✕
              </button>
            </th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">Capital</th>
            <td v-for="p in paises" :key="p.codigo">{{ p.capital ?? "Não informada" }}</td>
          </tr>
          <tr>
            <th scope="row">Área</th>
            <td v-for="p in paises" :key="p.codigo" data-test="comp-area">{{ formatarArea(p.areaKm2) }}</td>
          </tr>
          <tr>
            <th scope="row">Região / sub-região</th>
            <td v-for="p in paises" :key="p.codigo">{{ p.regiao }} · {{ p.subRegiao }}</td>
          </tr>
          <tr>
            <th scope="row">Línguas</th>
            <td v-for="p in paises" :key="p.codigo">{{ formatarLista(p.linguas) }}</td>
          </tr>
          <tr>
            <th scope="row">Moeda</th>
            <td v-for="p in paises" :key="p.codigo">{{ formatarLista(p.moedas) }}</td>
          </tr>
          <tr v-if="carregando">
            <td :colspan="paises.length + 1" class="muted" data-test="indicadores-carregando">Carregando indicadores oficiais...</td>
          </tr>
          <tr v-else-if="erro">
            <td :colspan="paises.length + 1" data-test="indicadores-erro">
              <span class="erro-inline">{{ erro }}</span>
              <button type="button" class="btn btn-sm" @click="emit('tentar')">Tentar novamente</button>
            </td>
          </tr>
          <tr v-for="ind in carregando || erro ? [] : indicadores" :key="ind.id" data-test="linha-indicador">
            <th scope="row">{{ ind.nome }}</th>
            <td v-for="p in paises" :key="p.codigo" data-test="valor-indicador">
              <span :class="{ lider: liderIndicador(ind, codigos) === p.codigo && paises.length > 1 }">
                {{ valorIndicador(ind, p.codigo) }}
              </span>
              <span class="barra-valor" aria-hidden="true"><span :style="{ width: larguraBarra(ind, p.codigo) }"></span></span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <p v-if="paises.length" class="meta nota">
      Indicadores: valor mais recente disponível na API de Países do IBGE (ano entre parênteses). O maior valor aparece destacado.
    </p>
  </section>
</template>
