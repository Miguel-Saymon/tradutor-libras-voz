import { avaliarBase, calibrarLimiar, classificarExemplo, PADROES_DECISAO, prepararModelos } from './classificador.js'
import { caracteristicasDoCorpo, criarPreparoCorpo } from './trilhas.js'

/*
 * Reconhecedor de sinais com as duas mãos e o corpo, pronto para a tela.
 *
 * Guarda duas versões dos exemplos:
 *   - com a pose: posições medidas em relação aos ombros (o normal);
 *   - sem a pose: como se os ombros não aparecessem (celular perto, enquadramento
 *     só do rosto). Só é preparada na primeira vez que chega um trecho assim.
 * Cada trecho é comparado com a versão que combina com ele, cada uma com o seu
 * limiar calibrado.
 *
 * criarReconhecedorCorpo(exemplos, { mao?, fatorLimiar?, ...pesos de trilhas.js })
 *   .classificar({ quadros, proporcao }, { k, limiar, confiancaMinima, movimentoMinimo }?)
 *       → null ou o resultado de classificarExemplo() + { semPose, espelhada, duasMaos }
 *       `limiar`, se vier, vale para a versão com pose; a sem pose usa o calibrado.
 *   .avaliar(k?) → acerto deixando um de fora (versão com pose)
 *   .limiar() → limiar calibrado da versão com pose
 */

export function criarReconhecedorCorpo(exemplos, { mao = 'Right', fatorLimiar = PADROES_DECISAO.fatorLimiar, ...pesos } = {}) {
  const opcoes = { mao, ...pesos }
  const comPose = prepararModelos(exemplos, {}, { preparar: criarPreparoCorpo(opcoes) })
  const limiarComPose = calibrarLimiar(comPose, fatorLimiar)
  let semPose = null, limiarSemPose = Infinity

  function versaoSemPose() {
    if (!semPose) {
      semPose = prepararModelos(exemplos, {}, { preparar: criarPreparoCorpo({ ...opcoes, ignorarPose: true }) })
      limiarSemPose = calibrarLimiar(semPose, fatorLimiar)
    }
    return semPose
  }

  function classificar(exemplo, { limiar, ...decisao } = {}) {
    if (!comPose.modelos.length) return null
    const info = caracteristicasDoCorpo(exemplo, opcoes)
    const usarSemPose = info.comPose < 0.5
    const preparado = usarSemPose ? versaoSemPose() : comPose
    const limiarUsado = usarSemPose ? limiarSemPose : (limiar ?? limiarComPose)
    const resultado = classificarExemplo(exemplo, preparado, { ...decisao, limiar: limiarUsado })
    return { ...resultado, limiar: limiarUsado, semPose: usarSemPose, espelhada: info.espelhada, duasMaos: info.duasMaos }
  }

  return { classificar, avaliar: (k = PADROES_DECISAO.k) => avaliarBase(comPose, k), limiar: () => limiarComPose }
}
