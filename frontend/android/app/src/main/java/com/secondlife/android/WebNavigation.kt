package com.secondlife.android

import java.net.URI

/** Keep the app's HTTPS origin inside WebView; other HTTPS links use a browser. */
internal class WebNavigation(startUrl: String) {
    private val origin = URI(startUrl)

    fun isInternal(url: String?): Boolean = parseHttps(url)?.let {
        it.host.equals(origin.host, ignoreCase = true) && effectivePort(it) == effectivePort(origin)
    } ?: false

    fun isExternal(url: String?): Boolean = parseHttps(url) != null && !isInternal(url)

    private fun parseHttps(url: String?): URI? = try {
        url?.let { URI(it) }?.takeIf {
            it.scheme.equals("https", ignoreCase = true) && !it.host.isNullOrBlank() && it.rawUserInfo == null
        }
    } catch (_: Exception) { null }

    private fun effectivePort(uri: URI) = if (uri.port == -1) 443 else uri.port
}
