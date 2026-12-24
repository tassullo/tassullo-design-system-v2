/**
 * `tassullo-nuova-password` — i due campi con cui si sceglie una password
 * (#291): registrazione e reimpostazione. Viene da `CampiPassword` di Studio e
 * dalle scene di «Schermate d'accesso». `docs/DECISIONI.md` §121.
 */
import { useId, useState } from "react"
import { CheckIcon, CircleIcon, XIcon } from "lucide-react"

import { cn } from "cn"
import {
  robustezzaPassword,
  statoRequisito,
  type RequisitoPassword,
  type StatoRequisito,
} from "@/registry/tassullo/lib/requisiti-password"
import { Field, FieldError, FieldLabel } from "@/registry/tassullo/ui/field"
import { Input } from "@/registry/tassullo/ui/input"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/registry/tassullo/ui/input-group"
import { Spinner } from "@/registry/tassullo/ui/spinner"

const LIVELLI = [
  { parola: "troppo debole", barra: "bg-destructive", testo: "text-destructive-subtle-foreground" },
  { parola: "debole", barra: "bg-destructive", testo: "text-destructive-subtle-foreground" },
  { parola: "media", barra: "bg-primary", testo: "text-accent-ink" },
  { parola: "forte", barra: "bg-success", testo: "text-success-subtle-foreground" },
]

const COLORE: Record<StatoRequisito, string> = {
  "da-fare": "text-muted-foreground",
  "in-corso": "text-muted-foreground",
  fatto: "text-success-subtle-foreground",
  fallito: "text-destructive-subtle-foreground",
}

function Segno({ stato }: { stato: StatoRequisito }) {
  if (stato === "in-corso") return <Spinner aria-hidden className="size-3.5 shrink-0" />
  const Icona = stato === "fatto" ? CheckIcon : stato === "fallito" ? XIcon : CircleIcon
  return <Icona aria-hidden className="size-3.5 shrink-0" />
}

export type NuovaPasswordProps = {
  password: string
  onPassword: (password: string) => void
  ripeti: string
  onRipeti: (ripeti: string) => void
  /** Le regole, che devono essere quelle del server. Da `@tassullo/requisiti-password`. */
  requisiti: RequisitoPassword[]
  /** La barra della robustezza. `true` di serie. */
  robustezza?: boolean
  /** Il rifiuto all'invio, da `erroriNuovaPassword`. */
  errorePassword?: string
  erroreRipeti?: string
  /** Di serie «Password»; «Nuova password» quando se ne cambia una. */
  etichetta?: string
  disabled?: boolean
  autoFocus?: boolean
}

export function NuovaPassword({
  password,
  onPassword,
  ripeti,
  onRipeti,
  requisiti,
  robustezza = true,
  errorePassword,
  erroreRipeti,
  etichetta = "Password",
  disabled,
  autoFocus,
}: NuovaPasswordProps) {
  const id = useId()
  const [mostra, setMostra] = useState(false)
  const stati = requisiti.map((r) => statoRequisito(r, password))
  const fatti = stati.filter((s) => s === "fatto").length
  const livello = robustezzaPassword(password, requisiti)
  const attuale = LIVELLI[livello]
  const coincidono = password === ripeti

  return (
    <>
      <Field data-invalid={!!errorePassword || undefined}>
        <FieldLabel htmlFor={`${id}-password`}>{etichetta}</FieldLabel>
        <InputGroup>
          <InputGroupInput
            id={`${id}-password`}
            name="password"
            type={mostra ? "text" : "password"}
            autoComplete="new-password"
            autoFocus={autoFocus}
            value={password}
            onChange={(evento) => onPassword(evento.target.value)}
            disabled={disabled}
            aria-describedby={`${id}-requisiti`}
            aria-invalid={!!errorePassword || undefined}
          />
          <InputGroupAddon align="inline-end">
            <InputGroupButton
              disabled={disabled}
              aria-pressed={mostra}
              onClick={() => setMostra((m) => !m)}
            >
              {mostra ? "Nascondi" : "Mostra"}
            </InputGroupButton>
          </InputGroupAddon>
        </InputGroup>
        {robustezza ? (
          <div className="flex flex-col gap-1.5">
            <div aria-hidden className="flex gap-1">
              {LIVELLI.map((l, i) => (
                <span
                  key={l.parola}
                  className={cn(
                    "h-1 flex-1 rounded-full",
                    livello >= i ? attuale.barra : "bg-border",
                  )}
                />
              ))}
            </div>
            <p aria-live="polite" className="text-sm leading-normal text-muted-foreground">
              Robustezza:{" "}
              {attuale ? (
                <span className={cn("font-medium", attuale.testo)}>{attuale.parola}</span>
              ) : (
                "scrivi una password"
              )}
            </p>
          </div>
        ) : null}
        <div id={`${id}-requisiti`}>
          <ul className="grid gap-x-4 gap-y-1 @md/field-group:grid-cols-2">
            {requisiti.map((r, i) => (
              <li
                key={r.testo}
                className={cn("flex items-center gap-2 text-sm leading-normal", COLORE[stati[i]])}
              >
                <Segno stato={stati[i]} />
                {r.testo}
              </li>
            ))}
          </ul>
          <span className="sr-only" aria-live="polite">
            {`${fatti} requisiti su ${requisiti.length} soddisfatti.`}
          </span>
        </div>
        <FieldError>{errorePassword}</FieldError>
      </Field>
      <Field data-invalid={!!erroreRipeti || undefined}>
        <FieldLabel htmlFor={`${id}-ripeti`}>Ripeti la password</FieldLabel>
        <Input
          id={`${id}-ripeti`}
          name="ripeti"
          type={mostra ? "text" : "password"}
          autoComplete="new-password"
          value={ripeti}
          onChange={(evento) => onRipeti(evento.target.value)}
          disabled={disabled}
          aria-invalid={!!erroreRipeti || undefined}
        />
        {/* Resta montato: `aria-live` annuncia solo ciò che cambia al suo interno. */}
        <div aria-live="polite">
          {ripeti && !erroreRipeti ? (
            <p
              className={cn(
                "flex items-center gap-2 text-sm leading-normal",
                COLORE[coincidono ? "fatto" : "fallito"],
              )}
            >
              <Segno stato={coincidono ? "fatto" : "fallito"} />
              {coincidono ? "Le due password coincidono" : "Le due password non coincidono"}
            </p>
          ) : null}
        </div>
        <FieldError>{erroreRipeti}</FieldError>
      </Field>
    </>
  )
}
