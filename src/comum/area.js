import { acessoPermitido, destinoSeguro, sairOrganizacao } from './acesso.js'

/** Prepara a apresentação antes de carregar os módulos de câmera/voz existentes. */
export function prepararArea({ somenteOrganizacao = false } = {}) {
  const organizacao = somenteOrganizacao || new URLSearchParams(location.search).get('area') === 'organizacao'
  const base = import.meta.env.BASE_URL
  const inicioOrganizacao = `${base}src/organizacao/`
  const permitido = () => {
    try { return acessoPermitido() } catch { return false }
  }
  function conferirAcesso() {
    if (!organizacao || permitido()) return true
    document.body.setAttribute('data-area-pendente', '')
    const destino = destinoSeguro(somenteOrganizacao ? location.pathname : `${location.pathname}?area=organizacao`)
    location.replace(`${inicioOrganizacao}?destino=${encodeURIComponent(destino)}`)
    return false
  }
  if (!conferirAcesso()) return false

  document.body.dataset.area = organizacao ? 'organizacao' : 'visualizacao'
  document.querySelectorAll('[data-organizacao]').forEach(el => { el.hidden = !organizacao })
  document.querySelectorAll('[data-visualizacao]').forEach(el => { el.hidden = organizacao })
  document.querySelectorAll('[data-nav-visualizacao]').forEach(el => {
    if (!organizacao) el.setAttribute('aria-current', 'page')
  })
  document.querySelectorAll('[data-nav-organizacao]').forEach(el => {
    if (organizacao) el.setAttribute('aria-current', 'page')
  })
  if (organizacao) {
    const voltar = document.querySelector('.voltar')
    if (voltar) { voltar.href = inicioOrganizacao; voltar.textContent = 'Voltar à organização' }
    const modo = document.querySelector('#modo-gestos')
    if (modo) modo.value = 'teste'
  }
  document.querySelectorAll('[data-sair-organizacao]').forEach(el => el.addEventListener('click', () => {
    try { sairOrganizacao() } finally {
      document.body.setAttribute('data-area-pendente', '')
      location.replace(base)
    }
  }))
  // Reconfere ao voltar pelo histórico (inclusive bfcache) e ao retomar a aba.
  window.addEventListener('pageshow', conferirAcesso)
  document.addEventListener('visibilitychange', () => { if (!document.hidden) conferirAcesso() })
  // A entrada de cada ferramenta revela a tela depois de ligar seus eventos.
  // Isso evita perder cliques enquanto os imports dinâmicos ainda carregam.
  return true
}
