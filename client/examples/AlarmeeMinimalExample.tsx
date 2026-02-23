import React from 'react';
import { View, Text, TouchableOpacity, Alert } from 'react-native';
import { useAlarmee } from '@/hooks/useAlarmee';

export default function AlarmeeMinimalExample() {
  const { scheduleTimerAlarm, stopAlarm, isAlarmPlaying } = useAlarmee();

  const triggerTest = async () => {
    try {
      const alarm = await scheduleTimerAlarm(3, 'example', 'Demo');
      Alert.alert('Scheduled', alarm.id);
    } catch (err) {
      console.error(err);
      Alert.alert('Error scheduling');
    }
  };

  return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
      <TouchableOpacity onPress={triggerTest} style={{ padding: 12, backgroundColor: '#4287f5', borderRadius: 8 }}>
        <Text style={{ color: '#fff' }}>Trigger Alarm in 3s</Text>
      </TouchableOpacity>
      {isAlarmPlaying && (
        <TouchableOpacity onPress={() => stopAlarm()} style={{ marginTop: 20, padding: 12, backgroundColor: '#f54242', borderRadius: 8 }}>
          <Text style={{ color: '#fff' }}>Stop Alarm</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}
