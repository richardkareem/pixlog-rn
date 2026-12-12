package com.richard.pixlog.utils

import android.content.Context
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import com.richard.pixlog.NativeLocalStorageSpec
import com.facebook.react.bridge.ReactApplicationContext
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.runBlocking
import android.util.Log
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.flow.firstOrNull
import kotlinx.coroutines.launch
import java.util.concurrent.ConcurrentHashMap

// Extension property untuk inisialisasi Jetpack DataStore Preferences
private val Context.sdkDataStore by preferencesDataStore(name = "sdk_prefs")

class PixlogSdkModule(reactContext: ReactApplicationContext) :
    NativeLocalStorageSpec(reactContext) {
    override fun getName() = NAME
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)
    private val memoryCache = ConcurrentHashMap<String, String>()
    override fun setItem(value: String, key: String) {
        memoryCache[key] = value
        val prefKey = stringPreferencesKey(key)
        scope.launch {
            getReactApplicationContext().sdkDataStore.edit { preferences ->
                preferences[prefKey] = value
            }
        }
    }

    override fun getItem(key: String): String? {

        memoryCache[key]?.let { cachedValue -> // Kalo ada datanya return else masuk block bawah
            return cachedValue
        }
        val prefKey = stringPreferencesKey(key)
        return runBlocking{
            Log.d(NAME, "getItem fired")
            val item = getReactApplicationContext().sdkDataStore.data.map { preferences ->
                preferences[prefKey]
            }.firstOrNull()

            return@runBlocking item
        }
    }

    override fun removeItem(key: String) {
        memoryCache.remove(key)
        val prefKey = stringPreferencesKey(key)
        scope.launch {
            getReactApplicationContext().sdkDataStore.edit { preferences ->
                preferences.remove(prefKey)
            }
        }
    }

    override fun clear() {
        memoryCache.clear()
        scope.launch {
            getReactApplicationContext().sdkDataStore.edit { preferences ->
                preferences.clear()
            }
        }
    }

    override fun invalidate() {
        super.invalidate()
        scope.cancel()
        memoryCache.clear()
    }

    companion object {
        const val NAME = "NativeLocalStorage"
    }
}