package com.adgeist.components

import android.widget.FrameLayout
import com.facebook.react.bridge.Arguments
import com.facebook.react.uimanager.PixelUtil
import com.facebook.react.uimanager.ThemedReactContext

class InstreamAdInfoView(private val reactContext: ThemedReactContext) : FrameLayout(reactContext) {

    var infoViewID: String? = null
        set(value) {
            if (field == value) return
            val previous = field
            field = value
            if (!released) InstreamRegistry.setInfoView(value, previous, this)
        }

    private var reportedHeight = -1
    private var released = false

    private val measureAndLayout = Runnable {
        measure(
            MeasureSpec.makeMeasureSpec(width, MeasureSpec.EXACTLY),
            MeasureSpec.makeMeasureSpec(height, MeasureSpec.EXACTLY)
        )
        layout(left, top, right, bottom)
    }

    init {
        clipChildren = true
    }

    override fun requestLayout() {
        super.requestLayout()
        removeCallbacks(measureAndLayout)
        post(measureAndLayout)
    }

    override fun onMeasure(widthMeasureSpec: Int, heightMeasureSpec: Int) {
        val width = MeasureSpec.getSize(widthMeasureSpec)
        val childWidth = MeasureSpec.makeMeasureSpec(width, MeasureSpec.EXACTLY)
        val childHeight = MeasureSpec.makeMeasureSpec(0, MeasureSpec.UNSPECIFIED)
        for (index in 0 until childCount) {
            val child = getChildAt(index)
            if (child.visibility != GONE) child.measure(childWidth, childHeight)
        }
        setMeasuredDimension(width, MeasureSpec.getSize(heightMeasureSpec))
    }

    override fun onLayout(changed: Boolean, left: Int, top: Int, right: Int, bottom: Int) {
        for (index in 0 until childCount) {
            val child = getChildAt(index)
            if (child.visibility != GONE) child.layout(0, 0, right - left, child.measuredHeight)
        }
        reportContentHeight()
    }

    fun release() {
        if (released) return
        released = true
        removeCallbacks(measureAndLayout)
        InstreamRegistry.setInfoView(null, infoViewID, this)
    }

    private fun reportContentHeight() {
        val content = if (visibility == GONE) {
            0
        } else {
            (0 until childCount)
                .map { getChildAt(it) }
                .filter { it.visibility != GONE }
                .maxOfOrNull { it.measuredHeight } ?: 0
        }
        if (content == reportedHeight) return
        reportedHeight = content
        val data = Arguments.createMap().apply {
            putDouble("height", PixelUtil.toDIPFromPixel(content.toFloat()).toDouble())
        }
        reactContext.dispatchInstreamEvent(id, EVENT_CONTENT_HEIGHT_CHANGE, data)
    }

    companion object {
        const val NAME = "InstreamAdInfoNativeComponent"
        const val EVENT_CONTENT_HEIGHT_CHANGE = "topContentHeightChange"

        val exportedEvents: Map<String, Any> = mapOf(
            EVENT_CONTENT_HEIGHT_CHANGE to mapOf("registrationName" to "onContentHeightChange"),
        )
    }
}
