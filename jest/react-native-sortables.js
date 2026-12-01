/**
 * Jest 전용 react-native-sortables 목. 드래그는 실기기에서 확인하고,
 * 테스트에서는 항목을 순서대로 그리기만 한다.
 */
const React = require('react');
const { View } = require('react-native');

function Grid({ data, renderItem, keyExtractor }) {
  return React.createElement(
    View,
    { testID: 'sortable-grid' },
    data.map((item, index) =>
      React.createElement(View, { key: keyExtractor ? keyExtractor(item) : String(index) }, renderItem({ item, index })),
    ),
  );
}

function Handle({ children }) {
  return children;
}

module.exports = {
  __esModule: true,
  default: { Grid, Handle, Flex: View, Layer: View, Touchable: View },
};
