import { useEffect, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Alert, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useAuth } from '@/providers/AuthProvider';
import { supabase } from '@/providers/AuthProvider';

const fetchProfile = async (userId: string) => {
  const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle();
  if (error) {
    throw error;
  }
  return data;
};

const updateProfile = async ({
  userId,
  displayName,
  bio
}: {
  userId: string;
  displayName: string;
  bio: string;
}) => {
  const { error } = await supabase
    .from('profiles')
    .update({ display_name: displayName, bio })
    .eq('id', userId);
  if (error) {
    throw error;
  }
};

export default function ProfileScreen() {
  const { session, client } = useAuth();
  const userId = session?.user.id;
  const { data, isLoading } = useQuery({
    queryKey: ['profile', userId],
    queryFn: () => fetchProfile(userId!),
    enabled: Boolean(userId)
  });

  const [displayName, setDisplayName] = useState('');
  const [bio, setBio] = useState('');

  useEffect(() => {
    if (data) {
      setDisplayName(data.display_name ?? '');
      setBio(data.bio ?? '');
    }
  }, [data]);

  const mutation = useMutation({
    mutationFn: updateProfile,
    onSuccess: () => {
      Alert.alert('Profile updated');
    },
    onError: (error: Error) => {
      Alert.alert('Update failed', error.message);
    }
  });

  if (!session || !userId) {
    return null;
  }

  const handleSave = () => {
    mutation.mutate({
      userId,
      displayName,
      bio
    });
  };

  const signOut = async () => {
    await client.auth.signOut();
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Profile</Text>
      {isLoading ? (
        <Text style={styles.text}>Loading…</Text>
      ) : (
        <>
          <Text style={styles.label}>Display name</Text>
          <TextInput
            style={styles.input}
            value={displayName}
            onChangeText={setDisplayName}
            placeholder="Display name"
          />
          <Text style={styles.label}>Bio</Text>
          <TextInput
            style={[styles.input, styles.bio]}
            value={bio}
            onChangeText={setBio}
            multiline
            placeholder="Tell people about yourself"
          />
          <TouchableOpacity style={styles.button} onPress={handleSave} disabled={mutation.isPending}>
            <Text style={styles.buttonText}>{mutation.isPending ? 'Saving…' : 'Save changes'}</Text>
          </TouchableOpacity>
        </>
      )}
      <TouchableOpacity style={styles.signOut} onPress={signOut}>
        <Text style={styles.signOutText}>Sign out</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
    padding: 24
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 24
  },
  text: {
    color: '#fff'
  },
  label: {
    color: '#fff',
    marginTop: 12,
    marginBottom: 8
  },
  input: {
    backgroundColor: '#1c1c1e',
    padding: 16,
    borderRadius: 8,
    color: '#fff'
  },
  bio: {
    height: 120,
    textAlignVertical: 'top'
  },
  button: {
    marginTop: 24,
    backgroundColor: '#ff0050',
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center'
  },
  buttonText: {
    color: '#fff',
    fontWeight: '600'
  },
  signOut: {
    marginTop: 24,
    alignItems: 'center'
  },
  signOutText: {
    color: '#fff'
  }
});
