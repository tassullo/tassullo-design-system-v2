import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { BookOpenIcon, LifeBuoyIcon, PackageIcon } from 'lucide-react'
import { expect, userEvent, waitFor, within } from 'storybook/test'

import { comeBlob, disegnaSchermata } from '@/prove/schermate'
import { APPENA_RICEVUTA, SCHEDA, SCHEDA_ADMIN, SCREENSHOT_TOLTI } from '@/prove/supporto-dati'
import { AppShell, type SezioneNav } from '@/registry/tassullo/blocks/app-shell'
import type { CaricaImmagine } from '@/registry/tassullo/blocks/galleria-immagini'
import type { RichiestaScheda } from '@/registry/tassullo/lib/supporto'
import {
  PaginaSupportoRichiesta,
  type PaginaSupportoRichiestaProps,
} from '@/registry/tassullo/pages/pagina-supporto-richiesta'

/**
 * La scheda di una richiesta di supporto: cosa ha scritto chi l'ha aperta,
 * lo stato, gli screenshot e le risposte. L'amministratore risponde da qui,
 * corregge le risposte, chiude e riapre; nel filo legge anche le note
 * interne, e a destra ha i dettagli tecnici che l'app ha allegato.
 *
 * **Quando sì, quando no.** È la pagina di una richiesta del canale di
 * supporto, uguale in tutte le app; l'elenco è `tassullo-pagina-supporto`.
 * Per la scheda di un'entità che si modifica c'è `tassullo-pagina-scheda`.
 *
 * **È una pagina d'esempio**: mostra come si compongono i blocchi. Non si
 * installa e non si importa: se ne legge il codice con il comando che segue,
 * o chiedendolo all'MCP, e la si ricompone nell'app, nella cartella delle
 * pagine.
 *
 * ```bash
 * npx shadcn@latest view tassullo/tassullo-design-system-v2/tassullo-pagina-supporto-richiesta
 * ```
 *
 * **I blocchi che la compongono**, da installare nell'app per nome:
 * `tassullo-page-header`, `card`, `tassullo-galleria-immagini` per gli
 * screenshot, `tassullo-filo-messaggi` per le risposte e le note, `field` e
 * `textarea` per rispondere, `collapsible` per gli errori nei dettagli,
 * `tassullo-empty-state`, `tassullo-error-state`,
 * `tassullo-page-skeleton`, e `supporto` per i tipi, i nomi e i toni.
 *
 * **Com'è fatto l'esempio: le prop.**
 *
 * - `richiesta`: la scheda, col tipo `RichiestaScheda` di `supporto`.
 * - `stato`: `"pronto"`, il predefinito, `"caricamento"`, `"errore"` o
 *   `"non-trovata"`. La richiesta che non esiste e quella di un altro si
 *   mostrano allo stesso modo, così la pagina non dice che esiste.
 * - `percorsoLista`: il primo livello del percorso, verso l'elenco, col
 *   `Link` del router in `render`.
 * - `onAggiorna` e `aggiornamentoInCorso`: «Aggiorna» nella fascia.
 * - `caricaScreenshot(screenshot, segnale)`: dà ogni screenshot, un URL o un
 *   `Blob`; è il punto in cui l'app mette l'autenticazione.
 * - `amministratore`: la scheda di chi gestisce, con dettagli tecnici, chi ha
 *   risposto e note interne. Le prop che seguono valgono solo con questa.
 * - `onRispondi(testo, chiudi)` pubblica una risposta, e con `chiudi` chiude la
 *   richiesta come risolta; `onModificaRisposta(risposta, testo)` ne corregge
 *   una. Restituiscono una promessa: se fallisce il testo resta nel campo, con
 *   la frase dell'errore.
 * - `onCambiaStato(azione)`: `"risolta"`, `"non_si_fara"` o `"riapri"`;
 *   `cambioStatoInCorso` spegne le azioni nel frattempo.
 *
 * **Regole d'uso.**
 *
 * - La pagina è a tutta larghezza. I dettagli tecnici stanno in una colonna
 *   a destra quando l'area del contenuto è larga almeno 896px; sotto, dopo
 *   le risposte.
 * - Chi ha scritto la richiesta non vede i dettagli tecnici, le note interne
 *   né chi ha risposto: il server li manda solo all'amministratore.
 * - Le note interne si leggono e basta: si scrivono sulla issue.
 * - Finché la richiesta è «Ricevuta» non è arrivata a GitHub: non si risponde
 *   e non si chiude, e il campo lo dice.
 * - Una richiesta «Ricevuta» dice che è registrata e sta per arrivare a chi
 *   la gestisce, perché non la si rifaccia.
 * - Gli screenshot tolti dopo la chiusura si dicono, invece di sparire.
 * - Aprendo la scheda, l'app segna lette le risposte nuove e aggiorna il
 *   conto sulla voce «Supporto».
 *
 * **Tastiera e accessibilità.** Le miniature si aprono con `Invio`, come in
 * `tassullo-galleria-immagini`; gli errori delle chiamate si aprono e si
 * chiudono dal loro bottone, con `Invio` o `Spazio`.
 */
const meta = {
  title: 'Pagine/Richiesta di supporto',
  parameters: { layout: 'fullscreen' },
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

const UTENTE = { nome: 'Stefano', cognome: 'Bertolini', email: 'sbertolini@esempio.it', ruolo: 'Admin' }

const SEZIONI: SezioneNav[] = [
  {
    voci: [
      { titolo: 'Prodotti', icona: PackageIcon, href: '#' },
      { titolo: 'Riferimenti', icona: BookOpenIcon, href: '#' },
    ],
  },
  { className: 'mt-auto', voci: [{ titolo: 'Supporto', icona: LifeBuoyIcon, href: '#', attiva: true }] },
]

const TITOLI: Record<string, string> = {
  s1: 'Listino 2027',
  s2: 'Errore di validazione',
  s3: 'Riga 14',
}

// Come un'app che scarica con l'autenticazione: un `Blob`, dopo un momento.
const carica: CaricaImmagine = async (s, segnale) => {
  await new Promise((risolvi) => setTimeout(risolvi, 150))
  if (segnale.aborted) throw new DOMException('interrotto', 'AbortError')
  return comeBlob(disegnaSchermata(TITOLI[String(s.id)] ?? 'Schermata'))
}

function Guscio({
  richiesta,
  ...props
}: Partial<PaginaSupportoRichiestaProps> & { richiesta?: RichiestaScheda }) {
  return (
    <AppShell applicazione="Anagrafe" utente={UTENTE} sezioni={SEZIONI}>
      <PaginaSupportoRichiesta
        richiesta={richiesta}
        percorsoLista={{ titolo: 'Supporto', href: '#' }}
        onAggiorna={() => {}}
        onRiprovaErrore={() => {}}
        caricaScreenshot={carica}
        {...props}
      />
    </AppShell>
  )
}

function GuscioAmministratore({ iniziale = SCHEDA_ADMIN }: { iniziale?: RichiestaScheda }) {
  const [richiesta, setRichiesta] = useState(iniziale)
  return (
    <Guscio
      amministratore
      richiesta={richiesta}
      onRispondi={async (testo, chiudi) =>
        setRichiesta((prima) => ({
          ...prima,
          ...(chiudi ? { stato: 'chiusa', chiusura: 'risolta' } : null),
          risposte: [
            ...prima.risposte,
            {
              id: prima.risposte.length + 1,
              autore: 'Stefano Bertolini',
              testo,
              creato_il: '2026-10-31T10:30:00+01:00',
            },
          ],
        }))
      }
      onModificaRisposta={async (risposta, testo) =>
        setRichiesta((prima) => ({
          ...prima,
          risposte: prima.risposte.map((r) => (r.id === risposta.id ? { ...r, testo } : r)),
        }))
      }
      onCambiaStato={(azione) =>
        setRichiesta((prima) => ({
          ...prima,
          stato: azione === 'riapri' ? 'aperta' : 'chiusa',
          chiusura: azione === 'riapri' ? null : azione,
        }))
      }
    />
  )
}

/**
 * Come la vede chi l'ha scritta: la richiesta in lavorazione, tre screenshot
 * e tre risposte, una con un indirizzo lungo che va a capo.
 */
export const ChiLHaScritta: Story = {
  name: "Chi l'ha scritta",
  render: () => <Guscio richiesta={SCHEDA} />,
}

/**
 * Come la vede l'amministratore: risponde, corregge, chiude e riapre; una nota
 * interna fra le risposte, e a destra i dettagli tecnici con le due chiamate
 * non riuscite aperte.
 */
export const Amministratore: Story = {
  render: () => <GuscioAmministratore />,
  play: async ({ canvasElement }) => {
    await userEvent.click(
      await within(canvasElement).findByRole('button', { name: '2 chiamate non riuscite' }),
    )
  },
}

/** Appena ricevuta: senza screenshot, senza risposte, con la frase che rassicura. */
export const AppenaRicevuta: Story = {
  name: 'Appena ricevuta',
  render: () => <Guscio richiesta={APPENA_RICEVUTA} />,
}

/** Per l'amministratore, una richiesta non ancora arrivata a GitHub: non si risponde. */
export const NonAncoraArrivata: Story = {
  name: 'Non ancora arrivata',
  render: () => <GuscioAmministratore iniziale={APPENA_RICEVUTA} />,
}

/** Chiusa da tempo: gli screenshot sono stati tolti, e la scheda lo dice. */
export const ScreenshotTolti: Story = {
  name: 'Screenshot tolti',
  render: () => <Guscio richiesta={SCREENSHOT_TOLTI} />,
}

/** Sul telefono, per l'amministratore: una colonna sola, i dettagli in fondo. */
export const SulTelefono: Story = {
  name: 'Sul telefono',
  globals: { viewport: { value: 'telefono', isRotated: false } },
  render: () => <GuscioAmministratore />,
}

/** La richiesta non esiste, o non è di chi la guarda. */
export const NonTrovata: Story = {
  name: 'Non trovata',
  render: () => <Guscio stato="non-trovata" />,
}

/** `stato="caricamento"`. */
export const Caricamento: Story = {
  render: () => <Guscio stato="caricamento" />,
}

/** `stato="errore"`. */
export const Errore: Story = {
  render: () => <Guscio stato="errore" />,
}

// Scena di misura: chi ha scritto non vede i dettagli tecnici,
// l'amministratore sì; la galleria ha tre miniature e il filo tre risposte,
// dalla più vecchia. `!dev` la toglie dalla barra e da Docs; il gate la
// esegue.
export const Prova: Story = {
  name: 'Prova',
  tags: ['!dev', '!autodocs'],
  render: () => (
    <>
      <div data-prova="utente">
        <PaginaSupportoRichiesta richiesta={SCHEDA_ADMIN} caricaScreenshot={carica} />
      </div>
      <div data-prova="admin">
        <PaginaSupportoRichiesta richiesta={SCHEDA_ADMIN} caricaScreenshot={carica} amministratore />
      </div>
    </>
  ),
  play: async ({ canvasElement }) => {
    const utente = canvasElement.querySelector<HTMLElement>('[data-prova="utente"]')!
    const admin = canvasElement.querySelector<HTMLElement>('[data-prova="admin"]')!
    await expect(within(utente).queryByText('Dettagli inviati')).not.toBeInTheDocument()
    await expect(within(admin).getByText('Dettagli inviati')).toBeInTheDocument()
    await expect(within(admin).getByText('/listini/2027')).toBeInTheDocument()
    await waitFor(() =>
      expect(utente.querySelectorAll('[data-slot="galleria-immagini"] button')).toHaveLength(3),
    )
    const autori = utente.querySelectorAll('[data-slot="item"]')
    await expect(autori).toHaveLength(3)
    await expect(autori[0]).toHaveTextContent('Riesco a riprodurlo')
    // Né le note né chi ha risposto, anche se i dati ci sono.
    await expect(utente).not.toHaveTextContent('Giorgio Pedrotti')
    await expect(utente).not.toHaveTextContent('Nota interna')
    await expect(admin.querySelectorAll('[data-slot="item"]')).toHaveLength(4)
    await expect(admin).toHaveTextContent('Nota interna')
  },
}

// Scena di misura: rispondi e chiudi, riapri, chiudi perché non si farà.
export const AmministratoreProva: Story = {
  name: 'Amministratore, prova',
  tags: ['!dev', '!autodocs'],
  render: () => <GuscioAmministratore />,
  play: async ({ canvasElement }) => {
    const c = within(canvasElement)
    const campo = await c.findByLabelText("Rispondi all'utente")
    await expect(c.getByRole('button', { name: 'Rispondi' })).toBeDisabled()
    await userEvent.type(campo, 'È pronto.')
    await userEvent.click(c.getByRole('button', { name: 'Rispondi e chiudi' }))
    await c.findByText('È pronto.', { selector: '[data-slot="item-description"]' })
    await expect(campo).toHaveValue('')
    await expect(c.getByText('Risolta')).toBeInTheDocument()
    await expect(c.queryByRole('button', { name: 'Rispondi e chiudi' })).not.toBeInTheDocument()
  },
}
