import { createContext } from 'react'

// The static build collects the same metadata the route applies during navigation.
export const StaticMetadata = createContext<((title: string, description: string) => void) | null>(null)
