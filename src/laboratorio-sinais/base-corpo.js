import { FORMATO_CORPO, quadroCorpoValido, TAMANHO_CORPO } from './corpo.js'

/*
 * Base de exemplos com as duas mãos e o corpo (public/sinais-duas-maos.json).
 *
 *   { versao: 2, formato: 'maos-pose-v1', mao, exemplos: [{ sinal, proporcao, quadros }] }
 *   proporcao = largura/altura do vídeo na coleta (para x e y terem a mesma unidade).
 *   quadros = até QUADROS_POR_EXEMPLO quadros de corpo.js (170 números cada).
 * A configuração (public/sinais-duas-maos-config.json) tem o mesmo formato da
 * de sinais-config.json e é validada por validarConfigSinais() (base.js).
 *
 * Funções
 *   criarBaseCorpo(mao?) → base vazia
 *   compactarQuadros(quadros, maximo?) → no máximo `maximo` quadros, escolhidos a
 *     intervalos iguais (primeiro e último sempre ficam). Sem inventar quadros.
 *   validarBaseCorpo(dados, config) → cópia validada só com os campos conhecidos
 *   paraExportarCorpo(base) → cópia com números arredondados (arquivo menor)
 */

export const VERSAO_BASE_CORPO = 2
export const LIMITE_EXEMPLOS_CORPO = 1000
export const QUADROS_POR_EXEMPLO = 64

export function criarBaseCorpo(mao = 'Right') {
  return { versao: VERSAO_BASE_CORPO, formato: FORMATO_CORPO, mao, exemplos: [] }
}

export function compactarQuadros(quadros, maximo = QUADROS_POR_EXEMPLO) {
  if (!Number.isInteger(maximo) || maximo < 2) throw new RangeError('maximo deve ser um inteiro maior ou igual a 2.')
  if (quadros.length <= maximo) return quadros.map(q => [...q])
  return Array.from({ length: maximo }, (_, i) => [...quadros[Math.round(i * (quadros.length - 1) / (maximo - 1))]])
}

export function validarBaseCorpo(dados, config) {
  if (!dados || dados.versao !== VERSAO_BASE_CORPO || dados.formato !== FORMATO_CORPO || dados.mao !== config.mao) {
    throw new Error('Base incompatível: confira versão, formato (maos-pose-v1) e mão configurada.')
  }
  if (!Array.isArray(dados.exemplos) || dados.exemplos.length > LIMITE_EXEMPLOS_CORPO) {
    throw new Error(`A base deve ter no máximo ${LIMITE_EXEMPLOS_CORPO} exemplos.`)
  }
  const ids = new Set(config.sinais.map(s => s.id))
  const exemplos = dados.exemplos.map(e => {
    const proporcaoValida = Number.isFinite(e?.proporcao) && e.proporcao >= 0.2 && e.proporcao <= 5
    if (!e || !ids.has(e.sinal) || !proporcaoValida || !Array.isArray(e.quadros) || e.quadros.length < 2 ||
        e.quadros.length > QUADROS_POR_EXEMPLO || !e.quadros.every(quadroCorpoValido)) {
      throw new Error(`Exemplo inválido: use um sinal da configuração, a proporção do vídeo e de 2 a ${QUADROS_POR_EXEMPLO} quadros de ${TAMANHO_CORPO} números.`)
    }
    return { sinal: e.sinal, proporcao: e.proporcao, quadros: e.quadros.map(q => [...q]) }
  })
  return { ...criarBaseCorpo(config.mao), exemplos }
}

export function paraExportarCorpo(base) {
  const arredondar = valor => Math.round(valor * 1e4) / 1e4
  return {
    ...base,
    exemplos: base.exemplos.map(e => ({ sinal: e.sinal, proporcao: arredondar(e.proporcao), quadros: e.quadros.map(q => q.map(arredondar)) })),
  }
}
