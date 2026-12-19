package expo.modules.quipudetection

internal data class Bank(
  val name: String,
  val packageId: String,
)

/** The Peru bank apps Quipu reads. Plin has no app: it comes inside BBVA, Interbank and Scotiabank. */
internal object Banks {
  val all: List<Bank> = listOf(
    Bank("BCP", "com.bcp.bank.bcp"),
    Bank("Yape", "com.bcp.innovacxion.yapeapp"),
    Bank("Interbank", "pe.com.interbank.mobilebanking"),
    Bank("Scotiabank", "pe.com.scotiabank.blpm.android.client"),
    Bank("BBVA", "com.bbva.nxt_peru"),
    Bank("Banco de la Nación", "pe.com.bn.app.bancodelanacion"),
    Bank("BanBif", "pe.com.banbif.pnappmobile"),
    Bank("Pichincha", "pe.pichincha.bm"),
    Bank("Caja Arequipa", "com.cmac.cajamovilaqp"),
  )

  fun contains(packageId: String): Boolean = all.any { it.packageId == packageId }

  fun name(packageId: String): String = all.firstOrNull { it.packageId == packageId }?.name ?: packageId

  /** Drops anything outside the catalog, including Billetera de Google. */
  fun keep(ids: Collection<String>): Set<String> =
    ids.map { it.trim() }.filter { contains(it) }.toSet()
}
