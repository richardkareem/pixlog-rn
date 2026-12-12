package com.richard.pixlog.rnbridge

import android.app.Application
import com.facebook.react.ReactHost
import com.facebook.react.ReactNativeHost
import com.facebook.react.ReactPackage
import com.facebook.react.defaults.DefaultReactHost.getDefaultReactHost
import com.facebook.react.defaults.DefaultReactNativeHost
class PixlogReactHost(
    private val application: Application,
    private val isForDemo: Boolean,
    private val isDebug: Boolean,
    private val isNewArchitectureEnabled: Boolean,
    private val isHermesEnabled: Boolean
) {
    val reactNativeHost: ReactNativeHost by lazy {
        object : DefaultReactNativeHost(application) {
            override fun getPackages(): List<ReactPackage> = listOf(
                com.facebook.react.shell.MainReactPackage(),
                com.reactnativecommunity.clipboard.ClipboardPackage(),
                com.th3rdwave.safeareacontext.SafeAreaContextPackage(),
                com.swmansion.reanimated.ReanimatedPackage(),
                com.swmansion.worklets.WorkletsPackage(),
                com.richard.pixlog.utils.PixlogSdkPackage(),
                com.pixlogsdk.RNPixlogSDKPackage(),
            )

            override fun getJSMainModuleName(): String = "index"

            override fun getUseDeveloperSupport(): Boolean =
                if (isForDemo) false else isDebug

            override fun getBundleAssetName(): String? =
                if (isForDemo) "index.android.bundle" else super.getBundleAssetName()

            override val isNewArchEnabled: Boolean = isNewArchitectureEnabled
            override val isHermesEnabled: Boolean = this@PixlogReactHost.isHermesEnabled
        }
    }

    val reactHost: ReactHost by lazy {
        getDefaultReactHost(application.applicationContext, reactNativeHost)
    }
}
