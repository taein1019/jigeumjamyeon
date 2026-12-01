import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { AccessibilityInfo, View } from 'react-native';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/theme/ThemeProvider';

import { AppText } from './AppText';

type ShowToast = (message: string) => void;

const ToastContext = createContext<ShowToast>(() => {});

/** 화면 아래쪽에 잠깐 떴다 사라지는 안내. 스크린리더에는 바로 읽어준다. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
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
          bottom: insets.bottom + t.size.buttonHeight + t.space.xl,
          alignItems: 'center',
        }}
      >
        {toast ? (
          <Animated.View
            key={toast.id}
            entering={FadeInDown}
            exiting={FadeOutDown}
            testID="toast"
            importantForAccessibility="no-hide-descendants"
            style={{
              backgroundColor: t.color.surface2,
              borderRadius: t.radius.button,
              borderWidth: t.stroke.hairline,
              borderColor: t.color.line,
              paddingHorizontal: t.space.lg,
              paddingVertical: t.space.md,
            }}
          >
            <AppText variant="label" align="center">
              {toast.message}
            </AppText>
          </Animated.View>
        ) : null}
      </View>
    </ToastContext.Provider>
  );
}

export function useToast(): ShowToast {
  return useContext(ToastContext);
}
