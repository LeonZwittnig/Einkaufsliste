# Einrichtung der Einkaufsliste

Diese Anleitung richtet Firebase und GitHub ein. Danach läuft die App unter `https://<projekt-id>.web.app`.

**Kosten:** Der Spark-Tarif ist kostenlos. Du brauchst keine Kreditkarte. Die Grenzen liegen weit über dem Bedarf von zwei Personen.

> **Wichtig:** `VITE_FIREBASE_AUTH_DOMAIN` muss `<projekt-id>.web.app` sein. Nur so funktioniert die Google-Anmeldung auf dem iPhone.

## 1. Firebase-Projekt anlegen

1. Öffne <https://console.firebase.google.com>.
2. Melde dich mit deinem Google-Konto an.
3. Klicke auf „Projekt erstellen".
4. Gib den Namen „Einkaufsliste" ein.
5. Klicke auf „Weiter".
6. Schalte „Google Analytics" aus.
7. Klicke auf „Projekt erstellen".
8. Warte, bis „Dein neues Projekt ist bereit" erscheint. Klicke auf „Weiter".
9. Notiere die Projekt-ID. Du findest sie unter Zahnrad → „Projekteinstellungen" → „Projekt-ID".

Der Tarif bleibt „Spark". Ändere ihn nicht.

## 2. Web-App registrieren

1. Öffne die Startseite des Projekts.
2. Klicke auf das Symbol „</>" (Web).
3. Gib den App-Namen „Einkaufsliste" ein.
4. Hake „Auch Firebase Hosting für diese App einrichten" an.
5. Klicke auf „App registrieren".
6. Kopiere diese Werte aus dem Block `firebaseConfig`:
   - `apiKey`
   - `appId`
   - `messagingSenderId`
7. Klicke auf „Weiter" bis zum Ende. Klicke dann auf „Weiter zur Konsole".

Die Werte stehen später auch unter Zahnrad → „Projekteinstellungen" → „Allgemein" → „Meine Apps".

## 3. Google-Anmeldung aktivieren

1. Klicke links auf „Build" → „Authentication".
2. Klicke auf „Los geht's".
3. Öffne den Tab „Sign-in method" („Anmeldemethode").
4. Klicke auf „Google".
5. Schalte „Aktivieren" ein.
6. Wähle bei „Support-E-Mail für Projekt" deine E-Mail-Adresse.
7. Klicke auf „Speichern".
8. Öffne den Tab „Einstellungen" → „Autorisierte Domains".
9. Prüfe, dass `<projekt-id>.web.app` in der Liste steht.
10. Wenn sie fehlt: Klicke auf „Domain hinzufügen". Trage sie ein.

## 4. Weiterleitungs-URI erlauben

Google muss die Adresse `https://<projekt-id>.web.app/__/auth/handler` kennen. Sonst bricht die Anmeldung mit „Fehler 400: redirect_uri_mismatch" ab.

1. Öffne `https://console.cloud.google.com/apis/credentials?project=<projekt-id>`.
2. Öffne unter „OAuth 2.0-Client-IDs" den Eintrag „Web client (auto created by Google Service)".
3. Suche den Abschnitt „Autorisierte Weiterleitungs-URIs".
4. Klicke auf „URI hinzufügen".
5. Trage ein: `https://<projekt-id>.web.app/__/auth/handler`
6. Klicke auf „Speichern".

Die Änderung wirkt nach einigen Minuten.

## 5. Firestore-Datenbank erstellen

1. Klicke links auf „Build" → „Firestore Database".
2. Klicke auf „Datenbank erstellen".
3. Wähle als Standort `europe-west3 (Frankfurt)`.
4. Klicke auf „Weiter".
5. Wähle „Im Produktionsmodus starten".
6. Klicke auf „Erstellen".

Die Sicherheitsregeln musst du nicht eingeben. Sie kommen aus dem Repository und werden beim Veröffentlichen hochgeladen.

## 6. Hosting

Du musst nichts klicken. Schritt 2 hat Hosting schon eingerichtet. Die App erscheint beim ersten Veröffentlichen (Schritt 10).

## 7. Dienstkonto-Schlüssel erzeugen

1. Öffne Zahnrad → „Projekteinstellungen".
2. Öffne den Tab „Dienstkonten".
3. Wähle „Firebase Admin SDK".
4. Klicke auf „Neuen privaten Schlüssel generieren".
5. Klicke auf „Schlüssel generieren".
6. Der Browser lädt eine JSON-Datei herunter.

> **Warnung:** Die Datei ist geheim. Sie gibt Zugriff auf dein Projekt. Committe sie nie. Sende sie niemandem. Lösche sie nach Schritt 9.

## 8. Rolle für das Dienstkonto vergeben

Der Schlüssel aus Schritt 7 hat vielleicht zu wenige Rechte. Gib ihm die Rolle „Firebase Admin".

1. Öffne `https://console.cloud.google.com/iam-admin/iam?project=<projekt-id>`.
2. Suche das Konto `firebase-adminsdk-…@<projekt-id>.iam.gserviceaccount.com`.
3. Klicke beim Konto auf das Stift-Symbol („Hauptkonto bearbeiten").
4. Klicke auf „Weitere Rolle hinzufügen".
5. Wähle „Firebase Admin" (`roles/firebase.admin`).
6. Klicke auf „Speichern".

## 9. GitHub einrichten

Öffne das Repository `LeonZwittnig/Einkaufsliste` auf GitHub.

**Secret anlegen:**

1. Klicke auf „Settings".
2. Klicke auf „Secrets and variables" → „Actions".
3. Öffne den Tab „Secrets".
4. Klicke auf „New repository secret".
5. Trage bei „Name" ein: `FIREBASE_SERVICE_ACCOUNT`.
6. Öffne die JSON-Datei aus Schritt 7 in einem Texteditor.
7. Kopiere den gesamten Inhalt.
8. Füge ihn bei „Secret" ein.
9. Klicke auf „Add secret".
10. Lösche die heruntergeladene JSON-Datei.

**Variablen anlegen:**

1. Öffne den Tab „Variables".
2. Klicke auf „New repository variable".
3. Lege diese sechs Variablen einzeln an:

| Name | Wert |
| --- | --- |
| `FIREBASE_PROJECT_ID` | Projekt-ID aus Schritt 1 |
| `VITE_FIREBASE_PROJECT_ID` | Projekt-ID aus Schritt 1 |
| `VITE_FIREBASE_AUTH_DOMAIN` | `<projekt-id>.web.app` |
| `VITE_FIREBASE_API_KEY` | `apiKey` aus Schritt 2 |
| `VITE_FIREBASE_APP_ID` | `appId` aus Schritt 2 |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | `messagingSenderId` aus Schritt 2 |

Ersetze `<projekt-id>` durch deine echte Projekt-ID. Beispiel: `einkaufsliste-leon.web.app`.

## 10. Veröffentlichen

1. Führe den Code auf dem Zweig `main` zusammen (Merge oder Push).
2. Öffne auf GitHub den Tab „Actions".
3. Wähle den Lauf „Deploy".
4. Warte auf das grüne Häkchen.
5. Öffne den Lauf. Prüfe: Es steht kein Hinweis „Secret FIREBASE_SERVICE_ACCOUNT fehlt. Deploy wird übersprungen.". Ein übersprungener Lauf zeigt auch ein grünes Häkchen.
6. Öffne `https://<projekt-id>.web.app`.

Ohne neuen Push: Öffne „Actions" → „Deploy" → „Run workflow" → „Run workflow".

## 11. App auf dem Handy

**Android (Chrome):**

1. Öffne `https://<projekt-id>.web.app` in Chrome.
2. Tippe auf ⋮.
3. Tippe auf „App installieren" oder „Zum Startbildschirm hinzufügen".
4. Öffne die App über das Symbol.
5. Melde dich mit Google an.

**iPhone (Safari):**

1. Öffne `https://<projekt-id>.web.app` in Safari.
2. Tippe auf das Teilen-Symbol.
3. Tippe auf „Zum Home-Bildschirm".
4. Tippe auf „Hinzufügen".
5. Öffne die App über das Symbol.
6. Melde dich in der App mit Google an.

Die App auf dem Home-Bildschirm hat einen eigenen Speicher. Melde dich darum in ihr selbst an.

**Liste teilen:**

1. Öffne die Liste.
2. Tippe auf den Teilen-Knopf.
3. Wähle „WhatsApp".
4. Sende den Link an deine Freundin.

**Freundin mit iPhone:**

Ein Link aus WhatsApp öffnet sich in Safari. Er öffnet sich nicht in der App auf dem Home-Bildschirm.

1. Öffne den Link in Safari.
2. Melde dich mit Google an.
3. Tippe auf „Hinzufügen".
4. Öffne danach die App auf dem Home-Bildschirm.

Die Liste ist dort schon da. Sie hängt an ihrem Google-Konto.

## 12. Fehlerbehebung

| Problem | Lösung |
| --- | --- |
| „Fehler 400: redirect_uri_mismatch" | Die Weiterleitungs-URI fehlt. Trage sie ein (Schritt 4). Warte einige Minuten. Versuche es dann noch einmal. |
| Anmeldung schlägt fehl | Prüfe `VITE_FIREBASE_AUTH_DOMAIN`. Der Wert muss `<projekt-id>.web.app` sein. Prüfe die autorisierten Domains (Schritt 3). |
| Deploy-Job wird übersprungen | Das Secret `FIREBASE_SERVICE_ACCOUNT` fehlt oder ist leer. Lege es an (Schritt 9). |
| Leere weiße Seite | Eine Variable fehlt. Prüfe alle sechs Variablen (Schritt 9). Starte danach „Run workflow". |
| Deploy bricht mit „permission denied" oder „403" ab | Prüfe die Rolle in Schritt 8. Die Fehlermeldung nennt die fehlende Berechtigung. |
| Lauf bricht mit „Variable … fehlt" ab | Lege die genannte Variable an (Schritt 9). Starte „Run workflow". |
| Deploy-Job schlägt fehl | Öffne den Lauf unter „Actions". Lies die rote Meldung. Prüfe `FIREBASE_PROJECT_ID`. |
