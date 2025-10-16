import { useState } from 'react';
import { Link } from 'expo-router';
import { Alert, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useAuth } from '@/providers/AuthProvider';

export default function SignUpScreen() {
  const { client } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSignUp = async () => {
    if (!username.trim()) {
      Alert.alert('Validation', 'Username is required.');
      return;
    }

    try {
      setLoading(true);
      const { data, error } = await client.auth.signUp({ email, password });
      if (error) {
        Alert.alert('Sign up failed', error.message);
        return;
      }
      if (data.user) {
        const { error: profileError } = await client.from('profiles').upsert({
          id: data.user.id,
          username,
          display_name: username
        });
        if (profileError) {
          Alert.alert('Profile error', profileError.message);
        } else {
          Alert.alert('Check your email', 'Confirm your email to complete sign up.');
        }
      }
    } catch (error) {
      Alert.alert('Sign up failed', (error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Create account</Text>
      <TextInput
        style={styles.input}
        placeholder="Username"
        autoCapitalize="none"
        value={username}
        onChangeText={setUsername}
      />
      <TextInput
        style={styles.input}
        placeholder="Email"
        autoCapitalize="none"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
      />
      <TextInput
        style={styles.input}
        placeholder="Password"
        secureTextEntry
        value={password}
        onChangeText={setPassword}
      />
      <TouchableOpacity style={styles.button} onPress={handleSignUp} disabled={loading}>
        <Text style={styles.buttonText}>{loading ? 'Signing up…' : 'Sign Up'}</Text>
      </TouchableOpacity>
      <Link href="/(auth)/signin" style={styles.link}>
        Already have an account? Sign In
      </Link>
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
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 24
  },
  input: {
    width: '100%',
    backgroundColor: '#1c1c1e',
    borderRadius: 8,
    padding: 16,
    color: '#fff',
    marginBottom: 16
  },
  button: {
    width: '100%',
    backgroundColor: '#ff0050',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center'
  },
  buttonText: {
    color: '#fff',
    fontWeight: '600'
  },
  link: {
    marginTop: 16,
    color: '#fff'
  }
});
