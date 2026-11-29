import 'server-only'

import { isDeepStrictEqual } from 'node:util'
import { LAND_USE_SERIES_YEARS, STORY_THEMES } from '@/config/territorios/story'
import { themeRaster, type TileRequest } from '@/lib/territorios/mapStyle'

// Every tile request the Territórios story map can make (StoryMap.tsx): each
// theme at its map year, and land use in every year its comparator offers,
// 1985 to 2025. The story is public and draws through /api/gee/tile, so these
// are what that route serves without a session; any other raster of the
// platform, and land use in any other year, still needs a login.
//
// Taken through JSON as the body arrives: the round trip drops the undefined
// fields (temporalDate, classify) that a parsed body never has.
const STORY_TILE_REQUESTS: TileRequest[] = STORY_THEMES
  .flatMap((theme) => theme.id === 'uso'
    ? LAND_USE_SERIES_YEARS.map((year) => themeRaster(theme.id, String(year)))
    : [themeRaster(theme.id)])
  .map(({ request }) => JSON.parse(JSON.stringify(request)))

/** Whether a POST /api/gee/tile body is exactly one the story map sends. */
export function isStoryTileRequest(body: unknown): boolean {
  return STORY_TILE_REQUESTS.some((request) => isDeepStrictEqual(body, request))
}
