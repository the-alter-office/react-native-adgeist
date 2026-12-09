package com.adgeist.components

import com.facebook.react.uimanager.SimpleViewManager
import com.facebook.react.uimanager.ThemedReactContext
import com.facebook.react.uimanager.annotations.ReactProp

class InstreamAdInfoViewManager : SimpleViewManager<InstreamAdInfoView>() {

    override fun getName(): String = InstreamAdInfoView.NAME

    override fun createViewInstance(reactContext: ThemedReactContext): InstreamAdInfoView =
        InstreamAdInfoView(reactContext)

    @ReactProp(name = "infoViewID")
    fun setInfoViewID(view: InstreamAdInfoView, value: String?) {
        view.infoViewID = value
    }

    override fun getExportedCustomDirectEventTypeConstants(): Map<String, Any> =
        InstreamAdInfoView.exportedEvents

    override fun onDropViewInstance(view: InstreamAdInfoView) {
        super.onDropViewInstance(view)
        view.release()
    }
}
