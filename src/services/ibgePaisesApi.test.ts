import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "./http";
import { IBGE_PAISES_BASE, buscarIndicadores, buscarPaises } from "./ibgePaisesApi";
import { mockIbge } from "../test/fixtures";

afterEach(() => vi.unstubAllGlobals());

describe("API de Países do IBGE", () => {
  it("busca todos os países", async () => {
    const fetchMock = mockIbge();
    vi.stubGlobal("fetch", fetchMock);
    const paises = await buscarPaises();
    expect(paises).toHaveLength(6);
    expect(String(fetchMock.mock.calls[0][0])).toBe(`${IBGE_PAISES_BASE}/ALL`);
  });

  it("busca indicadores unindo códigos com |", async () => {
    const fetchMock = mockIbge();
    vi.stubGlobal("fetch", fetchMock);
    const inds = await buscarIndicadores(["BR", "PT"], [77823, 77827]);
    expect(inds).toHaveLength(3);
    expect(String(fetchMock.mock.calls[0][0])).toBe(`${IBGE_PAISES_BASE}/BR|PT/indicadores/77823|77827`);
  });

  it("não chama a API sem países", async () => {
    const fetchMock = mockIbge();
    vi.stubGlobal("fetch", fetchMock);
    expect(await buscarIndicadores([], [77823])).toEqual([]);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("informa erro HTTP", async () => {
    vi.stubGlobal("fetch", mockIbge({ falharPaises: true }));
    await expect(buscarPaises()).rejects.toMatchObject({ status: 500 });
  });

  it("informa falha de rede", async () => {
    vi.stubGlobal("fetch", mockIbge({ rede: true }));
    await expect(buscarPaises()).rejects.toThrow(/conectar/);
  });

  it("rejeita formato inesperado", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => ({ ok: true, status: 200, json: async () => ({}) }) as unknown as Response));
    await expect(buscarPaises()).rejects.toBeInstanceOf(ApiError);
    await expect(buscarIndicadores(["BR"], [77823])).rejects.toBeInstanceOf(ApiError);
  });
});
