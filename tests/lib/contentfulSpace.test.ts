import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { STEPS } from '@/config/territorios/story'
import { storyScript } from '@/config/territorios/storyScript'
import { getContentfulClient, isContentfulConfigured } from '@/lib/contentful'
import {
  DEFAULT_CADERNO,
  DEFAULT_CARTILHAS,
  getComunicacaoContent,
  listPublicacoes,
} from '@/lib/content/comunicacao'
import { BANNERS_QUERY } from '@/lib/content/banners'
import { EVENTOS_QUERY } from '@/lib/content/eventos'
import { copyQuery, loadSiteCopy } from '@/lib/content/site/fetch'
import { rejectedFields } from '@/lib/content/site/model'
import { SITE_COPY_TYPES } from '@/lib/content/site/types'
import { TERRITORIOS_COPY } from '@/lib/content/territorios'

// Smoke test against the real space: it is the only check that catches the
// content model drifting away from the query, which the GraphQL API only reports
// against live data. Next.js loads .env.local by itself; vitest does not.
function loadEnvLocal(): void {
  let text: string

  try {
    text = readFileSync('.env.local', 'utf-8')
  } catch {
    return
  }

  for (const line of text.split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/)
    if (match) process.env[match[1]] ??= match[2].replace(/^['"]|['"]$/g, '')
  }
}

loadEnvLocal()

// The publications as the space serves them. The shipped fallback already has
// addresses, so a failed read would pass the address checks without testing
// anything: remote covers prove the list came from Contentful.
async function livePublicacoes() {
  const lista = listPublicacoes(await getComunicacaoContent(getContentfulClient()))

  expect(lista.map((p) => p.cover).filter((cover) => !cover.startsWith('https://images.ctfassets.net/')), 'not from Contentful').toEqual([])

  return lista
}

// Skipped wherever there are no credentials, which is how the CI build runs.
describe.skipIf(!isContentfulConfigured(process.env))('the configured Contentful space', () => {
  it('serves the comunicacao content through the application code', async () => {
    const content = await getComunicacaoContent(getContentfulClient())

    expect(content.cartilhas.map((cartilha) => cartilha.volume)).toEqual(['Volume 1'])
    expect(content.caderno.title).toContain('A aproximação do mercado de carbono florestal')
    expect(content.fotosFormacao).toHaveLength(6)
    expect(content.fotosFormacao[0].caption).toBe('Encontro em assentamento da reforma agrária')

    // Remote urls, not the /images/... defaults: proof this is not the fallback.
    for (const cartilha of content.cartilhas) {
      expect(cartilha.cover).toMatch(/^https:\/\/images\.ctfassets\.net\//)
    }
  })

  it('gives every publication an address, unique across cartilha and caderno', async () => {
    const lista = await livePublicacoes()
    const semEndereco = lista.filter((p) => !p.slug).map((p) => p.title)

    expect(semEndereco, 'publications without an address').toEqual([])
    expect(new Set(lista.map((p) => p.slug)).size).toBe(lista.length)
  })

  // During a Contentful outage the pages fall back to the shipped content; a
  // link shared from the CMS's address must still resolve then.
  it('keeps the shipped addresses, so a link survives the fallback', async () => {
    const lista = await livePublicacoes()
    const enderecos = new Set(lista.map((p) => p.slug))
    const shipped = [DEFAULT_CADERNO.slug, ...DEFAULT_CARTILHAS.map((c) => c.slug)]

    expect(shipped.filter((slug) => !enderecos.has(slug)), 'shipped addresses missing from the CMS').toEqual([])
  })

  // The pages fall back to the shipped copy on any error, so they would hide a
  // content type missing from the space or a field the model lacks; the query
  // is run here without that net, and every type must have its entry.
  it('serves an entry of every institutional copy type, with every field the pages read', async () => {
    const getContent = getContentfulClient()
    const types = Object.fromEntries(SITE_COPY_TYPES.map((type) => [type.id, type]))
    const response = await getContent!<Record<string, { items: unknown[] }>>(copyQuery(types))

    for (const type of SITE_COPY_TYPES) {
      expect(response[type.id]?.items, type.id).toHaveLength(1)
    }
  })

  // The page swaps a text naming an unknown placeholder for the shipped one
  // without a word; here the swap is an error the editor can act on.
  it('names in every template only the placeholders its field fills', async () => {
    const types = Object.fromEntries(SITE_COPY_TYPES.map((type) => [type.id, type]))
    const response = await getContentfulClient()!<Record<string, { items: Record<string, unknown>[] }>>(copyQuery(types))

    for (const type of SITE_COPY_TYPES) {
      const entry = response[type.id]?.items[0]
      if (entry) expect(rejectedFields(type, entry), type.id).toEqual([])
    }
  })

  // tests/lib/territoriosStoryText.test.ts holds the shipped questions to
  // fifteen words; an editor's question meets that check only here.
  it("keeps the story's questions within fifteen words", async () => {
    const script = storyScript(await loadSiteCopy(TERRITORIOS_COPY, getContentfulClient()))
    // A one-word name without an article, so the count is the editor's words.
    const names = { name: 'Sergipe', title: 'Sergipe', the: 'Sergipe', of: 'de Sergipe' }

    for (const step of STEPS) {
      const question = script.question(step, names)
      expect(question.split(/\s+/).filter(Boolean).length, question).toBeLessThanOrEqual(15)
    }
  })

  // getEventos falls back to the design's events on any error, so it would
  // hide a space never provisioned with the `evento` type; the query runs here
  // without that net.
  it('serves the eventos query, with every field the page reads', async () => {
    const response = await getContentfulClient()!<{ eventoCollection?: { items: unknown[] } }>(EVENTOS_QUERY)

    expect(response.eventoCollection?.items).toBeInstanceOf(Array)
  })

  // getBanners would hide a space never provisioned with `bannerInicio`
  // behind the shipped banners; the query runs here without that net.
  it('serves the banners query, with every field the hero reads', async () => {
    const response = await getContentfulClient()!<{ bannerInicioCollection?: { items: unknown[] } }>(BANNERS_QUERY)

    expect(response.bannerInicioCollection?.items).toBeInstanceOf(Array)
  })
})
