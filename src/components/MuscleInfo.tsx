import { Dumbbell } from 'lucide-react'
import { EXERCISES } from '@/data/exercises'
import type { Muscle } from '@/data/muscles'
import { EXERCISE_ICONS } from '@/lib/icons'
import { useData, useT } from '@/state/store'
import { Badge } from '@/components/ui/badge'

export function TierBadge({ tier }: { tier: 1 | 2 | 3 }) {
  const t = useT()
  const label = tier === 1 ? t.tier1 : tier === 2 ? t.tier2 : t.tier3
  const cls =
    tier === 1
      ? 'bg-primary/15 text-primary border-primary/30'
      : tier === 2
        ? 'bg-sky-500/10 text-sky-600 dark:text-sky-300 border-sky-500/25'
        : 'bg-muted text-muted-foreground border-border'
  return (
    <Badge variant="outline" className={cls}>
      {label}
    </Badge>
  )
}

export function MuscleHeader({ muscle }: { muscle: Muscle }) {
  const lang = useData().settings.lang
  const t = useT()
  return (
    <div className="space-y-1">
      <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
        <span>{t.groups[muscle.group]}</span>
        <span aria-hidden>·</span>
        <TierBadge tier={muscle.tier} />
      </div>
      <h2 className="text-xl leading-tight font-semibold tracking-tight text-balance" data-testid="muscle-name">
        {muscle.name[lang]}
      </h2>
      {muscle.nick && <p className="text-sm font-medium text-primary">{muscle.nick[lang]}</p>}
      <p className="text-xs text-muted-foreground italic">{muscle.latin}</p>
    </div>
  )
}

export function ExerciseList({ muscle }: { muscle: Muscle }) {
  const lang = useData().settings.lang
  const t = useT()
  return (
    <div className="space-y-2">
      <h3 className="text-[0.7rem] font-semibold tracking-wider text-muted-foreground uppercase">{t.exercises}</h3>
      <ul className="grid grid-cols-2 gap-2">
        {muscle.exercises.map((id) => {
          const icon = EXERCISE_ICONS[id]
          return (
            <li key={id} className="flex items-center gap-2.5 rounded-xl border bg-background/40 p-2" data-testid="exercise">
              <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-secondary text-foreground">
                {icon ? (
                  <span
                    aria-hidden
                    className="size-9 bg-current"
                    style={{ mask: `url("${icon}") center / contain no-repeat`, WebkitMask: `url("${icon}") center / contain no-repeat` }}
                  />
                ) : (
                  <Dumbbell className="size-5 text-muted-foreground" />
                )}
              </span>
              <span className="text-[0.8rem] leading-snug">{EXERCISES[id][lang]}</span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
