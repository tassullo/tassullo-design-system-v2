/**
 * `tassullo-app-shell` — il guscio di ogni applicazione Tassullo.
 *
 * Sostituisce `Sidebar.tsx` + `Sidebar.css` di Anagrafe (190 righe di CSS di
 * pagina) e, con esse, il fatto che ogni app si riscriva il proprio guscio.
 * Qui dentro stanno **le sei correzioni misurate in M2.5**, che chi copiasse a
 * mano il blocco `sidebar-07` di shadcn si porterebbe dietro come difetti:
 *
 * 1. il `TooltipProvider` alla radice — senza, a colonna chiusa le voci sono
 *    icone mute e nessun errore lo dice;
 * 2. il tooltip **non passato affatto** sotto la soglia mobile — la radice
 *    resta montata comunque, si apre col fuoco e si prende il primo `Esc`, che
 *    su un telefono è il tasto che sembra rotto;
 * 3. `justify-center` sui bottoni `size="lg"` nel rail — il loro
 *    `group-data-[collapsible=icon]:p-0!` annulla il padding e lasciava il
 *    marchio 6px fuori asse rispetto alle icone delle voci;
 * 4. il blocco di testo spento con `group-data-[collapsible=icon]:hidden` —
 *    `truncate` e `flex-1` non bastano, restano 8px di riquadro e nel rail si
 *    vedeva la prima lettera del nome accanto al marchio;
 * 5. l'`aria-label` esplicito su testata e piede — nascondere l'etichetta
 *    toglie anche il nome accessibile, e il tooltip non è un nome;
 * 6. il menù utente che si apre **in basso** sul telefono — `side="right"`
 *    fisso lo fa uscire dallo schermo da una colonna di 256px dentro 375.
 *
 * Più una settima: a colonna chiusa l'icona di una sezione richiudibile apre,
 * passandoci sopra, un menu a destra con le sue voci, scuro come la colonna
 * (vedi `SezioneRichiudibile`).
 *
 * ── Cosa NON c'è, e perché ───────────────────────────────────────────────
 *
 * **Il `SidebarRail`.** È la striscia invisibile a cavallo del bordo destro che
 * apre e chiude la colonna. Non è montato, ed è una scelta di composizione —
 * nessuna divergenza dal componente, che resta esportato da `sidebar.tsx` per
 * chi lo volesse. Tre misure, tutte da M2.5: è **ridondante** (il grilletto in
 * barra resta visibile a colonna chiusa e `Ctrl`/`Cmd`+`B` funziona sempre),
 * è **irraggiungibile da tastiera** (`tabIndex={-1}`), e **mente sul cursore**
 * — mostra `w-resize`, cioè promette un ridimensionamento che non esiste. È il
 * solo dei tre modi di aprire la colonna che ha tutti e tre i difetti.
 *
 * **Il contenuto della fascia.** Il guscio disegna la fascia — grilletto,
 * altezza, la garanzia che resti una riga sola — ma percorso e azioni sono
 * della **pagina**, che li dichiara con `<PageHeader>`
 * (`tassullo-page-header`, M3.2), reso nella fascia attraverso un portale. Il
 * guscio si monta una volta sola attorno all'`<Outlet />`: una prop non ci
 * arriverebbe mai.
 *
 * **La colonna laterale.** Una pagina che tiene qualcosa accanto al contenuto
 * mentre scorre — un elenco da cui trascinare — lo dichiara con
 * `<ColonnaLaterale>`, reso dal guscio attraverso un portale come la fascia.
 * Proposta #101 (Anagrafe), forma scelta da Francesco il 12 ottobre 2026 fra
 * tre rese: sotto la fascia e accanto alle tab della pagina, non dentro la
 * tab. Così la pagina non deve conoscere l'altezza di fascia e tab. La forma
 * di shadcn (`sidebar-15`, colonna a tutta altezza accanto alla fascia) è
 * stata resa e scartata: saliva sopra il livello delle azioni di pagina.
 * L'altezza è «la finestra meno la fascia» senza un `calc`: la colonna è alta
 * `h-svh`, parte da dietro la fascia (`-mt-12`) e comincia a disegnare sotto
 * (`pt-12`). Sono le stesse 12 unità di `h-12` della fascia, e seguono la
 * densità insieme.
 *
 * Proposta #107 (Anagrafe), 12 ottobre 2026, dopo l'adozione. Sotto la soglia
 * la colonna saliva sopra il contenuto: spingeva giù tab e bottone, a pagina
 * scorsa si apriva fuori vista (a 1000×700 con 60px di corsa la cima era a
 * −12px) e, alta al più `max-h-96`, mostrava due dati. Ora sotto soglia sta
 * dov'è quando è affiancata, a destra sotto la fascia, ma sopra il contenuto
 * invece che accanto: non lo stringe e non lo scurisce, e ci si trascina
 * dentro come prima. Mentre un suo dato è in volo la colonna si fa da parte
 * (trasparente, e senza puntatore, così il rilascio arriva a ciò che
 * copriva): chi trascina deve vedere tutto il testo e il punto esatto
 * (Francesco, stessa sessione). La prima stesura era uno `Sheet`; Francesco l'ha
 * scartata vedendola: il velo sulla pagina toglie il trascinamento
 * (`docs/DECISIONI.md` §76). È tutto CSS: sotto soglia contenuto e colonna
 * stanno nella stessa cella di una griglia, e la colonna è la stessa `sticky`
 * di sempre. La larghezza passa da `w-80` a `w-xs`: stessi 320px, ma `w-80`
 * è 80 unità di `--spacing` e in touch faceva 480. `id`, `ref` e gli altri
 * attributi vanno alla radice.
 *
 * **Il percorso corrente.** Il guscio non sa che rotte esistono: `attiva` è un
 * dato che passa l'app, e i collegamenti si passano con `render` — un
 * `<NavLink>` di react-router, un `<Link>`, o niente e resta un bottone. Il
 * design system dà la forma, non la navigazione.
 */
import type {
  ComponentProps,
  ComponentType,
  CSSProperties,
  ReactElement,
  ReactNode,
} from "react"
import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { mergeProps } from "@base-ui/react/merge-props"
import { useRender } from "@base-ui/react/use-render"
import { CheckIcon, ChevronRightIcon, ChevronsUpDownIcon, LogOutIcon } from "lucide-react"

import { cn } from "cn"
import { Avatar, AvatarFallback, AvatarImage } from "@/registry/tassullo/ui/avatar"
import { Badge } from "@/registry/tassullo/ui/badge"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/registry/tassullo/ui/collapsible"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/registry/tassullo/ui/dropdown-menu"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
  useSidebar,
} from "@/registry/tassullo/ui/sidebar"
import { TooltipProvider } from "@/registry/tassullo/ui/tooltip"
import {
  FasciaIntestazione,
  IntestazioneProvider,
} from "@/registry/tassullo/blocks/page-header"

/**
 * Le due larghezze della colonna, riscritte in unità di `--spacing` così che
 * seguano la densità.
 *
 * `SIDEBAR_WIDTH` e `SIDEBAR_WIDTH_ICON` sono **costanti JavaScript** dentro
 * `sidebar.tsx`: non derivano da `--spacing` e in touch resterebbero identiche
 * mentre il loro contenuto cresce — misurato: rail collassato a 48px
 * riempito *esattamente* da una voce da 48, zero margine attorno all'icona.
 * `calc(var(--spacing) * 64)` fa 256px in normale e 384 in touch,
 * `calc(var(--spacing) * 12)` fa 48 e 72: in densità normale la resa è identica
 * a quella del preset.
 *
 * È l'unica eccezione accertata alla densità del tema, e sta **qui**
 * perché nessuna app la ricopi.
 *
 * La terza costante, `SIDEBAR_WIDTH_MOBILE`, è scritta dentro lo `SheetContent`
 * dove non arrivano né `style` né `className` del chiamante: da fuori non è
 * sovrascrivibile in nessun modo. Non è un problema — 281px su un telefono da
 * 375 sono già più dei 256 della scrivania — ma è una libertà che il componente
 * non concede, e vale la pena saperlo prima di cercarla.
 */
const LARGHEZZE = {
  "--sidebar-width": "calc(var(--spacing) * 64)",
  "--sidebar-width-icon": "calc(var(--spacing) * 12)",
} as CSSProperties

/** Come si chiude la colonna: a icone, o del tutto. */
type Collassa = "icona" | "fuori"

/** Un'icona Lucide, o qualunque componente che accetti una `className`. */
type Icona = ComponentType<{ className?: string }>

export type VoceNav = {
  titolo: string
  /**
   * Obbligatoria **di fatto** per le voci fuori da una sezione richiudibile:
   * a colonna chiusa a icone resta solo lei. Dentro una sezione richiudibile
   * non si mostra, e a colonna chiusa resta l'icona della sezione. Un'app
   * senza icone passa `collassa="fuori"` al guscio, e chiusa la colonna
   * sparisce invece di ridursi a una fila di quadrati vuoti.
   */
  icona?: Icona
  href?: string
  attiva?: boolean
  disabilitata?: boolean
  badge?: ReactNode
  render?: ReactElement
  /**
   * La voce sta anche nella barra in basso, sul telefono. Con `"principale"`
   * è l'azione principale, in arancio: una sola. Vuole l'icona e un titolo
   * corto, di una parola. Basta una voce con `inBarra` perché la barra ci
   * sia; se sono più di cinque, si vedono le prime cinque.
   */
  inBarra?: boolean | "principale"
}

/**
 * Una sezione di navigazione. Il `titolo` è facoltativo: una sezione sola senza
 * titolo e il raggruppamento sparisce da sé, senza cambiare un componente.
 *
 * Nel rail spariscono i **nomi** delle sezioni, non le sezioni: il preset spegne
 * le etichette ma tiene il `p-2` di ogni gruppo, quindi resta lo stacco. Si vede
 * *che* ci sono due sezioni, non *come si chiamano* — per quello ci sono i
 * tooltip sulle voci.
 */
export type SezioneNav = {
  titolo?: string
  voci: VoceNav[]
  /**
   * Il titolo della sezione apre e chiude le sue voci, nella forma del blocco
   * `sidebar-02`: per una colonna con molte voci, che aperte tutte insieme non
   * stanno sullo schermo. Vuole il `titolo`.
   *
   * All'apertura è aperta la sola sezione che contiene la voce attiva; le
   * altre si aprono e si chiudono a mano, e il guscio se lo ricorda. Quando si
   * arriva a una pagina di un'altra sezione, quella sezione si apre.
   *
   * Le voci di una sezione richiudibile non mostrano l'icona: l'icona sta sul
   * titolo. A colonna chiusa a icone la sezione è la sua icona, che apre un
   * menu a destra con le voci passandoci sopra col mouse.
   */
  richiudibile?: boolean
  /** L'icona del titolo di una sezione richiudibile. */
  icona?: Icona
  /**
   * Passata alla `SidebarGroup`. Serve per una cosa sola: `mt-auto`, che
   * ancora una sezione — tipicamente `Admin` — al fondo della colonna,
   * sopra il piede. `SidebarContent` è già `flex flex-col`: non serve altro.
   */
  className?: string
}

/**
 * L'utente in fondo alla colonna.
 *
 * **Nome e cognome sul bottone, email dentro il menù**: è la forma di
 * `sidebar-07`, ed è anche la mappatura naturale dell'account Microsoft che le
 * app Tassullo usano per l'accesso — `givenName`, `surname`, `mail`. Un
 * indirizzo di posta come etichetta principale è lungo, si legge male e dice
 * meno di un nome; nel menù, dove serve a capire *con quale account* si è
 * dentro, è invece la cosa giusta.
 *
 * `cognome` è separato da `nome` e non concatenato dall'app per una ragione
 * sola: **è il cognome a cadere** quando lo spazio non basta, non una parte di
 * parola. Un `truncate` darebbe «Massimiliano Bert…», che non è un nome.
 */
export type UtenteShell = {
  /** Il nome di battesimo. Da Entra ID: `givenName`. */
  nome: string
  /** Il cognome. Da Entra ID: `surname`. Cade per primo se lo spazio non basta. */
  cognome?: string
  /** L'indirizzo di posta. Compare **nel menù**, non sul bottone. */
  email?: string
  /** La riga sotto il nome: ruolo, permessi, «Sola lettura». */
  ruolo?: string
  /** Le iniziali dell'avatar. Se mancano, si ricavano da nome e cognome. */
  iniziali?: string
  /**
   * La foto del profilo Microsoft dell'utente: **l'app la passa sempre**, e le
   * iniziali restano solo per chi una foto non ce l'ha. Il guscio non può
   * leggerla da sé, perché non ha l'accesso dell'utente: l'app la legge da
   * Microsoft Graph (`/me/photo/$value`) con lo stesso accesso con cui lo
   * autentica e la passa qui come indirizzo, per esempio con
   * `URL.createObjectURL` sulla risposta. Se Graph risponde 404 l'utente non
   * ha una foto: non si passa niente. Finché la foto si carica si vedono le
   * iniziali.
   */
  foto?: string
}

/** Nome e cognome, o il solo nome se il cognome non c'è. */
function nomeCompleto(u: UtenteShell): string {
  return [u.nome, u.cognome].filter(Boolean).join(" ")
}

/**
 * Le iniziali. Da nome e cognome quando ci sono; altrimenti dalle prime due
 * parole di ciò che c'è, che per un'email è la parte prima della chiocciola.
 */
function inizialiDa(u: UtenteShell): string {
  const fonte = u.cognome ? [u.nome, u.cognome] : (u.nome || u.email || "").split(/[\s@._-]+/)
  return fonte
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0] ?? "")
    .join("")
    .replace(/[^\p{L}\p{N}]/gu, "")
    .toUpperCase()
}

/**
 * Il marchio in testata.
 *
 * È una **classe**, non un componente e non un file in `public/`: il tracciato
 * viaggia dentro il CSS del tema come maschera in data URI, e il colore lo dà
 * `currentColor`. Arriva con `add @tassullo/tema`, che porta `tema-logo` fra le proprie dipendenze.
 *
 * `size-6` e non `h-6`: la T è più alta che larga (24×38), e dentro un quadrato
 * la maschera si allinea all'altezza e resta stretta — che è come si allinea
 * alle icone da 16 delle voci, tutte quadrate.
 */
function Marchio() {
  return (
    <span
      aria-hidden
      className="marchio-t size-6 shrink-0 text-sidebar-accent-foreground"
    />
  )
}

/*
 * A colonna chiusa, quello che compare accanto a un'icona — il nome di una
 * voce o il menu di una sezione — ha il colore della colonna e ne sta
 * staccato di 4px in tutte e due le densità. La distanza si conta dall'icona,
 * che nel rail è larga `--spacing` × 8 dentro una colonna larga `--spacing` × 12:
 * dal bordo dell'icona a quello della colonna c'è un quarto della sua larghezza
 * (8px in normale, 12px in touch), più i 4px di stacco.
 * Il nome ha la misura e il peso del titolo nel menu di una sezione, così
 * voci singole e sezioni si leggono uguali; la freccia del tooltip si toglie.
 */
const STACCO_RAIL = 4
const distanzaRail = ({ anchor }: { anchor: { width: number } }) =>
  anchor.width / 4 + STACCO_RAIL
/*
 * Il menu dell'utente si apre di lato anche a colonna aperta. Lì il bottone è
 * alto `--spacing` × 12 e sta a `--spacing` × 2 dal bordo interno della
 * colonna: un sesto della sua altezza, più il bordo di 1px della colonna e lo
 * stesso stacco. (A colonna chiusa l'icona è più stretta della colonna e il
 * bordo rientra già nel quarto.)
 */
const distanzaColonna = ({ anchor }: { anchor: { height: number } }) =>
  anchor.height / 6 + 1 + STACCO_RAIL
const RIQUADRO_RAIL = "bg-sidebar text-sidebar-foreground shadow-lg ring-1 ring-sidebar-border"
const TITOLO_RAIL = "text-sm font-semibold text-sidebar-accent-foreground"

/**
 * Il nome che compare passando su un'icona della colonna chiusa. Sotto la
 * soglia mobile non si passa affatto: il preset lo nasconde ma la radice
 * Base UI resta montata, si apre col fuoco e si prende il primo `Esc` —
 * misurato: nel pannello a scomparsa il primo `Esc` non chiudeva niente.
 */
function nomeNelRail(titolo: string, isMobile: boolean) {
  if (isMobile) return undefined
  return {
    children: titolo,
    sideOffset: distanzaRail,
    className: cn(RIQUADRO_RAIL, TITOLO_RAIL, "px-2 *:last:hidden"),
  }
}

/** La testata: marchio più nome dell'applicativo. Collassata resta la T. */
function Testata({ applicazione, render }: { applicazione: string; render?: ReactElement }) {
  const { isMobile, setOpenMobile } = useSidebar()
  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <SidebarMenuButton
          size="lg"
          render={render}
          // Sul telefono il marchio, se è un collegamento, porta alla pagina
          // iniziale: il pannello si chiude come per ogni voce.
          onClick={render && isMobile ? () => setOpenMobile(false) : undefined}
          tooltip={nomeNelRail(applicazione, isMobile)}
          aria-label={applicazione}
          className="group-data-[collapsible=icon]:justify-center"
        >
          <Marchio />
          <div className="grid flex-1 text-left leading-tight group-data-[collapsible=icon]:hidden">
            <span className="truncate font-semibold text-sidebar-accent-foreground">
              {applicazione}
            </span>
          </div>
        </SidebarMenuButton>
      </SidebarMenuItem>
    </SidebarMenu>
  )
}

/**
 * «Esci» a un clic, sopra l'utente. Una riga intera con la scritta e non
 * un'icona accanto al nome: è un bersaglio largo quanto la colonna, e non si
 * confonde col bottone del menu. A colonna chiusa resta l'icona, col nome al
 * passaggio del mouse.
 */
function Esci({ onEsci }: { onEsci: () => void }) {
  const { isMobile, setOpenMobile } = useSidebar()
  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        tooltip={nomeNelRail("Esci", isMobile)}
        onClick={() => {
          if (isMobile) setOpenMobile(false)
          onEsci()
        }}
      >
        <LogOutIcon />
        <span>Esci</span>
      </SidebarMenuButton>
    </SidebarMenuItem>
  )
}

/** Il piede: l'utente e le sue opzioni. Collassato resta il solo avatar. */
function Utente({
  utente,
  azioni,
  collassa,
}: {
  utente: UtenteShell
  azioni?: ReactNode
  collassa: Collassa
}) {
  const { isMobile, state } = useSidebar()
  const rail = collassa === "icona" && !isMobile && state === "collapsed"
  const iniziali = utente.iniziali ?? inizialiDa(utente)
  const nome = nomeCompleto(utente)
  return (
    <SidebarMenuItem>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <SidebarMenuButton
              size="lg"
              aria-label={`${nome} — opzioni dell'utente`}
              className="group-data-[collapsible=icon]:justify-center data-open:bg-sidebar-accent data-open:text-sidebar-accent-foreground"
            />
          }
        >
          <Avatar className="size-8">
            {utente.foto ? <AvatarImage src={utente.foto} alt="" /> : null}
            <AvatarFallback className="bg-sidebar-primary text-sidebar-primary-foreground">
              {iniziali}
            </AvatarFallback>
          </Avatar>
          <div className="grid flex-1 text-left leading-tight group-data-[collapsible=icon]:hidden">
            {/*
             * Il cognome cade per primo, e lo fa in CSS senza misurare
             * niente: è un elemento a sé con `min-w-0` e `truncate`, quindi
             * quando lo spazio manca si accorcia lui mentre il nome resta
             * intero. `truncate` sull'intera stringa darebbe invece
             * «Massimiliano Bert…», che non è un nome. Senza cognome (una
             * ragione sociale lunga tutta in `nome`) non c'è altro che possa
             * cadere: è il nome a troncarsi, invece di passare sotto l'icona.
             */}
            <span className="flex min-w-0 gap-1 text-sm font-medium text-sidebar-accent-foreground">
              <span className={utente.cognome ? "shrink-0" : "truncate"}>{utente.nome}</span>
              {utente.cognome ? <span className="truncate">{utente.cognome}</span> : null}
            </span>
            {utente.ruolo ? <span className="truncate text-xs">{utente.ruolo}</span> : null}
          </div>
          <ChevronsUpDownIcon className="ml-auto group-data-[collapsible=icon]:hidden" />
        </DropdownMenuTrigger>
        {/*
         * In basso sul telefono, di lato sulla scrivania. `side="right"` fisso
         * chiede al menù di aprirsi fuori da una colonna di 256px dentro uno
         * schermo da 375, e il pannello finisce tagliato: non lo cura una
         * larghezza massima, lo decide questa riga. È il pattern che shadcn
         * scrive nel proprio `sidebar-07`.
         */}
        {/*
         * Del colore della colonna e staccato dal suo bordo, come il menu di
         * una sezione a colonna chiusa. Le voci le passa l'app: stanno in un
         * involucro senza ingombro (`contents`) che prende la modalità scura
         * del tema, così voci, gruppi a scelta, separatori e voci
         * distruttive si colorano da sé e restano leggibili sul fondo scuro.
         */}
        <DropdownMenuContent
          side={isMobile ? "bottom" : "right"}
          align="end"
          sideOffset={isMobile ? 4 : rail ? distanzaRail : distanzaColonna}
          className={cn("w-56", RIQUADRO_RAIL)}
        >
          <div className="dark contents">
            <DropdownMenuGroup>
              <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">
                {utente.email ?? nome}
              </DropdownMenuLabel>
            </DropdownMenuGroup>
            {azioni ? (
              <>
                <DropdownMenuSeparator />
                {azioni}
              </>
            ) : null}
          </div>
        </DropdownMenuContent>
      </DropdownMenu>
    </SidebarMenuItem>
  )
}

/**
 * Le voci di una sezione.
 *
 * `disabilitata` si esprime con `aria-disabled` e non con `disabled`: la voce
 * può essere un `<a>` (col `render` del router), e `disabled` su un ancoraggio
 * non vuol dire niente. Il preset veste tutti e due allo stesso modo.
 */
function Voci({
  voci,
  rientro,
}: {
  voci: VoceNav[]
  /**
   * Le voci stanno dentro una sezione richiudibile: niente icona, e rientrate
   * sotto il nome della sezione — sotto il testo se la sezione ha l'icona,
   * appena spostate se non ce l'ha. Senza rientro titoli e voci non si
   * distinguono.
   */
  rientro?: "icona" | "testo"
}) {
  const { isMobile, setOpenMobile } = useSidebar()
  // Sul telefono la colonna è un pannello che copre la pagina: dopo un clic
  // di navigazione si chiude, o la pagina nuova resterebbe sotto. Una voce
  // spenta non naviga, quindi non lo chiude. Il clic dell'app (`onClick` di
  // `render`) viene fuso con questo da `useRender`, non sostituito.
  const dopoClic = (disabilitata?: boolean) =>
    isMobile && !disabilitata ? () => setOpenMobile(false) : undefined

  return (
    <SidebarMenu>
      {voci.map((voce) => {
        const Icona = rientro ? undefined : voce.icona
        const comuni = {
          isActive: voce.attiva,
          "aria-disabled": voce.disabilitata || undefined,
          tooltip: nomeNelRail(voce.titolo, isMobile),
          className: rientro === "icona" ? "pl-8" : rientro === "testo" ? "pl-5" : undefined,
        }

        const render = voce.render ?? (voce.href ? <a href={voce.href} /> : undefined)
        return (
          <SidebarMenuItem key={voce.titolo}>
            <SidebarMenuButton {...comuni} render={render} onClick={dopoClic(voce.disabilitata)}>
              {Icona ? <Icona /> : null}
              <span>{voce.titolo}</span>
            </SidebarMenuButton>
            {voce.badge ? <SidebarMenuBadge>{voce.badge}</SidebarMenuBadge> : null}
          </SidebarMenuItem>
        )
      })}
    </SidebarMenu>
  )
}

/** Una voce della barra in basso: l'icona, e sotto il suo nome. */
function VoceInBarra({ voce }: { voce: VoceNav }) {
  const Icona = voce.icona
  const principale = voce.inBarra === "principale"
  const attributi: ComponentProps<"button"> = {
    "aria-current": voce.attiva ? "page" : undefined,
    "aria-disabled": voce.disabilitata || undefined,
    className: cn(
      "relative flex h-12 w-full flex-col items-center justify-center gap-0.5 text-xs font-medium text-muted-foreground outline-hidden select-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset aria-disabled:pointer-events-none aria-disabled:opacity-50",
      voce.attiva && "text-foreground",
    ),
    children: (
      <>
        {voce.attiva ? (
          <span aria-hidden className="absolute top-0 h-0.5 w-8 rounded-full bg-primary" />
        ) : null}
        <span
          className={cn(
            "relative flex h-5 items-center justify-center",
            principale && "rounded-md bg-primary px-2 text-primary-foreground",
          )}
        >
          {Icona ? <Icona className="size-4" /> : null}
          {voce.badge ? (
            <Badge className="absolute -top-1 left-full -ml-1 h-3 min-w-3 px-0.5 text-xs tabular-nums">
              {voce.badge}
            </Badge>
          ) : null}
        </span>
        <span className="max-w-full truncate">{voce.titolo}</span>
      </>
    ),
  }
  // Il `render` dell'app si fonde con questi attributi, come nella colonna:
  // l'`onClick` di un collegamento del router parte come sempre.
  return useRender({
    defaultTagName: "button",
    render: voce.render ?? (voce.href ? <a href={voce.href} /> : undefined),
    props: mergeProps<"button">(voce.render || voce.href ? {} : { type: "button" }, attributi),
  })
}

/** Quante voci stanno nella barra: di più, su un telefono i nomi si tagliano. */
const VOCI_IN_BARRA = 5

/**
 * La barra di navigazione in basso, sul telefono. Le voci sono quelle della
 * colonna segnate con `inBarra`; la colonna resta, col suo grilletto, per
 * tutte le altre e per l'utente.
 *
 * È `sticky` e non `fixed`: occupa il suo posto in fondo alla pagina, quindi
 * il contenuto non le finisce mai sotto. Scrive la propria altezza in
 * `--barra-navigazione-alta` sulla radice, per ciò che si appoggia in fondo
 * alla finestra: la barra di salvataggio, i toast, la colonna laterale.
 */
function BarraInBasso({ voci }: { voci: VoceNav[] }) {
  const barra = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    const el = barra.current
    if (!el) return
    const radice = document.documentElement
    const scrivi = () =>
      radice.style.setProperty("--barra-navigazione-alta", `${el.offsetHeight}px`)
    scrivi()
    const osservatore = new ResizeObserver(scrivi)
    osservatore.observe(el, { box: "border-box" })
    return () => {
      osservatore.disconnect()
      radice.style.removeProperty("--barra-navigazione-alta")
    }
  }, [])
  return (
    <nav
      ref={barra}
      data-slot="barra-navigazione"
      aria-label="Navigazione principale"
      // Lo spazio del bordo in basso degli iPhone. Vale zero se la pagina non
      // dichiara `viewport-fit=cover`.
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      className={cn(
        "sticky bottom-0 z-20 mt-auto shrink-0 border-t bg-card",
        // L'ombra verso l'alto, che la stacca dalla pagina che le scorre sotto.
        "before:pointer-events-none before:absolute before:inset-x-0 before:bottom-full before:h-2 before:bg-linear-to-t before:from-black/5 before:to-transparent",
        // Un campo raggiunto con Tab si ferma sopra la barra; se c'è anche la
        // barra di salvataggio, sopra tutte e due.
        "[html:has(&)]:scroll-pb-14 [html:has(&):has([data-slot=barra-salva-posto])]:scroll-pb-30",
        // I toast in basso le stanno sopra. Con la barra di salvataggio il
        // posto lo dà lei, che conta anche questa.
        "[html:has(&):not(:has([data-slot=barra-salva]))_[data-sonner-toaster][data-y-position=bottom]]:mb-(--barra-navigazione-alta)!",
      )}
    >
      <ul className="flex overflow-x-clip">
        {voci.map((voce) => (
          <li key={voce.titolo} className="min-w-0 flex-1">
            <VoceInBarra voce={voce} />
          </li>
        ))}
      </ul>
    </nav>
  )
}

/** La barra c'è solo sotto la soglia del guscio, e solo se una voce la chiede. */
function NavigazioneInBasso({ sezioni }: { sezioni: SezioneNav[] }) {
  const { isMobile } = useSidebar()
  const voci = sezioni
    .flatMap((sezione) => sezione.voci)
    .filter((voce) => voce.inBarra)
    .slice(0, VOCI_IN_BARRA)
  return isMobile && voci.length > 0 ? <BarraInBasso voci={voci} /> : null
}

/** Le sezioni, una `SidebarGroup` ciascuna con la sua etichetta. */
function Navigazione({
  sezioni,
  sezioniAperte,
  collassa,
}: {
  sezioni: SezioneNav[]
  sezioniAperte: SezioniAperte
  collassa: Collassa
}) {
  const { isMobile, state } = useSidebar()
  // Il rail c'è solo a colonna chiusa a icone e sulla scrivania: sotto la
  // soglia mobile la colonna è un pannello a scomparsa, sempre intera.
  const rail = collassa === "icona" && !isMobile && state === "collapsed"
  return (
    <>
      {sezioni.map((sezione, i) =>
        sezione.richiudibile && sezione.titolo ? (
          <SezioneRichiudibile
            key={sezione.titolo}
            sezione={sezione}
            titolo={sezione.titolo}
            rail={rail}
            sezioniAperte={sezioniAperte}
          />
        ) : (
        <SidebarGroup key={sezione.titolo ?? i} className={sezione.className}>
          {/*
           * Nel rail l'etichetta non sparisce: diventa trasparente e risale di
           * tutta la sua altezza, e così copre la metà bassa dell'ultima icona
           * della sezione sopra — misurato, 16px su 32, 24 su 48 in touch, dove
           * il clic arrivava all'etichetta invece che alla voce. Trasparente,
           * deve lasciar passare anche il puntatore.
           */}
          {sezione.titolo ? (
            <SidebarGroupLabel className="group-data-[collapsible=icon]:pointer-events-none">
              {sezione.titolo}
            </SidebarGroupLabel>
          ) : null}
          <Voci voci={sezione.voci} />
        </SidebarGroup>
        )
      )}
    </>
  )
}

/** Quali sezioni richiudibili sono aperte, e come cambiarlo. Lo tiene il guscio. */
type SezioniAperte = {
  aperta: (titolo: string) => boolean
  cambia: (titolo: string, aperta: boolean) => void
}

/** La sezione che contiene la voce attiva, fra quelle richiudibili. */
function sezioneAttiva(sezioni: SezioneNav[]): string | undefined {
  return sezioni.find(
    (s) => s.richiudibile && s.voci.some((v) => v.attiva)
  )?.titolo
}

/**
 * Una sezione richiudibile. A colonna aperta, e sul telefono, il titolo apre
 * e chiude le voci, come in `sidebar-02`. A colonna chiusa a icone resta
 * l'icona della sezione, che apre un menu a destra con le sue voci: il nome in
 * cima, la voce attiva con la spunta. Si apre passandoci sopra col mouse,
 * col clic e con la tastiera, ed è scuro come la colonna.
 */
function SezioneRichiudibile({
  sezione,
  titolo,
  rail,
  sezioniAperte,
}: {
  sezione: SezioneNav
  titolo: string
  rail: boolean
  sezioniAperte: SezioniAperte
}) {
  const Icona = sezione.icona
  const contieneAttiva = sezione.voci.some((v) => v.attiva)

  if (rail) {
    return (
      <SidebarGroup className={cn("py-0", sezione.className)}>
        <SidebarMenu>
          <SidebarMenuItem>
            <DropdownMenu>
              {/*
                Si apre passando col mouse sull'icona, oltre che col clic e
                con la tastiera; il nome non serve, il menu lo porta in cima.
                Il ritardo in chiusura lascia attraversare il vuoto fino alle
                voci.
              */}
              <DropdownMenuTrigger
                openOnHover
                delay={150}
                closeDelay={200}
                render={
                  <SidebarMenuButton
                    isActive={contieneAttiva}
                    className="data-open:bg-sidebar-accent data-open:text-sidebar-accent-foreground"
                  />
                }
              >
                {Icona ? <Icona /> : null}
                <span>{titolo}</span>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                side="right"
                align="start"
                sideOffset={distanzaRail}
                className={cn("w-56", RIQUADRO_RAIL)}
              >
                <DropdownMenuGroup>
                  <DropdownMenuLabel className={TITOLO_RAIL}>{titolo}</DropdownMenuLabel>
                </DropdownMenuGroup>
                <DropdownMenuSeparator className="bg-sidebar-border" />
                {sezione.voci.map((voce) => (
                  <DropdownMenuItem
                    key={voce.titolo}
                    render={voce.render ?? (voce.href ? <a href={voce.href} /> : undefined)}
                    disabled={voce.disabilitata}
                    aria-current={voce.attiva ? "page" : undefined}
                    className={cn(
                      "focus:bg-sidebar-accent focus:text-sidebar-accent-foreground not-data-[variant=destructive]:focus:**:text-sidebar-accent-foreground",
                      voce.attiva && "font-medium text-sidebar-accent-foreground"
                    )}
                  >
                    <span className="truncate">{voce.titolo}</span>
                    {voce.attiva ? <CheckIcon className="ml-auto" /> : null}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarGroup>
    )
  }

  return (
    <Collapsible
      open={sezioniAperte.aperta(titolo)}
      onOpenChange={(aperta) => sezioniAperte.cambia(titolo, aperta)}
      className={cn("group/collapsible", sezione.className)}
    >
      <SidebarGroup className="py-0">
        <SidebarGroupLabel
          render={<CollapsibleTrigger />}
          className="gap-2 text-sm text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
        >
          {Icona ? <Icona /> : null}
          {titolo}
          <ChevronRightIcon className="ml-auto transition-transform duration-200 group-data-open/collapsible:rotate-90" />
        </SidebarGroupLabel>
        <CollapsibleContent>
          <Voci voci={sezione.voci} rientro={Icona ? "icona" : "testo"} />
        </CollapsibleContent>
      </SidebarGroup>
    </Collapsible>
  )
}

// Il posto della colonna laterale: lo rende il guscio, ci rende dentro la
// pagina. È un nodo del DOM in uno stato, come l'ancora della fascia.
const ColonnaCtx = createContext<HTMLElement | null>(null)

export type ColonnaLateraleProps = {
  /** Il nome della colonna per i lettori di schermo. */
  etichetta: string
  className?: string
  children: ReactNode
} & Omit<ComponentProps<"section">, "children" | "className" | "aria-label">

/**
 * Una colonna a destra del contenuto, che resta ferma sotto la fascia mentre
 * la pagina scorre. La dichiara la pagina, in qualunque punto, e la rende il
 * guscio; per toglierla la pagina smette di renderla. Ciò che contiene scorre
 * dentro la colonna. `id`, `ref` e gli altri attributi vanno alla sua radice.
 *
 * Se c'è posto sta accanto al contenuto e lo stringe. Quando il contenuto è
 * stretto sta nello stesso punto ma sopra il contenuto, che resta largo
 * com'era e si usa come prima; mentre si trascina qualcosa fuori dalla
 * colonna, la colonna sparisce e lascia vedere tutto il contenuto, e torna
 * al rilascio. Fuori dal guscio rende sul posto.
 */
export function ColonnaLaterale({
  etichetta,
  className,
  children,
  onDragStart,
  onDragEnd,
  ...props
}: ColonnaLateraleProps) {
  const nodo = useContext(ColonnaCtx)
  // Qualcosa della colonna è in volo. Quando la colonna sta sopra il
  // contenuto, il guscio la toglie di mezzo finché non lo si rilascia.
  const [trascina, setTrascina] = useState(false)
  const attesa = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(
    () => () => {
      if (attesa.current) clearTimeout(attesa.current)
    },
    [],
  )
  const colonna = (
    <section
      data-slot="colonna-laterale"
      data-trascina={trascina ? "" : undefined}
      aria-label={etichetta}
      className={cn("flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-4", className)}
      onDragStart={(evento) => {
        onDragStart?.(evento)
        // Un attimo dopo: il browser fotografa ciò che si trascina alla
        // partenza, e una colonna già trasparente darebbe una foto vuota.
        attesa.current = setTimeout(() => setTrascina(true), 0)
      }}
      onDragEnd={(evento) => {
        onDragEnd?.(evento)
        if (attesa.current) clearTimeout(attesa.current)
        setTrascina(false)
      }}
      {...props}
    >
      {children}
    </section>
  )
  return nodo ? createPortal(colonna, nodo) : colonna
}

export type AppShellProps = {
  /** Il nome dell'applicativo, accanto al marchio. «Anagrafe», «Officina». */
  applicazione: string
  /** L'elemento della testata — tipicamente il `<Link to="/">` del router. */
  testataRender?: ReactElement
  sezioni: SezioneNav[]
  utente?: UtenteShell
  /** Le voci del menù utente: `<DropdownMenuItem>` e separatori. */
  azioniUtente?: ReactNode
  /**
   * Mette «Esci» a un clic in fondo alla colonna, sopra l'utente, e lo chiama
   * quando si preme. È per i dispositivi condivisi, dove chi finisce deve
   * poter uscire senza aprire un menu. Su un dispositivo personale non si
   * passa: «Esci» sta fra le `azioniUtente`. Non si mettono tutti e due.
   */
  onEsci?: () => void
  // **Lo slot della testata della colonna, sotto il marchio** — tipicamente
  // il `<SelettoreContesto>` di `tassullo-barra-contesto`.
  //
  // È uno slot e non delle prop tipizzate, per la stessa ragione per cui la
  // fascia non riceve il percorso da qui: il guscio non sa che cosa sia una
  // commessa, e non deve impararlo. Riceve un nodo e gli fa posto.
  //
  // **È una variante, non il nuovo normale.** Serve alle app che hanno
  // un'entità attiva che attraversa tutte le pagine — una commessa, un
  // cantiere — e la mostrano due volte, una qui e una in pagina. Le altre non passano niente e la testata resta
  // quella di prima, marchio e nome dell'applicativo.
  //
  // A colonna chiusa a icone la colonna stretta riduce il selettore al suo
  // quadrato, come fa con le voci di navigazione: è `SidebarMenuButton` a
  // saperlo fare, non una regola nostra.
  /**
   * Lo spazio sotto il marchio, in cima alla colonna, per l'entità su cui si
   * lavora in tutte le pagine: di solito il `<SelettoreContesto>` di
   * `tassullo-barra-contesto`. Serve solo alle app che hanno un'entità attiva
   * di questo tipo; le altre non lo passano.
   *
   * A colonna chiusa a icone il selettore si riduce al suo
   * quadrato, come fa con le voci.
   */
  contesto?: ReactNode
  /**
   * **Il contenuto della fascia non si passa da qui**, e non è una dimenticanza.
   *
   * Percorso e azioni sono della **pagina**, non del guscio, e il guscio si
   * monta una volta sola attorno all'`<Outlet />`: la pagina non avrebbe modo
   * di passargli niente. Li dichiara con `<PageHeader>` (blocco
   * `tassullo-page-header`), che rende dentro la fascia attraverso un portale.
   * Una forma sola, per tutte le pagine di tutte le app.
   */
  /**
   * Come si chiude la colonna sulla scrivania. `icona`, il predefinito, la
   * riduce alla fila delle icone, e vuole che le voci fuori dalle sezioni
   * richiudibili **abbiano** un'icona. `fuori` la fa sparire del tutto: è per
   * un'app che non dà icone alle voci. Sotto i 768px non cambia niente: in
   * tutti e due i casi la colonna esce dalla pagina e il grilletto apre un
   * pannello laterale.
   */
  collassa?: Collassa
  defaultAperta?: boolean
  // La larghezza del contenuto.
  //
  // **`piena` è il predefinito**, e il contenuto si adatta alla larghezza della
  // pagina. Col tetto attivo, collassare la colonna **non dava un pixel di contenuto in più** —
  // misurato a 1440, la card restava 1148px e si limitava a scivolare a
  // sinistra di 104, perché i 208px liberati andavano ai margini. Collassare la
  // colonna deve dare spazio al contenuto, o il grilletto non serve a niente.
  //
  // `pagina` tiene il contenuto entro `--container-page` (1180px) e lo centra:
  // resta la scelta giusta dove una riga lunga si legge
  // male — un form, un testo. Si chiede, non si subisce.
  /**
   * La larghezza del contenuto. `"piena"`, il predefinito, gli dà tutta la
   * larghezza che resta, così chiudere la colonna gli lascia più spazio.
   * `"pagina"` lo tiene entro `--container-page` (1180px) e lo centra: per
   * un modulo o un testo lungo, dove una riga troppo larga si legge male.
   */
  larghezza?: "pagina" | "piena"
  // Se la pagina **scorre** (il predefinito) o **riempie** esattamente lo
  // schermo.
  //
  // `scorre` è la forma di sempre: il guscio ha un'altezza minima — una
  // pagina più corta dello schermo non lascia un vuoto sotto il piede — ma
  // cresce con un form lungo o una scheda con molte sezioni.
  //
  // `riempie` blocca il guscio all'altezza esatta della finestra
  // (`h-svh` invece di `min-h-svh`): serve alle pagine **sola lista** —
  // Prodotti, Norme, Certificazioni — il cui contenuto è `<DataTable
  // altezza="ferma">`: senza un'altezza *ferma* a cui
  // appoggiarsi, `flex-1` non avrebbe un numero a cui arrivare e la tabella
  // non saprebbe quante righe entrano. La pagina che lo chiede deve rendere
  // a sua volta una colonna flex alta quanto il contenuto (`flex h-full
  // min-h-0 flex-col`), con la tabella come solo figlio `flex-1 min-h-0`.
  /**
   * Se la pagina scorre o riempie la finestra.
   *
   * `"scorre"`, il predefinito: il guscio è alto almeno quanto la finestra e
   * cresce col contenuto. Scorre la finestra, e la fascia in alto resta ferma
   * in cima mentre il contenuto le passa sotto.
   *
   * `"riempie"`: il guscio è alto esattamente quanto la finestra. Serve a una
   * pagina che è una lista con lo scorrimento interno, cioè una
   * `tassullo-data-table` con `altezza="ferma"`. La pagina rende una colonna
   * `flex h-full min-h-0 flex-col`, con la tabella come figlio
   * `min-h-0 flex-1`.
   */
  contenuto?: "scorre" | "riempie"
  className?: string
  children: ReactNode
} & Omit<ComponentProps<"div">, "children" | "className">

/**
 * Il guscio. Un solo componente attorno a tutta l'app:
 *
 * ```tsx
 * <AppShell applicazione="Anagrafe" sezioni={SEZIONI} utente={me}>
 *   <Outlet />
 * </AppShell>
 * ```
 */
export function AppShell({
  applicazione,
  testataRender,
  sezioni,
  utente,
  azioniUtente,
  onEsci,
  contesto,
  collassa = "icona",
  defaultAperta = true,
  larghezza = "piena",
  contenuto = "scorre",
  className,
  children,
  ...props
}: AppShellProps) {
  const [colonna, setColonna] = useState<HTMLElement | null>(null)
  /*
   * Le sezioni richiudibili aperte o chiuse a mano; le altre seguono la voce
   * attiva, cioè è aperta la sola sezione della pagina in cui si è. Quando
   * la pagina passa a un'altra sezione, quella sezione torna a seguire la
   * voce attiva e si apre anche se era stata chiusa a mano. Lo stato sta qui,
   * e non nella sezione, perché la sezione si smonta quando la colonna si
   * chiude a icone e, sul telefono, ogni volta che il pannello si chiude.
   */
  const attivaOra = sezioneAttiva(sezioni)
  const [aMano, setAMano] = useState<ReadonlyMap<string, boolean>>(() => new Map())
  const [attivaPrima, setAttivaPrima] = useState(attivaOra)
  if (attivaPrima !== attivaOra) {
    setAttivaPrima(attivaOra)
    if (attivaOra && aMano.has(attivaOra)) {
      const dopo = new Map(aMano)
      dopo.delete(attivaOra)
      setAMano(dopo)
    }
  }
  const sezioniAperte: SezioniAperte = {
    aperta: (titolo) => aMano.get(titolo) ?? titolo === attivaOra,
    cambia: (titolo, aperta) =>
      setAMano((prima) => new Map(prima).set(titolo, aperta)),
  }
  return (
    /*
     * Il provider dei tooltip sta QUI, una volta sola, e non è un dettaglio di
     * gusto: senza, a colonna collassata le etichette non compaiono né col
     * mouse né col fuoco, e **nessun errore lo dice**. Misurato: zero
     * tooltip su tre `Tab` e su un hover da nove decimi di secondo.
     */
    <TooltipProvider>
      {/*
       * Il contesto della fascia sta dentro tutto il resto: l'ancora è nella
       * fascia, chi ci rende dentro sta nel contenuto, e i due devono vedersi.
       */}
      <IntestazioneProvider>
        <SidebarProvider
          defaultOpen={defaultAperta}
          style={LARGHEZZE}
          className={contenuto === "riempie" ? "h-svh overflow-hidden" : undefined}
        >
          <Sidebar collapsible={collassa === "icona" ? "icon" : "offcanvas"}>
            <SidebarHeader>
              <Testata applicazione={applicazione} render={testataRender} />
              {contesto}
            </SidebarHeader>
            <SidebarContent>
              <Navigazione
                sezioni={sezioni}
                sezioniAperte={sezioniAperte}
                collassa={collassa}
              />
            </SidebarContent>
            {utente || onEsci ? (
              <SidebarFooter>
                <SidebarMenu>
                  {onEsci ? <Esci onEsci={onEsci} /> : null}
                  {utente ? (
                    <Utente utente={utente} azioni={azioniUtente} collassa={collassa} />
                  ) : null}
                </SidebarMenu>
              </SidebarFooter>
            ) : null}
          </Sidebar>

          {/*
           * `min-w-0` sull'inset, ed è la riga che impedisce al guscio di
           * sbordare in orizzontale — qualunque cosa ci si metta dentro.
           *
           * Un elemento flex ha `min-width: auto`, cioè **non scende sotto il
           * proprio contenuto minimo**. Senza questa riga il contenuto minimo
           * dell'inset diventa il pavimento del documento, e il guscio si allarga
           * oltre lo schermo invece di stringere ciò che ha dentro. È il
           * meccanismo che stava sotto tutti gli sbordi misurati in questa coda:
           * a 1024 in touch la fascia riceveva 789px di spazio dove ce n'erano
           * 640, e il percorso — che si tronca correttamente, misurato — se ne
           * prendeva 319 invece dei 170 che gli spettavano.
           *
           * Con `min-w-0` il guscio non sborda mai: a cedere è il contenuto,
           * che sa come farlo (il percorso si tronca, le azioni entrano nel menu).
           */}
          <SidebarInset className={cn("min-w-0", contenuto === "riempie" && "min-h-0")}>
            {/*
             * La fascia in alto. Il guscio la **disegna** — grilletto, altezza,
             * e la garanzia che resti una riga sola; ciò che ci va dentro,
             * percorso e azioni, lo dichiara la **pagina** con `<PageHeader>`,
             * che ci rende attraverso un portale.
             */}
            {/*
             * Nel modo `scorre` la fascia resta ferma in cima, col fondo della
             * pagina perché il contenuto le passi sotto senza vedersi. Scorre
             * ancora la finestra: PaginaGiù funziona appena aperta la pagina,
             * e il browser ricorda dove si era tornando indietro.
             *
             * `scroll-pt-12` sulla radice del documento, alto quanto la fascia:
             * senza, un campo raggiunto con Maiusc+Tab mentre si risale
             * finirebbe sotto la fascia, dove non si vede. Nel modo `riempie`
             * la fascia non scorre, e non serve niente.
             */}
            <FasciaIntestazione
              grilletto={<SidebarTrigger />}
              className={
                contenuto === "scorre"
                  ? "sticky top-0 z-10 bg-background [html:has(&)]:scroll-pt-12"
                  : undefined
              }
            />

            {/*
             * L'area di contenuto. **Una utility soltanto** di suo — `p-4` — ed è
             * deliberato: il respiro attorno alla pagina lo possiede il guscio,
             * non le pagine, ed è l'unico modo perché un form e una tabella
             * comincino allo stesso punto in tutte le app.
             *
             * Il tetto `max-w-page` c'è solo se lo si **chiede**, con
             * `larghezza="pagina"`. Di suo il contenuto si adatta alla larghezza
             * della pagina: col tetto acceso, collassare la colonna non dava un
             * pixel di contenuto in più — i 208px liberati andavano ai margini, e
             * la card scivolava a sinistra invece di crescere.
             *
             * `p-4` segue la densità: 16px in normale, 24 in touch. Su uno
             * schermo da 375 il padding è l'unica cosa che
             * mangia larghezza, perché sotto i 768px la colonna non c'è più.
             *
             * **È un `div`, e va saputo perché**: il punto di riferimento `main`
             * lo mette già `SidebarInset`, che *è* un `<main>`. Un secondo `main`
             * qui dentro darebbe tre violazioni axe — `landmark-unique`,
             * `landmark-no-duplicate-main`, `landmark-main-is-top-level`. La fascia in alto sta dentro il
             * `main` come nel `sidebar-07` di shadcn: è la loro forma, non una
             * nostra deriva.
             *
             * `isolate` nel modo `scorre`: chiude in un piano solo tutto ciò che
             * la pagina mette uno sopra l'altro — la colonna bloccata di una
             * tabella, una testata ferma — così niente passa sopra la fascia
             * quando le scorre sotto.
             */}
            {/*
             * Il contenuto e il posto della colonna laterale. Due `div`
             * perché la soglia guarda la larghezza di ciò che resta alla
             * pagina, non quella dello schermo: quello esterno è il
             * contenitore, quello interno cambia forma. Da `@4xl` (896px) in
             * su è una riga, e la colonna stringe il contenuto. Sotto è una
             * griglia di una cella sola: contenuto e colonna ci stanno
             * tutti e due, la colonna a destra e sopra, e il contenuto resta
             * largo com'era.
             *
             * `isolate` sul contenitore: la colonna parte da dietro la
             * fascia, e ci deve restare. Senza un piano suo, il suo `z-10`
             * varrebbe quanto quello della fascia e, venendo dopo, la
             * coprirebbe, bottoni compresi.
             */}
            <div
              className={cn(
                "@container/guscio isolate flex min-w-0 flex-1 flex-col",
                contenuto === "riempie" && "min-h-0",
              )}
            >
              <div
                className={cn(
                  "grid min-w-0 flex-1 grid-cols-1 @4xl/guscio:flex @4xl/guscio:flex-row",
                  contenuto === "scorre" && "@4xl/guscio:items-start",
                  contenuto === "riempie" && "min-h-0 grid-rows-1",
                )}
              >
                {/*
                 * L'area del contenuto. `tassullo-barra-salva` ne prende i
                 * bordi, ovunque stia nel modulo, e quando c'è l'area le
                 * lascia il posto in fondo: il suo margine più l'altezza
                 * della barra (14).
                 */}
                <div
                  data-slot="app-shell-contenuto"
                  className={cn(
                    "col-start-1 row-start-1 min-w-0 flex-1 p-4 has-data-[slot=barra-salva-posto]:pb-18",
                    larghezza === "pagina" && "mx-auto w-full max-w-page",
                    contenuto === "scorre" && "isolate",
                    contenuto === "riempie" && "flex min-h-0 flex-col overflow-hidden",
                    className,
                  )}
                  {...props}
                >
                  <ColonnaCtx.Provider value={colonna}>{children}</ColonnaCtx.Provider>
                </div>
                {/*
                 * Vuoto non occupa posto. Nel modo `scorre` è alto quanto la
                 * finestra, parte da dietro la fascia e disegna da sotto:
                 * resta fermo mentre la pagina scorre, accanto al contenuto
                 * o sopra. `w-xs` e non `w-80`: 320px in tutte e due le
                 * densità. Sopra il contenuto ha un'ombra, e sta sopra anche
                 * a ciò che la pagina tiene fermo; la fascia gli resta
                 * davanti.
                 */}
                <div
                  ref={setColonna}
                  data-slot="app-shell-colonna"
                  // Sul telefono finisce sopra la barra in basso, se c'è.
                  style={
                    contenuto === "scorre"
                      ? { height: "calc(100svh - var(--barra-navigazione-alta, 0px))" }
                      : undefined
                  }
                  className={cn(
                    "z-10 col-start-1 row-start-1 flex w-xs max-w-full shrink-0 flex-col justify-self-end border-l bg-card shadow-lg transition-opacity empty:hidden @4xl/guscio:z-auto @4xl/guscio:shadow-none",
                    // Sopra il contenuto, mentre un suo dato è in volo: si
                    // fa da parte, e ciò che copriva riceve il rilascio.
                    "has-data-trascina:pointer-events-none has-data-trascina:opacity-0 @4xl/guscio:has-data-trascina:pointer-events-auto @4xl/guscio:has-data-trascina:opacity-100",
                    contenuto === "scorre" && "sticky top-0 -mt-12 self-start pt-12",
                    contenuto === "riempie" && "min-h-0 self-stretch",
                  )}
                />
              </div>
            </div>
            <NavigazioneInBasso sezioni={sezioni} />
          </SidebarInset>
        </SidebarProvider>
      </IntestazioneProvider>
    </TooltipProvider>
  )
}
