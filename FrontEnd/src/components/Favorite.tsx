import { Heart } from "lucide-react";
import { usePlayer } from "@/contexts/PlayerContext";
import type { Track } from "@/services/api";

export function Favorite({ track }: { track: Track }) {
  const { favorites, toggleFavorite } = usePlayer();
  const saved = favorites.some(item => item.id === track.id);
  return (
    <button type="button" aria-label={`${saved ? "Remove from" : "Add to"} favorites: ${track.title}`}
      aria-pressed={saved} onClick={event => {
        event.stopPropagation();
        toggleFavorite(track);
      }}
      className={`p-2 hover:text-pink-400 ${saved ? "text-pink-400" : "text-muted-foreground"}`}>
      <Heart size={17} fill={saved ? "currentColor" : "none"} />
    </button>
  );
}
