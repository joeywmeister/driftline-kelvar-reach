// Keyboard and mouse state. The game polls `input.turn / thrust / brake / scan`
// each fixed step; one-shot actions (launch, restart, mute) go through callbacks.

export function createInput(canvas, hooks) {
  const keys = new Set();
  const input = {
    turn: 0,
    thrust: false,
    brake: false,
    scan: false,
    mouse: { x: 0, y: 0, down: false },
    attach,
    detach,
  };

  function onKeyDown(event) {
    const code = event.code;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) event.preventDefault();
    if (code === 'Enter' || code === 'NumpadEnter') hooks.onConfirm?.();
    if (code === 'KeyR') hooks.onRestart?.();
    if (code === 'KeyM') hooks.onMute?.();
    keys.add(code);
    refresh();
  }
  function onKeyUp(event) {
    keys.delete(event.code);
    refresh();
  }
  function refresh() {
    const left = keys.has('ArrowLeft') || keys.has('KeyA');
    const right = keys.has('ArrowRight') || keys.has('KeyD');
    input.turn = (right ? 1 : 0) - (left ? 1 : 0);
    input.thrust = keys.has('ArrowUp') || keys.has('KeyW');
    input.brake = keys.has('ShiftLeft') || keys.has('ShiftRight') || keys.has('ArrowDown') || keys.has('KeyS');
    input.scan = keys.has('KeyE') || keys.has('Space');
  }
  function onMouseMove(event) {
    const rect = canvas.getBoundingClientRect();
    input.mouse.x = (event.clientX - rect.left) * (canvas.width / rect.width);
    input.mouse.y = (event.clientY - rect.top) * (canvas.height / rect.height);
  }
  function onMouseDown(event) {
    input.mouse.down = true;
    onMouseMove(event);
    hooks.onClick?.(input.mouse.x, input.mouse.y);
  }
  function onMouseUp() {
    input.mouse.down = false;
  }
  function onBlur() {
    keys.clear();
    refresh();
  }

  function attach() {
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    canvas.addEventListener('mousemove', onMouseMove);
    canvas.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mouseup', onMouseUp);
  }
  function detach() {
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    window.removeEventListener('blur', onBlur);
    canvas.removeEventListener('mousemove', onMouseMove);
    canvas.removeEventListener('mousedown', onMouseDown);
    window.removeEventListener('mouseup', onMouseUp);
  }
  return input;
}
