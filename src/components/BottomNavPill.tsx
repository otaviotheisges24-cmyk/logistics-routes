import {
  ClipboardList,
  ArrowLeftRight,
  Route,
  Truck,
  Users,
  FileBarChart2,
} from 'lucide-react';
import type { AppTab } from './LeftSidebar';

interface BottomNavPillProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  exchangesCount: number;
  canAccessRoutes: boolean;
  canAccessDrivers: boolean;
  canAccessUsers: boolean;
  isAdmin: boolean;
}

interface PillItem {
  id: AppTab;
  label: string;
  icon: typeof ClipboardList;
  activeClass: string;
  badge?: number;
}

export function BottomNavPill({
  activeTab,
  onSelectTab,
  exchangesCount,
  canAccessRoutes,
  canAccessDrivers,
  canAccessUsers,
  isAdmin,
}: BottomNavPillProps) {
  const items: PillItem[] = [
    {
      id: 'clients',
      label: isAdmin ? 'Cadastros' : 'Clientes',
      icon: ClipboardList,
      activeClass:
        'bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-lg shadow-blue-600/35 ring-1 ring-white/25',
    },
    {
      id: 'exchanges',
      label: 'Trocas',
      icon: ArrowLeftRight,
      activeClass:
        'bg-gradient-to-br from-orange-500 to-amber-600 text-white shadow-lg shadow-orange-600/35 ring-1 ring-white/25',
      badge: exchangesCount,
    },
  ];

  if (canAccessRoutes) {
    items.push({
      id: 'routes',
      label: 'Rotas',
      icon: Route,
      activeClass:
        'bg-gradient-to-br from-indigo-500 to-blue-600 text-white shadow-lg shadow-indigo-600/35 ring-1 ring-white/25',
    });
  }

  if (canAccessDrivers) {
    items.push({
      id: 'drivers',
      label: 'Motoristas',
      icon: Truck,
      activeClass:
        'bg-gradient-to-br from-sky-500 to-cyan-600 text-white shadow-lg shadow-sky-600/35 ring-1 ring-white/25',
    });
  }

  if (canAccessUsers) {
    items.push({
      id: 'users',
      label: 'Usuários',
      icon: Users,
      activeClass:
        'bg-gradient-to-br from-violet-500 to-indigo-600 text-white shadow-lg shadow-violet-600/35 ring-1 ring-white/25',
    });
  }

  if (isAdmin) {
    items.push({
      id: 'reports',
      label: 'Relatórios',
      icon: FileBarChart2,
      activeClass:
        'bg-gradient-to-br from-cyan-500 to-blue-600 text-white shadow-lg shadow-cyan-600/35 ring-1 ring-white/25',
    });
  }

  return (
    <nav
      aria-label="Navegação rápida"
      className="lg:hidden fixed left-1/2 -translate-x-1/2 bottom-[max(1rem,env(safe-area-inset-bottom))] z-40 max-w-[calc(100vw-1.5rem)]"
    >
      <div className="glass-pill rounded-full p-1.5 flex items-center gap-1">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              title={item.label}
              aria-label={item.label}
              aria-current={isActive ? 'page' : undefined}
              className={`relative w-11 h-11 sm:w-12 sm:h-12 rounded-full flex items-center justify-center transition-all duration-200 active:scale-90 cursor-pointer shrink-0 ${
                isActive
                  ? item.activeClass
                  : 'text-slate-400 hover:text-white hover:bg-white/10'
              }`}
            >
              <Icon className="w-5 h-5" />
              {item.badge !== undefined && item.badge > 0 && (
                <span
                  className={`absolute -top-0.5 -right-0.5 min-w-4 h-4 px-1 rounded-full text-[10px] font-bold flex items-center justify-center leading-none ${
                    isActive
                      ? 'bg-white text-orange-600 shadow-sm'
                      : 'bg-orange-500 text-white ring-2 ring-[#0a1223]'
                  }`}
                >
                  {item.badge > 99 ? '99+' : item.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
