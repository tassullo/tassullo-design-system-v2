#!/usr/bin/env node
/**
 * Il controllo del Design System Tassullo 2.0, per le app.
 *
 * Si lancia dalla cartella dell'app che contiene `components.json`:
 *
 *   node scripts/tassullo-controllo.mjs              il controllo completo
 *   node scripts/tassullo-controllo.mjs --solo-stile senza rete: solo le regole sul codice
 *   node scripts/tassullo-controllo.mjs --self-test  prova che il controllo sa fallire
 *
 * Esce con codice 1 se trova anche una sola violazione, con codice 2 se il registry
 * non risponde e il controllo non si è potuto fare. Va messo fra le
 * verifiche automatiche che l'app lancia a ogni push, accanto a `tsc` e alla build.
 */
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { extname, join, relative, sep } from "node:path";

const RADICE = process.cwd();
const a = (p) => p.split(sep).join("/");

// ── Le regole sul codice dell'app ───────────────────────────────────────────
// Valgono per i file scritti dall'app, non per quelli installati dal design
// system. Una riga che deve fare eccezione porta, sulla riga stessa o su quella
// sopra, un commento `tassullo-controllo: <il motivo>`; senza motivo non vale.

const FILE_DI_CODICE = new Set([".ts", ".tsx", ".js", ".jsx", ".mjs", ".css"]);
const COLORI =
  "red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|slate|gray|zinc|neutral|stone";

const REGOLE = [
  {
    id: "valore-arbitrario",
    // Un selettore finisce in `:`, anche col nome di un gruppo (`group-data-[…]/step:`);
    // le parentesi possono contenerne altre (`has-[>[data-slot=x]]:`).
    cerca: /(?<![\w[&-])[a-z][a-z0-9]*(?:-[a-z0-9]+)*-\[(?:[^[\]\s]|\[[^[\]\s]*\])+\](?!(?:\/[\w-]+)?:)/,
    dove: FILE_DI_CODICE,
    perché:
      "valore arbitrario: le utility si scrivono solo sui token del tema (`h-8`, non `h-[37px]`). " +
      "Le parentesi nei selettori (`[&_svg]:`, `has-[>svg]:`, `group-data-[state=open]/menu:`) vanno bene.",
  },
  {
    id: "esadecimale",
    cerca: /(?<![\w&#])#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})(?![\w-])/,
    dove: FILE_DI_CODICE,
    perché: "colore esadecimale: i colori vengono dai token del tema (`bg-card`, `text-muted-foreground`).",
  },
  {
    id: "tavolozza-standard",
    cerca: new RegExp(
      `\\b(?:bg|text|border|ring|fill|stroke|from|via|to|outline|decoration|divide|shadow|caret|placeholder)-(?:(?:${COLORI})-\\d{2,3}|white|black)\\b`
    ),
    dove: FILE_DI_CODICE,
    perché: "colore della tavolozza standard di Tailwind: non è un token del tema.",
  },
  {
    id: "arancio-o-rosso-come-testo",
    cerca: /\btext-(?:primary|destructive)(?![\w-])/,
    dove: FILE_DI_CODICE,
    perché:
      "`text-primary` e `text-destructive` non si leggono: il testo arancio è `text-accent-ink`, " +
      "il rosso passa dalla variante `destructive` del componente (o `text-destructive-subtle-foreground`).",
  },
  {
    id: "gradino-di-testo",
    cerca: /\btext-(?:md|title|[4-9]xl)\b/,
    dove: FILE_DI_CODICE,
    perché:
      "gradino di testo fuori dal tema: `text-md` e `text-title` non esistono (non fanno niente), " +
      "`text-4xl` e oltre non crescono con la densità. I gradini sono `text-xs` … `text-3xl`.",
  },
  {
    id: "numeri",
    cerca: /\bIntl\.NumberFormat\b|\.toLocaleString\(/,
    dove: FILE_DI_CODICE,
    perché:
      "i numeri si formattano con `intero()`, `decimale()`, `valuta()` di `@/lib/numeri`, che scrivono " +
      "sempre il punto delle migliaia. Per una data, `toLocaleDateString`.",
  },
  {
    id: "finestre-del-browser",
    cerca: /\bwindow\.(?:confirm|prompt|alert)\s*\(|(?<![\w.$])(?:confirm|prompt|alert)\s*\(/,
    dove: new Set([".ts", ".tsx", ".js", ".jsx", ".mjs"]),
    perché:
      "finestra del browser: una conferma è `tassullo-confirm-dialog` (anche col campo obbligatorio), " +
      "un messaggio è un `toast` o un `Alert`.",
  },
  {
    id: "tendina-nativa",
    cerca: /<(?:select|datalist)\b/,
    dove: new Set([".tsx", ".jsx"]),
    perché: "tendina nativa: si sceglie da una lista con `select` (corta) o `combobox` (lunga).",
  },
  {
    id: "design-system-precedente",
    cerca: /@tassullo\/theme\b/,
    dove: new Set([...FILE_DI_CODICE, ".json", ".html"]),
    perché: "`@tassullo/theme` è il design system precedente: l'app usa solo il Design System Tassullo 2.0.",
  },
  {
    id: "classi-del-bottone-senza-cn",
    cerca: /className=\{\s*(?:`[^`]*\$\{\s*)?buttonVariants\(/,
    dove: new Set([".tsx", ".jsx"]),
    perché:
      "le classi di `buttonVariants` passano per `cn`: `className={cn(buttonVariants({ variant }))}`. " +
      "Da sole lasciano il bordo trasparente della base accanto a quello della variante, e un link " +
      "`outline` esce senza bordo, senza nessun errore.",
  },
  {
    id: "carattere-esterno",
    cerca: /@fontsource|fonts\.googleapis\.com|fonts\.gstatic\.com/,
    dove: new Set([...FILE_DI_CODICE, ".json", ".html"]),
    perché: "il carattere è Inter e arriva col tema: nessun altro carattere, nessuna richiesta di rete.",
  },
];

// ── Le regole sul tag intero ────────────────────────────────────────────────
// Alcune forme non stanno su una riga: un `<Button` si scrive spesso con le
// props a capo. Queste regole leggono il tag d'apertura intero, dal `<Nome`
// al suo `>`, contando le graffe e saltando le stringhe. L'eccezione vale sulla
// riga dove il tag comincia, o sul commento che sta da solo sopra.

const REGOLE_TAG = [
  {
    id: "collegamento-come-bottone",
    tag: "Button",
    // `render` di un `<a>` o di un componente che finisce per `Link` (`Link`,
    // `NavLink`…), scritto come prop o dentro un oggetto sparso nel tag.
    cerca: /\brender\s*(?:=\s*\{|:)\s*<\s*(?:a|(?:[A-Z]\w*)?Link)\b/,
    dove: new Set([".tsx", ".jsx"]),
    perché:
      "un collegamento non è un `Button`: `Button` col `render` di un `<a>` o di un `Link` scrive un errore " +
      "in console e mette `type=\"button\"` sul link, e con `nativeButton={false}` il link diventa un bottone. " +
      "Si usa il `Link` del router (o un `<a>`) con l'aspetto preso da `buttonVariants`: " +
      "`<Link to=\"…\" className={cn(buttonVariants({ variant: \"outline\" }))}>`.",
  },
];

/** I tag d'apertura `<Nome …>` di un testo, ciascuno con la riga dove comincia. */
function tagDApertura(testo, nome) {
  const trovati = [];
  const re = new RegExp(`<${nome}(?![\\w.])`, "g");
  let m;
  while ((m = re.exec(testo))) {
    let i = m.index + nome.length + 1;
    let graffe = 0;
    let stringa = null;
    for (; i < testo.length; i++) {
      const c = testo[i];
      if (stringa) {
        if (c === stringa && testo[i - 1] !== "\\") stringa = null;
        continue;
      }
      if (c === '"' || c === "'" || c === "`") stringa = c;
      else if (c === "{") graffe++;
      else if (c === "}") graffe--;
      else if (c === ">" && graffe === 0) break;
    }
    const inizioRiga = testo.lastIndexOf("\n", m.index) + 1;
    // Un tag dentro un commento non è codice.
    if (/^\s*(?:\/\/|\*|\/\*)/.test(testo.slice(inizioRiga, m.index))) continue;
    trovati.push({ riga: testo.slice(0, m.index).split("\n").length, tag: testo.slice(m.index, i + 1) });
  }
  return trovati;
}

/** Le violazioni delle regole sul tag in un file, tolte quelle con un'eccezione motivata. */
function tagViolati(testo, estensione) {
  const righe = testo.split("\n");
  const violazioni = [];
  let eccezioni = 0;
  for (const regola of REGOLE_TAG) {
    if (!regola.dove.has(estensione)) continue;
    for (const { riga, tag } of tagDApertura(testo, regola.tag)) {
      if (!regola.cerca.test(tag)) continue;
      const qui = righe[riga - 1] ?? "";
      const sopra = riga > 1 ? righe[riga - 2] : "";
      const soloCommento = /^\s*(?:\/\/|\/\*|\{\/\*|\*)/.test(sopra);
      if (ECCEZIONE.test(qui) || (soloCommento && ECCEZIONE.test(sopra))) {
        eccezioni++;
        continue;
      }
      violazioni.push({ riga, regola, testo: tag.replace(/\s+/g, " ") });
    }
  }
  return { violazioni, eccezioni };
}

// Il motivo è testo: la chiusura di un commento subito dopo i due punti non conta.
const ECCEZIONE = /tassullo-controllo:\s*(?!\*\/)(\S.{2,})/;

/**
 * Il testo senza i numeri di issue e di errore scritti nei commenti: `#4008` ha
 * la forma di un colore, ma in un commento è un riferimento. Si tolgono solo i
 * `#` seguiti da sole cifre, e le righe restano al loro posto.
 */
function senzaRiferimenti(testo) {
  return testo.replace(/(?<![\w"'`/*])\/\*[\s\S]*?\*\/|(?<=^|\s)\/\/.*$/gm, (commento) =>
    commento.replace(/#\d+(?![\w-])/g, "")
  );
}

/** Le violazioni di una riga, tolte quelle che portano un'eccezione motivata. */
function regoleViolate(riga, precedente, estensione) {
  // L'eccezione vale sulla riga che la porta, o sulla riga dopo un commento che sta da solo.
  const soloCommento = /^\s*(?:\/\/|\/\*|\{\/\*|\*)/.test(precedente);
  if (ECCEZIONE.test(riga) || (soloCommento && ECCEZIONE.test(precedente))) return { violate: [], eccezione: true };
  return {
    violate: REGOLE.filter((r) => r.dove.has(estensione) && r.cerca.test(riga)),
    eccezione: false,
  };
}

// ── components.json ─────────────────────────────────────────────────────────

function controllaConfigurazione(config) {
  const errori = [];
  if (config.style !== "base-nova")
    errori.push(`\`style\` vale \`${config.style}\`: deve valere \`base-nova\`, o le primitive installate non sono quelle Base UI.`);
  const url = config.registries?.["@tassullo"];
  const indirizzo = typeof url === "string" ? url : url?.url;
  if (!indirizzo) errori.push("manca il registry `@tassullo` fra i `registries`.");
  else if (/\/main\//.test(indirizzo))
    errori.push(
      "il registry `@tassullo` punta a `main`: in un'app in produzione si fissa un'etichetta di versione " +
        "(per esempio `v2.0.0`), o ogni installazione porta quello che c'è quel giorno."
    );
  return { errori, indirizzo };
}

// ── Dove finiscono nell'app i file del design system ───────────────────────

function cartellaDiAlias(alias, riserva) {
  const valore = alias ?? riserva;
  return valore.startsWith("@/") ? `src/${valore.slice(2)}` : valore;
}

function percorsiAttesi(indice, config) {
  const al = config.aliases ?? {};
  const cartelle = {
    ui: cartellaDiAlias(al.ui, "@/components/ui"),
    components: cartellaDiAlias(al.components, "@/components"),
    lib: cartellaDiAlias(al.lib, "@/lib"),
    hooks: cartellaDiAlias(al.hooks, "@/hooks"),
  };
  const attesi = new Map();
  for (const item of indice.items ?? []) {
    for (const f of item.files ?? []) {
      const nome = f.path.split("/").pop();
      let dove;
      if (f.target) {
        const t = f.target.replace(/^~\//, "");
        dove = f.target.startsWith("~/") || t.startsWith("src/") || !existsSync(join(RADICE, "src")) ? t : `src/${t}`;
      } else if (f.type === "registry:hook") dove = `${cartelle.hooks}/${nome}`;
      else if (f.type === "registry:lib") dove = `${cartelle.lib}/${nome}`;
      else if (f.type === "registry:ui") dove = `${cartelle.ui}/${nome}`;
      else dove = `${cartelle.components}/${nome}`;
      attesi.set(dove, item.name);
    }
  }
  return { attesi, cartelle };
}

// ── Quando il registry non risponde ────────────────────────────────────────
// GitHub a volte rifiuta per qualche secondo («troppe richieste», o un guasto suo):
// si riprova con attese crescenti. Se non basta il controllo si ferma e lo dice.
// Andare avanti senza l'indice sarebbe peggio: i file installati non si
// distinguono da quelli dell'app, e risultano decine di violazioni che non esistono.

const ATTESE = [2, 5, 15, 30];
const PASSEGGERO = /\b(?:429|50[0234])\b|too many requests|fetch failed|ETIMEDOUT|ECONNRESET|ECONNREFUSED|ENOTFOUND|EAI_AGAIN|socket hang up/i;
const aspetta = (secondi) => new Promise((fatto) => setTimeout(fatto, secondi * 1000));

class RegistryIrraggiungibile extends Error {}

/** Ripete `prova` finché non riesce o non risponde un errore che non passa da solo. */
async function conRipetizioni(prova, attendi = aspetta) {
  for (let i = 0; ; i++) {
    const { esito, errore } = await prova();
    if (errore === undefined) return esito;
    if (i === ATTESE.length || !PASSEGGERO.test(errore)) throw new RegistryIrraggiungibile(errore);
    console.log(`  il registry non risponde: riprovo fra ${ATTESE[i]} secondi.`);
    await attendi(ATTESE[i]);
  }
}

function leggiIndice(url, { scarica = fetch, attendi } = {}) {
  return conRipetizioni(async () => {
    try {
      const r = await scarica(url);
      if (!r.ok) return { errore: `${url}: risposta ${r.status}` };
      return { esito: await r.json() };
    } catch (e) {
      return { errore: `${url}: ${e.message}${e.cause?.code ? ` (${e.cause.code})` : ""}` };
    }
  }, attendi);
}

// ── La riga di comando di shadcn, per confrontare i file installati ────────

function shadcn(argomenti) {
  const locale = join(RADICE, "node_modules", ".bin", process.platform === "win32" ? "shadcn.cmd" : "shadcn");
  const [cmd, pre] = existsSync(locale) ? [locale, []] : ["npx", ["--yes", "shadcn@latest"]];
  const r = spawnSync(cmd, [...pre, ...argomenti], {
    cwd: RADICE,
    input: "",
    encoding: "utf8",
    shell: process.platform === "win32",
    maxBuffer: 64 * 1024 * 1024,
  });
  return { codice: r.status, testo: `${r.stdout ?? ""}${r.stderr ?? ""}`.replace(/\x1b\[[0-9;?]*[a-zA-Z]/g, "") };
}

/** Il motivo di un errore di shadcn, senza i consigli generici che gli mette intorno. */
function motivoDiShadcn(testo) {
  const righe = testo.split("\n").map((r) => r.trim()).filter(Boolean);
  return (
    righe.find((r) => /^(?:Failed to fetch|Request to) /.test(r)) ??
    righe.filter((r) => !/^npx shadcn@|^You can also try/.test(r)).slice(-6).join("\n  ")
  );
}

/** Le righe del diff che contano: non l'intestazione e non `"use client"`, che la CLI mette e toglie da sé. */
function righeDiDiffCheContano(testo) {
  return testo
    .split("\n")
    .filter((r) => /^\s*│ │ [-+]/.test(r))
    .map((r) => r.replace(/^\s*│ │ /, ""))
    .filter((r) => !/^(?:---|\+\+\+) /.test(r))
    .filter((r) => r.slice(1).trim() !== "" && r.slice(1).trim() !== '"use client"');
}

async function controllaFileInstallati(installati) {
  const errori = [];
  if (installati.size === 0) return errori;
  const nomi = [...installati].map((n) => `@tassullo/${n}`);
  const confronta = (...altro) =>
    conRipetizioni(() => {
      const { codice, testo } = shadcn(["add", ...nomi, "--dry-run", ...altro]);
      if (codice === 0 && (altro.length > 0 || /Files \(\d+\)/.test(testo))) return { esito: testo };
      return { errore: `la riga di comando di shadcn ha risposto con un errore. ${motivoDiShadcn(testo)}` };
    });
  const testo = await confronta();
  const modificati = [...testo.matchAll(/~\s+(\S+)\s+overwrite/g)].map((m) => m[1]);
  for (const file of modificati) {
    const righe = righeDiDiffCheContano(await confronta("--diff", file));
    if (righe.length === 0) continue;
    errori.push(
      `${file}: è diverso da quello del design system alla versione scritta in \`components.json\`. ` +
        "I file del design system non si modificano nell'app: se serve una modifica, si propone al design " +
        `system. Differenze:\n${righe.slice(0, 8).map((r) => `      ${r}`).join("\n")}` +
        (righe.length > 8 ? `\n      … e altre ${righe.length - 8} righe` : "")
    );
  }
  return errori;
}

// ── I file dell'app ─────────────────────────────────────────────────────────

function elenca(cartella) {
  const assoluta = join(RADICE, cartella);
  if (!existsSync(assoluta)) return [];
  const fuori = [];
  const giro = (d) => {
    for (const voce of readdirSync(d)) {
      if (voce === "node_modules" || voce.startsWith(".")) continue;
      const p = join(d, voce);
      if (statSync(p).isDirectory()) giro(p);
      else fuori.push(a(relative(RADICE, p)));
    }
  };
  giro(assoluta);
  return fuori;
}

function controllaCodice(fileDaLeggere) {
  const violazioni = [];
  let eccezioni = 0;
  for (const file of fileDaLeggere) {
    const est = extname(file);
    const testo = readFileSync(join(RADICE, file), "utf8");
    const righe = senzaRiferimenti(testo).split("\n");
    const originali = testo.split("\n");
    righe.forEach((riga, i) => {
      const { violate, eccezione } = regoleViolate(riga, i > 0 ? righe[i - 1] : "", est);
      if (eccezione) eccezioni++;
      for (const r of violate) violazioni.push({ file, riga: i + 1, regola: r, testo: originali[i].trim() });
    });
    const sulTag = tagViolati(testo, est);
    eccezioni += sulTag.eccezioni;
    for (const v of sulTag.violazioni) violazioni.push({ file, ...v });
  }
  return { violazioni, eccezioni };
}

// ── Il carattere ────────────────────────────────────────────────────────────
// Inter arriva in `public/tassullo-inter-<versione>.css` e si collega da
// `index.html`. Importato dal CSS globale, Vite lo fonderebbe nel CSS
// dell'app, che cambia nome a ogni rilascio: 200 KB riscaricati per una
// classe cambiata. E se il collegamento manca il testo esce nel carattere di
// sistema senza nessun errore: per questo lo verifica il controllo.

const FILE_CARATTERE = /^tassullo-inter-[^/]*\.css$/;
const IMPORT_CARATTERE = /@import\s+(?:url\(\s*)?["']?[^"')\s;]*tassullo-inter[^"')\s;]*\.css/;

/**
 * Gli errori sul carattere. `atteso` è il nome del file che il registry
 * installa in `public/` (null se non si sa: senza rete); `pubblici` i file che
 * ci sono in `public/`; `cssApp` i CSS dell'app; `temaInstallato` se l'app ha
 * il tema.
 */
function controllaCarattere({ indexHtml, cssApp, pubblici, atteso, temaInstallato, vecchioInSrc }) {
  const errori = [];
  for (const { file, testo } of cssApp) {
    const riga = testo.split("\n").findIndex((r) => IMPORT_CARATTERE.test(r));
    if (riga >= 0)
      errori.push(
        `${file}:${riga + 1}: il carattere non si importa dal CSS dell'app. Vite lo fonderebbe nel CSS ` +
          "dell'app, che cambia nome a ogni rilascio; si toglie l'`@import` e si collega il file da index.html."
      );
  }
  if (vecchioInSrc)
    errori.push(
      "src/tassullo-inter.css: è il file del carattere nella posizione di prima. Il carattere ora arriva in " +
        "`public/`: si cancellano src/tassullo-inter.css e src/tassullo-inter-OFL.txt."
    );
  const installati = pubblici.filter((f) => FILE_CARATTERE.test(f));
  const nome = atteso ?? (installati.length === 1 ? installati[0] : null);
  if (atteso && !installati.includes(atteso))
    errori.push(
      `manca public/${atteso}, il carattere del tema: si reinstalla il tema (\`npx shadcn@latest add @tassullo/tema --overwrite\`).`
    );
  else if (!atteso && temaInstallato && installati.length === 0)
    errori.push("manca in public/ il carattere del tema (tassullo-inter-….css): si reinstalla il tema con --overwrite.");
  if (!nome || indexHtml === null) {
    if (nome && indexHtml === null) errori.push(`manca index.html, da cui si collega /${nome}.`);
    return errori;
  }
  const collegati = [...indexHtml.matchAll(/<link\b[^>]*>/g)]
    .map((m) => m[0])
    .filter((l) => /\brel\s*=\s*["']?stylesheet/.test(l))
    .map((l) => /\bhref\s*=\s*["']([^"']+)["']/.exec(l)?.[1] ?? "")
    .filter((h) => /tassullo-inter[^/]*\.css$/.test(h));
  const giusto = (h) => h === `/${nome}` || h === nome || h === `./${nome}` || h === `%BASE_URL%${nome}`;
  if (collegati.length === 0)
    errori.push(
      `index.html non collega il carattere: nel <head> va <link rel="stylesheet" href="/${nome}" />. ` +
        "Senza, il testo esce nel carattere di sistema senza nessun errore."
    );
  for (const h of collegati.filter((h) => !giusto(h)))
    errori.push(`index.html collega \`${h}\`, ma il carattere installato è public/${nome}: il collegamento va a \`/${nome}\`.`);
  return errori;
}

// ── Il controllo completo ───────────────────────────────────────────────────

async function controlla({ soloStile }) {
  const percorsoConfig = join(RADICE, "components.json");
  if (!existsSync(percorsoConfig)) {
    console.error("✖ Non trovo components.json: il controllo si lancia dalla cartella dell'app che lo contiene.");
    process.exit(1);
  }
  const config = JSON.parse(readFileSync(percorsoConfig, "utf8"));
  const errori = [];

  const { errori: diConfig, indirizzo } = controllaConfigurazione(config);
  errori.push(...diConfig.map((e) => `components.json: ${e}`));

  let attesi = new Map();
  let cartelle = null;
  if (!soloStile && indirizzo) {
    const indice = await leggiIndice(indirizzo.replace("{name}", "registry"));
    ({ attesi, cartelle } = percorsiAttesi(indice, config));
    const installati = new Set([...attesi].filter(([p]) => existsSync(join(RADICE, p))).map(([, n]) => n));

    // Nelle cartelle del design system stanno solo i suoi file.
    for (const cartella of [cartelle.ui, `${cartelle.components}/blocks`, `${cartelle.components}/pages`]) {
      for (const file of elenca(cartella)) {
        if (!attesi.has(file))
          errori.push(
            `${file}: in \`${cartella}/\` stanno solo i file del design system, e questo non viene dal registry ` +
              "`@tassullo`. Un componente dell'app va in un'altra cartella; una primitiva o un blocco che manca " +
              "si propone al design system. Anche un componente installato da shadcn senza `@tassullo/` finisce qui."
          );
      }
    }
    errori.push(...(await controllaFileInstallati(installati)));
    console.log(`  ${installati.size} item del design system installati, confrontati col registry.`);
  }

  // Le regole di stile, sui file scritti dall'app.
  // Nelle cartelle del design system non si leggono le regole di stile: un file che non è
  // suo è già un errore a sé.
  const delDesignSystem = new Set(attesi.keys());
  const sue = cartelle ? [cartelle.ui, `${cartelle.components}/blocks`, `${cartelle.components}/pages`].map((c) => `${c}/`) : [];
  const daLeggere = [
    ...elenca("src").filter(
      (f) =>
        FILE_DI_CODICE.has(extname(f)) &&
        !delDesignSystem.has(f) &&
        !sue.some((c) => f.startsWith(c)) &&
        !/\/tassullo-[^/]*\.css$/.test(f)
    ),
    ...["package.json", "index.html"].filter((f) => existsSync(join(RADICE, f))),
  ];
  const { violazioni, eccezioni } = controllaCodice(daLeggere);

  const pubblici = existsSync(join(RADICE, "public")) ? readdirSync(join(RADICE, "public")) : [];
  const atteso = [...attesi.keys()].find((p) => /^public\/tassullo-inter-[^/]*\.css$/.test(p))?.slice("public/".length) ?? null;
  errori.push(
    ...controllaCarattere({
      indexHtml: existsSync(join(RADICE, "index.html")) ? readFileSync(join(RADICE, "index.html"), "utf8") : null,
      cssApp: elenca("src")
        .filter((f) => f.endsWith(".css") && !/\/tassullo-inter[^/]*\.css$/.test(f))
        .map((file) => ({ file, testo: readFileSync(join(RADICE, file), "utf8") })),
      pubblici,
      atteso,
      temaInstallato: elenca("src").some((f) => f.endsWith("/tassullo-theme.css")),
      vecchioInSrc: existsSync(join(RADICE, "src", "tassullo-inter.css")),
    })
  );

  console.log(`  ${daLeggere.length} file dell'app letti con le regole di stile${eccezioni ? `, ${eccezioni} righe con un'eccezione motivata` : ""}.`);
  if (errori.length === 0 && violazioni.length === 0) {
    console.log("\n✔ L'app rispetta il Design System Tassullo 2.0.\n");
    return;
  }
  console.error("");
  for (const e of errori) console.error(`✖ ${e}\n`);
  const perRegola = Map.groupBy ? Map.groupBy(violazioni, (v) => v.regola.id) : raggruppa(violazioni);
  for (const [, vs] of perRegola) {
    console.error(`✖ ${vs[0].regola.perché}`);
    for (const v of vs) console.error(`    ${v.file}:${v.riga}  ${v.testo.slice(0, 110)}`);
    console.error("");
  }
  console.error(`${errori.length + violazioni.length} violazioni. Le regole sono quelle del blocco «Stile e design system» delle istruzioni dell'app.\n`);
  process.exit(1);
}

function raggruppa(violazioni) {
  const m = new Map();
  for (const v of violazioni) m.set(v.regola.id, [...(m.get(v.regola.id) ?? []), v]);
  return m;
}

// ── La prova che il controllo sa fallire ───────────────────────────────────

async function selfTest() {
  const casi = [
    ["valore-arbitrario", '<div className="h-[37px]" />', true],
    ["valore-arbitrario", 'className="bg-[#F4AC3D] p-2"', true],
    ["valore-arbitrario", 'className="[&_svg]:size-4 has-[>svg]:px-2 data-[open]:bg-muted"', false],
    // Il selettore di un gruppo o di un fratello con nome (`/step`), e le parentesi annidate.
    ["valore-arbitrario", 'className="hidden text-start text-sm font-medium group-data-[state=inactive]/step:text-muted-foreground @md/passi:block"', false],
    ["valore-arbitrario", 'className="peer-data-[checked]/scelta:font-semibold group-has-[>svg]/voce:gap-2"', false],
    ["valore-arbitrario", 'className="has-[>[data-slot=button-group]]:gap-2"', false],
    // La griglia di catalogo: col token del tema sì, scritta a mano no.
    ["valore-arbitrario", 'className="grid grid-cols-catalogo gap-4"', false],
    ["valore-arbitrario", 'className="grid grid-cols-[repeat(auto-fill,minmax(var(--container-3xs),1fr))] gap-4"', true],
    // Una misura arbitraria resta tale anche con l'opacità o dopo un selettore.
    ["valore-arbitrario", 'className="bg-[#F4AC3D]/50"', true],
    ["valore-arbitrario", 'className="group-data-[state=open]/menu:w-[37px]"', true],
    ["esadecimale", "color: #fff;", true],
    ["esadecimale", 'fill="#F4AC3D"', true],
    ["esadecimale", "// in attesa di tassullo-design-system-v2#123", false],
    ["tavolozza-standard", 'className="bg-red-500 text-white"', true],
    ["tavolozza-standard", 'className="bg-accent text-foreground"', false],
    ["arancio-o-rosso-come-testo", 'className="hover:text-primary"', true],
    ["arancio-o-rosso-come-testo", 'className="text-destructive"', true],
    ["arancio-o-rosso-come-testo", 'className="text-primary-foreground text-destructive-subtle-foreground"', false],
    ["gradino-di-testo", 'className="text-md"', true],
    ["gradino-di-testo", 'className="text-4xl"', true],
    ["gradino-di-testo", 'className="text-sm text-3xl"', false],
    ["numeri", 'new Intl.NumberFormat("it-IT").format(n)', true],
    ["numeri", "totale.toLocaleString()", true],
    ["numeri", "data.toLocaleDateString('it-IT')", false],
    ["finestre-del-browser", 'if (window.confirm("Eliminare?")) cancella()', true],
    ["finestre-del-browser", 'const motivo = prompt("Motivo")', true],
    ["finestre-del-browser", "setConfirm(true); onConfirm()", false],
    ["tendina-nativa", '<select value={x}>', true],
    ["tendina-nativa", '<Select value={x}>', false],
    ["design-system-precedente", "@import '@tassullo/theme/theme.css';", true],
    ["carattere-esterno", '<link href="https://fonts.googleapis.com/css2?family=Inter">', true],
    ["classi-del-bottone-senza-cn", '<Link to="/prodotti" className={buttonVariants({ variant: "outline" })}>', true],
    ["classi-del-bottone-senza-cn", '<a href="#" className={buttonVariants({ variant: "link", size: "sm" })}>', true],
    ["classi-del-bottone-senza-cn", "<a className={`${buttonVariants({ variant: \"outline\" })} w-full`}>", true],
    ["classi-del-bottone-senza-cn", '<Link className={cn(buttonVariants({ variant: "outline" }), "h-auto")}>', false],
    ["classi-del-bottone-senza-cn", "const classi = cn(buttonVariants({ variant: \"ghost\" }))", false],
  ];
  const est = (testo) => (testo.startsWith("<link") ? ".html" : testo.includes("@import") || /^color:/.test(testo) ? ".css" : ".tsx");
  let falliti = 0;
  for (const [id, testo, atteso] of casi) {
    const trovato = regoleViolate(testo, "", est(testo)).violate.some((r) => r.id === id);
    if (trovato !== atteso) {
      falliti++;
      console.error(`  ✖ ${id}: «${testo}» ${atteso ? "doveva" : "non doveva"} essere segnalato`);
    }
  }
  const eccezioni = [
    ['className="h-[37px]" // tassullo-controllo: misura imposta dal lettore di codici', false],
    ['className="h-[37px]" // tassullo-controllo:', true],
    ['className="h-[37px]" {/* tassullo-controllo: */}', true],
  ];
  for (const [testo, atteso] of eccezioni) {
    if (regoleViolate(testo, "", ".tsx").violate.length > 0 !== atteso) {
      falliti++;
      console.error(`  ✖ eccezione: «${testo}» ${atteso ? "doveva" : "non doveva"} essere segnalato`);
    }
  }
  // Un'eccezione in fondo a una riga vale per quella riga, non per la successiva;
  // un commento che sta da solo vale per la riga sotto.
  const dopo = [
    ['<div className="w-[1px]" /> {/* tassullo-controllo: misura imposta dal lettore */}', 'className="h-[37px]"', true],
    ["// tassullo-controllo: misura imposta dal lettore di codici", 'className="h-[37px]"', false],
  ];
  for (const [prima, testo, atteso] of dopo) {
    if (regoleViolate(testo, prima, ".tsx").violate.length > 0 !== atteso) {
      falliti++;
      console.error(`  ✖ eccezione: «${testo}» ${atteso ? "doveva" : "non doveva"} essere segnalato`);
    }
  }
  // Un numero di issue in un commento, su una riga o su più righe, non è un
  // colore; un colore fatto di sole cifre, fuori dai commenti, sì.
  const riferimenti = [
    ["// vedi la issue #4008 della libreria", 0],
    ["const x = 1 // errore #310 di React", 0],
    ["{/* attende\n   la #4008\n   della libreria */}", 0],
    ["/**\n * errore #310\n */", 0],
    ['<div style={{ color: "#000" }} />', 1],
    ['<div style={{ color: "#333333" }} /> // vedi #4008', 1],
    ["// il grigio era #F4AC3D", 1],
    ['<input accept="image/*" style={{ color: "#111" }} /> {/* prova */}', 1],
    ['<a href="https://esempio.it" style={{ color: "#222" }}>x</a>', 1],
  ];
  for (const [testo, attese] of riferimenti) {
    const trovate = senzaRiferimenti(testo).split("\n").filter((r) => regoleViolate(r, "", ".tsx").violate.some((v) => v.id === "esadecimale"));
    if (trovate.length !== attese) {
      falliti++;
      console.error(`  ✖ esadecimale: «${testo.replace(/\n/g, "⏎")}» doveva dare ${attese} violazioni`);
    }
  }
  // Le regole sul tag intero: il tag su una riga e su più righe, la prop dentro
  // un oggetto sparso, un `NavLink`; e le forme che non devono scattare.
  const sulTag = [
    ['<Button variant="link" render={<a href="/prodotti" />}>Prodotti</Button>', 1],
    ['<Button\n  variant="outline"\n  nativeButton={false}\n  render={<Link to="/prodotti" />}\n>\n  Torna\n</Button>', 1],
    ['<Button size="sm" {...(href ? { render: <a href={href} /> } : {})}>Apri</Button>', 1],
    ['<Button render={<NavLink to="/" />} className="has-[>svg]:px-2">Home</Button>', 1],
    ['<DropdownMenuTrigger render={<Button variant="ghost" />}>Azioni</DropdownMenuTrigger>', 0],
    ['<BreadcrumbLink render={<Link to="/" />}>Home</BreadcrumbLink>', 0],
    ['<Button render={<div />} nativeButton={false}>Trascina</Button>', 0],
    ['<Button onClick={() => apri(x > 1)} variant="link">Apri</Button>', 0],
    ['<ButtonGroup render={<a href="#" />} />', 0],
    ['// tassullo-controllo: il link apre un file scaricato dal server\n<Button render={<a href="/f" />}>Scarica</Button>', 0],
    ['<Button render={<a href="/f" />}>Scarica</Button> {/* tassullo-controllo: */}', 1],
  ];
  for (const [testo, attese] of sulTag) {
    if (tagViolati(testo, ".tsx").violazioni.length !== attese) {
      falliti++;
      console.error(`  ✖ collegamento-come-bottone: «${testo.replace(/\n/g, "⏎")}» doveva dare ${attese} violazioni`);
    }
  }
  // Il carattere: collegato da index.html col nome installato, mai importato dal CSS.
  const html = (href) => `<head><link rel="stylesheet" href="${href}" /><title>App</title></head>`;
  const base = {
    indexHtml: html("/tassullo-inter-4.1.css"),
    cssApp: [{ file: "src/index.css", testo: '@import "tailwindcss";\n@import "./tassullo-theme.css";' }],
    pubblici: ["tassullo-inter-4.1.css", "tassullo-inter-OFL.txt"],
    atteso: "tassullo-inter-4.1.css",
    temaInstallato: true,
    vecchioInSrc: false,
  };
  const sulCarattere = [
    ["collegato come si deve", base, 0],
    ["collegato, senza rete", { ...base, atteso: null }, 0],
    ["collegamento mancante", { ...base, indexHtml: "<head><title>App</title></head>" }, 1],
    ["collegamento a un'altra versione", { ...base, indexHtml: html("/tassullo-inter-4.0.css") }, 1],
    [
      "importato dal CSS globale",
      { ...base, cssApp: [{ file: "src/index.css", testo: '@import "tailwindcss";\n@import "./tassullo-inter.css";' }] },
      1,
    ],
    ["file di prima rimasto in src/", { ...base, vecchioInSrc: true }, 1],
    ["file installato mancante in public/", { ...base, pubblici: [] }, 1],
    ["tema senza carattere, senza rete", { ...base, atteso: null, pubblici: [], indexHtml: "<head></head>" }, 1],
    ["app senza tema", { ...base, atteso: null, pubblici: [], temaInstallato: false, indexHtml: "<head></head>" }, 0],
  ];
  for (const [nome, dati, attesi] of sulCarattere) {
    const trovati = controllaCarattere(dati).length;
    if (trovati !== attesi) {
      falliti++;
      console.error(`  ✖ carattere, ${nome}: ${trovati} errori invece di ${attesi}`);
    }
  }
  const configurazioni = [
    [{ style: "base-nova", registries: { "@tassullo": "https://esempio.it/x/v2.0.0/public/r/{name}.json" } }, 0],
    [{ style: "new-york", registries: { "@tassullo": "https://esempio.it/x/v2.0.0/public/r/{name}.json" } }, 1],
    [{ style: "base-nova", registries: { "@tassullo": "https://esempio.it/x/main/public/r/{name}.json" } }, 1],
    [{ style: "base-nova", registries: {} }, 1],
  ];
  for (const [config, attesi] of configurazioni) {
    if (controllaConfigurazione(config).errori.length !== attesi) {
      falliti++;
      console.error(`  ✖ components.json: ${JSON.stringify(config)} doveva dare ${attesi} errori`);
    }
  }
  const diff = '- Resolving items.\n│ │ -"use client"\n│ │ -\n│ │  import * as React from "react"';
  if (righeDiDiffCheContano(diff).length !== 0) {
    falliti++;
    console.error("  ✖ un diff fatto della sola riga \"use client\" doveva essere ignorato");
  }
  if (righeDiDiffCheContano('│ │ -  "rounded-md"\n│ │ +  "rounded-lg"').length !== 2) {
    falliti++;
    console.error("  ✖ un diff vero doveva essere segnalato");
  }
  const diShadcn = "Something went wrong.\n\nMessage:\nFailed to fetch from registry (429): https://esempio.it/button.json\n\nSuggestion:\nThere was a client error.\n\nnpx shadcn@4 add x";
  if (!PASSEGGERO.test(motivoDiShadcn(diShadcn))) {
    falliti++;
    console.error("  ✖ un 429 riferito da shadcn doveva risultare passeggero");
  }
  // Le risposte del registry in ordine, e quante richieste devono bastare. `null` è la rete che cade.
  const risposte = [
    [[200], 1, true],
    [[429, 503, 200], 3, true],
    [[null, 200], 2, true],
    [[404, 200], 1, false],
    [[429, 429, 429, 429, 429, 200], 5, false],
  ];
  const log = console.log;
  for (const [stati, richieste, riesce] of risposte) {
    let fatte = 0;
    let riuscita = true;
    console.log = () => {};
    try {
      await leggiIndice("https://esempio.it/registry.json", {
        scarica: async () => {
          const stato = stati[fatte++];
          if (stato === null) throw new TypeError("fetch failed");
          return { ok: stato === 200, status: stato, json: async () => ({ items: [] }) };
        },
        attendi: async () => {},
      });
    } catch (e) {
      riuscita = !(e instanceof RegistryIrraggiungibile);
    }
    console.log = log;
    if (fatte !== richieste || riuscita !== riesce) {
      falliti++;
      console.error(`  ✖ registry che risponde ${stati.join(", ")}: ${fatte} richieste, ${riuscita ? "riuscito" : "fallito"}`);
    }
  }
  const totale =
    casi.length + eccezioni.length + dopo.length + riferimenti.length + sulTag.length + sulCarattere.length + configurazioni.length + risposte.length + 3;
  if (falliti) {
    console.error(`\n✖ self-test: ${falliti} casi su ${totale} sbagliati.\n`);
    process.exit(1);
  }
  console.log(`✔ self-test: ${totale} casi, il controllo segnala ciò che deve e solo quello.`);
}

const argomenti = new Set(process.argv.slice(2));
if (argomenti.has("--self-test")) await selfTest();
else {
  try {
    await controlla({ soloStile: argomenti.has("--solo-stile") });
  } catch (e) {
    if (!(e instanceof RegistryIrraggiungibile)) throw e;
    console.error(
      `\n✖ Il controllo non si è potuto fare: il registry non risponde. Non vuol dire che l'app abbia violazioni.\n` +
        `  ${e.message}\n\n  Se è un guasto passeggero si rilancia fra qualche minuto; se si ripete, si guarda l'indirizzo ` +
        "`@tassullo` in `components.json`.\n"
    );
    process.exitCode = 2;
  }
}
