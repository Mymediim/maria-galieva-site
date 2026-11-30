import { makeCallbackFields, sendCallback } from './case-callback.mjs';
const form = document.querySelector<HTMLFormElement>('#tz-form');
if (form) {
 const status = document.querySelector<HTMLElement>('#tz-status')!;
 const button = form.querySelector<HTMLButtonElement>('button[type="submit"]')!;
 const packages = form.querySelector<HTMLSelectElement>('[name="package"]')!;
 const message = form.querySelector<HTMLTextAreaElement>('[name="message"]')!;
 let openedAt = Math.floor(Date.now()/1000);
 document.querySelectorAll<HTMLAnchorElement>('[data-package]').forEach(link => link.addEventListener('click',()=>{packages.value=link.dataset.package ?? '';}));
 document.querySelectorAll<HTMLAnchorElement>('[data-interest]').forEach(link => link.addEventListener('click',()=>{if(!message.value.trim()) message.value=link.dataset.interest+': ';}));
 form.addEventListener('submit',async event=>{
  event.preventDefault();
  if(button.disabled || !form.reportValidity()) return;
  const name=form.querySelector<HTMLInputElement>('[name="name"]')!.value.trim();
  const email=form.querySelector<HTMLInputElement>('[name="email"]')!.value.trim();
  status.hidden=false;
  if(!name || !email || !message.value.trim()){status.textContent='Заполните имя, почту и описание задачи.';return;}
  form.querySelector<HTMLInputElement>('[name="contact"]')!.value=email;
  form.querySelector<HTMLInputElement>('[name="comment"]')!.value='Услуга: аудит и автоматизация бизнес-процессов.\nФормат: '+(packages.value || 'Помогите выбрать')+'\n'+message.value.trim();
  button.disabled=true;button.textContent='Отправляем…';status.textContent='';
  try {
   const fields=makeCallbackFields(form,openedAt,location.origin+location.pathname);
   fields.set('your-name',name);
   await sendCallback(fields);
   document.dispatchEvent(new CustomEvent('maria:form-success',{detail:{service:'site_enquiry'}}));
   form.reset();openedAt=Math.floor(Date.now()/1000);status.textContent='Заявка отправлена. Свяжусь с вами по указанной почте.';
  } catch(error) {status.textContent=error instanceof Error?error.message:'Не удалось подтвердить отправку. Напишите в Telegram.';}
  finally{button.disabled=false;button.textContent='Обсудить задачу';}
 });
}
