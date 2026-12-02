# Meridian · Știrile lumii, la fiecare 6 ore

O aplicație de știri pentru **moldaviagroup.com/aplicatii**. De patru ori pe zi, un robot gratuit (GitHub Actions):

1. citește 57 de fluxuri de la aproape 40 de redacții internaționale (BBC, The Guardian, New York Times, Al Jazeera, DW, Nature, OMS, NASA, ESA și altele);
2. grupează articolele care vorbesc despre același subiect și le ordonează după **câte redacții îl relatează**, **autoritatea sursei** și **cât de proaspăt este**;
3. le împarte în 9 categorii: Război & securitate, Politică, Financiar, Știință, Sănătate, Geografie & planetă, Istorie & arheologie, Tehnologie & AI, Spațiu;
4. le traduce în română, le plasează pe harta lumii și adaugă cursul BNR, piețele, bitcoinul și „Azi în istorie";
5. publică pagina actualizată.

Nu ai nevoie de server, de bază de date sau de cunoștințe de programare. Totul e gratuit.

---

## Instalare (aproximativ 10 minute)

### 1. Creează un cont GitHub
Pe [github.com](https://github.com) → **Sign up** (gratuit).

### 2. Creează depozitul
1. Sus în dreapta: **+** → **New repository**.
2. Nume: `meridian` · bifează **Public** → **Create repository**.
3. Pe pagina nouă apasă **uploading an existing file**.
4. Dezarhivează `meridian.zip` și trage în pagină **tot conținutul** folderului (`index.html`, `news.json`, `README.md`, folderele `scripts` și `.github`).
   - Pe Mac, folderul `.github` e ascuns: în Finder apasă **Cmd + Shift + .** ca să-l vezi.
   - Dacă nu reușești să-l încarci, vezi pasul 2b.
5. Jos: **Commit changes**.

**2b. (doar dacă folderul `.github` nu s-a încărcat)** → **Add file** → **Create new file** → la nume scrie exact `.github/workflows/stiri.yml` → lipește conținutul fișierului `stiri.yml` din arhivă → **Commit changes**.

### 3. Pornește publicarea
1. În depozit: **Settings** → **Pages** → la **Source** alege **GitHub Actions**.
2. **Settings** → **Actions** → **General** → jos, la **Workflow permissions**, alege **Read and write permissions** → **Save**.

### 4. Prima ediție
**Actions** → în stânga **Ediție nouă de știri** → **Run workflow** → **Run workflow**.
După 1–3 minute, aplicația e live la:

```
https://NUMELE-TAU-GITHUB.github.io/meridian/
```

De acum înainte se actualizează singură la **02:07, 08:07, 14:07 și 20:07** (ora României, iarna; vara cu o oră mai târziu). Până la prima rulare vezi o ediție demonstrativă.

---

## Integrarea pe moldaviagroup.com

### Varianta A · recomandată: card cu „Deschide", ca la celelalte aplicații
Adaugă în pagina `/aplicatii` un card nou cu butonul **Deschide** care duce la adresa de mai sus. Aplicația se deschide pe tot ecranul, exact ca „Cât îmi rămâne?", ecoConform sau UWork.

### Varianta B · aplicația încorporată direct în pagină
Lipește în pagină (într-un bloc HTML / „Embed code"):

```html
<iframe src="https://NUMELE-TAU-GITHUB.github.io/meridian/"
        title="Meridian · Știrile lumii"
        style="width:100%;height:100vh;min-height:720px;border:0;border-radius:12px"
        loading="lazy"></iframe>
```

### Cum o adaugi cu ChatGPT
Pentru că site-ul tău e construit cu ChatGPT, deschide fișierul **`PROMPT-ChatGPT.md`**, înlocuiește adresa și lipește textul în conversația în care lucrezi la site. ChatGPT va adăuga cardul (și, dacă vrei, varianta încorporată) în stilul paginii tale.

### Opțional: adresă proprie (ex. `stiri.moldaviagroup.com`)
**Settings → Pages → Custom domain** → scrie `stiri.moldaviagroup.com`. Apoi, la firma unde ai domeniul, adaugă o înregistrare **CNAME**: `stiri` → `NUMELE-TAU-GITHUB.github.io`.

---

## Traduceri mai bune cu AI (opțional)

Implicit, titlurile și rezumatele sunt traduse automat, gratuit. Pentru traduceri naturale și rezumate scrise de AI:

1. **Settings** → **Secrets and variables** → **Actions** → **New repository secret**.
2. Nume `ANTHROPIC_API_KEY` (Claude) sau `OPENAI_API_KEY` (ChatGPT) · valoarea = cheia ta API.

Volumul e de aproximativ 30.000 de tokeni pe ediție (cam 4 milioane pe lună). Costul depinde de model: verifică pagina de prețuri a furnizorului. Modelul se poate schimba din **Variables** cu o variabilă `AI_MODEL`.
Ca să dezactivezi complet traducerea: variabila `TRANSLATE` = `off`.

---

## Personalizare

| Ce vrei | Unde |
|---|---|
| Să adaugi sau să scoți surse | `scripts/sources.mjs` (sunt și exemple de surse românești) |
| Câte știri pe categorie | `PER_CATEGORY` în `scripts/sources.mjs` |
| Culorile categoriilor | `CATS` în `index.html` |
| Ora edițiilor | linia `cron` din `.github/workflows/stiri.yml` |
| O ediție imediat | **Actions → Ediție nouă de știri → Run workflow** |

---

## Întrebări frecvente

**Ce se întâmplă dacă o sursă nu răspunde?** E sărită; ediția se face din celelalte. Dacă la o rulare răspund prea puține surse, rămâne ediția precedentă.

**De ce la :07 și nu la ora fixă?** La ora fixă serverele GitHub sunt aglomerate și rulările întârzie. Și așa, o ediție poate apărea cu câteva minute mai târziu.

**GitHub mi-a trimis un e-mail că a oprit fluxul programat.** Se întâmplă rar, la depozitele fără activitate 60 de zile. Intră la **Actions** și apasă **Enable workflow**.

**Cui aparțin știrile?** Titlurile și rezumatele aparțin publicațiilor; fiecare știre duce la articolul original, ca la orice agregator de știri.

**Pot rula colectorul pe calculatorul meu?** Da, cu [Node.js](https://nodejs.org) 20 sau mai nou: `node scripts/fetch-news.mjs`. Apoi deschide `index.html` printr-un server local (de ex. `npx serve`).

---

*Meridian · o aplicație Moldavia Group*
