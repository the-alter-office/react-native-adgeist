import type { HostComponent, ViewProps } from 'react-native';
import type {
  DirectEventHandler,
  Double,
} from 'react-native/Libraries/Types/CodegenTypes';
import codegenNativeComponent from 'react-native/Libraries/Utilities/codegenNativeComponent';

export interface NativeContentHeightChangeEvent {
  height: Double;
}

export interface NativeProps extends ViewProps {
  infoViewID: string;

  onContentHeightChange?: DirectEventHandler<NativeContentHeightChangeEvent>;
}

export default codegenNativeComponent<NativeProps>(
  'InstreamAdInfoNativeComponent'
) as HostComponent<NativeProps>;
