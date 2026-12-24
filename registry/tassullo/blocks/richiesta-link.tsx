/**
 * `tassullo-richiesta-link` — un indirizzo email e un bottone: password
 * dimenticata, nuovo link di conferma (#291). `docs/DECISIONI.md` §121.
 */
import { useId, useState, type FormEvent, type ReactNode } from "react"

import { Alert, AlertDescription, AlertTitle } from "@/registry/tassullo/ui/alert"
import { Button } from "@/registry/tassullo/ui/button"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/registry/tassullo/ui/field"
import { Input } from "@/registry/tassullo/ui/input"
import { Spinner } from "@/registry/tassullo/ui/spinner"

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/

export type RichiestaLinkProps = {
  /** Riceve l'indirizzo senza spazi intorno. Un indirizzo vuoto o mal scritto non arriva all'app. */
  onInvia: (email: string) => void
  stato?: "inattivo" | "in-corso" | "errore"
  titoloErrore?: string
  /** Il messaggio d'errore, già tradotto. */
  messaggioErrore?: ReactNode
  /** Il testo del bottone. Di serie «Invia il link». */
  etichetta?: string
  /** Una riga sotto il campo. */
  nota?: ReactNode
  /** `false` quando il servizio non è attivo: il modulo resta in vista, spento, e lo dice. */
  abilitata?: boolean
  /** Lo spazio per un controllo anti-bot dell'app, sopra il bottone. */
  verifica?: ReactNode
  /** `false` finché il controllo non è superato: il bottone aspetta. */
  verificato?: boolean
  autoFocus?: boolean
}

export function RichiestaLink({
  onInvia,
  stato = "inattivo",
  titoloErrore = "Invio non riuscito",
  messaggioErrore = "Riprova tra poco.",
  etichetta = "Invia il link",
  nota,
  abilitata = true,
  verifica,
  verificato = true,
  autoFocus,
}: RichiestaLinkProps) {
  const id = useId()
  const [email, setEmail] = useState("")
  const [errore, setErrore] = useState<string | null>(null)
  const spento = !abilitata || stato === "in-corso"

  function invia(evento: FormEvent) {
    evento.preventDefault()
    if (spento || !verificato) return
    const indirizzo = email.trim()
    if (!EMAIL.test(indirizzo)) {
      setErrore(
        indirizzo
          ? "Scrivi un indirizzo email valido."
          : "Scrivi l’indirizzo con cui ti sei registrato.",
      )
      return
    }
    onInvia(indirizzo)
  }

  return (
    <form onSubmit={invia} noValidate className="w-full">
      <FieldGroup>
        {stato === "errore" ? (
          <Alert variant="destructive">
            <AlertTitle>{titoloErrore}</AlertTitle>
            <AlertDescription>{messaggioErrore}</AlertDescription>
          </Alert>
        ) : null}
        <Field data-invalid={!!errore || undefined}>
          <FieldLabel htmlFor={id}>Email</FieldLabel>
          <Input
            id={id}
            name="email"
            type="email"
            autoComplete="username"
            autoFocus={autoFocus}
            value={email}
            onChange={(evento) => {
              setEmail(evento.target.value)
              setErrore(null)
            }}
            disabled={spento}
            aria-invalid={!!errore || undefined}
          />
          {nota ? <FieldDescription>{nota}</FieldDescription> : null}
          <FieldError>{errore}</FieldError>
        </Field>
        {verifica}
        <Button type="submit" className="w-full" disabled={spento || !verificato}>
          {stato === "in-corso" ? <Spinner aria-hidden /> : null}
          {stato === "in-corso" ? "Invio in corso…" : etichetta}
        </Button>
        {!abilitata ? (
          <FieldDescription className="text-center">
            Accesso con email e password non ancora disponibile.
          </FieldDescription>
        ) : null}
      </FieldGroup>
    </form>
  )
}
