
import apiClient from '../api/ApiClient';

export const getAdvisory = async (diseaseName: string, lat: number, lon: number): Promise<string> => {
    try {
        const response = await apiClient.post('/advisory', {
            disease_name: diseaseName,
            lat,
            lon,
        });
        return response.data.advice;
    } catch (error) {
        console.error('Error fetching advisory:', error);
        return 'Unable to fetch advisory at this time.';
    }
};
