import { Check, Star } from 'lucide-react'

export function Achievement({ mastered, iconOnly = false }: { mastered: boolean; iconOnly?: boolean }) {
  const label = mastered ? 'Mastered' : 'Completed'
  const Icon = mastered ? Star : Check
  return <>
    <Icon className="accent" aria-label={iconOnly ? label : undefined}/>
    {!iconOnly && label}
  </>
}
