package com.secondlife.android

import android.annotation.SuppressLint
import android.content.ActivityNotFoundException
import android.content.Intent
import android.graphics.Bitmap
import android.net.Uri
import android.net.http.SslError
import android.os.Bundle
import android.webkit.SslErrorHandler
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Toast
import androidx.activity.ComponentActivity
import androidx.activity.SystemBarStyle
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.material3.Button
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView
import com.secondlife.android.ui.theme.AndroidTheme

class MainActivity : ComponentActivity() {
    private var webView: WebView? = null
    private var photoCallback: ValueCallback<Array<Uri>>? = null
    private var loading by mutableStateOf(true)
    private var failed by mutableStateOf(false)
    private var retryUrl = BuildConfig.WEB_APP_URL
    private val navigation = WebNavigation(BuildConfig.WEB_APP_URL)

    private val choosePhoto = registerForActivityResult(ActivityResultContracts.OpenDocument()) { uri ->
        if (photoCallback != null) {
            val accepted = try {
                uri?.takeIf { it.scheme == "content" && contentResolver.getType(it) in PHOTO_TYPES }
            } catch (_: SecurityException) { null }
            finishPhoto(accepted)
            if (uri != null && accepted == null) message(R.string.photo_failed)
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        // Match the website's light theme and keep content clear of system bars.
        enableEdgeToEdge(
            statusBarStyle = SystemBarStyle.light(android.graphics.Color.WHITE, android.graphics.Color.WHITE),
            navigationBarStyle = SystemBarStyle.light(android.graphics.Color.WHITE, android.graphics.Color.WHITE),
        )
        WebView.setWebContentsDebuggingEnabled(BuildConfig.DEBUG)
        setContent {
            AndroidTheme {
                BackHandler {
                    val view = webView
                    if (view?.canGoBack() == true) view.goBack() else finish()
                }
                Box(Modifier.fillMaxSize().background(Color.White)
                    .windowInsetsPadding(WindowInsets.safeDrawing).imePadding()) {
                    AndroidView(
                        modifier = Modifier.fillMaxSize(),
                        factory = { context ->
                            WebView(context).also { view ->
                                webView = view
                                configure(view)
                                val history = savedInstanceState?.getBundle(WEB_HISTORY)
                                if (history == null || view.restoreState(history) == null) {
                                    view.loadUrl(BuildConfig.WEB_APP_URL)
                                }
                            }
                        },
                        onRelease = { view ->
                            finishPhoto()
                            if (webView === view) webView = null
                            view.stopLoading()
                            view.webChromeClient = null
                            view.destroy()
                        },
                    )
                    if (loading && !failed) {
                        val description = stringResource(R.string.loading)
                        LinearProgressIndicator(
                            modifier = Modifier.fillMaxWidth().align(Alignment.TopCenter)
                                .semantics { contentDescription = description },
                            color = Color(0xFF0C6C4F),
                        )
                    }
                    if (failed) Surface(modifier = Modifier.fillMaxSize(), color = Color.White) {
                        Column(
                            modifier = Modifier.fillMaxSize().padding(24.dp),
                            verticalArrangement = Arrangement.spacedBy(16.dp, Alignment.CenterVertically),
                            horizontalAlignment = Alignment.CenterHorizontally,
                        ) {
                            Text(stringResource(R.string.load_failed), style = MaterialTheme.typography.titleLarge)
                            Text(stringResource(R.string.connection_help))
                            Button(onClick = { webView?.loadUrl(retryUrl) }) { Text(stringResource(R.string.retry)) }
                            TextButton(onClick = { webView?.loadUrl(BuildConfig.WEB_APP_URL) }) {
                                Text(stringResource(R.string.home))
                            }
                        }
                    }
                }
            }
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    private fun configure(view: WebView) {
        view.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            allowFileAccess = false
            allowContentAccess = true // Read only URIs explicitly returned by the system picker.
            mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
            javaScriptCanOpenWindowsAutomatically = false
            setSupportMultipleWindows(false)
        }
        view.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                val url = request.url.toString()
                if (navigation.isInternal(url)) return false
                if (request.isForMainFrame && navigation.isExternal(url)) {
                    try { startActivity(Intent(Intent.ACTION_VIEW, request.url)) }
                    catch (_: ActivityNotFoundException) { message(R.string.browser_unavailable) }
                }
                return true
            }

            override fun onPageStarted(view: WebView, url: String?, favicon: Bitmap?) {
                if (navigation.isInternal(url)) retryUrl = url!!
                failed = false
                loading = true
            }

            override fun onPageFinished(view: WebView, url: String?) { loading = false }

            override fun onReceivedError(view: WebView, request: WebResourceRequest, error: WebResourceError) {
                if (request.isForMainFrame) showFailure()
            }

            override fun onReceivedHttpError(view: WebView, request: WebResourceRequest, response: WebResourceResponse) {
                if (request.isForMainFrame && response.statusCode >= 400) showFailure()
            }

            override fun onReceivedSslError(view: WebView, handler: SslErrorHandler, error: SslError) {
                handler.cancel()
                if (error.url == view.url || error.url == retryUrl) showFailure()
            }
        }
        view.webChromeClient = object : WebChromeClient() {
            override fun onShowFileChooser(
                webView: WebView,
                filePathCallback: ValueCallback<Array<Uri>>,
                fileChooserParams: FileChooserParams,
            ): Boolean {
                finishPhoto()
                if (!navigation.isInternal(webView.url)) {
                    filePathCallback.onReceiveValue(null)
                    return true
                }
                photoCallback = filePathCallback
                try { choosePhoto.launch(PHOTO_TYPES) }
                catch (_: ActivityNotFoundException) {
                    finishPhoto()
                    message(R.string.picker_unavailable)
                }
                return true
            }
        }
    }

    override fun onSaveInstanceState(outState: Bundle) {
        webView?.let { view -> outState.putBundle(WEB_HISTORY, Bundle().also { view.saveState(it) }) }
        super.onSaveInstanceState(outState)
    }

    override fun onPause() { webView?.onPause(); super.onPause() }
    override fun onResume() { super.onResume(); webView?.onResume() }
    override fun onDestroy() {
        finishPhoto()
        super.onDestroy()
    }

    private fun finishPhoto(uri: Uri? = null) {
        val callback = photoCallback
        photoCallback = null
        callback?.onReceiveValue(uri?.let { arrayOf(it) })
    }

    private fun showFailure() { loading = false; failed = true }
    private fun message(resource: Int) { Toast.makeText(this, resource, Toast.LENGTH_SHORT).show() }

    companion object {
        private const val WEB_HISTORY = "secondlife.web.history"
        private val PHOTO_TYPES = arrayOf("image/jpeg", "image/png", "image/webp")
    }
}
