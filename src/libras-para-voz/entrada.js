import { prepararArea } from '../comum/area.js'

if (prepararArea()) {
  await import('./main.js')
  document.body.removeAttribute('data-area-pendente')
}
