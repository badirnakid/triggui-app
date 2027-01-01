// ¿Están vigentes las llaves de Apple con las que se firma y se sube la app? Se lo pregunta a Expo, solo de lectura: dice fechas y si están, nunca cuáles son. node .github/llaves-de-apple.mjs, con EXPO_TOKEN.
import fs from 'node:fs';
const id = JSON.parse(fs.readFileSync('mobile/app.json', 'utf8')).expo.extra.eas.projectId;
const q = `query ($id: String!) { app { byId(appId: $id) {
  iosAppCredentials { appStoreConnectApiKeyForSubmissions { id } appStoreConnectApiKeyForBuilds { id } pushKey { id } iosAppBuildCredentialsList { iosDistributionType distributionCertificate { validityNotAfter } provisioningProfile { status expiration } } }
  builds(limit: 12, offset: 0) { platform status appVersion appBuildVersion createdAt distribution }
  submissions(limit: 8, offset: 0, filter: {}) { platform status createdAt } } } }`;
const r = await (await fetch('https://api.expo.dev/graphql', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + process.env.EXPO_TOKEN }, body: JSON.stringify({ query: q, variables: { id } }) })).json();
if (r.errors) { console.log('no contestó: ' + r.errors.map((e) => e.message).join(' · ').slice(0, 600)); process.exit(1); }
const a = r.data.app.byId, dia = (d) => (d ? String(d).slice(0, 10) : 'no hay');
for (const c of a.iosAppCredentials) { console.log('llave para subir:', c.appStoreConnectApiKeyForSubmissions ? 'sí' : 'no', '· para construir:', c.appStoreConnectApiKeyForBuilds ? 'sí' : 'no'); for (const b of c.iosAppBuildCredentialsList) console.log('  ', b.iosDistributionType, '· certificado vigente hasta', dia(b.distributionCertificate?.validityNotAfter), '· perfil', b.provisioningProfile?.status || 'no hay', 'hasta', dia(b.provisioningProfile?.expiration)); }
if (!a.iosAppCredentials.length) console.log('en Expo no hay llaves de Apple de esta app');
for (const b of a.builds) console.log('construida', dia(b.createdAt), b.platform, b.appVersion, '(' + b.appBuildVersion + ')', b.status, b.distribution || '');
for (const s of a.submissions) console.log('subida', dia(s.createdAt), s.platform, s.status);
