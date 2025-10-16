import { useQuery } from '@tanstack/react-query';
import { ActivityIndicator, FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useAuth } from '@/providers/AuthProvider';
import { supabase } from '@/providers/AuthProvider';
import { useCallback } from 'react';
import { Video } from 'expo-av';

interface ReelRow {
  id: string;
  playback_id: string;
  hls_url: string;
  poster: string | null;
  duration: number | null;
  created_at: string;
  profiles: {
    username: string | null;
    display_name: string | null;
  } | null;
}

const fetchReels = async (): Promise<ReelRow[]> => {
  const { data, error } = await supabase
    .from('reels')
    .select('id, playback_id, hls_url, poster, duration, created_at, profiles(username, display_name)')
    .eq('published', true)
    .order('created_at', { ascending: false });
  if (error) {
    throw error;
  }
  return data as ReelRow[];
};

export default function FeedScreen() {
  const { session } = useAuth();
  const { data, isLoading, refetch } = useQuery({
    queryKey: ['reels'],
    queryFn: fetchReels,
    enabled: Boolean(session)
  });

  const renderItem = useCallback(({ item }: { item: ReelRow }) => {
    return (
      <View style={styles.reelContainer}>
        <Video
          source={{ uri: item.hls_url }}
          style={styles.video}
          shouldPlay
          isLooping
          useNativeControls
          resizeMode="cover"
        />
        <View style={styles.overlay}>
          <Text style={styles.username}>@{item.profiles?.username ?? 'unknown'}</Text>
          <Text style={styles.meta}>{Math.round(item.duration ?? 0)}s · {new Date(item.created_at).toLocaleString()}</Text>
        </View>
      </View>
    );
  }, []);

  if (!session) {
    return null;
  }

  if (isLoading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator color="#fff" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={data ?? []}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        pagingEnabled
        onRefresh={refetch}
        refreshing={isLoading}
      />
      <TouchableOpacity style={styles.refreshButton} onPress={() => refetch()}>
        <Text style={styles.refreshText}>Refresh</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000'
  },
  loading: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#000'
  },
  reelContainer: {
    height: '100%',
    width: '100%'
  },
  video: {
    flex: 1
  },
  overlay: {
    position: 'absolute',
    bottom: 48,
    left: 16,
    right: 16
  },
  username: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 18
  },
  meta: {
    color: '#fff',
    marginTop: 4
  },
  refreshButton: {
    position: 'absolute',
    top: 64,
    right: 16,
    backgroundColor: '#ff0050',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20
  },
  refreshText: {
    color: '#fff',
    fontWeight: '600'
  }
});
