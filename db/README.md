# db

Database and storage setup for every project in the monorepo. All tables, migrations, and storage code live here, not inside the apps or servers. Package name: `@repo/db`.

## Layout

| Path                 | What it is                                                                    |
| -------------------- | ----------------------------------------------------------------------------- |
| `migrations/`        | SQL migrations for every project, applied in timestamp order by dbmate.       |
| `schema.sql`         | Full schema dump, written by `up`. Generated; do not edit it by hand.         |
| `storage/<project>/` | Storage code for a project (for example Cloudflare R2 buckets and file keys). |
| `.env`               | Local connection settings (`DATABASE_URL`). Ignored by git; never commit it.  |

## Setup

1. Install dependencies from the repo root: `pnpm install`. This installs [dbmate](https://github.com/amacneil/dbmate).
2. Create `db/.env` with the database connection:

   ```bash
   DATABASE_URL="postgres://user:password@localhost:5432/monorepo?sslmode=disable"
   ```

   dbmate reads `.env` from the folder it runs in, so the file must be in `db/`.

3. Apply the migrations: `pnpm --filter @repo/db run up`.

## Commands

Run from the repo root:

```bash
pnpm --filter @repo/db run new <name>   # create migrations/<timestamp>_<name>.sql
pnpm --filter @repo/db run up           # create the database if missing, apply pending migrations, write schema.sql
pnpm --filter @repo/db run status       # list applied and pending migrations
pnpm --filter @repo/db run rollback     # undo the last applied migration
```

## Writing a migration

1. Create the file with `new`. Start the name with the project, for example `knowledge_search_create_documents`, so it is clear which project a migration belongs to.
2. Fill in both sections. `migrate:down` must undo exactly what `migrate:up` does.

   ```sql
   -- migrate:up
   create table knowledge_search.documents (
     id bigint generated always as identity primary key,
     name text not null
   );

   -- migrate:down
   drop table knowledge_search.documents;
   ```

3. Run `up`, then `rollback`, then `up` again to check that both sections work.
4. Commit the migration and the updated `schema.sql` together.

Rules:

- Never edit or delete a migration that has been applied or committed. Write a new migration that changes it.
- Every project keeps its tables in its own Postgres schema, named after the project in snake_case (`knowledge_search`). Create the schema in the project's first migration. Always write table names with the schema (`knowledge_search.documents`).
- A project touches only its own schema. Shared extensions (for example `vector` for pgvector) are created once, in their own migration.

## Projects

| Project          | Postgres schema    | Storage                    | Docs                                |
| ---------------- | ------------------ | -------------------------- | ----------------------------------- |
| Knowledge Search | `knowledge_search` | `storage/knowledge-search` | `docs/knowledge-search/overview.md` |

Add a row when a project gets its first migration or storage code. Before changing a project's tables, read its docs: they describe what the data is for and which details are not decided yet.
