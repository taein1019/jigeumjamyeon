import { Platform, Pressable, Switch } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';

import { selectionHaptic } from './haptics';

export interface ToggleProps {
  value: boolean;
  onValueChange: (next: boolean) => void;
  /** 스위치만 단독으로 쓰므로 무엇을 켜고 끄는지 반드시 알려준다. 예: "씻기 포함" */
  accessibilityLabel: string;
  disabled?: boolean;
  testID?: string;
}

/**
 * 시스템 스위치에 토큰 색만 입힌다 (조작감·스크린리더는 OS 기본 그대로).
 * 스위치 자체는 31pt라, 둘레를 눌러도 바뀌도록 44pt 이상으로 감싼다.
 */
export function Toggle({ value, onValueChange, accessibilityLabel, disabled, testID }: ToggleProps) {
  const t = useTheme();
  const change = (next: boolean) => {
    selectionHaptic();
    onValueChange(next);
  };
  return (
    <Pressable
      accessible={false}
      disabled={disabled}
      onPress={() => change(!value)}
      style={{
        minWidth: t.size.toggleTouchWidth,
        minHeight: t.size.minTouch,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Switch
        testID={testID}
        value={value}
        disabled={disabled}
        accessibilityLabel={accessibilityLabel}
        onValueChange={change}
        // 꺼진 상태도 카드 배경과 3:1 이상 구분되도록 muted 사용
        trackColor={{ false: t.color.muted, true: t.color.accent }}
        ios_backgroundColor={t.color.muted}
        thumbColor={Platform.OS === 'android' ? t.color.surface : undefined}
      />
    </Pressable>
  );
}
