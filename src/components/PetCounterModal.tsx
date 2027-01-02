import React, { useState } from 'react';
import {
  Check,
  ChefHat,
  Coins,
  Heart,
  Info,
  Lock,
  PawPrint,
  Sparkles,
  Timer,
  Users,
  X,
} from 'lucide-react';
import { PET_RECIPES, PET_RECIPE_ORDER } from '../game/petsAndStaff';
import { PetOrder, PetRecipeId, PetSpecies, SaveData } from '../game/types';

interface PetCounterModalProps {
  save: SaveData;
  petOrders: PetOrder[];
  chefMovingToPets: boolean;
  onPrepPetOrder: (orderId: string) => void;
  onUnlockPetRecipe: (id: PetRecipeId) => void;
  onToggleChefAutoHelp: () => void;
  onOpenStaffModal: () => void;
  onClose: () => void;
}

const PetAvatarSvg: React.FC<{ species: PetSpecies; coatColor: string }> = ({
  species,
  coatColor,
}) => {
  const uid = `${species}-${coatColor.replace('#', '')}`;
  return (
    <svg viewBox="0 0 64 64" className="w-12 h-12 shrink-0" aria-hidden="true">
      <defs>
        <radialGradient id={`petBg-${uid}`} cx="50%" cy="42%" r="54%">
          <stop offset="0%" stopColor="#FFFDF8" />
          <stop offset="100%" stopColor="#DDECE7" />
        </radialGradient>
        <radialGradient id={`petFur-${uid}`} cx="36%" cy="32%" r="68%">
          <stop offset="0%" stopColor="#FFF9EF" stopOpacity="0.45" />
          <stop offset="45%" stopColor={coatColor} stopOpacity="0" />
          <stop offset="100%" stopColor="#1E1008" stopOpacity="0.34" />
        </radialGradient>
        <radialGradient id={`petMuzzle-${uid}`} cx="50%" cy="40%" r="55%">
          <stop offset="0%" stopColor="#FFFDF9" />
          <stop offset="100%" stopColor="#F5E6D3" stopOpacity="0.2" />
        </radialGradient>
      </defs>

      <circle cx="32" cy="32" r="29" fill={`url(#petBg-${uid})`} stroke="#99C7B9" strokeWidth="1.6" />

      {/* Ears behind head */}
      {species === 'puppy' && (
        <>
          <path d="M16 26 C8 27 8 44 15 47 C19 47 19 36 18 26 Z" fill="#6E3B1D" />
          <path d="M48 26 C56 27 56 44 49 47 C45 47 45 36 46 26 Z" fill="#6E3B1D" />
        </>
      )}
      {species === 'kitten' && (
        <>
          <path d="M16 29 Q15 14 22 10 Q27 16 29 22 Z" fill={coatColor} />
          <path d="M18.5 26 Q18 17 22 14 Q25.5 18 26.5 22 Z" fill="#F2B8C6" />
          <path d="M48 29 Q49 14 42 10 Q37 16 35 22 Z" fill={coatColor} />
          <path d="M45.5 26 Q46 17 42 14 Q38.5 18 37.5 22 Z" fill="#F2B8C6" />
        </>
      )}
      {species === 'bunny' && (
        <>
          <ellipse cx="23.5" cy="17" rx="5.2" ry="13.5" transform="rotate(-8 23.5 17)" fill={coatColor} />
          <ellipse cx="23.5" cy="17.5" rx="2.4" ry="8.8" transform="rotate(-8 23.5 17.5)" fill="#F5C2D1" />
          <ellipse cx="40.5" cy="17" rx="5.2" ry="13.5" transform="rotate(8 40.5 17)" fill={coatColor} />
          <ellipse cx="40.5" cy="17.5" rx="2.4" ry="8.8" transform="rotate(8 40.5 17.5)" fill="#F5C2D1" />
        </>
      )}
      {species === 'hamster' && (
        <>
          <circle cx="17.5" cy="22" r="6.5" fill={coatColor} />
          <circle cx="17.5" cy="22" r="3.4" fill="#F2B8C6" />
          <circle cx="46.5" cy="22" r="6.5" fill={coatColor} />
          <circle cx="46.5" cy="22" r="3.4" fill="#F2B8C6" />
        </>
      )}
      {species === 'bird' && (
        <path d="M30 18 Q32 9 38 14 Q35 17 36 19 Z" fill={coatColor} />
      )}

      {/* Collar & gold medallion */}
      {species !== 'bird' && (
        <>
          <path
            d="M21 50 Q32 56 43 50"
            fill="none"
            stroke={species === 'puppy' ? '#991B1B' : species === 'kitten' ? '#0F766E' : '#B45309'}
            strokeWidth="4"
            strokeLinecap="round"
          />
          <circle cx="32" cy="54.5" r="3" fill="#E5B95C" stroke="#92400E" strokeWidth="0.8" />
        </>
      )}

      {/* Sculpted furry head with directional shading */}
      <ellipse cx="32" cy="35" rx={species === 'hamster' ? 19 : 17.5} ry="16" fill={coatColor} />
      <ellipse cx="32" cy="35" rx={species === 'hamster' ? 19 : 17.5} ry="16" fill={`url(#petFur-${uid})`} />

      {/* Plush muzzle highlight */}
      {species !== 'bird' && (
        <ellipse cx="32" cy="40.5" rx="10" ry="6.8" fill={`url(#petMuzzle-${uid})`} />
      )}

      {/* Glossy realistic eyes with colored iris & dual window catchlights */}
      <ellipse cx="25" cy="32.5" rx="3.4" ry="3.7" fill="#1C120C" />
      <circle cx="25" cy="32.8" r="2.2" fill={species === 'kitten' ? '#65A30D' : '#92400E'} />
      <circle cx="25" cy="32.6" r="1.4" fill="#0B0604" />
      <circle cx="23.9" cy="31.5" r="1" fill="#FFFFFF" />
      <circle cx="26" cy="33.8" r="0.5" fill="#FFFFFF" />

      <ellipse cx="39" cy="32.5" rx="3.4" ry="3.7" fill="#1C120C" />
      <circle cx="39" cy="32.8" r="2.2" fill={species === 'kitten' ? '#65A30D' : '#92400E'} />
      <circle cx="39" cy="32.6" r="1.4" fill="#0B0604" />
      <circle cx="37.9" cy="31.5" r="1" fill="#FFFFFF" />
      <circle cx="40" cy="33.8" r="0.5" fill="#FFFFFF" />

      {/* Shiny wet nose / curved beak + fine whiskers */}
      {species === 'bird' ? (
        <path d="M27.5 36.5 Q32 34.5 36.5 36.5 Q32 45 27.5 36.5 Z" fill="#D97706" />
      ) : (
        <>
          <path
            d="M28.5 37.5 Q32 36 35.5 37.5 Q32 41.5 28.5 37.5 Z"
            fill={species === 'bunny' ? '#E2899C' : '#261712'}
          />
          <ellipse cx="31" cy="37.5" rx="1.1" ry="0.55" fill="#FFFFFF" opacity="0.7" />
          <path
            d="M32 40.5 L32 42.3 M28 42.3 Q30 44.2 32 42.3 Q34 44.2 36 42.3"
            fill="none"
            stroke="#3B2316"
            strokeWidth="1.35"
            strokeLinecap="round"
          />
          {(species === 'kitten' || species === 'bunny' || species === 'hamster') && (
            <g stroke="#4A2E1C" strokeWidth="0.85" opacity="0.45" fill="none">
              <path d="M24 39.5 Q18 38.5 13 37.5" />
              <path d="M24 41.5 Q18 41.8 13.5 42.8" />
              <path d="M40 39.5 Q46 38.5 51 37.5" />
              <path d="M40 41.5 Q46 41.8 50.5 42.8" />
            </g>
          )}
        </>
      )}
    </svg>
  );
};

export const PetCounterModal: React.FC<PetCounterModalProps> = ({
  save,
  petOrders,
  chefMovingToPets,
  onPrepPetOrder,
  onUnlockPetRecipe,
  onToggleChefAutoHelp,
  onOpenStaffModal,
  onClose,
}) => {
  const [tab, setTab] = useState<'queue' | 'menu'>('queue');
  const [showSafetyInfo, setShowSafetyInfo] = useState(false);
  const petAttendant = save.staff?.pet_attendant;
  const attendantActive = Boolean(petAttendant?.hired && petAttendant?.active);

  return (
    <div
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#160D08]/84 backdrop-blur-[4px] safe-area-pad"
    >
      <div className="w-full max-w-lg max-h-[min(88dvh,calc(100dvh-2rem))] rounded-3xl bg-[#FFFBF5] border-2 border-[#C9B08A] shadow-2xl flex flex-col overflow-hidden">
        {/* Header — Warm Botanical Sage & Brushed Brass Palette */}
        <div className="px-4 py-3 bg-gradient-to-r from-[#1E3F37] via-[#275247] to-[#2F6154] text-[#FFFDF7] border-b border-[#C99642]/50 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-[#FFFDF7]/15 border border-[#E5C17B]/45 flex items-center justify-center shrink-0">
              <PawPrint className="w-5 h-5 text-[#F6DA98]" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-black leading-tight truncate">
                Paw &amp; Pet Bar
              </h2>
              <p className="text-[11px] font-bold text-[#E6DFC8] truncate font-mono-num">
                Grain-Free · {save.petOrdersServed} served · {save.petAffectionPoints} ♥
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setShowSafetyInfo((v) => !v)}
              aria-expanded={showSafetyInfo}
              aria-label="Pet treat safety info"
              className={`min-w-[44px] min-h-[44px] rounded-xl border flex items-center justify-center text-white cursor-pointer transition-colors ${
                showSafetyInfo
                  ? 'bg-[#E5C17B]/35 border-[#E5C17B]'
                  : 'bg-white/15 hover:bg-white/25 border-[#E5C17B]/35'
              }`}
            >
              <Info className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Pet Treats Counter"
              className="min-w-[44px] min-h-[44px] rounded-xl bg-white/15 hover:bg-white/25 border border-[#E5C17B]/35 flex items-center justify-center text-white shrink-0 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {showSafetyInfo && (
          <div className="px-4 py-2 bg-[#E8F2EC] border-b border-[#C5DEC9] text-[11px] font-semibold text-[#1E4738] shrink-0">
            100% grain-free, cocoa-free &amp; xylitol-free pet treats prepared on dedicated pet-safe trays.
          </div>
        )}

        {/* Chef Routing & Staff Status Strip */}
        <div className="px-3.5 sm:px-4 py-2 bg-[#F6EFE3] border-b border-[#E2D1B8] grid grid-cols-2 gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleChefAutoHelp}
            className={`min-h-[44px] min-w-0 px-2.5 rounded-xl border text-xs font-black flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              save.chefAutoHelpPets
                ? 'bg-[#254B41] text-[#FFFDF7] border-[#1B3931]'
                : 'bg-[#FFFDF9] text-[#254B41] border-[#CDB697] hover:bg-[#F3E8D8]'
            }`}
          >
            <ChefHat className="w-4 h-4 shrink-0" />
            <span className="truncate">{save.chefAutoHelpPets ? 'Auto: On' : 'Manual'}</span>
          </button>

          <button
            type="button"
            onClick={onOpenStaffModal}
            className="min-h-[44px] min-w-0 px-2.5 rounded-xl bg-[#FFFDF9] border border-[#CDB697] text-[#2B1D16] text-xs font-black flex items-center justify-center gap-1.5 hover:bg-[#F3E8D8] cursor-pointer"
          >
            <Users className="w-4 h-4 text-[#254B41] shrink-0" />
            <span className="truncate">
              {attendantActive ? `Maya Lv.${petAttendant.level}` : 'Hire Maya'}
            </span>
          </button>
        </div>

        {/* Sub-tabs */}
        <div className="px-3.5 sm:px-4 pt-2.5 flex gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setTab('queue')}
            className={`flex-1 min-w-0 min-h-[44px] rounded-2xl px-2 text-xs font-black border transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              tab === 'queue'
                ? 'bg-[#254B41] text-[#FFFDF7] border-[#1B3931] shadow-sm'
                : 'bg-[#FAF3E8] text-[#254B41] border-[#D8C2A4] hover:bg-[#F1E4D1]'
            }`}
          >
            <PawPrint className="w-4 h-4 shrink-0" />
            <span className="truncate">Pets ({petOrders.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('menu')}
            className={`flex-1 min-w-0 min-h-[44px] rounded-2xl px-2 text-xs font-black border transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              tab === 'menu'
                ? 'bg-[#254B41] text-[#FFFDF7] border-[#1B3931] shadow-sm'
                : 'bg-[#FAF3E8] text-[#254B41] border-[#D8C2A4] hover:bg-[#F1E4D1]'
            }`}
          >
            <Sparkles className="w-4 h-4 shrink-0" />
            <span className="truncate">
              Treats ({save.unlockedPetRecipes.length}/{PET_RECIPE_ORDER.length})
            </span>
          </button>
        </div>

        {/* Body */}
        <div className="p-3.5 sm:p-4 pb-[max(2.5rem,calc(var(--safe-bottom)+1.5rem))] overflow-y-auto flex-1 min-h-0 space-y-3">
          {tab === 'queue' ? (
            <>
              {chefMovingToPets && (
                <div className="rounded-xl bg-amber-50 border border-amber-300 px-3 py-2 text-xs font-black text-amber-900 flex items-center gap-2">
                  <ChefHat className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>Head Chef is walking over to the Pet Treats Counter!</span>
                </div>
              )}

              {petOrders.length === 0 ? (
                <div className="rounded-2xl border-2 border-dashed border-[#D8C2A4] bg-[#FAF4EA] p-6 text-center">
                  <PawPrint className="w-8 h-8 text-[#2F6154] mx-auto mb-2" />
                  <p className="text-sm font-black text-[#2B1D16]">No pets waiting right now!</p>
                  <p className="text-xs font-semibold text-[#6E5646] mt-1">
                    Puppies, kitties, bunnies, and birds stop by the Paw &amp; Pet Patisserie automatically during your bakery day.
                  </p>
                </div>
              ) : (
                petOrders.map((order) => {
                  const recipe = PET_RECIPES[order.recipeId];
                  const patiencePct = Math.max(
                    0,
                    Math.min(100, (order.patienceSec / Math.max(1, order.maxPatienceSec)) * 100)
                  );
                  const prepPct = Math.round(Math.min(100, order.prepProgress));
                  return (
                    <div
                      key={order.id}
                      className="rounded-2xl bg-[#FFFDF9] border border-[#DCC6A8] p-3.5 shadow-sm space-y-2.5"
                    >
                      <div className="flex items-center gap-3">
                        <PetAvatarSvg species={order.species} coatColor={order.furColor} />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-black text-sm text-[#2B1D16] truncate">
                              {order.petName}
                            </span>
                            <span className="text-xs font-black text-[#9A6820] flex items-center gap-1 shrink-0">
                              <Coins className="w-3.5 h-3.5 text-[#C98A2E]" />+{order.rewardCoins}c
                            </span>
                          </div>
                          <div className="text-xs font-extrabold text-[#254B41] truncate">
                            Wants: {recipe.name}
                          </div>
                          <div className="mt-1 flex items-center gap-2 text-[11px] font-bold text-[#6E5646]">
                            <span className="inline-flex items-center gap-0.5">
                              <Timer className="w-3 h-3" /> {Math.ceil(order.patienceSec)}s
                            </span>
                            <span className="inline-flex items-center gap-0.5 text-[#C23658]">
                              <Heart className="w-3 h-3 fill-[#D94668]" /> +{order.affectionBonus}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Patience Bar */}
                      <div className="h-2 rounded-full bg-[#EADCC8] overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${
                            patiencePct > 45
                              ? 'bg-[#2E6B52]'
                              : patiencePct > 22
                              ? 'bg-[#D99B26]'
                              : 'bg-[#DC2626]'
                          }`}
                          style={{ width: `${patiencePct}%` }}
                        />
                      </div>

                      {/* Prep progress + Tap button */}
                      <div className="flex items-center gap-2">
                        <div className="flex-1">
                          <div className="flex items-center justify-between text-[10px] font-black uppercase text-[#5C4436] mb-1">
                            <span>Treat Prep</span>
                            <span>{prepPct}%</span>
                          </div>
                          <div className="h-2.5 rounded-full bg-[#EADCC8] overflow-hidden">
                            <div
                              className="h-full bg-gradient-to-r from-[#2D6153] to-[#3B7D6A] transition-all"
                              style={{ width: `${prepPct}%` }}
                            />
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onPrepPetOrder(order.id)}
                          className="min-h-[44px] px-4 rounded-xl bg-gradient-to-b from-[#2E6355] to-[#214B40] hover:brightness-105 text-[#FFFDF7] border border-[#1B3B32] text-xs font-black shadow-sm active:scale-95 transition-transform shrink-0 cursor-pointer"
                        >
                          {prepPct >= 66 ? 'Serve Treat!' : 'Prep Treat'}
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </>
          ) : (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs font-black text-[#2B1D16] px-1">
                <span>Separate Pet-Safe Recipe Menu</span>
                <span className="inline-flex items-center gap-1 bg-[#F5E9D6] border border-[#DCC4A2] text-[#784A18] px-2.5 py-1 rounded-full">
                  <Coins className="w-3.5 h-3.5 text-[#C98A2E]" /> {save.coins}c
                </span>
              </div>

              {PET_RECIPE_ORDER.map((id) => {
                const rec = PET_RECIPES[id];
                const unlocked = save.unlockedPetRecipes.includes(id);
                const canAfford = save.coins >= rec.unlockCost;
                return (
                  <div
                    key={id}
                    className={`rounded-2xl border p-3 flex items-center justify-between gap-3 ${
                      unlocked
                        ? 'bg-[#FFFDF9] border-[#D8C2A4]'
                        : 'bg-[#FAF3E8] border-[#E6D5BE]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 border-2 border-white shadow-sm"
                        style={{ backgroundColor: rec.colorAccent }}
                      >
                        <PawPrint className="w-5 h-5" style={{ color: rec.colorPrimary }} />
                      </div>
                      <div className="min-w-0">
                        <div className="font-black text-sm text-[#2B1D16] truncate">
                          {rec.name}
                        </div>
                        <p className="text-[11px] font-semibold text-[#6E5646] leading-snug">
                          {rec.description}
                        </p>
                        <div className="text-[10px] font-black text-[#254B41] mt-0.5">
                          Pays +{rec.baseCoins}c · +{rec.affectionBonus} ♥ Affection
                        </div>
                      </div>
                    </div>

                    {unlocked ? (
                      <span className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#EAF3EE] border border-[#BDD3C7] text-[#224B40] text-xs font-black">
                        <Check className="w-3.5 h-3.5" /> Active
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => onUnlockPetRecipe(id)}
                        className={`shrink-0 min-h-[44px] px-3 rounded-xl text-xs font-black flex items-center gap-1 border ${
                          canAfford
                            ? 'bg-[#C98A2E] text-white border-[#A56E1F] shadow-sm active:scale-95 cursor-pointer'
                            : 'bg-[#EFE6D8] text-[#9A8470] border-[#DFCBB0] cursor-not-allowed'
                        }`}
                      >
                        <Lock className="w-3.5 h-3.5" />
                        <span>{rec.unlockCost}c</span>
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
