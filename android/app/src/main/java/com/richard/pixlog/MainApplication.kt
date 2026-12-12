package com.richard.pixlog

import android.app.Application
import android.os.Looper
import android.os.Handler

import com.facebook.react.ReactApplication
import com.facebook.react.ReactHost
import com.facebook.react.ReactNativeHost
import com.facebook.react.defaults.DefaultNewArchitectureEntryPoint.load
import com.facebook.soloader.SoLoader
import com.facebook.react.soloader.OpenSourceMergedSoMapping
import com.pixlogsdk.RNPixlogSDK
import com.richard.pixlog.rnbridge.PixlogReactHost
import com.richard.pixlog.ui.screen.react.coilimage.CoilImageViewDelegate

class MainApplication : Application(), ReactApplication {
    private val pixlogReactHost by lazy {
        PixlogReactHost(
            application = this,
            isForDemo = BuildConfig.IS_FOR_DEMO,
            isDebug = BuildConfig.DEBUG,
            isNewArchitectureEnabled = BuildConfig.IS_NEW_ARCHITECTURE_ENABLED,
            isHermesEnabled = BuildConfig.IS_HERMES_ENABLED
        )
    }

    override val reactNativeHost: ReactNativeHost
        get() = pixlogReactHost.reactNativeHost

    override val reactHost: ReactHost
        get() = pixlogReactHost.reactHost

    override fun onCreate() {
        super.onCreate()
        SoLoader.init(this, OpenSourceMergedSoMapping)
        if (BuildConfig.IS_NEW_ARCHITECTURE_ENABLED) {
            load()
        }

        RNPixlogSDK.getInstance().setCoilImageDelegate(CoilImageViewDelegate())

        // main thread
        Handler(Looper.getMainLooper()).post{
            reactHost.start()
        }
    }
}