package com.adgeist.components

import com.facebook.react.module.annotations.ReactModule
import com.facebook.react.uimanager.SimpleViewManager
import com.facebook.react.uimanager.ThemedReactContext
import com.facebook.react.uimanager.ViewManagerDelegate
import com.facebook.react.uimanager.annotations.ReactProp
import com.facebook.react.viewmanagers.InstreamAdInfoNativeComponentManagerDelegate
import com.facebook.react.viewmanagers.InstreamAdInfoNativeComponentManagerInterface

@ReactModule(name = InstreamAdInfoView.NAME)
class InstreamAdInfoViewManager : SimpleViewManager<InstreamAdInfoView>(),
    InstreamAdInfoNativeComponentManagerInterface<InstreamAdInfoView> {

    private val mDelegate: ViewManagerDelegate<InstreamAdInfoView> = InstreamAdInfoNativeComponentManagerDelegate(this)

    override fun getDelegate(): ViewManagerDelegate<InstreamAdInfoView> = mDelegate

    override fun getName(): String = InstreamAdInfoView.NAME

    override fun createViewInstance(reactContext: ThemedReactContext): InstreamAdInfoView =
        InstreamAdInfoView(reactContext)

    @ReactProp(name = "infoViewID")
    override fun setInfoViewID(view: InstreamAdInfoView, value: String?) {
        view.infoViewID = value
    }

    override fun getExportedCustomDirectEventTypeConstants(): Map<String, Any> =
        InstreamAdInfoView.exportedEvents

    override fun onDropViewInstance(view: InstreamAdInfoView) {
        super.onDropViewInstance(view)
        view.release()
    }
}
