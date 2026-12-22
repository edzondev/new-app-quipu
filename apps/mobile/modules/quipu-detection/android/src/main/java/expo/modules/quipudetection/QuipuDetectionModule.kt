package expo.modules.quipudetection

import android.app.NotificationManager
import android.content.ActivityNotFoundException
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import android.provider.Settings
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class QuipuDetectionModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("QuipuDetection")

    Function("isAccessEnabled") { accessEnabled(context()) }

    Function("openAccessSettings") { openAccess(context()) }

    AsyncFunction("getBanks") {
      val context = context()
      val chosen = Prefs.readBanks(context)
      val pm = context.packageManager
      Banks.all.map { bank ->
        mapOf(
          "name" to bank.name,
          "packageName" to bank.packageId,
          "installed" to installed(pm, bank.packageId),
          "chosen" to chosen.contains(bank.packageId),
        )
      }
    }

    AsyncFunction("setChosenBanks") { ids: List<String> -> Prefs.saveBanks(context(), ids) }

    AsyncFunction("getDetection") { id: String ->
      val detection = Prefs.detection(context(), id) ?: return@AsyncFunction null
      mapOf(
        "kind" to if (detection.movement.kind == Kind.INCOME) "income" else "expense",
        "cents" to detection.movement.cents,
        "merchant" to detection.movement.merchant,
        "bank" to Banks.name(detection.bank),
        "packageName" to detection.bank,
        "at" to detection.at.toDouble(),
      )
    }

    AsyncFunction("forgetDetection") { id: String -> Prefs.forgetDetection(context(), id) }

    AsyncFunction("setPaused") { paused: Boolean -> Prefs.savePaused(context(), paused) }

    AsyncFunction("forgetEverything") {
      Prefs.clear(context())
      Notices.clear(context())
    }
  }

  private fun context(): Context =
    appContext.reactContext?.applicationContext ?: throw Exceptions.ReactContextLost()
}

private fun installed(pm: PackageManager, packageId: String): Boolean {
  return try {
    if (Build.VERSION.SDK_INT >= 33) {
      pm.getPackageInfo(packageId, PackageManager.PackageInfoFlags.of(0))
    } else {
      @Suppress("DEPRECATION")
      pm.getPackageInfo(packageId, 0)
    }
    true
  } catch (_: PackageManager.NameNotFoundException) {
    false
  }
}

private fun listener(context: Context) = ComponentName(context, BankListenerService::class.java)

private fun accessEnabled(context: Context): Boolean {
  if (Build.VERSION.SDK_INT >= 27) {
    val manager = context.getSystemService(NotificationManager::class.java) ?: return false
    return manager.isNotificationListenerAccessGranted(listener(context))
  }
  // Settings.Secure.ENABLED_NOTIFICATION_LISTENERS es @hide: no existe en el SDK público.
  val flat = Settings.Secure.getString(context.contentResolver, "enabled_notification_listeners")
    ?: return false
  return flat.split(':').any { it.substringBefore('/') == context.packageName }
}

/** Quipu's own switch on Android 11+; the list of apps before, or if a phone lacks that screen. */
private fun openAccess(context: Context) {
  if (Build.VERSION.SDK_INT >= 30) {
    val detail = Intent(Settings.ACTION_NOTIFICATION_LISTENER_DETAIL_SETTINGS)
      .putExtra(Settings.EXTRA_NOTIFICATION_LISTENER_COMPONENT_NAME, listener(context).flattenToString())
    if (start(context, detail)) return
  }
  start(context, Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS))
}

private fun start(context: Context, intent: Intent): Boolean {
  return try {
    context.startActivity(intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
    true
  } catch (e: ActivityNotFoundException) {
    logFail("settings", e)
    false
  }
}
