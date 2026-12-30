import React, { createContext, useContext, useReducer, useRef, useEffect } from 'react';
import { useBackgroundAudio } from '@/hooks/useBackgroundAudio';

export interface VideoPlayer {
  seekTo(seconds: number, allowSeekAhead: boolean): void;
  playVideo(): void;
  pauseVideo(): void;
  setVolume(volume: number): void;
  getCurrentTime(): number;
  getDuration(): number;
  destroy(): void;
}

import { Track } from '../services/api';

export interface PlayerState {
  currentTrack: Track | null;
  isPlaying: boolean;
  volume: number;
  currentTime: number;
  duration: number;
  queue: Track[];
  currentIndex: number;
  isLoading: boolean;
  error: string | null;
  isShuffle: boolean;
  isRepeat: boolean;
  isVideo: boolean;
  videoUrl: string | null;
  youtubePlayer: VideoPlayer | null;
}

export type PlayerAction =
  | { type: 'SET_CURRENT_TRACK'; payload: Track }
  | { type: 'PLAY' }
  | { type: 'PAUSE' }
  | { type: 'TOGGLE_PLAY_PAUSE' }
  | { type: 'SET_VOLUME'; payload: number }
  | { type: 'SET_CURRENT_TIME'; payload: number }
  | { type: 'SET_DURATION'; payload: number }
  | { type: 'SET_QUEUE'; payload: Track[] }
  | { type: 'ADD_TO_QUEUE'; payload: Track }
  | { type: 'NEXT_TRACK' }
  | { type: 'PREVIOUS_TRACK' }
  | { type: 'SET_CURRENT_INDEX'; payload: number }
  | { type: 'SET_LOADING'; payload: boolean }
  | { type: 'SET_ERROR'; payload: string | null }
  | { type: 'TOGGLE_SHUFFLE' }
  | { type: 'TOGGLE_REPEAT' }
  | { type: 'CLEAR_QUEUE' }
  | { type: 'SET_SEARCH_RESULTS'; payload: Track[] }
  | { type: 'SET_VIDEO_MODE'; payload: { isVideo: boolean; videoUrl?: string } }
  | { type: 'SET_YOUTUBE_PLAYER'; payload: VideoPlayer | null }
  | { type: 'UPDATE_TIME'; payload: { currentTime: number; duration: number } };

const initialState: PlayerState = {
  currentTrack: null,
  isPlaying: false,
  volume: 75,
  currentTime: 0,
  duration: 0,
  queue: [],
  currentIndex: -1,
  isLoading: false,
  error: null,
  isShuffle: false,
  isRepeat: false,
  isVideo: false,
  videoUrl: null,
  youtubePlayer: null,
};

function playerReducer(state: PlayerState, action: PlayerAction): PlayerState {
  switch (action.type) {
    case 'SET_CURRENT_TRACK':
      if (state.currentTrack?.id === action.payload.id) return state;
      return {
        ...state,
        currentTrack: action.payload,
        currentTime: 0,
        duration: 0,
        error: null,
      };
    case 'PLAY':
      return { ...state, isPlaying: true };
    case 'PAUSE':
      return { ...state, isPlaying: false };
    case 'TOGGLE_PLAY_PAUSE':
      return { ...state, isPlaying: !state.isPlaying };
    case 'SET_VOLUME':
      return { ...state, volume: action.payload };
    case 'SET_CURRENT_TIME':
      return { ...state, currentTime: action.payload };
    case 'SET_DURATION':
      return { ...state, duration: action.payload };
    case 'SET_QUEUE':
      return { ...state, queue: action.payload };
    case 'ADD_TO_QUEUE':
      return { ...state, queue: [...state.queue, action.payload] };
    case 'NEXT_TRACK': {
      if (state.queue.length < 2) return state;
      let nextIndex: number;
      if (state.isShuffle) {
        // For shuffle, pick a random track that's not the current one
        const availableIndices = state.queue
          .map((_, index) => index)
          .filter(index => index !== state.currentIndex);
        nextIndex = availableIndices.length > 0 
          ? availableIndices[Math.floor(Math.random() * availableIndices.length)]
          : 0;
      } else {
        // For normal progression, wrap to beginning if at end
        nextIndex = (state.currentIndex + 1) % state.queue.length;
      }
      
      return {
        ...state,
        currentIndex: nextIndex,
        currentTrack: state.queue[nextIndex] || null,
        currentTime: 0,
        duration: 0,
        isVideo: false,
        videoUrl: null,
        youtubePlayer: null,
      };
    }
    case 'PREVIOUS_TRACK': {
      if (state.queue.length < 2) return state;
      const prevIndex = state.currentIndex - 1 < 0
        ? state.queue.length - 1
        : state.currentIndex - 1;
      return {
        ...state,
        currentIndex: prevIndex,
        currentTrack: state.queue[prevIndex] || null,
        currentTime: 0,
        duration: 0,
        isVideo: false,
        videoUrl: null,
        youtubePlayer: null,
      };
    }
    case 'SET_CURRENT_INDEX':
      if (state.currentTrack?.id === state.queue[action.payload]?.id) {
        return { ...state, currentIndex: action.payload };
      }
      return {
        ...state,
        currentIndex: action.payload,
        currentTrack: state.queue[action.payload] || null,
        currentTime: 0,
        duration: 0,
        isVideo: false,
        videoUrl: null,
        youtubePlayer: null,
      };
    case 'SET_LOADING':
      return { ...state, isLoading: action.payload };
    case 'SET_ERROR':
      return { ...state, error: action.payload, isLoading: false };
    case 'TOGGLE_SHUFFLE':
      return { ...state, isShuffle: !state.isShuffle };
    case 'TOGGLE_REPEAT':
      return { ...state, isRepeat: !state.isRepeat };
    case 'CLEAR_QUEUE':
      return {
        ...state,
        isVideo: false, videoUrl: null, youtubePlayer: null, error: null, isLoading: false,
        queue: [],
        currentIndex: -1,
        currentTrack: null,
        isPlaying: false,
        currentTime: 0,
        duration: 0,
      };
    case 'SET_VIDEO_MODE':
      return {
        ...state,
        isVideo: action.payload.isVideo,
        videoUrl: action.payload.videoUrl,
      };
    case 'UPDATE_TIME':
      return {
        ...state,
        currentTime: action.payload.currentTime,
        duration: action.payload.duration,
      };
    case 'SET_YOUTUBE_PLAYER':
      return {
        ...state,
        youtubePlayer: action.payload,
      };
    default:
      return state;
  }
}

interface PlayerContextType {
  favorites: Track[];
  toggleFavorite: (track: Track) => void;
  state: PlayerState;
  dispatch: React.Dispatch<PlayerAction>;
  audioRef: React.RefObject<HTMLAudioElement>;
  playTrack: (track: Track, queue?: Track[]) => Promise<void>;
  togglePlayPause: () => void;
  nextTrack: () => void;
  previousTrack: () => void;
  setVolume: (volume: number) => void;
  seekTo: (time: number) => void;
  formatTime: (seconds: number) => string;
}

const PlayerContext = createContext<PlayerContextType | undefined>(undefined);

export const usePlayer = () => {
  const context = useContext(PlayerContext);
  if (!context) {
    throw new Error('usePlayer must be used within a PlayerProvider');
  }
  return context;
};

interface PlayerProviderProps {
  children: React.ReactNode;
}

export const PlayerProvider: React.FC<PlayerProviderProps> = ({ children }) => {
  const [state, dispatch] = useReducer(playerReducer, initialState);
  const audioRef = useRef<HTMLAudioElement>(null);
  const wakeLockRef = useRef<WakeLockSentinel | null>(null);
  const isSeekingRef = useRef<boolean>(false);


  // Simplified seeking function
  const performSeek = React.useCallback((time: number) => {
    const audio = audioRef.current;
    if (!audio) return;

    // Handle YouTube video seeking
    if (state.isVideo && state.youtubePlayer) {
      try {
        state.youtubePlayer.seekTo(time, true);
        dispatch({ type: 'SET_CURRENT_TIME', payload: time });
        return;
      } catch (error) {
        console.error('YouTube seek error:', error);
        return;
      }
    }

    // Handle audio seeking with simple approach
    if (audio.duration && time >= 0 && time <= audio.duration) {
      isSeekingRef.current = true;
      
      try {
        audio.currentTime = time;
        dispatch({ type: 'SET_CURRENT_TIME', payload: time });
        
        // Clear seeking flag after brief delay
        setTimeout(() => {
          isSeekingRef.current = false;
        }, 100);
      } catch (error) {
        console.error('Audio seek error:', error);
        isSeekingRef.current = false;
      }
    }
  }, [state.isVideo, state.youtubePlayer]);

  // Background audio support
  const backgroundAudio = useBackgroundAudio({
    isPlaying: state.isPlaying,
    currentTrack: state.currentTrack,
    onPlay: () => dispatch({ type: 'PLAY' }),
    onPause: () => dispatch({ type: 'PAUSE' }),
    onNext: () => {
      if (state.queue.length > 0) {
        dispatch({ type: 'NEXT_TRACK' });
      }
    },
    onPrevious: () => {
      if (state.queue.length > 0) {
        dispatch({ type: 'PREVIOUS_TRACK' });
      }
    }
  });

  // Keep transport actions separate from position updates so the notification
  // controls aren't removed and re-registered on each tick.
  useEffect(() => {
    if (!('mediaSession' in navigator) || !state.currentTrack) return;
    const session = navigator.mediaSession;
    const track = state.currentTrack;
    if ('MediaMetadata' in window) {
      session.metadata = new MediaMetadata({
        title: track.title, artist: track.artist, album: 'TuneCraft',
        artwork: [{ src: track.thumbnail || '/tunecraft-logo.png' }],
      });
    }
    const actions: Partial<Record<MediaSessionAction, MediaSessionActionHandler>> = {
      play: () => dispatch({ type: 'PLAY' }),
      pause: () => dispatch({ type: 'PAUSE' }),
      stop: () => dispatch({ type: 'CLEAR_QUEUE' }),
      previoustrack: () => dispatch({ type: 'PREVIOUS_TRACK' }),
      nexttrack: () => dispatch({ type: 'NEXT_TRACK' }),
      seekto: ({ seekTime }) => { if (seekTime !== undefined) performSeek(seekTime); },
    };
    const supported: MediaSessionAction[] = [];
    for (const action of Object.keys(actions) as MediaSessionAction[]) {
      try {
        session.setActionHandler(action, actions[action]);
        supported.push(action);
      } catch { /* Some browsers support only play and pause. */ }
    }
    return () => {
      supported.forEach(action => session.setActionHandler(action, null));
      session.metadata = null;
      session.playbackState = 'none';
    };
  }, [state.currentTrack, performSeek]);

  useEffect(() => {
    if (!('mediaSession' in navigator) || !state.currentTrack) return;
    const session = navigator.mediaSession;
    session.playbackState = state.isPlaying ? 'playing' : 'paused';
    if (!session.setPositionState) return;
    if (!Number.isFinite(state.duration) || state.duration <= 0) {
      session.setPositionState();
      return;
    }
    session.setPositionState({
      duration: state.duration, playbackRate: 1,
      position: Math.min(Math.max(state.currentTime || 0, 0), state.duration),
    });
  }, [state.isPlaying, state.currentTime, state.duration, state.currentTrack, performSeek]);

  // Handle visibility changes to prevent audio stopping
  useEffect(() => {
    const handleVisibilityChange = () => {
      const audio = audioRef.current;
      if (!audio?.src || !state.isPlaying) return;

      // On mobile browsers, explicitly resume playback when page becomes visible again
      if (!document.hidden && audio.paused && state.isPlaying) {
        const playPromise = audio.play();
        if (playPromise !== undefined) {
          playPromise.catch((error) => {
            console.warn('Failed to resume playback after visibility change:', error);
          });
        }
      }
    };

    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      // Prevent page unload if music is playing (optional - can be removed if too intrusive)
      if (state.isPlaying) {
        e.preventDefault();
        e.returnValue = 'Music is currently playing. Are you sure you want to leave?';
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [state.isPlaying]);

  // Enhanced background playback and wake lock management
  useEffect(() => {
    const requestWakeLock = async () => {
      if ('wakeLock' in navigator && state.isPlaying) {
        try {
          // Release existing wake lock first
          if (wakeLockRef.current) {
            await wakeLockRef.current.release();
          }
          wakeLockRef.current = await navigator.wakeLock.request('screen');
          console.log('Wake lock acquired for background playback');
        } catch (error) {
          console.warn('Failed to acquire wake lock:', error);
        }
      }
    };

    const releaseWakeLock = async () => {
      if (wakeLockRef.current) {
        try {
          await wakeLockRef.current.release();
          wakeLockRef.current = null;
          console.log('Wake lock released');
        } catch (error) {
          console.warn('Error releasing wake lock:', error);
        }
      }
    };

    // Enhanced mobile visibility change handling
    const handleVisibilityChange = () => {
      const audio = audioRef.current;
      
      if (document.hidden && state.isPlaying) {
        // Page is hidden but music should continue
        console.log('Page hidden - ensuring audio continues in background');
        
        // Force Media Session to stay active on mobile
        if ('mediaSession' in navigator) {
          navigator.mediaSession.playbackState = 'playing';
        }
        
        // Prevent audio pause on mobile browsers
        if (audio && !audio.paused) {
          // Keep audio element playing
          audio.setAttribute('data-background-playing', 'true');
        }
        
      } else if (!document.hidden && state.isPlaying) {
        // Page became visible - ensure audio continues
        console.log('Page visible - re-acquiring wake lock');
        requestWakeLock();
        
        // Resume audio if it was paused during background on mobile
        if (audio && audio.paused && audio.getAttribute('data-background-playing') === 'true') {
          console.log('Resuming audio after returning to foreground');
          const playPromise = audio.play();
          if (playPromise !== undefined) {
            playPromise.catch((error) => {
              console.warn('Failed to resume audio on foreground return:', error);
            });
          }
          audio.removeAttribute('data-background-playing');
        }
      }
    };

    if (state.isPlaying) {
      requestWakeLock();
      document.addEventListener('visibilitychange', handleVisibilityChange);
    } else {
      releaseWakeLock();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    }

    return () => {
      releaseWakeLock();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [state.isPlaying]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = state.volume / 100;
    }
    state.youtubePlayer?.setVolume(state.volume);
  }, [state.volume, state.youtubePlayer]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const handleTimeUpdate = () => {
      // Don't update time during seeking to prevent interference
      if (isSeekingRef.current) {
        console.log('Skipping time update during seek');
        return;
      }
      
      const currentTime = audio.currentTime;
      if (Number.isFinite(currentTime)) {
        dispatch({ type: 'SET_CURRENT_TIME', payload: currentTime });
      }
    };

    const handleDurationChange = () => {
      dispatch({ type: 'SET_DURATION', payload: audio.duration });
    };

    const handleLoadStart = () => {
      dispatch({ type: 'SET_LOADING', payload: true });
    };

    const handleCanPlay = () => {
      dispatch({ type: 'SET_LOADING', payload: false });
    };

    const handleError = () => {
      dispatch({ type: 'SET_ERROR', payload: 'Failed to load audio' });
      dispatch({ type: 'PAUSE' });
    };

    const handleEnded = () => {
      // Only handle audio ended events for non-video tracks
      if (state.isVideo) {
        console.log('Ignoring audio ended event for video track');
        return;
      }
      
      console.log('🎵 Audio track ended - Repeat:', state.isRepeat, 'Queue length:', state.queue.length, 'Current index:', state.currentIndex);
      
      if (state.isRepeat) {
        // Repeat current track
        console.log('🔄 Repeating current track');
        if (audioRef.current) {
          audioRef.current.currentTime = 0;
          audioRef.current.play().catch(console.error);
        }
      } else if (state.queue.length > 1 && state.currentIndex < state.queue.length - 1) {
        // Move to next track if there's a next track available
        console.log('⏭️ Auto-advancing to next track');
        dispatch({ type: 'NEXT_TRACK' });
      } else if (state.queue.length > 1 && state.isShuffle) {
        // If shuffle is on and we've reached the end, keep playing random tracks
        console.log('🔀 Shuffling to random track');
        dispatch({ type: 'NEXT_TRACK' });
      } else {
        // Single track or end of queue - stop playback
        console.log('⏹️ End of playback - pausing');
        dispatch({ type: 'PAUSE' });
        if (audioRef.current) {
          audioRef.current.currentTime = 0;
        }
      }
    };

    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('durationchange', handleDurationChange);
    audio.addEventListener('loadstart', handleLoadStart);
    audio.addEventListener('canplay', handleCanPlay);
    audio.addEventListener('error', handleError);
    audio.addEventListener('ended', handleEnded);

    return () => {
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('durationchange', handleDurationChange);
      audio.removeEventListener('loadstart', handleLoadStart);
      audio.removeEventListener('canplay', handleCanPlay);
      audio.removeEventListener('error', handleError);
      audio.removeEventListener('ended', handleEnded);
    };
  }, [state.isRepeat, state.currentIndex, state.queue.length, state.isShuffle, state.isVideo]);

  // Handle play/pause state changes with background audio support
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (state.currentTrack?.source === 'youtube') {
      audio.pause();
      if (state.isPlaying) state.youtubePlayer?.playVideo();
      else state.youtubePlayer?.pauseVideo();
    } else if (state.isPlaying && audio.src && !state.isLoading) {
      audio.play().catch((error) => {
        if (error.name === "AbortError") return;
        dispatch({ type: 'PAUSE' });
        dispatch({ type: 'SET_ERROR', payload: 'Playback failed. Try again.' });
      });
    } else {
      audio.pause();
    }
  }, [state.isPlaying, state.youtubePlayer, state.currentTrack, state.isLoading]);

  useEffect(() => {
    const audio = audioRef.current;
    const track = state.currentTrack;
    if (!audio || !track) return;
    dispatch({ type: 'SET_ERROR', payload: null });
    if (track.source === 'youtube') {
      dispatch({ type: 'SET_VIDEO_MODE', payload: {
        isVideo: true, videoUrl: `https://www.youtube-nocookie.com/embed/${track.id}`
      } });
      return;
    }

    const controller = new AbortController();
    dispatch({ type: 'SET_LOADING', payload: true });
    const base = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';
    fetch(`${base}/tracks/${encodeURIComponent(track.id)}/stream?source=soundcloud`, { signal: controller.signal })
      .then(response => {
        if (!response.ok) throw new Error('Stream unavailable');
        return response.json();
      })
      .then(({ streamUrl }) => {
        if (controller.signal.aborted) return;
        if (!streamUrl) throw new Error('Missing stream');
        audio.src = streamUrl;
        audio.load();
      })
      .catch(() => {
        if (controller.signal.aborted) return;
        dispatch({ type: 'PAUSE' });
        dispatch({ type: 'SET_ERROR', payload: 'Failed to load track' });
      });
    return () => {
      controller.abort();
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
    };
  }, [state.currentTrack]);

  const playTrack = async (track: Track, queue?: Track[]) => {
    if (queue) {
      dispatch({ type: 'SET_QUEUE', payload: queue });
      const trackIndex = queue.findIndex(t => t.id === track.id);
      dispatch({ type: 'SET_CURRENT_INDEX', payload: trackIndex });
    } else {
      dispatch({ type: 'SET_CURRENT_TRACK', payload: track });
    }

    // Start playing
    dispatch({ type: 'PLAY' });
  };

  const togglePlayPause = () => {
    dispatch({ type: 'TOGGLE_PLAY_PAUSE' });
  };

  const nextTrack = () => {
    if (state.queue.length > 0) {
      dispatch({ type: 'NEXT_TRACK' });
    }
  };

  const previousTrack = () => {
    if (state.queue.length > 0) {
      dispatch({ type: 'PREVIOUS_TRACK' });
    }
  };

  const setVolume = (volume: number) => {
    dispatch({ type: 'SET_VOLUME', payload: volume });
  };

  const seekTo = (time: number) => {
    performSeek(time);
  };

  // Cleanup effect for timeouts and references
  useEffect(() => {
    return () => {
      // Release wake lock on unmount
      if (wakeLockRef.current) {
        wakeLockRef.current.release();
      }
    };
  }, []);

  const formatTime = (seconds: number): string => {
    if (isNaN(seconds)) return '0:00';

    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = Math.floor(seconds % 60);
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  const [favorites, setFavorites] = React.useState<Track[]>(() => {
    try {
      const items = JSON.parse(localStorage.getItem("tunecraft.favorites") || "[]");
      return Array.isArray(items) ? items.filter(t => typeof t?.id === "string" && typeof t.title === "string") : [];
    } catch { return []; }
  });

  const toggleFavorite = (track: Track) => {
    const updated = favorites.some(t => t.id === track.id)
      ? favorites.filter(t => t.id !== track.id)
      : [track, ...favorites];
    setFavorites(updated);
    try {
      localStorage.setItem("tunecraft.favorites", JSON.stringify(updated));
    } catch { /* Favorites still work in memory if storage is disabled. */ }
  };

  const contextValue: PlayerContextType = {
    favorites,
    toggleFavorite,
    state,
    dispatch,
    audioRef,
    playTrack,
    togglePlayPause,
    nextTrack,
    previousTrack,
    setVolume,
    seekTo,
    formatTime,
  };

  return (
    <PlayerContext.Provider value={contextValue}>
      {children}
      <audio 
        ref={audioRef} 
        preload="metadata"
        crossOrigin="anonymous"
        playsInline
        autoPlay={false}
        controlsList="nodownload"
        data-webkit-playsinline="true"
        data-x-webkit-airplay="allow"
        data-keepalive="true"
        onSuspend={(e) => {
          // Prevent audio suspension on mobile
          console.log('Audio suspend event - attempting to maintain playback');
          if (state.isPlaying) {
            const audio = e.currentTarget;
            setTimeout(() => {
              if (state.isPlaying && audio.paused) {
                audio.play().catch(err => console.log('Resume after suspend failed:', err));
              }
            }, 100);
          }
        }}
        style={{ position: 'absolute', left: '-9999px', opacity: 0 }}
      />
    </PlayerContext.Provider>
  );
};