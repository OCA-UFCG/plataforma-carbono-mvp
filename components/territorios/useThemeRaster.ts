// The theme raster on the story's maps, the report's and its comparator's
// right-year map: the tile URL from /api/gee/tile, the Earth Engine tiles
// through a protocol that keeps a few in flight, and the source and layer
// under the mask.

import { useEffect, useRef, useState, type RefObject } from 'react'
import maplibregl, { type AddProtocolAction, type ErrorEvent, type MapSourceDataEvent } from 'maplibre-gl'
import { MASK_LAYER, THEME_LAYER, THEME_SOURCE, setVisible } from './storyMapStyle'
import { themeRaster, tileRequestKey, type TileRequest } from '@/lib/territorios/mapStyle'
import type { ThemeId } from '@/types/territorios'

/** Tile URLs survive step changes, so returning to a step costs no request. */
const tileUrlCache = new Map<string, string>()

/** The rate limiter counts a 60 s window and a refused request does not enter it. */
const RATE_LIMITED_RETRY_MS = 10_000

// Earth Engine answered HTTP 429 to 92% of the story's tiles when MapLibre sent
// them 16 at a time (measured 2026-09-28). The tiles go through this protocol,
// which keeps a few in flight and retries a refused one after a growing pause.
const EE_PROTOCOL = 'eetile'
const EE_MAX_IN_FLIGHT = 4
const EE_MAX_ATTEMPTS = 5
const EE_RETRY_BASE_MS = 600

let eeInFlight = 0
const eeWaiting: Array<() => void> = []

function abortReason(signal: AbortSignal): unknown {
  return signal.reason ?? new DOMException('Aborted', 'AbortError')
}

function takeEeSlot(signal: AbortSignal): Promise<void> {
  if (signal.aborted) return Promise.reject(abortReason(signal))
  if (eeInFlight < EE_MAX_IN_FLIGHT) {
    eeInFlight++
    return Promise.resolve()
  }
  return new Promise((resolve, reject) => {
    const start = () => {
      signal.removeEventListener('abort', cancel)
      eeInFlight++
      resolve()
    }
    const cancel = () => {
      const i = eeWaiting.indexOf(start)
      if (i >= 0) eeWaiting.splice(i, 1)
      reject(abortReason(signal))
    }
    eeWaiting.push(start)
    signal.addEventListener('abort', cancel, { once: true })
  })
}

function releaseEeSlot() {
  eeInFlight--
  eeWaiting.shift()?.()
}

function pause(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const stop = () => {
      clearTimeout(timer)
      reject(abortReason(signal))
    }
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', stop)
      resolve()
    }, ms)
    signal.addEventListener('abort', stop, { once: true })
  })
}

const loadEeTile: AddProtocolAction = async (params, abortController) => {
  const url = `https://${params.url.slice(EE_PROTOCOL.length + 3)}`
  const { signal } = abortController
  for (let attempt = 1; ; attempt++) {
    await takeEeSlot(signal)
    let status: number
    try {
      const res = await fetch(url, { signal })
      if (res.ok) {
        return {
          data:         await res.arrayBuffer(),
          cacheControl: res.headers.get('Cache-Control'),
          expires:      res.headers.get('Expires'),
        }
      }
      status = res.status
    } finally {
      releaseEeSlot()
    }
    // The error event reads status and url, as on MapLibre's own AJAXError.
    if (status !== 429 || attempt === EE_MAX_ATTEMPTS) {
      throw Object.assign(new Error(`HTTP ${status}`), { status, url: params.url })
    }
    // Jittered, so the tiles refused together do not come back together.
    await pause(EE_RETRY_BASE_MS * 2 ** (attempt - 1) * (0.5 + Math.random()), signal)
  }
}

/** Lets MapLibre load the story's Earth Engine tiles; StoryMap calls it before its map exists. */
export function addEeProtocol() {
  maplibregl.addProtocol(EE_PROTOCOL, loadEeTile)
}

/** The tile URL template, or the HTTP status that refused it (0 for a network failure). */
async function resolveTileUrl(request: TileRequest, signal: AbortSignal): Promise<string | number> {
  const key = tileRequestKey(request)
  const cached = tileUrlCache.get(key)
  if (cached) return cached

  try {
    const res = await fetch('/api/gee/tile', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
      signal,
    })
    if (!res.ok) return res.status
    const { tileUrl } = await res.json() as { tileUrl?: string }
    if (typeof tileUrl !== 'string' || !tileUrl.startsWith('https://')) return 0
    const template = `${EE_PROTOCOL}://${tileUrl.slice('https://'.length)}`
    tileUrlCache.set(key, template)
    return template
  } catch {
    return 0
  }
}

/**
 * The raster of a theme on one of the story's maps, once `map` has loaded: its
 * tile URL from /api/gee/tile (lib/territorios/storyTiles.ts lists the
 * requests served without a session: a new year or theme goes there too), then
 * a source and a layer under the mask. Returns true while the URL request has
 * failed, which shows "Mapa indisponível".
 */
export default function useThemeRaster(
  map: maplibregl.Map | null,
  themeId: ThemeId | null,
  year: string | undefined,
  onUnauthorizedRef: RefObject<() => void>,
): boolean {
  const [failedKey, setFailedKey] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)
  const activeKeyRef = useRef<string | null>(null)
  /** The URL template the theme source shows; null while none is attached. */
  const activeUrlRef = useRef<string | null>(null)
  const tileLoadedRef = useRef(false)
  /** Keys whose dead URL was already replaced once since their last loaded tile. */
  const renewedRef = useRef(new Set<string>())

  useEffect(() => {
    if (!map) return
    const onSourceData = (e: MapSourceDataEvent) => {
      if (e.sourceId !== THEME_SOURCE || !e.tile) return
      tileLoadedRef.current = true
      if (activeKeyRef.current) renewedRef.current.delete(activeKeyRef.current)
    }
    // Failures before any tile loaded mean the URL is dead (an expired Earth
    // Engine token), and the cached URL goes with it. A 429 left after the
    // retries is load, not a dead URL. Neither shows "Mapa indisponível",
    // which is for the tile URL request alone.
    const onError = (e: ErrorEvent) => {
      const { sourceId, error } = e as ErrorEvent & { sourceId?: string }
      const key = activeKeyRef.current
      const template = activeUrlRef.current
      if (sourceId !== THEME_SOURCE || !key || !template || tileLoadedRef.current) return
      const { url, status } = (error ?? {}) as { url?: unknown; status?: unknown }
      if (status === 429) return
      // A late failure from the URL this one replaced says nothing about it.
      if (typeof url === 'string' && !url.startsWith(template.slice(0, template.indexOf('{')))) return

      tileUrlCache.delete(key)
      // The token can run out while the visitor stays on the step, so a dead
      // URL is replaced once; a second one in a row is left as it is.
      if (renewedRef.current.has(key)) return
      renewedRef.current.add(key)
      activeUrlRef.current = null
      setAttempt((n) => n + 1)
    }
    map.on('sourcedata', onSourceData)
    map.on('error', onError)
    return () => {
      map.off('sourcedata', onSourceData)
      map.off('error', onError)
    }
  }, [map])

  useEffect(() => {
    if (!map) return

    setVisible(map, THEME_LAYER, false)
    activeUrlRef.current = null
    if (!themeId) {
      activeKeyRef.current = null
      return
    }

    const { request, opacity, resampling } = themeRaster(themeId, year)
    const key = tileRequestKey(request)
    activeKeyRef.current = key
    const controller = new AbortController()
    let retryTimer: ReturnType<typeof setTimeout> | undefined

    void resolveTileUrl(request, controller.signal).then((result) => {
      if (controller.signal.aborted) return
      if (typeof result === 'number') {
        if (result === 401) onUnauthorizedRef.current()
        setFailedKey(key)
        if (result === 429) retryTimer = setTimeout(() => setAttempt((n) => n + 1), RATE_LIMITED_RETRY_MS)
        return
      }

      activeUrlRef.current = result
      tileLoadedRef.current = false
      // A new source rather than setTiles: setTiles keeps the previous theme's
      // tiles wherever a new tile fails (a 429 from Earth Engine), so the rain
      // map showed patches of the previous step's map.
      if (map.getLayer(THEME_LAYER)) map.removeLayer(THEME_LAYER)
      if (map.getSource(THEME_SOURCE)) map.removeSource(THEME_SOURCE)
      map.addSource(THEME_SOURCE, { type: 'raster', tiles: [result], tileSize: 256 })
      // Below the mask, so the outside of the territory reads dimmed.
      map.addLayer({ id: THEME_LAYER, type: 'raster', source: THEME_SOURCE }, MASK_LAYER)
      map.setPaintProperty(THEME_LAYER, 'raster-opacity', opacity)
      map.setPaintProperty(THEME_LAYER, 'raster-resampling', resampling)
      setVisible(map, THEME_LAYER, true)
      setFailedKey((prev) => (prev === key ? null : prev))
    })

    return () => {
      controller.abort()
      clearTimeout(retryTimer)
    }
  }, [map, themeId, year, attempt, onUnauthorizedRef])

  return themeId !== null && failedKey === tileRequestKey(themeRaster(themeId, year).request)
}
