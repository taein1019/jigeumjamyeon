import { GripVertical } from 'lucide-react-native';
import { View } from 'react-native';
import Sortable from 'react-native-sortables';

import { AppText, Button, Icon, Stepper, TextField, Toggle } from '@/components';
import { ITEM_MINUTES_MAX } from '@/store/routineActions';
import type { PrepItem } from '@/store/types';
import { useTheme } from '@/theme/ThemeProvider';

export const ITEM_STEP = 5;

interface Props {
  item: PrepItem;
  index: number;
  count: number;
  /** 편집 모드: 이름 고치기 + 삭제 버튼 */
  editing: boolean;
  autoFocus: boolean;
  divider: boolean;
  onChange: (patch: Partial<Pick<PrepItem, 'name' | 'minutes' | 'enabled'>>) => void;
  onDelete: () => void;
  onMove: (toIndex: number) => void;
}

/**
 * 준비 항목 한 줄: [핸들] 이름 ··· [− 30분 +] [스위치]
 * 편집 모드에서는 이름을 고칠 수 있고 스테퍼·스위치 대신 "삭제"가 보인다.
 */
export function PrepItemRow({ item, index, count, editing, autoFocus, divider, onChange, onDelete, onMove }: Props) {
  const t = useTheme();
  return (
    <View
      style={{
        minHeight: t.size.rowHeight,
        flexDirection: 'row',
        alignItems: 'center',
        gap: t.space.xs,
        backgroundColor: t.color.surface,
        borderBottomWidth: divider ? t.stroke.hairline : 0,
        borderBottomColor: t.color.line,
      }}
    >
      <Sortable.Handle>
        <View
          accessible
          accessibilityRole="adjustable"
          accessibilityLabel={`${item.name} 순서`}
          accessibilityValue={{ text: `${count}개 중 ${index + 1}번째` }}
          accessibilityHint="끌어서 순서를 바꿔요"
          accessibilityActions={[
            { name: 'decrement', label: '위로 옮기기' },
            { name: 'increment', label: '아래로 옮기기' },
          ]}
          onAccessibilityAction={(e) => {
            if (e.nativeEvent.actionName === 'decrement' && index > 0) onMove(index - 1);
            if (e.nativeEvent.actionName === 'increment' && index < count - 1) onMove(index + 1);
          }}
          style={{ width: t.size.minTouch, height: t.size.minTouch, alignItems: 'center', justifyContent: 'center' }}
        >
          <Icon icon={GripVertical} size="small" />
        </View>
      </Sortable.Handle>

      <View style={{ flex: 1, flexShrink: 1 }}>
        {editing ? (
          <TextField
            value={item.name}
            onCommit={(name) => onChange({ name })}
            accessibilityLabel={`항목 이름, ${item.name}`}
            variant="label"
            autoFocus={autoFocus}
          />
        ) : (
          <AppText variant="label" tone={item.enabled ? 'text' : 'muted'} numberOfLines={2}>
            {item.name}
          </AppText>
        )}
      </View>

      {editing ? (
        <Button variant="text" destructive label="삭제" accessibilityLabel={`${item.name} 삭제`} onPress={onDelete} />
      ) : (
        <>
          <Stepper
            label={`${item.name} 시간`}
            value={item.minutes}
            onChange={(minutes) => onChange({ minutes })}
            step={ITEM_STEP}
            min={0}
            max={ITEM_MINUTES_MAX}
            compact
          />
          <Toggle
            value={item.enabled}
            onValueChange={(enabled) => onChange({ enabled })}
            accessibilityLabel={`${item.name} 포함`}
          />
        </>
      )}
    </View>
  );
}
