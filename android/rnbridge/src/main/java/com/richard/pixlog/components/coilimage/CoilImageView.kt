package com.richard.pixlog.components.coilimage

import android.content.Context
import androidx.appcompat.widget.AppCompatImageView
import coil.load

class CoilImageView(context: Context) : AppCompatImageView(context) {

    fun setImageUrl(url: String?) {
        if (url.isNullOrBlank()) {
            setImageDrawable(null)
            return
        }

        load(url, CoilImageLoader.create(context)) {
            crossfade(false)
        }
    }
}