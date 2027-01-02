import React, { useState } from 'react';
import { Check, Copy, Gift, Share2, Sparkles, X } from 'lucide-react';
import { GIFT_CARD_NOTES } from '../game/extras';

const SHARE_URL = 'https://my-baking-game.vercel.app';

const CAKE_STYLES = [
  { id: 'strawberry', label: 'Strawberry Crown', bg: 'from-rose-100 to-pink-200', accent: '#E11D48', icon: '🍓' },
  { id: 'chocolate', label: 'Velvet Cocoa', bg: 'from-amber-100 to-orange-200', accent: '#78350F', icon: '🍫' },
  { id: 'matcha', label: 'Matcha Blossom', bg: 'from-emerald-100 to-teal-200', accent: '#047857', icon: '🍵' },
  { id: 'celebration', label: 'Sprinkle Fiesta', bg: 'from-violet-100 to-amber-100', accent: '#7C3AED', icon: '🎂' },
];

interface GiftCakeModalProps {
  defaultRecipeName?: string;
  onClose: () => void;
}

export const GiftCakeModal: React.FC<GiftCakeModalProps> = ({ defaultRecipeName, onClose }) => {
  const [recipient, setRecipient] = useState('Bestie');
  const [styleIdx, setStyleIdx] = useState(0);
  const [note, setNote] = useState(
    defaultRecipeName
      ? `Freshly baked ${defaultRecipeName} just for you from Fafa Bakery!`
      : GIFT_CARD_NOTES[0]
  );
  const [copied, setCopied] = useState(false);

  const selectedStyle = CAKE_STYLES[styleIdx];

  const shareMessage = `🎂 Gift Cake Card from Fafa Bakery!\nTo: ${recipient.trim() || 'A Sweet Friend'}\nTreat: ${selectedStyle.label}\nNote: "${note.trim() || GIFT_CARD_NOTES[0]}"\n\nBake & play with me: ${SHARE_URL}`;

  const handleShare = async () => {
    try {
      if (navigator.share) {
        await navigator.share({
          title: 'Fafa Bakery — Gift Cake Card',
          text: shareMessage,
          url: SHARE_URL,
        });
        return;
      }
    } catch {
      // Fall through to clipboard
    }
    try {
      await navigator.clipboard.writeText(shareMessage);
      setCopied(true);
      setTimeout(() => setCopied(false), 2400);
    } catch {
      setCopied(true);
      setTimeout(() => setCopied(false), 2400);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#160D08]/84 backdrop-blur-[4px] safe-area-pad">
      <div className="w-full max-w-md max-h-[min(88dvh,calc(100dvh-2rem))] rounded-3xl bg-[#FFFDF8] border-2 border-[#E6C59C] shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-4 py-3 bg-gradient-to-r from-[#FCE7F3] via-[#FEF3C7] to-[#FFEDD5] border-b border-[#E6C59C] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-2xl bg-rose-500 text-white flex items-center justify-center shadow">
              <Gift className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-black text-[#4A2511]">Gift Cake Card</h2>
              <p className="text-[11px] font-bold text-[#7A4B2B]">Send a sweet cake note to a friend</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close gift cake modal"
            className="min-w-[44px] min-h-[44px] rounded-xl bg-white border border-[#E6C59C] flex items-center justify-center text-[#5C3118]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 overflow-y-auto space-y-3.5">
          {/* Live Gift Card Preview */}
          <div
            className={`rounded-2xl p-4 bg-gradient-to-br ${selectedStyle.bg} border-2 border-white shadow-md text-center relative overflow-hidden`}
          >
            <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/85 text-[10px] font-black uppercase tracking-wider text-[#7A4B2B] mb-2">
              <Sparkles className="w-3 h-3 text-amber-500" /> Fafa Bakery Gift Box
            </div>
            <div className="text-4xl leading-none mb-1.5" aria-hidden="true">
              {selectedStyle.icon}
            </div>
            <div className="text-xs font-extrabold uppercase tracking-wide" style={{ color: selectedStyle.accent }}>
              For {recipient.trim() || 'A Sweet Friend'} · {selectedStyle.label}
            </div>
            <p className="mt-2 text-sm font-black text-[#3B2316] leading-snug">
              &ldquo;{note.trim() || GIFT_CARD_NOTES[0]}&rdquo;
            </p>
            <p className="mt-2.5 text-[10px] font-bold text-[#6E4023] opacity-80">
              {SHARE_URL}
            </p>
          </div>

          {/* Style selector */}
          <div>
            <label className="block text-[11px] font-black uppercase tracking-wider text-[#7A4B2B] mb-1.5">
              Cake Style
            </label>
            <div className="grid grid-cols-2 gap-2">
              {CAKE_STYLES.map((st, idx) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setStyleIdx(idx)}
                  className={`min-h-[44px] px-2.5 py-1.5 rounded-xl border-2 text-xs font-black flex items-center justify-center gap-1.5 transition-all ${
                    idx === styleIdx
                      ? 'bg-[#FEF3C7] border-[#D97706] text-[#4A2511] shadow-sm'
                      : 'bg-white border-[#EBD5B8] text-[#6E4023]'
                  }`}
                >
                  <span>{st.icon}</span>
                  <span className="truncate">{st.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Recipient & Note inputs */}
          <div>
            <label className="block text-[11px] font-black uppercase tracking-wider text-[#7A4B2B] mb-1">
              Friend&apos;s Name
            </label>
            <input
              type="text"
              maxLength={28}
              value={recipient}
              onChange={(e) => setRecipient(e.target.value)}
              placeholder="e.g., Maya"
              className="w-full min-h-[44px] px-3 rounded-xl border-2 border-[#E6C59C] bg-white text-sm font-bold text-[#4A2511] focus:outline-none focus:border-[#D97706]"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-[11px] font-black uppercase tracking-wider text-[#7A4B2B]">
                Sweet Note
              </label>
              <button
                type="button"
                onClick={() => {
                  const next = GIFT_CARD_NOTES[(GIFT_CARD_NOTES.indexOf(note) + 1) % GIFT_CARD_NOTES.length];
                  setNote(next);
                }}
                className="text-[11px] font-black text-[#C2410C] hover:underline"
              >
                Shuffle Preset
              </button>
            </div>
            <textarea
              rows={2}
              maxLength={120}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border-2 border-[#E6C59C] bg-white text-sm font-bold text-[#4A2511] focus:outline-none focus:border-[#D97706] resize-none"
            />
          </div>

          {/* Share button */}
          <button
            type="button"
            onClick={handleShare}
            className="w-full min-h-[48px] rounded-2xl bg-gradient-to-r from-[#E11D48] to-[#F59E0B] text-white font-black text-sm shadow-lg flex items-center justify-center gap-2 active:scale-[0.98] transition-transform"
          >
            {copied ? (
              <>
                <Check className="w-5 h-5" /> Copied Gift Cake Card!
              </>
            ) : typeof navigator !== 'undefined' && 'share' in navigator ? (
              <>
                <Share2 className="w-5 h-5" /> Send Gift Cake Card
              </>
            ) : (
              <>
                <Copy className="w-5 h-5" /> Copy Gift Cake Card
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
