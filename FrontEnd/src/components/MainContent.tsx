import { motion } from "framer-motion";
import { Search, Download, Play, Music } from "lucide-react";
import { Favorite } from "./Favorite";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { BoxReveal } from "@/components/ui/box-reveal";
import { WordRotate } from "@/components/ui/word-rotate";
import { SparklesText } from "@/components/ui/sparkles-text";

import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { apiService, Track } from "@/services/api";
import { usePlayer } from "@/contexts/PlayerContext";

function AppDownload({ mobile = false }: { mobile?: boolean }) {
  return (
    <a
      href="https://drive.google.com/file/d/11RC9tHyFwf-9GGz5cbyLH-64asfzsYK0/view?usp=drive_link"
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Download App for Android (APK via Google Drive, opens in a new tab)"
      className={`${mobile ? "inline-flex lg:hidden bg-black/50" : "hidden lg:inline-flex bg-music-accent/10"} shrink-0 items-center gap-2 rounded-full border border-purple-300/50 px-4 py-2.5 text-sm font-semibold text-white hover:bg-purple-700 focus-visible:ring-2 focus-visible:ring-purple-300 transition-colors`}
    >
      <Download aria-hidden="true" className="size-4 text-purple-200" />
      Download App
      <span className="border-l border-white/30 pl-2 text-xs font-medium text-purple-200">Android</span>
    </a>
  );
}

interface MainContentProps {
  className?: string;
  currentView?: string;
  searchQuery?: string;
  onSearchChange?: (query: string) => void;
}

export default function MainContent({ 
  className, 
  currentView = "Explore", 
  searchQuery: externalSearchQuery = "",
  onSearchChange: externalOnSearchChange
}: MainContentProps) {
  const [internalSearchQuery, setInternalSearchQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const { playTrack, favorites, state } = usePlayer();
  const savedView = currentView === "Favorites";

  // Use external search query if provided, otherwise use internal
  const searchQuery = externalSearchQuery || internalSearchQuery;
  const setSearchQuery = externalOnSearchChange || setInternalSearchQuery;

  // Debounce search query
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchQuery.trim());
    }, 500);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  const query = searchQuery.trim();
  const searching = query.length >= 2;

  // Fetch content based on current view
  const getTrendingQuery = () => {
    switch (currentView) {
      case "Genres":
        return "pop rock hip hop electronic jazz";
      case "Albums":
        return "album full album complete";
      case "Radio":
        return "live radio mix playlist";
      default:
        return "";
    }
  };

  // Fetch trending tracks or genre-specific content
  const { data: trendingData, isLoading: trendingLoading, isError: trendingError, refetch: retryTrending } = useQuery({
    queryKey: ['trending-tracks', currentView],
    enabled: !savedView && !searching,
    queryFn: async () => {
      const query = getTrendingQuery();
      if (query) {
        const searchResult = await apiService.searchTracks(query, 'youtube', 1, 20);
        return { tracks: searchResult.tracks };
      }
      const trendingResult = await apiService.getTrendingTracks('youtube', 20);
      return { tracks: trendingResult.tracks };
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  // Search tracks when user types
  const { data: searchData, isLoading: searchLoading, isError: searchError, refetch: retrySearch } = useQuery({
    queryKey: ['search-tracks', debouncedQuery],
    queryFn: () => apiService.searchTracks(debouncedQuery, 'youtube', 1, 20),
    enabled: searching && query === debouncedQuery,
    staleTime: 2 * 60 * 1000, // 2 minutes
  });

  const displayTracks = searching ? searchData?.tracks ?? [] : savedView ? favorites : trendingData?.tracks ?? [];
  const isLoading = searching ? query !== debouncedQuery || searchLoading : !savedView && trendingLoading;
  const failed = searching ? searchError : !savedView && trendingError;
  const handlePlayTrack = (track: Track) => playTrack(track, displayTracks);

  const formatDuration = (duration: Track["duration"]) => {
    const match = typeof duration === "string" && duration.match(/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/);
    const total = match
      ? Number(match[1] || 0) * 3600 + Number(match[2] || 0) * 60 + Number(match[3] || 0)
      : Number(duration);
    if (!Number.isFinite(total) || total <= 0) return null;
    const hours = Math.floor(total / 3600);
    const minutes = Math.floor(total / 60) % 60;
    return [ ...(hours ? [hours] : []), minutes, Math.floor(total % 60)]
      .map((n, i) => String(n).padStart(i ? 2 : 1, "0")).join(":");
  };

  return (
    <div className={`flex-1 min-w-0 lg:ml-64 lg:mr-80 p-4 lg:p-6 pt-20 lg:pt-6 min-h-screen bg-music-bg ${state.currentTrack ? "pb-[60dvh] lg:pb-6" : ""}`}>
        {/* Header - Desktop Only */}
        <motion.header
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="hidden lg:flex items-center justify-between mb-8"
        >
          <div className="flex items-center gap-4 flex-1 min-w-0 mr-3 max-w-md">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
              <Input
                placeholder="Search for songs, artists..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 bg-music-card border-border/20 focus:border-music-accent"
              />
            </div>
          </div>

          <AppDownload />
        </motion.header>

      {/* Hero Section */}
      <motion.section
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, delay: 0.2 }}
        className="relative mb-8 lg:mb-12 rounded-2xl lg:rounded-3xl overflow-hidden music-card p-0 group bg-gradient-to-r from-music-primary to-music-accent min-h-[400px] lg:min-h-[500px]"
      >
        <div className="absolute inset-0">
          <video
            src="/hero-video.mp4"
            autoPlay
            loop
            muted
            playsInline
            preload="auto"
            className="w-full h-full object-cover"
            onError={(e) => {
              console.error('Hero video failed to load:', e);
              // Fallback to a solid color background if video fails
              e.currentTarget.style.display = 'none';
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/60 to-transparent"></div>
        </div>

        <div className="relative z-10 p-5 sm:p-8 2xl:p-12 flex items-center min-h-[400px] lg:min-h-[500px]">
          <div className="max-w-4xl w-full">
            <BoxReveal boxColor="transparent" duration={0.5} delay={0.2}>
              <p className="text-music-accent font-semibold mb-2 text-sm lg:text-base">🎵 Ad-Free Music Streaming</p>
            </BoxReveal>
            
            <BoxReveal boxColor="transparent" duration={0.5} delay={0.4}>
              <h1 className="text-3xl sm:text-4xl xl:text-5xl 2xl:text-6xl font-bold text-white mb-4">
                <SparklesText 
                  sparklesCount={10}
                  colors={{
                    first: "#A07CFE",
                    second: "#FE8FB5"
                  }}
                >
                  Music Without
                </SparklesText>
              </h1>
            </BoxReveal>
            
            <BoxReveal boxColor="transparent" duration={0.5} delay={0.6}>
              <h1 className="text-3xl sm:text-4xl xl:text-5xl 2xl:text-6xl font-bold text-white mb-6 relative">
                <div className="relative inline-block">
                  {/* Sparkles background - invisible text but visible sparkles */}
                  <div className="absolute inset-0 opacity-0 pointer-events-none">
                    <SparklesText 
                      sparklesCount={8}
                      colors={{ first: "#A07CFE", second: "#FE8FB5" }}
                    >
                      Interruptions
                    </SparklesText>
                  </div>
                  {/* Visible rotating text */}
                  <WordRotate 
                    words={["Interruptions", "Limits", "Ads", "Barriers"]} 
                    duration={3000}
                    className="inline-block relative z-10"
                  />
                </div>
              </h1>
            </BoxReveal>
            
            <BoxReveal boxColor="transparent" duration={0.5} delay={0.8}>
              <p className="text-white/90 mb-6 lg:mb-8 text-sm lg:text-base">Your music sanctuary - where every song flows uninterrupted</p>
            </BoxReveal>

            <BoxReveal boxColor="transparent" duration={0.5} delay={1.0}>
              <div className="flex flex-wrap items-center gap-3">
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => {
                    setSearchQuery("trending music");
                    document.getElementById("tracks")?.scrollIntoView({ block: "start" });
                  }}
                  className="bg-music-accent hover:bg-music-accent-hover text-white px-6 lg:px-8 py-2.5 lg:py-3 rounded-full font-semibold text-sm lg:text-base transition-all duration-300"
                >
                  <SparklesText 
                    sparklesCount={6}
                    colors={{
                      first: "#A07CFE",
                      second: "#FE8FB5"
                    }}
                  >
                    Start Streaming
                  </SparklesText>
                </motion.button>
                <AppDownload mobile />
              </div>
            </BoxReveal>
          </div>
        </div>
      </motion.section>

      {/* Current Section Title */}
      <section id="tracks" className="scroll-mt-36 lg:scroll-mt-4 mb-8 lg:mb-12">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6 }}
          className="flex items-center justify-between mb-4 lg:mb-6"
        >
          <h2 className="text-xl lg:text-2xl font-bold text-foreground min-w-0 break-words">
            {searching
              ? `Search Results for "${searchQuery}"` 
              : savedView ? "Favorites" : currentView === "Explore"
                ? "Trending Music"
                : currentView === "Genres"
                  ? "Popular Genres"
                  : currentView === "Albums"
                    ? "Featured Albums"
                    : currentView === "Radio"
                      ? "Radio & Playlists"
                      : "Trending Music"
            }
          </h2>
          {searchQuery && (
            <Button
              variant="ghost"
              onClick={() => setSearchQuery("")}
              className="text-music-accent hover:text-music-accent-hover text-sm"
            >
              Clear Search
            </Button>
          )}
        </motion.div>

        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {[...Array(8)].map((_, index) => (
              <div key={index} className="bg-music-card rounded-xl p-4 animate-pulse">
                <div className="aspect-square bg-gray-300 rounded-lg mb-3"></div>
                <div className="h-4 bg-gray-300 rounded mb-2"></div>
                <div className="h-3 bg-gray-300 rounded w-2/3"></div>
              </div>
            ))}
          </div>
        ) : failed ? (
          <div role="alert" className="text-center py-10">
            <p className="mb-4">Couldn’t load music. Check your connection and try again.</p>
            <Button onClick={() => searching ? retrySearch() : retryTrending()}>Try again</Button>
          </div>
        ) : displayTracks.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {displayTracks.map((track, index) => (
              <motion.div
                key={track.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.7 + index * 0.05 }}
                whileHover={{ y: -8 }}
                className="relative group cursor-pointer bg-music-card rounded-xl p-4 hover:bg-music-card/80 transition-all duration-300"

              >
                <button aria-label={`Play ${track.title}`} onClick={() => handlePlayTrack(track)}
                  className="absolute inset-0 z-10 rounded-xl focus-visible:ring-2 focus-visible:ring-music-accent" />
                <div className="relative mb-3">
                  <img
                    src={track.thumbnail || "/placeholder.svg"}
                    alt={track.title}
                    className="w-full aspect-square rounded-lg object-cover shadow-music-card p-0 group-hover:shadow-music-hover transition-all duration-300"
                    onError={(e) => {
                      const target = e.currentTarget;
                      if (!target.src.endsWith("/placeholder.svg")) target.src = "/placeholder.svg";
                    }}
                  />
                  <motion.div
                    className="opacity-0 group-hover:opacity-100 transition-opacity absolute inset-0 bg-black/40 rounded-lg flex items-center justify-center"
                  >
                    <Play className="w-8 h-8 text-white" />
                  </motion.div>
                  {formatDuration(track.duration) && <div className="absolute top-2 right-2">
                    <div className="bg-black/70 text-white text-xs px-2 py-1 rounded">
                      {formatDuration(track.duration)}
                    </div>
                  </div>}
                </div>
                <h3 className="font-semibold text-foreground truncate text-sm mb-1" title={track.title}>
                  {track.title}
                </h3>
                <p className="text-xs text-muted-foreground truncate" title={track.artist}>
                  {track.artist}
                </p>
                <div className="flex items-center justify-between mt-2">
                  <div className="flex items-center gap-1 text-xs text-muted-foreground">
                    <Music className="w-3 h-3" />
                    <span className="capitalize">{track.source}</span>
                  </div>
                  <div className="relative z-20"><Favorite track={track} /></div>
                </div>
              </motion.div>
            ))}
          </div>
        ) : (
          <div className="text-center py-12">
            <Music className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
            <p className="text-muted-foreground text-lg">
              {searchQuery ? "No tracks found. Try a different search term." : savedView ? "Tap a heart to save a song in this browser." : "No trending tracks available"}
            </p>
          </div>
        )}
      </section>
      </div>
  );
}

export { MainContent };