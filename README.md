# Digitale Schüttelbox

Mit der digitalen Schüttelbox üben Kinder der ersten Klasse, Zahlen in zwei oder drei Teile zu zerlegen. Sie zählen die gelben Kugeln, schreiben die Gleichung ins Heft und können die Lösung anschließend einblenden. Bei abgedeckter letzter Kammer bestimmen sie die fehlende Teilmenge aus der Gesamtzahl und den sichtbaren Kugeln.

Die Anwendung läuft vollständig im Browser. Sie benötigt weder ein Konto noch einen Anwendungsserver, eine Datenbank oder externe Laufzeitressourcen.

## Bedienung

- Standardmäßig beginnt eine Runde mit zehn Kugeln und zwei Kammern. Mit **−** und **+** sind ein bis zwanzig Kugeln möglich. **2 Kammern** und **3 Kammern** bestimmen die Anzahl der Summanden. Eine Änderung beginnt bei Runde 1.
- **Schütteln!** zeigt nach einer kurzen Bewegung die nächste Zerlegung. Mit der Systemeinstellung für reduzierte Bewegung erscheint sie sofort.
- **Letzte Kammer abdecken** verdeckt die letzte Teilmenge. **Lösung zeigen** füllt die Gleichung aus und die Abdeckung bleibt aktiv. **Lösung verbergen** setzt die Fragezeichen zurück. Beides lässt die Runde unverändert.
- **Gezeigt** zählt die bereits angezeigten Zerlegungen einschließlich der ersten. **Noch übrig** zählt die ausstehenden Zerlegungen. Der Fortschritt erfasst die Anzeige der Aufgaben. Das Kind schreibt und kontrolliert die Rechnungen im Heft.
- Nach Abschluss beginnt das nächste Schütteln eine neue Runde. **Neu starten** beginnt wieder bei Runde 1 mit der aktuellen Konfiguration. Weitere Optionen stehen unter **Für Erwachsene**.

## Lokal starten und testen (WSL)

Im VS-Code-Terminal unter WSL aus dem Projektordner starten:

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

[http://localhost:8000/](http://localhost:8000/) im Browser öffnen. Zum Starten der App sind keine npm-Pakete nötig. Der Service Worker benötigt HTTPS oder eine lokale Adresse wie `localhost`.

Für die Entwicklung Node.js 24 und npm in WSL verwenden:

```sh
npm ci
npm test
npm run validate
npx playwright install --with-deps chromium --only-shell
npm run test:browser
```

Playwright installiert Chromium und die nötigen Linux-Bibliotheken. Sind die Systembibliotheken bereits vorhanden, genügt `npx playwright install chromium --only-shell`. Die Tests starten ihren eigenen lokalen Server. Sie prüfen Desktop- und mobile Chromium-Ansichten, Beispielrunden, Neuladen, reduzierte Bewegung, schnelle Klickfolgen, alle 2.000 unterstützten Tupel und Offline-Betrieb unter dem Projektpfad. Screenshots und Fehlerartefakte landen in `test-results/`.

## GitHub Pages

1. Im GitHub-Repository **Settings → Pages → Build and deployment → Source → GitHub Actions** wählen. Das Repository und der GitHub-Tarif müssen Pages unterstützen.
2. Nach Freigabe die Änderungen in den Standardbranch `main` übernehmen. Der Workflow führt die Tests aus und stellt anschließend die statischen Dateien über das Environment `github-pages` bereit. Pull Requests führen die Prüfungen aus.
3. Das Ergebnis im Tab **Actions** prüfen. Die erwartete Projektadresse lautet [https://braza2.github.io/schuettelbox/](https://braza2.github.io/schuettelbox/). Die tatsächliche URL steht beim Deployment.

Das Workflow-Token erhält die Pages- und OIDC-Berechtigungen im Deployment-Job. Es sind keine zusätzlichen Secrets erforderlich. [GitHub-Dokumentation zur Veröffentlichungsquelle](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## Als App installieren

Die Website zunächst online öffnen und laden lassen. Danach kann die installierte oder schon besuchte Seite über denselben Browser auch offline gestartet werden.

- **Android** – In Chrome das Menü öffnen und **App installieren** oder **Zum Startbildschirm hinzufügen** wählen. Den Dialog bestätigen.
- **iPhone oder iPad** – In Safari **Teilen** und anschließend **Zum Home-Bildschirm** wählen. Falls **Als Web-App öffnen** angeboten wird, die Option aktivieren und mit **Hinzufügen** bestätigen.
- **Desktop** – In Chrome oder Edge das Installationssymbol in der Adressleiste oder den entsprechenden Menüpunkt verwenden. Wenn der Browser die Installation nicht anbietet, lässt sich die Seite regulär im Browser und nach dem Caching auch offline nutzen.

Die Bezeichnungen können je nach Gerät und Browserversion abweichen. Zum manuellen Offline-Test nach dem ersten Laden die Verbindung trennen, die Seite erneut öffnen und einmal schütteln.

## Mathematik und Zufall

Für `n` Kugeln und `k` Kammern ist der Ergebnisraum die Menge der geordneten Tupel `(x₁, …, xₖ)` aus nichtnegativen ganzen Zahlen mit Summe `n`. Er enthält `C(n+k−1, k−1)` Ergebnisse. Die Kammerreihenfolge zählt und leere Kammern sind erlaubt.

| Kugeln | Kammern | Zerlegungen |
| --- | --- | --- |
| 5 | 2 | 6 |
| 10 | 2 | 11 |
| 5 | 3 | 21 |
| 10 | 3 | 66 |
| 20 | 2 | 21 |
| 20 | 3 | 231 |

Der Zufallsgenerator mischt zu Beginn jeder Runde alle Tupel mit Fisher–Yates. Anschließend zeigt die App die Tupel der Reihe nach. Jede geordnete Zerlegung kommt so genau einmal pro vollständiger Runde vor. Zum Beispiel erscheinen sowohl `(3, 7)` als auch `(7, 3)`.

Würde jede Kugel unabhängig eine Kammer wählen, entstünde eine Binomial- oder Multinomialverteilung. Bei zehn Kugeln und zwei gleich wahrscheinlichen Kammern gibt es 252 unabhängige Zuweisungen für `(5, 5)`, aber nur eine für `(10, 0)`. Vollständige Runden geben auch seltenen Randfällen einen festen Platz beim Üben. Die Bewegung der SVG-Box dient als sichtbares Schüttelsignal. Die geordnete Liste bestimmt die angezeigte Verteilung.

Beginnt die neu gemischte Runde zufällig mit dem letzten Tupel der vorherigen Runde, wird das erste Element mit einem gleichverteilt gewählten späteren Element getauscht. Für eine Liste der Länge `m` hat jede zulässige Zielreihenfolge einen direkten Weg mit Gewicht `1/m!` und genau einen Reparaturweg mit Gewicht `1/(m!·(m−1))`. Somit haben bei idealen gleichverteilten Zufallswerten alle zulässigen Reihenfolgen dasselbe Gewicht.

Im Standardmodus liefert `crypto.getRandomValues()` die Zufallswerte. Im wiederholbaren Modus erzeugt Mulberry32 aus einer Startzahl von `0` bis `4294967295` eine deterministische Folge. Die Implementierung erhöht ihren 32-Bit-Zustand pro Wert um `0x6D2B79F5` und mischt die Bits mit Multiplikationen, Verschiebungen und XOR. In beiden Modi verwirft die Umrechnung auf ein Intervall überschüssige Werte am oberen Ende des 32-Bit-Bereichs, bevor sie den Rest berechnet. Dieselbe Startzahl und dieselben Konfigurationswechsel ergeben dieselbe Aufgabenfolge. **Neu starten** setzt den Generator im wiederholbaren Modus auf seine Startzahl zurück. Änderungen an Kugel- und Kammerzahl verwenden den laufenden Generator.

## Aufbau und Daten

- `index.html`, `css/` und `js/app.js` verbinden Bedienung, Anzeige und Fortschritt. `js/renderer.js` setzt Kugeln in feste SVG-Positionen.
- `js/compositions.js`, `js/rng.js`, `js/shuffle.js` und `js/session.js` bilden den mathematischen Kern. `js/storage.js` serialisiert und validiert die Runde.
- `manifest.webmanifest`, `icons/` und `sw.js` ermöglichen Installation und Offline-Nutzung. Der Worker lädt die statischen Dateien als zusammengehörige Version. Bei Änderungen an diesen Dateien die Cache-Version in `sw.js` erhöhen. Der neue Worker wird aktiv, wenn Seiten der alten Version geschlossen sind.
- `tests/` enthält Unit- und Browser-Tests. `scripts/` prüft und verpackt die statischen Dateien für GitHub Pages.

Die App speichert die aktuelle Permutation, Position, Runde, Konfiguration, Abdeckung und gegebenenfalls Startzahl und Generatorzustand in einem versionierten `localStorage`-Eintrag. Ungültige oder unbekannte Speicherformate beginnen mit einer neuen Standardrunde. Die eingeblendete Lösung ist vorübergehend und erscheint nach dem Neuladen wieder als Fragezeichen.

## Grenzen

Der Lernstand gehört zur Browser-Adresse und zum jeweiligen Browserprofil. Bei deaktiviertem Speicher gilt der Fortschritt nur für die laufende Seite. Gelöschte oder vom Browser verdrängte Websitedaten können den Fortschritt und den Offline-Cache entfernen. Geöffnete Tabs arbeiten mit getrennten Zuständen, wobei der letzte Speichervorgang den gespeicherten Stand bestimmt. Installationsmöglichkeiten variieren nach Plattform und Browser. Die Anwendung bewertet keine Antworten aus dem Heft.

Die bestehende [MIT-Lizenz](LICENSE) gilt für dieses Projekt.
