import { useState } from 'react';
import { TextInput } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';
import type { TextVariant } from '@/theme/typography';

export interface TextFieldProps {
  value: string;
  /** 입력을 마쳤을 때(초점이 빠지거나 완료를 눌렀을 때)만 호출 — 입력 중 공백이 지워지지 않게 */
  onCommit: (text: string) => void;
  accessibilityLabel: string;
  variant?: TextVariant;
  tone?: 'text' | 'muted';
  placeholder?: string;
  maxLength?: number;
  autoFocus?: boolean;
  testID?: string;
}

/** 테두리 없는 한 줄 입력칸. 초점이 있을 때만 밑줄이 보인다. */
export function TextField({
  value,
  onCommit,
  accessibilityLabel,
  variant = 'bodyStrong',
  tone = 'text',
  placeholder,
  maxLength = 20,
  autoFocus,
  testID,
}: TextFieldProps) {
  const t = useTheme();
  const [draft, setDraft] = useState(value);
  const [focused, setFocused] = useState(false);

  return (
    <TextInput
      testID={testID}
      value={focused ? draft : value}
      onChangeText={setDraft}
      onFocus={() => {
        setDraft(value);
        setFocused(true);
      }}
      onBlur={() => {
        setFocused(false);
        if (draft !== value) onCommit(draft);
      }}
      accessibilityLabel={accessibilityLabel}
      placeholder={placeholder}
      placeholderTextColor={t.color.muted}
      maxLength={maxLength}
      autoFocus={autoFocus}
      returnKeyType="done"
      submitBehavior="blurAndSubmit"
      maxFontSizeMultiplier={t.maxFontScale[variant]}
      selectionColor={t.color.accent}
      style={[
        t.text[variant],
        {
          color: t.color[tone],
          minHeight: t.size.minTouch,
          paddingVertical: 0,
          borderBottomWidth: t.stroke.selected,
          borderBottomColor: focused ? t.color.accent : 'transparent',
        },
      ]}
    />
  );
}
