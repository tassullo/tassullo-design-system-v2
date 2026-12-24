import { useState, type ComponentProps } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, userEvent, waitFor, within } from 'storybook/test'

import { NuovaPassword } from '@/registry/tassullo/blocks/nuova-password'
import {
  erroriNuovaPassword,
  lunghezzaMinima,
  requisitiConsigliati,
  robustezzaPassword,
  senzaEmail,
} from '@/registry/tassullo/lib/requisiti-password'
import { Button } from '@/registry/tassullo/ui/button'
import { FieldGroup } from '@/registry/tassullo/ui/field'

/**
 * I due campi con cui si sceglie una password: i requisiti che si accendono
 * mentre si scrive, quanto è robusta, e se le due password coincidono.
 *
 * **Quando sì, quando no.** Nella registrazione e nella reimpostazione. Per
 * entrare con una password che c'è già si usa `tassullo-accesso`.
 *
 * ```bash
 * npx shadcn@latest add tassullo/tassullo-design-system-v2/tassullo-nuova-password
 * ```
 *
 * ```tsx
 * const requisiti = requisitiConsigliati(email)
 *
 * <NuovaPassword
 *   password={password}
 *   onPassword={setPassword}
 *   ripeti={ripeti}
 *   onRipeti={setRipeti}
 *   requisiti={requisiti}
 *   {...errori}
 * />
 *
 * // all'invio
 * const errori = erroriNuovaPassword(password, ripeti, requisiti)
 * if (Object.keys(errori).length > 0) return setErrori(errori)
 * ```
 *
 * **Le prop.** `requisiti` è l'elenco delle regole. `requisitiConsigliati(email)`
 * le mette tutte; per un altro elenco, pronte ci sono
 * `lunghezzaMinima(n)`, `MAIUSCOLE_E_MINUSCOLE`, `ALMENO_UN_NUMERO`,
 * `ALMENO_UN_SIMBOLO` e `senzaEmail(email)`, e se ne aggiungono con
 * `{ testo, prova }`. Per una risposta che arriva dal server si passa
 * `{ testo, stato }`. A una regola che vieta qualcosa si aggiunge `rifiuto`, la
 * frase da mostrare all'invio quando manca solo quella. `robustezza={false}` toglie la barra; `etichetta` cambia
 * il nome del primo campo.
 *
 * **Regole d'uso.**
 *
 * - I requisiti sono quelli del server: la pagina non ne promette altri.
 * - Si parte da `requisitiConsigliati`, e il server applica le stesse regole: una
 *   regola solo a video si aggira.
 * - La barra è un suggerimento e non decide niente: finché manca un requisito
 *   non supera «debole».
 * - Va dentro un `FieldGroup`: dove c'è posto i requisiti stanno su due colonne.
 *
 * **Tastiera e accessibilità.** «Mostra» vale per tutti e due i campi. Un
 * requisito che manca non è rosso: lo diventa il campo, all'invio.
 */
const meta = {
  title: 'Blocchi/Nuova password',
  component: NuovaPassword,
  parameters: { layout: 'padded' },
  args: {
    password: '',
    onPassword: () => {},
    ripeti: '',
    onRipeti: () => {},
    requisiti: [lunghezzaMinima(12)],
  },
  render: (args) => <Modulo {...args} />,
} satisfies Meta<typeof NuovaPassword>

export default meta
type Story = StoryObj<typeof meta>

function Modulo({ password: iniziale, ripeti: prima, ...resto }: ComponentProps<typeof NuovaPassword>) {
  const [password, setPassword] = useState(iniziale)
  const [ripeti, setRipeti] = useState(prima)
  const [errori, setErrori] = useState({})
  return (
    <form
      noValidate
      className="w-full max-w-lg"
      onSubmit={(evento) => {
        evento.preventDefault()
        setErrori(erroriNuovaPassword(password, ripeti, resto.requisiti))
      }}
    >
      <FieldGroup>
        <NuovaPassword
          {...resto}
          {...errori}
          password={password}
          onPassword={(valore) => {
            setPassword(valore)
            setErrori({})
          }}
          ripeti={ripeti}
          onRipeti={(valore) => {
            setRipeti(valore)
            setErrori({})
          }}
        />
        <Button type="submit">Salva</Button>
      </FieldGroup>
    </form>
  )
}

const tutti = requisitiConsigliati('mario.rossi@esempio.it')

/** L'elenco consigliato, prima di scrivere. */
export const Predefinito: Story = { args: { requisiti: tutti } }

/** Una password che rispetta solo alcune regole: la barra non supera «debole». */
export const MentreSiScrive: Story = {
  name: 'Mentre si scrive',
  args: { requisiti: tutti, password: 'Tegola-ponte', ripeti: 'Tegola' },
}

/** Una regola sola, la lunghezza, per un server che chiede solo quella. */
export const SoloLunghezza: Story = {
  name: 'Solo la lunghezza',
  args: { requisiti: [lunghezzaMinima(12)], password: 'tegola ponte neve', ripeti: 'tegola ponte neve' },
}

/** Una password forte, ripetuta giusta. */
export const Forte: Story = {
  args: { requisiti: tutti, password: 'Tegola-ponte-neve-7', ripeti: 'Tegola-ponte-neve-7' },
}

/** Una regola che decide il server: qui la password è fra quelle violate. */
export const DalServer: Story = {
  name: 'Risposta del server',
  args: {
    requisiti: [
      lunghezzaMinima(8),
      {
        testo: 'Non è fra le password più usate',
        rifiuto: 'Questa password è fra le più usate: scegline un’altra.',
        stato: 'fallito',
      },
    ],
    password: 'benvenuto',
    ripeti: 'benvenuto',
  },
}

/** `robustezza={false}`: solo i requisiti. */
export const SenzaBarra: Story = {
  name: 'Senza barra',
  args: { requisiti: tutti, robustezza: false },
}

export const ControlliProva: Story = {
  name: 'Controlli, prova',
  tags: ['!dev', '!autodocs'],
  args: { requisiti: tutti },
  play: async ({ canvasElement }) => {
    const c = within(canvasElement)
    const password = c.getByLabelText('Password')
    const ripeti = c.getByLabelText('Ripeti la password')
    const salva = c.getByRole('button', { name: 'Salva' })
    await userEvent.click(salva)
    await c.findByText('Scegli una password.')
    await c.findByText('Ripeti la password.')

    await userEvent.type(password, 'Mario')
    await c.findByText('troppo debole')
    await userEvent.type(ripeti, 'Mari')
    await c.findByText('Le due password non coincidono')
    await userEvent.click(salva)
    await c.findByText(/Mancano 4 requisiti/)

    await userEvent.clear(password)
    await userEvent.type(password, 'Tegola-ponte-neve-7')
    await c.findByText('forte')
    await c.findByText('5 requisiti su 5 soddisfatti.')
    await userEvent.clear(ripeti)
    await userEvent.type(ripeti, 'Tegola-ponte-neve-7')
    await c.findByText('Le due password coincidono')
    await userEvent.click(c.getByRole('button', { name: 'Mostra' }))
    expect(password).toHaveAttribute('type', 'text')
    expect(ripeti).toHaveAttribute('type', 'text')
    await userEvent.click(salva)
    await waitFor(() => expect(c.queryByRole('alert')).toBeNull())
  },
}

export const RegoleProva: Story = {
  name: 'Regole, prova',
  tags: ['!dev', '!autodocs'],
  play: async () => {
    const dodici = [lunghezzaMinima(12)]
    expect(robustezzaPassword('', dodici)).toBe(-1)
    expect(robustezzaPassword('aaaaaaaaaaaaaaaaaaaa', dodici)).toBe(0)
    expect(robustezzaPassword('Xk9#mQ2$vL7', dodici)).toBe(1)
    expect(robustezzaPassword('Xk9#mQ2$vL7w', dodici)).toBe(2)
    expect(robustezzaPassword('Xk9#mQ2$vL7wP', dodici)).toBe(3)
    const inCorso = [{ testo: 'x', stato: 'in-corso' as const }]
    expect(erroriNuovaPassword('abc', 'abc', inCorso).errorePassword).toMatch(/Aspetta/)
    expect(erroriNuovaPassword('abc', 'abc', dodici).errorePassword).toBe(
      'Manca una cosa: almeno 12 caratteri.'
    )
    expect(erroriNuovaPassword('Xk9#mQ2$vL7w', 'Xk9#mQ2$vL7w', dodici)).toEqual({})
    // Un divieto ha la sua frase: dopo «Manca una cosa» si leggerebbe male.
    const consigliati = requisitiConsigliati('mario.rossi@esempio.it')
    expect(erroriNuovaPassword('Mario-ponte-neve-7', 'Mario-ponte-neve-7', consigliati)).toEqual({
      errorePassword: 'La password contiene una parte del tuo indirizzo email: toglila.',
    })
    // Un pezzo corto del nome non conta, uno da quattro lettere sì.
    const nome = (email: string, p: string) => erroriNuovaPassword(p, p, [senzaEmail(email)])
    expect(nome('mario.rossi@esempio.it', 'viva MARIO 2026')).not.toEqual({})
    expect(nome('ugo.neri@esempio.it', 'ugo va al mare')).toEqual({})
    expect(nome('', 'qualsiasi')).toEqual({})
  },
}
