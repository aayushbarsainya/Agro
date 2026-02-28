import { BACKEND_URL } from '../api/ApiClient';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface InferenceResult {
    diseaseName: string;
    confidence: number;
    riskLevel: 'Low' | 'Moderate' | 'High';
    advisory: string;
    croppedImage?: string;
}

export const runInference = async (imageUri: string): Promise<InferenceResult> => {
    try {
        console.log('Running inference on:', imageUri);

        let filename = imageUri.split('/').pop() || 'photo.jpg';
        let match = /\.(\w+)$/.exec(filename);
        let type = match ? `image/${match[1]}` : `image`;

        const formData = new FormData();
        formData.append('file', {
            uri: imageUri,
            name: filename,
            type,
        } as any);

        const uidStr = await AsyncStorage.getItem('uid');
        if (uidStr) {
            formData.append('uid', uidStr);
        }

        const settingsStr = await AsyncStorage.getItem('user_settings');
        if (settingsStr) {
            const parsed = JSON.parse(settingsStr);
            let cropType = 'rice'; // default fallback
            if (parsed.crop) {
                cropType = parsed.crop;
            } else if (parsed.crops && Array.isArray(parsed.crops) && parsed.crops.length > 0) {
                cropType = parsed.crops[0];
            }
            formData.append('crop_type', cropType.toLowerCase());
        } else {
            formData.append('crop_type', 'rice');
        }

        const response = await fetch(`${BACKEND_URL}/api/diagnose`, {
            method: 'POST',
            body: formData,
            headers: {
                'Content-Type': 'multipart/form-data',
            }
        });

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`Inference failed: ${response.status} ${errorText}`);
        }

        const data = await response.json();
        return {
            diseaseName: data.diseaseName,
            confidence: data.confidence,
            riskLevel: data.riskLevel,
            advisory: data.advisory,
            croppedImage: data.croppedImage
        };

    } catch (e) {
        console.error('Inference error:', e);
        throw e;
    }
};
