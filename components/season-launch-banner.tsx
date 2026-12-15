"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { X, Sparkles } from "lucide-react"

const DISMISS_KEY = "season_launch_banner_armageddon_dismissed"

export function SeasonLaunchBanner() {
  const [isVisible, setIsVisible] = useState(false)

  useEffect(() => {
    setIsVisible(localStorage.getItem(DISMISS_KEY) !== "true")
  }, [])

  const handleDismiss = () => {
    setIsVisible(false)
    localStorage.setItem(DISMISS_KEY, "true")
  }

  if (!isVisible) return null

  return (
    <div role="region" aria-label="Season announcement" className="border-b border-primary/40 bg-primary text-primary-foreground">
      <div className="container mx-auto px-4 py-2.5">
        <div className="flex items-center gap-4">
          <div className="h-6 w-6 shrink-0" aria-hidden="true" />
          <div className="flex flex-1 items-center justify-center gap-3">
            <Sparkles className="hidden h-4 w-4 shrink-0 sm:block" aria-hidden="true" />
            <p className="text-center text-sm leading-relaxed text-pretty">
              <strong className="font-semibold">New Kill Team season is live now!</strong>{" "}
              <Link href="/stats" className="font-medium underline underline-offset-2 hover:no-underline">
                Season filter added
              </Link>
              {" — Data is reset but not lost. Be like our man "}
              <Link
                href="/leaderboards?sort=games"
                className="font-semibold underline underline-offset-2 hover:no-underline"
              >
                ImperialTruth
              </Link>
              {" and keep on tracking."}
            </p>
          </div>
          <button
            type="button"
            onClick={handleDismiss}
            className="shrink-0 rounded-full p-1 transition-colors hover:bg-primary-foreground/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-foreground"
            aria-label="Dismiss season announcement"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  )
}
