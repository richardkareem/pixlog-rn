package com.richard.pixlog.components.button

import android.content.Context
import android.util.AttributeSet
import android.util.Log
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material3.Button
import androidx.compose.material3.Icon
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.AbstractComposeView
import androidx.compose.ui.unit.dp
import androidx.compose.ui.tooling.preview.Preview
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.ReactContext
import com.facebook.react.bridge.WritableMap
import com.facebook.react.uimanager.UIManagerHelper
import com.facebook.react.uimanager.events.Event

class OnSizeChangedEvent(surfaceId: Int, viewId: Int, private val payload: WritableMap) : Event<OnSizeChangedEvent>(surfaceId, viewId) {
    override fun getEventName(): String = "topSizeChanged"
    override fun getEventData(): WritableMap = payload
}

class OnPressEvent(surfaceId: Int, viewId: Int) : Event<OnPressEvent>(surfaceId, viewId) {
    override fun getEventName(): String = "topPress"
    override fun getEventData(): WritableMap? = null
}

class ReactButton @JvmOverloads constructor(
    context: Context,
    attributeSet : AttributeSet? = null,
    defStyleAttr : Int = 0
) : AbstractComposeView(context = context, attrs = attributeSet, defStyleAttr = defStyleAttr) {

    var titleState by mutableStateOf("")
    var variantState by mutableStateOf("filled")
    var disabledState by mutableStateOf(false)

    fun emitOnSizeChanged(payload: WritableMap, reactContext: ReactContext){
        val surfaceId = UIManagerHelper.getSurfaceId(reactContext)
        val eventDispatcher = UIManagerHelper.getEventDispatcherForReactTag(reactContext, id)

        val event = OnSizeChangedEvent(surfaceId, id, payload)
        eventDispatcher?.dispatchEvent(event)
    }

    fun emitOnPress(reactContext: ReactContext) {
        val surfaceId = UIManagerHelper.getSurfaceId(reactContext)
        val eventDispatcher = UIManagerHelper.getEventDispatcherForReactTag(reactContext, id)
        val event = OnPressEvent(surfaceId, id)
        eventDispatcher?.dispatchEvent(event)
    }

    @Composable
    override fun Content() {
        MyCustomButton(
            title = titleState,
            variant = variantState,
            disabled = disabledState,
            onClick = {
                if (!disabledState) {
                    val reactContext = context as? ReactContext
                    if (reactContext != null) {
                        emitOnPress(reactContext)
                    }
                }
            },
            modifier = Modifier.fillMaxSize()
        )
    }
}

@Composable
fun MyCustomButton(title: String, variant: String, disabled: Boolean = false, onClick: () -> Unit = {}, modifier: Modifier = Modifier) {
    when(variant){
        "default", "filled" -> {
            Button(
                onClick = onClick,
                modifier = modifier,
                enabled = !disabled
            ) {
                Text(text = title)
            }
        }
        "outlined" -> {
            OutlinedButton(
                onClick = onClick,
                modifier = modifier,
                enabled = !disabled
            ) {
                Text(text = title)
            }
        }
        "icon" -> {
            OutlinedButton(
                onClick = onClick,
                modifier = modifier,
                enabled = !disabled
            ) {
                Icon(
                    imageVector = Icons.Default.Add,
                    contentDescription = title,
                    modifier = Modifier.size(ButtonDefaults.IconSize)
                )
                Spacer(modifier = Modifier.width(8.dp))
                Text(text = title)
            }
        }
    }
}

@Preview(showBackground = true)
@Composable
fun PreviewMyCustomButton() {
    MyCustomButton(title = "Preview Tombol", variant = "icon", disabled = false)
}