import { exportUserData } from "@/server/user-data";
import { getCurrentSession } from "@/server/session";

export async function GET() {
  const s = await getCurrentSession();
  if (!s) return new Response(null, { status: 401 });
  return new Response(JSON.stringify(await exportUserData(s.user.id), null, 2), {
    headers: { "content-type": "application/json; charset=utf-8", "content-disposition": 'attachment; filename="meus-dados.json"', "cache-control": "no-store" },
  });
}
