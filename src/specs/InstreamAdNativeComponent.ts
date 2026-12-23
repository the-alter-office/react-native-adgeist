import type { HostComponent, ViewProps } from 'react-native';
import type {
  DirectEventHandler,
  Double,
  WithDefault,
} from 'react-native/Libraries/Types/CodegenTypes';
import codegenNativeComponent from 'react-native/Libraries/Utilities/codegenNativeComponent';
import codegenNativeCommands from 'react-native/Libraries/Utilities/codegenNativeCommands';
import * as React from 'react';
import { Platform, UIManager, findNodeHandle } from 'react-native';

export interface NativePlayerRequestEvent {
  action: string;
}

export interface NativeBreakChangeEvent {
  active: boolean;
}

export interface NativeProps extends ViewProps {
  adUnitID: string;
  breaks: string;
  live?: WithDefault<boolean, false>;
  infoViewID?: string;

  onPlayerRequest?: DirectEventHandler<NativePlayerRequestEvent>;
  onBreakChange?: DirectEventHandler<NativeBreakChangeEvent>;
}

interface NativeCommands {
  updatePlayback: (
    viewRef: React.ElementRef<HostComponent<NativeProps>>,
    currentTime: Double,
    duration: Double,
    isPlaying: boolean,
    isMuted: boolean
  ) => void;
  showBreakNow: (viewRef: React.ElementRef<HostComponent<NativeProps>>) => void;
}

export const Commands: NativeCommands = codegenNativeCommands<NativeCommands>({
  supportedCommands: ['updatePlayback', 'showBreakNow'],
});

export default codegenNativeComponent<NativeProps>(
  'InstreamAdNativeComponent'
) as HostComponent<NativeProps>;

const isFabric = (global as any)?.nativeFabricUIManager !== undefined;

function dispatchPaper(
  viewRef: React.ElementRef<HostComponent<NativeProps>>,
  name: string,
  androidId: number,
  args: unknown[]
) {
  const reactTag = findNodeHandle(viewRef);
  if (reactTag == null) return;
  UIManager.dispatchViewManagerCommand(
    reactTag,
    Platform.OS === 'ios' ? name : androidId,
    args
  );
}

export const InstreamCommands = {
  updatePlayback: (
    viewRef: React.ElementRef<HostComponent<NativeProps>>,
    currentTime: number,
    duration: number,
    isPlaying: boolean,
    isMuted: boolean
  ) => {
    if (isFabric) {
      Commands.updatePlayback(
        viewRef,
        currentTime,
        duration,
        isPlaying,
        isMuted
      );
    } else {
      dispatchPaper(viewRef, 'updatePlayback', 1, [
        currentTime,
        duration,
        isPlaying,
        isMuted,
      ]);
    }
  },

  showBreakNow: (viewRef: React.ElementRef<HostComponent<NativeProps>>) => {
    if (isFabric) {
      Commands.showBreakNow(viewRef);
    } else {
      dispatchPaper(viewRef, 'showBreakNow', 2, []);
    }
  },
} as const;
