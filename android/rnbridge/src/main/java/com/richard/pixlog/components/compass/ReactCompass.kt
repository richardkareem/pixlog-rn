package com.richard.pixlog.components.compass

import android.content.Context
import android.graphics.Color
import android.hardware.Sensor
import android.hardware.SensorEvent
import android.hardware.SensorEventListener
import android.hardware.SensorManager
import android.view.Gravity
import android.view.animation.Animation
import android.view.animation.RotateAnimation
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.TextView
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.ReactContext
import com.facebook.react.bridge.WritableMap
import com.facebook.react.uimanager.UIManagerHelper
import com.facebook.react.uimanager.events.Event
import com.richard.pixlog.rnbridge.R

class ReactCompass(context: Context) : LinearLayout(context), SensorEventListener {

    private var sensorManager: SensorManager? = null
    private var rotationSensor: Sensor? = null
    private var currentDegree = 0f

    private lateinit var compassImage: ImageView
    private lateinit var degreeText: TextView

    init {
        configureComponent()
    }

    private fun configureComponent() {
            orientation = VERTICAL
            gravity = Gravity.CENTER

            // Initialize UI Elements
            compassImage = ImageView(context)
            compassImage.setImageResource(R.drawable.ic_compass)

            val imageParams = LayoutParams(
                LayoutParams.MATCH_PARENT,
                0,
                1.0f
            )
            imageParams.setMargins(0, 20, 0, 20)
            compassImage.layoutParams = imageParams

            degreeText = TextView(context)
            degreeText.setTextColor(Color.BLACK)
            degreeText.textSize = 28f
            degreeText.gravity = Gravity.CENTER
            degreeText.setPadding(0, 0, 0, 20)

            addView(compassImage)
            addView(degreeText)

            // Initialize Sensor Manager
            sensorManager = context.getSystemService(Context.SENSOR_SERVICE) as SensorManager
            // TYPE_ROTATION_VECTOR is the best practice for compass/orientation in Android
            rotationSensor = sensorManager?.getDefaultSensor(Sensor.TYPE_ROTATION_VECTOR)

//        emitOnScriptLoaded(Rea)
    }

    override fun onAttachedToWindow() {
        super.onAttachedToWindow()
        // Register sensor when the view is attached to the screen
        rotationSensor?.let {
            sensorManager?.registerListener(this, it, SensorManager.SENSOR_DELAY_UI)
        }
    }

    override fun onDetachedFromWindow() {
        super.onDetachedFromWindow()
        // Unregister sensor when the view is detached to prevent memory leaks and save battery
        sensorManager?.unregisterListener(this)
    }

    override fun onAccuracyChanged(sensor: Sensor?, accuracy: Int) {
        // NO OPT
    }

    override fun onSensorChanged(event: SensorEvent?) {
        event ?: return

        if (event.sensor.type == Sensor.TYPE_ROTATION_VECTOR) {
            val rotationMatrix = FloatArray(9)
            SensorManager.getRotationMatrixFromVector(rotationMatrix, event.values)

            val orientationValues = FloatArray(3)
            SensorManager.getOrientation(rotationMatrix, orientationValues)

            val azimuthInRadians = orientationValues[0]
            var azimuthInDegrees = Math.toDegrees(azimuthInRadians.toDouble()).toFloat()
            azimuthInDegrees = (azimuthInDegrees + 360) % 360

            // Membuat animasi rotasi pada gambar kompas
            val ra = RotateAnimation(
                -currentDegree,
                -azimuthInDegrees,
                Animation.RELATIVE_TO_SELF, 0.5f,
                Animation.RELATIVE_TO_SELF, 0.5f
            )

            ra.duration = 250
            ra.fillAfter = true

            compassImage.startAnimation(ra)
            currentDegree = azimuthInDegrees

            degreeText.text = String.format("%.0f°", azimuthInDegrees)
        }
    }

    fun emitOnScriptLoaded(result: OnScriptLoadedEvent){
        val reactCtx = context as ReactContext
        val surfaceId = UIManagerHelper.getSurfaceId(reactCtx)
        val eventDispatcher = UIManagerHelper.getEventDispatcherForReactTag(reactCtx, id)
        val payload = Arguments.createMap().apply {
            putString("result", result.getEventName())
        }
        val event = OnScriptLoadedEvent(surfaceId, id, payload)
        eventDispatcher?.dispatchEvent(event)
    }

    enum class OnScriptLoadedEventResult{
        success,
        error
    }

    inner class OnScriptLoadedEvent(
        surfaceId: Int,
        viewId:Int,
        private val payload: WritableMap
    ): Event<OnScriptLoadedEvent>(surfaceId, viewId){
        override fun getEventName(): String = "onScriptLoaded"
        override fun getEventData(): WritableMap = payload

    }

}