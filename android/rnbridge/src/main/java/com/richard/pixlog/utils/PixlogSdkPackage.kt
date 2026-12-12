package com.richard.pixlog.utils

import com.facebook.react.BaseReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.module.model.ReactModuleInfo
import com.facebook.react.module.model.ReactModuleInfoProvider
import com.facebook.react.uimanager.ViewManager
import com.richard.pixlog.components.compass.ReactCompassManager
import com.richard.pixlog.components.button.ReactButtonManager
import com.richard.pixlog.components.toast.ReactToastManager
import com.richard.pixlog.utils.PixlogSdkModule
// import com.richard.pixlog.components.coilimage.CoilImageManager


class PixlogSdkPackage: BaseReactPackage() {

    // Component
    override fun createViewManagers(reactContext: ReactApplicationContext): List<ViewManager<*, *>> {
        return listOf(
            ReactCompassManager(reactContext),
            ReactButtonManager(reactContext),
            ReactToastManager(),
            // CoilImageManager()
        )
    }

    override fun getModule(name: String, reactContext: ReactApplicationContext): NativeModule? {
        when(name){
            PixlogSdkModule.NAME -> return PixlogSdkModule(reactContext)
        }
        return null
    }

    override fun getReactModuleInfoProvider() = ReactModuleInfoProvider {
        mapOf(
            PixlogSdkModule.NAME to ReactModuleInfo(
                PixlogSdkModule.NAME,
                PixlogSdkModule::class.java.name,
                false,
                false,
                false,
                true
            )
        )
    }
}