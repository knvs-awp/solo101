
import { useMemo, useState } from 'react';
import {
  Award,
  Footprints,
  Users,
  UserPlus,
  Activity,
  CalendarCheck,
  HeartHandshake,
  Trophy,
  Star,
  Lock,
  Sparkles,
} from 'lucide-react';

import type { LucideIcon } from 'lucide-react';

import {
  mockAchievements,
  mockTotalPoints,
} from './achievementsData';

const achievementIcons: Record<string, LucideIcon> = {
  footprints: Footprints,
  users: Users,
  'user-plus': UserPlus,
  activity: Activity,
  'calendar-check': CalendarCheck,
  'heart-handshake': HeartHandshake,
  trophy: Trophy,
  star: Star,
};

type AchievementFilter = 'All' | 'Earned' | 'Locked';

export default function AchievementsPage() {
  const [filter, setFilter] = useState<AchievementFilter>('All');

  const earnedAchievements = mockAchievements.filter(
    (achievement) => achievement.earned,
  );

  const lockedAchievements = mockAchievements.filter(
    (achievement) => !achievement.earned,
  );

  const nextAchievement = lockedAchievements
    .slice()
    .sort(
      (a, b) =>
        b.progress / b.target - a.progress / a.target,
    )[0];

  const filteredAchievements = useMemo(() => {
    if (filter === 'Earned') {
      return earnedAchievements;
    }

    if (filter === 'Locked') {
      return lockedAchievements;
    }

    return mockAchievements;
  }, [filter, earnedAchievements, lockedAchievements]);

  return (
    <div className="space-y-6">
      {/* Page heading */}
      <section>
        <h2 className="text-2xl font-bold">Achievements</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Track your progress, collect points, and celebrate your milestones.
        </p>
      </section>

      {/* Points summary */}
      <section className="grid gap-4 sm:grid-cols-2">
        <div className="relative overflow-hidden rounded-xl border bg-card p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Total Points</p>
              <p className="mt-2 text-3xl font-bold">
                {mockTotalPoints.toLocaleString()}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                Keep participating to earn more points.
              </p>
            </div>

            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 text-primary">
              <Star className="h-7 w-7" />
            </div>
          </div>
        </div>

        <div className="rounded-xl border bg-card p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Badges Earned</p>
              <p className="mt-2 text-3xl font-bold">
                {earnedAchievements.length}
                <span className="text-lg font-normal text-muted-foreground">
                  {' '}/ {mockAchievements.length}
                </span>
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                Achievements you've unlocked so far.
              </p>
            </div>

            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 text-primary">
              <Award className="h-7 w-7" />
            </div>
          </div>
        </div>
      </section>

      {/* Next achievement */}
      {nextAchievement && (
        <section className="rounded-xl border bg-card p-5 sm:p-6">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" />
            <h3 className="font-semibold">Your Next Achievement</h3>
          </div>

          <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-secondary">
              {(() => {
                const Icon = achievementIcons[nextAchievement.icon] ?? Award;
                return <Icon className="h-7 w-7 text-muted-foreground" />;
              })()}
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="font-semibold">{nextAchievement.name}</h4>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {nextAchievement.description}
                  </p>
                </div>

                <span className="rounded-full bg-primary/10 px-3 py-1 text-sm font-medium text-primary">
                  {nextAchievement.points} points
                </span>
              </div>

              <div className="mt-4">
                <div className="mb-2 flex justify-between text-xs text-muted-foreground">
                  <span>Progress</span>
                  <span>
                    {nextAchievement.progress} / {nextAchievement.target}
                  </span>
                </div>

                <div
                  className="h-2 overflow-hidden rounded-full bg-secondary"
                  role="progressbar"
                  aria-label={`${nextAchievement.name} progress`}
                  aria-valuenow={nextAchievement.progress}
                  aria-valuemin={0}
                  aria-valuemax={nextAchievement.target}
                >
                  <div
                    className="h-full rounded-full bg-primary transition-all"
                    style={{
                      width: `${Math.min(
                        100,
                        (nextAchievement.progress / nextAchievement.target) * 100,
                      )}%`,
                    }}
                  />
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Achievement list */}
      <section className="space-y-4">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h3 className="text-lg font-semibold">All Achievements</h3>
            <p className="text-sm text-muted-foreground">
              Explore your earned and upcoming badges.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {(['All', 'Earned', 'Locked'] as const).map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setFilter(option)}
                className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
                  filter === option
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-secondary text-secondary-foreground hover:bg-accent'
                }`}
              >
                {option}
              </button>
            ))}
          </div>
        </div>

        {filteredAchievements.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {filteredAchievements.map((achievement) => {
              const Icon = achievementIcons[achievement.icon] ?? Award;

              return (
                <article
                  key={achievement.id}
                  className={`flex flex-col gap-4 rounded-xl border bg-card p-5 ${
                    !achievement.earned ? 'opacity-90' : ''
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div
                      className={`flex h-12 w-12 items-center justify-center rounded-xl ${
                        achievement.earned
                          ? 'bg-primary/10 text-primary'
                          : 'bg-secondary text-muted-foreground'
                      }`}
                    >
                      <Icon className="h-6 w-6" />
                    </div>

                    {achievement.earned ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-green-500/10 px-2.5 py-1 text-xs font-medium text-green-700 dark:text-green-400">
                        <Award className="h-3.5 w-3.5" />
                        Earned
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-1 text-xs font-medium text-muted-foreground">
                        <Lock className="h-3.5 w-3.5" />
                        Locked
                      </span>
                    )}
                  </div>

                  <div className="flex-1">
                    <h4 className="font-semibold">{achievement.name}</h4>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {achievement.description}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-2 border-t pt-3">
                    <span className="rounded-full bg-secondary px-2.5 py-1 text-xs font-medium">
                      {achievement.category}
                    </span>

                    <span className="text-sm font-semibold">
                      {achievement.points} points
                    </span>
                  </div>

                  {achievement.earned ? (
                    <p className="text-xs text-muted-foreground">
                      Earned {achievement.earnedDate}
                    </p>
                  ) : (
                    <div>
                      <div className="mb-2 flex justify-between text-xs text-muted-foreground">
                        <span>Progress</span>
                        <span>
                          {achievement.progress} / {achievement.target}
                        </span>
                      </div>

                      <div
                        className="h-2 overflow-hidden rounded-full bg-secondary"
                        role="progressbar"
                        aria-label={`${achievement.name} progress`}
                        aria-valuenow={achievement.progress}
                        aria-valuemin={0}
                        aria-valuemax={achievement.target}
                      >
                        <div
                          className="h-full rounded-full bg-primary transition-all"
                          style={{
                            width: `${Math.min(
                              100,
                              (achievement.progress / achievement.target) * 100,
                            )}%`,
                          }}
                        />
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        ) : (
          <div className="rounded-xl border bg-card px-6 py-12 text-center">
            <Award className="mx-auto h-10 w-10 text-muted-foreground" />
            <h4 className="mt-4 font-semibold">No achievements found</h4>
            <p className="mt-2 text-sm text-muted-foreground">
              There are no achievements in this category yet.
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
