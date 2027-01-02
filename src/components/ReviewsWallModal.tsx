import React from 'react';
import { Crown, MessageSquareHeart, Star, X } from 'lucide-react';
import { CustomerReviewEntry } from '../game/types';

interface ReviewsWallModalProps {
  reviews: CustomerReviewEntry[];
  onClose: () => void;
}

export const ReviewsWallModal: React.FC<ReviewsWallModalProps> = ({ reviews, onClose }) => {
  const avgRating =
    reviews.length > 0
      ? (reviews.reduce((sum, r) => sum + r.stars, 0) / reviews.length).toFixed(1)
      : '5.0';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#160D08]/84 backdrop-blur-[4px] safe-area-pad">
      <div className="w-full max-w-lg max-h-[min(88dvh,calc(100dvh-2rem))] rounded-3xl bg-[#FFFDF8] border-2 border-[#E6C59C] shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-4 py-3.5 bg-gradient-to-r from-[#FFF1F2] via-[#FEF3C7] to-[#FFEDD5] border-b border-[#E6C59C] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-[#E11D48] text-white flex items-center justify-center shrink-0 shadow">
              <MessageSquareHeart className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-black text-[#4A2511] truncate">
                Customer Reviews Wall
              </h2>
              <p className="text-xs font-bold text-[#7A4B2B]">
                {reviews.length === 0
                  ? 'Serve your first pastry to collect notes!'
                  : `${avgRating} ★ average across ${reviews.length} recent reviews`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close reviews"
            className="min-w-[44px] min-h-[44px] rounded-xl bg-white/90 border border-[#E6C59C] flex items-center justify-center text-[#5C3118] hover:bg-[#FEF3C7] shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Review cards */}
        <div className="p-4 pb-8 overflow-y-auto space-y-2.5 flex-1 min-h-0 bg-[#FFF9F2]">
          {reviews.length === 0 ? (
            <div className="rounded-2xl border-2 border-dashed border-[#E6C59C] bg-white p-6 text-center">
              <p className="text-sm font-black text-[#4A2511]">The corkboard is ready!</p>
              <p className="text-xs font-semibold text-[#7A4B2B] mt-1">
                Every customer you serve at Fafa Bakery pins a funny review card right here.
              </p>
            </div>
          ) : (
            reviews.map((rev) => (
              <div
                key={rev.id}
                className={`rounded-2xl p-3.5 border shadow-sm transition-colors ${
                  rev.secretRecipeTitle || rev.goldenCrust
                    ? 'bg-gradient-to-r from-[#FFFBEB] to-[#FEF3C7] border-[#F59E0B]'
                    : 'bg-white border-[#EBD5B8]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-black text-sm text-[#4A2511]">{rev.customerName}</span>
                      {rev.secretRecipeTitle && (
                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-purple-600 text-white text-[10px] font-black">
                          <Crown className="w-3 h-3" /> Secret
                        </span>
                      )}
                      {rev.goldenCrust && (
                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-amber-500 text-white text-[10px] font-black">
                          Golden Crust
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] font-bold text-[#9A5B32] mt-0.5">
                      {rev.recipeName} · {rev.dateLabel}
                    </p>
                  </div>
                  <div className="flex items-center gap-0.5 shrink-0" aria-label={`${rev.stars} stars`}>
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star
                        key={n}
                        className={`w-3.5 h-3.5 ${
                          n <= rev.stars
                            ? 'fill-amber-400 text-amber-500'
                            : 'fill-stone-200 text-stone-300'
                        }`}
                      />
                    ))}
                  </div>
                </div>
                <p className="mt-2 text-xs sm:text-sm font-bold text-[#3B2316] italic leading-snug">
                  &ldquo;{rev.comment}&rdquo;
                </p>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
