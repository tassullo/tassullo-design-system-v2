import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, userEvent, waitFor, within } from 'storybook/test'

import { FiloMessaggi, type MessaggioFilo } from '@/registry/tassullo/blocks/filo-messaggi'
import { Card, CardContent, CardHeader, CardTitle } from '@/registry/tassullo/ui/card'

/**
 * Un filo di messaggi, dal più vecchio al più recente: per ognuno chi l'ha
 * scritto, quando, e il testo com'è stato scritto, a capo compresi.
 *
 * **Quando sì, quando no.** Si usa per le risposte a una richiesta, le note
 * scambiate su una pratica, i commenti a un documento. Lo storico delle
 * revisioni di un documento, con i loro stati, è
 * `tassullo-version-timeline`; le attività recenti di una pagina, che vanno
 * dalla più nuova, sono un elenco della dashboard.
 *
 * ```bash
 * npx shadcn@latest add tassullo/tassullo-design-system-v2/tassullo-filo-messaggi
 * ```
 *
 * ```tsx
 * <FiloMessaggi messaggi={risposte} vuoto="Nessuna risposta ancora" />
 * ```
 *
 * **Le prop.**
 *
 * - `messaggi`: ognuno ha `id`, `testo` e `data`, una `Date` o un istante ISO
 *   con il fuso. Possono arrivare in qualunque ordine: il filo li mette dal
 *   più vecchio. `autore` è facoltativo: senza, si vede solo la data.
 *   `interna` ne fa una nota interna, in giallo.
 * - `onModifica(messaggio, testo)`: se c'è, ogni messaggio ha «Modifica», che
 *   apre il testo in un campo al suo posto. Le note interne no, salvo
 *   `modificabile`; un messaggio con `modificabile: false` nemmeno.
 * - `vuoto`, di serie «Nessun messaggio»: la frase quando non ce n'è nessuno.
 *
 * **Regole d'uso.**
 *
 * - La data e l'ora si scrivono come nel resto del design system,
 *   `gg/mm/aaaa, hh:mm`, sempre nell'ora italiana.
 * - Il testo si mostra intero: non si tronca, e un indirizzo o un
 *   identificativo lungo va a capo dove serve invece di uscire dal riquadro.
 * - Il testo è testo semplice: gli a capo restano, la formattazione no.
 * - Le note interne stanno nel filo, fra i messaggi, in ordine di data. A chi
 *   non deve leggerle non le manda il server: il filo mostra ciò che riceve.
 * - Se il salvataggio di una correzione fallisce, `onModifica` lancia un
 *   errore con la frase da mostrare: il campo resta aperto col testo scritto.
 *
 * **Tastiera e accessibilità.** Il filo è un elenco, e ogni messaggio una sua
 * voce; la data è un elemento `time` con l'istante esatto. «Modifica» porta il
 * fuoco nel campo, e «Salva» o «Annulla» lo riportano su «Modifica».
 */
const meta = {
  title: 'Blocchi/Filo di messaggi',
  component: FiloMessaggi,
  parameters: { layout: 'padded' },
} satisfies Meta<typeof FiloMessaggi>

export default meta
type Story = StoryObj<typeof meta>

const MESSAGGI: MessaggioFilo[] = [
  {
    id: 3,
    autore: 'Stefano Bertolini',
    testo:
      'Corretto. Il listino si apre di nuovo anche con i filtri attivi; la correzione arriva con il prossimo aggiornamento.\nGrazie della segnalazione.',
    data: '2026-10-29T16:05:00Z',
  },
  {
    id: 1,
    autore: 'Giorgio Pedrotti',
    testo:
      'Aprendo il listino dalla ricerca con un filtro attivo la pagina resta bianca. Senza filtri si apre.',
    data: '2026-10-28T08:42:00Z',
  },
  {
    id: 2,
    autore: 'Stefano Bertolini',
    testo:
      'Riesco a riprodurlo. Mi confermi che è questo l\'indirizzo? https://app.esempio.it/listini/2026/primavera/edilizia-civile?filtro=categoria%3Dmalte-fibrorinforzate&ordina=codice&pagina=3',
    data: '2026-10-28T10:15:00Z',
  },
]

/** Tre messaggi, uno con un indirizzo lungo che va a capo. */
export const Predefinita: Story = {
  args: { messaggi: MESSAGGI },
}

/** Nessun messaggio: una frase, che l'app può cambiare. */
export const Vuoto: Story = {
  args: { messaggi: [], vuoto: 'Nessuna risposta ancora' },
}

/**
 * Dentro una card, sul telefono: l'indirizzo lungo va a capo dentro il
 * riquadro.
 */
export const Telefono: Story = {
  globals: { viewport: { value: 'telefono', isRotated: false } },
  args: { messaggi: MESSAGGI },
  render: (args) => (
    <Card className="max-w-sm">
      <CardHeader>
        <CardTitle>Risposte</CardTitle>
      </CardHeader>
      <CardContent>
        <FiloMessaggi {...args} />
      </CardContent>
    </Card>
  ),
}

const CON_NOTE: MessaggioFilo[] = [
  { id: 1, autore: 'Stefano Bertolini', testo: 'Grazie della segnalazione: ci guardiamo oggi.', data: '2026-12-10T08:30:00Z' },
  {
    id: 1,
    interna: true,
    autore: 'Giorgio Pedrotti',
    testo: 'Il difetto è nel filtro delle famiglie, lo sistemo con la prossima versione.',
    data: '2026-12-10T09:05:00Z',
  },
  { id: 2, autore: 'Stefano Bertolini', testo: 'È pronto: ricarica la pagina e riprova.', data: '2026-12-10T15:20:00Z' },
]

function FiloModificabile({ fallisce = false }: { fallisce?: boolean }) {
  const [messaggi, setMessaggi] = useState(CON_NOTE)
  return (
    <FiloMessaggi
      messaggi={messaggi}
      onModifica={async (messaggio, testo) => {
        if (fallisce) throw new Error('La risposta è cambiata nel frattempo: ricarica la pagina.')
        setMessaggi((prima) => prima.map((m) => (m === messaggio ? { ...m, testo } : m)))
      }}
    />
  )
}

/**
 * Il filo di chi gestisce: le risposte si correggono sul posto, e la nota
 * interna si distingue a colpo d'occhio.
 */
export const NoteEModifica: Story = {
  name: 'Note interne e modifica',
  args: { messaggi: CON_NOTE },
  render: () => <FiloModificabile />,
}

/** Lo stesso filo per chi ha scritto la richiesta: niente note, e nessun autore. */
export const SenzaAutore: Story = {
  name: 'Senza autore',
  args: {
    messaggi: CON_NOTE.filter((m) => !m.interna).map((m) => ({ ...m, autore: undefined })),
  },
}

export const ModificaProva: Story = {
  name: 'Modifica, prova',
  tags: ['!dev', '!autodocs'],
  args: { messaggi: CON_NOTE },
  render: () => <FiloModificabile />,
  play: async ({ canvasElement }) => {
    const c = within(canvasElement)
    const righe = c.getAllByRole('listitem')
    expect(righe.map((r) => r.hasAttribute('data-interna'))).toEqual([false, true, false])
    // La nota non si modifica.
    expect(c.getAllByRole('button', { name: 'Modifica' })).toHaveLength(2)
    expect(within(righe[1]).queryByRole('button')).toBeNull()

    const riga = within(righe[2])
    await userEvent.click(riga.getByRole('button', { name: 'Modifica' }))
    const campo = riga.getByRole('textbox')
    expect(campo).toHaveFocus()
    expect(riga.getByRole('button', { name: 'Salva' })).toBeDisabled()
    await userEvent.click(riga.getByRole('button', { name: 'Annulla' }))
    await waitFor(() => expect(riga.getByRole('button', { name: 'Modifica' })).toHaveFocus())

    await userEvent.click(riga.getByRole('button', { name: 'Modifica' }))
    await userEvent.type(riga.getByRole('textbox'), ' Fatto.')
    await userEvent.click(riga.getByRole('button', { name: 'Salva' }))
    await riga.findByText('È pronto: ricarica la pagina e riprova. Fatto.')
    expect(riga.queryByRole('textbox')).toBeNull()
  },
}

export const ModificaFallitaProva: Story = {
  name: 'Modifica fallita, prova',
  tags: ['!dev', '!autodocs'],
  args: { messaggi: CON_NOTE },
  render: () => <FiloModificabile fallisce />,
  play: async ({ canvasElement }) => {
    const riga = within(within(canvasElement).getAllByRole('listitem')[0])
    await userEvent.click(riga.getByRole('button', { name: 'Modifica' }))
    await userEvent.type(riga.getByRole('textbox'), ' Grazie.')
    await userEvent.click(riga.getByRole('button', { name: 'Salva' }))
    await riga.findByText('La risposta è cambiata nel frattempo: ricarica la pagina.')
    expect(riga.getByRole('textbox')).toHaveValue('Grazie della segnalazione: ci guardiamo oggi. Grazie.')
    expect(riga.getByRole('button', { name: 'Salva' })).toBeEnabled()
  },
}
