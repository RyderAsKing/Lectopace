import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = { appId: 'app.lectopace.reader', appName: 'Lectopace', webDir: 'dist', backgroundColor: '#fff1ea',
  plugins: { LocalNotifications: { smallIcon: 'ic_stat_lectopace', iconColor: '#c23f22' } } };
export default config;
