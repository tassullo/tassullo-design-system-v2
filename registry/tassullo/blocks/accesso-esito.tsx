/**
 * `tassullo-accesso-esito` — le schermate d'accesso che dicono com'è andata:
 * «Controlla la posta», «Link non valido», «Conferma in corso» (#291).
 * `docs/DECISIONI.md` §121.
 */
import type { ReactNode } from "react"
import { CheckIcon, MailIcon, TriangleAlertIcon } from "lucide-react"

import { AccessoCornice } from "@/registry/tassullo/blocks/accesso-cornice"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
} from "@/registry/tassullo/ui/empty"
import { FieldDescription } from "@/registry/tassullo/ui/field"
import { Spinner } from "@/registry/tassullo/ui/spinner"

const ICONA = {
  posta: <MailIcon />,
  "in-corso": <Spinner aria-hidden />,
  riuscito: <CheckIcon />,
  errore: <TriangleAlertIcon />,
}

export type AccessoEsitoProps = {
  /** Decide l'icona: una mail da aprire, un'attesa, una cosa fatta, una non riuscita. */
  tipo: "posta" | "in-corso" | "riuscito" | "errore"
  titolo: string
  /** Cos'è successo, in una o due frasi. */
  descrizione: ReactNode
  /** Un modulo o un avviso sotto la descrizione: per esempio la richiesta di un nuovo link. */
  children?: ReactNode
  /** Il bottone o i bottoni per andare avanti. */
  azioni?: ReactNode
  /** Una riga in fondo: «Se non arriva, guarda nella posta indesiderata». */
  nota?: ReactNode
  className?: string
}

export function AccessoEsito({
  tipo,
  titolo,
  descrizione,
  children,
  azioni,
  nota,
  className,
}: AccessoEsitoProps) {
  return (
    <AccessoCornice titolo={titolo} className={className}>
      <Empty className="border-0 p-0" role={tipo === "in-corso" ? "status" : undefined}>
        <EmptyHeader>
          <EmptyMedia variant="icon">{ICONA[tipo]}</EmptyMedia>
          <EmptyDescription>{descrizione}</EmptyDescription>
        </EmptyHeader>
        {azioni && !children ? (
          <EmptyContent className="w-full gap-2">{azioni}</EmptyContent>
        ) : null}
      </Empty>
      {children}
      {azioni && children ? <div className="flex flex-col items-center gap-2">{azioni}</div> : null}
      {nota ? <FieldDescription className="text-center">{nota}</FieldDescription> : null}
    </AccessoCornice>
  )
}
