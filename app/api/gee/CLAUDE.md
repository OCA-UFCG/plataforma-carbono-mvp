# GEE routes

`app/api/gee/{tile,stats,point,timeseries}/route.ts` — all `POST`, Node runtime, `force-dynamic`. Each one: validates input (`lib/mapa/geeValidation.ts`), checks the allowlist, authenticates (`lib/mapa/geeAuth.ts`, with `setDeadline`), builds the image via `buildEeImage`, evaluates with a timeout (`lib/mapa/geeEvaluate.ts`). There is an in-memory per-IP rate limiter (`lib/mapa/rateLimit.ts`) and a server-side `tileUrl` cache with a 90 min TTL (`lib/mapa/tileCache.ts`; the `unmaskValue` flag is part of the cache key, without which the two ESA CCI layers would serve the same tile).

Error messages are deliberately generic — they must not leak the credentials path.
