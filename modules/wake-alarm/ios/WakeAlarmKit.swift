#if canImport(AlarmKit)
import ActivityKit
import AlarmKit
import Foundation
import SwiftUI

/// 알람 화면에 따로 넘길 데이터는 없다.
@available(iOS 26.0, *)
struct WakeAlarmMetadata: AlarmMetadata {}

/// AlarmKit 호출을 iOS 26 전용으로 모아 둔다.
@available(iOS 26.0, *)
enum WakeAlarmKit {
  /// 앱 강조색(달빛 노랑 #F5C46B)
  static let tint = Color(red: 0xF5 / 255.0, green: 0xC4 / 255.0, blue: 0x6B / 255.0)

  static func currentState() -> AlarmManager.AuthorizationState {
    AlarmManager.shared.authorizationState
  }

  static func requestAuthorization() async throws -> AlarmManager.AuthorizationState {
    try await AlarmManager.shared.requestAuthorization()
  }

  static func stateName(_ state: AlarmManager.AuthorizationState) -> String {
    switch state {
    case .authorized: return "authorized"
    case .denied: return "denied"
    case .notDetermined: return "notDetermined"
    @unknown default: return "notDetermined"
    }
  }

  static func schedule(at date: Date, title: String) async throws -> String {
    let id = UUID()
    // iOS 26.0 SDK에도 있는 stopButton 생성자를 쓴다 (이후 SDK에서는 경고만 난다).
    let stopButton = AlarmButton(
      text: LocalizedStringResource(stringLiteral: "끄기"),
      textColor: .white,
      systemImageName: "sun.max.fill"
    )
    let alert = AlarmPresentation.Alert(
      title: LocalizedStringResource(stringLiteral: title),
      stopButton: stopButton,
      secondaryButton: nil,
      secondaryButtonBehavior: nil
    )
    let attributes = AlarmAttributes<WakeAlarmMetadata>(
      presentation: AlarmPresentation(alert: alert),
      metadata: WakeAlarmMetadata(),
      tintColor: tint
    )
    let configuration = AlarmManager.AlarmConfiguration<WakeAlarmMetadata>(
      countdownDuration: nil,
      schedule: .fixed(date),
      attributes: attributes,
      stopIntent: nil,
      secondaryIntent: nil,
      sound: .default
    )
    _ = try await AlarmManager.shared.schedule(id: id, configuration: configuration)
    return id.uuidString
  }

  static func cancel(id: String) {
    guard let uuid = UUID(uuidString: id) else { return }
    try? AlarmManager.shared.cancel(id: uuid)
  }
}
#endif
