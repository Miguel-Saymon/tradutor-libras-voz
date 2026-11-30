// Só resultados: nenhum vetor, imagem ou vídeo entra no relatório.
export const FORMAS_DESCONHECIDAS = [
  { id: 'forma-v', nome: 'Mão em V' },
  { id: 'polegar-cima', nome: 'Polegar para cima' },
  { id: 'mao-relaxada', nome: 'Mão relaxada' },
]

export function criarAvaliacao() {
  const resultados = []
  let ativa = null
  function iniciar(caso, contexto, agora = performance.now()) {
    if (!['notebook', 'celular'].includes(contexto.aparelho)) throw new Error('Selecione o aparelho.')
    ativa = { tipo: caso.tipo, alvo: caso.alvo, esperado: [...caso.esperado],
      aparelho: contexto.aparelho, parametros: { ...contexto.parametros },
      base: structuredClone(contexto.base), inicio: agora, ultimoQuadro: null, tempoComMaoMs: 0,
      quadrosComMao: 0, quadrosRejeitados: 0, aceitos: [] }
  }
  function observar(previsao, agora = performance.now()) {
    if (!ativa) return
    if (!previsao) { ativa.ultimoQuadro = null; return }
    if (ativa.ultimoQuadro !== null && agora - ativa.ultimoQuadro <= ativa.parametros.validadeQuadroMs) {
      ativa.tempoComMaoMs += Math.max(0, agora - ativa.ultimoQuadro)
    }
    ativa.ultimoQuadro = agora
    ativa.quadrosComMao++
    if (previsao.gesto === 'desconhecido') ativa.quadrosRejeitados++
  }
  function aceitar(previsao, agora = performance.now()) {
    if (ativa && previsao.gesto !== 'desconhecido') ativa.aceitos.push({
      gesto: previsao.gesto, confianca: previsao.confianca, aposMs: Math.round(agora - ativa.inicio),
    })
  }
  function registrar(agora = performance.now()) {
    if (!ativa) throw new Error('Inicie uma tentativa antes de registrar.')
    if (ativa.tempoComMaoMs < 2000 || ativa.quadrosComMao < ativa.parametros.quadrosSeguidos * Math.max(1, ativa.esperado.length)) {
      throw new Error('Observe por pelo menos 2 segundos e mantenha a mão inteira no enquadramento por mais quadros.')
    }
    const sequencia = ativa.aceitos.map(a => a.gesto)
    const { inicio, ultimoQuadro, ...dados } = ativa
    const resultado = { ...dados, duracaoMs: Math.round(agora - inicio), data: new Date().toISOString(),
      acerto: JSON.stringify(sequencia) === JSON.stringify(ativa.esperado) }
    resultados.push(resultado)
    ativa = null
    return structuredClone(resultado)
  }
  return { iniciar, observar, aceitar, registrar, cancelar: () => { ativa = null },
    ativa: () => ativa !== null, resultados: () => structuredClone(resultados) }
}

export function resultadosDoContexto(resultados, contexto) {
  return resultados.filter(r => r.aparelho === contexto.aparelho &&
    JSON.stringify(r.parametros) === JSON.stringify(contexto.parametros) &&
    JSON.stringify(r.base) === JSON.stringify(contexto.base))
}

export function resumirAvaliacao(resultados, ids) {
  const totais = Object.create(null)
  const classes = [...ids, 'desconhecido']
  const matriz = Object.fromEntries(classes.map(id => [id, Object.fromEntries(classes.map(c => [c, 0]))]))
  for (const r of resultados) {
    const total = totais[r.alvo] ||= { tentativas: 0, acertos: 0 }
    total.tentativas++
    if (r.acerto) total.acertos++
    if (r.tipo === 'transicao') continue
    const esperado = r.esperado[0] || 'desconhecido'
    // Uma coluna por tentativa: primeira aceitação errada, senão a última ou
    // "desconhecido" (nenhuma aceitação). Repetições são erros na tabela, mesmo
    // se a classe da matriz estiver correta. O JSON guarda a sequência inteira.
    const previsto = r.aceitos.find(a => a.gesto !== esperado)?.gesto || r.aceitos.at(-1)?.gesto || 'desconhecido'
    if (matriz[esperado] && Object.hasOwn(matriz[esperado], previsto)) matriz[esperado][previsto]++
  }
  return { totais, matriz }
}
