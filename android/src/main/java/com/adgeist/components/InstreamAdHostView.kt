package com.adgeist.components

import android.view.View
import android.widget.FrameLayout
import com.adgeistkit.ads.instream.AdgeistInstream
import com.adgeistkit.ads.instream.InstreamSession
import com.adgeistkit.ads.instream.VideoInfo
import com.facebook.react.bridge.Arguments
import com.facebook.react.uimanager.PointerEvents
import com.facebook.react.uimanager.ReactPointerEventsView
import com.facebook.react.uimanager.ThemedReactContext

class InstreamAdHostView(private val reactContext: ThemedReactContext) :
    FrameLayout(reactContext), ReactPointerEventsView {

    var adUnitID: String? = null
    var breaks: String? = null
    var live: Boolean = false
    var infoViewID: String? = null
        set(value) {
            if (field == value) return
            field = value
            refreshInfoHost()
        }

    private val adapter = ReactPlayerAdapter(::emitPlayerRequest)
    private var session: InstreamSession? = null
    private var sessionConfig: String? = null
    private var breakActive = false
    private var released = false

    private val measureAndLayout = Runnable {
        measure(
            MeasureSpec.makeMeasureSpec(width, MeasureSpec.EXACTLY),
            MeasureSpec.makeMeasureSpec(height, MeasureSpec.EXACTLY)
        )
        layout(left, top, right, bottom)
    }

    private val syncSession = Runnable { applyConfig() }

    init {
        clipChildren = true
        setOnHierarchyChangeListener(object : OnHierarchyChangeListener {
            override fun onChildViewAdded(parent: View?, child: View?) = syncBreakState()
            override fun onChildViewRemoved(parent: View?, child: View?) = syncBreakState()
        })
        InstreamRegistry.addHost(this)
    }

    override val pointerEvents: PointerEvents
        get() = if (childCount > 0) PointerEvents.BOX_ONLY else PointerEvents.NONE

    override fun requestLayout() {
        super.requestLayout()
        removeCallbacks(measureAndLayout)
        post(measureAndLayout)
    }

    override fun onAttachedToWindow() {
        super.onAttachedToWindow()
        if (released) return
        InstreamRegistry.addHost(this)
        session?.setHost(this)
        refreshInfoHost()
    }

    override fun onDetachedFromWindow() {
        session?.setHost(null)
        super.onDetachedFromWindow()
    }

    fun onPropsApplied() {
        if (released) return
        removeCallbacks(syncSession)
        post(syncSession)
    }

    fun updatePlayback(currentTime: Double, duration: Double, isPlaying: Boolean, isMuted: Boolean) {
        adapter.update(currentTime, duration, isPlaying, isMuted)
    }

    fun showBreakNow() {
        session?.showBreakNow()
    }

    fun release() {
        if (released) return
        released = true
        removeCallbacks(syncSession)
        removeCallbacks(measureAndLayout)
        session?.detach()
        session = null
        sessionConfig = null
        InstreamRegistry.removeHost(this)
    }

    internal fun refreshInfoHost() {
        if (released) return
        session?.setInfoHost(InstreamRegistry.infoView(infoViewID))
    }

    private fun applyConfig() {
        if (released) return
        val unit = adUnitID?.takeIf { it.isNotBlank() }
        val breakTimes = InstreamBreaks.parse(breaks)
        val config = if (unit != null && breakTimes != null) "$unit|$breaks|$live" else null
        if (config == sessionConfig) return
        session?.detach()
        session = null
        sessionConfig = config
        if (unit == null || breakTimes == null) return
        session = AdgeistInstream.attach(
            host = if (isAttachedToWindow) this else null,
            adspaceId = unit,
            player = adapter,
            breaks = breakTimes,
            videoInfo = VideoInfo(live = live),
            infoHost = InstreamRegistry.infoView(infoViewID),
        )
    }

    private fun syncBreakState() {
        val active = childCount > 0
        if (active == breakActive) return
        breakActive = active
        val data = Arguments.createMap().apply { putBoolean("active", active) }
        reactContext.dispatchInstreamEvent(id, EVENT_BREAK_CHANGE, data)
    }

    private fun emitPlayerRequest(action: String) {
        if (released) return
        val data = Arguments.createMap().apply { putString("action", action) }
        reactContext.dispatchInstreamEvent(id, EVENT_PLAYER_REQUEST, data)
    }

    companion object {
        const val NAME = "InstreamAdNativeComponent"
        const val EVENT_PLAYER_REQUEST = "topPlayerRequest"
        const val EVENT_BREAK_CHANGE = "topBreakChange"

        val exportedEvents: Map<String, Any> = mapOf(
            EVENT_PLAYER_REQUEST to mapOf("registrationName" to "onPlayerRequest"),
            EVENT_BREAK_CHANGE to mapOf("registrationName" to "onBreakChange"),
        )
    }
}
