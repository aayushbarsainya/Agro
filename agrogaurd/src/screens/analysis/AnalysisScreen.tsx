
import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
    View, Text, StyleSheet, TextInput, TouchableOpacity,
    ScrollView, KeyboardAvoidingView, Platform, ActivityIndicator,
    Alert, Animated
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { Audio } from 'expo-av';
import { colors, spacing, typography, borderRadius } from '../../theme';
import { BACKEND_URL } from '../../services/api/ApiClient';
import { LinearGradient } from 'expo-linear-gradient';

// Language code map: i18n key → Sarvam BCP code (for display)
const LANG_DISPLAY: Record<string, string> = {
    en: 'English', hi: 'हिंदी', mr: 'मराठी',
    te: 'తెలుగు', ta: 'தமிழ்', kn: 'ಕನ್ನಡ',
};

interface Message {
    id: string;
    role: 'user' | 'assistant';
    content: string;
    isLoading?: boolean;
}

const AssistantScreen = () => {
    const { i18n } = useTranslation();
    const lang = i18n.language?.split('-')[0] || 'en';

    const [messages, setMessages] = useState<Message[]>([]);
    const [input, setInput] = useState('');
    const [sending, setSending] = useState(false);
    const [recording, setRecording] = useState<Audio.Recording | null>(null);
    const [isRecording, setIsRecording] = useState(false);
    const [ttsLoading, setTtsLoading] = useState<string | null>(null);
    const [sound, setSound] = useState<Audio.Sound | null>(null);

    // Farmer context state
    const [ctx, setCtx] = useState<Record<string, any>>({});

    const scrollRef = useRef<ScrollView>(null);
    const pulseAnim = useRef(new Animated.Value(1)).current;

    // Welcome message based on language
    const welcomeMessages: Record<string, string> = {
        en: `👋 Hello! I'm AgroGuard AI, your personal farming assistant.\n\nI know about your farm — ask me anything about your crops, weather, pests, fertilizers or market prices!`,
        mr: `👋 नमस्कार! मी AgroGuard AI आहे, तुमचा शेतीचा मदतनीस.\n\nतुमच्या शेताबद्दल मला माहित आहे — पिके, हवामान, कीड, खते किंवा बाजारभाव याबद्दल विचारा!`,
        hi: `👋 नमस्ते! मैं AgroGuard AI हूं, आपका कृषि सहायक।\n\nआपके खेत के बारे में मुझे जानकारी है — फसल, मौसम, कीट, खाद या बाजार भाव के बारे में पूछें!`,
    };

    useEffect(() => {
        loadContext();
        // Set initial welcome message
        const welcome = welcomeMessages[lang] || welcomeMessages['en'];
        setMessages([{ id: 'welcome', role: 'assistant', content: welcome }]);
    }, []);

    useEffect(() => {
        scrollRef.current?.scrollToEnd({ animated: true });
    }, [messages]);

    // Pulse animation for mic
    useEffect(() => {
        if (isRecording) {
            Animated.loop(
                Animated.sequence([
                    Animated.timing(pulseAnim, { toValue: 1.3, duration: 500, useNativeDriver: true }),
                    Animated.timing(pulseAnim, { toValue: 1, duration: 500, useNativeDriver: true }),
                ])
            ).start();
        } else {
            pulseAnim.setValue(1);
        }
    }, [isRecording]);

    const loadContext = async () => {
        try {
            const settings = await AsyncStorage.getItem('user_settings');
            const p = settings ? JSON.parse(settings) : {};
            const crop = p.crop || p.crops?.[0] || 'Unknown';
            const farmArea = parseFloat(p.farm_area) || null;

            // Try to load cached weather/risk from dashboard
            const cachedWeather = await AsyncStorage.getItem('cached_weather');
            const cachedRisk = await AsyncStorage.getItem('cached_risk');
            const cachedSoil = await AsyncStorage.getItem('cached_soil');
            const cachedLocation = await AsyncStorage.getItem('cached_location');

            const weather = cachedWeather ? JSON.parse(cachedWeather) : {};
            const risk = cachedRisk ? JSON.parse(cachedRisk) : {};
            const soil = cachedSoil ? JSON.parse(cachedSoil) : {};

            setCtx({
                crop,
                farm_area: farmArea,
                soil_type: soil?.soil_type || p.soil_type || null,
                temperature: weather?.temperature || null,
                humidity: weather?.humidity || null,
                weather_condition: weather?.condition || null,
                location: cachedLocation || p.location || 'Maharashtra, India',
                risk_level: risk?.risk_level || null,
                risk_score: risk?.risk_score ? Math.round(risk.risk_score * 100) : null,
                recent_disease: p.last_disease || null,
            });
        } catch (e) {
            console.log('Context load error:', e);
        }
    };

    const sendMessage = async (text: string) => {
        if (!text.trim()) return;
        setSending(true);
        setInput('');

        const userMsg: Message = { id: Date.now().toString(), role: 'user', content: text };
        const loadingMsg: Message = { id: 'loading', role: 'assistant', content: '...', isLoading: true };
        setMessages(prev => [...prev, userMsg, loadingMsg]);

        // Build history (exclude welcome + loading)
        const history = messages
            .filter(m => m.id !== 'welcome' && !m.isLoading)
            .map(m => ({ role: m.role, content: m.content }));

        try {
            const resp = await fetch(`${BACKEND_URL}/api/sarvam/chat`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    message: text,
                    language: lang,
                    history,
                    ...ctx,
                }),
            });

            if (!resp.ok) throw new Error('Chat failed');
            const data = await resp.json();
            const reply = data.reply || '...';

            setMessages(prev => [
                ...prev.filter(m => m.id !== 'loading'),
                { id: Date.now().toString(), role: 'assistant', content: reply },
            ]);
        } catch (e) {
            setMessages(prev => [
                ...prev.filter(m => m.id !== 'loading'),
                { id: 'err', role: 'assistant', content: '⚠️ Could not reach the AI. Please check your connection.' },
            ]);
        } finally {
            setSending(false);
        }
    };

    // ── Voice Input (STT) ──────────────────────────────────────────────────────
    const startRecording = async () => {
        try {
            const { status } = await Audio.requestPermissionsAsync();
            if (status !== 'granted') {
                Alert.alert('Permission needed', 'Microphone access is required for voice input.');
                return;
            }
            await Audio.setAudioModeAsync({ allowsRecordingIOS: true, playsInSilentModeIOS: true });
            const { recording: rec } = await Audio.Recording.createAsync(
                Audio.RecordingOptionsPresets.HIGH_QUALITY
            );
            setRecording(rec);
            setIsRecording(true);
        } catch (e) {
            Alert.alert('Error', 'Could not start recording.');
        }
    };

    const stopRecording = async () => {
        if (!recording) return;
        setIsRecording(false);
        try {
            await recording.stopAndUnloadAsync();
            const uri = recording.getURI();
            setRecording(null);
            if (!uri) return;

            // Upload audio file directly via FormData
            setSending(true);
            const formData = new FormData();
            formData.append('file', { uri, name: 'audio.m4a', type: 'audio/m4a' } as any);
            formData.append('language', lang);

            const resp = await fetch(`${BACKEND_URL}/api/sarvam/stt-upload`, {
                method: 'POST',
                body: formData,
                headers: { 'Content-Type': 'multipart/form-data' },
            });
            if (resp.ok) {
                const data = await resp.json();
                const transcript = data.transcript || '';
                if (transcript) await sendMessage(transcript);
            }
        } catch (e) {
            Alert.alert('Error', 'Voice recognition failed. Please try again.');
        } finally {
            setSending(false);
        }
    };

    // ── Text-to-Speech ─────────────────────────────────────────────────────────
    const speakMessage = async (text: string, msgId: string) => {
        if (ttsLoading) return;
        setTtsLoading(msgId);
        try {
            if (sound) { await sound.unloadAsync(); setSound(null); }

            const resp = await fetch(`${BACKEND_URL}/api/sarvam/tts`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ text, language: lang }),
            });
            if (!resp.ok) throw new Error('TTS failed');
            const { audio_base64 } = await resp.json();
            if (!audio_base64) return;

            // Write temp file via blob URL trick
            const audioUri = `data:audio/wav;base64,${audio_base64}`;
            await Audio.setAudioModeAsync({ allowsRecordingIOS: false, playsInSilentModeIOS: true });
            const { sound: s } = await Audio.Sound.createAsync({ uri: audioUri }, { shouldPlay: true });
            setSound(s);
        } catch (e) {
            Alert.alert('TTS Error', 'Could not play audio response.');
        } finally {
            setTtsLoading(null);
        }
    };

    // ── Render ─────────────────────────────────────────────────────────────────
    return (
        <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
            {/* Header */}
            <LinearGradient colors={['#1B5E20', '#2E7D32']} style={styles.header}>
                <View style={styles.headerLeft}>
                    <View style={styles.avatarDot}>
                        <Ionicons name="sparkles" size={18} color="#FFD54F" />
                    </View>
                    <View>
                        <Text style={styles.headerTitle}>AgroGuard AI</Text>
                        <Text style={styles.headerSub}>Powered by Sarvam · {LANG_DISPLAY[lang] || 'EN'}</Text>
                    </View>
                </View>
                {/* Context pill */}
                {ctx.crop && (
                    <View style={styles.contextPill}>
                        <Text style={styles.contextPillText}>🌾 {ctx.crop}</Text>
                        {ctx.farm_area && <Text style={styles.contextPillText}> · {ctx.farm_area} ha</Text>}
                    </View>
                )}
            </LinearGradient>

            {/* Messages */}
            <ScrollView
                ref={scrollRef}
                style={styles.messageList}
                contentContainerStyle={styles.messageContent}
                keyboardShouldPersistTaps="handled"
            >
                {messages.map(msg => (
                    <View key={msg.id} style={[styles.bubble, msg.role === 'user' ? styles.userBubble : styles.aiBubble]}>
                        {msg.isLoading ? (
                            <ActivityIndicator size="small" color={colors.primary.main} />
                        ) : (
                            <>
                                <Text style={[styles.bubbleText, msg.role === 'user' ? styles.userText : styles.aiText]}>
                                    {msg.content}
                                </Text>
                                {msg.role === 'assistant' && !msg.isLoading && (
                                    <TouchableOpacity
                                        style={styles.speakBtn}
                                        onPress={() => speakMessage(msg.content, msg.id)}
                                    >
                                        {ttsLoading === msg.id
                                            ? <ActivityIndicator size="small" color={colors.primary.main} />
                                            : <Ionicons name="volume-medium-outline" size={16} color={colors.neutral.textSecondary} />
                                        }
                                    </TouchableOpacity>
                                )}
                            </>
                        )}
                    </View>
                ))}
            </ScrollView>

            {/* Input Bar */}
            <View style={styles.inputBar}>
                <TextInput
                    style={styles.textInput}
                    value={input}
                    onChangeText={setInput}
                    placeholder={lang === 'mr' ? 'इथे लिहा...' : lang === 'hi' ? 'यहाँ लिखें...' : 'Ask about your farm...'}
                    placeholderTextColor={colors.neutral.textSecondary}
                    multiline
                    maxLength={500}
                    onSubmitEditing={() => sendMessage(input)}
                    editable={!sending}
                />

                {/* Send button */}
                {input.trim().length > 0 ? (
                    <TouchableOpacity
                        style={styles.sendBtn}
                        onPress={() => sendMessage(input)}
                        disabled={sending}
                    >
                        {sending
                            ? <ActivityIndicator size="small" color="#fff" />
                            : <Ionicons name="send" size={20} color="#fff" />
                        }
                    </TouchableOpacity>
                ) : (
                    // Voice button
                    <Animated.View style={{ transform: [{ scale: pulseAnim }] }}>
                        <TouchableOpacity
                            style={[styles.micBtn, isRecording && styles.micBtnActive]}
                            onPressIn={startRecording}
                            onPressOut={stopRecording}
                            disabled={sending}
                        >
                            <Ionicons
                                name={isRecording ? 'mic' : 'mic-outline'}
                                size={22}
                                color={isRecording ? '#fff' : colors.primary.main}
                            />
                        </TouchableOpacity>
                    </Animated.View>
                )}
            </View>

            {isRecording && (
                <View style={styles.recordingBanner}>
                    <Ionicons name="radio-outline" size={14} color="#C62828" />
                    <Text style={styles.recordingText}>
                        {lang === 'mr' ? 'ऐकत आहे... बोलणे थांबवा' : lang === 'hi' ? 'सुन रहा है... छोड़ें' : 'Listening... Release to send'}
                    </Text>
                </View>
            )}
        </KeyboardAvoidingView>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#F5F7FA' },
    header: {
        paddingTop: 56, paddingBottom: spacing.md,
        paddingHorizontal: spacing.md,
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    },
    headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    avatarDot: {
        width: 38, height: 38, borderRadius: 19,
        backgroundColor: 'rgba(255,255,255,0.15)',
        justifyContent: 'center', alignItems: 'center',
    },
    headerTitle: { color: '#fff', fontSize: typography.size.h3, fontWeight: typography.weight.bold },
    headerSub: { color: 'rgba(255,255,255,0.8)', fontSize: typography.size.caption },
    contextPill: {
        flexDirection: 'row', backgroundColor: 'rgba(255,255,255,0.18)',
        borderRadius: 14, paddingHorizontal: spacing.sm, paddingVertical: 4,
    },
    contextPillText: { color: '#fff', fontSize: 12, fontWeight: '600' },
    messageList: { flex: 1 },
    messageContent: { padding: spacing.md, paddingBottom: 8 },
    bubble: {
        maxWidth: '85%', borderRadius: 18, padding: spacing.md,
        marginBottom: 10, elevation: 1,
        shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.06, shadowRadius: 3,
    },
    userBubble: {
        alignSelf: 'flex-end', backgroundColor: colors.primary.main,
        borderBottomRightRadius: 4,
    },
    aiBubble: {
        alignSelf: 'flex-start', backgroundColor: '#fff',
        borderBottomLeftRadius: 4,
    },
    bubbleText: { fontSize: 15, lineHeight: 22 },
    userText: { color: '#fff' },
    aiText: { color: colors.neutral.textPrimary },
    speakBtn: { alignSelf: 'flex-end', marginTop: 6, opacity: 0.7 },
    inputBar: {
        flexDirection: 'row', alignItems: 'flex-end',
        paddingHorizontal: spacing.md, paddingVertical: 10,
        backgroundColor: '#fff',
        borderTopWidth: 1, borderTopColor: colors.neutral.border,
        gap: 8,
    },
    textInput: {
        flex: 1, minHeight: 44, maxHeight: 120,
        backgroundColor: '#F5F5F5', borderRadius: 22,
        paddingHorizontal: spacing.md, paddingVertical: 10,
        fontSize: 15, color: colors.neutral.textPrimary,
    },
    sendBtn: {
        width: 44, height: 44, borderRadius: 22,
        backgroundColor: colors.primary.main,
        justifyContent: 'center', alignItems: 'center',
    },
    micBtn: {
        width: 44, height: 44, borderRadius: 22,
        backgroundColor: '#E8F5E9',
        justifyContent: 'center', alignItems: 'center',
        borderWidth: 1.5, borderColor: colors.primary.main,
    },
    micBtnActive: { backgroundColor: '#C62828', borderColor: '#C62828' },
    recordingBanner: {
        flexDirection: 'row', gap: 6, alignItems: 'center',
        backgroundColor: '#FFEBEE', paddingVertical: 6,
        paddingHorizontal: spacing.md,
    },
    recordingText: { color: '#C62828', fontSize: typography.size.caption, fontWeight: '600' },
});

export default AssistantScreen;
