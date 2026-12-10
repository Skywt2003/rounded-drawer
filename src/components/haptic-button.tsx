import type { ComponentPropsWithRef } from 'react';

function connectHapticSwitch(input: HTMLInputElement | null) {
  if (!input) return;
  let start: Touch | null = null;
  let release: Touch | null = null;
  let canceled = false;
  const hitsSwitch = ({clientX, clientY}: {clientX: number; clientY: number}) =>
    input.ownerDocument.elementFromPoint(clientX, clientY) === input;
  const isTapPosition = (touch: Touch | undefined) => !!start && !!touch &&
    touch.identifier === start.identifier && hitsSwitch(touch) &&
    Math.hypot(touch.clientX - start.clientX, touch.clientY - start.clientY) <= 10;
  const reset = () => {
    start = release = null;
    canceled = false;
  };
  const touchStart = (event: TouchEvent) => {
    reset();
    start = event.touches.length === 1 ? event.changedTouches[0] : null;
    canceled = !start;
    input.toggleAttribute('data-pressed', !canceled);
  };
  const touchMove = (event: TouchEvent) => {
    if (event.touches.length !== 1 || !isTapPosition(event.touches[0])) {
      canceled = true;
      input.removeAttribute('data-pressed');
    }
    // WebKit can slide the hidden switch and play feedback during a drag.
    if (canceled) event.preventDefault();
  };
  const touchEnd = (event: TouchEvent) => {
    const touch = event.changedTouches[0];
    canceled ||= event.type === 'touchcancel' || event.touches.length !== 0 || !isTapPosition(touch);
    start = null;
    input.removeAttribute('data-pressed');
    if (!canceled) {
      release = touch;
      return;
    }
    if (event.cancelable) event.preventDefault();
    else if (!input.disabled) {
      // Some WebKit versions synthesize a click even from a non-cancelable touchcancel.
      input.disabled = true;
      setTimeout(() => {
        const button = input.previousElementSibling;
        if (button instanceof HTMLButtonElement) {
          input.disabled = button.disabled || button.getAttribute('aria-disabled') === 'true';
        }
      }, 0);
    }
  };
  const click = (event: MouseEvent) => {
    event.stopPropagation();
    if (!event.isTrusted || canceled || (!release && !hitsSwitch(event))) {
      event.preventDefault();
      return;
    }
    const button = input.previousElementSibling;
    const position = release ?? event;
    const pointerType = release ? 'touch' : 'mouse';
    release = null;
    canceled = true;
    // The trusted switch click supplies the haptic. Base UI only sees the button activation.
    button?.dispatchEvent(new PointerEvent('click', {
      bubbles: true, cancelable: true, composed: true, detail: 1, pointerType,
      clientX: position.clientX, clientY: position.clientY,
    }));
  };
  const controller = new AbortController();
  const {signal} = controller;
  input.addEventListener('pointerdown', reset, {signal});
  input.addEventListener('touchstart', touchStart, {signal});
  input.addEventListener('touchmove', touchMove, {passive: false, signal});
  input.addEventListener('touchend', touchEnd, {passive: false, signal});
  input.addEventListener('touchcancel', touchEnd, {passive: false, signal});
  input.addEventListener('mousedown', event => event.preventDefault(), {signal});
  input.addEventListener('click', click, {signal});
  input.addEventListener('input', event => event.stopPropagation(), {signal});
  input.addEventListener('change', event => event.stopPropagation(), {signal});
  return () => controller.abort();
}

export function renderHapticButton(buttonProps: ComponentPropsWithRef<'button'>, {disabled}: {disabled: boolean}) {
  return <span className="demo-haptic-button">
    <button {...buttonProps}/>
    <input ref={connectHapticSwitch} type="checkbox" {...{switch: ''}} aria-hidden="true" tabIndex={-1} disabled={disabled}/>
  </span>;
}
