#ifdef RCT_NEW_ARCH_ENABLED
#import "NativeInstreamAdManager.h"

#import <React/RCTFabricComponentsPlugins.h>
#import <React/RCTConversions.h>
#import <React/RCTBridgeModule.h>

#if __has_include("Adgeist-Swift.h")
#import "Adgeist-Swift.h"
#elif __has_include(<adgeist/adgeist-Swift.h>)
#import <Adgeist/Adgeist-Swift.h>
#else
@import adgeist;
#endif

#import "react/renderer/components/RNAdgeistSpec/ComponentDescriptors.h"
#import "react/renderer/components/RNAdgeistSpec/EventEmitters.h"
#import "react/renderer/components/RNAdgeistSpec/Props.h"
#import "react/renderer/components/RNAdgeistSpec/RCTComponentViewHelpers.h"

using namespace facebook::react;

static NSString *_Nullable InstreamString(const std::string &value)
{
    return value.empty() ? nil : [NSString stringWithUTF8String:value.c_str()];
}

@interface RCTNativeInstreamAdManager () <RCTInstreamAdNativeComponentViewProtocol, NativeInstreamAdDelegate>
@end

@implementation RCTNativeInstreamAdManager {
    NativeInstreamAdView *_swiftView;
}

- (instancetype)init
{
    if (self = [super init]) {
        _props = std::make_shared<const InstreamAdNativeComponentProps>();
        _swiftView = [[NativeInstreamAdView alloc] initWithFrame:CGRectZero];
        _swiftView.delegate = self;
        [self addSubview:_swiftView];
    }
    return self;
}

- (void)dealloc
{
    _swiftView.delegate = nil;
    [_swiftView reset];
}

- (void)prepareForRecycle
{
    [super prepareForRecycle];
    [_swiftView reset];
}

- (void)layoutSubviews
{
    [super layoutSubviews];
    _swiftView.frame = self.bounds;
}

- (UIView *)hitTest:(CGPoint)point withEvent:(UIEvent *)event
{
    if (!_swiftView.breakActive) {
        return nil;
    }
    return [super hitTest:point withEvent:event];
}

- (void)updateProps:(const facebook::react::Props::Shared &)props
           oldProps:(const facebook::react::Props::Shared &)oldProps
{
    const auto &newProps = *std::static_pointer_cast<const InstreamAdNativeComponentProps>(props);
    InstreamAdNativeComponentProps defaultOldProps;
    const InstreamAdNativeComponentProps &previous = oldProps
        ? *std::static_pointer_cast<const InstreamAdNativeComponentProps>(oldProps)
        : defaultOldProps;

    if (!oldProps || previous.adUnitID != newProps.adUnitID) {
        _swiftView.adUnitID = InstreamString(newProps.adUnitID);
    }
    if (!oldProps || previous.breaks != newProps.breaks) {
        _swiftView.breaks = InstreamString(newProps.breaks);
    }
    if (!oldProps || previous.live != newProps.live) {
        _swiftView.live = newProps.live;
    }
    if (!oldProps || previous.infoViewID != newProps.infoViewID) {
        _swiftView.infoViewID = InstreamString(newProps.infoViewID);
    }

    [super updateProps:props oldProps:oldProps];
}

- (void)onPlayerRequest:(NativeInstreamAdView *)view action:(NSString *)action
{
    if (_eventEmitter) {
        InstreamAdNativeComponentEventEmitter::OnPlayerRequest event{};
        event.action = action ? std::string([action UTF8String]) : "";
        std::static_pointer_cast<const InstreamAdNativeComponentEventEmitter>(_eventEmitter)
            ->onPlayerRequest(event);
    }
}

- (void)onBreakChange:(NativeInstreamAdView *)view active:(BOOL)active
{
    if (_eventEmitter) {
        InstreamAdNativeComponentEventEmitter::OnBreakChange event{};
        event.active = active;
        std::static_pointer_cast<const InstreamAdNativeComponentEventEmitter>(_eventEmitter)
            ->onBreakChange(event);
    }
}

- (void)handleCommand:(NSString const *)commandName args:(NSArray const *)args
{
    RCTInstreamAdNativeComponentHandleCommand(self, commandName, args);
}

- (void)updatePlayback:(double)currentTime duration:(double)duration isPlaying:(BOOL)isPlaying isMuted:(BOOL)isMuted
{
    [_swiftView updatePlaybackWithCurrentTime:currentTime duration:duration isPlaying:isPlaying isMuted:isMuted];
}

- (void)showBreakNow
{
    [_swiftView showBreakNow];
}

+ (ComponentDescriptorProvider)componentDescriptorProvider
{
    return concreteComponentDescriptorProvider<InstreamAdNativeComponentComponentDescriptor>();
}

@end

Class<RCTComponentViewProtocol> InstreamAdNativeComponentCls(void)
{
    return RCTNativeInstreamAdManager.class;
}

#else

#import "NativeInstreamAdManager.h"
#import <React/RCTUIManager.h>
#import <React/RCTBridge.h>

#if __has_include("Adgeist-Swift.h")
#import "Adgeist-Swift.h"
#elif __has_include(<adgeist/adgeist-Swift.h>)
#import <Adgeist/Adgeist-Swift.h>
#else
@import adgeist;
#endif

@implementation RCTNativeInstreamAdManager

RCT_EXPORT_MODULE(InstreamAdNativeComponent)

- (UIView *)view
{
    return [[NativeInstreamAdView alloc] initWithFrame:CGRectZero];
}

RCT_EXPORT_VIEW_PROPERTY(adUnitID, NSString)
RCT_EXPORT_VIEW_PROPERTY(breaks, NSString)
RCT_EXPORT_VIEW_PROPERTY(live, BOOL)
RCT_EXPORT_VIEW_PROPERTY(infoViewID, NSString)

RCT_EXPORT_VIEW_PROPERTY(onPlayerRequest, RCTDirectEventBlock)
RCT_EXPORT_VIEW_PROPERTY(onBreakChange, RCTDirectEventBlock)

RCT_EXPORT_METHOD(updatePlayback:(nonnull NSNumber *)reactTag
                  currentTime:(double)currentTime
                  duration:(double)duration
                  isPlaying:(BOOL)isPlaying
                  isMuted:(BOOL)isMuted)
{
    [self.bridge.uiManager addUIBlock:^(RCTUIManager *uiManager, NSDictionary<NSNumber *,UIView *> *viewRegistry) {
        NativeInstreamAdView *view = (NativeInstreamAdView *)viewRegistry[reactTag];
        if ([view isKindOfClass:[NativeInstreamAdView class]]) {
            [view updatePlaybackWithCurrentTime:currentTime duration:duration isPlaying:isPlaying isMuted:isMuted];
        }
    }];
}

RCT_EXPORT_METHOD(showBreakNow:(nonnull NSNumber *)reactTag)
{
    [self.bridge.uiManager addUIBlock:^(RCTUIManager *uiManager, NSDictionary<NSNumber *,UIView *> *viewRegistry) {
        NativeInstreamAdView *view = (NativeInstreamAdView *)viewRegistry[reactTag];
        if ([view isKindOfClass:[NativeInstreamAdView class]]) {
            [view showBreakNow];
        }
    }];
}

@end

#endif
