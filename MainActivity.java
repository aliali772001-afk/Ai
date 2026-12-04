package com.ali.aihub.mobile;

import android.annotation.SuppressLint;
import android.os.Bundle;
import android.webkit.CookieManager;
import android.webkit.JavascriptInterface;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    private String activeAccountId = "claude1";
    private String savedHandoffPackage = "";

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        CookieManager cookieManager = CookieManager.getInstance();
        cookieManager.setAcceptCookie(true);
        if (this.bridge != null && this.bridge.getWebView() != null) {
            this.bridge.getWebView().addJavascriptInterface(new AndroidAIHubInterface(), "AndroidAIHub");
        }
    }

    public class AndroidAIHubInterface {
        @JavascriptInterface
        public void saveHandoff(String jsonPayload) {
            savedHandoffPackage = jsonPayload;
            getSharedPreferences("AIHubPrefs", MODE_PRIVATE)
                .edit()
                .putString("handoff_pkg", jsonPayload)
                .apply();
        }

        @JavascriptInterface
        public String getHandoff() {
            if (savedHandoffPackage != null && !savedHandoffPackage.isEmpty()) {
                return savedHandoffPackage;
            }
            return getSharedPreferences("AIHubPrefs", MODE_PRIVATE)
                .getString("handoff_pkg", "");
        }

        @JavascriptInterface
        public void switchAccountSession(String newAccountId, String url) {
            runOnUiThread(() -> {
                CookieManager cm = CookieManager.getInstance();
                String currentCookies = cm.getCookie(url);
                if (currentCookies != null) {
                    getSharedPreferences("AIHubCookies", MODE_PRIVATE)
                        .edit()
                        .putString(activeAccountId, currentCookies)
                        .apply();
                }
                cm.removeAllCookies(value -> {
                    String targetCookies = getSharedPreferences("AIHubCookies", MODE_PRIVATE)
                        .getString(newAccountId, "");
                    if (targetCookies != null && !targetCookies.isEmpty()) {
                        for (String cookie : targetCookies.split(";")) {
                            cm.setCookie(url, cookie.trim());
                        }
                    }
                    cm.flush();
                    activeAccountId = newAccountId;
                    if (bridge != null && bridge.getWebView() != null) {
                        bridge.getWebView().loadUrl("javascript:window.onNativeAccountSwitched('" + newAccountId + "','" + url + "')");
                    }
                });
            });
        }
    }
}
