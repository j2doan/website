import { create } from 'zustand'
import { experience } from '../../../content/experience'

export const useActiveRole = create<{ id: string | undefined; set: (id: string) => void }>((set) => ({
  id: experience[0]?.id,
  set: (id) => set({ id }),
}))
