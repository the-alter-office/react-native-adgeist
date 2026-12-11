package com.adgeist.components

import android.util.Log
import androidx.annotation.RequiresPermission
import com.adgeist.utils.WrapperEventCode
import com.adgeist.utils.buildAdEvent
import com.adgeistkit.ads.AdListener
import com.adgeistkit.ads.AdSize
import com.adgeistkit.ads.AdView
import com.adgeistkit.ads.AdgeistEvent
import com.adgeistkit.data.models.StyleOptions
import com.adgeistkit.utilities.AdgeistEmbedderApi
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.ReadableMap
import com.facebook.react.bridge.WritableMap
import com.facebook.react.uimanager.ThemedReactContext
import com.facebook.react.uimanager.UIManagerHelper
import com.facebook.react.uimanager.events.Event
import org.json.JSONObject

object HTML5AdViewManagerImpl {
    const val NAME = "HTML5AdNativeComponent"
    private const val TAG = "HTML5AdViewManagerImpl"

    const val AD_EVENT_LISTENER = "onAdEvent"
    const val AD_SIZE_CHANGED_LISTENER = "onAdSizeChanged"

    private val viewContextMap = mutableMapOf<Int, ThemedReactContext>()

    @OptIn(AdgeistEmbedderApi::class)
    fun createViewInstance(reactContext: ThemedReactContext): AdView {
        Log.d(TAG, "Creating AdView with ThemedReactContext: ${reactContext.hashCode()}")
        val adView = ReactAdView(reactContext)
        adView.isFrameworkHosted = true
        adView.setAdListener(createAdListener(adView))
        viewContextMap[System.identityHashCode(adView)] = reactContext
        Log.d(TAG, "AdView created with hash: ${System.identityHashCode(adView)} and context hash: ${reactContext.hashCode()}")
        return adView
    }

    fun setAdUnitID(view: AdView, adUnitID: String?) {
        if (adUnitID != null) {
            view.adUnitId = adUnitID
        }
    }

    fun setAdIsResponsive(view: AdView, adIsResponsive: Boolean) {
        view.adIsResponsive = adIsResponsive
    }

    fun setAdSize(view: AdView, adSizeMap: ReadableMap?) {
        if (adSizeMap == null) return

        try {
            val width = adSizeMap.getDimension("width")
            val height = adSizeMap.getDimension("height")

            val adSize = when {
                width > 0 && height > 0 -> AdSize(width, height)
                width > 0 -> AdSize.width(width)
                height > 0 -> AdSize.height(height)
                else -> return
            }

            view.setAdDimension(adSize)
        } catch (e: Exception) {
            Log.e(TAG, "Error setting ad size", e)
        }
    }

    fun setReserveSpace(view: AdView, reserveSpace: Boolean) {
        view.reserveSpace = reserveSpace
    }

    fun setStyleOptions(view: AdView, styleOptions: String?) {
        view.styleOptions = parseStyleOptions(styleOptions)
    }

    fun parseStyleOptions(styleOptions: String?): StyleOptions? {
        // Invalid JSON is ignored, as on web
        val json = styleOptions?.let { runCatching { JSONObject(it) }.getOrNull() }
        return json?.let {
            StyleOptions(
                backgroundColor = it.string("backgroundColor"),
                cornerRadius = it.string("cornerRadius"),
                showBorder = it.opt("showBorder") as? Boolean,
                borderColor = it.string("borderColor"),
                adLabel = it.string("adLabel"),
                fontFamily = it.string("fontFamily"),
                titleColor = it.string("titleColor"),
                titleFontStyle = it.string("titleFontStyle"),
                descriptionColor = it.string("descriptionColor"),
                descriptionFontStyle = it.string("descriptionFontStyle"),
                brandNameColor = it.string("brandNameColor"),
                brandNameFontStyle = it.string("brandNameFontStyle"),
                ctaStyle = it.string("ctaStyle"),
                ctaShape = it.string("ctaShape"),
                ctaBackgroundColor = it.string("ctaBackgroundColor"),
                ctaTextColor = it.string("ctaTextColor"),
                ctaBorderColor = it.string("ctaBorderColor"),
                theme = it.string("theme")
            )
        }
    }

    fun setFontUrl(view: AdView, fontUrl: String?) {
        view.fontUrl = fontUrl?.takeIf { it.isNotEmpty() }
    }

    @OptIn(AdgeistEmbedderApi::class)
    private fun createAdListener(view: AdView): AdListener = object : AdListener() {
        override fun onAdEvent(event: AdgeistEvent) {
            val payload = buildAdEvent(
                code = event.code.name,
                type = event.type.name,
                message = event.message,
                reason = event.data?.reason
            )

            view.post {
                sendEvent(view, AD_EVENT_LISTENER, payload)
            }
        }

        override fun onAdSizeResolved(adSize: AdSize) {
            val event = Arguments.createMap().apply {
                putDouble("width", adSize.width.toDouble())
                putDouble("height", adSize.height.toDouble())
            }
            sendEvent(view, AD_SIZE_CHANGED_LISTENER, event)
        }
    }

    @RequiresPermission("android.permission.INTERNET")
    fun loadAd(view: AdView) {
        try {
            view.loadAd()
        } catch (e: Exception) {
            val payload = buildAdEvent(
                WrapperEventCode.RWAE1,
                reason = listOfNotNull(e::class.java.simpleName, e.message).joinToString(": ")
            )

            view.post {
                sendEvent(view, AD_EVENT_LISTENER, payload)
            }
        }
    }

    fun destroyAd(view: AdView) {
        try {
            view.destroyAd()
        } catch (e: Exception) {
            Log.e(TAG, "Error destroying ad view", e)
        } finally {
            // Clean up the context reference
            viewContextMap.remove(System.identityHashCode(view))
        }
    }

    private fun sendEvent(view: AdView, eventName: String, params: WritableMap) {
        val reactContext = viewContextMap[System.identityHashCode(view)]
        if (reactContext != null) {
            try {
                val dispatcher = UIManagerHelper.getEventDispatcherForReactTag(reactContext, view.id)
                if (dispatcher == null) {
                    Log.w(TAG, "Unable to send event $eventName: EventDispatcher not found")
                    return
                }
                val surfaceId = UIManagerHelper.getSurfaceId(reactContext)
                dispatcher.dispatchEvent(AdViewEvent(surfaceId, view.id, eventName, params))
            } catch (e: Exception) {
                Log.e(TAG, "Error sending event $eventName", e)
            }
        } else {
            Log.w(TAG, "Unable to send event $eventName: ThemedReactContext not found or view already destroyed")
        }
    }

    private fun ReadableMap.getDimension(key: String): Int =
        if (hasKey(key) && !isNull(key)) getDouble(key).toInt() else 0

    private fun JSONObject.string(key: String): String? = opt(key) as? String

    private class AdViewEvent(
        surfaceId: Int,
        viewTag: Int,
        private val name: String,
        private val payload: WritableMap
    ) : Event<AdViewEvent>(surfaceId, viewTag) {
        override fun getEventName(): String = name

        override fun canCoalesce(): Boolean = false

        override fun getEventData(): WritableMap = payload
    }
}
