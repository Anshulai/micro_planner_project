import React, { useState, useEffect } from 'react';
import {
  View,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Keyboard,
} from 'react-native';
import { Search, X } from 'lucide-react-native';
import { searchPlaces } from '@/utils/placesApi';
import { useApp } from '@/context/AppContext';

interface Props {
  onSearchFocus?: () => void;
  onSearchBlur?: () => void;
}

export const PlaceSearchBar: React.FC<Props> = ({ onSearchFocus, onSearchBlur }) => {
  const { state, actions } = useApp();
  const [query, setQuery] = useState('');
  const [isTyping, setIsTyping] = useState(false);

  useEffect(() => {
    const searchTimeout = setTimeout(async () => {
      if (query.trim().length >= 2) {
        actions.setSearching(true);
        try {
          const results = await searchPlaces(query, state.currentLocation || undefined);
          actions.setSearchResults(results);
        } catch (error) {
          console.error('Search error:', error);
          actions.setSearchResults([]);
        } finally {
          actions.setSearching(false);
        }
      } else {
        actions.setSearchResults([]);
      }
      setIsTyping(false);
    }, 500);

    return () => clearTimeout(searchTimeout);
  }, [query, state.currentLocation]);

  const handleSearchChange = (text: string) => {
    setQuery(text);
    setIsTyping(true);
    if (text.trim().length >= 2) {
      actions.setSearching(true);
    }
  };

  const clearSearch = () => {
    setQuery('');
    actions.setSearchResults([]);
    Keyboard.dismiss();
  };

  return (
    <View style={styles.container}>
      <View style={styles.searchContainer}>
        <Search size={20} color="#6B7280" style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search for places to visit..."
          placeholderTextColor="#9CA3AF"
          value={query}
          onChangeText={handleSearchChange}
          onFocus={onSearchFocus}
          onBlur={onSearchBlur}
          autoCorrect={false}
          autoCapitalize="words"
        />
        {(state.isSearching || isTyping) && (
          <ActivityIndicator size="small" color="#14B8A6" style={styles.loadingIcon} />
        )}
        {query.length > 0 && !state.isSearching && !isTyping && (
          <TouchableOpacity onPress={clearSearch} style={styles.clearButton}>
            <X size={20} color="#6B7280" />
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  searchIcon: {
    marginRight: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: '#1F2937',
    fontFamily: 'Inter-Regular',
  },
  loadingIcon: {
    marginLeft: 8,
  },
  clearButton: {
    marginLeft: 8,
    padding: 4,
  },
});