
export type RootStackParamList = {
    Splash: { nextScreen: 'LanguageSelection' | 'Main' | 'Intro' } | undefined;
    LanguageSelection: undefined;
    Intro: undefined;
    UserSetup: undefined;
    Main: undefined;
    Camera: undefined;
    Result: {
        imageUri: string;
        diseaseName?: string;
        confidence?: number;
    };
    CreatePost: undefined;
    PostDetail: { post: any };
    Marketplace: undefined;
    PestsDiseases: undefined;
};

export type MainTabParamList = {
    Dashboard: undefined;
    History: undefined;
    Analysis: undefined;
    Assistant: undefined;
    Settings: undefined;
};
