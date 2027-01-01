# Přehraj.to TV (neoficiální)

Ovládání webu Přehraj.to dálkovým ovladačem na televizích Samsung (Tizen 3.0 a novější)
přes [TizenBrew](https://github.com/reisxd/TizenBrew). S provozovatelem Přehraj.to nemá nic společného.

## Návrh

- **Proč:** web v prohlížeči televize přehrává, ale film v něm nejde posouvat a špatně se v něm hledá.
- **Jak:** TizenBrew otevře běžný web a vloží do něj `main.js`. Ten stáhne poslední verzi aplikace `app.js`, která přidá TV obrazovky a ovládání.
- **Přihlášení:** používá se přímo formulář webu. Aplikace heslo nečte ani neukládá.
- **Co nedělá:** neobchází reklamy, předplatné ani limity webu.
- **Zvažované jiné cesty:** přehrávač s Google TV a oficiální aplikací (nutný nákup),
  převod androidové aplikace (na Tizenu nejde spustit).
- **Data v televizi:** rozkoukané filmy a poslední hledání zůstávají jen v úložišti prohlížeče.

## Úvodní obrazovka

- **Pokračovat ve sledování:** filmy rozkoukané na této televizi.
- **Právě sledované uživateli** a **Historie přehrávání:** načítají se z webu, jen po přihlášení.
- **Hlasem:** televize ukáže adresu (třeba `192.168.1.20:8199`). V telefonu na stejné Wi-Fi ji otevřete
  a název nadiktujete mikrofonem na klávesnici. Text se přijímá, jen když je okno na televizi otevřené.

## Hledání a stránka filmu

- Stejný film nahraný mnohokrát se ve výsledcích spojí do jednoho. Pozná se podle názvu souboru, roku a délky,
  takže se to občas splete. Všechny soubory ukáže tlačítko **Všechny nalezené soubory**.
- **Kvalita** se odhaduje z názvu souboru. Přehrávač vybere nejvyšší rozlišení, které web pro soubor nabízí,
  a skutečné rozlišení ukáže vedle názvu filmu.
- **Právě sledované** ukazují každý titul jednou. Série a seriály jsou pod jednou kartou, po otevření se vybere díl.
- **Obraz:** vyplnění obrazovky (výchozí, ořízne okraje), celý film s pruhy, nebo ještě větší přiblížení pro filmy,
  které mají pruhy přímo ve videu. Jde přepnout i během filmu v nabídce (▼).
- **Popis** je z české Wikipedie, plakát z anglické. Hodnocení, herce, lepší plakáty a tipy na úvodní stránce přidá databáze
  [TMDB](https://www.themoviedb.org) přes prostředníka na Cloudflare, který má klíč
  a dostává názvy filmů, na které se aplikace ptá. Neukládá je. Když neodpovídá, jde vložit vlastní klíč (**Připojit plakáty**),
  ten zůstává jen v úložišti prohlížeče televize.

Aplikace používá TMDB API, ale TMDB ji neschválila ani nepodporuje.

### Když celý název nic nenajde

Aplikace zkusí začátek názvu, původní název, části kolem dvojtečky a hlavní slova. Snese jeden překlep i jinou koncovku.
Na Přehraj.to pošle nejvýš dva dotazy navíc, protože web při mnoha dotazech za sebou přestane odpovídat. Když si není jistá, ukáže **nejpodobnější nálezy**.

### Filtr

Tlačítko **Filtr** v horní liště vybírá filmy podle žánru nebo podle herce. Herce jde najít jménem, hlasem nebo v seznamu s fotkami.
Po výběru herce se ukážou jeho filmy s rokem, řadí se od nejnovějších nebo od nejznámějších. Seriály v něm nejsou.
**Listovat filmy** ukazuje celou databázi jako řadu plakátů s popisem filmu, na kterém se stojí. Jde řadit a zúžit podle žánru, období a na české filmy.
**Překvap mě** nabídne známější filmy v náhodném pořadí.
Seznamy dodává databáze TMDB, film se pak hledá na Přehraj.to a Webshare. Dětský profil dostane jen filmy, které mu věkem patří.

## Seriály

Hledání seriálu ukáže jednu stránku se sériemi a díly popořadě. Díly každé série se dohledají na webu po jejím otevření.
Pozná se zápis S05E03, 5x03 nebo 5. série 3. díl. Díly bez čísla série zůstávají mezi ostatními nálezy.

## Ovládání seznamů

- Šipky přecházejí mezi filmy, **OK** film pustí.
- **Zpět** kdekoliv v seznamu skočí rovnou na pole hledání, šipka dolů pak vrátí na stejný film.
- **Zpět** na horní liště vede na úvodní obrazovku, z úvodní obrazovky aplikaci ukončí.

## Ovládání filmu

| Tlačítko | Co dělá |
|---|---|
| ◀ ▶ | posun o 10 s, při držení stále rychleji |
| 0–9 | skok na 0–90 % filmu |
| OK | pauza / přehrát |
| ▼ | nabídka: od začátku, kvalita, obraz, titulky |
| Zpět | konec filmu, pozice se uloží |

## Záznam činnosti

Aplikace si v televizi ukládá, co se dělo: spuštění, přehrávání, skoky ve filmu, čekání na data, reklamy a chyby.
Otevřete ho v telefonu nebo počítači ve stejné síti na `http://IP-TELEVIZE:8199/log`. Vidí ho každý v domácí síti,
proto v něm nejsou názvy filmů, hledaná slova ani údaje o účtu. Drží se posledních zhruba 200 tisíc znaků.

## Instalace

1. Počítač a televize musí být ve stejné síti.
2. Na televizi otevřete **Apps**, zadejte na ovladači **12345**, zapněte **Developer mode**,
   vyplňte IP adresu počítače a televizi restartujte.
3. Na počítači spusťte [TizenBrew Installer](https://github.com/reisxd/TizenBrewInstaller/releases/latest)
   a zvolte **Install TizenBrew**.
4. Na televizi znovu otevřete nastavení z kroku 2, IP adresu změňte na `127.0.0.1` a televizi restartujte.
   Bez toho TizenBrew moduly nespustí.
5. V TizenBrew na televizi stiskněte zelené tlačítko (správce modulů), zvolte **Přidat GitHub modul**
   a zadejte `mbiolek/prehrajto-tv@0.4.1`.
   Číslo je důležité, bez něj může televize dostat zastaralou kopii. Novější verze aplikace si pak stahuje sama.

## Profily

Tlačítkem **Profily** na úvodní obrazovce založíte další diváky. Každý má vlastní rozkoukané filmy, historii a hledání. Každý profil může mít obrázek a barvu, nebo vlastní fotku, kterou přidá správce v mobilu. Aplikace se pak po spuštění zeptá, kdo se dívá.
Dětský profil (do 7, 12 nebo 15 let) ukazuje jen tituly, u kterých databáze TMDB zná věkové hodnocení. Volba **Vše kromě 18+** skryje jen filmy s hodnocením 18+, videa poznaná podle názvu a sekci 18+; tituly bez hodnocení ukáže. Soubor pojmenovaný jako jiný film ale aplikace nepozná.
Přechod k dospělým lze chránit čtyřmístným PINem. Zapomenutý PIN jde zrušit jen vymazáním dat aplikace, tím se smažou i profily a přihlášení.
Profily i jejich fotky se přes správu přenášejí mezi zařízeními rodiny. Historie a PIN zůstávají v zařízení.

## Odkud se přehrává, 18+ a doporučení

S připojeným Webshare mají nalezené filmy značku zdroje. Pod tlačítkem **Účty** jsou oba účty a **Odkud se přehrává**: podíl obou webů po měsících, seznam filmů, které na Webshare chyběly, a vypínač Přehraj.to. Kdo se díval, se nezapisuje.
Sekce **18+** se otevírá vždy jen s PINem, v dětském profilu není. Bez hledání nabízí nejnovější a nejlépe hodnocená videa. Naposledy zhlédnuté se ukazuje jen v ní, do historie, přehledu ani záznamu se nedostane. Webshare má pro ni vlastní kategorii, na Přehraj.to se pozná jen podle slov v názvu.
**Mohlo by se vám líbit** vychází z posledních filmů profilu a z databáze TMDB. Názvy se posílají jen kvůli hledání do TMDB a na Webshare.

## Webshare

Kdo má předplatné [Webshare](https://webshare.cz), může svůj účet připojit pod tlačítkem **Účty**. Aplikace pak hledá na obou webech najednou.
Přednost má Webshare, soubor z Přehraj.to se nabídne jako záloha, nebo první, když na Webshare film chybí či tam není česky ani slovensky.
Heslo se neukládá. Přihlašovací značka zůstává v úložišti prohlížeče televize pro web Přehraj.to, kam technicky dosáhnou i jeho skripty.

## Přihlášení rodiny a správa v mobilu

Nově nainstalovaná aplikace se nejdřív zeptá na jméno a heslo rodiny, které vydá správce ve své správě v mobilu. Kdo ji používal už dřív, může pokračovat bez přihlášení a rodinu přidat v Účty → Přihlášení rodiny.
Správce vidí profily, počty přehrání, stav účtů a záznam chyb. Názvy filmů, hledaná slova, PIN ani hesla k účtům se mu neposílají. Popis je v `prehrajto-sprava/NAVOD.md`.
