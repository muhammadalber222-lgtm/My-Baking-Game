import { ChefHat, X } from 'lucide-react';
import { UISnapshot } from '../game/types';

interface TutorialGuideProps {
  snapshot: UISnapshot;
  onDismiss: () => void;
}

interface StepInfo {
  stepNumber: number;
  title: string;
  body: string;
}

function getTutorialStep(snapshot: UISnapshot): StepInfo | null {
  switch (snapshot.phase) {
    case 'ORDER':
      return {
        stepNumber: 1,
        title: 'Read the Order Ticket',
        body: 'Check the oven temperature, frosting flavor, and toppings, then tap Start Prepping.',
      };
    case 'PREP_MIX':
      if (!snapshot.allIngredientsAdded) {
        return {
          stepNumber: 2,
          title: 'Add Ingredients to the Bowl',
          body: 'Drag each ingredient on the counter over the bowl until all recipe items are inside.',
        };
      }
      if (snapshot.smoothness < 80) {
        return {
          stepNumber: 2,
          title: 'Mix the Batter Smooth',
          body: 'Grab the electric mixer and swirl in circles inside the bowl until the bar turns green, then tap Pour.',
        };
      }
      return {
        stepNumber: 2,
        title: 'Batter Ready!',
        body: 'Nice mixing! Tap Pour in the bottom bar to move to the baking mold.',
      };
    case 'POUR':
      return {
        stepNumber: 3,
        title: 'Pour Into the Baking Pan',
        body:
          snapshot.pourProgress >= 80
            ? 'Great pour! Tap Oven in the bottom bar to start baking.'
            : 'Drag the mixing bowl right above the baking mold and hold until it fills up.',
      };
    case 'BAKE':
      if (snapshot.bakeFinished) {
        return {
          stepNumber: 4,
          title: 'Fresh Out of the Oven!',
          body: 'Tap Decorate to frost your bake — or tap Bake More if you pulled it out too early.',
        };
      }
      if (!snapshot.panInOven) {
        return {
          stepNumber: 4,
          title: 'Slide Pan Into the Oven',
          body: 'Drag the filled pan onto the metal rack inside the oven.',
        };
      }
      if (!snapshot.ovenDoorClosed || snapshot.ovenTemp === 0) {
        return {
          stepNumber: 4,
          title: 'Set Heat & Close Door',
          body: 'Tap the green highlighted temperature button, then tap Close Door to start baking.',
        };
      }
      return {
        stepNumber: 4,
        title: 'Pull Out at Golden Perfect!',
        body: 'Watch the rising cake — tap Pull Out the moment the status shows Perfect.',
      };
    case 'DECORATE':
      return {
        stepNumber: 5,
        title: 'Frost, Garnish & Serve',
        body: 'Pick the ★ frosting, tap Coat (or pipe by hand), switch to Toppings to place garnishes, then tap Serve!',
      };
    default:
      return null;
  }
}

export function TutorialGuide({ snapshot, onDismiss }: TutorialGuideProps) {
  const step = getTutorialStep(snapshot);
  if (!step || snapshot.isPaused) return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 top-16 sm:top-20 z-20 flex justify-center px-3 safe-area-x panel-enter">
      <div className="pointer-events-auto w-full max-w-md bg-[#2B1D16]/94 backdrop-blur-md border border-[#E5C79E]/45 text-[#FFFBF5] rounded-2xl px-3.5 py-2.5 shadow-xl flex items-start gap-2.5">
        <div className="w-8 h-8 rounded-lg bg-[#D94668] text-white flex items-center justify-center shrink-0 mt-0.5">
          <ChefHat className="w-4 h-4" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#FCE38A]">
            <span>Quick Guide · Step {step.stepNumber}/5</span>
          </div>
          <p className="text-xs sm:text-sm font-bold leading-snug text-white mt-0.5">
            {step.title}
          </p>
          <p className="text-[11px] sm:text-xs text-[#F5E6D3] leading-snug mt-0.5">
            {step.body}
          </p>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Skip tutorial guide"
          className="min-w-[44px] min-h-[44px] -mr-1.5 -mt-1 flex items-center justify-center rounded-xl text-[#EBD6BC] hover:bg-white/10 transition-colors shrink-0 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
