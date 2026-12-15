const heroScene = document.querySelector('.hero-portrait-scene');

if (heroScene && 'IntersectionObserver' in window) {
  const heroTrigger = window.matchMedia('(max-width: 760px)').matches
    ? heroScene.querySelector('.hero-portrait-question')
    : heroScene;
  heroScene.classList.add('is-ready');
  const heroObserver = new IntersectionObserver(([entry], observer) => {
    if (entry.intersectionRatio < 0.45) return;

    heroScene.classList.replace('is-ready', 'is-playing');
    observer.disconnect();
  }, { threshold: 0.45 });

  heroObserver.observe(heroTrigger);
}

const scenarios = [
  [
    "Разработать новую страницу на сайте",
    "Добавить страницу услуги на существующий сайт в его стиле",
    "Около 1 недели",
    "Дизайнер готовит макет, разработчик верстает страницу и добавляет её на сайт.",
    "1 день · 5–6 ч",
    "Помощник собирает страницу из ваших материалов. Вы проверяете её на телефоне и компьютере и публикуете.",
    "≈ 25 000 ₽",
    "Ориентир за дизайн и вёрстку 1 страницы у подрядчика."
  ],
  [
    "Разобрать итоги созвона",
    "Получить список задач, ответственных и сроков",
    "60 мин",
    "Переслушиваете запись, чтобы понять, кто что обещал.",
    "15 мин",
    "Из расшифровки встречи получаете список задач и черновик письма. Сверяете их с договорённостями.",
    "≈ 6 000 ₽",
    "8 созвонов в месяц, 6 ч экономии."
  ],
  [
    "Обновить цены в 3 000 строках Excel",
    "Сопоставить позиции по артикулу",
    "4 ч",
    "Поставщик поменял порядок столбцов. Приходится сверять цены вручную.",
    "45 мин",
    "Проверяете правило на нескольких строках, применяете ко всему файлу и разбираете исключения.",
    "≈ 6 500 ₽",
    "2 обновления в месяц, 6 ч 30 мин экономии."
  ],
  [
    "Подготовить КП новому клиенту",
    "Собрать предложение по запросу и прайсу",
    "90 мин",
    "Копируете старое КП и ищете, где осталось имя прошлого клиента.",
    "30 мин",
    "По запросу клиента, шаблону и прайсу получаете черновик предложения. Проверяете цены и условия.",
    "≈ 8 000 ₽",
    "8 предложений в месяц, 8 ч экономии."
  ],
  [
    "Ответить на отзывы",
    "Увидеть, на что чаще всего жалуются клиенты",
    "40 мин",
    "Проверяете площадки по очереди и снова отвечаете на «ждали 40 минут».",
    "15 мин",
    "Получаете сводку отзывов с подключённых площадок. Жалобы разбиты по темам, к каждой есть черновик ответа.",
    "≈ 1 667 ₽",
    "4 проверки в месяц, 1 ч 40 мин экономии."
  ],
  [
    "Подготовить посты на неделю",
    "Собрать план и черновики публикаций",
    "3 ч",
    "В пятницу открываете пустой документ: за неделю ничего не опубликовали.",
    "1 ч",
    "Рассказываете об акциях, вопросах клиентов и случаях из практики. Получаете план и черновики постов.",
    "≈ 8 000 ₽",
    "4 подборки в месяц, 8 ч экономии."
  ],
  [
    "Написать страницу услуги с голоса",
    "Превратить голосовую заметку в черновик для сайта",
    "2 ч",
    "Откладываете текст: нужно вспомнить всё важное и собрать из этого страницу.",
    "45 мин",
    "Надиктовываете, с чем приходят клиенты. Получаете черновик страницы и добавляете примеры.",
    "≈ 1 250 ₽",
    "1 черновик в месяц, 1 ч 15 мин экономии."
  ],
  [
    "Найти условия в папке с договорами",
    "Получить ответ со ссылкой на исходный документ",
    "30 мин",
    "Открываете «Финал», «Финал новый» и «Финал точно».",
    "5 мин",
    "Спрашиваете, какие условия согласовали. Сверяете ответ с текстом договора.",
    "≈ 1 667 ₽",
    "4 поиска в месяц, 1 ч 40 мин экономии."
  ],
  [
    "Найти счета без актов",
    "Получить список документов, которые нужно запросить",
    "2 ч",
    "Переносите суммы из PDF и вручную ищете счета без актов.",
    "40 мин",
    "Получаете черновик реестра. Сверяете отмеченные пропуски и расхождения с оригиналами.",
    "≈ 2 667 ₽",
    "2 проверки в месяц, 2 ч 40 мин экономии."
  ],
  [
    "Найти дубли в каталоге",
    "Сверить спорные позиции",
    "5 ч",
    "«Кабель 2 м» и «Кабель 2м» выглядят как разные товары.",
    "90 мин",
    "Помощник приводит названия к общему формату и отмечает дубли. Вы проверяете спорные позиции.",
    "≈ 3 500 ₽",
    "1 сверка в месяц, 3 ч 30 мин экономии."
  ]
];

let index = 0;
const scenarioSelect = document.querySelector('#scenario-select');
const scenarioFields = [
  '#scenario-title', '#scenario-task', '#before-value', '#before-detail',
  '#after-value', '#after-detail', '#impact-value', '#impact-detail',
].map(selector => document.querySelector(selector));
const scenarioCount = document.querySelector('#count');

function render(next) {
  index = (next + scenarios.length) % scenarios.length;
  scenarios[index].forEach((value, field) => {
    scenarioFields[field].textContent = value;
  });
  scenarioCount.textContent = (index + 1) + ' из ' + scenarios.length;
  scenarioSelect.value = String(index);
}

scenarioSelect.addEventListener('change', () => render(Number(scenarioSelect.value)));
document.querySelector('#prev').addEventListener('click', () => render(index - 1));
document.querySelector('#next').addEventListener('click', () => render(index + 1));
render(0);

const applicationForm = document.querySelector('#question-form');
const submitApplication = applicationForm.querySelector('button[type="submit"]');
const applicationStatus = document.querySelector('#application-status');
const applicationSuccess = document.querySelector('#application-success');
const tariffSelect = document.querySelector('#application-tariff');

const sourceField = applicationForm.elements.namedItem('source');
const contactFormId = applicationForm.dataset.contactFormId;
let formOpenedAt = Math.floor(Date.now() / 1000);

document.querySelectorAll('[data-application-source]').forEach((link) => {
  link.addEventListener('click', () => {
    applicationSuccess.hidden = true;
    applicationForm.hidden = false;
    sourceField.value = link.dataset.applicationSource;
    tariffSelect.value = link.dataset.tariff ?? '';
  });
});

function showApplicationStatus(message) {
  applicationStatus.hidden = false;
  applicationStatus.textContent = message;
}

applicationForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (submitApplication.disabled) return;

  const endpoint = applicationForm.dataset.endpoint.trim();
  if (!endpoint) {
    showApplicationStatus('Отправка пока недоступна. Напишите Марии в Telegram.');
    return;
  }

  const fields = new FormData(applicationForm);
  if (fields.get('privacy_consent') !== '1' || fields.get('privacy_consent_version') !== '2026-12-04') {
    showApplicationStatus('Подтвердите отдельное согласие на обработку данных заявки.');
    return;
  }

  const name = String(fields.get('name') ?? '').trim();
  const contact = String(fields.get('contact') ?? '').trim();
  const message = String(fields.get('message') ?? '').trim();
  if (!name || name.length > 100) {
    showApplicationStatus('Укажите ваше имя.');
    return;
  }
  if (contact.length > 254 || /[\r\n]/.test(contact)) {
    showApplicationStatus('Укажите Telegram или email в 1 строке.');
    return;
  }
  if (message.length > 2000) {
    showApplicationStatus('Сократите описание задачи до 2000 символов.');
    return;
  }
  fields.set('name', name);
  fields.set('contact', contact);
  const phone = String(fields.get('phone') ?? '').trim();
  const phoneDigits = phone.replace(/\D/g, '');
  if (!/^\+?[0-9 ()-]+$/.test(phone) || phoneDigits.length < 10 || phoneDigits.length > 15) {
    showApplicationStatus('Укажите телефон с кодом страны, например +7 999 123-45-67.');
    return;
  }
  fields.set('phone', phone);
  const applicationMessage = [
    'Заявка: ИИ-практикум.',
    'Имя: ' + name,
    'Телефон: ' + phone,
    contact ? 'Telegram или email: ' + contact : '',
    'Пакет: ' + (String(fields.get('tariff') ?? '').trim() || 'Помогите выбрать'),
    message ? 'Задача: ' + message : '',
    'Источник: ' + String(fields.get('source') ?? 'Форма заявки'),
  ].filter(Boolean).join('\n');
  fields.set('message', applicationMessage);
  // Reuse the known common CF7 contract; no dummy email or server mail-template changes.
  if (contactFormId === '7') {
    fields.set('your-name', name);
    fields.set('your-phone', phone);
    fields.set('textarea', applicationMessage);
    fields.set('acceptance-559', '1');
  }

  if (contactFormId) {
    fields.set('_wpcf7_unit_tag', 'wpcf7-f' + contactFormId + '-o1');
    fields.set('_itprod_ts', String(formOpenedAt));
    fields.set('website_url', '');
  }

  submitApplication.disabled = true;
  submitApplication.textContent = 'Отправляем…';
  showApplicationStatus('');

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { Accept: 'application/json' },
      body: fields,
      redirect: 'error',
      signal: AbortSignal.timeout(15000),
    });
    if (response.status === 429) {
      showApplicationStatus('Слишком много попыток. Подождите и попробуйте снова.');
      return;
    }
    if (!response.ok) throw new Error('Submission failed');
    const result = await response.json();
    if (result?.status !== 'mail_sent') throw new Error('Submission not confirmed');

    // Read the submitted tariff before reset; never include contact fields.
    const submittedTariff = String(fields.get('tariff') ?? '');
    const tariff = ['Пробный урок', '1 занятие', '3 занятия', '4 занятия + сайт'].includes(submittedTariff)
      ? submittedTariff : 'not_selected';
    document.dispatchEvent(new CustomEvent('maria:form-success', {
      detail: { service: 'codex_practicum', tariff },
    }));

    applicationForm.reset();
    formOpenedAt = Math.floor(Date.now() / 1000);
    showApplicationStatus('Заявка отправлена');
    applicationForm.hidden = true;
    applicationSuccess.hidden = false;
    applicationSuccess.focus();
  } catch {
    showApplicationStatus('Не удалось подтвердить отправку. Попробуйте снова или напишите в Telegram.');
  } finally {
    submitApplication.disabled = false;
    submitApplication.textContent = 'Отправить заявку';
  }
});

// Keep the anchor's native new-tab navigation while downloading a second copy.
document.querySelectorAll('[data-offer-preview]').forEach((link) => {
  link.addEventListener('click', (event) => {
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const downloadLink = document.createElement('a');
    downloadLink.href = link.href;
    downloadLink.download = link.href.split('/').pop();
    downloadLink.hidden = true;
    document.body.appendChild(downloadLink);
    downloadLink.click();
    downloadLink.remove();
  });
});
