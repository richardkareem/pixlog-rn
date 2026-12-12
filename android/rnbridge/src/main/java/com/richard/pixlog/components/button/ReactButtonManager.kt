package com.richard.pixlog.components.button

import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.module.annotations.ReactModule
import com.facebook.react.uimanager.SimpleViewManager
import com.facebook.react.uimanager.ThemedReactContext
import com.facebook.react.uimanager.ViewManagerDelegate
import com.facebook.react.viewmanagers.CustomButtonManagerDelegate
import com.facebook.react.viewmanagers.CustomButtonManagerInterface
import com.facebook.react.uimanager.annotations.ReactProp;
@ReactModule(name = ReactButtonManager.REACT_CLASS)
class ReactButtonManager(
    private val callerContext : ReactApplicationContext
): SimpleViewManager<ReactButton>(), CustomButtonManagerInterface<ReactButton> {
    companion object{
        const val REACT_CLASS = "CustomButton"
    }

    private val delegate: ViewManagerDelegate<ReactButton> =
        CustomButtonManagerDelegate(this)

    override fun getName(): String = REACT_CLASS

    override fun createViewInstance(context: ThemedReactContext): ReactButton {
        return ReactButton(context)
    }

    override fun getDelegate(): ViewManagerDelegate<ReactButton> {
        return delegate
    }

    @ReactProp(name = "title")
    override fun setTitle(view: ReactButton, title: String?){
        view.titleState = title ?: ""
    }

    @ReactProp(name="variant")
    override fun setVariant(view: ReactButton, variant: String?){
        view.variantState = variant ?: "filled"
    }
    @ReactProp(name="disabled")
    override fun setDisabled(view: ReactButton, disabled: Boolean){
        view.disabledState = disabled
    }
}