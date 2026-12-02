import { Check } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { AppText, Button, Icon } from '@/components';
import { useTheme } from '@/theme/ThemeProvider';

interface Props {
  name: string;
  /** "준비 1시간 5분 · 오전 9:00 출발" */
  summary: string;
  summaryA11y: string;
  active: boolean;
  canDelete: boolean;
  onSelect: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
  testID?: string;
}

export function PresetRow({
  name,
  summary,
  summaryA11y,
  active,
  canDelete,
  onSelect,
  onDuplicate,
  onDelete,
  testID,
}: Props) {
  const t = useTheme();
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: t.color.surface2,
        borderRadius: t.radius.card,
        borderWidth: t.stroke.selected,
        borderColor: active ? t.color.accent : 'transparent',
        paddingRight: t.space.xs,
      }}
    >
      <Pressable
        testID={testID}
        accessibilityRole="button"
        accessibilityState={{ selected: active }}
        accessibilityLabel={`${name}, ${summaryA11y}`}
        accessibilityHint={active ? '지금 쓰는 루틴이에요' : '눌러서 이 루틴으로 바꿔요'}
        onPress={onSelect}
        style={({ pressed }) => ({
          flex: 1,
          flexDirection: 'row',
          alignItems: 'center',
          gap: t.space.md,
          padding: t.space.lg,
          opacity: pressed ? t.opacity.pressed : 1,
        })}
      >
        <View style={{ width: t.size.icon }}>{active ? <Icon icon={Check} tone="accent" /> : null}</View>
        <View style={{ flex: 1 }}>
          <AppText variant="body" tone={active ? 'accent' : 'text'} numberOfLines={1}>
            {name}
          </AppText>
          <AppText variant="caption" tone="muted" numberOfLines={1}>
            {summary}
          </AppText>
        </View>
      </Pressable>
      <Button variant="text" label="복제" accessibilityLabel={`${name} 복제`} onPress={onDuplicate} />
      {canDelete ? (
        <Button variant="text" destructive label="삭제" accessibilityLabel={`${name} 삭제`} onPress={onDelete} />
      ) : null}
    </View>
  );
}
