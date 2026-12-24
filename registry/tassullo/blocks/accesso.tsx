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
import { useId, useState, type FormEvent, type ReactElement, type ReactNode } from "react"
import { useRender } from "@base-ui/react/use-render"
import { LogInIcon } from "lucide-react"

import { cn } from "cn"
import { AccessoCornice } from "@/registry/tassullo/blocks/accesso-cornice"
import { Alert, AlertDescription, AlertTitle } from "@/registry/tassullo/ui/alert"
import { Button, buttonVariants } from "@/registry/tassullo/ui/button"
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
  /** Un avviso in cima che non è un errore, col suo bottone se serve: «Conferma il tuo indirizzo email». */
  avviso?: ReactNode
  /** Lo spazio per un controllo anti-bot dell'app, sopra «Accedi». */
  verifica?: ReactNode
  /** `false` finché il controllo non è superato: «Accedi» aspetta. */
  verificato?: boolean
  /** L'email a ogni tasto, per un'app che ne ha bisogno prima dell'invio: rimandare il link di conferma. */
  onEmail?: (email: string) => void
  /** Il cursore già nel campo email all'apertura. */
  autoFocus?: boolean
  /** Il collegamento sotto il campo password, solo se passato: `<Link to="/password-dimenticata" />`. */
  linkPasswordDimenticata?: ReactElement
  /** Il collegamento in fondo, solo se passato: `<Link to="/registrati" />`. */
  linkRegistrati?: ReactElement
  /** Il testo del collegamento in fondo. Di serie «Registrati». */
  etichettaRegistrati?: string
  /** Ciò che l'app vuole dire in fondo: assistenza, informativa. */
  piede?: ReactNode
  className?: string
}

/*
 * Un'unione su `modo`, e non gestori facoltativi: così una via dichiarata
 * senza il suo gestore non compila. `"credenziali"` accetta anche ciò che
 * serve all'altra via e lo ignora, perché un'app possa scegliere il modo al
 * volo: `modo={configurato ? "entrambi" : "credenziali"}`.
 */
type ViaMicrosoft = {
  modo?: "microsoft"
  onAccedi: () => void
  onAccediConCredenziali?: never
  statoDi?: never
  dominioAziendale?: never
}
type ConCredenziali = {
  onAccediConCredenziali: (credenziali: CredenzialiAccesso) => void
  /** Con due vie, a quale si riferisce `stato`. Di serie `credenziali`. */
  statoDi?: "microsoft" | "credenziali"
  /** Con due vie, il dominio dei dipendenti senza chiocciola: chi scrive un indirizzo così viene mandato al bottone Microsoft. */
  dominioAziendale?: string
}
type ViaCredenziali = ConCredenziali & { modo: "credenziali"; onAccedi?: () => void }
type ViaEntrambi = ConCredenziali & { modo: "entrambi"; onAccedi: () => void }

export type AccessoProps = ProprietaComuni & (ViaMicrosoft | ViaCredenziali | ViaEntrambi)

/** L'elemento passato dall'app con l'aspetto di un collegamento. In attesa non si segue. */
function Collegamento({
  elemento,
  className,
  spento,
  children,
}: {
  elemento: ReactElement
  className: string
  spento: boolean
  children: ReactNode
}) {
  return useRender({
    render: elemento,
    props: {
      className: cn(
        buttonVariants({ variant: "link" }),
        className,
        spento && "pointer-events-none opacity-50",
      ),
      "aria-disabled": spento || undefined,
      tabIndex: spento ? -1 : undefined,
      children,
    },
  })
}

export function Accesso({
  titolo,
  descrizione,
  modo = "microsoft",
  stato = "inattivo",
  statoDi = "credenziali",
  titoloErrore = "Email o password non corretti",
  messaggioErrore,
  configurato = true,
  credenzialiAbilitate = true,
  logoMicrosoft,
  avviso,
  verifica,
  verificato = true,
  onEmail,
  autoFocus,
  dominioAziendale,
  onAccedi,
  onAccediConCredenziali,
  linkPasswordDimenticata,
  linkRegistrati,
  etichettaRegistrati = "Registrati",
  piede,
  className,
}: AccessoProps) {
  const id = useId()
  const [mostraPassword, setMostraPassword] = useState(false)
  const [email, setEmail] = useState("")

  const conCredenziali = modo !== "microsoft"
  const conMicrosoft = modo !== "credenziali"
  // Con una via sola lo stato è suo, qualunque cosa dica `statoDi`.
  const via = modo === "entrambi" ? statoDi : modo
  const inCorso = stato === "in-corso"
  const inCorsoMicrosoft = inCorso && via === "microsoft"
  const inCorsoCredenziali = inCorso && via === "credenziali"
  const erroreMicrosoft = stato === "errore" && via === "microsoft"
  const erroreCredenziali = stato === "errore" && via === "credenziali"
  const campiSpenti = !credenzialiAbilitate || inCorso
  const emailAziendale =
    conMicrosoft &&
    !!dominioAziendale &&
    email.trim().toLowerCase().endsWith(`@${dominioAziendale.toLowerCase()}`)

  function inviaCredenziali(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    if (campiSpenti || emailAziendale || !verificato) return
    // Un campo vuoto non si manda al server: ci si riporta il cursore.
    const vuoto = [...evento.currentTarget.querySelectorAll("input")].find(
      (campo) => !campo.value.trim(),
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
    <AccessoCornice titolo={titolo} descrizione={descrizione} className={className}>
      {avviso}
      {conCredenziali ? (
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
                autoFocus={autoFocus}
                value={email}
                onChange={(evento) => {
                    setEmail(evento.target.value)
                    onEmail?.(evento.target.value.trim())
                  }}
                aria-invalid={erroreCredenziali || undefined}
                aria-describedby={emailAziendale ? `${id}-aziendale` : undefined}
                disabled={campiSpenti}
              />
              {emailAziendale ? (
                <FieldDescription id={`${id}-aziendale`}>
                  Gli indirizzi @{dominioAziendale} entrano con «{ETICHETTA_MICROSOFT}», qui sotto.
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
              {linkPasswordDimenticata ? (
                // `Field` allarga i figli a tutta la riga: l'involucro
                // tiene il collegamento largo quanto il suo testo.
                <div className="flex justify-end">
                  <Collegamento elemento={linkPasswordDimenticata} className="p-0" spento={inCorso}>
                    Password dimenticata?
                  </Collegamento>
                </div>
              ) : null}
            </Field>
            {verifica}
            <Button
              type="submit"
              className="w-full"
              disabled={campiSpenti || emailAziendale || !verificato}
            >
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
      {linkRegistrati ? (
        <FieldDescription className="text-center">
          Non hai un account?{" "}
          <Collegamento elemento={linkRegistrati} className="h-auto p-0" spento={inCorso}>
            {etichettaRegistrati}
          </Collegamento>
        </FieldDescription>
      ) : null}
      {piede}
    </AccessoCornice>
  )
}
