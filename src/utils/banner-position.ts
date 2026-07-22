export function clampBannerPositionY(value: number): number {
  return Math.min(100, Math.max(0, value))
}

export function positionYFromDrag(
  startPositionY: number,
  deltaY: number,
  containerHeight: number,
): number {
  if (containerHeight === 0) return clampBannerPositionY(startPositionY)
  return clampBannerPositionY(startPositionY - (deltaY / containerHeight) * 100)
}
