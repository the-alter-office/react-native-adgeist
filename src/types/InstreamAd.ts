import type { ViewProps } from 'react-native';

export type InstreamBreak = { seconds: number } | { percent: number };

export interface InstreamPlaybackState {
  currentTime: number;
  duration?: number | null;
  isPlaying: boolean;
  isMuted?: boolean;
}

export interface InstreamAdViewProps extends Omit<
  ViewProps,
  'children' | 'pointerEvents'
> {
  adUnitID: string;
  breaks: InstreamBreak[];
  live?: boolean;
  infoViewID?: string;
  onPauseRequest?: () => void;
  onPlayRequest?: () => void;
  onBreakChange?: (active: boolean) => void;
}

export interface InstreamAdViewRef {
  updatePlayback: (state: InstreamPlaybackState) => void;
  showBreakNow: () => void;
}

export interface InstreamAdInfoViewProps extends Omit<ViewProps, 'children'> {
  infoViewID: string;
}
