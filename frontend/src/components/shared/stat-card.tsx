import { LucideIcon } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string | number;
  subtext?: string;
  icon: LucideIcon;
  variant?: 'blue' | 'emerald' | 'rose' | 'amber';
}

export default function StatCard({ title, value, subtext, icon: Icon, variant = 'blue' }: StatCardProps) {
  const colorMap = {
    blue: 'text-blue-500 bg-blue-50 dark:bg-blue-950/20 border-blue-100 dark:border-blue-900/50',
    emerald: 'text-emerald-500 bg-emerald-50 dark:bg-emerald-950/20 border-emerald-100 dark:border-emerald-900/50',
    rose: 'text-rose-500 bg-rose-50 dark:bg-rose-950/20 border-rose-100 dark:border-rose-900/50',
    amber: 'text-amber-500 bg-amber-50 dark:bg-amber-950/20 border-amber-100 dark:border-amber-900/50',
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-6 transition-card flex items-center justify-between shadow-sm">
      <div>
        <span className="text-sm font-medium text-slate-500 dark:text-slate-400">{title}</span>
        <h3 className="text-3xl font-bold tracking-tight text-slate-800 dark:text-slate-50 mt-1">
          {value}
        </h3>
        {subtext && (
          <p className="text-xs text-slate-400 mt-2">{subtext}</p>
        )}
      </div>

      <div className={`p-4 rounded-xl border ${colorMap[variant]}`}>
        <Icon className="h-6 w-6" />
      </div>
    </div>
  );
}
