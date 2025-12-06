import React, { useState } from 'react';
import { ScheduleEvent, EventType, DayOfWeek } from '../types';
import { parseScheduleWithAI, fetchPrayerTimesWithAI } from '../services/geminiService';
import { Trash2, Plus, Sparkles, Loader2, Save, Moon, MapPin, Search } from 'lucide-react';

interface ScheduleEditorProps {
  events: ScheduleEvent[];
  setEvents: React.Dispatch<React.SetStateAction<ScheduleEvent[]>>;
}

export const ScheduleEditor: React.FC<ScheduleEditorProps> = ({ events, setEvents }) => {
  const [activeTab, setActiveTab] = useState<'manual' | 'ai' | 'prayers'>('manual');
  const [loading, setLoading] = useState(false);
  const [aiInput, setAiInput] = useState('');
  
  // Prayer Tab State
  const [location, setLocation] = useState('');
  
  // Manual Form State
  const [name, setName] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [type, setType] = useState<EventType>(EventType.CLASS);
  const [selectedDays, setSelectedDays] = useState<DayOfWeek[]>([]);

  const toggleDay = (day: DayOfWeek) => {
    setSelectedDays(prev => 
      prev.includes(day) ? prev.filter(d => d !== day) : [...prev, day]
    );
  };

  const handleManualAdd = () => {
    if (!name || !startTime || !endTime || selectedDays.length === 0) return;

    const newEvent: ScheduleEvent = {
      id: Math.random().toString(36).substr(2, 9),
      name,
      startTime,
      endTime,
      type,
      days: selectedDays
    };

    setEvents(prev => [...prev, newEvent]);
    // Reset form
    setName('');
    setStartTime('');
    setEndTime('');
    setSelectedDays([]);
  };

  const handleDelete = (id: string) => {
    setEvents(prev => prev.filter(e => e.id !== id));
  };

  const handleAiGenerate = async () => {
    if (!aiInput.trim()) return;
    setLoading(true);
    try {
      const parsedEvents = await parseScheduleWithAI(aiInput);
      setEvents(prev => [...prev, ...parsedEvents]);
      setAiInput('');
      setActiveTab('manual'); 
    } catch (e) {
      alert("Failed to generate schedule. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleFetchPrayers = async () => {
    if (!location.trim()) return;
    setLoading(true);
    try {
      const prayerEvents = await fetchPrayerTimesWithAI(location);
      // Filter out existing prayer events to avoid duplicates if user clicks twice rapidly, 
      // or optionally just append. Let's just append for now, but remove events with exact same name/start time if needed.
      setEvents(prev => [...prev, ...prayerEvents]);
      setActiveTab('manual');
    } catch (e) {
      alert("Could not fetch prayer times. Please ensure the location is correct.");
    } finally {
      setLoading(false);
    }
  };

  const handleLocateMe = () => {
    if (!navigator.geolocation) {
      alert("Geolocation is not supported by your browser");
      return;
    }
    setLoading(true);
    navigator.geolocation.getCurrentPosition(async (position) => {
      // We don't need to reverse geocode strictly; we can pass lat/long to the AI context, 
      // but "City, Country" is better for the search tool usually. 
      // However, for simplicity here, we'll let the user type, or try to reverse geocode via a simple fetch if we were doing it manually.
      // Since we rely on AI, let's just use the coordinates string as the "Location" for the AI prompt which is smart enough.
      const locStr = `${position.coords.latitude}, ${position.coords.longitude}`;
      
      // Better UX: Try to fill the input so the user sees it
      try {
         // Using a simple reverse geocode via AI prompt effectively by passing coords? 
         // Let's just pass coordinates to the fetch function directly if input is empty?
         // No, let's just set the input to "My Location" effectively or coords.
         setLocation(`${position.coords.latitude.toFixed(4)}, ${position.coords.longitude.toFixed(4)}`);
      } catch (e) {
        // ignore
      }
      setLoading(false);
    }, (err) => {
      console.error(err);
      alert("Unable to retrieve location.");
      setLoading(false);
    });
  };

  const daysLabels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  return (
    <div className="flex flex-col h-full space-y-6">
      <div className="flex bg-surface rounded-lg p-1 border border-white/5 overflow-x-auto no-scrollbar">
        <button 
          onClick={() => setActiveTab('manual')}
          className={`flex-1 py-2 px-3 text-sm font-medium rounded-md transition-all whitespace-nowrap ${
            activeTab === 'manual' ? 'bg-primary text-white shadow' : 'text-gray-400 hover:text-white'
          }`}
        >
          Manage
        </button>
        <button 
          onClick={() => setActiveTab('ai')}
          className={`flex-1 py-2 px-3 text-sm font-medium rounded-md transition-all flex items-center justify-center gap-2 whitespace-nowrap ${
            activeTab === 'ai' ? 'bg-purple-600 text-white shadow' : 'text-gray-400 hover:text-white'
          }`}
        >
          <Sparkles className="w-3 h-3" /> AI Add
        </button>
        <button 
          onClick={() => setActiveTab('prayers')}
          className={`flex-1 py-2 px-3 text-sm font-medium rounded-md transition-all flex items-center justify-center gap-2 whitespace-nowrap ${
            activeTab === 'prayers' ? 'bg-emerald-600 text-white shadow' : 'text-gray-400 hover:text-white'
          }`}
        >
          <Moon className="w-3 h-3" /> Prayers
        </button>
      </div>

      {activeTab === 'manual' && (
        <div className="space-y-6 overflow-y-auto no-scrollbar pb-20">
          {/* Add New Event Form */}
          <div className="bg-surface p-5 rounded-2xl border border-white/5 space-y-4">
            <h3 className="text-white font-semibold flex items-center gap-2">
              <Plus className="w-5 h-5 text-secondary" /> Add Event
            </h3>
            
            <input 
              type="text" 
              placeholder="Event Name (e.g., Math Class)" 
              value={name}
              onChange={e => setName(e.target.value)}
              className="w-full bg-dark border border-white/10 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-primary transition-colors"
            />
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-xs text-gray-500 mb-1 block">Start Time</label>
                <input 
                  type="time" 
                  value={startTime}
                  onChange={e => setStartTime(e.target.value)}
                  className="w-full bg-dark border border-white/10 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-primary"
                />
              </div>
              <div>
                <label className="text-xs text-gray-500 mb-1 block">End Time</label>
                <input 
                  type="time" 
                  value={endTime}
                  onChange={e => setEndTime(e.target.value)}
                  className="w-full bg-dark border border-white/10 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-primary"
                />
              </div>
            </div>

            <div className="flex gap-2 bg-dark p-1 rounded-lg">
              {[EventType.CLASS, EventType.PRAYER, EventType.OTHER].map(t => (
                <button
                  key={t}
                  onClick={() => setType(t)}
                  className={`flex-1 py-1.5 text-xs font-medium rounded uppercase ${
                    type === t ? 'bg-white/10 text-white' : 'text-gray-500 hover:text-gray-300'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>

            <div>
              <label className="text-xs text-gray-500 mb-2 block">Repeats On</label>
              <div className="flex justify-between gap-1">
                {daysLabels.map((label, idx) => (
                  <button
                    key={idx}
                    onClick={() => toggleDay(idx as DayOfWeek)}
                    className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-medium transition-all ${
                      selectedDays.includes(idx as DayOfWeek)
                        ? 'bg-primary text-white'
                        : 'bg-dark text-gray-500 border border-white/10 hover:border-white/30'
                    }`}
                  >
                    {label.charAt(0)}
                  </button>
                ))}
              </div>
            </div>

            <button 
              onClick={handleManualAdd}
              disabled={!name || !startTime || !endTime || selectedDays.length === 0}
              className="w-full bg-secondary hover:bg-teal-600 text-white font-semibold py-3 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Add to Schedule
            </button>
          </div>

          {/* Existing Events List */}
          <div className="space-y-3">
             <h3 className="text-gray-400 text-sm uppercase tracking-wider font-semibold">All Events</h3>
             {events.length === 0 && <p className="text-gray-600 italic">No events saved yet.</p>}
             {events.map(event => (
               <div key={event.id} className="bg-surface p-4 rounded-xl border border-white/5 flex justify-between items-center group">
                 <div>
                   <h4 className="text-white font-medium">{event.name}</h4>
                   <p className="text-sm text-gray-400">
                     {event.startTime} - {event.endTime} 
                     <span className="mx-2">•</span> 
                     <span className="text-xs uppercase bg-white/5 px-1.5 py-0.5 rounded text-gray-500">{event.type}</span>
                   </p>
                   <div className="flex gap-1 mt-1">
                      {event.days.map(d => (
                        <span key={d} className="text-[10px] text-gray-500 bg-dark px-1 rounded">{daysLabels[d]}</span>
                      ))}
                   </div>
                 </div>
                 <button 
                    onClick={() => handleDelete(event.id)}
                    className="text-gray-600 hover:text-red-400 p-2 transition-colors opacity-0 group-hover:opacity-100"
                 >
                   <Trash2 className="w-5 h-5" />
                 </button>
               </div>
             ))}
          </div>
        </div>
      )}

      {activeTab === 'ai' && (
        <div className="flex flex-col h-full bg-surface rounded-2xl p-6 border border-white/5">
          <div className="flex items-center gap-3 mb-4 text-purple-300">
            <Sparkles className="w-6 h-6" />
            <h3 className="text-lg font-semibold text-white">AI Schedule Parser</h3>
          </div>
          
          <p className="text-gray-400 text-sm mb-6 leading-relaxed">
            Paste your class schedule, syllabus snippet, or prayer times below. 
            The AI will intelligently extract the event names, times, and repeating days.
          </p>
          
          <textarea
            value={aiInput}
            onChange={(e) => setAiInput(e.target.value)}
            placeholder="Example: I have Math on Mondays and Wednesdays from 9:00 to 10:30..."
            className="flex-1 bg-dark border border-white/10 rounded-xl p-4 text-white placeholder-gray-600 focus:outline-none focus:border-purple-500 resize-none mb-4 text-sm leading-relaxed"
          />

          <button
            onClick={handleAiGenerate}
            disabled={loading || !aiInput.trim()}
            className="w-full bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-bold py-4 rounded-xl flex items-center justify-center gap-2 transition-all disabled:opacity-50 shadow-lg shadow-purple-900/20"
          >
            {loading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" /> Processing...
              </>
            ) : (
              <>
                <Sparkles className="w-5 h-5" /> Generate Schedule
              </>
            )}
          </button>
        </div>
      )}

      {activeTab === 'prayers' && (
        <div className="flex flex-col h-full bg-surface rounded-2xl p-6 border border-white/5">
            <div className="flex items-center gap-3 mb-4 text-emerald-300">
                <Moon className="w-6 h-6" />
                <h3 className="text-lg font-semibold text-white">Auto Prayer Times</h3>
            </div>
            
            <p className="text-gray-400 text-sm mb-6 leading-relaxed">
                Enter your location or use GPS to automatically find prayer times (Fajr, Dhuhr, Asr, Maghrib, Isha) for today via Google Search and add them to your schedule.
            </p>

            <div className="space-y-4 mb-auto">
                <div>
                    <label className="text-xs text-gray-500 mb-2 block">Location (City, Country)</label>
                    <div className="flex gap-2">
                        <div className="relative flex-1">
                            <MapPin className="absolute left-3 top-3 w-5 h-5 text-gray-500" />
                            <input 
                                type="text" 
                                value={location}
                                onChange={(e) => setLocation(e.target.value)}
                                placeholder="e.g. London, UK"
                                className="w-full bg-dark border border-white/10 rounded-xl pl-10 pr-4 py-3 text-white placeholder-gray-600 focus:outline-none focus:border-emerald-500"
                            />
                        </div>
                        <button 
                            onClick={handleLocateMe}
                            disabled={loading}
                            className="bg-dark border border-white/10 text-emerald-400 p-3 rounded-xl hover:bg-white/5 transition-colors"
                            title="Use my location"
                        >
                            <MapPin className="w-5 h-5" />
                        </button>
                    </div>
                </div>
            </div>

            <button
                onClick={handleFetchPrayers}
                disabled={loading || !location.trim()}
                className="w-full bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-bold py-4 rounded-xl flex items-center justify-center gap-2 transition-all disabled:opacity-50 shadow-lg shadow-emerald-900/20 mt-6"
            >
                {loading ? (
                <>
                    <Loader2 className="w-5 h-5 animate-spin" /> Fetching from Google...
                </>
                ) : (
                <>
                    <Search className="w-5 h-5" /> Fetch & Add Times
                </>
                )}
            </button>
        </div>
      )}
    </div>
  );
};
