import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';

// Define the type for the Pokemon state
export interface PokemonState {
  data: any | null;
  status: 'idle' | 'loading' | 'succeeded' | 'failed';
  error: string | null;
}

const initialState: PokemonState = {
  data: null,
  status: 'idle',
  error: null,
};

// Async thunk to fetch Pokemon data
export const fetchPokemon = createAsyncThunk(
  'pokemon/fetchPokemon',
  async (pokemonIdOrName: string | number) => {
    const response = await axios.get(`https://pokeapi.co/api/v2/pokemon/${pokemonIdOrName}`);
    return response.data;
  }
);

const pokemonSlice = createSlice({
  name: 'pokemon',
  initialState,
  reducers: {
    clearPokemonData: (state) => {
      state.data = null;
      state.status = 'idle';
      state.error = null;
    }
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchPokemon.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(fetchPokemon.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.data = action.payload;
      })
      .addCase(fetchPokemon.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.error.message || 'Failed to fetch Pokemon';
      });
  },
});

export const { clearPokemonData } = pokemonSlice.actions;
export default pokemonSlice.reducer;
