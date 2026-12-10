import { behandleRevert, methodeNichtErlaubt } from "./_lib.js";

export function onRequest(context) {
  if (context.request.method !== "POST") return methodeNichtErlaubt();
  return behandleRevert(context.request, context.env);
}
