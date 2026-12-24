import { useEffect, useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { ShieldCheckIcon } from 'lucide-react'

import { AccessoCornice } from '@/registry/tassullo/blocks/accesso-cornice'
import { AccessoEsito } from '@/registry/tassullo/blocks/accesso-esito'
import { NuovaPassword } from '@/registry/tassullo/blocks/nuova-password'
import { RichiestaLink } from '@/registry/tassullo/blocks/richiesta-link'
import {
  ALMENO_UN_NUMERO,
  ALMENO_UN_SIMBOLO,
  erroriNuovaPassword,
  lunghezzaMinima,
  MAIUSCOLE_E_MINUSCOLE,
  senzaEmail,
  type RequisitoPassword,
} from '@/registry/tassullo/lib/requisiti-password'
import { Alert, AlertDescription, AlertTitle } from '@/registry/tassullo/ui/alert'
import { Button } from '@/registry/tassullo/ui/button'
import { Checkbox } from '@/registry/tassullo/ui/checkbox'
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
  FieldTitle,
} from '@/registry/tassullo/ui/field'
import { Input } from '@/registry/tassullo/ui/input'
import { RadioGroup, RadioGroupItem } from '@/registry/tassullo/ui/radio-group'
import {
  Stepper,
  StepperContent,
  StepperIndicator,
  StepperItem,
  StepperPanel,
  StepperTitle,
  StepperTrigger,
} from '@/registry/tassullo/ui/stepper'

/**
 * # Le schermate d'accesso, composte
 *
 * Le schermate che stanno intorno all'accesso: la registrazione in tre passi e
 * il suo esito, la password dimenticata, la password da reimpostare, la
 * verifica dell'email. Sono composte coi blocchi d'accesso.
 *
 * ```bash
 * npx shadcn@latest add \
 *   tassullo/tassullo-design-system-v2/tassullo-accesso-cornice \
 *   tassullo/tassullo-design-system-v2/tassullo-accesso-esito \
 *   tassullo/tassullo-design-system-v2/tassullo-richiesta-link \
 *   tassullo/tassullo-design-system-v2/tassullo-nuova-password
 * ```
 *
 * **Quando sì, quando no.** Servono a un'app aperta a chi non ha un account
 * aziendale. La schermata per entrare è `tassullo-accesso`, in
 * `Blocchi/Accesso`.
 *
 * **Cosa resta alla pagina.**
 *
 * - I campi della registrazione, e il controllo che impedisce di passare al
 *   passo seguente finché quello corrente non è valido: qui «Avanti» valida e
 *   non avanza, e i passi non ancora raggiunti sono disabilitati.
 * - Il controllo anti-bot delle schermate pubbliche, che i blocchi accolgono
 *   con `verifica`.
 * - Il confronto con le password violate, che spetta al server.
 *
 * **Regole d'uso.**
 *
 * - `Field orientation="responsive"` affianca i campi guardando il
 *   contenitore, non la finestra: succede quando `FieldGroup` è largo almeno
 *   448px. Dentro una `Card` `max-w-sm` non succede mai, e nemmeno con
 *   `max-w-md`; la prima larghezza che basta è `max-w-lg`, ed è quella delle
 *   schermate con campi affiancati.
 * - Le parole dicono un'azione che esiste. Da una mail non c'è un
 *   «indietro», e un avviso che lo proponesse sarebbe falso.
 * - Gli errori stanno sul campo che li ha prodotti, con `FieldError`, e il
 *   campo è `aria-invalid`.
 */
const meta = {
  title: "Pagine/Schermate d'accesso",
  parameters: { layout: 'fullscreen' },
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

const PASSI = [
  { titolo: 'Accesso', descrizione: 'Codice invito, email e password' },
  { titolo: 'Profilo', descrizione: 'Chi sei e dove hai sede' },
  { titolo: 'Consensi', descrizione: 'Privacy e condizioni d’uso' },
]

/**
 * La barra dei passi è `@reui/stepper` composto, non riscritto — `Primitive/Stepper`
 * ne mostra cinque forme e questa è `BarraConTitoli`, che è quella che dice
 * «sono al secondo di tre» senza doverlo leggere.
 *
 * I passi **oltre** quello più avanzato raggiunto sono `disabled`: è il gating
 * visto dalla barra. Cliccare indietro si può — i dati sono già validati.
 */
function BarraPassi({
  passo,
  raggiunto,
  onPasso,
}: {
  passo: number
  raggiunto: number
  onPasso: (n: number) => void
}) {
  return (
    <>
      <div
        role="tablist"
        aria-label="Passi della registrazione"
        className="grid w-full grid-flow-col auto-cols-fr gap-3"
      >
        {PASSI.map((p, i) => (
          <StepperItem
            key={p.titolo}
            step={i + 1}
            disabled={i + 1 > raggiunto}
            className="flex-col items-stretch"
          >
            <StepperTrigger
              className="w-full flex-col items-start gap-2"
              onClick={() => onPasso(i + 1)}
            >
              <StepperIndicator className="h-1 w-full rounded-full">
                <span className="sr-only">{`Passo ${i + 1} di ${PASSI.length}`}</span>
              </StepperIndicator>
              <StepperTitle className="group-data-[state=inactive]/step:text-muted-foreground text-start text-sm font-semibold">
                {p.titolo}
              </StepperTitle>
            </StepperTrigger>
          </StepperItem>
        ))}
      </div>
      {/*
       * L'annuncio sta **fuori** dal `tablist`, e non è pignoleria: un figlio
       * diretto di `role="tablist"` che non sia un `tab` è una violazione
       * `aria-required-children`, e il gate l'ha presa (3 story × 4 passate).
       */}
      <span className="sr-only" aria-live="polite">
        {`Passo ${passo} di ${PASSI.length}: ${PASSI[passo - 1].titolo}`}
      </span>
    </>
  )
}

const PASSWORD_PIU_USATE = new Set([
  'password', 'password1', 'passw0rd!', '123456789', '1234567890',
  'qwertyuiop', 'qwerty123', 'iloveyou', 'benvenuto', 'juventus1',
])

/**
 * ## «Non è fra le password più usate» — **come si verifica davvero**
 *
 * Il `Set` qui sopra è un segnaposto da dieci voci, e **non è un controllo**:
 * una lista scritta nel sorgente copre lo 0,001% del problema, e resa come una
 * spunta che diventa verde subito direbbe a chi scrive `aaaa` che ha superato
 * una verifica mai avvenuta. Qui è tenuto **asincrono e a tre stati** proprio
 * per non mentire: «da verificare» finché la risposta non c'è.
 *
 * **Il modo vero è l'API Pwned Passwords di Have I Been Pwned, con
 * k-anonimato**, ed è quello che l'app deve mettere al posto di questa
 * funzione:
 *
 * 1. si calcola `SHA-1` della password, in maiuscolo — 40 caratteri esadecimali;
 * 2. si mandano **i primi 5**, e solo quelli: `GET https://api.pwnedpasswords.com/range/21BD1`;
 * 3. torna un elenco di ~800 **suffissi** (i restanti 35 caratteri) con quante
 *    volte ciascuno compare nelle violazioni note;
 * 4. il confronto col proprio suffisso si fa **in locale**.
 *
 * Il servizio non vede mai la password, e nemmeno **quale** password si sta
 * controllando: il prefisso da 5 caratteri è condiviso da centinaia di hash. Il
 * corpus è di oltre ottocento milioni di password vere, prese da violazioni
 * reali — un ordine di grandezza che nessuna lista scritta a mano raggiunge.
 *
 * **Dove va messa.** L'autorità è il **backend**, alla creazione e al cambio
 * password: un controllo solo nel browser si aggira con una richiesta diretta.
 * Il riscontro nel browser serve a chi scrive, non a chi difende, e va
 * **ritardato** — qui 400 ms dall'ultima battuta — o si fa una richiesta per
 * ogni tasto premuto.
 *
 * L'alternativa senza rete è una copia locale della lista (HIBP la pubblica
 * per intero, o si prendono i primi N di SecLists) dietro un filtro di Bloom:
 * vale la pena quando le chiamate in uscita non si possono fare.
 */
type EsitoViolata = 'vuota' | 'in-corso' | 'non-trovata' | 'trovata'

/**
 * Il segnaposto. **L'app sostituisce questa funzione** con la chiamata di cui
 * sopra: la firma è già quella giusta — prende la password, torna una promessa
 * che dice se è fra quelle note — quindi il resto della pagina non cambia.
 */
async function passwordFraLePiuUsate(password: string): Promise<boolean> {
  await new Promise((r) => setTimeout(r, 250))
  return PASSWORD_PIU_USATE.has(password.toLowerCase())
}

/**
 * Il ritardo prima di chiedere: 400 ms dall'ultima battuta.
 *
 * **In stato c'è solo la risposta**, insieme alla password a cui si riferisce;
 * «vuota» e «in corso» si **derivano durante il render**. Scritto prima
 * mettendo anche quei due in stato, e oxlint l'ha preso
 * (`react(set-state-in-effect)`): un `setState` sincrono dentro un effetto
 * avvia un secondo render per dire una cosa che si sapeva già. Il confronto
 * `risposta.password === password` fa anche da guardia contro le risposte che
 * tornano fuori ordine, che è il difetto classico di questo schema.
 */
function useVerificaViolata(password: string): EsitoViolata {
  const [risposta, setRisposta] = useState<{ password: string; trovata: boolean } | null>(
    null
  )

  useEffect(() => {
    if (password.length === 0) return
    let valida = true
    const attesa = setTimeout(() => {
      passwordFraLePiuUsate(password).then((trovata) => {
        if (valida) setRisposta({ password, trovata })
      })
    }, 400)
    return () => {
      valida = false
      clearTimeout(attesa)
    }
    // `password` è una stringa, cioè un valore primitivo: la dipendenza è
    // stabile (`CLAUDE.md`, la trappola del `.map()` inline).
  }, [password])

  if (password.length === 0) return 'vuota'
  if (risposta?.password !== password) return 'in-corso'
  return risposta.trovata ? 'trovata' : 'non-trovata'
}

/** Le regole della pagina: quelle pronte, più la risposta del controllo sulle password violate. */
function useRequisiti(password: string, email = ''): RequisitoPassword[] {
  const esito = useVerificaViolata(password)
  return [
    lunghezzaMinima(12),
    MAIUSCOLE_E_MINUSCOLE,
    ALMENO_UN_NUMERO,
    ALMENO_UN_SIMBOLO,
    senzaEmail(email),
    {
      testo: 'Non è fra le password più usate',
      stato: (
        { vuota: 'da-fare', 'in-corso': 'in-corso', 'non-trovata': 'fatto', trovata: 'fallito' } as const
      )[esito],
    },
  ]
}

type Errori = Record<string, string>

/**
 * ## Il gating, scritto come codice di pagina
 *
 * `Avanti` **valida e non avanza** se manca qualcosa: gli errori escono nei
 * `FieldError`, i campi prendono `aria-invalid`, e il passo resta quello.
 * Non c'è nessun blocco che lo faccia, e non potrebbe esserci — quali campi
 * siano obbligatori è una cosa che sa la pagina.
 *
 * Il form è **non controllato**: i valori li legge `FormData` all'invio, come
 * in `tassullo-accesso`. Lo stato tenuto qui è solo il passo, il massimo passo
 * raggiunto, gli errori e la categoria scelta — quest'ultima perché la scelta
 * a schede cambia l'etichetta del campo sotto.
 */
function Registrazione({ passoIniziale = 1 }: { passoIniziale?: number }) {
  const [passo, setPasso] = useState(passoIniziale)
  const [raggiunto, setRaggiunto] = useState(passoIniziale)
  const [errori, setErrori] = useState<Errori>({})
  const [categoria, setCategoria] = useState('impresa')
  /*
   * Email, password e ripetizione sono **controllate**, e gli altri campi no.
   * Non è incoerenza: il riscontro dei requisiti e quello della coincidenza
   * devono aggiornarsi a ogni battuta, e per farlo serve il valore a ogni
   * render. Tutto il resto lo legge `FormData` all'invio, come in
   * `tassullo-accesso`, perché su quei campi non c'è niente da mostrare mentre si
   * scrive.
   */
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [ripeti, setRipeti] = useState('')
  const requisiti = useRequisiti(password, email)
  const [consensi, setConsensi] = useState({ uso: false, privacy: false, novita: false })

  function vaiA(n: number) {
    setPasso(n)
    setRaggiunto((r) => Math.max(r, n))
    setErrori({})
  }

  function valida(dati: FormData): Errori {
    const nuovi: Errori = {}
    const testo = (n: string) => String(dati.get(n) ?? '').trim()

    if (passo === 1) {
      if (testo('invito').length < 8)
        nuovi.invito = 'Il codice è di otto o più caratteri, com’è scritto nella mail.'
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))
        nuovi.email = 'Scrivi un indirizzo email valido.'

      const { errorePassword, erroreRipeti } = erroriNuovaPassword(password, ripeti, requisiti)
      if (errorePassword) nuovi.password = errorePassword
      if (erroreRipeti) nuovi.ripeti = erroreRipeti
    }

    if (passo === 2) {
      if (!testo('nome')) nuovi.nome = 'Manca il nome.'
      if (!testo('cognome')) nuovi.cognome = 'Manca il cognome.'
      if (!/^\d{11}$/.test(testo('piva')))
        nuovi.piva = 'La partita IVA è di 11 cifre, senza spazi.'
      if (!/^\d{5}$/.test(testo('cap'))) nuovi.cap = 'Il CAP è di 5 cifre.'
    }

    if (passo === 3) {
      if (!consensi.uso) nuovi.uso = 'Per proseguire devi accettare le condizioni d’uso.'
      if (!consensi.privacy) nuovi.privacy = 'Conferma di aver letto l’informativa.'
    }

    return nuovi
  }

  function avanti(evento: React.FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    const nuovi = valida(new FormData(evento.currentTarget))
    setErrori(nuovi)
    if (Object.keys(nuovi).length > 0) return
    if (passo < PASSI.length) vaiA(passo + 1)
  }

  const titoli = ['Crea il tuo accesso', 'Il tuo profilo', 'Privacy e consensi']
  const sottotitoli = [
    'Studio è in prova su invito: serve il codice che ti ha dato Tassullo.',
    'Questi dati finiscono nelle relazioni e nei computi che esporti.',
    'Due consensi servono per usare Studio, il terzo no.',
  ]

  return (
    <AccessoCornice
      titolo={titoli[passo - 1]}
      descrizione={sottotitoli[passo - 1]}
      larga
    >
      <h2 className="sr-only">Passi della registrazione</h2>
      <Stepper
        role="group"
        aria-orientation={undefined}
        value={passo}
        onValueChange={setPasso}
        className="flex flex-col gap-4"
      >
        <BarraPassi passo={passo} raggiunto={raggiunto} onPasso={vaiA} />

        <form onSubmit={avanti} noValidate>
          <StepperPanel>
            <div id="stepper-panel-1" role="tabpanel" aria-labelledby="stepper-tab-1">
              <StepperContent value={1}>
                <FieldGroup>
                  <Field data-invalid={!!errori.invito}>
                    <FieldLabel htmlFor="reg-invito">Codice invito</FieldLabel>
                    {/*
                     * `placeholder` e non `defaultValue`: il codice lo scrive
                     * chi si registra, copiandolo dalla mail. Con un valore
                     * vero era l'unico campo pieno fra quattro vuoti, e si
                     * leggeva come un dato già acquisito invece che come il
                     * formato da rispettare.
                     */}
                    <Input
                      id="reg-invito"
                      name="invito"
                      placeholder="TAS-2026-0418"
                      aria-invalid={!!errori.invito || undefined}
                    />
                    <FieldDescription>
                      Otto o più caratteri, com’è scritto nella mail di invito.
                    </FieldDescription>
                    <FieldError>{errori.invito}</FieldError>
                  </Field>
                  <Field data-invalid={!!errori.email}>
                    <FieldLabel htmlFor="reg-email">Email</FieldLabel>
                    <Input
                      id="reg-email"
                      name="email"
                      type="email"
                      autoComplete="username"
                      placeholder="nome@studio.it"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      aria-invalid={!!errori.email || undefined}
                    />
                    <FieldDescription>
                      È l’indirizzo con cui entrerai, e quello a cui mandiamo il link di
                      conferma.
                    </FieldDescription>
                    <FieldError>{errori.email}</FieldError>
                  </Field>
                  <NuovaPassword
                    password={password}
                    onPassword={setPassword}
                    ripeti={ripeti}
                    onRipeti={setRipeti}
                    requisiti={requisiti}
                    errorePassword={errori.password}
                    erroreRipeti={errori.ripeti}
                  />
                </FieldGroup>
              </StepperContent>
            </div>

            <div id="stepper-panel-2" role="tabpanel" aria-labelledby="stepper-tab-2">
              <StepperContent value={2}>
                <FieldGroup>
                  <FieldSet>
                    <FieldLegend variant="label">Come lavori</FieldLegend>
                    <RadioGroup value={categoria} onValueChange={(v) => setCategoria(String(v))}>
                      <FieldLabel htmlFor="reg-cat-impresa">
                        <Field orientation="horizontal">
                          <FieldContent>
                            <FieldTitle>Impresa</FieldTitle>
                            <FieldDescription>
                              Esegui lavori in cantiere e compri materiale.
                            </FieldDescription>
                          </FieldContent>
                          <RadioGroupItem value="impresa" id="reg-cat-impresa" />
                        </Field>
                      </FieldLabel>
                      <FieldLabel htmlFor="reg-cat-studio">
                        <Field orientation="horizontal">
                          <FieldContent>
                            <FieldTitle>Studio di progettazione</FieldTitle>
                            <FieldDescription>
                              Firmi progetti e capitolati per conto di terzi.
                            </FieldDescription>
                          </FieldContent>
                          <RadioGroupItem value="studio" id="reg-cat-studio" />
                        </Field>
                      </FieldLabel>
                      <FieldLabel htmlFor="reg-cat-libero">
                        <Field orientation="horizontal">
                          <FieldContent>
                            <FieldTitle>Libero professionista</FieldTitle>
                            <FieldDescription>
                              Lavori da solo, con partita IVA tua.
                            </FieldDescription>
                          </FieldContent>
                          <RadioGroupItem value="libero" id="reg-cat-libero" />
                        </Field>
                      </FieldLabel>
                    </RadioGroup>
                  </FieldSet>

                  {/*
                   * `orientation="responsive"` guarda il **contenitore**
                   * (`@md/field-group`, 448px), non la finestra: dentro una
                   * card stretta i due campi restano impilati, e non è un
                   * guasto — è la soglia che non viene raggiunta.
                   */}
                  <Field orientation="responsive" data-invalid={!!errori.nome || !!errori.cognome}>
                    <Field>
                      <FieldLabel htmlFor="reg-nome">Nome</FieldLabel>
                      <Input id="reg-nome" name="nome" autoComplete="given-name" />
                      <FieldError>{errori.nome}</FieldError>
                    </Field>
                    <Field>
                      <FieldLabel htmlFor="reg-cognome">Cognome</FieldLabel>
                      <Input id="reg-cognome" name="cognome" autoComplete="family-name" />
                      <FieldError>{errori.cognome}</FieldError>
                    </Field>
                  </Field>

                  <Field>
                    <FieldLabel htmlFor="reg-ragione">
                      {categoria === 'libero' ? 'Denominazione' : 'Ragione sociale'}
                    </FieldLabel>
                    <Input
                      id="reg-ragione"
                      name="ragione"
                      autoComplete="organization"
                      placeholder={
                        categoria === 'libero' ? 'Ing. Mario Rossi' : 'Rossi Costruzioni S.r.l.'
                      }
                    />
                  </Field>

                  {/*
                   * `items-start`: l'orientamento `responsive` centra i figli
                   * sull'asse verticale, e qui il secondo campo ha una riga di
                   * descrizione in più — centrandoli, l'etichetta «Partita IVA»
                   * scende sotto quella accanto. Si vede solo quando la soglia
                   * scatta, che è la ragione per cui era passata inosservata.
                   */}
                  <Field orientation="responsive" className="@md/field-group:items-start">
                    <Field data-invalid={!!errori.piva}>
                      <FieldLabel htmlFor="reg-piva">Partita IVA</FieldLabel>
                      <Input
                        id="reg-piva"
                        name="piva"
                        inputMode="numeric"
                        className="tabular-nums"
                        aria-invalid={!!errori.piva || undefined}
                      />
                      <FieldError>{errori.piva}</FieldError>
                    </Field>
                    <Field>
                      <FieldLabel htmlFor="reg-albo">Iscrizione all’ordine</FieldLabel>
                      <Input id="reg-albo" name="albo" placeholder="TN 1234" />
                      <FieldDescription>Se non sei iscritto, lascia vuoto.</FieldDescription>
                    </Field>
                  </Field>

                  <Field
                    orientation="responsive"
                    data-invalid={!!errori.cap}
                    className="@md/field-group:items-start"
                  >
                    <Field className="@md/field-group:flex-1">
                      <FieldLabel htmlFor="reg-citta">Città</FieldLabel>
                      <Input id="reg-citta" name="citta" autoComplete="address-level2" />
                    </Field>
                    <Field className="@md/field-group:w-20!">
                      <FieldLabel htmlFor="reg-prov">Prov.</FieldLabel>
                      <Input
                        id="reg-prov"
                        name="prov"
                        maxLength={2}
                        autoComplete="address-level1"
                        className="uppercase"
                      />
                    </Field>
                    <Field className="@md/field-group:w-28!">
                      <FieldLabel htmlFor="reg-cap">CAP</FieldLabel>
                      <Input
                        id="reg-cap"
                        name="cap"
                        inputMode="numeric"
                        maxLength={5}
                        autoComplete="postal-code"
                        className="tabular-nums"
                        aria-invalid={!!errori.cap || undefined}
                      />
                    </Field>
                    <FieldError className="w-full">{errori.cap}</FieldError>
                  </Field>
                </FieldGroup>
              </StepperContent>
            </div>

            <div id="stepper-panel-3" role="tabpanel" aria-labelledby="stepper-tab-3">
              <StepperContent value={3}>
                <FieldGroup>
                  <Field orientation="horizontal" data-invalid={!!errori.uso}>
                    <Checkbox
                      id="reg-uso"
                      checked={consensi.uso}
                      onCheckedChange={(v: boolean) =>
                        setConsensi((c) => ({ ...c, uso: v }))
                      }
                      aria-invalid={!!errori.uso || undefined}
                    />
                    <FieldContent>
                      <FieldLabel htmlFor="reg-uso">
                        Accetto le condizioni d’uso di Studio
                      </FieldLabel>
                      <FieldDescription>
                        Obbligatorio. Le trovi per esteso in fondo a ogni pagina.
                      </FieldDescription>
                      <FieldError>{errori.uso}</FieldError>
                    </FieldContent>
                  </Field>
                  <Field orientation="horizontal" data-invalid={!!errori.privacy}>
                    <Checkbox
                      id="reg-privacy"
                      checked={consensi.privacy}
                      onCheckedChange={(v: boolean) =>
                        setConsensi((c) => ({ ...c, privacy: v }))
                      }
                      aria-invalid={!!errori.privacy || undefined}
                    />
                    <FieldContent>
                      <FieldLabel htmlFor="reg-privacy">
                        Ho letto l’informativa sul trattamento dei dati
                      </FieldLabel>
                      <FieldDescription>
                        Obbligatorio. Dice quali dati teniamo e per quanto.
                      </FieldDescription>
                      <FieldError>{errori.privacy}</FieldError>
                    </FieldContent>
                  </Field>
                  <Field orientation="horizontal">
                    <Checkbox
                      id="reg-novita"
                      checked={consensi.novita}
                      onCheckedChange={(v: boolean) =>
                        setConsensi((c) => ({ ...c, novita: v }))
                      }
                    />
                    <FieldContent>
                      <FieldLabel htmlFor="reg-novita">
                        Avvisatemi quando escono listini e schede nuove
                      </FieldLabel>
                      <FieldDescription>
                        Facoltativo. Qualche mail l’anno, e si disdice da sola.
                      </FieldDescription>
                    </FieldContent>
                  </Field>
                </FieldGroup>
              </StepperContent>
            </div>
          </StepperPanel>

          <div className="mt-6 flex gap-2">
            {passo > 1 ? (
              <Button type="button" variant="outline" onClick={() => vaiA(passo - 1)}>
                Indietro
              </Button>
            ) : null}
            <Button type="submit" className="flex-1">
              {passo < PASSI.length ? 'Avanti' : 'Crea l’accesso'}
            </Button>
          </div>
        </form>
      </Stepper>

      <FieldDescription className="text-center">
        Hai già un accesso?{' '}
        <Button type="button" variant="link" className="h-auto p-0">
          Accedi
        </Button>
      </FieldDescription>
    </AccessoCornice>
  )
}

/**
 * **Passo 1 — Crea il tuo accesso.** `Field`+`Input` per il codice invito,
 * l'email e le due password, `InputGroup`+`InputGroupButton` per il «Mostra»
 * dentro il campo, `FieldDescription` per la riga di spiegazione e
 * `FieldError` per il rifiuto.
 *
 * **Il controllo si prova**: lasciare l'email vuota e premere «Avanti» non porta
 * al passo 2 — escono gli errori e il passo resta questo.
 */
export const RegistrazionePasso1: Story = {
  name: 'Registrati — 1. Accesso',
  render: () => <Registrazione passoIniziale={1} />,
}

/**
 * **Passo 2 — Il tuo profilo.** Le tre schede di scelta sono `FieldLabel` che
 * avvolge un `Field` con dentro un `RadioGroupItem`: il riquadro, il bordo e
 * il fondo acceso sulla voce scelta **sono già nella primitiva**
 * (`has-data-checked:border-primary/30 has-data-checked:bg-primary/5`), e non
 * c'è una riga di JavaScript che li metta.
 *
 * Lo stato «scelta» si legge dal DOM, non dall'aspetto: il
 * `[data-slot=radio-group-item]` acceso porta `data-checked`.
 *
 * I campi accoppiati — Nome+Cognome, Partita IVA+Albo, Città/Prov./CAP — sono
 * `Field orientation="responsive"`, che **guarda il contenitore**: sotto i
 * 448px di `FieldGroup` restano impilati. Vedi la nota in testa.
 */
export const RegistrazionePasso2: Story = {
  name: 'Registrati — 2. Profilo',
  render: () => <Registrazione passoIniziale={2} />,
}

/**
 * **Passo 3 — Privacy e consensi.** `Field orientation="horizontal"` con
 * `Checkbox` e `FieldContent`: quando il testo va a capo la casella resta
 * allineata in cima alla prima riga, senza niente di scritto a mano.
 *
 * Le parole dicono cosa comporta ogni consenso, non «accetto i termini»:
 * obbligatorio o facoltativo sta scritto, e il terzo dice quante mail sono.
 */
export const RegistrazionePasso3: Story = {
  name: 'Registrati — 3. Consensi',
  render: () => <Registrazione passoIniziale={3} />,
}

/**
 * L'esito della registrazione, con `tassullo-accesso-esito`: c'è una mail da
 * aprire.
 */
export const EsitoRegistrazione: Story = {
  name: 'Registrati — esito',
  render: () => (
    <AccessoEsito
      tipo="posta"
      titolo="Controlla la posta"
      descrizione={
        <>
          Abbiamo mandato un link di conferma a{' '}
          <span className="font-medium text-foreground">mario.rossi@esempio.it</span>. Aprilo per
          attivare l’accesso.
        </>
      }
      azioni={
        <>
          <Button className="w-full">Rispedisci il link</Button>
          <Button variant="link">Ho sbagliato indirizzo</Button>
        </>
      }
      nota="Se non arriva, guarda nella posta indesiderata."
    />
  ),
}

/**
 * Password dimenticata: `tassullo-richiesta-link` nella cornice. La nota è la
 * stessa per un indirizzo che esiste e per uno che no, o la pagina direbbe a
 * chiunque chi è iscritto.
 */
export const PasswordDimenticata: Story = {
  name: 'Password dimenticata',
  render: () => (
    <AccessoCornice
      titolo="Password dimenticata"
      descrizione="Scrivi l’indirizzo con cui entri: ti mandiamo un link per sceglierne una nuova."
    >
      <RichiestaLink
        onInvia={() => {}}
        nota="Se l’indirizzo è registrato, il link arriva entro pochi minuti."
      />
      <FieldDescription className="text-center">
        <Button type="button" variant="link" className="h-auto p-0">
          Torna all’accesso
        </Button>
      </FieldDescription>
    </AccessoCornice>
  ),
}

function ModuloNuovaPassword() {
  const [password, setPassword] = useState('')
  const [ripeti, setRipeti] = useState('')
  const [errori, setErrori] = useState({})
  const requisiti = useRequisiti(password)
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        setErrori(erroriNuovaPassword(password, ripeti, requisiti))
      }}
      noValidate
    >
      <FieldGroup>
        <NuovaPassword
          etichetta="Nuova password"
          password={password}
          onPassword={setPassword}
          ripeti={ripeti}
          onRipeti={setRipeti}
          requisiti={requisiti}
          {...errori}
        />
        <Button type="submit" className="w-full">
          Salva la password
        </Button>
      </FieldGroup>
    </form>
  )
}

/**
 * Reimposta la password: l'approdo del link che arriva per mail. L'avviso dice
 * quanto vale il link, poi `tassullo-nuova-password` nella cornice larga.
 */
export const ReimpostaPassword: Story = {
  name: 'Reimposta la password',
  render: () => (
    <AccessoCornice
      titolo="Scegli una password nuova"
      descrizione="Vale da subito: al prossimo accesso userai questa."
      larga
    >
      <Alert>
        <ShieldCheckIcon />
        <AlertTitle>Il link vale un’ora sola</AlertTitle>
        <AlertDescription>
          Se scade prima che tu abbia finito, chiedine un altro dalla pagina di accesso.
        </AlertDescription>
      </Alert>
      <ModuloNuovaPassword />
    </AccessoCornice>
  ),
}

/**
 * Verifica dell'email: l'approdo del link di conferma. L'azione è una sola e
 * porta avanti: da una mail non c'è un «indietro».
 */
export const VerificaEmail: Story = {
  name: 'Verifica email',
  render: () => (
    <AccessoEsito
      tipo="riuscito"
      titolo="Indirizzo confermato"
      descrizione={
        <>
          Il tuo accesso a Studio è attivo. Entra con{' '}
          <span className="font-medium text-foreground">mario.rossi@esempio.it</span> e la password
          che hai scelto.
        </>
      }
      azioni={<Button className="w-full">Vai all’accesso</Button>}
    />
  ),
}
