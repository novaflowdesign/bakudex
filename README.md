# Bakudex

Prywatny tracker kolekcji Bakuganów na podstawie oglądanego anime. Specyfikacja: [CLAUDE.md](CLAUDE.md).

## Uruchomienie lokalne

```bash
npm install
cp .env.example .env.local   # uzupełnij URL i anon key z Supabase
npm run dev                  # http://localhost:5173
```

## Skrypty

| Skrypt | Opis |
|---|---|
| `npm run dev` | serwer deweloperski |
| `npm test` | testy jednostkowe (Vitest) |
| `npm run build` | build produkcyjny (base `/bakudex/`) |
| `npm run db:push` | wysyła migracje z `supabase/migrations` na podlinkowany projekt |
| `npm run db:types` | generuje typy TS ze schematu bazy do `src/lib/database.types.ts` |

## Baza danych

- Migracje: `supabase/migrations/` (Supabase CLI, `npx supabase ...`).
- Seed serii: `supabase/seed_series.sql`, uruchamiany raz ręcznie w SQL Editorze po założeniu konta.

Deploy: push na `main` → GitHub Actions → GitHub Pages.
