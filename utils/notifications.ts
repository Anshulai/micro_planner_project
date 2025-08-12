import * as Notifications from 'expo-notifications';
import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';
import { Milestone } from '@/types';

// Configure notification behavior
Notifications.setNotificationHandler({
  handleNotification: async (_notification) => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    // Additional fields required by newer Expo types
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export const requestNotificationPermissions = async (): Promise<boolean> => {
  try {
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;
    
    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }
    
    return finalStatus === 'granted';
  } catch (error) {
    console.error('Error requesting notification permissions:', error);
    return false;
  }
};

export const triggerHapticFeedback = () => {
  if (Platform.OS !== 'web') {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  }
};

export const showMilestoneReachedNotification = async (milestone: Milestone) => {
  try {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: '🎯 Milestone Reached!',
        body: `You've arrived at ${milestone.name}! Enjoy exploring.`,
        sound: 'default',
      },
      trigger: null, // Show immediately
    });
    
    triggerHapticFeedback();
  } catch (error) {
    console.error('Error showing milestone notification:', error);
  }
};

export const showNextDestinationNotification = async (milestone: Milestone, distance: number) => {
  try {
    const distanceText = distance < 1 
      ? `${Math.round(distance * 1000)}m` 
      : `${Math.round(distance * 10) / 10}km`;
      
    await Notifications.scheduleNotificationAsync({
      content: {
        title: '🧭 Next Destination',
        body: `Next stop: ${milestone.name} - ${distanceText} ahead`,
        sound: 'default',
      },
      trigger: null,
    });
  } catch (error) {
    console.error('Error showing next destination notification:', error);
  }
};

export const showRouteCompletedNotification = async (totalMilestones: number) => {
  try {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: '🎉 Adventure Complete!',
        body: `Congratulations! You've visited all ${totalMilestones} milestones.`,
        sound: 'default',
      },
      trigger: null,
    });
    
    triggerHapticFeedback();
  } catch (error) {
    console.error('Error showing completion notification:', error);
  }
};

export const cancelAllNotifications = async () => {
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
  } catch (error) {
    console.error('Error canceling notifications:', error);
  }
};