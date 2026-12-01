import { GripVertical, Trash2 } from 'lucide-react-native';
import { View } from 'react-native';
import Sortable from 'react-native-sortables';

import { Icon, IconButton, Stepper, TextField, Toggle } from '@/components';
import { ITEM_MINUTES_MAX } from '@/store/routineActions';
import type { PrepItem } from '@/store/types';
import { useTheme } from '@/theme/ThemeProvider';

export const ITEM_STEP = 5;

interface Props {
  item: PrepItem;
  index: number;
  count: number;
  autoFocus: boolean;
  onChange: (patch: Partial<Pick<PrepItem, 'name' | 'minutes' | 'enabled'>>) => void;
  onDelete: () => void;
  onMove: (toIndex: number) => void;
}

/**
 * 준비 항목 한 줄.
 *  [핸들] 이름                    [켜기]
 *         [− 30분 +]              [삭제]
 * 순서는 핸들을 끌어서 바꾼다. 스크린리더는 핸들의 "위로/아래로 옮기기" 동작을 쓴다.
 */
export function PrepItemRow({ item, index, count, autoFocus, onChange, onDelete, onMove }: Props) {
  const t = useTheme();
  return (
    <View
      style={{
        backgroundColor: t.color.surface,
        borderRadius: t.radius.card,
        paddingVertical: t.space.sm,
        paddingRight: t.space.md,
        flexDirection: 'row',
        alignItems: 'flex-start',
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
          <Icon icon={GripVertical} />
        </View>
      </Sortable.Handle>

      <View style={{ flex: 1, gap: t.space.xs }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.space.sm }}>
          <View style={{ flex: 1 }}>
            <TextField
              value={item.name}
              onCommit={(name) => onChange({ name })}
              accessibilityLabel={`항목 이름, ${item.name}`}
              tone={item.enabled ? 'text' : 'muted'}
              autoFocus={autoFocus}
            />
          </View>
          <Toggle
            value={item.enabled}
            onValueChange={(enabled) => onChange({ enabled })}
            accessibilityLabel={`${item.name} 포함`}
          />
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Stepper
            label={`${item.name} 시간`}
            value={item.minutes}
            onChange={(minutes) => onChange({ minutes })}
            step={ITEM_STEP}
            min={0}
            max={ITEM_MINUTES_MAX}
          />
          <IconButton icon={Trash2} label={`${item.name} 삭제`} onPress={onDelete} />
        </View>
      </View>
    </View>
  );
}
