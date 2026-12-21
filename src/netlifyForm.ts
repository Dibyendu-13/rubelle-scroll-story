/**
 * Sends a form to Netlify Forms. The matching hidden form in index.html must have the same name and fields.
 * Netlify only accepts these posts on the deployed site; under `npm run dev` the send is skipped and logged.
 */
export async function sendNetlifyForm(formName: string, fields: Record<string, string>): Promise<void> {
  if (import.meta.env.DEV) {
    console.info(`[dev] Netlify form "${formName}" not sent; it only works on the deployed site.`, fields);
    return;
  }
  const res = await fetch("/", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ "form-name": formName, ...fields }).toString(),
  });
  if (!res.ok) throw new Error(`Form "${formName}" failed with status ${res.status}`);
}
