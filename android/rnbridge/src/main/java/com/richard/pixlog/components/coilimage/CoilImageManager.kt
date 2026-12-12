package com.richard.pixlog.components.coilimage

import com.facebook.react.module.annotations.ReactModule
import com.facebook.react.uimanager.SimpleViewManager
import com.facebook.react.uimanager.ThemedReactContext
import com.facebook.react.uimanager.ViewManagerDelegate
import com.facebook.react.uimanager.annotations.ReactProp
import com.facebook.react.viewmanagers.CoilImageManagerInterface
import com.facebook.react.viewmanagers.CoilImageManagerDelegate

@ReactModule(name = CoilImageManager.REACT_CLASS)
class CoilImageManager :
    SimpleViewManager<CoilImageView>(),
    CoilImageManagerInterface<CoilImageView> {

    private val delegate =
        CoilImageManagerDelegate<CoilImageView, CoilImageManager>(this)

    override fun getDelegate(): ViewManagerDelegate<CoilImageView> {
        return delegate
    }

    override fun getName() = REACT_CLASS

    override fun createViewInstance(
        context: ThemedReactContext
    ): CoilImageView {
        return CoilImageView(context)
    }


    @ReactProp(name = "sourceUrl")
    override fun setSourceUrl(
        view: CoilImageView?,
        value: String?
    ) {
        view?.setImageUrl(value)
    }

    override fun setResizeMode(
        view: CoilImageView?,
        value: String?
    ) {
//        TODO("Not yet implemented")
    }

    companion object {
        const val REACT_CLASS = "CoilImage"
    }
}