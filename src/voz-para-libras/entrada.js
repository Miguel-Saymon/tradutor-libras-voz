import { prepararArea } from '../comum/area.js'

if (prepararArea()) {
  // Inscreve a sinalização no barramento antes de habilitar as entradas de texto.
  await import('./avatar.js')
  await import('./main.js')
  document.body.removeAttribute('data-area-pendente')
}
