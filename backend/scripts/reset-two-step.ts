// Last resort when the only owner lost both phone and recovery codes. Needs the database address, so only
// someone who controls Supabase can run it:  DATABASE_URL=... DATABASE_CA=... npm run reset-two-step -- name@example.org
import { closeDb, initDb, q } from '../src/db.js'

const email = (process.argv[2] ?? '').trim().toLowerCase()
await initDb()
const [u] = await q("update admin_users set totp_secret = null, totp_pending = null, recovery_codes = '[]' where email = $1 returning id, name", [email])
if (u) { await q('delete from admin_sessions where user_id = $1', [u.id]); await q("insert into audit_log (actor, action, target) values ('system','reset two-step sign-in for',$1)", [u.name]) }
console.log(u ? `Done. ${u.name} can sign in with the password and set it up again.` : 'No admin has that email.')
await closeDb()
