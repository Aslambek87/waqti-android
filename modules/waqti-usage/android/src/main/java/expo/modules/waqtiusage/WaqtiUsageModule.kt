package expo.modules.waqtiusage

import android.app.AppOpsManager
import android.app.usage.UsageEvents
import android.app.usage.UsageStatsManager
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.drawable.BitmapDrawable
import android.graphics.drawable.Drawable
import android.os.Process
import android.provider.Settings
import android.util.Base64
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.ByteArrayOutputStream
import java.util.Calendar

class WaqtiUsageModule : Module() {
  private val context: Context get() = requireNotNull(appContext.reactContext)

  private fun drawableToDataUri(drawable: Drawable): String? = try {
    val bitmap = if (drawable is BitmapDrawable && drawable.bitmap != null) drawable.bitmap else {
      val width = drawable.intrinsicWidth.coerceAtLeast(1).coerceAtMost(144)
      val height = drawable.intrinsicHeight.coerceAtLeast(1).coerceAtMost(144)
      Bitmap.createBitmap(width, height, Bitmap.Config.ARGB_8888).also { bitmap ->
        val canvas = Canvas(bitmap)
        drawable.setBounds(0, 0, canvas.width, canvas.height)
        drawable.draw(canvas)
      }
    }
    val stream = ByteArrayOutputStream()
    bitmap.compress(Bitmap.CompressFormat.PNG, 85, stream)
    "data:image/png;base64," + Base64.encodeToString(stream.toByteArray(), Base64.NO_WRAP)
  } catch (_: Exception) {
    null
  }

  private fun calculateForegroundUsage(start: Long, end: Long): List<Map<String, Any>> {
    if (end <= start) return emptyList()

    val manager = context.getSystemService(Context.USAGE_STATS_SERVICE) as UsageStatsManager
    // On Android 11+ the framework can return no event stream while the user is
    // still locked. Treat that situation as "no data yet" rather than crashing.
    val events = manager.queryEvents(start, end) ?: return emptyList()
    val event = UsageEvents.Event()
    val foregroundStarts = mutableMapOf<String, Long>()
    val totals = mutableMapOf<String, Long>()

    while (events.hasNextEvent()) {
      events.getNextEvent(event)
      val pkg = event.packageName ?: continue
      val timestamp = event.timeStamp.coerceIn(start, end)

      when (event.eventType) {
        UsageEvents.Event.ACTIVITY_RESUMED -> {
          // Keep the earliest unmatched resume so duplicate RESUMED events cannot
          // silently discard already elapsed foreground time.
          foregroundStarts.putIfAbsent(pkg, timestamp)
        }
        UsageEvents.Event.ACTIVITY_PAUSED,
        UsageEvents.Event.ACTIVITY_STOPPED -> {
          val began = foregroundStarts.remove(pkg) ?: continue
          totals[pkg] = (totals[pkg] ?: 0L) + (timestamp - began).coerceAtLeast(0L)
        }
      }
    }

    foregroundStarts.forEach { (pkg, began) ->
      totals[pkg] = (totals[pkg] ?: 0L) + (end - began).coerceAtLeast(0L)
    }

    return totals
      .filterValues { it > 0L }
      .map { (pkg, ms) -> mapOf("packageName" to pkg, "totalTimeMs" to ms.toDouble()) }
      .sortedByDescending { it["totalTimeMs"] as Double }
  }

  private fun dailyUsage(start: Long, end: Long): List<Map<String, Any>> {
    if (end <= start) return emptyList()

    val result = mutableListOf<Map<String, Any>>()
    val cursor = Calendar.getInstance().apply {
      timeInMillis = start
      set(Calendar.HOUR_OF_DAY, 0)
      set(Calendar.MINUTE, 0)
      set(Calendar.SECOND, 0)
      set(Calendar.MILLISECOND, 0)
    }

    while (cursor.timeInMillis < end) {
      val dayStart = maxOf(start, cursor.timeInMillis)
      cursor.add(Calendar.DAY_OF_YEAR, 1)
      val dayEnd = minOf(end, cursor.timeInMillis)
      if (dayEnd <= dayStart) continue

      val apps = calculateForegroundUsage(dayStart, dayEnd)
      val total = apps.sumOf { it["totalTimeMs"] as Double }
      result.add(
        mapOf(
          "startTimeMs" to dayStart.toDouble(),
          "endTimeMs" to dayEnd.toDouble(),
          "totalTimeMs" to total,
          "apps" to apps
        )
      )
    }
    return result
  }

  override fun definition() = ModuleDefinition {
    Name("WaqtiUsage")

    Function("hasUsageAccess") {
      val appOps = context.getSystemService(Context.APP_OPS_SERVICE) as AppOpsManager
      appOps.checkOpNoThrow(
        AppOpsManager.OPSTR_GET_USAGE_STATS,
        Process.myUid(),
        context.packageName
      ) == AppOpsManager.MODE_ALLOWED
    }

    Function("openUsageAccessSettings") {
      context.startActivity(
        Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS).apply {
          addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
      )
    }

    AsyncFunction("getInstalledApps") {
      val pm = context.packageManager
      val launcherIntent = Intent(Intent.ACTION_MAIN).apply {
        addCategory(Intent.CATEGORY_LAUNCHER)
      }
      pm.queryIntentActivities(launcherIntent, 0)
        .map { info ->
          mapOf(
            "packageName" to info.activityInfo.packageName,
            "label" to info.loadLabel(pm).toString(),
            "icon" to drawableToDataUri(info.loadIcon(pm))
          )
        }
        .distinctBy { it["packageName"] }
        .sortedBy { (it["label"] ?: "").toString().lowercase() }
    }

    AsyncFunction("getUsageStats") { startTimeMs: Double, endTimeMs: Double ->
      calculateForegroundUsage(startTimeMs.toLong(), endTimeMs.toLong())
    }

    AsyncFunction("getDailyUsageStats") { startTimeMs: Double, endTimeMs: Double ->
      dailyUsage(startTimeMs.toLong(), endTimeMs.toLong())
    }
  }
}
