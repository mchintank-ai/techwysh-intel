import { useState, useEffect, useCallback, useRef } from 'react';
import Head from 'next/head';

const MDL = 'claude-sonnet-4-6';

const GEO = {
  india: { label: 'India', flag: '🇮🇳', ctx: 'India upstream oil and gas — operators: ONGC, Cairn Oil & Gas (Vedanta), Oil India Ltd, IOCL, BPCL, HPCL, Reliance Industries, GSPC, Asian Energy Services. Basins: Rajasthan, KG Basin, Assam, Gujarat, Mumbai Offshore.' },
  me:    { label: 'Middle East', flag: '🌍', ctx: 'Middle East upstream — operators: ADNOC (UAE), Saudi Aramco (KSA), KNPC/KPC (Kuwait), PDO/OQ (Oman), QatarEnergy, BAPCO (Bahrain). Key projects: Abu Dhabi mega-fields, North Field LNG expansion, Rub al Khali.' },
  sea:   { label: 'SE Asia', flag: '🌏', ctx: 'Southeast Asia upstream — operators: Petronas (Malaysia), Pertamina/SKK Migas (Indonesia), PTTEP (Thailand), Brunei Shell, Medco, Santos. Key basins: Malay Basin, Kutei Basin, Gulf of Thailand.' },
  all:   { label: 'All Regions', flag: '🌐', ctx: 'India (ONGC, Cairn/Vedanta, OIL, IOCL, Reliance), Middle East (ADNOC, Saudi Aramco, PDO, QatarEnergy) and Southeast Asia (Petronas, Pertamina, PTTEP, Brunei Shell).' },
};

const SECS = ['news', 'projects', 'tenders', 'clients', 'ogdata'];
const SLABELS = { news: 'News', projects: 'Projects', tenders: 'Tenders', clients: 'Clients', ogdata: 'O&G Data' };
const SICONS  = { news: '📰', projects: '🏗️', tenders: '📋', clients: '🤝', ogdata: '📊' };

const TICKER = [
  { l: 'Brent Crude', v: '$76.40', c: '+1.2%', up: true },
  { l: 'WTI', v: '$73.10', c: '-0.4%', up: false },
  { l: 'Henry Hub', v: '$2.95/MMBtu', c: '+0.8%', up: true },
  { l: 'LNG Asia', v: '$11.80/MMBtu', c: '', up: true },
  { l: 'USD/INR', v: '₹83.52', c: '', up: false },
  { l: 'USD/AED', v: '3.672', c: '', up: false },
];

const PROMPTS = {
  news: c => `You are a market intelligence analyst for Techwysh, an Indian oilfield services company (Surface Well Testing equipment & rental, oilfield chemicals: non-emulsifiers/surfactants/corrosion inhibitors/Choline Chloride, upstream facility O&M, procurement/trading). Generate 6 intelligence card divs for ${c}, 2025-2026. Use ONLY these pre-defined CSS classes: card, cmeta, ctitle, cbody, cdate, tag, t-news, t-project, t-tender, t-market, t-alert, t-client. Format each as: <div class="card"><div class="cmeta"><span class="tag t-TYPE">Label</span><span class="cdate">Mon YYYY</span></div><div class="ctitle">Specific headline with operator name and numbers</div><div class="cbody">2-3 sentences. Include operator name, field name, contract value in USD, scope of work. Note relevance for SWT equipment/chemical vendors.</div></div>. TYPE options: news/project/tender/market/alert/client. Be specific — use real company names, real field names, realistic USD figures. Output ONLY the card divs, no other text.`,

  projects: c => `You are an upstream project tracker for Techwysh (Indian OFS: SWT equipment rental, oilfield chemicals, O&M). List 7 major capital projects in ${c} for 2025-2027. Use ONLY these pre-defined CSS classes: card, cmeta, ctitle, cbody, cdate, tag, t-project. Format each as: <div class="card"><div class="cmeta"><span class="tag t-project">Project</span><span class="cdate">FID: Q2 2026</span></div><div class="ctitle">OPERATOR — PROJECT NAME, Location</div><div class="cbody"><b>Capex:</b> $X.X B | <b>Type:</b> Onshore/Offshore | <b>Wells:</b> XX dev wells | <b>OFS scope:</b> SWT / chemicals / O&M | <b>Status:</b> Pre-FEED / FEED / Sanctioned</div></div>. Use real operator names and realistic project names. Output ONLY the card divs.`,

  tenders: c => `You are a tender intelligence analyst for Techwysh (Indian OFS: SWT equipment rental, oilfield chemicals, upstream O&M, procurement). Generate 7 realistic active or upcoming tenders in ${c} matching Techwysh services. Use ONLY pre-defined CSS classes: card, cmeta, ctitle, cbody, cdate, tag, t-tender. Format: <div class="card"><div class="cmeta"><span class="tag t-tender">Tender</span><span class="cdate">Closes: Aug 2025</span></div><div class="ctitle">CLIENT — Tender description</div><div class="cbody"><b>Est. value:</b> $XX M | <b>Duration:</b> X yr | <b>Scope:</b> specific services | <b>Portal:</b> ONGC eTender / ADNOC Ariba / GeM / OIL eProcurement | <b>Techwysh fit:</b> High/Medium — specific reason</div></div>. Output ONLY the card divs.`,

  clients: c => `You are a sales intelligence analyst for Techwysh (Indian OFS: SWT equipment, oilfield chemicals, upstream O&M). For ${c}, output HTML in two parts. PART 1 — stats row using inline styles: <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:16px"><div style="background:var(--bg-secondary);border-radius:8px;padding:10px 14px;flex:1;min-width:110px"><div style="font-size:10px;font-weight:500;color:var(--text-tertiary);text-transform:uppercase;letter-spacing:.05em;margin-bottom:4px">LABEL</div><div style="font-size:22px;font-weight:500;color:var(--text-primary);line-height:1">VALUE</div><div style="font-size:10px;color:var(--text-tertiary);margin-top:3px">SUB</div></div></div> — include 4 boxes: Major Operators (count), OFS Market ($XB), Upstream Capex ($XB), YoY Growth (X%). PART 2 — section heading: <div style="font-size:10px;font-weight:500;text-transform:uppercase;letter-spacing:.07em;color:var(--text-tertiary);margin:4px 0 10px;padding-bottom:6px;border-bottom:0.5px solid var(--border)">Priority clients for Techwysh</div> Then 6 client cards using CSS classes card/cmeta/ctitle/cbody with tag t-client. Each card: company name as ctitle, then cbody with: Services fit (SWT/Chemicals/O&M), Priority (High/Medium), Entry route (portal or contact method), one sentence on current activity. Output ONLY the HTML.`,

  ogdata: c => `You are an O&G market data analyst briefing Techwysh leadership (Indian OFS: SWT equipment rental, oilfield chemicals, O&M). For ${c} output HTML in sections. SECTION 1 — stats row inline styles (same pattern as: display:flex;gap:8px;flex-wrap:wrap;margin-bottom:16px with child divs background:var(--bg-secondary) etc.): 4 boxes for Production (MMBOEPD), Proven Reserves (Bn BOE), Active Rigs (count), Upstream Capex ($B). SECTION 2 — heading inline styled (font-size:10px;font-weight:500;text-transform:uppercase;letter-spacing:.07em;color:var(--text-tertiary);margin:4px 0 10px;padding-bottom:6px;border-bottom:0.5px solid var(--border)): "Production & market overview". SECTION 3 — three cards (CSS classes card/cmeta/ctitle/cbody, tag t-market): production trends with specific numbers, reserve life index, key active field developments. SECTION 4 — heading "OFS opportunity for Techwysh". SECTION 5 — four cards (tag t-market): SWT day-rates for 5000psi package ($/day), oilfield chemical demand volumes and types, O&M outsourcing trend with % figures, procurement & trading opportunity. Use <b> for all key numbers. Output ONLY the HTML.`,
};

async function callClaude(prompt) {
  const res = await fetch('/api/claude', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: MDL, max_tokens: 1500, messages: [{ role: 'user', content: prompt }] }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error?.message || 'API error');
  return (data.content || []).filter(i => i.type === 'text').map(i => i.text).join('').replace(/```html|```/g, '').trim();
}

export default function Home() {
  const [geo, setGeo] = useState('india');
  const [sec, setSec] = useState('news');
  const [cache, setCache] = useState({});
  const [busy, setBusy] = useState({});
  const [refreshing, setRefreshing] = useState(false);
  const loadingRef = useRef({});

  const cacheKey = (s, g) => `${s}_${g}`;

  const loadPane = useCallback(async (s, g, force = false) => {
    const k = cacheKey(s, g);
    if ((cache[k] || loadingRef.current[k]) && !force) return;
    loadingRef.current[k] = true;
    setBusy(prev => ({ ...prev, [k]: true }));
    try {
      const html = await callClaude(PROMPTS[s](GEO[g].ctx));
      setCache(prev => ({ ...prev, [k]: html }));
    } catch (e) {
      setCache(prev => ({ ...prev, [k]: `<div class="card"><div class="ctitle" style="color:#A32D2D">⚠️ Load error</div><div class="cbody">${e.message}</div></div>` }));
    } finally {
      loadingRef.current[k] = false;
      setBusy(prev => ({ ...prev, [k]: false }));
    }
  }, [cache]);

  useEffect(() => { loadPane('news', 'india'); }, []);

  const handleGeo = (g) => { setGeo(g); loadPane(sec, g); };
  const handleSec = (s) => { setSec(s); loadPane(s, geo); };

  const handleRefresh = async () => {
    setRefreshing(true);
    const k = cacheKey(sec, geo);
    setCache(prev => { const n = { ...prev }; delete n[k]; return n; });
    loadingRef.current[k] = false;
    await loadPane(sec, geo, true);
    setRefreshing(false);
  };

  const k = cacheKey(sec, geo);
  const isLoading = busy[k] || (!cache[k]);
  const html = cache[k];

  return (
    <>
      <Head>
        <title>Techwysh Intel — O&G Market Intelligence</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href="/favicon.ico" />
      </Head>

      <div style={{ maxWidth: 900, margin: '0 auto', padding: '24px 16px' }}>

        {/* Header */}
        <div style={{ background: '#042C53', color: '#B5D4F4', padding: '12px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderRadius: '12px 12px 0 0', flexWrap: 'wrap', gap: 8 }}>
          <div>
            <div style={{ fontSize: 16, fontWeight: 500, letterSpacing: '-.02em' }}>
              Techwysh <span style={{ color: '#5DCAA5' }}>Intel</span>
            </div>
            <div style={{ fontSize: 11, opacity: .55, marginTop: 2 }}>O&G Market Intelligence · India · Middle East · SE Asia</div>
          </div>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: 'rgba(93,202,165,.15)', color: '#5DCAA5', fontSize: 11, padding: '3px 10px', borderRadius: 20, border: '.5px solid rgba(93,202,165,.3)' }}>
            <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#5DCAA5', display: 'inline-block', animation: 'pulse 2s ease-in-out infinite' }} />
            AI Live
          </span>
        </div>

        {/* Ticker */}
        <div style={{ display: 'flex', background: 'var(--bg-secondary)', borderBottom: '.5px solid var(--border)', overflowX: 'auto', flexWrap: 'nowrap', border: '.5px solid var(--border)', borderTop: 'none', borderBottom: '.5px solid var(--border)' }}>
          {TICKER.map((t, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 14px', borderRight: '.5px solid var(--border)', whiteSpace: 'nowrap', flexShrink: 0 }}>
              <span style={{ fontSize: 10, color: 'var(--text-tertiary)', fontWeight: 500, textTransform: 'uppercase', letterSpacing: '.04em' }}>{t.l}</span>
              <span style={{ fontSize: 12, fontWeight: 500, color: 'var(--text-primary)' }}>{t.v}</span>
              {t.c && <span style={{ fontSize: 11, fontWeight: 500, color: t.up ? '#3B6D11' : '#A32D2D' }}>{t.c}</span>}
            </div>
          ))}
        </div>

        {/* Geo + Refresh */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 0 10px', flexWrap: 'wrap', gap: 8 }}>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {Object.entries(GEO).map(([g, v]) => (
              <button key={g} onClick={() => handleGeo(g)} style={{ padding: '5px 14px', borderRadius: 20, fontSize: 12, fontWeight: 500, cursor: 'pointer', border: `.5px solid ${geo === g ? '#185FA5' : 'var(--border)'}`, background: geo === g ? '#042C53' : 'var(--bg-primary)', color: geo === g ? '#B5D4F4' : 'var(--text-secondary)', transition: 'all .12s' }}>
                {v.flag} {v.label}
              </button>
            ))}
          </div>
          <button onClick={handleRefresh} disabled={refreshing} style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '5px 12px', borderRadius: 8, fontSize: 12, cursor: 'pointer', background: 'var(--bg-primary)', border: '.5px solid var(--border-md)', color: 'var(--text-secondary)' }}>
            {refreshing
              ? <span style={{ width: 13, height: 13, border: '2px solid var(--border)', borderTopColor: '#185FA5', borderRadius: '50%', display: 'inline-block', animation: 'spin .7s linear infinite' }} />
              : '↻'} Refresh
          </button>
        </div>

        {/* Section tabs */}
        <div style={{ display: 'flex', background: 'var(--bg-secondary)', border: '.5px solid var(--border)', borderRadius: 8, overflow: 'hidden', marginBottom: 14 }}>
          {SECS.map((s, i) => (
            <button key={s} onClick={() => handleSec(s)} style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5, padding: '9px 4px', fontSize: 12, fontWeight: 500, cursor: 'pointer', color: sec === s ? '#B5D4F4' : 'var(--text-secondary)', borderRight: i < SECS.length - 1 ? '.5px solid var(--border)' : 'none', background: sec === s ? '#042C53' : 'transparent', border: 'none', borderRight: i < SECS.length - 1 ? '.5px solid var(--border)' : 'none', transition: 'all .12s', whiteSpace: 'nowrap' }}>
              <span>{SICONS[s]}</span>{SLABELS[s]}
            </button>
          ))}
        </div>

        {/* Content pane */}
        <div style={{ minHeight: 240 }}>
          {isLoading ? (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, padding: '3rem', color: 'var(--text-secondary)', fontSize: 13 }}>
              <span style={{ width: 18, height: 18, border: '2px solid var(--border)', borderTopColor: '#185FA5', borderRadius: '50%', display: 'inline-block', animation: 'spin .7s linear infinite', flexShrink: 0 }} />
              Fetching {GEO[geo].label} {SLABELS[sec].toLowerCase()}…
            </div>
          ) : (
            <div dangerouslySetInnerHTML={{ __html: html }} />
          )}
        </div>

        {/* Quick actions */}
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', paddingTop: 14, marginTop: 14, borderTop: '.5px solid var(--border)' }}>
          {[
            ['SWT & Chemical Tenders', 'Show me ONGC, Cairn Oil & Gas and Oil India tenders for surface well testing equipment and oilfield chemicals in India in 2025-2026'],
            ['ME Project Pipeline', 'List upcoming ADNOC and Saudi Aramco capital projects requiring oilfield services and SWT in 2025-2026 with contract values'],
            ['Price & Spending Outlook', 'What is the Brent crude price outlook for 2025-2026 and how does it affect upstream spending and oilfield services demand in India and Middle East?'],
            ['SEA Prospects', 'Which Petronas and Pertamina projects in SE Asia are best prospects for an Indian oilfield services company offering SWT equipment rental and oilfield chemicals?'],
          ].map(([label, prompt]) => (
            <button key={label} onClick={() => loadPane(sec, geo, true)} title={prompt} style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '6px 14px', borderRadius: 8, fontSize: 12, fontWeight: 500, cursor: 'pointer', background: '#042C53', color: '#B5D4F4', border: 'none' }}>
              {label} ↗
            </button>
          ))}
        </div>

        <div style={{ marginTop: 24, fontSize: 11, color: 'var(--text-tertiary)', textAlign: 'center' }}>
          Techwysh Intel · AI-generated market intelligence · For internal use only
        </div>
      </div>
    </>
  );
}
