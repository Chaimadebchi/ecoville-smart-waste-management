/**
 * Suite de tests E2E Phase 6 (6.1 → 6.6)
 * Vérifie les deux scénarios complets (Relevés/Alertes/RG05/Rapports + Réclamations RG06/Isolation/Notifications)
 * sans altérer les données opérationnelles existantes de Tunis.
 */
const http = require('http');

const BASE = 'http://localhost:5000/api';

function request(method, path, body, token) {
  return new Promise((resolve, reject) => {
    const url = new URL(BASE + path);
    const opts = {
      hostname: url.hostname,
      port: url.port,
      path: url.pathname + url.search,
      method,
      headers: { Accept: 'application/json' },
    };
    if (token) opts.headers.Authorization = 'Bearer ' + token;
    if (body) opts.headers['Content-Type'] = 'application/json';
    const req = http.request(opts, (res) => {
      let d = '';
      res.on('data', (c) => (d += c));
      res.on('end', () => {
        let parsed = d;
        try {
          parsed = JSON.parse(d);
        } catch {}
        resolve({ status: res.statusCode, headers: res.headers, body: parsed });
      });
    });
    req.on('error', reject);
    if (body) req.write(JSON.stringify(body));
    req.end();
  });
}

(async () => {
  const results = [];
  const ok = (name, cond, detail = '') => {
    results.push({ name, pass: Boolean(cond) });
    console.log(cond ? '✅' : '❌', name, detail ? `(${detail})` : '');
  };

  // 1. Login roles
  const [adminRes, supRes, ag1Res, cit1Res] = await Promise.all([
    request('POST', '/auth/login', { email: 'admin@municipalite.tn', motDePasse: 'Admin@2025!' }),
    request('POST', '/auth/login', { email: 'superviseur@municipalite.tn', motDePasse: 'Super@2025!' }),
    request('POST', '/auth/login', { email: 'agent1@municipalite.tn', motDePasse: 'Agent@2025!' }),
    request('POST', '/auth/login', { email: 'debchichaima@gmail.com', motDePasse: 'Test@12345' }),
  ]);

  const adminTk = adminRes.body?.data?.token;
  const supTk = supRes.body?.data?.token;
  const ag1Tk = ag1Res.body?.data?.token;
  const ag1Id = ag1Res.body?.data?.user?.id;
  const cit1Tk = cit1Res.body?.data?.token;

  // Register a second citizen for strict isolation check
  const cit2Email = `cit2_p6_${Date.now()}@test.com`;
  await request('POST', '/auth/register', {
    nom: 'Autre',
    prenom: 'Citoyen',
    email: cit2Email,
    motDePasse: 'Test@12345',
  });
  const cit2Res = await request('POST', '/auth/login', { email: cit2Email, motDePasse: 'Test@12345' });
  const cit2Tk = cit2Res.body?.data?.token;

  ok('Login all test accounts', Boolean(adminTk && supTk && ag1Tk && cit1Tk && cit2Tk));

  // ==================== PHASE 6.2: PARAMETRES D'ALERTE ====================
  const paramsGet = await request('GET', '/alertes/parametres', null, supTk);
  ok('6.2 GET /alertes/parametres (global seeded)', paramsGet.status === 200 && paramsGet.body?.data?.parametres?.length >= 1);

  const badParam = await request(
    'PUT',
    '/alertes/parametres/global',
    { seuilAvertissement: 90, seuilCritique: 80 },
    supTk
  );
  ok('6.2 Reject seuilCritique <= seuilAvertissement (400)', badParam.status === 400);

  const setParam = await request(
    'PUT',
    '/alertes/parametres/global',
    { seuilAvertissement: 75, seuilCritique: 90, delaiMaxSansCollecteHeures: 48, actif: true },
    supTk
  );
  ok('6.2 PUT /alertes/parametres/global (75% / 90%)', setParam.status === 200);

  // ==================== SETUP ISOLATED POINT + BAC FOR SCENARIO 1 ====================
  const zRes = await request('GET', '/zones?limit=10', null, adminTk);
  const zoneId = zRes.body?.data?.zones?.[0]?._id;
  const ptRes = await request(
    'POST',
    '/points-collecte',
    {
      code: 'PT-P6-' + Date.now(),
      nom: 'Point E2E Phase 6',
      adresse: 'Rue Test E2E',
      zoneId,
      localisation: { type: 'Point', coordinates: [10.182, 36.805] },
    },
    adminTk
  );
  const testPtId = ptRes.body?.data?.point?._id;
  const bacRes = await request(
    'POST',
    '/bacs',
    {
      code: 'BAC-P6-' + Date.now(),
      pointCollecteId: testPtId,
      type: 'ordures_menageres',
      capaciteLitres: 660,
      niveauRemplissage: 20,
    },
    adminTk
  );
  const testBacId = bacRes.body?.data?.bac?._id;
  ok('Setup isolated Point + Bac for Scenario 1', Boolean(testPtId && testBacId));

  // ==================== PHASE 6.1 & 6.2: RELEVES + ALERT ENGINE ====================
  // 87% -> creates warning alert
  const r87 = await request(
    'POST',
    '/releves',
    { bacId: testBacId, niveau: 87, commentaire: 'Relevé 87%' },
    ag1Tk
  );
  const alertId = r87.body?.data?.alerte?._id;
  ok(
    '6.1/6.2 Manual reading 87% -> warning alert created',
    r87.status === 201 &&
      r87.body?.data?.bac?.niveauRemplissage === 87 &&
      r87.body?.data?.alertAction === 'created' &&
      r87.body?.data?.alerte?.niveau === 'avertissement'
  );

  // 88% -> deduplicated (no duplicate alert)
  const r88 = await request('POST', '/releves', { bacId: testBacId, niveau: 88 }, ag1Tk);
  ok('6.2 Duplicate alert prevented on 88%', r88.status === 201 && r88.body?.data?.alertAction === 'deduplicated');

  // 97% -> escalates warning to critical
  const r97 = await request('POST', '/releves', { bacId: testBacId, niveau: 97 }, ag1Tk);
  ok(
    '6.2 Escalation avertissement -> critique on 97%',
    r97.status === 201 &&
      r97.body?.data?.alertAction === 'escalated' &&
      r97.body?.data?.alerte?.niveau === 'critique'
  );

  // Supervisor processes alert & checks notifications
  const alTake = await request('PATCH', `/alertes/${alertId}/statut`, { statut: 'prise_en_charge' }, supTk);
  ok('6.2 Supervisor takes charge of alert', alTake.status === 200 && alTake.body?.data?.alerte?.statut === 'prise_en_charge');

  const supNotifs = await request('GET', '/notifications?lue=false', null, supTk);
  ok('6.4 Supervisor received alert notification', supNotifs.status === 200 && supNotifs.body?.unreadCount > 0);

  // Simulation on testBacId
  const simRes = await request('POST', '/releves/simuler', { bacId: testBacId }, supTk);
  ok('6.1 Simulated reading executed', simRes.status === 201 && simRes.body?.data?.simulatedCount === 1);

  // ==================== RG05 INTEGRATION: TOUR COLLECTION RESETS BAC + RECORDS RELEVE + AUTO-CLOSES ALERT ====================
  const camRes = await request('GET', '/camions?etat=disponible', null, supTk);
  const camionId = camRes.body?.data?.camions?.[0]?._id;
  const startDt = new Date();
  startDt.setDate(startDt.getDate() + 12);
  startDt.setHours(8, 0, 0, 0);
  const endDt = new Date(startDt);
  endDt.setHours(11, 0, 0, 0);

  const tRes = await request(
    'POST',
    '/tournees',
    {
      code: 'TRN-P6-' + Date.now(),
      datePlanifiee: startDt.toISOString(),
      periode: 'matin',
      heureDebutPrevue: startDt.toISOString(),
      heureFinPrevue: endDt.toISOString(),
      zoneId,
      camionId,
      agentIds: [ag1Id],
      etapes: [{ ordre: 1, pointCollecteId: testPtId }],
    },
    supTk
  );
  const tourId = tRes.body?.data?.tournee?._id;
  const etapeId = tRes.body?.data?.tournee?.etapes?.[0]?._id;
  await request('PATCH', `/tournees/${tourId}/demarrer`, null, ag1Tk);
  const collectRes = await request(
    'PATCH',
    `/tournees/${tourId}/etapes/${etapeId}`,
    { statut: 'collecte', quantiteCollecteeKg: 140 },
    ag1Tk
  );
  await request('PATCH', `/tournees/${tourId}/cloturer`, null, ag1Tk);

  const bacAfterCollect = await request('GET', `/bacs/${testBacId}`, null, supTk);
  const relCollect = await request('GET', `/releves?bacId=${testBacId}&source=collecte`, null, supTk);
  const alAfterCollect = await request('GET', `/alertes?bacId=${testBacId}`, null, supTk);
  ok(
    'RG05: Bac reset to 0%, Releve(collecte) saved, Alert auto-closed',
    collectRes.status === 200 &&
      bacAfterCollect.body?.data?.bac?.niveauRemplissage === 0 &&
      relCollect.body?.data?.releves?.length >= 1 &&
      alAfterCollect.body?.data?.alertes?.every((a) => a.statut === 'cloturee')
  );

  // ==================== PHASE 6.3: RECLAMATIONS (RG06 + ISOLATION + NOTIFICATIONS) ====================
  const recCreate = await request(
    'POST',
    '/reclamations',
    {
      objet: 'Débordement test Phase 6',
      categorie: 'debordement',
      zoneId,
      pointCollecteId: testPtId,
      description: 'Bac plein signalé par le citoyen 1.',
    },
    cit1Tk
  );
  const recId = recCreate.body?.data?.reclamation?._id;
  ok('6.3 Citizen creates complaint (deposee)', recCreate.status === 201 && Boolean(recId));

  // Isolation: Citizen 2 blocked (403)
  const cit2Access = await request('GET', `/reclamations/${recId}`, null, cit2Tk);
  ok('6.3 Isolation: Other citizen blocked (403)', cit2Access.status === 403);

  // Invalid RG06 transition: deposee -> cloturee rejected (409)
  const badRg06 = await request('PATCH', `/reclamations/${recId}/workflow`, { statut: 'cloturee' }, supTk);
  ok('RG06: Invalid transition deposee -> cloturee rejected (409)', badRg06.status === 409);

  // Valid RG06 transitions: deposee -> en_cours -> resolue -> cloturee
  const wf1 = await request(
    'PATCH',
    `/reclamations/${recId}/workflow`,
    { statut: 'en_cours', priorite: 'haute', agentId: ag1Id, commentaire: 'Prise en charge.' },
    supTk
  );
  const wf2 = await request(
    'PATCH',
    `/reclamations/${recId}/workflow`,
    { statut: 'resolue', commentaire: 'Collecte effectuée.' },
    supTk
  );
  const wf3 = await request(
    'PATCH',
    `/reclamations/${recId}/workflow`,
    { statut: 'cloturee', commentaire: 'Dossier clôturé.' },
    supTk
  );
  ok(
    'RG06: Valid transitions + full history (4 entries)',
    wf1.status === 200 &&
      wf2.status === 200 &&
      wf3.status === 200 &&
      wf3.body?.data?.reclamation?.historique?.length === 4
  );

  // Citizen 1 receives status notifications & marks all read
  const cit1Notifs = await request('GET', '/notifications?lue=false', null, cit1Tk);
  ok('6.4 Citizen received complaint status notifications', cit1Notifs.status === 200 && cit1Notifs.body?.unreadCount >= 3);

  const readAll = await request('PATCH', '/notifications/lire-tout', null, cit1Tk);
  ok('6.4 Mark all notifications read', readAll.status === 200);

  // ==================== PHASE 6.5: RAPPORTS & EXPORT CSV + RBAC ====================
  const repRes = await request('GET', '/rapports/operationnel', null, supTk);
  ok(
    '6.5 GET /rapports/operationnel returns real aggregations',
    repRes.status === 200 &&
      repRes.body?.data?.summary?.totalTournees >= 1 &&
      Array.isArray(repRes.body?.data?.bacsByType)
  );

  const csvRes = await request('GET', '/rapports/tournees/export-csv', null, supTk);
  ok(
    '6.5 GET /rapports/tournees/export-csv returns text/csv',
    csvRes.status === 200 &&
      String(csvRes.headers['content-type']).includes('text/csv') &&
      String(csvRes.body).includes('Code Tournee')
  );

  // RBAC: CITOYEN blocked from /releves, /alertes, /rapports
  const [cRel, cAl, cRep] = await Promise.all([
    request('GET', '/releves', null, cit1Tk),
    request('GET', '/alertes', null, cit1Tk),
    request('GET', '/rapports/operationnel', null, cit1Tk),
  ]);
  ok('RBAC: CITOYEN blocked from /releves, /alertes, /rapports (403)', cRel.status === 403 && cAl.status === 403 && cRep.status === 403);

  console.log('\n════════════════════════════════════════');
  const passed = results.filter((r) => r.pass).length;
  const failed = results.filter((r) => !r.pass).length;
  console.log(`TOTAL: ${passed} passed, ${failed} failed / ${results.length} tests`);
  process.exit(failed > 0 ? 1 : 0);
})();
