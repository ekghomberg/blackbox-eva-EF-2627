# InformatikWerkstatt: Level 1 + Level 2 (Entwicklungsstand)

- Gemeinsame Startseite: `docs/informatik/index.html`.
- Level 1: vorhandenes Winkeralphabet, unveränderte Dateien, Daten und Anmeldelogik.
- Level 2: Morsecode-Übungsprototyp mit acht aufeinanderfolgenden Missionen, sichtbarem Morsealphabet, Audio/Lichtsignalen, lokalem Fortschritt und XP. Keine echte Anmeldung, keine Noten, keine Klassenbestenliste und keine Live-Daten.
- Level 3/4: sichtbare Platzhalter.
- Vorgesehene endgültige Architektur: ein Kurscode und eine Schüleridentität für alle Level; kursbezogene Freigabe durch Lehrkraft; separate Ergebnisse je Level; bestehende Winkeralphabet-Daten nur lesen und mit bestätigter Identitätszuordnung übernehmen. Kein Zwang, Level 1 zu bestehen, um Level 2 zu bearbeiten.
- Vor der Freigabe von Level 2: serverseitige Aufgabenprüfung, 100 Fachpunkte und konfigurierbarer Notenschlüssel, getrennte XP, adaptive Wiederholungen und Unterstützungsweg, persönliche Bestleistungen, anonymisierte/pseudonymisierte Klassenbestenliste, Beamer-Video, Elite-Missionen, gemeinsame Lehrkräfteübersicht, Rollen- und RLS-Prüfung sowie Browsertests.
- Supabase: vorhandenes Projekt erst prüfen, additive Migration mit separaten Level-Resultaten; keine Änderung an bestehenden Tabellen oder echten Schülerdaten in diesem Entwurf. Kurscode und Vorname allein genügen nicht zur Identitätsprüfung verbindlich benoteter Leistungen.
- Abnahme: Links zur alten Mission, Rücksprung zum Hub, Tablet/Handy, 8-Missionen-Durchlauf, Neustart, Audio/visueller Ersatz, keine Fremdzugriffe, Datenmigration, keine Manipulation serverseitiger Punkte, Klassenisolation, Lehrkraftfreigabe und Notenexport. Noch nicht ausgeführt.
