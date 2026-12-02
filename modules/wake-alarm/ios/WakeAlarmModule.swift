import ExpoModulesCore
import Foundation

/// JS 이름 "WakeAlarm". iOS 26 미만이거나 AlarmKit이 없는 SDK로 빌드하면 isAvailable() == false.
public class WakeAlarmModule: Module {
  public func definition() -> ModuleDefinition {
    Name("WakeAlarm")

    Function("isAvailable") { () -> Bool in
      #if canImport(AlarmKit)
      if #available(iOS 26.0, *) {
        return true
      }
      #endif
      return false
    }

    /// "authorized" | "denied" | "notDetermined" | "unavailable"
    Function("getAuthorizationState") { () -> String in
      #if canImport(AlarmKit)
      if #available(iOS 26.0, *) {
        return WakeAlarmKit.stateName(WakeAlarmKit.currentState())
      }
      #endif
      return "unavailable"
    }

    AsyncFunction("requestAuthorization") { () async throws -> String in
      #if canImport(AlarmKit)
      if #available(iOS 26.0, *) {
        return WakeAlarmKit.stateName(try await WakeAlarmKit.requestAuthorization())
      }
      #endif
      return "unavailable"
    }

    /// 지정한 시각(밀리초 타임스탬프)에 한 번 울리는 알람. 알람 ID(UUID 문자열)를 돌려준다.
    AsyncFunction("schedule") { (timestampMs: Double, title: String) async throws -> String in
      #if canImport(AlarmKit)
      if #available(iOS 26.0, *) {
        let date = Date(timeIntervalSince1970: timestampMs / 1000)
        return try await WakeAlarmKit.schedule(at: date, title: title)
      }
      #endif
      throw AlarmKitUnavailableException()
    }

    /// 앱이 만든 알람 취소. 이미 울렸거나 없는 ID면 아무 일도 하지 않는다.
    AsyncFunction("cancel") { (id: String) in
      #if canImport(AlarmKit)
      if #available(iOS 26.0, *) {
        WakeAlarmKit.cancel(id: id)
      }
      #endif
    }
  }
}

internal final class AlarmKitUnavailableException: Exception {
  override var reason: String {
    "AlarmKit is not available on this iOS version"
  }
}
