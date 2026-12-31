import { useCallback, useState } from 'react';
import { StyleSheet, type NativeSyntheticEvent } from 'react-native';

import InstreamAdInfoNativeComponent, {
  type NativeContentHeightChangeEvent,
} from '../specs/InstreamAdInfoNativeComponent';
import type { InstreamAdInfoViewProps } from '../types/InstreamAd';

export function InstreamAdInfoView(props: InstreamAdInfoViewProps) {
  const { infoViewID, style, ...viewProps } = props;
  const [height, setHeight] = useState(0);

  const handleContentHeightChange = useCallback(
    (event: NativeSyntheticEvent<NativeContentHeightChangeEvent>) => {
      const next = Math.max(0, event.nativeEvent.height);
      setHeight((current) => (current === next ? current : next));
    },
    []
  );

  return (
    <InstreamAdInfoNativeComponent
      {...viewProps}
      infoViewID={infoViewID}
      style={[style, styles.clip, { height }]}
      onContentHeightChange={handleContentHeightChange}
    />
  );
}

const styles = StyleSheet.create({
  clip: {
    overflow: 'hidden',
  },
});
