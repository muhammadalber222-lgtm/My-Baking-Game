import { sound } from './audio';
import {
  CUSTOMERS,
  FROSTING_ORDER,
  FROSTINGS,
  INGREDIENTS,
  RECIPES,
  TOPPING_ORDER,
  TOPPINGS,
  generateCustomerOrder,
  getLevelDef,
} from './recipes';
import {
  BOWL_CENTER,
  OVEN_CHAMBER,
  OVEN_DIAL,
  POUR_MOLD_CENTER,
  RenderState,
  TURNTABLE_CENTER,
  VIRTUAL_H,
  VIRTUAL_W,
  getToppingTrayPos,
  renderGame,
} from './renderer';
import { applyOrderToDailyProgress } from './challenges';
import { xpForNextLevel } from './storage';
import { BAKERY_THEMES, THEME_ORDER } from './themes';
import {
  CustomerOrder,
  DialogueMessage,
  DragItem,
  FrostingDot,
  FrostingId,
  GameMode,
  GamePhase,
  IncomingPhoneOrder,
  IngredientId,
  Particle,
  PlacedTopping,
  RecipeId,
  SaveData,
  ScoreBreakdown,
  ToppingId,
  UISnapshot,
  VenueId,
  WaitingCustomer,
} from './types';
import { voice } from './voice';
import { FESTIVALS, getVenueForLevel, isVenueUnlocked } from './worlds';

type SnapshotListener = (snapshot: UISnapshot) => void;
type SaveListener = (save: SaveData) => void;

const DRY_INGREDIENTS: IngredientId[] = ['flour', 'sugar', 'cocoa', 'baking_powder'];

const DESKTOP_LEFT_TRAY_SLOTS = [
  { x: 155, y: 462 },
  { x: 303, y: 462 },
  { x: 155, y: 584 },
  { x: 303, y: 584 },
];

const DESKTOP_RIGHT_TRAY_SLOTS = [
  { x: 977, y: 462 },
  { x: 1125, y: 462 },
  { x: 977, y: 584 },
  { x: 1125, y: 584 },
];

const PORTRAIT_SLOTS = [
  { x: 468, y: 248 },
  { x: 582, y: 248 },
  { x: 698, y: 248 },
  { x: 812, y: 248 },
  { x: 468, y: 626 },
  { x: 576, y: 626 },
  { x: 684, y: 626 },
  { x: 760, y: 342 },
];

const WHISK_HOME = { x: 842, y: 326 };
const PORTRAIT_WHISK_HOME = { x: 814, y: 616 };

export class BakingGameEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private rafId: number | null = null;
  private lastTimestamp = 0;

  // Viewport transform from CSS canvas pixels to virtual 1280x720
  private viewScale = 1;
  private viewOffsetX = 0;
  private viewOffsetY = 0;
  private cssW = 1280;
  private cssH = 720;
  private isPortrait = false;

  // Game & save state
  private save: SaveData;
  private onSnapshot: SnapshotListener;
  private onSaveChange: SaveListener;
  private lastEmitTime = 0;
  private forceEmit = true;

  private phase: GamePhase = 'HUB';
  private gameMode: GameMode = 'career';
  private isPaused = false;
  private time = 0;
  private selectedRecipeId: RecipeId = 'vanilla_cupcake';
  private selectedStageLevel = 1;
  private rushTimeLeftSec: number | null = null;
  private order: CustomerOrder | null = null;
  private waitingCustomers: WaitingCustomer[] = [];
  private ordersStartedCount = 0;

  // Combo / Fever Mode & Endless Rush state
  private comboStreak = 0;
  private endlessHearts = 3;
  private endlessScore = 0;
  private endlessOrdersServed = 0;
  private lastScatterPt: { x: number; y: number } | null = null;

  // Spoken dialogue & urgent phone delivery state
  private activeDialogue: DialogueMessage | null = null;
  private dialogueTimer = 0;
  private dialogueIdCounter = 1;
  private queuedChefReply: { text: string; delaySec: number; mood: DialogueMessage['mood'] } | null = null;
  private incomingCall: IncomingPhoneOrder | null = null;
  private nextPhoneCallTimer = 22;
  private phoneRingCount = 0;
  private phoneRingRepeatTimer = 0;
  private impatientWarnedHalf = false;
  private impatientWarnedLow = false;
  private burntWarned = false;

  // Prep & Mix
  private ingredients: DragItem[] = [];
  private ingredientsAdded: IngredientId[] = [];
  private whisk: DragItem = {
    kind: 'whisk',
    id: 'whisk',
    x: WHISK_HOME.x,
    y: WHISK_HOME.y,
    homeX: WHISK_HOME.x,
    homeY: WHISK_HOME.y,
    vx: 0,
    vy: 0,
    tilt: 0.25,
  };
  private smoothness = 0;
  private batterAngle = 0;
  private batterSpinVel = 0;
  private prevWhiskAngle: number | null = null;
  private eggCrackEffect = { active: false, progress: 0, x: 0, y: 0 };
  private pourStreamEffect = { active: false, color: '#FFFFFF', x: 0, y: 0, timer: 0 };
  private customHint = '';
  private customHintTimer = 0;

  // Pour
  private pourBowl: DragItem = {
    kind: 'bowl',
    id: 'bowl',
    x: 340,
    y: 380,
    homeX: 340,
    homeY: 380,
    vx: 0,
    vy: 0,
    tilt: 0,
  };
  private pourProgress = 0;
  private isPouringBatter = false;

  // Bake
  private ovenPan: DragItem = {
    kind: 'pan',
    id: 'pan',
    x: 215,
    y: 525,
    homeX: 215,
    homeY: 525,
    vx: 0,
    vy: 0,
    tilt: 0,
  };
  private panInOven = false;
  private ovenDoorClosed = false;
  private ovenDoorAnim = 0;
  private ovenTemp: 0 | 160 | 180 | 200 = 0;
  private lastBakeTemp: 0 | 160 | 180 | 200 = 180;
  private bakeProgress = 0;
  private bakeFinished = false;
  private bakeTimerSec = 0;
  private lastTickSecond = -1;
  private perfectChimePlayed = false;

  // Decorate
  private turntableAngle = 0;
  private turntableSpinning = false;
  private turntableSpeed = 0.45; // rad/s
  private activeTool: 'pipe' | 'topping' = 'pipe';
  private selectedFrosting: FrostingId = 'strawberry';
  private selectedTopping: ToppingId | null = null;
  private pipeBrushSize: 'wide' | 'fine' = 'wide';
  private frostingDots: FrostingDot[] = [];
  private frostingStrokeSizes: number[] = [];
  private currentStrokeCount = 0;
  private lastPipeLocal: { lx: number; ly: number } | null = null;
  private placedToppings: PlacedTopping[] = [];
  private decorUndoStack: Array<'stroke' | 'topping'> = [];
  private draggingTopping: { id: ToppingId; x: number; y: number } | null = null;

  // Serve
  private score: ScoreBreakdown | null = null;

  // Pointer & dragging
  private pointerX = VIRTUAL_W / 2;
  private pointerY = VIRTUAL_H / 2;
  private pointerDown = false;
  private activeDrag: DragItem | null = null;

  // Particles
  private particles: Particle[] = [];

  constructor(
    canvas: HTMLCanvasElement,
    initialSave: SaveData,
    onSnapshot: SnapshotListener,
    onSaveChange: SaveListener
  ) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Could not initialize 2D canvas context');
    this.ctx = context;
    this.save = initialSave;
    this.selectedStageLevel = Math.max(1, initialSave.highestStageUnlocked);
    this.onSnapshot = onSnapshot;
    this.onSaveChange = onSaveChange;
    sound.setMuted(initialSave.muted);
    sound.setMusicMuted(initialSave.musicMuted);
    sound.setTrack(initialSave.musicTrackId, false);
    sound.setAutoCycle(initialSave.musicAutoCycle);
    voice.setMuted(initialSave.voiceMuted);

    this.initWaitingCustomers();
    this.resetIngredients();
    this.bindEvents();
    this.handleResize();
    this.startLoop();
    this.emitSnapshot(true);
  }

  public destroy(): void {
    sound.setOvenHum(0, true);
    voice.stop();
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    window.removeEventListener('resize', this.handleResize);
    this.canvas.removeEventListener('pointerdown', this.handlePointerDown);
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerup', this.handlePointerUp);
    window.removeEventListener('pointercancel', this.handlePointerUp);
  }

  public updateSave(nextSave: SaveData): void {
    this.save = nextSave;
    sound.setMuted(nextSave.muted);
    sound.setMusicMuted(nextSave.musicMuted);
    sound.setTrack(nextSave.musicTrackId, false);
    sound.setAutoCycle(nextSave.musicAutoCycle);
    voice.setMuted(nextSave.voiceMuted);
    this.forceEmit = true;
  }

  public setSelectedRecipe(recipeId: RecipeId): void {
    if (!this.save.unlockedRecipes.includes(recipeId)) return;
    this.selectedRecipeId = recipeId;
    sound.playClick();
    this.emitSnapshot(true);
  }

  public setSelectedStageLevel(stageLevel: number): void {
    const clamped = Math.max(1, Math.min(this.save.highestStageUnlocked, Math.floor(stageLevel)));
    this.selectedStageLevel = clamped;
    sound.playClick();
    this.emitSnapshot(true);
  }

  public startNewOrder(useSelectedRecipe = false, overrideStageLevel?: number): void {
    sound.unlock();
    sound.playClick();
    this.gameMode = 'career';

    // Rotate café theme background turn-by-turn automatically when Auto-Change is enabled!
    if (this.ordersStartedCount > 0 && this.save.autoChangeTheme) {
      const curIdx = THEME_ORDER.indexOf(this.save.themeId);
      const nextTheme = THEME_ORDER[(curIdx + 1) % THEME_ORDER.length];
      this.save = { ...this.save, themeId: nextTheme };
      this.onSaveChange(this.save);
    }
    this.ordersStartedCount++;

    const targetStage = overrideStageLevel
      ? Math.max(1, Math.min(this.save.highestStageUnlocked, Math.floor(overrideStageLevel)))
      : Math.max(1, Math.min(this.save.highestStageUnlocked, this.selectedStageLevel));
    this.selectedStageLevel = targetStage;

    // Auto-sync venue map to the selected stage's venue if unlocked
    const stageVenue = getVenueForLevel(targetStage);
    if (stageVenue !== this.save.venueId && isVenueUnlocked(stageVenue, this.save.highestStageUnlocked)) {
      this.save = { ...this.save, venueId: stageVenue };
      this.onSaveChange(this.save);
    }

    // Strictly line-wise FIFO: Customer #1 steps up to the counter; everyone behind moves up 1 seat!
    const nextUp = this.popNextWaitingCustomer();

    this.isPaused = false;
    this.incomingCall = null;
    this.impatientWarnedHalf = false;
    this.impatientWarnedLow = false;
    this.burntWarned = false;
    this.queuedChefReply = null;

    const preferred = useSelectedRecipe ? this.selectedRecipeId : null;
    this.order = generateCustomerOrder(
      this.save.unlockedRecipes,
      preferred,
      this.save.upgrades.ovenLevel,
      targetStage,
      nextUp?.customer,
      this.save.upgrades.patienceLevel ?? 1
    );
    this.selectedRecipeId = this.order.recipeId;
    this.rushTimeLeftSec = this.order.rushTimerSec;
    this.phase = 'ORDER';
    this.score = null;
    this.particles = [];
    this.updateViewportCamera();
    if (this.order.isMysteryVip) {
      sound.playVipFanfare();
      this.spawnSparkleBurst(325, 290, 22, '#FCD34D');
    }
    this.speakCustomerOrder(this.order);
    this.emitSnapshot(true);
  }

  public startEndlessRush(): void {
    sound.unlock();
    sound.playFeverActivate();
    this.gameMode = 'endless';
    this.endlessHearts = 3;
    this.endlessScore = 0;
    this.endlessOrdersServed = 0;
    this.comboStreak = 0;
    this.nextEndlessOrder();
  }

  public nextEndlessOrder(): void {
    if (this.endlessHearts <= 0) {
      this.startEndlessRush();
      return;
    }
    this.gameMode = 'endless';
    const nextUp = this.popNextWaitingCustomer();
    this.isPaused = false;
    this.incomingCall = null;
    this.impatientWarnedHalf = false;
    this.impatientWarnedLow = false;
    this.burntWarned = false;
    this.queuedChefReply = null;

    const orderNum = this.endlessOrdersServed + 1;
    this.order = generateCustomerOrder(
      this.save.unlockedRecipes,
      null,
      this.save.upgrades.ovenLevel,
      Math.min(45, this.save.highestStageUnlocked),
      nextUp?.customer,
      this.save.upgrades.patienceLevel ?? 1,
      { isEndless: true, endlessOrderNum: orderNum }
    );
    this.selectedRecipeId = this.order.recipeId;
    this.rushTimeLeftSec = this.order.rushTimerSec;
    this.phase = 'ORDER';
    this.score = null;
    this.particles = [];
    this.updateViewportCamera();
    if (this.order.isMysteryVip) {
      sound.playVipFanfare();
      this.spawnSparkleBurst(325, 290, 22, '#FCD34D');
    }
    this.speakCustomerOrder(this.order);
    this.emitSnapshot(true);
  }

  public usePatienceBoost(): void {
    const boosts = this.save.boosts;
    if (!boosts || boosts.patienceBoosts <= 0 || this.rushTimeLeftSec === null) return;
    this.rushTimeLeftSec += 20;
    this.impatientWarnedHalf = false;
    this.impatientWarnedLow = false;
    const updated: SaveData = {
      ...this.save,
      boosts: { ...boosts, patienceBoosts: boosts.patienceBoosts - 1 },
    };
    this.save = updated;
    this.onSaveChange(updated);
    sound.playOvenPerfectChime();
    this.showTempHint('+20s Patience Boost activated! Take a calm breath, Chef.');
    this.emitSnapshot(true);
  }

  public useFreeFrostingBoost(): void {
    const boosts = this.save.boosts;
    if (this.phase !== 'DECORATE' || !boosts || boosts.freeFrostingCoats <= 0) return;
    if (this.order) {
      this.selectedFrosting = this.order.frostingId;
    }
    this.applyBaseFrosting();
    const updated: SaveData = {
      ...this.save,
      boosts: { ...boosts, freeFrostingCoats: boosts.freeFrostingCoats - 1 },
    };
    this.save = updated;
    this.onSaveChange(updated);
    this.showTempHint('Free Royal Frosting Coat applied cleanly!');
    this.emitSnapshot(true);
  }

  public useFreeSprinklesBoost(): void {
    const boosts = this.save.boosts;
    if (this.phase !== 'DECORATE' || !boosts || boosts.freeSprinkles <= 0) return;
    const count = 3;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + 0.4;
      const r = TURNTABLE_CENTER.cakeRadius * 0.46;
      this.placeToppingAtScreenPoint(
        'sprinkles',
        TURNTABLE_CENTER.x + Math.cos(a) * r,
        TURNTABLE_CENTER.y + Math.sin(a) * r
      );
    }
    sound.playSprinkleBurst();
    const updated: SaveData = {
      ...this.save,
      boosts: { ...boosts, freeSprinkles: boosts.freeSprinkles - 1 },
    };
    this.save = updated;
    this.onSaveChange(updated);
    this.showTempHint('Free Rainbow Sprinkles showered on top!');
    this.emitSnapshot(true);
  }

  public triggerIncomingPhoneCall(force = false): void {
    if (this.incomingCall && !force) return;
    sound.unlock();
    const targetStage = Math.max(1, Math.min(this.save.highestStageUnlocked, this.selectedStageLevel));
    const pool = this.save.unlockedRecipes;
    const recipeId = pool[Math.floor(Math.random() * pool.length)] ?? 'vanilla_cupcake';
    const recipe = RECIPES[recipeId];
    const frostingId = FROSTING_ORDER[Math.floor(Math.random() * FROSTING_ORDER.length)] ?? recipe.defaultFrosting;
    const customer = CUSTOMERS[Math.floor(Math.random() * CUSTOMERS.length)];
    const levelDef = getLevelDef(targetStage);
    const rewardCoins = Math.round(recipe.baseCoins * levelDef.coinMultiplier * 1.15);
    const bonusCoins = Math.max(25, Math.round(rewardCoins * 0.45));
    const urgentNotes = [
      'Surprise party starts in 20 minutes — please bake and send express!',
      'VIP family dinner arriving now! Need this dessert delivered super fast!',
      'Office celebration right now — willing to pay huge express bonus!',
      'Anniversary surprise! Please rush this fresh cake straight to our door!',
    ];

    this.incomingCall = {
      id: `call-${Date.now()}`,
      customer,
      recipeId,
      frostingId,
      rewardCoins,
      bonusCoins,
      urgentNote: urgentNotes[Math.floor(Math.random() * urgentNotes.length)],
      stageLevel: targetStage,
    };
    this.phoneRingCount = 1;
    this.phoneRingRepeatTimer = 6.2;
    sound.playPhoneRing();
    this.emitSnapshot(true);
  }

  public answerPhoneCall(): void {
    if (!this.incomingCall) return;
    const call = this.incomingCall;
    this.incomingCall = null;
    sound.unlock();
    sound.playClick();

    this.isPaused = false;
    this.impatientWarnedHalf = false;
    this.impatientWarnedLow = false;
    this.burntWarned = false;
    this.queuedChefReply = null;
    this.selectedStageLevel = call.stageLevel;

    this.order = generateCustomerOrder(
      this.save.unlockedRecipes,
      call.recipeId,
      this.save.upgrades.ovenLevel,
      call.stageLevel,
      call.customer,
      this.save.upgrades.patienceLevel ?? 1,
      { isPhoneDelivery: true, frostingOverride: call.frostingId }
    );
    this.selectedRecipeId = this.order.recipeId;
    this.rushTimeLeftSec = this.order.rushTimerSec;
    this.phase = 'ORDER';
    this.score = null;
    this.particles = [];
    this.updateViewportCamera();
    this.speakCustomerOrder(this.order);
    this.emitSnapshot(true);
  }

  public declinePhoneCall(): void {
    if (!this.incomingCall) return;
    this.incomingCall = null;
    this.nextPhoneCallTimer = 42;
    sound.playClick();
    this.emitSnapshot(true);
  }

  public replayActiveDialogue(): void {
    if (!this.activeDialogue) return;
    sound.unlock();
    if (this.activeDialogue.role === 'chef') {
      voice.speakChef(this.activeDialogue.text);
    } else if (this.order) {
      voice.speakCustomer(this.order.customer, this.activeDialogue.text, this.activeDialogue.mood === 'urgent');
    }
  }

  public setPaused(paused: boolean): void {
    const canPause =
      this.phase === 'PREP_MIX' ||
      this.phase === 'POUR' ||
      this.phase === 'BAKE' ||
      this.phase === 'DECORATE';
    if (!canPause && paused) return;
    this.isPaused = paused;
    this.pointerDown = false;
    this.activeDrag = null;
    this.draggingTopping = null;
    if (paused) {
      sound.setOvenHum(0, false);
    } else if (
      this.phase === 'BAKE' &&
      this.panInOven &&
      this.ovenDoorClosed &&
      this.ovenTemp > 0 &&
      !this.bakeFinished
    ) {
      sound.setOvenHum(this.ovenTemp, false);
    }
    this.emitSnapshot(true);
  }

  public restartCurrentOrder(): void {
    const stage = this.order?.stageLevel ?? this.selectedStageLevel;
    sound.setOvenHum(0, true);
    this.isPaused = false;
    if (this.gameMode === 'endless') {
      this.startEndlessRush();
    } else {
      this.startNewOrder(true, stage);
    }
  }

  public returnToHub(): void {
    sound.setOvenHum(0, true);
    voice.stop();
    sound.playClick();
    this.isPaused = false;
    this.gameMode = 'career';
    this.phase = 'HUB';
    this.activeDrag = null;
    this.draggingTopping = null;
    this.pointerDown = false;
    this.queuedChefReply = null;
    this.nextPhoneCallTimer = 18;
    this.updateViewportCamera();
    this.emitSnapshot(true);
  }

  public acceptOrderAndStartPrep(): void {
    if (!this.order) return;
    sound.playClick();
    this.phase = 'PREP_MIX';
    this.updateViewportCamera();
    this.resetIngredients();
    this.smoothness = 0;
    this.batterAngle = 0;
    this.batterSpinVel = 0;
    this.prevWhiskAngle = null;
    this.eggCrackEffect = { active: false, progress: 0, x: 0, y: 0 };
    this.pourStreamEffect = { active: false, color: '#FFFFFF', x: 0, y: 0, timer: 0 };
    this.customHint = '';

    const recipe = RECIPES[this.order.recipeId];
    const reply = this.order.isPhoneDelivery
      ? `Right away, ${this.order.customer.name}! Your express ${recipe.name} delivery is going straight into our kitchen!`
      : `Welcome, ${this.order.customer.name}! I'll bake your ${recipe.name} fresh and golden right away!`;
    this.sayDialogue('Head Chef', 'chef', reply, 'happy', 4.6);
    this.emitSnapshot(true);
  }

  public advanceToPour(): void {
    sound.playClick();
    this.phase = 'POUR';
    this.updateViewportCamera();
    this.pourProgress = 0;
    this.isPouringBatter = false;
    this.activeDrag = null;
    const bowlStart = this.isPortrait ? { x: 565, y: 300 } : { x: 340, y: 380 };
    this.pourBowl = {
      kind: 'bowl',
      id: 'bowl',
      x: bowlStart.x,
      y: bowlStart.y,
      homeX: bowlStart.x,
      homeY: bowlStart.y,
      vx: 0,
      vy: 0,
      tilt: 0,
    };
    this.emitSnapshot(true);
  }

  public advanceToBake(): void {
    sound.playClick();
    sound.setOvenHum(0, false);
    this.phase = 'BAKE';
    this.updateViewportCamera();
    this.activeDrag = null;
    this.panInOven = false;
    this.ovenDoorClosed = false;
    this.ovenDoorAnim = 0;
    this.ovenTemp = 0;
    this.lastBakeTemp = this.order?.targetTemp ?? 180;
    this.bakeProgress = 0;
    this.bakeFinished = false;
    this.bakeTimerSec = 0;
    this.lastTickSecond = -1;
    this.perfectChimePlayed = false;
    const panHome = this.isPortrait ? { x: 650, y: 632 } : { x: 215, y: 525 };
    this.ovenPan = {
      kind: 'pan',
      id: 'pan',
      x: panHome.x,
      y: panHome.y,
      homeX: panHome.x,
      homeY: panHome.y,
      vx: 0,
      vy: 0,
      tilt: 0,
    };
    this.emitSnapshot(true);
  }

  public setOvenTemperature(temp: 0 | 160 | 180 | 200): void {
    if (this.phase !== 'BAKE') return;
    if (this.bakeFinished) {
      // Clicking a temperature while the cake is resting on the rack puts it right back in at that temp!
      if (temp > 0) {
        this.lastBakeTemp = temp;
        this.putCakeBackInOven();
      }
      return;
    }
    this.ovenTemp = temp;
    if (temp > 0) {
      this.lastBakeTemp = temp;
    }
    sound.playDialClick();
    sound.setOvenHum(this.ovenTemp, this.ovenDoorClosed);
    this.emitSnapshot(true);
  }

  public toggleOvenDoor(): void {
    if (this.phase !== 'BAKE') return;
    if (this.panInOven && this.ovenDoorClosed && this.bakeProgress > 0.05) {
      // Pull cake out of the oven!
      this.pullCakeOutOfOven();
      return;
    }
    if (!this.panInOven && !this.ovenDoorClosed) {
      this.showTempHint('Drag the baking pan onto the oven rack first!');
      sound.playClick();
      return;
    }
    const wasHot = this.ovenTemp > 0;
    this.ovenDoorClosed = !this.ovenDoorClosed;
    sound.playOvenDoor(this.ovenDoorClosed, wasHot);
    sound.setOvenHum(this.ovenTemp, this.ovenDoorClosed);
    this.emitSnapshot(true);
  }

  public pullCakeOutOfOven(): void {
    if (this.phase !== 'BAKE' || !this.panInOven || this.bakeFinished) return;
    if (this.ovenTemp > 0) {
      this.lastBakeTemp = this.ovenTemp;
    }
    this.ovenDoorClosed = false;
    this.panInOven = false;
    this.bakeFinished = true;
    this.ovenTemp = 0;
    sound.setOvenHum(0, false);
    const rackPos = this.isPortrait ? { x: 650, y: 632 } : { x: 1060, y: 535 };
    this.ovenPan.x = rackPos.x;
    this.ovenPan.y = rackPos.y;
    this.ovenPan.homeX = rackPos.x;
    this.ovenPan.homeY = rackPos.y;
    sound.playOvenDoor(false, true);
    sound.playOvenDing();

    const status = this.getBakeStatus();
    if (status === 'Perfect') {
      this.spawnSparkleBurst(rackPos.x, rackPos.y - 20, 22, '#FCD34D');
    } else if (status === 'Burnt') {
      this.spawnSmoke(rackPos.x, rackPos.y - 30, 14);
    }
    this.emitSnapshot(true);
  }

  public putCakeBackInOven(): void {
    if (this.phase !== 'BAKE' || !this.bakeFinished) return;
    // Slide pan right back onto the oven rack and resume baking from exact progress (unlimited times!)
    this.bakeFinished = false;
    this.panInOven = true;
    this.ovenDoorClosed = true;
    this.ovenTemp = this.lastBakeTemp || this.order?.targetTemp || 180;
    this.ovenPan.x = OVEN_CHAMBER.x + OVEN_CHAMBER.w / 2;
    this.ovenPan.y = OVEN_CHAMBER.y + OVEN_CHAMBER.h - 46;
    sound.playRackClink();
    sound.playOvenDoor(true, true);
    sound.setOvenHum(this.ovenTemp, true);
    this.showTempHint('Back in the oven! Pull it out right inside the green Perfect zone.');
    this.emitSnapshot(true);
  }

  public rebakeFreshCake(): void {
    if (this.phase !== 'BAKE') return;
    // Toss the burnt cake and start a brand-new raw batter pan immediately!
    const smokeX = this.panInOven ? OVEN_CHAMBER.x + OVEN_CHAMBER.w / 2 : this.ovenPan.x;
    const smokeY = this.panInOven ? OVEN_CHAMBER.y + 110 : this.ovenPan.y - 24;
    this.spawnSmoke(smokeX, smokeY, 16);

    sound.setOvenHum(0, false);
    sound.playTossBurnt();

    this.panInOven = false;
    this.ovenDoorClosed = false;
    this.ovenTemp = 0;
    this.bakeProgress = 0;
    this.bakeFinished = false;
    this.bakeTimerSec = 0;
    this.lastTickSecond = -1;
    this.perfectChimePlayed = false;
    this.burntWarned = false;

    const panHome = this.isPortrait ? { x: 650, y: 632 } : { x: 215, y: 525 };
    this.ovenPan = {
      kind: 'pan',
      id: 'pan',
      x: panHome.x,
      y: panHome.y,
      homeX: panHome.x,
      homeY: panHome.y,
      vx: 0,
      vy: 0,
      tilt: 0,
    };
    this.spawnSparkleBurst(panHome.x, panHome.y - 16, 16, '#FCD34D');
    this.showTempHint('Fresh batter pan ready! Slide it into the oven and pull out in the green Perfect zone.');
    this.sayDialogue(
      'Head Chef',
      'chef',
      "No worries at all! I tossed the burnt pan and poured fresh batter — let's bake it golden!",
      'happy',
      4.5
    );
    this.emitSnapshot(true);
  }

  public advanceToDecorate(): void {
    sound.setOvenHum(0, true);
    sound.playClick();
    this.phase = 'DECORATE';
    this.updateViewportCamera();
    this.activeDrag = null;
    this.draggingTopping = null;
    this.turntableAngle = 0;
    this.turntableSpinning = false;
    this.turntableSpeed = 0.45;
    this.activeTool = 'pipe';
    this.selectedFrosting = this.order?.frostingId ?? 'strawberry';
    this.selectedTopping = null;
    this.pipeBrushSize = 'wide';
    this.frostingDots = [];
    this.frostingStrokeSizes = [];
    this.placedToppings = [];
    this.decorUndoStack = [];
    this.lastPipeLocal = null;
    this.emitSnapshot(true);
  }

  public setSelectedFrosting(id: FrostingId): void {
    this.selectedFrosting = id;
    this.activeTool = 'pipe';
    this.selectedTopping = null;
    sound.playClick();
    this.emitSnapshot(true);
  }

  public selectToppingTool(id: ToppingId): void {
    this.activeTool = 'topping';
    this.selectedTopping = id;
    sound.playClick();
    this.emitSnapshot(true);
  }

  public setPipeBrushSize(size: 'wide' | 'fine'): void {
    this.pipeBrushSize = size;
    this.activeTool = 'pipe';
    this.selectedTopping = null;
    sound.playClick();
    this.emitSnapshot(true);
  }

  public applyBaseFrosting(): void {
    if (this.phase !== 'DECORATE') return;
    const f = FROSTINGS[this.selectedFrosting];
    let added = 0;
    // Lay down a lush spiral buttercream base coat across the cake
    const maxR = TURNTABLE_CENTER.cakeRadius - 22;
    const totalPoints = 115;
    for (let i = 0; i < totalPoints; i++) {
      const t = i / (totalPoints - 1);
      const r = t * maxR;
      const a = t * Math.PI * 11;
      const lx = Math.cos(a) * r;
      const ly = Math.sin(a) * r;
      this.frostingDots.push({
        lx,
        ly,
        color: f.color,
        highlight: f.highlight,
        shadow: f.shadow,
        radius: 23,
        frostingId: f.id,
      });
      added++;
    }
    this.frostingStrokeSizes.push(added);
    this.decorUndoStack.push('stroke');
    sound.playAutoFrost();
    this.spawnSparkleBurst(TURNTABLE_CENTER.x, TURNTABLE_CENTER.y, 16, f.highlight);
    this.emitSnapshot(true);
  }

  public toggleTurntableSpin(): void {
    this.turntableSpinning = !this.turntableSpinning;
    sound.playClick();
    this.emitSnapshot(true);
  }

  public setTurntableSpeed(speed: number): void {
    this.turntableSpeed = speed;
    this.turntableSpinning = speed > 0;
    sound.playClick();
    this.emitSnapshot(true);
  }

  public undoDecoration(): void {
    const last = this.decorUndoStack.pop();
    if (!last) return;
    sound.playClick();
    if (last === 'topping') {
      this.placedToppings.pop();
    } else if (last === 'stroke') {
      const count = this.frostingStrokeSizes.pop() ?? 0;
      if (count > 0) {
        this.frostingDots.splice(Math.max(0, this.frostingDots.length - count), count);
      }
    }
    this.emitSnapshot(true);
  }

  public clearDecorations(): void {
    sound.playClick();
    this.frostingDots = [];
    this.frostingStrokeSizes = [];
    this.placedToppings = [];
    this.decorUndoStack = [];
    this.emitSnapshot(true);
  }

  public serveCake(): void {
    if (!this.order) return;
    this.phase = 'SERVE';
    this.updateViewportCamera();
    this.pointerDown = false;
    this.draggingTopping = null;
    this.lastScatterPt = null;

    const score = this.evaluateOrder();
    this.score = score;

    // Combo / Fever Mode tracking (3 consecutive perfect = x2, 5+ = x3 Fever Mode!)
    const isPerfectOrder = score.stars >= 4 && score.bakingStatus !== 'Burnt';
    const prevCombo = this.comboStreak;
    if (isPerfectOrder) {
      this.comboStreak += 1;
    } else {
      this.comboStreak = 0;
    }
    const comboMult = this.comboStreak >= 5 ? 3 : this.comboStreak >= 3 ? 2 : 1;
    const feverActive = this.comboStreak >= 5;
    const justEnteredComboOrFever =
      (prevCombo < 3 && this.comboStreak >= 3) || (prevCombo < 5 && this.comboStreak >= 5);
    const feverActivatedNow = prevCombo < 5 && this.comboStreak >= 5;

    if (comboMult > 1) {
      score.comboMultiplier = comboMult;
      score.feverActive = feverActive;
      score.coinsEarned = Math.round(score.coinsEarned * comboMult);
    }

    // No-burn streak tracking
    const nextNoBurnStreak =
      score.bakingStatus === 'Burnt' ? 0 : isPerfectOrder ? (this.save.noBurnStreak ?? 0) + 1 : this.save.noBurnStreak ?? 0;

    // Endless Rush Mode scoring & heart loss
    let nextEndlessHigh = this.save.endlessHighScore ?? 0;
    let nextEndlessBestOrders = this.save.endlessBestOrders ?? 0;
    if (this.gameMode === 'endless') {
      const passedEndless = score.stars >= 3 && score.bakingStatus !== 'Burnt';
      if (passedEndless) {
        this.endlessOrdersServed += 1;
        const pointsGained =
          Math.round(score.totalPct * comboMult) +
          (score.vipDoubleCoins ? 160 : 0) +
          (score.beatRushTimer ? 40 : 0);
        this.endlessScore += pointsGained;
        score.endlessPointsEarned = pointsGained;
      } else {
        this.endlessHearts = Math.max(0, this.endlessHearts - 1);
        score.endlessHeartLost = true;
      }
      score.endlessGameOver = this.endlessHearts <= 0;
      score.endlessRunScore = this.endlessScore;
      score.endlessOrdersTotal = this.endlessOrdersServed;
      score.endlessHeartsLeft = this.endlessHearts;
      if (this.endlessScore > nextEndlessHigh) {
        nextEndlessHigh = this.endlessScore;
        score.isNewHighScore = true;
      }
      nextEndlessBestOrders = Math.max(nextEndlessBestOrders, this.endlessOrdersServed);
    }

    // Update persistent save data
    let nextXp = this.save.xp + score.xpEarned;
    let nextLevel = this.save.level;
    let leveledUp = false;
    while (nextXp >= xpForNextLevel(nextLevel)) {
      nextXp -= xpForNextLevel(nextLevel);
      nextLevel++;
      leveledUp = true;
    }
    score.leveledUp = leveledUp;

    const nextStreak = score.stars >= 4 ? this.save.currentStreak + 1 : 0;
    const prevBestStars = this.save.recipeStars[this.order.recipeId] ?? 0;
    const prevRecipeHigh = this.save.recipeHighScores?.[this.order.recipeId] ?? 0;
    const prevStageStars = this.save.stageStars[this.order.stageLevel] ?? 0;
    const prevHighScore = this.save.highScores[this.order.stageLevel] ?? 0;
    if (this.gameMode !== 'endless') {
      score.isNewHighScore = score.totalPct > prevHighScore;
    }

    let nextHighestStage = this.save.highestStageUnlocked;
    let unlockedNextStage: number | null = null;
    let unlockedVenue: VenueId | null = null;
    let unlockedRecipeName: string | null = null;
    let nextUnlockedRecipes = [...this.save.unlockedRecipes];
    let nextVenueId = this.save.venueId;

    if (
      this.gameMode === 'career' &&
      score.stars >= 3 &&
      this.order.stageLevel >= this.save.highestStageUnlocked
    ) {
      nextHighestStage = Math.min(45, this.order.stageLevel + 1);
      if (nextHighestStage > this.save.highestStageUnlocked) {
        unlockedNextStage = nextHighestStage;
        this.selectedStageLevel = nextHighestStage;

        // Level-by-level automatic recipe unlock!
        const nextLevelDef = getLevelDef(nextHighestStage);
        if (nextLevelDef.unlockRecipeId && !nextUnlockedRecipes.includes(nextLevelDef.unlockRecipeId)) {
          nextUnlockedRecipes = [...nextUnlockedRecipes, nextLevelDef.unlockRecipeId];
          unlockedRecipeName = RECIPES[nextLevelDef.unlockRecipeId].name;
        }

        // Progressive venue map transformation (Shop -> Grand Restaurant -> Luxury Mall)!
        if (nextHighestStage === 16) {
          unlockedVenue = 'grand_restaurant';
          nextVenueId = 'grand_restaurant';
        } else if (nextHighestStage === 31) {
          unlockedVenue = 'luxury_mall';
          nextVenueId = 'luxury_mall';
        }
      }
    }
    score.unlockedNextStage = unlockedNextStage;
    score.unlockedVenue = unlockedVenue;
    score.unlockedRecipeName = unlockedRecipeName;

    const dailyProgress = applyOrderToDailyProgress(
      this.save,
      this.order,
      score,
      this.placedToppings.length
    );

    const completedVip = Boolean(this.order.isVip && score.stars >= 3 && score.bakingStatus !== 'Burnt');

    const updatedSave: SaveData = {
      ...this.save,
      ...dailyProgress,
      coins: this.save.coins + score.coinsEarned,
      xp: nextXp,
      level: nextLevel,
      highestStageUnlocked: nextHighestStage,
      venueId: nextVenueId,
      unlockedRecipes: nextUnlockedRecipes,
      stageStars:
        this.gameMode === 'career'
          ? {
              ...this.save.stageStars,
              [this.order.stageLevel]: Math.max(prevStageStars, score.stars),
            }
          : this.save.stageStars,
      highScores:
        this.gameMode === 'career'
          ? {
              ...this.save.highScores,
              [this.order.stageLevel]: Math.max(prevHighScore, score.totalPct),
            }
          : this.save.highScores,
      recipeHighScores: {
        ...(this.save.recipeHighScores ?? {}),
        [this.order.recipeId]: Math.max(prevRecipeHigh, score.totalPct),
      },
      ordersServed: this.save.ordersServed + 1,
      currentStreak: nextStreak,
      bestStreak: Math.max(this.save.bestStreak, nextStreak),
      noBurnStreak: nextNoBurnStreak,
      bestNoBurnStreak: Math.max(this.save.bestNoBurnStreak ?? 0, nextNoBurnStreak),
      vipOrdersCompleted: (this.save.vipOrdersCompleted ?? 0) + (completedVip ? 1 : 0),
      feverActivations: (this.save.feverActivations ?? 0) + (feverActivatedNow ? 1 : 0),
      endlessHighScore: nextEndlessHigh,
      endlessBestOrders: nextEndlessBestOrders,
      recipeStars: {
        ...this.save.recipeStars,
        [this.order.recipeId]: Math.max(prevBestStars, score.stars),
      },
      tutorialCompleted: this.save.tutorialCompleted || this.order.stageLevel === 1,
    };
    this.isPaused = false;
    this.save = updatedSave;
    this.onSaveChange(updatedSave);

    if (score.vipDoubleCoins) {
      sound.playVipFanfare();
      this.spawnServeCelebration();
      this.spawnSparkleBurst(325, 340, 28, '#FCD34D');
    } else if (justEnteredComboOrFever) {
      sound.playFeverActivate();
      this.spawnServeCelebration();
    } else {
      sound.playServeFanfare(score.stars);
      if (score.stars >= 4) {
        this.spawnServeCelebration();
      } else if (score.bakingStatus === 'Burnt') {
        this.spawnSmoke(325, 510, 18);
      }
    }

    // Customer speaks their tasting reaction aloud, followed by a warm polite Chef reply!
    const mood: DialogueMessage['mood'] =
      score.stars >= 4 ? 'happy' : score.stars === 3 ? 'neutral' : 'upset';
    this.sayDialogue(
      this.order.customer.name,
      this.order.isPhoneDelivery ? 'phone' : 'customer',
      score.customerReaction,
      mood,
      4.5
    );
    const chefServeReply =
      score.stars >= 4
        ? `Thank you so much, ${this.order.customer.name}! It was our pleasure baking for you — please visit us again soon!`
        : score.stars === 3
        ? `Thank you for your kind feedback, ${this.order.customer.name}! Next time we'll make it pure five-star perfection!`
        : `I am so sorry about that, ${this.order.customer.name}! Let me bake a fresh golden batch on the house next time!`;
    this.queuedChefReply = { text: chefServeReply, delaySec: 3.4, mood: 'happy' };

    this.emitSnapshot(true);
  }

  private handleEndlessTimeout(): void {
    if (!this.order || this.gameMode !== 'endless') return;
    sound.setOvenHum(0, true);
    this.phase = 'SERVE';
    this.updateViewportCamera();
    this.pointerDown = false;
    this.activeDrag = null;
    this.draggingTopping = null;
    this.comboStreak = 0;
    this.endlessHearts = Math.max(0, this.endlessHearts - 1);

    const isGameOver = this.endlessHearts <= 0;
    const nextEndlessHigh = Math.max(this.save.endlessHighScore ?? 0, this.endlessScore);
    const nextEndlessBestOrders = Math.max(this.save.endlessBestOrders ?? 0, this.endlessOrdersServed);

    this.score = {
      mixingPct: Math.round(this.smoothness),
      bakingPct: 0,
      bakingStatus: 'Raw',
      frostingPct: 0,
      frostingColorMatch: false,
      toppingsPct: 0,
      wrongToppingsPenalty: 0,
      totalPct: 0,
      stars: 1,
      passedLevel: false,
      isNewHighScore: this.endlessScore > (this.save.endlessHighScore ?? 0),
      coinsEarned: 0,
      speedBonusCoins: 0,
      festivalBonusCoins: 0,
      expressBonusCoins: 0,
      beatRushTimer: false,
      xpEarned: 5,
      leveledUp: false,
      unlockedNextStage: null,
      unlockedVenue: null,
      unlockedRecipeName: null,
      qualityTier: 'bad',
      customerReaction: `Oh no! I ran out of time waiting for my order and had to dash!`,
      chefComment: isGameOver
        ? 'All 3 hearts used! What a thrilling Endless Rush — try again to top your best score!'
        : `Time ran out! You lost 1 heart (${this.endlessHearts} left). Keep moving fast!`,
      betterLuckMessage: 'Tip: Use your Spin Wheel +20s Patience Boosts whenever the rush gets intense!',
      comboMultiplier: 1,
      feverActive: false,
      endlessGameOver: isGameOver,
      endlessHeartLost: true,
      endlessPointsEarned: 0,
      endlessRunScore: this.endlessScore,
      endlessOrdersTotal: this.endlessOrdersServed,
      endlessHeartsLeft: this.endlessHearts,
    };

    const updatedSave: SaveData = {
      ...this.save,
      endlessHighScore: nextEndlessHigh,
      endlessBestOrders: nextEndlessBestOrders,
      currentStreak: 0,
    };
    this.save = updatedSave;
    this.onSaveChange(updatedSave);
    sound.playServeFanfare(1);
    this.emitSnapshot(true);
  }

  // ===========================================================================
  // INTERNAL LOGIC & PHYSICS
  // ===========================================================================
  private sayDialogue(
    speaker: string,
    role: DialogueMessage['role'],
    text: string,
    mood: DialogueMessage['mood'],
    durationSec = 4.6
  ): void {
    this.activeDialogue = {
      id: this.dialogueIdCounter++,
      speaker,
      role,
      text,
      mood,
    };
    this.dialogueTimer = durationSec;
    this.forceEmit = true;

    if (role === 'chef') {
      voice.speakChef(text);
    } else if (this.order) {
      voice.speakCustomer(this.order.customer, text, mood === 'urgent');
    }
  }

  private speakCustomerOrder(order: CustomerOrder): void {
    const recipe = RECIPES[order.recipeId];
    const frosting = FROSTINGS[order.frostingId];
    const toppingsText = order.toppings
      .map((t) => `${t.count} ${TOPPINGS[t.id].name.toLowerCase()}`)
      .join(' and ');
    const text = order.isPhoneDelivery
      ? `Hello Bakery! This is ${order.customer.name} calling for urgent express delivery! Please send a ${recipe.name} with ${frosting.name} frosting and ${toppingsText} right away!`
      : `Hello Chef! I'd love a ${recipe.name} with ${frosting.name} frosting and ${toppingsText}, please!`;
    this.sayDialogue(
      order.isPhoneDelivery ? `${order.customer.name} (Phone)` : order.customer.name,
      order.isPhoneDelivery ? 'phone' : 'customer',
      text,
      order.isPhoneDelivery ? 'urgent' : 'neutral',
      5.5
    );
  }

  private initWaitingCustomers(): void {
    const shuffled = [...CUSTOMERS].sort(() => Math.random() - 0.5);
    const pool = this.save.unlockedRecipes;
    this.waitingCustomers = [0, 1, 2, 3, 4, 5].map((seatIndex) => ({
      customer: shuffled[seatIndex % shuffled.length],
      seatIndex,
      queueNumber: seatIndex + 1,
      cravingRecipeId: pool[seatIndex % pool.length] ?? 'vanilla_cupcake',
      seed: Math.random(),
      waitSec: (5 - seatIndex) * 14,
    }));
  }

  private popNextWaitingCustomer(): WaitingCustomer | undefined {
    if (this.waitingCustomers.length === 0) {
      this.initWaitingCustomers();
    }
    const nextUp = this.waitingCustomers.shift();
    const seatedNames = new Set(this.waitingCustomers.map((w) => w.customer.name));
    if (nextUp) seatedNames.add(nextUp.customer.name);
    const candidates = CUSTOMERS.filter((c) => !seatedNames.has(c.name));
    const newcomer =
      candidates.length > 0
        ? candidates[Math.floor(Math.random() * candidates.length)]
        : CUSTOMERS[Math.floor(Math.random() * CUSTOMERS.length)];
    const pool = this.save.unlockedRecipes;
    this.waitingCustomers.push({
      customer: newcomer,
      seatIndex: 5,
      queueNumber: 6,
      cravingRecipeId: pool[Math.floor(Math.random() * pool.length)] ?? 'vanilla_cupcake',
      seed: Math.random(),
      waitSec: 0,
    });
    this.waitingCustomers.forEach((w, i) => {
      w.seatIndex = i;
      w.queueNumber = i + 1;
    });
    return nextUp;
  }

  private computeIngredientSlots(ids: IngredientId[]): Record<string, { x: number; y: number }> {
    const result: Record<string, { x: number; y: number }> = {};
    if (this.isPortrait) {
      ids.forEach((id, idx) => {
        result[id] = PORTRAIT_SLOTS[idx % PORTRAIT_SLOTS.length];
      });
      return result;
    }

    // Neatly format Dry Pantry ingredients onto the Left Tray and Fresh & Wet onto the Right Tray!
    const dry: IngredientId[] = [];
    const wet: IngredientId[] = [];
    for (const id of ids) {
      if (DRY_INGREDIENTS.includes(id)) {
        dry.push(id);
      } else {
        wet.push(id);
      }
    }
    // Rebalance if one side exceeds 4 items so every slot stays crisp & uncrowded
    while (wet.length > 4 && dry.length < 4) {
      const moved = wet.pop();
      if (moved) dry.push(moved);
    }
    while (dry.length > 4 && wet.length < 4) {
      const moved = dry.pop();
      if (moved) wet.push(moved);
    }

    dry.forEach((id, idx) => {
      result[id] = DESKTOP_LEFT_TRAY_SLOTS[idx % DESKTOP_LEFT_TRAY_SLOTS.length];
    });
    wet.forEach((id, idx) => {
      result[id] = DESKTOP_RIGHT_TRAY_SLOTS[idx % DESKTOP_RIGHT_TRAY_SLOTS.length];
    });
    return result;
  }

  private resetIngredients(): void {
    const recipe = this.getCurrentRecipe();
    // Show ONLY the active recipe's real baking ingredients neatly organized on the prep trays!
    // At Level 8+, include 1 extra pantry decoy so skilled bakers check the checklist!
    const ids: IngredientId[] = [...recipe.ingredients];
    const stage = this.order?.stageLevel ?? this.selectedStageLevel;
    if (stage >= 8 && ids.length < 8) {
      const allPool: IngredientId[] = [
        'flour',
        'eggs',
        'sugar',
        'milk',
        'butter',
        'cocoa',
        'vanilla',
        'baking_powder',
        'cream',
        'berries',
      ];
      const extras = allPool.filter((x) => !ids.includes(x));
      if (extras.length > 0) {
        ids.push(extras[Math.floor(Math.random() * extras.length)]);
      }
    }

    const posMap = this.computeIngredientSlots(ids);
    const whiskHome = this.isPortrait ? PORTRAIT_WHISK_HOME : WHISK_HOME;
    this.ingredientsAdded = [];
    this.ingredients = ids.map((id) => {
      const pos = posMap[id] ?? { x: 155, y: 462 };
      return {
        kind: 'ingredient',
        id,
        x: pos.x,
        y: pos.y,
        homeX: pos.x,
        homeY: pos.y,
        vx: 0,
        vy: 0,
        tilt: 0,
        added: false,
      };
    });
    this.whisk = {
      kind: 'whisk',
      id: 'whisk',
      x: whiskHome.x,
      y: whiskHome.y,
      homeX: whiskHome.x,
      homeY: whiskHome.y,
      vx: 0,
      vy: 0,
      tilt: 0.25,
    };
  }

  private syncIngredientHomesForOrientation(): void {
    const ids = this.ingredients.map((item) => item.id as IngredientId);
    const posMap = this.computeIngredientSlots(ids);
    const whiskHome = this.isPortrait ? PORTRAIT_WHISK_HOME : WHISK_HOME;
    for (const item of this.ingredients) {
      const pos = posMap[item.id] ?? { x: 155, y: 462 };
      item.homeX = pos.x;
      item.homeY = pos.y;
    }
    this.whisk.homeX = whiskHome.x;
    this.whisk.homeY = whiskHome.y;

    const panHome = this.isPortrait
      ? { x: 650, y: 632 }
      : this.bakeFinished
      ? { x: 1060, y: 535 }
      : { x: 215, y: 525 };
    this.ovenPan.homeX = panHome.x;
    this.ovenPan.homeY = panHome.y;
    if (!this.panInOven && this.activeDrag !== this.ovenPan) {
      this.ovenPan.x = panHome.x;
      this.ovenPan.y = panHome.y;
    }

    const bowlStart = this.isPortrait ? { x: 565, y: 300 } : { x: 340, y: 380 };
    this.pourBowl.homeX = bowlStart.x;
    this.pourBowl.homeY = bowlStart.y;
  }

  private getCurrentRecipe() {
    return RECIPES[this.order?.recipeId ?? this.selectedRecipeId];
  }

  private showTempHint(msg: string): void {
    this.customHint = msg;
    this.customHintTimer = 2.4;
    this.forceEmit = true;
  }

  private bindEvents(): void {
    window.addEventListener('resize', this.handleResize);
    this.canvas.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('pointermove', this.handlePointerMove);
    window.addEventListener('pointerup', this.handlePointerUp);
    window.addEventListener('pointercancel', this.handlePointerUp);
  }

  private updateViewportCamera(): void {
    const cssW = this.cssW;
    const cssH = this.cssH;
    const prevPortrait = this.isPortrait;
    this.isPortrait = cssH > cssW * 1.05 || cssW < 680;

    if (!this.isPortrait) {
      // Desktop / Landscape: show full 1280x720 cozy bakery stage
      this.viewScale = Math.min(cssW / VIRTUAL_W, cssH / VIRTUAL_H);
      this.viewOffsetX = (cssW - VIRTUAL_W * this.viewScale) * 0.5;
      this.viewOffsetY = (cssH - VIRTUAL_H * this.viewScale) * 0.5;
    } else {
      // Mobile Portrait: smart phase-focused zoom so bowl, oven, cake & toppings are 2x-2.8x larger!
      let cx = 640;
      let cy = 420;
      let spanW = 540;
      let spanH = 520;
      let screenCenterY = cssH * 0.45;

      switch (this.phase) {
        case 'HUB':
          cx = 920;
          cy = 435;
          spanW = 620;
          spanH = 520;
          screenCenterY = cssH * 0.25;
          break;
        case 'ORDER':
          cx = 325;
          cy = 345;
          spanW = 460;
          spanH = 440;
          screenCenterY = cssH * 0.26;
          break;
        case 'PREP_MIX':
          cx = 640;
          cy = 442;
          spanW = 540;
          spanH = 520;
          screenCenterY = cssH * 0.48;
          break;
        case 'POUR':
          cx = 665;
          cy = 420;
          spanW = 540;
          spanH = 480;
          screenCenterY = cssH * 0.48;
          break;
        case 'BAKE':
          cx = 650;
          cy = 408;
          spanW = 540;
          spanH = 590;
          screenCenterY = cssH * 0.45;
          break;
        case 'DECORATE':
          cx = TURNTABLE_CENTER.x;
          cy = TURNTABLE_CENTER.y;
          spanW = 470;
          spanH = 470;
          screenCenterY = cssH * 0.46;
          break;
        case 'SERVE':
          cx = 345;
          cy = 435;
          spanW = 475;
          spanH = 490;
          screenCenterY = cssH * 0.27;
          break;
      }

      const usableH = cssH * (this.phase === 'ORDER' || this.phase === 'SERVE' ? 0.44 : 0.72);
      this.viewScale = Math.min((cssW * 0.94) / spanW, usableH / spanH);
      this.viewOffsetX = cssW * 0.5 - cx * this.viewScale;
      this.viewOffsetY = screenCenterY - cy * this.viewScale;
    }

    if (prevPortrait !== this.isPortrait) {
      this.syncIngredientHomesForOrientation();
    }
  }

  private handleResize = (): void => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = this.canvas.getBoundingClientRect();
    this.cssW = Math.max(1, rect.width);
    this.cssH = Math.max(1, rect.height);
    this.canvas.width = Math.round(this.cssW * dpr);
    this.canvas.height = Math.round(this.cssH * dpr);
    this.updateViewportCamera();
  };

  private clientToVirtual(clientX: number, clientY: number): { x: number; y: number } {
    const rect = this.canvas.getBoundingClientRect();
    const localX = clientX - rect.left;
    const localY = clientY - rect.top;
    return {
      x: (localX - this.viewOffsetX) / this.viewScale,
      y: (localY - this.viewOffsetY) / this.viewScale,
    };
  }

  private handlePointerDown = (e: PointerEvent): void => {
    sound.unlock();
    const pt = this.clientToVirtual(e.clientX, e.clientY);
    this.pointerX = pt.x;
    this.pointerY = pt.y;
    this.pointerDown = true;

    if (this.phase === 'PREP_MIX') {
      const recipe = this.getCurrentRecipe();
      const allAdded = recipe.ingredients.every((id) => this.ingredientsAdded.includes(id));

      // Check whisk hit first if all ingredients are added
      if (allAdded && Math.hypot(pt.x - this.whisk.x, pt.y - this.whisk.y) < 75) {
        this.activeDrag = this.whisk;
        this.prevWhiskAngle = Math.atan2(pt.y - BOWL_CENTER.y, pt.x - BOWL_CENTER.x);
        sound.playPickup();
        return;
      }

      // Check ingredients
      for (const item of this.ingredients) {
        const id = item.id as IngredientId;
        if (this.ingredientsAdded.includes(id)) continue;
        if (Math.hypot(pt.x - item.x, pt.y - item.y) < 58) {
          this.activeDrag = item;
          sound.playPickup();
          return;
        }
      }

      // Also allow grabbing whisk directly if clicked near it even before all added (show friendly hint)
      if (!allAdded && Math.hypot(pt.x - this.whisk.x, pt.y - this.whisk.y) < 72) {
        this.showTempHint('Add all highlighted ingredients to the bowl before whisking!');
        sound.playClick();
      }
    } else if (this.phase === 'POUR') {
      if (Math.hypot(pt.x - this.pourBowl.x, pt.y - this.pourBowl.y) < 115) {
        this.activeDrag = this.pourBowl;
        sound.playPickup();
      }
    } else if (this.phase === 'BAKE') {
      // 1. Check Temperature Dial click
      if (Math.hypot(pt.x - OVEN_DIAL.x, pt.y - OVEN_DIAL.y) < OVEN_DIAL.r + 24) {
        if (!this.bakeFinished) {
          const cycle: Array<0 | 160 | 180 | 200> = [0, 160, 180, 200];
          const nextIdx = (cycle.indexOf(this.ovenTemp) + 1) % cycle.length;
          this.setOvenTemperature(cycle[nextIdx]);
        }
        return;
      }

      // 2. Check Oven Door / Handle click
      const inClosedDoor =
        this.ovenDoorClosed &&
        pt.x >= OVEN_CHAMBER.x - 10 &&
        pt.x <= OVEN_CHAMBER.x + OVEN_CHAMBER.w + 10 &&
        pt.y >= OVEN_CHAMBER.y &&
        pt.y <= OVEN_CHAMBER.y + OVEN_CHAMBER.h;
      const inOpenDoorHandle =
        !this.ovenDoorClosed &&
        pt.x >= OVEN_CHAMBER.x - 20 &&
        pt.x <= OVEN_CHAMBER.x + OVEN_CHAMBER.w + 20 &&
        pt.y >= OVEN_CHAMBER.y + OVEN_CHAMBER.h - 5 &&
        pt.y <= OVEN_CHAMBER.y + OVEN_CHAMBER.h + 80;

      if (inClosedDoor || inOpenDoorHandle) {
        this.toggleOvenDoor();
        return;
      }

      // 3. Check Pan drag (allowed even after pull-out so you can put it back in the oven anytime!)
      if (!this.panInOven) {
        if (Math.hypot(pt.x - this.ovenPan.x, pt.y - this.ovenPan.y) < 120) {
          this.activeDrag = this.ovenPan;
          sound.playClick();
        }
      }
    } else if (this.phase === 'DECORATE') {
      // 1. Check topping ramekins on right tray (supports BOTH tap-to-select AND drag-and-drop!)
      for (let i = 0; i < TOPPING_ORDER.length; i++) {
        const pos = getToppingTrayPos(i);
        if (Math.hypot(pt.x - pos.x, pt.y - pos.y) < 46) {
          const picked = TOPPING_ORDER[i];
          this.activeTool = 'topping';
          this.selectedTopping = picked;
          this.draggingTopping = {
            id: picked,
            x: pt.x,
            y: pt.y,
          };
          sound.playClick();
          this.emitSnapshot(true);
          return;
        }
      }

      // 2. Tap on cake: either place selected topping OR pipe frosting!
      const dist = Math.hypot(pt.x - TURNTABLE_CENTER.x, pt.y - TURNTABLE_CENTER.y);
      if (dist <= TURNTABLE_CENTER.cakeRadius - 4) {
        if (this.activeTool === 'topping' && this.selectedTopping) {
          this.placeToppingAtScreenPoint(this.selectedTopping, pt.x, pt.y);
          this.lastScatterPt = { x: pt.x, y: pt.y };
        } else {
          this.activeTool = 'pipe';
          this.currentStrokeCount = 0;
          this.lastPipeLocal = null;
          this.pipeAtScreenPoint(pt.x, pt.y);
        }
      }
    }
  };

  private handlePointerMove = (e: PointerEvent): void => {
    const pt = this.clientToVirtual(e.clientX, e.clientY);
    const dx = pt.x - this.pointerX;
    const dy = pt.y - this.pointerY;
    this.pointerX = pt.x;
    this.pointerY = pt.y;

    if (!this.pointerDown) return;

    if (this.phase === 'PREP_MIX' && this.activeDrag) {
      if (this.activeDrag.kind === 'ingredient') {
        this.activeDrag.x = pt.x;
        this.activeDrag.y = pt.y;
        this.activeDrag.tilt = Math.max(-0.55, Math.min(0.55, dx * 0.025));

        // Tilt gently toward bowl when hovering over it
        const distToBowl = Math.hypot(pt.x - BOWL_CENTER.x, pt.y - (BOWL_CENTER.y - 35));
        if (distToBowl < 155) {
          this.activeDrag.tilt = pt.x < BOWL_CENTER.x ? 0.58 : -0.58;
        }
      } else if (this.activeDrag.kind === 'whisk') {
        // Clamp whisk comfortably around the bowl workspace
        this.activeDrag.x = pt.x;
        this.activeDrag.y = pt.y;
        this.activeDrag.tilt = Math.max(-0.45, Math.min(0.45, -dx * 0.02));

        const dist = Math.hypot(pt.x - BOWL_CENTER.x, pt.y - BOWL_CENTER.y);
        if (dist < 185) {
          const angle = Math.atan2(pt.y - BOWL_CENTER.y, pt.x - BOWL_CENTER.x);
          let deltaA = 0;
          if (this.prevWhiskAngle !== null) {
            deltaA = angle - this.prevWhiskAngle;
            if (deltaA > Math.PI) deltaA -= Math.PI * 2;
            if (deltaA < -Math.PI) deltaA += Math.PI * 2;
          }
          this.prevWhiskAngle = angle;

          const linearMove = Math.hypot(dx, dy);
          // Circular sweeping around center rewards maximum smoothness
          const circularBoost = Math.abs(deltaA) * 32;
          const linearFallback = linearMove * 0.12;
          const mixerMult =
            this.save.upgrades.mixerLevel === 1
              ? 1.0
              : this.save.upgrades.mixerLevel === 2
              ? 1.4
              : 1.85;
          const levelMixMult = this.order?.mixEffortMult ?? 1.0;
          const effort = (circularBoost + linearFallback) * 0.14 * mixerMult * levelMixMult;

          if (effort > 0.08 && this.smoothness < 100) {
            const wasComplete = this.smoothness >= 100;
            this.smoothness = Math.min(100, this.smoothness + effort);
            this.batterSpinVel = Math.max(-10, Math.min(10, this.batterSpinVel + deltaA * 6));
            sound.playWhisk(Math.min(1, linearMove / 22));

            // Tactile batter splash droplets
            if (Math.random() < 0.45) {
              const recipe = this.getCurrentRecipe();
              this.particles.push({
                x: pt.x + (Math.random() - 0.5) * 26,
                y: pt.y + 18,
                vx: (Math.random() - 0.5) * 140,
                vy: -70 - Math.random() * 90,
                size: 3.5 + Math.random() * 3.5,
                color: recipe.batterColorMixed,
                alpha: 0.9,
                life: 0,
                maxLife: 0.42,
                gravity: 360,
                shape: 'circle',
                rot: 0,
                vrot: 0,
              });
            }

            if (!wasComplete && this.smoothness >= 100) {
              sound.playOvenPerfectChime();
              this.spawnSparkleBurst(BOWL_CENTER.x, BOWL_CENTER.y - 10, 20, '#FCD34D');
              this.forceEmit = true;
            }
          }
        }
      }
    } else if (this.phase === 'POUR' && this.activeDrag?.kind === 'bowl') {
      this.pourBowl.x = Math.max(180, Math.min(920, pt.x));
      this.pourBowl.y = Math.max(145, Math.min(520, pt.y));
    } else if (this.phase === 'BAKE' && this.activeDrag?.kind === 'pan') {
      this.ovenPan.x = pt.x;
      this.ovenPan.y = pt.y;
    } else if (this.phase === 'DECORATE') {
      if (this.draggingTopping) {
        this.draggingTopping.x = pt.x;
        this.draggingTopping.y = pt.y;
      } else if (this.activeTool === 'pipe') {
        this.pipeAtScreenPoint(pt.x, pt.y);
      } else if (
        this.activeTool === 'topping' &&
        (this.selectedTopping === 'sprinkles' || this.selectedTopping === 'choco_chips')
      ) {
        // Smooth drag-to-scatter sprinkles & chocolate chips on touch screens!
        const distFromCenter = Math.hypot(pt.x - TURNTABLE_CENTER.x, pt.y - TURNTABLE_CENTER.y);
        if (distFromCenter <= TURNTABLE_CENTER.cakeRadius - 8) {
          const moved = this.lastScatterPt
            ? Math.hypot(pt.x - this.lastScatterPt.x, pt.y - this.lastScatterPt.y)
            : 999;
          if (moved >= 38) {
            this.placeToppingAtScreenPoint(this.selectedTopping, pt.x, pt.y);
            this.lastScatterPt = { x: pt.x, y: pt.y };
          }
        }
      }
    }
  };

  private handlePointerUp = (): void => {
    this.pointerDown = false;

    if (this.phase === 'PREP_MIX' && this.activeDrag) {
      if (this.activeDrag.kind === 'ingredient') {
        const id = this.activeDrag.id as IngredientId;
        const dist = Math.hypot(
          this.activeDrag.x - BOWL_CENTER.x,
          this.activeDrag.y - (BOWL_CENTER.y - 25)
        );
        if (dist < 170) {
          this.tryAddIngredient(id, this.activeDrag.x, this.activeDrag.y);
        }
      }
      this.activeDrag = null;
      this.prevWhiskAngle = null;
    } else if (this.phase === 'POUR' && this.activeDrag) {
      this.activeDrag = null;
      this.isPouringBatter = false;
    } else if (this.phase === 'BAKE' && this.activeDrag?.kind === 'pan') {
      const inOvenZone =
        this.ovenPan.x > OVEN_CHAMBER.x - 20 &&
        this.ovenPan.x < OVEN_CHAMBER.x + OVEN_CHAMBER.w + 20 &&
        this.ovenPan.y > OVEN_CHAMBER.y - 10 &&
        this.ovenPan.y < OVEN_CHAMBER.y + OVEN_CHAMBER.h + 45;

      if (inOvenZone && !this.ovenDoorClosed) {
        this.panInOven = true;
        this.bakeFinished = false;
        sound.playRackClink();
        this.spawnSparkleBurst(OVEN_CHAMBER.x + OVEN_CHAMBER.w / 2, OVEN_CHAMBER.y + 150, 10, '#FDE68A');
        this.emitSnapshot(true);
      }
      this.activeDrag = null;
    } else if (this.phase === 'DECORATE') {
      if (this.draggingTopping) {
        const dx = this.draggingTopping.x - TURNTABLE_CENTER.x;
        const dy = this.draggingTopping.y - TURNTABLE_CENTER.y;
        const dist = Math.hypot(dx, dy);
        if (dist <= TURNTABLE_CENTER.cakeRadius - 4) {
          this.placeToppingAtScreenPoint(
            this.draggingTopping.id,
            this.draggingTopping.x,
            this.draggingTopping.y
          );
        }
        this.draggingTopping = null;
      } else if (this.currentStrokeCount > 0) {
        this.frostingStrokeSizes.push(this.currentStrokeCount);
        this.decorUndoStack.push('stroke');
        this.currentStrokeCount = 0;
        this.lastPipeLocal = null;
        this.emitSnapshot(true);
      }
      this.lastScatterPt = null;
    }
  };

  private placeToppingAtScreenPoint(id: ToppingId, sx: number, sy: number): void {
    const dx = sx - TURNTABLE_CENTER.x;
    const dy = sy - TURNTABLE_CENTER.y;
    const cos = Math.cos(-this.turntableAngle);
    const sin = Math.sin(-this.turntableAngle);
    const lx = dx * cos - dy * sin;
    const ly = dx * sin + dy * cos;

    this.placedToppings.push({
      id,
      lx,
      ly,
      rot: (Math.random() - 0.5) * 0.42,
      scale: 1.08,
      seed: Math.random(),
    });
    this.decorUndoStack.push('topping');
    if (id === 'sprinkles' || id === 'choco_chips') {
      sound.playSprinkleBurst();
      const palette =
        id === 'sprinkles'
          ? ['#F43F5E', '#F59E0B', '#10B981', '#3B82F6', '#EC4899']
          : ['#5D3525', '#84503B', '#D9A066'];
      for (let i = 0; i < 10; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 45 + Math.random() * 95;
        this.particles.push({
          x: sx + (Math.random() - 0.5) * 18,
          y: sy + (Math.random() - 0.5) * 18,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd - 35,
          size: 4 + Math.random() * 4,
          color: palette[i % palette.length],
          alpha: 1,
          life: 0,
          maxLife: 0.55 + Math.random() * 0.25,
          gravity: 160,
          shape: i % 2 === 0 ? 'confetti' : 'sparkle',
          rot: Math.random() * Math.PI,
          vrot: (Math.random() - 0.5) * 10,
        });
      }
    } else {
      sound.playToppingPop();
      this.spawnSparkleBurst(sx, sy, 9, '#FFF8EE');
    }
    this.emitSnapshot(true);
  }

  private tryAddIngredient(id: IngredientId, dropX: number, dropY: number): void {
    const recipe = this.getCurrentRecipe();
    if (!recipe.ingredients.includes(id)) {
      this.showTempHint(`${INGREDIENTS[id].name} is not in the ${recipe.name} recipe.`);
      sound.playClick();
      return;
    }
    if (this.ingredientsAdded.includes(id)) return;

    this.ingredientsAdded.push(id);

    if (id === 'eggs') {
      sound.playEggCrack();
      this.eggCrackEffect = {
        active: true,
        progress: 0,
        x: BOWL_CENTER.x,
        y: BOWL_CENTER.y - 82,
      };
      // Crisp eggshell shards
      for (let i = 0; i < 10; i++) {
        this.particles.push({
          x: BOWL_CENTER.x + (Math.random() - 0.5) * 30,
          y: BOWL_CENTER.y - 75,
          vx: (Math.random() - 0.5) * 180,
          vy: -40 - Math.random() * 110,
          size: 5 + Math.random() * 4,
          color: '#F5D5AE',
          alpha: 1,
          life: 0,
          maxLife: 0.55,
          gravity: 420,
          shape: 'shell',
          rot: Math.random() * Math.PI,
          vrot: (Math.random() - 0.5) * 10,
        });
      }
    } else if (id === 'milk') {
      sound.playMilkPour();
      this.pourStreamEffect = {
        active: true,
        color: '#F7FBFF',
        x: dropX,
        y: dropY,
        timer: 0.45,
      };
      this.spawnSplash(BOWL_CENTER.x, BOWL_CENTER.y, '#FFFFFF', 14);
    } else if (id === 'flour') {
      sound.playFlourPoof();
      this.spawnDustCloud(BOWL_CENTER.x, BOWL_CENTER.y - 12, '#FFFDF8', 20);
    } else if (id === 'cocoa') {
      sound.playCocoaScoop();
      this.spawnDustCloud(BOWL_CENTER.x, BOWL_CENTER.y - 12, '#6B402C', 20);
    } else if (id === 'sugar') {
      sound.playSugarPour();
      this.spawnSparkleBurst(BOWL_CENTER.x, BOWL_CENTER.y - 10, 16, '#FFFFFF');
    } else if (id === 'butter') {
      sound.playButterPlop();
      this.spawnSplash(BOWL_CENTER.x, BOWL_CENTER.y, '#FCE38A', 12);
    } else if (id === 'vanilla') {
      sound.playVanillaDrop();
      this.pourStreamEffect = {
        active: true,
        color: '#7A3E18',
        x: dropX,
        y: dropY,
        timer: 0.38,
      };
      this.spawnSplash(BOWL_CENTER.x, BOWL_CENTER.y, '#B4692B', 10);
    } else if (id === 'baking_powder') {
      sound.playPowderScoop();
      this.spawnDustCloud(BOWL_CENTER.x, BOWL_CENTER.y - 12, '#FFFFFF', 18);
    } else if (id === 'cream') {
      sound.playCreamPour();
      this.pourStreamEffect = {
        active: true,
        color: '#FFF9EC',
        x: dropX,
        y: dropY,
        timer: 0.48,
      };
      this.spawnSplash(BOWL_CENTER.x, BOWL_CENTER.y, '#FFF8E6', 14);
    } else if (id === 'berries') {
      sound.playBerryDrop();
      this.spawnSplash(BOWL_CENTER.x, BOWL_CENTER.y, '#D62849', 10);
      this.spawnSplash(BOWL_CENTER.x, BOWL_CENTER.y, '#3B4F9E', 8);
    }

    const allNowAdded = recipe.ingredients.every((req) => this.ingredientsAdded.includes(req));
    if (allNowAdded) {
      this.spawnSparkleBurst(this.whisk.homeX, this.whisk.homeY, 14, '#F472B6');
    }
    this.emitSnapshot(true);
  }

  private pipeAtScreenPoint(px: number, py: number): void {
    let dx = px - TURNTABLE_CENTER.x;
    let dy = py - TURNTABLE_CENTER.y;
    const dist = Math.hypot(dx, dy);
    const maxR = TURNTABLE_CENTER.cakeRadius - 10;
    if (dist > TURNTABLE_CENTER.cakeRadius + 18) return;
    if (dist > maxR) {
      const clampScale = maxR / dist;
      dx *= clampScale;
      dy *= clampScale;
    }

    const cos = Math.cos(-this.turntableAngle);
    const sin = Math.sin(-this.turntableAngle);
    const lx = dx * cos - dy * sin;
    const ly = dx * sin + dy * cos;

    const f = FROSTINGS[this.selectedFrosting];
    const spacing = this.pipeBrushSize === 'wide' ? 7 : 5.5;

    if (!this.lastPipeLocal) {
      this.addFrostingDot(lx, ly, f);
      this.lastPipeLocal = { lx, ly };
      sound.playPipeFrosting();
      return;
    }

    const d = Math.hypot(lx - this.lastPipeLocal.lx, ly - this.lastPipeLocal.ly);
    if (d < spacing) return;

    const steps = Math.min(24, Math.floor(d / spacing));
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const nx = this.lastPipeLocal.lx + (lx - this.lastPipeLocal.lx) * t;
      const ny = this.lastPipeLocal.ly + (ly - this.lastPipeLocal.ly) * t;
      if (Math.hypot(nx, ny) <= maxR) {
        this.addFrostingDot(nx, ny, f);
      }
    }
    this.lastPipeLocal = { lx, ly };
    if (this.currentStrokeCount % 5 === 0) {
      this.spawnSparkleBurst(px, py, 3, f.highlight);
    }
    sound.playPipeFrosting();
  }

  private addFrostingDot(lx: number, ly: number, f: (typeof FROSTINGS)[FrostingId]): void {
    if (this.frostingDots.length > 1800) {
      this.frostingDots.shift();
    }
    this.frostingDots.push({
      lx,
      ly,
      color: f.color,
      highlight: f.highlight,
      shadow: f.shadow,
      radius: this.pipeBrushSize === 'wide' ? 22 : 13,
      frostingId: f.id,
    });
    this.currentStrokeCount++;
  }

  // ===========================================================================
  // 60FPS MAIN LOOP
  // ===========================================================================
  private startLoop(): void {
    this.lastTimestamp = performance.now();
    const step = (now: number) => {
      const dt = Math.min(0.05, (now - this.lastTimestamp) / 1000);
      this.lastTimestamp = now;
      this.update(dt);
      this.draw();
      this.rafId = requestAnimationFrame(step);
    };
    this.rafId = requestAnimationFrame(step);
  }

  private update(dt: number): void {
    if (this.isPaused) {
      if (this.forceEmit) {
        this.emitSnapshot(false);
      }
      return;
    }
    this.time += dt;

    if (this.customHintTimer > 0) {
      this.customHintTimer -= dt;
      if (this.customHintTimer <= 0) {
        this.customHint = '';
        this.forceEmit = true;
      }
    }

    // Increment waiting lounge timers so seated customers visibly wait in line
    for (const w of this.waitingCustomers) {
      w.waitSec += dt;
    }

    // Dialogue auto-fade timer & queued polite Chef replies
    if (this.dialogueTimer > 0) {
      this.dialogueTimer -= dt;
      if (this.dialogueTimer <= 0 && this.activeDialogue) {
        this.activeDialogue = null;
        this.forceEmit = true;
      }
    }
    if (this.queuedChefReply) {
      this.queuedChefReply.delaySec -= dt;
      if (this.queuedChefReply.delaySec <= 0) {
        const queued = this.queuedChefReply;
        this.queuedChefReply = null;
        this.sayDialogue('Head Chef', 'chef', queued.text, queued.mood, 4.8);
      }
    }

    // Urgent Delivery Phone Call scheduler while in HUB
    if (this.phase === 'HUB') {
      if (!this.incomingCall) {
        this.nextPhoneCallTimer -= dt;
        if (this.nextPhoneCallTimer <= 0) {
          this.triggerIncomingPhoneCall();
          this.nextPhoneCallTimer = 38;
        }
      } else if (this.phoneRingCount < 2) {
        this.phoneRingRepeatTimer -= dt;
        if (this.phoneRingRepeatTimer <= 0) {
          this.phoneRingCount++;
          this.phoneRingRepeatTimer = 6.5;
          sound.playPhoneRing();
        }
      }
    }

    // Active Rush Timer countdown on Level 4+ & Urgent Delivery orders + impatient voice callouts
    const inActiveCookingPhase =
      this.phase === 'PREP_MIX' ||
      this.phase === 'POUR' ||
      this.phase === 'BAKE' ||
      this.phase === 'DECORATE';
    if (inActiveCookingPhase && this.rushTimeLeftSec !== null && this.rushTimeLeftSec > 0) {
      this.rushTimeLeftSec = Math.max(0, this.rushTimeLeftSec - dt);
      if (this.rushTimeLeftSec === 0 && this.gameMode === 'endless') {
        this.handleEndlessTimeout();
        return;
      }
      const total = this.order?.rushTimerSec ?? 60;
      const ratio = this.rushTimeLeftSec / total;
      if (this.order && ratio < 0.45 && !this.impatientWarnedHalf) {
        this.impatientWarnedHalf = true;
        sound.playCustomerImpatient();
        const rName = RECIPES[this.order.recipeId].name;
        this.sayDialogue(
          this.order.customer.name,
          this.order.isPhoneDelivery ? 'phone' : 'customer',
          `Excuse me Chef, I'm in a bit of a hurry — is my ${rName} almost ready?`,
          'urgent',
          3.8
        );
        this.queuedChefReply = {
          text: `Almost ready, ${this.order.customer.name}! Just giving it our finest golden finish!`,
          delaySec: 2.6,
          mood: 'happy',
        };
      } else if (this.order && ratio < 0.2 && !this.impatientWarnedLow) {
        this.impatientWarnedLow = true;
        sound.playCustomerImpatient();
        this.sayDialogue(
          this.order.customer.name,
          this.order.isPhoneDelivery ? 'phone' : 'customer',
          `Please hurry Chef! I've been waiting quite a while and need my order soon!`,
          'urgent',
          3.8
        );
        this.queuedChefReply = {
          text: `Coming right out! Thank you so much for your patience, ${this.order.customer.name}!`,
          delaySec: 2.6,
          mood: 'happy',
        };
      }
    }

    // Fever Mode warm golden floating sparkles
    if (this.comboStreak >= 5 && Math.random() < dt * 7) {
      this.particles.push({
        x: 120 + Math.random() * (VIRTUAL_W - 240),
        y: VIRTUAL_H - 30,
        vx: (Math.random() - 0.5) * 40,
        vy: -70 - Math.random() * 65,
        size: 5 + Math.random() * 5,
        color: Math.random() < 0.5 ? '#FCD34D' : '#F59E0B',
        alpha: 0.9,
        life: 0,
        maxLife: 1.5,
        gravity: -10,
        shape: 'sparkle',
        rot: Math.random() * Math.PI,
        vrot: (Math.random() - 0.5) * 4,
      });
    }

    // Update Prep & Mix animations
    if (this.phase === 'PREP_MIX') {
      // Spring ingredients back home when not held
      for (const item of this.ingredients) {
        if (this.activeDrag !== item) {
          item.x += (item.homeX - item.x) * Math.min(1, dt * 12);
          item.y += (item.homeY - item.y) * Math.min(1, dt * 12);
          item.tilt *= 0.85;
        }
      }
      if (this.activeDrag !== this.whisk) {
        this.whisk.x += (this.whisk.homeX - this.whisk.x) * Math.min(1, dt * 10);
        this.whisk.y += (this.whisk.homeY - this.whisk.y) * Math.min(1, dt * 10);
        this.whisk.tilt += (0.25 - this.whisk.tilt) * Math.min(1, dt * 10);
      }

      // Batter vortex spin decay
      this.batterAngle += this.batterSpinVel * dt;
      this.batterSpinVel *= Math.pow(0.08, dt);

      if (this.eggCrackEffect.active) {
        this.eggCrackEffect.progress += dt * 1.9;
        if (this.eggCrackEffect.progress >= 1) {
          this.eggCrackEffect.active = false;
        }
      }
      if (this.pourStreamEffect.active) {
        this.pourStreamEffect.timer -= dt;
        if (this.pourStreamEffect.timer <= 0) {
          this.pourStreamEffect.active = false;
        }
      }
    }

    // Update Pouring physics
    if (this.phase === 'POUR') {
      const overMold =
        Math.abs(this.pourBowl.x - (POUR_MOLD_CENTER.x - 95)) < 175 &&
        this.pourBowl.y < POUR_MOLD_CENTER.y - 35;

      if (this.activeDrag === this.pourBowl && overMold && this.pourProgress < 100) {
        this.isPouringBatter = true;
        this.pourBowl.tilt += (0.68 - this.pourBowl.tilt) * Math.min(1, dt * 9);
        const prev = this.pourProgress;
        this.pourProgress = Math.min(100, this.pourProgress + dt * 42);
        sound.playBatterPour();

        if (Math.random() < 0.35) {
          const recipe = this.getCurrentRecipe();
          this.particles.push({
            x: POUR_MOLD_CENTER.x + (Math.random() - 0.5) * 45,
            y: POUR_MOLD_CENTER.y - 8,
            vx: (Math.random() - 0.5) * 60,
            vy: -35 - Math.random() * 40,
            size: 3 + Math.random() * 3,
            color: recipe.batterColorMixed,
            alpha: 0.85,
            life: 0,
            maxLife: 0.35,
            gravity: 240,
            shape: 'circle',
            rot: 0,
            vrot: 0,
          });
        }
        if (prev < 100 && this.pourProgress >= 100) {
          sound.playOvenPerfectChime();
          this.spawnSparkleBurst(POUR_MOLD_CENTER.x, POUR_MOLD_CENTER.y - 25, 18, '#FCD34D');
          this.forceEmit = true;
        }
      } else {
        this.isPouringBatter = false;
        this.pourBowl.tilt += (0 - this.pourBowl.tilt) * Math.min(1, dt * 8);
        if (this.activeDrag !== this.pourBowl) {
          this.pourBowl.x += (this.pourBowl.homeX - this.pourBowl.x) * Math.min(1, dt * 7);
          this.pourBowl.y += (this.pourBowl.homeY - this.pourBowl.y) * Math.min(1, dt * 7);
        }
      }
    }

    // Update Oven & Baking physics
    if (this.phase === 'BAKE') {
      const targetDoor = this.ovenDoorClosed ? 1 : 0;
      this.ovenDoorAnim += (targetDoor - this.ovenDoorAnim) * Math.min(1, dt * 11);

      if (!this.panInOven && this.activeDrag !== this.ovenPan) {
        this.ovenPan.x += (this.ovenPan.homeX - this.ovenPan.x) * Math.min(1, dt * 10);
        this.ovenPan.y += (this.ovenPan.homeY - this.ovenPan.y) * Math.min(1, dt * 10);
      }

      if (this.panInOven && this.ovenDoorClosed && this.ovenTemp > 0 && !this.bakeFinished) {
        const recipe = this.getCurrentRecipe();
        const targetTemp = this.order?.targetTemp ?? recipe.targetTemp;
        // Hotter temp bakes faster (harder to time!), cooler bakes slower
        const tempFactor =
          this.ovenTemp === targetTemp
            ? 1.0
            : this.ovenTemp > targetTemp
            ? 1.48
            : 0.65;

        const perfectCenter = 0.68;
        const levelSpeedMult = this.order?.bakeSpeedMult ?? 1.0;
        const ratePerSec = (perfectCenter / recipe.bakeDurationSec) * tempFactor * levelSpeedMult;
        const prevProgress = this.bakeProgress;
        this.bakeProgress = Math.min(1.3, this.bakeProgress + ratePerSec * dt);
        this.bakeTimerSec += dt;

        // Tick sound once per second
        const wholeSec = Math.floor(this.bakeTimerSec);
        if (wholeSec > this.lastTickSecond) {
          this.lastTickSecond = wholeSec;
          sound.playTimerTick();
        }

        // Precision Oven upgrade chime upon entering Perfect zone
        const perfMin = this.order?.perfectMin ?? 0.56;
        if (
          this.save.upgrades.ovenLevel >= 2 &&
          !this.perfectChimePlayed &&
          prevProgress < perfMin &&
          this.bakeProgress >= perfMin
        ) {
          this.perfectChimePlayed = true;
          sound.playOvenPerfectChime();
          this.spawnSparkleBurst(OVEN_CHAMBER.x + OVEN_CHAMBER.w / 2, OVEN_CHAMBER.y + 80, 14, '#86EFAC');
        }

        // Emit dark smoke puffs if burning + Chef politely offers fresh re-bake!
        if (this.bakeProgress > 0.96 && Math.random() < 0.28) {
          this.spawnSmoke(
            OVEN_CHAMBER.x + OVEN_CHAMBER.w / 2 + (Math.random() - 0.5) * 90,
            OVEN_CHAMBER.y + 95,
            1
          );
        }
        if (this.bakeProgress > 1.0 && !this.burntWarned) {
          this.burntWarned = true;
          this.sayDialogue(
            'Head Chef',
            'chef',
            'Oh no, it burnt black! Tap Bake Fresh to toss it and bake a brand-new golden cake!',
            'upset',
            4.6
          );
        }
      }
    }

    // Update Turntable rotation & continuous piping while holding pointer stationary on spinning stand!
    if (this.phase === 'DECORATE') {
      if (this.turntableSpinning) {
        this.turntableAngle = (this.turntableAngle + this.turntableSpeed * dt) % (Math.PI * 2);
        // Holding the piping bag still over a spinning turntable creates effortless smooth circular rings!
        if (this.pointerDown && !this.draggingTopping && this.activeTool === 'pipe') {
          this.pipeAtScreenPoint(this.pointerX, this.pointerY);
        }
      }
    }

    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vrot * dt;
      p.alpha = 1 - p.life / p.maxLife;
      if (p.shape === 'smoke') {
        p.size += dt * 16;
      }
    }

    // Throttled UI state sync (~15fps is plenty smooth for HUD meters while canvas renders at 60fps)
    if (this.forceEmit || this.time - this.lastEmitTime > 0.065) {
      this.emitSnapshot(false);
    }
  }

  private draw(): void {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);

    // Full-bleed edge background matching active rotating theme (or clean kitchen) so ultra-wide/tall screens have zero seams
    const theme = BAKERY_THEMES[this.save.themeId] ?? BAKERY_THEMES.sakura_cafe;
    const isKitchen =
      this.phase === 'PREP_MIX' ||
      this.phase === 'POUR' ||
      this.phase === 'BAKE' ||
      this.phase === 'DECORATE';
    const fullH = h;
    const counterSplitY = (this.viewOffsetY + (isKitchen ? 428 : 435) * this.viewScale) * dpr;
    ctx.fillStyle = isKitchen
      ? theme.isNight
        ? '#282E42'
        : '#F6F2EC'
      : theme.wallBottom;
    ctx.fillRect(0, 0, w, Math.max(0, counterSplitY));
    ctx.fillStyle = isKitchen
      ? theme.isNight
        ? '#B8B0A4'
        : '#E3D9CB'
      : theme.counterDark;
    ctx.fillRect(0, Math.max(0, counterSplitY), w, Math.max(0, fullH - counterSplitY));

    // Map virtual 1280x720 stage cleanly into canvas
    ctx.setTransform(
      this.viewScale * dpr,
      0,
      0,
      this.viewScale * dpr,
      this.viewOffsetX * dpr,
      this.viewOffsetY * dpr
    );

    const state: RenderState = {
      time: this.time,
      phase: this.phase,
      themeId: this.save.themeId,
      venueId: this.save.venueId,
      festivalId: this.save.festivalId,
      wallpaperId: this.save.wallpaperId,
      moodTime: this.save.moodTime ?? 'sunny_morning',
      counterStyleId: this.save.counterStyleId ?? 'warm_oak',
      lightingAccentId: this.save.lightingAccentId ?? 'none',
      feverActive: this.comboStreak >= 5,
      incomingCallRinging: Boolean(this.incomingCall),
      waitingCustomers: this.waitingCustomers,
      order: this.order,
      recipe: this.getCurrentRecipe(),
      mixerLevel: this.save.upgrades.mixerLevel,
      ovenLevel: this.save.upgrades.ovenLevel,
      ingredients: this.ingredients,
      ingredientsAdded: this.ingredientsAdded,
      whisk: this.whisk,
      whiskActive: this.activeDrag === this.whisk,
      smoothness: this.smoothness,
      batterAngle: this.batterAngle,
      eggCrackEffect: this.eggCrackEffect,
      pourStreamEffect: this.pourStreamEffect,
      pourBowl: this.pourBowl,
      pourProgress: this.pourProgress,
      isPouringBatter: this.isPouringBatter,
      ovenPan: this.ovenPan,
      panInOven: this.panInOven,
      ovenDoorClosed: this.ovenDoorClosed,
      ovenDoorAnim: this.ovenDoorAnim,
      ovenTemp: this.ovenTemp,
      bakeProgress: this.bakeProgress,
      bakingActive: this.panInOven && this.ovenDoorClosed && this.ovenTemp > 0 && !this.bakeFinished,
      bakeFinished: this.bakeFinished,
      bakeTimerSec: this.bakeTimerSec,
      turntableAngle: this.turntableAngle,
      activeTool: this.activeTool,
      selectedFrosting: this.selectedFrosting,
      selectedTopping: this.selectedTopping,
      frostingDots: this.frostingDots,
      placedToppings: this.placedToppings,
      draggingTopping: this.draggingTopping,
      pointerX: this.pointerX,
      pointerY: this.pointerY,
      pointerDown: this.pointerDown,
      score: this.score,
      particles: this.particles,
    };

    renderGame(ctx, state);
    ctx.restore();
  }

  // ===========================================================================
  // SCORING & METRICS
  // ===========================================================================
  private getBakeStatus(): UISnapshot['bakeStatus'] {
    if (!this.panInOven && !this.bakeFinished && this.bakeProgress === 0) return 'Waiting';
    const perfMin = this.order?.perfectMin ?? 0.56;
    const perfMax = this.order?.perfectMax ?? 0.80;
    if (this.bakeProgress < 0.25) return 'Raw';
    if (this.bakeProgress < perfMin) return 'Underbaked';
    if (this.bakeProgress <= perfMax) return 'Perfect';
    if (this.bakeProgress <= 1.0) return 'Overbaked';
    return 'Burnt';
  }

  private computeFrostingCoverage(): { coveragePct: number; matchingRatio: number } {
    if (this.frostingDots.length === 0) return { coveragePct: 0, matchingRatio: 0 };
    const cellSize = 24;
    const visited = new Set<string>();
    let matchingDots = 0;
    const wanted = this.order?.frostingId;

    for (const d of this.frostingDots) {
      const cx = Math.floor(d.lx / cellSize);
      const cy = Math.floor(d.ly / cellSize);
      visited.add(`${cx},${cy}`);
      if (d.radius >= 20) {
        visited.add(`${cx + 1},${cy}`);
        visited.add(`${cx},${cy + 1}`);
      }
      if (!wanted || d.frostingId === wanted) matchingDots++;
    }

    const coveragePct = Math.min(100, Math.round((visited.size / 46) * 100));
    const matchingRatio = matchingDots / this.frostingDots.length;
    return { coveragePct, matchingRatio };
  }

  private getPlacedToppingsCounts(): Record<ToppingId, number> {
    const counts: Record<ToppingId, number> = {
      strawberry: 0,
      cherry: 0,
      blueberry: 0,
      sprinkles: 0,
      choco_chips: 0,
      macaron: 0,
      mint_leaf: 0,
      candle: 0,
    };
    for (const t of this.placedToppings) {
      counts[t.id]++;
    }
    return counts;
  }

  private evaluateOrder(): ScoreBreakdown {
    const order = this.order!;
    const recipe = RECIPES[order.recipeId];

    // 1. Mixing Smoothness
    const mixingPct = Math.round(Math.max(0, Math.min(100, this.smoothness)));

    // 2. Baking Precision
    const status = this.getBakeStatus();
    const bakingStatus: ScoreBreakdown['bakingStatus'] =
      status === 'Waiting' ? 'Raw' : status;
    let bakingPct = 0;
    if (this.bakeProgress >= order.perfectMin && this.bakeProgress <= order.perfectMax) {
      bakingPct = 100;
    } else if (this.bakeProgress < order.perfectMin) {
      bakingPct = Math.max(10, Math.round((this.bakeProgress / order.perfectMin) * 85));
    } else {
      const over = this.bakeProgress - order.perfectMax;
      bakingPct = Math.max(5, Math.round(100 - over * 240));
    }

    // 3. Frosting Coverage & Color Match (stricter at higher levels & VIP orders)
    const { coveragePct, matchingRatio } = this.computeFrostingCoverage();
    const frostingColorMatch = matchingRatio >= order.frostingMatchThreshold;
    const frostingPct = Math.round(coveragePct * (frostingColorMatch ? 1.0 : 0.52));

    // 4. Toppings Match (Level 5+ enforces Exact Toppings precision)
    const placedCounts = this.getPlacedToppingsCounts();
    let totalRequested = 0;
    let totalMatched = 0;
    const requestedMap = new Map<ToppingId, number>();
    for (const req of order.toppings) {
      requestedMap.set(req.id, req.count);
      totalRequested += req.count;
      totalMatched += Math.min(req.count, placedCounts[req.id]);
    }
    let wrongToppingsPenalty = 0;
    if (order.exactToppings) {
      let extraOrWrong = 0;
      for (const tid of TOPPING_ORDER) {
        const reqCount = requestedMap.get(tid) ?? 0;
        const placed = placedCounts[tid] ?? 0;
        if (placed > reqCount) {
          extraOrWrong += placed - reqCount;
        }
      }
      wrongToppingsPenalty = Math.min(45, extraOrWrong * 9);
    }
    const rawToppingsPct =
      totalRequested > 0 ? Math.round((totalMatched / totalRequested) * 100) : 100;
    const toppingsPct = Math.max(0, rawToppingsPct - wrongToppingsPenalty);

    // Rush Timer bonus (Level 4+)
    const hasRush = order.rushTimerSec !== null;
    const beatRushTimer = hasRush && (this.rushTimeLeftSec ?? 0) > 0;
    const speedScoreBoost = beatRushTimer ? 4 : 0;

    // Weighted Total Score
    const rawTotal = Math.round(
      mixingPct * 0.22 + bakingPct * 0.34 + frostingPct * 0.24 + toppingsPct * 0.2
    );
    const totalPct = Math.min(100, rawTotal + speedScoreBoost);

    const baseStars =
      bakingStatus === 'Burnt'
        ? Math.min(2, Math.max(1, Math.round(totalPct / 30)))
        : totalPct >= 92
        ? 5
        : totalPct >= 78
        ? 4
        : totalPct >= 60
        ? 3
        : totalPct >= 40
        ? 2
        : 1;

    // VIP Mystery Customer completed before patience runs out -> +1 Bonus Star & 2x Coins!
    const vipBonusEarned = Boolean(order.isMysteryVip && beatRushTimer && baseStars >= 3);
    const stars = vipBonusEarned ? Math.min(5, baseStars + 1) : baseStars;

    const streakBonus = stars >= 4 ? Math.min(30, this.save.currentStreak * 5) : 0;
    const speedBonusCoins = beatRushTimer && stars >= 3 ? Math.round(10 + order.stageLevel * 3) : 0;
    const baseEarned = Math.max(8, Math.round(order.rewardCoins * (0.35 + (stars / 5) * 0.85)));
    const festivalPct = FESTIVALS[this.save.festivalId]?.coinBonusPct ?? 0;
    const festivalBonusCoins =
      festivalPct > 0 && stars >= 3 ? Math.max(4, Math.round((baseEarned * festivalPct) / 100)) : 0;
    const expressBonusCoins =
      order.isPhoneDelivery && stars >= 3 ? (order.expressBonusCoins ?? 28) : 0;
    const subtotalCoins =
      baseEarned + streakBonus + speedBonusCoins + festivalBonusCoins + expressBonusCoins;
    const coinsEarned = vipBonusEarned ? subtotalCoins * 2 : subtotalCoins;
    const xpEarned = Math.max(
      12,
      Math.round(recipe.baseXp * order.xpMultiplier * (0.5 + stars * 0.18) * (vipBonusEarned ? 1.5 : 1))
    );

    const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
    const qualityTier: ScoreBreakdown['qualityTier'] =
      stars >= 4 ? 'great' : stars === 3 ? 'mid' : 'bad';
    const isChild = order.customer.ageGroup === 'child';
    const isSenior = order.customer.ageGroup === 'senior';
    const isCouple = Boolean(order.customer.partner);
    const frostingName = FROSTINGS[order.frostingId].name;

    let customerReaction: string;
    if (qualityTier === 'great') {
      if (stars === 5) {
        if (order.isVip) {
          customerReaction = pick([
            `Extraordinary! Five Michelin stars — this ${recipe.name} belongs in the finest Paris patisserie!`,
            `Bravissimo! Silky crumb, exact heat, and museum-worthy garnish on this ${recipe.name}!`,
            `Pure culinary artistry! My front-page review tonight will rave about your bakery!`,
            `Impeccable balance from top to bottom — a true master patissier crafted this!`,
          ]);
        } else if (isChild) {
          customerReaction = pick([
            `WHOA!! This ${recipe.name} is the BEST cake in the whole universe!!`,
            `Yummm! Look how pretty and sparkly it is — thank you so much, baker!!`,
            `Can I come back here every single day?! Ten out of ten yummy!!`,
          ]);
        } else if (isCouple) {
          customerReaction = pick([
            `Oh wow, look at it! Best anniversary ${recipe.name} we could have dreamed of!`,
            `We both took one bite and fell in love — thank you for making our date so special!`,
            `Picture-perfect! We are taking a photo together before we finish every crumb!`,
          ]);
        } else if (isSenior) {
          customerReaction = pick([
            `My goodness, dear! This ${recipe.name} takes me straight back to the grand old bakeries!`,
            `Heavenly aroma and melt-in-your-mouth tender — my afternoon tea is complete!`,
            `What wonderful craftsmanship! You have the golden touch of a true baker.`,
          ]);
        } else {
          customerReaction = pick([
            `Magnifique! Every swirl and crumb of this ${recipe.name} is pure patisserie perfection!`,
            `Oh wow, melt-in-your-mouth soft with gorgeous frosting — 10 out of 10!`,
            `Best ${recipe.name} in town! I am bringing all my friends here tomorrow!`,
            `Almost too pretty to eat… almost! Every single bite is heavenly!`,
            `Golden crust, silky cream, spot-on toppings — you absolutely nailed it!`,
          ]);
        }
      } else {
        // 4 Stars — Great bake!
        customerReaction = pick([
          `Delicious! Warm, fragrant ${recipe.name} decorated almost just how I pictured it!`,
          `Yum! Super soft inside and really lovely frosting — I'll definitely be back!`,
          `Ooh, this really hits the spot! You clearly know your way around an oven.`,
          `So tasty and fresh! Just one tiny touch away from absolute 5-star perfection.`,
          `Lovely work! Great flavor and presentation — thank you so much!`,
        ]);
      }
    } else if (qualityTier === 'mid') {
      // 3 Stars — Mid / Average bake
      if (!frostingColorMatch) {
        customerReaction = pick([
          `The sponge is pretty nice, though I asked for ${frostingName} frosting — still decent!`,
          `Not bad at all! Different frosting than I ordered, so it's a middle score from me.`,
        ]);
      } else if (bakingStatus === 'Underbaked' || bakingStatus === 'Overbaked') {
        customerReaction = pick([
          `Pretty decent ${recipe.name}! The bake was a touch off, but still enjoyable with tea.`,
          `Not bad, middle of the road — a tiny bit closer to golden and it would shine!`,
        ]);
      } else if (toppingsPct < 75) {
        customerReaction = pick([
          `Tastes okay! The toppings didn't quite match my order, so I'll give it an average score.`,
          `Pretty mid honestly — yummy base, just missing the garnish details I asked for.`,
        ]);
      } else {
        customerReaction = pick([
          `It's alright! Decent homemade taste, though a little extra polish would elevate it.`,
          `Not bad at all — nice enough for a snack, just missing that real wow factor.`,
          `Pretty average honestly — sweet and edible, but I know you can bake even better!`,
          `Middle of the road! Good effort, just tighten up the details next time.`,
        ]);
      }
    } else {
      // 1-2 Stars — Bad / Messy / Burnt / Raw bake
      if (bakingStatus === 'Burnt') {
        customerReaction = pick([
          `Whoa, it's burnt black! It tastes like campfire charcoal — yikes!`,
          `Ugh, way too overdone! My espresso is less roasted than this ${recipe.name}...`,
          `Ouch, this went straight past golden into smoky charcoal territory!`,
          `Sorry, I can't eat a burnt cake — the crust is bitter and crunchy!`,
        ]);
      } else if (bakingStatus === 'Raw' || bakingStatus === 'Underbaked') {
        customerReaction = pick([
          `Wait… the center is still raw gooey batter! Did the oven even get hot?!`,
          `Oof, totally underbaked — it's doughy and soggy in the middle!`,
          `I can still taste raw flour and egg! Definitely needed more time in the oven.`,
          `Yikes, this collapsed right in the middle — way too raw to serve!`,
        ]);
      } else if (frostingPct < 30 || !frostingColorMatch) {
        customerReaction = pick([
          `Hmm, this looks super rushed — barely frosted and completely off my order.`,
          `Sorry, this didn't turn out well at all. The frosting and toppings are all wrong!`,
          `Oof, rough day in the kitchen? This ${recipe.name} is a total miss for me.`,
        ]);
      } else {
        customerReaction = pick([
          `I hate to say it, but this tastes lumpy and looks nothing like what I ordered.`,
          `Not good at all — please check the order ticket and oven timing next time!`,
          `Oof, sorry! That did not come out right — definitely needs another try.`,
        ]);
      }
    }

    // Better Luck Next Time message for bad bakes
    const betterLuckMessage =
      qualityTier === 'bad'
        ? pick([
            'Better luck next time! Watch the green Perfect oven zone and match the order slip.',
            'Better luck next time! Even master bakers ruin a batch now and then — you got this!',
            'Better luck next time! Remember you can put the cake back in the oven anytime if pulled early.',
          ])
        : null;

    // Head Chef's Kitchen Comment — specific, practical mentorship based on exact metrics!
    const metrics = [
      { key: 'baking', pct: bakingPct },
      { key: 'frosting', pct: frostingPct },
      { key: 'toppings', pct: toppingsPct },
      { key: 'mixing', pct: mixingPct },
    ].sort((a, b) => a.pct - b.pct);
    const weakest = metrics[0];

    let chefComment: string;
    if (stars === 5) {
      chefComment = pick([
        'Textbook patisserie craft! Silky batter, spot-on Maillard golden crust, and crisp piping.',
        'Standing ovation from the kitchen! Your oven timing and garnish precision are pro-tier.',
        'Flawless execution! That tender crumb and clean frosting finish deserve a gold ribbon.',
        'Masterful bake! Keep this rhythm going and every VIP critic will adore our bakery.',
      ]);
    } else if (stars === 4) {
      if (weakest.key === 'baking' && bakingPct < 95) {
        chefComment =
          'Great work! Pull the pan right near the center of the green Perfect zone for a full 5-star shine.';
      } else if (weakest.key === 'frosting' && frostingPct < 92) {
        chefComment =
          'Lovely bake! Add a touch more even frosting coverage around the edges to clinch 5 stars.';
      } else if (weakest.key === 'toppings' && toppingsPct < 95) {
        chefComment =
          'Almost spotless! Match every single garnish count on the ticket for a flawless 5-star plate.';
      } else {
        chefComment =
          'Super solid patisserie work! Whisk all the way to 100% smoothness and you will sweep 5 stars.';
      }
    } else if (qualityTier === 'mid') {
      if (bakingStatus === 'Underbaked' || bakingStatus === 'Overbaked') {
        chefComment = `Good effort! Keep an eye on the oven dial (${order.targetTemp}°C) — if you pull it early, tap "Bake More" to pop it right back in.`;
      } else if (!frostingColorMatch) {
        chefComment = `Careful on the flavor! Look for the ★ star on ${frostingName} in the frosting tray before coating the cake.`;
      } else if (weakest.key === 'frosting') {
        chefComment =
          'Decent sponge! Tap Base Coat or spin the turntable while piping so the whole top looks lush and even.';
      } else if (weakest.key === 'toppings') {
        chefComment = order.exactToppings
          ? 'Close! Exact Toppings mode is active — place the exact number requested and skip extra garnishes.'
          : 'Tasty start! Open the Order Slip on top-left to check off every topping count before serving.';
      } else {
        chefComment =
          'Nice try! Spend two extra seconds whisking in wide circles until the batter reaches 95%+ silky smoothness.';
      }
    } else {
      // Bad bake — direct, helpful Chef rescue coaching!
      if (bakingStatus === 'Burnt') {
        chefComment = `Ouch, scorched! Set the oven to ${order.targetTemp}°C, watch the gauge closely, and hit Pull Out the moment it hits green Perfect.`;
      } else if (bakingStatus === 'Raw' || bakingStatus === 'Underbaked') {
        chefComment =
          'Way too raw inside! Close the oven door, turn on the heat, and if you accidentally pull it out early just press "Bake More"!';
      } else if (!frostingColorMatch || frostingPct < 40) {
        chefComment = `Let's fix that finish! Pick the ★ ${frostingName} frosting, tap Coat for a smooth base, then add the requested toppings.`;
      } else if (weakest.key === 'toppings') {
        chefComment =
          'Double-check the Order Slip! Matching the right topping types and exact counts boosts your score huge.';
      } else {
        chefComment =
          'Chin up, chef! Whisk until smooth, bake to the green Perfect mark, coat in the starred frosting, and you will crush the retry.';
      }
    }

    return {
      mixingPct,
      bakingPct,
      bakingStatus,
      frostingPct,
      frostingColorMatch,
      toppingsPct,
      wrongToppingsPenalty,
      totalPct,
      stars,
      passedLevel: stars >= 3,
      isNewHighScore: false,
      coinsEarned,
      speedBonusCoins,
      festivalBonusCoins,
      expressBonusCoins,
      beatRushTimer,
      xpEarned,
      leveledUp: false,
      unlockedNextStage: null,
      unlockedVenue: null,
      unlockedRecipeName: null,
      qualityTier,
      customerReaction,
      chefComment,
      betterLuckMessage,
      vipBonusStar: vipBonusEarned,
      vipDoubleCoins: vipBonusEarned,
      comboMultiplier: 1,
      feverActive: false,
    };
  }

  private getHintText(): string {
    if (this.customHint) return this.customHint;
    const recipe = this.getCurrentRecipe();
    switch (this.phase) {
      case 'PREP_MIX': {
        const allAdded = recipe.ingredients.every((id) => this.ingredientsAdded.includes(id));
        if (!allAdded) {
          return 'Drag each glowing ingredient over the ceramic bowl to add it.';
        }
        if (this.smoothness < 100) {
          return 'Grab the Whisk and drag in circular motions inside the bowl to mix!';
        }
        return 'Batter is silky smooth! Click Pour Into Mold to continue.';
      }
      case 'POUR':
        return this.pourProgress >= 95
          ? 'Mold is filled nicely! Ready for the oven.'
          : 'Drag the mixing bowl over the baking mold and hold to pour batter.';
      case 'BAKE':
        if (this.bakeFinished) {
          return `Baked (${this.getBakeStatus()})! Move to Decorate, or tap Bake More to put it back in the oven.`;
        }
        if (!this.panInOven) {
          return 'Drag the filled baking pan onto the metal oven rack.';
        }
        if (!this.ovenDoorClosed) {
          return 'Click the brass oven handle to close the oven door.';
        }
        if (this.ovenTemp === 0) {
          const target = this.order?.targetTemp ?? recipe.targetTemp;
          return `Turn the temperature dial to ${target}°C to start baking!`;
        }
        return 'Watch the cake rise and pull it out the moment it enters the green PERFECT zone!';
      case 'DECORATE':
        return 'Hold & drag over the spinning cake to pipe frosting, then drag toppings from the tray!';
      default:
        return '';
    }
  }

  private emitSnapshot(immediate: boolean): void {
    if (!immediate) {
      this.lastEmitTime = this.time;
    }
    this.forceEmit = false;
    const recipe = this.getCurrentRecipe();
    const allIngredientsAdded = recipe.ingredients.every((id) => this.ingredientsAdded.includes(id));
    const { coveragePct } = this.computeFrostingCoverage();

    const comboMultiplier = this.comboStreak >= 5 ? 3 : this.comboStreak >= 3 ? 2 : 1;

    this.onSnapshot({
      phase: this.phase,
      gameMode: this.gameMode,
      isPaused: this.isPaused,
      order: this.order,
      selectedRecipeId: this.selectedRecipeId,
      selectedStageLevel: this.selectedStageLevel,
      rushTimeLeftSec: this.rushTimeLeftSec !== null ? Math.ceil(this.rushTimeLeftSec) : null,
      rushTimerTotalSec: this.order?.rushTimerSec ?? null,
      comboStreak: this.comboStreak,
      comboMultiplier,
      feverActive: this.comboStreak >= 5,
      endlessHearts: this.endlessHearts,
      endlessScore: this.endlessScore,
      endlessOrdersServed: this.endlessOrdersServed,
      themeId: this.save.themeId,
      venueId: this.save.venueId,
      festivalId: this.save.festivalId,
      wallpaperId: this.save.wallpaperId,
      moodTime: this.save.moodTime ?? 'sunny_morning',
      counterStyleId: this.save.counterStyleId ?? 'warm_oak',
      lightingAccentId: this.save.lightingAccentId ?? 'none',
      waitingCustomersCount: this.waitingCustomers.length,
      activeDialogue: this.activeDialogue,
      incomingCall: this.incomingCall,
      ingredientsAdded: [...this.ingredientsAdded],
      allIngredientsAdded,
      whiskActive: this.activeDrag === this.whisk,
      smoothness: Math.round(this.smoothness),
      pourProgress: Math.round(this.pourProgress),
      panInOven: this.panInOven,
      ovenDoorClosed: this.ovenDoorClosed,
      ovenTemp: this.ovenTemp,
      bakeProgress: this.bakeProgress,
      bakingActive: this.panInOven && this.ovenDoorClosed && this.ovenTemp > 0 && !this.bakeFinished,
      bakeFinished: this.bakeFinished,
      bakeStatus: this.getBakeStatus(),
      bakeTimerSec: this.bakeTimerSec,
      activeTool: this.activeTool,
      selectedFrosting: this.selectedFrosting,
      selectedTopping: this.selectedTopping,
      pipeBrushSize: this.pipeBrushSize,
      turntableSpinning: this.turntableSpinning,
      turntableSpeed: this.turntableSpeed,
      frostingCoverage: coveragePct,
      placedToppingsCount: this.getPlacedToppingsCounts(),
      canUndoDecor: this.decorUndoStack.length > 0,
      score: this.score,
      hintText: this.getHintText(),
    });
  }

  // ===========================================================================
  // PARTICLE SPAWNERS
  // ===========================================================================
  private spawnDustCloud(x: number, y: number, color: string, count: number): void {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * 65,
        y: y + (Math.random() - 0.5) * 28,
        vx: (Math.random() - 0.5) * 90,
        vy: -25 - Math.random() * 55,
        size: 6 + Math.random() * 9,
        color,
        alpha: 0.78,
        life: 0,
        maxLife: 0.7 + Math.random() * 0.4,
        gravity: 35,
        shape: 'smoke',
        rot: 0,
        vrot: 0,
      });
    }
  }

  private spawnSplash(x: number, y: number, color: string, count: number): void {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 65 + Math.random() * 120;
      this.particles.push({
        x: x + (Math.random() - 0.5) * 35,
        y,
        vx: Math.cos(a) * spd,
        vy: -90 - Math.random() * 95,
        size: 4 + Math.random() * 4,
        color,
        alpha: 0.95,
        life: 0,
        maxLife: 0.48,
        gravity: 420,
        shape: 'circle',
        rot: 0,
        vrot: 0,
      });
    }
  }

  private spawnSparkleBurst(x: number, y: number, count: number, color: string): void {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + Math.random() * 0.4;
      const spd = 60 + Math.random() * 130;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 35,
        size: 6 + Math.random() * 6,
        color,
        alpha: 1,
        life: 0,
        maxLife: 0.65 + Math.random() * 0.25,
        gravity: 85,
        shape: 'sparkle',
        rot: Math.random() * Math.PI,
        vrot: (Math.random() - 0.5) * 6,
      });
    }
  }

  private spawnSmoke(x: number, y: number, count: number): void {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * 40,
        y,
        vx: (Math.random() - 0.5) * 32,
        vy: -55 - Math.random() * 45,
        size: 10 + Math.random() * 10,
        color: 'rgba(65, 58, 55, 0.72)',
        alpha: 0.72,
        life: 0,
        maxLife: 1.1 + Math.random() * 0.4,
        gravity: -18,
        shape: 'smoke',
        rot: 0,
        vrot: 0,
      });
    }
  }

  private spawnServeCelebration(): void {
    const colors = ['#F43F5E', '#F59E0B', '#10B981', '#F472B6', '#FCD34D'];
    for (let i = 0; i < 36; i++) {
      this.particles.push({
        x: 325 + (Math.random() - 0.5) * 260,
        y: 260 + (Math.random() - 0.5) * 90,
        vx: (Math.random() - 0.5) * 240,
        vy: -130 - Math.random() * 170,
        size: i % 4 === 0 ? 11 : 8,
        color: colors[i % colors.length],
        alpha: 1,
        life: 0,
        maxLife: 1.4 + Math.random() * 0.6,
        gravity: 210,
        shape: i % 4 === 0 ? 'heart' : 'confetti',
        rot: Math.random() * Math.PI,
        vrot: (Math.random() - 0.5) * 9,
      });
    }
  }
}
