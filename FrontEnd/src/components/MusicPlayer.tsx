import { motion } from "framer-motion";
import {
  Play, Pause, SkipBack, SkipForward, Volume2, Repeat, Shuffle, X, VolumeX, Music,
} from "lucide-react";
import { useEffect, useRef } from "react";
import { Slider } from "@/components/ui/slider";
import { usePlayer } from "@/contexts/PlayerContext";
import { YouTubePlayer } from "./YouTubePlayer";
import { Favorite } from "./Favorite";

export function MusicPlayer() {
  const { state, togglePlayPause, nextTrack, previousTrack, setVolume, seekTo, formatTime, dispatch } = usePlayer();
  const { currentTrack: track, youtubePlayer, isPlaying, isRepeat, isShuffle, volume, duration, currentTime } = state;
  const lastVolume = useRef(75);

  useEffect(() => {
    if (!youtubePlayer || !isPlaying) return;
    const interval = window.setInterval(() => {
      dispatch({ type: "UPDATE_TIME", payload: {
        currentTime: youtubePlayer.getCurrentTime() || 0,
        duration: youtubePlayer.getDuration() || 0,
      } });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [youtubePlayer, isPlaying, dispatch]);

  const panel = "fixed bottom-0 z-30 w-full bg-music-player/95 backdrop-blur-xl border-border/20 border-t lg:border-l lg:border-t-0 lg:top-0 lg:right-0 lg:w-80 lg:h-dvh";
  if (!track) return (
    <aside className={`${panel} hidden lg:flex flex-col items-center justify-center p-6 text-muted-foreground`}>
      <Music className="w-16 h-16 mb-4" />
      <p className="text-center">Select a song to start playing</p>
    </aside>
  );

  const toggleMute = () => {
    if (volume) lastVolume.current = volume;
    setVolume(volume ? 0 : lastVolume.current);
  };
  const control = "p-1.5 hover:text-music-accent transition-colors disabled:opacity-40";
  return (
    <motion.aside aria-label="Music player" initial={{ opacity: 0 }} animate={{ opacity: 1 }}
      className={`${panel} max-h-[60dvh] lg:max-h-none overflow-y-auto p-3 lg:p-6 custom-scrollbar`}>
      <div className="hidden lg:flex items-center justify-between mb-5">
        <h3 className="font-semibold text-lg">Now Playing</h3>
        <button aria-label="Close player" onClick={() => dispatch({ type: "CLEAR_QUEUE" })} className={control}><X size={18} /></button>
      </div>
      {track.source === "youtube" ? (
        <YouTubePlayer key={track.id} id={track.id} />
      ) : state.error && <p role="alert">{state.error}</p>}
      <div className="flex items-center gap-2 lg:flex-col lg:gap-4">
        <motion.div
          aria-label="Album artwork" className="w-12 shrink-0 lg:w-full aspect-square rounded-2xl shadow-music-card object-cover overflow-hidden relative"
          whileHover={{ scale: 1.02 }}
          transition={{
            duration: 0.3,
            background: {
              duration: 3,
              repeat: state.isPlaying ? Infinity : 0,
              ease: "linear"
            }
          }}
          animate={{
            background: state.isPlaying
              ? [
                "linear-gradient(45deg, rgba(34,197,94,0.3), rgba(59,130,246,0.3))",
                "linear-gradient(135deg, rgba(59,130,246,0.3), rgba(168,85,247,0.3))",
                "linear-gradient(225deg, rgba(168,85,247,0.3), rgba(239,68,68,0.3))",
                "linear-gradient(315deg, rgba(239,68,68,0.3), rgba(34,197,94,0.3))"
              ]
              : ["linear-gradient(45deg, rgba(34,197,94,0.3), rgba(59,130,246,0.3))"]
          }}
          style={{
            backgroundSize: "200% 200%",
          }}
        >
          {/* Album Art Background */}
          <img
            src={track.thumbnail || "/placeholder.svg"}
            alt={track.title}
            className="w-full h-full object-cover opacity-70"
            onError={(e) => {
              const target = e.target as HTMLImageElement;
              if (!target.src.endsWith("/placeholder.svg")) target.src = "/placeholder.svg";
            }}
          />

          {/* Animated Music Bars Overlay */}
          {state.isPlaying && (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="flex items-end gap-1 bg-black/40 backdrop-blur-sm rounded-lg p-4 scale-50 lg:scale-100">
                {[...Array(7)].map((_, i) => (
                  <motion.div
                    key={i}
                    className="w-1.5 bg-gradient-to-t from-music-accent to-purple-300 rounded-full"
                    animate={{
                      height: state.isPlaying ? [6, 28, 12, 32, 16, 24, 8] : [6],
                    }}
                    transition={{
                      duration: 0.4 + i * 0.1,
                      repeat: state.isPlaying ? Infinity : 0,
                      repeatType: "reverse",
                      ease: "easeInOut",
                      delay: i * 0.1,
                    }}
                    style={{ height: 6 }}
                  />
                ))}
              </div>

              {/* Rotating music note */}
              <motion.div
                className="hidden lg:block absolute top-4 right-4 text-white/80"
                animate={{
                  rotate: state.isPlaying ? [0, 360] : 0,
                }}
                transition={{
                  duration: 4,
                  repeat: state.isPlaying ? Infinity : 0,
                  ease: "linear",
                }}
              >
                <Music className="w-6 h-6" />
              </motion.div>
            </div>
          )}

          {/* Pulse Effect for Music */}
          {state.isPlaying && (
            <motion.div
              className="absolute inset-0 rounded-2xl border-2 border-music-accent"
              animate={{
                scale: [1, 1.05, 1],
                opacity: [0.5, 0.8, 0.5],
              }}
              transition={{
                duration: 2,
                repeat: Infinity,
                ease: "easeInOut",
              }}
            />
          )}
        </motion.div>
        <div className="min-w-0 flex-1 lg:w-full lg:text-center" aria-live="polite">
          <h4 className="font-bold truncate lg:text-xl" title={track.title}>{track.title}</h4>
          <p className="text-muted-foreground text-sm truncate" title={track.artist}>{track.artist}</p>
        </div>
        <div className="lg:hidden"><Favorite track={track} /></div>
        <button aria-label="Close player" onClick={() => dispatch({ type: "CLEAR_QUEUE" })} className={`${control} lg:hidden`}><X size={18} /></button>
      </div>
      <div className="mt-3 lg:mt-6">
        <Slider aria-label="Playback position" value={[currentTime]} max={duration || 1} step={0.1}
          disabled={!duration} onValueChange={([time]) => seekTo(time)} />
        <div className="flex justify-between text-xs text-muted-foreground mt-1.5">
          <span>{formatTime(currentTime)}</span><span>{formatTime(duration)}</span>
        </div>
      </div>
      <div className="flex items-center justify-between mt-1 lg:mt-5">
        <button aria-label="Shuffle" aria-pressed={isShuffle} onClick={() => dispatch({ type: "TOGGLE_SHUFFLE" })}
          className={`${control} ${isShuffle ? "text-music-accent" : "text-muted-foreground"}`}><Shuffle size={19} /></button>
        <button aria-label="Previous track" onClick={previousTrack} disabled={state.queue.length < 2} className={control}><SkipBack /></button>
        <button aria-label={isPlaying ? "Pause" : "Play"} onClick={togglePlayPause}
          className="rounded-full bg-music-accent hover:bg-music-accent-hover text-white p-3">
          {isPlaying ? <Pause size={20} /> : <Play size={20} />}
        </button>
        <button aria-label="Next track" onClick={nextTrack} disabled={state.queue.length < 2} className={control}><SkipForward /></button>
        <button aria-label="Repeat" aria-pressed={isRepeat} onClick={() => dispatch({ type: "TOGGLE_REPEAT" })}
          className={`${control} ${isRepeat ? "text-music-accent" : "text-muted-foreground"}`}><Repeat size={19} /></button>
      </div>
      <div className="hidden lg:flex items-center gap-3 mt-6">
        <button aria-label={volume ? "Mute" : "Unmute"} className={control} onClick={toggleMute}>
          {volume ? <Volume2 size={20} /> : <VolumeX size={20} />}
        </button>
        <Slider aria-label="Volume" value={[volume]} onValueChange={([v]) => setVolume(v)} max={100} />
      </div>
      <div className="hidden lg:flex items-center justify-between mt-5">
        <Favorite track={track} />
        <span className="text-xs text-muted-foreground">{state.error ? "Unavailable" : state.isLoading ? "Loading…" : isPlaying ? "Playing" : "Paused"}</span>
      </div>
    </motion.aside>
  );
}
