import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Image,
} from 'react-native';
import { MapPin, Clock, Trash2, GripVertical } from 'lucide-react-native';
import { useApp } from '@/context/AppContext';

const DURATION_OPTIONS = [15, 30, 60, 120]; // minutes

export const MilestoneList: React.FC = () => {
  const { state, actions } = useApp();

  const updateEstimatedDuration = (id: string, currentDuration: number) => {
    const currentIndex = DURATION_OPTIONS.indexOf(currentDuration);
    const nextIndex = (currentIndex + 1) % DURATION_OPTIONS.length;
    const newDuration = DURATION_OPTIONS[nextIndex];
    
    actions.updateMilestone(id, { estimatedDuration: newDuration });
  };

  const formatDuration = (minutes: number): string => {
    if (minutes < 60) return `${minutes}min`;
    return `${Math.floor(minutes / 60)}h ${minutes % 60 > 0 ? `${minutes % 60}m` : ''}`;
  };

  if (state.milestones.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyTitle}>No milestones yet</Text>
        <Text style={styles.emptySubtitle}>
          Search for places above to start planning your adventure
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Your Adventure ({state.milestones.length}/10)</Text>
        <TouchableOpacity
          onPress={actions.clearMilestones}
          style={styles.clearButton}
        >
          <Text style={styles.clearButtonText}>Clear All</Text>
        </TouchableOpacity>
      </View>
      
      <ScrollView showsVerticalScrollIndicator={false}>
        {state.milestones.map((milestone, index) => (
          <View key={milestone.id} style={styles.milestoneCard}>
            <View style={styles.milestoneContent}>
              <View style={styles.orderBadge}>
                <Text style={styles.orderText}>{milestone.order}</Text>
              </View>
              
              {milestone.photoUrl && (
                <Image 
                  source={{ uri: milestone.photoUrl }} 
                  style={styles.milestoneImage} 
                />
              )}
              
              <View style={styles.milestoneInfo}>
                <Text style={styles.milestoneName} numberOfLines={2}>
                  {milestone.name}
                </Text>
                <View style={styles.addressRow}>
                  <MapPin size={12} color="#6B7280" />
                  <Text style={styles.milestoneAddress} numberOfLines={1}>
                    {milestone.address}
                  </Text>
                </View>
                
                <TouchableOpacity
                  onPress={() => updateEstimatedDuration(milestone.id, milestone.estimatedDuration)}
                  style={styles.durationButton}
                >
                  <Clock size={14} color="#14B8A6" />
                  <Text style={styles.durationText}>
                    {formatDuration(milestone.estimatedDuration)}
                  </Text>
                </TouchableOpacity>
              </View>
              
              <View style={styles.actionsContainer}>
                <TouchableOpacity
                  onPress={() => actions.removeMilestone(milestone.id)}
                  style={styles.removeButton}
                >
                  <Trash2 size={18} color="#EF4444" />
                </TouchableOpacity>
              </View>
            </View>
          </View>
        ))}
      </ScrollView>
      
      {state.milestones.length >= 3 && (
        <View style={styles.optimizeContainer}>
          <TouchableOpacity
            style={styles.optimizeButton}
            onPress={() => {
              try {
                actions.optimizeAndSetRoute();
              } catch (error) {
                console.error('Optimization error:', error);
              }
            }}
          >
            <Text style={styles.optimizeButtonText}>Optimize Route</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  emptyTitle: {
    fontSize: 18,
    fontFamily: 'Inter-Bold',
    color: '#1F2937',
    marginBottom: 8,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 20,
    fontFamily: 'Inter-Regular',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  headerTitle: {
    fontSize: 18,
    fontFamily: 'Inter-Bold',
    color: '#1F2937',
  },
  clearButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  clearButtonText: {
    fontSize: 14,
    color: '#EF4444',
    fontFamily: 'Inter-Medium',
  },
  milestoneCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    marginHorizontal: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  milestoneContent: {
    flexDirection: 'row',
    padding: 16,
    alignItems: 'center',
  },
  orderBadge: {
    backgroundColor: '#14B8A6',
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  orderText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontFamily: 'Inter-Bold',
  },
  milestoneImage: {
    width: 50,
    height: 50,
    borderRadius: 8,
    marginRight: 12,
  },
  milestoneInfo: {
    flex: 1,
  },
  milestoneName: {
    fontSize: 16,
    fontFamily: 'Inter-Bold',
    color: '#1F2937',
    marginBottom: 4,
  },
  addressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  milestoneAddress: {
    fontSize: 12,
    color: '#6B7280',
    marginLeft: 4,
    flex: 1,
    fontFamily: 'Inter-Regular',
  },
  durationButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0FDFA',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    alignSelf: 'flex-start',
  },
  durationText: {
    fontSize: 12,
    color: '#14B8A6',
    marginLeft: 4,
    fontFamily: 'Inter-Medium',
  },
  actionsContainer: {
    marginLeft: 8,
  },
  removeButton: {
    padding: 8,
  },
  optimizeContainer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  optimizeButton: {
    backgroundColor: '#14B8A6',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    shadowColor: '#14B8A6',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  optimizeButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontFamily: 'Inter-Bold',
  },
});