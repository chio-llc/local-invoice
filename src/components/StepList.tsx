import { Check } from "lucide-react"
import { useEffect, useRef, type ReactNode } from "react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export type GuideStep = {
  title: string
  detail: string
  summary?: string
  body?: ReactNode
  action?: { label: string; onClick: () => void; disabled?: boolean }
}

export function StepList({
  steps,
  active,
  reached,
  onEdit,
}: {
  steps: GuideStep[]
  active: number
  reached: number
  onEdit: (step: number) => void
}) {
  const currentRef = useRef<HTMLLIElement>(null)
  const skipScroll = useRef(true)

  useEffect(() => {
    if (skipScroll.current) {
      skipScroll.current = false
      return
    }
    currentRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" })
  }, [active])

  return (
    <ol className="flex flex-col gap-3">
      {steps.map((step, index) => {
        const number = index + 1
        const state = number === active ? "current" : number <= reached ? "done" : "upcoming"
        return (
          <li
            key={step.title}
            ref={state === "current" ? currentRef : undefined}
            className={cn("scroll-mt-28", state === "upcoming" ? "px-1 py-2" : "panel p-4 sm:p-5")}
            aria-current={state === "current" ? "step" : undefined}
          >
            <div className="flex items-start gap-3">
              <span
                className={cn(
                  "mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full text-sm font-medium",
                  state === "current" && "bg-[#241c18] text-white",
                  state === "done" && "bg-emerald-700 text-white",
                  state === "upcoming" && "bg-muted text-muted-foreground",
                )}
                aria-hidden="true"
              >
                {state === "done" ? <Check className="size-4" /> : number}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-medium tracking-[0.16em] text-muted-foreground uppercase">
                      Step {number} of {steps.length}
                    </p>
                    <h2 className={cn("font-heading tracking-tight", state === "upcoming" ? "text-base text-muted-foreground" : "text-xl sm:text-2xl")}>
                      {step.title}
                    </h2>
                  </div>
                  {state === "done" && (
                    <Button type="button" size="sm" variant="outline" onClick={() => onEdit(number)}>
                      Edit
                    </Button>
                  )}
                </div>
                {state === "current" && (
                  <>
                    <p className="mt-1 max-w-xl text-sm text-muted-foreground">{step.detail}</p>
                    {step.body && <div className="mt-4">{step.body}</div>}
                    {step.action && (
                      <Button type="button" className="mt-4" disabled={step.action.disabled} onClick={step.action.onClick}>
                        {step.action.label}
                      </Button>
                    )}
                  </>
                )}
                {state === "done" && step.summary && <p className="mt-1 text-sm text-muted-foreground">{step.summary}</p>}
                {state === "upcoming" && <p className="mt-1 text-sm text-muted-foreground">{step.detail}</p>}
              </div>
            </div>
          </li>
        )
      })}
    </ol>
  )
}
