import { useState, useEffect, useCallback, useRef } from 'react';
import AlarmNative, { alarmEventEmitter } from '@/native/AlarmNative';
import * as Haptics from 'expo-haptics';

// Types matching the documentation in ALARMEE_INTEGRATION_README.md
export interface AlarmeeAlarm {
  id: string;
  label: string;
  triggerAtMillis: number;
  repeat?: boolean;
  repeatIntervalDays?: number;
  sound?: string;
  hapticEnabled?: boolean;
  data?: Record<string, any>;
}

export interface AlarmeeScheduledAlarm extends AlarmeeAlarm {}

interface UseAlarmeeReturn {
  // Scheduling
  scheduleAlarm: (alarm: AlarmeeAlarm) => Promise<AlarmeeScheduledAlarm>;
  scheduleTimerAlarm: (
    durationSeconds: number,
    habitId: string,
    habitName: string
  ) => Promise<AlarmeeScheduledAlarm>;
  cancelAlarm: (alarmId: string) => Promise<void>;
  cancelAllAlarms: () => Promise<void>;

  // Timer Control
  startTimer: (
    habitId: string,
    habitName: string,
    mode: 'timer' | 'stopwatch',
    durationSeconds: number
  ) => Promise<void>;
  pauseTimer: () => Promise<void>;
  resetTimer: () => Promise<void>;
  stopTimer: () => Promise<void>;
  stopAlarm: (alarmId?: string) => Promise<void>;

  // State
  isAlarmPlaying: boolean;
  isTimerRunning: boolean;
  scheduledAlarmIds: string[];

  // Permissions
  hasExactAlarmPermission: () => Promise<boolean>;
  requestExactAlarmPermission: () => Promise<void>;
  hasBatteryOptimizationWhitelisted: () => Promise<boolean>;
  requestBatteryOptimizationWhitelist: () => Promise<void>;
  openExactAlarmSettings: () => Promise<void>;

  // Events
  onAlarmTriggered: (callback: (alarm: AlarmeeAlarm) => void) => void;
  onTimerCompleted: (callback: (habitId: string) => void) => void;
}

export function useAlarmee(): UseAlarmeeReturn {
  const [isAlarmPlaying, setIsAlarmPlaying] = useState(false);
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [scheduledAlarmIds, setScheduledAlarmIds] = useState<string[]>([]);

  const alarmTriggeredRef = useRef<(alarm: AlarmeeAlarm) => void | null>(null);
  const timerCompletedRef = useRef<(habitId: string) => void | null>(null);

  // helpers
  const addScheduledId = useCallback((id: string) => {
    setScheduledAlarmIds((prev: string[]) => [...prev, id]);
  }, []);

  const removeScheduledId = useCallback((id: string) => {
    setScheduledAlarmIds((prev: string[]) => prev.filter((x) => x !== id));
  }, []);

  // expose scheduling
  const scheduleAlarm = useCallback(
    async (alarm: AlarmeeAlarm): Promise<AlarmeeScheduledAlarm> => {
      try {
        await AlarmNative.scheduleAlarm(
          alarm.id,
          alarm.label,
          alarm.triggerAtMillis,
          {
            sound: alarm.sound,
            hapticEnabled: alarm.hapticEnabled,
          }
        );
        addScheduledId(alarm.id);
        return alarm;
      } catch (err) {
        console.warn('useAlarmee: scheduleAlarm failed', err);
        throw err;
      }
    },
    [addScheduledId]
  );

  const scheduleTimerAlarm = useCallback(
    async (
      durationSeconds: number,
      habitId: string,
      habitName: string
    ): Promise<AlarmeeScheduledAlarm> => {
      const id = `timer-${habitId}-${Date.now()}`;
      const triggerAtMillis = Date.now() + durationSeconds * 1000;
      return scheduleAlarm({ id, label: habitName, triggerAtMillis });
    },
    [scheduleAlarm]
  );

  const cancelAlarm = useCallback(async (alarmId: string) => {
    try {
      await AlarmNative.cancelAlarm(alarmId);
      removeScheduledId(alarmId);
    } catch (err) {
      console.warn('useAlarmee: cancelAlarm failed', err);
    }
  }, [removeScheduledId]);

  const cancelAllAlarms = useCallback(async () => {
    try {
      await AlarmNative.cancelAllAlarms();
      setScheduledAlarmIds([]);
    } catch (err) {
      console.warn('useAlarmee: cancelAllAlarms failed', err);
    }
  }, []);

  // timer control
  const startTimer = useCallback(async (
    habitId: string,
    habitName: string,
    mode: 'timer' | 'stopwatch',
    durationSeconds: number
  ) => {
    setIsTimerRunning(true);
    try {
      await AlarmNative.startTimer(habitId, habitName, mode, durationSeconds);
    } catch (err) {
      console.warn('useAlarmee: startTimer failed', err);
    }
  }, []);

  const pauseTimer = useCallback(async () => {
    setIsTimerRunning(false);
    try {
      await AlarmNative.pauseTimer();
    } catch (err) {
      console.warn('useAlarmee: pauseTimer failed', err);
    }
  }, []);

  const resetTimer = useCallback(async () => {
    setIsTimerRunning(false);
    try {
      await AlarmNative.resetTimer();
    } catch (err) {
      console.warn('useAlarmee: resetTimer failed', err);
    }
  }, []);

  const stopTimer = useCallback(async () => {
    setIsTimerRunning(false);
    try {
      await AlarmNative.stopTimer();
    } catch (err) {
      console.warn('useAlarmee: stopTimer failed', err);
    }
  }, []);

  const stopAlarm = useCallback(async (alarmId?: string) => {
    setIsAlarmPlaying(false);
    try {
      await AlarmNative.stopAlarm(alarmId);
    } catch (err) {
      console.warn('useAlarmee: stopAlarm failed', err);
    }
  }, []);

  // permission helpers
  const hasExactAlarmPermission = useCallback(async () => {
    if (AlarmNative.hasExactAlarmPermission) {
      return await AlarmNative.hasExactAlarmPermission();
    }
    return true;
  }, []);

  const requestExactAlarmPermission = useCallback(async () => {
    if (AlarmNative.requestExactAlarmPermission) {
      await AlarmNative.requestExactAlarmPermission();
    }
  }, []);

  const hasBatteryOptimizationWhitelisted = useCallback(async () => {
    if (AlarmNative.hasBatteryOptimizationWhitelisted) {
      return await AlarmNative.hasBatteryOptimizationWhitelisted();
    }
    return true;
  }, []);

  const requestBatteryOptimizationWhitelist = useCallback(async () => {
    if (AlarmNative.requestBatteryOptimizationWhitelist) {
      await AlarmNative.requestBatteryOptimizationWhitelist();
    }
  }, []);

  const openExactAlarmSettings = useCallback(async () => {
    if (AlarmNative.openExactAlarmSettings) {
      await AlarmNative.openExactAlarmSettings();
    }
  }, []);

  // event listeners from native
  useEffect(() => {
    const alarmSub = alarmEventEmitter.addListener(
      'AlarmTriggered', (alarm: AlarmeeAlarm) => {
        // Show haptic/sound
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        setIsAlarmPlaying(true);
        if (alarmTriggeredRef.current) {
          alarmTriggeredRef.current(alarm);
        }
      }
    );
    const timerSub = alarmEventEmitter.addListener(
      'TimerCompleted', (habitId: string) => {
        setIsTimerRunning(false);
        if (timerCompletedRef.current) {
          timerCompletedRef.current(habitId);
        }
      }
    );

    return () => {
      alarmSub.remove();
      timerSub.remove();
    };
  }, []);

  const onAlarmTriggered = useCallback(
    (callback: (alarm: AlarmeeAlarm) => void) => {
      alarmTriggeredRef.current = callback;
    },
    []
  );

  const onTimerCompleted = useCallback(
    (callback: (habitId: string) => void) => {
      timerCompletedRef.current = callback;
    },
    []
  );

  return {
    scheduleAlarm,
    scheduleTimerAlarm,
    cancelAlarm,
    cancelAllAlarms,
    startTimer,
    pauseTimer,
    resetTimer,
    stopTimer,
    stopAlarm,
    isAlarmPlaying,
    isTimerRunning,
    scheduledAlarmIds,
    hasExactAlarmPermission,
    requestExactAlarmPermission,
    hasBatteryOptimizationWhitelisted,
    requestBatteryOptimizationWhitelist,
    openExactAlarmSettings,
    onAlarmTriggered,
    onTimerCompleted,
  };
}
