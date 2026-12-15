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

const effectsSection = document.querySelector('#possibilities');
const effects = effectsSection.querySelector('.business-effects');
const slides = [...effects.querySelectorAll('article')];
const controls = effectsSection.querySelector('.slider-controls');
const [previous, next] = controls.querySelectorAll('button');
const counter = controls.querySelector('span');
let currentSlide = 0;

function showEffect(index) {
  currentSlide = (index + slides.length) % slides.length;
  slides.forEach((slide, i) => { slide.hidden = i !== currentSlide; });
  counter.textContent = (currentSlide + 1) + ' из ' + slides.length;
}

showEffect(0);
controls.hidden = false;
effectsSection.setAttribute('aria-roledescription', 'Карусель');
previous.addEventListener('click', () => showEffect(currentSlide - 1));
next.addEventListener('click', () => showEffect(currentSlide + 1));
controls.addEventListener('keydown', event => {
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
  event.preventDefault();
  showEffect(currentSlide + (event.key === 'ArrowLeft' ? -1 : 1));
});

function enableSwipe(target, move) {
  let swipeStart;
  target.addEventListener('touchstart', event => {
    swipeStart = event.touches.length === 1 ? event.touches[0] : null;
  }, { passive: true });
  target.addEventListener('touchcancel', () => { swipeStart = null; });
  target.addEventListener('touchend', event => {
    if (!swipeStart) return;
    const dx = event.changedTouches[0].clientX - swipeStart.clientX;
    const dy = event.changedTouches[0].clientY - swipeStart.clientY;
    swipeStart = null;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      move(dx < 0 ? 1 : -1);
    }
  }, { passive: true });
}

enableSwipe(effects, delta => showEffect(currentSlide + delta));

const program = document.querySelector('.course-gallery');
if (program) {
  const picker = program.querySelector('.case-gallery-nav');
  const buttons = [...picker.querySelectorAll('button')];
  const panels = buttons.map(button => document.getElementById(button.getAttribute('aria-controls')));
  let active = 0;
  function showLesson(index) {
    active = (index + panels.length) % panels.length;
    buttons.forEach((button, i) => {
      button.setAttribute('aria-pressed', String(i === active));
      panels[i].hidden = i !== active;
    });
  }
  buttons.forEach((button, i) => {
    button.addEventListener('click', () => showLesson(i));
    button.addEventListener('keydown', event => {
      const keys = { ArrowLeft: i - 1, ArrowRight: i + 1, Home: 0, End: panels.length - 1 };
      if (!Object.hasOwn(keys, event.key)) return;
      event.preventDefault();
      showLesson(keys[event.key]);
      buttons[active].focus();
    });
  });
  enableSwipe(program.querySelector('.course-panels'), delta => showLesson(active + delta));
  showLesson(0);
  picker.hidden = false;
}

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
