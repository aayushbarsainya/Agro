import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Animated } from 'react-native';
import { useTranslation } from 'react-i18next';
import { PrimaryButton } from '../../../components/common';
import { colors, spacing, typography, borderRadius } from '../../../theme';
import { Ionicons } from '@expo/vector-icons';
import i18n from '../../../i18n';

interface LanguageStepProps {
    onNext: (language: string) => void;
}

const LANGUAGES = [
    { id: 'en', label: 'English', subLabel: 'English', native: 'English' },
    { id: 'hi', label: 'Hindi', subLabel: 'हिंदी', native: 'हिंदी' },
    { id: 'mr', label: 'Marathi', subLabel: 'मराठी', native: 'मराठी' },
    { id: 'pa', label: 'Punjabi', subLabel: 'ਪੰਜਾਬੀ', native: 'ਪੰਜਾਬੀ' },
    { id: 'ta', label: 'Tamil', subLabel: 'தமிழ்', native: 'தமிழ்' },
    { id: 'te', label: 'Telugu', subLabel: 'తెలుగు', native: 'తెలుగు' },
    { id: 'kn', label: 'Kannada', subLabel: 'ಕನ್ನಡ', native: 'ಕನ್ನಡ' },
    { id: 'ml', label: 'Malayalam', subLabel: 'മലയാളം', native: 'മലയാളം' },
    { id: 'gu', label: 'Gujarati', subLabel: 'ગુજરાતી', native: 'ગુજરાતી' },
    { id: 'bn', label: 'Bengali', subLabel: 'বাংলা', native: 'বাংলা' },
    { id: 'as', label: 'Assamese', subLabel: 'অসমীয়া', native: 'অসমীয়া' },
    { id: 'or', label: 'Odia', subLabel: 'ଓଡ଼ିଆ', native: 'ଓଡ଼ିଆ' },
    { id: 'kok', label: 'Konkani', subLabel: 'कोंकणी', native: 'कोंकणी' },
];

export const LanguageStep: React.FC<LanguageStepProps> = ({ onNext }) => {
    // Default to 'hi' (Hindi)
    const [selected, setSelected] = useState<string>('hi');
    const { t } = useTranslation();

    // Effect to update i18n dynamically as the user taps different languages locally
    // This updates the headers and buttons immediately without saving definitively yet
    useEffect(() => {
        i18n.changeLanguage(selected);
    }, [selected]);

    return (
        <View style={styles.container}>
            <View style={styles.headerContainer}>
                <Ionicons name="language" size={32} color={colors.primary.main} />
                <View style={{ marginLeft: spacing.md }}>
                    <Text style={styles.title}>{t('select_language')}</Text>
                    <Text style={styles.subtitle}>{t('choose_preferred_language')}</Text>
                </View>
            </View>

            <ScrollView contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}>
                {LANGUAGES.map((lang) => {
                    const isSelected = selected === lang.id;
                    return (
                        <TouchableOpacity
                            key={lang.id}
                            style={[
                                styles.card,
                                isSelected && styles.cardSelected
                            ]}
                            onPress={() => setSelected(lang.id)}
                            activeOpacity={0.7}
                        >
                            <View style={styles.iconContainer}>
                                <Text style={[styles.nativeText, isSelected && styles.textSelected]}>
                                    {lang.native.charAt(0)}
                                </Text>
                            </View>
                            <View style={styles.textContainer}>
                                <Text style={[styles.label, isSelected && styles.textSelected]}>
                                    {lang.label}
                                </Text>
                                <Text style={[styles.subLabel, isSelected && styles.textSelected]}>
                                    {lang.subLabel}
                                </Text>
                            </View>

                            <View style={[styles.radioCircle, isSelected && styles.radioSelected]}>
                                {isSelected && <View style={styles.radioInner} />}
                            </View>
                        </TouchableOpacity>
                    );
                })}
            </ScrollView>

            <PrimaryButton
                title={t('continue')}
                onPress={() => selected && onNext(selected)}
                disabled={!selected}
                style={styles.button}
            />
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        padding: spacing.lg,
    },
    headerContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: spacing.xl,
        marginTop: spacing.md,
    },
    title: {
        fontSize: typography.size.h2,
        fontWeight: typography.weight.bold,
        color: colors.neutral.textPrimary,
        marginBottom: 4,
    },
    subtitle: {
        fontSize: typography.size.body,
        color: colors.neutral.textSecondary,
    },
    list: {
        gap: spacing.md,
        paddingBottom: spacing.xxl,
    },
    card: {
        padding: spacing.md,
        borderRadius: borderRadius.lg,
        backgroundColor: colors.neutral.surface,
        borderWidth: 1.5,
        borderColor: 'transparent',
        flexDirection: 'row',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: {
            width: 0,
            height: 2,
        },
        shadowOpacity: 0.05,
        shadowRadius: 3.84,
        elevation: 2,
    },
    cardSelected: {
        borderColor: colors.primary.main,
        backgroundColor: '#F1F8E9', // Light green tint
    },
    iconContainer: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: colors.neutral.background,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: spacing.md,
    },
    nativeText: {
        fontSize: typography.size.h3,
        color: colors.neutral.textSecondary,
        fontWeight: typography.weight.bold,
    },
    textContainer: {
        flex: 1,
    },
    label: {
        fontSize: typography.size.h3,
        fontWeight: typography.weight.bold,
        color: colors.neutral.textPrimary,
        marginBottom: 2,
    },
    subLabel: {
        fontSize: typography.size.body,
        color: colors.neutral.textSecondary,
    },
    radioCircle: {
        height: 24,
        width: 24,
        borderRadius: 12,
        borderWidth: 2,
        borderColor: colors.neutral.border,
        alignItems: 'center',
        justifyContent: 'center',
    },
    radioSelected: {
        borderColor: colors.primary.main,
    },
    radioInner: {
        height: 12,
        width: 12,
        borderRadius: 6,
        backgroundColor: colors.primary.main,
    },
    textSelected: {
        color: colors.primary.dark,
    },
    button: {
        marginTop: 'auto',
    },
});
