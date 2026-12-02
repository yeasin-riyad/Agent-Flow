export const instagramConfig = {
  appId: process.env.INSTAGRAM_APP_ID,
  appSecret: process.env.INSTAGRAM_APP_SECRET,
  configId: process.env.INSTAGRAM_CONFIG_ID,
  redirectUri: process.env.INSTAGRAM_REDIRECT_URI,
};

export const instagramScopes = [
  "instagram_business_basic",
  // Add permissions when needed:
  // "instagram_business_content_publish",
  // "instagram_business_manage_messages",
  // "instagram_business_manage_comments",
];

export const INSTAGRAM_AUTH_URL =
  "https://www.instagram.com/oauth/authorize";