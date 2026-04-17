import React, { useState, useEffect, useCallback } from 'react';
import { MapContainer, TileLayer, Marker, Polyline, useMap, ZoomControl } from 'react-leaflet';
import { Navigation, Fuel, Search, Clock, IndianRupee, Zap, Target, Volume2, CloudSun, AlertCircle, Leaf } from 'lucide-react';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

// Leaflet Glowing Neon Marker Icon Fix
let DefaultIcon = L.divIcon({
  html: '<div className="h-6 w-6 bg-cyan-400 rounded-full border-4 border-black shadow-[0_0_20px_#06b6d4]"></div>',
  iconSize: [24, 24],
  iconAnchor: [12, 12]
});
L.Marker.prototype.options.icon = DefaultIcon;

const GRAPHHOPPER_KEY = (import.meta as any).env.VITE_GRAPHHOPPER_KEY || "";
const WEATHER_KEY = (import.meta as any).env.VITE_OPENWEATHER_KEY || "";

function App() {
  const [source, setSource] = useState("");
  const [destination, setDestination] = useState("");
  const [route, setRoute] = useState<[number, number][]>([]);
  const [stats, setStats] = useState({ dist: 0, fuel: 0, cost: 0, time: 0, weather: "N/A", temp: 0, co2: 0 });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const speak = useCallback((text: string) => {
    window.speechSynthesis.cancel(); // Cancel any current speech
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-IN';
    utterance.rate = 1.2; // Fast and unique rate
    utterance.pitch = 0.9; // Unique lower pitch for advanced AI feel
    window.speechSynthesis.speak(utterance);
  }, []);

  const getWeatherData = async (lat: number, lon: number) => {
    try {
      const res = await fetch(`https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&units=metric&appid=${WEATHER_KEY}`);
      const data = await res.json();
      return { desc: data.weather[0].main, temp: data.main.temp };
    } catch { return { desc: "Clear", temp: 30 }; }
  };

  const fetchLocation = async (query: string) => {
    try {
      const res = await fetch(`https://graphhopper.com/api/1/geocode?q=${encodeURIComponent(query)}&key=${GRAPHHOPPER_KEY}&limit=1`);
      const data = await res.json();
      if (data.hits && data.hits.length > 0) return data.hits[0].point;
      return null;
    } catch { return null; }
  };

  const calculateRoute = async () => {
    if (!source || !destination) return;
    setLoading(true);
    setError("");
    setRoute([]);

    try {
      const sPoint = await fetchLocation(source);
      const dPoint = await fetchLocation(destination);

      if (sPoint && dPoint) {
        const rUrl = `https://graphhopper.com/api/1/route?point=${sPoint.lat},${sPoint.lng}&point=${dPoint.lat},${dPoint.lng}&vehicle=car&key=${GRAPHHOPPER_KEY}&points_encoded=false`;
        const rRes = await fetch(rUrl);
        const rData = await rRes.json();

        if (rData.paths && rData.paths.length > 0) {
          const path = rData.paths[0];
          const km = path.distance / 1000;
          const weather = await getWeatherData(dPoint.lat, dPoint.lng);

          setRoute(path.points.coordinates.map((c: any) => [c[1], c[0]]));
          setStats({
            dist: km,
            fuel: km / 16,
            cost: (km / 16) * 105, // Updated Price
            time: Math.round(path.time / 60000),
            weather: weather.desc,
            temp: weather.temp,
            co2: km * 0.12
          });

          speak(`Voyager System Activated. Total travel span is ${km.toFixed(1)} kilometers.`);
        } else { setError("Route calculation failed."); }
      } else { setError("Locations not identified."); }
    } catch { setError("Critical system error. Check API access."); }
    finally { setLoading(false); }
  };

  return (
    <div className="h-screen flex flex-col bg-[#05050a] text-white font-sans overflow-hidden">
      {/* Dynamic Header */}
      <header className="p-4 bg-[#0a0a14]/60 backdrop-blur-md border-b border-cyan-500/20 flex justify-between items-center z-[1000]">
        <div className="flex items-center gap-3">
          <div className="bg-gradient-to-tr from-cyan-600 to-blue-600 p-2 rounded-xl shadow-[0_0_15px_#06b6d4]">
            <Navigation size={22} className="text-black" />
          </div>
          <h1 className="text-xl font-black uppercase tracking-tight italic">Cyber <span className="text-cyan-400">Voyager</span> AI</h1>
        </div>
        <div className="flex gap-4 items-center opacity-70">
          <div className="flex items-center gap-1 text-[10px] font-bold text-cyan-400 uppercase tracking-widest"><MapIcon size={14} className="text-cyan-400 animate-pulse"/> COORDINATE SYNC</div>
          <div className="h-4 w-[1px] bg-white/20"></div>
          <div className="flex items-center gap-1 text-[10px] font-bold text-blue-400 uppercase tracking-widest"><Volume2 size={14}/> VOICE ACTIVE</div>
        </div>
      </header>

      <div className="flex-1 flex flex-col md:flex-row overflow-hidden relative">
        {/* Galaxy Dark Map Layer */}
        <div className="flex-1 relative bg-[#020202]">
          <MapContainer center={[10.79, 78.7]} zoom={7} className="h-full w-full grayscale-[0.2] contrast-[1.1]" zoomControl={false}>
            <TileLayer url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png" />
            <ZoomControl position="bottomright" />
            {route.length > 0 && (
              <>
                {/* Glowing Polyline */}
                <Polyline positions={route} color="#06b6d4" weight={5} opacity={1} lineJoin="round" />
                <Marker position={route[0]} />
                <Marker position={route[route.length - 1]} />
                <MapFocus coords={route[0]} />
              </>
            )}
          </MapContainer>
        </div>

        {/* Dynamic Sidebar UI */}
        <div className="w-full md:w-[410px] bg-[#0a0a14] p-6 flex flex-col gap-6 z-[1000] border-l border-cyan-500/20 overflow-y-auto">
          <div className="space-y-4">
            <div className={`relative bg-black rounded-2xl border transition-all ${source ? 'border-cyan-500/50 shadow-[0_0_15px_#06b6d440]' : 'border-white/5'}`}>
              <div className="absolute inset-y-0 left-4 flex items-center text-cyan-400 animate-pulse"><Target size={18}/></div>
              <input className="bg-transparent w-full py-4 pl-12 pr-4 outline-none text-sm font-bold placeholder:text-gray-600" placeholder="Source Point" value={source} onChange={(e) => setSource(e.target.value)} />
            </div>
            
            <div className={`relative bg-black rounded-2xl border transition-all ${destination ? 'border-blue-500/50 shadow-[0_0_15px_#2563eb40]' : 'border-white/5'}`}>
              <div className="absolute inset-y-0 left-4 flex items-center text-blue-500 animate-pulse"><Search size={18}/></div>
              <input className="bg-transparent w-full py-4 pl-12 pr-4 outline-none text-sm font-bold placeholder:text-gray-600" placeholder="Destination Point" value={destination} onChange={(e) => setDestination(e.target.value)} />
            </div>

            <button onClick={calculateRoute} disabled={loading} className="w-full py-4 bg-gradient-to-tr from-cyan-600 to-blue-600 rounded-2xl font-black text-xs tracking-widest hover:from-cyan-500 hover:to-blue-500 active:scale-[0.98] transition-all shadow-lg shadow-blue-500/20 flex items-center justify-center gap-2">
              {loading ? <Zap size={18} className="animate-spin" /> : "ENGAGE AI VOYAGE"}
            </button>
          </div>

          {error && <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-2xl text-red-400 text-xs flex items-center gap-2 animate-pulse font-bold tracking-tight"><AlertCircle size={16}/> {error}</div>}

          {stats.dist > 0 && (
            <div className="space-y-4 animate-in fade-in slide-in-from-bottom-5 duration-700">
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-black/60 p-4 rounded-2xl border border-cyan-500/10 text-center backdrop-blur-sm">
                  <span className="text-[10px] text-gray-600 font-bold uppercase tracking-widest mb-1 block">Weather</span>
                  <p className="text-lg font-black tracking-tighter text-cyan-100">{stats.temp.toFixed(0)}°C <span className="text-[10px] font-normal text-cyan-400">/ {stats.weather}</span></p>
                </div>
                <div className="bg-black/60 p-4 rounded-2xl border border-blue-500/10 text-center backdrop-blur-sm">
                  <span className="text-[10px] text-gray-600 font-bold uppercase tracking-widest mb-1 block">Travel Duration</span>
                  <p className="text-lg font-black tracking-tighter text-blue-100">{stats.time} <span className="text-[10px] font-normal text-blue-400">MINS</span></p>
                </div>
              </div>

              <div className="relative p-6 bg-gradient-to-br from-[#06b6d4] to-[#2563eb] rounded-[32px] overflow-hidden shadow-2xl">
                {/* Background Pattern */}
                <div className="absolute inset-0 opacity-10" style={{backgroundImage: 'linear-gradient(45deg, #000 25%, transparent 25%), linear-gradient(-45deg, #000 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #000 75%), linear-gradient(-45deg, transparent 75%, #000 75%)', backgroundSize:'10px 10px', backgroundPosition:'0 0, 0 5px, 5px 5px, 5px 0px'}}></div>
                
                <div className="relative z-10 flex justify-between items-start mb-6">
                  <div>
                    <span className="text-[10px] font-black text-black/60 uppercase tracking-widest">Total Fuel Budget</span>
                    <h2 className="text-4xl font-black text-black flex items-center tracking-tighter"><IndianRupee size={28} className="text-black/60"/>{stats.cost.toFixed(0)}</h2>
                  </div>
                  <div className="bg-black/20 p-3 rounded-2xl"><Fuel size={24} className="text-black"/></div>
                </div>
                <div className="flex justify-between border-t border-black/10 pt-4 text-black">
                   <div><span className="text-[10px] font-bold text-black/60 uppercase">Travel Distance</span><p className="font-black italic">{stats.dist.toFixed(1)} <span className="text-xs font-normal">KM</span></p></div>
                   <div className="text-right"><span className="text-[10px] font-bold text-black/60 uppercase">Required Fuel</span><p className="font-black italic">{stats.fuel.toFixed(2)} <span className="text-xs font-normal">L</span></p></div>
                </div>
              </div>

              <div className="bg-green-500/5 p-4 rounded-2xl border border-green-500/20 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Leaf className="text-green-500" size={16}/>
                  <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">ECO ANALYSIS</span>
                </div>
                <span className="text-sm font-black text-green-400 shadow-[0_0_10px_#22c55e60]">{stats.co2.toFixed(1)} kg CO₂</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function MapFocus({ coords }: { coords: any }) {
  const map = useMap();
  useEffect(() => { if (coords) map.flyTo(coords, 10, { duration: 1.5 }); }, [coords]);
  return null;
}

function MapIcon({size, className}: {size?: number, className?: string}) {
    return <svg xmlns="http://www.w3.org/2000/svg" width={size || 24} height={size || 24} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21"/><line x1="9" y1="3" x2="9" y2="18"/><line x1="15" y1="6" x2="15" y2="21"/></svg>;
}

export default App;