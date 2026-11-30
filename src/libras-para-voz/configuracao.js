// Ajuste os parâmetros do demo aqui. Recompile para publicar no GitHub Pages.
export const CONFIGURACAO_RECONHECIMENTO = Object.freeze({
  k: 3,
  quadrosSeguidos: 10,
  confiancaMinima: 0.6,
  intervaloRepeticaoMs: 1500,
  validadeQuadroMs: 1500,
  // null: calcula uma sugestão ao carregar a base. Cole aqui o valor calibrado.
  distanciaMaxima: null,
  proporcaoMinimaVotos: 0.67, // com k=3 exige os três votos
})

export function validarParametros(p) {
  if (!Number.isInteger(p.k) || p.k < 1 || p.k > 99) throw new Error('k deve ser inteiro entre 1 e 99.')
  if (!Number.isInteger(p.quadrosSeguidos) || p.quadrosSeguidos < 1 || p.quadrosSeguidos > 120) throw new Error('Use de 1 a 120 quadros estáveis.')
  for (const campo of ['confiancaMinima', 'proporcaoMinimaVotos']) {
    if (!Number.isFinite(p[campo]) || p[campo] < 0 || p[campo] > 1) throw new Error('Confiança e voto mínimo devem estar entre 0 e 1.')
  }
  if (p.distanciaMaxima !== null && (!Number.isFinite(p.distanciaMaxima) || p.distanciaMaxima < 0)) throw new Error('Distância máxima deve ser um número maior ou igual a zero.')
  return { ...p }
}
