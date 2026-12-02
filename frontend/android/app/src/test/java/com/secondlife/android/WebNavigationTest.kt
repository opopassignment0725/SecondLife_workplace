package com.secondlife.android

import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class WebNavigationTest {
    private val navigation = WebNavigation("https://secondlife-workplace.onrender.com/login")

    @Test fun sameOriginRoutesStayInWebView() {
        listOf("/login", "/buyer/products", "/seller/listings?new=1", "/admin/notification").forEach {
            assertTrue(navigation.isInternal("https://secondlife-workplace.onrender.com$it"))
        }
        assertTrue(navigation.isInternal("https://secondlife-workplace.onrender.com:443/buyer"))
        assertFalse(navigation.isExternal("https://secondlife-workplace.onrender.com/buyer"))
    }

    @Test fun otherHttpsOriginsOpenOutsideTheApp() {
        assertTrue(navigation.isExternal("https://example.com/help"))
        assertFalse(navigation.isInternal("https://secondlife-workplace.onrender.com.example.com/"))
        assertFalse(navigation.isInternal("https://secondlife-workplace.onrender.com:444/"))
    }

    @Test fun unsafeOrInvalidUrlsAreNotOpened() {
        listOf(null, "", "/buyer", "http://secondlife-workplace.onrender.com", "javascript:alert(1)",
            "file:///private", "content://private", "intent://test", "https://user:pass@example.com",
            "https://example.com/a b", "https://").forEach {
            assertFalse(navigation.isInternal(it))
            assertFalse(navigation.isExternal(it))
        }
    }
}
