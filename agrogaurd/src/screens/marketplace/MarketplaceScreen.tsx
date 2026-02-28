
import React, { useEffect, useState } from 'react';
import {
    View, Text, StyleSheet, ScrollView, TouchableOpacity,
    Linking, ActivityIndicator, Image
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography, borderRadius } from '../../theme';
import { BACKEND_URL } from '../../services/api/ApiClient';

// ─── Placeholder Data ────────────────────────────────────────────────
const SEED_PRODUCTS = {
    rice: [
        {
            id: 's1', name: 'Swarna Sub-1 Rice Seeds', brand: 'ICAR Certified',
            desc: 'Flood-tolerant variety, ideal for Konkan & Vidarbha. Yield: 5–6 t/ha.',
            price: '₹120/kg', badge: '⭐ Top Pick', agribidUrl: 'https://agribid.com/search?q=swarna+sub1+rice+seeds',
            img: 'https://placehold.co/80x80/4CAF50/fff?text=🌾'
        },
        {
            id: 's2', name: 'Karjat-3 Rice Seeds', brand: 'KVK Maharashtra',
            desc: 'Salt & drought tolerant. Recommended for Coastal Konkan region.',
            price: '₹90/kg', badge: '🌿 Local Variety', agribidUrl: 'https://agribid.com/search?q=karjat+3+rice',
            img: 'https://placehold.co/80x80/388E3C/fff?text=🌱'
        },
    ],
    wheat: [
        {
            id: 's3', name: 'GW 496 Wheat Seeds', brand: 'GAU Certified',
            desc: 'Heat tolerant, perfect for late-sown conditions in Nashik & Marathwada. Yield: 4–5 t/ha.',
            price: '₹65/kg', badge: '🔥 Heat Tolerant', agribidUrl: 'https://agribid.com/search?q=gw496+wheat+seeds',
            img: 'https://placehold.co/80x80/FFC107/fff?text=🌾'
        },
        {
            id: 's4', name: 'MACS 6222 Wheat Seeds', brand: 'AGRI-MCS',
            desc: 'Drought tolerant, ideal for Marathwada black soil. Sulfur-responsive variety.',
            price: '₹58/kg', badge: '🏆 Marathwada Pick', agribidUrl: 'https://agribid.com/search?q=macs+6222+wheat',
            img: 'https://placehold.co/80x80/FF9800/fff?text=🌿'
        },
    ],
    sugarcane: [
        {
            id: 's5', name: 'Co 86032 Sugarcane Setts', brand: 'VSIFT Pune',
            desc: 'High sucrose content. Best for Pune/Satara belt. Adsali crop.',
            price: '₹3,200/quintal', badge: '🍬 High Sugar', agribidUrl: 'https://agribid.com/search?q=co86032+sugarcane',
            img: 'https://placehold.co/80x80/9C27B0/fff?text=🎋'
        },
        {
            id: 's6', name: 'Phule 265 Sugarcane', brand: 'MPKV Rahuri',
            desc: 'Drought tolerant, excellent for Marathwada black soil. Trash mulching recommended.',
            price: '₹2,800/quintal', badge: '💧 Drought Proof', agribidUrl: 'https://agribid.com/search?q=phule+265+sugarcane',
            img: 'https://placehold.co/80x80/673AB7/fff?text=🌿'
        },
    ],
};

const PESTICIDES = [
    {
        id: 'p1', name: 'Propiconazole 25% EC', type: 'Fungicide',
        use: 'Wheat: Brown & Yellow Rust control. Spray 0.1% solution at first appearance of pustules.',
        dose: '200 ml/acre', price: '₹280/250ml',
        agribidUrl: 'https://agribid.com/search?q=propiconazole+fungicide',
    },
    {
        id: 'p2', name: 'Chlorpyrifos 20% EC', type: 'Insecticide',
        use: 'Sugarcane: Pyrilla (hopper) control. Spray 2.5 L/ha when 2+ hoppers/leaf.',
        dose: '300 ml/acre', price: '₹190/500ml',
        agribidUrl: 'https://agribid.com/search?q=chlorpyrifos+insecticide',
    },
    {
        id: 'p3', name: 'Mancozeb 75% WP', type: 'Fungicide',
        use: 'Rice: Blast & Brown spot control. Apply at tillering and panicle initiation stages.',
        dose: '400 g/acre', price: '₹120/500g',
        agribidUrl: 'https://agribid.com/search?q=mancozeb+rice+fungicide',
    },
    {
        id: 'p4', name: 'Imidacloprid 17.8% SL', type: 'Insecticide',
        use: 'Rice/Wheat: Sucking pest control (BPH, Aphids). Seed treatment or foliar.',
        dose: '100 ml/acre', price: '₹340/250ml',
        agribidUrl: 'https://agribid.com/search?q=imidacloprid+pesticide',
    },
];

const FERTILIZERS = [
    {
        id: 'f1', name: 'DAP (Di-Ammonium Phosphate)', grade: '18:46:0',
        use: 'Basal dose for Wheat & Rice. Apply 120 kg/ha before planting.',
        price: '₹1,350/50kg bag',
        agribidUrl: 'https://agribid.com/search?q=DAP+fertilizer',
    },
    {
        id: 'f2', name: 'Muriate of Potash (MOP)', grade: '0:0:60',
        use: 'Boosts sugarcane sucrose content. Apply 100 kg/ha at 5th month.',
        price: '₹900/50kg bag',
        agribidUrl: 'https://agribid.com/search?q=potash+fertilizer',
    },
    {
        id: 'f3', name: 'Urea 46% N', grade: '46:0:0',
        use: 'Top dress Nitrogen for all crops. Split application — 3 doses for wheat.',
        price: '₹280/45kg bag',
        agribidUrl: 'https://agribid.com/search?q=urea+fertilizer',
    },
    {
        id: 'f4', name: 'Azospirillum Biofertilizer', grade: 'Organic — N-fixing bacteria',
        use: 'Rice seed treatment before transplanting. Saves 25 kg/ha of Urea.',
        price: '₹65/500g pack',
        agribidUrl: 'https://agribid.com/search?q=azospirillum+biofertilizer',
    },
    {
        id: 'f5', name: 'Gypsum (Calcium Sulphate)', grade: '0:0:0 + S 16%',
        use: 'Wheat in alkaline black soils (pH>8). Apply 200-400 kg/ha before sowing.',
        price: '₹210/50kg bag',
        agribidUrl: 'https://agribid.com/search?q=gypsum+soil+amendment',
    },
];

// ─── Tab Types ────────────────────────────────────────────────────────
type TabType = 'seeds' | 'pesticides' | 'fertilizers';

export default function MarketplaceScreen() {
    const navigation = useNavigation<any>();
    const [tab, setTab] = useState<TabType>('seeds');
    const [userCrop, setUserCrop] = useState('rice');
    const [farmArea, setFarmArea] = useState<number>(1);
    const [weather, setWeather] = useState<any>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadContext();
    }, []);

    const loadContext = async () => {
        try {
            const settings = await AsyncStorage.getItem('user_settings');
            if (settings) {
                const p = JSON.parse(settings);
                const crop = (p.crop || p.crops?.[0] || 'rice').toLowerCase();
                setUserCrop(crop);
                if (p.farm_area) setFarmArea(parseFloat(p.farm_area) || 1);
            }
            // Attempt to get current weather from backend for context banner
            // (non-blocking)
        } catch (e) {
            console.log('Marketplace context load error:', e);
        } finally {
            setLoading(false);
        }
    };

    const handleAgribidLink = (url: string) => {
        Linking.openURL(url).catch(() => {
            Linking.openURL('https://agribid.com');
        });
    };

    const seedData = SEED_PRODUCTS[(userCrop as keyof typeof SEED_PRODUCTS)] || SEED_PRODUCTS['rice'];
    const cropLabel = userCrop.charAt(0).toUpperCase() + userCrop.slice(1);

    const TabPill = ({ id, label, icon }: { id: TabType; label: string; icon: any }) => (
        <TouchableOpacity
            style={[styles.tabPill, tab === id && styles.tabPillActive]}
            onPress={() => setTab(id)}
        >
            <Ionicons name={icon} size={16} color={tab === id ? '#fff' : colors.neutral.textSecondary} />
            <Text style={[styles.tabText, tab === id && styles.tabTextActive]}>{label}</Text>
        </TouchableOpacity>
    );

    return (
        <View style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                    <Ionicons name="arrow-back" size={24} color="#fff" />
                </TouchableOpacity>
                <View>
                    <Text style={styles.headerTitle}>🛒 Marketplace</Text>
                    <Text style={styles.headerSub}>Personalised for {cropLabel} · {farmArea} ha</Text>
                </View>
                <View style={{ width: 36 }} />
            </View>

            {/* Context Banner */}
            <View style={styles.contextBanner}>
                <Ionicons name="information-circle-outline" size={16} color="#1565C0" />
                <Text style={styles.contextText}>
                    Showing recommendations for <Text style={{ fontWeight: 'bold' }}>{cropLabel}</Text> on <Text style={{ fontWeight: 'bold' }}>{farmArea} hectare(s)</Text> in Maharashtra.
                </Text>
            </View>

            {/* Tab pills */}
            <View style={styles.tabRow}>
                <TabPill id="seeds" label="Seeds" icon="leaf-outline" />
                <TabPill id="pesticides" label="Pesticides" icon="bug-outline" />
                <TabPill id="fertilizers" label="Fertilizers" icon="flask-outline" />
            </View>

            <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
                {loading ? (
                    <ActivityIndicator style={{ marginTop: 60 }} color={colors.primary.main} />
                ) : (
                    <>
                        {/* ── Seeds Tab ── */}
                        {tab === 'seeds' && (
                            <View>
                                <View style={styles.agribidBanner}>
                                    <Text style={styles.agribidTitle}>🔗 Powered by AgriBid</Text>
                                    <Text style={styles.agribidSub}>
                                        Links open product listings on AgriBid platform — India's agri marketplace.
                                    </Text>
                                </View>
                                {seedData.map((item) => (
                                    <View key={item.id} style={styles.productCard}>
                                        <View style={styles.cardRow}>
                                            <View style={styles.productIcon}>
                                                <Text style={{ fontSize: 30 }}>🌾</Text>
                                            </View>
                                            <View style={styles.productInfo}>
                                                <Text style={styles.productName}>{item.name}</Text>
                                                <Text style={styles.productBrand}>{item.brand}</Text>
                                                {item.badge ? <View style={styles.badge}><Text style={styles.badgeText}>{item.badge}</Text></View> : null}
                                            </View>
                                            <Text style={styles.productPrice}>{item.price}</Text>
                                        </View>
                                        <Text style={styles.productDesc}>{item.desc}</Text>
                                        <TouchableOpacity
                                            style={styles.agribidBtn}
                                            onPress={() => handleAgribidLink(item.agribidUrl)}
                                        >
                                            <Ionicons name="open-outline" size={16} color="#fff" />
                                            <Text style={styles.agribidBtnText}>View on AgriBid</Text>
                                        </TouchableOpacity>
                                    </View>
                                ))}
                            </View>
                        )}

                        {/* ── Pesticides Tab ── */}
                        {tab === 'pesticides' && (
                            <View>
                                {PESTICIDES.map((item) => (
                                    <View key={item.id} style={styles.productCard}>
                                        <View style={styles.cardRow}>
                                            <View style={[styles.productIcon, { backgroundColor: '#FFF3E0' }]}>
                                                <Text style={{ fontSize: 28 }}>🧪</Text>
                                            </View>
                                            <View style={styles.productInfo}>
                                                <Text style={styles.productName}>{item.name}</Text>
                                                <View style={[styles.badge, { backgroundColor: item.type === 'Fungicide' ? '#E3F2FD' : '#F3E5F5' }]}>
                                                    <Text style={[styles.badgeText, { color: item.type === 'Fungicide' ? '#1565C0' : '#6A1B9A' }]}>
                                                        {item.type}
                                                    </Text>
                                                </View>
                                            </View>
                                            <Text style={styles.productPrice}>{item.price}</Text>
                                        </View>
                                        <Text style={styles.productDesc}>{item.use}</Text>
                                        <Text style={styles.doseText}>Dose: {item.dose}</Text>
                                        <TouchableOpacity
                                            style={styles.agribidBtn}
                                            onPress={() => handleAgribidLink(item.agribidUrl)}
                                        >
                                            <Ionicons name="open-outline" size={16} color="#fff" />
                                            <Text style={styles.agribidBtnText}>View on AgriBid</Text>
                                        </TouchableOpacity>
                                    </View>
                                ))}
                            </View>
                        )}

                        {/* ── Fertilizers Tab ── */}
                        {tab === 'fertilizers' && (
                            <View>
                                {FERTILIZERS.map((item) => (
                                    <View key={item.id} style={styles.productCard}>
                                        <View style={styles.cardRow}>
                                            <View style={[styles.productIcon, { backgroundColor: '#E8F5E9' }]}>
                                                <Text style={{ fontSize: 28 }}>🌿</Text>
                                            </View>
                                            <View style={styles.productInfo}>
                                                <Text style={styles.productName}>{item.name}</Text>
                                                <Text style={styles.productBrand}>{item.grade}</Text>
                                            </View>
                                            <Text style={styles.productPrice}>{item.price}</Text>
                                        </View>
                                        <Text style={styles.productDesc}>{item.use}</Text>
                                        <TouchableOpacity
                                            style={[styles.agribidBtn, { backgroundColor: '#388E3C' }]}
                                            onPress={() => handleAgribidLink(item.agribidUrl)}
                                        >
                                            <Ionicons name="open-outline" size={16} color="#fff" />
                                            <Text style={styles.agribidBtnText}>View on AgriBid</Text>
                                        </TouchableOpacity>
                                    </View>
                                ))}
                            </View>
                        )}

                        <View style={styles.disclaimer}>
                            <Ionicons name="alert-circle-outline" size={14} color={colors.neutral.textSecondary} />
                            <Text style={styles.disclaimerText}>
                                Product links open on AgriBid.com. Prices are indicative and may vary.
                                Always verify pesticide usage with your local KVK or agricultural officer.
                            </Text>
                        </View>
                    </>
                )}
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.neutral.background },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: spacing.md,
        paddingTop: 56,
        paddingBottom: spacing.md,
        backgroundColor: colors.primary.main,
    },
    backBtn: { padding: 4 },
    headerTitle: {
        fontSize: typography.size.h3,
        fontWeight: typography.weight.bold,
        color: '#fff',
    },
    headerSub: { fontSize: typography.size.caption, color: 'rgba(255,255,255,0.85)' },
    contextBanner: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#E3F2FD',
        paddingHorizontal: spacing.md,
        paddingVertical: 10,
        gap: 6,
    },
    contextText: { flex: 1, fontSize: typography.size.caption, color: '#1565C0', lineHeight: 18 },
    tabRow: {
        flexDirection: 'row',
        padding: spacing.md,
        gap: 8,
        backgroundColor: '#fff',
        borderBottomWidth: 1,
        borderBottomColor: colors.neutral.border,
    },
    tabPill: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        paddingHorizontal: spacing.md,
        paddingVertical: 8,
        borderRadius: 20,
        backgroundColor: colors.neutral.background,
        borderWidth: 1,
        borderColor: colors.neutral.border,
    },
    tabPillActive: { backgroundColor: colors.primary.main, borderColor: colors.primary.main },
    tabText: { fontSize: typography.size.small, color: colors.neutral.textSecondary, fontWeight: '600' },
    tabTextActive: { color: '#fff' },
    scroll: { padding: spacing.md, paddingBottom: 40 },
    agribidBanner: {
        backgroundColor: '#E8F5E9',
        borderRadius: borderRadius.md,
        padding: spacing.md,
        marginBottom: spacing.md,
        borderLeftWidth: 4,
        borderLeftColor: colors.primary.main,
    },
    agribidTitle: { fontWeight: typography.weight.bold, color: colors.primary.main, marginBottom: 2 },
    agribidSub: { fontSize: typography.size.caption, color: colors.neutral.textSecondary },
    productCard: {
        backgroundColor: '#fff',
        borderRadius: borderRadius.md,
        padding: spacing.md,
        marginBottom: spacing.md,
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.08,
        shadowRadius: 3,
    },
    cardRow: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: spacing.sm, gap: spacing.sm },
    productIcon: {
        width: 56, height: 56,
        borderRadius: borderRadius.sm,
        backgroundColor: '#F1F8E9',
        justifyContent: 'center', alignItems: 'center',
    },
    productInfo: { flex: 1 },
    productName: {
        fontSize: typography.size.body,
        fontWeight: typography.weight.bold,
        color: colors.neutral.textPrimary,
        marginBottom: 2,
    },
    productBrand: { fontSize: typography.size.caption, color: colors.neutral.textSecondary },
    productPrice: {
        fontSize: typography.size.body,
        fontWeight: typography.weight.bold,
        color: colors.primary.main,
        textAlign: 'right',
    },
    badge: {
        alignSelf: 'flex-start',
        marginTop: 4,
        backgroundColor: '#FFF9C4',
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 10,
    },
    badgeText: { fontSize: 10, fontWeight: 'bold', color: '#F57F17' },
    productDesc: {
        fontSize: typography.size.caption,
        color: colors.neutral.textSecondary,
        lineHeight: 18,
        marginBottom: spacing.sm,
    },
    doseText: {
        fontSize: typography.size.caption,
        color: '#E65100',
        fontWeight: '600',
        marginBottom: spacing.sm,
    },
    agribidBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        backgroundColor: colors.primary.main,
        paddingVertical: 10,
        borderRadius: borderRadius.md,
    },
    agribidBtnText: { color: '#fff', fontWeight: typography.weight.bold, fontSize: typography.size.small },
    disclaimer: {
        flexDirection: 'row',
        gap: 6,
        paddingVertical: spacing.md,
    },
    disclaimerText: {
        flex: 1,
        fontSize: typography.size.caption,
        color: colors.neutral.textSecondary,
        lineHeight: 18,
    },
});
