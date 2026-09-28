import { StyleSheet, TextInput, View, Text } from 'react-native';
import { API_LIMITS } from '@/api/config';
import { Spacing } from '@/constants/spacing';

interface StudentIdInputProps {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  error?: string;
  disabled?: boolean;
  autoFocus?: boolean;
}

export function StudentIdInput({ 
  value, 
  onChangeText, 
  placeholder = 'Carne de estudiante',
  error,
  disabled = false,
  autoFocus = false,
}: StudentIdInputProps) {
  return (
    <View style={styles.container}>
      <Text style={styles.label}>Carne de estudiante</Text>
      <View style={[
        styles.inputContainer,
        error && styles.inputError,
        disabled && styles.inputDisabled,
      ]}>
        <TextInput
          style={styles.input}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor='#888'
          editable={!disabled}
          maxLength={API_LIMITS.studentIdMaxLength}
          autoFocus={autoFocus}
          autoCapitalize="none"
          autoCorrect={false}
          spellCheck={false}
          textAlign="center"
        />
      </View>
      {error && <Text style={styles.errorText}>{error}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    maxWidth: 320,
    gap: Spacing.half,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    marginLeft: Spacing.half,
    color: '#333',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    paddingHorizontal: Spacing.three,
    height: 52,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  inputError: {
    borderColor: '#EF4444',
    borderWidth: 2,
  },
  inputDisabled: {
    opacity: 0.6,
    backgroundColor: '#F5F5F5',
  },
  input: {
    flex: 1,
    fontSize: 18,
    fontWeight: '500',
    letterSpacing: 1,
    color: '#000',
  },
  errorText: {
    fontSize: 12,
    color: '#EF4444',
    marginLeft: Spacing.half,
  },
});