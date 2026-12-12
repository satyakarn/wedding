import { allowed } from "../../lib/access.js";

export async function onRequest({ request, env, next }) {
  if (!(await allowed(request, env))) return new Response("Not allowed", { status: 403 });
  return next();
}
