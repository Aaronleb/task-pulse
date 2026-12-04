import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n))
}

export function round1(n: number) {
  return Math.round(n * 10) / 10
}

export function fmtDelta(n: number) {
  if (n === 0) return '0'
  return `${n > 0 ? '+' : ''}${n}`
}
