# Explorador de países do IBGE

Explorador e comparador de países **em português** construído com **Vue 3.5.48** (`<script setup lang="ts">`, Composition API + composables) e **TypeScript**, consumindo a **API de Países do IBGE** (com CORS liberado e sem chave de API).

![Preview](docs/screenshot.png)

## Funcionalidades

- **Lista dos 193 países** com bandeira, região e área, com rolagem própria.
- **Busca por nome** (em português, inglês ou espanhol, ignorando acentos), capital, código ISO ou sub-região.
- **Filtro por região** (África, América, Ásia, Europa e Oceania), ordenação por nome ou área e filtro "Somente favoritos".
- **Ficha do país**: capital, área, posição por área, participação na área total listada, região, sub-região, região intermediária, línguas, moedas com código ISO 4217 e histórico dividido em parágrafos.
- **Comparador lado a lado** de até 4 países com capital, área, localização, línguas, moeda e os indicadores oficiais **PIB per capita**, **PIB total** e **gastos públicos com educação**, usando o valor mais recente disponível (ano entre parênteses), barras proporcionais e destaque do maior valor.
- **Favoritos** e **comparação** salvos no `localStorage`.
- **Estados de carregamento, erro com nova tentativa e estado vazio**, inclusive erro específico dos indicadores.
- Layout responsivo com tema escuro e interface em português (pt-BR).

## API utilizada

- `GET https://servicodados.ibge.gov.br/api/v1/paises/ALL` (lista de países)
- `GET https://servicodados.ibge.gov.br/api/v1/paises/{codigos}/indicadores/77819|77823|77827` (indicadores dos países comparados)

Observação: alguns países (por exemplo, a Argentina) não possuem séries de indicadores na API; nesses casos o comparador mostra "Sem dados".

## Stack

- **Vue 3.5.48** (Composition API + `<script setup lang="ts">` + composables)
- **TypeScript 6** (modo estrito + `vue-tsc`)
- **Vite 8** + `@vitejs/plugin-vue`
- **Vitest 5** + `@vue/test-utils` + jsdom (testes com `fetch` mockado, sem rede)
- **ESLint** + `eslint-plugin-vue` + `typescript-eslint`
- **GitHub Actions** (CI em Node 22: lint, testes e build)

## Estrutura de pastas

```text
src/
├── components/ (PaisDetalhe, ComparadorPaises, StatePanel)
├── composables/ (useLocalStorage)
├── services/ (ibgePaisesApi, http)
├── types/ (pais)
├── utils/ (paises: mapeamento, busca, ordenação, indicadores e formatação)
├── test/ (fixtures)
├── config.ts (país inicial, comparação inicial, indicadores e chaves do localStorage)
├── App.vue
├── main.ts
└── style.css
```

## Como rodar

```bash
npm install
npm run dev      # servidor de desenvolvimento
npm run lint     # ESLint
npm test         # testes unitários e de componente
npm run build    # checagem de tipos + build de produção
npm run preview  # pré-visualiza o build
```

Nenhuma chave de API é necessária.
