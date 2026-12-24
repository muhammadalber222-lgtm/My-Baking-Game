import { Check, Disc3, Music, Palette, RefreshCw, Volume2, VolumeX, X } from 'lucide-react';
import { BAKERY_THEMES, MUSIC_TRACKS, THEME_ORDER } from '../game/themes';
import { BakeryThemeId, MusicTrackId, SaveData } from '../game/types';

interface JukeboxThemeModalProps {
  initialTab: 'songs' | 'themes';
  activeTab: 'songs' | 'themes';
  onTabChange: (tab: 'songs' | 'themes') => void;
  save: SaveData;
  onSelectTrack: (trackId: MusicTrackId) => void;
  onToggleMusicMute: () => void;
  onToggleAutoCycleMusic: () => void;
  onSelectTheme: (themeId: BakeryThemeId) => void;
  onToggleAutoChangeTheme: () => void;
  onClose: () => void;
}

export function JukeboxThemeModal({
  activeTab,
  onTabChange,
  save,
  onSelectTrack,
  onToggleMusicMute,
  onToggleAutoCycleMusic,
  onSelectTheme,
  onToggleAutoChangeTheme,
  onClose,
}: JukeboxThemeModalProps) {
  return (
    <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-[#231712]/60 backdrop-blur-xs p-3.5 sm:p-5">
      <div className="w-full max-w-xl max-h-[86vh] overflow-y-auto bg-[#FFFBF5] border border-[#DFCBB0] rounded-2xl p-5 sm:p-6 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between pb-3.5 border-b border-[#EBDCC8]">
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#2B1D16]">
              Songs &amp; Café Themes
            </h2>
            <p className="text-xs text-[#7D6352] mt-0.5">
              Pick your favorite bakery music &amp; rotating café scenery — 100% offline
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Songs and Themes"
            className="p-2 rounded-lg text-[#624B3D] hover:bg-[#F3E5D3] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Clean Tab Switcher */}
        <div className="mt-4 grid grid-cols-2 gap-2 p-1 bg-[#F3E5D3] rounded-xl">
          <button
            type="button"
            onClick={() => onTabChange('songs')}
            className={`flex items-center justify-center gap-2 py-2.5 px-3 text-xs sm:text-sm font-semibold rounded-lg transition-all cursor-pointer ${
              activeTab === 'songs'
                ? 'bg-[#FFFBF5] text-[#2B1D16] shadow-xs'
                : 'text-[#6E5646] hover:text-[#2B1D16]'
            }`}
          >
            <Music className="w-4 h-4 text-[#D94668]" />
            <span>Song List ({MUSIC_TRACKS.length})</span>
          </button>
          <button
            type="button"
            onClick={() => onTabChange('themes')}
            className={`flex items-center justify-center gap-2 py-2.5 px-3 text-xs sm:text-sm font-semibold rounded-lg transition-all cursor-pointer ${
              activeTab === 'themes'
                ? 'bg-[#FFFBF5] text-[#2B1D16] shadow-xs'
                : 'text-[#6E5646] hover:text-[#2B1D16]'
            }`}
          >
            <Palette className="w-4 h-4 text-[#C97B4B]" />
            <span>Bakery Themes ({THEME_ORDER.length})</span>
          </button>
        </div>

        {/* SONGS TAB */}
        {activeTab === 'songs' && (
          <div className="mt-4 space-y-3">
            {/* Quick Controls Row */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 bg-[#FAF2E6] border border-[#E5D3BC] rounded-xl">
              <button
                type="button"
                onClick={onToggleMusicMute}
                className="flex items-center gap-2 text-xs font-semibold text-[#2B1D16] cursor-pointer"
              >
                {save.musicMuted ? (
                  <VolumeX className="w-4 h-4 text-[#8C6D58]" />
                ) : (
                  <Volume2 className="w-4 h-4 text-[#D94668]" />
                )}
                <span>{save.musicMuted ? 'Music Muted (Tap to Play)' : 'Music Playing'}</span>
              </button>

              <button
                type="button"
                onClick={onToggleAutoCycleMusic}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                  save.musicAutoCycle
                    ? 'bg-[#2B1D16] text-white border-[#2B1D16]'
                    : 'bg-[#FFFBF5] text-[#624B3D] border-[#DFCBB0] hover:bg-[#F5E9D8]'
                }`}
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Auto-Switch Songs: {save.musicAutoCycle ? 'ON' : 'OFF'}</span>
              </button>
            </div>

            {/* 6 Selectable Offline Songs */}
            <div className="space-y-2">
              {MUSIC_TRACKS.map((track, idx) => {
                const isSelected = save.musicTrackId === track.id;
                const isPlaying = isSelected && !save.musicMuted;
                return (
                  <button
                    key={track.id}
                    type="button"
                    onClick={() => onSelectTrack(track.id)}
                    className={`w-full text-left px-4 py-3.5 rounded-xl border transition-all flex items-center justify-between gap-3 cursor-pointer ${
                      isSelected
                        ? 'bg-[#FDF1F4] border-[#D94668] ring-1 ring-[#D94668]/25'
                        : 'bg-[#FAF3E8] border-[#E5D3BC] hover:border-[#C5A480]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                          isSelected ? 'bg-[#D94668] text-white' : 'bg-[#EFE2CE] text-[#7D6352]'
                        }`}
                      >
                        <Disc3 className={`w-4 h-4 ${isPlaying ? 'animate-spin' : ''}`} />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono-num text-xs text-[#8C6D58]">
                            0{idx + 1}
                          </span>
                          <span className="text-sm font-semibold text-[#2B1D16] truncate">
                            {track.title}
                          </span>
                        </div>
                        <p className="text-xs text-[#6E5646] truncate mt-0.5">
                          {track.vibe} · {track.bpm} BPM
                        </p>
                      </div>
                    </div>

                    <div className="shrink-0">
                      {isPlaying ? (
                        <span className="text-xs font-semibold text-[#D94668]">Playing</span>
                      ) : isSelected ? (
                        <span className="text-xs font-semibold text-[#8C6D58]">Paused</span>
                      ) : (
                        <span className="text-xs font-semibold text-[#6E5646]">Play</span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* THEMES TAB */}
        {activeTab === 'themes' && (
          <div className="mt-4 space-y-3">
            {/* Auto-Change Background Toggle */}
            <div className="flex items-center justify-between gap-3 px-4 py-3 bg-[#FAF2E6] border border-[#E5D3BC] rounded-xl">
              <div>
                <div className="text-sm font-semibold text-[#2B1D16]">
                  Auto-Change Background
                </div>
                <p className="text-xs text-[#7D6352]">
                  Automatically rotates through all 5 café themes after each customer order
                </p>
              </div>
              <button
                type="button"
                onClick={onToggleAutoChangeTheme}
                className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  save.autoChangeTheme
                    ? 'bg-[#1F8A5B] text-white hover:bg-[#176E48]'
                    : 'bg-[#E5D8C7] text-[#5C4436] hover:bg-[#D9C7B0]'
                }`}
              >
                {save.autoChangeTheme ? 'Auto ON' : 'Auto OFF'}
              </button>
            </div>

            {/* 5 Theme Cards with Swatches */}
            <div className="space-y-2.5">
              {THEME_ORDER.map((tid) => {
                const theme = BAKERY_THEMES[tid];
                const isSelected = save.themeId === tid;
                return (
                  <button
                    key={tid}
                    type="button"
                    onClick={() => onSelectTheme(tid)}
                    className={`w-full text-left p-3.5 rounded-xl border transition-all flex items-center justify-between gap-3 cursor-pointer ${
                      isSelected
                        ? 'bg-[#FDF1F4] border-[#D94668] ring-1 ring-[#D94668]/25'
                        : 'bg-[#FAF3E8] border-[#E5D3BC] hover:border-[#C5A480]'
                    }`}
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      {/* Multi-tone Theme Color Swatch */}
                      <div className="w-14 h-11 rounded-lg overflow-hidden border border-black/15 shrink-0 grid grid-cols-2 grid-rows-2">
                        <span style={{ backgroundColor: theme.skyTop }} />
                        <span style={{ backgroundColor: theme.awningA }} />
                        <span style={{ backgroundColor: theme.wallTop }} />
                        <span style={{ backgroundColor: theme.counterMid }} />
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-[#2B1D16] truncate">
                          {theme.name}
                        </div>
                        <p className="text-xs text-[#6E5646] truncate mt-0.5">
                          {theme.tagline}
                        </p>
                      </div>
                    </div>

                    <div className="shrink-0">
                      {isSelected ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#D94668]">
                          <Check className="w-4 h-4" />
                          Active
                        </span>
                      ) : (
                        <span className="text-xs font-semibold text-[#6E5646]">Select</span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
