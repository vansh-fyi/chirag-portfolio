/**
 * Disposable stand-in for Supabase, for local studio work and browser tests.
 *
 * Runs the real migrations in PostgreSQL (PGlite, in memory) and answers the small part of the
 * Auth, REST and Storage APIs the app uses. Queries run as the caller's database role, so Row
 * Level Security applies. Everything is discarded on exit. Never deploy it: it signs nothing.
 */
import http from 'node:http';
import { randomUUID } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PGlite } from '@electric-sql/pglite';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const port = Number(process.env.LOCAL_BACKEND_PORT || 4180);
// Keep microseconds: the editor compares version timestamps exactly, as PostgREST returns them.
const db = new PGlite({
  parsers: { 1184: (value) => `${value.replace(' ', 'T').replace(/([+-]\d\d)$/, '$1:00')}` },
});
const files = new Map();
const accounts = [
  { id: randomUUID(), email: 'writer@example.test', password: 'local-writer', role: 'admin' },
  { id: randomUUID(), email: 'reader@example.test', password: 'local-reader', role: 'reader' },
];
const recoveryCodes = new Map();

await db.exec(`set timezone to 'UTC'; create role anon; create role authenticated;
create schema auth; create table auth.users(id uuid primary key);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
grant usage on schema public,auth to anon,authenticated;
grant execute on function auth.uid() to anon,authenticated;
create schema storage;
create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
create table storage.objects(id uuid primary key default gen_random_uuid(),bucket_id text,name text);
alter table storage.objects enable row level security;
grant usage on schema storage to anon,authenticated;
grant select,insert,delete on storage.objects to anon,authenticated;`);
for (const file of readdirSync(resolve(root, 'supabase/migrations')).sort())
  await db.exec(readFileSync(resolve(root, 'supabase/migrations', file), 'utf8'));
for (const { id, role } of accounts) {
  await db.query('insert into auth.users values ($1)', [id]);
  await db.query('insert into public.profiles(id,role) values ($1,$2)', [id, role]);
}

const encode = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');
const userJson = ({ id, email }) => ({
  id,
  email,
  aud: 'authenticated',
  role: 'authenticated',
  app_metadata: {},
  user_metadata: {},
  created_at: '2026-01-01T00:00:00Z',
});
function session(account) {
  const expires_at = Math.floor(Date.now() / 1000) + 3600;
  return {
    access_token: `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode({ sub: account.id, exp: expires_at, role: 'authenticated' })}.${encode('local')}`,
    refresh_token: account.id,
    token_type: 'bearer',
    expires_in: 3600,
    expires_at,
    user: userJson(account),
  };
}
function caller(req) {
  try {
    const { sub } = JSON.parse(
      Buffer.from(String(req.headers.authorization).split('.')[1], 'base64url').toString(),
    );
    return accounts.find((a) => a.id === sub);
  } catch {
    return undefined;
  }
}

// PGlite is one connection. Queue requests so one caller's role never applies to another's query.
let queue = Promise.resolve();
function asCaller(account, work) {
  const next = queue.then(async () => {
    await db.exec(`set role ${account ? 'authenticated' : 'anon'}`);
    await db.query("select set_config('request.jwt.claim.sub',$1,false)", [account?.id || '']);
    try {
      return await work();
    } finally {
      await db.exec('reset role');
    }
  });
  queue = next.catch(() => {});
  return next;
}

const name = (value) => {
  if (!/^[a-z_]+$/.test(value)) throw new Error(`Unsupported identifier: ${value}`);
  return `"${value}"`;
};
const param = (value) =>
  value !== null && typeof value === 'object' && !Array.isArray(value)
    ? JSON.stringify(value)
    : value;
function where(query, args) {
  const clauses = [];
  for (const [key, raw] of query) {
    if (['select', 'order', 'offset', 'limit', 'on_conflict', 'columns'].includes(key)) continue;
    const [, op, value] = raw.match(/^(eq|neq|ilike|in|lte|not\.is)\.(.*)$/s) || [];
    if (!op) throw new Error(`Unsupported filter: ${key}=${raw}`);
    if (key === 'post_tags.tags.slug') {
      args.push(value);
      clauses.push(
        `exists(select 1 from post_tags pt join tags g on g.id=pt.tag_id where pt.post_id=t.id and g.slug=$${args.length})`,
      );
      continue;
    }
    if (op === 'not.is') {
      clauses.push(`t.${name(key)} is not null`);
      continue;
    }
    if (op === 'in') {
      args.push(value.slice(1, -1).split(',').filter(Boolean));
      clauses.push(`t.${name(key)}::text = any($${args.length}::text[])`);
      continue;
    }
    args.push(value);
    if (op === 'lte') clauses.push(`t.${name(key)} <= $${args.length}`);
    else
      clauses.push(
        `t.${name(key)}::text ${{ eq: '=', neq: '<>', ilike: 'ilike' }[op]} $${args.length}`,
      );
  }
  return clauses.length ? ` where ${clauses.join(' and ')}` : '';
}
async function rest(req, table, query, body) {
  const args = [];
  const embeds =
    table === 'posts'
      ? `, (select jsonb_build_object('id',m.id,'alt',m.alt,'caption',m.caption,'width',m.width,'height',m.height) from media m where m.id=t.cover_media_id) cover_media,
         (select coalesce(jsonb_agg(jsonb_build_object('tag_id',pt.tag_id,'tags',to_jsonb(g)) order by g.name),'[]') from post_tags pt join tags g on g.id=pt.tag_id where pt.post_id=t.id) post_tags`
      : '';
  let sql;
  if (req.method === 'GET') {
    sql = `select t.*${embeds} from ${name(table)} t${where(query, args)}`;
    // supabase-js sends repeated .order() calls as one comma-separated value.
    const order = (query.get('order') || '').split(',').filter(Boolean);
    if (order.length)
      sql += ` order by ${order.map((o) => `t.${name(o.split('.')[0])} ${o.includes('.desc') ? 'desc' : 'asc'}`).join(',')}`;
    if (query.get('limit')) sql += ` limit ${Number(query.get('limit'))}`;
    if (query.get('offset')) sql += ` offset ${Number(query.get('offset'))}`;
  } else if (req.method === 'POST') {
    const row = Array.isArray(body) ? body[0] : body;
    const keys = Object.keys(row);
    args.push(...keys.map((k) => param(row[k])));
    sql = `insert into ${name(table)} as t (${keys.map(name)}) values (${keys.map((_, i) => `$${i + 1}`)})`;
    if (String(req.headers.prefer).includes('merge-duplicates') && keys.includes('id'))
      sql += ` on conflict (id) do update set ${keys.map((k) => `${name(k)}=excluded.${name(k)}`)}`;
    sql += ' returning *';
  } else if (req.method === 'PATCH') {
    const keys = Object.keys(body);
    args.push(...keys.map((k) => param(body[k])));
    sql = `update ${name(table)} t set ${keys.map((k, i) => `${name(k)}=$${i + 1}`)}${where(query, args)} returning *`;
  } else sql = `delete from ${name(table)} t${where(query, args)} returning *`;
  return (await db.query(sql, args)).rows;
}
async function rpc(fn, body) {
  const keys = Object.keys(body);
  const { rows } = await db.query(
    `select public.${name(fn)}(${keys.map((k, i) => `${name(k)} => $${i + 1}`)}) as value`,
    keys.map((k) => param(body[k])),
  );
  return rows[0].value;
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://127.0.0.1:${port}`);
  const send = (status, value, type = 'application/json') => {
    res.writeHead(status, { 'content-type': type, 'cache-control': 'no-store' });
    res.end(type === 'application/json' ? JSON.stringify(value) : value);
  };
  try {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const raw = Buffer.concat(chunks);
    const body = () => (raw.length ? JSON.parse(raw.toString()) : {});
    const account = caller(req);
    const path = url.pathname;

    if (path === '/health') return send(200, { local: true });
    if (path === '/auth/v1/token') {
      const input = body();
      const grant = url.searchParams.get('grant_type');
      const match =
        grant === 'password'
          ? accounts.find((a) => a.email === input.email && a.password === input.password)
          : grant === 'pkce'
            ? recoveryCodes.get(input.auth_code)
            : accounts.find((a) => a.id === input.refresh_token);
      if (!match)
        return send(400, { error_code: 'invalid_credentials', msg: 'Invalid login credentials' });
      return send(200, session(match));
    }
    if (path === '/auth/v1/recover') {
      const match = accounts.find((a) => a.email === body().email);
      if (match) {
        const code = randomUUID();
        recoveryCodes.set(code, match);
        const link = new URL(url.searchParams.get('redirect_to'));
        link.searchParams.set('code', code);
        console.log(`RESET LINK ${link}`);
      }
      return send(200, {});
    }
    if (path === '/auth/v1/logout') return send(204, {});
    if (path === '/auth/v1/user') {
      if (!account) return send(401, { msg: 'Not signed in' });
      if (req.method === 'PUT') account.password = body().password || account.password;
      return send(200, userJson(account));
    }

    if (path.startsWith('/rest/v1/rpc/')) {
      const value = await asCaller(account, () => rpc(path.split('/').at(-1), body()));
      return send(200, value);
    }
    if (path.startsWith('/rest/v1/')) {
      const rows = await asCaller(account, () =>
        rest(req, path.split('/').at(-1), url.searchParams, req.method === 'GET' ? null : body()),
      );
      if (String(req.headers.accept).includes('vnd.pgrst.object')) {
        if (rows.length !== 1)
          return send(406, { code: 'PGRST116', message: 'Expected one row', details: '' });
        return send(200, rows[0]);
      }
      return send(200, rows);
    }

    const object = path.match(
      /^\/storage\/v1\/object\/(?:authenticated\/)?writing-media(?:\/(.+))?$/,
    );
    if (object) {
      const key = object[1] && decodeURIComponent(object[1]);
      if (req.method === 'POST') {
        await asCaller(account, () =>
          db.query("insert into storage.objects(bucket_id,name) values('writing-media',$1)", [key]),
        );
        files.set(key, { data: raw, type: req.headers['content-type'] });
        return send(200, { Key: key, Id: randomUUID() });
      }
      if (req.method === 'DELETE') {
        const { rows } = await asCaller(account, () =>
          db.query('delete from storage.objects where name=any($1::text[]) returning name', [
            body().prefixes,
          ]),
        );
        rows.forEach((row) => files.delete(row.name));
        return send(200, rows);
      }
      const { rows } = await asCaller(account, () =>
        db.query('select name from storage.objects where name=$1', [key]),
      );
      const file = rows.length && files.get(key);
      return file ? send(200, file.data, file.type) : send(404, { message: 'Object not found' });
    }
    send(404, { message: `Not implemented: ${path}` });
  } catch (error) {
    if (!error.code) console.error(req.method, req.url, error.message);
    send(error.code === '42501' ? 403 : 400, {
      code: error.code || 'LOCAL',
      message: error.message,
      details: null,
      hint: null,
    });
  }
});
server.listen(port, '127.0.0.1', () =>
  console.log(
    `Disposable backend on http://127.0.0.1:${port} — sign in as writer@example.test / local-writer`,
  ),
);
