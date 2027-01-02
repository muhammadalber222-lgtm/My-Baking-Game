import { RecipeId } from '../game/types';

interface RecipeIconProps {
  recipeId: RecipeId;
  className?: string;
}

export function RecipeIcon({ recipeId, className = 'w-11 h-11' }: RecipeIconProps) {
  switch (recipeId) {
    case 'vanilla_cupcake':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M16 34h32l-5 20H21l-5-20z" fill="#E890A4" />
          <path d="M22 34l3 20M32 34v20M42 34l-3 20" stroke="#C96A80" strokeWidth="2" />
          <path d="M14 34c0-10 8-16 18-16s18 6 18 16H14z" fill="#F9E4B0" />
          <path d="M18 28c0-9 6-14 14-14s14 5 14 14H18z" fill="#F48FB1" />
          <circle cx="32" cy="12" r="5" fill="#C81D37" />
        </svg>
      );
    case 'chocolate_fudge':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="10" y="24" width="44" height="28" rx="6" fill="#4B281B" />
          <rect x="10" y="36" width="44" height="5" fill="#7A4632" />
          <path d="M10 26c0-6 10-10 22-10s22 4 22 10v6c-5 0-5 7-10 7s-5-7-12-7-7 8-12 8-10-6-10-10v-4z" fill="#361B11" />
          <circle cx="24" cy="18" r="3.5" fill="#E13B56" />
          <circle cx="38" cy="17" r="3.5" fill="#E13B56" />
        </svg>
      );
    case 'strawberry_tart':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M8 34h48l-6 16H14L8 34z" fill="#D9944B" />
          <ellipse cx="32" cy="34" rx="24" ry="8" fill="#FFF3D6" stroke="#C57D35" strokeWidth="3" />
          <path d="M22 33c-4-7 0-14 5-14s9 7 5 14h-10z" fill="#E13B56" />
          <path d="M32 35c-4-7 0-14 5-14s9 7 5 14H32z" fill="#E13B56" />
          <circle cx="27" cy="20" r="2.5" fill="#2E8B57" />
          <circle cx="37" cy="22" r="2.5" fill="#2E8B57" />
        </svg>
      );
    case 'sugar_cookies':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="25" cy="36" r="16" fill="#DDA558" />
          <circle cx="25" cy="36" r="11" fill="#7DD3B0" />
          <circle cx="42" cy="28" r="14" fill="#E5B267" />
          <circle cx="42" cy="28" r="9.5" fill="#F48FB1" />
          <circle cx="39" cy="26" r="1.8" fill="#FFF8EE" />
          <circle cx="45" cy="30" r="1.8" fill="#F59E0B" />
          <circle cx="22" cy="34" r="1.8" fill="#F43F5E" />
          <circle cx="28" cy="39" r="1.8" fill="#FACC15" />
        </svg>
      );
    case 'blueberry_velvet':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="12" y="24" width="40" height="28" rx="6" fill="#9C7EB8" />
          <rect x="12" y="36" width="40" height="5" fill="#FFF6E6" />
          <ellipse cx="32" cy="24" rx="20" ry="7" fill="#FFF6E6" />
          <circle cx="25" cy="21" r="4" fill="#3B4F9E" />
          <circle cx="35" cy="19" r="4.5" fill="#2E3E82" />
          <circle cx="41" cy="23" r="3.5" fill="#4B62B8" />
        </svg>
      );
    case 'caramel_tart':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M8 34h48l-6 16H14L8 34z" fill="#8C5327" />
          <ellipse cx="32" cy="34" rx="24" ry="8" fill="#C97E34" stroke="#6E3D19" strokeWidth="3" />
          <path d="M16 34c6-3 26-3 32 0" stroke="#F8D28E" strokeWidth="2.5" strokeLinecap="round" fill="none" />
          <circle cx="32" cy="30" r="4" fill="#5D3525" />
        </svg>
      );
    case 'red_velvet':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="11" y="24" width="42" height="28" rx="6" fill="#8E1D28" />
          <rect x="11" y="36" width="42" height="5" fill="#FFF7EB" />
          <ellipse cx="32" cy="24" rx="21" ry="7.5" fill="#FFF7EB" />
          <circle cx="24" cy="22" r="2.2" fill="#B12735" />
          <circle cx="32" cy="20" r="2.6" fill="#B12735" />
          <circle cx="40" cy="23" r="2.2" fill="#B12735" />
          <circle cx="32" cy="14" r="4" fill="#D62849" />
        </svg>
      );
    case 'lemon_meringue':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M8 36h48l-6 15H14L8 36z" fill="#D99B42" />
          <ellipse cx="32" cy="36" rx="24" ry="7.5" fill="#F7DF6E" stroke="#C5882F" strokeWidth="2.5" />
          <path d="M18 35c2-11 7-16 14-18 7 2 12 7 14 18H18z" fill="#FFFBF0" />
          <path d="M26 24c3-3 8-3 12 0" stroke="#E2B26B" strokeWidth="2" strokeLinecap="round" fill="none" />
        </svg>
      );
    case 'matcha_cake':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="11" y="24" width="42" height="28" rx="6" fill="#6D994F" />
          <rect x="11" y="36" width="42" height="5" fill="#F2F8EA" />
          <ellipse cx="32" cy="24" rx="21" ry="7.5" fill="#9BC97B" />
          <path d="M24 22c4-5 12-5 16 0" stroke="#4D7536" strokeWidth="2.5" strokeLinecap="round" fill="none" />
          <ellipse cx="32" cy="17" rx="6" ry="3.5" fill="#3E7A44" />
        </svg>
      );
    case 'mango_cheesecake':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M16 35h32l-5 19H21l-5-19z" fill="#E69A28" />
          <path d="M22 35l3 19M32 35v19M42 35l-3 19" stroke="#BD7718" strokeWidth="2" />
          <path d="M14 35c0-10 8-16 18-16s18 6 18 16H14z" fill="#FCD34D" />
          <path d="M19 29c0-8 6-13 13-13s13 5 13 13H19z" fill="#FFF7DF" />
          <circle cx="32" cy="14" r="4.5" fill="#F59E0B" />
        </svg>
      );
    case 'caramel_pudding':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <ellipse cx="32" cy="50" rx="24" ry="7" fill="#F3E5D3" stroke="#D9C3A8" strokeWidth="2" />
          <path d="M14 48l5-24h26l5 24H14z" fill="#FBE192" />
          <path d="M18 28c0-6 6-10 14-10s14 4 14 10v3c-4 0-4 6-8 6s-4-5-8-5-5 6-9 5c-2-1-3-5-3-9z" fill="#9A4D16" />
          <path d="M24 22c4-2 12-2 16 0" stroke="#E8A254" strokeWidth="2" strokeLinecap="round" fill="none" />
        </svg>
      );
    case 'dry_pound_cake':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M10 34c0-11 9-18 22-18s22 7 22 18v15a5 5 0 0 1-5 5H15a5 5 0 0 1-5-5V34z" fill="#D59646" />
          <path d="M14 36c0-7 8-12 18-12s18 5 18 12v12H14V36z" fill="#F2C879" />
          <path d="M20 22c6-3 18-3 24 0" stroke="#9A5B1E" strokeWidth="2.5" strokeLinecap="round" fill="none" />
          <circle cx="24" cy="40" r="1.8" fill="#B5752D" />
          <circle cx="34" cy="37" r="1.8" fill="#B5752D" />
          <circle cx="40" cy="43" r="1.8" fill="#B5752D" />
        </svg>
      );
    case 'soft_sponge_cake':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="11" y="24" width="42" height="28" rx="8" fill="#F5D793" />
          <ellipse cx="32" cy="24" rx="21" ry="8" fill="#E5AE58" />
          <path d="M20 22c5-3 19-3 24 0" stroke="#FFF4D4" strokeWidth="2.5" strokeLinecap="round" fill="none" />
          <rect x="11" y="38" width="42" height="4" fill="#FFF9EC" />
        </svg>
      );
    case 'tres_leches_milk_cake':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <ellipse cx="32" cy="51" rx="24" ry="6.5" fill="#FFFDF7" stroke="#DFCBB0" strokeWidth="2" />
          <rect x="12" y="25" width="40" height="25" rx="6" fill="#F8E7C0" />
          <path d="M12 27c0-6 9-10 20-10s20 4 20 10v5c-4 0-5 7-9 7s-5-6-11-6-6 7-11 7-9-5-9-9v-4z" fill="#FFFDF9" />
          <circle cx="24" cy="22" r="2.2" fill="#D99B26" />
          <circle cx="32" cy="19" r="3.6" fill="#E13B56" />
          <circle cx="40" cy="22" r="2.2" fill="#D99B26" />
        </svg>
      );
    case 'butter_croissant':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M10 42c4-14 14-22 22-22s18 8 22 22c-6 6-14 8-22 8s-16-2-22-8z" fill="#D58F3A" />
          <path d="M18 42c3-10 9-16 14-16s11 6 14 16" fill="#EFC97A" />
          <path d="M24 22l-3 22M40 22l3 22" stroke="#9A5B1E" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'chocolate_muffin':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M16 36h32l-4 18H20l-4-18z" fill="#7A4632" />
          <path d="M12 36c0-13 9-22 20-22s20 9 20 22H12z" fill="#3D2014" />
          <circle cx="24" cy="24" r="2.6" fill="#1E0E08" />
          <circle cx="36" cy="20" r="2.6" fill="#1E0E08" />
          <circle cx="41" cy="29" r="2.4" fill="#1E0E08" />
          <circle cx="29" cy="30" r="2.2" fill="#1E0E08" />
        </svg>
      );
    case 'pistachio_rose_cake':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="11" y="25" width="42" height="27" rx="6" fill="#83A85A" />
          <rect x="11" y="37" width="42" height="5" fill="#F9B8CE" />
          <ellipse cx="32" cy="25" rx="21" ry="7.5" fill="#F48FB1" />
          <circle cx="24" cy="23" r="3" fill="#6D994F" />
          <circle cx="32" cy="19" r="4.5" fill="#D94668" />
          <circle cx="40" cy="23" r="3" fill="#6D994F" />
        </svg>
      );
    case 'tiramisu_gateau':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="10" y="22" width="44" height="30" rx="6" fill="#8E5E3B" />
          <rect x="10" y="30" width="44" height="6" fill="#FFF7EA" />
          <rect x="10" y="42" width="44" height="5" fill="#FFF7EA" />
          <ellipse cx="32" cy="22" rx="22" ry="7" fill="#5D3525" />
          <circle cx="24" cy="21" r="2" fill="#FFF7EA" />
          <circle cx="32" cy="20" r="2.4" fill="#FFF7EA" />
          <circle cx="40" cy="21" r="2" fill="#FFF7EA" />
        </svg>
      );
    case 'lotus_biscoff_cake':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="11" y="24" width="42" height="28" rx="6" fill="#A8672B" />
          <rect x="11" y="36" width="42" height="5" fill="#F4C78A" />
          <ellipse cx="32" cy="24" rx="21" ry="7" fill="#D28A42" />
          <rect x="24" y="13" width="16" height="10" rx="2" fill="#8C4A18" stroke="#F8D28E" strokeWidth="1.5" />
        </svg>
      );
    case 'black_forest_cake':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="11" y="24" width="42" height="28" rx="6" fill="#2E1410" />
          <rect x="11" y="36" width="42" height="5" fill="#FFFDF9" />
          <ellipse cx="32" cy="24" rx="21" ry="7" fill="#FFFDF9" />
          <circle cx="23" cy="21" r="4" fill="#C81D37" />
          <circle cx="32" cy="18" r="4.5" fill="#C81D37" />
          <circle cx="41" cy="21" r="4" fill="#C81D37" />
        </svg>
      );
    case 'gingerbread_spice':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="11" y="24" width="42" height="28" rx="7" fill="#82461D" />
          <path d="M11 27c5 5 10-5 15 0s10-5 15 0 7-4 12 0v-3H11v3z" fill="#FFFDF9" />
          <circle cx="24" cy="39" r="3" fill="#C81D37" />
          <circle cx="32" cy="39" r="3" fill="#1F8A5B" />
          <circle cx="40" cy="39" r="3" fill="#E5A024" />
        </svg>
      );
    case 'royal_wedding_tier':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="10" y="34" width="44" height="20" rx="5" fill="#FFF6E6" stroke="#DFCBB0" strokeWidth="1.5" />
          <rect x="18" y="19" width="28" height="16" rx="4" fill="#FCE2EC" stroke="#E4A3B8" strokeWidth="1.5" />
          <path d="M26 17l3-6 3 4 3-4 3 6H26z" fill="#E5A024" />
          <circle cx="20" cy="44" r="2.5" fill="#D94668" />
          <circle cx="32" cy="44" r="2.5" fill="#E5A024" />
          <circle cx="44" cy="44" r="2.5" fill="#D94668" />
        </svg>
      );
    case 'gf_almond_sponge':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="11" y="25" width="42" height="27" rx="6" fill="#D99E4E" />
          <rect x="11" y="36" width="42" height="5" fill="#FFF7EA" />
          <ellipse cx="32" cy="25" rx="21" ry="7" fill="#FAF0DC" />
          <ellipse cx="24" cy="22" rx="4.5" ry="2.2" transform="rotate(-18 24 22)" fill="#C68945" />
          <ellipse cx="32" cy="20" rx="4.8" ry="2.2" fill="#B77938" />
          <ellipse cx="40" cy="22" rx="4.5" ry="2.2" transform="rotate(18 40 22)" fill="#C68945" />
          <circle cx="50" cy="14" r="6" fill="#254B41" />
          <path d="M47.5 14l1.8 1.8 3.2-3.4" stroke="#FFFBF5" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </svg>
      );
    case 'gf_chocolate_torte':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="11" y="26" width="42" height="26" rx="6" fill="#432216" />
          <ellipse cx="32" cy="26" rx="21" ry="7" fill="#5D3525" />
          <path d="M18 26c4-3 24-3 28 0" stroke="#A67452" strokeWidth="2" strokeLinecap="round" fill="none" />
          <circle cx="27" cy="21" r="3" fill="#D62849" />
          <circle cx="35" cy="20" r="3" fill="#3B6D5F" />
          <circle cx="50" cy="14" r="6" fill="#254B41" />
          <path d="M47.5 14l1.8 1.8 3.2-3.4" stroke="#FFFBF5" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </svg>
      );
    case 'gf_dark_cocoa_brownie':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="10" y="24" width="44" height="28" rx="7" fill="#2E160E" />
          <rect x="13" y="20" width="38" height="12" rx="4" fill="#4A2518" />
          <path d="M18 26l6-3 7 3 7-3 8 3" stroke="#8C563C" strokeWidth="2" strokeLinecap="round" fill="none" />
          <rect x="21" y="18" width="6" height="5" rx="1.2" transform="rotate(-12 24 20.5)" fill="#1D0D07" />
          <rect x="33" y="17" width="6" height="5" rx="1.2" transform="rotate(14 36 19.5)" fill="#1D0D07" />
          <circle cx="50" cy="14" r="6" fill="#254B41" />
          <path d="M47.5 14l1.8 1.8 3.2-3.4" stroke="#FFFBF5" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </svg>
      );
    case 'gf_berry_galette':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M8 35h48l-6 15H14L8 35z" fill="#B5753C" />
          <ellipse cx="32" cy="35" rx="24" ry="8" fill="#E8C79B" stroke="#9B602D" strokeWidth="3" />
          <circle cx="24" cy="32" r="4.5" fill="#D62849" />
          <circle cx="33" cy="30" r="4.5" fill="#3B4F9E" />
          <circle cx="40" cy="33" r="4" fill="#E13B56" />
          <circle cx="50" cy="14" r="6" fill="#254B41" />
          <path d="M47.5 14l1.8 1.8 3.2-3.4" stroke="#FFFBF5" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </svg>
      );
    case 'gf_coconut_cupcake':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M16 34h32l-5 20H21l-5-20z" fill="#3B6D5F" />
          <path d="M22 34l3 20M32 34v20M42 34l-3 20" stroke="#254B41" strokeWidth="2" />
          <path d="M14 34c0-10 8-16 18-16s18 6 18 16H14z" fill="#F3D89A" />
          <path d="M18 28c0-9 6-14 14-14s14 5 14 14H18z" fill="#FFFDF7" />
          <circle cx="27" cy="20" r="2" fill="#E5A024" />
          <circle cx="36" cy="21" r="2" fill="#E5A024" />
          <circle cx="50" cy="14" r="6" fill="#254B41" />
          <path d="M47.5 14l1.8 1.8 3.2-3.4" stroke="#FFFBF5" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </svg>
      );
  }
}
