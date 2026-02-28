import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, ScrollView, RefreshControl } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import { useTranslation } from 'react-i18next';
import { colors, spacing, typography, borderRadius } from '../../theme';
import { Ionicons } from '@expo/vector-icons';
import { BACKEND_URL } from '../../services/api/ApiClient';
import { LinearGradient } from 'expo-linear-gradient';

const InsightsScreen = () => {
    const { t } = useTranslation();
    const [location, setLocation] = useState<Location.LocationObject | null>(null);
    const [weather, setWeather] = useState<any>(null);
    const [risk, setRisk] = useState<any>(null);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const [refreshing, setRefreshing] = useState(false);

    const fetchWeatherAndRisk = async () => {
        setLoading(true);
        setErrorMsg(null);
        try {
            let { status } = await Location.requestForegroundPermissionsAsync();
            if (status !== 'granted') {
                setErrorMsg('Permission to access location was denied');
                setLoading(false);
                return;
            }

            let loc = await Location.getCurrentPositionAsync({});
            setLocation(loc);
            const { latitude, longitude } = loc.coords;

            // Fetch weather
            const weatherResp = await fetch(`${BACKEND_URL}/api/weather?lat=${latitude}&lon=${longitude}`);
            if (!weatherResp.ok) throw new Error('Failed to fetch weather');
            const weatherData = await weatherResp.json();
            setWeather(weatherData);

            // Fetch Risk
            const uidStr = await AsyncStorage.getItem('uid');
            const uid = uidStr ? parseInt(uidStr, 10) : null;
            const userSettingsStr = await AsyncStorage.getItem('user_settings');
            const userSettings = userSettingsStr ? JSON.parse(userSettingsStr) : null;
            const cropType = userSettings?.crop || userSettings?.crops?.[0] || 'Wheat';

            const riskResp = await fetch(`${BACKEND_URL}/api/risk`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ uid, lat: latitude, lon: longitude, crop_type: cropType })
            });
            if (riskResp.ok) {
                const riskData = await riskResp.json();
                setRisk(riskData);
            }
        } catch (error) {
            setErrorMsg(t('error_fetching_data') + ': ' + (error instanceof Error ? error.message : String(error)));
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    useEffect(() => { fetchWeatherAndRisk(); }, []);
    const onRefresh = React.useCallback(() => { setRefreshing(true); fetchWeatherAndRisk(); }, []);

    return (
        <View style={styles.mainContainer}>
            <LinearGradient colors={['#1B5E20', '#2E7D32']} style={styles.header}>
                <Ionicons name="partly-sunny" size={28} color="#fff" style={{ marginRight: spacing.sm }} />
                <Text style={styles.headerTitleText}>{t('weather_analysis')}</Text>
            </LinearGradient>
            <ScrollView
                contentContainerStyle={styles.container}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
            >

                {loading && !refreshing ? (
                    <ActivityIndicator size="large" color={colors.primary.main} />
                ) : errorMsg ? (
                    <View style={styles.card}>
                        <Ionicons name="alert-circle" size={40} color={colors.status.error} />
                        <Text style={styles.errorText}>{errorMsg}</Text>
                        <Text style={styles.hint}>{t('pull_to_retry')}</Text>
                    </View>
                ) : weather ? (
                    <View style={styles.weatherCard}>
                        <View style={styles.locationContainer}>
                            <Ionicons name="location" size={24} color={colors.primary.main} />
                            <Text style={styles.locationText}>{weather.location || t('unknown_location')}</Text>
                        </View>
                        <View style={styles.weatherInfo}>
                            <View style={styles.mainInfo}>
                                <Ionicons
                                    name={weather.condition.toLowerCase().includes('rain') ? 'rainy' : weather.condition.toLowerCase().includes('cloud') ? 'cloudy' : 'sunny'}
                                    size={64}
                                    color={colors.primary.main}
                                />
                                <Text style={styles.temperature}>{weather.temperature}°C</Text>
                                <Text style={styles.condition}>{weather.condition}</Text>
                            </View>
                            <View style={styles.detailsGrid}>
                                <View style={styles.detailItem}>
                                    <Text style={styles.detailLabel}>{t('humidity')}</Text>
                                    <Text style={styles.detailValue}>{weather.humidity}%</Text>
                                </View>
                                <View style={styles.detailItem}>
                                    <Text style={styles.detailLabel}>{t('rain')} ({weather.rain_chance > 0 ? t('chance') : t('cloud')})</Text>
                                    <Text style={styles.detailValue}>{weather.rain_chance}%</Text>
                                </View>
                            </View>
                        </View>
                    </View>
                ) : null}

                {risk && (
                    <View style={[styles.card, { marginTop: spacing.lg }]}>
                        <Text style={styles.sectionTitle}>{t('disease_pest_risk')}</Text>
                        <View style={[styles.riskBadge, { backgroundColor: risk.risk_level === 'High' ? colors.status.error : risk.risk_level === 'Moderate' ? colors.status.warning : colors.status.success }]}>
                            <Text style={styles.riskText}>{risk.risk_level} {t('risk')}</Text>
                        </View>
                        <Text style={styles.riskScore}>{t('risk_score')}: {Math.round(risk.risk_score * 100)}/100</Text>
                        {risk.factors.length > 0 && (
                            <View style={styles.factorsContainer}>
                                <Text style={styles.subTitle}>{t('risk_factors')}:</Text>
                                {risk.factors.map((factor: string, index: number) => (
                                    <View key={index} style={styles.factorRow}>
                                        <Ionicons name="alert-circle-outline" size={16} color={colors.neutral.textSecondary} />
                                        <Text style={styles.factorText}>{factor}</Text>
                                    </View>
                                ))}
                            </View>
                        )}
                        {risk.nearby_outbreaks && risk.nearby_outbreaks.length > 0 && (
                            <View style={styles.outbreakContainer}>
                                <Text style={styles.subTitle}>{t('nearby_outbreaks')}:</Text>
                                {risk.nearby_outbreaks.map((outbreak: any, index: number) => (
                                    <View key={index} style={styles.outbreakRow}>
                                        <Ionicons name="bug-outline" size={16} color={colors.status.error} />
                                        <Text style={styles.outbreakText}>
                                            {outbreak.pest_name} - {outbreak.distance_km}km {t('away')}
                                        </Text>
                                    </View>
                                ))}
                            </View>
                        )}
                    </View>
                )}

                {!loading && !weather && !errorMsg && (
                    <Text style={styles.subtitle}>{t('pull_to_refresh_analysis')}</Text>
                )}
            </ScrollView>
        </View>
    );
};

const styles = StyleSheet.create({
    mainContainer: { flex: 1, backgroundColor: colors.neutral.background },
    header: {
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
    container: { flexGrow: 1, backgroundColor: colors.neutral.background, padding: spacing.lg, alignItems: 'center' },
    card: { backgroundColor: colors.neutral.surface, borderRadius: 16, padding: spacing.xl, alignItems: 'center', width: '100%', elevation: 4, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 8 },
    weatherCard: { backgroundColor: colors.neutral.surface, borderRadius: 20, padding: spacing.lg, width: '100%', elevation: 5, shadowColor: colors.primary.main, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.15, shadowRadius: 12 },
    locationContainer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginBottom: spacing.lg },
    locationText: { fontSize: 18, fontWeight: '600', color: colors.neutral.textPrimary, marginLeft: spacing.xs },
    weatherInfo: { alignItems: 'center' },
    mainInfo: { alignItems: 'center', marginBottom: spacing.xl },
    temperature: { fontSize: 48, fontWeight: 'bold', color: colors.neutral.textPrimary, marginVertical: spacing.xs },
    condition: { fontSize: 20, color: colors.neutral.textSecondary, textTransform: 'capitalize' },
    detailsGrid: { flexDirection: 'row', justifyContent: 'space-around', width: '100%', borderTopWidth: 1, borderTopColor: colors.neutral.border, paddingTop: spacing.lg },
    detailItem: { alignItems: 'center' },
    detailLabel: { fontSize: 14, color: colors.neutral.textSecondary, marginBottom: 4 },
    detailValue: { fontSize: 18, fontWeight: 'bold', color: colors.neutral.textPrimary },
    errorText: { color: colors.status.error, textAlign: 'center', marginTop: spacing.md, fontSize: 16 },
    hint: { color: colors.neutral.textSecondary, marginTop: spacing.sm, fontSize: 14 },
    subtitle: { fontSize: 16, color: colors.neutral.textSecondary, marginTop: spacing.xl },
    sectionTitle: { fontSize: 20, fontWeight: 'bold', color: colors.neutral.textPrimary, marginBottom: spacing.md },
    riskBadge: { paddingHorizontal: spacing.md, paddingVertical: spacing.xs, borderRadius: 12, alignSelf: 'center', marginBottom: spacing.sm },
    riskText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
    riskScore: { fontSize: 18, fontWeight: '600', color: colors.neutral.textPrimary, marginBottom: spacing.md },
    factorsContainer: { width: '100%', marginTop: spacing.sm },
    subTitle: { fontSize: 16, fontWeight: '600', color: colors.neutral.textPrimary, marginBottom: spacing.xs, marginTop: spacing.sm },
    factorRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 4 },
    factorText: { marginLeft: spacing.xs, color: colors.neutral.textSecondary },
    outbreakContainer: { width: '100%', marginTop: spacing.md, paddingTop: spacing.md, borderTopWidth: 1, borderTopColor: colors.neutral.border },
    outbreakRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 4 },
    outbreakText: { marginLeft: spacing.xs, color: colors.neutral.textPrimary },
});

export default InsightsScreen;
