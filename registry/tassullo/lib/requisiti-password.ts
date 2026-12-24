/**
 * `requisiti-password` — le regole di una password nuova, in un posto solo
 * (#291): le leggono l'elenco a video, la barra della robustezza e il
 * controllo all'invio, che così non si contraddicono.
 *
 * Nasce dalle scene di «Schermate d'accesso» e da `CampiPassword` di Studio.
 * L'elenco consigliato è quello completo, scelto da Francesco contro la sola
 * lunghezza (che è ciò che raccomanda NIST SP 800-63B). Un'app può comporne un
 * altro, ma le regole devono essere quelle del suo server. `docs/DECISIONI.md` §121.
 */

/** `da-fare` non è un errore: è ciò che manca ancora mentre si scrive. */
export type StatoRequisito = "da-fare" | "in-corso" | "fatto" | "fallito"

/**
 * Una regola: o una prova sulla password, o uno stato deciso fuori (una
 * risposta del server). `rifiuto` è la frase all'invio quando manca solo
 * questa; serve alle regole che vietano qualcosa, che dopo «Manca una cosa»
 * non si leggono bene.
 */
export type RequisitoPassword = { testo: string; rifiuto?: string } & (
  | { prova: (password: string) => boolean; stato?: never }
  | { stato: StatoRequisito; prova?: never }
)

export function lunghezzaMinima(caratteri: number): RequisitoPassword {
  return { testo: `Almeno ${caratteri} caratteri`, prova: (p) => p.length >= caratteri }
}

const MINUSCOLA = /\p{Ll}/u
const MAIUSCOLA = /\p{Lu}/u
const CIFRA = /\d/
const SIMBOLO = /[^\p{L}\p{N}]/u

export const MAIUSCOLE_E_MINUSCOLE: RequisitoPassword = {
  testo: "Maiuscole e minuscole",
  prova: (p) => MINUSCOLA.test(p) && MAIUSCOLA.test(p),
}

export const ALMENO_UN_NUMERO: RequisitoPassword = {
  testo: "Almeno un numero",
  prova: (p) => CIFRA.test(p),
}

export const ALMENO_UN_SIMBOLO: RequisitoPassword = {
  testo: "Almeno un carattere speciale",
  prova: (p) => SIMBOLO.test(p),
}

/**
 * Confronta i pezzi del nome, non l'indirizzo intero: con
 * `mario.rossi@esempio.it` non passa nemmeno una password con dentro `mario`.
 * Contano i pezzi da quattro caratteri in su.
 */
export function senzaEmail(email: string): RequisitoPassword {
  const pezzi = email
    .split("@")[0]
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter((pezzo) => pezzo.length >= 4)
  return {
    testo: "Non contiene il tuo indirizzo email",
    rifiuto: "La password contiene una parte del tuo indirizzo email: toglila.",
    prova: (p) => !pezzi.some((pezzo) => p.toLowerCase().includes(pezzo)),
  }
}

/**
 * L'elenco consigliato: lunghezza, maiuscole e minuscole, un numero, un
 * carattere speciale, niente pezzi dell'indirizzo email. Senza `email` l'ultima
 * regola non c'è: per esempio quando si arriva da un link.
 */
export function requisitiConsigliati(email = "", minimo = 12): RequisitoPassword[] {
  return [
    lunghezzaMinima(minimo),
    MAIUSCOLE_E_MINUSCOLE,
    ALMENO_UN_NUMERO,
    ALMENO_UN_SIMBOLO,
    ...(email ? [senzaEmail(email)] : []),
  ]
}

export function statoRequisito(requisito: RequisitoPassword, password: string): StatoRequisito {
  if (!password) return "da-fare"
  if (requisito.stato) return requisito.stato
  return requisito.prova!(password) ? "fatto" : "da-fare"
}

/**
 * Gli errori da mostrare all'invio, o un oggetto vuoto se la password va bene.
 * Le chiavi sono quelle di `NuovaPassword`.
 */
export function erroriNuovaPassword(
  password: string,
  ripeti: string,
  requisiti: RequisitoPassword[],
): { errorePassword?: string; erroreRipeti?: string } {
  const errori: { errorePassword?: string; erroreRipeti?: string } = {}
  const stati = requisiti.map((r) => ({ ...r, stato: statoRequisito(r, password) }))
  const mancanti = stati.filter((r) => r.stato === "da-fare" || r.stato === "fallito")
  if (!password) errori.errorePassword = "Scegli una password."
  else if (mancanti.length === 1) {
    const [primo, ...resto] = mancanti[0].testo
    errori.errorePassword =
      mancanti[0].rifiuto ?? `Manca una cosa: ${primo.toLowerCase()}${resto.join("")}.`
  } else if (mancanti.length > 1)
    errori.errorePassword = `Mancano ${mancanti.length} requisiti: li trovi segnati qui sopra.`
  else if (stati.some((r) => r.stato === "in-corso"))
    errori.errorePassword = "Aspetta la fine del controllo, poi riprova."
  if (!ripeti) errori.erroreRipeti = "Ripeti la password."
  else if (password !== ripeti) errori.erroreRipeti = "Le due password non coincidono."
  return errori
}

/**
 * La robustezza, da 0 (troppo debole) a 3 (forte), o -1 senza password: quanto
 * è lunga e quanti tipi di carattere usa. È un suggerimento a chi scrive e non
 * decide niente. Finché manca un requisito non supera «debole»: la barra non
 * promette ciò che l'invio rifiuta.
 */
export function robustezzaPassword(
  password: string,
  requisiti: RequisitoPassword[],
): -1 | 0 | 1 | 2 | 3 {
  if (!password) return -1
  const stati = requisiti.map((r) => statoRequisito(r, password))
  if (new Set(password).size < 4 || stati.includes("fallito")) return 0
  const alfabeto =
    (MINUSCOLA.test(password) ? 26 : 0) +
    (MAIUSCOLA.test(password) ? 26 : 0) +
    (CIFRA.test(password) ? 10 : 0) +
    (SIMBOLO.test(password) ? 33 : 0)
  const bit = password.length * Math.log2(Math.max(alfabeto, 2))
  const livello = bit >= 80 ? 3 : bit >= 60 ? 2 : bit >= 36 ? 1 : 0
  return stati.includes("da-fare") && livello > 1 ? 1 : livello
}
