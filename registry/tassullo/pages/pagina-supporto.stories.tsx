import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { BookOpenIcon, LifeBuoyIcon, PackageIcon } from 'lucide-react'
import { expect, userEvent, waitFor, within } from 'storybook/test'

import { COLLEGAMENTO, RICHIESTE, RICHIESTE_ADMIN } from '@/prove/supporto-dati'
import { AppShell, type SezioneNav } from '@/registry/tassullo/blocks/app-shell'
import { RichiestaSupporto } from '@/registry/tassullo/blocks/richiesta-supporto'
import type { Richiesta, RichiestaAmministratore, StatoCollegamento } from '@/registry/tassullo/lib/supporto'
import { PaginaSupporto } from '@/registry/tassullo/pages/pagina-supporto'
import { DropdownMenuItem } from '@/registry/tassullo/ui/dropdown-menu'

/**
 * L'elenco delle richieste di supporto, una pagina sola per tutti: la fascia
 * con «Apri una richiesta» e «Aggiorna», la tabella con titolo, tipo, data,
 * stato e risposte, e sotto i 1024px una scheda per richiesta. Chi usa l'app
 * vede le sue; l'amministratore le vede tutte, con chi le ha scritte, la
 * issue e l'invio a GitHub, e in cima l'avviso sul collegamento.
 *
 * **Quando sì, quando no.** È la pagina «Supporto» del canale di supporto,
 * uguale in tutte le app; la scheda di una richiesta è
 * `tassullo-pagina-supporto-richiesta`. Per un elenco qualunque c'è
 * `tassullo-pagina-lista`.
 *
 * **È una pagina d'esempio**: mostra come si compongono i blocchi. Non si
 * installa e non si importa: se ne legge il codice con il comando che segue,
 * o chiedendolo all'MCP, e la si ricompone nell'app, nella cartella delle
 * pagine.
 *
 * ```bash
 * npx shadcn@latest view tassullo/tassullo-design-system-v2/tassullo-pagina-supporto
 * ```
 *
 * **I blocchi che la compongono**, da installare nell'app per nome:
 * `tassullo-page-header`, `tassullo-data-table` coi filtri
 * `tassullo-data-table-filtro-sfaccettato` e
 * `tassullo-data-table-filtro-reset`, `tassullo-empty-state`,
 * `tassullo-error-state`, `tassullo-page-skeleton`, `use-soglia`, `alert`, e
 * `supporto` per i tipi, i nomi e i toni degli stati. Il dialogo che «Apri una
 * richiesta» apre è `tassullo-richiesta-supporto`, montato una volta nel
 * guscio.
 *
 * **Com'è fatto l'esempio: le prop.**
 *
 * - `richieste`: le righe, dalla più recente, coi campi del tipo
 *   `Richiesta` di `supporto`.
 * - `stato`: `"pronto"`, il predefinito, `"caricamento"` o `"errore"`, con
 *   `messaggioErrore` e `onRiprovaErrore`.
 * - `onApriRichiesta` apre il dialogo; `onAggiorna` rilegge l'elenco, e
 *   `aggiornamentoInCorso` spegne «Aggiorna» nel frattempo.
 * - `collegamento(richiesta)`: l'elemento che rende il titolo come
 *   collegamento alla scheda, di solito il `Link` del router. La pagina gli
 *   aggiunge il testo e le classi.
 * - `amministratore`: l'elenco di chi gestisce. Con `collegamentoGitHub`, lo
 *   stato del collegamento, tipo `StatoCollegamento`, o `erroreCollegamento`
 *   e `onRiprovaCollegamento` se non si legge; `onRiprovaInvio(richiesta)`
 *   rimanda una richiesta che non è partita, `invioInCorso` elenca quelle di
 *   cui il nuovo invio è in corso.
 * - `percorso`, di serie «Supporto»; `faccia`, come in
 *   `tassullo-pagina-lista`.
 *
 * **Regole d'uso.**
 *
 * - Il titolo è il solo collegamento della riga, ed è la colonna elastica:
 *   prende lo spazio che avanza, mai sotto i 240px.
 * - Lo stato ha il suo tono: Ricevuta neutro, Aperta azzurro, In
 *   lavorazione giallo, Risolta verde, Non si farà neutro. «Chiusa» resta
 *   per le richieste di cui il server non dice com'è finita. «Ricevuta» vuol dire che la richiesta
 *   è registrata ma non è ancora arrivata a chi la gestisce.
 * - Le risposte da leggere si contano accanto al totale, «2 nuove». Lo
 *   stesso numero, sommato su tutte le richieste, va nel `badge` della voce
 *   «Supporto» del guscio, come nelle scene.
 * - L'avviso sul collegamento c'è sempre, per l'amministratore: neutro
 *   quando è attivo, con la scadenza del token; giallo se manca o sta per
 *   scadere, rosso se è scaduto. I nomi delle variabili d'ambiente si
 *   scrivono in codice, perché si copiano.
 * - Una richiesta ancora «ricevuta» con un errore d'invio, per
 *   l'amministratore è «Invio fallito», in rosso, e il filtro Stato la
 *   distingue. L'errore si mostra così come arriva dal server.
 * - L'utente si scrive con nome e cognome, mai con l'email.
 * - Senza richieste, al posto della tabella c'è l'invito ad aprirne una.
 *
 * **Tastiera e accessibilità.** I titoli sono collegamenti e si
 * raggiungono col `Tab`; ricerca, filtri e intestazioni sono quelli di
 * `tassullo-data-table`. Sulle schede il collegamento è il titolo.
 */
const meta = {
  title: 'Pagine/Supporto',
  parameters: { layout: 'fullscreen' },
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

const UTENTE = { nome: 'Stefano', cognome: 'Bertolini', email: 'sbertolini@esempio.it', ruolo: 'Editor' }

const nuove = (righe: Richiesta[]) => righe.reduce((somma, r) => somma + r.non_lette, 0)

function sezioni(nonLette: number): SezioneNav[] {
  return [
    {
      voci: [
        { titolo: 'Prodotti', icona: PackageIcon, href: '#' },
        { titolo: 'Riferimenti', icona: BookOpenIcon, href: '#' },
      ],
    },
    {
      className: 'mt-auto',
      voci: [
        {
          titolo: 'Supporto',
          icona: LifeBuoyIcon,
          href: '#',
          attiva: true,
          // Le risposte non lette, su tutte le richieste.
          badge: nonLette > 0 ? nonLette : undefined,
        },
      ],
    },
  ]
}

function Guscio({
  richieste,
  stato,
  faccia,
}: {
  richieste: Richiesta[]
  stato?: 'pronto' | 'caricamento' | 'errore'
  faccia?: 'auto' | 'tabella' | 'schede'
}) {
  const [aperto, setAperto] = useState(false)
  const [rilegge, setRilegge] = useState(false)
  return (
    <AppShell
      applicazione="Anagrafe"
     
      contenuto="riempie"
      utente={UTENTE}
      sezioni={sezioni(nuove(richieste))}
      azioniUtente={<DropdownMenuItem onClick={() => setAperto(true)}>Apri una richiesta</DropdownMenuItem>}
    >
      <PaginaSupporto
        richieste={richieste}
        stato={stato}
        faccia={faccia}
        onApriRichiesta={() => setAperto(true)}
        onAggiorna={() => {
          setRilegge(true)
          setTimeout(() => setRilegge(false), 800)
        }}
        aggiornamentoInCorso={rilegge}
        collegamento={(r) => <a href={`#richiesta-${r.id}`} />}
        onRiprovaErrore={() => {}}
      />
      <RichiestaSupporto aperto={aperto} onApertoChange={setAperto} onInvia={async () => {}} />
    </AppShell>
  )
}

/**
 * Otto richieste nella tabella, e sulla voce «Supporto» il conto delle
 * risposte da leggere. La scena passa `faccia="tabella"`.
 */
export const Elenco: Story = {
  render: () => <Guscio richieste={RICHIESTE} faccia="tabella" />,
}

/** Sotto i 1024px: una scheda per richiesta. La scena passa `faccia="schede"`. */
export const Schede: Story = {
  globals: { viewport: { value: 'telefono', isRotated: false } },
  render: () => <Guscio richieste={RICHIESTE} faccia="schede" />,
}

/**
 * `faccia="auto"`: la tabella da 1024px di finestra, le schede sotto. Si
 * vede aprendo la scena da sola e stringendo la finestra.
 */
export const SogliaDellaPagina: Story = {
  name: 'Soglia della pagina',
  render: () => <Guscio richieste={RICHIESTE} />,
}

const AMMINISTRATORE = {
  nome: 'Giorgio',
  cognome: 'Pedrotti',
  email: 'gpedrotti@esempio.it',
  ruolo: 'Amministratore',
}

const attendi = (ms: number) => new Promise((risolvi) => setTimeout(risolvi, ms))

function GuscioAmministratore({
  collegamento = COLLEGAMENTO,
  erroreCollegamento,
  faccia,
}: {
  collegamento?: StatoCollegamento
  erroreCollegamento?: string
  faccia?: 'auto' | 'tabella' | 'schede'
}) {
  const [righe, setRighe] = useState<RichiestaAmministratore[]>(RICHIESTE_ADMIN)
  const [inCorso, setInCorso] = useState<RichiestaAmministratore['id'][]>([])

  async function riprova(r: RichiestaAmministratore) {
    setInCorso((prima) => [...prima, r.id])
    await attendi(600)
    setRighe((prima) =>
      prima.map((x) =>
        x.id !== r.id
          ? x
          : {
              ...x,
              stato: 'aperta',
              invio_tentativi: (r.invio_tentativi ?? 0) + 1,
              invio_ultimo_errore: null,
              github_numero: 58,
              github_url: 'https://github.com/esempio/supporto/issues/58',
            },
      ),
    )
    setInCorso((prima) => prima.filter((id) => id !== r.id))
  }

  return (
    <AppShell applicazione="Anagrafe" contenuto="riempie" utente={AMMINISTRATORE} sezioni={sezioni(0)}>
      <PaginaSupporto
        amministratore
        richieste={righe}
        faccia={faccia}
        collegamentoGitHub={collegamento}
        erroreCollegamento={erroreCollegamento}
        onRiprovaCollegamento={() => {}}
        onRiprovaInvio={(r) => void riprova(r)}
        invioInCorso={inCorso}
        onApriRichiesta={() => {}}
        onAggiorna={() => {}}
        collegamento={(r) => <a href={`#richiesta-${r.id}`} />}
      />
    </AppShell>
  )
}

/**
 * La stessa pagina per l'amministratore: le richieste di tutti e l'avviso sul
 * collegamento. Due non sono partite: «Riprova invio» nella riga le rimanda.
 */
export const Amministratore: Story = {
  render: () => <GuscioAmministratore faccia="tabella" />,
}

/** Per l'amministratore, sotto i 1024px: c'è anche chi ha scritto la richiesta. */
export const AmministratoreSchede: Story = {
  name: 'Amministratore, schede',
  globals: { viewport: { value: 'telefono', isRotated: false } },
  render: () => <GuscioAmministratore faccia="schede" />,
}

/** Il token scade fra pochi giorni: l'avviso diventa giallo. */
export const TokenInScadenza: Story = {
  name: 'Token in scadenza',
  render: () => (
    <GuscioAmministratore
      faccia="tabella"
      collegamento={{ ...COLLEGAMENTO, token: { stato: 'in_scadenza', scadenza: '2026-11-09', giorni: 8 } }}
    />
  ),
}

/** Il token è scaduto: le richieste non partono, l'avviso è rosso. */
export const TokenScaduto: Story = {
  name: 'Token scaduto',
  render: () => (
    <GuscioAmministratore
      faccia="tabella"
      collegamento={{ ...COLLEGAMENTO, token: { stato: 'scaduta', scadenza: '2026-10-28', giorni: -4 } }}
    />
  ),
}

/** Il collegamento non è configurato in questo ambiente. */
export const NonConfigurato: Story = {
  name: 'Non configurato',
  render: () => (
    <GuscioAmministratore
      faccia="tabella"
      collegamento={{
        ...COLLEGAMENTO,
        configurato: false,
        token: { stato: 'non_dichiarata', scadenza: null, giorni: null },
        ultima_sincronizzazione: null,
      }}
    />
  ),
}

/** Il collegamento non si legge: l'errore del server così com'è, e «Riprova». */
export const CollegamentoNonLetto: Story = {
  name: 'Collegamento non letto',
  render: () => (
    <GuscioAmministratore
      faccia="tabella"
      erroreCollegamento="GET /api/supporto/stato: 500 Internal Server Error"
    />
  ),
}

/** Nessuna richiesta ancora: l'invito ad aprirne una. */
export const NessunaRichiesta: Story = {
  name: 'Nessuna richiesta',
  render: () => <Guscio richieste={[]} />,
}

/** `stato="caricamento"`. */
export const Caricamento: Story = {
  render: () => <Guscio richieste={[]} stato="caricamento" />,
}

/** `stato="errore"`: l'elenco non si è caricato. */
export const Errore: Story = {
  render: () => <Guscio richieste={[]} stato="errore" />,
}

// Scena di misura: la voce «Supporto» porta il conto delle risposte da
// leggere (3); i titoli sono collegamenti; «Apri una richiesta» nella fascia
// apre il dialogo, ed `Esc` lo chiude. `!dev` la toglie dalla barra e da
// Docs; il gate la esegue.
export const Prova: Story = {
  name: 'Prova',
  tags: ['!dev', '!autodocs'],
  render: () => <Guscio richieste={RICHIESTE} faccia="tabella" />,
  play: async ({ canvasElement }) => {
    const c = within(canvasElement)
    await waitFor(() =>
      expect(canvasElement.querySelector('[data-sidebar="menu-badge"]')).toHaveTextContent('3'),
    )
    await expect(c.getByRole('link', { name: /Il listino 2027 non si salva/ })).toHaveAttribute(
      'href',
      '#richiesta-41',
    )
    await expect(c.getByText('2 nuove')).toBeInTheDocument()
    await userEvent.click(c.getByRole('button', { name: 'Apri una richiesta' }))
    const corpo = within(document.body)
    await waitFor(() => expect(corpo.getByLabelText('Titolo')).toBeInTheDocument())
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(corpo.queryByLabelText('Titolo')).not.toBeInTheDocument())
  },
}

// Scena di misura: due righe con «Invio fallito»; «Riprova invio» sulla
// prima spegne il bottone durante l'invio, poi la riga ha la issue #58.
// L'utente è il nome, mai l'email; l'avviso dice la scadenza.
export const AmministratoreProva: Story = {
  name: 'Amministratore, prova',
  tags: ['!dev', '!autodocs'],
  render: () => <GuscioAmministratore faccia="tabella" />,
  play: async ({ canvasElement }) => {
    const c = within(canvasElement)
    await waitFor(() => expect(c.getAllByText('Invio fallito')).toHaveLength(2))
    await expect(canvasElement).not.toHaveTextContent('@esempio.it')
    await expect(c.getByText(/Collegamento con GitHub attivo: il token scade il 31\/03\/2027/)).toBeInTheDocument()
    await expect(c.getAllByText('Risolta').length).toBeGreaterThan(0)
    await expect(c.getByText('Non si farà')).toBeInTheDocument()
    await expect(c.queryByText('Chiusa')).not.toBeInTheDocument()
    const bottoni = c.getAllByRole('button', { name: 'Riprova invio' })
    await expect(bottoni).toHaveLength(2)
    // Durante l'invio lo spinner entra nel nome del bottone: si tiene il
    // riferimento a quello cliccato invece di cercarlo di nuovo per nome.
    const primo = bottoni[0]
    await userEvent.click(primo)
    await waitFor(() => expect(primo).toBeDisabled())
    await waitFor(() => expect(c.getByRole('link', { name: '#58' })).toBeInTheDocument())
    await expect(c.getByText('Riuscito al 2° tentativo')).toBeInTheDocument()
    await expect(c.getAllByRole('button', { name: 'Riprova invio' })).toHaveLength(1)
  },
}
