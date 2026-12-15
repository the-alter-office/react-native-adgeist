#ifdef RCT_NEW_ARCH_ENABLED
#import "NativeInstreamAdInfoManager.h"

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

@interface RCTNativeInstreamAdInfoManager () <RCTInstreamAdInfoNativeComponentViewProtocol, NativeInstreamAdInfoDelegate>
@end

@implementation RCTNativeInstreamAdInfoManager {
    NativeInstreamAdInfoView *_swiftView;
}

- (instancetype)init
{
    if (self = [super init]) {
        _props = std::make_shared<const InstreamAdInfoNativeComponentProps>();
        _swiftView = [[NativeInstreamAdInfoView alloc] initWithFrame:CGRectZero];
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

- (void)updateProps:(const facebook::react::Props::Shared &)props
           oldProps:(const facebook::react::Props::Shared &)oldProps
{
    const auto &newProps = *std::static_pointer_cast<const InstreamAdInfoNativeComponentProps>(props);
    InstreamAdInfoNativeComponentProps defaultOldProps;
    const InstreamAdInfoNativeComponentProps &previous = oldProps
        ? *std::static_pointer_cast<const InstreamAdInfoNativeComponentProps>(oldProps)
        : defaultOldProps;

    if (!oldProps || previous.infoViewID != newProps.infoViewID) {
        _swiftView.infoViewID = newProps.infoViewID.empty()
            ? nil
            : [NSString stringWithUTF8String:newProps.infoViewID.c_str()];
    }

    [super updateProps:props oldProps:oldProps];
}

- (void)onContentHeightChange:(NativeInstreamAdInfoView *)view height:(double)height
{
    if (_eventEmitter) {
        InstreamAdInfoNativeComponentEventEmitter::OnContentHeightChange event{};
        event.height = height;
        std::static_pointer_cast<const InstreamAdInfoNativeComponentEventEmitter>(_eventEmitter)
            ->onContentHeightChange(event);
    }
}

+ (ComponentDescriptorProvider)componentDescriptorProvider
{
    return concreteComponentDescriptorProvider<InstreamAdInfoNativeComponentComponentDescriptor>();
}

@end

Class<RCTComponentViewProtocol> InstreamAdInfoNativeComponentCls(void)
{
    return RCTNativeInstreamAdInfoManager.class;
}

#else

#import "NativeInstreamAdInfoManager.h"

#if __has_include("Adgeist-Swift.h")
#import "Adgeist-Swift.h"
#elif __has_include(<adgeist/adgeist-Swift.h>)
#import <Adgeist/Adgeist-Swift.h>
#else
@import adgeist;
#endif

@implementation RCTNativeInstreamAdInfoManager

RCT_EXPORT_MODULE(InstreamAdInfoNativeComponent)

- (UIView *)view
{
    return [[NativeInstreamAdInfoView alloc] initWithFrame:CGRectZero];
}

RCT_EXPORT_VIEW_PROPERTY(infoViewID, NSString)
RCT_EXPORT_VIEW_PROPERTY(onContentHeightChange, RCTDirectEventBlock)

@end

#endif
