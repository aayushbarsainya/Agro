
import React, { useCallback, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image, Alert, Modal } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import * as ImagePicker from 'expo-image-picker';
import { useFocusEffect } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import { saveLanguage } from '../../i18n';
import { colors, spacing, typography, borderRadius } from '../../theme';
import { Ionicons } from '@expo/vector-icons';
import { Card } from '../../components/common';
import { LinearGradient } from 'expo-linear-gradient';

const LANGUAGES = [
    { id: 'en', label: 'English', subLabel: 'English' },
    { id: 'hi', label: 'Hindi', subLabel: 'हिंदी' },
    { id: 'mr', label: 'Marathi', subLabel: 'मराठी' },
    { id: 'bn', label: 'Bengali', subLabel: 'বাংলা' },
    { id: 'gu', label: 'Gujarati', subLabel: 'ગુજરાતી' },
    { id: 'kn', label: 'Kannada', subLabel: 'ಕನ್ನಡ' },
    { id: 'ml', label: 'Malayalam', subLabel: 'മലയാളം' },
    { id: 'ta', label: 'Tamil', subLabel: 'தமிழ்' },
    { id: 'te', label: 'Telugu', subLabel: 'తెలుగు' },
    { id: 'pa', label: 'Punjabi', subLabel: 'ਪੰਜਾਬੀ' },
    { id: 'or', label: 'Odia', subLabel: 'ଓଡ଼ିଆ' },
    { id: 'as', label: 'Assamese', subLabel: 'অসমীয়া' },
    { id: 'kok', label: 'Konkani', subLabel: 'कोंकणी' },
];

export default function SettingsScreen() {
    const { t } = useTranslation();
    const [user, setUser] = useState<any>(null);
    const [agristackData, setAgristackData] = useState<any>(null);
    const [locationText, setLocationText] = useState<string>('Checking...');
    const [showLanguageModal, setShowLanguageModal] = useState(false);
    const [showHelpModal, setShowHelpModal] = useState(false);
    const [avatarUri, setAvatarUri] = useState<string | null>(null);

    useFocusEffect(
        useCallback(() => {
            loadUserData();
        }, [])
    );

    const loadUserData = async () => {
        try {
            const data = await AsyncStorage.getItem('user_settings');
            if (data) {
                setUser(JSON.parse(data));
            }

            const agristackStr = await AsyncStorage.getItem('agristack_data');
            if (agristackStr) {
                setAgristackData(JSON.parse(agristackStr));
            }

            const storedAvatar = await AsyncStorage.getItem('user_avatar');
            if (storedAvatar) {
                setAvatarUri(storedAvatar);
            }

            // Fetch Location
            let { status } = await Location.getForegroundPermissionsAsync();
            if (status !== 'granted') {
                setLocationText(t('disabled', 'Disabled'));
                return;
            }
            let location = await Location.getCurrentPositionAsync({});

            // Reverse geocode to get city name
            const geocode = await Location.reverseGeocodeAsync({
                latitude: location.coords.latitude,
                longitude: location.coords.longitude
            });

            if (geocode && geocode.length > 0) {
                const place = geocode[0];
                const city = place.city || place.subregion || place.region || 'Unknown City';
                setLocationText(`${city}`);
            } else {
                setLocationText(`${location.coords.latitude.toFixed(4)}, ${location.coords.longitude.toFixed(4)}`);
            }
        } catch (error) {
            console.error(error);
            setLocationText(t('unknown', 'Unknown'));
        }
    };

    const handleLogout = async () => {
        Alert.alert(t('logout_confirm_title'), t('logout_confirm_message'), [
            { text: t('cancel'), style: 'cancel' },
            {
                text: t('log_out'), style: 'destructive', onPress: async () => {
                    // In a real app, clear token
                    // await AsyncStorage.clear(); 
                    // Restart app logic or navigate to Onboarding
                }
            }
        ]);
    };

    const handlePickImage = async () => {
        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (status !== 'granted') {
            Alert.alert(t('permission_required', 'Permission Required'), t('permission_gallery_text', 'Sorry, we need camera roll permissions to change your avatar.'));
            return;
        }

        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images'],
            allowsEditing: true,
            aspect: [1, 1],
            quality: 0.8,
        });

        if (!result.canceled && result.assets && result.assets.length > 0) {
            const uri = result.assets[0].uri;
            setAvatarUri(uri);
            await AsyncStorage.setItem('user_avatar', uri);
        }
    };

    const handleLanguageSelect = async (langId: string) => {
        const updatedUser = { ...user, language: langId };
        setUser(updatedUser);
        await AsyncStorage.setItem('user_settings', JSON.stringify(updatedUser));
        await saveLanguage(langId);
        setShowLanguageModal(false);
    };

    const handleLanguageChange = () => {
        setShowLanguageModal(true);
    };

    const SettingItem = ({ icon, title, subtitle, onPress, color = colors.neutral.textPrimary }: any) => (
        <TouchableOpacity style={styles.settingItem} onPress={onPress}>
            <View style={[styles.iconContainer, { backgroundColor: '#F5F7FA' }]}>
                <Ionicons name={icon} size={22} color={colors.primary.main} />
            </View>
            <View style={styles.settingText}>
                <Text style={[styles.settingTitle, { color }]}>{title}</Text>
                {subtitle && <Text style={styles.settingSubtitle}>{subtitle}</Text>}
            </View>
            <Ionicons name="chevron-forward" size={20} color={colors.neutral.textSecondary} />
        </TouchableOpacity>
    );

    return (
        <View style={styles.container}>
            <LinearGradient colors={['#1B5E20', '#2E7D32']} style={styles.topHeader}>
                <Ionicons name="person" size={28} color="#fff" style={{ marginRight: spacing.sm }} />
                <Text style={styles.headerTitleText}>{t('profile')}</Text>
            </LinearGradient>
            <ScrollView contentContainerStyle={styles.content}>

                {/* Profile Header */}
                <View style={styles.profileHeader}>
                    <TouchableOpacity onPress={handlePickImage} style={styles.avatarContainer}>
                        <Image source={{ uri: avatarUri || 'https://via.placeholder.com/100' }} style={styles.avatar} />
                        <View style={styles.cameraIcon}>
                            <Ionicons name="camera" size={16} color="#fff" />
                        </View>
                    </TouchableOpacity>
                    <Text style={styles.userName}>{user?.name || t('guest_user')}</Text>
                    <Text style={styles.userEmail}>{user?.email || t('guest_email')}</Text>
                </View>

                {/* Farm Details Card */}
                <Card style={styles.infoCard}>
                    <Text style={styles.cardTitle}>{t('farm_details')}</Text>

                    <View style={styles.infoRow}>
                        <Text style={styles.infoLabel}>{t('farmer_id', 'Farmer ID')}</Text>
                        <Text style={styles.infoValue}>{agristackData?.farmer?.farmer_id || '-'}</Text>
                    </View>
                    <View style={styles.infoRow}>
                        <Text style={styles.infoLabel}>{t('land_size')}</Text>
                        <Text style={styles.infoValue}>{agristackData?.land_parcels?.[0]?.area_hectares || user?.plotSize || '0'} {t('hectares', 'Hectares')}</Text>
                    </View>
                    <View style={styles.infoRow}>
                        <Text style={styles.infoLabel}>{t('soil_type_label', 'Soil Type')}</Text>
                        <Text style={styles.infoValue}>{agristackData?.land_parcels?.[0]?.soil_type || '-'}</Text>
                    </View>
                    <View style={styles.infoRow}>
                        <Text style={styles.infoLabel}>{t('irrigation', 'Irrigation')}</Text>
                        <Text style={styles.infoValue}>{agristackData?.land_parcels?.[0]?.irrigation_type || '-'}</Text>
                    </View>
                    <View style={styles.infoRow}>
                        <Text style={styles.infoLabel}>{t('main_crops')}</Text>
                        <Text style={styles.infoValue}>{user?.crop || t('none')}</Text>
                    </View>
                    <View style={styles.infoRow}>
                        <Text style={styles.infoLabel}>{t('district_state', 'District / State')}</Text>
                        <Text style={styles.infoValue}>{agristackData?.farmer?.district || '-'}, {agristackData?.farmer?.state || '-'}</Text>
                    </View>
                </Card>

                {/* Crop History Card */}
                {agristackData?.crop_history && agristackData.crop_history.length > 0 && (
                    <Card style={styles.infoCard}>
                        <Text style={styles.cardTitle}>{t('crop_history_label', 'Crop History')}</Text>
                        {agristackData.crop_history.map((historyItem: any, index: number) => (
                            <View key={index} style={[styles.historyItem, index === agristackData.crop_history.length - 1 ? { borderBottomWidth: 0 } : {}]}>
                                <View style={styles.historyHeader}>
                                    <Text style={styles.historyCropName}>{historyItem.crop_name}</Text>
                                    <Text style={styles.historyYear}>{historyItem.season_year}</Text>
                                </View>
                                <View style={styles.historyDetailRow}>
                                    <Text style={styles.historyDetailLabel}>{t('yield', 'Yield')}:</Text>
                                    <Text style={styles.historyDetailValue}>{historyItem.yield_tonnes} {t('tonnes', 'tonnes')}</Text>
                                </View>
                                {historyItem.disease_observed && (
                                    <View style={styles.historyDetailRow}>
                                        <Text style={styles.historyDetailLabel}>{t('disease', 'Disease')}:</Text>
                                        <Text style={[styles.historyDetailValue, { color: colors.status.error }]}>{historyItem.disease_observed}</Text>
                                    </View>
                                )}
                            </View>
                        ))}
                    </Card>
                )}

                {/* Settings List */}
                <View style={styles.section}>
                    <Text style={styles.sectionHeader}>{t('app_settings')}</Text>
                    <SettingItem
                        icon="language-outline"
                        title={t('language')}
                        subtitle={user?.language === 'hi' ? 'Hindi' : user?.language === 'mr' ? 'Marathi' : 'English'}
                        onPress={handleLanguageChange}
                    />
                    <SettingItem
                        icon="help-circle-outline"
                        title={t('help_support')}
                        onPress={() => setShowHelpModal(true)}
                    />
                    <SettingItem
                        icon="log-out-outline"
                        title={t('log_out')}
                        color={colors.status.error}
                        onPress={handleLogout}
                    />
                </View>

                <Text style={styles.version}>v1.0.0</Text>

                {/* Language Selection Modal */}
                <Modal
                    animationType="slide"
                    transparent={true}
                    visible={showLanguageModal}
                    onRequestClose={() => setShowLanguageModal(false)}
                >
                    <View style={styles.modalOverlay}>
                        <View style={styles.modalContent}>
                            <View style={styles.modalHeader}>
                                <Text style={styles.modalTitle}>{t('select_language')}</Text>
                                <TouchableOpacity onPress={() => setShowLanguageModal(false)}>
                                    <Ionicons name="close" size={24} color={colors.neutral.textPrimary} />
                                </TouchableOpacity>
                            </View>
                            <Text style={styles.modalSubtitle}>{t('choose_preferred_language')}</Text>

                            <ScrollView style={styles.langList}>
                                {LANGUAGES.map((lang) => (
                                    <TouchableOpacity
                                        key={lang.id}
                                        style={[
                                            styles.langItem,
                                            user?.language === lang.id && styles.langItemSelected
                                        ]}
                                        onPress={() => handleLanguageSelect(lang.id)}
                                    >
                                        <View>
                                            <Text style={[styles.langLabel, user?.language === lang.id && styles.langTextSelected]}>
                                                {lang.label}
                                            </Text>
                                            <Text style={[styles.langSubLabel, user?.language === lang.id && styles.langTextSelected]}>
                                                {lang.subLabel}
                                            </Text>
                                        </View>
                                        {user?.language === lang.id && (
                                            <Ionicons name="checkmark-circle" size={24} color={colors.primary.main} />
                                        )}
                                    </TouchableOpacity>
                                ))}
                            </ScrollView>
                        </View>
                    </View>
                </Modal>

                {/* Help Modal */}
                <Modal
                    animationType="slide"
                    transparent={true}
                    visible={showHelpModal}
                    onRequestClose={() => setShowHelpModal(false)}
                >
                    <View style={styles.modalOverlay}>
                        <View style={styles.modalContent}>
                            <View style={styles.modalHeader}>
                                <Text style={styles.modalTitle}>{t('help_support', 'Help & Support')}</Text>
                                <TouchableOpacity onPress={() => setShowHelpModal(false)}>
                                    <Ionicons name="close" size={24} color={colors.neutral.textPrimary} />
                                </TouchableOpacity>
                            </View>
                            <ScrollView style={styles.helpList}>
                                <Text style={styles.helpSectionTitle}>{t('contact_us', 'Contact Us')}</Text>
                                <Text style={styles.helpText}>{t('support_email', 'Email: support@agroguard.com')}</Text>
                                <Text style={styles.helpText}>{t('support_phone', 'Phone: +1 800 123 4567')}</Text>

                                <Text style={[styles.helpSectionTitle, { marginTop: spacing.lg }]}>{t('faq', 'FAQ')}</Text>
                                <Text style={styles.helpQuestion}>{t('faq_q1', 'How to change language?')}</Text>
                                <Text style={styles.helpAnswer}>{t('faq_a1', 'Go to Profile -> Settings -> Language and select your preferred language.')}</Text>

                                <Text style={styles.helpQuestion}>{t('faq_q2', 'How accurate is the prediction?')}</Text>
                                <Text style={styles.helpAnswer}>{t('faq_a2', 'Our AI models are trained on large datasets and usually exhibit >90% accuracy, but always consult local experts for critical issues.')}</Text>
                            </ScrollView>
                        </View>
                    </View>
                </Modal>
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.neutral.background,
    },
    content: {
        paddingBottom: spacing.xl,
        paddingHorizontal: spacing.md,
        paddingTop: spacing.lg,
    },
    topHeader: {
        paddingHorizontal: spacing.md,
        paddingTop: 60,
        paddingBottom: spacing.md,
        flexDirection: 'row',
        alignItems: 'center',
    },
    headerTitleText: {
        fontSize: typography.size.h1,
        fontWeight: typography.weight.bold,
        color: '#fff',
    },
    profileHeader: {
        alignItems: 'center',
        marginBottom: spacing.xl,
    },
    avatarContainer: {
        position: 'relative',
        marginBottom: spacing.sm,
    },
    avatar: {
        width: 100,
        height: 100,
        borderRadius: 50,
        backgroundColor: colors.neutral.border,
    },
    cameraIcon: {
        position: 'absolute',
        bottom: 0,
        right: 0,
        backgroundColor: colors.primary.main,
        width: 32,
        height: 32,
        borderRadius: 16,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 2,
        borderColor: '#fff',
    },
    userName: {
        fontSize: typography.size.h2,
        fontWeight: typography.weight.bold,
        color: colors.neutral.textPrimary,
    },
    userEmail: {
        fontSize: typography.size.body,
        color: colors.neutral.textSecondary,
    },
    infoCard: {
        marginBottom: spacing.xl,
        padding: spacing.md,
    },
    cardTitle: {
        fontSize: typography.size.h3,
        fontWeight: typography.weight.bold,
        color: colors.neutral.textPrimary,
        marginBottom: spacing.md,
    },
    infoRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingVertical: spacing.xs,
        borderBottomWidth: 1,
        borderBottomColor: colors.neutral.surface,
    },
    infoLabel: {
        color: colors.neutral.textSecondary,
        fontSize: typography.size.body,
    },
    infoValue: {
        color: colors.neutral.textPrimary,
        fontWeight: typography.weight.semibold,
        fontSize: typography.size.body,
    },
    historyItem: {
        paddingVertical: spacing.sm,
        borderBottomWidth: 1,
        borderBottomColor: colors.neutral.surface,
    },
    historyHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: spacing.xs,
    },
    historyCropName: {
        fontSize: typography.size.body,
        fontWeight: typography.weight.bold,
        color: colors.primary.main,
    },
    historyYear: {
        fontSize: typography.size.body,
        color: colors.neutral.textSecondary,
        fontWeight: typography.weight.semibold,
    },
    historyDetailRow: {
        flexDirection: 'row',
        marginTop: 2,
    },
    historyDetailLabel: {
        width: 65,
        fontSize: typography.size.caption,
        color: colors.neutral.textSecondary,
    },
    historyDetailValue: {
        flex: 1,
        fontSize: typography.size.caption,
        color: colors.neutral.textPrimary,
        fontWeight: typography.weight.medium,
    },
    section: {
        marginBottom: spacing.xl,
        backgroundColor: '#fff',
        borderRadius: borderRadius.md,
        padding: spacing.sm,
    },
    sectionHeader: {
        fontSize: typography.size.h3,
        fontWeight: typography.weight.bold,
        marginBottom: spacing.sm,
        marginLeft: spacing.sm,
        marginTop: spacing.sm,
        color: colors.neutral.textPrimary,
    },
    settingItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: spacing.md,
        paddingHorizontal: spacing.sm,
        borderBottomWidth: 1,
        borderBottomColor: colors.neutral.surface,
    },
    iconContainer: {
        width: 40,
        height: 40,
        borderRadius: 20,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: spacing.md,
    },
    settingText: {
        flex: 1,
    },
    settingTitle: {
        fontSize: typography.size.body,
        fontWeight: typography.weight.semibold,
        color: colors.neutral.textPrimary,
    },
    settingSubtitle: {
        fontSize: typography.size.caption,
        color: colors.neutral.textSecondary,
        marginTop: 2,
    },
    version: {
        textAlign: 'center',
        color: colors.neutral.textSecondary,
        fontSize: typography.size.caption,
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'flex-end',
    },
    modalContent: {
        backgroundColor: colors.neutral.surface,
        borderTopLeftRadius: borderRadius.lg,
        borderTopRightRadius: borderRadius.lg,
        padding: spacing.lg,
        maxHeight: '70%',
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: spacing.xs,
    },
    modalTitle: {
        fontSize: typography.size.h3,
        fontWeight: typography.weight.bold,
        color: colors.neutral.textPrimary,
    },
    modalSubtitle: {
        fontSize: typography.size.body,
        color: colors.neutral.textSecondary,
        marginBottom: spacing.lg,
    },
    langList: {
        marginBottom: spacing.md,
    },
    langItem: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: spacing.md,
        paddingHorizontal: spacing.sm,
        borderBottomWidth: 1,
        borderBottomColor: colors.neutral.surface,
        borderRadius: borderRadius.md,
        marginBottom: spacing.xs,
    },
    langItemSelected: {
        backgroundColor: colors.primary.light,
        borderBottomWidth: 0,
    },
    langLabel: {
        fontSize: typography.size.body,
        fontWeight: typography.weight.semibold,
        color: colors.neutral.textPrimary,
    },
    langSubLabel: {
        fontSize: typography.size.body,
        color: colors.neutral.textSecondary,
    },
    langTextSelected: {
        color: colors.primary.dark,
    },
    helpList: {
        marginTop: spacing.md,
    },
    helpSectionTitle: {
        fontSize: typography.size.h3,
        fontWeight: typography.weight.bold,
        color: colors.primary.main,
        marginBottom: spacing.xs,
    },
    helpText: {
        fontSize: typography.size.body,
        color: colors.neutral.textPrimary,
        marginBottom: 4,
    },
    helpQuestion: {
        fontSize: typography.size.body,
        fontWeight: typography.weight.semibold,
        color: colors.neutral.textPrimary,
        marginTop: spacing.sm,
    },
    helpAnswer: {
        fontSize: typography.size.body,
        color: colors.neutral.textSecondary,
        marginTop: 2,
    },
});
