import React, { useState, useEffect } from 'react';
import { LayoutDashboard, CalendarClock, Settings } from 'lucide-react';
import { Dashboard } from './components/Dashboard';
import { ScheduleEditor } from './components/ScheduleEditor';
import { ScheduleEvent, TimeStatus, DayOfWeek } from './types';

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'editor'>('dashboard');
  
  // Persist events in localStorage
  const [events, setEvents] = useState<ScheduleEvent[]>(() => {
    const saved = localStorage.getItem('silent-sync-events');
    return saved ? JSON.parse(saved) : [];
  });

  const [status, setStatus] = useState<TimeStatus>({
    isSilent: false,
    currentEvent: null,
    nextEvent: null,
    timeToNext: '--:--'
  });

  useEffect(() => {
    localStorage.setItem('silent-sync-events', JSON.stringify(events));
  }, [events]);

  // Main Logic Loop
  useEffect(() => {
    const checkStatus = () => {
      const now = new Date();
      const currentDay = now.getDay() as DayOfWeek;
      const currentTimeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });

      // Filter events for today
      const todayEvents = events.filter(e => e.days.includes(currentDay));

      // Find current active event
      const current = todayEvents.find(e => 
        currentTimeStr >= e.startTime && currentTimeStr < e.endTime
      ) || null;

      // Find next event
      // 1. Sort today's remaining events
      const remainingToday = todayEvents
        .filter(e => e.startTime > currentTimeStr)
        .sort((a, b) => a.startTime.localeCompare(b.startTime));

      const next = remainingToday.length > 0 ? remainingToday[0] : null;

      // Calculate time to next
      let timeToNext = '--:--';
      if (next) {
        const [nextH, nextM] = next.startTime.split(':').map(Number);
        const eventDate = new Date();
        eventDate.setHours(nextH, nextM, 0);
        const diffMs = eventDate.getTime() - now.getTime();
        if (diffMs > 0) {
            const diffHrs = Math.floor(diffMs / 3600000);
            const diffMins = Math.floor((diffMs % 3600000) / 60000);
            timeToNext = `${diffHrs}h ${diffMins}m`;
        }
      }

      setStatus({
        isSilent: !!current,
        currentEvent: current,
        nextEvent: next,
        timeToNext
      });
    };

    const interval = setInterval(checkStatus, 1000); // Check every second
    checkStatus(); // Initial check

    return () => clearInterval(interval);
  }, [events]);

  return (
    <div className="min-h-screen bg-dark text-slate-200 font-sans selection:bg-primary selection:text-white">
      {/* Mobile-first Layout Container */}
      <div className="max-w-md mx-auto min-h-screen flex flex-col relative bg-dark shadow-2xl overflow-hidden">
        
        {/* Header */}
        <header className="px-6 py-5 flex items-center justify-between bg-dark/80 backdrop-blur-lg sticky top-0 z-50 border-b border-white/5">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-primary to-secondary flex items-center justify-center shadow-lg shadow-primary/20">
              <span className="text-white font-bold text-lg">S</span>
            </div>
            <h1 className="text-xl font-bold text-white tracking-tight">Silent Sync</h1>
          </div>
          <button className="p-2 text-gray-400 hover:text-white transition-colors">
            <Settings className="w-5 h-5" />
          </button>
        </header>

        {/* Content Area */}
        <main className="flex-1 p-6 overflow-hidden">
          {activeTab === 'dashboard' ? (
            <Dashboard events={events.filter(e => e.days.includes(new Date().getDay()))} status={status} />
          ) : (
            <ScheduleEditor events={events} setEvents={setEvents} />
          )}
        </main>

        {/* Bottom Navigation */}
        <nav className="px-6 py-4 bg-surface/90 backdrop-blur-xl border-t border-white/5 pb-8 safe-area-pb">
          <div className="flex items-center justify-around bg-dark/50 rounded-2xl p-1.5 border border-white/5">
            <button
              onClick={() => setActiveTab('dashboard')}
              className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl transition-all duration-300 ${
                activeTab === 'dashboard' 
                  ? 'bg-primary text-white shadow-lg shadow-primary/25' 
                  : 'text-gray-500 hover:text-gray-300'
              }`}
            >
              <LayoutDashboard className="w-5 h-5" />
              <span className="text-sm font-medium">Overview</span>
            </button>
            <button
              onClick={() => setActiveTab('editor')}
              className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl transition-all duration-300 ${
                activeTab === 'editor' 
                  ? 'bg-primary text-white shadow-lg shadow-primary/25' 
                  : 'text-gray-500 hover:text-gray-300'
              }`}
            >
              <CalendarClock className="w-5 h-5" />
              <span className="text-sm font-medium">Schedule</span>
            </button>
          </div>
        </nav>

        {/* Global Floating Notification if Silent Mode is Active (Bottom Toast) */}
        {status.isSilent && activeTab !== 'dashboard' && (
            <div className="absolute bottom-24 left-6 right-6 bg-red-500/90 backdrop-blur text-white px-4 py-3 rounded-xl shadow-xl flex items-center justify-between animate-bounce-slight z-50">
                <span className="text-sm font-semibold">Silent Mode Active</span>
                <span className="text-xs bg-black/20 px-2 py-1 rounded">{status.currentEvent?.endTime}</span>
            </div>
        )}

      </div>
    </div>
  );
};

export default App;
