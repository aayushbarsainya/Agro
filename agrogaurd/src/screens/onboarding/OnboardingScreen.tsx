import React, { useState } from 'react';
import { View, Text, StyleSheet, SafeAreaView, Alert, TextInput, ScrollView, TouchableOpacity, KeyboardAvoidingView, Platform, StatusBar } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import { useNavigation } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import { PrimaryButton } from '../../components/common';
import { colors, spacing, typography, borderRadius } from '../../theme';
import { API_BASE_URL } from '../../services/api/ApiClient';
import { MaterialCommunityIcons } from '@expo/vector-icons';

const CROPS = [
    { id: 'rice', labelKey: 'rice', icon: 'sprout' as const },
    { id: 'wheat', labelKey: 'wheat', icon: 'barley' as const },
    { id: 'sugarcane', labelKey: 'sugarcane', icon: 'grass' as const },
    { id: 'cotton', labelKey: 'cotton', icon: 'flower-outline' as const },
    { id: 'corn', labelKey: 'corn', icon: 'corn' as const },
    { id: 'jute', labelKey: 'jute', icon: 'leaf' as const },
];

export default function OnboardingScreen() {
    const navigation = useNavigation<any>();
    const { t } = useTranslation();

    // Form State
    const [farmerId, setFarmerId] = useState('');
    const [selectedCrop, setSelectedCrop] = useState<string | null>(null);

    // Request state
    const [isLoading, setIsLoading] = useState(false);

    const handleComplete = async () => {
        if (!farmerId.trim()) {
            Alert.alert('Required', 'Please enter your Farmer ID.');
            return;
        }
        if (!selectedCrop) {
            Alert.alert('Required', 'Please select a primary crop.');
            return;
        }

        setIsLoading(true);

        try {
            // 1. Fetch from Agristack API
            const agristackResponse = await fetch(`https://agrogaurdbackend-production.up.railway.app/agristack/farmer/${farmerId.trim()}`);

            if (!agristackResponse.ok) {
                if (agristackResponse.status === 404) {
                    throw new Error('Farmer ID is not present in the system.');
                }
                throw new Error('Failed to fetch farmer details from Agristack API.');
            }

            const agristackData = await agristackResponse.json();

            // Check if farmer data is actually present
            if (!agristackData || !agristackData.farmer || !agristackData.farmer.farmer_id) {
                throw new Error('Farmer ID is not present in the system.');
            }

            // Extract data for mapping
            const farmerInfo = agristackData.farmer;
            const landParcels = agristackData.land_parcels || [];
            const primaryParcel = landParcels.length > 0 ? landParcels[0] : null;

            // Save raw data to AsyncStorage for Profile screen
            await AsyncStorage.setItem('agristack_data', JSON.stringify(agristackData));

            const finalData = {
                name: farmerInfo.full_name || 'Farmer',
                email: `${farmerInfo.mobile_number || farmerId.trim()}@local.app`,
                phone: farmerInfo.mobile_number || '',
                plotSize: primaryParcel ? String(primaryParcel.area_hectares) : '0',
                crop: selectedCrop
            };

            let lat = primaryParcel ? primaryParcel.latitude : null;
            let lon = primaryParcel ? primaryParcel.longitude : null;

            // Fallback for location if not in Agristack API
            if (!lat || !lon) {
                try {
                    let { status } = await Location.requestForegroundPermissionsAsync();
                    if (status === 'granted') {
                        let location = await Location.getCurrentPositionAsync({});
                        lat = location.coords.latitude;
                        lon = location.coords.longitude;
                    }
                } catch (e) {
                    console.log("Error fetching location during onboarding", e);
                }
            }

            // Prepare payload for the new backend schema
            const payload = {
                name: finalData.name,
                email: finalData.email === `${finalData.phone}@local.app` || finalData.email === `${farmerId.trim()}@local.app` ? null : finalData.email,
                phone: finalData.phone,
                farm_area: Number(finalData.plotSize) || 0.0,
                crop: finalData.crop,
                latd: lat,
                long: lon,
                soil_type: primaryParcel ? primaryParcel.soil_type : null,
                weather: null
            };

            // Call API
            const response = await fetch(`${API_BASE_URL}/users`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(payload),
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.detail || 'Failed to create profile');
            }

            const responseData = await response.json();
            // Store the new `uid` generated by the backend
            await AsyncStorage.setItem('uid', String(responseData.uid));

            await AsyncStorage.setItem('user_settings', JSON.stringify(finalData));
            await AsyncStorage.setItem('primary_crop', finalData.crop);
            await AsyncStorage.setItem('has_onboarded', 'true');

            navigation.reset({
                index: 0,
                routes: [{ name: 'Main' }],
            });
        } catch (error) {
            console.error(error);
            Alert.alert('Error', 'Failed to save profile: ' + (error instanceof Error ? error.message : String(error)));
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <SafeAreaView style={styles.container}>
            <KeyboardAvoidingView
                style={styles.keyboardView}
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            >
                <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>

                    <View style={styles.header}>
                        <View style={styles.headerTitleRow}>
                            <MaterialCommunityIcons
                                name="card-account-details-outline"
                                size={36}
                                color={colors.primary.main}
                                style={{ marginRight: spacing.sm }}
                            />
                            <Text style={styles.title}>{t('general_information', 'General Information')}</Text>
                        </View>
                        <Text style={styles.subtitle}>{t('help_customize')}</Text>
                    </View>

                    <View style={styles.formGroup}>
                        <Text style={styles.label}>Farmer ID <Text style={styles.optional}>(Required)</Text></Text>
                        <TextInput
                            style={styles.input}
                            placeholder="e.g. FARM0111"
                            placeholderTextColor={colors.neutral.textSecondary}
                            value={farmerId}
                            onChangeText={setFarmerId}
                            autoCapitalize="characters"
                        />
                    </View>

                    <View style={[styles.formGroup, styles.cropGroup]}>
                        <Text style={styles.label}>{t('select_primary_crop')}</Text>
                        <Text style={styles.cropSubtitle}>{t('choose_one_crop')}</Text>

                        <View style={styles.grid}>
                            {CROPS.map((crop) => (
                                <TouchableOpacity
                                    key={crop.id}
                                    style={[
                                        styles.cropCard,
                                        selectedCrop === crop.id && styles.cropCardSelected
                                    ]}
                                    onPress={() => setSelectedCrop(crop.id)}
                                    activeOpacity={0.7}
                                >
                                    <MaterialCommunityIcons
                                        name={crop.icon}
                                        size={36}
                                        color={selectedCrop === crop.id ? colors.neutral.surface : colors.primary.main}
                                        style={{ marginBottom: 8 }}
                                    />
                                    <Text style={[
                                        styles.cropLabel,
                                        selectedCrop === crop.id && styles.cropLabelSelected
                                    ]}>
                                        {t(crop.labelKey)}
                                    </Text>
                                </TouchableOpacity>
                            ))}
                        </View>
                    </View>

                </ScrollView>

                <View style={styles.footer}>
                    <PrimaryButton
                        title={isLoading ? t('saving', 'Saving...') : t('continue', 'Continue')}
                        onPress={handleComplete}
                        disabled={isLoading}
                    />
                </View>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.neutral.background,
    },
    keyboardView: {
        flex: 1,
    },
    scrollContent: {
        padding: spacing.xl,
        paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight || 0) + spacing.xl : spacing.xxl,
        paddingBottom: spacing.xxl * 2,
    },
    header: {
        marginBottom: spacing.xxl,
    },
    headerTitleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: spacing.xs,
    },
    title: {
        fontSize: typography.size.h1,
        fontWeight: typography.weight.bold,
        color: colors.neutral.textPrimary,
        flex: 1,
    },
    subtitle: {
        fontSize: typography.size.body,
        color: colors.neutral.textSecondary,
    },
    formGroup: {
        marginBottom: spacing.xl,
    },
    label: {
        fontSize: typography.size.body,
        fontWeight: typography.weight.semibold,
        color: colors.neutral.textPrimary,
        marginBottom: spacing.sm,
    },
    optional: {
        color: colors.neutral.textSecondary,
        fontWeight: typography.weight.regular,
        fontSize: typography.size.caption,
    },
    input: {
        backgroundColor: colors.neutral.surface,
        borderWidth: 1.5,
        borderColor: '#eee',
        borderRadius: borderRadius.lg,
        padding: spacing.md,
        fontSize: typography.size.body,
        color: colors.neutral.textPrimary,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 2,
        elevation: 1,
    },
    cropGroup: {
        marginTop: spacing.md,
    },
    cropSubtitle: {
        fontSize: typography.size.caption,
        color: colors.neutral.textSecondary,
        marginBottom: spacing.md,
    },
    grid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        gap: spacing.md,
    },
    cropCard: {
        width: '47%',
        backgroundColor: colors.neutral.surface,
        borderWidth: 1.5,
        borderColor: 'transparent',
        borderRadius: borderRadius.lg,
        padding: spacing.md,
        alignItems: 'center',
        justifyContent: 'center',
        height: 100,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.08,
        shadowRadius: 5,
        elevation: 3,
    },
    cropCardSelected: {
        backgroundColor: colors.primary.main,
        borderColor: colors.primary.main,
        shadowColor: colors.primary.main,
        shadowOpacity: 0.4,
    },
    cropLabel: {
        fontSize: typography.size.body,
        fontWeight: typography.weight.bold,
        color: colors.neutral.textPrimary,
        textTransform: 'capitalize',
    },
    cropLabelSelected: {
        color: colors.neutral.surface,
    },
    footer: {
        padding: spacing.xl,
        backgroundColor: colors.neutral.background,
        borderTopWidth: 1,
        borderTopColor: colors.neutral.border,
    }
});
