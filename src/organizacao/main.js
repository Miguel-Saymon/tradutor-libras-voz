import { acessoPermitido, entrarOrganizacao, sairOrganizacao, destinoSeguro } from '../comum/acesso.js'

const acesso = document.querySelector('#acesso-organizacao')
const painel = document.querySelector('#painel-organizacao')
const sair = document.querySelector('#sair-organizacao')
const senha = document.querySelector('#senha')
const erro = document.querySelector('#erro-acesso')
const destino = destinoSeguro(new URLSearchParams(location.search).get('destino'))
const inicio = `${import.meta.env.BASE_URL}src/organizacao/`

function atualizar() {
  let autorizado = false
  try { autorizado = acessoPermitido() } catch { /* Storage bloqueado: manter formulário. */ }
  acesso.hidden = autorizado
  painel.hidden = !autorizado
  sair.hidden = !autorizado
  if (autorizado && destino !== inicio) location.replace(destino)
}

document.querySelector('#formulario-acesso').addEventListener('submit', evento => {
  evento.preventDefault()
  erro.textContent = ''
  senha.removeAttribute('aria-invalid')
  try {
    if (!entrarOrganizacao(senha.value)) {
      erro.textContent = 'Senha incorreta. Tente novamente.'
      senha.setAttribute('aria-invalid', 'true')
      senha.focus()
      return
    }
    senha.value = ''
    atualizar()
    if (destino === inicio) document.querySelector('.ferramenta').focus()
  } catch {
    erro.textContent = 'Não foi possível iniciar a sessão. Permita o armazenamento deste site no navegador e tente novamente.'
  }
})
sair.addEventListener('click', () => {
  try { sairOrganizacao() } finally { location.replace(import.meta.env.BASE_URL) }
})
window.addEventListener('pageshow', atualizar)
document.addEventListener('visibilitychange', () => { if (!document.hidden) atualizar() })
atualizar()
