package com.richard.pixlog.components.toast

import android.content.Context
import android.util.AttributeSet
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.tween
import androidx.compose.animation.slideInVertically
import androidx.compose.animation.slideOutVertically
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.wrapContentSize
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.AbstractComposeView
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.tooling.preview.Preview
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Popup
import androidx.compose.ui.window.PopupProperties
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

class ReactToast @JvmOverloads constructor(
    context: Context,
    attributeSet: AttributeSet? = null,
    defStyleAttr: Int = 0
) : AbstractComposeView(context, attributeSet, defStyleAttr) {

    private var toastText by mutableStateOf("")
    private var toastVariant by mutableStateOf("default")
    private var isVisible by mutableStateOf(false)
    private var hideJob: Job? = null

    fun showToast(text: String, variant: String) {
        android.util.Log.d("REACT_TOAST", "showToast called: text=$text, variant=$variant")
        toastText = text
        toastVariant = variant
        isVisible = true

        hideJob?.cancel()
        hideJob = CoroutineScope(Dispatchers.Main).launch {
            delay(3000)
            isVisible = false
        }
    }

    @Composable
    override fun Content() {
        ToastPopup(
            isVisible = isVisible,
            toastText = toastText,
            toastVariant = toastVariant
        )
    }
}

@Composable
fun ToastPopup(
    isVisible: Boolean,
    toastText: String,
    toastVariant: String,
    alignment: Alignment = Alignment.TopCenter,
    offset: IntOffset = IntOffset(0, 150),
    properties: PopupProperties = PopupProperties(focusable = false, dismissOnBackPress = false, dismissOnClickOutside = false)
) {
    androidx.compose.ui.window.Popup(
        alignment = alignment,
        offset = offset,
        properties = properties
    ) {
        ToastContent(isVisible, toastText, toastVariant)
    }
}

@Composable
fun ToastContent(isVisible: Boolean, toastText: String, toastVariant: String) {
    AnimatedVisibility(
        visible = isVisible,
        enter = slideInVertically(
            initialOffsetY = { -it },
            animationSpec = tween(durationMillis = 300)
        ) + fadeIn(animationSpec = tween(300)),
        exit = slideOutVertically(
            targetOffsetY = { -it },
            animationSpec = tween(durationMillis = 300)
        ) + fadeOut(animationSpec = tween(300))
    ) {
        val backgroundColor = when (toastVariant) {
            "warning" -> Color(0xFFFF9800)
            "error" -> Color(0xFFF44336)
            else -> Color(0xFF4CAF50)
        }

        Box(
            modifier = Modifier
                .fillMaxWidth(0.9f)
                .background(
                    color = backgroundColor,
                    shape = RoundedCornerShape(8.dp)
                )
                .padding(horizontal = 16.dp, vertical = 12.dp),
            contentAlignment = Alignment.Center
        ) {
            Text(
                text = toastText,
                color = Color.White,
                fontWeight = FontWeight.Bold,
                fontSize = 16.sp
            )
        }
    }
}

@Preview
@Composable
fun PreviewToast(){
   Text("HELLOW")
}
