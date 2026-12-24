import type { Meta, StoryObj } from '@storybook/react-vite'
import { ExternalLinkIcon, PencilIcon, PlusIcon, PrinterIcon, RefreshCwIcon, Trash2Icon } from 'lucide-react'
import type { ReactNode } from 'react'
import { expect, screen, userEvent, waitFor, within } from 'storybook/test'

import { apriCol } from '@/prove/apri'
import {
  FasciaIntestazione,
  IntestazioneProvider,
  PageHeader,
  type AzionePagina,
  type LivelloPercorso,
  type PageHeaderProps,
} from '@/registry/tassullo/blocks/page-header'
import { Badge } from '@/registry/tassullo/ui/badge'

/**
 * L'intestazione di pagina: il percorso a sinistra, le azioni della pagina a
 * destra, nella fascia in alto del guscio. Una forma sola per tutte le pagine.
 *
 * **Quando sì, quando no.** Ogni pagina dentro `tassullo-app-shell` dichiara
 * qui il suo percorso e le sue azioni: la fascia la disegna il guscio, il
 * contenuto lo scrive la pagina. Non è una barra da mettere dentro la pagina,
 * e non c'è un titolo di pagina visibile: il nome della pagina è l'ultimo
 * livello del percorso. Il contesto su cui si lavora — una commessa, un
 * cantiere — è `tassullo-barra-contesto`; le azioni su righe scelte stanno
 * nella `barra` di `tassullo-data-table`, non qui.
 *
 * ```bash
 * npx shadcn@latest add tassullo/tassullo-design-system-v2/tassullo-page-header
 * ```
 *
 * ```tsx
 * export function Famiglie() {
 *   return (
 *     <>
 *       <PageHeader
 *         percorso={[{ titolo: 'Prodotti', href: '/prodotti' }, { titolo: 'Famiglie' }]}
 *         azioni={[{ titolo: 'Nuovo prodotto', icona: PlusIcon, ruolo: 'primaria', onClick: apri }]}
 *       />
 *       <TabellaFamiglie />
 *     </>
 *   )
 * }
 * ```
 *
 * **Le prop.**
 *
 * - `percorso`: i livelli dal più alto alla pagina corrente. Un livello ha
 *   `titolo`, e `href` o `render` per il collegamento del router; l'ultimo
 *   non è un collegamento.
 * - `azioni`: ogni azione ha `titolo`, `icona`, `ruolo` (`"primaria"`,
 *   `"secondaria"`, `"distruttiva"`), `onClick` o `href`, `disabilitata`.
 *   Con `href` l'azione è un collegamento con l'aspetto di un bottone, nella
 *   fascia larga e nel menu «⋮», e come ogni collegamento si può aprire in
 *   una scheda nuova.
 * - `titolo`: il titolo della pagina per chi non vede lo schermo, un `h1`
 *   nascosto alla vista. Se non si passa, è l'ultimo livello del percorso.
 * - Fuori dal guscio, `IntestazioneProvider` e `FasciaIntestazione` montano la
 *   fascia a mano: il provider avvolge fascia e pagina, e la fascia riceve il
 *   grilletto della colonna, se c'è.
 *
 * **Regole d'uso.**
 *
 * - `PageHeader` non rende niente dove sta scritto: consegna percorso e
 *   azioni alla fascia del guscio, che può stare molto più in alto. Si scrive
 *   in cima alla pagina, una volta sola.
 * - Le azioni si dichiarano, non si disegnano: la fascia le rende come
 *   bottoni o come righe di un menu, a seconda dello spazio.
 * - Una sola azione `primaria` per pagina: due bottoni arancioni nella stessa
 *   fascia non sono due azioni importanti, sono zero. Una distruttiva ha
 *   `ruolo: "distruttiva"`, e non è mai la primaria.
 * - L'ordine dell'elenco dice cosa si nasconde per primo. Quando le azioni non
 *   ci stanno tutte vanno nel menu «⋮» una alla volta, dall'ultima
 *   dell'elenco alla prima; la primaria va per ultima, ovunque sia scritta. In
 *   fondo stanno quindi le meno usate: la stampa, lo storico, «Aggiorna».
 * - `icona` è obbligatoria: quando non c'è posto l'azione diventa una
 *   riga di menu, e una riga senza icona resta disallineata.
 * - Conta lo spazio nella fascia, non la larghezza dello schermo. Sotto
 *   `@md` (448px di fascia) i livelli intermedi del percorso si raccolgono
 *   nell'ellissi «…», che apre un menu per raggiungerli, e le azioni entrano
 *   tutte nel menu «⋮». Sopra, l'ellissi compare quando il percorso non ci sta
 *   intero, e restano bottoni quelle che ci stanno lasciando
 *   leggibile il nome della pagina. La fascia resta sempre su una riga.
 * - Un conteggio accanto al nome della pagina — «Segnalazioni da smistare 4»
 *   — va nel titolo dell'ultimo livello, in un `Badge variant="secondary"` con
 *   `tabular-nums`. Solo sull'ultimo livello: su uno intermedio finirebbe
 *   dentro il nome del collegamento.
 *
 * **Tastiera e accessibilità.** Il percorso è un `nav` con i suoi
 * collegamenti; l'ellissi e il «⋮» sono bottoni che aprono un menu, con le
 * frecce per scorrere le voci ed `Esc` per chiudere. La pagina ha sempre un
 * titolo `h1` per i lettori di schermo, anche se non si vede.
 */
const meta = {
  title: 'Blocchi/Intestazione di pagina',
  component: PageHeader,
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof PageHeader>

export default meta
type Story = StoryObj<typeof meta>

/**
 * Il banco: la fascia da sola, senza il guscio attorno.
 *
 * **Perché un banco e non il guscio intero.** Le soglie di questo blocco
 * guardano la larghezza della **fascia**, non quella dello schermo, quindi la
 * forma compatta si può mettere in scena a qualunque viewport — basta stringere
 * il contenitore. È il vantaggio pratico di `@container` su `md:`/`lg:`, e vale
 * anche per il gate: il runner di `addon-vitest` non ha un modo affidabile di
 * cambiare viewport, e un popup che comparisse solo sotto una media query
 * sarebbe un popup che il gate non apre mai.
 *
 * La larghezza del riquadro è **dichiarata sopra la barra**, perché una fascia
 * stretta dentro uno schermo largo, senza didascalia, si legge come un errore
 * invece che come una dimostrazione.
 *
 * Nel guscio il grilletto è `<SidebarTrigger />`; qui non c'è, e con lui non
 * c'è il filo verticale che lo separa dal contenuto — è del guscio, non della
 * pagina.
 */
function Banco({
  larghezza = 'w-full',
  didascalia,
  children,
}: {
  larghezza?: string
  didascalia: string
  children: ReactNode
}) {
  return (
    <IntestazioneProvider>
      <div className="flex flex-col gap-2 p-4">
        <p className="text-xs text-muted-foreground">{didascalia}</p>
        <div className={`overflow-hidden rounded-lg border ${larghezza}`}>
          <FasciaIntestazione />
          {children}
        </div>
      </div>
    </IntestazioneProvider>
  )
}

const PERCORSO: LivelloPercorso[] = [
  { titolo: 'Prodotti', href: '#' },
  { titolo: 'Famiglie' },
]

const PERCORSO_LUNGO: LivelloPercorso[] = [
  { titolo: 'Prodotti', href: '#' },
  { titolo: 'Famiglie', href: '#' },
  { titolo: 'Malte strutturali', href: '#' },
  { titolo: 'Malta strutturale R4 fibrorinforzata' },
]

const AZIONI: AzionePagina[] = [
  { titolo: 'Sistema da BC', icona: RefreshCwIcon, ruolo: 'secondaria' },
  { titolo: 'Nuovo prodotto', icona: PlusIcon, ruolo: 'primaria' },
]

/**
 * La forma piena: tutto il percorso a sinistra e i bottoni interi a destra,
 * quando nella fascia c'è posto per tutto.
 */
export const Predefinito: Story = {
  args: { percorso: PERCORSO, azioni: AZIONI },
  render: (args) => (
    <Banco didascalia="Fascia larga — la forma piena.">
      <PageHeader {...args} />
    </Banco>
  ),
}

/**
 * Un percorso di quattro livelli, intero sulla fascia larga. L'ultimo livello
 * è il nome della pagina, e si tronca per ultimo.
 */
export const PercorsoProfondo: Story = {
  args: { percorso: PERCORSO_LUNGO, azioni: AZIONI },
  render: (args) => (
    <Banco didascalia="Fascia larga — quattro livelli, tutti visibili.">
      <PageHeader {...args} />
    </Banco>
  ),
}

/**
 * **La fascia stretta** e i suoi due menu.
 *
 * 320px in densità normale (`w-80`), cioè sotto tutte e due le soglie: la
 * stessa forma che si ha su uno schermo da 375px, dove la colonna non c&apos;è.
 * Il percorso raccoglie gli intermedi nel `…` e le azioni entrano nel `⋮`.
 *
 * Non serve cambiare viewport per vederlo: le soglie guardano la fascia, e qui
 * la fascia è stretta perché sta in un contenitore stretto. È la ragione
 * pratica per cui `@container` batte `md:`/`lg:` — un blocco che si misura da
 * sé si può anche **provare** da sé.
 *
 * **Le due story che seguono sono la stessa scena**, con gli stessi identici
 * `args`: cambia solo **quale dei due menu è aperto**. Non è una duplicazione
 * per distrazione, ed è il motivo per cui non sono una sola: `apri.ts` apre
 * **un** popup per story, e un popup che il gate non apre è un popup di cui non
 * sa niente — «un popup non aperto non è un popup senza violazioni» è la
 * lezione che la FASE 2 ha pagato due volte (M2.3, M2.6). Da quando i menu in
 * barra sono due, servono due story per misurarli tutti e due aperti.
 */
const STRETTA = {
  percorso: PERCORSO_LUNGO,
  azioni: [...AZIONI, { titolo: 'Elimina', icona: Trash2Icon, ruolo: 'distruttiva' }],
} satisfies Partial<PageHeaderProps>

const bancoStretto = (didascalia: string) => (args: PageHeaderProps) => (
  <Banco larghezza="w-80" didascalia={`Fascia da 320px — ${didascalia}`}>
    <PageHeader {...args} />
  </Banco>
)

/**
 * Una fascia da 320px con il menu del percorso aperto: i livelli intermedi non
 * spariscono, si raccolgono nell'ellissi.
 */
export const StrettaMenuDelPercorso: Story = {
  args: STRETTA,
  render: bancoStretto('aperto il menu del percorso, che contiene i livelli intermedi.'),
  play: apriCol('button:has([data-slot="breadcrumb-ellipsis"])', 'dropdown-menu-content'),
}

/**
 * La stessa fascia con il menu delle azioni aperto: dentro ci sono tutte le
 * azioni, anche la distruttiva. L'ellissi orizzontale naviga, il «⋮» verticale
 * agisce.
 */
export const StrettaMenuDelleAzioni: Story = {
  args: STRETTA,
  render: bancoStretto('aperto il menu delle azioni.'),
  play: apriCol('[aria-label="Altre azioni"]', 'dropdown-menu-content'),
}

const QUATTRO_AZIONI: AzionePagina[] = [
  { titolo: 'Modifica', icona: PencilIcon },
  { titolo: 'Stampa etichetta', icona: PrinterIcon },
  { titolo: 'Elimina', icona: Trash2Icon, ruolo: 'distruttiva' },
  { titolo: 'Nuovo intervento', icona: PlusIcon, ruolo: 'primaria' },
]

/**
 * Quattro azioni in una fascia da 672px: non ci stanno tutte, e «Elimina» e
 * «Stampa etichetta», le ultime dell'elenco prima della primaria, vanno nel
 * menu «⋮». Il nome della pagina si legge intero.
 */
export const AzioniCheNonCiStanno: Story = {
  name: 'Azioni che non ci stanno',
  args: { percorso: [{ titolo: 'Impianti', href: '#' }, { titolo: 'Miscelatore linea 2' }], azioni: QUATTRO_AZIONI },
  render: (args) => (
    <Banco larghezza="max-w-2xl" didascalia="Fascia da 672px — quattro azioni, non ci stanno tutte.">
      <PageHeader {...args} />
    </Banco>
  ),
}

/**
 * La stessa pagina in una fascia più stretta, da 512px, col menu aperto: nella
 * fascia resta la primaria, e nel menu ci sono le altre, nell'ordine
 * dell'elenco.
 */
export const RestaLaPrimaria: Story = {
  name: 'Resta la primaria',
  args: AzioniCheNonCiStanno.args,
  render: (args) => (
    <Banco larghezza="max-w-lg" didascalia="Fascia da 512px — resta un bottone la sola primaria.">
      <PageHeader {...args} />
    </Banco>
  ),
  play: apriCol('[aria-label="Altre azioni"]', 'dropdown-menu-content'),
}

// Tutte le larghezze da 1100 a 320, nelle due densità: i bottoni non coprono
// il percorso e non escono dalla fascia, il nome della pagina è intero, e
// l'ordine di uscita è quello dell'elenco con la primaria per ultima. Col
// codice di prima, fra 672 e circa 850px in touch i bottoni coprivano il nome.
export const AzioniCheNonCiStannoProva: Story = {
  name: 'Azioni che non ci stanno, prova',
  tags: ['!dev', '!autodocs'],
  args: AzioniCheNonCiStanno.args,
  render: (args) => (
    <Banco didascalia="Prova.">
      <PageHeader {...args} />
    </Banco>
  ),
  play: async ({ canvasElement }) => {
    const fascia = await waitFor(() => {
      const f = canvasElement.querySelector<HTMLElement>('[data-slot="page-header-bar"]')
      expect(f?.querySelector('[data-slot="breadcrumb-page"]')).toBeTruthy()
      return f!
    })
    const riquadro = fascia.parentElement!
    const pagina = fascia.querySelector<HTMLElement>('[data-slot="breadcrumb-page"]')!
    const visibili = () =>
      within(fascia)
        .queryAllByRole('button')
        .filter((b) => getComputedStyle(b).visibility === 'visible')
    // Dal più largo al più stretto, le sole forme ammesse.
    const forme = [
      'Modifica|Stampa etichetta|Elimina|Nuovo intervento',
      'Modifica|Stampa etichetta|Nuovo intervento|Altre azioni',
      'Modifica|Nuovo intervento|Altre azioni',
      'Nuovo intervento|Altre azioni',
      'Altre azioni',
    ]
    try {
      for (const densita of ['normale', 'touch']) {
        riquadro.dataset.density = densita
        const viste = new Set<number>()
        riquadro.style.width = '1100px'
        await waitFor(() => expect(visibili()).toHaveLength(4))
        let prima = 0
        for (let w = 1100; w >= 320; w -= 20) {
          riquadro.style.width = `${w}px`
          await new Promise((r) => setTimeout(r, 30))
          const dove = `${densita} ${w}px`
          await waitFor(() => {
            const bottoni = visibili()
            const nomi = bottoni.map((b) => b.getAttribute('aria-label') ?? b.textContent).join('|')
            const forma = forme.indexOf(nomi)
            expect(forma, `${dove}: ${nomi}`).toBeGreaterThanOrEqual(prima)
            const bordo = fascia.getBoundingClientRect().right
            for (const b of bottoni) expect(b.getBoundingClientRect().right, dove).toBeLessThanOrEqual(bordo)
            const fine = pagina.getBoundingClientRect().right
            expect(bottoni[0]!.getBoundingClientRect().left, dove).toBeGreaterThanOrEqual(fine)
            if (w >= 360) expect(pagina.scrollWidth - pagina.clientWidth, `${dove}: nome troncato`).toBeLessThanOrEqual(1)
            prima = forma
          })
          viste.add(prima)
        }
        expect([...viste].join(), densita).toBe('0,1,2,3,4')
      }

      // Tornando larga, le azioni tornano bottoni; il menu contiene solo ciò
      // che manca dalla fascia, nell'ordine dell'elenco.
      riquadro.dataset.density = 'normale'
      riquadro.style.width = '1100px'
      await waitFor(() => expect(visibili()).toHaveLength(4))
      riquadro.style.width = '500px'
      const altre = await within(fascia).findByRole('button', { name: 'Altre azioni' })
      await waitFor(() => expect(altre).toBeVisible())
      const fuori = visibili().map((b) => b.textContent)
      await userEvent.click(altre)
      const voci = (await screen.findAllByRole('menuitem')).map((v) => v.textContent)
      expect(voci).toEqual(QUATTRO_AZIONI.map((a) => a.titolo).filter((t) => !fuori.includes(t)))
    } finally {
      await userEvent.keyboard('{Escape}')
      await waitFor(() => expect(screen.queryByRole('menu')).toBeNull())
      delete riquadro.dataset.density
      riquadro.style.width = ''
    }
  },
}

const VARIANTE_SISTEMA = {
  percorso: [
    { titolo: 'Sistemi', href: '#' },
    { titolo: 'Rasatura armata', href: '#' },
    { titolo: 'Variante con rete' },
  ],
  azioni: [
    { titolo: 'Modifica', icona: PencilIcon },
    { titolo: 'Aggiorna', icona: RefreshCwIcon },
    { titolo: 'Stampa', icona: PrinterIcon },
    { titolo: 'Elimina', icona: Trash2Icon, ruolo: 'distruttiva' },
  ],
} satisfies Partial<PageHeaderProps>

/**
 * Tre livelli e quattro azioni in una fascia da 576px. Il percorso non ci sta
 * intero: il livello di mezzo si raccoglie nell'ellissi, e il nome della
 * pagina si legge.
 */
export const PercorsoCheNonCiSta: Story = {
  name: 'Percorso che non ci sta',
  args: VARIANTE_SISTEMA,
  render: (args) => (
    <Banco larghezza="max-w-xl" didascalia="Fascia da 576px — il livello di mezzo è nell'ellissi.">
      <PageHeader {...args} />
    </Banco>
  ),
}

// Tutte le larghezze da 1100 a 380, nelle due densità, con le azioni e senza,
// con nomi corti e lunghi: finché c'è un bottone, il nome della pagina non
// scende sotto i 160px (o la sua larghezza, se è più corto), l'ellissi c'è
// quando il percorso non ci sta intero e solo allora, stringendo e allargando.
// I bottoni nascosti si riconoscono dalla classe: `visibility` è animata, e
// letta a metà animazione darebbe una forma che non esiste.
const provaPercorso: Story['play'] = async ({ canvasElement, args }) => {
  const fascia = await waitFor(() => {
    const f = canvasElement.querySelector<HTMLElement>('[data-slot="page-header-bar"]')
    expect(f?.querySelector('[data-slot="breadcrumb-page"]')).toBeTruthy()
    return f!
  })
  await document.fonts.ready
  const riquadro = fascia.parentElement!
  const nav = fascia.querySelector<HTMLElement>('[data-slot="breadcrumb"]')!
  const pagina = nav.querySelector<HTMLElement>('[data-slot="breadcrumb-page"]')!
  const ellissi = nav.querySelector('[data-slot="breadcrumb-ellipsis"]')!
  const conEllissi = () => ellissi.getClientRects().length > 0
  const interi = () => pagina.scrollWidth - pagina.clientWidth <= 1
  try {
    for (const densita of ['normale', 'touch']) {
      riquadro.dataset.density = densita
      // Larghissima: il percorso è intero, e si legge quanto vorrebbe.
      riquadro.style.width = '2400px'
      let voluta = 0
      await waitFor(() => {
        expect(conEllissi(), densita).toBe(false)
        expect(interi(), densita).toBe(true)
        voluta = pagina.getBoundingClientRect().right - nav.getBoundingClientRect().left
      })
      const forme = new Set<string>()
      const larghezze = Array.from({ length: 37 }, (_, i) => 1100 - i * 20)
      for (const w of [...larghezze, ...larghezze.toReversed()]) {
        riquadro.style.width = `${w}px`
        await new Promise((r) => setTimeout(r, 30))
        const dove = `${densita} ${w}px`
        await waitFor(() => {
          const fine = pagina.getBoundingClientRect().right
          const nome = pagina.getBoundingClientRect().width
          const bottoni = [...fascia.querySelectorAll<HTMLElement>('[data-slot="page-header-azioni"] > *')]
            .filter((b) => !b.classList.contains('invisible'))
          for (const b of bottoni) expect(b.getBoundingClientRect().left, dove).toBeGreaterThanOrEqual(fine)
          // Con le azioni già tutte nel menu non c'è più niente da togliere: il
          // nome ha ciò che resta.
          if (bottoni.length > 1 && !interi()) {
            expect(nome, `${dove}: nome della pagina`).toBeGreaterThanOrEqual(159)
          }
          // Sopra i 448px di fascia l'ellissi c'è se, e solo se, il percorso
          // non sta intero nel posto che ha. A meno di un pixel non si giudica.
          const avanza = nav.getBoundingClientRect().width - voluta
          if (w >= 520 && Math.abs(avanza) > 1) expect(conEllissi(), `${dove}: ellissi`).toBe(avanza < 0)
          if (w >= 520) forme.add(String(conEllissi()))
        })
      }
      // L'ellissi compare anche dove la fascia è larga, non solo sul telefono.
      if (args.azioni?.length) expect([...forme].sort().join(), densita).toContain('true')
    }
  } finally {
    delete riquadro.dataset.density
    riquadro.style.width = ''
  }
}

const bancoProva = (args: PageHeaderProps) => (
  <Banco didascalia="Prova.">
    <PageHeader {...args} />
  </Banco>
)

export const PercorsoCheNonCiStaProva: Story = {
  name: 'Percorso che non ci sta, prova',
  tags: ['!dev', '!autodocs', 'webkit'],
  args: VARIANTE_SISTEMA,
  render: bancoProva,
  play: provaPercorso,
}

export const PercorsoSenzaAzioniProva: Story = {
  name: 'Percorso senza azioni, prova',
  tags: ['!dev', '!autodocs', 'webkit'],
  args: { percorso: VARIANTE_SISTEMA.percorso, azioni: [] },
  render: bancoProva,
  play: provaPercorso,
}

export const PercorsoNomiLunghiProva: Story = {
  name: 'Percorso coi nomi lunghi, prova',
  tags: ['!dev', '!autodocs', 'webkit'],
  args: {
    azioni: VARIANTE_SISTEMA.azioni,
    percorso: [
      { titolo: 'Sistemi costruttivi', href: '#' },
      { titolo: 'Consolidamento di volte e solai', href: '#' },
      { titolo: 'Variante con rete in fibra di basalto e malta a base di calce' },
    ],
  },
  render: bancoProva,
  play: provaPercorso,
}

/**
 * Senza azioni resta il solo percorso: una pagina di sola lettura, un
 * cruscotto.
 */
export const SenzaAzioni: Story = {
  args: { percorso: PERCORSO },
  render: (args) => (
    <Banco didascalia="Fascia larga — nessuna azione dichiarata.">
      <PageHeader {...args} />
    </Banco>
  ),
}

/**
 * Una pagina di primo livello: un livello solo, senza separatori né
 * collegamenti.
 */
export const LivelloUnico: Story = {
  args: { percorso: [{ titolo: 'Cruscotto' }], azioni: [AZIONI[1]!] },
  render: (args) => (
    <Banco didascalia="Fascia larga — un livello solo, che è la pagina.">
      <PageHeader {...args} />
    </Banco>
  ),
}

/**
 * Il conteggio accanto al nome della pagina, in un `Badge` sull'ultimo livello
 * del percorso.
 */
export const Contatore: Story = {
  name: 'Contatore',
  args: {
    percorso: [
      { titolo: 'Officina', href: '#' },
      {
        titolo: (
          <>
            Segnalazioni da smistare{' '}
            <Badge variant="secondary" className="tabular-nums">
              4
            </Badge>
          </>
        ),
      },
    ],
    azioni: [AZIONI[1]!],
  },
  render: (args) => (
    <Banco didascalia="Il conteggio dentro un <Badge variant=&quot;secondary&quot;>, sull'ultimo livello del percorso.">
      <PageHeader {...args} />
    </Banco>
  ),
}

/**
 * Un'azione che porta a un indirizzo invece di fare qualcosa: con `href`, «Apri
 * sul sito» è un collegamento con l'aspetto di un bottone. Resta un
 * collegamento in tutte e due le forme: nella fascia larga, e come voce del
 * menu «⋮» nella fascia stretta.
 */
export const AzioneCollegamento: Story = {
  name: 'Azione con collegamento',
  args: {
    percorso: PERCORSO,
    azioni: [
      { titolo: 'Apri sul sito', icona: ExternalLinkIcon, ruolo: 'secondaria', href: 'https://www.esempio.it/prodotti' },
      AZIONI[1]!,
    ],
  },
  render: (args) => (
    <Banco didascalia="Fascia larga — «Apri sul sito» è un collegamento.">
      <PageHeader {...args} />
    </Banco>
  ),
}

/*
 * La prova che un'azione con `href` resta un collegamento. Nella fascia larga
 * è un link (il ruolo e l'indirizzo), senza l'attributo `type` di un bottone;
 * poi il riquadro si stringe a 20rem, le azioni entrano nel menu «⋮», e la
 * voce «Apri sul sito» deve avere lo stesso indirizzo. Alla fine il menu si
 * chiude e il riquadro torna com'era, perché la scansione guardi la scena a
 * riposo.
 */
async function provaAzioneCollegamento({ canvasElement }: { canvasElement: HTMLElement }) {
  const indirizzo = 'https://www.esempio.it/prodotti'
  const fascia = await waitFor(() => {
    const f = canvasElement.querySelector<HTMLElement>('[data-slot="page-header-bar"]')
    expect(f).toBeTruthy()
    return f!
  })
  const link = await within(fascia).findByRole('link', { name: 'Apri sul sito' })
  expect(link).toHaveAttribute('href', indirizzo)
  expect(`type: ${link.getAttribute('type')}`).toBe('type: null')
  // Ha il bordo dell'azione secondaria, cioè del bottone `outline`.
  expect(getComputedStyle(link).borderTopColor, 'bordo del collegamento').not.toBe('rgba(0, 0, 0, 0)')

  const riquadro = fascia.parentElement!
  riquadro.style.width = '20rem'
  try {
    const altre = await within(fascia).findByRole('button', { name: 'Altre azioni' })
    await waitFor(() => expect(altre).toBeVisible())
    await userEvent.click(altre)
    const voce = await screen.findByRole('menuitem', { name: 'Apri sul sito' })
    expect(`href della voce: ${voce.closest('a')?.getAttribute('href') ?? null}`).toBe(
      `href della voce: ${indirizzo}`,
    )
  } finally {
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('menu')).toBeNull())
    riquadro.style.width = ''
  }
}

// Scena di misura di «Azione con collegamento»: la stessa resa, con la prova.
// `!dev` la toglie dalla barra e da Docs, così la scena qui sopra si apre a
// riposo; il controllo automatico la esegue lo stesso.
export const AzioneCollegamentoProva: Story = {
  ...AzioneCollegamento,
  name: 'Azione con collegamento, prova',
  tags: ['!dev', '!autodocs'],
  play: provaAzioneCollegamento,
}
