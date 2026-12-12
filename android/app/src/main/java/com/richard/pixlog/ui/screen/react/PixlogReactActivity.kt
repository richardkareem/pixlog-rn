package com.richard.pixlog.ui.screen.react

import com.facebook.react.ReactActivity
import com.facebook.react.ReactActivityDelegate
import com.facebook.react.defaults.DefaultReactActivityDelegate

class PixlogReactActivity : ReactActivity() {
    override fun getMainComponentName(): String? = null

    override fun createReactActivityDelegate(): ReactActivityDelegate {
        return object : DefaultReactActivityDelegate(this, "dummy", fabricEnabled = true) {
            override fun getMainComponentName(): String {
                return intent.getStringExtra("moduleName") ?: "Pixlog"
            }
            override fun getLaunchOptions(): android.os.Bundle? {
                return intent.getBundleExtra("initialProps")
            }
        }
    }

    override fun onResume() {
        super.onResume()
    }


}