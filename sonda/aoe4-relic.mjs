// Sonda temporária (2ª rodada): varre o ranking 1v1 ranqueado (leaderboard 1) da World's Edge,
// conta brasileiros por faixa e mede a data da última partida, para checar se o ranqueado parou.
const UA = "top-br-coleta/1.0 (+https://github.com/forkxx/top-br)";
const B = "https://aoe-api.worldsedgelink.com/community/leaderboard";
const out = []; const log = (...a) => { const s = a.map(x => typeof x === "string" ? x : JSON.stringify(x)).join(" "); console.log(s); out.push(s); };
const get = async (u) => { const r = await fetch(u, { headers: { "User-Agent": UA } }); return { status: r.status, json: await r.json().catch(() => null) }; };
const CORTE = Date.parse("2026-11-30T17:30:00Z") / 1000;
// count > 200?
for (const c of [500, 1000]) { const r = await get(`${B}/getLeaderBoard2?title=age4&leaderboard_id=1&sortBy=1&start=1&count=${c}`); log(`count=${c}: status ${r.status} result=${JSON.stringify(r.json?.result)} stats=${r.json?.leaderboardStats?.length}`); }
for (const lb of [1, 2]) {
  let br = 0, maxData = 0, depoisCorte = 0, total = 0, chamadas = 0; const t0 = Date.now(); const marcos = {};
  const brs = [];
  for (let start = 1; start <= 40000; start += 200) {
    const r = await get(`${B}/getLeaderBoard2?title=age4&leaderboard_id=${lb}&sortBy=1&start=${start}&count=200`); chamadas++;
    if (r.status !== 200 || r.json?.result?.code !== 0) { log(`lb ${lb} start ${start}: status ${r.status} ${JSON.stringify(r.json?.result)}`); break; }
    const g = new Map(); for (const s of r.json.statGroups) g.set(s.id, s.members[0]);
    for (const s of r.json.leaderboardStats) {
      total++; if (s.lastmatchdate > maxData) maxData = s.lastmatchdate; if (s.lastmatchdate > CORTE) depoisCorte++;
      const m = g.get(s.statgroup_id); if ((m?.country || "").toLowerCase() === "br") { br++; brs.push([s.rank, s.rating]); if ([25, 50, 100, 150, 200].includes(br)) marcos[br] = s.rank; }
    }
    if (r.json.leaderboardStats.length < 200) break;
    await new Promise(r => setTimeout(r, 150));
  }
  log(`lb ${lb}: ${total} posições lidas em ${chamadas} chamadas (${((Date.now()-t0)/1000).toFixed(1)}s); BR=${br}; posição mundial do Nº BR:`, marcos);
  log(`  última partida mais recente: ${new Date(maxData*1000).toISOString()}; contas com partida depois de 30/11 17:30 UTC: ${depoisCorte}`);
  log(`  10 primeiros BR (rank, rating):`, brs.slice(0, 10));
}
// O 1v1 rápido (17) segue vivo? quantas contas do top 2000 jogaram depois do corte
let vivo = 0; for (let start = 1; start <= 2000; start += 200) { const r = await get(`${B}/getLeaderBoard2?title=age4&leaderboard_id=17&sortBy=1&start=${start}&count=200`); for (const s of r.json?.leaderboardStats || []) if (s.lastmatchdate > CORTE) vivo++; }
log(`lb 17 (1v1 rápido), top 2000: contas com partida depois do corte = ${vivo}`);
// Partidas recentes de 3 contas do topo do 1v1 rápido: houve automatch ranqueado (matchtype 1) depois do corte?
const r17 = await get(`${B}/getLeaderBoard2?title=age4&leaderboard_id=17&sortBy=1&start=1&count=20`);
const ids = r17.json.statGroups.map(g => g.members[0].profile_id).slice(0, 20);
const h = await get(`${B}/getRecentMatchHistory?title=age4&profile_ids=${encodeURIComponent(JSON.stringify(ids))}`);
const ms = (h.json?.matchHistoryStats || []).filter(m => m.completiontime > CORTE);
const porTipo = {}; for (const m of ms) porTipo[m.matchtype_id] = (porTipo[m.matchtype_id] || 0) + 1;
log(`partidas depois do corte de 20 contas do topo do 1v1 rápido, por matchtype:`, porTipo);
const ult1 = (h.json?.matchHistoryStats || []).filter(m => m.matchtype_id === 1).map(m => m.completiontime).sort((a,b)=>b-a)[0];
log(`última partida ranqueada 1v1 (matchtype 1) nessas contas: ${ult1 ? new Date(ult1*1000).toISOString() : "nenhuma"}`);
const fs = await import("node:fs"); fs.writeFileSync("sonda-resultado.txt", out.join("\n") + "\n");
