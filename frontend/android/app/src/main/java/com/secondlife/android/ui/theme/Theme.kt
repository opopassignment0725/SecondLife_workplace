package com.secondlife.android.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

private val SecondLifeColors = lightColorScheme(
    primary = Color(0xFF0C6C4F),
    secondary = Color(0xFF09573F),
    tertiary = Color(0xFF13825F),
)

// The hosted website and native loading/error controls use the same light theme.
@Composable
fun AndroidTheme(content: @Composable () -> Unit) {
    MaterialTheme(colorScheme = SecondLifeColors, typography = Typography, content = content)
}
