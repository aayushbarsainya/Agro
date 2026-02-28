
import React from 'react';
import { View, TextInput, Text, StyleSheet, TextInputProps } from 'react-native';
import { theme } from '../theme';

interface InputFieldProps extends TextInputProps {
    label?: string;
    error?: string;
}

export default function InputField({ label, error, style, ...props }: InputFieldProps) {
    return (
        <View style={styles.container}>
            {label && <Text style={styles.label}>{label}</Text>}
            <TextInput
                style={[
                    styles.input,
                    error ? styles.inputError : null,
                    style,
                ]}
                placeholderTextColor={theme.colors.neutral.textSecondary}
                {...props}
            />
            {error && <Text style={styles.errorText}>{error}</Text>}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        marginBottom: theme.spacing.md,
    },
    label: {
        marginBottom: theme.spacing.xs,
        fontSize: theme.typography.size.body,
        fontWeight: theme.typography.weight.body,
        color: theme.colors.neutral.textPrimary,
        fontFamily: theme.typography.fontFamily.primary,
    },
    input: {
        borderWidth: 1,
        borderColor: theme.colors.neutral.border,
        borderRadius: theme.borderRadius.sm,
        padding: theme.spacing.md,
        fontSize: theme.typography.size.body,
        fontFamily: theme.typography.fontFamily.primary,
        color: theme.colors.neutral.textPrimary,
        backgroundColor: '#FFFFFF',
    },
    inputError: {
        borderColor: theme.colors.risk.high,
    },
    errorText: {
        marginTop: theme.spacing.xs,
        fontSize: theme.typography.size.caption,
        color: theme.colors.risk.high,
        fontFamily: theme.typography.fontFamily.primary,
    },
});
