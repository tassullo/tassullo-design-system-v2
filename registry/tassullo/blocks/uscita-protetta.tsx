/**
 * `tassullo-uscita-protetta` — «Lasciare la pagina?» quando ci sono modifiche
 * non salvate. Proposta #249 (Studio), confermata da Francesco il 24 dicembre
 * 2026 nella forma a due scelte (`docs/DECISIONI.md` §116).
 *
 * È `tassullo-confirm-dialog` più due collegamenti che ogni app riscriveva: il
 * blocco della navigazione del router e l'avviso del browser. Studio e
 * Anagrafe avevano lo stesso componente, con testi diversi.
 *
 * Non importa nessun router: riceve il risultato di `useBlocker`, come il
 * guscio riceve i collegamenti con `render`.
 */
import { useEffect, useRef } from "react"

import { ConfirmDialog } from "@/registry/tassullo/blocks/confirm-dialog"

/** Il blocco della navigazione: ciò che dà `useBlocker` di react-router. */
export type BloccoNavigazione = {
  /** `"blocked"`: un'uscita è stata chiesta ed è ferma, in attesa. */
  state: "unblocked" | "blocked" | "proceeding"
  /** Lascia proseguire l'uscita ferma. */
  proceed?: () => void
  /** Annulla l'uscita ferma: si resta nella pagina. */
  reset?: () => void
}

export type UscitaProtettaProps = {
  /** Ci sono modifiche che si perderebbero uscendo. */
  attiva: boolean
  /** Il blocco della navigazione del router: ciò che dà `useBlocker`. */
  blocco: BloccoNavigazione
  /**
   * L'avviso del browser quando si ricarica o si chiude la scheda. Di serie
   * segue `attiva`; si passa a parte in una pagina che salva da sé uscendo,
   * dove la domanda non serve ma un ricarico perderebbe le modifiche.
   */
  avvisoBrowser?: boolean
  /** Che cosa si perde, se la frase di serie non basta. */
  descrizione?: string
}

/**
 * Chiede conferma prima di lasciare una pagina con modifiche non salvate.
 */
export function UscitaProtetta({
  attiva,
  blocco,
  avvisoBrowser = attiva,
  descrizione = "Le modifiche non salvate andranno perse.",
}: UscitaProtettaProps) {
  const ferma = blocco.state === "blocked"

  // Confermata l'uscita, il dialogo si chiude e lo comunica: quella chiusura
  // non deve annullare l'uscita appena ripartita.
  const uscendo = useRef(false)
  useEffect(() => {
    if (ferma) uscendo.current = false
  }, [ferma])

  // Al ricarico e alla chiusura della scheda può chiedere solo il browser, con
  // una frase sua: un dialogo dell'app non farebbe in tempo a comparire.
  useEffect(() => {
    if (!avvisoBrowser) return
    const chiedi = (evento: BeforeUnloadEvent) => evento.preventDefault()
    window.addEventListener("beforeunload", chiedi)
    return () => window.removeEventListener("beforeunload", chiedi)
  }, [avvisoBrowser])

  // Le modifiche si sono salvate a dialogo aperto: non c'è più niente da
  // perdere, e l'uscita chiesta prosegue da sola.
  useEffect(() => {
    if (ferma && !attiva) blocco.proceed?.()
  }, [ferma, attiva, blocco])

  return (
    <ConfirmDialog
      aperto={ferma}
      onApertoChange={(aperto) => {
        if (!aperto && !uscendo.current) blocco.reset?.()
      }}
      titolo="Lasciare la pagina?"
      descrizione={descrizione}
      annulla="Resta"
      conferma="Esci senza salvare"
      tono="distruttivo"
      onConferma={() => {
        uscendo.current = true
        blocco.proceed?.()
      }}
    />
  )
}
