"use client"

import type React from "react"
import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Button } from "@/components/ui/button"
import { submitGame } from "@/app/actions"
import { useRouter } from "next/navigation"
import { PlayerSearchCombobox } from "@/components/player-search-combobox"
import { CheckCircle2, Info, Trophy } from "lucide-react"
import { Textarea } from "@/components/ui/textarea"
import { Checkbox } from "@/components/ui/checkbox"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { ApprovedOpsSelect } from "@/components/approved-ops-select"
import { DEFAULT_APPROVED_OPS, getApprovedOpsSeason, isOpInSeason, type ApprovedOpsId } from "@/lib/seasons"
import { getPacksForKillzone, groupKillzones, isCustomKillzone, type LayoutPack } from "@/lib/killzones"

type ReferenceData = {
  countries: Array<{ id: number; name: string }>
  killzones: Array<{ id: number; name: string; category?: string | null; sort_order?: number | null }>
  critops: Array<{ id: number; name: string; seasons?: string[] | null }>
  tacops: Array<{ id: number; name: string; archetype: string; seasons?: string[] | null }>
  killteams: Array<{ id: number; name: string }>
}

type GameEntryFormProps = {
  players: any[]
  countries: ReferenceData["countries"]
  killteams: ReferenceData["killteams"]
  killzones: ReferenceData["killzones"]
  tacops: ReferenceData["tacops"]
  critops: ReferenceData["critops"]
  layoutPacks: LayoutPack[]
}

export function GameEntryForm({
  players,
  countries,
  killteams,
  killzones,
  tacops: allTacops,
  critops: allCritops,
  layoutPacks,
}: GameEntryFormProps) {
  const [killzoneId, setKillzoneId] = useState<string>("")
  const [layoutPackId, setLayoutPackId] = useState<string>("")
  const killzonePacks = getPacksForKillzone(layoutPacks, killzoneId)

  const handleKillzoneChange = (value: string) => {
    setKillzoneId(value)
    setLayoutPackId(getPacksForKillzone(layoutPacks, value)[0]?.id.toString() ?? "")
    setFormFields((prev) => ({ ...prev, killzone: !!value }))
  }
  const router = useRouter()
  const [approvedOps, setApprovedOps] = useState<ApprovedOpsId>(DEFAULT_APPROVED_OPS)
  const approvedSeason = getApprovedOpsSeason(approvedOps)
  const critops = allCritops.filter((op) => isOpInSeason(op, approvedSeason))
  const tacops = allTacops.filter((op) => isOpInSeason(op, approvedSeason))

  const handleApprovedOpsChange = (value: ApprovedOpsId) => {
    setApprovedOps(value)
    setFormFields((prev) => ({ ...prev, critop: false, player1_tacop: false, player2_tacop: false }))
  }
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const [showSuccessScreen, setShowSuccessScreen] = useState(false)
  const [mapLayout, setMapLayout] = useState<string>("")
  const [customMapLayout, setCustomMapLayout] = useState<string>("")
  const [useCustomDate, setUseCustomDate] = useState(false)
  const [customDate, setCustomDate] = useState<string>("")
  const [selectedCountry, setSelectedCountry] = useState<string>("")
  const [lastPlayer1Id, setLastPlayer1Id] = useState<string>("")
  const [lastCountry, setLastCountry] = useState<string>("")

  const [player1Scores, setPlayer1Scores] = useState({ tacop: 0, critop: 0, killop: 0 })
  const [player1ScoreErrors, setPlayer1ScoreErrors] = useState({ tacop: false, critop: false, killop: false })
  const [player1PrimaryOp, setPlayer1PrimaryOp] = useState<string>("")
  const [player1Id, setPlayer1Id] = useState<string>("")

  const [player2Scores, setPlayer2Scores] = useState({ tacop: 0, critop: 0, killop: 0 })
  const [player2ScoreErrors, setPlayer2ScoreErrors] = useState({ tacop: false, critop: false, killop: false })
  const [player2PrimaryOp, setPlayer2PrimaryOp] = useState<string>("")
  const [player2Id, setPlayer2Id] = useState<string>("")

  const [isAnonymousOpponent, setIsAnonymousOpponent] = useState(false)
  const [isCompetitivePlay, setIsCompetitivePlay] = useState(false)
  const [notes, setNotes] = useState("")

  const [formFields, setFormFields] = useState({
    country: false,
    killzone: false,
    critop: false,
    player1_name: false,
    player1_killteam: false,
    player1_tacop: false,
    player1_primary_op: false,
    player1_tacop_score: false,
    player1_critop_score: false,
    player1_killop_score: false,
    player2_name: false,
    player2_killteam: false,
    player2_tacop: false,
    player2_primary_op: false,
    player2_tacop_score: false,
    player2_critop_score: false,
    player2_killop_score: false,
  })

  const validateScore = (value: string): boolean => {
    const num = Number(value)
    return !isNaN(num) && num >= 0 && num <= 6 && value !== ""
  }

  const isFormValid =
    Object.values(formFields).every(Boolean) &&
    !player1ScoreErrors.tacop &&
    !player1ScoreErrors.critop &&
    !player1ScoreErrors.killop &&
    !player2ScoreErrors.tacop &&
    !player2ScoreErrors.critop &&
    !player2ScoreErrors.killop

  const calculatePrimaryOpScore = (primaryOp: string, scores: { tacop: number; critop: number; killop: number }) => {
    if (primaryOp === "TacOp") return Math.ceil(scores.tacop / 2)
    if (primaryOp === "CritOp") return Math.ceil(scores.critop / 2)
    if (primaryOp === "KillOp") return Math.ceil(scores.killop / 2)
    return 0
  }

  const player1PrimaryScore = calculatePrimaryOpScore(player1PrimaryOp, player1Scores)
  const player2PrimaryScore = calculatePrimaryOpScore(player2PrimaryOp, player2Scores)

  const player1Total = player1Scores.tacop + player1Scores.critop + player1Scores.killop + player1PrimaryScore
  const player2Total = player2Scores.tacop + player2Scores.critop + player2Scores.killop + player2PrimaryScore

  const getVPBoxStyle = (playerTotal: number, opponentTotal: number) => {
    if (playerTotal > opponentTotal) {
      return "bg-green-500/20 border-2 border-green-500/50"
    } else if (playerTotal < opponentTotal) {
      return "bg-red-500/20 border-2 border-red-500/50"
    } else {
      return "bg-muted/50 border-2 border-muted-foreground/30"
    }
  }

  const getVPTextStyle = (playerTotal: number, opponentTotal: number) => {
    if (playerTotal > opponentTotal) {
      return "text-green-500"
    } else if (playerTotal < opponentTotal) {
      return "text-red-500"
    } else {
      return "text-muted-foreground"
    }
  }

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setIsSubmitting(true)
    setError(null)
    setSuccess(false)

    const form = e.currentTarget
    const formData = new FormData(form)

    const finalMapLayout = mapLayout === "custom" ? customMapLayout : mapLayout
    formData.set("map_layout", finalMapLayout)
    formData.set("layout_pack_id", killzonePacks.length > 0 ? layoutPackId : "")

    formData.set("player1_primary_op_score", player1PrimaryScore.toString())
    formData.set("player2_primary_op_score", player2PrimaryScore.toString())

    if (isAnonymousOpponent) {
      formData.set("is_anonymous_opponent", "true")
    }

    formData.set("competitive_play", isCompetitivePlay ? "true" : "false")
    if (notes.trim()) {
      formData.set("notes", notes.trim())
    }

    if (useCustomDate && customDate) {
      const dateValue = customDate.includes("T") ? customDate : `${customDate}T00:00`
      formData.set("custom_date", dateValue)
    }

    try {
      const result = await submitGame(formData)

      if (result.success) {
        setLastPlayer1Id(player1Id)
        setLastCountry(selectedCountry)

        setSuccess(true)
        setShowSuccessScreen(true)
        form.reset()

        setMapLayout("")
        setCustomMapLayout("")
        setKillzoneId("")
        setLayoutPackId("")
        setUseCustomDate(false)
        setCustomDate("")
        setPlayer1Id("")
        setPlayer1Scores({ tacop: 0, critop: 0, killop: 0 })
        setPlayer1ScoreErrors({ tacop: false, critop: false, killop: false })
        setPlayer1PrimaryOp("")
        setPlayer2Id("")
        setPlayer2Scores({ tacop: 0, critop: 0, killop: 0 })
        setPlayer2ScoreErrors({ tacop: false, critop: false, killop: false })
        setPlayer2PrimaryOp("")
        setIsAnonymousOpponent(false)
        setIsCompetitivePlay(false)
        setNotes("")
        setSelectedCountry("")
        setFormFields({
          country: false,
          killzone: false,
          critop: false,
          player1_name: false,
          player1_killteam: false,
          player1_tacop: false,
          player1_primary_op: false,
          player1_tacop_score: false,
          player1_critop_score: false,
          player1_killop_score: false,
          player2_name: false,
          player2_killteam: false,
          player2_tacop: false,
          player2_primary_op: false,
          player2_tacop_score: false,
          player2_critop_score: false,
          player2_killop_score: false,
        })
        router.refresh()
      } else if (result.error) {
        setError(result.error)
      }
    } catch (err) {
      console.error("[v0] Unexpected error during form submission:", err)
      setError("An unexpected error occurred. Please try again.")
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleSubmitAnother = () => {
    window.location.href = "/submit"
  }

  useEffect(() => {
    if (typeof window !== "undefined" && !selectedCountry && !lastCountry) {
      // Try to fetch country from IP geolocation first
      fetch("https://ipapi.co/json/")
        .then((response) => response.json())
        .then((data) => {
          const countryName = data.country_name
          if (countryName) {
            const country = countries.find((c: { name: string }) => c.name === countryName)
            if (country) {
              setSelectedCountry(country.id.toString())
              setFormFields((prev) => ({ ...prev, country: true }))
              return
            }
          }

          // Fallback to browser locale if IP detection fails
          const locale = navigator.language || "en-US"
          const countryCode = locale.split("-")[1]?.toUpperCase()

          const countryMap: Record<string, string> = {
            US: "United States",
            GB: "United Kingdom",
            DE: "Germany",
            FR: "France",
            ES: "Spain",
            IT: "Italy",
            CA: "Canada",
            AU: "Australia",
            NZ: "New Zealand",
            JP: "Japan",
            CN: "China",
            BR: "Brazil",
            MX: "Mexico",
            AR: "Argentina",
            CL: "Chile",
            NL: "Netherlands",
            BE: "Belgium",
            SE: "Sweden",
            NO: "Norway",
            DK: "Denmark",
            FI: "Finland",
            PL: "Poland",
            CZ: "Czech Republic",
            AT: "Austria",
            CH: "Switzerland",
            PT: "Portugal",
            GR: "Greece",
            IE: "Ireland",
            RU: "Russia",
            IN: "India",
            KR: "South Korea",
            SG: "Singapore",
            TH: "Thailand",
            MY: "Malaysia",
            PH: "Philippines",
            ID: "Indonesia",
            VN: "Vietnam",
            ZA: "South Africa",
            EG: "Egypt",
            IL: "Israel",
            TR: "Turkey",
            SA: "Saudi Arabia",
            AE: "United Arab Emirates",
          }

          const detectedCountryName = countryCode ? countryMap[countryCode] : null

          if (detectedCountryName) {
            const country = countries.find((c: { name: string }) => c.name === detectedCountryName)
            if (country) {
              setSelectedCountry(country.id.toString())
              setFormFields((prev) => ({ ...prev, country: true }))
            }
          }
        })
        .catch(() => {
          // If geolocation fails completely, fall back to browser locale
          const locale = navigator.language || "en-US"
          const countryCode = locale.split("-")[1]?.toUpperCase()

          const countryMap: Record<string, string> = {
            US: "United States",
            GB: "United Kingdom",
            DE: "Germany",
            FR: "France",
            ES: "Spain",
            IT: "Italy",
            CA: "Canada",
            AU: "Australia",
            NZ: "New Zealand",
            JP: "Japan",
            CN: "China",
            BR: "Brazil",
            MX: "Mexico",
            AR: "Argentina",
            CL: "Chile",
            NL: "Netherlands",
            BE: "Belgium",
            SE: "Sweden",
            NO: "Norway",
            DK: "Denmark",
            FI: "Finland",
            PL: "Poland",
            CZ: "Czech Republic",
            AT: "Austria",
            CH: "Switzerland",
            PT: "Portugal",
            GR: "Greece",
            IE: "Ireland",
            RU: "Russia",
            IN: "India",
            KR: "South Korea",
            SG: "Singapore",
            TH: "Thailand",
            MY: "Malaysia",
            PH: "Philippines",
            ID: "Indonesia",
            VN: "Vietnam",
            ZA: "South Africa",
            EG: "Egypt",
            IL: "Israel",
            TR: "Turkey",
            SA: "Saudi Arabia",
            AE: "United Arab Emirates",
          }

          const detectedCountryName = countryCode ? countryMap[countryCode] : null

          if (detectedCountryName) {
            const country = countries.find((c: { name: string }) => c.name === detectedCountryName)
            if (country) {
              setSelectedCountry(country.id.toString())
              setFormFields((prev) => ({ ...prev, country: true }))
            }
          }
        })
    }
  }, [countries, selectedCountry, lastCountry])

  if (showSuccessScreen) {
    return (
      <Card className="border-border bg-card">
        <CardContent className="flex flex-col items-center justify-center py-16 text-center">
          <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-green-500/20">
            <CheckCircle2 className="h-12 w-12 text-green-500" />
          </div>
          <h2 className="mb-2 text-3xl font-bold text-foreground">Game Recorded Successfully!</h2>
          <p className="mb-8 text-lg text-muted-foreground">
            Your Kill Team battle has been added to the global statistics.
          </p>
          <div className="flex gap-4">
            <Button onClick={handleSubmitAnother} size="lg">
              Submit Another Game
            </Button>
            <Button onClick={() => router.push("/matchlog")} variant="outline" size="lg">
              View Matchlog
            </Button>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="border-border bg-card">
      <CardHeader>
        <CardTitle className="text-2xl">Record a Game</CardTitle>
        <CardDescription>Enter the details of your Kill Team battle</CardDescription>
      </CardHeader>
      <CardContent>
        <TooltipProvider>
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Game Details Section */}
            <div className="space-y-4 rounded-lg border border-border bg-muted/50 p-4">
              <h3 className="text-lg font-semibold text-foreground">Game Details</h3>
              <div className="grid gap-4 md:grid-cols-2">
                <ApprovedOpsSelect value={approvedOps} onValueChange={handleApprovedOpsChange} />
                <div className="hidden md:block" aria-hidden="true" />

                <div className="space-y-2">
                  <Label htmlFor="country">Country</Label>
                  <Select
                    name="country"
                    required
                    value={selectedCountry}
                    onValueChange={(value) => {
                      setSelectedCountry(value)
                      setFormFields((prev) => ({ ...prev, country: !!value }))
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select country" />
                    </SelectTrigger>
                    <SelectContent>
                      {countries.map((country) => (
                        <SelectItem key={country.id} value={country.id.toString()}>
                          {country.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="critop">Critical Operation</Label>
                  <Select
                    key={`critop-${approvedOps}`}
                    name="critop"
                    required
                    onValueChange={(value) => {
                      setFormFields((prev) => ({ ...prev, critop: !!value }))
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select CritOp" />
                    </SelectTrigger>
                    <SelectContent>
                      {critops.map((critop) => (
                        <SelectItem key={critop.id} value={critop.id.toString()}>
                          {critop.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="killzone">Killzone</Label>
                  <Select name="killzone" required value={killzoneId} onValueChange={handleKillzoneChange}>
                    <SelectTrigger id="killzone">
                      <SelectValue placeholder="Select killzone" />
                    </SelectTrigger>
                    <SelectContent>
                      {groupKillzones(killzones).map((group, index) => (
                        <SelectGroup key={group.category}>
                          {index > 0 && <SelectSeparator />}
                          <SelectLabel className="text-xs uppercase tracking-wide text-muted-foreground">
                            {group.label}
                          </SelectLabel>
                          {group.killzones.map((killzone) => (
                            <SelectItem
                              key={killzone.id}
                              value={killzone.id.toString()}
                              className={isCustomKillzone(killzone.name) ? "italic" : undefined}
                            >
                              {killzone.name}
                            </SelectItem>
                          ))}
                        </SelectGroup>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="map_layout_select">
                    Map Layout <span className="text-muted-foreground text-xs">(Optional)</span>
                  </Label>
                  {killzonePacks.length > 1 && (
                    <Select value={layoutPackId} onValueChange={setLayoutPackId}>
                      <SelectTrigger aria-label="Layout pack">
                        <SelectValue placeholder="Select layout pack" />
                      </SelectTrigger>
                      <SelectContent>
                        {killzonePacks.map((pack) => (
                          <SelectItem key={pack.id} value={pack.id.toString()}>
                            {pack.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                  <Select value={mapLayout} onValueChange={setMapLayout}>
                    <SelectTrigger id="map_layout_select">
                      <SelectValue placeholder="Select map layout" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1">1</SelectItem>
                      <SelectItem value="2">2</SelectItem>
                      <SelectItem value="3">3</SelectItem>
                      <SelectItem value="4">4</SelectItem>
                      <SelectItem value="5">5</SelectItem>
                      <SelectItem value="6">6</SelectItem>
                      <SelectItem value="custom">Custom</SelectItem>
                    </SelectContent>
                  </Select>
                  {mapLayout === "custom" && (
                    <Input
                      placeholder="Enter custom map layout"
                      value={customMapLayout}
                      onChange={(e) => setCustomMapLayout(e.target.value)}
                    />
                  )}
                </div>

                <div className="space-y-2 md:col-span-2">
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="use_custom_date"
                      checked={useCustomDate}
                      onChange={(e) => setUseCustomDate(e.target.checked)}
                      className="h-4 w-4 rounded border-border"
                    />
                    <Label htmlFor="use_custom_date" className="text-sm font-normal cursor-pointer">
                      Set custom game date
                    </Label>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Info className="h-4 w-4 text-muted-foreground cursor-help" />
                      </TooltipTrigger>
                      <TooltipContent className="max-w-xs">
                        <p>
                          Set the date when the game was played. Time is optional and will default to midnight if not
                          specified.
                        </p>
                      </TooltipContent>
                    </Tooltip>
                  </div>
                  {useCustomDate && (
                    <div className="space-y-2">
                      <Label htmlFor="custom_date">
                        Game Date {/* Added note about optional time */}
                        <span className="text-muted-foreground text-xs ml-2">(Time optional)</span>
                      </Label>
                      <Input
                        id="custom_date"
                        type="datetime-local"
                        value={customDate}
                        onChange={(e) => setCustomDate(e.target.value)}
                        max={new Date().toISOString().slice(0, 16)}
                      />
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* VS illustration between player sections */}
            <div className="relative grid gap-6 lg:grid-cols-2">
              <div className="pointer-events-none absolute left-1/2 bottom-6 z-10 hidden -translate-x-1/2 lg:flex">
                <div className="relative flex items-center justify-center">
                  {/* Left line */}
                  <div className="absolute right-full mr-4 h-1 w-32 bg-gradient-to-r from-transparent to-primary/50" />

                  {/* VS Badge */}
                  <div className="relative flex items-center justify-center">
                    <div className="absolute inset-0 rounded-lg bg-gradient-to-br from-black via-primary/50 to-primary blur-sm" />
                    <div className="relative rounded-lg border-2 border-primary/50 bg-gradient-to-br from-black via-primary/30 to-primary px-6 py-3">
                      <span className="text-4xl font-black tracking-wider text-white drop-shadow-[0_2px_8px_rgba(201,106,58,0.5)]">
                        VS
                      </span>
                    </div>
                  </div>

                  {/* Right line */}
                  <div className="absolute left-full ml-4 h-1 w-32 bg-gradient-to-l from-transparent to-primary/50" />
                </div>
              </div>

              {/* Player 1 Column */}
              <div className="space-y-4 rounded-lg border border-border bg-muted/50 p-4">
                <h3 className="text-lg font-semibold text-foreground">Player 1</h3>

                {/* Player 1 Info */}
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="player1_id">Player</Label>
                    <PlayerSearchCombobox
                      value={player1Id}
                      onValueChange={(value) => {
                        setPlayer1Id(value)
                        setFormFields((prev) => ({ ...prev, player1_name: !!value }))
                      }}
                      placeholder="Search by name or ID (#123)"
                      name="player1_id"
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="player1_killteam">Kill Team</Label>
                    <Select
                      name="player1_killteam"
                      required
                      onValueChange={(value) => setFormFields((prev) => ({ ...prev, player1_killteam: !!value }))}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select kill team" />
                      </SelectTrigger>
                      <SelectContent>
                        {killteams.map((killteam) => (
                          <SelectItem key={killteam.id} value={killteam.id.toString()}>
                            {killteam.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="player1_tacop">Selected TacOp</Label>
                    <Select
                      key={`p1-tacop-${approvedOps}`}
                      name="player1_tacop"
                      required
                      onValueChange={(value) => setFormFields((prev) => ({ ...prev, player1_tacop: !!value }))}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select TacOp" />
                      </SelectTrigger>
                      <SelectContent>
                        {tacops.map((tacop) => (
                          <SelectItem key={tacop.id} value={tacop.id.toString()}>
                            {tacop.name} ({tacop.archetype})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="player1_primary_op">Selected Primary Op</Label>
                    <Select
                      name="player1_primary_op"
                      value={player1PrimaryOp}
                      onValueChange={(value) => {
                        setPlayer1PrimaryOp(value)
                        setFormFields((prev) => ({ ...prev, player1_primary_op: !!value }))
                      }}
                      required
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select Primary Op" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="CritOp">CritOp</SelectItem>
                        <SelectItem value="TacOp">TacOp</SelectItem>
                        <SelectItem value="KillOp">KillOp</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Player 1 Scoring */}
                <div className="space-y-2 pt-4 border-t border-border">
                  <Label className="text-base font-semibold">Scoring</Label>
                  <div className="grid gap-3">
                    <div className="space-y-2">
                      <Label htmlFor="player1_critop_score">CritOp Score (0-6)</Label>
                      <Input
                        id="player1_critop_score"
                        name="player1_critop_score"
                        type="number"
                        min="0"
                        max="6"
                        placeholder="0-6"
                        required
                        className={player1ScoreErrors.critop ? "border-destructive focus-visible:ring-destructive" : ""}
                        onChange={(e) => {
                          const value = e.target.value
                          const isValid = validateScore(value)
                          setPlayer1ScoreErrors((prev) => ({ ...prev, critop: !isValid }))
                          setPlayer1Scores((prev) => ({ ...prev, critop: isValid ? Number(value) : 0 }))
                          setFormFields((prev) => ({ ...prev, player1_critop_score: isValid }))
                        }}
                      />
                      {player1ScoreErrors.critop && (
                        <p className="text-xs text-destructive">Score must be between 0 and 6</p>
                      )}
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="player1_tacop_score">TacOp Score (0-6)</Label>
                      <Input
                        id="player1_tacop_score"
                        name="player1_tacop_score"
                        type="number"
                        min="0"
                        max="6"
                        placeholder="0-6"
                        required
                        className={player1ScoreErrors.tacop ? "border-destructive focus-visible:ring-destructive" : ""}
                        onChange={(e) => {
                          const value = e.target.value
                          const isValid = validateScore(value)
                          setPlayer1ScoreErrors((prev) => ({ ...prev, tacop: !isValid }))
                          setPlayer1Scores((prev) => ({ ...prev, tacop: isValid ? Number(value) : 0 }))
                          setFormFields((prev) => ({ ...prev, player1_tacop_score: isValid }))
                        }}
                      />
                      {player1ScoreErrors.tacop && (
                        <p className="text-xs text-destructive">Score must be between 0 and 6</p>
                      )}
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="player1_killop_score">KillOp Score (0-6)</Label>
                      <Input
                        id="player1_killop_score"
                        name="player1_killop_score"
                        type="number"
                        min="0"
                        max="6"
                        placeholder="0-6"
                        required
                        className={player1ScoreErrors.killop ? "border-destructive focus-visible:ring-destructive" : ""}
                        onChange={(e) => {
                          const value = e.target.value
                          const isValid = validateScore(value)
                          setPlayer1ScoreErrors((prev) => ({ ...prev, killop: !isValid }))
                          setPlayer1Scores((prev) => ({ ...prev, killop: isValid ? Number(value) : 0 }))
                          setFormFields((prev) => ({ ...prev, player1_killop_score: isValid }))
                        }}
                      />
                      {player1ScoreErrors.killop && (
                        <p className="text-xs text-destructive">Score must be between 0 and 6</p>
                      )}
                    </div>
                    <div className="space-y-2">
                      <Label>PrimaryOp Score (Auto-calculated)</Label>
                      <div className="flex h-10 items-center rounded-md border border-input bg-background/50 px-3 text-sm">
                        {player1PrimaryScore > 0 ? player1PrimaryScore : "-"}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Player 1 Total VP */}
                <div
                  className={`rounded-lg p-3 text-center transition-colors ${getVPBoxStyle(player1Total, player2Total)}`}
                >
                  <div className="text-sm text-muted-foreground">Total Victory Points</div>
                  <div className={`text-3xl font-bold ${getVPTextStyle(player1Total, player2Total)}`}>
                    {player1Total}
                  </div>
                </div>
              </div>

              {/* Player 2 Column */}
              <div className="space-y-4 rounded-lg border border-border bg-muted/50 p-4">
                <h3 className="text-lg font-semibold text-foreground">Player 2</h3>

                {/* Player 2 Info */}
                <div className="space-y-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="player2_id">Player</Label>
                      <div className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          id="anonymous_opponent"
                          checked={isAnonymousOpponent}
                          onChange={(e) => {
                            setIsAnonymousOpponent(e.target.checked)
                            if (e.target.checked) {
                              setPlayer2Id("")
                              setFormFields((prev) => ({ ...prev, player2_name: true }))
                            } else {
                              setFormFields((prev) => ({ ...prev, player2_name: false }))
                            }
                          }}
                          className="h-4 w-4 rounded border-border"
                        />
                        <Label htmlFor="anonymous_opponent" className="text-sm font-normal cursor-pointer">
                          Anonymous opponent
                        </Label>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Info className="h-4 w-4 text-muted-foreground cursor-help" />
                          </TooltipTrigger>
                          <TooltipContent className="max-w-xs">
                            <p>
                              If you are uncertain whether the other player consents to having their data uploaded,
                              please select "Anonymous Opponent" to upload the data in anonymized form.
                            </p>
                            <p className="mt-2 text-xs text-muted-foreground">
                              Note: Games against anonymous opponents are excluded from ELO calculations.
                            </p>
                          </TooltipContent>
                        </Tooltip>
                      </div>
                    </div>
                    <PlayerSearchCombobox
                      value={player2Id}
                      onValueChange={(value) => {
                        setPlayer2Id(value)
                        setFormFields((prev) => ({ ...prev, player2_name: !!value }))
                      }}
                      placeholder="Search by name or ID (#123)"
                      name="player2_id"
                      required={!isAnonymousOpponent}
                      disabled={isAnonymousOpponent}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="player2_killteam">Kill Team</Label>
                    <Select
                      name="player2_killteam"
                      required
                      onValueChange={(value) => setFormFields((prev) => ({ ...prev, player2_killteam: !!value }))}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select kill team" />
                      </SelectTrigger>
                      <SelectContent>
                        {killteams.map((killteam) => (
                          <SelectItem key={killteam.id} value={killteam.id.toString()}>
                            {killteam.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="player2_tacop">Selected TacOp</Label>
                    <Select
                      key={`p2-tacop-${approvedOps}`}
                      name="player2_tacop"
                      required
                      onValueChange={(value) => setFormFields((prev) => ({ ...prev, player2_tacop: !!value }))}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select TacOp" />
                      </SelectTrigger>
                      <SelectContent>
                        {tacops.map((tacop) => (
                          <SelectItem key={tacop.id} value={tacop.id.toString()}>
                            {tacop.name} ({tacop.archetype})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="player2_primary_op">Selected Primary Op</Label>
                    <Select
                      name="player2_primary_op"
                      value={player2PrimaryOp}
                      onValueChange={(value) => {
                        setPlayer2PrimaryOp(value)
                        setFormFields((prev) => ({ ...prev, player2_primary_op: !!value }))
                      }}
                      required
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select Primary Op" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="CritOp">CritOp</SelectItem>
                        <SelectItem value="TacOp">TacOp</SelectItem>
                        <SelectItem value="KillOp">KillOp</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Player 2 Scoring */}
                <div className="space-y-2 pt-4 border-t border-border">
                  <Label className="text-base font-semibold">Scoring</Label>
                  <div className="grid gap-3">
                    <div className="space-y-2">
                      <Label htmlFor="player2_critop_score">CritOp Score (0-6)</Label>
                      <Input
                        id="player2_critop_score"
                        name="player2_critop_score"
                        type="number"
                        min="0"
                        max="6"
                        placeholder="0-6"
                        required
                        className={player2ScoreErrors.critop ? "border-destructive focus-visible:ring-destructive" : ""}
                        onChange={(e) => {
                          const value = e.target.value
                          const isValid = validateScore(value)
                          setPlayer2ScoreErrors((prev) => ({ ...prev, critop: !isValid }))
                          setPlayer2Scores((prev) => ({ ...prev, critop: isValid ? Number(value) : 0 }))
                          setFormFields((prev) => ({ ...prev, player2_critop_score: isValid }))
                        }}
                      />
                      {player2ScoreErrors.critop && (
                        <p className="text-xs text-destructive">Score must be between 0 and 6</p>
                      )}
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="player2_tacop_score">TacOp Score (0-6)</Label>
                      <Input
                        id="player2_tacop_score"
                        name="player2_tacop_score"
                        type="number"
                        min="0"
                        max="6"
                        placeholder="0-6"
                        required
                        className={player2ScoreErrors.tacop ? "border-destructive focus-visible:ring-destructive" : ""}
                        onChange={(e) => {
                          const value = e.target.value
                          const isValid = validateScore(value)
                          setPlayer2ScoreErrors((prev) => ({ ...prev, tacop: !isValid }))
                          setPlayer2Scores((prev) => ({ ...prev, tacop: isValid ? Number(value) : 0 }))
                          setFormFields((prev) => ({ ...prev, player2_tacop_score: isValid }))
                        }}
                      />
                      {player2ScoreErrors.tacop && (
                        <p className="text-xs text-destructive">Score must be between 0 and 6</p>
                      )}
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="player2_killop_score">KillOp Score (0-6)</Label>
                      <Input
                        id="player2_killop_score"
                        name="player2_killop_score"
                        type="number"
                        min="0"
                        max="6"
                        placeholder="0-6"
                        required
                        className={player2ScoreErrors.killop ? "border-destructive focus-visible:ring-destructive" : ""}
                        onChange={(e) => {
                          const value = e.target.value
                          const isValid = validateScore(value)
                          setPlayer2ScoreErrors((prev) => ({ ...prev, killop: !isValid }))
                          setPlayer2Scores((prev) => ({ ...prev, killop: isValid ? Number(value) : 0 }))
                          setFormFields((prev) => ({ ...prev, player2_killop_score: isValid }))
                        }}
                      />
                      {player2ScoreErrors.killop && (
                        <p className="text-xs text-destructive">Score must be between 0 and 6</p>
                      )}
                    </div>
                    <div className="space-y-2">
                      <Label>PrimaryOp Score (Auto-calculated)</Label>
                      <div className="flex h-10 items-center rounded-md border border-input bg-background/50 px-3 text-sm">
                        {player2PrimaryScore > 0 ? player2PrimaryScore : "-"}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Player 2 Total VP */}
                <div
                  className={`rounded-lg p-3 text-center transition-colors ${getVPBoxStyle(player2Total, player1Total)}`}
                >
                  <div className="text-sm text-muted-foreground">Total Victory Points</div>
                  <div className={`text-3xl font-bold ${getVPTextStyle(player2Total, player1Total)}`}>
                    {player2Total}
                  </div>
                </div>
              </div>
            </div>

            {/* Tournament Match & Notes */}
            <div className="space-y-4 rounded-lg border border-border p-4">
              <div className="flex items-center gap-2">
                <Checkbox
                  id="competitive_play"
                  checked={isCompetitivePlay}
                  onCheckedChange={(checked) => setIsCompetitivePlay(checked === true)}
                />
                <Label htmlFor="competitive_play" className="flex items-center gap-2 text-sm font-normal cursor-pointer">
                  <Trophy className="h-4 w-4 text-amber-500" />
                  Tournament Match
                </Label>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Info className="h-4 w-4 text-muted-foreground cursor-help" />
                  </TooltipTrigger>
                  <TooltipContent className="max-w-xs">
                    <p>Check this field when the game was held in a competitive tournament setting.</p>
                  </TooltipContent>
                </Tooltip>
              </div>

              <div className="space-y-2">
                <Label htmlFor="notes" className="text-sm">Notes <span className="text-muted-foreground text-xs">(optional)</span></Label>
                <Textarea
                  id="notes"
                  placeholder="Add any notes about this game..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="resize-none"
                  rows={2}
                />
              </div>
            </div>

            {error && !success && (
              <div className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{error}</div>
            )}

            {success && !error && (
              <div className="rounded-lg bg-green-500/10 p-3 text-sm text-green-500">Game recorded successfully!</div>
            )}

            <Button type="submit" className="w-full" size="lg" disabled={isSubmitting || !isFormValid}>
              {isSubmitting ? "Recording Game..." : "Record Game"}
            </Button>
          </form>
        </TooltipProvider>
      </CardContent>
    </Card>
  )
}
