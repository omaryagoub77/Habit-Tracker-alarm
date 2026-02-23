// HabitNotificationService.ts
// Small shim that forwards to the native alarm bridge (Alarmee) when available.
// Existing code in the app may still import this service, so we keep the API
// but internally we delegate to AlarmNative. This ensures backwards compatibility
// for any modules that weren't updated to use `useAlarmee` directly.

import AlarmNative from '@/native/AlarmNative';

export const HabitNotificationService = {
  async scheduleTimerNotification(seconds: number, habitName: string): Promise<string | null> {
    try {
      const id = `legacy-${Date.now()}`;
      await AlarmNative.scheduleAlarm(id, habitName, Date.now() + seconds * 1000);
      return id;
    } catch {
      return null;
    }
  },
  async cancelNotification(notificationId: string): Promise<void> {
    try {
      await AlarmNative.cancelAlarm(notificationId);
    } catch {}
  },
  async cancelAll(): Promise<void> {
    try {
      await AlarmNative.cancelAllAlarms();
    } catch {}
  }
};

// Backwards-compat export used by TasksScreen.
export const registerNotificationCategories = async (): Promise<void> => {
  return;
};
