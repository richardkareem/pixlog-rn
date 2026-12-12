package com.richard.pixlog.ui.screen.react

import android.app.Activity
import android.content.Context
import android.content.Intent
import android.os.Bundle
import com.facebook.react.bridge.ReadableMap
import com.pixlogsdk.RNPixlogSDKDelegate
import com.facebook.react.bridge.Arguments

class NewPixlogSDK() : RNPixlogSDKDelegate {
    companion object {
        @Volatile
        var instance : NewPixlogSDK? = null
        fun initialize(): NewPixlogSDK = instance ?: synchronized(this){
            instance ?: NewPixlogSDK()
        }.also { instance = it }
    }

    override fun push(
        screenName: String,
        data: ReadableMap?,
        currentActivity: Activity?
    ) {
        runCatching {
            try {
                if(currentActivity != null){
                    val intent = Intent(currentActivity, PixlogReactActivity::class.java)
                    intent.putExtra("moduleName", screenName)
                    if(data != null){
                        intent.putExtra("initialProps", Arguments.toBundle(data))
                    }
                    currentActivity.startActivity(intent)
                }
            }catch(e: Exception){
                // no op
            }
        }
    }

    override fun pop(currentActivity: Activity?) {
        runCatching {
            if(currentActivity != null){
                try {
                    currentActivity.finish()
                }catch (e: Exception){

                }
            }
        }
    }


}