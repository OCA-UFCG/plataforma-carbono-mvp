import { describe, expect, it } from 'vitest'
import {
  CONTENT_TYPES,
  onlyTypes,
  toCmaEntry,
  toCmaField,
  toEditorControl,
  toProvisionedType,
} from '@/lib/content/site/provision'
import { BANNER_LINK_MESSAGE, BANNER_LINK_PATTERN } from '@/lib/content/bannerLink'
import { BANNERS_QUERY } from '@/lib/content/banners'
import { COMUNICACAO_QUERY } from '@/lib/content/comunicacao'
import { EVENTOS_QUERY } from '@/lib/content/eventos'
import { copyQuery } from '@/lib/content/site/fetch'
import { copyDefaults, copyFromEntry, defineCopy, line } from '@/lib/content/site/model'
import { SITE_COPY_TYPES } from '@/lib/content/site/types'

// The GraphQL API rejects a query naming a field the content model does not
// have, and the failure only shows up against a real space. These tests keep the
// model and the query from drifting apart.
const COLLECTIONS = {
  cartilhaCollection: 'cartilha',
  cadernoCollection: 'caderno',
  fotoFormacaoCollection: 'fotoFormacao',
}

function itemsBlock(query: string, collection: string): string {
  const opening = query.indexOf('items {', query.indexOf(`${collection}(`))
  let depth = 0

  for (let i = opening + 'items '.length; i < query.length; i += 1) {
    if (query[i] === '{') depth += 1
    if (query[i] === '}') {
      depth -= 1
      if (depth === 0) return query.slice(opening, i)
    }
  }

  throw new Error(`no items block for ${collection}`)
}

function selectedFields(query: string, collection: string): string[] {
  return [...itemsBlock(query, collection).matchAll(/^\s{8}(\w+)/gm)].map((match) => match[1])
}

function fieldIds(contentTypeId: string): string[] {
  const contentType = CONTENT_TYPES.find((candidate) => candidate.id === contentTypeId)

  if (!contentType) throw new Error(`no content type ${contentTypeId}`)

  return contentType.fields.map((field) => field.id)
}

describe('the provisioned content model', () => {
  it('carries every field the comunicacao query selects', () => {
    for (const [collection, contentTypeId] of Object.entries(COLLECTIONS)) {
      const selected = selectedFields(COMUNICACAO_QUERY, collection)

      expect(selected.length).toBeGreaterThan(0)
      expect(fieldIds(contentTypeId)).toEqual(expect.arrayContaining(selected))
    }
  })

  it('gives the editor an order field wherever the query sorts by it', () => {
    for (const collection of Object.keys(COLLECTIONS)) {
      if (!COMUNICACAO_QUERY.includes(`${collection}(order: order_ASC`)) continue

      expect(fieldIds(COLLECTIONS[collection as keyof typeof COLLECTIONS])).toContain('order')
    }
  })

  // The hero's banners, one entry each: what the editor fills in, in the order
  // the editor reads it.
  it('models a banner as the spec lists its fields', () => {
    const banner = CONTENT_TYPES.find((c) => c.id === 'bannerInicio')!

    expect(banner.name).toBe('Banner do início')
    expect(banner.displayField).toBe('title')
    expect(banner.fields.map((f) => [f.id, f.type, f.required])).toEqual([
      ['title', 'Symbol', true],
      ['text', 'Text', true],
      ['buttonLabel', 'Symbol', false],
      ['buttonLink', 'Symbol', false],
      ['photo', 'Link', true],
      ['credit', 'Symbol', false],
      ['order', 'Integer', true],
    ])
    expect(toCmaField(banner.fields.find((f) => f.id === 'photo')!).validations).toEqual([
      { linkMimetypeGroup: ['image'] },
    ])
  })

  it('carries every field the banners query selects, and the order it sorts by', () => {
    const selected = selectedFields(BANNERS_QUERY, 'bannerInicioCollection')

    expect(selected.length).toBeGreaterThan(0)
    expect(fieldIds('bannerInicio')).toEqual(expect.arrayContaining(selected))
    expect(fieldIds('bannerInicio')).toContain('order')
  })

  it('accepts only a site path or an https address as the banner link', () => {
    const link = CONTENT_TYPES.find((c) => c.id === 'bannerInicio')!.fields.find((f) => f.id === 'buttonLink')!

    expect(toCmaField(link).validations).toEqual([
      { regexp: { pattern: BANNER_LINK_PATTERN }, message: BANNER_LINK_MESSAGE },
    ])
  })

  it('carries every field the eventos query selects', () => {
    const selected = selectedFields(EVENTOS_QUERY, 'eventoCollection')

    expect(selected.length).toBeGreaterThan(0)
    expect(fieldIds('evento')).toEqual(expect.arrayContaining(selected))
  })

  // The query sorts by it, and an event without one has no place in the list.
  it('requires the date of an event', () => {
    const date = CONTENT_TYPES.find((c) => c.id === 'evento')?.fields.find((f) => f.id === 'date')

    expect(date).toMatchObject({ type: 'Date', required: true })
  })

  it('gives both publication types an address, a date and a description', () => {
    for (const contentTypeId of ['cartilha', 'caderno']) {
      expect(fieldIds(contentTypeId)).toEqual(
        expect.arrayContaining(['slug', 'publicationDate', 'description']),
      )
    }
  })

  it('makes the address required and unique', () => {
    for (const contentTypeId of ['cartilha', 'caderno']) {
      const slug = CONTENT_TYPES.find((c) => c.id === contentTypeId)?.fields.find((f) => f.id === 'slug')

      expect(slug).toMatchObject({ type: 'Symbol', required: true, unique: true })
      expect(toCmaField(slug!).validations).toContainEqual({ unique: true })
    }
  })

  // The address is typed by hand in Contentful and pasted into /comunicacao/<slug>:
  // a space, an accent, "#" or "?" would give a broken or ugly link.
  it('only accepts an address made of lowercase words joined by hyphens', () => {
    for (const contentTypeId of ['cartilha', 'caderno']) {
      const slug = CONTENT_TYPES.find((c) => c.id === contentTypeId)?.fields.find((f) => f.id === 'slug')
      const regexp = toCmaField(slug!).validations.find((v) => 'regexp' in v)
      const pattern = new RegExp(regexp?.regexp?.pattern ?? '(?!)')

      for (const good of ['cartilha-5-certificacao', 'caderno-2027', 'a1']) expect(pattern.test(good), good).toBe(true)
      for (const bad of ['Cartilha 5', 'certificação', 'a#b', 'a?b', '-a', 'a-', 'a--b', '']) expect(pattern.test(bad), bad).toBe(false)
      expect(regexp?.message).toBeTruthy()
    }
  })
})

describe('the provisioned institutional copy', () => {
  // Provisioning puts the whole content type, so a localized type left
  // unmarked here would lose its translations at the next --apply.
  it('localizes the fields of a type the site translates, and no other', () => {
    const TRADUZIDO = defineCopy({
      id: 'traduzido',
      name: 'Traduzido',
      description: 'Tipo de teste traduzido.',
      localized: true,
      fields: { titulo: line('Título', 'Olá') },
    })
    const { localized, ...naoTraduzido } = TRADUZIDO

    expect(localized).toBe(true)
    expect(toProvisionedType(TRADUZIDO).fields.map((f) => toCmaField(f).localized)).toEqual([true])
    expect(toProvisionedType(naoTraduzido).fields.map((f) => toCmaField(f).localized)).toEqual([false])
  })

  it('translates every copy type of the translated pages', () => {
    const translated = [
      ...['inicioDestaques', 'inicioPlataforma', 'inicioCaminhos'],
      'comunicacaoPagina',
      'glossarioPagina',
      ...['sobreIntro', 'sobrePlataforma', 'sobreCaatinga', 'sobreCarbonoComunidades', 'sobreComoFunciona'],
    ]

    for (const id of translated) {
      const type = CONTENT_TYPES.find((c) => c.id === id)

      expect(type?.fields.map((f) => toCmaField(f).localized), id).toEqual(type?.fields.map(() => true))
    }
  })

  // The landing shows each publication's title and description; the address,
  // the files and the order are the same in every language.
  it('translates the title and the description of the publications, and nothing else of them', () => {
    for (const id of ['cartilha', 'caderno']) {
      const localized = CONTENT_TYPES.find((c) => c.id === id)!.fields.filter((f) => toCmaField(f).localized)

      expect(localized.map((f) => f.id), id).toEqual(['title', 'description'])
    }
  })

  // The Comunicação page's events tab reads every word of an event in the
  // visitor's language; the date and the photo are the same in both.
  it('translates the words of an event, and not its date or its photo', () => {
    const localized = CONTENT_TYPES.find((c) => c.id === 'evento')!.fields.filter((f) => toCmaField(f).localized)

    expect(localized.map((f) => f.id)).toEqual(['categoria', 'title', 'local', 'description', 'photoAlt', 'caption'])
  })

  // The hero reads a banner's words in the visitor's language; the link, the
  // photo, its credit and the order are the same in both.
  it('translates the words of a banner, and not its link, photo, credit or order', () => {
    const localized = CONTENT_TYPES.find((c) => c.id === 'bannerInicio')!.fields.filter((f) => toCmaField(f).localized)

    expect(localized.map((f) => f.id)).toEqual(['title', 'text', 'buttonLabel'])
  })

  // No page shows the training photos any more.
  it('leaves the training photos untranslated', () => {
    const fields = CONTENT_TYPES.find((c) => c.id === 'fotoFormacao')!.fields

    expect(fields.filter((f) => toCmaField(f).localized).map((f) => f.id)).toEqual([])
  })

  it('carries every field the copy queries select', () => {
    for (const type of SITE_COPY_TYPES) {
      const query = copyQuery({ [type.id]: type })
      const selected = selectedFields(query, `${type.id}Collection`)

      expect(selected.length, type.id).toBe(Object.keys(type.fields).length)
      expect(fieldIds(type.id)).toEqual(selected)
    }
  })

  it('stores a line as a Symbol and everything longer as a Text, required unless optional', () => {
    for (const type of SITE_COPY_TYPES) {
      const provisioned = CONTENT_TYPES.find((c) => c.id === type.id)

      for (const field of provisioned?.fields ?? []) {
        expect(field.type, `${type.id}.${field.id}`).toBe(field.copy === 'line' ? 'Symbol' : 'Text')
        expect(field.required, `${type.id}.${field.id}`).toBe(!type.fields[field.id].optional)
      }
    }
  })

  // Contentful refuses a content type whose description runs past 500
  // characters or whose field name runs past 50 (422 "size"), and only the
  // space says so: the provisioning stops at that type.
  it('keeps every description and field name within the sizes Contentful accepts', () => {
    for (const type of CONTENT_TYPES) {
      expect(type.description.length, type.id).toBeLessThanOrEqual(500)

      for (const field of type.fields) {
        expect(field.name.length, `${type.id}.${field.id}`).toBeLessThanOrEqual(50)
      }
    }
  })

  // Contentful opens a Text field in its Markdown editor unless told
  // otherwise, and the pages render none of its formatting.
  it('edits every copy field in a plain box with a hint of how it is read', () => {
    for (const type of SITE_COPY_TYPES) {
      for (const field of CONTENT_TYPES.find((c) => c.id === type.id)?.fields ?? []) {
        const control = toEditorControl(field)

        expect(control?.widgetId, `${type.id}.${field.id}`).toBe(field.type === 'Symbol' ? 'singleLine' : 'multipleLine')
        expect(control?.settings.helpText, `${type.id}.${field.id}`).toBeTruthy()
      }
    }
  })

  // The editor sees the braces in the shipped text; the help says what each
  // one becomes and what happens to a name the page does not know.
  it('tells the editor what each placeholder of a field becomes', () => {
    const type = toProvisionedType(defineCopy({
      id: 'modelo',
      name: 'Modelo',
      description: 'Teste.',
      fields: {
        frase: line('Frase', 'Eram {percentual} em {anoInicial}.', {
          percentual: 'parte da área',
          anoInicial: 'primeiro ano dos dados',
        }),
        titulo: line('Título', 'Sem marcador'),
      },
    }))
    const [frase, titulo] = type.fields.map((field) => toEditorControl(field)?.settings.helpText)

    expect(frase).toBe(
      'Uma linha. Marcadores: {percentual} = parte da área; {anoInicial} = primeiro ano dos dados. Mantenha as chaves; com um marcador desconhecido, a página usa o texto padrão.',
    )
    expect(titulo).toBe('Uma linha.')
  })

  // A banner is made by editors who may never have seen the hero's code: each
  // field says what it does right under it.
  it('explains every banner field in the editor', () => {
    const widgets = { Symbol: 'singleLine', Text: 'multipleLine', Integer: 'numberEditor', Link: 'assetLinkEditor' }

    for (const field of CONTENT_TYPES.find((c) => c.id === 'bannerInicio')!.fields) {
      const control = toEditorControl(field)

      expect(control?.widgetId, field.id).toBe(widgets[field.type as keyof typeof widgets])
      expect(control?.settings.helpText, field.id).toBeTruthy()
    }
  })

  it('leaves the publication types to their default editors', () => {
    for (const id of ['cartilha', 'caderno', 'fotoFormacao', 'evento']) {
      expect(CONTENT_TYPES.find((c) => c.id === id)?.fields.map(toEditorControl).filter(Boolean)).toEqual([])
    }
  })

  // The seed must not change a page: what it writes reads back as the copy
  // the page ships with.
  it('seeds each type with an entry that reads back as the shipped copy', () => {
    for (const type of SITE_COPY_TYPES) {
      const { fields } = toCmaEntry(type, 'en-US')
      const entry = Object.fromEntries(Object.entries(fields).map(([id, value]) => [id, value['en-US']]))

      expect(copyFromEntry(type, entry), type.id).toEqual(copyDefaults(type))
    }
  })
})

describe('the --only option', () => {
  it('provisions every type without it', () => {
    expect(onlyTypes(['--apply'])).toBeNull()
  })

  it('names the types to provision, comma-separated or repeated', () => {
    expect(onlyTypes(['--apply', '--only', 'glossarioPagina'])).toEqual(new Set(['glossarioPagina']))
    expect(onlyTypes(['--only', 'glossarioPagina,cartilha', '--apply'])).toEqual(
      new Set(['glossarioPagina', 'cartilha']),
    )
    expect(onlyTypes(['--only', 'cartilha', '--only', 'evento'])).toEqual(new Set(['cartilha', 'evento']))
  })

  it('refuses a type the model does not have, or no type at all', () => {
    expect(() => onlyTypes(['--only', 'glossario'])).toThrow(/glossario/)
    expect(() => onlyTypes(['--only'])).toThrow(/--only/)
    expect(() => onlyTypes(['--only', '--apply'])).toThrow(/--only/)
  })
})
