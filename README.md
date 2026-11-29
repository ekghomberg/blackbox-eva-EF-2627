# TechnikWerkstatt EKGHo · Version 5.0

Interaktive EF-LernWerkstatt zum EVA-Prinzip und Blackbox-Modell. Getrennte Schüler- und Lehrkräfteseiten, direkte Auswahlbuttons, fünf aufeinander aufbauende Stationen, eigene Gerätezustände, lokale Speicherung und Live-Auswertung mit Python/SQLite. Die Version basiert auf den Inhalten von Blackbox 4.0. Die EnergieWerkstatt und weitere Module sind noch nicht integriert; die Ordnerstruktur und gemeinsame CSS/JS-Basis bereiten die Erweiterung vor.

## 1. In wenigen Schritten lokal testen (Windows / macOS / Linux)

1. ZIP vollständig entpacken. Python 3.11 oder neuer installieren, falls noch nicht vorhanden.
2. Den entpackten Ordner öffnen. In Windows oben in die Adresszeile `powershell` eingeben und Enter drücken. Unter macOS/Linux ein Terminal in diesem Ordner öffnen.
3. Windows: `py start_local.py` (alternativ `python start_local.py`). macOS/Linux: `python3 start_local.py`.
4. Ein Lehrkraft-Passwort (mind. 12 Zeichen) und einen Kurscode (mind. 6 Zeichen) wählen. Bei leerer Eingabe werden Testwerte erzeugt. Die Werte werden im Terminal angezeigt. Nur fiktive Daten für diesen lokalen Test verwenden.
5. Der Browser öffnet `http://127.0.0.1:8080/`. Falls nicht, Adresse manuell öffnen.
6. Schülerbereich öffnen, Vorname und Kurscode eingeben. Im zweiten Browser/privaten Fenster Lehrkräftebereich öffnen und Lehrkraft-Passwort eingeben. Die Übersicht aktualisiert sich alle fünf Sekunden.
7. Terminal mit `Strg+C` beenden. Lokale Testdaten bleiben in `data/local-demo/` erhalten. Nur wenn der Server aus ist und Testdaten nicht mehr benötigt werden, diesen Ordner löschen.

**Achtung:** Dieser Test ist bewusst nur am eigenen Rechner erreichbar (localhost) und nutzt HTTP. Für echte Schülerdaten und iPads ist eine freigegebene HTTPS-Installation erforderlich. HTML-Dateien nicht einfach per Doppelklick öffnen: das Modul lädt eine JSON-Datei nach.

## 2. GitHub: vollständiges Projekt hochladen

1. Auf github.com anmelden; neues Repository `technikwerkstatt` erstellen (für den Live-Betrieb kann es privat sein). Oder das bisherige Repository verwenden und zuvor die bisherige Version sichern, z. B. als Git-Tag.
2. ZIP **entpacken**. Das Projektverzeichnis selbst enthält `server.py`, `web/`, `Dockerfile` usw. Diese Inhalte auf oberster Ebene ins Repository übernehmen. Nicht nur die ZIP-Datei hochladen.
3. Bei GitHub im Browser über Add file / Upload files die Ordner und Dateien hochladen (auch die versteckten Vorlagen `.gitignore`, `.dockerignore`, `.env.example` beachten). Alternativ Git verwenden:

```bash
git init
git add .
git commit -m "TechnikWerkstatt 5.0"
git branch -M main
git remote add origin https://github.com/DEIN-NAME/technikwerkstatt.git
git push -u origin main
```

Das Beispiel setzt ein leeres Remote-Repository voraus. Bei einem vorhandenen Repository stattdessen klonen, Änderungen einfügen, prüfen und committen. Kein Force-Push. Vor dem Commit `git status` überprüfen. `.env`, Datenbanken, Sicherungen und personenbezogene Daten gehören niemals nach GitHub. Bei Browser-Uploads schützt `.gitignore` nicht: solche Dateien manuell ausschließen.

## 3. Zwei Betriebsarten – bitte unterscheiden

| Betriebsart | Schülerseite | Live-Lehrkräfteübersicht |
| --- | --- | --- |
| GitHub Pages (statisch) | Offline-Demo, lokal im Browser | Nein |
| Python-Server hinter HTTPS | Vorname + Kurscode, lokale und zentrale Speicherung | Ja |

**GitHub Pages kann kein Python und keine SQLite-Datenbank ausführen.** Es gibt keinen versteckten Lehrkraft-Schlüssel in JavaScript. Alle statischen Übungsfragen und Lösungen sind öffentlich lesbar, daher ist dies keine manipulationssichere Prüfung. Die Übungen sind Lernstandsdiagnostik, keine automatische Benotung.

### Schnelle statische Alternative

Wenn für den Unterricht noch kein freigegebener Server bereitsteht: Im bisherigen öffentlichen Pages-Repository die bisherigen Webseiten-Dateien sichern und **nur die Inhalte des Ordners `web/`** in das Repository-Hauptverzeichnis hochladen (`index.html`, `schueler/`, `lehrer/`, `module/`, `css/`, `js/`, `assets/`). In Settings → Pages „Deploy from a branch“, `main`, `/(root)` wählen. Der bestehende Link bleibt bei gleichem Repository gleich. Keine Live-Daten! Zwischenstände und Lernberichte können heruntergeladen und über iServ abgegeben werden. Für gemeinsame Geräte Abmelden und Gerät leeren nutzen. Für eine Live-Version den vollständigen Quellcode separat aufbewahren.

## 4. Live-Betrieb auf einem freigegebenen Server (Docker + Caddy)

Voraussetzungen: geeigneter schulisch genehmigter Host, Docker Engine mit Compose, persistenter Speicher, DNS-Name, HTTPS und Zugriff auf Ports 80/443 (wenn Caddy selbst das Zertifikat verwaltet). Ein Hostingvertrag oder eine Domain wird durch das Paket nicht angelegt. Bei bestehendem schulischem Reverse-Proxy die IT einbinden und den Caddy-Dienst nicht zusätzlich starten.

1. Repository auf dem Server klonen bzw. Paket dort entpacken.
2. `.env.example` als `.env` kopieren. `TW_DOMAIN` auf den tatsächlich eingerichteten DNS-Namen setzen, z. B. `technik.example.org` (nur Platzhalter). Ein langes zufälliges Lehrkräftepasswort und einen getrennten zufälligen Kurscode setzen. Keine echten Zugangsdaten committen.
3. DNS-Eintrag auf den Server setzen lassen. Ports 80/443 freigeben lassen. Der Python-Port 8080 bleibt intern.
4. Im Projektordner `docker compose up -d --build` ausführen. `docker compose logs -f` zur Kontrolle. Caddy beantragt bei geeigneter öffentlich erreichbarer Domain automatisch ein TLS-Zertifikat. Für rein internes Hosting ist ggf. ein vorhandener Schul-Reverse-Proxy mit vertrauenswürdigem Zertifikat erforderlich.
5. `https://DEINE-DOMAIN/` öffnen. HTTPS und sicheren Cookie-Betrieb kontrollieren. Mit fiktiven Schülernamen testen: Schüler-/Lehrkräftebereich in getrennten Browserprofilen öffnen.
6. Erst nach Freigabe und Test den Schülerlink samt Kurscode über iServ verteilen. Das Lehrkräftepasswort ausschließlich der berechtigten Lehrkraft mitteilen.
7. Aktualisieren: `git pull` (bei sauberem Arbeitsbaum), `docker compose up -d --build`. Vorher Backup. Die SQLite-Daten liegen im Docker-Volume `werkstatt_data`. **Kein `docker compose down -v`**, das löscht Volumes und kann Daten vernichten.

### Alternative: bestehender schulischer HTTPS-Reverse-Proxy

Die IT kann `server.py` auf einem vorhandenen Rechner starten (Python Standardbibliothek, keine zusätzlichen Runtime-Pakete). Umgebungsvariablen `TW_TEACHER_PASSWORD`, `TW_CLASS_CODE`, `TW_DATA` (geschützter persistenter Pfad), `TW_HOST` (intern/Loopback), `TW_PORT` (8080) und `TW_SECURE_COOKIE=1` setzen. Den Reverse-Proxy auf den internen Dienst leiten und den öffentlichen Host-Header beibehalten, damit Same-Origin-Prüfungen funktionieren. Dienst nicht direkt ins Internet freigeben. Für längeren Betrieb einen Systemdienst, Ressourcenlimits und Überwachung einrichten. Das kompakte Python-HTTP-Backend ist für einen kleinen Pilotkurs gedacht, nicht als nachgewiesene hochlastfähige Produktionsplattform. Externes Hosting und HTTPS wurden in dieser Umgebung nicht getestet.

## 5. Bedienung

**Schüler:** Vorname + gemeinsamer Kurscode. Station 1 startet. Jede nächste Station wird freigeschaltet, wenn die vorherigen erledigt sind. Bereits bearbeitete Stationen können erneut geöffnet werden. Wird ein abgeschlossenes Modell oder eine Antwort wieder geändert, kann die nachfolgende Station erneut gesperrt sein, bis die Voraussetzung wieder erfüllt ist. Alle Antworten sind wiederholbar; der Selbstcheck ist eine Übung. Für Station 2 je Gerät mindestens vier unterschiedliche Messungen sowie Vermutung und Erklärung. Für Station 4 mindestens ein vollständiges selbst erstelltes Modell. Beim Umschalten zwischen Geräten werden deren eigene Eingaben geladen. Zwischenstand und Abschlussbericht können als Textdatei heruntergeladen werden. Die Selbsteinschätzung ist freiwillig.

**Lehrkraft:** Live-Tabelle mit eindeutiger Sitzungs-ID (auch gleiche Vornamen), bearbeiteten Stationen, Erstversuch und aktuellem Ergebnis, letztem Eingang, fachlichen Fehlern und Detailansicht (Messwerte, Freitexte, Modelle). CSV- und JSON-Export. Beamer-Modus mit drei Simulationen und einblendbaren Modelllösungen (keine Schülerdaten). Einzelne Schülerdatensätze können gelöscht werden. Die Punkte werden aus den 15 geschlossenen Aufgaben serverseitig berechnet; Freitexte werden zur manuellen Sichtung angezeigt, nicht automatisch bewertet.

## 6. Datensicherheit, Grenzen und Datenschutz

- Vorname plus Kurscode identifiziert keinen Schüler sicher. Jede Anmeldung erzeugt eine getrennte zufällige Sitzungs-ID; gleicher Vorname führt nicht zur Überschreibung. Wechsel des Geräts oder Ablauf der Sitzung kann eine neue Anmeldung erfordern. Kein persönliches Konto, keine Wiederanmeldung auf einem anderen Gerät in dieselbe Sitzung.
- Lokaler Fortschritt wird in `localStorage` gespeichert; Server synchronisiert den Zustand mit Verzögerung von etwa 0,35 Sekunden, im Fehlerfall erneut. Ein Browserabbruch kann letzte unübertragene Änderungen hinterlassen. Status prüfen und Zwischenstand sichern. Bei mehr als einem Tab pro Schüler kann der letzte gespeicherte Zustand gewinnen; einen Tab verwenden. Die Erstversuche werden serverseitig nach erstmaligem Empfang nicht überschrieben.
- Lokale Abmeldung löscht Browserdaten und die Sitzung; bereits übertragene Ergebnisse bleiben beim Server. Lehrkraft kann diese separat löschen. Bei unterbrochener Verbindung kann die Live-Abmeldung erst nach Wiederherstellung zuverlässig abgeschlossen werden. Browserdaten können außerdem in den Browsereinstellungen für die Website gelöscht werden.
- Schülerdaten, Freitexte und Punkte sind personenbezogen. Vor Einsatz Rechtsgrundlage, Informationspflichten, Hosting/AV-Vertrag, Zugriff, Aufbewahrung und Löschung durch Schule/Datenschutzverantwortliche prüfen. Die Schüler werden bei Anmeldung knapp über die Lernstandsauswertung informiert. Keine verdeckte Benotung.
- Serverseitige Rollenprüfung, zufällige Sitzungstokens, HTTPOnly/SameSite-Cookies, Secure-Cookies im HTTPS-Betrieb, Same-Origin-Anfragen, parametrisierte SQL-Abfragen, Eingabeprüfung, Anmeldebegrenzung und keine öffentlichen Datenbankpfade. Das ist keine unabhängige Sicherheitszertifizierung. Die gemeinsame Lehrkraft-Anmeldung ist für einen einzelnen Pilotkurs gedacht, nicht für mehrere Lehrkräfte/Rollen/Kurse. Die öffentlichen Übungen sind leicht manipulierbar; kein benoteter Einmal-Test.
- Exportdateien sind vertraulich und getrennt vom Repository aufzubewahren. Aufbewahrungsfrist festlegen und Daten nach Ablauf löschen (einschließlich Sicherungskopien). Es gibt in dieser Version eine manuelle Löschfunktion pro Datensatz, keinen automatischen Löschzeitplan.

## 7. Sicherung und Wiederherstellung

`backup.py` erstellt eine konsistente SQLite-Sicherung über die Backup-API. Beispiel lokal (Testdaten):

Windows PowerShell: `$env:TW_DATA="$PWD/data/local-demo"; py backup.py backups/demo.sqlite3`

Docker: `docker compose exec app python /app/backup.py /app/data/backup.sqlite3` (nur ausführen, wenn die Zieldatei nicht existiert). Anschließend `docker compose cp app:/app/data/backup.sqlite3 ./backup.sqlite3` und die Kopie in einem verschlüsselten, zugriffsgeschützten Speicher ablegen. Die interne Kopie nach erfolgreicher Prüfung löschen. Sicherungen können alte Sitzungen enthalten; beim Wiederherstellen vor Neustart die Tabelle `sessions` leeren. Für Wiederherstellung Dienst stoppen, aktuelle Daten zusätzlich sichern, alte Datenbank samt WAL/SHM-Dateien aus dem Datenordner entfernen und geprüfte Sicherungsdatei als `werkstatt.sqlite3` mit korrekten Eigentümerrechten zurückspielen. Erst auf Testdaten prüfen. Automatisierte Sicherungsplanung durch IT einrichten; nicht im Paket vorkonfiguriert.

## 8. Struktur

```text
technikwerkstatt-v5/
├── README.md
├── server.py                  Python-Backend, SQLite, geschützte API
├── start_local.py             lokaler Teststart
├── backup.py                  SQLite-Sicherung
├── Dockerfile / compose.yaml / Caddyfile
├── .env.example / .gitignore / .dockerignore
├── tests/
│   ├── api_test.py            Integrationstest ohne Zusatzpakete
│   └── smoke.py               Browser-End-to-End-Test (Playwright)
└── web/                       ausschließlich öffentlich auslieferbare Dateien
    ├── index.html              schlanke Rollenwahl
    ├── schueler/index.html     Schüleroberfläche
    ├── lehrer/index.html       Lehrkraftoberfläche
    ├── module/blackbox/        Modulbeschreibung, Fragen, Beamer
    ├── assets/devices.svg     wiederverwendbare Gerätegrafiken
    ├── css/app.css            gemeinsames Design
    └── js/                    gemeinsame Funktionen, Schüler, Lehrer, Beamer
```

Neue Module können in `web/module/<name>/` ergänzt werden. Ein echtes Mehrkurs-System, eine zentrale Modulverwaltung und ein Aufgabenbaukasten erfordern zusätzliche Backend- und Datenbankarbeit. Die vorhandene SQLite-Struktur speichert derzeit ausschließlich Blackbox-Daten eines Pilotkurses.

## 9. Tests

- `python tests/api_test.py`: lokal ausgeführt und erfolgreich (zwei getrennte Schüler, Lehrkraft-Login, fremde Ursprünge, Zugriffsschutz, Validierung, Punktelogik, Speicherung, Abmeldung und Löschen).
- JavaScript-Syntaxprüfung mit `node --check` für alle JS-Dateien erfolgreich; HTML-ID- und lokale Linkprüfung erfolgreich.
- `python tests/smoke.py`: vorbereitet. Installation für einen Rechner mit freier Browser-Testumgebung: `python -m pip install playwright` und `python -m playwright install chromium`. In der Erstellungsumgebung blockierte die Browser-Richtlinie die Navigation zu localhost; das alternative Playwright-Browser-Binary war nicht installiert. Vollständiger Browser-End-to-End-Test daher nicht abgeschlossen. Kein echter iPad-Test, kein HTTPS-/Docker-Deployment, kein Wiederherstellungstest. Vor dem Unterricht einmal real ausprobieren.
