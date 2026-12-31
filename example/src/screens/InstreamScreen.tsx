import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  ActivityIndicator,
  AppState,
  BackHandler,
  FlatList,
  Image,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
  type GestureResponderEvent,
  type LayoutChangeEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Video, {
  type OnLoadData,
  type OnProgressData,
  type VideoRef,
} from 'react-native-video';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  HTML5AdView,
  InstreamAdInfoView,
  InstreamAdView,
  type AdStyleOptions,
  type InstreamAdViewRef,
  type InstreamBreak,
} from '@thealteroffice/react-native-adgeist';
import type { RootStackParamList } from '../App';

const AD_UNITS = {
  DISPLAY: '6b17b6db024e7b39803ff372',
  COMPANION: '6b17b77d024e7b39803ff462',
  INSTREAM: '6b17b7b79505dfd8daa21aae',
};

const AD_BREAKS: InstreamBreak[] = [
  { seconds: 0 },
  { percent: 50 },
  { percent: 100 },
];

const INFO_VIEW_ID = 'streaming-player';
const LARGE_SCREEN_MIN_WIDTH = 600;
const CONTROLS_TIMEOUT_MS = 3000;
const SEEK_STEP_SECONDS = 10;
const PRIMARY = '#03DAC5';

const SAMPLE_STYLE: AdStyleOptions = {
  theme: 'DARK',
  backgroundColor: '#141A17',
  cornerRadius: 'LG',
  borderColor: '#2E3A33',
  adLabel: 'SPONSORED',
  titleColor: '#F5F7F6',
  descriptionColor: '#B8C2BC',
  brandNameColor: '#F5F7F6',
  brandNameFontStyle: 'BOLD',
  ctaStyle: 'FILLED',
  ctaShape: 'ROUNDED',
  ctaBackgroundColor: '#F2C94C',
  ctaTextColor: '#141A17',
};

type StreamingVideo = {
  id: string;
  title: string;
  thumbnail: string;
  videoUrl: string;
  category: string;
};

const VIDEOS: StreamingVideo[] = [
  {
    id: '1',
    title: 'Big Buck Bunny',
    thumbnail: 'https://picsum.photos/id/1011/600/400',
    videoUrl:
      'https://www.learningcontainer.com/wp-content/uploads/2020/05/sample-mp4-file.mp4',
    category: 'Nature',
  },
  {
    id: '2',
    title: 'Ocean Travel',
    thumbnail: 'https://picsum.photos/id/1015/600/400',
    videoUrl: 'https://filesamples.com/samples/video/mp4/sample_640x360.mp4',
    category: 'Travel',
  },
  {
    id: '3',
    title: 'Mountain Adventure',
    thumbnail: 'https://picsum.photos/id/1016/600/400',
    videoUrl:
      'https://filesamples.com/samples/video/mp4/sample_960x400_ocean_with_audio.mp4',
    category: 'Adventure',
  },
  {
    id: '4',
    title: 'City Lights',
    thumbnail: 'https://picsum.photos/id/1019/600/400',
    videoUrl: 'https://samplelib.com/lib/preview/mp4/sample-5s.mp4',
    category: 'Urban',
  },
  {
    id: '5',
    title: 'Forest Walk',
    thumbnail: 'https://picsum.photos/id/1020/600/400',
    videoUrl: 'https://samplelib.com/lib/preview/mp4/sample-10s.mp4',
    category: 'Nature',
  },
  {
    id: '6',
    title: 'Sunset Drive',
    thumbnail: 'https://picsum.photos/id/1024/600/400',
    videoUrl: 'https://samplelib.com/lib/preview/mp4/sample-15s.mp4',
    category: 'Travel',
  },
  {
    id: '7',
    title: 'Wildlife Documentary',
    thumbnail: 'https://picsum.photos/id/1025/600/400',
    videoUrl: 'https://samplelib.com/lib/preview/mp4/sample-20s.mp4',
    category: 'Documentary',
  },
  {
    id: '8',
    title: 'Action Trailer',
    thumbnail: 'https://picsum.photos/id/1035/600/400',
    videoUrl: 'https://samplelib.com/lib/preview/mp4/sample-30s.mp4',
    category: 'Action',
  },
];

function groupByCategory(videos: StreamingVideo[]) {
  const groups = new Map<string, StreamingVideo[]>();
  videos.forEach((video) => {
    groups.set(video.category, [...(groups.get(video.category) ?? []), video]);
  });
  return [...groups.entries()];
}

function formatTime(seconds: number) {
  const whole = Math.max(0, Math.floor(seconds));
  const hours = Math.floor(whole / 3600);
  const minutes = Math.floor((whole % 3600) / 60);
  const secs = String(whole % 60).padStart(2, '0');
  return hours > 0
    ? `${hours}:${String(minutes).padStart(2, '0')}:${secs}`
    : `${minutes}:${secs}`;
}

function logAd(tag: string, message: string) {
  console.log(`[StreamingAd] [${tag}] ${message}`);
}

type Props = NativeStackScreenProps<RootStackParamList, 'Instream'>;

export default function InstreamScreen({ navigation }: Props) {
  const { width, height } = useWindowDimensions();
  const isLandscape = width > height;
  const largeScreen = Math.min(width, height) >= LARGE_SCREEN_MIN_WIDTH;
  const categories = useMemo(() => groupByCategory(VIDEOS), []);

  const [query, setQuery] = useState('');
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [isFullscreen, setFullscreen] = useState(false);

  const playing = VIDEOS.find((video) => video.id === playingId);
  const hasVideo = playing != null;

  useEffect(() => {
    if (hasVideo && !largeScreen) setFullscreen(isLandscape);
  }, [isLandscape, hasVideo, largeScreen]);

  useLayoutEffect(() => {
    navigation.setOptions({ headerShown: !isFullscreen });
  }, [navigation, isFullscreen]);

  const results = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return [];
    return VIDEOS.filter(
      (video) =>
        video.title.toLowerCase().includes(term) ||
        video.category.toLowerCase().includes(term)
    );
  }, [query]);

  const onVideoPress = useCallback(
    (video: StreamingVideo) => setPlayingId(video.id),
    []
  );

  const closePlayer = () => {
    setFullscreen(false);
    setPlayingId(null);
  };

  return (
    <View style={styles.screen}>
      <StatusBar hidden={isFullscreen} />
      <View style={styles.column}>
        {playing && (
          <>
            <View style={styles.playerSpacer} />
            <InstreamAdInfoView infoViewID={INFO_VIEW_ID} />
            <NowPlaying video={playing} onClose={closePlayer} />
          </>
        )}

        <ScrollView
          style={styles.list}
          contentContainerStyle={styles.listContent}
          keyboardShouldPersistTaps="handled"
        >
          {playing && <CompanionAd />}

          <SearchField query={query} onQueryChange={setQuery} />

          {query.trim() === '' ? (
            <>
              <HeroAd />
              {categories.map(([category, items]) => (
                <VideoRow
                  key={category}
                  title={category}
                  videos={items}
                  playingId={playingId}
                  onVideoPress={onVideoPress}
                />
              ))}
            </>
          ) : results.length === 0 ? (
            <Text style={styles.noResults}>No videos match your search.</Text>
          ) : (
            <VideoRow
              title={`Results for "${query}"`}
              videos={results}
              playingId={playingId}
              onVideoPress={onVideoPress}
            />
          )}
        </ScrollView>
      </View>

      {playing && (
        <VideoPlayer
          key={playing.id}
          video={playing}
          isFullscreen={isFullscreen}
          onFullscreenChange={setFullscreen}
          style={
            isFullscreen
              ? styles.playerFullscreen
              : [styles.playerInline, { height: (width * 9) / 16 }]
          }
        />
      )}
    </View>
  );
}

function NowPlaying({
  video,
  onClose,
}: {
  video: StreamingVideo;
  onClose: () => void;
}) {
  return (
    <View style={styles.nowPlaying}>
      <View style={styles.nowPlayingText}>
        <Text style={styles.nowPlayingTitle} numberOfLines={1}>
          {video.title}
        </Text>
        <Text style={styles.nowPlayingCategory}>{video.category}</Text>
      </View>
      <Pressable
        accessibilityLabel="Close player"
        hitSlop={8}
        style={styles.iconButton}
        onPress={onClose}
      >
        <Text style={styles.iconText}>✕</Text>
      </Pressable>
    </View>
  );
}

function SearchField({
  query,
  onQueryChange,
}: {
  query: string;
  onQueryChange: (value: string) => void;
}) {
  return (
    <View style={styles.search}>
      <Text style={styles.searchIcon}>⌕</Text>
      <TextInput
        value={query}
        onChangeText={onQueryChange}
        placeholder="Search videos or categories"
        placeholderTextColor="#8A8F8D"
        returnKeyType="search"
        autoCorrect={false}
        style={styles.searchInput}
      />
      {query.length > 0 && (
        <Pressable
          accessibilityLabel="Clear search"
          hitSlop={8}
          style={styles.iconButton}
          onPress={() => onQueryChange('')}
        >
          <Text style={styles.iconText}>✕</Text>
        </Pressable>
      )}
    </View>
  );
}

function VideoRow({
  title,
  videos,
  playingId,
  onVideoPress,
}: {
  title: string;
  videos: StreamingVideo[];
  playingId: string | null;
  onVideoPress: (video: StreamingVideo) => void;
}) {
  return (
    <View>
      <Text style={styles.rowTitle}>{title}</Text>
      <FlatList
        horizontal
        data={videos}
        keyExtractor={(item) => item.id}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.rowContent}
        ItemSeparatorComponent={RowGap}
        renderItem={({ item }) => (
          <VideoCard
            video={item}
            isPlaying={item.id === playingId}
            onPress={() => onVideoPress(item)}
          />
        )}
      />
    </View>
  );
}

function RowGap() {
  return <View style={styles.rowGap} />;
}

function VideoCard({
  video,
  isPlaying,
  onPress,
}: {
  video: StreamingVideo;
  isPlaying: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.card, isPlaying && styles.cardPlaying]}
    >
      <Image
        source={{ uri: video.thumbnail }}
        accessibilityLabel={video.title}
        resizeMode="cover"
        style={styles.cardImage}
      />
      <Text style={styles.cardTitle} numberOfLines={1}>
        {video.title}
      </Text>
    </Pressable>
  );
}

function HeroAd() {
  return (
    <View style={[styles.adPlaceholder, styles.heroAd]}>
      <HTML5AdView
        adUnitID={AD_UNITS.DISPLAY}
        adIsResponsive
        adSize={{ height: 250 }}
        reserveSpace={false}
        styleOptions={SAMPLE_STYLE}
        onAdEvent={(event) => logAd('hero', event.nativeEvent.type)}
      />
    </View>
  );
}

function CompanionAd() {
  return (
    <View style={[styles.adPlaceholder, styles.companionAd]}>
      <HTML5AdView
        adUnitID={AD_UNITS.COMPANION}
        adIsResponsive={false}
        adSize={{ width: 360, height: 300 }}
        reserveSpace
        styleOptions={SAMPLE_STYLE}
        onAdEvent={(event) => logAd('companion', event.nativeEvent.type)}
      />
    </View>
  );
}

type VideoPlayerProps = {
  video: StreamingVideo;
  isFullscreen: boolean;
  onFullscreenChange: (fullscreen: boolean) => void;
  style: StyleProp<ViewStyle>;
};

function VideoPlayer({
  video,
  isFullscreen,
  onFullscreenChange,
  style,
}: VideoPlayerProps) {
  const videoRef = useRef<VideoRef>(null);
  const adRef = useRef<InstreamAdViewRef>(null);
  const resumeOnForeground = useRef(false);

  const [paused, setPaused] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [buffering, setBuffering] = useState(true);
  const [ended, setEnded] = useState(false);
  const [position, setPosition] = useState(0);
  const [duration, setDuration] = useState(0);
  const [breakActive, setBreakActive] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);

  useEffect(() => {
    adRef.current?.updatePlayback({
      currentTime: position,
      duration: duration > 0 ? duration : null,
      isPlaying: isPlaying && !ended,
      isMuted: false,
    });
  }, [position, duration, isPlaying, ended]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        if (resumeOnForeground.current) setPaused(false);
        resumeOnForeground.current = false;
      } else if (state === 'background') {
        resumeOnForeground.current =
          resumeOnForeground.current || (!paused && !ended);
        setPaused(true);
      }
    });
    return () => subscription.remove();
  }, [paused, ended]);

  useEffect(() => {
    if (!isFullscreen) return;
    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      () => {
        onFullscreenChange(false);
        return true;
      }
    );
    return () => subscription.remove();
  }, [isFullscreen, onFullscreenChange]);

  useEffect(() => {
    if (!controlsVisible || paused || ended || breakActive) return;
    const timer = setTimeout(
      () => setControlsVisible(false),
      CONTROLS_TIMEOUT_MS
    );
    return () => clearTimeout(timer);
  }, [controlsVisible, paused, ended, breakActive, position]);

  const seekTo = useCallback(
    (seconds: number) => {
      const limit = duration > 0 ? duration : seconds;
      const target = Math.max(0, Math.min(limit, seconds));
      videoRef.current?.seek(target);
      setPosition(target);
      setEnded(false);
    },
    [duration]
  );

  const togglePlay = () => {
    if (ended) {
      seekTo(0);
      setPaused(false);
      return;
    }
    setPaused((value) => !value);
  };

  const handleLoad = (data: OnLoadData) => {
    setDuration(data.duration);
    setPosition(data.currentTime);
    setBuffering(false);
  };

  const handleProgress = (data: OnProgressData) => {
    setPosition(data.currentTime);
  };

  const handleEnd = () => {
    setEnded(true);
    setIsPlaying(false);
    setPosition((current) => (duration > 0 ? duration : current));
    setControlsVisible(true);
  };

  const handlePauseRequest = useCallback(() => {
    logAd('instream', 'pause content');
    setPaused(true);
    setControlsVisible(false);
  }, []);

  const handlePlayRequest = useCallback(() => {
    logAd('instream', 'resume content');
    setPaused(false);
    setControlsVisible(false);
  }, []);

  const handleBreakChange = useCallback((active: boolean) => {
    logAd('instream', active ? 'break started' : 'break ended');
    setBreakActive(active);
  }, []);

  const showControls = controlsVisible && !breakActive;

  return (
    <View style={[styles.player, style]}>
      <Video
        ref={videoRef}
        source={{ uri: video.videoUrl }}
        paused={paused}
        resizeMode="contain"
        progressUpdateInterval={250}
        playInBackground={false}
        onLoad={handleLoad}
        onProgress={handleProgress}
        onEnd={handleEnd}
        onBuffer={(data) => setBuffering(data.isBuffering)}
        onPlaybackStateChanged={(data) => setIsPlaying(data.isPlaying)}
        onError={(error) =>
          logAd('player', `error ${JSON.stringify(error.error)}`)
        }
        style={StyleSheet.absoluteFill}
      />

      <Pressable
        style={StyleSheet.absoluteFill}
        onPress={() => setControlsVisible((value) => !value)}
      />

      {buffering && !breakActive && (
        <View pointerEvents="none" style={styles.centered}>
          <ActivityIndicator size="large" color="white" />
        </View>
      )}

      {showControls && (
        <PlayerControls
          paused={paused}
          ended={ended}
          buffering={buffering}
          position={position}
          duration={duration}
          isFullscreen={isFullscreen}
          onTogglePlay={togglePlay}
          onSeek={seekTo}
          onFullscreenToggle={() => onFullscreenChange(!isFullscreen)}
          onExitFullscreen={() => onFullscreenChange(false)}
        />
      )}

      <InstreamAdView
        ref={adRef}
        style={StyleSheet.absoluteFill}
        adUnitID={AD_UNITS.INSTREAM}
        breaks={AD_BREAKS}
        infoViewID={INFO_VIEW_ID}
        onPauseRequest={handlePauseRequest}
        onPlayRequest={handlePlayRequest}
        onBreakChange={handleBreakChange}
      />
    </View>
  );
}

type PlayerControlsProps = {
  paused: boolean;
  ended: boolean;
  buffering: boolean;
  position: number;
  duration: number;
  isFullscreen: boolean;
  onTogglePlay: () => void;
  onSeek: (seconds: number) => void;
  onFullscreenToggle: () => void;
  onExitFullscreen: () => void;
};

function PlayerControls({
  paused,
  ended,
  buffering,
  position,
  duration,
  isFullscreen,
  onTogglePlay,
  onSeek,
  onFullscreenToggle,
  onExitFullscreen,
}: PlayerControlsProps) {
  const [scrub, setScrub] = useState<number | null>(null);
  const shown = scrub ?? position;

  return (
    <View style={styles.controls} pointerEvents="box-none">
      {isFullscreen && (
        <Pressable
          accessibilityLabel="Exit fullscreen"
          hitSlop={8}
          style={styles.backButton}
          onPress={onExitFullscreen}
        >
          <Text style={styles.controlIcon}>←</Text>
        </Pressable>
      )}

      <View style={styles.centerControls} pointerEvents="box-none">
        <Pressable
          accessibilityLabel={`Rewind ${SEEK_STEP_SECONDS} seconds`}
          style={styles.roundButton}
          onPress={() => onSeek(position - SEEK_STEP_SECONDS)}
        >
          <Text style={styles.controlIcon}>↺</Text>
          <Text style={styles.stepLabel}>{SEEK_STEP_SECONDS}</Text>
        </Pressable>
        {!buffering && (
          <Pressable
            accessibilityLabel={ended ? 'Replay' : paused ? 'Play' : 'Pause'}
            style={[styles.roundButton, styles.playButton]}
            onPress={onTogglePlay}
          >
            <Text style={styles.playIcon}>
              {ended ? '↻' : paused ? '▶' : '❚❚'}
            </Text>
          </Pressable>
        )}
        <Pressable
          accessibilityLabel={`Forward ${SEEK_STEP_SECONDS} seconds`}
          style={styles.roundButton}
          onPress={() => onSeek(position + SEEK_STEP_SECONDS)}
        >
          <Text style={styles.controlIcon}>↻</Text>
          <Text style={styles.stepLabel}>{SEEK_STEP_SECONDS}</Text>
        </Pressable>
      </View>

      <View style={styles.bottomBar}>
        <View style={styles.timeRow}>
          <Text style={styles.time}>
            {formatTime(shown)}
            <Text style={styles.timeMuted}> / {formatTime(duration)}</Text>
          </Text>
          <Pressable
            accessibilityLabel={
              isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'
            }
            hitSlop={8}
            onPress={onFullscreenToggle}
          >
            <Text style={styles.controlIcon}>{isFullscreen ? '⤡' : '⤢'}</Text>
          </Pressable>
        </View>
        <SeekBar
          position={shown}
          duration={duration}
          onScrub={setScrub}
          onSeek={(seconds) => {
            setScrub(null);
            onSeek(seconds);
          }}
        />
      </View>
    </View>
  );
}

function SeekBar({
  position,
  duration,
  onScrub,
  onSeek,
}: {
  position: number;
  duration: number;
  onScrub: (seconds: number) => void;
  onSeek: (seconds: number) => void;
}) {
  const [trackWidth, setTrackWidth] = useState(0);
  const progress = duration > 0 ? Math.min(1, position / duration) : 0;

  const secondsAt = (event: GestureResponderEvent) => {
    if (trackWidth <= 0 || duration <= 0) return 0;
    const fraction = event.nativeEvent.locationX / trackWidth;
    return Math.max(0, Math.min(1, fraction)) * duration;
  };

  return (
    <View
      style={styles.seekTouch}
      onLayout={(event: LayoutChangeEvent) =>
        setTrackWidth(event.nativeEvent.layout.width)
      }
      onStartShouldSetResponder={() => duration > 0}
      onMoveShouldSetResponder={() => duration > 0}
      onResponderTerminationRequest={() => false}
      onResponderGrant={(event) => onScrub(secondsAt(event))}
      onResponderMove={(event) => onScrub(secondsAt(event))}
      onResponderRelease={(event) => onSeek(secondsAt(event))}
    >
      <View pointerEvents="none" style={styles.seekTrack}>
        <View style={[styles.seekFill, { width: `${progress * 100}%` }]} />
      </View>
      <View
        pointerEvents="none"
        style={[styles.seekThumb, { left: `${progress * 100}%` }]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#121212',
  },
  column: {
    flex: 1,
  },
  playerSpacer: {
    width: '100%',
    aspectRatio: 16 / 9,
  },
  player: {
    position: 'absolute',
    backgroundColor: 'black',
    overflow: 'hidden',
  },
  playerInline: {
    top: 0,
    left: 0,
    right: 0,
  },
  playerFullscreen: {
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  list: {
    flex: 1,
  },
  listContent: {
    paddingVertical: 16,
    gap: 24,
  },
  nowPlaying: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 16,
    paddingRight: 4,
    paddingVertical: 4,
  },
  nowPlayingText: {
    flex: 1,
  },
  nowPlayingTitle: {
    color: 'white',
    fontSize: 16,
    fontWeight: '500',
  },
  nowPlayingCategory: {
    color: '#BDC5C2',
    fontSize: 12,
  },
  iconButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconText: {
    color: '#E0E3E1',
    fontSize: 18,
  },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 16,
    borderWidth: 1,
    borderColor: '#8A8F8D',
    borderRadius: 4,
    minHeight: 56,
    paddingLeft: 12,
  },
  searchIcon: {
    color: '#BDC5C2',
    fontSize: 22,
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    color: 'white',
    fontSize: 16,
    paddingVertical: 12,
  },
  noResults: {
    color: '#E0E3E1',
    fontSize: 14,
    marginHorizontal: 16,
  },
  rowTitle: {
    color: 'white',
    fontSize: 16,
    fontWeight: '500',
    marginHorizontal: 16,
  },
  rowContent: {
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  rowGap: {
    width: 12,
  },
  card: {
    width: 200,
    borderRadius: 12,
    backgroundColor: '#2A2D2C',
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  cardPlaying: {
    borderColor: PRIMARY,
  },
  cardImage: {
    width: '100%',
    aspectRatio: 16 / 9,
    backgroundColor: 'rgba(255,255,255,0.13)',
  },
  cardTitle: {
    color: 'white',
    fontSize: 14,
    fontWeight: '500',
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  adPlaceholder: {
    backgroundColor: 'rgba(255,255,255,0.13)',
  },
  heroAd: {
    marginHorizontal: 16,
  },
  companionAd: {
    alignSelf: 'center',
  },
  centered: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  controls: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  backButton: {
    position: 'absolute',
    top: 8,
    left: 8,
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
  centerControls: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 40,
  },
  roundButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playButton: {
    width: 64,
    height: 64,
    borderRadius: 32,
  },
  controlIcon: {
    color: 'white',
    fontSize: 24,
  },
  stepLabel: {
    position: 'absolute',
    color: 'white',
    fontSize: 8,
    fontWeight: '700',
  },
  playIcon: {
    color: 'white',
    fontSize: 34,
  },
  bottomBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 12,
    paddingBottom: 4,
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  time: {
    color: 'white',
    fontSize: 13,
    fontVariant: ['tabular-nums'],
  },
  timeMuted: {
    color: '#BDBDBD',
  },
  seekTouch: {
    height: 24,
    justifyContent: 'center',
  },
  seekTrack: {
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.33)',
    overflow: 'hidden',
  },
  seekFill: {
    height: 4,
    backgroundColor: 'white',
  },
  seekThumb: {
    position: 'absolute',
    width: 12,
    height: 12,
    marginLeft: -6,
    borderRadius: 6,
    backgroundColor: 'white',
  },
});
