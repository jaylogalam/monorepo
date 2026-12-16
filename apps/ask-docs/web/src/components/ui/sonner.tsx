import {
  AlertCircleIcon,
  CheckCircle2Icon,
  ClockIcon,
  Loader2Icon,
  MailIcon,
  XIcon,
} from "lucide-react"
import { Toaster as Sonner, type ToasterProps } from "sonner"

import { useTheme } from "@/components/ui/theme-provider"

function Toaster(props: ToasterProps) {
  const { theme } = useTheme()

  return (
    <Sonner
      theme={theme}
      position="top-right"
      closeButton
      visibleToasts={4}
      icons={{
        success: <CheckCircle2Icon className="size-4" aria-hidden="true" />,
        info: <MailIcon className="size-4" aria-hidden="true" />,
        warning: <ClockIcon className="size-4" aria-hidden="true" />,
        error: <AlertCircleIcon className="size-4" aria-hidden="true" />,
        loading: (
          <Loader2Icon className="size-4 animate-spin" aria-hidden="true" />
        ),
        close: <XIcon className="size-3.5" aria-hidden="true" />,
      }}
      toastOptions={{
        unstyled: true,
        closeButtonAriaLabel: "Dismiss notification",
        classNames: {
          toast:
            "flex w-80 max-w-[calc(100vw-3rem)] items-start gap-2.5 rounded-md border border-border border-l-4 bg-card px-3.5 py-3 text-sm text-foreground shadow-md",
          error: "border-l-destructive [&_[data-icon]]:text-destructive",
          warning: "border-l-warning [&_[data-icon]]:text-warning",
          info: "border-l-primary [&_[data-icon]]:text-primary",
          success: "border-l-success [&_[data-icon]]:text-success",
          default: "border-l-border [&_[data-icon]]:text-muted-foreground",
          icon: "mt-0.5 size-4 shrink-0",
          content: "flex-1 leading-snug",
          title: "text-sm font-normal",
          description: "text-xs text-muted-foreground",
          closeButton:
            "order-last -mr-0.5 -mt-0.5 shrink-0 rounded p-0.5 text-muted-foreground transition-colors hover:text-foreground cursor-pointer",
        },
      }}
      {...props}
    />
  )
}

export { Toaster }
