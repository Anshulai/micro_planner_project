import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Image,
} from 'react-native';
import { MapPin, Star, Plus } from 'lucide-react-native';
import { useApp } from '@/context/AppContext';
import { PlaceSearchResult, Milestone } from '@/types';

export const SearchResults: React.FC = () => {
  const { state, actions } = useApp();

  const addPlaceAsMilestone = (place: PlaceSearchResult) => {
    // Check if already added
    const alreadyAdded = state.milestones.some(m => m.placeId === place.placeId);
    if (alreadyAdded) return;

    const milestone: Milestone = {
      id: `milestone_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      name: place.name,
      address: place.address,
      coordinates: place.coordinates,
      estimatedDuration: 30, // Default 30 minutes
      order: state.milestones.length + 1,
      completed: false,
      placeId: place.placeId,
      rating: place.rating,
      photoUrl: place.photoUrl,
    };

    actions.addMilestone(milestone);
  };

  const isAlreadyAdded = (placeId: string) => {
    return state.milestones.some(m => m.placeId === placeId);
  };

  if (state.searchResults.length === 0) {
    if (state.isSearching) {
      return (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>Searching for places...</Text>
        </View>
      );
    }
    return null;
  }

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {state.searchResults.map((place) => (
        <TouchableOpacity
          key={place.placeId}
          style={[
            styles.resultCard,
            isAlreadyAdded(place.placeId) && styles.addedCard
          ]}
          onPress={() => addPlaceAsMilestone(place)}
          disabled={isAlreadyAdded(place.placeId)}
        >
          <View style={styles.resultContent}>
            {place.photoUrl && (
              <Image source={{ uri: place.photoUrl }} style={styles.placeImage} />
            )}
            <View style={styles.placeInfo}>
              <Text style={styles.placeName} numberOfLines={2}>
                {place.name}
              </Text>
              <View style={styles.addressRow}>
                <MapPin size={14} color="#6B7280" />
                <Text style={styles.placeAddress} numberOfLines={2}>
                  {place.address}
                </Text>
              </View>
              <View style={styles.metaRow}>
                {place.rating && (
                  <View style={styles.ratingContainer}>
                    <Star size={14} color="#F59E0B" />
                    <Text style={styles.rating}>{place.rating}</Text>
                  </View>
                )}
                {place.distance && (
                  <Text style={styles.distance}>
                    {place.distance < 1 
                      ? `${Math.round(place.distance * 1000)}m away`
                      : `${place.distance}km away`
                    }
                  </Text>
                )}
              </View>
            </View>
            <View style={styles.addButtonContainer}>
              {isAlreadyAdded(place.placeId) ? (
                <View style={styles.addedButton}>
                  <Text style={styles.addedText}>Added</Text>
                </View>
              ) : (
                <View style={styles.addButton}>
                  <Plus size={20} color="#FFFFFF" />
                </View>
              )}
            </View>
          </View>
        </TouchableOpacity>
      ))}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 16,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyText: {
    fontSize: 16,
    color: '#6B7280',
    fontFamily: 'Inter-Regular',
  },
  resultCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  addedCard: {
    opacity: 0.7,
    borderColor: '#10B981',
    backgroundColor: '#F0FDF4',
  },
  resultContent: {
    flexDirection: 'row',
    padding: 16,
    alignItems: 'center',
  },
  placeImage: {
    width: 60,
    height: 60,
    borderRadius: 8,
    marginRight: 12,
  },
  placeInfo: {
    flex: 1,
  },
  placeName: {
    fontSize: 16,
    fontFamily: 'Inter-Bold',
    color: '#1F2937',
    marginBottom: 4,
  },
  addressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  placeAddress: {
    fontSize: 14,
    color: '#6B7280',
    marginLeft: 4,
    flex: 1,
    fontFamily: 'Inter-Regular',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rating: {
    fontSize: 14,
    color: '#F59E0B',
    marginLeft: 4,
    fontFamily: 'Inter-Medium',
  },
  distance: {
    fontSize: 12,
    color: '#6B7280',
    fontFamily: 'Inter-Regular',
  },
  addButtonContainer: {
    marginLeft: 12,
  },
  addButton: {
    backgroundColor: '#14B8A6',
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  addedButton: {
    backgroundColor: '#10B981',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  addedText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontFamily: 'Inter-Medium',
  },
});