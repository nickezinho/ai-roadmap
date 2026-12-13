import { clsx, type ClassValue } from 'clsx'
import { extendTailwindMerge } from 'tailwind-merge'

// Tamanhos de texto próprios dos tokens: sem isto o merge os confunde com cores.
const twMerge = extendTailwindMerge({ extend: { classGroups: { 'font-size': [{ text: ['ui', 'reading', 'title', 'display'] }] } } })

export const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs))
