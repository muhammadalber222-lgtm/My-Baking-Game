import {
  Check,
  Disc3,
  Gift,
  Globe,
  Music,
  Palette,
  RefreshCw,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { BAKERY_THEMES, MUSIC_TRACKS, THEME_ORDER } from '../game/themes';
import {
  BakeryThemeId,
  FestivalId,
  MusicTrackId,
  SaveData,
  WallpaperId,
} from '../game/types';
import {
  FESTIVALS,
  FESTIVAL_ORDER,
  WALLPAPERS,
  WALLPAPER_ORDER,
} from '../game/worlds';

interface JukeboxThemeModalProps {
  initialTab: 'songs' | 'festivals' | 'themes';
  activeTab: 'songs' | 'festivals' | 'themes';
  onTabChange: (tab: 'songs' | 'festivals' | 'themes') => void;
  save: SaveData;
  onSelectTrack: (trackId: MusicTrackId) => void;
  onToggleMusicMute: () => void;
  onToggleAutoCycleMusic: () => void;
  onSelectTheme: (themeId: BakeryThemeId) => void;
  onToggleAutoChangeTheme: () => void;
  onSelectFestival: (festivalId: FestivalId) => void;
  onSelectWallpaper: (wallpaperId: WallpaperId) => void;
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
  onSelectFestival,
  onSelectWallpaper,
  onClose,
}: JukeboxThemeModalProps) {
  return (
    <div className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#160D08]/84 backdrop-blur-[4px] p-3 sm:p-5 safe-area-pad">
      <div className="w-full max-w-xl max-h-[88vh] overflow-y-auto bg-[#FFFBF5] border border-[#DFCBB0] rounded-2xl p-4 sm:p-6 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between pb-3.5 border-b border-[#EBDCC8]">
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#2B1D16]">
              Music, Festivals &amp; Wallpapers
            </h2>
            <p className="text-xs text-[#7D6352] mt-0.5">
              Customize global festivals, holiday offers, wallpapers &amp; offline songs
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Customization Modal"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-[#624B3D] hover:bg-[#F3E5D3] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Clean 3-Tab Switcher */}
        <div className="mt-4 grid grid-cols-3 gap-1.5 p-1 bg-[#F3E5D3] rounded-xl">
          <button
            type="button"
            onClick={() => onTabChange('festivals')}
            className={`min-h-[42px] flex items-center justify-center gap-1.5 py-2 px-2 text-xs sm:text-sm font-semibold rounded-lg transition-all cursor-pointer ${
              activeTab === 'festivals'
                ? 'bg-[#FFFBF5] text-[#2B1D16] shadow-xs'
                : 'text-[#6E5646] hover:text-[#2B1D16]'
            }`}
          >
            <Gift className="w-4 h-4 text-[#C81E3A] shrink-0" />
            <span className="truncate">Festivals</span>
          </button>
          <button
            type="button"
            onClick={() => onTabChange('themes')}
            className={`min-h-[42px] flex items-center justify-center gap-1.5 py-2 px-2 text-xs sm:text-sm font-semibold rounded-lg transition-all cursor-pointer ${
              activeTab === 'themes'
                ? 'bg-[#FFFBF5] text-[#2B1D16] shadow-xs'
                : 'text-[#6E5646] hover:text-[#2B1D16]'
            }`}
          >
            <Palette className="w-4 h-4 text-[#C97B4B] shrink-0" />
            <span className="truncate">Wallpapers</span>
          </button>
          <button
            type="button"
            onClick={() => onTabChange('songs')}
            className={`min-h-[42px] flex items-center justify-center gap-1.5 py-2 px-2 text-xs sm:text-sm font-semibold rounded-lg transition-all cursor-pointer ${
              activeTab === 'songs'
                ? 'bg-[#FFFBF5] text-[#2B1D16] shadow-xs'
                : 'text-[#6E5646] hover:text-[#2B1D16]'
            }`}
          >
            <Music className="w-4 h-4 text-[#D94668] shrink-0" />
            <span className="truncate">Songs ({MUSIC_TRACKS.length})</span>
          </button>
        </div>

        {/* GLOBAL FESTIVALS & SPECIAL OFFERS TAB */}
        {activeTab === 'festivals' && (
          <div className="mt-4 space-y-2.5">
            <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-[#FFF4E5] border border-[#EBC794] text-xs text-[#6E3C12]">
              <Globe className="w-4 h-4 text-[#C81E3A] shrink-0" />
              <span>
                Celebrate world festivals anytime! Each festival adds live décor &amp; active coin/shop offers.
              </span>
            </div>

            {FESTIVAL_ORDER.map((fid) => {
              const fest = FESTIVALS[fid];
              const isSelected = save.festivalId === fid;
              return (
                <button
                  key={fid}
                  type="button"
                  onClick={() => onSelectFestival(fid)}
                  className={`w-full text-left p-3.5 rounded-xl border transition-all flex items-start justify-between gap-3 cursor-pointer ${
                    isSelected
                      ? 'bg-[#FDF1F4] border-[#D94668] ring-1 ring-[#D94668]/25'
                      : 'bg-[#FAF3E8] border-[#E5D3BC] hover:border-[#C5A480]'
                  }`}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div
                      className="w-11 h-11 rounded-xl shrink-0 border border-black/10 flex flex-col overflow-hidden"
                      aria-hidden="true"
                    >
                      <span className="flex-1" style={{ backgroundColor: fest.accentColor }} />
                      <span className="flex-1" style={{ backgroundColor: fest.secondaryColor }} />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span className="text-sm font-bold text-[#2B1D16]">{fest.name}</span>
                        <span className="text-[11px] font-medium text-[#8C6D58]">
                          · {fest.region}
                        </span>
                      </div>
                      <p className="text-xs text-[#6E5646] mt-0.5 leading-snug">{fest.tagline}</p>
                      <div
                        className={`mt-1.5 inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-md ${
                          fest.coinBonusPct > 0
                            ? 'bg-[#ECFDF5] text-[#15803D]'
                            : 'bg-[#F0E4D4] text-[#7D6352]'
                        }`}
                      >
                        <Gift className="w-3 h-3" />
                        <span>{fest.offerTitle}</span>
                      </div>
                    </div>
                  </div>
                  <div className="shrink-0 pt-1">
                    {isSelected ? (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-[#D94668]">
                        <Check className="w-4 h-4" />
                        Active
                      </span>
                    ) : (
                      <span className="text-xs font-semibold text-[#6E5646]">Apply</span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* WALLPAPERS & BAKERY LIGHTING THEMES TAB */}
        {activeTab === 'themes' && (
          <div className="mt-4 space-y-4">
            {/* 8 Selectable Wallpapers */}
            <div>
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#7D6352] mb-2">
                Interior Wallpapers ({WALLPAPER_ORDER.length})
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {WALLPAPER_ORDER.map((wid) => {
                  const wp = WALLPAPERS[wid];
                  const isSelected = save.wallpaperId === wid;
                  return (
                    <button
                      key={wid}
                      type="button"
                      onClick={() => onSelectWallpaper(wid)}
                      className={`text-left p-2.5 rounded-xl border transition-all flex items-center justify-between gap-2.5 cursor-pointer ${
                        isSelected
                          ? 'bg-[#FDF1F4] border-[#D94668] ring-1 ring-[#D94668]/25'
                          : 'bg-[#FAF3E8] border-[#E5D3BC] hover:border-[#C5A480]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className="w-10 h-10 rounded-lg border border-black/15 shrink-0 relative overflow-hidden"
                          style={{ backgroundColor: wp.baseColor }}
                        >
                          <div
                            className="absolute inset-x-0 bottom-0 h-3"
                            style={{ backgroundColor: wp.accentColor }}
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[#2B1D16] truncate">{wp.name}</div>
                          <p className="text-[11px] text-[#6E5646] truncate">{wp.tagline}</p>
                        </div>
                      </div>
                      {isSelected && <Check className="w-4 h-4 text-[#D94668] shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 5 Café Lighting & Window Scenery Themes */}
            <div className="pt-2 border-t border-[#EBDCC8] space-y-2.5">
              <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 bg-[#FAF2E6] border border-[#E5D3BC] rounded-xl">
                <div>
                  <div className="text-xs sm:text-sm font-semibold text-[#2B1D16]">
                    Auto-Rotate Window Scenery
                  </div>
                  <p className="text-[11px] text-[#7D6352]">
                    Cycles through all 5 sky &amp; lighting moods after each order
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onToggleAutoChangeTheme}
                  className={`px-3 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    save.autoChangeTheme
                      ? 'bg-[#1F8A5B] text-white hover:bg-[#176E48]'
                      : 'bg-[#E5D8C7] text-[#5C4436] hover:bg-[#D9C7B0]'
                  }`}
                >
                  {save.autoChangeTheme ? 'Auto ON' : 'Auto OFF'}
                </button>
              </div>

              <div className="space-y-2">
                {THEME_ORDER.map((tid) => {
                  const theme = BAKERY_THEMES[tid];
                  const isSelected = save.themeId === tid;
                  return (
                    <button
                      key={tid}
                      type="button"
                      onClick={() => onSelectTheme(tid)}
                      className={`w-full text-left p-3 rounded-xl border transition-all flex items-center justify-between gap-3 cursor-pointer ${
                        isSelected
                          ? 'bg-[#FDF1F4] border-[#D94668] ring-1 ring-[#D94668]/25'
                          : 'bg-[#FAF3E8] border-[#E5D3BC] hover:border-[#C5A480]'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-12 h-10 rounded-lg overflow-hidden border border-black/15 shrink-0 grid grid-cols-2 grid-rows-2">
                          <span style={{ backgroundColor: theme.skyTop }} />
                          <span style={{ backgroundColor: theme.awningA }} />
                          <span style={{ backgroundColor: theme.wallTop }} />
                          <span style={{ backgroundColor: theme.counterMid }} />
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs sm:text-sm font-semibold text-[#2B1D16] truncate">
                            {theme.name}
                          </div>
                          <p className="text-[11px] text-[#6E5646] truncate mt-0.5">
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
          </div>
        )}

        {/* SONGS TAB */}
        {activeTab === 'songs' && (
          <div className="mt-4 space-y-3">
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
                <span>Auto-Switch: {save.musicAutoCycle ? 'ON' : 'OFF'}</span>
              </button>
            </div>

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
      </div>
    </div>
  );
}
