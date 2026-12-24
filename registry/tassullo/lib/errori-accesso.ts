/**
 * `errori-accesso` — l'errore di Microsoft (MSAL) in una frase italiana.
 *
 * Era copiata in Studio, Officina e Anagrafe (proposta #291). Non importa
 * MSAL: legge nome, codice e messaggio dell'errore, qualunque ne sia la
 * versione. L'ordine delle prove conta: un errore di rete durante il login può
 * citare `redirect_uri` nell'indirizzo, quindi la rete viene prima della
 * configurazione. Ragionamento in `docs/DECISIONI.md` §121.
 */

function testoDi(errore: unknown): string {
  if (typeof errore === "string") return errore
  if (typeof errore !== "object" || errore === null) return ""
  const { name, errorCode, message, errorMessage } = errore as Record<string, unknown>
  return [name, errorCode, message, errorMessage].filter((p) => typeof p === "string").join(" ")
}

/**
 * Da un errore di MSAL, o dal testo «codice: descrizione» letto nell'indirizzo
 * di ritorno, al messaggio per chi sta entrando. Ciò che non riconosce diventa
 * una frase generica: il codice del provider non si mostra mai.
 */
export function messaggioErroreMicrosoft(errore: unknown): string {
  const testo = testoDi(errore).toLowerCase()
  if (/user_cancel|access_denied/.test(testo)) {
    return "Hai annullato l’accesso con Microsoft. Riprova quando vuoi."
  }
  if (/interaction_in_progress/.test(testo)) {
    return "C’è già un accesso con Microsoft in corso. Aspetta un momento o ricarica la pagina."
  }
  if (/interaction_required|login_required|consent_required/.test(testo)) {
    return "Microsoft chiede di accedere di nuovo. Riprova."
  }
  if (/network|timeout|timed_out|endpoints_resolution|failed to fetch/.test(testo)) {
    return "Non riesco a contattare Microsoft. Controlla la connessione e riprova."
  }
  if (/invalid_client|unauthorized_client|redirect_uri|invalid_request|aadsts/.test(testo)) {
    return "L’accesso con Microsoft non è configurato bene. Scrivi all’amministratore."
  }
  return "L’accesso con Microsoft non è andato a buon fine. Riprova; se succede ancora, scrivi all’amministratore."
}
