export const CUSTOM_KILLZONE_NAME = "Custom"

export type KillzoneCategory = "competitive" | "legacy" | "other"

export type LayoutPack = {
  id: number
  killzone_id: number
  name: string
  sort_order: number
}

type SortableKillzone = { name: string; sort_order?: number | null; category?: string | null }

export const KILLZONE_CATEGORY_LABELS: Record<KillzoneCategory, string> = {
  competitive: "Competitive",
  legacy: "Legacy",
  other: "Other",
}

const CATEGORY_ORDER: KillzoneCategory[] = ["competitive", "legacy", "other"]

export function isCustomKillzone(name: string | null | undefined) {
  return name?.trim().toLowerCase() === CUSTOM_KILLZONE_NAME.toLowerCase()
}

export function sortKillzones<T extends SortableKillzone>(killzones: T[]): T[] {
  return [...killzones].sort((a, b) => {
    const aCustom = isCustomKillzone(a.name)
    const bCustom = isCustomKillzone(b.name)
    if (aCustom !== bCustom) return aCustom ? 1 : -1
    const orderDiff = (a.sort_order ?? 100) - (b.sort_order ?? 100)
    if (orderDiff !== 0) return orderDiff
    return a.name.localeCompare(b.name)
  })
}

export function groupKillzones<T extends SortableKillzone>(killzones: T[]) {
  const sorted = sortKillzones(killzones)
  return CATEGORY_ORDER.map((category) => ({
    category,
    label: KILLZONE_CATEGORY_LABELS[category],
    killzones: sorted.filter((kz) => {
      const kzCategory = CATEGORY_ORDER.includes(kz.category as KillzoneCategory) ? kz.category : "other"
      return kzCategory === category
    }),
  })).filter((group) => group.killzones.length > 0)
}

export function getPacksForKillzone(layoutPacks: LayoutPack[], killzoneId: number | string | null | undefined) {
  if (killzoneId === null || killzoneId === undefined || killzoneId === "") return []
  const id = Number(killzoneId)
  return layoutPacks.filter((pack) => pack.killzone_id === id).sort((a, b) => a.sort_order - b.sort_order)
}
