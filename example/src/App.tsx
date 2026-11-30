import { useState } from 'react';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ToastProvider, type ToastPosition } from '@asaddevworld/toast-stack';
import { Home } from './Home';

export default function App() {
  const [position, setPosition] = useState<ToastPosition>('top');
  const [maxVisible, setMaxVisible] = useState(3);
  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <ToastProvider position={position} maxVisible={maxVisible}>
          <Home
            position={position}
            onPosition={setPosition}
            maxVisible={maxVisible}
            onMaxVisible={setMaxVisible}
          />
        </ToastProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({ root: { flex: 1 } });
