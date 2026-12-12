package com.richard.pixlog.components.toast

import com.facebook.react.bridge.ReadableArray
import com.facebook.react.uimanager.SimpleViewManager
import com.facebook.react.uimanager.ThemedReactContext
import com.facebook.react.viewmanagers.CustomToastManagerDelegate
import com.facebook.react.viewmanagers.CustomToastManagerInterface

class ReactToastManager : SimpleViewManager<ReactToast>(), CustomToastManagerInterface<ReactToast> {
    private val delegate = CustomToastManagerDelegate(this)

    override fun getDelegate(): CustomToastManagerDelegate<ReactToast, ReactToastManager> = delegate

    override fun getName(): String = REACT_CLASS

    override fun createViewInstance(context: ThemedReactContext): ReactToast {
        return ReactToast(context)
    }

    override fun receiveCommand(root: ReactToast, commandId: String, args: ReadableArray?) {
        delegate.receiveCommand(root, commandId, args)
    }

    override fun show(view: ReactToast, text: String, variant: String) {
        view.showToast(text, variant)
    }

    companion object {
        const val REACT_CLASS = "CustomToast"
    }
}
