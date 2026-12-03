import { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../hooks/useTheme';

interface EnhancementOptionsDropdownProps {
  options: string[];
  selected: string[];
  onChange: (next: string[]) => void;
}

export function EnhancementOptionsDropdown({
  options,
  selected,
  onChange,
}: EnhancementOptionsDropdownProps) {
  const { palette } = useTheme();
  const [open, setOpen] = useState(false);

  const toggle = (opt: string) => {
    if (selected.includes(opt)) {
      onChange(selected.filter((item) => item !== opt));
    } else {
      onChange([...selected, opt]);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={[styles.label, { color: palette.text }]}>Enhancement Options</Text>

      <TouchableOpacity
        onPress={() => setOpen((o) => !o)}
        activeOpacity={0.8}
        style={[
          styles.trigger,
          { backgroundColor: palette.inputBg, borderColor: palette.border },
        ]}
      >
        <Text style={[styles.triggerText, { color: palette.inputText }]} numberOfLines={1}>
          {selected.length > 0
            ? `${selected.length} option${selected.length > 1 ? 's' : ''} selected`
            : 'Select enhancement options'}
        </Text>
        <Ionicons
          name={open ? 'chevron-up' : 'chevron-down'}
          size={18}
          color={palette.subtext}
        />
      </TouchableOpacity>

      {selected.length > 0 && (
        <View style={styles.chipsWrap}>
          {selected.map((opt) => (
            <TouchableOpacity
              key={opt}
              onPress={() => toggle(opt)}
              style={[
                styles.chip,
                { backgroundColor: palette.infoBg, borderColor: palette.border },
              ]}
            >
              <Text style={[styles.chipText, { color: palette.infoText }]}>{opt}</Text>
              <Ionicons name="close" size={12} color={palette.infoText} />
            </TouchableOpacity>
          ))}
        </View>
      )}

      {open && (
        <View
          style={[
            styles.dropdown,
            { backgroundColor: palette.card, borderColor: palette.border },
          ]}
        >
          {options.map((opt) => {
            const active = selected.includes(opt);
            return (
              <TouchableOpacity
                key={opt}
                onPress={() => toggle(opt)}
                style={[
                  styles.optionRow,
                  active && { backgroundColor: palette.infoBg },
                ]}
              >
                <View
                  style={[
                    styles.checkbox,
                    {
                      borderColor: active ? palette.primaryBtnBg : palette.border,
                      backgroundColor: active ? palette.primaryBtnBg : palette.inputBg,
                    },
                  ]}
                >
                  {active && <Ionicons name="checkmark" size={12} color="#FFFFFF" />}
                </View>
                <Text
                  style={[
                    styles.optionText,
                    { color: active ? palette.infoText : palette.text },
                    active && styles.optionTextActive,
                  ]}
                >
                  {opt}
                </Text>
              </TouchableOpacity>
            );
          })}

          <TouchableOpacity
            onPress={() => setOpen(false)}
            style={[styles.doneBtn, { backgroundColor: palette.primaryBtnBg }]}
          >
            <Text style={styles.doneText}>Done</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 8 },
  label: { fontSize: 13, fontWeight: '600' },
  trigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 11,
  },
  triggerText: { fontSize: 13, fontWeight: '500', flex: 1 },
  chipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  chipText: { fontSize: 11, fontWeight: '600' },
  dropdown: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 8,
    gap: 4,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 8,
    paddingVertical: 9,
    borderRadius: 8,
  },
  checkbox: {
    width: 18,
    height: 18,
    borderRadius: 4,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionText: { fontSize: 13, flex: 1 },
  optionTextActive: { fontWeight: '600' },
  doneBtn: {
    alignSelf: 'flex-end',
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 7,
    marginTop: 6,
  },
  doneText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
});
