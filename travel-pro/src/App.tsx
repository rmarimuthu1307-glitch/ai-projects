import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Polyline, useMap, ZoomControl, LayersControl } from 'react-leaflet';
import { 
  Navigation, Fuel, Search, Clock, IndianRupee, Zap, Target, 
  Leaf, Car, Bike, Train, User, Gauge, Flame, Footprints, Battery, Activity, Mic, Volume2
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

const GRAPHHOPPER_KEY = (import.meta as any).env.VITE_GRAPHHOPPER_KEY || "68b6a18d-8a62-4f11-8255-70339d43516c";

function App() {
  const [source, setSource] = useState("");
  const [destination, setDestination] = useState("");
  const [route, setRoute] = useState<[number, number][]>([]);
  const [mode, setMode] = useState<'car' | 'ev' | 'bike' | 'train' | 'walk'>('car');
  const [efficiency, setEfficiency] = useState<number>(15);
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState({ dist: 0, cost: 0, time: 0, co2: 0, steps: 0, calories: 0, batteryUsed: 0 });

  // VOICE ASSISTANT LOGIC
  const speakStats = () => {
    if (!stats.dist) return;
    
    let message = `Calculating your voyage from ${source} to ${destination}. `;
    message += `The total distance is ${stats.dist.toFixed(1)} kilometers, which will take approximately ${stats.time} minutes. `;
    
    if (mode === 'walk') {
      message += `As a walking trip, you will burn ${stats.calories} calories across ${stats.steps.toLocaleString()} steps. Stay healthy!`;
    } else if (mode === 'ev') {
      message += `Your electric vehicle will consume ${stats.batteryUsed.toFixed(1)} percent of battery, costing roughly ${stats.cost.toFixed(0)} rupees.`;
    } else {
      message += `The estimated travel cost is ${stats.cost.toFixed(0)} rupees.`;
    }

    const speech = new SpeechSynthesisUtterance(message);
    speech.rate = 0.9;
    speech.pitch = 1.1;
    window.speechSynthesis.speak(speech);
  };

  const calculateRoute = async () => {
    if (!source || !destination) return;
    setLoading(true);
    try {
      const fetchLoc = async (q: string) => {
        const res = await fetch(`https://graphhopper.com/api/1/geocode?q=${encodeURIComponent(q)}&key=${GRAPHHOPPER_KEY}&limit=1`);
        const d = await res.json();
        return d.hits?.[0]?.point || null;
      };

      const sPoint = await fetchLoc(source);
      const dPoint = await fetchLoc(destination);

      if (sPoint && dPoint) {
        const vehicleMap = { car: 'car', ev: 'car', bike: 'bike', train: 'car', walk: 'foot' };
        const rUrl = `https://graphhopper.com/api/1/route?point=${sPoint.lat},${sPoint.lng}&point=${dPoint.lat},${dPoint.lng}&vehicle=${vehicleMap[mode]}&key=${GRAPHHOPPER_KEY}&points_encoded=false`;
        const rRes = await fetch(rUrl);
        const rData = await rRes.json();

        if (rData.paths?.length > 0) {
          const path = rData.paths[0];
          const km = path.distance / 1000;
          let travelCost = 0; let carbon = km * 0.12; let batteryDrop = 0;

          if (mode === 'car' || mode === 'bike') travelCost = (km / efficiency) * 103;
          if (mode === 'ev') { travelCost = (km / efficiency) * 8; batteryDrop = (km / (efficiency * 50)) * 100; }
          if (mode === 'train') { travelCost = km * 1.8; carbon = km * 0.03; }

          setRoute(path.points.coordinates.map((c: any) => [c[1], c[0]]));
          setStats({ dist: km, cost: travelCost, time: Math.round(path.time / 60000), co2: carbon, steps: Math.round(km * 1312), calories: Math.round(km * 60), batteryUsed: batteryDrop });
        }
      }
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  const getThemeColor = () => {
    switch(mode) {
      case 'ev': return '#06b6d4';
      case 'walk': return '#22c55e';
      case 'train': return '#a855f7';
      default: return '#3b82f6';
    }
  };

  return (
    <div className="h-screen w-full bg-[#020204] text-white flex overflow-hidden font-sans">
      
      {/* SIDEBAR */}
      <div className="w-[420px] h-full bg-black/40 backdrop-blur-3xl border-r border-white/5 z-[2000] flex flex-col shadow-2xl overflow-y-auto custom-scrollbar">
        <div className="p-8 space-y-8">
          
          {/* LOGO */}
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-gradient-to-br from-cyan-500 to-blue-600 rounded-2xl shadow-[0_0_20px_rgba(6,182,212,0.5)]">
                <Activity size={24} className="text-white animate-pulse" />
              </div>
              <div>
                <h1 className="text-2xl font-black italic tracking-tighter">VOYAGER</h1>
                <p className="text-[10px] font-bold text-cyan-400 tracking-[0.3em]">VOICE INTELLIGENCE</p>
              </div>
            </div>
            {stats.dist > 0 && (
              <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }} onClick={speakStats} className="p-3 bg-cyan-500/10 border border-cyan-500/30 rounded-full text-cyan-400">
                <Mic size={20} />
              </motion.button>
            )}
          </div>

          <div className="space-y-4">
            <input className="w-full bg-white/[0.03] border border-white/10 rounded-2xl py-4 px-5 text-sm focus:border-cyan-500/50 outline-none transition-all" placeholder="DEPARTURE POINT" value={source} onChange={(e) => setSource(e.target.value)} />
            <input className="w-full bg-white/[0.03] border border-white/10 rounded-2xl py-4 px-5 text-sm focus:border-purple-500/50 outline-none transition-all" placeholder="ARRIVAL DESTINATION" value={destination} onChange={(e) => setDestination(e.target.value)} />
          </div>

          {/* MODE SELECTOR */}
          <div className="flex justify-between bg-white/[0.02] p-2 rounded-2xl border border-white/5 shadow-2xl">
            {[
              { id: 'car', icon: Car },
              { id: 'ev', icon: Zap },
              { id: 'bike', icon: Bike },
              { id: 'train', icon: Train },
              { id: 'walk', icon: User }
            ].map((v) => (
              <button key={v.id} onClick={() => { setMode(v.id as any); setEfficiency(v.id === 'ev' ? 5 : 15); }} 
                className={`p-3.5 rounded-xl transition-all ${mode === v.id ? `bg-white text-black shadow-lg` : 'text-gray-500 hover:bg-white/5'}`}>
                <v.icon size={22} />
              </button>
            ))}
          </div>

          {['car', 'ev', 'bike'].includes(mode) && (
            <div className="space-y-4 bg-white/[0.02] p-5 rounded-3xl border border-white/5">
              <div className="flex justify-between items-center">
                <span className="text-[10px] font-black text-gray-500 uppercase tracking-widest">Efficiency Tuner</span>
                <span className="text-xs font-bold text-cyan-400">{efficiency} {mode === 'ev' ? 'KM/U' : 'KM/L'}</span>
              </div>
              <input type="range" min="1" max="100" value={efficiency} onChange={(e) => setEfficiency(parseInt(e.target.value))} className="w-full h-1.5 accent-cyan-500 cursor-pointer" />
            </div>
          )}

          <button onClick={calculateRoute} disabled={loading} className="w-full py-5 bg-white text-black rounded-[24px] font-black text-xs tracking-[0.5em] active:scale-95 transition-all">
            {loading ? "DATA SYNCING..." : "INITIALIZE VOYAGE"}
          </button>

          {/* NEON STATS CARDS */}
          <AnimatePresence>
            {stats.dist > 0 && (
              <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} className="space-y-5">
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-white/[0.03] p-5 rounded-3xl border border-white/10">
                    <p className="text-[10px] font-bold text-gray-500 uppercase">Range</p>
                    <p className="text-2xl font-black">{stats.dist.toFixed(1)}<span className="text-xs text-gray-500">KM</span></p>
                  </div>
                  <div className="bg-white/[0.03] p-5 rounded-3xl border border-white/10">
                    <p className="text-[10px] font-bold text-gray-500 uppercase">Duration</p>
                    <p className="text-2xl font-black">{stats.time}<span className="text-xs text-gray-500">MIN</span></p>
                  </div>
                </div>

                <div className="p-8 rounded-[40px] shadow-2xl relative overflow-hidden" style={{ background: `linear-gradient(135deg, ${getThemeColor()}dd, #000000)` }}>
                  <div className="relative z-10">
                    <p className="text-[10px] font-black uppercase opacity-70 mb-2">Voyage Intelligence</p>
                    <h3 className="text-5xl font-black tracking-tighter">
                      {mode === 'walk' ? stats.steps.toLocaleString() : mode === 'ev' ? `-${stats.batteryUsed.toFixed(1)}%` : `₹${stats.cost.toFixed(0)}`}
                    </h3>
                    <button onClick={speakStats} className="mt-6 px-6 py-2 bg-black/30 backdrop-blur-md rounded-full text-[10px] font-black flex items-center gap-3 border border-white/10 hover:bg-black/50 transition-all">
                      <Volume2 size={14}/> HEAR TRIP BRIEFING
                    </button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* MAP LAYER */}
      <div className="flex-1 relative">
        <MapContainer center={[10.79, 78.7]} zoom={7} className="h-full w-full grayscale-[0.1]" zoomControl={false}>
          <TileLayer url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png" />
          <ZoomControl position="bottomright" />
          <MapController route={route} />
          {route.length > 0 && <Polyline positions={route} color={getThemeColor()} weight={6} opacity={0.8} dashArray="10, 15" />}
        </MapContainer>
      </div>
    </div>
  );
}

function MapController({ route }: { route: [number, number][] }) {
  const map = useMap();
  useEffect(() => { if (route.length > 0) map.fitBounds(L.latLngBounds(route), { padding: [100, 100], duration: 1.5 }); }, [route, map]);
  return null;
}
export default App;