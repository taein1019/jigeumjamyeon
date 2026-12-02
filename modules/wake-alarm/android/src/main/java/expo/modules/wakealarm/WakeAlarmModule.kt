package expo.modules.wakealarm

import android.content.ActivityNotFoundException
import android.content.Intent
import android.provider.AlarmClock
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.functions.Queues
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class NoClockAppException :
  CodedException("E_NO_CLOCK_APP", "No app can handle ACTION_SET_ALARM", null)

class NoActivityException :
  CodedException("E_NO_ACTIVITY", "There is no current activity to start the clock app from", null)

/**
 * JS 이름 "WakeAlarm". 기본 시계 앱에 알람을 만든다 (AlarmClock.ACTION_SET_ALARM).
 * 알람이 확실히 울리고, 사용자가 익숙한 시계 앱에서 끌 수 있다.
 */
class WakeAlarmModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("WakeAlarm")

    Function("isAvailable") { true }

    AsyncFunction("setClockAlarm") { hour: Int, minute: Int, message: String ->
      val activity = appContext.currentActivity ?: throw NoActivityException()
      val intent = Intent(AlarmClock.ACTION_SET_ALARM).apply {
        putExtra(AlarmClock.EXTRA_HOUR, hour)
        putExtra(AlarmClock.EXTRA_MINUTES, minute)
        putExtra(AlarmClock.EXTRA_MESSAGE, message)
        putExtra(AlarmClock.EXTRA_SKIP_UI, true)
      }
      try {
        activity.startActivity(intent)
      } catch (e: ActivityNotFoundException) {
        throw NoClockAppException()
      }
    }.runOnQueue(Queues.MAIN)
  }
}
