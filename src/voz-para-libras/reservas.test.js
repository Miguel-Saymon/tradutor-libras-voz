import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import frases from './frases.json'

// Garante que a cobertura declarada no aceite corresponde ao pacote publicado.
it.each(Object.entries(frases))('reserva de "%s" existe e é um arquivo MP4', (frase, arquivo) => {
  const conteudo = readFileSync(new URL('../../public/sinais/' + arquivo, import.meta.url))
  expect(conteudo.length).toBeGreaterThan(32)
  expect(conteudo.toString('ascii', 4, 8)).toBe('ftyp')
})
