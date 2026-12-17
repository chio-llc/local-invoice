import { Check, Share } from "lucide-react"
import { useState } from "react"

import { buttonVariants } from "@/components/ui/button"
import { site } from "@/config"
import { cn } from "@/lib/utils"

export function ShareButton({ className }: { className?: string }) {
  const [copied, setCopied] = useState(false)

  const onShare = async () => {
    const payload = { title: site.name, text: site.shareText, url: site.shareUrl }
    if (typeof navigator.share === "function") {
      try {
        const allowed = typeof navigator.canShare !== "function" || navigator.canShare(payload)
        await navigator.share(allowed ? payload : { url: site.shareUrl })
        return
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return
      }
    }
    try {
      await navigator.clipboard.writeText(site.shareUrl)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      window.prompt("Copy this link", site.shareUrl)
    }
  }

  return (
    <button
      type="button"
      data-slot="button"
      className={cn(buttonVariants({ size: "sm" }), "min-h-11 shrink-0", className)}
      onClick={() => void onShare()}
    >
      {copied ? <Check /> : <Share />}
      {copied ? "Copied" : "Share"}
    </button>
  )
}
