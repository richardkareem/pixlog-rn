package com.richard.pixlog.components.compass

import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.module.annotations.ReactModule
import com.facebook.react.uimanager.SimpleViewManager
import com.facebook.react.uimanager.ThemedReactContext
import com.facebook.react.uimanager.ViewManagerDelegate
import com.facebook.react.viewmanagers.CustomCompassManagerDelegate
import com.facebook.react.viewmanagers.CustomCompassManagerInterface

@ReactModule(name = ReactCompassManager.REACT_CLASS)
class ReactCompassManager(
    private val callerContext: ReactApplicationContext
) : SimpleViewManager<ReactCompass>(), CustomCompassManagerInterface<ReactCompass> {

    companion object {
        const val REACT_CLASS = "CustomCompass"
    }

    private val delegate: ViewManagerDelegate<ReactCompass> =
        CustomCompassManagerDelegate(this)

    override fun getName(): String = REACT_CLASS

    override fun createViewInstance(context: ThemedReactContext): ReactCompass {
        return ReactCompass(context)
    }

    override fun getDelegate(): ViewManagerDelegate<ReactCompass> {
        return delegate
    }



    // You can also add @ReactProp methods if the compass accepts props from JS
}