import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { MailCheckIcon } from 'lucide-react'
import { expect, fn, userEvent, waitFor, within } from 'storybook/test'

import { LogoMicrosoft } from '@/prove/logo-microsoft'
import { Accesso } from '@/registry/tassullo/blocks/accesso'
import { messaggioErroreMicrosoft } from '@/registry/tassullo/lib/errori-accesso'
import { Alert, AlertDescription, AlertTitle } from '@/registry/tassullo/ui/alert'
import { Button } from '@/registry/tassullo/ui/button'

/**
 * La prima schermata di ogni app: il marchio, il nome, una riga che dice
 * cos'è, e le vie per entrare — con l'account aziendale, con email e
 * password, o con tutte e due.
 *
 * **Quando sì, quando no.** In ogni app, fuori dal guscio. Le schermate che
 * le stanno intorno — registrazione, password dimenticata, verifica
 * dell'email — si compongono con `tassullo-accesso-cornice`,
 * `tassullo-accesso-esito`, `tassullo-richiesta-link` e
 * `tassullo-nuova-password`, come mostra `Pagine/Schermate d'accesso`.
 *
 * ```bash
 * npx shadcn@latest add tassullo/tassullo-design-system-v2/tassullo-accesso
 * ```
 *
 * ```tsx
 * <Accesso
 *   titolo="Anagrafe Tassullo"
 *   descrizione="Documentazione tecnica di prodotto"
 *   logoMicrosoft={<img src="/microsoft-logo.svg" alt="" className="size-4" />}
 *   stato={errore ? 'errore' : inCorso ? 'in-corso' : 'inattivo'}
 *   messaggioErrore={errore ? messaggioErroreMicrosoft(errore) : undefined}
 *   configurato={isAuthConfigured}
 *   onAccedi={() => instance.loginRedirect(loginRequest)}
 * />
 * ```
 *
 * **Le vie, con `modo`.**
 *
 * - `"microsoft"`, di serie: il solo bottone, e `onAccedi` avvia l'accesso. Il
 *   blocco non importa MSAL.
 * - `"credenziali"`: email e password; `onAccediConCredenziali` riceve
 *   `{ email, password }`.
 * - `"entrambi"`: le credenziali in cima, poi «oppure», «Team Tassullo» e il
 *   bottone Microsoft. Servono tutti e due i gestori, o non compila.
 *
 * **Le altre prop.**
 *
 * - `stato` e `messaggioErrore`; con due vie `statoDi` dice di quale si parla,
 *   e `titoloErrore` cambia il titolo dell'errore delle credenziali.
 * - `configurato={false}` spegne la via Microsoft e `credenzialiAbilitate={false}`
 *   l'altra: restano in vista, con la ragione.
 * - `avviso`: ciò che va detto sopra i campi e non è un errore, anche con un
 *   bottone.
 * - `dominioAziendale`: chi scrive un indirizzo dei dipendenti viene mandato al
 *   bottone Microsoft.
 * - `linkPasswordDimenticata` e `linkRegistrati`: i due collegamenti, solo se
 *   passati, come elemento del router: `<Link to="/registrati" />`.
 * - `verifica`: lo spazio per un controllo anti-bot; con `verificato={false}`
 *   «Accedi» aspetta.
 * - `autoFocus`, `onEmail` e `piede`: il cursore già nel campo, l'email mentre
 *   si scrive, e ciò che l'app vuole dire in fondo.
 *
 * **Regole d'uso.**
 *
 * - Il titolo è «<App> Tassullo». La descrizione dice cos'è l'app, non come si
 *   usa.
 * - Il bottone Microsoft è sempre chiaro, anche da solo: sull'arancio il
 *   marchio a colori non si legge. La sua etichetta è una sola e non si cambia.
 * - Il messaggio d'errore arriva già tradotto: per Microsoft lo fa
 *   `messaggioErroreMicrosoft`, dell'item `errori-accesso`, che si installa
 *   insieme al blocco.
 *
 * **Tastiera e accessibilità.** `Invio` da un campo manda il modulo; se un
 * campo è vuoto il cursore ci torna e non parte niente. «Mostra» dice il suo
 * stato con `aria-pressed`.
 */
const meta = {
  title: 'Blocchi/Accesso',
  component: Accesso,
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof Accesso>

export default meta
type Story = StoryObj<typeof meta>

/** La via di serie: il solo account aziendale. */
export const Predefinito: Story = {
  args: {
    titolo: 'Anagrafe Tassullo',
    descrizione: 'Documentazione tecnica di prodotto',
    logoMicrosoft: <LogoMicrosoft />,
    onAccedi: () => {},
  },
}

/** L'accesso è partito: il bottone aspetta, con l'indicatore al posto del marchio. */
export const InCorso: Story = {
  args: { ...Predefinito.args, stato: 'in-corso' },
}

/** Il ritorno da Microsoft non è andato bene: l'errore sta sopra il bottone per riprovare. */
export const Errore: Story = {
  args: {
    ...Predefinito.args,
    stato: 'errore',
    messaggioErrore: messaggioErroreMicrosoft('user_cancelled'),
  },
}

/** `configurato={false}`: la registrazione dell'app su Entra ID non è pronta. */
export const NonConfigurato: Story = {
  args: { ...Predefinito.args, configurato: false },
}

/** Da provare: il clic avvia l'accesso, e due secondi dopo compare l'errore. */
export const Interattiva: Story = {
  args: { ...Predefinito.args },
  render: ({ titolo, descrizione }) => {
    function Demo() {
      const [stato, setStato] = useState<'inattivo' | 'in-corso' | 'errore'>('inattivo')
      return (
        <Accesso
          titolo={titolo}
          descrizione={descrizione}
          logoMicrosoft={<LogoMicrosoft />}
          stato={stato}
          onAccedi={() => {
            setStato('in-corso')
            setTimeout(() => setStato('errore'), 2000)
          }}
        />
      )
    }
    return <Demo />
  },
}

/** `modo="credenziali"`: solo email e password. */
export const Credenziali: Story = {
  args: {
    titolo: 'Studio Tassullo',
    descrizione: 'Servizi tecnici per progettazione e impresa',
    modo: 'credenziali',
    onAccediConCredenziali: () => {},
    linkPasswordDimenticata: <a href="#password-dimenticata" />,
    linkRegistrati: <a href="#registrati" />,
  },
}

const conDueVie = {
  titolo: 'Studio Tassullo',
  descrizione: 'Servizi tecnici per progettazione e impresa',
  modo: 'entrambi' as const,
  logoMicrosoft: <LogoMicrosoft />,
  dominioAziendale: 'esempio.it',
  onAccedi: () => {},
  onAccediConCredenziali: () => {},
  linkPasswordDimenticata: <a href="#password-dimenticata" />,
  linkRegistrati: <a href="#registrati" />,
  etichettaRegistrati: 'Registrati con il codice di invito',
}

/**
 * `modo="entrambi"`: in cima chi entra con email e password, sotto i
 * dipendenti. Scrivendo un indirizzo `@esempio.it` compare l'indicazione di
 * usare il bottone Microsoft.
 */
export const Entrambi: Story = { args: conDueVie }

/** L'errore delle credenziali: sul modulo, coi campi segnati. */
export const ErroreCredenziali: Story = {
  args: { ...conDueVie, stato: 'errore' },
}

/** L'errore di Microsoft con due vie: accanto al suo bottone, e i campi non si segnano. */
export const ErroreMicrosoft: Story = {
  args: {
    ...conDueVie,
    stato: 'errore',
    statoDi: 'microsoft',
    messaggioErrore: messaggioErroreMicrosoft('access_denied'),
  },
}

/** `avviso`: le credenziali sono giuste, ma manca un passo. Non è un errore, e porta il suo bottone. */
export const Avviso: Story = {
  args: {
    ...conDueVie,
    avviso: (
      <>
        <Alert>
          <MailCheckIcon />
          <AlertTitle>Conferma il tuo indirizzo email</AlertTitle>
          <AlertDescription>Apri il link che ti abbiamo mandato, poi accedi.</AlertDescription>
        </Alert>
        <Button variant="outline" className="w-full">
          Invia un nuovo link
        </Button>
      </>
    ),
  },
}

/** `credenzialiAbilitate={false}`: la via con email e password è spenta, e lo dice. */
export const CredenzialiSpente: Story = {
  args: { ...conDueVie, credenzialiAbilitate: false },
}

/**
 * `verifica` con `verificato={false}`: il controllo anti-bot dell'app sta sopra
 * «Accedi», che aspetta. In fondo, `piede`.
 */
export const ConVerifica: Story = {
  name: 'Con verifica anti-bot',
  args: {
    ...conDueVie,
    verificato: false,
    verifica: (
      <div className="rounded-md border p-4 text-center text-sm text-muted-foreground">
        Qui il controllo dell&apos;app
      </div>
    ),
    piede: (
      <p className="text-center text-sm text-muted-foreground">
        Serve aiuto? Scrivi ad assistenza@esempio.it
      </p>
    ),
  },
}

const entra = fn()
const entraMicrosoft = fn()

export const ModuloProva: Story = {
  name: 'Modulo, prova',
  tags: ['!dev', '!autodocs'],
  args: { ...conDueVie, onAccedi: entraMicrosoft, onAccediConCredenziali: entra },
  play: async ({ canvasElement }) => {
    entra.mockClear()
    entraMicrosoft.mockClear()
    const c = within(canvasElement)
    const email = c.getByLabelText('Email')
    const password = c.getByLabelText('Password')
    const accedi = c.getByRole('button', { name: 'Accedi' })

    // Campi vuoti, uno alla volta: non parte niente e il cursore va lì.
    await userEvent.click(accedi)
    await waitFor(() => expect(email).toHaveFocus())
    await userEvent.type(email, '  mario@fuori.it ')
    await userEvent.click(accedi)
    await waitFor(() => expect(password).toHaveFocus())
    expect(entra).not.toHaveBeenCalled()

    // «Mostra» non manda il modulo; Invio sì, e la password arriva com'è scritta.
    await userEvent.type(password, ' segreta ')
    await userEvent.click(c.getByRole('button', { name: 'Mostra' }))
    expect(password).toHaveAttribute('type', 'text')
    expect(entra).not.toHaveBeenCalled()
    await userEvent.type(password, '{Enter}')
    expect(entra).toHaveBeenCalledTimes(1)
    expect(entra).toHaveBeenCalledWith({ email: 'mario@fuori.it', password: ' segreta ' })

    // Un indirizzo dei dipendenti, anche in maiuscolo: né il bottone né Invio.
    await userEvent.clear(email)
    await userEvent.type(email, 'Laura@ESEMPIO.it')
    await c.findByText(/Gli indirizzi @esempio.it/)
    expect(accedi).toBeDisabled()
    await userEvent.type(email, '{Enter}')
    expect(entra).toHaveBeenCalledTimes(1)
    await userEvent.click(c.getByRole('button', { name: 'Accedi con account aziendale' }))
    expect(entraMicrosoft).toHaveBeenCalledTimes(1)

    // Un dominio che finisce uguale non è quello aziendale.
    await userEvent.clear(email)
    await userEvent.type(email, 'laura@altroesempio.it')
    await waitFor(() => expect(accedi).toBeEnabled())
  },
}

export const VerificaProva: Story = {
  name: 'Verifica e collegamenti, prova',
  tags: ['!dev', '!autodocs'],
  args: { ...conDueVie, autoFocus: true, verificato: false, onAccediConCredenziali: entra },
  play: async ({ canvasElement }) => {
    entra.mockClear()
    const c = within(canvasElement)
    await waitFor(() => expect(c.getByLabelText('Email')).toHaveFocus())
    await userEvent.type(c.getByLabelText('Email'), 'mario@fuori.it')
    await userEvent.type(c.getByLabelText('Password'), 'segreta{Enter}')
    expect(c.getByRole('button', { name: 'Accedi' })).toBeDisabled()
    expect(entra).not.toHaveBeenCalled()
    // Collegamenti veri, che si aprono anche in un'altra scheda.
    expect(c.getByRole('link', { name: 'Password dimenticata?' })).toHaveAttribute(
      'href',
      '#password-dimenticata'
    )
    expect(c.getByRole('link', { name: /Registrati/ })).toHaveAttribute('href', '#registrati')
  },
}

export const ErroreRipetutoProva: Story = {
  name: 'Dopo un errore, prova',
  tags: ['!dev', '!autodocs'],
  args: { ...conDueVie },
  render: () => {
    function Demo() {
      const [stato, setStato] = useState<'inattivo' | 'in-corso' | 'errore'>('inattivo')
      return (
        <Accesso
          titolo="Studio Tassullo"
          descrizione="Servizi tecnici per progettazione e impresa"
          modo="entrambi"
          stato={stato}
          titoloErrore="Server non raggiungibile"
          onAccedi={() => {}}
          onAccediConCredenziali={() => {
            setStato('in-corso')
            setTimeout(() => setStato('errore'), 200)
          }}
        />
      )
    }
    return <Demo />
  },
  play: async ({ canvasElement }) => {
    const c = within(canvasElement)
    await userEvent.type(c.getByLabelText('Email'), 'mario@fuori.it')
    await userEvent.type(c.getByLabelText('Password'), 'segreta{Enter}')
    // In attesa si spegne anche l'altra via.
    await waitFor(() =>
      expect(c.getByRole('button', { name: 'Accedi con account aziendale' })).toBeDisabled()
    )
    await c.findByText('Server non raggiungibile')
    // Ciò che si era scritto è ancora lì.
    expect(c.getByLabelText('Email')).toHaveValue('mario@fuori.it')
    expect(c.getByLabelText('Password')).toHaveValue('segreta')
  },
}

export const StrettoProva: Story = {
  name: 'Schermo stretto in touch, prova',
  tags: ['!dev', '!autodocs'],
  globals: { density: 'touch' },
  args: { ...Predefinito.args },
  render: (args) => (
    <div className="w-80">
      <Accesso {...args} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const bottone = within(canvasElement).getByRole('button')
    await waitFor(() => expect(bottone.offsetHeight).toBeGreaterThanOrEqual(48))
    expect(bottone.scrollWidth).toBeLessThanOrEqual(bottone.clientWidth)
  },
}

export const ErroriMicrosoftProva: Story = {
  name: 'Errori di Microsoft, prova',
  tags: ['!dev', '!autodocs'],
  args: { ...Predefinito.args },
  play: async () => {
    const m = messaggioErroreMicrosoft
    const msal = Object.assign(new Error('See https://aka.ms/msal.js.errors'), {
      name: 'BrowserAuthError',
      errorCode: 'interaction_in_progress',
    })
    expect(m(msal)).toMatch(/già un accesso/)
    expect(m(new Error('BrowserAuthError: interaction_in_progress: …'))).toMatch(/già un accesso/)
    expect(m('access_denied: AADSTS65004: User declined to consent')).toMatch(/annullato/)
    expect(m('user_cancelled')).toMatch(/annullato/)
    expect(m({ errorCode: 'interaction_required' })).toMatch(/di nuovo/)
    expect(m('network_error: POST redirect_uri=x')).toMatch(/contattare Microsoft/)
    expect(m(new TypeError('Failed to fetch'))).toMatch(/contattare Microsoft/)
    expect(m('invalid_client: AADSTS7000215')).toMatch(/non è configurato bene/)
    for (const ignoto of [undefined, null, 42, '', {}, new Error('boh')]) {
      expect(m(ignoto)).toMatch(/non è andato a buon fine/)
    }
  },
}
