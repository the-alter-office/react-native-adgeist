![NPM Version](https://img.shields.io/npm/v/@thealteroffice/react-native-adgeist)

---

# @thealteroffice/react-native-adgeist

React Native bindings for the Adgeist Mobile Ads SDK. `HTML5AdView` serves display ads, and `InstreamAdView` plays video ads inside your own video player, on both platforms. It works with the new and the old architecture, and with Expo through the bundled config plugin.


Before ads will serve you need an Adgeist publisher account with your app registered.

## Prerequisites

| | Minimum |
|---|---|
| React Native | 0.77 |
| Expo SDK | 53 |
| iOS | Deployment target 15.6, Xcode 16 |
| Android | `minSdkVersion` 24, `compileSdkVersion` 35, JDK 17 |

## Install

```bash
npm install @thealteroffice/react-native-adgeist
# or
yarn add @thealteroffice/react-native-adgeist
```

On iOS, install the pods:

```bash
cd ios && pod install --repo-update
```

On a `-beta` version of this package, the Android native SDK is a snapshot build. Add the Sonatype snapshots repository to `android/build.gradle`:

```groovy
allprojects {
  repositories {
    maven { url "https://central.sonatype.com/repository/maven-snapshots/" }
  }
}
```

## Configure

Your publisher ID goes in each platform's native config. You'll find it in the Adgeist web interface.

On Android, add a `<meta-data>` tag to `AndroidManifest.xml`. The `android:name` attribute stays as it is; replace the value with your own ID, in quotation marks.

```xml
<manifest>
  <application>
    <!-- Sample Adgeist app ID: 69326f9fbb280f9241cabc94 -->

    <meta-data
        android:name="com.adgeistkit.ads.ADGEIST_APP_ID"
        android:value="YOUR_ADGEIST_APP_ID"/>
  </application>
</manifest>
```

On iOS, add an `ADGEIST_APP_ID` key to `Info.plist`. The key name stays as it is.

```xml
<!-- Sample Adgeist app ID: 69326f9fbb280f9241cabc94 -->

<key>ADGEIST_APP_ID</key>
<string>YOUR_ADGEIST_APP_ID</string>
```

Expo apps on the managed workflow skip both edits. Add the config plugin to `app.json` or `app.config.js` and it writes the `Info.plist` key and the `AndroidManifest.xml` entry during prebuild.

```json
{
  "expo": {
    "plugins": [
      [
        "@thealteroffice/react-native-adgeist",
        { "adgeistAppId": "YOUR_ADGEIST_APP_ID" }
      ]
    ]
  }
}
```

Then regenerate the native projects:

```bash
npx expo prebuild
```

`adgeistAppId` is required — prebuild fails without it. This requires a development build.

## Initialize

Wrap your app in `AdgeistProvider`. It initializes the SDK on mount and renders your app once that settles.

```tsx
import { AdgeistProvider } from '@thealteroffice/react-native-adgeist';

export default function App() {
  return (
    <AdgeistProvider>
      {/* Your app content */}
    </AdgeistProvider>
  );
}
```

`AdgeistProvider` takes these optional props:

```tsx
<AdgeistProvider
  onInitializationSuccess={() => {}}           // SDK is ready
  onInitializationError={(error) => {}}        // Error; your app still renders
  customAdgeistAppID="YOUR_ADGEIST_APP_ID"     // Android only, overrides the AndroidManifest.xml value
  customPackageOrBundleID="com.example.app"    // Android only, overrides the app's package name
  customBidRequestBackendDomain="https://…"    // Android only, overrides the ad server
>
  {/* Your app content */}
</AdgeistProvider>;
```

`useAdgeistContext()` reads the initialization state from anywhere below the provider:

```tsx
import { useAdgeistContext } from '@thealteroffice/react-native-adgeist';

const { isInitialized, initializationError } = useAdgeistContext();
```

## Identify the user

Optional. Attach user details for targeted ads.

```tsx
import { setUserDetails } from '@thealteroffice/react-native-adgeist';

setUserDetails({
  userId: 'user-123',
  userName: 'Jane Doe',
  email: 'jane@example.com',
  phone: '+919876543210',
});
```

Every field is optional, so pass only what you have. Phone numbers need the country code — `'+919876543210'`, not `'9876543210'`.

Call it when the user signs in, and again whenever one of the details changes.

On iOS, ask for [tracking permission](#ask-for-tracking-permission) before this call.

## Ask for tracking permission

iOS only, and optional. `requestTrackingAuthorization()` shows Apple's App Tracking Transparency prompt and resolves to whether the user allowed tracking. Ads serve without it, untargeted.

```tsx
import { requestTrackingAuthorization } from '@thealteroffice/react-native-adgeist';

const granted = await requestTrackingAuthorization();
```

The prompt only appears if `NSUserTrackingUsageDescription` is in your `Info.plist`. Without the key the call resolves `false`.

```xml
<key>NSUserTrackingUsageDescription</key>
<string>We use your advertising identifier to provide personalized ads and measure ad performance.</string>
```

Expo apps put the same string in `app.json` — the config plugin writes the app ID, not this.

```json
{
  "expo": {
    "ios": {
      "infoPlist": {
        "NSUserTrackingUsageDescription": "We use your advertising identifier to provide personalized ads and measure ad performance."
      }
    }
  }
}
```

iOS shows the prompt once per install; later calls resolve with the earlier answer. On Android it resolves `false`, so you can call it unconditionally.

## Show an ad

`HTML5AdView` loads itself when it mounts. An adspace is either fixed-size or responsive, depending on what you chose while creating it on [adgeist.ai](https://adgeist.ai) — use the snippet that matches yours.

A fixed-size adspace, where you entered a width and a height when you created it:

```tsx
import { HTML5AdView } from '@thealteroffice/react-native-adgeist';

// Sample Adgeist ad unit ID: 6932a4c022f6786424ce3b84
// Sample ad size: { width: 320, height: 480 }

<HTML5AdView
  adUnitID="YOUR_ADUNIT_ID"
  adSize={{ width: YOUR_AD_WIDTH, height: YOUR_AD_HEIGHT }}
  onAdEvent={(event) => console.log(event.nativeEvent)}
/>;
```

A responsive adspace, which takes its size from your layout and so carries no dimensions:

```tsx
import { HTML5AdView } from '@thealteroffice/react-native-adgeist';

<HTML5AdView
  adUnitID="YOUR_ADUNIT_ID"
  adIsResponsive={true}
  onAdEvent={(event) => console.log(event.nativeEvent)}
/>;
```

Replace `YOUR_ADUNIT_ID` with your Adgeist ad unit ID, as identified in the Adgeist web interface. Each ad placement in your app needs its own. Replace `YOUR_AD_WIDTH` and `YOUR_AD_HEIGHT` with the exact dimensions you entered on adgeist.ai — see [Sizing](#sizing).

All props:

```tsx
<HTML5AdView
  adUnitID="YOUR_ADUNIT_ID"            // string, required
  adIsResponsive={false}               // boolean = false
  adSize={{ width: 320, height: 480 }} // { width?: number, height?: number }
  reserveSpace={true}                  // boolean = true
  styleOptions={brandStyle}            // AdStyleOptions, see Custom styling
  fontUrl="https://…/font.woff2"       // https stylesheet or font file
  onAdEvent={(event) => {}}
  ref={adRef}                          // { loadAd(): void, destroy(): void }
/>;

interface AdViewEvent {
  code: AdViewEventCode;  // 'AE1' and friends
  type: AdViewEventType;  // 'AD_LOADED' | 'AD_CLICKED' | 'AD_CLOSED' | …
  message: string;
  data: { reason: string };
}
```

Everything except the ID has a default, so pass only what you need.

### Custom styling

You can make display and companion ads match the look of your app: colours, corners, border, fonts and the call-to-action button. Pass `styleOptions` to `HTML5AdView`, and pass `fontUrl` if you want to load your own font.

If you change either prop after the ad has loaded, the new values are used the next time an ad loads.

```tsx
import {
  HTML5AdView,
  HTML5AdViewPreview,
  type AdStyleOptions,
} from '@thealteroffice/react-native-adgeist';

const brandStyle: AdStyleOptions = {
  backgroundColor: '#141A17',
  cornerRadius: 'MD',
  showBorder: false,
  adLabel: 'SPONSORED',
  titleColor: '#F5F7F6',
  titleFontStyle: 'BOLD',
  ctaStyle: 'OUTLINE',
  ctaShape: 'ROUNDED',
};

<HTML5AdView
  adUnitID="YOUR_ADUNIT_ID"
  adIsResponsive={true}
  styleOptions={brandStyle}
  fontUrl="https://fonts.googleapis.com/css2?family=Inter:wght@400;700&display=swap"
/>;
```

To check the look before your adspace is live, pass the same style and font to a [preview](#preview):

```tsx
<HTML5AdViewPreview
  type="display"
  adSize={{ width: 300, height: 250 }}
  styleOptions={brandStyle}
  fontUrl="https://fonts.googleapis.com/css2?family=Inter:wght@400;700&display=swap"
/>;
```

Good to know:

- Styling works on display and companion ads. Banner ads aren't styled.
- Anything you set here overrides the styling set for the adspace on adgeist.ai. Anything you leave out keeps that setting, or the default in the table below if there isn't one.
- Values are case-sensitive (`"MD"`, not `"md"`), and colours are hex: `#RGB` or `#RRGGBB`. If a value isn't valid, that field is skipped and the default is used.
- `DARK` sets `backgroundColor` `#121417`, `borderColor` `#2C3036`, `titleColor` and `brandNameColor` `#F2F4F6`, `descriptionColor` `#A0A8B1`, `ctaBackgroundColor` `#23845F` and `ctaTextColor` `#FFFFFF`. `LIGHT` uses the defaults. Colours set for the adspace on adgeist.ai also override `theme`.
- `fontUrl` must be a public `https` link to either a stylesheet, such as a Google Fonts URL, or a font file (`.woff2`, `.woff`, `.ttf`, `.otf`). When you set it, it replaces `fontFamily`. If the font is hosted on another domain, that server has to allow cross-origin requests (`Access-Control-Allow-Origin`), otherwise the card uses the system font.

| Field | What it changes | Values | Default |
| --- | --- | --- | --- |
| `backgroundColor` | Card background | Hex colour | `#FFFFFF` |
| `cornerRadius` | How rounded the card's corners are | `SM` (4px), `MD` (8px), `LG` (12px), `XL` (16px) | Square corners |
| `showBorder` | Whether the card has a border | `true`, `false` | `true` |
| `borderColor` | Border colour | Hex colour | `#E0E0E0` |
| `adLabel` | The label that marks the card as an ad | `AD`, `ADVERTISEMENT`, `SPONSORED`, `PROMOTED`, `PARTNER_CONTENT` | `AD` (shown as "Ad") |
| `fontFamily` | Font for all text on the card. `custom` uses the font from `fontUrl` | `system-ui`, `Roboto`, `Open Sans`, `Lato`, `Montserrat`, `Inter`, `Poppins`, `custom` | System font |
| `titleColor` | Headline colour | Hex colour | `#111418` |
| `titleFontStyle` | Headline style | `NORMAL`, `BOLD`, `ITALIC` | `BOLD` |
| `descriptionColor` | Body text colour | Hex colour | `#58616B` |
| `descriptionFontStyle` | Body text style | `NORMAL`, `BOLD`, `ITALIC` | `NORMAL` |
| `brandNameColor` | Brand name colour. Display ads only | Hex colour | Card text colour |
| `brandNameFontStyle` | Brand name style. Display ads only | `NORMAL`, `BOLD`, `ITALIC` | Semi-bold |
| `ctaStyle` | How the button is drawn: filled, outlined, or as a plain link | `FILLED`, `OUTLINE`, `LINK` | `FILLED` |
| `ctaShape` | Shape of the button's corners | `SQUARE`, `ROUNDED`, `PILL` | `PILL` |
| `ctaBackgroundColor` | Button fill colour. Only used when `ctaStyle` is `FILLED` | Hex colour | `#1E6B52` |
| `ctaTextColor` | Button text colour | Hex colour | `#FFFFFF` |
| `ctaBorderColor` | Button border colour | Hex colour | No border |
| `theme` | Preset colours for the card, text and button. Any colour field you set overrides the theme's value for that field | `LIGHT`, `DARK` | `LIGHT` |

## Instream video ads

Instream ads play inside your own video player at break points you choose. The SDK draws the ad over it and tells you when to pause and resume your video.

You need an instream adspace on [adgeist.ai](https://adgeist.ai) and an `AdgeistProvider` above the player, see [Initialize](#initialize).

### Add it to your player

Put `InstreamAdView` on top of your player so it covers exactly the video area, and keep your player informed about it in three ways:

1. Tell it where your video is, with `updatePlayback` on the ref, every time the position, play state or mute state changes.
2. Pause and resume your video when it asks, through `onPauseRequest` and `onPlayRequest`.
3. Hide your own controls while an ad is on screen, using `onBreakChange`.

Here it is with [react-native-video](https://github.com/TheWidlarzGroup/react-native-video). Any player works the same way, as long as you can read its position and pause it.

```tsx
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Video, { type VideoRef } from 'react-native-video';
import {
  InstreamAdView,
  InstreamAdInfoView,
  type InstreamAdViewRef,
} from '@thealteroffice/react-native-adgeist';

export function Player({ uri }: { uri: string }) {
  const videoRef = useRef<VideoRef>(null);
  const adRef = useRef<InstreamAdViewRef>(null);

  const [paused, setPaused] = useState(false);
  const [muted, setMuted] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [ended, setEnded] = useState(false);
  const [position, setPosition] = useState(0);
  const [duration, setDuration] = useState(0);
  const [adPlaying, setAdPlaying] = useState(false);

  useEffect(() => {
    adRef.current?.updatePlayback({
      currentTime: position,
      duration: duration > 0 ? duration : null,
      isPlaying: isPlaying && !ended,
      isMuted: muted,
    });
  }, [position, duration, isPlaying, ended, muted]);

  const seekBy = (seconds: number) => {
    const target = Math.max(0, Math.min(duration, position + seconds));
    videoRef.current?.seek(target);
    setPosition(target);
    setEnded(false);
  };

  return (
    <>
      <View style={styles.player}>
        <Video
          ref={videoRef}
          source={{ uri }}
          style={StyleSheet.absoluteFill}
          paused={paused}
          muted={muted}
          progressUpdateInterval={250}
          onLoad={(e) => {
            setDuration(e.duration);
            setPosition(e.currentTime);
          }}
          onProgress={(e) => setPosition(e.currentTime)}
          onPlaybackStateChanged={(e) => setIsPlaying(e.isPlaying)}
          onEnd={() => {
            setEnded(true);
            setIsPlaying(false);
            setPosition(duration);
          }}
        />

        {!adPlaying && (
          <View style={styles.controls}>
            <Pressable onPress={() => setPaused((value) => !value)}>
              <Text style={styles.control}>{paused ? 'Play' : 'Pause'}</Text>
            </Pressable>
            <Pressable onPress={() => seekBy(-10)}>
              <Text style={styles.control}>Back 10s</Text>
            </Pressable>
            <Pressable onPress={() => setMuted((value) => !value)}>
              <Text style={styles.control}>{muted ? 'Unmute' : 'Mute'}</Text>
            </Pressable>
          </View>
        )}

        <InstreamAdView
          ref={adRef}
          style={StyleSheet.absoluteFill}
          adUnitID="YOUR_INSTREAM_ADUNIT_ID"
          breaks={[{ seconds: 0 }, { percent: 50 }, { percent: 100 }]}
          infoViewID="main-player"
          onPauseRequest={() => setPaused(true)}
          onPlayRequest={() => setPaused(false)}
          onBreakChange={setAdPlaying}
        />
      </View>

      <InstreamAdInfoView infoViewID="main-player" />
    </>
  );
}

const styles = StyleSheet.create({
  player: { aspectRatio: 16 / 9, backgroundColor: '#000000' },
  controls: {
    position: 'absolute',
    left: 8,
    right: 8,
    bottom: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  control: { color: '#FFFFFF', fontWeight: '600', padding: 8 },
});
```

Also call `updatePlayback` straight away when the user pauses, resumes, seeks or mutes, not only from `onProgress`, so the SDK never works from a stale state. Pass `duration` in seconds, or leave it out while it isn't known yet.

Place `InstreamAdView` last inside the player box, so it sits on top. When no ad is playing it lets every touch through to your player and controls. While an ad plays, it takes the touches for the ad.

### Choosing break points

`breaks` is a list of times, each one either in seconds or as a percentage of the video:

| Break | Plays |
|---|---|
| `{ seconds: 0 }` or `{ percent: 0 }` | Before the video starts (pre-roll) |
| `{ seconds: 90 }` | When playback reaches 1:30 |
| `{ percent: 50 }` | Halfway through |
| `{ percent: 100 }` | After the video ends (post-roll) |

- Each break plays one ad, once. After a mid-roll the video resumes where it paused. After a post-roll it stays ended.
- If the viewer seeks past a break, that break is skipped. Seeking back doesn't replay it.
- Percentage breaks need a known duration. For a live stream, set `live={true}`. Percentage breaks are then ignored, and breaks in seconds still play.
- A mid-roll that lands within the last second of the video is skipped. Use `{ percent: 100 }` for an ad at the end.

To start a break yourself, for example between two episodes, call `adRef.current?.showBreakNow()`. It does nothing while an ad is already playing.

### The ad info bar

`InstreamAdInfoView` is an optional strip under your player that shows the advertiser's name, logo and a link while an ad plays. Give it the same `infoViewID` as the `InstreamAdView` it belongs to, and place it anywhere in your layout, usually right below the player.

It takes no height when there's nothing to show, and it sizes itself while an ad plays, so don't give it a height. It only appears in portrait, and not while your player fills the screen. In those cases the ad shows a "See advertiser" button on the video instead.

### Keeping the same session

Everything about one video, including which breaks have already played, lives as long as its `InstreamAdView` stays mounted with the same `adUnitID`, `breaks` and `live`.

- **New video:** give `InstreamAdView` a `key` per video, for example `key={video.id}`. A new key starts fresh, so the next video gets its own pre-roll.
- **Fullscreen:** resize the player box in place rather than rendering a second player in a `Modal`. A remount counts as a new video and replays the pre-roll.
- **Leaving the screen:** unmount as usual.

### Instream reference

```tsx
<InstreamAdView
  adUnitID="YOUR_INSTREAM_ADUNIT_ID"   // string, required
  breaks={[{ seconds: 0 }]}            // InstreamBreak[], required
  live={false}                         // boolean = false
  infoViewID="main-player"             // links an InstreamAdInfoView
  onPauseRequest={() => {}}            // pause your video
  onPlayRequest={() => {}}             // resume your video
  onBreakChange={(active) => {}}       // true while an ad is on screen
  ref={adRef}                          // InstreamAdViewRef
/>;

<InstreamAdInfoView infoViewID="main-player" />;

type InstreamBreak = { seconds: number } | { percent: number };

interface InstreamAdViewRef {
  updatePlayback(state: {
    currentTime: number;       // seconds
    duration?: number | null;  // seconds, omit while unknown
    isPlaying: boolean;
    isMuted?: boolean;
  }): void;
  showBreakNow(): void;
}
```

## Preview

`HTML5AdViewPreview` renders a sample creative. It needs no ad unit ID or app ID, and reports nothing to the server. `onAdEvent` fires on iOS only.

```tsx
import { HTML5AdViewPreview } from '@thealteroffice/react-native-adgeist';

<HTML5AdViewPreview
  type="display"        // 'banner' | 'display' | 'companion'
  media="video"         // 'image' | 'gif' | 'video'
  isResponsive={true}   // true fills and crops, false letterboxes
  adSize={{ width: 300, height: 250 }}
  onAdEvent={(event) => console.log(event.nativeEvent)}
/>;
```

`adSize` and `onAdEvent` behave as on [`HTML5AdView`](#show-an-ad). The ref exposes `loadAd()` to render it again; there is no `destroy()`.

`isResponsive` is not `adIsResponsive`. It decides how the sample creative fills the slot — `true` crops, `false` letterboxes — and says nothing about where the slot's size comes from.

Leave `creativeUrl` out and you get a bundled sample matched to your slot's aspect ratio. Point it at your own artwork when you have some:

```tsx
<HTML5AdViewPreview
  type="companion"
  creativeUrl="https://example.com/creative.mp4"   // 16:9 video for 'companion'
  companionUrl="https://example.com/banner.png"    // 16:3 image, 'companion' only
  title="Your headline"
  description="Your body copy"
  ctaUrl="https://example.com"
  adSize={{ width: 300, height: 250 }}
/>;
```

Media type comes from the file extension. `ctaUrl` and `deepLinkUrl` behave as on a live ad: deep link first, CTA as fallback. Empty `title` and `description` fall back to placeholder copy at the real character limits; banners render neither. `reserveSpace` does nothing here.

## Sizing

`adSize` reserves the ad's box before the ad loads. Pass the exact dimensions you entered on adgeist.ai. If they differ, the ad resizes to the adspace's size, your layout shifts, and `AW7` fires with the correct size in `data.reason`.

A responsive adspace normally needs no `adSize`. An axis named in `adSize` uses your value; an axis you leave out fills `100%` of the parent.

```tsx
import { View } from 'react-native';
import { HTML5AdView } from '@thealteroffice/react-native-adgeist';

// Both axes from the parent — the usual case, no adSize
<View style={{ width: 300, height: 250 }}>
  <HTML5AdView adUnitID="YOUR_ADUNIT_ID" adIsResponsive={true} />
</View>;

// Bottom banner: full width from the parent, you supply the height
<HTML5AdView adUnitID="YOUR_ADUNIT_ID" adIsResponsive={true} adSize={{ height: 50 }} />;

// Side rail: full height from the parent, you supply the width
<HTML5AdView adUnitID="YOUR_ADUNIT_ID" adIsResponsive={true} adSize={{ width: 120 }} />;
```

An axis you leave out needs an ancestor with a real size on that axis. The case that catches people out is a `ScrollView`: it gives its children no definite height, so a responsive ad inside one should declare `adSize={{ height: ... }}`. Without it the height resolves against a parent that has none, measures `0`, and `AW4` fires naming the axis.

By default the component keeps its box after a [failed load](#event-reference). Pass `reserveSpace={false}` to collapse it instead. A responsive ad keeps only the axes that resolve. `destroy()` on the ref always removes the ad.

## Events

`onAdEvent` is optional, and every event arrives through it.

```tsx
import type { NativeSyntheticEvent } from 'react-native';
import {
  HTML5AdView,
  type AdViewEvent,
} from '@thealteroffice/react-native-adgeist';

const handleAdEvent = (event: NativeSyntheticEvent<AdViewEvent>) => {
  const { type, code, message, data } = event.nativeEvent;

  switch (type) {
    case 'AD_LOADED':
    case 'AD_CLICKED':
    case 'AD_CLOSED':
    case 'AD_NO_FILL':
    case 'AD_NETWORK_ERROR':
    case 'AD_INTERNAL_ERROR':
      break;
    case 'AD_WARNING':
      console.warn(`${code}: ${message}`, data.reason);
      break;
  }
};

<HTML5AdView adUnitID="YOUR_ADUNIT_ID" onAdEvent={handleAdEvent} />;
```

Read the payload from `event.nativeEvent`: `code` (e.g. `AE1`), `type` (`AdViewEventType`), `message`, and `data.reason` (empty unless noted in the reference). Branch on `code` or `type`, not on the text.

## When ads don't show up

Check the event code against the [Event reference](#event-reference). Also:

**`AL1`, but still a blank space** — the ad loaded into a slot with no height. See [Sizing](#sizing).

**No events at all** — the component never mounted, or `AdgeistProvider` is still initializing and hasn't rendered your app yet.

If a [preview](#preview) of the same placement renders, the layout is fine.

## Event reference

Prefixes: `AL` lifecycle, `AI` interaction, `AE` error, `AW` warning. Codes starting with `RW` come from this React Native wrapper rather than the native SDK, so `RWAE1` is a wrapper ad error.

| Code | type | Meaning | When it occurs | Possible cause | Recommended action |
|---|---|---|---|---|---|
| AL1 | `AD_LOADED` | Ad loaded successfully | Creative rendered | — | — |
| AL2 | `AD_CLOSED` | Ad closed | `destroy()` is called on the ref | — | — |
| AI1 | `AD_CLICKED` | Ad clicked | User taps the ad | — | — |
| AE1 | `AD_NO_FILL` | No ad available | Server returns no ad | No active campaign for the ad unit | Hide the placement |
| AE2 | `AD_NETWORK_ERROR` | Ad request failed | Ad request does not complete | Device offline, timeout, server error, or connection dropped mid-response | Retry later |
| AE3 | `AD_INTERNAL_ERROR` | Ad failed to render | While rendering the creative | Web view error | Contact support with `code` and `data.reason` |
| AE4 | `AD_INTERNAL_ERROR` | Ad response could not be parsed | After the ad response | Response format not supported by this SDK version | Retry later; if it keeps happening, contact support with `code` |
| RWAE1 | `AD_INTERNAL_ERROR` | Ad failed to load | When the ad starts loading (Android only) | Starting the ad request threw an exception | Contact support with `code` and `data.reason` |
| AW1 | `AD_WARNING` | SDK not initialized | When the ad loads | The ad is not inside an `AdgeistProvider` | Wrap your app in [`AdgeistProvider`](#initialize) |
| AW2 | `AD_WARNING` | Ad unit ID is empty | When the ad loads | `adUnitID` is empty | Pass your ad unit ID as `adUnitID` |
| AW3 | `AD_WARNING` | Ad has no size | After the ad response | Fixed-size ad with no `adSize` | Pass `adSize`, or set `adIsResponsive={true}` |
| AW4 | `AD_WARNING` | Responsive ad has no width or height | During layout | Neither the parent nor `adSize` gives an axis a size, so it measures `0` | Follow `data.reason`, which names the axis and the fix |
| AW5 | `AD_WARNING` | Ad is already loading | On `loadAd()` from the ref | `loadAd()` called again before the previous load finished | Wait for the previous load's event |
| AW6 | `AD_WARNING` | Ad request rejected | During the ad request | Request rejected by the server (HTTP 4xx) | Check `adUnitID` and your publisher ID |
| AW7 | `AD_WARNING` | Ad size mismatch | After the ad response | Your `adSize` differs from the adspace's size; the ad was resized | Set `adSize` to the size in `data.reason` |
| AW8 | `AD_WARNING` | Not enough space for a companion ad | While rendering the creative | Less than 320x320 available; the ad is collapsed and not tracked | Give the ad at least 320x320 |

`data.reason` is non-empty on AE3, AW4, AW7, AW8 and RWAE1.

A load fails with AE1, AE2, AE3, AE4, AW1, AW2, AW3, AW6 or RWAE1. After a failed load the ad keeps or gives up its space according to `reserveSpace`, see [Sizing](#sizing). The other warnings do not stop the ad.

---

## Support

If you run into any difficulties while integrating or using the Adgeist Mobile Ads SDK, reach out to beast@thealteroffice.com or kishore@thealteroffice.com and we'll help you get it sorted out.
