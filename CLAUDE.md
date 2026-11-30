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

Przy utworzeniu serii automatycznie tworzonych jest `episode_count` odcinków (trigger lub logika w aplikacji).

Seed:
- Battle Brawlers: 52
- New Vestroia: 52
- Gundalian Invaders: 39

(liczby do weryfikacji przed seedem)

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
| name | text | unique per user, słownik do autouzupełniania |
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
| notes | text null | np. "~300 zł na eBayu" |

Wariant tworzony jest automatycznie przy pierwszym wystąpieniu albo pierwszym egzemplarzu danej pary.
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
| g_power | int null | informacyjnie |
| finish | enum `standard` / `translucent` | informacyjnie, default `standard` |
| price | numeric(10,2) null | PLN, opcjonalnie |
| notes | text null | |
| image_path | text null | własne zdjęcie |

Kilka egzemplarzy tego samego wariantu jest dozwolone. Do procentów liczy się raz.

**Posiadanie jest globalne**: egzemplarz jest przypięty do wariantu, a nie do odcinka. Gdy dodaję wystąpienie wariantu, który już mam, w nowym odcinku, od razu liczy się jako posiadany. Nie wpisuje się go ponownie.

## Logika postępu

Główna zasada: użytkownik tylko dodaje posiadane egzemplarze, a wszystkie procenty przeliczają się automatycznie.

Zakresy i widoczne liczniki (osobno dla każdego typu):
- **Odcinek**: tylko **master set** (dokładne warianty z tego odcinka), np. 1/2 = 50%.
- **Seria**: **set** (unikalne Bakugany) + **master set serii = zaliczone odcinki / episode_count** (np. 1/52).
- **Ogółem**: set (unikalne Bakugany) + zaliczone odcinki ze wszystkich serii.
- Dodatkowo (informacyjnie, w szczegółach serii): unikalne warianty z anime posiadane / wszystkie, bo jeden drogi wariant może blokować wiele odcinków naraz.

### Zaliczony odcinek
- Odcinek jest zaliczony, gdy master set odcinka = 100%.
- Odcinek obejrzany (`watched`), w którym nie ma żadnych liczonych wariantów (pusty albo same ciekawostki / not_released), jest zaliczony automatycznie.
- Odcinek nieobejrzany i bez wystąpień nie jest zaliczony.
- Mianownik serii to zawsze `episode_count`, więc procent serii nie spada przy dodawaniu nowych wystąpień w kolejnych odcinkach. Może spaść, gdy dopiszesz brakujący wariant do już zaliczonego odcinka.
Domyślnie widoczny jest typ `bakugan`. Battle Gear i Trapy mają osobne liczniki.

Wejście: wystąpienia w zakresie → zbiór wariantów V oraz zbiór ich Bakuganów.

### Set (główny procent: Bakugany)
- Mianownik: unikalne Bakugany z wystąpień w zakresie, gdzie `bakugan.status = active`.
- Licznik: te z nich, dla których istnieje **dowolny** egzemplarz tego Bakugana (dowolny atrybut, także spoza anime).

### Master set odcinka (warianty z anime)
Te same wzory, policzone dla całej serii, dają informacyjny licznik unikalnych wariantów. Master set serii liczony jest w odcinkach (patrz „Zaliczony odcinek”).
- Mianownik: unikalne warianty z wystąpień w zakresie, gdzie `variant.status = to_collect` i `bakugan.status = active`.
- Licznik: te z nich, dla których istnieje egzemplarz **dokładnie tego wariantu**.

### Ciekawostki
- Warianty z wystąpień w zakresie, gdzie `variant.status = curiosity` lub `bakugan.status = curiosity`.
- Nie liczą się do procentów. Wyświetlany jest licznik „Ciekawostki: N (posiadane M)”.
- Status zmieniany ręcznie: po zakupie użytkownik przełącza na `to_collect` i wariant zaczyna się liczyć.

### not_released
- Wyklucza wariant (albo cały Bakugan) ze wszystkich mianowników.

### Postęp oglądania
- Seria: `watched` / `episode_count`.
- Odcinek bez wystąpień: wyświetl „nieuzupełniony” zamiast 0%.
- Uwaga UX: liczba celów rośnie w trakcie oglądania, więc procent kolekcji może spadać. Postęp oglądania pokazywać obok.

### Implementacja
Danych jest mało (setki rekordów), więc wystarczy pobrać je raz i liczyć po stronie klienta w czystych, przetestowanych funkcjach (`computeProgress(scope, data)`). Dla funkcji liczących postęp napisać testy jednostkowe (Vitest) dla przypadków z sekcji „Przypadki testowe”.

## Ekrany
Inspiracja: aplikacja Dex do Pokémonów (lista setów z paskami, nagłówek setu z donutem, Pokédex z ikonkami).
Wymaganie stałe: dodanie egzemplarza natychmiast aktualizuje wszystkie liczniki.

### Dolny pasek (4 zakładki)
Serie · Dex · Kolekcja · Ulubione. Ustawienia pod ikoną zębatki w prawym górnym rogu (wylogowanie, eksport kopii, włączanie liczników Battle Gear / Trapów).

### 1. Serie (ekran startowy)
- Lista kafelków: obrazek serii, nazwa, „X of Y” + pasek postępu **setu** (unikalne Bakugany).
- Seria ukończona (set 100%): licznik i pasek wyróżnione kolorem + odznaka (gwiazdka).
- Pod paskiem drobno: postęp oglądania (np. „obejrzane 18/52”).

### 2. Seria (po wejściu)
- Nagłówek: duża liczba „X of Y — Set” + donut z procentem setu.
- Pod nim paski:
  - **Master set**: zaliczone odcinki X/episode_count;
  - **Warianty z anime**: posiadane unikalne warianty X/Y (informacyjnie).
- Poniżej lista odcinków: numer, tytuł, „X of Y” + pasek **master setu odcinka**; odcinek zaliczony wyróżniony jak ukończona seria; odcinek bez wpisów → „nieuzupełniony”.

### 3. Odcinek
- Nagłówek: master set odcinka „X of Y” + pasek.
- Dodawanie wystąpienia: wyszukiwarka Bakugana z autouzupełnianiem (lub utworzenie nowego) → 6 przycisków atrybutów → gotowe. Cel: kilka sekund na wpis.
- Lista wystąpień liczonych do procentu (miniaturka, nazwa, atrybut):
  - **posiadane**: pełne kolory + zaznaczony tick;
  - **brakujące**: miniaturka w odcieniach szarości (`filter: grayscale(1)`), półprzezroczysta (`opacity` ok. 0.4) + pusty tick;
  - kliknięcie pustego ticka = szybkie dodanie egzemplarza tego wariantu (G-power, wykończenie, cena do uzupełnienia później); kliknięcie zaznaczonego otwiera szczegóły egzemplarza (bez przypadkowego usuwania).
- Poniżej sekcja **Ciekawostki**: zdjęcie, nazwa, atrybut, notatka.
- Przełącznik „obejrzany”.

### 4. Dex
- Wyszukiwarka + filtry: seria, atrybut, typ, ulubione.
- Karta podsumowania:
  - **Złapane**: Bakugany posiadane w dowolnym atrybucie / wszystkie (= set ogółem) + donut;
  - **Skompletowane**: Bakugany, których wszystkie warianty z anime posiadam / wszystkie.
- Siatka 3 kolumny, grupowana po serii debiutu, z nagłówkiem grupy „Battle Brawlers — X of Y”.
- Kafelek: ikonka, nazwa, numer `#N` (kolejność debiutu: seria → odcinek → kolejność dodania). Niezłapane: szarość + przezroczystość jak w odcinku.
- Szczegóły Bakugana: warianty z atrybutami i statusami (do zdobycia / nie wydano / ciekawostka), posiadane egzemplarze, lista odcinków z wystąpieniami, zdjęcia, edycja nazwy i typu. Dex zastępuje osobny ekran katalogu.

### 5. Kolekcja
- Siatka miniaturek posiadanych egzemplarzy, filtry: atrybut, typ, wykończenie, G-power, seria.
- Podsumowanie: liczba egzemplarzy, suma `price`.
- Przycisk „+” do dodania egzemplarza spoza odcinka.

### 6. Ulubione
- Podzakładki: **Ulubione** (`is_favorite`) i **Ciekawostki** (ze wszystkich odcinków). Bez procentów.

## Zdjęcia
- Supabase Storage, prywatny bucket, wyświetlanie przez signed URLs.
- Ikonki: zdjęcie wariantu, a jeśli go brak, zdjęcie Bakugana (`bakugans.image_path`).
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
9. Odcinek bez wystąpień → status „nieuzupełniony”.
10. Odcinek 1: Dragonoid Pyrus + Mantris Darkus; posiadam oba → odcinek 100%, master set serii 1/52.
11. Odcinek obejrzany, bez liczonych wariantów → zaliczony.
12. Ten sam wariant w odcinkach 1 i 2, posiadam go, a odcinek 2 ma jeszcze jeden nieposiadany wariant → zaliczony tylko odcinek 1.

## Kolejność implementacji
1. Projekt Vite + Supabase, auth, migracje schematu, seed serii i odcinków.
2. Funkcje `computeProgress` + testy jednostkowe.
3. Ekrany: Serie → Seria → Odcinek (dodawanie wystąpień).
4. Dodawanie egzemplarzy i ekran Kolekcja.
5. Statusy, Ciekawostki, Ulubione, zdjęcia.
6. Deploy na GitHub Pages.
