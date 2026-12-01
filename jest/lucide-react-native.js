/**
 * Jest 전용 lucide 목. 실제 패키지는 아이콘 수천 개를 한 번에 불러와 테스트가 2분 넘게 걸린다.
 * 어떤 아이콘 이름이든 빈 View 컴포넌트를 돌려준다.
 */
const React = require('react');
const { View } = require('react-native');

const cache = {};

function makeIcon(name) {
  const Icon = React.forwardRef(function LucideMock(props, ref) {
    return React.createElement(View, { ref, testID: props.testID ?? `icon-${name}` });
  });
  Icon.displayName = name;
  return Icon;
}

module.exports = new Proxy(
  {},
  {
    get(_target, name) {
      if (name === '__esModule') return true;
      if (typeof name !== 'string' || name === 'then') return undefined;
      if (!cache[name]) cache[name] = makeIcon(name);
      return cache[name];
    },
  },
);
