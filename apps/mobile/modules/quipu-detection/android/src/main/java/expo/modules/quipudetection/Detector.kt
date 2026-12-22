package expo.modules.quipudetection

import java.text.Normalizer

internal enum class Kind { EXPENSE, INCOME }

internal data class Movement(
  val cents: Int,
  val merchant: String?,
  val kind: Kind,
)

internal object Detector {
  private const val MAX_CHARS = 2_000

  // Una sola lista. Se busca en el texto en minúsculas y sin tildes.
  // Yape y Plin le avisan a quien recibe: en este teléfono son ingresos.
  private val WORDS = listOf(
    "te ha plineado" to Kind.INCOME,
    // Interbank: «Juan Pérez te plineó S/1.00».
    "te plineo" to Kind.INCOME,
    "te envio" to Kind.INCOME,
    "consumo" to Kind.EXPENSE,
    "pagaste" to Kind.EXPENSE,
    // Yape, al pagar en una web: «¡Yapeo aprobado! Tu pago en PAYU*TIENDA por S/99.0 fue exitoso».
    "yapeo aprobado" to Kind.EXPENSE,
  )

  // Primero los miles (5,000). Si no, "40,50" se leería como 40 y sobraría la coma.
  private const val NUMBER = "(\\d{1,3}(?:,\\d{3})+(?:\\.\\d{1,2})?|\\d+(?:\\.\\d{1,2})?)"
  // «S/ 20.00» o «PEN20.00».
  private val AMOUNT = Regex("(?i)(?<![A-Za-z])(?:S/\\.?|PEN)[\\s\\u00A0]*$NUMBER")
  // «20 soles», en compras en línea. Con céntimos aparte no se lee: saldría un monto incompleto.
  private val AMOUNT_IN_WORDS = Regex(
    "(?i)(?<![\\d.,])$NUMBER[\\s\\u00A0]*sol(?:es)?(?![A-Za-z])(?!\\s+(?:y|con)\\s+\\d+\\s+c[eé]ntimo)",
  )
  private val THOUSANDS = Regex("^\\d{1,3}(?:,\\d{3})+(?:\\.\\d{1,2})?\$")
  private val PLAIN = Regex("^\\d+(?:\\.\\d{1,2})?\$")
  private val DOUBTFUL_COMMA = Regex("^,\\d")
  // "Saldo disponible: S/ 1,250.00" es el saldo de la cuenta, no el monto del movimiento.
  private val BALANCE = Regex("(?i)saldo\\D{0,20}\$")
  private val MERCHANT = Regex("(?i)\\ben\\s+(.+?)(?=\\s+con\\s|\\s+por\\s|[\\n;]|[.!?](?:\\s|\$)|\$)")
  // Ahí el comercio va justo antes del monto.
  private val MERCHANT_BEFORE = Regex("(?i)\\bpago\\s+en\\s+(.+?)\\s+por\\s*\$")
  // Quien te yapeó o te plineó, al inicio de su línea: «Yape! Juan Pérez te envió un pago…».
  private val PAYER = Regex("(?im)^(?:yape!\\s*)?(.+?)\\s+te\\s+(?:envi[oó]|ha\\s+plineado|pline[oó])")
  // Una promo puede decir «consumo» y traer un monto. Un aviso de un movimiento no dice esto.
  private val PROMO = listOf("acumula", "participa", "sorteo", "promocion")

  fun detect(raw: String): Movement? {
    val text = if (raw.length > MAX_CHARS) raw.substring(0, MAX_CHARS) else raw
    val normalized = normalize(text)
    if (PROMO.any { normalized.contains(it) }) return null
    val kind = kindOf(normalized) ?: return null
    val cents = centsOf(text) ?: return null
    val who = if (kind == Kind.INCOME) payerOf(text) else merchantOf(text)
    return Movement(cents, who, kind)
  }

  private fun kindOf(normalized: String): Kind? {
    val kinds = WORDS.filter { (word, _) -> normalized.contains(word) }.map { it.second }.toSet()
    return if (kinds.size == 1) kinds.first() else null
  }

  // Si el aviso trae «S/», manda ese monto: «S/ 20.00 en Tambo 2 Sol de Oro» no son dos.
  private fun amountsIn(text: String): List<MatchResult> {
    fun find(amount: Regex) = amount.findAll(text)
      .filterNot { BALANCE.containsMatchIn(text.substring(0, it.range.first)) }
      .toList()
    return find(AMOUNT).ifEmpty { find(AMOUNT_IN_WORDS) }
  }

  private fun centsOf(text: String): Int? {
    var found: Int? = null
    for (match in amountsIn(text)) {
      val token = match.groupValues[1]
      // "S/ 40,50" no es miles. "S/ 40.00, en Wong" sí: la coma no va seguida de un dígito.
      val after = text.substring(match.range.last + 1)
      if (',' !in token && DOUBTFUL_COMMA.containsMatchIn(after)) return null
      val cents = toCents(token) ?: return null
      if (found != null && cents != found) return null
      found = cents
    }
    return found
  }

  private fun toCents(token: String): Int? {
    val grouped = ',' in token
    if (grouped && !THOUSANDS.matches(token)) return null
    if (!grouped && !PLAIN.matches(token)) return null
    val plain = token.replace(",", "")
    val dot = plain.indexOf('.')
    val whole = if (dot >= 0) plain.substring(0, dot) else plain
    val fractionDigits = if (dot >= 0) plain.substring(dot + 1) else ""
    val soles = whole.toLongOrNull() ?: return null
    val fraction = when (fractionDigits.length) {
      0 -> 0
      1 -> fractionDigits.toInt() * 10
      2 -> fractionDigits.toInt()
      else -> return null
    }
    val cents = soles * 100 + fraction
    if (cents <= 0 || cents > Int.MAX_VALUE) return null
    return cents.toInt()
  }

  private fun merchantOf(text: String): String? {
    val amount = amountsIn(text).firstOrNull() ?: return null
    val rest = text.substring(amount.range.last + 1)
    val match = MERCHANT_BEFORE.find(text.substring(0, amount.range.first)) ?: MERCHANT.find(rest)
    val raw = match?.groupValues?.get(1)?.trim() ?: return null
    val name = raw.trimEnd('.', ',', ';', ':', '!', '?').trim()
    if (name.isEmpty()) return null
    return name.take(80)
  }

  private fun payerOf(text: String): String? {
    val name = PAYER.find(text)?.groupValues?.get(1)?.trim() ?: return null
    return name.takeIf { it.isNotEmpty() }?.take(80)
  }

  private fun normalize(text: String): String {
    val stripped = Normalizer.normalize(text, Normalizer.Form.NFD).replace(Regex("\\p{M}+"), "")
    return stripped.lowercase().replace(Regex("\\s+"), " ").trim()
  }
}
