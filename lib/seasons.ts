export type SeasonId = "Tombworld" | "Armageddon"
export type SeasonFilter = SeasonId | "all"

export interface Season {
  id: SeasonId
  name: string
  /** Inclusive start as ISO timestamp, or null for "since the beginning" */
  start: string | null
  /** Exclusive end as ISO timestamp, or null for "ongoing" */
  end: string | null
}

// Season boundaries use Central European Time (19.12.2026 00:00 CET).
const ARMAGEDDON_START = "2026-12-19T00:00:00+01:00"

export const SEASONS: Season[] = [
  { id: "Armageddon", name: "Armageddon", start: ARMAGEDDON_START, end: null },
  { id: "Tombworld", name: "Tombworld", start: null, end: ARMAGEDDON_START },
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
