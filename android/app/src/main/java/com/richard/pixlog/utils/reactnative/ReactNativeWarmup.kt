package com.richard.pixlog.utils.reactnative

import com.richard.pixlog.MainApplication

object ReactNativeWarmup {
    private var started = false

    fun preload(application: MainApplication){
        if(started) return
        started = true

        application.reactHost.start()
    }
}
