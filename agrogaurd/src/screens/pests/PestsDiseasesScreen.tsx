
import React, { useEffect, useState } from 'react';
import {
    View, Text, StyleSheet, ScrollView, TouchableOpacity,
    ActivityIndicator
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography, borderRadius } from '../../theme';
import { BACKEND_URL } from '../../services/api/ApiClient';

// ─── Pest & Disease Knowledge Base ───────────────────────────────────────────
// Each pest/disease has id, name, type, symptoms, conditions that favour it,
// favourable weather (hot/cool/humid/dry), and management tips.

type WeatherFavour = 'hot' | 'cool' | 'humid' | 'dry' | 'rainy' | 'any';

interface PestDisease {
    id: string;
    name: string;
    localName?: string;
    type: 'Fungal' | 'Bacterial' | 'Viral' | 'Insect' | 'Nematode';
    icon: string;
    symptoms: string;
    weatherFavours: WeatherFavour[];
    tempRange: [number, number]; // °C range where risk is HIGH
    humidityMin: number;         // min humidity % for risk
    management: string;
    severity: 'High' | 'Medium' | 'Low';
}

const PEST_DISEASE_DB: Record<string, PestDisease[]> = {
    rice: [
        {
            id: 'r1', name: 'Blast', localName: 'Karpa / Panikrami',
            type: 'Fungal', icon: '🍄',
            symptoms: 'Diamond-shaped lesions with grey centre and brown margin on leaves. Neck blast causes white empty panicles.',
            weatherFavours: ['humid', 'cool', 'rainy'],
            tempRange: [20, 28], humidityMin: 80,
            management: 'Spray Tricyclazole 75WP @ 6g/pump or Mancozeb 75WP @ 25g/pump. Avoid excess Nitrogen.',
            severity: 'High',
        },
        {
            id: 'r2', name: 'Brown Plant Hopper (BPH)', localName: 'Dhamsa / Nayi',
            type: 'Insect', icon: '🦗',
            symptoms: 'Hopperburn — yellowing and drying of plants starting from base. Plants collapse in circular patches.',
            weatherFavours: ['humid', 'hot'],
            tempRange: [26, 35], humidityMin: 70,
            management: 'Spray Imidacloprid 17.8SL @ 5ml/pump at base of plant. Avoid dense planting.',
            severity: 'High',
        },
        {
            id: 'r3', name: 'Sheath Blight', localName: 'Kand Sadna',
            type: 'Fungal', icon: '🍂',
            symptoms: 'Oval or irregular greenish-grey lesions on leaf sheaths that later turn straw-colored with brown borders.',
            weatherFavours: ['humid', 'hot', 'rainy'],
            tempRange: [28, 35], humidityMin: 85,
            management: 'Spray Validamycin 3L @ 2ml/L or Hexaconazole 5EC @ 2ml/L. Avoid excessive irrigation.',
            severity: 'Medium',
        },
        {
            id: 'r4', name: 'Stem Borer', localName: 'Khand Kidat',
            type: 'Insect', icon: '🐛',
            symptoms: 'Dead heart symptom at tillering stage. White ear symptom at heading stage.',
            weatherFavours: ['humid', 'any'],
            tempRange: [24, 34], humidityMin: 60,
            management: 'Apply Carbofuran 3G @ 17kg/ha. Use light traps. Coarsar 0.3GR can also be applied.',
            severity: 'Medium',
        },
        {
            id: 'r5', name: 'False Smut', localName: 'Banot Rog',
            type: 'Fungal', icon: '🟤',
            symptoms: 'Individual grains are converted into masses of olive-green spore balls (chlamydospores) in panicle.',
            weatherFavours: ['humid', 'rainy', 'cool'],
            tempRange: [22, 30], humidityMin: 80,
            management: 'Spray Propiconazole 25EC @ 1ml/L at boot stage. Avoid dense plantation.',
            severity: 'Low',
        },
    ],
    wheat: [
        {
            id: 'w1', name: 'Yellow Rust', localName: 'Pili Gheri',
            type: 'Fungal', icon: '🟡',
            symptoms: 'Stripe of yellow/orange pustules arranged in rows along leaves. Pustules rupture and release yellow spores.',
            weatherFavours: ['cool', 'humid'],
            tempRange: [10, 22], humidityMin: 70,
            management: 'Spray Propiconazole 25EC @ 1ml/L or Tebuconazole 25WG @ 1g/L. Apply on first appearance.',
            severity: 'High',
        },
        {
            id: 'w2', name: 'Brown Rust', localName: 'Tambdi Gheri',
            type: 'Fungal', icon: '🟤',
            symptoms: 'Round to oval orange-brown pustules scattered on leaves and leaf sheaths.',
            weatherFavours: ['cool', 'humid'],
            tempRange: [15, 25], humidityMin: 65,
            management: 'Spray Mancozeb 75WP @ 25g/pump or Propiconazole 25EC @ 1ml/L.',
            severity: 'High',
        },
        {
            id: 'w3', name: 'Aphids', localName: 'Mawa / Mavi',
            type: 'Insect', icon: '🐜',
            symptoms: 'Clusters of tiny green/black insects on young leaves and spikes. Yellowing and curling of leaves. Honey dew causes sooty mold.',
            weatherFavours: ['cool', 'dry'],
            tempRange: [10, 20], humidityMin: 40,
            management: 'Spray Imidacloprid 17.8SL @ 0.5ml/L or Dimethoate 30EC @ 1.5ml/L. Natural enemies like ladybird beetles help.',
            severity: 'Medium',
        },
        {
            id: 'w4', name: 'Loose Smut', localName: 'Khula Kanda',
            type: 'Fungal', icon: '⚫',
            symptoms: 'Entire ear replaced by a mass of dark olivaceous powdery spores, enclosed initially in a silvery membrane.',
            weatherFavours: ['humid', 'any'],
            tempRange: [16, 22], humidityMin: 50,
            management: 'Seed treatment with Carboxin + Thiram @ 2.5g/kg seed. Rogue infected plants before spore release.',
            severity: 'Medium',
        },
        {
            id: 'w5', name: 'Karnal Bunt', localName: 'Karnal Bunt',
            type: 'Fungal', icon: '🔴',
            symptoms: 'Partial infection of grains. Infected grains have fish-like smell and black powdery mass partially filling the seed.',
            weatherFavours: ['cool', 'humid', 'rainy'],
            tempRange: [18, 24], humidityMin: 75,
            management: 'Seed treatment with Carboxin 37.5% + Thiram 37.5% @ 3g/kg. Use resistant varieties.',
            severity: 'High',
        },
    ],
    sugarcane: [
        {
            id: 's1', name: 'Red Rot', localName: 'Raktakund Rog',
            type: 'Fungal', icon: '🔴',
            symptoms: 'Reddening and rotting of internal cane tissue with alternating white patches. Sour smell and wilting of top leaves.',
            weatherFavours: ['hot', 'humid', 'rainy'],
            tempRange: [28, 38], humidityMin: 75,
            management: 'No chemical cure. Use disease-free seed setts. Treat setts in Carbendazim 0.1% before planting. Destroy infected crop.',
            severity: 'High',
        },
        {
            id: 's2', name: 'Pyrilla (Hopper)', localName: 'Pyrilla',
            type: 'Insect', icon: '🦟',
            symptoms: 'Both nymphs and adults suck sap from leaf undersides. Leaves turn yellow, dry and sooty mold grows on honeydew.',
            weatherFavours: ['hot', 'dry'],
            tempRange: [28, 40], humidityMin: 30,
            management: 'Spray Chlorpyrifos 20EC @ 2.5 L/ha or Dimethoate 30EC @ 2L/ha. Release Epiricania melanoleuca parasitoid.',
            severity: 'High',
        },
        {
            id: 's3', name: 'Top Borer', localName: 'Shendya Kidat',
            type: 'Insect', icon: '🐛',
            symptoms: 'Dead heart in young plants. Shot holes in leaves. Larvae bore into growing shoots causing characteristic dead heart.',
            weatherFavours: ['humid', 'rainy'],
            tempRange: [26, 36], humidityMin: 70,
            management: 'Release Trichogramma cards @ 50,000 eggs/ha. Spray Chlorantraniliprole 18.5 SC @ 150ml/acre.',
            severity: 'Medium',
        },
        {
            id: 's4', name: 'Wilt', localName: 'Mlavne Rog',
            type: 'Fungal', icon: '🍂',
            symptoms: 'Spindle-shaped cavities with purplish red discoloration inside stalks. Yellowing and wilting of leaves.',
            weatherFavours: ['hot', 'dry'],
            tempRange: [28, 42], humidityMin: 20,
            management: 'Use disease-free setts. Treat with Carbendazim. Ensure good drainage in waterlogged fields.',
            severity: 'Medium',
        },
        {
            id: 's5', name: 'Grassy Shoot Disease', localName: 'Gavatvade Rog',
            type: 'Viral', icon: '🌿',
            symptoms: 'Plants produce numerous thin, grassy tillers. Leaves are pale, narrow and chlorotic. No economical yield.',
            weatherFavours: ['humid', 'any'],
            tempRange: [22, 35], humidityMin: 60,
            management: 'No cure. Use certified disease-free setts. Heat treat setts at 54°C for 2.5 hours. Rogue infected plants.',
            severity: 'High',
        },
    ],
};

// ─── Weather risk scorer ──────────────────────────────────────────────────────
function calcRiskScore(pd: PestDisease, temp: number, humidity: number, condition: string): number {
    let score = 0;
    const condLower = condition.toLowerCase();

    // Temperature match (0–40 pts)
    if (temp >= pd.tempRange[0] && temp <= pd.tempRange[1]) score += 40;
    else if (Math.abs(temp - pd.tempRange[0]) <= 4 || Math.abs(temp - pd.tempRange[1]) <= 4) score += 20;

    // Humidity (0–30 pts)
    if (humidity >= pd.humidityMin) score += 30;
    else if (humidity >= pd.humidityMin - 15) score += 15;

    // Condition keyword match (0–30 pts)
    const weatherMatches: Record<WeatherFavour, string[]> = {
        humid: ['humid', 'rain', 'shower', 'overcast', 'mist', 'fog'],
        hot: ['sunny', 'clear', 'hot', 'haze'],
        cool: ['cloudy', 'cool', 'cold', 'overcast'],
        rainy: ['rain', 'drizzle', 'shower', 'thunderstorm'],
        dry: ['sunny', 'clear', 'dry', 'hot'],
        any: [],
    };
    for (const favour of pd.weatherFavours) {
        if (favour === 'any') { score += 20; break; }
        if (weatherMatches[favour].some(w => condLower.includes(w))) { score += 30; break; }
    }

    return Math.min(score, 100);
}

function riskLabel(score: number) {
    if (score >= 70) return { label: 'HIGH', color: '#C62828', bg: '#FFEBEE' };
    if (score >= 40) return { label: 'MEDIUM', color: '#E65100', bg: '#FFF3E0' };
    return { label: 'LOW', color: '#2E7D32', bg: '#E8F5E9' };
}

// ─── Component ───────────────────────────────────────────────────────────────
export default function PestsDiseasesScreen() {
    const navigation = useNavigation<any>();
    const [userCrop, setUserCrop] = useState('rice');
    const [weather, setWeather] = useState<{ temperature: number; humidity: number; condition: string } | null>(null);
    const [loading, setLoading] = useState(true);
    const [expandedId, setExpandedId] = useState<string | null>(null);

    useEffect(() => { loadData(); }, []);

    const loadData = async () => {
        try {
            const settings = await AsyncStorage.getItem('user_settings');
            if (settings) {
                const p = JSON.parse(settings);
                setUserCrop((p.crop || p.crops?.[0] || 'rice').toLowerCase());
            }
            // Try fetching weather from backend using stored location
            const loc = await AsyncStorage.getItem('user_location');
            if (loc) {
                const { lat, lon } = JSON.parse(loc);
                const resp = await fetch(`${BACKEND_URL}/api/weather?lat=${lat}&lon=${lon}`);
                if (resp.ok) setWeather(await resp.json());
            }
        } catch (e) {
            console.log('PD load error:', e);
        } finally {
            setLoading(false);
        }
    };

    const cropKey = (userCrop as keyof typeof PEST_DISEASE_DB) in PEST_DISEASE_DB ? userCrop as keyof typeof PEST_DISEASE_DB : 'rice';
    const allPDs = PEST_DISEASE_DB[cropKey] || [];
    const cropLabel = userCrop.charAt(0).toUpperCase() + userCrop.slice(1);

    // Score all pests if we have weather; else score = 0
    const scored = allPDs.map(pd => ({
        ...pd,
        riskScore: weather
            ? calcRiskScore(pd, weather.temperature, weather.humidity, weather.condition)
            : 0,
    })).sort((a, b) => b.riskScore - a.riskScore);

    const atRisk = scored.filter(p => p.riskScore >= 40);
    const others = scored.filter(p => p.riskScore < 40);

    const PestCard = ({ item, elevated }: { item: typeof scored[0]; elevated?: boolean }) => {
        const risk = riskLabel(item.riskScore);
        const isExpanded = expandedId === item.id;

        return (
            <TouchableOpacity
                style={[styles.card, elevated && { borderLeftWidth: 4, borderLeftColor: risk.color }]}
                onPress={() => setExpandedId(isExpanded ? null : item.id)}
                activeOpacity={0.85}
            >
                <View style={styles.cardHeader}>
                    <Text style={styles.cardIcon}>{item.icon}</Text>
                    <View style={styles.cardTitleBlock}>
                        <Text style={styles.cardName}>{item.name}</Text>
                        {item.localName && <Text style={styles.localName}>{item.localName}</Text>}
                        <View style={styles.tagRow}>
                            <View style={[styles.typeTag, { backgroundColor: item.type === 'Fungal' ? '#E3F2FD' : item.type === 'Insect' ? '#FFF3E0' : item.type === 'Bacterial' ? '#F3E5F5' : '#E8F5E9' }]}>
                                <Text style={[styles.typeTagText, { color: item.type === 'Fungal' ? '#1565C0' : item.type === 'Insect' ? '#E65100' : item.type === 'Bacterial' ? '#6A1B9A' : '#2E7D32' }]}>{item.type}</Text>
                            </View>
                            <View style={[styles.severityTag, { backgroundColor: item.severity === 'High' ? '#FFEBEE' : item.severity === 'Medium' ? '#FFF3E0' : '#E8F5E9' }]}>
                                <Text style={[styles.severityTagText, { color: item.severity === 'High' ? '#C62828' : item.severity === 'Medium' ? '#E65100' : '#2E7D32' }]}>⚠️ {item.severity} Severity</Text>
                            </View>
                        </View>
                    </View>
                    {weather && (
                        <View style={[styles.riskBadge, { backgroundColor: risk.bg }]}>
                            <Text style={[styles.riskBadgeText, { color: risk.color }]}>{item.riskScore}%</Text>
                            <Text style={[styles.riskBadgeLabel, { color: risk.color }]}>{risk.label}</Text>
                        </View>
                    )}
                </View>

                {isExpanded && (
                    <View style={styles.expanded}>
                        <Text style={styles.sectionLabel}>🔍 Symptoms</Text>
                        <Text style={styles.detailText}>{item.symptoms}</Text>
                        <Text style={styles.sectionLabel}>☁️ Favourable Conditions</Text>
                        <Text style={styles.detailText}>
                            Temperature: {item.tempRange[0]}–{item.tempRange[1]}°C · Humidity ≥ {item.humidityMin}%
                            {'\n'}Favours: {item.weatherFavours.map(f => f.charAt(0).toUpperCase() + f.slice(1)).join(', ')} weather
                        </Text>
                        <Text style={styles.sectionLabel}>💊 Management</Text>
                        <Text style={styles.detailText}>{item.management}</Text>
                    </View>
                )}

                <View style={styles.expandHint}>
                    <Ionicons name={isExpanded ? 'chevron-up' : 'chevron-down'} size={16} color={colors.neutral.textSecondary} />
                    <Text style={styles.expandHintText}>{isExpanded ? 'Show less' : 'View details'}</Text>
                </View>
            </TouchableOpacity>
        );
    };

    return (
        <View style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()}>
                    <Ionicons name="arrow-back" size={24} color="#fff" />
                </TouchableOpacity>
                <View>
                    <Text style={styles.headerTitle}>🐛 Pests & Diseases</Text>
                    <Text style={styles.headerSub}>{cropLabel} — Maharashtra</Text>
                </View>
                <View style={{ width: 24 }} />
            </View>

            {/* Weather strip */}
            {weather && (
                <View style={styles.weatherStrip}>
                    <Ionicons name={weather.condition.toLowerCase().includes('rain') ? 'rainy-outline' : 'partly-sunny-outline'} size={18} color="#1565C0" />
                    <Text style={styles.weatherText}>
                        Current: <Text style={{ fontWeight: 'bold' }}>{weather.condition}</Text> · {weather.temperature}°C · Humidity {weather.humidity}%
                    </Text>
                </View>
            )}

            {loading ? (
                <ActivityIndicator style={{ marginTop: 80 }} color={colors.primary.main} size="large" />
            ) : (
                <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
                    {/* At-risk section */}
                    {weather && atRisk.length > 0 && (
                        <View>
                            <View style={styles.sectionHeaderRow}>
                                <Ionicons name="warning" size={18} color="#C62828" />
                                <Text style={[styles.sectionHeader, { color: '#C62828' }]}>
                                    At Risk Right Now ({atRisk.length})
                                </Text>
                            </View>
                            <Text style={styles.sectionDesc}>
                                These diseases/pests are likely given today's weather conditions. Check your field!
                            </Text>
                            {atRisk.map(item => <PestCard key={item.id} item={item} elevated />)}
                        </View>
                    )}

                    {/* No risk banner when weather available */}
                    {weather && atRisk.length === 0 && (
                        <View style={styles.safeCard}>
                            <Ionicons name="shield-checkmark" size={32} color="#2E7D32" />
                            <Text style={styles.safeTitle}>Low Risk Today</Text>
                            <Text style={styles.safeDesc}>
                                Current weather conditions don't strongly favour major threats for {cropLabel}. Continue regular scouting.
                            </Text>
                        </View>
                    )}

                    {/* All pests/diseases */}
                    <View style={styles.sectionHeaderRow}>
                        <Ionicons name="library-outline" size={18} color={colors.neutral.textPrimary} />
                        <Text style={styles.sectionHeader}>
                            {weather ? `Other ${cropLabel} Threats` : `${cropLabel} Pest & Disease Guide`}
                        </Text>
                    </View>
                    {!weather && (
                        <Text style={styles.sectionDesc}>Risk scores unavailable — location/weather not loaded. Showing general reference.</Text>
                    )}
                    {(weather ? others : scored).map(item => <PestCard key={item.id} item={item} />)}

                    {/* Disclaimer */}
                    <View style={styles.disclaimer}>
                        <Ionicons name="alert-circle-outline" size={14} color={colors.neutral.textSecondary} />
                        <Text style={styles.disclaimerText}>
                            Risk scores are weather-based estimates. Always scout your field and consult your local KVK agronomist for confirmation.
                        </Text>
                    </View>
                </ScrollView>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.neutral.background },
    header: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
        paddingHorizontal: spacing.md, paddingTop: 56, paddingBottom: spacing.md,
        backgroundColor: '#37474F',
    },
    headerTitle: { fontSize: typography.size.h3, fontWeight: typography.weight.bold, color: '#fff' },
    headerSub: { fontSize: typography.size.caption, color: 'rgba(255,255,255,0.8)' },
    weatherStrip: {
        flexDirection: 'row', alignItems: 'center', gap: 8,
        backgroundColor: '#E3F2FD', paddingHorizontal: spacing.md, paddingVertical: 10,
    },
    weatherText: { flex: 1, fontSize: typography.size.caption, color: '#1565C0' },
    scroll: { padding: spacing.md, paddingBottom: 40 },
    sectionHeaderRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: spacing.md, marginBottom: 4 },
    sectionHeader: {
        fontSize: typography.size.h3, fontWeight: typography.weight.bold,
        color: colors.neutral.textPrimary,
    },
    sectionDesc: { fontSize: typography.size.caption, color: colors.neutral.textSecondary, marginBottom: spacing.sm, lineHeight: 18 },
    card: {
        backgroundColor: '#fff', borderRadius: borderRadius.md,
        padding: spacing.md, marginBottom: spacing.sm,
        elevation: 2, shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.08, shadowRadius: 3,
    },
    cardHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
    cardIcon: { fontSize: 32, marginRight: 4 },
    cardTitleBlock: { flex: 1 },
    cardName: { fontSize: typography.size.body, fontWeight: typography.weight.bold, color: colors.neutral.textPrimary },
    localName: { fontSize: typography.size.caption, color: colors.neutral.textSecondary, fontStyle: 'italic', marginBottom: 4 },
    tagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginTop: 2 },
    typeTag: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 10 },
    typeTagText: { fontSize: 10, fontWeight: 'bold' },
    severityTag: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 10 },
    severityTagText: { fontSize: 10, fontWeight: 'bold' },
    riskBadge: {
        alignItems: 'center', justifyContent: 'center',
        minWidth: 52, paddingVertical: 4, paddingHorizontal: 6, borderRadius: 10,
    },
    riskBadgeText: { fontSize: 16, fontWeight: 'bold' },
    riskBadgeLabel: { fontSize: 8, fontWeight: 'bold', letterSpacing: 0.5 },
    expandHint: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end',
        gap: 2, marginTop: spacing.sm,
    },
    expandHintText: { fontSize: typography.size.caption, color: colors.neutral.textSecondary },
    expanded: {
        marginTop: spacing.sm, borderTopWidth: 1, borderTopColor: colors.neutral.border, paddingTop: spacing.sm,
    },
    sectionLabel: {
        fontSize: typography.size.small, fontWeight: typography.weight.bold,
        color: colors.neutral.textPrimary, marginTop: spacing.sm, marginBottom: 2,
    },
    detailText: { fontSize: typography.size.caption, color: colors.neutral.textSecondary, lineHeight: 19 },
    safeCard: {
        backgroundColor: '#F1F8E9', borderRadius: borderRadius.md,
        padding: spacing.lg, alignItems: 'center', marginBottom: spacing.md, gap: 6,
    },
    safeTitle: { fontSize: typography.size.h3, fontWeight: typography.weight.bold, color: '#2E7D32' },
    safeDesc: { fontSize: typography.size.caption, color: '#388E3C', textAlign: 'center', lineHeight: 18 },
    disclaimer: {
        flexDirection: 'row', gap: 6, paddingTop: spacing.md,
    },
    disclaimerText: { flex: 1, fontSize: typography.size.caption, color: colors.neutral.textSecondary, lineHeight: 18 },
});
