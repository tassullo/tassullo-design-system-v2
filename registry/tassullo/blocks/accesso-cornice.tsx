/**
 * `tassullo-accesso-cornice` — la cornice delle schermate fuori dal guscio
 * (#291). Studio la riscriveva in sei schermate d'accesso, le nostre scene in
 * sette. `docs/DECISIONI.md` §121.
 */
import type { ReactNode } from "react"

import { cn } from "cn"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/registry/tassullo/ui/card"

export type AccessoCorniceProps = {
  titolo: string
  descrizione?: ReactNode
  /** Per un modulo coi campi affiancati: solo da questa larghezza in su `@md/field-group:` li mette in riga. */
  larga?: boolean
  children?: ReactNode
  className?: string
}

export function AccessoCornice({
  titolo,
  descrizione,
  larga = false,
  children,
  className,
}: AccessoCorniceProps) {
  return (
    <main
      data-slot="accesso"
      className={cn(
        "flex min-h-svh w-full items-center justify-center bg-background p-4",
        className,
      )}
    >
      <Card className={cn("w-full", larga ? "max-w-lg" : "max-w-sm")}>
        <CardHeader className="gap-2 text-center">
          <span aria-hidden className="marchio-t size-10 justify-self-center" />
          <CardTitle role="heading" aria-level={1} className="text-2xl">
            {titolo}
          </CardTitle>
          {descrizione ? <CardDescription>{descrizione}</CardDescription> : null}
        </CardHeader>
        <CardContent className="flex flex-col gap-4">{children}</CardContent>
      </Card>
    </main>
  )
}
