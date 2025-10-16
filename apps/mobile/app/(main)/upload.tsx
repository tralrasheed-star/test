import { useState } from 'react';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system';
import { Alert, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Constants from 'expo-constants';
import { useAuth } from '@/providers/AuthProvider';

interface UploadUrlResponse {
  upload: {
    url: string;
    id: string;
  };
}

export default function UploadScreen() {
  const { session } = useAuth();
  const [uploading, setUploading] = useState(false);

  const pickVideo = async () => {
    if (!session?.access_token) {
      Alert.alert('Not signed in', 'Sign in again to upload.');
      return;
    }

    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Permission required', 'We need media permissions to upload reels.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Videos });
    if (result.canceled || result.assets.length === 0) {
      return;
    }

    const asset = result.assets[0];
    if (!asset.uri) {
      Alert.alert('Upload failed', 'No video URI found.');
      return;
    }

    try {
      setUploading(true);
      const backendUrl = Constants.expoConfig?.extra?.backendUrl ?? process.env.EXPO_PUBLIC_BACKEND_URL;
      if (!backendUrl) {
        throw new Error('Backend URL missing. Set EXPO_PUBLIC_BACKEND_URL.');
      }

      const response = await fetch(`${backendUrl}/api/upload-url`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`
        },
        body: JSON.stringify({
          userId: session.user.id
        })
      });

      if (!response.ok) {
        const text = await response.text();
        throw new Error(text || 'Failed to fetch upload URL');
      }

      const data = (await response.json()) as UploadUrlResponse;
      const fileInfo = await FileSystem.getInfoAsync(asset.uri);
      if (!fileInfo.exists) {
        throw new Error('Selected file not found on device.');
      }

      const uploadResult = await FileSystem.uploadAsync(data.upload.url, asset.uri, {
        httpMethod: 'PUT',
        uploadType: FileSystem.FileSystemUploadType.BINARY_CONTENT,
        headers: {
          'Content-Type': asset.mimeType ?? 'video/mp4'
        }
      });

      if (uploadResult.status !== 200) {
        throw new Error('Mux upload failed');
      }

      Alert.alert('Upload started', 'Your reel is processing. It will appear once encoding finishes.');
    } catch (error) {
      Alert.alert('Upload failed', (error as Error).message);
    } finally {
      setUploading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Upload a new reel</Text>
      <TouchableOpacity style={styles.button} onPress={pickVideo} disabled={uploading}>
        <Text style={styles.buttonText}>{uploading ? 'Uploading…' : 'Select from library'}</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#000',
    padding: 24
  },
  title: {
    color: '#fff',
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 32
  },
  button: {
    backgroundColor: '#ff0050',
    paddingHorizontal: 24,
    paddingVertical: 16,
    borderRadius: 12
  },
  buttonText: {
    color: '#fff',
    fontWeight: '600'
  }
});
