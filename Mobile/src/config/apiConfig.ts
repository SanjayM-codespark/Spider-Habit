import { Platform } from 'react-native';

// Backend used by the app. Set USE_LIVE_SERVER to false for localhost dev.
const API_OVERRIDE_URL = '';
const USE_LIVE_SERVER = true;
const LIVE_API_URL = 'https://prd1.spidercrm.biz/Spider-Habit/api';

const DEV_HOST = Platform.OS === 'android' ? '127.0.0.1' : '127.0.0.1';

export const API_BASE_URL = API_OVERRIDE_URL
  ? API_OVERRIDE_URL
  : USE_LIVE_SERVER
    ? LIVE_API_URL
    : __DEV__
      ? `http://${DEV_HOST}:5000/api`
      : LIVE_API_URL;

export const DELETE_ACCOUNT_URL = `${API_BASE_URL}/users/delete-account`;

// Origin of the backend (no trailing /api). Uploaded habit icons live outside
// the versioned API surface and are stored on a habit as a root-relative path
// such as '/uploads/habit-icons/abc.png'.
export const PUBLIC_BASE_URL = API_BASE_URL.replace(/\/api\/?$/, '');

/**
 * Turn a backend-relative asset path into something <Image> can load. Values
 * that are already absolute are passed through untouched.
 */
export const buildPublicUrl = (path: string): string =>
  /^https?:\/\//i.test(path) ? path : `${PUBLIC_BASE_URL}${path}`;