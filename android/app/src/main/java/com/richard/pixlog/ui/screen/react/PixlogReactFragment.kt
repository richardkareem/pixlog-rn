package com.richard.pixlog.ui.screen.react

import android.os.Bundle
import com.facebook.react.ReactFragment
import com.facebook.react.modules.core.DefaultHardwareBackBtnHandler

class PixlogReactFragment : ReactFragment() {

    override fun onCreate(savedInstanceState: Bundle?) {
        val args = arguments ?: Bundle()
        if (!args.containsKey("arg_component_name")) {
            args.putString("arg_component_name", "HomeScreen")
        }
        arguments = args
        super.onCreate(savedInstanceState)
    }



}