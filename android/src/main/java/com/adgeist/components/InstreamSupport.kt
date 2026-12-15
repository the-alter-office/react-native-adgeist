package com.adgeist.components

import com.adgeistkit.ads.instream.AdgeistPlayerAdapter
import com.adgeistkit.ads.instream.BreakTime
import com.facebook.react.bridge.ReactContext
import com.facebook.react.bridge.WritableMap
import com.facebook.react.uimanager.UIManagerHelper
import com.facebook.react.uimanager.events.Event
import org.json.JSONArray
import java.lang.ref.WeakReference

internal class ReactPlayerAdapter(private val onRequest: (String) -> Unit) : AdgeistPlayerAdapter {
    private var positionMs = 0L
    private var durationMs = -1L
    private var playing = false
    private var muted = false

    fun update(currentTime: Double, duration: Double, isPlaying: Boolean, isMuted: Boolean) {
        positionMs = if (currentTime.isFinite() && currentTime > 0.0) (currentTime * 1000.0).toLong() else 0L
        durationMs = if (duration.isFinite() && duration > 0.0) (duration * 1000.0).toLong() else -1L
        playing = isPlaying
        muted = isMuted
    }

    override fun currentPositionMs(): Long = positionMs
    override fun durationMs(): Long = durationMs
    override fun isPlaying(): Boolean = playing
    override fun isMuted(): Boolean = muted

    override fun pause() {
        playing = false
        onRequest(ACTION_PAUSE)
    }

    override fun play() {
        onRequest(ACTION_PLAY)
    }

    companion object {
        const val ACTION_PAUSE = "pause"
        const val ACTION_PLAY = "play"
    }
}

internal object InstreamBreaks {
    fun parse(json: String?): List<BreakTime>? {
        if (json.isNullOrBlank()) return null
        return runCatching {
            val array = JSONArray(json)
            (0 until array.length()).mapNotNull { index ->
                val item = array.optJSONObject(index) ?: return@mapNotNull null
                val value = item.optDouble("value", Double.NaN)
                if (value.isNaN()) return@mapNotNull null
                when (item.optString("type")) {
                    "seconds" -> BreakTime.Seconds(value.toLong())
                    "percent" -> BreakTime.Percent(value)
                    else -> null
                }
            }
        }.getOrNull()
    }
}

internal object InstreamRegistry {
    private val hosts = mutableListOf<WeakReference<InstreamAdHostView>>()
    private val infoViews = mutableMapOf<String, WeakReference<InstreamAdInfoView>>()

    fun addHost(host: InstreamAdHostView) {
        prune()
        if (hosts.none { it.get() === host }) hosts.add(WeakReference(host))
    }

    fun removeHost(host: InstreamAdHostView) {
        hosts.removeAll { it.get() == null || it.get() === host }
    }

    fun infoView(id: String?): InstreamAdInfoView? = id?.let { infoViews[it]?.get() }

    fun setInfoView(id: String?, previousId: String?, view: InstreamAdInfoView) {
        if (previousId != null && infoViews[previousId]?.get() === view) {
            infoViews.remove(previousId)
            notifyHosts(previousId)
        }
        if (id != null) {
            infoViews[id] = WeakReference(view)
            notifyHosts(id)
        }
    }

    private fun notifyHosts(id: String) {
        prune()
        hosts.mapNotNull { it.get() }.filter { it.infoViewID == id }.forEach { it.refreshInfoHost() }
    }

    private fun prune() {
        hosts.removeAll { it.get() == null }
        infoViews.entries.removeAll { it.value.get() == null }
    }
}

internal class InstreamViewEvent(
    surfaceId: Int,
    viewTag: Int,
    private val name: String,
    private val data: WritableMap,
) : Event<InstreamViewEvent>(surfaceId, viewTag) {
    override fun getEventName(): String = name
    override fun getEventData(): WritableMap = data
}

internal fun ReactContext.dispatchInstreamEvent(viewTag: Int, name: String, data: WritableMap) {
    val dispatcher = UIManagerHelper.getEventDispatcherForReactTag(this, viewTag) ?: return
    dispatcher.dispatchEvent(InstreamViewEvent(UIManagerHelper.getSurfaceId(this), viewTag, name, data))
}
