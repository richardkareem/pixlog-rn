import { StyleSheet, Text, View } from 'react-native'
import React from 'react'
import HomeScreen from './app/modules/home'
import SettingScreen from './app/modules/setting'

const App = () => {
  return (
    <View>
      <HomeScreen />
      <SettingScreen />
    </View>
  )
}

export default App

