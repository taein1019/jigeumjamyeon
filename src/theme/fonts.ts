import {
  NotoSansKR_400Regular,
  NotoSansKR_500Medium,
  NotoSansKR_700Bold,
} from '@expo-google-fonts/noto-sans-kr';

import { fontFamily } from './typography';

/** useFonts에 그대로 넘긴다. 키는 typography.fontFamily 값과 같아야 한다. */
export const fontAssets = {
  [fontFamily.regular]: NotoSansKR_400Regular,
  [fontFamily.medium]: NotoSansKR_500Medium,
  [fontFamily.bold]: NotoSansKR_700Bold,
};
