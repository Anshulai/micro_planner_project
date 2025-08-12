import React from 'react';
import {
  SafeAreaView,
  StyleSheet,
} from 'react-native';
import { RouteBuilder } from '@/components/RouteBuilder';

export default function SearchTab() {
  return (
    <SafeAreaView style={styles.container}>
      <RouteBuilder />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
});