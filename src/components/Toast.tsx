import { Check } from 'lucide-react-native';
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { AccessibilityInfo, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, FadeOut, FadeOutDown, useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/theme/ThemeProvider';

import { AppText } from './AppText';
import { Icon } from './Icon';

type ShowToast = (message: string) => void;

const ToastContext = createContext<ShowToast>(() => {});

/**
 * 주 버튼 위 16pt에 잠깐(2.5초) 떴다 사라지는 안내. 스크린리더에는 같은 문장을 바로 읽어준다.
 * 동작 줄이기가 켜져 있으면 미끄러지지 않고 페이드만.
 */
export function ToastProvider({ children }: { children: ReactNode }) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  const [toast, setToast] = useState<{ id: number; message: string } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const show = useCallback<ShowToast>(
    (message) => {
      clearTimeout(timer.current);
      setToast({ id: Date.now(), message });
      AccessibilityInfo.announceForAccessibility(message);
      timer.current = setTimeout(() => setToast(null), t.motion.toastMs);
    },
    [t.motion.toastMs],
  );

  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <ToastContext.Provider value={show}>
      {children}
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          left: t.space.lg,
          right: t.space.lg,
          // 하단 고정 주 버튼(여백 16 + 높이 56) 위로 16
          bottom: insets.bottom + t.space.lg + t.size.buttonHeight + t.space.lg,
          alignItems: 'center',
        }}
      >
        {toast ? (
          <Animated.View
            key={toast.id}
            entering={reduceMotion ? FadeIn : FadeInDown}
            exiting={reduceMotion ? FadeOut : FadeOutDown}
            testID="toast"
            importantForAccessibility="no-hide-descendants"
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: t.space.sm,
              backgroundColor: t.color.surface,
              borderRadius: t.radius.button,
              borderWidth: t.stroke.hairline,
              borderColor: t.color.line,
              paddingHorizontal: t.space.lg,
              paddingVertical: t.space.md,
            }}
          >
            <Icon icon={Check} tone="good" size="small" />
            <AppText variant="label">{toast.message}</AppText>
          </Animated.View>
        ) : null}
      </View>
    </ToastContext.Provider>
  );
}

export function useToast(): ShowToast {
  return useContext(ToastContext);
}
