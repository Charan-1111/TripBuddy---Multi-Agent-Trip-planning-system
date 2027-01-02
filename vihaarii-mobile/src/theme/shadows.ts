import type { ViewStyle } from 'react-native';

export const shadows = {
  card: {
    shadowColor: '#0D3B2E',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 2,
  } satisfies ViewStyle,
  elevated: {
    shadowColor: '#0D3B2E',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.14,
    shadowRadius: 16,
    elevation: 5,
  } satisfies ViewStyle,
} as const;
