import { espelharQuadro, lerMao } from './quadro.js'
import { criarSegmentador } from './trecho.js'

/*
 * Leitor de trechos: resultado do MediaPipe → quadro da mão → segmentador,
 * corrigindo trocas de rótulo dentro do sinal.
 *
 * O MediaPipe às vezes chama a mesma mão de "direita" num quadro e de
 * "esquerda" no outro, por alguns quadros. Com o espelhamento da outra mão,
 * esses quadros sairiam do lado errado no meio do sinal (e o pulso pularia
 * de um lado da imagem para o outro, parecendo um movimento enorme).
 * Como um sinal é feito por uma mão só, quando o trecho termina todos os
 * quadros ficam do lado da maioria: os poucos com rótulo trocado são
 * espelhados de volta. Empate fica com a mão configurada.
 * Supõe uma mão na câmera por vez; com as duas, vale a configurada.
 *
 * Funções
 *   criarLeitorDeTrechos({ mao?, opcoes? }) → { atualizar, estado, reiniciar, configuracao }
 *     opcoes vai para criarSegmentador() (trecho.js).
 *   atualizar(resultado, proporcao, agora?) → uma vez por quadro da câmera.
 *     Retorna null ou, quando o trecho termina, { quadros, inicio, fim, duracao,
 *     espelhada, corrigidos }: espelhada diz se o trecho foi feito com a outra
 *     mão; corrigidos, quantos quadros tinham o rótulo trocado.
 *   encerrarSeParado(agora?) → para quando os quadros param de chegar (vídeo
 *     travado): encerra o trecho se a mão sumiu há mais que a tolerância.
 *   estado(), reiniciar(), configuracao → os mesmos do segmentador.
 */

export function criarLeitorDeTrechos({ mao = 'Right', opcoes = {} } = {}) {
  const segmentador = criarSegmentador(opcoes)
  let lados = []
  let proporcaoAtual = 1

  function concluir(trecho) {
    if (!trecho) return null
    if (lados.length !== trecho.quadros.length) {
      // Não deveria acontecer; sem os lados, entrega o trecho como veio.
      lados = []
      return { ...trecho, espelhada: false, corrigidos: 0 }
    }
    const espelhados = lados.filter(Boolean).length
    const espelhada = espelhados > lados.length - espelhados
    const quadros = trecho.quadros.map((quadro, i) => (lados[i] === espelhada ? quadro : espelharQuadro(quadro, proporcaoAtual)))
    const corrigidos = espelhada ? lados.length - espelhados : espelhados
    lados = []
    return { ...trecho, quadros, espelhada, corrigidos }
  }

  function atualizar(resultado, proporcao = 1, agora = performance.now()) {
    proporcaoAtual = proporcao
    const leitura = lerMao(resultado, mao, proporcao)
    const antes = segmentador.estado().fase
    const trecho = segmentador.atualizar(leitura?.quadro ?? null, agora)
    const depois = segmentador.estado().fase
    if (leitura && depois === 'gravando') {
      if (antes !== 'gravando') lados = [] // começou um trecho novo
      lados.push(leitura.espelhada)
    }
    return concluir(trecho)
  }

  function encerrarSeParado(agora = performance.now()) {
    return concluir(segmentador.atualizar(null, agora))
  }

  function reiniciar() {
    segmentador.reiniciar()
    lados = []
  }

  return { atualizar, encerrarSeParado, reiniciar, estado: () => segmentador.estado(), configuracao: segmentador.configuracao }
}
