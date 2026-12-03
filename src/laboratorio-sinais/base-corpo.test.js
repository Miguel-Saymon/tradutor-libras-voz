import { existsSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import configArquivo from '../../public/sinais-duas-maos-config.json'
import baseArquivo from '../../public/sinais-duas-maos.json'
import { validarConfigSinais } from './base.js'
import { compactarQuadros, criarBaseCorpo, paraExportarCorpo, QUADROS_POR_EXEMPLO, validarBaseCorpo } from './base-corpo.js'
import { exemploCorpo } from './corpo-sintetico.js'
import { FORMATO_CORPO } from './corpo.js'
import { criarReconhecedorCorpo } from './reconhecedor-corpo.js'

const config = validarConfigSinais(configArquivo)
const exemplo = (sinal = 'obrigado') => { const e = exemploCorpo(sinal); return { ...e, quadros: compactarQuadros(e.quadros) } }

describe('configuração dos 10 sinais', () => {
  it('tem as 10 expressões do Voz → Libras, com vídeos que existem', () => {
    expect(config.sinais.map(s => s.id)).toEqual(['oi', 'tchau', 'sim', 'nao', 'tudo-bem', 'bom-dia', 'boa-tarde', 'boa-noite', 'obrigado', 'por-favor'])
    expect(config.sinais.map(s => s.palavra)).toContain('por favor')
    for (const sinal of config.sinais) expect(existsSync(new URL(`../../public/sinais/${sinal.video}`, import.meta.url))).toBe(true)
  })
})

describe('compactar os quadros de um exemplo', () => {
  it('mantém até o máximo, sem inventar quadros, com o primeiro e o último', () => {
    const quadros = Array.from({ length: 150 }, (_, i) => [i])
    const compactos = compactarQuadros(quadros)
    expect(compactos).toHaveLength(QUADROS_POR_EXEMPLO)
    expect(compactos[0]).toEqual([0])
    expect(compactos.at(-1)).toEqual([149])
    expect(compactos.every(([i]) => Number.isInteger(i))).toBe(true)
    const passos = compactos.slice(1).map(([i], k) => i - compactos[k][0])
    expect(Math.max(...passos) - Math.min(...passos)).toBeLessThanOrEqual(1)
  })
  it('trechos curtos ficam inteiros (em cópia)', () => {
    const quadros = [[1], [2], [3]]
    const copia = compactarQuadros(quadros, 10)
    expect(copia).toEqual(quadros)
    copia[0][0] = 9
    expect(quadros[0][0]).toBe(1)
    expect(() => compactarQuadros(quadros, 1)).toThrow()
  })
})

describe('base com as duas mãos e o corpo', () => {
  it('aceita o arquivo publicado, preservando todos os quadros', () => {
    expect(validarBaseCorpo(baseArquivo, config)).toEqual(baseArquivo)
    expect(baseArquivo.formato).toBe(FORMATO_CORPO)
  })

  it('os exemplos reais publicados se reconhecem entre si (deixando cada um de fora)', () => {
    const { acertos, total, porSinal } = criarReconhecedorCorpo(baseArquivo.exemplos, { mao: config.mao }).avaliar()
    expect(total).toBe(baseArquivo.exemplos.length)
    // Base de 03/12/2026: 231 exemplos da pessoa fluente em Libras (celular em pé) + 9 Obrigados
    // gravados no notebook. 227 de 240 (94,6%) com k=1, pesoSegunda 3 e a mão principal pela altura.
    // Se cair abaixo de 90%, alguma mudança piorou o reconhecimento.
    expect(acertos / total).toBeGreaterThanOrEqual(0.9)
    for (const sinal of config.sinais) expect(porSinal[sinal.id]?.total ?? 0).toBeGreaterThan(0)
  }, 120_000)

  it('o Obrigado feito no notebook é reconhecido só com os exemplos do celular', () => {
    // O caso que falhava: a mão de apoio, no peito, era escolhida como principal.
    const celular = baseArquivo.exemplos.filter(e => e.proporcao < 1)
    const notebook = baseArquivo.exemplos.filter(e => e.proporcao > 1 && e.sinal === 'obrigado')
    expect(notebook.length).toBeGreaterThan(0)
    const reconhecedor = criarReconhecedorCorpo(celular, { mao: config.mao })
    const certos = notebook.filter(e => { const r = reconhecedor.classificar(e); return r.aceito && r.sinal === 'obrigado' })
    expect(certos.length / notebook.length).toBeGreaterThanOrEqual(0.8)
  }, 120_000)

  it('exportar e importar preserva os quadros, sem compartilhar referências', () => {
    const base = { ...criarBaseCorpo(), exemplos: [exemplo('obrigado'), exemplo('sim')] }
    const importada = validarBaseCorpo(JSON.parse(JSON.stringify(paraExportarCorpo(base))), config)
    expect(importada.exemplos.map(e => [e.sinal, e.proporcao])).toEqual([['obrigado', 1], ['sim', 1]])
    importada.exemplos.forEach((e, i) => e.quadros.forEach((q, j) => q.forEach((v, d) => expect(v).toBeCloseTo(base.exemplos[i].quadros[j][d], 3))))
    importada.exemplos[0].quadros[0][1] = 99
    expect(base.exemplos[0].quadros[0][1]).not.toBe(99)
  })

  it('recusa versão, formato, mão, sinais, proporção e quadros incompatíveis', () => {
    const bom = exemplo()
    for (const dados of [null, {}, { ...criarBaseCorpo(), versao: 1 }, { ...criarBaseCorpo(), formato: 'outro' },
      { ...criarBaseCorpo(), mao: 'Left' }, { ...criarBaseCorpo(), exemplos: 'nada' }]) {
      expect(() => validarBaseCorpo(dados, config)).toThrow()
    }
    for (const e of [{ ...bom, sinal: 'desconhecido' }, { ...bom, proporcao: 0 }, { ...bom, proporcao: undefined },
      { ...bom, quadros: bom.quadros.slice(0, 1) }, { ...bom, quadros: Array(QUADROS_POR_EXEMPLO + 1).fill(bom.quadros[0]) },
      { ...bom, quadros: [...bom.quadros.slice(0, 5), [1, 2, 3]] }]) {
      expect(() => validarBaseCorpo({ ...criarBaseCorpo(), exemplos: [e] }, config)).toThrow()
    }
  })
})
