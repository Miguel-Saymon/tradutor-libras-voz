import { describe, expect, it } from 'vitest'
import { acessoPermitido, entrarOrganizacao, sairOrganizacao, destinoSeguro } from './acesso.js'

function memoria() {
  const dados = new Map()
  return { getItem: chave => dados.get(chave) ?? null, setItem: (chave, valor) => dados.set(chave, valor), removeItem: chave => dados.delete(chave) }
}

describe('acesso organizacional da demonstração', () => {
  it('começa sem acesso e exige a senha exata', () => {
    const storage = memoria()
    expect(acessoPermitido(storage)).toBe(false)
    for (const senha of ['', 'Admin', 'admin ', 'senha']) expect(entrarOrganizacao(senha, storage)).toBe(false)
    expect(acessoPermitido(storage)).toBe(false)
    expect(entrarOrganizacao('admin', storage)).toBe(true)
    expect(acessoPermitido(storage)).toBe(true)
  })
  it('sair remove o acesso e não apaga outros dados do navegador', () => {
    const storage = memoria()
    storage.setItem('outro', 'preservado')
    entrarOrganizacao('admin', storage)
    sairOrganizacao(storage)
    expect(acessoPermitido(storage)).toBe(false)
    expect(storage.getItem('outro')).toBe('preservado')
  })
  it('uma sessão nova não herda o estado de outro armazenamento', () => {
    const anterior = memoria()
    entrarOrganizacao('admin', anterior)
    expect(acessoPermitido(memoria())).toBe(false)
  })
  it('falha fechada quando a leitura do armazenamento é bloqueada', () => {
    expect(acessoPermitido({ getItem() { throw new Error('bloqueado') } })).toBe(false)
  })
  it('não informa sucesso se o navegador não puder salvar a sessão', () => {
    expect(() => entrarOrganizacao('admin', { setItem() { throw new Error('bloqueado') } })).toThrow('bloqueado')
  })
})

describe('destino após o acesso', () => {
  it.each(['/', '/tradutor-libras-voz/'])('preserva o prefixo %s nas ferramentas permitidas', base => {
    for (const rota of ['src/libras-para-voz/?area=organizacao', 'src/voz-para-libras/?area=organizacao', 'src/laboratorio-sinais/']) {
      expect(destinoSeguro(base + rota, base)).toBe(base + rota)
    }
  })
  it.each(['https://outro.site/', '//outro.site/', 'javascript:alert(1)', '/src/laboratorio-sinais/', '/tradutor-libras-voz/../fora/', '/tradutor-libras-voz/src/libras-para-voz/?area=organizacao&outro=1', null])('recusa destino inesperado: %s', destino => {
    expect(destinoSeguro(destino, '/tradutor-libras-voz/')).toBe('/tradutor-libras-voz/src/organizacao/')
  })
})
