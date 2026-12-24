import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, userEvent, waitFor, within } from 'storybook/test'

import { apriIlBottone } from '@/prove/apri'
import { BarraSalva } from '@/registry/tassullo/blocks/barra-salva'
import { UscitaProtetta, type BloccoNavigazione } from '@/registry/tassullo/blocks/uscita-protetta'
import { Button } from '@/registry/tassullo/ui/button'
import { Field, FieldLabel } from '@/registry/tassullo/ui/field'
import { Input } from '@/registry/tassullo/ui/input'

/**
 * Ferma chi lascia una pagina con modifiche non salvate e chiede: «Resta» o
 * «Esci senza salvare». Vale per ogni modo di uscire: una voce della colonna,
 * un collegamento, «Indietro» del browser, il ricarico e la chiusura della
 * scheda.
 *
 * **Quando sì, quando no.** In ogni pagina con `tassullo-barra-salva`. Non per
 * un dialogo con un modulo dentro, che si chiude senza cambiare pagina: lì si
 * usa `tassullo-confirm-dialog`.
 *
 * ```bash
 * npx shadcn@latest add tassullo/tassullo-design-system-v2/tassullo-uscita-protetta
 * ```
 *
 * Con react-router (vuole `createBrowserRouter`: con `<BrowserRouter>`
 * `useBlocker` non funziona):
 *
 * ```tsx
 * const sporco = form.formState.isDirty
 * const blocco = useBlocker(
 *   ({ currentLocation, nextLocation }) =>
 *     sporco && currentLocation.pathname !== nextLocation.pathname
 * )
 *
 * <UscitaProtetta attiva={sporco} blocco={blocco} />
 * ```
 *
 * **Le prop.** `attiva`: ci sono modifiche da perdere. `blocco`: ciò che
 * restituisce `useBlocker`; un altro router passa un oggetto con `state`,
 * `proceed` e `reset`. `avvisoBrowser`: l'avviso del browser per ricarico e
 * chiusura, di serie come `attiva`. `descrizione` cambia la frase, se c'è da
 * dire che cosa si perde.
 *
 * **Regole d'uso.**
 *
 * - Il confronto sul percorso (`pathname`) sta nell'app: così cambiare tab
 *   nella stessa pagina (`?tab=`) non fa comparire la domanda.
 * - Titolo e bottoni sono gli stessi in tutte le app, e non si cambiano.
 * - Se le modifiche si salvano a dialogo aperto, l'uscita chiesta prosegue da
 *   sola.
 * - Una pagina che salva da sé uscendo passa `attiva={false}` e
 *   `avvisoBrowser` quando ha qualcosa in sospeso.
 * - Al ricarico e alla chiusura la frase è del browser, e non si può cambiare.
 *
 * **Tastiera.** All'apertura il fuoco va su «Resta», e `Esc` equivale a
 * «Resta».
 */
const meta = {
  title: 'Blocchi/Uscita protetta',
  component: UscitaProtetta,
  args: { attiva: true, blocco: { state: 'unblocked' } },
} satisfies Meta<typeof UscitaProtetta>

export default meta
type Story = StoryObj<typeof meta>

/** Una pagina finta, con un blocco che si comporta come quello del router. */
function Pagina() {
  const [pagina, setPagina] = useState('Scheda')
  const [salvato, setSalvato] = useState('Malta di calce M5')
  const [nome, setNome] = useState('Malta di calce M5 fine')
  const [stato, setStato] = useState<BloccoNavigazione['state']>('unblocked')
  const sporco = pagina === 'Scheda' && nome !== salvato
  const vai = () => {
    setStato('unblocked')
    setPagina('Elenco')
  }
  const blocco: BloccoNavigazione =
    stato === 'blocked'
      ? { state: stato, proceed: vai, reset: () => setStato('unblocked') }
      : { state: stato }
  return (
    <div className="flex flex-col items-start gap-4">
      <p className="text-sm">Pagina: {pagina}</p>
      {pagina === 'Scheda' ? (
        <>
          <Field>
            <FieldLabel htmlFor="nome">Nome</FieldLabel>
            <Input id="nome" value={nome} onChange={(evento) => setNome(evento.target.value)} />
          </Field>
          <Button variant="outline" onClick={() => (sporco ? setStato('blocked') : vai())}>
            Vai all&apos;elenco
          </Button>
          {/* Un salvataggio partito prima e finito dopo la domanda. */}
          <Button
            variant="outline"
            onClick={() => {
              setStato('blocked')
              setTimeout(() => setSalvato(nome), 300)
            }}
          >
            Salva e vai subito
          </Button>
          <BarraSalva sporco={sporco} onAnnulla={() => setNome(salvato)} onSalva={() => setSalvato(nome)} />
        </>
      ) : null}
      <UscitaProtetta attiva={sporco} blocco={blocco} />
    </div>
  )
}

/**
 * Il nome è cambiato e non salvato: «Vai all'elenco» si ferma e chiede.
 */
export const Predefinito: Story = {
  render: () => <Pagina />,
  play: apriIlBottone(/elenco/, 'confirm-dialog-content'),
}

const domanda = () => within(document.body).queryByRole('alertdialog')

/** L'avviso del browser: si manda l'evento, e si guarda se qualcuno lo ferma. */
function avvisa() {
  const evento = new Event('beforeunload', { cancelable: true })
  window.dispatchEvent(evento)
  return evento.defaultPrevented
}

export const UscitaProva: Story = {
  name: 'Resta ed esci, prova',
  tags: ['!dev', '!autodocs'],
  render: () => <Pagina />,
  play: async ({ canvasElement }) => {
    const c = within(canvasElement)
    const chiedi = async () => {
      await userEvent.click(c.getByRole('button', { name: /elenco/ }))
      return within(await within(document.body).findByRole('alertdialog'))
    }
    await waitFor(() => expect(avvisa()).toBe(true))

    // «Resta», e poi Esc: si resta, con la modifica ancora lì.
    const resta = (await chiedi()).getByRole('button', { name: 'Resta' })
    await waitFor(() => expect(resta).toHaveFocus())
    await userEvent.click(resta)
    await waitFor(() => expect(domanda()).toBeNull())
    await chiedi()
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(domanda()).toBeNull())
    expect(c.getByText('Pagina: Scheda')).toBeInTheDocument()
    expect(c.getByLabelText('Nome')).toHaveValue('Malta di calce M5 fine')

    // «Esci senza salvare»: l'uscita prosegue, e l'avviso del browser cade.
    await userEvent.click((await chiedi()).getByRole('button', { name: 'Esci senza salvare' }))
    await c.findByText('Pagina: Elenco')
    await waitFor(() => expect(domanda()).toBeNull())
    expect(avvisa()).toBe(false)
  },
}

export const SalvatoADialogoApertoProva: Story = {
  name: 'Salvato a dialogo aperto, prova',
  tags: ['!dev', '!autodocs'],
  render: () => <Pagina />,
  play: async ({ canvasElement }) => {
    const c = within(canvasElement)
    await userEvent.click(c.getByRole('button', { name: 'Salva e vai subito' }))
    await within(document.body).findByRole('alertdialog')
    await c.findByText('Pagina: Elenco')
    await waitFor(() => expect(domanda()).toBeNull())
  },
}

export const SoloAvvisoBrowserProva: Story = {
  name: 'Solo avviso del browser, prova',
  tags: ['!dev', '!autodocs'],
  args: { attiva: false, avvisoBrowser: true },
  play: async () => {
    await waitFor(() => expect(avvisa()).toBe(true))
    expect(domanda()).toBeNull()
  },
}
