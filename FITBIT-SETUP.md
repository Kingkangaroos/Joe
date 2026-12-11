# Fitbit in Gamenfy

Gamenfy leest Fitbit via de Google Health API v4. Gebruik in Google Cloud het bestaande project Gamenfy en de OAuth-webclient gamenfy-sync. Controleer in Google Auth Platform onder Audience de publicatiestatus. Bij een externe app in Testing verloopt toestemming voor deze health-scopes na zeven dagen. Gebruik voor de bestaande persoonlijke koppeling In production en geef daarna opnieuw toestemming vanuit Body in Gamenfy.

De client heeft als geautoriseerde redirect-URI `https://ttxjsoahmtennnufgeqx.supabase.co/functions/v1/fitbit-sync`. De server gebruikt de bestaande secrets GOOGLE_CLIENT_ID en GOOGLE_CLIENT_SECRET. Google vraagt om leestoegang tot activiteit, slaap en de bestaande gezondheidsmetingen.

Als **Publish app** verwijst naar **Branding**, open dan [Branding](https://console.cloud.google.com/auth/branding) in het project Gamenfy. Gebruik je eigen ondersteunings- en contactadres waar Google daarom vraagt. De openbare pagina's voor de drie linkvelden staan hieronder.

| Veld in Google Cloud | Gamenfy-adres |
| --- | --- |
| Application home page | https://joe-silk.vercel.app/over.html |
| Application privacy policy link | https://joe-silk.vercel.app/privacy.html |
| Application terms of service link | https://joe-silk.vercel.app/voorwaarden.html |

Sla de configuratie op. Open daarna [Audience](https://console.cloud.google.com/auth/audience), kies **Publish app** en controleer of er **In production** staat. Open [Body in Gamenfy](https://joe-silk.vercel.app/character.html#hmStale) en kies **Fitbit opnieuw koppelen** met het Google-account van de Fitbit. De datum in Body laat zien of er nieuwe metingen zijn binnengekomen.

## Synchronisatie

Dezelfde functie, `fitbit-sync`, verwerkt de OAuth-callback en de beveiligde uurtaak `fitbit-sync-hourly` op minuut 15. De knop, de callback en de uurtaak gebruiken een directe databaseverbinding. Alleen de aangemelde eigenaar kan een tijdelijke koppellink aanmaken. De callback verbruikt de OAuth-state eenmaal.

De functie verwerkt de laatste 14 kalenderdagen en bewaart maximaal 60 gemeten dagen in de Fitbit-rij van de eigenaar. Bij het openen van de app verwerkt de missielogica 10.000 stappen, 420 minuten slaap op de ontwaakdag en een afgeronde Google Health-trainingssessie op de lokale startdag. Meerdere trainingen op dezelfde dag tellen één keer voor de workoutmissie. Handmatige correcties blijven leidend.

Een gedeeltelijke eerste import of een import zonder metingen krijgt een aparte melding. De tijd van de laatste geslaagde gegevensimport verandert alleen wanneer gegevens zijn ontvangen.

[Google OAuth en de testperiode](https://developers.google.com/identity/protocols/oauth2#expiration) · [Google Health-trainingen](https://developers.google.com/health/data-types/workouts)

## Historische inrichting — 7 september 2026

De actieve health-bron blijft uitsluitend `app_state.health_fitbit`, maar de geplande ingest loopt nu via `fitbit-sync-direct`.

Waarom dit is gewijzigd:
- de oude `fitbit-sync` Edge Function gebruikte Supabase PostgREST voor interne reads/writes;
- op 7 september begon die route structureel HTTP 503 te geven met `PGRST002: Could not query the database for the schema cache`;
- de Google refresh-token zelf is apart getest en gaf gewoon HTTP 200 + een nieuw access-token, dus opnieuw koppelen was niet nodig;
- `fitbit-sync-direct` gebruikt de ingebouwde `SUPABASE_DB_URL` en een directe Postgres-verbinding voor `integration_tokens` en `app_state`, terwijl de Google Health API-pull inhoudelijk hetzelfde blijft.

Actief contract:
- `fitbit-sync-direct` = scheduled ingest;
- cronjob `fitbit-sync-hourly` draait ieder uur op minuut 15 en roept `fitbit-sync-direct` aan;
- Europe/Amsterdam kalenderdagen;
- `app_state.health_fitbit` blijft de enige health-source authority;
- Walking Daily Mission = 10.000 stappen;
- Sleep Daily Mission = 420 minuten / 7 uur;
- Daily Mission-thresholds worden niet door ingest geschreven maar door `autohabit-reconcile.js` toegepast na veilige RPG cloud/local convergentie;
- Fitbit-ingest herschrijft nooit direct de whole-row `app_state.rpg`.

Live validatie op 7 september:
- handmatige productie-sync: `14` dagen bijgewerkt;
- `errors: []`;
- `integration_tokens.last_error = null`;
- data voor 7 september is opnieuw aanwezig in `health_fitbit`;
- source marker: `google-health-v14-direct-db`.

De oude `fitbit-sync` blijft voorlopig bestaan voor de bestaande OAuth callback/reauthorisatie-route. De uur-cron gebruikt hem niet meer zolang de PostgREST-schema-cache fout speelt. De tijdelijke diagnosefunctie `fitbit-refresh-diagnose` is retired en JWT-protected (HTTP 410).

## Vorige productie — 4 september 2026

De actieve health-bron was uitsluitend `app_state.health_fitbit`, gevuld door de gedeployde `fitbit-sync` Edge Function via Google Health API v4.

Actief contract toen:
- `fitbit-sync` = ingest;
- Europe/Amsterdam kalenderdagen;
- Walking Daily Mission = 10.000 stappen;
- Sleep Daily Mission = 420 minuten / 7 uur;
- Daily Mission-thresholds worden niet door ingest geschreven maar door `autohabit-reconcile.js` toegepast na veilige RPG cloud/local convergentie;
- `health_fitbit` blijft health-source authority; Fitbit-cron herschrijft nooit direct de whole-row `app_state.rpg`.

Legacy/inert:
- `fitbit-intraday` bestaat nog als JWT-protected Edge Function-object maar retourneert alleen HTTP 410;
- `health-sync` bestaat nog als JWT-protected Edge Function-object maar retourneert alleen HTTP 410;
- de oude `app_state.health_fitbit_intraday`-rij is historische data en wordt niet door actieve clientcode, cronjobs of databasefuncties gebruikt;
- die legacy-row hoeft niet destructief verwijderd te worden om de huidige integratie correct te laten werken.

Regression: actieve `.js`, `.html` en `.ts` broncode mag de legacy app-state key of oude function-routes niet opnieuw introduceren; zie `tests/deprecated-health-source-smoke.js`.
