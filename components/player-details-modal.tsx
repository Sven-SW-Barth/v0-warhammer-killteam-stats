"use client"

import { useState, useEffect } from "react"
import { SeasonSelect } from "@/components/season-select"
import { DEFAULT_SEASON, isInSeason, type SeasonFilter } from "@/lib/seasons"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { format } from "date-fns"
import { SimpleLineChart } from "@/components/simple-line-chart"
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select"
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover"
import { Checkbox } from "@/components/ui/checkbox"
import { Button } from "@/components/ui/button"
import { ChevronDown } from "lucide-react"

interface PlayerDetailsModalProps {
  playerId: string
  playerName: string
  open: boolean
  onOpenChange: (open: boolean) => void
}

interface TacOpStats {
  name: string
  games: number
  totalScore: number
  avgScore: number
  wins: number
  losses: number
  draws: number
  winRate: number
}

interface CritOpStats {
  name: string
  games: number
  totalScore: number
  avgScore: number
  wins: number
  losses: number
  draws: number
  winRate: number
}

interface PrimaryOpStats {
  name: string
  games: number
  totalScore: number
  avgScore: number
  wins: number
  losses: number
  draws: number
  winRate: number
}

interface KillteamStats {
  name: string
  games: number
  wins: number
  losses: number
  draws: number
  winRate: number
}

interface KillzoneStats {
  name: string
  games: number
  wins: number
  losses: number
  draws: number
  winRate: number
}

interface FrequentOpponent {
  id: string
  name: string
  games: number
}

interface EloDataPoint {
  date: string
  elo: number
  gameNumber: number
  hasElo: boolean // Track whether this game has actual ELO data
}

interface EnemyKillteamStats {
  name: string
  games: number
  wins: number
  losses: number
  draws: number
  winRate: number
}

const PLAYER_ICONS: Record<string, string> = {
  effdeedee: "/necron-symbol.svg",
  dalmose: "/dalmose-symbol.png",
}

export function PlayerDetailsModal({ playerId, playerName, open, onOpenChange }: PlayerDetailsModalProps) {
  const [loading, setLoading] = useState(true)
  const [tacOpStats, setTacOpStats] = useState<TacOpStats[]>([])
  const [critOpStats, setCritOpStats] = useState<CritOpStats[]>([])
  const [primaryOpStats, setPrimaryOpStats] = useState<PrimaryOpStats[]>([])
  const [killteamStats, setKillteamStats] = useState<KillteamStats[]>([])
  const [killzoneStats, setKillzoneStats] = useState<KillzoneStats[]>([])
  const [enemyKillteamStats, setEnemyKillteamStats] = useState<EnemyKillteamStats[]>([])
  const [allEnemyKillteamStats, setAllEnemyKillteamStats] = useState<EnemyKillteamStats[]>([])
  const [selectedKillteam, setSelectedKillteam] = useState<string>("all")
  const [selectedOpponentKillteam, setSelectedOpponentKillteam] = useState<string>("all")
  const [selectedSeason, setSelectedSeason] = useState<SeasonFilter>(DEFAULT_SEASON)
  const [allGames, setAllGames] = useState<any[]>([])
  const [eloProgression, setEloProgression] = useState<EloDataPoint[]>([])
  const [frequentOpponents, setFrequentOpponents] = useState<FrequentOpponent[]>([])
  const [allOpponents, setAllOpponents] = useState<FrequentOpponent[]>([])
  const [selectedOpponentIds, setSelectedOpponentIds] = useState<string[]>([])
  const [playerData, setPlayerData] = useState<any | null>(null)
  const [showAllKillteams, setShowAllKillteams] = useState(false)
  const [filteredSummary, setFilteredSummary] = useState<{
    games: number
    wins: number
    losses: number
    draws: number
    winRate: number
  }>({ games: 0, wins: 0, losses: 0, draws: 0, winRate: 0 })

  useEffect(() => {
    if (open && playerId) {
      setShowAllKillteams(false)
      setSelectedKillteam("all")
      setSelectedOpponentKillteam("all")
      setSelectedSeason(DEFAULT_SEASON)
      fetchPlayerDetails()
    }
  }, [open, playerId])

  useEffect(() => {
    if (playerData?.games) {
      const stats = calculateFilteredStats(
        playerData.games,
        selectedKillteam,
        selectedOpponentKillteam,
        selectedOpponentIds,
        selectedSeason,
      )
      setTacOpStats(stats.tacOpStats)
      setCritOpStats(stats.critOpStats)
      setPrimaryOpStats(stats.primaryOpStats)
      setKillzoneStats(stats.killzoneStats)
      setEnemyKillteamStats(stats.enemyKillteamStats)
      setFilteredSummary(stats.summary)
    }
  }, [playerData, selectedKillteam, selectedOpponentKillteam, selectedOpponentIds, selectedSeason])

  function calculateFilteredStats(
    games: any[],
    killteamFilter: string,
    opponentKillteamFilter: string,
    opponentIds: string[],
    seasonFilter: SeasonFilter,
  ) {
    let filteredGames = games.filter((game) => isInSeason(game.created_at, seasonFilter))

    // Filter by selected opponents (players)
    filteredGames = filteredGames.filter((game) => {
      const isPlayer1 = game.player1_id.toString() === playerId
      const opponentId = isPlayer1 ? game.player2_id.toString() : game.player1_id.toString()
      return opponentIds.includes(opponentId)
    })

    // Filter by player's killteam
    if (killteamFilter !== "all") {
      filteredGames = filteredGames.filter((game) => {
        const isPlayer1 = game.player1_id.toString() === playerId
        const killteam = isPlayer1 ? game.player1_killteam : game.player2_killteam
        return killteam?.name === killteamFilter
      })
    }

    // Filter by opponent's killteam
    if (opponentKillteamFilter !== "all") {
      filteredGames = filteredGames.filter((game) => {
        const isPlayer1 = game.player1_id.toString() === playerId
        const opponentKillteam = isPlayer1 ? game.player2_killteam : game.player1_killteam
        return opponentKillteam?.name === opponentKillteamFilter
      })
    }

    const tacOpMap = new Map<
      string,
      { games: number; totalScore: number; wins: number; losses: number; draws: number }
    >()
    filteredGames.forEach((game) => {
      const isPlayer1 = game.player1_id.toString() === playerId
      const tacOp = isPlayer1 ? game.player1_tacop : game.player2_tacop
      const tacOpScore = isPlayer1 ? game.player1_tacop_score : game.player2_tacop_score

      if (!tacOp || !tacOp.name) return

      const tacOpName = tacOp.name

      const playerScore = isPlayer1
        ? game.player1_tacop_score +
          game.player1_critop_score +
          game.player1_killop_score +
          (game.player1_primary_op_score || 0)
        : game.player2_tacop_score +
          game.player2_critop_score +
          game.player2_killop_score +
          (game.player2_primary_op_score || 0)

      const opponentScore = isPlayer1
        ? game.player2_tacop_score +
          game.player2_critop_score +
          game.player2_killop_score +
          (game.player2_primary_op_score || 0)
        : game.player1_tacop_score +
          game.player1_critop_score +
          game.player1_killop_score +
          (game.player1_primary_op_score || 0)

      if (!tacOpMap.has(tacOpName)) {
        tacOpMap.set(tacOpName, { games: 0, totalScore: 0, wins: 0, losses: 0, draws: 0 })
      }
      const stats = tacOpMap.get(tacOpName)!
      stats.games++
      stats.totalScore += tacOpScore

      if (playerScore > opponentScore) {
        stats.wins++
      } else if (playerScore < opponentScore) {
        stats.losses++
      } else {
        stats.draws++
      }
    })

    const tacOps: TacOpStats[] = Array.from(tacOpMap.entries()).map(([name, stats]) => ({
      name,
      games: stats.games,
      totalScore: stats.totalScore,
      avgScore: stats.totalScore / stats.games,
      wins: stats.wins,
      losses: stats.losses,
      draws: stats.draws,
      winRate: (stats.wins / stats.games) * 100,
    }))
    tacOps.sort((a, b) => b.games - a.games)

    const critOpMap = new Map<
      string,
      { games: number; totalScore: number; wins: number; losses: number; draws: number }
    >()
    filteredGames.forEach((game) => {
      const isPlayer1 = game.player1_id.toString() === playerId
      const critOp = game.critop
      const critOpScore = isPlayer1 ? game.player1_critop_score : game.player2_critop_score

      if (!critOp || !critOp.name) return

      const critOpName = critOp.name

      const playerScore = isPlayer1
        ? game.player1_tacop_score +
          game.player1_critop_score +
          game.player1_killop_score +
          (game.player1_primary_op_score || 0)
        : game.player2_tacop_score +
          game.player2_critop_score +
          game.player2_killop_score +
          (game.player2_primary_op_score || 0)

      const opponentScore = isPlayer1
        ? game.player2_tacop_score +
          game.player2_critop_score +
          game.player2_killop_score +
          (game.player2_primary_op_score || 0)
        : game.player1_tacop_score +
          game.player1_critop_score +
          game.player1_killop_score +
          (game.player1_primary_op_score || 0)

      if (!critOpMap.has(critOpName)) {
        critOpMap.set(critOpName, { games: 0, totalScore: 0, wins: 0, losses: 0, draws: 0 })
      }
      const stats = critOpMap.get(critOpName)!
      stats.games++
      stats.totalScore += critOpScore

      if (playerScore > opponentScore) {
        stats.wins++
      } else if (playerScore < opponentScore) {
        stats.losses++
      } else {
        stats.draws++
      }
    })

    const critOps: CritOpStats[] = Array.from(critOpMap.entries()).map(([name, stats]) => ({
      name,
      games: stats.games,
      totalScore: stats.totalScore,
      avgScore: stats.totalScore / stats.games,
      wins: stats.wins,
      losses: stats.losses,
      draws: stats.draws,
      winRate: (stats.wins / stats.games) * 100,
    }))
    critOps.sort((a, b) => b.games - a.games)

    const primaryOpMap = new Map<
      string,
      { games: number; totalScore: number; wins: number; losses: number; draws: number }
    >()
    filteredGames.forEach((game) => {
      const isPlayer1 = game.player1_id.toString() === playerId
      const primaryOpName = isPlayer1 ? game.player1_primary_op : game.player2_primary_op
      const primaryOpScore = isPlayer1 ? game.player1_primary_op_score : game.player2_primary_op_score

      if (primaryOpName && primaryOpScore) {
        const playerScore = isPlayer1
          ? game.player1_tacop_score +
            game.player1_critop_score +
            game.player1_killop_score +
            (game.player1_primary_op_score || 0)
          : game.player2_tacop_score +
            game.player2_critop_score +
            game.player2_killop_score +
            (game.player2_primary_op_score || 0)

        const opponentScore = isPlayer1
          ? game.player2_tacop_score +
            game.player2_critop_score +
            game.player2_killop_score +
            (game.player2_primary_op_score || 0)
          : game.player1_tacop_score +
            game.player1_critop_score +
            game.player1_killop_score +
            (game.player1_primary_op_score || 0)

        if (!primaryOpMap.has(primaryOpName)) {
          primaryOpMap.set(primaryOpName, { games: 0, totalScore: 0, wins: 0, losses: 0, draws: 0 })
        }
        const stats = primaryOpMap.get(primaryOpName)!
        stats.games++
        stats.totalScore += primaryOpScore

        if (playerScore > opponentScore) {
          stats.wins++
        } else if (playerScore < opponentScore) {
          stats.losses++
        } else {
          stats.draws++
        }
      }
    })

    const primaryOps: PrimaryOpStats[] = Array.from(primaryOpMap.entries()).map(([name, stats]) => ({
      name,
      games: stats.games,
      totalScore: stats.totalScore,
      avgScore: stats.totalScore / stats.games,
      wins: stats.wins,
      losses: stats.losses,
      draws: stats.draws,
      winRate: (stats.wins / stats.games) * 100,
    }))
    primaryOps.sort((a, b) => b.games - a.games)

    const killzoneMap = new Map<string, { games: number; wins: number; losses: number; draws: number }>()
    filteredGames.forEach((game) => {
      const isPlayer1 = game.player1_id.toString() === playerId
      const killzone = game.killzone

      if (!killzone || !killzone.name) return

      const killzoneName = killzone.name

      const playerScore = isPlayer1
        ? game.player1_tacop_score +
          game.player1_critop_score +
          game.player1_killop_score +
          (game.player1_primary_op_score || 0)
        : game.player2_tacop_score +
          game.player2_critop_score +
          game.player2_killop_score +
          (game.player2_primary_op_score || 0)

      const opponentScore = isPlayer1
        ? game.player2_tacop_score +
          game.player2_critop_score +
          game.player2_killop_score +
          (game.player2_primary_op_score || 0)
        : game.player1_tacop_score +
          game.player1_critop_score +
          game.player1_killop_score +
          (game.player1_primary_op_score || 0)

      if (!killzoneMap.has(killzoneName)) {
        killzoneMap.set(killzoneName, { games: 0, wins: 0, losses: 0, draws: 0 })
      }
      const stats = killzoneMap.get(killzoneName)!
      stats.games++
      if (playerScore > opponentScore) {
        stats.wins++
      } else if (playerScore < opponentScore) {
        stats.losses++
      } else {
        stats.draws++
      }
    })

    const killzones: KillzoneStats[] = Array.from(killzoneMap.entries()).map(([name, stats]) => ({
      name,
      games: stats.games,
      wins: stats.wins,
      losses: stats.losses,
      draws: stats.draws,
      winRate: (stats.wins / stats.games) * 100,
    }))
    killzones.sort((a, b) => b.games - a.games)

    const enemyKillteamMap = new Map<string, { games: number; wins: number; losses: number; draws: number }>()
    filteredGames.forEach((game: any) => {
      const isPlayer1 = game.player1_id.toString() === playerId
      const enemyKillteam = isPlayer1 ? game.player2_killteam : game.player1_killteam

      if (!enemyKillteam || !enemyKillteam.name) return

      const enemyKillteamName = enemyKillteam.name

      const playerScore = isPlayer1
        ? game.player1_tacop_score +
          game.player1_critop_score +
          game.player1_killop_score +
          (game.player1_primary_op_score || 0)
        : game.player2_tacop_score +
          game.player2_critop_score +
          game.player2_killop_score +
          (game.player2_primary_op_score || 0)

      const opponentScore = isPlayer1
        ? game.player2_tacop_score +
          game.player2_critop_score +
          game.player2_killop_score +
          (game.player2_primary_op_score || 0)
        : game.player1_tacop_score +
          game.player1_critop_score +
          game.player1_killop_score +
          (game.player1_primary_op_score || 0)

      if (!enemyKillteamMap.has(enemyKillteamName)) {
        enemyKillteamMap.set(enemyKillteamName, { games: 0, wins: 0, losses: 0, draws: 0 })
      }
      const stats = enemyKillteamMap.get(enemyKillteamName)!
      stats.games++
      if (playerScore > opponentScore) {
        stats.wins++
      } else if (playerScore < opponentScore) {
        stats.losses++
      } else {
        stats.draws++
      }
    })

    const enemyKillteams: EnemyKillteamStats[] = Array.from(enemyKillteamMap.entries()).map(([name, stats]) => ({
      name,
      games: stats.games,
      wins: stats.wins,
      losses: stats.losses,
      draws: stats.draws,
      winRate: (stats.wins / stats.games) * 100,
    }))
    enemyKillteams.sort((a, b) => b.games - a.games)

    let summaryWins = 0
    let summaryLosses = 0
    let summaryDraws = 0
    filteredGames.forEach((game) => {
      const isPlayer1 = game.player1_id.toString() === playerId
      const playerScore = isPlayer1
        ? game.player1_tacop_score +
          game.player1_critop_score +
          game.player1_killop_score +
          (game.player1_primary_op_score || 0)
        : game.player2_tacop_score +
          game.player2_critop_score +
          game.player2_killop_score +
          (game.player2_primary_op_score || 0)
      const opponentScore = isPlayer1
        ? game.player2_tacop_score +
          game.player2_critop_score +
          game.player2_killop_score +
          (game.player2_primary_op_score || 0)
        : game.player1_tacop_score +
          game.player1_critop_score +
          game.player1_killop_score +
          (game.player1_primary_op_score || 0)

      if (playerScore > opponentScore) {
        summaryWins++
      } else if (playerScore < opponentScore) {
        summaryLosses++
      } else {
        summaryDraws++
      }
    })

    const summaryGames = filteredGames.length

    return {
      tacOpStats: tacOps,
      critOpStats: critOps,
      primaryOpStats: primaryOps,
      killzoneStats: killzones,
      enemyKillteamStats: enemyKillteams,
      summary: {
        games: summaryGames,
        wins: summaryWins,
        losses: summaryLosses,
        draws: summaryDraws,
        winRate: summaryGames > 0 ? (summaryWins / summaryGames) * 100 : 0,
      },
    }
  }

  async function fetchPlayerDetails() {
    setLoading(true)

    console.log("[v0] Fetching player details for:", playerId)

    try {
      const response = await fetch(`/api/players/${playerId}`)
      const { games, players, error } = await response.json()

      console.log("[v0] Query result:", { games, error })

      if (error) {
        console.error("[v0] Error fetching games:", error)
        setLoading(false)
        return
      }

      if (!games || games.length === 0) {
        console.log("[v0] No games found")
        setLoading(false)
        return
      }

      setAllGames(games)

      const playerMap = new Map<string, string>()
      players?.forEach((player: { id: string; playertag: string }) => {
        playerMap.set(player.id.toString(), player.playertag)
      })

      const opponentMap = new Map<string, { name: string; count: number }>()
      games.forEach((game) => {
        const isPlayer1 = game.player1_id.toString() === playerId
        const opponentId = isPlayer1 ? game.player2_id.toString() : game.player1_id.toString()
        const opponentName = playerMap.get(opponentId)

        if (!opponentName) {
          return
        }

        if (!opponentMap.has(opponentId)) {
          opponentMap.set(opponentId, { name: opponentName, count: 0 })
        }
        const stats = opponentMap.get(opponentId)!
        stats.count++
      })

      const opponents: FrequentOpponent[] = Array.from(opponentMap.entries())
        .map(([id, stats]) => ({
          id,
          name: stats.name,
          games: stats.count,
        }))
        .sort((a, b) => b.games - a.games)

      setFrequentOpponents(opponents.slice(0, 5))
      setAllOpponents(opponents)
      setSelectedOpponentIds(opponents.map((o) => o.id))

      const eloData: EloDataPoint[] = []
      let lastKnownElo = 1200 // Starting ELO
      games.forEach((game, index) => {
        const isPlayer1 = game.player1_id.toString() === playerId
        const eloAfter = isPlayer1 ? game.player1_elo_after : game.player2_elo_after

        if (eloAfter !== null && eloAfter !== undefined) {
          // Game has ELO data
          lastKnownElo = eloAfter
          eloData.push({
            date: format(new Date(game.created_at), "MMM dd, yyyy"),
            elo: eloAfter,
            gameNumber: index + 1,
            hasElo: true,
          })
        } else {
          // Game without ELO - use last known ELO and mark as grey
          eloData.push({
            date: format(new Date(game.created_at), "MMM dd, yyyy"),
            elo: lastKnownElo,
            gameNumber: index + 1,
            hasElo: false,
          })
        }
      })
      setEloProgression(eloData)

      const killteamMap = new Map<string, { games: number; wins: number; losses: number; draws: number }>()
      games.forEach((game) => {
        const isPlayer1 = game.player1_id.toString() === playerId
        const killteam = isPlayer1 ? game.player1_killteam : game.player2_killteam

        if (!killteam || !killteam.name) {
          return
        }

        const killteamName = killteam.name

        const playerScore = isPlayer1
          ? game.player1_tacop_score +
            game.player1_critop_score +
            game.player1_killop_score +
            (game.player1_primary_op_score || 0)
          : game.player2_tacop_score +
            game.player2_critop_score +
            game.player2_killop_score +
            (game.player2_primary_op_score || 0)

        const opponentScore = isPlayer1
          ? game.player2_tacop_score +
            game.player2_critop_score +
            game.player2_killop_score +
            (game.player2_primary_op_score || 0)
          : game.player1_tacop_score +
            game.player1_critop_score +
            game.player1_killop_score +
            (game.player1_primary_op_score || 0)

        if (!killteamMap.has(killteamName)) {
          killteamMap.set(killteamName, { games: 0, wins: 0, losses: 0, draws: 0 })
        }
        const stats = killteamMap.get(killteamName)!
        stats.games++
        if (playerScore > opponentScore) {
          stats.wins++
        } else if (playerScore < opponentScore) {
          stats.losses++
        } else {
          stats.draws++
        }
      })

      const killteams: KillteamStats[] = Array.from(killteamMap.entries()).map(([name, stats]) => ({
        name,
        games: stats.games,
        wins: stats.wins,
        losses: stats.losses,
        draws: stats.draws,
        winRate: (stats.wins / stats.games) * 100,
      }))
      killteams.sort((a, b) => b.games - a.games)

      setKillteamStats(killteams)

      const enemyKillteamMap = new Map<string, { games: number; wins: number; losses: number; draws: number }>()
      games.forEach((game: any) => {
        const isPlayer1 = game.player1_id.toString() === playerId
        const enemyKillteam = isPlayer1 ? game.player2_killteam : game.player1_killteam

        if (!enemyKillteam || !enemyKillteam.name) return

        const enemyKillteamName = enemyKillteam.name

        const playerScore = isPlayer1
          ? game.player1_tacop_score +
            game.player1_critop_score +
            game.player1_killop_score +
            (game.player1_primary_op_score || 0)
          : game.player2_tacop_score +
            game.player2_critop_score +
            game.player2_killop_score +
            (game.player2_primary_op_score || 0)

        const opponentScore = isPlayer1
          ? game.player2_tacop_score +
            game.player2_critop_score +
            game.player2_killop_score +
            (game.player2_primary_op_score || 0)
          : game.player1_tacop_score +
            game.player1_critop_score +
            game.player1_killop_score +
            (game.player1_primary_op_score || 0)

        if (!enemyKillteamMap.has(enemyKillteamName)) {
          enemyKillteamMap.set(enemyKillteamName, { games: 0, wins: 0, losses: 0, draws: 0 })
        }
        const stats = enemyKillteamMap.get(enemyKillteamName)!
        stats.games++
        if (playerScore > opponentScore) {
          stats.wins++
        } else if (playerScore < opponentScore) {
          stats.losses++
        } else {
          stats.draws++
        }
      })

      const enemyKillteams: EnemyKillteamStats[] = Array.from(enemyKillteamMap.entries()).map(([name, stats]) => ({
        name,
        games: stats.games,
        wins: stats.wins,
        losses: stats.losses,
        draws: stats.draws,
        winRate: (stats.wins / stats.games) * 100,
      }))
      enemyKillteams.sort((a, b) => b.games - a.games)

setEnemyKillteamStats(enemyKillteams)
      setAllEnemyKillteamStats(enemyKillteams)
  
      setPlayerData({ games, players })
      console.log("[v0] Processed stats successfully")
    } catch (error) {
      console.error("[v0] Error fetching player details:", error)
    } finally {
      setLoading(false)
    }
  }

  const getWinRateColor = (winRate: number) => {
    if (winRate >= 50) return "text-green-500"
    if (winRate >= 33) return "text-yellow-500"
    return "text-red-500"
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="max-h-[90vh] overflow-y-auto overflow-x-hidden p-4 md:p-6"
        style={{ maxWidth: "min(95vw, calc(100vw - 2rem))", width: "100%" }}
      >
        <DialogHeader>
          <DialogTitle className="text-2xl flex items-center gap-2">
            {PLAYER_ICONS[playerName.toLowerCase()] && (
              <img
                src={PLAYER_ICONS[playerName.toLowerCase()]}
                alt=""
                className="h-7 w-7 shrink-0 rounded-sm object-cover"
                aria-hidden="true"
              />
            )}
            {playerName}
          </DialogTitle>
        </DialogHeader>

        {loading ? (
          <div className="flex items-center justify-center py-8">
            <div className="text-muted-foreground">Loading player statistics...</div>
          </div>
        ) : (
          <div className="space-y-6 min-w-0 overflow-hidden">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {eloProgression.length > 0 && (
                <Card className="lg:col-span-2">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-lg">ELO Rating Progression</CardTitle>
                    <CardDescription>Rating development over {eloProgression.length} games</CardDescription>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <SimpleLineChart data={eloProgression} />
                  </CardContent>
                </Card>
              )}

              <div className="space-y-4">
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-lg">Kill Teams</CardTitle>
                    <CardDescription>Performance by faction</CardDescription>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <div className="space-y-2">
                      {(showAllKillteams ? killteamStats : killteamStats.slice(0, 5)).map((stat) => (
                        <div key={stat.name} className="flex justify-between items-center text-sm">
                          <span className="font-medium truncate flex-1">{stat.name}</span>
                          <div className="flex items-center gap-2 text-xs">
                            <span className="text-muted-foreground">{stat.games}G</span>
                            <span className="font-semibold min-w-[45px] text-right">{stat.winRate.toFixed(0)}%</span>
                          </div>
                        </div>
                      ))}
                      {killteamStats.length > 5 && (
                        <button
                          type="button"
                          onClick={() => setShowAllKillteams(!showAllKillteams)}
                          className="text-xs text-muted-foreground pt-1 hover:text-foreground transition-colors cursor-pointer"
                        >
                          {showAllKillteams ? "Show less" : `+${killteamStats.length - 5} more factions`}
                        </button>
                      )}
                    </div>
                  </CardContent>
                </Card>

                {frequentOpponents.length > 0 && (
                  <Card>
                    <CardHeader className="pb-3">
                      <CardTitle className="text-lg">Most Frequent Opponents</CardTitle>
                      <CardDescription>Top players faced</CardDescription>
                    </CardHeader>
                    <CardContent className="pt-0">
                      <div className="space-y-2">
                        {frequentOpponents.map((opponent, index) => (
                          <div key={opponent.id} className="flex justify-between items-center text-sm">
                            <span className="font-medium truncate flex-1">
                              {index + 1}. {opponent.name}
                            </span>
                            <span className="text-muted-foreground text-xs">{opponent.games} games</span>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                )}
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
                <h3 className="text-lg font-semibold">Operations Statistics</h3>
                <div className="flex flex-col gap-2 md:flex-row md:flex-wrap md:items-center md:gap-4">
                  <div className="flex flex-col gap-1 md:flex-row md:items-center md:gap-2">
                    <span className="text-sm text-muted-foreground">Season:</span>
                    <SeasonSelect
                      value={selectedSeason}
                      onValueChange={setSelectedSeason}
                      className="w-full md:w-[150px]"
                    />
                  </div>
                  <div className="flex flex-col gap-1 md:flex-row md:items-center md:gap-2">
                    <span className="text-sm text-muted-foreground">Kill Team:</span>
                    <Select value={selectedKillteam} onValueChange={setSelectedKillteam}>
                      <SelectTrigger className="w-full md:w-[180px]">
                        <SelectValue placeholder="Select killteam" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Kill Teams</SelectItem>
                        {[...killteamStats]
                          .sort((a, b) => a.name.localeCompare(b.name))
                          .map((kt) => (
                            <SelectItem key={kt.name} value={kt.name}>
                              {kt.name}
                            </SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex flex-col gap-1 md:flex-row md:items-center md:gap-2">
                    <span className="text-sm text-muted-foreground">Opponent Kill Teams:</span>
                    <Select value={selectedOpponentKillteam} onValueChange={setSelectedOpponentKillteam}>
                      <SelectTrigger className="w-full md:w-[180px]">
                        <SelectValue placeholder="Select kill team" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Kill Teams</SelectItem>
                        {[...allEnemyKillteamStats]
                          .sort((a, b) => a.name.localeCompare(b.name))
                          .map((kt) => (
                            <SelectItem key={kt.name} value={kt.name}>
                              {kt.name}
                            </SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex flex-col gap-1 md:flex-row md:items-center md:gap-2">
                    <span className="text-sm text-muted-foreground">Opponent:</span>
                    <Popover modal>
                      <PopoverTrigger asChild>
                        <Button
                          variant="outline"
                          className="w-full md:w-[180px] justify-between font-normal"
                          disabled={allOpponents.length === 0}
                        >
                          <span className="truncate">
                            {selectedOpponentIds.length === allOpponents.length
                              ? "All Opponents"
                              : selectedOpponentIds.length === 0
                                ? "No Opponents"
                                : `${selectedOpponentIds.length} selected`}
                          </span>
                          <ChevronDown className="h-4 w-4 shrink-0 opacity-50" />
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-[220px] p-0" align="end">
                        <div className="flex items-center justify-between gap-2 border-b p-2">
                          <button
                            type="button"
                            onClick={() => setSelectedOpponentIds(allOpponents.map((o) => o.id))}
                            className="text-xs font-medium text-primary hover:underline"
                          >
                            Select all
                          </button>
                          <button
                            type="button"
                            onClick={() => setSelectedOpponentIds([])}
                            className="text-xs font-medium text-muted-foreground hover:underline"
                          >
                            Uncheck all
                          </button>
                        </div>
                        <div className="max-h-[240px] overflow-y-auto p-1">
                          {allOpponents.map((opponent) => {
                            const checked = selectedOpponentIds.includes(opponent.id)
                            return (
                              <label
                                key={opponent.id}
                                className="flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-sm hover:bg-accent"
                              >
                                <Checkbox
                                  checked={checked}
                                  onCheckedChange={(value) => {
                                    setSelectedOpponentIds((prev) =>
                                      value === true
                                        ? [...prev, opponent.id]
                                        : prev.filter((id) => id !== opponent.id),
                                    )
                                  }}
                                />
                                <span className="flex-1 truncate">{opponent.name}</span>
                                <span className="text-xs text-muted-foreground">{opponent.games}G</span>
                              </label>
                            )
                          })}
                        </div>
                      </PopoverContent>
                    </Popover>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 rounded-md border bg-muted/40 px-4 py-3 text-sm">
                <div className="flex items-center gap-2">
                  <span className="text-muted-foreground">Games total:</span>
                  <span className="font-semibold">{filteredSummary.games}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-muted-foreground">Win Rate:</span>
                  <span className={`font-semibold ${getWinRateColor(filteredSummary.winRate)}`}>
                    {filteredSummary.winRate.toFixed(0)}%
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-muted-foreground">W/D/L:</span>
                  <span className="font-semibold">
                    <span className="text-green-600">{filteredSummary.wins}W</span>
                    {" / "}
                    <span className="text-gray-500">{filteredSummary.draws}D</span>
                    {" / "}
                    <span className="text-red-600">{filteredSummary.losses}L</span>
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-4">
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base">Critical Operations</CardTitle>
                    <CardDescription className="text-xs">CritOp performance</CardDescription>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <div className="space-y-2">
                      {critOpStats.length > 0 ? (
                        critOpStats.map((stat) => (
                          <div key={stat.name} className="flex justify-between items-center text-sm">
                            <span className="font-medium truncate flex-1">{stat.name}</span>
                            <div className="flex items-center gap-3 text-xs">
                              <span className="text-muted-foreground">{stat.games}G</span>
                              <span className="font-semibold min-w-[35px] text-right">{stat.avgScore.toFixed(1)}</span>
                              <span className={`${getWinRateColor(stat.winRate)} min-w-[45px] text-right`}>
                                {stat.winRate.toFixed(0)}%
                              </span>
                            </div>
                          </div>
                        ))
                      ) : (
                        <div className="text-center text-xs text-muted-foreground py-4">No data</div>
                      )}
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base">Tactical Operations</CardTitle>
                    <CardDescription className="text-xs">TacOp performance</CardDescription>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <div className="space-y-2">
                      {tacOpStats.length > 0 ? (
                        tacOpStats.map((stat) => (
                          <div key={stat.name} className="flex justify-between items-center text-sm">
                            <span className="font-medium truncate flex-1">{stat.name}</span>
                            <div className="flex items-center gap-3 text-xs">
                              <span className="text-muted-foreground">{stat.games}G</span>
                              <span className="font-semibold min-w-[35px] text-right">{stat.avgScore.toFixed(1)}</span>
                              <span className={`${getWinRateColor(stat.winRate)} min-w-[45px] text-right`}>
                                {stat.winRate.toFixed(0)}%
                              </span>
                            </div>
                          </div>
                        ))
                      ) : (
                        <div className="text-center text-xs text-muted-foreground py-4">No data</div>
                      )}
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base">Primary Operations</CardTitle>
                    <CardDescription className="text-xs">Primary Op performance</CardDescription>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <div className="space-y-2">
                      {primaryOpStats.length > 0 ? (
                        primaryOpStats.map((stat) => (
                          <div key={stat.name} className="flex justify-between items-center text-sm">
                            <span className="font-medium truncate flex-1">{stat.name}</span>
                            <div className="flex items-center gap-3 text-xs">
                              <span className="text-muted-foreground">{stat.games}G</span>
                              <span className="font-semibold min-w-[35px] text-right">{stat.avgScore.toFixed(1)}</span>
                              <span className={`${getWinRateColor(stat.winRate)} min-w-[45px] text-right`}>
                                {stat.winRate.toFixed(0)}%
                              </span>
                            </div>
                          </div>
                        ))
                      ) : (
                        <div className="text-center text-xs text-muted-foreground py-4">No data</div>
                      )}
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Kill Zones</CardTitle>
                    <CardDescription className="text-xs">Map performance</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 gap-2">
                      {killzoneStats.length > 0 ? (
                        killzoneStats.map((stat) => (
                          <div key={stat.name} className="flex justify-between items-center text-sm">
                            <span className="font-medium truncate flex-1">{stat.name}</span>
                            <div className="flex items-center gap-2 text-xs">
                              <span className="text-muted-foreground">{stat.games}G</span>
                              <span
                                className={`${getWinRateColor(stat.winRate)} font-semibold min-w-[45px] text-right`}
                              >
                                {stat.winRate.toFixed(0)}%
                              </span>
                            </div>
                          </div>
                        ))
                      ) : (
                        <div className="text-center text-xs text-muted-foreground py-4 col-span-full">No data</div>
                      )}
                    </div>
                  </CardContent>
                </Card>

                <Card className="md:col-span-2">
                  <CardHeader>
                    <CardTitle className="text-base">Enemy Kill Teams</CardTitle>
                    <CardDescription className="text-xs">Performance against opponent factions</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 gap-2">
                      {enemyKillteamStats.length > 0 ? (
                        enemyKillteamStats.map((stat) => (
                          <div
                            key={stat.name}
                            className="text-sm border rounded-lg p-2"
                          >
                            <span className="font-medium block">{stat.name}</span>
                            <div className="flex items-center gap-2 text-xs mt-1">
                              <span className="text-muted-foreground">{stat.games}G</span>
                              <span className="text-green-600">{stat.wins}W</span>
                              <span className="text-gray-500">{stat.draws}D</span>
                              <span className="text-red-600">{stat.losses}L</span>
                              <span
                                className={`${getWinRateColor(stat.winRate)} font-semibold ml-auto`}
                              >
                                {stat.winRate.toFixed(0)}%
                              </span>
                            </div>
                          </div>
                        ))
                      ) : (
                        <div className="text-center text-xs text-muted-foreground py-4 col-span-full">No data</div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
