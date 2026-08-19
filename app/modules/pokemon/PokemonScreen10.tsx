import React, { useEffect } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, Image } from 'react-native';
import { useAppDispatch, useAppSelector } from '../../redux/hooks';
import { fetchPokemon, clearPokemonData } from '../../redux/pokemonSlice';

const PokemonScreen10 = () => {
  const dispatch = useAppDispatch();
  const { data, status, error } = useAppSelector((state) => state.pokemon);

  useEffect(() => {
    dispatch(fetchPokemon(143)); // Fetch Snorlax
    return () => {
      dispatch(clearPokemonData());
    };
  }, [dispatch]);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Pokemon Screen 10</Text>
      
      {status === 'loading' && <ActivityIndicator size="large" color="#0000ff" />}
      
      {status === 'failed' && <Text style={styles.error}>Error: {error}</Text>}
      
      {status === 'succeeded' && data && (
        <View style={styles.card}>
          <Image 
            source={{ uri: data.sprites?.front_default }} 
            style={styles.image} 
          />
          <Text style={styles.name}>{data.name.toUpperCase()}</Text>
          <Text style={styles.detail}>Height: {data.height}</Text>
          <Text style={styles.detail}>Weight: {data.weight}</Text>
        </View>
      )}

      <Text style={styles.stuckText}>You are stuck here! (End of screens 10)</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: '#FAF8FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 20,
    color: '#1C1B1F',
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    marginBottom: 20,
    width: '80%',
  },
  image: {
    width: 150,
    height: 150,
  },
  name: {
    fontSize: 22,
    fontWeight: 'bold',
    marginTop: 10,
    color: '#6750A4',
  },
  detail: {
    fontSize: 16,
    color: '#49454F',
    marginTop: 5,
  },
  error: {
    color: 'red',
    fontSize: 16,
  },
  stuckText: {
    marginTop: 20,
    fontSize: 16,
    fontStyle: 'italic',
    color: '#6750A4',
  },
});

export default PokemonScreen10;
