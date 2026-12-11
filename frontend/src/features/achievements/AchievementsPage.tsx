import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, LoaderCircle, Lock, Sparkles, Star, Trophy } from 'lucide-react';

import { api_error, useApi } from '@/lib/api';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';

interface BadgeInfo {
  badgeId: string;
  badgeName: string;
  badgeDescription: string;
  pointsRequired: number;
}

interface Achievement extends BadgeInfo {
  earned: boolean;
}

type AchievementFilter = 'All' | 'Earned' | 'Locked';

function BadgeProgress({ achievement, points }: { achievement: Achievement; points: number }) {
  const target = Math.max(achievement.pointsRequired, 1);
  return (
    <div>
      <div className="mb-2 flex justify-between text-xs text-muted-foreground">
        <span>Progress</span>
        <span>
          {Math.min(points, achievement.pointsRequired)} / {achievement.pointsRequired} points
        </span>
      </div>
      <Progress
        value={Math.min(points, target)}
        max={target}
        aria-label={`${achievement.badgeName} progress`}
      />
    </div>
  );
}

export default function AchievementsPage() {
  const api = useApi();
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [points, setPoints] = useState(0);
  const [hasProfile, setHasProfile] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [filter, setFilter] = useState<AchievementFilter>('All');

  // a 404 on the points means the player has not created a profile yet
  useEffect(() => {
    Promise.all([
      api<BadgeInfo[]>('/badges'),
      api<BadgeInfo[]>('/me/badges'),
      api<{ points: number }>('/me/points'),
    ])
      .then(([all, earned, mine]) => {
        const earnedIds = new Set(earned.map((badge) => badge.badgeId));
        setAchievements(all.map((badge) => ({ ...badge, earned: earnedIds.has(badge.badgeId) })));
        setPoints(mine.points);
      })
      .catch((cause: unknown) => {
        if (cause instanceof api_error && cause.status === 404) {
          setHasProfile(false);
        } else {
          setLoadError('Could not load your achievements. Please try again later.');
        }
      })
      .finally(() => setIsLoading(false));
  }, [api]);

  const earnedAchievements = achievements.filter((achievement) => achievement.earned);
  const lockedAchievements = achievements.filter((achievement) => !achievement.earned);

  // badges come sorted by points needed, so the first locked one is the closest
  const nextAchievement = lockedAchievements[0];

  const filteredAchievements = useMemo(() => {
    if (filter === 'Earned') {
      return achievements.filter((achievement) => achievement.earned);
    }
    if (filter === 'Locked') {
      return achievements.filter((achievement) => !achievement.earned);
    }
    return achievements;
  }, [filter, achievements]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center gap-2 py-16 text-muted-foreground">
        <LoaderCircle className="h-5 w-5 animate-spin" />
        Loading achievements...
      </div>
    );
  }

  if (!hasProfile) {
    return (
      <div className="rounded-xl border bg-card px-6 py-12 text-center">
        <Award className="mx-auto h-10 w-10 text-muted-foreground" />
        <h3 className="mt-4 font-semibold">Create your profile first</h3>
        <p className="mt-2 text-sm text-muted-foreground">
          Achievements are tracked once you have a player profile.
        </p>
        <Link to="/profile" className={buttonVariants({ className: 'mt-4' })}>
          Go to profile
        </Link>
      </div>
    );
  }

  if (loadError) {
    return (
      <p role="alert" className="rounded-xl border bg-card p-5 text-sm text-destructive">
        {loadError}
      </p>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page heading */}
      <section>
        <h2 className="text-2xl font-bold">Achievements</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Earn points from other players after sessions to unlock badges.
        </p>
      </section>

      {/* Points summary */}
      <section className="grid gap-4 sm:grid-cols-2">
        <div className="relative overflow-hidden rounded-xl border bg-card p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Total Points</p>
              <p className="mt-2 text-3xl font-bold">{points.toLocaleString()}</p>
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
                  {' '}/ {achievements.length}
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
              <Trophy className="h-7 w-7 text-muted-foreground" />
            </div>

            <div className="min-w-0 flex-1">
              <h4 className="font-semibold">{nextAchievement.badgeName}</h4>
              <p className="mt-1 text-sm text-muted-foreground">
                {nextAchievement.badgeDescription}
              </p>

              <div className="mt-4">
                <BadgeProgress achievement={nextAchievement} points={points} />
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
              <Button
                key={option}
                variant={filter === option ? 'default' : 'secondary'}
                size="lg"
                onClick={() => setFilter(option)}
                className="px-4"
              >
                {option}
              </Button>
            ))}
          </div>
        </div>

        {filteredAchievements.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {filteredAchievements.map((achievement) => (
              <article
                key={achievement.badgeId}
                className="flex flex-col gap-4 rounded-xl border bg-card p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div
                    className={`flex h-12 w-12 items-center justify-center rounded-xl ${
                      achievement.earned
                        ? 'bg-primary/10 text-primary'
                        : 'bg-secondary text-muted-foreground'
                    }`}
                  >
                    <Trophy className="h-6 w-6" />
                  </div>

                  {achievement.earned ? (
                    <Badge className="bg-green-500/10 text-green-700 dark:text-green-400">
                      <Award />
                      Earned
                    </Badge>
                  ) : (
                    <Badge variant="secondary" className="text-muted-foreground">
                      <Lock />
                      Locked
                    </Badge>
                  )}
                </div>

                <div className="flex-1">
                  <h4 className="font-semibold">{achievement.badgeName}</h4>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {achievement.badgeDescription}
                  </p>
                </div>

                {achievement.earned ? (
                  <p className="border-t pt-3 text-xs text-muted-foreground">
                    Unlocked at {achievement.pointsRequired} points
                  </p>
                ) : (
                  <div className="border-t pt-3">
                    <BadgeProgress achievement={achievement} points={points} />
                  </div>
                )}
              </article>
            ))}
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
