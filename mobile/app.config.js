// Extends app.json. When EXPO_PUBLIC_SITE_URL is set (your real website address), the app also
// registers to open https://<your domain>/app/... links (iOS universal links, Android app links).
// Without it, only the evacademy:// links are active, so no placeholder domain is ever baked in.
module.exports = ({ config }) => {
  let host;
  try {
    host = process.env.EXPO_PUBLIC_SITE_URL ? new URL(process.env.EXPO_PUBLIC_SITE_URL).host : undefined;
  } catch {
    host = undefined;
  }
  if (!host) return config;

  return {
    ...config,
    ios: { ...config.ios, associatedDomains: [`applinks:${host}`] },
    android: {
      ...config.android,
      intentFilters: [
        {
          action: 'VIEW',
          autoVerify: true,
          category: ['BROWSABLE', 'DEFAULT'],
          data: [{ scheme: 'https', host, pathPrefix: '/app' }],
        },
      ],
    },
  };
};
