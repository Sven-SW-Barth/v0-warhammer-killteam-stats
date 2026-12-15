export type SeasonId = "Volkus" | "Tombworld" | "Armageddon"
export type SeasonFilter = SeasonId | "all"

export interface Season {
  id: SeasonId
  name: string
  /** Inclusive start as ISO timestamp, or null for "since the beginning" */
  start: string | null
  /** Exclusive end as ISO timestamp, or null for "ongoing" */
  end: string | null
}

// Season boundaries use Central European Time, aligned with the first balance slate of each season.
const TOMBWORLD_START = "2025-08-30T00:00:00+02:00"
// Armageddon launches early (pre-release) on 14.12.2026; its balance slate is officially dated 19.12.2026.
const ARMAGEDDON_START = "2026-12-14T00:00:00+01:00"

/** Slates that take effect before their official release_date: official date -> effective date. */
const PRE_RELEASE_SLATES: Record<string, string> = {
  "2026-12-19": "2026-12-06",
}

/** The date a balance slate actually takes effect for filtering (YYYY-MM-DD). */
export function getSlateEffectiveDate(releaseDate: string): string {
  return PRE_RELEASE_SLATES[releaseDate] ?? releaseDate
}

export function isPreReleaseSlate(releaseDate: string): boolean {
  return releaseDate in PRE_RELEASE_SLATES
}

export const SEASONS: Season[] = [
  { id: "Armageddon", name: "Armageddon", start: ARMAGEDDON_START, end: null },
  { id: "Tombworld", name: "Tombworld", start: TOMBWORLD_START, end: ARMAGEDDON_START },
  { id: "Volkus", name: "Volkus", start: null, end: TOMBWORLD_START },
]

export const DEFAULT_SEASON: SeasonId = "Armageddon"

export function parseSeasonFilter(value: string | null | undefined): SeasonFilter {
  if (value === "all") return "all"
  return SEASONS.some((s) => s.id === value) ? (value as SeasonId) : DEFAULT_SEASON
}

export function getSeason(id: SeasonId): Season {
  return SEASONS.find((s) => s.id === id)!
}

export function getSeasonForDate(date: string | Date): SeasonId {
  const time = new Date(date).getTime()
  const match = SEASONS.find(
    (s) =>
      (s.start === null || time >= new Date(s.start).getTime()) &&
      (s.end === null || time < new Date(s.end).getTime()),
  )
  return match?.id ?? DEFAULT_SEASON
}

export function isInSeason(date: string | Date, filter: SeasonFilter): boolean {
  return filter === "all" || getSeasonForDate(date) === filter
}

/** A game's season comes from its Approved Ops (stored `season`); older rows without one fall back to the date. */
export function getGameSeason(game: { season?: string | null; created_at: string }): SeasonId {
  return SEASONS.some((s) => s.id === game.season) ? (game.season as SeasonId) : getSeasonForDate(game.created_at)
}

export function isGameInSeason(game: { season?: string | null; created_at: string }, filter: SeasonFilter): boolean {
  return filter === "all" || getGameSeason(game) === filter
}

/** Infers the season from the ops played: AO26 ops are Armageddon-only, AO25 ops are Tombworld/Volkus. */
export function getSeasonFromOps(opSeasons: Array<string[] | null | undefined>, date: string | Date): SeasonId {
  if (opSeasons.some((s) => s?.length === 1 && s[0] === "Armageddon")) return "Armageddon"
  if (opSeasons.some((s) => s && s.length > 0 && !s.includes("Armageddon"))) {
    return new Date(date).getTime() < new Date(TOMBWORLD_START).getTime() ? "Volkus" : "Tombworld"
  }
  return getSeasonForDate(date)
}

/**
 * Balance slates have a date-only release_date (YYYY-MM-DD); midday UTC keeps it on the right side of a CET boundary.
 * Season membership uses the official date, so a pre-release slate stays in the season it was released for.
 */
export function isSlateInSeason(releaseDate: string, filter: SeasonFilter): boolean {
  return isInSeason(`${releaseDate}T12:00:00Z`, filter)
}

/** The season new games are submitted into (based on the current date). */
export function getCurrentSeason(): SeasonId {
  return getSeasonForDate(new Date())
}

export type ApprovedOpsId = "AO26" | "AO25"

export const APPROVED_OPS: Array<{ id: ApprovedOpsId; label: string; season: SeasonId }> = [
  { id: "AO26", label: "AO26 (Armageddon)", season: "Armageddon" },
  { id: "AO25", label: "AO25 (Tombworld)", season: "Tombworld" },
]

export const DEFAULT_APPROVED_OPS: ApprovedOpsId = "AO26"

export function getApprovedOpsSeason(id: ApprovedOpsId): SeasonId {
  return APPROVED_OPS.find((ao) => ao.id === id)?.season ?? DEFAULT_SEASON
}

/** Whether an op (critop / tacop) row with a `seasons` array is part of the given season. */
export function isOpInSeason(op: { seasons?: string[] | null }, season: SeasonId): boolean {
  return !op.seasons || op.seasons.length === 0 || op.seasons.includes(season)
}
