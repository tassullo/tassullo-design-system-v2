# DECISIONI — **Tassullo Design System 2.0**

> Registro delle decisioni tecniche accertate **sul campo**, con la prova che le sostiene. Serve a non ridiscuterle e a non riscoprirle: quando una scelta qui dentro contraddice `PIANO.md`, vince questo file, e la contraddizione è annotata esplicitamente.
> Le decisioni **di progetto** (D1–D9) vivono in `PIANO.md` §4 e nella tabella di `CHECKLIST.md`; qui stanno gli accertamenti tecnici che le attuano.

---

## 1. Come si seleziona la variante Base UI (accertato in M0.2, 2026-09-07)

**Conclusione: il campo esiste, e sta in `components.json`.** È il campo **`style`**, che codifica insieme la libreria di primitive e il preset visivo, nella forma `<base>-<preset>`. Nel nostro caso:

```json
{ "style": "base-nova" }
```

Si imposta **una volta sola, a `init`**, e da quel momento vale per **ogni** `shadcn add` successivo — che infatti **non** ha un'opzione per cambiarla.

```bash
npx shadcn@latest init --base base --preset nova --yes
```

- `-b, --base <base>` — la libreria di primitive: **`base`** (Base UI), `radix`, `aria`. È il flag che attua D9.
- `-p, --preset <name>` — il preset visivo: `nova` (Lucide / Geist), `vega`, `maia`, `lyra`, `mira`, `luma`, `sera`, `rhea`, oppure `custom`. Senza questo flag la CLI **apre un prompt interattivo** e il comando si blocca: in una sessione non interattiva va sempre passato.
- Attenzione al nome: il preset si passa come `nova`, **non** come `base-nova` (`base-nova` è il valore che finisce scritto in `components.json`, non l'argomento della CLI; passarlo dà `Invalid preset`).

**Rettifica a `PIANO.md` §0bis.** Il piano afferma che «`components.json` non ha un campo che le seleziona» e che «la scelta si fa componente per componente, quindi la coerenza è a carico nostro». Con la CLI **4.21.0** non è più così: la scelta è **di progetto**, dichiarata una volta e applicata automaticamente. La decisione D9 (Base UI) resta identica nella sostanza e nelle motivazioni; cambia in meglio il modo in cui si fa rispettare — non è più disciplina a ogni comando, è configurazione. La regola operativa del `CLAUDE.md` va letta di conseguenza: non "ricordarsi di scegliere Base UI a ogni `add`", ma **"non cambiare `style` in `components.json`"**.

**Come si verifica** che una primitiva sia davvero Base UI: si guarda l'import in cima al file generato.

```
registry/tassullo/ui/button.tsx →  import { Button as ButtonPrimitive } from "@base-ui/react/button"
```

e in `package.json` compare la dipendenza **`@base-ui/react`** (^1.8.0), non `radix-ui` né `react-aria-components`.

**Se un giorno servisse l'eccezione del calendario** (unica prevista da D9, M2.7): non esiste un `--base` su `add`, quindi la variante React Aria di quel solo componente andrà presa per indirizzo esplicito dal registry `aria`, oppure copiata a mano. Da verificare nel task, non prima.

---

## 2. Preset `nova`: cosa porta con sé, e cosa ne sopravvive

`nova` = icone **Lucide** + font **Geist**. La scelta del preset è quasi indifferente per noi, perché la FASE 1 riscrive comunque i token; è stato preso il preset che la CLI stessa accoppia a `--defaults`. Cosa resta e cosa cade:

| Cosa | Destino |
|---|---|
| icone **Lucide** (`lucide-react`, `iconLibrary: "lucide"`) | **resta** — è il default shadcn e non c'è motivo di divergere |
| font **Geist** (`@fontsource-variable/geist`, importato in `src/index.css`) | **caduto in M1.2**: import rimosso e pacchetto disinstallato; lo stack Tassullo dichiara `'Replicall'` con degrado a font di sistema, e il `.woff` non si distribuisce (D3) |
| palette `neutral` in `:root` / `.dark` di `src/index.css` | **caduta in M1.2**: `src/index.css` non dichiara più alcun token, importa `registry/tassullo/theme/tassullo-theme.css`. Il blocco `.dark` è di M1.3 |
| `--radius: 0.625rem` | **resta il valore, cambia il significato** (M1.2): in shadcn `--radius` è il gradino `lg`, che nel v1 vale proprio 10px. I 6px del v1 sono `--radius-md`, sovrascritto esplicitamente insieme a `--radius-sm` |
| blocco `@theme inline` con le coppie `--color-*` | **resta come struttura**, cambiano i valori (M1.2): ora è **generato** dalle chiavi della palette, così un token nuovo si espone da sé |
| `@custom-variant dark (&:is(.dark *))` | **resta** |

---

## 3. Prerequisiti d'ambiente (rilevati in M0.2, 2026-09-07)

| Cosa | Versione in uso | Nota |
|---|---|---|
| Node | **v26.4.0** | richiesto da Vite 8 |
| npm | **11.17.0** | |
| CLI shadcn | **4.21.0** | **non si installa**: `npx shadcn@latest <comando>`, per progetto |
| Vite | 8.2 | dal template `react-ts` di `create-vite` 9.2.0 |
| React | 19.2 | + `@types/react` 19.2 |
| TypeScript | 6.0 | vedi §5, la deprecazione di `baseUrl` |
| Tailwind CSS | 4.3 | con `@tailwindcss/vite` |

Il quadro completo dei prerequisiti, comprese le verifiche dell'MCP, si chiude in **M0.4**.

---

## 4. Aliases: le primitive atterrano nel registry, non in `src/`

`init` propone gli alias di una **app consumer** (`@/components/ui`, `@/lib/utils`). Qui non siamo un'app: siamo il registry. Gli alias sono stati riscritti in `components.json` verso `registry/tassullo/`, coerentemente con la mappa del repo di `PIANO.md` §1 e con la regola del `CLAUDE.md` ("gli import interni al registry usano sempre `@/registry/...`"):

```json
"aliases": {
  "components": "@/registry/tassullo",
  "ui":         "@/registry/tassullo/ui",
  "lib":        "@/registry/tassullo/lib",
  "utils":      "@/registry/tassullo/lib/utils",
  "hooks":      "@/registry/tassullo/hooks"
}
```

Effetto verificato: `npx shadcn@latest add button` scrive `registry/tassullo/ui/button.tsx`, non `src/components/ui/button.tsx`. Senza questa correzione le nove sessioni della FASE 2 avrebbero prodotto file nel posto sbagliato, da spostare a mano uno per uno.

**Nota sulle icone.** Il registry **non distribuisce un set di icone**: l'icon set è Lucide (`lucide-react`, `"iconLibrary": "lucide"`), e le taglie `icon`, `icon-xs`, `icon-sm`, `icon-lg` sono già dentro la cva del `button` insieme al dimensionamento automatico degli `svg` figli. Conseguenza identica a quella di `cn` qui sotto, e da fissare nello stesso posto (**M5.1**): ogni item del registry che usa un'icona deve dichiarare **`lucide-react`** fra le proprie `dependencies` npm, altrimenti l'app consumer non compila. La copertura in story del bottone con icona è di **M2.1**; la verifica che la densità non deformi le icone dentro i bottoni è di **M1.4**.

**Nota su `cn`.** In shadcn 4.x `cn` è diventato un **pacchetto npm** (`cn`), e le primitive generate lo importano direttamente (`import { cn } from "cn"`), **non** dall'alias `utils`. Il nostro `registry/tassullo/lib/utils.ts` è oggi un semplice re-export (`export { cn } from "cn"`), tenuto perché è ciò che `PIANO.md` §1 prevede in mappa e perché resta il posto giusto per le utility nostre. Conseguenza da ricordare in FASE 5: ogni item del registry che usa `cn` deve dichiarare `cn` fra le `dependencies` npm, altrimenti l'app consumer non compila.

---

## 5. `baseUrl` è deprecato in TypeScript 6.0

Gli alias si dichiarano con i soli `paths`, **senza** `baseUrl`: TS 6.0 emette `TS5101` su `baseUrl` ("deprecated and will stop functioning in TypeScript 7.0"), e i `paths` relativi non ne hanno bisogno. I `paths` sono ripetuti in `tsconfig.json` (che è il file letto dalla CLI shadcn) e in `tsconfig.app.json` (che è quello che compila davvero).

L'ordine conta anche in `vite.config.ts`: `@/registry` è un sottopercorso di `@`, quindi va risolto **prima**. Per questo gli alias Vite sono scritti come array ordinato e non come oggetto.

---

## 6. La densità touch: due leve, e i valori (chiuso in M1.4, 2026-09-07)

**Come nasce il rilievo.** `PIANO.md` calcolava la densità partendo da un bottone di default `h-9` (36px) e proponeva `--spacing: 0.3125rem`. Nel preset corrente il default **è `h-8`, misurato a 32px** (`lg` è `h-9`, `sm` `h-7`, `xs` `h-6`): quella formula avrebbe dato 40px, sotto i 44 richiesti. Il meccanismo del piano regge — la densità resta poche dichiarazioni e non tocca nessuna primitiva — ma il valore andava ricalcolato misurando. Fatto in M1.4.

**Il valore è `--spacing: 0.375rem` (6px), cioè ×1.5.** Porta il bottone di default a **48px**. La strada alternativa, `0.34375rem` (×1.375), bastava per i 44px di Apple ed era il minimo indispensabile; è stata scartata per due ragioni misurate:

- **48px è l'altezza che il v1 dà a `.btn` in touch**, in produzione in cantiere da due anni. Riprodurla non è ossequio al v1: è l'unico dato di campo che abbiamo, ed è anche il minimo di Material.
- **Il fattore 1,375 lascia mezzi pixel su ogni gradino dispari** — `h-7` a 38,5px, `h-9` a 49,5px. A 6px tondi ogni gradino cade su un intero: xs 36, sm 42, default 48, lg 54, icona 24. Misurati a video, non calcolati.

La terza strada del rilievo originale — *adottare `lg` come taglia di default in densità touch* — è stata scartata prima di misurare: cambierebbe il default di un componente, cioè il gradino 2 della regola 4bis, e obbligherebbe ogni app a scrivere `size` diversi a seconda della densità. La densità deve restare una riga nell'`index.html`.

**La seconda leva è la tipografia, e serviva perché `--spacing` non la tocca.** In touch la scala sale di **×1.08 arrotondato al pixel**: dopo M1.6 (§30) fa 12→13, 13→14, 15→16, 16→17, 19→21, 27→29, 31→33, e i valori touch sono **derivati** da quella formula invece che scritti a mano. Il fattore non è scelto a occhio — è quello che riproduce il passo del v1, che in touch alzava il testo del bottone di **un gradino** della scala (13px → 14px, che nella scala di M1.6 è `--text-sm` → `--text-base`). Applicato all'intera scala dà esattamente «il gradino successivo» dove i gradini distano 1px, e prosegue con la stessa proporzione sui titoli, dove i gradini sono più larghi e uno scatto secco romperebbe la gerarchia. Non ×1.5 come i bersagli: un bersaglio deve crescere del 50% per stare sotto un dito guantato, un testo a 13px è già leggibile e portarlo a 20px non lo migliora — rompe le colonne.

**Il trabocchetto che rende possibile la seconda leva: `@theme inline` cuoce i valori.** Con `inline` Tailwind emette `.text-sm { font-size: 12px }`, il valore risolto in compilazione: ridichiarare `--text-sm` a runtime non cambierebbe nulla, e il difetto sarebbe **muto** — nessun errore, il testo semplicemente non scatta. La scala tipografica è stata quindi spostata in un `@theme` **semplice**, che emette `font-size: var(--text-sm)`. I colori restano `inline`, perché lì l'indirezione serve al contrario (`--color-primary: var(--primary)`) e la densità non li tocca. Verificato leggendo il CSS compilato prima e dopo.

**Esistono due blocchi, `touch` e `normale`.** Il secondo non è un doppione dei valori di `@theme`: senza, la densità saprebbe solo crescere, e non si potrebbe rimettere la densità normale *dentro* un sottoalbero touch — che è la sola forma in cui le due si guardano affiancate (pagina `Tema/Densità` della style guide). Stesso motivo per cui il chiaro si emette anche su `.light` (§ modalità scura, M1.3). I due blocchi escono da **una sola costante** nello script: due elenchi scritti a mano divergerebbero al primo ritocco.

**Dove sta.** Nel tema generato, `registry/tassullo/theme/tassullo-theme.css`, e non più in `src/index.css` dov'era in via provvisoria da M0.3. La densità è un token: se sta nel workbench e non nel tema, le app che installano `registry:theme` non la ricevono. L'attributo vale su qualunque elemento — i due token si ereditano — e `<body data-density="touch">`, la forma letterale del v1, è stata verificata identica.

**Cosa non scala, verificato a video in entrambe le densità:** raggi (`rounded-md` resta 6px), larghezze dei bordi (1px), `max-w-page` (1180px), la scala `--container-*` di Tailwind da cui vengono `max-w-md` e simili. Cresce il respiro dentro il contenitore, non il contenitore.

**Le due eccezioni accertate, entrambe fuori da M1.4 e annotate dove verranno lette:**

- **La sidebar non si allarga.** `SIDEBAR_WIDTH` (`16rem`), `SIDEBAR_WIDTH_ICON` (`3rem`) e `SIDEBAR_WIDTH_MOBILE` (`18rem`) sono costanti JavaScript in `sidebar.tsx`, passate come `style` inline: non derivano da `--spacing` e restano identiche. In touch le voci del menu passano da 32 a 48px dentro una colonna che resta 256px, e il rail collassato — 48px — viene riempito esattamente da un `SidebarMenuButton` da 48px, senza margine. Si chiude in **M2.5**, dove la sidebar si installa; il rimedio non richiede di patchare il componente, perché `SidebarProvider` accetta uno `style` che sovrascrive le tre variabili.
- **La taglia `sm` del bottone non segue lo scatto tipografico**, perché usa `text-[0.8rem]` — un valore arbitrario ereditato da shadcn, quindi fuori dai token. Resta 12,8px in entrambe le densità. È già uno dei quattro rilievi in carico a **M2.1**, e ora si sa che costa anche questo.

## 7. Strade da non imboccare

- **`shadcn/create` e i preset con codice breve** (`ui.shadcn.com/create`, `apply a2r6bw`): sono un configuratore visuale per chi deve *inventarsi* una palette da zero. La palette Tassullo è già vincolata al sito istituzionale: qui si traducono token esistenti. Il canale giusto per il tema è `registry:theme` e basta (`PIANO.md`, M1.5).
- **Registry npm**: non se ne fa uno. Il modello è GitHub-as-registry — nessun server, nessun publish, nessun token nei CI — che è il vincolo storico dello studio e già il modo in cui il v1 si distribuisce.
- **Mischiare le librerie di primitive**: Base UI e basta (D9). Con `style` in `components.json` non è più nemmeno una tentazione: è una modifica esplicita a un file di configurazione.


---

## 8. Storybook: cosa è stato tenuto di ciò che `init` porta (M0.3, 2026-09-07)

`npx storybook@latest init` (Storybook **10.6**) installa più di quanto il piano chieda. Cosa resta e perché:

| Pacchetto | Destino | Motivo |
|---|---|---|
| `@storybook/addon-a11y` | **tenuto** | axe-core su ogni story: è la ragione per cui il piano sceglie Storybook |
| `@storybook/addon-docs` | **tenuto** | regge le pagine `.mdx` della style guide e gli autodocs |
| `@storybook/addon-themes` | **aggiunto a mano** | non è nel set di `init`; è l'interruttore chiaro↔scuro chiesto dal piano |
| `@chromatic-com/storybook` | **rimosso** | Chromatic è un servizio a parte e non serve (`PIANO.md`, M0.3) |
| `@storybook/addon-mcp` | **rimosso** | fuori piano; l'MCP del progetto è quello di shadcn (M0.4) |
| `@storybook/addon-vitest` + `vitest`, `playwright`, `@vitest/*` | **rimossi, da rimettere in M2.9** | è il meccanismo con cui `a11y.test = 'error'` fa fallire la CI, cioè esattamente il gate di M2.9. `init` lo lascia a metà (nessun `vitest.setup.ts`, e la configurazione che scrive in `vite.config.ts` va rimossa se i pacchetti non ci sono): mezzo configurato è peggio di non configurato |

**Attenzione in M2.9**: `init` **riscrive `vite.config.ts`** aggiungendo un blocco `test.projects` con `storybookTest` e il provider Playwright. Qui è stato ripristinato a mano il file di M0.2. Quando l'addon si rimetterà, il blocco va rimesso con lui.

**Il viewport non è un addon.** Da Storybook 9 è nel core: si configura con `parameters.viewport.options` e `initialGlobals.viewport`. Il piano lo elenca fra gli addon perché era così fino a Storybook 8.

**Story demo.** `init` scrive `src/stories/` con Button/Header/Page e i loro `.css` — la stessa insidia dei CSS demo del template Vite (regola 4 di INTEGRAZIONE.md v1). Cancellati per intero.

**Dove vivono le story**: `registry/**/*.stories.tsx` accanto al componente, e `stories/**` in root per le pagine trasversali della style guide (`PIANO.md` §1). L'ordine delle sezioni — Introduzione, Tema, Primitive, Blocchi, Pagine — è fissato con `parameters.options.storySort`.

---

## 9. L'indirizzo del registry locale: `file://` non basta (M0.4, 2026-09-07)

**Il punto più importante emerso in questo task**, perché contraddice un'assunzione che `PIANO.md` fa in due posti (M5.2 «funziona col registry locale via percorso di file» e M5.5 «percorso di file locale finché il repo è sul Mac»).

Il campo `registries` di `components.json` accetta un **URL con segnaposto `{name}`**. Provate tutte le forme di percorso locale, con la CLI 4.21.0:

| Forma | Esito |
|---|---|
| `./public/r/{name}.json` (relativa) | ❌ `Invalid URL` |
| `/Users/…/public/r/{name}.json` (assoluta) | ❌ `Invalid URL` |
| `file:///Users/…/public/r/{name}.json` | ❌ `Request to file://… failed, reason: not implemented... yet...` |
| `http://localhost:5180/r/{name}.json` | ✅ funziona |

Il `file://` è **riconosciuto ma non implementato** dal fetcher della CLI. Attenzione alla distinzione, perché non è la stessa cosa:

- **Installare** un item da un percorso locale **funziona**: `npx shadcn@latest add ./public/r/button.json`. Un percorso di file è un indirizzo valido per `add`.
- **Sfogliare** un registry (`list`, `search`, e quindi **tutto l'MCP**) **no**: quei comandi risolvono l'indice chiedendo `<base>/registry.json` via rete, e su `file://` si fermano.

**Soluzione adottata, senza aggiungere strumenti**: il registry compilato vive in `public/r/`, e **il dev server di Vite serve `public/` alla radice**. Il workbench è quindi già il server del registry:

```jsonc
// components.json
"registries": { "@tassullo": "http://localhost:5180/r/{name}.json" }
```

Conseguenza operativa da tenere a mente per tutte le FASI 2–4: **per sfogliare il registry Tassullo dall'MCP il workbench deve essere in esecuzione** (`npm run dev`, porta 5180 da `.claude/launch.json`). Se l'MCP risponde che il registry Tassullo è vuoto o irraggiungibile, la prima cosa da controllare è che il server sia su, e la seconda che `npm run registry:build` sia stato rilanciato dopo l'ultima modifica agli item.

**Ricaduta su M5.5 (passo 0 su Anagrafe).** La guida non potrà dire "metti il percorso della cartella": dovrà dire o *"tieni acceso il workbench del design system e punta a `http://localhost:5180/r/{name}.json`"* — scomodo, perché lega Anagrafe a un server acceso su un'altra cartella — oppure, più sensatamente, rimandare il passo 0 a **D4 chiusa**, quando l'indirizzo diventa `tassullo/tassullo-design-system-v2` con il tag e il problema sparisce. La scelta si fa in M5.5; qui basta sapere che l'ipotesi "percorso di file locale" del piano **non regge** per il caso d'uso che a M5.5 interessa (consultare, non installare).

### Il registry si compila prima di essere sfogliato

`registry.json` (le sorgenti) non è ciò che la CLI legge: legge i JSON compilati in `public/r/` prodotti da **`npm run registry:build`** (`shadcn build`), uno per item più un `registry.json` di indice. **`public/r/` va committato**: è l'artefatto che, a D4 chiusa, GitHub servirà come registry. Non è un file generato da ignorare.

In M0.4 `registry.json` è nato con **un solo item, `button`**, come collaudo: il piano lo prevede in bozza a M1.5 e completo a M5.1, ma senza almeno un item il criterio di accettazione di M0.4 ("dall'MCP si elencano gli item del registry Tassullo") non sarebbe verificabile.

### Il server MCP: cosa espone

`npx shadcn@latest mcp init --client claude` scrive un `.mcp.json` di tre righe che lancia `npx shadcn@latest mcp`. Il server (`shadcn 1.0.0`) espone **sette** strumenti, non tre come dice `PIANO.md` §0bis:

`get_project_registries`, `list_items_in_registries`, `search_items_in_registries`, `view_items_in_registries`, `get_item_examples_from_registries`, `get_add_command_for_items`, `get_audit_checklist`.

Verificato interrogando il server direttamente via JSON-RPC su stdio, senza passare da un client: vede **entrambi** i registry — `@tassullo` (1 item, locale) e `@shadcn` (216 item). La sostanza di §0bis resta corretta (elencare, cercare, installare, e solo lato consumo); il conteggio no.

**Difetto cosmetico a monte**, da non scambiare per un guasto della nostra configurazione: nell'output degli strumenti di ricerca il campo *Add command* stampa `[object Promise]` (una promise non attesa nel codice della CLI). I risultati sono corretti; è solo l'etichetta del comando a essere illeggibile.

---

## 10. Quando il v1 non entra nella forma shadcn (2026-09-07)

**La priorità è usare shadcn com'è.** Un componente proprio, o un componente nostro che ne avvolge uno di shadcn, è l'**ultima** risorsa e **non si adotta di iniziativa**: si propone a Francesco e si aspetta la sua conferma. La scala completa è la regola **4bis** del `CLAUDE.md`; qui si registra il **ragionamento** di ogni caso, mentre `registry/componenti-propri.json` ne tiene la riga formale ed è ciò che `npm run check:registry` legge per ammettere il file.

Il gradino che si salta più facilmente è il **terzo**, e va detto esplicitamente perché è il meno istintivo: **prima di aggiungere qualcosa a shadcn, si valuta di togliere qualcosa al v1.** Il v1 non è la specifica: è il punto di partenza, ed è nato prima che ci fosse una libreria di primitive a cui appoggiarsi. Se shadcn risolve un pattern in modo diverso ma equivalente, quasi sempre conviene accogliere il suo — costa una decisione una volta, mentre mantenere il nostro costa a ogni aggiornamento, per sempre. Il caso già visto in M1.2 è istruttivo nella direzione opposta: il terzo livello di testo del v1 (`--color-text-hint`) non è stato "portato con un componente apposta", è stato **eliminato**, perché non reggeva il contrasto. Quello è il gradino 3 applicato bene.

Perché la conferma sia utile, la proposta deve dire **cosa è stato provato** ai gradini 1–3 e perché non è bastato — non "shadcn non ce l'ha", ma quale componente shadcn è stato guardato, come lo risolve, e cosa esattamente si perderebbe accogliendolo.

### Registro

*Nessun componente proprio, al 2026-09-07.* Tutto ciò che c'è nel registry viene da shadcn, con forma intatta.

| file | cosa fa | strada shadcn provata, e perché non basta | approvato da | data |
|---|---|---|---|---|
| — | — | — | — | — |

---

## 11. Come si distribuisce il tema: cosa il canale `registry:theme` sa fare, e cosa **fa in silenzio** (M1.5, 2026-09-08)

Un item `registry:theme` ha due modi di consegnare CSS, e il piano (§M1.5) li chiedeva **entrambi**: `cssVars` per `theme`/`light`/`dark`, più il file CSS con `target` sul CSS globale dell'app. Provati tutti e due su un'app Vite+React+Tailwind v4 costruita apposta (shadcn CLI **4.21.0**), con questi esiti.

### `cssVars`: dove finisce ciò che ci si mette

| campo | dove la CLI lo scrive | uso per noi |
|---|---|---|
| `cssVars.light` | fonde nel `:root` **esistente** dell'app | ✔ funziona |
| `cssVars.dark` | fonde in `.dark` | ✔ funziona |
| `cssVars.theme` | fonde in **`@theme inline`** | ✘ **inservibile per la tipografia** |

L'ultima riga è la ragione per cui `cssVars` da solo non basta. `@theme inline` cuoce il valore dentro l'utility (`.text-sm{font-size:12px}`): la scala tipografica ci finirebbe dentro e la **densità smetterebbe di scattare**, che è esattamente il difetto muto già accertato in M1.4 (§6). Non esiste un campo che scriva in un `@theme` **semplice**.

### `css`: regge i selettori, e **butta via `@theme`**

Il campo `css` accetta at-rule e selettori arbitrari e li accoda al CSS globale. `.light { … }`, `[data-density="touch"] { … }`, `@utility …` passano. `@theme` **no**, in due modi diversi e tutti e due cattivi:

- `css: { "@theme": { "--text-md": "13px" } }` **da solo**: nessun errore, nessuna riga scritta. Sparisce.
- lo stesso, **insieme a qualunque altra chiave**: la CLI muore e **non installa niente** — `update-css: <css input>:1:7: Unknown word 13px`, perché costruisce `.temp{13px}` (sotto un'at-rule si aspetta selettori annidati, non dichiarazioni).

Un canale che a seconda del contorno o tace o esplode non è un canale.

### `files` con `target`: funziona, e il `target` sul CSS globale **distrugge l'app**

Un file `registry:theme` con `target` viene copiato dove dice il target (senza target atterra in `components/`). Ma il `target` che il piano indicava — il CSS globale dell'app — **sostituisce il file, non ci si fonde**: `src/index.css` è rimasto una riga, `@import "tailwindcss"` compreso. **`PIANO.md` §M1.5 è rettificato qui.**

Nessuna delle due vie aggiunge da sé l'`@import` del file copiato… tranne per una scoperta utile: **`css: { "@import \"./tassullo-theme.css\"": {} }` funziona**, e la CLI lo mette al posto giusto, subito dopo `@import "tailwindcss"` e prima di `:root`.

### La forma adottata

```jsonc
{
  "name": "tema", "type": "registry:theme",
  "files": [{ "path": "registry/tassullo/theme/tassullo-theme.css",
              "type": "registry:theme", "target": "src/tassullo-theme.css" }],
  "css": { "@import \"./tassullo-theme.css\"": {} },
  "docs": "…"
}
```

Il tema viaggia **come file intero**, non come elenco di variabili. Tre ragioni, in ordine di peso:

1. **Il `@theme` semplice della tipografia esiste solo così.** È il vincolo che decide.
2. **Una sola rappresentazione.** Con `cssVars` la palette starebbe due volte nel repo — nella costante di `scripts/hex-to-oklch.ts` e nel JSON dell'item — e due elenchi divergono al primo ritocco. Col file, la fonte resta una e l'item punta al suo output.
3. **I commenti arrivano.** Le due trappole (`--primary` vs `--accent`, mai `--primary` sul testo) viaggiano col tema invece di restare qui.

### Il commento che non arriva

> **Rettificato il 2026-09-23 (§58).** Non è `shadcn build` e non è il solo primo commento: è `shadcn add`, e toglie **tutti** i commenti di testa. Le istruzioni per chi installa stanno ora dentro la prima regola del file.

`shadcn build` **scarta il primo commento** del file: 379 righe in casa, 357 nell'app, e la differenza è tutto e solo il blocco di testa. Il rimedio è la disposizione, non un accorgimento: il **primo** commento contiene ciò che vale solo dentro il repo («generato da, non modificare a mano»), il **secondo** ciò che deve leggere chi installa. Chi tocca `buildTheme()` in `scripts/hex-to-oklch.ts` deve saperlo, ed è scritto lì dentro.

### Il passo a mano che resta, e perché non è nascosto

Il file è importato **prima** del `:root` che l'app si porta da `shadcn init`: in CSS, a parità di specificità, vince l'ultimo, quindi **la palette di partenza di shadcn copre quella Tassullo**. Non c'è modo di evitarlo dal lato del registry senza duplicare la palette nell'item (che è il punto 2 qui sopra). Si toglie a mano, ed è un blocco solo.

Perché non sia un difetto silenzioso, l'istruzione sta nel campo **`docs` dell'item, che la CLI stampa a fine installazione** — verificato — e nel commento di testa del file. Ricaduta su **M5.5**: è il primo passo della guida di migrazione, ed è già misurato.

### Prova d'installazione (M1.5, end-to-end, in locale)

`npx shadcn@latest add @tassullo/tema` da un'app Vite+React+Tailwind v4 vuota, registry servito dal workbench su `http://localhost:5180/r/`:

- file creato in `src/tassullo-theme.css`, `@import` aggiunto in `src/index.css` al posto giusto, `docs` stampato;
- tolto a mano il blocco di `init`, `vite build` compila: `.text-title{font-size:var(--text-title)}` e `.text-md{font-size:var(--text-md)}` — cioè la **tipografia resta una variabile e la densità scatta** — `.max-w-page{max-width:1180px}`, i blocchi `[data-density=touch]` e `[data-density=normale]` presenti, `.dark` presente, `bg-primary` / `text-accent-ink` / `bg-sidebar` risolti;
- ri-lanciando il comando l'`@import` **non** viene duplicato.

---

## 12. Il font: lo stack è quello del v1, e la style guide lo mostrava sbagliato (2026-09-08)

**Geist non è mai stato il font del v2.** Arrivava col preset `nova` ed è caduto in M1.2 — import rimosso, pacchetto disinstallato (§2, riga «font Geist»). Riverificato: nessuna dipendenza `geist` in `package.json`, nessuna occorrenza in `src/`, `registry/`, `stories/`, `.storybook/`, `index.html`.

**Lo stack è quello del v1, carattere per carattere.**

| | v1 (`theme.css`) | v2 (`tassullo-theme.css`) |
|---|---|---|
| sans | `'Replicall', -apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif` | identico |
| mono | `ui-monospace, SFMono-Regular, Menlo, Consolas, monospace` | identico |

Cambia solo il **nome del token** — `--font-family` → `--font-sans`, che è lo spazio dei nomi di Tailwind/shadcn — più `--font-heading`, alias di `--font-sans`, coerente con la regola del v1: la gerarchia si costruisce con corpo e peso, non cambiando famiglia. Non c'era quindi nessun font da scegliere.

### Il buco vero: nessuna app carica Replicall, Studio compresa

Non esiste un file del font in nessuno dei due repo, **nemmeno Anagrafe dichiara un `@font-face`**, e **Studio nemmeno**: interrogata l'app in produzione (`thankful-pond-01a649603.7.azurestaticapps.net`), `--font-family` è lo stack v1 identico, ma `document.fonts` è **vuoto** e i fogli di stile caricati contengono **zero `CSSFontFaceRule`**. Studio rende quindi in `-apple-system`, cioè San Francisco su un Mac e Segoe UI su Windows — non in Replicall. Il font istituzionale **non ha mai reso in nessuna app Tassullo**, e su una macchina qualsiasi (un cliente, un telefono) non renderà comunque, perché nessuno lo serve.

Il workbench non lo caricava, quindi Storybook — la pagina che deve dire *come le cose appaiono* — mostrava la tipografia nel font di sistema. Proprio dove la scala a sette gradini di M1.4 è stata tarata, e dove altezza-x e larghezze decidono se una colonna regge.

### I pesi disponibili sono tre, e il design system ne usa due che non ci sono

`tassullo.it` dichiara Replicall in **300 Light, 400 Regular, 700 Bold** — `.otf` dal CDN Webflow (`ReplicaLL-Light/Regular/Bold.otf`), letto dalle sue `@font-face`. E non è che il sito ne usi solo alcuni: **Medium e Semibold non esistono nel carattere.** Replica LL (Lineto) ha quattro pesi — `ReplicaLL-Light` 300, `-Regular` 400, `-Bold` 700, `-Heavy` **900** — più i corsivi `-LightItalic`, `-Italic`, `-BoldItalic`, `-HeavyItalic`, e un `ReplicaMonoLL-Regular` a parte. Verificato due volte e in due modi: sulla pagina della fonderia e sui nomi degli asset che quella pagina pubblica.

Il v1 costruisce però la gerarchia su **600** (×13 in `components.css`/`theme.css`/`styleguide.html`) e **500** (×2), e il v2 su `font-semibold` (×14) e `font-medium` (×3). Con la sostituzione prevista dal CSS — sopra 500 si sale, da 400 a 500 si scende — il risultato è:

| scritto | reso con Replicall |
|---|---|
| `font-medium` (500) | **400 Regular** — indistinguibile dal corpo del testo |
| `font-semibold` (600) | **700 Bold** |

Non è un guasto: è una gerarchia che, col font vero, ha **due gradini invece di quattro**. Va guardata prima di essere cotta dentro quaranta componenti — ed è la ragione più forte per caricare il font nel workbench adesso. **In carico a M2.1** (`typography`), che è il task che deve «riprodurre la scala v1».

Il gradino da cui ripartire c'è, ed è **Heavy 900**: un peso che il carattere offre e che né il sito né il v1 hanno mai usato. È dichiarato nel workbench apposta, perché la decisione di M2.1 si prenda vedendolo e non immaginandolo. (900 e non 800: è il valore che i file dichiarano nella propria `OS/2.usWeightClass`, letto con `fontTools`. La stima precedente era sbagliata.)

Nota di rilievo per le app: lo screenshot di Studio mostra testo **in corsivo** (le note di misurazione del computo). Senza il file corsivo il browser inclina il tondo per conto suo — un falso corsivo, che è cosa diversa dal `ReplicaLL-Italic` disegnato. Per questo i corsivi 400 e 700 sono fra i file richiesti.

**Questo è indipendente da D3.** D3 riguarda ciò che il **registry distribuisce**; qui si tratta di ciò che il **workbench renderizza**.

### Un formato solo non copre i tre canali (2026-09-08)

`woff2` è un formato **di consegna al browser** e non lo legge nient'altro: né reportlab, né Word, né macOS. Il font desktop non è quindi un ripiego rispetto al `woff2` — è il **sopra-insieme**: da un `.ttf`/`.otf` si ricava tutto, compreso il `woff2`; dal `woff2` si ricava solo il browser.

I tre canali Tassullo, e cosa vuole ciascuno:

| canale | come si genera | formato che serve |
|---|---|---|
| interfaccia (workbench, app) | `@font-face` | **`.woff2`** (o `.otf`, come fa oggi tassullo.it) |
| **PDF** | **reportlab server-side** — Anagrafe, `docs/PIANO.md`: «Niente HTML-to-PDF» | **`.ttf`**, e solo `.ttf` |
| Word | `python-docx` | **nessuno**: non incorpora font |

**Il vincolo del PDF è duro e misurato.** `reportlab.pdfbase.ttfonts.TTFont` accetta solo contorni TrueType. Provato (reportlab 5.0.1): `Arial.ttf` e `Georgia.ttf` si registrano; `STIXGeneralItalic.otf`, che ha contorni CFF come ogni `.otf` di fonderia, fallisce con

```
TTFError: postscript outlines are not supported
```

I file che tassullo.it serve sono `.otf` (`ReplicaLL-Regular.otf` ecc.), quindi **non sono utilizzabili per i PDF così come sono**. O si chiede a Roberto il `.ttf`, o si converte con `fontTools` (`cu2qu`, cubiche → quadratiche: è una vera riscrittura dei contorni, e va chiesto se la licenza la permette).

**Word non è una questione di formato.** `python-docx` non sa incorporare font: il `.docx` **nomina** il carattere, e chi lo apre lo vede solo se ce l'ha installato. È esattamente la ragione per cui il template del v1 usa **Arial** («Word non garantisce il rendering di font non di sistema senza incorporarli nel file», `docx/README.md`). **Quella scelta resta**, e non va riaperta pensando che un file di font la risolva: non la risolve.

**Installare il font sul Mac non aiuta il PDF.** I PDF di Anagrafe li genera il backend su Azure: il font deve essere un file che *quel* processo legge e incorpora. Un'installazione locale serve a Francesco e a Roberto per lavorare, a nessun altro.

Ricaduta di licenza, da chiarire con Roberto insieme ai file: incorporare in PDF e generare da un server sono usi che le licenze delle fonderie trattano separatamente dal desktop e dal web.

### La conversione OTF → TTF, fatta e verificata (2026-09-08)

Autorizzata da Francesco. **Nota di licenza, che resta aperta:** la conversione *modifica il file del font*, quindi va confermata con Lineto insieme all'altra domanda — la generazione da server.

Lo strumento è **`scripts/otf2ttf.py`**, tenuto nel repo perché una conversione il cui script si butta non è ripetibile: le cubiche di Bézier del CFF diventano quadratiche con `cu2qu`, e nient'altro cambia. Prodotti in `public/fonts/ttf/`, anch'essi fuori dal repo, da copiare a mano dove gira la generazione dei PDF.

**Due trappole silenziose, entrambe prese sul campo** — e sono la ragione per cui lo script vale più della cartella che produce:

- `maxp.compile()` esplode se i bordi dei glifi non sono stati ricalcolati: `AttributeError: 'Glyph' object has no attribute 'xMin'`. Rumoroso, quindi innocuo.
- La `post` di un OTF è **v3.0, che i nomi dei glifi non li memorizza** — stanno nel charset del CFF, che qui si butta. Senza passare a v2.0 prima di salvare, metà famiglia si riapre come `glyph00638` e le alternative stilistiche (`a.ss02`) perdono il nome. **Questa non dà nessun errore**: la prima conversione era già "riuscita" e i file già registrati da reportlab quando il confronto delle metriche ha rivelato che le chiavi non coincidevano. Si scopre solo confrontando i due file.

**Cosa è stato verificato**, perché una conversione di font non si dichiara:

| controllo | esito |
|---|---|
| contorni | `glyf` su tutte e otto |
| avanzate e side bearing | **0 differenze** su 846 glifi × 8 facce — il testo non si rimpagina |
| nomi dei glifi, `cmap`, kerning GPOS | preservati |
| `OS/2` — `usWeightClass`, `fsType` | preservati |
| scarto max dei contorni | **0,16/1000 em** nel caso peggiore = 0,7 micron a 12pt (il limite garantito da cu2qu è 1/1000 em, 4 micron) |
| reportlab | registra tutte e otto |
| PDF di prova | **8 `/FontFile2`**, cioè le otto facce incorporate come sottoinsiemi TrueType; accentate italiane, euro e cifre resi corretti, verificato a video |

Il PDF di prova è `public/fonts/ttf/specimen-replicall.pdf`. **Il canale PDF è quindi aperto**, e ad Anagrafe non resta che copiare i `.ttf` e registrarli.

### La forma adottata

Otto `@font-face` in **`src/index.css`** — cioè nel workbench, non nel tema: ciò che sta in `src/` non viaggia col registry. I file vanno in `public/fonts/`, che il dev server di Vite serve sia sul workbench (5180) sia su Storybook (6006) — verificato, nessun `staticDirs` da aggiungere. I binari sono **esclusi dal repo** (`.gitignore`: `public/fonts/*` con l'eccezione del `LEGGIMI.md`; verificato mettendone uno e vedendo che `git add -A` indicizza solo il `LEGGIMI.md`).

Le facce dichiarate sono **otto**: 300, 400, 700, 900, ciascuna col suo corsivo — cioè la famiglia intera. Sono `.otf` con contorni CFF, ~157 KB l'una, perché è ciò che la licenza ha consegnato; convertirle in `.woff2` (~40 KB) modificherebbe il file, che è una domanda per Lineto e non una scelta tecnica.

Finché i file mancano, la console mostra un 404 per peso e tutto degrada al font di sistema. È il comportamento voluto — ed è anche il modo di vedere a colpo d'occhio se i file ci sono.

**Il tema distribuito non cambia:** continua a dichiarare solo lo stack e a non portare nessun binario. **D3 resta chiusa al default del v1** (lo carica l'app), e questa decisione non la riapre.

### I file sono arrivati, e la previsione si è misurata (2026-09-08)

Otto `.otf` forniti da Francesco. Ispezionati con `fontTools` prima di installarli: contorni **CFF** tutti e otto, `usWeightClass` **300 / 400 / 700 / 900**, `fsType` **4 — Preview & Print** (permesso di incorporamento *dichiarato dal file*: visualizzare e stampare sì, editing no; la tabella `name` rimanda comunque alla EULA Lineto, che è la licenza vera).

Caricati nel workbench, `document.fonts` riporta tutte e otto le facce `loaded`. E la sostituzione dei pesi, finora dedotta dalla specifica, ora è **misurata** — larghezza della stessa stringa a 40px:

| `font-weight` | larghezza | rende |
|---|---|---|
| 300 | 475.20 px | Light |
| 400 | 496.41 px | Regular |
| **500** (`font-medium`) | **496.41 px** | **Regular — identico a 400** |
| **600** (`font-semibold`) | **529.20 px** | **Bold — identico a 700** |
| 700 | 529.20 px | Bold |
| 900 (`font-black`) | 536.41 px | Heavy |

Le larghezze coincidono alla seconda cifra decimale: non è un'approssimazione, è lo stesso file. **Quattro gradini scritti, due resi**, confermato.

**Col font vero, i due gate restano verdi.** `Tema/Palette` e `Tema/Densità`: axe **0 violazioni, 0 incomplete** a 1440×900, nelle due densità. E le altezze della story `Tema/Densità` sono **identiche a quelle di M1.4** — 32px il bottone di default in normale, 48 in touch, 54 il `lg` — che è la conferma che vengono da `--spacing` e non dal carattere. Cambia il disegno delle lettere, non una misura.

### Prova del meccanismo (prima che i file arrivassero)

Messo un file di comodo al posto di un peso, `document.fonts` riporta quel peso `loaded` e gli altri `error`: i pesi presenti si attivano e i mancanti degradano **per quel peso soltanto**. Lo stack risolto sull'elemento radice parte da `Replicall`. Il file di comodo è stato rimosso. `public/fonts/` è servito sia dal workbench (5180) sia da Storybook (6006), quindi non serve toccare `staticDirs`. Il `.gitignore` è stato provato con un binario in cartella: `git add -A` indicizza **solo** il `LEGGIMI.md`.

---

## 13. I numeri nelle tabelle: `tabular-nums`, non un secondo font (2026-09-08)

Domanda di Francesco: nelle tabelle di dati — il computo metrico di Studio, gli elenchi di Anagrafe — le colonne di numeri si allineano con Replicall, o tocca passare al monospace per quelle colonne, «che si noterebbe»?

Il timore era fondato e la risposta è netta: **si allineano, con una utility, senza cambiare carattere.**

### Il fatto, letto dai file del font

Le cifre di Replicall sono **proporzionali di default** — nel Regular l'`1` è largo 380/1000 di em e il `4` ne è largo 580. Una colonna di importi scritta così non incolonna, ed è esattamente il difetto che si voleva evitare.

Ma il font dichiara la feature OpenType **`tnum`**, che sostituisce tutte e dieci le cifre con versioni a larghezza fissa. E la larghezza è **580/1000 di em su tutte e otto le facce** — Light, Regular, Bold, Heavy, tondi e corsivi. Non è un dettaglio: vuol dire che il **totale in grassetto si incolonna col corpo in tondo**, che è la cosa che serve davvero in un computo metrico.

In CSS: `font-variant-numeric: tabular-nums`, in Tailwind la utility **`tabular-nums`**. Nessun token nuovo, nessun componente nuovo — è già nel linguaggio.

### La regola, che cambia il v1

La style guide del v1 dice «Monospace solo per codici sistema **e dati tabellari**». **La seconda metà cade**; la prima resta, e vale la pena dire perché sono cose diverse: sui codici il monospace non serve a *incolonnare* — a quello basterebbe `tabular-nums` — serve a **far vedere che quella stringa non è prosa**. È un segnale, non una misura.

Il criterio operativo è una domanda sola: **la stringa si legge, o si trascrive?**

| `font-mono` — si trascrive | niente mono — si legge |
|---|---|
| codice articolo `TAS-04182-B`, numero DoP, lotto di produzione | importi, prezzi, quantità, misure |
| partita IVA, codice fiscale | date, percentuali, progressivi di riga |
| percorsi, token, hash, id tecnici | titoli, designazioni, note — prosa, e basta |

Un dettaglio che la story mostra e che conviene copiare: il codice porta anche `text-sm` e `text-muted-foreground`. Il monospace di sistema ha un'altezza-x più alta di Replicall e a parità di corpo sembra più grande — e un identificativo non deve pesare quanto la voce che identifica.

Regola scritta in `CLAUDE.md`; ricade su **M2.1** (`typography`) e **M2.4** (`table`), che porterà `tabular-nums` sulle colonne dichiarate numeriche perché le app non lo riscrivano a mano.

### La misura

Story `Tema/Cifre`, che misura invece di affermare. Stesso computo, stesse quattro voci più il totale in grassetto, reso nei due modi:

| | scarto del bordo dei decimali fra le 5 righe |
|---|---|
| default (proporzionali) | **2.38px** |
| con `tabular-nums` | **0px** |

Zero secco, riga «Sommano» in grassetto compresa. E le dieci cifre isolate: 6 larghezze diverse da 6.84px a 10.45px senza, **una sola larghezza — 10.45px** con (a `text-xl`, cioè 18px: 580/1000 × 18 = 10.44, che è la stessa misura letta dai file del font, per un'altra strada).

### Due trappole nel verificarlo

Entrambe portano a concludere che `tabular-nums` non funziona, quando funziona.

1. **`tnum` non tocca la punteggiatura.** La virgola e il punto restano proporzionali e **cambiano larghezza col peso**: 11,2px a 400 e 12,8px a 600, misurati a 40px. Quindi la larghezza dell'**intera stringa** `1.114,00` non coincide fra tondo e grassetto (72.73px contro 74.16px) anche quando le cifre sono perfettamente allineate. Le sole cifre, invece, coincidono al centesimo: 73.09px contro 73.09px.
2. **La virgola è il righello sbagliato.** Oltre a non essere tabellare è **crenata** col carattere che la precede, quindi si sposta di riga in riga. Misurando lì, la tabella tabellare risultava disallineata di 0.56px e sembrava un difetto. Il righello giusto è il **bordo sinistro del gruppo dei decimali**, ed è quello che la story usa.

### Lo zero, sui codici

Su un codice `0` e `O` si confondono, ed è il difetto che fa sbagliare una trascrizione. Il monospace di sistema li distingue di suo, quindi la regola qui sopra risolve anche questo. Se un giorno servisse un codice **nel carattere del testo**, Replicall porta la feature `zero` — in Tailwind `slashed-zero` — e funziona: verificato a video, lo zero barrato è un glifo diverso, non un'inclinazione sintetica. Oggi non si usa.

*(Il controllo su canvas non serve a verificarlo: `fontVariantNumeric` non è una proprietà di `CanvasRenderingContext2D`, quindi impostarla non fa nulla e le due varianti risultano identiche. Si guarda a video, ingrandito.)*

### Le altre feature che il font porta, e che non si usano

`zero` (zero barrato — utile sui codici, dove 0 e O si confondono), `onum` (cifre minuscole per la prosa), `lnum`, `pnum`, `frac`, `sups`, `subs`, `numr`, `dnom`, e undici set stilistici. Nessuna in uso: annotate perché esistano nella testa di chi progetta una pagina.

### Verifiche

axe-core su `Tema/Cifre`: **0 violazioni, 0 incomplete** in chiaro, in scuro e in densità touch, a 1440×900. `tsc`, `oxlint`, `build`, `build-storybook` verdi.

**Trappola d'ambiente, non di codice:** le utility del file nuovo non venivano generate affatto — `.tabular-nums` non esisteva nel CSS e anche `md:grid-cols-2` non applicava — perché il dev server di Storybook era in piedi da prima che il file esistesse e Tailwind non l'aveva ripreso. Si vede come un difetto di codice e non lo è. Riavviare il server.

### La stessa misura con Inter (rifatta il 2026-09-08, portata qui in M5.0a)

Le misure qui sopra sono di **Replicall**, il carattere di quando la sezione è stata scritta. Con il passaggio a Inter (§14) la pagina `Tema/Cifre` le ha rifatte dal DOM, e i numeri stavano finora solo in `WORKLOG.md` (voce del 2026-09-08) e in `CLAUDE.md`. In M5.0a la pagina è stata riscritta per chi legge da fuori e non li cita più a parole — li misura e basta — quindi vengono scritti qui, dove si cercano.

| | Replicall (sopra) | **Inter** |
|---|---|---|
| dieci cifre di default, a `text-xl` | 6 larghezze, 6.84–10.45px | **9 larghezze, 7,15–11,52px** |
| dieci cifre con `tabular-nums` | una sola, 10.45px | **una sola, 11,66px** |
| scarto del bordo dei decimali, default | 2.38px | **2,69px** |
| scarto del bordo dei decimali, `tabular-nums` | 0px | **0,04px** |
| virgola e punto fra peso 400 e 600 | cambiano (11,2 → 12,8px a 40px) | **stabili** |
| feature numeriche dichiarate | `zero onum lnum pnum frac sups subs numr dnom` | **`pnum frac numr dnom`** — niente `zero`, niente `onum` |

**I valori assoluti dipendono dal motore di resa, la forma no.** Riaperta nel pannello del browser dell'app il 2026-09-22 la stessa pagina dà 9 larghezze da 7,5 a 12,13px, una sola larghezza tabellare di 12,3px e uno scarto di 2,88px contro 0,04px: numeri diversi, stesso verdetto. È la ragione per cui la pagina li misura e non li scrive.

Lo **0,04px** non è un disallineamento: è l'arrotondamento del motore di resa, e la pagina lo giudica con una soglia di un quarto di pixel, tenendo sempre il numero esatto in vista. La soglia è nata proprio qui, quando un verdetto scritto «a zero secco» dichiarava ballerini i decimali per quattro centesimi di pixel.

Due conseguenze. **La trappola 1 qui sopra in Inter non scatta** — i separatori non cambiano col peso — e la pagina sceglie la frase in base alla misura invece di affermarla, perché resti vera al prossimo cambio di carattere. E **lo zero barrato non è più disponibile**: `slashed-zero` chiede la feature `zero`, che Inter non porta (§48).

---

## 14. Il carattere: Inter sullo schermo, Replica nelle stampe (deciso il 2026-09-08)

**Decisione di Francesco**, dopo il confronto misurato di cinque candidati nella demo «Carattere Tassullo». Chiude una questione che §12 aveva aperto e lasciata a M2.1.

### Cosa cambia

`--font-sans` del tema passa da `'Replicall', …` a **`'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif`**. `--font-mono` non cambia. **Replicall esce dallo stack dello schermo** e resta nelle stampe PDF.

### Perché non Replica, che è il carattere del marchio

Perché non ha i pesi che servono. Replica LL ha **300, 400, 700, 900: 500 e 600 non esistono**, e non è che manchino i file — non esistono nel carattere. Ma il design system costruisce la gerarchia proprio su quelli (`font-medium` per le etichette, `font-semibold` per i titoli): la sostituzione di CSS manda 500 → 400 e 600 → 700, e **quattro gradini scritti ne rendono due**. Misurato in §12.

Il difetto era invisibile perché **nessuna app caricava Replica** — Studio compresa, verificata in produzione — quindi tutto rendeva in San Francisco, che 500 e 600 ce li ha. Sarebbe saltato fuori il giorno in cui un'app avesse finalmente caricato il carattere del marchio: il momento peggiore.

### Perché Inter

Dei cinque provati è l'unico che passa tutti e quattro i criteri misurati:

| # | carattere | punti | dove perde |
|---|---|---|---|
| **1** | **Inter** | 9/9 | — |
| 2 | Geist | 8/9 | cifra tabellare +6% fra 400 e 700: i totali in grassetto sfasano di 0,84px |
| 3 | Outfit | 7/9 | nessun corsivo disegnato |
| 4 | Replica LL | 7/9 | 2 gradini di peso su 4 |
| 5 | Albert Sans | 5/9 | nessuna cifra tabellare |

Ed è **SIL Open Font**: gratuito e ridistribuibile, che con Replica non era.

### Cosa NON è stato deciso, e va deciso

- **Come si serve Inter alle app in produzione.** Il workbench e Storybook lo prendono da Google Fonts, che per un ambiente di sviluppo va bene. Per le app è **parte di D3**: servire i font dai server di Google significa mandare l'indirizzo IP di ogni visitatore a un terzo, il che in UE è un tema — e la licenza OFL, a differenza di quella di Replica, **permette di auto-ospitarlo e di distribuirlo col registry**. È la prima volta che D3 ha una risposta possibile diversa da «lo carica l'app».
- **Se il marchio vuole Replica nei titoli.** Non si è fatto, e non si deve fare di iniziativa: un carattere fuori dallo stack apparirebbe solo sulle macchine che ce l'hanno installato, cioè renderebbe l'interfaccia diversa da persona a persona.

### Conseguenze già registrate

- **M2.1 non deve più decidere la gerarchia dei pesi**: con Inter i quattro gradini rendono distinti, misurato — 5 su 5 provati nella story `Tema/Carattere`.
- **Il canale PDF resta com'è**: Replica, `.ttf` convertiti (§12), e lì il limite dei pesi rimane — un PDF che volesse un semibold userà il Bold.
- **Lo stesso computo è in Inter a schermo e in Replica sul PDF.** È una scelta e va detta: lo schermo prende il carattere che lavora meglio, la carta quello del marchio.
- `public/fonts/` continua a tenere Replica fuori dal repo, ma ora **solo per le stampe**: nessuna pagina la carica più.

---

## 15. Il carattere si distribuisce col registry — e **D3 si chiude** (2026-09-08)

**Decisione di Francesco**: Inter va nel registry, così ogni app lo riceve installando il tema. Chiude D3, aperta dal piano e riformulata poche ore prima quando la scelta del carattere è passata da Replica a Inter (§14). La licenza lo permette — SIL Open Font — dove quella di Replica non lo permetteva; è ciò che ha reso la domanda rispondibile.

### L'accertamento che ha deciso la forma: **il registry non sa portare binari**

Provato prima di progettare, non supposto. Un `.woff2` da **73.016 byte** dichiarato come file di un item: nel JSON prodotto da `shadcn build` ne arrivano **69.186 caratteri**, e ri-codificandoli in UTF-8 non si torna all'originale. La CLI legge ogni file come **testo**, quindi i byte non rappresentabili vengono sostituiti.

Il guaio è che **non fallisce**: la CLI copia una stringa e dice «Created 1 file». Il font arriverebbe corrotto e il difetto si vedrebbe solo a video, come un carattere che non si carica senza che niente lo spieghi.

### La forma adottata: due item, e i font dentro il CSS

| item | cosa porta | dove atterra |
|---|---|---|
| `tema-font` | `inter.css` coi font in **data URI**, più la licenza OFL | `src/tassullo-inter.css`, `src/tassullo-inter-OFL.txt` |
| `tema` | `tassullo-theme.css` — dichiara `tema-font` fra le `registryDependencies` | `src/tassullo-theme.css` |

`npx shadcn@latest add @tassullo/tema` porta **tutti e tre i file** con un comando, e la CLI aggiunge da sé i due `@import` al CSS globale.

**Perché in data URI.** È l'unico modo di far passare un font da un canale che trasporta solo testo. Costa un terzo di byte in più del binario, e in cambio **l'app non fa nessuna richiesta di rete per la tipografia** — che era il punto di D3.

**Perché due item e non uno.** Il tema è anche documentazione: ha più commenti che dichiarazioni, e affogarlo sotto 200 KB di base64 lo renderebbe illeggibile. Separati, il tema resta leggibile e il font si scarica e si mette in cache per conto suo.

**Perché solo il sottoinsieme `latin`.** Copre italiano e tedesco: accentate e umlaut stanno in U+0000–00FF. `latin-ext` aggiunge l'Europa centrale e costa il doppio (130 KB contro 71). Se servisse, si aggiunge a `SOTTOINSIEMI` in `scripts/build-font-css.ts`.

**La licenza viaggia col font**, come l'OFL richiede: `tassullo-inter-OFL.txt` è un file dell'item e il campo `docs` dice che non si cancella.

### Niente `<link>` a Google, nemmeno nel workbench

Il `<link>` in `index.html` e il file `.storybook/preview-head.html`, aggiunti poche ore prima, sono stati **tolti**. `src/index.css` importa lo stesso `inter.css` che ricevono le app: altrimenti si svilupperebbe contro la copia di Google e si spedirebbe la nostra, che è il modo classico di scoprire una differenza in produzione.

La ragione di fondo è quella che ha chiuso D3: servire i font da un terzo significa mandargli l'indirizzo IP di ogni visitatore.

### Il file generato, e il gate che lo tiene onesto

`registry/tassullo/theme/inter.css` è **generato** da `scripts/build-font-css.ts` dai `.woff2` in `theme/fonts/` — stessa disciplina del tema: `npm run font:build` lo rigenera, **`npm run check:font` fallisce se diverge**, ed è entrato in `npm run check`. Un base64 modificato a mano non è ispezionabile a occhio: senza il gate, una divergenza sarebbe invisibile per sempre.

### Prova d'installazione (end-to-end, in locale)

`npx shadcn@latest add @tassullo/tema` da un'app Vite vuota:

- **tre file creati** con un comando — tema, font, licenza — e i due `@import` al posto giusto;
- `vite build` compila **211 KB** di CSS con **2 facce inlinate** e **zero riferimenti a `gstatic`/`googleapis`**;
- `--font-sans: "Inter", …` e `.text-title{font-size:var(--text-title)}`, cioè la densità continua a scattare;
- **i byte del font sopravvivono al viaggio**: 73.016 in casa e 73.016 nell'app, stesso `sha256`, identici anche al `.woff2` di partenza. È la verifica che il canale binario non superava, e la ragione per cui il base64 è la strada giusta.
- Nel workbench: **nessuna richiesta di rete per il font** (`performance.getEntriesByType('resource')` non ne riporta), 2 facce caricate, 5 pesi distinti su 5, axe 0/0.

---

## 16. Il canvas di Storybook prende i token, e i fondali sono le superfici del tema (2026-09-08)

Rilievo di Francesco, guardando `Tema/Carattere` e `Primitive/Button`: in modalità scura il fondo non diventava scuro, e i fondali offerti non erano quelli di Tassullo. Due sintomi, una causa sola: **il canvas non conosceva il tema**.

### Il difetto

Le story `layout: 'fullscreen'` — le pagine del tema — il fondo se lo dipingono da sé, e sembravano a posto. Quelle `layout: 'centered'`, cioè **quasi tutte le primitive**, venivano disegnate sul bianco di Storybook anche in scuro: il bottone si giudicava su un fondo che nel design system non esiste. Il difetto è rimasto in piedi finché qualcuno non ha guardato una primitiva in modalità scura.

Accanto, l'addon **backgrounds** di Storybook offriva un `light` e un `dark` suoi — `#F8F8F8` e `#333333` — *insieme* all'interruttore chiaro/scuro. Due controlli che sembrano fare la stessa cosa e non la fanno.

### La strada che sembrava giusta e non lo era

Configurare l'addon con le superfici del tema, `value: 'var(--background)'`, in modo che seguisse la modalità da sé. Sembra elegante e **non funziona**: l'addon **cuoce il valore** al momento in cui lo applica. Misurato — commutando su scuro il testo diventava chiaro e il fondo restava `oklab(0.9726 …)`, cioè quello *chiaro*: testo chiaro su fondo chiaro, illeggibile e senza errore.

### La forma adottata

L'addon è **spento**, e al suo posto c'è un interruttore nostro, «Superficie», fatto come la densità: un global scrive un attributo sul `<body>` del canvas, e il colore lo mette il CSS leggendo i token (`.storybook/preview.css`). Così `var()` resta vivo e la superficie **segue chiaro/scuro** da sé.

**Tre superfici, e non di più** — sono quelle per cui il tema dichiara *anche* il colore del testo, cioè le coppie che `check:contrast` verifica:

| superficie | fondo | testo |
|---|---|---|
| Pagina *(default)* | `--background` | `--foreground` |
| Card | `--card` | `--card-foreground` |
| Sidebar | `--sidebar` | `--sidebar-foreground` |

`--muted` non c'è di proposito: è un riempimento per chip e scheletri, non una superficie di pagina. Un fondale senza il suo testo verificato non è un banco di prova realistico — è un modo di rompere il contrasto senza accorgersene.

`Tema/Palette` non prende superficie né tema: è la pagina che le superfici le *mostra*, e dipinge il proprio fondo su ciascuna colonna.

### Verifiche

Le nove combinazioni superficie × modalità risolvono tutte alla coppia giusta, lette dal DOM:

| | chiaro | scuro |
|---|---|---|
| Pagina | `0.9726` su `0.1913` | `0.1913` su `0.9455` |
| Card | `0.994` su `0.1913` | `0.2264` su `0.9455` |
| Sidebar | `0.1913` su `0.7316` | `0.2264` su `0.7316` |

**Nessuna violazione nuova**: `Primitive/Button` in chiaro riporta esattamente le due note — `destructive` 3.82:1 e `link` 1.79:1 — con le stesse cifre già a verbale, in carico a M2.1.

### Una misura sbagliata, di nuovo, e vale la pena scriverla

Alla prima verifica axe dava **4** violazioni invece di 2. Le due in più erano `#ededeb` (il testo della modalità *scura*) su `#f6f6f4` e su `#babab9` — un grigio intermedio. Erano **artefatti della transizione**: avevo tolto `.dark` via JS e misurato dopo 700 ms, mentre i bottoni hanno `transition-colors` ed erano a metà strada. Rimisurato da pagina appena caricata: 2, con le cifre esatte.

È la stessa forma degli altri sbagli di questa sessione — il righello sulla virgola, il canvas per lo zero barrato, la larghezza per il corsivo. **Una misura che gira e restituisce un numero non è una verifica: lo è solo se misura la cosa giusta, nello stato giusto.**

---

## 17. L'interruttore del tema che commutava una volta sola (2026-09-08)

Rilievo di Francesco: «in Carattere/Cifre il tema scuro non viene applicato». Esattamente due story su cinque, e la causa non era dove sembrava.

### Cosa succedeva

Misurato commutando la modalità dal canale, cinque story a confronto:

| story | chiaro → scuro → chiaro → scuro |
|---|---|
| `Primitive/Button` | light → dark → light → dark ✔ |
| `Tema/Palette` | light → dark → light → dark ✔ |
| `Tema/Densità` | light → dark → light → dark ✔ |
| **`Tema/Carattere`** | light → dark → **dark → dark** ✘ |
| **`Tema/Cifre`** | light → dark → **dark → dark** ✘ |

Il primo cambio funzionava, il ritorno no. Nessun errore, in nessuna console.

### Due piste sbagliate, prima di quella giusta

1. **`themes: { chiaro: '' }`**, la stringa vuota passata a `withThemeByClassName`. Sembrava una causa credibile — rimuovere una classe vuota non è un'operazione valida — ma leggendo il sorgente dell'addon il caso è gestito (`classes.length > 0 &&`). Dare alla modalità chiara la classe **`light`** resta comunque giusto, ed è stato tenuto: il tema emette i token chiari su `:root, .light` dalla M1.3 proprio perché la modalità chiara si deve poter *dichiarare*.
2. **L'addon.** Sostituito con un decorator nostro, della stessa forma di quelli di densità e superficie. **Il difetto è rimasto identico** — la prova che l'addon non c'entrava.

### La causa

Un contatore di render nel decorator l'ha inchiodata: su `Tema/Cifre` il render si ferma a **2** e non riparte più, qualunque cosa si faccia. Su `Button` va 1, 2, 3, 4.

Le due story che fallivano hanno in comune un `useEffect` con **un array appena creato fra le dipendenze**:

```ts
useLarghezze(campioni.map((c) => c.testo + c.classi), '')   // Cifre
useLarghezze(PESI.map((p) => p.v))                          // Carattere
```

Un array è nuovo a ogni render: l'effetto riparte, chiama `setLarghezze` con un array nuovo, il render riparte, e si avvita. **React non interrompe questo ciclo e non stampa niente**, e il sintomo non ha nulla a che vedere con la causa: la story smette di rispondere agli interruttori della barra, perché il render non arriva mai a completarsi.

Corretto passando una **chiave primitiva** — `testi.join('|')` — che cambia solo quando cambia il contenuto.

### Cosa resta, e cosa se ne impara

- L'interruttore **Modalità** è ora scritto in `preview.tsx`, come Densità e Superficie: tre leve, tre decorator della stessa forma, tutte in casa. `@storybook/addon-themes` è uscito dagli `addons` — **rettifica di §8**, che lo teneva. Il pacchetto resta in `package.json` per M2.9.
- La regola: **una dipendenza di `useEffect` deve essere un valore primitivo o un riferimento stabile.** Un `.map()` inline fra le dipendenze è un ciclo infinito che non protesta.
- E la regola di metodo, la quinta volta in questa sessione: il sintomo non indica la causa. «Il tema non si applica» sembrava un problema di tema, e non lo era in nessuna delle sue parti.

### Verifiche

Le cinque story commutano ora in **entrambe le direzioni**, quattro cicli di fila, e la densità funziona sulle stesse. axe-core su `Tema/Carattere` e `Tema/Cifre`: **0 violazioni, 0 incomplete** in chiaro e in scuro.

---

## 18. Il primo token custom dentro un componente, e quanto costa (M2.1, 2026-09-08)

`PIANO.md` lasciava a M2.1 una decisione da prendere «consapevolmente, perché la stessa domanda tornerà a ogni primitiva»: il rimedio a `variant: destructive` del bottone introduce la **prima dipendenza di un componente shadcn da un token che il preset non spedisce**. Le quattro opzioni erano già misurate su `--destructive` `#DC2626`:

| opzione | contrasto | costo |
|---|---|---|
| `text-destructive-foreground` (custom Tassullo) | **4.83:1** | 1 token custom dentro un componente |
| `text-white` (builtin Tailwind, è ciò che usa lo style di default di shadcn) | 4.83:1 | nessuno, ma è un colore **fuori dal tema** |
| `text-background` (standard) | 4.46:1 | — non passa |
| `text-card` (standard) | 4.75:1 | nessuno, ma semanticamente sbagliato |

**Scelto `text-destructive-foreground`**, e non è stata una scelta fra pari: la **regola 3 del `CLAUDE.md`** — «le utility Tailwind si usano solo sui token del tema» — esclude `text-white` prima che se ne discuta il costo. Un `text-white` è un colore che nessun token dichiara e che nessun gate verifica; il giorno in cui il rosso di `--destructive` cambiasse, `--destructive-foreground` lo seguirebbe e `text-white` no. Il costo di aggiornamento si paga una volta a ogni versione di shadcn; un colore fuori dal tema si paga per sempre, e in silenzio.

Il contatore, che era a zero, è ora a **5**: `accent-ink`, `destructive-foreground`, `destructive-subtle`, `destructive-subtle-foreground`, `destructive-border`. Sono tutti e cinque dello stesso tipo — coppie che il tema dichiara **insieme al loro testo** e che `check:contrast` verifica come coppie. È il criterio da tenere: un token custom entra in un componente se il tema ne dichiara anche il contrasto. `check:registry` lo stampa a ogni esecuzione, che è il modo per non scoprire fra sei mesi che sono diventati quaranta.

---

## 19. Due falsi positivi del gate di aggiornabilità, e perché contano (M2.1, 2026-09-08)

`npm run check:registry` ha segnalato, su componenti **appena scaricati e non ancora toccati**, 2 errori e 6 avvisi su 7. Nessuno era vero.

1. **`"use client"`.** `shadcn view` restituisce sempre la direttiva; la CLI la **rimuove** scrivendo il file in un progetto `rsc: false` — che è il nostro. Il confronto di forma la vedeva come una divergenza nostra. Corretto togliendola da entrambi i lati, in `forma()` e in `estraiStringhe()` — la seconda serviva o le stringhe risultavano sfalsate di una, e un componente intatto contava «5 ri-stili» inesistenti.

2. **`<IconPlaceholder>`.** L'originale di `spinner` non è un componente ma un **template**: la CLI lo risolve a `add` sulla libreria d'icone dichiarata in `components.json`. Il file scritto non somiglia al template nemmeno prima che lo tocchiamo noi, e la forma non è confrontabile per costruzione. Ora è uno stato a sé (`◌`) con un avviso che dice cosa fare alla prossima versione di shadcn: **rileggerlo a mano**, perché lì il gate non protegge.

3. **La regex dei valori arbitrari** prendeva per valori due forme che sono varianti: il **nome di gruppo** fra parentesi e due punti (`group-data-[size=sm]/avatar:size-2`) e le parentesi **annidate** (`has-[>[data-slot=button-group]]:gap-2`). Sei avvisi su sette erano questi.

Perché non è manutenzione minore: **un gate che grida al lupo è un gate che si smette di leggere**, e il giorno in cui la segnalazione fosse vera passerebbe fra le altre. È lo stesso motivo per cui M2.9 non può mettere `a11y.test = 'error'` con violazioni note aperte — una CI rossa il primo giorno è una CI che qualcuno disattiva la settimana dopo.

Resta **un solo avviso vero**: `bg-[color-mix(in_oklch,var(--secondary),var(--foreground)_5%)]` sull'hover di `variant: secondary`. **Tenuto**, ed è una scelta: è sintassi arbitraria ma non un colore arbitrario — è costruito interamente su due token del tema, non contiene nessun hex, e segue le due modalità da sé. Inventargli un token `--secondary-hover` significherebbe aggiungere alla palette un valore che nessuna app ha chiesto, e allontanare il file dall'originale shadcn per guadagnare nulla.

---

## 20. `typography` non esiste, e non lo scriviamo (M2.1, 2026-09-08)

L'accettazione di M2.1 elenca `typography` fra le primitive. **Non è un item del registry shadcn**: nel loro sito è una pagina di documentazione (verificato con l'MCP — 471 item, nessuno con quel nome, e nessuno che ci somigli sotto altro nome).

Salita la scala della regola 4bis: gradino 1 (esiste già?) no; gradino 2 (ri-stilare qualcosa) non c'è niente da ri-stilare; **gradino 3 — adattare il v1 perché entri nella forma shadcn — e lì finisce**, perché la scala tipografica del v1 è già interamente nel tema, sette gradini `--text-*` che Tailwind espone come utility. Un componente `<Titolo>` non aggiungerebbe nulla e toglierebbe due cose: la scelta del tag giusto per la struttura del documento, e la leggibilità di quale gradino si sta usando.

**Gradino 4 non raggiunto**: nessun componente nostro proposto, `registry/componenti-propri.json` resta vuoto. La tipografia è una **pagina della style guide** (`Primitive/Tipografia`) che fissa le sei parti di testo — titolo di pagina, di sezione, di card, corpo, meta, micro-etichetta — ciascuna come combinazione di utility, con le misure lette dal DOM nelle due densità.

### Rettifica, stessa giornata: si chiama `typeset`, e non l'avevo cercato

Rilievo di Francesco: <https://ui.shadcn.com/docs/typeset>.

La conclusione qui sopra **regge**, la premessa **no**. Era stato cercato `typography` — e con quel nome davvero non esiste nulla. Il nome giusto è **`typeset`**, e shadcn una risposta sul testo ce l'ha eccome.

**Non è comunque un item**, verificato in tre modi: `npx shadcn@latest view @shadcn/typeset` risponde `404 — not found at the registry`, `search -q typeset` non trova nulla, e la pagina rimanda a un generatore (`/typeset`) che emette un `typeset.css` da tenersi in casa. Quindi nessun `add` mancato, e `componenti-propri.json` resta vuoto a ragione.

**Ma risolve un problema diverso, che noi non abbiamo risolto.** `typeset` è l'equivalente shadcn di `prose` di Tailwind: un contenitore per il **contenuto lungo reso da markdown**, che stila i discendenti (`p`, `h1..h6`, liste, tabelle, codice, citazioni) ricavando tutto da tre variabili di ritmo — `--typeset-size`, `--typeset-leading`, `--typeset-flow` — più tre di carattere e la via d'uscita `not-typeset` / `data-not-typeset`. `Primitive/Tipografia` è un'altra cosa: la **cornice dell'interfaccia**, applicata per elemento con le utility, su gradini **enumerati** e non derivati.

I due non si sostituiscono, e M2.1 non ne è toccata. Ma il testo lungo nelle app Tassullo esiste — le descrizioni delle schede tecniche, l'editor di M3.8, il diff di M3.9, e le pagine MDX di questa stessa style guide — e oggi non ha una risposta. Da qui **D11**.

### Le tre misure da avere in mano quando D11 si deciderà

**1. I rapporti di `typeset` e la scala del v1 quasi coincidono.** Ponendo `--typeset-size: var(--text-base)`:

| | typeset (normale) | Tassullo | scarto | typeset (touch) | Tassullo | scarto |
|---|---|---|---|---|---|---|
| `h1` 1.75em | 24,50px | 26px (`--text-title`) | −1,50 | 26,25px | 28px | −1,75 |
| `h2` 1.25em | 17,50px | 18px (`--text-xl`) | −0,50 | 18,75px | 19px | −0,25 |
| `h3` 1.125em | 15,75px | 15px (`--text-lg`) | +0,75 | 16,88px | 16px | +0,88 |
| `h4` 1em | 14,00px | 14px (`--text-base`) | 0,00 | 15,00px | 15px | 0,00 |
| `h5` 0.875em | 12,25px | 12px (`--text-sm`) | +0,25 | 13,13px | 13px | +0,13 |
| `h6` 0.8125em | 11,38px | 11px (`--text-xs`) | +0,38 | 12,19px | 12px | +0,19 |

Cinque gradini su sei stanno **sotto il pixel**. Solo `h1` diverge di un pixel e mezzo — e si chiude scrivendo una riga, non rinunciando al sistema. È un argomento forte a favore: i rapporti di shadcn e la scala scelta a mano dal v1 descrivono quasi la stessa gerarchia.

**2. `typeset` legge già i nostri token.** `--color-foreground`, `--color-muted-foreground`, `--color-border`, `--font-heading`, `--font-mono`: tutti definiti dal tema Tassullo, tutti con un ripiego se mancassero. Entrerebbe senza inventare un colore, che è la condizione della regola permanente.

**3. Il punto di attrito vero: `typeset` porta una SUA leva responsiva, e si somma alla densità.** Il file emette

```css
.typeset { font-size: calc(var(--typeset-size) * 1.125); }
@media (min-width: 48rem), print { .typeset { font-size: var(--typeset-size); } }
```

cioè **sotto i 768px il corpo cresce del 12,5%**. Tassullo ha già una leva sullo stesso asse — la densità touch, ×1.08 sul testo — e le due si **compongono**: 14px sulla scrivania in normale → 15px in touch → **16,88px sul telefono in touch**, cioè **1,205×** il corpo di partenza, su una colonna che non si è allargata di un pixel.

È esattamente la cella `375px × touch` di **D10**, il cui verdetto è M4.2. Le due decisioni vanno quindi guardate insieme: adottare `typeset` senza neutralizzare quel `1.125` significherebbe scoprire in M4.2 un ingrandimento che nessuna delle due leve dichiara da sola.

### Il vincolo di adozione, deciso il 2026-09-08

Indirizzo di Francesco, dopo aver visto le due prove di propagazione qui sotto:

> «Confermo che i preset stanno nel registry. Nessuna app può modificarli, chiede eventualmente un'aggiunta al registry per casi specifici.»

Vale **a prescindere** dall'esito di D11: è la regola permanente applicata a una classe di artefatti nuova, e va scritta proprio perché il modello di shadcn spinge nella direzione opposta. `typeset.css` non contiene **nessun** preset — l'unica classe `.typeset-*` al suo interno è `.typeset-scroll`, l'involucro delle tabelle — e `.typeset-docs` / `.typeset-chat` sono esempi che la loro documentazione fa scrivere al consumatore nel proprio `globals.css`. Senza questa regola, «ogni app si scrive il suo preset» non sarebbe un rischio: sarebbe **l'esito predefinito**.

### Le due prove di propagazione (misurate su un'app usa-e-getta)

**Che una modifica arrivi.** Cambiato `--radius` nella fonte unica (`scripts/hex-to-oklch.ts`), poi `theme:build` + `registry:build`. Nell'app, **un comando solo** — `npx shadcn@latest add @tassullo/tema --overwrite` — e il file passa da `0.625rem` a `0.9rem` **senza toccare nessun file dell'app**. Poi tutto ripristinato: repo pulito, `npm run check` verde.

**Che una personalizzazione locale non sopravviva.** Nell'app è stato scritto `--radius: 0rem; /* ci piacciono gli angoli vivi */`. Al primo aggiornamento: `Updated 1 file`, valore e commento **spariti, senza un avviso**. È brutale ed è il punto: un'app che si personalizza in casa o perde la modifica al primo aggiornamento, o smette di aggiornare — e il secondo è la deriva, solo più lenta.

### Due precisazioni oneste su come si fa rispettare

**1. «Nessuna app può modificarli» è disciplina, non meccanismo.** Il preset, una volta installato, è un file dentro l'app: niente le impedisce tecnicamente di aprirlo. Ciò che la regola ottiene è che modificarlo sia **inutile** — l'aggiornamento lo sovrascrive — non che sia impossibile. `check:registry` sorveglia i nostri componenti, ma **non può ispezionare un consumer**: da qui non si vede la deriva di un'app. Il posto dove questa regola diventa esigibile è quindi **M5.4** (il blocco di regole per il `CLAUDE.md` delle app) e **M5.5** (la guida di migrazione), non un gate di questo repo.

**2. Esiste una leva locale legittima, e non causa deriva.** `typeset` prevede `not-typeset` / `data-not-typeset` per escludere un sottoalbero dallo stile della prosa. È il modo corretto perché un'app risolva un caso particolare **senza toccare i preset** e senza chiedere niente al registry. La richiesta di aggiunta al registry serve per un preset *nuovo* — una densità di lettura che non abbiamo — non per un'eccezione puntuale.

### Come si divide il file, se si adotta

| parte | righe | canale di aggiornamento |
|---|---|---|
| **preset** (le sole variabili di ritmo) | ~6 per preset | nostri, nel registry, propagati con `add --overwrite` |
| **motore** (`typeset.css`, i selettori) | 491 | **nessuno a monte**: generato una volta dal loro builder, poi nostro per sempre |

Il motore è l'unico punto in cui `typeset` è **peggio** di un componente: non ha `shadcn view`, quindi non è diffabile come fa `check:registry`. Il rimedio è la stessa disciplina, applicata a mano: l'originale generato va in `registry/.upstream/`, e si rigenera dal builder per vedere cosa hanno cambiato loro.

---

## 21. Due requisiti d'uso di Base UI che shadcn non documenta (M2.3, 2026-09-09)

Sono due, li ha trovati questa sessione, e il primo **non degrada: lancia**.

### 21.1 `DropdownMenuLabel` va dentro un `DropdownMenuGroup`

`Menu.GroupLabel` di Base UI pretende il contesto del gruppo e, se non lo trova, **lancia**: *«MenuGroupContext is missing. Menu group parts must be used within `<Menu.Group>` or `<Menu.RadioGroup>`»* — Base UI error **#31**. Il menu non si apre affatto e la story sparisce dalla pagina.

Gli esempi di shadcn mettono `DropdownMenuLabel` in cima al contenuto, **fuori** da qualsiasi gruppo, cioè nella forma che fallisce. Quattro story su cinque, in questa sessione, sono state scritte così e sono crollate all'apertura; lo stesso vale per `ContextMenuLabel`. Vale anche il `RadioGroup` come contenitore, ed è la forma giusta per l'intestazione di un gruppo di scelte.

Perché non si vede prima: il componente si legge senza sospetti, il gate di aggiornabilità non ha niente da dire (è una forma **d'uso**, non del file), e il difetto compare **solo aprendo il menu** — cioè in una misura che fino a M2.3 non si riusciva a prendere (vedi §22).

### 21.2 Un popup con `role="dialog"` vuole un nome accessibile

Un `PopoverContent` senza `PopoverTitle` dà `aria-dialog-name`. Misurato su due story di questa sessione, scritte senza titolo perché «contengono solo una frase». Il titolo si può nascondere con `sr-only` — è quel che fa `CommandDialog` — ma non si può omettere. Stesso requisito già noto per `dialog` e `sheet`, che qui vale anche dove il riquadro non sembra una finestra.

**Il seguito operativo di entrambi**: sono requisiti che **ogni app consumer sbaglierebbe una volta**, come il `select` che vuole `items` (§ M2.2). Stanno scritti nelle story delle rispettive primitive, in pagina, perché li si sbagli zero volte.

---

## 22. Perché fino a M2.3 i popup non si potevano misurare, e come si è risolto (M2.3, 2026-09-09)

M2.2 ha consegnato un rilievo aperto: *«il `select` aperto non è verificabile nel pannello del browser»*. La causa è stata isolata qui, ed è una sola, misurata:

```
document.visibilityState === 'hidden'   →   requestAnimationFrame NON scatta
```

Il pannello del browser dell'app tiene la pagina **nascosta** anche mentre la si guida. Base UI schedula in `rAF` lo spostamento del fuoco dentro il popup: con `rAF` fermo il fuoco resta sul grilletto, le frecce non rispondono, e **il componente sembra rotto mentre è sano**. Non è una lentezza da aspettare: non scatta mai, misurato con un timeout di 800ms.

Un secondo effetto, più insidioso, si somma al primo: **i tasti non arrivano alla pagina finché non ci si è cliccato dentro davvero**. Prima di un clic reale, `keydown` non registra nessun evento — zero, nemmeno non fidati. Sono due strumenti rotti che si mascherano a vicenda, e insieme producono la conclusione sbagliata «il popup non risponde alla tastiera».

### La misura si è presa altrove

Chromium di Playwright, dalla cartella di lavoro temporanea, contro lo **Storybook costruito** servito in HTTP. Lì `rAF` scatta in 0ms e la tastiera arriva. Con quello:

- **il rilievo di M2.2 si chiude**: il `select` aperto funziona da tastiera in tutto il percorso — `Invio` apre e porta il fuoco sulla voce, le frecce scorrono, la **lettera** salta («p» → Pubblicato), `Invio` sceglie e chiude, `Esc` chiude senza cambiare, e il fuoco torna sul grilletto ogni volta;
- **sono comparse violazioni axe che prima non si vedevano**, non perché siano nuove ma perché **i popup ora si aprono** durante la scansione. È il rilievo che M2.9 deve conoscere prima di accendere la CI: il registro delle violazioni cambia quando la misura diventa capace di aprire ciò che misura.

**Playwright non è stato aggiunto al repo**, di proposito: l'imbracatura dei test in CI è una scelta di **M2.9**, e anticiparla qui l'avrebbe decisa di fatto. Qui serviva una misura, non un'infrastruttura.

### Un terzo strumento sbagliato, e vale la regola di sempre

Un helper scritto in fretta per il contrasto componeva **sempre su bianco** il fondo dei nodi semitrasparenti: in modalità scura ha dato **1.55:1** su un bottone `outline` dentro il drawer. Rifatta impilando la catena dei fondi nell'ordine giusto: **13.74:1** (17.03 in chiaro). Terza volta in tre sessioni che lo strumento accusa il componente — vedi la regola in coda a §17: **prima di scrivere che un componente è rotto, si verifica che lo strumento non lo sia.**

---

## 23. Terza e quarta normalizzazione del gate di aggiornabilità (M2.3, 2026-09-09)

Seguito diretto di §19, stessa ragione: **un gate che grida al lupo si smette di leggere**.

1. **`cn-font-heading`.** `shadcn view` lo restituisce sui titoli di `dialog`, `alert-dialog`, `sheet` e `drawer`; la CLI lo **toglie** scrivendo il file. Il gate lo contava come nostro ri-stile: due stringhe su `alert-dialog`, una su `drawer`, su file **appena installati e mai aperti**. Stessa natura di `"use client"`.

2. **L'alias del registry.** Gli import fra componenti arrivano da `view` come `@/registry/base-nova/ui/x` e la CLI li riscrive su `@/registry/tassullo/ui/x`. È una stringa, quindi finiva nel conto delle «stringhe di classi ri-stilate» — ma è un **percorso**, non una classe, e cambia da sé a ogni `add`. Conseguenza: ogni componente che ne importa un altro risultava ri-stilato di almeno una stringa appena uscito dall'installazione.

Effetto sui conti già a verbale, che erano gonfiati: `field` **5 → 3**, `input-group` **8 → 5**, `button-group` **5 → 4**, `alert-dialog` e `drawer` **→ 0**. I numeri di M2.1 e M2.2 vanno letti con questa correzione.

3. **Una riga per componente.** Il ramo del segnaposto d'icona introdotto in M2.2 stampava la sua riga `◌` e poi **cadeva** in fondo al ciclo, aggiungendone una seconda che diceva «forma identica all'originale» — cioè esattamente l'affermazione che la riga sopra aveva appena dichiarato impossibile. Con undici overlay in più erano sette componenti raccontati due volte e in contraddizione con sé stessi.

---

## 24. Le classi `cn-*`, e la trappola del `--font-heading` che nessuno vedrebbe (M2.3, 2026-09-09)

Nata da un'osservazione di Francesco: «l'apertura del menù del nostro `select` è diversa da quella di shadcn, forse c'è un'opzione non attiva».

### Cosa sono

`shadcn view` restituisce cinque marcatori che **non sono classi CSS**: `cn-menu-target`, `cn-menu-translucent`, `cn-font-heading`, `cn-rtl-flip`, `cn-logical-sides`. La CLI li **risolve a `add`** leggendo `components.json`, e nel nostro registry ne sparivano **16 occorrenze su 7 file**.

Verificato che non stiamo perdendo niente, in tre modi:

1. **Il codice della CLI.** Con `menuColor: "default"` — che è il nostro valore, il default dello schema **e** quello di tutti i preset (nova, vega, maia, lyra, mira) — `cn-menu-target` e `cn-menu-translucent` vengono semplicemente **cancellati**, senza sostituzione. Diventano utility vere solo con `inverted` (→ `dark`) o con le varianti `-translucent` (→ merge di utility di sfocatura). `cn-rtl-flip` sparisce perché abbiamo `rtl: false`, ed è corretto: italiano, inglese e croato.
2. **Il sito di shadcn.** Lì le classi restano nel sorgente pubblicato, ma hanno **zero regole** in tutti i fogli di stile della pagina: sono marcatori inerti anche a casa loro.
3. **Il confronto a parità di contenuto.** Il nostro `select` aperto contro quello della loro pagina: **stesse classi del popup** (tolte le due inerti), **stesso padding**, **stessi figli**, **stesse classi delle voci**. Divergono solo i **nostri token** — raggio della voce **6px** (il nostro `--radius-md`) contro 8, e i colori della palette Tassullo.

Quindi: nessuna opzione spenta per sbaglio. Ma due cose vanno sapute.

### 24.0 Rettifica: una differenza c'era, e non era nei token

La prima conclusione di questa sezione — «divergono solo i nostri token» — era **sbagliata**, e l'ha smentita Francesco guardando le due tendine aperte affiancate. Il confronto automatico che l'aveva prodotta misurava il popup e la voce, ma **non ciò che sta in mezzo**, e stampava «identico» senza i valori: così la differenza non si vedeva né a schermo né nel verbale.

Misurato daccapo, coi numeri in chiaro:

| | loro | nostro (prima) |
|---|---|---|
| catena nel DOM | `select-content` → div → **`select-group`** → voci | `select-content` → div → voci |
| rientro della voce | **4px** per lato | **0px** |

**Il `p-1` che stacca le voci dal bordo sta su `SelectGroup`** (`scroll-my-1 p-1`), non su `SelectContent`, che ha padding **0**. Mettere gli `SelectItem` direttamente dentro `SelectContent` — la forma più naturale da scrivere — fa arrivare la riga evidenziata a filo del bordo, con gli angoli arrotondati che spariscono contro il bordo del riquadro. Tre story su quattro erano scritte così.

Non è un difetto del componente (identico a shadcn) né un'opzione di `components.json`: è come shadcn ha distribuito il padding fra le parti. **Il gruppo si usa anche quando è uno solo, e anche senza `SelectLabel`.** Corretto nelle story e scritto in pagina.

**Il metodo che ha fallito, e vale più del caso**: un confronto che dice «identico» senza mostrare il valore non è una misura, è una rassicurazione. Se avessi stampato `rientroSinistro: 4` contro `0` l'avrei vista al primo giro. Vale per il prossimo confronto automatico che si scrive.

### 24.1 Un'opzione mai esercitata, non un errore

`menuColor` ammette quattro valori — `default`, `inverted`, `default-translucent`, `inverted-translucent` — e `menuAccent` due, `subtle` e `bold`. Siamo sui default di shadcn, che nessuno ha scelto: li ha messi `init`. Cambiarli è una decisione legittima e **visibile su tutti i menu**, ma non è gratis: la CLI li applica **al momento di `add`**, quindi andrebbero riscaricati e **ri-stilati a mano** i file interessati. Se un giorno si volessero i menu traslucidi o scuri, si fa lì e si scrive qui perché.

### 24.2 La trappola vera: `--font-heading` dietro un `@import` non si vede

`cn-font-heading` è l'unico dei cinque che **dipende da noi**. La CLI lo tiene — trasformandolo nell'utility `font-heading` — **solo se trova la stringa letterale `--font-heading:` dentro il file indicato da `tailwind.css`** in `components.json`, cioè `src/index.css`. È una ricerca testuale su **un solo file**: la CLI **non segue gli `@import`**.

Il nostro `--font-heading` **esiste** — `tassullo-theme.css` riga 268, `var(--font-sans)` — ma sta dietro un `@import`. La CLI non lo vede, e toglie la classe dai titoli di `dialog`, `alert-dialog`, `sheet` e `drawer`.

**Oggi è innocuo per fortuna, non per progetto**: `--font-heading` vale `var(--font-sans)`, cioè Inter, lo stesso corpo del testo (§14, D3). L'utility che viene tolta renderebbe identico. **Il giorno in cui i titoli avessero una faccia diversa, non si applicherebbe — e in silenzio.**

Il rimedio, se e quando servirà, è una riga: dichiarare `--font-heading` **anche** in `src/index.css`, o puntare `tailwind.css` al file del tema. Non si fa adesso perché sarebbe una seconda copia di un token, cioè la deriva che la regola permanente vieta, per un problema che oggi non esiste. Ma va saputo prima di cambiare il carattere dei titoli, non dopo.

**Rettifica a §23**: lì `cn-font-heading` era archiviato come «trasformazione della CLI, non una nostra divergenza». Vero, ma incompleto — non diceva **da cosa dipende**, e da cosa dipende è questa trappola.

---

## 25. Quinta normalizzazione del gate: l'import di React che shadcn spedisce inutilizzato (M2.4, 2026-09-09)

Terzo seguito di §19 e §23, e per una volta non è una trasformazione della CLI: è un **difetto del sorgente originale**.

`scroll-area.tsx` esce da `shadcn add` con `import * as React from "react"` in testa e **non usa React da nessuna parte**: tutti i tipi vengono da `ScrollAreaPrimitive.*.Props`. Sotto il nostro `tsconfig`, che ha `noUnusedLocals: true`, quel file **non compila** — `tsc -b` esce con `TS6133: 'React' is declared but its value is never read`.

Quindi non c'è una scelta da fare: o si toglie quella riga, o il componente non entra nel repo. Ma il confronto di forma la leggeva come **divergenza strutturale**, cioè come il tipo di modifica che al prossimo aggiornamento di shadcn non si riesce più a riportare — ed è falso: è una riga morta che il compilatore rifiuta. Aggiunta la normalizzazione, che azzera l'import da **entrambi** i lati.

**Cosa non fa, ed è la parte che conta.** La regexp è ancorata alla riga intera e al solo import *namespace* di React (`import * as React from "react"`). Un import diverso — o l'aggiunta di un import nostro — resta una divergenza. Verificato sul campo prima di considerarla chiusa: aggiungendo un `import { useMemo } from "react"` a `scroll-area.tsx` il gate torna **rosso**. Una normalizzazione che acceca il gate sarebbe peggio del falso positivo che chiude.

Vale la pena aspettarselo su altri file: è plausibile che altri componenti shadcn portino lo stesso import morto, e da qui in poi il gate non lo confonderà più con una nostra modifica.

---

## 26. La scala delle serie dei grafici, e un selettore shadcn che Recharts 3 ha reso stale (M2.8, 2026-09-10)

### 26.1 `--chart-1..5` non sono cinque colori, sono cinque pioli

Il v1 non ha una palette categorica. Il requisito che la determina è quello del piano e **non è estetico**: cinque serie che restino distinguibili **anche in scala di grigi**. Distinguerle in grigio vuol dire una cosa sola — luminanze diverse e regolarmente spaziate — quindi la scala si costruisce sulla chiarezza, e la tinta viene dopo.

**Il passo non è stato scelto.** `--primary` `#F4AC3D` e `--success` `#1CAC7C` stanno a **1.4935:1** di contrasto WCAG l'uno dall'altro: misurato, non deciso. Quel rapporto è il passo di tutta la scala, e i primi due pioli sono i due colori Tassullo **tali e quali** (`serieAlPiolo` restituisce la sorgente quando questa sta già sul piolo, così `--chart-1` è esattamente `#F4AC3D` e non un arrotondamento). Se un giorno cambia il brand, cambia il passo e la scala si riallinea da sola — è la stessa costruzione di `deriveInfoBorder` (§ della mappa in `PIANO.md` §2bis).

Le tinte sono cinque token esistenti: `primary`, `success`, `info` **nella versione scura** (`#4BAFF2`, l'unica che si vede — M1.3), e `muted-foreground` due volte. Le serie 4 e 5 sono lo stesso neutro caldo a due pioli diversi, ed è voluto: due grigi separati dalla sola chiarezza sono per costruzione la coppia più sicura in scala di grigi e per il daltonismo.

**Sullo scuro la scala sale di un piolo esatto**, dello stesso passo. Entrambi i limiti sono misurati, e sono loro a togliere la scelta:

| | |
|---|---|
| all'altezza chiara, `--chart-5` contro la card scura | **1.78:1** — una barra che non si vede |
| salita di un piolo | **2.64:1** |
| salita di un piolo e mezzo, `--chart-1` contro il fondo | **16.13:1**, cioè **più del testo di pagina** (15.71:1) |

Un dato più marcato del testo non è più un dato: un piolo è il massimo che ci sta. Il gate lo verifica con la regola «serie mai oltre il testo di pagina», che vale in entrambe le modalità senza saperne il verso.

**Quello che la scala non garantisce, e che va detto.** La serie più chiara sta a **1.91:1** dalla card in chiaro, la più scura a **2.64:1** in scuro: sotto i 3:1 che la WCAG 1.4.11 chiede a un oggetto grafico **quando il colore è l'unico mezzo**. Non lo è mai, e non deve diventarlo — legenda, etichette diritte sui dati, tratteggi diversi per le linee. E non è una rinuncia ma aritmetica: cinque pioli da 3:1 fanno 81:1, contro i **21:1** che l'intera gamma sRGB permette. La scala arriva fin dove può, il resto lo fa l'etichetta.

**Il gate è cresciuto di quattro controlli** (`npm run check:contrast`, sezione «scala delle serie», per modalità): il passo in grigio fra pioli adiacenti (≥ 1.45, misurato 1.483–1.506); ogni serie contro la card (≥ 1.5); nessuna serie oltre il testo; e le tre simulazioni di deficit di percezione del colore — deuteranopia, protanopia, tritanopia — con ΔE2000 ≥ 5 fra ogni coppia. Quest'ultimo **non è il garante della distinzione**: quello è il passo in grigio, che vale per tutti e tre i deficit insieme perché nessuno di essi tocca la luminanza. Serve a un caso solo, accorgersi se una coppia **collassa**. Minimo misurato **8.5** (`chart-1`/`chart-2` in scuro, protanopia), cioè nessuna coppia è vicina a collassare.

### 26.2 Il selettore delle etichette d'asse, stale contro Recharts 3

`chart.tsx` esce da shadcn con `[&_.recharts-cartesian-axis-tick_text]:fill-muted-foreground`. **In Recharts 3 quella classe non esiste più** sul gruppo che contiene le etichette: il `<g>` ora è `recharts-cartesian-axis-tick-label`, dentro `recharts-cartesian-axis-tick-labels`. Il selettore non aggancia niente, e il testo degli assi resta al `fill="#666"` che Recharts cuce nel proprio SVG.

Misurato sulle story di M2.8, col colore fatto risolvere al motore di resa: **5.64:1 in chiaro e 2.97:1 in scuro**, cioè testo sotto soglia in modalità scura. Non è un difetto nostro e **axe non lo trova** — lo dà come `color-contrast` *incomplete*, perché è testo SVG.

Corretto ri-stilando la sola stringa di classi (gradino 2), agganciando la classe del **testo** invece di quella del gruppo: `[&_.recharts-cartesian-axis-tick-value]:fill-muted-foreground`. Dopo: **5.37:1 e 7.17:1**, cioè `--muted-foreground` in entrambe le modalità, come il preset intendeva.

Gli altri quattro selettori a colore cotto del preset sono stati verificati uno per uno e **agganciano ancora**: griglia (`border/50`), cursore del tooltip (`fill-muted`, misurato `#2E2E2E` in scuro), settori della torta (`stroke` trasparente), punti. Vale la pena rifare questa verifica a ogni aggiornamento maggiore di Recharts: sono selettori su classi di una libreria terza, cioè la parte più fragile del componente.

**Ricaduta sul gate.** `check:registry` segnalava come «colore esadecimale nel sorgente» gli `#ccc` e `#fff` di quei selettori. È un **falso positivo**: lì l'hex non è un colore che scriviamo, è un colore che *intercettiamo*, e toglierlo spegnerebbe l'override lasciando il grigio di Recharts. La normalizzazione ora ignora gli hex dentro un selettore d'attributo (`[stroke='#ccc']`) e continua a rifiutare tutto il resto — `bg-[#F4AC3D]` resta un errore.

### 26.3 Recharts ordina legenda e tooltip in ordine alfabetico

`Legend` ha `itemSorter: "value"` come predefinito e `Tooltip` ha `itemSorter: "name"`. Il risultato è una legenda che non segue le serie: nel grafico a linee le curve stanno in ordine di grandezza e la legenda diceva «Additivi, Calcestruzzi, Inerti, Malte, Prefabbricati», un ordine che nel disegno non esiste.

Si spegne **in composizione**, senza toccare il componente: `itemSorter={null}` sulla legenda e, per il tooltip — che non accetta `null` — un comparatore costante, che lascia l'ordine di dichiarazione perché l'ordinamento di Recharts è stabile. Da sapere prima di comporre un grafico: **la legenda giusta va chiesta**, non arriva da sé.

### 26.4 Cosa dà il componente e cosa dà Recharts (M2.8, dopo i rilievi di Francesco)

Domanda destinata a tornare a ogni grafico nuovo, quindi scritta qui. **La legenda è già nel componente** — `ChartLegend` e `ChartLegendContent` sono esportati da `chart.tsx` — ma **va messa in composizione**: Recharts non la disegna da sé. Vale identico per il tooltip (`ChartTooltip` + `ChartTooltipContent`), la griglia (`CartesianGrid`) e le etichette sui dati (`LabelList`). Il componente shadcn dà il **vestito** — token del tema, etichette in italiano dal `config`, cifre tabellari — e Recharts dà i **pezzi**: quello che non si scrive non compare.

**La ciambella non è un altro grafico e non è un altro componente**: è `innerRadius` sullo stesso `Pie`. Nel registry shadcn `chart-pie-donut` e `chart-pie-donut-text` sono **esempi**, non item installabili — cercare un `donut` è tempo perso.

**Le etichette della torta vogliono il `label` di Recharts, non `LabelList`.** `LabelList` con `position="outside"` appoggia il testo sul bordo della fetta; il `label` disegna una **lineetta di richiamo** e lo tiene staccato — è la strada dell'esempio `chart-pie-label`, cioè il gradino 1. Il `label` scrive però il valore di `nameKey` così com'è, cioè la **chiave**: l'etichetta in italiano va tradotta leggendo il `config`, che resta il posto unico dove i nomi stanno scritti. E il colore del testo va chiesto — `[&_.recharts-pie-label-text]:fill-foreground`, ri-stile che shadcn stesso documenta: le etichette della torta sono l'unico testo del set che Recharts non lascia ereditare.

### 26.5 I «warning» del pannello Accessibility su un grafico sono strutturali

Su ogni story di `chart` il pannello segnala `color-contrast` come ***incomplete*, gravità serious**, in numero (158 su 12 scansioni in M2.8). La motivazione che axe dà è esplicita: *«Element's background color could not be determined because element contains an image node»* — c'è un SVG dietro il testo e lo strumento non sa che colore ci sia sotto. **Su un grafico è la norma, non l'eccezione**, e nessuna di queste è una violazione.

Ma non vanno archiviate in blocco, e M2.8 ne è la prova: il difetto vero della sessione — il `#666` degli assi, **2.97:1 in scuro** (§26.2) — stava dentro questo mucchio, con la stessa riga *serious* e senza numero delle altre. La regola operativa che ne esce, in carico a **M2.9**: le *incomplete* si **misurano**, coi colori risolti dal motore di resa, non si contano. In M2.8 il minimo vero è **5.37:1**.

### 26.6 La rampa monocroma del brand, e perché le aree Tassullo si riempiono piene

**`--chart-mono-1..5`** (M2.8, secondo giro) — **tolta il 2026-09-21, M4ter.11.** Erano gli stessi cinque pioli della scala categorica, tutti alla tinta dell'arancio del brand, e per costruzione ereditavano il passo in grigio: erano l'unica famiglia del tema leggibile in bianco e nero. Con la tavolozza categorica passata a dieci tinte quella garanzia non c'è più (§49), le story che mostravano la rampa sono state tolte insieme al controllo `colori` — e un token che nessuno guarda si degrada in silenzio. Chi ha bisogno del bianco e nero porta la distinzione con altro: tratteggi, etichette scritte sui dati, riempimenti a trama.

| | chiaro | scuro |
|---|---|---|
| mono-1 | #F4AC3D | #FFDDB0 |
| mono-5 | #603D00 | #815500 |

Quando si usa, ed è una scelta di **significato**, non di gusto: le cinque tinte categoriche dicono «cinque cose diverse», la rampa dice «la stessa cosa, di più». Su categorie **ordinate** — poco, medio, molto — la categorica è sbagliata; e su una serie sola prendere un arancio, un verde e un blu non ha senso, il grafico deve restare del colore dell'app. È la stessa idea degli esempi shadcn che usano sfumature del colore d'accento, tradotta nella nostra costruzione invece che scelta a occhio.

**Le aree.** Gli esempi shadcn riempiono le aree a `fillOpacity={0.4}`, perché sovrapposte devono lasciarsi attraversare. Da noi quel valore **rompe il requisito di M2.8**: l'opacità mescola il colore della serie col colore della card, e la mescolanza schiaccia la scala verso il fondo. Misurato sui colori composti dal motore di resa, con cinque aree:

| | passi in grigio |
|---|---|
| piene (`fillOpacity 1`) | 1.493 · 1.496 · 1.486 · 1.483 |
| traslucide (`0.4`), chiaro | **1.166 · 1.146 · 1.061 · 1.118** |
| traslucide (`0.4`), scuro | **1.285 · 1.238 · 1.199 · 1.171** |

A 1.06 due serie adiacenti sono lo stesso grigio. Quindi la regola Tassullo: **le aree si riempiono piene e si impilano.** Impilate non si sovrappongono, non c'è niente da attraversare, l'opacità non serve e la scala resta intera. Se servono serie che si **sovrappongono**, il grafico giusto è quello a **linee** — non un'area trasparente.

È la **quarta volta** che l'opacità cambia un colore in composizione senza che nessun token la dichiari, dopo il testo d'errore (M2.2), l'etichetta della sidebar (M2.5) e il giorno disabilitato (M2.7). `check:contrast` verifica i token, non come i componenti li compongono: è il limite noto, e il rimedio resta la misura a mano — in carico a **M2.9**.

### 26.7 I controlli stanno dentro la story del grafico, non in un banco a parte

Prima stesura: una story `Banco` con tutti gli interruttori e le altre senza. **Cambiata su indicazione di Francesco**: ogni tipo di grafico porta i propri controlli, e nasconde quelli che non lo riguardano (`solo(...)` disabilita gli altri in `argTypes`). Il motivo è pratico e vale oltre `chart`: un controllo che non fa niente è peggio di un controllo che manca, e chi guarda la story delle barre vuole provare *quelle*, non scegliere il tipo di grafico da un elenco.

C'era anche una story `In scala di grigi` — lo stesso grafico due volte, il secondo passato per `grayscale` — ed è stata **tolta**: una volta che il controllo `colori` porta il grigio dentro ogni grafico, quella story mostrava il criterio su **un** caso invece che su tutti, e per giunta su un caso costruito apposta. Il criterio di accettazione di M2.8 non si è indebolito, ha cambiato posto: la prova a occhio si fa su qualsiasi grafico mettendo `colori` su `grigio`, e la prova col numero resta `npm run check:contrast`, che misura la luminanza vera invece dei pesi che il filtro CSS applica ai valori sRGB non linearizzati.

Gli argomenti dichiarati sono nove, e ognuno è una scelta vera, non un vezzo: `serie` (1–5), `colori` (categorici / arancio / grigio), `legenda`, `griglia`, `etichette`, `pallini`, `tratteggi`, `impilato` (barre e aree), `orizzontali` (barre — `layout="vertical"` in Recharts, che è il nome al contrario e va saputo; servono quando le categorie hanno nomi lunghi). `curva` passa da `linear` a `natural`, e anche lì c'è un significato: una spezzata dice «ho misurato qui, qui e qui», una curva morbida suggerisce un andamento che nessuno ha misurato — su dati mensili radi la spezzata è più onesta, ed è il default.

**Le etichette sui dati vogliono `offset={12}`**, non i 5 di default: è la misura degli esempi shadcn, ed è quella che tiene il numero staccato dalla linea invece che appoggiato sopra. Rilievo di Francesco, verificato a occhio in un browser vero.

### 26.8 Quattro difetti trovati guardando le story, e il tetto della scala

Rilievi di Francesco sullo Storybook, tutti misurati prima di correggerli.

**1. Il totale della ciambella non è centrato quando la legenda è accesa.** Misurato: accendendo la legenda Recharts riduce l'`outerRadius` che passa al `Label` (124 → 113.3) ma **lascia `cy` a 160**, mentre l'anello vero sale di **13.3px**. Che il `viewBox` non sia quello della torta lo dice lo stesso oggetto: riporta `innerRadius: 0` su una ciambella. Provato anche coi raggi in pixel invece che in percentuale — identico, quindi non è la forma del valore.

Il rimedio non indovina niente e non fruga negli interni di Recharts: la legenda ha un'altezza che **dichiariamo noi** (`height={ALTEZZA_LEGENDA}`), l'area di disegno si accorcia di quella, il centro sale di metà. Se un giorno la legenda cambia altezza, cambia una costante sola e le due cose restano d'accordo. Seconda correzione, indipendente: il blocco è di **due righe**, e il suo baricentro non cade a metà stacco ma a **5.1px** sotto la prima riga, perché la riga grande è alta il doppio della piccola — anche questo misurato sul rettangolo reso. Dopo le due correzioni lo scarto è **0.1px**, uguale con e senza legenda.

**2. Le barre impilate avevano gli angoli tondi anche in mezzo alla pila.** Un intaglio fra una serie e l'altra, e la pila smette di leggersi come una colonna sola. La forma giusta è quella dell'esempio shadcn `chart-bar-stacked` — `[0,0,4,4]` sulla prima, `[4,4,0,0]` sull'ultima — qui generalizzata a n serie **e alle due orientazioni** (in orizzontale gli angoli da arrotondare sono quelli di sinistra sulla prima e di destra sull'ultima). L'ordine degli angoli di Recharts è `[alto-sx, alto-dx, basso-dx, basso-sx]`.

**3. Etichette degli assi X e Y su interruttori separati** (`asseX`, `asseY`), per barre, linee e aree. Si fanno con `hide` sull'asse, non togliendo il componente: togliendolo si perde anche la scala, non solo le etichette.

**4. `sfumatura` sulle aree** (l'esempio `chart-area-gradient`): dal colore della serie all'80% in cima al 10% in fondo. **Ha lo stesso difetto della traslucidità di §26.6, in forma più radicale**: dentro una sola area il colore cambia dall'alto in basso, quindi il piolo della scala non esiste più come valore unico e fra due serie non c'è più un passo. Non è un'alternativa al riempimento pieno, è un'altra cosa — si usa su **una o due serie**, dove non c'è niente da distinguere. Il gradiente sta in composizione (`<linearGradient>` dentro `<defs>`), perché è una scelta del grafico e non del componente.

**Quante serie regge la scala.** Domanda di Francesco, e ha una risposta misurata: **sei pioli, non cinque**. Applicando lo stesso passo di 1.4935 finché i due vincoli del gate tengono — ogni serie ad almeno 1.5:1 dalla card, e nessuna oltre il contrasto del testo di pagina — il sesto piolo passa in entrambe le modalità (chiaro `#2C2A26`, 14.08:1 dalla card; scuro `#474541`, 1.78:1) e il **settimo esce da tutte e due**: in chiaro finirebbe oltre il testo (19.41:1 contro 17.03), in scuro sparirebbe nella card (1.19:1).

Se ne spediscono **cinque** lo stesso, e non è una limitazione della palette: `--chart-1..5` è la convenzione shadcn, e ogni esempio, blocco e dashboard del registry si aspetta esattamente quei cinque nomi. Aggiungerne un sesto vorrebbe dire divergere dalla convenzione per un caso che sul campo non si presenta — sopra le cinque categorie un grafico non si legge comunque, e la risposta giusta è raggruppare la coda in «Altro», non allungare la scala. Il margine c'è, ed è scritto qui perché il giorno che servisse si sappia che è **un** piolo e non tre.

### 26.9 Il totale della pila: shadcn non ce l'ha, ma non serve niente di nuovo

Richiesta di Francesco: sulle barre impilate, poter accendere l'etichetta del **totale**. Chiesto prima all'MCP (regola 4bis, gradino 1): shadcn ha `chart-bar-stacked` e `chart-bar-label`, ma **nessun esempio col totale della pila** — le sue barre impilate si fermano alle etichette di segmento.

Il gradino 4 non si tocca lo stesso, perché non serve un componente: si appende un **secondo `LabelList` all'ultima serie** — quella in cima alla pila, dove il totale va scritto — e gli si dà un `valueAccessor` che **somma la riga** invece di leggerne un campo. Composizione pura, dentro la story, come `etichettaFetta` per la torta. `componenti-propri.json` resta vuoto.

Perché ha senso averlo, e non è un vezzo: impilando si **guadagna il totale e si perde il confronto** fra le serie (§26.7). Se il totale è la ragione per cui si impila, tanto vale scriverlo invece di lasciarlo stimare a occhio sulla scala.

**Un difetto trovato subito dopo, e solo guardando**: in orizzontale il numero si scrive a destra della barra, cioè **fuori dall'area di disegno**, e senza margine la cifra più lunga viene tagliata dal bordo della card — «118» reso «11». Il margine destro ora dipende dall'orientazione e da se c'è qualcosa da scrivere. È il secondo taglio di etichetta della sessione dopo il «214» della prima stesura: quando un'etichetta esce dall'area di disegno, il margine va aumentato a mano — Recharts non lo fa da sé, e axe non se ne accorge.

### 26.10 Barre con valori negativi, e tre trappole di Recharts sullo stesso rettangolo

Story `Scostamenti`, sull'esempio shadcn `chart-bar-negative`. Sta in una story sua perché non è una variante delle barre categoriche: è **una serie sola**, e ciò che si legge non è «quale famiglia» ma «di quanto è cresciuto o calato».

**Il segno lo dice la posizione, non il colore** — per questo si disegna la linea dello zero (`ReferenceLine`, che prende il colore dai token perché `chart.tsx` intercetta il `#ccc` che Recharts le cuce addosso). Il colore diverso è un rinforzo, e `coloreUnico` lo toglie: se la posizione dice già tutto, un secondo colore è una distinzione che non serve.

**E i due colori non sono verde e rosso.** La tentazione è `--success` e `--destructive`, ed è sbagliata: un calo di schede aperte non è un errore e un aumento non è un successo. Gli stati semantici si tengono per ciò che è davvero un esito, o perdono senso proprio quando servono — stessa ragione per cui `progress` non diventa rosso (M2.4). Si usano i primi due pioli della scala, come shadcn, che fra loro hanno il passo in grigio.

**Le tre trappole, tutte sullo stesso rettangolo, tutte misurate.** Su una barra **negativa** Recharts passa `y` al **fondo** e `height` **negativa**, e da lì discende tutto:

| | cosa succede | rimedio |
|---|---|---|
| etichetta | `top`, `bottom` e `insideBottom` finiscono tutte e tre **sopra** la barra, sulla linea dello zero; e il `content` della `LabelList` non riceve il rettangolo giusto quando la barra ha una `shape` sua | si disegna il testo **dentro la `shape`**, prendendo `min(y, y+height)` e `max(y, y+height)` invece di fidarsi del segno |
| angoli | `[0,0,4,4]` arrotonda **la linea dello zero** invece dell'estremo libero, perché `Rectangle` normalizza il rettangolo prima di applicare i raggi | `[4,4,0,0]` per entrambi i segni |
| legenda | mostra il nome e **un quadratino vuoto**, perché il colore della pastiglia lo legge dal `fill` del `Bar` e lì non c'era (lo mette la `shape`, una barra per volta) | un `fill` sul `Bar`, che nessuna barra usa ma la legenda sì |

E una quarta che non è di Recharts ma nostra: la voce **`delta` va dichiarata nel `config`**, o la legenda resta senza testo. È la conferma della regola già scritta — il `config` è l'unico posto dove i nomi in italiano stanno scritti.

---

## 27. Il gate axe in CI, e tre modi diversi di ottenere un rapporto pulito sbagliato (M2.9, 2026-09-10)

### 27.1 Un gate nuovo si prova su un difetto noto, mai su codice pulito

Scritta nel modo ovvio, l'imbracatura Vitest **passava senza misurare niente**:

```ts
// SBAGLIATO — il gate tace
import preview from './preview'
setProjectAnnotations([preview, { initialGlobals: { modalita } }])
```

213 story, zero violazioni, e il `combobox` — che M2.6 aveva misurato con **16 `button-name` di gravità *critical*** — dava zero come tutti gli altri.

La causa: **axe non lo monta il preview, lo monta `addon-a11y`**, con annotazioni proprie. Importando `preview.tsx` a mano si prende il nostro file e si perdono quelle degli addon, e con esse il gate. La forma giusta prende la composizione **intera**, la stessa che Storybook monta nel canvas:

```ts
import { getProjectAnnotations } from 'virtual:/@storybook/builder-vite/project-annotations.js'
setProjectAnnotations([getProjectAnnotations(), { initialGlobals: { modalita }, parameters }])
```

Storybook stesso incoraggia l'errore: stampa un avviso che invita a **togliere** `setProjectAnnotations` dal file di setup, e chi lo toglie perde i globali personalizzati; chi lo tiene scritto a mano perde axe.

**La lezione, che vale oltre il caso**: un controllo automatico nuovo non si valida su codice pulito, perché un gate rotto e un progetto sano danno **la stessa identica uscita**. Si valida su un difetto **di cui si conosce già il numero**. Qui l'ha salvato solo il fatto che M2.6 avesse scritto «16 `button-name` sul combobox»: senza quella riga a verbale, il gate sarebbe nato cieco e nessuno se ne sarebbe accorto.

### 27.2 La matrice è due per due, e le due dimensioni trovano cose diverse

Il gate gira **quattro volte**: `{chiaro, scuro} × {popup chiuso, aperto}`, 852 scansioni.

- **Modalità**, perché `variant: link` dava 1.79:1 in chiaro e in scuro *non compariva affatto*.
- **Stato del popup**, e qui i due versi sono entrambi necessari: le `aria-hidden-focus` si vedono **solo aperto**; il `button-name` di D14 si vede **solo chiuso**, perché a elenco aperto Base UI rende inerte il grilletto e axe lo salta.

Le leve sono `VITE_MODALITA` e `VITE_POPUP`, lette in `.storybook/vitest.setup.ts`. Il prefisso `VITE_` non è decorativo: in modalità browser il codice gira dentro la pagina, dove `process.env` non esiste.

### 27.3 Storybook esegue le `play` anche nel canvas — e uno strumento che clicca richiude

`scripts/misura-bersagli.ts` apriva i popup cliccando il grilletto, prima di misurare. Ma le story arrivano **già aperte**, perché Storybook esegue le `play` anche fuori dai test: il clic le **richiudeva**.

Misurato, ed è la prova che chiude il caso: `aria-expanded` valeva **`true` prima** del clic e **`false` dopo**.

Il rapporto perdeva le voci di menu proprio dei componenti che credeva d'aver aperto, mentre sui modali il clic finiva sull'overlay e per caso non faceva danno — al punto di **contraddirsi da solo**, dichiarando «Dialog 0/6 aperti» mentre misurava il bottone di chiusura *dentro* il dialogo aperto.

Forma giusta: **non toccare niente e aspettare il pannello**. Due eccezioni, `tooltip` e `hover-card`, che vogliono un puntatore **vero** — il puntatore sintetico della `play` non li tiene aperti.

Corollario su Playwright: **il successo di un'apertura si giudica dal contenuto, non dal gesto**. Aprendo un modale l'overlay copre il grilletto, quindi Playwright ritenta il clic che ha già funzionato e alla fine dichiara un timeout. E `force: true` non è la soluzione: sui popup **non modali** salta i controlli di azionabilità e li apre e richiude nello stesso gesto — 0 su 11 con `force`, 11 su 11 senza.

### 27.4 Le due esenzioni: si escludono i nodi, non si spengono le regole

**`aria-hidden-focus`**, spenta **solo nella passata `aperto`**: lì Base UI rende inerte lo sfondo marcandolo `aria-hidden`, e quello sfondo contiene roba focalizzabile perché fino a un attimo prima era l'interfaccia. A popup **chiuso** nessuno sfondo è inerte, quindi lì la regola resta armata — un `aria-hidden-focus` a riposo sarebbe **nostro**.

**Rettifica al registro**: la famiglia era data sui *guardiani del fuoco* (`data-base-ui-focus-guard`). Ricontato: le guardie ci sono ancora — **6 sul menu aperto** — ma ora portano `data-base-ui-inert` e **axe non le segnala più**. I nodi che restano sono quelli **dello sfondo**. Stessa natura, posto diverso: il registro cambia sotto i piedi, e va **rimisurato** invece che ricopiato.

**`button-name` di D14**: si **escludono i due nodi** del combobox (`input-group-button`, `combobox-chip-remove`), non si spegne la regola. Spegnerla avrebbe reso il gate cieco su qualsiasi bottone senza nome finito in quelle story, **compreso uno nostro e nuovo**. Il costo residuo è dichiarato: dentro quei due slot un difetto *diverso* non verrebbe più visto.

### 27.5 Il gate asserisce le `violations`, mai le `incomplete`

Letto nel sorgente di `addon-a11y`: il test fallisce su `result.violations`; le `incomplete` finiscono nel rapporto e **non vengono mai asserite**, e **non c'è parametro** che lo cambi. Restano quindi una lettura **a mano**.

Non è un dettaglio: in M2.8 il difetto vero della sessione — il `#666` degli assi, 2.97:1 in scuro — stava **dentro una `incomplete`**, in una riga identica alle altre, *serious* e senza numero. Il gate non copre quel caso.

### 27.6 Un controllo di accessibilità non misura i bersagli, e le misure vanno controllate

axe non guarda **quanto è grande** un bersaglio: una voce alta 31px passa ogni regola. Da cui `npm run misura:bersagli`, con due accorgimenti che sono la differenza fra una misura e un numero:

- **Aspettare `document.fonts.ready`.** L'altezza di un controllo dipende dalla riga di testo che contiene, e Inter arriva in data URI dentro il CSS del tema. Senza l'attesa lo stesso bottone dava **47.88px** in una esecuzione e **47.48px** in quella dopo — misure che cambiano da sole. Con l'attesa: **48 tondi**.
- **Un controllo dello strumento.** Il bottone di default in touch *deve* fare 48px; se non li fa, la densità non è stata applicata e lo script **esce con errore** invece di stampare la densità normale con un'altra etichetta.

Esito: **31 tipi di bersaglio sotto i 44px** di WCAG 2.5.5 (AAA), e **nessuno piccolo in entrambe le direzioni**. Il set passa 2.5.8 (AA).

**E un terzo accorgimento, imparato sbagliando nella stessa giornata: distinguere «basso» da «piccolo».** La prima stesura segnalava *cinque* bersagli sotto i 24px di AA, e la segnalazione è finita a verbale prima di essere verificata. Controllati uno per uno, due erano **falsi positivi dello strumento**:

- l'«`input` 22×22» è il campo `type="range"` che Base UI tiene **dietro** al pomello dello slider perché funzioni da tastiera — il bersaglio vero è il pomello, **24×24**;
- lo «`switch` 21×36» è la variante **`size="sm"`**, che compare solo nella story «Taglie» e che esiste apposta per essere piccola; il default è 27×48.

Il segno che distingue i campi nativi della libreria da quelli che vestiamo noi è che **i primi non hanno classi**. Il filtro iniziale scartava i trasparenti e gli alti un pixel, ma non questo, che è visibile e sta sotto il pomello.

Gli altri tre — un collegamento e due campi di testo, 18.56px alti ma **larghi 48, 239 e 416** — sono formalmente sotto i 24×24 e in pratica coperti dall'eccezione di spaziatura. *(Dopo M1.6 quei tre misurano **20px**: a muoverli è l'interlinea della scala nuova, non `--spacing`. Le voci di menu passano da 30.56 a 32. Il verdetto non cambia — 0 piccoli in entrambe le direzioni — e i più bassi si sono alzati.)* Da cui la regola nel rapporto: `!!` per ciò che è piccolo in **entrambe** le direzioni, `!` per ciò che è solo basso. Confonderli è ciò che ha prodotto l'allarme.

**Morale, che vale oltre il caso**: uno strumento di misura nuovo produce anche **falsi positivi**, non solo falsi negativi, e i due si scoprono in modi opposti — il falso negativo lo prende un difetto noto (§27.1), il falso positivo lo prende solo andando a **guardare cosa sia davvero** ogni cosa segnalata. Un numero non verificato messo a verbale diventa una decisione da prendere che non esisteva.

**Rettifica di due numeri a registro**: la voce di menu era data a 36px e la voce del combobox a 31px. Sono **entrambe 30.56px** — lo stesso bersaglio, non due.

Le voci di menu restano come sono: il rimedio (`py-1` → `py-2`) le alza **anche in densità normale**, cioè cambierebbe l'aspetto della scrivania per un criterio nato per il cantiere. Sono 30.56 × 324 — 32 × 324 dopo M1.6: basse, ma lunghe quanto tutto il menu.

---

## 28. Il marchio nel registry: `mask-image` in data URI, e perché non un componente (D13, M3.1, 2026-09-10)

**Conclusione: il marchio è una *classe del tema*, `.marchio-t`, e viaggia dentro un CSS come maschera in data URI.** È la strada (c) di D13, scelta da Francesco il 2026-09-10. L'item è `tema-logo`, dichiarato fra le `registryDependencies` di `tema`: un solo `add @tassullo/tema` porta token, carattere **e** marchio.

```html
<span class="marchio-t size-6" aria-hidden></span>
```

### Le due strade scartate, con la ragione che le ha scartate

**(a) Un componente `<MarchioT />`.** È comodo e `currentColor` funziona da sé — ma è un componente **nostro senza originale shadcn**, cioè il gradino 4 della scala 4bis: vorrebbe una riga in `registry/componenti-propri.json`, che oggi è vuoto ed è la condizione che il progetto dichiara «da difendere». Il marchio non è un motivo abbastanza forte per romperla: non ha comportamento, non ha stato, non ha varianti. È un disegno, e un disegno sta nel tema.

**(b) L'`.svg` come `registry:file` con `target` su `public/`.** Zero componenti nostri — ma un `<img>` **non segue il colore del testo**: servirebbe un file per fondo chiaro e uno per fondo scuro, cioè due copie dello stesso tracciato da tenere allineate a mano. Un doppione è la deriva che il registry esiste per impedire.

### Perché una **maschera** e non un `background-image`

Un `background-image` dipingerebbe il marchio col colore scritto dentro il file, e si ricadrebbe nel problema di (b). Una maschera **ritaglia**: del data URI conta solo il canale alfa, e il colore arriva da `background-color: currentColor`. Per questo il tracciato in `theme/marchio/tassullo-t.svg` **non ha `fill`** — il nero di default riempie, cioè alfa 1 dove il tracciato copre, ed è esattamente ciò che serve. Effetto collaterale utile: sparisce anche l'esadecimale, che la regola 3 non ammette nemmeno dentro un SVG.

Verificato in Chromium sullo Storybook costruito: `background-color` risolto a `oklch(0.9455 0.0027 106.45)` — cioè `--sidebar-accent-foreground`, il token scritto sul `<span>` — e `mask-image` col data URI applicato, in chiaro e in scuro.

### Percent-encoding, non base64

Un SVG è testo, e un data URI percent-encoded resta **leggibile**: si apre il CSS e si vede il tracciato. Costa anche meno — base64 gonfia di un terzo, il percent-encoding di un SVG di poco più del 10%. Si codifica **il minimo che serve**: `%` per primo (o ri-codificherebbe le proprie uscite), `#` — che in un URL apre il frammento e **troncherebbe la maschera a metà, senza errore** — le virgolette doppie, `<` e `>`.

### La misura, e perché `size-*` è la classe giusta

Il `viewBox` è 24×38: la T è **più alta che larga**. La classe dichiara `aspect-ratio: 24 / 38`, letto dal `viewBox` dallo script e non scritto a mano. Con `h-*` la larghezza la calcola l'`aspect-ratio`; con `size-*` l'aspect-ratio è inerte (entrambe le dimensioni sono date) e a tenere le proporzioni è `mask-size: contain`, che allinea il marchio all'**altezza** e lo lascia stretto dentro il quadrato — che è come si allinea alle icone delle voci, tutte quadrate. Misurato nel rail: `size-6` dà 24×24 in densità normale e **36×36 in touch**, perché `size-*` deriva da `--spacing`.

### `@layer components`, e non un blocco senza layer

Le regole stanno in `@layer components`, così le utility Tailwind **vincono** su di esse: `size-*` sovrascrive l'altezza predefinita di `1em`, e `text-*` cambia il colore. Senza layer le nostre regole batterebbero le utility, che è il contrario di ciò che serve. Il layer resta CSS valido anche dove Tailwind non ci fosse.

### Il file è **generato**, e sotto gate

`registry/tassullo/theme/tassullo-logo.css` esce da `scripts/build-logo-css.ts` (`npm run logo:build`), e `npm run check:logo` fallisce se diverge — quinto gate di `npm run check`. Stessa disciplina del carattere e per la stessa ragione: **un data URI non è ispezionabile a occhio**, quindi una divergenza resterebbe invisibile per sempre. Il gate è stato provato su un difetto vero — un carattere aggiunto in coda al file — ed esce con codice 1.

La sorgente `theme/marchio/tassullo-t.svg` **non viaggia nel registry**: è il file da cui si genera, come i `.woff2` in `theme/fonts/`.

### Il marchio esteso: non esiste un asset, e non se ne inventa uno

D13 chiedeva di chiudere anche «se serve il marchio esteso accanto alla sola T». **Il file non esiste**: né Anagrafe né il v1 ne hanno uno — in produzione il marchio esteso è *composto*, la T più il nome dell'applicativo in Inter semibold, ed è la forma che `tassullo-app-shell` monta in testata. Se un giorno arriva un logotipo vero, è **una riga in più** nell'elenco `MARCHI` dello script, non un meccanismo nuovo: la classe comune e il gate ci sono già.

**Resta un'eccezione, e va conosciuta**: favicon e icona PWA. Un file servito al browser **prima** del CSS non può leggere né le classi né le variabili del tema, e infatti la favicon di Anagrafe ricopia l'antracite a mano. Quella eccezione era già dichiarata nel v1 e resta.

---

## 29. La prima misura di D10: a schermo stretto il padding non è il colpevole (M3.1, 2026-09-10)

**Conclusione: a 375px la densità touch costa 16px di larghezza utile (−4,7%), ma **10,6%** di testo per riga — e sulla scrivania costa molto di più, per un motivo diverso.** Misurato in Chromium sullo Storybook costruito, sulla story `Blocchi/App shell`, quattro celle viewport × densità.

**Numeri rimisurati dopo M1.6** (2026-09-10): la scala tipografica è cambiata, quindi i caratteri per riga sono cambiati con essa. Le larghezze **no** — vengono da `--spacing`, che M1.6 non tocca, e coincidono al pixel con la prima misura. Fra parentesi i valori della misura di M3.1, con la scala vecchia.

| cella | colonna | fascia | padding | larghezza utile | caratteri per riga |
|---|---|---|---|---|---|
| 1440 × normale | 256 | 48 | 16 | **1148** | 156 *(165)* |
| 1440 × touch | 384 | 72 | 24 | **1008** | 129 *(136)* |
| 375 × normale | — | 48 | 16 | **343** | 47 *(49)* |
| 375 × touch | — | 72 | 24 | **327** | 42 *(44)* |

**Il righello è stato tarato prima di fidarsene.** Rimisurando la scala *vecchia* con lo strumento nuovo escono 166 / 137 / 50 / 44: la stessa misura a meno di un carattere, che è la differenza fra due stringhe campione diverse. Senza questa taratura non si saprebbe se lo scarto è la scala o il metro — ed è la stessa cura di §27.1 applicata a una misura invece che a un gate.

I caratteri per riga si misurano, non si stimano: una stringa di 100 caratteri a `text-base` dentro l'area di contenuto vera, e la larghezza utile divisa per la sua.

**Il rilievo che ribalta l'assunzione del piano.** `PIANO.md` §M3.1 dà per scontato che a mangiare la larghezza sia il **padding di pagina** — «sono quelle utility, non le altezze dei controlli». A 375px non è così: sotto i 768px la colonna esce dal DOM, quindi il padding è l'**unica** cosa che toglie larghezza, e toglie 16px in tutto. A perdere il 10,6% del testo per riga non è la larghezza (−4,7%) ma il **corpo**, che dopo M1.6 passa da 15 a 16px: le due leve di M1.4 tirano nello stesso verso e si sommano.

**E sulla scrivania il colpevole è un terzo ancora.** A 1440 la larghezza utile cala di 140px (−12,2%) e **128 di quei 140 sono la colonna**, che passa da 256 a 384 — l'override di densità di M2.5, che è deliberato. Il contenuto scende sotto `--container-page` (1056 contro 1180): in touch, a 1440px, **la larghezza massima di pagina non è più il vincolo**, lo è la colonna. Chi progetta una tabella larga in touch deve saperlo.

**Il rimedio che il piano prevedeva — un `--space-page` che non derivi da `--spacing` — non serve al problema che si è misurato**: a 375px varrebbe 16px su 343, cioè meno della metà di ciò che si perde.

**E M1.6 ha alzato il prezzo, consapevolmente.** Nella cella stretta i caratteri per riga scendono da 44 a **42**: sono due caratteri pagati per la leggibilità, ed è esattamente il conto che D16 aveva fatto prima di scegliere. L'allineamento pieno a shadcn (`base` 16 in normale, quindi ~17 in touch) era stato scartato perché avrebbe portato la cella a ~39; la scala «+1» ne costa 2 invece di 5. La misura conferma la stima su cui la decisione è stata presa, e sposta il verdetto di D10 — che resta di M4.2 — su una base un po' più stretta di prima. Il verdetto resta di M4.2, su una pagina vera; questa è la misura, non la decisione.

**Un quinto rilievo, trovato guardando invece che misurando.** A 375px in **touch** il percorso della fascia andava **a capo dentro la barra** — in densità normale, alla stessa larghezza, ci stava. È la stessa cella di D10 vista nella fascia invece che nel contenuto, ed è la prova che la densità su schermo stretto non è un problema del solo corpo pagina. Il rimedio sta nell'app (i livelli intermedi del breadcrumb spariscono sotto i 768px, come nel `sidebar-07` di shadcn), e il guscio fa la sua parte con `min-w-0` sullo slot della fascia: garantisce che a cedere sia il percorso e non le azioni a destra.

---

## 30. La scala tipografica era due punti sotto shadcn (D16, aperta in M3.1, **attuata in M1.6**, 2026-09-10)

**In vigore dal 2026-09-10: `xs 12 / sm 13 / base 15 / lg 16 / xl 19 / 2xl 27 / 3xl 31`, zero gradini nostri.** La scala del v1 rendeva ogni componente shadcn 2px più piccolo di com'è disegnato; `--text-md` è fuso in `--text-sm` e `--text-title` è diventato `--text-2xl`, con `3xl` tarato accanto. Rilevato da Francesco confrontando la style guide con i blocchi di `ui.shadcn.com`; misurato invece che discusso, e **attuato in M1.6** — questo paragrafo descrive il tema com'è, non una proposta.

I valori in densità touch **non sono più scritti a mano**: escono da `arrotonda(px × 1.08)` applicato alla scala normale, cioè dalla stessa regola che il tema dichiarava già a parole. Erano l'unico dato del tema con due fonti, e due fonti per un dato solo divergono al primo ritocco.

| gradino | normale | touch |
|---|---|---|
| `xs` | 12 | 13 |
| `sm` | 13 | 14 |
| `base` | 15 | 16 |
| `lg` | 16 | 17 |
| `xl` | 19 | 21 |
| `2xl` | 27 | 29 |
| `3xl` | 31 | 33 |

**Le interlinee non sono state toccate**, ed era giusto così: in Tailwind v4 ogni gradino porta una `--text-*--line-height` espressa come **rapporto**, quindi segue la misura da sé. L'unico salto voluto è il titolo di pagina, che passando da `title` a `2xl` prende l'interlinea di Tailwind (1.333) dove prima ereditava 1.5.

### shadcn non tocca la scala, quindi il confronto è esatto

Verificato che il preset non dichiara nessun `--text-*`: shadcn usa la scala di default di Tailwind. Non serve misurare il loro sito.

| gradino | shadcn | Tassullo v2 (v1) | differenza |
|---|---|---|---|
| `text-xs` | 12 | 11 | −1 |
| **`text-sm`** | **14** | **12** | **−2 (−14%)** |
| `text-base` | 16 | 14 | −2 |
| `text-lg` | 18 | 15 | −3 |
| `text-xl` | 20 | 18 | −2 |

**I pesi coincidono** — 400 sulle voci, 500 sull'attiva e sulle etichette, 600 sul nome dell'applicativo: la differenza è tutta di dimensione. In M1.2 abbiamo portato dentro la scala del v1 tenendo i **nomi** di shadcn, ma le loro altezze e i loro padding sono tarati su un `sm` da 14px: chiedere allo stesso riquadro di contenere un testo da 12 dà testo piccolo con troppa aria intorno.

### Tre gradini reggono tutta l'interfaccia

Contati gli usi nei componenti spediti (le story non contano, non le spedisce nessun item):

| gradino | nostri componenti | originali shadcn |
|---|---|---|
| `text-sm` | 72 | 68 |
| `text-xs` | 22 | 21 |
| `text-base` | 9 | 8 |
| `text-md` | **2** | — |
| `lg`, `xl`, `title` | **0** | 0 |

`sm` da solo è il **69%** degli usi. `lg`, `xl` e `title` il tema li tara e **non li usa nessun componente**: vivono nella style guide — e `title` ha perso anche l'ultimo consumatore quando M3.1 ha tolto il titolo di pagina.

### `text-md` è un gradino nostro, ed è il gradino del bottone

Lo usano **due file**, `button.tsx` e `button-group.tsx`, dove l'originale shadcn scrive `text-sm`. Esiste solo per portare il bottone da 12 a 13px, che è la misura del `.btn` del v1. Il commento nel tema — «chip, breadcrumb, testi densi» — è **falso**: il breadcrumb usa `text-sm`, i chip del combobox pure. È un'intenzione del v1 mai realizzata.

Da cui la scelta di **fonderlo in `sm` a 13px**: il bottone resta esattamente i 13px di oggi, e `button`/`button-group` tornano a scrivere `text-sm` come l'originale. **Non aggiunge una divergenza da shadcn: ne toglie due**, e riduce il ri-stile del bottone al solo raggio (`rounded-md` 6px contro `rounded-lg` 10px, che è identità di marchio). Le altezze non erano mai divergenti: `h-8`/`h-6`/`h-7`/`h-9`, identiche all'originale.

### Perché `+1` e non l'allineamento pieno

La scala allineata (`sm` 14, `base` 16) è la più corretta in astratto, e c'è una regola nostra che la sostiene — 4bis punto 3, «se il v1 non ci sta dentro si adatta il v1, non shadcn». Ha però un costo che va **contro** il motivo per cui esiste la densità touch: a 375px in touch il corpo passerebbe da 15 a 17px e i caratteri per riga da 44 a circa 39. In cantiere significa più scorrimento. La scala scelta recupera il grosso della leggibilità senza pagare quel prezzo.

Scelta di Francesco il 2026-09-10, provata sul **banco tipografico** — una pagina coi componenti veri (DOM catturato dalle story, CSS compilato e Inter inlinati) e le tre scale commutabili dal vivo, con i caratteri per riga misurati e non stimati.

### Il buco che nessuno vedrebbe, e che il gate deve chiudere

**Un gradino che il tema non tara non scala con la densità.** I due blocchi `[data-density]` ridichiarano solo i gradini nostri: se un blocco scrivesse `text-2xl`, quello renderebbe 24px in densità normale **e 24px in touch**. Nessun errore, nessun avviso — il testo semplicemente non cresce quando cresce tutto il resto. Oggi il buco non è aperto (nessun componente usa `2xl`) ma è aperto per costruzione, e la FASE 3 ha ancora nove blocchi da scrivere.

Stessa famiglia, e più insidiosa: tolto `--text-md`, la classe `text-md` **non esiste in Tailwind**. Un `text-md` dimenticato in una story non è un errore di compilazione: è un'utility sconosciuta che non emette niente, e il testo eredita la misura del genitore. Muto, di nuovo.

Rimedio, **fatto in M1.6**: `check:registry` segnala ogni `text-*` usato nel registry che il tema non tara, e distingue i due difetti perché hanno rimedi opposti — un `text-4xl` **esiste** e rende, semplicemente non scala; un `text-md` non esiste affatto. Il gate è stato **visto fallire** su entrambi, piantandoli a turno in `badge.tsx` (§27.1: un gate nuovo si prova su un difetto noto, mai su codice pulito). E la prova migliore è arrivata da sola: girando sul codice pre-M1.6 il gate ha segnalato **esattamente i due `text-md` veri**, quelli di `button` e `button-group`.

### Rettifica in giornata: anche `--text-title` esce

Segnalato da Francesco subito dopo: tolto il titolo di pagina, `title` non ha più consumatori nel codice spedito, quindi **si toglie anche lui**. La scala superstite è allora `xs 12 / sm 13 / base 15 / lg 16 / xl 19`, cioè **«+1» esatto su ogni gradino del v1**, con `md` fuso in `sm`.

**A una condizione, però, e non è formale**: qualcosa deve coprire la tipografia di pagina, o la FASE 4 — il titolo del login, i numeroni del cruscotto — andrà a pescare `text-2xl`/`text-3xl` di Tailwind, che il tema **non tara**, e ricadrà esattamente nel buco descritto qui sopra: 24px in normale e 24px in touch. Togliere `title` va quindi accompagnato dal **tarare `2xl` e `3xl`**.

L'esito è più pulito della situazione di partenza: **zero gradini nostri**, tutti i nomi sono quelli di Tailwind, e ogni nome che un componente possa scrivere è tarato dal tema. Che è la definizione operativa di «resa uniforme».

### Uno scostamento: il conto dei ri-stilati non è sceso

Il piano di M1.6 si aspettava che `check:registry` calasse, perché `button` e `button-group` tornano a scrivere `text-sm` come l'originale. **Non è successo**, e la ragione è che il gate conta le **stringhe** di classi divergenti, non le classi: quelle due stringhe divergono ancora sul **raggio** — `rounded-md` (6px) contro `rounded-lg` (10px) — che è identità di marchio e resta. Il conto sta a 8 e 4 come prima, e i componenti ri-stilati restano 14.

La sostanza di D16 regge lo stesso, e anzi è ora vera alla lettera: su quelle due stringhe **l'unica differenza superstite è il raggio**. Ciò che non regge è la previsione numerica, ed è annotata qui perché un numero atteso e non arrivato, lasciato correre, la sessione dopo si legge come un guasto.

---

## 31. La fascia si misura da sé: `@container` al posto di `md:`/`lg:` (M3.2, 2026-09-10)

**La decisione**: le soglie responsive dell'intestazione di pagina sono **container query sulla fascia** (`@container/fascia`), non media query sulla viewport.

**Il fatto che la impone**: sotto i 768px la colonna del guscio **esce dal DOM**. Passando da 767 a 768 lo schermo si allarga di 1px e la fascia si **restringe di 255** — di 383 in densità touch. La larghezza dello schermo e la larghezza della fascia non sono monotone l'una nell'altra, quindi una regola scritta sulla prima deve inseguire una discontinuità che la seconda non ha. In M3.1 quell'inseguimento si era espresso come una ramificazione per densità, con dentro una trappola di specificità (`in-data-[density=touch]:` genera `:where()`, che pesa **zero** e perdeva contro `md:block`; ci volle la variante esplicita `[[data-density=touch]_&]:`). Sulla larghezza della fascia la ramificazione **non serve**: due soglie sole, e valgono identiche dentro il guscio, fuori dal guscio e a qualunque densità.

- **`@md` (448px)** — sotto, i livelli intermedi del percorso diventano `…`;
- **`@2xl` (672px)** — sotto, le azioni entrano tutte in un solo bottone «⋯».

**La cosa da sapere prima di misurare, e che costa una misura sbagliata**: una container query `inline-size` guarda il **riquadro di contenuto**, cioè al netto del padding — qui `px-4`, che segue la densità: 32px in tutto in normale, 48 in touch. Una fascia larga 480px di bordo ne ha 432 utili in touch, quindi **sta sotto** `@md` mentre a occhio sembrerebbe sopra.

**Le otto celle**, misurate in Chromium sullo Storybook costruito — larghezza utile della fascia:

| viewport | densità | colonna | fascia (utile) | percorso | azioni |
|---|---|---|---|---|---|
| 1440 | normale | 256 | 1152 | intero | bottoni interi |
| 1440 | touch | 384 | 1008 | intero | bottoni interi |
| 1024 | normale | 256 | 736 | intero | bottoni interi |
| 1024 | touch | 384 | 592 | intero | «⋯» |
| 768 | normale | 256 | 480 | intero | «⋯» |
| 768 | touch | 384 | 336 | `…` | «⋯» |
| 375 | normale | — | 343 | `…` | «⋯» |
| 375 | touch | — | 327 | `…` | «⋯» |

**343 e 327 sono, alla cifra, le due larghezze di §29**: è la stessa larghezza di D10, vista nella fascia invece che nell'area di contenuto. In tutte e otto le celle la fascia resta **una riga sola** e la pagina non sborda — il difetto che M3.1 aveva trovato guardando (il percorso a capo dentro una barra ad altezza fissa) ora è impedito dalla forma, non rimediato dalla story.

**Un confine si sposta rispetto a §29, ed è deliberato**: a **1024×touch** le azioni entrano nel menu, dove la regola `lg:` le teneva intere; lì la fascia ha 592px utili. I 1024 di M3.1 erano un compromesso *imposto* dalla ramificazione per densità («a 768 in touch non resterebbe niente»), e una soglia sulla fascia quel compromesso non deve farlo. Nelle altre sette celle le due regole coincidono.

**Ricaduta oltre l'intestazione**: un blocco che si misura da sé si può anche **provare** da sé. La story `Fascia stretta` mostra la forma compatta dentro un contenitore da 320px, a qualunque viewport — e questo conta per il gate, dove il runner di `addon-vitest` non ha un modo affidabile di cambiare viewport: un popup che compare solo sotto una media query sarebbe un popup che il gate non apre mai.

---

## 32. Il pannello del browser dell'app non misura nemmeno le larghezze (M3.2, 2026-09-10)

§22 dice che nel pannello del browser dell'app `document.visibilityState` è `hidden`, quindi `requestAnimationFrame` non scatta mai, e che per questo i popup di Base UI sembrano non rispondere alla tastiera. **La conseguenza è più larga di così, e non riguarda solo i popup: le transizioni CSS sono guidate dallo stesso clock di fotogrammi.**

Misurato commutando la densità sul guscio: la colonna ha `transition-[width]`, e con la pagina considerata nascosta la transizione **non avanza**. Il risultato non è un errore, è una lettura **sfasata di una misura** — densità `normale` che riporta una fascia da 1056px (cioè la colonna touch da 384) e densità `touch` che ne riporta 1184 (la colonna normale da 256), con `--spacing` che nel frattempo dichiara il valore giusto. Due tentativi con esiti incrociati prima di riconoscerlo; `getBoundingClientRect` forza il layout, non il tempo.

**La regola operativa**: qualunque misura su qualcosa che **transisce** — larghezze, posizioni, opacità — si prende in un **browser vero**, Chromium di Playwright headless contro lo Storybook costruito. Il pannello resta buono per guardare uno stato fermo e per gli screenshot; non è un banco.

---

## 33. La tabella: TanStack Table v9, e dove passa la riga fra loro e noi (M3.3, 2026-09-10)

**La decisione**: `tassullo-data-table` è un **blocco**, costruito su `@tanstack/react-table` **v9** (9.2.4, la stabile). Le **colonne restano di TanStack**; il **contorno è nostro**.

**Perché non è una primitiva ri-stilata.** Chiesto all'MCP prima di scrivere (regola 4bis, gradino 1): nel registry shadcn `data-table` **non esiste**. C'è `table` — le sei etichette HTML vestite, che abbiamo già — e `data-table-demo`, che è un `registry:example` e per lo stile `base-nova` **non è nemmeno pubblicato** (`shadcn view` risponde *not found*). La pagina «Data Table» è dichiaratamente una **guida**, e la ragione che shadcn dà è esplicita: «ogni tabella che ho scritto era diversa; metterle tutte in un componente vuol dire perdere la flessibilità che l'headless dà».

Quindi: **nessun originale da cui divergere, nessuno snapshot in `registry/.upstream/`, nessuna riga in `componenti-propri.json`** — che è il registro di ciò che sta *al posto* di una primitiva, e questo non sostituisce niente. Sta in `blocks/`, dove `check:registry` verifica la sola regola 3. `componenti-propri.json` **resta vuoto**, ed è la condizione da difendere.

**Perché la guida non basta.** La flessibilità che shadcn non vuole perdere, noi non la vogliamo pagare quattro volte: la guida lascia intero a chi la segue tutto il contorno — caratteristiche, stato, ricerca, paginazione, colonne nascoste, stato vuoto — da riassemblare a mano in ogni pagina. È il meccanismo esatto con cui le app del v1 sono divergite: nessuna ha scritto la tabella *male*, l'hanno scritta ognuna *un po' diversa*. Prodotti, Famiglie, Norme e Pubblicazioni di Anagrafe sono quattro volte la stessa tabella.

**Dove passa la riga**, ed è la parte che decide il costo dei futuri aggiornamenti: `creaColonne()` è `createColumnHelper` di TanStack con la sola generica delle caratteristiche già messa. Chi scrive una colonna scrive **TanStack vero** — `accessor`, `display`, `columns`, `sortFn` — e la documentazione che gli serve è la loro, non una nostra parafrasi in italiano che invecchia. Nostro è ciò che in quattro pagine si copia identico.

### La v9 non è la v8 che si ricorda

È **a caratteristiche**: `tableFeatures()` dichiara ciò che serve e il resto sparisce dal bundle. Cadono i `get*RowModel` fra le opzioni — i modelli di riga si creano con `create*RowModel()` e si registrano lì — e cadono anche le funzioni di filtro e ordinamento incorporate, da registrare una per una sotto `filterFns` / `sortFns`. `useReactTable`, `getCoreRowModel()` e `flexRender(...)` sono v8: qui sono `useTable` e `<table.FlexRender />`.

Le funzioni di ordinamento registrate sono **quattro**, e non per abbondanza: `text`, `alphanumeric` (o `IN-9` finirebbe dopo `IN-10`), `datetime`, `basic`.

### Tre scostamenti dalla guida, tutti misurati

1. **Si cerca in tutta la tabella, non in una colonna.** La guida filtra `email`, cioè una colonna scelta a mano. Qui è `globalFilteringFeature`; le colonne che non devono entrarci dicono `enableGlobalFilter: false` (nella story, `Rev.` e `Aggiornato` — cercare «12» avrebbe pescato mezza tabella).
2. **L'intestazione ordina con un clic, non con un menu.** `DataTableColumnHeader` di shadcn apre un menu con Asc/Desc/Nascondi: da tastiera sono quattro gesti per la cosa che si fa più spesso. Qui l'intestazione **è** il bottone e cicla a **tre tempi**. Il terzo conta, ed è verificato: dopo il terzo Invio la tabella torna esattamente all'ordine di partenza (`RA-191, MA-528, AD-961`) — senza, una colonna ordinata per sbaglio non si potrebbe più disordinare.
3. **Il `<th>` dichiara `aria-sort`.** La guida non lo fa e axe non lo pretende; è l'unico modo in cui un lettore di schermo sa che la tabella è ordinata e come.

### Gli stati vuoti sono due, e non è un dettaglio

La guida ne ha uno, `No results.`, che su una tabella **appena creata** dice la cosa sbagliata. «Nessun risultato» dopo una ricerca ha un rimedio — e il blocco offre il bottone che lo esegue — mentre «non c'è ancora niente» no, e il suo rimedio lo conosce solo la pagina (che passa l'azione). Quando **M3.5** stabilirà lo standard unico, il punto in cui intervenire è `TabellaVuota`, uno solo.

### `onSelezione` non esiste, ed è la trappola di `CLAUDE.md` evitata all'origine

La selezione esce dalla tabella attraverso `barra` nella **forma a funzione**, che riceve le righe scelte. Una `onSelezione` si notificherebbe per forza da un `useEffect` le cui dipendenze oneste sono **un array nuovo a ogni render** e una funzione che la pagina scrive quasi sempre inline: l'effetto riparte, chiama `setState`, il render riparte, e React non interrompe il ciclo e non stampa niente. Con la funzione è una chiamata in fase di render, pura, e le azioni di massa stanno dove servono davvero — nella barra. **Nota di strumento**: `oxlint` **ha** la regola `react-hooks(exhaustive-deps)` e l'aveva segnalata; il repo resta ai suoi 3 avvisi preesistenti e **senza la prima soppressione di lint della sua storia**.

### Il difetto che il pannello del browser nascondeva, di nuovo

`DropdownMenuLabel` **vuole un `DropdownMenuGroup` attorno**: in Base UI è `Menu.GroupLabel`, che senza `Menu.Group` **lancia**. Era già scritto in `dropdown-menu.stories.tsx` da M2.x, e qui è stato rifatto lo stesso. Ciò che vale la pena verbalizzare è **come si è manifestato**: nel pannello del browser dell'app la story sembrava sana e il menu «non si apriva», perché l'errore scatta quando il pannello **monta** — e il montaggio Base UI lo schedula in `requestAnimationFrame`, che lì non scatta mai (§22, §32). In Chromium vero la stessa story non renderizzava affatto: `rows: 3, buttons: 3` e il riquadro d'errore di Storybook al posto della tabella. **Il gate l'ha preso** (4 violazioni, categoria `imbracatura`, su `Menu Di Riga` e `Menu Delle Colonne`), e il pannello no. È la terza volta che la stessa causa produce un sintomo che non le somiglia.

### Quel che si misura, si misura in Chromium

Tastiera, sullo Storybook servito, viewport 1440×900:

| gesto | esito |
|---|---|
| 1 Tab dall'inizio | il fuoco è nella casella di ricerca |
| digitare «Marmorino» | 500 → **59 righe**; 9 Backspace → 500 |
| 4 Tab | il fuoco è su «Ordina per Codice: crescente» |
| Invio ×1 | `aria-sort="ascending"`, `AD-104, AD-108, AD-127` |
| Invio ×2 | `aria-sort="descending"`, `RA-996/R, RA-995, RA-967` |
| Invio ×3 | `aria-sort="none"`, e l'ordine di partenza è tornato |
| Invio su «Pagina successiva» | Pagina 1 di 20 → **2 di 20** |

Il fuoco **non si perde** in nessuno dei passaggi.

Larghezze e altezze, quattro celle:

| cella | riquadro | tabella | riga | la pagina sborda? |
|---|---|---|---|---|
| 1440 normale | 1406 | 1406 | 41 | no |
| 1440 touch | 1406 | 1406 | 61 | no |
| 375 normale | 341 | **746** | 41 | no — scorre **dentro** il riquadro |
| 375 touch | 341 | **918** | 61 | no — scorre **dentro** il riquadro |

**A 375px la pagina non sborda, ma la tabella nemmeno degrada**: scorre in orizzontale dentro il proprio riquadro, che è ciò che il `overflow-x-auto` della primitiva `table` fa da sé. Funziona e non rompe niente, ma «più della metà delle colonne è fuori dallo schermo senza un segno che lo dica» non è un degrado progettato. **È il lavoro della seconda sessione di M3.3**, insieme al conto dei bersagli in touch.

---

## 34. Il resize delle colonne: no per ora, e il grilletto è scritto (D17, aperta e **chiusa** in M3.3, 2026-09-11)

**La decisione**: **non si fa**, chiusa da Francesco il 2026-09-11 in coda a M3.3.

Non è un rinvio indefinito, ed è la differenza che conta: **è scritto cosa la riapre** — la prima tabella in cui dichiarare le larghezze non basta, cioè dati di lunghezza imprevedibile a priori. Fino ad allora la risposta del design system è `meta.larghezza` più `bloccaPrimaColonna`, tutte e due già in casa e a costo zero.

**Il ragionamento che l'ha chiusa**: il resize risolve **un** problema — una colonna troppo stretta per il suo contenuto — e da M3.3 quel problema si risolve già dichiarando la larghezza. Contro, la maniglia da trascinare non esiste in shadcn e sarebbe il **primo componente nostro in assoluto**, in un `componenti-propri.json` che oggi è vuoto ed è la condizione da difendere. Costruire il primo pezzo proprio per un problema già risolto è il peggior momento possibile per farlo.

Aperta, poche ore prima, da Francesco stesso: «non abbiamo idea di che tabelle svilupperemo in futuro, potrebbe diventare necessario il resize **limitatamente a desktop**». Il resto di questa sezione è l'analisi fatta allora, e resta scritta **apposta**: chi riaprirà D17 non ricomincia da zero.

### Chi ce l'ha

**TanStack Table v9: sì, nativamente**, con due caratteristiche distinte che vanno accese insieme — ed è utile sapere che sono due, perché i nomi si somigliano e fanno cose diverse:

- **`columnSizingFeature`** tiene le larghezze **acquisite**: `columnSizing: Record<string, number>`, più `size` / `minSize` / `maxSize` per colonna, `setColumnSizing`, `resetColumnSizing`;
- **`columnResizingFeature`** tiene il **trascinamento**, che è transitorio: `header.getResizeHandler()` (installa e ripulisce da sé i listener di drag), `columnResizeMode: 'onChange' | 'onEnd'`, `column.getCanResize()`, `getIsResizing()`, `enableResizing` per colonna.

**shadcn: no, e non parzialmente.** Verificato su `registry/tassullo/ui/table.tsx` e sull'originale in `registry/.upstream/table.tsx`: **zero occorrenze**. È sei etichette HTML vestite, e la guida `data-table` non tocca l'argomento. La **maniglia** — il nodo nell'angolo del `<th>`, il cursore, il filo verticale durante il trascinamento — non esiste da nessuna parte: è **gradino 4** della scala 4bis, un componente nostro, da proporre e da tracciare in `registry/componenti-propri.json`. Sarebbe **il primo**, e oggi quel file è vuoto: la condizione da difendere.

### La cosa che contava verificare subito: M3.3 non preclude niente

Il rischio vero di una porta lasciata aperta è costruirci davanti. Non è successo, e anzi:

- **`table-fixed` è un prerequisito del resize, non un ostacolo.** A larghezza automatica il contenuto ha voce in capitolo e una larghezza imposta dall'utente verrebbe contraddetta dalla riga più lunga; a larghezza fissa comandano le intestazioni, che è esattamente ciò su cui il resize scrive. La modifica fatta per fermare il salto delle colonne è la stessa che serve per poterle trascinare.
- **`meta.larghezza` convive**: la utility dichiarata resta il valore **di partenza**, e una larghezza acquisita la scavalca con uno stile inline. Il solo lavoro il giorno che si farà è seminare `columnSizing` dal valore reso, perché `larghezza` è una stringa di classi e `columnSizing` vuole un numero — o si aggiunge a `MetaColonna` un `size` numerico facoltativo accanto.

### I quattro costi, da avere in mano prima di riaprirla

1. **I pixel.** Il resize produce numeri, che finiscono in `style={{ width }}`. La **regola 3** del `CLAUDE.md` li vieta, e lo dice esplicitamente anche per gli `style` inline. Non è un cavillo: è la regola che tiene le misure agganciate a `--spacing`. Attraversare questa porta vuol dire scriverne un'eccezione motivata e circoscritta — «larghezze acquisite dall'utente», non «larghezze» in generale — e insegnarla al gate, o il gate smette di servire.
2. **Le larghezze acquisite non seguono la densità.** Sono pixel: commutando su touch una colonna trascinata a mano resta com'era mentre tutto il resto cresce del 50%. In un tema la cui densità è una delle **due sole leve**, è una crepa da progettare, non da scoprire.
3. **Se non si conserva è peggio di non averlo.** Un ridimensionamento che sparisce a ogni ricarica irrita più di una colonna stretta. Implica esporre `columnSizing` perché l'app lo salvi — cioè un'API in più sul blocco, e una decisione su dove (`localStorage`? profilo utente?).
4. **La tastiera non arriva gratis, e axe non lo direbbe.** È la lezione di **D15**: una griglia completamente non navigabile da tastiera dà **zero violazioni**. Una maniglia di trascinamento è un affordance da puntatore; renderla azionabile da tastiera è lavoro a parte, e non farlo è una scelta da mettere a verbale, non da omettere.

### «Limitatamente a desktop», e come si scrive

Se e quando si farà, la soglia **non** è una media query sulla viewport: è una **container query sulla tabella**, per la ragione già misurata in §31 — sotto i 768px la colonna del guscio esce dal DOM, quindi lo schermo si allarga di 1px e l'area utile si restringe di 255 (383 in touch). Ciò che decide se c'è spazio per trascinare è la larghezza della **tabella**, non quella dello schermo.

### Perché è scritta qui e non lasciata in chat

Perché è esattamente ciò per cui `PIANO.md` §4 tiene le decisioni: *«promemoria scritti perché non riemergano come sorprese fra tre mesi»*. Una decisione chiusa senza motivazione scritta si riapre da sola, e una decisione chiusa **senza il proprio grilletto** si riapre nel momento sbagliato — o non si riapre affatto quando servirebbe.

**Il grilletto, per esteso**: una tabella i cui dati non hanno una lunghezza prevedibile, dove quindi nessuna `meta.larghezza` è quella giusta per tutte le righe. Se e quando capita, si rilegge questa sezione — i quattro costi sono già misurati — e si decide di nuovo, non da capo.

---

## 35. Conferma o annullo: due risposte alla stessa domanda (D18, **chiusa** in M3.5, 2026-09-15)

**Aperta da Francesco**, a `confirm-dialog` appena scritto: «mettiamo un alert o sonner con es. la possibilità per l'elimina di annullarlo? Vale la pena definirlo ora».

**Sì, vale la pena definirlo ora. No, non va dentro `confirm-dialog`, e non si costruisce in M3.4.** Qui sta il perché, perché la decisione è di Francesco e va posta con i fatti già raccolti.

### 1. Non sono complementari: sono alternative

Confermare prima e poter annullare dopo rispondono alla **stessa** domanda — «e se non volevo?» — e messe insieme sono peggio di ciascuna delle due. Chi ha già confermato in un dialogo non legge il toast che compare un istante dopo; chi ha il toast non voleva il dialogo. Il risultato sono **due interruzioni per un'azione sola**, e soprattutto una conferma che si svuota: se tanto si può annullare, il dialogo si clicca via senza leggerlo, ed è esattamente il momento in cui smette di proteggere qualcuno.

La scelta quindi non è «aggiungiamo anche l'annullo», è **quale dei due, per quale tipo di azione**.

### 2. Quale dei due lo decide il dato — e in Anagrafe il dato ha già una regola

`docs/PIANO.md` di Anagrafe, §sullo schema: *«soft delete solo dove indicato, **tutto ciò che è dichiarato verso l'esterno non si cancella mai, si supera**»*.

È dirimente. La gran parte delle azioni che in interfaccia sembrano distruzioni — archiviare una scheda, superare una revisione, ritirare una pubblicazione — in Anagrafe **non sono cancellazioni**: sono passaggi di stato, reversibili. Sono il caso da **annullo**, e per quelle un dialogo di conferma è un attrito che non compra niente. Restano poche cancellazioni vere — una bozza mai pubblicata, un allegato caricato per sbaglio — ed è lì che il dialogo serve.

### 3. C'è un vincolo tecnico che il disegno non aggira

Un «Annulla» dentro un toast è **una bugia** se l'API ha già cancellato e non sa ricreare. Le strade sono due, e nessuna delle due è una scelta del design system:

- **differita**: l'azione non parte, il toast *è* la finestra, e si committa allo scadere. Costa un annullo che funziona sempre e un'attesa di qualche secondo prima che la cosa sia davvero fatta;
- **ripristino**: l'azione parte subito e l'API espone il rientro (soft delete, o passaggio di stato inverso). Costa un endpoint.

**È la domanda per Francesco**, e nessuno la può rispondere al posto suo: per le cose che in Anagrafe si «eliminano» davvero, l'API farà un soft delete ripristinabile, o l'annullo va costruito come azione differita lato client?

### 4. Il posto dove scriverlo esiste già, ed è M3.5

`PIANO.md` §M3.5: *«`empty-state`, `page-skeleton`, `error-state`: sono lo standard vincolante unico per caricamento, errore, vuoto e **successo** che `docs/INTERFACCE.md` §1 di Anagrafe impone»*. L'annullo è una forma del **successo**, non una forma della conferma.

E `INTERFACCE.md` §1.1 di Anagrafe ha già scritto la regola di ingaggio, prima ancora che il problema si ponesse: *«Toast: non ancora introdotti … Se una fase futura introduce un flusso che richiede un messaggio sopravvissuto alla navigazione, **si adotta UN solo pattern in questo file prima di usarlo**, non uno diverso per pagina.»*

Infilare un toast dentro `confirm-dialog` sarebbe letteralmente il «uno diverso per pagina» che quel paragrafo vieta — e lo sarebbe nel posto peggiore, perché un blocco lo diffonde in tre applicazioni in un colpo solo.

### Cosa c'è già, e non va rifatto

`sonner` è installato, e la sua story `ConAzione` porta scritta **metà della regola**, dalla FASE 2: *«L'azione dentro un toast è sempre ridondante: il toast sparisce, e chi non fa in tempo dev'essere in grado di fare la stessa cosa dalla pagina. Annulla qui è una comodità, non l'unica via.»* Quella riga vincola già il disegno: un annullo che è **l'unico** modo di rientrare non è accettabile, perché il toast dura sette secondi e chi si distrae ha perso il dato.

### Verdetto: M3.5

Con, in ingresso, la risposta alla domanda del punto 3. Se la risposta è «soft delete ripristinabile», l'item è sottile e sta in una funzione sopra `sonner`; se è «differita lato client», è una piccola macchina a stati con un timer e va guardata con la stessa cura dell'attesa di `confirm-dialog`.

**Ciò che questa sezione impegna a non fare**, qualunque sia la risposta: non si mettono **tutti e due** sulla stessa azione.

### Verdetto (2026-09-15): differita lato client — provvisorio

Francesco, interrogato sulla domanda del punto 3 in apertura di M3.5, non aveva una risposta pronta («non so, spiegami cosa comporta ogni scelta»); dopo il confronto sui due costi — nessun contratto backend richiesto per la strada differita, contro un endpoint di soft-delete/ripristino che oggi non esiste per Anagrafe nella strada del ripristino — ha scelto **differita lato client**, esplicitamente **provvisoria**: da rivedere con Roberto a design system finito, per la conversazione dov'è un backend a decidere se un soft-delete generalizzato ha senso per altre ragioni.

Costruito in M3.5: `tassullo-toast-con-annullo` (`registry/tassullo/blocks/toast-con-annullo.tsx`). `azione` non parte finché il toast non si chiude da sé (`onAutoClose`) o viene scartato senza cliccare «Annulla» (`onDismiss` — verificato nella sorgente di sonner che il clic sull'azione non passa da lì, solo lo swipe e la X: `node_modules/sonner/dist/index.mjs`, il bottone azione chiama solo `deleteToast`). Cliccare «Annulla» marca un flag e basta: `azione` non viene mai invocata.

---

## 36. D11, verdetto: non si adotta il generatore `typeset` di shadcn (M3.8, 2026-09-15)

**La domanda posta in §20**: il testo lungo — editor, diff, MDX — ha bisogno di un preset di leggibilità che oggi non esiste, e shadcn ne offre uno (`typeset`). Il vincolo di adozione (§20, "i preset stanno nel registry, nessuna app li modifica") era già deciso **a prescindere** dall'esito; restava solo il sì/no. Qui il sì/no.

### Verdetto: no, non in questa forma

Tre ragioni, in ordine di peso.

**1. Non è uno script, è un builder interattivo.** `tema.css`, `inter.css` e `tassullo-logo.css` — i tre precedenti di "file generato che il registry distribuisce" — nascono tutti da uno script in `scripts/`, rilanciabile, con una sola fonte a monte (la palette, i `.woff2`, gli `.svg`). `typeset.css` non ha un endpoint o un comando: si ottiene componendo scelte in una pagina web (`ui.shadcn.com/typeset`) e scaricando il risultato a mano. Il file che ne uscirebbe sarebbe l'unico, in tutto il registry, senza un modo di verificare che sia ancora quello — lo stesso problema che `check:font`/`check:logo`/`check:contrast` esistono per non lasciare aperto altrove.

**2. Il caso d'uso reale di M3.8 non ne ha bisogno.** `typeset` risponde al contenuto **reso da markdown** — titoli, citazioni, tabelle, codice. Lo schema di `rich-text-editor` (sopra, in questo stesso file) non ha nessuno di questi: due marcatori (grassetto, corsivo), un marcatore in più (apice), due liste, un link. È deliberatamente **fuori dalla forma** che `typeset` stila. Le regole di rendering che servono davvero — spaziatura fra paragrafi, indentazione delle liste, colore e sottolineato dei link — sono sei righe di utility scritte a mano nel blocco stesso (`rich-text-editor.tsx`), sui token del tema, senza bisogno di un secondo sistema di leggibilità che si sovrappone al primo.

**3. Il punto di attrito misurato in §20 resta aperto, e la sua stessa causa (D10) non è ancora chiusa.** `typeset` porta una leva responsiva propria (+12,5% sotto 768px) che si compone con la densità touch; il verdetto su come le due leve devono comportarsi insieme è di **M4.2**, non ancora raggiunto. Adottare ora un sistema la cui interazione con la densità è nota per essere sbagliata, per un caso d'uso che non lo richiede, sarebbe comprare un problema prima che serva la soluzione.

### Cosa resta aperto

`Primitive/Tipografia` (M2.1, §20) resta l'unica risposta del design system al testo dell'**interfaccia** — sei parti enumerate, per elemento. Il testo **lungo** reso da markdown vero (le pagine MDX di questa stessa style guide, un'eventuale nota tecnica multi-paragrafo in Anagrafe) resta senza standard: se un consumatore concreto lo chiede, si riapre la domanda con in mano un caso reale — e a quel punto, se la risposta resta "sì", il builder va rifatto come script proprio (stessa fonte, stesso confronto binario di `check:font`), non scaricato a mano. Annotato qui perché non sia letto come una dimenticanza.

### D8, di passaggio: la terza scelta

`@tiptap/react` (v3, `@tiptap/starter-kit`, `@tiptap/extension-character-count`, `@tiptap/extension-superscript`) per `rich-text-editor` — stessa ragione delle prime due (`react-dropzone`, `react-pdf`): è headless, la barra resta interamente nostra. `StarterKit` include già `link` e `underline`, quindi non serve `@tiptap/extension-link` come pacchetto separato — installato e poi disinstallato in questa sessione, appena verificato. `underline` è spento nello schema (non è nella barra ridotta di M3.8, e lasciarlo accettabile dallo schema senza un bottone per toglierlo sarebbe stata un'incoerenza). D8 resta **TODO** in `CHECKLIST.md`: chiude dopo M3.9 (`diff-view`, l'ultima libreria).

### Un bug preso testando davvero, non leggendo il codice

Prima versione di `rich-text-editor`: un `useEffect` risincronizzava `value` (controllato) dentro l'editor confrontandolo con `serializza(editor)` — la serializzazione **corrente**. Provato in Chromium (non dichiarato): digitare in `VicinoAlLimite`, la storia col pattern controllato, **non inseriva mai nessun carattere** — ogni tasto spariva. Causa: `shouldRerenderOnTransaction: true` (necessario perché la barra e il contatore leggano lo stato aggiornato) fa ri-renderizzare il componente **nello stesso istante** della transazione, un giro prima che `onChange` risalga a `value` attraverso lo stato del chiamante. In quella finestra l'effetto vede `editor` già aggiornato ma `value` ancora vecchio, li trova diversi e richiama `setContent(value-vecchio)` — cancellando il carattere appena scritto, a ogni tasto. Corretto confrontando con un ref di "l'ultimo valore emesso da noi" (aggiornato in modo sincrono dentro `onUpdate`, non dal giro di rendering) invece che con lo stato live dell'editor. Riprovato: la digitazione arriva, il contatore sale un carattere alla volta e si ferma esatto a 2048/2048 passando al colore `destructive`.

Il posto è quello previsto — M3.5, non `confirm-dialog` — e la regola del punto 1 resta rispettata: nessun punto d'uso mette conferma e annullo sulla stessa azione.

---

## 37. Righe delle pagine sola-lista: scorrimento infinito, non pagine calcolate (D19, aperta e chiusa in M3.10, coda, 2026-09-15)

> **La lettera D19 è usata due volte in questo file** — qui e in §42 (`native-select`) — ed è una svista di numerazione, non due facce della stessa decisione. Non si rinumera, perché i due numeri sono già citati altrove: **si cita per sezione**, non per lettera.

**La domanda**: come rendere righe-per-pagina alte quanto lo schermo, senza un numero fisso che lascia un vuoto su uno schermo alto o costringe a scorrere su uno basso — per le pagine **sola lista** (Prodotti, Norme, Certificazioni: sidebar → lista → scheda).

### Prima risposta, scartata: `perPagina="auto"`

Righe-per-pagina **calcolate** — misurate col `ResizeObserver`, non indovinate — per riempire il contenitore, restando comunque a **pagine**: menu «Righe» spento, ma «Pagina X di Y» e i quattro salti restavano. L'ultima pagina (o un filtro con pochi risultati) rendeva sempre meno righe della piena, lasciando un vuoto **dentro** il riquadro bordato — corretto con righe di riempimento vuote e `aria-hidden`, della stessa altezza di una riga vera.

**Verdetto di Francesco: no.** Le righe di riempimento si discostano troppo dalla forma di shadcn — nessun blocco della guida ne ha, ed è esattamente il genere di divergenza silenziosa che la regola 4bis vuole evitare. E soprattutto: non serviva reinventarlo. `anagrafe.tassullo.it/caratteristiche` ha già lo scorrimento infinito in produzione, di Roberto, sulla stessa mole di dati — un meccanismo noto, già collaudato, che gli utenti già conoscono.

### Verdetto: `perPagina="infinito"`, correggendo il solo difetto noto

Lo scorrimento infinito di produzione ha un difetto: la testata scorre via con la pagina, e si perde il nome delle colonne. È un problema di **dove** scorre la pagina — l'intero documento — non del meccanismo in sé. `tassullo-data-table` lo riproduce facendo scorrere **il contenitore della tabella**, non il documento, con la testata `sticky top-0` rispetto a quel contenitore: non se ne va mai.

Il caricamento a passi (`PASSO_INFINITO = 40`) usa un `IntersectionObserver` su una sentinella vuota in fondo al corpo, con `root` il contenitore che scorre — non la finestra. **Una sottigliezza CSS l'ha resa più semplice del previsto**: la primitiva `Table` (`ui/table.tsx`, non toccata) avvolge sempre la propria `<table>` in un `<div overflow-x-auto>`. Per una regola del CSS Overflow Module — un asse impostato esplicitamente e l'altro lasciato `visible` fa *calcolare* l'altro come `auto` — quel div ha già, gratis, un `overflow-y: auto` che nessuna classe dichiara mai. Dentro un riquadro ad altezza ferma (`flex-1 min-h-0`), è quel div interno — non il riquadro attorno — a restringersi e a prendersi lo scorrimento verticale vero. Il riquadro esterno resta `overflow-hidden`: serve solo a dare al div interno un'altezza da rispettare, non a scorrere lui stesso. L'osservatore prende quel div per il suo `data-slot="table-container"`, lo stesso modo in cui `page-header.tsx` trova la propria ancora.

**Vuole un contenitore ad altezza ferma per funzionare** — la stessa condizione di `"auto"`, ereditata: `<AppShell contenuto="riempie">` (D di M3.10, coda: `min-h-svh` → `h-svh` quando la pagina lo chiede, predefinito invariato) e la pagina rende una colonna `flex h-full min-h-0` con la tabella `flex-1 min-h-0`.

Il menu «Righe» e i quattro salti di pagina spariscono del tutto (non solo il primo, come nella risposta scartata): non c'è una pagina da saltare. Resta solo il conto («N prodotti», `nomeRighe`), sempre il totale filtrato vero, non quanto è già caricato.

### Cosa resta uguale a qualunque tabella `data-table`

Ricerca, ordinamento, colonne nascondibili, selezione multipla: tutto il resto del blocco non cambia. `perPagina="infinito"` è una terza forma accanto a un numero fisso, non un blocco diverso — la stessa API, `colonne`/`dati`/`cerca`/`barra`, la stessa storia di gate (1092 scansioni, 0 violazioni).

### Confine accertato: replicabile a basso costo, ma solo per dati già in memoria

Chiesto da Francesco, a gate chiuso: quanto costa ripetere la forma su un'altra pagina sola-lista? **Poco, in codice**: tre righe — `<AppShell contenuto="riempie">`, la pagina che rende `flex h-full min-h-0 flex-col` attorno a `PageHeader` + tabella, `<DataTable perPagina="infinito" className="min-h-0 flex-1">`. Nessuna delle tre correzioni prese in coda (il cricchetto, il bordo doppio, lo scatto in scorrimento) va ripetuta altrove: vivono dentro il blocco, non nella pagina che lo consuma.

**Ma il meccanismo rivela progressivamente un array già interamente in `dati`** — non chiede altro al server mentre si scorre. Regge finché l'API della pagina risponde con l'elenco intero in una chiamata sola, com'è oggi per Prodotti in Anagrafe (e come lo simula `generaProdotti` nella story). Una pagina sola-lista futura con un elenco **paginato lato server** — non tutto scaricato in un colpo — chiederebbe un `onCaricaAltro`/`fetchNextPage` che questo blocco oggi non ha: non è un'estensione gratuita, è lavoro in più da preventivare. Annotato nel commento di testa di `DataTableProps.perPagina`, perché è lì che chi replica la forma guarda per primo — non solo qui.

## 38. D10, verdetto: la densità touch regge a 375px così com'è (M4.2, 2026-09-15)

La prima misura (§29, M3.1) aveva già ribaltato l'assunzione del piano — a 375px il colpevole non è la larghezza massima di pagina ma la colonna — senza però un verdetto: mancava una pagina vera, densa quanto basta, su cui prenderlo. `pagina-lista` (M4.2) lo è: filtri, ricerca, tabella con sette colonne potenziali, paginazione.

**Misura**: `pagina-lista` (story `Pagine/Lista`, dati Norme) a 375×812, densità touch. La colonna di contenuto resta **327px** — la stessa identica cifra di §29 (343 → 327, il padding di pagina che toglie 16px in tutto). Nessun bersaglio sotto soglia, nessuna rottura di layout; la tabella scorre in orizzontale com'è il comportamento già gated di `data-table` a larghezze strette (`bloccaPrimaColonna` esiste apposta).

**Verdetto: (a) — non si tocca niente.** La densità touch a schermo stretto è già quella giusta sulla pagina più impegnativa che il registry abbia: il padding di pagina non va scorporato dallo scaling (uscita b, mai servita) e il fattore di densità non va ridotto sotto una soglia di larghezza (uscita c, scartata a monte — avrebbe reintrodotto una dipendenza dal viewport in un meccanismo pensato come scelta dell'app, non del dispositivo).

Provate per completezza anche le altre tre celle (375×normale, 1440×touch, 1440×normale): tutte pulite. `test:a11y` conferma zero violazioni sulle quattro nuove story in entrambe le modalità.

**Ricade su D11 (§36)**: la riserva lì lasciata aperta — l'interazione fra la leva responsiva di `typeset` e la densità touch, giudicabile solo dopo D10 — non si pone più nei termini previsti, perché D10 chiude senza toccare `--space-page` o il fattore di scala: non c'è una seconda leva con cui `typeset` dovrebbe comporsi. D11 resta comunque chiusa per le sue ragioni proprie.

## 39. `tassullo-data-table`: il riquadro ad altezza ferma diventa indipendente da `perPagina` (2026-09-16)

Rilievo di Francesco su `pagina-lista` in uso: con 10 righe il riquadro restava molto più corto dello schermo, con 25 (il default) superava lo schermo e senza scorrere **la pagina intera** il piè — conteggio, salti di pagina — restava fuori vista. Chiesto un riscontro con le best practice di settore prima di intervenire.

**Ricerca** (Pencil & Paper, LogRocket, Setproduct): una tabella dati densa vuole un solo scroll, non due; il piè con conteggio e paginazione sempre visibile, tipicamente `sticky` in fondo; l'intestazione ferma mentre il corpo scorre.

**Diagnosi**: il blocco aveva già questo pattern — riquadro ad altezza calcolata (`altezzaMax`), scorrimento interno su `table-container`, piè sempre fuori dall'area che scorre — ma **solo per `perPagina="infinito"`**. La paginazione numerica non l'aveva mai ricevuto: non un uso scorretto del consumatore, un buco nel blocco.

**Corretto scorporando due decisioni che stavano cucite insieme**: `perPagina` resta *come si caricano le righe* (`"infinito"` a scorrimento, un numero a pagine — invariato); un nuovo `altezza?: "naturale" | "ferma"` (default `"naturale"`, compatibile con l'uso esistente) sceglie *quanto spazio prende il riquadro*, indipendente da `perPagina`. `"ferma"` applica a qualunque paginazione la stessa meccanica che prima girava solo per `"infinito"`. Aggiunto anche `piePagina?: boolean` (default `true`) per togliere conteggio e paginazione dalle tabelle **imbarcate** — non ancora usato, ma previsto per M4.3 (`pagina-scheda`), dove più tabelle piccole condivideranno la stessa pagina senza bisogno del conteggio.

`PaginaLista` passa sempre `altezza="ferma"`: è sempre la pagina intera (a differenza di una tabella dentro una scheda), quindi il riquadro fermo è corretto a prescindere da come `perPagina` carica le righe — la dipendenza dalla sessione precedente (`h-full min-h-0` solo se `infinito`) risolveva il sintomo, non la causa, ed è stata tolta.

**Regressione presa nello stesso giro**: la story `Pagine/Prodotti (Anagrafe)` (M3.10) chiama `DataTable` direttamente con `perPagina="infinito"` ma, scritta prima che le due prop si separassero, non passava `altezza="ferma"`. Il riquadro restava alto quanto prima (per un effetto collaterale di `overflow-hidden` sul modello flessibile — l'altezza automatica di un elemento flex con overflow diverso da `visible` è 0, non quella del contenuto) ma **senza scorrimento interno**: `table-container` cresceva al proprio contenuto (8305px) dentro un genitore che lo ritagliava senza offrire una barra di scorrimento. Corretto aggiungendo il prop mancante.

Tre case reali riportati da Francesco, a guidare la forma finale: **(1)** più tabelle ad altezza fissa nella stessa `pagina-scheda`, senza bisogno del piè — `altezza="ferma"` + `piePagina={false}`, da cablare in M4.3; **(2)** una tabella dentro una `pagina-scheda` fra altro contenuto — `altezza="naturale"` (il default, la pagina scorre); **(3)** `pagina-lista`, la tabella è la pagina — `altezza="ferma"`, cablato ora.

Fonti: [Data Table Design UX Patterns & Best Practices — Pencil & Paper](https://www.pencilandpaper.io/articles/ux-pattern-analysis-enterprise-data-tables), [Data table design: Best practices for better UX — LogRocket](https://blog.logrocket.com/ux-design/data-table-design-best-practices/), [Data table UI design reference guide for 2026 — Setproduct](https://www.setproduct.com/blog/data-table-ui-design).

## 40. Valutazione niko-table: si porta (si riscrive), non si installa — apre la FASE 3bis (2026-09-16)

Francesco ha segnalato [niko-table](https://niko-table.com) (MIT, Semir N., github.com/Semkoo/niko-table-registry, 66★): un registry shadcn su TanStack Table v9, compatibile sia con Radix ("new-york") sia con **Base UI ("base-nova")**, con pattern che `data-table` (M3.3) non copre — righe annidate con subtotale, espansione, resize/pin colonne, scroll infinito, editing a foglio elettronico, filtri sfaccettati, drag&drop righe/colonne. Riscontro su un caso reale: lo screenshot del "Computo metrico estimativo" di Studio Tassullo (`/computo`) mostra righe di voce con sotto-righe di misurazione annidate (dati veri del genitore, non un raggruppamento per colonna — verificato leggendo "Tree Table", che distingue esplicitamente i due pattern), subtotale per voce e totale generale: corrisponde al pattern **Tree** (`getSubRows`) e alla **Data Grid** di niko-table, non a `Grouping` come ipotizzato in una prima bozza di questa valutazione.

**Verificato che l'installazione diretta non è praticabile**, non solo "poco elegante": ogni file di niko-table importa `@/components/ui/table` e `@/lib/utils` fissi, non il nostro alias `@/registry/tassullo/...` (regola 1 di `CLAUDE.md`); il core usa valori Tailwind arbitrari (`h-[600px]`, `max-h-[400px]`, regola 3); e `@niko-table/data-table-ui` installerebbe un proprio `ui/table.tsx`, sovrascrivendo il nostro già ri-stilato (`bg-accent`, `tabular-nums`, M3.3). La sua architettura (Context `DataTableRoot`, feature-detection che scansiona l'albero React cercando nomi di componenti conosciuti, ~35 registry item, API in inglese) duplicherebbe `tassullo-data-table` (già DONE, già montato in `pagina-lista`) invece di estenderlo.

**Verdetto: si porta, non si installa.** Ogni sessione della nuova FASE 3bis parte dal JSON pubblico dell'item (`https://niko-table.com/r/<nome>.json`, raggiungibile senza registrare `@niko-table` in `components.json` — verificato), lo riscrive con i nostri import/token/API italiana in un solo passaggio (non esiste un "originale shadcn" da snapshottare prima come nel ciclo 4ter — qui non si applica), mantiene la nota di attribuzione MIT (Copyright Semir N., "Original work Copyright WebDevSimplified" — licenza permissiva, verificata su GitHub). L'unico pezzo che tocca una primitiva (`ui/table.tsx`, per resize/pin generalizzato, M3bis.3) richiede la conferma esplicita di Francesco **prima** di scrivere codice, per 4bis.4, e una riga in `componenti-propri.json` a lavoro fatto — i blocchi (`data-table.tsx`, nuovo `data-grid.tsx`) non la richiedono, perché non hanno un originale shadcn da cui divergere.

**Verificato sul codice, non solo sulla documentazione niko-table, cosa serve davvero e cosa no**: Row Selection e la barra di azioni di massa sono **già coperti per intero** da M3.3 (`selezione` + `barra` come funzione `(scelti) => ReactNode`, equivalente esatto di `DataTableSelectionBar`) — nessun gap. Column Pinning è **parzialmente coperto**: `bloccaPrimaColonna` (M3.3) è già un pin fisso di prima colonna/sinistra; M3bis.3 lo generalizza, non lo costruisce da zero. Filtri per colonna hanno già la macchina di stato TanStack (`columnFilteringFeature`) ma nessuna UI pronta — gap reale, coperto da M3bis.6 (filtri sfaccettati con conteggio per opzione, richiesto da Francesco: vedere a colpo d'occhio quanti risultati porta ogni valore).

**Ambito deliberatamente escluso da questa ondata** (nessun bisogno verificato oggi, si riapre solo su caso reale): `data-table-aside`, export CSV (Studio ha già Excel/Primus/ZIP lato server), colonne dinamiche a runtime, filtri "query-builder" con AND/OR fra regole (Advanced Filter Table), grid server-side vero e proprio (la pagina "Server-Side Grid" di niko-table resta un riferimento di composizione per chi cablerà `tassullo-data-grid` al backend di Studio, non genera codice di registry). **Skill niko-table** (`niko-table-best-practices`, installabile via `skills.sh`): valutata e **scartata** — insegnerebbe a scrivere codice con l'API e gli import diretti di niko-table, esattamente le convenzioni che questa fase decide di non adottare.

Dettaglio completo delle 10 sessioni (M3bis.0-9), con file toccati e criteri di accettazione, in `PIANO.md` §FASE 3bis e `CHECKLIST.md`.

## 41. M3bis.1, "Tree": il subtotale è una funzione per colonna, non `rowAggregationFeature` (2026-09-16)

`tassullo-data-table` porta ora righe annidate vere (`getSottoRighe`, tradotto da `getSubRows` di TanStack — registrato **sempre** in `caratteristiche` insieme a `rowExpandingFeature`/`createExpandedRowModel()`, perché resta inerte finché nessuna riga ha `subRows`, quindi non serve biforcare la costante per le sessioni che non ne hanno bisogno), il rientro e lo `chevron` di ogni livello (`CellaAlbero`, da comporre nel `cell` della colonna che identifica la riga — non una colonna a sé, come non c'è in un esploratore di file), la selezione a cascata (`colonnaSelezione` ora legge anche `row.getIsAllSubRowsSelected()`/`row.getIsSomeSelected()`, cascata che TanStack già fa da sé in `mutateRowIsSelected`) e il subtotale sulla riga genitore.

**Il subtotale è `meta.sottototale: (righeFiglie, riga) => ReactNode`**, non `columnGroupingFeature`/`rowAggregationFeature` di TanStack (che pure esistono e offrirebbero `aggregationFn: "sum"` dichiarativo). Due ragioni, non una sola:

1. **La struttura è dato vero, non raggruppamento** — è il punto fermo di tutta la FASE 3bis, verificato leggendo "Tree Table" durante la valutazione niko-table (§40): un `Grouping` deriva le righe genitore *dai dati delle foglie* (raggruppa per colonna), un `Tree` le riceve già distinte dal dominio (la voce e le sue misurazioni sono due entità diverse nel database di Studio). Registrare `rowAggregationFeature` accanto a `rowExpandingFeature` inviterebbe a usare l'aggregazione per fare groupby, esattamente il pattern scartato.
2. **Un subtotale di computo porta l'unità di misura col numero** («21,63 m³», non «21.63»), ed è formattazione — dominio della pagina, non del blocco. Una funzione la scrive nella forma che serve (quantità con `Intl.NumberFormat('it-IT')`, importo con `style: 'currency'`); un nome di operazione (`"sum"`) costringerebbe il blocco a indovinare come renderla, o a esporre un secondo prop di formattazione che duplicherebbe quanto la cella normale già fa nel proprio `cell`.

Verificato in Chromium reale (Playwright, non il pannello del browser di questa sessione — vedi il monito già a verbale su quello strumento): `Enter`/`Spazio` su `CellaAlbero` espandono e collassano, `Spazio` sulla casella della voce seleziona a cascata le misurazioni e il conto in fondo («1 di 5 voci selezionate») resta sulle voci, non sulle righe piatte. `npm run test:a11y`: 288 scansioni (passata unica)/0 violazioni sulla nuova story `Albero`; `npm run check` completo: 1152 scansioni (4 passate)/0 violazioni.

## 42. D19: `native-select` **non entra** nel registry — la parità fra sistemi vale più del peso del popup (2026-09-19)

> **Anche §37 porta la lettera D19** (scorrimento infinito): la collisione è una svista di numerazione, e le due decisioni non hanno niente in comune. Chi rimanda a «l'obiezione dell'emoji / del `<select>` nativo» intende **questa**, §42 — è il caso di M4ter.9, `tassullo-barra-contesto`. Si cita per sezione, non per lettera.

**La domanda.** L'analisi delle tre app (M4.6, coda) ha contato **81 `<select>` scritti a mano**: Officina 46, Studio 23, Anagrafe 12. È il numero più alto emerso dal confronto fra il catalogo shadcn e ciò che il registry copre, e la primitiva `native-select` di shadcn sembrava la risposta ovvia: un `<select>` vero con `appearance-none` e un chevron disegnato sopra, `cn` come unica dipendenza, nessun portale, nessun fuoco da riportare indietro, e sul telefono la ruota del sistema.

**Il verdetto è no, e lo dà Francesco con una ragione che il conto degli 81 non tocca.** La tendina di un `<select>` nativo **non la disegna il browser: la disegna il sistema operativo**, ed è l'unico pezzo di interfaccia che un design system non può vestire né uniformare. Le differenze non sono estetiche: su Windows, premendo una lettera, la tendina nativa **non salta alla voce corrispondente**, mentre su macOS sì. Adottare `native-select` significherebbe quindi spedire alle app un componente che **si comporta diversamente a seconda della macchina di chi lo usa** — e le app dello studio girano su entrambe.

È anche la ragione per cui il `select` di Base UI era stato scelto a suo tempo: non per gusto, ma per avere **parità di funzionalità** fra sistemi.

**Verificato, perché una motivazione che attribuisce una capacità va controllata e non data per buona.** Su `Primitive/Select` in Chromium, col popup aperto: premendo `p` si evidenzia **Pubblicato**, `a` evidenzia **Archiviato**, e la sequenza `i`+`n` evidenzia **In revisione** — quindi la ricerca a tastiera c'è, funziona anche su più caratteri, ed è **la stessa ovunque**, perché è la nostra, non quella del sistema operativo.

**Conseguenze operative.**

1. `native-select` **non si installa**, e non va riproposta senza un fatto nuovo. Il fatto nuovo che la riaprirebbe è uno solo: una misura che mostri che il popup di Base UI non regge un caso reale (un `<select>` dentro una tabella con centinaia di righe, per dire), non il semplice «è più leggero».
2. Gli **81 `<select>` scritti a mano non restano dove sono**: si sostituiscono con il `select` che il registry ha già. Non è materia di una primitiva nuova, è materia della **guida di migrazione (M5.5)**, ed è lì che va scritta — con il costo vero, che non è la sostituzione del tag ma il passaggio da `value`/`onChange` di un `<select>` alle props di Base UI.
3. Resta valido il rovescio già a verbale: il popup costa **4 `aria-hidden-focus`** a popup aperto, che il gate spegne nella sola passata `aperto` perché è Base UI a rendere inerte lo sfondo. Il costo è noto, misurato, e accettato — questa decisione lo conferma invece di rimetterlo in discussione.

## 43. Cosa si può prendere da `@reui`, e a quali condizioni (M4ter.1, 2026-09-19)

**Il criterio che distingue libero e a pagamento non è il campo `type`.** Questo
repo l'aveva scritto — «i `wizard-1…7` sono di tipo `registry:block`, cioè Pro
Blocks» — e la conclusione era giusta per caso. **Anche tutti i `c-stepper-1…15`
e i `c-event-calendar-1…5` sono `registry:block`**, e sono liberi.

**Il test che regge, ed è verificabile in un comando:**

> Il **sorgente** sta nel repo `keenthemes/reui`, che ha un `LICENSE.md` solo,
> MIT, senza deroghe?

```bash
curl -s "https://api.github.com/repos/keenthemes/reui/git/trees/main?recursive=1" \
  | python3 -c "import json,sys;print([x['path'] for x in json.load(sys.stdin)['tree'] if 'NOME' in x['path']])"
```

Misurato il 2026-09-19: dei `wizard-*` nel repo ci sono **soltanto gli
screenshot** (`public/screenshots/blocks/application/`), il codice no — quindi
sono davvero Pro, e la loro licenza (`reui.io/legal/license`, che si apre con
«after purchase») vieta alla lettera la pubblicazione in un repo pubblico e il
reimpacchettamento in un'altra component library. I `c-*.tsx` delle gallerie
libere invece **ci sono**, sotto `registry-reui/bases/base/components/<nome>/`.

**Le gallerie libere: dove sono e cosa contengono.** `reui.io/components/<nome>`
elenca le demo di quel componente; i loro titoli veri stanno in
`registry-reui/bases/base/components/<nome>/meta.json`. **Attenzione, i titoli
dei docs sono sfasati rispetto a quelli della galleria**, ed è costato una
ricerca a vuoto: nei docs `c-stepper-12` compare sotto «Vertical», in `meta.json`
si chiama «Stepper with segmented progress bar». Valgono quelli di `meta.json`.

**Ma «libero» non vuol dire «senza licenza», e qui la nota va letta con
attenzione perché il rischio è di buona fede.** Quelle demo sono **MIT**, non
prive di licenza, e la MIT pone una condizione sola: l'avviso di copyright va
conservato «in all copies or **substantial portions**». La conseguenza dipende da
cosa si fa, e sono due casi diversi:

- **Si copia il file nel registry** (è il caso di `stepper.tsx`): noi lo
  **ridistribuiamo** alle app, quindi l'avviso resta nel file e il testo
  integrale viaggia con l'item. `check:registry` lo fa rispettare —
  `avvisoDaConservare` in `REGISTRI_ORIGINE` — ed esce **1** se l'avviso sparisce.
- **Si guarda la demo e si compone la nostra scena** (è il caso di
  `c-stepper-3`, `9`, `12`): lì si prende una *geometria*, non un file, e non si
  ridistribuisce niente di loro. Nessun avviso da portare. È anche l'unica strada
  praticabile, perché le loro demo usano `StepperNav`, che da noi non passa il
  gate di accessibilità.

E **la tavolozza delle demo non si copia comunque**: `c-stepper-3` fa il passo
fatto con `bg-green-500` e `text-white`, cioè colori grezzi di Tailwind che la
**regola 3** del `CLAUDE.md` non ammette. Si prende il meccanismo, i colori
restano quelli del tema.

**Perché questo NON scioglie il nodo del calendario.** Le cinque demo di
`reui.io/components/event-calendar` sono composizioni, non il motore:
`c-event-calendar-1.tsx` è **812 righe** che importano
`@/…/reui/event-calendar/event-calendar`, `-content`, `-i18n`, `-nav`, `-types`.
Restano quindi tutti e due i fatti che hanno fermato M4ter.1, e vanno ricordati
insieme a questa nota, o la si legge come una soluzione che non è:

1. le due viste **non sono installabili separatamente da `add`** — dipendono
   dall'ombrello `@reui/event-calendar`, che come *item* spedisce tutti e 13 i
   file. **Ma la dipendenza del codice è più stretta**, e va misurata invece che
   dedotta dall'item: chiudendo gli `import` a partire da vista mese e agenda si
   arriva a **9 file** più `icon-stack`, cioè **10 — 234 KB, 7 012 righe**.
   Restano fuori davvero `time-grid`, `resource-view`, `nav` e `content`, che
   sono **95 KB**: il «93 KB su 326 lasciati fuori» di §6.11 era **giusto**, e
   questo verbale l'aveva dichiarato falso confondendo ciò che `add` risolve con
   ciò che il codice importa. `recurrence` invece serve, perché `lib` lo importa;
2. `shadcn add` di una vista **sovrascrive cinque primitive nostre già
   ri-stilate** (`button`, `dropdown-menu`, `tooltip`, `scroll-area`,
   `calendar`), perché le risolve da `@shadcn`. I file vanno portati dentro con
   `shadcn view`, come fa `--snapshot`, non con `add`.

**Quello che le demo libere aggiungono davvero**, ed è utile a M4ter.2: sono
**cinque composizioni di riferimento** — tutte le viste con impostazioni dal
vivo, la vista risorse, il dialogo di creazione, i chip d'evento su misura, il
trascinamento per prenotare — da cui leggere come si monta il motore senza
scriverlo a tentativi. Sono materiale di lettura; il blocco `tassullo-calendario`
resta nostro, coi default di casa (settimana da lunedì, niente creazione dal
clic, trascinamento spento).

---

## 44. Il calendario montato: la testata è nostra, la griglia non si naviga con le frecce (M4ter.2, 2026-09-19)

**Prima cosa da sapere, perché cambia come si legge tutto il resto: i dieci file
del motore, che M4ter.1 ha portato dentro senza mai renderizzarli, *rendono*.**
Un mese con le barre pluri-giorno e il calcolo delle corsie, un'agenda,
il «+N altri» col suo popover, la densità touch. Nessuna sorpresa strutturale.
Quello che è emerso montandolo sono quattro fatti, e tre sono scomodi.

### (a) La testata: la nostra, non `event-calendar-nav`

Guardata rendere prima di decidere, com'era prescritto: si è installata la loro
in via temporanea e la si è montata sopra il mese. **Rende**, ed è fatta bene.
Ma il conto è questo:

| | la loro (`event-calendar-nav`) | la nostra (in `calendario.tsx`) |
|---|---:|---:|
| righe | **648** | ~50 |
| peso | **19,6 KB** di codice di terzi | nessun file in più |
| viste offerte dal commutatore | **sei** (mese, settimana, giorno, N giorni, agenda, risorse) | le **due** che spediamo |
| composizione | `dropdown-menu` + `calendar` + `popover` + `tooltip` + scorciatoie da tastiera | `button-group` + `toggle-group` |
| lingua | inglese, da tradurre con `i18n` | italiana, scritta |

Le ragioni per scartarla, in ordine di peso. **Il loro commutatore offre le sei
viste del motore e noi ne spediamo due**: `time-grid` e `resource-view` non sono
nel registry, quindi metà di quel menù aprirebbe viste che non esistono — si
restringe con `views`, ma è codice che resta e che nessuno esercita. **La
testata di Officina è già composta così**: `docs/ANALISI-COPERTURA-APP.md` §6.8
la elenca pezzo per pezzo, `button-group` per «‹ Oggi ›» e `toggle-group` per le
viste, cioè esattamente ciò che si è scritto. E **una testata nostra la
governiamo**: la loro sarebbero 19,6 KB in più da rileggere a ogni aggiornamento
di ReUI, per una barra che è tre bottoni e un interruttore.

Restano fuori, come previsto, anche `time-grid`, `resource-view` e `content` —
e `content` merita una riga: è solo un commutatore di viste (`month` →
`EventCalendarMonthView`, `agenda` → `EventCalendarAgendaView`, …). Con due
viste, il commutatore è un ternario nel blocco.

### (b) La griglia del mese **non si naviga con le frecce**, ed è D15 di nuovo

Misurato in **Chromium vero**, headless, dalla cartella temporanea, con il
controllo dello strumento fatto prima della misura — i tasti arrivano con
`event.key` pieno (`ArrowRight`, `ArrowDown`, `Home`, `End`, tutti
`defaultPrevented: false`) e `document.visibilityState` è `visible`, quindi
«non è successo niente» vuol dire davvero *niente*, non «il tasto non è
arrivato».

| | misura |
|---|---|
| struttura ARIA | `role="grid"` × 1 → `role="row"` × 7 → `role="gridcell"` × **42** — corretta |
| celle con `tabindex` | **0** su 42 |
| frecce / `Home` / `End` sul chip a fuoco | **nessun movimento**, né del fuoco né della selezione |
| `Tab` | cammina i chip uno a uno, in ordine di documento |
| `Invio` su un chip | **seleziona** (`aria-pressed="true"`) |
| «+N altri» | a fuoco con `Tab`, apre con `Invio`, il fuoco entra nel pannello, `Esc` chiude e **il fuoco torna al grilletto** |

**E axe dà zero violazioni su tutto questo.** È esattamente la lezione di D15:
una griglia con la struttura ARIA giusta e nessuna navigazione da tastiera
passa ogni regola automatica.

**Perché non è (oggi) un difetto bloccante, e a quale condizione lo diventa.**
Col default di casa una cella **non ha azioni**: il clic sulla griglia non crea
niente. Un elemento senza azioni non deve prendere il fuoco, quindi la griglia
non navigabile è *coerente* con la scelta di prodotto, non in contraddizione con
essa. Diventa un difetto nel momento in cui un'app passa `onGiornoClick`, perché
allora la cella ha un'azione raggiungibile solo col mouse. Per questo il blocco
accende `showDayAddButton` **insieme** a `onGiornoClick` e non prima: quel
bottone è un `<button>` vero, invisibile finché non lo si sfiora o non lo si
mette a fuoco, ed è l'unico appiglio da tastiera che il motore offre per creare.

### (c) Una stringa ri-stilata dentro `event-calendar-agenda-view.tsx`, e il gate **non la vede**

L'intestazione di giorno dell'agenda formattava la data con `"MMMM d, yyyy"`,
**scritto a mano nel file**, non preso da `i18n.formats`: col `locale` italiano
usciva «settembre 7, 2026». Non si chiude dal blocco — il `locale` traduce le
parole, non ne cambia l'ordine — e la stessa variabile alimenta anche
l'`aria-label` del gruppo, quindi il difetto era doppio. Cambiata in
**`"d MMMM yyyy"`**: una stringa, gradino 2, e le altre tre intestazioni
(titolo del periodo, intervallo d'agenda, popover del «+N altri») si sono
invece chiuse **dal blocco**, riscrivendo `i18n.functions` e
`formats.moreDayHeader`, che è configurazione e non un ri-stile.

**Il fatto da conoscere è però un altro, e riguarda il gate.**
`event-calendar-agenda-view.tsx` cade nella categoria `◌` di `check:registry`
(«originale a segnaposto d'icona: la forma non è confrontabile»), e in quella
categoria il gate **non conta le stringhe ri-stilate**. Quindi questa
divergenza è **muta**: `check:registry` esce verde e non la nomina. È scritta
qui perché è qui che la cercherà chi, alla prossima versione di ReUI, dovrà
rileggere a mano i file `◌` — che è l'avviso che il gate stampa già oggi su
sette file. Non si è allargata la macchina del gate per un caso solo; se i casi
diventano due, si allarga.

### (d) `renderAgendaDayHeader` e `renderAgendaDaySummary` sono configurazione morta

`EventCalendarViewConfig` le dichiara, ma `event-calendar-agenda-view.tsx` non
le chiama mai (verificato a grep su tutti e dieci i file): descrivono un'agenda
ripiegabile che nella versione adottata non c'è. Non è un difetto nostro ed è
innocuo — ma chi provasse a passarle per aggirare (c) perderebbe un pomeriggio.

### (e) Seconda passata, su sei rilievi di Francesco (2026-09-19)

Il blocco della prima passata era **di sola lettura e senza bordi**: si
guardava, non si usava. I sei rilievi, e cosa ne è uscito.

**Il principio che li tiene insieme, ed è di Francesco: «le funzioni che ti ho
chiesto sono tutte presenti su ReUI, non serve inventare nulla».** Ogni pezzo
qui sotto viene da una loro demo, adattato ai nostri token — che è esattamente
ciò che §43 chiama «prendere la geometria, non il file»:

| pezzo | demo |
|---|---|
| dialogo unico crea/modifica/elimina, `apiRef` | `c-event-calendar-3` |
| `renderEvent` con pallino/icona e titolo | `c-event-calendar-4` |
| avatar dell'assegnatario dentro il chip | `c-event-calendar-5` |
| `interactions: { drag, resize }` | `c-event-calendar-3/4/5` |

**1. I bordi.** La griglia del mese ha i soli tratti *interni* (`border-e`
sulle celle, `border-b` sulle righe, `border-t` sulla vista): sui quattro lati
esterni non c'è niente, e su un fondo chiaro il calendario sembrava appoggiato
sul nulla. Chiuso sul nostro contenitore, non sul loro file:
`rounded-lg border bg-card`.

**2. Celle alte da tre eventi.** `min-h-30` sulla riga via
`classNames.monthRow`. Il conto: tre corsie da `--ec-month-bar-h` (28px) = 84,
più 6 di `pt-1.5` e 26 di numero del giorno = **116px**, cioè 30 unità di
spaziatura. Deriva da `--spacing`, quindi in touch diventa 180 da sé.

**E qui è nato un difetto, chiuso al secondo tentativo.** Sei righe da 120px
sono 720: `month-view` ha `overflow-hidden`, quindi l'ultima settimana
**spariva senza scrollbar**. Primo rimedio, `classNames.monthBody:
"overflow-y-auto"` — e il gate l'ha preso: `scrollable-region-focusable`,
*critical*, sulla scena **Vuoto**, perché una regione che scorre senza niente
di focalizzabile dentro non si raggiunge da tastiera (con eventi i chip
bastano, con zero eventi no). Rimedio giusto: lo scorrimento sta sul **nostro**
contenitore, che è un `div` nostro e può prendere `tabIndex={0}` e un anello di
fuoco; la vista passa a `overflow-visible` e l'intestazione dei giorni diventa
`sticky`. Vale come regola: **una classe `overflow-*` passata a un componente
di terzi via `classNames` crea una regione che non possiamo rendere
focalizzabile.**

**3. I colori — e poi il rilievo che ha cambiato il modello.** La prima
stesura metteva un `colore` sull'evento e cinque pastiglie nel dialogo.
Rilievo di Francesco: **«non è propriamente il colore, si cambia il calendario
a cui è assegnato l'evento; in questo caso il calendario corrisponde alla
persona a cui è affidato il task»**. Ha ragione, ed è un modello diverso, non
un'etichetta diversa: non si sceglie una tinta, si sceglie *a chi appartiene*
l'evento, e il colore è la conseguenza.

**Il concetto esiste già nel motore e non si inventa**: è `resource`
(`EventCalendarResource`: `id`, `title`, `color`) con `event.resourceId`. Il
blocco gli dà il nome di casa — `calendari`, `calendarioId` — e aggiunge la
sola cosa che manca: **derivare il colore del chip dalla risorsa**, che ReUI
da sé non fa (`event-calendar-event.tsx:483` legge solo `event.color`). Da lì
viene anche l'avatar, perché un calendario che è una persona ha un nome e
un'immagine.

Il concetto regge oltre il caso: un calendario può essere una linea, un
reparto, una commessa. Per questo la prop si chiama `calendari` e non
`persone`, e `colore` resta sull'evento **solo** per chi non ha calendari.

I cinque colori sono i `--chart-*` del tema e si scelgono **per nome**: `color`
del motore è una `string`, quindi accetterebbe `#F4AC3D` **senza che nessun
gate se ne accorga** — la regola 3 guarda le classi di Tailwind, non i valori
delle prop. Un insieme chiuso di nomi è il solo modo di farla rispettare per
costruzione. Delle demo di ReUI non si prende la tavolozza: loro usano
`var(--color-blue-500)` e `bg-violet-500`, che la regola 3 vieta.

Nel dialogo il campo è quindi **«Calendario»**, un `select` con pallino
colorato e nome; le cinque pastiglie restano solo quando `calendari` è vuoto.
Provato in Chromium: scegliendo «Luca Boni» l'evento nuovo esce con
`--chart-2` e le iniziali `LB`.

**4. L'avatar del calendario**, e il chip che diventa nostro. Qui il gate ha
trovato **due contrasti sotto soglia, entrambi ereditati dalla ricetta di
ReUI**, e vanno conosciuti perché nascono dallo stesso errore — *un colore su
sé stesso*:

| | ricetta ReUI | misura (scuro) | rimedio |
|---|---|---:|---|
| iniziali nell'avatar | `text-(--ec-event-color)` su `bg-(--ec-event-color)/25` | **2,35** (grigio) … 4,11 (arancio) | `text-foreground`, tinta a `/20` |
| ora dentro il chip | `text-muted-foreground` sul fondo tinto | **4,11** (grigio) | `text-foreground` con `opacity-70` |

La tinta è scesa da `/25` a `/20` per un motivo che vale la pena scrivere:
a `/25` l'arancio in scuro dava **4,49:1**, cioè un centesimo sotto. Un gate
che si fermasse a «quasi» non servirebbe a niente.

Conseguenza di forma: **il chip lo rendiamo noi in tutte le viste a griglia**,
non solo quando c'è un calendario. Titolo e ora si distinguono per **peso**,
non per colore, perché sul fondo tinto di cinque colori diversi l'unico colore
di testo che regge sempre è `foreground`.

**5. Il dialogo e l'interattività.** `modifica` accende il dialogo unico —
clic su un evento apre in modifica, clic su un giorno vuoto in creazione,
«Nuovo» in testata fa lo stesso — e `trascinamento` accende `drag` e `resize`.
**I default non cambiano**: entrambe partono spente, che è la scelta di
Officina; le due prop dicono quanto aprirlo.

Del dialogo di ReUI non si prende il bottone Elimina: loro lo fanno
`variant="ghost"` con `text-destructive`, che sul menu scuro dà 3,52:1 ed è la
trappola scritta in `CLAUDE.md`. Da noi è `variant="destructive"`.

**Gli eventi sono controllati, e non è una scelta nostra**: in modo controllato
`setField` emette `onEventsChange` e **non** tocca lo stato interno, quindi
trascinamento e dialogo non muovono niente finché l'app non rimette dentro
l'elenco. È anche il comportamento giusto: una riprogrammazione passa dal
backend.

**Misurato in Chromium vero** (il pannello dell'app non apriva il dialogo: è il
solito `requestAnimationFrame` di §32):

| prova | esito |
|---|---|
| clic su un evento | apre «Modifica evento» col titolo giusto |
| «Nuovo» | apre «Nuovo evento», 5 pastiglie di colore |
| creazione | 3 → **4** eventi |
| clic su giorno vuoto | apre in creazione su «domenica 20 settembre 2026» |
| eliminazione | 4 → **3** eventi |
| trascinamento di due colonne | giovedì 10 → **sabato 12** |

**Una trappola di misura pagata due volte, e vale oltre il caso.** Il primo
test del trascinamento diceva «non si muove»: leggeva l'`aria-label` del chip,
che per un evento di poche ore è *«Manutenzione forno, 08:00–12:00»* — **l'ora,
non il giorno**. Spostandolo di due giorni l'etichetta non cambia di una
lettera. La misura giusta è la **cella** che lo contiene (`data-ec-day`). E il
secondo test è fallito per il motivo opposto: Storybook esegue le `play` anche
nel canvas, quindi la story col dialogo dichiarato **arriva col dialogo
aperto**, e l'overlay intercettava il puntatore. Da lì la scena separata per il
dialogo (`Dialogo dell'evento`), così quella dell'interattività si prova
com'è.


### (f) Terza passata: due difetti visti a video, e la misura che li chiude

**Doppio bordo.** Il contenitore nostro porta `border`, e `month-view` ha un
suo `border-t`: due tratti a 1px di distanza, che a video si leggono come un
bordo sdoppiato — ed è la prima cosa che si nota. Chiuso con
`classNames.monthView: "border-t-0"`, perché il bordo di fuori è nostro e
quello di dentro è di troppo. **Misurato**: `borderTopWidth` del contenitore
1px, della vista 0px, distanza fra i due bordi superiori 1px (era 2).

**E poi lo stesso nell'agenda**, che ha il suo `border-t`
(`event-calendar-agenda-view.tsx:200`) — corretto la prima volta sul solo
mese e trovato da Francesco nell'altra vista. La lezione, che vale per il
prossimo che aggiunge una vista: **ogni vista del motore apre con un
`border-t` proprio**, perché ReUI la disegna per stare sotto la sua `nav`
senza un contenitore attorno. Chi la monta dentro un contenitore con bordo li
somma. Ora sono spenti tutti e due (`monthView`, `agendaView`) e la misura è
la stessa su mese, agenda e vuoto: contenitore 1px, vista 0px, distanza 1.

**Le iniziali uscivano dal pallino.** `Avatar size-4` (16px) con `text-xs`
(12px, il gradino più piccolo che il tema tara): due lettere non ci stanno.
ReUI lo risolve con `text-[9px]`, che è un **valore arbitrario** e per giunta
non scala con la densità. La strada nostra è l'opposta — si allarga il
cerchio, non si rimpicciolisce il testo fuori scala: `size-5` (20px in
normale, **30 in touch**, perché `size-*` deriva da `--spacing`) più
`tracking-tight` e `leading-none`. **Misurato** in entrambe le densità:
`scrollWidth === clientWidth`, cioè nessun trabocco.

Vale come regola generale: **quando un testo non sta in un contenitore, in
questo design system si allarga il contenitore.** Scendere sotto `text-xs`
richiede un valore arbitrario, che la regola 3 vieta e che in densità touch
resterebbe fermo mentre tutto il resto cresce.
### (g) La story si riorganizza: introduzione più **una** scena, e il vuoto torna nostro

Indirizzo di Francesco dopo la seconda passata: «una pagina di introduzione
con tutte le funzionalità, e **una story unica** in cui integriamo tutte le
funzionalità delle diverse story. Lavoriamo su una vista unificata.»

**Il difetto della forma precedente** era che otto scene mostravano lo stesso
calendario con una funzione accesa per volta: chi guardava non vedeva mai il
pezzo come sarà davvero, e chi doveva provare il trascinamento sull'evento
colorato doveva tenere a mente due scene. Otto scene non sono otto casi: sono
un caso spezzato in otto.

**La forma nuova**, che segue il precedente di `data-table` e `data-grid`:
`tags: ['autodocs']`, e il JSDoc del meta diventa la **pagina di
introduzione** — cosa sa fare, i quattro default, le tre cose da sapere prima
di usarlo, le due che si vedono e non si possono cambiare. Poi **quattro**
story, e solo la prima è una funzione:

| story | perché esiste |
|---|---|
| **Completo** | la scena unica: calendari, corsie, «+N altri», dialogo, trascinamento, mese e agenda |
| **Dialogo dell'evento** | la stessa, con la `play` che apre il dialogo — serve al gate |
| **Densità touch** | uno **stato**, non una funzione; qui è dichiarato l'altro popup |
| **Vuoto** | uno **stato** |

Le due che restano oltre alla principale sono **stati**, non funzioni, e le
due `play` stanno lì perché una story ne dichiara una sola e i popup del
blocco sono due. Sulla scena completa non ce n'è nessuna, apposta: Storybook
esegue le `play` anche nel canvas, e un popup aperto all'arrivo coprirebbe
proprio ciò che si vuole provare.

**E il vuoto torna nostro.** Rilievo esplicito: «quando non vi sono eventi
possiamo usare le schermate per *vuoto* previste nelle primitive, **non
aggiungiamo nulla di ReUI per quest'ultimo aspetto**». Giusto, ed è la regola
permanente del `CLAUDE.md` applicata a un caso che sembrava innocuo: il vuoto
ha uno standard unico, `tassullo-empty-state` (M3.5), e un calendario che se
ne inventasse un altro sarebbe la deriva da cui tutto il resto comincia. Il
blocco passa quindi `renderNoEvents` e monta il nostro `EmptyState`; la prop
`statoVuoto` lo sostituisce, ed è la strada per metterci una CTA.

Conseguenza da conoscere: **`icon-stack.tsx` resta nel registry ma non rende
più niente**. È dipendenza del *codice* di `event-calendar-agenda-view`, non
una nostra scelta, quindi non si toglie — ma chi un giorno cercherà di capire
perché c'è, lo trova scritto qui.

Conto: **1352 → 1332 scansioni** (333 story), 0 violazioni — otto scene
diventate quattro, per quattro passate, fanno sedici scansioni in meno più le
quattro della scena che il riordino ha unito.


### (h) L'agenda non mostrava lo stesso periodo del mese

Rilievo di Francesco sulla scena unificata: «l'agenda non riflette gli
appuntamenti visti nella vista mese, devono essere sincronizzati».

**La causa sta nel motore, ed è una riga di `getViewDateRange`**: il mese
ancora a `startOfMonth(date)` e prende il mese intero; l'agenda ancora a
`startOfDay(date)` e prende `agendaDayCount` giorni. Con la data al 1° e
sette giorni d'agenda si vedevano due periodi diversi — 1–30 contro 1–7 — e
i fermi dopo il 7 sparivano commutando vista. Non è un difetto di ReUI: è il
comportamento di un'agenda a finestra scorrevole. È però il comportamento
sbagliato per **questo** blocco, dove mese e agenda sono due facce della
stessa cosa e a cambiare deve essere la faccia, non il periodo.

Chiuso in due pezzi, entrambi nel blocco:

1. `giorniAgenda` passa da `number` a **`number | "mese"`**, e `"mese"` è il
   nuovo default: la finestra vale `getDaysInMonth(ancora)`. Un numero resta
   possibile per chi vuole davvero una finestra scorrevole.
2. **L'ancora si porta all'inizio del mese** quando la vista è l'agenda,
   perché con la finestra giusta ma l'ancora al 19 si vedrebbe comunque un
   pezzo diverso. Il blocco segue `onDateChange` in uno stato proprio e
   chiama `api.goTo(startOfMonth(...))` in un effetto che **converge in un
   giro**.

**La dipendenza di quell'effetto è il millisecondo, non l'oggetto `Date`.**
Un `Date` è un riferimento nuovo a ogni render: l'effetto ripartirebbe, e la
`§17` di questo file racconta come finisce — React non interrompe il ciclo e
non stampa niente.

**Misurato** in Chromium, prima e dopo aver premuto «Oggi»: mese «settembre
2026» e agenda «1 – 30 settembre 2026», stessi eventi. L'agenda ne elenca
dieci contro i sette del mese, ed è giusto: i tre in più sono quelli dietro
il «+3 altri» del 15, che nella griglia non stanno nel DOM finché non si apre
il popover.

**E una nota tipografica dallo stesso giro**: il titolo diceva «1–7 settembre
2026» e il trattino sembrava appiccicato all'1. Non era un'impressione —
l'«1» di Inter ha la spalla destra stretta — e gli altri due rami di
`formatTitle` gli spazi ce li avevano già. Ora sono tutti e tre ` – `.

### (i) La vista settimana entra, e il gate aveva un falso positivo che nessuno vedeva

Richiesta di Francesco: le tre opzioni di vista (weekend, numero di settimana,
fumetto sull'evento) e **la settimana fra le viste**.

**La settimana era uno dei quattro file che M4ter.1 aveva lasciato fuori.**
Misurata la chiusura degli import prima di prenderla, come vuole §43:
`event-calendar-time-grid.tsx` è **1372 righe / 45,9 KB** e importa **solo**
`event-calendar`, `-dnd`, `-event`, `-lib`, `-types` — che abbiamo già — più
`cn`, `date-fns`, Base UI e `scroll-area`. **Chiusura pulita, un file solo.**

**Il prezzo di D22 va aggiornato dove è scritto:**

| | file | KB | righe |
|---|---:|---:|---:|
| M4ter.1, mese + agenda | 10 | 234 | 7 012 |
| **con la settimana** | **11** | **280** | **8 384** |
| restano fuori (`resource-view`, `nav`, `content`) | 3 | 49 | 1 548 |

Nello stesso file arrivano gratis `EventCalendarDayView` e
`EventCalendarDaysView`: il blocco spedisce nel commutatore la sola
settimana, ma chi compone da sé le ha in casa.

Procedura identica a M4ter.1: artefatto da `keenthemes/reui`, import
normalizzati, avviso MIT in testa, riga in `provenienze.json`, snapshot in
`.upstream/`. E **la trappola prevista si è presentata**: il file importa
`EventCalendarSlotDraft` e non lo usa, quindi sotto `noUnusedLocals` non
compila — terza riga di `MORTE_A_MONTE`.

#### Il falso positivo: la normalizzazione degli import non ha mai morso

Portando dentro `time-grid`, il gate lo ha dichiarato **«6 stringhe di classi
ri-stilate»** su un file identico all'originale a meno dei suoi **6 import**.
Cercando il perché è saltata fuori una cosa più grossa: la
`IMPORT_INTERNO_RE` scritta in M4ter.1 — quella che doveva ridurre un percorso
al suo ultimo segmento, proprio per non contare gli import — **è ancorata a
`^@\/`**, mentre `scansiona` restituisce le stringhe **comprese le
virgolette**. Non ha mai trovato niente.

La prova che lo inchioda: `event-calendar-i18n.tsx` ha **un** import interno e
dichiarava **una** stringa ri-stilata; `time-grid` ne ha sei e ne dichiarava
sei. Corretta l'ancora, i sei file ReUI che nessuno ha toccato passano da
«ri-stilati» a **«forma identica all'originale, nessun ri-stile»**, e il conto
totale scende da **25 a 19**.

**Perché conta più di un numero**: i ri-stilati sono il *costo dichiarato* di
ogni aggiornamento di shadcn e di ReUI — quante stringhe andranno riportate a
mano. Gonfiarlo con percorsi che la CLI riscrive da sé rende quella cifra
inutilizzabile, ed è il caso in cui `CLAUDE.md` dice «se il gate segnala un
falso positivo, si corregge il gate».

#### Le tre opzioni, e un date-picker che era già nel mandato

`weekend`, `numeroSettimana` e `fumetto` sono `viewSettings.weekends`,
`viewSettings.weekNumbers` e `eventTooltip`: configurazione del motore.
Il contenuto del fumetto è però **nostro**, e serve a qualcosa di preciso —
ci sta il **nome per esteso** del calendario, che nel cerchio dell'avatar non
ci sta.

**E il dialogo ha preso un campo «Data».** Rilievo di Francesco: dal «+» di
una cella il giorno è deciso, ma dal bottone «Nuovo» no, e senza campo si
sarebbe costretti a creare sempre «oggi» e poi trascinare. Il campo c'è
**anche in modifica**, e lì chiude un cerchio: è letteralmente il pattern che
il commento di testa del `Calendario.tsx` di Officina descrive — «la
riprogrammazione è un **date-picker nel pannello**, non un drag&drop». Il
trascinamento resta la scorciatoia senza conferma; il dialogo è la strada con.

Composto con `popover` + `calendar`, cioè la stessa composizione della story
`Primitive/Calendar → Date picker`: nessun componente nuovo.

#### Due difetti visti a video, e la regola che ne esce

**Il doppio bordo era in tre posti, non in due.** Dopo mese e agenda, la
settimana. **Ogni vista del motore apre con un `border-t` proprio**, perché
ReUI la disegna per stare sotto la sua `nav` senza un contenitore attorno.
Sono spente tutte e tre (`monthView`, `agendaView`, `timeGrid`), e chi
aggiunge una quarta vista deve aggiungere la sua riga.

**Le iniziali uscivano ancora dal cerchio, e stavolta la misura lo dice.**
`size-5` non bastava: due lettere a `text-xs` in un cerchio da 20px danno
`FS` 14,3px, `DE` 15,3 e **`MR` 18,3** — cioè **0,9px di margine per lato**,
che in un cerchio si legge come lettere fuori, perché il bordo curva proprio
lì. Le due strade scartate: `text-[10px]` è un valore arbitrario e non
scalerebbe con la densità; `size-6` porta il margine a 2,85 e riempie un chip
alto 26. **Si è passati a una iniziale sola**: la lettera più larga (`M`)
misura 10,8px, margine **4,6**. Il nome per esteso non si perde — sta nel
fumetto, ed è la ragione per cui le due richieste si sono chiuse insieme.

La regola generale, che vale oltre il caso: **quando un testo non sta in un
contenitore, o si allarga il contenitore o si accorcia il testo — non si
scende sotto `text-xs`**, perché sotto ci sono solo valori arbitrari e in
densità touch resterebbero fermi mentre tutto il resto cresce.

### (l) Una story sola, il menù delle opzioni, e le scene di misura nascoste

Indirizzo di Francesco, in tre messaggi: «togliamo le story dialogo
dell'evento, settimana, densità touch — sono tutte integrate in completo»,
«Docs ne spiega l'utilizzo di ogni funzionalità», e poi anche il vuoto.

**Il conflitto è reale e va detto**: una story sola vuol dire che axe misura
una scena sola. Il dialogo, la griglia oraria e lo stato vuoto non si
raggiungono da «Completo», e una vista che nessuna story monta è una vista
che il gate non ha mai visto — è la lezione della FASE 2, ripetuta tre volte.

**Chiuso senza rinunciare a nessuna delle due cose**, col tag `!dev` di
Storybook: `tags: ['!dev', '!autodocs']` toglie una story dalla barra
laterale **e** dalla pagina Docs, ma **non** dai test. Nella style guide si
vede una voce sola, `Completo`; il gate continua a eseguirne quattro.
Verificato dal conto: 333 story scansionate, non 330.

**La densità touch invece è stata tolta davvero**, ed è l'unica che non
serviva: `misura:bersagli` forza `globals=density:touch` su **tutte** le
story, quindi quella scena non aggiungeva nessuna misura. Il resto della
style guide la prova dalla leva **Densità** in barra, che è globale.

**Il popup dichiarato su «Completo» è il «+N altri», non il dialogo.**
Storybook esegue le `play` anche nel canvas, quindi quello che si dichiara
arriva **aperto**: un popover piccolo sopra una cella lascia vedere il
calendario, il dialogo lo coprirebbe tutto. Il dialogo è misurato nella sua
scena nascosta.

#### Il menù «Opzioni», e la regola dell'interruttore che non fa niente

Le tre leve erano prop, e Francesco cercava il **menù** — la richiesta era
nata guardando il pannello «Settings» di `c-event-calendar-1`. Fatto: un
popover con un interruttore per riga, geometria loro, tre leve invece della
loro dozzina. Le altre non ci sono per scelta: lingua e fuso li decide
l'app, e accendere il trascinamento da un menù metterebbe una
riprogrammazione senza conferma a un clic di distanza — cioè l'opposto di
quello che il commento di Officina chiede.

**E qui è emersa una cosa che il motore non dice**: `weekNumbers` è letto
**solo** dalla vista mese, e `weekends` non è letto dall'agenda — verificato
a grep sui tre file delle viste. Un interruttore acceso dove non fa niente è
il difetto peggiore di un pannello di impostazioni, perché chi lo tocca
conclude che il calendario è rotto. Ogni riga dichiara quindi in quali viste
vale, e fuori **si disabilita**. È la stessa regola per cui il commutatore
delle viste sparisce quando commutare non cambierebbe niente.

Prima stesura con una nota sotto l'etichetta («Solo nella vista mese»), e
Francesco l'ha fatta togliere: l'interruttore spento dice già tutto, e tre
righe di spiegazione fanno di un menù da tre voci un pannello da leggere.

E «fumetto» è diventato **«tooltip»**, su sua indicazione: è il nome della
primitiva che c'è già nel registry, e un design system che chiama due volte
la stessa cosa in due modi diversi è un design system che si ricorda a
memoria.

#### La settimana ricadeva sempre sulla prima del mese

Rilievo: «vista settimana mancano gli eventi, devono essere sincronizzati».
La causa è la stessa dell'agenda, un giro più in là: il mese è ancorato al
suo **primo giorno**, quindi passando alla settimana si finiva sempre sulla
prima — che nella metà dei casi comincia nel mese prima, e che quasi sempre
è vuota.

La regola adottata è quella dei calendari che usiamo tutti: **se oggi sta nel
mese che si sta guardando, la settimana è quella di oggi**; altrimenti si
resta dov'era. Misurato: dal mese di settembre si atterra su «14 – 20
settembre», che ha i fermi.

#### E il campo Data era grigio

Il trigger del date-picker è un `Button variant="outline"`, che porta
`bg-background` — il grigio della **pagina**. Dentro un dialogo, che è
`bg-popover`, diventava l'unico campo grigio in mezzo a tre trasparenti
(misurato: `oklch(0.9726…)` contro `rgba(0,0,0,0)` di input e select).
Allineato agli altri campi: stesso fondo, stesso bordo, stesso raggio, e
niente hover — perché nemmeno i `select` accanto ce l'hanno.

Vale oltre il caso: **la story `Primitive/Calendar → Date picker` compone il
trigger così, e su una pagina è giusto**. Dentro una superficie più chiara
non lo è più, e chi copia quella composizione in un dialogo deve saperlo.

### (m) La distinzione che mancava: il calendario è il **tipo**, la persona è l'**assegnatario**

Rilievo di Francesco guardando Officina, e ribalta una cosa che questo stesso
verbale aveva scritto al punto (e). Nella barra dei filtri di Officina ci sono
**«Tutti i reparti»** e **«Tutti gli assegnatari»**, e accanto una legenda a
colori: **Guasto · Preventiva · Ispezione · Miglioria**.

Quindi:

| | cos'è | come si vede |
|---|---|---|
| **calendario** | il tipo di intervento | il **colore**, spiegato dalla legenda |
| **assegnatario** | la persona | l'**avatar** |

**Sono due canali, e tenerli separati non è pignoleria**: due persone possono
lavorare allo stesso guasto, e lo stesso manutentore fa guasti e preventive.
Il punto (e) di questo verbale aveva chiuso «il calendario è la persona»
perché così sembrava dal primo rilievo; era una lettura parziale, e questa la
corregge.

**Regola del chip**: gli avatar quando ci sono assegnatari, **altrimenti** il
pallino col colore del calendario. Il colore c'è sempre, la persona no.

**Più di un assegnatario**, e la primitiva c'era già: `AvatarGroup`
(`Primitive/Avatar → Gruppo`), con `AvatarGroupCount` dal terzo in poi —
oltre i due, tre cerchi in un chip alto 26px non si distinguono, quindi il
terzo posto dice **quanti** invece di **chi**.

Nel dialogo il campo è un **`combobox` a più scelte con le pillole**, cioè la
composizione di `Primitive/Combobox → Più scelte, con pillole`. Scartato il
`toggle-group`: una squadra di manutenzione può essere di quindici persone, e
un toggle-group «è un filtro che si clicca, non un campo che si cerca»
(CLAUDE.md, «il nome dice la funzione»). Il gate non ha trovato i
`button-name` di **D14** in questa scena, quindi **non** è servita nessuna
esclusione per nodo: se un giorno comparissero, la strada è quella di D14.

**La legenda** è geometria di `c-event-calendar-4` — pallino e nome per
calendario — e sta **in testata**, che è dove la mette Officina. Senza, il
colore di un chip è un'informazione che non si può decodificare.

**Un limite della tavolozza, a verbale**: Officina usa il **rosso** per il
guasto, e nei cinque `--chart-*` il rosso non c'è (arancio, verde, blu, due
grigi). Il guasto prende l'arancio, che è il più caldo. Se il rosso servisse
davvero, si aggiunge alla palette in `scripts/hex-to-oklch.ts` — che è la
fonte unica — e non si scrive nel blocco.

### (n) L'avatar nel chip: quattro misure per arrivarci

Quattro rilievi di Francesco sullo stesso elemento, e vale la pena averli
tutti scritti perché ognuno smonta un'assunzione.

**1. Gli artefatti erano la trasparenza.** Il fallback aveva
`bg-(--ec-event-color)/20`, cioè un fondo semi-trasparente: sovrapposti da
`AvatarGroup` si vedevano l'uno attraverso l'altro, e l'anello della
primitiva — un `after` con `mix-blend-darken` — ci si sommava sopra. La
primitiva si usa **così com'è**: il fondo torna `bg-muted`, opaco, e il
colore resta dov'è il suo posto, cioè il chip, che dice il calendario.

**2. La taglia: il chip non scala, l'avatar sì.** `--ec-month-bar-h` è in
`rem` e non deriva da `--spacing`, quindi il chip del mese resta **26px** in
tutte e due le densità; l'avatar `size="sm"` invece fa 24px in normale e
**36 in touch** — sforava. `size-4` fa 16 e 24: ci sta in entrambe.

**3. Una taglia `xs` nella primitiva è stata provata, e il gate l'ha
rifiutata.** Aggiungere un valore all'union di `size` è una divergenza di
**forma**, non una stringa di classi: `check:registry` esce 1 con «diverge
dall'originale FUORI dalle stringhe di classi». È lo stesso muro dello
`stepper` in M4ter.1 — per passare servirebbe un meccanismo di «divergenza
dichiarata» che il gate non ha, e con **un** punto d'uso la classe dal punto
di chiamata costa meno della macchina. **Se i punti d'uso diventassero tre,
la decisione si riapre** e allora si costruisce il meccanismo.

**E la classe si posa sulla taglia base, non su `sm`**, che è il dettaglio
che ha fatto sbagliare la prima volta: `data-[size=sm]:size-6` è una variante
con attributo e ha specificità più alta di `size-4`, quindi vinceva lei — la
misura diceva ancora 36px in touch. Sulla base è `tailwind-merge` a
sostituire `size-8`, e funziona.

**4. La sovrapposizione va scalata con la taglia.** Tolta e rimessa:
`AvatarGroup` stringe di `-space-x-2`, cioè 8px, che è **un quarto** di
`size-8` — la taglia per cui è disegnato. Su 16px quegli stessi 8px sono
mezzo cerchio, e la prima iniziale spariva sotto la seconda. `-space-x-1` è
lo stesso quarto alla metà della taglia. L'anello resta quello della
primitiva: è ciò che rende leggibile la sovrapposizione, e toglierlo —
provato — lasciava due cerchi grigi attaccati.

La regola che ne esce, e che vale per ogni primitiva rimpicciolita:
**quando si cambia la taglia di un componente, le sue distanze vanno
riscalate nella stessa proporzione** — non ereditate.

### (o) Le due iniziali, e il tetto che le limita: l'altezza dello schermo

Rilievo: «nell'avatar come nella primitiva vanno messe le iniziali per
Francesco Sartori, quindi **FS** e non solo F». Giusto — la primitiva le
scrive così — ma due lettere in un cerchio piccolo è un problema di
geometria, e la catena di vincoli merita di essere scritta perché è quella
che governerà ogni prossima modifica al chip.

**Il nodo: il chip del mese non scalava.** `--ec-month-bar-h` ha come default
**1.75rem**, in `rem`: il chip resta 26px anche in densità touch, mentre
avatar e testo crescono con `--spacing`. Da lì venivano due difetti diversi
che sembravano scollegati — l'avatar `sm` che a 36px sforava un chip da 26, e
le due iniziali che non ci stavano in un cerchio abbastanza piccolo da
starci.

**Chiuso legando la variabile al token**: `--ec-month-bar-h:
calc(var(--spacing) * 8)`, messo come `style` sul root del calendario. Non è
un valore arbitrario e non è un ri-stile: è una variabile che il motore
espone apposta, e il valore è un calcolo su `--spacing`. Il chip fa **32px in
normale e 48 in touch**, e cresce insieme a tutto il resto.

**E poi il tetto**, che è il pezzo che vale oltre il caso. A `--spacing × 9`
il chip faceva 36 e l'avatar `size-6` stava comodissimo — ma la riga del mese
saliva a 140px, **sei righe non ci stavano più** e il mese scorreva lasciando
fuori l'ultima settimana. Francesco l'ha visto subito.

La catena, tutta misurata:

| | vincolo |
|---|---|
| lo schermo del capannone | ~900px, meno il guscio ≈ **800** per il calendario |
| sei righe + testata + legenda | ⇒ **≤ 128px per riga** |
| tre corsie per cella (il requisito) | ⇒ chip ≤ **32px** (96 + 6 + 26 = 128) |
| chip 32 con `py-1` | ⇒ avatar ≤ **20px** (`size-5`), 5px di margine |
| due iniziali a `text-xs` in 20px | **14,6px**, margine 2,7 per lato — dentro |

Cioè: **è l'altezza dello schermo a decidere quanto è grande l'avatar**, per
una catena di quattro passaggi. Chi un domani vorrà l'avatar più grande deve
sapere che sta chiedendo o meno di tre eventi per cella, o un mese che
scorre.

**Un'ultima misura, per non tornarci**: le barre pluri-giorno **non
sbordano** fra un giorno e l'altro, e l'impressione che lo facciano viene dal
weekend nascosto — una barra che finisce di sabato si interrompe all'ultima
colonna visibile. Misurato: la barra del 7–10 va da 21 a 1138 dentro celle
che vanno da 17 a 1142, cioè 4px di inset per lato, esattamente come le
altre.

**E il bug vero di questo giro**: `apriModifica` leggeva `calendarioId`
dall'evento, ma l'evento che arriva dal motore è il **suo**, dove quel campo
si chiama `resourceId`. Risultato: `undefined`, e il dialogo ricadeva sul
**primo** calendario dell'elenco — un evento «Preventiva» si apriva come
«Guasto». È il rovescio del mapping: si traduce in entrambe le direzioni o si
sbaglia in una.

### (p) Il chip nel popover era più basso, e la causa è il portale

Rilievo: «gli eventi dentro al menù +3 altri sono più bassi di quelli nella
vista mensile, così l'avatar sborda; devono sempre essere alti uguale».

**Due cause che si sommano**, e va detto perché la prima da sola non basta a
spiegarlo:

1. il chip del popover ha `py-0.5` mentre quello del mese ha `py-1` — quattro
   pixel di differenza;
2. il popover sta in un **portale**, quindi la variabile
   `--ec-month-bar-h` che il blocco dichiara sul proprio root **non ci
   arriva**: `getComputedStyle` la legge **vuota**, e il chip non ha nemmeno
   l'altezza del mese da cui partire.

Misurato: **28px nel mese, 24 nel popover**, con un avatar da 20 che col
padding usciva.

**Il primo rimedio era sbagliato**, e vale la pena averlo scritto:
`min-h-5` sul nostro contenuto. Non ha funzionato, e non poteva — il chip del
mese ha un'altezza **fissa**, quindi ad allargare il contenuto sarebbe stato
il contenuto a uscire dal chip, non il chip a crescere. La misura giusta è
**il padding**, che è la differenza vera.

**E serve l'important.** `classNames.event: "py-1"` non bastava: nella `cn()`
del motore il `className` del **punto di chiamata** viene dopo `classNames`,
e nel popover è proprio lì che sta `py-0.5`. Con `py-1!` i due chip misurano
**28 e 28**.

**Nota sulla variabile nei portali**, che vale oltre questo caso: una
variabile CSS dichiarata sul root di un blocco non raggiunge i pannelli che
Base UI monta in un portale. Se un valore deve valere anche lì, o si passa da
una classe, o si accetta il default del componente.

#### E un pixel in fondo alla settimana

«Doppio bordo sull'ultima ora del giorno.» Le righe orarie della griglia sono
un `repeating-linear-gradient`, e l'ultima linea che disegna cade
**esattamente sul fondo della colonna**: lì il `border-t` della legenda ci si
somma. Il bordo della legenda ora c'è nel mese e nell'agenda — dove quella
linea non esiste e senza bordo la legenda sembrerebbe attaccata — e **non**
nella settimana.

### (q) Le due liste dei popup erano disallineate, e sotto c'era un difetto vero

`scripts/gate-a11y.ts` legge le dichiarazioni dei popup da `ui/` **e**
`blocks/`; `scripts/misura-bersagli.ts` leggeva il solo `ui/`. Allineate.

**Il difetto non era estetico.** Con i blocchi fuori dall'elenco, lo script
non *aspettava* i loro popup — App shell, Calendario, Data Table, Dialogo
adattivo, Dialogo di conferma, Intestazione di pagina, Editor di testo — ma
Storybook le `play` le esegue comunque: quei popup venivano misurati **o no a
seconda di quanto ci metteva la pagina**. Non un conto sbagliato: **un conto
diverso a ogni esecuzione**, che è peggio, perché non si nota.

Misurato: i popup aperti passano da **47 a 59**.

#### E il rapporto, appena allineato, ha trovato una cosa

`Blocchi/Editor di testo`: **0 story su 4 aperte**, mentre in un test isolato
il popover si apriva regolarmente. Tre ipotesi, misurate in quest'ordine:

1. *il timeout d'attesa del popup è corto* — alzato da 2s a 5, poi a 9:
   **nessun cambiamento**;
2. *il grilletto è disabilitato* — no, `disabled` è false e `aria-expanded`
   c'è;
3. **la `play` cerca il grilletto prima che esista.** Confermato leggendo la
   console della build statica: `Nessun grilletto [aria-label="Collegamento"]
   in questa story`. L'editor monta Tiptap **prima** di disegnare la propria
   barra, e la `play` parte nel mezzo.

Chiuso in `.storybook/prove/apri.ts`: `grilletto()` ora **aspetta** che
l'elemento sia nel DOM (`waitFor`) invece di pretenderlo subito. L'attesa non
indebolisce il controllo — se il grilletto non arriva affatto, `waitFor`
scade e l'errore resta, che è il caso in cui la dichiarazione nel meta non
corrisponde alla story. Dopo: **1/4**, e i popup aperti salgono a 59.

**Il timeout è tornato a 2s**, ed è la parte che vale più del difetto:
alzare un'attesa è il rimedio che si prova per primo e che quasi sempre
**nasconde** la causa invece di toglierla. Qui non funzionava nemmeno a nove
secondi, ed è stato quello a far cercare altrove.

**Perché il sintomo era invisibile sul dev server**: lì i tempi bastano e la
`play` trova il grilletto. Si vedeva **solo** sullo Storybook costruito, che
è quello che `misura:bersagli` usa — ed è la ragione per cui lo usa.

---

## 45. `entity-image`, il primo componente nostro: le misure che l'hanno deciso (D20, M4ter.3, 2026-09-19)

`registry/componenti-propri.json` **non è più vuoto**. Era, nelle parole del
`CLAUDE.md`, «la condizione da difendere»: vale la pena scrivere perché la si
è lasciata cadere qui e non altrove, e cosa il gate ha detto lungo la strada.

### (a) La scala 4bis, percorsa fino in fondo — e il gradino 3 non è un'opinione

D20 era già approvata (`docs/ANALISI-COPERTURA-APP.md` §4): questo task la
scrive, non la ridiscute. Ma la riga nel registro pretende che le strade
scartate ci siano scritte, quindi eccole con la misura che le chiude.

| gradino | strada | perché non basta |
|---|---|---|
| 1 | un componente immagine di `@shadcn` | non esiste |
| 1 | `aspect-ratio` | dà il rapporto, non il ritaglio né il segnaposto |
| 2 | `avatar` sovrascritto dal punto di chiamata | **cinque** classi da annullare *in ogni pagina* — `size-8` e `rounded-full` sulla radice, `after:rounded-full` del bordo, `aspect-square rounded-full` su `AvatarImage`, `rounded-full` su `AvatarFallback` |
| 2 | `ItemMedia variant="image"` | 40/32/24px **quadrati**: è la miniatura in riga, non la foto di una scheda |
| 3 | una variante dentro `avatar.tsx` | **il gate esce 1**, misurato in M4ter.2 su una taglia `xs`: «diverge dall'originale FUORI dalle stringhe di classi» |
| 3 | adattare il v1 | il v1 non ha niente su questo: non c'è una scelta precedente da rispettare |
| 4 | un file nuovo | la divergenza sta dove **un originale shadcn non c'è**: non resta niente da riallineare per sempre |

**Il meccanismo, però, non è nuovo, e questa è la parte che tiene il
componente dentro la disciplina.** `AvatarImage`/`AvatarFallback` di Base UI
*è già* «mostra l'immagine, altrimenti mostra l'altro», compreso il caso che in
produzione conta davvero — la `src` che c'è e non arriva. Il file nuovo lo mette
dentro un riquadro non tondo insieme ad `AspectRatio` e annulla quelle cinque
classi **una volta sola**. Un componente nostro che riusa un meccanismo altrui
costa un file; uno che se lo riscrive costa per sempre.

Il raggio sta **sulla radice** e dentro è tutto `rounded-none`, con un `ring-1
ring-foreground/10` al posto dell'`after:border` della primitiva. Non è gusto:
un bordo quadrato dentro un contenitore che ritaglia tondo si vede **tagliato
agli angoli**, e con una leva sola (`className`) un `rounded-b-none` per
incastrare la foto in testa a una `card` funziona senza scoprire niente.

### (b) L'autotest del gate, nelle due direzioni

Un gate che non sa fallire non è un gate, e qui si dimostra due volte:

| prova | esito |
|---|---|
| riga tolta da `componenti-propri.json` | **esce 1**: «non ha un originale in `registry/.upstream` e non è dichiarato in `registry/componenti-propri.json`» |
| riga presente ma senza `approvatoDa` | **esce 1**: «dichiarato … ma senza approvatoDa» |
| riga completa | `✔ 0 errori / 62 avvisi / **1 componente nostro** / 19 ri-stilati` |

### (c) **`alt` obbligatorio: l'assunzione era sbagliata, e il rimedio è un altro**

Il mandato diceva «l'immagine senza `alt` deve far fallire il gate, quindi
l'`alt` è obbligatorio nell'API — e questa è una cosa da provare, non da
assumere». Provata, e **non è vero**.

Tolto `alt` dal render e rifatta la passata: **339 story, 0 violazioni**. Il
DOM dice perché — `<img alt="" data-slot="avatar-image" …>`. **Base UI scrive
`alt=""` su ogni `<img>` che renda**, se non gliene arriva uno
(`@base-ui/react/internals/useRenderElement.js:183`, `renderTag`). Quindi una
foto senza alternativa testuale non è un errore che axe possa vedere: diventa
in silenzio una foto **decorativa**, che è una cosa diversa e sbagliata, e la
regola `image-alt` non ha più soggetto.

È la stessa famiglia dei difetti **muti** di §30 (`text-md` che non emette
niente): non rompe, non avverte, cambia il significato.

**Il solo controllo che lo vede è il tipo** — e fino a oggi in CI non girava
nessun `tsc`: `npm run check` sono i cinque gate, e `build-storybook` passa da
esbuild, che i tipi non li guarda. Aggiunto quindi un passo
`- run: npm run build` a `.github/workflows/gate.yml`. Non cambia il
vocabolario dei «cinque gate», ed è ciò che rende vero il criterio di
accettazione invece di dichiararlo.

Verificato nell'altra direzione: `<EntityImage src="…" />` senza `alt` dà
`TS2741: Property 'alt' is missing`.

### (d) La larghezza della cella: **256px**, misurata su cinque candidate

È il numero che sostituisce le **16 soglie `minmax` distinte** (104→320px)
delle 33 griglie `repeat(auto-fill/fit)` di Studio e Officina. **La
ricognizione di quante volte ciascuna ricorre non si è potuta fare**: i due
repo non sono su questa macchina (cercati sotto tutto `~/Documents`,
`~/Desktop`, `~/Developer`, `~/Projects`, `~/code`, `~/src`), e il mandato dice
di non simularla. Il numero è quindi deciso dalla sola misura, che è comunque
la prova che il piano chiedeva.

Prese in Chromium vero sulla scena `Primitive/EntityImage → In griglia di
card`, su larghezze d'area contenuto **misurate sul guscio** e non stimate
(`Blocchi/App shell`, colonna 256px: `main` 375 / 1024 / 1184px, meno il
respiro di pagina → **343 / 960 / 1120** utili):

| soglia | telefono 375 | portatile 1280 | scrivania 1440 |
|---|---|---|---|
| 208px | 1 col · 343×257 | 4 col · **228×171** | 5 col · **211×158** |
| 240px | 1 col · 343×257 | 3 col · 309×232 | 4 col · 268×201 |
| **256px** | **1 col · 343×257** | **3 col · 309×232** | **4 col · 268×201** |
| 288px | 1 col · 343×257 | 3 col · 309×232 | 3 col · 363×272 |
| 320px | 1 col · 343×257 | **2 col** · 472×354 | 3 col · 363×272 |

**208 cade**: 211px di foto è il fondo delle soglie di oggi, ed è la misura che
fa leggere un catalogo di macchine come una pagina di francobolli. **320 cade**
all'altro estremo, e sul portatile — lo schermo più diffuso, e quello del
capannone — scende a **due** colonne: spende in grandezza lo spazio che
servirebbe a vedere più macchine insieme. Fra **256 e 288 la differenza non
esiste dove conta**: a 1280 danno la stessa identica griglia, 3 colonne da
309px. Si separano solo sulla scrivania a 1440, dove 256 dà una macchina in
più per riga. Vince **256**, che è poi `--container-3xs` e **la stessa misura
della colonna del guscio**.

**E deve restare un token della scala contenitori, non di `--spacing`.**
Misurato: `--container-3xs` vale 16rem in entrambe le densità, mentre una
soglia scritta in `--spacing` farebbe 384px in touch — più larga dei 343 di un
telefono — e la griglia **sborderebbe** invece di ripiegare a una colonna.

**È una larghezza, quindi non si muove col rapporto.** Rimisurata identica dopo
il passaggio della scena a `1:1` (v. (g)): stesse colonne, stessi px di
larghezza, a cambiare è solo l'altezza della cella.

### (e) Un secondo difetto muto: Tailwind v4 emette solo i token che un'utility usa

Prima candidata provata, `--container-2xs` (18rem). Risultato: griglia a **una
colonna a tutta larghezza**, foto 1200×900 a 1440. La causa non è la soglia:
`--container-2xs` **non è nel foglio di stile**, perché in Tailwind v4 un token
del tema finisce in CSS solo se un'utility lo usa, e nessuna qui usa
`w-2xs`/`max-w-2xs`. `minmax(var(--container-2xs), 1fr)` con la variabile vuota
non è un errore: la dichiarazione cade e `repeat(auto-fill, …)` ricade su una
traccia sola.

Conseguenza operativa, che vale per ogni `var(--token)` scritto **fuori** da
un'utility (uno `style`, un `calc`): il token o è usato da un'utility da
qualche parte nel codice compilato, o non esiste. Nella story le altre scene
usano `w-3xs`, ed è quello a far emettere il token che la griglia legge.

### (f) `ItemGroup` ha ripreso la sua trappola, e il gate l'ha presa subito

La scena della miniatura in riga è uscita alla prima passata con **una
violazione su 339**: `aria-required-children` sul `role="list"` di `ItemGroup`.
È la trappola già scritta in testa a `Primitive/Item` in M4.7 — una lista ARIA
ammette **solo** `listitem`, e `Item` rende un `div` senza ruolo, quindi dentro
un `ItemGroup` il ruolo si passa (`<Item role="listitem">`). Vale la pena
averlo a verbale due volte: era documentata, è stata riletta, ed è ricapitata
lo stesso. Il gate l'ha chiusa in una passata da un minuto.

### Numeri

`npm run check` **verde sui cinque**. `check:contrast` 48/48.
`check:registry` **0 errori / 62 avvisi / 1 componente nostro / 19 ri-stilati**.
`test:a11y` **1332 → 1356 scansioni** (339 story × 4 passate), **0 violazioni**
su tutte e quattro — esattamente la previsione del piano, 6 scene × 4.
`registry.json` **89 → 90 item**, `registry validate` verde, `build` e `lint`
verdi (nessun warning oxlint dal componente). `misura:bersagli`, controllo
dello strumento ✔: **3013 bersagli su 339 story** (59 popup aperti), 2049 sotto
i 44px, **35 tipi distinti, 0 piccoli in entrambe le direzioni** — il conto dei
bersagli **non si muove** perché in nessuna scena l'immagine è cliccabile, e un
riquadro che non fa niente non è un bersaglio.

### (g) `1:1` entra, e la regola con cui è entrato

Rilievo di Francesco a lavoro finito, guardando le immagini vere: «sono
quadrate! Forse allora dobbiamo anche aggiungere il rapporto 1:1». Verificato
prima di scrivere, e la risposta alla domanda successiva — «e nella sezione
prodotti sempre quadrate?» — è **sì**:

| libreria | sorgente | misurato su |
|---|---|---|
| render di stratigrafia dei **sistemi** | **1080×1080** | 6 categorie, `tassullo.it/sistemi` |
| foto pacco dei **prodotti** | **1800×1800** | 22 immagini di `/linea-wall`, una sola a 1779×1800 |

Cioè **tutta** la libreria d'immagini di Tassullo è quadrata. Su una sorgente
quadrata `object-cover` toglie il **25%** dell'altezza a `4:3` e il **43,75%** a
`16:9`; e su un soggetto **verticale** dentro un quadrato — il sacco da 25 kg di
INTOCALX — non è fondo bianco che se ne va: a `4:3` si perde la base del pacco,
a `16:9` anche il nome. La scena `Primitive/EntityImage → Rapporti` mette i tre
in fila sulla stessa sorgente.

**Perché non è un'eccezione alla regola dell'insieme chiuso.** D20 chiudeva su
`4:3` + `16:9` con questo argomento: un rapporto è il *valore di una prop*, non
un componente, e l'insieme chiuso è ciò che impedisce alle 16 soglie di
ripetersi. L'argomento regge identico a tre, e si irrigidisce: **ogni valore
vuole un consumatore e una misura**. `16:9` era entrato senza consumatore
proprio, per simmetria; `1:1` entra con due librerie intere e con la misura del
ritaglio. Un insieme che cresce a ogni richiesta non è un insieme chiuso — ma
uno che rifiuta il caso dominante dei propri dati non è un design system, è un
dogma.

**Conseguenza sulla griglia di catalogo**: la scena passa a `ratio="1:1"`,
perché quello è il rapporto delle sorgenti vere. La larghezza di cella non si
muove (v. (d)).

### (h) Il canvas centrato misura sé stesso, non la pagina

La scena della griglia rendeva **2 colonne invece di 4** a 1440, cioè proprio il
numero che esiste per far vedere. Causa: `.storybook/preview.tsx` imposta
`layout: 'centered'` per tutte le story, e un canvas centrato **stringe il
contenuto al suo contenuto**. Una griglia `repeat(auto-fill, …)` dentro un
contenitore che si stringe misura sé stessa, non lo spazio disponibile, e
sceglie il numero di colonne sbagliato — senza errori, perché non c'è niente di
rotto.

Chiuso con `parameters: { layout: 'padded' }` sulla sola scena, come fanno già
`data-table`, `data-grid` e il calendario. **La regola**: qualunque story che
mostri un comportamento *responsivo* va tolta dal `centered`, o misura la
propria scatola. E le misure di (d) restano valide perché l'imbracatura
**imponeva** la larghezza del contenitore invece di ereditarla — che è anche la
ragione per cui il difetto non era emerso lì.

### (i) Le immagini d'esempio: reali, locali, e non spedite

Le prime tre erano **disegni SVG** fatti in sessione. Sostituite con immagini
vere di Tassullo su indicazione di Francesco — sei render di sistema, tre foto
pacco, una fotografia di cantiere, 660 KB in tutto dopo il ridimensionamento
(640px le quadrate, 900px la fotografia).

Tre confini, scritti in `public/esempi/LEGGIMI.md` perché il repo è pubblico e
qualcuno le troverà senza contesto: **nessun item del registry le spedisce**
(`registry.json` elenca i file uno per uno, e le story non si spediscono
affatto); **sono locali di proposito**, perché con indirizzi remoti in una CI
senza rete l'immagine non arriva, `AvatarFallback` ripiega, e le scene «con
foto» misurerebbero il **segnaposto** — lo stesso difetto di «un popup non
aperto non è un popup senza violazioni»; e Storybook `public/` non la serve da
sé, la riga è negli `staticDirs` di `.storybook/main.ts`.

**Quello che le immagini vere hanno cambiato davvero** non è l'estetica della
story: è che hanno fatto vedere il rapporto sbagliato. Con tre disegni inventati
a 4:3 la domanda del rapporto non si sarebbe mai posta.

### (j) Le immagini rifatte scontornate, e il fondo che il componente non deve dipingere

Il rilievo era mio, a fine sessione: le sorgenti erano su bianco, e una foto su
bianco dentro una card scura è un blocco chiaro. La risposta di Francesco è
stata rifarle — **PNG scontornati, senza fondo**, stessi nove soggetti (sei
render di sistema, tre foto pacco), 640×640.

**Verificata la qualità dello scontorno prima di committarlo**, perché un
ritaglio fatto male su bianco si vede solo su scuro — cioè esattamente nella
modalità che si stava cercando di aggiustare:

| | misura |
|---|---|
| alpha sul soggetto | **252–253**, non 255: il tool lascia ~1% di velo, invisibile in composizione |
| pixel di frangia bianca sul bordo | **0 su tutti e nove** (bordo = alpha fra 8 e 250, frangia = semitrasparente quasi bianco) |
| ombra portata e riflesso sul piano | **tolti** insieme al fondo |
| cornice dell'immagine | interamente trasparente su tutti e nove |
| peso | 52–83 KB l'uno, **1,0 MB** la cartella |

Niente WebP, quindi: i PNG con alpha pesano quanto i JPEG che sostituiscono,
perché il soggetto occupa il 33–48% della tela e il resto è trasparenza, che si
comprime a niente.

**La conseguenza sul componente**, che è la parte che resta. La radice aveva
`bg-muted`: con sorgenti su bianco quel grigio non si vedeva **mai**, coperto
dall'immagine. Con le immagini scontornate si vedrebbe *dietro* l'oggetto, e
sarebbe un grigio diverso da quello della superficie su cui la card sta — cioè
un riquadro dentro la card invece di una foto nella card. Tolto: **la radice non
ha più un fondo**, e `bg-muted` resta dov'è informazione, sul solo segnaposto.

La regola generale che ne esce, e che vale oltre `entity-image`: **un componente
non dipinge un fondo che non gli è stato chiesto.** Un fondo messo «tanto non si
vede» è un fondo che si vedrà il giorno in cui cambia il contenuto, e allora
nessuno si ricorderà perché c'è.

`cantiere.jpg` resta com'era, con il suo sfondo: una fotografia non si
scontorna, ed è giusto che nella style guide ci sia anche il caso di
un'immagine che il fondo ce l'ha.

## 46. Il global `viewport` non cambia la larghezza della finestra nel canvas (M4ter.5, coda, 2026-09-20)

**Il fatto, misurato in Chromium sullo Storybook costruito.** L'interruttore
**Viewport** di Storybook — e il `globals: { viewport: … }` che una story può
dichiarare — ridimensiona l'iframe **nella cornice del manager**, cioè quando
si guarda Storybook con gli occhi. Nel canvas aperto per URL, che è come lo
aprono `test:a11y` e `misura:bersagli`, **non fa niente, e non dà errore**:

| come si apre la story | `window.innerWidth` | `matchMedia('(min-width: 1024px)')` |
|---|---|---|
| `iframe.html?id=…` | 1440 | `true` |
| `iframe.html?id=…&globals=viewport:telefono` | **1440** | **`true`** |
| una story che dichiara `globals: { viewport: { value: 'telefono' } }` | **1440** | **`true`** |

I tre valori sono quelli della finestra del browser di prova: la larghezza del
canvas **è** la larghezza della finestra, e il global non la tocca.

**Perché è un difetto muto e non una scomodità.** Una story che dipende da una
media query sulla finestra rende, nel gate, **il ramo sbagliato** — e il conto
delle scansioni torna lo stesso. «1416 scansioni, 0 violazioni» su tre scene di
cui una doveva essere stretta non dice che la faccia stretta è pulita: dice che
non è mai stata renderizzata. È la stessa forma del rilievo di M2.6 («un popup
non aperto non è un popup senza violazioni», §22), trasposta dalla apertura di
un overlay alla larghezza della finestra.

**C'è già un caso in casa, ed è la prova che morde.** `Blocchi/App Shell →
Telefono` dichiara quel global, e il suo commento afferma «a 375px la colonna
non c'è più». Misurato sulla stessa story:

| finestra vera | `innerWidth` | colonna sidebar nel DOM |
|---|---|---|
| 1440 | 1440 | **c'è** — ramo scrivania |
| 375 | 375 | non c'è — ramo mobile |

Cioè: quella story mostra il ramo mobile **solo se la finestra del browser è
davvero stretta**. Nel gate rende il ramo scrivania, e il commento descrive una
cosa che lì non succede. Non è stato corretto in M4ter.5 — è fuori mandato — ma
va saputo prima di prenderlo a modello.

**La regola che ne esce.** *La larghezza della finestra non si commuta dal
canvas.* Una story il cui comportamento dipende da `matchMedia` sulla finestra:

1. **si misura in una finestra vera** — Chromium con `viewport: {width: …}` —
   e non col global, che è un comando per gli occhi, non per il DOM;
2. se il ramo stretto deve stare **nel gate**, la story lo rende in modo
   **deterministico**, senza passare dalla media query, oppure si accetta a
   verbale che il gate guardi solo il ramo largo. Le due cose sono diverse e
   vanno distinte per iscritto: «misurato e pulito» non è «mai guardato».

**Da non confondere con le container query**, che sono l'altra metà di questo
sbaglio e si sono presentate nella stessa sessione (§sulla larghezza di
`pagina-login`, M4ter.5): `@md/field-group` guarda il **contenitore**, quindi
un riquadro stretto la sposta davvero e si misura benissimo a qualunque
viewport — è la strada che usa `data-table.stories.tsx` per la scena a 320px,
col suo commento che dice apertamente che «l'imbracatura del gate non ha un
modo affidabile di cambiare viewport». Una media query sulla **finestra** non
si sposta stringendo un contenitore. Sono due meccanismi con la stessa faccia:
prima di misurare, guarda quale dei due è in gioco.

**Ricaduta su M4ter.6**, che è il task che ne dipende: `useSoglia` è una media
query sulla finestra, quindi la scena «faccia stretta» della lista a due facce
non può contare sul global. La scelta fra le due strade del punto 2 va presa
all'inizio e scritta, non improvvisata a metà.

## 47. Il separatore delle migliaia si scrive **sempre** (M4ter.8, coda, 2026-09-20)

**Decisa da Francesco**, guardando il piede della story `Blocchi/Data Table →
Con Piede`: il totale rendeva `2086,93 €`. La convenzione Tassullo è
`2.086,93 €` — **il punto delle migliaia c'è sempre**, qualunque sia la
grandezza del numero.

**Perché non c'era, e non era un difetto nostro.** In italiano il CLDR
dichiara `minimumGroupingDigits: 2`, cioè «raggruppa solo da cinque cifre in
su»: `Intl.NumberFormat('it-IT')` lascia quindi `2086,93` e scrive
`12.345,00`. Misurato nel Chromium del gate:

| chiamata | risultato |
|---|---|
| `(2086.93).toLocaleString('it-IT')` | `2086,93` |
| `(2086.93).toLocaleString('it-IT', { useGrouping: 'always' })` | **`2.086,93`** |
| `(12345.67).toLocaleString('it-IT')` | `12.345,67` |

**È il caso peggiore possibile in colonna**, ed è la ragione della
convenzione: il separatore non è *assente*, è **intermittente** — compare o
sparisce a seconda del valore, e proprio nella fascia fra mille e diecimila,
che in un computo o in un listino è la maggior parte delle righe. Due numeri
incolonnati con e senza punto si leggono di ordini di grandezza diversi. Il
`tabular-nums` del tema allinea le cifre ma non può inventare un separatore
che non c'è.

**La leva è `useGrouping: 'always'`**, opzione ES2023 (Chrome 106+, Node 18+),
da mettere su **ogni** `Intl.NumberFormat` e `toLocaleString` italiano.

### La convenzione sta in un item, non in una regola da ricordare

Applicata dapprima a mano ai sei punti d'uso del repo, e **subito dopo tolta
di lì**: sei formattatrici scritte a mano in sei file sono la forma che si
perde in qualche settimana, e in un'app consumer si perde **subito**, perché
una convenzione che non viaggia col registry non è una convenzione, è un
ricordo. Su indirizzo di Francesco (stessa sessione) è nato quindi l'item
**`numeri`** (`registry/tassullo/lib/numeri.ts`, item **93**), sul modello di
`lib/toni.ts`: la stessa forma — un file di libreria che mette in un posto
solo ciò che altrimenti si riscrive in ogni punto d'uso.

```tsx
import { decimale, intero, valuta } from "@/lib/numeri"
intero(15402)     // "15.402"
decimale(106.376) // "106,38"
valuta(2086.93)   // "2.086,93 €"
```

**Tre funzioni e non quattro.** `percentuale` non c'è, perché oggi non la usa
nessuno e `formattatore({ style: "percent" })` la rende una riga: è la stessa
regola con cui è entrato `1:1` in `entity-image` — ogni valore vuole un
consumatore. `formattatore(opzioni)` è l'uscita di sicurezza, ed è ciò che
evita che il caso non previsto riparta da `new Intl.NumberFormat('it-IT')`.

**Una seconda ragione, indipendente dalla convenzione**: `new
Intl.NumberFormat(...)` è caro, e costruirlo dentro la cella di una tabella
vuol dire costruirlo una volta per riga a ogni render. Le istanze sono
memorizzate in una cache di modulo.

**E una regola che il file scrive perché è il rovescio della convenzione**: un
anno, un codice, un identificativo, un CAP **non si formattano**. Sono
stringhe scritte con delle cifre, e `2026` passato di lì diventa `2.026`. Il
criterio è netto: se sommarne due non ha senso, non è un numero.

I punti d'uso ricablati sull'item sono: `data-table.stories.tsx` (`decimale`,
`valuta` — il piede e i subtotali dell'albero), `data-table-filtro-intervallo.tsx`
(`intero`, ed è **codice del registry** e non una story: i due estremi di un
intervallo si leggono affiancati — l'item è nelle sue `registryDependencies`,
verificato con `add --dry-run`, che tira dietro `src/lib/numeri.ts`),
`chart.stories.tsx` e `pagina-dashboard.stories.tsx` (il totale al centro
della ciambella), `stories/ListaDueFacce.stories.tsx` (`ORE`). La convenzione
è anche **in scena**, nella sezione 7 di `Tema/Cifre`, accanto a
`tabular-nums`: sono le due metà della stessa cosa, e l'una senza l'altra non
incolonna.

**Un posto resta scoperto, e non si può chiudere ri-stilando**:
`ui/chart.tsx:257`, il valore nel tooltip, fa `item.value.toLocaleString()`
**senza locale** — è il codice di shadcn, identico all'originale. Senza locale
prende quella del browser: nel Chromium del gate, `navigator.language` è
`en-US` e il numero esce **`2,086.93`**, cioè con la virgola alle migliaia e
il punto ai decimali. Non è un problema di raggruppamento, è la formattazione
di un'altra lingua. Aggiungere argomenti a quella chiamata è una divergenza di
**forma** e `check:registry` esce 1 (regola 4bis): la via è `formatter` sul
`chartConfig`, che shadcn già prevede e che la pagina passa da sé. **Non
chiuso in M4ter.8** — con i dati delle story attuali (valori a due cifre) non
morde, ma morde alla prima app che mette in un grafico un numero sopra il
migliaio.


## 48. Il `font-mono` sui codici è sospeso (M4ter.8, coda, 2026-09-20)

**Chiesto da Roberto, riferito da Francesco**, e con la parola «per ora»: la
scelta del monospaziato per codici, lotti e simili si toglie, e si tiene il
carattere del testo dappertutto. È quindi **reversibile per costruzione**, e
la sezione 4 di `Tema/Cifre` resta in piedi apposta — il ragionamento e le
misure che la sostenevano sono lì, così chi vorrà riaprirla non dovrà rifarle.

**Cosa cade.** La seconda metà della regola del v1 («monospace per codici
sistema *e dati tabellari*») era già caduta in M2.1, quando si è misurato che
Inter porta `tnum`. Ora cade anche la prima. Codici articolo, DoP, lotti,
partite IVA, identificativi: carattere del testo.

**Cosa resta.** Tre cose, e vanno distinte o la regola si legge più larga di
quello che è.

1. **La distinzione fra ciò che si trascrive e ciò che si legge.** Non è
   caduta: una stringa che si ricopia resta una cosa diversa da una quantità
   che si confronta, e prende ancora `text-sm text-muted-foreground`. Quello
   che è caduto è il **carattere** con cui la si segnalava — il *peso* resta.
2. **Il `font-mono` sul codice sorgente**: un blocco `<pre>`, una classe
   Tailwind citata, un valore CSS. Lì il mono fa il suo mestiere.
3. **Il `font-mono` nelle misure di laboratorio** delle pagine `Tema/`
   (`Palette`, `Densità`, `Carattere`, `Cifre`): sono strumenti, non
   interfaccia d'app.

**Il costo, misurato, e non è quello che ci si aspetta.** La ragione del mono
sui codici era la sicurezza della trascrizione, cioè le coppie di glifi che si
somigliano. Misurate a 32px nel Chromium del gate, e guardate a video:

| coppia | Inter | mono di sistema |
|---|---|---|
| `O` / `0` | 23,97px / 19,63px — **si distinguono** | 19,27 / 19,27 |
| `I` / `l` | 7,44px / 6,59px — **due barre nude, indistinguibili** | 19,27 / 19,27, con grazie e coda |

Cioè: la coppia pericolosa in Inter **non è `O`/`0`**, che è quella che tutti
citano, ma `I` maiuscola contro `l` minuscola. **E per questo la sospensione
costa poco dove ci interessa**: i codici Tassullo sono *maiuscoli e cifre* —
`TAS-04182-B`, `L240718-03`, `IT01234567890` — e in una stringa senza
minuscole la `l` non compare mai.

**Dove la caveat resta viva**: le stringhe tecniche a **cassa mista** — hash,
token, percorsi. Chi ne metterà una in pagina riapra §4 di `Tema/Cifre`.

**E `slashed-zero` non è una via d'uscita**: la utility di Tailwind chiede al
font lo zero barrato, e **Inter quella feature non ce l'ha** — misurate le
cinque coppie con e senza, i numeri sono identici al centesimo di pixel.
Replica sì, ma Replica non è più il carattere dello schermo (§14).

**Il token `--font-mono` resta nel tema**, e non è una svista: serve ai due
usi che restano, e toglierlo renderebbe la decisione non più reversibile con
una riga.

**Punti d'uso ripuliti**: la colonna «Codice» di `data-table.stories.tsx` (×5),
le celle di `table.stories.tsx` (×5), il codice-collegamento di
`pagina-lista.stories.tsx`, la matricola di `ListaDueFacce` (tabella ed
elenco), i due codici di `PaginaProdotti`, l'esempio di `Tema/Carattere`, la
riga di `Tema/Cifre`. Più uno che era **già** contro la regola vecchia: il
conteggio del filtro sfaccettato (`data-table-filtro-sfaccettato.tsx`) portava
`font-mono` su un **numero**, e il numero in mono la regola non lo prevedeva
già prima.

**E `ui/chart.tsx` sì, invece.** Il valore del tooltip aveva `font-mono`, ed
era anche lì un **numero** in mono. A differenza del `toLocaleString()` senza
locale della stessa riga (§47, non chiuso), togliere una classe è una
divergenza di **stringa di classi**, cioè il gradino 2 di 4bis: fatto, e
`check:registry` resta a **0 errori / 19 ri-stilati** — il file era già nel
conto. La distinzione fra le due cose nello stesso file è la regola 4bis in
miniatura: le classi si cambiano, la forma no.

## 49. La tavolozza categorica passa a dieci tinte, e perde il bianco e nero (D24, M4ter.11, 2026-09-21)

**Decisa da Francesco a video**, guardando `Tema/Tavolozza categorica` nella
style guide. `--chart-1..5` diventa **`--chart-1..10`**: una famiglia sola,
non due.

### Perché una famiglia sola e non `--categoria-*` accanto

Rilievo di Francesco, e coglie il difetto della mia prima proposta: **un nome
nuovo accanto al vecchio lascia i grafici dov'erano**. Chi scrive un grafico
usa `--chart-*` perché si chiama così, e resterebbe a cinque per sempre. I
posti 1–3 tengono i valori di oggi (arancio del brand, verde istituzionale,
blu), quindi chi ne usa tre non se ne accorge; chi ne ha otto va avanti.

### La domanda di sistema, risposta prima di scegliere le tinte

*Le tinte di categoria hanno bisogno di 4.5:1 come i token di testo?* **No, ed
è il metro sbagliato.** 4.5:1 è la soglia del **testo** (WCAG 1.4.3). A un
**oggetto grafico** necessario a capire il contenuto si applica **1.4.11, che
chiede 3:1**, e lo chiede *solo quando il colore è l'unico mezzo*. Il testo
scritto **sopra** una tinta è un'altra coppia, e quella sì vuole i suoi 4.5:1.

Applicare 4.5:1 alle tinte le spingerebbe tutte in una banda scura e satura
dove smetterebbero di distinguersi **fra loro**, che è l'unica cosa per cui
esistono: un requisito che peggiora ciò che dice di proteggere.

Otto tinte su dieci stanno sopra 3:1. Le due che non ci arrivano sono
`--chart-1` (1.91:1) e `--chart-2` (2.85:1), cioè **l'arancio e il verde del
brand**: esentate **per indice** nel gate, con la ragione scritta lì, perché
cambiarle vorrebbe dire cambiare il marchio. L'esenzione non abbassa la soglia
— la regola resta armata su tutte le altre e su qualunque tinta si aggiunga.

### Quello che si perde, ed è aritmetica

Le cinque di prima non erano cinque colori scelti: erano **pioli di una scala
di chiarezza**, a passo 1.4935 — il rapporto che l'arancio e il verde Tassullo
hanno già fra loro — e quel passo garantiva che restassero distinguibili **in
bianco e nero**.

| pioli | estensione richiesta | ci sta in sRGB (21:1)? |
|---:|---:|---|
| 5 | 5,0:1 | sì, con margine |
| 8 | 16,6:1 | al limite |
| **10** | **37,0:1** | **no** |

Sopra gli otto non c'è spazio fra il bianco e il nero. Una tavolozza a dieci è
quindi **un'altra cosa**: separata per tinta, garantita dalla distanza
percettiva, e **non leggibile in grigio** — misurato, ΔE 0,4 in chiaro e 0,0 in
scuro fra le due coppie più vicine. Chi deve stampare in B/N usa la rampa
monocroma `--chart-mono-1..5` — tolta anch'essa il 2026-09-21, perché era
l'unica cosa che mostrava quella proprietà e con la tavolozza a dieci non
serviva più a niente. La distinzione in B/N va portata con altro: tratteggi,
etichette sui dati, riempimenti a trama.

### Le tavolozze pubblicate, provate e scartate

Prima di cercarne di nuove si sono misurate quelle collaudate per il
daltonismo. Nessuna regge il **nostro** caso, e la ragione è sempre la stessa:
sono nate per **linee e punti su fondo bianco**, mentre qui servono
**riempimenti in due modalità**, e il vincolo raddoppia.

| candidata | ΔE min | dove si rompe |
|---|---:|---|
| Okabe-Ito 8, forzata a 3:1 | **0,1** | deuteranopia: arancio e giallo, portati alla stessa chiarezza, collassano |
| Tol *muted* 9, su card chiara | 10,4 | regge in chiaro… |
| Tol *light* 9, su card scura | **2,9** | …e il suo gemello per fondo scuro crolla in protanopia |

### Le dieci, e come sono state scelte

Semi fissi: arancio del brand, verde istituzionale, blu — e **un grigio caldo**
(rilievo di Francesco: «un grigio soddisfa ogni criterio»). Le altre sei
cercate massimizzando la distanza minima da tutte le già scelte, sotto le
quattro visioni e **in tutte e due le modalità** insieme.

Misurato sulla tavolozza finale (la story lo ricalcola a ogni apertura):

| | visione piena | deuteranopia | protanopia | tritanopia |
|---|---:|---:|---:|---:|
| chiaro | 18,9 | 12,5 | 12,5 | **11,0** |
| scuro | 17,4 | 12,8 | **8,5** | 11,0 |

Soglia del gate: **5**. Il collo di bottiglia non è mai una tinta cercata —
sono sempre le coppie del brand (arancio/verde, verde/blu), cioè un vincolo di
partenza e non una debolezza della ricerca.

**Due grigi erano il vero collo di bottiglia**, e toglierne uno è stata la
correzione che ha cambiato l'ordine di grandezza: `chart-4` e `chart-5` erano
due neutri vicini, la coppia più vicina di tutte, e c'erano solo per la
garanzia in grigio. Persa quella, restava un posto speso male.

### Il rosso, e cosa non è

`--chart-10` è un rosso caldo, e chiude un innesco di M4ter.2: Officina
distingue il «Guasto» in rosso, nella scala vecchia il rosso non c'era, e il
guasto aveva dovuto prendere l'arancio. **Non è `--destructive`**, ed è una
scelta: quello è il colore dell'**allarme**, e una categoria «Guasto» non è
un'azione distruttiva; una serie di grafico che capita rossa non deve leggersi
come un errore. Sono due rossi vicini di tinta (29 contro 27) e lontani di
ruolo. Provato anche `--destructive` tale e quale: funziona (ΔE min 9,2) ma è
peggiore **e** sovraccarica un significato.

### Un errore di misura, a verbale perché la lezione vale

La prima ricerca dava numeri **sbagliati**, e la conclusione era rovesciata:
proponeva come migliore la tavolozza che sotto protanopia aveva due tinte
**identiche** (ΔE 1,1). La causa: la memoria dei colori simulati era indicizzata
con `f.name`, che per una funzione freccia anonima è la **stringa vuota** —
quindi le quattro visioni condividevano lo stesso valore e i tre deficit
riportavano il numero della visione piena.

Il campanello c'era e non è stato raccolto al primo giro: **i quattro valori
uscivano identici**, che è un risultato impossibile. Lo ha smascherato la
pagina della style guide, che calcola senza memoria — cioè lo strumento
costruito per farla guardare a un umano ha corretto lo strumento costruito per
decidere. Da cui la regola: *quando quattro misure indipendenti danno lo stesso
numero, il sospetto va allo strumento, non ai dati.*

### Cosa cambia nel repo

- `scripts/hex-to-oklch.ts`: le dieci tinte sono **scritte**, non più derivate
  (`deriveSerie` e la costante `SERIE` sono state rimosse). La rampa monocroma
  resta derivata, perché *quella* è ancora una scala.
- `check:contrast`: due regole diverse per le due famiglie — la categorica non
  ha il passo in grigio e ha `minSuCard: 3`; la rampa tiene entrambi.
- `calendario.tsx`: `COLORI_EVENTO` passa da cinque nomi a **dieci**, e
  `ardesia` diventa `rosso`. Nella story di Officina il «Guasto» è rosso.
- `Tema/Tavolozza categorica` nella style guide: la pagina legge i token dal
  tema a runtime e rifà le misure, quindi non può divergere dalla palette.


---

## 50. Il Computo di Studio: non è l'indice che non compone, è il rettangolo (M4ter.12, 2026-09-21)

**Il difetto era già a verbale** — `data-table` ha l'albero e il sotto-totale ma
la tastiera di riga; `data-grid` ha la tastiera di cella e `getSottoRighe`
`Omit`-tato, perché naviga per indice sull'array piatto del motore. Quello che
questa sessione ha misurato è **quanto** di quel difetto sia l'indice, e la
risposta è: **poco.** L'indice è la metà facile. La metà che non si ripara è il
**rettangolo**.

### La misura che lo dice

`Blocchi/Data Table → Albero`, espanso, in Chromium vero (§32 — strumento
verificato prima: `visibilityState: "visible"`, `requestAnimationFrame` scatta).

| | misura |
|---|---|
| righe nel DOM | **20** (5 madri + 15 figlie) |
| righe nell'array dei dati | **5** |
| celle con `tabindex` | **0** su 20 righe |
| righe con `tabindex` | **0** |
| `role` della tabella | **nessuno** (l'albero non è una `grid`) |

Venti contro cinque: è l'indice, ed è la parte riparabile — una mappa
`idRiga → posizione nel modello reso` al posto di `indiceRiga`, e le frecce
tornerebbero a muoversi dove si guarda.

Poi però c'è questo, sulle stesse righe:

| col | intestazione | sulla riga-MADRE | sulla riga-FIGLIA |
|---:|---|---|---|
| 0 | *(senza nome)* | vuota | vuota |
| 1 | Voce / misurazione | `01.01 — Scavo di sbancamento` | `Piano terra — ambiente 1` |
| 2 | U.M. | **vuota** | `m³` |
| 3 | Quantità | `21,63` — **subtotale, derivato** | `8,81` — valore |
| 4 | Importo | `397,99 €` — **subtotale, derivato** | `162,10 €` — valore |

**Zero colonne su quattro vogliono dire la stessa cosa ai due livelli.** Due
sono derivate sulla madre e scritte sulla figlia (scriverci dentro non vuol dire
niente), una è vuota sulla madre, una porta due testi di natura diversa.

### Perché questo decide, e l'indice no

Cinque operazioni del motore sono **rettangoli `(r,c)`**, non spostamenti:
`serializzaSelezione`, `incolla`, `riempi`, `riempiInDirezione`,
`cancellaSelezione` (`registry/tassullo/blocks/data-grid.tsx`, il blocco fra
`cancellaSelezione` e `riempiInDirezione`). Un rettangolo presuppone una
**matrice omogenea**: che la colonna *c* voglia dire la stessa cosa su ogni riga
che attraversa. Su un albero a livelli eterogenei quella premessa è falsa, e
resta falsa qualunque indice si scelga.

Quindi, alla domanda che `PIANO.md` pone a questa sessione — *«incolla e
riempimento su una selezione che attraversa due livelli: o funzionano, o è
scritto a verbale che non compongono»* — la risposta è: **non compongono**, e
non è un limite di implementazione. Riordinare gli indici darebbe le frecce fra
i livelli e lascerebbe incolla e riempimento semanticamente vuoti sulle stesse
celle.

C'è un secondo scarto di forma, minore ma da sapere: `meta.sottototale` mette il
subtotale **sulla riga-madre**, che TanStack rende **sopra** i suoi figli
(`data-table.tsx`, `RigaTabellaCorpo`: la cella del subtotale prende il posto di
quella normale quando `riga.subRows.length > 0`). Il «SOMMANO» di Primus sta
**sotto** le misurazioni. Anche con l'indice ad albero, la forma del Computo non
si riprodurrebbe senza un secondo meccanismo — una coda di gruppo, che oggi non
c'è.

### Il Computo vero: cosa chiede davvero

Letto da un clone usa-e-getta via SSH, in sola lettura, cancellato a fine
sessione (la strada di M4ter.9).

| | misura | dove |
|---|---|---|
| voci di un computo reale | **144** (18 capitoli), computo PriMus di gara, 78 pagine | `tests/fixtures/capitolato_golden.json`, asserito in `tests/test_estrazione_computo.py` |
| tetto d'import | **600** voci (`MAX_VOCI`), **300** righe sull'ingest prezzi | `tasks/estrazione_computo.py`, `tasks/ingest_documento_prezzi.py` |
| tetto del computo nativo | **nessuno** — né `LIMIT` in lettura, né paginazione, né virtualizzazione | `db.py` (`list_computo_righe`), `ComputoTable.tsx` (`righe.map`) |
| misurazioni per voce | **non documentate**; fixture 1–3, minimo reso 1 (riga «ghost») | `VoceRowGroup.tsx` |
| livelli | **esattamente due** — nessun `parent_id`, nessun capitolo persistito | `scripts/ddl_f3_computo_estimativo.sql` |
| le **voci** si riordinano | sì, `moveRiga(i, ±1)` da menu | `useComputoState.ts` |
| le **misure** si riordinano | **no** — nessun `moveMisura`, nessun drag&drop in tutto il computo | `useComputoState.ts` |
| incolla da foglio di calcolo | **no** — nessun `onPaste`, nessuna lettura di `clipboardData` in tutto `frontend/src` | — |
| annulla/ripeti | **no** — un `useState` solo, nessuna pila di versioni | `useComputoState.ts` |

Righe rese: 144 voci × (1 testata + 1÷4 misure + «+ misurazione» + SOMMANO)
≈ **900–1150 `<tr>`**, tutte montate insieme.

E la tastiera che il Computo ha **oggi**, che è la sorpresa della sessione:

| celle scrivibili | quante | frecce |
|---|---:|---|
| testata voce — descrizione | 1 | **no** (`data-cell`, nessun `onKeyDown`) |
| misurazione — descrizione, par.ug., lung., larg., h/peso | 5 | sì: `Invio`/`↑`/`↓`, **stessa colonna, stessa voce** |
| SOMMANO — u.m. (`<select>`), prezzo unitario | 2 | **no** |

**Otto celle scrivibili, cinque con le frecce, e tutte e cinque sullo stesso
livello.** Niente `←`/`→`, niente passaggio da una voce all'altra, niente
copia/incolla, niente riempimento, niente annulla. La navigazione fra i livelli
che si stava per costruire in `data-grid` **non esiste nell'app che la
chiederebbe**.

### Le tre strade, pesate coi numeri

1. **Appiattire il dato** — una riga per misurazione, la voce in colonna, il
   totale in `piede`. La matrice delle misurazioni è **omogenea**: 5 colonne che
   vogliono dire la stessa cosa su ogni riga, ~576 righe a 144×4 — e
   `Blocchi/Data Grid → Computo` già regge **500 righe virtualizzate, 20
   montate**. Tastiera, incolla, riempimento, annulla/ripeti funzionano tutti,
   ed è **più** di quel che l'app ha oggi. Costo al registry: **zero** — la
   forma piatta esiste già come story, `Blocchi/Data Table → Con Piede`
   (`MISURAZIONI`, la voce riportata su ogni riga). Ciò che si perde: i campi di
   **voce** (descrizione, u.m., prezzo) non sono celle della matrice, e il
   «SOMMANO» per voce non è una riga del motore — vanno da un'altra parte
   (testata di gruppo, o scheda accanto). **È un cambio di forma del computo, e
   lo decide chi lo usa.**
2. **Indice ad albero in `data-grid`** — sedici punti del motore contano su
   «riga N = `motore.righe[N]`», di cui **cinque sono i rettangoli**. Riscrivere
   gli undici dà le frecce; i cinque restano senza significato, come sopra. Cara
   *e* incompleta.
3. **Un blocco terzo** — gradino 4 della regola 4bis: si propone, non si scrive.
   Questa sessione **non lo propone**, perché la (1) copre il bisogno misurato
   con zero item nuovi.

### Verdetto proposto (in attesa di Francesco)

**La (1), e non adesso.** Il Computo resta sul v1 e si riapre quando Studio
decide di migrarlo: la scelta è una scelta di **forma del computo** — se le
misurazioni possano stare in una matrice piatta con la voce in colonna — e
quella la fa chi lo usa, non il design system. `GUIDA-MIGRAZIONE.md` (M5.5) lo
nomina fra le pagine che non si migrano al primo giro.

**Il commento in testa a `data-grid.tsx` resta giusto e diventa più corto da
difendere**: non «l'albero non compone perché l'indice è piatto», ma «l'albero
non compone perché il rettangolo non attraversa i livelli». La seconda è una
ragione che non invita a riprovare.

### Revisione del §50, poche ore dopo, sull'app viva (2026-09-21)

Francesco ha aperto il Computo deployato. **Due conclusioni qui sopra vanno
corrette, e la seconda ribalta il verdetto.**

**(a) Il rettangolo è un problema molto più piccolo di come è scritto.** La
misura era su `Data Table → Albero`, dove il subtotale sta sulla riga-madre
**nelle stesse colonne dei figli**. Il Computo vero no: il SOMMANO è una riga a
parte e porta i suoi numeri in **colonne diverse** da quelle delle misure —
`colSpan={4}` copre PAR.UG./LUNG./LARG./H/PESO con **una cella vuota**. Le
colonne si spartiscono per tipo di riga invece di sovrapporsi, quindi un
rettangolo sulle quattro colonne di misura incontra **celle vuote, non celle in
conflitto**. Resta in conflitto la sola DESIGNAZIONE. *La misura era giusta
sull'oggetto misurato e l'ho portata su un oggetto con geometria diversa* — la
forma di §22 trasposta sulle colonne.

**(b) «L'app non ce l'ha» non vuol dire «l'app non ne ha bisogno».** Misurata la
tastiera vera, con la spia su `keydown` (i tasti passati come `"Down"` arrivano
con `key: ""`: la prima passata dava «il fuoco non si muove mai» su una tastiera
sana):

| gesto | esito |
|---|---|
| `Tab` per entrare nella tabella | **21 fermate** |
| frecce verticali | solo **fra misure della stessa voce**, stessa colonna |
| frecce orizzontali | **niente** |
| `Enter` | scende di una misura; **sull'ultima, niente** |
| `Tab` fra due misure | **due fermate**, quella in mezzo è **✕ «Rimuovi misura»** |
| SOMMANO (u.m., **prezzo**) e testata voce | **irraggiungibili con le frecce** |

Costo contato sul DOM: un gruppo con 3 misure sono **24 fermate di `Tab`**, 18
celle e **6 comandi**. A 144 voci: **~4300 fermate, ~1000 su comandi, 576 su
«Rimuovi misura»**. Il fondo di ogni gruppo è un vicolo cieco, e il **prezzo** —
la cella che determina l'importo — si raggiunge solo attraversando tutto il
resto col `Tab`.

**La navigazione fra i livelli è dunque ciò che manca, non ciò che non serve.**

**Verdetto rivisto: la (3).** Non appiattire (la forma di Primus si tiene) e non
l'indice ad albero dentro `data-grid` (quel motore è una matrice, e il Computo
non lo è): un blocco a sé, un **foglio a gruppi** — sequenza di gruppi con
testata, corpo omogeneo e piede, colonne spartite per zona. Gradino 1 verificato
a vuoto (niente di simile all'MCP, né `@shadcn` né `@tassullo`). Consumatore
**uno solo, Studio**: la motivazione non è «due app lo riscriverebbero» ma
«Studio lo migra e deve trovarlo pronto», e va scritta così.

**In attesa della conferma di Francesco sulla forma.**
`registry/componenti-propri.json` resta a 1.

Rilievo collaterale, misurato: a **951px** di viewport il foglio taglia **247px**
e fuori campo finiscono **Quantità, Prezzo e Importo**. Fascia di un portatile
13" col guscio aperto.

### Esito: `tassullo-foglio-gruppi` (approvato e scritto, 2026-09-21)

Francesco ha confermato la forma. Il blocco esiste, e queste sono le misure che
lo chiudono — non le promesse della proposta.

| | Computo di Studio, oggi | `tassullo-foglio-gruppi` |
|---|---|---|
| `Tab` dentro il foglio | **24 fermate** (gruppo da 3 righe) | **1** in tutto il foglio |
| comandi nell'ordine di `Tab` | 6 per gruppo, fra cui ✕ «Rimuovi» | **0** — `Shift+F10` |
| `ArrowDown` a fine gruppo | niente | entra nel gruppo dopo |
| piede e **prezzo** con le frecce | irraggiungibili | raggiunti |
| frecce orizzontali | niente | saltano alle colonne con una cella |

**Un difetto che solo la misura poteva trovare, e che ripete la famiglia da cui
il blocco nasce.** Alla prima stesura `[tabindex="0"]` valeva **0**: il fuoco
mobile partiva da `null`, nessuna cella era tabbabile, e `Tab` scavalcava la
tabella intera mentre le frecce funzionavano perfettamente. Da tastiera pura il
foglio era irraggiungibile, **e axe dava zero violazioni** — perché non c'era
niente di sbagliato da vedere: c'era una porta che non si apriva. È D15 in casa.
Chiuso con `primaPosizione`. La lezione è che la misura da tastiera non è un
collaudo finale: è l'unico modo di sapere se una griglia si usa.

**Il perimetro del difetto di §50 si è ristretto, non è stato smentito.** Il
blocco non fa copia/incolla, riempimento né annulla/ripeti: sono le operazioni a
**rettangolo** di `data-grid`, e su colonne che si spartiscono per zona un
rettangolo non ha significato. Un incolla *dentro un gruppo*, sulle sole colonne
del corpo — che lì sono omogenee — resta possibile e non è stato scritto perché
nessuno l'ha chiesto.

**Due cose dichiarate, non nascoste.** La prop `ancorata` (`sticky right-0`)
**non è esercitata** dalla story: misurato da 1440 a 600px, il foglio non scorre
mai perché `table-fixed` comprime la designazione, e le tre colonne del risultato
restano in campo a ogni larghezza. Serve a un consumatore che dichiari colonne
più larghe della somma disponibile. E il prezzo di quella compressione era lo
sbordamento: senza `truncate`, a 880px **otto celle sbordavano nella colonna
accanto** — la stessa lezione già scritta in `data-table`. Con `truncate`: **0
fino a 880px**, dodici sotto, e sotto sono puntini.

Il registro dei componenti nostri **resta a 1**: il blocco sta in `blocks/`, e
quel file è per ciò che prende il posto di una primitiva.

Numeri di chiusura: **95 item** (era 94), `test:a11y` **1508 scansioni su 377
story, 0 violazioni**, `misura:bersagli` **3255 su 377, 0 piccoli**, sette gate a
**0**, lint **26 avvisi** preesistenti.

## 51. La scala tipografica aveva disarmato la protezione anti-zoom di iOS (M4ter.12, coda, 2026-09-22)

**iOS Safari ingrandisce la pagina da solo** quando il fuoco entra in un campo il
cui testo sta **sotto i 16px**, e uscendo **non la rimpicciolisce**: l'utente
resta con la pagina zoomata dopo ogni cella toccata. Non è una preferenza, è il
comportamento del sistema, e l'unico modo di evitarlo — senza `maximum-scale`,
che toglie lo zoom anche a chi ne ha bisogno — è tenere il campo a 16px o più.

**shadcn lo sa e lo previene**: `ui/input.tsx` e `ui/textarea.tsx` nascono con
**`text-base md:text-sm`**, dove `text-base` vale **16px in Tailwind** ed è
scelto esattamente per stare sulla soglia; sopra `md` scende a `text-sm`, dove un
puntatore c'è e il problema non esiste.

**La nostra scala l'ha disarmata da un pixel.** D16 (M1.6, §30) tara
`--text-base` a **15px** in densità normale — un gradino più basso di Tailwind,
per una ragione buona e indipendente. Da allora `text-base` sui campi valeva 15px
e iOS zoomava, **in ogni app**. Il difetto non si vede da nessuna parte sulla
scrivania, non produce nessun errore, e nessun gate lo guarda: `check:registry`
confronta la forma con l'originale — che è **identica**, la classe è la stessa —
e axe non misura le grandezze.

### La misura

In Chromium vero, `Primitive/Input` e `Primitive/Textarea`, prima e dopo.

| | 390px, densità normale | 390px, touch | 900px, normale | 900px, touch |
|---|---|---|---|---|
| **prima** (`text-base md:text-sm`) | **15px — zooma** | 16px | 13px | 14px |
| **dopo** (`text-lg md:text-sm`) | **16px** | 17px | 13px | 14px |

La densità **touch** si salvava già da sé, perché lì `--text-base` è 16.

### La correzione, e perché è la minima possibile

**`text-lg md:text-sm`** su entrambi i file. `text-lg` è **16px** nella nostra
scala: rimette la soglia esattamente dove shadcn la voleva, con un **token del
tema** e senza valori arbitrari. È **una sola stringa per file**, cioè gradino 2
della regola 4bis — `check:registry` lo conferma: *«forma identica all'originale,
1 stringhe di classi ri-stilate»* — e **sopra `md` non cambia niente**, quindi
nessuna interfaccia da scrivania si muove di un pixel.

**Approvata da Francesco il 2026-09-22**, perché tocca i campi di ogni app: non
era una correzione da prendere di iniziativa dentro la sessione che l'ha trovata.

### Cosa resta da sapere

Il rimedio vive in **due file**, e un terzo campo che nascesse domani senza quelle
classi ripeterebbe il difetto in silenzio. Non c'è un controllo che lo impedisca,
e non se n'è aggiunto uno: un gate che misuri le grandezze rese vorrebbe un
browser e una passata sua, e sarebbe il primo del repo a farlo. **Se ne nasce un
terzo, la regola è questa riga.**

La lezione oltre il caso: **quando si sposta un gradino della scala tipografica,
si spostano anche le soglie che qualcun altro ci aveva appoggiato sopra.** D16 ha
cambiato `--text-base` per ragioni sue, giuste, e ha rotto a distanza una
protezione scritta in un file che non ha toccato.

## 52. Quello che sapevano solo le pagine delle primitive (M5.0b, 2026-09-22)

M5.0b ha riscritto per chi legge da fuori le pagine di 28 primitive, da `accordion` a `item`. Prima di togliere un paragrafo con una misura o un ragionamento, lo si è cercato qui e in `WORKLOG.md`: quasi tutto c'era già. Queste quattro cose stavano **solo** nelle story, e si portano qui prima di toglierle.

1. **La cella del calendario in touch è 42px, e non si è alzata.** `--cell-size: --spacing(7)` dà 28px in normale e 42 in touch. `--spacing(8)` darebbe 48 in touch, ma 32 in normale: un calendario più largo su ogni pagina da scrivania per un requisito che vale solo sul telefono. Lasciato al preset; `misura:bersagli` lo conta fra i bersagli sotto i 44px, non fra i piccoli.
2. **Le stringhe per il lettore di schermo si traducono senza uscire dal gradino 2.** `carousel` ha tradotto l'`sr-only` delle frecce e i due `aria-roledescription` («carosello», «diapositiva»); `breadcrumb` l'`aria-label` del `<nav>` («percorso di navigazione») e l'`sr-only` dell'ellissi («Altri livelli»). `check:registry` confronta la forma **azzerando il contenuto delle stringhe**, quindi tradurre non è una divergenza: sono le sole stringhe di quei componenti che arrivano a un utente, e le sente solo chi non può accorgersi che sono nella lingua sbagliata.
3. **La casella è piccola, il suo bersaglio no.** `checkbox` disegna `size-4` (16px in normale, 24 in touch), ma `after:-inset-x-3 after:-inset-y-2` stende un pseudo-elemento cliccabile tutt'intorno: resta premibile col guanto senza diventare un quadrato enorme.
4. **L'accordion non ha le frecce, e non è una dimenticanza.** Verificato su `@base-ui/react` installato: `Accordion.Root` ha ancora la prop `loopFocus`, ma è **deprecata e senza effetto** — Base UI ha tolto il fuoco a scorrimento seguendo l'aggiornamento dell'ARIA Authoring Practices (w3c/aria-practices#3434). Ogni intestazione è un bottone raggiunto col `Tab`, e la pagina lo scrive come comportamento.

## 53. Le pagine Docs seguono la Modalità attraverso il tema di Storybook (M5.0b, coda, 2026-09-22)

**Il difetto.** Da quando `autodocs` è acceso per tutti (coda di M5.0a) ogni componente ha una pagina Docs, e in Scuro quella pagina restava bianca: il `dark` arrivava sull'`<html>` dell'iframe — lo mettono i decorator delle scene — ma `.sbdocs-wrapper`, i titoli, il codice e la tabella delle prop si colorano col **tema di Storybook**, che restava chiaro. Le scene hanno fondo trasparente e si rendevano coi token scuri: chiaro su bianco. Misurato con axe (`color-contrast`) sulle pagine intere, dal manager: **47 violazioni in Scuro** su cinque pagine (Badge 5, Calendar 12, Dialog 5, Dropdown Menu 4, Combobox 21), minimo **1.17:1**; 0 in Chiaro. `test:a11y` non poteva vederlo: misura il canvas di ogni story, non le pagine Docs.

**La scelta: il tema, non regole CSS sulle classi di Storybook.** `parameters.docs.container` è un `DocsContainer` che a ogni resa legge il global `modalita` e passa `theme` chiaro o scuro, costruiti da `temaStorybook()` (`.storybook/tema-storybook.ts`) — la stessa funzione che tinge la cornice in `manager.ts`, dalla stessa `manager-palette.json` generata. Ripassare `.sbdocs-*` e `.docblock-*` a mano avrebbe voluto dire inseguire le classi interne di Storybook e lasciare fuori la colorazione sintattica, che classi da prendere non ne ha. Il tema non accetta `var(--…)` (passa i colori da `polished`, che su `var()` e `oklch()` lancia), quindi i valori sono gli esadecimali generati: nessuno scritto a mano.

**Tre cose da sapere, tutte misurate.**
1. **La modalità si legge dai globals, non dalla classe sull'`<html>`.** La classe la mettono i decorator mentre le scene si rendono, cioè *dopo* il contenitore: letta da lì sarebbe sfasata di un clic. Storybook rende di nuovo la pagina Docs a ogni cambio di global (`onUpdateGlobals` → `currentRender.rerender()`), quindi basta leggerlo a ogni resa. La via pubblica è `context.getStoryContext(context.storyById())`; una pagina MDX **senza story** (`Introduzione`) non ha una story principale e `storyById()` lancia, e lì si legge il negozio dei globals, che `DocsContextProps` non dichiara — con ripiego sul valore iniziale. Il contenitore applica anche la classe, o `Introduzione` restava nella modalità della pagina aperta prima.
2. **Il riquadro del codice va sulla card.** Col tema, `.docblock-source` prende il fondo della pagina (`--background`), e i colori di Prism — fissi, tarati sul bianco — scendevano a **4.26:1** (costanti), 4.28 e 4.42 su `Badge`. Su `--card` tornano a **4.53** il minimo. È l'unica regola su una classe interna di Storybook, in `preview.css`.
3. **La Superficie in Docs tinge le scene, non la pagina.** `.docs-story` prende `--card` o `--sidebar` come il `body` del canvas; la prosa resta sulla pagina. Il foglio che spiega un componente non è la superficie su cui il componente poggia.

**Da sapere sullo strumento.** L'iframe **aperto da solo** (`iframe.html?id=…&viewMode=docs`) **si ricarica** quando gli si manda `updateGlobals` sul canale, e riparte dai globals iniziali: la commutazione sembra non funzionare. Succede identico sulla build di partenza, quindi non è di questa modifica. Le pagine Docs si misurano **dal manager** (`/?path=/docs/…&globals=modalita:scuro`, o cliccando la barra): lì la commutazione regge chiaro → scuro → chiaro → scuro → chiaro, verificata cinque volte di fila.

**E un residuo trovato spostando il codice.** `manager.ts` passava a `create()` anche `sidebarBg`, `sidebarTextColor`, `sidebarSelectedColor`, `sidebarBorderColor`, col proposito — scritto nel commento — di dare alla colonna di sinistra l'antracite di `--sidebar`. **Storybook 10 non ha quei campi**: `convert()` destruttura solo quelli che conosce e scarta gli altri senza avviso, quindi la colonna è sempre stata su `appBg`. Tolti. I quattro token della sidebar restano in `manager-palette.json` (lo genera `hex-to-oklch.ts`), inutilizzati: se la cornice deve davvero diventare antracite, la strada non è il tema del manager.

## 54. Quello che sapevano solo le pagine delle primitive, seconda metà (M5.0c, 2026-09-23)

M5.0c ha riscritto per chi legge da fuori le 24 pagine da `kbd` a `tooltip`. Le misure con unità che le vecchie pagine portavano (`px`, `:1`, `%`) erano **tutte** già qui o in `WORKLOG.md`: le larghezze della sidebar (256/384, 48/72, 281px), il contrasto dell'etichetta di gruppo (4.41/4.21), le rese di `alignItemWithTrigger` (51px, y=347), il `1×16px a y=0` del separatore, i 452 → 421 → 341px delle schede, il pomello dello slider da 42 a 48px, i 18 × 32 dell'interruttore, 1.62 → 7.17:1 della descrizione del toast, i byte di acceso e sorvolato (236,234,232). Si portano qui le cose **senza numero** che stavano solo nelle story, e cinque comportamenti di tastiera **verificati sulla libreria installata** perché la pagina li scrive come garanzia — tre dei quali correggono ciò che la vecchia prosa diceva.

1. **`toggle-group`: `Tab` entra sul primo elemento, non su quello acceso.** Il gruppo è un `CompositeRoot` di Base UI con indice iniziale 0; il fuoco va all'elemento «attivo» solo se l'elemento lo dichiara con l'attributo `ACTIVE_COMPOSITE_ITEM`, e in `@base-ui/react` lo fa **solo `Radio`** (`radio/root/RadioRoot.js`), non `Toggle`. Quindi: `radio-group` entra sulla voce scelta, `toggle-group` sul primo elemento o sull'ultimo che aveva il fuoco. La vecchia pagina diceva «sull'unico acceso, a scelta singola». Il gruppo ha anche `Home` e `Fine` (`enableHomeAndEndKeys: true`), che la vecchia pagina non nominava.
2. **`tabs`: le frecce spostano il fuoco, non la scheda.** `activateOnFocus` su `Tabs.List` vale `false` di base: la scheda si apre con `Invio` o `Spazio`, e con `activateOnFocus` anche solo spostandoci il fuoco. La vecchia pagina diceva «le frecce spostano fra le schede», che si legge in tutti e due i modi.
3. **`popover`: `Tab` esce e chiude.** Senza un `PopoverClose` dentro, il gestore del fuoco non è modale (`modal !== false && hasClosePart`), e `closeOnFocusOut` vale `true` di base: il fuoco esce verso la pagina e il riquadro si chiude. Confermato ciò che la pagina già diceva.
4. **`scroll-area`: il riquadro è un fermo di tabulazione solo quando scorre.** `ScrollAreaViewport` scrive `tabIndex: 0` solo se il contenuto sborda in almeno una direzione, `-1` altrimenti: un riquadro che non scorre non aggiunge un `Tab` a vuoto.
5. **`sonner` e `spinner`, i due nomi che arrivano da fuori.** `sonner` risponde ad `Alt`+`T` (`hotkey = ['altKey', 'KeyT']`), annuncia in una regione `aria-live="polite"` e tiene un avviso 4 secondi; `spinner` porta di serie `aria-label="Loading"`, in inglese, e la pagina chiede di passarlo in italiano. *(Superato il 2026-09-25, proposta #55: lo `spinner` del registry si chiama «Caricamento» di serie, e le crocette di `dialog` e `sheet` «Chiudi».)*
6. **`stepper`: prima di aver dato il fuoco a un passo, `Home` non fa niente.** Il `tabIndex` è `0` sul passo selezionato e `-1` sugli altri, e i tasti sono ascoltati sui bottoni dei passi: senza fuoco dentro la barra non c'è nessun elemento su cui agire. Non è un difetto. E le frecce chiamano `.focus()` e basta: il passo cambia solo con `Invio`, `Spazio` o un clic (attivazione manuale).
7. **Anagrafe aveva già scritto a mano due «chip» che filtri non sono**: `pdt-prod-chip` e `adm-ruolo-chip`, due collegamenti vestiti da pillole. Era scritto solo nella pagina di `toggle-group`, che non nomina più le app; serve alla guida di migrazione (M5.5) per riconoscere la forma.

## 55. Lo stepper resta identico a reui: la composizione accessibile si ripete (M5.0c, coda, 2026-09-23)

**La domanda, aperta da M4ter.1 (2026-09-19).** In `@reui/stepper` la radice `Stepper` porta `role="tablist"` e le schede stanno dentro lo `<nav>` di `StepperNav`, che spezza la catena fra la lista e le sue schede: axe dà `aria-required-children` sulla radice e `aria-required-parent` su ogni scheda. Due strade: comporre diversamente a ogni uso, oppure un'eccezione alla regola 4bis che sposti il ruolo dalla radice a `StepperNav`.

**Deciso da Francesco: la composizione resta, il componente non si tocca.** La pagina `Primitive/Stepper` la scrive come regola d'uso: radice con `role="group"` e `aria-orientation={undefined}`, schede in un elemento nostro con `role="tablist"` e `aria-label`, tutti i pannelli presenti con `id="stepper-panel-N"`. Oggi è ripetuta in due punti (`Primitive/Stepper`, `SchermateAccesso`), a zero violazioni.

**Perché l'eccezione costava più di «una riga», come la dava M4ter.1.** Misurato aprendo i file:
1. `check:registry` non ha un modo di accettare una divergenza di forma dichiarata: ogni spostamento di attributo su un file con originale lo manda in rosso. L'eccezione avrebbe chiesto infrastruttura nuova nel gate, per un solo caso.
2. `StepperNav` destruttura solo `children` e `className`: spostato lì il ruolo, il `tablist` non potrebbe ricevere un `aria-label` senza aprire anche le sue props — una seconda divergenza.
3. A ogni aggiornamento di reui la modifica andrebbe riportata a mano, sul primo componente di terzi del registry.
4. Il punto 3 di M4ter.1 — i pannelli che devono esserci tutti — resterebbe comunque: nessuna delle due strade lo toglie.

Si riapre se gli usi crescono al punto che la ripetizione diventa il difetto, o se reui corregge il componente a monte.

## 56. Quello che sapevano solo le pagine dei blocchi (M5.0d, 2026-09-23)

M5.0d ha riscritto per chi compone una pagina le 21 pagine di `registry/tassullo/blocks/`. Le misure con unità delle vecchie pagine erano già qui o in `WORKLOG.md` (i 214px della cella del calendario stanno nella tabella del commento su `monthRow`, in `calendario.tsx`; i 343px della carta a una colonna nella tabella di M4ter.7; le 24 fermate e i 576 passaggi del Computo in §50). I fatti sulle app che servono a M5.5 — le 190 righe di `Sidebar.css` di Anagrafe, le cinque pagine di Studio con la barra di contesto, `window.prompt` nei ChangeSets, le voci senza icona di Anagrafe — stanno in `WORKLOG.md` alle voci di M3.1, M3.4, M4ter.7, M4ter.9. Qui vanno le cose accertate in questa sessione, verificate sul sorgente o in Chromium (Playwright sullo Storybook costruito), che correggono la vecchia prosa o che la pagina scrive come garanzia.

1. **`tassullo-data-grid`: `Tab` non esce dalla griglia.** `onKeyDownCella` intercetta `Tab` sempre, non solo in modifica, e lo trasforma in `spostaOrizzontale`, che a fine riga passa alla riga dopo e all'ultima cella si ferma; `Maiusc`+`Tab` dalla prima cella va all'ultima colonna della prima riga. Misurato su `Blocchi/Data Grid → Editabile`: da tastiera pura il primo `Tab` va su «Colonne», gli undici seguenti restano tutti dentro la tabella. È il contrario di `tassullo-foglio-gruppi`, dove `Tab` esce al secondo colpo (misurato), e di ciò che una griglia ARIA chiede. **Chiuso in coda a M5.0d**: a celle chiuse `Tab` non si intercetta più, e la griglia è un fermo solo — misurato, il primo `Tab` entra sulla cella attiva e il secondo esce; dopo le frecce, `Tab` da una cella interna esce e `Maiusc`+`Tab` torna su quella cella. In modifica `Tab` conferma e passa accanto, come prima. Conseguenza sulla scena `Computo`: i bottoni «Elimina» di riga, fuori da `colonneId`, diventavano i fermi di `Tab` successivi (19 montati), e un bottone «Elimina» fuori dalla griglia non avrebbe risolto, perché a fuoco uscito la riga su cui si lavorava non era più segnata (rilievo di Francesco). **Deciso con lui: il cestino resta nella riga e diventa una cella della griglia.** `useDataGrid` accetta `colonneAzioneId`, colonne di comando in coda a `colonneId`: le frecce le raggiungono, copia, incolla, riempimento, svuotamento e selezione le saltano (il rettangolo si ferma all'ultima colonna dei dati), `Tab` non ci si ferma, e la maniglia di riempimento non ci compare. La cella si scrive con `colonnaAzioneGriglia` (`icona`, `etichetta` per riga, `onAzione(riga, motore)`), ed è il bottone stesso, per non essere `nested-interactive`. Dopo un'eliminazione la cella attiva passa alla stessa colonna della riga che prende il posto, non più alla prima cella della griglia. Misurato su `Computo`: `→` dall'ultima colonna porta a «Elimina C0001», `Invio` elimina (500 → 499 voci) e il fuoco va su «Elimina C0002»; `↓`, `Spazio`, `←` come atteso; `Maiusc`+`→` non estende la selezione sul comando; due `Ctrl`+`Z` riportano la riga; il clic sul cestino lascia il fuoco su quello della riga dopo; dalla griglia `Tab` esce al primo colpo.
2. **`tassullo-data-grid` formatta i numeri senza `useGrouping: 'always'`.** `CellaNumericaGriglia` usa `new Intl.NumberFormat("it-IT")`, quindi il separatore delle migliaia è intermittente (§47): `2086,93` accanto a `12.345,00`. **Chiuso in coda a M5.0d**: la cella usa `formattatore()` e `valuta()` dell'item `numeri`, e l'item `tassullo-data-grid` dichiara `@tassullo/numeri` fra le `registryDependencies`. Misurato scrivendo nelle celle: `12345` → `12.345`, `2086.93` → `2.086,93 €`.
3. **`tassullo-file-upload`: il fuoco va sul bottone, non sulla cornice.** La vecchia pagina diceva «`Tab` porta il fuoco sulla cornice, `Invio` o `Spazio` aprono il selettore»: la cornice è `noClick`/`noKeyboard` e non interattiva (il commento in testa al blocco spiega perché: `nested-interactive`), e il selettore lo apre un bottone dentro la cornice.
4. **`tassullo-rich-text-editor` ha anche il pedice e «Rimuovi formattazione».** La vecchia pagina elencava grassetto, corsivo, apice, elenchi e collegamento. Il contatore cambia colore a 50 caratteri dal limite (`residui <= 50`), e oltre il limite non si scrive (`CharacterCount` con `limit`).
5. **`tassullo-calendario`: la vecchia scena `Altezza variabile` diceva il contrario del blocco.** Scriveva «il mese non si scorre mai» e un pavimento di una corsia (64px); il blocco, da M4ter.11, ha il pavimento a tre eventi (`min-h-32`, 128px) e sotto quella misura il mese scorre. Riscritta sul sorgente. Accertato anche: un evento creato dal dialogo arriva in `onEventiChange` con un `id` provvisorio `evento-<ora>-<n>`, che l'app sostituisce con quello del backend; la pagina lo scrive fra le regole. E la griglia del mese è raggiungibile col `Tab` evento per evento, e con `modifica` anche sul «+» («Aggiungi evento») di ogni giorno: 42 fermate in più su un mese intero.
6. **Il Viewport di Storybook funziona sulla scena aperta da sola, non sulla pagina Docs.** Misurato: `Blocchi/App Shell → Telefono` aperta dal manager rende a `innerWidth` 375 con la colonna fuori dal DOM; nella pagina Docs la stessa scena rende a 1140, con la colonna. §46 resta vero per il canvas aperto per URL (`iframe.html`), che è come lo aprono i gate. Le pagine di `app-shell` e `foglio-gruppi` scrivono quindi «si vede aprendo la scena da sola», e non più «stringendo la finestra, non col Viewport».
7. **La tabella delle prop nelle pagine Docs mostra i JSDoc dei sorgenti dei blocchi.** `autodocs` rende, sotto la descrizione, la tabella di `react-docgen` coi commenti sulle prop: su 7 delle 21 pagine ci sono sigle, date e nomi, **58** occorrenze in tutto — 42 su `data-table` (`M3bis.*`, `D17`, «rilievo di Francesco»), 7 su `app-shell`, 3 su `calendario`, 2 su `barra-contesto` e `form-field`, 1 su `confirm-dialog` e `foglio-gruppi`. Il gate non la legge (legge le story, non i sorgenti), il `grep` di M5.0e su `storybook-static/` sì. In carico a **M5.0e**.
8. **L'interruttore booleano della tabella delle prop era sotto soglia in chiaro.** La voce spenta di «False / True» Storybook la scrive col testo al 50% di opacità, fisso: **3.37:1** sul fondo dell'interruttore, 2 nodi su `data-table` e 1 su `calendario`, solo in chiaro. Le primitive non avevano prop booleane nella tabella, quindi M5.0b e M5.0c non l'avevano incontrato. Corretto in `.storybook/preview.css` con `--muted-foreground`, come la regola sul fondo del codice (§53): axe `color-contrast` torna a 0 su tutte e 42 le combinazioni.
9. **La riga di lavoro della `data-grid` resta segnata a fuoco fuori** (coda di M5.0d, su richiesta di Francesco). Il motore ricorda la cella attiva anche quando il fuoco esce, ma la segnava solo con `focus-visible`, che dopo un clic col puntatore non si accende e a fuoco uscito sparisce. Ora ogni cella della griglia porta `data-attiva`, e `<DataGrid>` segue dove sta il fuoco rispetto alla `<table>` (`focusin` più `focusout` riletto al giro dopo, perché il fuoco che finisce sul `body` non dà `focusin`), in tre stati: `"mai"` non segna niente — o la prima riga comparirebbe scelta su una pagina appena aperta —, `"dentro"` dà alla cella attiva l'anello pieno (`ring-2 ring-ring`) anche dopo un clic, `"fuori"` un bordo sottile (`ring-1 ring-muted-foreground`) e il fondo `bg-muted` sulla riga intera, con `tr:has([data-attiva])`. Misurato su `Computo`: all'apertura nessun segno; clic su una cella, anello `oklch(0.795 …)` da 2px; fuoco su «Aggiungi riga», anello `oklch(0.5222 …)` da 1px e la riga tinta; `Maiusc`+`Tab` rientra sulla stessa cella. La coppia `muted`/`muted-foreground` è già a 4.55:1 in `check:contrast`; axe `color-contrast` 0 in chiaro e in scuro a fuoco fuori. In scuro `bg-muted` si staccava appena dalla card (1.13:1) e, su richiesta di Francesco, è diventato `bg-border-strong/70`: **1.48:1** dalla card, testo a 9.85:1, testo attenuato a **4.86:1**. È il grigio più deciso del tema che tenga il testo attenuato sopra soglia: `border-strong` pieno darebbe 1.78:1 dalla card ma 4.03:1 al testo attenuato. Axe `color-contrast` 0 in scuro col nuovo fondo.
10. **Tre difetti della `data-grid` presi da Francesco provandola** (coda di M5.0d), tutti verificati in Chromium prima e dopo.
    - **Cliccando fuori la cella restava arancione.** `useFuocoCellaGriglia` riporta il fuoco sulla cella attiva quando lo trova sul `body`, per i casi in cui è la griglia a perderlo (un campo che si chiude, una riga smontata dal virtualizzatore); ma anche un clic fuori lascia il fuoco sul `body`, e il render che segnava la riga «fuori» se lo riprendeva. Ora `<DataGrid>` tiene `fuoriRef`, scritta prima di `setFuoco`, e la cella non si riprende il fuoco se è uscito. Misurato: clic fuori → bordo grigio e fuoco sul `body`, anche dopo il mouse sulle righe e la rotella; `Invio` e `Esc` in modifica e 40 `↓` di fila tengono il fuoco nella cella.
    - **Le cifre di un numero si spostavano aprendo la modifica.** Due cause sommate. Il riquadro della cella in vista era `w-full` con `-m-2`: a larghezza fissa il margine negativo lo spostava a sinistra invece di allargarlo, e il testo finiva 16px prima del campo in modifica (vista 1168px, campo 1184 sulla stessa cella). Tolto `w-full`: il riquadro copre la cella intera, bordo compreso. E nelle celle di valuta il campo perdeva « €»: ora il simbolo resta accanto al campo, fuori da ciò che si scrive. Misurato: «20,78 €» e «20.78» + « €» finiscono entrambi a 1184px; «196,87» e «196.87» a 1019.
    - **Serviva il doppio clic per modificare.** Ora il primo clic sceglie la cella e il secondo, sulla cella già scelta e con il fuoco nelle celle, apre la modifica; il doppio clic resta. Il `mousedown` che apre la modifica blocca l'azione predefinita: senza, il browser dava il fuoco al nodo appena sostituito dal campo, il fuoco finiva sul `body` e il campo si richiudeva subito — il primo tentativo, misurato, restava «ARANCIO» invece di «IN MODIFICA». Su una cella rimasta segnata dopo un clic fuori il primo clic la riprende soltanto.
11. **Nella `data-grid` i numeri si scrivono con la virgola anche in modifica** (Francesco, coda di M5.0d). Il dato resta col punto (`20.78`), che è ciò che `Number()` e Zod leggono; cambia solo la scrittura. Il motore accetta per colonna un `FormatoCellaGriglia` — `perScrivere` dal dato al campo, `interpreta` dal testo al dato — registrato da `colonnaNumeroGriglia` e `colonnaValutaGriglia` come il validatore, e lo usa in quattro punti: apertura del campo (`20.78` → `20,78`), conferma (validatore e scrittura sul testo interpretato), incolla (ogni valore interpretato per la sua colonna) e copia (il valore per scrivere, quindi con la virgola). La regola di lettura: con la virgola, i punti sono migliaia (`1.234,5` → `1234.5`); senza virgola, il punto è migliaia se raggruppa esattamente tre cifre (`1.234` → `1234`), altrimenti è il decimale di chi scrive o incolla all'inglese (`20.78`); spazi ed `€` si ignorano; un numero si riscrive in forma canonica (`3,` → `3`). L'errore a schermo si calcola sul testo interpretato, o `20,78` risulterebbe non valido mentre lo si scrive. Misurato in Chromium su `Computo`: il campo si apre con `20,78`; `1.234,5` → `1.234,50 €`; `12,5`, `20.78`, `1.234`, `12.345.678,9` in Quantità → `12,5`, `20,78`, `1.234`, `12.345.678,9`; `abc` e `-4,2` restano aperti con `aria-invalid` (il secondo per il validatore «maggiore di zero»); la copia di `3` dà `3`, e incollare `7,25⇥9,99` scrive `7,25` e `9,99 €`. **L'ambiguità resta, dichiarata**: `1.234` scritto intendendo un decimale all'inglese diventa milleduecentotrentaquattro — la convenzione italiana vince, e la vista lo mostra subito come `1.234`.
12. **La stessa scrittura dei numeri nel foglio a gruppi** (Francesco: «facciamo la stessa cosa nel foglio a gruppi»). Il foglio accettava già la virgola, perché la scena teneva i dati come stringhe con la virgola e li leggeva con `parseFloat(v.replace(',', '.'))`; ma il punto delle migliaia si leggeva come decimale — misurato: `1.234,5` nel prezzo diventava **`1,23 €`** — e in modifica il prezzo perdeva « €» e le cifre saltavano di 12px. La regola di §56.11 è salita in `lib/numeri` (`leggiNumero`, `scriviNumero`), dove la usano tutti e due i blocchi. `CellaScrivibile` del foglio riceve due campi facoltativi: `formato` (`perScrivere`, `interpreta`, come `FormatoCellaGriglia` della griglia) e `suffisso`, il testo fisso accanto al campo. La scena tiene ora i dati col punto (`'0.5'`), mostra le misure con `formattatore()` e il prezzo con `valuta()` e `suffisso: '\u00a0€'`, e il cassetto della faccia stretta scrive e rilegge con le stesse due funzioni. Misurato in Chromium: il prezzo si apre con `28,82` e il simbolo resta a 1127px in vista e in modifica; `1.234,5` → `1.234,50 €` e l'importo si ricalcola (25.443,05 €); in H/Peso `0,75` → `0,75`, `1.5` → `1,5`, `2.000` → `2.000`, `abc` resta aperto con `aria-invalid`; nel cassetto il parziale segue `0,75` mentre si scrive (7,50) e la riga dopo la conferma mostra `0,75`.
13. **La riga di lavoro resta segnata anche nel foglio a gruppi, e due difetti presi facendolo** (Francesco: «sì», alla proposta di portarla). Il foglio non segnava niente a fuoco fuori; ora ha lo stesso stato `"mai" | "dentro" | "fuori"` e le stesse classi della `data-grid` (§56.9), con `data-attiva` sulla cella a fuoco e sul bottone della riga delle azioni. Due cose trovate misurando, e corrette in **tutti e due** i blocchi:
    - **Un clic fuori mentre si scrive riportava il fuoco nella cella.** Il campo si chiude per il `blur`, e la cella si ridava il fuoco nel render stesso, prima che `focusout` fosse riletto al giro dopo. Il `focusout` del campo non basta a distinguere: **Chrome lo manda identico** — nodo ancora attaccato, nessuna destinazione — anche quando il campo si chiude da sé con `Invio` o `Esc`, dove il fuoco deve tornare alla cella (misurato col registro degli eventi: `INPUT connesso=true verso=null` in tutti e due i casi). Si usa quindi il **`pointerdown` fuori dalla tabella**, in cattura, che arriva prima del `blur`. Nel foglio anche il bottone «+ misurazione», che si riprende il fuoco a ogni render, ora non lo fa a fuoco uscito.
    - **`Home` e `Fine` in un campo in modifica facevano scorrere il contenitore.** Nella `data-grid` un `Fine` portava `scrollTop` da 0 a **21.601**: la riga in modifica usciva dalla finestra virtualizzata, veniva smontata col campo, e il fuoco finiva sul `body`, a modifica persa. Nel foglio la pagina scorreva di 103px e il cursore restava all'inizio. `capoDelCampo` li fa a mano (cursore al capo, `Maiusc` estende la selezione), con `preventDefault`; nella `data-grid` non sui campi data, che `Home`/`Fine` li usano per le parti della data.
    Misurato dopo: foglio, clic fuori scrivendo → la cella segnata grigia col valore confermato, fuoco sul `body`, `Tab` rientra su quella cella (nel foglio è il solo fermo della pagina di prova, v. §56.14); `Esc` e `Invio` tengono il fuoco nella cella; axe `color-contrast` 0 a fuoco fuori in chiaro e in scuro. Griglia, clic fuori scrivendo → valore confermato e cella segnata; `Fine` in modifica → `scrollTop` 0, fuoco nel campo.
14. **Tre rilievi di Francesco provando in Safari** (coda di M5.0d; le sette prove della lista di verifica le ha date buone, tranne la seconda).
    - **«Dopo il clic fuori, `Tab` rientra sulla cella» era scritto male.** Misurato in Chromium e in WebKit: dopo un clic fuori il `Tab` riparte dal punto del clic e segue l'ordine della pagina. Nel foglio la cella è il primo fermo e ci arriva subito; nella griglia di `Computo` prima vengono «Colonne», «Aggiungi riga» e le maniglie di ridimensionamento delle intestazioni (una per colonna), poi la cella segnata. Il comportamento è quello giusto — il `Tab` non si dirotta — ma la frase prometteva di più: le due pagine ora dicono che il `Tab` arriva alla griglia dopo i controlli che la precedono ed entra sulla cella segnata.
    - **Aprendo la modifica il testo scendeva di un pixel**, in tutte le colonne della griglia, e nella tendina dell'unità di misura si spostava anche di 8px a destra. Il campo stava direttamente nel `<td>`, centrato in altezza, mentre il testo della cella chiusa sta in cima al suo riquadro (`-m-2 min-h-9 p-2`). Ora il campo sta in `RiquadroModifica`, lo stesso riquadro, e il grilletto della tendina ne copia la misura. Misurato sui pixel del testo, a scala 2, in Chromium e WebKit: vista e modifica coincidono al mezzo pixel su codice, descrizione, U.M., quantità e prezzo (prima: +1px in basso ovunque, +8px a destra sull'U.M.).
    - **L'anello della cella attiva nell'ultima riga era tagliato nell'angolo** dal riquadro arrotondato della tabella (schermata). Sull'ultima riga, prima e ultima colonna, l'anello prende la stessa curva (`rounded-bl-lg`, `rounded-br-lg`): misurato in WebKit, raggio 10px e bordo intero.
    Resta un caso vicino, non segnalato: nel foglio la colonna «Designazione» mostra le misure rientrate e in corsivo (lo decide `mostra` della scena), e il campo in modifica no, quindi lì il testo si sposta di 16px a sinistra aprendo la modifica. **Chiuso in §56.15.**
15. **Nel foglio la cella aperta si legge come la chiusa, per ogni cella modificabile** (Francesco: «il testo deve essere uguale a quello con modifica non abilitata anche a livello di proprietà (corsivo) che posizione. Così per tutte le celle modificabili»). La causa era di forma: lo stile stava dentro `mostra` della scena (`<span className="pl-4 italic">`, `font-semibold`, il «SOMMANO» in una `flex`), e il campo in modifica non poteva saperlo. Ora `CellaScrivibile` dichiara lo stile invece di disegnarlo: `classiTesto` (va sul testo della cella chiusa **e** sul campo), `prefisso` (testo fisso davanti al valore, in tutte e due), `allineamento` della singola cella; `mostra` resta per formattare il valore. Cella chiusa e aperta hanno lo stesso riquadro (`riquadro`: `px-2 py-1`, l'altezza di riga, `justify-end` a destra), e il campo ha `p-0` e le classi del valore; con un prefisso e il valore a destra il campo è `field-sizing-content`, largo quanto il testo. Misurato sui pixel del testo a scala 2, in Chromium e WebKit, su otto celle — designazione della voce (grassetto), della misura (corsivo e rientro), «SOMMANO m²», quattro misure e il prezzo: sette identiche al mezzo pixel, con lo stesso stile calcolato sul campo (`italic/400`, `normal/600`); il prezzo differisce di **mezzo pixel** in orizzontale, perché «28,82 €» in vista è una stringa sola e in modifica sono il campo e il simbolo accanto. Nella `data-grid` le celle non hanno uno stile proprio, e la misura di §56.14 le dà già identiche.
16. **Nella `data-grid` le maniglie delle colonne escono dall'ordine di `Tab`** (Francesco, provato in Chrome e Safari: «non mi interessa passare fra le maniglie delle colonne premendo tab»). Prima, da «Aggiungi riga» alla cella segnata c'erano cinque fermi, uno per maniglia. Ora la griglia passa a `DataTable` `internoGriglia.maniglieFuoriDalTab`, e `ManigliaRidimensiona` ha `tabIndex={-1}`: si trascinano ancora col puntatore. La loro via da tastiera, che non si toglie — la tastiera per il ridimensionamento era un requisito (il «quarto costo» di D17) —, passa dalla cella: **`Alt`+`←`/`→`** restringe o allarga di 16px la colonna della cella attiva, con gli stessi limiti della maniglia (`minSize`, `maxSize`); il motore lo riceve con `registraRidimensiona`, e `<DataGrid>` tiene l'istanza da `onTabellaPronta` (componendo quella della pagina, se c'è). Misurato in Chromium e WebKit: `Tab` da sopra la griglia → «Colonne» → «Aggiungi riga» → la cella segnata; maniglie `tabIndex` -1 su cinque; su «Descrizione», che prende lo spazio che avanza, la cella passa da 620 a 643px con due `Alt`+`→` e a 632 con un `Alt`+`←` (lo scarto dai 16px è la ridistribuzione della larghezza residua, come con la maniglia). In `tassullo-data-table`, fuori dalla griglia, le maniglie restano fermi di `Tab`: lì non c'è una cella attiva da cui comandarle.
17. **Le maniglie di ridimensionamento escono dal `Tab` in ogni tabella** (Francesco: «le maniglie le togliamo ovunque dal ciclo dei tab»). `ManigliaRidimensiona` ha sempre `tabIndex={-1}`, e l'opzione `internoGriglia.maniglieFuoriDalTab` di §56.16 è tolta perché non serve più. La tastiera non si perde — era il «quarto costo» di D17 —: in `tassullo-data-table` `Alt`+`←`/`→` su qualunque controllo dell'intestazione (il bottone che ordina, il grilletto «⋮», la maniglia di riordino) restringe o allarga la colonna di 16px entro `minSize`/`maxSize`; nella `data-grid` resta `Alt`+`←`/`→` dalla cella. Misurato in Chromium e WebKit su `Data Table → Ridimensionabile`: il `Tab` va da un bottone d'ordinamento al successivo senza fermarsi sulle maniglie (tutte e cinque `tabIndex` -1); sulla colonna «Codice», `Alt`+`→` la porta da 224 a 244px e due `Alt`+`←` a 202. Il tasto `Home` della maniglia (torna alla larghezza di partenza) resta solo per chi ci arriva col puntatore.

## 57. Quello che il sito costruito ha mostrato, e le pagine modello (M5.0e, 2026-09-23)

M5.0e ha riscritto le dieci pagine di `Pagine/` e armato `check:storybook`. Il `grep` dei token vietati sul sito costruito (`storybook-static/`) ha trovato **tre fonti di testo visibile che il gate non leggeva**, e due guasti del sito pubblicato. Qui i fatti, verificati in Chromium e WebKit (Playwright dalla cartella temporanea, sullo Storybook costruito servito in HTTP).

1. **La tabella delle prop mostra i JSDoc dei sorgenti, e Storybook li scrive nel JavaScript anche dove la tabella non c'è.** Il plugin `react-docgen` di `@storybook/react-vite` gira su **ogni** `.tsx` del bundle e appende a ogni componente esportato un `__docgenInfo` con la descrizione del componente e di ogni prop. Misurato con react-docgen stesso (stesso risolutore, `FindExportedDefinitionsResolver`): **94** occorrenze vietate in 14 sorgenti, 55 in `data-table.tsx` — 75 nei JSDoc delle prop, 19 nelle descrizioni di componente (anche di componenti che nessuna pagina mostra, come `SelettoreContesto` o `DataTableVirtualizedBody`). **Strada scelta da Francesco: separare.** Il `/** */` resta la frase per chi usa la prop — la stessa che l'editor dell'app mostra al passaggio —, e la nota interna diventa un blocco `//` **sopra** il JSDoc, dove react-docgen non guarda: `getDocblock` prende solo i `CommentBlock` che cominciano con `*`. Le note sono state trasformate in `//` parola per parola, niente di perso.
2. **Il tipo di una prop entra nella tabella col suo testo sorgente, commenti compresi — anche i `//`.** Se una prop ha per tipo un oggetto dichiarato a parte (`utenti: SezioneUtentiAdmin`, `percorso: LivelloPercorso[]`, `motore: MotoreFoglioGruppi`), `tsType.raw` porta il corpo intero del tipo: la nota separata al punto 1 su `RuoloAssegnabile.etichetta` ricompariva così nel bundle di `pagina-admin`. Dentro un tipo annidato la nota va **sopra la dichiarazione del tipo**, fuori dalle graffe. Nella colonna «tipo» il testo resta codice, `/**` compreso: non è markdown non reso.
3. **I commenti dentro l'oggetto di una story si leggono sotto «Show code».** Il plugin CSF pubblica il sorgente di ogni `export const <Nome>` come `parameters.docs.source.originalSource`, e la pagina Docs lo mostra così com'è. Misurato: **18** occorrenze vietate in 8 file, su 110 commenti scritti dentro le story. Riscritti i commenti, lasciato il codice.
4. **Il gate le legge tutte e tre.** `check:storybook` ha ora le fonti (e) — le descrizioni e i tipi che react-docgen estrae da `registry/tassullo/` e `.storybook/prove/` — e (f) — i commenti dentro le story. react-docgen è `devDependency` (8.0.4, la stessa che Storybook usa, deduplicata). **Un guasto preso scrivendolo**: con un importatore che lanciava un errore generico sui pacchetti esterni, react-docgen falliva su ogni file e il gate diceva **0 su tutto** — sembrava pulito. Ora un modulo non risolto lancia con `code: "MODULE_NOT_FOUND"`, che react-docgen salta, e ogni altro errore si fa vedere; l'autotest ha una prova apposta (un sorgente con la nota nel JSDoc di una prop → 3). Sulla versione di partenza il gate conta **204** (110 nelle story + 94 nei sorgenti); a fine sessione 0, in 2,3 secondi.
5. **Il `grep` ingenuo del piano dava falsi positivi sui tracciati SVG.** `M[0-9]\.[0-9]` prende `M3.59 3.59A…` e `M11.5.003h-6…` in `sb-manager` e nelle icone. L'espressione usata: una sigla seguita da una coordinata — spazio, virgola o punto facoltativi, poi una cifra — è un tracciato: `\bM[0-9]+(?:bis|ter)?\.[0-9]+[a-z]?\b(?![ ,.]?-?[0-9])`, con `perl` perché il `grep` di macOS non ha i lookahead. Una sigla vera seguita da un numero dopo la virgola e lo spazio («M2.9, 868 scansioni») resta presa.
6. **`storybook-static/` conteneva `public/` per intero.** `r/` e `fonts/` non venivano da `staticDirs` ma da Vite, che copia la sua `publicDir` (`public/`, la radice del workbench). Su Pages questo pubblicava una **terza copia del registry** (`/r/registry.json`, 200), e in una build locale anche i `.otf` di fonderia di `public/fonts/`, che nel repo non entrano. Tolta con `viteFinal: publicDir: false` in `.storybook/main.ts`; le immagini d'esempio, le sole cose di `public/` che le story usano, arrivano già da `staticDirs`. `tema/` ora serve il solo `inter.css`, l'unico file che il manager legge, invece di tutta la cartella del tema (col marchio e la sua nota di provenienza).
7. **Su Pages il carattere del manager e le immagini d'esempio puntavano alla radice del dominio.** La style guide sta sotto `/tassullo-design-system-v2/`, e `@import url("/tema/inter.css")` in `manager-head.html` e le `src="/esempi/…"` delle story andavano a `tassullo.github.io/tema/…`: **404**, misurato con `curl` (`/tassullo-design-system-v2/tema/inter.css` 200, `/tema/inter.css` 404; lo stesso per `sistema-cappotto.png`). Resi relativi: `tema/inter.css`, `esempi/…`. Valgono in locale e su Pages.
8. **Cosa il `grep` non guarda, e perché.** `tema/` ed `esempi/` sono cartelle di risorse, non pagine: il CSS del carattere, identico byte per byte al file del registry (i suoi commenti di testa sono quelli che riceve chi installa `tema-font`), e le immagini d'esempio col loro `LEGGIMI.md` per chi le mantiene. Nessuna pagina della style guide le mostra come testo. Il resto di `storybook-static/` — `assets/`, `sb-*`, `index.html`, `iframe.html`, `index.json` — è ciò che il browser del visitatore carica, e lì il `grep` dà **0 file**. Una passata con **tutte** le regole del gate sul JavaScript costruito trova solo falsi positivi (date di revisione nei dati, `D6` in un nome di file con hash, `check:` di zod) e la chiave `_nota` di `manager-palette.json`, che è una stringa di codice e non si mostra.
9. **`Pagine/Lista a due facce`, le larghezze.** Con nove colonne alle larghezze dichiarate la tabella è intera da **1160px** di riquadro in su (misura di M4ter.6). In finestra sono **1450px** col guscio aperto (1160 + 256 di colonna + 34 di padding e bordi) e **1242px** col guscio chiuso a icone: su un portatile da 1440 la tabella scorre di una decina di pixel, e chiudendo la colonna è intera. La pagina ora dice solo i 1160px; i due numeri di finestra stanno qui.
10. **La scena `Soglia della pagina` cambia forma anche con l'interruttore Viewport**, se aperta da sola (conferma di §56.6): misurato su `Pagine/Lista`, `Pagine/Prodotti` e `Pagine/Lista a due facce`, in Chromium e WebKit, a finestra 1440 la tabella, a 800 le schede, e col Viewport «Telefono» dal manager le schede. Le pagine lo scrivono come «si vede aprendo la scena da sola e stringendo la finestra, o con l'interruttore Viewport».
11. **`Pagine/Prodotti`: «Elimina» chiedeva conferma e poi offriva l'annullo.** Il testo del dialogo diceva «non si possono recuperare» e subito dopo l'avviso con «Annulla» rimetteva la riga, cioè il contrario della regola scritta nelle pagine di `confirm-dialog` e `toast-con-annullo` («mai tutti e due per la stessa azione»). **Deciso con Francesco: solo la conferma**, perché eliminare un prodotto non si disfa. Tolti dalla scena `toastConAnnullo` e il `<Toaster />`.
12. **I nomi nei dati d'esempio sono inventati**, uno fisso per persona: Stefano Bertolini (`sbertolini@esempio.it`, iniziali SB), Giorgio Pedrotti, Elisa Fontana, Davide Tomasi, Anna Moretti, Nicola Ferrari, Laura Zeni. Il dominio è `esempio.it`, lo stesso che `pagina-login` usava già come segnaposto; «Covi Costruzioni S.r.l.» è diventata «Impresa Esempio S.r.l.». «Mario Rossi» e «Maria Rossi» restano: sono i segnaposto per antonomasia. Decisione di Francesco: anche le persone oltre alle due del piano, e anche il dominio.
13. **`entity-image` mostra l'immagine intera di default** (Francesco, guardando `Primitive/EntityImage → Rapporti`: a `16:9` il sacco perdeva il nome). La prop nuova `adatta`: `"intera"`, il predefinito, dà `object-contain` — l'immagine si scala finché ci sta tutta, e attorno resta la superficie, perché il componente non dipinge un fondo —; `"riempi"` è l'`object-cover` di prima, per le fotografie con uno sfondo proprio, dove una banda vuota si vedrebbe. Scelta fra tre strade proposte; il default va sui soggetti scontornati perché tutta la libreria Tassullo lo è. Misurato in Chromium e WebKit: `Rapporti` tre `contain` (213×160, 213×120, 213×213 su una sorgente 640×640), `Fotografia` un `cover` e un `contain` sulla stessa foto 900×436. Nuova scena `Fotografia`: `test:a11y` passa a **386 story**. `registry/componenti-propri.json` aggiornato nella descrizione.
14. **L'anello del fuoco delle schede della faccia stretta si vedeva come una riga arancione** fra lo stato e il pannello (Francesco, in Safari). Il grilletto disegnava l'anello **fuori** dal bottone (`ring-2`, un `box-shadow`) dentro una `Card` che ritaglia (`overflow-hidden`): restava il solo lato di sotto, sopra il bordo del pannello aperto. Ora è **dentro** il bottone (`ring-inset`), con la curva della card (`rounded-xl`, e `data-[panel-open]:rounded-b-none` a pannello aperto), nelle tre pagine che hanno le schede (`Lista`, `Prodotti`, `Lista a due facce`). Visto in Chromium e WebKit, in chiaro e in scuro: l'anello intero attorno alla parte che si clicca.
15. **Le foto del parco macchine sono macchinari veri**, da Wikimedia Commons (Francesco: «cerca tu immagini di macchinari simili»). Otto fotografie a licenza libera — CC BY-SA, CC0, uso libero —, scaricate ridotte e riportate a 640px sul lato lungo con `sips`, 863 KB in tutto; autori, pagine d'origine e licenze in `public/esempi/LEGGIMI.md`, e un rimando in `README.md` §Licenze, perché fanno eccezione ai diritti riservati. Nelle miniature quadrate prendono `adatta="riempi"`. Le caselle vuote della prima schermata di Francesco **non** erano una pagina rimasta aperta, come avevo scritto: vedi il punto 16.
16. **In WebKit, dentro una cella di tabella, la foto di `entity-image` restava alta quanto il file.** Francesco, in Safari, con le foto nuove: nelle miniature del parco macchine si vedevano cielo e finestre. Misurato: in Chromium l'`<img>` è 48×48, in WebKit **48×640** — il riquadro prende l'altezza da `aspect-ratio`, e WebKit non risolve su quell'altezza l'`height: 100%` (`size-full`) dei figli quando il riquadro sta in una cella di tabella; `overflow-hidden` mostrava così la sola striscia in cima. Nella scena di `Primitive/EntityImage`, fuori da una tabella, WebKit era giusto, ed è lì che l'avevo misurato. Era anche la causa delle **caselle vuote** della sua prima schermata: la striscia in cima dei render scontornati è trasparente. Io l'avevo attribuita a una pagina rimasta aperta, misurando in Chromium soltanto: sbagliato, e la lezione è la solita — una prova in un motore solo non dice niente sull'altro. Correzione dentro il componente: l'`Avatar` interno è `absolute inset-0` invece di `size-full`, e un figlio assoluto ha l'altezza del riquadro in ogni motore. Misurato dopo, su dieci scene che usano `entity-image` (le sette della primitiva, due di `Lista a due facce`, `Scelta da catalogo`): **47 riquadri, foto o segnaposto della stessa misura del riquadro, in Chromium e in WebKit**.

## 58. `shadcn add` toglie i commenti di testa, e il testo che arriva a chi installa (M5.1a, 2026-09-23)

**La misura.** Installando con la CLI del lockfile (`shadcn` 4.21.0) in un'app Vite di prova, `rsc: false`:

| file | commenti di testa (prima della prima istruzione o regola) | commenti nel corpo |
|---|---|---|
| `.ts`, `.tsx` — `registry:ui`, `registry:lib`, `registry:hook`, `registry:component` | **tolti, tutti** | arrivano |
| `.css` `registry:theme` | **tolti, tutti** | arrivano |
| `.css` / `.txt` `registry:file` | arrivano | arrivano |

Provato su un item finto con due commenti di testa (`/* */` e `/** */`), due `//`, un commento nel corpo e uno in coda, e sugli item veri `tema` e `stepper`: in `tassullo-theme.css` spariscono 40 righe, cioè le due teste intere; in `stepper.tsx` sparisce l'intestazione SPDX di ReUI. Non lo fa `shadcn build` — l'artefatto in `public/r/` le ha — ma `add`.

**Rettifica a §11.** Là si era misurato «379 righe in casa, 357 nell'app» e se ne era dedotto che cadesse il *primo* commento. Il blocco pensato per viaggiare — come si installa, la palette di `shadcn init` che vince, le due trappole di `--primary` — **non arrivava**. Lo stesso per `inter.css` e `tassullo-logo.css`. Rimedio: le istruzioni stanno ora **dentro la prima regola** (`:root, .light {`, la prima `@font-face`, `@layer components {`), dove un commento arriva; in testa restano le sole note di repo. Verificato reinstallando: le tre arrivano, le note di repo no.

**Il gate che ne viene: `check:spedito`** (il decimo). Legge l'artefatto `public/r/` e controlla, con le regole di `check:storybook` — condivise in `scripts/note-interne.ts` —, `title`, `description` e `docs` di ogni item e il testo di ogni file spedito **tolte le teste che la CLI toglie**: commenti, testo JSX, stringhe. Le teste restano note per chi lavora nel repo. La premessa si rimisura **a ogni giro**: il gate installa un item finto con la CLI del lockfile in una cartella temporanea (circa un secondo) e fallisce se le teste cominciano ad arrivare — allora si leggono anche quelle — o se smettono di arrivare quelle dei `registry:file`. `baseColor: ""` nel `components.json` di prova serve a non toccare la rete: con un colore di base la CLI scarica `ui.shadcn.com/r/colors/<colore>.json` (provato con un proxy morto).

Scelta di Francesco fra le due strade: il gate guarda **solo ciò che arriva**, non tutto il testo del file. Per l'app le due sono identiche — la testa non arriva comunque —; cambia solo per chi lavora qui, dove le sigle nelle teste servono. In compenso, in M5.1b/c si verifica blocco per blocco che ciò che serve a **usare** un componente stia nel campo `docs` (che la CLI stampa a fine installazione) e non solo nella testa.

**L'intestazione MIT dei file ReUI** non arriva nell'app. Arriva però `tassullo-reui-MIT.txt` (`registry:file`), col testo della licenza e l'avviso di copyright: la condizione della MIT resta soddisfatta dal file che accompagna i sorgenti.

**Un'ottava regola**, comune ai due gate: «la regola 3», «regola 4bis, gradino 2» rimandano al `CLAUDE.md` del repo, che fuori non esiste. Si scrive la regola, non il suo numero.

**Le dipendenze.** `check:riferimenti` controlla ora anche gli **import** di ogni file spedito: un pacchetto npm dev'essere fra le `dependencies` dell'item o di un item della chiusura dei suoi `registryDependencies` — la chiusura è ciò che il tentativo di M4ter.10 non guardava, e da cui veniva il suo falso positivo —; un modulo del registry (`@/…` o relativo) deve appartenere a un item della chiusura. `react` e `react-dom` non si dichiarano. Gli import si leggono con `ts.preProcessFile`. Due difetti veri alla prima passata: `tassullo-pagina-errore` importava `lib/toni` senza `@tassullo/toni`, e `tassullo-data-table-filtro-data` importava `./data-table-filtro-sfaccettato` — a runtime, non solo i tipi — senza dichiararlo. In un'app, tutti e due: `add` riesce, la compilazione no.

**Rettifica di M5.1b: i commenti JSX.** Il gate non leggeva i `{/* … */}`: un'espressione JSX vuota non ha nodi, e il commento fra le due graffe non sta davanti a nessuno, quindi la lettura dei commenti «davanti a ogni nodo» lo saltava. Arrivano all'app come ogni altro commento nel corpo. Corretto leggendo dalla graffa aperta (e dopo l'espressione, se c'è), con una prova in più nell'autotest; senza la correzione l'autotest esce con 1. Alla prima passata: 24 note in più, di cui 13 in sei file di M5.1c (tetti alzati al conto vero), 9 nella famiglia della tabella e 2 in file che l'elenco dava per puliti (`ui/entity-image.tsx`, `pages/pagina-scheda.tsx`).

## 59. La Viewport nella pagina Docs: un riquadro che è una finestra (2026-09-24)

**Il difetto.** Nella pagina Docs le scene rendono dentro la pagina, e la finestra che vedono è quella della pagina, larga quanto lo schermo. Una media query, `useIsMobile` o `useSoglia` scelgono quindi la forma della scrivania anche con il telefono scelto nella barra o dichiarato dalla scena: il selettore Viewport ridimensiona l'iframe solo nella vista della scena da sola, e la pagina Docs lo ignora. Visto da Francesco su `Blocchi/App shell → Telefono`, che in Docs mostrava la colonna, e su `Blocchi/Foglio a gruppi` con la Viewport a 375. È la stessa famiglia di §46, sul lato della documentazione invece che del gate.

**Il rimedio: `withFinestraDocs`** (`.storybook/prove/finestra.tsx`), l'ultimo decoratore del `preview`. Solo con `viewMode === 'docs'`, legge il global `viewport` — della barra, o quello che la scena dichiara coi propri `globals` — e se la misura è più stretta della scrivania (1440) sostituisce la scena con un `<iframe>` di `iframe.html?id=<scena>&viewMode=story`, largo quanto la misura. Per la scena interna quella è la finestra vera: misurato, `innerWidth` 375 in tutte le pagine toccate. Il bordo sta dentro la larghezza dell'elemento, quindi l'iframe è largo due pixel in più (prima misura: 373). Modalità, densità e superficie passano nell'indirizzo. La misura si legge dalle `options` del `viewport` o, se scritta a mano, da `larghezza-altezza` (`375-413`).

**L'altezza.** Un guscio (`layout: 'fullscreen'`) e una scena con un popup (`play`) tengono l'altezza del telefono: il guscio riempie lo schermo, e il popup sta in un portale a posizione fissa, fuori dal corpo della pagina (misurato: il cassetto dava un riquadro alto 98px). Le altre scene prendono l'altezza del **corpo** della pagina interna, osservato con un `ResizeObserver`: non del documento, la cui altezza non scende mai sotto quella della finestra (misurato: tutte a 814).

**Le scene che mostrano la forma del telefono lo dichiarano** con `globals: { viewport: { value: 'telefono' } }`: `App shell → Telefono`, `Sidebar → Telefono`, `Foglio a gruppi → Due facce`, `Lista → Faccia stretta`, `Lista a due facce → Faccia stretta` (che prima simulava il telefono con un riquadro da 360px), `Prodotti → Faccia stretta`, `Dashboard → Attività, faccia stretta`, `Dialogo adattivo → Cassetto`. Le ultime quattro fissano la forma con una prop (`faccia`, `forma`): in Docs erano giuste nella forma, ma alla larghezza della pagina.

**Il gate non cambia.** `test:a11y` e `misura:bersagli` aprono le scene per URL, fuori dalla pagina Docs, dove il decoratore non fa niente; e lì, come dice §46, il global `viewport` non cambia la finestra.

## 60. Agganciare un'app nuova: cosa la prova da zero ha accertato (M5.2 + M5.3, 2026-09-24)

`docs/INTEGRAZIONE.md` è stato collaudato seguendolo e basta, da una cartella vuota, con la scorciatoia `tassullo/tassullo-design-system-v2/<item>` su `main` e la CLI `shadcn@latest` (4.21.0). Quattro fatti nuovi, che il documento ora dice e che vanno ricordati alla prossima versione della CLI.

- **`init` scrive già `"registries": {}`** in fondo a `components.json`. «Aggiungere il campo» produrrebbe una chiave doppia: il registry `@tassullo` si scrive **dentro** quel campo.
- **`add` di un item `registry:theme` chiede conferma** («You are about to install a new theme… Continue? y/N»), anche su un'app appena nata. `< /dev/null` lo fa terminare senza installare e senza errore: in uno script serve `yes y |`. Il secondo `add` che porta il tema come dipendenza non chiede niente, perché i file sono identici.
- **La palette di partenza da togliere è di quattro pezzi, non di due.** Il `docs` di `tema` (e il commento nella prima regola di `tassullo-theme.css`) diceva «il blocco `:root`/`.dark`, e le righe `--color-*` di `@theme inline`»: ma quell'`@theme inline` dichiara anche `--font-sans: 'Geist Variable'`, e sta dopo gli `@import` del tema, quindi seguendo alla lettera il carattere resterebbe Geist. Controllato che **ogni** variabile dell'`@theme inline` di `init` sia ridichiarata dal tema: nessuna manca, il blocco si toglie intero. Corretti il `docs` e lo script che genera il tema.
- **`vite.config.ts` usa `import.meta.dirname`, non `__dirname`.** Vite 8 compila la configurazione con `__dirname`, ma avvisa che il caricatore nativo, destinato a diventare il predefinito, non lo supporta. `import.meta.dirname` passa `tsc -b` coi tipi di Node del template.

**Il pin di versione funziona con la scorciatoia**: `…/button#<sha>` installa quella versione, un'etichetta che non esiste fallisce. Il pin va scritto in **due** posti allineati — il `#` nell'`add` e il ramo nell'URL di `components.json` —, perché il primo vale solo per l'item chiesto per nome e le dipendenze passano dal secondo. Il tag `v2.0.0` non esiste ancora (M5.6): il documento dice come si fissa e usa `main`.

**La ricetta dell'identità diversa è provata**, non solo scritta: ridefinendo `--primary` e `--sidebar-primary` in `:root` e `.dark` dopo gli `@import`, il bottone primario prende il colore nuovo in chiaro, in scuro e in touch.

## 61. Perché il v2 è fatto così: le cinque scelte che un'app eredita (M5.4, 2026-09-24)

Sintesi, non accertamento nuovo: le ragioni sono già scritte, sparse fra il piano e questo file, e qui si raccolgono con i rimandi. Serve a chi arriva da un'app e si chiede perché le regole del suo `CLAUDE.md` (il blocco di `docs/INTEGRAZIONE.md`, «Regole da inserire…») sono quelle.

**Perché non un pacchetto npm.** Il v1 era un pacchetto (`@tassullo/theme`, installato da GitHub con npm) e distribuiva **classi**, non componenti: ogni app riscriveva la logica di un dialogo, di una tabella ordinabile, di un select accessibile, e l'accessibilità non la garantiva nessuno (`PIANO.md` §0, i due limiti strutturali). shadcn è un **sistema di distribuzione di codice sorgente**: la CLI copia i file nell'app, che vede il codice che esegue. E combacia col vincolo che il v1 aveva già: **repo GitHub = registry**, senza server, senza pubblicazione su npm, senza token nelle CI — possibile perché il repo è pubblico (D4, `PIANO.md` §4) —, con la versione fissata da un'etichetta git. Il prezzo è che un componente copiato **non si aggiorna da solo**: è la ragione della regola «si ri-stilano solo le stringhe di classi» e del gate di aggiornabilità (`CLAUDE.md` 4bis, §19 e §23 qui), e, dal lato dell'app, della regola «non si modifica in casa» — l'aggiornamento è un `add --overwrite`, che riscrive senza chiedere niente, salvo la conferma del tema quando lo si chiede per nome (misurato in M5.4: quattro file modificati a mano — una primitiva, un blocco, la pagina, il tema — tornano all'originale reinstallando la sola pagina).

**Perché Base UI.** shadcn offre ogni primitiva in tre implementazioni parallele — Base UI, React Aria, Radix —, e mischiarle vorrebbe dire tre modelli di fuoco e tre insiemi di difetti nella stessa libreria. Base UI è la direzione di shadcn stesso ed è fatta dagli autori di Radix; React Aria è superiore su accessibilità e lingue ma più verbosa su ogni componente (D9, `PIANO.md` §0bis). La scelta **non è disciplina da ricordare**: è il campo `"style": "base-nova"` di `components.json`, scritto da `init --base base` e letto da ogni `add` (§1). Per questo la regola dell'app è una sola riga: quel campo non si cambia.

**Perché `primary` ≠ `accent`.** È la convenzione di shadcn, e la si segue per funzione e non per nome: `--primary` è il colore dell'azione principale, `--accent` il fondo tenue dell'hover nei menu. Nel v1 `--color-accent` **era** il brand, e tradurre il nome invece della funzione tingerebbe d'arancio metà degli hover (`PIANO.md` §2bis, «Le due trappole»). Con la stessa logica l'arancio **non si usa per il testo** — `text-primary` sul chiaro fa 1.79:1 —, e c'è un token a parte, `--accent-ink`, che coincide con `--primary` sullo scuro ed è leggibile in entrambe le modalità; e `--destructive` è un colore da fondo, con il testo d'errore affidato alla variante dei componenti (`CLAUDE.md`, §Le due trappole).

**Perché oklch.** Anzitutto perché è la forma dei token di shadcn con Tailwind v4 (`PIANO.md` §0bis): stare fuori dalla convenzione vorrebbe dire convertire a ogni aggiornamento. Ma rende anche, in pratica, due cose che in esadecimale non si fanno. La luminosità `L` di oklch è **percettiva**, quindi una correzione di contrasto è prevedibile e piccola: le tre coppie sotto soglia di M1.1 sono passate abbassando `L` di **0,006**, a occhio invisibile (`PIANO.md` §2bis, «Cinque rilievi»); e un colore mancante si **deriva** invece di inventarlo — `--info-border` è la media della banda dei bordi tenui alla tinta di `--info-subtle`, ricalcolata a ogni esecuzione (`PIANO.md` §2bis). La conversione non si fa a mano: la palette sta in esadecimale in una sola costante di `scripts/hex-to-oklch.ts`, il CSS del tema è il suo output e porta l'esadecimale in commento accanto a ogni valore, e lo stesso script è il gate di contrasto. Due costi, già noti: il browser restituisce i colori risolti in oklch, e una misura di contrasto va fatta risolvere al motore di resa (`CLAUDE.md`, «Due avvertenze di strumento»); e dove uno strumento non accetta oklch — il tema della cornice di Storybook — gli esadecimali sono generati, mai scritti (§53).

**Perché Inter viaggia dentro il tema, in data URI.** Inter e non Replica perché Replica non ha i pesi 500 e 600, e quattro gradini scritti ne renderebbero due (§14). Dentro il registry perché la licenza OFL lo permette e perché servirlo da Google manderebbe l'indirizzo di ogni visitatore a un terzo (§15, che chiude D3). In **data URI** perché il registry trasporta solo testo: un `.woff2` dichiarato come file arriva corrotto senza nessun errore, mentre in base64 arriva identico byte per byte, e un solo `add @tassullo/tema` porta tema, carattere e licenza (§15). Il tema stesso viaggia **come file intero** e non come variabili, perché `cssVars.theme` scriverebbe in `@theme inline` e spegnerebbe la densità (§11).

## 62. I codici in tabella stanno nel colore del testo, e `--accent-ink` si scurisce per la riga selezionata (2026-09-24)

**Decisa da Francesco**, guardando quattro varianti rese sulla stessa `DataTable`, in chiaro e in scuro, con una riga selezionata.

### I codici in tabella

La regola scritta fino a qui (§48, `Tema/Cifre` §3, il blocco per il `CLAUDE.md` delle app) diceva: codici in `text-sm text-muted-foreground`, perché «un identificativo non deve pesare quanto la voce che identifica». Le tabelle del design system però non la seguivano: in `Blocchi/Data Table`, `Pagine/Lista` e `Pagine/Prodotti` il codice era nel colore del testo, oppure un collegamento. Lo ha fatto notare la terza rilettura del blocco di M5.4. Le varianti messe a confronto:

| | codice della riga | codici secondari (BC) |
|---|---|---|
| **A** | colore del testo | colore del testo |
| B | tenue | tenue |
| C | colore del testo | tenue |
| D | collegamento | tenue |

**Scelta: A.** Se la riga apre una pagina, il collegamento sta su **una** colonna, il codice o il nome secondo la pagina, come `Button variant="link"` col `render` del collegamento. Sono le due forme che `Pagine/Lista` e `Pagine/Prodotti` avevano già. Fuori dalle tabelle la regola di §48 resta: un codice accanto a un nome prende `text-sm text-muted-foreground`. La ragione pratica di A: in un elenco il codice è spesso proprio la colonna che si cerca a occhio, e in grigio si trova peggio. Il grigio tenue su una riga selezionata stava a **4,55:1**, sulla soglia.

Cambiati: il blocco in `docs/INTEGRAZIONE.md`, la regola nella story di `Blocchi/Data Table`, `Tema/Cifre` §3 (tabella, testo e sorgente d'esempio), `CLAUDE.md`. Nessun componente.

### Il difetto trovato preparando gli esempi

Il collegamento (`text-accent-ink`) su una riga **selezionata** in chiaro faceva **4,30:1**: `--accent-ink` #B25105 su `--muted` #ECEAE8, lo sfondo che `ui/table.tsx` dà a `data-[state=selected]`. Era **latente**: le pagine modello col collegamento (`Pagine/Lista`, `Pagine/Prodotti`) non hanno la selezione, e la story con la selezione (`Blocchi/Data Table`) non ha collegamenti. Sarebbe comparso nella prima tabella di un'app che mette insieme le due cose, che è una combinazione normale. Nessun gate lo vedeva: `check:contrast` non aveva la coppia `muted`/`accent-ink`, e `test:a11y` apre le scene senza selezionare righe. Il passaggio del mouse (`bg-muted/50`) invece passava, a 4,67:1.

Le strade misurate:

| strada | riga selezionata | selezione contro card |
|---|---|---|
| oggi | 4,30:1 ✗ | 1,18 |
| **1. `--accent-ink` a #AD4C00 (L −0,015)** | **4,59:1** | 1,18 |
| 2. selezione su `primary-subtle` | 4,57:1 | 1,11 |
| 3. selezione su `muted` al 60% | 4,61:1 | 1,10, quasi uguale all'hover (50%) |

**Scelta: 1.** Ripara la coppia di token dovunque l'arancio stia sul grigio, non solo nelle tabelle, e non cambia l'aspetto di nessun componente. È la stessa mossa di M1.1, dove le tre coppie sotto soglia erano passate con una riduzione di `L` di 0,006. La coppia entra in `check:contrast` («link su riga selezionata»), che passa a **25 coppie per modalità, 50 in tutto**. Effetto sulle altre coppie: `primary-subtle` 4,57 → 4,89, `background` 4,77 → 5,09, `card` 5,07 → 5,42. In scuro `--accent-ink` non cambia (#F4AC3D, 7,79:1 sulla riga selezionata).

## 63. Il canale per proporre una modifica: una issue col modulo «Proposta» (2026-09-24)

**Decisa da Francesco.** La regola «se manca qualcosa si propone al design system, mai "per ora" nell'app» non diceva **dove** si propone, e col v1 questo è costato: in Anagrafe un campo con un `<datalist>` nativo apre la tendina nel posto sbagliato; il diario dice che un vero combobox «andrebbe prima proposto al repo condiviso», e lì si ferma. La proposta non è mai partita, e il difetto è ancora lì. Il buco l'ha trovato la prima rilettura del blocco di M5.4.

- **Dove**: una issue su `tassullo/tassullo-design-system-v2`, col modulo `.github/ISSUE_TEMPLATE/proposta.yml`: app, cosa manca (cinque voci, compreso «un errore del design system»), cosa serve per funzione, cosa si è provato, cosa fa l'app nel frattempo, esempi facoltativi, due caselle obbligatorie. Etichetta `proposta`, creata su GitHub lo stesso giorno. Le issue libere sono spente (`config.yml`). Perché una issue: chi lavora sull'app, persona o sessione, la apre da sé (`gh issue create`); resta scritta con un numero da citare nel codice; una sessione sul design system la trova da sola. Una richiesta in chat non lascia traccia, ed è così che è andata col `<datalist>`.
- **Il prezzo**: il repository è pubblico (D4), quindi anche le issue. Il modulo lo dice in testa e fa spuntare «la proposta non contiene dati veri»: si descrive il bisogno, non la pagina.
- **Nel frattempo** l'app usa il componente più vicino così com'è, con `// in attesa di tassullo-design-system-v2#<n>`. «Mai per ora» non vuol dire che l'app si ferma: vuol dire niente versioni fatte in casa.
- **Chi risponde**: le proposte le valuta Francesco. Accettata, diventa una riga in `CHECKLIST.md` e si chiude con la PR che la realizza; respinta, si chiude con la ragione scritta.
- **Perché nessuno debba ricordarsene**: `sync.sh`, che parte a ogni inizio sessione, elenca le proposte aperte (o dice che non ce ne sono).

Il modulo è stato mostrato a Francesco prima di unirlo, ricostruito dal file YAML: GitHub rende i moduli solo dal ramo principale.

## 64. v1 e v2 nella stessa app: convivono i nomi, non la resa. Strada D (M5.5a, 2026-09-24)

**Scelta da Francesco**, guardando le quattro strade rese e affiancate. Rettifica `PIANO.md` M5.5, che dava per dimostrato che «i due temi convivono senza collisioni di nomi» perché il v1 usa `--color-*` e il v2 `--primary`/`--background`: il ragionamento guardava i token del v2, non quelli **del tema di Tailwind**, che hanno gli stessi prefissi del v1.

**Il banco.** Un clone locale di Anagrafe, scollegato da GitHub. Tailwind e il tema v2 aggiunti seguendo `docs/INTEGRAZIONE.md` senza togliere il v1. Chromium di Playwright da una cartella temporanea, 1440×900, in chiaro. Per ogni elemento della pagina, gli stili calcolati (colori risolti dal motore di resa) confrontati con la pagina di oggi, elemento per elemento: **1.454 elementi** senza backend (18 rotte, 6 finestre modali aperte, il login) e, dopo la scelta e su richiesta di Francesco, **3.112 elementi** con risposte dell'API inventate e intercettate nel browser di prova (22 scene: liste con righe, badge, tab, schede di dettaglio, il dettaglio di un change set, l'amministrazione). Dall'altra parte, una pagina v2 di prova dentro Anagrafe, 20 sonde confrontate con la stessa pagina in un'app col solo v2.

**Tre fatti accertati.**

1. **Venti nomi li dichiarano tutti e due**: `--color-accent`, `--color-accent-ink`, `--color-border`, `--color-border-strong`, `--color-sidebar-border`, `--color-success`, `--color-success-border`, `--font-mono`, `--radius-sm/md/lg`, `--shadow-sm/md/lg/modal`, `--text-xs/sm/base/lg/xl`. Tailwind emette solo quelli che qualcosa usa, **diciassette** con le primitive installate per la prova (non `--color-accent-ink`, `--color-border-strong`, `--color-success`): il conto cresce coi componenti installati. Li emette nel livello `theme`, il v1 fuori da ogni livello, quindi **vince il v1**. Per i colori è la cosa giusta: in v2 `--color-accent` è il grigio dell'hover, e se vincesse il v2 i bottoni del v1 diventerebbero grigi. I colori, i raggi e le ombre del v2 non ne soffrono, perché stanno in `@theme inline` e le utility ne portano il valore già risolto. **La scala dei testi sì**: sta in un `@theme` semplice (§30, per la densità), quindi `text-sm` legge `--text-sm` e trova i 12px del v1 invece dei 13. Un diciottesimo nome entra per un'altra porta: le pagine di Anagrafe scrivono `var(--color-overlay, rgba(0,0,0,.4))`, un nome che il v1 non definisce e il v2 sì, e il ripiego smette di valere (lo sfondo delle modali v1 passa da nero 40% a #141414 45%, in tutte le strade).
2. **L'azzeramento di Tailwind cambia tutte le pagine v1.** Il v1 contava sui valori del browser: interlinea `normal`, titoli in grassetto, margini dei paragrafi. Seguendo `INTEGRAZIONE.md` si spostano **976 elementi su 1.454**: interlinea 1,5 dappertutto, i titoli perdono il grassetto, paragrafi e avvisi perdono i margini. Invece sfondo, colore e carattere del `<body>`, che il piano temeva, **non cambiano**: le regole del v1 sono fuori dai livelli e battono `@layer base`.
3. **Il v1 guasta anche il v2.** Nella stessa pagina v2 dentro Anagrafe, **0 sonde su 20** sono uguali al riferimento: niente Inter (il `<body>` del v1 impone il suo carattere), testi 1px più piccoli (punto 1), e il link perde l'arancio perché `a { color: inherit }` del v1, fuori dai livelli, batte le utility. **Senza azzeramento è peggio**: Arial su bottoni e campi, link sottolineati, margini. I componenti v2 contano sull'azzeramento.

**Le strade misurate.**

| | pagine v1 | pagina v2 dentro Anagrafe | costo |
|---|---|---|---|
| A · come `INTEGRAZIONE.md` | 976 elementi spostati su 1.454 | 0 sonde su 20 uguali | niente |
| B · Tailwind senza azzeramento | 0 spostati | 0 su 20, e peggio di A | tre righe |
| C · azzeramento fuori dalle zone v1 | **0 spostati** | 18 su 20: i menu nel portale restano col carattere e la scala del v1 | una ventina di righe nel CSS globale, tre attributi su ogni pagina migrata |
| **D · C + Inter e scala v2 su tutto il documento** | 971 spostati, **solo carattere e corpo**: Inter, testi +1px; colori, raggi, spazi, margini invariati | **20 su 20** uguali, menu compresi | come C, due attributi in `index.html`, **un** attributo per pagina migrata |

**La ricetta D**, nel CSS globale dell'app, senza togliere niente del v1:

- l'ordine dei livelli per primo, `@layer theme, base, v1, components, utilities;`, e Tailwind importato a pezzi: `theme.css` nel livello `theme`, `utilities.css` in `utilities`, **l'azzeramento dentro `@scope`**: `@scope (:root) to (<zone v1>) { @import "tailwindcss/preflight.css"; * { @apply border-border outline-ring/50; } }`. Tailwind accetta l'`@import` lì dentro e lo espande: l'azzeramento **non si copia**. Le zone v1 di Anagrafe sono la colonna, ogni figlio del contenuto che non porta `data-v2`, il login e la schermata d'attesa. La base v2 (`* { border-border }`) sta nello **stesso** `@scope`, perché a parità di livello una regola con `@scope` vince su una senza (la prossimità viene prima dell'ordine), e fuori il colore dei bordi v2 perdeva contro l'azzeramento;
- le regole di `<html>` dell'azzeramento **fuori** dallo `@scope`, perché lì dentro non lo raggiungono (un selettore dentro `@scope` è un discendente della radice, e `html` non è discendente di sé stesso): interlinea 1,5, `tab-size`, `text-size-adjust`, `font-sans`;
- le regole del v1 dell'app dentro `@layer v1`: sopra l'azzeramento, sotto le utility, così `a { color: inherit }` non batte più `text-accent-ink`; e `line-height: normal` sulle zone v1, che altrimenti ereditano l'1,5 di `<html>`;
- il tema del v1 (`@tassullo/theme/theme.css`) resta **fuori dai livelli**: deve continuare a vincere sui colori;
- in `index.html`, `<html data-density="normale">` e `<body class="font-sans">`. Il primo usa il blocco della densità che il tema ha già (§6): ridichiara la scala dei testi e vince sul `:root` del v1 perché viene dopo, a parità di peso. Tocca **solo** `--spacing` e `--text-*`, non i colori. Il secondo batte il carattere del `<body>` del v1 perché le utility stanno sopra `v1`;
- ogni pagina migrata porta **`data-v2`** sulla radice, e basta: provato che `data-density` e `font-sans` sulla pagina, necessari in C, in D sono superflui (20 sonde su 20 anche senza).

**La verifica con i dati finti**, nella strada D contro le pagine di oggi: su 3.112 elementi cambiano **solo** il carattere (2.853, Inter) e il corpo (1.910, +1px); l'interlinea cambia su `<html>`, `<body>` e i contenitori sopra le zone v1 (110), e 12 margini la seguono perché sono in `em` o `auto`. Nessun colore, grassetto, bordo, spaziatura o riempimento. Nella strada A, per confronto, si spostano 2.592 elementi e cambiano anche colori (73), grassetti (62), margini e spaziature dei campi.

**Perché D e non C**: C lascia le pagine v1 identiche, ma menu, tendine e dialoghi v2 si aprono in un portale in fondo al `<body>`, fuori dalla pagina migrata, e lì il carattere e la scala sono quelli del v1: 12px e niente Inter per tutto il tempo della transizione. D paga subito il prezzo sulle pagine v1, Inter e un pixel in più sui cinque gradini `xs`…`xl` (`--text-md` 13px e `--text-title` 26px, che il v2 non ha, restano), ed è la stessa direzione in cui andranno comunque.

**Da sapere**: il v1 di Anagrafe dichiara `Replicall` in testa alla pila, ma il carattere non è installato né distribuito, quindi oggi le pagine rendono nel carattere di sistema (San Francisco sul Mac, Segoe UI su Windows); D le porta a Inter. `@scope` vuole Chrome 118, Safari 17.4, Firefox 128. Il limite `to (…)` nomina classi dell'app: la ricetta è di **guida**, non un item del registry, e va scritta in `GUIDA-MIGRAZIONE.md` (M5.5b) con la regola per trovare le zone v1 di un'app qualunque.

**Seguito, lo stesso giorno: su Anagrafe v1 e v2 non convivono.** Deciso da Francesco dopo aver letto la misura. Il passaggio al v2 si fa **tutto su un ramo**: le pagine si riscrivono sul v2, il v1 (`@tassullo/theme`, le classi ricopiate nel CSS globale, i CSS di pagina) si toglie nello stesso lavoro, e in produzione arriva solo l'app finita, perché ogni push su `main` di Anagrafe va in produzione. Durante il passaggio sul repository di Anagrafe lavora **solo Francesco**, quindi un ramo lungo non si incrocia col lavoro di altri. La ricetta D resta scritta qui come misura e come ragione della scelta: far convivere i due temi costa una ventina di righe di CSS con `@scope` e livelli, e cambia comunque carattere e corpo di tutte le pagine v1. Cade per Anagrafe la migrazione incrementale che `PIANO.md` M5.5 dava come impianto della guida («ogni pagina migrata è un commit isolato», «ci si può fermare a metà»): la guida di M5.5b si scrive per il passaggio in un colpo solo. Per Studio e Officina la scelta si rifarà quando toccherà a loro.

## 65. Il passo 0 su un'app esistente: due file, e la CLI che fa più di quel che dice (M5.5b, 2026-09-24)

Provato su un clone di Anagrafe (frontend in `frontend/`, backend Python nella radice), con la CLI `shadcn@latest` 4.21.0. Tre fatti, tutti con una conseguenza su `docs/GUIDA-MIGRAZIONE.md`.

- **`npx shadcn@latest mcp init --client claude` non scrive solo `.mcp.json`**: aggiunge `shadcn` alle `devDependencies`. Nella radice di Anagrafe, che non ha un `package.json`, ne ha creato uno, con `package-lock.json` e 73 MB di `node_modules`. In un'app nuova non si nota, perché `init` ha già messo `shadcn` fra le dipendenze; in un'app esistente il passo 0 non sarebbe più «due file». **`.mcp.json` si scrive a mano.**
- **`shadcn mcp --cwd <cartella>` non ha effetto.** L'opzione è dichiarata, ma gli strumenti del server leggono `process.cwd()` (verificato nel sorgente della CLI): con `--cwd frontend`, `-c ./frontend` o il percorso assoluto, il registry `@tassullo` risulta «Unknown». Se il frontend sta in una sottocartella, il server va fatto **partire** da lì. Due lanciatori provati, entrambi funzionanti: `sh -c "cd frontend && exec npx shadcn@latest mcp"` e uno in Node (`process.chdir('frontend')` poi `spawn('npx', …, { shell: true })`). La guida porta quello in Node, perché non dipende da una shell POSIX e va quindi anche su Windows.
- **`shadcn init` davanti a un `components.json` esistente fa due domande, anche con `--yes`**: se sovrascriverlo, e se reinstallare i componenti. Con «no» alla prima esce con errore; con «sì» e nessuna risposta alla seconda esce con **codice 0 senza aver fatto niente**, lo stesso genere di difetto muto della conferma del tema (§60). Il `components.json` del passo 0 va quindi **cancellato prima di `init`**, e il registry si rimette come nel passo 4 di `docs/INTEGRAZIONE.md`.

**La prova.** Nel clone, `frontend/components.json` (lo stesso che userà la migrazione, registry compreso) e `.mcp.json` col lanciatore: `git status` mostra solo i due file nuovi. Interrogato il server su stdio, come un client, elenca `@shadcn` e `@tassullo`, trova 82 voci per «lista» e legge `tassullo-confirm-dialog`. Poi da una sessione vera di Claude Code (`claude -p` nella radice del clone, col solo `.mcp.json`): trova `tassullo-confirm-dialog`, `alert-dialog` e `tassullo-toast-con-annullo` cercando «conferma», e ne legge la descrizione. Nessun file di codice o di stile cambiato.

## 66. Il controllo per le app: si scrive qui, e le app lo installano (M5.7, 2026-09-24)

**Deciso da Francesco.** Col v1 le app avevano una regola scritta («solo variabili») e un linter che la faceva rispettare; col v2 avevano solo le regole, e nessuna verifica automatica. Il controllo **si scrive nel design system** e le app lo installano come ogni altro item: scritto da ciascuna app, sarebbe una copia che diverge, cioè esattamente ciò che la regola permanente vieta.

**Cos'è.** L'item `tassullo-controllo` porta un file solo, `scripts/tassullo-controllo.mjs`, senza dipendenze (Node 22 e la rete). La CI dell'app lo lancia a ogni push. Tre controlli:
1. **I file del design system sono intatti.** Il confronto con la versione di `components.json` lo fa **la CLI di shadcn** (`add … --dry-run`, poi `--diff` sui file che risultano da riscrivere), non un confronto nostro: la CLI trasforma i file installando (import, testa, `"use client"`), e rifarlo per conto nostro sarebbe una seconda implementazione che diverge alla prima versione nuova. È la stessa lezione di `check:registry-build`. Due conseguenze, entrambe misurate: la CLI esce con 0 anche quando i file differiscono, quindi si legge il testo; e un file da cui la CLI toglierebbe solo `"use client"` risulta «da riscrivere» senza esserlo, quindi quelle righe non contano.
2. **Nelle cartelle del design system stanno solo i suoi file.** In `ui/`, `blocks/` e `pages/` un file che non viene da `@tassullo` è un errore: una primitiva scritta in casa, o un componente installato da shadcn senza `@tassullo/`. Se quel componente Tassullo lo ha già, il caso lo prende il punto 1, perché il file differisce dal nostro; se non lo ha, lo prende questo. Un componente preso da shadcn identico al nostro (oggi `progress`, mai ri-stilato) non è un errore: è lo stesso file.
3. **Le regole di stile del blocco per il `CLAUDE.md`**, sul codice scritto dall'app: dieci regole, da valori arbitrari e esadecimali a `<select>` nativi, `Intl.NumberFormat` e `@tassullo/theme`, più `components.json` con `base-nova` e una versione fissata (non `main`). Una riga che deve fare eccezione porta `tassullo-controllo: <il motivo>`; il motivo è obbligatorio, e l'eccezione vale sulla sua riga o sotto un commento che sta da solo, non sulla riga dopo un'eccezione scritta in fondo.

**Come si è provato.** Autotest di 34 casi, messo fra i gate (`check:controllo`, l'undicesimo). Poi su un'app di prova installata da GitHub: pulita, passa; con violazioni messe apposta le prende tutte, 13 su 13: un file scritto a mano in `ui/`, un componente shadcn che Tassullo non ha, `badge` preso da shadcn al posto del nostro, un blocco ritoccato, nove regole di stile, e una riga con eccezione motivata che viene lasciata stare. Due difetti del primo giro, corretti prima di pubblicarlo: la riga d'avanzamento della CLI («- Resolving items.») letta come riga di diff, e un'eccezione che valeva anche per la riga dopo. Infine su una copia di Anagrafe ancora sul v1: installarlo aggiunge solo lo script (`package.json` invariato), e `--solo-stile` dà gli stessi conti letti a mano in M5.5a — 5 finestre del browser, 28 tendine native, 4 numeri formattati a mano — più 232 esadecimali nei ripieghi di `var(--…, #…)` dei CSS di pagina, che la regola del v1 vietava e nessun controllo vedeva. Per questo la guida di migrazione lo propone anche come **inventario**, prima del ramo.

**Il gate di questo repository** `check:riferimenti` ora legge anche gli import dei `.mjs` spediti, e non chiede di dichiarare i moduli di Node (`node:…`): prima uno script `.mjs` sarebbe passato senza controllo.

**La versione resta `v2.0.0`** (Francesco): l'etichetta si sposta sul commit che contiene il controllo, invece di aprire una `v2.1.0`. Si può fare senza danno solo perché nessuna app ha ancora installato niente con `v2.0.0`, pubblicata poche ore prima (Anagrafe ha solo `components.json`, dal passo 0). Da qui in avanti un'etichetta pubblicata non si sposta più: una modifica è una versione nuova.

## 67. Il lint delle app sui file installati (proposta #49, 2026-09-24)

**Il difetto.** Anagrafe, installata la `v2.0.0`, ha trovato tre errori del proprio `npm run lint` (ESLint del template Vite fino a `create-vite` 8: `typescript-eslint`, `eslint-plugin-react-hooks` 7, `eslint-plugin-react-refresh`) in file che non può modificare: `set-state-in-effect` su `use-mobile.ts`, `only-export-components` su `button.tsx` e `sidebar.tsx`. Il lint di questo repository è oxlint, che le regole di React 19 le dà come **avvisi**, e non è fra i gate: nessuno le guardava. Installati **tutti** i file del registry nello stesso modo, gli errori erano molti di più: 63 di `only-export-components` in 18 file, e altri 35 in 10 file.

**`use-mobile` diverge da shadcn, e di proposito.** Su `useSyncExternalStore` con `matchMedia`, come `use-soglia`: stessa firma (`useIsMobile(): boolean`), stessa soglia (768px), `false` nel render lato server come prima. Misurato in Chromium, vecchio contro nuovo: a 375px il vecchio fa due render, `false` e poi `true`, il nuovo uno solo, `true`; a 767 idem; a 768 e 1280 entrambi `false`; ridimensionando la finestra entrambi seguono. L'originale shadcn (`npx shadcn view @shadcn/use-mobile`) è ancora quello con l'effetto. È una divergenza di **forma**, quindi fuori dalla scala 4bis del `CLAUDE.md`, e l'ha chiesta Francesco con la proposta. Gli hook non hanno un originale in `registry/.upstream/`: alla prossima versione di shadcn si confronta a mano, ed è scritto nella testa del file.

**Le esportazioni: una riga nel lint dell'app, non un commento nei file.** Tre strade:
- *commento `eslint-disable` nei file*: una divergenza di forma su ogni componente che esporta varianti o hook (18 file fra `ui/` e `blocks/`), e un'app senza `eslint-plugin-react-refresh` fallirebbe con «Definition for rule … was not found» — lo stesso errore che `pdf-preview.tsx` dava già, con una direttiva per `import/no-unresolved`;
- *spostare `buttonVariants`, `useSidebar` e simili in file a parte*: cambia gli import delle app, cioè l'API, e diverge da shadcn;
- *una riga nella configurazione dell'app*: la regola spenta sulle sole cartelle `ui/` e `blocks/`. Scelta questa: l'effetto della regola è solo in sviluppo (il ricaricamento rapido ricarica la pagina intera quando cambia uno di quei file), e nell'app quei file non cambiano mai.

**Il codice di terzi: eccezioni per file e per regola.** Carosello (shadcn), calendario a eventi e stepper (reui) violano regole di React 19 (`set-state-in-effect`, `refs`, `purity`, e variabili inutilizzate nel calendario). Correggerli è una divergenza di forma da codice che si aggiorna copiandolo: le regole si spengono solo su quei file, e solo quelle. **I file nostri invece si sono corretti**: `data-grid` (sette `any` diventati `CaratteristicheTabella`), `calendario` (una variabile inutilizzata), `rich-text-editor` (un'assegnazione inutile), `pdf-preview` (la direttiva per una regola che nessun'app ha). E tre file di reui avevano l'import dell'icona **sopra** `"use client"`, dove l'aveva messo la CLI risolvendo il segnaposto: in un file la CLI poi non toglieva la direttiva, e ESLint la leggeva come un'espressione inutile. Rimessa in testa come nell'originale.

**La configurazione sta in un posto solo**: il passo 12 di `docs/INTEGRAZIONE.md`, per ESLint e per oxlint. Il gate `check:lint-app` (il dodicesimo) la legge da lì, installa con la CLI vera tutti i `.ts`/`.tsx` in un'app di prova, e fallisce su un errore o su un'eccezione che non serve più. Esito: ESLint 0 errori e 5 avvisi (`exhaustive-deps` sul codice di terzi, `incompatible-library` su `useReactTable`), oxlint 0 errori e 13 avvisi. Undici secondi.

**Perché non un item del registry con la configurazione.** Sarebbe coerente con «nessuna app tiene una copia», ma è un file nuovo per ogni app e un formato in più da mantenere; le righe sono poche e cambiano solo con una versione, e «Aggiornare» dice di ricopiarle. Se crescono, si riapre.

## 68. Nel rail i gruppi aprono un menu (proposta #50, 2026-09-24)

**Il difetto.** Con `collassa="icona"` e voci con `figli`, a colonna chiusa l'icona di un gruppo apriva e chiudeva un sottolivello che nel rail è nascosto: un clic che non faceva niente, e l'unica strada per le voci era riaprire la colonna. È la forma di `sidebar-07` di shadcn, che ha lo stesso difetto (`npx shadcn view @shadcn/sidebar-07`, `nav-main.tsx`). Anagrafe l'ha trovato sulla pagina modello `Pagine/Prodotti (Anagrafe)` e nel frattempo usa `collassa="fuori"`.

**La scelta (Francesco): un menu a destra dell'icona.** A colonna chiusa, sulla scrivania, l'icona di un gruppo è il grilletto di un `DropdownMenu` con `side="right"`: in cima il nome del gruppo, sotto le voci con i loro collegamenti (`render` o `href`), le disabilitate spente. A colonna aperta e sul telefono resta il `Collapsible`. Nessun componente nuovo e nessuna primitiva toccata: è la composizione che lo stesso `sidebar-07` usa per il menu utente, e `dropdown-menu` era già fra le dipendenze del guscio. Scartata la seconda forma della proposta, riaprire la colonna al clic: cambia la larghezza di tutta la pagina per scegliere una voce.

**La voce attiva: la spunta, non lo sfondo.** Tre varianti rese e confrontate in chiaro e in scuro: lo sfondo è lo stesso grigio del fuoco da tastiera, e con il fuoco su un'altra voce si vedevano due righe identiche; il testo arancio sarebbe stato un uso nuovo del colore del marchio. La spunta è il segno che il selettore del contesto usa già per la commessa attiva. Più `aria-current="page"` e `font-medium`.

**Lo sfondo del menu segue la modalità**, come gli altri due menu della colonna (selettore del contesto e utente). Un menu sempre scuro come la colonna è stato reso e scartato: in chiaro avrebbe dato un menu scuro e due bianchi nella stessa colonna, e i colori dentro i menu — le voci distruttive, le spunte, le voci che passa l'app — sono tarati sullo sfondo dei menu; su un fondo scuro il rosso distruttivo era già stato misurato a 3.52:1. Se un giorno si vorranno scuri, si decide per tutti e tre insieme.

**Misurato in Chromium** (Playwright, contro lo Storybook di sviluppo): il tooltip compare al passaggio e sparisce aprendo il menu; `Invio` e `Spazio` aprono, il fuoco va alla prima voce, le frecce scorrono, `Esc` chiude e riporta il fuoco sull'icona; clic e `Invio` su una voce arrivano all'ancora senza `preventDefault` e chiudono il menu; la voce disabilitata non si attiva. Riaprendo la colonna (`Ctrl`+`B`) tornano i gruppi apribili, e a 375px il pannello ha i gruppi apribili.

**Un secondo difetto, trovato misurando.** Nel rail l'etichetta di sezione della primitiva (`SidebarGroupLabel`) diventa trasparente e risale di tutta la sua altezza (`-mt-8`), senza lasciar passare il puntatore: copriva la metà bassa dell'ultima icona della sezione sopra, 16px su 32 in densità normale e 24 su 48 in touch. È nell'originale shadcn. Corretto nel blocco con `group-data-[collapsible=icon]:pointer-events-none` sull'etichetta, una classe, senza toccare la primitiva: rimisurato, 0px morti su tutte le icone in entrambe le densità.

**I gruppi ricordano se sono aperti o chiusi** (chiesto da Francesco). Il `Collapsible` si smonta quando la colonna si chiude a icone, perché al suo posto c'è il menu, e sul telefono ogni volta che il pannello si chiude: con lo stato dentro di sé, un gruppo chiuso a mano tornava aperto. Lo stato sta ora nel guscio, che resta montato per tutta la vita dell'app: un elenco dei gruppi chiusi, perché ogni gruppo parte aperto. Provato in Chromium: sulla scrivania un gruppo chiuso resta chiuso dopo `Ctrl`+`B` due volte; sul telefono resta chiuso dopo aver chiuso e riaperto il pannello. Non sopravvive a un ricaricamento della pagina, e non serve: nelle app la navigazione non ricarica.

## 69. L'ondata 1 delle proposte di Anagrafe (#58–#80, 2026-09-26)

Tredici proposte arrivate da Anagrafe il 2026-09-25 con causa e rimedio già scritti, lavorate in una PR sola, per `v2.0.4`. Qui le scelte che valgono oltre il singolo difetto; il resto è nel diario.

**La forma di un `ui/` non si cambia nemmeno per una prop di Base UI (#60).** Il velo di una conferma aperta dentro un dialogo manca perché Base UI non rende il `Backdrop` di un dialogo annidato senza `forceRender` (`@base-ui/react` 1.8.0: `enabled: forceRender || !nested`). Aggiungere la prop in `ui/alert-dialog.tsx` è una divergenza di forma, e `check:registry` l'ha rifiutata. La correzione sta nel blocco: `tassullo-confirm-dialog` compone da sé portale, velo con `forceRender` e pannello, con le classi di `AlertDialogContent` copiate. **Costo dichiarato**: quando shadcn ri-stila `AlertDialogContent`, il pannello del blocco va riallineato a mano, e nessun gate lo vede (stesso caso di `PopoverContentFerma` nei filtri). La forma d'uso è una sola: la conferma si rende **dentro** il contenuto del dialogo, così `Esc` chiude solo lei e il fuoco torna al grilletto; resa accanto, `Esc` chiude il dialogo sotto.

**Un valore arbitrario ereditato si sposta componendo, non riscrivendolo (#64).** Il filo della tab attiva (`after:bottom-[-5px]`, di shadcn) usciva di 1px dalla lista: con `overflow-x-auto` la lista scorreva in verticale. `bottom-[-4px]` è un valore arbitrario nostro, rifiutato dal gate; `-bottom-1` dipende da `--spacing` (6px in touch). Resta il valore di shadcn più `-translate-y-px`, 1px fisso in tutte e due le densità. Se shadcn corregge il suo `-5px`, il nostro `-translate-y-px` va tolto.

**Una container query non interroga l'elemento che la dichiara (#77).** `FieldGroup` è lui stesso `@container/field-group`: `@lg/field-group:` scritto sul `FieldGroup` cerca un contenitore sopra e non scatta mai, senza errore. La query si scrive sui figli. Controllate le altre container query con nome del registry: nessuna ha lo stesso errore.

**Le righe aperte restano aperte, se hanno un'identità (#71).** `tassullo-data-table` spegne `autoResetExpanded` quando c'è `idRiga` o la coppia nuova `righeEspanse`/`onRigheEspanseChange`. Senza `idRiga` la richiusura resta, voluta: l'id è la posizione, e dopo un caricamento la stessa posizione può essere un altro record. **È un cambio di comportamento predefinito** per chi passa già `idRiga`.

**Negli alberi la ricerca parte dalle foglie, e il piè conta i due livelli (#80).** Con `getSottoRighe` il blocco accende `filterFromLeafRows`: una madre resta se lei o una discendente corrisponde. Nella verifica Francesco ha scelto che una voce trovata per il suo nome resti con **tutte** le figlie (la ricerca negli alberi tiene una riga se corrisponde lei o un'antenata): prima restava con le sole figlie che contenevano il testo, cioè vuota. Il testo del piè l'ha scelto Francesco fra tre varianti rese affiancate («4 voci», «4 voci, 5 misurazioni», «5 misurazioni»): la seconda, con la prop `nomeSottoRighe`; senza, il piè conta il solo primo livello come prima.

**Le righe virtualizzate si misurano davvero (#76).** TanStack Virtual ricava l'indice da `data-index`: senza, non misurava niente e scriveva un avviso per riga. E misurare le righe montate non basta: lo spazio delle righe non montate resta alla stima, quindi la stima si prende dall'altezza vera della prima riga resa. Con righe di altezza molto diversa lo spazio resta approssimato.

**Altezza ferma (#58).** Con righe `snap-start` e intestazione ferma, senza `scroll-padding-top` Chromium aggancia da sé la prima riga sotto l'intestazione (`scrollTop` 40 all'apertura, senza che nessuno lo scriva). Lo scroll-padding viene dall'altezza misurata dell'intestazione; il tetto del riquadro si arrotonda per difetto a pixel interi.

**Il filtro non cambia il testo del dato (#72)**: senza `opzioni`, l'etichetta è il valore com'è. **La cella scelta si segna solo col fuoco (#66)**: il segno dipende dallo stato del fuoco della griglia, come già il bordo della cella attiva; l'ancora resta sulla prima cella perché è da lì che entra `Tab`. **Una cella scrivibile non abilitata si tratta come una calcolata (#75)**: esce dalla matrice delle frecce e si mostra come testo, non come campo disabilitato da attraversare.

**Dalla verifica con Francesco, a PR aperta.** Tre regole nuove, pagate con difetti veri.

- *Le prove non stanno nelle scene che si guardano.* Una `play` gira anche nel canvas: nella scena visibile muove il fuoco e riempie il pannello delle interazioni di passi che chi guarda non ha fatto. Da qui in poi una prova sta in una **scena di misura** gemella (`tags: ['!dev', '!autodocs']`, `...Scena`, `play`), come quelle del calendario: il gate la esegue, la barra e Docs no. Non vale per le `play` che si limitano ad aprire un popup perché il gate lo misuri: aprono lo stato che la scena vuole mostrare, e restano dove sono (deciso da Francesco).
- *Una misura del DOM non comanda un nuovo render a ogni render.* Il corpo virtualizzato rileggeva dopo ogni render «la prima riga» e, se diversa, chiamava `measure()`: in WebKit righe da 36,5px si arrotondano a 36 e 37 alternati, la prima riga cambiava a ogni giro e React si fermava col limite degli aggiornamenti. Chromium non lo mostra, e il gate gira solo lì. Una grandezza del DOM si segue con un `ResizeObserver` su un elemento fermo, non confrontandola a ogni render.
- *Una funzione di filtro di TanStack chiamata a mano vuole il valore risolto*: `fn(riga, id, fn.resolveFilterValue?.(valore) ?? valore)`, come dice la sua documentazione. Senza, la ricerca di serie confronta il minuscolo del dato col testo scritto dall'utente.

**La data della griglia (scelta di Francesco, forma b).** Il `<input type="date">` apriva il calendario del sistema operativo, diverso per ogni macchina. Ora la cella si scrive `gg/mm/aaaa` e il `calendar` del registry si apre in un popover (`↓` o il bottone): chi compila una griglia scrive, e il calendario è la seconda strada. Scartata la forma «solo calendario», che toglieva la scrittura. Il testo in errore delle celle passa a `destructive-subtle-foreground` (3,53:1 → 10,45:1 in scuro).

**Le maniglie di ridimensionamento si vedono a riposo (scelta di Francesco).** Un trattino corto e chiaro a metà altezza dell'intestazione, fra le colonne: dice che il bordo si trascina anche dove il puntatore non c'è, senza dividere la testata in caselle come farebbe un filo pieno. Scartate: niente a riposo (sul touch non si scopre mai), filo pieno, filo solo col puntatore sulla testata.

## 70. L'ondata 2 delle proposte di Anagrafe: le decisioni di forma (2026-09-26)

Le proposte in cui prima si decide la forma. Ogni scelta l'ha fatta Francesco su varianti rese affiancate in scene temporanee, fotografate in Chromium di Playwright (e misurate anche in WebKit dove c'è scorrimento o layout). Qui la scelta, le alternative scartate e la misura; il lavoro è nel diario.

**La fascia in alto resta ferma nel modo «scorre» (#69, variante A).** Nella dashboard a 1440×480, dopo 300px di scorrimento, la fascia stava a −300px (Chromium e WebKit, anche a 375). Ora la fascia è `sticky top-0` col fondo del guscio, ed è la forma di shadcn (blocco `sidebar-16`); scorre ancora la finestra, quindi PaginaGiù scorre appena aperta la pagina (392px in Chromium, 440 in WebKit) e il browser ricorda dove si era. Due difetti della forma, chiusi nel guscio: la colonna bloccata di una tabella passava sopra la fascia (21 punti di campionatura su 180) e si chiude con `isolate` sull'area del contenuto; l'elemento a fuoco tornando con Maiusc+Tab finiva sotto la fascia (6 su 15) e si chiude con uno `scroll-padding-top` sulla pagina. Resta uno scarto di 2px in WebKit sul bordo di un grafico. **È un cambio di comportamento predefinito**: in tutte le app la fascia diventa ferma. Scartate: (B) `contenuto="riempie"` più un'area che scorre composta dalla pagina, la forma di Anagrafe — due pezzi nuovi del guscio o una ricetta in ogni pagina, e senza un clic nel contenuto PaginaGiù non scorre (0px); (C) un valore nuovo `contenuto="scorre-sotto"`, stessi limiti di tastiera di B.

**Le tab di una scheda restano ferme sotto la fascia (#69, variante A).** Nella scheda di prova, dopo 400px, la barra delle tab stava a −336px. Ora la `TabsList` sta in una fascia `sticky` sotto quella della pagina, dentro il blocco della scheda, e scorre ancora la finestra; al cambio di tab la pagina torna in cima, altrimenti si resta a metà del pannello nuovo. Campo a fuoco coperto dalle tab: 0 su 15 in Chromium; in WebKit touch alcuni casi, sempre di 3px. Scartate: (B) tab fuori da un'area che scorre, la forma di Anagrafe (0 coperti, ma un secondo modo di scorrere solo per le schede); (C) tab `sticky` dentro un guscio «scorre-sotto» (2–4 coperti su 15, e chiedeva la C della fascia).

**Le tab che non stanno in riga diventano una `Select` (#63, variante A).** Sei tab in una finestra vera di 375px chiedevano 513px su 343 (touch 582 su 327): la pagina si allargava a 529px e scorreva di lato. La forma è una **ricetta** di due primitive che non si toccano: sotto una soglia del **contenitore** (`@container`, non la media query sulla finestra: segue la colonna aperta o chiusa e si misura nel canvas) la `TabsList` si spegne e compare una `Select` «Sezione: …» che guida le `Tabs` controllate. È la forma che Anagrafe aveva già scelto. Il limite, da scrivere nella scena: la soglia si sceglie a mano per ogni scheda. Shadcn non ha una forma per il troppo pieno delle tab (MCP: solo `tabs` e `scroll-area-horizontal-demo`). Scartate: (B) lista che scorre con una sfumatura ai bordi (a 375 si vedono 3 tab su 6, 2 in touch, e la tab a fuoco può restare nella sfumatura); (C) lista a capo (fino a 132px d'altezza in touch); (D) un menu «Altro» con le tab che non stanno, che sarebbe stato un componente nostro — non proposto, perché A, B e C bastavano.

**Una colonna può andare a capo: `meta.testo: 'tronca' | 'aCapo'` (#68, variante B).** Di serie `'tronca'`, com'era. A 1440 la colonna «Metodo di prova» aveva 9 celle tagliate su 10; a capo 0, righe da 37 a 37–73px. Un campo a valori e non un sì/no, così un terzo modo non chiederebbe un secondo booleano che contraddice il primo. Due regole, pagate con misure: **nella tabella virtualizzata l'opzione si ignora** (come già `pannelloRiga`), perché con righe di altezza diversa l'altezza totale salta mentre si scorre (108.313 → 144.784px) e in WebKit, dopo Fine, il fuoco finisce sul `body` e i tasti non rispondono più; e **una colonna a capo dichiara `larghezza`**, perché a 375 con `table-fixed` una colonna senza larghezza va a 0px e il testo diventa una torre (righe fino a 1.539px). Scartate: (A) `meta.aCapo`, il nome della issue, stessa resa; (C) anche `'dueRighe'` con `line-clamp-2`, che nascondeva di nuovo il testo (2 celle su 10) e non risolveva la virtualizzazione.

**Un Badge in una cella stretta si scrive con una ricetta (#68, variante A).** Il Badge è `inline-flex` centrato: in una cella stretta sbordava di 82px ed era tagliato di netto («EN 13501-1 clas»), e `max-w-full truncate` sul Badge lo tagliava ai due lati («3501-1 classifica»). La ricetta, documentata nella scena della tabella e in quella del Badge: `<Badge className="max-w-full"><span className="truncate">…</span></Badge>` → «EN 13501-1…». Il Badge che avvolge da sé i figli in uno span, la forma chiesta per prima dalla issue, `check:registry` la rifiuta (divergenza di forma, provata su una copia). Scartate: (B) il Badge ri-stilato con `max-w-full` e `[&>span]:truncate` — il gate lo accetta, ma cambia tutti i Badge e fuori dalle tabelle li peggiora (un Badge in un riquadro stretto, che oggi sborda leggibile, diventa «8-2 / CEN TR»); (C) un `CellaBadge` esportato dal blocco tabella, con il testo intero nel `title` — un pezzo in più da mantenere per un guadagno che c'è solo col mouse.

**Le coppie termine–valore si scrivono su un token di griglia (#78, variante D).** Nel tema entra `--grid-template-columns-termine: auto 1fr`, da cui Tailwind genera `grid-cols-termine`; la ricetta è `@container` › `dl grid grid-cols-1 gap-x-6 gap-y-1 @sm:grid-cols-termine`. Rende al pixel la forma che le scene usavano già (termine largo quanto serve, valore accanto) senza il valore arbitrario `grid-cols-[auto_1fr]` che `tassullo-controllo` rifiuta nelle app; sotto la soglia va in colonna (a 375 la forma di prima teneva il valore a 239px su 343 e una descrizione su 12 righe). È il **primo token di disposizione** del tema, generato da `scripts/hex-to-oklch.ts` come gli altri. Il suo difetto muto: con un tema vecchio `grid-cols-termine` non emette niente e non dà errore, come `text-md`; il gate lo deve sapere. Le scene che scrivevano la coppia ognuna a modo suo (tabella › Espansione, Drawer, Hover Card, Calendario, Foglio a gruppi) si allineano alla ricetta. Scartate: (A) `@sm:grid-cols-3` con il valore su due colonne, la forma di Anagrafe, senza token (il termine è sempre un terzo: 146px di vuoto coi termini corti, i lunghi a capo); (B) un componente nostro `DescriptionList` — l'MCP non trova in shadcn niente di simile, ma le ricette reggono, quindi la 4bis non lo giustifica; (C) `Item` di shadcn, sempre in colonna (+85% d'altezza) e con ruoli di elenco invece di `dl`.

**Le celle scrivibili della griglia restano come sono, per ora (#70, rinviata).** Nella griglia di prova con colonne miste le celle scrivibili erano identiche alle altre (stesso testo, nessun fondo, nessun bordo, stesso puntatore), e l'unico testo del blocco parla di copia e incolla. Rese quattro forme — fondo da campo (1,06:1 contro la card, e rovesciava la selezione), bordo da campo (`ring-input`, 1,36:1 in chiaro), sola lettura attenuata (5,37:1), e una riga d'aiuto che nomina le colonne scrivibili — e cercato come fanno gli altri: le griglie dell'ecosistema shadcn (Dice UI, ReUI, gridcn) **non segnano niente a riposo** e fanno scoprire la scrittura con carattere, Invio, F2 e doppio clic; AG Grid e MUI lasciano la scelta all'app; Glide sbiadisce le sole-lettura; Smartsheet mette un lucchetto nell'intestazione. **Francesco ha scelto di non fare nulla ora**, come le griglie shadcn: un aiuto su come si scrive potrà venire in seguito da un bottone «i», se servirà. La issue resta aperta con questa ragione.

**Il prezzo unitario della scena del foglio a gruppi si mostra in euro (variante C).** Nella scena `Righe di tipo diverso` i prezzi uscivano come arrivavano (0,62 / 38,5 / 1,8 / 4,2) e le virgole erano sfalsate di 8,44px; con `valuta()` si allineano (0px), come l'Importo e il prezzo della scena `Computo`. Vale per la **scena**: il formato di una colonna lo sceglie l'app con `mostra`, e il blocco non lo impone. Misurando è emerso un errore della scena, già in `v2.0.4`: `numero()` rileggeva il dato salvato con `leggiNumero`, che prende «2.375» per duemilatrecentosettantacinque (importo 44.887,50 € invece di 44,89 €; nel `Computo` «2.375,00 €»). Il dato salvato si legge con `Number()`, e `leggiNumero` resta al testo scritto. Scartate: com'è; `decimale()` a due cifre senza simbolo; da due a quattro decimali, che non nasconde cifre ma risfalsa le virgole sulle righe con più di due.

**Il calendario della cella data si chiude quando la cella scorre sotto la testata (variante B, provata a mano da Francesco).** Aperto il calendario e scorsa la griglia, la cella finiva sotto la testata ferma e il calendario restava sopra, coprendola fino a 40px, poi galleggiava staccato per circa 300px di scorrimento (Chromium e WebKit). Ora il blocco ascolta lo scorrimento del riquadro mentre il calendario è aperto e lo chiude appena la cella non sta più intera nell'area visibile; il fuoco torna al campo della data senza scatti, ↓ lo riapre. È la regola già scritta per il menu «⋯» di riga della tabella: si chiude, non si sposta. Tocca il blocco, non `ui/popover`. Scartate: com'è; nasconderlo restando aperto (il fuoco restava su un giorno invisibile e un tasto sceglieva una data alla cieca); la sola classe su `data-anchor-hidden` di Base UI, che non vede la testata ferma (copriva ancora 15–40px) e quando scatta fa perdere il fuoco.

**Un link con l'aspetto di un bottone è un `Link` (o un `<a>`) con `buttonVariants` (#73, variante A).** `Button` è il bottone di Base UI. Col `render` di un collegamento, com'era scritto nelle scene, Base UI stampa un errore in console e mette `type="button"` sull'`<a>` (40 su 40 nella tabella Prodotti). Con `nativeButton={false}`, la forma di Anagrafe in 28 punti, il collegamento prende `role="button"`: si apre anche con Spazio e `getByRole('link')` lo trova 0 volte su 40. La forma scelta è quella che shadcn documenta per il Button («As Link») e che Base UI indica: niente `Button`, la classe da `buttonVariants({ variant, size })` sul `Link` del router o su un `<a>`. Resta un link (40 su 40), 0 errori, aspetto identico (0 pixel di differenza). Nel registry si riscrivono l'azione con indirizzo di `page-header` (che nella forma stretta perdeva anche il collegamento) e due scene; `ui/pagination.tsx` resta com'è, perché è codice di shadcn. Scartate: (B) `nativeButton={false}`, che le due documentazioni vietano per i collegamenti; (C) un `LinkBottone` nostro, che la 4bis non permette quando il gradino 1 regge — il solo vantaggio era una migrazione meccanica dei 28 punti di Anagrafe.

**La guida dice «Un collegamento non è un `Button`» come regola generale (#73, variante B).** La regola sbagliata stava in tre posti (`INTEGRAZIONE.md`, le regole d'uso della tabella, la pagina del `Button`: «si usa `render` con un link»). Il paragrafo nuovo sta accanto a «Il nome dice la funzione, non l'aspetto», copre anche «Torna a…» e «Apri sul sito» (in Anagrafe 5 dei 28 punti non sono celle), e si ripete accorciato nelle due pagine. Nella pagina del `Button` c'è una scena «Come collegamento» con una prova che il link resti un link (`getByRole('link')`): né l'occhio (0 pixel di differenza) né axe (0 differenze fra le forme) vedono il difetto. Scartata: correggere la sola riga delle tabelle.

**`tassullo-controllo` rifiuta il `Button` usato come collegamento, leggendo il tag intero (#73, variante A).** È la prima regola del controllo che legge un tag d'apertura su più righe invece di una riga sola: scatta su un `<Button …>` che ha `render` di un `<a>` o di un `…Link`, con o senza `nativeButton`, e il messaggio indica `buttonVariants` sul `Link`. Il prototipo, in sola lettura su Anagrafe: 28 casi su 28 veri, 0 falsi allarmi; non scatta su `DropdownMenuTrigger render={<Button/>}`, `BreadcrumbLink render={<Link/>}` né su `Button render={<div/>} nativeButton={false}`, l'uso previsto da Base UI. **È un cambio di comportamento del controllo**: la CI di Anagrafe fallisce con 28 violazioni finché non migra, e va detto con la versione. Scartate: (B) una regola a riga su `nativeButton={false}` (non vede la forma senza `nativeButton`, e scatta sugli usi legittimi); (C) nessuna regola, che lascerebbe la guida senza chi la faccia rispettare.

**D14 riconfermata (2026-09-26).** Le app Tassullo sono strumenti interni e i lettori di schermo non sono un requisito. Riletta a proposito del #73, dove il solo effetto che dipende da D14 è il ruolo dei collegamenti resi come `Button` (annunciati come «pulsante», assenti dall'elenco dei link): la scelta del #73 non dipende da D14, perché la forma scelta è quella documentata. Restano quindi com'erano i link della paginazione di shadcn con `role="button"` e i bottoni-icona senza nome del `combobox`.

**Le pagine modello sono esempi da leggere e ricomporre, e restano nel registry (#62, variante A).** Le sei descrizioni dicevano «Pagina modello: si installa e si adatta», e la guida mostrava `PaginaLista` importata. Nei fatti Anagrafe, l'unica app sul v2, non ne ha importata nessuna (0 su 6: ogni pagina ricomposta con blocchi e primitive). Ora la regola è una: una pagina d'esempio mostra come si compongono i blocchi, si legge con `npx shadcn view` o dall'MCP e si ricompone nell'app; **non si installa e non si importa**. Cambiano solo parole: descrizioni e `docs` dei sei item, `INTEGRAZIONE.md` (l'esempio della lista rifatto con `AppShell`, `PageHeader` e `DataTable`), `GUIDA-MIGRAZIONE.md`, l'introduzione della style guide e i testi delle scene. Resta il canale da cui un'app, e l'agente che ci lavora, legge un esempio senza uscire dal progetto (`view` restituisce il codice intero). Il rischio che resta, scritto: `add` funziona ancora, e una pagina installata per sbaglio finisce in `components/pages`. Scartate: (B) solo scene della style guide (sei item tolti, dodici file spostati, quattro script e `tassullo-controllo` da toccare, e l'MCP non trova più esempi); (C) accesso ed errore da importare e le altre quattro scene (due regole invece di una, e Anagrafe non importa nemmeno quelle due).

**Nell'esempio di amministrazione un utente si disattiva con l'annullo (#65, variante B).** Tre correzioni. Due senza scelta: un solo conteggio, quello del piè che segue la ricerca (cercando «zzz» si leggevano «4 utenti» sopra e «0 utenti» sotto); la ricerca guarda anche le etichette dei ruoli («editor» 0 → 2, «Amministr» 0 → 1), con il segnaposto «Cerca nome, email o ruolo…». La terza scelta da Francesco: «Rimuovi» diventa «Disattiva»/«Riattiva» nel menu di riga; «Disattiva» non chiede niente, la riga dice subito «Disattivato» e l'avviso di `tassullo-toast-con-annullo` offre «Annulla» per 5 secondi, e la chiamata parte alla sua chiusura (annullo differito, D18). «Riattiva» è immediata, ed è la seconda strada per tornare indietro. La prop `onRimuovi(id)` diventa `onCambiaStato(id, attivo)`: incompatibile, ma nessuna app importa la pagina. L'app deve montare `<Toaster />`, o l'avviso non compare e l'azione non parte. Scartate: (A) conferma con dialogo, la forma scelta per Anagrafe (tre gesti, e un'eccezione a D18 da scrivere); (C) interruttore nella colonna Stato (un clic solo in una riga fitta, l'arancio ripetuto su ogni riga attiva, un pattern che nessun'altra tabella usa).

**`FileUpload` ha una forma compatta: `forma="bottone"` (#61, variante A).** Con il file già caricato la zona di rilascio restava alta 206px (291 in touch) sotto la riga dell'allegato. Ora `forma: "zona" | "bottone"`, di serie `"zona"`: la forma bottone rende un `Button` outline sm «Sostituisci» fra le azioni della riga, con lo stesso `useDropzone`, la stessa validazione e gli stessi messaggi; il trascinamento resta possibile sul bottone. Il blocco allegato più zona passa da 304 a 90px (1440 normale). Un tipo a unione rifiuta `etichetta` e `descrizione` con la forma bottone. Le app installate non cambiano. Due difetti muti trovati provando, e chiusi nella stessa forma: in WebKit il campo file nascosto di react-dropzone allargava il contenitore (pagina a 593px su 375), e si chiude con `absolute` sul campo e `relative` sul contenitore; in scuro lo stato «file trascinato sopra» non cambiava il bordo, perché `dark:border-input` del bottone outline vinceva, e si chiude con le stesse classi col prefisso `dark:`. Scartate: (B) un `FileUploadBottone` a parte, identico a vista ma con un nome in più; (C) una zona tratteggiata a una riga (153px, e con Tab Rimuovi viene prima di Sostituisci).

**Con la forma compatta, il file rifiutato si dice sotto la riga (#61).** Il blocco non mostra gli errori da sé: passa il motivo già tradotto a `onRifiutati` e decide l'app, com'era per la zona. La scena e la documentazione mostrano come uso consigliato un `Alert` `destructive` sotto la riga dell'allegato: resta accanto al file e non sparisce da solo (è ciò che fa Anagrafe). Scartati come consiglio: l'avviso a comparsa, che sparisce e a 375 copre la riga sotto (resta adatto a confermare una sostituzione riuscita), e una riga fallita di `FileUploadList`, che si legge come un secondo allegato.

**Inter arriva nelle app come CSS in `public/`, collegato da `index.html` (#79, variante C; aggiorna §15).** §15 prevedeva che, con due item separati, il carattere si scaricasse e restasse in cache per conto suo; nell'app non succedeva, perché Vite fonde l'`@import` nell'unico CSS dell'app. Misurato su una build vera di Anagrafe: CSS di 364 kB (174 kB brotli), di cui 204 kB di carattere, con un nome che cambia a ogni rilascio, quindi 174 kB riscaricati anche per una sola classe cambiata. Ora l'item `tema-font` mette lo stesso CSS col base64 in `public/`, con un nome che cambia solo quando cambia il carattere, e l'app lo collega con un `<link rel="stylesheet">` in `index.html` invece di importarlo: a un rilascio si riscaricano 21 kB; nessuno sfarfallio; resta testo (il canale del registry porta solo testo), resta la stessa origine (D3). Il difetto muto: se il link manca, il testo esce nel carattere di sistema senza errori, e `tassullo-controllo` lo verifica (il link c'è, punta al file installato, e il CSS globale non importa il carattere). La CLI, in `public/`, lascia la nota di testa del file: va tolta dal sorgente. Scartate: collegare da `index.html` il file in `src/` (Vite lo rifonde, 364 kB come prima); `.woff2` veri scritti da uno script dell'item, con preload (prima visita 94 kB invece di 175, ma uno script da lanciare a ogni aggiornamento, e se manca la build passa col carattere assente); il CSS importato con `?url` da `main.tsx` (testo senza Inter per 1,7 s alla prima visita).

**Il gate ha una passata WebKit, sulle sole scene di misura che scorrono e cambiano densità.** Il ciclo di Safari dell'ondata 1 esisteva solo in WebKit, e il gate girava solo in Chromium. Rimesso il codice di prima in una copia: le scene esistenti non lo trovano in nessuno dei due motori (nessuna scorre e cambia densità); con cinque scene di misura nuove che lo fanno, Chromium lo trova in 1 su 5, WebKit in 5 su 5, uguale in tre giri. Ora quelle scene portano un'etichetta, e un secondo progetto di vitest le esegue in WebKit: 14–15 s in più. WebKit su tutte le scene costava 41 s e non ha trovato niente in più. In CI WebKit si installa con le sue dipendenze di sistema (107 MB e 52 pacchetti; il tempo si misura alla prima PR). I gate diventano tredici. Scartate: solo Chromium; le scene di misura senza WebKit (1 su 5); WebKit su tutto.

**Due difetti di `v2.0.4` trovati provando, corretti senza scelta di forma (sì di Francesco).** *Griglia*: il testo delle celle scrivibili stava in cima al riquadro (`min-h-9` più padding) mentre quello della `TableCell` di sola lettura è centrato: 5px più in alto in touch, 0,72 in normale. `content-center` sulla vista e `items-center` sul riquadro di modifica e sul `SelectTrigger`: scarto 0, altezze invariate, testo fermo aprendo la modifica (Chromium e WebKit). *Caricamento file*: il campo file nascosto di react-dropzone era un elemento della colonna di `Empty` e aggiungeva un intervallo sopra (41/25px, touch 61/37); con il campo `absolute` e la zona `relative`, 25/25 e 37/37, zona −16px (−24 in touch).

**La selezione di più celle della griglia si segna come in ReUI: bordo attorno al rettangolo e fondo tenue (scelta di Francesco, variante D).** Il fondo di prima (`bg-accent/40` su ogni cella del rettangolo, cella attiva compresa) faceva 1,03:1 contro la card in chiaro e spariva sotto il puntatore (1,00:1). Ora il rettangolo ha un lato di 1px sul perimetro (`border-primary` col fuoco dentro, `border-muted-foreground` col fuoco fuori, come l'anello della cella attiva di §69) e un fondo `bg-primary/4`, la ricetta di ReUI presa com'è; la cella attiva non ha fondo, e una cella sola non ha né fondo né bordo, come nei fogli di calcolo. Il fondo in chiaro resta quasi impercettibile (1,02:1): il segno lo porta il bordo (1,91:1 in chiaro, 8,78:1 in scuro). **Cambio di comportamento**: la cella attiva perde il fondo. Scartate: grigio pieno (si confondeva col grigio del puntatore e nella riga attiva si capovolgeva), fondo arancio senza bordo (in chiaro si leggeva solo per la tinta), bordo con fondo arancio al 15%. Emerso: la griglia seleziona solo da tastiera, né trascinando né con Maiusc+clic.

**Una colonna senza larghezza non scende sotto un minimo (variante B).** Con `table-fixed`, quando le colonne dichiarate non stanno nel riquadro la colonna senza larghezza andava a 0px e il suo titolo si sovrapponeva al vicino: a 375 (tabella 592px su 341, e 888 su 325 in touch), e in touch anche a 768; lo mostrava già la scena pubblicata `Stretta`. Ora il blocco dà alla tabella una `min-width` pari alla somma delle larghezze `w-<n>` dichiarate più 40 unità di `--spacing` per ogni colonna senza larghezza (160px, 240 in touch), e sotto quella il riquadro scorre di lato con lo scorrimento che aveva già. Sulla scrivania la tabella resta identica al pixel. È uno stile in linea calcolato da `var(--spacing)`, la stessa unità delle utility `w-*`, come l'altezza ferma che il blocco già calcola: scritto qui perché la regola 3 lo sappia. Se una larghezza non è `w-<n>`, il minimo non si calcola e resta il comportamento di prima. **Cambio di comportamento predefinito**: una tabella la cui colonna elastica scenderebbe sotto 160px ora scorre invece di schiacciarla. Con la colonna a capo di #68 a 375 le righe restano fra 37 e 110px, non più una torre. I documenti dicono anche che, per le liste pensate per il telefono, la risposta è la faccia a schede che esiste già. Min-width sulle celle o su `<col>` non regge (WebKit li ignora). Scartate: ogni colonna dichiara una larghezza (sulla scrivania il browser ridistribuiva lo spazio: la colonna larga da 654 a 265px); colonne nascoste sotto una soglia (in touch tornava a 0px); solo la faccia a schede (la tabella restava col difetto).

**Dalla verifica con Francesco, a PR aperta.**

- *La ricetta termine–valore ha una variante per i riquadri piccoli.* In un riquadro stretto e fisso con valori corti — un'anteprima, un riepilogo di cifre — le coppie restano affiancate: `grid grid-cols-termine`, senza `@container` e senza la soglia. Sotto la soglia, nella Hover Card larga 236px, la ricetta intera le mandava in colonna. Le misure di laboratorio di una scena non sono coppie da mostrare e non seguono la ricetta.
- *Le classi di `buttonVariants` passano per `cn`.* Da sole lasciano il `border-transparent` della base accanto al bordo della variante `outline`, e vince il primo: il link esce senza bordo, senza errore. `Button` non ha il problema perché fa da sé il `cn`. `tassullo-controllo` lo segnala nelle app (`classi-del-bottone-senza-cn`). Un confronto a pixel su una scena sola non l'aveva visto: il difetto stava nelle varianti che quella scena non usava.
- *Tab strette nella scheda d'esempio:* con tre tab che a 375 ci stanno in riga, Francesco ha scelto di tenere la `Select` sotto `@sm` anche lì.
- *Gli esempi di codice delle pagine d'esempio* mostrano la composizione coi blocchi, non il componente d'esempio importato.

## 71. L'ondata 3 delle proposte di Anagrafe (#86–#90, 2026-09-27)

Cinque proposte sulla tabella. Tre difetti con causa e rimedio scritti (#86, #87, #88), due forme da decidere (#89, #90): per queste Francesco ha scelto provando le varianti rese dal vivo, una alla volta. La #70 resta rinviata (§70).

**#89 — una colonna con più valori per riga.** Si dichiara sulla colonna: `meta.elenco: true` insieme a `filterFn: "arrHasAny"`, un filtro del blocco che tiene la riga se il suo elenco contiene almeno uno dei valori scelti. Il filtro sfaccettato conta la riga sotto ogni valore. Scartate: la prop sul filtro (la dichiarazione divisa in due posti, e la colonna non sa di essere un elenco); il riconoscimento automatico dell'array (con un campo mancante la tendina diceva 1 e la scelta dava 2); `getUniqueValues` con `arrIncludesSome` di TanStack (non sa filtrare le righe senza valori, e dimenticare `getUniqueValues` dà i conteggi rotti di prima). Il modo di sbagliare che resta muto — `meta.elenco` con `arrHas`: conteggi giusti, zero righe — lo segnala un avviso in sviluppo. Francesco ha tolto la voce «Nessuna lingua» e ha chiesto al suo posto un filtro Completa/Incompleta: non è una funzione del blocco, la pagina lo scrive con una colonna calcolata e il filtro normale, ed è documentato come ricetta. Le voci si scrivono per esteso con `opzioni` (Inglese, non EN). Nessuna nota sul totale che supera le righe: il numero di ogni voce dice quante righe si ottengono scegliendola, e il totale vero sta sotto la tabella. La ricerca non guarda le lingue: per quelle c'è il filtro. Il difetto di partenza era più grave di come lo descriveva la issue: scegliendo «EN», promesso a 2, la tabella restava vuota (`arrHas` confrontava l'array con la stringa).

**#90 — le righe madri di un albero su tutta la riga.** La resa è una cella vera con `colSpan`; Francesco ha approvato la resa e lasciato a me la forma del codice. `meta.madreSuTuttaLaRiga` sulla colonna che rende `CellaAlbero`, non una prop `rigaMadre` di `DataTable`: nessuna prop nuova, niente da aggiungere al comparatore di `chiaveMemoRiga` (una funzione nuova a ogni render avrebbe ridisegnato tutte le righe), accanto a `testo`, `sottototale` e `piede`, e vale anche con l'albero fuori dalla prima colonna. Il suo rovescio — una colonna con la chiave e senza `CellaAlbero` dà una fascia senza freccia — lo segnala un avviso in sviluppo (`CellaAlbero` porta `data-slot="cella-albero"`). Scartata la cella che sborda sulle celle vuote: copriva i sottototali, i fili fra le colonne e ciò che scorre sotto una colonna bloccata. Tre scelte di Francesco: **la fascia si ferma alla prima colonna con `sottototale`**, e da lì i sottototali restano per colonna (non «o l'una o l'altra»); **le righe di raggruppamento non hanno il menu «⋯»** (la cella resta, con un segnaposto che tiene la riga alta come le foglie: senza, 35,56 invece di 41px); **con le colonne bloccate la fascia passa sopra il bordo** e il nome resta fermo, e la cella della casella ha il fondo della fascia. La fascia non va a capo: sul telefono il conteggio può restare fuori vista finché non si scorre, e lì la forma resta la faccia a schede.

**Due correzioni trovate provando la #90, già in `v2.0.5`.** Con `colonneBloccabili`, bloccando una colonna di dati la casella di selezione le finiva dopo e scorreva via: ora le colonne di testa del blocco (maniglia, casella, dettaglio) si bloccano con la prima colonna bloccata a sinistra e restano davanti (Francesco, dalla scena). E il fondo delle celle bloccate era un velo trasparente: al passaggio del puntatore più scuro della riga (240 contro 244) e con la riga aperta bianco. Ora è opaco e uguale a quello della riga in ogni stato; vale per tutte le tabelle con colonne bloccate.

**#88 — la colonna senza `size` resta elastica.** TanStack riempie `columnDef.size` con 150 su ogni colonna, quindi il blocco non poteva sapere quale colonna la pagina aveva lasciato senza larghezza, e l'avanzo si divideva fra tutte, «⋯» compreso (86 invece di 48px). Ora si legge la definizione scritta dalla pagina. Cambio di serie: nelle tabelle ridimensionabili con una colonna senza `size` le altre tornano alla larghezza dichiarata.

**#87 — altezza ferma con poche righe.** Quando tutte le righe entrano, il tetto è l'altezza intera della tabella arrotondata per eccesso, e il margine contro gli scatti non tiene un valore più basso. Con molte righe resta per difetto (§69, #58). La prova gira anche nel gate WebKit, perché l'arrotondamento dipende dal motore.

## 72. L'ondata 4 delle proposte di Anagrafe (#93–#95, 2026-09-28)

Tre proposte sulla tabella, tutte e tre da Anagrafe dopo il passaggio a `v2.0.6`. La #70 resta rinviata (§70). Francesco ha rivisto ogni issue dal vivo, una alla volta, con la stessa scena resa sul codice di prima e su quello nuovo.

**#94 — la colonna elastica bloccata tiene la larghezza che aveva da libera (variante E, scelta di Francesco).** Bloccata, una colonna senza `size` prendeva i 150px di serie di TanStack: nel `<colgroup>` non restava nessuna colonna senza larghezza e `table-fixed` divideva l'avanzo fra tutte in proporzione (a 1512px Codice 140 → 265, «⋯» 48 → 82). Ora al blocco la larghezza resa si misura sulla `<th>` e si scrive in `dimensioni`, come fa già il primo trascinamento; allo sblocco, se l'utente non l'ha trascinata, si toglie e la colonna torna elastica. `Home` sulla maniglia di una colonna così la riporta alla larghezza del blocco, non al valore di serie (che rifaceva il difetto). Rese e misurate cinque varianti: A, una cella vuota in coda che prende l'avanzo; B, l'avanzo alla prima colonna con `size`; C, la tabella larga quanto le colonne; D, oggi; E, venuta da Francesco guardando le altre. **Limiti accettati da Francesco, scritti nel JSDoc di `colonneBloccabili`**: se dopo il blocco la finestra si allarga, l'avanzo torna a dividersi fra tutte; se si stringe, la colonna bloccata non si restringe e il riquadro scorre (bloccata su uno schermo largo, a 1024px occupava 833 dei 975px). Di B si è visto che la colonna che si allarga la decide l'ordine e che il bordo trascinato non segue il puntatore; A (la variante consigliata dall'analisi) e C correggevano anche il caso più largo qui sotto, ma cambiavano di serie tutte le tabelle con ogni colonna dichiarata.

**Emerso e lasciato aperto: il difetto è più largo della proposta.** Lo stesso allargamento in proporzione c'è già oggi, senza bloccare niente, in ogni tabella ridimensionabile in cui **tutte** le colonne hanno `size` (`Pagine/Lista`: Codice 140 → 217, «⋯» 48 → 74). Resta com'è per ora (Francesco). Per confronto, in Anagrafe col v1 le larghezze le decideva il browser dal contenuto (`table-layout: auto`) e l'avanzo si divideva fra tutte allo stesso modo. Un minimo di colonna calcolato dal contenuto (dal titolo, col doppio clic sulla maniglia, o dal contenuto misurato) sarà una proposta a parte: decide sotto quale larghezza una colonna non scende, non dove va l'avanzo.

**#93 — la colonna elastica rispetta il suo `minSize`.** Nella larghezza minima della tabella la colonna senza `size` conta `max(40 unità di --spacing, minSize)`, col confronto fatto dal CSS così il minimo di serie segue la densità. Con più colonne elastiche vale il `minSize` più grande, perché `table-fixed` divide l'avanzo in parti uguali. `minSize` si legge dalla definizione della pagina: `defaultColumn` ora vale anche `minSize: undefined`, perché TanStack riempiva 20 (la stessa trappola di `size` in §71).

**#95 — il menu di una colonna non ordinabile.** Il gruppo «Ordina» compare solo se la colonna si ordina; se non si ordina né si blocca il «⋮» non si rende. La puntina sempre visibile accanto a un titolo semplice resta com'è (Francesco): è la forma normale di tutte le tabelle con `colonneBloccabili`, e con la #95 una colonna non ordinabile può usare il «⋮» come le altre. Trovato provando: aperto da tastiera, il fuoco passa nel menu e il «⋮» tornava trasparente; ora resta visibile finché il suo menu è aperto (`data-popup-open`).

## 73. Il testo con segnaposto (proposta #98, 2026-10-11)

Anagrafe chiedeva una `textarea` che, digitando `{{`, proponesse al cursore i dati da citare. La pagina è «Testi» di una famiglia: sette campi su più righe, e in fondo una tabella dei segnaposto da cui copiare. Francesco ha seguito il lavoro dal vivo e ha scelto la forma fra due rese.

**La scala.** shadcn non ha il componente (chiesto all'MCP su `@shadcn` e `@reui`: «mention», «autocomplete», «textarea suggestions»). `Autocomplete`/`Combobox` di Base UI non reggono una `textarea`: nel sorgente di `ComboboxInput` (1.8.0) `Home` e `Fine` saltano all'inizio e alla fine di tutto il valore, `Esc` a elenco chiuso svuota il campo, le frecce aprono l'elenco, ogni carattere lo riapre. Resta un blocco, che in `blocks/` non chiede una riga in `componenti-propri.json`.

**Due forme rese, una scelta.** A: una `Textarea` con l'elenco al cursore (specchio invisibile per misurare dove cade il carattere, inserimento con `execCommand` per tenere l'annulla). Scritta e provata, 10 prove su 10. B: un editor Tiptap in cui il segnaposto è una pillola. Francesco ha scelto B con quattro precisazioni: la pillola mostra **il valore di oggi** e non il nome del dato, così il testo si legge com'è e il bottone «Anteprima» non serve; il doppio clic la riporta al segnaposto scritto, per correggerla; l'elenco dei dati sta in una colonna a destra che **stringe** la pagina, col filtro fermo in cima e i dati che scorrono; ogni dato ha in piccolo il nome e in evidenza il valore, e si trascina nel testo. A è stata tolta: una `textarea` non può mostrare una pillola, e chi redige leggeva `{{prestazione.res_comp.valore}}`.

**Il valore resta la stringa.** `value` e `onChange` portano il testo con i segnaposto scritti per esteso: anteprima, controllo al salvataggio e archivio di Anagrafe non cambiano. Una riga è un paragrafo.

**Un meccanismo solo per fare le pillole.** Niente regole d'inserimento o d'incolla: un plugin guarda il documento dopo ogni transazione e trasforma in pillola ogni testo con la forma di un segnaposto (`forma`, più le `voci` scritte per esteso), tranne quello col cursore strettamente dentro. Scritto a mano, incollato, trascinato, inserito da `ref.inserisci`: stessa strada. «Il cursore dentro» è anche la modifica: il doppio clic (o `Invio` sulla pillola selezionata) rimette il testo col cursore prima della chiusura, e quando il cursore esce torna pillola. Le transazioni di annulla e ripeti sono escluse, o la pillola rifatta rimetterebbe ciò che si è appena annullato.

**Tre stati.** Grigia col valore; gialla col nome del dato quando il valore manca (`nota` dice perché, al passaggio del mouse); rossa col testo com'è quando il segnaposto non è fra le voci. Valore ed etichetta non stanno nel documento: ogni pillola è una vista DOM che si ridisegna quando cambiano le `voci`.

**Perché non uno `sheet`.** La richiesta era «un pannello a destra». Misurato: lo `Sheet` del registry, anche con `modal={false}`, rende sempre il suo `SheetOverlay`, che copre la pagina (`elementFromPoint` sul campo dietro restituisce l'overlay, il clic non arriva), quindi non si trascina niente. E Francesco ha precisato che il pannello stringe la pagina, non la copre: è una colonna del layout. Il blocco esporta `TestoSegnapostoElenco` (filtro, ricerca, dati) e la colonna è una ricetta nella scena `Con Elenco Dei Dati`; il guscio dell'app non ha un posto per una colonna a destra.

**Due difetti trovati provando, ognuno con una prova che fallisce sul codice di prima.**
- Un dato rilasciato nello spazio vuoto sotto l'ultima riga apriva una riga nuova (`"\n{{qualifica.norma}}"`, Chromium e WebKit): ProseMirror risolve quel punto fuori dai paragrafi. `handleDrop` lo porta in coda alla riga più vicina.
- **Un campo controllato perdeva testo se l'app rendeva in ritardo.** Il confronto era «`value` diverso dall'ultimo emesso → è deciso da fuori», lo stesso di `tassullo-rich-text-editor`. Con due emissioni prima di una resa, la resa della prima arrivava come valore «esterno» e riscriveva il documento, cancellando la seconda. Ora i testi emessi e non ancora tornati si ricordano (`inViaggio`) e la loro eco si ignora. Con la tastiera vera non si vede, perché React rende a ogni tasto; si vede con un'app che rimanda la resa. **`tassullo-rich-text-editor` ha ancora il confronto di prima**: aperto.

Scegliendo una voce col cursore dentro un segnaposto scritto per esteso, la voce sostituisce tutto il segnaposto, chiusura compresa: è ciò che rende utile il doppio clic.

**Una regola di axe spenta, sulle sole scene di questo blocco.** `scrollable-region-focusable`: l'elenco dei suggerimenti scorre con le frecce dal testo, che tiene il fuoco, e non ha un posto nel giro del `Tab`. axe esenta da questa regola il popup di un `combobox`, riconoscendolo dal ruolo; un testo su più righe quel ruolo non può prenderlo (`role="combobox"` non ammette `aria-multiline`). L'alternativa, dare all'elenco un `tabIndex` finto, mette nel giro del `Tab` un posto che non serve a nessuno. È la terza eccezione voluta, accanto a quelle di §22 e D14. Confermata da Francesco il 2026-10-12, insieme al nome `tassullo-testo-segnaposto`.

**Misure.** Tastiera vera in Chromium e WebKit (Playwright dalla cartella temporanea): apertura, filtro, `Invio`, trascinamento dalla colonna, clic, doppio clic, sostituzione, annulla. L'elenco sta sotto l'inizio del prefisso entro 3px e non si muove filtrando. La colonna dei dati: testo largo 804px con la colonna, 1148 senza. In WebKit, a elenco aperto, axe segnala le guardie di fuoco di Base UI (`role="button"` senza nome): vale per ogni popover non modale del registry, non è di questo blocco; la prova di posizione chiude l'elenco prima di finire.

**Limiti scritti.** La tastiera simulata di `userEvent`, scrivendo un segnaposto per esteso, fa nascere la pillola ma non chiude l'elenco; con la tastiera vera si chiude (provato a parte). Il trascinamento non ha un equivalente da tastiera: accanto c'è sempre l'elenco che si apre scrivendo. Il nome del dato sulla pillola è un `title` nativo, non il `tooltip` del registry.

## 74. Il testo con segnaposto dopo l'uso in Anagrafe (proposta #101, 2026-10-12)

Anagrafe ha adottato il blocco in una scheda con sei testi, fascia e tab ferme, e ha riportato nove punti. Sei sono correzioni senza scelte; tre li ha decisi Francesco su varianti rese e fotografate.

**La colonna laterale la dà il guscio, sotto la fascia e accanto alle tab (punto 2, variante B).** La scena teneva la colonna dei dati con `sticky top-0 max-h-svh`, che nel guscio finisce sotto fascia e tab; l'altezza giusta la pagina non la conosce. Rese tre forme a 1440×900, pagina scorsa di 1500px. (A) La forma di shadcn, `sidebar-15`: colonna a tutta altezza accanto alla fascia; la più semplice, ma sale sopra il livello delle azioni di pagina. (B) Del guscio, sotto la fascia e accanto alle tab. (C) Della pagina, dentro la tab, sotto fascia e tab, con una variabile pubblicata dal guscio e aggiornata da chi mette le tab ferme: la forma chiesta alla lettera, e la più fragile. Scelta B: `ColonnaLaterale`, esportato da `app-shell.tsx`, che la pagina dichiara in qualunque punto e il guscio rende con un portale, come la fascia. Stando accanto alle tab e non sotto, l'altezza delle tab non conta più. **L'altezza «finestra meno fascia» senza `calc`**: la colonna è `sticky top-0 h-svh`, parte da dietro la fascia (`-mt-12`) e disegna da sotto (`pt-12`), le stesse 12 unità di `h-12`. Sotto `@4xl` (896px) del contenitore la colonna sale sopra il contenuto, alta al più `max-h-96`, e scorre con la pagina. Il contenuto del guscio ha ora due `div` in più attorno: il contenitore della soglia e la riga. È una `section` con `aria-label` e non un `aside`: sta dentro il `main`, dove un `complementary` non può stare.

**Nell'elenco: intestazioni di gruppo, e la nota al posto del trattino (punti 5 e 6, variante 1).** Con «Tutti i dati» due «Nome» di gruppi diversi erano identici. Rese tre forme: (1) il nome del gruppo come intestazione, e il motivo del valore mancante al posto del trattino; (2) «Prodotto · Nome» nella riga piccola e la nota come terza riga; (3) gruppo nella riga piccola e nota in un tooltip. Scelta la 1. Il 12 ottobre la nota era stata tolta dall'elenco perché, con nome, badge e nota, una voce senza valore occupava tre righe; al posto del trattino ne occupa due, tre se la nota va a capo. Scelto un gruppo dal filtro le intestazioni non compaiono. Il `title` nativo non c'è più.

**Sulla pillola gialla gruppo e nome, e la nota in un tooltip (punti 5 e 6, variante P1).** Scartata P2 (solo il nome, gruppo e motivo nel tooltip): due «Nome» restano uguali finché non ci si ferma sopra. Il tooltip si apre col puntatore e sulla pillola selezionata, con le frecce o col dito; sulla grigia dice gruppo e nome del dato, sulla rossa niente. È uno solo per campo, ancorato alla pillola: le pillole sono DOM dell'editor e non possono essere il `TooltipTrigger` del registry. Le classi sono quelle di `TooltipContent`, con la freccia a `-translate-y-1/2` invece di `translate-y-[calc(-50%-2px)]`, che in `blocks/` il gate rifiuta. A elenco dei suggerimenti aperto non si mostra.

**Sola lettura (punto 1): `readOnly`, come nella `textarea`.** `contenteditable="false"`, `aria-readonly`, contrasto pieno. Due cose che l'editor non fa da sé: toglie il `tabindex` a un'area che non si modifica, e il blocco lo rimette; e **in WebKit ciò che si scrive va dov'è la selezione, non dov'è il fuoco**. Arrivati col `Tab` sul testo di sola lettura, la selezione restava nel campo di prima e i tasti finivano lì (misurato con tasti veri: «prima» → «primaabc»). Al fuoco il blocco porta la selezione nell'area. `inserisci` in un campo che non si modifica non fa niente: prima scriveva anche in un campo disabilitato.

**Gli spazi dentro le graffe (punto 8).** Il motore di Anagrafe toglie gli spazi (`binding.py`, `grezzo.strip()`), quindi `{{ famiglia.nome }}` è un dato valido e mostrarlo come testo semplice era falso. La forma di serie li ammette, la voce si cerca senza spazi, e il valore resta com'è scritto: il blocco non riscrive un testo salvato.

**Il `Tab` in WebKit (punto 9).** Non dipende da `draggable`: il WebKit di Playwright, come Safari con le impostazioni di serie, salta ogni `<button>` senza `tabindex` scritto (un bottone nudo, con e senza `draggable`, saltato; con `tabindex="0"`, raggiunto). I `Button` del registry non ne soffrono perché Base UI il `tabIndex` lo scrive. Le voci dell'elenco sono `<button>` resi da `Item`: ora hanno `tabIndex={0}`. Vale per ogni `<button>` scritto a mano in un blocco.

**Gli altri.** L'elenco allungava la pagina (punto 3): il contenitore che scorre non era posizionato, e i testi per i lettori di schermo uscivano dal ritaglio; in un riquadro alto 320px la pagina era 1636px su 900, ora 900. `inserisci` con un prefisso appena scritto lo sostituisce (punto 4): «x {{{{qualifica.norma}}» → «x {{qualifica.norma}}»; vale solo se il testo inserito comincia col prefisso e il filtro è di una parola. `disabled` sull'elenco (punto 7).

**Dalla verifica di Francesco, a PR aperta.**
- **La pillola senza valore non è gialla: è neutra, col bordo tratteggiato e senza fondo (variante B fra tre rese).** Il giallo diceva «qualcosa non va», ed era giallo anche «cambia da una variante all'altra», che è normale. Ora si legge come un posto che si riempirà, e il rosso resta il solo segnale d'errore. Scartate: gialla com'era; grigia col nome in corsivo (si distingue poco da un valore vero); una voce che si dichiara «da sistemare» e diventa gialla (un campo in più sulle voci).
- **L'elenco dei dati scorre con `ScrollArea`.** Nella colonna laterale la barra nativa dell'elenco stava a fianco di quella della pagina, due barre uguali. Con la barra sottile del design system si distinguono. Due cose pagate: il `Viewport` di `ScrollArea` è alto `size-full`, e **una percentuale non vale dentro un riquadro che ha solo un'altezza massima** (`max-h-svh`, `max-h-96`): l'elenco usciva dal fondo del riquadro. L'altezza gli arriva come elemento flex (`flex-1 min-h-0` sul figlio, dal `className` della radice). E ciò che scorre è un posto in più nel giro del `Tab`, prima delle voci: è il comportamento di Base UI, lo stesso di `calendario` e `split-view`.

**Tre aggiunte di Anagrafe alla stessa proposta.**
- **`secondaria` sulla voce (punto 10).** Le `voci` decidevano insieme cosa si propone e cosa è valido: per tenere l'elenco a 19 righe invece di 77 l'app doveva togliere le voci poco usate, e un segnaposto valido scritto a mano diventava rosso; Anagrafe aveva finito per vietare sul server ciò che l'elenco non mostrava. Una voce con `secondaria: true` vale per lo stato e il valore della pillola e **non si propone per prima, ma si trova**: nell'elenco che si apre scrivendo compare appena si scrive un filtro, e una riga in fondo dice quante ce ne sono («Altri 58 dati: scrivi per cercare»); in `TestoSegnapostoElenco` compare cercandola o col bottone «Mostra altri N dati». La prima stesura, `nascosta`, la toglieva del tutto dagli elenchi, ed era ciò che la issue chiedeva; Francesco l'ha corretta: **un dato che esiste si deve poter inserire anche se il suo valore non è ancora definito**. Scelto il campo sulla voce e non una seconda prop (`riconosciute`): l'elenco è uno, e lo leggono due componenti.
- **Le tre graffe (punto 11).** `{{{a}}}` rendeva `{`, una pillola grigia e `}`; chi legge la stringa da sinistra apre alla prima graffa e trova un segnaposto sbagliato (`{a`). Era l'unico caso in cui una pillola non rossa veniva respinta al salvataggio. La regola: un segnaposto preceduto dal suo stesso carattere d'apertura non è un segnaposto, e resta testo. Sta in `segnapostoIn`, non nella `forma`: vale per ogni forma e non chiede un lookbehind, che su un Safari vecchio romperebbe il modulo intero. Guarda **solo davanti**: `{{a}}}` è un segnaposto seguito da una graffa, e il motore di Anagrafe lo accetta. Una graffa scritta davanti a una pillola già fatta la riporta a testo.
- **La nota anche nell'elenco che si apre scrivendo (punto 6).** Al posto del trattino, con più posto di un valore (`max-w-2/3`).

**La #70 resta rinviata.**

## 75. La barra di scorrimento predefinita (proposta #103, 2026-10-12)

Il design system non aveva un aspetto per le barre di scorrimento: la barra sottile esisteva solo dentro `scroll-area`, e tutto il resto (la pagina, le tabelle, i menu: 17 file fra `ui/` e `blocks/`) scorreva con quella del sistema. Il rilievo è nato nella colonna laterale del guscio, dove la barra dell'elenco e quella della pagina stavano affiancate. Francesco: una barra sola, quella sottile del design system, in verticale e in orizzontale, in tutta l'app.

**Le proprietà standard del CSS, in una regola del tema (variante A, alla seconda scelta).** La pagina scorre con la finestra e non può passare dal componente, quindi la regola sta nel tema e vale per ogni barra nativa: `scrollbar-width: thin` e `scrollbar-color`. Rese e fotografate due forme in Chromium e WebKit. (A) Le proprietà standard: colore del tema, larghezza e forma decise dal browser (11px e squadrata in Chromium), e **quando si vede lo decide il sistema**. (B) `::-webkit-scrollbar`, la copia al pixel della barra di `scroll-area`: 10px, arrotondata, uguale per tutti, ma **sempre visibile e con 10px occupati** in ogni area che scorre. Francesco ha scelto prima B; vista implementata ha chiesto che il cursore comparisse solo durante lo scorrimento, e la scelta è passata ad A. Quel comportamento è del sistema operativo e il CSS non lo accende: B lo spegne, A lo lascia com'è. Scartata anche una terza strada, B con uno script che mostra il cursore mentre si scorre: ogni app dovrebbe avviarlo, e i 10px resterebbero occupati a cursore nascosto.

**Cosa vuol dire «lo decide il sistema».** Su un Mac col trackpad la barra compare solo scorrendo e non occupa posto; con un mouse collegato (impostazione «automatico», quella di serie) o su Windows resta visibile, sottile. Non è uguale per tutti, ed è il prezzo accettato.

**La regola sta nel livello `base`.** Una regola del tema scritta fuori dai livelli vince su ogni utility, qualunque sia la specificità: `* { scrollbar-width: thin }` rimetteva la barra alla sidebar, che shadcn nasconde con `no-scrollbar`. Si è visto nella prima foto della variante A, dove la sidebar aveva un cursore. Dentro `@layer base` le utility vincono. La classe con cui Base UI nasconde la barra nativa di `scroll-area` sta fuori dai livelli, e vince comunque.

**Il cursore è più scuro di quello che `scroll-area` aveva, e `scroll-area` lo segue.** Col colore dei bordi faceva 1,27:1 sul fondo di pagina e 1,36:1 sulla card. Ora è il testo attenuato al 55%: 2,17:1 sulla pagina, 2,23 sulla card, 3,16 e 3,06 in scuro. Nella sidebar, scura in entrambe le modalità, quel grigio farebbe 1,86:1: lì è il testo della sidebar al 35%. Il colore sta in `--scrollbar-thumb`, e il cursore di `scroll-area` passa da `bg-border` a `bg-(--scrollbar-thumb)`.

**La barra di `scroll-area` compare mentre si scorre o col puntatore sul riquadro.** Prima restava sempre visibile; ora segue la stessa idea delle barre native. Base UI mette `data-scrolling` e `data-hovering` sulla barra: è solo la stringa di classi.

**La variabile è dichiarata su `:root`, `.light`, `.dark` e sulla sidebar, non solo sulla radice.** Un valore con dentro un `var()` si risolve sull'elemento che lo dichiara: dichiarato solo sulla radice, dentro un sottoalbero `.dark` il cursore resterebbe del colore chiaro. Senza errore.

**Non è un token di colore della palette.** È un `color-mix` di due token che ci sono già, scritto dal generatore nel blocco delle barre. `check:registry` controlla che il tema lo dichiari, come `grid-cols-termine`: con un tema che non ce l'ha il cursore di `scroll-area` è trasparente.

**`scroll-area` resta, per ciò per cui è nato.** Un riquadro che scorre senza controlli dentro deve essere raggiungibile da tastiera. Non serve per avere la barra sottile: l'elenco di `tassullo-testo-segnaposto`, che lo montava dalla `v2.0.9` solo per quello, torna allo scorrimento nativo e perde il posto in più nel giro del `Tab`.

**Un difetto della tabella, uscito con la variante B e corretto comunque.** Con `altezza="ferma"` e poche righe il riquadro è alto quanto la tabella (§71). Se la tabella scorre anche di lato e la barra occupa posto, le righe non entrano più e il riquadro scorre in verticale di quanto è alta la barra (WebKit con la barra da 10px: `scrollHeight` 182 su `clientHeight` 173). Vale per chiunque abbia le barre sempre visibili, cioè con un mouse. Il tetto ora conta l'altezza della barra orizzontale.

**Misure e limiti.** Il Chromium delle prove nasconde ogni barra, e il WebKit di Playwright le ha a scomparsa: nessuno dei due motori del gate vede una barra che occupa posto, quindi la correzione della tabella non ha oggi una prova nel gate (l'aveva con la variante B, dove falliva sul codice di prima). La prova `Barra predefinita, prova` legge le proprietà risolte: `thin`, il colore che cambia nel sottoalbero scuro, `none` con `no-scrollbar` e nel `Viewport` di `scroll-area`. Con la variante B, tutte le 539 scene in WebKit con e senza la regola: stesse 82 fallite (popup aperti, guardie di fuoco di Base UI, fuori dal gate).

## 76. Testo con segnaposto e colonna laterale dopo l'adozione (proposta #107, 2026-10-12)

Anagrafe ha adottato la `v2.0.10` e ha riportato undici punti. Tre sono difetti, ognuno con una prova che sul codice di prima fallisce in Chromium e in WebKit; due sono scelte di forma, che la proposta lasciava al design system e che Francesco ha poi corretto provandole nello Storybook del ramo.

**La voce evidenziata si ricorda per `testo`, non per posto (punto 1).** Era un indice nell'elenco filtrato. Se l'app rilegge le `voci` a elenco aperto (dopo un salvataggio) e una voce sparisce, l'indice indica un'altra voce e `Invio` inserisce quella: nella prova, attiva «Linea», tolta la voce prima, attiva «Norma». Ora lo stato è il `testo` della voce e il posto si ricava a ogni resa; se la voce non c'è più si torna alla prima. Verso cmdk i valori restano i posti: cambiano insieme all'elenco, quindi il valore passato esiste sempre.

**Il puntatore vince sulla selezione (punto 2).** Il tooltip della pillola leggeva `selezionata ?? indicata`. Ora `indicata ?? selezionata`: si legge la nota di dove si sta guardando, e tolto il puntatore torna quella della selezionata. Scartati due tooltip distinti: il tooltip è uno per campo per costruzione (§74).

**Nell'elenco che si apre scrivendo ogni voce è su due righe, come nell'elenco dei dati (punto 3, variante C fra cinque rese, scelta da Francesco).** Il nome aveva `truncate` e cedeva il posto alla nota (`max-w-2/3`) e al valore (`max-w-1/2`): quattro voci che finiscono diverse si leggevano uguali. La prima correzione teneva la riga (nome a capo a sinistra, valore grigio a destra, nota sotto il nome); Francesco, provandola: «si fa fatica a distinguere il valore dal nome del campo». Rese e fotografate, in chiaro e in scuro, quattro forme: (A) il valore come pillola a destra; (B) tutto in colonna, il nome e sotto in piccolo valore o nota; (C) come l'elenco dei dati, in piccolo il nome e sotto in evidenza il valore, o al suo posto la nota; (D) nome in grassetto e valore piccolo a destra. Scelta C: nome e valore si distinguono per misura e peso, niente si taglia, e i due elenchi dello stesso blocco parlano allo stesso modo. Scartato il taglio in mezzo che tiene la coda: il CSS non lo sa fare.

**Il tooltip tiene la nota che aveva finché non è uscito.** Trovato da Francesco provando: passando da una pillola con la nota alla rossa, che non ne ha, compariva per un istante un riquadro nero vuoto. Il contenuto e l'ancora si leggevano dalla pillola di adesso, e mentre il tooltip sfumava erano già vuoti. C'era dalla `v2.0.9`. Ora la nota in mostra, con la sua pillola, è uno stato che cambia solo quando c'è una nota nuova.

**Sotto soglia la colonna laterale sta sopra il contenuto, non accanto (punto 5, seconda stesura, dopo la prova di Francesco).** Sotto `@4xl` (896px di contenuto, cioè una finestra fino a 1152px con la colonna di navigazione aperta) la colonna saliva in cima alla pagina. Tre difetti misurati da Anagrafe: spingeva giù tab e bottone, a pagina scorsa si apriva fuori vista (a 1000×700 con 60px di corsa la cima era a −12px), e alta al più `max-h-96` mostrava due dati.

La prima stesura era uno `Sheet` da destra, la forma di shadcn e la stessa con cui la colonna di navigazione diventa un pannello sotto i 768px. Francesco l'ha provata e scartata per tre ragioni: la pagina resta scurita, **non si trascina** (il velo copre la pagina, §73), e il pannello è fisso alla finestra, quindi esce dal guscio. Con lo `Sheet` sono usciti anche `onChiudi`, la lettura della soglia in JavaScript (`ResizeObserver`) e il rimontaggio del contenuto passando la soglia: tre cose che servivano solo a lui.

Ora la colonna sta **dov'è quando è affiancata** (a destra, sotto la fascia, alta fino in fondo alla finestra, ferma mentre la pagina scorre), ma sopra il contenuto invece che accanto: non lo stringe, non lo scurisce, e la pagina sotto si usa. **Mentre un suo dato è in volo la colonna sparisce** (Francesco: «altrimenti non vedo tutto il testo e il punto esatto dove inserirlo») e torna al rilascio. Scartati anche: il cassetto di `tassullo-responsive-dialog` (sulla scrivania è un dialogo al centro, e la sua soglia è la finestra); abbassare la soglia e stringere ancora il contenuto (una pagina scritta con le soglie della finestra, dentro 400px, rende il ramo sbagliato).

**Com'è fatta: solo CSS, e lo stesso DOM.** Sotto soglia la riga è una griglia di una cella, e contenuto e posto della colonna ci stanno tutti e due (`col-start-1 row-start-1`); il posto è allineato a destra (`justify-self-end`) ed è la stessa `sticky top-0 -mt-12 h-svh pt-12` della forma affiancata. Da `@4xl` la griglia torna la riga di prima. Niente rimontaggio passando la soglia, nessuna prop nuova. Tre cose pagate:
- **`position: fixed` non si può usare**, e nemmeno serve: dentro un contenitore di container query un elemento `fixed` si misura sul contenitore, non sulla finestra.
- **`isolate` sul contenitore.** La colonna parte da dietro la fascia e ha `z-10` per stare sopra ciò che la pagina tiene fermo. La fascia ha anche lei `z-10`, e senza un piano a sé la colonna, che viene dopo, la copriva, bottone compreso (visto nella prima foto: il bottone che la chiude era sotto). Il contenitore di una container query non fa da piano a sé nel Chromium e nel WebKit provati: `isolate` lo dichiara.
- **La colonna in volo è trasparente e senza puntatore, non tolta.** Togliere dal DOM, o nascondere con `display: none`, l'elemento da cui parte un trascinamento lo può annullare. Con `opacity-0` e `pointer-events-none` il trascinamento continua e il rilascio arriva a ciò che la colonna copriva. Lo stato si accende un attimo dopo `dragstart` (`setTimeout`), perché il browser fotografa lì ciò che si trascina. Sta su `data-trascina` della radice, e il posto lo legge con `has-data-trascina:`; affiancata, la colonna non copre niente e resta dov'è.

Cosa costa, scritto. La colonna copre i 320px di destra del contenuto, compresa la coda della fascia delle tab: si rivedono togliendola. Su un telefono copre quasi tutto. Una pagina che la monta di serie, in una finestra stretta, si apre con la colonna sopra: lì conviene aprirla da un bottone. Misure a 1000×700, pagina scorsa di 60px, in Chromium e WebKit: colonna da 48 a 700px (72 in touch), tab ferme, 6 dati in vista (3 in touch), testi larghi quanto prima.

**I dati si mostrano sempre tutti: le voci secondarie non ci sono più (Francesco, provando; rettifica §74).** Con la `v2.0.9` una voce `secondaria` non si proponeva per prima: compariva cercandola, o col bottone «Mostra altri N dati», e Anagrafe marcava così i dati senza valore per tenere l'elenco a 19 righe invece di 77. Francesco: devono vedersi sempre tutti, nella tendina e nell'elenco, **perché chi scrive una scheda la può finire mentre un altro reparto prepara i valori**, e un dato che non vede non lo cita. Il filtro per gruppo e la ricerca bastano a tenere corto ciò che si guarda. `secondaria` sulla voce, `altri` sul campo e `altri` e `meno` sull'elenco **sono tolti anche dai tipi**. La prima stesura li lasciava accettati e senza effetto, per non rompere la compilazione di chi è sulla `v2.0.10`; Francesco: «li mostriamo tutti e basta», e lo si scrive nel prompt di adozione. È la sola cosa di questa versione che **rompe chi aggiorna**: un'app che passa `secondaria: true` non compila finché non lo toglie. Tolti anche il bottone, la riga in fondo alla tendina e la dipendenza da `button`; `mostraAltri`/`onMostraAltri`, scritti per il punto 11 nella stessa sessione, non sono mai usciti.

**Trascinando un dato segue il puntatore una pillola, e il punto di rilascio si vede (Francesco, provando).** «Riesco a inserirlo a inizio o fine frase e basta»: l'immagine che il browser trascina di suo è la voce intera dell'elenco, larga 280px, e copriva il testo e il segno del punto di rilascio, che era una riga di 1px del colore del testo. Ora `setDragImage` dà una pillola col valore, sotto e a destra del puntatore, e il segno è largo 2px e del colore del marchio. Il punto in sé era già esatto: col mouse vero, rilasciato fra «a mano» e « o a spruzzo», il testo diventa «a mano{{qualifica.norma}} o a spruzzo», in Chromium e in WebKit. Sopra una pillola il dato le va accanto; in WebKit sempre prima, anche dalla metà destra (12 casi su 24 misurati): aperto.

**La larghezza non segue la densità (punto 6).** `w-80` sono 80 unità di `--spacing`: 320px in normale, 480 in touch. Ora `w-xs`, 320px nelle due densità. La colonna di navigazione invece segue la densità, ed è voluto (256 e 384px): lì il rail deve contenere una voce da 48px. Per la colonna laterale conta il contenuto che resta alla pagina: a 1440px in touch passa da 576 a 736px.

**`id`, `ref` e gli altri attributi vanno alla radice (punto 4).** Le prop di `ColonnaLaterale` sono quelle di una `section`, meno `aria-label`, che è `etichetta`. La radice è la stessa `section` nelle due forme, quindi `aria-controls` dal bottone della pagina la trova sempre.

**La forma di serie sta in un file senza React (punto 7).** `lib/segnaposto.ts`, nello stesso item: `FORMA_SEGNAPOSTO`, `SPAZI_SEGNAPOSTO` (i 24 caratteri di `[^\S\n]`, uno per uno) e `nomeSegnaposto`. In un file a parte e non esportata dal blocco per due ragioni: chi controlla su un server non deve importare Tiptap per leggere un'espressione, e una funzione esportata da un file di componenti rompe la regola `react-refresh` del lint delle app. Una prova guarda ogni punto di codice di Unicode, con e senza il flag `u`: 24, quelli scritti. **`shadcn add` toglie tutto ciò che sta prima della prima istruzione**, quindi l'elenco dei caratteri sta sotto la prima costante, non in testa al file.

**Lo stato dell'elenco si può tenere fuori (punto 11).** `gruppo`/`onGruppo` (`null` è «tutti»), `ricerca`/`onRicerca`, `mostraAltri`/`onMostraAltri`. Senza, l'elenco li tiene da sé come prima. Un gruppo che fra le voci non c'è vale «tutti»: prima un gruppo sparito lasciava l'elenco vuoto.

**«Nessun dato» in tutti e due gli elenchi (punto 8).** La tendina diceva «Nessuna voce».

**Misure e limiti.** Con mouse e tasti veri (Playwright, Chromium e WebKit, chiaro e scuro, normale e touch, contro lo Storybook di sviluppo): la colonna sopra il contenuto a pagina scorsa, un dato trascinato e rilasciato in un punto del testo che la colonna copriva, la scrittura nel testo a colonna aperta, la chiusura dal bottone della fascia. **Il clic simulato su un bottone della fascia riporta la pagina in cima**: dà il fuoco da programma, la radice ha `scroll-padding-top` alto quanto la fascia, e il browser scorre per togliere il bottone da sotto. Vale per `userEvent.click` e per `locator.click()` di Playwright; col mouse vero non succede. Le prove cliccano senza fuoco, o alle coordinate. In WebKit il `Tab` da tastiera su un bottone della fascia, a pagina scorsa, la fa risalire di 86px: c'era già, ed è aperto.

## 77. Testo con segnaposto: trascinare un dato già nel testo, il segno di rilascio, lo spazio accanto alla pillola (proposta #110, 2026-10-12)

Anagrafe ha adottato la `v2.0.11` e ha riportato quattro punti, tutti dentro `TestoSegnaposto`. Per ognuno c'è una prova che sul codice di prima fallisce in Chromium e in WebKit.

**Il segno di rilascio lo disegna il blocco, e legge il punto dalla stessa funzione del rilascio (punto 2).** Il plugin `Dropcursor` di Tiptap chiede all'editor dove metterebbe *lui* ciò che si trascina (`dropPoint`). Nello spazio vuoto attorno al testo la risposta è «una riga nuova», e il segno era orizzontale, largo quanto il campo (1098×2px in un campo di 1120). Ma lì `handleDrop` del blocco mette il dato in coda alla riga più vicina: il segno indicava un punto in cui il dato non cadeva. Scartato configurare il plugin: non ha un'opzione per il punto, e nascondere col CSS `.prosemirror-dropcursor-block` avrebbe tolto il segno sbagliato senza mettere quello giusto. Ora `Dropcursor` non c'è più: `doveCade` dice il punto, e la leggono sia il segno (`dragover`) sia `handleDrop`. Il segno è uno solo, verticale, `data-slot="testo-segnaposto-rilascio"`, alto quanto la riga, largo `w-0.5` (2px, 3 in touch) e del colore del marchio.

**Dove cade un dato nello spazio vuoto.** Sotto l'ultima riga, in coda a quella. Sopra la prima, **al suo inizio** (non in coda: chi lascia un dato sopra il testo lo vuole davanti). Fra due righe, dove il browser risponde una posizione fuori dal testo, in coda a quella di sopra. Sopra e sotto il testo il punto si decide dalla posizione del puntatore rispetto alla prima e all'ultima riga, non da `posAtCoords`: misurato col mouse vero, nello spazio sopra la prima riga Chromium rispondeva l'inizio della riga e WebKit la posizione dopo la prima pillola (segno a x=27 contro x=92).

**Una pillola presa senza essere selezionata si duplicava (punto 4).** In `handleDrop`, con `spostato`, si chiamava `tr.deleteSelection()`; ma una pillola trascinata senza selezionarla non è la selezione, quindi non si toglieva niente e ne compariva una seconda. Solo nello spazio vuoto, perché dentro il testo il rilascio lo faceva l'editor. Ora si toglie `view.dragging.node`, come fa l'editor, e la selezione solo se non c'è. **Il campo `node` non è nei tipi dichiarati di `prosemirror-view`** (1.42.3): si legge con una conversione di tipo, e `Spostare una pillola, prova` lo tiene fermo.

**L'immagine in volo è la stessa per le due provenienze (punto 1).** Per una pillola presa dal testo il browser trascinava la pillola intera, centrata sul puntatore: copriva un segno largo 2px (confermato da Francesco in un browser vero). Ora `setDragImage` dà la pillola piccola, sotto e a destra del puntatore, come dall'elenco. Il gestore sta nel plugin del blocco e arriva dopo quello dell'editor, che ha già scritto in `view.dragging` cosa si trascina: vale per una pillola sola, non per un tratto di testo selezionato. L'immagine non entra in una schermata: la prova legge ciò che il blocco consegna a `setDragImage`.

**Lo spazio automatico (punto 3, scelta di Francesco).** La pillola ha `mx-px`, bordo e `px-1`: dalla lettera al valore ci sono 6px senza spazio e 9,7 con lo spazio, e a occhio non si distinguono; nel documento usciva «parolaValoreparola». Inserendo un dato accanto a una lettera o a una cifra il blocco mette uno spazio da quella parte. Non accanto alla punteggiatura, a uno spazio che c'è già, all'inizio o alla fine della riga. Vale per i tre modi: l'elenco che si apre scrivendo, `inserisci` (il clic nell'elenco accanto), il trascinamento. Quattro cose decise in sessione:
- **Anche accanto a un'altra pillola.** La proposta dice «una lettera o una cifra»; ma una pillola nel documento è un valore, e due attaccate escono «Malta R4EN 1504-3». Chi le vuole attaccate cancella lo spazio.
- **Il cursore resta subito dopo il dato, prima dello spazio aggiunto.** Così una virgola scritta subito dopo si attacca al dato, e una parola chiede il suo spazio come sempre.
- **`inserisci` aggiunge lo spazio solo se il testo è un segnaposto, quello e basta.** Un testo qualunque entra com'è, come prima. Un dato ora entra già come pillola, non come testo che poi lo diventa.
- **Un dato inserito è una transazione sola, con `closeHistory`.** Un solo `Ctrl+Z` toglie il dato insieme ai suoi spazi, e non ciò che si era scritto un attimo prima. Dopo la scelta dall'elenco che si apre scrivendo, Annulla rimette il prefisso e il filtro, e l'elenco si riapre. Ciò che si scrive entro mezzo secondo *dopo* il dato, attaccato a lui, entra invece nello stesso passo: è la regola di sempre della cronologia.

**Spostare una pillola già nel testo.** Dove arriva vale la regola dell'inserimento. Dove stava, lo spazio rimasto di troppo si toglie: due spazi di fila, uno spazio a inizio o fine riga, uno spazio davanti a punteggiatura che chiude (virgola, punto, parentesi chiusa). La prima stesura toglieva solo il doppio spazio, e col mouse vero su un testo normale restava «conforme alla , classe»: quattro pillole su cinque del testo di prova sono seguite da una virgola o da un punto. **Prima si mette e poi si toglie**: nell'ordine inverso, una pillola lasciata dov'era perdeva lo spazio che aveva davanti alla punteggiatura («alla,[pillola]»). Così la pillola lasciata dov'era, davanti o dietro di sé, dà lo stesso testo. È una transazione sola: un Annulla la rimette al suo posto. Col tasto che copia (`Alt` su Mac, `Ctrl` altrove) non si toglie niente. Dopo il rilascio il cursore è dopo la pillola; prima l'editor la lasciava selezionata, col suo tooltip aperto.

**Ciò che non è un dato solo.** Dentro il testo lo mette l'editor, come prima. Nello spazio vuoto va in coda alla riga, com'è scritto, senza spazi aggiunti: anche più righe, che prima l'editor metteva in righe nuove mentre il segno indicava altro.

**Misure e limiti.** Con mouse vero (Playwright, Chromium e WebKit, contro lo Storybook di sviluppo, scena `Con Elenco Dei Dati`): una pillola mai selezionata trascinata sotto il testo, 5 pillole prima e 5 dopo; segno sempre 2×16px, mai il vecchio; sopra il testo segno a x=27 nei due motori; un dato dall'elenco lasciato dentro «strutture» dà «strut {{qualifica.norma}} ture». Sopra una pillola il dato le va accanto, e in WebKit sempre prima: aperto da §76, non toccato. In sola lettura il segno non compare.

**Conferma (2026-10-13).** Francesco ha confermato la decisione rimasta aperta di questa voce: **ciò che si lascia sopra il testo va all'inizio della prima riga**, non in coda. Delle altre due prese in sessione e rimaste «da confermare», lo spazio accanto a un'altra pillola e lo spazio tolto davanti alla punteggiatura dove stava una pillola spostata, la regola è ora quella per lato di §78, confermata lo stesso giorno.

**Conferma del cursore (2026-10-13).** Francesco ha confermato anche la quarta decisione di sessione di questa voce: **dopo lo spostamento il cursore sta dopo la pillola**, che prima restava selezionata col suo tooltip aperto. Con questa le decisioni di sessione della proposta #110 sono tutte confermate.

## 78. Testo con segnaposto: lo spazio lato per lato, e lo spazio mentre si scrive (proposta #115, 2026-10-13)

Anagrafe ha adottato la `v2.0.12` e ha riportato due casi in cui il documento esce ancora con le parole attaccate. Per ognuno c'è una prova che sul codice di prima fallisce in Chromium e in WebKit.

**La regola dello spazio è per lato (punto 1).** La #110 diceva «non accanto alla punteggiatura», e il blocco la applicava uguale dai due lati (§77). Ma i due lati non sono uguali: prima di una virgola il dato sta attaccato («Valore,»), dopo una virgola no («parola,Valore» è l'errore). La regola nuova, chiesta da Anagrafe e confermata da Francesco nella consegna:
- **Prima del dato** lo spazio si mette sempre, tranne all'inizio della riga, dopo uno spazio che c'è già, dopo un segno che apre (`(` `[` `«` `“` `‘`) e dopo l'apostrofo.
- **Dopo il dato** si mette sempre, tranne alla fine della riga, prima di uno spazio che c'è già e prima di un segno che chiude o che segue (`.` `,` `;` `:` `!` `?` `)` `]` `»` `”` `’`).

«Sempre» vale alla lettera: anche accanto a una barra o a un trattino («kg/ Valore»), e prima di `%`. Chi vuole il dato attaccato cancella lo spazio. Vale per la tendina, `inserisci`, il trascinamento e lo spostamento di una pillola, che passano tutti da `mettiDato`. Lo spazio accanto a un'altra pillola (§77) resta: è il caso generale.

Quattro cose decise in sessione, **confermate da Francesco il 2026-10-13** insieme alle altre di questa voce:
- **Le virgolette dritte doppie si contano nella riga.** Un `"` non dice da che parte guarda. Si contano quelli che lo precedono nella riga: la prima apre, la seconda chiude, e così via. Quindi `dice "|` attacca il dato e `dice "ciao"|` lo stacca. Scartato guardare il carattere accanto alla virgoletta, come fanno i programmi di scrittura: su `"|"`, due virgolette vuote col cursore in mezzo, sbagliava la seconda. Il conto sbaglia se nella riga c'è un `"` spaiato, per esempio i pollici: lì si corregge a mano.
- **L'apostrofo, dritto o curvo, tiene il dato attaccato.** `l'` e `l’` prima del dato non prendono lo spazio; il dritto nemmeno dopo. In un testo italiano `'` e `’` sono quasi sempre un'elisione, e le virgolette semplici di chiusura sono rare: «‘parola’Valore» resta attaccato e si corregge a mano.
- **Ai segni che seguono si aggiunge `…`.** La proposta non lo nomina; si comporta come il punto.
- **Le graffe non sono fra i segni.** `{` e `}` attaccate a un segnaposto ne cambiano il senso (§74), quindi prendono lo spazio come ogni altro carattere.

**Dove stava una pillola spostata** si toglie lo spazio «che un dato lì non avrebbe preso»: `togliDato` legge le stesse due funzioni dell'inserimento. In più rispetto a §77 toglie lo spazio rimasto dopo un segno che apre: «(Valore e altre)» diventava «( e altre)».

**Una pillola lasciata dov'era non tocca il documento.** In §77 il testo restava uguale perché «metti e poi togli» si annullavano. Con «sempre» non più: una pillola attaccata a mano dopo una virgola, presa e lasciata dov'era, si ritrovava staccata. Ora se il punto di rilascio è subito prima o subito dopo la pillola presa si sposta solo il cursore, e non nasce un passo di Annulla.

**Scrivendo una lettera o una cifra attaccata a una pillola lo spazio si mette da sé (punto 2).** È lo stesso inganno di §77 dal lato di chi scrive: 6px fra lettera e valore, e nel documento «Valoreprosegue». Subito dopo una pillola lo spazio va prima del carattere; subito prima, va dopo, e il cursore resta dopo il carattere, così la parola continua attaccata a sé stessa («Tipo Valore»). Solo lettere e cifre (`\p{L}`, `\p{N}`): la punteggiatura e ogni altro segno si attaccano. Fra due pillole attaccate lo spazio va da tutti e due i lati.

Come è fatto, e perché:
- **`handleTextInput` segna la transazione, `appendTransaction` aggiunge gli spazi.** L'app riceve il testo una volta sola, già con lo spazio: con due `dispatch` di fila `onChange` avrebbe visto passare «Valorep». Scartato riconoscere il testo digitato in `appendTransaction` dall'assenza di altri segni: anche `setContent` e `insertContent` non ne hanno.
- **Un solo Annulla toglie lo spazio e lascia il carattere.** La transazione degli spazi porta `closeHistory`, e `prosemirror-history` (1.5.0) apre un passo nuovo anche per una transazione accodata, perché azzera `prevTime`. Dopo l'Annulla si continua a scrivere attaccati: la lettera seguente non tocca la pillola.
- **Il passo si chiude anche dopo.** Senza, ciò che si scrive entro mezzo secondo finirebbe nel passo dello spazio, e un Annulla lascerebbe «Valorep» togliendo il resto della parola. Lo chiude una transazione vuota con `closeHistory`, mandata dalla vista del plugin quando conta uno spazio in più.
- **Uno spazio cancellato a mano resta cancellato.** Lo spazio nasce da un carattere digitato, non da un controllo del documento: una cancellazione non lo fa rinascere. Scartato tenere il documento «sempre staccato» a ogni transazione, proprio per questo.

**Incolla.** Ai due capi di ciò che si incolla vale la regola di chi scrive: una lettera o una cifra che tocca una pillola prende lo spazio. Un dato incollato, da solo o in testa o in coda a un testo, prende gli spazi di un dato inserito (punto 1): chi copia una pillola e la incolla dopo una virgola si aspetta ciò che fa il clic nell'elenco. Sono un passo di Annulla a sé: un `Ctrl+Z` toglie gli spazi e lascia l'incollato. Un testo trascinato da fuori che non è un dato resta com'è (§77).

**Metodi di immissione.** Mentre si compone un carattere (un accento fatto con un tasto morto, la dettatura, una tastiera a schermo che compone parola per parola) il blocco non tocca niente: cambiare il testo attorno a una composizione la interrompe. `apply` tiene da parte il tratto composto, una composizione alla volta, riconosciuta dal numero che `prosemirror-view` mette nella transazione. A `compositionend` più un giro di eventi si guardano i capi di quel tratto con la stessa regola. Il giro di eventi serve perché i cambiamenti rimasti l'editor li legge in un microtask dopo `compositionend`. Le lettere accentate della tastiera italiana sono tasti normali e non passano da qui.

**Un segnaposto scritto a mano per intero resta dove lo si scrive**, anche attaccato a una parola: chi scrive le graffe sa cosa sta scrivendo, e la proposta non lo chiede.

**Tre casi trovati mettendo la pillola in ogni posizione.** A lavoro finito Francesco ha chiesto di provare la pillola «un po' ovunque» per cercare i casi dimenticati. In ogni posizione di nove testi la regola torna (misure sotto); tre casi sono usciti dalle operazioni di contorno, tutti dello stesso inganno, e sono corretti:
- **Lo spazio messo per una lettera se ne va con lei.** Scritta una lettera dopo una pillola e cancellata con `Backspace`, lo spazio restava: «Valore » in coda, e con una virgola «Valore ,». Nessuno l'aveva scritto, e accanto a una pillola non si vede. Il plugin tiene il posto degli spazi messi per una lettera scritta, incollata o composta (`tracce`, seguite da una transazione all'altra) e toglie lo spazio quando il carattere accanto viene tolto e al suo posto non c'è una lettera, una cifra o una pillola. Vale anche sostituendo la lettera con un segno. Sta nello stesso passo di Annulla della cancellazione. Lo spazio scritto a mano non è fra le tracce e non si tocca. Scartato togliere lo spazio a ogni cancellazione vicina: tolta la sola prima lettera di «prosegue» lo spazio serve ancora.
- **Unendo due righe vale la regola del dato inserito.** `Backspace` all'inizio di una riga, `Canc` alla fine, o una selezione a cavallo di due righe cancellata: se dove le righe si uniscono una pillola tocca il testo dell'altra riga, prende lo spazio che prenderebbe un dato inserito lì («norma:» più una pillola dà «norma: Valore», una pillola più «, poi» resta attaccata). Chi unisce due righe non ha cancellato uno spazio: ha tolto un a capo. È un passo di Annulla a sé, come gli altri: un `Ctrl+Z` toglie lo spazio e lascia le righe unite. **Sulla stessa riga no**: chi cancella « e » fra pillola e parola ha cancellato anche gli spazi, e restano cancellati.
- **`inserisci` con una selezione su più righe** passava dal ramo del testo qualunque, e il dato usciva attaccato («pr[pillola] seconda»). Ora le righe si uniscono e il dato entra con `mettiDato`.

Lasciati come sono, e perché: cancellata una pillola restano i suoi due spazi, ma lì il testo è testo e si vede; un pezzo di testo trascinato accanto a una pillola resta com'è (§77).

**Misure e limiti.** Prove nel gate, Chromium e WebKit: `Spazio accanto al dato, prova` (46 casi con `inserisci`, ognuno con Annulla), `Spostare una pillola, prova`, `Segno di rilascio, prova`, `Scrivere accanto a una pillola, prova`. Sul codice di prima falliscono tutte e quattro nei due motori. Con loro `Unire due righe, prova` (16 coppie di righe, con `Backspace` e con `Canc`). Con tastiera e mouse veri (Playwright dalla cartella temporanea, contro lo Storybook di sviluppo, scena `Con Elenco Dei Dati`), Chromium e WebKit: tendina dopo la virgola, lettera dopo e prima della pillola, un `Cmd+Z`, punteggiatura, «è», `Backspace` sullo spazio, testo inserito senza tasti, copia e incolla veri, clic nell'elenco dopo il punto e dopo l'apostrofo, trascinamento dall'elenco e spostamento di una pillola dopo il punto; nessun errore in pagina. Solo in Chromium una composizione vera, mandata dal protocollo del browser: «´» poi «é», e una parola composta lettera per lettera. **In ogni posizione**, da uno script fuori dal repository, nei due motori: su nove testi (punteggiatura, virgolette, apostrofi, parentesi, pillole attaccate a mano, spazi doppi, righe vuote) il dato messo in ognuna delle 246 posizioni col clic nell'elenco, al posto di una selezione (213), rilasciato da fuori (246), e ogni pillola spostata in ogni posizione (479): 1184 operazioni per motore contro un calcolo della regola scritto a parte, più le invarianti (nessuno spazio doppio, in testa, in coda, davanti a un segno che chiude o dopo uno che apre che prima non c'era; Annulla che rimette il testo; il resto del testo uguale). Zero differenze; rotta apposta una riga del calcolo, la prova se ne accorge. Con tastiera vera, una lettera, una cifra, una virgola e un incolla in ognuna delle 71 posizioni di quattro testi: 284 operazioni per motore, zero differenze. **Non provati**: una composizione vera in WebKit, che non si può mandare da uno script (lì la provano solo transazioni simulate); la dettatura; Android, dove anche `Backspace` passa da una composizione e lo spazio messo per una lettera non si toglie; Safari vero.

**Conferma (2026-10-13).** Pubblicata la `v2.0.13`, Francesco ha confermato tutte le decisioni prese in sessione, così come sono scritte sopra: le virgolette dritte doppie contate nella riga; l'apostrofo, dritto o curvo, che tiene il dato attaccato; «sempre» alla lettera, anche accanto a una barra o a un trattino e prima di `%`; `…` fra i segni che seguono e le graffe no; l'incolla con la stessa regola ai due capi; le composizioni trattate a composizione finita; il segnaposto scritto a mano che resta dove lo si scrive; lo spazio messo per una lettera che se ne va con lei; le righe unite trattate come un dato inserito. Non sono più «da confermare»: per cambiarle serve una proposta nuova o una richiesta di Francesco.

**Il doppio clic in Safari vero (2026-10-13).** Mettendo la pillola in ogni posizione, in WebKit di Playwright il doppio clic su una pillola in mezzo a un testo appena messo la selezionava soltanto, anche sul codice di prima. Francesco l'ha provato in Safari vero: il doppio clic toglie la pillola e mostra il segnaposto scritto, come deve. Era un effetto dello strumento, non un difetto del blocco. Vale la regola di sempre: ciò che un motore di prova mostra e un browser vero no si controlla nel browser vero prima di correggerlo.

## 79. Le prove aspettano fino a cinque secondi (2026-10-13)

**Il fatto.** Dal 23 settembre il gate ha girato 160 volte in CI. Fino all'11 ottobre nessuna corsa rossa su `main`; fra il 12 e il 13 ottobre tre, tutte su codice che nella sua PR era verde, e tutte per una prova instabile:
- `a247868` (`v2.0.12`): `test:webkit`, WebKit chiuso a metà corsa. Causa mai trovata.
- `da617f8` (`v2.0.13`): `test:a11y`, due asserzioni instabili in una prova nuova. Corrette (PR #117).
- `dd63771`: `test:webkit`, `Colonna Laterale, stretta, prova`. Aspettava l'opacità a 0 dopo una transizione di 150 ms; dopo un secondo era a 0,991508.

**La decisione.** `.storybook/vitest.setup.ts` porta l'attesa di `waitFor` da 1000 a 5000 ms per tutte le prove dei due progetti (`configure({ asyncUtilTimeout })`). 253 attese su 261 usavano il valore di serie senza averlo scelto. Una corsa verde dura uguale, perché `waitFor` esce appena la condizione è vera; una condizione che non si avvera fallisce lo stesso, quattro secondi dopo.

**Cosa è provato e cosa no.**
- Provato: il registro di `dd63771` dice che l'attesa di un secondo è scaduta con la transizione al primo fotogramma. La pagina era ferma da quasi un secondo.
- Provato: l'impostazione arriva alle prove. Una scena che aspetta 2,5 secondi passa nei due motori.
- **Non provato che basti.** Misura in CI, PR in bozza #121 chiusa senza unire: `test:webkit` quaranta volte per modo. Attesa a 1000 ms coi file insieme: 40 verdi su 40, media 38 s. Attesa a 5000 ms coi file insieme: 40 su 40, 39 s. Attesa a 5000 ms coi file uno alla volta: 40 su 40, 94 s. Da solo il gate WebKit non riproduce le corse rosse, nemmeno com'era. Con le venti della misura del 13 mattina sono 140 corse isolate verdi su 140.
- Non provato perché la pagina si fermi. Le tre rosse sono nel gate intero, dove WebKit gira dopo le quattro passate di axe, e tutte su `main`; le corse delle PR sullo stesso codice sono verdi. Tre su otto contro zero su dieci: può essere un caso.

**Scartato.**
- **I file di WebKit uno alla volta**: costa 55 secondi a corsa e la misura non dice che serva.
- **Ripetere da sé la prova fallita** (`retry`): un gate che passa al secondo tentativo non dice più che una prova è instabile.
- **Riprodurre il carico in locale**: con sedici processi di carico su dodici processori sei corse verdi su sei; a priorità bassa la macchina si ferma del tutto.

**Se torna.** Il gate di accessibilità ora nomina la scena fallita e il perché; `test:webkit` lo fa da sé. La misura che manca è il gate intero ripetuto, circa nove minuti a giro: venti giri per variante sono tre ore. Si fa se arriva un'altra corsa rossa che l'attesa lunga non spiega.

## 80. Una modifica di soli documenti salta i gate lenti (2026-10-13)

**Il fatto.** Ogni modifica passava dai tredici gate tre volte: in locale prima della PR (circa 6 minuti), in CI sulla PR (circa 10) e in CI su `main` dopo l'unione (circa 10). Quasi tutto il tempo sta nelle quattro passate di axe e in quella di WebKit. Il 13 ottobre quattro PR di soli documenti, conferme di decisioni e voci di diario, hanno fatto quel giro una dopo l'altra: un pomeriggio, e Francesco ad aspettare.

**La decisione (Francesco, 2026-10-13).** Una modifica di soli documenti non passa dai gate lenti. In CI il workflow guarda i file cambiati e, se sono tutti documenti, lancia `npm run check:statici` al posto di `npm run check`, non installa i browser e non costruisce la style guide. In locale basta `npm run check:statici`, venti secondi. `npm run build` gira sempre.

**Cosa conta come documento.** Un `.md` alla radice del repository o in `docs/`. Lo decide `scripts/solo-documenti.ts`, con un autotest di tredici casi che il workflow lancia a ogni corsa. Sono codice: i `.md` sotto `registry/` e `public/`, che arrivano alle app; i `.mdx`, che sono pagine della style guide; ogni altro file. Un elenco vuoto o che non si riesce a leggere vale «codice»: nel dubbio gira tutto.

**Perché è sicuro.** Nessuna scena e nessun file spedito importa un `.md` (cercato: gli unici riferimenti sono nei commenti). I due controlli che leggono dei documenti sono statici e girano sempre: `check:checklist` legge `CHECKLIST.md`, `check:lint-app` prende la configurazione dal passo 12 di `docs/INTEGRAZIONE.md`. `main` non ha regole di protezione che chiedano un controllo per nome, quindi un passo saltato non blocca un'unione.

**Scartato.**
- **`paths-ignore` sul workflow**: salta tutto il gate, anche i due controlli che leggono i documenti.
- **Un quattordicesimo gate** per l'autotest dello script: lo lancia il workflow nel passo che lo usa, ed è lì che serve.

**Insieme a questa**: le voci di diario e le conferme della stessa sessione vanno in una PR sola, non una per risposta.

## 81. Scheda a blocchi: l'albero, l'elenco fermo accanto al dettaglio, un campo solo per più testi (proposta #125, 2026-10-13)

**Il fatto.** In Anagrafe i testi di una scheda diventano un albero di blocchi, uno alla volta a destra dell'albero. La forma era composta a mano sul banco, con una dozzina di ripieghi. Questa voce copre i punti 1, 2 e 4 della proposta, usciti con la `v2.0.14`; i punti 3, 5 e 6 restano aperti.

**L'albero è una lista con la riga corrente, non un `tree` di ARIA** (deciso in sessione, da confermare). Un `treeitem` non può avere controlli dentro, e ogni riga ha il suo menu; un `treeitem` si «seleziona», mentre qui la riga scelta dice dove si è, come la voce attiva di un indice; e niente si apre o si chiude. Quindi `nav` col nome, liste annidate che dicono il livello da sé, un bottone per riga con `aria-current`, il menu accanto. Dal `tree` si prende la tastiera: una fermata del `Tab`, frecce, `Inizio`, `Fine`. Il bottone di riga è un `button` del blocco e non `Button`: le sei classi che l'app forzava servivano tutte a disfare ciò che `Button` fa.

**Il riordino: la riga intera, senza maniglia, e da tastiera dal menu** (deciso in sessione, da confermare). `@dnd-kit` come `data-table`. Il sensore del mouse parte dopo 6px e quello del dito dopo 250 ms, quindi clic e scorrimento restano tali. Il sensore da tastiera di `@dnd-kit` vuole `Invio` e `Spazio`, che sulla riga scelgono: non c'è, e il blocco aggiunge al menu «Sposta su» e «Sposta giù». Si trascina l'elemento di lista, che contiene le righe interne: un capitolo se le porta dietro. Conta la riga sotto il puntatore e non il centro di ciò che si trascina: un capitolo alto quattro righe, misurato dal centro, cadeva una riga più in là. Gli annunci di `@dnd-kit`, in inglese e pensati per la tastiera, sono spenti. **Sotto un altro padre non si sposta**: è un'altra consegna.

**Il fuoco dopo una voce di menu.** Mentre il menu è aperto il resto della pagina non prende il fuoco: un `focus()` nel clic della voce va perso (provato: il fuoco finiva sul `body`). La voce indica l'elemento con `posto.fuocoAltrove(() => elemento)`, e il blocco lo consegna a `finalFocus`, che lo legge a menu chiuso.

**Elenco e dettaglio è un blocco nuovo, con la cornice sua.** Non una variante di `tassullo-split-view`: quello è un confronto fra due colonne alla pari, 50 e 50 con la maniglia, alte quanto il riquadro e ognuna col suo scorrimento. Non una colonna del guscio a sinistra: sarebbe della pagina intera, e l'elenco è di una tab. La cornice è del blocco perché `Card` ha `overflow-hidden`, che fa della card il riquadro di scorrimento dei figli: lì dentro uno `sticky` non resta fermo rispetto alla finestra. L'elenco è `w-2xs`, 288px in tutte e due le densità (`w-72` in touch ne fa 432).

**Quanto è alto ciò che sta fermo sopra: una prop, non una misura.** Il guscio non dichiara l'altezza della fascia in una variabile e le tab ferme sono una ricetta di pagina. `sotto` vale `niente`, `fascia` o `fascia-e-tab`, e sceglie `top-4`, `top-16` o `top-28`: le stesse 12 unità per fascia che `scroll-pt-12` e `scroll-pt-24` scrivono già, più 4 di margine. L'altezza massima è una variabile CSS in `calc()` sugli stessi numeri. Scartato: leggere `scroll-padding-top` a runtime (cambia quando le tab si montano, e andrebbe osservato); una variabile impostata dal guscio con `[html:has(&)]`, perché fra due regole di pari peso l'ordine non è garantito.

**La riga scelta in vista.** L'albero muove solo lo scorrimento del riquadro che lo contiene, se ce n'è uno: `scrollIntoView` avrebbe mosso anche la pagina.

**Portare un elemento in vista sotto fascia e tab** (punto 5, risposta senza codice, da verificare nell'adozione): `scroll-padding-top` sulla radice c'è già, lo mette il guscio (`scroll-pt-12`) e la ricetta delle tab ferme lo porta a `scroll-pt-24`. `scrollIntoView` lo rispetta. Se le tab di Anagrafe non portano quella classe, è lì che manca.

**Testo con segnaposto.**
- `righe`: l'altezza minima è `calc(N lh + i margini interni)`, quindi segue la densità. Il bordo è misurato.
- La maniglia conta in righe, e la sua altezza è un minimo: il campo cresce col testo e non ha scorrimento suo. È un `separator` con le frecce e `Inizio`. La forma è una sola, da confermare su ciò che si vede.
- `focus('fine' | 'inizio')`. Senza argomento il cursore resta dov'era, come prima.
- `inserisci` in un campo in cui il cursore non è mai stato mette il dato in fondo. «Mai stato» vuol dire: nessun fuoco, nessun `focus(dove)`, nessun `inserisci`.
- `ref` è `null` finché l'editor non c'è, e `onPronto` riceve il campo. **Rompe chi chiamava `ref.current.focus()` senza `?.`** prima che il campo fosse pronto: prima non succedeva niente, ora è un errore.
- `chiave`: un campo solo per più testi. Al cambio lo stato dell'editor (documento, cursore, cronologia) di chi esce si mette da parte e quello di chi entra si riprende, se il suo testo è ancora lo stesso `value`; sennò parte da capo, col cursore in fondo. Lo stato si scambia intero con `view.updateState`: nella cronologia di un testo non entra mai quello di un altro. Risponde alla domanda della proposta: sì, si può cambiare blocco senza rimontare l'editor tenendo l'annulla.

**Prove.** Ogni punto ha una scena di prova che gira in Chromium e in WebKit: quattro dell'albero e dell'elenco, tre del testo.


## 82. Scheda a blocchi: le sette scelte confermate, e la variante `destructive-ghost` (proposta #125, 2026-10-13)

Francesco ha guardato le scelte una alla volta, sulle scene e su forme rese affiancate. Dove questa voce contraddice §81, vale questa.

1. **Albero: lista con la riga corrente, non `tree`.** Confermata: «basta che non cambi nulla a livello grafico». Non cambia.
2. **Riordino: menu e riga trascinata intera.** Confermata com'è. Il dubbio era che trascinando una riga cambiasse livello: non può, si sposta solo fra le sorelle. Senza un segno che inviti a trascinare, è difficile che capiti per sbaglio. Scartata la maniglia a sinistra: toglie 22px a ogni titolo in un albero largo 288.
3. **Lo stile dei livelli: senza maiuscoletto.** Rettifica §81. Il secondo livello è a peso medio; i tre livelli si distinguono per peso e rientro.
4. **La maniglia del testo: resta, spenta di serie, nell'angolo in basso a destra.** Rettifica §81, dove era una barretta al centro del bordo. È la forma che ha già la `Textarea` del design system. In Anagrafe resta spenta: il campo cresce da solo col testo.
5. **Un testo mai mostrato parte col cursore in fondo.** Confermata.
6. **Un rosso che non sia il più vistoso della riga: `variant="destructive-ghost"`.** Variante nuova del `Button`, approvata da Francesco fra tre forme rese. Senza fondo, testo `destructive-subtle-foreground`, fondo `destructive-subtle` al passaggio. Scartato: rendere tenue `destructive` (la forma originale di shadcn), perché cambierebbe tutti i bottoni rossi, compresa la conferma finale, che è piena apposta; `ghost` o `outline` con una classe di colore dall'app, che è ciò che le app non scrivono.
7. **`toggle-group` a scelta singola che non si svuota: una regola d'uso, non codice.** Base UI non ha un'opzione per questo, e il calendario del design system fa già così: il gruppo è controllato e il valore vuoto non si applica. La regola è nella pagina del componente, con la scena `Scelta Che Non Si Svuota` e la sua prova. In Anagrafe le tre righe restano e non sono più un ripiego. Scartato: una prop nuova (divergenza di forma più pesante di una variante) e un blocco a pallini radio (un componente in più per tre righe).

**Una variante nostra si dichiara come un componente nostro.** `registry/componenti-propri.json` ha una chiave nuova, `varianti`: file, variante, cosa fa, strada provata, chi ha approvato, quando. `check:registry` toglie dal confronto di forma le sole varianti dichiarate. Provato che sa fallire: senza la riga, `button.tsx` «diverge dall'originale»; con una riga che non trova più la sua variante, errore anche lì. **Un difetto muto evitato**: due stringhe in più sfasavano le liste con cui si conta il ri-stile, e il rapporto diceva «nessun ri-stile» sul bottone (da 20 componenti ri-stilati a 19); il conto ora si fa senza le varianti dichiarate.

**Trovato guardando le scene, da Francesco.**
- Nell'albero l'icona dell'errore non era in colonna coi pallini: è larga 16px, i pallini 8, ed erano allineati a destra. Ora ogni pallino sta al centro di un posto largo quanto l'icona, e una prova confronta i tre centri.
- La legenda sotto l'albero andava a capo, e in fondo a un albero lungo non si vedeva. `ElencoDettaglio` ha `piede`: sta in fondo al dettaglio, allineato al fondo della cornice, e lì la legenda sta su una riga. Senza riga di separazione sopra (Francesco).
- La voce «N blocchi: senza un testo suo, ne contiene altri» non si capiva: nella legenda delle scene ora c'è il segno com'è nell'albero, «10 blocchi», e accanto «solo contenitore, senza un testo suo».

**L'altezza dell'elenco fermo.** Rettifica §81: l'altezza massima è la finestra meno ciò che sta sopra e sotto l'elenco **a pagina non scorsa** (42 unità con fascia e tab, 28 con la sola fascia, 12 senza guscio), non meno la sola quota di `sticky`. Così la cornice intera, piede compreso, entra nella finestra senza scorrere; prima un albero da 40 blocchi usciva di 24px. Il dettaglio ora è alto quanto l'elenco (`self-start` è sull'elenco e non più sulla riga), o il piede non scenderebbe.

**Aggiunte alla stessa voce, più tardi nella stessa sessione** (Francesco: «affrontiamolo subito in modo da far implementare in un unico giro tutto ad Anagrafe»).

- **Il segno d'errore dell'albero resta l'icona col punto esclamativo.** Proposto un pallino rosso grande come gli altri, reso accanto all'icona: scartato da Francesco. L'allineamento è già a posto col posto largo quanto l'icona.
- **`tassullo-empty-state` con più azioni.** `azione` porta più bottoni di fila: stanno su una riga, larga quanto i bottoni; se non ci stanno si impilano, **larghi uguali** (Francesco). È una riga `w-fit max-w-full` coi figli che crescono: su una riga non c'è spazio da riempire, a capo la riga è larga quanto lo spazio e ogni bottone la riempie. Nessuna misura, nessuno script.
- **`Campo`, in `tassullo-form-field`.** La stessa riga di `FormField` senza react-hook-form, con l'errore dato da fuori (`errore`: una frase o un elenco). Nome approvato da Francesco. `FormField` e `Campo` riempiono la stessa `Riga` interna, quindi la grafica è una sola. Il secondo argomento porta l'`id` dell'etichetta, per i controlli che si nominano con `aria-labelledby`.
- **La tendina con «Aggiungi» (punto 3) non si fa.** Francesco: i titoli sono una scelta fissa, decisi in una tabella a parte, ognuno con le sue traduzioni per le versioni in lingua dello stesso documento; dalla scheda non se ne creano. Il blocco `tassullo-scelta-con-aggiunta` era scritto e provato ed è stato tolto prima di pubblicarlo: un blocco senza un'app che lo usa non entra. Resta nel commit `8951ca7` del ramo, se un giorno servisse. Da lì, due cose da ricordare: una voce scelta passata a Base UI come oggetto nuovo a ogni resa fa tornare nel campo il testo di prima mentre si scrive; e un `data-slot` passato a `ComboboxItem` sostituisce quello della primitiva.
- **La pagina d'esempio (punto 6) si fa dopo l'adozione di Anagrafe.** Deve rispecchiare la pagina vera, che con questa versione cambia in più punti; scriverla ora vorrebbe dire scriverla su una forma già superata. Anagrafe avvisa sulla #125 quando la pagina è finita: è scritto nel prompt di adozione.

## 83. Scheda a blocchi: la pagina d'esempio, e i quattro ripieghi rimasti in Anagrafe (proposta #125, 2026-10-14)

Anagrafe ha adottato la `v2.0.15` (in produzione, commit `91b1ecc` di Anagrafe) e ha lasciato sulla #125 quattro ripieghi scritti col commento «in attesa di #125». Francesco ha chiesto la pagina d'esempio (punto 6) e ha lasciato a questa sessione la scelta, ripiego per ripiego, fra risolverlo nei blocchi o riprodurlo com'è. Tre si risolvono, uno non era un ripiego.

1. **Il peso del titolo nella tendina non è un ripiego.** Anagrafe scriveva `[&_input]:font-semibold` sul `ComboboxInput`. Non serve né una variante né il selettore: `ComboboxInput` passa `className` al gruppo che contiene il campo, e il campo eredita il peso (Tailwind dà `font: inherit` ai campi). `className="font-semibold"` basta, ed è il modo di shadcn di ritoccare un componente dove lo si usa. Una variante di peso su `combobox` sarebbe stata una divergenza di forma per un uso solo. Misurato nella prova della pagina: il titolo di un sottocapitolo pesa 500.
2. **`AlberoSegno tipo="avviso"`**: il triangolo, nel colore dell'errore. L'errore è ciò che un salvataggio ha respinto; l'avviso ciò che l'app vede da sé e che un salvataggio respingerebbe, anche su una riga che nessuno ha toccato. Stessa larghezza dell'icona d'errore, quindi in colonna coi pallini.
3. **`NodoAlbero.livello`, facoltativo**: il livello del titolo quando non è quello dell'annidamento. Decide il **peso**, non il rientro: il rientro dice dove sta la riga (sotto chi, e fra chi si può spostare), e un titoletto rientrato più dei sottocapitoli suoi fratelli si leggerebbe come figlio di uno di loro. Il nome del livello per chi non vede («Titoletto: ») resta all'app, che lo scrive nel titolo: l'albero non sa come si chiamano i livelli. Si chiama `livello` come il campo che i nodi di Anagrafe hanno già: adottata la versione, l'albero di Anagrafe pesa giusto senza toccare i nodi.
4. **`focus('fine', { scorri: false })`** in `tassullo-testo-segnaposto`: il cursore va in fondo senza portarlo in vista, per chi porta in vista da sé qualcosa di più grande, come la testa del blocco. Di serie scorre come prima. Dentro è l'opzione `scrollIntoView` del comando `focus` di Tiptap. La prova misura la pagina ferma due fotogrammi dopo il fuoco, in Chromium e WebKit, e che di serie scorra ancora.

**La pagina d'esempio**: `Pagine/Scheda a blocchi`, in `stories/SchedaABlocchi.stories.tsx`, con le regole pure in `stories/scheda-a-blocchi/struttura.ts` e i dati inventati in `dati.ts`. Riproduce la tab «Testi» di Anagrafe, con le soluzioni dei punti 1–4 al posto dei ripieghi. Le differenze volute: il salvataggio è in memoria (niente conflitto 409, niente rilettura, niente errore 503); niente avviso «da un computer» sotto i 1024px, che è un componente di Anagrafe; l'ordine della tendina segue il livello abituale e l'alfabeto, senza il conto degli usi che dà il server; la cornice stretta è una cornice limitata a 576px, non una finestra stretta, perché il gate apre le scene a 1440px.

**Una trappola trovata scrivendo la pagina**: un elenco `a11y.config.rules` nei `parameters` di una scena **sostituisce** quello dell'imbracatura, non si somma. L'imbracatura spegne `aria-hidden-focus` nella passata a popup aperto; una scena che spegne un'altra regola la riaccende senza accorgersene, e la passata fallisce su uno sfondo che Base UI rende inerte apposta. La pagina ripete la condizione nel suo elenco.

**Aggiunte alla stessa voce, più tardi nella stessa sessione** (Francesco, guardando la pagina).

- **«Salva» e «Annulla» in una barra ferma in fondo alla finestra.** In fondo alla pagina, com'erano in Anagrafe, con la pagina in cima non si vedono, e chi scrive può dimenticare di salvare. Rese tre posizioni (in fondo alla pagina, barra ferma in fondo alla finestra, nella fascia): scelta la barra ferma. La fascia è scartata anche perché in alto a destra stanno le azioni importanti della pagina. La barra compare alla prima modifica, con «Modifiche non salvate», e sparisce dopo il salvataggio o se si torna com'era. `-mx-4 -mb-4` la allargano sul margine del contenuto: a fine pagina resta alta uguale (57px, misurati in cima e in fondo). `scroll-pb-16` sulla radice, perché un campo raggiunto col `Tab` non le finisca sotto. L'elenco fermo non va accorciato: a pagina scorsa il suo fondo arriva alla cima della barra (844 contro 843px). Vale per tutte le schede di Anagrafe che hanno «Salva» (Francesco).
- **La barra è un blocco: `tassullo-barra-salva`** (Francesco: «verrà usato quello per ogni pagina che richiede modifiche»). Una ricetta da ricopiare in ogni scheda sarebbe la deriva che il registry esiste per impedire. Prop: `sporco`, `inCorso`, `onAnnulla`, `onSalva` (solo fuori da un modulo: dentro, «Salva» è l'invio), `testo`. shadcn non ha una barra di salvataggio: è una composizione di `Button` e `Spinner`, senza riga in `componenti-propri.json`, come gli altri blocchi. La pagina d'esempio la usa. Le misure (`-mx-4 -mb-4`) contano sul `p-4` dell'area del contenuto del guscio, come le tab ferme.
- **Via la riga sotto «Livello»** («Un capitolo non cambia livello.» e le altre): i livelli che il posto non ammette sono spenti, e basta.
- **Via la voce «10 blocchi — solo contenitore» dalla legenda**, ovunque: il conto sulla riga si legge da solo. La legenda ha una voce in meno e con la colonna aperta va meno a capo (punto 9 di Anagrafe).
- **Il percorso sopra il blocco resta**, col nome del documento: dice in che parte del documento si è (Francesco, ripensandoci).

**Tre dei limiti visti da Anagrafe, corretti nei blocchi** (Francesco: «fai 6, 7 e 8»).

- **Punto 6, `tassullo-empty-state`: le azioni stanno tutte su una riga o si impilano tutte.** Prima andavano a capo una alla volta: fra 450 e 700px circa, due su una riga e la terza sotto, larga quanto la riga. Il CSS non sa dire «se non ci stanno tutte»: lo stato vuoto misura la larghezza che le azioni chiedono (il contenuto di ciascuna, letto con un intervallo di testo, più margini interni e bordo: impilate sono stirate, e il loro riquadro non dice più niente) e la confronta col posto. Impilate, sono larghe quanto la più larga. L'osservatore guarda un riferimento alto zero e largo quanto lo stato vuoto: guardando lo stato vuoto, impilando ne cambiava l'altezza e l'osservatore si rivedeva nello stesso fotogramma («ResizeObserver loop completed»). Il cambio si applica prima del disegno (`flushSync`). La prova ha una terza larghezza, quella dove due ci starebbero, e allarga e restringe.
- **Punto 7, `tassullo-testo-segnaposto`: un `value` deciso da fuori riparte con una cronologia nuova.** Prima `setContent` entrava nella cronologia, e `Ctrl+Z` dopo un «Annulla» della pagina riportava il testo scartato. Ora lo stato si rifà come per un testo che entra con `chiave`, e il cursore resta dov'era se nel campo c'era già stato. La prova aspetta 700ms fra lo scrivere e il bottone: sotto il mezzo secondo la cronologia unisce il cambio da fuori a ciò che si è scritto, e la prova passava anche col difetto (provato).
- **Punto 8, `tassullo-albero`: il contesto del riordino resta montato anche da fermo.** Entrando e uscendo con `fermo` cambiava il tipo degli antenati delle righe, React le rifaceva, e la riga col fuoco lo perdeva. Da fermo le righe non si trascinano perché `useSortable` è spento. La prova tiene il fuoco su una riga mentre `fermo` va e torna, e senza la correzione fallisce («stessa riga: false»).
- **Punto 5** (l'altezza dell'elenco fermo non conta l'introduzione sopra la cornice) non è toccato.

**Il lavoro lato design system chiuso prima dell'adozione** (Francesco: «pensavo avessimo finito il lavoro lato DS. Va ultimato, poi passo ad Anagrafe»).

- **Punto 5, `tassullo-elenco-dettaglio`: l'altezza dell'elenco fermo conta ciò che sta sopra la cornice.** Le misure di `sotto` valgono per una cornice messa subito sotto le tab; con una riga d'introduzione e un bottone in mezzo, a pagina non scorsa la cornice usciva dalla finestra (piede a 957px su 900). Ora il blocco legge dove comincia la cornice nel documento e prende la più piccola fra l'altezza di prima e «finestra meno quel punto meno 12 unità» (il margine interno sopra l'elenco, e sotto i due margini e il margine interno). Senza niente in mezzo le due coincidono. Si rilegge quando cambia l'altezza della pagina (un osservatore su `body`). Scena `Con Introduzione` e la sua prova, che senza la correzione fallisce.
- **`tassullo-barra-salva` è fissa, non `sticky`.** Fotografando `Pagine/Scheda`: su una pagina più corta della finestra la barra `sticky` si posava subito sotto il contenuto, a metà schermo. Ora è `fixed` in fondo alla finestra, coi bordi presi dall'area del contenuto (misurati da uno spazio che resta al suo posto nella pagina, alto quanto la barra), quindi non copre la barra laterale né la colonna laterale. Prova `Pagina corta` in Chromium e WebKit.
- **`tassullo-pagina-scheda` riallineata**: niente «Modifica» né modalità di modifica; `anagrafica` è un nodo, i campi sono sempre modificabili, e `salvataggio` (`sporco`, `inCorso`, `onSalva`, `onAnnulla`) accende la barra ferma, fuori dai pannelli: si vede da qualunque tab, e il pannello dell'anagrafica resta montato perché cambiare tab non perda le modifiche. È una pagina d'esempio, non si importa: chi l'ha ricomposta tiene la sua copia, e il cambio di forma non rompe niente installato. Prova `Salvataggio`.
- **I bottoni della barra nascosti per 150ms: un difetto vero, preso prima come prova instabile.** Finché lo spazio non era misurato la barra era `invisible`. La visibilità si eredita, e i bottoni, in `transition-all`, passavano da nascosti a visibili *con la transizione*: per 150ms il testo della barra si vedeva e i bottoni no, fuori anche dall'albero di accessibilità (misurato: subito dopo, paragrafo `visible` e bottone `hidden`). In locale `Scheda vuota, prova` falliva in 2 passate su 4 e l'avevo fatta aspettare senza capire; in CI è caduta `Comportamento, prova` in WebKit. Ora la barra non misurata è `opacity-0 pointer-events-none`: l'opacità non si eredita. La prova controlla che i bottoni si raggiungano appena la barra compare, e col codice di prima fallisce sempre, in Chromium e WebKit. Vale oltre il caso: **un `invisible` su un contenitore di bottoni shadcn (`transition-all`) li nasconde anche dopo, per la durata della transizione.**

**`tassullo-barra-salva` dentro una card** (2026-10-14, preparando il prompt di adozione; Francesco: «procedi con la 1»). In Anagrafe la barra sta dentro il modulo, e il modulo dentro una `Card`, in nove pagine su nove. La `v2.0.17` prendeva i bordi dallo spazio lasciato nel modulo: dentro una card la barra usciva rientrata (da 272 a 1424px, con l'area del contenuto da 256 a 1440) e la card aveva un vuoto di 56px in fondo. Le scene della style guide non lo vedevano perché lì la barra stava fuori dalle card. Ora:
- l'area del contenuto del guscio ha `data-slot="app-shell-contenuto"`, e la barra prende i bordi da lei, ovunque stia nel modulo;
- il posto in fondo lo lascia l'area, con `has-data-[slot=barra-salva-posto]:pb-18` (il suo margine più l'altezza della barra); nel modulo il segnaposto esce dal flusso (`in-data-[slot=app-shell-contenuto]:absolute`, alto zero);
- fuori dal guscio resta il segnaposto alto quanto la barra, allargato del margine (`-mx-4`).
Scena `Dentro una Card` con la sua prova: bordi uguali all'area, card alta uguale con e senza barra, card sopra la barra a fine pagina. Col codice della `v2.0.17` fallisce, in Chromium e WebKit. Scartato: chiedere ad Anagrafe di portare la barra fuori dalle card in nove pagine, ristrutturando i moduli.

**`tassullo-barra-salva` senza `flushSync`** (2026-10-14, dopo l'adozione in Anagrafe). In WebKit, in Anagrafe, la tab «Testi» (montata anche quando non si vede) con un testo da salvare: si passa a un'altra tab e si torna, e la console scrive «ResizeObserver loop completed with undelivered notifications». Riprodotto nella style guide in `Pagine/Scheda a blocchi` solo **con la colonna laterale aperta**: senza colonna l'area non cambia larghezza al ritorno, la barra non ha niente da rimisurare, e il messaggio non c'è (provato anche su una scena con le sole tab: zero). La catena, tracciata con un osservatore di prova:
- al ritorno, nello stesso giro dell'osservatore, `tassullo-elenco-dettaglio` rilegge l'altezza della pagina (osserva `body`) e mette in coda il suo aggiornamento; la barra vede l'area passare da 1152 a 832px e scrive i bordi con `flushSync`;
- **`flushSync` non esegue solo il suo aggiornamento: React 19 esegue con lui anche quelli in attesa del resto della pagina**. L'elenco fermo si accorcia lì dentro, l'area passa da 1188 a 1099px e `body` cambia altezza dopo essere già stato consegnato, cioè a una profondità che l'osservatore non può più consegnare in quel fotogramma. Chromium tace, WebKit lo scrive.
Ora i bordi si scrivono sull'elemento (`style.left`, `style.width`) e `data-misurata` toglie l'opacità zero: stesso istante, prima che la pagina si disegni, nessun render. Prop e comportamento invariati. Prova `Cambio di tab, prova` (WebKit, colonna aperta, due giri di tab): col codice di prima fallisce sempre, con un messaggio per giro; controlla anche che a ogni misura dell'area la barra stia sui suoi bordi. Vale oltre il caso: **un `flushSync` dentro un `ResizeObserver` rende anche gli aggiornamenti degli altri**, e se cambiano una misura osservata più in alto WebKit lo segnala. `tassullo-empty-state` ha lo stesso schema (`useImpilate`), finora senza un caso che lo faccia scattare.

## 84. Il procedimento di Anagrafe è lo standard per ogni app, e i documenti non citano una versione (2026-10-18)

**Deciso da Francesco**, dopo aver preparato la guida per portare Officina e Studio sul v2: «il procedimento che abbiamo utilizzato per Anagrafe mi sembra quello corretto, lo renderei lo standard per ogni applicazione, sia per la prima implementazione che per la gestione della creazione degli issue e delle richieste al design system e la successiva reimplementazione».

- **Prima implementazione**: in un colpo solo, su un ramo, il v1 tolto nello stesso lavoro. Rettifica il «Seguito» di §64, che per Studio e Officina lasciava la scelta da rifare: non si rifà. La ricetta della strada D resta scritta in §64 come misura. Le due condizioni che su Anagrafe la rendevano obbligata (ogni push su `main` va in produzione, una persona sola sul repository) non sono più un prerequisito: dove non valgono, il ramo si riallinea spesso e ci si accorda su chi tocca le pagine in migrazione.
- **Proposte e riadozione**: il ciclo seguito con le ondate 1–4 e con la #125 — issue col modulo (§63), ondata su un ramo, una prova che fallisce prima della correzione, le scelte di forma rese affiancate e decise una a una (§82), PR con `Closes`, etichetta nuova mai spostata (§66), verifica da fuori, commento di adozione sulla issue, adozione nel task ricorrente dell'app, esito riferito sulla issue (che si riapre se qualcosa non va).
- **Le versioni nei documenti per le app**: Francesco, sullo stesso giro, «il DS continua ad evolversi e cambiare versione. È pericoloso citarne una specifica». I documenti erano fermi alla `v2.0.6` (README, `INTEGRAZIONE.md`, `GUIDA-MIGRAZIONE.md`, l'introduzione della style guide) mentre l'ultima etichetta era la `v2.0.19`: chi li seguiva alla lettera installava una versione di tredici rilasci prima. Ora gli esempi portano il segnaposto `vX.Y.Z` e il rimando alla pagina *Tags*; le versioni citate come storia («fino a `v2.0.4`») restano. Cade così anche il passo, fatto fino alla `v2.0.6` e poi saltato, di aggiornare gli indirizzi dei documenti a ogni etichetta.

Scritto in `docs/PROCEDURA-APP.md`, che è il documento operativo; `GUIDA-MIGRAZIONE.md` e `INTEGRAZIONE.md` ci rimandano.

## 85. Una passata di `test:a11y` che non misura niente è rossa (2026-10-18)

**Il difetto.** In una sessione nel cloud la versione di Playwright del lockfile (1.63) non trovava il suo Chromium, e `npm run test:a11y -- --una` ha stampato «✔ 0 scansioni (1 passate), 0 violazioni» uscendo con 0. Vitest era uscito con **1** («Unhandled Error», `browserType.launch: Executable doesn't exist`), ma lo script lanciava vitest con `stdio: "ignore"`, non ne guardava il codice d'uscita, e il rapporto JSON diceva `success: true` con `numTotalTests: 0` e 95 file «passati». È la famiglia muta di §22 («un popup non aperto non è un popup senza violazioni»), un gradino più in alto: un ambiente rotto passava per un ambiente pulito.

**La regola.** Una passata è **guasta**, e il gate esce con 1, se non ha misurato nessuna story, oppure se vitest esce con un codice diverso da 0 senza un test fallito che lo spieghi (un file che non si carica, un processo ucciso). Il gate lo scrive sotto la passata, con la prima riga d'errore di vitest. Le violazioni restano violazioni: un'uscita 1 con test falliti si conta come prima.

**Le prove.** `valuta()` è la regola; `--self-test` la prova su sei casi (browser che non parte, zero story con uscita 0, processo ucciso, errore senza test fallito, violazioni vere, passata pulita) e gira in testa a `npm run test:a11y`. Nell'ambiente rotto: «✖ passata guasta, nessuna story misurata (vitest uscito con 1): … Executable doesn't exist …», uscita 1. Con lo stesso codice e un Chromium che parte (puntato per la prova, senza committare): 563 story, 0 violazioni, uscita 0.

**Gli altri due strumenti col browser non hanno lo stesso punto cieco**: `test:webkit` è `vitest run` nudo ed esce con 1 (verificato nello stesso ambiente, senza WebKit), e `misura:bersagli` muore su `chromium.launch()`.

## 86. Il testo con segnaposto propone i dati mentre si scrive (proposta #153, 2026-10-20)

Anagrafe chiedeva che il campo proponesse il dato mentre si scrive, senza il prefisso: con un centinaio di dati per famiglia la tendina del prefisso e l'elenco accanto funzionano solo se si sa già cosa cercare. Francesco ha provato la forma su una story temporanea con i due sistemi insieme, con 18 dati e poi con 183 fatti come quelli di Anagrafe, e l'ha approvata. È la prop `proponi`, spenta di serie.

**Il dato entra al cursore, non al posto della parola.** La proposta chiedeva che la parola scritta diventasse la pillola. Ma la pillola mostra il valore (§73), e «Impastare con acqua» sarebbe diventato «Impastare con ca. 0,20 l/kg»: la parola si perde. Allo stesso modo «Conser…» → «12 mesi» si mangia il verbo. La parola serve a capire quale dato proporre; dove metterlo lo decide chi scrive. Le proposte restano mentre si continua a scrivere, e `Tab` mette il dato al cursore: «Conservare per » + `Tab` → «Conservare per 12 mesi».

**La tastiera resta al testo finché non si chiama il menù** (Francesco: «le frecce si spostano nel menù una volta premuto tab, per chiudere il menù e spostare il cursore nel testo si fa esc»). Con una proposta sola `Tab` la inserisce; con più d'una il primo `Tab` porta nel menù, poi frecce, e `Tab` o `Invio` inseriscono. Prima di `Tab`: `Invio` va a capo, le frecce muovono il cursore, lo spazio è uno spazio. Nel menù un tasto qualunque riporta alla scrittura. `Esc` chiude fino alla parola successiva. Con le proposte chiuse `Tab` esce dal campo, come sempre: è il prezzo di `Tab` come tasto d'accettazione, ed è la convenzione degli editor di codice.

**Quando compaiono, e per quanto.** Dalla quarta lettera: con tre comparivano su «con», «per», «del», cioè quasi a ogni parola, e chi usa un lettore di schermo si sentiva annunciare le proposte a ogni parola. Si cerca nel solo nome del dato: il gruppo faceva trovare a «imp» un gruppo intero, il codice del segnaposto parole che chi scrive non vede. Una parola somiglia a una del nome se ne è l'inizio, o se hanno almeno cinque lettere in comune e differiscono al più nelle ultime due della più corta: «conservare» trova «conservazione», «massa» non trova «massima» né «acqua» trova «acqueo» (con quattro lettere in comune li trovavano, e «Conservare» proponeva «Consumo»). Un elenco di parole frequenti («della», «come», «sono»…) non fa comparire niente. Le proposte restano per quattro parole dopo quella che le ha fatte comparire, e si chiudono a fine frase (un punto che non sta fra due cifre, il punto e virgola, i punti esclamativo e interrogativo; non i due punti, perché «Resa: » + `Tab` è proprio il caso d'uso), dopo una pillola, spostando il cursore altrove. Compaiono solo scrivendo, come l'elenco del prefisso: un clic in mezzo al testo non le fa comparire.

**Al massimo cinque, in ordine, e si dice quante ne restano.** Il menù compare senza che nessuno l'abbia chiesto: ogni proposta in più copre una riga del testo che si sta scrivendo. Ordine: prima i dati il cui nome comincia con la parola, poi quelli con una parola che comincia con lei, poi quelli che le somigliano soltanto; a parità, l'ordine delle `voci`. In fondo, «E altri N: continua a scrivere, o scrivi {{ per vederli tutti». Le proposte sono in fila con il gruppo accanto al nome, non sotto le intestazioni di gruppo come nell'elenco del prefisso: raggrupparle le avrebbe riordinate per gruppo. Il gruppo serve: tre voci «Nome» (prodotto, famiglia, stabilimento) si leggevano uguali.

**Misurato sul blocco, con 183 dati nell'ordine in cui li passa Anagrafe** (per sorgente; di prestazioni e dati tecnici prima tutti i valori, poi i dettagli caratteristica per caratteristica). Su 11 parole comuni la prima proposta è il dato giusto 11 volte. Le proposte sono tante: «nome» 30, «resistenza» 28, «massa» 13, «acqua» 10. E i dettagli di una prestazione (unità di misura, Vm, Vc, condizione, nota di metodo, nome della caratteristica) possono spingere fuori dai cinque i dati di un'altra sorgente: con «Massa» le cinque sono «Massa volumica» e quattro suoi dettagli, mentre «Massa volumica della polvere» e «… della malta fresca», dati tecnici, restano fra gli «altri 8». Con una voce per dato, come Anagrafe ha in programma, le stesse parole danno da 1 a 4 proposte, e «Massa» le mostra tutte e tre.

Scartato: riconoscere un dettaglio dalla parentesi nel nome, per metterlo in fondo. Nella prova funzionava, ma nel blocco sarebbe una convenzione dei nomi di Anagrafe che nessun'altra app conosce. L'ordine delle `voci` è già dell'app: la documentazione dice di mettere prima i dati e dopo i loro dettagli.

**Accessibilità.** L'area tiene il fuoco e dichiara l'elenco con `aria-controls`, come col prefisso; `aria-activedescendant` solo nel menù, perché prima nessuna proposta è evidenziata. L'annuncio dice «Proposta: Acqua d'impasto. Tab per inserirla.» o «5 proposte su 7. Tab per sceglierle.». La riga dei tasti in fondo è `aria-hidden`: dice a schermo ciò che l'annuncio dice a voce.

**Le prove.** `Proposte, prova` (Chromium, nel gate): quarta lettera, il dato al cursore, la parola prima, due proposte con le frecce che restano al testo fino a `Tab`, più di cinque con «E altri 2», `Esc` fino alla parola dopo, `Invio` a capo, il prefisso, il campo senza `proponi`. Con `proponi` acceso di serie la prova fallisce. A mano, con tasti veri, in Chromium e WebKit: gli stessi casi più il clic su una proposta, un tasto nel menù che torna alla scrittura, `Ctrl+Z` dopo l'inserimento (toglie il dato, e le proposte tornano), `Tab` a proposte chiuse che esce dal campo. Uguali nei due motori. Resa guardata in chiaro, scuro e touch.

**Per ora non si cerca nel valore** («0,20» che propone il dato che vale 0,20, chiesto dalla proposta come domanda aperta): un numero come «12» corrisponde a troppi dati.

## 87. Chrome perde il contenuto di un contenitore `@container` se due cambi arrivano insieme (proposta #175, 2026-11-02)

**Il difetto.** Nel dialogo del supporto, dopo un invio fallito, la griglia delle miniature restava al suo posto ma senza nessun riquadro: `display: grid` calcolato, `getClientRects()` vuoto, `checkVisibility()` falso, il genitore `@container` largo quanto il dialogo e alto 0. Le miniature c'erano nel DOM e «Togli» non si cliccava. Solo Chromium (Chrome 156, Chromium di Playwright), mai WebKit, in tutte le forme a griglia di `FileUploadList`.

**Quando scatta, misurato togliendo una cosa alla volta** (prova in Chromium, 3 screenshot, invio rifiutato):

| Cosa cambia | Griglia dopo l'errore |
|---|---|
| niente | 0 riquadri |
| il bottone degli screenshot resta montato durante l'invio | 1 riquadro |
| la barra di avanzamento nelle miniature non compare mai | 1 riquadro |
| `container-type: normal` sul contenitore della griglia, prima dell'invio | 1 riquadro |
| `container-type: normal` sul gruppo esterno (`field-group`) | 0 riquadri |
| `container-type: normal` sul contenitore della griglia, dopo l'errore | 0 riquadri |

Servono tutte e due le cose nello stesso aggiornamento: dentro il contenitore della griglia sparisce la barra di ogni miniatura, e subito dopo il contenitore, nello stesso `fieldset`, ricompare il bottone con la sua frase. Chrome non ricostruisce più i riquadri del contenuto del contenitore, e non li ricostruisce nemmeno scrivendo, ridimensionando o togliendo dopo la container query: per questo, nella proposta, la container query sembrava estranea.

**La correzione è nel dialogo, non nella griglia.** Durante l'invio il bottone e la sua frase restano montati, col bottone spento (`disabilitato`). Toglie una delle due condizioni, e in più il dialogo non cambia altezza durante l'invio. La prova `Errore d'invio, prova` fallisce senza la correzione con «griglia 0 riquadri».

**Il difetto di Chrome resta possibile altrove**: un contenitore `@container` il cui contenuto cambia nello stesso aggiornamento in cui si monta un fratello subito dopo di lui. Se una composizione nuova fa sparire qualcosa in Chromium e non in WebKit, guardare prima `getClientRects()` dell'elemento: vuoto con `display` normale è questo.

## 88. `memoria` della tabella: una prop, la pagina ridata fino al primo gesto, lo scorrimento dopo la misura (proposta #180, 2026-11-02)

**La forma.** Anagrafe chiedeva che `tassullo-data-table` ricordasse ricerca, filtri, ordinamento e scorrimento tornando alla lista dalla scheda di una riga, e proponeva due forme: una prop `memoria="<chiave>"` che salva nella sessione del browser, oppure `statoIniziale`/`onStatoChange` con cui l'app salva dove vuole. Francesco ha scelto la prima: con la seconda ogni app scriverebbe il proprio salvataggio, cioè la copia locale che la regola permanente vieta. La seconda resta aggiungibile se un'app chiede lo stato nell'indirizzo.

**Cosa si ricorda**: ricerca, filtri di colonna, ordinamento, colonne nascoste, pagina (paginazione a numeri), righe caricate (`"infinito"`), scorrimento del riquadro. **Cosa no**: la selezione (un'azione di massa su righe scelte in un altro momento è un errore che aspetta di succedere), larghezze, colonne bloccate e ordine delle colonne (preferenze, non il punto a cui si era arrivati). Lo scorrimento è solo quello del riquadro della tabella: con l'altezza naturale scorre la pagina, che non è della tabella. Le liste della colonna di Anagrafe sono tutte `perPagina="infinito"` con `altezza="ferma"`, quindi il riquadro basta.

**Tre fatti accertati scrivendolo, tutti costati una prova rossa.**

1. **TanStack riporta la tabella alla prima pagina a ogni cambio di `dati`** (`autoResetPageIndex`, dal modello di righe di base, saltando il primo calcolo). Un'app che ricarica la lista appena tornati — dati dalla cache, poi dalla rete — perdeva la pagina subito dopo averla ritrovata: prova con i dati che arrivano e poi arrivano di nuovo, «Pagina 1 di 20» invece di 3. Perciò la pagina ricordata **resta da ridare fino al primo gesto dentro la tabella** (clic, tasto, rotella, dito), e si ridà a ogni commit in cui non coincide.
2. **La pagina letta in render è quella di prima del calcolo delle righe**: il ritorno alla prima pagina avviene mentre il render calcola le righe, dopo che ha letto `pageIndex`. Confrontare con il valore del render non basta nel commit in cui arrivano i dati; basta in quello dopo, che il cambio di pagina provoca da sé.
3. **Uno scorrimento dato prima della misura dell'altezza ferma finisce una riga più su**: 1465 invece di 1503, cioè l'altezza dell'intestazione. Il riquadro scorre già prima della misura (è `flex-1 min-h-0`), ma il margine dell'intestazione per l'aggancio delle righe (`scroll-padding-top`) arriva con la misura, e il browser riaggancia. Con `altezza="ferma"` lo scorrimento aspetta la misura.

**I filtri ripresi si controllano sui dati**, una volta, appena ci sono: via le colonne che non esistono più (TanStack le ignora, ma il bottone che azzera i filtri resterebbe acceso), e via i filtri che non lasciano righe. Nei filtri a scelta multipla (`arrHas`, `arrHasAny`) si guarda valore per valore, perché le scelte si sommano e un valore sparito non compare più nella tendina per poterlo togliere; negli altri si guarda il filtro intero.

**La riga aperta** (chiesta da Francesco nella stessa sessione: «ho selezionato la riga 40, apro il dettaglio, torno indietro, vorrei che tornasse alla riga 40»). Si ricorda l'id dell'ultima riga su cui si clicca dentro il riquadro (le righe portano `data-riga`), salvato subito, prima che l'app cambi pagina. Al ritorno, dopo lo scorrimento: se la riga non è intera fra l'intestazione e il fondo del riquadro la si porta a metà (`scrollIntoView({ block: "center" })`); se è già in vista non si muove niente; se non c'è più resta lo scorrimento. Serve `idRiga`. **Nessun segno sulla riga**: rese quattro forme in chiaro e in scuro (fondo grigio, fondo arancio tenue, contorno, niente), Francesco ha scelto «nessun segno». Il fondo grigio era anche lo stesso della riga scelta con la casella.

**Un difetto dello scorrimento infinito, trovato dalla prova** (c'era prima di `memoria`). L'`IntersectionObserver` consegna le notifiche a gruppi: se si scorre in fondo prima che arrivi la notifica iniziale di un osservatore appena creato, ne arrivano due nella stessa chiamata, «fuori vista» e poi «in vista». Il codice leggeva `voci[0]` e il passo non si caricava più, con la sentinella in vista, finché non si scorreva di nuovo. In CI succedeva in 3 passate su 4, in locale circa 1 volta su 6; la traccia del giro caduto: `cb 80, 2 voci, prima false`. Ora si legge l'ultima voce: 10 giri su 10 verdi.

## 89. Il virtualizzatore della tabella porta in vista una riga con gli stessi margini del browser (2026-11-02)

**La causa della prova instabile `data-grid › Celle Tipizzate, prova`** («expected -39.5 to be greater than or equal to 4», cadeva a tratti nel gate intero, in locale e in CI, mai da sola). Nella griglia, e nella tabella virtualizzata, una freccia fa due cose: chiede al virtualizzatore di TanStack di portare in vista la riga (`scrollToIndex`, `align: "auto"`) e sposta il fuoco nativo sulla cella, che il browser porta in vista da sé rispettando lo `scroll-padding` del riquadro (l'intestazione ferma sopra, `scroll-pb-2` sotto). I due calcoli non davano lo stesso punto: le posizioni del virtualizzatore partono dal corpo della tabella e non sapevano né dell'intestazione né del margine basso, quindi il suo bersaglio «riga in fondo» lasciava la riga **sotto** il fondo del riquadro, di quanto è alta l'intestazione (40px; la cella sta mezzo pixel dentro la riga: −39,5).

Di norma non si vedeva, perché il fuoco arriva dopo e corregge. Il difetto si apre in due condizioni insieme, tutte e due accertate con una sonda nel virtualizzatore:

1. **Il tasto arriva prima che il virtualizzatore abbia letto lo scorrimento del passo precedente.** La sua posizione interna si aggiorna solo con l'evento `scroll`, una volta per fotogramma; la prova preme il tasto seguente appena la condizione è vera, spesso nello stesso fotogramma. Con la posizione vecchia il virtualizzatore crede la riga fuori vista, sceglie l'allineamento in fondo e scrive il suo bersaglio corto (visto: il riquadro torna da 190 a 36, poi il fuoco lo porta a 227).
2. **Dopo `scrollToIndex` il virtualizzatore insegue il bersaglio per 5 secondi** (`reconcileScroll`, `MAX_RECONCILE_MS`), e lo riscrive ogni volta che il bersaglio cambia. Le righe che si montano scorrendo si misurano a 36,5px contro una stima di 37: ogni misura sposta il bersaglio di mezzo pixel, e il virtualizzatore riscrive il suo, cancellando la correzione del fuoco (visto: 603 → 403). Il fuoco non torna, perché la cella ce l'ha già.

Quanto spesso le due cose coincidono dipende dal ritmo, quindi dal carico: per questo cadeva nel gate intero e in passate diverse. Il difetto c'era prima di `memoria` (#181), che pure lo rendeva più frequente in CI: con la sonda la tabella di prima della #181 cade 8 volte su 12, quella con `memoria` 9 su 12.

**La correzione** (`DataTableVirtualizedBody`): il virtualizzatore riceve `scrollPaddingStart` e `scrollPaddingEnd` letti dal riquadro — lo `scroll-padding` calcolato dal browser, tradotto nel riferimento del corpo con la distanza del corpo dal capo del riquadro (con l'intestazione ferma: 0 sopra, intestazione più margine sotto). Si rimisurano a ogni render del corpo, perché lo `scroll-padding` alto arriva con la misura dell'intestazione fatta dalla tabella dopo il primo render, e con un `ResizeObserver` su riquadro e intestazione, che cambiano con la densità. Con gli stessi margini i due scrittori dello scorrimento danno lo stesso punto, e quello che il virtualizzatore riscrive tiene la riga in vista.

**Misurato** con il ciclo della prova eseguito dentro la pagina, allo stesso ritmo di `userEvent`, contro lo Storybook di sviluppo: col codice di prima 3 cadute su 5, tutte a −39,5; con la correzione 0 su 15. Il gate intero: vedi il diario del 2026-11-02.

**Da sapere per la prossima indagine di questo genere.** (a) Il gate non stampa i `console.log` delle scene: per tracciare si usa Playwright contro lo Storybook acceso. (b) Storybook pre-impacchetta le dipendenze in `node_modules/.cache/storybook/`: una sonda scritta dentro `node_modules` si vede solo dopo aver cancellato quella cartella e riavviato. (c) Una sonda che preme i tasti da Playwright, con un viaggio fra processi a ogni lettura, è più lenta di un fotogramma e il difetto non lo riproduce mai: il ciclo va eseguito dentro la pagina. (d) Lo stesso principio vale oltre questo caso: quando due meccanismi scrivono lo stesso `scrollTop`, devono calcolare lo stesso punto, o vince l'ultimo e l'ordine dipende dal tempo.

## 90. Un popup di Base UI prende il fuoco al fotogramma dopo l'apertura: i tasti che arrivano prima vanno al campo (2026-11-03)

**La causa della prova instabile `data-grid › Celle Tipizzate, calendario, prova`** («expected <div data-riga-id="voce-t-3" …> to be null»: il calendario si chiudeva, ma insieme si chiudeva anche la modifica, il campo della data spariva e il fuoco finiva sulla cella). Cadeva di rado e solo nel gate intero: una volta in locale sul ramo di #171b, una sul ramo di #183.

Base UI apre il popup subito, nel render, ma **ci porta il fuoco al fotogramma dopo**: `FloatingFocusManager` lo mette in coda con `enqueueFocus`, cioè dentro un `requestAnimationFrame`. Nel frattempo il fuoco è ancora dove era, e nella cella data era il campo. La prova riapre il calendario con `↓`, aspetta solo che il popup **esista**, poi preme `Esc`: se il fotogramma non è ancora passato, `Esc` arriva al campo, il campo lo passa alla modifica (`onKeyDownCella`), e la modifica si annulla. A macchina scarica il fotogramma vince quasi sempre, mentre a macchina carica può arrivare dopo il tasto. Riprodotto con una sonda in Chromium: `↓` ed `Esc` nello stesso giro, oppure con i fotogrammi rallentati di 150 ms, la modifica si chiude ogni volta; dopo un fotogramma, mai.

**La correzione** (`CellaDataGriglia`): a calendario aperto il campo non passa i tasti alla modifica. Ci pensa Base UI, che ascolta `Esc` su tutto il documento: chiude il calendario e il fuoco resta nel campo. La scena nuova `Celle Tipizzate, calendario ed Esc subito, prova` manda `↓` ed `Esc` con `fireEvent` nello stesso giro, quindi sempre prima del fotogramma: cade 3 volte su 3 senza la correzione e passa con.

**La regola che vale oltre il caso**: dopo l'apertura di un popup di Base UI, il fuoco *non* è ancora dentro. Un grilletto che resta a fuoco — un campo che apre un elenco, una cella che apre un calendario — deve ignorare i tasti che appartengono al popup mentre è aperto, oppure lasciarli a Base UI. Allo stesso modo, una prova che vuole parlare al popup aspetta che il fuoco ci sia entrato, non solo che il popup compaia.

## 91. La scala dei livelli: contenuto fermo sotto le barre ferme, barre sotto i popup, gli avvisi sopra tutto (2026-11-07)

**Da dove viene.** Proposte #197 e #198 di Studio. La barra di salvataggio era `fixed z-10`, l'intestazione e il piede fermi di `tassullo-data-table` sono `sticky z-20`: scorrendo, l'intestazione passava sopra la barra e ne prendeva i clic. E il toast di `sonner`, in basso a destra, compariva proprio sopra «Salva» e «Annulla», anche col salvataggio fallito, quando servono di nuovo.

**La scala che c'è, scritta** (prima ogni blocco sceglieva il suo, e non era scritta da nessuna parte):

| Livello | Chi |
|---|---|
| `z-10` | celle e colonne ferme della tabella, testata ferma e colonna laterale del guscio, `sidebar` di shadcn, intestazioni ferme del calendario |
| `z-20` | intestazione e piede fermi della tabella (sopra le celle ferme, come spiega il commento in `data-table.tsx`), testata del mese del calendario |
| `z-30` | **le barre ferme**: `tassullo-barra-salva` |
| `z-40` | dentro il calendario a eventi, assoluti nel loro contenitore |
| `z-50` | popup, menu, dialoghi, cassetti (preset shadcn) |
| `z-100` | l'anteprima di trascinamento del calendario |
| `sonner` | 999999999, dal suo foglio: sopra tutto |

Una barra ferma nuova va a `z-30`; un contenuto che resta fermo scorrendo sta sotto, a `z-10` o `z-20`. Non è un token: Tailwind non ha una scala di `z-index` nel tema, e i gradini di shadcn sono già questi.

**I toast sopra la barra.** La barra misura la propria altezza e la scrive in `--barra-salva-alta` sulla radice; finché c'è, l'elenco dei toast in basso (`[data-sonner-toaster][data-y-position=bottom]`) prende un margine sotto di quell'altezza. `sonner` posiziona l'elenco con `bottom`, e un margine su un elemento `fixed` si somma: il toast sale della barra e tiene il suo scarto di 24px (16 sul telefono). Scartate le altre due strade: un `offset` passato al `Toaster` vuole che l'app sappia della barra, e una modifica a `ui/sonner.tsx` è una divergenza di forma; una barra che mostra «Salvato» al posto del toast non copre il salvataggio fallito, che è il caso che conta. Il margine vuole `!`: il foglio di `sonner` è fuori dai livelli di Tailwind, e vincerebbe su qualunque utility. Si misura, non si conta in unità, perché sul telefono la barra va su due righe.

**La prova.** `Blocchi/Barra di salvataggio → Con una tabella e un avviso, prova`, in Chromium e WebKit: porta l'intestazione della tabella dietro la barra e chiede a `elementFromPoint` chi riceve il clic al centro di «Salva»; poi salva, il salvataggio fallisce, e misura il toast. Sul codice di prima cade sul primo punto; con la sola correzione del livello cade sul secondo. Una trappola trovata scrivendola: un `waitFor` sulla posizione del toast passava anche senza correzione, perché a metà dell'entrata il toast sta più in alto di dove si ferma. Si aspetta `data-mounted="true"` e la fine delle sue animazioni (`getAnimations()`), poi si misura una volta sola.

## 92. Un numero scritto a mano: un punto solo è il decimale, e il campo è un blocco su `input-group` (proposta #195, 2026-11-07)

**Da dove viene.** Proposta #195 di Studio. `leggiNumero` di `lib/numeri.ts` decide un punto senza virgola così: tre cifre dopo il punto sono migliaia. È giusto per un testo incollato da un gestionale, ma in un campo di quantità o di coefficienti `0.125` diventava **125**, `0.171` 171, `1.500` 1500, senza nessun avviso.

**La lettura per i campi scritti a mano: `leggiNumero(testo, { punto: "decimale" })`.** Senza l'opzione la funzione resta com'era, quindi chi la usa già non cambia. Con l'opzione:

| scritto | di serie | `punto: "decimale"` |
|---|---|---|
| `0.125` | `125` | `0.125` |
| `1.500` | `1500` | `1.5` |
| `20.78` | `20.78` | `20.78` |
| `1.234,5` | `1234.5` | `1234.5` |
| `1.234.567` | `1234567` | `1234567` |
| `12.5,3` | `125.3` | resta `12.5,3`, quindi non valido |
| `1e3` | `1000` | resta `1e3`, quindi non valido |

Con la virgola i punti devono essere migliaia scritte giuste, a gruppi di tre. Più punti senza virgola sono migliaia, perché un decimale non compare due volte. Si accettano solo cifre, un meno davanti e i separatori: `Number()` prenderebbe anche `1e3` e `Infinity`. Un testo che si potrebbe leggere in due modi non diventa un numero.

**Il caso da sapere è `1.500`.** Chi lo scrive pensando a millecinquecento ottiene 1,5. Il campo però lo riscrive `1,5` all'uscita: il valore cambia sotto gli occhi di chi scrive, non dopo. È la regola che Studio usava già nel suo `leggiDecimale`.

**Il campo, e la scala di §4bis.**

1. shadcn non ha un campo numerico: l'MCP trova `input`, `input-group` e `field`, e niente per «number».
2. Il ri-stile non si applica: non c'è un originale.
3. La strada più vicina è `@reui/number-field`, sopra il `NumberField` di Base UI. Provato il suo lettore (`parseNumber`, Base UI 1.8, `it-IT`): `0.125` → 125, `1.500` → 1500, `20.78` → **2078**. Il lettore è interno e non si sostituisce. In più blocca i caratteri non numerici mentre si scrive, quindi un testo sbagliato non può restare nel campo, e riporta dentro `min`/`max` un valore fuori dai limiti senza dirlo (`allowOutOfRange` di serie spento). Scartato.
4. Proposto in chat un blocco nostro, **approvato da Francesco** («Sì, procedi»): `tassullo-campo-numero`. Compone `field` e `input-group` così come sono, senza varianti, quindi come ogni blocco non ha una riga in `componenti-propri.json`.

**Le scelte del blocco.**

- Il valore è `number | null`, e si conferma all'uscita dal campo o con `Invio`, mai a ogni tasto: a metà digitazione `1,` o `-` non sono numeri.
- Un testo sbagliato o fuori dai limiti resta nel campo, con `aria-invalid` e il messaggio nel `Field`; il valore confermato non cambia. Mostrato un errore, il campo si ricontrolla a ogni tasto, e l'errore sparisce appena il testo torna giusto.
- `Invio` su un testo sbagliato non invia il modulo; `Esc` torna all'ultimo valore confermato, e se non c'è niente da disfare lascia il tasto a chi lo aspetta, come un dialogo.
- I collegamenti del `Field` sono gli stessi di `tassullo-form-field`, scritti nel blocco: `Campo` sta in un file che importa react-hook-form, e il campo numerico non deve portarselo dietro. Con react-hook-form si usa dentro un `Controller`.
- `inputMode="decimal"`. Il tastierino dell'iPhone non ha il segno meno: per un campo che ammette negativi lo si dice nella descrizione.
- **Il punto delle migliaia a riposo, non a fuoco** (chiesto da Francesco, «possiamo aggiungere anche il separatore migliaia?»). Fuori dal campo `1.234,5`; entrando il punto sparisce, `1234,5`; uscendo torna. Lasciarlo mentre si scrive non è un intralcio ma un errore: `1.234` riletto all'uscita, con un punto solo che è il decimale, diventerebbe 1,234. La funzione è `scriviNumeroConMigliaia` di `numeri`, a parte da `scriviNumero`: un secondo argomento a `scriviNumero` romperebbe chi la passa a `.map()`, come già fa una story del foglio a gruppi. Raggruppa le cifre sul testo, non con `Intl`, che scriverebbe `0.1` col valore esatto in virgola mobile, a venti cifre.

**La prova.** `Blocchi/Campo numerico → Quattro casi` scrive `0.125`, `1.500`, `1.234,5` e `dodici` ed esce dal campo; `Con un modulo, prova` prova `Invio`, `Esc`, l'errore che sparisce e l'errore dello schema. Col blocco che legge come prima (`leggiNumero(testo)`) `Quattro casi` cade sul primo campo, che mostra `125`; con l'opzione passa. `Migliaia, prova`: entra e esce da `1.234` senza cambiare niente, poi aggiunge una cifra; con il punto lasciato nel campo a fuoco cade, con le cifre nude passa.

## 93. I negativi in rosso: sui risultati, non sui fattori (richiesta di Francesco, 2026-11-07)

**Da dove viene.** Guardando il computo della proposta #196, Francesco ha chiesto un'opzione per mettere in rosso un numero negativo nel campo numerico, e nel computo i numeri negativi della riga, «come ad esempio il totale».

**La scelta.** Rese tre varianti affiancate su una voce con due detrazioni e un SOMMANO negativo: A, solo il segno meno (com'era); B, rosso su ogni numero negativo, anche le parti scritte a mano; C, rosso solo sui risultati. Francesco ha scelto **C** («C, solo risultati»). In un computo una parte negativa è il modo di scrivere una detrazione, non un'anomalia; a contare è il risultato a cui porta.

**Il colore** è `destructive-subtle-foreground`, il rosso fatto per il testo, e non `text-destructive`, che è il rosso dei fondi (3,52:1 sul fondo scuro, la trappola del `CLAUDE.md`). Aggiunte tre coppie a `check:contrast`: su pagina, su card e su riga selezionata, da 6,93:1 a 11,29:1 (28 coppie per modalità, 56 in tutto).

**Dove sta.**

- `coloreNegativo(valore)` e `ROSSO_NEGATIVO` in `numeri`: la classe in un posto solo, come i toni di `toni`. Zero, `-0`, `null` e `undefined` non sono negativi.
- Nel foglio a gruppi **il blocco non cambia**: i risultati sono celle calcolate, e la loro `rendi` restituisce ciò che la pagina vuole. Il rosso si passa lì; la scena «Negativi» è la ricetta.
- `CampoNumero` ha `negativiInRosso`, spento di serie. Il rosso segue il valore **confermato**: mentre si scrive un testo diverso, o con un errore, il campo non lo prende. Il rosso è del testo, non del bordo: un campo in errore resta riconoscibile dal bordo e dal messaggio.

**Le prove.** `Blocchi/Foglio a gruppi → Negativi, prova` chiede che in rosso ci siano esattamente i sei risultati negativi della scena, nessun fattore e nessun positivo: col rosso spento cade. `Blocchi/Campo numerico → Negativi, prova` controlla il rosso a riposo, la sua assenza mentre si scrive e la conferma di un negativo nuovo.

## 94. La cella a scelta del foglio: il fuoco sul grilletto appena si apre, e `Tab` passa al foglio (2026-11-07)

**La causa di una caduta a tratti di `foglio-gruppi › Cella a scelta, prova`** nel gate intero (una volta su tre giri, in scuro/aperto): `toHaveFocus` scaduto sul prezzo dopo «`Invio`, poi `Tab`». Da sola la prova passava 5 volte su 5, e due passate intere 669 su 669.

Aprendo la modifica di una cella a scelta, la cella chiusa sparisce e il `Select` compare aperto; l'elenco prende il fuoco **al fotogramma dopo** (§90). In mezzo il fuoco era sul `body`, e un `Tab` arrivato lì non passava dal foglio: lo gestiva solo l'elenco, che il fuoco non l'aveva ancora. La prova manda `Tab` appena l'elenco compare, quindi a macchina carica a volte arrivava prima. Riprodotto in modo deterministico: `Invio` e `Tab` con `fireEvent` nello stesso giro lasciano il fuoco nell'elenco, ogni volta.

**La correzione**: il grilletto ha `autoFocus`, quindi fino al fotogramma dopo il fuoco sta su di lui e non sul `body`, e passa `Tab` al foglio come l'elenco. `Esc` lo gestisce già Base UI su tutto il documento. Scena nuova `Cella a scelta, Tab subito, prova`: senza la correzione cade 3 volte su 3, con la correzione passa, in Chromium e in WebKit.

È la regola del §90 una seconda volta: un controllo che apre un popup tiene il fuoco, e gestisce i tasti, fino a quando il popup non l'ha preso davvero.

## 95. Storybook mette in pausa le animazioni durante axe, e se axe trova una violazione la pausa resta: una caduta ne trascina altre quattro (2026-11-07)

**La causa delle cinque prove di `testo-segnaposto` che cadevano insieme** (voci del diario dal 2026-11-03: «Elenco, stato tenuto fuori, prova» con `aria-hidden-focus` e `aria-input-field-name`, e «Niente che corrisponda», «Spazio accanto al dato», «Scrivere accanto a una pillola», «Proposte» con l'elenco fermo e le animazioni `["exit:paused:0"]`). Sono **due difetti in fila**, e solo il primo dipende dal carico della macchina.

**Chi mette in pausa l'animazione d'uscita è Storybook.** Nei test (`isTestEnvironment()`, vero sotto Vitest in un browser), finita la `play`, `runStory` di Storybook 10.6 chiama `pauseAnimations()`: aggiunge in `<head>` uno `<style>` senza `id` con `animation-play-state: paused !important` su tutto, esegue gli `afterEach` — fra cui quello di `addon-a11y`, che lancia axe e sotto Vitest **lancia un errore** se trova violazioni —, e solo dopo toglie lo stile. Le due chiamate sono in fila senza `finally`: se `afterEach` lancia, lo stile **resta**, e resta per tutte le scene seguenti del file, che girano nella stessa pagina. Da lì ogni animazione d'uscita nasce ferma a zero, Base UI aspetta che finisca (`useAnimationsFinished`) per smontare il popup, e il popup resta lì. Le quattro scene che aspettano la chiusura dell'elenco vengono tutte **dopo** «Elenco, stato tenuto fuori» nel file, e sono le sole fra quelle seguenti che aspettano un popup chiuso.

Riprodotto in modo deterministico: aggiunto un `<img>` senza `alt` in fondo a «Elenco, stato tenuto fuori», cadono **le stesse cinque scene**, con le animazioni `["exit:paused:0"]`, e uno stile di pausa in più in `<head>` all'inizio di ognuna. La cache di Storybook non c'entra: la caduta si riproduce senza nessuno Storybook acceso. Lo Storybook di sviluppo contava solo come carico sulla macchina, che serve al secondo difetto.

**Perché cadeva la prima, e solo a macchina carica.** «Elenco, stato tenuto fuori» finiva subito dopo aver scelto un gruppo nel `select`. Il menu del `select` di Base UI **non si smonta**: chiuso, resta nel documento dentro un contenitore `hidden`. Ma ci arriva **un fotogramma dopo** la scelta, e fino ad allora ha le guardie del fuoco con `tabindex="0"` e `aria-hidden`, e l'elenco senza nome — è ciò che axe segnalava. axe parte due millisecondi dopo la fine della `play` e dura circa 90 ms: a macchina scarica il fotogramma arriva prima che axe legga il menu, a macchina carica dopo. Riprodotto rallentando i fotogrammi: **3 su 3** col solo file.

(Che `aria-hidden-focus` venisse segnalata anche nella passata `aperto`, dove l'imbracatura la spegne, ha una sua ragione: Storybook unisce i parametri chiave per chiave ma **sostituisce gli elenchi**, e le `rules` del meta di `testo-segnaposto` — dove si spegne `scrollable-region-focusable` — prendono il posto di quelle di `vitest.setup.ts`. In quel file `aria-hidden-focus` resta quindi armata in tutte e due le passate. Non è stato cambiato: qui ha aiutato.)

**Le due correzioni, ognuna con la sua prova che cade senza.**

- **La pausa rimasta si toglie all'inizio di ogni scena**: un `beforeEach` in `.storybook/vitest.setup.ts` chiama `togliPausaRimasta()` (`.storybook/prove/pausa.ts`). A quel punto uno stile così può essere solo un avanzo: quello della scena in corso nasce dopo la sua `play`. Lo riconosce dal testo, perché Storybook non gli dà un `id`. La prova sta in `Primitive/Popover`: `Una pausa rimasta, prova` chiama `pauseAnimations()` e non lo toglie, come una scena caduta; `Si chiude dopo una pausa rimasta, prova`, subito dopo, apre e chiude un popover e aspetta che si smonti. Senza il `beforeEach` la seconda cade **9 su 9** (Chromium chiaro/chiuso e scuro/aperto, WebKit, tre giri), col riquadro `paused:0`; con, passa. Se una versione nuova di Storybook cambia il testo dello stile, la funzione non trova più niente e questa scena cade invece di tacere.
- **Una scena che finisce con la scelta in un `select` aspetta che il menu sia nascosto** (`gruppiChiusi` in `testo-segnaposto.stories.tsx`, sul `hidden` del contenitore, non sulla sparizione del menu, che non sparisce). La prova è `Elenco, gruppo scelto coi fotogrammi lenti, prova`: ritarda i fotogrammi di 500 ms, ben oltre i 90 ms di axe, e li lascia lenti anche mentre axe legge, come sulla macchina carica; tornano normali all'inizio della scena dopo, con la pulizia del suo `beforeEach`. Senza l'attesa cade **9 su 9** (le stesse due regole in Chromium, `aria-input-field-name` in WebKit); con, passa.

**Una trappola nel costruire la seconda prova.** Base UI mette tutti i suoi fotogrammi in **una coda sola** per la pagina (`Scheduler` di `@base-ui/utils/useAnimationFrame`): se un fotogramma vero era già stato chiesto quando si rallenta, la coda intera parte con quello, e la chiusura arriva a tempo pieno. Con un ritardo di 150 ms e senza svuotare la coda la scena senza correzione passava in Chromium 3 volte su 4. La prova lascia quindi passare due fotogrammi veri prima di rallentare.

**La regola che vale oltre il caso**: una scena finisce a pagina ferma. Quello che la `play` lascia in movimento lo legge axe a metà, e se axe lo segnala, per colpa di Storybook, la pausa rimasta si portava dietro le scene seguenti. È la stessa famiglia di §90 e §94, dal lato opposto: là il fuoco entrava nel popup al fotogramma dopo, qui il menu ne usciva al fotogramma dopo.

## 96. Una scena che finisce con un popup in chiusura: l'attesa sta nell'imbracatura, prima di axe (deciso da Francesco, 2026-11-07)

**La causa della caduta a tratti di `data-grid › Celle Tipizzate, calendario, prova`** nel gate intero (passata chiaro/chiuso, una volta su tre giri): `aria-hidden-focus` sulle guardie del fuoco del calendario.

**Cosa legge axe.** Storybook, finita la `play` e prima di axe, mette in pausa le animazioni (§95), e lo fa ripartendo ogni animazione da capo e fermandola all'istante zero. Se la scena finisce mentre un popup si sta chiudendo, la sua animazione d'uscita resta ferma lì per tutta la lettura di axe; Base UI aspetta che finisca per smontare il popup, e axe legge il popup a metà. Il `popover` chiuso, finché resta montato, tiene le guardie del fuoco con `tabindex="0"` e `aria-hidden` (in WebKit le stesse guardie hanno `role="button"` e nessun nome, quindi `aria-command-name`). Il menu a tendina invece, chiudendosi, porta le sue a `tabindex="-1"`: per questo due scene che finiscono con un menu in chiusura passavano.

**Perché solo a volte.** La scena riapre il calendario con `↓`, aspetta che compaia e preme `Esc`. Di solito, nel frattempo, il fuoco è entrato nel calendario; `Esc` lo chiude e il fuoco torna al campo **dopo** che il calendario è smontato, quindi l'ultima attesa — il fuoco nel campo — implica la pagina ferma. Ma il fuoco entra nel calendario al fotogramma dopo l'apertura (§90): a macchina carica `Esc` arriva prima, il fuoco non ha mai lasciato il campo, l'ultima attesa passa subito e la scena finisce col calendario che si sta chiudendo. Riprodotto: con i fotogrammi rallentati di 120 ms la scena cade 3 volte su 3.

**Il censimento.** Una sonda temporanea nell'imbracatura ha registrato, alla fine di ogni `play`, che cosa avesse `data-ending-style` (l'attributo di Base UI per un'uscita in corso), su tutte le 679 scene, a fotogrammi normali e rallentati di 120 ms, popup chiusi e aperti. Popup in chiusura a fine scena: il calendario di `data-grid` (solo coi fotogrammi lenti), il menu di `data-table › Home Colonna Bloccata, prova` (sempre), quello di `Pagine/Admin › Con Dati, disattiva e annulla, prova` (coi fotogrammi lenti), la nota di `testo-segnaposto › Sola lettura, prova` e il tooltip di `App shell › Collassato, menu di un gruppo`. Il menu del `select` di §95 non compariva più solo perché `gruppiChiusi` lo aspettava già. Altre uscite in corso, che popup non sono: i pannelli di `App shell › Scheda Lunga, prova` e le spunte di `Albero Righe Madri, fondo, prova`. Le **entrate** non si aspettano: la pausa di Storybook le mostra al fotogramma finale per costruzione.

**La decisione: una volta sola, nell'imbracatura.** Due strade: un'attesa in ogni scena che chiude un popup, come `gruppiChiusi` di §95, oppure una sola in `.storybook/vitest.setup.ts`. Francesco ha scelto la seconda, il 2026-11-07. La ragione: il caso del calendario non si vedeva leggendo il codice — l'ultima attesa sembrava giusta —, quindi un elenco di scene da correggere non sarebbe mai stato completo, e ogni scena nuova poteva rifare lo stesso errore.

**Come è fatta** (`aspettaPaginaFerma` in `.storybook/prove/pausa.ts`, `afterEach` di `vitest.setup.ts`). Storybook esegue gli `afterEach` **in ordine inverso**: quello dell'ultimo gruppo di annotazioni, dopo `getProjectAnnotations()`, gira dopo quelli della scena e **prima** di quello di axe. Messo per primo, invece, girerebbe dopo axe, e quando axe lancia non girerebbe affatto. Se niente fuori da un contenitore `hidden` ha `data-ending-style`, esce subito, e non costa niente. Altrimenti toglie lo stile di pausa, aspetta che le uscite finiscano, e rimette **lo stesso** elemento, così è Storybook a toglierlo dopo axe. Un popup che in cinque secondi non si è chiuso fa cadere la scena col suo nome: è un difetto, non una lentezza. Le due attese finali di `gruppiChiusi` sono state tolte; resta quella a metà di `Elenco, stato tenuto fuori`, che serve alla prova e non ad axe.

**Le prove.**

- `Blocchi/Data Grid → Celle Tipizzate, calendario in chiusura a fine scena, prova` (etichetta `webkit`): `↓` ed `Esc` con `fireEvent` nello stesso giro, poi la scena finisce appena il calendario ha `data-ending-style`. Arma `aria-hidden-focus` per conto suo, così è armata anche nella passata `aperto` e in WebKit. Senza l'attesa cade **9 su 9** (Chromium chiaro/chiuso e chiaro/aperto con `aria-hidden-focus`, WebKit con `aria-command-name`, tre giri); con, passa.
- `Celle Tipizzate, calendario, prova`, coi fotogrammi rallentati di 120 ms: senza l'attesa cade 3 su 3, con passa 3 su 3.
- `Blocchi/Testo con segnaposto → Elenco, gruppo scelto coi fotogrammi lenti, prova` senza più `gruppiChiusi` in fondo: senza l'attesa dell'imbracatura cade in Chromium e in WebKit, con passa. È diventata la seconda prova di questa attesa.

**La regola che vale oltre il caso**: una scena non ha bisogno di aspettare da sé che un popup si chiuda prima di axe, ci pensa l'imbracatura. Deve ancora aspettarlo quando la `play` prosegue e il popup in chiusura le darebbe fastidio: quella è un'attesa della prova, non di axe.

## 97. Un importo in euro: il punto è delle migliaia, i decimali al massimo due, e il testo incollato si pulisce (proposta #219, accettata da Francesco il 2026-11-08)

**Da dove viene.** Proposta #219 di Studio. `tassullo-campo-numero` legge con `punto: "decimale"` (§92), giusto per quantità e coefficienti. In un campo «Importo lavori (€)» però `1.500` diventava **1,50 €**: il campo lo riscrive all'uscita, ma senza errore, e sono tre ordini di grandezza su un importo. La regola di serie di `leggiNumero` legge giusto `1.500`, ma accetta testi scritti male (`12.5,3` → 125,30; `1,500.50` → 1,50; `0.125` → 125).

**La lettura: `leggiNumero(testo, { punto: "importo" })`.** Le regole della proposta, così come scritte:

- il punto è delle migliaia quando raggruppa bene (1–3 cifre, poi gruppi di tre), e il primo gruppo non comincia con lo zero: `1.500` → 1500, `0.125` rifiutato;
- un punto solo seguito da una o due cifre è il decimale del tastierino, perché non può essere delle migliaia: `15.00` → 15, `12.5` → 12,5;
- la virgola è il decimale, con al massimo due cifre: `1.500,5` → 1500,5; `,50` → 0,5;
- tutto il resto resta com'è scritto, quindi non valido: `1.234.56`, `12.5,3`, `1,500.50`, `0,125`, `1500,555`.

**La pulizia del testo incollato** (Francesco, accettando: «pulizia di eventuali spazi, simboli di valute etc … se fa copia incolla di una cifra presa da un documento»). Prima di leggere si tolgono: gli spazi di ogni tipo, compresi quello che non va a capo e quello stretto che `Intl` mette fra numero e `€`, e i caratteri larghi zero che si portano dietro le pagine web; `€`, `EUR`, `euro` in qualunque forma di maiuscole; un `+` davanti. Il meno tipografico (`−`) e il trattino lungo (`–`) davanti diventano il meno. Un'altra moneta (`$`, `£`, `USD`) **non** si toglie: il testo non si legge, perché non è un importo in euro. La pulizia vale solo per `"importo"`: le altre due letture non cambiano, e chi le usa già (griglia, foglio a gruppi, campo normale) non vede differenze.

**Il campo: `importo`.** Su `CampoNumero` un'opzione sola, spenta di serie, che:

- legge con `punto: "importo"`;
- a riposo scrive sempre due decimali con `decimale(v, 2)`: `1.500,00`. Non `valuta()`, che porta già il simbolo e l'avrebbe scritto due volte accanto all'unità del campo;
- mette di serie l'unità `€` prima del numero, come la documentazione del campo consigliava già; `unita` e `posizioneUnita` la cambiano;
- dà un messaggio suo: «Scrivi un importo con al massimo due decimali, per esempio 1.500,00.».

Il blocco è nostro e compone `field` e `input-group` senza varianti: nessuna riga in `componenti-propri.json`.

**Un difetto trovato scrivendo la prova.** Il campo riconosceva un testo rifiutato perché `leggiNumero` lo restituisce non nella forma canonica di un numero. Con `"decimale"` è sempre vero; con `"importo"` no: `0.125` è rifiutato ma è già canonico, e il campo lo accettava come 0,125 (a riposo `0,13`). Per un importo il campo rifiuta anche un valore letto con più di due decimali, che una lettura riuscita non può dare.

**Il limite di due decimali è voluto.** *(Superato da §98: da 2 a 4 decimali, e le cifre in più si arrotondano invece di essere rifiutate; anche `0.125` ora si legge.)* È ciò che il campo mostra a riposo: un terzo decimale verrebbe arrotondato a vista senza avviso. Per un prezzo unitario che ne ha bisogno di più si usa il campo normale con `unita="€"`.

**L'ambiguità che resta.** `1.50` vale 1,50 e `1.500` vale 1.500: li separa uno zero. A riposo il campo scrive `1,50` o `1.500,00`, quindi il valore letto si vede appena si esce.

**Le prove.** Fuori dal browser, 49 testi (i 29 della proposta, più 20 incollati: spazi che non vanno a capo, `EUR`, `euro`, il meno tipografico, `$`, `USD`, `0.500,00`, `€` da solo) danno tutti il risultato atteso; le letture di serie e `"decimale"` restano invariate. In Chromium `Blocchi/Campo numerico → Importo, prova` incolla dodici testi ed esce dal campo, e controlla quello che resta scritto, il valore confermato e l'errore. Col campo che legge come prima cade al primo testo (`1.500` → `1,50`).

**Fuori dalla proposta, e non deciso.** Le colonne in euro di `tassullo-data-grid` e del foglio a gruppi leggono ancora con la regola di serie, quindi accettano `12.5,3` come 125,30. Passarle a `"importo"` farebbe rifiutare anche il formato inglese incollato da un gestionale (`1,500.50`): è una scelta da fare con un caso vero davanti.

## 98. Un importo con più decimali: da 2 a 4, e le cifre in più si arrotondano invece di fermare il campo (proposta #222, accettata da Francesco il 2026-11-08)

**Da dove viene.** Proposta #222 di Studio, seguito della #219 (§97). `<CampoNumero importo>` teneva al massimo due decimali e rifiutava il resto; un prezzo unitario come 0,1234 €/kg non si poteva scrivere in un campo d'importo. La proposta chiedeva una proprietà `decimali` da 0 a 4, di serie 2, e il rifiuto oltre quel numero.

**Tre scostamenti dalla proposta, tutti decisi da Francesco.**

- **Da 2 a 4, non da 0.** La proposta voleva a riposo «almeno due decimali»: con `decimali={0}` il campo avrebbe rifiutato `1.500,50` e poi scritto `1.500,00`. Il caso d'uso vero è 3–4. Francesco: «Sì, da 2 a 4».
- **Si arrotonda, non si rifiuta.** Francesco, durante il lavoro: «se sono ammessi 2 decimali e ne scrivo 4 deve essere previsto l'arrotondamento del numero inserito». Vale anche per i due decimali di serie, quindi cambia la lettura della #219: `0,125` prima era un errore, adesso dà 0,13.
- **Un punto che migliaia non può essere è il decimale.** La #219 rifiutava `0.125` perché non si sapeva cosa fosse. Adesso la regola è una sola: il punto è delle migliaia quando raggruppa bene (primo gruppo da 1 a 3 cifre senza zero davanti, poi gruppi di tre); altrimenti è la virgola del tastierino, con qualunque numero di cifre dopo, e le cifre in più si arrotondano. `0.125` → 0,13 con due decimali, 0,125 con quattro; `1234.567` → 1.234,57. Francesco ha scelto «A» dopo aver visto le due strade; `1.234` resta milleduecentotrentaquattro con qualunque `decimali`.

**Le regole d'arrotondamento.**

- **La metà per eccesso, lontano dallo zero** (Francesco: «A, per eccesso», fra metà per eccesso, metà al pari e troncamento): `0,125` → 0,13, `-0,125` → -0,13, `0,99995` con quattro decimali → 1. È la regola dell'arrotondamento al centesimo dell'euro (Reg. CE 1103/97).
- **Sulle cifre scritte, non sul numero in virgola mobile**: `arrotonda()` in `numeri.ts` lavora sulla stringa. Con `Math.round(x * 100) / 100` `1,005` darebbe 1,00, perché `1.005 * 100` vale `100.49999…`; sulle cifre dà 1,01, ed è nella prova.
- **In silenzio.** Sono state affiancate due versioni in una scena: A in silenzio, B con una nota sotto il campo («Arrotondato a due decimali: era 0,125.»). Francesco ha scelto A. L'arrotondamento si vede comunque: il campo riscrive il numero all'uscita, come già fa il campo normale con `1.500` → `1,5`. La nota, l'interruttore della prova e la funzione che la serviva sono stati tolti.

**Cosa cambia nel codice.**

- `numeri.ts`: `OpzioniLettura.decimali` (tipo `DecimaliImporto = 2 | 3 | 4`), che conta solo con `punto: "importo"`. La virgola accetta qualunque numero di decimali, e così il punto quando migliaia non può essere; il gruppo delle migliaia ha ora una regola sua (`MIGLIAIA_IMPORTO`, primo gruppo senza zero davanti), perché con la regola generale `0.125` sarebbe diventato 125.
- `campo-numero.tsx`: la prop `decimali`; a riposo `formattatore({ minimumFractionDigits: 2, maximumFractionDigits: decimali })`, quindi `1.500,00` e `0,1234`. Il controllo sui decimali dopo `leggiNumero` (§97, «un difetto trovato scrivendo la prova») è tolto: ogni numero scritto in forma canonica ora è un importo leggibile, e un testo rifiutato non è mai canonico. Il messaggio d'errore diventa «Scrivi un importo, per esempio 1.500,00.», perché i decimali non sono più un motivo di rifiuto.

**Le prove.** `Importo, prova` incolla quindici testi nel campo a due decimali (sette nuovi: `0,125`, `-0,125`, `1,005`, `0.125`, `1.500,999` arrotondati, e i due rifiuti che restano) e otto in un campo a quattro (`0,1234`, `0.125`, `1,500`, `1.500`, `1.500,12345`, `12.1234`, `0,99995`…). Con l'arrotondamento cambiato in troncamento la scena cade.

**Non rompe chi aggiorna, salvo un caso voluto.** `decimali` è di serie 2 e il punto delle migliaia non cambia. Cambia ciò che prima era un errore: con `importo`, tre decimali o `0.125` adesso si accettano arrotondati. In Studio l'unico campo `importo` è «Importo lavori».

## 99. Cinque proposte di Studio in una PR: cosa è stato accettato, cosa respinto e perché (#225, #226, #228, #229, #230, accettate da Francesco il 2026-11-12)

**Il campo numerico dice al modulo che è sbagliato (#225).** `onErrore(messaggio | null)` parte quando l'errore del campo compare, cambia o sparisce. Scartato `setCustomValidity`: farebbe comparire il fumetto del browser nei moduli che non dichiarano `noValidate`. `inputMode` non è più fisso: di serie `decimal`, `text` da solo con un `min` negativo (il tastierino decimale di iPhone non ha il meno), e quello passato dall'app vince. Senza `min` resta `decimal`: cambiare la tastiera a tutti i campi per i pochi che vanno sotto zero sarebbe un peggioramento per gli altri.

**`react-pdf` e `pdfjs-dist` si fissano insieme (#226).** `react-pdf@11.0.0` dipende da `pdfjs-dist` 6.3.289 esatta; l'item dichiarava le due senza versione, npm installava la 6.5.438 e il worker importato con `?url` non combaciava: anteprima bianca. Le due versioni sono esatte nell'item e nel `package.json`, e `check:riferimenti` le confronta con la `react-pdf` installata: aggiornarne una sola fa fallire il gate. `paginaIniziale` si rilegge quando cambia, e `onPagina` parte solo a pagina cambiata.

**Il seguito della risposta non si cambia (#228, punto 1: respinto).** La logica sta nel pacchetto `@shadcn/react` (0.3.1), non in un file nostro: il seguito si sgancia sui gesti di chi legge e sulle funzioni di `useMessageScroller()`. Misurato in Chromium e WebKit: dopo `scrollToMessage` il riquadro resta sul messaggio mentre il testo arriva; dopo `scrollTop = 0` scritto da codice torna in fondo (da 373 px a 1 px). La via per un «vai alla fonte» è `scrollToMessage`. **I bottoni del piede (punto 2)** li scrive l'app: il componente non cambia, l'esempio e la regola sì (un nome per risposta).

**Il cassetto del guscio si chiude dopo un clic di navigazione (#229).** Voce, sottovoce, marchio se è un collegamento; non il titolo di un gruppo, non una voce spenta. L'`onClick` del `render` dell'app resta: Base UI fonde i due. Il menu dell'utente e il selettore di contesto non lo chiudono. Nel gate il ramo telefono è reso sostituendo `matchMedia` (§46); la prova vera è a 375px in Chromium.

**Gli stati del selettore di contesto (#230).** `stato`, `messaggioErrore`, `onRiprova` su barra e selettore. In errore il menu si monta anche senza voci. Respinto lo spazio per azioni libere nel menu: nessun caso preciso lo chiede. Nella colonna il segno d'errore è neutro e non rosso: il fondo è scuro anche in modalità chiara, e il rosso del testo lì fa 2.22:1. «Cambia» si riduce all'icona con una container query sulla barra (384px), non sulla finestra.

**Una prova che apre un PDF aspetta l'apertura fino a 20 secondi.** Nel primo gate intero «Pagina iniziale» è caduta in una passata su quattro. Misurato: la stessa scena impiega da 0,2 a 3,2 s secondo il carico, perché il worker di pdf.js parte da zero. È l'unica attesa allungata, e solo quella dell'apertura. La pagina al momento della caduta non è stata catturata: la causa è dedotta dai tempi.

## 100. La faccia a schede sta dentro `tassullo-data-table`: la prop `schede` (proposta #227, accettata da Francesco il 2026-11-12)

**Il problema.** Il blocco diceva: per una lista pensata anche per il telefono, una faccia a schede scelta con `useSoglia`. Ogni app la riscriveva: in Studio due componenti per lista, con ricerca, filtri, ordinamento e azioni di riga scritti due volte.

**La forma.** `schede={{ soglia, scheda: (riga) => … }}`. `soglia` è una media query in forma `min-width`, come quella di `useSoglia`: sopra c'è la tabella, sotto un elenco con una scheda per riga. Le righe vengono dallo stesso modello della tabella, quindi ricerca, filtri della `barra`, ordinamento, pagine, conteggio, `memoria` e stati vuoti sono gli stessi e non si riscrivono. Il contenuto della scheda lo scrive la pagina; casella di selezione e menu «⋯» li mette il blocco. Le intestazioni non ci sono più, quindi l'ordinamento passa a una tendina «Ordina per» con un bottone che inverte il verso, sullo stesso stato.

**Elenco continuo, non schede staccate.** Rese affiancate in chiaro e in scuro: A, un riquadro per riga; B, un solo riquadro con le righe divise da un filo. Francesco ha scelto la B: meno altezza e lo stesso riquadro della tabella. La A e la scena di confronto sono tolte.

**Senza la prop non cambia niente.** Del ramo tabella sono toccate otto righe, e il blocco non interroga `matchMedia` se `schede` manca: per questo la soglia si legge con una copia interna della logica di `useSoglia` e non con l'item, che andrebbe chiamato sempre.

**Dove non si attiva.** Con `perPagina="virtuale"` e con `getSottoRighe` la lista resta una tabella, e in sviluppo il blocco lo scrive in console. Riordino, pannello di riga, piede dei totali, colonne ridimensionabili o bloccabili non hanno effetto sulle schede.

**La ricetta con `useSoglia` resta** per le liste la cui faccia stretta non è la stessa lista. Lette le tre pagine che la usano: «Lista a due facce» cambia i filtri in chip e apre il dettaglio dalla scheda; la pagina dei prodotti e `tassullo-pagina-lista` raggruppano le righe e hanno un pannello che si apre nella scheda. Nessuna delle tre è stata portata a `schede`.

**Le prove.** Nel gate la finestra è larga: il ramo stretto è reso sostituendo `matchMedia` per la sola query (§46). In Chromium a 375×812, senza sostituzioni: dieci schede, niente scorre di lato; in touch menu e tendina 48px, caselle con area di 58×46; con `altezza="ferma"` e `"infinito"` l'elenco scorre dentro il riquadro e arriva a 120 schede; con `memoria` la pagina 2 resta passando a 1280, tornando a 375 e ricaricando, senza errori in console. Le due scene di altezza ferma e memoria non hanno una `play`: le misure sono state prese a mano.

## 101. La paginazione fatta dal server sta dentro `tassullo-data-table`: la prop `server` (proposta #236, 2026-11-14)

**Il problema.** La tabella pagina, cerca, filtra e ordina le righe che riceve. Un elenco che il server dà a pagine (gli utenti di Studio: qualche centinaio per chiamata) non si poteva mostrare: Studio chiedeva fino al limite e avvisava quando le righe arrivate lo toccavano.

**La forma.** Un oggetto solo, `server={{ totale, pagina, onRichiesta, inCaricamento }}`, più `perPagina`, che c'era già e che col server è il numero di righe per pagina tenuto dall'app. Un oggetto e non quattro prop sciolte perché le quattro hanno senso solo insieme, e la presenza dell'oggetto è l'interruttore. Dentro, TanStack lavora con `manualPagination`, `manualFiltering`, `manualSorting` e `rowCount`; la pagina è nello stato controllato, e `onPaginationChange` diventa una richiesta.

**Una richiesta intera, non un callback per cosa.** `onRichiesta` riceve sempre tutto: `pagina` (da 0), `perPagina`, `scarto` (`pagina × perPagina`), `ricerca`, `filtri`, `ordinamento`. L'app la mette nel proprio stato e la manda al server, come una chiave di `useQuery`. Ricerca, filtri e ordinamento restano nella tabella (così `memoria` e i filtri della `barra` funzionano come prima): cambiarli riporta alla prima pagina. La prima richiesta la fa la tabella appena montata, perché solo lei sa cosa ha ritrovato `memoria`; uno `StrictMode` che rilancia l'effetto non la rimanda (la stringa dei criteri è uguale all'ultima inviata).

**La ricerca aspetta 300 ms dall'ultimo tasto.** Senza, «calce» erano cinque richieste: misurato nella prova, 10 richieste invece di 6 col ritardo tolto. Una casella svuotata vale subito, così «Togli i filtri» è una richiesta sola.

**Il caricamento non svuota.** Con `inCaricamento` le righe di prima restano, il riquadro ha `aria-busy`, e in fondo il conto lascia il posto a uno spinner e «Caricamento…» (nel `role="status"` che c'era, quindi lo si sente). Niente opacità sulle righe: abbassa il contrasto del testo e axe lo misura. Senza righe, lo stato vuoto diventa «Caricamento…» invece di «Non c'è ancora niente».

**Le scelte sui casi di confine.**
- `"infinito"` e `"virtuale"` col server non valgono: si torna alle pagine da 25, con un avviso in sviluppo. Caricare altre pagine scorrendo è un'altra forma, non chiesta.
- Il riordino a trascinamento si spegne: riordina l'elenco intero, che la tabella non ha.
- **La selezione è della pagina**, e si svuota a ogni richiesta nuova. Le righe delle altre pagine la tabella non le ha, quindi `barra(scelti)` non potrebbe darle; e un'azione di massa su righe che non si vedono è l'errore che `memoria` già evita non ricordando la selezione. «Seleziona tutte» seleziona la pagina.
- **I filtri sfaccettati non contano più sulle righe arrivate**: il conteggio di una pagina non è quello dell'elenco. Con `opzioni` scritte dall'app le voci restano tutte, col `count` che l'app dà (il server sa contare) e nessuno se non lo dà; senza `opzioni`, le voci sono i valori arrivati, senza conteggio. Il filtro a intervallo non mostra il conteggio, e `min`/`max` vanno dati. La tabella lo riconosce da `tabella.options.manualFiltering`, senza una prop nuova sui filtri.
- `piede` somma la pagina: il totale dell'elenco lo calcola il server e lo scrive la cella. Il conto delle foglie di un albero si toglie, per la stessa ragione.
- **La pagina che non c'è più**: tolta l'ultima riga dell'ultima pagina, la tabella chiede l'ultima che resta. Lo guarda solo quando arriva un totale nuovo a caricamento finito, perché fra la richiesta e il momento in cui l'app accende `inCaricamento` può passare un render col totale vecchio, e lì una pagina appena chiesta sembrerebbe fuori elenco.

**Senza `server` non cambia niente.** Ogni ramo nuovo è sotto `conServer`; le opzioni di TanStack che col valore `undefined` toglierebbero alla tabella il suo stato (`state.pagination`, `onPaginationChange`) si scrivono solo col server. L'unica riga toccata fuori: `schedeSenzaEffetto` guarda `"virtuale"` solo senza server.

**Le prove.** `Dal server, prova`: il server finto risponde a mano («Consegna la pagina»), così il caricamento si guarda senza contare sul tempo. Tredici mutazioni del codice, una per pezzo (`rowCount`, `manualPagination`, il «Caricamento…» del piè e del corpo vuoto, `aria-busy`, il ritardo della ricerca, l'ordinamento nella richiesta, la prima richiesta, il ritorno alla prima pagina, la selezione svuotata, la pagina che non c'è più, il totale nel piè, le opzioni del filtro): tutte e tredici fanno cadere la prova. Il corpo vuoto è caduto solo dopo aver aggiunto l'asserzione sul `tbody`: la prima stesura guardava il solo piè. Una quattordicesima, `manualSorting`, non si può far cadere con un server onesto: il server ordina la pagina e la tabella, riordinandola, ottiene lo stesso ordine. Lo si scrive, non lo si aggira.

## 102. Ondata 5 di Studio: lo stato «Corrente», i selettori con nome nel controllo, le righe per pagina come tipo (proposte #242, #243, #244, scelte di Francesco il 2026-11-15)

**#242 — `corrente` è uno stato, non un esito.** Un archivio di documenti (schede tecniche, di sicurezza, ambientali) sa solo quale revisione vale adesso, una per lingua; «Approvato» diceva una cosa che l'app non sa. Lo stato nuovo si chiama `corrente`, si legge «Corrente» (Francesco: la parola coincide col valore e ha la misura delle altre etichette; «In vigore» scartata) e ha il verde di `approvato` (Francesco, fra verde, blu informativo e pieno neutro guardati affiancati in chiaro e in scuro): in un archivio «Approvato» non compare mai, quindi lo stesso tono non confonde. Più voci correnti nella stessa timeline sono previste. Nessuna prop nuova. La scena `Senza autore né data` diventa `Archivio di documenti`, che è il caso per cui esiste.

**#243 — la scena era giusta, sbagliava il controllo.** La regola `valore-arbitrario` di `tassullo-controllo` considerava selettore un `…-[…]` solo se seguito subito da `:`. Con il nome di un gruppo (`group-data-[state=inactive]/step:`) dopo la parentesi viene `/step`, e la riga era segnalata; lo stesso con le parentesi annidate (`has-[>[data-slot=x]]:`). Ora il selettore può portare un `/<nome>` prima dei due punti e le parentesi possono contenerne altre. Una misura arbitraria resta tale anche con l'opacità (`bg-[#F4AC3D]/50`) o dopo un selettore (`group-data-[…]/menu:w-[37px]`): sono casi dell'autotest. Censimento sul registry: la regola vecchia segnalava 118 righe, la nuova 57, tutte misure vere dentro file installati (che il controllo nelle app non legge). Nelle scene restano quattro righe: due cornici (`w-[375px]` in `split-view`, `w-[36rem]` in `field`), un commento che cita la forma di prima (`data-table`) e la pagina di `entity-image`, che **consiglia** alle app `grid-cols-[repeat(auto-fill,minmax(var(--container-3xs),1fr))]`, cioè una classe che il loro controllo rifiuta. Quest'ultima è un difetto della stessa famiglia, e si è corretto nella stessa ondata (sotto).

**#244 — il tipo dice quali valori arrivano.** Il cast di Studio non serviva: `PER_PAGINA` non era `as const`, quindi la prop accettava qualunque numero e l'esempio si compilava (provato su una copia di Studio). Francesco ha scelto di restringere comunque: `RighePerPagina = 10 | 25 | 50 | 100`, esportato, è il tipo della prop (con `"infinito"` e `"virtuale"`) e di `RichiestaPagina.perPagina`. La taglia che arriva da TanStack è un `number`: `righeOfferte()` la riporta a una delle quattro. La prova è un file che solo `tsc -b` legge, `src/prove-dei-tipi/data-table-server.tsx`: l'esempio della documentazione deve compilarsi e `perPagina={37}` no (`@ts-expect-error`). Al primo giro ha trovato `perPagina={40}` in una scena di `barra-salva`, cioè una tendina che mostrava un valore fuori dalle sue voci. Rompe in teoria chi passa una variabile `number`: Studio passa solo numeri fissi.

**La griglia di catalogo diventa un token (scelta di Francesco, variante A).** Nel tema entra `--grid-template-columns-catalogo: repeat(auto-fill, minmax(var(--container-3xs), 1fr))`, da cui `grid-cols-catalogo`: tante colonne quante ne entrano, larghe almeno 256px, la soglia che `entity-image` aveva già fissato contro le sedici delle app. È il secondo token di disposizione dopo `grid-cols-termine`, generato da `scripts/hex-to-oklch.ts` e nel controllo dei token di `check:registry`, perché con un tema vecchio la classe non emette niente. Provato che Tailwind emette `--container-3xs` anche quando nessun'altra classe lo usa: lo segue dal riferimento. Scartata (B) la ricetta a gradini `@container` › `grid-cols-1 @lg:grid-cols-2 @3xl:grid-cols-3 @5xl:grid-cols-4`, tutta di classi standard: va copiata intera in ogni app, e appena dopo una soglia le card scendono sotto i 256px (245px a 780 di contenitore, 250 a 1050), cioè le soglie tornano a essere una cosa da tenere allineata. La prova è la scena nascosta `Griglia di catalogo, prova`: a 1048 e 780px tre e due colonne, nessuna sotto i 256px; rossa col token tolto dal tema.


## 103. Le due regole di `importo` diventano due opzioni del campo numerico, e un controllo può stare prima del numero (proposta #250 di Anagrafe, accettata da Francesco il 2026-11-16)

**Da dove viene.** Proposta #250 di Anagrafe, adottando `tassullo-campo-numero`. Due casi scoperti: una resa in kg/m² che a riposo vuole «1,50» e non «1,5», e un limite di conformità che vuole un `Select` (`≥`, `<`) davanti al numero, sotto la stessa etichetta. Accanto al blocco il `Select` si disallineava appena il campo mostrava l'errore.

**La domanda di Francesco: «non si può applicare ai numeri le stesse regole degli importi?».** `importo` mette insieme due regole: come si legge il punto (delle migliaia) e quanti decimali si vedono a riposo (almeno due). La seconda si estende ai numeri senza rischi. La prima no, come regola di serie: chi scrive `1.125` pensando a uno virgola centoventicinque otterrebbe 1125, e a riposo il campo scriverebbe `1.125`, cioè lo stesso testo; il valore sarebbe mille volte più grande senza che niente lo mostri. Negli importi il rischio non c'è perché a riposo esce `1.125,00`. Ma per certi campi la lettura degli importi è quella giusta: il limite `[<] [1.700]` di Anagrafe vuol dire millesettecento, e con la lettura di serie (§92) diventerebbe 1,7. Da qui la proposta, accettata («procediamo come hai proposto»): **due opzioni separate**, accese campo per campo.

**Le scelte.**

- `puntoMigliaia`: legge con `leggiNumero(testo, { punto: "migliaia" })`, una lettura nuova di `numeri` che è la grammatica di `"importo"` senza la pulizia della moneta e senza arrotondare: `1.700` → 1700, `1.50` → 1,5, `0.125` → 0,125, `1234.567` → 1234,567, `12.5,3` e `1,500.50` rifiutati. Il messaggio d'errore diventa «Scrivi un numero, per esempio 1.500 o 12,5.», perché l'esempio mostra come legge il campo. Con `importo` non serve.
- `decimaliMinimi` (da 1 a 4): a riposo aggiunge gli zeri fino a quel numero, sul testo e non con `Intl` (che scriverebbe `0.1` a venti cifre, come già annotato per `scriviNumeroConMigliaia`). Il valore non cambia, i decimali in più restano, a fuoco le cifre nude. Con `importo` il minimo di serie resta 2, ed è limitato a `decimali`: `formattatore` lancia un `RangeError` se il minimo supera il massimo.
- `decimali` non si riusa per i numeri: in un importo vuol dire «al massimo N, arrotondando», qui servirebbe «almeno N».
- `prima`: un `ReactNode` in un `InputGroupAddon` a sinistra, senza `InputGroupText`, sotto l'etichetta del blocco. Sta nel DOM **prima** dell'`input`, perché `Tab` segue il DOM: un controllo disegnato a sinistra e raggiunto dopo il numero confonderebbe chi va da tastiera. Con l'unità prima del numero l'ordine è controllo, unità, numero.
- Il controllo consigliato è quello di shadcn per un menu dentro un gruppo: `InputGroupButton` che apre un `DropdownMenu`, con le voci a scelta singola. Non un `Select`: il suo grilletto ha bordo e altezza propri, e dentro il gruppo andrebbe ridisegnato, cioè una divergenza. Due cose trovate scrivendo la scena: una voce a scelta singola di Base UI **lascia il menu aperto** di serie (serve `closeOnClick`), e il menu è largo quanto il grilletto (`w-(--anchor-width)`), quindi con un bottone stretto le voci vanno a capo su tre righe: `className="w-auto"` sul contenuto. Il controllo porta un `aria-label` suo, perché l'etichetta del campo è quella del numero.

**Le prove.** `Decimali a riposo, prova`: zeri aggiunti a riposo e tolti a fuoco, `1,567` che resta, il campo vuoto senza zeri, l'importo a quattro decimali (`1.500,0000`). `Punto delle migliaia, prova`: nove testi, tre rifiutati, e il campo di serie che legge ancora `1.700` come 1,7. `Con un controllo prima, prova`: controllo e numero nello stesso bordo e centrati sulla stessa linea anche con l'errore sotto, `Tab` che passa dal controllo e poi dal numero, il clic sul controllo che non porta il fuoco nel numero, la scelta che chiude il menu e cambia segno e nome. `Con un controllo prima, menu aperto` apre il menu per le passate `aperto` del gate. Fotografate in chiaro, scuro e touch.

## 104. Un valore breve si confronta intero: `modo="valori"` di `tassullo-diff-view` (proposta #253 di Anagrafe, 2026-11-26)

**Da dove viene.** Anagrafe mostra lo storico delle modifiche di un campo con `DiffView`. Per un numero all'italiana il confronto per parole di `diffWords` spezza la virgola: «2,0» → «9,1» diventa «2» barrato, «9» aggiunto, «,» comune, «0» barrato, «1» aggiunto, e nella vista combinata si legge una fila di cifre che non è né il valore di prima né quello di dopo. `modo="affiancato"` mostra i valori interi, ma con l'altezza e le due regioni che scorrono di `SplitView`, troppo per una cella di tabella.

**Le scelte.**

- **Una modalità esplicita, non una soglia automatica.** La proposta lasciava aperte le due strade. Una soglia (una riga, al più 40 caratteri) cambierebbe la resa a chi usa già `inline` con testi corti, e proprio dove `inline` serve: «sovrapposizione 80 mm» → «100 mm» dentro una frase breve si legge meglio per parole. Chi sa di mostrare un valore lo dice.
- **Non confronta.** Il valore di prima intero in `<del>`, una freccia (`ArrowRightIcon`, nascosta ai lettori di schermo), quello di dopo intero in `<ins>`, con gli stessi colori di `inline` e `tabular-nums`. Uguali, il valore una volta sola, senza segni. Un valore che compare o sparisce si mostra da solo, senza freccia.
- **Senza il riquadro della vista combinata.** La proposta chiedeva «stesso contenitore»; il riquadro di `inline` (bordo, fondo, `p-4`) in una cella di tabella raddoppia l'altezza della riga per poche cifre. I colori sono gli stessi, i due valori hanno un `px-1` perché non sono più parole dentro una frase. Confermato da Francesco il 2026-11-26, guardate le fotografie della scena `Valori` («Sì, unisci»).
- `legenda` resta di serie sì, come negli altri due modi: in una tabella si toglie con `legenda={false}` e la frase si dice una volta sopra.
- `lucide-react` entra fra le `dependencies` dell'item.

**Le prove.** `Valori, prova`: valori interi (`2,0` e `9,1` in un solo `<del>` e un solo `<ins>`), uguali una volta sola, comparso e sparito senza freccia, nessuna legenda. Fotografie in chiaro, scuro e touch dallo Storybook costruito.

## 105. ESLint non dà avvisi sui file del design system, e il gate lo pretende (proposta #254 di Anagrafe, 2026-11-26)

**Da dove viene.** Con le righe del passo 12 di `docs/INTEGRAZIONE.md` il lint di Anagrafe dava 0 errori e 4 avvisi nei file del design system: tre `react-hooks/exhaustive-deps` in `ui/stepper.tsx` e un `react-hooks/incompatible-library` in `blocks/data-table.tsx`. `check:lint-app` li vedeva e li stampava senza fallire, «come `eslint .` in un'app». Ma l'app quegli avvisi non li può togliere: restano nel suo lint come residuo, e un residuo fisso insegna a non leggere gli avvisi.

**Le scelte.**

- **Stepper: l'eccezione nel passo 12.** È codice di reui copiato tale e quale, e l'originale spegne `exhaustive-deps` già da sé, con un `/* eslint-disable */` in testa al file, che nell'app non arriva (le teste dei file non si installano, §58). La regola si spegne nell'oggetto `tassullo/stepper`, accanto a `react-hooks/refs`.
- **Calendario a eventi: un oggetto a parte, `tassullo/event-calendar-event`.** Il quinto avviso, che Anagrafe non vedeva perché non installa il calendario. Spegnerla su tutto `event-calendar*.tsx` rendeva inutile una `eslint-disable-next-line` che sta già in `event-calendar.tsx`, e ESLint lo segnala con un altro avviso: la regola si spegne sul solo file che la usa.
- **Tabella: un commento nel blocco, non una riga nell'app.** Il blocco è nostro: `// eslint-disable-next-line react-hooks/incompatible-library` sopra `useVirtualizer`, con la ragione (il compilatore di React salta quel corpo, ed è voluto, perché la lista deve rendersi di nuovo a ogni scorrimento). oxlint rispetta lo stesso commento: i suoi avvisi passano da 13 a 12.
- **Il gate fallisce sugli avvisi di ESLint.** Non su quelli di oxlint: lì le regole di React 19 sono avvisi di serie e il documento non le spegne apposta (una dozzina, tutti sul codice di terzi). Nuovo caso nell'autotest: un `useMemo` con una dipendenza mancante fa fallire.

## 106. `tassullo-diff-view`: numeri interi nel confronto per parole, `affiancato` alto quanto il testo (proposte #257 e #258 di Anagrafe, 2026-11-27)

**Da dove vengono.** Due difetti di `DiffView` visti da Anagrafe dopo la `v2.0.46`. #257: dentro una frase `diffWords` spezza un numero all'italiana alla virgola, e «di 2,0 N/mm²» → «di 9,1 N/mm²» si legge «29,01» a colori alterni. `modo="valori"` (§104) risolve i valori brevi, non le frasi che li citano. #258: `affiancato` passa da `SplitView`, alta 384px di serie, e `DiffView` non le inoltra classi; in una tabella con un confronto per riga, tre righe di testo davano una riga di circa 400px.

**Le scelte.**

- **#257: `Intl.Segmenter`, senza prop.** `diff` 9 ha l'opzione `intlSegmenter`: le parole le divide il segmentatore del browser, che per le regole Unicode tiene insieme cifre, virgola e punto in mezzo a un numero. Provata su dieci frasi da scheda tecnica: sui numeri decimali e con le migliaia dà il numero intero (`1.234,56` → `12.345,00`, `0,5-1,0` → `0,8-1,5`), su parole, apostrofi, sigle (`C25/30`, `EN 1504-3:2005`) e a capo dà gli stessi segmenti di prima. Non c'è un caso in cui la resa di prima fosse migliore, quindi niente prop: è un **cambio di serie** di `inline` e `affiancato`, che va detto ad Anagrafe. Il segmentatore si crea una volta per modulo, in italiano; dove `Intl.Segmenter` manca si torna alla divisione di `diff`. Provato anche in WebKit.
- **#258: l'altezza la decide `DiffView`, non una prop.** In `affiancato` passa a `SplitView` `className="h-auto max-h-96"`: le colonne sono alte quanto il testo e, oltre 384px, scorrono insieme come prima. La proposta lasciava aperte una prop (`altezza="contenuto"`) e il passaggio di classi; nessuna delle due serve, perché un confronto non ha ragione di lasciare spazio vuoto sotto il testo. Cambio di serie anche questo: un confronto breve si accorcia. I due cambi di serie senza prop confermati da Francesco il 2026-11-27 («così come sono»).
- **`SplitView` regge un'altezza che segue il contenuto.** Con `h-auto max-h-96` di prima le colonne crescevano oltre il massimo e uscivano dal riquadro, perché `h-full` dentro un contenitore senza altezza è «auto». Ora il contenitore è una colonna flessibile e gruppo e riquadri impilati sono `min-h-0 flex-1`: con l'altezza di serie e con quelle della proposta #237 (`h-full`, `h-auto min-h-64 flex-1`) la resa non cambia, con `h-auto max-h-96` le colonne si fermano al massimo e scorrono, affiancate e impilate. Scritto nel JSDoc di `className` e nelle regole d'uso.
- **Trovato strada facendo: il separatore era morto in una tabella.** In una cella che non apre la riga la maniglia fra le colonne non si trascinava, da tastiera non rispondeva e non aveva `aria-valuenow` (axe: `aria-required-attr`). La causa è in `react-resizable-panels` 4.12: mette in ordine pannelli e separatore con `offsetLeft`, che si misura dal primo antenato posizionato; il separatore è `relative`, i pannelli no, e in una cella i pannelli si misurano dalla cella, il separatore dal contenitore della tabella (che è `relative`). L'ordine esce pannello, pannello, separatore, e il separatore non viene legato a niente. Rimedio: `relative` sul contenitore di `SplitView`, così si misurano tutti da lì. C'era già prima di queste proposte, in qualunque tabella con la vista non nella prima colonna.
- **Più confronti affiancati in una pagina vogliono etichette diverse.** Le colonne sono regioni con il nome dell'etichetta: due «Prima» nella stessa pagina sono `landmark-unique` per axe. Scritto nelle regole d'uso, con `` `${campo}, prima` `` per esempio.
- **Non toccato**: `diffWords` attribuisce lo spazio prima di un'aggiunta alla parte comune, quindi nella colonna di sinistra resta «rasature .» con lo spazio prima del punto. È lo stesso con e senza segmentatore, ed era così da M3.9.

**Le prove.** `Numeri nel testo, prova`: in `inline` e `affiancato` i `<del>` sono `2,0` e `1.250`, gli `<ins>` `9,1` e `1.400`. `Affiancato, altezza, prova`: un testo breve sotto 250px senza scorrimento; un testo lungo, affiancato e impilato in un contenitore di 384px di larghezza, alto 384px con le colonne che scorrono dentro il riquadro. `Affiancato in tabella, prova`: due confronti in una tabella, i separatori a 50 e quello della seconda riga a 45 dopo una freccia. Tutte e tre falliscono sul codice di partenza; tutte e tre verdi anche in WebKit (girate una volta, non sono scene `webkit`).

## 107. Sezioni richiudibili nella colonna di `tassullo-app-shell` (richiesta di Roberto per Anagrafe, 2026-12-19)

**Il problema.** La colonna di Anagrafe ha 22 voci e 5 titoli di sezione: 27 righe, tutte aperte, che non stanno sullo schermo e si scorrono male. Roberto non è più soddisfatto del menu.

**Cosa si è provato.** Le forme di navigazione di shadcn: `sidebar-02` (sezioni richiudibili), `sidebar-06` (sezioni a tendina), `sidebar-09` (doppia colonna), `navigation-menu` (menu in alto). Francesco ha scelto `sidebar-02` dopo una prova con le voci vere, in due versioni: icona sul titolo delle sezioni, oppure nessuna icona. Scelta: **icona sul titolo, mai sulle voci della sezione**. Senza icone titoli e voci non si distinguevano, e le voci vanno comunque rientrate sotto il titolo.

**La forma.** `SezioneNav.richiudibile` e `SezioneNav.icona`, facoltativi: un'app che non li passa non cambia. Il titolo è il grilletto di un `Collapsible` dentro la `SidebarGroup`, come in `sidebar-02`. È aperta la sola sezione della pagina in cui si è; le altre si aprono a mano e il guscio se lo ricorda. Passando a una voce di un'altra sezione, quella sezione si apre anche se era stata chiusa a mano, e quella di prima si chiude, se non era stata aperta a mano. A colonna chiusa a icone la sezione è la sua icona, che apre il menu a destra come per i gruppi. Nessun componente nuovo e nessuna variante: si compongono primitive che il guscio usa già.

**Una scelta rovesciata.** Per i gruppi di voci (`figli`) il guscio tiene aperti tutti i gruppi all'apertura, perché un solo gruppo aperto sembrava «una via di mezzo». Per le sezioni richiudibili vale il contrario, apposta: aprirle tutte riporterebbe la colonna alla lunghezza di prima, che è il difetto da togliere. I gruppi restano come sono.

**Prova.** Scene `Sezioni richiudibili` (scrivania, colonna chiusa con il menu aperto, telefono) e una prova di navigazione che controlla aperture e chiusure. Misurato a mano in densità touch (titoli e voci 48px) e a 375px in Chromium vero (il pannello si chiude al clic, la sezione resta ricordata).

## 108. `tassullo-app-shell` solo a sezioni: tolti i gruppi con sottovoci e la colonna che sparisce (Francesco, 2026-12-19)

**Perché.** Con le sezioni richiudibili (§107) le scene del guscio mostravano tre forme di navigazione, e due non le usa nessuno. Letto il codice delle app: Studio ha una sezione senza titolo e il gruppo in fondo, Anagrafe sezioni con titolo; nessuna delle due passa `figli` o `collassa`. Officina non usa il v2 (dipende ancora da `@tassullo/theme` del v1). Francesco: togliere anche le funzioni, non solo le scene.

**Cosa si è tolto.** `VoceNav.figli` e il tipo `SottoVoceNav` (il gruppo che si apriva sotto la voce, forma di `sidebar-07`, e il suo menu a colonna chiusa, dalla proposta #50); la prop `collassa` (`"fuori"` faceva sparire la colonna invece di ridurla a icone). La colonna chiusa è sempre la fila di icone. Il menu a destra a colonna chiusa resta, per le sezioni richiudibili.

**Cosa cambia per le app.** Niente per Studio e Anagrafe. Un'app che passasse `figli` o `collassa` non compilerebbe più: oggi nessuna. Se un giorno un'app avrà bisogno di un sottolivello o di una colonna senza icone, si propone di nuovo.

**Scene.** «Predefinito», «Collassato» e «Telefono» mostrano la forma a sezioni; tolte «Collassato, menu di un gruppo» e «Senza Icone»; la prova del telefono ora controlla voce, voce di sezione, marchio, titolo di sezione e voce spenta. Le pagine modello (lista, scheda, prodotti) usano le sezioni richiudibili.

## 109. `tassullo-app-shell`: a colonna chiusa, il menu di una sezione si apre al passaggio ed è scuro (Francesco, 2026-12-19)

**Perché.** Il menu che si apriva cliccando l'icona di una sezione, a colonna chiusa, non convinceva Francesco. Cercati in rete esempi più curati: la scheda che compare al passaggio del mouse (un componente della comunità su 21st.dev), la colonna che «sbircia» di GitLab, il solo nome di un blocco a icone. Francesco ha indicato il problema principale: la colonna è scura e il menu chiaro.

**Cosa si è provato.** Una scena con quattro forme, sullo stesso guscio a colonna chiusa: com'è oggi (chiaro, al clic), scuro attaccato alla colonna, scuro staccato di 4px, scuro staccato di 8px. Le tre scure si aprono al passaggio. Scelta: **scuro, staccato di 4px**. Francesco ha chiesto anche che il nome delle voci singole (il tooltip di «Da fare») abbia lo stesso aspetto: stesso fondo, stessa distanza, la misura e il peso del titolo nel menu. Prima era `text-xs` su fondo `foreground`, cioè chiaro in modalità scura.

**La forma.** Nessuna prop nuova e nessuna variante: `openOnHover` è del menu di Base UI (con `delay` 150 e `closeDelay` 200, che lasciano attraversare il vuoto fino alle voci), il colore sono classi coi token `sidebar-*` sul `DropdownMenuContent` e sul `TooltipContent` passato a `SidebarMenuButton`. La freccia del tooltip si nasconde. Il tooltip sull'icona di una sezione si toglie: il menu porta il nome in cima. Il menu utente in fondo non cambia.

**Comportamento misurato** in Chromium vero, chiaro e scuro: si apre al passaggio e si chiude allontanandosi; attraversando i 4px fino a una voce resta aperto; aperto con un clic resta aperto finché non si clicca fuori (è Base UI); `Invio` lo apre col fuoco sulla prima voce, `Esc` lo chiude e rimette il fuoco sull'icona. Sul telefono non c'è rail: nessun tooltip e nessun menu montati.

**Correzione, proposta #267 (Studio, stesso giorno).** In densità touch nome e menu toccavano la colonna: la distanza era fissa a 12px, cioè gli 8px fra icona e bordo della colonna in densità normale più lo stacco. In touch l'icona sta a 12px dal bordo (colonna 72, icona 48). Ora la distanza è una funzione di `sideOffset` di Base UI che la ricava dalla larghezza dell'icona: nel rail l'icona è `--spacing` × 8 e la colonna `--spacing` × 12, quindi dal bordo dell'icona a quello della colonna c'è un quarto della larghezza dell'icona, più 4px. Misurato in Chromium e WebKit a 1440px: stacco di 4px per nome e menu, in normale e in touch.

## 110. `tassullo-app-shell`: menu utente come i menu della colonna, colonna che sparisce, foto dell'utente (Francesco, 2026-12-19)

**Menu utente.** Restava chiaro e si sovrapponeva alla colonna di 4px (`sideOffset` 4 dal bottone, che sta a 8px dal bordo). Ora ha il colore della colonna e ne sta staccato 4px, a colonna aperta e chiusa, in normale e in touch: a colonna chiusa la distanza è quella del rail (§109), a colonna aperta un sesto dell'altezza del bottone (`--spacing` × 12 contro × 2) più il bordo di 1px della colonna. Le voci le passa l'app: stanno in un involucro `dark contents`, che dà loro i colori del tema scuro senza occupare spazio, così gruppi a scelta, separatori e voci distruttive restano leggibili. Una prima prova aveva messo `dark` sull'intero riquadro: il fondo diventava `#1C1C1C` anche in chiaro, mentre la colonna è `#141414`; Francesco ha chiesto il colore esatto della colonna, e `dark` è sceso all'involucro. Misurato: colonna, menu delle sezioni e menu utente `#141414` in chiaro e `#1C1C1C` in scuro.

**`collassa="fuori"`.** Tolta nella `v2.0.48` perché nessuna app la usava (§108), torna su richiesta di Francesco come opzione per un'app senza icone: chiusa, la colonna sparisce (`collapsible="offcanvas"`) invece di ridursi a quadrati vuoti. Scena «Senza icone» con una prova che la chiude e la riapre; il rail, il menu al passaggio e la distanza dei menu restano legati a `collassa="icona"`.

**Foto dell'utente.** Il campo `foto` di `UtenteShell` mostra la foto del profilo Microsoft (Entra ID); le iniziali restano per chi non ne ha una e mentre la foto si carica. L'utente non sceglie niente. Il guscio non può leggerla da sé, perché non ha l'accesso dell'utente: l'app la legge da Microsoft Graph (`/me/photo/$value`, permesso `User.Read`) e la passa come indirizzo; a 404 non passa niente. Scena «Con foto», con un disegno al posto della foto.

## 111. Lotto 1 delle proposte di dicembre: sette correzioni (#248, #261, #272, #274, #275, #277, #278, 2026-12-24)

Ogni causa è stata cercata nel codice prima di correggere; le cinque prove nuove nel browser falliscono sul codice di partenza e passano su quello nuovo.

**Scorrimento infinito con le sottorighe aperte (#261).** Le righe rese contano le sottorighe aperte, il totale con cui si confrontavano no (`getFilteredRowModel().rows` è il solo primo livello). Il difetto era in tre punti, non solo nella sentinella che la issue indica: anche nel tetto di `caricate`, che si fermava al numero dei gruppi, e nel ritorno allo scorrimento ricordato da `memoria`. Il totale ora è `getPrePaginatedRowModel().rows.length`, le righe dopo l'apertura dell'albero e prima della paginazione. Il conto scritto nel piede non cambia: dice i gruppi.

**Il piede della tabella sta nella tabella (#272).** Il gruppo di destra va a capo: la scelta delle righe su una riga, pagina e frecce sull'altra. Scartato far sparire «Righe per pagina», che toglierebbe una scelta proprio sul telefono. L'etichetta «Righe» e i salti a prima e ultima pagina compaiono da `@lg` (512px di **tabella**) e non più da `sm:` della finestra: in una card stretta sulla scrivania il gruppo usciva allo stesso modo. Provato a 295, 335, 350 e 365px, in normale e in touch.

**I controlli dei blocchi in misura normale (#275).** `sm` in touch fa 42px: è la ragione per cui `page-header` e i bottoni di pagina già non lo usano. Passano a misura normale «Colonne», «Righe per pagina», «Togli i filtri», i filtri della barra e «Reset» della tabella; in `file-upload` il bottone, nelle due forme, e la crocetta che toglie un file. In touch fanno 48px, in densità normale 32 invece di 28, come il campo di ricerca e le frecce accanto. I filtri non erano nella issue: stanno sulla stessa riga di «Colonne». Restano sotto i 48px il titolo ordinabile di una colonna (42, nell'intestazione) e la crocetta sopra una miniatura (36, coprirebbe l'immagine).

**La conferma è un gradino più larga (#274).** Da `max-w-sm` a `max-w-md` (448px): in touch «Continua a modificare» e «Chiudi senza salvare» vogliono 409px, margini compresi, contro 384. Con etichette ancora più lunghe i bottoni vanno a capo. Vale per ogni `tassullo-confirm-dialog`; `ui/alert-dialog` non cambia.

**La sottolineatura dell'accordion salta riquadri e bottoni (#277).** Il selettore diventa `[&_a:not([data-slot],[class*='group/button'])]`. `data-slot` da solo non basta: un `<a>` con `buttonVariants` non ce l'ha, e si riconosce dalla classe `group/button`. Cambiano solo le stringhe di classi.

**Un `#` con sole cifre in un commento non è un colore (#278).** `tassullo-controllo` toglie i riferimenti dai commenti, anche su più righe, prima di applicare le regole. Fuori dai commenti `#000` resta un errore, e in un commento lo resta un esadecimale con lettere. Nove casi nuovi nell'autotest.

**Il foglio chiaro dell'ingrandimento (#248).** `foglio="chiaro"` mette `.light` del tema sul solo foglio, in pagina e a tutta finestra; lente, area, comandi e intestazione seguono la modalità. Di serie resta `"tema"`: un disegno colorato coi token deve seguire la modalità.

## 112. `tassullo-page-header`: le azioni vanno nel menu una alla volta, dall'ultima dell'elenco (#276, Francesco, 2026-12-24)

**Il difetto.** Una soglia sola (`@2xl`, 672px di fascia) decideva fra tutti i bottoni e nessuno, senza guardare quanti fossero. Con quattro azioni in densità touch, fra 672 e circa 850px di fascia, i bottoni coprivano il percorso.

**La forma.** Tre varianti provate affiancate: tutte nel menu (A), fuori la sola primaria (B), una alla volta con la primaria per ultima (C). Scelta: C.

**Chi si nasconde per primo.** L'ordine dell'elenco: dall'ultima alla prima, la primaria dopo tutte. Scartato «prima le distruttive»: dipende dal `ruolo`, e in Anagrafe «Elimina» è distruttiva in alcune pagine e secondaria in altre, quindi si comporterebbe in modo diverso da pagina a pagina. Scartata un'opzione «importanza» per azione: è una cosa in più da compilare, e l'elenco dice già l'ordine. Letto il codice di Anagrafe e Studio, le azioni meno usate («Storia delle modifiche», «PDF», «Aggiorna») sono già in fondo.

**Come decide.** Misura la fascia, i bottoni e il percorso, al quale lascia la larghezza che gli serve fino a metà dello spazio. Sotto `@md` (448px) tutte nel menu, come prima. Ogni bottone resta nel DOM, `invisible` e fuori dal flusso quando la sua azione è nel menu: si misura sempre, e non si annuncia due volte. Porta `transition-none`: il bottone anima anche `visibility`, e resterebbe in vista sopra gli altri per la durata dell'animazione.

**Cambio di serie.** Fra 448 e 672px di fascia, dove prima era tutto nel menu, ora si vedono i bottoni che ci stanno. Nessuna prop nuova.

## 113. `tassullo-calendario`: il titolo prima dell'ora, nel mese stretto e in agenda (#273, Francesco, 2026-12-24)

**Il difetto.** In densità touch, in una colonna del mese da circa 95px, pallino, avatar e ora prendevano tutto il chip: titolo largo zero. In agenda, a 375px, la colonna dell'ora (`w-40`, 240px in touch) lasciava al titolo due o tre lettere.

**Il mese.** Fra «via la sola ora» (A) e «solo il titolo» (B), scelta la B: con la A, dove c'è un avatar del titolo resta una lettera. Il colore resta nel fondo del chip, l'ora nel suo nome e al passaggio del mouse. Decide la larghezza del **chip** (`@[8rem]`, la soglia che il motore usa già per l'ora nella settimana), non della colonna: una barra di più giorni tiene pallino e ora.

**L'agenda.** Fra l'ora sopra il titolo (A), la colonna dell'ora stretta (B) e il titolo con l'ora sotto (C), scelta la C: il titolo si legge per primo e ha quasi tutta la riga, che passa da 33 a 53px, sopra i 48 della densità touch. Sopra i 512px di larghezza dell'agenda (`@lg`) resta l'ora in colonna. Il contenitore `@container/agenda` sta sulla radice della vista.

**Dove.** Il mese nel chip del blocco; l'agenda nel motore adottato da ReUI, cambiando le sole stringhe di classi.

**Cambio di serie.** Vale anche in densità normale: un chip sotto i 128px di contenuto mostra il solo titolo, e un'agenda sotto i 512px va su due righe.

## 114. `tassullo-app-shell`: «Esci» a un clic, per i dispositivi condivisi (#141, Francesco, 2026-12-24)

**Perché.** Su un tablet di reparto usato a turno, uscire costava due passaggi (menu utente, «Esci»): la sessione resta aperta e il collega dopo lavora a nome di un altro.

**La forma.** Fra un'icona accanto al nome (A) e una riga «Esci» sopra il nome (B), scelta la B: la parola si legge, il bersaglio è largo quanto la colonna e non sta attaccato al bottone del menu, dove coi guanti si sbaglia. A colonna chiusa è un'icona sopra le iniziali, col nome al passaggio del mouse; sul telefono sta nel pannello laterale, che si chiude col clic.

**L'API.** Una prop facoltativa, `onEsci: () => void`. Non un `render` per un collegamento: uscire è un'azione, e un'app che esce con un indirizzo ci naviga dentro la funzione. Nessuna conferma: la chiede l'app, se la vuole. Chi la passa toglie «Esci» da `azioniUtente`. Senza, il guscio resta com'era.

## 115. `tassullo-app-shell`: la barra di navigazione in basso, sul telefono (#140, Francesco, 2026-12-24)

**Perché.** In reparto, col telefono in una mano, ogni cambio di sezione costava due tocchi, il primo in alto a sinistra. In shadcn e ReUI una barra così non c'è (cercato con la CLI: «bottom nav», «tab bar», «dock»); `tabs` cambia un pannello e non la pagina. **Francesco ha confermato il pezzo nuovo**, nella variante A.

**La forma.** Fra chiara e scura secondo la modalità (A), sempre scura come la colonna (B) e con l'azione principale rialzata (C), scelta la A: sul telefono la colonna è chiusa e la coerenza con lei non si vede, mentre la barra sta sempre accanto a fascia e pagina, che seguono la modalità. Una sfumatura verso l'alto la stacca dalla pagina. La voce attiva ha il testo pieno e una riga arancio in cima.

**Dove sta.** Dentro il guscio e non in un file a parte: le voci sono quelle di `sezioni`, segnate con `inBarra` (`true` o `"principale"`), senza un secondo elenco da tenere pari. La soglia è quella del guscio. Al massimo cinque voci. La colonna resta raggiungibile dal grilletto: niente voce «Altro».

**`sticky` e non `fixed`.** Occupa il suo posto in fondo all'area della pagina, quindi il contenuto non le finisce sotto, nei due modi `scorre` e `riempie`. Scrive la propria altezza in `--barra-navigazione-alta` sulla radice: la usano `tassullo-barra-salva` (ci si appoggia sopra), i toast in basso, la colonna laterale e l'elenco di `tassullo-elenco-dettaglio`. Senza barra la variabile non c'è e vale zero.

**Limiti.** A 320px con cinque voci «Scansiona» in touch si tronca. L'area sicura degli iPhone vale solo se l'app dichiara `viewport-fit=cover`; non è stata provata su un iPhone vero.

## 116. `tassullo-uscita-protetta`: «Lasciare la pagina?» (#249, Francesco, 2026-12-24)

**Perché.** Una pagina con `tassullo-barra-salva` perde le modifiche se si esce senza salvare. Studio e Anagrafe si erano scritte ognuna lo stesso componente (`UscitaProtetta`, `AvvisoUscita`), con testi diversi. **Francesco ha confermato il blocco nuovo.**

**La forma.** Fra due scelte («Resta», «Esci senza salvare») e tre (anche «Salva ed esci»), scelte le due: il salvataggio può fallire o trovare un campo obbligatorio vuoto, e allora bisogna comunque tornare alla pagina. Chi vuole salvare preme «Resta» e ha «Salva» in basso.

**Il router resta fuori.** Il blocco riceve ciò che dà `useBlocker` (`state`, `proceed`, `reset`) e non importa react-router. Il confronto sul percorso sta nella chiamata dell'app: un cambio di `?tab=` non si ferma. Non c'è una funzione pronta per quel confronto: è una riga, ed esportarla dallo stesso file fa scattare `react-refresh` nel lint delle app.

**Due particolari che le app avevano già pagato.** `ConfirmDialog` comunica la chiusura anche dopo la conferma: senza un segno, quella chiusura annullerebbe l'uscita appena ripartita. E se le modifiche si salvano a dialogo aperto, l'uscita chiesta prosegue da sola.

**Anagrafe** ha una cosa in più che il blocco non prende: un registro di pagina di chi ha modifiche. Resta nell'app, che ne passa il risultato ad `attiva`.

## 117. Supporto: note interne nel filo, correzione sul posto, «Risolta» e «Non si farà» (#262, Francesco, 2026-12-24)

**Le note interne stanno nel filo, in giallo.** Fra nel filo in giallo (A), nel filo in grigio (B) e in un riquadro a parte come oggi in Anagrafe (C), scelta la A: chi risponde vede in un posto solo, in ordine di data, che cosa l'utente ha letto e che cosa no. Il grigio in modalità scura quasi non si nota. Il filo mostra ciò che riceve: a chi non deve leggere le note non le manda il server.

**«Modifica» è l'unica azione.** La proposta chiedeva azioni per messaggio, con «Modifica» come esempio; uno spazio libero per altre non ha ancora un uso, e si aggiunge quando c'è. `onModifica` riceve il messaggio e il testo; se fallisce il campo resta aperto e mostra la frase dell'errore, perché il testo scritto non si perda.

**La chiusura si aggiunge, non sostituisce.** `STATO_RICHIESTA` e il valore `chiusa` restano: sono il contratto dei server. `chiusura` (`risolta`, `non_si_fara`) è un campo facoltativo in più, coi nomi già usati da Anagrafe, e `STATO_VISIBILE[statoVisibile(richiesta)]` dà nome e tono. Senza il campo si legge «Chiusa», come prima.

**`autore` è facoltativo** nel messaggio e in `Risposta`: a chi ha scritto la richiesta non si dice chi ha risposto. Un'app che leggeva `Risposta.autore` come testo certo deve prevedere che manchi.

## 118. Supporto: una pagina sola, e l'amministratore risponde dalla scheda (#262, 2026-12-24)

**L'elenco è uno, `amministratore` cambia le colonne.** Chi usa l'app vede le sue richieste; chi gestisce le vede tutte, con Utente, Issue e Invio a GitHub al posto delle risposte. La card del collegamento diventa un avviso di una riga, sempre in vista: neutro se è attivo, con la scadenza del token, giallo se manca o sta per scadere, rosso se è scaduto. Repository e ultima sincronizzazione, che stavano nella card, non si mostrano più.

**`tassullo-pagina-supporto-admin` è tolta dal registry**, come chiede la proposta. È una pagina d'esempio: si legge e non si installa, quindi nessuna app ne importa il file.

**La scheda fa le azioni.** `onRispondi`, `onModificaRisposta` e `onCambiaStato` valgono solo con `amministratore`. Finché la richiesta è «Ricevuta» non c'è una issue su cui scrivere: il campo è spento e lo dice, e le azioni di stato non ci sono. Le note interne si leggono e basta. Chi ha risposto lo vede solo l'amministratore: la pagina toglie l'autore anche se il server lo manda.

**«Chiusa» nel filtro solo se serve**: compare quando di qualche richiesta non si sa com'è finita, altrimenti accanto a «Risolta» e «Non si farà» confonderebbe.

## 119. `campo-numero`: entrando con `Tab` il numero si sostituisce (2026-12-24)

**Il difetto.** In Chromium, `Tab` in un campo che a riposo mostra `1.700` e poi `2` dava `17002`; con `1,50` dava `1,52`. Trovato dalla sessione di Anagrafe che adottava la `v2.0.53`, riprodotto qui con un `Tab` vero. Tocca ogni campo il cui testo cambia entrando: `importo`, `puntoMigliaia`, `decimaliMinimi`, e ogni numero da mille in su.

**La causa.** Chromium seleziona tutto il testo **prima** dell'evento di fuoco. Il campo poi si riscrive con le cifre nude, e un `value` che cambia porta il cursore in fondo. WebKit seleziona dopo, quindi lì con `Tab` il difetto non c'era.

**La correzione.** Se all'arrivo del fuoco tutto il testo è selezionato, lo si riseleziona dopo la riscrittura. La selezione si guarda dopo `onFocus`, così vale anche se è l'app a selezionare lì. Un clic non seleziona niente, come prima.

**Perché le prove non l'avevano visto.** Il `Tab` di `userEvent` seleziona dopo il fuoco, come WebKit: con quello il difetto non si riproduce. La prova nuova rifà l'ordine di Chromium. Un comportamento che dipende dall'ordine fra fuoco e selezione si misura con un tasto vero.

**Limite.** Se è il codice a fare `campo.focus()` e subito dopo `campo.select()`, la riscrittura arriva dopo e la selezione si perde ancora. Chiudere anche questo vorrebbe `flushSync` nell'evento di fuoco, che React rifiuta quando il fuoco arriva da `autoFocus`. Nessuna app l'ha chiesto.

## 120. `tassullo-page-header`: il nome della pagina non sparisce accanto alle azioni (2026-12-24)

**Il difetto.** Con tre livelli e quattro azioni, a fascia media, il nome della pagina si tagliava o spariva. Segnalato da Anagrafe sulla `v2.0.53`; riprodotto nella scena: a 500px in touch restavano 21px di nome su 113, a 550px in normale 64 su 105.

**La causa.** È la regola di §112: al percorso si lasciava al più metà dello spazio, e dentro quella metà solo il nome della pagina si stringe. I livelli di mezzo, in vista da 448px in su, la occupavano.

**La correzione**, due regole in quest'ordine:
1. se il percorso non ci sta intero, i livelli di mezzo vanno nell'ellissi «…», come già sotto `@md`: restano raggiungibili dal menu;
2. se il nome avrebbe comunque meno di 160px, il percorso supera la metà e un'altra azione va nel menu.

**La misura non dipende dalla forma che c'è.** Le due larghezze del percorso si prendono lasciandolo libero di allargarsi, con e senza ellissi, e poi si rimette tutto: stringendo o allargando si arriva alla stessa forma.

**Azioni e percorso si decidono in una misura sola** (`disponi`). La prima stesura aveva due misure, una per i bottoni e una per il percorso: a sei larghezze su 128 la fascia passava per una forma sbagliata prima di fermarsi, perché il percorso guardava il posto dei bottoni di prima. L'ha trovato il gate, con una prova che in locale da sola passava. Con la misura unica le forme di passaggio sono zero, anche col processore rallentato 12 volte.

**Limite.** Quando le azioni sono già tutte nel menu e il primo livello è lungo, il nome ha ciò che resta: «Sistemi costruttivi» a 440px in touch lascia 98px. Succedeva anche prima.

## 121. `tassullo-accesso`: la schermata d'accesso diventa un blocco (#291, Francesco, 2026-12-24)

**Perché un blocco.** `tassullo-pagina-login` era una pagina d'esempio, e per la regola di §70 le pagine si leggono e si ricompongono. Le tre app l'avevano ricomposta in tre modi diversi. La schermata d'accesso è però la stessa in ogni app, salvo nome e descrizione: è un componente, non un esempio. La pagina d'esempio è tolta dal registry, perché ne sarebbe la copia.

**Il bottone Microsoft è sempre `outline`**, scelto da Francesco fra la variante chiara e quella arancio di prima. Sull'arancio il marchio a colori si confonde: in chiaro il giallo fa 1.13:1 e il rosso 1.82:1, contro 1.59 e 3.26 sul bottone chiaro. Cade la regola «la via unica è primaria». L'etichetta è una, «Accedi con account aziendale», e non è una prop.

**I campi li porta il blocco**, scelta di Francesco. L'alternativa era un blocco che tenesse cornice e parte Microsoft, coi campi passati dall'app. Il costo della scelta è che ciò che serve alla sola Studio diventa prop: `avviso` (l'email da confermare, col reinvio del link e il controllo anti-bot), `titoloErrore`, `dominioAziendale`, `etichettaRegistrati`. Una necessità nuova di Studio passa di qui.

**Accesso completo, a pezzi separati** (Francesco, lo stesso giorno: il design system «va reso il più ampio possibile», e sono le app a scegliere). Le schermate intorno all'accesso esistevano solo in Studio e nelle nostre scene. Ora sono quattro item, e ogni app installa quelli che le servono: `tassullo-accesso-cornice`, `tassullo-accesso-esito`, `tassullo-richiesta-link`, `tassullo-nuova-password`, più `requisiti-password` in `lib/`. All'accesso si sono aggiunti `verifica`/`verificato`, i collegamenti veri (`linkPasswordDimenticata`, `linkRegistrati`: elementi del router e non gestori, così si aprono anche in un'altra scheda), `autoFocus`, `onEmail`, `piede`. Tutto facoltativo: ciò che non si passa non compare. A Studio restano i campi della registrazione, la bozza, Turnstile e le chiamate al server.

**I requisiti della password li dichiara l'app, senza un valore di serie**: devono essere quelli del suo server, e un elenco predefinito prometterebbe regole che il server non ha. **L'elenco consigliato è quello completo** (`requisitiConsigliati`: 12 caratteri, maiuscole e minuscole, un numero, un simbolo, niente pezzi dell'email), scelto da Francesco su un confronto reso contro la sola lunghezza, che è ciò che raccomanda NIST SP 800-63B e che la sessione consigliava. Un'app può passarne un altro. Vale solo se il server applica le stesse regole: Studio oggi controlla la sola lunghezza (10), e lo aggiorna con l'adozione. La barra della robustezza non decide niente, e finché manca un requisito non supera «debole».

**In attesa si spegne tutto**, non la sola via premuta: due accessi insieme non hanno senso. **Un campo vuoto** riporta lì il cursore e non chiama l'app; il bottone non si spegne, perché con la compilazione automatica del browser un campo pieno può sembrare vuoto finché non si clicca.

**`messaggioErroreMicrosoft`** (item `errori-accesso`) legge nome, codice e messaggio, perché alcune versioni di MSAL mettono nel messaggio il solo indirizzo della documentazione. La rete si prova prima della configurazione.

**A 320px in touch** «Accedi con account aziendale» usciva dal bottone: ora va a capo. Succede anche nelle tre app, finché non adottano il blocco.

## 122. `tassullo-controllo`: se il registry non risponde riprova, poi si ferma (Francesco, 2026-12-24)

Due volte in un giorno la CI di Officina è diventata rossa perché GitHub non dava l'indice del registry (una volta 503, una 429, «troppe richieste»). Il controllo andava avanti senza indice: i file installati non si distinguevano più da quelli dell'app e stampava 70 violazioni che non esistevano.

**Ora riprova quattro volte**, dopo 2, 5, 15 e 30 secondi, sugli errori che passano da soli (429, 500, 502, 503, 504, rete caduta). Un 404 no: è un indirizzo sbagliato, e aspettare non serve. Lo stesso vale per la riga di comando di shadcn, che legge il registry per conto suo.

**Se non basta si ferma, senza guardare il resto**, con codice 2 e un messaggio che dice che il controllo non si è potuto fare. La CI resta rossa: un controllo non fatto non è un controllo passato.

**Chiuso anche un buco opposto**: se falliva la richiesta delle differenze di un file, il file risultava uguale all'originale. Ora è un errore.
