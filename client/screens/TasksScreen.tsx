import React, { useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Modal,
  TextInput,
  Platform,
  Alert,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/hooks/useTheme';
import { useOneTimeTasks } from '@/hooks/useDatabase';
import { db, OneTimeTask } from '@/database/DatabaseService';
import { useAlarmee } from '@/hooks/useAlarmee';
import * as Haptics from 'expo-haptics';

export default function TasksScreen() {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const { tasks, isLoading, refresh } = useOneTimeTasks();
  const { scheduleAlarm, cancelAlarm, onAlarmTriggered, stopAlarm } = useAlarmee();

  const [showAdd, setShowAdd] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDate, setNewDate] = useState(new Date());
  const [showPicker, setShowPicker] = useState(false);

  const handleAdd = useCallback(async () => {
    if (!newTitle.trim()) {
      Alert.alert('Validation', 'Please enter a title for the task');
      return;
    }
    const triggerAtMillis = newDate.getTime();
    if (triggerAtMillis <= Date.now()) {
      Alert.alert('Validation', 'Please choose a future date/time');
      return;
    }

    try {
      const alarmId = `task-${Date.now()}`;
      await scheduleAlarm({
        id: alarmId,
        label: newTitle,
        triggerAtMillis,
      });
      await db.createOneTimeTask({
        title: newTitle,
        date: newDate.toISOString().split('T')[0],
        time: newDate.toTimeString().slice(0,5),
        notificationId: undefined,
        nativeAlarmId: alarmId,
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      refresh();
    } catch (err) {
      console.error('Failed to schedule task alarm', err);
      Alert.alert('Error', 'Failed to schedule alarm');
    } finally {
      setShowAdd(false);
      setNewTitle('');
      setNewDate(new Date());
    }
  }, [newTitle, newDate, scheduleAlarm, refresh]);

  const handleDelete = useCallback(
    async (item: OneTimeTask) => {
      try {
        if (item.nativeAlarmId) {
          await cancelAlarm(item.nativeAlarmId);
        }
        await db.deleteOneTimeTask(item.id);
        refresh();
      } catch (err) {
        console.error('Failed to delete task', err);
      }
    },
    [cancelAlarm, refresh]
  );

  useEffect(() => {
    const listener = (alarm: any) => {
      // only show alerts for task alarms (our ids begin with 'task-')
      if (alarm && alarm.id && alarm.id.startsWith('task-')) {
        Alert.alert(
          'Task Alarm',
          alarm.label || 'Task completed',
          [
            { text: 'Stop', onPress: () => stopAlarm() },
          ]
        );
      }
    };
    onAlarmTriggered(listener);
  }, [onAlarmTriggered, stopAlarm]);

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>      
      <Text style={[styles.header, { color: theme.text }]}>Tasks</Text>
      <FlatList
        data={tasks}
        keyExtractor={(item: OneTimeTask) => item.id.toString()}
        ListEmptyComponent={
          <Text style={[styles.emptyText, { color: theme.text }]}>No tasks</Text>
        }
        renderItem={({ item }: { item: OneTimeTask }) => (
          <View style={[styles.taskItem, { borderColor: theme.border }]}>            
            <View style={{ flex: 1 }}>
              <Text style={[styles.taskTitle, { color: theme.text }]}>{item.title}</Text>
              <Text style={[styles.taskDate, { color: theme.text }]}>
                {item.date} {item.time}
              </Text>
            </View>
            <TouchableOpacity onPress={() => handleDelete(item)}>
              <Text style={[styles.deleteText, { color: theme.error }]}>Delete</Text>
            </TouchableOpacity>
          </View>
        )}
        contentContainerStyle={{ padding: 16 }}
      />

      <TouchableOpacity
        style={[styles.addButton, { backgroundColor: theme.primary }]}
        onPress={() => setShowAdd(true)}
      >
        <Text style={[styles.addButtonText, { color: '#fff' }]}>+ Add Task</Text>
      </TouchableOpacity>

      {/* add modal */}
      <Modal visible={showAdd} transparent animationType="slide">
        <View style={[styles.modalOverlay, { backgroundColor: theme.backgroundRoot + 'AA' }]}>          
          <View style={[styles.modalContent, { backgroundColor: theme.backgroundDefault }]}>            
            <TextInput
              placeholder="Title"
              value={newTitle}
              onChangeText={setNewTitle}
              style={[styles.input, { color: theme.text, borderColor: theme.border }]}
            />
            <TouchableOpacity onPress={() => setShowPicker(true)}>
              <Text style={[styles.input, { color: theme.text }]}>
                {newDate.toLocaleString()}
              </Text>
            </TouchableOpacity>
            {showPicker && (
              <DateTimePicker
                value={newDate}
                mode="datetime"
                display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                onChange={(e: any, date?: Date) => {
                  setShowPicker(false);
                  if (date) setNewDate(date);
                }}
              />
            )}
            <View style={styles.modalButtons}>
              <TouchableOpacity onPress={() => setShowAdd(false)}>
                <Text style={[styles.modalButtonText, { color: theme.error }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={handleAdd}>
                <Text style={[styles.modalButtonText, { color: theme.primary }]}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { fontSize: 24, fontWeight: '600', padding: 16 },
  emptyText: { textAlign: 'center', marginTop: 32, fontSize: 16 },
  taskItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderWidth: 1,
    borderRadius: 8,
    marginBottom: 10,
  },
  taskTitle: { fontSize: 16, fontWeight: '500' },
  taskDate: { fontSize: 14, marginTop: 4 },
  deleteText: { fontSize: 14, fontWeight: '600' },
  addButton: {
    position: 'absolute',
    right: 16,
    bottom: 32,
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 24,
  },
  addButtonText: { fontSize: 16, fontWeight: '600' },
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: '80%',
    padding: 20,
    borderRadius: 12,
  },
  input: {
    borderBottomWidth: 1,
    marginBottom: 16,
    paddingVertical: 8,
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 16,
  },
  modalButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
});
