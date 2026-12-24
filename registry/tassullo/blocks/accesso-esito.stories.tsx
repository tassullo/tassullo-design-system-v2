import type { Meta, StoryObj } from '@storybook/react-vite'

import { AccessoEsito } from '@/registry/tassullo/blocks/accesso-esito'
import { RichiestaLink } from '@/registry/tassullo/blocks/richiesta-link'
import { Button } from '@/registry/tassullo/ui/button'

/**
 * Le schermate d'accesso che dicono com'è andata: «Controlla la posta»,
 * «Conferma in corso», «Indirizzo confermato», «Link non valido».
 *
 * **Quando sì, quando no.** Quando la schermata intera è un messaggio, prima di
 * entrare. Un errore in un modulo resta un `Alert` nel modulo; una pagina che
 * non esiste è `Pagine/Errore`.
 *
 * ```bash
 * npx shadcn@latest add tassullo/tassullo-design-system-v2/tassullo-accesso-esito
 * ```
 *
 * **Le prop.** `tipo` decide l'icona: `posta`, `in-corso`, `riuscito`,
 * `errore`. `azioni` sono i bottoni per andare avanti, `nota` una riga in
 * fondo, `children` un modulo o un avviso in mezzo.
 *
 * **Regole d'uso.**
 *
 * - Le azioni portano avanti: chi arriva da una mail non ha un «indietro».
 * - Per un indirizzo che non esiste si dice la stessa cosa che per uno che
 *   esiste, o la pagina direbbe a chiunque chi è registrato.
 *
 * **Accessibilità.** Con `in-corso` il messaggio è annunciato da sé.
 */
const meta = {
  title: 'Blocchi/Accesso esito',
  component: AccessoEsito,
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof AccessoEsito>

export default meta
type Story = StoryObj<typeof meta>

/** Una mail da aprire. */
export const Predefinito: Story = {
  args: {
    tipo: 'posta',
    titolo: 'Controlla la posta',
    descrizione: 'Abbiamo mandato un link di conferma a mario.rossi@esempio.it. Aprilo per attivare l’accesso.',
    azioni: (
      <>
        <Button className="w-full">Rispedisci il link</Button>
        <Button variant="link">Ho sbagliato indirizzo</Button>
      </>
    ),
    nota: 'Se non arriva, guarda nella posta indesiderata.',
  },
}

/** L'attesa mentre il server controlla il link. */
export const InCorso: Story = {
  args: {
    tipo: 'in-corso',
    titolo: 'Conferma in corso…',
    descrizione: 'Stiamo confermando il tuo indirizzo email: tra un attimo entri.',
  },
}

/** Fatto: resta un passo solo, in avanti. */
export const Riuscito: Story = {
  args: {
    tipo: 'riuscito',
    titolo: 'Indirizzo confermato',
    descrizione: 'Il tuo accesso è attivo: entra con la password che hai scelto.',
    azioni: <Button className="w-full">Vai all’accesso</Button>,
  },
}

/** Non riuscito, col modulo per rimediare subito. */
export const Errore: Story = {
  args: {
    tipo: 'errore',
    titolo: 'Link non valido',
    descrizione: 'I link di conferma scadono: scrivi la tua email e te ne mandiamo uno nuovo.',
    children: <RichiestaLink etichetta="Richiedi un nuovo link" onInvia={() => {}} />,
    azioni: <Button variant="link">Vai all’accesso</Button>,
  },
}
