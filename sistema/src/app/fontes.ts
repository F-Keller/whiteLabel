import { Baloo_2, Familjen_Grotesk, Figtree, Karla, Lilita_One, Schibsted_Grotesk, Young_Serif } from 'next/font/google'

const lilita = Lilita_One({ weight: '400', subsets: ['latin'], variable: '--f-lilita', preload: false })
const figtree = Figtree({ subsets: ['latin'], variable: '--f-figtree', preload: false })
const young = Young_Serif({ weight: '400', subsets: ['latin'], variable: '--f-youngserif', preload: false })
const karla = Karla({ subsets: ['latin'], variable: '--f-karla', preload: false })
const familjen = Familjen_Grotesk({ subsets: ['latin'], variable: '--f-familjen', preload: false })
const baloo = Baloo_2({ subsets: ['latin'], variable: '--f-baloo', preload: false })
const schibsted = Schibsted_Grotesk({ subsets: ['latin'], variable: '--f-schibsted', preload: false })

export const classesDeFonte = [lilita, figtree, young, karla, familjen, baloo, schibsted].map((f) => f.variable).join(' ')
