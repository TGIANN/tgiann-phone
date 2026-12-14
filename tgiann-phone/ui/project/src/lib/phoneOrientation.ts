/** Landscape tip direction: on the left half of the screen the phone falls
 *  right (bottom-right pivot), on the right half it falls left. */
export function phoneFallsRight(rightVh: number, phoneScale: number, widthU = 390): boolean {
  const screenWvh = (window.innerWidth / window.innerHeight) * 100;
  const phoneWvh = (phoneScale * widthU) / 844;
  const centerX = screenWvh - rightVh - phoneWvh / 2;
  return centerX < screenWvh / 2;
}
