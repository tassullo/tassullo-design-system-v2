import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, userEvent, waitFor, within } from 'storybook/test'

import { RichiestaLink } from '@/registry/tassullo/blocks/richiesta-link'

/**
 * Un indirizzo email e un bottone, per farsi mandare un link: password
 * dimenticata, nuovo link di conferma.
 *
 * **Quando sì, quando no.** Dentro `tassullo-accesso-cornice` o
 * `tassullo-accesso-esito`. Per entrare c'è `tassullo-accesso`.
 *
 * ```bash
 * npx shadcn@latest add tassullo/tassullo-design-system-v2/tassullo-richiesta-link
 * ```
 *
 * **Le prop.** `onInvia` riceve l'indirizzo; `stato` è `inattivo`, `in-corso` o
 * `errore`, con `titoloErrore` e `messaggioErrore`. `etichetta` è il testo del
 * bottone, `nota` una riga sotto il campo. `abilitata={false}` spegne il modulo
 * e lo dice. `verifica` e `verificato` fanno posto a un controllo anti-bot.
 *
 * **Regole d'uso.** A invio riuscito si passa a `tassullo-accesso-esito`, con
 * le stesse parole che l'indirizzo esista o no.
 *
 * **Tastiera e accessibilità.** `Invio` manda il modulo. Un indirizzo vuoto o
 * mal scritto non parte: l'errore sta sul campo e viene annunciato.
 */
const meta = {
  title: 'Blocchi/Richiesta link',
  component: RichiestaLink,
  parameters: { layout: 'padded' },
  decorators: [
    (Story) => (
      <div className="w-full max-w-sm">
        <Story />
      </div>
    ),
  ],
  args: { onInvia: () => {} },
} satisfies Meta<typeof RichiestaLink>

export default meta
type Story = StoryObj<typeof meta>

/** A riposo, con una nota sotto il campo. */
export const Predefinito: Story = {
  args: { nota: 'Se l’indirizzo è registrato, il link arriva entro pochi minuti.' },
}

/** L'invio è partito. */
export const InCorso: Story = { args: { stato: 'in-corso' } }

/** Il server ha rifiutato, e il modulo resta pronto per riprovare. */
export const Errore: Story = {
  args: {
    stato: 'errore',
    titoloErrore: 'Troppi tentativi',
    messaggioErrore: 'Aspetta qualche minuto, poi riprova.',
  },
}

/** `abilitata={false}`: il servizio non è attivo. */
export const Spenta: Story = { args: { abilitata: false } }

const invia = fn()

export const InvioProva: Story = {
  name: 'Invio, prova',
  tags: ['!dev', '!autodocs'],
  args: { onInvia: invia },
  play: async ({ canvasElement }) => {
    invia.mockClear()
    const c = within(canvasElement)
    const email = c.getByLabelText('Email')
    const bottone = c.getByRole('button', { name: 'Invia il link' })
    await userEvent.click(bottone)
    await c.findByText(/Scrivi l’indirizzo/)
    await userEvent.type(email, 'mario')
    await waitFor(() => expect(c.queryByRole('alert')).toBeNull())
    await userEvent.click(bottone)
    await c.findByText(/indirizzo email valido/)
    expect(email).toHaveAttribute('aria-invalid', 'true')
    expect(invia).not.toHaveBeenCalled()
    await userEvent.type(email, '@esempio.it {Enter}')
    expect(invia).toHaveBeenCalledTimes(1)
    expect(invia).toHaveBeenCalledWith('mario@esempio.it')
  },
}
