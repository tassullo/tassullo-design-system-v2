import { type ReactNode, useRef, useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, screen, userEvent, waitFor, within } from 'storybook/test'
import {
  AwardIcon,
  BracesIcon,
  CalculatorIcon,
  ClipboardListIcon,
  FileTextIcon,
  FlaskConicalIcon,
  FolderTreeIcon,
  HouseIcon,
  InboxIcon,
  LibraryIcon,
  LifeBuoyIcon,
  ListIcon,
  ListTodoIcon,
  PackageIcon,
  ScanLineIcon,
  SendIcon,
  ShieldIcon,
  PencilIcon,
  PlusIcon,
  RefreshCwIcon,
  HardHatIcon,
  LayoutDashboardIcon,
  LogOutIcon,
  SettingsIcon,
  UserIcon,
  WrenchIcon,
} from 'lucide-react'

import { apriCol } from '@/prove/apri'
import { Button } from '@/registry/tassullo/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/registry/tassullo/ui/card'
import {
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from '@/registry/tassullo/ui/dropdown-menu'
import { Field, FieldGroup, FieldLabel } from '@/registry/tassullo/ui/field'
import { Input } from '@/registry/tassullo/ui/input'
import { Item, ItemContent, ItemDescription, ItemTitle } from '@/registry/tassullo/ui/item'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/registry/tassullo/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/registry/tassullo/ui/tabs'
import { AppShell, ColonnaLaterale, type SezioneNav } from '@/registry/tassullo/blocks/app-shell'
import { BarraSalva } from '@/registry/tassullo/blocks/barra-salva'
import { SelettoreContesto, type VoceContesto } from '@/registry/tassullo/blocks/barra-contesto'
import {
  PageHeader,
  type AzionePagina,
  type LivelloPercorso,
} from '@/registry/tassullo/blocks/page-header'
import {
  TestoSegnaposto,
  TestoSegnapostoElenco,
  type TestoSegnapostoRef,
  type VoceSegnaposto,
} from '@/registry/tassullo/blocks/testo-segnaposto'

/**
 * Il guscio di un applicativo: la colonna di navigazione a sinistra, la fascia
 * in alto, l'area del contenuto. Si monta una volta sola, attorno a tutte le
 * pagine.
 *
 * **Quando sì, quando no.** Ogni applicativo Tassullo parte da qui, e non
 * compone a mano la primitiva `sidebar`: il guscio ha già la colonna con
 * tutte le sue regole — i tooltip a colonna chiusa, i nomi accessibili, il
 * menu dell'utente che sul telefono si apre in basso, le larghezze che
 * seguono la densità. La primitiva serve solo dove il guscio non basta. Il
 * contenuto della fascia non si passa da qui: percorso e azioni sono della
 * pagina, che li dichiara con `tassullo-page-header`.
 *
 * ```bash
 * npx shadcn@latest add tassullo/tassullo-design-system-v2/tassullo-app-shell
 * ```
 *
 * ```tsx
 * <AppShell applicazione="Anagrafe" sezioni={SEZIONI} utente={utente} azioniUtente={voci}>
 *   <Outlet />
 * </AppShell>
 * ```
 *
 * **Le prop.**
 *
 * - `applicazione`, il nome accanto al marchio; `testataRender`, l'elemento
 *   della testata, di solito il collegamento alla pagina iniziale del router.
 * - `sezioni`: ogni sezione ha un `titolo` facoltativo e le sue `voci`. Una
 *   voce ha `titolo`, `icona`, `href` o `render`, `attiva`, `disabilitata` e
 *   `badge` per un conteggio. Una sezione con `richiudibile` e la sua `icona`
 *   si apre e si chiude dal titolo, e le sue voci non mostrano l'icona: è la
 *   forma per una colonna con molte voci.
 *   Con `inBarra` la voce sta anche nella barra in basso del telefono, e con
 *   `inBarra: "principale"` è l'azione principale: per le app di campo, che
 *   passano di continuo fra quattro o cinque pagine (scena «Barra in basso»).
 * - `utente` (`nome`, `cognome`, `email`, `ruolo`, `iniziali`) e
 *   `azioniUtente`, le voci del suo menu: `DropdownMenuItem` e separatori.
 * - `onEsci`: «Esci» a un clic in fondo alla colonna, sopra l'utente. È per i
 *   dispositivi condivisi; su uno personale «Esci» sta fra le `azioniUtente`.
 * - `contesto`, uno spazio sotto il marchio per l'entità su cui si lavora in
 *   tutte le pagine — il `SelettoreContesto` di `tassullo-barra-contesto`,
 *   nelle scene «Con contesto». Serve solo alle app che hanno un'entità
 *   attiva di questo tipo; come si divide il lavoro con la fascia in pagina
 *   lo spiega `Blocchi/Barra di contesto`.
 * - `defaultAperta`: la colonna parte aperta o chiusa.
 * - `larghezza`: `"piena"`, il predefinito, dà al contenuto tutta la
 *   larghezza; `"pagina"` lo tiene entro `--container-page` e lo centra, per
 *   un modulo o un testo lungo.
 * - `contenuto`: `"scorre"`, il predefinito, lascia crescere la pagina e
 *   scorre la finestra, con la fascia in alto ferma in cima; `"riempie"`
 *   ferma il guscio all'altezza della finestra, per una pagina che è una
 *   lista con lo scorrimento interno.
 * - `ColonnaLaterale`, esportato dallo stesso file: una colonna a destra del
 *   contenuto, che la pagina dichiara e il guscio rende. Prende `etichetta`,
 *   il suo nome per i lettori di schermo; e `id`, `ref` e gli altri
 *   attributi, che vanno alla sua radice: servono a collegarla col bottone
 *   che la apre (`aria-controls`) e a portarci il fuoco.
 *
 * **Regole d'uso.**
 *
 * - Il guscio non sa quali rotte esistano: la voce attiva la dichiara l'app
 *   con `attiva`, e i collegamenti del router passano da `render` — un
 *   `<NavLink>`, un `<Link>`. Senza `href` né `render` la voce è un bottone.
 * - Il guscio non ha bottoni propri: tutto ciò che si clicca arriva dalle
 *   prop.
 * - Il respiro attorno alla pagina lo dà il guscio, e segue la densità: la
 *   pagina non aggiunge un suo margine esterno.
 * - Non c'è un titolo di pagina visibile: la fascia ha il percorso, e il
 *   titolo per chi non vede lo scrive `tassullo-page-header`.
 * - Nel modo `"scorre"` la fascia resta ferma e ciò che la pagina tiene
 *   fermo le passa sotto, mai sopra: una colonna bloccata, una testata. Le
 *   tab di una scheda lunga si fermano sotto la fascia con una fascia loro,
 *   `sticky top-12` col fondo della pagina: la ricetta è nella scena
 *   «Scheda Lunga».
 * - Ciò che deve restare accanto al contenuto mentre la pagina scorre — un
 *   elenco da cui trascinare — va in `ColonnaLaterale`: sta sotto la fascia e
 *   accanto alle tab della pagina, alta fino in fondo alla finestra, e
 *   stringe il contenuto invece di coprirlo. È larga 320px in tutte e due
 *   le densità. La pagina non scrive né `sticky` né altezze. La scena è
 *   «Colonna Laterale».
 * - Quando al contenuto restano meno di 896px la colonna non lo stringe:
 *   sta nello stesso punto ma sopra il contenuto, con un'ombra. La pagina
 *   sotto non si scurisce e si usa come prima. Trascinando qualcosa fuori
 *   dalla colonna, la colonna sparisce finché non lo si rilascia: si vede
 *   tutto il contenuto, e il rilascio arriva anche dove lei lo copriva. Lì
 *   è meglio che la pagina la renda su richiesta, da un bottone. La scena è
 *   «Colonna Laterale, stretta».
 * - Con `contenuto="riempie"` la pagina rende una colonna
 *   `flex h-full min-h-0 flex-col`, con la tabella come figlio
 *   `min-h-0 flex-1`: è la forma di `altezza="ferma"` di
 *   `tassullo-data-table`.
 *
 * **Tastiera e accessibilità.** `Ctrl`+`B` o `⌘`+`B` apre e chiude la colonna
 * da qualunque punto; lo fa anche il grilletto in fascia. A colonna chiusa i
 * nomi delle voci arrivano come tooltip, al passaggio e al fuoco, e l'icona di
 * una sezione apre un menu, al passaggio del mouse o col clic, che si usa con le
 * frecce e si chiude con `Esc`; testata e
 * utente hanno un nome accessibile anche quando il testo è nascosto. Sotto i
 * 768px la colonna esce dal DOM e il grilletto apre un pannello laterale: il
 * fuoco resta al suo interno, e `Esc` lo chiude al primo colpo. Il menu
 * dell'utente si apre di lato sulla scrivania e in basso sul telefono. La
 * colonna laterale non trattiene il fuoco, né accanto al contenuto né sopra:
 * col `Tab` ci si entra dopo il contenuto della pagina.
 */
const meta = {
  title: 'Blocchi/App shell',
  component: AppShell,
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof AppShell>

export default meta
type Story = StoryObj<typeof meta>

// Le voci della colonna di Anagrafe, che aperte tutte insieme fanno 27 righe.
const SEZIONI: SezioneNav[] = [
  { voci: [{ titolo: 'Da fare', icona: ListTodoIcon, href: '#', badge: '4' }] },
  {
    titolo: 'Riferimenti',
    icona: LibraryIcon,
    richiudibile: true,
    voci: [
      { titolo: 'Norme', href: '#' },
      { titolo: 'Caratteristiche', href: '#' },
      { titolo: 'Organismi notificati', href: '#' },
    ],
  },
  {
    titolo: 'Qualifica',
    icona: FlaskConicalIcon,
    richiudibile: true,
    voci: [
      { titolo: 'Materie prime', href: '#' },
      { titolo: 'Sicurezza', href: '#' },
      { titolo: 'Prodotti', href: '#', attiva: true },
      { titolo: 'Kit', href: '#' },
    ],
  },
  {
    titolo: 'Classificazione',
    icona: FolderTreeIcon,
    richiudibile: true,
    voci: [
      { titolo: 'Famiglie', href: '#' },
      { titolo: 'Articoli', href: '#' },
      { titolo: 'Sistemi', href: '#' },
    ],
  },
  {
    titolo: 'Riconoscimenti',
    icona: AwardIcon,
    richiudibile: true,
    voci: [
      { titolo: 'Attestazioni', href: '#' },
      { titolo: 'Gruppi e badge', href: '#' },
      { titolo: 'Sistemi di certificazione', href: '#' },
    ],
  },
  {
    titolo: 'Distribuzione',
    icona: SendIcon,
    richiudibile: true,
    voci: [
      { titolo: 'Traduzioni', href: '#' },
      { titolo: 'Glossario', href: '#' },
      { titolo: 'Pubblicazioni', href: '#' },
      { titolo: 'Listino', href: '#' },
      { titolo: 'Documentazione', href: '#' },
    ],
  },
  {
    className: 'mt-auto',
    voci: [
      { titolo: 'Supporto', icona: LifeBuoyIcon, href: '#' },
      { titolo: 'Liste valori', icona: ListIcon, href: '#' },
      { titolo: 'Admin', icona: ShieldIcon, href: '#' },
    ],
  },
]

/**
 * L'utente. Nel vivo questi campi arrivano dall'account Microsoft collegato —
 * `givenName`, `surname`, `mail` — e le iniziali si ricavano da sé: si passano
 * solo se l'app ne vuole di diverse.
 */
const UTENTE = {
  nome: 'Stefano',
  cognome: 'Bertolini',
  email: 'sbertolini@esempio.it',
  ruolo: 'Sola lettura',
}

const AZIONI_UTENTE = (
  <>
    <DropdownMenuGroup>
      <DropdownMenuItem>
        <UserIcon />
        Profilo
      </DropdownMenuItem>
      <DropdownMenuItem>
        <SettingsIcon />
        Impostazioni
      </DropdownMenuItem>
    </DropdownMenuGroup>
    <DropdownMenuSeparator />
    <DropdownMenuGroup>
      <DropdownMenuItem>
        <LogOutIcon />
        Esci
      </DropdownMenuItem>
    </DropdownMenuGroup>
  </>
)

/**
 * **Percorso e azioni non sono prop del guscio**: sono di `<PageHeader>`, che
 * la pagina rende dentro `children` e che compare nella fascia attraverso un
 * portale. La ragione è in `Blocchi/Intestazione di pagina` — il guscio si
 * monta una volta sola attorno all&apos;`<Outlet />`, quindi la pagina non ha
 * modo di passargli niente.
 *
 * Qui sono dati della vetrina, come l&apos;indirizzo dell&apos;utente: «Nuovo
 * prodotto» è un bottone di *Anagrafe*, non del design system.
 */
const PERCORSO: LivelloPercorso[] = [
  { titolo: 'Prodotti', href: '#' },
  { titolo: 'Famiglie' },
]

const AZIONI_DI_PAGINA: AzionePagina[] = [
  { titolo: 'Sistema da BC', icona: RefreshCwIcon, ruolo: 'secondaria' },
  { titolo: 'Nuovo prodotto', icona: PlusIcon, ruolo: 'primaria' },
]

/**
 * Il contenuto di una pagina — che comincia **dichiarando la propria
 * intestazione**. `<PageHeader>` non occupa spazio dove sta scritta: rende
 * nella fascia in alto.
 */
function Contenuto() {
  return (
    <div className="flex flex-col gap-4">
      <PageHeader percorso={PERCORSO} azioni={AZIONI_DI_PAGINA} />
      <Card>
        <CardHeader>
          <CardTitle>L&apos;area di contenuto</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          Il respiro attorno alla pagina lo possiede il guscio, non la pagina: è una utility
          soltanto, <code>p-4</code>, ed è l&apos;unico modo perché un form e una tabella comincino
          allo stesso punto in tutte le app. Il padding segue la densità: 16px in normale, 24 in
          touch. Il contenuto si adatta alla larghezza della pagina; il tetto di{' '}
          <code>max-w-page</code> si chiede con <code>larghezza=&quot;pagina&quot;</code>.
        </CardContent>
      </Card>
    </div>
  )
}

/**
 * Il guscio come lo vede chi apre l'applicativo: colonna aperta, percorso e
 * azioni in fascia, l'utente in fondo col suo menu aperto.
 *
 * La colonna è divisa in sezioni richiudibili: il titolo di una sezione, con
 * la sua icona, apre e chiude le voci, e all'apertura è aperta solo la sezione
 * della pagina in cui si è. Le voci dentro le sezioni non hanno icona. Da
 * tastiera il titolo è un bottone: `Invio` o `Spazio` aprono e chiudono la
 * sezione.
 */
export const Predefinito: Story = {
  args: {
    applicazione: 'Anagrafe',
    sezioni: SEZIONI,
    utente: UTENTE,
    azioniUtente: AZIONI_UTENTE,
    children: <Contenuto />,
  },
  /*
   * Il grilletto è il bottone dell'utente, e il suo `data-slot` va **guardato,
   * non dedotto**. Qui `DropdownMenuTrigger` rende *attraverso*
   * `SidebarMenuButton` e nel DOM vince `dropdown-menu-trigger`; nel `combobox`
   * la stessa forma dà il risultato opposto — lì `InputGroupButton` si riprende
   * lo slot. Le due composizioni si somigliano e finiscono in modo diverso: è
   * la ragione per cui `apri.ts` vuole un **selettore** e non un nome di slot.
   * `grilletto()` lancia quando il selettore non trova niente, invece di
   * lasciar passare la story per «senza popup».
   */
  play: apriCol('[data-slot="dropdown-menu-trigger"]', 'dropdown-menu-content'),
}

// Il grilletto si cerca dentro il contenuto della colonna: anche il menu
// dell'utente è un `dropdown-menu-trigger`.
/**
 * La colonna chiusa a icone: la T in cima, l'avatar in fondo, una sola icona
 * per sezione. I nomi compaiono come tooltip, e l'icona di una sezione apre a
 * destra un menu con il suo nome e le sue voci; la voce della pagina in cui si
 * è porta la spunta.
 *
 * Da tastiera è un menu: `Invio` o `Spazio` lo aprono, le frecce scorrono le
 * voci, `Esc` lo chiude e riporta il fuoco sull'icona.
 */
export const Collassato: Story = {
  args: { ...Predefinito.args, defaultAperta: false },
  play: apriCol(
    '[data-slot="sidebar-content"] [data-slot="dropdown-menu-trigger"]',
    'dropdown-menu-content'
  ),
}

// La navigazione è finta: una voce cliccata diventa la voce attiva, e la
// pagina ha due collegamenti che portano a una voce di un'altra sezione, come
// un collegamento in una tabella.
function GuscioSezioniNavigabile() {
  const [attiva, setAttiva] = useState('Prodotti')
  const sezioni = SEZIONI.map((sezione) => ({
    ...sezione,
    voci: sezione.voci.map((voce) => ({
      ...voce,
      href: undefined,
      attiva: voce.titolo === attiva,
      render: <button type="button" onClick={() => setAttiva(voce.titolo)} />,
    })),
  }))
  return (
    <AppShell applicazione="Anagrafe" sezioni={sezioni} utente={UTENTE}>
      <div className="flex flex-col items-start gap-2 text-sm">
        <p>Pagina: {attiva}</p>
        <Button variant="outline" onClick={() => setAttiva('Kit')}>
          Vai a Kit
        </Button>
        <Button variant="outline" onClick={() => setAttiva('Norme')}>
          Vai a Norme
        </Button>
      </div>
    </AppShell>
  )
}

/**
 * Le sezioni seguono la pagina. Passando a una voce di un'altra sezione, la
 * sezione di prima si chiude, a meno che non la si sia aperta a mano. Una
 * sezione chiusa a mano si riapre quando si arriva a una sua pagina da un
 * collegamento.
 */
export const SezioniProva: Story = {
  name: 'Sezioni, prova',
  args: Predefinito.args,
  render: () => <GuscioSezioniNavigabile />,
  play: async ({ canvasElement }) => {
    const c = within(canvasElement)
    const voce = (nome: string) => c.queryByRole('button', { name: nome })
    // All'apertura: aperta Qualifica, chiusa Riferimenti.
    await waitFor(() => expect(voce('Prodotti')).not.toBeNull())
    expect(voce('Norme')).toBeNull()
    // Si apre Riferimenti e si va su Norme: Qualifica, aperta perché era la
    // sezione della pagina, si chiude.
    await userEvent.click(c.getByRole('button', { name: 'Riferimenti' }))
    await userEvent.click(await c.findByRole('button', { name: 'Norme' }))
    await waitFor(() => expect(voce('Prodotti')).toBeNull())
    // Chiusa a mano la sezione della pagina, resta chiusa.
    await userEvent.click(c.getByRole('button', { name: 'Riferimenti' }))
    await waitFor(() => expect(voce('Norme')).toBeNull())
    // Un collegamento della pagina porta in Qualifica: si apre.
    await userEvent.click(c.getByRole('button', { name: 'Vai a Kit' }))
    await waitFor(() => expect(voce('Kit')).not.toBeNull())
    expect(voce('Norme')).toBeNull()
    // E Riferimenti, chiusa a mano prima, si riapre arrivando su Norme.
    await userEvent.click(c.getByRole('button', { name: 'Vai a Norme' }))
    await waitFor(() => expect(voce('Norme')).not.toBeNull())
  },
}

// Le stesse sezioni, senza icone: né sui titoli né sulle voci.
const SEZIONI_SENZA_ICONE: SezioneNav[] = SEZIONI.map((sezione) => ({
  ...sezione,
  icona: undefined,
  voci: sezione.voci.map((voce) => ({ ...voce, icona: undefined })),
}))

/**
 * Un'app che non dà icone alle voci passa `collassa="fuori"`: chiusa col
 * grilletto in fascia, o con `Ctrl`+`B` / `⌘`+`B`, la colonna sparisce del
 * tutto invece di ridursi a una fila di quadrati vuoti, e la pagina prende
 * tutta la larghezza. Senza icone, le voci delle sezioni sono appena
 * rientrate sotto il titolo.
 */
export const SenzaIcone: Story = {
  name: 'Senza icone',
  args: { ...Predefinito.args, sezioni: SEZIONI_SENZA_ICONE, collassa: 'fuori' },
  play: async ({ canvasElement }) => {
    const radice = () =>
      canvasElement.ownerDocument.querySelector<HTMLElement>('[data-slot="sidebar"][data-state]')
    const colonna = () =>
      canvasElement.ownerDocument
        .querySelector<HTMLElement>('[data-slot="sidebar-container"]')
        ?.getBoundingClientRect()
    const grilletto = within(canvasElement).getByRole('button', { name: 'Apri o chiudi la barra di navigazione' })
    await waitFor(() => expect(colonna()?.right).toBeGreaterThan(0))
    // Chiusa, la colonna esce tutta a sinistra: niente rail.
    await userEvent.click(grilletto)
    await waitFor(() => expect(radice()?.dataset.collapsible).toBe('offcanvas'))
    await waitFor(() => expect(colonna()?.right).toBeLessThanOrEqual(0))
    // E riaperta torna intera.
    await userEvent.click(grilletto)
    await waitFor(() => expect(colonna()?.left).toBe(0))
  },
}

// Una foto d'esempio disegnata, al posto di quella dell'account.
const FOTO_ESEMPIO =
  "data:image/svg+xml;utf8,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' fill='%23F4AC3D'/%3E%3Ccircle cx='32' cy='26' r='11' fill='%23141414'/%3E%3Cpath d='M8 64c0-13 11-21 24-21s24 8 24 21z' fill='%23141414'/%3E%3C/svg%3E"

/**
 * Con `foto` l'avatar mostra la foto dell'utente, di solito quella del suo
 * account Microsoft; finché non è caricata, o se manca, restano le iniziali.
 */
export const ConFoto: Story = {
  name: 'Con foto',
  args: { ...Predefinito.args, utente: { ...UTENTE, foto: FOTO_ESEMPIO } },
  play: apriCol('[data-slot="dropdown-menu-trigger"]', 'dropdown-menu-content'),
}

/**
 * Un dispositivo condiviso, come il tablet di un reparto: con `onEsci`,
 * «Esci» sta a un clic in fondo alla colonna, e non più nel menu dell'utente.
 */
export const DispositivoCondiviso: Story = {
  name: 'Dispositivo condiviso',
  args: {
    ...Predefinito.args,
    azioniUtente: (
      <DropdownMenuItem>
        <UserIcon />
        Profilo
      </DropdownMenuItem>
    ),
    onEsci: () => {},
  },
}

/**
 * Alla larghezza del telefono la colonna non c'è, e il grilletto in fascia
 * apre il pannello laterale. In questa pagina la scena sta in un riquadro
 * largo 375px, come lo schermo di un telefono.
 */
export const Telefono: Story = {
  globals: { viewport: { value: 'telefono', isRotated: false } },
  args: Predefinito.args,
}

// Il ramo telefono non si ottiene dal canvas: nel gate `window.innerWidth` è
// quello della finestra vera. La scena sostituisce `matchMedia` per la sola
// query della soglia mobile, prima del primo render, e la rimette a posto alla
// fine.
const SOGLIA_MOBILE = '(max-width: 767px)'

function conSogliaMobile() {
  const originale = window.matchMedia
  window.matchMedia = (query: string) => {
    if (query !== SOGLIA_MOBILE) return originale.call(window, query)
    return {
      matches: true,
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    } as MediaQueryList
  }
  return () => {
    window.matchMedia = originale
  }
}

// I collegamenti dell'app portano il loro `onClick` (un router lo usa per
// navigare): la scena lo annulla per non cambiare l'indirizzo della prova, e
// conta quante volte è scattato, perché la chiusura del pannello non deve
// sostituirlo.
const clicDellApp: string[] = []
function annulla(e: { preventDefault: () => void; currentTarget: { textContent: string | null } }) {
  e.preventDefault()
  clicDellApp.push(e.currentTarget.textContent ?? '')
}
const SEZIONI_CON_CLIC: SezioneNav[] = SEZIONI.map((sezione) => ({
  ...sezione,
  voci: sezione.voci.map((voce) => ({
    ...voce,
    render: voce.href ? <a href="#" onClick={annulla} /> : undefined,
    // Una voce spenta, per la prova: non naviga e non chiude il pannello.
    disabilitata: voce.titolo === 'Admin' || undefined,
  })),
}))

/**
 * Sul telefono il pannello laterale si chiude da sé dopo un clic di
 * navigazione: su una voce, fuori o dentro una sezione, e sul marchio quando
 * è un collegamento. Il titolo di una sezione la apre e la chiude e lascia il
 * pannello aperto, come una voce spenta.
 */
export const TelefonoNavigazione: Story = {
  name: 'Telefono, navigazione',
  tags: ['!dev', '!autodocs'],
  globals: { viewport: { value: 'telefono', isRotated: false } },
  beforeEach: conSogliaMobile,
  args: {
    ...Predefinito.args,
    testataRender: <a href="#" onClick={annulla} />,
    sezioni: SEZIONI_CON_CLIC,
  },
  play: async ({ canvasElement }) => {
    const grilletto = await waitFor(() => {
      const el = canvasElement.querySelector<HTMLElement>('[data-slot="sidebar-trigger"]')
      expect(el).toBeInTheDocument()
      return el!
    })
    const pannello = () => document.querySelector('[data-slot="sidebar"][data-mobile="true"]')
    const apri = async () => {
      if (!pannello()) await userEvent.click(grilletto)
      return waitFor(() => {
        expect(pannello()).toBeInTheDocument()
        return pannello() as HTMLElement
      })
    }
    const chiuso = () => waitFor(() => expect(pannello()).not.toBeInTheDocument())

    // Una voce fuori dalle sezioni.
    await userEvent.click(within(await apri()).getByRole('link', { name: /Da fare/ }))
    await chiuso()
    expect(clicDellApp.at(-1)).toContain('Da fare')

    // Una voce dentro una sezione.
    await userEvent.click(within(await apri()).getByRole('link', { name: 'Kit' }))
    await chiuso()
    expect(clicDellApp.at(-1)).toContain('Kit')

    // Il marchio, che è un collegamento.
    await userEvent.click(within(await apri()).getByRole('link', { name: 'Anagrafe' }))
    await chiuso()

    // Il titolo di una sezione: la apre e la chiude, il pannello resta.
    const titolo = within(await apri()).getByRole('button', { name: /Riferimenti/ })
    await userEvent.click(titolo)
    await waitFor(() => expect(titolo).toHaveAttribute('aria-expanded', 'true'))
    expect(pannello()).toBeInTheDocument()
    await userEvent.click(titolo)
    await waitFor(() => expect(titolo).toHaveAttribute('aria-expanded', 'false'))
    expect(pannello()).toBeInTheDocument()

    // Una voce spenta non naviga e non chiude. Il puntatore non la raggiunge
    // (`pointer-events: none`), quindi il clic si dà da programma.
    within(pannello() as HTMLElement).getByText('Admin').click()
    expect(pannello()).toBeInTheDocument()
  },
}

// «Esci» a colonna aperta e chiusa: un clic solo, nessun menu, il bersaglio
// largo quanto la colonna e alto 48px in touch. A colonna chiusa resta il nome.
export const DispositivoCondivisoProva: Story = {
  name: 'Dispositivo condiviso, prova',
  tags: ['!dev', '!autodocs'],
  args: { ...DispositivoCondiviso.args, onEsci: fn() },
  play: async ({ canvasElement, args }) => {
    const c = within(canvasElement)
    const radice = document.documentElement
    const prima = radice.getAttribute('data-density')
    radice.setAttribute('data-density', 'touch')
    try {
      const esci = await c.findByRole('button', { name: 'Esci' })
      await waitFor(() => {
        expect(esci.offsetHeight).toBe(48)
        expect(esci.offsetWidth).toBeGreaterThan(300)
      })
      await userEvent.click(esci)
      expect(args.onEsci).toHaveBeenCalledTimes(1)
      expect(screen.queryByRole('menu')).toBeNull()

      const grilletto = c.getByRole('button', { name: 'Apri o chiudi la barra di navigazione' })
      await userEvent.click(grilletto)
      await waitFor(() => expect(esci.offsetWidth).toBe(48))
      await userEvent.click(c.getByRole('button', { name: 'Esci' }))
      expect(args.onEsci).toHaveBeenCalledTimes(2)
      await userEvent.click(grilletto)
      await waitFor(() => expect(esci.offsetWidth).toBeGreaterThan(300))
    } finally {
      if (prima === null) radice.removeAttribute('data-density')
      else radice.setAttribute('data-density', prima)
    }
  },
}

// Sul telefono «Esci» sta nel pannello laterale, che si chiude col clic.
export const DispositivoCondivisoTelefonoProva: Story = {
  name: 'Dispositivo condiviso, telefono, prova',
  tags: ['!dev', '!autodocs'],
  beforeEach: conSogliaMobile,
  args: { ...DispositivoCondiviso.args, onEsci: fn() },
  play: async ({ canvasElement, args }) => {
    const pannello = () => document.querySelector<HTMLElement>('[data-slot="sidebar"][data-mobile="true"]')
    await userEvent.click(
      await within(canvasElement).findByRole('button', { name: 'Apri o chiudi la barra di navigazione' }),
    )
    await waitFor(() => expect(pannello()).toBeInTheDocument())
    await userEvent.click(within(pannello()!).getByRole('button', { name: 'Esci' }))
    expect(args.onEsci).toHaveBeenCalledTimes(1)
    await waitFor(() => expect(pannello()).not.toBeInTheDocument())
  },
}

const SEZIONI_CAMPO: SezioneNav[] = [
  {
    voci: [
      { titolo: 'Home', icona: HouseIcon, href: '#', inBarra: true },
      { titolo: 'Lavori', icona: ClipboardListIcon, href: '#', badge: 3, attiva: true, inBarra: true },
      { titolo: 'Scansiona', icona: ScanLineIcon, href: '#', inBarra: 'principale' },
      { titolo: 'Impianti', icona: WrenchIcon, href: '#', inBarra: true },
      { titolo: 'Smista', icona: InboxIcon, href: '#', badge: 12, inBarra: true },
      { titolo: 'Ricambi', icona: PackageIcon, href: '#' },
    ],
  },
]
const LAVORI = [
  'Cambio stampo',
  'Taratura bilance',
  'Collaudo linea B',
  'Revisione muletto',
  'Sostituzione filtri',
  'Fermo compressore',
  'Lubrificazione nastro',
  'Aspirazione trucioli',
]

function PaginaDiCampo({ children }: { children?: ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <PageHeader percorso={[{ titolo: 'Lavori' }]} />
      {LAVORI.map((lavoro, i) => (
        <Item key={lavoro} variant="outline">
          <ItemContent>
            <ItemTitle>{lavoro}</ItemTitle>
            <ItemDescription>Linea {(i % 3) + 1}, entro oggi</ItemDescription>
          </ItemContent>
        </Item>
      ))}
      {children}
    </div>
  )
}

/**
 * Un'app che si usa in reparto, sul telefono: le voci segnate con `inBarra`
 * stanno anche in una barra in basso, a un tocco dal pollice, e una di loro
 * può essere l'azione principale. Le altre voci e l'utente restano nella
 * colonna, che si apre dal grilletto. Sopra i 768px la barra non c'è: le
 * stesse voci stanno nella colonna.
 */
export const BarraInBasso: Story = {
  name: 'Barra in basso',
  globals: { viewport: { value: 'telefono', isRotated: false } },
  args: {
    applicazione: 'Officina',
    sezioni: SEZIONI_CAMPO,
    utente: UTENTE,
    children: <PaginaDiCampo />,
  },
}

// Quanto salgono i toast in basso: si legge su un elenco finto, con gli
// attributi di quello vero. Si crea fuori da `waitFor`, che si rilancia a ogni
// modifica del documento: crearlo dentro sarebbe un ciclo senza fine.
function elencoToast() {
  const elenco = document.createElement('div')
  elenco.setAttribute('data-sonner-toaster', '')
  elenco.setAttribute('data-y-position', 'bottom')
  // Come quello vero, fuori dal flusso: non deve allungare la pagina.
  elenco.style.position = 'fixed'
  document.body.append(elenco)
  return {
    margine: () => parseFloat(getComputedStyle(elenco).marginBottom),
    togli: () => elenco.remove(),
  }
}
const barraInBasso = () =>
  document.querySelector<HTMLElement>('[data-slot="barra-navigazione"]')

// Il ramo telefono, in touch: le voci, i bersagli, la voce attiva, il clic
// dell'app, e che l'ultima riga della pagina non finisca sotto la barra.
export const BarraInBassoProva: Story = {
  name: 'Barra in basso, prova',
  tags: ['!dev', '!autodocs'],
  beforeEach: conSogliaMobile,
  args: {
    ...BarraInBasso.args,
    sezioni: [
      {
        voci: SEZIONI_CAMPO[0].voci.map((voce) => ({
          ...voce,
          render: <a href="#" onClick={annulla} />,
        })),
      },
    ],
  },
  play: async () => {
    const radice = document.documentElement
    const prima = radice.getAttribute('data-density')
    radice.setAttribute('data-density', 'touch')
    const toast = elencoToast()
    try {
      await waitFor(() => expect(barraInBasso()).toBeInTheDocument())
      const barra = barraInBasso()!
      const voci = within(barra).getAllByRole('link')
      expect(voci.map((v) => v.textContent)).toEqual(['Home', '3Lavori', 'Scansiona', 'Impianti', '12Smista'])
      await waitFor(() => voci.forEach((v) => expect(v.offsetHeight).toBe(72)))
      expect(voci.filter((v) => v.getAttribute('aria-current') === 'page')).toEqual([voci[1]])

      await userEvent.click(voci[2])
      expect(clicDellApp.at(-1)).toBe('Scansiona')

      // Ferma in fondo alla finestra, a pagina non scorsa e scorsa.
      const inFondo = () => Math.abs(barra.getBoundingClientRect().bottom - window.innerHeight)
      expect(inFondo()).toBeLessThan(1)
      // L'altezza nuova arriva dall'osservatore, al fotogramma dopo il cambio
      // di densità.
      await waitFor(() => expect(toast.margine()).toBe(barra.offsetHeight))
      window.scrollTo(0, radice.scrollHeight)
      await waitFor(() => {
        expect(inFondo()).toBeLessThan(1)
        const ultima = screen.getByText('Aspirazione trucioli').getBoundingClientRect()
        expect(ultima.bottom).toBeLessThan(barra.getBoundingClientRect().top)
      })
    } finally {
      toast.togli()
      window.scrollTo(0, 0)
      if (prima === null) radice.removeAttribute('data-density')
      else radice.setAttribute('data-density', prima)
    }
  },
}

// Con la barra di salvataggio: sta sopra la navigazione, non la copre.
export const BarraInBassoSalvaProva: Story = {
  name: 'Barra in basso, con la barra di salvataggio, prova',
  tags: ['!dev', '!autodocs'],
  beforeEach: conSogliaMobile,
  args: {
    ...BarraInBasso.args,
    children: (
      <PaginaDiCampo>
        <BarraSalva sporco onAnnulla={() => {}} onSalva={() => {}} />
      </PaginaDiCampo>
    ),
  },
  play: async () => {
    const toast = elencoToast()
    try {
      await waitFor(() => {
        const salva = document.querySelector('[data-slot="barra-salva"]')!.getBoundingClientRect()
        expect(salva.height).toBeGreaterThan(0)
        expect(Math.abs(salva.bottom - barraInBasso()!.getBoundingClientRect().top)).toBeLessThan(1)
        expect(Math.abs(toast.margine() - salva.height - barraInBasso()!.offsetHeight)).toBeLessThan(1)
      })
    } finally {
      toast.togli()
    }
  },
}

// Un'app che non segna nessuna voce, e una alla scrivania: niente barra.
export const SenzaBarraInBassoProva: Story = {
  name: 'Senza barra in basso, prova',
  tags: ['!dev', '!autodocs'],
  beforeEach: conSogliaMobile,
  args: Predefinito.args,
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(canvasElement.querySelector('[data-slot="sidebar-trigger"]')).toBeInTheDocument())
    expect(barraInBasso()).toBeNull()
  },
}
export const BarraInBassoScrivaniaProva: Story = {
  name: 'Barra in basso, scrivania, prova',
  tags: ['!dev', '!autodocs'],
  args: BarraInBasso.args,
  play: async ({ canvasElement }) => {
    await within(canvasElement).findByRole('link', { name: 'Scansiona' })
    expect(barraInBasso()).toBeNull()
  },
}

/**
 * Un nome lungo, scritto tutto in `nome` perché non ha un cognome — una
 * ragione sociale, per esempio. Nel piede della colonna si accorcia con i
 * puntini e non passa sotto l'icona del menu. Quando il cognome c'è, cade lui
 * per primo e il nome resta intero.
 */
export const NomeLungo: Story = {
  name: 'Nome lungo',
  args: {
    ...Predefinito.args,
    utente: {
      nome: 'Costruzioni Meccaniche Valsugana Alta Quota Società Cooperativa',
      email: 'amministrazione@esempio.it',
    },
  },
  play: async ({ canvasElement }) => {
    const grilletto = await waitFor(() => {
      const el = canvasElement.querySelector<HTMLElement>(
        '[data-slot="sidebar-footer"] [data-slot="dropdown-menu-trigger"]'
      )
      expect(el).toBeInTheDocument()
      return el!
    })
    const nome = grilletto.querySelector<HTMLElement>('span.truncate')!
    const icona = grilletto.querySelector<SVGElement>('svg:last-of-type')!
    expect(nome.textContent).toContain('Costruzioni Meccaniche')
    expect(`troncato: ${nome.scrollWidth > nome.clientWidth}`).toBe('troncato: true')
    expect(
      `nome finisce prima dell'icona: ${nome.getBoundingClientRect().right <= icona.getBoundingClientRect().left}`
    ).toBe("nome finisce prima dell'icona: true")
  },
}

const COMMESSE: VoceContesto[] = [
  { id: '2026-114', titolo: '2026-114 — Palazzo Roccabruna', descrizione: 'Trento, via Santa Trinità' },
  { id: '2026-092', titolo: '2026-092 — Scuola media Bolghera', descrizione: 'Trento, via Volta' },
  { id: '2025-233', titolo: '2025-233 — Capannone Pergine lotto B', descrizione: 'Pergine Valsugana' },
]

/** La commessa attiva è dell'app: la scena la tiene per far vedere che cambia. */
function SelettoreCommessa() {
  const [attiva, setAttiva] = useState(COMMESSE[0]!.id)
  const voce = COMMESSE.find((c) => c.id === attiva) ?? COMMESSE[0]!
  return (
    <SelettoreContesto
      etichetta="Commessa attiva"
      // In colonna il solo nome, senza il codice: sulla scrivania al testo
      // restano circa 160px.
      titolo={voce.titolo.split(' — ')[1] ?? voce.titolo}
      icona={HardHatIcon}
      voci={COMMESSE}
      attiva={attiva}
      onCambia={setAttiva}
      etichettaMenu="Commesse aperte"
    />
  )
}

const SEZIONI_STUDIO: SezioneNav[] = [
  {
    titolo: 'Lavoro',
    voci: [
      { titolo: 'Cruscotto', icona: LayoutDashboardIcon, href: '#' },
      { titolo: 'Computo', icona: CalculatorIcon, href: '#', attiva: true },
      { titolo: 'Capitolati', icona: FileTextIcon, href: '#' },
    ],
  },
]

/** Una pagina di Studio, con la sua intestazione: il computo della commessa. */
function ContenutoStudio() {
  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        percorso={[{ titolo: 'Commesse', href: '#' }, { titolo: 'Computo' }]}
        azioni={[{ titolo: 'Nuova voce', icona: PlusIcon, ruolo: 'primaria' }]}
      />
      <Card>
        <CardHeader>
          <CardTitle>Computo metrico estimativo</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          Ogni pagina lavora sulla commessa scelta in colonna: cambiarla lì cambia il contesto di
          tutte, senza tornare a un elenco.
        </CardContent>
      </Card>
    </div>
  )
}

// Il grilletto si cerca dentro la testata della colonna: anche il menu
// dell'utente è un `dropdown-menu-trigger`, e un selettore senza contesto
// aprirebbe quello che capita per primo.
/**
 * Con `contesto`: sotto il marchio, la commessa su cui si lavora in tutte le
 * pagine, col menu per cambiarla aperto. Il menu si apre accanto alla colonna.
 */
export const ConContesto: Story = {
  name: 'Con contesto',
  args: {
    applicazione: 'Studio',
    contesto: <SelettoreCommessa />,
    sezioni: SEZIONI_STUDIO,
    utente: UTENTE,
    azioniUtente: AZIONI_UTENTE,
    children: <ContenutoStudio />,
  },
  play: apriCol(
    '[data-slot="sidebar-header"] [data-slot="dropdown-menu-trigger"]',
    'dropdown-menu-content'
  ),
}

/**
 * La stessa colonna chiusa a icone: il selettore si riduce al quadrato della
 * sua icona, allineato alle voci, e il menu si apre lo stesso.
 */
export const ConContestoChiuso: Story = {
  name: 'Con contesto, chiuso',
  args: { ...ConContesto.args, defaultAperta: false },
}

const SEZIONI_SCHEDA = [
  { value: 'anagrafica', titolo: 'Anagrafica' },
  { value: 'composizione', titolo: 'Composizione' },
  { value: 'documenti', titolo: 'Documenti' },
  { value: 'storico', titolo: 'Storico' },
]

const CAMPI_SCHEDA = [
  ['Codice', 'MB-400-A'],
  ['Nome', 'Membrana armata 4 mm'],
  ['Famiglia', 'Membrane bituminose'],
  ['Sistema', 'Copertura piana'],
  ['Norma', 'UNI EN 13707'],
  ['Spessore', '4 mm'],
  ['Armatura', 'Poliestere non tessuto'],
  ['Finitura superiore', 'Talcata'],
  ['Finitura inferiore', 'Film termofusibile'],
  ['Flessibilità a freddo', '−20 °C'],
  ['Resistenza a trazione', '800 N/50 mm'],
  ['Allungamento a rottura', '45 %'],
  ['Stabilità di forma', '100 °C'],
  ['Reazione al fuoco', 'Classe E'],
  ['Rotoli per bancale', '23'],
  ['Stabilimento', 'Stabilimento nord'],
] as const

function PannelloScheda({ value, titolo }: { value: string; titolo: string }) {
  const lungo = value === 'anagrafica' || value === 'composizione'
  return (
    <Card>
      <CardHeader>
        <CardTitle>{titolo}</CardTitle>
        <CardDescription>
          {lungo ? 'Sedici campi: la scheda è più alta della finestra.' : 'Un pannello corto.'}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {lungo ? (
          <FieldGroup>
            {CAMPI_SCHEDA.map(([etichetta, valore]) => (
              <Field key={etichetta}>
                <FieldLabel htmlFor={`${value}-${etichetta}`}>{etichetta}</FieldLabel>
                <Input id={`${value}-${etichetta}`} defaultValue={valore} />
              </Field>
            ))}
          </FieldGroup>
        ) : (
          <p className="text-sm text-muted-foreground">
            Disegno tecnico, certificato di conformità, scheda di sicurezza.
          </p>
        )}
      </CardContent>
    </Card>
  )
}

/*
 * La scheda di un prodotto con le tab ferme sotto la fascia. Tre pezzi, tutti
 * della pagina e non del guscio:
 *
 * - la fascia delle tab è `sticky top-12`, cioè si ferma sotto quella del
 *   guscio, alta `h-12`; `-mx-4 px-4` la allarga fino ai bordi dell'area del
 *   contenuto, col fondo della pagina, perché ciò che le scorre sotto non si
 *   veda ai lati. `scroll-pt-24` sulla radice del documento è la somma delle
 *   due fasce: un campo raggiunto con Maiusc+Tab si ferma sotto tutte e due;
 * - cambiando tab, se le tab sono già ferme, la finestra torna all'inizio del
 *   pannello. Senza, il pannello nuovo si aprirebbe a metà, con l'inizio
 *   nascosto sotto le fasce. Il salto è immediato: nessuna animazione;
 * - sotto `@md` del contenitore (448px) le quattro tab non stanno più in riga
 *   — ne chiedono 331, 375 in touch — e al loro posto c'è una `Select` che
 *   guida le stesse tab: la ricetta di `Primitive/Tabs › Molte Tab`.
 */
function PaginaSchedaLunga() {
  const [tab, setTab] = useState('anagrafica')
  const radice = useRef<HTMLDivElement>(null)
  const fasciaTab = useRef<HTMLDivElement>(null)

  function cambia(valore: string) {
    const r = radice.current?.getBoundingClientRect()
    const f = fasciaTab.current?.getBoundingClientRect()
    // La fascia delle tab è ferma quando sta più in basso del punto in cui
    // starebbe senza `sticky`, cioè della cima della radice.
    if (r && f && r.top < f.top) window.scrollBy({ top: r.top - f.top, behavior: 'instant' })
    setTab(valore)
  }

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        percorso={[{ titolo: 'Prodotti', href: '#' }, { titolo: 'Membrana armata 4 mm' }]}
        azioni={[{ titolo: 'Modifica', icona: PencilIcon, ruolo: 'secondaria' }]}
      />
      <Tabs
        ref={radice}
        value={tab}
        onValueChange={(v) => cambia(String(v))}
        className="@container/scheda"
      >
        <div
          ref={fasciaTab}
          data-slot="fascia-tab"
          className="sticky top-12 z-10 -mx-4 bg-background px-4 py-2 [html:has(&)]:scroll-pt-24"
        >
          <TabsList aria-label="Sezioni" className="hidden @md/scheda:inline-flex">
            {SEZIONI_SCHEDA.map((t) => (
              <TabsTrigger key={t.value} value={t.value}>
                {t.titolo}
              </TabsTrigger>
            ))}
          </TabsList>
          <Select
            items={SEZIONI_SCHEDA.map((t) => ({ value: t.value, label: t.titolo }))}
            value={tab}
            onValueChange={(v) => cambia(String(v))}
          >
            <SelectTrigger aria-label="Sezione" className="w-full @md/scheda:hidden">
              <span className="text-muted-foreground">Sezione:</span>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {SEZIONI_SCHEDA.map((t) => (
                  <SelectItem key={t.value} value={t.value}>
                    {t.titolo}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>
        {SEZIONI_SCHEDA.map((t) => (
          <TabsContent key={t.value} value={t.value}>
            <PannelloScheda value={t.value} titolo={t.titolo} />
          </TabsContent>
        ))}
      </Tabs>
    </div>
  )
}

/**
 * Una pagina più alta della finestra: la scheda di un prodotto, con quattro
 * tab e sedici campi. Scorrendo, la fascia in alto resta ferma, e sotto di lei
 * si fermano le tab; cambiando tab la pagina torna all'inizio del pannello.
 * Scorre la finestra, quindi PaginaGiù funziona appena aperta la pagina.
 *
 * Le tab ferme sono della pagina, non del guscio: una fascia `sticky top-12`
 * col fondo della pagina, attorno alla `TabsList`. Sul telefono le tab non
 * stanno in riga e al loro posto c'è una `Select` «Sezione: …». Nel codice
 * della scena c'è la ricetta intera.
 */
export const SchedaLunga: Story = {
  name: 'Scheda Lunga',
  args: {
    applicazione: 'Anagrafe',
    sezioni: SEZIONI,
    utente: UTENTE,
    azioniUtente: AZIONI_UTENTE,
    children: <PaginaSchedaLunga />,
  },
}

const DATI_DA_CITARE: VoceSegnaposto[] = [
  { gruppo: 'Famiglia', etichetta: 'Nome', testo: '{{famiglia.nome}}', valore: 'Malta R4' },
  { gruppo: 'Famiglia', etichetta: 'Linea', testo: '{{famiglia.linea}}', valore: 'Ripristino del calcestruzzo' },
  { gruppo: 'Qualifica', etichetta: 'Norma', testo: '{{qualifica.norma}}', valore: 'EN 1504-3' },
  { gruppo: 'Qualifica', etichetta: 'Classe', testo: '{{qualifica.classe}}', valore: 'R4' },
  { gruppo: 'Prodotto', etichetta: 'Nome', testo: '{{prodotto.nome}}', nota: 'Cambia da una variante all’altra.' },
  { gruppo: 'Prodotto', etichetta: 'Codice interno', testo: '{{prodotto.codice}}', nota: 'Cambia da una variante all’altra.' },
  { gruppo: 'Prestazioni', etichetta: 'Resistenza a compressione', testo: '{{prestazione.compressione}}', valore: '≥ 45 N/mm²' },
  { gruppo: 'Prestazioni', etichetta: 'Adesione al supporto', testo: '{{prestazione.adesione}}', valore: '≥ 2,0 N/mm²' },
  { gruppo: 'Prestazioni', etichetta: 'Reazione al fuoco', testo: '{{prestazione.fuoco}}', valore: 'A1' },
  { gruppo: 'Confezione', etichetta: 'Peso del sacco', testo: '{{confezione.peso}}', valore: '25 kg' },
  { gruppo: 'Confezione', etichetta: 'Resa', testo: '{{confezione.resa}}', valore: '18 kg/m²' },
  { gruppo: 'Confezione', etichetta: 'Quantità per bancale', testo: '{{confezione.bancale}}', valore: '48 sacchi' },
]

const FRASE_TESTO =
  '{{famiglia.nome}} è una malta conforme alla {{qualifica.norma}}, classe {{qualifica.classe}}, con reazione al fuoco {{prestazione.fuoco}} e resistenza a compressione {{prestazione.compressione}}. Si applica a mano o a spruzzo su supporti puliti e bagnati a rifiuto, in strati da 10 a 40 mm.'
const TESTO_LUNGO = Array.from({ length: 10 }, () => FRASE_TESTO).join('\n')
const TESTI_SCHEDA = [
  'Descrizione',
  "Destinazione d'uso",
  'Preparazione del supporto',
  'Applicazione',
  'Avvertenze',
  'Voce di capitolato',
]

/*
 * La scheda con sei testi lunghi e l'elenco dei dati da citare. L'elenco sta
 * in `ColonnaLaterale`: la pagina lo dichiara dentro il pannello della tab, e
 * il guscio lo rende accanto al contenuto, sotto la fascia. La pagina non
 * scrive `sticky` né altezze; per chiudere la colonna smette di renderla.
 */
function PaginaConColonna({ chiusa = false }: { chiusa?: boolean }) {
  const [aperta, setAperta] = useState(!chiusa)
  const ultimo = useRef<TestoSegnapostoRef | null>(null)
  const colonna = useRef<HTMLElement>(null)
  // Lo stato dell'elenco lo tiene la pagina: chiusa e riaperta la colonna, o
  // cambiata tab, filtro e ricerca sono dov'erano.
  const [gruppo, setGruppo] = useState<string | null>(null)
  const [ricerca, setRicerca] = useState('')
  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        percorso={[{ titolo: 'Famiglie', href: '#' }, { titolo: 'Malta R4' }]}
        azioni={[
          { titolo: 'Dati da citare', icona: BracesIcon, ruolo: 'secondaria', onClick: () => setAperta(!aperta) },
        ]}
      />
      <Tabs defaultValue="testi">
        <div
          data-slot="fascia-tab"
          className="sticky top-12 z-10 -mx-4 bg-background px-4 py-2 [html:has(&)]:scroll-pt-24"
        >
          <TabsList aria-label="Sezioni">
            <TabsTrigger value="anagrafica">Anagrafica</TabsTrigger>
            <TabsTrigger value="testi">Testi</TabsTrigger>
          </TabsList>
        </div>
        <TabsContent value="anagrafica">
          <PannelloScheda value="anagrafica" titolo="Anagrafica" />
        </TabsContent>
        <TabsContent value="testi">
          <FieldGroup>
            {TESTI_SCHEDA.map((nome, i) => (
              <Field key={nome}>
                <FieldLabel htmlFor={`testo-${i}`}>{nome}</FieldLabel>
                <TestoSegnaposto
                  id={`testo-${i}`}
                  voci={DATI_DA_CITARE}
                  defaultValue={TESTO_LUNGO}
                  onFocus={(campo) => {
                    ultimo.current = campo
                  }}
                />
              </Field>
            ))}
          </FieldGroup>
          {aperta ? (
            <ColonnaLaterale
              id="dati-da-citare"
              ref={colonna}
              etichetta="Dati da citare"
            >
              <div className="flex flex-col gap-0.5">
                <h2 className="text-base font-medium">Dati da citare</h2>
                <p className="text-sm text-muted-foreground">Clicca un dato o trascinalo nel testo.</p>
              </div>
              <TestoSegnapostoElenco
                voci={DATI_DA_CITARE}
                onScegli={(voce) => ultimo.current?.inserisci(voce.testo)}
                gruppo={gruppo}
                onGruppo={setGruppo}
                ricerca={ricerca}
                onRicerca={setRicerca}
                className="flex-1"
              />
            </ColonnaLaterale>
          ) : null}
        </TabsContent>
      </Tabs>
    </div>
  )
}

/**
 * Una scheda con sei testi lunghi e, a destra, l'elenco dei dati da citare.
 * L'elenco sta in `ColonnaLaterale`: scorrendo la pagina resta fermo sotto la
 * fascia, accanto alle tab, alto fino in fondo alla finestra, e i suoi dati
 * scorrono dentro la colonna. Il bottone «Dati da citare» in fascia la toglie
 * e la rimette: tolta, i testi prendono tutta la larghezza.
 *
 * La pagina dichiara la colonna dove le serve, anche dentro il pannello di
 * una tab, e non scrive né `sticky` né altezze: le dà il guscio.
 */
export const ColonnaLateraleScena: Story = {
  name: 'Colonna Laterale',
  args: {
    applicazione: 'Anagrafe',
    sezioni: SEZIONI,
    utente: UTENTE,
    azioniUtente: AZIONI_UTENTE,
    children: <PaginaConColonna />,
  },
}

// La colonna laterale, a pagina scorsa di 1500px: sta sotto la fascia e
// arriva in fondo alla finestra, la ricerca dell'elenco è in vista, le tab le
// stanno accanto e i dati scorrono dentro. Tolta, i testi si allargano.
export const ColonnaLateraleProva: Story = {
  ...ColonnaLateraleScena,
  name: 'Colonna Laterale, prova',
  tags: ['!dev', '!autodocs', 'webkit'],
  play: async ({ canvasElement }) => {
    const px = (n: number) => Math.round(n)
    const colonna = await waitFor(() => {
      const el = canvasElement.querySelector<HTMLElement>('[data-slot="app-shell-colonna"] [data-slot="colonna-laterale"]')
      expect(el).toBeInTheDocument()
      return el as HTMLElement
    })
    const testo = await waitFor(() => {
      const el = canvasElement.querySelector<HTMLElement>('#testo-0')
      expect(el).toBeInTheDocument()
      return el as HTMLElement
    })
    // `id` e gli altri attributi vanno alla radice della colonna.
    expect(colonna.id).toBe('dati-da-citare')
    expect(colonna).toHaveAttribute('aria-label', 'Dati da citare')
    const pagina = document.scrollingElement ?? document.documentElement
    await waitFor(() => expect(`corsa ${pagina.scrollHeight - pagina.clientHeight >= 1500}`).toBe('corsa true'))
    const bottone = () =>
      [...canvasElement.querySelectorAll<HTMLElement>('[data-slot="page-header-bar"] button')].find(
        (b) => b.textContent?.trim() === 'Dati da citare',
      )!
    try {
      window.scrollTo({ top: 1500, behavior: 'instant' })
      const fascia = canvasElement.querySelector<HTMLElement>('[data-slot="page-header-bar"]')!.getBoundingClientRect()
      const c = colonna.getBoundingClientRect()
      expect(`colonna da ${px(c.top)} a ${px(c.bottom)}`).toBe(`colonna da ${px(fascia.bottom)} a ${innerHeight}`)
      const ricerca = colonna.querySelector<HTMLElement>('input[type="search"]')!.getBoundingClientRect()
      expect(`ricerca in vista: ${ricerca.top >= fascia.bottom && ricerca.bottom <= innerHeight}`).toBe(
        'ricerca in vista: true',
      )
      const tab = canvasElement.querySelector<HTMLElement>('[data-slot="fascia-tab"]')!.getBoundingClientRect()
      expect(`tab accanto: ${px(tab.right) <= px(c.left)}, alla stessa altezza: ${px(tab.top) === px(c.top)}`).toBe(
        'tab accanto: true, alla stessa altezza: true',
      )
      // I dati scorrono dentro la colonna, e la pagina non si allunga per loro.
      const ultimo = [...colonna.querySelectorAll<HTMLElement>('button[draggable]')].at(-1)!
      ultimo.scrollIntoView({ block: 'nearest' })
      const u = ultimo.getBoundingClientRect()
      expect(`ultimo dato in vista: ${u.top >= fascia.bottom && px(u.bottom) <= innerHeight}`).toBe(
        'ultimo dato in vista: true',
      )
      expect(`pagina ferma a ${px(window.scrollY)}`).toBe('pagina ferma a 1500')

      // Affiancata non copre niente: trascinando un dato resta dov'è.
      const posto = colonna.parentElement!
      ultimo.dispatchEvent(new DragEvent('dragstart', { bubbles: true, cancelable: true, dataTransfer: new DataTransfer() }))
      await waitFor(() => expect(colonna).toHaveAttribute('data-trascina'))
      expect(getComputedStyle(posto).opacity).toBe('1')
      expect(getComputedStyle(posto).pointerEvents).toBe('auto')
      ultimo.dispatchEvent(new DragEvent('dragend', { bubbles: true }))
      await waitFor(() => expect(colonna).not.toHaveAttribute('data-trascina'))

      // Tolta, i testi prendono il suo posto.
      const stretto = testo.getBoundingClientRect().width
      bottone().click()
      await waitFor(() => expect(colonna).not.toBeInTheDocument())
      // Il posto della colonna è largo quanto lei più il suo filo.
      expect(`testo più largo di ${px(testo.getBoundingClientRect().width - stretto)}`).toBe(
        `testo più largo di ${px(c.width) + 1}`,
      )
    } finally {
      window.scrollTo({ top: 0, behavior: 'instant' })
      if (!canvasElement.querySelector('[data-slot="colonna-laterale"]')) bottone().click()
      await waitFor(() => expect(canvasElement.querySelector('[data-slot="colonna-laterale"]')).toBeInTheDocument())
    }
  },
}

/**
 * Quando al contenuto restano meno di 896px la colonna non lo stringe più:
 * sta nello stesso punto, a destra sotto la fascia e alta fino in fondo, ma
 * sopra il contenuto. La pagina sotto non si scurisce e si usa come prima: si
 * scrive e si scorre. Trascinando un dato la colonna sparisce, così si vede
 * tutto il testo e il punto esatto in cui lasciarlo, e torna al rilascio. Il
 * bottone «Dati da citare» in fascia la toglie e la rimette. Qui il guscio sta in un riquadro
 * stretto, al posto di una finestra stretta: la soglia guarda lo spazio del
 * contenuto.
 */
export const ColonnaLateraleStretta: Story = {
  ...ColonnaLateraleScena,
  name: 'Colonna Laterale, stretta',
  decorators: [
    (Scena) => (
      <div className="max-w-5xl">
        <Scena />
      </div>
    ),
  ],
}

// Sotto soglia, a pagina già scorsa: la colonna si apre tutta in vista, sotto
// la fascia e fino in fondo alla finestra, dentro il guscio; non sposta le
// tab e non stringe i testi. La pagina sotto si usa: un dato trascinato in un
// testo diventa pillola. Lo stato dell'elenco, tenuto dalla pagina, resta.
export const ColonnaLateraleStrettaProva: Story = {
  ...ColonnaLateraleStretta,
  name: 'Colonna Laterale, stretta, prova',
  tags: ['!dev', '!autodocs', 'webkit'],
  args: { ...ColonnaLateraleScena.args, children: <PaginaConColonna chiusa /> },
  play: async ({ canvasElement }) => {
    const px = (n: number) => Math.round(n)
    const bottone = () =>
      [...canvasElement.querySelectorAll<HTMLElement>('[data-slot="page-header-bar"] button')].find(
        (b) => b.textContent?.trim() === 'Dati da citare',
      )!
    const colonna = () => canvasElement.querySelector<HTMLElement>('[data-slot="colonna-laterale"]')
    const tab = () => canvasElement.querySelector<HTMLElement>('[data-slot="fascia-tab"]')!.getBoundingClientRect()
    const testo = await waitFor(() => {
      const el = canvasElement.querySelector<HTMLElement & { editor: { getText: () => string } }>('#testo-0')
      expect(el?.editor).toBeTruthy()
      return el!
    })
    await waitFor(() => expect(bottone()).toBeTruthy())
    expect(colonna()).not.toBeInTheDocument()
    const pagina = document.scrollingElement ?? document.documentElement
    await waitFor(() => expect(`corsa ${pagina.scrollHeight - pagina.clientHeight >= 300}`).toBe('corsa true'))
    try {
      window.scrollTo({ top: 300, behavior: 'instant' })
      const tabPrima = tab()
      const largoPrima = testo.getBoundingClientRect().width
      // Un clic senza spostare il fuoco, come col mouse: il fuoco dato da
      // programma a un bottone della fascia riporta la pagina in cima.
      bottone().click()
      const c = await waitFor(() => {
        const el = colonna()
        expect(el).toBeInTheDocument()
        return el as HTMLElement
      })
      // Tutta in vista: da sotto la fascia al fondo della finestra, e dentro
      // il guscio, col bordo destro su quello della fascia.
      const fascia = canvasElement.querySelector<HTMLElement>('[data-slot="page-header-bar"]')!.getBoundingClientRect()
      const r = c.getBoundingClientRect()
      expect(`colonna da ${px(r.top)} a ${px(r.bottom)}`).toBe(`colonna da ${px(fascia.bottom)} a ${innerHeight}`)
      expect(`bordo destro a ${px(r.right)}`).toBe(`bordo destro a ${px(fascia.right)}`)
      expect(c.id).toBe('dati-da-citare')
      const posto = c.parentElement!
      expect(`larga ${px(posto.getBoundingClientRect().width)}`).toBe('larga 320')
      const titolo = c.querySelector('h2')!.getBoundingClientRect()
      expect(`titolo in vista: ${titolo.top >= fascia.bottom && titolo.bottom <= innerHeight}`).toBe('titolo in vista: true')
      // La fascia resta davanti: sotto il puntatore, sul bottone, c'è il bottone.
      const b = bottone().getBoundingClientRect()
      expect(bottone().contains(document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2))).toBe(true)
      // Le tab non si sono mosse, la pagina è dov'era, i testi larghi uguale.
      expect(`tab a ${px(tab().top)}`).toBe(`tab a ${px(tabPrima.top)}`)
      expect(`pagina ferma a ${px(window.scrollY)}`).toBe('pagina ferma a 300')
      expect(`testo largo ${px(testo.getBoundingClientRect().width)}`).toBe(`testo largo ${px(largoPrima)}`)
      // Più di due dati alla volta.
      const scorre = c.querySelector<HTMLElement>('[data-slot="testo-segnaposto-dati"] .overflow-y-auto')!.getBoundingClientRect()
      const dati = () => [...c.querySelectorAll<HTMLElement>('button[draggable]')]
      const inVista = dati().filter((b) => {
        const d = b.getBoundingClientRect()
        return d.top >= scorre.top && d.bottom <= Math.min(scorre.bottom, innerHeight)
      })
      expect(`dati in vista: ${inVista.length >= 4}`).toBe('dati in vista: true')

      // La colonna sta sopra il testo, non accanto; dove non lo copre, sotto
      // il puntatore c'è il testo, senza niente davanti.
      const t = testo.getBoundingClientRect()
      expect(`sopra il testo: ${r.left < t.right}`).toBe('sopra il testo: true')
      const y = Math.min(t.bottom, innerHeight) - 8
      expect(testo.contains(document.elementFromPoint(t.left + 24, y))).toBe(true)
      expect(c.contains(document.elementFromPoint(r.left + 24, r.top + 24))).toBe(true)

      // Un dato in volo: la colonna si fa da parte, e il punto del testo che
      // copriva è sotto il puntatore. Rilasciato lì, il dato diventa pillola;
      // al rilascio la colonna torna.
      const coperto = [r.left + 40, y] as const
      expect(c.contains(document.elementFromPoint(...coperto))).toBe(true)
      const pilloleDi = () => testo.querySelectorAll('[data-slot="testo-segnaposto-pillola"]').length
      const prima = pilloleDi()
      const carico = new DataTransfer()
      dati()[0].dispatchEvent(new DragEvent('dragstart', { bubbles: true, cancelable: true, dataTransfer: carico }))
      await waitFor(() => expect(getComputedStyle(posto).opacity).toBe('0'))
      expect(getComputedStyle(posto).pointerEvents).toBe('none')
      expect(testo.contains(document.elementFromPoint(...coperto))).toBe(true)
      testo.dispatchEvent(
        new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: carico, clientX: coperto[0], clientY: coperto[1] }),
      )
      await waitFor(() => expect(pilloleDi()).toBe(prima + 1))
      dati()[0].dispatchEvent(new DragEvent('dragend', { bubbles: true, dataTransfer: carico }))
      await waitFor(() => expect(getComputedStyle(posto).opacity).toBe('1'))
      expect(c.contains(document.elementFromPoint(...coperto))).toBe(true)

      // Il filtro resta, tolta e rimessa la colonna.
      await userEvent.type(within(c).getByRole('searchbox'), 'res')
      await waitFor(() => expect(dati()).toHaveLength(2))
      bottone().click()
      await waitFor(() => expect(colonna()).not.toBeInTheDocument())
      bottone().click()
      const riaperta = await waitFor(() => {
        const el = colonna()
        expect(el).toBeInTheDocument()
        return el as HTMLElement
      })
      expect(within(riaperta).getByRole('searchbox')).toHaveValue('res')
      await userEvent.clear(within(riaperta).getByRole('searchbox'))
    } finally {
      window.scrollTo({ top: 0, behavior: 'instant' })
    }
  },
}

// La colonna affiancata è larga uguale nelle due densità: 320px.
export const ColonnaLateraleDensitaProva: Story = {
  ...ColonnaLateraleScena,
  name: 'Colonna Laterale, densità, prova',
  tags: ['!dev', '!autodocs', 'webkit'],
  play: async ({ canvasElement }) => {
    // Il posto della colonna, col suo filo.
    const colonna = await waitFor(() => {
      const el = canvasElement.querySelector<HTMLElement>('[data-slot="app-shell-colonna"]')
      expect(el?.querySelector('[data-slot="colonna-laterale"]')).toBeInTheDocument()
      return el as HTMLElement
    })
    const radice = document.documentElement
    const diPartenza = radice.getAttribute('data-density')
    const larga = () => Math.round(colonna.getBoundingClientRect().width)
    try {
      radice.removeAttribute('data-density')
      await waitFor(() => expect(`normale ${larga()}`).toBe('normale 320'))
      radice.setAttribute('data-density', 'touch')
      // Il bottone cresce: la densità è cambiata davvero.
      const bottone = canvasElement.querySelector<HTMLElement>('[data-slot="page-header-bar"] button')!
      await waitFor(() => expect(bottone.getBoundingClientRect().height).toBeGreaterThan(40))
      expect(`touch ${larga()}`).toBe('touch 320')
    } finally {
      if (diPartenza === null) radice.removeAttribute('data-density')
      else radice.setAttribute('data-density', diPartenza)
    }
  },
}

/*
 * La prova della scheda lunga. Si scorre la finestra di 400px: la fascia del
 * guscio deve stare a 0 (senza la fascia ferma scorreva via, −400) e la fascia
 * delle tab subito sotto, alla sua altezza. Poi si cambia tab: il titolo del
 * pannello nuovo deve vedersi, sotto le due fasce e dentro la finestra — senza
 * il ritorno all'inizio del pannello restava nascosto sopra. Alla fine la
 * finestra torna in cima e la tab alla prima, perché la scansione guardi la
 * scena a riposo.
 */
async function provaSchedaLunga({ canvasElement }: { canvasElement: HTMLElement }) {
  const fascia = () => canvasElement.querySelector<HTMLElement>('[data-slot="page-header-bar"]')
  const fasciaTab = () => canvasElement.querySelector<HTMLElement>('[data-slot="fascia-tab"]')
  const pagina = document.scrollingElement ?? document.documentElement
  await waitFor(() => expect(fascia() && fasciaTab()).toBeTruthy())
  expect(`corsa ${pagina.scrollHeight - pagina.clientHeight >= 400}`).toBe('corsa true')
  const px = (n: number) => Math.round(n)
  const tab = (nome: string) =>
    [...canvasElement.querySelectorAll<HTMLElement>('[role="tab"]')].find(
      (t) => t.textContent?.trim() === nome,
    )!
  try {
    window.scrollTo({ top: 400, behavior: 'instant' })
    const f = fascia()!.getBoundingClientRect()
    expect(`fascia a ${px(f.top)}`).toBe('fascia a 0')
    expect(`tab a ${px(fasciaTab()!.getBoundingClientRect().top)}`).toBe(`tab a ${px(f.bottom)}`)

    // Un clic solo, senza spostare il fuoco: il fuoco dato da programma fa
    // scorrere la pagina da sé fino alla tab, e la prova non misurerebbe più
    // il ritorno all'inizio del pannello ma lo scorrimento del fuoco.
    tab('Composizione').click()
    await waitFor(() => expect(tab('Composizione')).toHaveAttribute('aria-selected', 'true'))
    const pannello = canvasElement.querySelector<HTMLElement>('[role="tabpanel"]:not([hidden])')!
    const titolo = pannello.querySelector<HTMLElement>('[data-slot="card-title"]')!
    const t = titolo.getBoundingClientRect()
    const sotto = px(fasciaTab()!.getBoundingClientRect().bottom)
    expect(`titolo sotto le fasce: ${px(t.top) >= sotto}`).toBe('titolo sotto le fasce: true')
    expect(`titolo nella finestra: ${t.bottom <= innerHeight}`).toBe('titolo nella finestra: true')
  } finally {
    tab('Anagrafica').click()
    window.scrollTo({ top: 0, behavior: 'instant' })
  }
}

// Scena di misura di «Scheda Lunga»: la stessa resa, con la prova. `!dev` la
// toglie dalla barra e da Docs, così la scena qui sopra si apre a riposo; il
// controllo automatico la esegue lo stesso.
export const SchedaLungaProva: Story = {
  ...SchedaLunga,
  name: 'Scheda Lunga, prova',
  tags: ['!dev', '!autodocs'],
  play: provaSchedaLunga,
}
