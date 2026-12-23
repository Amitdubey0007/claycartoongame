package com.claytopia.adventure;

import android.app.Activity;
import android.content.SharedPreferences;
import android.os.Bundle;
import android.os.SystemClock;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import com.android.billingclient.api.*;
import com.google.android.gms.ads.*;
import com.google.android.gms.ads.rewarded.*;
import com.google.android.gms.ads.interstitial.*;
import com.google.android.ump.*;
import org.json.*;
import java.util.*;

final class Monetization {
    // Replace IDs and set false only after Play/AdMob configuration and policy review.
    private static final boolean TEST_ADS = true;
    private static final String REWARDED = "ca-app-pub-3940256099942544/5224354917";
    private static final String INTERSTITIAL = "ca-app-pub-3940256099942544/1033173712";
    private static final List<String> IDS = Arrays.asList("premium_weapons","premium_outfits","remove_ads");
    private final Activity activity;
    private final WebView web;
    private final SharedPreferences prefs;
    private final Map<String, ProductDetails> products = new HashMap<>();
    private final Set<String> owned = new HashSet<>();
    private final Set<String> acknowledging = new HashSet<>();
    private BillingClient billing;
    private ConsentInformation consent;
    private RewardedAd rewarded;
    private InterstitialAd interstitial;
    private boolean destroyed, connecting, adInitializing, adsReady, presenting, rewardLoading, interLoading, buying;
    private long lastInterstitial, purchaseGeneration;
    private int levels;
    private String status = "Connecting to Google Play…";
    Monetization(Activity activity, WebView web) {
        this.activity=activity; this.web=web;
        prefs=activity.getSharedPreferences("clay_play_entitlements",Activity.MODE_PRIVATE);
        for(String id:IDS) if(prefs.getBoolean(id,false)) owned.add(id);
    }
    private void ui(Runnable r){ activity.runOnUiThread(()->{
        if(destroyed)return;
        try{r.run();}
        catch(RuntimeException|LinkageError e){
            android.util.Log.e("ClaytopiaStartup","Store callback failed; continuing gameplay",e);
            status="Google Play service unavailable; gameplay can continue.";
            buying=false;presenting=false;rewardLoading=false;interLoading=false;
            try{publish();}catch(RuntimeException|LinkageError ignored){}
        }
    }); }
    void start(){
        billing=BillingClient.newBuilder(activity)
            .setListener(this::onPurchaseUpdate)
            .enablePendingPurchases(PendingPurchasesParams.newBuilder().enableOneTimeProducts().build())
            .enableAutoServiceReconnection().build();
        connect();
        consent=UserMessagingPlatform.getConsentInformation(activity);
        consent.requestConsentInfoUpdate(activity,new ConsentRequestParameters.Builder().build(),
            ()->ui(()->UserMessagingPlatform.loadAndShowConsentFormIfRequired(activity,error->ui(()->{maybeAds();publish();}))),
            error->ui(()->{maybeAds();publish();}));
        maybeAds();
    }
    private void maybeAds(){
        if(destroyed||adsReady||adInitializing||consent==null||(!consent.canRequestAds()&&!TEST_ADS))return;
        adInitializing=true;
        MobileAds.setRequestConfiguration(new RequestConfiguration.Builder()
            .setMaxAdContentRating(RequestConfiguration.MAX_AD_CONTENT_RATING_G).build());
        MobileAds.initialize(activity,s->ui(()->{adsReady=true;adInitializing=false;loadAds();publish();}));
    }
    private AdRequest request(){
        Bundle extras=new Bundle(); extras.putString("npa","1");
        return new AdRequest.Builder().addNetworkExtrasBundle(com.google.ads.mediation.admob.AdMobAdapter.class,extras).build();
    }
    private void loadAds(){
        if(!adsReady||destroyed||(!TEST_ADS&&(consent==null||!consent.canRequestAds())))return;
        if(rewarded==null&&!rewardLoading){
            rewardLoading=true;
            RewardedAd.load(activity,REWARDED,request(),new RewardedAdLoadCallback(){
                @Override public void onAdLoaded(RewardedAd ad){rewardLoading=false;if(!destroyed){rewarded=ad;publish();}}
                @Override public void onAdFailedToLoad(LoadAdError e){rewardLoading=false;publish();}
            });
        }
        if(!owned.contains("remove_ads")&&interstitial==null&&!interLoading){
            interLoading=true;
            InterstitialAd.load(activity,INTERSTITIAL,request(),new InterstitialAdLoadCallback(){
                @Override public void onAdLoaded(InterstitialAd ad){interLoading=false;if(!destroyed&&!owned.contains("remove_ads"))interstitial=ad;}
                @Override public void onAdFailedToLoad(LoadAdError e){interLoading=false;}
            });
        }
    }
    @JavascriptInterface public void rewarded(){ui(()->{
        if(presenting||(!TEST_ADS&&(consent==null||!consent.canRequestAds())))return;
        if(rewarded==null){status="Reward ad unavailable. Try again later.";loadAds();publish();return;}
        RewardedAd ad=rewarded;rewarded=null;presenting=true;
        final boolean[] granted={false};
        ad.setFullScreenContentCallback(new FullScreenContentCallback(){
            @Override public void onAdDismissedFullScreenContent(){presenting=false;loadAds();publish();}
            @Override public void onAdFailedToShowFullScreenContent(AdError e){presenting=false;status="Ad could not open.";loadAds();publish();}
        });
        ad.show(activity,r->{if(!granted[0]&&!destroyed){granted[0]=true;web.evaluateJavascript("window.clayRewardEarned && window.clayRewardEarned()",null);}});
        publish();
    });}
    @JavascriptInterface public void levelFinished(){ui(()->{
        levels++;
        if(owned.contains("remove_ads")||presenting||(!TEST_ADS&&(consent==null||!consent.canRequestAds()))||levels%3!=0||interstitial==null||SystemClock.elapsedRealtime()-lastInterstitial<120000){loadAds();return;}
        InterstitialAd ad=interstitial;interstitial=null;presenting=true;lastInterstitial=SystemClock.elapsedRealtime();
        ad.setFullScreenContentCallback(new FullScreenContentCallback(){
            @Override public void onAdDismissedFullScreenContent(){presenting=false;loadAds();publish();}
            @Override public void onAdFailedToShowFullScreenContent(AdError e){presenting=false;loadAds();publish();}
        });ad.show(activity);publish();
    });}
    @JavascriptInterface public void privacyOptions(){ui(()->{
        if(consent!=null&&consent.getPrivacyOptionsRequirementStatus()==ConsentInformation.PrivacyOptionsRequirementStatus.REQUIRED)
            UserMessagingPlatform.showPrivacyOptionsForm(activity,error->ui(()->{rewarded=null;interstitial=null;maybeAds();loadAds();publish();}));
    });}
    private void connect(){
        if(destroyed||billing==null||connecting||billing.isReady())return;
        connecting=true;
        billing.startConnection(new BillingClientStateListener(){
            @Override public void onBillingSetupFinished(BillingResult result){ui(()->{
                connecting=false;
                if(result.getResponseCode()==BillingClient.BillingResponseCode.OK){status="Google Play connected.";queryProducts();restore();}
                else{status="Google Play store unavailable. Install from a Play test track.";publish();}
            });}
            @Override public void onBillingServiceDisconnected(){ui(()->{connecting=false;status="Google Play disconnected.";publish();});}
        });
    }
    private void queryProducts(){
        List<QueryProductDetailsParams.Product> requested=new ArrayList<>();
        for(String id:IDS)requested.add(QueryProductDetailsParams.Product.newBuilder().setProductId(id).setProductType(BillingClient.ProductType.INAPP).build());
        billing.queryProductDetailsAsync(QueryProductDetailsParams.newBuilder().setProductList(requested).build(),(result, response)->ui(()->{
            if(result.getResponseCode()==BillingClient.BillingResponseCode.OK){
                products.clear();for(ProductDetails p:response.getProductDetailsList())products.put(p.getProductId(),p);
                status=products.isEmpty()?"Play products not configured or unavailable.":"Store ready.";
            }else status="Could not fetch Play products.";
            publish();
        }));
    }
    private ProductDetails.OneTimePurchaseOfferDetails offer(ProductDetails product){
        List<ProductDetails.OneTimePurchaseOfferDetails> offers=product.getOneTimePurchaseOfferDetailsList();
        if(offers!=null&&!offers.isEmpty())return offers.get(0);
        return product.getOneTimePurchaseOfferDetails();
    }
    @JavascriptInterface public void buy(String id){ui(()->{
        if(!IDS.contains(id)||owned.contains(id)||buying)return;
        ProductDetails p=products.get(id);
        if(billing==null||!billing.isReady()||p==null||offer(p)==null){status="This product is not available in Google Play yet.";publish();connect();return;}
        BillingFlowParams.ProductDetailsParams.Builder line=BillingFlowParams.ProductDetailsParams.newBuilder().setProductDetails(p);
        String token=offer(p).getOfferToken();if(token!=null&&!token.isEmpty())line.setOfferToken(token);
        BillingResult r=billing.launchBillingFlow(activity,BillingFlowParams.newBuilder().setProductDetailsParamsList(Collections.singletonList(line.build())).build());
        buying=r.getResponseCode()==BillingClient.BillingResponseCode.OK;
        if(!buying){status="Purchase could not start.";if(r.getResponseCode()==BillingClient.BillingResponseCode.ITEM_ALREADY_OWNED)restore();}
        publish();
    });}
    private void onPurchaseUpdate(BillingResult result,List<Purchase> purchases){ui(()->{
        buying=false;
        if(result.getResponseCode()==BillingClient.BillingResponseCode.OK&&purchases!=null){
            purchaseGeneration++;
            for(Purchase purchase:purchases)process(purchase);
            restore();
        }else if(result.getResponseCode()==BillingClient.BillingResponseCode.ITEM_ALREADY_OWNED)restore();
        else status=result.getResponseCode()==BillingClient.BillingResponseCode.USER_CANCELED?"Purchase cancelled.":"Purchase unavailable.";
        publish();
    });}
    private void process(Purchase purchase){
        if(purchase.getPurchaseState()==Purchase.PurchaseState.PENDING){status="Payment pending; item stays locked.";return;}
        if(purchase.getPurchaseState()!=Purchase.PurchaseState.PURCHASED)return;
        boolean valid=false;
        for(String id:purchase.getProducts())if(IDS.contains(id)){owned.add(id);valid=true;}
        if(!valid)return;
        if(owned.contains("remove_ads"))interstitial=null;
        saveOwned();
        if(!purchase.isAcknowledged()&&acknowledging.add(purchase.getPurchaseToken())){
            billing.acknowledgePurchase(AcknowledgePurchaseParams.newBuilder().setPurchaseToken(purchase.getPurchaseToken()).build(),r->ui(()->{
                acknowledging.remove(purchase.getPurchaseToken());
                if(r.getResponseCode()!=BillingClient.BillingResponseCode.OK){status="Purchase confirmation pending; will retry.";publish();}
            }));
        }
        status="Purchase restored or unlocked.";
    }
    private void saveOwned(){SharedPreferences.Editor e=prefs.edit();for(String id:IDS)e.putBoolean(id,owned.contains(id));e.apply();}
    private void restore(){
        if(billing==null||!billing.isReady()){connect();return;}
        final long generation=++purchaseGeneration;
        billing.queryPurchasesAsync(QueryPurchasesParams.newBuilder().setProductType(BillingClient.ProductType.INAPP).build(),(result,purchases)->ui(()->{
            if(generation!=purchaseGeneration)return;
            if(result.getResponseCode()==BillingClient.BillingResponseCode.OK){owned.clear();for(Purchase p:purchases)process(p);saveOwned();if(owned.contains("remove_ads"))interstitial=null;}
            else status="Could not sync purchases. Offline ownership retained.";
            publish();
        }));
    }
    @JavascriptInterface public void refreshStore(){ui(()->{if(billing!=null&&billing.isReady()){queryProducts();restore();}else connect();loadAds();publish();});}
    void resume(){if(billing!=null){if(billing.isReady())restore();else connect();}loadAds();publish();}
    void close(){destroyed=true;if(billing!=null)billing.endConnection();}
    void publish(){
        if(destroyed)return;
        try{
            JSONObject state=new JSONObject(), items=new JSONObject();
            for(String id:IDS){JSONObject item=new JSONObject();ProductDetails p=products.get(id);ProductDetails.OneTimePurchaseOfferDetails o=p==null?null:offer(p);item.put("owned",owned.contains(id));item.put("available",o!=null);item.put("price",o==null?"":o.getFormattedPrice());items.put(id,item);}
            state.put("items",items).put("testAds",TEST_ADS).put("rewardReady",rewarded!=null&&!presenting).put("buying",buying).put("status",status)
                 .put("privacyRequired",consent!=null&&consent.getPrivacyOptionsRequirementStatus()==ConsentInformation.PrivacyOptionsRequirementStatus.REQUIRED);
            web.evaluateJavascript("window.clayMonetizationState && window.clayMonetizationState("+state.toString()+")",null);
        }catch(JSONException ignored){}
    }
}
