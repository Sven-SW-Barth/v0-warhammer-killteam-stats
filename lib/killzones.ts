export const CUSTOM_KILLZONE_NAME = "Custom"

export function isCustomKillzone(name: string | null | undefined) {
  return name?.trim().toLowerCase() === CUSTOM_KILLZONE_NAME.toLowerCase()
}

export function sortKillzones<T extends { name: string }>(killzones: T[]): T[] {
  return [...killzones].sort((a, b) => {
    const aCustom = isCustomKillzone(a.name)
    const bCustom = isCustomKillzone(b.name)
    if (aCustom !== bCustom) return aCustom ? 1 : -1
    return a.name.localeCompare(b.name)
  })
}
