/**
 * `tassullo-page-header` — l'intestazione di pagina, e l'unica forma che ne
 * esiste in tutte le app Tassullo.
 *
 * Non è una barra che si mette *dentro* la pagina: è **la fascia in alto del
 * guscio**, che il guscio disegna e la pagina riempie. Percorso a sinistra,
 * azioni a destra, nessun titolo visibile.
 *
 * ── Perché non c'è un `<h1>` che si vede ────────────────────────────────
 *
 * Perché il nome della pagina comparirebbe **tre volte in 80px**: voce attiva
 * in colonna, ultimo livello del percorso, titolo. Deciso da Francesco il
 * 2026-09-10 guardando la story di M3.1 accanto a `dashboard-01` di shadcn,
 * che un titolo di pagina non ce l'ha. Tolto, ogni pagina guadagna ~50px di
 * altezza utile — che a 375px non sono pochi. È uno **scostamento dichiarato**
 * dal criterio di `PIANO.md` §M3.2, che diceva «titolo + breadcrumb + slot
 * azioni»: il titolo resta, ma **solo per chi non vede lo schermo**, come `h1`
 * in `sr-only` ricavato dall'ultimo livello del percorso. Zero pixel, e la
 * pagina non resta senza intestazione nell'albero dei documenti.
 *
 * ── Il problema che questo blocco esiste per risolvere ──────────────────
 *
 * `<AppShell>` si monta **una volta sola**, attorno all'`<Outlet />`. La
 * fascia è dentro il guscio, ma ciò che ci va — percorso e azioni — è della
 * **pagina**, che sta molte righe più in basso e a cui il guscio non può
 * passare prop. shadcn il problema non ce l'ha perché i suoi blocchi rendono
 * il guscio intero dentro ogni pagina; noi no, e rimontare il guscio a ogni
 * cambio di rotta vorrebbe dire perdere lo stato della colonna a ogni clic.
 *
 * La pagina quindi **dichiara**:
 *
 * ```tsx
 * export function Prodotti() {
 *   return (
 *     <>
 *       <PageHeader
 *         percorso={[{ titolo: "Prodotti", href: "/prodotti" }, { titolo: "Famiglie" }]}
 *         azioni={[{ titolo: "Nuovo prodotto", icona: PlusIcon, ruolo: "primaria", onClick: apri }]}
 *       />
 *       <TabellaFamiglie />
 *     </>
 *   )
 * }
 * ```
 *
 * ── Un portale, e non uno stato condiviso ───────────────────────────────
 *
 * `PageHeader` non rende niente dove sta scritto: rende **dentro la fascia**,
 * con `createPortal`. La strada alternativa — un contesto con dentro uno stato
 * che la pagina aggiorna in un `useEffect` — ha due difetti, e il primo è
 * quello che `CLAUDE.md` elenca fra le trappole che costano riscritture: le
 * dipendenze di quell'effetto sarebbero `percorso` e `azioni`, cioè **array
 * scritti inline** dalla pagina, nuovi a ogni render. L'effetto riparte, chiama
 * `setState`, il render riparte, e React **non interrompe il ciclo e non stampa
 * niente**. Il secondo difetto è più insidioso: lo stato conserverebbe gli
 * `onClick` catturati al momento dell'effetto, quindi un gestore che legge una
 * variabile di stato della pagina leggerebbe il valore di un render fa.
 *
 * Col portale non c'è nessun effetto e nessuna copia: il contenuto è renderizzato
 * **dall'albero della pagina** — quindi vede il router, le traduzioni, tutto — e
 * finisce nel DOM della fascia, che è dove serve che stia per l'ordine di
 * tabulazione.
 *
 * ── Perché le soglie sono `@container` e non `md:`/`lg:` ────────────────
 *
 * Perché ciò che decide se le azioni ci stano non è la larghezza dello schermo
 * ma **la larghezza della fascia**, e le due non vanno d'accordo: sotto i 768px
 * la colonna esce dal DOM, quindi passando da 767 a 768 lo schermo si allarga
 * di 1px e la fascia si **restringe** di 255 (di 383 in densità touch). Una
 * regola sulla viewport deve inseguire quella discontinuità, e in M3.1 lo
 * faceva ramificandosi per densità — con una trappola di specificità dentro
 * (`in-data-[density=touch]:` genera `:where()`, che pesa **zero** e perdeva
 * contro `md:block`). Sulla larghezza della fascia la discontinuità non esiste:
 * una soglia sola, nessuna ramificazione, e la regola vale identica dentro il
 * guscio, fuori dal guscio e a qualunque densità.
 */
import { createPortal } from "react-dom"
import {
  createContext,
  Fragment,
  useContext,
  useEffect,
  useLayoutEffect,
  useState,
  type ComponentType,
  type ReactElement,
  type ReactNode,
} from "react"
import { EllipsisVerticalIcon } from "lucide-react"

import { cn } from "cn"
import {
  Breadcrumb,
  BreadcrumbEllipsis,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/registry/tassullo/ui/breadcrumb"
import { Button, buttonVariants } from "@/registry/tassullo/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/registry/tassullo/ui/dropdown-menu"
import { Separator } from "@/registry/tassullo/ui/separator"

/** Un'icona Lucide, o qualunque componente che accetti una `className`. */
type Icona = ComponentType<{ className?: string }>

// Su `titolo`:
//
// `ReactNode` e non `string`: sull'**ultimo** livello — il nome della pagina
// — ci sta accanto il contatore che Officina scrive in Triage, Ricambi e
// Piani, «Segnalazioni da smistare · 4». Le due strade erano «il numero va
// fra le azioni» e questa: vince questa, perché il numero appartiene al
// nome della pagina e non ai comandi — un'azione è qualcosa che si clicca.
// A chi passa una stringa non toglie niente.
//
// Il contatore si scrive in un **`Badge variant="secondary"`**. Non in testo attenuato: misurato, `--muted-foreground` è
// *esattamente* il colore di «Officina» e del separatore `›`, quindi il
// numero si stacca dal nome della pagina ma prende il tono dei livelli che
// lo precedono — e si legge come un altro livello invece che come «quanti ce
// ne sono». `secondary` e non il pieno del brand: il badge dice *quanti*,
// non *quanto è grave*, e non deve competere con l'azione primaria della
// fascia. `tabular-nums`, perché il numero cambia sotto gli occhi.
/**
 * Un livello del percorso. **L'ultimo è la pagina corrente** e non è un
 * collegamento: non lo si dichiara, lo si deduce dalla posizione.
 */
export type LivelloPercorso = {
  /**
   * Il nome del livello. `ReactNode` e non solo testo: sull'ultimo livello — il
   * nome della pagina — può stare accanto un contatore, «Segnalazioni da
   * smistare · 4». Il contatore si scrive in un `Badge variant="secondary"`
   * con `tabular-nums`: dice quanti sono, e non deve competere con l'azione
   * primaria né confondersi coi livelli del percorso.
   */
  titolo: ReactNode
  href?: string
  /** L'elemento che rende il collegamento — tipicamente il `<Link>` del router. */
  render?: ReactElement
}

/**
 * Un'azione di pagina, **dichiarata e non già disegnata**.
 *
 * L'intestazione deve poter rendere la stessa azione in due forme — bottone
 * intero quando c'è posto, riga di menu quando non c'è — e per farlo
 * deve sapere *cosa* è un'azione, non riceverla già fatta. Con del JSX opaco
 * l'unica strada sarebbe disegnarlo due volte, cioè dei bottoni dentro le righe
 * di un menu: markup sbagliato, e ogni azione annunciata due volte.
 *
 * Si dichiara il **ruolo**, non il colore: è la grammatica delle azioni, e il
 * colore viene dietro. **Una sola `primaria` per pagina** — due bottoni
 * arancioni nella stessa intestazione non sono due azioni importanti, sono zero.
 *
 * `icona` non è facoltativa per vezzo: quando non c'è posto l'azione
 * diventa una riga di menu, e una riga senza icona dentro un elenco che ne ha
 * resta disallineata.
 */
export type AzionePagina = {
  titolo: string
  icona: Icona
  /** Il ruolo, non il colore. Una sola `primaria` per pagina. */
  ruolo?: "primaria" | "secondaria" | "distruttiva"
  onClick?: () => void
  href?: string
  disabilitata?: boolean
}

const VARIANTE = {
  primaria: "default",
  secondaria: "outline",
  distruttiva: "destructive",
} as const

/**
 * Il nodo della fascia in cui la pagina rende, e il conto di quante pagine ci
 * stanno rendendo dentro.
 *
 * Il nodo è uno **stato** e non una `ref`, perché il portale deve rifare il
 * render quando la fascia si monta: una `ref` cambia in silenzio e nessuno se
 * ne accorge. Il *setter* di `useState` è una funzione di identità stabile,
 * quindi si passa direttamente come `ref` di callback senza `useCallback` e
 * senza rischio di cicli.
 */
const AncoraCtx = createContext<HTMLElement | null>(null)
const SetAncoraCtx = createContext<((n: HTMLElement | null) => void) | null>(
  null,
)

/**
 * Il contesto della fascia. Lo monta il guscio, una volta sola, attorno a tutto
 * — colonna, fascia e contenuto — perché la pagina che dichiara sta dentro il
 * contenuto e l'ancora sta dentro la fascia.
 */
export function IntestazioneProvider({ children }: { children: ReactNode }) {
  const [nodo, setNodo] = useState<HTMLElement | null>(null)
  return (
    <SetAncoraCtx.Provider value={setNodo}>
      <AncoraCtx.Provider value={nodo}>{children}</AncoraCtx.Provider>
    </SetAncoraCtx.Provider>
  )
}

// La fascia in alto: il grilletto della colonna e, accanto, il posto in cui la
// pagina rende la propria intestazione.
//
// **`@container/fascia` è la riga che rende le soglie sensate**: da qui in giù
// `@md/fascia:` guarda la larghezza di questa barra, non
// quella dello schermo. Attenzione a quale larghezza: una container query
// `inline-size` misura il **riquadro di contenuto**, cioè al netto del `px-4` —
// che segue la densità, 32px in tutto in normale e 48 in touch. È una
// differenza che si nota solo misurando, e sposta ogni soglia di quel tanto.
//
// `overflow-hidden` più `whitespace-nowrap` su tutta la discendenza sono la
// garanzia che il guscio deve dare: **la fascia è una riga sola, sempre**.
// L'altezza è fissa (`h-12`), quindi una seconda riga non alzerebbe la barra —
// le uscirebbe fuori (misurato a 375px in touch, con una sola azione: il
// numero delle azioni non c'entra). Dove tagliare lo decide
// invece il contenuto, e per il percorso lo decide `Percorso` qui sotto.
/**
 * La fascia in alto: il grilletto della colonna e, accanto, il posto in cui
 * la pagina rende la sua intestazione. È sempre una riga sola, alta `h-12`:
 * ciò che non ci sta si tronca o si ripiega in un menu, e le soglie guardano
 * la larghezza della fascia, non quella della finestra.
 */
export function FasciaIntestazione({
  grilletto,
  className,
}: {
  /** Il grilletto della colonna. Nel guscio è `<SidebarTrigger />`. */
  grilletto?: ReactNode
  className?: string
}) {
  const setNodo = useContext(SetAncoraCtx)
  return (
    <header
      data-slot="page-header-bar"
      className={cn(
        "@container/fascia flex h-12 shrink-0 items-center gap-2 border-b px-4",
        className,
      )}
    >
      {grilletto ? (
        <>
          {grilletto}
          {/*
           * Il filo verticale fra il grilletto e il contenuto. Sta **qui** e non
           * in `PageHeader`, dove pure era nato: è il divisorio fra ciò che è
           * del guscio e ciò che è della pagina, quindi lo possiede il guscio —
           * e senza grilletto non c'è niente da dividere, mentre in `PageHeader`
           * finiva come un trattino appoggiato al bordo sinistro. `Separator` in
           * verticale si stira su tutta l'altezza del genitore, e qui ne serve
           * un pezzo alto quanto il testo: è la forma di `sidebar-07`.
           */}
          <Separator
            orientation="vertical"
            className="shrink-0 data-vertical:h-4 data-vertical:self-auto"
          />
        </>
      ) : null}
      <div
        data-slot="page-header-slot"
        ref={setNodo ?? undefined}
        className="flex min-w-0 flex-1 items-center gap-2 overflow-hidden [&_*]:whitespace-nowrap"
      />
    </header>
  )
}

/**
 * Il percorso.
 *
 * **I livelli intermedi spariscono quando la fascia si stringe**, ed è il
 * pattern di `sidebar-07`. Restano il primo — che è la sezione — e l'ultimo,
 * che è la pagina; al posto di quelli tolti compaiono i **puntini di
 * sospensione**, così non si perde l'informazione che il percorso era più
 * lungo. Sopra la soglia il percorso è intero e i puntini spariscono: le due
 * forme stanno entrambe nel DOM, quella spenta con `hidden` — cioè
 * `display: none`, quindi fuori anche dall'albero di accessibilità.
 *
 * **`truncate` sta sull'ultimo livello**, non sul percorso intero: è il nome
 * della pagina, cioè la parte che si vuole leggere anche tagliata. Sul percorso
 * intero darebbe i puntini in fondo alla riga, che è il posto in cui non
 * servono a niente.
 *
 * `@md/fascia` (448px) è la larghezza sotto la quale gli intermedi non ci
 * stanno più, e si misura **sulla fascia** e non sullo schermo. Misurato in
 * Chromium sullo Storybook costruito, larghezza utile della fascia (al netto
 * del `px-4`): 1152 a 1440×normale, 1008 a 1440×touch, 736 a 1024×normale, 592
 * a 1024×touch, 480 a 768×normale, 336 a 768×touch, **343 e 327** nelle due
 * celle da 375px, cioè la larghezza del contenuto vista nella fascia.
 *
 * Una soglia sola copre le otto celle, dove una regola sulla finestra
 * dovrebbe ramificarsi per densità.
 *
 * Sopra la soglia gli intermedi si raccolgono nei puntini anche quando il
 * percorso **non ci sta intero** accanto alle azioni: la soglia da sola non sa
 * quanti bottoni ci sono né quanto sono lunghi i nomi, e il nome della pagina,
 * che è il solo a stringersi, sparirebbe.
 */
function Collegamento({ l }: { l: LivelloPercorso }) {
  return (
    <BreadcrumbLink render={l.render} href={l.render ? undefined : l.href}>
      {l.titolo}
    </BreadcrumbLink>
  )
}

function Percorso({ livelli, ripiegato }: { livelli: LivelloPercorso[]; ripiegato: boolean }) {
  const ultimo = livelli[livelli.length - 1]!
  const primo = livelli.length > 1 ? livelli[0]! : undefined
  const intermedi = livelli.slice(1, -1)

  return (
    <Breadcrumb
      data-ripiegato={ripiegato ? "" : undefined}
      className="group/percorso min-w-0 flex-1"
    >
      <BreadcrumbList className="flex-nowrap">
        {primo ? (
          <>
            <BreadcrumbItem className="shrink-0">
              <Collegamento l={primo} />
            </BreadcrumbItem>
            <BreadcrumbSeparator className="shrink-0" />
          </>
        ) : null}

        {intermedi.length > 0 ? (
          <>
            <BreadcrumbItem className="shrink-0 @md/fascia:hidden group-data-ripiegato/percorso:inline-flex">
              {/*
               * **I livelli nascosti restano raggiungibili.** Il `…` non è un
               * segnaposto: è il grilletto di un menu che contiene i livelli
               * che non ci stanno. È la forma che shadcn documenta come
               * «Breadcrumb with Dropdown», e senza di essa il percorso a
               * schermo stretto non *collassa* — **perde** dei livelli, che su
               * un telefono sono esattamente quelli che servono per risalire.
               *
               * `BreadcrumbEllipsis` è `aria-hidden`, quindi il nome
               * accessibile del bottone non può venire da lì: sta nell'`sr-only`
               * accanto, come nell'esempio di shadcn.
               */}
              <DropdownMenu>
                <DropdownMenuTrigger
                  render={<Button variant="ghost" size="icon" className="-mx-1" />}
                >
                  <BreadcrumbEllipsis />
                  <span className="sr-only">Mostra i livelli nascosti</span>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" sideOffset={4}>
                  {intermedi.map((l, i) => (
                    <DropdownMenuItem
                      key={`livello-${i}`}
                      render={l.render ?? (l.href ? <a href={l.href} /> : undefined)}
                    >
                      {l.titolo}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            </BreadcrumbItem>
            <BreadcrumbSeparator className="shrink-0 @md/fascia:hidden group-data-ripiegato/percorso:flex" />
            {intermedi.map((l, i) => (
              <Fragment key={`livello-${i}`}>
                <BreadcrumbItem className="hidden shrink-0 @md/fascia:inline-flex group-data-ripiegato/percorso:hidden">
                  <Collegamento l={l} />
                </BreadcrumbItem>
                <BreadcrumbSeparator className="hidden shrink-0 @md/fascia:flex group-data-ripiegato/percorso:hidden" />
              </Fragment>
            ))}
          </>
        ) : null}

        <BreadcrumbItem className="min-w-0">
          <BreadcrumbPage className="truncate">{ultimo.titolo}</BreadcrumbPage>
        </BreadcrumbItem>
      </BreadcrumbList>
    </Breadcrumb>
  )
}

/** Sotto questa larghezza utile della fascia (`@md`, 28rem) le azioni stanno tutte nel menu. */
const FASCIA_STRETTA = 448

/** La larghezza sotto la quale il nome della pagina non scende finché ci sono bottoni da togliere. */
const NOME_MINIMO = 160

/**
 * Le larghezze che il percorso chiede: `intero`, con tutti i livelli e il nome
 * della pagina per esteso; `minimo`, con gli intermedi nei puntini e il nome
 * troncato a `NOME_MINIMO`.
 *
 * Si misurano le due forme a turno, con il percorso lasciato libero di
 * allargarsi, e poi si rimette tutto com'era: così l'esito non dipende da come
 * il percorso si presenta adesso, e stringendo o allargando la fascia si
 * arriva alla stessa forma.
 */
function misuraPercorso(nav: HTMLElement): { intero: number; minimo: number } {
  const pagina = nav.querySelector('[data-slot="breadcrumb-page"]')
  if (!pagina) return { intero: 0, minimo: 0 }

  const ripiegato = nav.hasAttribute("data-ripiegato")
  const flex = nav.style.flex
  nav.style.flex = "0 0 max-content"
  nav.removeAttribute("data-ripiegato")
  const intero = nav.getBoundingClientRect().width
  nav.setAttribute("data-ripiegato", "")
  const nome = pagina.getBoundingClientRect().width
  const minimo = nav.getBoundingClientRect().width - Math.max(0, nome - NOME_MINIMO)
  if (!ripiegato) nav.removeAttribute("data-ripiegato")
  nav.style.flex = flex
  return { intero, minimo }
}

/**
 * Come si dispone la fascia: gli indici delle azioni che vanno nel menu «⋮», e
 * se i livelli intermedi del percorso si raccolgono nei puntini.
 *
 * Le due cose si decidono **insieme**, dalle stesse misure. Decise ognuna per
 * conto suo, il percorso guarderebbe il posto che i bottoni occupavano prima, e
 * si correggerebbe un fotogramma dopo.
 *
 * Le azioni escono dalla fascia **una alla volta, dall'ultima dell'elenco alla
 * prima**; la primaria esce dopo tutte le altre, dovunque sia scritta. Al
 * percorso resta la larghezza che gli serve, fino a metà dello spazio: un nome
 * di pagina più lungo si tronca, o svuoterebbe la fascia delle azioni. La metà
 * si supera solo se non basta al nome della pagina per restare leggibile.
 */
function disponi(
  ancora: HTMLElement,
  contenuto: HTMLElement,
  azioni: AzionePagina[],
): { menu: number[]; ripiegato: boolean } {
  const nav = contenuto.querySelector<HTMLElement>('[data-slot="breadcrumb"]')
  const riga = contenuto.querySelector<HTMLElement>('[data-slot="page-header-azioni"]')
  const { intero, minimo } = nav ? misuraPercorso(nav) : { intero: 0, minimo: 0 }
  const posto = ancora.clientWidth
  // Mezzo pixel di tolleranza: `clientWidth` è arrotondata, le altre no.
  const esito = (menu: number[], occupato: number) => ({ menu, ripiegato: intero > posto - occupato + 0.5 })
  if (!riga) return esito([], 0)

  const larghezze = [...riga.children].map((c) => c.getBoundingClientRect().width)
  const spazio = parseFloat(getComputedStyle(riga).columnGap) || 0
  const menu = (larghezze[azioni.length] ?? 0) + spazio
  const tutte = azioni.map((_, i) => i)

  const fascia = ancora.closest('[data-slot="page-header-bar"]') ?? ancora
  const stileFascia = getComputedStyle(fascia)
  const utile =
    fascia.clientWidth - parseFloat(stileFascia.paddingLeft) - parseFloat(stileFascia.paddingRight)
  // `!(… >= …)`: senza un layout, come in un test con jsdom, le misure non sono numeri.
  if (!(utile >= FASCIA_STRETTA)) return esito(tutte, menu)

  const percorso = Math.min(intero, Math.max(posto / 2, minimo))
  const uscita = [
    ...tutte.filter((i) => azioni[i]!.ruolo !== "primaria").reverse(),
    ...tutte.filter((i) => azioni[i]!.ruolo === "primaria").reverse(),
  ]
  for (let n = 0; n < uscita.length; n++) {
    const occupato =
      uscita.slice(n).reduce((somma, i) => somma + larghezze[i]! + spazio, 0) + (n > 0 ? menu : 0)
    if (percorso + occupato <= posto) {
      return esito(
        uscita.slice(0, n).sort((x, y) => x - y),
        occupato,
      )
    }
  }
  return esito(tutte, menu)
}

/**
 * Le azioni: bottoni finché c'è posto, le altre nel menu «⋮».
 *
 * Decide lo **spazio misurato** — quello della fascia, dei bottoni e del
 * percorso — e non una soglia: due azioni corte ci stanno dove quattro lunghe
 * coprirebbero il nome della pagina. Sotto `@md` (448px) vanno tutte nel menu:
 * sul telefono un bottone con l'etichetta per esteso toglierebbe il posto al
 * nome della pagina.
 *
 * Ogni bottone sta **sempre nel DOM**, anche quando la sua azione è nel menu:
 * lì è `invisible` e fuori dal flusso. Così la sua larghezza si può sempre
 * misurare, e `visibility: hidden` lo toglie dalla tastiera e dall'albero di
 * accessibilità: nessuna azione viene annunciata due volte.
 *
 * **Taglia normale, non `sm`**: `sm` in densità touch fa 42px, cioè sotto i 44
 * di WCAG e sotto i 48 di un bottone in cantiere. La normale
 * fa 32px in normale e 48 in touch.
 *
 * **Un'azione con `href` è un collegamento, non un `Button`**: nella fascia
 * un `<a>` con le classi di `buttonVariants`, nel menu una voce resa come
 * `<a>`. `Button` è un bottone, e col `render` di un
 * `<a>` metterebbe `type="button"` sul collegamento. Disabilitata, torna un
 * `Button` spento: un collegamento non ha uno stato disabilitato.
 */
function Azioni({ azioni, indici }: { azioni: AzionePagina[]; indici: number[] }) {
  if (azioni.length === 0) return null
  const nelMenu = azioni.filter((_, i) => indici.includes(i))
  // `transition-none`: il bottone anima ogni proprietà, `visibility` compresa, e
  // resterebbe in vista sopra gli altri per la durata dell'animazione.
  const nascosta = "invisible absolute top-0 right-0 transition-none"
  return (
    <div
      data-slot="page-header-azioni"
      className="relative ml-auto flex shrink-0 items-center gap-2"
    >
      {azioni.map((a, i) =>
        a.href && !a.disabilitata ? (
          <a
            key={a.titolo}
            href={a.href}
            onClick={a.onClick}
            className={cn(
              buttonVariants({ variant: VARIANTE[a.ruolo ?? "secondaria"] }),
              indici.includes(i) && nascosta,
            )}
          >
            <a.icona />
            {a.titolo}
          </a>
        ) : (
          <Button
            key={a.titolo}
            variant={VARIANTE[a.ruolo ?? "secondaria"]}
            disabled={a.disabilitata}
            onClick={a.onClick}
            className={cn(indici.includes(i) && nascosta)}
          >
            <a.icona />
            {a.titolo}
          </Button>
        ),
      )}
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              variant="ghost"
              size="icon"
              aria-label="Altre azioni"
              className={cn(nelMenu.length === 0 && nascosta)}
            >
              <EllipsisVerticalIcon />
            </Button>
          }
        />
        <DropdownMenuContent align="end" sideOffset={4} className="w-56">
          {nelMenu.map((a) => (
            /*
             * `variant="destructive"` e non `className="text-destructive"`:
             * `--destructive` è l'arancione-rosso dei *fondi*, e come testo
             * su un menu scuro dà **3.52:1**. La
             * variante del componente usa `destructive-subtle-foreground`,
             * che è il rosso *leggibile*. Stessa coppia di trappole di
             * `--primary`/`--accent-ink`: il colore del fondo non è il colore
             * del testo.
             */
            <DropdownMenuItem
              key={a.titolo}
              disabled={a.disabilitata}
              onClick={a.onClick}
              variant={a.ruolo === "distruttiva" ? "destructive" : "default"}
              {...(a.href && !a.disabilitata ? { render: <a href={a.href} /> } : {})}
            >
              <a.icona />
              {a.titolo}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}

/** Ciò che la pagina rende nella fascia: il titolo nascosto, il percorso, le azioni. */
function Contenuto({
  percorso,
  azioni,
  nome,
  ancora,
}: {
  percorso: LivelloPercorso[]
  azioni: AzionePagina[]
  nome: ReactNode
  ancora: HTMLElement
}) {
  const [contenuto, setContenuto] = useState<HTMLElement | null>(null)
  // Gli indici come testo: valori primitivi, che React confronta da sé e che
  // non fanno ripartire il render quando la misura dà lo stesso esito.
  const [menu, setMenu] = useState("")
  const [ripiegato, setRipiegato] = useState(false)

  // A ogni render: un titolo, un'azione o un livello del percorso possono
  // essere cambiati. Prima che il browser dipinga, quindi senza sfarfallio.
  useLayoutEffect(() => {
    if (!contenuto) return
    const misura = () => {
      const esito = disponi(ancora, contenuto, azioni)
      setMenu(esito.menu.join())
      setRipiegato(esito.ripiegato)
    }
    misura()
    if (typeof ResizeObserver === "undefined") return
    // La fascia che si stringe, la densità e il carattere che cambiano le
    // larghezze: dei bottoni, e dei livelli del percorso quando non ce ne sono.
    const osservatore = new ResizeObserver(misura)
    osservatore.observe(ancora)
    for (const e of contenuto.querySelectorAll(
      '[data-slot="page-header-azioni"] > *, [data-slot="breadcrumb-item"]',
    )) {
      osservatore.observe(e)
    }
    return () => osservatore.disconnect()
  })

  return (
    /*
     * `contents` non è un riquadro: il `div` sparisce dal layout e i figli
     * restano figli diretti della fascia, cioè elementi flex come se il
     * contenitore non ci fosse. Serve solo a dare un nome nel DOM a ciò che una
     * pagina ha dichiarato — e a poterlo contare.
     */
    <div ref={setContenuto} data-slot="page-header-content" className="contents">
      {nome ? <h1 className="sr-only">{nome}</h1> : null}
      {percorso.length > 0 ? <Percorso livelli={percorso} ripiegato={ripiegato} /> : null}
      <Azioni azioni={azioni} indici={menu === "" ? [] : menu.split(",").map(Number)} />
    </div>
  )
}

export type PageHeaderProps = {
  /** Il percorso, dal livello più alto alla pagina corrente. L'ultimo non è un collegamento. */
  percorso?: LivelloPercorso[]
  /**
   * Le azioni della pagina, dalla più alla meno usata. Una sola `primaria`.
   * Quando non ci stanno tutte vanno nel menu «⋮» una alla volta, dall'ultima
   * dell'elenco; la primaria per ultima.
   */
  azioni?: AzionePagina[]
  /**
   * Il titolo per chi non vede lo schermo. **Non si vede**: è un `h1` in
   * `sr-only`. Se non si passa, è l'ultimo livello del percorso — che è la
   * stessa cosa scritta una volta invece che due. Resta una `string` anche da
   * quando `LivelloPercorso.titolo` è un `ReactNode`: qui serve un nome, e un
   * nome è testo.
   */
  titolo?: string
}

/**
 * L'intestazione della pagina corrente. **Si rende dentro la pagina e compare
 * nella fascia**: non occupa spazio dove sta scritta.
 *
 * ```tsx
 * <PageHeader percorso={[{ titolo: "Prodotti", href: "/prodotti" }, { titolo: "Famiglie" }]} />
 * ```
 *
 * Fuori da un `IntestazioneProvider` — cioè fuori dal guscio — non rende
 * niente e non lancia: una pagina montata da sola in un test o in una story
 * deve poter funzionare senza tirarsi dietro il guscio intero.
 */
export function PageHeader({
  percorso = [],
  azioni = [],
  titolo,
}: PageHeaderProps) {
  const nodo = useContext(AncoraCtx)

  /*
   * Due intestazioni montate insieme — due rotte annidate che la dichiarano
   * entrambe — renderebbero **tutte e due** nella fascia, una accanto
   * all'altra. È un difetto muto: nessun errore, solo un percorso doppio.
   *
   * Il conto si fa **contando i nodi che ci sono già nella fascia**, e non
   * tenendo un contatore da qualche parte: un contatore o sta in un contesto —
   * e un contesto che si muta non è un contesto, è una variabile globale
   * travestita, che React non sa essere cambiata — o sta in una `ref` letta
   * durante il render. Il DOM il conto ce l'ha già.
   *
   * La dipendenza è un solo riferimento stabile, quindi l'effetto scatta a
   * montaggio e smontaggio e basta: nessun valore nuovo a ogni render fra
   * le dipendenze.
   */
  useEffect(() => {
    // `import.meta.env.DEV` e non `process.env.NODE_ENV`: `process` non
    // esiste in un'app Vite appena creata, e il typecheck dell'app si
    // fermerebbe su «Cannot find name 'process'» benché a runtime funzioni.
    if (!nodo || !import.meta.env.DEV) return
    const n = nodo.querySelectorAll('[data-slot="page-header-content"]').length
    if (n > 1) {
      console.warn(
        `[page-header] ${n} <PageHeader> montati insieme: la fascia li renderà tutti. ` +
          "Ne dichiara una sola la pagina più interna.",
      )
    }
  }, [nodo])

  if (!nodo) return null

  const nome = titolo ?? percorso[percorso.length - 1]?.titolo
  return createPortal(<Contenuto percorso={percorso} azioni={azioni} nome={nome} ancora={nodo} />, nodo)
}
