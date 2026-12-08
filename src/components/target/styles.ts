import { StyleSheet } from 'react-native';
import { theme } from '../../theme';

export const sheet = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  panel: { backgroundColor: theme.colors.background, borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: '88%', paddingBottom: 24 },
  tall: { height: '88%' },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 20, paddingBottom: 10 },
  input: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.card,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontFamily: 'Inter_600SemiBold',
    fontSize: 14,
    color: theme.colors.text,
  },
  amount: {
    width: 110,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.background,
    paddingHorizontal: 8,
    paddingVertical: 6,
    textAlign: 'right',
    fontFamily: 'Inter_700Bold',
    fontSize: 14,
    color: theme.colors.text,
  },
  // Not ui.name: its flex: 1 is for rows and squashes the text inside a column card
  optionName: { fontFamily: 'Inter_600SemiBold', fontSize: 14, lineHeight: 20, color: theme.colors.text },
  button: { backgroundColor: theme.colors.blue, borderRadius: theme.radius.md, padding: 14, alignItems: 'center' },
  buttonText: { color: '#fff', fontFamily: 'Inter_600SemiBold', fontSize: 14 },
});
