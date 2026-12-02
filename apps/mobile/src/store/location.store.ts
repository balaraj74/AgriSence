import { create } from 'zustand';
import * as Location from 'expo-location';

interface LocationState {
  location: { latitude: number; longitude: number } | null;
  errorMsg: string | null;
  isLoading: boolean;
  statusText: string;
  fetchLocation: (force?: boolean) => Promise<void>;
  setLocation: (loc: { latitude: number; longitude: number } | null) => void;
}

let activeFetchPromise: Promise<void> | null = null;

export const useLocationStore = create<LocationState>((set, get) => ({
  location: null,
  errorMsg: null,
  isLoading: false,
  statusText: '',
  setLocation: (loc) => set({ location: loc }),
  fetchLocation: async (force = false) => {
    const shouldForce = force === true;
    // Reuse any in-flight acquisition so overlapping callers wait for completion
    if (activeFetchPromise) return activeFetchPromise;
    if (get().isLoading) return;
    if (get().location && !shouldForce) return;

    activeFetchPromise = (async () => {
      set({ isLoading: true, errorMsg: null, statusText: 'Requesting permission...' });
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
          set({
            errorMsg: 'Location permission denied. Enable location to use location-based features.',
            isLoading: false,
            statusText: '',
          });
          return;
        }

        set({ statusText: 'Locating...' });
        let currentLoc: Location.LocationObject | null = null;
        try {
          currentLoc = await Location.getCurrentPositionAsync({
            accuracy: Location.Accuracy.Balanced,
          });
        } catch {
          currentLoc = await Location.getLastKnownPositionAsync();
        }

        if (!currentLoc) {
          throw new Error('GPS signal unavailable. Please enable Location services and try again.');
        }

        set({
          location: {
            latitude: currentLoc.coords.latitude,
            longitude: currentLoc.coords.longitude,
          },
          isLoading: false,
          statusText: '',
        });
      } catch (e: any) {
        console.error('Location fetch error:', e);
        set({ errorMsg: e.message || 'Unable to retrieve location.', isLoading: false, statusText: '' });
      } finally {
        activeFetchPromise = null;
      }
    })();

    return activeFetchPromise;
  },
}));
