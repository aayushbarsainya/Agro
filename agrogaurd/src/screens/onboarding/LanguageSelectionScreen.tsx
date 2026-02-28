import React from 'react';
import { View, StyleSheet, SafeAreaView, Alert } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { LanguageStep } from './steps/LanguageStep';
import { saveLanguage } from '../../i18n';
import { colors } from '../../theme';

export default function LanguageSelectionScreen() {
    const navigation = useNavigation<any>();

    const handleNext = async (language: string) => {
        try {
            await saveLanguage(language);
            // After language is selected, navigate to Introduction slides
            navigation.replace('Intro');
        } catch (error) {
            console.error('Error saving language:', error);
            Alert.alert('Error', 'Failed to save language setting.');
        }
    };

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.content}>
                <LanguageStep onNext={handleNext} />
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.neutral.background,
    },
    content: {
        flex: 1,
    }
});
