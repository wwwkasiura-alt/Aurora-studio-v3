package com.aurora.audioplayer

import android.content.Context
import android.os.Build
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import android.webkit.JavascriptInterface
import android.widget.Toast

/**
 * WebAppInterface - JavaScript Interface Bridge connecting Web UI to Native Android 8+ APIs.
 */
class WebAppInterface(
    context: Context,
    private val playbackService: MediaPlaybackService?
) {
    private val appContext: Context = context.applicationContext

    @JavascriptInterface
    fun updateNotificationState(title: String, artist: String, isPlaying: Boolean) {
        playbackService?.updatePlaybackState(title, artist, isPlaying)
    }

    @JavascriptInterface
    fun requestAudioFocus(): Boolean {
        return playbackService?.requestAudioFocus() ?: true
    }

    @JavascriptInterface
    fun triggerHapticFeedback(patternType: String) {
        val vibrator = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            val vibratorManager = appContext.getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as? VibratorManager
            vibratorManager?.defaultVibrator
        } else {
            @Suppress("DEPRECATION")
            appContext.getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator
        }

        vibrator?.let {
            val effect = when (patternType) {
                "heavy" -> VibrationEffect.createOneShot(50, VibrationEffect.DEFAULT_AMPLITUDE)
                "light" -> VibrationEffect.createOneShot(15, 80)
                else -> VibrationEffect.createOneShot(25, 120)
            }
            it.vibrate(effect)
        }
    }

    @JavascriptInterface
    fun showToast(message: String) {
        Toast.makeText(appContext, message, Toast.LENGTH_SHORT).show()
    }

    @JavascriptInterface
    fun getAndroidVersion(): String {
        return "Android ${Build.VERSION.RELEASE} (API ${Build.VERSION.SDK_INT})"
    }

    @JavascriptInterface
    fun isNativeAndroid(): Boolean {
        return true
    }

    @JavascriptInterface
    fun getMinSdkVersion(): Int {
        return 26 // Android 8.0 Oreo
    }
}
