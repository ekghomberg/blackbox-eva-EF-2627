# LogicWerkstatt Q1 – Betrieb und Rückrollpfad

## Veröffentlichung

- Schülerbereich: https://ekghomberg.github.io/tcwerkstatt/q1/index.html
- Lehrkräftebereich: https://ekghomberg.github.io/tcwerkstatt/q1/lehrer/
- Sicherungsblatt: https://ekghomberg.github.io/tcwerkstatt/q1/logic-arbeitsblatt.pdf
- Supabase-Projekt: `dvlvqtegkiqcrrryvptf` (Frankfurt)
- Kurs: `Q1 Technik 26/27`, Code `LOGIC-Q1`, Level 1–3 geöffnet, Level 4 gesperrt

## Datenbankänderung

Die additive Migration `20261203203235_logic_runtime` ergänzt LogicWerkstatt um Aufgabenvarianten, Bewertungsabgaben, Notenverlauf und serverseitige XP. Die Folgemigration `20261203205807_logic_grade_freeze` sperrt weitere Versuche pro Schüler und Stunde nach Notenfreigabe serverseitig; nach Rücknahme der Freigabe ist die Mission wieder bearbeitbar. Sie wurde auf dem bestehenden Produktionsprojekt angewendet. Tabellen und Funktionen anderer Werkstätten werden nicht gelöscht oder umgestellt. Lösungsschlüssel verbleiben im privaten Schema; das Frontend kann sie erst in der Lehrkräfteprüfung abrufen.

## Rückrollpfad

1. Bei einem Anwendungsfehler den Kurs im Lehrkräftebereich vorübergehend schließen.
2. GitHub Pages auf den vorherigen Commit zurücksetzen bzw. die geänderten LogicWerkstatt-Dateien revertieren. Die bestehenden EF-, WP1- und InformatikWerkstatt-Dateien bleiben dabei im Commit-Verlauf erhalten.
3. Die Datenbankmigration nicht durch `DROP` oder ein Zurücksetzen des Supabase-Projekts rückgängig machen. Sie ist additiv und bewahrt bestehende Kurs- und Schülerdaten. Die Datenbankobjekte können bis zur geprüften Wiederaufnahme bestehen bleiben; das alte Frontend ruft die neuen Funktionen nicht auf.
4. Soll die Datenbank später bereinigt werden, zuerst Sicherung und Abhängigkeiten prüfen und eine eigens geprüfte, datenbewahrende Folgemigration erstellen. Keine Test- oder Produktivdaten pauschal löschen.

## Bedienung

Schüler melden sich mit Vornamen und `LOGIC-Q1` an. Level 1–3 enthalten den Trainingsmodus und serverseitig gespeicherte XP; freiwillige Vertiefungen und Abzeichen beeinflussen keine Note. Bewertete Missionen werden als neue Unterrichtsstunde im Lehrkräftebereich angelegt und dort geöffnet. Lehrkräfte nutzen die vorhandene TechnikWerkstatt-Anmeldung. Nicht abgegebene Missionen bleiben offen. Die Lehrkraft prüft den besten vollständigen Versuch, speichert bei Bedarf zuerst einen Entwurf und gibt die Note gezielt frei. Eine veröffentlichte Note kann zurückgenommen werden; Änderungen werden protokolliert.

## Prüfhinweise

Der Kurs verwendet anonyme Supabase-Schülersitzungen. Ein Gerätewechsel stellt eine frühere anonyme Identität nicht automatisch wieder her; die bloße Eingabe desselben Vornamens führt keine Konten zusammen. Der Schülerzugang ist daher für den Unterricht an einem stabilen Gerät oder nach erneuter Anmeldung durch die Lehrkraft gedacht.

Ein Security-Advisor-Befund zu SECURITY DEFINER-RPCs muss im Kontext bewertet werden: Die LogicWerkstatt-RPCs werden für signierte Sitzungen benötigt, prüfen Lehrkraftbesitz bzw. Schüleridentität, verwenden einen leeren `search_path` und halten Bewertungsdaten im privaten Schema. Bestehende, nicht zu LogicWerkstatt gehörende Befunde bleiben unberührt.
