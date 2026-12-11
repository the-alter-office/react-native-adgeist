package com.adgeist.components

import com.facebook.react.module.annotations.ReactModule
import com.facebook.react.uimanager.SimpleViewManager
import com.facebook.react.uimanager.ThemedReactContext
import com.facebook.react.uimanager.ViewManagerDelegate
import com.facebook.react.uimanager.annotations.ReactProp
import com.facebook.react.viewmanagers.InstreamAdNativeComponentManagerDelegate
import com.facebook.react.viewmanagers.InstreamAdNativeComponentManagerInterface

@ReactModule(name = InstreamAdHostView.NAME)
class InstreamAdViewManager : SimpleViewManager<InstreamAdHostView>(),
    InstreamAdNativeComponentManagerInterface<InstreamAdHostView> {

    private val mDelegate: ViewManagerDelegate<InstreamAdHostView> = InstreamAdNativeComponentManagerDelegate(this)

    override fun getDelegate(): ViewManagerDelegate<InstreamAdHostView> = mDelegate

    override fun getName(): String = InstreamAdHostView.NAME

    override fun createViewInstance(reactContext: ThemedReactContext): InstreamAdHostView =
        InstreamAdHostView(reactContext)

    @ReactProp(name = "adUnitID")
    override fun setAdUnitID(view: InstreamAdHostView, value: String?) {
        view.adUnitID = value
    }

    @ReactProp(name = "breaks")
    override fun setBreaks(view: InstreamAdHostView, value: String?) {
        view.breaks = value
    }

    @ReactProp(name = "live", defaultBoolean = false)
    override fun setLive(view: InstreamAdHostView, value: Boolean) {
        view.live = value
    }

    @ReactProp(name = "infoViewID")
    override fun setInfoViewID(view: InstreamAdHostView, value: String?) {
        view.infoViewID = value
    }

    override fun updatePlayback(
        view: InstreamAdHostView,
        currentTime: Double,
        duration: Double,
        isPlaying: Boolean,
        isMuted: Boolean,
    ) {
        view.updatePlayback(currentTime, duration, isPlaying, isMuted)
    }

    override fun showBreakNow(view: InstreamAdHostView) {
        view.showBreakNow()
    }

    override fun onAfterUpdateTransaction(view: InstreamAdHostView) {
        super.onAfterUpdateTransaction(view)
        view.onPropsApplied()
    }

    override fun getExportedCustomDirectEventTypeConstants(): Map<String, Any> =
        InstreamAdHostView.exportedEvents

    override fun onDropViewInstance(view: InstreamAdHostView) {
        super.onDropViewInstance(view)
        view.release()
    }
}
