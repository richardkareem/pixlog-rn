package com.richard.pixlog.ui.screen.react.coilimage

import android.content.Context
import android.view.View
import android.widget.ImageView.ScaleType
import androidx.appcompat.widget.AppCompatImageView
import coil.dispose
import coil.load
import com.pixlogsdk.components.CoilImageDelegate
import com.richard.pixlog.utils.CoilImageLoader

class CoilImageView(context: Context) : AppCompatImageView(context) {

    init {
        scaleType = ScaleType.CENTER_CROP
    }

    fun setImageUrl(url: String?) {
        if (url.isNullOrBlank()) {
            clearImage()
            return
        }

        load(url, CoilImageLoader.create(context)) {
            crossfade(false)
        }
    }

    fun setResizeMode(resizeMode: String?) {
        scaleType = when (resizeMode) {
            "contain" -> ScaleType.FIT_CENTER
            "stretch" -> ScaleType.FIT_XY
            "center" -> ScaleType.CENTER_INSIDE
            "cover", null -> ScaleType.CENTER_CROP
            else -> ScaleType.CENTER_CROP
        }
    }

    fun clearImage() {
        dispose()
        setImageDrawable(null)
    }
}

class CoilImageViewDelegate : CoilImageDelegate {

    override fun createView(context: Context): View {
        return CoilImageView(context)
    }

    override fun loadImage(view: View, url: String?) {
        (view as? CoilImageView)?.setImageUrl(url)
    }

    override fun setResizeMode(view: View, resizeMode: String?) {
        (view as? CoilImageView)?.setResizeMode(resizeMode)
    }

    override fun onDropView(view: View) {
        (view as? CoilImageView)?.clearImage()
    }
}
