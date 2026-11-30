// Barreira de interface para o demo estático, não autenticação de servidor.
// Não colocar informações confidenciais nesta área nem nos arquivos de public/.
const CHAVE = 'libras-voz:organizacao'

export function acessoPermitido(armazenamento) {
  try { return (armazenamento ?? globalThis.sessionStorage).getItem(CHAVE) === 'autorizado' } catch { return false }
}

export function entrarOrganizacao(senha, armazenamento) {
  if (senha !== 'admin') return false
  ;(armazenamento ?? globalThis.sessionStorage).setItem(CHAVE, 'autorizado')
  return true
}

export function sairOrganizacao(armazenamento) {
  ;(armazenamento ?? globalThis.sessionStorage).removeItem(CHAVE)
}

/** Só permite retornar a uma das ferramentas locais, sempre na área organizacional. */
export function destinoSeguro(destino, base = import.meta.env.BASE_URL) {
  const inicio = `${base}src/organizacao/`
  const permitidos = [
    `${base}src/libras-para-voz/?area=organizacao`,
    `${base}src/voz-para-libras/?area=organizacao`,
    `${base}src/laboratorio-sinais/`,
  ]
  return permitidos.includes(destino) ? destino : inicio
}
