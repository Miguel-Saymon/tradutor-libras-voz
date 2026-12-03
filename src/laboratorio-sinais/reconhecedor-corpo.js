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
 *
 * k padrão = 1 (só o exemplo mais parecido decide). Na coleta real de 02/12/2026
 * (exemplos das duas mãos misturados e poucos dos sinais de duas mãos), votar
 * entre 3 derrubava esses sinais: 205/233 aceitos com k=3, 220/233 com k=1.
 * Com mais exemplos por sinal, vale testar k=3 de novo (Avaliar a base).
 */

export const K_CORPO = 1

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

  function classificar(exemplo, { limiar, k = K_CORPO, ...decisao } = {}) {
    if (!comPose.modelos.length) return null
    const info = caracteristicasDoCorpo(exemplo, opcoes)
    const usarSemPose = info.comPose < 0.5
    const preparado = usarSemPose ? versaoSemPose() : comPose
    const limiarUsado = usarSemPose ? limiarSemPose : (limiar ?? limiarComPose)
    const resultado = classificarExemplo(exemplo, preparado, { ...decisao, k, limiar: limiarUsado })
    return { ...resultado, limiar: limiarUsado, semPose: usarSemPose, espelhada: info.espelhada, duasMaos: info.duasMaos }
  }

  return { classificar, avaliar: (k = K_CORPO) => avaliarBase(comPose, k), limiar: () => limiarComPose }
}
