import React, { useEffect, useState } from 'react';
import { ScheduleEvent, TimeStatus, EventType } from '../types';
import { Bell, BellOff, Clock, Calendar, CheckCircle } from 'lucide-react';

interface DashboardProps {
  events: ScheduleEvent[];
  status: TimeStatus;
}

export const Dashboard: React.FC<DashboardProps> = ({ events, status }) => {
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const isSilent = status.isSilent;

  return (
    <div className="flex flex-col h-full space-y-6">
      {/* Status Card */}
      <div 
        className={`relative overflow-hidden rounded-3xl p-8 transition-all duration-500 shadow-2xl ${
          isSilent 
            ? 'bg-gradient-to-br from-red-500/20 to-orange-600/20 border border-red-500/30' 
            : 'bg-gradient-to-br from-secondary/20 to-emerald-600/20 border border-secondary/30'
        }`}
      >
        <div className="relative z-10 flex flex-col items-center justify-center text-center space-y-4">
          <div className={`p-4 rounded-full ${isSilent ? 'bg-red-500/20' : 'bg-secondary/20'}`}>
            {isSilent ? (
              <BellOff className={`w-12 h-12 ${isSilent ? 'text-red-400' : 'text-secondary'}`} />
            ) : (
              <Bell className="w-12 h-12 text-emerald-400" />
            )}
          </div>
          
          <div>
            <h2 className="text-sm uppercase tracking-widest text-gray-400 font-semibold mb-1">Current Status</h2>
            <h1 className={`text-3xl font-bold ${isSilent ? 'text-red-100' : 'text-emerald-100'}`}>
              {isSilent ? 'SILENT MODE' : 'NORMAL MODE'}
            </h1>
          </div>

          <div className="text-4xl font-mono font-light text-white opacity-90">
            {formatTime(currentTime)}
          </div>

          {status.currentEvent && (
            <div className="px-4 py-2 bg-black/30 rounded-lg backdrop-blur-sm border border-white/10">
              <span className="text-gray-300 text-sm">Happening now: </span>
              <span className="font-semibold text-white">{status.currentEvent.name}</span>
            </div>
          )}
        </div>
        
        {/* Animated Background Blob */}
        <div className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 rounded-full blur-3xl opacity-20 pointer-events-none transition-colors duration-1000 ${
            isSilent ? 'bg-red-600' : 'bg-emerald-600'
        }`} />
      </div>

      {/* Up Next */}
      <div className="bg-surface rounded-2xl p-6 border border-white/5 shadow-lg">
        <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
          <Clock className="w-5 h-5 text-primary" /> Up Next
        </h3>
        {status.nextEvent ? (
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xl font-medium text-white">{status.nextEvent.name}</p>
              <div className="flex items-center gap-2 text-gray-400 text-sm mt-1">
                <span className={`px-2 py-0.5 rounded text-xs font-bold ${
                  status.nextEvent.type === EventType.CLASS ? 'bg-blue-500/20 text-blue-300' :
                  status.nextEvent.type === EventType.PRAYER ? 'bg-purple-500/20 text-purple-300' :
                  'bg-gray-500/20 text-gray-300'
                }`}>
                  {status.nextEvent.type}
                </span>
                <span>{status.nextEvent.startTime} - {status.nextEvent.endTime}</span>
              </div>
            </div>
            <div className="text-right">
              <span className="text-xs text-gray-500 uppercase">Starts in</span>
              <p className="text-2xl font-mono text-primary">{status.timeToNext}</p>
            </div>
          </div>
        ) : (
          <p className="text-gray-500 italic">No more events for today.</p>
        )}
      </div>

      {/* Today's Timeline Preview */}
      <div className="flex-1 bg-surface rounded-2xl p-6 border border-white/5 shadow-lg overflow-hidden flex flex-col">
        <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
          <Calendar className="w-5 h-5 text-purple-400" /> Today's Schedule
        </h3>
        <div className="flex-1 overflow-y-auto no-scrollbar space-y-3">
          {events.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-32 text-gray-500">
               <p>No events scheduled for today.</p>
            </div>
          ) : (
            events.map((event) => {
               const isPast = event.endTime < currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
               return (
                <div key={event.id} className={`flex items-center gap-4 p-3 rounded-xl transition-colors ${
                  status.currentEvent?.id === event.id ? 'bg-white/10 border-l-4 border-primary' : 
                  isPast ? 'opacity-50' : 'bg-white/5'
                }`}>
                  <div className="w-16 text-center">
                    <span className="text-sm font-bold text-white block">{event.startTime}</span>
                    <span className="text-xs text-gray-400">{event.endTime}</span>
                  </div>
                  <div className="flex-1">
                    <p className={`font-medium ${status.currentEvent?.id === event.id ? 'text-primary' : 'text-white'}`}>
                      {event.name}
                    </p>
                    <p className="text-xs text-gray-400 lowercase capitalize">{event.type}</p>
                  </div>
                  {isPast && <CheckCircle className="w-4 h-4 text-emerald-500" />}
                </div>
               );
            })
          )}
        </div>
      </div>
    </div>
  );
};
