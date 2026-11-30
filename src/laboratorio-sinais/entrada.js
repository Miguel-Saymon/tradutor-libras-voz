import { prepararArea } from '../comum/area.js'

if (prepararArea({ somenteOrganizacao: true })) {
  await import('./main.js')
  document.body.removeAttribute('data-area-pendente')
}
