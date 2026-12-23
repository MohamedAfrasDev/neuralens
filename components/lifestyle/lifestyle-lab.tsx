'use client';

/** Loaded only when someone opens Lifestyle. Which screen shows is part of the address. */
import { isCategory } from '@/lib/lifestyle/topics';
import { useLab } from '@/lib/store';
import { Category } from './category';
import { CompareDays } from './compare-days';
import { DayExplorer } from './day';
import { LifestyleHome } from './home';
import { PlanView } from './plan';
import { ProgressView } from './progress';

export default function LifestyleLab() {
  const page = useLab((s) => s.lifePage);
  if (isCategory(page)) return <Category key={page} id={page} />;
  if (page === 'day') return <DayExplorer />;
  if (page === 'compare') return <CompareDays />;
  if (page === 'plan') return <PlanView />;
  if (page === 'progress') return <ProgressView />;
  return <LifestyleHome />;
}
