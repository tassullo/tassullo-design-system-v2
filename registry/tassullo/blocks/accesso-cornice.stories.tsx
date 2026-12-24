import type { Meta, StoryObj } from '@storybook/react-vite'

import { AccessoCornice } from '@/registry/tassullo/blocks/accesso-cornice'
import { Button } from '@/registry/tassullo/ui/button'
import { Field, FieldGroup, FieldLabel } from '@/registry/tassullo/ui/field'
import { Input } from '@/registry/tassullo/ui/input'

/**
 * La cornice delle schermate fuori dal guscio: schermo centrato, marchio,
 * titolo, descrizione, e dentro ciò che serve.
 *
 * **Quando sì, quando no.** Per ogni schermata che si vede prima di entrare:
 * registrazione, nuova password, scelta dell'azienda. L'accesso vero e proprio
 * è `tassullo-accesso`, e un esito è `tassullo-accesso-esito`: tutti e due
 * hanno già questa cornice. Dentro l'app si usa `tassullo-app-shell`.
 *
 * ```bash
 * npx shadcn@latest add tassullo/tassullo-design-system-v2/tassullo-accesso-cornice
 * ```
 *
 * **Le prop.** `titolo`, `descrizione`, e `larga` per i moduli coi campi
 * affiancati.
 *
 * **Regole d'uso.** `larga` solo se serve: nella cornice stretta i campi
 * affiancati (`@md/field-group:grid-cols-2`) restano uno sotto l'altro.
 *
 * **Accessibilità.** Il titolo è l'intestazione di primo livello, e la
 * schermata è il contenuto principale della pagina: ce n'è una sola.
 */
const meta = {
  title: 'Blocchi/Accesso cornice',
  component: AccessoCornice,
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof AccessoCornice>

export default meta
type Story = StoryObj<typeof meta>

function Campi() {
  return (
    <FieldGroup>
      <div className="grid gap-5 @md/field-group:grid-cols-2">
        <Field>
          <FieldLabel htmlFor="nome">Nome</FieldLabel>
          <Input id="nome" />
        </Field>
        <Field>
          <FieldLabel htmlFor="cognome">Cognome</FieldLabel>
          <Input id="cognome" />
        </Field>
      </div>
      <Button className="w-full">Continua</Button>
    </FieldGroup>
  )
}

/** Stretta, di serie: i campi stanno uno sotto l'altro. */
export const Predefinito: Story = {
  args: { titolo: 'Il tuo profilo', descrizione: 'Chi sei', children: <Campi /> },
}

/** `larga`: gli stessi campi si affiancano. */
export const Larga: Story = { args: { ...Predefinito.args, larga: true } }
