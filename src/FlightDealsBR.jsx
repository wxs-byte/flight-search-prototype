import React, { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Plane, ArrowRightLeft, Search, Filter, Clock, Wallet, ExternalLink, PlaneTakeoff, PlaneLanding } from "lucide-react";

/**
 * 🔎 Buscador de Voos BR — Protótipo
 *
 * Arquivo: src/FlightDealsBR.jsx
 * Use este componente em um app React (Vite) como o App principal.
 */

// (content truncated in README) - full prototype implementation below

const BR_AIRPORTS = [
  "GRU","CGH","VCP","GIG","SDU","BSB","CNF","SSA","REC","FOR","POA",
  "FLN","CWB","BEL","MAO","VIX","NAT","SLZ","MCZ","CGB","CGR","IGU",
  "JPA","JDO","AJU","THE","UDI","GYN","LDB","JPA","BPS","ILM","IOS"
];

const AIRLINES = [
  { code: "LA", name: "LATAM" },
  { code: "G3", name: "GOL" },
  { code: "AD", name: "Azul" },
  { code: "VOE", name: "VoePass" },
];

function formatBRL(n) {
  try { return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(n); } catch { return `R$ ${n.toFixed(2)}`; }
}

function fmtTime(s) {
  const d = new Date(s);
  return d.toLocaleString("pt-BR", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit" });
}

function itineraryKey(o) {
  return [o.origin, o.destination, o.departTime.slice(0,10), o.airline, o.flightNumber, o.stops].join("|");
}

const providerAdapters = {
  amadeus: async (params) => { return mockQuery("Amadeus", params); },
  skyscanner: async (params) => { return mockQuery("Skyscanner", params); },
  duffel: async (params) => { return mockQuery("Duffel", params); },
  kiwi: async (params) => { return mockQuery("Kiwi", params); },
};

async function mockQuery(provider, params) {
  const bases = [350, 420, 510, 599, 680, 720, 799, 899, 999, 1299];
  const pad = (n) => String(n).padStart(2, "0");
  const rand = (a,b) => Math.floor(Math.random()*(b-a+1))+a;
  const price = bases[rand(0, bases.length-1)] + rand(0,50);
  const stops = [0,0,0,1,1,2][rand(0,5)];
  const airline = AIRLINES[rand(0, AIRLINES.length-1)].code;
  const dep = new Date(params.departDate + "T" + pad(rand(5,20)) + ":" + pad(rand(0,59)) + ":00");
  const durMin = stops === 0 ? rand(60, 120) : stops === 1 ? rand(120, 240) : rand(240, 380);
  const arr = new Date(dep.getTime() + durMin*60000);
  const fn = airline + String(rand(100, 9999));
  const offer = {
    provider,
    link: "https://example.com/" + provider.toLowerCase(),
    currency: "BRL",
    price,
    airline,
    flightNumber: fn,
    origin: params.origin,
    destination: params.destination,
    departTime: dep.toISOString(),
    arriveTime: arr.toISOString(),
    duration: `${Math.floor(durMin/60)}:${String(durMin%60).padStart(2,"0")}`,
    stops,
  };
  return [offer];
}

export default function FlightDealsBR() {
  const today = new Date().toISOString().slice(0,10);
  const [origin, setOrigin] = useState("GRU");
  const [destination, setDestination] = useState("GIG");
  const [departDate, setDepartDate] = useState(today);
  const [returnDate, setReturnDate] = useState("");
  const [maxPrice, setMaxPrice] = useState(0);
  const [stops, setStops] = useState("any");
  const [airlines, setAirlines] = useState([]);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState([]);
  const [sort, setSort] = useState("priceAsc");

  const filtered = useMemo(() => {
    let arr = [...results];
    if (maxPrice > 0) arr = arr.filter(r => r.price <= maxPrice);
    if (stops !== "any") {
      if (stops === "2+") arr = arr.filter(r => r.stops >= 2);
      else arr = arr.filter(r => r.stops === Number(stops));
    }
    if (airlines.length) arr = arr.filter(r => airlines.includes(r.airline));
    if (sort === "priceAsc") arr.sort((a,b)=>a.price-b.price);
    if (sort === "priceDesc") arr.sort((a,b)=>b.price-a.price);
    if (sort === "durationAsc") arr.sort((a,b)=>a.duration.localeCompare(b.duration));
    return arr;
  }, [results, maxPrice, stops, airlines, sort]);

  async function onSearch(e) {
    e.preventDefault();
    setLoading(true);
    try {
      const params = { origin, destination, departDate, returnDate };
      const providers = Object.values(providerAdapters);
      const chunks = await Promise.all(providers.map((fn) => fn(params)));
      const flat = chunks.flat();
      const map = new Map();
      for (const offer of flat) {
        const key = itineraryKey(offer);
        if (!map.has(key)) {
          map.set(key, { ...offer, providers: [{ name: offer.provider, price: offer.price, link: offer.link }] });
        } else {
          const cur = map.get(key);
          cur.providers.push({ name: offer.provider, price: offer.price, link: offer.link });
          if (offer.price < cur.price) {
            cur.price = offer.price;
            cur.provider = offer.provider;
            cur.link = offer.link;
          }
        }
      }
      setResults(Array.from(map.values()));
    } finally {
      setLoading(false);
    }
  }

  function toggleAirline(a) {
    setAirlines((prev) => prev.includes(a) ? prev.filter(x=>x!==a) : [...prev, a]);
  }

  function swapOD() {
    const o = origin; setOrigin(destination); setDestination(o);
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white text-slate-800">
      <header className="sticky top-0 z-20 backdrop-blur bg-white/70 border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center gap-3">
          <Plane className="w-7 h-7" />
          <h1 className="text-2xl font-bold">Melhores Valores de Voos — Brasil</h1>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-6">
        <section className="mb-6">
          <form onSubmit={onSearch} className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-2">
              <label className="text-sm font-medium">Origem (IATA)</label>
              <input list="airports" className="w-full mt-1 rounded-2xl border px-3 py-2" value={origin} onChange={(e)=>setOrigin(e.target.value.toUpperCase())} required />
            </div>
            <div className="flex items-end justify-center md:col-span-1">
              <button type="button" onClick={swapOD} className="mt-6 p-2 rounded-2xl border hover:shadow">
                <ArrowRightLeft className="w-5 h-5" />
              </button>
            </div>
            <div className="md:col-span-2">
              <label className="text-sm font-medium">Destino (IATA)</label>
              <input list="airports" className="w-full mt-1 rounded-2xl border px-3 py-2" value={destination} onChange={(e)=>setDestination(e.target.value.toUpperCase())} required />
            </div>
            <datalist id="airports">
              {BR_AIRPORTS.map(a => <option key={a} value={a}>{a}</option>)}
            </datalist>

            <div className="md:col-span-2">
              <label className="text-sm font-medium">Ida</label>
              <input type="date" className="w-full mt-1 rounded-2xl border px-3 py-2" value={departDate} onChange={(e)=>setDepartDate(e.target.value)} required />
            </div>
            <div className="md:col-span-2">
              <label className="text-sm font-medium">Volta (opcional)</label>
              <input type="date" className="w-full mt-1 rounded-2xl border px-3 py-2" value={returnDate} onChange={(e)=>setReturnDate(e.target.value)} />
            </div>

            <div className="md:col-span-3 flex items-end gap-2">
              <button type="submit" className="w-full rounded-2xl px-4 py-3 font-semibold bg-slate-900 text-white flex items-center justify-center gap-2 hover:shadow-lg">
                <Search className="w-5 h-5" /> Buscar ofertas
              </button>
            </div>
          </form>

          <div className="mt-4 grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-3 rounded-2xl border p-3">
              <div className="flex items-center gap-2 mb-2"><Filter className="w-4 h-4" /><span className="font-semibold">Filtros avançados</span></div>
              <label className="text-sm">Preço máximo (R$)</label>
              <input type="number" className="w-full mt-1 mb-3 rounded-2xl border px-3 py-2" value={maxPrice} onChange={(e)=>setMaxPrice(Number(e.target.value)||0)} placeholder="Ex: 700" />

              <label className="text-sm">Paradas</label>
              <select className="w-full mt-1 mb-3 rounded-2xl border px-3 py-2" value={stops} onChange={(e)=>setStops(e.target.value)}>
                <option value="any">Qualquer</option>
                <option value="0">Direto (0)</option>
                <option value="1">1 parada</option>
                <option value="2+">2+ paradas</option>
              </select>

              <div className="text-sm font-medium mb-1">Companhias</div>
              <div className="flex flex-wrap gap-2">
                {AIRLINES.map(a => (
                  <button key={a.code} type="button" onClick={()=>toggleAirline(a.code)} className={`px-3 py-1 rounded-full border ${airlines.includes(a.code) ? 'bg-slate-900 text-white' : ''}`}>
                    {a.name}
                  </button>
                ))}
              </div>

              <div className="mt-3">
                <label className="text-sm">Ordenar por</label>
                <select className="w-full mt-1 rounded-2xl border px-3 py-2" value={sort} onChange={(e)=>setSort(e.target.value)}>
                  <option value="priceAsc">Menor preço</option>
                  <option value="priceDesc">Maior preço</option>
                  <option value="durationAsc">Menor duração</option>
                </select>
              </div>
            </div>

            <div className="md:col-span-9">
              <div className="flex items-center justify-between mb-2">
                <div className="text-sm text-slate-600">{loading ? "Buscando provedores..." : `${filtered.length} oferta(s) encontradas`}</div>
              </div>

              <div className="space-y-3">
                {filtered.map((o, idx) => (
                  <motion.div key={idx} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.15 }} className="rounded-2xl border p-4 hover:shadow-sm">
                    <div className="grid grid-cols-1 md:grid-cols-6 gap-3 items-center">
                      <div className="md:col-span-2 flex items-center gap-3">
                        <div className="text-2xl font-semibold">{formatBRL(o.price)}</div>
                        <div className="text-xs text-slate-500 flex items-center gap-1"><Wallet className="w-4 h-4"/> via {o.provider}</div>
                      </div>
                      <div className="md:col-span-3">
                        <div className="flex items-center gap-3 text-sm">
                          <div className="flex items-center gap-1"><PlaneTakeoff className="w-4 h-4"/> {o.origin}</div>
                          <ArrowRightLeft className="w-4 h-4"/>
                          <div className="flex items-center gap-1"><PlaneLanding className="w-4 h-4"/> {o.destination}</div>
                          <div className="ml-2 text-xs px-2 py-0.5 rounded-full border">{o.airline} {o.flightNumber}</div>
                        </div>
                        <div className="mt-1 text-xs text-slate-600 flex items-center gap-3">
                          <span className="flex items-center gap-1"><Clock className="w-3 h-3"/> {o.duration} • {o.stops === 0 ? 'Direto' : `${o.stops} parada(s)`}</span>
                          <span>{fmtTime(o.departTime)} → {fmtTime(o.arriveTime)}</span>
                        </div>
                      </div>
                      <div className="md:col-span-1 flex md:justify-end">
                        <a href={o.link} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-2xl px-4 py-2 border font-medium hover:shadow">
                          Ver oferta <ExternalLink className="w-4 h-4"/>
                        </a>
                      </div>
                    </div>

                    {o.providers?.length > 1 && (
                      <div className="mt-3 text-xs text-slate-600">
                        Outras opções: {o.providers
                          .sort((a,b)=>a.price-b.price)
                          .map((p, i) => (
                            <a key={i} href={p.link} target="_blank" rel="noreferrer" className="underline hover:no-underline mr-3">{p.name} ({formatBRL(p.price)})</a>
                          ))}
                      </div>
                    )}
                  </motion.div>
                ))}

                {!loading && filtered.length === 0 && (
                  <div className="rounded-2xl border p-6 text-center text-slate-500">
                    Nenhuma oferta com os filtros atuais. Tente ampliar sua busca.
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        <section className="mt-8">
          <div className="rounded-2xl border p-4">
            <h2 className="text-lg font-semibold mb-2">Como integrar provedores reais</h2>
            <ol className="list-decimal ml-5 space-y-1 text-sm text-slate-700">
              <li>Crie endpoints no seu backend (ex.: <code>/api/amadeus</code>, <code>/api/kiwi</code>) para esconder as chaves.</li>
              <li>Implemente cache (ex.: 5–15 min) e debounce para reduzir custos e evitar rate limits.</li>
              <li>Normalize a resposta para o formato <code>FlightOffer</code> acima.</li>
              <li>Use logs + métricas de erro/timeouts por provedor e retentativa com backoff.</li>
              <li>Habilite geolocalização (Brasil) e moeda BRL nas consultas.</li>
            </ol>
          </div>
        </section>
      </main>

      <footer className="max-w-6xl mx-auto px-4 pb-10 pt-6 text-xs text-slate-500">
        <p>Protótipo para agregação de voos nacionais. Use apenas para fins de desenvolvimento. Preços e disponibilidade variam conforme o provedor.</p>
      </footer>
    </div>
  );
}
