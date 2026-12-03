import { StyleSheet, Text, View } from 'react-native';

interface BazaarNovaWordmarkProps {
  fontSize?: number;
  darkMode?: boolean;
}

export function BazaarNovaWordmark({
  fontSize = 22,
  darkMode = false,
}: BazaarNovaWordmarkProps) {
  return (
    <View style={styles.row}>
      <Text
        numberOfLines={1}
        style={[
          styles.base,
          { fontSize, color: darkMode ? '#93C5FD' : '#0B1F4D' },
        ]}
      >
        Bazaar
      </Text>
      <Text
        numberOfLines={1}
        style={[styles.base, { fontSize, color: '#EAB308' }]}
      >
        Nova
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'baseline' },
  base: { fontWeight: '800', letterSpacing: -0.4 },
});
