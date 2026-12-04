/* ====================================================================
   Понівільський клікер.
   Клас PonyClicker не залежить від сторінки — його легко винести в .js файл.
   Зв'язок із сервером:
     game.serialize()        -> об'єкт стану для відправки
     game.loadState(obj)     -> завантажити стан із сервера
     options.onStateChange   -> викликається після змін
   Увага: час дії бустів рахується через Date.now(); при реальному запуску
   сервер має перевіряти покупки та таймери сам.
   ==================================================================== */

// kind: 'hoof' (активні, за клік), 'bakery' (пасивні, щосекунди), 'harmony' (постійний бонус, частка)
const ponyUpgradeCatalog = [
  // --- Активні (за бітси) ---
  { id: 'luckyHorseshoe',  name: 'Підкова на щастя',        desc: '+1 бітс за клік',        currency: 'bits', kind: 'hoof',   value: 1,      baseCost: 15,        growth: 1.15 },
  { id: 'hornPolish',      name: 'Полірований ріг',         desc: '+5 бітсів за клік',      currency: 'bits', kind: 'hoof',   value: 5,      baseCost: 250,       growth: 1.16 },
  { id: 'rainbowWings',    name: 'Райдужні крила',          desc: '+25 бітсів за клік',     currency: 'bits', kind: 'hoof',   value: 25,     baseCost: 3000,      growth: 1.17 },
  { id: 'wizardSaddle',    name: 'Сідло чарівника',         desc: '+120 бітсів за клік',    currency: 'bits', kind: 'hoof',   value: 120,    baseCost: 40000,     growth: 1.18 },
  { id: 'crystalHeart',    name: 'Кришталеве серце',        desc: '+600 бітсів за клік',    currency: 'bits', kind: 'hoof',   value: 600,    baseCost: 600000,    growth: 1.19 },
  { id: 'princessCrown',   name: 'Корона принцеси',         desc: '+4 000 бітсів за клік',  currency: 'bits', kind: 'hoof',   value: 4000,   baseCost: 10000000,  growth: 1.20 },
  // --- Пасивні (за бітси, цілі значення раз на секунду) ---
  { id: 'appleOrchard',    name: 'Яблучний садок',          desc: '+1 бітс щосекунди',        currency: 'bits', kind: 'bakery', value: 1,      baseCost: 60,        growth: 1.15 },
  { id: 'sugarBakery',     name: 'Пекарня Цукрового Кутка', desc: '+8 бітсів щосекунди',      currency: 'bits', kind: 'bakery', value: 8,      baseCost: 700,       growth: 1.15 },
  { id: 'cloudFactory',    name: 'Хмарна фабрика',          desc: '+40 бітсів щосекунди',     currency: 'bits', kind: 'bakery', value: 40,     baseCost: 5000,      growth: 1.15 },
  { id: 'rainbowFactory',  name: 'Райдужна фабрика',        desc: '+250 бітсів щосекунди',    currency: 'bits', kind: 'bakery', value: 250,    baseCost: 40000,     growth: 1.15 },
  { id: 'crystalMine',     name: 'Кришталева шахта',        desc: '+1 500 бітсів щосекунди',  currency: 'bits', kind: 'bakery', value: 1500,   baseCost: 300000,    growth: 1.15 },
  { id: 'dragonHoard',     name: 'Скарбниця дракона',       desc: '+9 000 бітсів щосекунди',  currency: 'bits', kind: 'bakery', value: 9000,   baseCost: 2500000,   growth: 1.15 },
  { id: 'starPortal',      name: 'Портал Зоряного Світла',  desc: '+50 000 бітсів щосекунди', currency: 'bits', kind: 'bakery', value: 50000,  baseCost: 20000000,  growth: 1.15 },
  { id: 'equestriaVault',  name: 'Скарбниця Еквестрії',     desc: '+300 000 бітсів щосекунди',currency: 'bits', kind: 'bakery', value: 300000, baseCost: 200000000, growth: 1.15 },
  // --- Постійні бонуси за Іскри Дружби (одноразові), разом +15% ---
  { id: 'elementHonesty',   name: 'Елемент Чесності',       desc: '+0,5% до всіх бітсів назавжди', currency: 'sparks', kind: 'harmony', value: 0.005, baseCost: 3,   growth: 1, maxOwned: 1 },
  { id: 'elementKindness',  name: 'Елемент Доброти',        desc: '+0,5% до всіх бітсів назавжди', currency: 'sparks', kind: 'harmony', value: 0.005, baseCost: 5,   growth: 1, maxOwned: 1 },
  { id: 'elementLaughter',  name: 'Елемент Сміху',          desc: '+1% до всіх бітсів назавжди',   currency: 'sparks', kind: 'harmony', value: 0.01,  baseCost: 8,   growth: 1, maxOwned: 1 },
  { id: 'elementGenerosity',name: 'Елемент Щедрості',       desc: '+1% до всіх бітсів назавжди',   currency: 'sparks', kind: 'harmony', value: 0.01,  baseCost: 12,  growth: 1, maxOwned: 1 },
  { id: 'elementLoyalty',   name: 'Елемент Вірності',       desc: '+1,5% до всіх бітсів назавжди', currency: 'sparks', kind: 'harmony', value: 0.015, baseCost: 18,  growth: 1, maxOwned: 1 },
  { id: 'elementMagic',     name: 'Елемент Магії',          desc: '+1,5% до всіх бітсів назавжди', currency: 'sparks', kind: 'harmony', value: 0.015, baseCost: 27,  growth: 1, maxOwned: 1 },
  { id: 'starAmulet',       name: 'Зоряний амулет',         desc: '+2% до всіх бітсів назавжди',   currency: 'sparks', kind: 'harmony', value: 0.02,  baseCost: 40,  growth: 1, maxOwned: 1 },
  { id: 'moonPendant',      name: 'Місячний кулон',         desc: '+2% до всіх бітсів назавжди',   currency: 'sparks', kind: 'harmony', value: 0.02,  baseCost: 60,  growth: 1, maxOwned: 1 },
  { id: 'sunCharm',         name: 'Сонячний оберіг',        desc: '+2,5% до всіх бітсів назавжди', currency: 'sparks', kind: 'harmony', value: 0.025, baseCost: 90,  growth: 1, maxOwned: 1 },
  { id: 'crystalTalisman',  name: 'Кришталевий талісман',   desc: '+2,5% до всіх бітсів назавжди', currency: 'sparks', kind: 'harmony', value: 0.025, baseCost: 130, growth: 1, maxOwned: 1 },
];

// Ланцюжки покращень: кожне наступне залежить від попереднього в межах свого розділу
const UNLOCK_PREVIOUS_COUNT = 10;
['hoof', 'bakery'].forEach(kind => {
  const chain = ponyUpgradeCatalog.filter(u => u.kind === kind);
  chain.forEach((u, i) => { u.previousId = i > 0 ? chain[i - 1].id : null; });
});

// Бусти. group: 'bits' | 'sparks' | 'blast'. Усередині групи — від меншого приросту до більшого.
// Одночасно діє один буст. Ціна рахується від поточного доходу (див. boostPrice).
const ponyBoostCatalog = [
  // За бітси: 1, 2, 5% на 1, 2, 5 хв
  { id: 'appleCider',      group: 'bits',   name: 'Яблучний сидр',           bonus: 0.01,  durationSec: 60,  currency: 'bits',   priceRatio: 0.6, minCost: 20  },
  { id: 'partyCake',       group: 'bits',   name: 'Святковий кекс',          bonus: 0.02,  durationSec: 120, currency: 'bits',   priceRatio: 0.7, minCost: 60  },
  { id: 'ponyvilleParty',  group: 'bits',   name: 'Вечірка в Понівілі',      bonus: 0.05,  durationSec: 300, currency: 'bits',   priceRatio: 0.8, minCost: 200 },
  // За Іскри: 7,5 / 10 / 15% на 2 / 5 / 10 хв
  { id: 'starryNight',     group: 'sparks', name: 'Зоряна ніч',              bonus: 0.075, durationSec: 120, currency: 'sparks', priceRatio: 1.5, minCost: 2   },
  { id: 'rainbowBreeze',   group: 'sparks', name: 'Райдужний бриз',          bonus: 0.10,  durationSec: 300, currency: 'sparks', priceRatio: 2.0, minCost: 4   },
  { id: 'friendshipFeast', group: 'sparks', name: 'Бенкет дружби',           bonus: 0.15,  durationSec: 600, currency: 'sparks', priceRatio: 2.5, minCost: 8   },
  // Вибухові пироги: дуже короткі, дуже сильні, дуже дорогі (в Іскрах)
  { id: 'smallBlastPie',   group: 'blast',  name: 'Малий вибуховий пиріг',   bonus: 0.25,  durationSec: 30,  currency: 'sparks', priceRatio: 4,   minCost: 10  },
  { id: 'blastPie',        group: 'blast',  name: 'Вибуховий пиріг',         bonus: 0.35,  durationSec: 45,  currency: 'sparks', priceRatio: 5,   minCost: 20  },
  { id: 'grandBlastPie',   group: 'blast',  name: 'Великий вибуховий пиріг', bonus: 0.50,  durationSec: 60,  currency: 'sparks', priceRatio: 6,   minCost: 35  },
];

// Ціна Іскри в бітсах: перші 10 по 1000, наступні 10 по 1500, далі 2250 і т.д. (+50% кожні 10 штук)
const SPARK_BASE_COST = 1000;
const SPARK_COST_GROWTH = 1.5;
const SPARKS_PER_TIER = 10;
const DOWNGRADE_WARNING_TIME_SHARE = 0.10; // попередження, якщо в діючого бусту лишилося більше 10% часу
const ASSUMED_CLICKS_PER_SECOND = 2;       // для оцінки доходу при розрахунку цін бустів
const SAVE_KEY = 'ponyClickerSave_v2';

const sparkCostOfTier = tier => Math.round(SPARK_BASE_COST * Math.pow(SPARK_COST_GROWTH, tier));

// Скільки Іскор належить за totalMined здобутих бітсів + прогрес до наступної
function computeSparkProgress(totalMined) {
  let remaining = totalMined, count = 0, tier = 0;
  for (;;) {
    const costEach = sparkCostOfTier(tier);
    const tierTotal = costEach * SPARKS_PER_TIER;
    if (remaining >= tierTotal) { remaining -= tierTotal; count += SPARKS_PER_TIER; tier++; continue; }
    const inTier = Math.floor(remaining / costEach);
    return { count: count + inTier, remaining: remaining - inTier * costEach, costEach };
  }
}

class PonyClicker {
  constructor(options = {}) {
    this.onStateChange = options.onStateChange || (() => {});
    this.bitsPurse = 0;            // поточні бітси (ціле число)
    this.sparksOfFriendship = 0;   // поточні Іскри Дружби
    this.totalBitsMined = 0;       // усього здобуто бітсів
    this.sparksEverGranted = 0;    // скільки Іскор уже видано
    this.fractionCarry = 0;        // дрібна частина бонусів, що переходить на наступні надходження
    this.upgradesOwned = {};
    this.activeBoost = null;       // { id, until } — одночасно діє лише один буст
    ponyUpgradeCatalog.forEach(u => this.upgradesOwned[u.id] = 0);
  }

  findUpgrade(id) { return ponyUpgradeCatalog.find(u => u.id === id); }
  findBoost(id)   { return ponyBoostCatalog.find(b => b.id === id); }

  // ---------- Базові значення ----------
  sumOwned(kind) {
    return ponyUpgradeCatalog.filter(u => u.kind === kind)
      .reduce((sum, u) => sum + u.value * this.upgradesOwned[u.id], 0);
  }
  get baseBitsPerHoof()   { return 1 + this.sumOwned('hoof'); }
  get baseBitsPerSecond() { return this.sumOwned('bakery'); }
  get harmonyBonus()      { return Math.round(this.sumOwned('harmony') * 10000) / 10000; }

  // ---------- Іскри ----------
  get sparkInfo() { return computeSparkProgress(this.totalBitsMined); }
  get currentSparkCost() { return sparkCostOfTier(Math.floor(this.sparksEverGranted / SPARKS_PER_TIER)); }

  // ---------- Бусти ----------
  getActiveBoost(at = Date.now()) {
    if (!this.activeBoost || this.activeBoost.until <= at) return null;
    return this.findBoost(this.activeBoost.id);
  }
  boostBonus(at = Date.now()) { const b = this.getActiveBoost(at); return b ? b.bonus : 0; }
  boostSecondsLeft(at = Date.now()) {
    return this.getActiveBoost(at) ? Math.max(0, Math.ceil((this.activeBoost.until - at) / 1000)) : 0;
  }
  isBlastActive(at = Date.now()) { const b = this.getActiveBoost(at); return !!b && b.group === 'blast'; }

  // Ціна бусту: оцінюємо дохід БЕЗ активного бусту, рахуємо очікуваний виграш бусту й беремо його частку.
  // За Іскри — виграш переводиться в Іскри за поточною ціною Іскри.
  boostPrice(boost) {
    const hoofIncome = this.baseBitsPerHoof * (1 + this.harmonyBonus) * ASSUMED_CLICKS_PER_SECOND;
    const bakeryIncome = this.baseBitsPerSecond * (1 + this.harmonyBonus);
    const expectedGainBits = (hoofIncome + bakeryIncome) * boost.durationSec * boost.bonus;
    const raw = boost.currency === 'sparks'
      ? expectedGainBits / this.currentSparkCost * boost.priceRatio
      : expectedGainBits * boost.priceRatio;
    return Math.ceil(Math.max(boost.minCost, raw));
  }

  // Чому буст зараз не можна купити: 'active' | 'blast' | null
  boostBlockReason(boost, at = Date.now()) {
    const current = this.getActiveBoost(at);
    if (current && current.id === boost.id) return 'active';
    if (this.isBlastActive(at)) return 'blast';
    return null;
  }
  canAffordBoost(boost) { return this.walletBalance(boost.currency) >= this.boostPrice(boost); }
  canBuyBoost(boost) { return !this.boostBlockReason(boost) && this.canAffordBoost(boost); }

  // Попередження про погіршення: новий буст слабший за діючий, а в діючого лишилося > 10% часу.
  // Вибухових бустів це не стосується.
  downgradeWarning(boost, at = Date.now()) {
    const current = this.getActiveBoost(at);
    if (!current || current.group === 'blast' || boost.group === 'blast') return null;
    if (boost.bonus >= current.bonus) return null;
    const secondsLeft = this.boostSecondsLeft(at);
    if (secondsLeft <= current.durationSec * DOWNGRADE_WARNING_TIME_SHARE) return null;
    return { current, secondsLeft };
  }

  // ---------- Доходи ----------
  bitsPerHoofRaw(at = Date.now()) { return this.baseBitsPerHoof * (1 + this.harmonyBonus + this.boostBonus(at)); }
  bitsPerSecondRaw(at = Date.now()) { return this.baseBitsPerSecond * (1 + this.harmonyBonus + this.boostBonus(at)); }

  // ---------- Покращення ----------
  upgradeCost(upgrade) { return Math.ceil(upgrade.baseCost * Math.pow(upgrade.growth, this.upgradesOwned[upgrade.id])); }
  isMaxed(upgrade) { return upgrade.maxOwned !== undefined && this.upgradesOwned[upgrade.id] >= upgrade.maxOwned; }
  // З'являється після першої покупки попереднього
  isUpgradeVisible(upgrade) {
    return !upgrade.previousId || this.upgradesOwned[upgrade.previousId] >= 1 || this.upgradesOwned[upgrade.id] > 0;
  }
  // Купівля відкривається після 10 попереднього
  isUpgradeUnlocked(upgrade) {
    return !upgrade.previousId || this.upgradesOwned[upgrade.previousId] >= UNLOCK_PREVIOUS_COUNT;
  }
  walletBalance(currency) { return currency === 'sparks' ? this.sparksOfFriendship : this.bitsPurse; }
  canAffordUpgrade(upgrade) {
    return !this.isMaxed(upgrade) && this.isUpgradeUnlocked(upgrade)
      && this.walletBalance(upgrade.currency) >= this.upgradeCost(upgrade);
  }
  spend(currency, amount) {
    if (currency === 'sparks') this.sparksOfFriendship -= amount; else this.bitsPurse -= amount;
  }

  // ---------- Дії ----------
  // Перетворює дробовий дохід на ціле число, а залишок переносить далі
  toWholeBits(rawAmount) {
    this.fractionCarry += rawAmount;
    const whole = Math.floor(this.fractionCarry + 1e-9);
    this.fractionCarry = Math.max(0, this.fractionCarry - whole);
    return whole;
  }

  earnBits(wholeAmount) {
    this.bitsPurse += wholeAmount;
    this.totalBitsMined += wholeAmount;
    const sparksDue = computeSparkProgress(this.totalBitsMined).count;
    if (sparksDue > this.sparksEverGranted) {
      this.sparksOfFriendship += sparksDue - this.sparksEverGranted;
      this.sparksEverGranted = sparksDue;
    }
  }

  clickHoof() {
    const gained = this.toWholeBits(this.bitsPerHoofRaw());
    this.earnBits(gained);
    this.onStateChange(this.serialize());
    return gained;
  }

  // Викликається рівно раз на кожну повну секунду
  passiveSecond(at = Date.now()) {
    const gained = this.toWholeBits(this.bitsPerSecondRaw(at));
    if (gained > 0) this.earnBits(gained);
  }

  buyUpgrade(id) {
    const upgrade = this.findUpgrade(id);
    if (!upgrade || !this.canAffordUpgrade(upgrade)) return false;
    this.spend(upgrade.currency, this.upgradeCost(upgrade));
    this.upgradesOwned[id] += 1;
    this.onStateChange(this.serialize());
    return true;
  }

  // Новий буст скасовує діючий
  buyBoost(id) {
    const boost = this.findBoost(id);
    if (!boost || !this.canBuyBoost(boost)) return false;
    this.spend(boost.currency, this.boostPrice(boost));
    this.activeBoost = { id, until: Date.now() + boost.durationSec * 1000 };
    this.onStateChange(this.serialize());
    return true;
  }

  // ---------- Збереження / завантаження ----------
  serialize() {
    return {
      bitsPurse: this.bitsPurse, sparksOfFriendship: this.sparksOfFriendship,
      totalBitsMined: this.totalBitsMined, sparksEverGranted: this.sparksEverGranted,
      fractionCarry: this.fractionCarry,
      upgradesOwned: { ...this.upgradesOwned },
      activeBoost: this.activeBoost ? { ...this.activeBoost } : null,
    };
  }
  loadState(data) {
    data = data || {};
    this.bitsPurse = Math.floor(Number(data.bitsPurse)) || 0;
    this.sparksOfFriendship = Math.floor(Number(data.sparksOfFriendship)) || 0;
    this.totalBitsMined = Math.floor(Number(data.totalBitsMined)) || 0;
    this.sparksEverGranted = Math.floor(Number(data.sparksEverGranted)) || 0;
    this.fractionCarry = Number(data.fractionCarry) || 0;
    ponyUpgradeCatalog.forEach(u => {
      let owned = Number(data.upgradesOwned && data.upgradesOwned[u.id]) || 0;
      if (u.maxOwned !== undefined) owned = Math.min(owned, u.maxOwned);
      this.upgradesOwned[u.id] = owned;
    });
    const saved = data.activeBoost;
    this.activeBoost = saved && this.findBoost(saved.id) && Number(saved.until) > 0
      ? { id: saved.id, until: Number(saved.until) } : null;
  }
}

/* ===================== Інтерфейс ===================== */
(function initPonyUi() {
  // т. — тисяча, млн. — мільйон, млрд. — мільярд, трлн. — трильйон
  const numberUnits = [
    { limit: 1e12, label: 'трлн.' }, { limit: 1e9, label: 'млрд.' },
    { limit: 1e6,  label: 'млн.'  }, { limit: 1e3, label: 'т.' },
  ];
  function formatNumber(value) {
    const n = Math.floor(value);
    if (n < 1000) return String(n);
    const unit = numberUnits.find(u => n >= u.limit);
    const scaled = n / unit.limit;
    const digits = scaled >= 100 ? 0 : scaled >= 10 ? 1 : 2;
    const text = scaled.toFixed(digits).replace(/\.?0+$/, '').replace('.', ',');
    return text + ' ' + unit.label;
  }
  const formatPercent = fraction => '+' + String(Number((fraction * 100).toFixed(1))).replace('.', ',') + '%';
  const formatTime = totalSeconds => {
    const m = Math.floor(totalSeconds / 60), s = totalSeconds % 60;
    return m + ':' + String(s).padStart(2, '0');
  };
  const formatDuration = sec => sec < 60 ? sec + ' с.' : (sec / 60) + ' хв.';

  const game = new PonyClicker({
    onStateChange: state => {
      // Місце для відправки стану на сервер:
      // fetch('/api/save', { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify(state) });
      try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch (e) {}
    },
  });
  try { game.loadState(JSON.parse(localStorage.getItem(SAVE_KEY))); } catch (e) {}

  const el = id => document.getElementById(id);
  const clickZone = el('clickZone');

  // Власне вікно підтвердження (стандартний confirm() може бути заблокований на сайті)
  let pendingConfirm = null;
  function askConfirm(text, okLabel, onOk) {
    el('modalText').textContent = text;
    el('modalOk').textContent = okLabel;
    pendingConfirm = onOk;
    el('modal').hidden = false;
  }
  function closeModal() { el('modal').hidden = true; pendingConfirm = null; }
  el('modalCancel').addEventListener('click', closeModal);
  el('modalOk').addEventListener('click', () => { const action = pendingConfirm; closeModal(); if (action) action(); render(); });

  function makeCard(extraClass, descText, onBuy) {
    const card = document.createElement('div');
    card.className = 'upgrade ' + extraClass;
    card.innerHTML = '<h3></h3><p></p><button type="button"></button>';
    card.querySelector('p').textContent = descText;
    card.querySelector('button').addEventListener('click', () => { onBuy(); render(); });
    return card;
  }

  const upgradeCards = {}, boostCards = {};
  const upgradeLists = { hoof: el('hoofShopList'), bakery: el('bakeryShopList'), harmony: el('harmonyShopList') };
  ponyUpgradeCatalog.forEach(upgrade => {
    const card = makeCard(upgrade.currency === 'sparks' ? 'sparks' : '', upgrade.desc, () => game.buyUpgrade(upgrade.id));
    upgradeLists[upgrade.kind].appendChild(card);
    upgradeCards[upgrade.id] = card;
  });

  const boostLists = { bits: el('bitsBoostList'), sparks: el('sparksBoostList'), blast: el('blastBoostList') };
  function tryBuyBoost(boost) {
    const warning = game.downgradeWarning(boost);
    if (!warning) { game.buyBoost(boost.id); return; }
    askConfirm(
      'Зараз діє «' + warning.current.name + '» (' + formatPercent(warning.current.bonus) + '), ще ' + formatTime(warning.secondsLeft) +
      '. Буст «' + boost.name + '» (' + formatPercent(boost.bonus) + ') скасує його, а приріст буде меншим — це погіршення. Купити все одно?',
      'Так, купити',
      () => game.buyBoost(boost.id)
    );
  }
  ponyBoostCatalog.forEach(boost => {
    let desc = formatPercent(boost.bonus) + ' до всіх бітсів на ' + formatDuration(boost.durationSec) + '.';
    if (boost.group === 'blast') desc += ' Інші бусти не купити, поки діє.';
    const card = makeCard(boost.group === 'blast' ? 'blast' : boost.group === 'sparks' ? 'sparks' : 'boost', desc, () => tryBuyBoost(boost));
    boostLists[boost.group].appendChild(card);
    boostCards[boost.id] = card;
  });

  function render() {
    const now = Date.now();
    el('bitsPurseLabel').textContent = formatNumber(game.bitsPurse);
    el('sparksLabel').textContent = formatNumber(game.sparksOfFriendship);
    el('perHoofLabel').textContent = formatNumber(Math.round(game.bitsPerHoofRaw(now)));
    el('perSecondLabel').textContent = formatNumber(Math.floor(game.bitsPerSecondRaw(now)));
    el('harmonyLabel').textContent = formatPercent(game.harmonyBonus);
    el('boostBonusLabel').textContent = formatPercent(game.boostBonus(now));

    const sparkInfo = game.sparkInfo;
    el('sparkProgress').style.width = (sparkInfo.remaining / sparkInfo.costEach * 100) + '%';
    el('sparkHint').textContent = 'До наступної Іскри ✨: ще ' + formatNumber(sparkInfo.costEach - sparkInfo.remaining) +
      ' бітсів (кожна Іскра зараз коштує ' + formatNumber(sparkInfo.costEach) + ')';

    ponyUpgradeCatalog.forEach(upgrade => {
      const card = upgradeCards[upgrade.id];
      const visible = game.isUpgradeVisible(upgrade);
      card.hidden = !visible;
      if (!visible) return;
      const icon = upgrade.currency === 'sparks' ? '✨' : '🪙';
      const owned = game.upgradesOwned[upgrade.id];
      card.querySelector('h3').textContent = upgrade.name + (upgrade.maxOwned === 1 ? '' : ' (×' + owned + ')');
      const button = card.querySelector('button');
      if (game.isMaxed(upgrade)) button.textContent = 'Куплено ✓';
      else if (!game.isUpgradeUnlocked(upgrade)) {
        const previous = game.findUpgrade(upgrade.previousId);
        button.textContent = 'Потрібно ' + UNLOCK_PREVIOUS_COUNT + '× ' + previous.name + ' (' + game.upgradesOwned[previous.id] + '/' + UNLOCK_PREVIOUS_COUNT + ')';
      } else button.textContent = 'Купити: ' + formatNumber(game.upgradeCost(upgrade)) + ' ' + icon;
      button.disabled = !game.canAffordUpgrade(upgrade);
    });

    const activeBoost = game.getActiveBoost(now);
    ponyBoostCatalog.forEach(boost => {
      const card = boostCards[boost.id];
      const icon = boost.currency === 'sparks' ? '✨' : '🪙';
      card.querySelector('h3').textContent = boost.name;
      const button = card.querySelector('button');
      const reason = game.boostBlockReason(boost, now);
      if (reason === 'active') button.textContent = 'Діє ще ' + formatTime(game.boostSecondsLeft(now));
      else if (reason === 'blast') button.textContent = 'Діє вибуховий пиріг';
      else button.textContent = 'Купити: ' + formatNumber(game.boostPrice(boost)) + ' ' + icon;
      button.disabled = !game.canBuyBoost(boost);
    });
    el('activeBoosts').innerHTML = activeBoost
      ? '<span class="boost-chip' + (activeBoost.group === 'blast' ? ' blast' : '') + '">' + activeBoost.name + ' · ' +
        formatPercent(activeBoost.bonus) + ' · ' + formatTime(game.boostSecondsLeft(now)) + '</span>'
      : '';
  }

  el('clickTarget').addEventListener('click', event => {
    const gained = game.clickHoof();
    const rect = clickZone.getBoundingClientRect();
    const floatText = document.createElement('div');
    floatText.className = 'float-text';
    floatText.textContent = '+' + formatNumber(gained);
    floatText.style.left = (event.clientX - rect.left - 10 + (Math.random() * 30 - 15)) + 'px';
    floatText.style.top = (event.clientY - rect.top - 20) + 'px';
    clickZone.appendChild(floatText);
    setTimeout(() => floatText.remove(), 900);
    render();
  });

  el('resetBtn').addEventListener('click', () => {
    askConfirm('Точно почати спочатку? Весь прогрес зникне.', 'Так, скинути', () => {
      game.loadState({});
      game.onStateChange(game.serialize());
    });
  });

  // Пасивний дохід: цілі бітси, рівно раз на кожну повну секунду
  let lastPassiveTime = Date.now();
  setInterval(() => {
    const now = Date.now();
    const elapsedSeconds = Math.floor((now - lastPassiveTime) / 1000);
    if (elapsedSeconds > 0) {
      const secondsToGrant = Math.min(elapsedSeconds, 3600); // запобіжник після довгого простою вкладки
      lastPassiveTime += elapsedSeconds * 1000;
      for (let i = 0; i < secondsToGrant; i++) {
        game.passiveSecond(lastPassiveTime - 1000 * (secondsToGrant - 1 - i));
      }
    }
    render();
  }, 200);

  setInterval(() => game.onStateChange(game.serialize()), 5000);
  render();
})();