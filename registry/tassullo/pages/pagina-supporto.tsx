/**
 * `tassullo-pagina-supporto` — l'elenco delle richieste di supporto di chi
 * usa l'app (proposta #165, passo #165c).
 *
 * Ricavata da `frontend/src/pages/Supporto.tsx` di Anagrafe al commit
 * `589247a5`, che è a sua volta composta come la lista modello: fascia, uno
 * dei quattro stati, la tabella che scorre nel suo riquadro e, sotto 1024px,
 * le schede. Qui non legge i dati e non conosce il router: riceve le
 * richieste, lo stato e un `collegamento` che rende il titolo come varco
 * alla scheda (il `Link` del router nell'app).
 *
 * Il collegamento passa per un contesto e non per le colonne: le colonne
 * restano una costante fuori dal render, come chiede `tassullo-data-table`,
 * anche se l'app dà una funzione nuova a ogni render.
 *
 * Proposta #262, 24 dicembre 2026: pagina unica. All'amministratore le
 * richieste di tutti, con Utente, Issue e Invio a GitHub e l'avviso fisso sul
 * collegamento. Le tre colonne e «Riprova invio» vengono dalla pagina
 * dell'amministratore, che non c'è più; l'avviso da `Supporto.tsx` di Anagrafe
 * al commit `6549a173` (`docs/DECISIONI.md` §118).
 */
import { createContext, useContext, type ReactElement, type ReactNode } from "react"
import { useRender } from "@base-ui/react/use-render"
import {
  CircleAlertIcon,
  CircleCheckIcon,
  LifeBuoyIcon,
  PlusIcon,
  RefreshCwIcon,
  SendIcon,
  TriangleAlertIcon,
} from "lucide-react"

import { cn } from "cn"
import {
  creaColonne,
  DataTable,
  IntestazioneColonnaMenu,
  type IstanzaTabella,
} from "@/registry/tassullo/blocks/data-table"
import { FiltroResetTutti } from "@/registry/tassullo/blocks/data-table-filtro-reset"
import { FiltroSfaccettato } from "@/registry/tassullo/blocks/data-table-filtro-sfaccettato"
import { EmptyState } from "@/registry/tassullo/blocks/empty-state"
import { ErrorState } from "@/registry/tassullo/blocks/error-state"
import { PageHeader, type AzionePagina, type LivelloPercorso } from "@/registry/tassullo/blocks/page-header"
import { PageSkeleton } from "@/registry/tassullo/blocks/page-skeleton"
import { useSoglia } from "@/registry/tassullo/hooks/use-soglia"
import { intero } from "@/registry/tassullo/lib/numeri"
import {
  formattaData,
  formattaDataOra,
  invioFallito,
  STATO_VISIBILE,
  statoVisibile,
  TIPO_RICHIESTA,
  VARIABILI_COLLEGAMENTO,
  type Richiesta,
  type RichiestaAmministratore,
  type StatoCollegamento,
} from "@/registry/tassullo/lib/supporto"
import { TONO, TONO_ALERT } from "@/registry/tassullo/lib/toni"
import { Alert, AlertDescription, AlertTitle } from "@/registry/tassullo/ui/alert"
import { Badge } from "@/registry/tassullo/ui/badge"
import { Button, buttonVariants } from "@/registry/tassullo/ui/button"
import { Card } from "@/registry/tassullo/ui/card"
import { Spinner } from "@/registry/tassullo/ui/spinner"

export type PaginaSupportoProps = {
  /** Le richieste, dalla più recente: le proprie, o tutte per l'amministratore. */
  richieste: RichiestaAmministratore[]
  /** Uno dei tre stati. `pronto` di serie: solo lì `richieste` conta. */
  stato?: "pronto" | "caricamento" | "errore"
  /** Il messaggio d'errore, già tradotto. */
  messaggioErrore?: ReactNode
  onRiprovaErrore?: () => void
  /** Apre il dialogo «Apri una richiesta», montato nel guscio. */
  onApriRichiesta: () => void
  /** Rilegge l'elenco. Assente, la fascia non ha «Aggiorna». */
  onAggiorna?: () => void
  /** Mentre l'elenco si rilegge, «Aggiorna» è spento. */
  aggiornamentoInCorso?: boolean
  /**
   * L'elemento che rende il titolo come collegamento alla scheda: il `Link`
   * del router, `<Link to={`/supporto/${r.id}`} />`, o un `<a href>`. Il
   * blocco gli aggiunge il testo e le classi del collegamento.
   */
  collegamento: (richiesta: RichiestaAmministratore) => ReactElement
  /**
   * L'elenco di chi gestisce: le colonne Utente, Issue e Invio a GitHub al
   * posto delle risposte, e in cima l'avviso sul collegamento.
   */
  amministratore?: boolean
  /** Il collegamento con GitHub, per l'avviso; assente finché non è letto. */
  collegamentoGitHub?: StatoCollegamento | null
  /** Il collegamento non si è letto: il messaggio così come arriva dal server. */
  erroreCollegamento?: ReactNode
  onRiprovaCollegamento?: () => void
  /** Rimanda a GitHub una richiesta che non è partita. */
  onRiprovaInvio?: (richiesta: RichiestaAmministratore) => void
  /** Le richieste di cui un nuovo invio è in corso: il loro bottone è spento. */
  invioInCorso?: ReadonlyArray<RichiestaAmministratore["id"]>
  /** Il percorso della fascia. Di serie «Supporto». */
  percorso?: LivelloPercorso[]
  /**
   * `"auto"`, il predefinito, sceglie dalla finestra: la tabella da 1024px,
   * le schede sotto. `"tabella"` e `"schede"` fissano una forma, per una
   * scena o una prova automatica.
   */
  faccia?: "auto" | "tabella" | "schede"
  className?: string
}

type Contesto = {
  collegamento: (richiesta: RichiestaAmministratore) => ReactElement
  riprova?: (richiesta: RichiestaAmministratore) => void
  inCorso: ReadonlyArray<RichiestaAmministratore["id"]>
}

const ContestoPagina = createContext<Contesto>({ collegamento: () => <a />, inCorso: [] })

const classiLink = cn(
  buttonVariants({ variant: "link", size: "sm" }),
  "h-auto justify-start p-0 text-left font-medium whitespace-normal",
)

// Nella tabella dell'amministratore il titolo sta su una riga: si legge
// intero passandoci sopra o nella scheda.
const classiLinkUnaRiga = cn(
  buttonVariants({ variant: "link", size: "sm" }),
  "block h-auto max-w-full truncate p-0 text-left font-medium",
)

function TitoloCollegato({
  richiesta,
  unaRiga = false,
}: {
  richiesta: RichiestaAmministratore
  unaRiga?: boolean
}) {
  const { collegamento } = useContext(ContestoPagina)
  return useRender({
    defaultTagName: "a",
    render: collegamento(richiesta),
    props: {
      className: unaRiga ? classiLinkUnaRiga : classiLink,
      title: unaRiga ? richiesta.titolo : undefined,
      children: richiesta.titolo,
    },
  })
}

function BadgeStato({
  richiesta,
  amministratore = false,
}: {
  richiesta: RichiestaAmministratore
  amministratore?: boolean
}) {
  if (amministratore && invioFallito(richiesta)) {
    return <Badge className={TONO.destructive}>Invio fallito</Badge>
  }
  const s = STATO_VISIBILE[statoVisibile(richiesta)]
  return <Badge className={TONO[s.tono]}>{s.testo}</Badge>
}

function BadgeTipo({ tipo }: { tipo: Richiesta["tipo"] }) {
  const t = TIPO_RICHIESTA[tipo]
  return (
    <Badge variant="secondary">
      <t.icona />
      {t.testo}
    </Badge>
  )
}

function Nuove({ n }: { n: number }) {
  return n > 0 ? (
    <Badge className="tabular-nums">
      {intero(n)} {n === 1 ? "nuova" : "nuove"}
    </Badge>
  ) : null
}

function Invio({ richiesta }: { richiesta: RichiestaAmministratore }) {
  const { riprova, inCorso } = useContext(ContestoPagina)
  const n = richiesta.invio_tentativi ?? 0
  if (richiesta.stato !== "ricevuta") {
    return (
      <span className="text-muted-foreground">
        {n > 1 ? `Riuscito al ${intero(n)}° tentativo` : "Riuscito"}
      </span>
    )
  }
  const occupata = inCorso.includes(richiesta.id)
  return (
    <span className="flex flex-col items-start gap-1 whitespace-normal">
      <span>
        {n === 0
          ? "Non ancora provato"
          : `${intero(n)} ${n === 1 ? "tentativo non riuscito" : "tentativi non riusciti"}`}
      </span>
      {richiesta.invio_ultimo_errore ? (
        <span className="line-clamp-2 text-muted-foreground wrap-anywhere" title={richiesta.invio_ultimo_errore}>
          {richiesta.invio_ultimo_errore}
        </span>
      ) : null}
      {riprova ? (
        <Button variant="outline" size="sm" disabled={occupata} onClick={() => riprova(richiesta)}>
          {occupata ? <Spinner data-icon="inline-start" /> : <SendIcon data-icon="inline-start" />}
          Riprova invio
        </Button>
      ) : null}
    </span>
  )
}

const OPZIONI_TIPO = Object.entries(TIPO_RICHIESTA).map(([value, t]) => ({ value, label: t.testo }))

/** «Chiusa» c'è solo se di qualche richiesta non si sa com'è finita. */
function opzioniStato(richieste: RichiestaAmministratore[], amministratore: boolean) {
  const senzaEsito = richieste.some((r) => statoVisibile(r) === "chiusa")
  const opzioni = Object.entries(STATO_VISIBILE)
    .filter(([value]) => value !== "chiusa" || senzaEsito)
    .map(([value, s]) => ({ value, label: s.testo }))
  return amministratore ? [...opzioni, { value: "invio_fallito", label: "Invio fallito" }] : opzioni
}

const col = creaColonne<RichiestaAmministratore>()

const colonnaTipo = col.accessor("tipo", {
  header: ({ column }) => <IntestazioneColonnaMenu colonna={column} titolo="Tipo" />,
  meta: { titolo: "Tipo", azioniProprie: true },
  sortFn: "text",
  filterFn: "arrHas",
  size: 150,
  minSize: 110,
  enableGlobalFilter: false,
  cell: ({ row }) => <BadgeTipo tipo={row.original.tipo} />,
})
const colonnaData = col.accessor("creato_il", {
  header: ({ column }) => <IntestazioneColonnaMenu colonna={column} titolo="Data" />,
  meta: { titolo: "Data", azioniProprie: true },
  sortFn: "datetime",
  size: 170,
  minSize: 130,
  enableGlobalFilter: false,
  cell: ({ getValue }) => <span className="tabular-nums">{formattaDataOra(getValue())}</span>,
})

const COLONNE = col.columns([
  col.accessor("titolo", {
    header: ({ column }) => <IntestazioneColonnaMenu colonna={column} titolo="Titolo" />,
    meta: { titolo: "Titolo", azioniProprie: true },
    sortFn: "text",
    // Senza `size`: è la colonna elastica, prende lo spazio che avanza.
    minSize: 240,
    cell: ({ row }) => <TitoloCollegato richiesta={row.original} />,
  }),
  colonnaTipo,
  colonnaData,
  col.accessor((r) => statoVisibile(r), {
    id: "stato",
    header: ({ column }) => <IntestazioneColonnaMenu colonna={column} titolo="Stato" />,
    meta: { titolo: "Stato", azioniProprie: true },
    sortFn: "text",
    filterFn: "arrHas",
    size: 160,
    minSize: 120,
    enableGlobalFilter: false,
    cell: ({ row }) => <BadgeStato richiesta={row.original} />,
  }),
  col.accessor("n_risposte", {
    header: ({ column }) => <IntestazioneColonnaMenu colonna={column} titolo="Risposte" />,
    meta: { titolo: "Risposte", azioniProprie: true },
    sortFn: "basic",
    size: 170,
    minSize: 120,
    enableGlobalFilter: false,
    cell: ({ row }) => (
      <span className="flex flex-wrap items-center gap-2">
        <span className="tabular-nums">{intero(row.original.n_risposte)}</span>
        <Nuove n={row.original.non_lette} />
      </span>
    ),
  }),
])

const COLONNE_AMMINISTRATORE = col.columns([
  col.accessor("titolo", {
    header: ({ column }) => <IntestazioneColonnaMenu colonna={column} titolo="Titolo" />,
    meta: { titolo: "Titolo", azioniProprie: true },
    sortFn: "text",
    minSize: 240,
    cell: ({ row }) => <TitoloCollegato richiesta={row.original} unaRiga />,
  }),
  { ...colonnaTipo, size: 120 },
  { ...colonnaData, size: 150 },
  // Nome e cognome, mai l'email.
  col.accessor((r) => r.utente_nome ?? "", {
    id: "utente",
    header: ({ column }) => <IntestazioneColonnaMenu colonna={column} titolo="Utente" />,
    meta: { titolo: "Utente", azioniProprie: true },
    sortFn: "text",
    size: 150,
    minSize: 120,
    cell: ({ getValue }) => <span className="block truncate">{getValue()}</span>,
  }),
  // Il filtro distingue l'invio fallito dalla richiesta appena ricevuta.
  col.accessor((r) => (invioFallito(r) ? "invio_fallito" : statoVisibile(r)), {
    id: "stato",
    header: ({ column }) => <IntestazioneColonnaMenu colonna={column} titolo="Stato" />,
    meta: { titolo: "Stato", azioniProprie: true },
    sortFn: "text",
    filterFn: "arrHas",
    size: 140,
    minSize: 120,
    enableGlobalFilter: false,
    cell: ({ row }) => <BadgeStato richiesta={row.original} amministratore />,
  }),
  // Il numero della issue è un riferimento esterno: si vede e si apre su GitHub.
  col.accessor((r) => r.github_numero ?? 0, {
    id: "issue",
    header: ({ column }) => <IntestazioneColonnaMenu colonna={column} titolo="Issue" />,
    meta: { titolo: "Issue", azioniProprie: true },
    sortFn: "basic",
    size: 100,
    minSize: 100,
    enableGlobalFilter: false,
    cell: ({ row }) =>
      row.original.github_url && row.original.github_numero != null ? (
        <a
          href={row.original.github_url}
          target="_blank"
          rel="noreferrer"
          className={cn(buttonVariants({ variant: "link", size: "sm" }), "h-auto p-0")}
        >
          #{row.original.github_numero}
        </a>
      ) : (
        "—"
      ),
  }),
  col.accessor((r) => r.invio_tentativi ?? 0, {
    id: "invio",
    header: ({ column }) => <IntestazioneColonnaMenu colonna={column} titolo="Invio a GitHub" />,
    meta: { titolo: "Invio a GitHub", azioniProprie: true },
    sortFn: "basic",
    size: 190,
    minSize: 170,
    enableGlobalFilter: false,
    cell: ({ row }) => <Invio richiesta={row.original} />,
  }),
])

function BarraFiltri({
  tabella,
  richieste,
  amministratore,
}: {
  tabella: IstanzaTabella<RichiestaAmministratore>
  richieste: RichiestaAmministratore[]
  amministratore: boolean
}) {
  return (
    <>
      <FiltroSfaccettato
        tabella={tabella}
        accessore="stato"
        titolo="Stato"
        opzioni={opzioniStato(richieste, amministratore)}
      />
      <FiltroSfaccettato tabella={tabella} accessore="tipo" titolo="Tipo" opzioni={OPZIONI_TIPO} />
      <FiltroResetTutti tabella={tabella} />
    </>
  )
}

const Variabile = ({ children }: { children: ReactNode }) => <code className="font-mono">{children}</code>

/**
 * Il collegamento con GitHub in una riga, sempre in vista: neutro se è
 * attivo, giallo se manca o sta per scadere, rosso se è scaduto.
 */
function AvvisoCollegamento({ dati }: { dati: StatoCollegamento }) {
  const { token: nomeToken, scadenza: nomeScadenza } = VARIABILI_COLLEGAMENTO
  const { token } = dati
  const nonInviate =
    dati.non_inviate > 0
      ? `${intero(dati.non_inviate)} ${dati.non_inviate === 1 ? "richiesta non è ancora partita" : "richieste non sono ancora partite"}.`
      : null

  if (!dati.configurato) {
    return (
      <Alert className={cn("shrink-0", TONO_ALERT.warning)}>
        <TriangleAlertIcon />
        <AlertTitle>Collegamento con GitHub non attivo</AlertTitle>
        <AlertDescription>
          <p>
            Le richieste si salvano e restano «ricevute», e dall'app non si risponde, finché non è impostato{" "}
            <Variabile>{nomeToken}</Variabile>. {nonInviate}
          </p>
        </AlertDescription>
      </Alert>
    )
  }
  if (token.stato === "scaduta") {
    return (
      <Alert variant="destructive" className="shrink-0">
        <CircleAlertIcon />
        <AlertTitle>Il token di GitHub è scaduto il {formattaData(token.scadenza)}</AlertTitle>
        <AlertDescription>
          <p>
            Le richieste non partono e dall'app non si risponde. Rinnovato il token su GitHub, si aggiornano{" "}
            <Variabile>{nomeToken}</Variabile> e <Variabile>{nomeScadenza}</Variabile>. {nonInviate}
          </p>
        </AlertDescription>
      </Alert>
    )
  }
  const inScadenza = token.stato === "in_scadenza"
  const giorni = token.giorni ?? 0
  const scade =
    token.stato === "non_dichiarata"
      ? "la scadenza del token non è dichiarata"
      : `il token scade il ${formattaData(token.scadenza)}, fra ${intero(giorni)} ${giorni === 1 ? "giorno" : "giorni"}`
  return (
    <Alert className={cn("shrink-0", inScadenza && TONO_ALERT.warning)}>
      {inScadenza ? <TriangleAlertIcon /> : <CircleCheckIcon />}
      <AlertTitle>
        Collegamento con GitHub attivo: {scade}
        {inScadenza ? ", va rinnovato." : "."}
      </AlertTitle>
      {nonInviate ? (
        <AlertDescription>
          <p>{nonInviate}</p>
        </AlertDescription>
      ) : null}
    </Alert>
  )
}

// Una scheda per richiesta: il titolo è il varco alla scheda; sotto stato e
// tipo, poi data, risposte e quante sono nuove. L'amministratore vede anche
// chi l'ha scritta, e «Riprova invio» su quella che non è partita.
function SchedeRichieste({
  richieste,
  amministratore,
}: {
  richieste: RichiestaAmministratore[]
  amministratore: boolean
}) {
  return (
    // `p-px`: l'anello della `Card` sta fuori dalla scatola e `overflow-y-auto` lo taglierebbe.
    <ul data-slot="pagina-supporto-schede" className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto p-px">
      {richieste.map((r) => (
        <li key={r.id} className="shrink-0">
          <Card className="gap-2 p-3">
            <TitoloCollegato richiesta={r} />
            <span className="flex flex-wrap items-center gap-2">
              <BadgeStato richiesta={r} amministratore={amministratore} />
              <BadgeTipo tipo={r.tipo} />
            </span>
            <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
              {amministratore && r.utente_nome ? <span>{r.utente_nome}</span> : null}
              <span className="tabular-nums">{formattaDataOra(r.creato_il)}</span>
              <span>
                {r.n_risposte === 0
                  ? "Nessuna risposta"
                  : `${intero(r.n_risposte)} ${r.n_risposte === 1 ? "risposta" : "risposte"}`}
              </span>
              <Nuove n={r.non_lette} />
            </span>
            {amministratore && r.stato === "ricevuta" ? (
              <span className="text-sm">
                <Invio richiesta={r} />
              </span>
            ) : null}
          </Card>
        </li>
      ))}
    </ul>
  )
}

export function PaginaSupporto({
  richieste,
  stato = "pronto",
  messaggioErrore = "Le richieste non si caricano.",
  onRiprovaErrore,
  onApriRichiesta,
  onAggiorna,
  aggiornamentoInCorso = false,
  collegamento,
  amministratore = false,
  collegamentoGitHub,
  erroreCollegamento,
  onRiprovaCollegamento,
  onRiprovaInvio,
  invioInCorso = [],
  percorso = [{ titolo: "Supporto" }],
  faccia = "auto",
  className,
}: PaginaSupportoProps) {
  const largoDavvero = useSoglia("(min-width: 1024px)")
  const largo = faccia === "auto" ? largoDavvero : faccia === "tabella"
  const azioni: AzionePagina[] = [
    { titolo: "Apri una richiesta", icona: PlusIcon, ruolo: "primaria", onClick: onApriRichiesta },
    ...(onAggiorna
      ? [
          {
            titolo: "Aggiorna",
            icona: RefreshCwIcon,
            ruolo: "secondaria" as const,
            onClick: onAggiorna,
            disabilitata: aggiornamentoInCorso,
          },
        ]
      : []),
  ]

  return (
    <ContestoPagina.Provider value={{ collegamento, riprova: onRiprovaInvio, inCorso: invioInCorso }}>
      <div data-slot="pagina-supporto" className={cn("flex h-full min-h-0 flex-col gap-4", className)}>
        <PageHeader percorso={percorso} azioni={azioni} />
        {!amministratore ? null : erroreCollegamento ? (
          <Alert variant="destructive" className="shrink-0">
            <CircleAlertIcon />
            <AlertTitle>Il collegamento con GitHub non si legge</AlertTitle>
            <AlertDescription>
              <p className="wrap-anywhere">{erroreCollegamento}</p>
              {onRiprovaCollegamento ? (
                <Button variant="outline" size="sm" className="mt-1" onClick={onRiprovaCollegamento}>
                  Riprova
                </Button>
              ) : null}
            </AlertDescription>
          </Alert>
        ) : collegamentoGitHub ? (
          <AvvisoCollegamento dati={collegamentoGitHub} />
        ) : null}
        {stato === "caricamento" ? (
          <PageSkeleton variante="tabella" className="flex-1" />
        ) : stato === "errore" ? (
          <ErrorState messaggio={messaggioErrore} onRiprova={onRiprovaErrore} className="flex-1" />
        ) : richieste.length === 0 ? (
          <EmptyState
            icona={<LifeBuoyIcon />}
            titolo="Nessuna richiesta"
            descrizione={
              amministratore
                ? "Quando un utente apre una richiesta compare qui."
                : "Se qualcosa non funziona, se hai un'idea o una domanda, scrivici: la leggiamo noi e la risposta compare qui."
            }
            azione={
              <Button size="sm" onClick={onApriRichiesta}>
                Apri una richiesta
              </Button>
            }
            className="mx-auto max-w-md"
          />
        ) : !largo ? (
          <SchedeRichieste richieste={richieste} amministratore={amministratore} />
        ) : (
          <DataTable
            colonne={amministratore ? COLONNE_AMMINISTRATORE : COLONNE}
            dati={richieste}
            cerca={amministratore ? "Cerca nel titolo o nell'utente…" : "Cerca nel titolo…"}
            nomeRighe={{ singolare: "richiesta", plurale: "richieste" }}
            perPagina="infinito"
            altezza="ferma"
            idRiga={(r) => String(r.id)}
            ridimensionabile
            colonneBloccabili
            barra={(_, tabella) => (
              <BarraFiltri tabella={tabella} richieste={richieste} amministratore={amministratore} />
            )}
            className="min-h-0 flex-1"
          />
        )}
      </div>
    </ContestoPagina.Provider>
  )
}
