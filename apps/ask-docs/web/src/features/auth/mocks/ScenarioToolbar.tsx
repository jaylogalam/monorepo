import { FlaskConicalIcon } from "lucide-react"

import { buttonVariants } from "@workspace/ui/components/button"
import { Field, FieldLabel } from "@workspace/ui/components/field"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@workspace/ui/components/popover"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@workspace/ui/components/toggle-group"
import { Button } from "@workspace/ui/components/button"

import { useTheme } from "@/components/theme-provider"
import {
  codeOptions,
  delayOptions,
  networkOptions,
  signInOptions,
  signUpOptions,
} from "./fixtures"
import { scenarioStore, sessionStore, type Scenario } from "./scenarioStore"
import { useStore } from "./store"

type Choice = { value: string; label: string }

function ScenarioSelect({
  id,
  label,
  options,
  value,
  onChange,
}: {
  id: string
  label: string
  options: Choice[]
  value: string
  onChange: (value: string) => void
}) {
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Select
        items={options}
        value={value}
        onValueChange={(next) => next && onChange(next)}
      >
        <SelectTrigger id={id} className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            {options.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
    </Field>
  )
}

/** Dev-only panel that picks which fake response each call gets. */
export function ScenarioToolbar() {
  const scenario = useStore(scenarioStore)
  const { theme, setTheme } = useTheme()
  const set = <K extends keyof Scenario>(key: K, value: string) =>
    scenarioStore.set({ [key]: value } as Pick<Scenario, K>)

  return (
    <Popover>
      <PopoverTrigger
        className={`${buttonVariants({ variant: "outline", size: "sm" })} fixed end-4 bottom-4 z-40 min-h-11 shadow-md sm:min-h-0`}
      >
        <FlaskConicalIcon data-icon="inline-start" />
        Scenarios
      </PopoverTrigger>
      <PopoverContent side="top" align="end" className="w-80">
        <ScenarioSelect
          id="sc-sign-in"
          label="Sign in"
          options={signInOptions}
          value={scenario.signIn}
          onChange={(v) => set("signIn", v)}
        />
        <ScenarioSelect
          id="sc-sign-up"
          label="Sign up"
          options={signUpOptions}
          value={scenario.signUp}
          onChange={(v) => set("signUp", v)}
        />
        <ScenarioSelect
          id="sc-code"
          label="Code steps"
          options={codeOptions}
          value={scenario.code}
          onChange={(v) => set("code", v)}
        />
        <ScenarioSelect
          id="sc-network"
          label="Server"
          options={networkOptions}
          value={scenario.network}
          onChange={(v) => set("network", v)}
        />
        <Field>
          <FieldLabel>Response delay</FieldLabel>
          <ToggleGroup
            variant="outline"
            value={[scenario.delay]}
            onValueChange={(v) => v[0] && set("delay", v[0])}
          >
            {delayOptions.map((option) => (
              <ToggleGroupItem key={option.value} value={option.value}>
                {option.label}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </Field>
        <Field>
          <FieldLabel>Theme</FieldLabel>
          <ToggleGroup
            variant="outline"
            value={[theme]}
            onValueChange={(v) =>
              v[0] && setTheme(v[0] as "light" | "dark" | "system")
            }
          >
            {["light", "dark", "system"].map((name) => (
              <ToggleGroupItem key={name} value={name}>
                {name[0].toUpperCase() + name.slice(1)}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </Field>
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            scenarioStore.reset()
            sessionStore.reset()
          }}
        >
          Reset scenarios and session
        </Button>
      </PopoverContent>
    </Popover>
  )
}
