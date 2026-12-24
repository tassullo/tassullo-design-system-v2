/**
 * `tassullo-filo-messaggi` — un filo di messaggi, dal più vecchio al più
 * recente: chi ha scritto, quando, e il testo com'è stato scritto.
 *
 * Nasce dalla proposta #165 (Anagrafe, le risposte a una richiesta di
 * supporto), ma è generico: riceve i messaggi e non sa da dove vengono. Il
 * riferimento è `FiloRisposte.tsx` di Anagrafe al commit `589247a5`.
 *
 * Non è `tassullo-version-timeline`: lì gli stati sono fissi e l'elenco va dal
 * più recente; qui è una conversazione, e si legge dall'alto in basso.
 *
 * La data e l'ora seguono Anagrafe: `01/11/2026, 14:30`, sempre nel fuso di
 * Roma, qualunque sia il fuso del browser. Il registry non ha ancora un
 * modulo delle date: la formattatrice sta qui, a livello di modulo.
 *
 * Proposta #262 (Anagrafe), 24 dicembre 2026: autore facoltativo, note interne
 * nel filo in giallo (scelta di Francesco fra tre forme), «Modifica» in linea
 * (`docs/DECISIONI.md` §117).
 */
import { useEffect, useRef, useState, type ComponentProps } from "react"
import { CircleAlertIcon, LockIcon, PencilIcon } from "lucide-react"
import { cn } from "cn"

import { TONO } from "@/registry/tassullo/lib/toni"
import { Alert, AlertDescription } from "@/registry/tassullo/ui/alert"
import { Badge } from "@/registry/tassullo/ui/badge"
import { Button } from "@/registry/tassullo/ui/button"
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemHeader,
  ItemTitle,
} from "@/registry/tassullo/ui/item"
import { Spinner } from "@/registry/tassullo/ui/spinner"
import { Textarea } from "@/registry/tassullo/ui/textarea"

/** Un messaggio del filo. */
export type MessaggioFilo = {
  id: string | number
  /**
   * Chi l'ha scritto, come si legge: nome e cognome. Senza, il messaggio ha
   * solo la data: per chi non deve sapere chi gli ha risposto.
   */
  autore?: string
  /** Il testo, con i suoi a capo. */
  testo: string
  /**
   * Quando è stato scritto: una `Date`, oppure un istante ISO con il fuso
   * (`2026-11-01T13:30:00Z`). Un testo senza fuso il browser lo legge come
   * ora locale.
   */
  data: Date | string
  /**
   * Una nota che solo chi gestisce legge: fondo giallo ed etichetta «Nota
   * interna». Il filo la mostra a chiunque la riceva: a chi non deve leggerla
   * non la manda il server.
   */
  interna?: boolean
  /**
   * Se il messaggio si può correggere, quando il filo ha `onModifica`. Di
   * serie sì, tranne le note interne.
   */
  modificabile?: boolean
}

export type FiloMessaggiProps = Omit<ComponentProps<"div">, "children"> & {
  /** I messaggi, in qualunque ordine: il filo li mette dal più vecchio. */
  messaggi: MessaggioFilo[]
  /** La frase quando non ce n'è nessuno. Di serie «Nessun messaggio». */
  vuoto?: string
  /**
   * Salva il testo corretto di un messaggio. Se c'è, i messaggi hanno
   * «Modifica», che apre il testo in un campo al suo posto. Se restituisce
   * una promessa il campo aspetta; se fallisce resta aperto col testo
   * scritto, e mostra il messaggio dell'errore.
   */
  onModifica?: (messaggio: MessaggioFilo, testo: string) => void | Promise<unknown>
}

const DATA_ORA = new Intl.DateTimeFormat("it-IT", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Europe/Rome",
})

const comeData = (valore: Date | string) =>
  valore instanceof Date ? valore : new Date(valore)

/** Il testo in un campo, con «Salva» e «Annulla». */
function Correzione({
  testo,
  onSalva,
  onChiudi,
}: {
  testo: string
  onSalva: (testo: string) => void | Promise<unknown>
  onChiudi: () => void
}) {
  const [valore, setValore] = useState(testo)
  const [inCorso, setInCorso] = useState(false)
  const [errore, setErrore] = useState<string | null>(null)
  const campo = useRef<HTMLTextAreaElement>(null)
  // Il fuoco va nel campo, col cursore in fondo al testo.
  useEffect(() => {
    const el = campo.current
    el?.focus()
    el?.setSelectionRange(el.value.length, el.value.length)
  }, [])
  const scritto = valore.trim()

  async function salva() {
    setInCorso(true)
    setErrore(null)
    try {
      await onSalva(scritto)
      onChiudi()
    } catch (e) {
      setErrore(e instanceof Error && e.message ? e.message : "Il messaggio non è stato salvato.")
      setInCorso(false)
    }
  }

  return (
    <div className="flex flex-col gap-2 pt-1">
      <Textarea
        ref={campo}
        aria-label="Testo del messaggio"
        value={valore}
        onChange={(evento) => setValore(evento.target.value)}
        disabled={inCorso}
        rows={4}
        className="max-h-96"
      />
      {errore ? (
        <Alert variant="destructive">
          <CircleAlertIcon />
          <AlertDescription>{errore}</AlertDescription>
        </Alert>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <Button type="button" disabled={inCorso || !scritto || scritto === testo.trim()} onClick={() => void salva()}>
          {inCorso ? <Spinner data-icon="inline-start" /> : null}
          Salva
        </Button>
        <Button type="button" variant="outline" disabled={inCorso} onClick={onChiudi}>
          Annulla
        </Button>
      </div>
    </div>
  )
}

function Messaggio({
  messaggio: m,
  quando,
  onModifica,
}: {
  messaggio: MessaggioFilo
  quando: Date
  onModifica?: FiloMessaggiProps["onModifica"]
}) {
  const [inModifica, setInModifica] = useState(false)
  // Chiuso il campo, il fuoco torna a «Modifica»: sparirebbe con lui.
  const bottone = useRef<HTMLButtonElement>(null)
  const torna = useRef(false)
  useEffect(() => {
    if (inModifica || !torna.current) return
    torna.current = false
    bottone.current?.focus()
  }, [inModifica])
  const modificabile = onModifica && (m.modificabile ?? !m.interna)

  return (
    <Item
      variant="outline"
      role="listitem"
      data-interna={m.interna ? "" : undefined}
      className={m.interna ? "border-warning-border bg-warning-subtle" : undefined}
    >
      <ItemContent className="min-w-0">
        <ItemHeader className="flex-wrap justify-start gap-x-3 gap-y-1">
          {m.autore ? <ItemTitle>{m.autore}</ItemTitle> : null}
          {Number.isNaN(quando.getTime()) ? null : (
            <time
              dateTime={quando.toISOString()}
              className={cn(
                "text-sm tabular-nums",
                m.interna ? "text-warning-subtle-foreground" : "text-muted-foreground",
              )}
            >
              {DATA_ORA.format(quando)}
            </time>
          )}
          {m.interna ? (
            <Badge className={TONO.warning}>
              <LockIcon data-icon="inline-start" />
              Nota interna
            </Badge>
          ) : null}
          {modificabile && !inModifica ? (
            <Button
              ref={bottone}
              type="button"
              variant="ghost"
              size="sm"
              className="-my-1 ml-auto"
              onClick={() => setInModifica(true)}
            >
              <PencilIcon data-icon="inline-start" />
              Modifica
            </Button>
          ) : null}
        </ItemHeader>
        {inModifica && onModifica ? (
          <Correzione
            testo={m.testo}
            onSalva={(testo) => onModifica(m, testo)}
            onChiudi={() => {
              torna.current = true
              setInModifica(false)
            }}
          />
        ) : (
          /* La descrizione di serie taglia a due righe: un messaggio si
             legge per intero, e un indirizzo lungo va a capo dove serve. */
          <ItemDescription className="line-clamp-none whitespace-pre-wrap text-foreground wrap-anywhere">
            {m.testo}
          </ItemDescription>
        )}
      </ItemContent>
    </Item>
  )
}

/** I messaggi, uno sotto l'altro, dal più vecchio al più recente. */
export function FiloMessaggi({
  messaggi,
  vuoto = "Nessun messaggio",
  onModifica,
  className,
  ...props
}: FiloMessaggiProps) {
  if (messaggi.length === 0) {
    return (
      <div data-slot="filo-messaggi" className={className} {...props}>
        <p className="text-sm text-muted-foreground">{vuoto}</p>
      </div>
    )
  }
  // `sort` è stabile: due messaggi dello stesso minuto restano nell'ordine
  // in cui arrivano.
  const ordinati = messaggi
    .map((messaggio) => ({ messaggio, quando: comeData(messaggio.data) }))
    .sort((a, b) => a.quando.getTime() - b.quando.getTime())

  return (
    <ItemGroup className={cn("min-w-0", className)} {...props}>
      {ordinati.map(({ messaggio, quando }) => (
        // Risposte e note possono venire da due elenchi con gli stessi `id`.
        <Messaggio
          key={`${messaggio.interna ? "nota" : "messaggio"}-${messaggio.id}`}
          messaggio={messaggio}
          quando={quando}
          onModifica={onModifica}
        />
      ))}
    </ItemGroup>
  )
}
