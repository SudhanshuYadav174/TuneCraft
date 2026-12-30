import { useEffect, useRef, useState } from "react";
import { usePlayer, type VideoPlayer } from "@/contexts/PlayerContext";

type PlayerEvent = { target: VideoPlayer; data: number };
interface YouTubeAPI {
  Player: new (element: HTMLElement, config: {
    videoId: string;
    host: string;
    height: string;
    width: string;
    playerVars: { origin: string; playsinline: number; rel: number };
    events: Record<string, (event: PlayerEvent) => void>;
  }) => VideoPlayer;
  PlayerState: { BUFFERING: number; PLAYING: number; PAUSED: number; ENDED: number };
}

declare global {
  interface Window {
    YT?: YouTubeAPI;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let pending: Promise<YouTubeAPI> | undefined;
function loadYouTube() {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (!pending) {
    pending = new Promise<YouTubeAPI>((resolve, reject) => {
      const tag = document.createElement("script");
      const fail = () => {
        window.clearTimeout(timer);
        tag.remove();
        delete window.onYouTubeIframeAPIReady;
        pending = undefined;
        reject(new Error("YouTube unavailable"));
      };
      const timer = window.setTimeout(fail, 20000);
      window.onYouTubeIframeAPIReady = () => {
        if (!window.YT?.Player) return fail();
        window.clearTimeout(timer);
        resolve(window.YT);
      };
      tag.onerror = fail;
      tag.src = "https://www.youtube.com/iframe_api";
      document.head.appendChild(tag);
    });
  }
  return pending;
}

export function YouTubePlayer({ id }: { id: string }) {
  const { state, dispatch } = usePlayer();
  const container = useRef<HTMLDivElement>(null);
  const [attempt, setAttempt] = useState(0);
  const [stalled, setStalled] = useState(false);
  const latest = useRef(state);
  useEffect(() => { latest.current = state; }, [state]);

  useEffect(() => {
    let disposed = false;
    setStalled(false);
    let buffering: number | undefined;
    let player: VideoPlayer | undefined;
    dispatch({ type: "SET_LOADING", payload: true });
    const fail = () => {
      if (disposed) return;
      window.clearTimeout(buffering);
      dispatch({ type: "PAUSE" });
      dispatch({ type: "SET_ERROR", payload: "YouTube couldn’t play this track." });
    };
    const timeout = window.setTimeout(fail, 30000);
    loadYouTube().then((api) => {
      if (disposed || !container.current) return;
      const slot = document.createElement("div");
      container.current.replaceChildren(slot);
      player = new api.Player(slot, {
        videoId: id,
        host: "https://www.youtube-nocookie.com",
        height: "100%", width: "100%",
        playerVars: { origin: window.location.origin, playsinline: 1, rel: 0 },
        events: {
          onReady: ({ target }) => {
            if (disposed) return;
            window.clearTimeout(timeout);
            dispatch({ type: "SET_YOUTUBE_PLAYER", payload: target });
            dispatch({ type: "SET_ERROR", payload: null });
          },
          onStateChange: ({ data, target }) => {
            if (disposed) return;
            window.clearTimeout(buffering);
            setStalled(false);
            if (data === api.PlayerState.BUFFERING) {
              buffering = window.setTimeout(() => setStalled(true), 15000);
            } else if (data === api.PlayerState.PLAYING) {
              dispatch({ type: "SET_ERROR", payload: null });
              dispatch({ type: "PLAY" });
            } else if (data === api.PlayerState.PAUSED) {
              dispatch({ type: "PAUSE" });
            } else if (data === api.PlayerState.ENDED) {
              if (latest.current.isRepeat) {
                target.seekTo(0, true);
                target.playVideo();
              } else if (latest.current.queue.length > 1) {
                dispatch({ type: "NEXT_TRACK" });
              } else {
                dispatch({ type: "PAUSE" });
              }
            }
          },
          onAutoplayBlocked: () => {
            if (!disposed) dispatch({ type: "PAUSE" });
          },
          onError: fail,
        },
      });
    }).catch(fail);

    return () => {
      disposed = true;
      window.clearTimeout(buffering);
      window.clearTimeout(timeout);
      player?.destroy();
      dispatch({ type: "SET_YOUTUBE_PLAYER", payload: null });
    };
  }, [id, attempt, dispatch]);

  return <>
    <div ref={container} className="h-[200px] w-full overflow-hidden rounded-xl bg-black" />
    {(state.error || stalled) && <div role="alert" className="mt-2 text-sm text-center">
      {state.error || "Still buffering."}{" "}
      <button className="underline" onClick={() => {
        dispatch({ type: "SET_ERROR", payload: null });
        dispatch({ type: "SET_YOUTUBE_PLAYER", payload: null });
        dispatch({ type: "PLAY" });
        setAttempt(n => n + 1);
      }}>Retry</button>
      {" · "}<a className="underline" href={`https://www.youtube.com/watch?v=${encodeURIComponent(id)}`} target="_blank" rel="noopener noreferrer">Open on YouTube</a>
    </div>}
  </>;
}
