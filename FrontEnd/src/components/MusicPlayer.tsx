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
      ) : (
        <>
          <img src={track.thumbnail || "/placeholder.svg"} alt="" className="hidden lg:block w-full aspect-square rounded-2xl object-cover" />
          {state.error && <p role="alert">{state.error}</p>}
        </>
      )}
      <div className="flex items-center gap-2 mt-2 lg:mt-5">
        <div className="min-w-0 flex-1 lg:text-center" aria-live="polite">
          <h4 className="font-bold truncate lg:text-xl" title={track.title}>{track.title}</h4>
          <p className="text-muted-foreground text-sm truncate" title={track.artist}>{track.artist}</p>
        </div>
        <Favorite track={track} />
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
    </motion.aside>
  );
}
