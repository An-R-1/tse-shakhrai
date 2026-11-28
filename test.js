const test = require('node:test');
const assert = require('node:assert');
const { analyze } = require('./engine.js');

const cases = {
  high: [
    'Терміново! Вашу картку заблоковано. Назвіть CVV та код із SMS.',
    'Привіт! Проголосуй будь ласка за мою племінницю http://konkurs-golos.xyz/vote',
    'Вам нараховано грошову допомогу. Перейдіть за посиланням https://diia-vyplata.top/login',
    'Переведите деньги на безопасный счет в течение 30 минут',
    'это ты на фото? https://bit.ly/abc123',
    'Служба безпеки банку: встановіть AnyDesk і продиктуйте пароль',
    'https://monobamk.com.ua/auth',
    'https://m0nobank.com',
    'https://privatbank.ua@evil.example/login',
    'http://192.168.10.5/privatbank',
    'Увійдіть: https://privatbаnk.ua',
    'Надішли мені код який прийшов, і нікому не кажи',
    'olx-dostavka.site/pay',
    'Скинь пароль від пошти, срочно',
  ],
  mid: [
    'Привіт, позичиш 3000 грн? до завтра віддам',
    'Легкий заробіток: 1500 грн в день за лайки',
    'Гарантований дохід 30% щотижня',
  ],
  none: [
    'Скажи, який код домофона?',
    'Надішли мені кодекс і кодування файлу',
    'Привіт, зустрінемось о 18:00 біля університету?',
    'Ваш код підтвердження: 4821. Нікому не повідомляйте його.',
    'Банк ніколи не просить: не повідомляйте CVV і паролі стороннім.',
    'Посилка у відділенні №5: https://novaposhta.ua/tracking',
    'Стаття: https://telegraf.com.ua/ukr/novosti',
    'Заява тут: https://ticket.cyberpolice.gov.ua',
    'Чат: https://t.me/example_channel',
    'Надіслав звіт.pdf та фото.jpg на andrii@example.com, т.д.',
    'IT-фахівець працює з Wi-Fi та PDF-файлами.',
    'Скинь фото з поїздки, коли буде час',
    'Документ: https://docs.google.com/document/d/abc',
    'Мій сайт an-r-1.github.io/oskolok-bezodni',
  ],
};
for (const [level, list] of Object.entries(cases))
  for (const text of list)
    test(`${level}: ${text}`, () => {
      const r = analyze(text);
      assert.strictEqual(r.level, level, JSON.stringify({ score: r.score, f: r.findings.map((f) => f.id), l: r.links.map((l) => [l.raw, l.flags.map((x) => x.title)]) }));
    });
test('порожній і дуже довгий текст не ламають перевірку', () => {
  assert.strictEqual(analyze('').level, 'none');
  const t = Date.now(); analyze('а.'.repeat(20000)); analyze('a-'.repeat(5000)); assert.ok(Date.now() - t < 3000);
});
