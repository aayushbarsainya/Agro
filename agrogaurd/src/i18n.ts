import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import AsyncStorage from '@react-native-async-storage/async-storage';

import en from './locales/en.json';
import hi from './locales/hi.json';
import mr from './locales/mr.json';
import pa from './locales/pa.json';
import ta from './locales/ta.json';
import te from './locales/te.json';
import kn from './locales/kn.json';
import ml from './locales/ml.json';
import gu from './locales/gu.json';
import bn from './locales/bn.json';
import as from './locales/as.json';
import or from './locales/or.json';
import kok from './locales/kok.json';

const resources = {
    en: { translation: en },
    hi: { translation: hi },
    mr: { translation: mr },
    pa: { translation: pa },
    ta: { translation: ta },
    te: { translation: te },
    kn: { translation: kn },
    ml: { translation: ml },
    gu: { translation: gu },
    bn: { translation: bn },
    as: { translation: as },
    or: { translation: or },
    kok: { translation: kok },
};

const LANGUAGE_KEY = 'user_language';

export const saveLanguage = async (language: string) => {
    try {
        await AsyncStorage.setItem(LANGUAGE_KEY, language);
        i18n.changeLanguage(language);
    } catch (error) {
        console.error('Failed to save language', error);
    }
};

export const loadLanguage = async () => {
    try {
        const language = await AsyncStorage.getItem(LANGUAGE_KEY);
        if (language) {
            i18n.changeLanguage(language);
        }
    } catch (error) {
        console.error('Failed to load language', error);
    }
};

i18n
    .use(initReactI18next)
    .init({
        resources,
        compatibilityJSON: 'v4',
        fallbackLng: 'en',
        interpolation: {
            escapeValue: false, // react already safes from xss
        }
    });

loadLanguage();

export default i18n;
