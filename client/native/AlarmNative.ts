import { NativeModules, Platform, NativeEventEmitter } from 'react-native';

// The native module that will be implemented on iOS/Android. When running in
// Expo Go there will be no native implementation, so we provide a no-op
// fallback to keep the JS side from crashing.

type AlarmNativeType = {
  scheduleAlarm: (
    id: string,
    label: string,
    triggerAtMillis: number,
    options?: { sound?: string; hapticEnabled?: boolean }
  ) => Promise<string>;
  cancelAlarm: (id: string) => Promise<void>;
  cancelAllAlarms: () => Promise<void>;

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

  hasExactAlarmPermission?: () => Promise<boolean>;
  requestExactAlarmPermission?: () => Promise<void>;
  hasBatteryOptimizationWhitelisted?: () => Promise<boolean>;
  requestBatteryOptimizationWhitelist?: () => Promise<void>;
  openExactAlarmSettings?: () => Promise<void>;
};

const NativeImpl: Partial<AlarmNativeType> = NativeModules.AlarmModule || {};

const AlarmNative: AlarmNativeType = {
  scheduleAlarm: NativeImpl.scheduleAlarm
    ? NativeImpl.scheduleAlarm.bind(NativeImpl)
    : async () => '',
  cancelAlarm: NativeImpl.cancelAlarm
    ? NativeImpl.cancelAlarm.bind(NativeImpl)
    : async () => {},
  cancelAllAlarms: NativeImpl.cancelAllAlarms
    ? NativeImpl.cancelAllAlarms.bind(NativeImpl)
    : async () => {},
  startTimer: NativeImpl.startTimer
    ? NativeImpl.startTimer.bind(NativeImpl)
    : async () => {},
  pauseTimer: NativeImpl.pauseTimer
    ? NativeImpl.pauseTimer.bind(NativeImpl)
    : async () => {},
  resetTimer: NativeImpl.resetTimer
    ? NativeImpl.resetTimer.bind(NativeImpl)
    : async () => {},
  stopTimer: NativeImpl.stopTimer
    ? NativeImpl.stopTimer.bind(NativeImpl)
    : async () => {},
  stopAlarm: NativeImpl.stopAlarm
    ? NativeImpl.stopAlarm.bind(NativeImpl)
    : async () => {},

  hasExactAlarmPermission: NativeImpl.hasExactAlarmPermission
    ? NativeImpl.hasExactAlarmPermission.bind(NativeImpl)
    : async () => true,
  requestExactAlarmPermission: NativeImpl.requestExactAlarmPermission
    ? NativeImpl.requestExactAlarmPermission.bind(NativeImpl)
    : async () => {},
  hasBatteryOptimizationWhitelisted: NativeImpl.hasBatteryOptimizationWhitelisted
    ? NativeImpl.hasBatteryOptimizationWhitelisted.bind(NativeImpl)
    : async () => true,
  requestBatteryOptimizationWhitelist: NativeImpl.requestBatteryOptimizationWhitelist
    ? NativeImpl.requestBatteryOptimizationWhitelist.bind(NativeImpl)
    : async () => {},
  openExactAlarmSettings: NativeImpl.openExactAlarmSettings
    ? NativeImpl.openExactAlarmSettings.bind(NativeImpl)
    : async () => {},
};

// Expose event emitter so consumers can listen for native callbacks.
export const alarmEventEmitter = new NativeEventEmitter(
  NativeModules.AlarmModule || {}
);

export default AlarmNative;
