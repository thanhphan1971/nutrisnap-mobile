// app.config.ts
import 'dotenv/config';

export default ({ config }: { config: any }) => ({
  ...config,
  name: "NutriSnap",
  slug: "nutrisnap",
    owner: "thanhphan1971",
  scheme: "nutrisnap",
  version: "1.0.0",
  ios: { bundleIdentifier: "com.texiumlabs.nutrisnap" },
  android: { package: "com.texiumlabs.nutrisnap" },
   extra: {
    eas: {
      projectId: "6acb041e-4613-4965-88e4-460ebbcc1abf"
    },
    API_BASE_URL: process.env.API_BASE_URL,                 // your web backend URL
    SUPABASE_URL: process.env.SUPABASE_URL,
    SUPABASE_ANON_KEY: process.env.SUPABASE_ANON_KEY,
    OPENAI_API_KEY: process.env.OPENAI_API_KEY,
    USDA_API_KEY: process.env.USDA_API_KEY,
    MIXPANEL_TOKEN: process.env.MIXPANEL_TOKEN,
    REVENUECAT_IOS_PUBLIC_SDK_KEY: process.env.REV_IOS_KEY,
    REVENUECAT_ANDROID_PUBLIC_SDK_KEY: process.env.REV_ANDROID_KEY,
  },
});
