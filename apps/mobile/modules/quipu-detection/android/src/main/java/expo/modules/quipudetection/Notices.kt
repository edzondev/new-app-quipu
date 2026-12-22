package expo.modules.quipudetection

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.util.Log
import java.util.Locale

private const val TAG = "QuipuDetection"
private const val CHANNEL = "quipu"

internal object Notices {
  /** «Detectamos un posible gasto». Touching it opens the sheet to confirm: it never saves. */
  fun detected(context: Context, detection: Detection) {
    val request = detection.id.hashCode()
    // Sin permiso de notificaciones (Android 13+), notify() no hace nada y no falla.
    try {
      val manager = context.getSystemService(NotificationManager::class.java) ?: return
      if (Build.VERSION.SDK_INT >= 26) {
        manager.createNotificationChannel(
          NotificationChannel(CHANNEL, "Quipu", NotificationManager.IMPORTANCE_DEFAULT),
        )
      }
      val notification = base(context)
        .setContentTitle(noticeTitle(detection.movement.kind))
        .setContentText(noticeBody(detection.movement, Banks.name(detection.bank)))
        .setContentIntent(openIntent(context, detection.id, request))
        .setAutoCancel(true)
        // En la pantalla de bloqueo se ve la versión pública, sin el monto.
        .setVisibility(Notification.VISIBILITY_PRIVATE)
        .setPublicVersion(base(context).setContentTitle("Quipu detectó un movimiento").build())
        .build()
      manager.notify(request, notification)
    } catch (e: Exception) {
      logFail("notify", e)
    }
  }

  /** Takes down Quipu's own notices, never the bank's. */
  fun clear(context: Context) {
    context.getSystemService(NotificationManager::class.java)?.cancelAll()
  }
}

internal fun noticeTitle(kind: Kind): String =
  if (kind == Kind.INCOME) "Detectamos un posible ingreso" else "Detectamos un posible gasto"

/** «S/ 40.00 en VM*ELECTROVIBE · Interbank» or «S/ 15.00 de Juan Pérez · Yape». */
internal fun noticeBody(movement: Movement, bank: String): String {
  val amount = String.format(Locale.US, "S/ %,d.%02d", movement.cents / 100, movement.cents % 100)
  val who = movement.merchant?.trim().orEmpty()
  if (who.isEmpty()) return "$amount · $bank"
  val joint = if (movement.kind == Kind.INCOME) "de" else "en"
  return "$amount $joint $who · $bank"
}

private fun base(context: Context): Notification.Builder {
  val icon = context.applicationInfo.icon.let { if (it != 0) it else android.R.drawable.ic_dialog_info }
  val builder = if (Build.VERSION.SDK_INT >= 26) {
    Notification.Builder(context, CHANNEL)
  } else {
    @Suppress("DEPRECATION")
    Notification.Builder(context).setPriority(Notification.PRIORITY_DEFAULT)
  }
  return builder.setSmallIcon(icon)
}

/**
 * quipu://?detectado=<id>. The link carries only an id the app stored: a link from anywhere else
 * cannot fill the sheet with an amount.
 */
private fun openIntent(context: Context, id: String, request: Int): PendingIntent {
  val uri = Uri.parse("quipu://?detectado=${Uri.encode(id)}")
  // setPackage: solo Quipu puede abrir este enlace.
  val intent = Intent(Intent.ACTION_VIEW, uri)
    .setPackage(context.packageName)
    .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP)
  return PendingIntent.getActivity(
    context,
    request,
    intent,
    PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
  )
}

internal fun logFail(where: String, error: Exception) {
  // Solo la clase: el mensaje puede traer el texto del aviso.
  Log.w(TAG, "$where failed: ${error.javaClass.simpleName}")
}
