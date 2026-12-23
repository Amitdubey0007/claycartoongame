# Claytopia Adventure v1.1.1 (crash-isolation test)

Version code 3, same application ID and signing identity as v1/v2.
Reported symptom: immediate closure on Motorola Edge 40. Root cause remains unconfirmed without the device crash log.
Changes: the shop explicitly starts Google Play Billing and test AdMob; early AdMob provider initialization is removed for this diagnostic variant. SDKs and test IDs are retained, but ad playback and purchases must be verified before production. Automatic ads are inactive until the shop initializes. Android WebView renderer loss triggers one automatic low-graphics recovery attempt and then a retry/error screen. Ads and graphics failure callbacks are guarded. The game still relies on WebGL2. The device has not been tested in this environment.

This APK was built by rebuilding the app's Java code and DEX and preserving the existing Google SDK dependencies and Android resources, then updating the manifest and signing. A standard Gradle/Android Studio release build with the original upload key should be used for production after device testing. The previous AAB is not the updated version. Do not submit either test build for production.

# Claytopia Adventure v1.1.0 — monetization TEST build source

25 playable clay worlds, five chapters, ten bosses, offline 3D gameplay and mobile controls from v1, with a native Android shop integration. Package `com.claytopia.adventure`, version code 2, min SDK 26, target SDK 36. Not a production release. Ads require an internet connection; the base game is offline.

## Native monetization
- Google Mobile Ads SDK 25.6.0: official sample application and ad unit IDs. The demo ads do not earn revenue. Rewarded video is explicitly chosen in the shop during gameplay, grants one heart and ten seconds of shield only on the SDK's earned-reward callback. An interstitial is attempted at every third completed level transition, no more often than 120 seconds, if loaded; owners of Remove ads do not see interstitials.
- Google Play Billing 8.3.0: genuine one-time non-consumable product flows, prices obtained from Play, purchased state required before unlocking, acknowledgment and restore/sync on resume. Pending/canceled purchases do not unlock anything. Private local cached ownership permits offline play. This prototype uses client-side validation and does not have secure server-side purchase verification; add backend verification and real-time notifications before commercial launch.
- UMP 4.0.0: consent update on launch, privacy options when required. Demo-only IDs permit test ads even when consent isn't configured; production mode requires consent.canRequestAds(). Requests use G-rated ads and non-personalized ads. Review audience, privacy law, Families eligibility, and SDK/data handling before production. There is no analytics integration beyond the behavior of Google SDKs.
- Paid outfits and weapons are distinct selectable in-game equipment and locked until the ownership state is returned. Shop displays availability/price from the actual Play catalog. No fake purchases or test credit.

## Play Console product setup
Use one-time products with these exact case-sensitive IDs; prices are examples only, set your actual local prices in Play Console:
| Product ID | Type | Contents | Suggested India price |
|---|---|---|---|
| premium_weapons | Non-consumable | Crystal Saber and Sun Staff | ₹49 |
| premium_outfits | Non-consumable | Royal and Ruby coats, Midnight and Emerald hats | ₹99 |
| remove_ads | Non-consumable | Removes automatic interstitials; optional reward ads remain | ₹149 |

Create and activate the products / buy purchase options on the app's Play Console listing. Create an internal test track and add a license tester. Install the Play-delivered build, test purchases with Google's test payment methods, test pending and canceled payments, restore, reinstall, refund/revoke, and offline play. Test non-paying gameplay and verify all 25 levels. A sideloaded APK alone cannot prove the Play purchase flow.

## AdMob configuration before production
1. Create the app in your AdMob account and configure a rewarded and an interstitial unit.
2. Replace the sample application ID in `app/build.gradle`; replace the two unit IDs in `Monetization.java`. Set TEST_ADS false only after configuring consent messages in AdMob and completing policy review.
3. Register test devices and verify ads using official test ads / test devices. Do not click your own live ads.
4. Complete Play Console Ads, Data safety, privacy policy URL, content rating, target audience and age groups; review Families policy if children are included. Do not reuse v1's no-network/no-ads disclosure.
5. If applicable publish app-ads.txt and link the store listing to AdMob. Ad serving and revenue are subject to account and app approvals and actual player traffic.

## Build & sign
Android Studio with SDK Platform 36, Gradle 8.13, JDK 17+, Android Gradle Plugin 8.10.1. Requires Google Maven/Central dependencies.
Set CLAYTOPIA_UPLOAD_KEY to the *same* private owner upload keystore file from v1 and CLAYTOPIA_UPLOAD_PASSWORD to its password (alias claytopia-upload). Do not share the key or password. Do not commit local.properties or key files. 
Run `./gradlew :app:assembleRelease :app:bundleRelease`. Outputs: app/build/outputs/apk/release/app-release.apk and app/build/outputs/bundle/release/app-release.aab. Keep the app ID, increase versionCode on future updates; follow Play App Signing upload key instructions.
Test on actual Android 8+ devices with WebGL2 / OpenGL ES 3 support, an updated WebView, Google Play Services and Play Store. Test consent flow, ad dismissal, reward delivery, in-app purchase results and FPS.

## Browser development
The game lives at app/src/main/assets: serve locally with HTTP. In the browser the shop is unavailable. Three.js r180 is vendored under MIT (license included).
