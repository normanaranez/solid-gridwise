/** React adds `px` to a number in a style, Solid doesn't. */
export const px = (size: number | string): string => (typeof size === 'number' ? `${size}px` : size);
