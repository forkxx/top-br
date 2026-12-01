// Sonda temporária (não faz parte do site): testa a API da Relic/World's Edge para o AoE4
// e compara com o aoe4world. Roda só no branch de investigação.
const UA = "top-br-coleta/1.0 (+https://github.com/forkxx/top-br)";
const IDS = ["26264739","22861128","206439","25601881","21680681","26281377","2101691","22633620","23918690","22668865"];
const HOSTS = ["https://aoe-api.worldsedgelink.com", "https://aoe-api.reliclink.com"];
const out = [];
const log = (...a) => { const s = a.map(x => typeof x === "string" ? x : JSON.stringify(x)).join(" "); console.log(s); out.push(s); };
async function get(url) {
  const t = Date.now();
  try {
    const r = await fetch(url, { headers: { "User-Agent": UA } });
    const txt = await r.text();
    let json = null; try { json = JSON.parse(txt); } catch {}
    const hdr = {}; for (const k of ["content-type","cache-control","age","x-ratelimit-limit","x-ratelimit-remaining","retry-after","server","last-modified","etag","date"]) if (r.headers.get(k)) hdr[k] = r.headers.get(k);
    log(`GET ${url} -> ${r.status} ${txt.length}B ${Date.now()-t}ms`, hdr);
    return { status: r.status, json, txt };
  } catch (e) { log(`GET ${url} -> ERRO ${e.message}`); return { status: 0 }; }
}
log("## 1. Leaderboards disponíveis (title=age4)");
let lbs = null, base = null;
for (const h of HOSTS) {
  const r = await get(`${h}/community/leaderboard/getAvailableLeaderboards?title=age4`);
  if (r.json?.result) log("result:", r.json.result);
  if (r.json?.leaderboards && !lbs) { lbs = r.json.leaderboards; base = h; }
}
if (lbs) {
  log(`total de leaderboards: ${lbs.length}`);
  for (const l of lbs) if (/1v1|solo|rm|ranked/i.test(l.name)) log({ id: l.id, name: l.name, isranked: l.isranked, leaderboardmap: l.leaderboardmap?.slice?.(0,3) });
}
for (const h of HOSTS) {
  log(`## 2. getLeaderBoard2 em ${h}`);
  for (const id of [17, 18, 19, 20, 1, 2, 3]) {
    const r = await get(`${h}/community/leaderboard/getLeaderBoard2?title=age4&leaderboard_id=${id}&sortBy=1&start=1&count=200`);
    const j = r.json; if (!j) continue;
    const members = (j.statGroups||[]).flatMap(g => g.members.map(m => ({...m, gid: g.id})));
    const stats = j.leaderboardStats || [];
    const br = members.filter(m => (m.country||"").toLowerCase() === "br");
    log(`  lb ${id}: result=${JSON.stringify(j.result)} rankTotal=${j.rankTotal} stats=${stats.length} membros=${members.length} com_pais=${members.filter(m=>m.country).length} br=${br.length}`);
    if (stats[0]) log("  1º stat:", stats[0]);
    if (members[0]) log("  chaves membro:", Object.keys(members[0]));
    if (stats.length) {
      const ups = stats.map(s => s.lastmatchdate).filter(Boolean).sort((a,b)=>b-a);
      if (ups.length) log(`  última partida mais recente no top200: ${new Date(ups[0]*1000).toISOString()}`);
    }
  }
}
log("## 3. GetPersonalStat dos 10 primeiros BR do site");
let relic = {};
for (const h of HOSTS) {
  const r = await get(`${h}/community/leaderboard/GetPersonalStat?title=age4&profile_ids=${encodeURIComponent(JSON.stringify(IDS.map(Number)))}`);
  const j = r.json; if (!j?.statGroups) { if (j) log("result:", j.result); continue; }
  const g2p = {}; for (const g of j.statGroups) for (const m of g.members) g2p[g.id] = m;
  for (const s of j.leaderboardStats) {
    const m = g2p[s.statgroup_id]; if (!m) continue;
    (relic[m.profile_id] ??= []).push({ lb: s.leaderboard_id, rating: s.rating, rank: s.rank, w: s.wins, l: s.losses, ultima: s.lastmatchdate ? new Date(s.lastmatchdate*1000).toISOString() : null });
  }
  for (const id of IDS) { const m = Object.values(g2p).find(x => String(x.profile_id) === id); log(id, m?.alias, m?.country, JSON.stringify((relic[id]||[]).filter(x => x.rating > 0).slice(0,8))); }
  break;
}
log("## 4. aoe4world para as mesmas contas");
const w = await get(`https://aoe4world.com/api/v0/leaderboards/rm_solo?profile_id=${IDS.join(",")}`);
for (const p of w.json?.players || []) log(p.profile_id, p.name, "rating", p.rating, "rank", p.rank, "w/l", p.wins_count, p.losses_count, "last_game_at", p.last_game_at, "updated?", p.updated_at ?? "-");
log("## 5. Partidas recentes (1 conta) na Relic");
if (base) {
  const r = await get(`${base}/community/leaderboard/getRecentMatchHistory?title=age4&profile_ids=${encodeURIComponent(JSON.stringify([Number(IDS[0])]))}`);
  const ms = r.json?.matchHistoryStats || [];
  log(`partidas: ${ms.length}`, ms.slice(0,3).map(m => ({ id: m.id, desc: m.description, matchtype: m.matchtype_id, fim: m.completiontime ? new Date(m.completiontime*1000).toISOString() : null })));
}
log("## 6. Busca por nome (profile_names)");
if (base) await get(`${base}/community/leaderboard/GetPersonalStat?title=age4&profile_names=${encodeURIComponent(JSON.stringify(["/steam/76561197960287930"]))}`);
const fs = await import("node:fs"); fs.writeFileSync("sonda-resultado.txt", out.join("\n") + "\n");
