import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { LayoutDashboard, Activity, Utensils, Moon, Heart, MoreHorizontal } from 'lucide-react';
import './BottomNav.css';

const NAV_ITEMS = [
  { path: '/dashboard', icon: LayoutDashboard, label: 'Home' },
  { path: '/activity', icon: Activity, label: 'Activity' },
  { path: '/nutrition', icon: Utensils, label: 'Nutrition' },
  { path: '/sleep', icon: Moon, label: 'Sleep' },
  { path: '/vitals', icon: Heart, label: 'Vitals' },
  { path: '/more', icon: MoreHorizontal, label: 'More' },
];

export default function BottomNav() {
  const location = useLocation();
  const navigate = useNavigate();

  return (
    <nav className="bottom-nav">
      <div className="bottom-nav__track" />
      <div className="bottom-nav__items">
        {NAV_ITEMS.map(({ path, icon: Icon, label }) => {
          const active = location.pathname === path;
          return (
            <button
              key={path}
              className={`bottom-nav__item ${active ? 'active' : ''}`}
              onClick={() => navigate(path)}
              aria-label={label}
            >
              <div className="bottom-nav__icon-wrap">
                {active && <div className="bottom-nav__active-ring" />}
                <Icon size={22} strokeWidth={active ? 2.5 : 1.8} />
              </div>
              <span className="bottom-nav__label">{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
