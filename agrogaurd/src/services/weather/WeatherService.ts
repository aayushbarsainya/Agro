
import apiClient from '../api/ApiClient';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface WeatherData {
    temperature: number;
    humidity: number;
    rain_chance: number;
    condition: string;
    timestamp?: number;
}

const WEATHER_CACHE_KEY = 'weather_cache';
const CACHE_EXPIRY_MS = 30 * 60 * 1000; // 30 minutes

export const getWeather = async (lat: number, lon: number): Promise<WeatherData> => {
    try {
        // Check cache first if offline or to save data
        const cached = await AsyncStorage.getItem(WEATHER_CACHE_KEY);
        if (cached) {
            const data: WeatherData = JSON.parse(cached);
            if (Date.now() - (data.timestamp || 0) < CACHE_EXPIRY_MS) {
                // Return cached if fresh
                // But we still try to fetch new data if possible, or just return this.
                // For this logic, let's try network, if fails, use cache.
            }
        }

        const response = await apiClient.get<WeatherData>('/weather', {
            params: { lat, lon },
        });

        const freshData = { ...response.data, timestamp: Date.now() };
        await AsyncStorage.setItem(WEATHER_CACHE_KEY, JSON.stringify(freshData));
        return freshData;

    } catch (error) {
        console.warn('Network request failed, checking cache...', error);

        // Fallback to cache
        const cached = await AsyncStorage.getItem(WEATHER_CACHE_KEY);
        if (cached) {
            return JSON.parse(cached);
        }

        // If no cache and no network, throw error or return mock for demo
        throw error;
    }
};
