import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Image, ScrollView, ActivityIndicator, TouchableOpacity } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { RootStackParamList } from '../../navigation/types';
import { colors, spacing, typography, borderRadius } from '../../theme';
import { PrimaryButton, RiskBadge, Card } from '../../components/common';
import { runInference, InferenceResult } from '../../services/inference/InferenceService';
import { BACKEND_URL } from '../../services/api/ApiClient';
import { MaterialCommunityIcons } from '@expo/vector-icons';

type ResultScreenRouteProp = RouteProp<RootStackParamList, 'Result'>;
type ResultScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'Result'>;

export default function ResultScreen() {
    const { t, i18n } = useTranslation();
    const navigation = useNavigation<ResultScreenNavigationProp>();
    const route = useRoute<ResultScreenRouteProp>();
    const { imageUri } = route.params;

    const [loading, setLoading] = useState(true);
    const [result, setResult] = useState<InferenceResult | null>(null);

    // Advanced Summary States
    const [showAdvanced, setShowAdvanced] = useState(false);
    const [advancedSummary, setAdvancedSummary] = useState<string | null>(null);
    const [loadingSummary, setLoadingSummary] = useState(false);

    // Dummy Products
    const SUGGESTED_PRODUCTS = [
        { id: '1', name: t('npk_fertilizer', 'NPK Fertilizer 19:19:19'), price: '₹450', image: 'https://cdn-icons-png.flaticon.com/512/3067/3067425.png' },
        { id: '2', name: t('organic_pesticide', 'Organic Neem Pesticide'), price: '₹280', image: 'https://cdn-icons-png.flaticon.com/512/5730/5730058.png' },
        { id: '3', name: t('growth_promoter', 'Plant Growth Promoter'), price: '₹350', image: 'https://cdn-icons-png.flaticon.com/512/3014/3014389.png' }
    ];

    const recordDiagnosisHistory = async (diseaseName: string) => {
        try {
            const userStr = await AsyncStorage.getItem('user_settings');
            const agristackStr = await AsyncStorage.getItem('agristack_data');
            const uidStr = await AsyncStorage.getItem('uid');

            if (!userStr) {
                console.warn('No user_settings found, skipping history record');
                return;
            }

            const user = JSON.parse(userStr);
            let agristackData = agristackStr ? JSON.parse(agristackStr) : {};

            const uid = parseInt(uidStr || '', 10);
            if (isNaN(uid)) {
                console.warn('Invalid uid:', uidStr);
                return;
            }

            const lat = parseFloat(agristackData?.land_parcels?.[0]?.latd || user.latd || 0);
            const lon = parseFloat(agristackData?.land_parcels?.[0]?.long || user.long || 0);
            const area = parseFloat(agristackData?.land_parcels?.[0]?.area_hectares || user.plotSize || 1.0);
            const soil_type = agristackData?.land_parcels?.[0]?.soil_type || user.soil_type || "Unknown";
            const weather = user.weather || "Unknown";
            const season = agristackData?.current_seasons?.[0]?.season_name || "Current Season";
            const crop = user.crop || "Unknown";

            const payload = {
                uid,
                crop,
                disease: diseaseName,
                lat,
                lon,
                weather,
                season,
                soil_type,
                area
            };

            console.log('Sending history record payload:', JSON.stringify(payload));

            // 1. Send to backend
            const response = await fetch(`${BACKEND_URL}/api/history/record`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            const responseData = await response.json();
            console.log('History record response:', response.status, JSON.stringify(responseData));

            if (!response.ok) {
                console.error('History record failed:', responseData);
            }

            // 2. Update local agristackData crop_history
            if (!agristackData.crop_history) {
                agristackData.crop_history = [];
            }

            // Prepend new history item
            const newHistoryItem = {
                crop_name: crop,
                season_year: season,
                yield_tonnes: 0,
                disease_observed: diseaseName
            };
            agristackData.crop_history.unshift(newHistoryItem);

            await AsyncStorage.setItem('agristack_data', JSON.stringify(agristackData));
        } catch (error) {
            console.error('Error recording diagnosis history:', error);
        }
    };

    useEffect(() => {
        const analyzeImage = async () => {
            try {
                const data = await runInference(imageUri);
                setResult(data);

                // Auto-translate advisory if language is not English
                if (i18n.language !== 'en' && data.advisory) {
                    translateAdvisory(data);
                }
            } catch (error) {
                console.error(error);
            } finally {
                setLoading(false);
            }
        };

        analyzeImage();
    }, [imageUri]);

    const translateAdvisory = async (inferenceData: InferenceResult) => {
        try {
            const LANG_MAP: Record<string, string> = {
                'hi': 'hi-IN', 'bn': 'bn-IN', 'te': 'te-IN', 'mr': 'mr-IN',
                'ta': 'ta-IN', 'gu': 'gu-IN', 'kn': 'kn-IN', 'ml': 'ml-IN',
                'pa': 'pa-IN', 'or': 'or-IN',
            };
            const targetLang = LANG_MAP[i18n.language] || 'en-IN';

            const resp = await fetch(`${BACKEND_URL}/api/sarvam/chat`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    message: `Translate the following disease diagnosis result to the farmer's language. Keep it simple and clear:\nDisease: ${inferenceData.diseaseName}\nAdvisory: ${inferenceData.advisory}`,
                    language: targetLang,
                })
            });

            if (resp.ok) {
                const data = await resp.json();
                if (data.reply) {
                    setResult(prev => prev ? { ...prev, advisory: data.reply } : prev);
                }
            }
        } catch (err) {
            console.warn('Advisory translation failed, keeping English:', err);
        }
    };

    const handleRecheck = () => {
        navigation.replace('Camera');
    };

    const handleDone = async () => {
        if (result && result.diseaseName) {
            await recordDiagnosisHistory(result.diseaseName);
        }
        navigation.navigate('Main');
    };

    const fetchAdvancedSummary = async () => {
        if (!result) return;

        setShowAdvanced(true);
        if (advancedSummary) return; // Already fetched

        setLoadingSummary(true);
        try {
            // Map i18n language to Sarvam BCP code (using English if mapping fails)
            const LANG_DISPLAY: Record<string, string> = {
                'en': 'en-IN',
                'hi': 'hi-IN',
                'bn': 'bn-IN',
                'te': 'te-IN',
                'mr': 'mr-IN',
                'ta': 'ta-IN',
                'gu': 'gu-IN',
                'kn': 'kn-IN',
                'ml': 'ml-IN',
                'pa': 'pa-IN',
                'or': 'or-IN'
            };

            const sarvamLang = LANG_DISPLAY[i18n.language] || 'en-IN';
            const contextMsg = `Provide an advanced summary, detailed preventive measures, and recommended fertilizers/pesticides for the crop disease: ${result.diseaseName}. Explain it clearly for a farmer.`;

            const resp = await fetch(`${BACKEND_URL}/api/sarvam/chat`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    message: contextMsg,
                    language: sarvamLang,
                    disease_name: result.diseaseName,
                    risk_level: result.riskLevel
                })
            });

            if (!resp.ok) {
                throw new Error('Failed to fetch advanced summary');
            }

            const data = await resp.json();
            setAdvancedSummary(data.reply);
        } catch (error) {
            console.error('Error fetching advanced summary:', error);
            setAdvancedSummary(t('summary_load_error', 'Could not load advanced summary. Please check your connection.'));
        } finally {
            setLoadingSummary(false);
        }
    };

    if (loading) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={colors.primary.main} />
                <Text style={styles.loadingText}>{t('analyzing_crop')}</Text>
            </View>
        );
    }

    return (
        <ScrollView contentContainerStyle={styles.container}>
            <Image
                source={{ uri: result?.croppedImage ? result.croppedImage : imageUri }}
                style={styles.image}
            />

            {result && (
                <View style={styles.resultContainer}>
                    <View style={styles.headerRow}>
                        <Text style={styles.diseaseName}>{result.diseaseName}</Text>
                        <RiskBadge level={result.riskLevel} />
                    </View>

                    <Text style={styles.confidence}>{t('confidence')} {(result.confidence * 100).toFixed(0)}%</Text>

                    {result.confidence < 0.6 && (
                        <View style={styles.lowConfidenceContainer}>
                            <Text style={styles.lowConfidenceText}>
                                {t('low_confidence_warning')}
                            </Text>
                        </View>
                    )}

                    <Card style={styles.advisoryCard}>
                        <Text style={styles.sectionTitle}>{t('advisory')}</Text>
                        <Text style={styles.advisoryText}>{result.advisory}</Text>

                        {!showAdvanced && (
                            <PrimaryButton
                                title={t('show_advanced_summary', 'Show Advanced Summary')}
                                onPress={fetchAdvancedSummary}
                                variant="outline"
                                style={styles.advancedBtn}
                            />
                        )}

                        {showAdvanced && (
                            <View style={styles.advancedContainer}>
                                <View style={styles.advancedHeader}>
                                    <MaterialCommunityIcons name="robot-outline" size={20} color={colors.primary.main} />
                                    <Text style={styles.advancedTitle}>{t('advanced_summary', 'AI Advanced Summary')}</Text>
                                </View>
                                {loadingSummary ? (
                                    <ActivityIndicator size="small" color={colors.primary.main} style={{ marginVertical: spacing.md }} />
                                ) : (
                                    <Text style={styles.advancedText}>{advancedSummary}</Text>
                                )}
                            </View>
                        )}
                    </Card>

                    {showAdvanced && !loadingSummary && (
                        <View style={styles.productsSection}>
                            <View style={styles.productsHeaderRow}>
                                <Text style={styles.sectionTitle}>{t('suggested_products', 'Suggested Products')}</Text>
                                <TouchableOpacity onPress={() => navigation.navigate('Marketplace')} style={styles.viewMoreBtn}>
                                    <Text style={styles.viewMoreText}>{t('view_more', 'View More')}</Text>
                                    <MaterialCommunityIcons name="arrow-right" size={16} color={colors.primary.main} />
                                </TouchableOpacity>
                            </View>

                            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.productsScroll}>
                                {SUGGESTED_PRODUCTS.map(product => (
                                    <View key={product.id} style={styles.productCard}>
                                        <Image source={{ uri: product.image }} style={styles.productImage} />
                                        <Text style={styles.productName} numberOfLines={2}>{product.name}</Text>
                                        <Text style={styles.productPrice}>{product.price}</Text>
                                    </View>
                                ))}
                            </ScrollView>
                        </View>
                    )}

                    <View style={styles.actions}>
                        <PrimaryButton title={t('done')} onPress={handleDone} style={styles.button} />
                        <PrimaryButton
                            title={t('recheck')}
                            variant="outline"
                            onPress={handleRecheck}
                            style={styles.button}
                        />
                    </View>
                </View>
            )}
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: {
        flexGrow: 1,
        backgroundColor: colors.neutral.background,
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: colors.neutral.background,
    },
    loadingText: {
        marginTop: spacing.md,
        fontSize: typography.size.body,
        color: colors.neutral.textSecondary,
    },
    image: {
        width: '100%',
        height: 300,
        resizeMode: 'cover',
    },
    resultContainer: {
        padding: spacing.lg,
        flex: 1,
    },
    headerRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: spacing.sm,
    },
    diseaseName: {
        fontSize: typography.size.h1,
        fontWeight: typography.weight.bold,
        color: colors.neutral.textPrimary,
        flex: 1,
    },
    confidence: {
        fontSize: typography.size.caption,
        color: colors.neutral.textSecondary,
        marginBottom: spacing.lg,
    },
    advisoryCard: {
        marginBottom: spacing.xl,
    },
    sectionTitle: {
        fontSize: typography.size.h2,
        fontWeight: typography.weight.semibold,
        color: colors.neutral.textPrimary,
        marginBottom: spacing.sm,
    },
    advisoryText: {
        fontSize: typography.size.body,
        color: colors.neutral.textPrimary,
        lineHeight: 24,
    },
    actions: {
        marginTop: 'auto',
    },
    button: {
        marginBottom: spacing.md,
    },
    lowConfidenceContainer: {
        backgroundColor: '#FFF3E0',
        padding: spacing.md,
        borderRadius: spacing.md,
        marginBottom: spacing.lg,
        borderWidth: 1,
        borderColor: '#FFB74D',
    },
    lowConfidenceText: {
        color: '#E65100',
        fontSize: typography.size.body,
        lineHeight: 20,
    },
    advancedBtn: {
        marginTop: spacing.md,
    },
    advancedContainer: {
        marginTop: spacing.md,
        paddingTop: spacing.md,
        borderTopWidth: 1,
        borderTopColor: colors.neutral.border,
    },
    advancedHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: spacing.sm,
    },
    advancedTitle: {
        fontSize: typography.size.body,
        fontWeight: typography.weight.bold,
        color: colors.primary.main,
        marginLeft: spacing.xs,
    },
    advancedText: {
        fontSize: typography.size.body,
        color: colors.neutral.textPrimary,
        lineHeight: 24,
    },
    productsSection: {
        marginBottom: spacing.xl,
    },
    productsHeaderRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: spacing.md,
    },
    viewMoreBtn: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    viewMoreText: {
        fontSize: typography.size.body,
        fontWeight: typography.weight.semibold,
        color: colors.primary.main,
        marginRight: spacing.xs,
    },
    productsScroll: {
        paddingRight: spacing.lg,
    },
    productCard: {
        width: 140,
        backgroundColor: colors.neutral.surface,
        borderRadius: borderRadius.lg,
        padding: spacing.sm,
        marginRight: spacing.md,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 2,
        elevation: 2,
    },
    productImage: {
        width: '100%',
        height: 100,
        resizeMode: 'contain',
        marginBottom: spacing.sm,
    },
    productName: {
        fontSize: typography.size.caption,
        fontWeight: typography.weight.semibold,
        color: colors.neutral.textPrimary,
        marginBottom: spacing.xs,
    },
    productPrice: {
        fontSize: typography.size.body,
        fontWeight: typography.weight.bold,
        color: colors.primary.main,
    }
});
