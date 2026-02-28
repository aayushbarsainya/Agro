import axios from 'axios';
import Constants from 'expo-constants';

import { Platform } from 'react-native';

// Dynamically resolve the local IP address or use emulator localhost
let debuggerHost = '10.210.26.201'; // Fallback / Local network IP
if (Constants.expoConfig?.hostUri) {
    debuggerHost = Constants.expoConfig.hostUri.split(':')[0];
} else if (Platform.OS === 'android') {
    debuggerHost = '10.0.2.2'; // Default Android Emulator Loopback
} else {
    debuggerHost = '127.0.0.1'; // Default iOS Simulator Loopback
}

export const API_BASE_URL = `http://${debuggerHost}:8000/api`;
export const BACKEND_URL = `http://${debuggerHost}:8000`; // Export purely the host for cases where /api is not needed

const apiClient = axios.create({
    baseURL: API_BASE_URL,
    timeout: 10000,
    headers: {
        'Content-Type': 'application/json',
    },
});

export default apiClient;
