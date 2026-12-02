import { Platform, Pressable, Switch, View } from 'react-native';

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
 *
 * 터치는 둘레(Pressable) 하나만 받는다. 시스템 스위치까지 터치를 받으면 한 번 누를 때
 * 둘레와 스위치가 각각 값을 바꿔서, 되돌아가거나 글자와 스위치 모양이 어긋난다.
 * 스위치는 value를 그대로 보여주기만 하고, 스크린리더로 켜고 끌 때만 onValueChange가 온다.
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
      <View pointerEvents="none">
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
      </View>
    </Pressable>
  );
}
