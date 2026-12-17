import { Heart } from "lucide-react"
import { useEffect, useId, useRef, useState } from "react"

import { buttonVariants } from "@/components/ui/button"
import { donateMethods, site } from "@/config"
import { cn } from "@/lib/utils"

export function DonateButton({ className }: { className?: string }) {
  const methods = donateMethods()
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const menuId = useId()

  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false)
    }
    window.addEventListener("pointerdown", onPointerDown)
    window.addEventListener("keydown", onKeyDown)
    return () => {
      window.removeEventListener("pointerdown", onPointerDown)
      window.removeEventListener("keydown", onKeyDown)
    }
  }, [open])

  if (methods.length === 0) return null

  if (methods.length === 1) {
    const method = methods[0]
    return (
      <a
        href={method.href}
        target="_blank"
        rel="noreferrer"
        data-slot="button"
        className={cn(buttonVariants({ size: "sm" }), "min-h-11 shrink-0", className)}
      >
        <Heart />
        Donate
      </a>
    )
  }

  return (
    <div ref={rootRef} className="relative shrink-0">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={menuId}
        data-slot="button"
        className={cn(buttonVariants({ size: "sm" }), "min-h-11", className)}
        onClick={() => setOpen((current) => !current)}
      >
        <Heart />
        Donate
      </button>
      {open && (
        <div
          id={menuId}
          role="menu"
          className="absolute right-0 z-50 mt-2 w-[min(18rem,calc(100vw-1.5rem))] rounded-2xl border bg-white p-1 text-left text-[#241c18] shadow-xl"
        >
          <p className="px-3 py-2 text-xs text-neutral-600">
            {site.name} does not store a card or a PayPal login. Each choice opens the payment site.
          </p>
          {methods.map((method) => (
            <a
              key={method.id}
              role="menuitem"
              href={method.href}
              target="_blank"
              rel="noreferrer"
              className="block rounded-xl px-3 py-3 hover:bg-neutral-100"
              onClick={() => setOpen(false)}
            >
              <span className="block text-sm font-medium">{method.label}</span>
              <span className="block text-xs text-neutral-600">{method.detail}</span>
            </a>
          ))}
        </div>
      )}
    </div>
  )
}
