# Bakudex — specyfikacja

Prywatna aplikacja do śledzenia kolekcji Bakuganów na podstawie oglądanego anime.
Dane wprowadzane ręcznie podczas oglądania: w którym odcinku wystąpił który Bakugan i w jakim atrybucie.

## Stack
- Vite + React + TypeScript
- Supabase (Postgres, Auth, Storage)
- Hosting: GitHub Pages
- Mobile-first: dane wpisywane głównie na telefonie podczas oglądania

## Pojęcia
- **Bakugan (bakugan)**: model Bakugana, np. Mantris, Dragonoid. Ewolucje są osobnymi Bakuganami (np. Delta Dragonoid). W tej samej tabeli są też Battle Gear i Trapy, rozróżniane polem `type`.
- **Wariant (variant)**: para Bakugan + atrybut, np. Mantris Darkus.
- **Wystąpienie (appearance)**: wariant widziany w konkretnym odcinku.
- **Egzemplarz (owned item)**: Bakugan, który fizycznie posiadam.
- **Typ**: `bakugan` | `battle_gear` | `trap`. Każdy typ ma osobne liczniki.
- **Atrybuty**: `pyrus`, `aquos`, `subterra`, `haos`, `darkus`, `ventus`.
- **Wykończenie**: `standard` / `translucent`. Każdy egzemplarz to osobna pozycja (osobny kafelek, cena, notatka). Translucent nie występował w anime, więc jest zawsze **Dodatkowy**: liczy się do Base setu (posiadam Bakugana), ale nie do żadnego Master setu (odcinek, seria, Skompletowane w Dexie). Master set liczy tylko egzemplarze Standard (`isStandard()` w `computeProgress.ts`).
- **Statusy w UI**: tylko **Aktywny** / **Dodatkowy** (dla Bakugana i dla wariantu; „Do zdobycia” = Aktywny). `not_released` zostaje w enumie bazy i w logice, ale nie jest oferowany; gdyby się pojawił, UI pokazuje go jako „Dodatkowy”.
- **Dodatkowe**: w UI tak nazywa się status `curiosity` (Bakugan / wariant „Dodatkowy”, sekcja i zakładka „Dodatkowe”). W tej specyfikacji i w kodzie zostaje dawna nazwa „ciekawostka” / `curiosity`.

## Schemat bazy (Supabase / Postgres)

Każda tabela ma `user_id uuid references auth.users` + RLS `user_id = auth.uid()` oraz `created_at timestamptz default now()`.

### series
| kolumna | typ | uwagi |
|---|---|---|
| id | uuid pk | |
| name | text | np. "Battle Brawlers" |
| sort_order | int | kolejność wyświetlania |
| episode_count | int | znana z góry liczba odcinków |
| image_path | text null | obrazek na kafelek serii |

Odcinki synchronizuje trigger `series_sync_episodes`:
- utworzenie serii → odcinki 1..`episode_count`;
- zwiększenie `episode_count` → dokłada brakujące odcinki;
- zmniejszenie → usuwa końcowe odcinki, ale jest blokowane, jeśli któryś z nich ma wystąpienia.

Seed (zweryfikowane, wpisane do bazy przez `supabase/seed_series.sql`):
- Battle Brawlers: 52
- New Vestroia: 52
- Gundalian Invaders: 39
- Mechtanium Surge: 46

### episodes
| kolumna | typ | uwagi |
|---|---|---|
| id | uuid pk | |
| series_id | uuid fk → series | on delete cascade |
| number | int | unique (series_id, number) |
| title | text null | opcjonalnie |
| watched | bool default false | ręcznie zaznaczane |

### bakugans
| kolumna | typ | uwagi |
|---|---|---|
| id | uuid pk | |
| name | text | unique per user bez rozróżniania wielkości liter (`lower(name)`), słownik do autouzupełniania |
| type | enum `bakugan` / `battle_gear` / `trap` | default `bakugan` |
| status | enum `active` / `not_released` / `curiosity` | default `active`; status całego Bakugana |
| image_path | text null | ikonka Bakugana (fallback dla wariantów bez zdjęcia) |
| notes | text null | |

### variants
| kolumna | typ | uwagi |
|---|---|---|
| id | uuid pk | |
| bakugan_id | uuid fk → bakugans | |
| attribute | enum atrybutów | unique (bakugan_id, attribute) |
| status | enum `to_collect` / `not_released` / `curiosity` | default `to_collect` |
| image_path | text null | ścieżka w Supabase Storage |
| is_favorite | bool default false | zakładka Ulubione |
| notes | text null | **nieużywane w UI** (notatka jest przy pozycji / egzemplarzu); kolumna zostaje w bazie |

Wariant tworzony jest automatycznie przy pierwszym wystąpieniu albo pierwszym egzemplarzu danej pary. Można go też dodać ręcznie w szczegółach Bakugana („+ Wariant”), np. żeby oznaczyć gwiazdką wariant spoza anime, którego jeszcze nie mam.
To, że wariant jest „z anime”, wynika z istnienia co najmniej jednego wystąpienia. Nie ma do tego osobnej flagi.

### appearances
| kolumna | typ | uwagi |
|---|---|---|
| id | uuid pk | |
| episode_id | uuid fk → episodes | on delete cascade |
| variant_id | uuid fk → variants | |
| note | text null | np. czyj to Bakugan |

unique (episode_id, variant_id): ten sam wariant liczy się w odcinku raz.

### owned_items
| kolumna | typ | uwagi |
|---|---|---|
| id | uuid pk | |
| variant_id | uuid fk → variants | może być wariant spoza anime |
| g_power | int null | **nieużywane**: G-power nie jest śledzony (aplikacja służy do kolekcjonowania); kolumna pusta, zostaje w bazie |
| finish | enum `standard` / `translucent` | informacyjnie, default `standard` |
| price | numeric(10,2) null | PLN, opcjonalnie |
| notes | text null | |
| image_path | text null | własne zdjęcie |

Kilka egzemplarzy tego samego wariantu jest dozwolone. Do procentów liczy się raz.

**Posiadanie jest globalne**: egzemplarz jest przypięty do wariantu, a nie do odcinka. Gdy dodaję wystąpienie wariantu, który już mam, w nowym odcinku, od razu liczy się jako posiadany. Nie wpisuje się go ponownie.

### Usuwanie
- Usunięcie Bakugana kasuje jego warianty, a usunięcie wariantu kasuje jego wystąpienia (`on delete cascade`).
- `owned_items.variant_id` ma `on delete restrict`: wariantu ani Bakugana nie da się usunąć, dopóki istnieje egzemplarz. Chroni to kolekcję przed przypadkowym skasowaniem; najpierw trzeba usunąć egzemplarze.

## Logika postępu

Główna zasada: użytkownik tylko dodaje posiadane egzemplarze, a wszystkie procenty przeliczają się automatycznie.

Zakresy i widoczne liczniki (osobno dla każdego typu):
- **Odcinek**: tylko **master set** (dokładne warianty z tego odcinka), np. 1/2 = 50%.
- **Seria**: **Base set** („Bakugany z serii”: unikalne Bakugany, posiadane w dowolnym atrybucie) + **Master set** („Bakugany z anime”: unikalne warianty, czyli Bakugan w dokładnie tym atrybucie, w którym wystąpił w serii).
- **Ogółem**: set (unikalne Bakugany) + master set (unikalne warianty z anime ze wszystkich serii).

### Udział wariantu w liczeniu
Status Bakugana i status wariantu łączą się w jeden (`participation()`):
- `not_released` na którymkolwiek poziomie → wariant wykluczony ze wszystkiego, także z ciekawostek;
- w przeciwnym razie `curiosity` na którymkolwiek poziomie → ciekawostka;
- w przeciwnym razie → wariant liczony.

### Zaliczony odcinek
Reguły stosowane osobno dla każdego typu:
- Odcinek z liczonymi wariantami jest zaliczony, gdy master set odcinka = 100% (niezależnie od `watched`).
- Odcinek bez liczonych wariantów danego typu (pusty, same ciekawostki / not_released albo tylko warianty innego typu) jest zaliczony **wtedy i tylko wtedy, gdy jest obejrzany**.
- Obejrzany odcinek bez żadnych wystąpień jest zaliczony (a nie „nieuzupełniony”): zaznaczenie obejrzenia oznacza, że wpisywanie jest skończone.

Status odcinka: `unfilled` („nieuzupełniony”) = brak wystąpień jakiegokolwiek typu i nieobejrzany; `completed` = zaliczony; `in_progress` = pozostałe. „Nieuzupełniony” patrzy na wszystkie typy, więc odcinek z samymi Bakuganami w widoku Battle Gear jest „w toku” (albo zaliczony po obejrzeniu), a nie „nieuzupełniony”.
- Zaliczenie odcinka wyróżnia odcinek na liście. Liczba zaliczonych odcinków (`completedEpisodes`) jest liczona, ale nie jest pokazywana jako licznik serii (zmiana na prośbę użytkownika: master set serii = unikalne warianty, nie odcinki).
Domyślnie widoczny jest typ `bakugan`. Battle Gear i Trapy mają osobne liczniki.

Wejście: wystąpienia w zakresie → zbiór wariantów V oraz zbiór ich Bakuganów.

### Set (główny procent: Bakugany)
- Mianownik: unikalne Bakugany, które mają w zakresie co najmniej jeden **liczony** wariant (`variant.status = to_collect` i `bakugan.status = active`). Bakugan widziany w zakresie wyłącznie jako ciekawostka albo `not_released` nie wchodzi do setu.
- Licznik: te z nich, dla których istnieje **dowolny** egzemplarz tego Bakugana (dowolny atrybut, także spoza anime, także wariantu-ciekawostki lub `not_released`).

### Master set odcinka (warianty z anime)
Te same wzory, policzone dla całej serii (albo ogółem), dają master set serii: unikalne warianty z anime.
- Mianownik: unikalne warianty z wystąpień w zakresie, gdzie `variant.status = to_collect` i `bakugan.status = active`.
- Licznik: te z nich, dla których istnieje egzemplarz **dokładnie tego wariantu**.

### Ciekawostki
- Warianty z wystąpień w zakresie, gdzie `variant.status = curiosity` lub `bakugan.status = curiosity`.
- Nie liczą się do procentów. Wyświetlany jest licznik „Ciekawostki: N (posiadane M)”.
- Status zmieniany ręcznie: po zakupie użytkownik przełącza na `to_collect` i wariant zaczyna się liczyć.

### not_released
- Wyklucza wariant (albo cały Bakugan) ze wszystkich mianowników i z ciekawostek. Ma pierwszeństwo przed `curiosity`.

### Postęp oglądania
- Seria: `watched` / `episode_count`.
- Odcinek bez wystąpień i nieobejrzany: wyświetl „nieuzupełniony” zamiast 0%.
- Uwaga UX: liczba celów rośnie w trakcie oglądania, więc procent kolekcji może spadać. Postęp oglądania pokazywać obok.

### Implementacja
Danych jest mało (setki rekordów), więc wystarczy pobrać je raz i liczyć po stronie klienta w czystych, przetestowanych funkcjach (`computeProgress(scope, data)`). Dla funkcji liczących postęp napisać testy jednostkowe (Vitest) dla przypadków z sekcji „Przypadki testowe”.

Zrealizowane w `src/progress/`: `computeProgress(scope, data, type = 'bakugan')`, gdzie `scope` to `episode` / `series` / `overall`. Wejście to wycinki wierszy z bazy (snake_case, bez mapowania). Liczniki mają postać `{ owned, total }`; `percent()` zaokrągla w dół (199/200 → 99%) i zwraca `null` przy `total = 0`.

Dex liczy `computeDex(data, filters)` w `src/dex/` (z testami). Rozstrzygnięte: Bakugan, którego wszystkie warianty z anime są ciekawostkami, nie liczy się ani do Złapanych, ani do Skompletowanych (tak jak set); w siatce jest widoczny z numerem i dopiskiem „ciekawostka”. Bakugan `not_released` (albo z samymi niewydanymi wariantami z anime): widoczny, bez numeru, poza licznikami. Bakugany bez wystąpień: grupa „Spoza anime”, bez numeru, poza licznikami.

## Ekrany
Inspiracja: aplikacja Dex do Pokémonów (lista setów z paskami, nagłówek setu z donutem, Pokédex z ikonkami).
Wymaganie stałe: dodanie egzemplarza natychmiast aktualizuje wszystkie liczniki.

### Dolny pasek (4 zakładki + przycisk dodawania)
Serie · Dex · [kulka] · Kolekcja · Ulubione, każda zakładka z ikonką (SVG w `TabIcons.tsx`). Na środku wystający okrągły przycisk z zamkniętą kulką w stylu zamkniętego Helix Dragonoida użytkownika (czerwona kula, grzbiet, żółte skrzydła V, srebrny element; uproszczona ikonka SVG, nie kopia zabawki) z małym „+” otwiera formularz dodawania pozycji z każdego ekranu (zastąpił pływający „+” w Kolekcji). Ustawienia pod ikoną zębatki w prawym górnym rogu: ikonki atrybutów; włączanie liczników Battle Gear / Trapów (zapisywane w `localStorage` urządzenia; pokazują set i zaliczone odcinki danego typu na ekranach Serie / Seria / Odcinek); eksport kopii (plik JSON ze wszystkimi tabelami, bez samych zdjęć); wylogowanie.

### Widok desktop (przeglądarka, szerokość ≥ 900 px)
Ten sam kod i te same ekrany, inny układ (`@media (min-width: 900px)` w `index.css` + `useDesktop()` w `src/lib/useDesktop.ts`, ten sam próg):
- zamiast górnego paska i dolnego menu stałe boczne menu (`.sidebar` w `AppLayout`): nazwa, przycisk „Dodaj do kolekcji” z kulką, zakładki, Ustawienia na dole;
- treść wyśrodkowana (max ok. 1180 px, od 1400 px szerzej), większa czcionka; miniaturki ≥ 40 px rysowane 1,5× większe (`VariantThumb`);
- Serie: kafelki w 2 kolumnach (od 1400 px w 3); Seria i Odcinek: podsumowanie w lewej kolumnie (przyklejone), lista po prawej (`.split`); wystąpienia i Ulubione w 2 kolumnach; Dex i Kolekcja: szersza siatka (auto-fill); szczegóły Bakugana: warianty w 2 kolumnach;
- panele (`BottomSheet`) jako okno na środku ekranu; efekty hover.

### 1. Serie (ekran startowy)
- Lista kafelków: obrazek serii, nazwa, „X of Y” + pasek postępu **setu** (unikalne Bakugany).
- Seria ukończona (set 100%): licznik i pasek wyróżnione kolorem + odznaka (gwiazdka).
- Pod paskiem drobno: postęp oglądania (np. „obejrzane 18/52”).

### 2. Seria (po wejściu)
- Nagłówek: duża liczba „X z Y” + podpis **„Base set · Bakugany z serii”** + donut z procentem setu. Przy obu licznikach (Base set, Master set) ikonka ⓘ rozwijająca wyjaśnienie, jak są liczone.
- Pod nim paski:
  - **Master set** („Bakugany z anime”): posiadane unikalne warianty z anime X/Y (tylko ten jeden pasek; bez osobnego paska zaliczonych odcinków).
- Poniżej lista odcinków: numer, tytuł, „X of Y” + pasek **master setu odcinka**; odcinek zaliczony wyróżniony jak ukończona seria; odcinek bez wpisów → „nieuzupełniony”.

### 3. Odcinek
- Nagłówek: master set odcinka „X of Y” + pasek.
- Dodawanie wystąpienia: wyszukiwarka Bakugana z autouzupełnianiem (lub utworzenie nowego) → 6 przycisków atrybutów → gotowe. Cel: kilka sekund na wpis.
- Druga opcja: „Wykryj Bakugany w tekście” (dawniej „Wklej opis walk”) — wklejony tekst z Bakugan wiki, parser (`src/import/parseBrawlText.ts`) wykrywa pary „Atrybut Nazwa” (pomija karty bram typu „Pyrus Normal”), potem lista do zatwierdzenia z oznaczeniem „nowy” / „już w odcinku”. Ręczne dodawanie nie wymaga zatwierdzania.
- Lista wystąpień liczonych do procentu (miniaturka, nazwa, atrybut):
  - **posiadane**: pełne kolory + zaznaczony tick;
  - **brakujące**: miniaturka w odcieniach szarości (`filter: grayscale(1)`), półprzezroczysta (`opacity` ok. 0.4) + pusty tick;
  - kliknięcie pustego ticka = szybkie dodanie pozycji Standard tego wariantu (cena do uzupełnienia później); kliknięcie zaznaczonego otwiera edycję tej pozycji (bez przypadkowego usuwania).
- Poniżej sekcja **Ciekawostki**: zdjęcie, nazwa, atrybut, notatka.
- Przełącznik „obejrzany”.

### 4. Dex
- Wyszukiwarka + filtry: typ (jeden naraz, domyślnie Bakugan), seria (dowolne wystąpienie w serii, nie tylko debiut), atrybut (ma wariant w tym atrybucie; OR), ulubione (ma wariant z gwiazdką). Podsumowanie i nagłówki grup liczone dla przefiltrowanej listy. Etykiety typów w filtrach w liczbie pojedynczej („Bakugan”, „Battle Gear”, „Trap”).
- Karta podsumowania:
  - **Złapane**: Bakugany posiadane w dowolnym atrybucie / wszystkie (= set ogółem) + donut;
  - **Skompletowane**: Bakugany, których wszystkie warianty z anime posiadam / wszystkie.
- Siatka 3 kolumny, grupowana po serii debiutu, z nagłówkiem grupy „Battle Brawlers — X of Y”.
- Kafelek: ikonka, nazwa, numer `#N` (kolejność debiutu: seria → odcinek → kolejność dodania; numeracja osobna dla każdego typu, liczona przed filtrowaniem), ikonki atrybutów wariantów z anime (nieposiadane wyszarzone), gwiazdka = skompletowany. Niezłapane: szarość + przezroczystość jak w odcinku.
- Szczegóły Bakugana (kolejność: typ, status, warianty, wystąpienia, notatka): każdy wariant ma status (Aktywny / Dodatkowy), gwiazdkę i listę pozycji (egzemplarzy) z ikonką wykończenia, ceną i notatką edytowanymi od razu (zapis po wyjściu z pola) + przyciski „+ Standard” / „+ Translucent”; „›” przy pozycji otwiera panel egzemplarza (zdjęcie, usuwanie). Dex zastępuje osobny ekran katalogu.

### 5. Kolekcja
- Siatka miniaturek posiadanych egzemplarzy (jeden kafelek = jeden egzemplarz), filtry: atrybut, typ, wykończenie, seria. Sortowanie: najnowsze, nazwa, cena.
- Filtry: OR w obrębie grupy, AND między grupami. Seria = warianty, które wystąpiły w odcinkach tej serii; opcja „Spoza anime” = warianty bez wystąpień.
- Podsumowanie (liczone dla przefiltrowanych): liczba egzemplarzy, unikalne warianty, suma `price`.
- Przycisk „+” do dodania pozycji (wyszukiwarka Bakugana, przy nowym wybór typu → atrybut → wykończenie z ikonkami, cena, notatka → „Dodaj”). Status wynika z wykończenia: Standard = Aktywny, Translucent = Dodatkowy. Ikonki wykończenia: Standard = pełna złota kulka, Translucent = turkusowa „szklana” kulka (`FinishIcon`); na kafelku w lewym górnym rogu.
- Kafelek w Kolekcji, zaznaczony tick w odcinku (pozycja Standard) i „›” przy pozycji w szczegółach Bakugana otwierają **tę jedną pozycję** (`PositionSheet`, tryb `preview`): podgląd (`PreviewCard`, duże zdjęcie, nazwa, atrybut, Aktywny / Dodatkowy, wykończenie, cena, notatka), pod nim w jednym rzędzie boxy „Edytuj Bakugana” (strona `#/bakugan/:id`), „Usuń pozycję” (dwuetapowe; przy ostatniej pozycji Standard ostrzeżenie); gwiazdka ulubionych na początku rzędu, z dala od „Usuń”. Bez osobnego „Edytuj pozycję” (na prośbę użytkownika: dublowało się z edycją Bakugana). „›” przy pozycji w szczegółach Bakugana otwiera ten sam panel w trybie `edit`: status (Standard: Aktywny / Dodatkowy wariantu; Translucent: zawsze Dodatkowy), wykończenie, cena, notatka, „Zapisz”, „Usuń pozycję”. W szczegółach Bakugana cena i notatka pozycji to dwa pola tej samej szerokości jedno pod drugim.
- Kliknięcie wystąpienia w odcinku (`AppearanceSheet`): taki sam podgląd (posiadane wykończenia albo „nie posiadasz”; notatka wystąpienia edytowana w miejscu po kliknięciu ✎), potem „Edytuj Bakugana”, „Usuń z odcinka” i gwiazdka.

### 6. Ulubione
- Podzakładki: **Ulubione** (`is_favorite`) i **Dodatkowe**: sekcja „Translucent” (wszystkie egzemplarze Translucent) + warianty-ciekawostki z odcinków. Bez procentów.

## Zdjęcia
- Supabase Storage, prywatny bucket, wyświetlanie przez signed URLs.
- Ikonki: zdjęcie wariantu, a jeśli go brak, zdjęcie Bakugana (`bakugans.image_path`). Kafelek w Kolekcji: zdjęcie egzemplarza → wariantu → Bakugana. Bez zdjęcia: kafelek w kolorze atrybutu z inicjałem. Ramka w kolorze atrybutu, symbol atrybutu w rogu.
- Ścieżki w buckecie `images`: `{user_id}/{series|bakugans|variants|owned}/{uuid}.webp` (miniaturka, zapisana w `image_path`) i `…/{uuid}_full.webp` (podgląd 1024 px, ścieżka wyliczana). Nazwy unikalne przy każdym wgraniu; stare pliki kasowane przy zmianie / usunięciu zdjęcia i przy usuwaniu Bakugana / egzemplarza (kaskada w bazie nie obejmuje Storage).
- Zdjęcie nie jest przycinane (wyświetlane z `object-fit: contain`). Przeglądarki bez kodowania WebP zapisują PNG.
- Nowe zdjęcia Bakugana i wariantu są przy zapisie lekko wyostrzane (`sharpen()` w `src/images/sharpen.ts`, unsharp mask po zmniejszeniu: 0.45 dla miniaturki, 0.3 dla podglądu).
- Automatyczne wycinanie tła (zamiana na białe) było i zostało usunięte na prośbę użytkownika (działało źle). Nie dodawać ponownie bez prośby.
- Ikonki atrybutów (symbole z wiki, wgrywane w Ustawieniach albo przez agenta: `npx supabase storage cp --experimental --yes --remote <plik> ss:///images/<user_id>/attributes/<atrybut>-<uuid>.png`): tylko w Storage, `{user_id}/attributes/{atrybut}-{uuid}.webp`, bez tabeli; obowiązuje najnowszy plik. Nie commitować grafik z Bakugana do repozytorium (publiczne).
- Podpisane linki (ważne 7 dni) cache'owane w `localStorage`, żeby przeglądarka mogła trzymać zdjęcia w cache; czyszczone przy wylogowaniu.
- Miniaturki generowane w przeglądarce przed uploadem (canvas → WebP, ok. 256 px, ~20–40 KB). Nie używać Supabase Image Transformations (płatne). Opcjonalnie zachować też większą wersję (np. 1024 px) do podglądu.
- Listy do zaznaczania pokazują miniaturki; lazy loading.
- Aplikacja za logowaniem (Supabase Auth, jeden użytkownik). Zdjęcia z internetu tylko do prywatnego użytku.

## Przypadki testowe (logika postępu)
1. Odcinek: Mantris Darkus + Mantris Pyrus; dodaję Mantris Haos → set serii/ogółem rośnie (mam Bakugana Mantris), master odcinka 0/2 bez zmian.
2. Zamiast Haos dodaję Mantris Pyrus → rośnie set serii/ogółem i master (odcinek 1/2, seria, ogółem).
3. Mantris w 5 odcinkach serii → w serii liczy się jako 1 Bakugan.
4. Mantris Darkus oznaczony `curiosity` (z pkt 2) → master odcinka 1/1, ciekawostki 1 (posiadane 0).
5. Wariant `not_released` → nie występuje w żadnym mianowniku ani w ciekawostkach.
6. Bakugan `curiosity` → wypada z setu i master setu, jego warianty trafiają do ciekawostek.
7. Dwa egzemplarze Mantris Darkus (standard + translucent) → liczą się jako jeden.
8. Battle Gear nie wpływa na liczniki typu `bakugan`.
9. Odcinek bez wystąpień (nieobejrzany) → status „nieuzupełniony”.
10. Odcinek 1: Dragonoid Pyrus + Mantris Darkus; posiadam oba → odcinek 100%, master set serii 2/2 (zaliczone odcinki 1/52).
11. Odcinek obejrzany, bez liczonych wariantów → zaliczony.
12. Ten sam wariant w odcinkach 1 i 2, posiadam go, a odcinek 2 ma jeszcze jeden nieposiadany wariant → zaliczony tylko odcinek 1.

## Kolejność implementacji
1. ✅ Projekt Vite + Supabase, auth, migracje schematu, seed serii i odcinków.
2. ✅ Funkcje `computeProgress` + testy jednostkowe.
3. ✅ Ekrany: Serie → Seria → Odcinek (dodawanie wystąpień).
4. ✅ Dodawanie egzemplarzy i ekran Kolekcja.
5. Statusy, Ciekawostki, Ulubione, zdjęcia — podzielone na:
   - 5a. ✅ Szczegóły Bakugana (`#/bakugan/:id`: nazwa, typ, status, notatka, warianty ze statusem / gwiazdką / notatką, „+ Wariant”, wystąpienia, usuwanie), szybka zmiana statusu i gwiazdka w panelu wystąpienia, zakładka Ulubione (Ulubione + Ciekawostki).
   - 5b. ✅ Zdjęcia (Bakugan, wariant, egzemplarz, seria) + ikonki atrybutów wgrywane w Ustawieniach.
   - 5c. ✅ Siatka Dex (Złapane / Skompletowane, filtry, numeracja `#N`) + Ustawienia (liczniki Battle Gear / Trapów, eksport kopii). Dex nie był przypisany do żadnego etapu w pierwotnej kolejności.
6. ✅ Deploy na GitHub Pages (workflow działa od etapu 1; każdy push na `main` publikuje stronę).

## Praca z projektem
- UI po polsku; kod, nazwy tabel i commity po angielsku.
- Pracujemy etapami: najpierw plan do akceptacji, potem kod; po etapie podsumowanie i lista rzeczy do sprawdzenia. Niejasności w specyfikacji zgłaszać pytaniem, nie zgadywać.
- Po ukończeniu zmian od razu commit **i push** na `main` (bez pytania). Użytkownik testuje na produkcji (GitHub Pages, telefon), nie przez `npm run dev`. Po pushu poczekać na wynik deployu (`gh run watch`) i dopiero wtedy podsumować.
- Lokalne pliki, które nie mogą trafić do publicznego repo (np. grafiki z wiki), trzymać w `private/` (gitignore). Przy commicie dodawać pliki świadomie, nie ślepo `git add -A`.
- Dolny margines iPhone'a (pasek home): CSS używa `var(--safe-bottom)` zamiast `env(safe-area-inset-bottom)`; `src/lib/safeArea.ts` ustala go raz na stałe (największa zmierzona wartość, zapamiętana w `localStorage`), bo iOS zmienia ten margines w trakcie działania i pasek skakał.
- Routing: `HashRouter` (GitHub Pages nie ma przepisywania adresów). Vite `base: '/bakudex/'` przy buildzie.
- Logowanie: e-mail + hasło, rejestracja wyłączona, jedno konto założone w panelu Supabase. Klient w trybie PKCE.
- Klucze: `.env.local` (lokalnie) i GitHub Secrets `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` (CI). Tylko anon / publishable key, nigdy `service_role`.
- Produkcja: https://novaflowdesign.github.io/bakudex/

### Baza (Supabase CLI v3, `npx supabase`)
- W CLI v3 komendy domyślnie celują w **lokalny** stack (Docker). Do projektu w chmurze trzeba dodać `--remote`. Skrypty w `package.json` już to robią.
- `npm run db:push`: wysyła nowe migracje z `supabase/migrations/`.
- `npm run db:types`: regeneruje `src/lib/database.types.ts`; uruchomić po każdej zmianie schematu.
- `npx supabase db query --remote --read-only "<sql>"`: zapytania tylko do odczytu.
- Zmiany na produkcyjnej bazie uruchamiane przez agenta wymagają `--yes` i wcześniejszej zgody użytkownika. Przed `db push` zrobić `--dry-run`.
- Seed serii (`supabase/seed_series.sql`) jest jednorazowy i już wykonany.
