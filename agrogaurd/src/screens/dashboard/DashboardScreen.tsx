import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, ScrollView, RefreshControl, Alert, Modal, TouchableOpacity } from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTranslation } from 'react-i18next';
import * as Location from 'expo-location';
import { RootStackParamList } from '../../navigation/types';
import { colors, spacing, typography, borderRadius } from '../../theme';
import { ServiceCard } from '../../components/dashboard/ServiceCard';
import { ActionCard } from '../../components/dashboard/ActionCard';
import { ToolsGrid } from '../../components/dashboard/ToolsGrid';
import { CropCarousel } from '../../components/dashboard/CropCarousel';
import { CropSelectionModal } from '../../components/dashboard/CropSelectionModal';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import NetInfo from '@react-native-community/netinfo';
import { BACKEND_URL } from '../../services/api/ApiClient';

type DashboardNavigationProp = NativeStackNavigationProp<RootStackParamList>;

export default function DashboardScreen() {
    const { t } = useTranslation();
    const navigation = useNavigation<DashboardNavigationProp>();

    // State
    const [userName, setUserName] = useState('Farmer');
    const [uid, setUid] = useState<number | null>(null);
    const [userCrops, setUserCrops] = useState<string[]>([]);

    const [weather, setWeather] = useState<any>(null);
    const [risk, setRisk] = useState<any>(null);
    const [soil, setSoil] = useState<any>(null);
    const [alerts, setAlerts] = useState<any[]>([]);
    const [cultivationTips, setCultivationTips] = useState<any[]>([]);

    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [isOnline, setIsOnline] = useState(false);

    const [locationPermission, setLocationPermission] = useState(false);
    const [modalVisible, setModalVisible] = useState(false);

    // AI Model loading state
    const [isModelLoading, setIsModelLoading] = useState(false);
    const [modelLoadingMessage, setModelLoadingMessage] = useState("");
    const [showTipsModal, setShowTipsModal] = useState(false);

    // Initial Load & Focus Effect
    useFocusEffect(
        useCallback(() => {
            loadUserData();
        }, [])
    );

    // Network Status
    useEffect(() => {
        const unsubscribe = NetInfo.addEventListener(state => {
            setIsOnline(!!state.isConnected);
        });
        return () => unsubscribe();
    }, []);

    // Initial Data Fetch
    useEffect(() => {
        fetchDashboardData();
    }, []);

    const loadUserData = async () => {
        try {
            const uidStr = await AsyncStorage.getItem('uid');
            if (uidStr) setUid(parseInt(uidStr, 10));

            const data = await AsyncStorage.getItem('user_settings');
            if (data) {
                const parsed = JSON.parse(data);
                if (parsed.name) {
                    setUserName(parsed.name);
                }
                if (parsed.crop) {
                    setUserCrops([parsed.crop]);
                } else if (parsed.crops && Array.isArray(parsed.crops)) {
                    setUserCrops(parsed.crops);
                }
            }
        } catch (error) {
            console.log('Error loading user data:', error);
        }
    };

    const fetchDashboardData = async () => {
        setLoading(true);
        try {
            // 1. Get Location
            let { status } = await Location.requestForegroundPermissionsAsync();
            if (status !== 'granted') {
                setLocationPermission(false);
                setLoading(false);
                return;
            }
            setLocationPermission(true);

            let userLocation = await Location.getCurrentPositionAsync({});
            const { latitude, longitude } = userLocation.coords;

            // 2. Fetch Weather
            const weatherResp = await fetch(`${BACKEND_URL}/api/weather?lat=${latitude}&lon=${longitude}`);
            if (weatherResp.ok) {
                const weatherData = await weatherResp.json();
                setWeather(weatherData);
                // Cache for AssistantScreen
                await AsyncStorage.setItem('cached_weather', JSON.stringify(weatherData));
                await AsyncStorage.setItem('cached_location', weatherData.location || `${latitude},${longitude}`);
            }

            // 2b. Fetch Soil Type
            const soilResp = await fetch(`${BACKEND_URL}/api/soil?lat=${latitude}&lon=${longitude}`);
            let soilTypeStr = 'Unknown';
            if (soilResp.ok) {
                const soilData = await soilResp.json();
                setSoil(soilData);
                soilTypeStr = soilData?.soil_type || 'Unknown';
                await AsyncStorage.setItem('cached_soil', JSON.stringify(soilData));
            }

            // 2c. Fetch Cultivation Tips
            const data2 = await AsyncStorage.getItem('user_settings');
            let cropForTips = 'rice';
            let fieldArea = 1.0;
            if (data2) {
                const p2 = JSON.parse(data2);
                if (p2.crop) cropForTips = p2.crop;
                else if (p2.crops && p2.crops.length > 0) cropForTips = p2.crops[0];
                if (p2.farm_area) fieldArea = parseFloat(p2.farm_area) || 1.0;
            }
            // Fetch weather first to have temp/humidity/condition
            const weatherInfo = weather;
            const tipsResp = await fetch(`${BACKEND_URL}/api/cultivation-tips`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    crop: cropForTips,
                    temperature: weatherInfo?.temperature ?? 28,
                    humidity: weatherInfo?.humidity ?? 60,
                    soil_type: soilTypeStr,
                    condition: weatherInfo?.condition ?? 'Clear',
                    field_area: fieldArea,
                    lat: latitude,
                    lon: longitude,
                })
            });
            if (tipsResp.ok) {
                setCultivationTips(await tipsResp.json());
            }

            // 3. Fetch Risk (Use first crop or default)
            // Need to reload user crops to be sure
            const data = await AsyncStorage.getItem('user_settings');
            let cropType = 'Wheat';
            if (data) {
                const parsed = JSON.parse(data);
                if (parsed.crops && parsed.crops.length > 0) cropType = parsed.crops[0];
            }

            const riskResp = await fetch(`${BACKEND_URL}/api/risk`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    lat: latitude,
                    lon: longitude,
                    crop_type: cropType
                })
            });

            if (riskResp.ok) {
                const riskData = await riskResp.json();
                setRisk(riskData);
                await AsyncStorage.setItem('cached_risk', JSON.stringify(riskData));
            }

            // 4. Fetch Alerts
            const uidStr = await AsyncStorage.getItem('uid');
            if (uidStr) {
                const alertsResp = await fetch(`${BACKEND_URL}/api/alerts/${uidStr}`);
                if (alertsResp.ok) {
                    const alertsData = await alertsResp.json();
                    setAlerts(alertsData);
                }
            }

        } catch (error) {
            console.log("Error fetching dashboard data:", error);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    const handleAddCrop = () => {
        setModalVisible(true);
    };

    const handleSelectCrop = async (cropName: string) => {
        setModalVisible(false);
        if (userCrops.length > 0 && userCrops[0] === cropName) return;

        Alert.alert(
            t('switch_crop_title', 'Switch Active Crop'),
            t('switch_crop_body', `Do you want to switch your active crop to ${cropName}? This will replace your offline AI model.`),
            [
                { text: t('cancel', 'Cancel'), style: "cancel" },
                {
                    text: t('confirm', 'Yes'),
                    onPress: () => performCropSwitch(cropName)
                }
            ]
        );
    };

    const performCropSwitch = async (newCrop: string) => {
        setIsModelLoading(true);
        setModelLoadingMessage(t('deleting_model', 'Deleting old offline model...'));
        try {
            // Update Storage
            const data = await AsyncStorage.getItem('user_settings');
            if (data) {
                const parsed = JSON.parse(data);
                parsed.crops = [newCrop];
                parsed.crop = newCrop;
                await AsyncStorage.setItem('user_settings', JSON.stringify(parsed));
            }

            // Update Backend
            if (uid) {
                await fetch(`${BACKEND_URL}/api/users/${uid}`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ crop: newCrop })
                });

                setModelLoadingMessage(t('downloading_model', `Downloading offline AI model for ${newCrop}...`));

                // Downloading Model Synchronously
                const resp = await fetch(`${BACKEND_URL}/api/model/load`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ crop_type: newCrop.toLowerCase() })
                });

                if (!resp.ok) {
                    throw new Error("Failed to download model");
                }
            }

            setUserCrops([newCrop]);
            // Re-fetch data for new crop
            fetchDashboardData();
        } catch (err) {
            console.log("Failed to switch crop:", err);
            Alert.alert("Error", "Failed to switch crop and download model. Please try again.");
        } finally {
            setIsModelLoading(false);
        }
    };

    const onRefresh = useCallback(() => {
        setRefreshing(true);
        loadUserData();
        fetchDashboardData();
    }, []);

    const getGreeting = () => {
        const hour = new Date().getHours();
        if (hour < 12) return t('good_morning', 'Good morning,');
        if (hour < 18) return t('good_afternoon', 'Good afternoon,');
        return t('good_evening', 'Good evening,');
    };

    return (
        <View style={styles.mainContainer}>
            <LinearGradient
                colors={['#E0F7FA', '#F5F7FA']}
                style={styles.gradientBackground}
            />
            <ScrollView
                contentContainerStyle={styles.container}
                showsVerticalScrollIndicator={false}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
            >
                {/* Header Section */}
                <View style={styles.headerRow}>
                    <View>
                        <Text style={styles.greeting}>{getGreeting()}</Text>
                        <Text style={styles.header}>{userName}</Text>
                    </View>
                    <View style={styles.headerActions}>
                        <TouchableOpacity
                            style={[styles.assistantBadge, { marginRight: 0 }]}
                            onPress={() => navigation.navigate('Main', { screen: 'Assistant' } as any)}
                            activeOpacity={0.7}
                        >
                            <Ionicons name="sparkles" size={14} color="#5E35B1" />
                            <Text style={styles.assistantText}>{t('assistant')}</Text>
                        </TouchableOpacity>
                    </View>
                </View>

                {/* Alerts Banner */}
                {alerts && alerts.length > 0 && (
                    <View style={styles.alertsContainer}>
                        {alerts.map((alert, index) => (
                            <View key={index} style={[styles.alertBanner, { borderLeftColor: alert.color === 'error' ? colors.status.error : colors.status.warning }]}>
                                <View style={styles.alertIconContainer}>
                                    <Ionicons name="warning" size={24} color={alert.color === 'error' ? colors.status.error : colors.status.warning} />
                                </View>
                                <View style={styles.alertContent}>
                                    <Text style={styles.alertTitle}>{alert.title}</Text>
                                    <Text style={styles.alertMessage}>{alert.message}</Text>
                                </View>
                            </View>
                        ))}
                    </View>
                )}

                {/* Model Loading Modal */}
                <Modal visible={isModelLoading} transparent animationType="fade">
                    <View style={styles.modelLoadingOverlay}>
                        <View style={styles.modelLoadingBox}>
                            <ActivityIndicator size="large" color={colors.primary.main} />
                            <Text style={styles.modelLoadingTitle}>{t('updating_ai', 'Updating AI')}</Text>
                            <Text style={styles.modelLoadingText}>{modelLoadingMessage}</Text>
                        </View>
                    </View>
                </Modal>

                {/* Cultivation Tips Modal */}
                <Modal visible={showTipsModal} transparent animationType="slide" onRequestClose={() => setShowTipsModal(false)}>
                    <View style={styles.tipsModalOverlay}>
                        <View style={styles.tipsModalSheet}>
                            <View style={styles.tipsModalHandle} />
                            <View style={styles.tipsModalHeader}>
                                <Text style={styles.tipsModalTitle}>🌾 Cultivation Tips</Text>
                                <TouchableOpacity onPress={() => setShowTipsModal(false)}>
                                    <Ionicons name="close" size={24} color={colors.neutral.textPrimary} />
                                </TouchableOpacity>
                            </View>
                            <ScrollView showsVerticalScrollIndicator={false}>
                                {cultivationTips.length === 0 ? (
                                    <View style={{ padding: spacing.xl, alignItems: 'center' }}>
                                        <ActivityIndicator color={colors.primary.main} />
                                        <Text style={{ color: colors.neutral.textSecondary, marginTop: spacing.md }}>
                                            Loading tips...
                                        </Text>
                                    </View>
                                ) : (
                                    cultivationTips.map((tip: any, idx: number) => (
                                        <View
                                            key={idx}
                                            style={[
                                                styles.tipCard,
                                                tip.priority === 'high' && styles.tipCardHigh,
                                                tip.priority === 'medium' && styles.tipCardMedium,
                                                tip.priority === 'low' && styles.tipCardLow,
                                            ]}
                                        >
                                            <View style={styles.tipHeader}>
                                                <Ionicons
                                                    name={tip.icon as any || 'leaf-outline'}
                                                    size={20}
                                                    color={tip.priority === 'high' ? '#C62828' : tip.priority === 'medium' ? '#E65100' : '#2E7D32'}
                                                />
                                                <Text style={[
                                                    styles.tipTitle,
                                                    tip.priority === 'high' && { color: '#C62828' },
                                                    tip.priority === 'medium' && { color: '#E65100' },
                                                ]}>{tip.title}</Text>
                                                <View style={[
                                                    styles.priorityBadge,
                                                    tip.priority === 'high' && styles.badgeHigh,
                                                    tip.priority === 'medium' && styles.badgeMedium,
                                                    tip.priority === 'low' && styles.badgeLow,
                                                ]}>
                                                    <Text style={styles.priorityText}>{tip.priority.toUpperCase()}</Text>
                                                </View>
                                            </View>
                                            <Text style={styles.tipBody}>{tip.body}</Text>
                                        </View>
                                    ))
                                )}
                            </ScrollView>
                        </View>
                    </View>
                </Modal>


                <CropSelectionModal
                    visible={modalVisible}
                    onClose={() => setModalVisible(false)}
                    onSelectCrop={handleSelectCrop}
                    existingCrops={userCrops.length > 0 ? [userCrops[0]] : []}
                />

                {/* Crop Selector Header Row */}
                <View style={styles.cropSelectorContainer}>
                    <Text style={styles.cropSelectorLabel}>
                        Selected Crop: <Text style={styles.cropSelectorName}>{userCrops.length > 0 ? userCrops[0] : 'None'}</Text>
                    </Text>
                    <TouchableOpacity style={styles.cropChangeBtn} onPress={handleAddCrop} activeOpacity={0.7}>
                        <Ionicons name="leaf" size={16} color={colors.primary.main} />
                        <Text style={styles.cropChangeBtnText}>{t('change', 'Change')}</Text>
                    </TouchableOpacity>
                </View>

                {/* Info Cards Section */}
                <View style={styles.infoCardsRow}>
                    {loading && !weather ? (
                        <ActivityIndicator size="small" color={colors.primary.main} style={{ flex: 1 }} />
                    ) : weather ? (
                        <ServiceCard
                            title={t('weather')}
                            subtitle={weather.condition}
                            value={`${weather.temperature}°C`}
                            iconName={weather.condition.toLowerCase().includes('rain') ? 'rainy' : weather.condition.toLowerCase().includes('cloud') ? 'cloudy' : 'sunny'}
                            color="#FFF3E0"
                        />
                    ) : (
                        <ServiceCard
                            title={t('weather')}
                            subtitle={t('no_data')}
                            iconName="cloud-offline-outline"
                            color="#EEEEEE"
                        />
                    )}

                    {loading && !soil ? (
                        <ActivityIndicator size="small" color={colors.primary.main} style={{ flex: 1 }} />
                    ) : soil ? (
                        <ServiceCard
                            title={t('soil_type', 'Soil')}
                            subtitle={t('detected', 'Detected')}
                            value={soil.soil_type !== 'Unknown' ? soil.soil_type.split(' ')[0] : '--'}
                            iconName="leaf-outline"
                            color="#EFEBE9"
                        />
                    ) : (
                        <ServiceCard
                            title={t('soil_type', 'Soil')}
                            subtitle={t('unknown', 'Unknown')}
                            value="--"
                            iconName="leaf-outline"
                            color="#EEEEEE"
                        />
                    )}
                </View>

                {/* Full Width Risk Level Card */}
                <View style={styles.riskCardContainer}>
                    {loading && !risk ? (
                        <ActivityIndicator size="small" color={colors.primary.main} style={{ padding: spacing.md }} />
                    ) : risk ? (
                        <View style={[styles.riskCard, risk.risk_level === 'High' ? styles.riskHigh : risk.risk_level === 'Moderate' ? styles.riskMedium : styles.riskLow]}>
                            <View>
                                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4 }}>
                                    <Ionicons name="shield-checkmark-outline" size={20} color={colors.neutral.textPrimary} style={{ opacity: 0.7, marginRight: 4 }} />
                                    <Text style={styles.riskTitle}>{t('risk_level')}</Text>
                                </View>
                                <Text style={styles.riskSubtitle}>{t('current_status')}</Text>
                            </View>
                            <View style={{ alignItems: 'flex-end' }}>
                                <Text style={styles.riskValue}>{risk.risk_level}</Text>
                            </View>
                        </View>
                    ) : (
                        <View style={[styles.riskCard, { backgroundColor: '#EEEEEE' }]}>
                            <View>
                                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4 }}>
                                    <Ionicons name="help-circle-outline" size={20} color={colors.neutral.textPrimary} style={{ opacity: 0.7, marginRight: 4 }} />
                                    <Text style={styles.riskTitle}>{t('risk_level')}</Text>
                                </View>
                                <Text style={styles.riskSubtitle}>{t('unknown')}</Text>
                            </View>
                            <View style={{ alignItems: 'flex-end' }}>
                                <Text style={styles.riskValue}>--</Text>
                            </View>
                        </View>
                    )}
                </View>

                {/* Location Banner */}
                {!locationPermission && (
                    <View style={styles.locationBanner}>
                        <Ionicons name="location-sharp" size={16} color={colors.neutral.textPrimary} />
                        <Text style={styles.locationText}>
                            {t('location_banner_text')}
                        </Text>
                        <Text style={styles.allowText}>{t('allow')}</Text>
                    </View>
                )}

                {/* Main Action Card */}
                <ActionCard onPress={() => navigation.navigate('Camera')} />

                {/* Tools Grid */}
                <ToolsGrid
                    onCultivationTipsPress={() => setShowTipsModal(true)}
                    onCommunityPress={() => navigation.navigate('Main', { screen: 'History' } as any)}
                    onMarketplacePress={() => navigation.navigate('Marketplace')}
                    onPestsDiseasesPress={() => navigation.navigate('PestsDiseases')}
                />

                {/* Debug Info (Optional/Hidden for Prod) */}
                <Text style={styles.debugText}>v1.0.0 • {isOnline ? 'Online' : 'Offline'}</Text>
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    mainContainer: {
        flex: 1,
        backgroundColor: colors.neutral.background,
    },
    gradientBackground: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        height: 300,
    },
    container: {
        flexGrow: 1,
        paddingTop: 60,
        paddingBottom: spacing.xl,
    },
    modelLoadingOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.6)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    modelLoadingBox: {
        width: '80%',
        backgroundColor: '#FFF',
        borderRadius: borderRadius.lg,
        padding: spacing.xl,
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 10,
        elevation: 8,
    },
    modelLoadingTitle: {
        fontSize: typography.size.h3,
        fontWeight: typography.weight.bold,
        color: colors.neutral.textPrimary,
        marginTop: spacing.md,
        marginBottom: spacing.sm,
    },
    modelLoadingText: {
        fontSize: typography.size.body,
        color: colors.neutral.textSecondary,
        textAlign: 'center',
        lineHeight: 22,
    },
    headerRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: spacing.md,
        marginBottom: spacing.lg,
    },
    greeting: {
        fontSize: typography.size.body,
        color: colors.neutral.textSecondary,
        marginBottom: 2,
    },
    header: {
        fontSize: typography.size.h1,
        fontWeight: typography.weight.bold,
        color: colors.neutral.textPrimary,
    },
    headerActions: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    assistantBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#EDE7F6', // Light purple
        paddingHorizontal: spacing.sm,
        paddingVertical: 4,
        borderRadius: 16,
        marginRight: spacing.md,
    },
    assistantText: {
        marginLeft: 4,
        color: '#5E35B1',
        fontWeight: typography.weight.bold,
        fontSize: typography.size.small,
    },
    infoCardsRow: {
        flexDirection: 'row',
        paddingHorizontal: spacing.sm, // Cards have margins
        marginBottom: spacing.md,
    },
    alertsContainer: {
        paddingHorizontal: spacing.md,
        marginBottom: spacing.md,
    },
    alertBanner: {
        flexDirection: 'row',
        backgroundColor: '#FFF',
        borderRadius: borderRadius.md,
        padding: spacing.md,
        marginBottom: spacing.sm,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
        borderLeftWidth: 4,
    },
    alertIconContainer: {
        marginRight: spacing.sm,
        justifyContent: 'center',
    },
    alertContent: {
        flex: 1,
    },
    alertTitle: {
        fontSize: typography.size.body,
        fontWeight: typography.weight.bold,
        color: colors.neutral.textPrimary,
        marginBottom: 2,
    },
    alertMessage: {
        fontSize: typography.size.caption,
        color: colors.neutral.textSecondary,
        lineHeight: 18,
    },
    locationBanner: {
        flexDirection: 'row',
        backgroundColor: 'rgba(255,255,255,0.6)',
        marginHorizontal: spacing.md,
        padding: spacing.md,
        borderRadius: borderRadius.md,
        alignItems: 'center',
        marginBottom: spacing.md,
    },
    locationText: {
        flex: 1,
        marginLeft: spacing.xs,
        fontSize: typography.size.caption,
        color: colors.neutral.textSecondary,
    },
    allowText: {
        color: '#1976D2',
        fontWeight: typography.weight.bold,
        marginLeft: spacing.sm,
    },
    debugText: {
        marginTop: spacing.xl,
        fontSize: 10,
        color: colors.neutral.border,
        textAlign: 'center',
    },
    tipsModalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.45)',
        justifyContent: 'flex-end',
    },
    tipsModalSheet: {
        backgroundColor: '#fff',
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        padding: spacing.md,
        maxHeight: '80%',
    },
    tipsModalHandle: {
        width: 40,
        height: 4,
        borderRadius: 2,
        backgroundColor: colors.neutral.border,
        alignSelf: 'center',
        marginBottom: spacing.md,
    },
    tipsModalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: spacing.md,
    },
    tipsModalTitle: {
        fontSize: typography.size.h3,
        fontWeight: typography.weight.bold,
        color: colors.neutral.textPrimary,
    },
    tipsSection: {
        paddingHorizontal: spacing.md,
        marginTop: spacing.md,
        marginBottom: spacing.md,
    },
    tipsSectionTitle: {
        fontSize: typography.size.h3,
        fontWeight: typography.weight.bold,
        color: colors.neutral.textPrimary,
        marginBottom: spacing.md,
    },
    tipCard: {
        backgroundColor: '#fff',
        borderRadius: borderRadius.md,
        padding: spacing.md,
        marginBottom: spacing.sm,
        borderLeftWidth: 4,
        borderLeftColor: '#2E7D32',
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.08,
        shadowRadius: 3,
    },
    tipCardHigh: { borderLeftColor: '#C62828', backgroundColor: '#FFF8F8' },
    tipCardMedium: { borderLeftColor: '#E65100', backgroundColor: '#FFF9F5' },
    tipCardLow: { borderLeftColor: '#2E7D32', backgroundColor: '#F5FBF5' },
    tipHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: spacing.xs,
        gap: 8,
    },
    tipTitle: {
        flex: 1,
        fontSize: typography.size.body,
        fontWeight: typography.weight.bold,
        color: colors.neutral.textPrimary,
    },
    tipBody: {
        fontSize: typography.size.caption,
        color: colors.neutral.textSecondary,
        lineHeight: 20,
    },
    priorityBadge: {
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 10,
        backgroundColor: '#E8F5E9',
    },
    badgeLow: { backgroundColor: '#E8F5E9' },
    priorityText: {
        fontSize: 9,
        fontWeight: typography.weight.bold,
        color: colors.neutral.textSecondary,
        letterSpacing: 0.5,
    },
    riskCardContainer: {
        paddingHorizontal: spacing.sm,
        marginBottom: spacing.md,
    },
    riskCard: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: spacing.md,
        borderRadius: borderRadius.lg,
        borderWidth: 1,
        borderColor: 'rgba(0,0,0,0.05)',
    },
    riskHigh: { backgroundColor: '#FFEBEE' },
    riskMedium: { backgroundColor: '#FFF3E0' },
    riskLow: { backgroundColor: '#E8F5E9' },
    riskTitle: {
        fontSize: typography.size.caption,
        color: colors.neutral.textPrimary,
        fontWeight: typography.weight.medium,
    },
    riskSubtitle: {
        fontSize: typography.size.small,
        color: colors.neutral.textSecondary,
        fontWeight: typography.weight.medium,
    },
    riskValue: {
        fontSize: typography.size.h1,
        color: colors.neutral.textPrimary,
        fontWeight: typography.weight.bold,
    },
    cropSelectorContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: spacing.md,
        marginBottom: spacing.md,
    },
    cropSelectorLabel: {
        fontSize: typography.size.body,
        color: colors.neutral.textSecondary,
    },
    cropSelectorName: {
        color: colors.primary.main,
        fontWeight: typography.weight.bold,
        fontSize: typography.size.body,
    },
    cropChangeBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.primary.light,
        paddingHorizontal: spacing.sm,
        paddingVertical: 6,
        borderRadius: 20,
    },
    cropChangeBtnText: {
        color: colors.primary.main,
        fontWeight: typography.weight.bold,
        fontSize: typography.size.small,
        marginLeft: 4,
    },
});
