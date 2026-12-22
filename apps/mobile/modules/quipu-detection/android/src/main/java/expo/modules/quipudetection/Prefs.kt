package expo.modules.quipudetection

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject

/** A movement read from a bank's notice, kept until the person saves it or lets it go. */
internal data class Detection(
  val id: String,
  val movement: Movement,
  /** The bank app's package. */
  val bank: String,
  /** When the bank posted it, in ms. Quipu saves it with this day. */
  val at: Long,
)

internal object Prefs {
  private const val FILE = "quipu-detection"
  private const val BANKS = "banks"
  private const val DETECTIONS = "detections"
  private const val LAST_READ = "lastRead"
  private const val PAUSED = "paused"
  // Older ones drop out: a notice nobody opened is not kept forever.
  private const val KEEP = 20

  fun saveBanks(context: Context, ids: Collection<String>) {
    // apply() vuelve al tiro y escribe en segundo plano. commit() trabaría el hilo de la UI.
    prefs(context).edit().putStringSet(BANKS, Banks.keep(ids)).apply()
  }

  // El servicio lo lee en cada aviso. Tras la primera carga, SharedPreferences ya está en memoria.
  fun readBanks(context: Context): Set<String> {
    val stored = prefs(context).getStringSet(BANKS, emptySet()) ?: emptySet()
    return Banks.keep(stored)
  }

  /** When the last bank notice the service read was posted, in ms. Null until it first connects. */
  fun lastRead(context: Context): Long? =
    prefs(context).getLong(LAST_READ, 0).takeIf { it > 0 }

  fun saveLastRead(context: Context, at: Long) {
    if (at > (lastRead(context) ?: 0)) prefs(context).edit().putLong(LAST_READ, at).apply()
  }

  /** With no one in Quipu, the service notes nothing. The chosen banks and what it had noted stay. */
  fun savePaused(context: Context, paused: Boolean) {
    prefs(context).edit().putBoolean(PAUSED, paused).apply()
  }

  fun isPaused(context: Context): Boolean = prefs(context).getBoolean(PAUSED, false)

  /** The account was deleted. Without chosen banks, the service reads nothing either. */
  @Synchronized
  fun clear(context: Context) {
    prefs(context).edit().clear().apply()
  }

  // The service adds while the app reads or forgets: one at a time.
  @Synchronized
  fun saveDetection(context: Context, detection: Detection) {
    writeDetections(context, (readDetections(context) + detection).takeLast(KEEP))
  }

  @Synchronized
  fun detection(context: Context, id: String): Detection? =
    readDetections(context).firstOrNull { it.id == id }

  @Synchronized
  fun forgetDetection(context: Context, id: String) {
    writeDetections(context, readDetections(context).filter { it.id != id })
  }

  private fun readDetections(context: Context): List<Detection> {
    val raw = prefs(context).getString(DETECTIONS, null) ?: return emptyList()
    val array = JSONArray(raw)
    return (0 until array.length()).map { index ->
      val item = array.getJSONObject(index)
      Detection(
        id = item.getString("id"),
        movement = Movement(
          cents = item.getInt("cents"),
          merchant = item.optString("merchant").takeIf { item.has("merchant") },
          kind = Kind.valueOf(item.getString("kind")),
        ),
        bank = item.getString("bank"),
        at = item.getLong("at"),
      )
    }
  }

  private fun writeDetections(context: Context, detections: List<Detection>) {
    val array = JSONArray()
    for (detection in detections) {
      val item = JSONObject()
        .put("id", detection.id)
        .put("cents", detection.movement.cents)
        .put("kind", detection.movement.kind.name)
        .put("bank", detection.bank)
        .put("at", detection.at)
      detection.movement.merchant?.let { item.put("merchant", it) }
      array.put(item)
    }
    prefs(context).edit().putString(DETECTIONS, array.toString()).apply()
  }

  private fun prefs(context: Context) =
    context.getSharedPreferences(FILE, Context.MODE_PRIVATE)
}
