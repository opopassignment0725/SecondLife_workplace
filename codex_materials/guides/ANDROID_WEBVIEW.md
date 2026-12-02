# SecondLife Android WebView

## Project

Open `frontend/android` in Android Studio. It is part of the root SecondLife Git repository; do not initialise a nested repository. The application is `com.secondlife.android`, launcher label SecondLife, minimum Android 12 (API 31).

The generated AGP, Kotlin, Compose BOM, Gradle wrapper and SDK versions are preserved. No additional runtime library is needed. Compose hosts the platform WebView using AndroidView.

`app/build.gradle.kts` enables BuildConfig and defines WEB_APP_URL as `https://secondlife-workplace.onrender.com/login`. Change that one HTTPS URL if the deployment domain changes, then rebuild. It is the hosted frontend entry point, not a database URL. No Supabase key or database password belongs in this app.

## Implemented behaviour

- Full-size website with safe system-bar and keyboard insets; light theme matches the website.
- JavaScript and DOM storage enabled for the existing React app and sessionStorage login.
- Same-origin HTTPS navigation stays inside the app. Other HTTPS links open in the system browser. HTTP, file, intent and other navigation schemes are blocked. SSL errors are cancelled, never bypassed.
- Android Back returns through WebView history, including web navigation, before closing the activity at the root. Existing website modal close controls remain available.
- A loading indicator and a full-page connection error with Retry / Return to sign in. Subresource/image failures do not replace the whole website.
- Upload photo opens the system document picker for a single JPEG, PNG or WebP. Cancellation resolves the callback without changing the listing. The selected content URI goes to the HTML file input; existing web/backend validation still enforces file size and content. No camera capture or broad media/storage permissions are requested.
- Orientation/size changes keep the live WebView. Activity saved state keeps navigation history when recreation is necessary. WebView is paused/resumed and destroyed with its owner.
- The existing login token uses sessionStorage. This is not a promise of persistent login across process death or a fresh app launch; signing in again can be required. Unsaved forms also are not guaranteed across process death.
- Notifications remain the existing in-page notification feature; no Android push notification service or offline database is introduced.

## Build and acceptance

1. Open `frontend/android`, allow Gradle Sync to finish, and use Android Studio's configured JDK/toolchain.
2. Run the app on an Android 12+ emulator or phone with internet access.
3. In PowerShell from `frontend/android`, run `./gradlew.bat :app:assembleDebug :app:testDebugUnitTest :app:lintDebug`.
4. The debug APK is generated at `app/build/outputs/apk/debug/app-debug.apk` after a successful build. This is a debug build for testing, not a signed release.
5. Sign in separately as Buyer, Seller and Admin; test navigation, keyboard entry, sign out and the website's unread/read notifications.
6. Seller: open a listing, choose Upload photo, cancel once, reopen the picker, choose a valid photo, save and verify the same image after refresh. Confirm missing/invalid photos remain blocked.
7. Navigate to a detail page and use Android Back. Rotate once, background/resume, then verify the page still responds. Do not assume sessionStorage survives process termination.
8. Disable network and reload/start the app: verify Retry; restore network and retry. Render cold starts can delay the first load.

The Android wrapper does not change the 19 business tables or FastAPI business rules. An APK build and device acceptance are separate checks: neither substitutes for the other.

Official reference: https://developer.android.com/develop/ui/compose/migrate/interoperability-apis/wrap-webview-in-compose

## Current validation status

XML parsing and project/configuration path checks passed. The isolated Gradle invocation reached `:app:compileDebugKotlin` after resource generation, but could not download `org.jetbrains.kotlin:kotlin-build-tools-impl:2.2.10` because the execution environment denied the network socket (`Permission denied: getsockopt`). Kotlin compilation, unit tests, lint and APK/device acceptance are not yet verified. Use Android Studio Gradle Sync and the build command above in the normal user environment; do not change template versions merely to address this environment-specific download failure.

## Code simplification

Production Kotlin sources were reduced from 352 to 285 lines (including imports, comments and blank lines). The unused dark/dynamic template themes and purple palette were removed; the explicit body typography and active light-theme colours remain unchanged. Repeated photo callback completion/cancellation now uses one helper that clears the pending callback before delivering a result. WebView lifecycle, saved history, system/keyboard insets, navigation policy, SSL handling, retry UI and image-picker validation remain in place. Fewer source lines do not imply a proportionate APK size reduction.
