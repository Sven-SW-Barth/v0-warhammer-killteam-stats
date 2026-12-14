"use client"

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { SEASONS, type SeasonFilter } from "@/lib/seasons"

type SeasonSelectProps = {
  id?: string
  value: SeasonFilter
  onValueChange: (value: SeasonFilter) => void
  className?: string
}

export function SeasonSelect({ id, value, onValueChange, className }: SeasonSelectProps) {
  return (
    <Select value={value} onValueChange={(v) => onValueChange(v as SeasonFilter)}>
      <SelectTrigger id={id} className={className} aria-label="Season">
        <SelectValue placeholder="Season" />
      </SelectTrigger>
      <SelectContent>
        {SEASONS.map((season) => (
          <SelectItem key={season.id} value={season.id}>
            {season.name}
          </SelectItem>
        ))}
        <SelectItem value="all">All Seasons</SelectItem>
      </SelectContent>
    </Select>
  )
}
