import { Switch } from 'react-native';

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

/** 시스템 스위치에 토큰 색만 입힌다 (접근성·조작감은 OS 기본 그대로). */
export function Toggle({ value, onValueChange, accessibilityLabel, disabled, testID }: ToggleProps) {
  const t = useTheme();
  return (
    <Switch
      testID={testID}
      value={value}
      disabled={disabled}
      accessibilityLabel={accessibilityLabel}
      onValueChange={(next) => {
        selectionHaptic();
        onValueChange(next);
      }}
      trackColor={{ false: t.color.line, true: t.color.accent }}
      ios_backgroundColor={t.color.line}
      thumbColor={t.color.text}
    />
  );
}
