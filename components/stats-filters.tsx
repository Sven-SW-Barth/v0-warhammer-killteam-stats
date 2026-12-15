"use client"

import { useRouter, usePathname } from "next/navigation"
import { useState, useTransition, useEffect } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import { CalendarIcon, Filter, X } from "lucide-react"
import { format } from "date-fns"
import { SeasonSelect } from "@/components/season-select"
import { isCustomKillzone, sortKillzones } from "@/lib/killzones"
import {
  DEFAULT_SEASON,
  getSlateEffectiveDate,
  isPreReleaseSlate,
  isSlateInSeason,
  type SeasonFilter,
} from "@/lib/seasons"

type Killzone = {
  id: number
  name: string
}

type Country = {
  id: number
  name: string
  code: string
}

type RulesUpdate = {
  id: number
  name: string
  release_date: string
}

function SlateLabel({ slate }: { slate: RulesUpdate }) {
  return (
  <span>
  {slate.name} ({isPreReleaseSlate(slate.release_date) && <em>Pre </em>}
  {format(new Date(slate.release_date), "dd.MM.yyyy")})
  </span>
  )
}

type StatsFiltersProps = {
  killzones?: Killzone[]
  countries?: Country[]
  rulesUpdates?: RulesUpdate[]
  /** Hidden start date (YYYY-MM-DD) for pre-release slates: the first AO26 game in the database. */
  preReleaseStartDate?: string
  initialFilters?: {
    season?: SeasonFilter
    startDate?: string
    endDate?: string
    countryId?: string
    killzoneId?: string
    showLessThan3Games?: string
    showDeclassified?: string
  }
}

export function StatsFilters({
  killzones = [],
  countries = [],
  rulesUpdates = [],
  preReleaseStartDate,
  initialFilters = {},
}: StatsFiltersProps) {
  const getEffectiveDate = (releaseDate: string) =>
    isPreReleaseSlate(releaseDate) && preReleaseStartDate ? preReleaseStartDate : getSlateEffectiveDate(releaseDate)
  const slateDate = (slate: RulesUpdate) => new Date(getEffectiveDate(slate.release_date))
  const router = useRouter()
  const pathname = usePathname()
  const [isPending, startTransition] = useTransition()

  const initialSeason = initialFilters.season || DEFAULT_SEASON
  const getSeasonSlates = (s: SeasonFilter) => rulesUpdates.filter((ru) => isSlateInSeason(ru.release_date, s))

  // Default start is the season's first slate; across all seasons it is Hivestorm (launch).
  const getDefaultStartSlate = (s: SeasonFilter) => {
    const slates = getSeasonSlates(s)
    if (s === "all") return slates.find((ru) => ru.name.toLowerCase().includes("hivestorm")) ?? slates[0]
    return slates[0]
  }

  const initialDefaultStart = getDefaultStartSlate(initialSeason)
  const defaultStartRulesUpdateId = initialDefaultStart ? String(initialDefaultStart.id) : ""

  // Determine initial start rules update ID from date
  const getInitialStartRulesUpdateId = () => {
    if (initialFilters.startDate) {
      const matchingUpdate = rulesUpdates.find(ru => getEffectiveDate(ru.release_date) === initialFilters.startDate)
      if (matchingUpdate) return String(matchingUpdate.id)
      return "custom"
    }
    return defaultStartRulesUpdateId
  }

  // Determine initial end rules update ID from date
  const getInitialEndRulesUpdateId = () => {
    if (initialFilters.endDate) {
      const matchingUpdate = rulesUpdates.find(ru => getEffectiveDate(ru.release_date) === initialFilters.endDate)
      if (matchingUpdate) return String(matchingUpdate.id)
      return "custom"
    }
    return "all"
  }

  const [startRulesUpdateId, setStartRulesUpdateId] = useState<string>(getInitialStartRulesUpdateId())
  const [endRulesUpdateId, setEndRulesUpdateId] = useState<string>(getInitialEndRulesUpdateId())
  const [useCustomStartDate, setUseCustomStartDate] = useState<boolean>(getInitialStartRulesUpdateId() === "custom")
  const [useCustomEndDate, setUseCustomEndDate] = useState<boolean>(getInitialEndRulesUpdateId() === "custom")

  const [startDate, setStartDate] = useState<Date | undefined>(
    initialFilters.startDate
      ? new Date(initialFilters.startDate)
      : initialDefaultStart
        ? slateDate(initialDefaultStart)
        : undefined,
  )
  const [endDate, setEndDate] = useState<Date | undefined>(
    initialFilters.endDate ? new Date(initialFilters.endDate) : undefined,
  )
  const [season, setSeason] = useState<SeasonFilter>(initialSeason)
  const seasonSlates = getSeasonSlates(season)

  const resetTimeframeForSeason = (s: SeasonFilter) => {
    const defaultStart = getDefaultStartSlate(s)
    setStartRulesUpdateId(defaultStart ? String(defaultStart.id) : "")
    setEndRulesUpdateId("all")
    setUseCustomStartDate(false)
    setUseCustomEndDate(false)
    setStartDate(defaultStart ? slateDate(defaultStart) : undefined)
    setEndDate(undefined)
  }

  const handleSeasonChange = (s: SeasonFilter) => {
    setSeason(s)
    resetTimeframeForSeason(s)
  }
  const [countryId, setCountryId] = useState<string>(initialFilters.countryId || "all")
  const [killzoneId, setKillzoneId] = useState<string>(initialFilters.killzoneId || "all")

  const [showLessThan3Games, setShowLessThan3Games] = useState<boolean>(initialFilters.showLessThan3Games !== "false")
  const [showDeclassified, setShowDeclassified] = useState<boolean>(initialFilters.showDeclassified !== "false")

  // Update start date when rules update selection changes
  useEffect(() => {
    if (!useCustomStartDate && startRulesUpdateId && startRulesUpdateId !== "all") {
      const selectedUpdate = rulesUpdates.find(ru => String(ru.id) === startRulesUpdateId)
      if (selectedUpdate) {
        setStartDate(slateDate(selectedUpdate))
      }
    }
  }, [startRulesUpdateId, useCustomStartDate, rulesUpdates])

  // Update end date when rules update selection changes
  useEffect(() => {
    if (!useCustomEndDate && endRulesUpdateId && endRulesUpdateId !== "all") {
      const selectedUpdate = rulesUpdates.find(ru => String(ru.id) === endRulesUpdateId)
      if (selectedUpdate) {
        setEndDate(slateDate(selectedUpdate))
      }
    } else if (!useCustomEndDate && endRulesUpdateId === "all") {
      setEndDate(undefined)
    }
  }, [endRulesUpdateId, useCustomEndDate, rulesUpdates])

  const hasActiveFilters =
    startDate !== undefined || endDate !== undefined || countryId !== "all" || killzoneId !== "all"

  const applyFilters = () => {
    const params = new URLSearchParams()

    params.set("season", season)
    if (startDate) {
      params.set("startDate", format(startDate, "yyyy-MM-dd"))
    }
    if (endDate) {
      params.set("endDate", format(endDate, "yyyy-MM-dd"))
    }
    if (countryId && countryId !== "all") {
      params.set("countryId", countryId)
    }
    if (killzoneId && killzoneId !== "all") {
      params.set("killzoneId", killzoneId)
    }
    params.set("showLessThan3Games", String(showLessThan3Games))
    params.set("showDeclassified", String(showDeclassified))

    startTransition(() => {
      router.push(`${pathname}?${params.toString()}`)
    })
  }

  const clearFilters = () => {
    resetTimeframeForSeason(DEFAULT_SEASON)
    setSeason(DEFAULT_SEASON)
    setCountryId("all")
    setKillzoneId("all")
    setShowLessThan3Games(true)
    setShowDeclassified(true)

    startTransition(() => {
      router.push(pathname)
    })
  }

  return (
    <Card className="mb-6">
      <CardContent className="pt-6">
        <div className="flex items-center gap-2 mb-4">
          <Filter className="h-5 w-5 text-muted-foreground" />
          <h3 className="font-semibold text-lg">Filters</h3>
          {hasActiveFilters && (
            <Badge variant="secondary" className="ml-auto">
              Active
            </Badge>
          )}
        </div>

        <div className="mb-4 flex flex-col gap-2 md:max-w-xs">
          <Label htmlFor="stats-season">Season</Label>
          <SeasonSelect id="stats-season" value={season} onValueChange={handleSeasonChange} />
        </div>

        {/* Timeframe Section */}
        <div className="mb-4">
          <Label className="text-sm font-medium mb-2 block">Timeframe</Label>
          <div className="grid gap-4 md:grid-cols-2">
            {/* Start Date */}
            <div className="space-y-2 min-w-0">
              <Label className="text-xs text-muted-foreground">Start</Label>
              <Select 
                value={startRulesUpdateId} 
                onValueChange={setStartRulesUpdateId}
                disabled={useCustomStartDate}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select start" />
                </SelectTrigger>
                <SelectContent>
                  {seasonSlates.map((ru) => (
                    <SelectItem key={ru.id} value={String(ru.id)}>
                      <SlateLabel slate={ru} />
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="custom-start-date"
                  checked={useCustomStartDate}
                  onCheckedChange={(checked) => {
                    setUseCustomStartDate(checked as boolean)
                    if (!checked && startRulesUpdateId) {
                      const selectedUpdate = rulesUpdates.find(ru => String(ru.id) === startRulesUpdateId)
                      if (selectedUpdate) {
                        setStartDate(slateDate(selectedUpdate))
                      }
                    }
                  }}
                />
                <Label htmlFor="custom-start-date" className="text-xs font-normal cursor-pointer">
                  Select custom date
                </Label>
              </div>
              {useCustomStartDate && (
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" className="w-full justify-start text-left font-normal bg-transparent">
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {startDate ? format(startDate, "PPP") : "Select date"}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={startDate}
                      onSelect={setStartDate}
                      disabled={(date) => (endDate ? date > endDate : false) || date > new Date()}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
              )}
            </div>

            {/* End Date */}
            <div className="space-y-2 min-w-0">
              <Label className="text-xs text-muted-foreground">End</Label>
              <Select 
                value={endRulesUpdateId} 
                onValueChange={setEndRulesUpdateId}
                disabled={useCustomEndDate}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select end" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Today (Latest)</SelectItem>
                  {seasonSlates.map((ru) => (
                    <SelectItem key={ru.id} value={String(ru.id)}>
                      <SlateLabel slate={ru} />
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="custom-end-date"
                  checked={useCustomEndDate}
                  onCheckedChange={(checked) => {
                    setUseCustomEndDate(checked as boolean)
                    if (!checked) {
                      if (endRulesUpdateId === "all") {
                        setEndDate(undefined)
                      } else {
                        const selectedUpdate = rulesUpdates.find(ru => String(ru.id) === endRulesUpdateId)
                        if (selectedUpdate) {
                          setEndDate(slateDate(selectedUpdate))
                        }
                      }
                    }
                  }}
                />
                <Label htmlFor="custom-end-date" className="text-xs font-normal cursor-pointer">
                  Select custom date
                </Label>
              </div>
              {useCustomEndDate && (
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" className="w-full justify-start text-left font-normal bg-transparent">
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {endDate ? format(endDate, "PPP") : "Select date"}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={endDate}
                      onSelect={setEndDate}
                      disabled={(date) => (startDate ? date < startDate : false) || date > new Date()}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
              )}
            </div>
          </div>
        </div>

        {/* Country & Killzone Row */}
        <div className="grid gap-4 md:grid-cols-2 mb-4">
          <div className="space-y-2">
            <Label htmlFor="country">Country</Label>
            <Select value={countryId} onValueChange={setCountryId}>
              <SelectTrigger id="country">
                <SelectValue placeholder="All Countries" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Countries</SelectItem>
                {countries.map((country) => (
                  <SelectItem key={country.id} value={String(country.id)}>
                    {country.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="killzone">Killzone</Label>
            <Select value={killzoneId} onValueChange={setKillzoneId}>
              <SelectTrigger id="killzone">
                <SelectValue placeholder="All Killzones" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Killzones</SelectItem>
                {sortKillzones(killzones).map((killzone) => (
                  <SelectItem
                    key={killzone.id}
                    value={String(killzone.id)}
                    className={isCustomKillzone(killzone.name) ? "italic" : undefined}
                  >
                    {killzone.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="flex items-center gap-6 border-t pt-4 pb-2">
          <div className="flex items-center space-x-2">
            <Checkbox
              id="show-less-than-3"
              checked={showLessThan3Games}
              onCheckedChange={(checked) => setShowLessThan3Games(checked as boolean)}
            />
            <Label htmlFor="show-less-than-3" className="text-sm font-normal cursor-pointer">
              Display teams with less than 3 games
            </Label>
          </div>
          <div className="flex items-center space-x-2">
            <Checkbox
              id="show-declassified"
              checked={showDeclassified}
              onCheckedChange={(checked) => setShowDeclassified(checked as boolean)}
            />
            <Label htmlFor="show-declassified" className="text-sm font-normal cursor-pointer">
              Display declassified teams
            </Label>
          </div>
        </div>

        <div className="flex gap-2 mt-4">
          <Button onClick={applyFilters} disabled={isPending} className="flex-1">
            {isPending ? "Applying..." : "Apply Filters"}
          </Button>
          {hasActiveFilters && (
            <Button onClick={clearFilters} variant="outline" disabled={isPending} className="bg-transparent">
              <X className="h-4 w-4 mr-2" />
              Clear All
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
