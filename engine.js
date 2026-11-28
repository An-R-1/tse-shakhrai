/* Перевірка повідомлень на ознаки шахрайства. Працює без мережі. */
(function (root) {
  'use strict';
  const re = (s) => new RegExp(s, 'giu');
  const B = '(?<!\\p{L})'; // початок слова для кирилиці

  const SECRET = B + '(?:код(?:а|у|ом|и|і|ів|ы)?(?!\\p{L})(?!\\s+(?:домофон|під|двер|подъезд))(?:\\s+(?:з|із|из)\\s*(?:смс|sms))?|смс[- ]?код\\p{L}*|cvv2?|cvc2?|пін[- ]?код\\p{L}*|пин[- ]?код\\p{L}*|парол\\p{L}*|номер\\p{L}*\\s+карт\\p{L}*|дан[іиы]\\p{L}*\\s+(?:вашої\\s+|вашей\\s+)?карт\\p{L}*|термін\\s+дії|password|seed)';
  const ASK = '(?<!не\\s)' + B + '(?:надішл\\p{L}*|надісла\\p{L}*|скинь\\p{L}*|скажи\\p{L}*|назв[іи]\\p{L}*|повідом(?:те|ите)|сообщи\\p{L}*|введ[іи]\\p{L}*|підтверд[ьі]\\p{L}*|подтверди\\p{L}*|вкаж[іи]\\p{L}*|укажи\\p{L}*|продикту\\p{L}*|пришл\\p{L}*|отправ\\p{L}*|send|enter|confirm)';

  const RULES = [
    { id: 'secrets', weight: 45, title: 'Просять коди, паролі або дані картки',
      why: 'Банк, служба підтримки чи знайомий не мають просити ці дані. З ними можна забрати акаунт або гроші.',
      todo: 'Нічого не надсилайте. Якщо вже надіслали, одразу змініть пароль або заблокуйте картку.', custom: secrets },
    { id: 'safe', weight: 45, title: '«Безпечний» або «резервний» рахунок',
      why: 'Це типова вигадка, щоб ви самі переказали гроші шахраям.',
      todo: 'Не переказуйте гроші. Зателефонуйте в банк за номером на картці.',
      rx: [B + '(?:безпечн\\p{L}*|резервн\\p{L}*|безопасн\\p{L}*)\\s+(?:рахун\\p{L}*|сч[её]т\\p{L}*)'] },
    { id: 'remote', weight: 40, title: 'Програма віддаленого доступу або APK-файл',
      why: 'Так сторонні отримують керування телефоном чи комп’ютером.',
      todo: 'Не встановлюйте. Якщо вже встановили, вимкніть інтернет і видаліть програму.',
      rx: ['anydesk|teamviewer|rustdesk|anyviewer', '\\.apk(?![\\p{L}\\p{N}])'] },
    { id: 'install', weight: 15, title: 'Просять щось встановити',
      why: 'Шкідливі програми часто маскують під корисні застосунки.',
      todo: 'Встановлюйте застосунки тільки з офіційного магазину.',
      rx: [B + '(?:встанов\\p{L}*|установ\\p{L}*|скачай\\p{L}*|скачайте|завантаж\\p{L}*)\\s+(?:\\p{L}+\\s+)?(?:додаток|застосунок|програму|приложение|программу)'] },
    { id: 'vote', weight: 30, title: 'Прохання проголосувати',
      why: 'Поширена схема крадіжки акаунтів: сторінка «голосування» просить увійти через месенджер.',
      todo: 'Не входьте в акаунт за таким посиланням. Перепитайте знайомого дзвінком.',
      rx: [B + '(?:проголосу\\p{L}*|проголосова\\p{L}*|голосуй\\p{L}*)'] },
    { id: 'money', weight: 30, title: 'Просять гроші',
      why: 'Зі зламаних акаунтів часто пишуть друзям і просять позичити.',
      todo: 'Зателефонуйте людині на знайомий номер, перш ніж щось переказувати.',
      rx: [B + '(?:позич(?:иш|те|ите)?|займи(?:ш|те)?|одолжи\\p{L}*)(?!\\p{L})', B + '(?:скинь|скиньте|перекинь\\p{L}*|переведи\\p{L}*|перекаж\\p{L}*)\\s+(?:мені\\s+|мне\\s+)?(?:\\d|грош\\p{L}*|деньг\\p{L}*|на\\s+(?:цю\\s+|эту\\s+)?карт\\p{L}*)', 'до\\s+завтра\\s+(?:віддам|поверну|верну|отдам)'] },
    { id: 'prize', weight: 25, title: 'Обіцяють приз, виплату чи подарунок',
      why: 'Несподівані гроші заманюють перейти за посиланням і ввести дані картки.',
      todo: 'Перевірте виплату на офіційному сайті, який відкрили самі.',
      rx: [B + '(?:ви|вы)\\s+(?:виграли|выиграли)', B + '(?:приз|призи|призы)(?!\\p{L})', B + '(?:грошов\\p{L}*|фінансов\\p{L}*|денежн\\p{L}*)\\s+(?:допомог\\p{L}*|виплат\\p{L}*|помощ\\p{L}*|выплат\\p{L}*)', B + '(?:отримайте|отримай|получите|получи)\\s+(?:\\d|виплат\\p{L}*|выплат\\p{L}*|компенсац\\p{L}*|допомог\\p{L}*|подар\\p{L}*)', B + 'компенсац\\p{L}*', 'вам\\s+нараховано', 'premium\\s+(?:безкоштовно|бесплатно)', 'безкоштовн\\p{L}*\\s+(?:telegram\\s+)?premium'] },
    { id: 'threat', weight: 20, title: 'Лякають блокуванням або втратою',
      why: 'Страх змушує діяти, не перевіривши.',
      todo: 'Відкрийте офіційний застосунок самі й перевірте, чи є проблема.',
      rx: [B + '(?:заблоку\\p{L}*|заблокова\\p{L}*|блокуванн\\p{L}*|заблокир\\p{L}*|блокировк\\p{L}*|призупинен\\p{L}*)', '(?:буде|будет)\\s+(?:видален|удал[её]н)\\p{L}*', '(?:підозрілий|подозрительный)\\s+(?:вхід|вход)'] },
    { id: 'urgent', weight: 15, title: 'Підганяють',
      why: 'Поспіх не дає часу подумати чи порадитися.',
      todo: 'Зробіть паузу. Справжня проблема витримає перевірку.',
      rx: [B + '(?:термінов\\p{L}*|негайно|срочн\\p{L}*|встигни|встигніть|поспіши\\p{L}*|urgent|immediately)', '(?:протягом|в\\s+течение)\\s+\\d+\\s*(?:год|хв|час|мин)\\p{L}*', 'останній\\s+шанс|последний\\s+шанс', '(?:тільки|лише|только)\\s+(?:сьогодні|сегодня)'] },
    { id: 'photo', weight: 35, title: '«Це ти на фото?»',
      why: 'Цікавість ведуть на фальшиву сторінку входу або шкідливий файл.',
      todo: 'Не відкривайте посилання чи файл. Спитайте відправника іншим каналом.',
      rx: ['(?:це|это)\\s+(?:ж\\s+|же\\s+)?(?:ти|ты)\\s+на\\s+(?:цьому\\s+|этом\\s+)?(?:фото|відео|видео)', '(?:глянь|подивись|посмотри),?\\s+(?:чи\\s+)?(?:це|это)\\s+(?:не\\s+)?(?:ти|ты)'] },
    { id: 'job', weight: 30, title: 'Легкий заробіток',
      why: 'За «прості завдання» згодом просять внести власні гроші.',
      todo: 'Не платіть, щоб отримати роботу чи вивести заробіток.',
      rx: [B + '(?:легк\\p{L}*)\\s+(?:заробіт\\p{L}*|заработ\\p{L}*|подработ\\p{L}*)', B + 'підробіток', '\\d[\\d ]*\\s*(?:грн|гривень|\\$|usd)\\s*(?:в|на|за)\\s*(?:день|годину|час)', '(?:став(?:ити|те|ь)?\\s+лайки|за\\s+лайки)'] },
    { id: 'invest', weight: 30, title: 'Гарантований прибуток',
      why: 'Чесні інвестиції не гарантують швидкий дохід.',
      todo: 'Не вкладайте гроші за порадою з повідомлення.',
      rx: ['гарантован\\p{L}*\\s+(?:дохід|прибуток)|гарантированн\\p{L}*\\s+(?:доход|прибыль)', B + 'пасивн\\p{L}*\\s+дох\\p{L}*', B + '(?:подвоїмо|подвойте|подвоїти|удвоим|удвоить)'] },
    { id: 'secrecy', weight: 20, title: 'Просять тримати в таємниці',
      why: 'Щоб ніхто не встиг вас відмовити.',
      todo: 'Порадьтеся з кимось близьким.',
      rx: ['(?:нікому|никому)\\s+(?:про\\s+це\\s+|об\\s+этом\\s+)?не\\s+(?:кажи|кажіть|розповідай\\p{L}*|говори\\p{L}*|рассказывай\\p{L}*)(?![^.!?\\n]*(?:код|парол))'] },
    { id: 'click', weight: 10, title: 'Спонукають перейти за посиланням',
      why: 'Саме перехід і введення даних потрібні шахраям.',
      todo: 'Відкривайте сайт самі: введіть адресу вручну або через застосунок.',
      rx: ['(?:перейд\\p{L}*\\s+)?(?:за\\s+посиланням|по\\s+ссылке)', 'натисн\\p{L}*\\s+(?:тут|сюди|на\\s+посилання)', 'click\\s+here'] },
    { id: 'mixed', weight: 20, title: 'У словах перемішані українські та латинські літери',
      why: 'Так обходять фільтри: літери виглядають однаково.',
      todo: 'Ставтеся до такого повідомлення з підозрою.',
      rx: ['(?<![\\p{L}])(?=\\p{L}*\\p{Script=Latin})(?=\\p{L}*\\p{Script=Cyrillic})\\p{L}{3,}(?![\\p{L}])'] },
  ];

  function secrets(text) {
    const out = [];
    const sentences = text.matchAll(/(?:[^.!?\n]|\.(?=\S))+/g);
    for (const s of sentences) {
      const a = re(SECRET).exec(s[0]), b = re(ASK).exec(s[0]);
      if (a && b) for (const m of [a, b]) out.push([s.index + m.index, s.index + m.index + m[0].length]);
    }
    return out;
  }

  const BRANDS = [
    { name: 'Дія', keys: ['diia', 'dija'], official: ['diia.gov.ua'] },
    { name: 'ПриватБанк', keys: ['privatbank', 'privat24', 'privat-bank', 'pryvatbank'], official: ['privatbank.ua', 'privat24.ua'] },
    { name: 'monobank', keys: ['monobank', 'mono-bank'], official: ['monobank.ua'] },
    { name: 'Ощадбанк', keys: ['oschad'], official: ['oschadbank.ua'] },
    { name: 'OLX', keys: ['olx'], token: true, official: ['olx.ua', 'olx.com'] },
    { name: 'Нова пошта', keys: ['novaposhta', 'nova-poshta', 'novapost'], official: ['novaposhta.ua', 'novapost.com'] },
    { name: 'Telegram', keys: ['telegram'], official: ['telegram.org', 'telegram.me', 't.me', 'telegra.ph'], ignore: ['telegraf.com.ua'] },
    { name: 'WhatsApp', keys: ['whatsapp'], official: ['whatsapp.com', 'whatsapp.net', 'wa.me'] },
    { name: 'Instagram', keys: ['instagram'], official: ['instagram.com'] },
    { name: 'Google', keys: ['google'], official: ['google.com', 'google.com.ua', 'googleapis.com', 'googleusercontent.com', 'forms.gle', 'goo.gl'] },
    { name: 'Steam', keys: ['steamcommunity', 'steampowered'], official: ['steamcommunity.com', 'steampowered.com'] },
  ];
  const SHORT = ['bit.ly', 'tinyurl.com', 'cutt.ly', 'goo.su', 't.ly', 'is.gd', 'shorturl.at', 'rb.gy', 'clck.ru', 'u.to', 'ow.ly', 'surl.li', 'goo.gl'];
  const RISKY = ['xyz', 'top', 'icu', 'club', 'online', 'site', 'shop', 'live', 'click', 'link', 'cc', 'tk', 'ml', 'ga', 'cf', 'gq', 'buzz', 'sbs', 'cfd', 'monster', 'rest'];
  const HOSTING = ['pp.ua', 'weebly.com', 'wixsite.com', 'blogspot.com', 'web.app', 'firebaseapp.com', 'pages.dev', 'workers.dev', 'netlify.app'];
  const TWO = ['com.ua', 'gov.ua', 'net.ua', 'org.ua', 'in.ua', 'edu.ua', 'kiev.ua', 'kyiv.ua', 'lviv.ua', 'co.uk', 'pp.ua'];
  const FILES = /\.(jpe?g|png|gif|pdf|docx?|xlsx?|pptx?|txt|apk|exe|mp[34]|zip|rar)$/i;
  const LINK = /(?:https?:\/\/|www\.)[^\s<>"«»]+|(?<![@\p{L}\p{N}._-])(?:[\p{L}\p{N}](?:[\p{L}\p{N}-]*[\p{L}\p{N}])?\.)+(?:[a-z]{2,24}|укр)(?![\p{L}\p{N}@_-])(?::\d+)?(?:[\/?#][^\s<>"«»]*)?/giu;

  const under = (host, d) => host === d || host.endsWith('.' + d);
  function distance1(a, b) {
    if (a === b || Math.abs(a.length - b.length) > 1) return false;
    let i = 0; while (i < a.length && a[i] === b[i]) i++;
    return a.slice(i + 1) === b.slice(i + 1) || a.slice(i) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i);
  }
  const unfake = (s) => s.replace(/0/g, 'o').replace(/1/g, 'l').replace(/rn/g, 'm').replace(/vv/g, 'w');

  function analyzeLink(raw) {
    const noScheme = raw.replace(/^[a-z]+:\/\//i, '');
    let auth = noScheme.split(/[\/?#\\]/)[0];
    const rest = noScheme.slice(auth.length).toLowerCase();
    const flags = [];
    const add = (weight, title, why) => flags.push({ weight, title, why });
    if (auth.includes('@')) {
      add(45, 'Знак @ в адресі', 'Усе перед @ лише маскування. Справжній сайт написаний після нього.');
      auth = auth.slice(auth.lastIndexOf('@') + 1);
    }
    const host = auth.replace(/:\d*$/, '').replace(/\.+$/, '').toLowerCase();
    const parts = host.split('.');
    const isIp = /^\d{1,3}(\.\d{1,3}){3}$/.test(host);
    const n = TWO.includes(parts.slice(-2).join('.')) ? 3 : 2;
    const domain = isIp ? host : parts.slice(-n).join('.');
    const tld = parts[parts.length - 1];
    const gov = under(host, 'gov.ua');
    const owner = BRANDS.find((b) => b.official.some((d) => under(host, d)));
    const known = gov || !!owner;

    if (isIp) add(40, 'Замість назви сайту цифри', 'Відомі сервіси не надсилають посилання на IP-адреси.');
    if (parts.some((p) => /\p{Script=Latin}/u.test(p) && /\p{Script=Cyrillic}/u.test(p)))
      add(50, 'Літери-двійники в адресі', 'Латинські та кириличні літери змішані, щоб адреса виглядала знайомою.');
    if (parts.some((p) => p.startsWith('xn--'))) add(30, 'Закодована адреса (xn--)', 'За нею можуть ховатися літери-двійники.');

    if (!known && !isIp) {
      const tokens = parts.slice(0, -1).flatMap((p) => p.split('-'));
      const main = parts[parts.length - n] || '';
      for (const b of BRANDS) {
        if (b.ignore && b.ignore.some((d) => under(host, d))) continue;
        const direct = b.token ? tokens.some((t) => t.startsWith(b.keys[0])) : b.keys.some((k) => host.includes(k));
        const typo = !direct && b.keys.some((k) => k.length >= 6 && [main, ...main.split('-')].some((t) => distance1(t, k) || (t !== k && unfake(t) === k)));
        if (direct || typo) { add(45, 'Схоже на «' + b.name + '», але домен інший', 'Домену ' + domain + ' немає в нашому списку офіційних. Відкрийте сервіс самі й порівняйте.'); break; }
        if (b.keys.some((k) => k.length >= 6 && rest.includes(k))) { add(20, 'Назва «' + b.name + '» стоїть після домену', 'Частина після «/» нічого не каже про власника сайту.'); break; }
      }
      if (/(login|verify|secure|bonus|dopomoga|vyplata|viplata|gift|prize|golos|konkurs|vote)/.test(host))
        add(15, 'Слова-приманки в адресі', 'Вхід, бонус, виплата чи голосування прямо в домені трапляються на фальшивих сайтах.');
    }
    if (SHORT.some((d) => under(host, d))) add(20, 'Скорочене посилання', 'Не видно, куди воно веде.');
    if (tld === 'ru' || tld === 'su') add(30, 'Російський домен', 'Не вводьте на ньому жодних даних.');
    else if (RISKY.includes(tld)) add(15, 'Дешева доменна зона .' + tld, 'У таких зонах часто створюють одноразові сайти. Сама по собі це ще не ознака обману.');
    if (!known && HOSTING.some((d) => host.endsWith('.' + d))) add(15, 'Безкоштовний хостинг', 'Такий сайт може створити будь-хто за кілька хвилин.');
    if (/^http:\/\//i.test(raw)) add(10, 'Без захищеного з’єднання (http)', 'Дані на такій сторінці можуть перехопити.');
    if (!known && !isIp && parts.length - n >= 3) add(10, 'Надто багато частин в адресі', 'Справжній домен губиться серед зайвих слів.');

    return { raw, host, domain, flags, score: flags.reduce((s, f) => s + f.weight, 0), known };
  }

  function analyze(text) {
    const links = [], spans = [];
    for (const m of text.matchAll(LINK)) {
      const raw = m[0].replace(/[.,;:!?)\]}'”]+$/u, '');
      if (!/^(https?:|www\.)/i.test(raw) && !/[\/?#]/.test(raw) && FILES.test(raw)) continue;
      links.push(analyzeLink(raw));
      spans.push([m.index, m.index + raw.length]);
    }
    // посилання не перевіряємо текстовими правилами (крім APK)
    let masked = text;
    for (const [a, b] of spans) masked = masked.slice(0, a) + ' '.repeat(b - a) + masked.slice(b);

    const findings = [];
    for (const r of RULES) {
      const src = r.id === 'remote' ? text : masked;
      const matches = r.custom ? r.custom(masked) : r.rx.flatMap((s) => [...src.matchAll(re(s))].map((m) => [m.index, m.index + m[0].length]));
      if (matches.length) findings.push({ id: r.id, weight: r.weight, title: r.title, why: r.why, todo: r.todo, matches });
    }
    const worst = links.reduce((s, l) => Math.max(s, l.score), 0);
    const score = Math.min(100, findings.reduce((s, f) => s + f.weight, 0) + worst);
    const level = score >= 45 ? 'high' : score >= 20 ? 'mid' : score > 0 ? 'low' : 'none';
    return { score, level, findings, links, linkSpans: spans };
  }

  const api = { analyze, analyzeLink };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Check = api;
})(this);
