import * as React from "react"
import { cn } from "cn"

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "h-10 w-full min-w-0 rounded-lg py-1 border border-input bg-card px-3.5 text-base transition-[border-color,box-shadow] outline-none placeholder:text-muted-foreground/70 focus-visible:border-plum focus-visible:ring-2 focus-visible:ring-plum/20 disabled:cursor-not-allowed disabled:opacity-50 md:text-[15px]",
                "aria-invalid:ring-2 aria-invalid:ring-destructive/40",
        className
      )}
      {...props}
    />
  )
}

export { Input }
