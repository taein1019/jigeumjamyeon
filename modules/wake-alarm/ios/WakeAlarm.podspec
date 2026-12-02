Pod::Spec.new do |s|
  s.name           = 'WakeAlarm'
  s.version        = '1.0.0'
  s.summary        = '지금 자면: 기상 알람 (iOS AlarmKit)'
  s.description    = 'Schedules a one-shot wake-up alarm with AlarmKit on iOS 26+.'
  s.license        = 'UNLICENSED'
  s.author         = 'Taein Company'
  s.homepage       = 'https://example.invalid/jigeumjamyeon'
  s.platforms      = {
    :ios => '16.4'
  }
  s.swift_version  = '5.9'
  s.source         = { git: '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'

  # AlarmKit은 iOS 26부터 있으므로 약하게 연결해, 그보다 낮은 iOS에서도 앱이 실행되게 한다.
  s.weak_frameworks = 'AlarmKit'

  s.source_files = "**/*.{h,m,swift}"
  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
    'SWIFT_COMPILATION_MODE' => 'wholemodule'
  }
end
