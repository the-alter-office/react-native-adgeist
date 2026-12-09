package com.adgeist.components

import android.util.Log
import com.facebook.react.bridge.ReadableArray
import com.facebook.react.uimanager.SimpleViewManager
import com.facebook.react.uimanager.ThemedReactContext
import com.facebook.react.uimanager.annotations.ReactProp

class InstreamAdViewManager : SimpleViewManager<InstreamAdHostView>() {

    override fun getName(): String = InstreamAdHostView.NAME

    override fun createViewInstance(reactContext: ThemedReactContext): InstreamAdHostView =
        InstreamAdHostView(reactContext)

    @ReactProp(name = "adUnitID")
    fun setAdUnitID(view: InstreamAdHostView, value: String?) {
        view.adUnitID = value
    }

    @ReactProp(name = "breaks")
    fun setBreaks(view: InstreamAdHostView, value: String?) {
        view.breaks = value
    }

    @ReactProp(name = "live", defaultBoolean = false)
    fun setLive(view: InstreamAdHostView, value: Boolean) {
        view.live = value
    }

    @ReactProp(name = "infoViewID")
    fun setInfoViewID(view: InstreamAdHostView, value: String?) {
        view.infoViewID = value
    }

    override fun onAfterUpdateTransaction(view: InstreamAdHostView) {
        super.onAfterUpdateTransaction(view)
        view.onPropsApplied()
    }

    override fun getCommandsMap(): Map<String, Int> = mapOf(
        "updatePlayback" to COMMAND_UPDATE_PLAYBACK,
        "showBreakNow" to COMMAND_SHOW_BREAK_NOW,
    )

    override fun receiveCommand(root: InstreamAdHostView, commandId: Int, args: ReadableArray?) {
        when (commandId) {
            COMMAND_UPDATE_PLAYBACK -> {
                if (args == null || args.size() < 4) return
                root.updatePlayback(args.getDouble(0), args.getDouble(1), args.getBoolean(2), args.getBoolean(3))
            }
            COMMAND_SHOW_BREAK_NOW -> root.showBreakNow()
            else -> Log.w(TAG, "Unknown command received: $commandId")
        }
    }

    override fun getExportedCustomDirectEventTypeConstants(): Map<String, Any> =
        InstreamAdHostView.exportedEvents

    override fun onDropViewInstance(view: InstreamAdHostView) {
        super.onDropViewInstance(view)
        view.release()
    }

    companion object {
        private const val TAG = "InstreamAdViewManager"
        private const val COMMAND_UPDATE_PLAYBACK = 1
        private const val COMMAND_SHOW_BREAK_NOW = 2
    }
}
