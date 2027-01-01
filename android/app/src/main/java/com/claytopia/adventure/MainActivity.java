package com.claytopia.adventure;

import android.app.Activity;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.util.Log;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.view.Gravity;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.WebView;
import android.webkit.WebResourceResponse;
import android.webkit.WebResourceRequest;
import android.webkit.WebViewClient;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.graphics.Color;
import android.net.Uri;
import java.io.InputStream;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.Collections;

public class MainActivity extends Activity {
    private WebView game;
    private Monetization monetization;
    private boolean storeFailed = false;
    private boolean rendererRetried = false;
    private boolean safeMode = false;
    private boolean activityDestroyed = false;
    private static final String TAG = "ClaytopiaStartup";
    private static final String HOST = "appassets.androidplatform.net";
    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        safeMode=state!=null && state.getBoolean("compat");
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        try {
            immersive();
            openGame();
        } catch (RuntimeException | LinkageError e) {
            Log.e(TAG, "Game startup failed", e);
            showRecovery("Game startup failed. Update Android System WebView or retry in compatibility mode.");
        }
    }
    private void openGame() {
        game = new WebView(this);
        game.setBackgroundColor(Color.rgb(191,225,199));
        game.setOverScrollMode(View.OVER_SCROLL_NEVER);
        WebSettings settings = game.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMediaPlaybackRequiresUserGesture(true);
        settings.setBuiltInZoomControls(false);
        settings.setDisplayZoomControls(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        game.addJavascriptInterface(new StoreBridge(), "ClayStore");
        game.setWebChromeClient(new WebChromeClient());
        game.setWebViewClient(new WebViewClient() {
            @Override public void onPageFinished(WebView v,String url){
                if(monetization!=null) guardedStore(() -> monetization.publish());
            }
            @Override public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
                Log.e(TAG, "WebView renderer exited: crashed=" + detail.didCrash());
                closeStore();
                if (view == game) {
                    if (view.getParent() instanceof android.view.ViewGroup)
                        ((android.view.ViewGroup)view.getParent()).removeView(view);
                    game = null;
                    view.destroy();
                    if (!rendererRetried && !activityDestroyed) {
                        rendererRetried=true; safeMode=true; storeFailed=false;
                        new Handler(Looper.getMainLooper()).post(() -> {
                            if (!activityDestroyed) {
                                try { openGame(); }
                                catch (RuntimeException | LinkageError e) {
                                    Log.e(TAG,"Recovery failed",e);
                                    showRecovery("Graphics recovery failed. Please update Android System WebView.");
                                }
                            }
                        });
                    } else showRecovery("Graphics renderer stopped. Retry compatibility mode or update Android System WebView.");
                }
                return true;
            }
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri url=request.getUrl();return !("https".equals(url.getScheme()) && HOST.equals(url.getAuthority()) && "/index.html".equals(url.getPath()));
            }
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                Uri u=request.getUrl();
                if (!"https".equals(u.getScheme()) || !HOST.equals(u.getAuthority())) return new WebResourceResponse("text/plain","UTF-8",403,"Blocked",Collections.emptyMap(),new ByteArrayInputStream(new byte[0]));
                String path=u.getPath();
                if(path==null || !path.matches("/(index[.]html|(assets|models|audio)/[a-zA-Z0-9_./-]+)") || path.contains("..")) return new WebResourceResponse("text/plain","UTF-8",404,"Not Found",Collections.emptyMap(),new ByteArrayInputStream(new byte[0]));
                String file=path.substring(1);
                String mime=file.endsWith(".js")?"application/javascript":file.endsWith(".html")?"text/html":file.endsWith(".css")?"text/css":
                    file.endsWith(".glb")?"model/gltf-binary":file.endsWith(".mp3")?"audio/mpeg":
                    file.endsWith(".wav")?"audio/wav":file.endsWith(".json")?"application/json":"application/octet-stream";
                try { InputStream stream=getAssets().open(file); return new WebResourceResponse(mime,mime.startsWith("text/")||file.endsWith(".js")?"UTF-8":null,stream); }
                catch (IOException e) { return new WebResourceResponse("text/plain","UTF-8",404,"Not Found",Collections.emptyMap(),new ByteArrayInputStream(new byte[0])); }
            }
        });
        setContentView(game);
        game.loadUrl("https://"+HOST+"/index.html"+(safeMode?"?compat=1":""));
    }
    private void showRecovery(String message) {
        if (activityDestroyed) return;
        LinearLayout panel = new LinearLayout(this);
        panel.setOrientation(LinearLayout.VERTICAL);
        panel.setGravity(Gravity.CENTER);
        panel.setPadding(32,24,32,24);
        panel.setBackgroundColor(Color.rgb(28,52,42));
        TextView title=new TextView(this);title.setText("Claytopia Adventure");title.setTextSize(26);title.setTextColor(Color.WHITE);
        TextView body=new TextView(this);body.setText(message);body.setTextColor(Color.WHITE);body.setPadding(0,20,0,20);
        Button retry=new Button(this);retry.setText("Retry compatibility mode");
        retry.setOnClickListener(v -> {
            safeMode=true; rendererRetried=true; storeFailed=false;
            closeStore();
            if(game!=null){if(game.getParent() instanceof android.view.ViewGroup)((android.view.ViewGroup)game.getParent()).removeView(game);game.destroy();game=null;}
            try { openGame(); } catch (RuntimeException | LinkageError e) {
                Log.e(TAG,"Retry failed",e);showRecovery("Unable to start. Update Android System WebView, then retry.");
            }
        });
        panel.addView(title);panel.addView(body);panel.addView(retry);setContentView(panel);
    }
    private void closeStore(){
        Monetization old=monetization;monetization=null;
        if(old!=null)try{old.close();}catch(RuntimeException | LinkageError e){Log.w(TAG,"Store close",e);}
    }
    private void guardedStore(Runnable action){
        if(activityDestroyed||game==null||storeFailed)return;
        try{action.run();}
        catch(RuntimeException | LinkageError e){
            Log.e(TAG,"Store unavailable; gameplay continues",e);
            storeFailed=true;closeStore();
            if(game!=null)game.evaluateJavascript("window.clayMonetizationState && window.clayMonetizationState({items:{},testAds:true,rewardReady:false,buying:false,status:'Store unavailable on this device. You can keep playing.',privacyRequired:false})",null);
        }
    }
    private void withStore(java.util.function.Consumer<Monetization> action, boolean initialize){
        runOnUiThread(()->guardedStore(()->{
            if(monetization==null&&initialize){
                monetization=new Monetization(this,game);
                monetization.start();
            }
            if(monetization!=null)action.accept(monetization);
        }));
    }
    private void graphicsFailed(){
        if(activityDestroyed||game==null)return;
        if(!safeMode){
            safeMode=true;rendererRetried=true;closeStore();
            if(game.getParent() instanceof android.view.ViewGroup)((android.view.ViewGroup)game.getParent()).removeView(game);
            game.destroy();game=null;
            try{openGame();}catch(RuntimeException|LinkageError e){Log.e(TAG,"Graphics retry failed",e);showRecovery("Unable to start the 3D renderer. Update Android System WebView, then retry.");}
        }else showRecovery("3D graphics could not initialize. Update Android System WebView, then retry.");
    }
    public final class StoreBridge {
        @JavascriptInterface public void graphicsFailed(){runOnUiThread(()->MainActivity.this.graphicsFailed());}
        @JavascriptInterface public void refreshStore(){withStore(Monetization::refreshStore,true);}
        @JavascriptInterface public void buy(String id){withStore(m->m.buy(id),true);}
        @JavascriptInterface public void rewarded(){withStore(Monetization::rewarded,true);}
        @JavascriptInterface public void privacyOptions(){withStore(Monetization::privacyOptions,true);}
        @JavascriptInterface public void levelFinished(){withStore(Monetization::levelFinished,false);}
    }
    private void immersive(){
        if(android.os.Build.VERSION.SDK_INT>=30){
            getWindow().setDecorFitsSystemWindows(false);
            WindowInsetsController c=getWindow().getInsetsController();
            if(c!=null){c.hide(WindowInsets.Type.systemBars());c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);}
        } else getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_FULLSCREEN|View.SYSTEM_UI_FLAG_HIDE_NAVIGATION|View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY|View.SYSTEM_UI_FLAG_LAYOUT_STABLE|View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION|View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN);
    }
    @Override public void onWindowFocusChanged(boolean focused){super.onWindowFocusChanged(focused);if(focused)try{immersive();}catch(RuntimeException e){Log.w(TAG,"Fullscreen unavailable",e);}}
    @Override protected void onPause(){if(game!=null){game.evaluateJavascript("window.clayPause && window.clayPause()",null);game.onPause();}super.onPause();}
    @Override protected void onResume(){super.onResume();if(game!=null)game.onResume();if(monetization!=null)guardedStore(()->monetization.resume());try{immersive();}catch(RuntimeException e){Log.w(TAG,"Fullscreen unavailable",e);}}
    @Override protected void onSaveInstanceState(Bundle out){out.putBoolean("compat",safeMode);super.onSaveInstanceState(out);}
    @Override public void onBackPressed(){if(game==null){finish();return;}game.evaluateJavascript("window.clayBack ? window.clayBack() : false", new android.webkit.ValueCallback<String>() { @Override public void onReceiveValue(String result) { if ("false".equals(result)) finish(); } });}
    @Override protected void onDestroy(){activityDestroyed=true;closeStore();if(game!=null){game.removeJavascriptInterface("ClayStore");game.destroy();game=null;}super.onDestroy();}
}
