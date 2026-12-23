import { forwardRef, useCallback, useImperativeHandle, useRef } from 'react';
import type { NativeSyntheticEvent } from 'react-native';

import InstreamAdNativeComponent, {
  InstreamCommands,
  type NativeBreakChangeEvent,
  type NativePlayerRequestEvent,
} from '../specs/InstreamAdNativeComponent';
import type {
  InstreamAdViewProps,
  InstreamAdViewRef,
  InstreamBreak,
} from '../types/InstreamAd';

function serializeBreaks(breaks: InstreamBreak[]): string {
  return JSON.stringify(
    breaks.map((item) =>
      'percent' in item
        ? { type: 'percent', value: item.percent }
        : { type: 'seconds', value: item.seconds }
    )
  );
}

export const InstreamAdView = forwardRef<
  InstreamAdViewRef,
  InstreamAdViewProps
>((props, ref) => {
  const {
    adUnitID,
    breaks,
    live = false,
    infoViewID,
    onPauseRequest,
    onPlayRequest,
    onBreakChange,
    ...viewProps
  } = props;
  const nativeRef = useRef<any>(null);

  useImperativeHandle(
    ref,
    () => ({
      updatePlayback: ({ currentTime, duration, isPlaying, isMuted }) => {
        if (!nativeRef.current) return;
        InstreamCommands.updatePlayback(
          nativeRef.current,
          Number.isFinite(currentTime) ? currentTime : 0,
          duration != null && Number.isFinite(duration) ? duration : -1,
          isPlaying,
          isMuted ?? false
        );
      },
      showBreakNow: () => {
        if (!nativeRef.current) return;
        InstreamCommands.showBreakNow(nativeRef.current);
      },
    }),
    []
  );

  const handlePlayerRequest = useCallback(
    (event: NativeSyntheticEvent<NativePlayerRequestEvent>) => {
      if (event.nativeEvent.action === 'pause') onPauseRequest?.();
      else if (event.nativeEvent.action === 'play') onPlayRequest?.();
    },
    [onPauseRequest, onPlayRequest]
  );

  const handleBreakChange = useCallback(
    (event: NativeSyntheticEvent<NativeBreakChangeEvent>) => {
      onBreakChange?.(event.nativeEvent.active);
    },
    [onBreakChange]
  );

  return (
    <InstreamAdNativeComponent
      {...viewProps}
      ref={nativeRef}
      adUnitID={adUnitID}
      breaks={serializeBreaks(breaks)}
      live={live}
      infoViewID={infoViewID}
      onPlayerRequest={handlePlayerRequest}
      onBreakChange={handleBreakChange}
    />
  );
});

InstreamAdView.displayName = 'InstreamAdView';
