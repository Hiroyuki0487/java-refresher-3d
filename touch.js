// Pure touch-input math for JVM Odyssey mobile controls.
// Kept DOM-free so the joystick/pinch behavior is unit-testable in Node.

export const JOYSTICK_DEAD_ZONE = 0.12;

// Convert a thumb offset from the joystick center into a movement vector.
// dx/dy are CSS pixels (dy positive = thumb pulled down), radius is the
// joystick travel radius in CSS pixels. Returns x/y in [-1, 1] (y positive
// = down/backward, matching screen space) plus an analog magnitude in
// [0, 1] that is rescaled past the dead zone so gentle pushes walk slowly
// and full deflection runs at full speed.
export function joystickVector(dx, dy, radius, deadZone = JOYSTICK_DEAD_ZONE) {
  if (!Number.isFinite(dx) || !Number.isFinite(dy) || !(radius > 0)) {
    return { x: 0, y: 0, magnitude: 0, active: false };
  }
  const dist = Math.hypot(dx, dy);
  const raw = Math.min(1, dist / radius);
  if (raw <= deadZone) {
    return { x: 0, y: 0, magnitude: 0, active: false };
  }
  const magnitude = Math.min(1, (raw - deadZone) / (1 - deadZone));
  const ux = dx / dist;
  const uy = dy / dist;
  return {
    x: ux * magnitude,
    y: uy * magnitude,
    magnitude,
    active: true,
  };
}

// Clamp a thumb offset to the joystick travel radius for nub rendering.
export function clampJoystickOffset(dx, dy, radius) {
  const dist = Math.hypot(dx, dy);
  if (!(radius > 0) || dist <= radius || dist === 0) return { x: dx, y: dy };
  const scale = radius / dist;
  return { x: dx * scale, y: dy * scale };
}

// Camera distance for a pinch: spreading fingers (current > start) zooms in.
export function pinchTargetDistance(startDist, startPinch, currentPinch, min = 9.5, max = 34) {
  if (!(startPinch > 0) || !(currentPinch > 0) || !Number.isFinite(startDist)) {
    return Math.max(min, Math.min(max, startDist || min));
  }
  const next = startDist * (startPinch / currentPinch);
  return Math.max(min, Math.min(max, next));
}
