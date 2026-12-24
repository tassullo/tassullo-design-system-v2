/**
 * `tassullo-accesso` — la prima schermata di ogni app (proposta #291).
 *
 * Nasce dalla pagina d'esempio `pagina-login` (M4.1, M4ter.4), che ogni app
 * ricopiava. Francesco ha scelto il 2026-12-24 il bottone Microsoft sempre
 * `outline`, e i campi di email e password dentro il blocco invece che passati
 * dall'app. Ragionamento in `docs/DECISIONI.md` §121; le tre vie in
 * `docs/SPEC-AUTH.md`.
 *
 * Non importa MSAL: `onAccedi` è la cucitura. Il logo Microsoft lo passa
 * l'app, perché è di terzi e a colori fissi.
 */
import { useId, useState, type FormEvent, type ReactNode } from "react"
import { LogInIcon } from "lucide-react"

import { cn } from "cn"
import { Alert, AlertDescription, AlertTitle } from "@/registry/tassullo/ui/alert"
import { Button } from "@/registry/tassullo/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/registry/tassullo/ui/card"
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldSeparator,
} from "@/registry/tassullo/ui/field"
import { Input } from "@/registry/tassullo/ui/input"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/registry/tassullo/ui/input-group"
import { Spinner } from "@/registry/tassullo/ui/spinner"

const ETICHETTA_MICROSOFT = "Accedi con account aziendale"

/** Le vie d'accesso. Insieme chiuso: una quarta si aggiunge qui, non in un'app. */
export type ModoAccesso = "microsoft" | "credenziali" | "entrambi"

/** Quello che il modulo consegna all'app: l'email senza spazi intorno. */
export type CredenzialiAccesso = { email: string; password: string }

type ProprietaComuni = {
  /** «<App> Tassullo»: «Anagrafe Tassullo», «Studio Tassullo». */
  titolo: string
  /** Una riga: cos'è l'app, non come si usa. */
  descrizione: ReactNode
  /** `inattivo` di serie. Con `in-corso` tutta la schermata aspetta. */
  stato?: "inattivo" | "in-corso" | "errore"
  /** Il titolo dell'errore delle credenziali. Di serie «Email o password non corretti». */
  titoloErrore?: string
  /** Il messaggio d'errore, già tradotto: mai un codice del provider. */
  messaggioErrore?: ReactNode
  /** `false` quando la registrazione dell'app su Entra ID non è pronta: spegne la sola via Microsoft. */
  configurato?: boolean
  /** `false` quando l'accesso con email e password non è ancora attivo: spegne la sola via delle credenziali. */
  credenzialiAbilitate?: boolean
  /** Il marchio Microsoft, passato dall'app. Senza, resta un'icona generica. */
  logoMicrosoft?: ReactNode
  /** Un avviso sopra i campi che non è un errore, col suo bottone se serve: «Conferma il tuo indirizzo email». */
  avviso?: ReactNode
  /** Mostrato solo se passato: il collegamento sotto il campo password. */
  onPasswordDimenticata?: () => void
  /** Mostrato solo se passato: il collegamento in fondo. */
  onRegistrati?: () => void
  /** Il testo del collegamento in fondo. Di serie «Registrati». */
  etichettaRegistrati?: string
  className?: string
}

/*
 * Un'unione su `modo`, e non gestori facoltativi: così una via dichiarata
 * senza il suo gestore non compila.
 */
type ViaMicrosoft = {
  modo?: "microsoft"
  onAccedi: () => void
  onAccediConCredenziali?: never
  statoDi?: never
  dominioAziendale?: never
}
type ViaCredenziali = {
  modo: "credenziali"
  onAccedi?: never
  onAccediConCredenziali: (credenziali: CredenzialiAccesso) => void
  statoDi?: never
  dominioAziendale?: never
}
type ViaEntrambi = {
  modo: "entrambi"
  onAccedi: () => void
  onAccediConCredenziali: (credenziali: CredenzialiAccesso) => void
  /** A quale via si riferisce `stato`. Di serie `credenziali`. */
  statoDi?: "microsoft" | "credenziali"
  /** Il dominio dei dipendenti, senza chiocciola: chi scrive un indirizzo così viene mandato al bottone Microsoft. */
  dominioAziendale?: string
}

export type AccessoProps = ProprietaComuni & (ViaMicrosoft | ViaCredenziali | ViaEntrambi)

export function Accesso({
  titolo,
  descrizione,
  modo = "microsoft",
  stato = "inattivo",
  statoDi = modo === "microsoft" ? "microsoft" : "credenziali",
  titoloErrore = "Email o password non corretti",
  messaggioErrore,
  configurato = true,
  credenzialiAbilitate = true,
  logoMicrosoft,
  avviso,
  dominioAziendale,
  onAccedi,
  onAccediConCredenziali,
  onPasswordDimenticata,
  onRegistrati,
  etichettaRegistrati = "Registrati",
  className,
}: AccessoProps) {
  const id = useId()
  const [mostraPassword, setMostraPassword] = useState(false)
  const [email, setEmail] = useState("")

  const conCredenziali = modo !== "microsoft"
  const conMicrosoft = modo !== "credenziali"
  const inCorso = stato === "in-corso"
  const inCorsoMicrosoft = inCorso && statoDi === "microsoft"
  const inCorsoCredenziali = inCorso && statoDi === "credenziali"
  const erroreMicrosoft = stato === "errore" && statoDi === "microsoft"
  const erroreCredenziali = stato === "errore" && statoDi === "credenziali"
  const campiSpenti = !credenzialiAbilitate || inCorso
  const emailAziendale =
    !!dominioAziendale &&
    email.trim().toLowerCase().endsWith(`@${dominioAziendale.toLowerCase()}`)

  function inviaCredenziali(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    if (campiSpenti || emailAziendale) return
    // Un campo vuoto non si manda al server: ci si riporta il cursore.
    const vuoto = [...evento.currentTarget.querySelectorAll("input")].find(
      (campo) => !campo.value.trim()
    )
    if (vuoto) {
      vuoto.focus()
      return
    }
    const dati = new FormData(evento.currentTarget)
    onAccediConCredenziali?.({
      email: String(dati.get("email")).trim(),
      password: String(dati.get("password")),
    })
  }

  return (
    <main
      data-slot="accesso"
      className={cn(
        "flex min-h-svh w-full items-center justify-center bg-background p-4",
        className
      )}
    >
      <Card className="w-full max-w-sm">
        <CardHeader className="gap-2 text-center">
          <span aria-hidden className="marchio-t size-10 justify-self-center" />
          <CardTitle role="heading" aria-level={1} className="text-2xl">
            {titolo}
          </CardTitle>
          <CardDescription>{descrizione}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {conCredenziali ? (
            <>
              {avviso}
              <form onSubmit={inviaCredenziali} noValidate>
                <FieldGroup>
                  {erroreCredenziali ? (
                    <Alert variant="destructive">
                      <AlertTitle>{titoloErrore}</AlertTitle>
                      <AlertDescription>
                        {messaggioErrore ?? "Controlla l’indirizzo e la password, poi riprova."}
                      </AlertDescription>
                    </Alert>
                  ) : null}
                  <Field>
                    <FieldLabel htmlFor={`${id}-email`}>Email</FieldLabel>
                    <Input
                      id={`${id}-email`}
                      name="email"
                      type="email"
                      autoComplete="username"
                      placeholder="nome@esempio.it"
                      value={email}
                      onChange={(evento) => setEmail(evento.target.value)}
                      aria-invalid={erroreCredenziali || undefined}
                      aria-describedby={emailAziendale ? `${id}-aziendale` : undefined}
                      disabled={campiSpenti}
                    />
                    {emailAziendale ? (
                      <FieldDescription id={`${id}-aziendale`}>
                        Gli indirizzi @{dominioAziendale} entrano con «{ETICHETTA_MICROSOFT}», qui
                        sotto.
                      </FieldDescription>
                    ) : null}
                  </Field>
                  <Field>
                    <FieldLabel htmlFor={`${id}-password`}>Password</FieldLabel>
                    <InputGroup>
                      <InputGroupInput
                        id={`${id}-password`}
                        name="password"
                        type={mostraPassword ? "text" : "password"}
                        autoComplete="current-password"
                        aria-invalid={erroreCredenziali || undefined}
                        disabled={campiSpenti}
                      />
                      <InputGroupAddon align="inline-end">
                        <InputGroupButton
                          onClick={() => setMostraPassword((m) => !m)}
                          disabled={campiSpenti}
                          aria-pressed={mostraPassword}
                        >
                          {mostraPassword ? "Nascondi" : "Mostra"}
                        </InputGroupButton>
                      </InputGroupAddon>
                    </InputGroup>
                    {onPasswordDimenticata ? (
                      // `Field` allarga i figli a tutta la riga: l'involucro
                      // tiene il collegamento largo quanto il suo testo.
                      <div className="flex justify-end">
                        <Button
                          type="button"
                          variant="link"
                          className="p-0"
                          disabled={campiSpenti}
                          onClick={onPasswordDimenticata}
                        >
                          Password dimenticata?
                        </Button>
                      </div>
                    ) : null}
                  </Field>
                  <Button type="submit" className="w-full" disabled={campiSpenti || emailAziendale}>
                    {inCorsoCredenziali ? <Spinner aria-label="" /> : null}
                    {inCorsoCredenziali ? "Accesso in corso…" : "Accedi"}
                  </Button>
                  {!credenzialiAbilitate ? (
                    <FieldDescription className="text-center">
                      Accesso con email e password non ancora disponibile.
                    </FieldDescription>
                  ) : null}
                </FieldGroup>
              </form>
            </>
          ) : null}
          {modo === "entrambi" ? (
            <>
              <FieldSeparator className="[&>[data-slot=field-separator-content]]:bg-card">
                oppure
              </FieldSeparator>
              <FieldDescription className="text-center">Team Tassullo</FieldDescription>
            </>
          ) : null}
          {conMicrosoft ? (
            <>
              {/* Accanto al suo bottone: in cima si leggerebbe come «email sbagliata». */}
              {erroreMicrosoft ? (
                <Alert variant="destructive">
                  <AlertTitle>Accesso con Microsoft non riuscito</AlertTitle>
                  <AlertDescription>
                    {messaggioErrore ?? "Riprova; se succede ancora, scrivi all’amministratore."}
                  </AlertDescription>
                </Alert>
              ) : null}
              <Button
                type="button"
                variant="outline"
                // A 320px in densità touch il testo non sta su una riga: va a capo.
                className="h-auto min-h-8 w-full py-1 whitespace-normal"
                disabled={!configurato || inCorso}
                onClick={onAccedi}
              >
                {inCorsoMicrosoft ? <Spinner aria-label="" /> : (logoMicrosoft ?? <LogInIcon />)}
                {inCorsoMicrosoft ? "Accesso in corso…" : ETICHETTA_MICROSOFT}
              </Button>
              {!configurato ? (
                <FieldDescription className="text-center">
                  L’accesso con account aziendale non è ancora configurato.
                </FieldDescription>
              ) : null}
            </>
          ) : null}
          {onRegistrati ? (
            <FieldDescription className="text-center">
              Non hai un account?{" "}
              <Button
                type="button"
                variant="link"
                className="h-auto p-0"
                disabled={inCorso}
                onClick={onRegistrati}
              >
                {etichettaRegistrati}
              </Button>
            </FieldDescription>
          ) : null}
        </CardContent>
      </Card>
    </main>
  )
}
