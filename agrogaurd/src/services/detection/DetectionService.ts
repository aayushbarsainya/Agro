export interface DetectionResult {
    disease: string;
    confidence: number;
    risk: 'Low' | 'Moderate' | 'High';
    advisory: string;
}

export const detectDisease = async (imageUri: string): Promise<DetectionResult> => {
    // Simulate processing delay
    await new Promise(resolve => setTimeout(resolve, 2000));

    // Mock logic: Randomly return a result
    const rand = Math.random();

    if (rand > 0.6) {
        return {
            disease: 'Rice Blast',
            confidence: 0.92,
            risk: 'High',
            advisory: 'Apply Tricyclazole 75 WP at 0.6g/L of water. Maintain proper water level in the field.',
        };
    } else if (rand > 0.3) {
        return {
            disease: 'Brown Spot',
            confidence: 0.85,
            risk: 'Moderate',
            advisory: 'Improve soil fertility by adding potash. Treat seeds with Mancozeb before sowing.',
        };
    } else {
        return {
            disease: 'Healthy',
            confidence: 0.98,
            risk: 'Low',
            advisory: 'Crop looks healthy. Continue regular monitoring and maintain water levels.',
        };
    }
};
