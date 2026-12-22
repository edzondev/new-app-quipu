package expo.modules.quipudetection

import android.app.Notification
import android.os.Bundle
import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification
import java.util.UUID

class BankListenerService : NotificationListenerService() {
  private val recent = Recent()

  override fun onNotificationPosted(sbn: StatusBarNotification?) {
    try {
      if (sbn == null) return
      posted(sbn)
    } catch (e: Exception) {
      logFail("posted", e)
    }
  }

  // Android puede cortar el servicio y lo reconecta solo, pero no repite lo que llegó en medio: se lee
  // de la bandeja. La primera vez no hay nada perdido, solo avisos de antes de dar el acceso.
  override fun onListenerConnected() {
    try {
      val since = Prefs.lastRead(this) ?: return Prefs.saveLastRead(this, System.currentTimeMillis())
      activeNotifications.filter { it.postTime > since }.sortedBy { it.postTime }.forEach(::onNotificationPosted)
    } catch (e: Exception) {
      logFail("connected", e)
    }
  }

  private fun posted(sbn: StatusBarNotification) {
    val pkg = sbn.packageName ?: return
    if (pkg == packageName || !Banks.contains(pkg) || pkg !in Prefs.readBanks(this)) return
    Prefs.saveLastRead(this, sbn.postTime)
    // Nadie ha entrado a Quipu. Ya cuenta como leído: tampoco se recupera cuando la persona vuelve.
    if (Prefs.isPaused(this)) return
    val notification = sbn.notification ?: return
    if (notification.flags and Notification.FLAG_GROUP_SUMMARY != 0) return
    val text = readText(notification.extras) ?: return
    val movement = Detector.detect(text) ?: return
    val key = sbn.key ?: "$pkg:${sbn.id}"
    if (recent.duplicate(key, movement.cents, movement.merchant, sbn.postTime)) return
    val detection = Detection(UUID.randomUUID().toString(), movement, pkg, sbn.postTime)
    Prefs.saveDetection(this, detection)
    Notices.detected(this, detection)
  }

  private fun readText(extras: Bundle?): String? {
    if (extras == null) return null
    val parts = listOf(
      Notification.EXTRA_TITLE,
      Notification.EXTRA_TEXT,
      Notification.EXTRA_SUB_TEXT,
      Notification.EXTRA_BIG_TEXT,
    ).mapNotNull { key -> readExtra(extras, key) }
    if (parts.isEmpty()) return null
    return parts.joinToString("\n")
  }

  private fun readExtra(extras: Bundle, key: String): String? =
    extras.getCharSequence(key)?.toString()?.trim()?.take(500)?.takeIf { it.isNotEmpty() }
}
