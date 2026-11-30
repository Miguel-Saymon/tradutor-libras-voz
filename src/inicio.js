import { prepararArea } from './comum/area.js'

// Entrar pela raiz sempre abre a visualização, mesmo após usar a organização.
if (new URLSearchParams(location.search).has('area')) history.replaceState(null, '', location.pathname)
prepararArea()
