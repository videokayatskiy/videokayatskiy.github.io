// Формула цен и прогноза. Один файл для страниц, калькулятора и тестов: цифры нигде не расходятся.
export const EUR_RATE = 110;            // расчётный курс автора, не курс ЦБ
export const REEL = 60;                 // один ИИ-ролик
// Просмотры одного ролика [обычно, удачно] для аудитории 0, от 1 000, от 10 000, от 100 000.
// «Обычно»: нижняя из опубликованных цифр (Reelyze, Socialinsider, Virlo; единственную цифру Virlo делим на 2).
// ВК и Дзен: осторожная оценка по кейсам и медиане LiveDune, таблиц по размеру аккаунта у них нет.
export const PLATFORMS = {
  instagram: { name: 'Instagram', views: [[350, 2200], [1100, 8400], [2700, 57000], [18000, 140000]] },
  youtube: { name: 'YouTube Shorts', views: [[100, 1300], [2600, 5200], [8400, 16800], [10200, 20300]] },
  tiktok: { name: 'TikTok', views: [[350, 700], [900, 5500], [3200, 28000], [34900, 78000]] },
  vk: { name: 'VK Клипы', views: [[100, 500], [300, 1500], [1000, 5000], [5000, 15000]], subs: 0.0012 },
  dzen: { name: 'Дзен', views: [[100, 500], [120, 700], [150, 1000], [200, 2000]], subs: 0.0012 },
};
export const MAIN = ['instagram', 'youtube', 'tiktok'];
export const FORECAST = { subs: [1 / 480, 0.002, 0.0015, 0.001], clicks: 0.002 }; // доля подписок по размеру аудитории (с нуля: 60 рилсов в месяц дают 100 подписчиков, так решил автор), доля переходов (допущение)
export const LONG = 5000, HOUR = 2500, EPISODE = 13900; // монтаж длинного видео, час съёмки, подкаст с рилсами
export const MINUTE = { cartoon: 8500, film: 25000 }; // один ИИ-мультфильм до минуты (от 5 штук, без скидок) и минута ИИ-фильма
export const minuteOff = n => (n >= 10 ? 20 : n >= 5 ? 15 : n >= 3 ? 10 : 0);
export const CUTS = 30;                 // рилсов уже в цене подкаста, каждый следующий по цене ИИ-ролика
const REDO = 10;                        // каждый круг правок сверх двух, % к цене
// 30 роликов стоят по 60 ₽, 1 440 роликов ровно 50 000 ₽, между ними цена плавно снижается.
const SLOPE = Math.log(REEL / (50000 / 1440)) / Math.log(1440 / 30);
export const streamPrice = n => Math.round(n * REEL * (Math.max(n, 30) / 30) ** -SLOPE / 10) * 10;
// Монтаж рилсов: один 500 ₽, дальше скидка по ступеням. 30 рилсов ровно 9 997 ₽, 60 рилсов 18 900 ₽, как в акциях.
export const REEL_ONE = 500, EPISODE_ONLY = 8500, CUT = 180; // рилс, подкаст без рилсов, рилс из подкаста (до 30 на выпуск)
export const TIERS = [[1, 500], [10, 450], [20, 400], [30, 9997 / 30], [40, 330], [50, 325], [60, 315]];
// Меньше рилсов никогда не стоит дороже, чем следующая ступень.
export const reelsPrice = n => Math.round(Math.min(n * TIERS.findLast(t => t[0] <= Math.max(n, 1))[1], ...TIERS.filter(t => t[0] > n && n > 0).map(t => t[0] * t[1])));
// Ведение: рилсы плюс темы, описания и публикация. 30 рилсов 15 900 ₽, 60 рилсов 22 500 ₽.
const withCare = n => reelsPrice(n) + Math.round(n <= 30 ? n * 5903 / 30 : 5903 - (n - 30) * 2303 / 30);
export const manageMonth = n => (n ? Math.min(...Array.from({ length: 61 - Math.min(n, 60) }, (_, i) => withCare(n + i))) : 0);
export const PLATFORM = 10000; // ведение: одна площадка в цене, каждая следующая, ₽ в месяц
// ВК и Дзен с нуля: ориентир автора, 20 подписчиков в месяц при 30 рилсах и 30 при 60.
export const localSubs = reels => Math.min(reels * 2 / 3, 10 + reels / 3);
export const termOff = m => (m >= 12 ? 20 : m >= 6 ? 15 : m >= 3 ? 10 : m >= 2 ? 5 : 0);
const longOff = () => 0, episodeOff = n => (n >= 8 ? 15 : n >= 4 ? 10 : 0), hourOff = n => (n >= 8 ? 10 : n >= 4 ? 5 : 0);
const less = (sum, off) => sum * (100 - off) / 100;

function base({ kind = 'manage', perDay = 2, reels: monthly = perDay * 30, months = 1, long = 0, hours = 0, episodes = 1, cuts = CUTS, perMonth = 5, filmMinutes = 1, redo = 0, audience = 0, platforms = MAIN, conv = 2, check = 0 }) {
  if (MINUTE[kind]) {
    const minutes = kind === 'film' ? filmMinutes : perMonth * months, full = minutes * MINUTE[kind] * (100 + REDO * redo) / 100, total = Math.round(less(full, kind === 'film' ? minuteOff(minutes) : 0));
    return { items: [[kind, minutes, full]], reels: 0, videos: minutes, pieces: minutes, total, full, save: full - total, unit: total / minutes, month: kind === 'film' ? total : total / months, views: 0, best: 0, subs: 0, clicks: 0, orders: 0, income: 0 };
  }
  const stream = kind === 'stream', podcast = kind === 'podcast', shows = episodes * months;
  const reels = (podcast ? cuts : monthly) * months, videos = podcast ? shows : stream ? 0 : long * months;
  const inside = Math.min(cuts, episodes * CUTS), fromShows = episodes ? inside * CUT + (cuts - inside) * REEL : 0, pod = episodes * EPISODE_ONLY + fromShows, care = manageMonth(monthly) - reelsPrice(monthly);
  const places = kind === 'manage' && (monthly || long) ? Math.max(platforms.length - 1, 0) : 0;
  // Строки расчёта: [что, сколько, сумма без скидок]. Их сумма минус скидка равна итогу.
  const items = (podcast ? [['episodes', shows, shows * EPISODE_ONLY], ['reels', reels, episodes ? fromShows * months : reels * REEL_ONE]] : stream ? [['ai', reels, reels * REEL]] : [['reels', reels, reels * REEL_ONE], ['care', 0, care * months], ['platforms', places, places * PLATFORM * months], ['long', videos, videos * LONG], ['hours', hours * months, hours * HOUR * months]]).filter(x => x[2]);
  const full = items.reduce((sum, x) => sum + x[2], 0);
  const total = podcast ? Math.round(episodes ? less(pod * months, episodeOff(shows)) : less(reelsPrice(cuts), termOff(months)) * months) : stream ? streamPrice(reels) : Math.round(less(manageMonth(monthly), termOff(months)) * months + less(long * LONG, longOff(long)) * months + less(hours * HOUR, hourOff(hours)) * months + places * PLATFORM * months);
  const of = i => platforms.reduce((sum, p) => sum + PLATFORMS[p].views[audience][i], 0), perClip = of(0), seen = reels * perClip;
  const subs = platforms.reduce((sum, p) => { const x = PLATFORMS[p], usual = reels * x.views[audience][0]; return sum + (x.subs ? Math.max(usual * Math.min(FORECAST.subs[audience], x.subs), localSubs(reels / months) * months) : usual * FORECAST.subs[audience]); }, 0);
  const clicks = Math.round(seen * FORECAST.clicks), raw = clicks * conv / 100, orders = raw < 10 ? Math.round(raw * 10) / 10 : Math.round(raw); // as shown, so that the formula adds up
  return { items, reels, videos, pieces: reels + videos, total, full, save: full - total, unit: reels + videos ? total / (reels + videos) : 0, month: total / months, perClip, views: seen, best: reels * of(1), subs: Math.round(subs), clicks, orders, income: Math.round(orders * check) };
}

// Вопросы калькулятора: «да» добавляет от 500 до 10 000 ₽ по сложности, «нет» цену не меняет. Спрашиваем только о том, чего нет в базовой цене.
// per: once один раз, month в месяц, unit за видео, мультфильм или минуту фильма. Тексты: [вопрос, коротко для заказа].
export const EXTRAS = {
  // ведение, подкасты, ролики
  script: { rub: 4100, per: 'unit', kinds: 'manage podcast', ru: ['Написать сценарий длинного видео?', 'сценарий видео'], en: ['Write the script for the long video?', 'video script'], sr: ['Napisati scenario za dugi video?', 'scenario videa'] },
  sort: { rub: 1500, per: 'unit', kinds: 'manage podcast', ru: ['Отобрать лучшие дубли за вас?', 'отбор дублей'], en: ['Select the best takes for you?', 'selecting takes'], sr: ['Izabrati najbolje kadrove umesto vas?', 'izbor kadrova'] },
  subtitles: { rub: 5200, per: 'unit', kinds: 'podcast', ru: ['Субтитры ко всему выпуску?', 'субтитры ко всему выпуску'], en: ['Subtitles for the whole episode?', 'full episode subtitles'], sr: ['Titlovi za celu epizodu?', 'titlovi za celu epizodu'] },
  translate: { rub: 6800, per: 'unit', kinds: 'manage podcast', ru: ['Перевести на второй язык?', 'перевод'], en: ['Translate into a second language?', 'translation'], sr: ['Prevesti na drugi jezik?', 'prevod'] },
  graphics: { rub: 8000, per: 'month', kinds: 'manage podcast stream', ru: ['Сложная графика и анимация?', 'сложная графика'], en: ['Complex graphics and animation?', 'complex graphics'], sr: ['Složena grafika i animacija?', 'složena grafika'] },
  avatar: { rub: 10000, per: 'month', kinds: 'stream', ru: ['Сделать вашего цифрового двойника?', 'цифровой двойник'], en: ['Create your digital double?', 'digital double'], sr: ['Napraviti vašeg digitalnog dvojnika?', 'digitalni dvojnik'] },
  voice: { rub: 6000, per: 'month', kinds: 'stream', ru: ['Озвучить ролики голосом ИИ?', 'озвучка'], en: ['Add an AI voice-over?', 'voice-over'], sr: ['Dodati AI glas?', 'AI glas'] },
  texts: { rub: 5000, per: 'month', kinds: 'stream', ru: ['Придумать темы и тексты с нуля?', 'темы и тексты'], en: ['Create topics and texts from scratch?', 'topics and texts'], sr: ['Smisliti teme i tekstove od nule?', 'teme i tekstovi'] },
  covers: { rub: 3000, per: 'month', kinds: 'manage podcast stream', ru: ['Обложки для рилсов?', 'обложки рилсов'], en: ['Covers for the reels?', 'reel covers'], sr: ['Naslovne slike za rilsove?', 'naslovne slike rilsova'] },
  comments: { rub: 7000, per: 'month', kinds: 'manage', ru: ['Отвечать на комментарии и сообщения?', 'ответы на комментарии'], en: ['Answer comments and messages?', 'answering comments'], sr: ['Odgovarati na komentare i poruke?', 'odgovori na komentare'] },
  stories: { rub: 5000, per: 'month', kinds: 'manage', ru: ['Вести сторис?', 'сторис'], en: ['Run your stories?', 'stories'], sr: ['Voditi storije?', 'storiji'] },
  profile: { rub: 3400, per: 'once', kinds: 'manage', ru: ['Оформить профиль?', 'оформление профиля'], en: ['Design the profile?', 'profile design'], sr: ['Urediti profil?', 'uređenje profila'] },
  weekly: { rub: 2500, per: 'month', kinds: 'manage', ru: ['Разбирать результаты каждую неделю?', 'разбор каждую неделю'], en: ['Review the results every week?', 'weekly review'], sr: ['Analizirati rezultate svake nedelje?', 'nedeljna analiza'] },
  // мультфильмы
  'c-photo': { rub: 5000, per: 'once', kinds: 'cartoon', ru: ['Сделать героя похожим на вас или вашего ребёнка?', 'герой по фото'], en: ['Make the hero look like you or your child?', 'hero from a photo'], sr: ['Da junak liči na vas ili vaše dete?', 'junak po fotografiji'] },
  'c-heroes': { rub: 1000, per: 'unit', kinds: 'cartoon', ru: ['Больше трёх героев?', 'больше трёх героев'], en: ['More than three characters?', 'over three characters'], sr: ['Više od tri junaka?', 'više od tri junaka'] },
  'c-new': { rub: 1500, per: 'unit', kinds: 'cartoon', ru: ['Новые герои в каждом мультфильме?', 'новые герои каждый раз'], en: ['New characters in every cartoon?', 'new characters each time'], sr: ['Novi junaci u svakom crtanom?', 'novi junaci svaki put'] },
  'c-places': { rub: 800, per: 'unit', kinds: 'cartoon', ru: ['Больше трёх мест действия?', 'больше трёх мест'], en: ['More than three locations?', 'over three locations'], sr: ['Više od tri mesta radnje?', 'više od tri mesta'] },
  'c-talk': { rub: 1800, per: 'unit', kinds: 'cartoon', ru: ['Герои говорят, губы совпадают с речью?', 'речь героев с движением губ'], en: ['Talking characters with matching lips?', 'lip-synced speech'], sr: ['Junaci govore, usne prate govor?', 'govor sa pokretom usana'] },
  'c-song': { rub: 2000, per: 'unit', kinds: 'cartoon', ru: ['Написать песню для мультфильма?', 'песня'], en: ['Write a song for the cartoon?', 'song'], sr: ['Napisati pesmu za crtani?', 'pesma'] },
  'c-action': { rub: 1600, per: 'unit', kinds: 'cartoon', ru: ['Погони, танцы или сложные движения?', 'сложные движения'], en: ['Chases, dances or complex movement?', 'complex movement'], sr: ['Potere, ples ili složeni pokreti?', 'složeni pokreti'] },
  'c-3d': { rub: 2000, per: 'unit', kinds: 'cartoon', ru: ['Объёмная 3D-картинка, как в кино?', '3D-картинка'], en: ['A cinema-like 3D look?', '3D look'], sr: ['3D slika kao u bioskopu?', '3D slika'] },
  'c-lang': { rub: 1200, per: 'unit', kinds: 'cartoon', ru: ['Озвучить на втором языке?', 'второй язык'], en: ['Voice it in a second language?', 'second language'], sr: ['Glasovi na drugom jeziku?', 'drugi jezik'] },
  'c-frame': { rub: 500, per: 'unit', kinds: 'cartoon', ru: ['И вертикальная, и горизонтальная версии?', 'две версии кадра'], en: ['Both vertical and horizontal versions?', 'two frame versions'], sr: ['I vertikalna i horizontalna verzija?', 'dve verzije kadra'] },
  'c-intro': { rub: 3000, per: 'once', kinds: 'cartoon', ru: ['Сделать заставку сериала?', 'заставка'], en: ['Make a series intro?', 'series intro'], sr: ['Napraviti uvodnu špicu?', 'uvodna špica'] },
  'c-pictures': { rub: 2500, per: 'once', kinds: 'cartoon', ru: ['Картинки героев для соцсетей и печати?', 'картинки героев'], en: ['Character pictures for social media and print?', 'character pictures'], sr: ['Slike junaka za mreže i štampu?', 'slike junaka'] },
  // фильмы
  'f-photo': { rub: 6000, per: 'once', kinds: 'film', ru: ['Сделать героя похожим на вас?', 'герой по фото'], en: ['Make the hero look like you?', 'hero from a photo'], sr: ['Da junak liči na vas?', 'junak po fotografiji'] },
  'f-heroes': { rub: 8000, per: 'once', kinds: 'film', ru: ['Больше трёх героев?', 'больше трёх героев'], en: ['More than three characters?', 'over three characters'], sr: ['Više od tri junaka?', 'više od tri junaka'] },
  'f-places': { rub: 3000, per: 'unit', kinds: 'film', ru: ['Больше трёх мест действия?', 'больше трёх мест'], en: ['More than three locations?', 'over three locations'], sr: ['Više od tri mesta radnje?', 'više od tri mesta'] },
  'f-talk': { rub: 5000, per: 'unit', kinds: 'film', ru: ['Герои говорят в кадре?', 'речь в кадре'], en: ['Do the characters talk on camera?', 'speech on camera'], sr: ['Junaci govore u kadru?', 'govor u kadru'] },
  'f-action': { rub: 9000, per: 'unit', kinds: 'film', ru: ['Погони, драки или толпа?', 'погони, драки, толпа'], en: ['Chases, fights or crowds?', 'chases, fights, crowds'], sr: ['Potere, borbe ili gužva?', 'potere, borbe, gužva'] },
  'f-history': { rub: 7000, per: 'once', kinds: 'film', ru: ['Историческая эпоха с точными костюмами?', 'историческая эпоха'], en: ['A historical period with accurate costumes?', 'historical period'], sr: ['Istorijsko doba sa tačnim kostimima?', 'istorijsko doba'] },
  'f-effects': { rub: 6000, per: 'unit', kinds: 'film', ru: ['Огонь, вода, магия или превращения?', 'сложные эффекты'], en: ['Fire, water, magic or transformations?', 'complex effects'], sr: ['Vatra, voda, magija ili preobražaji?', 'složeni efekti'] },
  'f-real': { rub: 10000, per: 'once', kinds: 'film', ru: ['Соединить с живой съёмкой?', 'живая съёмка в фильме'], en: ['Combine it with real footage?', 'real footage'], sr: ['Spojiti sa pravim snimcima?', 'pravi snimci'] },
  'f-score': { rub: 5000, per: 'once', kinds: 'film', ru: ['Написать свою музыку для фильма?', 'своя музыка'], en: ['Write original music for the film?', 'original music'], sr: ['Napisati muziku za film?', 'sopstvena muzika'] },
  'f-lang': { rub: 3000, per: 'unit', kinds: 'film', ru: ['Озвучить на втором языке?', 'второй язык'], en: ['Voice it in a second language?', 'second language'], sr: ['Glasovi na drugom jeziku?', 'drugi jezik'] },
  'f-subs': { rub: 500, per: 'unit', kinds: 'film', ru: ['Добавить субтитры?', 'субтитры'], en: ['Add subtitles?', 'subtitles'], sr: ['Dodati titlove?', 'titlovi'] },
  'f-frame': { rub: 2000, per: 'unit', kinds: 'film', ru: ['И вертикальная, и горизонтальная версии?', 'две версии кадра'], en: ['Both vertical and horizontal versions?', 'two frame versions'], sr: ['I vertikalna i horizontalna verzija?', 'dve verzije kadra'] },
  'f-trailer': { rub: 5000, per: 'once', kinds: 'film', ru: ['Сделать трейлер на 15 секунд?', 'трейлер'], en: ['Make a 15 second trailer?', 'trailer'], sr: ['Napraviti trejler od 15 sekundi?', 'trejler'] },
  'f-poster': { rub: 2500, per: 'once', kinds: 'film', ru: ['Сделать афишу?', 'афиша'], en: ['Make a poster?', 'poster'], sr: ['Napraviti plakat?', 'plakat'] },
  // для всех
  topic: { rub: 3900, per: 'once', kinds: 'manage podcast stream cartoon film', ru: ['Самому глубоко изучить вашу тему?', 'изучение темы'], en: ['Study your topic in depth myself?', 'topic research'], sr: ['Da sam detaljno istražim temu?', 'istraživanje teme'] },
  fast: { pct: 30, kinds: 'manage podcast stream cartoon film', ru: ['Сделать срочно, без очереди?', 'срочно'], en: ['Urgent, ahead of the queue?', 'urgent'], sr: ['Hitno, preko reda?', 'hitno'] },
};
const PER_TEXT = { ru: { once: 'один раз', month: 'за 30 дней', unit: 'за видео', cartoon: 'за мультфильм', film: 'за минуту', upto: 'не больше' }, en: { once: 'once', month: 'per 30 days', unit: 'per video', cartoon: 'per cartoon', film: 'per minute', upto: 'up to' }, sr: { once: 'jednom', month: 'za 30 dana', unit: 'po videu', cartoon: 'po crtanom', film: 'po minutu', upto: 'najviše' } };
/** The price under a question of the calculator. */
export const extraTag = (k, lang) => { const x = EXTRAS[k], t = PER_TEXT[lang]; return x.pct ? `+${x.pct}%, ${t.upto} ${money(10000, lang)}` : `+${money(x.rub, lang)} ${x.per === 'unit' ? t[x.kinds] || t.unit : t[x.per]}`; };
const bound = x => Math.min(Math.max(x, 500), 10000);
const asked = (k, o) => EXTRAS[k].kinds.split(' ').includes(o.kind ?? 'manage');
/** How many times an answer is charged: 0 when there is nothing to do it for. */
const times = (k, r, months) => ({ unit: r.videos, month: months, once: 1 })[EXTRAS[k].per] ?? 1;
/** The price with the answers "yes": they are added after the discounts. */
export function calc(o = {}) {
  const r = base(o), months = o.kind === 'film' ? 1 : o.months ?? 1, on = r.total ? (o.extras || []).filter(k => asked(k, o)) : [];
  const work = on.reduce((sum, k) => sum + (EXTRAS[k].rub || 0) * times(k, r, months), 0);
  const extra = work + (on.some(k => EXTRAS[k].pct) ? bound(Math.round((r.total + work) * 0.3)) : 0), total = r.total + extra;
  return { ...r, extra, total, full: r.full + extra, unit: r.pieces ? total / r.pieces : 0, month: o.kind === 'film' ? total : total / months };
}

export const DEAL_TEXT = {
  ru: { off: 'Скидка', was: 'вместо', now: 'всего', next: 'До скидки', left: 'осталось рилсов', from: 'от', tiers: 'Скидка за количество рилсов', items: { reels: 'Рилсы', ai: 'ИИ-ролики', care: 'Темы, описания и публикация', platforms: 'Дополнительные площадки', long: 'Длинные видео', hours: 'Часы съёмки', episodes: 'Подкасты', cartoon: 'Мультфильмы', film: 'Минуты фильма' }, extra: 'Дополнительная работа' },
  en: { off: 'Discount', was: 'instead of', now: 'only', next: 'To reach', left: 'reels to go', from: 'from', tiers: 'Discount for the number of reels', items: { reels: 'Reels', ai: 'AI clips', care: 'Topics, captions and publishing', platforms: 'Extra platforms', long: 'Long videos', hours: 'Filming hours', episodes: 'Podcasts', cartoon: 'Cartoons', film: 'Film minutes' }, extra: 'Extra work' },
  sr: { off: 'Popust', was: 'umesto', now: 'samo', next: 'Do popusta', left: 'preostalo rilsova', from: 'od', tiers: 'Popust za količinu rilsova', items: { reels: 'Rilsovi', ai: 'AI klipovi', care: 'Teme, opisi i objavljivanje', platforms: 'Dodatne platforme', long: 'Duga videa', hours: 'Sati snimanja', episodes: 'Podkasti', cartoon: 'Crtani filmovi', film: 'Minuti filma' }, extra: 'Dodatni rad' },
};
export const tierOff = price => Math.round((REEL_ONE - price) / REEL_ONE * 100);
/** Lines of the calculator: they always add up to the total. */
export const calcLines = (r, lang) => { const t = DEAL_TEXT[lang], list = r.items.map(([k, n, sum]) => [n ? `${t.items[k]}: ${spaced(n, lang)}` : t.items[k], sum]);
  if (r.save) list.push([`${t.off} ${Math.max(Math.round(r.save / (r.full - r.extra) * 100), 1)}%`, -r.save]); if (r.extra) list.push([t.extra, r.extra]); return list; };

export const spaced = (n, lang) => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, { ru: '\u00a0', en: ',', sr: '.' }[lang]);
/** An amount in roubles, shown in the currency of the language. */
export function money(rub, lang) {
  if (lang === 'ru') return `${spaced(rub, lang)}\u00a0₽`;
  const eur = rub / EUR_RATE;
  if (eur < 10) return `€${lang === 'sr' ? eur.toFixed(2).replace('.', ',') : eur.toFixed(2)}`;
  return `€${spaced(eur, lang)}`;
}
const added = (o, lang) => { const on = (o.extras || []).filter(k => asked(k, o)); return on.length ? ` ${DEAL_TEXT[lang].extra}: ${on.map(k => EXTRAS[k][lang][1]).join(', ')}.` : ''; };
const line = (w, lang) => (o, r) => MINUTE[o.kind] ? `${w.hi} ${w[o.kind]}, ${w.minutes}: ${r.pieces}${o.kind === 'cartoon' ? `, ${w.months}: ${o.months}` : ''}, ${w.redo}: ${2 + o.redo}. ${w.price[0].toUpperCase()}${w.price.slice(1)} ${money(r.total, lang)}.${added(o, lang)}${o.info ? ` ${o.info}.` : ''} ${w.end}` : `${w.hi} ${w[o.kind]}, ${o.kind === 'podcast' ? `${w.episodes}: ${o.episodes}, ${w.cuts}: ${o.cuts}` : `${w.perDay}: ${o.reels ?? o.perDay * 30}`}, ${w.months}: ${o.months}${o.kind === 'manage' ? `, ${w.long}: ${o.long}, ${w.hours}: ${o.hours}` : ''}. ${w.where}: ${o.platforms.map(p => PLATFORMS[p].name).join(', ')}. ${w.audience}: ${['0', '1 000+', '10 000+', '100 000+'][o.audience]}. ${w.all}: ${r.pieces}, ${w.price} ${money(r.total, lang)}.${added(o, lang)}${o.info ? ` ${o.info}.` : ''} ${w.end}`;
export const ORDER = {
  ru: line({ hi: 'Здравствуйте! Хочу заказать по калькулятору:', manage: 'ведение под ключ', stream: 'ИИ-ролики файлами', podcast: 'подкаст и рилсы', where: 'Площадки', audience: 'Подписчиков сейчас', cartoon: 'ИИ-мультфильм', film: 'ИИ-фильм', minutes: 'минут', redo: 'кругов правок', episodes: 'подкастов за 30 дней', cuts: 'рилсов за 30 дней', perDay: 'рилсов за 30 дней', months: 'месяцев', long: 'длинных видео за 30 дней', hours: 'часов съёмки за 30 дней', all: 'Всего роликов', price: 'стоимость', end: 'Пришлите, пожалуйста, ссылку на оплату.' }, 'ru'),
  en: line({ hi: 'Hello! I would like to order from the calculator:', manage: 'full management', stream: 'AI clips as files', podcast: 'podcast and reels', where: 'Platforms', audience: 'Followers now', cartoon: 'AI cartoon', film: 'AI film', minutes: 'minutes', redo: 'rounds of changes', episodes: 'podcasts per 30 days', cuts: 'reels per 30 days', perDay: 'reels per 30 days', months: 'months', long: 'long videos per 30 days', hours: 'filming hours per 30 days', all: 'Videos in total', price: 'price', end: 'Please send me a payment link.' }, 'en'),
  sr: line({ hi: 'Zdravo! Želim da naručim po kalkulatoru:', manage: 'kompletno vođenje', stream: 'AI klipovi kao fajlovi', podcast: 'podkast i rilsovi', where: 'Platforme', audience: 'Pratilaca sada', cartoon: 'AI crtani film', film: 'AI film', minutes: 'minuta', redo: 'krugova izmena', episodes: 'podkasta za 30 dana', cuts: 'rilsova za 30 dana', perDay: 'rilsova za 30 dana', months: 'meseci', long: 'dugih videa za 30 dana', hours: 'sati snimanja za 30 dana', all: 'Ukupno videa', price: 'cena', end: 'Molim vas, pošaljite mi link za plaćanje.' }, 'sr'),
};
/** An amount typed by the visitor in the currency of the page. */
export const cash = (n, lang) => money(lang === 'ru' ? n : Math.max(n, 10) * EUR_RATE, lang);
const dec = (n, lang) => (n < 10 ? String(n).replace('.', lang === 'en' ? '.' : ',') : spaced(n, lang));
/** What the calculator shows for the chosen options. */
export const show = (o, lang) => { const r = calc(o), m = x => money(x, lang), n = x => spaced(x, lang);
  return { pieces: n(r.pieces), unit: m(r.unit), total: m(r.total), month: m(r.month), save: m(r.save), extra: m(r.extra), views: n(r.views), best: n(r.best), subs: n(r.subs), clicks: n(r.clicks), orders: dec(r.orders, lang), income: r.income ? cash(r.income, lang) : '0', reels: n(r.reels), perClip: n(r.perClip || 0), conv: `${o.conv}%`, check: o.check ? cash(o.check, lang) : '0' }; };

// Каждое число можно двигать ползунком или вписать.
function linkDials(form) {
  for (const box of form.querySelectorAll('.dial')) {
    const range = box.querySelector('[type=range]'), typed = box.querySelector('[type=number]');
    range.addEventListener('input', () => { typed.value = range.value; });
    typed.addEventListener('input', () => { range.value = typed.value === '' ? range.min : typed.value; });
    typed.addEventListener('change', () => { typed.value = range.value; });
    typed.value = range.value;
  }
}
function fillLines(list, lines, lang) {
  list.replaceChildren(...lines.map(([a, b]) => { const li = document.createElement('li'), x = document.createElement('span'), y = document.createElement('b'); x.textContent = a; y.textContent = b ? `${b < 0 ? '−' : ''}${money(Math.abs(b), lang)}` : BRIEF[lang].free; if (b < 0) li.className = 'off'; li.append(x, y); return li; }));
}
function dealText(form, n, lang) {
  const t = DEAL_TEXT[lang], box = form.querySelector('.tiers'), full = n * REEL_ONE, sum = reelsPrice(n), next = TIERS.find(x => x[0] > n);
  box.hidden = !n; if (!n) return;
  const now = TIERS.findLast(x => x[0] <= n); for (const x of box.querySelectorAll('[data-tier]')) x.classList.toggle('on', Number(x.dataset.tier) === now[0] && n >= 10);
  box.querySelector('.now').textContent = sum < full ? `${t.off} ${Math.round((full - sum) / full * 100)}%: ${t.now} ${money(sum, lang)} ${t.was} ${money(full, lang)}` : `${n} × ${money(REEL_ONE, lang)} = ${money(full, lang)}`;
  box.querySelector('.next').textContent = !next ? '' : lang === 'en' ? `${next[0] - n} more for ${tierOff(next[1])}% off` : `${t.next} ${tierOff(next[1])}% ${t.left}: ${next[0] - n}`;
}

if (typeof document !== 'undefined') for (const form of document.querySelectorAll('#calculator form')) {
  const lang = document.documentElement.lang, buy = form.querySelector('.go');
  linkDials(form);
  const update = () => {
    const o = { kind: form.elements.kind.value, info: form.elements.info.value.replace(/\s+/g, ' ').trim() };
    for (const k of ['reels', 'months', 'long', 'hours', 'episodes', 'perMonth', 'filmMinutes', 'redo', 'conv']) o[k] = Number(form.elements[k].value);
    o.cuts = o.reels;
    o.check = Math.min(Math.max(Number(form.elements.check.value) || 0, 0), 1e8);
    o.audience = Number(form.elements.audience.value);
    const boxes = [...form.querySelectorAll('[name=platforms]')];
    if (!boxes.some(x => x.checked)) boxes[0].checked = true;
    o.platforms = boxes.filter(x => x.checked).map(x => x.value);
    o.extras = [...form.querySelectorAll('[name^="x-"][value=yes]:checked')].filter(x => asked(x.name.slice(2), o) && (EXTRAS[x.name.slice(2)].per !== 'unit' || calc(o).videos)).map(x => x.name.slice(2));
    for (const x of form.parentElement.querySelectorAll('[data-for]')) x.hidden = !x.dataset.for.split(' ').includes(o.kind);
    const videos = calc(o).videos; for (const x of form.querySelectorAll('[data-x]')) if (EXTRAS[x.dataset.x].per === 'unit' && !videos) x.hidden = true; // no video, nothing to ask about
    for (const [k, v] of Object.entries(show(o, lang))) for (const x of form.querySelectorAll(`[data-out="${k}"]`)) x.textContent = v;
    const r = calc(o); dealText(form, o.kind === 'manage' || (o.kind === 'podcast' && !o.episodes) ? o.reels : 0, lang); fillLines(form.querySelector('.calc-lines'), calcLines(r, lang), lang); buy.hidden = !r.total;
    if (form.dataset.chat) buy.href = `${form.dataset.chat}?text=${encodeURIComponent(ORDER[lang](o, r))}`;
  };
  form.addEventListener('input', update); form.addEventListener('submit', e => e.preventDefault()); update();
}

// Бриф на монтаж: вопросы, цены и текст сметы. free: уже в цене. per: 'unit' за ролик, 'once' за весь заказ.
// Цена в rub: [за рилс, за длинное видео, за подкаст].
export const BRIEF = {
  units: { reel: { max: 60 }, long: { max: 20 }, podcast: { max: 20 } },
  questions: [
    { key: 'script', pay: 'yes', rub: [450, 4100, 4100], ru: ['Написать сценарий за вас?', 'написать сценарий'], en: ['Write the script for you?', 'write the script'], sr: ['Napisati scenario umesto vas?', 'napisati scenario'] },
    { key: 'sorted', pay: 'yes', rub: [150, 1500, 1500], ru: ['Отобрать лучшие дубли за вас?', 'отобрать дубли'], en: ['Select the best takes for you?', 'select the takes'], sr: ['Izabrati najbolje kadrove umesto vas?', 'izabrati kadrove'] },
    { key: 'topic', pay: 'yes', rub: 3900, per: 'once', ru: ['Мне самому разобраться в теме и найти сильные мысли?', 'разобраться в теме'], en: ['Should I study the topic and find the strong points myself?', 'study the topic'], sr: ['Da sam istražim temu i nađem jake misli?', 'istražiti temu'] },
    { key: 'much', pay: 'yes', rub: 3000, per: 'once', ru: ['Исходников больше 2 часов?', 'исходников больше 2 часов'], en: ['Is there more than 2 hours of footage?', 'over 2 hours of footage'], sr: ['Ima li više od 2 sata snimaka?', 'više od 2 sata snimaka'] },
    { key: 'noise', pay: 'yes', rub: [100, 1000, 2000], ru: ['Спасти сильно испорченный звук?', 'спасти испорченный звук'], en: ['Rescue badly damaged sound?', 'rescue damaged sound'], sr: ['Spasiti jako oštećen zvuk?', 'spasiti oštećen zvuk'] },
    { key: 'subs', pay: 'yes', rub: [150, 2600, 5200], ru: ['Нужны анимированные субтитры в вашем стиле?', 'анимированные субтитры'], en: ['Do you need animated subtitles in your style?', 'animated subtitles'], sr: ['Da li su potrebni animirani titlovi u vašem stilu?', 'animirani titlovi'] },
    { key: 'second', pay: 'yes', rub: [340, 6800, 10000], ru: ['Нужен перевод на второй язык?', 'перевод'], en: ['Do you need a second language?', 'translation'], sr: ['Da li je potreban prevod na drugi jezik?', 'prevod'] },
    { key: 'graphics', pay: 'yes', rub: [500, 4000, 5000], ru: ['Нужны сложная графика и анимация?', 'сложная графика'], en: ['Do you need complex graphics and animation?', 'complex graphics'], sr: ['Da li su potrebne složena grafika i animacija?', 'složena grafika'] },
    { key: 'music', pay: 'yes', rub: [50, 500, 700], ru: ['Купить музыку с лицензией?', 'музыка с лицензией'], en: ['Buy licensed music?', 'licensed music'], sr: ['Kupiti muziku sa licencom?', 'muzika sa licencom'] },
    { key: 'cover', pay: 'yes', rub: [300, 800, 800], ru: ['Сделать 3 варианта обложки?', '3 варианта обложки'], en: ['Make 3 thumbnail options?', '3 thumbnail options'], sr: ['Napraviti 3 predloga naslovne slike?', '3 naslovne slike'] },
    { key: 'brand', pay: 'yes', rub: 3000, per: 'once', ru: ['Подобрать вам фирменные цвета и шрифты?', 'подобрать цвета и шрифты'], en: ['Choose brand colours and fonts for you?', 'choose colours and fonts'], sr: ['Izabrati boje i fontove vašeg brenda?', 'izabrati boje i fontove'] },
    { key: 'post', pay: 'yes', rub: [60, 500, 500], ru: ['Выложить готовое за вас?', 'публикация'], en: ['Should I publish the result for you?', 'publishing'], sr: ['Da objavim umesto vas?', 'objavljivanje'] },
    { key: 'film', pay: 'yes', rub: 5200, per: 'once', ru: ['Нужна съёмка? До 2 часов', 'съёмка 2 часа'], en: ['Do you need filming? Up to 2 hours', 'filming, 2 hours'], sr: ['Da li je potrebno snimanje? Do 2 sata', 'snimanje 2 sata'] },
    { key: 'fast', pay: 'yes', pct: 30, ru: ['Нужно срочно, без очереди?', 'срочно'], en: ['Is it urgent, ahead of the queue?', 'urgent'], sr: ['Da li je hitno, preko reda?', 'hitno'] },
  ],
  ru: { title: 'Бриф на монтаж: узнайте цену за 2 минуты', lead: 'Ответьте на вопросы, и вы сразу увидите цену и смету. Я получу всё, что нужно знать для работы, и не буду переспрашивать.', open: 'Рассчитать монтаж', about: 'О вас и задаче', work: 'Что смонтировать', ask: 'Ответьте да или нет', yes: 'Да', no: 'Нет', free: 'в цене',
    business: 'Чем вы занимаетесь', businessHint: 'Например: преподаю вокал', audience: 'Кто будет смотреть', audienceHint: 'Например: взрослые, которые хотят петь', goal: 'Главная задача видео', goals: ['Привлечь клиентов', 'Вызвать доверие', 'Набрать просмотры', 'Продать продукт', 'Сохранить событие'], values: 'Что важно передать, до 3 ценностей', valueList: ['Экспертность', 'Искренность', 'Забота', 'Статус', 'Энергия', 'Юмор'],
    style: 'Стиль монтажа', styles: ['Спокойный', 'Динамичный', 'Как в кино'], kinds: ['Рилсы до 1 минуты', 'Видео до 20 минут', 'Подкаст до 1 часа'], count: 'Сколько штук', date: 'К какому числу нужно', link: 'Ссылка на пример, который нравится', wish: 'Что ещё важно', left: 'Осталось ответить', price: 'Цена', each: 'за штуку', list: 'Ваша смета', base: 'Монтаж', send: 'Отправить смету', note: 'Откроется Telegram с готовым текстом. Нажмите «Отправить», и смета придёт мне.', wait: 'Цена появится, когда вы ответите на все вопросы.', names: ['Рилсы', 'Видео до 20 минут', 'Подкасты до 1 часа'], msg: ['СМЕТА НА МОНТАЖ', 'Кто', 'Задача', 'Ценности', 'Зритель', 'Объём', 'Стиль', 'Сделать', 'Срок', 'Пример', 'Важно', 'ЦЕНА', 'обычный'] },
  en: { title: 'Editing brief: get your price in 2 minutes', lead: 'Answer the questions and see the price and the estimate at once. I get everything I need to start, so there is no need to ask you again.', open: 'Price my editing', about: 'You and your goal', work: 'What to edit', ask: 'Answer yes or no', yes: 'Yes', no: 'No', free: 'included',
    business: 'What you do', businessHint: 'For example: I teach singing', audience: 'Who will watch', audienceHint: 'For example: adults who want to sing', goal: 'Main goal of the video', goals: ['Attract clients', 'Build trust', 'Get views', 'Sell a product', 'Keep a memory'], values: 'What to convey, up to 3 values', valueList: ['Expertise', 'Sincerity', 'Care', 'Status', 'Energy', 'Humour'],
    style: 'Editing style', styles: ['Calm', 'Dynamic', 'Cinematic'], kinds: ['Reels up to 1 minute', 'Videos up to 20 minutes', 'Podcast up to 1 hour'], count: 'How many', date: 'When you need it', link: 'Link to an example you like', wish: 'What else matters', left: 'Questions left', price: 'Price', each: 'each', list: 'Your estimate', base: 'Editing', send: 'Send the estimate', note: 'Telegram opens with the text ready. Press “Send” and the estimate comes to me.', wait: 'The price appears when you have answered every question.', names: ['Reels', 'Videos up to 20 minutes', 'Podcasts up to 1 hour'], msg: ['EDITING ESTIMATE', 'Who', 'Goal', 'Values', 'Viewer', 'Volume', 'Style', 'To do', 'Deadline', 'Example', 'Important', 'PRICE', 'standard'] },
  sr: { title: 'Upitnik za montažu: cena za 2 minuta', lead: 'Odgovorite na pitanja i odmah vidite cenu i predračun. Dobijam sve što mi treba za rad, pa nema dodatnih pitanja.', open: 'Izračunaj montažu', about: 'O vama i zadatku', work: 'Šta montiramo', ask: 'Odgovorite sa da ili ne', yes: 'Da', no: 'Ne', free: 'u ceni',
    business: 'Čime se bavite', businessHint: 'Na primer: predajem pevanje', audience: 'Ko će gledati', audienceHint: 'Na primer: odrasli koji žele da pevaju', goal: 'Glavni cilj videa', goals: ['Privući klijente', 'Izgraditi poverenje', 'Dobiti preglede', 'Prodati proizvod', 'Sačuvati uspomenu'], values: 'Šta preneti, do 3 vrednosti', valueList: ['Stručnost', 'Iskrenost', 'Briga', 'Status', 'Energija', 'Humor'],
    style: 'Stil montaže', styles: ['Miran', 'Dinamičan', 'Kao na filmu'], kinds: ['Rilsovi do 1 minuta', 'Video do 20 minuta', 'Podkast do 1 sata'], count: 'Koliko komada', date: 'Do kog datuma', link: 'Link ka primeru koji vam se dopada', wish: 'Šta je još važno', left: 'Preostalo pitanja', price: 'Cena', each: 'po komadu', list: 'Vaš predračun', base: 'Montaža', send: 'Pošalji predračun', note: 'Otvara se Telegram sa gotovim tekstom. Pritisnite „Pošalji“ i predračun stiže meni.', wait: 'Cena se prikazuje kada odgovorite na sva pitanja.', names: ['Rilsovi', 'Video do 20 minuta', 'Podkasti do 1 sata'], msg: ['PREDRAČUN ZA MONTAŽU', 'Ko', 'Cilj', 'Vrednosti', 'Gledalac', 'Obim', 'Stil', 'Uraditi', 'Rok', 'Primer', 'Važno', 'CENA', 'uobičajen'] },
};
const KINDS = Object.keys(BRIEF.units);
/** Estimate by the answers: lines [name, amount], total and the average price of one video. counts: reels, long videos, podcasts. */
export function estimate({ counts = [1, 0, 0], answers = {}, style = '', where = [] }, lang = 'ru') {
  const t = BRIEF[lang], ns = KINDS.map((k, i) => Math.min(Math.max(Math.round(counts[i]) || 0, 0), BRIEF.units[k].max)), n = ns.reduce((a, b) => a + b, 0), lines = [];
  const full = [REEL_ONE, LONG, EPISODE_ONLY], sums = [reelsPrice(ns[0]), less(ns[1] * LONG, longOff(ns[1])), less(ns[2] * EPISODE_ONLY, episodeOff(ns[2]))];
  ns.forEach((c, i) => { if (!c) return; const off = Math.round(c * full[i] - sums[i]);
    lines.push([`${t.names[i]}: ${c} × ${money(full[i], lang)}`, c * full[i]]); if (off) lines.push([`${DEAL_TEXT[lang].off} ${Math.round(off / c / full[i] * 100)}%`, -off]); });
  const on = BRIEF.questions.filter(q => q.pay && answers[q.key] === q.pay);
  for (const q of on) if (!q.pct) lines.push([q[lang][1], extraPrice(q, ns)]);
  const look = ASK[lang].style[2].indexOf(style); if (n && look > 0) lines.push([`${ASK[lang].style[1]}: ${style}`, workPrice(STYLE_RUB[look], ns)]);
  if (n && where.length > 1) lines.push([`${DEAL_TEXT[lang].items.platforms}: ${where.length - 1}`, (where.length - 1) * WHERE_RUB]);
  const sum = lines.reduce((s, l) => s + l[1], 0), fast = bound(Math.round(sum * 0.3)); // срочность: 30%, но от 500 до 10 000 ₽
  for (const q of on) if (q.pct) lines.push([q[lang][1], fast]);
  const total = lines.reduce((s, l) => s + l[1], 0), left = BRIEF.questions.filter(q => !answers[q.key]).length + !n;
  return { n, ns, lines, total, unit: n ? total / n : 0, left, fast };
}
// Пункты анкеты стоят от 500 до 10 000 ₽ по трудоёмкости: за весь заказ или все рилсы сразу, а для длинных видео и подкастов за каждую штуку.
export const WHERE_RUB = 500, STYLE_RUB = [null, [150, 1000, 1500], [500, 3000, 4000]];
const workPrice = (rub, ns) => Math.max(Math.min(rub[0] * ns[0], 10000) + rub[1] * ns[1] + rub[2] * ns[2], 500);
export const extraPrice = (q, ns) => (q.per === 'once' ? q.rub : workPrice(q.rub, ns));
// Вопросы режиссёра по порядку: [ключ, вид, обязателен ли]. Вопросы «да или нет» из BRIEF.questions встают на место 'yesno'.
export const STEPS = [['business', 'text', 1], ['goal', 'one', 1], ['action', 'one'], ['audience', 'text'], ['idea', 'text'], ['values', 'many'], ['count', 'count', 1], ['where', 'many'], ['frame', 'one'], ['style', 'one', 1], ['who', 'one'], ['yesno'], ['ban', 'text'], ['date', 'date'], ['link', 'url'], ['wish', 'wish']];
// [вопрос, подпись в ТЗ, подсказка или варианты ответа]
export const ASK = {
  ru: { business: ['Чем вы занимаетесь?', 'Кто', 'Преподаю вокал'], goal: ['Зачем вам это видео?', 'Задача', ['Привлечь клиентов', 'Вызвать доверие', 'Набрать просмотры', 'Продать продукт', 'Сохранить событие']], action: ['Что зритель должен сделать после просмотра?', 'Действие', ['Написать мне', 'Купить', 'Записаться', 'Подписаться', 'Запомнить меня']], audience: ['Кто ваш зритель и что его волнует?', 'Зритель', 'Взрослые, которые стесняются петь'], idea: ['Какую одну мысль он должен запомнить?', 'Главная мысль', 'Петь можно научиться в любом возрасте'], values: ['Какие ценности показать? До трёх', 'Ценности', ['Экспертность', 'Искренность', 'Забота', 'Статус', 'Энергия', 'Юмор']],
    count: ['Что и сколько монтируем?', 'Объём'], where: ['Где выйдет видео?', 'Площадки', ['Instagram', 'YouTube', 'TikTok', 'ВКонтакте', 'Telegram', 'Сайт или реклама']], frame: ['Какой нужен кадр?', 'Кадр', ['Вертикальный', 'Горизонтальный', 'Решите вы']], style: ['Какое настроение у монтажа?', 'Стиль', ['Спокойный', 'Динамичный', 'Как в кино']], who: ['Кто в кадре?', 'В кадре', ['Я', 'Я и гость', 'Другие люди', 'Без людей']],
    ban: ['Чего в видео быть не должно?', 'Нельзя', 'Без громкой музыки и мемов'], date: ['К какому числу нужно готовое видео?', 'Срок'], link: ['Есть ролик, который вам нравится? Пришлите ссылку', 'Пример', 'https://'], wish: ['Добавьте свои пожелания и задачи', 'Пожелания', 'Всё, о чём я не спросил'], contact: ['Ваше имя и контакт', 'Контакт', '@имя в Telegram или телефон'],
    ui: { whereNote: 'Первая площадка в цене, каждая следующая', open: 'Подготовить детальное ТЗ', title: 'Детальное ТЗ по вашим запросам', lead: 'Отвечайте коротко. В конце вы получите готовое ТЗ и смету.', shut: 'Закрыть анкету', toCalc: 'Вернуться в калькулятор', back: 'Назад', next: 'Дальше', skip: 'Пропустить', count: 'Рассчитать смету', step: 'Вопрос', of: 'из', edit: 'Изменить ответы', ready: 'Ваше ТЗ', usual: 'обычный', sent: 'Смета отправлена. Я отвечу вам в ближайшее время.', fail: 'Сама не ушла. Нажмите кнопку, и она откроется в Telegram.', sending: 'Отправляю смету…', consent: 'После расчёта ТЗ, контакт и смета придут Никите в Telegram.', calcLead: 'Знаете, сколько роликов нужно? Считайте здесь. Не знаете? Ответьте на вопросы режиссёра.' } },
  en: { business: ['What do you do?', 'Who', 'I teach singing'], goal: ['Why do you need this video?', 'Goal', ['Attract clients', 'Build trust', 'Get views', 'Sell a product', 'Keep a memory']], action: ['What should viewers do after watching?', 'Action', ['Message me', 'Buy', 'Book', 'Subscribe', 'Remember me']], audience: ['Who is your viewer and what worries them?', 'Viewer', 'Adults who are shy about singing'], idea: ['Which single idea should they remember?', 'Main idea', 'You can learn to sing at any age'], values: ['Which values should it show? Up to three', 'Values', ['Expertise', 'Sincerity', 'Care', 'Status', 'Energy', 'Humour']],
    count: ['What do I edit, and how much?', 'Volume'], where: ['Where will the video be published?', 'Platforms', ['Instagram', 'YouTube', 'TikTok', 'VK', 'Telegram', 'Website or ads']], frame: ['Which frame do you need?', 'Frame', ['Vertical', 'Horizontal', 'You decide']], style: ['What is the mood of the edit?', 'Style', ['Calm', 'Dynamic', 'Cinematic']], who: ['Who is on camera?', 'On camera', ['Me', 'Me and a guest', 'Other people', 'Nobody']],
    ban: ['What must not be in the video?', 'Avoid', 'No loud music or memes'], date: ['When do you need the finished video?', 'Deadline'], link: ['Is there a video you like? Send a link', 'Example', 'https://'], wish: ['Add your wishes and tasks', 'Wishes', 'Anything I did not ask about'], contact: ['Your name and contact', 'Contact', '@name in Telegram or phone'],
    ui: { whereNote: 'The first platform is included, each extra one', open: 'Prepare a detailed brief', title: 'A detailed brief for your request', lead: 'Keep your answers short. At the end you get a finished brief and an estimate.', shut: 'Close the questions', toCalc: 'Back to the calculator', back: 'Back', next: 'Next', skip: 'Skip', count: 'Calculate the estimate', step: 'Question', of: 'of', edit: 'Change my answers', ready: 'Your brief', usual: 'standard', sent: 'The estimate is sent. I will reply soon.', fail: 'It did not go through. Press the button to open it in Telegram.', sending: 'Sending the estimate…', consent: 'After the calculation, the brief, your contact and the estimate go to Nikita in Telegram.', calcLead: 'Know how many videos you need? Count them here. Not sure? Answer the director’s questions.' } },
  sr: { business: ['Čime se bavite?', 'Ko', 'Predajem pevanje'], goal: ['Zašto vam treba ovaj video?', 'Cilj', ['Privući klijente', 'Izgraditi poverenje', 'Dobiti preglede', 'Prodati proizvod', 'Sačuvati uspomenu']], action: ['Šta gledalac treba da uradi posle gledanja?', 'Radnja', ['Da mi piše', 'Da kupi', 'Da zakaže', 'Da zaprati', 'Da me zapamti']], audience: ['Ko je vaš gledalac i šta ga brine?', 'Gledalac', 'Odrasli koji se stide da pevaju'], idea: ['Koju jednu misao treba da zapamti?', 'Glavna misao', 'Pevanje se uči u svakom dobu'], values: ['Koje vrednosti pokazati? Do tri', 'Vrednosti', ['Stručnost', 'Iskrenost', 'Briga', 'Status', 'Energija', 'Humor']],
    count: ['Šta i koliko montiramo?', 'Obim'], where: ['Gde će video izaći?', 'Platforme', ['Instagram', 'YouTube', 'TikTok', 'VK', 'Telegram', 'Sajt ili reklama']], frame: ['Kakav kadar treba?', 'Kadar', ['Vertikalan', 'Horizontalan', 'Odlučite vi']], style: ['Kakvo je raspoloženje montaže?', 'Stil', ['Mirno', 'Dinamično', 'Kao na filmu']], who: ['Ko je u kadru?', 'U kadru', ['Ja', 'Ja i gost', 'Drugi ljudi', 'Bez ljudi']],
    ban: ['Čega u videu ne sme da bude?', 'Izbeći', 'Bez glasne muzike i mimova'], date: ['Do kog datuma treba gotov video?', 'Rok'], link: ['Postoji video koji vam se dopada? Pošaljite link', 'Primer', 'https://'], wish: ['Dodajte svoje želje i zadatke', 'Želje', 'Sve što nisam pitao'], contact: ['Vaše ime i kontakt', 'Kontakt', '@ime na Telegramu ili telefon'],
    ui: { whereNote: 'Prva platforma je u ceni, svaka sledeća', open: 'Pripremi detaljan zadatak', title: 'Detaljan zadatak prema vašim željama', lead: 'Odgovarajte kratko. Na kraju dobijate gotov zadatak i predračun.', shut: 'Zatvori upitnik', toCalc: 'Nazad na kalkulator', back: 'Nazad', next: 'Dalje', skip: 'Preskoči', count: 'Izračunaj predračun', step: 'Pitanje', of: 'od', edit: 'Promeni odgovore', ready: 'Vaš zadatak', usual: 'uobičajen', sent: 'Predračun je poslat. Uskoro ću vam odgovoriti.', fail: 'Nije poslato. Pritisnite dugme i otvoriće se u Telegramu.', sending: 'Šaljem predračun…', consent: 'Posle obračuna zadatak, kontakt i predračun stižu Nikiti na Telegram.', calcLead: 'Znate koliko videa treba? Računajte ovde. Ne znate? Odgovorite na pitanja režisera.' } },
};
// Адрес пересылки сметы в Telegram (tools/telegram-worker.js). Пусто: клиент отправляет смету кнопкой из своего Telegram.
export const SEND_URL = '';
/** The brief for Telegram: short lines, only what was answered. */
export function briefText(o, lang) {
  const t = BRIEF[lang], A = ASK[lang], e = estimate(o, lang), cut = (x, n) => String(x || '').replace(/\s+/g, ' ').trim().slice(0, n), yes = k => o.answers?.[k] === 'yes', many = x => (x || []).join(', ');
  const todo = [...BRIEF.questions.filter(q => q.pay && !q.pct && o.answers?.[q.key] === q.pay), ...BRIEF.questions.filter(q => !q.pay && yes(q.key))].map(q => q[lang][1]).join(', ');
  const fast = yes('fast') ? BRIEF.questions.find(q => q.key === 'fast')[lang][1] : '', date = cut(o.date, 10).split('-').reverse().join('.');
  const volume = e.ns.map((c, i) => c && `${t.names[i]}: ${c}`).filter(Boolean).join('; ');
  const rows = [...['business', 'goal', 'action', 'audience', 'idea'].map(k => [A[k][1], cut(o[k], 120)]), [A.values[1], many(o.values)], [A.count[1], volume], [A.where[1], many(o.where)], ...['frame', 'style', 'who'].map(k => [A[k][1], o[k]]), [t.msg[7], todo], [A.ban[1], cut(o.ban, 120)], [A.date[1], [date, fast].filter(Boolean).join(', ') || A.ui.usual], [A.link[1], cut(o.link, 150)], [A.wish[1], cut(o.wish, 400)], [A.contact[1], cut(o.contact, 80)], [t.msg[11], e.n && `${money(e.total, lang)} (${money(e.unit, lang)} ${t.each})`]];
  return [t.msg[0], ...rows.filter(x => x[1]).map(x => x.join(': '))].join('\n');
}
if (typeof document !== 'undefined') for (const form of document.querySelectorAll('form.brief-form')) {
  const lang = document.documentElement.lang, t = BRIEF[lang], ui = ASK[lang].ui, el = form.elements, $ = s => form.querySelector(s), steps = [...form.querySelectorAll('.step')];
  const brief = document.querySelector('#brief'), calculator = document.querySelector('#calculator'), next = $('.next-step'), back = $('.back-step'), shut = document.querySelector('.brief-shut');
  let at = 0, done = false, sentText = '';
  linkDials(form);
  const read = () => {
    const answers = {}, ticks = k => [...form.querySelectorAll(`[name=${k}]:checked`)].map(x => x.value), o = { counts: KINDS.map(k => Number(el[`n-${k}`].value)), answers, values: ticks('values'), where: ticks('where') };
    for (const q of BRIEF.questions) { const v = el[`q-${q.key}`].value; if (v) answers[q.key] = v; }
    for (const k of ['business', 'goal', 'action', 'audience', 'idea', 'frame', 'style', 'who', 'ban', 'date', 'link', 'wish', 'contact']) o[k] = el[k].value.trim();
    return o;
  };
  const filled = (step, o) => { const k = step.dataset.step; return k === 'count' ? o.counts.some(Boolean) : k === 'wish' ? !SEND_URL || !!o.contact : k.startsWith('q-') ? !!o.answers[k.slice(2)] : Array.isArray(o[k]) ? o[k].length > 0 : !!o[k]; };
  const update = () => {
    const o = read(), e = estimate(o, lang), step = steps[at], ok = filled(step, o), last = at === steps.length - 1;
    for (const q of BRIEF.questions) { const p = $(`[data-price="${q.key}"]`); if (p && Array.isArray(q.rub)) { const sum = extraPrice(q, o.counts); p.textContent = sum ? `+${money(sum, lang)}` : t.free; } }
    form.querySelector('[data-price="fast"]').textContent = `+${money(estimate({ ...o, answers: { ...o.answers, fast: 'no' } }, lang).fast, lang)}`;
    for (const x of form.querySelectorAll('[data-style]')) x.textContent = `+${money(workPrice(STYLE_RUB[x.dataset.style], o.counts), lang)}`;
    for (const x of form.querySelectorAll('[name=values]')) x.disabled = !x.checked && o.values.length >= 3;
    steps.forEach((x, i) => { x.hidden = done || i !== at; });
    dealText(form, o.counts[0], lang);
    for (const x of form.querySelectorAll('.walk')) x.hidden = done; $('.finished').hidden = !done; $('.brief-wait').hidden = done; $('.brief-ready').hidden = !done;
    back.disabled = !at; next.disabled = !ok && (step.dataset.must === '1' || last); next.textContent = last ? ui.count : ok || step.dataset.must === '1' ? ui.next : ui.skip;
    for (const x of form.querySelectorAll('[data-at]')) x.textContent = at + 1; $('.progress i').style.width = `${(at + 1) / steps.length * 100}%`;
    const text = briefText(o, lang), rows = text.split('\n').slice(1, done ? undefined : -1);
    $('.so-far').replaceChildren(...rows.filter(() => o.business || at).map(x => { const li = document.createElement('li'); li.textContent = x; return li; }));
    if (done) $('.brief-text').textContent = text;
    $('[data-total]').textContent = money(e.total, lang); $('[data-unit]').textContent = money(e.unit, lang); fillLines($('.brief-lines'), e.lines, lang);
    if (form.dataset.chat) $('.send').href = `${form.dataset.chat}?text=${encodeURIComponent(text)}`;
    return text;
  };
  const show = (focus = true) => { update(); if (brief.getBoundingClientRect().top < 0) form.scrollIntoView({ block: 'start' }); if (focus && !done) steps[at].querySelector('input:not([type=range]),textarea')?.focus({ preventScroll: true }); };
  // The estimate goes to Telegram by itself once the address is set; otherwise, or if it fails, the button does it.
  const deliver = async text => {
    const note = $('.sent'), send = $('.send'); if (!SEND_URL) return;
    if (text === sentText) return;
    note.textContent = ui.sending; send.hidden = true;
    try { const r = await fetch(SEND_URL, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text, site: el.site.value }) }); if (!r.ok) throw new Error(r.status); sentText = text; note.textContent = ui.sent; } catch { note.textContent = ui.fail; send.hidden = false; }
  };
  const go = () => { if (next.disabled) return; if (at < steps.length - 1) { at += 1; show(); return; } done = true; const text = update(); $('.brief-ready').scrollIntoView({ block: 'center' }); deliver(text); };
  back.addEventListener('click', () => { at = Math.max(at - 1, 0); show(); });
  $('.edit').addEventListener('click', () => { done = false; at = 0; show(); });
  // A tap on a single answer leads on by itself; with the keyboard the button does it.
  for (const step of steps) for (const label of step.querySelectorAll('label.pick')) label.addEventListener('click', e => { if (e.target.tagName === 'INPUT') return; const from = at; setTimeout(() => { if (at === from && !done) go(); }, 260); });
  form.addEventListener('input', update); form.addEventListener('submit', e => { e.preventDefault(); if (!done) go(); });
  const open = on => { brief.hidden = !on; calculator.hidden = on; if (on) history.replaceState(null, '', location.pathname + location.search); /* a reload shows the calculator again */ (on ? brief : calculator).scrollIntoView({ block: 'start' }); if (on) show(); };
  shut.addEventListener('click', () => { history.replaceState(null, '', '#calculator'); open(false); });
  const byHash = () => { if (location.hash === '#brief') open(true); else if (location.hash === '#calculator' && calculator.hidden) open(false); };
  for (const a of document.querySelectorAll('a[href$="#brief"],a[href$="#calculator"]')) a.addEventListener('click', () => setTimeout(byHash)); // also when the address already has it
  addEventListener('hashchange', byHash); update(); byHash();
}
